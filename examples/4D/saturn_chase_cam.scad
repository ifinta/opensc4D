// =============================================================================
// saturn_chase_cam.scad — Co-Rotating "Elite"-Style Chase-Camera 4D Flight
//
// Copyright (C) 2020–2026 István Finta (ifinta)
// License: GNU General Public License v2.0 or later (GPLv2+); see ../../COPYING
//          and ../../NOTICE.md for full attribution and licensing terms.
//
// Single-viewport ("v1") pilot/chase-camera companion to saturn_gateway_journey.scad:
//   - H1 rotates continuously with the ship's 4D XW orientation:
//       $h1_n = [-sin(pivot_angle), 0, 0, cos(pivot_angle)], $h1_d = 0.0
//   - Kinematic continuity: entering along -e_x in H1 and rotating monotonically by
//     +90° in XW naturally aligns the ship's forward vector along -e_w in H2 with
//     zero angular-momentum reversal (and zero handedness flip at pivot = 45°).
//   - The camera tracks the ship's exact 3D position inside four::frame(H1) and
//     co-rotates with its forward vector AND axial roll across the 4D transition.
//   - 4-stage C2 smooth_quintic zoom & flight schedule:
//       Stage 1 (t: 0.00 -> 0.15): Wide framing ($vpd = 9.5) showing Titan, 5 rings,
//                                  translucent Saturn, and the ship at x = 7.5.
//       Stage 2 (t: 0.15 -> 0.40): Smooth zoom-in ($vpd: 9.5 -> 1.8) entering the hex
//                                  shaft and braking to v = 0 at H1 ∩ H2 (origin).
//       Stage 3 (t: 0.40 -> 0.65): Close-up hold ($vpd = 1.8) during the +90° XW pivot
//                                  and 180° axial roll inside translucent Saturn.
//       Stage 4 (t: 0.65 -> 1.00): Accelerate out along -W (0 -> -12.0) while zooming out
//                                  ($vpd: 1.8 -> 16.5), framing the rings and Heaven.
//
// Render movie via CLI + ffmpeg (8 s at 25 fps):
//   QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d --animate 200 \
//     --imgsize=1280,720 -o chase.png examples/4D/saturn_chase_cam.scad
//   ffmpeg -framerate 25 -i chase%05d.png -c:v libx264 -pix_fmt yuv420p saturn_chase.mp4
// =============================================================================

$fn = 22;
$movie_view = "v1";

// --- SIMA S-GÖRBE (C2 folytonos gyorsulás/lassulás: v(0)=0, v(1)=0, a(0)=0, a(1)=0) ---
function clamp01(u) = max(0, min(1, u));
function smooth_quintic(u) = let(c = clamp01(u)) c * c * c * (c * (c * 6 - 15) + 10);
function v_cross(a, b) = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
];

// Pontos OpenSCAD $vpr = [rx, ry, rz] kinyerése a GLView kamera-ortogonális bázisából:
//   M = R_x(90 - rx) * R_y(-ry) * R_z(-rz), sorai: [r_cam, f_cam, u_cam]
function vpr_from_axes(r_cam, f_cam, u_cam) =
    let(
        b = asin(max(-1, min(1, r_cam[2]))),
        cb = cos(b),
        a = (abs(cb) > 1e-6) ? atan2(-f_cam[2], u_cam[2]) : atan2(u_cam[1], f_cam[1]),
        g = (abs(cb) > 1e-6) ? atan2(-r_cam[1], r_cam[0]) : 0
    )
    [90 - a, -b, -g];

// --- 4-SZAKASZOS IDŐPONTBONTÁS ---
t_zoom_in_start = 0.15; // Stage 1 vége: ráközelítés kezdete
t1_end          = 0.40; // Stage 2 vége: megállás a metszéssíknál
t2_end          = 0.65; // Stage 3 vége: 90° XW forduló + 180° axiális hengeredés vége

// Mozgási és forgási S-görbék [0..1]
u_approach = smooth_quintic($t / t1_end);
u_pivot    = smooth_quintic(($t - t1_end) / (t2_end - t1_end));
u_depart   = smooth_quintic(($t - t2_end) / (1.00 - t2_end));

// Kamera-közelítés / távolodás S-görbéi [0..1]
zoom_in  = smooth_quintic(($t - t_zoom_in_start) / (t1_end - t_zoom_in_start));
zoom_out = smooth_quintic(($t - t2_end) / (1.00 - t2_end));

// --- 4D ÚTVONAL ÉS KÖVETŐ H1 HIPERSÍK ---
pivot_angle = 90 * u_pivot;   // 0° (Titan tér, -X) -> +90° (Heaven tér, -W)
roll_angle  = 180 * u_pivot;  // Sima 180°-os axiális hengeredés a hatszögletű aknában

// H1 követi a hajó aktív 3D terét (-e_x -> -e_w folytonos +90° XW fordulattal):
//   t <= 0.40: [ 0, 0, 0, 1] (w = 0, Titan világa)
//   t >= 0.65: [-1, 0, 0, 0] (x = 0, Heaven világa)
h1_nx = -sin(pivot_angle);
h1_nw = cos(pivot_angle);
$h1_n = [h1_nx, 0, 0, h1_nw];
$h1_d = 0.0;

// H2 rögzítve a Heaven világán (x = 0)
$h2_n = [1, 0, 0, 0];
$h2_d = 0.0;

$v3_offset    = 0.0;
$v3_crossover = false;

// Az űrhajó pozíciója a 4D térben:
//   Megközelítés: x = 7.5 -> 0.0 (w = 0, haladás -X irányba)
//   Forduló:      x = 0.0, w = 0.0 (áll és +90°-kal fordul XW-ben: -e_x -> -e_w)
//   Kilépés:      w = 0.0 -> -12.0 (x = 0, haladás -W irányba impulzusváltás nélkül)
ship_x = 7.5 * (1.0 - u_approach);
ship_w = -12.0 * u_depart;

// --- EGYÜTT FORGÓ "ELITE" ÜLDÖZŐKAMERA A frame(H1) 3D BÁZISÁBAN ---
// four::frame(H1) bázisa 45°-nál páros ciklikus permutációval (det = +1) vált át:
//   - |n_w| >= |n_x| (pivot <= 45°): E1 = [u_aft, e_y, e_z], előre = [-1, 0, 0]
//   - |n_w| <  |n_x| (pivot >  45°): E1 = [e_y, e_z, u_aft], előre = [ 0, 0, -1]
drop_w = (abs(h1_nw) >= abs(h1_nx));
f3 = drop_w ? [-1, 0, 0] : [0, 0, -1];
u3 = drop_w
   ? [0, -sin(roll_angle), cos(roll_angle)]
   : [-sin(roll_angle), cos(roll_angle), 0];
r3 = v_cross(f3, u3);

// Enyhén lefelé néző üldözőszög (10° távoli áttekintésben, 15° közeli fókuszban, 12° kilépéskor)
pitch_down = 10 + 5 * zoom_in - 3 * zoom_out;
f_cam = f3 * cos(pitch_down) - u3 * sin(pitch_down);
u_cam = u3 * cos(pitch_down) + f3 * sin(pitch_down);
r_cam = r3;

// 4-szakaszos kamera-távolság: 9.5 -> 1.8 -> 1.8 -> 16.5
$vpd = 9.5 - (9.5 - 1.8) * zoom_in + (16.5 - 1.8) * zoom_out;

// Hajó koordinátája a V1 3D bázisában + sima célpont-előtolás (Titán -> akna -> Heaven)
s_aft       = ship_x * cos(pivot_angle) + ship_w * sin(pivot_angle);
ship_pos_v1 = drop_w ? [s_aft, 0, 0] : [0, 0, s_aft];
s_lead      = 2.8 * (1.0 - zoom_in) + 0.25 * (zoom_in - zoom_out) - 6.5 * zoom_out;

$vpt = ship_pos_v1 + f3 * s_lead + u3 * 0.08;
$vpr = vpr_from_axes(r_cam, f_cam, u_cam);

// --- PARAMÉTEREK A SZATURNUSZ-RENDSZERHEZ ---
saturn_r     = 1.1;
hex_r        = 0.44 * saturn_r;
tri_r        = 0.36 * saturn_r;
gate_len     = saturn_r + 0.12;
gate_slab    = 0.24;
ring_count   = 5;
ring_r_start = 1.85;
ring_step    = 0.32;
stud_r       = 0.085;
stud_spacing = 0.30;

// --- 1. ŰRHAJÓ / SZONDA (Szárnyas 4D test, amely a 3D terek között manőverezik) ---
module traveler_ship() {
    translate([ship_x, 0, 0, ship_w])
    rotate(pivot_angle, plane = "xw")
    rotate(roll_angle, plane = "yz") {
        // Törzs (orral a -X / -W irányba)
        color([0.92, 0.94, 0.98])
        w_extrude(0.16, center = true)
        rotate([0, 90, 0])
        cylinder(h = 0.42, r1 = 0.02, r2 = 0.12, center = true, $fn = 12);

        // Felső pilótafülke (tájolási jelzés a törzs tetején)
        color([0.18, 0.72, 0.95])
        translate([-0.06, 0, 0.065, 0])
        scale([1.8, 0.7, 0.65, 0.7])
        hypersphere(r = 0.065);

        // Hátrafelé nyilazott delta oldalszárnyak (Y fesztáv ±0.34, elfér a hex_r aknában)
        color([0.74, 0.80, 0.90])
        w_extrude(0.08, center = true) {
            linear_extrude(height = 0.032, center = true)
            polygon(points = [
                [-0.08,  0.05],
                [ 0.18,  0.34],
                [ 0.23,  0.34],
                [ 0.19,  0.06],
                [ 0.19, -0.06],
                [ 0.23, -0.34],
                [ 0.18, -0.34],
                [-0.08, -0.05]
            ]);

            // Felfelé hajló szárnyvég-wingletek
            for (s = [-1, 1])
                translate([0.20, s * 0.34, 0.045])
                cube([0.075, 0.024, 0.09], center = true);

            // Aszimmetrikus felső függőleges vezérsík (+Z) a dőlés egyértelmű láthatóságáért
            translate([0.14, 0, 0.125])
            rotate([90, 0, 0])
            linear_extrude(height = 0.028, center = true)
            polygon(points = [[-0.08, -0.05], [0.06, -0.05], [0.08, 0.105], [0.01, 0.105]]);
        }

        // Bal (piros) és jobb (zöld) szárnyvég-helyzetjelző fények + felső borostyán jelzőfény
        color([1.0, 0.18, 0.15])
        translate([0.205, -0.345, 0.09, 0])
        hypersphere(r = 0.038);

        color([0.12, 0.95, 0.35])
        translate([0.205, 0.345, 0.09, 0])
        hypersphere(r = 0.038);

        color([1.0, 0.92, 0.25])
        translate([0.185, 0, 0.23, 0])
        hypersphere(r = 0.032);

        // Hajtómű fénye (csak gyorsításkor/fékezéskor világít erősebben)
        thrust = ($t < t1_end) ? sin(180 * ($t / t1_end)) : (($t > t2_end) ? sin(180 * (($t - t2_end) / (1 - t2_end))) : 0.15);
        color([0.2 + 0.8 * thrust, 0.6, 1.0])
        translate([0.24, 0, 0, 0])
        hypersphere(r = 0.06 + 0.04 * thrust);
    }
}

traveler_ship();

// --- 2. SZATURNUSZ ÉS A KÉT PÓLUSÚ ÁTJÁRÓK ---
module hex_gateway_pos_x() {
    w_extrude(gate_slab, center = true)
    rotate([0, 90, 0])
    cylinder(h = gate_len, r = hex_r, $fn = 6);
}

module tri_gateway_neg_x() {
    w_extrude(gate_slab, center = true)
    rotate([0, -90, 0])
    cylinder(h = gate_len, r = tri_r, $fn = 3);
}

color([0.92, 0.78, 0.45, 0.55])
difference() {
    hypersphere(r = saturn_r);
    // Északi hatszögletű átjáró (Titan +X <-> Heaven -W)
    hex_gateway_pos_x();
    rotate(-90, plane = "xw")
    hex_gateway_pos_x();
    // Déli háromszögletű átjáró (Hell felé)
    tri_gateway_neg_x();
    rotate(45, plane = "xw")
    tri_gateway_neg_x();
}

// 5 koncentrikus gyűrű a közös YZ metszéssíkban
for (ring_i = [0 : ring_count - 1]) {
    R = ring_r_start + ring_i * ring_step;
    n_studs = floor((2 * PI * R) / stud_spacing);
    phase_offset = ring_i * 17.5;
    for (k = [0 : n_studs - 1]) {
        angle = phase_offset + k * (360 / n_studs);
        color([0.82 - ring_i * 0.04, 0.74 - ring_i * 0.03, 0.58])
        translate([0, R * sin(angle), R * cos(angle), 0])
        hypersphere(r = stud_r);
    }
}

// --- 3. TITÁN (Csak a kiinduló H1: w = 0 térben látható) ---
module titan_4d() {
    r_titan = 0.42;
    color([0.48, 0.30, 0.14])
    hypersphere(r = r_titan);
    spot_dirs = [[0.6, 0.5, 0.6, 0], [-0.7, 0.4, 0.5, 0], [0.3, -0.8, 0.4, 0], [-0.4, -0.5, -0.7, 0]];
    color([0.92, 0.92, 0.88])
    for (d = spot_dirs)
        translate((d / norm(d)) * (r_titan * 0.94))
        hypersphere(r = 0.065);
}

translate([4.2, 1.8, 0.4, 0.0])
titan_4d();

// --- 4. HEAVEN (Csak a cél H2: x = 0 térben látható) ---
module heaven_4d() {
    r_heaven = 0.58;
    color([0.16, 0.42, 0.46])
    hypersphere(r = r_heaven);
    heaven_spots = [
        [0, 0.65, 0.55, 0.52], [0, -0.70, 0.45, 0.54], [0, 0.30, -0.75, 0.58],
        [0, -0.45, -0.50, -0.73], [0, 0.75, -0.25, -0.61], [0, -0.20, 0.80, -0.56]
    ];
    color([0.96, 0.98, 1.0])
    for (d = heaven_spots)
        translate((d / norm(d)) * (r_heaven * 0.92))
        hypersphere(r = 0.11);
}

translate([0.0, -2.0, 0.5, -4.4])
heaven_4d();
