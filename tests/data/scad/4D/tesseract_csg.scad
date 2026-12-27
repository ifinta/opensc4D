// opensc4D CSG oracle: tesseract minus 4D spherinder
difference() {
  cube([2, 2, 2, 2], center=true);
  w_extrude(4, center=true)
    sphere(0.5, $fn=32);
}
