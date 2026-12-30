// =============================================================================
// portal_animate_4d.scad — Script-Driven 4D Hyperplane Animation Example ($t)
//
// GUI usage:
//   QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d examples/4D/portal_animate_4d.scad
//   Open View -> Animate, set FPS = 30, Steps = 60, and optionally check "Dump Pictures".
//
// Headless CLI usage (encode directly to MP4 with ffmpeg):
//   ./build-4d/openscad --enable=4d --animate 60 --imgsize=1280,720 \
//     -o frame.png examples/4D/portal_animate_4d.scad
//   ffmpeg -framerate 30 -i frame%05d.png -c:v libx264 -pix_fmt yuv420p out.mp4
//
// Export only V3 2D cross-section frames:
//   ./build-4d/openscad --enable=4d --animate 60 --view4 cut --imgsize=640,480 \
//     -o cut.png examples/4D/portal_animate_4d.scad
// =============================================================================

$fn = 32;

// Smooth sweep across one full cycle: 0 -> 1 -> 0
phase = 360 * $t;
sweep = sin(phase);

// Hyperplane H1 (V1): sweep w between -1.2 and +1.2
$h1_n = [0, 0, 0, 1];
$h1_d = 1.2 * sweep;

// Hyperplane H2 (V2): tilt smoothly in the XW plane (keeping H1 ∩ H2 non-parallel)
tilt = 25 * cos(phase);
$h2_n = [cos(tilt), 0, 0, sin(tilt)];
$h2_d = 0;

// Viewport 3 (P = H1 ∩ H2): Monge-unfolded portal offset sweep across 0
$v3_crossover = true;
$v3_offset    = 1.4 * cos(phase);
$v3_flip      = false;

// Capture all three synchronized viewports ("all", "v1", "v2", or "v3")
$movie_view = "all";

// Orbit 3D camera gently inside V1/V2
$vpr = [65, 0, 35 + 360 * $t];
$vpt = [0, 0, 0];
$vpd = 9;

// 4D scene: hypersphere core with an orthogonal duocylinder ring cut out
difference() {
  color([0.22, 0.55, 0.78])
    hypersphere(r = 1.8);

  rotate(30 * sin(phase), plane = "xw")
    color([0.92, 0.62, 0.25])
      duocylinder(r1 = 0.75, r2 = 2.4);
}

// Reference markers isolated in H1 (+x) and H2 (+w)
color([0.85, 0.35, 0.20])
  translate([1.4, 0, 0, 0])
    hypersphere(r = 0.35);

color([0.20, 0.80, 0.55])
  translate([0, 0, 0, 1.4])
    hypersphere(r = 0.35);
