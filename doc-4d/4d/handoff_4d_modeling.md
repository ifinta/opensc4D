# Tudásátadó dokumentum: 4D Térszerkezetek és Fizikai Modellek tervezése (opensc4D)

## 1. Projekt és környezeti háttér
- **Szoftver:** `opensc4D` — az OpenSCAD 4D CAD forkja (C++ / Qt6, `ENABLE_4D=ON`, futtatás: `QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d`).
- **Tervezői szemlélet:** Gépészmérnöki, vektoralgebrai és ábrázológeometriai (Monge-féle többnézetes) megközelítés. A cél olyan 4D-s geometriai rendszerek modellezése `.scad` szkriptekkel, amelyek 3D-s hipersík-metszetei megmagyarázzák a 3D-s térben tapasztalt fizikai/csillagászati jelenségeket (pl. bolygógyűrűk, téralagutak/átjárók, gravitációs fényelhajlás, fekete lyukak, szubatomi részecskék).
- **Meglévő minta:** `examples/4D/saturn_4d_rings.scad` (Háromvilágos Szaturnusz-rendszer: 5 koncentrikus szegecsgyűrű + Titán + Heaven + Hell + két eltérő geometriájú sarki átjáró).

---

## 2. Elérhető 4D nyelvi elemek és szintaxis (`opensc4D`)

### 2.1 4D Primitívek
- `cube([x, y, z, w], center = true|false)` — 4D téglatest / tesszerakt ($I^4$).
- `w_extrude(h, center = true|false) { <3D gyermek> }` — 3D objektum kihúzása a 4. (`w`) dimenzió mentén ($C \times I$).
- `hypersphere(r, $fn = ...)` — 4D hipergömb ($B^4$), analitikusan pontos 3D gömbmetszetekkel.
- `spherinder(r, h, center = true|false, $fn = ...)` — 3D gömb `w`-irányú prizmája ($B^3 \times I$).
- `duocylinder(r1, r2, $fn = ...)` — Két merőleges körlap szorzata ($B^2 \times B^2$, a Clifford-tórusz hordozója).
- `polytope4(points, tets)` — Tetszőleges 4D poliéder 4D csúcspontokból (`[x,y,z,w]`) és tetraéderes 3-cellákból (`[i0,i1,i2,i3]`).

### 2.2 4D Transzformációk és CSG
- `translate([x, y, z, w])`, `scale([sx, sy, sz, sw])`, `mirror([nx, ny, nz, nw])`, `multmatrix(M_5x5)`.
- `rotate(a, plane = "xw")` — Egyszerű Givens-forgatás a 6 alapsík (`"xy"`, `"xz"`, `"yz"`, `"xw"`, `"yw"`, `"zw"`) egyikében.
- `rotate([[a1, "xw"], [a2, "yz"]])` — Rendezett, láncolt 4D forgatások (balról jobbra alkalmazva).
- `union()`, `difference()`, `intersection()` — Működik minden 4D primitívre (az *Exact Slice-First* motornak köszönhetően F5 előnézetben és F6 renderelésben is).

---

## 3. Ábrázológeometriai szabályok a háromnézetes GUI-hoz

A felület egyszerre három szinkronizált nézetet jelenít meg:
1. **V1 (`H₁`, alapértelmezett: `w = 0.00`):** 3D altér `(X, Y, Z)`.
2. **V2 (`H₂`, alapértelmezett: `x = 0.00`):** 3D altér `(Y, Z, W)` — vagy tetszőleges döntött hipersík (pl. `H₃: -0.71x + 0.71w = 0.00`, azaz `x = w`).
3. **V3 (`P = H₁ ∩ H₂`):** A két nem párhuzamos 3D hipersík közös **2D-s metszéssíkja** (alaphelyzetben az `YZ` sík, ahol `x = 0` és `w = 0`).

### Kulcsfontosságú szerkesztési tapasztalatok (Tervezési szabályok):
1. **Közös metszéssíkba helyezés (Mindkét 3D térben + a 2D metszetben is látható):**
   - Ha egy gyűrűrendszert vagy szerkezetet a közös `YZ` síkba helyezünk (`translate([0, y, z, 0])`), akkor **mind a V1 (`w=0`), mind a V2 (`x=0`) nézetben teljes egészében látszik**, a V3 pedig pontosan kirajzolja a 2D-s keresztmetszetét.
   - *Kerülendő csapda:* Ha egy síkbeli gyűrűt az `xw` síkban elforgatunk, a gyűrű nagy része "kiúszik" a `w = 0` metszősíkból, és csak a metszésvonalra eső 2 átellenes pontja látszik.
2. **Világok elszigetelése (Csak egy adott 3D térben látható objektumok):**
   - **Csak V1-ben (`w = 0`) látható:** Adjunk neki nem nulla `x` koordinátát (pl. `[3.6, 1.4, 0.3, 0.0]`, ahol $|x| > r$).
   - **Csak V2-ben (`x = 0`) látható:** Adjunk neki nem nulla `w` koordinátát (pl. `[0.0, -1.6, 0.4, 3.8]`, ahol $|w| > r$).
   - **Csak egy döntött `H₃` (`x = w`) térben látható:** Helyezzük az átlós hipersíkra (pl. `[-2.4, -1.5, -0.4, -2.4]`), így sem a `w=0`, sem az `x=0` térben nem látszik.
3. **Átjárók (Gateways) és Fényelhajlás modellezése:**
   - **Átjárók:** Ha egy központi 4D testből (`difference()`) eltérő keresztmetszetű hasábokat (pl. hatszög `$fn=6` vs. háromszög `$fn=3`) vonunk ki a különböző hipersíkok irányából a közös `H₁ ∩ H₂` síkig, akkor az átjárók vizuálisan azonosíthatók a saját terükből, és átvezetnek a másik 3D térbe.
   - **Görbült pályák / Fényelhajlás:** Egyetlen egyenes 4D rúd síkmetszete mindig egyenes szakasz marad (csak a `d` csúszka mozgatásakor tolódik el oldalra). Statikus 3D-s fényelhajláshoz vagy gravitációs tölcsérhez a 4D-ben fokozatosan elforduló (`for` ciklus + `rotate`) szakaszokból vagy `polytope4` hálóból érdemes felépíteni a görbült geometriát.

### Kulturális és szemléletes 3D→4D analógiák (Intuitív emlékeztető)
- **A Vörös-tenger kettéválása Mózes népe előtt:** lokális 4D-s hipersík-szétválás / eltolódás, amely száraz átjárót nyit egy 3D-ben összefüggőnek látszó közegben.
- **„Szezám, tárulj!” (*"Open Sesame"*):** rejtett térbeli küszöb és metszősík-eltolás, amely feltár egy 3D-ből zárt, elrejtett üreget vagy térfogatot.
- **Titkos világok kapui — *Narnia krónikái* (a ruhásszekrény átjárója) és *Harry Potter* (áthaladás a látszólag tömör pályaudvari oszlopon a 9 és ¾. vágányra):** a közös $P = H_1 \cap H_2$ metszéssíkon átlépve az egyik 3D hipersík-világból ($H_1$) közvetlenül a másik 3D világba ($H_2$) jutunk, miközben 3D-ből nézve a határfal tömörnek tűnik.

---

## 4. A következő beszélgetés célja
Segíts új **4D-s fizikai/geometriai hipotéziseket** `.scad` szkriptbe önteni (pl. fekete lyuk eseményhorizontja és szingularitása 4D-ben, gravitációs fényelhajlás geodetikus pályákkal, vagy szubatomi részecskék 4D-s metszetmodelljei) a fenti `opensc4D` szabályok alapján.
