# INDEX 01

Open [the illustrated guide](guide.html) for assembly order, firmware, checks, rejection criteria and sources. [3D viewer](./) · [LDraw CAD](Index.mpd) · [BOM](Index.csv) · [Test records](audit.json)

The plain HTML viewer resolves placement from the MPD and uses the supplied geometry cache. To run offline, unpack Bench.zip and serve the One-Turn folder with python3 -m http.server 8000. Open http://localhost:8000/stand/ on the same computer. The phone controller requires a secure Bluetooth-capable browser, the hub program and a physical rig. Use the hosted version for that.

## Re-run

From One-Turn install dependencies with npm ci. Tests used Node 24. Install NumPy, SciPy and python-fcl for the CAD checks, plus Playwright and Chromium for the mock handset test. From stand run the following.

~~~sh
for i in 0 1 2 3; do node options.mjs "$i"; done
for i in 0 1 2 3; do node sweep.mjs "$i"; done
python clearance.py
python audit.py
python test_control.py
python test_phone.py
~~~

The optional MPD rebuild uses the official LDraw complete.zip library. Set LDRAW_ZIP to its absolute path and run bash make.sh from stand before the checks. The bundled library.json contains the used subset. Node cache.mjs regenerates the face and edge cache from that subset. Library authors are recorded in the source parts. See the LDraw contributor agreements, readme and the Three.js and Rapier licenses included in the kit.

## What each check establishes

- The initial 144 short tests in options.mjs use simplified bodies and a coarser solver. They vary arm order, tip shape, bore and diameter. Use them to screen alternatives. Some omit the tip altogether. Variant order and CAD are frozen for the separate 28-run test matrix in sweep.mjs. These tests are directed parameter search. They cannot rank general language prompts.
- Rapier runs a coupled drop and indexing test from a jittered column. The four keyed 6632 arms have rounded 40 LDU centerlines and cylindrical sleeve envelopes. Tip axles include a simplified cross. Smooth inner walls replace brick seams. The case and wheel have no flexibility. Starts occur at 1, 4, …, 28 s. A stroke lasts 1.65 s. The simulated drive imposes the angle, and each ball is removed once settled as if an operator emptied the tray.
- A catch requires passing Y = 88 LDU, then being over the tiled tray, within 0.8 mm of its bottom resting height, below 30 mm/s for 100 ms. Tests require one exit and the same ID caught before the next stroke, full depletion and under 1 mm peak solver overlap. The contact moment proxy sums absolute normal lever terms with a friction allowance. The viewing clock interpolates 30 Hz samples. A diameter failure remains visible even when its apparent delivery count looks clean.
- inspect_fit.py checks fixed body envelopes without studs and a nominal support graph by stacked footprints. 446 fixed references reach the base this way. The remaining fixed motor has a tiled seat and two front pins. Pins, plug bodies and rotating parts are checked separately. Coincident faces alone cannot verify clutch or alignment under load.
- clearance.py intersects actual library triangles over a full wheel revolution in 0.5° increments. The nominal shaft-in-bore and shaft-in-socket contacts persist. Initial assembly contacts include studs and other mating features. This discrete screen cannot exclude interference between poses. The separate flexible lead envelopes are swept drawings. The straight terminal faces extend into the plug mouths. Cable fit and optical contrast require the physical parts.
- No hardware torque, battery discharge, optical detection, actual radio connection, stop accuracy or edible-product suitability has been verified. The handset and logic tests simulate packets and sensor readings. Use the motor unplugged for calibration. An observed tip cannot exclude a skipped complete revolution or prove successful delivery.
