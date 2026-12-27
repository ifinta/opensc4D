# opensc4D: Architecture Plan (MVP, locked scope)

*This plan builds on [opensc4D_feasibility_report.md](file:///home/ifinta/.gemini/antigravity-cli/brain/445eec43-bf73-454b-bce8-38da8a999651/opensc4D_feasibility_report.md). I didn't re-scan the repository. Where I name an existing API from memory, the text marks it **(verify)**; check those at the start of the phase that uses them.*

---

## 1. Locked Scope

| # | Decision |
|---|---|
| S1 | **No 4D OpenGL, no 4D picking, no 4D wireframe projections.** Every viewport is a standard OpenSCAD 3D or 2D view. |
| S2 | **Viewport 1 / Viewport 2:** arbitrary hyperplane slices `H₁: n₁·x = d₁` and `H₂: n₂·x = d₂` (any 4D orientation). Each yields a 3D `PolySet` for F6 (via Manifold) or `CSGProducts` for F5 (via OpenCSG). |
| S3 | **Viewport 3:** a 2D canvas showing the plane `P = H₁ ∩ H₂`. It's computed by cutting the **3D slice on H₁** with the **trace of H₂ inside H₁** (a 3D plane), using the existing `ManifoldGeometry::slice()` and Clipper2 path. The result is a `Polygon2d`. |
| S4 | **Engine:** Option B\*, "exact slice-first". The hyperplane is pushed down to each leaf: for a node transform `M(y) = L·y + t`, use `n' = Lᵀn` and `d' = d − n·t`. CSG between leaves happens in 3D with the existing booleans. |
| S5 | **Syntax:** `rotate(a, plane="xw")` and ordered lists `rotate([[a1,"xw"],[a2,"yz"]])`. The 3D form `rotate([x,y,z])` is unchanged. |
| S6 | **Modularity:** parallel types `Transform4d`, `BoundingBox4`, `PolySet4`. All new code sits behind the CMake option `ENABLE_4D` and the runtime feature `Feature::Experimental4D` (`--enable=4d`). |

**MVP non-goals:** native 4D `hull`/`minkowski`/`offset`/`resize`/`projection`; 4D file formats; glome or duocylinder primitives; the Python engine.

---

## 2. Math Conventions (single source of truth)

### 2.1 Types (`src/geometry/four/linalg4.h`)
```cpp
using Transform4d  = Eigen::Transform<double, 4, Eigen::Affine>;  // 5x5 homogeneous
using BoundingBox4 = Eigen::AlignedBox<double, 4>;
struct Hyperplane4 { Eigen::Vector4d n; double d; };  // normalized on construction: |n| = 1
struct HyperFrame  { Eigen::Vector4d o; Eigen::Matrix<double,4,3> E; };  // x = o + E p,  p = Eᵀ(x − o)
```

### 2.2 Plane rotations
- `R(a, "ij")` sends `e_i → cos a·e_i + sin a·e_j` and `e_j → −sin a·e_i + cos a·e_j`.
- Writing the plane the other way round flips the sign: `"ji"` with angle *a* is the same as `"ij"` with −*a*.
- This matches OpenSCAD's 3D rotations: `"xy"` is rotation about z, `"yz"` about x, `"zx"` about y.
- **Composition order:** `rotate([[a1,p1],[a2,p2],…])` gives `M = R(aₖ,pₖ)···R(a₂,p₂)·R(a₁,p₁)`. The first entry in the list is applied first, just as `rotate([x,y,z])` means `Rz·Ry·Rx`.
- Valid planes are any two distinct axes from `{x,y,z,w}`. Anything else raises a warning and gives the identity.

### 2.3 Canonical hyperplane frame `frame(H)`
- **Origin:** `o = d·n`, the point of H closest to the world origin.
- **Basis E:** pick the axis `k = argmax|n_k|` (on a tie, the highest index). Take the other three world axes in natural order (x < y < z < w), project each so it's perpendicular to `n`, and Gram–Schmidt them.
- **Consequence:** `n = e_w` gives `E = [e_x e_y e_z]` (the XYZ view), and `n = e_x` gives `E = [e_y e_z e_w]` (the YZW view). These are the Monge-style names. No handedness flip is applied.

### 2.4 Canonical frame of `P = H₁ ∩ H₂` (Viewport 3)
- **Parallel test:** `N = [n₁ᵀ; n₂ᵀ]`. If `|n₁·n₂| > 1 − 1e-9`, the hyperplanes are parallel. Viewport 3 then shows the message "H₁ ∥ H₂".
- **Origin:** `o₁₂ = Nᵀ(NNᵀ)⁻¹[d₁ d₂]ᵀ`, the point of P closest to the world origin.
- **2D basis F = [f₁ f₂]:** Gram–Schmidt of the world axes in order, after projecting them onto `span(n₁,n₂)^⊥`. Skip any axis whose projection has norm < 0.1. So `n₁ = e_w, n₂ = e_x` gives `F = [e_y e_z]`.
- **Rigid map from H₁ coordinates to the cut frame:** `T₁(p) = [q; z]`, where
  - `q = (FᵀE₁)p + Fᵀ(o₁ − o₁₂)` are the 2D coordinates;
  - `z = m·p − m·p₀`, with `m = g₁ × g₂`, `gᵢ = E₁ᵀfᵢ` and `p₀ = E₁ᵀ(o₁₂ − o₁)`.

  The vectors `g₁, g₂, m` are orthonormal, so `T₁` is a proper rigid motion (det = +1). Apply `T₁` to the 3D slice, then cut at `z = 0` to get the `Polygon2d` in F coordinates.
- **Built-in cross-check:** doing the same with `T₂` on the H₂ slice must give **the same polygon in the same coordinates**. This is a regression test.

### 2.5 Slicing rules
- **Push-down:** a leaf with accumulated transform `M = (L, t)` is sliced against `H' = {y : (Lᵀn)·y = d − n·t}` in its local space. A local point `y` on `H'` maps to view coordinates `p = Eᵀ(L·y + t − o)`.
- **`PolySet4` (tetrahedral boundary mesh):**
  - Compute each vertex's signed distance `sᵢ = n'·yᵢ − d'`.
  - Each tetrahedron yields nothing, a triangle, or a quad (split into two triangles).
  - Crossing vertices are keyed by edge `(i,j)`, which welds them into a watertight surface.
  - Each polygon is oriented to agree with `Eᵀ·N_tet`, where `N_tet` is the tetrahedron's outward 4D normal.
  - **ε policy:** treat `|s| < 1e-12·scale` as positive (symbolic perturbation).
- **Prism `C × [w₀,w₁]`** (`w_extrude`, `cube([x,y,z,w])`): split `n' = (a, n_w)`.
  - If `|n_w| > ε`: the section is `C ∩ slab{d' − n_w·w₁ ≤ a·x ≤ d' − n_w·w₀}` (bounds swap if `n_w < 0`). The 3D intersection is done in Manifold. It's then mapped by the affine 3D→3D map `x ↦ Eᵀ(L·(x, (d' − a·x)/n_w) + t − o)`.
  - Otherwise (H' contains the w-direction): take the planar cut of `C` by `a·x = d'` and extrude it over `[w₀,w₁]`, reusing the existing slice and `linear_extrude` code. Then apply the affine map.
  - Intervals are **closed**: a slice exactly at `w₀` or `w₁` returns the face.
  - The affine map can have a negative determinant. **(verify)** that `PolySet::transform` and Manifold's transform flip the winding in that case; `mirror()` already relies on it.

---

## 3. Data Flow

```mermaid
flowchart TD
  T["Tree (4D root detected by Dim4Analyzer)"] --> S1["SliceEvaluator(H1)"]
  T --> S2["SliceEvaluator(H2)"]
  G["GeometryEvaluator + GeometryCache (3D subtrees, e.g. w_extrude children)"] --> S1
  G --> S2
  S1 -->|"F6: Geometry 3D"| V1["Viewport 1: QGLView + PolySetRenderer"]
  S2 -->|"F6: Geometry 3D"| V2["Viewport 2: QGLView + PolySetRenderer"]
  S1 -->|"F5: CSGNode tree"| O1["CSGTreeNormalizer -> OpenCSGRenderer (V1)"]
  S2 -->|"F5: CSGNode tree"| O2["CSGTreeNormalizer -> OpenCSGRenderer (V2)"]
  S1 -->|"3D slice (Manifold path, always)"| C["PlaneCut4: apply T1, then slice at z=0"]
  C --> V3["Viewport 3: QGLView, ortho top view, Polygon2d"]
```

- Viewport 3 always uses the Manifold result of slice 1, **even in F5 mode**, because OpenCSG can't produce a 2D cut. With `ENABLE_MANIFOLD=OFF`, the fallback is the CGAL projection-cut path.
- `Slice4Worker` keeps one `GeometryEvaluator` (and its `GeometryCache`) alive across hyperplane changes. Moving a slider therefore only recomputes the leaf slices and the 3D booleans.

---

## 4. File List

`NEW` = new file (compiled only if `ENABLE_4D`). `HOOK` = a small edit to an existing upstream file, guarded by `#ifdef ENABLE_4D`.

| Phase | Kind | File | Purpose |
|---|---|---|---|
| 1 | HOOK | `CMakeLists.txt` | `option(ENABLE_4D "Enable experimental 4D (opensc4D)" OFF)`; `if(ENABLE_4D)` → `add_compile_definitions(ENABLE_4D)` and append the 4D sources to the core source list |
| 1 | HOOK | `src/Feature.h`, `src/Feature.cc` | `Feature::Experimental4D("4d", "Enable 4D geometry (opensc4D)")` |
| 1 | NEW | `src/geometry/four/linalg4.h/.cc` | Types from §2.1; `rotation4(a, plane)`, `parsePlane()`, `embed3(Transform3d)`, `isWPreserving(M)`, `block3(M)`, NaN/Inf checks, `frame(H)`, `cutFrame(H1,H2)` |
| 1 | HOOK | `src/core/Value.h/.cc` | `bool getVec4(double&x, double&y, double&z, double&w, double defaultval) const` |
| 1 | HOOK | `src/core/TransformNode.h` | `Transform4d matrix4; bool is4d = false;` |
| 1 | HOOK | `src/core/TransformNode.cc` | `rotate(plane=)`, plane lists, and 4-vector `translate`/`scale`/`mirror`; 5×5 `multmatrix`; `toString()` prints the 5×5 when `is4d` (**cache key, and must re-parse**) |
| 1 | HOOK | `src/geometry/GeometryEvaluator.cc` | In `visit(TransformNode)`: if `is4d` and the matrix is w-preserving, use `block3(matrix4)`; otherwise warn and drop the 3D child |
| 1 | NEW | `src/geometry/four/linalg4_test.cc` | Unit tests; uses the same harness as the existing `*_test.cc` files **(verify registration)** |
| 1 | NEW | `tests/data/scad/4D/rotate4_*.scad` + `tests/CMakeLists.txt` HOOK | Regression: `--enable=4d` dumps (echo/CSG) |
| 2 | NEW | `src/geometry/four/PolySet4.h/.cc` | `Geometry` subclass with `getDimension() == 4`; `vector<Vector4d> vertices`, `vector<std::array<int,4>> tets` (oriented); `getBoundingBox4()`; `transform4()` |
| 2 | HOOK | `src/geometry/Geometry.h` | `virtual void visit(const PolySet4&) {}`, a **non-pure** default so existing visitors don't break |
| 2 | NEW | `src/geometry/four/Slicer4.h/.cc` | `slicePolySet4(ps4, M, H, frame)` and `slicePrism(C3, w0, w1, M, H, frame)` (§2.5) |
| 2 | NEW | `src/geometry/four/PlaneCut4.h/.cc` | `cutSlice(geom3, H1, H2) → shared_ptr<const Polygon2d>`, using `T₁`, `ManifoldGeometry::slice()` **(verify: cuts at z=0)**, then `ClipperUtils::sanitize`; CGAL fallback |
| 2 | NEW | `src/core/Node4.h/.cc` | `Leaf4Node : LeafNode` (a virtual `slice()` plus `createGeometry()` returning `PolySet4`); `Cube4Node`; `WExtrudeNode` (children are 3D, the node is 4D) |
| 2 | HOOK | `src/core/primitives.cc` | `builtin_cube`: a 4-component `size` creates `Cube4Node` (after the feature check) |
| 2 | HOOK | `src/core/Builtins.cc` (or the registration site) | Register `w_extrude(h, center)` / `w_extrude([w0,w1])` |
| 2 | HOOK | `src/core/NodeVisitor.h` | `visit(State&, const Leaf4Node&)` and `visit(State&, const WExtrudeNode&)`, both defaulting to the `AbstractNode` overload |
| 2 | HOOK | `src/geometry/GeometryEvaluator.h/.cc` | Visiting a 4D node raises the error "4D object: needs a hyperplane view (GUI 4D mode or --h1)" |
| 2 | NEW | `src/geometry/four/Dim4Analyzer.h/.cc` | One traversal that marks which subtrees are 4D (recursion stops at `WExtrudeNode`) |
| 2 | NEW | `src/geometry/four/SliceEvaluator.h/.cc` | `NodeVisitor` keeping a `Transform4d` stack. Modes: `Geometry` (F6) and `CSG` (F5). Handles Root/Group/List/CsgOp/Transform/Color/Render/Leaf4/WExtrude; mixing 3D and 4D siblings is an error. CSG uses the existing 3D operator helpers (`ManifoldUtils::applyOperator3D`, `CGALUtils::applyOperator3D`, **(verify names)**). Keeps a per-run memo keyed by node index. |
| 2 | HOOK | `src/openscad.cc` (+ CLI option parsing) | `--h1 "nx,ny,nz,nw,d"`, `--h2 "…"`, `--view4 h1\|h2\|cut`: exports the slice as STL/OFF, or the cut as SVG/DXF |
| 2 | NEW | `src/geometry/four/Slicer4_test.cc`, `tests/data/scad/4D/tesseract_*.scad` | The analytic oracles in §6 |
| 3 | NEW | `src/gui/ViewportGrid.h/.cc` | Container: the existing `qglview` (reparented at runtime, so **no `.ui` edit**) plus `QGLView` #2 and #3 (#3 is ortho, top view, rotation locked); a "Lock V1↔V2 camera" toggle |
| 3 | NEW | `src/gui/HyperplaneDock.h/.cc` | Editors for `n₁, d₁, n₂, d₂` (4 spin boxes each, plus a `d` slider), presets (`w=c`, `x=c`, "tilt in XW by θ"), normalize, parallel warning |
| 3 | NEW | `src/gui/Slice4Worker.h/.cc` | QThread job computing (slice₁, slice₂, cut) for F6; 150 ms debounce; emits `done(g1, g2, poly2d)` |
| 3 | HOOK | `src/gui/MainWindow.h/.cc` | If 4D mode is enabled, create the grid and dock. In `actionRender*`, a 4D tree goes to `Slice4Worker` instead of `GeometryWorker`. In `compileCSG`/preview, a 4D tree goes to `SliceEvaluator(CSG)` per view, then `OpenCSGRenderer` per view. A `forEachView()` helper applies view-mode actions to all views. |
| 3 | HOOK (optional) | `src/glview/GLView.h/.cc` | `setAxisLabels({"Y","Z","W"})` for axis-aligned frames; otherwise `u,v,t` |

---

## 5. Phase Steps

### Phase 0: Baseline (prerequisite, 2–4 days)
1. `git submodule update --init --recursive` (the manifold, Clipper2, OpenCSG and mimalloc submodules are currently empty).
2. Configure and build with the defaults, then run `ctest`. Record the baseline pass/fail list.
3. Configure a second build directory with `-DENABLE_4D=ON` (empty at this point) to prove the option plumbing works.

### Phase 1: Gating, Math, Language (≈ 2–3 weeks)
1. Add the `ENABLE_4D` option and `Feature::Experimental4D`.
2. Implement `linalg4.h/.cc` (types, `rotation4`, `parsePlane`, `embed3`, `isWPreserving`, `block3`, `frame(H)`, `cutFrame(H1,H2)`).
3. Add `Value::getVec4`.
4. Extend `TransformNode`:
   - `rotate`: params `{"a","v","plane"}`.
     - `plane` given together with a scalar `a`: a single plane rotation.
     - `a` is a vector whose elements are `[number, string]` pairs: an ordered plane list (§2.2).
     - Otherwise: the legacy 3D code path, **bit-identical**.
   - `translate` / `scale` / `mirror`: a 4-component vector sets `is4d` (Householder for `mirror`).
   - `multmatrix`: accepts 5×5 (`is4d`) or 4×4 (legacy). Normalizes by `m(4,4)`.
   - Every 4D path calls `ExperimentalFeatureException::check(Feature::Experimental4D)`.
   - `toString()`: prints the 5×5 `multmatrix([[…]])` when `is4d`, and must round-trip through the parser.
5. `GeometryEvaluator::visit(TransformNode)`: apply the w-preserving rule from §4.
6. **Tests:**
   - Every plane rotation is orthogonal with det = +1.
   - `R(a,"ji") = R(−a,"ij")`.
   - `rotate(a, plane="xy")` equals `rotate([0,0,a])`.
   - Composition order works as specified.
   - A dumped 5×5 matrix re-parses to the same matrix.
   - The full legacy regression suite is **unchanged**.

**Done when:** the legacy tests are green with `ENABLE_4D` both ON and OFF, and the new unit tests are green.

### Phase 2: 4D Kernel, Slice-First Evaluator, CLI (≈ 3–4 weeks)
1. `PolySet4` plus the non-pure `GeometryVisitor::visit(const PolySet4&)` default.
2. `Node4`:
   - `Cube4Node` (with `center`). It slices by the prism rule, using `cube([x,y,z])` as C, and also provides `createGeometry()` as a `PolySet4`: 8 cubic cells × 6 tetrahedra = 48 tets.
   - `WExtrudeNode`.
3. `Slicer4`: `slicePolySet4` and `slicePrism` following §2.5, with edge-keyed welding, orientation and the ε policy.
4. `Dim4Analyzer`, then `SliceEvaluator`:
   - **Geometry mode:** at a leaf, push the hyperplane down and slice into a 3D PolySet in `frame(H)` coordinates. A `WExtrudeNode` evaluates its 3D children with the shared `GeometryEvaluator` (cached), then calls `slicePrism`. A `CsgOpNode` or group gathers its children's 3D results and calls the existing 3D operator.
   - Not yet supported over 4D children: `hull`, `minkowski`, `projection`, `resize`, `offset`. These raise an explicit error.
5. `PlaneCut4::cutSlice` (§2.4).
6. Add the CLI options `--h1/--h2/--view4` to `openscad.cc`.
7. Tests from §6, run headless through the CLI and the unit tests.

**Done when:** all oracles in §6 pass within tolerance 1e-9 (bounding boxes) and 1e-6 (volumes and areas).

### Phase 3: Three-Viewport GUI MVP (≈ 3–4 weeks)
1. `ViewportGrid`: reparent `qglview` as V1 at runtime. Create V2 and V3 (V3 has ortho projection, a top view and no rotation). Show it only when `ENABLE_4D` is compiled in, `--enable=4d` is on, and the root is 4D. Otherwise show the classic single view.
2. `HyperplaneDock`: defaults are `H₁: w = 0` and `H₂: x = 0`. Editing a value emits `hyperplanesChanged`.
3. `Slice4Worker` (F6): with the shared `GeometryEvaluator`, compute `SliceEvaluator(H₁)`, `SliceEvaluator(H₂)` and `cutSlice` → `PolySetRenderer` for V1, V2 and V3 (V3 renders `Polygon2d`).
4. F5: `SliceEvaluator(CSG mode)` for H₁ and H₂ → `CSGTreeNormalizer` → `CSGProducts` → `OpenCSGRenderer`, with one renderer per view (each `GLView` already has its own `opencsg_id`). V3 takes the Manifold cut.
5. MainWindow hooks: render/preview dispatch, `forEachView()` for view-mode actions (show edges, axes, ortho), the camera lock between V1 and V2, and status text giving each view's H.
6. Optional: per-view axis labels.

**Done when:** the MVP script below previews (F5) and renders (F6) in all three views. Dragging `d₁` updates V1 and V3 interactively (under 200 ms for the MVP model), and the legacy single-view mode is unaffected.

---

## 6. MVP Script & Analytic Oracles

```openscad
// run with --enable=4d
rotate(30, plane="xw")
  cube([2,2,2,2], center=true);        // ≡ w_extrude(2, center=true) cube(2, center=true)
```

| Case | Expected |
|---|---|
| `H₁: n=(0,0,0,1), d=0` (frame XYZ) | Box with `x ∈ ±1/cos30° = ±1.154701`, `y,z ∈ ±1`; volume `8/cos30° = 9.237604` |
| `H₂: n=(1,0,0,0), d=0` (frame YZW) | Box with `y,z ∈ ±1`, `w ∈ ±1.154701` |
| Cut `H₁ ∩ H₂` (F = [e_y e_z]) | Square `[−1,1]²`, area 4. The cut derived from H₁ **must equal** the one derived from H₂. |
| Push-down: `H: n = R·e_w = (−sin30°,0,0,cos30°), d=0` | Exact cube `2×2×2`, axis-aligned in its frame; volume 8 |
| CSG: `difference(){ cube([2,2,2,2],center=true); w_extrude(4,center=true) sphere(0.5); }` at `w=0` | Cube with a spherical cavity; volume `8 − (4/3)π·0.5³` (up to `$fn` tessellation) |
| `H₁ ∥ H₂` | Viewport 3 shows "parallel", and no crash |
| Prism `n_w = 0` branch: `H: n=(1,0,0,0), d=0.3` on the unrotated tesseract | Box with `y,z,w ∈ ±1` |
| Boundary: `H: w = 1` on the unrotated tesseract | Closed interval rule returns the face cube |

---

## 7. Risks to Watch During Coding
- **Cache keys:** every 4D node's `toString()` must encode all of its 4D parameters.
- **Upstream merges:** keep upstream hooks to one-line `#ifdef ENABLE_4D` blocks, and put all the logic in `src/geometry/four/`, `src/core/Node4.*` and the new GUI files.
- **APIs marked (verify):** `ManifoldGeometry::slice()` z-plane semantics; the names of the 3D operator helpers; the unit-test registration; `PolySet::transform` with det < 0.
