// =============================================================================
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
