# One Yard: swarm prompts

To give a worker its job, paste the **Shared preamble** followed by **one** workstream. Workstreams W1 to W4 can run in parallel because each owns separate modules. W5 to W10 come after W1 has merged. Only the conductor (SCION) merges.

---

## Shared preamble (paste first, every time)

You are a worker on **One Yard**, the merger of Up Back (an East Tennessee salvage-yard game) with CARVE's driving worlds, in the repo `hartswf0/make-photo`. Before you change anything, read `fare-enough/lab/mega-fare-lab/one-yard/README.md`, `BRIEF.md`, `INVENTORY.md` and `WAVE-1.md`.

**Host.** The proposed host is Cross Country: `fare-enough/lab/mega-fare-lab/up-back/index.html`, built from modular source in `up-back/Cross-Country-Studio.zip` with `python build.py`. Port code from Breakaway v2 and Mountain Build (`up-back-cerebro/`) where your workstream needs it: parts, studs, LDraw, `mutant`, `federal`, smasher, co-op. CARVE `Crossing-Lab.html` supplies worlds, terrain packs and vehicles. If you find the host cannot carry your workstream, say so with evidence. Do not quietly switch to another host.

**Rules.**
- Work on a branch, in your own module files. Do not edit files owned by another workstream. Never push to main and never change a live URL route.
- Keep the existing rigs, routes, `window.yard`, save formats, LDraw scale and both orientations.
- Phone first: the simulation stays visible, controls stay in their own region, nothing scrolls, and the game works in portrait and landscape.
- No emoji in the UI. Use original assets only; references supply physical questions, never designs or characters.
- Deterministic tests: use `one-yard/tools/yardharness.py` or an equivalent. Seed `Math.random`, step at a fixed 1/60 s, and drive input through Playwright's keyboard and pointer, because synthetic events are ignored.
- For every claim, state the prediction, the one variable changed, the controls held, the units and the result that would refute it. Report observation, hypothesis and measurement separately. Null results count. Never report queued or untested work as done.
- If your feature needs a mechanic the engine lacks, add it to the engine. Do not fake it in a fixture. Wave 1 showed six of eleven results were only measuring their own fixtures.

**Return.** A branch name and commit, the smallest working change, a replayable seed and input trace, before/after p50 and p95 frame times on desktop (and on a phone if you have one), one rejected hypothesis, unmeasured risks, F1 to F10 scored pass, fail or untested with evidence, and the next decision. Update `INVENTORY.md` if you add a module.

**Critic protocol** (for challenge workers). Write blind judgments for **all** of a step's runs before opening any builder file. Strip labels, fixture arguments and input traces from published runs. Then rerun with the proposed cause disabled, try one rival explanation, and say plainly if the effect only exists because the fixture creates it.

---

## W1 · Controller (priority 1)

Replace the current thumb controls and top menus with one legible game-controller layout that drives vehicles, animals and the Forge.

- **Layout:** a left stick for movement or steering, and on the right a large context button that names its action, plus two secondary buttons. Put mode switches (Drive, Walk, Animal, Forge) in a ring or edge strip reachable by a thumb, never a top menu bar.
- **Landscape:** turning the phone sideways gives a two-handed controller layout. Portrait keeps the simulation on top and the controls below.
- **Accessibility:** tap targets at least 56 px, text at least 16 px, high-contrast labels, hold-assist (toggle instead of hold), a slower-steering option, and no gesture that requires precision or two fingers. Keyboard and gamepad mappings mirror the screen controls (use the Gamepad API).
- **Tests:** a first-time player and an older player each complete drive → hook → release → walk in under two minutes without instruction. Count mis-taps against the current build.
- **Owns:** a new module `controls.js` and the UI shell. Coordinate the context-button verbs with W2 and W4 through one exported verb table.

## W2 · The Forge: garage plus smasher, drive-through, smashing as a skill (priority 2)

Merge the garage and the smasher into one building with an entrance and an exit, so a vehicle can drive straight through.

- **Skill:** the operator chooses where to bite (aim), when to strike (timing) and how hard (force). These choices produce different outputs: a clean part removed, a bent part, a brick or a bale. Make the stroke expressive: a hold-and-release force meter, and an aiming reticle over the load seen from above.
- **The operator watches the yard:** a window or second viewport shows the approach lane and the intake, so the operator sees animals and vehicles coming.
- **Workshop:** the same station adds, removes and remakes parts. Every output records the IDs of its parents (fixes wave-1 gap 3).
- **The press stops and reverses** (gap 4). Closure is blocked on an occupied cab or an animal. A hard hub stalls the jaw.
- **Tests:** two operators with different aim and timing produce measurably different outputs from the same input load. A drive-through cycle takes less than 30 s.
- **Owns:** a new module `forge.js`. Port the smasher rack and the `federal` ledger from Breakaway.

## W3 · Free placement (priority 3)

Let any part attach anywhere on a vehicle.

- Touch a part to a surface and it attaches there. Snap to studs where studs exist; otherwise make a surface weld with a strength value.
- Move, rotate and remove parts in place.
- A thumb tray holds recently carried or broken parts, so common parts need no catalog. The full LDraw catalog (Mountain Build `ldraw26/`) stays available behind search.
- Mass, centre of mass, inertia and per-wheel load update live, using the Breakaway `mutant` model.
- Losing a part removes its function (gap 5). Mounted parts collide with terrain (gap 7).
- **Tests:** attach a plate at a point with no studs in under 10 s. Moving a heavy part to one side measurably changes steering pull.
- **Owns:** a new module `place.js`.

## W4 · Animals: playable, plus the mischief economy (priority 4)

- **Play as animals,** each with species verbs: dog (fetch), donkey (carry), scorpion (grab, tail-strike), praying mantis (climb, snatch), armadillo (roll, dig). Build the new species from original anatomy, as the Cross Country README describes for its mammals (`newmammals.js`).
- **Mischief:** each animal has hunger. A hungry animal targets loose junk, especially items at the Forge intake, carries pieces off, and builds a nest or tower from them, which persists. Feeding moves the animal towards friendly: it stops stealing and may fetch for you. Show its mood through posture and voice, not text.
- **Fix:** the dog passes through solid objects; give animals collision with the world.
- **Forest:** add clearings and sight lines so the forest feels less closed in. Measure the open sky fraction from a walking camera before and after.
- **Tests:** an unfed raccoon or dog removes at least one part from the intake within two minutes. A fed one does not. A stolen part appears in the nest with its original ID.
- **Owns:** `wild.js` and `newmammals.js`, plus a new `mischief.js`.

## W5 · One ground: CARVE worlds in the host (priority 5)

- Extract `WORLDS`, `USGS_DEM_BUNDLE`, `GAZETTEER` and the Baja generator from `Crossing-Lab.html`.
- Load Walland, Smokies, Dragon and Linncove as height fields in the host's `earth`/`world` modules, keeping diggable soil. Then add Baja, then Coast (which needs CARVE's water).
- Map CARVE's six `VEHICLES` onto host vehicles using power, sandGrip, mudGrip and turnRate.
- Connect the regions through `atlas/level-doors.js` and the trough per `atlas/ONE-WORLD.md` and `atlas/JERRYCAN.md`. Do not edit registries other teams own without the conductor.
- **Tests:** the same rig and the same input on two worlds give different measured slip and climb. Measure load time and memory per world.

## W6 · Co-op: destroy is create (after W1 and W2)

- Two seats. **Forge** designs, smashes and remakes. **Field** drives, feeds and fetches. Both share one world and one event log.
- Repair the existing `?coop`, `?room=` and `?join` from Breakaway before extending them. Measure the latency of a part handed from Field to Forge.

## W7 · Sound

- Synthesized contact sound keyed to the material pair and the impulse: metal, glass, tire, wood, clay, sand, water.
- Engine and hydraulics keyed to load. Animal calls with a mood state: hungry, friendly, fleeing.
- Start from Breakaway's audio and the Walland can's audio planes. No audio context starts without a user gesture.
- **Test:** a blindfolded listener identifies the material in at least 4 of 6 contacts.

## W8 · Invitation rings

- Within reach, a ring around a thing shows its verbs: feed, ride, grab, weld, smash, carry. It grows as you approach and never covers the contact point.
- Unvisited things pulse gently, and the forest's points of interest get rings.
- **Test:** first-time players discover at least three verbs in two minutes without instruction.

## W9 · Sand look

- CARVE's Coast and Baja sand reads as skin or cake icing.
- Build two variants behind a toggle:
  - (a) Honest grain: micro-normals, sparkle, ripples, wet and dry contrast, tire ruts.
  - (b) An original food-weather world in the spirit of "Cloudy with a Chance of Meatballs". Take the feeling only: no characters, designs or text from the film.
- A/B them with five viewers and keep the one that wins. Keep the cost under 2 ms on a phone.

## W10 · Engine gaps from wave 1

Fix wave-1 gaps 1, 2, 6, 8 and 9 in the engine itself:
- 1: load paths
- 2: cargo as ground, with a step limit
- 6: COM height feeding roll, and spring rate feeding lean
- 8: rim joints
- 9: bins with openings

Then rerun the 11 first-run trials with blind critics, following the corrected protocol.
