// OpenSc4D — Szubatomi 4D modell: Proton mag és ritmikusan pulzáló 4D elektronfelhő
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
