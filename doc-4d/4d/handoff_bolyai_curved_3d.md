# Tudásátadó dokumentum: Bólyai-tér és 4D-ben görbült 3D hiperfelületek renderingje (opensc4D)

## 1. Munkamódszer és Kényszerszabályok (KÖTELEZŐ PROTOKOLL)
- **Kommunikáció és végrehajtás:** Itt magyarul tervezünk és gondolkodunk; az Antigravity CLI (`agy`) ügynöknek szigorúan angol nyelvű promptokat adunk.
- **Kredit- és hardvervédelem:**
  - C++ fordításnál szigorúan **`-j3`** kapcsolót használunk.
  - Mélyebb matematikai/C++ kísérleteknél külön feature branch-et nyitunk (`git checkout -b feature/...`), és lementjük a működő `build-4d/openscad` binárist.
  - A webes chat felület URL-szűrője miatt az URL-ek `/` jeleit `=` jellel helyettesítjük.

## 2. Jelenlegi alapállapot (`opensc4d` főág)
- Az **opensc4D** jelenleg **lapos euklideszi 3D hipersíkokkal** ($H: \mathbf{n}\cdot\mathbf{x} = d$) metszi el a 4D-s objektumokat (*Exact Slice-First* motor: `Slicer4`, `PlaneCut4`, `SliceEvaluator`), és az eredményt az OpenSCAD standard euklideszi $\mathbb{R}^3$ motorjaival (`Manifold`, `OpenCSG`, OpenGL) jeleníti meg.
- A `TODO-4D.md` 5. fejezetében már szerepel a következő nagy tudományos lépés igénye: **tetszőleges görbült 3D hiperfelületekkel vett metszés** és **nem-euklideszi (Bólyai–Lobacsevszkij) térgeometria**.

## 3. A jelen beszélgetés célja: Nem-euklideszi és görbült 3D tér-renderelő koncepciója
Vizsgáljuk meg és tervezzük meg, hogyan váltható ki vagy egészíthető ki a klasszikus euklideszi 3D metsző- és megjelenítőmotor:
1. **4D-be ágyazott görbült 3D hiperfelületek ($w = f(x,y,z)$ vagy implicit $F(x,y,z,w) = 0$):**
   - Hogyan tudunk egy 4D-s testet (pl. gravitációs potenciálgödörbe helyezett objektumokat vagy egyenes 4D fénysugarakat) egy **görbült 3D sokasággal** elmetszeni, és a metszetet visszavetíteni a megfigyelő lokális 3D koordináta-rendszerébe (így közvetlenül láthatóvá válik a tér görbülete által okozott fényelhajlás és torzulás).
2. **Bólyai–Lobacsevszkij (hiperbolikus) 3D tér renderingje:**
   - Milyen matematikai reprezentáció (Poincaré-gömbmodell, Klein-modell vagy hiperboloid-modell a Minkowski-4D térben!) illeszkedik legjobban az `opensc4D` 4D mátrixmotorjához.
   - Milyen hibrid megjelenítő-architektúra szükséges hozzá: finomított geodetikus háromszögháló (`Manifold::LevelSet` / adaptív felosztás) vagy egyedi GPU GLSL **geodetikus ray-marcher** (ahol a fénysugarak görbült pályán haladnak).
