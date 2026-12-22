# Upback D-Day

A five-minute landing game. Up Back's crew arrives by boat. Three waves of craft bring crew, animals and salvage beasts through surf onto a scrap-covered beach while the tide rises. Get a generator, a griddle, five stores, a beast and six people above the tide line.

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

3. `node tools/build.mjs` writes `index.html`. `node tools/bots.cjs 2` plays whole games in Node. `node tools/trace.cjs 1 130 10` prints who is where. `tools/shot.py` takes phone screenshots. `tools/test-*` are per part.
4. Same seed and same inputs give the same result. Never use Date.now, performance.now or Math.random in simulation code.

Rule of the world: what breaks is iron, never a body.

`PROMPTS.md` is the prompt swarm this was built from.

## State on 22 December 2026
Checked: full games by bots, random-input games, real taps in desktop Chrome at phone sizes. Unattended, the crew wins about one game in three.
Not checked: speed on any real phone, iPhone Safari, and how the sound is to listen to.
Known weak: a sunk craft calms the water behind it, but seldom helps the next craft land. `tools/test-craft.cjs` is slow and did not finish on its last run.
