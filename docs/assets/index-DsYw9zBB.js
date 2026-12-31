(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))i(s);new MutationObserver(s=>{for(const r of s)if(r.type==="childList")for(const a of r.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&i(a)}).observe(document,{childList:!0,subtree:!0});function e(s){const r={};return s.integrity&&(r.integrity=s.integrity),s.referrerPolicy&&(r.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?r.credentials="include":s.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function i(s){if(s.ep)return;s.ep=!0;const r=e(s);fetch(s.href,r)}})();const ep=`// =============================================================================
// saturn_4d_rings.scad — 4D Saturn Ring System Model
//
// Copyright (C) 2020–2026 István Finta (ifinta)
// License: GNU General Public License v2.0 or later (GPLv2+); see ../../COPYING
//          and ../../NOTICE.md for full attribution and licensing terms.
//
// Provenance:
//   Conceived in 2020 by István Finta (ifinta) as part of the independent
//   Vortexledger / Zsozso research line (https://zsozso.info/pre-history/).
// =============================================================================

// OpenSc4D — 4D Szaturnusz Three-World Gateway System
// 5-ring stud system + Titan (H1) + Heaven (H2) + Hell (H3)
//
// Recommended hyperplane settings:
//   H1 (Our World): w = 0.00 (X, Y, Z) -> n = (0, 0, 0, 1), d = 0
//                   Saturn + rings + Titan + North Hex & South Tri gateways
//   H2 (Heaven):    x = 0.00 (Y, Z, W) -> n = (1, 0, 0, 0), d = 0
//                   Saturn + rings + Heaven (North Hex gateway continues along -W)
//   H3 (Hell):      x = w    (tilted 45° in XW) -> n = (-0.70710678, 0, 0, 0.70710678), d = 0
//                   Saturn + rings + Hell (South Tri gateway continues along -X/-W diagonal)
//
// Navigation Principle:
//   An approaching ship immediately distinguishes the two polar gateways inside
//   Saturn's shared YZ intersection zone:
//     - North Hexagonal Gateway ($fn = 6, +X -> -W) leads to Heaven (H2: x = 0).
//       Kinematic continuity: entering along -e_x in H1 and rotating monotonically
//       by +90° in XW naturally aligns the ship's forward/thrust vector along -e_w
//       in H2 with zero angular-momentum reversal.
//     - South Triangular Gateway ($fn = 3, -X -> -X/-W 45° XW) leads to Hell (H3: x = w).
//   To an external 3D observer locked inside H1, the ship simply appears to
//   vanish into the gas giant.

$fn = 24;

// --- PARAMÉTEREK ---
saturn_r     = 1.1;             // Szaturnusz 4D sugara
hex_r        = 0.42 * saturn_r; // Északi hatszögletű átjáró sugara (YZ síkban -> Heaven)
hex_len      = saturn_r + 0.1;  // Északi átjáró hossza a felszíntől a közös metszősíkig
hex_slab     = 0.2;             // Keresztirányú vastagság a merőleges 4D tengely mentén
south_r      = 0.36 * saturn_r; // Déli háromszögletű átjáró sugara (YZ síkban -> Hell)
south_len    = saturn_r + 0.1;  // Déli átjáró hossza a felszíntől a H1 ∩ H3 síkig
south_slab   = 0.2;             // Keresztirányú vastagság a merőleges 4D tengely mentén
bulkhead_pos = 0.16;            // Portálzáró fal pozíciója közvetlenül a metszősík előtt
bulkhead_t   = 0.06;            // Portálzáró fal vastagsága (optikai elválasztás a 3D szeletben)
label_depth  = 0.025;           // Domborított 3D felirat kiemelkedése
ring_count   = 5;               // Koncentrikus gyűrűk száma
ring_r_start = 1.85;            // Legbelső gyűrű sugara
ring_step    = 0.32;            // Gyűrűk közötti távolság (radiális)
stud_r       = 0.085;           // Egy-egy "szegecs" (4D hipergömb) sugara
stud_spacing = 0.30;            // Szegecsek közötti ívhossz-távolság (hasonló a gyűrűközökhöz)

// --- 1. SZATURNUSZ, POLÁRIS ÁTJÁRÓK ÉS AZ 5 GYŰRŰ SZEGECSRENDSZERE ---
// Északi (Heaven) YZ-síkú szabályos hatszög hasáb (+X tengely mentén 0-tól hex_len-ig)
module hex_gateway_x() {
  w_extrude(hex_slab, center = true)
    rotate([0, 90, 0])
      cylinder(h = hex_len, r = hex_r, $fn = 6);
}

// Déli (Hell) YZ-síkú szabályos háromszög hasáb (-X tengely mentén 0-tól -south_len-ig)
module tri_gateway_neg_x() {
  w_extrude(south_slab, center = true)
    rotate([0, -90, 0])
      cylinder(h = south_len, r = south_r, $fn = 3);
}

// Központi 4D Szaturnusz a két jól megkülönböztethető poláris átjáró-üreggel:
//   - North Hexagonal Gateway (Heaven): H1 (w=0) térből +X mentén x=0-ig,
//     majd H2 (x=0) térből -W mentén w=0-ig (folytonos +90° XW fordulat: -e_x -> -e_w,
//     impulzusmomentum-irányváltás nélkül).
//   - South Triangular Gateway (Hell): H1 (w=0) térből -X mentén x=0-ig,
//     majd H3 (x=w, 45° XW) térből a (-X,-W) átló mentén a H1 ∩ H3 (YZ) síkig.
// Navigációs elv: a közeledő űrhajó azonnal megkülönbözteti a hatszögletű
// (Heaven) és a háromszögletű (Hell) bejáratot; a külső 3D megfigyelő csak
// annyit lát, hogy a hajó eltűnik a gázóriás belsejében.
color([0.92, 0.78, 0.45])
difference() {
  hypersphere(r = saturn_r);

  // North Gateway 1 (H1: w = 0 térben a +X tengely mentén x = 0-ig)
  hex_gateway_x();

  // North Gateway 2 (H2: x = 0 térben a -W tengely mentén w = 0-ig)
  rotate(-90, plane = "xw")
    hex_gateway_x();

  // South Gateway 1 (H1: w = 0 térben a -X tengely mentén x = 0-ig)
  tri_gateway_neg_x();

  // South Gateway 2 (H3: x = w, 45° XW térben a -X/-W átló mentén a H1 ∩ H3 síkig)
  rotate(45, plane = "xw")
    tri_gateway_neg_x();
}

// --- 1b. PORTÁLZÁRÓ FALAK ÉS 3D FELIRATOK ---
// Mivel az opensc4D az egyes 3D hipersík-szeleteken a szabványos 3D renderert használja
// (nem 4D sugárkövetőt), a teljesen átmenő üreg a másik 3D tér helyett ugyanannak a
// szeletnek az ellenkező oldalát mutatná. Ezért minden átjáró alján vékony zárótárcsa
// (bulkhead) és kifelé néző, domborított 3D útirányjelző felirat zárja le az aknát.
//
// A bulkhead_pos = 0.16 távolság miatt egyik zárófal sem lóg át a másik két hipersíkba.
module portal_bulkhead_pos_x(label, r, fn_sides, plate_col, text_col, txt_size = 0.085, txt_z = 0) {
  w_extrude(hex_slab, center = true) {
    color(plate_col)
      translate([bulkhead_pos, 0, 0])
        rotate([0, 90, 0])
          cylinder(h = bulkhead_t, r = r, $fn = fn_sides);

    color(text_col)
      translate([bulkhead_pos + bulkhead_t, 0, txt_z])
        rotate([90, 0, 90])
          linear_extrude(height = label_depth)
            text(label, size = txt_size, halign = "center", valign = "center",
                 font = "Liberation Sans:style=Bold");
  }
}

module portal_bulkhead_neg_x(label, r, fn_sides, plate_col, text_col, txt_size = 0.062, txt_z = -0.05, slab = south_slab) {
  w_extrude(slab, center = true) {
    color(plate_col)
      translate([-bulkhead_pos, 0, 0])
        rotate([0, -90, 0])
          cylinder(h = bulkhead_t, r = r, $fn = fn_sides);

    color(text_col)
      translate([-(bulkhead_pos + bulkhead_t), 0, txt_z])
        rotate([90, 0, -90])
          linear_extrude(height = label_depth)
            text(label, size = txt_size, halign = "center", valign = "center",
                 font = "Liberation Sans:style=Bold");
  }
}

// H1 (w = 0): Északi hatszögletű akna (+X) -> HEAVEN
portal_bulkhead_pos_x("-> HEAVEN", hex_r + 0.02, 6,
                      [0.10, 0.32, 0.36], [0.88, 0.98, 1.0],
                      txt_size = 0.085, txt_z = 0);

// H1 (w = 0): Déli háromszögletű akna (-X) -> HELL
portal_bulkhead_neg_x("-> HELL", south_r + 0.02, 3,
                      [0.38, 0.06, 0.03], [1.0, 0.65, 0.12],
                      txt_size = 0.065, txt_z = -0.05);

// H2 (x = 0): Északi hatszögletű akna (-W) -> TITAN (vissza a világunkba;
// w ≈ -0.23-nál -W felé néz, így -W felől 0 irányába nézve tükrözésmentes)
rotate(90, plane = "xw")
  portal_bulkhead_neg_x("-> TITAN", hex_r + 0.02, 6,
                        [0.28, 0.18, 0.09], [0.98, 0.94, 0.82],
                        txt_size = 0.095, txt_z = 0, slab = hex_slab);

// H3 (x = w, 45° XW): Déli háromszögletű akna (-X/-W) -> TITAN (vissza a világunkba)
rotate(45, plane = "xw")
  portal_bulkhead_neg_x("-> TITAN", south_r + 0.02, 3,
                        [0.28, 0.18, 0.09], [0.98, 0.94, 0.82],
                        txt_size = 0.060, txt_z = -0.05);

// 5 koncentrikus gyűrű apró 4D hipergömb szegecsekből
for (ring_i = [0 : ring_count - 1]) {
R = ring_r_start + ring_i * ring_step;
circumference = 2 * PI * R;
n_studs = floor(circumference / stud_spacing);

// Enyhe fáziseltolás körönként a természetesebb eloszlásért
phase_offset = ring_i * 17.5;

for (k = [0 : n_studs - 1]) {
  angle = phase_offset + k * (360 / n_studs);
  sz = R * cos(angle);
  sy = R * sin(angle);

  // Mindegyik szegecs a közös egyenlítői síkon (z=0, w=0) ül
  color([0.82 - ring_i * 0.04, 0.74 - ring_i * 0.03, 0.58])
    translate([0, sy, sz, 0])
      hypersphere(r = stud_r);
}
}

// --- 2. TITÁN (Csak a V1: w = 0 térben látható, mert x = 3.6 != 0) ---
module titan_4d() {
  r_titan = 0.42;
  // Sötét, narancsos-barnás metánködös test
  color([0.48, 0.30, 0.14])
    hypersphere(r = r_titan);

  // Apróbb fehéres metánjég/felhő foltok a felszín közelében
  spot_dirs = [
    [ 0.6,  0.5,  0.6, 0.0],
    [-0.7,  0.4,  0.5, 0.0],
    [ 0.3, -0.8,  0.4, 0.0],
    [-0.4, -0.5, -0.7, 0.0],
    [ 0.8, -0.2, -0.5, 0.0]
  ];
  color([0.92, 0.92, 0.88])
    for (d = spot_dirs) {
      len = norm(d);
      translate((d / len) * (r_titan * 0.94))
        hypersphere(r = 0.065);
    }
}

translate([3.6, 1.4, 0.3, 0.0])
  titan_4d();

// --- 3. HEAVEN (Csak a V2: x = 0 térben látható, mert w = -4.4 != 0) ---
module heaven_4d() {
  r_heaven = 0.58; // Kicsit nagyobb, mint a Titán
  // Metános, mély kékes-türkizes árnyalat
  color([0.16, 0.42, 0.46])
    hypersphere(r = r_heaven);

  // Nagyobb, szétszórt fehéres felhőfoltok
  heaven_spots = [
    [0.0,  0.65,  0.55,  0.52],
    [0.0, -0.70,  0.45,  0.54],
    [0.0,  0.30, -0.75,  0.58],
    [0.0, -0.45, -0.50, -0.73],
    [0.0,  0.75, -0.25, -0.61],
    [0.0, -0.20,  0.80, -0.56],
    [0.0,  0.10, -0.15,  0.98]
  ];
  color([0.96, 0.98, 1.0])
    for (d = heaven_spots) {
      len = norm(d);
      translate((d / len) * (r_heaven * 0.92))
        hypersphere(r = 0.11);
    }
}

translate([0.0, -2.0, 0.5, -4.4])
  heaven_4d();

// --- 4. HELL (Csak a H3: x = w, 45° XW hipersíkban látható!) ---
// A [-2.6, -1.8, -0.5, -2.6] koordináta pontosan a H3 (n = [-sin45°,0,0,cos45°], d = 0)
// síkon fekszik, miközben messze van mind a w = 0 (H1), mind az x = 0 (H2) tértől.
module hell_4d() {
  r_hell = 0.50;
  // Vulkanikus, mély kárminvörös / magma-narancs test
  color([0.58, 0.10, 0.04])
    hypersphere(r = r_hell);

  // Izzó sárga-narancs lávarepedés-foltok (a H3: d_x = d_w sík mentén elhelyezve)
  hell_spots = [
    [ 0.45,  0.55,  0.55,  0.45],
    [-0.52,  0.42, -0.53, -0.52],
    [ 0.35, -0.72,  0.48,  0.35],
    [-0.48, -0.50, -0.54, -0.48],
    [ 0.60, -0.35, -0.38,  0.60],
    [-0.30,  0.68, -0.59, -0.30],
    [ 0.20, -0.15,  0.94,  0.20]
  ];
  color([1.0, 0.58, 0.06])
    for (d = hell_spots) {
      len = norm(d);
      translate((d / len) * (r_hell * 0.92))
        hypersphere(r = 0.09);
    }
}

translate([-2.6, -1.8, -0.5, -2.6])
  hell_4d();
`,np=`// =============================================================================
// saturn_gateway_journey.scad — Three-Phase Continuous-Momentum 4D Gateway Flight
//
// Copyright (C) 2020–2026 István Finta (ifinta)
// License: GNU General Public License v2.0 or later (GPLv2+); see ../../COPYING
//          and ../../NOTICE.md for full attribution and licensing terms.
//
// Phase 1 (t: 0.00 -> 0.35): Approach in Titan's space (H1: w=0), enter Hex shaft,
//                            smoothly decelerate to v = 0 at H1 ∩ H2 (origin).
// Phase 2 (t: 0.35 -> 0.65): Zero-translation 90° pivot in the XW plane (smooth S-curve
//                            angular velocity) aligning with Heaven's exit shaft.
// Phase 3 (t: 0.65 -> 1.00): Smoothly accelerate out along -W into Heaven's 3D space
//                            (H2: x=0), revealing the Heaven planet.
//
// Kinematic continuity: entering along -e_x in H1 and rotating monotonically by
// +90° in the XW plane naturally aligns the ship's forward vector along -e_w in H2
// without any angular-momentum reversal.
// =============================================================================

$fn = 22;
$movie_view = "all";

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

// --- 4D ÚTVONAL ÉS RÖGZÍTETT HIPERSÍKOK ---
// A két 3D metszőhipersík végig rögzítve marad a saját világában:
//   V1 (H1: w = 0) -> Titan világa (X, Y, Z)
//   V2 (H2: x = 0) -> Heaven világa (Y, Z, W)
//   V3 (P = H1 ∩ H2) -> közös YZ metszéssík (offset = 0)
$h1_n = [0, 0, 0, 1];
$h1_d = 0.0;

$h2_n = [1, 0, 0, 0];
$h2_d = 0.0;

$v3_source    = "h1";
$v3_offset    = 0.0;
$v3_crossover = false;
$v3_flip      = false;

// Az űrhajó elfordulása az XW síkban (0° = Titan tér -> +90° = Heaven tér, -e_x -> -e_w)
pivot_angle = 90 * u2;
// Enyhe axiális dőlés/szintezés a hatszögletű akna előtt + 60°-os indexelő forgás a középpontban
roll_angle  = -35 * (1.0 - smooth_quintic($t / 0.22)) + 60 * u2;

// Az űrhajó pozíciója a 4D térben:
// 1. szakasz: x = 4.5 -> 0.0 (w = 0, haladás -X irányba)
// 2. szakasz: x = 0.0, w = 0.0 (áll és +90°-kal fordul XW-ben: -e_x -> -e_w)
// 3. szakasz: w = 0.0 -> -4.8 (x = 0, haladás -W irányba impulzusváltás nélkül)
ship_x = 4.5 * (1.0 - u1);
ship_w = -4.8 * u3;

// Rögzített középpontú és szögű kamera — csak a $vpd távolság közelít simán:
//   t: 0.00 -> 0.12 : távoli áttekintés ($vpd = 25.0 — Titán V1-ben és Heaven V2-ben is jól látszik)
//   t: 0.12 -> 0.35 : ráközelítés fékezés közben (25.0 -> 4.2)
//   t: 0.35 -> 0.65 : közeli fókusz a 4D befordulás alatt ($vpd = 4.2)
//   t: 0.65 -> 0.80 : visszatávolodás a kigyorsításhoz (4.2 -> 25.0)
vpd_wide  = 25.0;
vpd_close = 4.2;
zoom_in   = smooth_quintic(($t - 0.12) / (t1_end - 0.12));
zoom_out  = smooth_quintic(($t - t2_end) / (0.80 - t2_end));
$vpt = [0, 0, 0];
$vpr = [68, 0, 115];
$vpd = vpd_wide - (vpd_wide - vpd_close) * (zoom_in - zoom_out);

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

translate([0.0, -2.0, 0.5, -4.4])
heaven_4d();
`,ip=`// =============================================================================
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
//   QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d --animate 200 \\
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
`,sp=`// OpenSc4D — Szubatomi 4D modell: Proton mag és ritmikusan pulzáló 4D elektronfelhő
// Használat: Window -> Animate (pl. FPS: 20, Steps: 60)

$fn = 20; // Gyors, folyamatos valós idejű animációhoz optimalizálva
$movie_view = "all";

// 4D forgásszögek az idő ($t: 0 -> 1) függvényében
angle_xw = $t * 360;
angle_yw = $t * 180;
pulse_w  = 0.12 * sin($t * 360);

// --- 1. ATOMMAG ("PROTON") ---
// Finoman rezeg a 4. dimenzió (w) mentén, így a 3D metszetsugara enyhén lüktet
color([0.95, 0.25, 0.20])
translate([0, 0, 0, pulse_w])
hypersphere(r = 0.55);

// --- 2. BELSŐ ELEKTRONHÉJ (4D Clifford-tórusz / Duocylinder metszet) ---
// Az XW síkban forogva ritmikusan átalakul gyűrűből gömbszerű héjjá
color([0.20, 0.75, 1.0, 0.55])
rotate([[angle_xw, "xw"], [30, "yz"]])
difference() {
    duocylinder(r1 = 1.45, r2 = 1.45);
    hypersphere(r = 1.15);
}

// --- 3. KÜLSŐ PULZÁLÓ ELEKTRONFELHŐ (4D-ben keringő hullámlebenyek) ---
// 6 szimmetrikus 4D lebeny, amelyek az XW és YW síkokban fordulnak be és ki a 3D térből
for (i = [0 : 5]) {
    base_angle = i * 60;
    color([0.45, 0.90, 0.85, 0.65])
    rotate([[angle_xw + base_angle, "xw"], [angle_yw, "yw"], [base_angle, "xy"]])
    translate([2.2, 0, 0, 0.65 * sin(angle_xw + base_angle)])
    hypersphere(r = 0.52);
}
`,rp=`// opensc4D MVP: 30-degree XW-rotated tesseract
// Run with: --enable=4d --h1 "0,0,0,1,0" --h2 "1,0,0,0,0" --view4 h1|h2|cut
rotate(30, plane="xw")
  cube([2, 2, 2, 2], center=true);
`,ap=`// =============================================================================
// portal_animate_4d.scad — Script-Driven 4D Hyperplane Animation Example ($t)
//
// GUI usage:
//   QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d examples/4D/portal_animate_4d.scad
//   Open View -> Animate, set FPS = 30, Steps = 60, and optionally check "Dump Pictures".
//
// Headless CLI usage (encode directly to MP4 with ffmpeg):
//   ./build-4d/openscad --enable=4d --animate 60 --imgsize=1280,720 \\
//     -o frame.png examples/4D/portal_animate_4d.scad
//   ffmpeg -framerate 30 -i frame%05d.png -c:v libx264 -pix_fmt yuv420p out.mp4
//
// Export only V3 2D cross-section frames:
//   ./build-4d/openscad --enable=4d --animate 60 --view4 cut --imgsize=640,480 \\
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
`,op=`// opensc4D MVP via w_extrude: equivalent to cube([2,2,2,2], center=true)
rotate(30, plane="xw")
  w_extrude(2, center=true)
    cube(2, center=true);
`,lp=`// opensc4D CSG oracle: tesseract minus 4D spherinder
difference() {
  cube([2, 2, 2, 2], center=true);
  w_extrude(4, center=true)
    sphere(0.5, $fn=32);
}
`,cp=`// 1. kísérlet: 4D-s bolygó + gyűrűrendszer metszete
$fn = 48;

// Központi 4D "bolygómag" (hipergömb)
color("gold")
  hypersphere(r = 1.2);

// 4D gyűrűstruktúra: két koncentrikus duocylinder különbsége, megdöntve az XW és YW síkokban
color("cyan", 0.7)
rotate([[35, "xw"], [20, "yw"]])
  difference() {
    duocylinder(r1 = 3.5, r2 = 0.25);
    duocylinder(r1 = 2.0, r2 = 0.5);
  }
`,hp=`// 2. kísérlet: 4D-s tértölcsér és egyenes 4D fénysugár metszete
$fn = 36;

// Lépcsőzetesen mélyülő 4D gravitációs kút (w irányban eltolt és szűkülő üreges tölcsér)
color("slateblue", 0.4)
for (i = [0 : 5]) {
  w_offset = -i * 0.4;
  r_outer = 4.0 - i * 0.45;
  translate([0, 0, 0, w_offset])
    difference() {
      spherinder(r = r_outer, h = 0.45, center = true);
      spherinder(r = r_outer - 0.15, h = 0.5, center = true);
    }
}

// 4D-ben teljesen egyenes, ferde pályán haladó "fénysugár" (megdöntve az XW síkban)
color("red")
rotate(25, plane = "xw")
  w_extrude(8, center = true)
    translate([0, 0.8, 0])
      rotate([0, 90, 0])
        cylinder(r = 0.12, h = 10, center = true);
`,Nc=[{id:"saturn_4d_rings",label:"Saturn 4D Three-World Gateway",filename:"saturn_4d_rings.scad",source:ep},{id:"saturn_gateway_journey",label:"Saturn Gateway Journey ($t)",filename:"saturn_gateway_journey.scad",source:np},{id:"saturn_chase_cam",label:"Saturn Elite Chase Camera ($t)",filename:"saturn_chase_cam.scad",source:ip},{id:"subatomic_4d_atom",label:"Subatomic 4D Atom ($t)",filename:"subatomic_4d_atom.scad",source:sp},{id:"portal_animate_4d",label:"Portal Animate 4D ($t)",filename:"portal_animate_4d.scad",source:ap},{id:"tesseract_mvp",label:"Tesseract MVP (30° XW)",filename:"tesseract_mvp.scad",source:rp},{id:"tesseract_w_extrude",label:"Tesseract (w_extrude)",filename:"tesseract_w_extrude.scad",source:op},{id:"tesseract_csg",label:"Tesseract CSG",filename:"tesseract_csg.scad",source:lp},{id:"4d_samples_001",label:"4D Samples 001 (Hypersphere & Ring)",filename:"4D-samples-001.scad",source:cp},{id:"4d_samples_002",label:"4D Samples 002 (Gravity Well)",filename:"4D-samples-002.scad",source:hp}],up=1,dp=2,fp=4;function Uh(){return{n:[0,0,0,1],d:0}}function Nh(){return{n:[1,0,0,0],d:0}}function Fh(){return{source:"h1",offset:0,crossOver:!1,entryBranch:1,flipView:!1,autoFlipTowardPortal:!0}}function ld(n){return Math.hypot(n[0],n[1],n[2],n[3])}function jn(n){const t=ld(n);return!Number.isFinite(t)||t<=0?null:[n[0]/t,n[1]/t,n[2]/t,n[3]/t]}function we(n,t){return n[0]*t[0]+n[1]*t[1]+n[2]*t[2]+n[3]*t[3]}function Ls(n,t,e){return[n[0]-t[0]*e,n[1]-t[1]*e,n[2]-t[2]*e,n[3]-t[3]*e]}function io(n){const t=[0,0,0,0];return t[n]=1,t}function pp(n,t,e){const i={x:0,y:1,z:2,w:3},s=i[e[0]],r=i[e[1]],a=t*Math.PI/180,o=Math.cos(a),l=Math.sin(a),c=[n[0],n[1],n[2],n[3]];return c[s]=o*n[s]-l*n[r],c[r]=l*n[s]+o*n[r],c}function _n(n){const t=["x","y","z","w"];let e="";for(let i=0;i<4;i++){const s=n.n[i];if(Math.abs(s)<1e-6)continue;const r=s<0,a=Math.abs(s);e.length>0?e+=r?" − ":" + ":r&&(e+="−"),e+=Math.abs(a-1)<=1e-6?t[i]:`${a.toFixed(3)}${t[i]}`}return e||(e="0"),`${e} = ${n.d.toFixed(3)}`}function Oh(n){let t=0;for(let i=1;i<4;i++)Math.abs(n[i])>=Math.abs(n[t])&&(t=i);const e=[];for(let i=0;i<4;i++){if(i===t)continue;let s=io(i);s=Ls(s,n,we(n,s));for(const a of e)s=Ls(s,a,we(a,s));const r=jn(s);e.push(r??io(i))}return[e[0],e[1],e[2]]}function mp(n,t,e=1e-9){const i=we(n,t);if(Math.abs(i)>1-e)return null;const s=n,r=jn(Ls(t,n,i));if(!r)return null;const a=[];for(;a.length<2;){let o=!1,l=-1,c=[1,0,0,0];for(let h=0;h<4;h++){let d=io(h);d=Ls(d,s,we(s,d)),d=Ls(d,r,we(r,d));for(const m of a)d=Ls(d,m,we(m,d));const f=ld(d);if(f>.1){a.push([d[0]/f,d[1]/f,d[2]/f,d[3]/f]),o=!0;break}f>l&&(l=f,c=d)}if(!o){if(l<=0)return null;a.push([c[0]/l,c[1]/l,c[2]/l,c[3]/l])}}return[a[0],a[1]]}function zh(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function kh(n,t){return[n[0][0]*t[0]+n[1][0]*t[1]+n[2][0]*t[2],n[0][1]*t[0]+n[1][1]*t[1]+n[2][1]*t[2],n[0][2]*t[0]+n[1][2]*t[1]+n[2][2]*t[2],n[0][3]*t[0]+n[1][3]*t[1]+n[2][3]*t[2]]}function gp(n,t,e){const i=e<0?-1:1,s=jn(n.n),r=jn(t.n);if(!s||!r)return i*-1;const a=mp(s,r);if(!a)return i*-1;const o=Oh(s),l=Oh(r),c=[we(o[0],a[0]),we(o[1],a[0]),we(o[2],a[0])],h=[we(o[0],a[1]),we(o[1],a[1]),we(o[2],a[1])],d=[we(l[0],a[0]),we(l[1],a[0]),we(l[2],a[0])],f=[we(l[0],a[1]),we(l[1],a[1]),we(l[2],a[1])],m=zh(c,h),g=zh(d,f),_=kh(o,m),p=kh(l,g),u=we(r,_)*we(s,p);return!Number.isFinite(u)||Math.abs(u)<=1e-12?i*-1:u>0?-i:i}function Js(n){return n==="1080p"?{width:1920,height:1080}:{width:1280,height:720}}function _p(n,t,e,i,s,r){if(n.save(),n.beginPath(),n.rect(t,e,i,s),n.clip(),n.fillStyle="#fdfbe6",n.fillRect(t,e,i,s),r.parallel){n.fillStyle="#991b1b",n.font="bold 20px system-ui, sans-serif",n.textAlign="center",n.textBaseline="middle",n.fillText("H₁ ∥ H₂ — Hyperplanes are parallel",t+i*.5,e+s*.5),n.restore();return}const a=r.bbox.maxX-r.bbox.minX,o=r.bbox.maxY-r.bbox.minY,l=a>1e-6?.5*(r.bbox.minX+r.bbox.maxX):0,c=o>1e-6?.5*(r.bbox.minY+r.bbox.maxY):0,h=i/Math.max(1,s),d=a>1e-6||o>1e-6?Math.max(.2,(h>=1?Math.max(o,a/h):Math.max(a,o*h))*1.3):8,f=Math.min(i,s)/d,m=t+i*.5-l*f,g=e+s*.5+c*f;if(n.lineWidth=1,g>=e&&g<=e+s&&(n.strokeStyle="rgba(220, 38, 38, 0.45)",n.beginPath(),n.moveTo(t,g),n.lineTo(t+i,g),n.stroke()),m>=t&&m<=t+i&&(n.strokeStyle="rgba(22, 163, 74, 0.45)",n.beginPath(),n.moveTo(m,e),n.lineTo(m,e+s),n.stroke()),r.svgPathD){n.save(),n.translate(m,g),n.scale(f,-f);const _=new Path2D(r.svgPathD);n.fillStyle="#00bf99",n.fill(_,"evenodd"),n.strokeStyle="#ef4444",n.lineWidth=1.6/f,n.stroke(_),n.restore()}n.font="bold 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",n.fillStyle="#dc2626",n.textAlign="right",n.textBaseline="bottom",n.fillText(r.axisLabels[0]||"u",t+i-10,Math.max(e+18,Math.min(e+s-8,g-6))),n.fillStyle="#16a34a",n.textAlign="left",n.textBaseline="top",n.fillText(r.axisLabels[1]||"v",Math.max(t+8,Math.min(t+i-26,m+6)),e+8),n.restore()}function Oo(n,t,e,i,s,r,a){const o=Math.max(26,Math.round(e*.04)),l=e-o;n.save(),n.fillStyle="rgba(17, 19, 24, 0.80)",n.fillRect(0,l,t,o);const c=a.entryBranch>0?"+m":"-m",h=a.exitBranch>0?"+m":"-m",d=Math.abs(a.effectiveOffset)<5e-4?0:a.effectiveOffset,f=`${d>=0?"+":""}${d.toFixed(3)}`,m=a.effectiveSource==="h1"?"H₁":"H₂",g=`opensc4D  |  $t = ${i.toFixed(3)}  |  H₁: ${_n(s)}  |  H₂: ${_n(r)}  |  V3: ${m} off=${f} (${c} → ${h})`;n.fillStyle="#e6e9ef",n.font=`${Math.max(11,Math.round(o*.44))}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`,n.textAlign="left",n.textBaseline="middle",n.fillText(g,12,l+o*.5),n.restore()}function as(n,t,e,i){n.save(),n.font="bold 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";const s=n.measureText(i),r=8,a=s.width+r*2,o=20;n.fillStyle="rgba(30, 33, 39, 0.78)",n.fillRect(t+8,e+8,a,o),n.fillStyle="#e6e9ef",n.textAlign="left",n.textBaseline="middle",n.fillText(i,t+8+r,e+8+o*.5),n.restore()}function cd(n){const{targetCanvas:t,scratchV1:e,scratchV2:i,view1:s,view2:r,v3:a,h1:o,h2:l,t:c,layout:h,showHud:d}=n,f=t.width,m=t.height,g=t.getContext("2d");if(!g)return;g.fillStyle="#111318",g.fillRect(0,0,f,m);const _=2;if(h==="v1"){s.offscreenRenderToCanvas(f,m,e),g.drawImage(e,0,0,f,m),d&&(as(g,0,0,`V1 — H₁: ${_n(o)}`),Oo(g,f,m,c,o,l,a));return}if(h==="v1_v2"){const S=Math.floor((f-_)/2),O=f-_-S;s.offscreenRenderToCanvas(S,m,e),r.offscreenRenderToCanvas(O,m,i),g.drawImage(e,0,0,S,m),g.drawImage(i,S+_,0,O,m),d&&(as(g,0,0,`V1 — H₁: ${_n(o)}`),as(g,S+_,0,`V2 — H₂: ${_n(l)}`),Oo(g,f,m,c,o,l,a));return}const p=Math.floor((m-_)*.6),u=m-_-p,T=Math.floor((f-_)/2),w=f-_-T;s.offscreenRenderToCanvas(T,p,e),r.offscreenRenderToCanvas(w,p,i),g.drawImage(e,0,0,T,p),g.drawImage(i,T+_,0,w,p),_p(g,0,p+_,f,u,a),d&&(as(g,0,0,`V1 — H₁: ${_n(o)}`),as(g,T+_,0,`V2 — H₂: ${_n(l)}`),as(g,0,p+_,a.parallel?"V3 — H₁ ∥ H₂":`V3 — P = H₁ ∩ H₂ (${a.axisLabels.join(",")})`),Oo(g,f,m,c,o,l,a))}function vp(n,t){const e=URL.createObjectURL(n),i=document.createElement("a");i.href=e,i.download=t,document.body.appendChild(i),i.click(),i.remove(),window.setTimeout(()=>URL.revokeObjectURL(e),5e3)}var Fc=(n,t,e)=>{if(!t.has(n))throw TypeError("Cannot "+e)},C=(n,t,e)=>(Fc(n,t,"read from private field"),e?e.call(n):t.get(n)),Gt=(n,t,e)=>{if(t.has(n))throw TypeError("Cannot add the same private member more than once");t instanceof WeakSet?t.add(n):t.set(n,e)},Ue=(n,t,e,i)=>(Fc(n,t,"write to private field"),t.set(n,e),e),xp=(n,t,e,i)=>({set _(s){Ue(n,t,s)},get _(){return C(n,t,i)}}),$t=(n,t,e)=>(Fc(n,t,"access private method"),e),Zt=new Uint8Array(8),Fn=new DataView(Zt.buffer),Ce=n=>[(n%256+256)%256],ie=n=>(Fn.setUint16(0,n,!1),[Zt[0],Zt[1]]),yp=n=>(Fn.setInt16(0,n,!1),[Zt[0],Zt[1]]),hd=n=>(Fn.setUint32(0,n,!1),[Zt[1],Zt[2],Zt[3]]),dt=n=>(Fn.setUint32(0,n,!1),[Zt[0],Zt[1],Zt[2],Zt[3]]),Sp=n=>(Fn.setInt32(0,n,!1),[Zt[0],Zt[1],Zt[2],Zt[3]]),Ji=n=>(Fn.setUint32(0,Math.floor(n/2**32),!1),Fn.setUint32(4,n,!1),[Zt[0],Zt[1],Zt[2],Zt[3],Zt[4],Zt[5],Zt[6],Zt[7]]),Oc=n=>(Fn.setInt16(0,2**8*n,!1),[Zt[0],Zt[1]]),Cn=n=>(Fn.setInt32(0,2**16*n,!1),[Zt[0],Zt[1],Zt[2],Zt[3]]),zo=n=>(Fn.setInt32(0,2**30*n,!1),[Zt[0],Zt[1],Zt[2],Zt[3]]),an=(n,t=!1)=>{let e=Array(n.length).fill(null).map((i,s)=>n.charCodeAt(s));return t&&e.push(0),e},so=n=>n&&n[n.length-1],zc=n=>{let t;for(let e of n)(!t||e.presentationTimestamp>t.presentationTimestamp)&&(t=e);return t},Nn=(n,t,e=!0)=>{let i=n*t;return e?Math.round(i):i},ud=n=>{let t=n*(Math.PI/180),e=Math.cos(t),i=Math.sin(t);return[e,i,0,-i,e,0,0,0,1]},dd=ud(0),fd=n=>[Cn(n[0]),Cn(n[1]),zo(n[2]),Cn(n[3]),Cn(n[4]),zo(n[5]),Cn(n[6]),Cn(n[7]),zo(n[8])],Ir=n=>!n||typeof n!="object"?n:Array.isArray(n)?n.map(Ir):Object.fromEntries(Object.entries(n).map(([t,e])=>[t,Ir(e)])),Qs=n=>n>=0&&n<2**32,Te=(n,t,e)=>({type:n,contents:t&&new Uint8Array(t.flat(10)),children:e}),ve=(n,t,e,i,s)=>Te(n,[Ce(t),hd(e),i??[]],s),Mp=n=>{let t=512;return n.fragmented?Te("ftyp",[an("iso5"),dt(t),an("iso5"),an("iso6"),an("mp41")]):Te("ftyp",[an("isom"),dt(t),an("isom"),n.holdsAvc?an("avc1"):[],an("mp41")])},Ml=n=>({type:"mdat",largeSize:n}),Ep=n=>({type:"free",size:n}),ka=(n,t,e=!1)=>Te("moov",null,[bp(t,n),...n.map(i=>wp(i,t)),e?nm(n):null]),bp=(n,t)=>{let e=Nn(Math.max(0,...t.filter(a=>a.samples.length>0).map(a=>{const o=zc(a.samples);return o.presentationTimestamp+o.duration})),wl),i=Math.max(...t.map(a=>a.id))+1,s=!Qs(n)||!Qs(e),r=s?Ji:dt;return ve("mvhd",+s,0,[r(n),r(n),dt(wl),r(e),Cn(1),Oc(1),Array(10).fill(0),fd(dd),Array(24).fill(0),dt(i)])},wp=(n,t)=>Te("trak",null,[Tp(n,t),Ap(n,t)]),Tp=(n,t)=>{let e=zc(n.samples),i=Nn(e?e.presentationTimestamp+e.duration:0,wl),s=!Qs(t)||!Qs(i),r=s?Ji:dt,a;return n.info.type==="video"?a=typeof n.info.rotation=="number"?ud(n.info.rotation):n.info.rotation:a=dd,ve("tkhd",+s,3,[r(t),r(t),dt(n.id),dt(0),r(i),Array(8).fill(0),ie(0),ie(0),Oc(n.info.type==="audio"?1:0),ie(0),fd(a),Cn(n.info.type==="video"?n.info.width:0),Cn(n.info.type==="video"?n.info.height:0)])},Ap=(n,t)=>Te("mdia",null,[Cp(n,t),Rp(n.info.type==="video"?"vide":"soun"),Pp(n)]),Cp=(n,t)=>{let e=zc(n.samples),i=Nn(e?e.presentationTimestamp+e.duration:0,n.timescale),s=!Qs(t)||!Qs(i),r=s?Ji:dt;return ve("mdhd",+s,0,[r(t),r(t),dt(n.timescale),r(i),ie(21956),ie(0)])},Rp=n=>ve("hdlr",0,0,[an("mhlr"),an(n),dt(0),dt(0),dt(0),an("mp4-muxer-hdlr",!0)]),Pp=n=>Te("minf",null,[n.info.type==="video"?Lp():Dp(),Ip(),Fp(n)]),Lp=()=>ve("vmhd",0,1,[ie(0),ie(0),ie(0),ie(0)]),Dp=()=>ve("smhd",0,0,[ie(0),ie(0)]),Ip=()=>Te("dinf",null,[Up()]),Up=()=>ve("dref",0,0,[dt(1)],[Np()]),Np=()=>ve("url ",0,1),Fp=n=>{const t=n.compositionTimeOffsetTable.length>1||n.compositionTimeOffsetTable.some(e=>e.sampleCompositionTimeOffset!==0);return Te("stbl",null,[Op(n),Zp(n),Kp(n),Jp(n),Qp(n),tm(n),t?em(n):null])},Op=n=>ve("stsd",0,0,[dt(1)],[n.info.type==="video"?zp(dm[n.info.codec],n):qp(pm[n.info.codec],n)]),zp=(n,t)=>Te(n,[Array(6).fill(0),ie(1),ie(0),ie(0),Array(12).fill(0),ie(t.info.width),ie(t.info.height),dt(4718592),dt(4718592),dt(0),ie(1),Array(32).fill(0),ie(24),yp(65535)],[fm[t.info.codec](t),t.info.decoderConfig.colorSpace?Vp(t):null]),kp={bt709:1,bt470bg:5,smpte170m:6},Bp={bt709:1,smpte170m:6,"iec61966-2-1":13},Hp={rgb:0,bt709:1,bt470bg:5,smpte170m:6},Vp=n=>Te("colr",[an("nclx"),ie(kp[n.info.decoderConfig.colorSpace.primaries]),ie(Bp[n.info.decoderConfig.colorSpace.transfer]),ie(Hp[n.info.decoderConfig.colorSpace.matrix]),Ce((n.info.decoderConfig.colorSpace.fullRange?1:0)<<7)]),Gp=n=>n.info.decoderConfig&&Te("avcC",[...new Uint8Array(n.info.decoderConfig.description)]),Wp=n=>n.info.decoderConfig&&Te("hvcC",[...new Uint8Array(n.info.decoderConfig.description)]),Xp=n=>{if(!n.info.decoderConfig)return null;let t=n.info.decoderConfig;if(!t.colorSpace)throw new Error("'colorSpace' is required in the decoder config for VP9.");let e=t.codec.split("."),i=Number(e[1]),s=Number(e[2]),o=(Number(e[3])<<4)+(0<<1)+Number(t.colorSpace.fullRange);return ve("vpcC",1,0,[Ce(i),Ce(s),Ce(o),Ce(2),Ce(2),Ce(2),ie(0)])},$p=()=>{let e=(1<<7)+1;return Te("av1C",[e,0,0,0])},qp=(n,t)=>Te(n,[Array(6).fill(0),ie(1),ie(0),ie(0),dt(0),ie(t.info.numberOfChannels),ie(16),ie(0),ie(0),Cn(t.info.sampleRate)],[mm[t.info.codec](t)]),Yp=n=>{let t=new Uint8Array(n.info.decoderConfig.description);return ve("esds",0,0,[dt(58753152),Ce(32+t.byteLength),ie(1),Ce(0),dt(75530368),Ce(18+t.byteLength),Ce(64),Ce(21),hd(0),dt(130071),dt(130071),dt(92307584),Ce(t.byteLength),...t,dt(109084800),Ce(1),Ce(2)])},jp=n=>{let t=3840,e=0;const i=n.info.decoderConfig?.description;if(i){if(i.byteLength<18)throw new TypeError("Invalid decoder description provided for Opus; must be at least 18 bytes long.");const s=ArrayBuffer.isView(i)?new DataView(i.buffer,i.byteOffset,i.byteLength):new DataView(i);t=s.getUint16(10,!0),e=s.getInt16(14,!0)}return Te("dOps",[Ce(0),Ce(n.info.numberOfChannels),ie(t),dt(n.info.sampleRate),Oc(e),Ce(0)])},Zp=n=>ve("stts",0,0,[dt(n.timeToSampleTable.length),n.timeToSampleTable.map(t=>[dt(t.sampleCount),dt(t.sampleDelta)])]),Kp=n=>{if(n.samples.every(e=>e.type==="key"))return null;let t=[...n.samples.entries()].filter(([,e])=>e.type==="key");return ve("stss",0,0,[dt(t.length),t.map(([e])=>dt(e+1))])},Jp=n=>ve("stsc",0,0,[dt(n.compactlyCodedChunkTable.length),n.compactlyCodedChunkTable.map(t=>[dt(t.firstChunk),dt(t.samplesPerChunk),dt(1)])]),Qp=n=>ve("stsz",0,0,[dt(0),dt(n.samples.length),n.samples.map(t=>dt(t.size))]),tm=n=>n.finalizedChunks.length>0&&so(n.finalizedChunks).offset>=2**32?ve("co64",0,0,[dt(n.finalizedChunks.length),n.finalizedChunks.map(t=>Ji(t.offset))]):ve("stco",0,0,[dt(n.finalizedChunks.length),n.finalizedChunks.map(t=>dt(t.offset))]),em=n=>ve("ctts",0,0,[dt(n.compositionTimeOffsetTable.length),n.compositionTimeOffsetTable.map(t=>[dt(t.sampleCount),dt(t.sampleCompositionTimeOffset)])]),nm=n=>Te("mvex",null,n.map(im)),im=n=>ve("trex",0,0,[dt(n.id),dt(1),dt(0),dt(0),dt(0)]),Bh=(n,t)=>Te("moof",null,[sm(n),...t.map(rm)]),sm=n=>ve("mfhd",0,0,[dt(n)]),pd=n=>{let t=0,e=0,i=0,s=0,r=n.type==="delta";return e|=+r,r?t|=1:t|=2,t<<24|e<<16|i<<8|s},rm=n=>Te("traf",null,[am(n),om(n),lm(n)]),am=n=>{let t=0;t|=8,t|=16,t|=32,t|=131072;let e=n.currentChunk.samples[1]??n.currentChunk.samples[0],i={duration:e.timescaleUnitsToNextSample,size:e.size,flags:pd(e)};return ve("tfhd",0,t,[dt(n.id),dt(i.duration),dt(i.size),dt(i.flags)])},om=n=>ve("tfdt",1,0,[Ji(Nn(n.currentChunk.startTimestamp,n.timescale))]),lm=n=>{let t=n.currentChunk.samples.map(_=>_.timescaleUnitsToNextSample),e=n.currentChunk.samples.map(_=>_.size),i=n.currentChunk.samples.map(pd),s=n.currentChunk.samples.map(_=>Nn(_.presentationTimestamp-_.decodeTimestamp,n.timescale)),r=new Set(t),a=new Set(e),o=new Set(i),l=new Set(s),c=o.size===2&&i[0]!==i[1],h=r.size>1,d=a.size>1,f=!c&&o.size>1,m=l.size>1||[...l].some(_=>_!==0),g=0;return g|=1,g|=4*+c,g|=256*+h,g|=512*+d,g|=1024*+f,g|=2048*+m,ve("trun",1,g,[dt(n.currentChunk.samples.length),dt(n.currentChunk.offset-n.currentChunk.moofOffset||0),c?dt(i[0]):[],n.currentChunk.samples.map((_,p)=>[h?dt(t[p]):[],d?dt(e[p]):[],f?dt(i[p]):[],m?Sp(s[p]):[]])])},cm=n=>Te("mfra",null,[...n.map(hm),um()]),hm=(n,t)=>ve("tfra",1,0,[dt(n.id),dt(63),dt(n.finalizedChunks.length),n.finalizedChunks.map(i=>[Ji(Nn(i.startTimestamp,n.timescale)),Ji(i.moofOffset),dt(t+1),dt(1),dt(1)])]),um=()=>ve("mfro",0,0,[dt(0)]),dm={avc:"avc1",hevc:"hvc1",vp9:"vp09",av1:"av01"},fm={avc:Gp,hevc:Wp,vp9:Xp,av1:$p},pm={aac:"mp4a",opus:"Opus"},mm={aac:Yp,opus:jp},wo=class{},md=class extends wo{constructor(){super(...arguments),this.buffer=null}},gd=class extends wo{constructor(t){if(super(),this.options=t,typeof t!="object")throw new TypeError("StreamTarget requires an options object to be passed to its constructor.");if(t.onData){if(typeof t.onData!="function")throw new TypeError("options.onData, when provided, must be a function.");if(t.onData.length<2)throw new TypeError("options.onData, when provided, must be a function that takes in at least two arguments (data and position). Ignoring the position argument, which specifies the byte offset at which the data is to be written, can lead to broken outputs.")}if(t.chunked!==void 0&&typeof t.chunked!="boolean")throw new TypeError("options.chunked, when provided, must be a boolean.");if(t.chunkSize!==void 0&&(!Number.isInteger(t.chunkSize)||t.chunkSize<1024))throw new TypeError("options.chunkSize, when provided, must be an integer and not smaller than 1024.")}},gm=class extends wo{constructor(t,e){if(super(),this.stream=t,this.options=e,!(t instanceof FileSystemWritableFileStream))throw new TypeError("FileSystemWritableFileStreamTarget requires a FileSystemWritableFileStream instance.");if(e!==void 0&&typeof e!="object")throw new TypeError("FileSystemWritableFileStreamTarget's options, when provided, must be an object.");if(e&&e.chunkSize!==void 0&&(!Number.isInteger(e.chunkSize)||e.chunkSize<=0))throw new TypeError("options.chunkSize, when provided, must be a positive integer")}},Ui,Cs,_d=class{constructor(){this.pos=0,Gt(this,Ui,new Uint8Array(8)),Gt(this,Cs,new DataView(C(this,Ui).buffer)),this.offsets=new WeakMap}seek(t){this.pos=t}writeU32(t){C(this,Cs).setUint32(0,t,!1),this.write(C(this,Ui).subarray(0,4))}writeU64(t){C(this,Cs).setUint32(0,Math.floor(t/2**32),!1),C(this,Cs).setUint32(4,t,!1),this.write(C(this,Ui).subarray(0,8))}writeAscii(t){for(let e=0;e<t.length;e++)C(this,Cs).setUint8(e%8,t.charCodeAt(e)),e%8===7&&this.write(C(this,Ui));t.length%8!==0&&this.write(C(this,Ui).subarray(0,t.length%8))}writeBox(t){if(this.offsets.set(t,this.pos),t.contents&&!t.children)this.writeBoxHeader(t,t.size??t.contents.byteLength+8),this.write(t.contents);else{let e=this.pos;if(this.writeBoxHeader(t,0),t.contents&&this.write(t.contents),t.children)for(let r of t.children)r&&this.writeBox(r);let i=this.pos,s=t.size??i-e;this.seek(e),this.writeBoxHeader(t,s),this.seek(i)}}writeBoxHeader(t,e){this.writeU32(t.largeSize?1:e),this.writeAscii(t.type),t.largeSize&&this.writeU64(e)}measureBoxHeader(t){return 8+(t.largeSize?8:0)}patchBox(t){let e=this.pos;this.seek(this.offsets.get(t)),this.writeBox(t),this.seek(e)}measureBox(t){if(t.contents&&!t.children)return this.measureBoxHeader(t)+t.contents.byteLength;{let e=this.measureBoxHeader(t);if(t.contents&&(e+=t.contents.byteLength),t.children)for(let i of t.children)i&&(e+=this.measureBox(i));return e}}};Ui=new WeakMap;Cs=new WeakMap;var Ba,Yi,qr,Er,Ha,El,_m=class extends _d{constructor(t){super(),Gt(this,Ha),Gt(this,Ba,void 0),Gt(this,Yi,new ArrayBuffer(2**16)),Gt(this,qr,new Uint8Array(C(this,Yi))),Gt(this,Er,0),Ue(this,Ba,t)}write(t){$t(this,Ha,El).call(this,this.pos+t.byteLength),C(this,qr).set(t,this.pos),this.pos+=t.byteLength,Ue(this,Er,Math.max(C(this,Er),this.pos))}finalize(){$t(this,Ha,El).call(this,this.pos),C(this,Ba).buffer=C(this,Yi).slice(0,Math.max(C(this,Er),this.pos))}};Ba=new WeakMap;Yi=new WeakMap;qr=new WeakMap;Er=new WeakMap;Ha=new WeakSet;El=function(n){let t=C(this,Yi).byteLength;for(;t<n;)t*=2;if(t===C(this,Yi).byteLength)return;let e=new ArrayBuffer(t),i=new Uint8Array(e);i.set(C(this,qr),0),Ue(this,Yi,e),Ue(this,qr,i)};var vm=2**24,xm=2,Ur,Ni,br,Jn,tn,ro,bl,kc,vd,Bc,xd,Nr,ao,Hc=class extends _d{constructor(t){super(),Gt(this,ro),Gt(this,kc),Gt(this,Bc),Gt(this,Nr),Gt(this,Ur,void 0),Gt(this,Ni,[]),Gt(this,br,void 0),Gt(this,Jn,void 0),Gt(this,tn,[]),Ue(this,Ur,t),Ue(this,br,t.options?.chunked??!1),Ue(this,Jn,t.options?.chunkSize??vm)}write(t){C(this,Ni).push({data:t.slice(),start:this.pos}),this.pos+=t.byteLength}flush(){if(C(this,Ni).length===0)return;let t=[],e=[...C(this,Ni)].sort((i,s)=>i.start-s.start);t.push({start:e[0].start,size:e[0].data.byteLength});for(let i=1;i<e.length;i++){let s=t[t.length-1],r=e[i];r.start<=s.start+s.size?s.size=Math.max(s.size,r.start+r.data.byteLength-s.start):t.push({start:r.start,size:r.data.byteLength})}for(let i of t){i.data=new Uint8Array(i.size);for(let s of C(this,Ni))i.start<=s.start&&s.start<i.start+i.size&&i.data.set(s.data,s.start-i.start);C(this,br)?($t(this,ro,bl).call(this,i.data,i.start),$t(this,Nr,ao).call(this)):C(this,Ur).options.onData?.(i.data,i.start)}C(this,Ni).length=0}finalize(){C(this,br)&&$t(this,Nr,ao).call(this,!0)}};Ur=new WeakMap;Ni=new WeakMap;br=new WeakMap;Jn=new WeakMap;tn=new WeakMap;ro=new WeakSet;bl=function(n,t){let e=C(this,tn).findIndex(o=>o.start<=t&&t<o.start+C(this,Jn));e===-1&&(e=$t(this,Bc,xd).call(this,t));let i=C(this,tn)[e],s=t-i.start,r=n.subarray(0,Math.min(C(this,Jn)-s,n.byteLength));i.data.set(r,s);let a={start:s,end:s+r.byteLength};if($t(this,kc,vd).call(this,i,a),i.written[0].start===0&&i.written[0].end===C(this,Jn)&&(i.shouldFlush=!0),C(this,tn).length>xm){for(let o=0;o<C(this,tn).length-1;o++)C(this,tn)[o].shouldFlush=!0;$t(this,Nr,ao).call(this)}r.byteLength<n.byteLength&&$t(this,ro,bl).call(this,n.subarray(r.byteLength),t+r.byteLength)};kc=new WeakSet;vd=function(n,t){let e=0,i=n.written.length-1,s=-1;for(;e<=i;){let r=Math.floor(e+(i-e+1)/2);n.written[r].start<=t.start?(e=r+1,s=r):i=r-1}for(n.written.splice(s+1,0,t),(s===-1||n.written[s].end<t.start)&&s++;s<n.written.length-1&&n.written[s].end>=n.written[s+1].start;)n.written[s].end=Math.max(n.written[s].end,n.written[s+1].end),n.written.splice(s+1,1)};Bc=new WeakSet;xd=function(n){let e={start:Math.floor(n/C(this,Jn))*C(this,Jn),data:new Uint8Array(C(this,Jn)),written:[],shouldFlush:!1};return C(this,tn).push(e),C(this,tn).sort((i,s)=>i.start-s.start),C(this,tn).indexOf(e)};Nr=new WeakSet;ao=function(n=!1){for(let t=0;t<C(this,tn).length;t++){let e=C(this,tn)[t];if(!(!e.shouldFlush&&!n)){for(let i of e.written)C(this,Ur).options.onData?.(e.data.subarray(i.start,i.end),e.start+i.start);C(this,tn).splice(t--,1)}}};var ym=class extends Hc{constructor(t){super(new gd({onData:(e,i)=>t.stream.write({type:"write",data:e,position:i}),chunked:!0,chunkSize:t.options?.chunkSize}))}},wl=1e3,Sm=["avc","hevc","vp9","av1"],Mm=["aac","opus"],Em=2082844800,bm=["strict","offset","cross-track-offset"],wt,Dt,oo,Qe,Fe,De,Ds,zs,Vc,Fi,Oi,Fr,Tl,yd,Al,Sd,Gc,Md,Cl,Ed,Wc,bd,Va,Rl,bn,Xn,Xc,wd,Or,lo,co,$c,tr,na,Ga,Pl,wm=class{constructor(t){if(Gt(this,Tl),Gt(this,Al),Gt(this,Gc),Gt(this,Cl),Gt(this,Wc),Gt(this,Va),Gt(this,bn),Gt(this,Xc),Gt(this,Or),Gt(this,co),Gt(this,tr),Gt(this,Ga),Gt(this,wt,void 0),Gt(this,Dt,void 0),Gt(this,oo,void 0),Gt(this,Qe,void 0),Gt(this,Fe,null),Gt(this,De,null),Gt(this,Ds,Math.floor(Date.now()/1e3)+Em),Gt(this,zs,[]),Gt(this,Vc,1),Gt(this,Fi,[]),Gt(this,Oi,[]),Gt(this,Fr,!1),$t(this,Tl,yd).call(this,t),t.video=Ir(t.video),t.audio=Ir(t.audio),t.fastStart=Ir(t.fastStart),this.target=t.target,Ue(this,wt,{firstTimestampBehavior:"strict",...t}),t.target instanceof md)Ue(this,Dt,new _m(t.target));else if(t.target instanceof gd)Ue(this,Dt,new Hc(t.target));else if(t.target instanceof gm)Ue(this,Dt,new ym(t.target));else throw new Error(`Invalid target: ${t.target}`);$t(this,Cl,Ed).call(this),$t(this,Al,Sd).call(this)}addVideoChunk(t,e,i,s){if(!(t instanceof EncodedVideoChunk))throw new TypeError("addVideoChunk's first argument (sample) must be of type EncodedVideoChunk.");if(e&&typeof e!="object")throw new TypeError("addVideoChunk's second argument (meta), when provided, must be an object.");if(i!==void 0&&(!Number.isFinite(i)||i<0))throw new TypeError("addVideoChunk's third argument (timestamp), when provided, must be a non-negative real number.");if(s!==void 0&&!Number.isFinite(s))throw new TypeError("addVideoChunk's fourth argument (compositionTimeOffset), when provided, must be a real number.");let r=new Uint8Array(t.byteLength);t.copyTo(r),this.addVideoChunkRaw(r,t.type,i??t.timestamp,t.duration,e,s)}addVideoChunkRaw(t,e,i,s,r,a){if(!(t instanceof Uint8Array))throw new TypeError("addVideoChunkRaw's first argument (data) must be an instance of Uint8Array.");if(e!=="key"&&e!=="delta")throw new TypeError("addVideoChunkRaw's second argument (type) must be either 'key' or 'delta'.");if(!Number.isFinite(i)||i<0)throw new TypeError("addVideoChunkRaw's third argument (timestamp) must be a non-negative real number.");if(!Number.isFinite(s)||s<0)throw new TypeError("addVideoChunkRaw's fourth argument (duration) must be a non-negative real number.");if(r&&typeof r!="object")throw new TypeError("addVideoChunkRaw's fifth argument (meta), when provided, must be an object.");if(a!==void 0&&!Number.isFinite(a))throw new TypeError("addVideoChunkRaw's sixth argument (compositionTimeOffset), when provided, must be a real number.");if($t(this,Ga,Pl).call(this),!C(this,wt).video)throw new Error("No video track declared.");if(typeof C(this,wt).fastStart=="object"&&C(this,Fe).samples.length===C(this,wt).fastStart.expectedVideoChunks)throw new Error(`Cannot add more video chunks than specified in 'fastStart' (${C(this,wt).fastStart.expectedVideoChunks}).`);let o=$t(this,Va,Rl).call(this,C(this,Fe),t,e,i,s,r,a);if(C(this,wt).fastStart==="fragmented"&&C(this,De)){for(;C(this,Oi).length>0&&C(this,Oi)[0].decodeTimestamp<=o.decodeTimestamp;){let l=C(this,Oi).shift();$t(this,bn,Xn).call(this,C(this,De),l)}o.decodeTimestamp<=C(this,De).lastDecodeTimestamp?$t(this,bn,Xn).call(this,C(this,Fe),o):C(this,Fi).push(o)}else $t(this,bn,Xn).call(this,C(this,Fe),o)}addAudioChunk(t,e,i){if(!(t instanceof EncodedAudioChunk))throw new TypeError("addAudioChunk's first argument (sample) must be of type EncodedAudioChunk.");if(e&&typeof e!="object")throw new TypeError("addAudioChunk's second argument (meta), when provided, must be an object.");if(i!==void 0&&(!Number.isFinite(i)||i<0))throw new TypeError("addAudioChunk's third argument (timestamp), when provided, must be a non-negative real number.");let s=new Uint8Array(t.byteLength);t.copyTo(s),this.addAudioChunkRaw(s,t.type,i??t.timestamp,t.duration,e)}addAudioChunkRaw(t,e,i,s,r){if(!(t instanceof Uint8Array))throw new TypeError("addAudioChunkRaw's first argument (data) must be an instance of Uint8Array.");if(e!=="key"&&e!=="delta")throw new TypeError("addAudioChunkRaw's second argument (type) must be either 'key' or 'delta'.");if(!Number.isFinite(i)||i<0)throw new TypeError("addAudioChunkRaw's third argument (timestamp) must be a non-negative real number.");if(!Number.isFinite(s)||s<0)throw new TypeError("addAudioChunkRaw's fourth argument (duration) must be a non-negative real number.");if(r&&typeof r!="object")throw new TypeError("addAudioChunkRaw's fifth argument (meta), when provided, must be an object.");if($t(this,Ga,Pl).call(this),!C(this,wt).audio)throw new Error("No audio track declared.");if(typeof C(this,wt).fastStart=="object"&&C(this,De).samples.length===C(this,wt).fastStart.expectedAudioChunks)throw new Error(`Cannot add more audio chunks than specified in 'fastStart' (${C(this,wt).fastStart.expectedAudioChunks}).`);let a=$t(this,Va,Rl).call(this,C(this,De),t,e,i,s,r);if(C(this,wt).fastStart==="fragmented"&&C(this,Fe)){for(;C(this,Fi).length>0&&C(this,Fi)[0].decodeTimestamp<=a.decodeTimestamp;){let o=C(this,Fi).shift();$t(this,bn,Xn).call(this,C(this,Fe),o)}a.decodeTimestamp<=C(this,Fe).lastDecodeTimestamp?$t(this,bn,Xn).call(this,C(this,De),a):C(this,Oi).push(a)}else $t(this,bn,Xn).call(this,C(this,De),a)}finalize(){if(C(this,Fr))throw new Error("Cannot finalize a muxer more than once.");if(C(this,wt).fastStart==="fragmented"){for(let e of C(this,Fi))$t(this,bn,Xn).call(this,C(this,Fe),e);for(let e of C(this,Oi))$t(this,bn,Xn).call(this,C(this,De),e);$t(this,co,$c).call(this,!1)}else C(this,Fe)&&$t(this,Or,lo).call(this,C(this,Fe)),C(this,De)&&$t(this,Or,lo).call(this,C(this,De));let t=[C(this,Fe),C(this,De)].filter(Boolean);if(C(this,wt).fastStart==="in-memory"){let e;for(let s=0;s<2;s++){let r=ka(t,C(this,Ds)),a=C(this,Dt).measureBox(r);e=C(this,Dt).measureBox(C(this,Qe));let o=C(this,Dt).pos+a+e;for(let l of C(this,zs)){l.offset=o;for(let{data:c}of l.samples)o+=c.byteLength,e+=c.byteLength}if(o<2**32)break;e>=2**32&&(C(this,Qe).largeSize=!0)}let i=ka(t,C(this,Ds));C(this,Dt).writeBox(i),C(this,Qe).size=e,C(this,Dt).writeBox(C(this,Qe));for(let s of C(this,zs))for(let r of s.samples)C(this,Dt).write(r.data),r.data=null}else if(C(this,wt).fastStart==="fragmented"){let e=C(this,Dt).pos,i=cm(t);C(this,Dt).writeBox(i);let s=C(this,Dt).pos-e;C(this,Dt).seek(C(this,Dt).pos-4),C(this,Dt).writeU32(s)}else{let e=C(this,Dt).offsets.get(C(this,Qe)),i=C(this,Dt).pos-e;C(this,Qe).size=i,C(this,Qe).largeSize=i>=2**32,C(this,Dt).patchBox(C(this,Qe));let s=ka(t,C(this,Ds));if(typeof C(this,wt).fastStart=="object"){C(this,Dt).seek(C(this,oo)),C(this,Dt).writeBox(s);let r=e-C(this,Dt).pos;C(this,Dt).writeBox(Ep(r))}else C(this,Dt).writeBox(s)}$t(this,tr,na).call(this),C(this,Dt).finalize(),Ue(this,Fr,!0)}};wt=new WeakMap;Dt=new WeakMap;oo=new WeakMap;Qe=new WeakMap;Fe=new WeakMap;De=new WeakMap;Ds=new WeakMap;zs=new WeakMap;Vc=new WeakMap;Fi=new WeakMap;Oi=new WeakMap;Fr=new WeakMap;Tl=new WeakSet;yd=function(n){if(typeof n!="object")throw new TypeError("The muxer requires an options object to be passed to its constructor.");if(!(n.target instanceof wo))throw new TypeError("The target must be provided and an instance of Target.");if(n.video){if(!Sm.includes(n.video.codec))throw new TypeError(`Unsupported video codec: ${n.video.codec}`);if(!Number.isInteger(n.video.width)||n.video.width<=0)throw new TypeError(`Invalid video width: ${n.video.width}. Must be a positive integer.`);if(!Number.isInteger(n.video.height)||n.video.height<=0)throw new TypeError(`Invalid video height: ${n.video.height}. Must be a positive integer.`);const t=n.video.rotation;if(typeof t=="number"&&![0,90,180,270].includes(t))throw new TypeError(`Invalid video rotation: ${t}. Has to be 0, 90, 180 or 270.`);if(Array.isArray(t)&&(t.length!==9||t.some(e=>typeof e!="number")))throw new TypeError(`Invalid video transformation matrix: ${t.join()}`);if(n.video.frameRate!==void 0&&(!Number.isInteger(n.video.frameRate)||n.video.frameRate<=0))throw new TypeError(`Invalid video frame rate: ${n.video.frameRate}. Must be a positive integer.`)}if(n.audio){if(!Mm.includes(n.audio.codec))throw new TypeError(`Unsupported audio codec: ${n.audio.codec}`);if(!Number.isInteger(n.audio.numberOfChannels)||n.audio.numberOfChannels<=0)throw new TypeError(`Invalid number of audio channels: ${n.audio.numberOfChannels}. Must be a positive integer.`);if(!Number.isInteger(n.audio.sampleRate)||n.audio.sampleRate<=0)throw new TypeError(`Invalid audio sample rate: ${n.audio.sampleRate}. Must be a positive integer.`)}if(n.firstTimestampBehavior&&!bm.includes(n.firstTimestampBehavior))throw new TypeError(`Invalid first timestamp behavior: ${n.firstTimestampBehavior}`);if(typeof n.fastStart=="object"){if(n.video){if(n.fastStart.expectedVideoChunks===void 0)throw new TypeError("'fastStart' is an object but is missing property 'expectedVideoChunks'.");if(!Number.isInteger(n.fastStart.expectedVideoChunks)||n.fastStart.expectedVideoChunks<0)throw new TypeError("'expectedVideoChunks' must be a non-negative integer.")}if(n.audio){if(n.fastStart.expectedAudioChunks===void 0)throw new TypeError("'fastStart' is an object but is missing property 'expectedAudioChunks'.");if(!Number.isInteger(n.fastStart.expectedAudioChunks)||n.fastStart.expectedAudioChunks<0)throw new TypeError("'expectedAudioChunks' must be a non-negative integer.")}}else if(![!1,"in-memory","fragmented"].includes(n.fastStart))throw new TypeError("'fastStart' option must be false, 'in-memory', 'fragmented' or an object.");if(n.minFragmentDuration!==void 0&&(!Number.isFinite(n.minFragmentDuration)||n.minFragmentDuration<0))throw new TypeError("'minFragmentDuration' must be a non-negative number.")};Al=new WeakSet;Sd=function(){if(C(this,Dt).writeBox(Mp({holdsAvc:C(this,wt).video?.codec==="avc",fragmented:C(this,wt).fastStart==="fragmented"})),Ue(this,oo,C(this,Dt).pos),C(this,wt).fastStart==="in-memory")Ue(this,Qe,Ml(!1));else if(C(this,wt).fastStart!=="fragmented"){if(typeof C(this,wt).fastStart=="object"){let n=$t(this,Gc,Md).call(this);C(this,Dt).seek(C(this,Dt).pos+n)}Ue(this,Qe,Ml(!0)),C(this,Dt).writeBox(C(this,Qe))}$t(this,tr,na).call(this)};Gc=new WeakSet;Md=function(){if(typeof C(this,wt).fastStart!="object")return;let n=0,t=[C(this,wt).fastStart.expectedVideoChunks,C(this,wt).fastStart.expectedAudioChunks];for(let e of t)e&&(n+=8*Math.ceil(2/3*e),n+=4*e,n+=12*Math.ceil(2/3*e),n+=4*e,n+=8*e);return n+=4096,n};Cl=new WeakSet;Ed=function(){if(C(this,wt).video&&Ue(this,Fe,{id:1,info:{type:"video",codec:C(this,wt).video.codec,width:C(this,wt).video.width,height:C(this,wt).video.height,rotation:C(this,wt).video.rotation??0,decoderConfig:null},timescale:C(this,wt).video.frameRate??57600,samples:[],finalizedChunks:[],currentChunk:null,firstDecodeTimestamp:void 0,lastDecodeTimestamp:-1,timeToSampleTable:[],compositionTimeOffsetTable:[],lastTimescaleUnits:null,lastSample:null,compactlyCodedChunkTable:[]}),C(this,wt).audio&&(Ue(this,De,{id:C(this,wt).video?2:1,info:{type:"audio",codec:C(this,wt).audio.codec,numberOfChannels:C(this,wt).audio.numberOfChannels,sampleRate:C(this,wt).audio.sampleRate,decoderConfig:null},timescale:C(this,wt).audio.sampleRate,samples:[],finalizedChunks:[],currentChunk:null,firstDecodeTimestamp:void 0,lastDecodeTimestamp:-1,timeToSampleTable:[],compositionTimeOffsetTable:[],lastTimescaleUnits:null,lastSample:null,compactlyCodedChunkTable:[]}),C(this,wt).audio.codec==="aac")){let n=$t(this,Wc,bd).call(this,2,C(this,wt).audio.sampleRate,C(this,wt).audio.numberOfChannels);C(this,De).info.decoderConfig={codec:C(this,wt).audio.codec,description:n,numberOfChannels:C(this,wt).audio.numberOfChannels,sampleRate:C(this,wt).audio.sampleRate}}};Wc=new WeakSet;bd=function(n,t,e){let s=[96e3,88200,64e3,48e3,44100,32e3,24e3,22050,16e3,12e3,11025,8e3,7350].indexOf(t),r=e,a="";a+=n.toString(2).padStart(5,"0"),a+=s.toString(2).padStart(4,"0"),s===15&&(a+=t.toString(2).padStart(24,"0")),a+=r.toString(2).padStart(4,"0");let o=Math.ceil(a.length/8)*8;a=a.padEnd(o,"0");let l=new Uint8Array(a.length/8);for(let c=0;c<a.length;c+=8)l[c/8]=parseInt(a.slice(c,c+8),2);return l};Va=new WeakSet;Rl=function(n,t,e,i,s,r,a){let o=i/1e6,l=(i-(a??0))/1e6,c=s/1e6,h=$t(this,Xc,wd).call(this,o,l,n);return o=h.presentationTimestamp,l=h.decodeTimestamp,r?.decoderConfig&&(n.info.decoderConfig===null?n.info.decoderConfig=r.decoderConfig:Object.assign(n.info.decoderConfig,r.decoderConfig)),{presentationTimestamp:o,decodeTimestamp:l,duration:c,data:t,size:t.byteLength,type:e,timescaleUnitsToNextSample:Nn(c,n.timescale)}};bn=new WeakSet;Xn=function(n,t){C(this,wt).fastStart!=="fragmented"&&n.samples.push(t);const e=Nn(t.presentationTimestamp-t.decodeTimestamp,n.timescale);if(n.lastTimescaleUnits!==null){let s=Nn(t.decodeTimestamp,n.timescale,!1),r=Math.round(s-n.lastTimescaleUnits);if(n.lastTimescaleUnits+=r,n.lastSample.timescaleUnitsToNextSample=r,C(this,wt).fastStart!=="fragmented"){let a=so(n.timeToSampleTable);a.sampleCount===1?(a.sampleDelta=r,a.sampleCount++):a.sampleDelta===r?a.sampleCount++:(a.sampleCount--,n.timeToSampleTable.push({sampleCount:2,sampleDelta:r}));const o=so(n.compositionTimeOffsetTable);o.sampleCompositionTimeOffset===e?o.sampleCount++:n.compositionTimeOffsetTable.push({sampleCount:1,sampleCompositionTimeOffset:e})}}else n.lastTimescaleUnits=0,C(this,wt).fastStart!=="fragmented"&&(n.timeToSampleTable.push({sampleCount:1,sampleDelta:Nn(t.duration,n.timescale)}),n.compositionTimeOffsetTable.push({sampleCount:1,sampleCompositionTimeOffset:e}));n.lastSample=t;let i=!1;if(!n.currentChunk)i=!0;else{let s=t.presentationTimestamp-n.currentChunk.startTimestamp;if(C(this,wt).fastStart==="fragmented"){let r=C(this,Fe)??C(this,De);const a=C(this,wt).minFragmentDuration??1;n===r&&t.type==="key"&&s>=a&&(i=!0,$t(this,co,$c).call(this))}else i=s>=.5}i&&(n.currentChunk&&$t(this,Or,lo).call(this,n),n.currentChunk={startTimestamp:t.presentationTimestamp,samples:[]}),n.currentChunk.samples.push(t)};Xc=new WeakSet;wd=function(n,t,e){const i=C(this,wt).firstTimestampBehavior==="strict",s=e.lastDecodeTimestamp===-1;if(i&&s&&t!==0)throw new Error(`The first chunk for your media track must have a timestamp of 0 (received DTS=${t}).Non-zero first timestamps are often caused by directly piping frames or audio data from a MediaStreamTrack into the encoder. Their timestamps are typically relative to the age of thedocument, which is probably what you want.

If you want to offset all timestamps of a track such that the first one is zero, set firstTimestampBehavior: 'offset' in the options.
`);if(C(this,wt).firstTimestampBehavior==="offset"||C(this,wt).firstTimestampBehavior==="cross-track-offset"){e.firstDecodeTimestamp===void 0&&(e.firstDecodeTimestamp=t);let a;C(this,wt).firstTimestampBehavior==="offset"?a=e.firstDecodeTimestamp:a=Math.min(C(this,Fe)?.firstDecodeTimestamp??1/0,C(this,De)?.firstDecodeTimestamp??1/0),t-=a,n-=a}if(t<e.lastDecodeTimestamp)throw new Error(`Timestamps must be monotonically increasing (DTS went from ${e.lastDecodeTimestamp*1e6} to ${t*1e6}).`);return e.lastDecodeTimestamp=t,{presentationTimestamp:n,decodeTimestamp:t}};Or=new WeakSet;lo=function(n){if(C(this,wt).fastStart==="fragmented")throw new Error("Can't finalize individual chunks if 'fastStart' is set to 'fragmented'.");if(n.currentChunk){if(n.finalizedChunks.push(n.currentChunk),C(this,zs).push(n.currentChunk),(n.compactlyCodedChunkTable.length===0||so(n.compactlyCodedChunkTable).samplesPerChunk!==n.currentChunk.samples.length)&&n.compactlyCodedChunkTable.push({firstChunk:n.finalizedChunks.length,samplesPerChunk:n.currentChunk.samples.length}),C(this,wt).fastStart==="in-memory"){n.currentChunk.offset=0;return}n.currentChunk.offset=C(this,Dt).pos;for(let t of n.currentChunk.samples)C(this,Dt).write(t.data),t.data=null;$t(this,tr,na).call(this)}};co=new WeakSet;$c=function(n=!0){if(C(this,wt).fastStart!=="fragmented")throw new Error("Can't finalize a fragment unless 'fastStart' is set to 'fragmented'.");let t=[C(this,Fe),C(this,De)].filter(o=>o&&o.currentChunk);if(t.length===0)return;let e=xp(this,Vc)._++;if(e===1){let o=ka(t,C(this,Ds),!0);C(this,Dt).writeBox(o)}let i=C(this,Dt).pos,s=Bh(e,t);C(this,Dt).writeBox(s);{let o=Ml(!1),l=0;for(let h of t)for(let d of h.currentChunk.samples)l+=d.size;let c=C(this,Dt).measureBox(o)+l;c>=2**32&&(o.largeSize=!0,c=C(this,Dt).measureBox(o)+l),o.size=c,C(this,Dt).writeBox(o)}for(let o of t){o.currentChunk.offset=C(this,Dt).pos,o.currentChunk.moofOffset=i;for(let l of o.currentChunk.samples)C(this,Dt).write(l.data),l.data=null}let r=C(this,Dt).pos;C(this,Dt).seek(C(this,Dt).offsets.get(s));let a=Bh(e,t);C(this,Dt).writeBox(a),C(this,Dt).seek(r);for(let o of t)o.finalizedChunks.push(o.currentChunk),C(this,zs).push(o.currentChunk),o.currentChunk=null;n&&$t(this,tr,na).call(this)};tr=new WeakSet;na=function(){C(this,Dt)instanceof Hc&&C(this,Dt).flush()};Ga=new WeakSet;Pl=function(){if(C(this,Fr))throw new Error("Cannot add new video or audio chunks after the file has been finalized.")};var qc=(n,t,e)=>{if(!t.has(n))throw TypeError("Cannot "+e)},E=(n,t,e)=>(qc(n,t,"read from private field"),e?e.call(n):t.get(n)),st=(n,t,e)=>{if(t.has(n))throw TypeError("Cannot add the same private member more than once");t instanceof WeakSet?t.add(n):t.set(n,e)},Ft=(n,t,e,i)=>(qc(n,t,"write to private field"),t.set(n,e),e),_t=(n,t,e)=>(qc(n,t,"access private method"),e),Td=class{constructor(n){this.value=n}},Yc=class{constructor(n){this.value=n}},Ad=n=>n<256?1:n<65536?2:n<1<<24?3:n<2**32?4:n<2**40?5:6,Tm=n=>{if(n<127)return 1;if(n<16383)return 2;if(n<(1<<21)-1)return 3;if(n<(1<<28)-1)return 4;if(n<2**35-1)return 5;if(n<2**42-1)return 6;throw new Error("EBML VINT size not supported "+n)},os=(n,t,e)=>{let i=0;for(let s=t;s<e;s++){let r=Math.floor(s/8),a=n[r],o=7-(s&7),l=(a&1<<o)>>o;i<<=1,i|=l}return i},Am=(n,t,e,i)=>{for(let s=t;s<e;s++){let r=Math.floor(s/8),a=n[r],o=7-(s&7);a&=~(1<<o),a|=(i&1<<e-s-1)>>e-s-1<<o,n[r]=a}},To=class{},Cd=class extends To{constructor(){super(...arguments),this.buffer=null}},Rd=class extends To{constructor(n){if(super(),this.options=n,typeof n!="object")throw new TypeError("StreamTarget requires an options object to be passed to its constructor.");if(n.onData){if(typeof n.onData!="function")throw new TypeError("options.onData, when provided, must be a function.");if(n.onData.length<2)throw new TypeError("options.onData, when provided, must be a function that takes in at least two arguments (data and position). Ignoring the position argument, which specifies the byte offset at which the data is to be written, can lead to broken outputs.")}if(n.onHeader&&typeof n.onHeader!="function")throw new TypeError("options.onHeader, when provided, must be a function.");if(n.onCluster&&typeof n.onCluster!="function")throw new TypeError("options.onCluster, when provided, must be a function.");if(n.chunked!==void 0&&typeof n.chunked!="boolean")throw new TypeError("options.chunked, when provided, must be a boolean.");if(n.chunkSize!==void 0&&(!Number.isInteger(n.chunkSize)||n.chunkSize<1024))throw new TypeError("options.chunkSize, when provided, must be an integer and not smaller than 1024.")}},Cm=class extends To{constructor(n,t){if(super(),this.stream=n,this.options=t,!(n instanceof FileSystemWritableFileStream))throw new TypeError("FileSystemWritableFileStreamTarget requires a FileSystemWritableFileStream instance.");if(t!==void 0&&typeof t!="object")throw new TypeError("FileSystemWritableFileStreamTarget's options, when provided, must be an object.");if(t&&t.chunkSize!==void 0&&(!Number.isInteger(t.chunkSize)||t.chunkSize<=0))throw new TypeError("options.chunkSize, when provided, must be a positive integer")}},vi,ne,Ll,Pd,Dl,Ld,Il,Dd,Wa,Ul,Nl,Id,Ud=class{constructor(){st(this,Ll),st(this,Dl),st(this,Il),st(this,Wa),st(this,Nl),this.pos=0,st(this,vi,new Uint8Array(8)),st(this,ne,new DataView(E(this,vi).buffer)),this.offsets=new WeakMap,this.dataOffsets=new WeakMap}seek(n){this.pos=n}writeEBMLVarInt(n,t=Tm(n)){let e=0;switch(t){case 1:E(this,ne).setUint8(e++,128|n);break;case 2:E(this,ne).setUint8(e++,64|n>>8),E(this,ne).setUint8(e++,n);break;case 3:E(this,ne).setUint8(e++,32|n>>16),E(this,ne).setUint8(e++,n>>8),E(this,ne).setUint8(e++,n);break;case 4:E(this,ne).setUint8(e++,16|n>>24),E(this,ne).setUint8(e++,n>>16),E(this,ne).setUint8(e++,n>>8),E(this,ne).setUint8(e++,n);break;case 5:E(this,ne).setUint8(e++,8|n/2**32&7),E(this,ne).setUint8(e++,n>>24),E(this,ne).setUint8(e++,n>>16),E(this,ne).setUint8(e++,n>>8),E(this,ne).setUint8(e++,n);break;case 6:E(this,ne).setUint8(e++,4|n/2**40&3),E(this,ne).setUint8(e++,n/2**32|0),E(this,ne).setUint8(e++,n>>24),E(this,ne).setUint8(e++,n>>16),E(this,ne).setUint8(e++,n>>8),E(this,ne).setUint8(e++,n);break;default:throw new Error("Bad EBML VINT size "+t)}this.write(E(this,vi).subarray(0,e))}writeEBML(n){if(n!==null)if(n instanceof Uint8Array)this.write(n);else if(Array.isArray(n))for(let t of n)this.writeEBML(t);else if(this.offsets.set(n,this.pos),_t(this,Wa,Ul).call(this,n.id),Array.isArray(n.data)){let t=this.pos,e=n.size===-1?1:n.size??4;n.size===-1?_t(this,Ll,Pd).call(this,255):this.seek(this.pos+e);let i=this.pos;if(this.dataOffsets.set(n,i),this.writeEBML(n.data),n.size!==-1){let s=this.pos-i,r=this.pos;this.seek(t),this.writeEBMLVarInt(s,e),this.seek(r)}}else if(typeof n.data=="number"){let t=n.size??Ad(n.data);this.writeEBMLVarInt(t),_t(this,Wa,Ul).call(this,n.data,t)}else typeof n.data=="string"?(this.writeEBMLVarInt(n.data.length),_t(this,Nl,Id).call(this,n.data)):n.data instanceof Uint8Array?(this.writeEBMLVarInt(n.data.byteLength,n.size),this.write(n.data)):n.data instanceof Td?(this.writeEBMLVarInt(4),_t(this,Dl,Ld).call(this,n.data.value)):n.data instanceof Yc&&(this.writeEBMLVarInt(8),_t(this,Il,Dd).call(this,n.data.value))}};vi=new WeakMap;ne=new WeakMap;Ll=new WeakSet;Pd=function(n){E(this,ne).setUint8(0,n),this.write(E(this,vi).subarray(0,1))};Dl=new WeakSet;Ld=function(n){E(this,ne).setFloat32(0,n,!1),this.write(E(this,vi).subarray(0,4))};Il=new WeakSet;Dd=function(n){E(this,ne).setFloat64(0,n,!1),this.write(E(this,vi))};Wa=new WeakSet;Ul=function(n,t=Ad(n)){let e=0;switch(t){case 6:E(this,ne).setUint8(e++,n/2**40|0);case 5:E(this,ne).setUint8(e++,n/2**32|0);case 4:E(this,ne).setUint8(e++,n>>24);case 3:E(this,ne).setUint8(e++,n>>16);case 2:E(this,ne).setUint8(e++,n>>8);case 1:E(this,ne).setUint8(e++,n);break;default:throw new Error("Bad UINT size "+t)}this.write(E(this,vi).subarray(0,e))};Nl=new WeakSet;Id=function(n){this.write(new Uint8Array(n.split("").map(t=>t.charCodeAt(0))))};var Xa,ji,Yr,$a,Fl,Rm=class extends Ud{constructor(n){super(),st(this,$a),st(this,Xa,void 0),st(this,ji,new ArrayBuffer(2**16)),st(this,Yr,new Uint8Array(E(this,ji))),Ft(this,Xa,n)}write(n){_t(this,$a,Fl).call(this,this.pos+n.byteLength),E(this,Yr).set(n,this.pos),this.pos+=n.byteLength}finalize(){_t(this,$a,Fl).call(this,this.pos),E(this,Xa).buffer=E(this,ji).slice(0,this.pos)}};Xa=new WeakMap;ji=new WeakMap;Yr=new WeakMap;$a=new WeakSet;Fl=function(n){let t=E(this,ji).byteLength;for(;t<n;)t*=2;if(t===E(this,ji).byteLength)return;let e=new ArrayBuffer(t),i=new Uint8Array(e);i.set(E(this,Yr),0),Ft(this,ji,e),Ft(this,Yr,i)};var Rs,wn,Tn,zi,ia=class extends Ud{constructor(n){super(),this.target=n,st(this,Rs,!1),st(this,wn,void 0),st(this,Tn,void 0),st(this,zi,void 0)}write(n){if(!E(this,Rs))return;let t=this.pos;if(t<E(this,Tn)){if(t+n.byteLength<=E(this,Tn))return;n=n.subarray(E(this,Tn)-t),t=0}let e=t+n.byteLength-E(this,Tn),i=E(this,wn).byteLength;for(;i<e;)i*=2;if(i!==E(this,wn).byteLength){let s=new Uint8Array(i);s.set(E(this,wn),0),Ft(this,wn,s)}E(this,wn).set(n,t-E(this,Tn)),Ft(this,zi,Math.max(E(this,zi),t+n.byteLength))}startTrackingWrites(){Ft(this,Rs,!0),Ft(this,wn,new Uint8Array(2**10)),Ft(this,Tn,this.pos),Ft(this,zi,this.pos)}getTrackedWrites(){if(!E(this,Rs))throw new Error("Can't get tracked writes since nothing was tracked.");let t={data:E(this,wn).subarray(0,E(this,zi)-E(this,Tn)),start:E(this,Tn),end:E(this,zi)};return Ft(this,wn,void 0),Ft(this,Rs,!1),t}};Rs=new WeakMap;wn=new WeakMap;Tn=new WeakMap;zi=new WeakMap;var Pm=2**24,Lm=2,ki,ks,zr,wr,Qn,en,ho,Ol,jc,Nd,Zc,Fd,kr,uo,Kc=class extends ia{constructor(n,t){super(n),st(this,ho),st(this,jc),st(this,Zc),st(this,kr),st(this,ki,[]),st(this,ks,0),st(this,zr,void 0),st(this,wr,void 0),st(this,Qn,void 0),st(this,en,[]),Ft(this,zr,t),Ft(this,wr,n.options?.chunked??!1),Ft(this,Qn,n.options?.chunkSize??Pm)}write(n){super.write(n),E(this,ki).push({data:n.slice(),start:this.pos}),this.pos+=n.byteLength}flush(){if(E(this,ki).length===0)return;let n=[],t=[...E(this,ki)].sort((e,i)=>e.start-i.start);n.push({start:t[0].start,size:t[0].data.byteLength});for(let e=1;e<t.length;e++){let i=n[n.length-1],s=t[e];s.start<=i.start+i.size?i.size=Math.max(i.size,s.start+s.data.byteLength-i.start):n.push({start:s.start,size:s.data.byteLength})}for(let e of n){e.data=new Uint8Array(e.size);for(let i of E(this,ki))e.start<=i.start&&i.start<e.start+e.size&&e.data.set(i.data,i.start-e.start);if(E(this,wr))_t(this,ho,Ol).call(this,e.data,e.start),_t(this,kr,uo).call(this);else{if(E(this,zr)&&e.start<E(this,ks))throw new Error("Internal error: Monotonicity violation.");this.target.options.onData?.(e.data,e.start),Ft(this,ks,e.start+e.data.byteLength)}}E(this,ki).length=0}finalize(){E(this,wr)&&_t(this,kr,uo).call(this,!0)}};ki=new WeakMap;ks=new WeakMap;zr=new WeakMap;wr=new WeakMap;Qn=new WeakMap;en=new WeakMap;ho=new WeakSet;Ol=function(n,t){let e=E(this,en).findIndex(o=>o.start<=t&&t<o.start+E(this,Qn));e===-1&&(e=_t(this,Zc,Fd).call(this,t));let i=E(this,en)[e],s=t-i.start,r=n.subarray(0,Math.min(E(this,Qn)-s,n.byteLength));i.data.set(r,s);let a={start:s,end:s+r.byteLength};if(_t(this,jc,Nd).call(this,i,a),i.written[0].start===0&&i.written[0].end===E(this,Qn)&&(i.shouldFlush=!0),E(this,en).length>Lm){for(let o=0;o<E(this,en).length-1;o++)E(this,en)[o].shouldFlush=!0;_t(this,kr,uo).call(this)}r.byteLength<n.byteLength&&_t(this,ho,Ol).call(this,n.subarray(r.byteLength),t+r.byteLength)};jc=new WeakSet;Nd=function(n,t){let e=0,i=n.written.length-1,s=-1;for(;e<=i;){let r=Math.floor(e+(i-e+1)/2);n.written[r].start<=t.start?(e=r+1,s=r):i=r-1}for(n.written.splice(s+1,0,t),(s===-1||n.written[s].end<t.start)&&s++;s<n.written.length-1&&n.written[s].end>=n.written[s+1].start;)n.written[s].end=Math.max(n.written[s].end,n.written[s+1].end),n.written.splice(s+1,1)};Zc=new WeakSet;Fd=function(n){let e={start:Math.floor(n/E(this,Qn))*E(this,Qn),data:new Uint8Array(E(this,Qn)),written:[],shouldFlush:!1};return E(this,en).push(e),E(this,en).sort((i,s)=>i.start-s.start),E(this,en).indexOf(e)};kr=new WeakSet;uo=function(n=!1){for(let t=0;t<E(this,en).length;t++){let e=E(this,en)[t];if(!(!e.shouldFlush&&!n)){for(let i of e.written){if(E(this,zr)&&e.start+i.start<E(this,ks))throw new Error("Internal error: Monotonicity violation.");this.target.options.onData?.(e.data.subarray(i.start,i.end),e.start+i.start),Ft(this,ks,e.start+i.end)}E(this,en).splice(t--,1)}}};var Dm=class extends Kc{constructor(n,t){super(new Rd({onData:(e,i)=>n.stream.write({type:"write",data:e,position:i}),chunked:!0,chunkSize:n.options?.chunkSize}),t)}},er=1,jr=2,fo=3,Im=1,Um=2,Nm=17,Fm=2**15,Br=2**13,Hh="https://github.com/Vanilagy/webm-muxer",Od=6,zd=5,Om=["strict","offset","permissive"],Rt,vt,Zr,Kr,Yn,nr,Is,Zi,ir,xi,Bs,Hs,In,sa,Vs,di,fi,Hi,Hr,Vr,Gs,Ws,po,Jr,Gr,zl,kd,kl,Bd,Jc,Hd,Qc,Vd,th,Gd,eh,Wd,nh,Xd,Ao,ih,Co,sh,rh,$d,Vi,Us,Gi,Ns,Bl,qd,Hl,Yd,Tr,qa,Ar,Ya,ah,jd,An,qn,Xs,Qr,Wr,mo,oh,Zd,go,lh,Cr,ja,zm=class{constructor(n){st(this,zl),st(this,kl),st(this,Jc),st(this,Qc),st(this,th),st(this,eh),st(this,nh),st(this,Ao),st(this,Co),st(this,rh),st(this,Vi),st(this,Gi),st(this,Bl),st(this,Hl),st(this,Tr),st(this,Ar),st(this,ah),st(this,An),st(this,Xs),st(this,Wr),st(this,oh),st(this,go),st(this,Cr),st(this,Rt,void 0),st(this,vt,void 0),st(this,Zr,void 0),st(this,Kr,void 0),st(this,Yn,void 0),st(this,nr,void 0),st(this,Is,void 0),st(this,Zi,void 0),st(this,ir,void 0),st(this,xi,void 0),st(this,Bs,void 0),st(this,Hs,void 0),st(this,In,void 0),st(this,sa,void 0),st(this,Vs,0),st(this,di,[]),st(this,fi,[]),st(this,Hi,[]),st(this,Hr,void 0),st(this,Vr,void 0),st(this,Gs,-1),st(this,Ws,-1),st(this,po,-1),st(this,Jr,void 0),st(this,Gr,!1),_t(this,zl,kd).call(this,n),Ft(this,Rt,{type:"webm",firstTimestampBehavior:"strict",...n}),this.target=n.target;let t=!!E(this,Rt).streaming;if(n.target instanceof Cd)Ft(this,vt,new Rm(n.target));else if(n.target instanceof Rd)Ft(this,vt,new Kc(n.target,t));else if(n.target instanceof Cm)Ft(this,vt,new Dm(n.target,t));else throw new Error(`Invalid target: ${n.target}`);_t(this,kl,Bd).call(this)}addVideoChunk(n,t,e){if(!(n instanceof EncodedVideoChunk))throw new TypeError("addVideoChunk's first argument (chunk) must be of type EncodedVideoChunk.");if(t&&typeof t!="object")throw new TypeError("addVideoChunk's second argument (meta), when provided, must be an object.");if(e!==void 0&&(!Number.isFinite(e)||e<0))throw new TypeError("addVideoChunk's third argument (timestamp), when provided, must be a non-negative real number.");let i=new Uint8Array(n.byteLength);n.copyTo(i),this.addVideoChunkRaw(i,n.type,e??n.timestamp,t)}addVideoChunkRaw(n,t,e,i){if(!(n instanceof Uint8Array))throw new TypeError("addVideoChunkRaw's first argument (data) must be an instance of Uint8Array.");if(t!=="key"&&t!=="delta")throw new TypeError("addVideoChunkRaw's second argument (type) must be either 'key' or 'delta'.");if(!Number.isFinite(e)||e<0)throw new TypeError("addVideoChunkRaw's third argument (timestamp) must be a non-negative real number.");if(i&&typeof i!="object")throw new TypeError("addVideoChunkRaw's fourth argument (meta), when provided, must be an object.");if(_t(this,Cr,ja).call(this),!E(this,Rt).video)throw new Error("No video track declared.");E(this,Hr)===void 0&&Ft(this,Hr,e),i&&_t(this,Bl,qd).call(this,i);let s=_t(this,Ar,Ya).call(this,n,t,e,er);for(E(this,Rt).video.codec==="V_VP9"&&_t(this,Hl,Yd).call(this,s),Ft(this,Gs,s.timestamp);E(this,fi).length>0&&E(this,fi)[0].timestamp<=s.timestamp;){let r=E(this,fi).shift();_t(this,An,qn).call(this,r,!1)}!E(this,Rt).audio||s.timestamp<=E(this,Ws)?_t(this,An,qn).call(this,s,!0):E(this,di).push(s),_t(this,Tr,qa).call(this),_t(this,Vi,Us).call(this)}addAudioChunk(n,t,e){if(!(n instanceof EncodedAudioChunk))throw new TypeError("addAudioChunk's first argument (chunk) must be of type EncodedAudioChunk.");if(t&&typeof t!="object")throw new TypeError("addAudioChunk's second argument (meta), when provided, must be an object.");if(e!==void 0&&(!Number.isFinite(e)||e<0))throw new TypeError("addAudioChunk's third argument (timestamp), when provided, must be a non-negative real number.");let i=new Uint8Array(n.byteLength);n.copyTo(i),this.addAudioChunkRaw(i,n.type,e??n.timestamp,t)}addAudioChunkRaw(n,t,e,i){if(!(n instanceof Uint8Array))throw new TypeError("addAudioChunkRaw's first argument (data) must be an instance of Uint8Array.");if(t!=="key"&&t!=="delta")throw new TypeError("addAudioChunkRaw's second argument (type) must be either 'key' or 'delta'.");if(!Number.isFinite(e)||e<0)throw new TypeError("addAudioChunkRaw's third argument (timestamp) must be a non-negative real number.");if(i&&typeof i!="object")throw new TypeError("addAudioChunkRaw's fourth argument (meta), when provided, must be an object.");if(_t(this,Cr,ja).call(this),!E(this,Rt).audio)throw new Error("No audio track declared.");E(this,Vr)===void 0&&Ft(this,Vr,e),i?.decoderConfig&&(E(this,Rt).streaming?Ft(this,xi,_t(this,Xs,Qr).call(this,i.decoderConfig.description)):_t(this,Wr,mo).call(this,E(this,xi),i.decoderConfig.description));let s=_t(this,Ar,Ya).call(this,n,t,e,jr);for(Ft(this,Ws,s.timestamp);E(this,di).length>0&&E(this,di)[0].timestamp<=s.timestamp;){let r=E(this,di).shift();_t(this,An,qn).call(this,r,!0)}!E(this,Rt).video||s.timestamp<=E(this,Gs)?_t(this,An,qn).call(this,s,!E(this,Rt).video):E(this,fi).push(s),_t(this,Tr,qa).call(this),_t(this,Vi,Us).call(this)}addSubtitleChunk(n,t,e){if(typeof n!="object"||!n)throw new TypeError("addSubtitleChunk's first argument (chunk) must be an object.");if(!(n.body instanceof Uint8Array))throw new TypeError("body must be an instance of Uint8Array.");if(!Number.isFinite(n.timestamp)||n.timestamp<0)throw new TypeError("timestamp must be a non-negative real number.");if(!Number.isFinite(n.duration)||n.duration<0)throw new TypeError("duration must be a non-negative real number.");if(n.additions&&!(n.additions instanceof Uint8Array))throw new TypeError("additions, when present, must be an instance of Uint8Array.");if(typeof t!="object")throw new TypeError("addSubtitleChunk's second argument (meta) must be an object.");if(_t(this,Cr,ja).call(this),!E(this,Rt).subtitles)throw new Error("No subtitle track declared.");t?.decoderConfig&&(E(this,Rt).streaming?Ft(this,Bs,_t(this,Xs,Qr).call(this,t.decoderConfig.description)):_t(this,Wr,mo).call(this,E(this,Bs),t.decoderConfig.description));let i=_t(this,Ar,Ya).call(this,n.body,"key",e??n.timestamp,fo,n.duration,n.additions);Ft(this,po,i.timestamp),E(this,Hi).push(i),_t(this,Tr,qa).call(this),_t(this,Vi,Us).call(this)}finalize(){if(E(this,Gr))throw new Error("Cannot finalize a muxer more than once.");for(;E(this,di).length>0;)_t(this,An,qn).call(this,E(this,di).shift(),!0);for(;E(this,fi).length>0;)_t(this,An,qn).call(this,E(this,fi).shift(),!0);for(;E(this,Hi).length>0&&E(this,Hi)[0].timestamp<=E(this,Vs);)_t(this,An,qn).call(this,E(this,Hi).shift(),!1);if(E(this,In)&&_t(this,go,lh).call(this),E(this,vt).writeEBML(E(this,Hs)),!E(this,Rt).streaming){let n=E(this,vt).pos,t=E(this,vt).pos-E(this,Gi,Ns);E(this,vt).seek(E(this,vt).offsets.get(E(this,Zr))+4),E(this,vt).writeEBMLVarInt(t,Od),E(this,Is).data=new Yc(E(this,Vs)),E(this,vt).seek(E(this,vt).offsets.get(E(this,Is))),E(this,vt).writeEBML(E(this,Is)),E(this,Yn).data[0].data[1].data=E(this,vt).offsets.get(E(this,Hs))-E(this,Gi,Ns),E(this,Yn).data[1].data[1].data=E(this,vt).offsets.get(E(this,Kr))-E(this,Gi,Ns),E(this,Yn).data[2].data[1].data=E(this,vt).offsets.get(E(this,nr))-E(this,Gi,Ns),E(this,vt).seek(E(this,vt).offsets.get(E(this,Yn))),E(this,vt).writeEBML(E(this,Yn)),E(this,vt).seek(n)}_t(this,Vi,Us).call(this),E(this,vt).finalize(),Ft(this,Gr,!0)}};Rt=new WeakMap;vt=new WeakMap;Zr=new WeakMap;Kr=new WeakMap;Yn=new WeakMap;nr=new WeakMap;Is=new WeakMap;Zi=new WeakMap;ir=new WeakMap;xi=new WeakMap;Bs=new WeakMap;Hs=new WeakMap;In=new WeakMap;sa=new WeakMap;Vs=new WeakMap;di=new WeakMap;fi=new WeakMap;Hi=new WeakMap;Hr=new WeakMap;Vr=new WeakMap;Gs=new WeakMap;Ws=new WeakMap;po=new WeakMap;Jr=new WeakMap;Gr=new WeakMap;zl=new WeakSet;kd=function(n){if(typeof n!="object")throw new TypeError("The muxer requires an options object to be passed to its constructor.");if(!(n.target instanceof To))throw new TypeError("The target must be provided and an instance of Target.");if(n.video){if(typeof n.video.codec!="string")throw new TypeError(`Invalid video codec: ${n.video.codec}. Must be a string.`);if(!Number.isInteger(n.video.width)||n.video.width<=0)throw new TypeError(`Invalid video width: ${n.video.width}. Must be a positive integer.`);if(!Number.isInteger(n.video.height)||n.video.height<=0)throw new TypeError(`Invalid video height: ${n.video.height}. Must be a positive integer.`);if(n.video.frameRate!==void 0&&(!Number.isFinite(n.video.frameRate)||n.video.frameRate<=0))throw new TypeError(`Invalid video frame rate: ${n.video.frameRate}. Must be a positive number.`);if(n.video.alpha!==void 0&&typeof n.video.alpha!="boolean")throw new TypeError(`Invalid video alpha: ${n.video.alpha}. Must be a boolean.`)}if(n.audio){if(typeof n.audio.codec!="string")throw new TypeError(`Invalid audio codec: ${n.audio.codec}. Must be a string.`);if(!Number.isInteger(n.audio.numberOfChannels)||n.audio.numberOfChannels<=0)throw new TypeError(`Invalid number of audio channels: ${n.audio.numberOfChannels}. Must be a positive integer.`);if(!Number.isInteger(n.audio.sampleRate)||n.audio.sampleRate<=0)throw new TypeError(`Invalid audio sample rate: ${n.audio.sampleRate}. Must be a positive integer.`);if(n.audio.bitDepth!==void 0&&(!Number.isInteger(n.audio.bitDepth)||n.audio.bitDepth<=0))throw new TypeError(`Invalid audio bit depth: ${n.audio.bitDepth}. Must be a positive integer.`)}if(n.subtitles&&typeof n.subtitles.codec!="string")throw new TypeError(`Invalid subtitles codec: ${n.subtitles.codec}. Must be a string.`);if(n.type!==void 0&&!["webm","matroska"].includes(n.type))throw new TypeError(`Invalid type: ${n.type}. Must be 'webm' or 'matroska'.`);if(n.firstTimestampBehavior&&!Om.includes(n.firstTimestampBehavior))throw new TypeError(`Invalid first timestamp behavior: ${n.firstTimestampBehavior}`);if(n.streaming!==void 0&&typeof n.streaming!="boolean")throw new TypeError(`Invalid streaming option: ${n.streaming}. Must be a boolean.`)};kl=new WeakSet;Bd=function(){E(this,vt)instanceof ia&&E(this,vt).target.options.onHeader&&E(this,vt).startTrackingWrites(),_t(this,Jc,Hd).call(this),E(this,Rt).streaming||_t(this,eh,Wd).call(this),_t(this,nh,Xd).call(this),_t(this,Qc,Vd).call(this),_t(this,th,Gd).call(this),E(this,Rt).streaming||(_t(this,Ao,ih).call(this),_t(this,Co,sh).call(this)),_t(this,rh,$d).call(this),_t(this,Vi,Us).call(this)};Jc=new WeakSet;Hd=function(){let n={id:440786851,data:[{id:17030,data:1},{id:17143,data:1},{id:17138,data:4},{id:17139,data:8},{id:17026,data:E(this,Rt).type??"webm"},{id:17031,data:2},{id:17029,data:2}]};E(this,vt).writeEBML(n)};Qc=new WeakSet;Vd=function(){Ft(this,ir,{id:236,size:4,data:new Uint8Array(Br)}),Ft(this,xi,{id:236,size:4,data:new Uint8Array(Br)}),Ft(this,Bs,{id:236,size:4,data:new Uint8Array(Br)})};th=new WeakSet;Gd=function(){Ft(this,Zi,{id:21936,data:[{id:21937,data:2},{id:21946,data:2},{id:21947,data:2},{id:21945,data:0}]})};eh=new WeakSet;Wd=function(){const n=new Uint8Array([28,83,187,107]),t=new Uint8Array([21,73,169,102]),e=new Uint8Array([22,84,174,107]);Ft(this,Yn,{id:290298740,data:[{id:19899,data:[{id:21419,data:n},{id:21420,size:5,data:0}]},{id:19899,data:[{id:21419,data:t},{id:21420,size:5,data:0}]},{id:19899,data:[{id:21419,data:e},{id:21420,size:5,data:0}]}]})};nh=new WeakSet;Xd=function(){let n={id:17545,data:new Yc(0)};Ft(this,Is,n);let t={id:357149030,data:[{id:2807729,data:1e6},{id:19840,data:Hh},{id:22337,data:Hh},E(this,Rt).streaming?null:n]};Ft(this,Kr,t)};Ao=new WeakSet;ih=function(){let n={id:374648427,data:[]};Ft(this,nr,n),E(this,Rt).video&&n.data.push({id:174,data:[{id:215,data:er},{id:29637,data:er},{id:131,data:Im},{id:134,data:E(this,Rt).video.codec},E(this,ir),E(this,Rt).video.frameRate?{id:2352003,data:1e9/E(this,Rt).video.frameRate}:null,{id:224,data:[{id:176,data:E(this,Rt).video.width},{id:186,data:E(this,Rt).video.height},E(this,Rt).video.alpha?{id:21440,data:1}:null,E(this,Zi)]}]}),E(this,Rt).audio&&(Ft(this,xi,E(this,Rt).streaming?E(this,xi)||null:{id:236,size:4,data:new Uint8Array(Br)}),n.data.push({id:174,data:[{id:215,data:jr},{id:29637,data:jr},{id:131,data:Um},{id:134,data:E(this,Rt).audio.codec},E(this,xi),{id:225,data:[{id:181,data:new Td(E(this,Rt).audio.sampleRate)},{id:159,data:E(this,Rt).audio.numberOfChannels},E(this,Rt).audio.bitDepth?{id:25188,data:E(this,Rt).audio.bitDepth}:null]}]})),E(this,Rt).subtitles&&n.data.push({id:174,data:[{id:215,data:fo},{id:29637,data:fo},{id:131,data:Nm},{id:134,data:E(this,Rt).subtitles.codec},E(this,Bs)]})};Co=new WeakSet;sh=function(){let n={id:408125543,size:E(this,Rt).streaming?-1:Od,data:[E(this,Rt).streaming?null:E(this,Yn),E(this,Kr),E(this,nr)]};if(Ft(this,Zr,n),E(this,vt).writeEBML(n),E(this,vt)instanceof ia&&E(this,vt).target.options.onHeader){let{data:t,start:e}=E(this,vt).getTrackedWrites();E(this,vt).target.options.onHeader(t,e)}};rh=new WeakSet;$d=function(){Ft(this,Hs,{id:475249515,data:[]})};Vi=new WeakSet;Us=function(){E(this,vt)instanceof Kc&&E(this,vt).flush()};Gi=new WeakSet;Ns=function(){return E(this,vt).dataOffsets.get(E(this,Zr))};Bl=new WeakSet;qd=function(n){if(n.decoderConfig){if(n.decoderConfig.colorSpace){let t=n.decoderConfig.colorSpace;if(Ft(this,Jr,t),E(this,Zi).data=[{id:21937,data:{rgb:1,bt709:1,bt470bg:5,smpte170m:6}[t.matrix]},{id:21946,data:{bt709:1,smpte170m:6,"iec61966-2-1":13}[t.transfer]},{id:21947,data:{bt709:1,bt470bg:5,smpte170m:6}[t.primaries]},{id:21945,data:[1,2][Number(t.fullRange)]}],!E(this,Rt).streaming){let e=E(this,vt).pos;E(this,vt).seek(E(this,vt).offsets.get(E(this,Zi))),E(this,vt).writeEBML(E(this,Zi)),E(this,vt).seek(e)}}n.decoderConfig.description&&(E(this,Rt).streaming?Ft(this,ir,_t(this,Xs,Qr).call(this,n.decoderConfig.description)):_t(this,Wr,mo).call(this,E(this,ir),n.decoderConfig.description))}};Hl=new WeakSet;Yd=function(n){if(n.type!=="key"||!E(this,Jr))return;let t=0;if(os(n.data,0,2)!==2)return;t+=2;let e=(os(n.data,t+1,t+2)<<1)+os(n.data,t+0,t+1);t+=2,e===3&&t++;let i=os(n.data,t+0,t+1);if(t++,i)return;let s=os(n.data,t+0,t+1);if(t++,s!==0)return;t+=2;let r=os(n.data,t+0,t+24);if(t+=24,r!==4817730)return;e>=2&&t++;let a={rgb:7,bt709:2,bt470bg:1,smpte170m:3}[E(this,Jr).matrix];Am(n.data,t+0,t+3,a)};Tr=new WeakSet;qa=function(){let n=Math.min(E(this,Rt).video?E(this,Gs):1/0,E(this,Rt).audio?E(this,Ws):1/0),t=E(this,Hi);for(;t.length>0&&t[0].timestamp<=n;)_t(this,An,qn).call(this,t.shift(),!E(this,Rt).video&&!E(this,Rt).audio)};Ar=new WeakSet;Ya=function(n,t,e,i,s,r){let a=_t(this,ah,jd).call(this,e,i);return{data:n,additions:r,type:t,timestamp:a,duration:s,trackNumber:i}};ah=new WeakSet;jd=function(n,t){let e=t===er?E(this,Gs):t===jr?E(this,Ws):E(this,po);if(t!==fo){let i=t===er?E(this,Hr):E(this,Vr);if(E(this,Rt).firstTimestampBehavior==="strict"&&e===-1&&n!==0)throw new Error(`The first chunk for your media track must have a timestamp of 0 (received ${n}). Non-zero first timestamps are often caused by directly piping frames or audio data from a MediaStreamTrack into the encoder. Their timestamps are typically relative to the age of the document, which is probably what you want.

If you want to offset all timestamps of a track such that the first one is zero, set firstTimestampBehavior: 'offset' in the options.
If you want to allow non-zero first timestamps, set firstTimestampBehavior: 'permissive'.
`);E(this,Rt).firstTimestampBehavior==="offset"&&(n-=i)}if(n<e)throw new Error(`Timestamps must be monotonically increasing (went from ${e} to ${n}).`);if(n<0)throw new Error(`Timestamps must be non-negative (received ${n}).`);return n};An=new WeakSet;qn=function(n,t){E(this,Rt).streaming&&!E(this,nr)&&(_t(this,Ao,ih).call(this),_t(this,Co,sh).call(this));let e=Math.floor(n.timestamp/1e3),i=e-E(this,sa),s=t&&n.type==="key"&&i>=1e3,r=i>=Fm;if((!E(this,In)||s||r)&&(_t(this,oh,Zd).call(this,e),i=0),i<0)return;let a=new Uint8Array(4),o=new DataView(a.buffer);if(o.setUint8(0,128|n.trackNumber),o.setInt16(1,i,!1),n.duration===void 0&&!n.additions){o.setUint8(3,+(n.type==="key")<<7);let l={id:163,data:[a,n.data]};E(this,vt).writeEBML(l)}else{let l=Math.floor(n.duration/1e3),c={id:160,data:[{id:161,data:[a,n.data]},n.duration!==void 0?{id:155,data:l}:null,n.additions?{id:30113,data:n.additions}:null]};E(this,vt).writeEBML(c)}Ft(this,Vs,Math.max(E(this,Vs),e))};Xs=new WeakSet;Qr=function(n){return{id:25506,size:4,data:new Uint8Array(n)}};Wr=new WeakSet;mo=function(n,t){let e=E(this,vt).pos;E(this,vt).seek(E(this,vt).offsets.get(n));let i=6+t.byteLength,s=Br-i;if(s<0){let r=t.byteLength+s;t instanceof ArrayBuffer?t=t.slice(0,r):t=t.buffer.slice(0,r),s=0}n=[_t(this,Xs,Qr).call(this,t),{id:236,size:4,data:new Uint8Array(s)}],E(this,vt).writeEBML(n),E(this,vt).seek(e)};oh=new WeakSet;Zd=function(n){E(this,In)&&_t(this,go,lh).call(this),E(this,vt)instanceof ia&&E(this,vt).target.options.onCluster&&E(this,vt).startTrackingWrites(),Ft(this,In,{id:524531317,size:E(this,Rt).streaming?-1:zd,data:[{id:231,data:n}]}),E(this,vt).writeEBML(E(this,In)),Ft(this,sa,n);let t=E(this,vt).offsets.get(E(this,In))-E(this,Gi,Ns);E(this,Hs).data.push({id:187,data:[{id:179,data:n},E(this,Rt).video?{id:183,data:[{id:247,data:er},{id:241,data:t}]}:null,E(this,Rt).audio?{id:183,data:[{id:247,data:jr},{id:241,data:t}]}:null]})};go=new WeakSet;lh=function(){if(!E(this,Rt).streaming){let n=E(this,vt).pos-E(this,vt).dataOffsets.get(E(this,In)),t=E(this,vt).pos;E(this,vt).seek(E(this,vt).offsets.get(E(this,In))+4),E(this,vt).writeEBMLVarInt(n,zd),E(this,vt).seek(t)}if(E(this,vt)instanceof ia&&E(this,vt).target.options.onCluster){let{data:n,start:t}=E(this,vt).getTrackedWrites();E(this,vt).target.options.onCluster(n,t,E(this,sa))}};Cr=new WeakSet;ja=function(){if(E(this,Gr))throw new Error("Cannot add new video or audio chunks after the file has been finalized.")};new TextEncoder;const Kd=["avc1.42001f","avc1.42e01f","avc1.4d001f","avc1.4d002a","avc1.640028"],Jd=[{codec:"vp09.00.10.08",muxerCodec:"V_VP9"},{codec:"vp8",muxerCodec:"V_VP8"}],Qd=["no-preference","prefer-software"];async function tf(n,t,e){let i=null,s=0,r=null;try{if(r=new VideoEncoder({output:()=>{s+=1},error:o=>{i=o instanceof Error?o:new Error(String(o))}}),r.configure(n),await new Promise(o=>window.setTimeout(o,0)),i||r.state!=="configured")return!1;const a=new VideoFrame(t,{timestamp:0,duration:e});try{r.encode(a,{keyFrame:!0})}finally{a.close()}return await r.flush(),!i&&s>0}catch{return!1}finally{try{r&&r.state!=="closed"&&r.close()}catch{}}}function ef(n,t){const e=document.createElement("canvas");e.width=n,e.height=t;const i=e.getContext("2d");return i&&(i.fillStyle="#000",i.fillRect(0,0,n,t)),e}async function nf(n,t,e,i=!1){if(typeof VideoEncoder>"u"||typeof VideoFrame>"u")return null;const s=n>=1920?1e7:5e6,r=Math.round(1e6/Math.max(1,e));let a=null;try{for(const o of Qd)for(const l of Kd){const c={codec:l,width:n,height:t,bitrate:s,framerate:e,hardwareAcceleration:o,avc:{format:"avc"}};let h;try{h=await VideoEncoder.isConfigSupported(c)}catch{continue}if(!h.supported)continue;const d={...h.config??c,avc:{format:"avc"}};if(i&&(a||(a=ef(n,t)),!await tf(d,a,r)))continue;const f=o==="prefer-software"?", sw":"";return{config:d,label:`${d.codec}${f}`,container:"mp4",muxerCodec:"avc"}}return null}finally{a&&(a.width=0,a.height=0)}}async function sf(n,t,e,i=!1){if(typeof VideoEncoder>"u"||typeof VideoFrame>"u")return null;const s=n>=1920?1e7:5e6,r=Math.round(1e6/Math.max(1,e));let a=null;try{for(const o of Qd)for(const l of Jd){const c={codec:l.codec,width:n,height:t,bitrate:s,framerate:e,hardwareAcceleration:o};let h;try{h=await VideoEncoder.isConfigSupported(c)}catch{continue}if(!h.supported)continue;const d={...h.config??c};if(i&&(a||(a=ef(n,t)),!await tf(d,a,r)))continue;const f=o==="prefer-software"?", sw":"";return{config:d,label:`${d.codec}${f}`,container:"webm",muxerCodec:l.muxerCodec}}return null}finally{a&&(a.width=0,a.height=0)}}async function rf(n,t,e,i,s){const{width:r,height:a}=Js(n.resolution),o=Math.max(1,Math.min(60,Math.round(n.fps))),l=Math.max(1,Math.round(o*n.durationSec));let c=null;const h=new VideoEncoder({output:(u,T)=>i(u,T),error:u=>{c=u instanceof Error?u:new Error(String(u))}});if(h.configure(t.config),await new Promise(u=>window.setTimeout(u,0)),c)throw c;if(h.state!=="configured")throw new Error(`WebCodecs encoder (${t.label}) entered state "${h.state}" after configure(). Switch to another format or Lossless PNG Sequence (.zip).`);const d=document.createElement("canvas");d.width=r,d.height=a;const f=document.createElement("canvas"),m=document.createElement("canvas"),g=performance.now(),_=Math.round(1e6/o),p=Math.max(1,o*2);try{for(let u=0;u<l;u++){if(n.signal.aborted)return h.close(),null;if(c)throw c;const T=l>1?u/(l-1):0,w=await n.client.compileFrameAsync(n.scadSource,T,!0);if(n.signal.aborted)return h.close(),null;n.applyFrameResult(w);const S=w.state.scriptOverrides.h1Modified?w.state.scriptOverrides.h1:{n:[0,0,0,1],d:0},O=w.state.scriptOverrides.h2Modified?w.state.scriptOverrides.h2:{n:[1,0,0,0],d:0};for(cd({targetCanvas:d,scratchV1:f,scratchV2:m,view1:n.view1,view2:n.view2,v3:w.state.v3,h1:S,h2:O,t:T,layout:n.layout,showHud:n.showHud});h.encodeQueueSize>2;){if(n.signal.aborted)return h.close(),null;if(c)throw c;await new Promise(y=>window.setTimeout(y,8))}if(c)throw c;if(h.state!=="configured")throw new Error(`VideoEncoder (${t.label}) is no longer configured (state: "${h.state}"). Switch to another format or Lossless PNG Sequence (.zip).`);const A=new VideoFrame(d,{timestamp:Math.round(u*1e6/o),duration:_});try{h.encode(A,{keyFrame:u%p===0})}finally{A.close()}const R=performance.now()-g,N=u+1,M=R/N*(l-N);n.onProgress({frame:N,totalFrames:l,elapsedMs:R,etaMs:M,stage:`${e} (${t.label})`})}if(await h.flush(),c)throw c;return h.close(),s()}catch(u){try{h.state!=="closed"&&h.close()}catch{}throw u}}async function km(n){const{width:t,height:e}=Js(n.resolution),i=Math.max(1,Math.min(60,Math.round(n.fps))),s=await nf(t,e,i,!0);if(!s)throw new Error(`No working WebCodecs H.264 encoder found for ${t}×${e} @ ${i} fps (tried ${Kd.join(", ")} across default & software). Try WebM (VP9/VP8) or Lossless PNG Sequence (.zip).`);const r=new md,a=new wm({target:r,video:{codec:"avc",width:t,height:e},fastStart:"in-memory"});return rf(n,s,"Encoding MP4",(o,l)=>a.addVideoChunk(o,l),()=>(a.finalize(),new Blob([r.buffer],{type:"video/mp4"})))}async function Bm(n){const{width:t,height:e}=Js(n.resolution),i=Math.max(1,Math.min(60,Math.round(n.fps))),s=await sf(t,e,i,!0);if(!s)throw new Error(`No working WebCodecs VP9/VP8 encoder found for ${t}×${e} @ ${i} fps (tried ${Jd.map(o=>o.codec).join(", ")} across default & software). Please switch to Lossless PNG Sequence (.zip).`);const r=new Cd,a=new zm({target:r,video:{codec:s.muxerCodec,width:t,height:e,frameRate:i}});return rf(n,s,"Encoding WebM",(o,l)=>a.addVideoChunk(o,l),()=>(a.finalize(),new Blob([r.buffer],{type:"video/webm"})))}var hn=Uint8Array,af=Uint16Array,Hm=Int32Array,Vm=new hn([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Gm=new hn([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),of=function(n,t){for(var e=new af(31),i=0;i<31;++i)e[i]=t+=1<<n[i-1];for(var s=new Hm(e[30]),i=1;i<30;++i)for(var r=e[i];r<e[i+1];++r)s[r]=r-e[i]<<5|i;return{b:e,r:s}},lf=of(Vm,2),Wm=lf.b,Xm=lf.r;Wm[28]=258,Xm[258]=28;of(Gm,0);var $m=new af(32768);for(var _e=0;_e<32768;++_e){var ri=(_e&43690)>>1|(_e&21845)<<1;ri=(ri&52428)>>2|(ri&13107)<<2,ri=(ri&61680)>>4|(ri&3855)<<4,$m[_e]=((ri&65280)>>8|(ri&255)<<8)>>1}var Ro=new hn(288);for(var _e=0;_e<144;++_e)Ro[_e]=8;for(var _e=144;_e<256;++_e)Ro[_e]=9;for(var _e=256;_e<280;++_e)Ro[_e]=7;for(var _e=280;_e<288;++_e)Ro[_e]=8;var qm=new hn(32);for(var _e=0;_e<32;++_e)qm[_e]=5;var Ym=function(n,t,e){return(e==null||e>n.length)&&(e=n.length),new hn(n.subarray(t,e))},jm=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","invalid extra field","date not in range 1980-2099","filename too long","stream finishing","invalid zip data","comment too long"],Pn=function(n,t,e){var i=new Error(t||jm[n]);if(i.code=n,Error.captureStackTrace&&Error.captureStackTrace(i,Pn),!e)throw i;return i},Zm=new hn(0),Km=(function(){for(var n=new Int32Array(256),t=0;t<256;++t){for(var e=t,i=9;--i;)e=(e&1&&-306674912)^e>>>1;n[t]=e}return n})(),Jm=function(){var n=-1;return{p:function(t){for(var e=n,i=0;i<t.length;++i)e=Km[e&255^t[i]]^e>>>8;n=e},d:function(){return~n}}},cf=function(n,t){var e={};for(var i in n)e[i]=n[i];for(var i in t)e[i]=t[i];return e},Ee=function(n,t,e){for(;e;++t)n[t]=e,e>>>=8},Ln=function(n,t,e){for(;e;++t)e-=n[t]=e%256,e/=256},Vh=typeof TextEncoder<"u"&&new TextEncoder,Qm=typeof TextDecoder<"u"&&new TextDecoder,tg=0;try{Qm.decode(Zm,{stream:!0}),tg=1}catch{}function Gh(n,t){var e;if(Vh)return Vh.encode(n);for(var i=n.length,s=new hn(n.length+(n.length>>1)),r=0,a=function(c){s[r++]=c},e=0;e<i;++e){if(r+5>s.length){var o=new hn(r+8+(i-e<<1));o.set(s),s=o}var l=n.charCodeAt(e);l<128||t?a(l):l<2048?(a(192|l>>6),a(128|l&63)):l>55295&&l<57344?(l=65536+((l&1023)<<10)|n.charCodeAt(++e)&1023,a(240|l>>18),a(128|l>>12&63),a(128|l>>6&63),a(128|l&63)):(a(224|l>>12),a(128|l>>6&63),a(128|l&63))}return Ym(s,0,r)}var Vl=function(n){var t=0;if(n)for(var e in n){var i=n[e].length;t+=i+4}return t>65535&&Pn(9),t},hf=function(n,t,e){return Math.max(n,t,e)>4294967295?e<0?20:28:0},Wh=function(n,t,e,i,s,r,a,o){var l=i.length,c=o&&o.length,h=e.extra,d=e.size;h&&h[1]&&Pn(9),Ee(n,t,a>=0?33639248:67324752),t+=4,a>=0&&(n[t++]=20,n[t++]=e.os),n[t]=20,t+=2,n[t++]=e.flag<<1|(r<0&&8),n[t++]=s&&8,n[t++]=e.compression,n[t++]=e.compression>>8;var f=new Date(e.mtime==null?Date.now():e.mtime),m=f.getFullYear()-1980;if((m<0||m>119)&&Pn(10),Ee(n,t,m<<25|f.getMonth()+1<<21|f.getDate()<<16|f.getHours()<<11|f.getMinutes()<<5|f.getSeconds()>>1),t+=4,r>=0){var g=hf(d,r,a);if(g){var _=new hn(g-4);h=cf(h||{},{1:_}),Ln(_,0,d),Ln(_,8,r),a>=0&&(Ln(_,16,a),a=4294967295),d=r=4294967295}Ee(n,t,e.crc),Ee(n,t+4,r),Ee(n,t+8,d)}Ee(n,t+12,l),Ee(n,t+14,Vl(h)),t+=16,a>=0&&(Ee(n,t,c),Ee(n,t+6,e.attrs),Ee(n,t+10,a),t+=14),n.set(i,t),t+=l;for(var p in h){var u=h[p],T=u.length;Ee(n,t,+p),Ee(n,t+2,T),n.set(u,t+4),t+=4+T}return c&&(n.set(o,t),t+=c),t},eg=function(n,t){return n>65535||t>4294967295?98:22},ng=function(n,t,e,i,s,r){(i>65535||r>4294967295)&&(Ee(n,t,101075792),n[t+4]=44,n[t+12]=n[t+14]=45,Ln(n,t+24,i),Ln(n,t+32,i),Ln(n,t+40,s),Ln(n,t+48,r),Ee(n,t+56,117853008),Ln(n,t+64,t+e),n[t+72]=1,i=65535,s=r=4294967295,t+=76),Ee(n,t,101010256),Ee(n,t+8,i),Ee(n,t+10,i),Ee(n,t+12,s),Ee(n,t+16,r)},ig=(function(){function n(t){this.filename=t,this.c=Jm(),this.size=0,this.compression=0}return n.prototype.process=function(t,e){this.ondata(null,t,e)},n.prototype.push=function(t,e){this.ondata||Pn(5),this.c.p(t),this.size+=t.length,e&&(this.crc=this.c.d()),this.process(t,e||!1)},n})(),sg=(function(){function n(t){this.ondata=t,this.u=[],this.d=1}return n.prototype.add=function(t){var e=this;this.ondata||Pn(5);try{this.d&2&&Pn(4+(this.d&1)*8);var i=Gh(t.filename),s=i.length,r=t.comment,a=r&&Gh(r),o=a?a.length:0,l=s!=t.filename.length||a&&r.length!=o,c=s+Vl(t.extra)+30;s>65535&&Pn(11),o>65535&&Pn(15);var h=new hn(c);Wh(h,0,t,i,l,-1,-1);var d=[h],f=function(){for(var u=0,T=d;u<T.length;u++){var w=T[u];e.ondata(null,w,!1)}d=[]},m=this.d;this.d=0;var g=this.u.length,_=cf(t,{f:i,u:l,o:a,t:function(){t.terminate&&t.terminate()},r:function(){if(f(),m){var u=e.u[g+1];u?rg(u.r):e.d=1}m=1}}),p=0;t.ondata=function(u,T,w){if(u)e.ondata(u,T,w),e.terminate();else if(p+=T.length,d.push(T),w){var S=Math.max(p,t.size)>4294967295,O=new hn(S?24:16);Ee(O,0,134695760),Ee(O,4,t.crc),Ln(O,8,p),Ln(O,S?16:12,t.size),d.push(O),_.c=p,_.b=c+p+O.length,_.crc=t.crc,_.size=t.size,m&&_.r(),m=1}else m&&f()},this.u.push(_)}catch(u){this.ondata(u,null,null)}},n.prototype.end=function(){var t=this;if(this.d&2){this.ondata(Pn(4+(this.d&1)*8,0,1),null,null);return}this.d?this.e():this.u.push({r:function(){t.d&1&&(t.u.splice(-1,1),t.e())},t:function(){}}),this.d=3},n.prototype.e=function(){for(var t=0,e=0,i=0,s=0,r=0,a=this.u;r<a.length;r++){var o=a[r];i+=46+o.f.length+Vl(o.extra)+hf(o.size,o.c,s)+(o.o?o.o.length:0),s+=o.b}for(var l=new hn(i+eg(this.u.length,s)),c=0,h=this.u;c<h.length;c++){var o=h[c];t=Wh(l,t,o,o.f,o.u,o.c,e,o.o),e+=o.b}ng(l,t,s,this.u.length,i,e),this.ondata(null,l,!0),this.d=2},n.prototype.terminate=function(){for(var t=0,e=this.u;t<e.length;t++){var i=e[t];i.t()}this.d=2},n})(),rg=typeof queueMicrotask=="function"?queueMicrotask:typeof setTimeout=="function"?setTimeout:function(n){n()};function ag(n){return new Promise((t,e)=>{n.toBlob(async i=>{if(!i){e(new Error("Failed to encode canvas frame to PNG"));return}try{const s=await i.arrayBuffer();t(new Uint8Array(s))}catch(s){e(s)}},"image/png")})}async function og(n){const{width:t,height:e}=Js(n.resolution),i=Math.max(1,Math.min(60,Math.round(n.fps))),s=Math.max(1,Math.round(i*n.durationSec)),r=[];let a=null,o;const l=new Promise(g=>{o=g}),c=new sg((g,_,p)=>{if(g){a=g,o();return}_&&_.byteLength>0&&r.push(_),p&&o()}),h=document.createElement("canvas");h.width=t,h.height=e;const d=document.createElement("canvas"),f=document.createElement("canvas"),m=performance.now();for(let g=0;g<s;g++){if(n.signal.aborted)return c.terminate(),null;if(a)throw a;const _=s>1?g/(s-1):0,p=await n.client.compileFrameAsync(n.scadSource,_,!0);if(n.signal.aborted)return c.terminate(),null;n.applyFrameResult(p);const u=p.state.scriptOverrides.h1Modified?p.state.scriptOverrides.h1:{n:[0,0,0,1],d:0},T=p.state.scriptOverrides.h2Modified?p.state.scriptOverrides.h2:{n:[1,0,0,0],d:0};cd({targetCanvas:h,scratchV1:d,scratchV2:f,view1:n.view1,view2:n.view2,v3:p.state.v3,h1:u,h2:T,t:_,layout:n.layout,showHud:n.showHud});const w=await ag(h),S=new ig(`frame_${String(g).padStart(5,"0")}.png`);c.add(S),S.push(w,!0);const O=performance.now()-m,A=g+1,R=O/A*(s-A);n.onProgress({frame:A,totalFrames:s,elapsedMs:O,etaMs:R,stage:"Packing lossless PNG ZIP"})}if(c.end(),await l,a)throw a;return new Blob(r,{type:"application/zip"})}function Xh(n){const t=Math.max(0,Math.round(n/1e3)),e=Math.floor(t/60),i=t%60;return e>0?`${e}m ${String(i).padStart(2,"0")}s`:`${i}s`}class lg{backdrop;layoutSelect;resSelect;fpsSelect;durationInput;hudCheck;formatSelect;codecNote;progressBar;progressText;startBtn;cancelBtn;closeBtn;deps;abortController=null;exporting=!1;autoSelectFormat=!0;probeToken=0;constructor(t){this.deps=t,this.backdrop=document.createElement("div"),this.backdrop.className="modal-backdrop",this.backdrop.innerHTML=`
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="export-modal-title">
        <div class="modal-header">
          <strong id="export-modal-title">Deterministic Movie / PNG-ZIP Export</strong>
          <button id="exp-close" class="small-btn">✕</button>
        </div>
        <div class="modal-body">
          <label class="modal-field">
            <span>Composite Layout</span>
            <select id="exp-layout">
              <option value="all">All 3 Views + HUD (V1 | V2 / V3)</option>
              <option value="v1_v2">V1 + V2 Split (Side-by-Side 3D)</option>
              <option value="v1">V1 Only (Full Frame)</option>
            </select>
          </label>
          <div class="modal-row-2">
            <label class="modal-field">
              <span>Resolution</span>
              <select id="exp-res">
                <option value="720p">1280 × 720 (720p)</option>
                <option value="1080p">1920 × 1080 (1080p)</option>
              </select>
            </label>
            <label class="modal-field">
              <span>Frame Rate</span>
              <select id="exp-fps">
                <option value="24">24 fps</option>
                <option value="30" selected>30 fps</option>
                <option value="60">60 fps</option>
              </select>
            </label>
          </div>
          <div class="modal-row-2">
            <label class="modal-field">
              <span>Duration (seconds)</span>
              <input id="exp-duration" type="number" min="0.5" max="60" step="0.5" value="6" />
            </label>
            <label class="modal-field">
              <span>Output Format</span>
              <select id="exp-format">
                <option value="mp4">MP4 (WebCodecs H.264)</option>
                <option value="webm">WebM (WebCodecs VP9/VP8)</option>
                <option value="zip">Lossless PNG Sequence (.zip)</option>
              </select>
            </label>
          </div>
          <label class="modal-check">
            <input id="exp-hud" type="checkbox" checked />
            <span>Overlay parameter HUD ($t, H₁, H₂, V3, entryBranch → exitBranch)</span>
          </label>
          <div id="exp-codec-note" class="modal-note">Checking WebCodecs H.264 / VP9 / VP8 support…</div>
          <progress id="exp-progress" value="0" max="100"></progress>
          <div id="exp-progress-text" class="modal-note mono">Idle</div>
        </div>
        <div class="modal-footer">
          <button id="exp-cancel">Close</button>
          <button id="exp-start" class="primary">Start Export</button>
        </div>
      </div>
    `,document.body.appendChild(this.backdrop),this.layoutSelect=this.backdrop.querySelector("#exp-layout"),this.resSelect=this.backdrop.querySelector("#exp-res"),this.fpsSelect=this.backdrop.querySelector("#exp-fps"),this.durationInput=this.backdrop.querySelector("#exp-duration"),this.hudCheck=this.backdrop.querySelector("#exp-hud"),this.formatSelect=this.backdrop.querySelector("#exp-format"),this.codecNote=this.backdrop.querySelector("#exp-codec-note"),this.progressBar=this.backdrop.querySelector("#exp-progress"),this.progressText=this.backdrop.querySelector("#exp-progress-text"),this.startBtn=this.backdrop.querySelector("#exp-start"),this.cancelBtn=this.backdrop.querySelector("#exp-cancel"),this.closeBtn=this.backdrop.querySelector("#exp-close"),this.closeBtn.addEventListener("click",()=>this.close()),this.cancelBtn.addEventListener("click",()=>{this.exporting?this.abortController?.abort():this.close()}),this.startBtn.addEventListener("click",()=>void this.runExport()),this.formatSelect.addEventListener("change",()=>{this.autoSelectFormat=!1}),this.resSelect.addEventListener("change",()=>void this.refreshCodecNote(!1)),this.fpsSelect.addEventListener("change",()=>void this.refreshCodecNote(!1))}open(){const t=this.deps.getScriptMovieView();t==="v1"?this.layoutSelect.value="v1":t==="all"&&(this.layoutSelect.value="all"),this.progressBar.value=0,this.progressText.textContent="Ready",this.cancelBtn.textContent="Close",this.cancelBtn.disabled=!1,this.autoSelectFormat=!0,this.backdrop.classList.add("visible"),this.refreshCodecNote(!0)}close(){this.exporting||this.backdrop.classList.remove("visible")}async refreshCodecNote(t){const e=++this.probeToken,i=this.resSelect.value,s=Number(this.fpsSelect.value)||30,{width:r,height:a}=Js(i);this.codecNote.textContent=`Probing WebCodecs encoders (${r}×${a} @ ${s} fps)…`,this.codecNote.style.color="";const o=await nf(r,a,s,!0);if(e!==this.probeToken)return;const l=await sf(r,a,s,!0);e===this.probeToken&&(o?(this.codecNote.textContent=l?`Ready: MP4 (${o.label}) & WebM (${l.label}) passed pre-flight (${r}×${a} @ ${s} fps).`:`Ready: MP4 (${o.label}) passed pre-flight (${r}×${a} @ ${s} fps).`,this.codecNote.style.color="#86efac",(t||this.autoSelectFormat)&&(this.formatSelect.value="mp4")):l?(this.codecNote.textContent=`H.264 unavailable — WebM (${l.label}) passed pre-flight (${r}×${a} @ ${s} fps).`,this.codecNote.style.color="#86efac",(t||this.autoSelectFormat||this.formatSelect.value==="mp4")&&(this.formatSelect.value="webm")):(this.codecNote.textContent="No working WebCodecs H.264 or VP9/VP8 encoder — auto-selecting Lossless PNG ZIP.",this.codecNote.style.color="#fde68a",this.formatSelect.value="zip"))}async runExport(){if(this.exporting)return;if(!this.deps.client.isReady){this.progressText.textContent="ERROR: WASM engine is not ready yet.";return}const t=this.formatSelect.value,e=this.layoutSelect.value,i=this.resSelect.value,s=Math.max(1,Math.min(60,Number(this.fpsSelect.value)||30)),r=Math.max(.5,Math.min(60,Number(this.durationInput.value)||6)),a=this.hudCheck.checked;this.deps.onExportStart(),this.exporting=!0,this.abortController=new AbortController,this.startBtn.disabled=!0,this.closeBtn.disabled=!0,this.cancelBtn.textContent="Cancel",this.cancelBtn.disabled=!1,this.progressBar.value=0;try{const o={scadSource:this.deps.getScadSource(),fps:s,durationSec:r,resolution:i,layout:e,showHud:a,client:this.deps.client,view1:this.deps.view1,view2:this.deps.view2,applyFrameResult:this.deps.applyFrameResult,signal:this.abortController.signal,onProgress:_=>{this.progressBar.value=Math.round(_.frame/_.totalFrames*100),this.progressText.textContent=`${_.stage}: ${_.frame}/${_.totalFrames} · elapsed ${Xh(_.elapsedMs)} · ETA ${Xh(_.etaMs)}`}},l=this.deps.getSampleSlug(),{width:c,height:h}=Js(i),d=t==="mp4"?await km(o):t==="webm"?await Bm(o):await og(o);if(!d){this.progressText.textContent="Export cancelled.";return}const m=`${l}_${e}_${c}x${h}_${s}fps.${t}`;vp(d,m);const g=(d.size/(1024*1024)).toFixed(2);this.progressBar.value=100,this.progressText.textContent=`Done: ${m} (${g} MiB)`}catch(o){const l=o instanceof Error?o.message:String(o);this.progressText.textContent=`Export failed: ${l}`}finally{this.exporting=!1,this.abortController=null,this.startBtn.disabled=!1,this.closeBtn.disabled=!1,this.cancelBtn.textContent="Close",this.cancelBtn.disabled=!1}}}const ls=1e3,ha=2e3,$h=.01,qh=.001;function Yh(n,t){const e=document.createElement("div");e.className="slider-step-row";const i=document.createElement("button");i.type="button",i.className="small-btn step-btn",i.textContent="−",i.title="Decrease by 0.01 (Shift: 0.001)",i.addEventListener("click",r=>{t(-(r.shiftKey?qh:$h))});const s=document.createElement("button");return s.type="button",s.className="small-btn step-btn",s.textContent="+",s.title="Increase by 0.01 (Shift: 0.001)",s.addEventListener("click",r=>{t(r.shiftKey?qh:$h)}),e.append(i,n,s),e}class cg{root;cb;h1=Uh();h2=Nh();v3=Fh();updatingUi=!1;ed1;ed2;v3Group;v3H1Radio;v3H2Radio;v3FlipCheck;v3AutoFlipCheck;v3CrossOverCheck;v3EntryPosRadio;v3EntryNegRadio;v3EntryPosLabel;v3EntryNegLabel;v3OffsetSpin;v3OffsetSlider;v3MinSpin;v3MaxSpin;v3StatusEl;parallelWarnEl;constructor(t,e){this.root=t,this.cb=e,this.build(),this.syncEditorsFromState()}getState(){return{h1:{n:[...this.h1.n],d:this.h1.d},h2:{n:[...this.h2.n],d:this.h2.d},v3:{...this.v3}}}build(){this.root.innerHTML="",this.ed1=this.buildEditor("Hyperplane H₁ (Viewport 1)",0),this.ed2=this.buildEditor("Hyperplane H₂ (Viewport 2)",1),this.buildV3Box(),this.parallelWarnEl=document.createElement("div"),this.parallelWarnEl.className="v3-status",this.parallelWarnEl.style.color="#fca5a5",this.parallelWarnEl.style.display="none",this.parallelWarnEl.textContent="⚠ H₁ ∥ H₂: parallel hyperplanes (no 2D intersection)",this.root.appendChild(this.parallelWarnEl);const t=document.createElement("button");t.textContent="Reset Defaults (H₁: w=0, H₂: x=0)",t.addEventListener("click",()=>{this.h1=Uh(),this.h2=Nh(),this.v3=Fh(),this.v3MinSpin.value="-5",this.v3MaxSpin.value="5",this.syncEditorsFromState(),this.cb.onResetDefaults(this.getState().h1,this.getState().h2,this.getState().v3)}),this.root.appendChild(t)}buildEditor(t,e){const i=document.createElement("div");i.className="hp-group";const s=document.createElement("div");s.className="hp-group-title",s.textContent=t,i.appendChild(s);const r=document.createElement("div");r.className="n-grid";const a=["nₓ","nᵧ","n_z","n_w"],o=[];for(let N=0;N<4;N++){const M=document.createElement("label");M.className="n-cell",M.textContent=a[N];const y=document.createElement("input");y.type="number",y.step="0.1",y.addEventListener("change",()=>this.onEditorChanged(e)),y.addEventListener("input",()=>this.onEditorChanged(e)),M.appendChild(y),r.appendChild(M),o.push(y)}i.appendChild(r);const l=document.createElement("div");l.className="row";const c=document.createElement("span");c.textContent="d:";const h=document.createElement("input");h.type="number",h.step="0.05";const d=document.createElement("span");d.textContent="±Range:";const f=document.createElement("input");f.type="number",f.min="0.1",f.step="1",f.value="5",f.style.width="54px",l.append(c,h,d,f),i.appendChild(l);const m=document.createElement("input");m.type="range",m.min=String(-ls),m.max=String(ls),m.value="0",i.appendChild(Yh(m,N=>{const M=Number(h.value)||0,y=Math.round((M+N)*1e3)/1e3;h.value=y.toFixed(3),this.onEditorChanged(e)}));const g=document.createElement("div");g.className="row";const _=document.createElement("span");_.className="eq-label";const p=document.createElement("button");p.className="small-btn",p.textContent="Normalize",p.addEventListener("click",()=>this.normalizeEditor(e)),g.append(_,p),i.appendChild(g);const u=document.createElement("div");u.className="preset-row";const T=[["w=0",3],["x=0",0],["y=0",1],["z=0",2]];for(const[N,M]of T){const y=document.createElement("button");y.textContent=N,y.addEventListener("click",()=>{const P=e===0?this.h1:this.h2;P.n=io(M),P.d=0,this.syncEditorsFromState(),this.cb.onHyperplanesChange(this.getState().h1,this.getState().h2,this.getState().v3)}),u.appendChild(y)}i.appendChild(u);const w=document.createElement("div");w.className="row";const S=document.createElement("span");S.textContent="Tilt:";const O=document.createElement("select");for(const N of["xw","yw","zw","xy","xz","yz"]){const M=document.createElement("option");M.value=N,M.textContent=N,O.appendChild(M)}const A=document.createElement("input");A.type="number",A.step="5",A.value="30",A.style.width="54px";const R=document.createElement("button");return R.className="small-btn",R.textContent="Apply °",R.addEventListener("click",()=>{const N=O.value,M=Number(A.value)||0,y=e===0?this.h1:this.h2,P=jn(pp([0,0,0,1],M,N));P&&(y.n=P,this.syncEditorsFromState(),this.cb.onHyperplanesChange(this.getState().h1,this.getState().h2,this.getState().v3))}),w.append(S,O,A,R),i.appendChild(w),h.addEventListener("input",()=>this.onEditorChanged(e)),f.addEventListener("change",()=>{this.updatingUi||(this.updatingUi=!0,this.syncSlider(e===0?this.ed1:this.ed2),this.updatingUi=!1)}),m.addEventListener("input",()=>{if(this.updatingUi)return;const N=Math.max(.1,Number(f.value)||5),M=Number(m.value)/ls*N;this.updatingUi=!0,h.value=M.toFixed(3),this.updatingUi=!1,this.onEditorChanged(e)}),this.root.appendChild(i),{n:o,dSpin:h,dRange:f,dSlider:m,eqLabel:_,tiltPlane:O,tiltAngle:A}}buildV3Box(){const t=document.createElement("div");t.className="hp-group",this.v3Group=t;const e=document.createElement("div");e.className="hp-group-title",e.textContent="V3 Intersection Plane (Viewport 3)",t.appendChild(e);const i=document.createElement("div");i.className="row";const s=document.createElement("span");s.textContent="Base:";const r=document.createElement("label");this.v3H1Radio=document.createElement("input"),this.v3H1Radio.type="radio",this.v3H1Radio.name="v3-source",this.v3H1Radio.checked=!0,r.append(this.v3H1Radio,"H₁");const a=document.createElement("label");this.v3H2Radio=document.createElement("input"),this.v3H2Radio.type="radio",this.v3H2Radio.name="v3-source",a.append(this.v3H2Radio,"H₂");const o=document.createElement("label");this.v3FlipCheck=document.createElement("input"),this.v3FlipCheck.type="checkbox",o.append(this.v3FlipCheck,"Flip view"),i.append(s,r,a,o),t.appendChild(i);const l=document.createElement("div");l.className="row";const c=document.createElement("label");this.v3CrossOverCheck=document.createElement("input"),this.v3CrossOverCheck.type="checkbox",c.append(this.v3CrossOverCheck,"Cross into other world at 0"),l.appendChild(c),t.appendChild(l);const h=document.createElement("div");h.className="row";const d=document.createElement("span");d.textContent="Entry branch (H₁):",this.v3EntryPosLabel=document.createElement("label"),this.v3EntryPosRadio=document.createElement("input"),this.v3EntryPosRadio.type="radio",this.v3EntryPosRadio.name="v3-entry-branch",this.v3EntryPosRadio.checked=!0,this.v3EntryPosLabel.append(this.v3EntryPosRadio,"+m"),this.v3EntryNegLabel=document.createElement("label"),this.v3EntryNegRadio=document.createElement("input"),this.v3EntryNegRadio.type="radio",this.v3EntryNegRadio.name="v3-entry-branch",this.v3EntryNegLabel.append(this.v3EntryNegRadio,"-m"),h.append(d,this.v3EntryPosLabel,this.v3EntryNegLabel),t.appendChild(h);const f=document.createElement("div");f.className="row";const m=document.createElement("label");this.v3AutoFlipCheck=document.createElement("input"),this.v3AutoFlipCheck.type="checkbox",this.v3AutoFlipCheck.checked=!0,m.append(this.v3AutoFlipCheck,"Auto-flip view toward portal (< 0)"),f.appendChild(m),t.appendChild(f);const g=document.createElement("div");g.className="row";const _=document.createElement("span");_.textContent="Offset:",this.v3OffsetSpin=document.createElement("input"),this.v3OffsetSpin.type="number",this.v3OffsetSpin.step="0.05",this.v3OffsetSpin.value="0",this.v3OffsetSpin.style.flex="1";const p=document.createElement("button");p.className="small-btn",p.textContent="0",p.addEventListener("click",()=>{this.v3OffsetSpin.value="0",this.onV3Changed()}),g.append(_,this.v3OffsetSpin,p),t.appendChild(g),this.v3OffsetSlider=document.createElement("input"),this.v3OffsetSlider.type="range",this.v3OffsetSlider.min="0",this.v3OffsetSlider.max=String(ha),this.v3OffsetSlider.value=String(ha/2),t.appendChild(Yh(this.v3OffsetSlider,O=>{const A=Number(this.v3OffsetSpin.value)||0,R=Math.round((A+O)*1e3)/1e3;this.v3OffsetSpin.value=R.toFixed(3),this.onV3Changed()}));const u=document.createElement("div");u.className="row";const T=document.createElement("span");T.textContent="Min:",this.v3MinSpin=document.createElement("input"),this.v3MinSpin.type="number",this.v3MinSpin.step="0.5",this.v3MinSpin.value="-5";const w=document.createElement("span");w.textContent="Max:",this.v3MaxSpin=document.createElement("input"),this.v3MaxSpin.type="number",this.v3MaxSpin.step="0.5",this.v3MaxSpin.value="5",u.append(T,this.v3MinSpin,w,this.v3MaxSpin),t.appendChild(u),this.v3StatusEl=document.createElement("div"),this.v3StatusEl.className="v3-status",t.appendChild(this.v3StatusEl);const S=(O,A,R)=>O.addEventListener(A,R);S(this.v3H1Radio,"change",()=>this.onV3Changed()),S(this.v3H2Radio,"change",()=>this.onV3Changed()),S(this.v3FlipCheck,"change",()=>this.onV3Changed()),S(this.v3AutoFlipCheck,"change",()=>this.onV3Changed()),S(this.v3CrossOverCheck,"change",()=>this.onV3Changed()),S(this.v3EntryPosRadio,"change",()=>this.onV3Changed()),S(this.v3EntryNegRadio,"change",()=>this.onV3Changed()),S(this.v3OffsetSpin,"input",()=>this.onV3Changed()),S(this.v3OffsetSlider,"input",()=>{if(this.updatingUi)return;const O=Number(this.v3MinSpin.value),A=Math.max(O+.1,Number(this.v3MaxSpin.value)),R=Number(this.v3OffsetSlider.value)/ha,N=O+R*(A-O);this.updatingUi=!0,this.v3OffsetSpin.value=N.toFixed(3),this.updatingUi=!1,this.onV3Changed()}),S(this.v3MinSpin,"change",()=>this.syncV3SliderFromSpin()),S(this.v3MaxSpin,"change",()=>this.syncV3SliderFromSpin()),this.root.appendChild(t)}onEditorChanged(t){if(this.updatingUi)return;const e=t===0?this.ed1:this.ed2,i=t===0?this.h1:this.h2,s=[Number(e.n[0].value)||0,Number(e.n[1].value)||0,Number(e.n[2].value)||0,Number(e.n[3].value)||0],r=jn(s);if(!r){e.eqLabel.textContent="Invalid normal (|n| = 0)",e.eqLabel.classList.add("invalid");return}i.n=r,i.d=Number(e.dSpin.value)||0,this.updatingUi=!0,this.syncSlider(e),this.updatingUi=!1,this.updateStatusReadouts(),this.cb.onHyperplanesChange(this.getState().h1,this.getState().h2,this.getState().v3)}normalizeEditor(t){const e=t===0?this.ed1:this.ed2,i=t===0?this.h1:this.h2,s=[Number(e.n[0].value)||0,Number(e.n[1].value)||0,Number(e.n[2].value)||0,Number(e.n[3].value)||0],r=jn(s);r&&(i.n=r,i.d=Number(e.dSpin.value)||0,this.syncEditorsFromState(),this.cb.onHyperplanesChange(this.getState().h1,this.getState().h2,this.getState().v3))}onV3Changed(){this.updatingUi||(this.v3.source=this.v3H2Radio.checked?"h2":"h1",this.v3.flipView=this.v3FlipCheck.checked,this.v3.autoFlipTowardPortal=this.v3AutoFlipCheck.checked,this.v3.crossOver=this.v3CrossOverCheck.checked,this.v3.entryBranch=this.v3EntryNegRadio.checked?-1:1,this.v3.offset=Number(this.v3OffsetSpin.value)||0,this.syncV3EnableStates(),this.syncV3SliderFromSpin(),this.updateStatusReadouts(),this.cb.onV3Change(this.getState().v3))}syncSlider(t){const e=Number(t.dSpin.value)||0;let i=Math.max(.1,Number(t.dRange.value)||5);Math.abs(e)>i&&(i=Math.ceil(Math.abs(e)),t.dRange.value=String(i));const s=Math.max(-ls,Math.min(ls,Math.round(e/i*ls)));t.dSlider.value=String(s)}syncV3SliderFromSpin(){const t=Number(this.v3OffsetSpin.value)||0;let e=Number(this.v3MinSpin.value),i=Number(this.v3MaxSpin.value);Number.isFinite(e)||(e=-5),Number.isFinite(i)||(i=5),t<e&&(e=Math.floor(t),this.v3MinSpin.value=String(e)),t>i&&(i=Math.ceil(t),this.v3MaxSpin.value=String(i));const s=Math.max(.1,i-e),r=Math.max(0,Math.min(1,(t-e)/s));this.v3OffsetSlider.value=String(Math.round(r*ha))}syncV3EnableStates(){this.v3H1Radio.disabled=this.v3.crossOver,this.v3H2Radio.disabled=this.v3.crossOver,this.v3EntryPosRadio.disabled=!this.v3.crossOver,this.v3EntryNegRadio.disabled=!this.v3.crossOver,this.v3EntryPosLabel.classList.toggle("disabled",!this.v3.crossOver),this.v3EntryNegLabel.classList.toggle("disabled",!this.v3.crossOver)}syncEditorsFromState(){this.updatingUi=!0;const t=(e,i)=>{for(let s=0;s<4;s++)e.n[s].value=i.n[s].toFixed(4);e.dSpin.value=i.d.toFixed(3),this.syncSlider(e)};t(this.ed1,this.h1),t(this.ed2,this.h2),this.v3H1Radio.checked=this.v3.source==="h1",this.v3H2Radio.checked=this.v3.source==="h2",this.v3FlipCheck.checked=this.v3.flipView,this.v3AutoFlipCheck.checked=this.v3.autoFlipTowardPortal,this.v3CrossOverCheck.checked=this.v3.crossOver,this.v3EntryPosRadio.checked=this.v3.entryBranch>0,this.v3EntryNegRadio.checked=this.v3.entryBranch<0,this.v3OffsetSpin.value=this.v3.offset.toFixed(3),this.syncV3EnableStates(),this.syncV3SliderFromSpin(),this.updatingUi=!1,this.updateStatusReadouts()}syncFromScriptOverrides(t,e){if(t.h1Modified){const i=jn(t.h1.n);i&&(this.h1={n:i,d:t.h1.d})}if(t.h2Modified){const i=jn(t.h2.n);i&&(this.h2={n:i,d:t.h2.d})}t.v3Modified&&e&&(this.v3.crossOver=e.crossOver,this.v3.entryBranch=e.entryBranch,e.crossOver||(this.v3.source=e.effectiveSource,this.v3.offset=e.effectiveOffset)),this.syncEditorsFromState(),this.updateStatusReadouts(e)}updateStatusReadouts(t){this.ed1.eqLabel.classList.remove("invalid"),this.ed1.eqLabel.textContent=_n(this.h1),this.ed2.eqLabel.classList.remove("invalid"),this.ed2.eqLabel.textContent=_n(this.h2);const e=t?.exitBranch??gp(this.h1,this.h2,this.v3.entryBranch),i=t?t.parallel:Math.abs(this.h1.n[0]*this.h2.n[0]+this.h1.n[1]*this.h2.n[1]+this.h1.n[2]*this.h2.n[2]+this.h1.n[3]*this.h2.n[3])>1-1e-9;this.parallelWarnEl.style.display=i?"block":"none",this.v3Group.classList.toggle("disabled",i);const s=t?.effectiveSource??(this.v3.crossOver?this.v3.offset<=0?"h1":"h2":this.v3.source),r=this.v3.offset<=0?this.v3.entryBranch:e,a=t?.effectiveOffset??(this.v3.crossOver?r*Math.abs(this.v3.offset):this.v3.offset),o=Math.abs(a)<5e-4?0:a,l=`${o>=0?"+":""}${o.toFixed(3)}`,c=this.v3.entryBranch>0?"+m":"-m",h=e>0?"→ +m":"→ -m",d=s==="h1"?"H₁":"H₂",f=t?.effectiveFlip??this.v3.flipView!==(this.v3.autoFlipTowardPortal&&a<0);let m=this.v3.crossOver?`Active: ${d} (portal: H₁ ${c} ${h} H₂), off=${l}`:`Active: ${d}, off=${l} (H₂ exit: ${h})`;f&&(m+=", flipped"),this.v3StatusEl.textContent=m}}const cs=["http:","","www.w3.org","2000","svg"].join("/");class hg{svg;pathEl;gridGroup;labelX;labelY;overlay;centerX=0;centerY=0;span=8;dragging=!1;lastClientX=0;lastClientY=0;lastBbox={minX:-3,minY:-3,maxX:3,maxY:3};hasGeometry=!1;resizeObserver;constructor(t){this.svg=document.createElementNS(cs,"svg"),this.svg.classList.add("v3-svg"),this.gridGroup=document.createElementNS(cs,"g"),this.svg.appendChild(this.gridGroup),this.pathEl=document.createElementNS(cs,"path"),this.pathEl.setAttribute("fill","#00bf99"),this.pathEl.setAttribute("fill-rule","evenodd"),this.pathEl.setAttribute("stroke","#ef4444"),this.pathEl.setAttribute("stroke-width","1.6"),this.pathEl.setAttribute("vector-effect","non-scaling-stroke"),this.svg.appendChild(this.pathEl),this.labelX=document.createElementNS(cs,"text"),this.labelX.setAttribute("fill","#dc2626"),this.labelX.setAttribute("font-size","12"),this.labelX.setAttribute("font-weight","700"),this.labelX.setAttribute("font-family","ui-monospace, monospace"),this.labelX.textContent="Y",this.svg.appendChild(this.labelX),this.labelY=document.createElementNS(cs,"text"),this.labelY.setAttribute("fill","#16a34a"),this.labelY.setAttribute("font-size","12"),this.labelY.setAttribute("font-weight","700"),this.labelY.setAttribute("font-family","ui-monospace, monospace"),this.labelY.textContent="Z",this.svg.appendChild(this.labelY),this.overlay=document.createElement("div"),this.overlay.className="v3-parallel-overlay",this.overlay.textContent="H₁ ∥ H₂ — Hyperplanes are parallel (no 2D plane intersection)",t.appendChild(this.svg),t.appendChild(this.overlay),this.svg.addEventListener("pointerdown",i=>{this.dragging=!0,this.lastClientX=i.clientX,this.lastClientY=i.clientY,this.svg.setPointerCapture(i.pointerId)}),this.svg.addEventListener("pointermove",i=>{if(!this.dragging)return;const s=Math.max(1,this.svg.clientWidth),r=Math.max(1,this.svg.clientHeight),a=this.span/Math.min(s,r);this.centerX-=(i.clientX-this.lastClientX)*a,this.centerY+=(i.clientY-this.lastClientY)*a,this.lastClientX=i.clientX,this.lastClientY=i.clientY,this.applyViewTransform()});const e=()=>{this.dragging=!1};this.svg.addEventListener("pointerup",e),this.svg.addEventListener("pointercancel",e),this.svg.addEventListener("wheel",i=>{i.preventDefault();const s=i.deltaY>0?1.12:1/1.12;this.span=Math.max(.05,Math.min(500,this.span*s)),this.applyViewTransform()},{passive:!1}),this.resizeObserver=new ResizeObserver(()=>this.applyViewTransform()),this.resizeObserver.observe(t),this.applyViewTransform()}update(t,e=!1){if(this.overlay.classList.toggle("visible",t.parallel),this.labelX.textContent=t.axisLabels[0]||"u",this.labelY.textContent=t.axisLabels[1]||"v",t.parallel||!t.svgPathD)this.pathEl.setAttribute("d",""),this.hasGeometry=!1;else{if(this.pathEl.setAttribute("d",t.svgPathD),this.lastBbox=t.bbox,e||!this.hasGeometry){this.hasGeometry=!0,this.fit();return}this.hasGeometry=!0}this.applyViewTransform()}fit(){const t=this.lastBbox.maxX-this.lastBbox.minX,e=this.lastBbox.maxY-this.lastBbox.minY;if(t>1e-6||e>1e-6){this.centerX=.5*(this.lastBbox.minX+this.lastBbox.maxX),this.centerY=.5*(this.lastBbox.minY+this.lastBbox.maxY);const i=Math.max(1,this.svg.clientWidth),s=Math.max(1,this.svg.clientHeight),r=i/s,a=r>=1?Math.max(e,t/r):Math.max(t,e*r);this.span=Math.max(.2,a*1.3)}else this.centerX=0,this.centerY=0,this.span=8;this.applyViewTransform()}applyViewTransform(){const t=Math.max(1,this.svg.clientWidth),e=Math.max(1,this.svg.clientHeight);this.svg.setAttribute("viewBox",`0 0 ${t} ${e}`);const i=Math.min(t,e)/this.span,s=t*.5-this.centerX*i,r=e*.5+this.centerY*i;for(this.pathEl.setAttribute("transform",`translate(${s}, ${r}) scale(${i}, ${-i})`);this.gridGroup.firstChild;)this.gridGroup.removeChild(this.gridGroup.firstChild);const a=(o,l,c,h,d)=>{const f=document.createElementNS(cs,"line");f.setAttribute("x1",String(o)),f.setAttribute("y1",String(l)),f.setAttribute("x2",String(c)),f.setAttribute("y2",String(h)),f.setAttribute("stroke",d),f.setAttribute("stroke-width","1"),this.gridGroup.appendChild(f)};r>=0&&r<=e&&a(0,r,t,r,"rgba(220, 38, 38, 0.45)"),s>=0&&s<=t&&a(s,0,s,e,"rgba(22, 163, 74, 0.45)"),this.labelX.setAttribute("x",String(t-22)),this.labelX.setAttribute("y",String(Math.max(14,Math.min(e-6,r-6)))),this.labelY.setAttribute("x",String(Math.max(6,Math.min(t-24,s+6)))),this.labelY.setAttribute("y","16")}dispose(){this.resizeObserver.disconnect()}}/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const ch="170",$s={ROTATE:0,DOLLY:1,PAN:2},Fs={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},ug=0,jh=1,dg=2,uf=1,fg=2,$n=3,bi=0,Ye=1,vn=2,yi=0,qs=1,Zh=2,Kh=3,Jh=4,pg=5,Wi=100,mg=101,gg=102,_g=103,vg=104,xg=200,yg=201,Sg=202,Mg=203,Gl=204,Wl=205,Eg=206,bg=207,wg=208,Tg=209,Ag=210,Cg=211,Rg=212,Pg=213,Lg=214,Xl=0,$l=1,ql=2,sr=3,Yl=4,jl=5,Zl=6,Kl=7,hh=0,Dg=1,Ig=2,Si=0,Ug=1,Ng=2,Fg=3,Og=4,zg=5,kg=6,Bg=7,df=300,rr=301,ar=302,Jl=303,Ql=304,Po=306,tc=1e3,$i=1001,ec=1002,Mn=1003,Hg=1004,ua=1005,xn=1006,ko=1007,qi=1008,ei=1009,ff=1010,pf=1011,ta=1012,uh=1013,Qi=1014,Zn=1015,ra=1016,dh=1017,fh=1018,or=1020,mf=35902,gf=1021,_f=1022,yn=1023,vf=1024,xf=1025,Ys=1026,lr=1027,yf=1028,ph=1029,Sf=1030,mh=1031,gh=1033,Za=33776,Ka=33777,Ja=33778,Qa=33779,nc=35840,ic=35841,sc=35842,rc=35843,ac=36196,oc=37492,lc=37496,cc=37808,hc=37809,uc=37810,dc=37811,fc=37812,pc=37813,mc=37814,gc=37815,_c=37816,vc=37817,xc=37818,yc=37819,Sc=37820,Mc=37821,to=36492,Ec=36494,bc=36495,Mf=36283,wc=36284,Tc=36285,Ac=36286,Vg=3200,Gg=3201,Ef=0,Wg=1,mi="",on="srgb",hr="srgb-linear",Lo="linear",le="srgb",hs=7680,Qh=519,Xg=512,$g=513,qg=514,bf=515,Yg=516,jg=517,Zg=518,Kg=519,Cc=35044,tu="300 es",Kn=2e3,_o=2001;class is{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});const i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){if(this._listeners===void 0)return!1;const i=this._listeners;return i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){if(this._listeners===void 0)return;const s=this._listeners[t];if(s!==void 0){const r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){if(this._listeners===void 0)return;const i=this._listeners[t.type];if(i!==void 0){t.target=this;const s=i.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t);t.target=null}}}const ze=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],eo=Math.PI/180,Rc=180/Math.PI;function Mi(){const n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(ze[n&255]+ze[n>>8&255]+ze[n>>16&255]+ze[n>>24&255]+"-"+ze[t&255]+ze[t>>8&255]+"-"+ze[t>>16&15|64]+ze[t>>24&255]+"-"+ze[e&63|128]+ze[e>>8&255]+"-"+ze[e>>16&255]+ze[e>>24&255]+ze[i&255]+ze[i>>8&255]+ze[i>>16&255]+ze[i>>24&255]).toLowerCase()}function We(n,t,e){return Math.max(t,Math.min(e,n))}function Jg(n,t){return(n%t+t)%t}function Bo(n,t,e){return(1-e)*n+e*t}function Dn(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("Invalid component type.")}}function ce(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return Math.round(n*4294967295);case Uint16Array:return Math.round(n*65535);case Uint8Array:return Math.round(n*255);case Int32Array:return Math.round(n*2147483647);case Int16Array:return Math.round(n*32767);case Int8Array:return Math.round(n*127);default:throw new Error("Invalid component type.")}}const Qg={DEG2RAD:eo};class Pt{constructor(t=0,e=0){Pt.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const e=this.x,i=this.y,s=t.elements;return this.x=s[0]*e+s[3]*i+s[6],this.y=s[1]*e+s[4]*i+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this}clampLength(t,e){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const i=this.dot(t)/e;return Math.acos(We(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){const i=Math.cos(e),s=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*i-a*s+t.x,this.y=r*s+a*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Bt{constructor(t,e,i,s,r,a,o,l,c){Bt.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,a,o,l,c)}set(t,e,i,s,r,a,o,l,c){const h=this.elements;return h[0]=t,h[1]=s,h[2]=o,h[3]=e,h[4]=r,h[5]=l,h[6]=i,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const i=t.elements,s=e.elements,r=this.elements,a=i[0],o=i[3],l=i[6],c=i[1],h=i[4],d=i[7],f=i[2],m=i[5],g=i[8],_=s[0],p=s[3],u=s[6],T=s[1],w=s[4],S=s[7],O=s[2],A=s[5],R=s[8];return r[0]=a*_+o*T+l*O,r[3]=a*p+o*w+l*A,r[6]=a*u+o*S+l*R,r[1]=c*_+h*T+d*O,r[4]=c*p+h*w+d*A,r[7]=c*u+h*S+d*R,r[2]=f*_+m*T+g*O,r[5]=f*p+m*w+g*A,r[8]=f*u+m*S+g*R,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){const t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8];return e*a*h-e*o*c-i*r*h+i*o*l+s*r*c-s*a*l}invert(){const t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],d=h*a-o*c,f=o*l-h*r,m=c*r-a*l,g=e*d+i*f+s*m;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);const _=1/g;return t[0]=d*_,t[1]=(s*c-h*i)*_,t[2]=(o*i-s*a)*_,t[3]=f*_,t[4]=(h*e-s*l)*_,t[5]=(s*r-o*e)*_,t[6]=m*_,t[7]=(i*l-c*e)*_,t[8]=(a*e-i*r)*_,this}transpose(){let t;const e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,s,r,a,o){const l=Math.cos(r),c=Math.sin(r);return this.set(i*l,i*c,-i*(l*a+c*o)+a+t,-s*c,s*l,-s*(-c*a+l*o)+o+e,0,0,1),this}scale(t,e){return this.premultiply(Ho.makeScale(t,e)),this}rotate(t){return this.premultiply(Ho.makeRotation(-t)),this}translate(t,e){return this.premultiply(Ho.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){const e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){const e=this.elements,i=t.elements;for(let s=0;s<9;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){const i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const Ho=new Bt;function wf(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function vo(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function t_(){const n=vo("canvas");return n.style.display="block",n}const eu={};function Rr(n){n in eu||(eu[n]=!0,console.warn(n))}function e_(n,t,e){return new Promise(function(i,s){function r(){switch(n.clientWaitSync(t,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:s();break;case n.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:i()}}setTimeout(r,e)})}function n_(n){const t=n.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function i_(n){const t=n.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}const te={enabled:!0,workingColorSpace:hr,spaces:{},convert:function(n,t,e){return this.enabled===!1||t===e||!t||!e||(this.spaces[t].transfer===le&&(n.r=ti(n.r),n.g=ti(n.g),n.b=ti(n.b)),this.spaces[t].primaries!==this.spaces[e].primaries&&(n.applyMatrix3(this.spaces[t].toXYZ),n.applyMatrix3(this.spaces[e].fromXYZ)),this.spaces[e].transfer===le&&(n.r=js(n.r),n.g=js(n.g),n.b=js(n.b))),n},fromWorkingColorSpace:function(n,t){return this.convert(n,this.workingColorSpace,t)},toWorkingColorSpace:function(n,t){return this.convert(n,t,this.workingColorSpace)},getPrimaries:function(n){return this.spaces[n].primaries},getTransfer:function(n){return n===mi?Lo:this.spaces[n].transfer},getLuminanceCoefficients:function(n,t=this.workingColorSpace){return n.fromArray(this.spaces[t].luminanceCoefficients)},define:function(n){Object.assign(this.spaces,n)},_getMatrix:function(n,t,e){return n.copy(this.spaces[t].toXYZ).multiply(this.spaces[e].fromXYZ)},_getDrawingBufferColorSpace:function(n){return this.spaces[n].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(n=this.workingColorSpace){return this.spaces[n].workingColorSpaceConfig.unpackColorSpace}};function ti(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function js(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}const nu=[.64,.33,.3,.6,.15,.06],iu=[.2126,.7152,.0722],su=[.3127,.329],ru=new Bt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),au=new Bt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);te.define({[hr]:{primaries:nu,whitePoint:su,transfer:Lo,toXYZ:ru,fromXYZ:au,luminanceCoefficients:iu,workingColorSpaceConfig:{unpackColorSpace:on},outputColorSpaceConfig:{drawingBufferColorSpace:on}},[on]:{primaries:nu,whitePoint:su,transfer:le,toXYZ:ru,fromXYZ:au,luminanceCoefficients:iu,outputColorSpaceConfig:{drawingBufferColorSpace:on}}});let us;class s_{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let e;if(t instanceof HTMLCanvasElement)e=t;else{us===void 0&&(us=vo("canvas")),us.width=t.width,us.height=t.height;const i=us.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),e=us}return e.width>2048||e.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),e.toDataURL("image/jpeg",.6)):e.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const e=vo("canvas");e.width=t.width,e.height=t.height;const i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);const s=i.getImageData(0,0,t.width,t.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=ti(r[a]/255)*255;return i.putImageData(s,0,0),e}else if(t.data){const e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(ti(e[i]/255)*255):e[i]=ti(e[i]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let r_=0;class Tf{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:r_++}),this.uuid=Mi(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(Vo(s[a].image)):r.push(Vo(s[a]))}else r=Vo(s);i.url=r}return e||(t.images[this.uuid]=i),i}}function Vo(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?s_.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let a_=0;class Xe extends is{constructor(t=Xe.DEFAULT_IMAGE,e=Xe.DEFAULT_MAPPING,i=$i,s=$i,r=xn,a=qi,o=yn,l=ei,c=Xe.DEFAULT_ANISOTROPY,h=mi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:a_++}),this.uuid=Mi(),this.name="",this.source=new Tf(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new Pt(0,0),this.repeat=new Pt(1,1),this.center=new Pt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Bt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){const e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==df)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case tc:t.x=t.x-Math.floor(t.x);break;case $i:t.x=t.x<0?0:1;break;case ec:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case tc:t.y=t.y-Math.floor(t.y);break;case $i:t.y=t.y<0?0:1;break;case ec:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}}Xe.DEFAULT_IMAGE=null;Xe.DEFAULT_MAPPING=df;Xe.DEFAULT_ANISOTROPY=1;class Se{constructor(t=0,e=0,i=0,s=1){Se.prototype.isVector4=!0,this.x=t,this.y=e,this.z=i,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,s){return this.x=t,this.y=e,this.z=i,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const e=this.x,i=this.y,s=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*i+a[8]*s+a[12]*r,this.y=a[1]*e+a[5]*i+a[9]*s+a[13]*r,this.z=a[2]*e+a[6]*i+a[10]*s+a[14]*r,this.w=a[3]*e+a[7]*i+a[11]*s+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,s,r;const l=t.elements,c=l[0],h=l[4],d=l[8],f=l[1],m=l[5],g=l[9],_=l[2],p=l[6],u=l[10];if(Math.abs(h-f)<.01&&Math.abs(d-_)<.01&&Math.abs(g-p)<.01){if(Math.abs(h+f)<.1&&Math.abs(d+_)<.1&&Math.abs(g+p)<.1&&Math.abs(c+m+u-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;const w=(c+1)/2,S=(m+1)/2,O=(u+1)/2,A=(h+f)/4,R=(d+_)/4,N=(g+p)/4;return w>S&&w>O?w<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(w),s=A/i,r=R/i):S>O?S<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(S),i=A/s,r=N/s):O<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(O),i=R/r,s=N/r),this.set(i,s,r,e),this}let T=Math.sqrt((p-g)*(p-g)+(d-_)*(d-_)+(f-h)*(f-h));return Math.abs(T)<.001&&(T=1),this.x=(p-g)/T,this.y=(d-_)/T,this.z=(f-h)/T,this.w=Math.acos((c+m+u-1)/2),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this.w=Math.max(t.w,Math.min(e.w,this.w)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this.w=Math.max(t,Math.min(e,this.w)),this}clampLength(t,e){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class o_ extends is{constructor(t=1,e=1,i={}){super(),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=1,this.scissor=new Se(0,0,t,e),this.scissorTest=!1,this.viewport=new Se(0,0,t,e);const s={width:t,height:e,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:xn,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);const r=new Xe(s,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);r.flipY=!1,r.generateMipmaps=i.generateMipmaps,r.internalFormat=i.internalFormat,this.textures=[];const a=i.count;for(let o=0;o<a;o++)this.textures[o]=r.clone(),this.textures[o].isRenderTargetTexture=!0;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,e,i=1){if(this.width!==t||this.height!==e||this.depth!==i){this.width=t,this.height=e,this.depth=i;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=i;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let i=0,s=t.textures.length;i<s;i++)this.textures[i]=t.textures[i].clone(),this.textures[i].isRenderTargetTexture=!0;const e=Object.assign({},t.texture.image);return this.texture.source=new Tf(e),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class ts extends o_{constructor(t=1,e=1,i={}){super(t,e,i),this.isWebGLRenderTarget=!0}}class Af extends Xe{constructor(t=null,e=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=Mn,this.minFilter=Mn,this.wrapR=$i,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}}class l_ extends Xe{constructor(t=null,e=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=Mn,this.minFilter=Mn,this.wrapR=$i,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class es{constructor(t=0,e=0,i=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=s}static slerpFlat(t,e,i,s,r,a,o){let l=i[s+0],c=i[s+1],h=i[s+2],d=i[s+3];const f=r[a+0],m=r[a+1],g=r[a+2],_=r[a+3];if(o===0){t[e+0]=l,t[e+1]=c,t[e+2]=h,t[e+3]=d;return}if(o===1){t[e+0]=f,t[e+1]=m,t[e+2]=g,t[e+3]=_;return}if(d!==_||l!==f||c!==m||h!==g){let p=1-o;const u=l*f+c*m+h*g+d*_,T=u>=0?1:-1,w=1-u*u;if(w>Number.EPSILON){const O=Math.sqrt(w),A=Math.atan2(O,u*T);p=Math.sin(p*A)/O,o=Math.sin(o*A)/O}const S=o*T;if(l=l*p+f*S,c=c*p+m*S,h=h*p+g*S,d=d*p+_*S,p===1-o){const O=1/Math.sqrt(l*l+c*c+h*h+d*d);l*=O,c*=O,h*=O,d*=O}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=d}static multiplyQuaternionsFlat(t,e,i,s,r,a){const o=i[s],l=i[s+1],c=i[s+2],h=i[s+3],d=r[a],f=r[a+1],m=r[a+2],g=r[a+3];return t[e]=o*g+h*d+l*m-c*f,t[e+1]=l*g+h*f+c*d-o*m,t[e+2]=c*g+h*m+o*f-l*d,t[e+3]=h*g-o*d-l*f-c*m,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,s){return this._x=t,this._y=e,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){const i=t._x,s=t._y,r=t._z,a=t._order,o=Math.cos,l=Math.sin,c=o(i/2),h=o(s/2),d=o(r/2),f=l(i/2),m=l(s/2),g=l(r/2);switch(a){case"XYZ":this._x=f*h*d+c*m*g,this._y=c*m*d-f*h*g,this._z=c*h*g+f*m*d,this._w=c*h*d-f*m*g;break;case"YXZ":this._x=f*h*d+c*m*g,this._y=c*m*d-f*h*g,this._z=c*h*g-f*m*d,this._w=c*h*d+f*m*g;break;case"ZXY":this._x=f*h*d-c*m*g,this._y=c*m*d+f*h*g,this._z=c*h*g+f*m*d,this._w=c*h*d-f*m*g;break;case"ZYX":this._x=f*h*d-c*m*g,this._y=c*m*d+f*h*g,this._z=c*h*g-f*m*d,this._w=c*h*d+f*m*g;break;case"YZX":this._x=f*h*d+c*m*g,this._y=c*m*d+f*h*g,this._z=c*h*g-f*m*d,this._w=c*h*d-f*m*g;break;case"XZY":this._x=f*h*d-c*m*g,this._y=c*m*d-f*h*g,this._z=c*h*g+f*m*d,this._w=c*h*d+f*m*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){const i=e/2,s=Math.sin(i);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){const e=t.elements,i=e[0],s=e[4],r=e[8],a=e[1],o=e[5],l=e[9],c=e[2],h=e[6],d=e[10],f=i+o+d;if(f>0){const m=.5/Math.sqrt(f+1);this._w=.25/m,this._x=(h-l)*m,this._y=(r-c)*m,this._z=(a-s)*m}else if(i>o&&i>d){const m=2*Math.sqrt(1+i-o-d);this._w=(h-l)/m,this._x=.25*m,this._y=(s+a)/m,this._z=(r+c)/m}else if(o>d){const m=2*Math.sqrt(1+o-i-d);this._w=(r-c)/m,this._x=(s+a)/m,this._y=.25*m,this._z=(l+h)/m}else{const m=2*Math.sqrt(1+d-i-o);this._w=(a-s)/m,this._x=(r+c)/m,this._y=(l+h)/m,this._z=.25*m}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<Number.EPSILON?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(We(this.dot(t),-1,1)))}rotateTowards(t,e){const i=this.angleTo(t);if(i===0)return this;const s=Math.min(1,e/i);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){const i=t._x,s=t._y,r=t._z,a=t._w,o=e._x,l=e._y,c=e._z,h=e._w;return this._x=i*h+a*o+s*c-r*l,this._y=s*h+a*l+r*o-i*c,this._z=r*h+a*c+i*l-s*o,this._w=a*h-i*o-s*l-r*c,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);const i=this._x,s=this._y,r=this._z,a=this._w;let o=a*t._w+i*t._x+s*t._y+r*t._z;if(o<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,o=-o):this.copy(t),o>=1)return this._w=a,this._x=i,this._y=s,this._z=r,this;const l=1-o*o;if(l<=Number.EPSILON){const m=1-e;return this._w=m*a+e*this._w,this._x=m*i+e*this._x,this._y=m*s+e*this._y,this._z=m*r+e*this._z,this.normalize(),this}const c=Math.sqrt(l),h=Math.atan2(c,o),d=Math.sin((1-e)*h)/c,f=Math.sin(e*h)/c;return this._w=a*d+this._w*f,this._x=i*d+this._x*f,this._y=s*d+this._y*f,this._z=r*d+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){const t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),s=Math.sqrt(1-i),r=Math.sqrt(i);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class F{constructor(t=0,e=0,i=0){F.prototype.isVector3=!0,this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(ou.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(ou.setFromAxisAngle(t,e))}applyMatrix3(t){const e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6]*s,this.y=r[1]*e+r[4]*i+r[7]*s,this.z=r[2]*e+r[5]*i+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const e=this.x,i=this.y,s=this.z,r=t.elements,a=1/(r[3]*e+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*i+r[8]*s+r[12])*a,this.y=(r[1]*e+r[5]*i+r[9]*s+r[13])*a,this.z=(r[2]*e+r[6]*i+r[10]*s+r[14])*a,this}applyQuaternion(t){const e=this.x,i=this.y,s=this.z,r=t.x,a=t.y,o=t.z,l=t.w,c=2*(a*s-o*i),h=2*(o*e-r*s),d=2*(r*i-a*e);return this.x=e+l*c+a*d-o*h,this.y=i+l*h+o*c-r*d,this.z=s+l*d+r*h-a*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*i+r[8]*s,this.y=r[1]*e+r[5]*i+r[9]*s,this.z=r[2]*e+r[6]*i+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this}clampLength(t,e){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){const i=t.x,s=t.y,r=t.z,a=e.x,o=e.y,l=e.z;return this.x=s*l-r*o,this.y=r*a-i*l,this.z=i*o-s*a,this}projectOnVector(t){const e=t.lengthSq();if(e===0)return this.set(0,0,0);const i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Go.copy(this).projectOnVector(t),this.sub(Go)}reflect(t){return this.sub(Go.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;const i=this.dot(t)/e;return Math.acos(We(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const e=this.x-t.x,i=this.y-t.y,s=this.z-t.z;return e*e+i*i+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){const s=Math.sin(e)*t;return this.x=s*Math.sin(i),this.y=Math.cos(e)*t,this.z=s*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){const e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){const e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Go=new F,ou=new es;class aa{constructor(t=new F(1/0,1/0,1/0),e=new F(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(pn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(pn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){const i=pn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);const i=t.geometry;if(i!==void 0){const r=i.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,pn):pn.fromBufferAttribute(r,a),pn.applyMatrix4(t.matrixWorld),this.expandByPoint(pn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),da.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),da.copy(i.boundingBox)),da.applyMatrix4(t.matrixWorld),this.union(da)}const s=t.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,pn),pn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(mr),fa.subVectors(this.max,mr),ds.subVectors(t.a,mr),fs.subVectors(t.b,mr),ps.subVectors(t.c,mr),ai.subVectors(fs,ds),oi.subVectors(ps,fs),Ci.subVectors(ds,ps);let e=[0,-ai.z,ai.y,0,-oi.z,oi.y,0,-Ci.z,Ci.y,ai.z,0,-ai.x,oi.z,0,-oi.x,Ci.z,0,-Ci.x,-ai.y,ai.x,0,-oi.y,oi.x,0,-Ci.y,Ci.x,0];return!Wo(e,ds,fs,ps,fa)||(e=[1,0,0,0,1,0,0,0,1],!Wo(e,ds,fs,ps,fa))?!1:(pa.crossVectors(ai,oi),e=[pa.x,pa.y,pa.z],Wo(e,ds,fs,ps,fa))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,pn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(pn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Bn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Bn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Bn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Bn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Bn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Bn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Bn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Bn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Bn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}}const Bn=[new F,new F,new F,new F,new F,new F,new F,new F],pn=new F,da=new aa,ds=new F,fs=new F,ps=new F,ai=new F,oi=new F,Ci=new F,mr=new F,fa=new F,pa=new F,Ri=new F;function Wo(n,t,e,i,s){for(let r=0,a=n.length-3;r<=a;r+=3){Ri.fromArray(n,r);const o=s.x*Math.abs(Ri.x)+s.y*Math.abs(Ri.y)+s.z*Math.abs(Ri.z),l=t.dot(Ri),c=e.dot(Ri),h=i.dot(Ri);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}const c_=new aa,gr=new F,Xo=new F;class Do{constructor(t=new F,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){const i=this.center;e!==void 0?i.copy(e):c_.setFromPoints(t).getCenter(i);let s=0;for(let r=0,a=t.length;r<a;r++)s=Math.max(s,i.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){const i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;gr.subVectors(t,this.center);const e=gr.lengthSq();if(e>this.radius*this.radius){const i=Math.sqrt(e),s=(i-this.radius)*.5;this.center.addScaledVector(gr,s/i),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Xo.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(gr.copy(t.center).add(Xo)),this.expandByPoint(gr.copy(t.center).sub(Xo))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}}const Hn=new F,$o=new F,ma=new F,li=new F,qo=new F,ga=new F,Yo=new F;class _h{constructor(t=new F,e=new F(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Hn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);const i=e.dot(this.direction);return i<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const e=Hn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Hn.copy(this.origin).addScaledVector(this.direction,e),Hn.distanceToSquared(t))}distanceSqToSegment(t,e,i,s){$o.copy(t).add(e).multiplyScalar(.5),ma.copy(e).sub(t).normalize(),li.copy(this.origin).sub($o);const r=t.distanceTo(e)*.5,a=-this.direction.dot(ma),o=li.dot(this.direction),l=-li.dot(ma),c=li.lengthSq(),h=Math.abs(1-a*a);let d,f,m,g;if(h>0)if(d=a*l-o,f=a*o-l,g=r*h,d>=0)if(f>=-g)if(f<=g){const _=1/h;d*=_,f*=_,m=d*(d+a*f+2*o)+f*(a*d+f+2*l)+c}else f=r,d=Math.max(0,-(a*f+o)),m=-d*d+f*(f+2*l)+c;else f=-r,d=Math.max(0,-(a*f+o)),m=-d*d+f*(f+2*l)+c;else f<=-g?(d=Math.max(0,-(-a*r+o)),f=d>0?-r:Math.min(Math.max(-r,-l),r),m=-d*d+f*(f+2*l)+c):f<=g?(d=0,f=Math.min(Math.max(-r,-l),r),m=f*(f+2*l)+c):(d=Math.max(0,-(a*r+o)),f=d>0?r:Math.min(Math.max(-r,-l),r),m=-d*d+f*(f+2*l)+c);else f=a>0?-r:r,d=Math.max(0,-(a*f+o)),m=-d*d+f*(f+2*l)+c;return i&&i.copy(this.origin).addScaledVector(this.direction,d),s&&s.copy($o).addScaledVector(ma,f),m}intersectSphere(t,e){Hn.subVectors(t.center,this.origin);const i=Hn.dot(this.direction),s=Hn.dot(Hn)-i*i,r=t.radius*t.radius;if(s>r)return null;const a=Math.sqrt(r-s),o=i-a,l=i+a;return l<0?null:o<0?this.at(l,e):this.at(o,e)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;const i=-(this.origin.dot(t.normal)+t.constant)/e;return i>=0?i:null}intersectPlane(t,e){const i=this.distanceToPlane(t);return i===null?null:this.at(i,e)}intersectsPlane(t){const e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let i,s,r,a,o,l;const c=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,f=this.origin;return c>=0?(i=(t.min.x-f.x)*c,s=(t.max.x-f.x)*c):(i=(t.max.x-f.x)*c,s=(t.min.x-f.x)*c),h>=0?(r=(t.min.y-f.y)*h,a=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,a=(t.min.y-f.y)*h),i>a||r>s||((r>i||isNaN(i))&&(i=r),(a<s||isNaN(s))&&(s=a),d>=0?(o=(t.min.z-f.z)*d,l=(t.max.z-f.z)*d):(o=(t.max.z-f.z)*d,l=(t.min.z-f.z)*d),i>l||o>s)||((o>i||i!==i)&&(i=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(i>=0?i:s,e)}intersectsBox(t){return this.intersectBox(t,Hn)!==null}intersectTriangle(t,e,i,s,r){qo.subVectors(e,t),ga.subVectors(i,t),Yo.crossVectors(qo,ga);let a=this.direction.dot(Yo),o;if(a>0){if(s)return null;o=1}else if(a<0)o=-1,a=-a;else return null;li.subVectors(this.origin,t);const l=o*this.direction.dot(ga.crossVectors(li,ga));if(l<0)return null;const c=o*this.direction.dot(qo.cross(li));if(c<0||l+c>a)return null;const h=-o*li.dot(Yo);return h<0?null:this.at(h/a,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class oe{constructor(t,e,i,s,r,a,o,l,c,h,d,f,m,g,_,p){oe.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,a,o,l,c,h,d,f,m,g,_,p)}set(t,e,i,s,r,a,o,l,c,h,d,f,m,g,_,p){const u=this.elements;return u[0]=t,u[4]=e,u[8]=i,u[12]=s,u[1]=r,u[5]=a,u[9]=o,u[13]=l,u[2]=c,u[6]=h,u[10]=d,u[14]=f,u[3]=m,u[7]=g,u[11]=_,u[15]=p,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new oe().fromArray(this.elements)}copy(t){const e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){const e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){const e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){const e=this.elements,i=t.elements,s=1/ms.setFromMatrixColumn(t,0).length(),r=1/ms.setFromMatrixColumn(t,1).length(),a=1/ms.setFromMatrixColumn(t,2).length();return e[0]=i[0]*s,e[1]=i[1]*s,e[2]=i[2]*s,e[3]=0,e[4]=i[4]*r,e[5]=i[5]*r,e[6]=i[6]*r,e[7]=0,e[8]=i[8]*a,e[9]=i[9]*a,e[10]=i[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){const e=this.elements,i=t.x,s=t.y,r=t.z,a=Math.cos(i),o=Math.sin(i),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),d=Math.sin(r);if(t.order==="XYZ"){const f=a*h,m=a*d,g=o*h,_=o*d;e[0]=l*h,e[4]=-l*d,e[8]=c,e[1]=m+g*c,e[5]=f-_*c,e[9]=-o*l,e[2]=_-f*c,e[6]=g+m*c,e[10]=a*l}else if(t.order==="YXZ"){const f=l*h,m=l*d,g=c*h,_=c*d;e[0]=f+_*o,e[4]=g*o-m,e[8]=a*c,e[1]=a*d,e[5]=a*h,e[9]=-o,e[2]=m*o-g,e[6]=_+f*o,e[10]=a*l}else if(t.order==="ZXY"){const f=l*h,m=l*d,g=c*h,_=c*d;e[0]=f-_*o,e[4]=-a*d,e[8]=g+m*o,e[1]=m+g*o,e[5]=a*h,e[9]=_-f*o,e[2]=-a*c,e[6]=o,e[10]=a*l}else if(t.order==="ZYX"){const f=a*h,m=a*d,g=o*h,_=o*d;e[0]=l*h,e[4]=g*c-m,e[8]=f*c+_,e[1]=l*d,e[5]=_*c+f,e[9]=m*c-g,e[2]=-c,e[6]=o*l,e[10]=a*l}else if(t.order==="YZX"){const f=a*l,m=a*c,g=o*l,_=o*c;e[0]=l*h,e[4]=_-f*d,e[8]=g*d+m,e[1]=d,e[5]=a*h,e[9]=-o*h,e[2]=-c*h,e[6]=m*d+g,e[10]=f-_*d}else if(t.order==="XZY"){const f=a*l,m=a*c,g=o*l,_=o*c;e[0]=l*h,e[4]=-d,e[8]=c*h,e[1]=f*d+_,e[5]=a*h,e[9]=m*d-g,e[2]=g*d-m,e[6]=o*h,e[10]=_*d+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(h_,t,u_)}lookAt(t,e,i){const s=this.elements;return Ke.subVectors(t,e),Ke.lengthSq()===0&&(Ke.z=1),Ke.normalize(),ci.crossVectors(i,Ke),ci.lengthSq()===0&&(Math.abs(i.z)===1?Ke.x+=1e-4:Ke.z+=1e-4,Ke.normalize(),ci.crossVectors(i,Ke)),ci.normalize(),_a.crossVectors(Ke,ci),s[0]=ci.x,s[4]=_a.x,s[8]=Ke.x,s[1]=ci.y,s[5]=_a.y,s[9]=Ke.y,s[2]=ci.z,s[6]=_a.z,s[10]=Ke.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){const i=t.elements,s=e.elements,r=this.elements,a=i[0],o=i[4],l=i[8],c=i[12],h=i[1],d=i[5],f=i[9],m=i[13],g=i[2],_=i[6],p=i[10],u=i[14],T=i[3],w=i[7],S=i[11],O=i[15],A=s[0],R=s[4],N=s[8],M=s[12],y=s[1],P=s[5],Y=s[9],H=s[13],$=s[2],J=s[6],W=s[10],et=s[14],G=s[3],at=s[7],ft=s[11],Tt=s[15];return r[0]=a*A+o*y+l*$+c*G,r[4]=a*R+o*P+l*J+c*at,r[8]=a*N+o*Y+l*W+c*ft,r[12]=a*M+o*H+l*et+c*Tt,r[1]=h*A+d*y+f*$+m*G,r[5]=h*R+d*P+f*J+m*at,r[9]=h*N+d*Y+f*W+m*ft,r[13]=h*M+d*H+f*et+m*Tt,r[2]=g*A+_*y+p*$+u*G,r[6]=g*R+_*P+p*J+u*at,r[10]=g*N+_*Y+p*W+u*ft,r[14]=g*M+_*H+p*et+u*Tt,r[3]=T*A+w*y+S*$+O*G,r[7]=T*R+w*P+S*J+O*at,r[11]=T*N+w*Y+S*W+O*ft,r[15]=T*M+w*H+S*et+O*Tt,this}multiplyScalar(t){const e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){const t=this.elements,e=t[0],i=t[4],s=t[8],r=t[12],a=t[1],o=t[5],l=t[9],c=t[13],h=t[2],d=t[6],f=t[10],m=t[14],g=t[3],_=t[7],p=t[11],u=t[15];return g*(+r*l*d-s*c*d-r*o*f+i*c*f+s*o*m-i*l*m)+_*(+e*l*m-e*c*f+r*a*f-s*a*m+s*c*h-r*l*h)+p*(+e*c*d-e*o*m-r*a*d+i*a*m+r*o*h-i*c*h)+u*(-s*o*h-e*l*d+e*o*f+s*a*d-i*a*f+i*l*h)}transpose(){const t=this.elements;let e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){const s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=i),this}invert(){const t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],d=t[9],f=t[10],m=t[11],g=t[12],_=t[13],p=t[14],u=t[15],T=d*p*c-_*f*c+_*l*m-o*p*m-d*l*u+o*f*u,w=g*f*c-h*p*c-g*l*m+a*p*m+h*l*u-a*f*u,S=h*_*c-g*d*c+g*o*m-a*_*m-h*o*u+a*d*u,O=g*d*l-h*_*l-g*o*f+a*_*f+h*o*p-a*d*p,A=e*T+i*w+s*S+r*O;if(A===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const R=1/A;return t[0]=T*R,t[1]=(_*f*r-d*p*r-_*s*m+i*p*m+d*s*u-i*f*u)*R,t[2]=(o*p*r-_*l*r+_*s*c-i*p*c-o*s*u+i*l*u)*R,t[3]=(d*l*r-o*f*r-d*s*c+i*f*c+o*s*m-i*l*m)*R,t[4]=w*R,t[5]=(h*p*r-g*f*r+g*s*m-e*p*m-h*s*u+e*f*u)*R,t[6]=(g*l*r-a*p*r-g*s*c+e*p*c+a*s*u-e*l*u)*R,t[7]=(a*f*r-h*l*r+h*s*c-e*f*c-a*s*m+e*l*m)*R,t[8]=S*R,t[9]=(g*d*r-h*_*r-g*i*m+e*_*m+h*i*u-e*d*u)*R,t[10]=(a*_*r-g*o*r+g*i*c-e*_*c-a*i*u+e*o*u)*R,t[11]=(h*o*r-a*d*r-h*i*c+e*d*c+a*i*m-e*o*m)*R,t[12]=O*R,t[13]=(h*_*s-g*d*s+g*i*f-e*_*f-h*i*p+e*d*p)*R,t[14]=(g*o*s-a*_*s-g*i*l+e*_*l+a*i*p-e*o*p)*R,t[15]=(a*d*s-h*o*s+h*i*l-e*d*l-a*i*f+e*o*f)*R,this}scale(t){const e=this.elements,i=t.x,s=t.y,r=t.z;return e[0]*=i,e[4]*=s,e[8]*=r,e[1]*=i,e[5]*=s,e[9]*=r,e[2]*=i,e[6]*=s,e[10]*=r,e[3]*=i,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){const t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,s))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){const e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){const e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){const e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){const i=Math.cos(e),s=Math.sin(e),r=1-i,a=t.x,o=t.y,l=t.z,c=r*a,h=r*o;return this.set(c*a+i,c*o-s*l,c*l+s*o,0,c*o+s*l,h*o+i,h*l-s*a,0,c*l-s*o,h*l+s*a,r*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,s,r,a){return this.set(1,i,r,0,t,1,a,0,e,s,1,0,0,0,0,1),this}compose(t,e,i){const s=this.elements,r=e._x,a=e._y,o=e._z,l=e._w,c=r+r,h=a+a,d=o+o,f=r*c,m=r*h,g=r*d,_=a*h,p=a*d,u=o*d,T=l*c,w=l*h,S=l*d,O=i.x,A=i.y,R=i.z;return s[0]=(1-(_+u))*O,s[1]=(m+S)*O,s[2]=(g-w)*O,s[3]=0,s[4]=(m-S)*A,s[5]=(1-(f+u))*A,s[6]=(p+T)*A,s[7]=0,s[8]=(g+w)*R,s[9]=(p-T)*R,s[10]=(1-(f+_))*R,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,i){const s=this.elements;let r=ms.set(s[0],s[1],s[2]).length();const a=ms.set(s[4],s[5],s[6]).length(),o=ms.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],mn.copy(this);const c=1/r,h=1/a,d=1/o;return mn.elements[0]*=c,mn.elements[1]*=c,mn.elements[2]*=c,mn.elements[4]*=h,mn.elements[5]*=h,mn.elements[6]*=h,mn.elements[8]*=d,mn.elements[9]*=d,mn.elements[10]*=d,e.setFromRotationMatrix(mn),i.x=r,i.y=a,i.z=o,this}makePerspective(t,e,i,s,r,a,o=Kn){const l=this.elements,c=2*r/(e-t),h=2*r/(i-s),d=(e+t)/(e-t),f=(i+s)/(i-s);let m,g;if(o===Kn)m=-(a+r)/(a-r),g=-2*a*r/(a-r);else if(o===_o)m=-a/(a-r),g=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return l[0]=c,l[4]=0,l[8]=d,l[12]=0,l[1]=0,l[5]=h,l[9]=f,l[13]=0,l[2]=0,l[6]=0,l[10]=m,l[14]=g,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,i,s,r,a,o=Kn){const l=this.elements,c=1/(e-t),h=1/(i-s),d=1/(a-r),f=(e+t)*c,m=(i+s)*h;let g,_;if(o===Kn)g=(a+r)*d,_=-2*d;else if(o===_o)g=r*d,_=-1*d;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return l[0]=2*c,l[4]=0,l[8]=0,l[12]=-f,l[1]=0,l[5]=2*h,l[9]=0,l[13]=-m,l[2]=0,l[6]=0,l[10]=_,l[14]=-g,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){const e=this.elements,i=t.elements;for(let s=0;s<16;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){const i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}}const ms=new F,mn=new oe,h_=new F(0,0,0),u_=new F(1,1,1),ci=new F,_a=new F,Ke=new F,lu=new oe,cu=new es;class On{constructor(t=0,e=0,i=0,s=On.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,s=this._order){return this._x=t,this._y=e,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){const s=t.elements,r=s[0],a=s[4],o=s[8],l=s[1],c=s[5],h=s[9],d=s[2],f=s[6],m=s[10];switch(e){case"XYZ":this._y=Math.asin(We(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,m),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,c),this._z=0);break;case"YXZ":this._x=Math.asin(-We(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,m),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(We(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-d,m),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-We(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(f,m),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(We(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(o,m));break;case"XZY":this._z=Math.asin(-We(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,m),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return lu.makeRotationFromQuaternion(t),this.setFromRotationMatrix(lu,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return cu.setFromEuler(this),this.setFromQuaternion(cu,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}On.DEFAULT_ORDER="XYZ";class Cf{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let d_=0;const hu=new F,gs=new es,Vn=new oe,va=new F,_r=new F,f_=new F,p_=new es,uu=new F(1,0,0),du=new F(0,1,0),fu=new F(0,0,1),pu={type:"added"},m_={type:"removed"},_s={type:"childadded",child:null},jo={type:"childremoved",child:null};class Ne extends is{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:d_++}),this.uuid=Mi(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Ne.DEFAULT_UP.clone();const t=new F,e=new On,i=new es,s=new F(1,1,1);function r(){i.setFromEuler(e,!1)}function a(){e.setFromQuaternion(i,void 0,!1)}e._onChange(r),i._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new oe},normalMatrix:{value:new Bt}}),this.matrix=new oe,this.matrixWorld=new oe,this.matrixAutoUpdate=Ne.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Ne.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Cf,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return gs.setFromAxisAngle(t,e),this.quaternion.multiply(gs),this}rotateOnWorldAxis(t,e){return gs.setFromAxisAngle(t,e),this.quaternion.premultiply(gs),this}rotateX(t){return this.rotateOnAxis(uu,t)}rotateY(t){return this.rotateOnAxis(du,t)}rotateZ(t){return this.rotateOnAxis(fu,t)}translateOnAxis(t,e){return hu.copy(t).applyQuaternion(this.quaternion),this.position.add(hu.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(uu,t)}translateY(t){return this.translateOnAxis(du,t)}translateZ(t){return this.translateOnAxis(fu,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Vn.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?va.copy(t):va.set(t,e,i);const s=this.parent;this.updateWorldMatrix(!0,!1),_r.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Vn.lookAt(_r,va,this.up):Vn.lookAt(va,_r,this.up),this.quaternion.setFromRotationMatrix(Vn),s&&(Vn.extractRotation(s.matrixWorld),gs.setFromRotationMatrix(Vn),this.quaternion.premultiply(gs.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(pu),_s.child=t,this.dispatchEvent(_s),_s.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}const e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(m_),jo.child=t,this.dispatchEvent(jo),jo.child=null),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Vn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Vn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Vn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(pu),_s.child=t,this.dispatchEvent(_s),_s.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,s=this.children.length;i<s;i++){const a=this.children[i].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);const s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(_r,t,f_),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(_r,p_,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);const e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverseVisible(t)}traverseAncestors(t){const e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);const e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e){const i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){const s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){const e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(o=>({boxInitialized:o.boxInitialized,boxMin:o.box.min.toArray(),boxMax:o.box.max.toArray(),sphereInitialized:o.sphereInitialized,sphereRadius:o.sphere.radius,sphereCenter:o.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);const o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){const l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){const d=l[c];r(t.shapes,d)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(t.materials,this.material[l]));s.material=o}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){const l=this.animations[o];s.animations.push(r(t.animations,l))}}if(e){const o=a(t.geometries),l=a(t.materials),c=a(t.textures),h=a(t.images),d=a(t.shapes),f=a(t.skeletons),m=a(t.animations),g=a(t.nodes);o.length>0&&(i.geometries=o),l.length>0&&(i.materials=l),c.length>0&&(i.textures=c),h.length>0&&(i.images=h),d.length>0&&(i.shapes=d),f.length>0&&(i.skeletons=f),m.length>0&&(i.animations=m),g.length>0&&(i.nodes=g)}return i.object=s,i;function a(o){const l=[];for(const c in o){const h=o[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){const s=t.children[i];this.add(s.clone())}return this}}Ne.DEFAULT_UP=new F(0,1,0);Ne.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ne.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const gn=new F,Gn=new F,Zo=new F,Wn=new F,vs=new F,xs=new F,mu=new F,Ko=new F,Jo=new F,Qo=new F,tl=new Se,el=new Se,nl=new Se;class cn{constructor(t=new F,e=new F,i=new F){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,s){s.subVectors(i,e),gn.subVectors(t,e),s.cross(gn);const r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,i,s,r){gn.subVectors(s,e),Gn.subVectors(i,e),Zo.subVectors(t,e);const a=gn.dot(gn),o=gn.dot(Gn),l=gn.dot(Zo),c=Gn.dot(Gn),h=Gn.dot(Zo),d=a*c-o*o;if(d===0)return r.set(0,0,0),null;const f=1/d,m=(c*l-o*h)*f,g=(a*h-o*l)*f;return r.set(1-m-g,g,m)}static containsPoint(t,e,i,s){return this.getBarycoord(t,e,i,s,Wn)===null?!1:Wn.x>=0&&Wn.y>=0&&Wn.x+Wn.y<=1}static getInterpolation(t,e,i,s,r,a,o,l){return this.getBarycoord(t,e,i,s,Wn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Wn.x),l.addScaledVector(a,Wn.y),l.addScaledVector(o,Wn.z),l)}static getInterpolatedAttribute(t,e,i,s,r,a){return tl.setScalar(0),el.setScalar(0),nl.setScalar(0),tl.fromBufferAttribute(t,e),el.fromBufferAttribute(t,i),nl.fromBufferAttribute(t,s),a.setScalar(0),a.addScaledVector(tl,r.x),a.addScaledVector(el,r.y),a.addScaledVector(nl,r.z),a}static isFrontFacing(t,e,i,s){return gn.subVectors(i,e),Gn.subVectors(t,e),gn.cross(Gn).dot(s)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,s){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,i,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return gn.subVectors(this.c,this.b),Gn.subVectors(this.a,this.b),gn.cross(Gn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return cn.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return cn.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,s,r){return cn.getInterpolation(t,this.a,this.b,this.c,e,i,s,r)}containsPoint(t){return cn.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return cn.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){const i=this.a,s=this.b,r=this.c;let a,o;vs.subVectors(s,i),xs.subVectors(r,i),Ko.subVectors(t,i);const l=vs.dot(Ko),c=xs.dot(Ko);if(l<=0&&c<=0)return e.copy(i);Jo.subVectors(t,s);const h=vs.dot(Jo),d=xs.dot(Jo);if(h>=0&&d<=h)return e.copy(s);const f=l*d-h*c;if(f<=0&&l>=0&&h<=0)return a=l/(l-h),e.copy(i).addScaledVector(vs,a);Qo.subVectors(t,r);const m=vs.dot(Qo),g=xs.dot(Qo);if(g>=0&&m<=g)return e.copy(r);const _=m*c-l*g;if(_<=0&&c>=0&&g<=0)return o=c/(c-g),e.copy(i).addScaledVector(xs,o);const p=h*g-m*d;if(p<=0&&d-h>=0&&m-g>=0)return mu.subVectors(r,s),o=(d-h)/(d-h+(m-g)),e.copy(s).addScaledVector(mu,o);const u=1/(p+_+f);return a=_*u,o=f*u,e.copy(i).addScaledVector(vs,a).addScaledVector(xs,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const Rf={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},hi={h:0,s:0,l:0},xa={h:0,s:0,l:0};function il(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}class Kt{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){const s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=on){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,te.toWorkingColorSpace(this,e),this}setRGB(t,e,i,s=te.workingColorSpace){return this.r=t,this.g=e,this.b=i,te.toWorkingColorSpace(this,s),this}setHSL(t,e,i,s=te.workingColorSpace){if(t=Jg(t,1),e=We(e,0,1),i=We(i,0,1),e===0)this.r=this.g=this.b=i;else{const r=i<=.5?i*(1+e):i+e-i*e,a=2*i-r;this.r=il(a,r,t+1/3),this.g=il(a,r,t),this.b=il(a,r,t-1/3)}return te.toWorkingColorSpace(this,s),this}setStyle(t,e=on){function i(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r;const a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){const r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=on){const i=Rf[t.toLowerCase()];return i!==void 0?this.setHex(i,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=ti(t.r),this.g=ti(t.g),this.b=ti(t.b),this}copyLinearToSRGB(t){return this.r=js(t.r),this.g=js(t.g),this.b=js(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=on){return te.fromWorkingColorSpace(ke.copy(this),t),Math.round(We(ke.r*255,0,255))*65536+Math.round(We(ke.g*255,0,255))*256+Math.round(We(ke.b*255,0,255))}getHexString(t=on){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=te.workingColorSpace){te.fromWorkingColorSpace(ke.copy(this),e);const i=ke.r,s=ke.g,r=ke.b,a=Math.max(i,s,r),o=Math.min(i,s,r);let l,c;const h=(o+a)/2;if(o===a)l=0,c=0;else{const d=a-o;switch(c=h<=.5?d/(a+o):d/(2-a-o),a){case i:l=(s-r)/d+(s<r?6:0);break;case s:l=(r-i)/d+2;break;case r:l=(i-s)/d+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=te.workingColorSpace){return te.fromWorkingColorSpace(ke.copy(this),e),t.r=ke.r,t.g=ke.g,t.b=ke.b,t}getStyle(t=on){te.fromWorkingColorSpace(ke.copy(this),t);const e=ke.r,i=ke.g,s=ke.b;return t!==on?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(t,e,i){return this.getHSL(hi),this.setHSL(hi.h+t,hi.s+e,hi.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(hi),t.getHSL(xa);const i=Bo(hi.h,xa.h,e),s=Bo(hi.s,xa.s,e),r=Bo(hi.l,xa.l,e);return this.setHSL(i,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const e=this.r,i=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*i+r[6]*s,this.g=r[1]*e+r[4]*i+r[7]*s,this.b=r[2]*e+r[5]*i+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const ke=new Kt;Kt.NAMES=Rf;let g_=0;class ss extends is{static get type(){return"Material"}get type(){return this.constructor.type}set type(t){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:g_++}),this.uuid=Mi(),this.name="",this.blending=qs,this.side=bi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Gl,this.blendDst=Wl,this.blendEquation=Wi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Kt(0,0,0),this.blendAlpha=0,this.depthFunc=sr,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Qh,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=hs,this.stencilZFail=hs,this.stencilZPass=hs,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const e in t){const i=t[e];if(i===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}const s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[e]=i}}toJSON(t){const e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});const i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==qs&&(i.blending=this.blending),this.side!==bi&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==Gl&&(i.blendSrc=this.blendSrc),this.blendDst!==Wl&&(i.blendDst=this.blendDst),this.blendEquation!==Wi&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==sr&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Qh&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==hs&&(i.stencilFail=this.stencilFail),this.stencilZFail!==hs&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==hs&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){const a=[];for(const o in r){const l=r[o];delete l.metadata,a.push(l)}return a}if(e){const r=s(t.textures),a=s(t.images);r.length>0&&(i.textures=r),a.length>0&&(i.images=a)}return i}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const e=t.clippingPlanes;let i=null;if(e!==null){const s=e.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=e[r].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class Pf extends ss{static get type(){return"MeshBasicMaterial"}constructor(t){super(),this.isMeshBasicMaterial=!0,this.color=new Kt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new On,this.combine=hh,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const be=new F,ya=new Pt;class je{constructor(t,e,i=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=Cc,this.updateRanges=[],this.gpuType=Zn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[i+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)ya.fromBufferAttribute(this,e),ya.applyMatrix3(t),this.setXY(e,ya.x,ya.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)be.fromBufferAttribute(this,e),be.applyMatrix3(t),this.setXYZ(e,be.x,be.y,be.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)be.fromBufferAttribute(this,e),be.applyMatrix4(t),this.setXYZ(e,be.x,be.y,be.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)be.fromBufferAttribute(this,e),be.applyNormalMatrix(t),this.setXYZ(e,be.x,be.y,be.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)be.fromBufferAttribute(this,e),be.transformDirection(t),this.setXYZ(e,be.x,be.y,be.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=Dn(i,this.array)),i}setComponent(t,e,i){return this.normalized&&(i=ce(i,this.array)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=Dn(e,this.array)),e}setX(t,e){return this.normalized&&(e=ce(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=Dn(e,this.array)),e}setY(t,e){return this.normalized&&(e=ce(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=Dn(e,this.array)),e}setZ(t,e){return this.normalized&&(e=ce(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=Dn(e,this.array)),e}setW(t,e){return this.normalized&&(e=ce(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=ce(e,this.array),i=ce(i,this.array)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,s){return t*=this.itemSize,this.normalized&&(e=ce(e,this.array),i=ce(i,this.array),s=ce(s,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this}setXYZW(t,e,i,s,r){return t*=this.itemSize,this.normalized&&(e=ce(e,this.array),i=ce(i,this.array),s=ce(s,this.array),r=ce(r,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Cc&&(t.usage=this.usage),t}}class Lf extends je{constructor(t,e,i){super(new Uint16Array(t),e,i)}}class Df extends je{constructor(t,e,i){super(new Uint32Array(t),e,i)}}class Ei extends je{constructor(t,e,i){super(new Float32Array(t),e,i)}}let __=0;const rn=new oe,sl=new Ne,ys=new F,Je=new aa,vr=new aa,Le=new F;class un extends is{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:__++}),this.uuid=Mi(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(wf(t)?Df:Lf)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){const e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);const i=this.attributes.normal;if(i!==void 0){const r=new Bt().getNormalMatrix(t);i.applyNormalMatrix(r),i.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return rn.makeRotationFromQuaternion(t),this.applyMatrix4(rn),this}rotateX(t){return rn.makeRotationX(t),this.applyMatrix4(rn),this}rotateY(t){return rn.makeRotationY(t),this.applyMatrix4(rn),this}rotateZ(t){return rn.makeRotationZ(t),this.applyMatrix4(rn),this}translate(t,e,i){return rn.makeTranslation(t,e,i),this.applyMatrix4(rn),this}scale(t,e,i){return rn.makeScale(t,e,i),this.applyMatrix4(rn),this}lookAt(t){return sl.lookAt(t),sl.updateMatrix(),this.applyMatrix4(sl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ys).negate(),this.translate(ys.x,ys.y,ys.z),this}setFromPoints(t){const e=this.getAttribute("position");if(e===void 0){const i=[];for(let s=0,r=t.length;s<r;s++){const a=t[s];i.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Ei(i,3))}else{for(let i=0,s=e.count;i<s;i++){const r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new aa);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new F(-1/0,-1/0,-1/0),new F(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,s=e.length;i<s;i++){const r=e[i];Je.setFromBufferAttribute(r),this.morphTargetsRelative?(Le.addVectors(this.boundingBox.min,Je.min),this.boundingBox.expandByPoint(Le),Le.addVectors(this.boundingBox.max,Je.max),this.boundingBox.expandByPoint(Le)):(this.boundingBox.expandByPoint(Je.min),this.boundingBox.expandByPoint(Je.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Do);const t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new F,1/0);return}if(t){const i=this.boundingSphere.center;if(Je.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){const o=e[r];vr.setFromBufferAttribute(o),this.morphTargetsRelative?(Le.addVectors(Je.min,vr.min),Je.expandByPoint(Le),Le.addVectors(Je.max,vr.max),Je.expandByPoint(Le)):(Je.expandByPoint(vr.min),Je.expandByPoint(vr.max))}Je.getCenter(i);let s=0;for(let r=0,a=t.count;r<a;r++)Le.fromBufferAttribute(t,r),s=Math.max(s,i.distanceToSquared(Le));if(e)for(let r=0,a=e.length;r<a;r++){const o=e[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)Le.fromBufferAttribute(o,c),l&&(ys.fromBufferAttribute(t,c),Le.add(ys)),s=Math.max(s,i.distanceToSquared(Le))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const i=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new je(new Float32Array(4*i.count),4));const a=this.getAttribute("tangent"),o=[],l=[];for(let N=0;N<i.count;N++)o[N]=new F,l[N]=new F;const c=new F,h=new F,d=new F,f=new Pt,m=new Pt,g=new Pt,_=new F,p=new F;function u(N,M,y){c.fromBufferAttribute(i,N),h.fromBufferAttribute(i,M),d.fromBufferAttribute(i,y),f.fromBufferAttribute(r,N),m.fromBufferAttribute(r,M),g.fromBufferAttribute(r,y),h.sub(c),d.sub(c),m.sub(f),g.sub(f);const P=1/(m.x*g.y-g.x*m.y);isFinite(P)&&(_.copy(h).multiplyScalar(g.y).addScaledVector(d,-m.y).multiplyScalar(P),p.copy(d).multiplyScalar(m.x).addScaledVector(h,-g.x).multiplyScalar(P),o[N].add(_),o[M].add(_),o[y].add(_),l[N].add(p),l[M].add(p),l[y].add(p))}let T=this.groups;T.length===0&&(T=[{start:0,count:t.count}]);for(let N=0,M=T.length;N<M;++N){const y=T[N],P=y.start,Y=y.count;for(let H=P,$=P+Y;H<$;H+=3)u(t.getX(H+0),t.getX(H+1),t.getX(H+2))}const w=new F,S=new F,O=new F,A=new F;function R(N){O.fromBufferAttribute(s,N),A.copy(O);const M=o[N];w.copy(M),w.sub(O.multiplyScalar(O.dot(M))).normalize(),S.crossVectors(A,M);const P=S.dot(l[N])<0?-1:1;a.setXYZW(N,w.x,w.y,w.z,P)}for(let N=0,M=T.length;N<M;++N){const y=T[N],P=y.start,Y=y.count;for(let H=P,$=P+Y;H<$;H+=3)R(t.getX(H+0)),R(t.getX(H+1)),R(t.getX(H+2))}}computeVertexNormals(){const t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new je(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let f=0,m=i.count;f<m;f++)i.setXYZ(f,0,0,0);const s=new F,r=new F,a=new F,o=new F,l=new F,c=new F,h=new F,d=new F;if(t)for(let f=0,m=t.count;f<m;f+=3){const g=t.getX(f+0),_=t.getX(f+1),p=t.getX(f+2);s.fromBufferAttribute(e,g),r.fromBufferAttribute(e,_),a.fromBufferAttribute(e,p),h.subVectors(a,r),d.subVectors(s,r),h.cross(d),o.fromBufferAttribute(i,g),l.fromBufferAttribute(i,_),c.fromBufferAttribute(i,p),o.add(h),l.add(h),c.add(h),i.setXYZ(g,o.x,o.y,o.z),i.setXYZ(_,l.x,l.y,l.z),i.setXYZ(p,c.x,c.y,c.z)}else for(let f=0,m=e.count;f<m;f+=3)s.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),a.fromBufferAttribute(e,f+2),h.subVectors(a,r),d.subVectors(s,r),h.cross(d),i.setXYZ(f+0,h.x,h.y,h.z),i.setXYZ(f+1,h.x,h.y,h.z),i.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)Le.fromBufferAttribute(t,e),Le.normalize(),t.setXYZ(e,Le.x,Le.y,Le.z)}toNonIndexed(){function t(o,l){const c=o.array,h=o.itemSize,d=o.normalized,f=new c.constructor(l.length*h);let m=0,g=0;for(let _=0,p=l.length;_<p;_++){o.isInterleavedBufferAttribute?m=l[_]*o.data.stride+o.offset:m=l[_]*h;for(let u=0;u<h;u++)f[g++]=c[m++]}return new je(f,h,d)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const e=new un,i=this.index.array,s=this.attributes;for(const o in s){const l=s[o],c=t(l,i);e.setAttribute(o,c)}const r=this.morphAttributes;for(const o in r){const l=[],c=r[o];for(let h=0,d=c.length;h<d;h++){const f=c[h],m=t(f,i);l.push(m)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let o=0,l=a.length;o<l;o++){const c=a[o];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){const t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};const e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});const i=this.attributes;for(const l in i){const c=i[l];t.data.attributes[l]=c.toJSON(t.data)}const s={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],h=[];for(let d=0,f=c.length;d<f;d++){const m=c[d];h.push(m.toJSON(t.data))}h.length>0&&(s[l]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));const o=this.boundingSphere;return o!==null&&(t.data.boundingSphere={center:o.center.toArray(),radius:o.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const e={};this.name=t.name;const i=t.index;i!==null&&this.setIndex(i.clone(e));const s=t.attributes;for(const c in s){const h=s[c];this.setAttribute(c,h.clone(e))}const r=t.morphAttributes;for(const c in r){const h=[],d=r[c];for(let f=0,m=d.length;f<m;f++)h.push(d[f].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;const a=t.groups;for(let c=0,h=a.length;c<h;c++){const d=a[c];this.addGroup(d.start,d.count,d.materialIndex)}const o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());const l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const gu=new oe,Pi=new _h,Sa=new Do,_u=new F,Ma=new F,Ea=new F,ba=new F,rl=new F,wa=new F,vu=new F,Ta=new F;class Un extends Ne{constructor(t=new un,e=new Pf){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){const s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){const o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){const i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,a=i.morphTargetsRelative;e.fromBufferAttribute(s,t);const o=this.morphTargetInfluences;if(r&&o){wa.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const h=o[l],d=r[l];h!==0&&(rl.fromBufferAttribute(d,t),a?wa.addScaledVector(rl,h):wa.addScaledVector(rl.sub(e),h))}e.add(wa)}return e}raycast(t,e){const i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Sa.copy(i.boundingSphere),Sa.applyMatrix4(r),Pi.copy(t.ray).recast(t.near),!(Sa.containsPoint(Pi.origin)===!1&&(Pi.intersectSphere(Sa,_u)===null||Pi.origin.distanceToSquared(_u)>(t.far-t.near)**2))&&(gu.copy(r).invert(),Pi.copy(t.ray).applyMatrix4(gu),!(i.boundingBox!==null&&Pi.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,e,Pi)))}_computeIntersections(t,e,i){let s;const r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,f=r.groups,m=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,_=f.length;g<_;g++){const p=f[g],u=a[p.materialIndex],T=Math.max(p.start,m.start),w=Math.min(o.count,Math.min(p.start+p.count,m.start+m.count));for(let S=T,O=w;S<O;S+=3){const A=o.getX(S),R=o.getX(S+1),N=o.getX(S+2);s=Aa(this,u,t,i,c,h,d,A,R,N),s&&(s.faceIndex=Math.floor(S/3),s.face.materialIndex=p.materialIndex,e.push(s))}}else{const g=Math.max(0,m.start),_=Math.min(o.count,m.start+m.count);for(let p=g,u=_;p<u;p+=3){const T=o.getX(p),w=o.getX(p+1),S=o.getX(p+2);s=Aa(this,a,t,i,c,h,d,T,w,S),s&&(s.faceIndex=Math.floor(p/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(a))for(let g=0,_=f.length;g<_;g++){const p=f[g],u=a[p.materialIndex],T=Math.max(p.start,m.start),w=Math.min(l.count,Math.min(p.start+p.count,m.start+m.count));for(let S=T,O=w;S<O;S+=3){const A=S,R=S+1,N=S+2;s=Aa(this,u,t,i,c,h,d,A,R,N),s&&(s.faceIndex=Math.floor(S/3),s.face.materialIndex=p.materialIndex,e.push(s))}}else{const g=Math.max(0,m.start),_=Math.min(l.count,m.start+m.count);for(let p=g,u=_;p<u;p+=3){const T=p,w=p+1,S=p+2;s=Aa(this,a,t,i,c,h,d,T,w,S),s&&(s.faceIndex=Math.floor(p/3),e.push(s))}}}}function v_(n,t,e,i,s,r,a,o){let l;if(t.side===Ye?l=i.intersectTriangle(a,r,s,!0,o):l=i.intersectTriangle(s,r,a,t.side===bi,o),l===null)return null;Ta.copy(o),Ta.applyMatrix4(n.matrixWorld);const c=e.ray.origin.distanceTo(Ta);return c<e.near||c>e.far?null:{distance:c,point:Ta.clone(),object:n}}function Aa(n,t,e,i,s,r,a,o,l,c){n.getVertexPosition(o,Ma),n.getVertexPosition(l,Ea),n.getVertexPosition(c,ba);const h=v_(n,t,e,i,Ma,Ea,ba,vu);if(h){const d=new F;cn.getBarycoord(vu,Ma,Ea,ba,d),s&&(h.uv=cn.getInterpolatedAttribute(s,o,l,c,d,new Pt)),r&&(h.uv1=cn.getInterpolatedAttribute(r,o,l,c,d,new Pt)),a&&(h.normal=cn.getInterpolatedAttribute(a,o,l,c,d,new F),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));const f={a:o,b:l,c,normal:new F,materialIndex:0};cn.getNormal(Ma,Ea,ba,f.normal),h.face=f,h.barycoord=d}return h}class oa extends un{constructor(t=1,e=1,i=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:i,widthSegments:s,heightSegments:r,depthSegments:a};const o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);const l=[],c=[],h=[],d=[];let f=0,m=0;g("z","y","x",-1,-1,i,e,t,a,r,0),g("z","y","x",1,-1,i,e,-t,a,r,1),g("x","z","y",1,1,t,i,e,s,a,2),g("x","z","y",1,-1,t,i,-e,s,a,3),g("x","y","z",1,-1,t,e,i,s,r,4),g("x","y","z",-1,-1,t,e,-i,s,r,5),this.setIndex(l),this.setAttribute("position",new Ei(c,3)),this.setAttribute("normal",new Ei(h,3)),this.setAttribute("uv",new Ei(d,2));function g(_,p,u,T,w,S,O,A,R,N,M){const y=S/R,P=O/N,Y=S/2,H=O/2,$=A/2,J=R+1,W=N+1;let et=0,G=0;const at=new F;for(let ft=0;ft<W;ft++){const Tt=ft*P-H;for(let Wt=0;Wt<J;Wt++){const ue=Wt*y-Y;at[_]=ue*T,at[p]=Tt*w,at[u]=$,c.push(at.x,at.y,at.z),at[_]=0,at[p]=0,at[u]=A>0?1:-1,h.push(at.x,at.y,at.z),d.push(Wt/R),d.push(1-ft/N),et+=1}}for(let ft=0;ft<N;ft++)for(let Tt=0;Tt<R;Tt++){const Wt=f+Tt+J*ft,ue=f+Tt+J*(ft+1),q=f+(Tt+1)+J*(ft+1),nt=f+(Tt+1)+J*ft;l.push(Wt,ue,nt),l.push(ue,q,nt),G+=6}o.addGroup(m,G,M),m+=G,f+=et}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new oa(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function cr(n){const t={};for(const e in n){t[e]={};for(const i in n[e]){const s=n[e][i];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=s.clone():Array.isArray(s)?t[e][i]=s.slice():t[e][i]=s}}return t}function Ge(n){const t={};for(let e=0;e<n.length;e++){const i=cr(n[e]);for(const s in i)t[s]=i[s]}return t}function x_(n){const t=[];for(let e=0;e<n.length;e++)t.push(n[e].clone());return t}function If(n){const t=n.getRenderTarget();return t===null?n.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:te.workingColorSpace}const y_={clone:cr,merge:Ge};var S_=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,M_=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class wi extends ss{static get type(){return"ShaderMaterial"}constructor(t){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=S_,this.fragmentShader=M_,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=cr(t.uniforms),this.uniformsGroups=x_(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(const s in this.uniforms){const a=this.uniforms[s].value;a&&a.isTexture?e.uniforms[s]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[s]={type:"m4",value:a.toArray()}:e.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;const i={};for(const s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(e.extensions=i),e}}class Uf extends Ne{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new oe,this.projectionMatrix=new oe,this.projectionMatrixInverse=new oe,this.coordinateSystem=Kn}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const ui=new F,xu=new Pt,yu=new Pt;class ln extends Uf{constructor(t=50,e=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const e=.5*this.getFilmHeight()/t;this.fov=Rc*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(eo*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Rc*2*Math.atan(Math.tan(eo*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,i){ui.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(ui.x,ui.y).multiplyScalar(-t/ui.z),ui.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(ui.x,ui.y).multiplyScalar(-t/ui.z)}getViewSize(t,e){return this.getViewBounds(t,xu,yu),e.subVectors(yu,xu)}setViewOffset(t,e,i,s,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let e=t*Math.tan(eo*.5*this.fov)/this.zoom,i=2*e,s=this.aspect*i,r=-.5*s;const a=this.view;if(this.view!==null&&this.view.enabled){const l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/l,e-=a.offsetY*i/c,s*=a.width/l,i*=a.height/c}const o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-i,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}}const Ss=-90,Ms=1;class E_ extends Ne{constructor(t,e,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new ln(Ss,Ms,t,e);s.layers=this.layers,this.add(s);const r=new ln(Ss,Ms,t,e);r.layers=this.layers,this.add(r);const a=new ln(Ss,Ms,t,e);a.layers=this.layers,this.add(a);const o=new ln(Ss,Ms,t,e);o.layers=this.layers,this.add(o);const l=new ln(Ss,Ms,t,e);l.layers=this.layers,this.add(l);const c=new ln(Ss,Ms,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const t=this.coordinateSystem,e=this.children.concat(),[i,s,r,a,o,l]=e;for(const c of e)this.remove(c);if(t===Kn)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===_o)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();const{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[r,a,o,l,c,h]=this.children,d=t.getRenderTarget(),f=t.getActiveCubeFace(),m=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;const _=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,t.setRenderTarget(i,0,s),t.render(e,r),t.setRenderTarget(i,1,s),t.render(e,a),t.setRenderTarget(i,2,s),t.render(e,o),t.setRenderTarget(i,3,s),t.render(e,l),t.setRenderTarget(i,4,s),t.render(e,c),i.texture.generateMipmaps=_,t.setRenderTarget(i,5,s),t.render(e,h),t.setRenderTarget(d,f,m),t.xr.enabled=g,i.texture.needsPMREMUpdate=!0}}class Nf extends Xe{constructor(t,e,i,s,r,a,o,l,c,h){t=t!==void 0?t:[],e=e!==void 0?e:rr,super(t,e,i,s,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class b_ extends ts{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;const i={width:t,height:t,depth:1},s=[i,i,i,i,i,i];this.texture=new Nf(s,e.mapping,e.wrapS,e.wrapT,e.magFilter,e.minFilter,e.format,e.type,e.anisotropy,e.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=e.generateMipmaps!==void 0?e.generateMipmaps:!1,this.texture.minFilter=e.minFilter!==void 0?e.minFilter:xn}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;const i={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new oa(5,5,5),r=new wi({name:"CubemapFromEquirect",uniforms:cr(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:Ye,blending:yi});r.uniforms.tEquirect.value=e;const a=new Un(s,r),o=e.minFilter;return e.minFilter===qi&&(e.minFilter=xn),new E_(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e,i,s){const r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,i,s);t.setRenderTarget(r)}}const al=new F,w_=new F,T_=new Bt;class pi{constructor(t=new F(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,i,s){return this.normal.set(t,e,i),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,i){const s=al.subVectors(i,e).cross(w_.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){const i=t.delta(al),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;const r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(i,r)}intersectsLine(t){const e=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return e<0&&i>0||i<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){const i=e||T_.getNormalMatrix(t),s=this.coplanarPoint(al).applyMatrix4(t),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const Li=new Do,Ca=new F;class vh{constructor(t=new pi,e=new pi,i=new pi,s=new pi,r=new pi,a=new pi){this.planes=[t,e,i,s,r,a]}set(t,e,i,s,r,a){const o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(i),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(t){const e=this.planes;for(let i=0;i<6;i++)e[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,e=Kn){const i=this.planes,s=t.elements,r=s[0],a=s[1],o=s[2],l=s[3],c=s[4],h=s[5],d=s[6],f=s[7],m=s[8],g=s[9],_=s[10],p=s[11],u=s[12],T=s[13],w=s[14],S=s[15];if(i[0].setComponents(l-r,f-c,p-m,S-u).normalize(),i[1].setComponents(l+r,f+c,p+m,S+u).normalize(),i[2].setComponents(l+a,f+h,p+g,S+T).normalize(),i[3].setComponents(l-a,f-h,p-g,S-T).normalize(),i[4].setComponents(l-o,f-d,p-_,S-w).normalize(),e===Kn)i[5].setComponents(l+o,f+d,p+_,S+w).normalize();else if(e===_o)i[5].setComponents(o,d,_,w).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Li.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Li.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Li)}intersectsSprite(t){return Li.center.set(0,0,0),Li.radius=.7071067811865476,Li.applyMatrix4(t.matrixWorld),this.intersectsSphere(Li)}intersectsSphere(t){const e=this.planes,i=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(t){const e=this.planes;for(let i=0;i<6;i++){const s=e[i];if(Ca.x=s.normal.x>0?t.max.x:t.min.x,Ca.y=s.normal.y>0?t.max.y:t.min.y,Ca.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(Ca)<0)return!1}return!0}containsPoint(t){const e=this.planes;for(let i=0;i<6;i++)if(e[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function Ff(){let n=null,t=!1,e=null,i=null;function s(r,a){e(r,a),i=n.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(i=n.requestAnimationFrame(s),t=!0)},stop:function(){n.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){n=r}}}function A_(n){const t=new WeakMap;function e(o,l){const c=o.array,h=o.usage,d=c.byteLength,f=n.createBuffer();n.bindBuffer(l,f),n.bufferData(l,c,h),o.onUploadCallback();let m;if(c instanceof Float32Array)m=n.FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?m=n.HALF_FLOAT:m=n.UNSIGNED_SHORT;else if(c instanceof Int16Array)m=n.SHORT;else if(c instanceof Uint32Array)m=n.UNSIGNED_INT;else if(c instanceof Int32Array)m=n.INT;else if(c instanceof Int8Array)m=n.BYTE;else if(c instanceof Uint8Array)m=n.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)m=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:f,type:m,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:d}}function i(o,l,c){const h=l.array,d=l.updateRanges;if(n.bindBuffer(c,o),d.length===0)n.bufferSubData(c,0,h);else{d.sort((m,g)=>m.start-g.start);let f=0;for(let m=1;m<d.length;m++){const g=d[f],_=d[m];_.start<=g.start+g.count+1?g.count=Math.max(g.count,_.start+_.count-g.start):(++f,d[f]=_)}d.length=f+1;for(let m=0,g=d.length;m<g;m++){const _=d[m];n.bufferSubData(c,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);const l=t.get(o);l&&(n.deleteBuffer(l.buffer),t.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){const h=t.get(o);(!h||h.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}const c=t.get(o);if(c===void 0)t.set(o,e(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(c.buffer,o,l),c.version=o.version}}return{get:s,remove:r,update:a}}class Io extends un{constructor(t=1,e=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:i,heightSegments:s};const r=t/2,a=e/2,o=Math.floor(i),l=Math.floor(s),c=o+1,h=l+1,d=t/o,f=e/l,m=[],g=[],_=[],p=[];for(let u=0;u<h;u++){const T=u*f-a;for(let w=0;w<c;w++){const S=w*d-r;g.push(S,-T,0),_.push(0,0,1),p.push(w/o),p.push(1-u/l)}}for(let u=0;u<l;u++)for(let T=0;T<o;T++){const w=T+c*u,S=T+c*(u+1),O=T+1+c*(u+1),A=T+1+c*u;m.push(w,S,A),m.push(S,O,A)}this.setIndex(m),this.setAttribute("position",new Ei(g,3)),this.setAttribute("normal",new Ei(_,3)),this.setAttribute("uv",new Ei(p,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new Io(t.width,t.height,t.widthSegments,t.heightSegments)}}var C_=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,R_=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,P_=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,L_=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,D_=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,I_=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,U_=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,N_=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,F_=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,O_=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,z_=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,k_=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,B_=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,H_=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,V_=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,G_=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,W_=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,X_=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,$_=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,q_=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Y_=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,j_=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Z_=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,K_=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,J_=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,Q_=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,t0=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,e0=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,n0=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,i0=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,s0="gl_FragColor = linearToOutputTexel( gl_FragColor );",r0=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,a0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,o0=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,l0=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,c0=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,h0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,u0=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,d0=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,f0=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,p0=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,m0=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,g0=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,_0=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,v0=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,x0=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,y0=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,S0=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,M0=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,E0=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,b0=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,w0=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,T0=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,A0=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,C0=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,R0=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,P0=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,L0=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,D0=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,I0=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,U0=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,N0=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,F0=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,O0=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,z0=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,k0=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,B0=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,H0=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,V0=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,G0=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,W0=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,X0=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,$0=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,q0=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Y0=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,j0=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Z0=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,K0=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,J0=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Q0=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,tv=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,ev=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,nv=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,iv=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,sv=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,rv=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,av=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,ov=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,lv=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,cv=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,hv=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,uv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,dv=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,fv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,pv=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,mv=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,gv=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,_v=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,vv=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,xv=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,yv=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Sv=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Mv=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
		
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
		
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		
		#else
		
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Ev=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,bv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,wv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Tv=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const Av=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Cv=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Rv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Pv=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Lv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Dv=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Iv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Uv=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Nv=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Fv=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,Ov=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,zv=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,kv=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Bv=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Hv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Vv=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Gv=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Wv=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Xv=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,$v=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,qv=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Yv=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,jv=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Zv=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Kv=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Jv=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Qv=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,tx=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ex=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,nx=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ix=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,sx=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,rx=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,ax=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Vt={alphahash_fragment:C_,alphahash_pars_fragment:R_,alphamap_fragment:P_,alphamap_pars_fragment:L_,alphatest_fragment:D_,alphatest_pars_fragment:I_,aomap_fragment:U_,aomap_pars_fragment:N_,batching_pars_vertex:F_,batching_vertex:O_,begin_vertex:z_,beginnormal_vertex:k_,bsdfs:B_,iridescence_fragment:H_,bumpmap_pars_fragment:V_,clipping_planes_fragment:G_,clipping_planes_pars_fragment:W_,clipping_planes_pars_vertex:X_,clipping_planes_vertex:$_,color_fragment:q_,color_pars_fragment:Y_,color_pars_vertex:j_,color_vertex:Z_,common:K_,cube_uv_reflection_fragment:J_,defaultnormal_vertex:Q_,displacementmap_pars_vertex:t0,displacementmap_vertex:e0,emissivemap_fragment:n0,emissivemap_pars_fragment:i0,colorspace_fragment:s0,colorspace_pars_fragment:r0,envmap_fragment:a0,envmap_common_pars_fragment:o0,envmap_pars_fragment:l0,envmap_pars_vertex:c0,envmap_physical_pars_fragment:y0,envmap_vertex:h0,fog_vertex:u0,fog_pars_vertex:d0,fog_fragment:f0,fog_pars_fragment:p0,gradientmap_pars_fragment:m0,lightmap_pars_fragment:g0,lights_lambert_fragment:_0,lights_lambert_pars_fragment:v0,lights_pars_begin:x0,lights_toon_fragment:S0,lights_toon_pars_fragment:M0,lights_phong_fragment:E0,lights_phong_pars_fragment:b0,lights_physical_fragment:w0,lights_physical_pars_fragment:T0,lights_fragment_begin:A0,lights_fragment_maps:C0,lights_fragment_end:R0,logdepthbuf_fragment:P0,logdepthbuf_pars_fragment:L0,logdepthbuf_pars_vertex:D0,logdepthbuf_vertex:I0,map_fragment:U0,map_pars_fragment:N0,map_particle_fragment:F0,map_particle_pars_fragment:O0,metalnessmap_fragment:z0,metalnessmap_pars_fragment:k0,morphinstance_vertex:B0,morphcolor_vertex:H0,morphnormal_vertex:V0,morphtarget_pars_vertex:G0,morphtarget_vertex:W0,normal_fragment_begin:X0,normal_fragment_maps:$0,normal_pars_fragment:q0,normal_pars_vertex:Y0,normal_vertex:j0,normalmap_pars_fragment:Z0,clearcoat_normal_fragment_begin:K0,clearcoat_normal_fragment_maps:J0,clearcoat_pars_fragment:Q0,iridescence_pars_fragment:tv,opaque_fragment:ev,packing:nv,premultiplied_alpha_fragment:iv,project_vertex:sv,dithering_fragment:rv,dithering_pars_fragment:av,roughnessmap_fragment:ov,roughnessmap_pars_fragment:lv,shadowmap_pars_fragment:cv,shadowmap_pars_vertex:hv,shadowmap_vertex:uv,shadowmask_pars_fragment:dv,skinbase_vertex:fv,skinning_pars_vertex:pv,skinning_vertex:mv,skinnormal_vertex:gv,specularmap_fragment:_v,specularmap_pars_fragment:vv,tonemapping_fragment:xv,tonemapping_pars_fragment:yv,transmission_fragment:Sv,transmission_pars_fragment:Mv,uv_pars_fragment:Ev,uv_pars_vertex:bv,uv_vertex:wv,worldpos_vertex:Tv,background_vert:Av,background_frag:Cv,backgroundCube_vert:Rv,backgroundCube_frag:Pv,cube_vert:Lv,cube_frag:Dv,depth_vert:Iv,depth_frag:Uv,distanceRGBA_vert:Nv,distanceRGBA_frag:Fv,equirect_vert:Ov,equirect_frag:zv,linedashed_vert:kv,linedashed_frag:Bv,meshbasic_vert:Hv,meshbasic_frag:Vv,meshlambert_vert:Gv,meshlambert_frag:Wv,meshmatcap_vert:Xv,meshmatcap_frag:$v,meshnormal_vert:qv,meshnormal_frag:Yv,meshphong_vert:jv,meshphong_frag:Zv,meshphysical_vert:Kv,meshphysical_frag:Jv,meshtoon_vert:Qv,meshtoon_frag:tx,points_vert:ex,points_frag:nx,shadow_vert:ix,shadow_frag:sx,sprite_vert:rx,sprite_frag:ax},it={common:{diffuse:{value:new Kt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Bt},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Bt}},envmap:{envMap:{value:null},envMapRotation:{value:new Bt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Bt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Bt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Bt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Bt},normalScale:{value:new Pt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Bt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Bt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Bt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Bt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Kt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Kt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0},uvTransform:{value:new Bt}},sprite:{diffuse:{value:new Kt(16777215)},opacity:{value:1},center:{value:new Pt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Bt},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0}}},Rn={basic:{uniforms:Ge([it.common,it.specularmap,it.envmap,it.aomap,it.lightmap,it.fog]),vertexShader:Vt.meshbasic_vert,fragmentShader:Vt.meshbasic_frag},lambert:{uniforms:Ge([it.common,it.specularmap,it.envmap,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.fog,it.lights,{emissive:{value:new Kt(0)}}]),vertexShader:Vt.meshlambert_vert,fragmentShader:Vt.meshlambert_frag},phong:{uniforms:Ge([it.common,it.specularmap,it.envmap,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.fog,it.lights,{emissive:{value:new Kt(0)},specular:{value:new Kt(1118481)},shininess:{value:30}}]),vertexShader:Vt.meshphong_vert,fragmentShader:Vt.meshphong_frag},standard:{uniforms:Ge([it.common,it.envmap,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.roughnessmap,it.metalnessmap,it.fog,it.lights,{emissive:{value:new Kt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Vt.meshphysical_vert,fragmentShader:Vt.meshphysical_frag},toon:{uniforms:Ge([it.common,it.aomap,it.lightmap,it.emissivemap,it.bumpmap,it.normalmap,it.displacementmap,it.gradientmap,it.fog,it.lights,{emissive:{value:new Kt(0)}}]),vertexShader:Vt.meshtoon_vert,fragmentShader:Vt.meshtoon_frag},matcap:{uniforms:Ge([it.common,it.bumpmap,it.normalmap,it.displacementmap,it.fog,{matcap:{value:null}}]),vertexShader:Vt.meshmatcap_vert,fragmentShader:Vt.meshmatcap_frag},points:{uniforms:Ge([it.points,it.fog]),vertexShader:Vt.points_vert,fragmentShader:Vt.points_frag},dashed:{uniforms:Ge([it.common,it.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Vt.linedashed_vert,fragmentShader:Vt.linedashed_frag},depth:{uniforms:Ge([it.common,it.displacementmap]),vertexShader:Vt.depth_vert,fragmentShader:Vt.depth_frag},normal:{uniforms:Ge([it.common,it.bumpmap,it.normalmap,it.displacementmap,{opacity:{value:1}}]),vertexShader:Vt.meshnormal_vert,fragmentShader:Vt.meshnormal_frag},sprite:{uniforms:Ge([it.sprite,it.fog]),vertexShader:Vt.sprite_vert,fragmentShader:Vt.sprite_frag},background:{uniforms:{uvTransform:{value:new Bt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Vt.background_vert,fragmentShader:Vt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Bt}},vertexShader:Vt.backgroundCube_vert,fragmentShader:Vt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Vt.cube_vert,fragmentShader:Vt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Vt.equirect_vert,fragmentShader:Vt.equirect_frag},distanceRGBA:{uniforms:Ge([it.common,it.displacementmap,{referencePosition:{value:new F},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Vt.distanceRGBA_vert,fragmentShader:Vt.distanceRGBA_frag},shadow:{uniforms:Ge([it.lights,it.fog,{color:{value:new Kt(0)},opacity:{value:1}}]),vertexShader:Vt.shadow_vert,fragmentShader:Vt.shadow_frag}};Rn.physical={uniforms:Ge([Rn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Bt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Bt},clearcoatNormalScale:{value:new Pt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Bt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Bt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Bt},sheen:{value:0},sheenColor:{value:new Kt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Bt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Bt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Bt},transmissionSamplerSize:{value:new Pt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Bt},attenuationDistance:{value:0},attenuationColor:{value:new Kt(0)},specularColor:{value:new Kt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Bt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Bt},anisotropyVector:{value:new Pt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Bt}}]),vertexShader:Vt.meshphysical_vert,fragmentShader:Vt.meshphysical_frag};const Ra={r:0,b:0,g:0},Di=new On,ox=new oe;function lx(n,t,e,i,s,r,a){const o=new Kt(0);let l=r===!0?0:1,c,h,d=null,f=0,m=null;function g(T){let w=T.isScene===!0?T.background:null;return w&&w.isTexture&&(w=(T.backgroundBlurriness>0?e:t).get(w)),w}function _(T){let w=!1;const S=g(T);S===null?u(o,l):S&&S.isColor&&(u(S,1),w=!0);const O=n.xr.getEnvironmentBlendMode();O==="additive"?i.buffers.color.setClear(0,0,0,1,a):O==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,a),(n.autoClear||w)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function p(T,w){const S=g(w);S&&(S.isCubeTexture||S.mapping===Po)?(h===void 0&&(h=new Un(new oa(1,1,1),new wi({name:"BackgroundCubeMaterial",uniforms:cr(Rn.backgroundCube.uniforms),vertexShader:Rn.backgroundCube.vertexShader,fragmentShader:Rn.backgroundCube.fragmentShader,side:Ye,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(O,A,R){this.matrixWorld.copyPosition(R.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),Di.copy(w.backgroundRotation),Di.x*=-1,Di.y*=-1,Di.z*=-1,S.isCubeTexture&&S.isRenderTargetTexture===!1&&(Di.y*=-1,Di.z*=-1),h.material.uniforms.envMap.value=S,h.material.uniforms.flipEnvMap.value=S.isCubeTexture&&S.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=w.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(ox.makeRotationFromEuler(Di)),h.material.toneMapped=te.getTransfer(S.colorSpace)!==le,(d!==S||f!==S.version||m!==n.toneMapping)&&(h.material.needsUpdate=!0,d=S,f=S.version,m=n.toneMapping),h.layers.enableAll(),T.unshift(h,h.geometry,h.material,0,0,null)):S&&S.isTexture&&(c===void 0&&(c=new Un(new Io(2,2),new wi({name:"BackgroundMaterial",uniforms:cr(Rn.background.uniforms),vertexShader:Rn.background.vertexShader,fragmentShader:Rn.background.fragmentShader,side:bi,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(c)),c.material.uniforms.t2D.value=S,c.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,c.material.toneMapped=te.getTransfer(S.colorSpace)!==le,S.matrixAutoUpdate===!0&&S.updateMatrix(),c.material.uniforms.uvTransform.value.copy(S.matrix),(d!==S||f!==S.version||m!==n.toneMapping)&&(c.material.needsUpdate=!0,d=S,f=S.version,m=n.toneMapping),c.layers.enableAll(),T.unshift(c,c.geometry,c.material,0,0,null))}function u(T,w){T.getRGB(Ra,If(n)),i.buffers.color.setClear(Ra.r,Ra.g,Ra.b,w,a)}return{getClearColor:function(){return o},setClearColor:function(T,w=1){o.set(T),l=w,u(o,l)},getClearAlpha:function(){return l},setClearAlpha:function(T){l=T,u(o,l)},render:_,addToRenderList:p}}function cx(n,t){const e=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},s=f(null);let r=s,a=!1;function o(y,P,Y,H,$){let J=!1;const W=d(H,Y,P);r!==W&&(r=W,c(r.object)),J=m(y,H,Y,$),J&&g(y,H,Y,$),$!==null&&t.update($,n.ELEMENT_ARRAY_BUFFER),(J||a)&&(a=!1,S(y,P,Y,H),$!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,t.get($).buffer))}function l(){return n.createVertexArray()}function c(y){return n.bindVertexArray(y)}function h(y){return n.deleteVertexArray(y)}function d(y,P,Y){const H=Y.wireframe===!0;let $=i[y.id];$===void 0&&($={},i[y.id]=$);let J=$[P.id];J===void 0&&(J={},$[P.id]=J);let W=J[H];return W===void 0&&(W=f(l()),J[H]=W),W}function f(y){const P=[],Y=[],H=[];for(let $=0;$<e;$++)P[$]=0,Y[$]=0,H[$]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:P,enabledAttributes:Y,attributeDivisors:H,object:y,attributes:{},index:null}}function m(y,P,Y,H){const $=r.attributes,J=P.attributes;let W=0;const et=Y.getAttributes();for(const G in et)if(et[G].location>=0){const ft=$[G];let Tt=J[G];if(Tt===void 0&&(G==="instanceMatrix"&&y.instanceMatrix&&(Tt=y.instanceMatrix),G==="instanceColor"&&y.instanceColor&&(Tt=y.instanceColor)),ft===void 0||ft.attribute!==Tt||Tt&&ft.data!==Tt.data)return!0;W++}return r.attributesNum!==W||r.index!==H}function g(y,P,Y,H){const $={},J=P.attributes;let W=0;const et=Y.getAttributes();for(const G in et)if(et[G].location>=0){let ft=J[G];ft===void 0&&(G==="instanceMatrix"&&y.instanceMatrix&&(ft=y.instanceMatrix),G==="instanceColor"&&y.instanceColor&&(ft=y.instanceColor));const Tt={};Tt.attribute=ft,ft&&ft.data&&(Tt.data=ft.data),$[G]=Tt,W++}r.attributes=$,r.attributesNum=W,r.index=H}function _(){const y=r.newAttributes;for(let P=0,Y=y.length;P<Y;P++)y[P]=0}function p(y){u(y,0)}function u(y,P){const Y=r.newAttributes,H=r.enabledAttributes,$=r.attributeDivisors;Y[y]=1,H[y]===0&&(n.enableVertexAttribArray(y),H[y]=1),$[y]!==P&&(n.vertexAttribDivisor(y,P),$[y]=P)}function T(){const y=r.newAttributes,P=r.enabledAttributes;for(let Y=0,H=P.length;Y<H;Y++)P[Y]!==y[Y]&&(n.disableVertexAttribArray(Y),P[Y]=0)}function w(y,P,Y,H,$,J,W){W===!0?n.vertexAttribIPointer(y,P,Y,$,J):n.vertexAttribPointer(y,P,Y,H,$,J)}function S(y,P,Y,H){_();const $=H.attributes,J=Y.getAttributes(),W=P.defaultAttributeValues;for(const et in J){const G=J[et];if(G.location>=0){let at=$[et];if(at===void 0&&(et==="instanceMatrix"&&y.instanceMatrix&&(at=y.instanceMatrix),et==="instanceColor"&&y.instanceColor&&(at=y.instanceColor)),at!==void 0){const ft=at.normalized,Tt=at.itemSize,Wt=t.get(at);if(Wt===void 0)continue;const ue=Wt.buffer,q=Wt.type,nt=Wt.bytesPerElement,Mt=q===n.INT||q===n.UNSIGNED_INT||at.gpuType===uh;if(at.isInterleavedBufferAttribute){const ot=at.data,It=ot.stride,Ot=at.offset;if(ot.isInstancedInterleavedBuffer){for(let Xt=0;Xt<G.locationSize;Xt++)u(G.location+Xt,ot.meshPerAttribute);y.isInstancedMesh!==!0&&H._maxInstanceCount===void 0&&(H._maxInstanceCount=ot.meshPerAttribute*ot.count)}else for(let Xt=0;Xt<G.locationSize;Xt++)p(G.location+Xt);n.bindBuffer(n.ARRAY_BUFFER,ue);for(let Xt=0;Xt<G.locationSize;Xt++)w(G.location+Xt,Tt/G.locationSize,q,ft,It*nt,(Ot+Tt/G.locationSize*Xt)*nt,Mt)}else{if(at.isInstancedBufferAttribute){for(let ot=0;ot<G.locationSize;ot++)u(G.location+ot,at.meshPerAttribute);y.isInstancedMesh!==!0&&H._maxInstanceCount===void 0&&(H._maxInstanceCount=at.meshPerAttribute*at.count)}else for(let ot=0;ot<G.locationSize;ot++)p(G.location+ot);n.bindBuffer(n.ARRAY_BUFFER,ue);for(let ot=0;ot<G.locationSize;ot++)w(G.location+ot,Tt/G.locationSize,q,ft,Tt*nt,Tt/G.locationSize*ot*nt,Mt)}}else if(W!==void 0){const ft=W[et];if(ft!==void 0)switch(ft.length){case 2:n.vertexAttrib2fv(G.location,ft);break;case 3:n.vertexAttrib3fv(G.location,ft);break;case 4:n.vertexAttrib4fv(G.location,ft);break;default:n.vertexAttrib1fv(G.location,ft)}}}}T()}function O(){N();for(const y in i){const P=i[y];for(const Y in P){const H=P[Y];for(const $ in H)h(H[$].object),delete H[$];delete P[Y]}delete i[y]}}function A(y){if(i[y.id]===void 0)return;const P=i[y.id];for(const Y in P){const H=P[Y];for(const $ in H)h(H[$].object),delete H[$];delete P[Y]}delete i[y.id]}function R(y){for(const P in i){const Y=i[P];if(Y[y.id]===void 0)continue;const H=Y[y.id];for(const $ in H)h(H[$].object),delete H[$];delete Y[y.id]}}function N(){M(),a=!0,r!==s&&(r=s,c(r.object))}function M(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:N,resetDefaultState:M,dispose:O,releaseStatesOfGeometry:A,releaseStatesOfProgram:R,initAttributes:_,enableAttribute:p,disableUnusedAttributes:T}}function hx(n,t,e){let i;function s(c){i=c}function r(c,h){n.drawArrays(i,c,h),e.update(h,i,1)}function a(c,h,d){d!==0&&(n.drawArraysInstanced(i,c,h,d),e.update(h,i,d))}function o(c,h,d){if(d===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,c,0,h,0,d);let m=0;for(let g=0;g<d;g++)m+=h[g];e.update(m,i,1)}function l(c,h,d,f){if(d===0)return;const m=t.get("WEBGL_multi_draw");if(m===null)for(let g=0;g<c.length;g++)a(c[g],h[g],f[g]);else{m.multiDrawArraysInstancedWEBGL(i,c,0,h,0,f,0,d);let g=0;for(let _=0;_<d;_++)g+=h[_]*f[_];e.update(g,i,1)}}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o,this.renderMultiDrawInstances=l}function ux(n,t,e,i){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){const R=t.get("EXT_texture_filter_anisotropic");s=n.getParameter(R.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(R){return!(R!==yn&&i.convert(R)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(R){const N=R===ra&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(R!==ei&&i.convert(R)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&R!==Zn&&!N)}function l(R){if(R==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";R="mediump"}return R==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp";const h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);const d=e.logarithmicDepthBuffer===!0,f=e.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),m=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),g=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=n.getParameter(n.MAX_TEXTURE_SIZE),p=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),u=n.getParameter(n.MAX_VERTEX_ATTRIBS),T=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),w=n.getParameter(n.MAX_VARYING_VECTORS),S=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),O=g>0,A=n.getParameter(n.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:d,reverseDepthBuffer:f,maxTextures:m,maxVertexTextures:g,maxTextureSize:_,maxCubemapSize:p,maxAttributes:u,maxVertexUniforms:T,maxVaryings:w,maxFragmentUniforms:S,vertexTextures:O,maxSamples:A}}function dx(n){const t=this;let e=null,i=0,s=!1,r=!1;const a=new pi,o=new Bt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(d,f){const m=d.length!==0||f||i!==0||s;return s=f,i=d.length,m},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,f){e=h(d,f,0)},this.setState=function(d,f,m){const g=d.clippingPlanes,_=d.clipIntersection,p=d.clipShadows,u=n.get(d);if(!s||g===null||g.length===0||r&&!p)r?h(null):c();else{const T=r?0:i,w=T*4;let S=u.clippingState||null;l.value=S,S=h(g,f,w,m);for(let O=0;O!==w;++O)S[O]=e[O];u.clippingState=S,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=T}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function h(d,f,m,g){const _=d!==null?d.length:0;let p=null;if(_!==0){if(p=l.value,g!==!0||p===null){const u=m+_*4,T=f.matrixWorldInverse;o.getNormalMatrix(T),(p===null||p.length<u)&&(p=new Float32Array(u));for(let w=0,S=m;w!==_;++w,S+=4)a.copy(d[w]).applyMatrix4(T,o),a.normal.toArray(p,S),p[S+3]=a.constant}l.value=p,l.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,p}}function fx(n){let t=new WeakMap;function e(a,o){return o===Jl?a.mapping=rr:o===Ql&&(a.mapping=ar),a}function i(a){if(a&&a.isTexture){const o=a.mapping;if(o===Jl||o===Ql)if(t.has(a)){const l=t.get(a).texture;return e(l,a.mapping)}else{const l=a.image;if(l&&l.height>0){const c=new b_(l.height);return c.fromEquirectangularTexture(n,a),t.set(a,c),a.addEventListener("dispose",s),e(c.texture,a.mapping)}else return null}}return a}function s(a){const o=a.target;o.removeEventListener("dispose",s);const l=t.get(o);l!==void 0&&(t.delete(o),l.dispose())}function r(){t=new WeakMap}return{get:i,dispose:r}}class Of extends Uf{constructor(t=-1,e=1,i=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=i,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,i,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let r=i-t,a=i+t,o=s+e,l=s-e;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}}const Os=4,Su=[.125,.215,.35,.446,.526,.582],Xi=20,ol=new Of,Mu=new Kt;let ll=null,cl=0,hl=0,ul=!1;const Bi=(1+Math.sqrt(5))/2,Es=1/Bi,Eu=[new F(-Bi,Es,0),new F(Bi,Es,0),new F(-Es,0,Bi),new F(Es,0,Bi),new F(0,Bi,-Es),new F(0,Bi,Es),new F(-1,1,-1),new F(1,1,-1),new F(-1,1,1),new F(1,1,1)];class bu{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,i=.1,s=100){ll=this._renderer.getRenderTarget(),cl=this._renderer.getActiveCubeFace(),hl=this._renderer.getActiveMipmapLevel(),ul=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(t,i,s,r),e>0&&this._blur(r,0,0,e),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Au(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Tu(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(ll,cl,hl),this._renderer.xr.enabled=ul,t.scissorTest=!1,Pa(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===rr||t.mapping===ar?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),ll=this._renderer.getRenderTarget(),cl=this._renderer.getActiveCubeFace(),hl=this._renderer.getActiveMipmapLevel(),ul=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const i=e||this._allocateTargets();return this._textureToCubeUV(t,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,i={magFilter:xn,minFilter:xn,generateMipmaps:!1,type:ra,format:yn,colorSpace:hr,depthBuffer:!1},s=wu(t,e,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=wu(t,e,i);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=px(r)),this._blurMaterial=mx(r,t,e)}return s}_compileMaterial(t){const e=new Un(this._lodPlanes[0],t);this._renderer.compile(e,ol)}_sceneToCubeUV(t,e,i,s){const o=new ln(90,1,e,i),l=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],h=this._renderer,d=h.autoClear,f=h.toneMapping;h.getClearColor(Mu),h.toneMapping=Si,h.autoClear=!1;const m=new Pf({name:"PMREM.Background",side:Ye,depthWrite:!1,depthTest:!1}),g=new Un(new oa,m);let _=!1;const p=t.background;p?p.isColor&&(m.color.copy(p),t.background=null,_=!0):(m.color.copy(Mu),_=!0);for(let u=0;u<6;u++){const T=u%3;T===0?(o.up.set(0,l[u],0),o.lookAt(c[u],0,0)):T===1?(o.up.set(0,0,l[u]),o.lookAt(0,c[u],0)):(o.up.set(0,l[u],0),o.lookAt(0,0,c[u]));const w=this._cubeSize;Pa(s,T*w,u>2?w:0,w,w),h.setRenderTarget(s),_&&h.render(g,o),h.render(t,o)}g.geometry.dispose(),g.material.dispose(),h.toneMapping=f,h.autoClear=d,t.background=p}_textureToCubeUV(t,e){const i=this._renderer,s=t.mapping===rr||t.mapping===ar;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Au()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Tu());const r=s?this._cubemapMaterial:this._equirectMaterial,a=new Un(this._lodPlanes[0],r),o=r.uniforms;o.envMap.value=t;const l=this._cubeSize;Pa(e,0,0,3*l,2*l),i.setRenderTarget(e),i.render(a,ol)}_applyPMREM(t){const e=this._renderer,i=e.autoClear;e.autoClear=!1;const s=this._lodPlanes.length;for(let r=1;r<s;r++){const a=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),o=Eu[(s-r-1)%Eu.length];this._blur(t,r-1,r,a,o)}e.autoClear=i}_blur(t,e,i,s,r){const a=this._pingPongRenderTarget;this._halfBlur(t,a,e,i,s,"latitudinal",r),this._halfBlur(a,t,i,i,s,"longitudinal",r)}_halfBlur(t,e,i,s,r,a,o){const l=this._renderer,c=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const h=3,d=new Un(this._lodPlanes[s],c),f=c.uniforms,m=this._sizeLods[i]-1,g=isFinite(r)?Math.PI/(2*m):2*Math.PI/(2*Xi-1),_=r/g,p=isFinite(r)?1+Math.floor(h*_):Xi;p>Xi&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${p} samples when the maximum is set to ${Xi}`);const u=[];let T=0;for(let R=0;R<Xi;++R){const N=R/_,M=Math.exp(-N*N/2);u.push(M),R===0?T+=M:R<p&&(T+=2*M)}for(let R=0;R<u.length;R++)u[R]=u[R]/T;f.envMap.value=t.texture,f.samples.value=p,f.weights.value=u,f.latitudinal.value=a==="latitudinal",o&&(f.poleAxis.value=o);const{_lodMax:w}=this;f.dTheta.value=g,f.mipInt.value=w-i;const S=this._sizeLods[s],O=3*S*(s>w-Os?s-w+Os:0),A=4*(this._cubeSize-S);Pa(e,O,A,3*S,2*S),l.setRenderTarget(e),l.render(d,ol)}}function px(n){const t=[],e=[],i=[];let s=n;const r=n-Os+1+Su.length;for(let a=0;a<r;a++){const o=Math.pow(2,s);e.push(o);let l=1/o;a>n-Os?l=Su[a-n+Os-1]:a===0&&(l=0),i.push(l);const c=1/(o-2),h=-c,d=1+c,f=[h,h,d,h,d,d,h,h,d,d,h,d],m=6,g=6,_=3,p=2,u=1,T=new Float32Array(_*g*m),w=new Float32Array(p*g*m),S=new Float32Array(u*g*m);for(let A=0;A<m;A++){const R=A%3*2/3-1,N=A>2?0:-1,M=[R,N,0,R+2/3,N,0,R+2/3,N+1,0,R,N,0,R+2/3,N+1,0,R,N+1,0];T.set(M,_*g*A),w.set(f,p*g*A);const y=[A,A,A,A,A,A];S.set(y,u*g*A)}const O=new un;O.setAttribute("position",new je(T,_)),O.setAttribute("uv",new je(w,p)),O.setAttribute("faceIndex",new je(S,u)),t.push(O),s>Os&&s--}return{lodPlanes:t,sizeLods:e,sigmas:i}}function wu(n,t,e){const i=new ts(n,t,e);return i.texture.mapping=Po,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Pa(n,t,e,i,s){n.viewport.set(t,e,i,s),n.scissor.set(t,e,i,s)}function mx(n,t,e){const i=new Float32Array(Xi),s=new F(0,1,0);return new wi({name:"SphericalGaussianBlur",defines:{n:Xi,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${n}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:xh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:yi,depthTest:!1,depthWrite:!1})}function Tu(){return new wi({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:xh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:yi,depthTest:!1,depthWrite:!1})}function Au(){return new wi({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:xh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:yi,depthTest:!1,depthWrite:!1})}function xh(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function gx(n){let t=new WeakMap,e=null;function i(o){if(o&&o.isTexture){const l=o.mapping,c=l===Jl||l===Ql,h=l===rr||l===ar;if(c||h){let d=t.get(o);const f=d!==void 0?d.texture.pmremVersion:0;if(o.isRenderTargetTexture&&o.pmremVersion!==f)return e===null&&(e=new bu(n)),d=c?e.fromEquirectangular(o,d):e.fromCubemap(o,d),d.texture.pmremVersion=o.pmremVersion,t.set(o,d),d.texture;if(d!==void 0)return d.texture;{const m=o.image;return c&&m&&m.height>0||h&&m&&s(m)?(e===null&&(e=new bu(n)),d=c?e.fromEquirectangular(o):e.fromCubemap(o),d.texture.pmremVersion=o.pmremVersion,t.set(o,d),o.addEventListener("dispose",r),d.texture):null}}}return o}function s(o){let l=0;const c=6;for(let h=0;h<c;h++)o[h]!==void 0&&l++;return l===c}function r(o){const l=o.target;l.removeEventListener("dispose",r);const c=t.get(l);c!==void 0&&(t.delete(l),c.dispose())}function a(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:i,dispose:a}}function _x(n){const t={};function e(i){if(t[i]!==void 0)return t[i];let s;switch(i){case"WEBGL_depth_texture":s=n.getExtension("WEBGL_depth_texture")||n.getExtension("MOZ_WEBGL_depth_texture")||n.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=n.getExtension("EXT_texture_filter_anisotropic")||n.getExtension("MOZ_EXT_texture_filter_anisotropic")||n.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=n.getExtension("WEBGL_compressed_texture_s3tc")||n.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=n.getExtension("WEBGL_compressed_texture_pvrtc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=n.getExtension(i)}return t[i]=s,s}return{has:function(i){return e(i)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(i){const s=e(i);return s===null&&Rr("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function vx(n,t,e,i){const s={},r=new WeakMap;function a(d){const f=d.target;f.index!==null&&t.remove(f.index);for(const g in f.attributes)t.remove(f.attributes[g]);for(const g in f.morphAttributes){const _=f.morphAttributes[g];for(let p=0,u=_.length;p<u;p++)t.remove(_[p])}f.removeEventListener("dispose",a),delete s[f.id];const m=r.get(f);m&&(t.remove(m),r.delete(f)),i.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,e.memory.geometries--}function o(d,f){return s[f.id]===!0||(f.addEventListener("dispose",a),s[f.id]=!0,e.memory.geometries++),f}function l(d){const f=d.attributes;for(const g in f)t.update(f[g],n.ARRAY_BUFFER);const m=d.morphAttributes;for(const g in m){const _=m[g];for(let p=0,u=_.length;p<u;p++)t.update(_[p],n.ARRAY_BUFFER)}}function c(d){const f=[],m=d.index,g=d.attributes.position;let _=0;if(m!==null){const T=m.array;_=m.version;for(let w=0,S=T.length;w<S;w+=3){const O=T[w+0],A=T[w+1],R=T[w+2];f.push(O,A,A,R,R,O)}}else if(g!==void 0){const T=g.array;_=g.version;for(let w=0,S=T.length/3-1;w<S;w+=3){const O=w+0,A=w+1,R=w+2;f.push(O,A,A,R,R,O)}}else return;const p=new(wf(f)?Df:Lf)(f,1);p.version=_;const u=r.get(d);u&&t.remove(u),r.set(d,p)}function h(d){const f=r.get(d);if(f){const m=d.index;m!==null&&f.version<m.version&&c(d)}else c(d);return r.get(d)}return{get:o,update:l,getWireframeAttribute:h}}function xx(n,t,e){let i;function s(f){i=f}let r,a;function o(f){r=f.type,a=f.bytesPerElement}function l(f,m){n.drawElements(i,m,r,f*a),e.update(m,i,1)}function c(f,m,g){g!==0&&(n.drawElementsInstanced(i,m,r,f*a,g),e.update(m,i,g))}function h(f,m,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,m,0,r,f,0,g);let p=0;for(let u=0;u<g;u++)p+=m[u];e.update(p,i,1)}function d(f,m,g,_){if(g===0)return;const p=t.get("WEBGL_multi_draw");if(p===null)for(let u=0;u<f.length;u++)c(f[u]/a,m[u],_[u]);else{p.multiDrawElementsInstancedWEBGL(i,m,0,r,f,0,_,0,g);let u=0;for(let T=0;T<g;T++)u+=m[T]*_[T];e.update(u,i,1)}}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=d}function yx(n){const t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,a,o){switch(e.calls++,a){case n.TRIANGLES:e.triangles+=o*(r/3);break;case n.LINES:e.lines+=o*(r/2);break;case n.LINE_STRIP:e.lines+=o*(r-1);break;case n.LINE_LOOP:e.lines+=o*r;break;case n.POINTS:e.points+=o*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",a);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:i}}function Sx(n,t,e){const i=new WeakMap,s=new Se;function r(a,o,l){const c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,d=h!==void 0?h.length:0;let f=i.get(o);if(f===void 0||f.count!==d){let M=function(){R.dispose(),i.delete(o),o.removeEventListener("dispose",M)};f!==void 0&&f.texture.dispose();const m=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,_=o.morphAttributes.color!==void 0,p=o.morphAttributes.position||[],u=o.morphAttributes.normal||[],T=o.morphAttributes.color||[];let w=0;m===!0&&(w=1),g===!0&&(w=2),_===!0&&(w=3);let S=o.attributes.position.count*w,O=1;S>t.maxTextureSize&&(O=Math.ceil(S/t.maxTextureSize),S=t.maxTextureSize);const A=new Float32Array(S*O*4*d),R=new Af(A,S,O,d);R.type=Zn,R.needsUpdate=!0;const N=w*4;for(let y=0;y<d;y++){const P=p[y],Y=u[y],H=T[y],$=S*O*4*y;for(let J=0;J<P.count;J++){const W=J*N;m===!0&&(s.fromBufferAttribute(P,J),A[$+W+0]=s.x,A[$+W+1]=s.y,A[$+W+2]=s.z,A[$+W+3]=0),g===!0&&(s.fromBufferAttribute(Y,J),A[$+W+4]=s.x,A[$+W+5]=s.y,A[$+W+6]=s.z,A[$+W+7]=0),_===!0&&(s.fromBufferAttribute(H,J),A[$+W+8]=s.x,A[$+W+9]=s.y,A[$+W+10]=s.z,A[$+W+11]=H.itemSize===4?s.w:1)}}f={count:d,texture:R,size:new Pt(S,O)},i.set(o,f),o.addEventListener("dispose",M)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(n,"morphTexture",a.morphTexture,e);else{let m=0;for(let _=0;_<c.length;_++)m+=c[_];const g=o.morphTargetsRelative?1:1-m;l.getUniforms().setValue(n,"morphTargetBaseInfluence",g),l.getUniforms().setValue(n,"morphTargetInfluences",c)}l.getUniforms().setValue(n,"morphTargetsTexture",f.texture,e),l.getUniforms().setValue(n,"morphTargetsTextureSize",f.size)}return{update:r}}function Mx(n,t,e,i){let s=new WeakMap;function r(l){const c=i.render.frame,h=l.geometry,d=t.get(l,h);if(s.get(d)!==c&&(t.update(d),s.set(d,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",o)===!1&&l.addEventListener("dispose",o),s.get(l)!==c&&(e.update(l.instanceMatrix,n.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,n.ARRAY_BUFFER),s.set(l,c))),l.isSkinnedMesh){const f=l.skeleton;s.get(f)!==c&&(f.update(),s.set(f,c))}return d}function a(){s=new WeakMap}function o(l){const c=l.target;c.removeEventListener("dispose",o),e.remove(c.instanceMatrix),c.instanceColor!==null&&e.remove(c.instanceColor)}return{update:r,dispose:a}}class zf extends Xe{constructor(t,e,i,s,r,a,o,l,c,h=Ys){if(h!==Ys&&h!==lr)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&h===Ys&&(i=Qi),i===void 0&&h===lr&&(i=or),super(null,s,r,a,o,l,h,i,c),this.isDepthTexture=!0,this.image={width:t,height:e},this.magFilter=o!==void 0?o:Mn,this.minFilter=l!==void 0?l:Mn,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){const e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}}const kf=new Xe,Cu=new zf(1,1),Bf=new Af,Hf=new l_,Vf=new Nf,Ru=[],Pu=[],Lu=new Float32Array(16),Du=new Float32Array(9),Iu=new Float32Array(4);function ur(n,t,e){const i=n[0];if(i<=0||i>0)return n;const s=t*e;let r=Ru[s];if(r===void 0&&(r=new Float32Array(s),Ru[s]=r),t!==0){i.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,n[a].toArray(r,o)}return r}function Re(n,t){if(n.length!==t.length)return!1;for(let e=0,i=n.length;e<i;e++)if(n[e]!==t[e])return!1;return!0}function Pe(n,t){for(let e=0,i=t.length;e<i;e++)n[e]=t[e]}function Uo(n,t){let e=Pu[t];e===void 0&&(e=new Int32Array(t),Pu[t]=e);for(let i=0;i!==t;++i)e[i]=n.allocateTextureUnit();return e}function Ex(n,t){const e=this.cache;e[0]!==t&&(n.uniform1f(this.addr,t),e[0]=t)}function bx(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Re(e,t))return;n.uniform2fv(this.addr,t),Pe(e,t)}}function wx(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(n.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Re(e,t))return;n.uniform3fv(this.addr,t),Pe(e,t)}}function Tx(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Re(e,t))return;n.uniform4fv(this.addr,t),Pe(e,t)}}function Ax(n,t){const e=this.cache,i=t.elements;if(i===void 0){if(Re(e,t))return;n.uniformMatrix2fv(this.addr,!1,t),Pe(e,t)}else{if(Re(e,i))return;Iu.set(i),n.uniformMatrix2fv(this.addr,!1,Iu),Pe(e,i)}}function Cx(n,t){const e=this.cache,i=t.elements;if(i===void 0){if(Re(e,t))return;n.uniformMatrix3fv(this.addr,!1,t),Pe(e,t)}else{if(Re(e,i))return;Du.set(i),n.uniformMatrix3fv(this.addr,!1,Du),Pe(e,i)}}function Rx(n,t){const e=this.cache,i=t.elements;if(i===void 0){if(Re(e,t))return;n.uniformMatrix4fv(this.addr,!1,t),Pe(e,t)}else{if(Re(e,i))return;Lu.set(i),n.uniformMatrix4fv(this.addr,!1,Lu),Pe(e,i)}}function Px(n,t){const e=this.cache;e[0]!==t&&(n.uniform1i(this.addr,t),e[0]=t)}function Lx(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Re(e,t))return;n.uniform2iv(this.addr,t),Pe(e,t)}}function Dx(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Re(e,t))return;n.uniform3iv(this.addr,t),Pe(e,t)}}function Ix(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Re(e,t))return;n.uniform4iv(this.addr,t),Pe(e,t)}}function Ux(n,t){const e=this.cache;e[0]!==t&&(n.uniform1ui(this.addr,t),e[0]=t)}function Nx(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Re(e,t))return;n.uniform2uiv(this.addr,t),Pe(e,t)}}function Fx(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Re(e,t))return;n.uniform3uiv(this.addr,t),Pe(e,t)}}function Ox(n,t){const e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Re(e,t))return;n.uniform4uiv(this.addr,t),Pe(e,t)}}function zx(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);let r;this.type===n.SAMPLER_2D_SHADOW?(Cu.compareFunction=bf,r=Cu):r=kf,e.setTexture2D(t||r,s)}function kx(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture3D(t||Hf,s)}function Bx(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTextureCube(t||Vf,s)}function Hx(n,t,e){const i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture2DArray(t||Bf,s)}function Vx(n){switch(n){case 5126:return Ex;case 35664:return bx;case 35665:return wx;case 35666:return Tx;case 35674:return Ax;case 35675:return Cx;case 35676:return Rx;case 5124:case 35670:return Px;case 35667:case 35671:return Lx;case 35668:case 35672:return Dx;case 35669:case 35673:return Ix;case 5125:return Ux;case 36294:return Nx;case 36295:return Fx;case 36296:return Ox;case 35678:case 36198:case 36298:case 36306:case 35682:return zx;case 35679:case 36299:case 36307:return kx;case 35680:case 36300:case 36308:case 36293:return Bx;case 36289:case 36303:case 36311:case 36292:return Hx}}function Gx(n,t){n.uniform1fv(this.addr,t)}function Wx(n,t){const e=ur(t,this.size,2);n.uniform2fv(this.addr,e)}function Xx(n,t){const e=ur(t,this.size,3);n.uniform3fv(this.addr,e)}function $x(n,t){const e=ur(t,this.size,4);n.uniform4fv(this.addr,e)}function qx(n,t){const e=ur(t,this.size,4);n.uniformMatrix2fv(this.addr,!1,e)}function Yx(n,t){const e=ur(t,this.size,9);n.uniformMatrix3fv(this.addr,!1,e)}function jx(n,t){const e=ur(t,this.size,16);n.uniformMatrix4fv(this.addr,!1,e)}function Zx(n,t){n.uniform1iv(this.addr,t)}function Kx(n,t){n.uniform2iv(this.addr,t)}function Jx(n,t){n.uniform3iv(this.addr,t)}function Qx(n,t){n.uniform4iv(this.addr,t)}function ty(n,t){n.uniform1uiv(this.addr,t)}function ey(n,t){n.uniform2uiv(this.addr,t)}function ny(n,t){n.uniform3uiv(this.addr,t)}function iy(n,t){n.uniform4uiv(this.addr,t)}function sy(n,t,e){const i=this.cache,s=t.length,r=Uo(e,s);Re(i,r)||(n.uniform1iv(this.addr,r),Pe(i,r));for(let a=0;a!==s;++a)e.setTexture2D(t[a]||kf,r[a])}function ry(n,t,e){const i=this.cache,s=t.length,r=Uo(e,s);Re(i,r)||(n.uniform1iv(this.addr,r),Pe(i,r));for(let a=0;a!==s;++a)e.setTexture3D(t[a]||Hf,r[a])}function ay(n,t,e){const i=this.cache,s=t.length,r=Uo(e,s);Re(i,r)||(n.uniform1iv(this.addr,r),Pe(i,r));for(let a=0;a!==s;++a)e.setTextureCube(t[a]||Vf,r[a])}function oy(n,t,e){const i=this.cache,s=t.length,r=Uo(e,s);Re(i,r)||(n.uniform1iv(this.addr,r),Pe(i,r));for(let a=0;a!==s;++a)e.setTexture2DArray(t[a]||Bf,r[a])}function ly(n){switch(n){case 5126:return Gx;case 35664:return Wx;case 35665:return Xx;case 35666:return $x;case 35674:return qx;case 35675:return Yx;case 35676:return jx;case 5124:case 35670:return Zx;case 35667:case 35671:return Kx;case 35668:case 35672:return Jx;case 35669:case 35673:return Qx;case 5125:return ty;case 36294:return ey;case 36295:return ny;case 36296:return iy;case 35678:case 36198:case 36298:case 36306:case 35682:return sy;case 35679:case 36299:case 36307:return ry;case 35680:case 36300:case 36308:case 36293:return ay;case 36289:case 36303:case 36311:case 36292:return oy}}class cy{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.setValue=Vx(e.type)}}class hy{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=ly(e.type)}}class uy{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,i){const s=this.seq;for(let r=0,a=s.length;r!==a;++r){const o=s[r];o.setValue(t,e[o.id],i)}}}const dl=/(\w+)(\])?(\[|\.)?/g;function Uu(n,t){n.seq.push(t),n.map[t.id]=t}function dy(n,t,e){const i=n.name,s=i.length;for(dl.lastIndex=0;;){const r=dl.exec(i),a=dl.lastIndex;let o=r[1];const l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===s){Uu(e,c===void 0?new cy(o,n,t):new hy(o,n,t));break}else{let d=e.map[o];d===void 0&&(d=new uy(o),Uu(e,d)),e=d}}}class no{constructor(t,e){this.seq=[],this.map={};const i=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){const r=t.getActiveUniform(e,s),a=t.getUniformLocation(e,r.name);dy(r,a,this)}}setValue(t,e,i,s){const r=this.map[e];r!==void 0&&r.setValue(t,i,s)}setOptional(t,e,i){const s=e[i];s!==void 0&&this.setValue(t,i,s)}static upload(t,e,i,s){for(let r=0,a=e.length;r!==a;++r){const o=e[r],l=i[o.id];l.needsUpdate!==!1&&o.setValue(t,l.value,s)}}static seqWithValue(t,e){const i=[];for(let s=0,r=t.length;s!==r;++s){const a=t[s];a.id in e&&i.push(a)}return i}}function Nu(n,t,e){const i=n.createShader(t);return n.shaderSource(i,e),n.compileShader(i),i}const fy=37297;let py=0;function my(n,t){const e=n.split(`
`),i=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=s;a<r;a++){const o=a+1;i.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return i.join(`
`)}const Fu=new Bt;function gy(n){te._getMatrix(Fu,te.workingColorSpace,n);const t=`mat3( ${Fu.elements.map(e=>e.toFixed(4))} )`;switch(te.getTransfer(n)){case Lo:return[t,"LinearTransferOETF"];case le:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",n),[t,"LinearTransferOETF"]}}function Ou(n,t,e){const i=n.getShaderParameter(t,n.COMPILE_STATUS),s=n.getShaderInfoLog(t).trim();if(i&&s==="")return"";const r=/ERROR: 0:(\d+)/.exec(s);if(r){const a=parseInt(r[1]);return e.toUpperCase()+`

`+s+`

`+my(n.getShaderSource(t),a)}else return s}function _y(n,t){const e=gy(t);return[`vec4 ${n}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function vy(n,t){let e;switch(t){case Ug:e="Linear";break;case Ng:e="Reinhard";break;case Fg:e="Cineon";break;case Og:e="ACESFilmic";break;case kg:e="AgX";break;case Bg:e="Neutral";break;case zg:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+n+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}const La=new F;function xy(){te.getLuminanceCoefficients(La);const n=La.x.toFixed(4),t=La.y.toFixed(4),e=La.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function yy(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Pr).join(`
`)}function Sy(n){const t=[];for(const e in n){const i=n[e];i!==!1&&t.push("#define "+e+" "+i)}return t.join(`
`)}function My(n,t){const e={},i=n.getProgramParameter(t,n.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){const r=n.getActiveAttrib(t,s),a=r.name;let o=1;r.type===n.FLOAT_MAT2&&(o=2),r.type===n.FLOAT_MAT3&&(o=3),r.type===n.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:n.getAttribLocation(t,a),locationSize:o}}return e}function Pr(n){return n!==""}function zu(n,t){const e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function ku(n,t){return n.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const Ey=/^[ \t]*#include +<([\w\d./]+)>/gm;function Pc(n){return n.replace(Ey,wy)}const by=new Map;function wy(n,t){let e=Vt[t];if(e===void 0){const i=by.get(t);if(i!==void 0)e=Vt[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,i);else throw new Error("Can not resolve #include <"+t+">")}return Pc(e)}const Ty=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Bu(n){return n.replace(Ty,Ay)}function Ay(n,t,e,i){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Hu(n){let t=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	precision ${n.precision} sampler3D;
	precision ${n.precision} sampler2DArray;
	precision ${n.precision} sampler2DShadow;
	precision ${n.precision} samplerCubeShadow;
	precision ${n.precision} sampler2DArrayShadow;
	precision ${n.precision} isampler2D;
	precision ${n.precision} isampler3D;
	precision ${n.precision} isamplerCube;
	precision ${n.precision} isampler2DArray;
	precision ${n.precision} usampler2D;
	precision ${n.precision} usampler3D;
	precision ${n.precision} usamplerCube;
	precision ${n.precision} usampler2DArray;
	`;return n.precision==="highp"?t+=`
#define HIGH_PRECISION`:n.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function Cy(n){let t="SHADOWMAP_TYPE_BASIC";return n.shadowMapType===uf?t="SHADOWMAP_TYPE_PCF":n.shadowMapType===fg?t="SHADOWMAP_TYPE_PCF_SOFT":n.shadowMapType===$n&&(t="SHADOWMAP_TYPE_VSM"),t}function Ry(n){let t="ENVMAP_TYPE_CUBE";if(n.envMap)switch(n.envMapMode){case rr:case ar:t="ENVMAP_TYPE_CUBE";break;case Po:t="ENVMAP_TYPE_CUBE_UV";break}return t}function Py(n){let t="ENVMAP_MODE_REFLECTION";if(n.envMap)switch(n.envMapMode){case ar:t="ENVMAP_MODE_REFRACTION";break}return t}function Ly(n){let t="ENVMAP_BLENDING_NONE";if(n.envMap)switch(n.combine){case hh:t="ENVMAP_BLENDING_MULTIPLY";break;case Dg:t="ENVMAP_BLENDING_MIX";break;case Ig:t="ENVMAP_BLENDING_ADD";break}return t}function Dy(n){const t=n.envMapCubeUVHeight;if(t===null)return null;const e=Math.log2(t)-2,i=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:i,maxMip:e}}function Iy(n,t,e,i){const s=n.getContext(),r=e.defines;let a=e.vertexShader,o=e.fragmentShader;const l=Cy(e),c=Ry(e),h=Py(e),d=Ly(e),f=Dy(e),m=yy(e),g=Sy(r),_=s.createProgram();let p,u,T=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Pr).join(`
`),p.length>0&&(p+=`
`),u=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Pr).join(`
`),u.length>0&&(u+=`
`)):(p=[Hu(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Pr).join(`
`),u=[Hu(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+d:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Si?"#define TONE_MAPPING":"",e.toneMapping!==Si?Vt.tonemapping_pars_fragment:"",e.toneMapping!==Si?vy("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Vt.colorspace_pars_fragment,_y("linearToOutputTexel",e.outputColorSpace),xy(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Pr).join(`
`)),a=Pc(a),a=zu(a,e),a=ku(a,e),o=Pc(o),o=zu(o,e),o=ku(o,e),a=Bu(a),o=Bu(o),e.isRawShaderMaterial!==!0&&(T=`#version 300 es
`,p=[m,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+p,u=["#define varying in",e.glslVersion===tu?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===tu?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+u);const w=T+p+a,S=T+u+o,O=Nu(s,s.VERTEX_SHADER,w),A=Nu(s,s.FRAGMENT_SHADER,S);s.attachShader(_,O),s.attachShader(_,A),e.index0AttributeName!==void 0?s.bindAttribLocation(_,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(_,0,"position"),s.linkProgram(_);function R(P){if(n.debug.checkShaderErrors){const Y=s.getProgramInfoLog(_).trim(),H=s.getShaderInfoLog(O).trim(),$=s.getShaderInfoLog(A).trim();let J=!0,W=!0;if(s.getProgramParameter(_,s.LINK_STATUS)===!1)if(J=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(s,_,O,A);else{const et=Ou(s,O,"vertex"),G=Ou(s,A,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(_,s.VALIDATE_STATUS)+`

Material Name: `+P.name+`
Material Type: `+P.type+`

Program Info Log: `+Y+`
`+et+`
`+G)}else Y!==""?console.warn("THREE.WebGLProgram: Program Info Log:",Y):(H===""||$==="")&&(W=!1);W&&(P.diagnostics={runnable:J,programLog:Y,vertexShader:{log:H,prefix:p},fragmentShader:{log:$,prefix:u}})}s.deleteShader(O),s.deleteShader(A),N=new no(s,_),M=My(s,_)}let N;this.getUniforms=function(){return N===void 0&&R(this),N};let M;this.getAttributes=function(){return M===void 0&&R(this),M};let y=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return y===!1&&(y=s.getProgramParameter(_,fy)),y},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(_),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=py++,this.cacheKey=t,this.usedTimes=1,this.program=_,this.vertexShader=O,this.fragmentShader=A,this}let Uy=0;class Ny{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const e=t.vertexShader,i=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(i),a=this._getShaderCacheForMaterial(t);return a.has(s)===!1&&(a.add(s),s.usedTimes++),a.has(r)===!1&&(a.add(r),r.usedTimes++),this}remove(t){const e=this.materialCache.get(t);for(const i of e)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const e=this.materialCache;let i=e.get(t);return i===void 0&&(i=new Set,e.set(t,i)),i}_getShaderStage(t){const e=this.shaderCache;let i=e.get(t);return i===void 0&&(i=new Fy(t),e.set(t,i)),i}}class Fy{constructor(t){this.id=Uy++,this.code=t,this.usedTimes=0}}function Oy(n,t,e,i,s,r,a){const o=new Cf,l=new Ny,c=new Set,h=[],d=s.logarithmicDepthBuffer,f=s.vertexTextures;let m=s.precision;const g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(M){return c.add(M),M===0?"uv":`uv${M}`}function p(M,y,P,Y,H){const $=Y.fog,J=H.geometry,W=M.isMeshStandardMaterial?Y.environment:null,et=(M.isMeshStandardMaterial?e:t).get(M.envMap||W),G=et&&et.mapping===Po?et.image.height:null,at=g[M.type];M.precision!==null&&(m=s.getMaxPrecision(M.precision),m!==M.precision&&console.warn("THREE.WebGLProgram.getParameters:",M.precision,"not supported, using",m,"instead."));const ft=J.morphAttributes.position||J.morphAttributes.normal||J.morphAttributes.color,Tt=ft!==void 0?ft.length:0;let Wt=0;J.morphAttributes.position!==void 0&&(Wt=1),J.morphAttributes.normal!==void 0&&(Wt=2),J.morphAttributes.color!==void 0&&(Wt=3);let ue,q,nt,Mt;if(at){const ae=Rn[at];ue=ae.vertexShader,q=ae.fragmentShader}else ue=M.vertexShader,q=M.fragmentShader,l.update(M),nt=l.getVertexShaderID(M),Mt=l.getFragmentShaderID(M);const ot=n.getRenderTarget(),It=n.state.buffers.depth.getReversed(),Ot=H.isInstancedMesh===!0,Xt=H.isBatchedMesh===!0,xe=!!M.map,Jt=!!M.matcap,Me=!!et,U=!!M.aoMap,nn=!!M.lightMap,qt=!!M.bumpMap,Yt=!!M.normalMap,Ct=!!M.displacementMap,pe=!!M.emissiveMap,At=!!M.metalnessMap,b=!!M.roughnessMap,v=M.anisotropy>0,z=M.clearcoat>0,j=M.dispersion>0,K=M.iridescence>0,X=M.sheen>0,Et=M.transmission>0,lt=v&&!!M.anisotropyMap,pt=z&&!!M.clearcoatMap,Qt=z&&!!M.clearcoatNormalMap,Q=z&&!!M.clearcoatRoughnessMap,mt=K&&!!M.iridescenceMap,Lt=K&&!!M.iridescenceThicknessMap,Ut=X&&!!M.sheenColorMap,gt=X&&!!M.sheenRoughnessMap,jt=!!M.specularMap,Ht=!!M.specularColorMap,de=!!M.specularIntensityMap,L=Et&&!!M.transmissionMap,rt=Et&&!!M.thicknessMap,V=!!M.gradientMap,Z=!!M.alphaMap,ut=M.alphaTest>0,ct=!!M.alphaHash,zt=!!M.extensions;let ye=Si;M.toneMapped&&(ot===null||ot.isXRRenderTarget===!0)&&(ye=n.toneMapping);const Oe={shaderID:at,shaderType:M.type,shaderName:M.name,vertexShader:ue,fragmentShader:q,defines:M.defines,customVertexShaderID:nt,customFragmentShaderID:Mt,isRawShaderMaterial:M.isRawShaderMaterial===!0,glslVersion:M.glslVersion,precision:m,batching:Xt,batchingColor:Xt&&H._colorsTexture!==null,instancing:Ot,instancingColor:Ot&&H.instanceColor!==null,instancingMorph:Ot&&H.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:ot===null?n.outputColorSpace:ot.isXRRenderTarget===!0?ot.texture.colorSpace:hr,alphaToCoverage:!!M.alphaToCoverage,map:xe,matcap:Jt,envMap:Me,envMapMode:Me&&et.mapping,envMapCubeUVHeight:G,aoMap:U,lightMap:nn,bumpMap:qt,normalMap:Yt,displacementMap:f&&Ct,emissiveMap:pe,normalMapObjectSpace:Yt&&M.normalMapType===Wg,normalMapTangentSpace:Yt&&M.normalMapType===Ef,metalnessMap:At,roughnessMap:b,anisotropy:v,anisotropyMap:lt,clearcoat:z,clearcoatMap:pt,clearcoatNormalMap:Qt,clearcoatRoughnessMap:Q,dispersion:j,iridescence:K,iridescenceMap:mt,iridescenceThicknessMap:Lt,sheen:X,sheenColorMap:Ut,sheenRoughnessMap:gt,specularMap:jt,specularColorMap:Ht,specularIntensityMap:de,transmission:Et,transmissionMap:L,thicknessMap:rt,gradientMap:V,opaque:M.transparent===!1&&M.blending===qs&&M.alphaToCoverage===!1,alphaMap:Z,alphaTest:ut,alphaHash:ct,combine:M.combine,mapUv:xe&&_(M.map.channel),aoMapUv:U&&_(M.aoMap.channel),lightMapUv:nn&&_(M.lightMap.channel),bumpMapUv:qt&&_(M.bumpMap.channel),normalMapUv:Yt&&_(M.normalMap.channel),displacementMapUv:Ct&&_(M.displacementMap.channel),emissiveMapUv:pe&&_(M.emissiveMap.channel),metalnessMapUv:At&&_(M.metalnessMap.channel),roughnessMapUv:b&&_(M.roughnessMap.channel),anisotropyMapUv:lt&&_(M.anisotropyMap.channel),clearcoatMapUv:pt&&_(M.clearcoatMap.channel),clearcoatNormalMapUv:Qt&&_(M.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Q&&_(M.clearcoatRoughnessMap.channel),iridescenceMapUv:mt&&_(M.iridescenceMap.channel),iridescenceThicknessMapUv:Lt&&_(M.iridescenceThicknessMap.channel),sheenColorMapUv:Ut&&_(M.sheenColorMap.channel),sheenRoughnessMapUv:gt&&_(M.sheenRoughnessMap.channel),specularMapUv:jt&&_(M.specularMap.channel),specularColorMapUv:Ht&&_(M.specularColorMap.channel),specularIntensityMapUv:de&&_(M.specularIntensityMap.channel),transmissionMapUv:L&&_(M.transmissionMap.channel),thicknessMapUv:rt&&_(M.thicknessMap.channel),alphaMapUv:Z&&_(M.alphaMap.channel),vertexTangents:!!J.attributes.tangent&&(Yt||v),vertexColors:M.vertexColors,vertexAlphas:M.vertexColors===!0&&!!J.attributes.color&&J.attributes.color.itemSize===4,pointsUvs:H.isPoints===!0&&!!J.attributes.uv&&(xe||Z),fog:!!$,useFog:M.fog===!0,fogExp2:!!$&&$.isFogExp2,flatShading:M.flatShading===!0,sizeAttenuation:M.sizeAttenuation===!0,logarithmicDepthBuffer:d,reverseDepthBuffer:It,skinning:H.isSkinnedMesh===!0,morphTargets:J.morphAttributes.position!==void 0,morphNormals:J.morphAttributes.normal!==void 0,morphColors:J.morphAttributes.color!==void 0,morphTargetsCount:Tt,morphTextureStride:Wt,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:M.dithering,shadowMapEnabled:n.shadowMap.enabled&&P.length>0,shadowMapType:n.shadowMap.type,toneMapping:ye,decodeVideoTexture:xe&&M.map.isVideoTexture===!0&&te.getTransfer(M.map.colorSpace)===le,decodeVideoTextureEmissive:pe&&M.emissiveMap.isVideoTexture===!0&&te.getTransfer(M.emissiveMap.colorSpace)===le,premultipliedAlpha:M.premultipliedAlpha,doubleSided:M.side===vn,flipSided:M.side===Ye,useDepthPacking:M.depthPacking>=0,depthPacking:M.depthPacking||0,index0AttributeName:M.index0AttributeName,extensionClipCullDistance:zt&&M.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(zt&&M.extensions.multiDraw===!0||Xt)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:M.customProgramCacheKey()};return Oe.vertexUv1s=c.has(1),Oe.vertexUv2s=c.has(2),Oe.vertexUv3s=c.has(3),c.clear(),Oe}function u(M){const y=[];if(M.shaderID?y.push(M.shaderID):(y.push(M.customVertexShaderID),y.push(M.customFragmentShaderID)),M.defines!==void 0)for(const P in M.defines)y.push(P),y.push(M.defines[P]);return M.isRawShaderMaterial===!1&&(T(y,M),w(y,M),y.push(n.outputColorSpace)),y.push(M.customProgramCacheKey),y.join()}function T(M,y){M.push(y.precision),M.push(y.outputColorSpace),M.push(y.envMapMode),M.push(y.envMapCubeUVHeight),M.push(y.mapUv),M.push(y.alphaMapUv),M.push(y.lightMapUv),M.push(y.aoMapUv),M.push(y.bumpMapUv),M.push(y.normalMapUv),M.push(y.displacementMapUv),M.push(y.emissiveMapUv),M.push(y.metalnessMapUv),M.push(y.roughnessMapUv),M.push(y.anisotropyMapUv),M.push(y.clearcoatMapUv),M.push(y.clearcoatNormalMapUv),M.push(y.clearcoatRoughnessMapUv),M.push(y.iridescenceMapUv),M.push(y.iridescenceThicknessMapUv),M.push(y.sheenColorMapUv),M.push(y.sheenRoughnessMapUv),M.push(y.specularMapUv),M.push(y.specularColorMapUv),M.push(y.specularIntensityMapUv),M.push(y.transmissionMapUv),M.push(y.thicknessMapUv),M.push(y.combine),M.push(y.fogExp2),M.push(y.sizeAttenuation),M.push(y.morphTargetsCount),M.push(y.morphAttributeCount),M.push(y.numDirLights),M.push(y.numPointLights),M.push(y.numSpotLights),M.push(y.numSpotLightMaps),M.push(y.numHemiLights),M.push(y.numRectAreaLights),M.push(y.numDirLightShadows),M.push(y.numPointLightShadows),M.push(y.numSpotLightShadows),M.push(y.numSpotLightShadowsWithMaps),M.push(y.numLightProbes),M.push(y.shadowMapType),M.push(y.toneMapping),M.push(y.numClippingPlanes),M.push(y.numClipIntersection),M.push(y.depthPacking)}function w(M,y){o.disableAll(),y.supportsVertexTextures&&o.enable(0),y.instancing&&o.enable(1),y.instancingColor&&o.enable(2),y.instancingMorph&&o.enable(3),y.matcap&&o.enable(4),y.envMap&&o.enable(5),y.normalMapObjectSpace&&o.enable(6),y.normalMapTangentSpace&&o.enable(7),y.clearcoat&&o.enable(8),y.iridescence&&o.enable(9),y.alphaTest&&o.enable(10),y.vertexColors&&o.enable(11),y.vertexAlphas&&o.enable(12),y.vertexUv1s&&o.enable(13),y.vertexUv2s&&o.enable(14),y.vertexUv3s&&o.enable(15),y.vertexTangents&&o.enable(16),y.anisotropy&&o.enable(17),y.alphaHash&&o.enable(18),y.batching&&o.enable(19),y.dispersion&&o.enable(20),y.batchingColor&&o.enable(21),M.push(o.mask),o.disableAll(),y.fog&&o.enable(0),y.useFog&&o.enable(1),y.flatShading&&o.enable(2),y.logarithmicDepthBuffer&&o.enable(3),y.reverseDepthBuffer&&o.enable(4),y.skinning&&o.enable(5),y.morphTargets&&o.enable(6),y.morphNormals&&o.enable(7),y.morphColors&&o.enable(8),y.premultipliedAlpha&&o.enable(9),y.shadowMapEnabled&&o.enable(10),y.doubleSided&&o.enable(11),y.flipSided&&o.enable(12),y.useDepthPacking&&o.enable(13),y.dithering&&o.enable(14),y.transmission&&o.enable(15),y.sheen&&o.enable(16),y.opaque&&o.enable(17),y.pointsUvs&&o.enable(18),y.decodeVideoTexture&&o.enable(19),y.decodeVideoTextureEmissive&&o.enable(20),y.alphaToCoverage&&o.enable(21),M.push(o.mask)}function S(M){const y=g[M.type];let P;if(y){const Y=Rn[y];P=y_.clone(Y.uniforms)}else P=M.uniforms;return P}function O(M,y){let P;for(let Y=0,H=h.length;Y<H;Y++){const $=h[Y];if($.cacheKey===y){P=$,++P.usedTimes;break}}return P===void 0&&(P=new Iy(n,y,M,r),h.push(P)),P}function A(M){if(--M.usedTimes===0){const y=h.indexOf(M);h[y]=h[h.length-1],h.pop(),M.destroy()}}function R(M){l.remove(M)}function N(){l.dispose()}return{getParameters:p,getProgramCacheKey:u,getUniforms:S,acquireProgram:O,releaseProgram:A,releaseShaderCache:R,programs:h,dispose:N}}function zy(){let n=new WeakMap;function t(a){return n.has(a)}function e(a){let o=n.get(a);return o===void 0&&(o={},n.set(a,o)),o}function i(a){n.delete(a)}function s(a,o,l){n.get(a)[o]=l}function r(){n=new WeakMap}return{has:t,get:e,remove:i,update:s,dispose:r}}function ky(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.material.id!==t.material.id?n.material.id-t.material.id:n.z!==t.z?n.z-t.z:n.id-t.id}function Vu(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.z!==t.z?t.z-n.z:n.id-t.id}function Gu(){const n=[];let t=0;const e=[],i=[],s=[];function r(){t=0,e.length=0,i.length=0,s.length=0}function a(d,f,m,g,_,p){let u=n[t];return u===void 0?(u={id:d.id,object:d,geometry:f,material:m,groupOrder:g,renderOrder:d.renderOrder,z:_,group:p},n[t]=u):(u.id=d.id,u.object=d,u.geometry=f,u.material=m,u.groupOrder=g,u.renderOrder=d.renderOrder,u.z=_,u.group=p),t++,u}function o(d,f,m,g,_,p){const u=a(d,f,m,g,_,p);m.transmission>0?i.push(u):m.transparent===!0?s.push(u):e.push(u)}function l(d,f,m,g,_,p){const u=a(d,f,m,g,_,p);m.transmission>0?i.unshift(u):m.transparent===!0?s.unshift(u):e.unshift(u)}function c(d,f){e.length>1&&e.sort(d||ky),i.length>1&&i.sort(f||Vu),s.length>1&&s.sort(f||Vu)}function h(){for(let d=t,f=n.length;d<f;d++){const m=n[d];if(m.id===null)break;m.id=null,m.object=null,m.geometry=null,m.material=null,m.group=null}}return{opaque:e,transmissive:i,transparent:s,init:r,push:o,unshift:l,finish:h,sort:c}}function By(){let n=new WeakMap;function t(i,s){const r=n.get(i);let a;return r===void 0?(a=new Gu,n.set(i,[a])):s>=r.length?(a=new Gu,r.push(a)):a=r[s],a}function e(){n=new WeakMap}return{get:t,dispose:e}}function Hy(){const n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new F,color:new Kt};break;case"SpotLight":e={position:new F,direction:new F,color:new Kt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new F,color:new Kt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new F,skyColor:new Kt,groundColor:new Kt};break;case"RectAreaLight":e={color:new Kt,position:new F,halfWidth:new F,halfHeight:new F};break}return n[t.id]=e,e}}}function Vy(){const n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Pt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Pt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Pt,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[t.id]=e,e}}}let Gy=0;function Wy(n,t){return(t.castShadow?2:0)-(n.castShadow?2:0)+(t.map?1:0)-(n.map?1:0)}function Xy(n){const t=new Hy,e=Vy(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)i.probe.push(new F);const s=new F,r=new oe,a=new oe;function o(c){let h=0,d=0,f=0;for(let M=0;M<9;M++)i.probe[M].set(0,0,0);let m=0,g=0,_=0,p=0,u=0,T=0,w=0,S=0,O=0,A=0,R=0;c.sort(Wy);for(let M=0,y=c.length;M<y;M++){const P=c[M],Y=P.color,H=P.intensity,$=P.distance,J=P.shadow&&P.shadow.map?P.shadow.map.texture:null;if(P.isAmbientLight)h+=Y.r*H,d+=Y.g*H,f+=Y.b*H;else if(P.isLightProbe){for(let W=0;W<9;W++)i.probe[W].addScaledVector(P.sh.coefficients[W],H);R++}else if(P.isDirectionalLight){const W=t.get(P);if(W.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){const et=P.shadow,G=e.get(P);G.shadowIntensity=et.intensity,G.shadowBias=et.bias,G.shadowNormalBias=et.normalBias,G.shadowRadius=et.radius,G.shadowMapSize=et.mapSize,i.directionalShadow[m]=G,i.directionalShadowMap[m]=J,i.directionalShadowMatrix[m]=P.shadow.matrix,T++}i.directional[m]=W,m++}else if(P.isSpotLight){const W=t.get(P);W.position.setFromMatrixPosition(P.matrixWorld),W.color.copy(Y).multiplyScalar(H),W.distance=$,W.coneCos=Math.cos(P.angle),W.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),W.decay=P.decay,i.spot[_]=W;const et=P.shadow;if(P.map&&(i.spotLightMap[O]=P.map,O++,et.updateMatrices(P),P.castShadow&&A++),i.spotLightMatrix[_]=et.matrix,P.castShadow){const G=e.get(P);G.shadowIntensity=et.intensity,G.shadowBias=et.bias,G.shadowNormalBias=et.normalBias,G.shadowRadius=et.radius,G.shadowMapSize=et.mapSize,i.spotShadow[_]=G,i.spotShadowMap[_]=J,S++}_++}else if(P.isRectAreaLight){const W=t.get(P);W.color.copy(Y).multiplyScalar(H),W.halfWidth.set(P.width*.5,0,0),W.halfHeight.set(0,P.height*.5,0),i.rectArea[p]=W,p++}else if(P.isPointLight){const W=t.get(P);if(W.color.copy(P.color).multiplyScalar(P.intensity),W.distance=P.distance,W.decay=P.decay,P.castShadow){const et=P.shadow,G=e.get(P);G.shadowIntensity=et.intensity,G.shadowBias=et.bias,G.shadowNormalBias=et.normalBias,G.shadowRadius=et.radius,G.shadowMapSize=et.mapSize,G.shadowCameraNear=et.camera.near,G.shadowCameraFar=et.camera.far,i.pointShadow[g]=G,i.pointShadowMap[g]=J,i.pointShadowMatrix[g]=P.shadow.matrix,w++}i.point[g]=W,g++}else if(P.isHemisphereLight){const W=t.get(P);W.skyColor.copy(P.color).multiplyScalar(H),W.groundColor.copy(P.groundColor).multiplyScalar(H),i.hemi[u]=W,u++}}p>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=it.LTC_FLOAT_1,i.rectAreaLTC2=it.LTC_FLOAT_2):(i.rectAreaLTC1=it.LTC_HALF_1,i.rectAreaLTC2=it.LTC_HALF_2)),i.ambient[0]=h,i.ambient[1]=d,i.ambient[2]=f;const N=i.hash;(N.directionalLength!==m||N.pointLength!==g||N.spotLength!==_||N.rectAreaLength!==p||N.hemiLength!==u||N.numDirectionalShadows!==T||N.numPointShadows!==w||N.numSpotShadows!==S||N.numSpotMaps!==O||N.numLightProbes!==R)&&(i.directional.length=m,i.spot.length=_,i.rectArea.length=p,i.point.length=g,i.hemi.length=u,i.directionalShadow.length=T,i.directionalShadowMap.length=T,i.pointShadow.length=w,i.pointShadowMap.length=w,i.spotShadow.length=S,i.spotShadowMap.length=S,i.directionalShadowMatrix.length=T,i.pointShadowMatrix.length=w,i.spotLightMatrix.length=S+O-A,i.spotLightMap.length=O,i.numSpotLightShadowsWithMaps=A,i.numLightProbes=R,N.directionalLength=m,N.pointLength=g,N.spotLength=_,N.rectAreaLength=p,N.hemiLength=u,N.numDirectionalShadows=T,N.numPointShadows=w,N.numSpotShadows=S,N.numSpotMaps=O,N.numLightProbes=R,i.version=Gy++)}function l(c,h){let d=0,f=0,m=0,g=0,_=0;const p=h.matrixWorldInverse;for(let u=0,T=c.length;u<T;u++){const w=c[u];if(w.isDirectionalLight){const S=i.directional[d];S.direction.setFromMatrixPosition(w.matrixWorld),s.setFromMatrixPosition(w.target.matrixWorld),S.direction.sub(s),S.direction.transformDirection(p),d++}else if(w.isSpotLight){const S=i.spot[m];S.position.setFromMatrixPosition(w.matrixWorld),S.position.applyMatrix4(p),S.direction.setFromMatrixPosition(w.matrixWorld),s.setFromMatrixPosition(w.target.matrixWorld),S.direction.sub(s),S.direction.transformDirection(p),m++}else if(w.isRectAreaLight){const S=i.rectArea[g];S.position.setFromMatrixPosition(w.matrixWorld),S.position.applyMatrix4(p),a.identity(),r.copy(w.matrixWorld),r.premultiply(p),a.extractRotation(r),S.halfWidth.set(w.width*.5,0,0),S.halfHeight.set(0,w.height*.5,0),S.halfWidth.applyMatrix4(a),S.halfHeight.applyMatrix4(a),g++}else if(w.isPointLight){const S=i.point[f];S.position.setFromMatrixPosition(w.matrixWorld),S.position.applyMatrix4(p),f++}else if(w.isHemisphereLight){const S=i.hemi[_];S.direction.setFromMatrixPosition(w.matrixWorld),S.direction.transformDirection(p),_++}}}return{setup:o,setupView:l,state:i}}function Wu(n){const t=new Xy(n),e=[],i=[];function s(h){c.camera=h,e.length=0,i.length=0}function r(h){e.push(h)}function a(h){i.push(h)}function o(){t.setup(e)}function l(h){t.setupView(e,h)}const c={lightsArray:e,shadowsArray:i,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:c,setupLights:o,setupLightsView:l,pushLight:r,pushShadow:a}}function $y(n){let t=new WeakMap;function e(s,r=0){const a=t.get(s);let o;return a===void 0?(o=new Wu(n),t.set(s,[o])):r>=a.length?(o=new Wu(n),a.push(o)):o=a[r],o}function i(){t=new WeakMap}return{get:e,dispose:i}}class qy extends ss{static get type(){return"MeshDepthMaterial"}constructor(t){super(),this.isMeshDepthMaterial=!0,this.depthPacking=Vg,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class Yy extends ss{static get type(){return"MeshDistanceMaterial"}constructor(t){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}const jy=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Zy=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function Ky(n,t,e){let i=new vh;const s=new Pt,r=new Pt,a=new Se,o=new qy({depthPacking:Gg}),l=new Yy,c={},h=e.maxTextureSize,d={[bi]:Ye,[Ye]:bi,[vn]:vn},f=new wi({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Pt},radius:{value:4}},vertexShader:jy,fragmentShader:Zy}),m=f.clone();m.defines.HORIZONTAL_PASS=1;const g=new un;g.setAttribute("position",new je(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const _=new Un(g,f),p=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=uf;let u=this.type;this.render=function(A,R,N){if(p.enabled===!1||p.autoUpdate===!1&&p.needsUpdate===!1||A.length===0)return;const M=n.getRenderTarget(),y=n.getActiveCubeFace(),P=n.getActiveMipmapLevel(),Y=n.state;Y.setBlending(yi),Y.buffers.color.setClear(1,1,1,1),Y.buffers.depth.setTest(!0),Y.setScissorTest(!1);const H=u!==$n&&this.type===$n,$=u===$n&&this.type!==$n;for(let J=0,W=A.length;J<W;J++){const et=A[J],G=et.shadow;if(G===void 0){console.warn("THREE.WebGLShadowMap:",et,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;s.copy(G.mapSize);const at=G.getFrameExtents();if(s.multiply(at),r.copy(G.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/at.x),s.x=r.x*at.x,G.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/at.y),s.y=r.y*at.y,G.mapSize.y=r.y)),G.map===null||H===!0||$===!0){const Tt=this.type!==$n?{minFilter:Mn,magFilter:Mn}:{};G.map!==null&&G.map.dispose(),G.map=new ts(s.x,s.y,Tt),G.map.texture.name=et.name+".shadowMap",G.camera.updateProjectionMatrix()}n.setRenderTarget(G.map),n.clear();const ft=G.getViewportCount();for(let Tt=0;Tt<ft;Tt++){const Wt=G.getViewport(Tt);a.set(r.x*Wt.x,r.y*Wt.y,r.x*Wt.z,r.y*Wt.w),Y.viewport(a),G.updateMatrices(et,Tt),i=G.getFrustum(),S(R,N,G.camera,et,this.type)}G.isPointLightShadow!==!0&&this.type===$n&&T(G,N),G.needsUpdate=!1}u=this.type,p.needsUpdate=!1,n.setRenderTarget(M,y,P)};function T(A,R){const N=t.update(_);f.defines.VSM_SAMPLES!==A.blurSamples&&(f.defines.VSM_SAMPLES=A.blurSamples,m.defines.VSM_SAMPLES=A.blurSamples,f.needsUpdate=!0,m.needsUpdate=!0),A.mapPass===null&&(A.mapPass=new ts(s.x,s.y)),f.uniforms.shadow_pass.value=A.map.texture,f.uniforms.resolution.value=A.mapSize,f.uniforms.radius.value=A.radius,n.setRenderTarget(A.mapPass),n.clear(),n.renderBufferDirect(R,null,N,f,_,null),m.uniforms.shadow_pass.value=A.mapPass.texture,m.uniforms.resolution.value=A.mapSize,m.uniforms.radius.value=A.radius,n.setRenderTarget(A.map),n.clear(),n.renderBufferDirect(R,null,N,m,_,null)}function w(A,R,N,M){let y=null;const P=N.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(P!==void 0)y=P;else if(y=N.isPointLight===!0?l:o,n.localClippingEnabled&&R.clipShadows===!0&&Array.isArray(R.clippingPlanes)&&R.clippingPlanes.length!==0||R.displacementMap&&R.displacementScale!==0||R.alphaMap&&R.alphaTest>0||R.map&&R.alphaTest>0){const Y=y.uuid,H=R.uuid;let $=c[Y];$===void 0&&($={},c[Y]=$);let J=$[H];J===void 0&&(J=y.clone(),$[H]=J,R.addEventListener("dispose",O)),y=J}if(y.visible=R.visible,y.wireframe=R.wireframe,M===$n?y.side=R.shadowSide!==null?R.shadowSide:R.side:y.side=R.shadowSide!==null?R.shadowSide:d[R.side],y.alphaMap=R.alphaMap,y.alphaTest=R.alphaTest,y.map=R.map,y.clipShadows=R.clipShadows,y.clippingPlanes=R.clippingPlanes,y.clipIntersection=R.clipIntersection,y.displacementMap=R.displacementMap,y.displacementScale=R.displacementScale,y.displacementBias=R.displacementBias,y.wireframeLinewidth=R.wireframeLinewidth,y.linewidth=R.linewidth,N.isPointLight===!0&&y.isMeshDistanceMaterial===!0){const Y=n.properties.get(y);Y.light=N}return y}function S(A,R,N,M,y){if(A.visible===!1)return;if(A.layers.test(R.layers)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&y===$n)&&(!A.frustumCulled||i.intersectsObject(A))){A.modelViewMatrix.multiplyMatrices(N.matrixWorldInverse,A.matrixWorld);const H=t.update(A),$=A.material;if(Array.isArray($)){const J=H.groups;for(let W=0,et=J.length;W<et;W++){const G=J[W],at=$[G.materialIndex];if(at&&at.visible){const ft=w(A,at,M,y);A.onBeforeShadow(n,A,R,N,H,ft,G),n.renderBufferDirect(N,null,H,ft,A,G),A.onAfterShadow(n,A,R,N,H,ft,G)}}}else if($.visible){const J=w(A,$,M,y);A.onBeforeShadow(n,A,R,N,H,J,null),n.renderBufferDirect(N,null,H,J,A,null),A.onAfterShadow(n,A,R,N,H,J,null)}}const Y=A.children;for(let H=0,$=Y.length;H<$;H++)S(Y[H],R,N,M,y)}function O(A){A.target.removeEventListener("dispose",O);for(const N in c){const M=c[N],y=A.target.uuid;y in M&&(M[y].dispose(),delete M[y])}}}const Jy={[Xl]:$l,[ql]:Zl,[Yl]:Kl,[sr]:jl,[$l]:Xl,[Zl]:ql,[Kl]:Yl,[jl]:sr};function Qy(n,t){function e(){let L=!1;const rt=new Se;let V=null;const Z=new Se(0,0,0,0);return{setMask:function(ut){V!==ut&&!L&&(n.colorMask(ut,ut,ut,ut),V=ut)},setLocked:function(ut){L=ut},setClear:function(ut,ct,zt,ye,Oe){Oe===!0&&(ut*=ye,ct*=ye,zt*=ye),rt.set(ut,ct,zt,ye),Z.equals(rt)===!1&&(n.clearColor(ut,ct,zt,ye),Z.copy(rt))},reset:function(){L=!1,V=null,Z.set(-1,0,0,0)}}}function i(){let L=!1,rt=!1,V=null,Z=null,ut=null;return{setReversed:function(ct){if(rt!==ct){const zt=t.get("EXT_clip_control");rt?zt.clipControlEXT(zt.LOWER_LEFT_EXT,zt.ZERO_TO_ONE_EXT):zt.clipControlEXT(zt.LOWER_LEFT_EXT,zt.NEGATIVE_ONE_TO_ONE_EXT);const ye=ut;ut=null,this.setClear(ye)}rt=ct},getReversed:function(){return rt},setTest:function(ct){ct?ot(n.DEPTH_TEST):It(n.DEPTH_TEST)},setMask:function(ct){V!==ct&&!L&&(n.depthMask(ct),V=ct)},setFunc:function(ct){if(rt&&(ct=Jy[ct]),Z!==ct){switch(ct){case Xl:n.depthFunc(n.NEVER);break;case $l:n.depthFunc(n.ALWAYS);break;case ql:n.depthFunc(n.LESS);break;case sr:n.depthFunc(n.LEQUAL);break;case Yl:n.depthFunc(n.EQUAL);break;case jl:n.depthFunc(n.GEQUAL);break;case Zl:n.depthFunc(n.GREATER);break;case Kl:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}Z=ct}},setLocked:function(ct){L=ct},setClear:function(ct){ut!==ct&&(rt&&(ct=1-ct),n.clearDepth(ct),ut=ct)},reset:function(){L=!1,V=null,Z=null,ut=null,rt=!1}}}function s(){let L=!1,rt=null,V=null,Z=null,ut=null,ct=null,zt=null,ye=null,Oe=null;return{setTest:function(ae){L||(ae?ot(n.STENCIL_TEST):It(n.STENCIL_TEST))},setMask:function(ae){rt!==ae&&!L&&(n.stencilMask(ae),rt=ae)},setFunc:function(ae,dn,zn){(V!==ae||Z!==dn||ut!==zn)&&(n.stencilFunc(ae,dn,zn),V=ae,Z=dn,ut=zn)},setOp:function(ae,dn,zn){(ct!==ae||zt!==dn||ye!==zn)&&(n.stencilOp(ae,dn,zn),ct=ae,zt=dn,ye=zn)},setLocked:function(ae){L=ae},setClear:function(ae){Oe!==ae&&(n.clearStencil(ae),Oe=ae)},reset:function(){L=!1,rt=null,V=null,Z=null,ut=null,ct=null,zt=null,ye=null,Oe=null}}}const r=new e,a=new i,o=new s,l=new WeakMap,c=new WeakMap;let h={},d={},f=new WeakMap,m=[],g=null,_=!1,p=null,u=null,T=null,w=null,S=null,O=null,A=null,R=new Kt(0,0,0),N=0,M=!1,y=null,P=null,Y=null,H=null,$=null;const J=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let W=!1,et=0;const G=n.getParameter(n.VERSION);G.indexOf("WebGL")!==-1?(et=parseFloat(/^WebGL (\d)/.exec(G)[1]),W=et>=1):G.indexOf("OpenGL ES")!==-1&&(et=parseFloat(/^OpenGL ES (\d)/.exec(G)[1]),W=et>=2);let at=null,ft={};const Tt=n.getParameter(n.SCISSOR_BOX),Wt=n.getParameter(n.VIEWPORT),ue=new Se().fromArray(Tt),q=new Se().fromArray(Wt);function nt(L,rt,V,Z){const ut=new Uint8Array(4),ct=n.createTexture();n.bindTexture(L,ct),n.texParameteri(L,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(L,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let zt=0;zt<V;zt++)L===n.TEXTURE_3D||L===n.TEXTURE_2D_ARRAY?n.texImage3D(rt,0,n.RGBA,1,1,Z,0,n.RGBA,n.UNSIGNED_BYTE,ut):n.texImage2D(rt+zt,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,ut);return ct}const Mt={};Mt[n.TEXTURE_2D]=nt(n.TEXTURE_2D,n.TEXTURE_2D,1),Mt[n.TEXTURE_CUBE_MAP]=nt(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),Mt[n.TEXTURE_2D_ARRAY]=nt(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),Mt[n.TEXTURE_3D]=nt(n.TEXTURE_3D,n.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),ot(n.DEPTH_TEST),a.setFunc(sr),qt(!1),Yt(jh),ot(n.CULL_FACE),U(yi);function ot(L){h[L]!==!0&&(n.enable(L),h[L]=!0)}function It(L){h[L]!==!1&&(n.disable(L),h[L]=!1)}function Ot(L,rt){return d[L]!==rt?(n.bindFramebuffer(L,rt),d[L]=rt,L===n.DRAW_FRAMEBUFFER&&(d[n.FRAMEBUFFER]=rt),L===n.FRAMEBUFFER&&(d[n.DRAW_FRAMEBUFFER]=rt),!0):!1}function Xt(L,rt){let V=m,Z=!1;if(L){V=f.get(rt),V===void 0&&(V=[],f.set(rt,V));const ut=L.textures;if(V.length!==ut.length||V[0]!==n.COLOR_ATTACHMENT0){for(let ct=0,zt=ut.length;ct<zt;ct++)V[ct]=n.COLOR_ATTACHMENT0+ct;V.length=ut.length,Z=!0}}else V[0]!==n.BACK&&(V[0]=n.BACK,Z=!0);Z&&n.drawBuffers(V)}function xe(L){return g!==L?(n.useProgram(L),g=L,!0):!1}const Jt={[Wi]:n.FUNC_ADD,[mg]:n.FUNC_SUBTRACT,[gg]:n.FUNC_REVERSE_SUBTRACT};Jt[_g]=n.MIN,Jt[vg]=n.MAX;const Me={[xg]:n.ZERO,[yg]:n.ONE,[Sg]:n.SRC_COLOR,[Gl]:n.SRC_ALPHA,[Ag]:n.SRC_ALPHA_SATURATE,[wg]:n.DST_COLOR,[Eg]:n.DST_ALPHA,[Mg]:n.ONE_MINUS_SRC_COLOR,[Wl]:n.ONE_MINUS_SRC_ALPHA,[Tg]:n.ONE_MINUS_DST_COLOR,[bg]:n.ONE_MINUS_DST_ALPHA,[Cg]:n.CONSTANT_COLOR,[Rg]:n.ONE_MINUS_CONSTANT_COLOR,[Pg]:n.CONSTANT_ALPHA,[Lg]:n.ONE_MINUS_CONSTANT_ALPHA};function U(L,rt,V,Z,ut,ct,zt,ye,Oe,ae){if(L===yi){_===!0&&(It(n.BLEND),_=!1);return}if(_===!1&&(ot(n.BLEND),_=!0),L!==pg){if(L!==p||ae!==M){if((u!==Wi||S!==Wi)&&(n.blendEquation(n.FUNC_ADD),u=Wi,S=Wi),ae)switch(L){case qs:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Zh:n.blendFunc(n.ONE,n.ONE);break;case Kh:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Jh:n.blendFuncSeparate(n.ZERO,n.SRC_COLOR,n.ZERO,n.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",L);break}else switch(L){case qs:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Zh:n.blendFunc(n.SRC_ALPHA,n.ONE);break;case Kh:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Jh:n.blendFunc(n.ZERO,n.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",L);break}T=null,w=null,O=null,A=null,R.set(0,0,0),N=0,p=L,M=ae}return}ut=ut||rt,ct=ct||V,zt=zt||Z,(rt!==u||ut!==S)&&(n.blendEquationSeparate(Jt[rt],Jt[ut]),u=rt,S=ut),(V!==T||Z!==w||ct!==O||zt!==A)&&(n.blendFuncSeparate(Me[V],Me[Z],Me[ct],Me[zt]),T=V,w=Z,O=ct,A=zt),(ye.equals(R)===!1||Oe!==N)&&(n.blendColor(ye.r,ye.g,ye.b,Oe),R.copy(ye),N=Oe),p=L,M=!1}function nn(L,rt){L.side===vn?It(n.CULL_FACE):ot(n.CULL_FACE);let V=L.side===Ye;rt&&(V=!V),qt(V),L.blending===qs&&L.transparent===!1?U(yi):U(L.blending,L.blendEquation,L.blendSrc,L.blendDst,L.blendEquationAlpha,L.blendSrcAlpha,L.blendDstAlpha,L.blendColor,L.blendAlpha,L.premultipliedAlpha),a.setFunc(L.depthFunc),a.setTest(L.depthTest),a.setMask(L.depthWrite),r.setMask(L.colorWrite);const Z=L.stencilWrite;o.setTest(Z),Z&&(o.setMask(L.stencilWriteMask),o.setFunc(L.stencilFunc,L.stencilRef,L.stencilFuncMask),o.setOp(L.stencilFail,L.stencilZFail,L.stencilZPass)),pe(L.polygonOffset,L.polygonOffsetFactor,L.polygonOffsetUnits),L.alphaToCoverage===!0?ot(n.SAMPLE_ALPHA_TO_COVERAGE):It(n.SAMPLE_ALPHA_TO_COVERAGE)}function qt(L){y!==L&&(L?n.frontFace(n.CW):n.frontFace(n.CCW),y=L)}function Yt(L){L!==ug?(ot(n.CULL_FACE),L!==P&&(L===jh?n.cullFace(n.BACK):L===dg?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):It(n.CULL_FACE),P=L}function Ct(L){L!==Y&&(W&&n.lineWidth(L),Y=L)}function pe(L,rt,V){L?(ot(n.POLYGON_OFFSET_FILL),(H!==rt||$!==V)&&(n.polygonOffset(rt,V),H=rt,$=V)):It(n.POLYGON_OFFSET_FILL)}function At(L){L?ot(n.SCISSOR_TEST):It(n.SCISSOR_TEST)}function b(L){L===void 0&&(L=n.TEXTURE0+J-1),at!==L&&(n.activeTexture(L),at=L)}function v(L,rt,V){V===void 0&&(at===null?V=n.TEXTURE0+J-1:V=at);let Z=ft[V];Z===void 0&&(Z={type:void 0,texture:void 0},ft[V]=Z),(Z.type!==L||Z.texture!==rt)&&(at!==V&&(n.activeTexture(V),at=V),n.bindTexture(L,rt||Mt[L]),Z.type=L,Z.texture=rt)}function z(){const L=ft[at];L!==void 0&&L.type!==void 0&&(n.bindTexture(L.type,null),L.type=void 0,L.texture=void 0)}function j(){try{n.compressedTexImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function K(){try{n.compressedTexImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function X(){try{n.texSubImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Et(){try{n.texSubImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function lt(){try{n.compressedTexSubImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function pt(){try{n.compressedTexSubImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Qt(){try{n.texStorage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Q(){try{n.texStorage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function mt(){try{n.texImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Lt(){try{n.texImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Ut(L){ue.equals(L)===!1&&(n.scissor(L.x,L.y,L.z,L.w),ue.copy(L))}function gt(L){q.equals(L)===!1&&(n.viewport(L.x,L.y,L.z,L.w),q.copy(L))}function jt(L,rt){let V=c.get(rt);V===void 0&&(V=new WeakMap,c.set(rt,V));let Z=V.get(L);Z===void 0&&(Z=n.getUniformBlockIndex(rt,L.name),V.set(L,Z))}function Ht(L,rt){const Z=c.get(rt).get(L);l.get(rt)!==Z&&(n.uniformBlockBinding(rt,Z,L.__bindingPointIndex),l.set(rt,Z))}function de(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),a.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),h={},at=null,ft={},d={},f=new WeakMap,m=[],g=null,_=!1,p=null,u=null,T=null,w=null,S=null,O=null,A=null,R=new Kt(0,0,0),N=0,M=!1,y=null,P=null,Y=null,H=null,$=null,ue.set(0,0,n.canvas.width,n.canvas.height),q.set(0,0,n.canvas.width,n.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:ot,disable:It,bindFramebuffer:Ot,drawBuffers:Xt,useProgram:xe,setBlending:U,setMaterial:nn,setFlipSided:qt,setCullFace:Yt,setLineWidth:Ct,setPolygonOffset:pe,setScissorTest:At,activeTexture:b,bindTexture:v,unbindTexture:z,compressedTexImage2D:j,compressedTexImage3D:K,texImage2D:mt,texImage3D:Lt,updateUBOMapping:jt,uniformBlockBinding:Ht,texStorage2D:Qt,texStorage3D:Q,texSubImage2D:X,texSubImage3D:Et,compressedTexSubImage2D:lt,compressedTexSubImage3D:pt,scissor:Ut,viewport:gt,reset:de}}function Xu(n,t,e,i){const s=tS(i);switch(e){case gf:return n*t;case vf:return n*t;case xf:return n*t*2;case yf:return n*t/s.components*s.byteLength;case ph:return n*t/s.components*s.byteLength;case Sf:return n*t*2/s.components*s.byteLength;case mh:return n*t*2/s.components*s.byteLength;case _f:return n*t*3/s.components*s.byteLength;case yn:return n*t*4/s.components*s.byteLength;case gh:return n*t*4/s.components*s.byteLength;case Za:case Ka:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case Ja:case Qa:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case ic:case rc:return Math.max(n,16)*Math.max(t,8)/4;case nc:case sc:return Math.max(n,8)*Math.max(t,8)/2;case ac:case oc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case lc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case cc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case hc:return Math.floor((n+4)/5)*Math.floor((t+3)/4)*16;case uc:return Math.floor((n+4)/5)*Math.floor((t+4)/5)*16;case dc:return Math.floor((n+5)/6)*Math.floor((t+4)/5)*16;case fc:return Math.floor((n+5)/6)*Math.floor((t+5)/6)*16;case pc:return Math.floor((n+7)/8)*Math.floor((t+4)/5)*16;case mc:return Math.floor((n+7)/8)*Math.floor((t+5)/6)*16;case gc:return Math.floor((n+7)/8)*Math.floor((t+7)/8)*16;case _c:return Math.floor((n+9)/10)*Math.floor((t+4)/5)*16;case vc:return Math.floor((n+9)/10)*Math.floor((t+5)/6)*16;case xc:return Math.floor((n+9)/10)*Math.floor((t+7)/8)*16;case yc:return Math.floor((n+9)/10)*Math.floor((t+9)/10)*16;case Sc:return Math.floor((n+11)/12)*Math.floor((t+9)/10)*16;case Mc:return Math.floor((n+11)/12)*Math.floor((t+11)/12)*16;case to:case Ec:case bc:return Math.ceil(n/4)*Math.ceil(t/4)*16;case Mf:case wc:return Math.ceil(n/4)*Math.ceil(t/4)*8;case Tc:case Ac:return Math.ceil(n/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function tS(n){switch(n){case ei:case ff:return{byteLength:1,components:1};case ta:case pf:case ra:return{byteLength:2,components:1};case dh:case fh:return{byteLength:2,components:4};case Qi:case uh:case Zn:return{byteLength:4,components:1};case mf:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${n}.`)}function eS(n,t,e,i,s,r,a){const o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Pt,h=new WeakMap;let d;const f=new WeakMap;let m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(b,v){return m?new OffscreenCanvas(b,v):vo("canvas")}function _(b,v,z){let j=1;const K=At(b);if((K.width>z||K.height>z)&&(j=z/Math.max(K.width,K.height)),j<1)if(typeof HTMLImageElement<"u"&&b instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&b instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&b instanceof ImageBitmap||typeof VideoFrame<"u"&&b instanceof VideoFrame){const X=Math.floor(j*K.width),Et=Math.floor(j*K.height);d===void 0&&(d=g(X,Et));const lt=v?g(X,Et):d;return lt.width=X,lt.height=Et,lt.getContext("2d").drawImage(b,0,0,X,Et),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+K.width+"x"+K.height+") to ("+X+"x"+Et+")."),lt}else return"data"in b&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+K.width+"x"+K.height+")."),b;return b}function p(b){return b.generateMipmaps}function u(b){n.generateMipmap(b)}function T(b){return b.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:b.isWebGL3DRenderTarget?n.TEXTURE_3D:b.isWebGLArrayRenderTarget||b.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function w(b,v,z,j,K=!1){if(b!==null){if(n[b]!==void 0)return n[b];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+b+"'")}let X=v;if(v===n.RED&&(z===n.FLOAT&&(X=n.R32F),z===n.HALF_FLOAT&&(X=n.R16F),z===n.UNSIGNED_BYTE&&(X=n.R8)),v===n.RED_INTEGER&&(z===n.UNSIGNED_BYTE&&(X=n.R8UI),z===n.UNSIGNED_SHORT&&(X=n.R16UI),z===n.UNSIGNED_INT&&(X=n.R32UI),z===n.BYTE&&(X=n.R8I),z===n.SHORT&&(X=n.R16I),z===n.INT&&(X=n.R32I)),v===n.RG&&(z===n.FLOAT&&(X=n.RG32F),z===n.HALF_FLOAT&&(X=n.RG16F),z===n.UNSIGNED_BYTE&&(X=n.RG8)),v===n.RG_INTEGER&&(z===n.UNSIGNED_BYTE&&(X=n.RG8UI),z===n.UNSIGNED_SHORT&&(X=n.RG16UI),z===n.UNSIGNED_INT&&(X=n.RG32UI),z===n.BYTE&&(X=n.RG8I),z===n.SHORT&&(X=n.RG16I),z===n.INT&&(X=n.RG32I)),v===n.RGB_INTEGER&&(z===n.UNSIGNED_BYTE&&(X=n.RGB8UI),z===n.UNSIGNED_SHORT&&(X=n.RGB16UI),z===n.UNSIGNED_INT&&(X=n.RGB32UI),z===n.BYTE&&(X=n.RGB8I),z===n.SHORT&&(X=n.RGB16I),z===n.INT&&(X=n.RGB32I)),v===n.RGBA_INTEGER&&(z===n.UNSIGNED_BYTE&&(X=n.RGBA8UI),z===n.UNSIGNED_SHORT&&(X=n.RGBA16UI),z===n.UNSIGNED_INT&&(X=n.RGBA32UI),z===n.BYTE&&(X=n.RGBA8I),z===n.SHORT&&(X=n.RGBA16I),z===n.INT&&(X=n.RGBA32I)),v===n.RGB&&z===n.UNSIGNED_INT_5_9_9_9_REV&&(X=n.RGB9_E5),v===n.RGBA){const Et=K?Lo:te.getTransfer(j);z===n.FLOAT&&(X=n.RGBA32F),z===n.HALF_FLOAT&&(X=n.RGBA16F),z===n.UNSIGNED_BYTE&&(X=Et===le?n.SRGB8_ALPHA8:n.RGBA8),z===n.UNSIGNED_SHORT_4_4_4_4&&(X=n.RGBA4),z===n.UNSIGNED_SHORT_5_5_5_1&&(X=n.RGB5_A1)}return(X===n.R16F||X===n.R32F||X===n.RG16F||X===n.RG32F||X===n.RGBA16F||X===n.RGBA32F)&&t.get("EXT_color_buffer_float"),X}function S(b,v){let z;return b?v===null||v===Qi||v===or?z=n.DEPTH24_STENCIL8:v===Zn?z=n.DEPTH32F_STENCIL8:v===ta&&(z=n.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):v===null||v===Qi||v===or?z=n.DEPTH_COMPONENT24:v===Zn?z=n.DEPTH_COMPONENT32F:v===ta&&(z=n.DEPTH_COMPONENT16),z}function O(b,v){return p(b)===!0||b.isFramebufferTexture&&b.minFilter!==Mn&&b.minFilter!==xn?Math.log2(Math.max(v.width,v.height))+1:b.mipmaps!==void 0&&b.mipmaps.length>0?b.mipmaps.length:b.isCompressedTexture&&Array.isArray(b.image)?v.mipmaps.length:1}function A(b){const v=b.target;v.removeEventListener("dispose",A),N(v),v.isVideoTexture&&h.delete(v)}function R(b){const v=b.target;v.removeEventListener("dispose",R),y(v)}function N(b){const v=i.get(b);if(v.__webglInit===void 0)return;const z=b.source,j=f.get(z);if(j){const K=j[v.__cacheKey];K.usedTimes--,K.usedTimes===0&&M(b),Object.keys(j).length===0&&f.delete(z)}i.remove(b)}function M(b){const v=i.get(b);n.deleteTexture(v.__webglTexture);const z=b.source,j=f.get(z);delete j[v.__cacheKey],a.memory.textures--}function y(b){const v=i.get(b);if(b.depthTexture&&(b.depthTexture.dispose(),i.remove(b.depthTexture)),b.isWebGLCubeRenderTarget)for(let j=0;j<6;j++){if(Array.isArray(v.__webglFramebuffer[j]))for(let K=0;K<v.__webglFramebuffer[j].length;K++)n.deleteFramebuffer(v.__webglFramebuffer[j][K]);else n.deleteFramebuffer(v.__webglFramebuffer[j]);v.__webglDepthbuffer&&n.deleteRenderbuffer(v.__webglDepthbuffer[j])}else{if(Array.isArray(v.__webglFramebuffer))for(let j=0;j<v.__webglFramebuffer.length;j++)n.deleteFramebuffer(v.__webglFramebuffer[j]);else n.deleteFramebuffer(v.__webglFramebuffer);if(v.__webglDepthbuffer&&n.deleteRenderbuffer(v.__webglDepthbuffer),v.__webglMultisampledFramebuffer&&n.deleteFramebuffer(v.__webglMultisampledFramebuffer),v.__webglColorRenderbuffer)for(let j=0;j<v.__webglColorRenderbuffer.length;j++)v.__webglColorRenderbuffer[j]&&n.deleteRenderbuffer(v.__webglColorRenderbuffer[j]);v.__webglDepthRenderbuffer&&n.deleteRenderbuffer(v.__webglDepthRenderbuffer)}const z=b.textures;for(let j=0,K=z.length;j<K;j++){const X=i.get(z[j]);X.__webglTexture&&(n.deleteTexture(X.__webglTexture),a.memory.textures--),i.remove(z[j])}i.remove(b)}let P=0;function Y(){P=0}function H(){const b=P;return b>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+b+" texture units while this GPU supports only "+s.maxTextures),P+=1,b}function $(b){const v=[];return v.push(b.wrapS),v.push(b.wrapT),v.push(b.wrapR||0),v.push(b.magFilter),v.push(b.minFilter),v.push(b.anisotropy),v.push(b.internalFormat),v.push(b.format),v.push(b.type),v.push(b.generateMipmaps),v.push(b.premultiplyAlpha),v.push(b.flipY),v.push(b.unpackAlignment),v.push(b.colorSpace),v.join()}function J(b,v){const z=i.get(b);if(b.isVideoTexture&&Ct(b),b.isRenderTargetTexture===!1&&b.version>0&&z.__version!==b.version){const j=b.image;if(j===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(j.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{q(z,b,v);return}}e.bindTexture(n.TEXTURE_2D,z.__webglTexture,n.TEXTURE0+v)}function W(b,v){const z=i.get(b);if(b.version>0&&z.__version!==b.version){q(z,b,v);return}e.bindTexture(n.TEXTURE_2D_ARRAY,z.__webglTexture,n.TEXTURE0+v)}function et(b,v){const z=i.get(b);if(b.version>0&&z.__version!==b.version){q(z,b,v);return}e.bindTexture(n.TEXTURE_3D,z.__webglTexture,n.TEXTURE0+v)}function G(b,v){const z=i.get(b);if(b.version>0&&z.__version!==b.version){nt(z,b,v);return}e.bindTexture(n.TEXTURE_CUBE_MAP,z.__webglTexture,n.TEXTURE0+v)}const at={[tc]:n.REPEAT,[$i]:n.CLAMP_TO_EDGE,[ec]:n.MIRRORED_REPEAT},ft={[Mn]:n.NEAREST,[Hg]:n.NEAREST_MIPMAP_NEAREST,[ua]:n.NEAREST_MIPMAP_LINEAR,[xn]:n.LINEAR,[ko]:n.LINEAR_MIPMAP_NEAREST,[qi]:n.LINEAR_MIPMAP_LINEAR},Tt={[Xg]:n.NEVER,[Kg]:n.ALWAYS,[$g]:n.LESS,[bf]:n.LEQUAL,[qg]:n.EQUAL,[Zg]:n.GEQUAL,[Yg]:n.GREATER,[jg]:n.NOTEQUAL};function Wt(b,v){if(v.type===Zn&&t.has("OES_texture_float_linear")===!1&&(v.magFilter===xn||v.magFilter===ko||v.magFilter===ua||v.magFilter===qi||v.minFilter===xn||v.minFilter===ko||v.minFilter===ua||v.minFilter===qi)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(b,n.TEXTURE_WRAP_S,at[v.wrapS]),n.texParameteri(b,n.TEXTURE_WRAP_T,at[v.wrapT]),(b===n.TEXTURE_3D||b===n.TEXTURE_2D_ARRAY)&&n.texParameteri(b,n.TEXTURE_WRAP_R,at[v.wrapR]),n.texParameteri(b,n.TEXTURE_MAG_FILTER,ft[v.magFilter]),n.texParameteri(b,n.TEXTURE_MIN_FILTER,ft[v.minFilter]),v.compareFunction&&(n.texParameteri(b,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(b,n.TEXTURE_COMPARE_FUNC,Tt[v.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(v.magFilter===Mn||v.minFilter!==ua&&v.minFilter!==qi||v.type===Zn&&t.has("OES_texture_float_linear")===!1)return;if(v.anisotropy>1||i.get(v).__currentAnisotropy){const z=t.get("EXT_texture_filter_anisotropic");n.texParameterf(b,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(v.anisotropy,s.getMaxAnisotropy())),i.get(v).__currentAnisotropy=v.anisotropy}}}function ue(b,v){let z=!1;b.__webglInit===void 0&&(b.__webglInit=!0,v.addEventListener("dispose",A));const j=v.source;let K=f.get(j);K===void 0&&(K={},f.set(j,K));const X=$(v);if(X!==b.__cacheKey){K[X]===void 0&&(K[X]={texture:n.createTexture(),usedTimes:0},a.memory.textures++,z=!0),K[X].usedTimes++;const Et=K[b.__cacheKey];Et!==void 0&&(K[b.__cacheKey].usedTimes--,Et.usedTimes===0&&M(v)),b.__cacheKey=X,b.__webglTexture=K[X].texture}return z}function q(b,v,z){let j=n.TEXTURE_2D;(v.isDataArrayTexture||v.isCompressedArrayTexture)&&(j=n.TEXTURE_2D_ARRAY),v.isData3DTexture&&(j=n.TEXTURE_3D);const K=ue(b,v),X=v.source;e.bindTexture(j,b.__webglTexture,n.TEXTURE0+z);const Et=i.get(X);if(X.version!==Et.__version||K===!0){e.activeTexture(n.TEXTURE0+z);const lt=te.getPrimaries(te.workingColorSpace),pt=v.colorSpace===mi?null:te.getPrimaries(v.colorSpace),Qt=v.colorSpace===mi||lt===pt?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,v.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,v.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Qt);let Q=_(v.image,!1,s.maxTextureSize);Q=pe(v,Q);const mt=r.convert(v.format,v.colorSpace),Lt=r.convert(v.type);let Ut=w(v.internalFormat,mt,Lt,v.colorSpace,v.isVideoTexture);Wt(j,v);let gt;const jt=v.mipmaps,Ht=v.isVideoTexture!==!0,de=Et.__version===void 0||K===!0,L=X.dataReady,rt=O(v,Q);if(v.isDepthTexture)Ut=S(v.format===lr,v.type),de&&(Ht?e.texStorage2D(n.TEXTURE_2D,1,Ut,Q.width,Q.height):e.texImage2D(n.TEXTURE_2D,0,Ut,Q.width,Q.height,0,mt,Lt,null));else if(v.isDataTexture)if(jt.length>0){Ht&&de&&e.texStorage2D(n.TEXTURE_2D,rt,Ut,jt[0].width,jt[0].height);for(let V=0,Z=jt.length;V<Z;V++)gt=jt[V],Ht?L&&e.texSubImage2D(n.TEXTURE_2D,V,0,0,gt.width,gt.height,mt,Lt,gt.data):e.texImage2D(n.TEXTURE_2D,V,Ut,gt.width,gt.height,0,mt,Lt,gt.data);v.generateMipmaps=!1}else Ht?(de&&e.texStorage2D(n.TEXTURE_2D,rt,Ut,Q.width,Q.height),L&&e.texSubImage2D(n.TEXTURE_2D,0,0,0,Q.width,Q.height,mt,Lt,Q.data)):e.texImage2D(n.TEXTURE_2D,0,Ut,Q.width,Q.height,0,mt,Lt,Q.data);else if(v.isCompressedTexture)if(v.isCompressedArrayTexture){Ht&&de&&e.texStorage3D(n.TEXTURE_2D_ARRAY,rt,Ut,jt[0].width,jt[0].height,Q.depth);for(let V=0,Z=jt.length;V<Z;V++)if(gt=jt[V],v.format!==yn)if(mt!==null)if(Ht){if(L)if(v.layerUpdates.size>0){const ut=Xu(gt.width,gt.height,v.format,v.type);for(const ct of v.layerUpdates){const zt=gt.data.subarray(ct*ut/gt.data.BYTES_PER_ELEMENT,(ct+1)*ut/gt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,V,0,0,ct,gt.width,gt.height,1,mt,zt)}v.clearLayerUpdates()}else e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,V,0,0,0,gt.width,gt.height,Q.depth,mt,gt.data)}else e.compressedTexImage3D(n.TEXTURE_2D_ARRAY,V,Ut,gt.width,gt.height,Q.depth,0,gt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Ht?L&&e.texSubImage3D(n.TEXTURE_2D_ARRAY,V,0,0,0,gt.width,gt.height,Q.depth,mt,Lt,gt.data):e.texImage3D(n.TEXTURE_2D_ARRAY,V,Ut,gt.width,gt.height,Q.depth,0,mt,Lt,gt.data)}else{Ht&&de&&e.texStorage2D(n.TEXTURE_2D,rt,Ut,jt[0].width,jt[0].height);for(let V=0,Z=jt.length;V<Z;V++)gt=jt[V],v.format!==yn?mt!==null?Ht?L&&e.compressedTexSubImage2D(n.TEXTURE_2D,V,0,0,gt.width,gt.height,mt,gt.data):e.compressedTexImage2D(n.TEXTURE_2D,V,Ut,gt.width,gt.height,0,gt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Ht?L&&e.texSubImage2D(n.TEXTURE_2D,V,0,0,gt.width,gt.height,mt,Lt,gt.data):e.texImage2D(n.TEXTURE_2D,V,Ut,gt.width,gt.height,0,mt,Lt,gt.data)}else if(v.isDataArrayTexture)if(Ht){if(de&&e.texStorage3D(n.TEXTURE_2D_ARRAY,rt,Ut,Q.width,Q.height,Q.depth),L)if(v.layerUpdates.size>0){const V=Xu(Q.width,Q.height,v.format,v.type);for(const Z of v.layerUpdates){const ut=Q.data.subarray(Z*V/Q.data.BYTES_PER_ELEMENT,(Z+1)*V/Q.data.BYTES_PER_ELEMENT);e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,Z,Q.width,Q.height,1,mt,Lt,ut)}v.clearLayerUpdates()}else e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,Q.width,Q.height,Q.depth,mt,Lt,Q.data)}else e.texImage3D(n.TEXTURE_2D_ARRAY,0,Ut,Q.width,Q.height,Q.depth,0,mt,Lt,Q.data);else if(v.isData3DTexture)Ht?(de&&e.texStorage3D(n.TEXTURE_3D,rt,Ut,Q.width,Q.height,Q.depth),L&&e.texSubImage3D(n.TEXTURE_3D,0,0,0,0,Q.width,Q.height,Q.depth,mt,Lt,Q.data)):e.texImage3D(n.TEXTURE_3D,0,Ut,Q.width,Q.height,Q.depth,0,mt,Lt,Q.data);else if(v.isFramebufferTexture){if(de)if(Ht)e.texStorage2D(n.TEXTURE_2D,rt,Ut,Q.width,Q.height);else{let V=Q.width,Z=Q.height;for(let ut=0;ut<rt;ut++)e.texImage2D(n.TEXTURE_2D,ut,Ut,V,Z,0,mt,Lt,null),V>>=1,Z>>=1}}else if(jt.length>0){if(Ht&&de){const V=At(jt[0]);e.texStorage2D(n.TEXTURE_2D,rt,Ut,V.width,V.height)}for(let V=0,Z=jt.length;V<Z;V++)gt=jt[V],Ht?L&&e.texSubImage2D(n.TEXTURE_2D,V,0,0,mt,Lt,gt):e.texImage2D(n.TEXTURE_2D,V,Ut,mt,Lt,gt);v.generateMipmaps=!1}else if(Ht){if(de){const V=At(Q);e.texStorage2D(n.TEXTURE_2D,rt,Ut,V.width,V.height)}L&&e.texSubImage2D(n.TEXTURE_2D,0,0,0,mt,Lt,Q)}else e.texImage2D(n.TEXTURE_2D,0,Ut,mt,Lt,Q);p(v)&&u(j),Et.__version=X.version,v.onUpdate&&v.onUpdate(v)}b.__version=v.version}function nt(b,v,z){if(v.image.length!==6)return;const j=ue(b,v),K=v.source;e.bindTexture(n.TEXTURE_CUBE_MAP,b.__webglTexture,n.TEXTURE0+z);const X=i.get(K);if(K.version!==X.__version||j===!0){e.activeTexture(n.TEXTURE0+z);const Et=te.getPrimaries(te.workingColorSpace),lt=v.colorSpace===mi?null:te.getPrimaries(v.colorSpace),pt=v.colorSpace===mi||Et===lt?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,v.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,v.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,pt);const Qt=v.isCompressedTexture||v.image[0].isCompressedTexture,Q=v.image[0]&&v.image[0].isDataTexture,mt=[];for(let Z=0;Z<6;Z++)!Qt&&!Q?mt[Z]=_(v.image[Z],!0,s.maxCubemapSize):mt[Z]=Q?v.image[Z].image:v.image[Z],mt[Z]=pe(v,mt[Z]);const Lt=mt[0],Ut=r.convert(v.format,v.colorSpace),gt=r.convert(v.type),jt=w(v.internalFormat,Ut,gt,v.colorSpace),Ht=v.isVideoTexture!==!0,de=X.__version===void 0||j===!0,L=K.dataReady;let rt=O(v,Lt);Wt(n.TEXTURE_CUBE_MAP,v);let V;if(Qt){Ht&&de&&e.texStorage2D(n.TEXTURE_CUBE_MAP,rt,jt,Lt.width,Lt.height);for(let Z=0;Z<6;Z++){V=mt[Z].mipmaps;for(let ut=0;ut<V.length;ut++){const ct=V[ut];v.format!==yn?Ut!==null?Ht?L&&e.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ut,0,0,ct.width,ct.height,Ut,ct.data):e.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ut,jt,ct.width,ct.height,0,ct.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ht?L&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ut,0,0,ct.width,ct.height,Ut,gt,ct.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ut,jt,ct.width,ct.height,0,Ut,gt,ct.data)}}}else{if(V=v.mipmaps,Ht&&de){V.length>0&&rt++;const Z=At(mt[0]);e.texStorage2D(n.TEXTURE_CUBE_MAP,rt,jt,Z.width,Z.height)}for(let Z=0;Z<6;Z++)if(Q){Ht?L&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,0,0,0,mt[Z].width,mt[Z].height,Ut,gt,mt[Z].data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,0,jt,mt[Z].width,mt[Z].height,0,Ut,gt,mt[Z].data);for(let ut=0;ut<V.length;ut++){const zt=V[ut].image[Z].image;Ht?L&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ut+1,0,0,zt.width,zt.height,Ut,gt,zt.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ut+1,jt,zt.width,zt.height,0,Ut,gt,zt.data)}}else{Ht?L&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,0,0,0,Ut,gt,mt[Z]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,0,jt,Ut,gt,mt[Z]);for(let ut=0;ut<V.length;ut++){const ct=V[ut];Ht?L&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ut+1,0,0,Ut,gt,ct.image[Z]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Z,ut+1,jt,Ut,gt,ct.image[Z])}}}p(v)&&u(n.TEXTURE_CUBE_MAP),X.__version=K.version,v.onUpdate&&v.onUpdate(v)}b.__version=v.version}function Mt(b,v,z,j,K,X){const Et=r.convert(z.format,z.colorSpace),lt=r.convert(z.type),pt=w(z.internalFormat,Et,lt,z.colorSpace),Qt=i.get(v),Q=i.get(z);if(Q.__renderTarget=v,!Qt.__hasExternalTextures){const mt=Math.max(1,v.width>>X),Lt=Math.max(1,v.height>>X);K===n.TEXTURE_3D||K===n.TEXTURE_2D_ARRAY?e.texImage3D(K,X,pt,mt,Lt,v.depth,0,Et,lt,null):e.texImage2D(K,X,pt,mt,Lt,0,Et,lt,null)}e.bindFramebuffer(n.FRAMEBUFFER,b),Yt(v)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,j,K,Q.__webglTexture,0,qt(v)):(K===n.TEXTURE_2D||K>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&K<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,j,K,Q.__webglTexture,X),e.bindFramebuffer(n.FRAMEBUFFER,null)}function ot(b,v,z){if(n.bindRenderbuffer(n.RENDERBUFFER,b),v.depthBuffer){const j=v.depthTexture,K=j&&j.isDepthTexture?j.type:null,X=S(v.stencilBuffer,K),Et=v.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,lt=qt(v);Yt(v)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,lt,X,v.width,v.height):z?n.renderbufferStorageMultisample(n.RENDERBUFFER,lt,X,v.width,v.height):n.renderbufferStorage(n.RENDERBUFFER,X,v.width,v.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,Et,n.RENDERBUFFER,b)}else{const j=v.textures;for(let K=0;K<j.length;K++){const X=j[K],Et=r.convert(X.format,X.colorSpace),lt=r.convert(X.type),pt=w(X.internalFormat,Et,lt,X.colorSpace),Qt=qt(v);z&&Yt(v)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,Qt,pt,v.width,v.height):Yt(v)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,Qt,pt,v.width,v.height):n.renderbufferStorage(n.RENDERBUFFER,pt,v.width,v.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function It(b,v){if(v&&v.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(n.FRAMEBUFFER,b),!(v.depthTexture&&v.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const j=i.get(v.depthTexture);j.__renderTarget=v,(!j.__webglTexture||v.depthTexture.image.width!==v.width||v.depthTexture.image.height!==v.height)&&(v.depthTexture.image.width=v.width,v.depthTexture.image.height=v.height,v.depthTexture.needsUpdate=!0),J(v.depthTexture,0);const K=j.__webglTexture,X=qt(v);if(v.depthTexture.format===Ys)Yt(v)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,K,0,X):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,K,0);else if(v.depthTexture.format===lr)Yt(v)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,K,0,X):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,K,0);else throw new Error("Unknown depthTexture format")}function Ot(b){const v=i.get(b),z=b.isWebGLCubeRenderTarget===!0;if(v.__boundDepthTexture!==b.depthTexture){const j=b.depthTexture;if(v.__depthDisposeCallback&&v.__depthDisposeCallback(),j){const K=()=>{delete v.__boundDepthTexture,delete v.__depthDisposeCallback,j.removeEventListener("dispose",K)};j.addEventListener("dispose",K),v.__depthDisposeCallback=K}v.__boundDepthTexture=j}if(b.depthTexture&&!v.__autoAllocateDepthBuffer){if(z)throw new Error("target.depthTexture not supported in Cube render targets");It(v.__webglFramebuffer,b)}else if(z){v.__webglDepthbuffer=[];for(let j=0;j<6;j++)if(e.bindFramebuffer(n.FRAMEBUFFER,v.__webglFramebuffer[j]),v.__webglDepthbuffer[j]===void 0)v.__webglDepthbuffer[j]=n.createRenderbuffer(),ot(v.__webglDepthbuffer[j],b,!1);else{const K=b.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,X=v.__webglDepthbuffer[j];n.bindRenderbuffer(n.RENDERBUFFER,X),n.framebufferRenderbuffer(n.FRAMEBUFFER,K,n.RENDERBUFFER,X)}}else if(e.bindFramebuffer(n.FRAMEBUFFER,v.__webglFramebuffer),v.__webglDepthbuffer===void 0)v.__webglDepthbuffer=n.createRenderbuffer(),ot(v.__webglDepthbuffer,b,!1);else{const j=b.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,K=v.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,K),n.framebufferRenderbuffer(n.FRAMEBUFFER,j,n.RENDERBUFFER,K)}e.bindFramebuffer(n.FRAMEBUFFER,null)}function Xt(b,v,z){const j=i.get(b);v!==void 0&&Mt(j.__webglFramebuffer,b,b.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),z!==void 0&&Ot(b)}function xe(b){const v=b.texture,z=i.get(b),j=i.get(v);b.addEventListener("dispose",R);const K=b.textures,X=b.isWebGLCubeRenderTarget===!0,Et=K.length>1;if(Et||(j.__webglTexture===void 0&&(j.__webglTexture=n.createTexture()),j.__version=v.version,a.memory.textures++),X){z.__webglFramebuffer=[];for(let lt=0;lt<6;lt++)if(v.mipmaps&&v.mipmaps.length>0){z.__webglFramebuffer[lt]=[];for(let pt=0;pt<v.mipmaps.length;pt++)z.__webglFramebuffer[lt][pt]=n.createFramebuffer()}else z.__webglFramebuffer[lt]=n.createFramebuffer()}else{if(v.mipmaps&&v.mipmaps.length>0){z.__webglFramebuffer=[];for(let lt=0;lt<v.mipmaps.length;lt++)z.__webglFramebuffer[lt]=n.createFramebuffer()}else z.__webglFramebuffer=n.createFramebuffer();if(Et)for(let lt=0,pt=K.length;lt<pt;lt++){const Qt=i.get(K[lt]);Qt.__webglTexture===void 0&&(Qt.__webglTexture=n.createTexture(),a.memory.textures++)}if(b.samples>0&&Yt(b)===!1){z.__webglMultisampledFramebuffer=n.createFramebuffer(),z.__webglColorRenderbuffer=[],e.bindFramebuffer(n.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let lt=0;lt<K.length;lt++){const pt=K[lt];z.__webglColorRenderbuffer[lt]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,z.__webglColorRenderbuffer[lt]);const Qt=r.convert(pt.format,pt.colorSpace),Q=r.convert(pt.type),mt=w(pt.internalFormat,Qt,Q,pt.colorSpace,b.isXRRenderTarget===!0),Lt=qt(b);n.renderbufferStorageMultisample(n.RENDERBUFFER,Lt,mt,b.width,b.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+lt,n.RENDERBUFFER,z.__webglColorRenderbuffer[lt])}n.bindRenderbuffer(n.RENDERBUFFER,null),b.depthBuffer&&(z.__webglDepthRenderbuffer=n.createRenderbuffer(),ot(z.__webglDepthRenderbuffer,b,!0)),e.bindFramebuffer(n.FRAMEBUFFER,null)}}if(X){e.bindTexture(n.TEXTURE_CUBE_MAP,j.__webglTexture),Wt(n.TEXTURE_CUBE_MAP,v);for(let lt=0;lt<6;lt++)if(v.mipmaps&&v.mipmaps.length>0)for(let pt=0;pt<v.mipmaps.length;pt++)Mt(z.__webglFramebuffer[lt][pt],b,v,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+lt,pt);else Mt(z.__webglFramebuffer[lt],b,v,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+lt,0);p(v)&&u(n.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Et){for(let lt=0,pt=K.length;lt<pt;lt++){const Qt=K[lt],Q=i.get(Qt);e.bindTexture(n.TEXTURE_2D,Q.__webglTexture),Wt(n.TEXTURE_2D,Qt),Mt(z.__webglFramebuffer,b,Qt,n.COLOR_ATTACHMENT0+lt,n.TEXTURE_2D,0),p(Qt)&&u(n.TEXTURE_2D)}e.unbindTexture()}else{let lt=n.TEXTURE_2D;if((b.isWebGL3DRenderTarget||b.isWebGLArrayRenderTarget)&&(lt=b.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),e.bindTexture(lt,j.__webglTexture),Wt(lt,v),v.mipmaps&&v.mipmaps.length>0)for(let pt=0;pt<v.mipmaps.length;pt++)Mt(z.__webglFramebuffer[pt],b,v,n.COLOR_ATTACHMENT0,lt,pt);else Mt(z.__webglFramebuffer,b,v,n.COLOR_ATTACHMENT0,lt,0);p(v)&&u(lt),e.unbindTexture()}b.depthBuffer&&Ot(b)}function Jt(b){const v=b.textures;for(let z=0,j=v.length;z<j;z++){const K=v[z];if(p(K)){const X=T(b),Et=i.get(K).__webglTexture;e.bindTexture(X,Et),u(X),e.unbindTexture()}}}const Me=[],U=[];function nn(b){if(b.samples>0){if(Yt(b)===!1){const v=b.textures,z=b.width,j=b.height;let K=n.COLOR_BUFFER_BIT;const X=b.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Et=i.get(b),lt=v.length>1;if(lt)for(let pt=0;pt<v.length;pt++)e.bindFramebuffer(n.FRAMEBUFFER,Et.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+pt,n.RENDERBUFFER,null),e.bindFramebuffer(n.FRAMEBUFFER,Et.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+pt,n.TEXTURE_2D,null,0);e.bindFramebuffer(n.READ_FRAMEBUFFER,Et.__webglMultisampledFramebuffer),e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Et.__webglFramebuffer);for(let pt=0;pt<v.length;pt++){if(b.resolveDepthBuffer&&(b.depthBuffer&&(K|=n.DEPTH_BUFFER_BIT),b.stencilBuffer&&b.resolveStencilBuffer&&(K|=n.STENCIL_BUFFER_BIT)),lt){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,Et.__webglColorRenderbuffer[pt]);const Qt=i.get(v[pt]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,Qt,0)}n.blitFramebuffer(0,0,z,j,0,0,z,j,K,n.NEAREST),l===!0&&(Me.length=0,U.length=0,Me.push(n.COLOR_ATTACHMENT0+pt),b.depthBuffer&&b.resolveDepthBuffer===!1&&(Me.push(X),U.push(X),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,U)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,Me))}if(e.bindFramebuffer(n.READ_FRAMEBUFFER,null),e.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),lt)for(let pt=0;pt<v.length;pt++){e.bindFramebuffer(n.FRAMEBUFFER,Et.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+pt,n.RENDERBUFFER,Et.__webglColorRenderbuffer[pt]);const Qt=i.get(v[pt]).__webglTexture;e.bindFramebuffer(n.FRAMEBUFFER,Et.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+pt,n.TEXTURE_2D,Qt,0)}e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Et.__webglMultisampledFramebuffer)}else if(b.depthBuffer&&b.resolveDepthBuffer===!1&&l){const v=b.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[v])}}}function qt(b){return Math.min(s.maxSamples,b.samples)}function Yt(b){const v=i.get(b);return b.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&v.__useRenderToTexture!==!1}function Ct(b){const v=a.render.frame;h.get(b)!==v&&(h.set(b,v),b.update())}function pe(b,v){const z=b.colorSpace,j=b.format,K=b.type;return b.isCompressedTexture===!0||b.isVideoTexture===!0||z!==hr&&z!==mi&&(te.getTransfer(z)===le?(j!==yn||K!==ei)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",z)),v}function At(b){return typeof HTMLImageElement<"u"&&b instanceof HTMLImageElement?(c.width=b.naturalWidth||b.width,c.height=b.naturalHeight||b.height):typeof VideoFrame<"u"&&b instanceof VideoFrame?(c.width=b.displayWidth,c.height=b.displayHeight):(c.width=b.width,c.height=b.height),c}this.allocateTextureUnit=H,this.resetTextureUnits=Y,this.setTexture2D=J,this.setTexture2DArray=W,this.setTexture3D=et,this.setTextureCube=G,this.rebindTextures=Xt,this.setupRenderTarget=xe,this.updateRenderTargetMipmap=Jt,this.updateMultisampleRenderTarget=nn,this.setupDepthRenderbuffer=Ot,this.setupFrameBufferTexture=Mt,this.useMultisampledRTT=Yt}function nS(n,t){function e(i,s=mi){let r;const a=te.getTransfer(s);if(i===ei)return n.UNSIGNED_BYTE;if(i===dh)return n.UNSIGNED_SHORT_4_4_4_4;if(i===fh)return n.UNSIGNED_SHORT_5_5_5_1;if(i===mf)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===ff)return n.BYTE;if(i===pf)return n.SHORT;if(i===ta)return n.UNSIGNED_SHORT;if(i===uh)return n.INT;if(i===Qi)return n.UNSIGNED_INT;if(i===Zn)return n.FLOAT;if(i===ra)return n.HALF_FLOAT;if(i===gf)return n.ALPHA;if(i===_f)return n.RGB;if(i===yn)return n.RGBA;if(i===vf)return n.LUMINANCE;if(i===xf)return n.LUMINANCE_ALPHA;if(i===Ys)return n.DEPTH_COMPONENT;if(i===lr)return n.DEPTH_STENCIL;if(i===yf)return n.RED;if(i===ph)return n.RED_INTEGER;if(i===Sf)return n.RG;if(i===mh)return n.RG_INTEGER;if(i===gh)return n.RGBA_INTEGER;if(i===Za||i===Ka||i===Ja||i===Qa)if(a===le)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===Za)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Ka)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Ja)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Qa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===Za)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Ka)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Ja)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Qa)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===nc||i===ic||i===sc||i===rc)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===nc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===ic)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===sc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===rc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===ac||i===oc||i===lc)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(i===ac||i===oc)return a===le?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===lc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===cc||i===hc||i===uc||i===dc||i===fc||i===pc||i===mc||i===gc||i===_c||i===vc||i===xc||i===yc||i===Sc||i===Mc)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(i===cc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===hc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===uc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===dc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===fc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===pc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===mc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===gc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===_c)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===vc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===xc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===yc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===Sc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===Mc)return a===le?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===to||i===Ec||i===bc)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(i===to)return a===le?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===Ec)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===bc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===Mf||i===wc||i===Tc||i===Ac)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(i===to)return r.COMPRESSED_RED_RGTC1_EXT;if(i===wc)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Tc)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Ac)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===or?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:e}}class iS extends ln{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}}class Lr extends Ne{constructor(){super(),this.isGroup=!0,this.type="Group"}}const sS={type:"move"};class fl{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Lr,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Lr,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new F,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new F),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Lr,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new F,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new F),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const e=this._hand;if(e)for(const i of t.hand.values())this._getHandJoint(e,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,i){let s=null,r=null,a=null;const o=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){a=!0;for(const _ of t.hand.values()){const p=e.getJointPose(_,i),u=this._getHandJoint(c,_);p!==null&&(u.matrix.fromArray(p.transform.matrix),u.matrix.decompose(u.position,u.rotation,u.scale),u.matrixWorldNeedsUpdate=!0,u.jointRadius=p.radius),u.visible=p!==null}const h=c.joints["index-finger-tip"],d=c.joints["thumb-tip"],f=h.position.distanceTo(d.position),m=.02,g=.005;c.inputState.pinching&&f>m+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&f<=m-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,i),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));o!==null&&(s=e.getPose(t.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(sS)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){const i=new Lr;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[e.jointName]=i,t.add(i)}return t.joints[e.jointName]}}const rS=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,aS=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class oS{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e,i){if(this.texture===null){const s=new Xe,r=t.properties.get(s);r.__webglTexture=e.texture,(e.depthNear!=i.depthNear||e.depthFar!=i.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=s}}getMesh(t){if(this.texture!==null&&this.mesh===null){const e=t.cameras[0].viewport,i=new wi({vertexShader:rS,fragmentShader:aS,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Un(new Io(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class lS extends is{constructor(t,e){super();const i=this;let s=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,d=null,f=null,m=null,g=null;const _=new oS,p=e.getContextAttributes();let u=null,T=null;const w=[],S=[],O=new Pt;let A=null;const R=new ln;R.viewport=new Se;const N=new ln;N.viewport=new Se;const M=[R,N],y=new iS;let P=null,Y=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(q){let nt=w[q];return nt===void 0&&(nt=new fl,w[q]=nt),nt.getTargetRaySpace()},this.getControllerGrip=function(q){let nt=w[q];return nt===void 0&&(nt=new fl,w[q]=nt),nt.getGripSpace()},this.getHand=function(q){let nt=w[q];return nt===void 0&&(nt=new fl,w[q]=nt),nt.getHandSpace()};function H(q){const nt=S.indexOf(q.inputSource);if(nt===-1)return;const Mt=w[nt];Mt!==void 0&&(Mt.update(q.inputSource,q.frame,c||a),Mt.dispatchEvent({type:q.type,data:q.inputSource}))}function $(){s.removeEventListener("select",H),s.removeEventListener("selectstart",H),s.removeEventListener("selectend",H),s.removeEventListener("squeeze",H),s.removeEventListener("squeezestart",H),s.removeEventListener("squeezeend",H),s.removeEventListener("end",$),s.removeEventListener("inputsourceschange",J);for(let q=0;q<w.length;q++){const nt=S[q];nt!==null&&(S[q]=null,w[q].disconnect(nt))}P=null,Y=null,_.reset(),t.setRenderTarget(u),m=null,f=null,d=null,s=null,T=null,ue.stop(),i.isPresenting=!1,t.setPixelRatio(A),t.setSize(O.width,O.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(q){r=q,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(q){o=q,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(q){c=q},this.getBaseLayer=function(){return f!==null?f:m},this.getBinding=function(){return d},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(q){if(s=q,s!==null){if(u=t.getRenderTarget(),s.addEventListener("select",H),s.addEventListener("selectstart",H),s.addEventListener("selectend",H),s.addEventListener("squeeze",H),s.addEventListener("squeezestart",H),s.addEventListener("squeezeend",H),s.addEventListener("end",$),s.addEventListener("inputsourceschange",J),p.xrCompatible!==!0&&await e.makeXRCompatible(),A=t.getPixelRatio(),t.getSize(O),s.renderState.layers===void 0){const nt={antialias:p.antialias,alpha:!0,depth:p.depth,stencil:p.stencil,framebufferScaleFactor:r};m=new XRWebGLLayer(s,e,nt),s.updateRenderState({baseLayer:m}),t.setPixelRatio(1),t.setSize(m.framebufferWidth,m.framebufferHeight,!1),T=new ts(m.framebufferWidth,m.framebufferHeight,{format:yn,type:ei,colorSpace:t.outputColorSpace,stencilBuffer:p.stencil})}else{let nt=null,Mt=null,ot=null;p.depth&&(ot=p.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,nt=p.stencil?lr:Ys,Mt=p.stencil?or:Qi);const It={colorFormat:e.RGBA8,depthFormat:ot,scaleFactor:r};d=new XRWebGLBinding(s,e),f=d.createProjectionLayer(It),s.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),T=new ts(f.textureWidth,f.textureHeight,{format:yn,type:ei,depthTexture:new zf(f.textureWidth,f.textureHeight,Mt,void 0,void 0,void 0,void 0,void 0,void 0,nt),stencilBuffer:p.stencil,colorSpace:t.outputColorSpace,samples:p.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1})}T.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await s.requestReferenceSpace(o),ue.setContext(s),ue.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function J(q){for(let nt=0;nt<q.removed.length;nt++){const Mt=q.removed[nt],ot=S.indexOf(Mt);ot>=0&&(S[ot]=null,w[ot].disconnect(Mt))}for(let nt=0;nt<q.added.length;nt++){const Mt=q.added[nt];let ot=S.indexOf(Mt);if(ot===-1){for(let Ot=0;Ot<w.length;Ot++)if(Ot>=S.length){S.push(Mt),ot=Ot;break}else if(S[Ot]===null){S[Ot]=Mt,ot=Ot;break}if(ot===-1)break}const It=w[ot];It&&It.connect(Mt)}}const W=new F,et=new F;function G(q,nt,Mt){W.setFromMatrixPosition(nt.matrixWorld),et.setFromMatrixPosition(Mt.matrixWorld);const ot=W.distanceTo(et),It=nt.projectionMatrix.elements,Ot=Mt.projectionMatrix.elements,Xt=It[14]/(It[10]-1),xe=It[14]/(It[10]+1),Jt=(It[9]+1)/It[5],Me=(It[9]-1)/It[5],U=(It[8]-1)/It[0],nn=(Ot[8]+1)/Ot[0],qt=Xt*U,Yt=Xt*nn,Ct=ot/(-U+nn),pe=Ct*-U;if(nt.matrixWorld.decompose(q.position,q.quaternion,q.scale),q.translateX(pe),q.translateZ(Ct),q.matrixWorld.compose(q.position,q.quaternion,q.scale),q.matrixWorldInverse.copy(q.matrixWorld).invert(),It[10]===-1)q.projectionMatrix.copy(nt.projectionMatrix),q.projectionMatrixInverse.copy(nt.projectionMatrixInverse);else{const At=Xt+Ct,b=xe+Ct,v=qt-pe,z=Yt+(ot-pe),j=Jt*xe/b*At,K=Me*xe/b*At;q.projectionMatrix.makePerspective(v,z,j,K,At,b),q.projectionMatrixInverse.copy(q.projectionMatrix).invert()}}function at(q,nt){nt===null?q.matrixWorld.copy(q.matrix):q.matrixWorld.multiplyMatrices(nt.matrixWorld,q.matrix),q.matrixWorldInverse.copy(q.matrixWorld).invert()}this.updateCamera=function(q){if(s===null)return;let nt=q.near,Mt=q.far;_.texture!==null&&(_.depthNear>0&&(nt=_.depthNear),_.depthFar>0&&(Mt=_.depthFar)),y.near=N.near=R.near=nt,y.far=N.far=R.far=Mt,(P!==y.near||Y!==y.far)&&(s.updateRenderState({depthNear:y.near,depthFar:y.far}),P=y.near,Y=y.far),R.layers.mask=q.layers.mask|2,N.layers.mask=q.layers.mask|4,y.layers.mask=R.layers.mask|N.layers.mask;const ot=q.parent,It=y.cameras;at(y,ot);for(let Ot=0;Ot<It.length;Ot++)at(It[Ot],ot);It.length===2?G(y,R,N):y.projectionMatrix.copy(R.projectionMatrix),ft(q,y,ot)};function ft(q,nt,Mt){Mt===null?q.matrix.copy(nt.matrixWorld):(q.matrix.copy(Mt.matrixWorld),q.matrix.invert(),q.matrix.multiply(nt.matrixWorld)),q.matrix.decompose(q.position,q.quaternion,q.scale),q.updateMatrixWorld(!0),q.projectionMatrix.copy(nt.projectionMatrix),q.projectionMatrixInverse.copy(nt.projectionMatrixInverse),q.isPerspectiveCamera&&(q.fov=Rc*2*Math.atan(1/q.projectionMatrix.elements[5]),q.zoom=1)}this.getCamera=function(){return y},this.getFoveation=function(){if(!(f===null&&m===null))return l},this.setFoveation=function(q){l=q,f!==null&&(f.fixedFoveation=q),m!==null&&m.fixedFoveation!==void 0&&(m.fixedFoveation=q)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(y)};let Tt=null;function Wt(q,nt){if(h=nt.getViewerPose(c||a),g=nt,h!==null){const Mt=h.views;m!==null&&(t.setRenderTargetFramebuffer(T,m.framebuffer),t.setRenderTarget(T));let ot=!1;Mt.length!==y.cameras.length&&(y.cameras.length=0,ot=!0);for(let Ot=0;Ot<Mt.length;Ot++){const Xt=Mt[Ot];let xe=null;if(m!==null)xe=m.getViewport(Xt);else{const Me=d.getViewSubImage(f,Xt);xe=Me.viewport,Ot===0&&(t.setRenderTargetTextures(T,Me.colorTexture,f.ignoreDepthValues?void 0:Me.depthStencilTexture),t.setRenderTarget(T))}let Jt=M[Ot];Jt===void 0&&(Jt=new ln,Jt.layers.enable(Ot),Jt.viewport=new Se,M[Ot]=Jt),Jt.matrix.fromArray(Xt.transform.matrix),Jt.matrix.decompose(Jt.position,Jt.quaternion,Jt.scale),Jt.projectionMatrix.fromArray(Xt.projectionMatrix),Jt.projectionMatrixInverse.copy(Jt.projectionMatrix).invert(),Jt.viewport.set(xe.x,xe.y,xe.width,xe.height),Ot===0&&(y.matrix.copy(Jt.matrix),y.matrix.decompose(y.position,y.quaternion,y.scale)),ot===!0&&y.cameras.push(Jt)}const It=s.enabledFeatures;if(It&&It.includes("depth-sensing")){const Ot=d.getDepthInformation(Mt[0]);Ot&&Ot.isValid&&Ot.texture&&_.init(t,Ot,s.renderState)}}for(let Mt=0;Mt<w.length;Mt++){const ot=S[Mt],It=w[Mt];ot!==null&&It!==void 0&&It.update(ot,nt,c||a)}Tt&&Tt(q,nt),nt.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:nt}),g=null}const ue=new Ff;ue.setAnimationLoop(Wt),this.setAnimationLoop=function(q){Tt=q},this.dispose=function(){}}}const Ii=new On,cS=new oe;function hS(n,t){function e(p,u){p.matrixAutoUpdate===!0&&p.updateMatrix(),u.value.copy(p.matrix)}function i(p,u){u.color.getRGB(p.fogColor.value,If(n)),u.isFog?(p.fogNear.value=u.near,p.fogFar.value=u.far):u.isFogExp2&&(p.fogDensity.value=u.density)}function s(p,u,T,w,S){u.isMeshBasicMaterial||u.isMeshLambertMaterial?r(p,u):u.isMeshToonMaterial?(r(p,u),d(p,u)):u.isMeshPhongMaterial?(r(p,u),h(p,u)):u.isMeshStandardMaterial?(r(p,u),f(p,u),u.isMeshPhysicalMaterial&&m(p,u,S)):u.isMeshMatcapMaterial?(r(p,u),g(p,u)):u.isMeshDepthMaterial?r(p,u):u.isMeshDistanceMaterial?(r(p,u),_(p,u)):u.isMeshNormalMaterial?r(p,u):u.isLineBasicMaterial?(a(p,u),u.isLineDashedMaterial&&o(p,u)):u.isPointsMaterial?l(p,u,T,w):u.isSpriteMaterial?c(p,u):u.isShadowMaterial?(p.color.value.copy(u.color),p.opacity.value=u.opacity):u.isShaderMaterial&&(u.uniformsNeedUpdate=!1)}function r(p,u){p.opacity.value=u.opacity,u.color&&p.diffuse.value.copy(u.color),u.emissive&&p.emissive.value.copy(u.emissive).multiplyScalar(u.emissiveIntensity),u.map&&(p.map.value=u.map,e(u.map,p.mapTransform)),u.alphaMap&&(p.alphaMap.value=u.alphaMap,e(u.alphaMap,p.alphaMapTransform)),u.bumpMap&&(p.bumpMap.value=u.bumpMap,e(u.bumpMap,p.bumpMapTransform),p.bumpScale.value=u.bumpScale,u.side===Ye&&(p.bumpScale.value*=-1)),u.normalMap&&(p.normalMap.value=u.normalMap,e(u.normalMap,p.normalMapTransform),p.normalScale.value.copy(u.normalScale),u.side===Ye&&p.normalScale.value.negate()),u.displacementMap&&(p.displacementMap.value=u.displacementMap,e(u.displacementMap,p.displacementMapTransform),p.displacementScale.value=u.displacementScale,p.displacementBias.value=u.displacementBias),u.emissiveMap&&(p.emissiveMap.value=u.emissiveMap,e(u.emissiveMap,p.emissiveMapTransform)),u.specularMap&&(p.specularMap.value=u.specularMap,e(u.specularMap,p.specularMapTransform)),u.alphaTest>0&&(p.alphaTest.value=u.alphaTest);const T=t.get(u),w=T.envMap,S=T.envMapRotation;w&&(p.envMap.value=w,Ii.copy(S),Ii.x*=-1,Ii.y*=-1,Ii.z*=-1,w.isCubeTexture&&w.isRenderTargetTexture===!1&&(Ii.y*=-1,Ii.z*=-1),p.envMapRotation.value.setFromMatrix4(cS.makeRotationFromEuler(Ii)),p.flipEnvMap.value=w.isCubeTexture&&w.isRenderTargetTexture===!1?-1:1,p.reflectivity.value=u.reflectivity,p.ior.value=u.ior,p.refractionRatio.value=u.refractionRatio),u.lightMap&&(p.lightMap.value=u.lightMap,p.lightMapIntensity.value=u.lightMapIntensity,e(u.lightMap,p.lightMapTransform)),u.aoMap&&(p.aoMap.value=u.aoMap,p.aoMapIntensity.value=u.aoMapIntensity,e(u.aoMap,p.aoMapTransform))}function a(p,u){p.diffuse.value.copy(u.color),p.opacity.value=u.opacity,u.map&&(p.map.value=u.map,e(u.map,p.mapTransform))}function o(p,u){p.dashSize.value=u.dashSize,p.totalSize.value=u.dashSize+u.gapSize,p.scale.value=u.scale}function l(p,u,T,w){p.diffuse.value.copy(u.color),p.opacity.value=u.opacity,p.size.value=u.size*T,p.scale.value=w*.5,u.map&&(p.map.value=u.map,e(u.map,p.uvTransform)),u.alphaMap&&(p.alphaMap.value=u.alphaMap,e(u.alphaMap,p.alphaMapTransform)),u.alphaTest>0&&(p.alphaTest.value=u.alphaTest)}function c(p,u){p.diffuse.value.copy(u.color),p.opacity.value=u.opacity,p.rotation.value=u.rotation,u.map&&(p.map.value=u.map,e(u.map,p.mapTransform)),u.alphaMap&&(p.alphaMap.value=u.alphaMap,e(u.alphaMap,p.alphaMapTransform)),u.alphaTest>0&&(p.alphaTest.value=u.alphaTest)}function h(p,u){p.specular.value.copy(u.specular),p.shininess.value=Math.max(u.shininess,1e-4)}function d(p,u){u.gradientMap&&(p.gradientMap.value=u.gradientMap)}function f(p,u){p.metalness.value=u.metalness,u.metalnessMap&&(p.metalnessMap.value=u.metalnessMap,e(u.metalnessMap,p.metalnessMapTransform)),p.roughness.value=u.roughness,u.roughnessMap&&(p.roughnessMap.value=u.roughnessMap,e(u.roughnessMap,p.roughnessMapTransform)),u.envMap&&(p.envMapIntensity.value=u.envMapIntensity)}function m(p,u,T){p.ior.value=u.ior,u.sheen>0&&(p.sheenColor.value.copy(u.sheenColor).multiplyScalar(u.sheen),p.sheenRoughness.value=u.sheenRoughness,u.sheenColorMap&&(p.sheenColorMap.value=u.sheenColorMap,e(u.sheenColorMap,p.sheenColorMapTransform)),u.sheenRoughnessMap&&(p.sheenRoughnessMap.value=u.sheenRoughnessMap,e(u.sheenRoughnessMap,p.sheenRoughnessMapTransform))),u.clearcoat>0&&(p.clearcoat.value=u.clearcoat,p.clearcoatRoughness.value=u.clearcoatRoughness,u.clearcoatMap&&(p.clearcoatMap.value=u.clearcoatMap,e(u.clearcoatMap,p.clearcoatMapTransform)),u.clearcoatRoughnessMap&&(p.clearcoatRoughnessMap.value=u.clearcoatRoughnessMap,e(u.clearcoatRoughnessMap,p.clearcoatRoughnessMapTransform)),u.clearcoatNormalMap&&(p.clearcoatNormalMap.value=u.clearcoatNormalMap,e(u.clearcoatNormalMap,p.clearcoatNormalMapTransform),p.clearcoatNormalScale.value.copy(u.clearcoatNormalScale),u.side===Ye&&p.clearcoatNormalScale.value.negate())),u.dispersion>0&&(p.dispersion.value=u.dispersion),u.iridescence>0&&(p.iridescence.value=u.iridescence,p.iridescenceIOR.value=u.iridescenceIOR,p.iridescenceThicknessMinimum.value=u.iridescenceThicknessRange[0],p.iridescenceThicknessMaximum.value=u.iridescenceThicknessRange[1],u.iridescenceMap&&(p.iridescenceMap.value=u.iridescenceMap,e(u.iridescenceMap,p.iridescenceMapTransform)),u.iridescenceThicknessMap&&(p.iridescenceThicknessMap.value=u.iridescenceThicknessMap,e(u.iridescenceThicknessMap,p.iridescenceThicknessMapTransform))),u.transmission>0&&(p.transmission.value=u.transmission,p.transmissionSamplerMap.value=T.texture,p.transmissionSamplerSize.value.set(T.width,T.height),u.transmissionMap&&(p.transmissionMap.value=u.transmissionMap,e(u.transmissionMap,p.transmissionMapTransform)),p.thickness.value=u.thickness,u.thicknessMap&&(p.thicknessMap.value=u.thicknessMap,e(u.thicknessMap,p.thicknessMapTransform)),p.attenuationDistance.value=u.attenuationDistance,p.attenuationColor.value.copy(u.attenuationColor)),u.anisotropy>0&&(p.anisotropyVector.value.set(u.anisotropy*Math.cos(u.anisotropyRotation),u.anisotropy*Math.sin(u.anisotropyRotation)),u.anisotropyMap&&(p.anisotropyMap.value=u.anisotropyMap,e(u.anisotropyMap,p.anisotropyMapTransform))),p.specularIntensity.value=u.specularIntensity,p.specularColor.value.copy(u.specularColor),u.specularColorMap&&(p.specularColorMap.value=u.specularColorMap,e(u.specularColorMap,p.specularColorMapTransform)),u.specularIntensityMap&&(p.specularIntensityMap.value=u.specularIntensityMap,e(u.specularIntensityMap,p.specularIntensityMapTransform))}function g(p,u){u.matcap&&(p.matcap.value=u.matcap)}function _(p,u){const T=t.get(u).light;p.referencePosition.value.setFromMatrixPosition(T.matrixWorld),p.nearDistance.value=T.shadow.camera.near,p.farDistance.value=T.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function uS(n,t,e,i){let s={},r={},a=[];const o=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function l(T,w){const S=w.program;i.uniformBlockBinding(T,S)}function c(T,w){let S=s[T.id];S===void 0&&(g(T),S=h(T),s[T.id]=S,T.addEventListener("dispose",p));const O=w.program;i.updateUBOMapping(T,O);const A=t.render.frame;r[T.id]!==A&&(f(T),r[T.id]=A)}function h(T){const w=d();T.__bindingPointIndex=w;const S=n.createBuffer(),O=T.__size,A=T.usage;return n.bindBuffer(n.UNIFORM_BUFFER,S),n.bufferData(n.UNIFORM_BUFFER,O,A),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,w,S),S}function d(){for(let T=0;T<o;T++)if(a.indexOf(T)===-1)return a.push(T),T;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(T){const w=s[T.id],S=T.uniforms,O=T.__cache;n.bindBuffer(n.UNIFORM_BUFFER,w);for(let A=0,R=S.length;A<R;A++){const N=Array.isArray(S[A])?S[A]:[S[A]];for(let M=0,y=N.length;M<y;M++){const P=N[M];if(m(P,A,M,O)===!0){const Y=P.__offset,H=Array.isArray(P.value)?P.value:[P.value];let $=0;for(let J=0;J<H.length;J++){const W=H[J],et=_(W);typeof W=="number"||typeof W=="boolean"?(P.__data[0]=W,n.bufferSubData(n.UNIFORM_BUFFER,Y+$,P.__data)):W.isMatrix3?(P.__data[0]=W.elements[0],P.__data[1]=W.elements[1],P.__data[2]=W.elements[2],P.__data[3]=0,P.__data[4]=W.elements[3],P.__data[5]=W.elements[4],P.__data[6]=W.elements[5],P.__data[7]=0,P.__data[8]=W.elements[6],P.__data[9]=W.elements[7],P.__data[10]=W.elements[8],P.__data[11]=0):(W.toArray(P.__data,$),$+=et.storage/Float32Array.BYTES_PER_ELEMENT)}n.bufferSubData(n.UNIFORM_BUFFER,Y,P.__data)}}}n.bindBuffer(n.UNIFORM_BUFFER,null)}function m(T,w,S,O){const A=T.value,R=w+"_"+S;if(O[R]===void 0)return typeof A=="number"||typeof A=="boolean"?O[R]=A:O[R]=A.clone(),!0;{const N=O[R];if(typeof A=="number"||typeof A=="boolean"){if(N!==A)return O[R]=A,!0}else if(N.equals(A)===!1)return N.copy(A),!0}return!1}function g(T){const w=T.uniforms;let S=0;const O=16;for(let R=0,N=w.length;R<N;R++){const M=Array.isArray(w[R])?w[R]:[w[R]];for(let y=0,P=M.length;y<P;y++){const Y=M[y],H=Array.isArray(Y.value)?Y.value:[Y.value];for(let $=0,J=H.length;$<J;$++){const W=H[$],et=_(W),G=S%O,at=G%et.boundary,ft=G+at;S+=at,ft!==0&&O-ft<et.storage&&(S+=O-ft),Y.__data=new Float32Array(et.storage/Float32Array.BYTES_PER_ELEMENT),Y.__offset=S,S+=et.storage}}}const A=S%O;return A>0&&(S+=O-A),T.__size=S,T.__cache={},this}function _(T){const w={boundary:0,storage:0};return typeof T=="number"||typeof T=="boolean"?(w.boundary=4,w.storage=4):T.isVector2?(w.boundary=8,w.storage=8):T.isVector3||T.isColor?(w.boundary=16,w.storage=12):T.isVector4?(w.boundary=16,w.storage=16):T.isMatrix3?(w.boundary=48,w.storage=48):T.isMatrix4?(w.boundary=64,w.storage=64):T.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",T),w}function p(T){const w=T.target;w.removeEventListener("dispose",p);const S=a.indexOf(w.__bindingPointIndex);a.splice(S,1),n.deleteBuffer(s[w.id]),delete s[w.id],delete r[w.id]}function u(){for(const T in s)n.deleteBuffer(s[T]);a=[],s={},r={}}return{bind:l,update:c,dispose:u}}class dS{constructor(t={}){const{canvas:e=t_(),context:i=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reverseDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let m;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");m=i.getContextAttributes().alpha}else m=a;const g=new Uint32Array(4),_=new Int32Array(4);let p=null,u=null;const T=[],w=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=on,this.toneMapping=Si,this.toneMappingExposure=1;const S=this;let O=!1,A=0,R=0,N=null,M=-1,y=null;const P=new Se,Y=new Se;let H=null;const $=new Kt(0);let J=0,W=e.width,et=e.height,G=1,at=null,ft=null;const Tt=new Se(0,0,W,et),Wt=new Se(0,0,W,et);let ue=!1;const q=new vh;let nt=!1,Mt=!1;const ot=new oe,It=new oe,Ot=new F,Xt=new Se,xe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let Jt=!1;function Me(){return N===null?G:1}let U=i;function nn(x,D){return e.getContext(x,D)}try{const x={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${ch}`),e.addEventListener("webglcontextlost",Z,!1),e.addEventListener("webglcontextrestored",ut,!1),e.addEventListener("webglcontextcreationerror",ct,!1),U===null){const D="webgl2";if(U=nn(D,x),U===null)throw nn(D)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(x){throw console.error("THREE.WebGLRenderer: "+x.message),x}let qt,Yt,Ct,pe,At,b,v,z,j,K,X,Et,lt,pt,Qt,Q,mt,Lt,Ut,gt,jt,Ht,de,L;function rt(){qt=new _x(U),qt.init(),Ht=new nS(U,qt),Yt=new ux(U,qt,t,Ht),Ct=new Qy(U,qt),Yt.reverseDepthBuffer&&f&&Ct.buffers.depth.setReversed(!0),pe=new yx(U),At=new zy,b=new eS(U,qt,Ct,At,Yt,Ht,pe),v=new fx(S),z=new gx(S),j=new A_(U),de=new cx(U,j),K=new vx(U,j,pe,de),X=new Mx(U,K,j,pe),Ut=new Sx(U,Yt,b),Q=new dx(At),Et=new Oy(S,v,z,qt,Yt,de,Q),lt=new hS(S,At),pt=new By,Qt=new $y(qt),Lt=new lx(S,v,z,Ct,X,m,l),mt=new Ky(S,X,Yt),L=new uS(U,pe,Yt,Ct),gt=new hx(U,qt,pe),jt=new xx(U,qt,pe),pe.programs=Et.programs,S.capabilities=Yt,S.extensions=qt,S.properties=At,S.renderLists=pt,S.shadowMap=mt,S.state=Ct,S.info=pe}rt();const V=new lS(S,U);this.xr=V,this.getContext=function(){return U},this.getContextAttributes=function(){return U.getContextAttributes()},this.forceContextLoss=function(){const x=qt.get("WEBGL_lose_context");x&&x.loseContext()},this.forceContextRestore=function(){const x=qt.get("WEBGL_lose_context");x&&x.restoreContext()},this.getPixelRatio=function(){return G},this.setPixelRatio=function(x){x!==void 0&&(G=x,this.setSize(W,et,!1))},this.getSize=function(x){return x.set(W,et)},this.setSize=function(x,D,k=!0){if(V.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}W=x,et=D,e.width=Math.floor(x*G),e.height=Math.floor(D*G),k===!0&&(e.style.width=x+"px",e.style.height=D+"px"),this.setViewport(0,0,x,D)},this.getDrawingBufferSize=function(x){return x.set(W*G,et*G).floor()},this.setDrawingBufferSize=function(x,D,k){W=x,et=D,G=k,e.width=Math.floor(x*k),e.height=Math.floor(D*k),this.setViewport(0,0,x,D)},this.getCurrentViewport=function(x){return x.copy(P)},this.getViewport=function(x){return x.copy(Tt)},this.setViewport=function(x,D,k,B){x.isVector4?Tt.set(x.x,x.y,x.z,x.w):Tt.set(x,D,k,B),Ct.viewport(P.copy(Tt).multiplyScalar(G).round())},this.getScissor=function(x){return x.copy(Wt)},this.setScissor=function(x,D,k,B){x.isVector4?Wt.set(x.x,x.y,x.z,x.w):Wt.set(x,D,k,B),Ct.scissor(Y.copy(Wt).multiplyScalar(G).round())},this.getScissorTest=function(){return ue},this.setScissorTest=function(x){Ct.setScissorTest(ue=x)},this.setOpaqueSort=function(x){at=x},this.setTransparentSort=function(x){ft=x},this.getClearColor=function(x){return x.copy(Lt.getClearColor())},this.setClearColor=function(){Lt.setClearColor.apply(Lt,arguments)},this.getClearAlpha=function(){return Lt.getClearAlpha()},this.setClearAlpha=function(){Lt.setClearAlpha.apply(Lt,arguments)},this.clear=function(x=!0,D=!0,k=!0){let B=0;if(x){let I=!1;if(N!==null){const tt=N.texture.format;I=tt===gh||tt===mh||tt===ph}if(I){const tt=N.texture.type,ht=tt===ei||tt===Qi||tt===ta||tt===or||tt===dh||tt===fh,xt=Lt.getClearColor(),yt=Lt.getClearAlpha(),Nt=xt.r,kt=xt.g,St=xt.b;ht?(g[0]=Nt,g[1]=kt,g[2]=St,g[3]=yt,U.clearBufferuiv(U.COLOR,0,g)):(_[0]=Nt,_[1]=kt,_[2]=St,_[3]=yt,U.clearBufferiv(U.COLOR,0,_))}else B|=U.COLOR_BUFFER_BIT}D&&(B|=U.DEPTH_BUFFER_BIT),k&&(B|=U.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),U.clear(B)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",Z,!1),e.removeEventListener("webglcontextrestored",ut,!1),e.removeEventListener("webglcontextcreationerror",ct,!1),pt.dispose(),Qt.dispose(),At.dispose(),v.dispose(),z.dispose(),X.dispose(),de.dispose(),L.dispose(),Et.dispose(),V.dispose(),V.removeEventListener("sessionstart",Th),V.removeEventListener("sessionend",Ah),Ai.stop()};function Z(x){x.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),O=!0}function ut(){console.log("THREE.WebGLRenderer: Context Restored."),O=!1;const x=pe.autoReset,D=mt.enabled,k=mt.autoUpdate,B=mt.needsUpdate,I=mt.type;rt(),pe.autoReset=x,mt.enabled=D,mt.autoUpdate=k,mt.needsUpdate=B,mt.type=I}function ct(x){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",x.statusMessage)}function zt(x){const D=x.target;D.removeEventListener("dispose",zt),ye(D)}function ye(x){Oe(x),At.remove(x)}function Oe(x){const D=At.get(x).programs;D!==void 0&&(D.forEach(function(k){Et.releaseProgram(k)}),x.isShaderMaterial&&Et.releaseShaderCache(x))}this.renderBufferDirect=function(x,D,k,B,I,tt){D===null&&(D=xe);const ht=I.isMesh&&I.matrixWorld.determinant()<0,xt=Jf(x,D,k,B,I);Ct.setMaterial(B,ht);let yt=k.index,Nt=1;if(B.wireframe===!0){if(yt=K.getWireframeAttribute(k),yt===void 0)return;Nt=2}const kt=k.drawRange,St=k.attributes.position;let ee=kt.start*Nt,fe=(kt.start+kt.count)*Nt;tt!==null&&(ee=Math.max(ee,tt.start*Nt),fe=Math.min(fe,(tt.start+tt.count)*Nt)),yt!==null?(ee=Math.max(ee,0),fe=Math.min(fe,yt.count)):St!=null&&(ee=Math.max(ee,0),fe=Math.min(fe,St.count));const me=fe-ee;if(me<0||me===1/0)return;de.setup(I,B,xt,k,yt);let $e,se=gt;if(yt!==null&&($e=j.get(yt),se=jt,se.setIndex($e)),I.isMesh)B.wireframe===!0?(Ct.setLineWidth(B.wireframeLinewidth*Me()),se.setMode(U.LINES)):se.setMode(U.TRIANGLES);else if(I.isLine){let bt=B.linewidth;bt===void 0&&(bt=1),Ct.setLineWidth(bt*Me()),I.isLineSegments?se.setMode(U.LINES):I.isLineLoop?se.setMode(U.LINE_LOOP):se.setMode(U.LINE_STRIP)}else I.isPoints?se.setMode(U.POINTS):I.isSprite&&se.setMode(U.TRIANGLES);if(I.isBatchedMesh)if(I._multiDrawInstances!==null)se.renderMultiDrawInstances(I._multiDrawStarts,I._multiDrawCounts,I._multiDrawCount,I._multiDrawInstances);else if(qt.get("WEBGL_multi_draw"))se.renderMultiDraw(I._multiDrawStarts,I._multiDrawCounts,I._multiDrawCount);else{const bt=I._multiDrawStarts,kn=I._multiDrawCounts,re=I._multiDrawCount,fn=yt?j.get(yt).bytesPerElement:1,rs=At.get(B).currentProgram.getUniforms();for(let Ze=0;Ze<re;Ze++)rs.setValue(U,"_gl_DrawID",Ze),se.render(bt[Ze]/fn,kn[Ze])}else if(I.isInstancedMesh)se.renderInstances(ee,me,I.count);else if(k.isInstancedBufferGeometry){const bt=k._maxInstanceCount!==void 0?k._maxInstanceCount:1/0,kn=Math.min(k.instanceCount,bt);se.renderInstances(ee,me,kn)}else se.render(ee,me)};function ae(x,D,k){x.transparent===!0&&x.side===vn&&x.forceSinglePass===!1?(x.side=Ye,x.needsUpdate=!0,ca(x,D,k),x.side=bi,x.needsUpdate=!0,ca(x,D,k),x.side=vn):ca(x,D,k)}this.compile=function(x,D,k=null){k===null&&(k=x),u=Qt.get(k),u.init(D),w.push(u),k.traverseVisible(function(I){I.isLight&&I.layers.test(D.layers)&&(u.pushLight(I),I.castShadow&&u.pushShadow(I))}),x!==k&&x.traverseVisible(function(I){I.isLight&&I.layers.test(D.layers)&&(u.pushLight(I),I.castShadow&&u.pushShadow(I))}),u.setupLights();const B=new Set;return x.traverse(function(I){if(!(I.isMesh||I.isPoints||I.isLine||I.isSprite))return;const tt=I.material;if(tt)if(Array.isArray(tt))for(let ht=0;ht<tt.length;ht++){const xt=tt[ht];ae(xt,k,I),B.add(xt)}else ae(tt,k,I),B.add(tt)}),w.pop(),u=null,B},this.compileAsync=function(x,D,k=null){const B=this.compile(x,D,k);return new Promise(I=>{function tt(){if(B.forEach(function(ht){At.get(ht).currentProgram.isReady()&&B.delete(ht)}),B.size===0){I(x);return}setTimeout(tt,10)}qt.get("KHR_parallel_shader_compile")!==null?tt():setTimeout(tt,10)})};let dn=null;function zn(x){dn&&dn(x)}function Th(){Ai.stop()}function Ah(){Ai.start()}const Ai=new Ff;Ai.setAnimationLoop(zn),typeof self<"u"&&Ai.setContext(self),this.setAnimationLoop=function(x){dn=x,V.setAnimationLoop(x),x===null?Ai.stop():Ai.start()},V.addEventListener("sessionstart",Th),V.addEventListener("sessionend",Ah),this.render=function(x,D){if(D!==void 0&&D.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(O===!0)return;if(x.matrixWorldAutoUpdate===!0&&x.updateMatrixWorld(),D.parent===null&&D.matrixWorldAutoUpdate===!0&&D.updateMatrixWorld(),V.enabled===!0&&V.isPresenting===!0&&(V.cameraAutoUpdate===!0&&V.updateCamera(D),D=V.getCamera()),x.isScene===!0&&x.onBeforeRender(S,x,D,N),u=Qt.get(x,w.length),u.init(D),w.push(u),It.multiplyMatrices(D.projectionMatrix,D.matrixWorldInverse),q.setFromProjectionMatrix(It),Mt=this.localClippingEnabled,nt=Q.init(this.clippingPlanes,Mt),p=pt.get(x,T.length),p.init(),T.push(p),V.enabled===!0&&V.isPresenting===!0){const tt=S.xr.getDepthSensingMesh();tt!==null&&Fo(tt,D,-1/0,S.sortObjects)}Fo(x,D,0,S.sortObjects),p.finish(),S.sortObjects===!0&&p.sort(at,ft),Jt=V.enabled===!1||V.isPresenting===!1||V.hasDepthSensing()===!1,Jt&&Lt.addToRenderList(p,x),this.info.render.frame++,nt===!0&&Q.beginShadows();const k=u.state.shadowsArray;mt.render(k,x,D),nt===!0&&Q.endShadows(),this.info.autoReset===!0&&this.info.reset();const B=p.opaque,I=p.transmissive;if(u.setupLights(),D.isArrayCamera){const tt=D.cameras;if(I.length>0)for(let ht=0,xt=tt.length;ht<xt;ht++){const yt=tt[ht];Rh(B,I,x,yt)}Jt&&Lt.render(x);for(let ht=0,xt=tt.length;ht<xt;ht++){const yt=tt[ht];Ch(p,x,yt,yt.viewport)}}else I.length>0&&Rh(B,I,x,D),Jt&&Lt.render(x),Ch(p,x,D);N!==null&&(b.updateMultisampleRenderTarget(N),b.updateRenderTargetMipmap(N)),x.isScene===!0&&x.onAfterRender(S,x,D),de.resetDefaultState(),M=-1,y=null,w.pop(),w.length>0?(u=w[w.length-1],nt===!0&&Q.setGlobalState(S.clippingPlanes,u.state.camera)):u=null,T.pop(),T.length>0?p=T[T.length-1]:p=null};function Fo(x,D,k,B){if(x.visible===!1)return;if(x.layers.test(D.layers)){if(x.isGroup)k=x.renderOrder;else if(x.isLOD)x.autoUpdate===!0&&x.update(D);else if(x.isLight)u.pushLight(x),x.castShadow&&u.pushShadow(x);else if(x.isSprite){if(!x.frustumCulled||q.intersectsSprite(x)){B&&Xt.setFromMatrixPosition(x.matrixWorld).applyMatrix4(It);const ht=X.update(x),xt=x.material;xt.visible&&p.push(x,ht,xt,k,Xt.z,null)}}else if((x.isMesh||x.isLine||x.isPoints)&&(!x.frustumCulled||q.intersectsObject(x))){const ht=X.update(x),xt=x.material;if(B&&(x.boundingSphere!==void 0?(x.boundingSphere===null&&x.computeBoundingSphere(),Xt.copy(x.boundingSphere.center)):(ht.boundingSphere===null&&ht.computeBoundingSphere(),Xt.copy(ht.boundingSphere.center)),Xt.applyMatrix4(x.matrixWorld).applyMatrix4(It)),Array.isArray(xt)){const yt=ht.groups;for(let Nt=0,kt=yt.length;Nt<kt;Nt++){const St=yt[Nt],ee=xt[St.materialIndex];ee&&ee.visible&&p.push(x,ht,ee,k,Xt.z,St)}}else xt.visible&&p.push(x,ht,xt,k,Xt.z,null)}}const tt=x.children;for(let ht=0,xt=tt.length;ht<xt;ht++)Fo(tt[ht],D,k,B)}function Ch(x,D,k,B){const I=x.opaque,tt=x.transmissive,ht=x.transparent;u.setupLightsView(k),nt===!0&&Q.setGlobalState(S.clippingPlanes,k),B&&Ct.viewport(P.copy(B)),I.length>0&&la(I,D,k),tt.length>0&&la(tt,D,k),ht.length>0&&la(ht,D,k),Ct.buffers.depth.setTest(!0),Ct.buffers.depth.setMask(!0),Ct.buffers.color.setMask(!0),Ct.setPolygonOffset(!1)}function Rh(x,D,k,B){if((k.isScene===!0?k.overrideMaterial:null)!==null)return;u.state.transmissionRenderTarget[B.id]===void 0&&(u.state.transmissionRenderTarget[B.id]=new ts(1,1,{generateMipmaps:!0,type:qt.has("EXT_color_buffer_half_float")||qt.has("EXT_color_buffer_float")?ra:ei,minFilter:qi,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:te.workingColorSpace}));const tt=u.state.transmissionRenderTarget[B.id],ht=B.viewport||P;tt.setSize(ht.z,ht.w);const xt=S.getRenderTarget();S.setRenderTarget(tt),S.getClearColor($),J=S.getClearAlpha(),J<1&&S.setClearColor(16777215,.5),S.clear(),Jt&&Lt.render(k);const yt=S.toneMapping;S.toneMapping=Si;const Nt=B.viewport;if(B.viewport!==void 0&&(B.viewport=void 0),u.setupLightsView(B),nt===!0&&Q.setGlobalState(S.clippingPlanes,B),la(x,k,B),b.updateMultisampleRenderTarget(tt),b.updateRenderTargetMipmap(tt),qt.has("WEBGL_multisampled_render_to_texture")===!1){let kt=!1;for(let St=0,ee=D.length;St<ee;St++){const fe=D[St],me=fe.object,$e=fe.geometry,se=fe.material,bt=fe.group;if(se.side===vn&&me.layers.test(B.layers)){const kn=se.side;se.side=Ye,se.needsUpdate=!0,Ph(me,k,B,$e,se,bt),se.side=kn,se.needsUpdate=!0,kt=!0}}kt===!0&&(b.updateMultisampleRenderTarget(tt),b.updateRenderTargetMipmap(tt))}S.setRenderTarget(xt),S.setClearColor($,J),Nt!==void 0&&(B.viewport=Nt),S.toneMapping=yt}function la(x,D,k){const B=D.isScene===!0?D.overrideMaterial:null;for(let I=0,tt=x.length;I<tt;I++){const ht=x[I],xt=ht.object,yt=ht.geometry,Nt=B===null?ht.material:B,kt=ht.group;xt.layers.test(k.layers)&&Ph(xt,D,k,yt,Nt,kt)}}function Ph(x,D,k,B,I,tt){x.onBeforeRender(S,D,k,B,I,tt),x.modelViewMatrix.multiplyMatrices(k.matrixWorldInverse,x.matrixWorld),x.normalMatrix.getNormalMatrix(x.modelViewMatrix),I.onBeforeRender(S,D,k,B,x,tt),I.transparent===!0&&I.side===vn&&I.forceSinglePass===!1?(I.side=Ye,I.needsUpdate=!0,S.renderBufferDirect(k,D,B,I,x,tt),I.side=bi,I.needsUpdate=!0,S.renderBufferDirect(k,D,B,I,x,tt),I.side=vn):S.renderBufferDirect(k,D,B,I,x,tt),x.onAfterRender(S,D,k,B,I,tt)}function ca(x,D,k){D.isScene!==!0&&(D=xe);const B=At.get(x),I=u.state.lights,tt=u.state.shadowsArray,ht=I.state.version,xt=Et.getParameters(x,I.state,tt,D,k),yt=Et.getProgramCacheKey(xt);let Nt=B.programs;B.environment=x.isMeshStandardMaterial?D.environment:null,B.fog=D.fog,B.envMap=(x.isMeshStandardMaterial?z:v).get(x.envMap||B.environment),B.envMapRotation=B.environment!==null&&x.envMap===null?D.environmentRotation:x.envMapRotation,Nt===void 0&&(x.addEventListener("dispose",zt),Nt=new Map,B.programs=Nt);let kt=Nt.get(yt);if(kt!==void 0){if(B.currentProgram===kt&&B.lightsStateVersion===ht)return Dh(x,xt),kt}else xt.uniforms=Et.getUniforms(x),x.onBeforeCompile(xt,S),kt=Et.acquireProgram(xt,yt),Nt.set(yt,kt),B.uniforms=xt.uniforms;const St=B.uniforms;return(!x.isShaderMaterial&&!x.isRawShaderMaterial||x.clipping===!0)&&(St.clippingPlanes=Q.uniform),Dh(x,xt),B.needsLights=tp(x),B.lightsStateVersion=ht,B.needsLights&&(St.ambientLightColor.value=I.state.ambient,St.lightProbe.value=I.state.probe,St.directionalLights.value=I.state.directional,St.directionalLightShadows.value=I.state.directionalShadow,St.spotLights.value=I.state.spot,St.spotLightShadows.value=I.state.spotShadow,St.rectAreaLights.value=I.state.rectArea,St.ltc_1.value=I.state.rectAreaLTC1,St.ltc_2.value=I.state.rectAreaLTC2,St.pointLights.value=I.state.point,St.pointLightShadows.value=I.state.pointShadow,St.hemisphereLights.value=I.state.hemi,St.directionalShadowMap.value=I.state.directionalShadowMap,St.directionalShadowMatrix.value=I.state.directionalShadowMatrix,St.spotShadowMap.value=I.state.spotShadowMap,St.spotLightMatrix.value=I.state.spotLightMatrix,St.spotLightMap.value=I.state.spotLightMap,St.pointShadowMap.value=I.state.pointShadowMap,St.pointShadowMatrix.value=I.state.pointShadowMatrix),B.currentProgram=kt,B.uniformsList=null,kt}function Lh(x){if(x.uniformsList===null){const D=x.currentProgram.getUniforms();x.uniformsList=no.seqWithValue(D.seq,x.uniforms)}return x.uniformsList}function Dh(x,D){const k=At.get(x);k.outputColorSpace=D.outputColorSpace,k.batching=D.batching,k.batchingColor=D.batchingColor,k.instancing=D.instancing,k.instancingColor=D.instancingColor,k.instancingMorph=D.instancingMorph,k.skinning=D.skinning,k.morphTargets=D.morphTargets,k.morphNormals=D.morphNormals,k.morphColors=D.morphColors,k.morphTargetsCount=D.morphTargetsCount,k.numClippingPlanes=D.numClippingPlanes,k.numIntersection=D.numClipIntersection,k.vertexAlphas=D.vertexAlphas,k.vertexTangents=D.vertexTangents,k.toneMapping=D.toneMapping}function Jf(x,D,k,B,I){D.isScene!==!0&&(D=xe),b.resetTextureUnits();const tt=D.fog,ht=B.isMeshStandardMaterial?D.environment:null,xt=N===null?S.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:hr,yt=(B.isMeshStandardMaterial?z:v).get(B.envMap||ht),Nt=B.vertexColors===!0&&!!k.attributes.color&&k.attributes.color.itemSize===4,kt=!!k.attributes.tangent&&(!!B.normalMap||B.anisotropy>0),St=!!k.morphAttributes.position,ee=!!k.morphAttributes.normal,fe=!!k.morphAttributes.color;let me=Si;B.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(me=S.toneMapping);const $e=k.morphAttributes.position||k.morphAttributes.normal||k.morphAttributes.color,se=$e!==void 0?$e.length:0,bt=At.get(B),kn=u.state.lights;if(nt===!0&&(Mt===!0||x!==y)){const sn=x===y&&B.id===M;Q.setState(B,x,sn)}let re=!1;B.version===bt.__version?(bt.needsLights&&bt.lightsStateVersion!==kn.state.version||bt.outputColorSpace!==xt||I.isBatchedMesh&&bt.batching===!1||!I.isBatchedMesh&&bt.batching===!0||I.isBatchedMesh&&bt.batchingColor===!0&&I.colorTexture===null||I.isBatchedMesh&&bt.batchingColor===!1&&I.colorTexture!==null||I.isInstancedMesh&&bt.instancing===!1||!I.isInstancedMesh&&bt.instancing===!0||I.isSkinnedMesh&&bt.skinning===!1||!I.isSkinnedMesh&&bt.skinning===!0||I.isInstancedMesh&&bt.instancingColor===!0&&I.instanceColor===null||I.isInstancedMesh&&bt.instancingColor===!1&&I.instanceColor!==null||I.isInstancedMesh&&bt.instancingMorph===!0&&I.morphTexture===null||I.isInstancedMesh&&bt.instancingMorph===!1&&I.morphTexture!==null||bt.envMap!==yt||B.fog===!0&&bt.fog!==tt||bt.numClippingPlanes!==void 0&&(bt.numClippingPlanes!==Q.numPlanes||bt.numIntersection!==Q.numIntersection)||bt.vertexAlphas!==Nt||bt.vertexTangents!==kt||bt.morphTargets!==St||bt.morphNormals!==ee||bt.morphColors!==fe||bt.toneMapping!==me||bt.morphTargetsCount!==se)&&(re=!0):(re=!0,bt.__version=B.version);let fn=bt.currentProgram;re===!0&&(fn=ca(B,D,I));let rs=!1,Ze=!1,fr=!1;const ge=fn.getUniforms(),En=bt.uniforms;if(Ct.useProgram(fn.program)&&(rs=!0,Ze=!0,fr=!0),B.id!==M&&(M=B.id,Ze=!0),rs||y!==x){Ct.buffers.depth.getReversed()?(ot.copy(x.projectionMatrix),n_(ot),i_(ot),ge.setValue(U,"projectionMatrix",ot)):ge.setValue(U,"projectionMatrix",x.projectionMatrix),ge.setValue(U,"viewMatrix",x.matrixWorldInverse);const ii=ge.map.cameraPosition;ii!==void 0&&ii.setValue(U,Ot.setFromMatrixPosition(x.matrixWorld)),Yt.logarithmicDepthBuffer&&ge.setValue(U,"logDepthBufFC",2/(Math.log(x.far+1)/Math.LN2)),(B.isMeshPhongMaterial||B.isMeshToonMaterial||B.isMeshLambertMaterial||B.isMeshBasicMaterial||B.isMeshStandardMaterial||B.isShaderMaterial)&&ge.setValue(U,"isOrthographic",x.isOrthographicCamera===!0),y!==x&&(y=x,Ze=!0,fr=!0)}if(I.isSkinnedMesh){ge.setOptional(U,I,"bindMatrix"),ge.setOptional(U,I,"bindMatrixInverse");const sn=I.skeleton;sn&&(sn.boneTexture===null&&sn.computeBoneTexture(),ge.setValue(U,"boneTexture",sn.boneTexture,b))}I.isBatchedMesh&&(ge.setOptional(U,I,"batchingTexture"),ge.setValue(U,"batchingTexture",I._matricesTexture,b),ge.setOptional(U,I,"batchingIdTexture"),ge.setValue(U,"batchingIdTexture",I._indirectTexture,b),ge.setOptional(U,I,"batchingColorTexture"),I._colorsTexture!==null&&ge.setValue(U,"batchingColorTexture",I._colorsTexture,b));const pr=k.morphAttributes;if((pr.position!==void 0||pr.normal!==void 0||pr.color!==void 0)&&Ut.update(I,k,fn),(Ze||bt.receiveShadow!==I.receiveShadow)&&(bt.receiveShadow=I.receiveShadow,ge.setValue(U,"receiveShadow",I.receiveShadow)),B.isMeshGouraudMaterial&&B.envMap!==null&&(En.envMap.value=yt,En.flipEnvMap.value=yt.isCubeTexture&&yt.isRenderTargetTexture===!1?-1:1),B.isMeshStandardMaterial&&B.envMap===null&&D.environment!==null&&(En.envMapIntensity.value=D.environmentIntensity),Ze&&(ge.setValue(U,"toneMappingExposure",S.toneMappingExposure),bt.needsLights&&Qf(En,fr),tt&&B.fog===!0&&lt.refreshFogUniforms(En,tt),lt.refreshMaterialUniforms(En,B,G,et,u.state.transmissionRenderTarget[x.id]),no.upload(U,Lh(bt),En,b)),B.isShaderMaterial&&B.uniformsNeedUpdate===!0&&(no.upload(U,Lh(bt),En,b),B.uniformsNeedUpdate=!1),B.isSpriteMaterial&&ge.setValue(U,"center",I.center),ge.setValue(U,"modelViewMatrix",I.modelViewMatrix),ge.setValue(U,"normalMatrix",I.normalMatrix),ge.setValue(U,"modelMatrix",I.matrixWorld),B.isShaderMaterial||B.isRawShaderMaterial){const sn=B.uniformsGroups;for(let ii=0,si=sn.length;ii<si;ii++){const Ih=sn[ii];L.update(Ih,fn),L.bind(Ih,fn)}}return fn}function Qf(x,D){x.ambientLightColor.needsUpdate=D,x.lightProbe.needsUpdate=D,x.directionalLights.needsUpdate=D,x.directionalLightShadows.needsUpdate=D,x.pointLights.needsUpdate=D,x.pointLightShadows.needsUpdate=D,x.spotLights.needsUpdate=D,x.spotLightShadows.needsUpdate=D,x.rectAreaLights.needsUpdate=D,x.hemisphereLights.needsUpdate=D}function tp(x){return x.isMeshLambertMaterial||x.isMeshToonMaterial||x.isMeshPhongMaterial||x.isMeshStandardMaterial||x.isShadowMaterial||x.isShaderMaterial&&x.lights===!0}this.getActiveCubeFace=function(){return A},this.getActiveMipmapLevel=function(){return R},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(x,D,k){At.get(x.texture).__webglTexture=D,At.get(x.depthTexture).__webglTexture=k;const B=At.get(x);B.__hasExternalTextures=!0,B.__autoAllocateDepthBuffer=k===void 0,B.__autoAllocateDepthBuffer||qt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),B.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(x,D){const k=At.get(x);k.__webglFramebuffer=D,k.__useDefaultFramebuffer=D===void 0},this.setRenderTarget=function(x,D=0,k=0){N=x,A=D,R=k;let B=!0,I=null,tt=!1,ht=!1;if(x){const yt=At.get(x);if(yt.__useDefaultFramebuffer!==void 0)Ct.bindFramebuffer(U.FRAMEBUFFER,null),B=!1;else if(yt.__webglFramebuffer===void 0)b.setupRenderTarget(x);else if(yt.__hasExternalTextures)b.rebindTextures(x,At.get(x.texture).__webglTexture,At.get(x.depthTexture).__webglTexture);else if(x.depthBuffer){const St=x.depthTexture;if(yt.__boundDepthTexture!==St){if(St!==null&&At.has(St)&&(x.width!==St.image.width||x.height!==St.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");b.setupDepthRenderbuffer(x)}}const Nt=x.texture;(Nt.isData3DTexture||Nt.isDataArrayTexture||Nt.isCompressedArrayTexture)&&(ht=!0);const kt=At.get(x).__webglFramebuffer;x.isWebGLCubeRenderTarget?(Array.isArray(kt[D])?I=kt[D][k]:I=kt[D],tt=!0):x.samples>0&&b.useMultisampledRTT(x)===!1?I=At.get(x).__webglMultisampledFramebuffer:Array.isArray(kt)?I=kt[k]:I=kt,P.copy(x.viewport),Y.copy(x.scissor),H=x.scissorTest}else P.copy(Tt).multiplyScalar(G).floor(),Y.copy(Wt).multiplyScalar(G).floor(),H=ue;if(Ct.bindFramebuffer(U.FRAMEBUFFER,I)&&B&&Ct.drawBuffers(x,I),Ct.viewport(P),Ct.scissor(Y),Ct.setScissorTest(H),tt){const yt=At.get(x.texture);U.framebufferTexture2D(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_CUBE_MAP_POSITIVE_X+D,yt.__webglTexture,k)}else if(ht){const yt=At.get(x.texture),Nt=D||0;U.framebufferTextureLayer(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,yt.__webglTexture,k||0,Nt)}M=-1},this.readRenderTargetPixels=function(x,D,k,B,I,tt,ht){if(!(x&&x.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let xt=At.get(x).__webglFramebuffer;if(x.isWebGLCubeRenderTarget&&ht!==void 0&&(xt=xt[ht]),xt){Ct.bindFramebuffer(U.FRAMEBUFFER,xt);try{const yt=x.texture,Nt=yt.format,kt=yt.type;if(!Yt.textureFormatReadable(Nt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Yt.textureTypeReadable(kt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}D>=0&&D<=x.width-B&&k>=0&&k<=x.height-I&&U.readPixels(D,k,B,I,Ht.convert(Nt),Ht.convert(kt),tt)}finally{const yt=N!==null?At.get(N).__webglFramebuffer:null;Ct.bindFramebuffer(U.FRAMEBUFFER,yt)}}},this.readRenderTargetPixelsAsync=async function(x,D,k,B,I,tt,ht){if(!(x&&x.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let xt=At.get(x).__webglFramebuffer;if(x.isWebGLCubeRenderTarget&&ht!==void 0&&(xt=xt[ht]),xt){const yt=x.texture,Nt=yt.format,kt=yt.type;if(!Yt.textureFormatReadable(Nt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Yt.textureTypeReadable(kt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(D>=0&&D<=x.width-B&&k>=0&&k<=x.height-I){Ct.bindFramebuffer(U.FRAMEBUFFER,xt);const St=U.createBuffer();U.bindBuffer(U.PIXEL_PACK_BUFFER,St),U.bufferData(U.PIXEL_PACK_BUFFER,tt.byteLength,U.STREAM_READ),U.readPixels(D,k,B,I,Ht.convert(Nt),Ht.convert(kt),0);const ee=N!==null?At.get(N).__webglFramebuffer:null;Ct.bindFramebuffer(U.FRAMEBUFFER,ee);const fe=U.fenceSync(U.SYNC_GPU_COMMANDS_COMPLETE,0);return U.flush(),await e_(U,fe,4),U.bindBuffer(U.PIXEL_PACK_BUFFER,St),U.getBufferSubData(U.PIXEL_PACK_BUFFER,0,tt),U.deleteBuffer(St),U.deleteSync(fe),tt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(x,D=null,k=0){x.isTexture!==!0&&(Rr("WebGLRenderer: copyFramebufferToTexture function signature has changed."),D=arguments[0]||null,x=arguments[1]);const B=Math.pow(2,-k),I=Math.floor(x.image.width*B),tt=Math.floor(x.image.height*B),ht=D!==null?D.x:0,xt=D!==null?D.y:0;b.setTexture2D(x,0),U.copyTexSubImage2D(U.TEXTURE_2D,k,0,0,ht,xt,I,tt),Ct.unbindTexture()},this.copyTextureToTexture=function(x,D,k=null,B=null,I=0){x.isTexture!==!0&&(Rr("WebGLRenderer: copyTextureToTexture function signature has changed."),B=arguments[0]||null,x=arguments[1],D=arguments[2],I=arguments[3]||0,k=null);let tt,ht,xt,yt,Nt,kt,St,ee,fe;const me=x.isCompressedTexture?x.mipmaps[I]:x.image;k!==null?(tt=k.max.x-k.min.x,ht=k.max.y-k.min.y,xt=k.isBox3?k.max.z-k.min.z:1,yt=k.min.x,Nt=k.min.y,kt=k.isBox3?k.min.z:0):(tt=me.width,ht=me.height,xt=me.depth||1,yt=0,Nt=0,kt=0),B!==null?(St=B.x,ee=B.y,fe=B.z):(St=0,ee=0,fe=0);const $e=Ht.convert(D.format),se=Ht.convert(D.type);let bt;D.isData3DTexture?(b.setTexture3D(D,0),bt=U.TEXTURE_3D):D.isDataArrayTexture||D.isCompressedArrayTexture?(b.setTexture2DArray(D,0),bt=U.TEXTURE_2D_ARRAY):(b.setTexture2D(D,0),bt=U.TEXTURE_2D),U.pixelStorei(U.UNPACK_FLIP_Y_WEBGL,D.flipY),U.pixelStorei(U.UNPACK_PREMULTIPLY_ALPHA_WEBGL,D.premultiplyAlpha),U.pixelStorei(U.UNPACK_ALIGNMENT,D.unpackAlignment);const kn=U.getParameter(U.UNPACK_ROW_LENGTH),re=U.getParameter(U.UNPACK_IMAGE_HEIGHT),fn=U.getParameter(U.UNPACK_SKIP_PIXELS),rs=U.getParameter(U.UNPACK_SKIP_ROWS),Ze=U.getParameter(U.UNPACK_SKIP_IMAGES);U.pixelStorei(U.UNPACK_ROW_LENGTH,me.width),U.pixelStorei(U.UNPACK_IMAGE_HEIGHT,me.height),U.pixelStorei(U.UNPACK_SKIP_PIXELS,yt),U.pixelStorei(U.UNPACK_SKIP_ROWS,Nt),U.pixelStorei(U.UNPACK_SKIP_IMAGES,kt);const fr=x.isDataArrayTexture||x.isData3DTexture,ge=D.isDataArrayTexture||D.isData3DTexture;if(x.isRenderTargetTexture||x.isDepthTexture){const En=At.get(x),pr=At.get(D),sn=At.get(En.__renderTarget),ii=At.get(pr.__renderTarget);Ct.bindFramebuffer(U.READ_FRAMEBUFFER,sn.__webglFramebuffer),Ct.bindFramebuffer(U.DRAW_FRAMEBUFFER,ii.__webglFramebuffer);for(let si=0;si<xt;si++)fr&&U.framebufferTextureLayer(U.READ_FRAMEBUFFER,U.COLOR_ATTACHMENT0,At.get(x).__webglTexture,I,kt+si),x.isDepthTexture?(ge&&U.framebufferTextureLayer(U.DRAW_FRAMEBUFFER,U.COLOR_ATTACHMENT0,At.get(D).__webglTexture,I,fe+si),U.blitFramebuffer(yt,Nt,tt,ht,St,ee,tt,ht,U.DEPTH_BUFFER_BIT,U.NEAREST)):ge?U.copyTexSubImage3D(bt,I,St,ee,fe+si,yt,Nt,tt,ht):U.copyTexSubImage2D(bt,I,St,ee,fe+si,yt,Nt,tt,ht);Ct.bindFramebuffer(U.READ_FRAMEBUFFER,null),Ct.bindFramebuffer(U.DRAW_FRAMEBUFFER,null)}else ge?x.isDataTexture||x.isData3DTexture?U.texSubImage3D(bt,I,St,ee,fe,tt,ht,xt,$e,se,me.data):D.isCompressedArrayTexture?U.compressedTexSubImage3D(bt,I,St,ee,fe,tt,ht,xt,$e,me.data):U.texSubImage3D(bt,I,St,ee,fe,tt,ht,xt,$e,se,me):x.isDataTexture?U.texSubImage2D(U.TEXTURE_2D,I,St,ee,tt,ht,$e,se,me.data):x.isCompressedTexture?U.compressedTexSubImage2D(U.TEXTURE_2D,I,St,ee,me.width,me.height,$e,me.data):U.texSubImage2D(U.TEXTURE_2D,I,St,ee,tt,ht,$e,se,me);U.pixelStorei(U.UNPACK_ROW_LENGTH,kn),U.pixelStorei(U.UNPACK_IMAGE_HEIGHT,re),U.pixelStorei(U.UNPACK_SKIP_PIXELS,fn),U.pixelStorei(U.UNPACK_SKIP_ROWS,rs),U.pixelStorei(U.UNPACK_SKIP_IMAGES,Ze),I===0&&D.generateMipmaps&&U.generateMipmap(bt),Ct.unbindTexture()},this.copyTextureToTexture3D=function(x,D,k=null,B=null,I=0){return x.isTexture!==!0&&(Rr("WebGLRenderer: copyTextureToTexture3D function signature has changed."),k=arguments[0]||null,B=arguments[1]||null,x=arguments[2],D=arguments[3],I=arguments[4]||0),Rr('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(x,D,k,B,I)},this.initRenderTarget=function(x){At.get(x).__webglFramebuffer===void 0&&b.setupRenderTarget(x)},this.initTexture=function(x){x.isCubeTexture?b.setTextureCube(x,0):x.isData3DTexture?b.setTexture3D(x,0):x.isDataArrayTexture||x.isCompressedArrayTexture?b.setTexture2DArray(x,0):b.setTexture2D(x,0),Ct.unbindTexture()},this.resetState=function(){A=0,R=0,N=null,Ct.reset(),de.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Kn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const e=this.getContext();e.drawingBufferColorspace=te._getDrawingBufferColorSpace(t),e.unpackColorSpace=te._getUnpackColorSpace()}}class fS extends Ne{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new On,this.environmentIntensity=1,this.environmentRotation=new On,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}}class pS{constructor(t,e){this.isInterleavedBuffer=!0,this.array=t,this.stride=e,this.count=t!==void 0?t.length/e:0,this.usage=Cc,this.updateRanges=[],this.version=0,this.uuid=Mi()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,e,i){t*=this.stride,i*=e.stride;for(let s=0,r=this.stride;s<r;s++)this.array[t+s]=e.array[i+s];return this}set(t,e=0){return this.array.set(t,e),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Mi()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const e=new this.array.constructor(t.arrayBuffers[this.array.buffer._uuid]),i=new this.constructor(e,this.stride);return i.setUsage(this.usage),i}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){return t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Mi()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const Ve=new F;class xo{constructor(t,e,i,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=e,this.offset=i,this.normalized=s}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let e=0,i=this.data.count;e<i;e++)Ve.fromBufferAttribute(this,e),Ve.applyMatrix4(t),this.setXYZ(e,Ve.x,Ve.y,Ve.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)Ve.fromBufferAttribute(this,e),Ve.applyNormalMatrix(t),this.setXYZ(e,Ve.x,Ve.y,Ve.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)Ve.fromBufferAttribute(this,e),Ve.transformDirection(t),this.setXYZ(e,Ve.x,Ve.y,Ve.z);return this}getComponent(t,e){let i=this.array[t*this.data.stride+this.offset+e];return this.normalized&&(i=Dn(i,this.array)),i}setComponent(t,e,i){return this.normalized&&(i=ce(i,this.array)),this.data.array[t*this.data.stride+this.offset+e]=i,this}setX(t,e){return this.normalized&&(e=ce(e,this.array)),this.data.array[t*this.data.stride+this.offset]=e,this}setY(t,e){return this.normalized&&(e=ce(e,this.array)),this.data.array[t*this.data.stride+this.offset+1]=e,this}setZ(t,e){return this.normalized&&(e=ce(e,this.array)),this.data.array[t*this.data.stride+this.offset+2]=e,this}setW(t,e){return this.normalized&&(e=ce(e,this.array)),this.data.array[t*this.data.stride+this.offset+3]=e,this}getX(t){let e=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(e=Dn(e,this.array)),e}getY(t){let e=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(e=Dn(e,this.array)),e}getZ(t){let e=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(e=Dn(e,this.array)),e}getW(t){let e=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(e=Dn(e,this.array)),e}setXY(t,e,i){return t=t*this.data.stride+this.offset,this.normalized&&(e=ce(e,this.array),i=ce(i,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=i,this}setXYZ(t,e,i,s){return t=t*this.data.stride+this.offset,this.normalized&&(e=ce(e,this.array),i=ce(i,this.array),s=ce(s,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=i,this.data.array[t+2]=s,this}setXYZW(t,e,i,s,r){return t=t*this.data.stride+this.offset,this.normalized&&(e=ce(e,this.array),i=ce(i,this.array),s=ce(s,this.array),r=ce(r,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=i,this.data.array[t+2]=s,this.data.array[t+3]=r,this}clone(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const e=[];for(let i=0;i<this.count;i++){const s=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return new je(new this.array.constructor(e),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new xo(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const e=[];for(let i=0;i<this.count;i++){const s=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}class Gf extends ss{static get type(){return"SpriteMaterial"}constructor(t){super(),this.isSpriteMaterial=!0,this.color=new Kt(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.rotation=t.rotation,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}let bs;const xr=new F,ws=new F,Ts=new F,As=new Pt,yr=new Pt,Wf=new oe,Da=new F,Sr=new F,Ia=new F,$u=new Pt,pl=new Pt,qu=new Pt;class mS extends Ne{constructor(t=new Gf){if(super(),this.isSprite=!0,this.type="Sprite",bs===void 0){bs=new un;const e=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),i=new pS(e,5);bs.setIndex([0,1,2,0,2,3]),bs.setAttribute("position",new xo(i,3,0,!1)),bs.setAttribute("uv",new xo(i,2,3,!1))}this.geometry=bs,this.material=t,this.center=new Pt(.5,.5)}raycast(t,e){t.camera===null&&console.error('THREE.Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),ws.setFromMatrixScale(this.matrixWorld),Wf.copy(t.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(t.camera.matrixWorldInverse,this.matrixWorld),Ts.setFromMatrixPosition(this.modelViewMatrix),t.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&ws.multiplyScalar(-Ts.z);const i=this.material.rotation;let s,r;i!==0&&(r=Math.cos(i),s=Math.sin(i));const a=this.center;Ua(Da.set(-.5,-.5,0),Ts,a,ws,s,r),Ua(Sr.set(.5,-.5,0),Ts,a,ws,s,r),Ua(Ia.set(.5,.5,0),Ts,a,ws,s,r),$u.set(0,0),pl.set(1,0),qu.set(1,1);let o=t.ray.intersectTriangle(Da,Sr,Ia,!1,xr);if(o===null&&(Ua(Sr.set(-.5,.5,0),Ts,a,ws,s,r),pl.set(0,1),o=t.ray.intersectTriangle(Da,Ia,Sr,!1,xr),o===null))return;const l=t.ray.origin.distanceTo(xr);l<t.near||l>t.far||e.push({distance:l,point:xr.clone(),uv:cn.getInterpolation(xr,Da,Sr,Ia,$u,pl,qu,new Pt),face:null,object:this})}copy(t,e){return super.copy(t,e),t.center!==void 0&&this.center.copy(t.center),this.material=t.material,this}}function Ua(n,t,e,i,s,r){As.subVectors(n,e).addScalar(.5).multiply(i),s!==void 0?(yr.x=r*As.x-s*As.y,yr.y=s*As.x+r*As.y):yr.copy(As),n.copy(t),n.x+=yr.x,n.y+=yr.y,n.applyMatrix4(Wf)}class Xf extends ss{static get type(){return"LineBasicMaterial"}constructor(t){super(),this.isLineBasicMaterial=!0,this.color=new Kt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}}const yo=new F,So=new F,Yu=new oe,Mr=new _h,Na=new Do,ml=new F,ju=new F;class gS extends Ne{constructor(t=new un,e=new Xf){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){const t=this.geometry;if(t.index===null){const e=t.attributes.position,i=[0];for(let s=1,r=e.count;s<r;s++)yo.fromBufferAttribute(e,s-1),So.fromBufferAttribute(e,s),i[s]=i[s-1],i[s]+=yo.distanceTo(So);t.setAttribute("lineDistance",new Ei(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,e){const i=this.geometry,s=this.matrixWorld,r=t.params.Line.threshold,a=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),Na.copy(i.boundingSphere),Na.applyMatrix4(s),Na.radius+=r,t.ray.intersectsSphere(Na)===!1)return;Yu.copy(s).invert(),Mr.copy(t.ray).applyMatrix4(Yu);const o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=this.isLineSegments?2:1,h=i.index,f=i.attributes.position;if(h!==null){const m=Math.max(0,a.start),g=Math.min(h.count,a.start+a.count);for(let _=m,p=g-1;_<p;_+=c){const u=h.getX(_),T=h.getX(_+1),w=Fa(this,t,Mr,l,u,T);w&&e.push(w)}if(this.isLineLoop){const _=h.getX(g-1),p=h.getX(m),u=Fa(this,t,Mr,l,_,p);u&&e.push(u)}}else{const m=Math.max(0,a.start),g=Math.min(f.count,a.start+a.count);for(let _=m,p=g-1;_<p;_+=c){const u=Fa(this,t,Mr,l,_,_+1);u&&e.push(u)}if(this.isLineLoop){const _=Fa(this,t,Mr,l,g-1,m);_&&e.push(_)}}}updateMorphTargets(){const e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){const s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){const o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}}function Fa(n,t,e,i,s,r){const a=n.geometry.attributes.position;if(yo.fromBufferAttribute(a,s),So.fromBufferAttribute(a,r),e.distanceSqToSegment(yo,So,ml,ju)>i)return;ml.applyMatrix4(n.matrixWorld);const l=t.ray.origin.distanceTo(ml);if(!(l<t.near||l>t.far))return{distance:l,point:ju.clone().applyMatrix4(n.matrixWorld),index:s,face:null,faceIndex:null,barycoord:null,object:n}}class _S extends Xe{constructor(t,e,i,s,r,a,o,l,c){super(t,e,i,s,r,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class Zu extends ss{static get type(){return"MeshPhongMaterial"}constructor(t){super(),this.isMeshPhongMaterial=!0,this.color=new Kt(16777215),this.specular=new Kt(1118481),this.shininess=30,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Kt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Ef,this.normalScale=new Pt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new On,this.combine=hh,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.specular.copy(t.specular),this.shininess=t.shininess,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}}class $f extends Ne{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Kt(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){const e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}}const gl=new oe,Ku=new F,Ju=new F;class vS{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Pt(512,512),this.map=null,this.mapPass=null,this.matrix=new oe,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new vh,this._frameExtents=new Pt(1,1),this._viewportCount=1,this._viewports=[new Se(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){const e=this.camera,i=this.matrix;Ku.setFromMatrixPosition(t.matrixWorld),e.position.copy(Ku),Ju.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Ju),e.updateMatrixWorld(),gl.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(gl),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(gl)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}}class xS extends vS{constructor(){super(new Of(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Qu extends $f{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ne.DEFAULT_UP),this.updateMatrix(),this.target=new Ne,this.shadow=new xS}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}}class yS extends $f{constructor(t,e){super(t,e),this.isAmbientLight=!0,this.type="AmbientLight"}}class td{constructor(t=1,e=0,i=0){return this.radius=t,this.phi=e,this.theta=i,this}set(t,e,i){return this.radius=t,this.phi=e,this.theta=i,this}copy(t){return this.radius=t.radius,this.phi=t.phi,this.theta=t.theta,this}makeSafe(){return this.phi=Math.max(1e-6,Math.min(Math.PI-1e-6,this.phi)),this}setFromVector3(t){return this.setFromCartesianCoords(t.x,t.y,t.z)}setFromCartesianCoords(t,e,i){return this.radius=Math.sqrt(t*t+e*e+i*i),this.radius===0?(this.theta=0,this.phi=0):(this.theta=Math.atan2(t,i),this.phi=Math.acos(We(e/this.radius,-1,1))),this}clone(){return new this.constructor().copy(this)}}class SS extends is{constructor(t,e=null){super(),this.object=t,this.domElement=e,this.enabled=!0,this.state=-1,this.keys={},this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null},this.touches={ONE:null,TWO:null}}connect(){}disconnect(){}dispose(){}update(){}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:ch}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=ch);const ed={type:"change"},yh={type:"start"},qf={type:"end"},Oa=new _h,nd=new pi,MS=Math.cos(70*Qg.DEG2RAD),Ae=new F,qe=2*Math.PI,he={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},_l=1e-6;class ES extends SS{constructor(t,e=null){super(t,e),this.state=he.NONE,this.enabled=!0,this.target=new F,this.cursor=new F,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:$s.ROTATE,MIDDLE:$s.DOLLY,RIGHT:$s.PAN},this.touches={ONE:Fs.ROTATE,TWO:Fs.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._domElementKeyEvents=null,this._lastPosition=new F,this._lastQuaternion=new es,this._lastTargetPosition=new F,this._quat=new es().setFromUnitVectors(t.up,new F(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new td,this._sphericalDelta=new td,this._scale=1,this._panOffset=new F,this._rotateStart=new Pt,this._rotateEnd=new Pt,this._rotateDelta=new Pt,this._panStart=new Pt,this._panEnd=new Pt,this._panDelta=new Pt,this._dollyStart=new Pt,this._dollyEnd=new Pt,this._dollyDelta=new Pt,this._dollyDirection=new F,this._mouse=new Pt,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=wS.bind(this),this._onPointerDown=bS.bind(this),this._onPointerUp=TS.bind(this),this._onContextMenu=IS.bind(this),this._onMouseWheel=RS.bind(this),this._onKeyDown=PS.bind(this),this._onTouchStart=LS.bind(this),this._onTouchMove=DS.bind(this),this._onMouseDown=AS.bind(this),this._onMouseMove=CS.bind(this),this._interceptControlDown=US.bind(this),this._interceptControlUp=NS.bind(this),this.domElement!==null&&this.connect(),this.update()}connect(){this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(t){t.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=t}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(ed),this.update(),this.state=he.NONE}update(t=null){const e=this.object.position;Ae.copy(e).sub(this.target),Ae.applyQuaternion(this._quat),this._spherical.setFromVector3(Ae),this.autoRotate&&this.state===he.NONE&&this._rotateLeft(this._getAutoRotationAngle(t)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let i=this.minAzimuthAngle,s=this.maxAzimuthAngle;isFinite(i)&&isFinite(s)&&(i<-Math.PI?i+=qe:i>Math.PI&&(i-=qe),s<-Math.PI?s+=qe:s>Math.PI&&(s-=qe),i<=s?this._spherical.theta=Math.max(i,Math.min(s,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(i+s)/2?Math.max(i,this._spherical.theta):Math.min(s,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let r=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{const a=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),r=a!=this._spherical.radius}if(Ae.setFromSpherical(this._spherical),Ae.applyQuaternion(this._quatInverse),e.copy(this.target).add(Ae),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let a=null;if(this.object.isPerspectiveCamera){const o=Ae.length();a=this._clampDistance(o*this._scale);const l=o-a;this.object.position.addScaledVector(this._dollyDirection,l),this.object.updateMatrixWorld(),r=!!l}else if(this.object.isOrthographicCamera){const o=new F(this._mouse.x,this._mouse.y,0);o.unproject(this.object);const l=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),r=l!==this.object.zoom;const c=new F(this._mouse.x,this._mouse.y,0);c.unproject(this.object),this.object.position.sub(c).add(o),this.object.updateMatrixWorld(),a=Ae.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;a!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(a).add(this.object.position):(Oa.origin.copy(this.object.position),Oa.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(Oa.direction))<MS?this.object.lookAt(this.target):(nd.setFromNormalAndCoplanarPoint(this.object.up,this.target),Oa.intersectPlane(nd,this.target))))}else if(this.object.isOrthographicCamera){const a=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),a!==this.object.zoom&&(this.object.updateProjectionMatrix(),r=!0)}return this._scale=1,this._performCursorZoom=!1,r||this._lastPosition.distanceToSquared(this.object.position)>_l||8*(1-this._lastQuaternion.dot(this.object.quaternion))>_l||this._lastTargetPosition.distanceToSquared(this.target)>_l?(this.dispatchEvent(ed),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(t){return t!==null?qe/60*this.autoRotateSpeed*t:qe/60/60*this.autoRotateSpeed}_getZoomScale(t){const e=Math.abs(t*.01);return Math.pow(.95,this.zoomSpeed*e)}_rotateLeft(t){this._sphericalDelta.theta-=t}_rotateUp(t){this._sphericalDelta.phi-=t}_panLeft(t,e){Ae.setFromMatrixColumn(e,0),Ae.multiplyScalar(-t),this._panOffset.add(Ae)}_panUp(t,e){this.screenSpacePanning===!0?Ae.setFromMatrixColumn(e,1):(Ae.setFromMatrixColumn(e,0),Ae.crossVectors(this.object.up,Ae)),Ae.multiplyScalar(t),this._panOffset.add(Ae)}_pan(t,e){const i=this.domElement;if(this.object.isPerspectiveCamera){const s=this.object.position;Ae.copy(s).sub(this.target);let r=Ae.length();r*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*t*r/i.clientHeight,this.object.matrix),this._panUp(2*e*r/i.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(t*(this.object.right-this.object.left)/this.object.zoom/i.clientWidth,this.object.matrix),this._panUp(e*(this.object.top-this.object.bottom)/this.object.zoom/i.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(t,e){if(!this.zoomToCursor)return;this._performCursorZoom=!0;const i=this.domElement.getBoundingClientRect(),s=t-i.left,r=e-i.top,a=i.width,o=i.height;this._mouse.x=s/a*2-1,this._mouse.y=-(r/o)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(t){return Math.max(this.minDistance,Math.min(this.maxDistance,t))}_handleMouseDownRotate(t){this._rotateStart.set(t.clientX,t.clientY)}_handleMouseDownDolly(t){this._updateZoomParameters(t.clientX,t.clientX),this._dollyStart.set(t.clientX,t.clientY)}_handleMouseDownPan(t){this._panStart.set(t.clientX,t.clientY)}_handleMouseMoveRotate(t){this._rotateEnd.set(t.clientX,t.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const e=this.domElement;this._rotateLeft(qe*this._rotateDelta.x/e.clientHeight),this._rotateUp(qe*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(t){this._dollyEnd.set(t.clientX,t.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(t){this._panEnd.set(t.clientX,t.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(t){this._updateZoomParameters(t.clientX,t.clientY),t.deltaY<0?this._dollyIn(this._getZoomScale(t.deltaY)):t.deltaY>0&&this._dollyOut(this._getZoomScale(t.deltaY)),this.update()}_handleKeyDown(t){let e=!1;switch(t.code){case this.keys.UP:t.ctrlKey||t.metaKey||t.shiftKey?this._rotateUp(qe*this.rotateSpeed/this.domElement.clientHeight):this._pan(0,this.keyPanSpeed),e=!0;break;case this.keys.BOTTOM:t.ctrlKey||t.metaKey||t.shiftKey?this._rotateUp(-qe*this.rotateSpeed/this.domElement.clientHeight):this._pan(0,-this.keyPanSpeed),e=!0;break;case this.keys.LEFT:t.ctrlKey||t.metaKey||t.shiftKey?this._rotateLeft(qe*this.rotateSpeed/this.domElement.clientHeight):this._pan(this.keyPanSpeed,0),e=!0;break;case this.keys.RIGHT:t.ctrlKey||t.metaKey||t.shiftKey?this._rotateLeft(-qe*this.rotateSpeed/this.domElement.clientHeight):this._pan(-this.keyPanSpeed,0),e=!0;break}e&&(t.preventDefault(),this.update())}_handleTouchStartRotate(t){if(this._pointers.length===1)this._rotateStart.set(t.pageX,t.pageY);else{const e=this._getSecondPointerPosition(t),i=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._rotateStart.set(i,s)}}_handleTouchStartPan(t){if(this._pointers.length===1)this._panStart.set(t.pageX,t.pageY);else{const e=this._getSecondPointerPosition(t),i=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._panStart.set(i,s)}}_handleTouchStartDolly(t){const e=this._getSecondPointerPosition(t),i=t.pageX-e.x,s=t.pageY-e.y,r=Math.sqrt(i*i+s*s);this._dollyStart.set(0,r)}_handleTouchStartDollyPan(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enablePan&&this._handleTouchStartPan(t)}_handleTouchStartDollyRotate(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enableRotate&&this._handleTouchStartRotate(t)}_handleTouchMoveRotate(t){if(this._pointers.length==1)this._rotateEnd.set(t.pageX,t.pageY);else{const i=this._getSecondPointerPosition(t),s=.5*(t.pageX+i.x),r=.5*(t.pageY+i.y);this._rotateEnd.set(s,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const e=this.domElement;this._rotateLeft(qe*this._rotateDelta.x/e.clientHeight),this._rotateUp(qe*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(t){if(this._pointers.length===1)this._panEnd.set(t.pageX,t.pageY);else{const e=this._getSecondPointerPosition(t),i=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._panEnd.set(i,s)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(t){const e=this._getSecondPointerPosition(t),i=t.pageX-e.x,s=t.pageY-e.y,r=Math.sqrt(i*i+s*s);this._dollyEnd.set(0,r),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);const a=(t.pageX+e.x)*.5,o=(t.pageY+e.y)*.5;this._updateZoomParameters(a,o)}_handleTouchMoveDollyPan(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enablePan&&this._handleTouchMovePan(t)}_handleTouchMoveDollyRotate(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enableRotate&&this._handleTouchMoveRotate(t)}_addPointer(t){this._pointers.push(t.pointerId)}_removePointer(t){delete this._pointerPositions[t.pointerId];for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId){this._pointers.splice(e,1);return}}_isTrackingPointer(t){for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId)return!0;return!1}_trackPointer(t){let e=this._pointerPositions[t.pointerId];e===void 0&&(e=new Pt,this._pointerPositions[t.pointerId]=e),e.set(t.pageX,t.pageY)}_getSecondPointerPosition(t){const e=t.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[e]}_customWheelEvent(t){const e=t.deltaMode,i={clientX:t.clientX,clientY:t.clientY,deltaY:t.deltaY};switch(e){case 1:i.deltaY*=16;break;case 2:i.deltaY*=100;break}return t.ctrlKey&&!this._controlActive&&(i.deltaY*=10),i}}function bS(n){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(n.pointerId),this.domElement.addEventListener("pointermove",this._onPointerMove),this.domElement.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(n)&&(this._addPointer(n),n.pointerType==="touch"?this._onTouchStart(n):this._onMouseDown(n)))}function wS(n){this.enabled!==!1&&(n.pointerType==="touch"?this._onTouchMove(n):this._onMouseMove(n))}function TS(n){switch(this._removePointer(n),this._pointers.length){case 0:this.domElement.releasePointerCapture(n.pointerId),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(qf),this.state=he.NONE;break;case 1:const t=this._pointers[0],e=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:e.x,pageY:e.y});break}}function AS(n){let t;switch(n.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case $s.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(n),this.state=he.DOLLY;break;case $s.ROTATE:if(n.ctrlKey||n.metaKey||n.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(n),this.state=he.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(n),this.state=he.ROTATE}break;case $s.PAN:if(n.ctrlKey||n.metaKey||n.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(n),this.state=he.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(n),this.state=he.PAN}break;default:this.state=he.NONE}this.state!==he.NONE&&this.dispatchEvent(yh)}function CS(n){switch(this.state){case he.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(n);break;case he.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(n);break;case he.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(n);break}}function RS(n){this.enabled===!1||this.enableZoom===!1||this.state!==he.NONE||(n.preventDefault(),this.dispatchEvent(yh),this._handleMouseWheel(this._customWheelEvent(n)),this.dispatchEvent(qf))}function PS(n){this.enabled===!1||this.enablePan===!1||this._handleKeyDown(n)}function LS(n){switch(this._trackPointer(n),this._pointers.length){case 1:switch(this.touches.ONE){case Fs.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(n),this.state=he.TOUCH_ROTATE;break;case Fs.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(n),this.state=he.TOUCH_PAN;break;default:this.state=he.NONE}break;case 2:switch(this.touches.TWO){case Fs.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(n),this.state=he.TOUCH_DOLLY_PAN;break;case Fs.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(n),this.state=he.TOUCH_DOLLY_ROTATE;break;default:this.state=he.NONE}break;default:this.state=he.NONE}this.state!==he.NONE&&this.dispatchEvent(yh)}function DS(n){switch(this._trackPointer(n),this.state){case he.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(n),this.update();break;case he.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(n),this.update();break;case he.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(n),this.update();break;case he.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(n),this.update();break;default:this.state=he.NONE}}function IS(n){this.enabled!==!1&&n.preventDefault()}function US(n){n.key==="Control"&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function NS(n){n.key==="Control"&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}const id=22.5,za=Math.PI/180;function vl(n,t){const e=document.createElement("canvas");e.width=128,e.height=64;const i=e.getContext("2d");i.clearRect(0,0,e.width,e.height),i.font="bold 40px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",i.textAlign="center",i.textBaseline="middle",i.fillStyle="rgba(253, 251, 230, 0.8)",i.fillText(n,64,34),i.lineWidth=4,i.strokeStyle="rgba(253, 251, 230, 0.9)",i.strokeText(n,64,34),i.fillStyle=t,i.fillText(n,64,34);const s=new _S(e);s.minFilter=xn;const r=new Gf({map:s,depthTest:!1,transparent:!0}),a=new mS(r);return a.scale.set(.9,.45,1),a.renderOrder=1e3,a}function xl(n,t,e){const i=new un().setFromPoints([new F(0,0,0),n.clone().multiplyScalar(t)]),s=new Xf({color:e});return new gS(i,s)}class Yf{container;renderer;scene;camera;controls;headLight;mesh;opaqueMat;translucentMat;axisGroup;axisSprites=null;currentLabels=["","",""];axisLength=2.5;resizeObserver;rafId=0;suppressChange=!1;onCameraChangeCb;lastBboxMin=[-2,-2,-2];lastBboxMax=[2,2,2];constructor(t,e){this.container=t,this.onCameraChangeCb=e,this.renderer=new dS({antialias:!0,preserveDrawingBuffer:!0}),this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),this.renderer.setClearColor(16645094,1),this.container.appendChild(this.renderer.domElement),this.scene=new fS,this.camera=new ln(id,1,.1,500),this.camera.up.set(0,0,1);const i=new yS(16777215,.55);this.scene.add(i),this.headLight=new Qu(16777215,.78),this.headLight.position.set(.4,-.6,1),this.scene.add(this.headLight),this.scene.add(this.headLight.target);const s=new Qu(16774876,.32);s.position.set(-1,1,-.6),this.scene.add(s),this.opaqueMat=new Zu({vertexColors:!0,flatShading:!0,shininess:22,side:vn,depthWrite:!0,transparent:!1}),this.translucentMat=new Zu({vertexColors:!0,flatShading:!0,shininess:22,side:vn,depthWrite:!1,transparent:!0}),this.mesh=new Un(new un,[this.opaqueMat,this.translucentMat]),this.mesh.frustumCulled=!1,this.scene.add(this.mesh),this.axisGroup=new Lr,this.axisGroup.add(xl(new F(1,0,0),1,14427686)),this.axisGroup.add(xl(new F(0,1,0),1,1483594)),this.axisGroup.add(xl(new F(0,0,1),1,2450411)),this.scene.add(this.axisGroup),this.controls=new ES(this.camera,this.renderer.domElement),this.controls.enableDamping=!1,this.controls.screenSpacePanning=!0,this.controls.addEventListener("change",()=>{this.syncHeadLight(),!this.suppressChange&&this.onCameraChangeCb&&this.onCameraChangeCb(this.getCameraPose()),this.requestRender()}),this.applyOpenScadCamera([0,0,0],[55,0,25],18),this.updateAxisLabels(["X","Y","Z"]),this.resizeObserver=new ResizeObserver(()=>this.resize()),this.resizeObserver.observe(this.container),this.resize()}syncHeadLight(){const t=new F(0,0,-1).applyQuaternion(this.camera.quaternion),e=new F(1,0,0).applyQuaternion(this.camera.quaternion),i=new F(0,1,0).applyQuaternion(this.camera.quaternion),s=e.multiplyScalar(.35).add(i.multiplyScalar(.45)).sub(t);this.headLight.position.copy(this.controls.target).add(s.multiplyScalar(10)),this.headLight.target.position.copy(this.controls.target),this.headLight.target.updateMatrixWorld()}resize(){const t=Math.max(1,this.container.clientWidth),e=Math.max(1,this.container.clientHeight);this.camera.aspect=t/e,this.camera.updateProjectionMatrix(),this.renderer.setSize(t,e,!1),this.requestRender()}requestRender(){this.rafId===0&&(this.rafId=requestAnimationFrame(()=>{this.rafId=0,this.renderer.render(this.scene,this.camera)}))}renderNow(){this.rafId!==0&&(cancelAnimationFrame(this.rafId),this.rafId=0),this.renderer.render(this.scene,this.camera)}updateMesh(t){const e=this.mesh.geometry,i=new un;if(!t.isEmpty&&t.totalTris>0){i.setAttribute("position",new je(t.positions,3)),i.setAttribute("normal",new je(t.normals,3)),i.setAttribute("color",new je(t.colors,4,!0));const s=t.opaqueTriCount*3,r=t.translucentTriCount*3;s>0&&i.addGroup(0,s,0),r>0&&i.addGroup(s,r,1),this.lastBboxMin=t.bboxMin,this.lastBboxMax=t.bboxMax;const a=t.bboxMax[0]-t.bboxMin[0],o=t.bboxMax[1]-t.bboxMin[1],l=t.bboxMax[2]-t.bboxMin[2],c=Math.max(1,Math.hypot(a,o,l));this.axisLength=Math.max(1.4,Math.min(8,c*.42)),this.updateAxisTransform(),this.updateClipPlanes(c)}this.mesh.geometry=i,e.dispose(),this.updateAxisLabels(t.axisLabels),this.requestRender()}updateAxisTransform(){this.axisGroup.scale.setScalar(this.axisLength),this.axisSprites&&(this.axisSprites[0].scale.set(.24*2,.24,1),this.axisSprites[1].scale.set(.24*2,.24,1),this.axisSprites[2].scale.set(.24*2,.24,1))}updateClipPlanes(t){const e=this.camera.position.distanceTo(this.controls.target),i=Math.max(t,e,1);this.camera.near=Math.max(.01,i*.005),this.camera.far=Math.max(200,i*25),this.camera.updateProjectionMatrix()}updateAxisLabels(t){if(t[0]===this.currentLabels[0]&&t[1]===this.currentLabels[1]&&t[2]===this.currentLabels[2])return;if(this.currentLabels=[t[0],t[1],t[2]],this.axisSprites)for(const r of this.axisSprites)this.axisGroup.remove(r),r.material.map?.dispose(),r.material.dispose();const e=vl(t[0],"#dc2626");e.position.set(1.16,0,0);const i=vl(t[1],"#16a34a");i.position.set(0,1.16,0);const s=vl(t[2],"#2563eb");s.position.set(0,0,1.16),this.axisSprites=[e,i,s],this.axisGroup.add(e,i,s),this.updateAxisTransform(),this.requestRender()}applyOpenScadCamera(t,e,i){const s=(90-e[0])*za,r=-e[1]*za,a=-e[2]*za,o=new oe().makeRotationX(s),l=new oe().makeRotationY(r),c=new oe().makeRotationZ(a),d=new oe().multiplyMatrices(o,l).multiply(c).elements,f=new F(d[0],d[4],d[8]).normalize(),m=new F(d[1],d[5],d[9]).normalize(),g=new F(d[2],d[6],d[10]).normalize(),_=new F(t[0],t[1],t[2]),p=Math.max(.05,i),u=_.clone().addScaledVector(m,-p);this.suppressChange=!0,this.controls.target.copy(_),this.camera.position.copy(u),this.camera.up.copy(g);const T=new oe().makeBasis(f,g,m.clone().negate());this.camera.quaternion.setFromRotationMatrix(T),this.camera.near=Math.max(.01,p*.02),this.camera.far=Math.max(200,p*100),this.camera.updateProjectionMatrix(),this.syncHeadLight(),this.suppressChange=!1,this.requestRender()}frameLastBoundingBox(){this.frameBoundingBox(this.lastBboxMin,this.lastBboxMax)}frameBoundingBox(t,e){const i=.5*(t[0]+e[0]),s=.5*(t[1]+e[1]),r=.5*(t[2]+e[2]),a=e[0]-t[0],o=e[1]-t[1],l=e[2]-t[2],h=Math.max(.5,.5*Math.hypot(a,o,l))/Math.sin(id*.5*za)*1.1;this.applyOpenScadCamera([i,s,r],[55,0,25],h)}getCameraPose(){return{position:this.camera.position.clone(),quaternion:this.camera.quaternion.clone(),up:this.camera.up.clone(),target:this.controls.target.clone()}}setCameraPose(t){this.suppressChange=!0,this.camera.position.copy(t.position),this.camera.quaternion.copy(t.quaternion),this.camera.up.copy(t.up),this.controls.target.copy(t.target),this.syncHeadLight(),this.suppressChange=!1,this.requestRender()}getCanvas(){return this.renderer.domElement}offscreenRenderToCanvas(t,e,i){const s=i??document.createElement("canvas");s.width!==t&&(s.width=t),s.height!==e&&(s.height=e);const r=new Pt;this.renderer.getSize(r);const a=this.renderer.getPixelRatio(),o=this.camera.aspect;this.rafId!==0&&(cancelAnimationFrame(this.rafId),this.rafId=0);try{this.renderer.setPixelRatio(1),this.renderer.setSize(t,e,!1),this.camera.aspect=t/e,this.camera.updateProjectionMatrix(),this.syncHeadLight(),this.renderer.render(this.scene,this.camera);const l=s.getContext("2d");l&&(l.clearRect(0,0,t,e),l.drawImage(this.renderer.domElement,0,0,t,e))}finally{this.renderer.setPixelRatio(a),this.renderer.setSize(Math.max(1,r.x),Math.max(1,r.y),!1),this.camera.aspect=o,this.camera.updateProjectionMatrix(),this.syncHeadLight(),this.renderer.render(this.scene,this.camera)}return s}dispose(){this.rafId!==0&&cancelAnimationFrame(this.rafId),this.resizeObserver.disconnect(),this.controls.dispose(),this.mesh.geometry.dispose(),this.opaqueMat.dispose(),this.translucentMat.dispose(),this.renderer.dispose()}}const FS=876827471,OS=1,yl=64,zS=1,kS=2,BS=4;function Sl(n,t){let e="";for(let i=0;i<4;i++){const s=n[t+i];if(s===0)break;e+=String.fromCharCode(s)}return e||"?"}function sd(n){if(n.byteLength<yl)throw new Error(`OSC4 buffer too short (${n.byteLength} bytes)`);const t=new DataView(n),e=t.getUint32(0,!0);if(e!==FS)throw new Error(`Invalid OSC4 magic: 0x${e.toString(16)}`);const i=t.getUint16(4,!0);if(i!==OS)throw new Error(`Unsupported OSC4 version: ${i}`);const s=t.getUint8(6),r=t.getUint8(7),a=t.getUint32(8,!0),o=t.getUint32(12,!0),l=a+o,c=yl+l*84;if(n.byteLength<c)throw new Error(`Truncated OSC4 payload: expected ${c} bytes, got ${n.byteLength}`);const h=[t.getFloat32(16,!0),t.getFloat32(20,!0),t.getFloat32(24,!0)],d=[t.getFloat32(28,!0),t.getFloat32(32,!0),t.getFloat32(36,!0)],f=new Uint8Array(n,40,12),m=[Sl(f,0),Sl(f,4),Sl(f,8)],g=yl,_=g+l*36,p=_+l*36;return{viewId:s,flags:r,isEmpty:(r&zS)!==0||l===0,is4D:(r&kS)!==0,hasTranslucent:(r&BS)!==0,opaqueTriCount:a,translucentTriCount:o,totalTris:l,bboxMin:h,bboxMax:d,axisLabels:m,positions:new Float32Array(n,g,l*9),normals:new Float32Array(n,_,l*9),colors:new Uint8Array(n,p,l*12)}}class HS{worker=null;ready=!1;wasmMissing=!1;inFlight=!1;nextGenId=1;pendingCoalesced=null;waiters=new Map;callbacks;appBaseUrl;constructor(t,e){this.appBaseUrl=t,this.callbacks=e,this.spawn()}get isReady(){return this.ready}get isWasmMissing(){return this.wasmMissing}spawn(){this.terminate(),this.ready=!1,this.inFlight=!1,this.pendingCoalesced=null;const t=new Worker(new URL(""+new URL("opensc4d.worker-SPNLBiIR.js",import.meta.url).href,import.meta.url),{type:"module"});t.onmessage=e=>this.handleMessage(e.data),t.onerror=e=>{this.inFlight=!1,this.callbacks.onBusyChange(!1),this.callbacks.onError(e.message||"Worker runtime error",!0)},this.worker=t,t.postMessage({type:"init",appBaseUrl:this.appBaseUrl})}handleMessage(t){if(t.type==="ready"){this.ready=!0,this.wasmMissing=!1,this.callbacks.onReady(),this.flushPending();return}if(t.type==="wasmMissing"){this.ready=!1,this.wasmMissing=!0,this.callbacks.onWasmMissing(t.message),this.rejectAllWaiters(new Error(t.message));return}if(t.type==="error"){if(this.inFlight=!1,this.callbacks.onBusyChange(!1),t.genId!==void 0){const r=this.waiters.get(t.genId);r&&(this.waiters.delete(t.genId),r.reject(new Error(t.message)))}this.callbacks.onError(t.message,!!t.fatal),t.fatal?this.spawn():this.flushPending();return}this.inFlight=!1;const e={genId:t.genId,kind:t.kind,state:t.state,v1:t.v1Buffer?sd(t.v1Buffer):void 0,v2:t.v2Buffer?sd(t.v2Buffer):void 0},i=this.waiters.get(t.genId);i&&(this.waiters.delete(t.genId),i.resolve(e));const s=!this.pendingCoalesced||t.genId>=this.pendingCoalesced.genId;(i||s)&&this.callbacks.onResult(e),this.pendingCoalesced?this.flushPending():this.callbacks.onBusyChange(!1)}dispatchCoalesced(t){if(!this.worker||!this.ready){this.pendingCoalesced=t;return}if(this.inFlight){this.pendingCoalesced=t;return}this.inFlight=!0,this.callbacks.onBusyChange(!0),this.worker.postMessage(t)}flushPending(){if(!this.worker||!this.ready||this.inFlight||!this.pendingCoalesced)return;const t=this.pendingCoalesced;this.pendingCoalesced=null,this.inFlight=!0,this.callbacks.onBusyChange(!0),this.worker.postMessage(t)}rejectAllWaiters(t){for(const e of this.waiters.values())e.reject(t);this.waiters.clear()}requestCompile(t,e,i){const s=this.nextGenId++;return this.dispatchCoalesced({type:"compile",genId:s,source:t,t:e,applyScriptOverrides:i}),s}requestSlice(t,e,i){const s=this.nextGenId++;return this.dispatchCoalesced({type:"slice",genId:s,h1:t,h2:e,v3:i}),s}requestCutV3(t){const e=this.nextGenId++;return this.dispatchCoalesced({type:"cutV3",genId:e,v3:t}),e}requestClearCache(){const t=this.nextGenId++;return this.dispatchCoalesced({type:"clearCache",genId:t}),t}compileFrameAsync(t,e,i=!0){if(!this.worker||!this.ready)return Promise.reject(new Error("WASM engine is not ready"));const s=this.nextGenId++;return new Promise((r,a)=>{this.waiters.set(s,{resolve:r,reject:a}),this.inFlight=!0,this.callbacks.onBusyChange(!0),this.worker.postMessage({type:"compile",genId:s,source:t,t:e,applyScriptOverrides:i})})}terminate(){this.worker&&(this.worker.terminate(),this.worker=null),this.rejectAllWaiters(new Error("Worker terminated"))}}const VS=document.getElementById("app");VS.innerHTML=`
  <div class="shell">
    <header class="toolbar">
      <span class="brand">opensc4D</span>
      <select id="sample-select" title="Built-in 4D examples"></select>
      <button id="btn-compile" class="primary" title="Compile & Render (F5)">Compile (F5)</button>
      <button id="btn-fit" title="Reset/Fit V1, V2, V3 cameras">Fit All</button>
      <button id="btn-export" title="Export MP4 (WebCodecs) or Lossless PNG ZIP">Export…</button>
      <button id="btn-toggle-editor" class="active">Editor</button>
      <button id="btn-toggle-drawer" class="active">Hyperplanes</button>
      <span class="spacer"></span>
      <span id="timings-readout" class="mono" style="font-size:11px;color:var(--text-muted)"></span>
      <span class="status-pill">
        <span id="status-dot" class="status-dot"></span>
        <span id="status-text">Initializing…</span>
      </span>
    </header>

    <div id="wasm-banner" class="banner">
      <span id="wasm-banner-text"></span>
      <code>node web/scripts/smoke_node.mjs</code>
    </div>

    <div class="workspace">
      <aside id="editor-pane" class="editor-pane">
        <div class="pane-header">
          <span id="active-filename">saturn_4d_rings.scad</span>
          <label><input id="chk-follow-vp" type="checkbox" checked /> Follow $vp*</label>
        </div>
        <textarea id="code-editor" class="code-editor" spellcheck="false"></textarea>
        <div class="console-pane">
          <div class="pane-header">
            <span>Console</span>
            <button id="btn-clear-log" class="small-btn">Clear</button>
          </div>
          <div id="console-log" class="console-log"></div>
        </div>
      </aside>

      <main class="center-pane">
        <div class="viewport-grid">
          <div class="top-views">
            <section class="viewport-card">
              <div class="pane-header">
                <span id="label-v1">V1 — H₁: w = 0 (X, Y, Z)</span>
                <label><input id="chk-lock-cam" type="checkbox" checked /> Lock V1↔V2</label>
              </div>
              <div id="view-v1" class="viewport-body"></div>
            </section>
            <section class="viewport-card">
              <div class="pane-header">
                <span id="label-v2">V2 — H₂: x = 0 (Y, Z, W)</span>
                <span id="v2-tri-count" class="mono"></span>
              </div>
              <div id="view-v2" class="viewport-body"></div>
            </section>
          </div>
          <div class="bottom-view">
            <section class="viewport-card" style="flex:1">
              <div class="pane-header">
                <span id="label-v3">V3 — P = H₁ ∩ H₂ (Y, Z)</span>
                <button id="btn-fit-v3" class="small-btn">Fit 2D</button>
              </div>
              <div id="view-v3" class="viewport-body"></div>
            </section>
          </div>
        </div>

        <footer class="transport-bar">
          <button id="btn-play">Play</button>
          <label style="display:inline-flex;align-items:center;gap:4px">
            <input id="chk-loop" type="checkbox" checked /> Loop
          </label>
          <span class="mono" style="width:74px">$t = <span id="t-readout">0.000</span></span>
          <button id="btn-t-prev" class="small-btn step-btn" title="Step back 1 frame">−</button>
          <input id="t-slider" type="range" min="0" max="1000" value="0" />
          <button id="btn-t-next" class="small-btn step-btn" title="Step forward 1 frame">+</button>
          <label style="display:inline-flex;align-items:center;gap:4px" title="Pause between sequential frames (auto-filled to first frame time + 30% until manually edited)">
            Wait (s) <input id="inp-wait" type="number" min="0" max="60" step="0.05" placeholder="auto" />
          </label>
          <button id="btn-wait-auto" class="small-btn" title="Reset Wait (s) to auto-detect">Auto</button>
          <label style="display:inline-flex;align-items:center;gap:4px">
            Steps <input id="inp-steps" type="number" min="2" max="1000" value="120" />
          </label>
        </footer>
      </main>

      <aside id="drawer-pane" class="drawer-pane"></aside>
    </div>
  </div>
`;const Mo=document.getElementById("sample-select"),ni=document.getElementById("code-editor"),GS=document.getElementById("active-filename"),Dr=document.getElementById("console-log"),WS=document.getElementById("status-dot"),XS=document.getElementById("status-text"),$S=document.getElementById("timings-readout"),rd=document.getElementById("wasm-banner"),qS=document.getElementById("wasm-banner-text"),YS=document.getElementById("label-v1"),jS=document.getElementById("label-v2"),ad=document.getElementById("label-v3"),ZS=document.getElementById("v2-tri-count"),No=document.getElementById("chk-lock-cam"),KS=document.getElementById("chk-follow-vp"),Sh=document.getElementById("btn-play"),JS=document.getElementById("chk-loop"),Lc=document.getElementById("t-slider"),QS=document.getElementById("t-readout"),tM=document.getElementById("btn-t-prev"),eM=document.getElementById("btn-t-next"),Zs=document.getElementById("inp-wait"),nM=document.getElementById("btn-wait-auto"),iM=document.getElementById("inp-steps"),od=document.getElementById("editor-pane"),Dc=document.getElementById("drawer-pane");for(const n of Nc){const t=document.createElement("option");t.value=n.id,t.textContent=n.label,Mo.appendChild(t)}ni.value=Nc[0].source;let Sn=0,ea=!0,gi=!1,Ps=0,Xr=null,$r=null,Eo=!1,Ic=!1,Ks=0,Ki=!1,jf="all",Mh=["X","Y","Z"],Eh=["Y","Z","W"];function _i(n,t){WS.className=n?`status-dot ${n}`:"status-dot",XS.textContent=t}function bo(n,t=!1){t&&(Dr.innerHTML="");for(const e of n){const i=document.createElement("div");i.className=`log-line ${e.group.toUpperCase()}`,i.textContent=e.text,Dr.appendChild(i)}Dr.scrollTop=Dr.scrollHeight}function Zf(n,t,e){!No.checked||Ki||(Ki=!0,t.setCameraPose(e),Ki=!1)}const Be=new Yf(document.getElementById("view-v1"),n=>Zf(Be,He,n)),He=new Yf(document.getElementById("view-v2"),n=>Zf(He,Be,n)),dr=new hg(document.getElementById("view-v3")),Uc=new cg(Dc,{onHyperplanesChange:(n,t,e)=>{Ie.isReady&&Ie.requestSlice(n,t,e)},onV3Change:n=>{Ie.isReady&&Ie.requestCutV3(n)},onResetDefaults:(n,t,e)=>{Ie.isReady&&Ie.requestSlice(n,t,e)}});function sM(n){if(!KS.checked||!n.vpt&&!n.vpr&&n.vpd===null)return!1;const t=n.vpt??[0,0,0],e=n.vpr??[55,0,25],i=n.vpd??18;return Ki=!0,Be.applyOpenScadCamera(t,e,i),No.checked&&He.applyOpenScadCamera(t,e,i),Ki=!1,!0}function bh(n){const{h1:t,h2:e}=Uc.getState();YS.textContent=`V1 — H₁: ${_n(t)} (${Mh.join(",")})`,jS.textContent=`V2 — H₂: ${_n(e)} (${Eh.join(",")})`;const i=n.state.v3;if(i.parallel)ad.textContent="V3 — H₁ ∥ H₂ (parallel)";else{const r=i.effectiveSource==="h1"?"H₁":"H₂",a=Math.abs(i.effectiveOffset)<5e-4?0:i.effectiveOffset,o=`${a>=0?"+":""}${a.toFixed(3)}`;ad.textContent=`V3 — ${r} cut ${o} (${i.axisLabels.join(",")})${i.effectiveFlip?" [flipped]":""}`}const s=n.state.timingsMs;$S.textContent=`T1:${s.compile.toFixed(0)}ms H1:${s.slice1.toFixed(0)}ms H2:${s.slice2.toFixed(0)}ms V3:${s.cutV3.toFixed(1)}ms`}function rM(n){const t=n.state;(t.logs.length>0||n.kind==="compile")&&bo(t.logs,n.kind==="compile"),t.status&up?_i("err","Parse error"):t.status&fp?_i("err","Out of memory"):t.status&dp?_i("err","Eval error"):_i("ready","Ready"),n.kind==="compile"?(jf=t.scriptOverrides.movieView,Uc.syncFromScriptOverrides(t.scriptOverrides,t.v3)):Uc.updateStatusReadouts(t.v3),n.v1&&(Be.updateMesh(n.v1),Mh=n.v1.axisLabels),n.v2&&(He.updateMesh(n.v2),Eh=n.v2.axisLabels,ZS.textContent=`${n.v2.totalTris.toLocaleString()} △`);const e=n.kind==="compile"&&sM(t.scriptOverrides.camera);ea&&!e&&n.v1&&!n.v1.isEmpty&&(Be.frameBoundingBox(n.v1.bboxMin,n.v1.bboxMax),n.v2&&!n.v2.isEmpty?He.frameBoundingBox(n.v2.bboxMin,n.v2.bboxMax):No.checked&&He.setCameraPose(Be.getCameraPose()),ea=!1),dr.update(t.v3,n.kind==="compile"),bh(n)}const aM=new URL("./",window.location.href).href,Ie=new HS(aM,{onReady:()=>{rd.classList.remove("visible"),_i("ready","Ready"),ea=!0,Ie.requestCompile(ni.value,Sn,!0)},onWasmMissing:n=>{qS.textContent=n,rd.classList.add("visible"),_i("warn","WASM not built"),bo([{group:"WARNING",text:n}],!0)},onResult:rM,onError:(n,t)=>{_i("err",t?"Worker crashed — restarting":"Error"),bo([{group:"ERROR",text:n}])},onBusyChange:n=>{n&&_i("busy","Evaluating…")}});function ns(n,t=!0){Sn=Math.max(0,Math.min(1,n)),QS.textContent=Sn.toFixed(3),Lc.value=String(Math.round(Sn*1e3)),t&&Ie.isReady&&Ie.requestCompile(ni.value,Sn,!0)}function Kf(){Eo=!1,Ic=!1,Ks=0,Zs.value=""}function wh(){return Math.max(2,Math.min(1e3,Number(iM.value)||120))}function Ti(){if(gi=!1,Ps+=1,Sh.textContent="Play",Xr!==null&&(window.clearTimeout(Xr),Xr=null),$r){const n=$r;$r=null,n()}}function oM(n){return n<=0||!gi?Promise.resolve():new Promise(t=>{$r=t,Xr=window.setTimeout(()=>{Xr=null,$r=null,t()},n)})}function lM(){if(!Ie.isReady)return;const n=++Ps;if(gi=!0,Sh.textContent="Pause",Zs.value.trim()!==""){const t=Number(Zs.value);Number.isFinite(t)&&t>=0&&(Ks=t)}(async()=>{for(;gi&&n===Ps;){const t=performance.now();let e;try{e=await Ie.compileFrameAsync(ni.value,Sn,!0)}catch(o){if(!gi||n!==Ps)return;bo([{group:"ERROR",text:o instanceof Error?o.message:String(o)}]),Ti();return}if(!gi||n!==Ps)return;Be.renderNow(),He.renderNow(),dr.update(e.state.v3,!1),bh(e);const i=(performance.now()-t)/1e3;if(!Eo&&!Ic){const o=Math.round(i*1.3*100)/100;Ks=o,Zs.value=o.toFixed(2),Ic=!0}const s=Math.max(0,Math.round(Ks*1e3));if(await oM(s),!gi||n!==Ps)return;const r=wh();let a=Sn+1/(r-1);if(a>1+1e-9)if(JS.checked)a=0;else{ns(1,!1);try{await Ie.compileFrameAsync(ni.value,1,!0),Be.renderNow(),He.renderNow()}catch{}Ti();return}ns(Math.min(1,a),!1)}})()}Mo.addEventListener("change",()=>{const n=Nc.find(t=>t.id===Mo.value);n&&(Ti(),Kf(),GS.textContent=n.filename,ni.value=n.source,ea=!0,ns(0,!0))});document.getElementById("btn-compile").addEventListener("click",()=>{Ie.isReady&&(ea=!1,Ie.requestCompile(ni.value,Sn,!0))});document.getElementById("btn-fit").addEventListener("click",()=>{Be.frameLastBoundingBox(),He.frameLastBoundingBox(),dr.fit()});document.getElementById("btn-fit-v3").addEventListener("click",()=>dr.fit());document.getElementById("btn-clear-log").addEventListener("click",()=>{Dr.innerHTML=""});document.getElementById("btn-toggle-editor").addEventListener("click",n=>{od.classList.toggle("collapsed"),n.currentTarget.classList.toggle("active",!od.classList.contains("collapsed")),Be.resize(),He.resize()});document.getElementById("btn-toggle-drawer").addEventListener("click",n=>{Dc.classList.toggle("collapsed"),n.currentTarget.classList.toggle("active",!Dc.classList.contains("collapsed")),Be.resize(),He.resize()});Sh.addEventListener("click",()=>{gi?Ti():lM()});Lc.addEventListener("input",()=>{ns(Number(Lc.value)/1e3,!0)});tM.addEventListener("click",()=>{Ti();const n=1/(wh()-1);ns(Math.max(0,Sn-n),!0)});eM.addEventListener("click",()=>{Ti();const n=1/(wh()-1);ns(Math.min(1,Sn+n),!0)});Zs.addEventListener("input",()=>{const n=Zs.value.trim();if(n===""){Eo=!1,Ks=0;return}const t=Number(n);Number.isFinite(t)&&t>=0&&(Eo=!0,Ks=t)});nM.addEventListener("click",()=>{Kf()});window.addEventListener("keydown",n=>{n.key==="F5"&&(n.preventDefault(),Ie.isReady&&Ie.requestCompile(ni.value,Sn,!0))});const cM=new lg({getScadSource:()=>ni.value,getSampleSlug:()=>Mo.value||"opensc4d",getScriptMovieView:()=>jf,client:Ie,view1:Be,view2:He,applyFrameResult:n=>{ns(n.state.t,!1),n.v1&&(Be.updateMesh(n.v1),Mh=n.v1.axisLabels),n.v2&&(He.updateMesh(n.v2),Eh=n.v2.axisLabels);const t=n.state.scriptOverrides.camera;if(t.vpt||t.vpr||t.vpd!==null){const e=t.vpt??[0,0,0],i=t.vpr??[55,0,25],s=t.vpd??18;Ki=!0,Be.applyOpenScadCamera(e,i,s),No.checked&&He.applyOpenScadCamera(e,i,s),Ki=!1}Be.renderNow(),He.renderNow(),dr.update(n.state.v3,!1),bh(n)},onExportStart:()=>Ti()});document.getElementById("btn-export").addEventListener("click",()=>cM.open());window.addEventListener("beforeunload",()=>{Ti(),Ie.terminate(),Be.dispose(),He.dispose(),dr.dispose()});"serviceWorker"in navigator&&window.isSecureContext&&window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{})});
