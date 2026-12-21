# Orbit 06 · Six-port emotion dispenser

[Run the model](./) · [Split feed](./#fix) · [19 mm fault](./#jam) · [20 mm fault](./#wall) · [Motor](./#mount) · [Loading card](Load.html) · [Parts](Orbit.csv) · [CAD](Orbit.mpd) · [Kit](Orbit.zip)

This is a bench prototype for voluntary self-report with inert balls. No clinical testing, medication, food or diagnosis. The viewer displays simulated motion. The motor program is a separate prototype.

## The mechanical change

The earlier design rested ten 3 g spheres above each of three ports. Orbit 06 shares 30 balls across six short columns. The maximum ball mass above any opening falls from 30 to 15 g. That halves the static weight of the contents per column. The actual contact forces depend on wall friction, motion and wedging.

Moving the pocket offsets from (±28, ∓4) to (±44, ∓4) mm gives the wheel room for the extra ports. The two pickup centers now travel at a radius of 44.18 mm. Moving the outlet and tray 16 mm to the right preserves the release path. There are still just two pockets and one motor. Six curved slopes lift the next ball as each pocket leaves, three slopes per trailing edge. The same build handles both ball sizes. The larger wheel increases the lever arm and the inertia. The model accounts for the larger offset and raises the assumed effective inertia from 145 to 300 kg·mm².

With the hub behind the machine, +x points toward the tray and +z toward the viewer. The trace uses y for height above the track. Load five per column from the bottom up with the power isolated. Use smooth spheres with flush numbers. The colored overlay in the viewer always faces the camera.

| Port | Center x, z in mm | Ball IDs, bottom first |
| --- | --- | --- |
| A | −44, +4 | 01, 07, 13, 19, 25 |
| B | −36, −28 | 02, 08, 14, 20, 26 |
| C | −4, −44 | 03, 09, 15, 21, 27 |
| D | +28, −36 | 04, 10, 16, 22, 28 |
| E | −28, +36 | 05, 11, 17, 23, 29 |
| F | +4, +44 | 06, 12, 18, 24, 30 |

Select the diameter, then tap the colored readout to replay a particular ball. Numbers map to 30 words and colors in [Emotions.csv](Emotions.csv). The physical mechanism follows the pickup sequence. It cannot address a chosen emotion. No feeling is inferred or stored.

## Where Orbit 05 reached the contact limit

[Contact trace](Fault.csv) · [Trial records](Trials.json)

At friction 0.32 and seed 202, the previous 19 mm design crossed the 1 mm numerical overlap limit at 6.178 s on turn 2. Ball 02 pressed against track tile 222. At 8.617 s, ball 08 at the rear bridge reached 1.502 mm against plate 338. The 20 mm design crossed the limit at 9.505 s on turn 2 as ball 06 pressed against front wall 391. The old 19 mm clip spans three turns and the 20 mm clip spans two. Their part IDs belong to Orbit 05. The 19 mm view pauses at the worst recorded rear contact. The 20 mm view pauses at the first breach. These are failed numerical checks. A jam on real hardware is unconfirmed.

## Full-load results

| Load | Seed | Caught / 30 | Peak overlap mm | Peak motor mN·m | Park error ° | Gate |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 19 mm | 202 | 30 | 0.534 | 14.34 | 0.147 | Pass |
| 20 mm | 202 | 30 | 0.579 | 18.55 | 0.131 | Pass |
| Alternating 19 / 20 mm | 77 | 30 | 0.587 | 19.93 | 0.147 | Pass |

The test requires exactly one exit and matching catch per turn, every ID once, less than 1° of absolute parking error and peak solver penetration below 1 mm. This revision also requires zero time at the torque ceiling. The contact test runs every physics step. Each load starts with up to 2 mm of horizontal placement variation on each axis. The mixed test alternates diameters at every level and across adjacent ports. IDs in the raw events start at zero.

The five-second index assumes the catch is cleared between turns. The simulation removes a caught ball at each boundary. No sensor confirms actual delivery. These runs are deterministic checks with limited seeds. They do not establish a field failure rate.

## Build inventory

The 24 × 24 stud base carries a 20 × 20 deck. Orbit.csv counts 613 top-level references, including one 26913 BOOST Interactive Motor, its attached plug and the 28738 Powered Up City Hub. The plug is counted separately to be conservative. The lead is part of the motor. Thirty loose 19 or 20 mm spheres and batteries are outside the assembly count. The blue motor, teal axles, colored gears and witness dots in the cutaway help identify motion. Use available colors with the specified geometry. Color availability and competition eligibility have not been audited.

Orbit.mpd groups the structure by function. The motor.ldr submodel is the two official components of 26913 with its output socket at zero phase to match the input shaft. Treat it as one factory assembly. Do not disassemble the motor. The flexible lead is shown in the viewer. The CAD includes the end fittings. Read the groups as placement references, with the assembly sequence below.

## Bench assembly

1. **Footprint and frame.** With the hub at the rear, join the 16 × 16 and 16 × 8 plates with the black ties. Add two 4 × 12 plates per side and cross the seams with the transverse ties. Build each corner from two adjacent 2 × 4 × 3 piers, cap both with the crosspieces, and add the long sill and header plates. Add the two 16-stud front and rear cross ties. Check all four corners bear evenly on a flat surface.
2. **Bed and side supports.** At the left of the catch, stack two courses of blue bricks under the yellow 2 × 6 and 1 × 6 plates. Build the feet to either side. The yellow top plates bridge the feet. Leave the front cable channel open. Run a 1 × 8 brick along each side. Add the 1 × 6 × 5 and 1 × 2 × 5 walls on these rails. The pair of side walls is four studs apart inside. The motor should slide in without spreading them. The pedestal carries the motor through contact with the stud tops. The motor does not snap to the pedestal.
3. **Pinned carrier.** Stack three pairs of grey 3738 plates, two plates high per pair. Keep the 7L beams underneath, front to back, two studs between their centerlines. Install four 3L stop axles from above through the outer plate pairs and beam end holes. Push the four full bushes on underneath. Seat the two friction pins in the beams’ middle holes and the two opposing face holes on the disconnected motor. Keep the output pointing up.
4. **Seat the unit.** Route the motor lead out through the lower front opening and along the outside of the wall facing the catch, then back to the hub. Lower the motor with its pinned carrier between the supports. The two side walls should engage the underside of the grey plates at the same time that the housing meets the yellow seat. Check the motor case for rocking. Both the lower seat and upper pin retention matter. Stop if the plates bow, a pin is loose or the motor has to be forced into place.
5. **Catch.** Build the receiving box on the right, with the tiled black lip toward the right side opening. Four short piers and two transverse ties support the wider reach of the catch. Leave room to retrieve the ball.
6. **Transmission.** Install the 7L input, 5L compound and 6L output axles on a line, with two studs between adjacent centers. Install the 8T input and 24T compound gears in the lower plane, 27.2 mm below the track. Install the compound 8T and final 24T in the upper plane, 18.4 mm below the track. Phase the middle axle 22.5° relative to the parallel input and output crosses. Both gears on that axle share its orientation. Fit half bushes on each shaft above and below the drive stack. Leave running clearance. Check that neither single gear can slip axially off its mate. The motor socket takes about 7.8 mm of the input axle. Close the upper bearing pair and check smooth travel.
7. **Deck.** Support the subassembly while tying its bearing posts to the deck and corner columns. Span the seams as shown. Fit the white tiles and the stationary round hole tile. Keep the 4 × 5 stud opening on the right completely clear. The short shaft projects through the round tile.
8. **Wheel.** Assemble the floor, staggered walls and tiled crown across the staggered seams. Keep both 3 × 3 pockets open from top to bottom. Stack two 4032a round plates in the center and engage the upper plate with the wall bricks. Slide both cross holes over the output axle. Fit three 11477 slopes across each trailing edge. Each low end faces the opening and rests one plate below the high end. Confirm both underside connections engage. The smooth track supports the ball until the outlet.
9. **Feed bridge.** Align one pocket on the left. The other should face the outlet. Check a full manual turn with power disconnected. Build the perimeter support around the wheel. Tie the three layers of plates across it with staggered seams. The six 3 × 3 passages must remain completely open. There is a nominal 3.2 mm gap between the wheel crown and the underside of the bridge.
10. **Magazine bank.** Build the clear walls from the bridge up, following the two tall courses and contrasting tie bands. The columns share walls. Tie the six mouths with the two plate courses at the rim. Fit each lift-off cover only after loading. Check that all six throats are plumb and smooth. Viewed from above, motor counterclockwise gives wheel counterclockwise through two external meshes. With a full load, the first ball leaves from the left pocket. Empty pockets can pick up a ball under any occupied column. A filled pocket passes beneath another stack before reaching the outlet.
11. **Covers.** Each 4 × 4 plate spans one opening and seats on the rear and left borders of its rim. Add the two white tiles, front grip brick and top tile to the cover off the machine. Grip A is yellow. The other five grips share the same orientation. Each cover can lift individually. Keep the hub disconnected during loading and service.
12. **Power.** Check the actual cable length before connecting it. The curve in the viewer is about 220 mm long, including its overlap with the plug and motor stubs. Allow for a relaxed bend and keep the lead clear of the moving parts and the catch. Use the hub socket marked A for the supplied program. Leave the hub button accessible.

## Single-cycle controller

Orbit 06 adds a following error check. If motor position trails the nominal speed profile by more than 36° for 150 ms, the program returns LAG and brakes. This is a proposed bench threshold. It supplements the stall, low-voltage, travel, home-motion and timeout checks. Confirm calibration on a real drive. The program never automatically reverses or retries.

The page is a simulation. The separate **index_once.py** program targets a Pybricks City Hub and encoder motor. It uses raw motor degrees. Do not apply a second gear conversion. Check the [motor API](https://docs.pybricks.com/en/stable/pupdevices/motor.html) and [hub controls](https://docs.pybricks.com/en/stable/hubs/cityhub.html) for the installed firmware.

- First check the mount, direction and stop behavior on an empty guarded fixture. Keep hands out of the mechanism while powered. Disconnect power before adjusting gears or clearing a jam.
- Align the two pockets manually with the power isolated. The motor encoder cannot identify the wheel's home, detect a skipped tooth or count balls.
- With the wheel clear, start the file in Pybricks Code. In the terminal, after the prompt, enter GO and press Enter within 30 seconds. The program requests one 1,620° counterclockwise move at up to 440°/s, with 1,600°/s² acceleration and a 24 mNm feedback torque setting. The hub's default stop button is retained.
- Check the wheel for exactly one half-turn. Mark the parked position. Start with one test sphere and repeat with six only after the empty and single tests pass. Retrieve each ball before requesting another cycle. After a fault, isolate power, inspect the mechanism and realign before running again. There is no automatic retry.
- Check real shaft engagement, rail retention, clearance, lead slack and sustained temperature. Log misses, doubles, jams, and home drift at increasing fills of one, three and five per column before relying on it. The software torque parameter is not a verified physical safety limit.

## Inspection and limits

- All 613 parts connect in the nominal assembly. The motor has two seat contacts and four side stops. Two independent paths from part 188 reach the base through pins and retained rails, without credit for the shaft, cable, gear mesh or resting contacts. Each removable five-piece cap engages seven studs.
- The 70-element stud-connected wheel remains in one principal group with at most two secondary pieces detached in the single-element removal check. Geometry was sampled every half degree through one revolution. Expected rotating contacts are at the bearings and motor socket. Initial pinion flank contacts with the mating gear fixed occur at ±3.5° and ±2.75°. The cable touches the housing and plug only. These checks cannot determine clutch strength or elastic deflection.
- The 1,440 Hz Rapier model uses 22 solver iterations, 3 g spheres, friction 0.32, assumed transmission efficiency 66%, 4 mN·m drag and a torque cap of 24 mN·m. A motor servo drives one constrained rotational degree of freedom. The wheel angle is solved. Contact geometry uses boxes, a fixed rotor subdivision checked against occupied plate cells, and convex curved ramp approximations. The caps sit above the ball travel and are excluded from the solver. The program rejects contact with their underside. Replay positions are rounded to 0.01 mm at 60 Hz. At the highlighted fault the selected ball uses its recorded physics-step position.
- Unmeasured quantities include real friction, motor current, gearbox backlash under load, bore wear, cap extraction force, mount stiffness and ball variation. A wider rotor also needs a physical guard before powered bench operation. No reverse clearing cycle is implemented.

## Physical acceptance

Isolate power first. Check each of the six throats individually with both gauges. Rotate through the full sweep by hand. Check interference, cap security, cable clearance and axle play. On a guarded fixture, start empty and then run single balls. Increase fill gradually. Mark the wheel home independently of the motor. Count deliveries at the tray and record any misses, double feeds, stalls, delays or home drift. After a fault, isolate power before inspection. Repeat full loads separately and mixed. Use measured balls and record the surface condition. Real tests are still outstanding.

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
python load.py
python verify.py
python test_motor.py
node cache.mjs
python wrap.py
```

The supplied library.json is the required LDraw subset. Geometry converted to triangles for display. Author and license notices appear under Build + tests and in the ldraw directory. Optional film.py and preview.py require Playwright and Chromium. The film also needs FFmpeg.
