# Tudásátadó dokumentum: opensc4D WebAssembly (WASM) & GitHub Pages Single Page App (Építészeti Terv)

## 1. Munkamódszer és Kényszerszabályok (KÖTELEZŐ PROTOKOLL)
- **Kommunikáció és végrehajtás:** Itt magyarul tervezünk és döntünk; az Antigravity CLI (`agy`) ügynöknek szigorúan tömör, angol nyelvű végrehajtó promptokat adunk.
- **Kredit- és hardvervédelem:**
  - `.scad`, webes (`HTML/JS/CSS`) és dokumentációs feladatokhoz tiszta **`Gemini Helium`** modellt használunk; mély C++ refaktorhoz **`Orchestrator (Carbon + Helium)`**-ot vagy **`Opus 5.5`**-öt. Itt az első kódátnézéshez, első implementációs skicchez az utóbbi a korábbiakban használt (egy megvalósíthatósági tanulmány és egy részletes terv erejéig). Utána Gemini modellek. A használt **`Opus 5.5`** beszélgetés már elkészített egy tervet, egy megvalósíthatósági tanulmányt és az implementáció nagy részét. Utána ezt Gemini modellekkel fejeztük be. Nézesd vele át, és tegyen egy peer review-t a meglévő kódbázison a megvalósíthatósági terv keretén belül és ezt vesse össze az eredeti terveivel, kritizálja, adjon javaslatot, ha kell a módosításra, de ne nyúljon bele semmiképp.
  - Minden helyi C++ fordításnál szigorúan **`-j3`** kapcsolót használunk (9 éves, 4 szálas gép kímélése miatt).
  - Tilos az alacsony szintű disassembly (`objdump`) és a felesleges teljes-repó átolvasás. Ez alól a szabály alól kimentett az **`Opus 5.5`** modell az első taskokban - lásd fenn.
  - A webes chat felület URL-szűrője miatt a válaszokban az URL-ek `/` jeleit `=` jellel helyettesítjük (vagy kerüljük a nyers `https` linkeket).

## 2. Jelenlegi alapállapot (`opensc4d` főág)
- **opensc4D** (OpenSCAD C++ / Qt6 4D CAD fork, `ENABLE_4D=ON`):
  - Kész *Exact Slice-First* 4D geometriai motor (`Transform4d`, `PolySet4`, `Slicer4`, `PlaneCut4`, `SliceEvaluator`, `hypersphere`, `spherinder`, `duocylinder`, `polytope4`, `w_extrude`).
  - A natív desktop GUI 3 nézetes elrendezése (`V1`, `V2`, `V3` + V3 impulzus-folytonos portál-csúszka + `$t`-alapú 4D animáció) **lezárt és végleges**.
  - Kész 4D minták: `examples/4D/saturn_4d_rings.scad`, `saturn_gateway_journey.scad`, `saturn_chase_cam.scad`, `subatomic_4d_atom.scad`, `tesseract_mvp.scad`.

## 3. A jelen beszélgetés célja: Szervermentes Webes Alkalmazás (GitHub Pages SPA)
A cél, hogy a kutatók, mérnökök és laikus érdeklődők telepítés és fordítás nélkül, közvetlenül a böngészőben (akár offline is, GitHub Pages-ről betöltve) tudják futtatni, szerkeszteni és vizsgálni az `opensc4D` modelleket.

**Kérem, dolgozz ki egy részletes, fázisokra bontott műszaki tervet (`doc-4d/web_wasm_plan.md`) és az első `agy` végrehajtó promptokat az alábbi felépítésre:**
1. **Headless `opensc4d.wasm` híd (Emscripten C++):** A meglévő 4D motor (`SliceEvaluator`, `PlaneCut4`, `updateFromFileContext`) becsomagolása egy Web Workerben futó WASM modulba (Qt6 nélkül), amely `.scad` forráskódból, `(H₁, H₂, V₃)` paraméterekből és `$t`-ből kiszámítja és visszaadja a `V1` és `V2` 3D háromszöghálóját (bináris pufferként) és a `V3` 2D metszetét (SVG/poligonként).
2. **3 nézetes Web UI (Single Page App):** Bal oldalt `.scad` kódszerkesztő + beépített mintaválasztó menü (Szaturnusz 3 világ, Tesszerakt, Atommodell); jobb oldalt 3 szinkronizált nézet (`V1`, `V2` Three.js-sel + `V3` 2D SVG vászon), élő `H₁`/`H₂`/`V₃` hipersík-csúszkák és `$t` lejátszó. Javasolt UI implementáció: dioxus - Rust-ban, ha lehet. Ugyanakkor legalább egy másik, általad javasolt, implementációs móddal hasonlítsd ezt össze.
3. **GitHub Pages & Offline PWA:** Statikus `docs/` vagy `gh-pages` publikálási folyamat, nulla szerverigénnyel.
