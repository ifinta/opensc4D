// =============================================================================
// saturn_chase_cam.scad — "Elite"-Style Chase-Camera 4D Gateway Flight
//
// Copyright (C) 2020–2026 István Finta (ifinta)
// License: GNU General Public License v2.0 or later (GPLv2+); see ../../COPYING
//          and ../../NOTICE.md for full attribution and licensing terms.
//
// Single-viewport ("v1") pilot/chase-camera companion to saturn_gateway_journey.scad:
//   - H1 follows the spacecraft's 4D XW orientation ($h1_n = [sin(p), 0, 0, cos(p)]),
//     so V1 smoothly tracks the ship's active 3D hyperplane throughout the flight.
//   - Phase 1 (t: 0.00 -> 0.35): Approach in Titan's space (H1: w=0), enter Hex shaft,
//                                smoothly decelerate to v = 0 at H1 ∩ H2 (origin).
//   - Phase 2 (t: 0.35 -> 0.65): Zero-translation 90° pivot in the XW plane inside
//                                translucent Saturn, aligning with Heaven's exit shaft.
//   - Phase 3 (t: 0.65 -> 1.00): Smoothly accelerate out along +W into Heaven's 3D
//                                space (H2: x=0), revealing the Heaven planet ahead.
//
// Render movie via CLI + ffmpeg:
//   QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d --animate 180 \
//     --imgsize=1280,720 -o chase.png examples/4D/saturn_chase_cam.scad
//   ffmpeg -framerate 30 -i chase%05d.png -c:v libx264 -pix_fmt yuv420p saturn_chase.mp4
// =============================================================================

$fn = 22;
$movie_view = "v1";

// --- SIMA S-GÖRBE (C2 folytonos gyorsulás/lassulás: v(0)=0, v(1)=0, a(0)=0, a(1)=0) ---
function clamp01(u) = max(0, min(1, u));
function smooth_quintic(u) = let(c = clamp01(u)) c * c * c * (c * (c * 6 - 15) + 10);

// --- 3 SZAKASZ IDŐPONTJAI ---
t1_end = 0.35; // Megérkezés és megállás a metszéssíknál
t2_end = 0.65; // Befordulás befejezése a Heaven kijárat felé

// Szakasz-paraméterek [0..1]
u1 = smooth_quintic($t / t1_end);
u2 = smooth_quintic(($t - t1_end) / (t2_end - t1_end));
u3 = smooth_quintic(($t - t2_end) / (1.0 - t2_end));

// --- 4D ÚTVONAL ÉS KÖVETŐ H1 HIPERSÍK ---
// Az űrhajó elfordulása az XW síkban (0° = Titan tér -> 90° = Heaven tér)
pivot_angle = 90 * u2;
// Enyhe axiális dőlés/szintezés a hatszögletű akna előtt + 60°-os indexelő forgás a középpontban
roll_angle  = -35 * (1.0 - smooth_quintic($t / 0.22)) + 60 * u2;

// H1 követi a hajó aktív 3D terét:
//   t <= 0.35: [0, 0, 0, 1] (w = 0, Titan világa)
//   t >= 0.65: [1, 0, 0, 0] (x = 0, Heaven világa)
$h1_n = [sin(pivot_angle), 0, 0, cos(pivot_angle)];
$h1_d = 0.0;

// H2 rögzítve a Heaven világán (x = 0)
$h2_n = [1, 0, 0, 0];
$h2_d = 0.0;

$v3_offset    = 0.0;
$v3_crossover = false;

// Az űrhajó pozíciója a 4D térben:
// 1. szakasz: x = 4.5 -> 0.0 (w = 0)
// 2. szakasz: x = 0.0, w = 0.0 (áll és fordul)
// 3. szakasz: w = 0.0 -> 4.8 (x = 0)
ship_x = 4.5 * (1.0 - u1);
ship_w = 4.8 * u3;

// --- "ELITE" ÜLDÖZŐKAMERA (közvetlenül a hátsó vezérsík mögött és kissé felette) ---
// A four::frame(h1) bázisa 45°-nál (Aft, Y, Z)-ről (Y, Z, Forward)-ra vált,
// ezért a kamera ezt követve végig azonos, 14°-kal felfelé emelt előrenéző szögből követ.
s_fwd = ship_w * sin(pivot_angle) - ship_x * cos(pivot_angle) + 0.35;
$vpd  = 1.65;
$vpt  = (pivot_angle <= 45) ? [-s_fwd, 0, 0.08] : [0, 0.08, s_fwd];
$vpr  = (pivot_angle <= 45) ? [76, 0, 90]       : [166, 0, 180];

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
    rotate(-pivot_angle, plane = "xw")
    rotate(roll_angle, plane = "yz") {
        // Törzs (orral a -X / +W irányba)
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

color([0.92, 0.78, 0.45, 0.22])
difference() {
    hypersphere(r = saturn_r);
    // Északi hatszögletű átjáró (Titan <-> Heaven)
    hex_gateway_pos_x();
    rotate(90, plane = "xw")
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

translate([3.6, 1.4, 0.3, 0.0])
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

translate([0.0, -1.6, 0.4, 3.8])
heaven_4d();
