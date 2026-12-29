// =============================================================================
// saturn_4d_rings.scad — 4D Saturn Ring System Model
//
// Copyright (C) 2020–2026 István Finta (ifinta)
// License: GNU General Public License v2.0 or later (GPLv2+); see ../../COPYING
//          and ../../NOTICE.md for full attribution and licensing terms.
//
// Provenance:
//   Conceived in 2020 by István Finta (ifinta) as part of the independent
//   Vortexledger / Zsozso research line (https://zsozso.info).
//   Completely independent of third-party libraries such as GUNdb.
// =============================================================================

// OpenSc4D — 4D Szaturnusz-rendszer: 5 gyűrűs szegecsrendszer + Titán (V1) + Heaven (V2)
// Ajánlott hipersík-beállítások (alapértelmezett):
//   V1 (H1): w = 0.00 (X, Y, Z) -> Szaturnusz + gyűrűk + Titán
//   V2 (H2): x = 0.00 (Y, Z, W) -> Szaturnusz + gyűrűk + Heaven

$fn = 24;

// --- PARAMÉTEREK ---
saturn_r     = 1.1;             // Szaturnusz 4D sugara
hex_r        = 0.42 * saturn_r; // Hatszögletű átjáró sugara (YZ síkban)
hex_len      = saturn_r + 0.1;  // Átjáró hossza a felszíntől a közös metszősíkig
hex_slab     = 0.2;             // Keresztirányú vastagság a merőleges 4D tengely mentén
ring_count   = 5;               // Koncentrikus gyűrűk száma
ring_r_start = 1.85;            // Legbelső gyűrű sugara
ring_step    = 0.32;            // Gyűrűk közötti távolság (radiális)
stud_r       = 0.085;           // Egy-egy "szegecs" (4D hipergömb) sugara
stud_spacing = 0.30;            // Szegecsek közötti ívhossz-távolság (hasonló a gyűrűközökhöz)

// --- 1. SZATURNUSZ, HATSZÖGLETŰ ÁTJÁRÓ ÉS AZ 5 GYŰRŰ SZEGECSRENDSZERE ---
// Közös YZ-síkú szabályos hatszög hasáb (a +X tengely mentén 0-tól hex_len-ig)
module hex_gateway_x() {
  w_extrude(hex_slab, center = true)
    rotate([0, 90, 0])
      cylinder(h = hex_len, r = hex_r, $fn = 6);
}

// Központi 4D Szaturnusz a két merőleges hatszögletű átjáró-üreggel:
//   - Gateway 1: H1 (w=0) térből +X mentén x=0-ig
//   - Gateway 2: H2 (x=0) térből +W mentén w=0-ig
//   A közös P = H1 ∩ H2 (YZ) síkban a két akna szabályos hatszögben találkozik.
color([0.92, 0.78, 0.45])
difference() {
  hypersphere(r = saturn_r);

  // Gateway 1 (H1: w = 0 térben a +X tengely mentén x = 0-ig)
  hex_gateway_x();

  // Gateway 2 (H2: x = 0 térben a +W tengely mentén w = 0-ig)
  rotate(90, plane = "xw")
    hex_gateway_x();
}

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

// --- 3. HEAVEN (Csak a V2: x = 0 térben látható, mert w = 3.8 != 0) ---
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

translate([0.0, -1.6, 0.4, 3.8])
  heaven_4d();
