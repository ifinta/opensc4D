# Tudásátadó dokumentum: Mérnöki UI/UX és 4D térszerkezet-vizsgálati munkafolyamat (opensc4D)

## 1. A projekt jelenlegi állapota (Kész funkciók)
Az **opensc4D** (OpenSCAD C++ / Qt6 fork, `-DENABLE_4D=ON --enable=4d`) jelenleg az alábbi működő rendszerelemekkel rendelkezik:
- **4D Matematikai és CSG motor ("Exact Slice-First"):**
  - $5\times 5$-ös homogén transzformációk (`Transform4d`), 6 alapsíkú Givens-forgatások (`rotate(a, plane="xw")`, láncolt listák), 4D `translate`/`scale`/`mirror`/`multmatrix`.
  - **4D primitívkészlet:** `cube([x,y,z,w])` (tesszerakt), `w_extrude()` (3D→4D prizma), `hypersphere(r)` (analitikus gömbmetszet), `spherinder(r, h)` ($B^3 \times I$), `duocylinder(r1, r2)` ($B^2 \times B^2$), `polytope4(points, tets)` (tetszőleges tetraéderes 4D testek).
  - Tetszőleges 4D hipersíkokkal ($H: \mathbf{n}\cdot\mathbf{x} = d$) vett pontos 3D-s metszetek, amelyeken az OpenSCAD meglévő 3D CSG motorjai (`Manifold` F6-hoz, `OpenCSG` F5-höz) változatlanul működnek.
- **Háromnézetes GUI MVP (`ViewportGrid` + `HyperplaneDock`):**
  - **V1 (3D nézet):** Az $H_1$ hipersík 3D-s metszete (alapértelmezetten $w = 0$, XYZ tengelyekkel).
  - **V2 (3D nézet):** Az $H_2$ hipersík 3D-s metszete (alapértelmezetten $x = 0$, YZW tengelyekkel, valódi `W` tengelyfelirattal).
  - **V3 (2D nézet):** A két nem párhuzamos 3D hipersík $P = H_1 \cap H_2$ 2D-s metszéssíkja (felülnézeti ortogonális nézet, zárolt forgatással).
  - **HyperplaneDock:** Jobb oldali dokkolható panel $n_1, d_1$ és $n_2, d_2$ normálvektorok és eltolások állítására, élő csúszkákkal, `w=0`/`x=0`/`Tilt` gyorsgombokkal és V1↔V2 kameraszinkronizációval.

## 2. A fejlesztő háttere és tudományos/mérnöki célja
- **Háttér:** Gépészmérnök, erős vektoralgebrai és ábrázológeometriai (Monge-féle vetítések) szemlélettel. A program kifejezetten **mérnököknek és kutatóknak** készül, nem általános programozóknak.
- **Tudományos cél:** Olyan 4D-s térszerkezetek modellezése `.scad` szkriptekkel, amelyek 3D-s hipersík-metszetei megmagyarázzák a 3D-s térben megfigyelt fizikai jelenségeket (pl. fény elhajlása nagy tömegek/gravitációs tölcsérek mellett, fekete lyukak, illetve gyűrűszerkezetek, mint a Szaturnusz gyűrűi).

## 3. A következő beszélgetés célja (UI/UX megértése és mérnöki finomítása)
1. **Rendszerszintű áttekintés:** Magyarázd el érthetően a jelenlegi háromnézetes GUI (`ViewportGrid`, `HyperplaneDock`, kameraszinkronizáció, `H1 ∩ H2` 2D metszet) működését és mérnöki használatát.
2. **Mérnöki arculat és ergonómia tervezése:**
   - Programnév, ablakcímek, státuszsorok és kezdőképernyő átállítása **OpenSc4D** arculatra.
   - A 2D-s metszeti nézet (`V3`) rugalmasabb elhelyezése (igény szerint felugró/dokkolható ablakként, hogy a két 3D nézet nagyobb helyet kapjon).
   - Mérnöki segédeszközök tervezése a hipersík-vizsgálathoz (pl. a két 3D hipersík metszéssíkjának – a "nyomvonalnak" – vizuális berajzolása a 3D nézetekbe, animált hipersík-pásztázás `$t`-vel, és 4D-s mintapéldák összeállítása).
