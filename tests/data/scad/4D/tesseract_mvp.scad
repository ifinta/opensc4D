// opensc4D MVP: 30-degree XW-rotated tesseract
// Run with: --enable=4d --h1 "0,0,0,1,0" --h2 "1,0,0,0,0" --view4 h1|h2|cut
rotate(30, plane="xw")
  cube([2, 2, 2, 2], center=true);
