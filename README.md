> [!NOTE]
> **Looking for the original 3D OpenSCAD project?** This branch (`opensc4d`) extends OpenSCAD into four-dimensional Euclidean space. For the complete documentation, releases, and history of the original 3D project, visit the upstream [OpenSCAD repository](https://github.com/openscad/openscad). The original upstream README is preserved in full [below](#what-is-openscad).

> [!TIP]
> ### Live Browser App (Zero-Install WebAssembly)
>
> **[Launch opensc4D — Saturn Gateway Journey (`$t`) →](https://ifinta.github.io/opensc4D/?sample=saturn_gateway_journey)**
> *(Or open the default workspace at [ifinta.github.io/opensc4D](https://ifinta.github.io/opensc4D/) and pass `?sample=<name>` to deep-link any built-in `.scad` example.)*
>
> - **3 synchronized views:** Side-by-side `V1` ($H_1$) and `V2` ($H_2$) 3D hyperplane slices above the exact `V3` ($P = H_1 \cap H_2$) 2D intersection canvas.
> - **Interactive hyperplane controls:** Live `H₁` / `H₂` / `V₃` sliders with `−`/`+` fine-step buttons, axis presets, and kinematic `entryBranch → exitBranch` portal unfolding.
> - **`$t` 4D animation transport:** Sequential `Play`/pause loop with adaptive inter-frame wait and single-frame stepping across dynamic `$h1_n`, `$h2_n`, and `$vpt`/`$vpr`/`$vpd` overrides.
> - **Deterministic client-side movie export:** Frame-accurate **MP4 (WebCodecs H.264)**, **WebM (WebCodecs VP9/VP8)**, and **Lossless PNG Sequence (.zip)** exports with selectable `V1`, `V1+V2`, or `All 3 Views + HUD` layouts.
> - **Offline PWA support:** Runs locally in a single-threaded Web Worker with no backend, no install, and cached offline startup.

# opensc4D

**Scriptable solid modeling in 4D Euclidean space $(x, y, z, w)$ — built on OpenSCAD, viewed like an engineer.**

---

## The Story of opensc4D

**opensc4D** was born from a simple frustration and a classic engineering instinct. As a Mechanical Engineer trained in **Descriptive Geometry** (Monge-style multi-view projection), looking at 4D objects through tangled 4D-to-2D wireframe projections never felt solid enough to reason about geometry, clearances, or physical motion. On a flat 2D monitor, a hypercube projected into overlapping edges hides more than it reveals.

Monge taught engineers to understand complex 3D forms not by guessing at a single flat shadow, but by pairing exact, orthogonal views that share a common geometric reference. **opensc4D** brings that exact discipline to four dimensions `(x, y, z, w)`:

- **Two exact 3D hyperplane slices ($H_1$ and $H_2$):** Rather than collapsing the fourth dimension into a confusing wireframe, opensc4D cuts the 4D scene with two arbitrarily oriented 3D hyperplanes ($H_1: \mathbf{n}_1 \cdot \mathbf{x} = d_1$ and $H_2: \mathbf{n}_2 \cdot \mathbf{x} = d_2$). Each slice is a full, solid 3D world evaluated by OpenSCAD's proven **Manifold** (F6) and **OpenCSG** (F5) engines—complete with proper CSG booleans, lighting, shading, and solid cross-sections.
- **One exact 2D planar intersection ($P = H_1 \cap H_2$):** Just as Monge's views meet along a fold line, a third orthographic viewport renders the exact 2D plane where both hyperplanes intersect. Computed directly from the 3D slice by cutting along the trace of $H_2$ inside $H_1$, it ties both 3D worlds together—and guarantees mathematical consistency between them.
- **An *Exact Slice-First* architecture:** Every transformation is pushed straight down to the leaves in 4D space before slicing into 3D. CSG operations (`union`, `difference`, `intersection`) then execute reliably in 3D with OpenSCAD's existing kernels. No fragile 4D OpenGL pipeline, no lossy wireframes—just crisp, watertight solid geometry.

**opensc4D** was built iteratively in focused phases, carefully isolated behind `-DENABLE_4D=ON` and `--enable=4d` so upstream OpenSCAD remains intact:

1. **4D Linear Algebra & Language Foundation:** $5 \times 5$ homogeneous affine transformations (`Transform4d`), all 6 canonical Givens plane rotations (`rotate(a, plane="xw")` and ordered plane lists like `rotate([[a1, "xw"], [a2, "yz"]])`), 4-component `translate` / `scale` / `mirror`, and `5×5` `multmatrix` support.
2. **4D Primitives & Slice-First Kernel:** Dimension-aware geometry evaluation powering native 4D solids—including `cube([x, y, z, w])`, `w_extrude`, `hypersphere`, `spherinder`, `duocylinder`, and `polytope4`—plus tetrahedral boundary slicing and exact prism cross-sections.
3. **Live 3-Viewport Qt6 Interface:** A synchronized workspace uniting the two 3D hyperplane views ($H_1$, $H_2$), the locked 2D intersection canvas ($P = H_1 \cap H_2$), and interactive hyperplane controls—turning the screen into a live laboratory for modeling and testing physical and geometric hypotheses, such as 4D ring systems and curved trajectories.

```scad
// Run with --enable=4d
rotate(30, plane="xw")
  cube([2, 2, 2, 2], center=true);
```

For the full architectural specification and mathematical conventions, see [opensc4D_architecture_plan.md](doc-4d/4d/opensc4D_architecture_plan.md), and for upcoming research notes and roadmap items, see [TODO-4D.md](TODO-4D.md). Licensing (**GPLv2+** with the CGAL linking exception preserved in [COPYING](COPYING)) and provenance details are documented in [NOTICE.md](NOTICE.md).

### Gallery

| | |
| :---: | :---: |
| ![30-degree XW-rotated tesseract in opensc4D's three-viewport layout with the 4D Hyperplanes dock](doc-4d/4d/picts/000.png)<br>*First MVP render: a 30° XW-rotated tesseract across $H_1$ `(X,Y,Z)`, $H_2$ `(Y,Z,W)`, and $P = H_1 \cap H_2$ `(Y,Z)`.* | ![First working three-viewport 4D CAD render milestone](doc-4d/4d/picts/001.png)<br>*First milestone: celebrating the live three-viewport 4D hyperplane renderer.* |
| ![4D hypersphere planet core surrounded by a tilted duocylinder ring difference](doc-4d/4d/picts/002.png)<br>*Experiment 1: a `hypersphere` core with a `duocylinder` ring difference rotated in `xw` and `yw`.* | ![Stepped 4D spherinder gravity well intersected by a tilted w_extrude light ray](doc-4d/4d/picts/003.png)<br>*Experiment 2: a stepped `spherinder` gravity well with a tilted `w_extrude` ray at $w = -1.92$.* |
| ![w_extrude tesseract sliced at x = -1.26 showing a thin slab cross-section in V2](doc-4d/4d/picts/004.png)<br>*Sweeping $H_2$ to $x = -1.26$ on a 30° XW-rotated `w_extrude` tesseract as it exits the intersection plane.* | ![4D Saturn model with concentric hypersphere rings, Titan in H1, and Heaven in H2](doc-4d/4d/picts/005.png)<br>*4D Saturn model: concentric hypersphere rings, Titan along $X$ in $H_1$, and Heaven separated along $W$ in $H_2$.* |

---

## Support & Research Funding

**Support independent development:**

`opensc4D` is an independent open-source engineering and scientific visualization effort:

- **4D CAD engineering:** Advancing exact hyperplane slicing, new 4D primitives, CSG robustness, and performance across Linux, macOS, and Windows.
- **Geometric physics simulations:** Expanding reproducible 4D models, ring-system studies, and curved-trajectory experiments in `examples/4D/`.

### Ways to Support

- **Stellar Network (`XLM` / `USDC` / `ZSOZSO`):**
  - **Public Address:** `GCEXOW6CRC5E5ZTPRLTSZZIUAJNN6DARIBJK3MYAUQ45X7N4ZYFZPL4O`
  - **Memo:** Optional
  - **Accepted Assets:** `XLM`, `USDC` (Stellar), `ZSOZSO`, `AQUA`, and any trusted Stellar asset.

*(For research provenance and independent authorship notes, see [NOTICE.md](NOTICE.md) and <https://zsozso.info/pre-history/>.)*

---

## Building & Running on Linux (Debian Trixie / Qt6)

opensc4D builds natively with CMake and Qt6—no Docker required.

### 1. Initialize Submodules & Install Dependencies

```bash
git submodule update --init --recursive
sudo ./scripts/uni-get-dependencies.sh qt6
```

*(Install the required Qt6 and build libraries using `sudo` or root privileges.)*

### 2. Configure & Build Natively

```bash
cmake -B build-4d -DCMAKE_BUILD_TYPE=Release -DEXPERIMENTAL=1 -DENABLE_4D=ON -DUSE_QT6=ON
cmake --build build-4d -j3
```

*(Using `-j3` keeps peak memory comfortable during heavy CGAL/Manifold template builds; adjust `-j` to match your available RAM and CPU cores.)*

### 3. Launch the 4D GUI

On Wayland desktops, pass `QT_QPA_PLATFORM=xcb` for GLEW compatibility:

```bash
QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d examples/4D/saturn_4d_rings.scad
```

### 4. Syncing Upstream OpenSCAD Changes

Because **opensc4D** keeps all 4D math, geometry, and GUI extensions isolated in parallel modules (`src/geometry/four/`, `src/core/Node4.*`) behind `#ifdef ENABLE_4D` guards, pulling updates from the official OpenSCAD repository is straightforward and safe when tested on a temporary branch first:

1. **Fetch Upstream Updates into `master`:**
   ```bash
   git remote add upstream https://github.com/openscad/openscad.git 2>/dev/null || true
   git fetch upstream
   git checkout master
   git merge --ff-only upstream/master
   git push origin master
   ```

2. **Test the Merge on a Temporary Branch (`test-upstream-merge`):**
   ```bash
   git checkout opensc4d
   git checkout -b test-upstream-merge
   git merge upstream/master
   git submodule update --init --recursive
   ```

3. **If the Merge is Clean (No Conflicts):**
   Rebuild and run the 4D test suite to verify compatibility, then fast-forward `opensc4d` and delete the temporary branch:
   ```bash
   cmake --build build-4d --target OpenSCADUnitTests OpenSCADExe -j3
   QT_QPA_PLATFORM=offscreen ./build-4d/OpenSCADUnitTests "[4d]"
   git checkout opensc4d
   git merge test-upstream-merge
   git branch -d test-upstream-merge
   git push origin opensc4d
   ```

4. **If Merge Conflicts Occur (`CONFLICT`):**
   - Inspect conflicting files with `git status`. Almost all conflicts will be limited to `#ifdef ENABLE_4D` hook sites (e.g., `CMakeLists.txt`, `src/gui/MainWindow.cc`, `src/openscad.cc`).
   - Keep both the upstream improvement and the `#ifdef ENABLE_4D` block, stage the resolved files (`git add <file>`), complete the merge (`git commit`), and verify the build before merging into `opensc4d`.
   - If an upstream refactor is too invasive to resolve immediately, abort cleanly with `git merge --abort`, switch back (`git checkout opensc4d`), and remove the test branch (`git branch -D test-upstream-merge`).

---

## 4D Animation & Movie Export (`$t`)

Scripts can drive hyperplane orientations, intersection-plane offsets, and movie capture directly using OpenSCAD's `$t` timeline variable. When a script assigns any of these special variables, the **4D Hyperplanes** dock sliders track the live `$t`-driven values automatically:

| Variable | Type | Effect |
| :--- | :--- | :--- |
| `$h1_n`, `$h1_d` | `vec4`, number | Override `H₁` hyperplane normal (auto-normalized) and signed offset. |
| `$h2_n`, `$h2_d` | `vec4`, number | Override `H₂` hyperplane normal (auto-normalized) and signed offset. |
| `$v3_offset` | number | Shift the `V3` cutting plane along its normal inside the active 3D slice. |
| `$v3_source` | `"h1"` \| `"h2"` | Select which 3D hyperplane slice `V3` cuts. |
| `$v3_crossover` | bool | Enable angular-momentum-continuous `90°` hinge cross-over across `0` (`H₁` ↔ `H₂`). |
| `$v3_entry_branch` | `+1` \| `-1` \| `"+m"` \| `"-m"` | Select the `H₁` approach branch (`±m₁`) when `$v3_crossover` is enabled; automatically derives the momentum-continuous `H₂` exit branch (`±m₂`). |
| `$v3_flip` | bool | Mirror `V3`'s horizontal axis to inspect from the opposite side. |
| `$movie_view` | `"all"` \| `"v1"` \| `"v2"` \| `"v3"` | Choose composite 3-viewport capture (`"all"`, default) or a single viewport for animation dumps. |

### Included Animation Examples

- **[examples/4D/saturn_gateway_journey.scad](examples/4D/saturn_gateway_journey.scad)** — 3-viewport overview (`$movie_view = "all"`) of a winged spacecraft executing a smooth `smooth_quintic` 3-phase flight from Titan (`H₁: w = 0`, approaching along `-X`) through translucent Saturn's North Hexagonal Gateway, pivoting monotonically by `+90°` in `XW` (`-e_x → -e_w`), and exiting along **`-W`** into Heaven (`H₂: x = 0`, `w = -4.4`), with a smooth `$vpd` zoom-in during braking and the pivot while `V3` remains anchored on the true static intersection plane `P = H₁ ∩ H₂`.
- **[examples/4D/saturn_chase_cam.scad](examples/4D/saturn_chase_cam.scad)** — Single-viewport *Elite*-style dorsal chase camera (`$movie_view = "v1"`) whose `H₁` hyperplane co-rotates dynamically with the ship's monotonic `+90°` `XW` orientation so you ride directly behind the ship into the hexagonal shaft and out along **`-W`** toward Heaven.

### Rendering MP4 Movies (CLI + `ffmpeg`)

```bash
# 3-viewport overview movie (6 s at 30 fps)
QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d --animate 180 \
  --imgsize=1280,720 -o frame.png examples/4D/saturn_gateway_journey.scad
ffmpeg -framerate 30 -i frame%05d.png -c:v libx264 -pix_fmt yuv420p saturn_journey.mp4

# Co-rotating "Elite"-style chase camera (8 s at 25 fps)
QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d --animate 200 \
  --imgsize=1280,720 -o chase.png examples/4D/saturn_chase_cam.scad
ffmpeg -framerate 25 -i chase%05d.png -c:v libx264 -pix_fmt yuv420p saturn_chase.mp4
```

*(Pass `--view4 cut` to export only the 2D `V3` cross-section sequence.)*

### Sample Movie Captures & 4D Kinematic Continuity

The `$t`-driven 4D animation and multi-viewport movie export pipeline is live on `opensc4d`. In the Saturn gateway models, entering from `+X` (traveling along `-e_x` in `H₁: w = 0`), braking smoothly (`smooth_quintic`) to `v = 0` at `H₁ ∩ H₂`, and executing a single monotonic `+90°` `XW` pivot naturally rotates the ship's forward vector directly into **`-W` (`-e_w`)** in `H₂: x = 0` with zero angular-momentum reversal or camera/handedness flip. Heaven's hexagonal exit shaft and planet (`w = -4.4`) sit on **`-W`** to match that exact continuous trajectory.

The same kinematic rule is built into `V3`'s interactive portal cross-over (**`Cross into other world at 0`** in the **4D Hyperplanes** dock): choose one **`Entry branch (H₁)`** (`+m` or `-m`), and the **`H₂` exit branch** is derived automatically via `s₂ = -s₁ · sign((n₂ · E₁m₁)(n₁ · E₂m₂))`.

Two rendered captures are included directly in the repository (with full MP4 companions linked below):

| | |
| :---: | :---: |
| ![3-Viewport Overview](examples/4D/movies/saturn_4d_journey_mini.gif)<br>*Shows a winged probe entering Saturn's hexagonal gateway from Titan's space (`w = 0`, along `-X`), decelerating to zero velocity at the `H₁ ∩ H₂` intersection plane, pivoting `+90°` in `XW`, and accelerating out along `-W` into Heaven's space (`x = 0`). Full video: [saturn_4d_journey.mp4](examples/4D/movies/saturn_4d_journey.mp4).* | ![Elite-Style Chase Camera](examples/4D/movies/saturn_chase_elite_mini.gif)<br>*Single-viewport (`$movie_view = "v1"`) pilot perspective riding behind the vessel through the translucent gas giant and out toward Heaven along `-W`. Full video: [saturn_chase_elite.mp4](examples/4D/movies/saturn_chase_elite.mp4).* |

---

## Known Limitations & Architectural Trade-offs

- **3D Ray-Tracing / Portal Trade-off:** `opensc4D` intentionally reuses OpenSCAD's standard 3D renderer (`OpenCSG` / `Manifold`) on individual 3D hyperplane slices rather than implementing a full 4D ray-tracer. This keeps the codebase clean, fast, and aligned with upstream OpenSCAD, at the cost of one visual limitation: light rays stay inside the currently viewed 3D slice. Looking straight through a hollow cavity that reaches the `H₁ ∩ H₂` intersection plane reveals the *opposite side of the same 3D slice* (for example, seeing Titan through a through-tunnel in `H₁`) instead of rendering light rays crossing into the adjacent 3D hyperplane (such as seeing *Heaven* or *Hell*).
  - In [examples/4D/saturn_4d_rings.scad](examples/4D/saturn_4d_rings.scad), each polar gateway shaft is therefore sealed just before the intersection plane with a thin, labeled portal bulkhead (`"-> HEAVEN"`, `"-> HELL"`, `"-> TITAN"`) facing outward up the shaft.

> [!TIP]
> **Intuitive 3D→4D analogies:** Intersecting 3D hyperplanes and V3's interactive intersection-plane offset give concrete geometric form to classic cultural intuitions of hidden spatial portals: the parting of the Red Sea before Moses' people (a local 4D/hyperplane separation opening a passage), *"Open Sesame"* (a hidden spatial threshold opening into a concealed volume), and secret-world portals like *The Chronicles of Narnia* (the wardrobe threshold) or *Harry Potter* (stepping straight through a seemingly solid station pillar onto Platform 9¾).

| | |
| :---: | :---: |
| ![Sealed South Triangular Gateway in H1 (-> HELL) and H3 (-> TITAN) with the volcanic Hell planet visible](doc-4d/4d/picts/006.png)<br>*South Triangular Gateway (`$fn = 3`): sealed `-> HELL` bulkhead in $H_1$ (`w = 0`) and `-> TITAN` bulkhead in $H_3$ (`-0.71x + 0.71w = 0`) alongside the volcanic Hell planet.* | ![Sealed North Hexagonal Gateway in H1 (-> HEAVEN) and H2 (-> TITAN) with Heaven visible](doc-4d/4d/picts/007.png)<br>*North Hexagonal Gateway (`$fn = 6`): sealed `-> HEAVEN` bulkhead in $H_1$ (`w = 0`) and `-> TITAN` bulkhead in $H_2$ (`x = 0`) alongside Heaven.* |

---

## Upstream OpenSCAD README

The original OpenSCAD documentation is preserved below for reference.

[![GitHub (master)](https://img.shields.io/github/checks-status/openscad/openscad/master.svg?logo=github&label=build&logoColor=black&colorA=f9d72c&style=plastic)](https://github.com/openscad/openscad/actions)
[![CircleCI (master)](https://img.shields.io/circleci/project/github/openscad/openscad/master.svg?logo=circleci&logoColor=black&colorA=f9d72c&style=plastic)](https://circleci.com/gh/openscad/openscad/tree/master)
[![Coverity Scan](https://img.shields.io/coverity/scan/2510.svg?colorA=f9d72c&logoColor=black&style=plastic)](https://scan.coverity.com/projects/2510)

[![Visit our IRC channel](https://kiwiirc.com/buttons/irc.libera.chat/openscad.png)](https://kiwiirc.com/client/irc.libera.chat/#openscad)

# What is OpenSCAD?
<p><a href="https://opencollective.com/openscad/donate"><img align="right" src="https://opencollective.com/openscad/donate/button@2x.png?color=white" width="200"/></a>

OpenSCAD is a software for creating solid 3D CAD objects. It is free software and
available for Linux/UNIX, MS Windows and macOS.</p>

Unlike most free software for creating 3D models (such as the famous
application Blender), OpenSCAD focuses on the CAD aspects rather than the
artistic aspects of 3D modeling. Thus this might be the application you are
looking for when you are planning to create 3D models of machine parts but
probably not the tool for creating computer-animated movies.

OpenSCAD is not an interactive modeler. Instead it is more like a
3D-compiler that reads a script file that describes the object and renders
the 3D model from this script file (see examples below). This gives you, the
designer, complete control over the modeling process and enables you to easily
change any step in the modeling process or make designs that are defined by
configurable parameters.

OpenSCAD provides two main modeling techniques: First there is constructive
solid geometry (aka CSG) and second there is extrusion of 2D outlines. As the data
exchange format for these 2D outlines Autocad DXF files are used. In
addition to 2D paths for extrusion it is also possible to read design parameters
from DXF files. Besides DXF files OpenSCAD can read and create 3D models in the
STL and OFF file formats.

# Contents

- [Getting Started](#getting-started)
- [Documentation](#documentation)
    - [Building OpenSCAD](#building-openscad)
        - [Prerequisites](#prerequisites)
        - [Getting the source code](#getting-the-source-code)
        - [Building for macOS](#building-for-macos)
        - [Building for Linux/BSD](#building-for-linuxbsd)
        - [Building for Linux/BSD on systems with older or missing dependencies](#building-for-linuxbsd-on-systems-with-older-or-missing-dependencies)
        - [Building for Windows](#building-for-windows)
        - [Compilation](#compilation)

# Getting started

You can download the latest binaries of OpenSCAD at
<https://www.openscad.org/downloads.html>. Install binaries as you would any other
software.

When you open OpenSCAD, you'll see three frames within the window. The
left frame is where you'll write code to model 3D objects. The right
frame is where you'll see the 3D rendering of your model.

Let's make a tree! Type the following code into the left frame:

```scad
cylinder(h = 30, r = 8);
```

Then render the 3D model by hitting F5. Now you can see a cylinder for
the trunk in our tree. Now let's add the bushy/leafy part of the tree
represented by a sphere. To do so, we will union a cylinder and a
sphere.

```scad
union() {
    cylinder(h = 30, r = 8);
    sphere(20);
}
```

But, it's not quite right! The bushy/leafy are around the base of the
tree. We need to move the sphere up the z-axis.

```scad
union() {
    cylinder(h = 30, r = 8);
    translate([0, 0, 40]) sphere(20);
}
```

And that's it! You made your first 3D model! There are other primitive
shapes that you can combine with other set operations (union,
intersection, difference) and transformations (rotate, scale,
translate) to make complex models! Check out all the other language
features in the [OpenSCAD
Manual](https://en.wikibooks.org/wiki/OpenSCAD_User_Manual).

# Documentation

Have a look at the OpenSCAD Homepage (https://www.openscad.org/documentation.html) for documentation.

## Building OpenSCAD

To build OpenSCAD from source, follow the instructions for the
platform applicable to you below.

### Prerequisites

To build OpenSCAD, you need some libraries and tools. The version
numbers in brackets specify the versions which have been used for
development. Other versions may or may not work as well.

If you're using a newer version of Ubuntu, you can install these
libraries from aptitude. If you're using Mac, or an older Linux/BSD, there
are build scripts that download and compile the libraries from source.
Follow the instructions for the platform you're compiling on below.

* A C++ compiler supporting C++17
* [cmake (3.5 ->)](https://cmake.org/)
* [Qt (5.15 ->)](https://qt.io/)
* [QScintilla2 (2.9 ->)](https://riverbankcomputing.com/software/qscintilla/)
* [CGAL (5.4 ->)](https://www.cgal.org/)
 * [GMP (5.x)](https://gmplib.org/)
 * [MPFR (3.x)](https://www.mpfr.org/)
* [boost (1.70 ->)](https://www.boost.org/)
* [OpenCSG (1.4.2 ->)](http://www.opencsg.org/)
* [GLEW (1.5.4 ->)](http://glew.sourceforge.net/)
* [Eigen (3.x)](https://eigen.tuxfamily.org/)
* [glib2 (2.x)](https://developer.gnome.org/glib/)
* [fontconfig (2.10 -> )](https://fontconfig.org/)
* [freetype2 (2.4 -> )](https://freetype.org/)
* [harfbuzz (0.9.19 -> )](https://www.freedesktop.org/wiki/Software/HarfBuzz/)
* [libzip (0.10.1 -> )](https://libzip.org/)
* [Bison (2.4 -> )](https://www.gnu.org/software/bison/)
* [Flex (2.5.35 -> )](http://flex.sourceforge.net/)
* [pkg-config (0.26 -> )](https://www.freedesktop.org/wiki/Software/pkg-config/)
* [double-conversion (2.0.1 -> )](https://github.com/google/double-conversion/)

For the test suite, additional requirements are:
* Python3 (3.9 -> )
* [Ghostscript (10.x ->)](https://www.ghostscript.com/index.html)
* [Catch2 (3.0 ->)](https://github.com/catchorg/Catch2)

### Getting the source code

Install git (https://git-scm.com/) onto your system. Then run a clone:

    git clone https://github.com/openscad/openscad.git

This will download the latest sources into a directory named `openscad`.

To pull the various submodules, do the following:

    cd openscad
    git submodule update --init --recursive

### Contributing Changes

You can create an issue to plan and discuss your change by visiting https://github.com/openscad/openscad/issues.

If you want to work on an existing issue and plan to contribute changes via a PR later, you can assign the issue to yourself by commenting:

`/assign-me`

in a comment on the issue.

### Building for macOS

Prerequisites:

* Xcode
* automake, libtool, cmake, pkg-config, wget, meson, python-packaging (we recommend installing these using Homebrew)

Install Dependencies:

After building dependencies using one of the following options, follow the instructions in the *Compilation* section.

1. **From source**

    Run the script that sets up the environment variables:

        source scripts/setenv-macos.sh

    Then run the script to compile all the dependencies:

        ./scripts/macosx-build-dependencies.sh

2. **Homebrew** (assumes [Homebrew](https://brew.sh/) is already installed)

        ./scripts/macosx-build-homebrew.sh

### Building for Linux/BSD

First, make sure that you have git installed (often packaged as 'git-core'
or 'scmgit'). Once you've cloned this git repository, download and install
the dependency packages listed above using your system's package
manager. A convenience script is provided that can help with this
process on some systems:

    sudo ./scripts/uni-get-dependencies.sh qt6

After installing dependencies, check their versions. You can run this
script to help you:

    ./scripts/check-dependencies.sh

Take care that you don't have old local copies anywhere (`/usr/local/`).
If all dependencies are present and of a high enough version, skip ahead
to the Compilation instructions.

### Building for Linux/BSD on systems with older or missing dependencies

If some of your system dependency libraries are missing or old, then you
can download and build newer versions into `$HOME/openscad_deps` by
following this process. First, run the script that sets up the
environment variables.

    source ./scripts/setenv-unibuild.sh

Then run the script to compile all the prerequisite libraries above:

    ./scripts/uni-build-dependencies.sh

Note that huge dependencies like gcc, qt, or glib2 are not included
here, only the smaller ones (boost, CGAL, opencsg, etc). After the
build, again check dependencies.

    ./scripts/check-dependencies.sh

After that, follow the Compilation instructions below.

### Building on Nix

A [development Nix shell](scripts/nix) is included for local, incremental compilation.

### Building for Windows

OpenSCAD for Windows is usually cross-compiled from Linux. If you wish to
attempt an MSVC build on Windows, please see this site:
https://en.wikibooks.org/wiki/OpenSCAD_User_Manual/Building_on_Windows

MSVC build support has been added to OpenSCAD. For instructions on how to build it,
refer to [building with MSVC](doc/win-build.md).

To cross-build, first make sure that you have all necessary dependencies
of the MXE project ( listed at https://mxe.cc/#requirements ). Don't install
MXE itself, the scripts below will do that for you under `$HOME/openscad_deps/mxe`

Then get your development tools installed to get GCC. Then after you've
cloned this git repository, start a new clean bash shell and run the
script that sets up the environment variables.

    source ./scripts/setenv-mingw-xbuild.sh 64

Then run the script to download & compile all the prerequisite libraries above:

    ./scripts/mingw-x-build-dependencies.sh 64

Note that this process can take several hours, and tens of gigabytes of
disk space, as it uses the [https://mxe.cc](https://mxe.cc) system to cross-build many
libraries. After it is complete, build OpenSCAD and package it to an
installer:

    ./scripts/release-common.sh mingw64

For a 32-bit Windows cross-build, replace 64 with 32 in the above instructions.

### Building for WebAssembly

We support building OpenSCAD headless for WebAssembly w/ Emscripten, using a premade Docker image built in [openscad/openscad-wasm](https://github.com/openscad/openscad-wasm) (which also has usage examples)

#### Browser

The following command creates `build-web/openscad.wasm` & `build-web/openscad.js`:

```bash
./scripts/wasm-base-docker-run.sh emcmake cmake -B build-web -DCMAKE_BUILD_TYPE=Debug -DEXPERIMENTAL=1
./scripts/wasm-base-docker-run.sh cmake --build build-web -j2
```

[openscad/openscad-playground](https://github.com/openscad/openscad-playground) uses this WASM build to provide a [Web UI](https://ochafik.com/openscad2/) with a subset of features of OpenSCAD.

> [!NOTE]
> With a debug build (`-DCMAKE_BUILD_TYPE=Debug`), you can set C++ breakpoints in Firefox and in Chrome (the latter [needs an extension](https://developer.chrome.com/docs/devtools/wasm)).

#### Standalone node.js build

The following command creates `build-node/openscad.js`, which is executable (requires `node`):

```bash
./scripts/wasm-base-docker-run.sh emcmake cmake -B build-node -DWASM_BUILD_TYPE=node -DCMAKE_BUILD_TYPE=Debug -DEXPERIMENTAL=1
./scripts/wasm-base-docker-run.sh cmake --build build-node -j2
build-node/openscad.js --help
```

> [!NOTE]
> With a debug build (`-DCMAKE_BUILD_TYPE=Debug`), you can set C++ breakpoints in VSCode + Node ([needs an extension](https://code.visualstudio.com/docs/nodejs/nodejs-debugging#_debugging-webassembly)).

#### node.js module build

The following command creates `build-node/openscad.js`, which is a node module that can be imported into other node programs:

```bash
./scripts/wasm-base-docker-run.sh emcmake cmake -B build-node -DWASM_BUILD_TYPE=node-module -DCMAKE_BUILD_TYPE=Debug -DEXPERIMENTAL=1
./scripts/wasm-base-docker-run.sh cmake --build build-node -j2
```

Example usage:

```js
import OpenSCAD from "./build-node/openscad.js";

const instance = await OpenSCAD({
    noInitialRun: true,
    print: (text) => {
        console.debug('stdout: ' + text);
    },
    printErr: (text) => {
        console.debug('stderr: ' + text);
    },
});

const inFile = "model.scad";
const outFile = "model.stl";

instance.callMain([
    inFile,
    "-o", outFile,
    "--backend=manifold",
    "--export-format=binstl",
]);

// Model is now generated
```

### Compilation

First, run `cmake -B build -DCMAKE_BUILD_TYPE=RelWithDebInfo -DEXPERIMENTAL=1` to generate a Makefile in the `build` folder.
Without `CMAKE_BUILD_TYPE`, CMake adds no optimization flags and the build is much slower; use `Debug` instead of `RelWithDebInfo` for a debug build.

Then run `cmake --build build`. Finally, on Linux you might run `cmake --install build` as root.

If you had problems compiling from source, raise a new issue in the
[issue tracker on the github page](https://github.com/openscad/openscad/issues).

This site and it's subpages can also be helpful:
https://en.wikibooks.org/wiki/OpenSCAD_User_Manual/Building_OpenSCAD_from_Sources

Once built, you can run tests with `ctest` from the `build` directory.

Note: Both `cmake --build` and `ctest` accepts a `-j N` argument for distributing the load over `N` parallel processes.

### Running CI workflows locally

*   Install [circleci-cli](https://circleci.com/docs/2.0/local-cli/) (you'll need an API key)

    *Note*: we also use GitHub Workflows, but only to run tests on Windows (which we cross-build for in the Linux-based CircleCI workflows below). Also, [act](https://github.com/nektos/act) doesn't like our submodule setup anyway.

*   Run the CI jobs

	```bash
	# When "successful", these will fail to upload at the very end of the workflow.
	circleci local execute --job  openscad-mxe-64bit
	circleci local execute --job  openscad-mxe-32bit
	circleci local execute --job  openscad-appimage-64bit
	```

	*Note*: openscad-macos can't be built locally.

*   If/when GCC gets randomly killed, give docker more RAM (e.g. 4GB per concurrent image you plan to run)

*   To debug the jobs more interactively, you can go the manual route (inspect .circleci/config.yml to get the actual docker image you need)

	```bash
	docker run --entrypoint=/bin/bash -it openscad/mxe-x86_64-gui:latest
	```

	Then once you get the console:

	```bash
	git clone https://github.com/%your username%/openscad.git workspace
	cd workspace
	git checkout %your branch%
	git submodule init
	git submodule update

	# Then execute the commands from .circleci/config.yml:
	#    export NUMCPU=2
	#    ...
	#    ./scripts/release-common.sh -snapshot -mingw64 -v "$OPENSCAD_VERSION"
	```
