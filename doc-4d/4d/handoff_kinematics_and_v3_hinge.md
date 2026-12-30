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
3. **Git ágkezelés és fordítási szabályok:**
   - A `master` ág tiszta marad az upstream OpenSCAD követéséhez.
   - A fő fejlesztési ág az **`opensc4d`** (alapértelmezett branch a GitHubon).
   - Nagyobb C++ kísérletek előtt külön feature branch-et nyitunk (pl. `feature/...`) és lementjük a működő binárist (`build-4d/openscad.prev`).
   - **Fordítási szabály (`-j3`):** A memóriaigényes CGAL/Manifold C++ template-fordítások miatt a standard fordítási parancs `-j3` (`cmake --build build-4d -j3`).
   - **Upstream Merge irányelv:** Maradunk a jelenlegi stabil `opensc4d` alapon; nem kényszerítünk felesleges upstream OpenSCAD beolvasztást (ha később mégis szükséges, kizárólag eldobható `test-upstream-merge` ágon tesztelve).
4. **Kimeneti formázási szabály (Chat felület URL- és zárójelszűrő):**
   - A webes chat felület biztonsági szűrője hajlamos levágni az URL-ek elérési útját a `/` jeleknél, illetve esetenként szűri a `[]` szögletes zárójeleket.
   - Ha URL-t kell megadni a chatben, a `/` jeleket `=` jellel helyettesítjük (amelyet a felhasználó egy gyors keresés-cserével visszaállít), a `.scad` és C++ kódokat pedig közvetlenül az Antigravity (`agy`) ügynökkel íratjuk a lemezre.

---

## 2. Projekt és lezárt mérföldkövek (`opensc4d` főág — COMPLETED)
- **Kódbázis:** `opensc4D` (OpenSCAD C++ / Qt6 4D CAD fork, `-DENABLE_4D=ON --enable=4d`, futtatás Wayland alatt: `QT_QPA_PLATFORM=xcb ./build-4d/openscad --enable=4d`).
- **Alaprendszer (COMPLETED):**
  - *Exact Slice-First* 4D motor (`Transform4d`, 6-síkú Givens-forgatások, `hypersphere`, `spherinder`, `duocylinder`, `polytope4`, `w_extrude`).
  - `$t`-alapú 4D animáció és `--animate` + `ffmpeg` videóexport (`$h1_n`, `$h1_d`, `$h2_n`, `$h2_d`, `$v3_offset`, `$v3_source`, `$v3_crossover`, `$v3_entry_branch`, `$v3_flip`, `$movie_view`).
- **4D Kinematikai Folytonosság (`examples/4D/saturn_*.scad` — COMPLETED):**
  - Heaven hatszögletű kijárati aknája, a tükrözésmentes `"-> TITAN"` portálzáró fal (`w ≈ -0.23`) és a Heaven bolygó (`w = -4.4`) a **`-W`** oldalra helyezve (`saturn_4d_rings.scad`, `saturn_gateway_journey.scad`, `saturn_chase_cam.scad`).
  - Monoton `+90°` `XW` elfordulás (`-e_x -> -e_w`) impulzusmomentum-szakadás és irányváltás nélkül.
  - Gimbal-lock- és tükröződésmentes, a hajóval együtt forgó *Elite*-stílusú kamera a `saturn_chase_cam.scad`-ban.
  - Fix, statikus `P = H₁ ∩ H₂` (`offset = 0`, `$v3_source = "h1"`, `$v3_crossover = false`, `$v3_flip = false`) metszősík a `saturn_gateway_journey.scad` `V3` nézetében.
- **C++ `V3CutParams` Impulzusmomentum-zsanér (`PlaneCut4`, `HyperplaneDock`, `MainWindow` — COMPLETED):**
  - `entryBranch` (`s₁ ∈ {+1, -1}`) és automatikusan levezetett `exitBranch(h1, h2)` (`s₂ = -s₁ · sign((n₂ · E₁m₁)(n₁ · E₂m₂))`) megvalósítva; `$v3_entry_branch` támogatás hozzáadva.
  - A `HyperplaneDock` egyszerűsítve egyetlen **`Entry branch (H₁): (+m / -m)`** választóra és élő **`→ +m` / `→ -m`** `H₂` kilépési ág státuszkijelzésre.
  - Minden `[4d]` unit teszt 100%-ban átment (`QT_QPA_PLATFORM=offscreen ./build-4d/OpenSCADUnitTests "[4d]"`: **23 988 ellenőrzés / 31 teszteset**).
- **Végleges 3 nézetes architektúra (`V1`, `V2`, `V3` — COMPLETED):**
  - Architektúra-döntésként rögzítve, hogy a **3 nézetes elrendezés (`V1: H₁`, `V2: H₂`, `V3: P = H₁ ∩ H₂`) végleges és optimális** — **nem adunk hozzá 4. nézetet (`V4`)**.
- **Dokumentáció, `-j3` szabály, Upstream irányelv és MP4/GIF videók (`README.md`, `examples/4D/movies/` — COMPLETED):**
  - `README.md` linkek, billentyűzet-elírások és technikai leírások javítva (20/20 lokális hivatkozás és médiafájl ellenőrizve).
  - `-j3` fordítási szabály, upstream merge irányelv (stabil `opensc4d` alapon maradás), valamint a frissített MP4 és mini GIF videók (`examples/4D/movies/saturn_4d_journey.mp4`, `saturn_chase_elite.mp4`, `*_mini.gif`) rögzítve.

---

## 3. Következő azonnali fókusz: 4D Fizikai és Kozmológiai Modellek (`TODO-4D.md`)
A motor, a kinematikai folytonosság és a `V3` zsanér lezárásával a következő munkamenet fókusza új **4D fizikai és kozmológiai `.scad` modellek** tervezése és szimulálása a `TODO-4D.md` alapján:

1. **Gravitációs fényelhajlás és 4D téridő-tölcsérek:**
   - 4D gravitációs potenciál-tölcsérek, görbült térbeli horizont-észlelés és fényút-elhajlás vizsgálata és animálása `$t`-vel.
2. **Többlevelű 3D univerzum („Kozmikus Bokor”) és Szupernóva-genezis:**
   - Egymást metsző 3D „levelek” modellezése ≥4D térben, a metszéspontokban felhalmozódó 4D hipergömb buborékokkal.
   - Szupernóva-átszakadás / fekete lyuk beáramlás modellezése, amely egy új 3D levélbe lépve lokális ősrobbanásként (*genesis*) jelenik meg.
3. **Pulzáló 4D szubatomi struktúrák:**
   - Az `examples/4D/subatomic_4d_atom.scad` prototípus továbbfejlesztése kvarkszerű 4D belső alkomponensekkel és az `XW`/`YW` síkokon át forgó állóhullámú elektronhéjakkal.
