Stay strictly on branch `opensc4d`. Do NOT scan or modify any C++ source files (to save tokens).

Your task is to update `README.md` in English so it serves as a clear, inspiring landing page for **opensc4D**:

1. **Read `README.md` and `docs/4d/opensc4D_architecture_plan.md` first** (and check `ls -la docs/4D/picts/` if the folder already exists).
2. **Structure of the updated `README.md`:**
   - **Top Notice:** Right at the top, include a clear note and link pointing readers to the upstream [OpenSCAD repository](https://github.com/openscad/openscad) for the full documentation and history of the original 3D project.
   - **The Story of opensc4D (Early Section):** Add a dedicated section near the beginning telling the story of how **opensc4D** was conceived and built:
     - Created from a **Mechanical Engineering and Descriptive Geometry (Monge-style multi-view projection)** perspective to explore 4D Euclidean space `(x, y, z, w)` on a 2D monitor.
     - Instead of confusing 4D wireframe projections, it renders **two arbitrary 3D hyperplane slices** ($H_1$ and $H_2$, each a full 3D world evaluated by OpenSCAD's `Manifold` and `OpenCSG` engines via an *Exact Slice-First* architecture) alongside **their exact 2D planar intersection ($P = H_1 \cap H_2$)**.
     - Built iteratively in focused phases—from 5×5 homogeneous matrices (`Transform4d`) and 6-plane Givens rotations to 4D primitives (`cube([x,y,z,w])`, `w_extrude`, `hypersphere`, `spherinder`, `duocylinder`, `polytope4`) and the live 3-viewport Qt6 interface—to model and test physical and geometric hypotheses (such as 4D ring systems and curved trajectories).
   - **Gallery (At the end of the Story section):** Embed the six screenshots from `docs/4D/picts/` (`000.png`, `001.png`, `002.png`, `003.png`, `004.png`, `005.png`) with concise, descriptive alt-text captions.
   - **Building & Running on Linux (Debian Trixie / Qt6):** Near the end of the `opensc4D` section (before the preserved original OpenSCAD README content), document the exact native build and launch steps used on this system:
     - Submodule initialization (`git submodule update --init --recursive`) and dependency setup (`./scripts/uni-get-dependencies.sh qt6`).
     - Native CMake configuration and build without Docker:
       `cmake -B build-4d -DCMAKE_BUILD_TYPE=Release -DEXPERIMENTAL=1 -DENABLE_4D=ON -DUSE_QT6=ON`
       `cmake --build build-4d -j$(nproc)`
     - Running the 4D GUI (including the `QT_QPA_PLATFORM=xcb` flag for Wayland/GLEW compatibility):
       `QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d examples/4D/Saturn-Modell-2020-2026-copyright-by-ifinta.scad`
3. **Preserve the existing upstream `README.md` content** cleanly below the new `opensc4D` sections so nothing from OpenSCAD is lost.

After editing `README.md`, show me a brief summary of the changes (do not commit yet until I place the images into `docs/4D/picts/` and review).
