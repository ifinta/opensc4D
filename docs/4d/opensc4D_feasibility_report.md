# opensc4D — Architectural Feasibility Report

*Based on the workspace at `/home/ifinta/src/opensc4D` (upstream HEAD `e01ed6a41`). I haven't modified any code.*

---

## 0. Executive Summary

| Question | Verdict |
|---|---|
| Keep the declarative language? | **Yes, and cheaply.** The grammar already handles vectors of any length, and `.w` member access already exists. Almost all the language work is in the *builtin modules*, not in the parser. |
| Is 3D hardcoded? | **Yes, very deeply, but in a small number of places.** It comes down to one `#define` (`Transform3d`), one `BoundingBox` alias, `PolySet::vertices` being `Vector3d`, and the `State` matrix. About 27 files use `Transform3d`, 81 use `Vector3d`, and 80 use `PolySet`. |
| Can CGAL / Manifold / OpenCSG / Clipper do 4D? | **None of them do 4D natively.** They can all be **reused unchanged** if 4D geometry is turned into 3D *before* it reaches them. |
| Recommended engine | **Option B\*: "exact slice-first" hybrid.** Store 4D leaves as tetrahedral boundary meshes. Push the hyperplane down through the CSG tree, slice each leaf exactly into 3D, then run the existing **Manifold** booleans. Nothing is discretized along *w*, and both F5 (OpenCSG) and F6 (Manifold) are reused. Keep native 4D (Option A) as a later backend for exact projections of CSG results. |
| Multi-viewport GUI | **Very feasible.** OpenCSG multi-context support already exists (a per-`GLView` `opencsg_id`), Qt shared GL contexts are already on, and the renderers carry no per-context VAO state. The main cost is decoupling `MainWindow.cc`, which has 110 references to the single `qglview`. |
| MVP (tesseract, `XW` rotation, slice + projection in 2 views) | **Realistic in about 10–14 developer-weeks** if the 4D code lives in new files behind an `ENABLE_4D` CMake option and an experimental feature flag. |

> [!IMPORTANT]
> The key mathematical fact behind this recommendation: **hyperplane slicing distributes over the Boolean operations.** For a hyperplane *H*: `S_H(A ∪ B) = S_H(A) ∪ S_H(B)`, and the same holds for ∩ and −. Under an affine map, `S_H(M·A) = M·S_{M⁻¹H}(A)`. So the 4D CSG tree for one hyperplane collapses to a **structurally identical 3D CSG tree**, which the existing engines already evaluate. The operations that *don't* distribute are **projection, `hull`, `minkowski`, `offset` and `resize`**. Only these need native 4D treatment.

---

## 1. Core Architecture & Pipeline (current)

```mermaid
flowchart TD
  A[".scad text"] --> B["lexer.l / parser.y (flex+bison)"]
  B --> C["SourceFile AST: ModuleInstantiation, Expression, Assignment"]
  C --> D["instantiate() with BuiltinContext / ScopeContext"]
  D --> E["AbstractNode tree: CubeNode, TransformNode, CsgOpNode, ..."]
  E --> F["Tree (cache keys = node toString())"]
  F --> G1["F5 Preview: CSGTreeEvaluator"]
  F --> G2["F6 Render: GeometryEvaluator (NodeVisitor, post-order)"]
  G1 --> H1["CSGLeaf = PolySet + Transform3d + color"]
  H1 --> I1["CSGTreeNormalizer -> CSGProducts"]
  I1 --> J1["OpenCSGRenderer / ThrownTogetherRenderer"]
  G2 --> H2["LeafNode::createGeometry() -> PolySet / Polygon2d"]
  H2 --> I2["applyToChildren3D: Manifold or CGAL Nef; 2D: Clipper2"]
  I2 --> J2["PolySetRenderer / CGALRenderer"]
  I2 --> K["io/export_* (STL, OFF, 3MF, ...)"]
  J1 --> V["QGLView (single viewport) via GLView + Camera"]
  J2 --> V
```

| Stage | Key files | Notes |
|---|---|---|
| Lex/parse | [lexer.l](file:///home/ifinta/src/opensc4D/src/core/lexer.l), [parser.y](file:///home/ifinta/src/opensc4D/src/core/parser.y) | The grammar is dimension-agnostic. Vectors are lists of any length. |
| AST / values | [AST.h](file:///home/ifinta/src/opensc4D/src/core/AST.h), [Expression.cc](file:///home/ifinta/src/opensc4D/src/core/Expression.cc#L381-L420), [Value.h](file:///home/ifinta/src/opensc4D/src/core/Value.h#L378-L380) | `MemberLookup` already supports `v.w` and swizzles like `.xyzw`. `Value` has `getVec2` and `getVec3` but **no `getVec4`**. |
| Builtin modules | [Builtins.cc](file:///home/ifinta/src/opensc4D/src/core/Builtins.cc), [primitives.cc](file:///home/ifinta/src/opensc4D/src/core/primitives.cc#L894-L943), [TransformNode.cc](file:///home/ifinta/src/opensc4D/src/core/TransformNode.cc#L286-L312) | All primitives and transforms are registered by name with `Builtins::init`. **This is where most of the language work goes.** |
| Node tree | [node.h](file:///home/ifinta/src/opensc4D/src/core/node.h#L149), [NodeVisitor.h](file:///home/ifinta/src/opensc4D/src/core/NodeVisitor.h), [State.h](file:///home/ifinta/src/opensc4D/src/core/State.h#L62) | `LeafNode::createGeometry()` is the primitive factory. Traversal `State` carries a `Transform3d matrix_`. |
| Preview (F5) | [CSGTreeEvaluator.cc](file:///home/ifinta/src/opensc4D/src/core/CSGTreeEvaluator.cc), [CSGNode.h](file:///home/ifinta/src/opensc4D/src/core/CSGNode.h#L87-L101), [preview/](file:///home/ifinta/src/opensc4D/src/glview/preview) | Leaves get their geometry from `GeometryEvaluator`. OpenCSG then does image-based CSG on the GPU. |
| Render (F6) | [GeometryEvaluator.cc](file:///home/ifinta/src/opensc4D/src/geometry/GeometryEvaluator.cc), [manifold/](file:///home/ifinta/src/opensc4D/src/geometry/manifold), [cgal/](file:///home/ifinta/src/opensc4D/src/geometry/cgal), [ClipperUtils.cc](file:///home/ifinta/src/opensc4D/src/geometry/ClipperUtils.cc) | Dispatches on `getDimension()` (2 or 3). Results are cached via `GeometryCache` / `CGALCache`. |
| GUI threading | [GeometryWorker.cc](file:///home/ifinta/src/opensc4D/src/gui/GeometryWorker.cc#L37-L80), [MainWindow.cc](file:///home/ifinta/src/opensc4D/src/gui/MainWindow.cc#L2050-L2105) | F6 runs on a worker thread. `actionRenderDone` picks the renderer for the single `qglview`. |
| CLI | [openscad.cc](file:///home/ifinta/src/opensc4D/src/openscad.cc#L419-L510) | `do_export` → `instantiate` → `Tree` → `GeometryEvaluator`. **This is the best headless harness for 4D regression tests.** |

**Useful precedent already in the code:** the 2D↔3D relationship maps cleanly onto 3D↔4D.
- `projection(cut=true)` is a 3D→2D hyperplane slice ([GeometryEvaluator.cc L849-875](file:///home/ifinta/src/opensc4D/src/geometry/GeometryEvaluator.cc#L849-L875) uses `ManifoldGeometry::slice()`).
- `linear_extrude` is 2D→3D. Its 4D counterpart would be `w_extrude`, turning 3D into a 4D prism.
- `TransformNode` already applies a reduced matrix to lower-dimensional children ([L754-L769](file:///home/ifinta/src/opensc4D/src/geometry/GeometryEvaluator.cc#L754-L769) extracts a 3×3 `Transform2d` from the 4×4). The same pattern extends to 5×5 → 4×4.

---

## 2. The 3D Bottlenecks & Geometry Engines

### 2.1 Where 3D is hardcoded

| Hard-coding | Location | Blast radius |
|---|---|---|
| `#define Transform3d Eigen::Affine3d`, `BoundingBox = AlignedBox<double,3>` | [linalg.h L29-L34](file:///home/ifinta/src/opensc4D/src/geometry/linalg.h#L29-L34) | 27 files / 60 refs (`Transform3d`), 45 files / 120 refs (`BoundingBox`) |
| `Geometry::transform(const Transform3d&)`, `resize(Vector3d, Matrix<bool,3,1>)` | [Geometry.h L46-L50](file:///home/ifinta/src/opensc4D/src/geometry/Geometry.h#L46-L50) | Every geometry subclass |
| `PolySet::vertices` is `std::vector<Vector3d>` | [PolySet.h L25](file:///home/ifinta/src/opensc4D/src/geometry/PolySet.h#L25) | 80 files / ~600 refs; this is the 3D lingua franca |
| `GeometryVisitor` is a closed set (`GeometryList`, `PolySet`, `Polygon2d`, CGAL, Manifold) | [Geometry.h L61-L74](file:///home/ifinta/src/opensc4D/src/geometry/Geometry.h#L61-L74) | Adding a 4D type touches every visitor |
| Dimension dispatch `if (dim==2) … else if (dim==3)` | [GeometryEvaluator.cc L115-L137, L754-L773](file:///home/ifinta/src/opensc4D/src/geometry/GeometryEvaluator.cc#L115-L137) | 19 files / 35 `getDimension()` refs |
| `TransformNode::matrix` is `Transform3d`; `multmatrix` caps at 4×4; `toString()` prints 4×4 (this is the **cache key**) | [TransformNode.h L18](file:///home/ifinta/src/opensc4D/src/core/TransformNode.h#L18), [TransformNode.cc L228-L265](file:///home/ifinta/src/opensc4D/src/core/TransformNode.cc#L228-L265) | Core |
| `State::matrix_` is `Transform3d` | [State.h L62](file:///home/ifinta/src/opensc4D/src/core/State.h#L62) | All accumulating visitors (CSG preview) |
| `CSGLeaf { PolySet; Transform3d }` | [CSGNode.h L87-L101](file:///home/ifinta/src/opensc4D/src/core/CSGNode.h#L87-L101) | OpenCSG preview path |
| `CubeNode {x,y,z}` and its `toString()` | [primitives.h L43-L59](file:///home/ifinta/src/opensc4D/src/core/primitives.h#L43-L59) | Primitive cache keys |
| `Camera` / `GLView` axes, crosshairs, `$vpr/$vpt` | [Camera.h](file:///home/ifinta/src/opensc4D/src/glview/Camera.h), [GLView.h](file:///home/ifinta/src/opensc4D/src/glview/GLView.h) | Rendering (this stays 3D, which is correct) |

> [!NOTE]
> **Architectural decision: don't generalize `PolySet` or `Transform3d` to N dimensions.** Add *parallel* 4D types (`Transform4d`, `BoundingBox4`, `PolySet4`) and convert 4D → 3D at clearly defined boundaries (slice and projection). That keeps all ~600 `PolySet` call sites and the three 3D engines untouched. It also keeps the fork **rebaseable onto upstream OpenSCAD**, which matters a lot for long-term maintenance.

### 2.2 Engine-by-engine assessment

| Engine | Role today | Dimensionality | Reuse in opensc4D |
|---|---|---|---|
| **Manifold** (submodule) | Default fast 3D booleans, `slice()`, `project()`, hull | Strictly 3D (triangle 2-manifolds) | **Primary per-slice boolean engine.** `LevelSet` (an SDF → mesh mesher) is a bonus for curved 4D primitives. |
| **CGAL** (Nef_3, Polyhedron_3, Surface_mesh; Gmpq exact) | Exact fallback, `cgalutils-project.cc` | Nef is 2D/3D only (see [cgal.h](file:///home/ifinta/src/opensc4D/src/geometry/cgal/cgal.h)). CGAL *does* ship a dD kernel and dD convex hull / triangulation packages, but no maintained dD Boolean/Nef package. | Exact 3D fallback per slice. Its **dD convex hull** is a candidate for a native 4D `hull()`. |
| **OpenCSG** (GPU image-space CSG) | F5 preview | Depth-buffer based, inherently 3D | **Reusable unchanged** for hyper-slice previews, because CSG products of sliced leaves are valid 3D CSG products. Can't do projections of CSG results. |
| **Clipper2** | 2D polygon booleans and offset | 2D | Unchanged. Still used for the 2D layer and for slicing 3D slices into 2D drawings. |

### 2.3 Option A: Native 4D polytope / CSG engine, then slice or project

| Sub-variant | How it works | Pros | Cons |
|---|---|---|---|
| **A1. 4D BSP trees** (Naylor/Thibault) | Space partitioned by 3-hyperplanes. Booleans by tree merging. Slicing restricts every node hyperplane to *H*, giving a 3D BSP, then a mesh. | Dimension-agnostic algorithm. Exact with rational arithmetic. | Tree blow-up. Numerically fragile in doubles. Converting the BSP to a mesh needs cell enumeration. Slow for curved (finely tessellated) primitives. |
| **A2. Convex-cell decomposition** (H-representation, a "4D Nef-lite") | A solid is a union of convex cells, each `{x : Aᵢx ≤ bᵢ}`. ∩ concatenates the half-spaces and checks emptiness with an LP. A − B splits A into ≤ *m* cells, where *m* is the facet count of B. | Simple and robust with exact LP. **Projections are exact** (project each convex cell = 3D hull of projected vertices). Excellent for prismatic engineering parts. | Cell count grows multiplicatively under repeated differences. Curved primitives (hyperspheres) mean thousands of facets. Union stays non-disjoint, so volumes and exports need care. |
| **A3. Tetrahedral boundary-mesh Booleans** (a "4D Manifold") | Generalizes Manifold: intersect boundary 3-cells in 4D, re-tetrahedralize, then classify inside/outside. | The "proper" solution. Gives an explicit 4D B-rep, so it supports export, true projection and hidden-line work. | **Research-grade.** Needs robust 4D predicates, constrained tetrahedralization of cut cells (TetGen-class difficulty) and degeneracy handling. This is multi-person-year work. |

### 2.4 Option B: Discretized hyper-slicing on the existing 3D engines

Sample *N* values `w_k`, build a 3D slice of every primitive at each `w_k`, then run Manifold/CGAL on each slice.

- **Pros:** zero new Boolean code, and the slices are embarrassingly parallel.
- **Cons in the naive form:** it's only correct for the *axis-aligned* family `w = const`. A 4D rotation mixing `w` with `x/y/z` turns the stack into an oblique slicing problem. The 4D object also only "exists" as a sample set, so projections, volumes and 4D export become approximate.

### 2.5 Recommended: Option B\* "Exact slice-first" hybrid

This refines B and removes its weaknesses:

1. **Leaf representation `PolySet4`.** The boundary of a 4D solid is a closed 3-manifold, stored as `Vector4d` vertices plus **tetrahedral 3-cells**. This mirrors how `PolySet` stores a 3D solid as its 2D boundary. A tesseract is 8 cubic cells, i.e. 40–48 tetrahedra.
2. **Hyperplane push-down.** For each viewport, `H = {x ∈ ℝ⁴ : n·x = d}` with an orthonormal in-plane frame `E = [e₁ e₂ e₃]`. A new `SliceEvaluator` (a `NodeVisitor`) accumulates `Transform4d` exactly as `CSGTreeEvaluator` accumulates `Transform3d`. At each leaf it can either:
   - transform the leaf's 4D vertices to world space and slice there (general), or
   - map *H* into local space (`n' = Lᵀn`, `d' = d − n·t` for `M(y) = Ly + t`) and slice **analytically**. For example, a glome of radius *r* cut at distance *d* is a sphere of radius `√(r²−d²)`, tessellated in 3D with `$fn`. This gives much better quality than slicing a tessellated glome.
3. **Exact tet slicing.** A 3-simplex in ℝ⁴ cut by a hyperplane gives ∅, a triangle or a planar quad. Across a closed tet boundary these pieces form a **closed, orientable triangle 2-manifold**: the exact boundary of the 3D cross-section. It goes into `MeshGL`/`PolySet` and from there into the unchanged Manifold pipeline. This is marching tetrahedra without a grid. The only error comes from the leaf's own tessellation, and **nothing is discretized along *w***.
4. **CSG.** The 4D `CsgOpNode` tree is evaluated as a **3D** tree of sliced leaves, reusing `applyToChildren3D` verbatim.
5. **Prisms come almost for free.** For a 3D solid *C*, `w_extrude(C, [w₀,w₁])` cut by `n₃·x + n_w·w = d` gives `C ∩ slab{d − n_w·w₁ ≤ n₃·x ≤ d − n_w·w₀}` followed by an affine map into *H*'s frame. That's an exact 3D Manifold intersection with no 4D mesh at all. **The tesseract is then just `w_extrude(2, center=true) cube(2, center=true)`.**
6. **Non-distributive operations** (`hull`, `minkowski`, `projection`, `resize`) on 4D children are evaluated natively:
   - `hull`: 4D convex hull (CGAL dD or a 4D quickhull), and a convex polytope is trivially sliceable.
   - `resize`: needs only a 4D bounding box.
   - Until these exist, they raise a clear "not yet supported for 4D children" error.
7. **Projection viewports.** These are orthogonal ℝ⁴→ℝ³ projections that drop one axis, i.e. Monge's coordinate 3-spaces.
   - **Lines:** project the 4D edges (1-skeleton) of leaves, like ThrownTogether mode. This is exact and cheap, and it's the true descriptive-geometry view.
   - **Solid shadow:** convex leaves use the 3D hull of the projected vertices (exact). CSG results use the union of the slices from an *N*-slice sweep along the projection direction. That's the only place Option B's discretization remains, and it's clearly labelled as approximate.
   - **Later:** an A2 convex-cell backend makes CSG-result projections exact.

| Criterion | A (native 4D) | B (naive stacks) | **B\* (recommended)** | C (4D SDF + `Manifold::LevelSet`) |
|---|---|---|---|---|
| Slice exactness | Exact | Only at sampled `w` | **Exact for any hyperplane** | Grid-limited, rounds sharp edges |
| Arbitrary 4D rotations | Yes | Poor | **Yes** | Yes (trivial) |
| Exact projection of CSG result | Yes | No | Leaves yes, CSG approximate (A2 later) | No |
| New Boolean code | Very large | None | **None** (reuses Manifold) | None (`min`/`max`) |
| Interactive w-slider | Re-slice the 4D B-rep (fast) | Pick a precomputed layer | Re-run 3D CSG per slice (ms–s, cacheable) | Re-mesh (slowish) |
| Fits OpenSCAD's mesh philosophy | Yes | Yes | **Yes** | Partly |
| MVP effort | Months to years | Weeks | **Weeks** | Weeks |

> [!TIP]
> Treat Option C (4D signed-distance functions meshed through Manifold's `LevelSet`) as a **complementary leaf type** for organic or curved 4D shapes, not as the main engine. Engineering geometry needs sharp edges and exact planar faces, which B\* keeps.

> [!WARNING]
> **Degeneracy:** slicing exactly through a boundary cell gives a zero-thickness result. For example, the slice `w = 0` of `w_extrude(h=1)` without centering. OpenSCAD's `projection(cut=true)` at a coplanar face has the same problem. Define explicit closed-interval semantics, or apply a documented ε-nudge, and cover it with regression tests.

---

## 3. Language, Math & Primitives

### 3.1 Parser / AST
- **Grammar ([parser.y](file:///home/ifinta/src/opensc4D/src/core/parser.y)): no changes required.** `[x,y,z,w]` is already a valid vector, and new modules (`w_extrude`, `hypersphere`) are just names looked up in `Builtins`.
- `v.w` and `.xyzw` swizzles already exist ([Expression.cc L381-L420](file:///home/ifinta/src/opensc4D/src/core/Expression.cc#L381-L420)). Promote vector swizzles from experimental status.
- Add `Value::getVec4(x,y,z,w, default)` next to `getVec3` ([Value.h L378-L380](file:///home/ifinta/src/opensc4D/src/core/Value.h#L378-L380)).
- Optional special variables: `$slice = [n4, d]` or `$w`, giving scripted or animated slicing (`$t` → `w`).

### 3.2 Math layer (new `geometry/linalg4.h`)
- `using Transform4d = Eigen::Transform<double, 4, Eigen::Affine>;` Its `.matrix()` is the **5×5 homogeneous matrix**. Eigen supports this natively, and 5×5 doubles (200 bytes) aren't a "fixed-size vectorizable" type, so there are no alignment pitfalls. `Vector4d` (32 bytes) *is* vectorizable, so follow the existing `EIGEN_MAKE_ALIGNED_OPERATOR_NEW` practice.
- `using BoundingBox4 = Eigen::AlignedBox<double, 4>;`
- **Embedding rule:** `Transform3d` ↔ `Transform4d` with `w` fixed (block-diagonal). Every existing 3D transform embeds losslessly.

### 3.3 Rotations: 6 planes, no axes

In 4D, a rotation fixes a **plane**, not an axis. SO(4) has dimension 6, with the planes `xy, xz, xw, yz, yw, zw`. A general rotation is a *double rotation*, with two angles in two completely orthogonal planes.

| Syntax (proposed) | Meaning |
|---|---|
| `rotate([ax, ay, az])` | **Unchanged.** Rotations in planes `yz`, `zx`, `xy`, with `w` fixed. |
| `rotate(a, plane="xw")` | Simple (Givens) rotation: `e_x → cos a·e_x + sin a·e_w`, `e_w → −sin a·e_x + cos a·e_w` |
| `rotate(a=[θ1, θ2], planes=["xw","yz"])` | Explicitly ordered composition. A double rotation if the planes are orthogonal. |
| `rotate(a, u=[..], v=[..])` | Rotation in the plane spanned by `u, v` (Gram–Schmidt inside). Generalizes axis-angle. |
| `multmatrix(m)` | Accepts 4×4 (embedded) or 5×5. Last-row normalization as today. |
| `mirror([a,b,c,d])` | Householder `I − 2nnᵀ/‖n‖²`. Generalizes the current code directly. |
| `translate`, `scale`, `resize` | 4-vectors. A 3-vector implies `w = 0` / `1` / auto. |

The sign conventions must match OpenSCAD's right-hand rule for `xy`/`yz`/`zx`. Document a fixed composition order for multi-plane input, since rotations don't commute. For animation and interpolation, offer the **isoclinic quaternion-pair** form `x ↦ q_L·x·q_R` later.

Code impact: `builtin_rotate`, `builtin_multmatrix` and the other builtins in [TransformNode.cc](file:///home/ifinta/src/opensc4D/src/core/TransformNode.cc#L82-L265). `TransformNode` gains a `Transform4d` plus an `is4D` flag. **`toString()` must print the 5×5 when 4D**, because it's the geometry cache key. In the evaluator, a 3D child under a `w`-mixing transform is an error or warning; otherwise the 4×4 block is extracted, as is already done for 2D.

### 3.4 Primitives (descriptive names matter in 4D)

"Hypercylinder" is ambiguous in 4D, so I propose precise products of balls (B) and intervals (I):

| Module | Set | Leaf strategy in B\* |
|---|---|---|
| `cube([x,y,z,w])` / `tesseract()` | I⁴ | `PolySet4` (8 cubes → tets) or the prism shortcut |
| `w_extrude(h, center)` { 3D } | C × I | Analytic slab-intersection (§2.5). **Gives the MVP's tesseract.** |
| `hypersphere(r)` (glome) | B⁴ | Analytic slice (sphere) plus a `PolySet4` tessellation (Hopf coordinates / subdivided 16-cell) for projection |
| `spherinder(r, h)` | B³ × I | Prism of a sphere |
| `cubinder(r, h)` | B² × I² | Prism of a cylinder |
| `duocylinder(r1, r2)` | B² × B² | Analytic slice + `PolySet4` |
| `polytope4(points, cells)` | General | Analogue of `polyhedron()`: vertices + tetrahedral or polyhedral 3-cells |
| `w_rotate_extrude()` *(later)* | Spin of a 3D half-space profile about a plane | Analogue of `rotate_extrude` |

Each needs a `LeafNode` subclass whose `toString()` includes all 4D parameters, a `createGeometry()` returning `PolySet4`, and optionally an analytic `slice(const Hyperplane4&)` fast path.

---

## 4. Multi-Viewport GUI Strategy

### 4.1 What already helps
- `GLView` gets a **unique per-instance `opencsg_id`** and calls `OpenCSG::setContext()` on each paint ([GLView.cc L100, L276](file:///home/ifinta/src/opensc4D/src/glview/GLView.cc#L100)). So OpenCSG already supports several simultaneous views.
- `Qt::AA_ShareOpenGLContexts` is set ([openscad_gui.cc L124](file:///home/ifinta/src/opensc4D/src/openscad_gui.cc#L124)), and the renderers use VBOs only (no VAOs, which can't be shared). GPU buffers are therefore shareable across widgets.
- `Renderer` is a polymorphic object attached per view (`GLView::setRenderer`). Each viewport naturally owns its own `PolySetRenderer`/`OpenCSGRenderer` over its own 3D-derived geometry.
- Each `QGLView` owns a `Camera` and emits `cameraChanged()`. That signal is the hook for synchronization.

### 4.2 What hurts
- [MainWindow.ui L152](file:///home/ifinta/src/opensc4D/src/gui/MainWindow.ui#L152) hard-codes one `QGLView qglview`, and [MainWindow.cc](file:///home/ifinta/src/opensc4D/src/gui/MainWindow.cc) uses it **110 times** (render-mode switches, view actions, measurement, export camera, animation, viewport control).
- The axes, crosshairs and scale markers in `GLView` assume X/Y/Z labels.
- Picking/measurement ([Measurement.cc](file:///home/ifinta/src/opensc4D/src/gui/Measurement.cc), [MouseSelector.cc](file:///home/ifinta/src/opensc4D/src/gui/MouseSelector.cc)) returns 3D points in *view* space. They'd have to be mapped back to 4D through the view's frame `E`.

### 4.3 Proposed design
```mermaid
flowchart LR
  R["4D root (node tree + cached PolySet4 leaves)"] --> D1["ViewDerivation: Slice(n,d,E)"]
  R --> D2["ViewDerivation: Projection(drop w)"]
  R --> D3["ViewDerivation: Projection(drop z)"]
  D1 --> G1["3D PolySet / CSGProducts"] --> V1["QGLView #1 (primary qglview)"]
  D2 --> G2["3D PolySet + 4D edge lines"] --> V2["QGLView #2"]
  D3 --> G3["..."] --> V3["QGLView #3"]
  V1 <-- "CameraSync policy" --> V2
```

- **`ViewportGrid` widget** (a `QSplitter` or grid layout, holding 1–4 `QGLView`s) replaces the single widget. **Keep the first view named `qglview`** so all 110 references keep working. Then gradually route view actions to an `activeView()` (the last one focused).
- **`ViewSpec` per view:** the type (Slice / Projection / plain 3D), the hyperplane (`n`, `d`) or the dropped axis, axis labels for the 3-frame, and a camera-sync group.
- **Camera synchronization policies:**
  - *Locked*: identical `vpr`/`vpt`/`vpd`.
  - *Monge-linked*: views sharing two axes keep them aligned on screen. For example, `XYZ` and `XYW` share the XY plane, which acts like Monge's ground line.
  - *Free*.
- **Hyperplane control dock:** a w-slider and a 4D normal editor, built the same way as [ViewportControl](file:///home/ifinta/src/opensc4D/src/gui/ViewportControl.cc). Slider changes trigger re-slicing **on a worker thread**, with debounce and a per-`(n,d)` cache.
- **F6:** after `GeometryWorker` finishes, compute a 3D result per view, then a `PolySetRenderer` per view.
  **F5:** run `CSGTreeEvaluator` once per slice view, with leaves replaced by their slices. The `CSGTreeNormalizer` / `OpenCSGRenderer` path is reused **unchanged**.
- **Descriptive-geometry extras (Phase 5+):**
  - **Linked picking:** selecting a 4D vertex highlights its images in every view and draws ordinal (reference) lines between aligned views.
  - Visible/hidden edge classes in projection views.

**Alternative considered:** a single `QOpenGLWidget` subdivided with `glViewport`/scissor. It's more GPU-efficient, but it breaks the per-widget mouse handling, `MouseSelector` and the camera code. **Not recommended.** Two to four `QOpenGLWidget` FBOs are trivial for modern GPUs at CAD polygon counts.

**Feasibility: high.** The risk is in refactoring `MainWindow`, not in OpenGL.

---

## 5. Phased Engineering Roadmap (MVP)

**MVP acceptance script**
```openscad
// opensc4D MVP
rotate(30, plane="xw")
  w_extrude(2, center=true) cube(2, center=true);   // tesseract
// View 1: slice w = 0      View 2: projection XYZ (drop w)
```
**Analytic test oracles** for a side-2 tesseract rotated by θ = 30° in the XW plane:
- **Slice at w = 0:** a box `(2/cos θ) × 2 × 2`, so the x-extent is ≈ 2.309 (valid for |θ| ≤ 45°).
- **Projection to XYZ:** a box whose x-extent is `2(cos θ + sin θ)` ≈ 2.732.

| Phase | Scope | Key deliverables | Build-safety measures | Est. |
|---|---|---|---|---|
| **0. Baseline** | Get a green build of the unmodified fork | `git submodule update --init --recursive` (**the submodules `manifold`, `Clipper2`, `OpenCSG` and `mimalloc` are currently not checked out**), then CMake configure, build, `ctest` | Record the baseline test results | 2–4 days |
| **1. Feature gating** | Scaffolding | `option(ENABLE_4D …)` in [CMakeLists.txt](file:///home/ifinta/src/opensc4D/CMakeLists.txt#L41-L79); `Feature::Experimental4D("4d", …)` in [Feature.cc](file:///home/ifinta/src/opensc4D/src/Feature.cc#L28-L45); new dirs `src/geometry/four/`, `tests/data/scad/4D/` | With `ENABLE_4D=OFF` the build is byte-identical to upstream behaviour | 2–3 days |
| **2. Math & language core** | Pure math, no rendering | `linalg4.h` (`Transform4d`, `BoundingBox4`, `Hyperplane4`, Givens builders); `Value::getVec4`; `TransformNode` 4D matrix + 5×5 `toString`; `rotate(plane=…, u/v=…)`, 4-vector `translate`/`scale`/`mirror`, 5×5 `multmatrix` | Unit tests: orthogonality, det = +1, plane-rotation composition, and **all existing 3D regression outputs unchanged** | 2–3 wk |
| **3. 4D geometry kernel** | Leaves + slicer + projector | `PolySet4 : Geometry` (dim 4) and `GeometryVisitor` hook; `cube([x,y,z,w])`; `WExtrudeNode`; `Slicer4` (tet → tri/quad, vertex welding, orientation, ε rules); `Projector4` (drop axis; hull for convex; edge skeleton) | Headless CLI: `--slice "n=[0,0,0,1],d=0"` / `--project4 xyz`, exporting STL/OFF. Golden tests against the oracles above | 3 wk |
| **4. Slice-first CSG** | Option B\* | `SliceEvaluator` (accumulates `Transform4d`, slices leaves, reuses `applyToChildren3D` → Manifold); mixed-dimension rules; clean errors for `hull`/`minkowski`/`projection` over 4D children | CLI regression: tesseract ∖ spherinder slices at several `w` values and rotations; volume checks | 2–3 wk |
| **5. Multi-viewport GUI (MVP)** | Two synchronized views | `ViewportGrid` (primary `qglview` + 1 extra `QGLView`); `ViewSpec`; hyperplane dock with w-slider; per-view F6 rendering; per-view axis labels; Locked/Monge camera sync | GUI hidden unless the `4d` feature is enabled | 3–4 wk |
| **MVP ✔** | | Tesseract + XW rotation, slice view + projection view, interactive `w` | | **≈ 10–14 dev-weeks** |
| 6. Preview & UX | | F5 OpenCSG for slice views; 4D edge wireframe in projection views; animated slice via `$t`; up to 4 views (`XYZ`, `XYW`, `XZW`, `YZW`) | | 3–4 wk |
| 7. Primitive library | | `hypersphere`, `spherinder`, `cubinder`, `duocylinder`, `polytope4`; analytic slice fast paths | | 3–5 wk |
| 8. Native-4D ops | | 4D `hull` (CGAL dD / quickhull), 4D bbox `resize`, `.off4`/JSON 4D import/export, linked picking + ordinal lines | | 4–6 wk |
| 9. Optional engine | | A2 convex-cell backend for exact projections of CSG results | Behind its own option | Open-ended |

### Risk register
| Risk | Mitigation |
|---|---|
| `MainWindow` coupling (110 `qglview` refs) | Keep `qglview` as the primary view and introduce `activeView()` incrementally |
| Slice degeneracies on boundary cells | Explicit interval semantics, ε-policy, dedicated regression tests |
| Glome / duocylinder tessellation growth (O(`$fn³`) tets) | Analytic slice paths; tessellate in 3D after slicing |
| Cache correctness | Every 4D node's `toString()` must encode all 4D parameters (5×5 matrix, w-sizes) |
| Upstream drift | Put 4D code in new files, with minimal hooks in upstream files guarded by `#ifdef ENABLE_4D`, and rebase regularly |
| Python engine ([src/python](file:///home/ifinta/src/opensc4D/src/python)) has its own primitive bindings | Keep `ENABLE_PYTHON=OFF` for now |
