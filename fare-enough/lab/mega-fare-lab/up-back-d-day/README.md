# Upback D-Day

A landing game in two halves. Up Back's crew arrives by boat.

1. **Low tide, no clock.** Land the first boats, clear lanes with the crocodile, move sand and iron, or sink a boat as a breakwater. A drowned or overturned beast is put back on the track at no cost.
2. **The run.** Sound the horn, load the two remaining boats, then get a generator, a griddle, six yard points, a beast and six people above the tide line in three and a half minutes. Iron crosses and stakes open hulls. A lost run restarts from the horn with your preparation kept.

**Break and build.** Hard hits, the crocodile's bite and air bottles tear pieces off boats, beasts, the bus, wrecks and beach iron. Tap a loose piece, then tap where it goes: sand, a boat, a beast or another piece. Turn rotates it, Drop lets it go, Pop sets off air bottles. A piece standing in the yard counts double.

Play: https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/up-back-d-day/ (one file, no network calls). Options: `?seed=7`, `?play` (skip the cards), `?quality=0..2`, `?sea=js`.

## For the next person or AI
1. Read `CONTRACT.md`: axes, units, interfaces, events, budgets. Then `src/core.js`.
2. One file per part, all on the global `D`, loaded in the order of `src/manifest.json`.

| File | Part |
|---|---|
| core.js | bodies, contact, decks, fixed step, seeded randomness |
| sea.js, sea-wasm.js | shallow-water sea (C source `tools/sea.c`, build with `tools/build-sea.cjs`) |
| beach.js, props.js | sand that keeps marks, obstacles, cargo |
| hull.js, craft.js | buoyancy, propeller, flooding, grounding, ramp, autopilot |
| bodies.js | crew: planted feet, wading, carrying, swimming |
| rope.js, beasts.js, animals.js | winch, Croc, Tusk, Duck, donkey, dog, raccoons |
| view.js, sea-view.js, spray.js | light, water surface, spray |
| helm.js, camera.js, style.css | thumb controls, HUD, cameras, tags |
| sound.js | everything synthesised |
| bits.js | tearing pieces off, air bottles, placing and welding pieces |
| director.js | waves, loading, goal, next tide on the same beach |

3. `node tools/build.mjs` writes `index.html`. `node tools/bots.cjs 8` plays each beach twice, prepared and unprepared, and prints both results. `node tools/trace.cjs 1 130 10` prints who is where. `tools/shot.py` takes phone screenshots. `tools/test-*` are per part.
4. Same seed and same inputs give the same result. Never use Date.now, performance.now or Math.random in simulation code.

Rule of the world: what breaks is iron, never a body.

`PROMPTS.md` is the prompt swarm this was built from. `node tools/monkey.cjs 2` plays at random and looks for errors.

## State on 22 December 2026
Checked in Node or in a headless browser: a panel over a torn boat side stops the leak; a tyre on a bare hub restores the crocodile's steering; a row of panels in the surf cuts the cross-shore flow behind it by about 85%. A random-input run on one beach found no errors.
Balance is not proven. The autopilots do not build, and all six runs played after breaking and building were added were lost.
Not built: the sheds behind the beach do not break, and boat ramps do not tear off.
Not checked: speed on any real phone, iPhone Safari, how the sound is to listen to, and any human playtest.
