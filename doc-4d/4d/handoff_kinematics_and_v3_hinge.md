# Tudásátadó dokumentum: Munkamódszer, 4D Kinematikai Folytonosság és V3 Zsanér-irányítás (opensc4D)

## 1. Kommunikációs és végrehajtási munkamódszer (KÖTELEZŐ PROTOKOLL)
Ebben a projektben egy szigorúan bevált, kétlépcsős, kreditkímélő fejlesztési munkamódszert alkalmazunk:

1. **Nyelvi munkamegosztás:**
   - **Itt (a tervező/asszisztens beszélgetésben) magyarul kommunikálunk:** itt beszéljük át az építészeti döntéseket, a fizikai/geometriai hipotéziseket és a hibajelenségeket.
   - **A végrehajtás az Antigravity CLI (`agy`) ügynökkel történik, szigorúan angol nyelvű promptokkal:** minden módosításhoz, elemzéshez vagy fordításhoz kész, önállóan bemásolható angol nyelvű promptot készítünk elő az `agy` konzol számára (ez pontosabb kódot eredményez és jelentősen csökkenti a token/kredit-felhasználást).
2. **Kredit- és modelloptimalizálás (Google AI Pro keret védelme):**
   - **Dinamikus modellváltás az Antigravity-ben:**
     - **Tiszta `Gemini Helium` (low/medium):** dokumentációhoz (`README.md`, `TODO-4D.md`), `.scad` scriptek írásához, vagy egyszerűbb, jól körülhatárolt módosításokhoz.
     - **`Orchestrator (Gemini Carbon + Helium)` / `Claude Opus`:** kizárólag mélyebb C++ architekturális módosításokhoz vagy összetett több-fájlos feladathoz.
   - **Szigorú prompt-korlátok (Guardrails):** Minden `agy` promptban megtiltjuk a felesleges teljes-repó átolvasást és az alacsony szintű (`objdump` / disassembly) nyomozást; ha egy hiba 2 próbálkozásból nem oldódik meg, az ügynöknek meg kell állnia és kérdeznie kell.
   - **Munkamenetek újratöltése és figyelése:** A félbehagyott `agy` munkamenetek a `~/.gemini/antigravity-cli/brain/<session-id>/` mappából az `agy --conversation=<session-id>` kapcsolóval folytathatók; futás közben a `Ctrl+O` billentyűvel követhető az ügynök gondolatmenete, és szükség esetén azonnal leállítható (`Esc` / `Ctrl+C`).
   - **`.geminiignore` használata:** A nagy vagy nem releváns fájlok (`TODO-4D.md`, `build*` stb.) ki vannak zárva az indexelésből.
3. **Git ágkezelés:**
   - A `master` ág tiszta marad az upstream OpenSCAD követéséhez.
   - A fő fejlesztési ág az **`opensc4d`** (alapértelmezett branch a GitHubon).
   - Nagyobb C++ kísérletek előtt külön feature branch-et nyitunk (pl. `feature/...`) és lementjük a működő binárist (`build-4d/openscad.prev`).
4. **Kimeneti formázási szabály (Chat felület URL- és zárójelszűrő):**
   - A webes chat felület biztonsági szűrője hajlamos levágni az URL-ek elérési útját a `/` jeleknél, illetve esetenként szűri a `[]` szögletes zárójeleket.
   - Ha URL-t kell megadni a chatben, a `/` jeleket `=` jellel helyettesítjük (amelyet a felhasználó egy gyors keresés-cserével visszaállít), a `.scad` és C++ kódokat pedig közvetlenül az Antigravity (`agy`) ügynökkel íratjuk a lemezre.

---

## 2. Projekt és jelenlegi állapot (`opensc4d` főág)
- **Kódbázis:** `opensc4D` (OpenSCAD C++ / Qt6 4D CAD fork, `-DENABLE_4D=ON --enable=4d`, futtatás Wayland alatt: `QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d`).
- **Kész funkciók:**
  - *Exact Slice-First* 4D motor (`Transform4d`, 6-síkú Givens-forgatások, `hypersphere`, `spherinder`, `duocylinder`, `polytope4`, `w_extrude`).
  - Háromnézetes GUI (`V1`: `H₁` 3D metszet, `V2`: `H₂` 3D metszet, `V3`: `P = H₁ ∩ H₂` 2D metszet interaktív eltolással, tükrözéssel és portál-átlépéssel).
  - `$t`-alapú 4D animáció és `--animate` + `ffmpeg` videóexport (`$h1_n`, `$h1_d`, `$h2_n`, `$h2_d`, `$v3_offset`, `$v3_source`, `$v3_crossover`, `$v3_flip`, `$movie_view`).
- **Jelenlegi ág és tartalom:** Minden eddigi eredmény, a két mintavideó (`examples/4D/movies/saturn_4d_journey.mp4`, `saturn_chase_elite.mp4`), a `NOTICE.md` és a `TODO-4D.md` be van olvasztva az `opensc4d` főágba.

---

## 3. Azonosított kinematikai és geometriai hiba (Következő azonnali feladat)
1. **A `-W` kijárat és az impulzus-folytonosság (`examples/4D/saturn_*.scad`):**
   - A Szaturnusz modellben az űrhajó a `+X` oldalról érkezik befelé (sebességvektor: `-e_x`) a közös `H₁ ∩ H₂` síkig (`x = 0, w = 0`), ahol `v = 0`-ra fékez.
   - Egyetlen folyamatos, irányváltás nélküli `90°`-os `XW` elfordulás (`-e_x → -e_w`) után a hajó orra és hajtóműve pontosan **`-W` irányba** néz.
   - A jelenlegi scriptekben a *Heaven* kijárata és bolygója a `+W` oldalon van, ami `t = 0.5`-nél fizikai lehetetlenséget (impulzus- és forgásirány-szakadást) okoz.
   - **Megoldás:** Mindhárom Szaturnusz-scriptben (`saturn_4d_rings.scad`, `saturn_gateway_journey.scad`, `saturn_chase_cam.scad`) a *Heaven* alagútját, a `"-> TITAN"` portálmembránt és a *Heaven* bolygót át kell helyezni a **`-W`** oldalra (`w = -4.4`), a kamerát pedig szingularitásmentesen együtt kell forgatni a hajóval.
2. **A `V3` zsanér-kihajtás (`crossOver`) általánosítása C++-ban (`PlaneCut4.h/.cc`, `HyperplaneDock.h/.cc`):**
   - Jelenleg `V3CutParams::effectiveOffset()` fixen a `+m` félterek (`+w` és `+x`) között hajtja ki a 2D metszősíkot (`offset > 0` → `H₂: +w`, `offset <= 0` → `H₁: +x`).
   - Ha a *Heaven* alagút a `-W` (`-m₂`) ágon van, vagy ha `H₂`-t átállítjuk a *Hell* (`45° XW`, `-m`) térre, akkor a zsanérnak a **`+m₁ ↔ -m₂`** vagy **`-m₁ ↔ -m₃`** ágakat kell összekötnie.
   - **Megoldás:** A `V3CutParams` és a `HyperplaneDock` kiegészítése egy explicit irányválasztóval (pl. `H1 branch: +m / -m` és `H2 branch: +m / -m`), hogy bármelyik portál-ágon zökkenőmentesen át lehessen csúsztatni a 2D metszősíkot.

---

## 4. Ütemterv a következő munkamenethez
1. **1. lépés (C++ V3 zsanér-irányok):** A `PlaneCut4` és `HyperplaneDock` kiegészítése a választható `+m / -m` portál-ágakkal + unit tesztek (`build-4d`).
2. **2. lépés (Szaturnusz scriptek + videók + README frissítése):** Mindhárom `.scad` script átállítása a `-W` oldalra, az új MP4 videók legenerálása és az `opensc4d` főág frissítése.
3. **3. lépés (Új nézetek tervezése):** Csak az előző két lépés lezárása után kezdjük el a `Window` menüből kapcsolható nézetek és az opcionális 4. nézet (`V4` / 3. tér `H₃`) architektúrájának megtervezését.
