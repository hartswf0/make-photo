# One Turn

[**Open the index**](https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/one-turn/) · [Seven mechanisms](./#models) · [17 contact replays](./#trials) · [Archive and tools](./#archive)

[Orbit 08 · LEGO workshop](shell/) · [Motor mount](shell/#guard-20-drive) · [Spiral](shell/#coil-20) · [Escape replay](shell/#seam-19) · [Design files](shell/Orbit-08.zip) · [Bench notes](shell/BUILD.md)

Seven LDraw studies. The raised-wall dispenser uses 743 references, including a pinned 21980 and a two-stage reduction. Compare 30-ball contact replays with the short wall. Physical reliability is open.

[Orbit 07 · Shell feeder](shell/lab.html) · [Drive](shell/lab.html#shell-20-motor) · [Contact tests](shell/lab.html#shell-20-run) · [Funnel STL](shell/Shell-23.stl) · [Test notes](shell/README.md)

A 23 mm spiral lane, timed stops and a 45° wheel feed a removable tray. Compare five alternative mechanisms. Custom geometry and prescribed motion. Physical performance remains open.

[Motorized Orbit 06 · 613 pieces](orbit/) · [Split feed](orbit/#fix) · [19 mm failure](orbit/#jam) · [20 mm failure](orbit/#wall) · [30 emotions](orbit/#balls) · [Loading card](orbit/Load.html) · [Film](orbit/Orbit.mp4) · [Build](orbit/BUILD.md) · [Inventory](orbit/Orbit.csv) · [LDraw](orbit/Orbit.mpd) · [Controller](orbit/index_once.py) · [Test records](orbit/Trials.json) · [Kit](orbit/Orbit.zip)

Six short stacks of five replace three tall stacks of ten. A wider two-pocket wheel and six curved ramps feed a right-hand tray. With friction set to 0.32, 19 mm, 20 mm and alternating loads each delivered 30 singles in 30 simulated turns. The tray was cleared between turns. Physical performance remains untested. Nonclinical prototype.

[Compact Rise · 125 pieces](bench/?m=Rise) · [Orbit · 127 pieces](bench/?m=Orbit) · [Comparison video](bench/One-Turn-Bench.mp4) · [Build notes](bench/BUILD.md) · [Full kit and source](bench/One-Turn-Kit.zip)

These hand-operated prototypes use 18.5 mm test spheres. The 300 simulated exits per machine used repeated fills of three for Rise and six for Orbit. Physical testing remains open.

[Rise 300 · Gear comparison](atlas/) · [Camera](atlas/phone.html) · [Motor bench](atlas/hardware.html) · [Flow and load](atlas/tests.html) · [Source](atlas/Rise.zip)

[Emotion Gumball](kiosk/) · [Phone mirror](kiosk/phone.html) · [Cabinet tests](kiosk/README.md)

[Powered 300 · Rise and Wheel](powered/) · [Test record and limits](powered/README.md) · [Both MPDs and source](powered/Powered.zip)

[INDEX 01 · Motor test stand](stand/) · [Mechanical checks](stand/guide.html) · [Bench.zip](stand/Bench.zip)

[Compare the six loose-stock and cartridge studies](field/) · [Test methods and files](field/README.md)

[Download the additional models and simulations](Contenders.zip). Extract alongside the original One-Turn folder and open field/ from a local HTTP server.

[Relay · Watch the two-stop lane](scout/) · [Pressure and flow](scout/#tests) · [Drawings and film](scout/#sources) · [Swarm prompt](scout/Leonidas-Relay.md) · [Reproduce the tests](scout/README.md)

The Relay bench tests a separate outlet and controlled arrivals. Upstream pickup, actuator, sensing and physical delivery remain open.

**A prompt is a design hypothesis. Count what comes out.**

[Watch the LDraw machines](viewer.html) · [Open the earlier arena](trials.html) · [Give the order](Leonidas.md) · [Inspect the prompt comparison](Replication.md) · [Phone](motor/phone.html)

A LEGO Technic Gumball Emotion Machine with a nominal 300-ball reserve. The behavior to breed is one ball per intentional request, followed by successful reloading. A visitor can choose a feeling or skip. The phone changes its own rhythm and never sends an emotion label. Inspired by [GEM](https://gumball-emotion-machine.webflow.io/), the visitor controls disclosure.

**Status** · Engineering prototype. No physical builds, radio tests or real vends have been verified. Use inert test balls. The electrical controls and moving parts require a guarded supervised bench. The installation has no food-contact qualification. The 300-ball load describes storage and simulation. Continuous 300-vend performance remains unsolved.

## Flow and drive tests

[Watch the unprimed test](viewer.html?flow&xray) · [See the scorecard](flow/index.html) · [Reproduce the selection](flow/method.md)

**Hold the powered build.** The S1 motor housing has gaps above both cradle rails. The original and bred drawers both starve in unprimed simulations. Neither passes the mechanical checks. The wider open outlets have no meter. The earlier staged view demonstrates the mechanism with balls already in place.

## LDraw viewer

The four [LDraw assemblies](ldraw/parts.html) have distinct first-turn replays. G and R are exploratory brick mechanisms. The phone firmware and fabricated L285 dimensions below belong to the earlier trials. Match hardware before trying any motion.

## Earlier engineering trials

Start with the L285 gate cassette alone, then try L264 with a removable steep hopper and side paddle. This separates a metering failure from an empty throat. Print [the 1:1 cartridge pattern](gate/Gate-Core.svg) at actual size. Verify the 50 mm bar before cutting. A Technic Hub 88012, two 88013 motors, two rack drives and a 45605 sensor operate the nominal gate pair. The optional paddle adds a third motor. The 18 mm throat, 2 mm shutters, transparent reservoir and mount interfaces need fabrication. Protect against a full dump on power loss. Motor braking cannot close an open shutter.

| Route | Build | Motion study | Program and setup |
|---|---|---|---|
| L285 • passive feed | [Fabricated core and Technic drive](gate/Build.md) | [GLB](gate/gates.glb) · [Sand3D](gate/CAD.md) | [Two gates](motor/gates.md) |
| L264 / L216 / L192 • powered paddle | [Three feed variants](gate/Variants.md) | [65°](gate/L264.glb) · [55°](gate/L216.glb) · [45°](gate/L192.glb) | [Three motors](motor/stirred.md) |
| S1 • LEGO core | [159 parts](build/Assembly.html) · [Steps](build/Bench.md) | [Three positions](sand/sheet.svg) · [GLB](sand/machine.glb) | [Crank](motor/setup.md) |
| D6 • five-plate drawer | [168 parts](build/D6.html) · [Parts](build/D6-Core.csv) | [GLB](sand/d6.glb) · [Limits](sand/D6.md) | Crank plus a separate mechanical stir drive |

The phone uses Web Bluetooth on Android Chrome over HTTPS. Match firmware to the fitted drive. Do not try the 360° crank program on a gate rack. Manual homing, a current ticket, a heartbeat and a clean sensor transition are required. Inspect the actual catch cup. Two touching balls can produce one sensor pulse. [Trial sheet](build/Trials.csv)

## How this run worked

Six specialists investigated [video and build references](film.md), [packing patterns](patterns.md), product construction, CAD, control and verification. Three of them bred branch-specific task and mutation prompts after reading training traces. Six additional blind designers executed two prose prompts. The swarm produced 300 unique tested configurations using six seeds, 24 selected agent rewrites and 270 rule-generated descendants. This count excludes exploratory screens and follow-up checks. Each machine has a parent record or seed designation. A donor is the available source, and the reason field shows which settings actually changed. Some mutations changed only the parent.

The arena compiles six explicit fields in P. In M, Strategy chooses an operation. Browser crossover selects the higher-scoring parent, proposes a local child, tests it on five cases and keeps both outcomes visible. Untagged mutation text defaults to repair. The [separate model harness](evolve.md) generates and executes the prose, including hypermutation, with a user-configured compatible endpoint. The published tournament did not invoke that paid API. The [Promptbreeder paper](https://arxiv.org/abs/2309.16797) motivates this separation.

| Evidence | Observed result |
|---|---|
| [Training](campaign.json) | 300 × 5 runs. 35 machines achieved five clean exits. L285 led at 49.756 out of 50. |
| Held-out screens | The first three seeds and top three per family faced three extra conditions. L285 cleared two of three. High grip produced excessive overlap. |
| [Independent prompt execution](Replication.md) | The plain brief and the reverse-engineered gate brief each produced a single unique design across three agents per arm. Those designs cleared 3 and 8 of 12 new loads respectively. |
| [Endurance](series.json) | Reuse the same balls after each command. L264 cleared 10/10 small-ball requests, 2 before failure on a 16-ball load, and 4 before failure with 300 balls. L216 cleared 8, 8 and 3 respectively. |
| [Drive profile](motor/profile.txt) | A separate acceleration model gave L285 nine clean first turns at a 96 ms delay. High grip pinched at 97 ms. At 360 Hz a simulation step lasts 2.78 ms. Treat sensitivity to this substep offset as numerical and mechanical uncertainty. |
| [Stirred drive](motor/stirred-profile.txt) | L264 at 96 ms gave eight clean first turns and a large-ball pinch. Idealized motion and acceleration-limited motion disagree. |
| Physical qualification | Zero verified cycles. No winner is ready to dispense food or operate unattended. |

## Scoring and limits

Rapier integrates rigid spheres under 9,810 mm/s² gravity at 360 Hz. Each trial begins with 0.7 s settling, 2.4 s prescribed motion and 0.35 s observation. A ball is counted once when its center first crosses 30 mm below the floor inside the exit region. A leak precedes a request or crosses outside the region. Contact overlap above 1 mm near the meter for four successive steps flags a pinch. This proxy can miss a real jam or flag numerical error. A missed crossing alone cannot prove a bridge. The trial uses a simplified neck and mouth, kinematic drives, nominal friction, no compliant parts and no torque, current or vane model. Some cases preload the throat. The 300-ball test begins with two balls there and 298 above for L285. The CAD spheres are static fit gauges.

One clean exit earns 10. A miss earns zero. A pinch or blocked outlet costs 6, a double costs 12 and a leak costs 18. Subtract 0.2 per mm of peak overlap, capped at 4 mm per case. The five training cases are a queue, two one-move neighbors, small and large stock. The three withheld cases are one ball, an offset load and high grip. The simulator can continue after a fault for diagnosis. The hardware latches a fault instead.

## Reproduce

The ZIP contains all runtime assets. Extract it and serve this directory with a local HTTP server. For example, run the first command and open [localhost](http://localhost:8080/). Use a WebGL2 browser. The phone controller needs its own secure origin when used remotely.

```sh
python3 -m http.server 8080
```

Node 22+ and Python 3 run the local checks. The CAD and phone testing environments have separate dependencies described in their guides. Running the campaigns replaces the corresponding local JSON reports.

```sh
npm ci
node evolve.mjs --self-test
node campaign.mjs
node replicate.mjs
node endurance.mjs
node series.mjs
node motor/check_profile.mjs
node motor/check_stir.mjs
python3 rattle/test.py --hub
python3 motor/test_hub.py
python3 motor/test_gates.py
python3 motor/test_stirred.py
```

[Rattle](rattle/README.md) expresses integer guards for one acknowledged cycle and closed-pocket fit. Generated JavaScript and Python passed differential cases. Native compilation and AnTT proofs are pending. The [Sand3D](sand/README.md) scripts produce jointed assemblies. Surface intersection checks sample poses and exclude the illustrative stock. The LEGO cassette MPDs use official part references. Neither geometric test verifies clutch, backlash, structure or build tolerances.

The local browser runtime includes Three.js (MIT) and Rapier (Apache 2.0). See the license files under vendor. Rebuild the rendering bundle with `npx esbuild lib.mjs --format=esm --bundle --minify --outfile=vendor/visual.mjs`. Copy the locked Rapier package's dist/rapier.mjs into vendor.

