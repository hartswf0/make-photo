# Orbit 03 · Motorized dispenser

Open **index.html** for a synchronized drive and cutaway. **One ball** advances to the next parked position. Drag to rotate, pinch or scroll to zoom. In **Joints**, the motor starts selected. Use the slider or Back and Next to inspect all 223 pieces. Gold marks the selected part. Teal marks its neighbors. The 7 second **Orbit.mp4** shows two cycles.

This is a CAD prototype with simulated motion. There has been no physical build or motor test. Use inert, round test balls. The test does not establish suitability for food.

## Build inventory

The 16 × 24 stud base carries a 16 × 16 deck. Orbit.csv counts 223 top-level references, including one 26913 BOOST Interactive Motor, its attached plug and the 28738 Powered Up City Hub. The plug is counted separately to be conservative. The lead is part of the motor. Six loose 18.5 mm spheres and batteries are outside the assembly count. The blue motor, teal axles, colored gears and witness dots in the cutaway help identify motion. Use available colors with the specified geometry. Color availability and competition eligibility have not been audited.

Orbit.mpd groups the structure by function. The motor.ldr submodel is the two official components of 26913 with its output socket rotated 22.5° to match the input shaft. Treat it as one factory assembly. Do not disassemble the motor. The flexible lead is shown in the viewer. The CAD includes the end fittings. Read the groups as placement references, with the assembly sequence below.

## Bench assembly

1. **Base and catch.** Face the short edge with the hub at the back. Bridge the two plates with the two black 2 × 6 plates. Mount the hub on the rear extension and place the four columns. Build the receiving box on the right. Keep the black tiled lip on the right and the white floor clear.
2. **Lower bearing frame.** Work on this module off the base. Stack each 3738 over a 32001 as shown, with their holes aligned. The center pair supports both shafts. The two outer pairs support the motor mount. The 7L beams run front to back, two studs apart underneath, on opposite sides of the input shaft. Pass four 3L stop axles down through the outer plate pairs and beam end holes. Fit the four full bushes underneath. Check that each beam is retained.
3. **Motor.** Place a friction pin through the middle of each beam into the two opposing holes on the motor face. The output looks up, centered between those pins. Keep the motor disconnected. Confirm that both pins seat and the housing cannot rotate or drop away.
4. **Transmission.** Fit a half bush on either side of each gear. Place the yellow 8T on the 6L input shaft and the red 24T on the 5L output shaft. Keep the two gear centers two studs apart, both 18.4 mm below the track. The input goes through the middle lower support into the motor cross socket by about 7.8 mm. The output sits two studs to its right. Keep the wheel axle square to the deck at home. Rotate the pinion by half a tooth pitch relative to that alignment so teeth enter gaps. Close the upper journal pair around both shafts. Keep axial play and check for free rotation. Do not clamp the bushes against the supports.
5. **Deck.** Support the subassembly while tying its four bearing posts to the deck and corner columns. Span the seams as shown. Fit the white tiles and the stationary round hole tile. Keep the 4 × 5 stud opening on the right completely clear. The short shaft projects through the round tile.
6. **Wheel.** Assemble the two red floor and wall layers and yellow tiled crown across the staggered seams. Keep both 3 × 3 pockets open from top to bottom. Stack two 4032a round plates in the center and engage the upper plate with the wall bricks. Slide both cross holes over the output axle. Only the wheel and its shaft turn. The smooth track supports the ball until the outlet.
7. **Feed.** Align a pocket on the left. Fit the bridge and clear magazine over it. The second pocket should face the outlet. Verify unpowered movement before adding spheres. Turning the motor clockwise as viewed from above drives the wheel counterclockwise. The next ball rests on the crown until the opposite pocket arrives.
8. **Power.** Route the integral lead around the left rear support, underneath the deck and clear of the gear pair. The illustrative route is about 142 mm. Check slack and strain relief on the real motor. Use the hub socket marked A for the supplied program. Keep the hub button accessible.

## Single-cycle controller

The page is a simulation. The separate **index_once.py** program targets a Pybricks City Hub and encoder motor. It uses raw motor degrees. Do not apply a second gear conversion. Check the [motor API](https://docs.pybricks.com/en/stable/pupdevices/motor.html) and [hub controls](https://docs.pybricks.com/en/stable/hubs/cityhub.html) for the installed firmware.

- First check the mount, direction and stop behavior on an empty guarded fixture. Keep hands out of the mechanism while powered. Disconnect power before adjusting gears or clearing a jam.
- Align the two pockets manually with the power isolated. The motor encoder cannot identify the wheel's home, detect a skipped tooth or count balls.
- With the wheel clear, start the file in Pybricks Code. In the terminal, after the prompt, enter GO and press Enter within 30 seconds. The program requests one 540° move at up to 300°/s, with 1000°/s² acceleration and a 24 mNm feedback torque setting. The hub's default stop button is retained.
- Check the wheel for exactly one half-turn. Mark the parked position. Start with one test sphere and repeat with six only after the empty and single tests pass. Retrieve each ball before requesting another cycle. After a fault, isolate power, inspect the mechanism and realign before running again. There is no automatic retry.
- Check real shaft engagement, rail retention, clearance, lead slack and sustained temperature. Log misses, doubles, jams, and home drift for 50 six-ball loads before relying on it. The software torque parameter is not a verified physical safety limit.

## Evidence and limits

- The 223-piece graph remains connected without the gear mesh or lead as structural links. There are 282 stud-pair relationships. The stud check uses transformed LDraw stud locations and nominal mating footprints. The mesh distance check found no gap for the declared mounting and shaft pairs. Neither check measures clutch force or assembly strength.
- The triangle sweep samples a full turn in 720 half-degree poses. Moving intersections are confined to the motor hub and shaft bearing interfaces. Holding the 24T fixed gave first pinion flank contact at ±2.75° in the nominal geometry. The lead mesh touches only the motor and plug in a separate stationary check. Part flex, bearing friction and dimensional tolerances need physical measurement.
- The 1200 Hz Rapier model combines input and wheel inertia into one rotational degree of freedom with a fixed 3 to 1 ratio. A position servo applies limited torque. Gravity and sphere contacts act on the moving rotor. It approximates part surfaces with boxes and omits clutch slip, gear tooth compliance, motor electrical dynamics and flex. Assumed efficiency is 78%, drag 3 mNm and each sphere weighs 3 g. The 60 Hz viewer interpolates recorded positions. Angle readouts show cumulative magnitudes.
- Trial IDs 0 through 49 vary placement up to ±2 mm and friction from 0.16 to 0.30. There were 300 single exits and 300 matching catches. The catch is cleared after each interval. Maximum parked error was 0.095° rounded, peak modeled motor demand was 15.41 mNm or less and maximum computed sphere overlap was 0.786 mm or less. This is a numerical tolerance, not measured material deformation.
- IDs 50 through 57 check variant diameters, friction, a finer step and a single sphere. Cases 58 through 60 intentionally have no delivery with an empty magazine, zero torque, or a weak drive under load. Case 61 increases drag and inertia and reduces efficiency. See trials.json. The controller passes 12 software cases with a fake encoder, including stall, drift, timeout and a device exception.

## Reproduce from Orbit.zip

Open Orbit/index.html directly in a WebGL 2 browser. For the source checks use Node 22 or newer, Python 3.12, NumPy and python-fcl. From the extracted root run these commands in a clean environment.

```sh
npm install --ignore-scripts
python -m pip install numpy==2.3.5 python-fcl==0.7.0.11
cd Orbit
python build.py
python joints.py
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
