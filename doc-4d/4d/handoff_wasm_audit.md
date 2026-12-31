# Tudásátadó dokumentum: Meglévő WASM / Emscripten infrastruktúra felmérése (opensc4D)

## 1. Munkamódszer és Kényszerszabályok (KÖTELEZŐ PROTOKOLL)
- **Kommunikáció és végrehajtás:** Itt magyarul tervezünk; az Antigravity CLI (`agy`) ügynöknek szigorúan angol nyelvű, célzott promptokat adunk.
- **Kredit- és hardvervédelem:**
  - Felmérő és dokumentációs lépésekhez tiszta **`Gemini Helium`** modellt használunk (minimális kvótafogyasztás).
  - C++ fordításnál szigorúan **`-j3`** kapcsolót használunk.
  - A webes chat felület URL-szűrője miatt a válaszokban az URL-ek `/` jeleit `=` jellel helyettesítjük.

## 2. Jelenlegi alapállapot (`opensc4d` főág)
- Az **opensc4D** repó az OpenSCAD egy 2025/2026-os állapotából forkolt kódbázisán alapul, amelyben már benne vannak az upstream OpenSCAD WebAssembly (`scripts/wasm-base-docker-run.sh`, `CMakeLists.txt` `WASM` opciók) előkészületei, valamint a mi teljes `#ifdef ENABLE_4D` C++ motorunk (`src/geometry/four/`, `src/core/Node4.*`).
- A natív Qt6 3 nézetes felület kész és lezárt; a következő cél a böngészőben (GitHub Pages-en) futó, szervermentes 4D demó és szerkesztő elkészítése.

## 3. A jelen beszélgetés célja: Gyors READ-ONLY felmérés és próba-build terv
Mielőtt bármilyen új kódot írnánk, mérjük fel pontosan, mi van már meg a repóban és a helyi Debian Trixie gépen a WASM fordításhoz:
1. Készíts egy **szigorúan READ-ONLY `agy` promptot**, amely átvizsgálja a repóban lévő WASM-rel kapcsolatos fájlokat (`CMakeLists.txt` WASM blokkjai, `scripts/wasm*`, `src/openscad_wasm.cc` vagy `src/openscad.cc` emscripten belépési pontjai) és ellenőrzi, telepítve van-e az `emcc` (Emscripten SDK) a gépen.
2. A felmérés eredménye alapján döntsük el, hogy natív `emsdk`-val vagy Dockerrel, és pontosan milyen CMake kapcsolókkal (`-DENABLE_4D=ON`) tudjuk lefordítani az első működő `opensc4d.wasm` modult.
