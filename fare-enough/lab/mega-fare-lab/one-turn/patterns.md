# Move one ball

At a 20 mm outlet with walls rising 30° above horizontal, the first five 16 mm disks clear by 613 ms. Move only the middle disk diagonally down and right by one grid step. Three clear by 233 ms. The last two remain wedged at two seconds. This result holds at 6, 10, 16, 20 and 30 contact iterations in this screening model. The default sweep finds six candidate arches in 48 runs. These selected cases cannot estimate a real failure rate.

## Reproduce

Run from the directory containing patterns.js or load it in a browser and use PatternScout.

```js
const p = require('./patterns.js')
for (const variant of [0, 1]) console.log(p.drop({mouth: 1.25, angle: 30, variant}))
console.log(p.scout())
console.log(p.life(1103).length, p.life(3, 1).length) // 116, 0
```

The two loads come from the R-pentomino and a single diagonal move from cell (1,1) to (2,2), top left origin. The discrete B3/S23 automaton stops at generation zero for mechanical initialization. Gravity takes over. Use p.pair(d) to get two arrays of five [x,y,z] centers in millimeters at pitch 1.02d. Translate both by the same vertical offset into the clear part of the hopper, y upward. The separate life function checks the cellular analogy independently.

The probe advances equal sliding disks by 1/240 second under 9810 mm/s². Ten position projections per step use slip cap 0.25 times normal correction and 0.997 velocity retention per step. The mouth is measured in diameters. Offset is a lateral shift in diameters. An exit requires the whole disk below lip level. A candidate arch requires contacts spanning both walls within 0.005 diameters and all remaining speeds below 0.01 diameters/s for the last half second. No spin, full-bin pressure, motor, surface calibration or third dimension. Solver sensitivity matters. At 1.4 diameters and 45°, changing iterations from 10 to 20 clears a previously detected arch.

## Task prompt

Design a wide gravity intake feeding an isolated single-ball meter. Specify outlet width in measured ball diameters, slope from horizontal, support points and transfer stroke. Run the five-ball pair, then a loaded bin with diameter extremes. Report contact IDs, exit times, gate angle, and any motion needed to clear a bridge. Count a vend only at the downstream sensor.

## Mutation prompt

Retain the failing pair. If both walls support a stationary chain, change one intake property, either slope or mouth width. Keep final metering geometry fixed. If two balls escape in one request, freeze the intake and advance the upstream cutoff before opening the lower gate. Replay both loads, their mirrors and unseen offsets. Reject a repair that trades blockage for doubles. Rewrite this operator using the earliest unresolved failure in the child trace.

## Evidence

[Life Lexicon](https://playgameoflife.com/lexicon/R-pentomino) documents the R-pentomino. [López-Rodríguez et al., Physical Review E 99, 032901](https://doi.org/10.1103/PhysRevE.99.032901) report how hopper geometry affects clogging in two-dimensional silos. The numerical trial results above come from this module.
