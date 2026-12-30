# opensc4D — Roadmap & TODO

This document tracks upcoming engineering features, UI/UX refinements, 4D physics/kinematics hypotheses, cultural analogies, and visualization ideas planned for **opensc4D**.

---

## 1. Immediate Roadmap: `$t`-Driven Scripting, Animation & Movie Export
- [ ] **Immediate Next Step — `$t`-Driven Scripting & Time Parameterization:** Expose hyperplane and V3 cut parameters (`$h1_n`, `$h1_d`, `$h2_n`, `$h2_d`, `$v3_offset`, `$v3_source`) as special variables in `.scad` scripts so users can animate hyperplane sweeps, portal rotations, and 4D kinematics directly over OpenSCAD's `$t` timeline variable and export image sequences or movies.
- [ ] **Multi-Viewport `--animate` Support:** Extend CLI `--animate <frames>` and GUI *View → Animate* to render synchronized 3-viewport composite frames (`V1` + `V2` + `V3`) or individual per-viewport image sequences (`PNG`).
- [ ] **Direct Video Export (`ffmpeg`):** Add a one-click GUI action / CLI flag (`--video output.mp4`) piping rendered frame sequences directly to `ffmpeg` for smooth 30/60 fps 4D fly-through videos.

---

## 2. Engineering UI/UX & Branding Polish
- [ ] **OpenSc4D Identity:** Update application window titles, status bar prefixes, About dialog, and splash screen to **OpenSc4D — The Engineers' Solid 4D CAD Modeller**.
- [ ] **Flexible Viewport 3 (`V3` 2D Cut) Layout:** Allow detaching `V3` into a floating/dockable window or toggling it on/off so `V1` and `V2` can use maximum screen area during 3D inspection.
- [ ] **Visual Hyperplane Trace Indicators:** Render a subtle reference plane / line inside `V1` and `V2` showing the exact location of the `H₁ ∩ H₂` intersection plane (and its current `V3` offset) in real time.
- [ ] **Additional Hyperplane Presets:** Add quick-jump presets to `HyperplaneDock` (such as diagonal `H₃: x = w` / `45° XW` jump buttons and custom bookmark slots).

---

## 3. 4D Physics, Cosmology & Kinematics Hypotheses (to Model & Test in `opensc4D`)
- [ ] **Curved Space & Horizon Perception Analogy:** Just as an observer on a 2D ocean shore first sees ship masts, smoke, and island peaks emerging over the horizon before realizing Earth is a 3D sphere, investigate what astronomical phenomena (gravitational light bending around the Sun and galaxies, gravitational lensing, distant galaxy observations) reveal about our 3D space curving inside a $\ge 4\text{D}$ bulk.
- [ ] **Gravitational Lensing & Curved Light Geodesics:** Model a 4D gravitational potential well (`polytope4` / stepped `spherinder` funnel) with segmented 4D light trajectories that appear bent when sliced by a 3D hyperplane.
- [ ] **4D Black Hole & Spacetime Puncture:** Model a 3D space "puncture" / singularity funnel extending into the 4th dimension (`w`) and inspect its evolving 3D event-horizon cross-sections.
- [ ] **Photon Longevity & Information Propagation Speed:** Model and explore why photons travel across millions of light-years without stopping or losing baseline propagation, and compare $c$-bounded propagation within 3D space against subatomic non-local correlations ("spooky action at a distance" / higher-dimensional connectivity).
- [ ] **Subatomic & Biological Dimensionality (incl. Subatomic Particle Cross-Sections):** Explore 4D topological structures (such as `duocylinder` / Clifford torus Hopf fibrations sliced by moving and rotating 3D hyperplanes) and investigate whether biological structures/cells and subatomic particles exhibit 4D topology or rotational degrees of freedom (accepting the practical modeling trade-off of focusing rigorously on 4D first).
- [ ] **4D Kinematics & Continuous Momentum at Portal Hinges (`examples/4D/saturn_4d_rings.scad`):** Enforce physical continuity of momentum: a 3D spacecraft cannot instantaneously jump across a hyperplane hinge—it must decelerate smoothly to zero velocity at the `H₁ ∩ H₂` intersection plane, pivot/rotate its orientation into the target 3D hyperplane (guided by the polygonal tunnel geometry—e.g., hexagonal vs. triangular shafts—inspired by the *Elite* C64 docking computer), and accelerate out into the destination 3D space.
- [ ] **3D-in-4D Apparent Morphing & Sudden Alignment:** Model a rigid 3D object rotating in 4D space so that as it cuts obliquely through our observed 3D hyperplane, it initially appears as a shifting 2D cross-section and suddenly snaps into full 3D solid visibility only when aligned with our 3D plane.
- [ ] **Multi-Leaf 3D Universe Model & Supernova Genesis ("Cosmic Bush" Hypothesis):**
  - *Intersecting 3D Leaves in a $\ge 4\text{D}$ Bulk:* Model 3D universes as intersecting 3D manifolds ("leaves" of a higher-dimensional cosmic bush) embedded inside $\ge 4\text{D}$ bulk space.
  - *Hyperspherical Matter Accumulation & Inter-Leaf Gateways:* At the intersection loci where two or three 3D leaves meet (as modeled in `examples/4D/saturn_4d_rings.scad`), matter naturally accumulates and compresses into 4D hyperspherical "bubbles" constrained by the intersecting 3D sheets—acting simultaneously as physical mass concentrations and navigable inter-sheet gateways.
  - *Supernova Tear & Localized "Big Bang" Genesis:* When a massive star undergoes supernova collapse/explosion, extreme energy density tears or punctures the parent 3D manifold along a new higher-dimensional direction, injecting matter and energy into a newly formed 3D leaf—manifesting inside that newborn 3D space as a localized "Big Bang" (*genesis*). Gravity then continues drawing surrounding matter through the black-hole throat into the new leaf, seeding stars, planets, and subsequent secondary leaf intersections.
- [ ] **Subatomic Pulsating 4D Structures (`examples/4D/subatomic_4d_atom.scad`):** Extend the `examples/4D/subatomic_4d_atom.scad` prototype to model and inspect internal quark-like 4D sub-components and pulsating / standing-wave electron shells rotating across the `XW` and `YW` planes.

---

## 4. Cultural, Mythological & Intuitive 3D↔4D Analogies
- **Hidden & Underworld Threshold Legends:** *Orpheus and Eurydice* and *Savitri and Satyavan* (crossing spatial/ontological thresholds into concealed realms coexisting adjacent to our world), alongside classic portal analogies (*the parting of the Red Sea*, *"Open Sesame"*, *The Chronicles of Narnia* wardrobe, and *Harry Potter*'s Platform 9¾).
- **"Turning Into" an Intersecting 3D Plane (*Befordulás* / Hyperplane Rotation):** Folklore and fiction motifs where an entity spins or pivots out of our 3D hyperplane and vanishes or reappears—including *Szélkirály* (Wind King) legends, magical pivots, and *The Lord of the Rings* invisibility ring interpreted via subatomic-scale hyperplane rotation out of the ambient 3D slice.
- ***Seven-League Boots* (*Hétmérföldes csizma*) & "Hinge Walking":** Stepping across a 4D gorge or shortcut invisible within the individual intersecting 3D spaces, or walking along a shared 2D/3D "hinge" (`H₁ ∩ H₂`) without noticing an unfolded 3D hyperplane extending orthogonally (analogous to an ant or spider walking past the hinge of a folded/unfolded drop-leaf tabletop).

---

## 5. Future Visualization & Advanced 4D Geometry Kernel (Long-Term)
- [ ] **Future View Set — Arbitrary Curved 3D Hypersurface Slicing:** Investigate adding a new view mode capable of slicing 4D worlds not only with flat 3D hyperplanes, but with **arbitrary curved 3D manifolds/hypersurfaces** embedded in 4D (e.g., $w = f(x, y, z)$ gravitational potential wells or warped spacetime sheets).
- [ ] **Native 4D Operations:** Implement native 4D `hull()` (via CGAL dD convex hull or 4D Quickhull) and 4D bounding-box `resize()`.
- [ ] **Smooth Curved 4D Manifolds (SDF):** Integrate 4D signed-distance fields meshed via `Manifold::LevelSet` as a complementary leaf type for smooth spacetime curvature models.
- [ ] **4D Mesh Export & Projections:** Support `.off4` 4D polytope export and an optional convex-cell (`A2`) backend for exact 4D→3D solid projections.
- [ ] **Cross-Hyperplane Portal Rendering (True 4D Ray-Tracing Mode):** Optional ray-marching/portal mode allowing the camera to look through a 4D gateway cavity directly into the adjacent 3D hyperplane rather than the opposite side of the same slice.
