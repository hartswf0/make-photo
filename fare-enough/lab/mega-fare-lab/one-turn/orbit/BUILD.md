# Orbit 04 · Motorized dispenser

Open **index.html** for a synchronized drive and cutaway. **One ball** advances to the next parked position. Drag to rotate, pinch or scroll to zoom. In **Joints**, the motor starts selected. Use the slider or Back and Next to inspect all 451 pieces. Gold marks the selected part. Teal marks its neighbors. Select **Mount** and tap − to strip away the transmission and reveal the motor seat. Tap + to restore the layers. **Orbit.mp4** shows the six layers and two cycles. These views isolate the structure. Follow the assembly order below when installing the stop axles.

This is a CAD prototype with simulated motion. There has been no physical build or motor test. Use inert, round test balls. The test does not establish suitability for food.

## Build inventory

The 24 × 24 stud base carries a 16 × 16 deck. Orbit.csv counts 451 top-level references, including one 26913 BOOST Interactive Motor, its attached plug and the 28738 Powered Up City Hub. The plug is counted separately to be conservative. The lead is part of the motor. Thirty loose 19 mm spheres and batteries are outside the assembly count. The blue motor, teal axles, colored gears and witness dots in the cutaway help identify motion. Use available colors with the specified geometry. Color availability and competition eligibility have not been audited.

Orbit.mpd groups the structure by function. The motor.ldr submodel is the two official components of 26913 with its output socket rotated 22.5° to match the input shaft. Treat it as one factory assembly. Do not disassemble the motor. The flexible lead is shown in the viewer. The CAD includes the end fittings. Read the groups as placement references, with the assembly sequence below.

## Bench assembly

1. **Footprint and frame.** With the hub at the rear, join the 16 × 16 and 16 × 8 plates with the black ties. Add two 4 × 12 plates per side and cross the seams with the transverse ties. Build each corner from two adjacent 2 × 4 × 3 piers, cap both with the red crosspieces, and add the long sill and header plates. Add the two 16-stud front and rear cross ties. Check all four corners bear evenly on a flat surface.
2. **Bed and side supports.** At the left of the catch, stack two courses of blue bricks under the yellow 2 × 6 and 1 × 6 plates. Build the feet to either side. The yellow top plates bridge the feet. Leave the front cable channel open. Run a 1 × 8 brick along each side. Add the 1 × 6 × 5 and 1 × 2 × 5 walls on these rails. The pair of side walls is four studs apart inside. The motor should slide in without spreading them. The pedestal carries the motor through contact with the stud tops. The motor does not snap to the pedestal.
3. **Pinned carrier.** Stack the three grey 3738 plates on the aligned 32001 plates. Keep the 7L red beams underneath, front to back, two studs between their centerlines. Install four 3L stop axles from above through the outer plate pairs and beam end holes. Push the four full bushes on underneath. Seat the two friction pins in the beams’ middle holes and the two opposing face holes on the disconnected motor. Keep the output pointing up.
4. **Seat the unit.** Route the motor lead out through the lower front opening and around the outside of the left wall, then back to the hub. Lower the motor with its pinned carrier between the supports. The two side walls should engage the underside of the grey plates at the same time that the housing meets the yellow seat. Check the motor case for rocking. Both the lower seat and upper pin retention matter. Stop if the plates bow, a pin is loose or the motor has to be forced into place.
5. **Catch.** Build the receiving box on the right, with the tiled black lip toward the right side opening. The catch sits on four short piers. Leave room to retrieve the ball.
6. **Transmission.** Fit a half bush on either side of each gear. Place the yellow 8T on the 6L input shaft and the red 24T on the 5L output shaft. Keep the two gear centers two studs apart, both 18.4 mm below the track. The input goes through the middle lower support into the motor cross socket by about 7.8 mm. The output sits two studs to its right. Keep the wheel axle square to the deck at home. Rotate the pinion by half a tooth pitch relative to that alignment so teeth enter gaps. Close the upper journal pair around both shafts. Keep axial play and check for free rotation. Do not clamp the bushes against the supports.
7. **Deck.** Support the subassembly while tying its four bearing posts to the deck and corner columns. Span the seams as shown. Fit the white tiles and the stationary round hole tile. Keep the 4 × 5 stud opening on the right completely clear. The short shaft projects through the round tile.
8. **Wheel.** Assemble the two red floor and wall layers and yellow tiled crown across the staggered seams. Keep both 3 × 3 pockets open from top to bottom. Stack two 4032a round plates in the center and engage the upper plate with the wall bricks. Slide both cross holes over the output axle. Only the wheel and its shaft turn. The smooth track supports the ball until the outlet.
9. **Feed bridge.** Align one pocket on the left. The other should face the outlet. Check a full manual turn with power disconnected. Build the perimeter support around the wheel. Tie the three layers of plates across it with staggered seams. The three 3 × 3 passages must remain completely open. There is a nominal 3.2 mm gap between the wheel crown and the underside of the bridge.
10. **Magazine bank.** Build the clear walls from the bridge up, following the four repeated tall courses and contrasting tie bands. The columns share walls. Cap them with plates and tiles while leaving all three mouths open. Check that all three throats are plumb and smooth. Viewed from above, motor clockwise gives wheel counterclockwise. With a full load, the first ball leaves from the left pocket. Empty pockets can pick up a ball under the rear, left or front column. A filled pocket passes beneath another stack before reaching the outlet.
11. **Power.** Check the actual cable length before connecting it. The curve in the viewer is about 201 mm long, including its overlap with the plug and motor stubs. Allow for a relaxed bend and keep the lead clear of the moving parts and the catch. Use the hub socket marked A for the supplied program. Leave the hub button accessible.

## Single-cycle controller

The page is a simulation. The separate **index_once.py** program targets a Pybricks City Hub and encoder motor. It uses raw motor degrees. Do not apply a second gear conversion. Check the [motor API](https://docs.pybricks.com/en/stable/pupdevices/motor.html) and [hub controls](https://docs.pybricks.com/en/stable/hubs/cityhub.html) for the installed firmware.

- First check the mount, direction and stop behavior on an empty guarded fixture. Keep hands out of the mechanism while powered. Disconnect power before adjusting gears or clearing a jam.
- Align the two pockets manually with the power isolated. The motor encoder cannot identify the wheel's home, detect a skipped tooth or count balls.
- With the wheel clear, start the file in Pybricks Code. In the terminal, after the prompt, enter GO and press Enter within 30 seconds. The program requests one 540° move at up to 300°/s, with 1000°/s² acceleration and a 24 mNm feedback torque setting. The hub's default stop button is retained.
- Check the wheel for exactly one half-turn. Mark the parked position. Start with one test sphere and repeat with six only after the empty and single tests pass. Retrieve each ball before requesting another cycle. After a fault, isolate power, inspect the mechanism and realign before running again. There is no automatic retry.
- Check real shaft engagement, rail retention, clearance, lead slack and sustained temperature. Log misses, doubles, jams, and home drift at increasing fills of one, six, eight and ten per column before relying on it. The software torque parameter is not a verified physical safety limit.

## Structural checks

- The old motor hung from two pins. The revised motor has two seat contacts below, four guide surfaces and two retained face pins. There are two paths from the motor to the base that share no intermediate part, even excluding the shaft, gear mesh, cable and all six resting surfaces. See mount.json for the numbered pieces. The mesh check confirms nominal contact at the two seat plates and four side stops. The clearances have not been measured on real pieces.
- All 451 elements are connected, including 720 nominal stud relationships. We checked every single part removal in the 45-piece stud-connected wheel. At most one additional piece separated from the largest remaining group. This check measures connectivity. It cannot establish stiffness, clutch strength, impact resistance or acceptable wear.
- The swept model samples 720 half-degree positions. Moving contacts occur at the shaft bearings and the motor socket assembly. With the output held still, first pinion flank contact was at ±2.75°. The illustrative lead only intersects the motor and its plug in a separate stationary check.

## Ball tests

The standard replay uses three stacks of ten 19 mm test spheres. A full load weighs 90 g in the simulation. The model clears the catch after each turn. The table reports exits and settled catches, including failures. A pass requires exactly one exit and catch every cycle, under 1° of parked error and less than 1 mm of numerical contact overlap.

| Run | Diameter (mm) | Friction | Load | Caught | Peak overlap (mm) | Result |
|---|---:|---:|---:|---:|---:|---|
| Replay | 19 | 0.22 | 30 | 30 | 0.911 | Pass |
| Lower friction | 19 | 0.16 | 30 | 30 | 0.731 | Pass |
| Alternate start | 19 | 0.22 | 30 | 30 | 0.892 | Pass |
| Higher friction | 19 | 0.28 | 30 | 24 | 1.537 | Fail |
| Earlier ball size | 18.5 | 0.22 | 30 | 30 | 1.362 | Fail |
| Six per column | 19 | 0.28 | 18 | 18 | 0.585 | Pass |
| Eight per column | 19 | 0.28 | 24 | 24 | 0.631 | Pass |
 
The 30-ball higher-friction run lost position under load. The simulated drive kept trying and caught 24 balls in 30 cycles. The separate hardware program is designed to brake on a stall or travel fault. It should never be used to push through a jam. Start with one smooth 19 mm sphere. Six per column left the most torque margin in the reduced-load tests. Eight per column was the largest higher-friction fill that passed, reaching the torque limit briefly. Treat ten per column as maximum capacity until physically tested. Empty, unpowered and underpowered simulations yielded no catches. A single sphere dispensed once.

The 1440 Hz Rapier model constrains the shaft to its bearing axis. It preserves the solved yaw and angular velocity about that axis while removing numerical tilt every step. An encoder servo applies limited torque through an ideal 3 to 1 reduction. The standard run peaked at 23.79 mNm against a 24 mNm model limit. There is little torque margin. Assumed transmission efficiency is 78%, drag is 3 mNm and each sphere weighs 3 g. Rigid box surfaces simplify the exposed studs and seams. The test does not model real motor electronics, shaft bending, clutch slip or frame deformation. The viewer interpolates the 60 Hz trace. Angles are cumulative magnitudes.

## Reproduce from Orbit.zip

Open Orbit/index.html directly in a WebGL 2 browser. For the source checks use Node 22 or newer, Python 3.12, NumPy and python-fcl. From the extracted root run these commands in a clean environment.

```sh
npm install --ignore-scripts
python -m pip install numpy==2.3.5 python-fcl==0.7.0.11 networkx==3.7
cd Orbit
python build.py
python joints.py
python mount.py
node harness.mjs
python mate.py
python scan.py
bash trials.sh
python verify.py
python test_motor.py
node cache.mjs
python wrap.py
```

The supplied library.json is the required LDraw subset. Geometry converted to triangles for display. Author and license notices appear under Build & tests and in the ldraw directory. Optional film.py and preview.py require Playwright and Chromium. The film also needs FFmpeg.
