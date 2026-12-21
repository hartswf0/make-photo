# Rise • 300

[Machine](index.html) · [3D assembly](index.html?build) · [Camera](phone.html) · [Motor bench](hardware.html) · [Trials](tests.html) · [Parts comparison](production/compare.html)

**Status: unbuilt engineering prototypes.** Keep public and full-load powered use on hold. All motion footage is a replay. No real hub, phone, dispensing trial, endurance run or food-contact check was possible here. Use inert test spheres in a guarded fixture. The output port, removable modules and stored energy require a physical engineering review.

## Choose a drive

- [9:1 candidate](Rise9.mpd) uses two 8T to 24T pairs, a cross-tied center journal and an optical turn marker. At 0.20 Hz it asks for 108 motor rpm. [Station sheets](production/nine.html) cover 5,330 LDraw references. The inventory includes four plug drawings that belong to the devices.
- [5:1 comparison](Rise.mpd) uses 8T to 40T at 0.50 Hz and 150 motor rpm. [Station sheets](production/index.html) cover 5,307 references. Change motor polarity with gear selection. Never run a firmware setting against the other cassette.
- The load-bearing frame tilts 12°. The shallow rear floor, five opposed steps and two independently driven fingers move one diameter only. Use 18.5 mm, 3 g test balls. The isolated gate emptied whole queues at 16 mm. The discharge crosses a 40° bank onto a 12° runway. The inclined cabinet internals and front seat need restraints, fitted packers and retention tests. The envelope is 480 × 560 × 563 mm. Use a dummy the size of the displayed 157 × 76 × 12 mm landscape phone first.
- The LDraw library supplies the actual part geometry. The browser removes hidden detail on ordinary bricks and plates. The phone, on-screen graphics and balls are references outside the MPD. Wires are routed meshes. Recheck clearance, cable slack, buttons, service access, intake height, roof and lid support, tray access and retention of the 79.11 g trim. Never lift by the lid knob. The part lists are design inventories, with variants and rare items flagged. They do not certify a build sequence, clutch power, stock or pricing.

## Read the evidence

The 9:1 replay uses trial S and the 5:1 replay uses B. Each open-loop rigid-body calculation gives the controller ideal queue and receipt knowledge. Replay frames come from the recorded balls, motor phases and measured simulated contact forces. One transfer links the original discharge lane to an independent 360 Hz chute test. After Z reaches 475 LDraw units, the script estimates the velocity from 20 Hz positions and starts a new rigid ball without inherited spin. The cup empties between trials. This cannot predict what happens if a ball remains in the cup, recoils into the feeder or blocks the lip. The 60 Hz outlet clips are separately checked along their interpolated paths against the fixed LDraw faces. [Receipt checks](verified.json) reconcile 300 distinct IDs per selected replay.

[Full-size trials](solve/notes.md) retain failures and independent geometric checks. An overlap rejection reflects numerical accuracy. It does not indicate a countable hardware jam. The solver varies speed, tilt, packing, shelf geometry and numerical settings. Repeated seeds do not establish statistical reliability. The [load screen](redteam/README.md) compares assumed supply and guide friction, including twice the largest bank reaction. It uses the worst matching trace or short probe, even when a longer trial later fails. The [gate audit](redteam/Gates.md) reconstructs the complete 5:1 A run. The [firmware gate test](control/README.md) separately checks the revised trapezoidal speed settings. No motor dynamics or brick flexibility couple back to the recorded hopper run.

[Selection](lineage.json) is a reproducible tournament over a restricted task and mutation prompt grammar. The initial population excludes 9:1. Crossover and mutation can recover it. All candidates see the same conservative two-bank demand and 144 stress cases. The search cannot improve by picking an easier solver seed. The broader exhaustive check compares 200 hypotheses, some without CAD. No language model is called by the offline loop. The research prompts in the parent project remain separate.

## Use the phone

Follow [hub setup](control/README.md). Save lift.py and release.py on separate 88009 hubs running Pybricks. Use a supported foreground Web Bluetooth browser over HTTPS. Start with an empty guarded fixture, isolated from people, with an independent physical power cutoff. The phone drives the 21980 and two 26913 motors via explicit operator actions. The lift index checks rotation only. The queue and receipt still need visual confirmation.

[Camera use](vision/README.md) loads the optional models over the network on demand. The front camera provides visible gesture tracking and an optional facial-expression category estimate. A person can give a different answer or skip. Only an explicit request reaches the controller. No images or emotion labels are recorded by the application. Check model terms before exhibition or commercial deployment.

## Reproduce

Unpack the source archive. Run a local server in One-Turn with `python3 -m http.server 8000` and open http://localhost:8000/atlas/ . The live phone needs HTTPS on its own device. For development use Node 24, npm ci at the root, Python 3 with NumPy, SciPy and python-fcl, and Playwright Chromium for browser tests. The browser uses the included local Three.js bundle.

From atlas, the following commands regenerate the mechanical builds and compare their records. The supplied cache is sufficient unless the parts change. To regenerate library.json from an LDraw complete archive use `LDRAW_ZIP=/absolute/path/to/complete.zip python3 bake.py` before cache.mjs.

```sh
python3 make.py
node cache.mjs
python3 audit.py
python3 production/audit_parts.py
python3 transmission/sweep.py
python3 transmission/sweep.py --nine
python3 transmission/fitcheck.py
python3 transmission/fitcheck.py --nine
node solve/trials.mjs
node solve/geometry.mjs
node outlet.mjs solve/flatB 300 outlet fixed
node outlet.mjs solve/flatS 300 outlet9 fixed
python3 transmission/outlet_fit.py
python3 transmission/outlet_fit.py --nine
python3 verify.py
python3 redteam/tournament.py
python3 breed.py
node vision/test.mjs
python3 control/test_hubs.py
CHROMIUM=/path/to/chromium python3 control/test_phone.py
```

Use `node solve/trials.mjs S` for a fresh S simulation. Work on a copy to preserve the reference files. The archive carries all rejected trace binaries. The website publishes a subset separately. The triangle audit and crank sweep have different scopes. audit.py checks the outer integrations with oriented boxes. Its stud adjacency graph excludes the tilted dock, bank and runway. Angled seats, bound cables and full linkage reactions require independent inspection.

LDraw part authorship and license headers remain in library.json. See the adjacent ldraw/ directory for contributor agreements, vendor/ for Rapier and Three.js license terms, and vision/README.md for model provenance. Neither LEGO nor the referenced projects endorse these models.
