# Upback D-Day

A landing game in two halves. Up Back's crew arrives by boat.

1. **Low tide, no clock.** Land the first boats, clear lanes with the crocodile, move sand and iron, or sink a boat as a breakwater. A drowned or overturned beast is put back on the track at no cost.
2. **The run.** Sound the horn, load the two remaining boats, then get a generator, a griddle, five stores, a beast and six people above the tide line in three and a half minutes. Iron crosses and stakes open hulls. A lost run restarts from the horn with your preparation kept.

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
| director.js | waves, loading, goal, next tide on the same beach |

3. `node tools/build.mjs` writes `index.html`. `node tools/bots.cjs 8` plays each beach twice, prepared and unprepared, and prints both results. `node tools/trace.cjs 1 130 10` prints who is where. `tools/shot.py` takes phone screenshots. `tools/test-*` are per part.
4. Same seed and same inputs give the same result. Never use Date.now, performance.now or Math.random in simulation code.

Rule of the world: what breaks is iron, never a body.

`PROMPTS.md` is the prompt swarm this was built from. `node tools/monkey.cjs 2` plays at random and looks for errors.

## State on 22 December 2026
Fifteen beaches, each played twice by autopilots: 12 wins when the crocodile cleared for 110 s first, 7 when it was parked. That is encouraging, not proof. The same change opened 29 hull holes against 36.
Delay from a control to a visible response: boat helm 117 ms, person 117 ms. An 8 t boat takes about 0.7 s to move 10 cm from rest.
Not checked: speed on any real phone, iPhone Safari, how the sound is to listen to, and any human playtest.
