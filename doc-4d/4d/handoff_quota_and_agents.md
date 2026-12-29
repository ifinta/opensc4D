# Tudásátadó dokumentum: AI Ügynök- és Kreditoptimalizálás (opensc4D projekt)

## 1. Projekt és környezeti háttér
- **Projekt:** `opensc4D` — az OpenSCAD C++ kódbázisának 4D CAD forkja (Debian Trixie, Qt6, CMake, Manifold, CGAL, OpenCSG, Clipper2).
- **Eszköz:** Antigravity CLI (`agy`) Google AI Pro előfizetéssel (25 USD/hó), ahol **két külön kvótacsoport** van (5 órás és heti limitekkel):
  1. **Gemini csoport:** Orchestrator (Carbon + Helium), Gemini Carbon, Gemini Helium.
  2. **Claude / GPT csoport:** Claude Opus 5.5, Claude Sonnet 5.5.
- **Session-kezelés:** A munkamenetek a `~/.gemini/antigravity-cli/brain/<session-id>/` mappában tárolódnak, és az `agy --conversation=<session-id>` (vagy `-c`) kapcsolóval folytathatók.

## 2. Tapasztalatok és azonosított problémák
- **Deep-reasoning modellek (Opus 5.5, Gemini Carbon) túlgondolása:** Korlátozás nélkül hajlamosak végtelen "nyúlüregbe" merülni (pl. gépi kódú `objdump` disassembly elemzés egy C++ destruktor-hiba miatt), ami rengeteg tokent éget el anélkül, hogy írásos nyomot vagy látható kódot hagyna maga után.
- **Kivitelező modellek (Gemini Helium, Orchestrator Carbon+Helium):** Ha kapnak egy tiszta építészeti tervet (`docs/4d/opensc4D_architecture_plan.md`), gyorsan, célratörően írják a C++ kódot és a Catch2 teszteket.
- **Kockázat:** A heti keret szűkös; ha egy ügynök megakad vagy túl nagy falatot kap egyszerre (pl. egyszerre hibajavítás és több ezer soros GUI refaktor), aránytalanul sokat fogyaszt.

## 3. A következő beszélgetés célja
Segíts kidolgozni egy **szabályrendszert és munkafolyamat-protokollt** az Antigravity CLI (`agy`) használatához, amely tartalmazza:
1. **Prompt-korlátokat (Guardrails):** Hogyan tiltsuk meg az ügynöknek az alacsony szintű/végtelen nyomozást (`objdump`, teljes repó újraolvasása), és hogyan kényszerítsük ki, hogy 2 sikertelen fordítás/teszt után álljon meg és kérdezzen.
2. **Kötelező nyomhagyást (Checkpointing):** Minden lépés előtt 3 mondatos helyzetjelentés, minden lépés végén egy `docs/4d/progress.md` napló frissítése, hogy félbeszakadás esetén se vesszen el a tudás.
3. **Feladat-darabolást és modellválasztást:** Mikor érdemes visszatölteni a régi Opus 5.5 munkamenetet (`--conversation=...`), mikor használjunk Orchestratort, és mikor tiszta Heliumot, hogy a havi keretből a legtöbb mérnöki eredmény szülessen.
