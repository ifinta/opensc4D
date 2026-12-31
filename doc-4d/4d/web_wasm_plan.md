# `opensc4d.wasm` Single-Page Application — Codebase Audit & Phased Implementation Plan

> **Branch:** `opensc4d` | **Build limit:** `-j3` (4-thread CPU safety) | **Runtime model:** Single-threaded Emscripten WASM in a dedicated Web Worker (no `pthreads`, no `COOP`/`COEP`, no `ffmpeg.wasm`, no `MediaRecorder`).

---

## 1. Codebase Audit Findings

### 1.1 Headless C++ Boundary & Qt6 Decoupling

All seven 4D kernel translation units sit in `CORE_SOURCES` (`CMakeLists.txt:1200-1209`) and contain **zero Qt6 coupling** (no `QString`, `QFile`, `QObject`, signals/slots, `QThread`, or GUI callbacks). All Qt6 4D code sits strictly in `GUI_SOURCES` (`CMakeLists.txt:1435-1441`) and is excluded automatically when `NULLGL=ON` / `HEADLESS=ON` (`CMakeLists.txt:1613-1624`).

| Component | Source Files | Qt6 Coupling | Desktop-Only / Notable Coupling |
| :--- | :--- | :--- | :--- |
| `Transform4d`, `Hyperplane4`, `HyperFrame`, `CutFrame`, `four::rotation4`, `four::frame`, `four::cutFrame`, `four::sliceToCutTransform` | `src/geometry/four/linalg4.h/.cc` | None | Eigen 3.4 (header-only), `utils/degree_trig.h` |
| `PolySet4` | `src/geometry/four/PolySet4.h/.cc` | None | `geometry/Geometry.h`, `geometry/linalg.h` |
| `Leaf4Node`, `Cube4Node`, `HypersphereNode`, `SpherinderNode`, `DuocylinderNode`, `Polytope4Node`, `WExtrudeNode`, `register_builtin_node4()` | `src/core/Node4.h/.cc` | None | `core/Builtins.h`, `core/Parameters.h`, `core/CurveDiscretizer.h`, `geometry/PolySet.h` |
| `slicePolySet4`, `slicePrism`, `sliceHypersphere`, `sliceDuocylinder` | `src/geometry/four/Slicer4.h/.cc` | None | `RenderSettings::inst()->backend3D` (`NULLGL.cc` provides headless stub); `#ifdef ENABLE_MANIFOLD` & `#ifdef ENABLE_CGAL` guarded |
| `V3CutParams` (`entryBranch` / `exitBranch`), `Script4State`, `updateFromFileContext`, `slice3DAtZ0`, `cutSlice` | `src/geometry/four/PlaneCut4.h/.cc` | None | `core/ScopeContext.h`, `core/Value.h`, `geometry/ClipperUtils.h`, `#ifdef ENABLE_MANIFOLD` (`manifold/cross_section.h`) & `#ifdef ENABLE_CGAL` guarded |
| `Dim4Analyzer` | `src/geometry/four/Dim4Analyzer.h/.cc` | None | Pure `NodeVisitor` over `AbstractNode` / `Leaf4Node` / `WExtrudeNode` / `TextNode` |
| `SliceEvaluator` | `src/geometry/four/SliceEvaluator.h/.cc` | None | Uses `GeometryEvaluator`, `Tree`, `CSGNode`; `#ifdef ENABLE_MANIFOLD` & `#ifdef ENABLE_CGAL` guarded |
| 4D GUI (excluded in WASM) | `src/gui/HyperplaneDock.cc`, `src/gui/Slice4Worker.cc`, `src/gui/ViewportGrid.cc` | Full Qt6 | Automatically skipped when `NULLGL=ON` |
| CLI PNG renderer (excluded in `NULLGL`) | `src/openscad.cc` (`export_png_4d`) | None | Already guarded by `#ifndef NULLGL` |

**Dependency & CMake findings:**

- **Eigen 3.4:** Header-only; compiles cleanly under Emscripten.
- **Manifold 3.5.5 + Clipper2:** In-tree submodules. `CMakeLists.txt:312` already forces `MANIFOLD_PAR OFF` when `CMAKE_SYSTEM_NAME STREQUAL Emscripten` (disables TBB threading). Every boolean and slice operation in `Slicer4.cc`, `PlaneCut4.cc`, and `SliceEvaluator.cc` has a complete `#ifdef ENABLE_MANIFOLD` code path.
- **CGAL / GMP / MPFR:** Every CGAL reference in the 4D kernel is guarded by `#ifdef ENABLE_CGAL`. A slim **Manifold-only** build (`-DENABLE_CGAL=OFF -DENABLE_MANIFOLD=ON`) avoids GMP/MPFR sysroot bloat, slashes `.wasm` download size, and dramatically reduces `-j3` compile RAM/time; none of the 4D primitives or `examples/4D/*.scad` require 3D `minkowski()` or `roof()`. Full CGAL remains optional if ever needed via `scripts/wasm-base-docker-run.sh` (`openscad/wasm-base` Docker image).
- **Critical CMake link flag (`CMakeLists.txt:327`):** The existing Emscripten block links `OpenSCADExe` with `-sEXIT_RUNTIME=1` for one-shot CLI invocations. A persistent resident worker target **must** add a new `WASM_BUILD_TYPE` value (e.g., `"worker-4d"`) or dedicated target (`OpenSCADWasm4D`) using:
  - `-sEXIT_RUNTIME=0 -sINVOKE_RUN=0` (keeps `Builtins`, `FontCache`, `GeometryCache`, and cached `ManifoldGeometry` slices alive across slider updates),
  - `-sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=2GB`,
  - `-sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=OpenSCAD4D -sENVIRONMENT=web,worker`,
  - `-fexceptions` (paired with `-sDISABLE_EXCEPTION_CATCHING=0` or native Wasm EH).
- **Required runtime feature flags:** `opensc4d_init()` must enable both `Feature::Experimental4D` and `Feature::ExperimentalLazyUnion` so top-level sibling solids (e.g., opaque `traveler_ship()` inside translucent `alpha = 0.22` Saturn plus ~200 ring studs) stay in a `GeometryList` rather than running an expensive top-level 3D union that merges opacities or discards interior detail.

### 1.2 Three-Tier Evaluation Pipeline & Incremental Caching

Porting the caching pattern from `src/gui/Slice4Worker.cc:74-120` into a pure headless `Engine4D` class cleanly separates full `.scad` evaluation from fast hyperplane/portal slicing:

| Tier | Trigger | Work Performed | Cache Reused | Expected Latency |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | `.scad` source edited or `$t` changed | Lex/parse -> instantiate AST -> `Tree` -> `Dim4Analyzer::analyze` -> `four::updateFromFileContext` + read `$vpt`/`$vpr`/`$vpd` from `FileContext` -> clear `last_h1_`, `last_h2_` | `Builtins`, `FontCache`, and `GeometryCache` for invariant 3D subtrees (`WExtrudeNode` children) | Tens to hundreds of ms |
| **Tier 2** | Only `H1` or `H2` changed (`sameHyperplane` eps `1e-12`) | Call `SliceEvaluator::evaluateGeometry(*root, h_i, /*allownef=*/true)` **only** for the moved hyperplane, then `cutSlice` | AST, `Tree`, `Dim4Analyzer`, unchanged `cached_g1_` or `cached_g2_` | Low tens of ms |
| **Tier 3** | Only `V3` params changed (`offset`, `source`, `crossOver`, `entryBranch`, `flipView`, `autoFlipTowardPortal`) | Run `four::cutSlice(cached_g1_, cached_g2_, last_h1_, last_h2_, v3)` (`manifold::Manifold::Slice` + Clipper2 sanitize) | AST, `Tree`, `Dim4Analyzer`, **both** `cached_g1_` and `cached_g2_` | `< 2 ms` |

### 1.3 Output Geometry Structures & Color/Translucency Layout

- **`V1` and `V2` (3D hyperplane slices):**
  - `SliceEvaluator::evaluateGeometry` returns `std::shared_ptr<const Geometry>` holding a `ManifoldGeometry`, `PolySet`, or `GeometryList` of those.
  - `ManifoldGeometry::toPolySet()` (`src/geometry/manifold/ManifoldGeometry.cc:129-185`) converts `manifold::MeshGL64` into a triangular `PolySet` (`vertices: vector<Vector3d>`, `indices: PolygonIndices`, `colors: vector<Color4f>`, `color_indices: vector<int32_t>`), preserving both per-object RGBA colors (`originalIDToColor_`) and subtracted interior face colors (`subtractedIDs_`).
  - Serializing into a non-indexed, flat-shaded binary buffer partitioned into **opaque triangles (`alpha >= 0.999`)** followed by **translucent triangles (`alpha < 0.999`)** allows zero-copy upload to Three.js with two draw groups (`depthWrite: true` for opaque, `depthWrite: false, transparent: true` for translucent Saturn/electron shells).
- **`V3` (2D intersection plane `P = H1 ∩ H2`):**
  - `four::cutSlice` returns `std::shared_ptr<const Polygon2d>` (`src/geometry/Polygon2d.h:24-67`) containing Clipper2-sanitized `std::vector<Outline2d>`, each with `vertices: VectorOfVector2d` and `positive: bool` (outer contour vs. hole).
  - Compactly serialized as both an SVG `d` path string (`M x y L ... Z` with `fill-rule="evenodd"`) for sharp interactive DOM/SVG pan-zoom rendering and raw outline coordinate arrays for fast offscreen Canvas2D `Path2D("evenodd")` compositing during movie export.

### 1.4 Built-in `examples/4D/` Audit & MEMFS Preload Requirements

All 10 scripts in `examples/4D/` were scanned for `include`, `use`, `import`, `surface`, and `font`:

| Script | Relative `include`/`use` | `import`/`surface` | Font Dependency |
| :--- | :--- | :--- | :--- |
| `saturn_4d_rings.scad` | None | None | **`"Liberation Sans:style=Bold"`** (lines 116, 132) |
| `saturn_gateway_journey.scad` | None | None | None |
| `saturn_chase_cam.scad` | None | None | None |
| `subatomic_4d_atom.scad` | None | None | None |
| `tesseract_mvp.scad` | None | None | None |
| `portal_animate_4d.scad`, `tesseract_csg.scad`, `tesseract_w_extrude.scad`, `4D-samples-001.scad`, `4D-samples-002.scad` | None | None | None |

**MEMFS preload finding:** No `.ttf` font files exist under `resources/` in the repository. To render the `"-> HEAVEN"`, `"-> HELL"`, and `"-> TITAN"` portal bulkheads in `saturn_4d_rings.scad`, the web app must bundle:

- `web/public/fonts/LiberationSans-Regular.ttf`
- `web/public/fonts/LiberationSans-Bold.ttf` (`~280 KB` combined, SIL OFL)
- `web/public/fonts/fonts.conf` (minimal Fontconfig XML pointing `<dir>/fonts</dir>`)

On Worker startup, write those three files into Emscripten MEMFS `/fonts` and set `Module.ENV.FONTCONFIG_PATH = "/fonts"` and `Module.ENV.FONTCONFIG_FILE = "/fonts/fonts.conf"` before calling `opensc4d_init()`.

---

## 2. WASM Worker ABI Specification

### 2.1 Single-Threaded Worker & Generation-ID Coalescing

- **Why single-threaded (no `pthreads`):** GitHub Pages does not allow custom `COOP`/`COEP` response headers natively. Service-worker header injection hacks trigger reload loops and collide with offline PWA caching. Running a single-threaded `opensc4d.wasm` inside a dedicated Web Worker keeps the UI at 60 fps, needs zero special HTTP headers, and works seamlessly offline.
- **Request coalescing (`genId`):** The UI stamps every request with a monotonically increasing `genId`. While the Worker is busy evaluating a job, it keeps only the **most recent** pending slider/cut request (dropping intermediate drag ticks). On completion, the main thread ignores any response whose `genId < latestSentGenId` unless it belongs to an active movie-export frame (`await`ed sequentially).

### 2.2 C++ `extern "C"` Exports (`src/wasm/opensc4d_wasm_api.cc`)

```cpp
extern "C" {
  // Initialize OpenSCAD builtins, LazyUnion + Experimental4D flags, Manifold backend, and Fontconfig.
  // Returns 0 on success, non-zero error code on failure.
  int opensc4d_init(const char* fonts_dir);

  // Tier 1: Parse + instantiate SCAD source at time `t` ($t = t), evaluate script 4D overrides
  // ($h1_n, $h1_d, $h2_n, $h2_d, $v3_*, $movie_view, $vpt, $vpr, $vpd), slice H1/H2 (unless
  // overridden by explicit UI flags), and compute V3.
  // Returns status bitmask: 0=ok, 1=parse_error, 2=eval_error, 4=oom, 8=parallel_h1_h2.
  int opensc4d_compile(const char* scad_src, double t, int apply_script_overrides);

  // Tier 2: Re-slice only H1 and/or H2 that moved beyond 1e-12, then recompute V3.
  int opensc4d_slice(
    double h1_nx, double h1_ny, double h1_nz, double h1_nw, double h1_d,
    double h2_nx, double h2_ny, double h2_nz, double h2_nw, double h2_d,
    int v3_source, double v3_offset, int v3_crossover,
    int v3_entry_branch, int v3_flip, int v3_auto_flip);

  // Tier 3: Reuse cached g1 & g2; recompute only V3 2D cross-section.
  int opensc4d_cut_v3(
    int v3_source, double v3_offset, int v3_crossover,
    int v3_entry_branch, int v3_flip, int v3_auto_flip);

  // Binary mesh buffer accessors (view: 0 = V1/H1, 1 = V2/H2). Valid until next API call.
  const uint8_t* opensc4d_get_mesh_ptr(int view);
  uint32_t       opensc4d_get_mesh_len(int view);

  // UTF-8 JSON payload (script overrides, V3 outlines + SVG path, timings, warnings/errors).
  const char*    opensc4d_get_state_json_ptr(void);
  uint32_t       opensc4d_get_state_json_len(void);

  // Release cached 3D slices, GeometryCache, and output buffers.
  void opensc4d_clear_cache(void);
}
```

- **`EXPORTED_FUNCTIONS`:** All 9 symbols above plus `_malloc`, `_free`.
- **`EXPORTED_RUNTIME_METHODS`:** `['ENV','FS','UTF8ToString','stringToUTF8','lengthBytesUTF8']`.
- **Transfer protocol:** Immediately after a C call returns, the Worker copies each non-empty mesh buffer out of WASM linear memory via `Module.HEAPU8.slice(ptr, ptr + len).buffer` (so WASM memory growth never detaches it) and sends it with `self.postMessage(msg, [v1Buf, v2Buf])` as zero-copy `Transferable` `ArrayBuffer`s.

### 2.3 Binary `V1` / `V2` Mesh Buffer Format (Little-Endian)

Total length = `64 + totalTris * (36 + 36 + 12)` (rounded up to 4-byte alignment), where `totalTris = opaqueTriCount + translucentTriCount`.

| Byte Offset | Size | Field | Description |
| :--- | :--- | :--- | :--- |
| `0` | `4` | `magic` | `0x3443534F` (`"OSC4"`) |
| `4` | `2` | `version` | `1` |
| `6` | `1` | `viewId` | `0` = `V1` (`H₁`), `1` = `V2` (`H₂`) |
| `7` | `1` | `flags` | Bit 0: `isEmpty`, Bit 1: `is4D`, Bit 2: `hasTranslucent` |
| `8` | `4` | `opaqueTriCount` | Number of opaque triangles (`[0 .. opaqueTriCount)`) |
| `12` | `4` | `translucentTriCount` | Number of translucent triangles (`[opaqueTriCount .. totalTris)`) |
| `16` | `12` | `bboxMin[3]` | `float32[3]` slice bounding box min |
| `28` | `12` | `bboxMax[3]` | `float32[3]` slice bounding box max |
| `40` | `12` | `axisLabels[3][4]` | Null-padded ASCII axis labels (e.g. `"X\0\0\0"`, `"Y\0\0\0"`, `"Z\0\0\0"`) |
| `52` | `12` | `reserved` | Zero-filled for 64-byte alignment |
| `64` | `36 * N` | `positions` | `float32[9 * N]` flat-shaded vertex triples `(x, y, z)` |
| `64 + 36N` | `36 * N` | `normals` | `float32[9 * N]` unit face normals per vertex |
| `64 + 72N` | `12 * N` | `colors` | `uint8[12 * N]` normalized RGBA per vertex (`r,g,b,a`) |

In Three.js, build one `BufferGeometry` directly over typed views of the transferred `ArrayBuffer` (zero extra copies), adding two draw groups (`addGroup(0, opaqueVerts, 0)` and `addGroup(opaqueVerts, translucentVerts, 1)`).

### 2.4 `V3` Slice & Metadata JSON Schema

```json
{
  "status": 0,
  "genId": 42,
  "t": 0.5,
  "is4D": true,
  "scriptOverrides": {
    "h1Modified": true, "h1": { "n": [0, 0, 0, 1], "d": 0.0 },
    "h2Modified": true, "h2": { "n": [1, 0, 0, 0], "d": 0.0 },
    "v3Modified": false,
    "movieView": "all",
    "camera": { "vpt": [0, 0, 0], "vpr": [68, 0, 115], "vpd": 4.2 }
  },
  "v3": {
    "parallel": false,
    "effectiveSource": "h1",
    "effectiveOffset": 0.0,
    "crossOver": false,
    "entryBranch": 1,
    "exitBranch": -1,
    "effectiveFlip": false,
    "axisLabels": ["Y", "Z"],
    "bbox": { "minX": -3.13, "minY": -3.13, "maxX": 3.13, "maxY": 3.13 },
    "area": 3.24,
    "svgPathD": "M ... L ... Z M ... L ... Z",
    "outlines": [
      { "positive": true, "pts": [[-1.1, 0.0], [0.0, 1.1]] }
    ]
  },
  "timingsMs": { "compile": 18.4, "slice1": 11.2, "slice2": 9.8, "cutV3": 1.1 },
  "logs": [{ "group": "WARNING", "text": "..." }]
}
```

### 2.5 Error, Exception & OOM Handling

- Wrap every `extern "C"` entry point in `try { ... } catch (const HardWarningException&) ... catch (const std::bad_alloc&) ... catch (const std::exception&) ... catch (...)`.
- Capture OpenSCAD warnings/errors/echoes via a lightweight `OutputHandler` callback into a bounded ring buffer (`<= 200` entries) serialized inside `logs`.
- Cap `GeometryCache` (`GeometryCache::instance()->setMaxSize(...)`) at `64 MB` inside WASM so long `$t` sweeps do not leak heap across 200+ frames.
- On fatal `WebAssembly.RuntimeError` (e.g., hitting the 2 GB cap or trapped abort), the main-thread Worker client surfaces a clear error banner and transparently respawns a fresh Worker with the last valid `.scad` source and parameters.

---

## 3. Frontend Architecture & Trade-Offs

### 3.1 UI Stack Comparison

| Dimension | TypeScript + Vite + Three.js *(Recommended)* | Dioxus (Rust WASM UI) |
| :--- | :--- | :--- |
| **Extra UI bundle size** | `0 KB` WASM; `~140–180 KB` gzipped JS (Three.js tree-shaken) | `+400–900 KB` gzipped Rust `.wasm` on top of `opensc4d.wasm` |
| **Binary mesh -> WebGL path** | Direct `Float32Array`/`Uint8Array` views into `THREE.BufferGeometry` (`Transferable`, zero JS-WASM bridge overhead) | Requires `wasm-bindgen` / `web-sys` wrappers over WebGL2/Three.js (`JS` interop layer anyway) |
| **`WebCodecs` + `mp4-muxer` + `fflate`** | First-class native TypeScript APIs and types; zero glue code | Requires custom `wasm-bindgen` extern bindings for `VideoEncoder`, `VideoFrame`, and muxer |
| **Code editor (`.scad`)** | Instant drop-in CodeMirror 6 with lightweight SCAD syntax highlighting | Needs JS interop wrapper around CodeMirror/Monaco |
| **Build toolchain & `-j3` budget** | Single native C++/Emscripten build (`-j3`) + fast Node/Vite (`< 3 s` HMR) | Adds Rust `cargo` + `dioxus-cli` + `wasm-bindgen` toolchain & extra RAM/disk |
| **Debugging & profiling** | Direct browser DevTools, source maps, Three.js Inspector | Dual-WASM stack traces (`opensc4d.wasm` + `ui.wasm`) |
| **ABI decoupling** | Clean `Opensc4dWorkerClient` protocol (`postMessage` + `OSC4` buffers) | Can wrap the exact same `opensc4d.worker.ts` later with zero C++ changes |

**Default Pick:** **TypeScript + Vite + Three.js** (`web/`). The Worker message protocol stays strictly framework-agnostic so an optional Dioxus shell can be swapped in over the identical Worker ABI without touching C++ or the Emscripten build.

### 3.2 3-Viewport Interactive Layout (Finalized Desktop Parity)

- **Top-Left — `V1` (`H₁` 3D slice):** Three.js WebGL2 viewport, RGB axis triad labeled from `OSC4` `axisLabels`, `OrbitControls`, camera lock toggle (`Lock V1↔V2`), and `$vpt`/`$vpr`/`$vpd` script-camera playback mode (auto-enabled when a script overrides `$vp*`, with manual orbit override).
- **Top-Right — `V2` (`H₂` 3D slice):** Synchronized Three.js viewport mirroring `V1`'s camera when locked.
- **Bottom — `V3` (`P = H₁ ∩ H₂` 2D intersection):** Crisp orthographic `<svg>` renderer using `fill-rule="evenodd"` on `v3.svgPathD`, pan/zoom transform, axis arrows labeled from `v3.axisLabels`, and parallel-hyperplane warning overlay when `H₁ ∥ H₂`.
- **Side Drawer — `4D Hyperplanes`:**
  - `H₁` and `H₂` editors (`nx, ny, nz, nw`, signed distance `d` slider + spinbox, quick axis presets `w=0 / x=0 / y=0 / z=0`, tilt presets).
  - `V3 Intersection Plane`: `Base space` (`H₁` / `H₂`), `Flip view side`, `Auto-flip toward portal (< 0)`, `Cross into other world at 0`, single **`Entry branch (H₁): +m / -m`** radio selector (automatically showing derived **`H₂ exit: → +m / → -m`** status), offset slider + `[Min, Max]` limits.
- **Collapsible Editor & Transport Bar:** Sample picker preloaded with `examples/4D/*.scad` (`saturn_4d_rings.scad`, `saturn_gateway_journey.scad`, `saturn_chase_cam.scad`, `subatomic_4d_atom.scad`, `tesseract_mvp.scad`, etc.), `F5 / Compile` button, `$t` scrubber with Play/Pause + FPS/Steps controls, and `Export Movie / PNG ZIP` dialog.

### 3.3 Static Hosting & Offline PWA

- Configure Vite with `base: "./"` and output directly to `docs/` (for GitHub Pages static deployment with zero backend).
- Add `web/public/manifest.webmanifest` (standalone display, icons, app name `opensc4D`).
- Add a versioned `Cache-First` Service Worker (`sw.js`, cache key `opensc4d-pwa-v1`) precaching:
  - App shell (`index.html`, JS/CSS bundles),
  - `opensc4d_wasm.js` + `opensc4d_wasm.wasm`,
  - `/fonts/fonts.conf`, `/fonts/LiberationSans-Regular.ttf`, `/fonts/LiberationSans-Bold.ttf`,
  - Bundled `examples/4D/*.scad`.
- Activate with `skipWaiting()` / `clients.claim()` and purge old cache keys on version bump.

---

## 4. Deterministic Client-Side Movie Export Architecture (Phase 5)

### 4.1 Why Not `ffmpeg.wasm` or `MediaRecorder`

- **`ffmpeg.wasm` rejected:** Adds a `~30 MB` download, requires `SharedArrayBuffer` (`COOP`/`COEP`) for practical speed, and bloats RAM on 4-thread machines.
- **`MediaRecorder` rejected:** Real-time wall-clock recording drops or duplicates frames whenever heavy 4D slices take longer than `1000 / fps` ms to compute.

### 4.2 Deterministic Frame Loop & Cancel Support

```text
for i = 0 .. N - 1  (N = round(fps * duration)):
  if abortController.signal.aborted -> clean up & return
  t = (N > 1) ? i / (N - 1) : 0
  res = await worker.compileFrame(scadSource, t, applyScriptOverrides = true)
  renderOffscreenComposite(res, layoutMode, width, height, hudOptions)
  await encodeOrStoreFrame(compositeCanvas, i, fps, keyFrame = (i % (fps * 2) === 0))
  updateProgressBar(i + 1, N, etaMs)
```

- Uses an `AbortController` connected to a **Cancel** button so exports can stop cleanly between frames.
- Honors the script's `$movie_view` (`"all"`, `"v1"`, `"v2"`, `"v3"`) as the default layout mode while allowing user override.

### 4.3 Selectable Composite Layout Modes (`1280x720` or `1920x1080`)

| Layout Mode | Geometry Allocation on Offscreen `<canvas>` | Notes |
| :--- | :--- | :--- |
| **`V1 Only`** | Full `W × H` | Ideal for `saturn_chase_cam.scad` (`$movie_view = "v1"`) |
| **`V1 + V2 Split`** | Left `⌊(W-2)/2⌋ × H` (`V1`), `2 px` divider, Right remaining `× H` (`V2`) | Side-by-side comparison of both 3D worlds |
| **`All 3 Views + HUD`** | Top `60%` height split evenly between `V1` and `V2`; bottom `40%` height full-width `V3` rendered via Canvas2D `new Path2D(v3.svgPathD)` (`"evenodd"`); optional translucent HUD strip | HUD prints `$t`, `H₁` & `H₂` equations, `V3` active source/offset, and `entryBranch → exitBranch` |

### 4.4 Primary Codec (`WebCodecs` + `mp4-muxer`) & Memory Safety

- Feature-detect `typeof VideoEncoder !== "undefined"` and verify H.264 profile support (`avc1.4d002a` Main Level 4.2 for `1080p`, `avc1.42001f` Baseline Level 3.1 fallback).
- Mux into `mp4-muxer` (`ArrayBufferTarget`, `fastStart: "in-memory"`, codec `"avc"`).
- **Mandatory backpressure & RAM/VRAM cleanup on every frame:**
  ```ts
  while (encoder.encodeQueueSize > 2) {
    await new Promise((r) => setTimeout(r, 8));
  }
  const frame = new VideoFrame(compositeCanvas, {
    timestamp: Math.round((i * 1_000_000) / fps),
    duration: Math.round(1_000_000 / fps),
  });
  try {
    encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
  } finally {
    frame.close(); // Immediately releases GPU/RAM backing store
  }
  ```
- Trigger Blob download as `<sample>_<WxH>_<fps>fps.mp4`, then release `target.buffer`.

### 4.5 Universal Lossless Fallback (`PNG ZIP` via `fflate`)

- Automatically offered when `WebCodecs` H.264 is unsupported (e.g., restricted browsers) or when the user selects **Lossless PNG Sequence (.zip)**.
- Encodes each composite frame via `compositeCanvas.toBlob(..., "image/png")` -> `Uint8Array`, streaming into an `fflate.Zip` instance with `ZipPassThrough` (store level `0`, zero double-compression CPU cost since PNG is already deflate-compressed).
- Keeps peak memory bounded by releasing each frame's `Blob` / `Uint8Array` right after pushing to the zip stream.

---

## 5. Step-by-Step Phased Execution Roadmap

Each phase is scoped to fit a single focused agent turn and respects `-j3` on every build.

### Phase 1 — Headless C++ `opensc4d_wasm_api` Adapter & Native Compile Check
- **Goal:** Create the pure headless C++ API layer and confirm zero Qt6/OpenGL dependencies.
- **Files to add/touch:** `src/wasm/opensc4d_wasm_api.h`, `src/wasm/opensc4d_wasm_api.cc`, minimal `CMakeLists.txt` hook.
- **Build & verify command:**
  ```bash
  cmake -B build-headless-4d -DCMAKE_BUILD_TYPE=Release -DNULLGL=ON -DHEADLESS=ON \
    -DENABLE_4D=ON -DEXPERIMENTAL=1 -DENABLE_CGAL=OFF -DENABLE_MANIFOLD=ON
  cmake --build build-headless-4d --target OpenSCADUnitTests -j3
  ./build-headless-4d/OpenSCADUnitTests "[4d]"
  ```
- **Acceptance criteria:** Compiles cleanly with `NULLGL=ON`, `ENABLE_CGAL=OFF`, `ENABLE_MANIFOLD=ON`; all 3-tier cache transitions and `OSC4` buffer headers pass unit assertions (opaque vs. translucent counts, `V3` SVG `fill-rule="evenodd"` paths, `entryBranch`/`exitBranch`).

### Phase 2 — Single-Threaded Emscripten `opensc4d.wasm` Build & Node Smoke Test
- **Goal:** Produce `opensc4d_wasm.js` + `opensc4d_wasm.wasm` (`worker-4d` target) and verify MEMFS font loading and binary buffer output.
- **Files to add/touch:** `CMakeLists.txt` (`WASM_BUILD_TYPE="worker-4d"` with `-sEXIT_RUNTIME=0 -sINVOKE_RUN=0`), `web/public/fonts/` (`fonts.conf`, `LiberationSans-Regular.ttf`, `LiberationSans-Bold.ttf`), `web/scripts/smoke_node.mjs`.
- **Build & verify command:**
  ```bash
  ./scripts/wasm-base-docker-run.sh emcmake cmake -B build-wasm-4d \
    -DWASM_BUILD_TYPE=worker-4d -DCMAKE_BUILD_TYPE=Release \
    -DENABLE_4D=ON -DEXPERIMENTAL=1 -DENABLE_CGAL=OFF -DENABLE_MANIFOLD=ON
  ./scripts/wasm-base-docker-run.sh cmake --build build-wasm-4d -j3
  node web/scripts/smoke_node.mjs
  ```
- **Acceptance criteria:** `smoke_node.mjs` loads `/fonts` into MEMFS, compiles `tesseract_mvp.scad` and `saturn_4d_rings.scad` (verifying `"-> TITAN"` text geometry succeeds without Fontconfig errors), tests Tier 2/3 slider latency, and prints valid `OSC4` triangle counts and `V3` `svgPathD`.

### Phase 3 — 3-Viewport Interactive Web SPA (`web/`)
- **Goal:** Build the TypeScript + Vite + Three.js interactive application wired to `opensc4d.worker.ts`.
- **Files to add:** `web/package.json`, `web/vite.config.ts`, `web/src/worker/opensc4d.worker.ts`, `web/src/worker/protocol.ts`, `web/src/viewer/Viewport3D.ts`, `web/src/viewer/Viewport2D.ts`, `web/src/ui/*`, copied/imported `examples/4D/*.scad`.
- **Acceptance criteria:** `V1`, `V2`, and `V3` match desktop outputs for `saturn_4d_rings.scad`, `saturn_gateway_journey.scad` (including `$vpd` zoom and static `V3`), `saturn_chase_cam.scad` (co-rotating `$vpr`/`$vpt`), `subatomic_4d_atom.scad`, and `tesseract_mvp.scad`. Slider drags coalesce cleanly via `genId` without dropping UI responsiveness; `Entry branch (H₁)` displays the derived `H₂` exit branch live.

### Phase 4 — Offline PWA & Static `docs/` Deployment
- **Goal:** Package the SPA for zero-backend GitHub Pages hosting with full offline support.
- **Files to add/touch:** `web/vite.config.ts` (`base: "./"`, `outDir: "../docs"`), `web/public/manifest.webmanifest`, `web/public/sw.js`.
- **Acceptance criteria:** Running `npm run build` populates `docs/`; serving `docs/` locally works offline after first load (airplane-mode reload loads app shell, `opensc4d.wasm`, fonts, and all 4D examples from `Cache-First` storage). Zero `COOP`/`COEP` headers required.

### Phase 5 — Deterministic Movie & Lossless PNG-ZIP Export
- **Goal:** Implement client-side export without `ffmpeg.wasm` or `MediaRecorder`.
- **Files to add:** `web/src/export/compositor.ts`, `web/src/export/movieExporter.ts` (`mp4-muxer` + `WebCodecs`), `web/src/export/zipExporter.ts` (`fflate` `ZipPassThrough`), `web/src/ui/ExportModal.ts`.
- **Acceptance criteria:** Exporting `saturn_gateway_journey.scad` (`All 3 Views + HUD`, `1280x720`) and `saturn_chase_cam.scad` (`V1 Only`, `1280x720`) produces smooth, zero-dropped-frame MP4 files with flat memory usage (`frame.close()` on every frame), responsive Cancel button, and working lossless PNG-ZIP fallback.
