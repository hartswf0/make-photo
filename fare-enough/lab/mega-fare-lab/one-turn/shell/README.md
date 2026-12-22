# Orbit 07 · Shell feeder

[One Turn index](../) · [Orbit 08 LEGO workshop](./)

[Open the test stand](https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/one-turn/shell/lab.html) · [Drive](https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/one-turn/shell/lab.html#shell-20-motor) · [Test 19 mm](https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/one-turn/shell/lab.html#shell-19-run) · [STL](Shell-23.stl) · [Earlier Orbit 06](../orbit/)

A set of six digital test fixtures for inert balls. The main fixture connects the shell magazine to a ten-pocket inclined wheel and a tray. The five alternatives are independent experiments with their own exit boundaries. One shared color key identifies 30 emotions. A FIFO magazine cannot select an arbitrary emotion.

![Shell magazine, wheel and gate timing](Orbit-07.svg)

## Shell geometry

[ConstrucBIM’s Short](https://youtube.com/shorts/XwJaUpqoY8k) inspired the three controls. This adaptation holds the aperture width constant to enforce single file. It uses dimensional radius and rise instead of normalized biological parameters. The reference values are design choices.

For turn coordinate u from 0.039 to 2.12, the centerline radius is D × Wᵘ. Its height above the wheel center is 83 + T × (Wᵘ − 1) / ln W. In the default design W = 1.19, D = 48 mm, T = 77 mm. Clockwise or counterclockwise depends on the viewing direction. Feed always runs from large radius to small. The 30 balls start preloaded along the lane. This test does not establish that a loose pile will enter the lane without bridging.

[Shell-23.stl](Shell-23.stl) contains the swept open channel only. Set units to mm. The inner width is 23 mm, the side walls are 2.5 mm thick and 25 mm high, and the base is 3 mm thick. The 256 segments form one oriented closed material surface with 4,108 triangles. Parameter edits regenerate the STL. Recheck support spacing, sweep interference, build volume, surface finish and wall fit before fabrication. This is a custom part outside a LEGO-only inventory.

## What turns

The blue 21980 WeDo motor fits between schematic side rails on a saddle with two 2780 face pins into a 3701 bearing brick. The illustrated input, intermediate and output axes are at −48, −24 and 0 mm on the local X axis. Two parallel 8T to 40T pairs have 24 mm spacing and a 25 to 1 reduction. The output cross axle is shown reaching the center of the custom hub. The visualization uses the existing [LDraw part geometry](../powered/partmap.json) and [author records](../powered/library.json). The cross socket, bush retention, service wiring, fastening of the support brackets, bores through the plate and the two stop actuators still require detailed CAD. The reference solids do not contain manufacturing cutouts. No physical mount or total LEGO inventory is certified.

The upper stop descends 5 mm and restrains the second ball. The lower stop then lifts 19 mm and closes again before the upper stop withdraws. Gravity delivers the leading ball to the low side of a 45° face. A fixed 30 mm square port sits 43 mm uphill from center. The wheel advances 36° in 2.25 seconds of a 3 second cycle. Smooth acceleration gives a peak motor command of 100 rpm. The port is separated from the waiting column. There is no clutch performance claim.

The Rapier tests prescribe positions for the moving boundaries. The motor, gears, saddle, supports and actuators are visual references outside the collision solver. Balls carry 3 g each and use a nominal friction coefficient of 0.32 at the contact surfaces. No feedback controller is connected. The tray clears a ball after its center stays within the catch region, within 0.4 mm of resting height and below 5 mm/s for 0.10 seconds. This assumes immediate removal. A practical controller must inhibit further motion if the cup remains full, an encoder stalls or the inlet cannot confirm one ball.

## Retained test readings

The earlier workspace became unavailable before the trajectories could be archived. These are retained numerical readings from development. The rebuilt geometry and worker can generate fresh trajectories. Solver versions, roundoff and small changes in geometry can affect outcomes. The initial shell animation is a path illustration. Use **Run contact test** for a new calculation and **Log** to save its events and positions. Positions are replayed at 30 Hz, so the solver peak can fall between displayed samples. The point targeted by **Peak contact** comes from the solver. A solver overlap is a diagnostic, not a measured indentation.

| Fixture | Diameter in mm | Endpoint | Count | Peak overlap in mm |
| --- | --- | --- | ---: | ---: |
| Shell, 3 s cycle | 20 | Settled tray | 30 | 0.883 |
| Shell, 3 s cycle | Alternating 19 and 20 | Settled tray | 30 | 0.859 |
| Shell, 3 s cycle | 19 | Settled tray | Unconfirmed | — |
| Revised shell, 1 s cycle | 19 / 20 / alternating | Port | 30 / 30 / 30 | 0.872 / 0.768 / 0.772 |
| Earlier continuous rim mesh, 1 s cycle | 19 / 20 | Port | 30 / 30 | 2.602 / 2.423 |
| Angled auger | 19 / 20 | End of screw | 30 / 29 | 3.306 / 5.360 |
| Cam disc | 19 | Port | 30 | 0.510 |
| Spiral with opposing tabs | 20 | Center port | 13 | 9.380 |
| Staggered zipper | 19 / 20 | End of lane | 16 / 16 | 1.121 / 0.936 |
| Twin tumblers | 19 | Second port | 30 | 10.416 |

The 20 mm shell trial first caught ball 01 at 15.449 s and ended at 102.392 s. Its largest overlap involved ball 24 against the lower guard at 69.529 s. The alternating trial ended at 102.451 s. The earlier 20 mm fast trial hit its largest overlap on ball 13 at 14.825 s at the rim. Splitting the collision wall into 64 tangent boxes reduced the solver error. This is a numerical change. The physical feed changes were a setback at the lip, a steeper track, timed stops and a centered pickup pocket. The fast profile would require about 703 rpm and is for contact comparisons only.

Reject a run for any escape, missing ID or numerical overlap above 1 mm. The auger and twin tumbler illustrate why a count alone is insufficient. The paired drums have peripheral guide rollers with prescribed rim motion. The counter-rotor uses independently driven tabs. Neither includes a full gear train. The passive version of the zipper model bridged at the upper forks. Sequencing the inlets helped, then the right branch blocked near the final merge. The cam disc has a promising 19 mm port test but still needs a catch and a full load matrix. No measured reliability or medical use is implied.

## Reproduce

Serve the entire One Turn directory so adjacent vendor, LDraw and powered assets resolve. From this directory use a recent Node runtime with the vendored Rapier module.

```sh
node check.mjs
node --expose-gc batch.mjs shell 19
node --expose-gc batch.mjs shell 20
node --expose-gc batch.mjs shell 0
node --expose-gc batch.mjs shell 20 old
node --expose-gc batch.mjs shell 20 fast
node --expose-gc batch.mjs merge 20 passive
```

Keys are shell, auger, disc, rotor, merge and drums. Size 0 alternates 19 and 20. Batch output includes JSON plus compressed interleaved 16 bit XYZ triples for 30 IDs, 0.1 mm units, X = 32767 after removal. Ball IDs in the event arrays are zero based. A failed acceptance check returns status 1 after writing the files.

Mechanism references include [Engineezy’s sorter](https://www.youtube.com/watch?v=lDw0dpjH_HI), [disc](https://www.youtube.com/watch?v=1S8mjZo8tJo), [opposing spiral](https://www.youtube.com/watch?v=L-nDIIqNfVs) and [stream gate](https://www.youtube.com/watch?v=JuT-ZfVuxrA). The models interpret the supplied brief independently. The reference videos’ proposed performance numbers are not used as test results.

