# Emotion Gumball

[Cabinet](./) · [40-ball bench](./?bench) · [Orbit](./?wheel) · [Phone mirror](phone.html) · [Both builds](Emotion.zip)

These are two unbuilt LEGO engineering models. The MPDs use LDraw parts, with a triangle mesh for each proposed cable path. The viewer adds a phone reference, screen, branding and vent graphics. Those graphics do not provide ventilation. The device is supplied separately. Part counts include motor plug references. Check availability in the specified colors, particularly clear parts. The viewer simplifies hidden surfaces, studs and edges. The inventories describe the full MPDs.

## Closed dimensions

| CAD assembly | Old width × depth × height | Cabinet including phone | Counter area saved |
|---|---|---|---|
| [Rise](Rise.mpd) · [4,164 references](Rise.csv) | 529 × 480 × 486 mm | 480 × 496 × 488 mm | 6.3% |
| [Orbit](Orbit.mpd) · [5,095 references](Orbit.csv) | 400 × 562 × 486 mm | 432 × 504 × 459 mm | 3.2% |

Dimensions are axis-aligned bounds in the operating orientation, including modeled cable routes. They exclude charger leads, open drawers and service access. Rise is narrower and deeper. Orbit is shallower and wider. The cabinet increases part count and mass. No durability or weight reduction has been measured.

## Handling and drive

- Alternating plate courses spread the load across the plinth. Tiled piers support the inclined machinery. Fit positive restraints for tilt and lateral shocks. The transparent lift-off cover is a model for inspection. Check plate engagement, sag and edge restraint before lifting a real assembly. Do not lift by the lid, phone or tray.
- Rise retains the 21980 and 3:1 reduction. The saddle's two lower courses cross the three posts. The 176 mm hopper replaces the 240 mm bin. Two 26913 rack motors share a separate hub. The front gate now takes 380 ms each way, about 100 rpm peak. The holding rack stays down until 1.32 s. This still assumes synchronized motion.
- Orbit retains the 21980, 25:1 two-stage drive, 24 pockets and hub. The rim loses eight brick courses above the active region. The original 300-ball, six-request trace leaves 22.25 mm above the highest recorded sphere, including its radius. This is a sampled clearance check. Dynamic flow with the changed rim and drawer has not been re-solved.
- The collection tray has a two-stud-deep pull and tiled contact faces. The viewer limits travel to 50.4 mm for Rise and 72 mm along the inclined rails for Orbit. Pull tray seeks to a confirmed catch, pauses the replay and carries the settled sphere along a prescribed path. The on-screen limit needs a mechanical stop and an independent closed-tray switch on the bench. Confirm retention, pitch, hand access and withdrawal force. Support the drawer when removing it.

## Phone fit and camera

The 80 × 163.2 × 16 mm bay accepts a modeled 76 × 160 × 12 mm envelope. The side lips leave 64 mm of clear screen width. Check the actual phone including case, buttons, camera bump, selfie lens and plug. Assemble the side retainers with the phone seated. Fit non-slip padding to the available clearance. The lower slot leaves 32 mm for a centered charging plug. Check cable routing and strain relief separately. The phone and hub power sources remain independent.

The reference front camera sits 8 mm below the top edge on the centerline. The near-field check reserves ±7.2 mm horizontally and vertically for the first 10 mm from the lens. Check the actual camera's field and position at eye height. The physical working height depends on the counter. No separate camera module is modeled.

Open phone.html on the mounted phone over HTTPS. The visitor chooses a face or skips. Mirror requests the front camera only on tap. It does not record, upload images or infer a mood. The preview stops on dismissal, demo start, timeout or hiding the page. The child simulation sends a catch event only to its same-origin parent. The phone runs a demonstration. There is no BLE command, automatic emotion classifier or compatible hub firmware.

## What was checked

[Comparison](checks.json) · [Rise geometry](Rise-check.json) · [Orbit geometry](Orbit-check.json) · [Previous drive estimates](limits/notes.md)

- audit.py checks nominal oriented boxes for cabinet interfaces, the phone, modified supports, full tray strokes and selected moving envelopes. It omits stud projections, flex leads and most unchanged internal pairs. Vertical contact adjacency connects each cabinet body to a plinth course. This does not establish clutch strength or correct individual connectors. The near-lens box cleared both models.
- For Rise, the 480 Hz run with 12 iterations and the 360 Hz run with 24 iterations each caught 300 distinct spheres singly. Both used the same fill seed and 18.5 mm spheres. Peak numerical overlap reached 0.889 and 0.945 mm. The smaller bins and other solver configurations that exceeded the 1 mm rejection threshold are retained in run. Contacts use simplified bodies and prescribed kinematics, ideal sensing and automatic cup clearing.
- The full-bin peak stair reaction ranged from 3.24 to 4.68 N. At a 16 mm radius the intentionally conservative simultaneous-bank cases give 137 to 183 mN·m against 85.7 mN·m reference output. This bounds a stress scenario by adding independent maxima. It cannot establish actual stall torque. The prior estimate used a 9.6 mm driven gear radius for the tangential force. The 8T and 24T axes are 16 mm apart, giving 12 mm for the 24T radius.
- In the instrumented 40-ball trial the maximum simultaneous vertical reaction projected onto the crank was 22.21 mN·m. Adding the earlier estimated 12.30 mN·m imbalance, 5.13 mN·m inertia and 16 mN·m guide drag gives 55.64 mN·m. This is a bench candidate only. It excludes measured friction, horizontal guide forces and uncontrolled startup. Separate 80 and 120-ball runs also completed. The 40-ball score cannot be extrapolated to 300.
- The wheel's earlier conservative normal-plus-friction screen reached 1,403 mN·m against 714 mN·m reference. Do not use the successful nominal replay as a motor rating.

Before a powered build, hand-cycle and measure the supports and gear meshes, secure the frame, isolate pinch points and validate physical end stops. Instrument current, torque, deflection and temperature. Add position, queue, tray and receipt sensing, independent power cutoff and fault handling. Start with a small number of inert balls. Neither model is food-contact qualified.

## Reproduce

Serve the extracted One-Turn directory with Python's HTTP server and visit /kiosk/. In the One-Turn root use npm ci for the simulations. For CAD regeneration install NumPy, point LDRAW_ZIP to an official complete.zip and run the following inside kiosk. The Python generator reads the adjacent powered MPDs.

```sh
python make.py 22
python bake.py
node cache.mjs
python audit.py
python verify.py
python limits/screen.py
cd run
node run.mjs 176 480 12 176
node run.mjs 176 360 24 d
node run.mjs 176 360 16 instrument 2 1200 40
```

The extra loadCase instrumentation was added after the full-bin trials. Parameters after the filename are bin length, Hz, iterations, output suffix, inner iterations, contact frequency and count. Keep the archived results separate when rerunning. See library.json and the ldraw folder for LDraw credits and licenses. Three.js and Rapier license files are in vendor.
