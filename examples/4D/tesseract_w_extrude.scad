// opensc4D MVP via w_extrude: equivalent to cube([2,2,2,2], center=true)
rotate(30, plane="xw")
  w_extrude(2, center=true)
    cube(2, center=true);
