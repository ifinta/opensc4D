// 1. kísérlet: 4D-s bolygó + gyűrűrendszer metszete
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
