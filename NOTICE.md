# NOTICE — opensc4D

## License Overview

`opensc4D` is distributed under the **GNU General Public License, Version 2 or later (GPLv2+)**, subject to the CGAL linking exception preserved in [`COPYING`](COPYING). Upstream [`COPYING`](COPYING) remains completely unmodified to maintain full compliance with OpenSCAD's licensing terms.

---

## 1. Upstream Base Engine (OpenSCAD)

The core 3D CAD engine, scripting language parser and evaluator, CSG/Manifold/CGAL/OpenCSG integration, rendering pipeline, desktop application shell, test infrastructure, and original documentation are the work of the **OpenSCAD contributors**, licensed under **GPLv2+** (with the CGAL exception).

- Upstream project: <https://github.com/openscad/openscad>
- Copyright: Respective OpenSCAD contributors (see upstream repository history and file headers).

`opensc4D` is an independent derivative branch (`opensc4d`) and does not imply endorsement by the upstream OpenSCAD maintainers.

---

## 2. opensc4D 4D Engine Additions

All four-dimensional Euclidean geometry extensions and supporting multi-viewport tooling added on branch `opensc4d`—including:

- `src/geometry/four/` (4D linear algebra, `Transform4d`, `PolySet4`, `Slicer4`, `PlaneCut4`, `Dim4Analyzer`, `SliceEvaluator`, and associated tests)
- `src/core/Node4.*` (4D leaf and extrusion nodes such as `Cube4Node`, `WExtrudeNode`, and 4D primitive definitions)
- Multi-viewport 4D GUI components (`ViewportGrid`, `HyperplaneDock`, `Slice4Worker`, and related `#ifdef ENABLE_4D` integration hooks)

are authored by **István Finta (`ifinta on bitcointalk.org or ifinta66 on twitter/X`)** and licensed under **GPLv2+** (with the same CGAL exception as stated in [`COPYING`](COPYING)).

---

## 3. Intellectual Provenance of 4D Scientific Models & Hypotheses

The 4D scientific models, geometric simulations, conceptual frameworks, and documentation located in:

- `examples/4D/`
- `doc-4d/`

were originally conceived in **2020** by **István Finta** (`ifinta` on bitcointalk.org / `ifinta66` on X/Twitter) as part of the independent **Vortexledger / Zsozso** research line (<https://zsozso.info/pre-history/>).

**Statement of Independence:** These models, mathematical hypotheses, and research concepts were developed independently of third-party projects, libraries, and prior external research, and retain their original 2020 authorship and provenance by **István Finta** (`ifinta` / `ifinta66`).

The architecture, changes to upstream OpenSCAD, and core 4D logic and models in this project are the result of **human-led, AI-assisted engineering**—combining human design direction, selection, and mathematical modeling with rigorous verification and accelerated implementation.

**Collaboration Acknowledgements:**
- This software extension was developed with the assistance of AI pair-programming technologies, including Google Search AI, Google Gemini, and Antigravity (using Claude Opus, Gemini Carbon, and Gemini Helium models).
