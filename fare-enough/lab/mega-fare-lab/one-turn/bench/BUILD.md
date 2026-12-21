# One Turn | Two bench machines

Open One-Turn.html in a WebGL 2 browser. Drag to rotate, pinch to zoom, tap for a part number. Under Build, use By piece to see the next placement in teal. The caption gives its intended color. Bench notes exports each model, inventory and trials. All replays run locally.

Start with Orbit. The turntable locks the two groups together and you can inspect the pickup through the open pocket. Check manual alignment first. Rise depends more on the speed of your hand.

| Model | Pieces | Stud base | Test load | Input | Moving pieces |
|---|---:|---|---|---|---:|
| Rise | 125 | 16 × 8 | 3 | Lift 25.6 mm | 33 |
| Orbit | 127 | 16 × 16 | 6 | Half-turn | 44 |

Both are unbuilt prototypes for 18.5 mm inert spheres. The counts include the complete bench assemblies, with both halves of the turntable counted. Test spheres are separate. These designs omit the motors, phone, electronics, large hopper and removable drawer of the powered studies. No contest palette or color availability has been verified. No food-contact assessment has been made.

## Build and inspect

The Mini folder includes the LDraw models, parts inventories, placement tables and test log. Each placement table numbers the parts in file order. Coordinates start at the back left corner of the base when looking from the front. X goes right, Z goes toward you, and height starts at the underside of the base. Width and depth use studs. Heights use plates. Rise's yellow handles extend beyond the base. The last column lists estimated stud connections in the finished assembly. A part may join its neighbors in a later step. The moving joints are separate from the stud lists.

### Orbit

1. Build the plinth and drop deck. Keep the white tiles level. Confirm the well is accessible from the right. Sight straight through the deck opening into the well.
2. Clip 60474 onto 61485. Check the empty bearing before adding the rotor. Build outward from the center, supporting loose perimeter pieces until the next layer ties them in. The two rectangular pockets must remain open.
3. Install the bridge and clear column. Each half-turn should swap the feed and outlet pockets. Square the black rim tile to the fixed yellow marker. The marks provide visual alignment only. There is no detent.
4. Start with one sphere. Rotate the exposed rim through 180° in about 1.56 seconds, then pause. Recover the ball from the right. Load six only after checking the empty and single-ball cycles. Stop if the second sphere wedges at the feed edge, the rotor scrapes or the bridge lifts.

### Rise

1. Lay the smooth bottom tiles and guides. Install the three 4569 slopes high at the left, low at the lift. Their upper ends overhang the supports. The white 4161 lift slope also descends to the right. Keep the white catch lip at the model height.
2. Assemble the moving block separately. Set it on the white tiles before installing the two red stops. The block slides between the guides. The upper stops retain it by the yellow side tabs. The nominal side gap is zero. Check free movement and return without balls. Do not force a tight slide.
3. Roll one sphere from the high end. Then put one on the lowered lift and two on the ramp. Raise both tabs evenly over about 0.32 seconds. Hold at the top until the ball clears, then lower. Remove the ball from the top of the well before repeating.
4. Watch the second ball. An earlier 0.58 second ascent let two 18 mm balls pass on the first stroke. That failure remains in Mini/slow-rise.json. Stop if a second ball rides the lift, the wall flexes or the lift binds. A speed-independent gate remains an open design problem.

## What was checked

The assembly check uses actual LDraw stud locations against estimated mating footprints. It finds two connected groups per machine. Rise has 92 fixed and 33 moving pieces, Orbit has 83 fixed and 44 moving. The check samples 81 lift heights and 721 wheel angles with rigid part envelopes. It checks the turntable pair separately. It does not measure socket engagement, assembly strength, tolerances, hand access or wear.

Rapier prescribed the motion of the moving group. Free spheres respond to gravity and contact. The solver uses boxes, a cylindrical turntable top and slope surfaces. It omits studs, seams, flexible parts, guide friction and required input force. An exit is the first crossing of the far lip plane for Rise or the plane below the deck for Orbit. The separate catch check requires the sphere in the well at floor height. Collection removes the ball at each cycle boundary. The slow-speed check uses 15 mm/s.

| Separate simulation series | Fills | Single exits | In well | Below 15 mm/s at collection | Peak sampled contact overlap |
|---|---:|---:|---:|---:|---:|
| Rise, 18.5 mm refills | 100 | 300/300 | 300 | 300 | 0.313 mm |
| Orbit, 18.5 mm refills | 50 | 300/300 | 300 | 294 | 0.622 mm |
| Rise, varied tests | 24 | 70/70 | 70 | 70 | 0.310 mm |
| Orbit, varied tests | 24 | 139/139 | 139 | 134 | 0.580 mm |

Each refill is a fresh simulation with changed initial offsets, friction and timing. No continuous 300-ball endurance test was performed. The separate cases vary diameter from 18 to 19 mm, friction, stroke period, solver rate or starting quantity. The video shows the first three cycles of each nominal replay. The viewer shows the full short runs.

## Earlier powered machines

Open Powered/Powered.html for the recovered 996-piece Rise and 612-piece Orbit. Its viewer includes the failure replays. The two MPDs and counts are the original working copies. The archive viewer embeds the replay assets and omits external camera and live motor links. The powered tests are historical. Rise recorded 150 transfers in a two-stage simulation and stopped after 11 in the 300-ball stress trial. Orbit missed index 51 in the Deplete run and left two of sixty. The historical joint check covered selected subassemblies. Never infer a bench pass from these replays.

## Reproduce

With Python 3, NumPy, Node 24 and npm, run the following from the unpacked package root. The viewer itself needs no install. The scripts use the bundled LDraw geometry subset by default. The original LDraw library can also be supplied in LDRAW_ZIP. The bundled geometry includes author and license headers. See ldraw for the licenses. Three.js renders the meshes and Rapier runs the ball tests.

```sh
npm install --no-save @dimforge/rapier3d-compat@0.21.0 esbuild@0.28.2
cd Mini
bash run.sh
python3 repeat.py
python3 record.py
python3 wrap.py
```

The last step writes a new viewer in Mini. Replaying the slower failure uses the same geometry and Rise case 3 with phase divided by 0.29 in the ascent easing function instead of 0.16. Simulation results can vary by runtime.
