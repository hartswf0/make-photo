# Two powered stops

[gates.py](gates.py) generates the replacement cross trough in local LDraw coordinates. The tiled running surface starts at 0, 0, 0 and heads along +Z. Two Boost Interactive Motor 26913 units are fixed to the outer wall by a pair of 2780 pins each. A separately tiled bed supports each casing. The model includes a 28738 hub and two 23816a plugs. Provide independent support under the hub and the lane. The ribbon paths are routing proposals.

A 3706 spindle passes through the two 6541 journals with 3713 bushes flanking a 3648 pinion. Each 3743 rack section has ten teeth over 32 mm. A 24-tooth pinion advances the slider 76.8 mm per full turn. The front gate starts 3 mm above the floor and retracts 31 mm. The holding blade starts at 34 mm and descends to 17.6 mm. Its three vertical tiles meet a plate carrier above the ball path. The wall rails and cross ties constrain the two carriers.

## Separate gate check

Run `LDRAW_ZIP=/absolute/path/to/complete.zip python verify.py` in this folder with NumPy, python-fcl and the matching One Turn stand scripts installed. The [result](audit.json) covers 406 references. The 353 fixed brick bodies of the trough have one nominal stud adjacency graph and no overlapping rectangular cores. The graph excludes the hub, pins, motors and moving assemblies. Four mounting pins, four journals and both motor positions were checked. In 81 sampled simultaneous fractions of the two strokes, the only detected moving-to-other-group surface contacts surviving the 0.05 LDU bounding overlap filter were shafts in journals and motor sockets. This excludes same-group contacts. The motor shortcut contains a fixed socket mesh. Check the true rotating fit at assembly.

## Hold for bench work

The original 0.18 s eased opening asks for 211 rpm peak on the front spindle. That exceeds the loaded 9 V reference in the [drive screen](../check/notes.md). Retest slower travel and update the escapement interlock before driving hardware. Calibrate the encoder zero at each closed stop. Measure backlash, rack retention, tooth contact, blade bending, slider drag and mount loads with both directions gravity-biased. The holding rack has 0.8 mm more nominal base-to-axis spacing than the front rack. Surface clearance cannot prove useful tooth engagement. Nominal three-stud blade widths have no modeled running allowance across the lane. No complete machine collision test, flex, tether clearance, real motor timing, strength, sensor feedback or cup delivery is certified by this local check.
