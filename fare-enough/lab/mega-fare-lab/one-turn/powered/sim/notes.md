# Common crank test

The primary run uses 240 Hz. Each of the five flat treads travels 32 mm, with centers 16 mm apart and 22.4 mm rise. The first tread starts flush. The bin floor is a tilted 240 × 128 × 9.6 mm box, with its top front edge at (−1.1, −0.116) mm. The transverse rail starts at (100,112,−64) mm in the 12° tilted assembly. All 300 balls start in the bin.

At the start of a one-second revolution, the controller checks occupancy. Three or more balls in the rail inhibit the next revolution. The bank finishes a full turn even if another row arrives. After all catches, park.mjs suppresses empty restarts, retaining the last whole turn and the gate return. No load-bearing motion is modified by parking. A receipt needs the same ID entering the cup and settling below y=4 mm at under 30 mm/s for at least 100 ms. The model removes that ball, as if the cup were emptied immediately. It requires the prior receipt before a new stroke.

Run from this directory after installing dependencies in the One-Turn root.

```sh
for i in 0 3 4 5 6 7 10 11 12 20
do
  node run.mjs "$i"
done
node slow.mjs
node run.mjs 22
node run.mjs 23
node check.mjs 0 3 4 5 6 10 12 20 22 23
node rejected.mjs
```

The 300-ball runs are 4 (18.5 mm), 5 (18.8 mm), 6 (18.2 mm). The 60-ball runs compare whole turns (0), mid-cycle interruption (3) and slower front-gate travel (20). The last takes 270 ms per direction, opening at 380 ms and returning at 820 ms. Earlier commands use 180 ms starting at 380 ms, and 190 ms starting at 870 ms. Trial 21 repeats trial 4 with the slower front timing of trial 20. Trial 11 uses undersize 16 mm stock as a double-feed control. Trial 7 repeats the nominal geometry at 120 Hz.

Motion files record XYZ in tenths of a millimeter at 20 Hz with delta coding and gzip compression. Times in the event logs exclude the 600 ms settling period.

## How to read the evidence

A completed cycle has exactly one distinct crossing, the same ID settled in the cup before the next command, and a finished gate stroke. The simulator waits until a ball is staged. Test the maximum interval between starts separately to detect starvation. The first command time is relative to the end of the 600 ms fill period. The fixture assumes a continuously waiting user and a cup that empties after each receipt. The 300-ball runs each use identically sized spheres within a run. No mixed-size or out-of-round lot has been qualified.

The 120 Hz simulation was rejected after 93 catches for 1.0284 mm of simulated sphere overlap. The original timing runs use 240 Hz with eight solver iterations, two internal iterations and an 8 mm speculative contact range. Higher rates can change both the contact trace and measured peak load. A failed collision test documents a numerical or mechanical problem that needs investigation. It does not prove a physical jam.

Each step checks wall contacts including cup, both banks and both gates from Rapier manifolds. The sphere overlap test compares all neighboring centers after each step. There are no sphere-to-sphere force measurements. The zero force field on that row is unmeasured. Other audit forces are single-pair normal impulse sums per time step. peakN is the maximum vertical normal component summed across an alternating group. peakFingerNormalN is the largest blade contact pair. The kinematic drive has ideal position control, no inertia or backlash, perfect occupancy knowledge and no power limit. These are collision-envelope results. Hardware clearance and structural capacity require independent checks.


### Results at 240 Hz

| Trial | Diameter in mm | Dwell receipts | Clock turns | Longest gate-to-catch interval in s | Maximum overlap in mm |
|---|---:|---:|---:|---:|---:|
| 4 | 18.5 | 300/300 | 57 | 1.1959 | 0.6627 |
| 5 | 18.8 | 300/300 | 59 | 1.2000 | 0.8388 |
| 6 | 18.2 | 300/300 | 58 | 1.1959 | 0.7997 |
| 20 · slower gate | 18.5 | 60/60 | 17 | 1.2208 | 0.5114 |
| 23 · slower gate, 12 iterations | 18.5 | 300/300 | 55 | 1.2250 | 0.9417 |

The gate starts on demand after priming. In trials 4, 5 and 6, the interval between starts was exactly two simulated seconds. The highest observed queue was nine balls. A stop threshold of three does not imply capacity for only three.

Trial 21 uses the same 300-ball seed as trial 4, with only the front-gate timing changed. The simulation stopped at 133.2958 s after 66 settled receipts. The right wall contact reached 1.0486 mm, crossing the 1 mm numerical rejection criterion. The maximum finger contact depth was 0.1419 mm. In the last replay frame ball 69 is approaching the right wall about 35 mm before the stairs. This test does not establish physical compression, damage or a failed release.

The replay projects continuous-angle kinematic motion and simplified contact volumes. For example the treads use rectangular faces extended below the accessible swept zone. No brick-to-brick operating gaps, frame compliance or measured drive load are inferred. Command-to-receipt latency excludes the wait for an initial staged ball.


### Solver sensitivity at 270 ms

Trial 23 repeats the 300-ball trial 21 at 240 Hz with twelve solver iterations per step. It delivered 300 distinct spheres singly. The largest contact depth was 0.9417 mm at the bin floor. Peak blade pair and stair bank normal loads were 1.9672 N and 2.0504 N. The lift returned to bottom dead center at 601.4958 s, then the gate stroke completed at 601.7125 s. The 8-iteration rejection remains important. Changing solver settings does not establish a physical repair. Check the actual load transfer, tolerances and reaction forces on a guarded fixture before driving a full bin.

Trial 22 independently changes the step rate to 360 Hz with the original eight solver iterations. This produced 300/300 cup receipts, 55 full revolutions and a 1.2445 s longest command-to-receipt interval. Maximum simulated overlap was 0.7496 mm. Peak blade pair and stair bank loads were 1.9229 N and 2.8048 N. All three slow full-bin solver configurations use the same initial fill and controls. They test numerical sensitivity, not independent field reliability. Peak force estimates remain sensitive to solver settings.
