# opensc4D — Roadmap & TODO

This document tracks upcoming engineering features, UI/UX refinements, and 4D physics/geometry simulation models planned for **opensc4D**.

---

## 1. 4D Animation, Image Sequences & Movie Export
- [ ] **Script-Driven Hyperplane Variables:** Expose special variables (`$h1_n`, `$h1_d`, `$h2_n`, `$h2_d`, `$v3_offset`) so `.scad` scripts can animate hyperplane orientations and cross-section sweeps directly using OpenSCAD's `$t` timeline variable.
- [ ] **Multi-Viewport `--animate` Support:** Extend CLI `--animate <frames>` and GUI *View → Animate* to render synchronized 3-viewport composite frames (`V1` + `V2` + `V3`) or individual per-viewport image sequences (`PNG`).
- [ ] **Direct Video Export (`ffmpeg`):** Add a one-click GUI action / CLI flag (`--video output.mp4`) piping rendered frame sequences directly to `ffmpeg` for smooth 30/60 fps 4D fly-through videos.

---

## 2. Engineering UI/UX & Branding Polish
- [ ] **OpenSc4D Identity:** Update application window titles, status bar prefixes, About dialog, and splash screen to **OpenSc4D — The Engineers' Solid 4D CAD Modeller**.
- [ ] **Flexible Viewport 3 (`V3` 2D Cut) Layout:** Allow detaching `V3` into a floating/dockable window or toggling it on/off so `V1` and `V2` can use maximum screen area during 3D inspection.
- [ ] **Visual Hyperplane Trace Indicators:** Render a subtle reference plane / line inside `V1` and `V2` showing the exact location of the `H₁ ∩ H₂` intersection plane (and its current `V3` offset) in real time.
- [ ] **Additional Hyperplane Presets:** Add quick-jump presets to `HyperplaneDock` (such as diagonal `H₃: x = w` / `45° XW` jump buttons and custom bookmark slots).

---

## 3. 4D Physics & Cosmology Simulation Models (`examples/4D/`)
- [ ] **Gravitational Lensing & Curved Light Geodesics:** Model a 4D gravitational potential well (`polytope4` / stepped `spherinder` funnel) with segmented 4D light trajectories that appear bent when sliced by a 3D hyperplane.
- [ ] **4D Black Hole & Spacetime Puncture:** Model a 3D space "puncture" / singularity funnel extending into the 4th dimension (`w`) and inspect its evolving 3D event-horizon cross-sections.
- [ ] **Subatomic Particle Cross-Sections:** Explore 4D topological structures (such as `duocylinder` / Clifford torus Hopf fibrations) sliced by moving and rotating 3D hyperplanes.

---

## 4. Advanced 4D Geometry Kernel (Long-Term)
- [ ] **Native 4D Operations:** Implement native 4D `hull()` (via CGAL dD convex hull or 4D Quickhull) and 4D bounding-box `resize()`.
- [ ] **Smooth Curved 4D Manifolds (SDF):** Integrate 4D signed-distance fields meshed via `Manifold::LevelSet` as a complementary leaf type for smooth spacetime curvature models.
- [ ] **4D Mesh Export & Projections:** Support `.off4` 4D polytope export and an optional convex-cell (`A2`) backend for exact 4D→3D solid projections.
- [ ] **Cross-Hyperplane Portal Rendering (True 4D Ray-Tracing Mode):** Optional ray-marching/portal mode allowing the camera to look through a 4D gateway cavity directly into the adjacent 3D hyperplane rather than the opposite side of the same slice.
