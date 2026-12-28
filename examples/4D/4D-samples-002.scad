// 2. kísérlet: 4D-s tértölcsér és egyenes 4D fénysugár metszete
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
