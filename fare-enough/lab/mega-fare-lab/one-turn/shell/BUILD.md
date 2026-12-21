# Orbit 08 · LEGO bench notes

[Open the workshop](./) · [Download the kit](Orbit-08.zip) · [Earlier custom experiments](lab.html)

Each machine in this edition is assembled from official LDraw references. The spheres are test loads. Colors mark functions and have not been checked against production palettes. The MPDs are grouped CAD layouts, not verified step-by-step instructions. Counts include the motor and hub where present, exclude the balls, and treat each top-level part reference as one item. The plug is a separate reference even though it comes with a cable. No wire path is modeled.

## What to open

| Assembly | References | What moves | Open issues |
|---|---:|---|---|
| [Orbit](guard.mpd) | 743 | Motor, two reductions and eight pockets | Reaction loads, edge support, tray access, contact warning |
| [Spiral](coil.mpd) | 70 | Gravity feed over five 3298 slopes and six 11267 slides | Brace the hopper, gauge the seams and design the interface to Orbit |
| [Auger](auger.mpd) | 152 | 32 offset 3709b plates on a 50450 axle with 4032a keys | Check flight spacing, end retention, external supply and speed |
| [Cam](cam.mpd) | 661 | Same drive with a flat disc and stepped deflector | Check sharp step corners and trapping at the lip |
| [Opposed sweeps](pair.mpd) | 60 | Parallel shafts with two 40T gears | A hand-driven gear test. No concentric outer rotor or hopper |
| [Zipper](zipper.mpd) | 572 | Eight stationary lanes merging to one | Needs a stand and flow trials through the stepped corners |
| [Tumbler](drum.mpd) | 88 | Two 140T rims on eight 7L axle bridges | Hand-turned rotor. Needs rollers, drive and outlet |

The spiral and the five alternative mechanisms are separate bench studies. Only the inclined Orbit variants have 30-ball contact data. The other animations show the intended motion. No SLA or printed shell is required for these layouts.

## Inspect the drive

1. Open **Drive**. The underside faces the camera. In the MPD, locate the red 32316 beams at Z = 100 and 140 LDU. Each has one 2780 pin at the middle facing the 21980 motor and two at X = ±40 entering the fixed 2444 and 3738 plate stack. Test for pullout and case rotation. The hub tray sits separately under one edge.
2. Enable **Cutaway** in Drive. The input 3707 axle at Z = 120 carries an 8T pinion at Y = 103. It meshes with a 40T on the compound shaft at Z = 60. On that same shaft an 8T at Y = 63 drives the output 40T at Z = 0. Each pair is three studs apart. The second mesh reverses the direction again. Input, intermediate and final angles scale as +25, −5 and +1.
3. The 3737 output axle engages two round 4032a plates. The rotor uses overlapping plate courses with a tiled face. One 45° index takes 3.125 input revolutions. The viewer rotates the 47157 motor socket separately from its housing. No encoder, stall protection, clutch, wire routing or closed-loop indexing is demonstrated.
4. In **Top**, compare the downhill edge of the original pickup with the raised-wall version. The center of the lower wall moves from nine studs to eight from the axis. The smaller pockets stay three studs square. The wall keeps the queue closer to the pocket path. The 24 × 24 stud platform is larger than the earlier compact case. The stand tilts it by arctan(280/380), about 36.4°. CAD is in the local build frame. The viewer applies the slope.
5. The upper outlet is four studs square. The receiving well under it is closed. The solver removes each stationary catch after 0.1 seconds. A physical build needs a removable tray or an open chute and a test with the previous ball still present. Do not treat the simulated removal as automatic unloading.

## Failure record

| Configuration | 19 mm | 20 mm | Alternating | Finding |
|---|---:|---:|---:|---|
| [Original](small.mpd) | 17 | 16 | 17 | The pile settles beyond the pickup path |
| [Wider pockets](wide.mpd) | 30 | 30 | 29 | Multiple exits in one index, plus a loss in the mixed run |
| [Larger orbit](pitch.mpd) | n/a | 30 | n/a | One size tested |
| [Inboard guide](inner.mpd), merged surfaces | 30 | 30 | 30 | Combining flush faces hides sensitivity to seams |
| Same geometry, individual boxes | 29 | 30 | 30 | Ball 24 goes over the downhill rim with 19 mm balls |
| [Two extra courses](guard.mpd), individual boxes | 30 | 30 | 30 | One startup index, then 30 singles in each run |

[Inspect the escape](./#seam-19). Ball 24 rises high in the pile and crosses the rim around 9.1 s. It passes the 200 mm loss boundary at 9.2604 s. The escape trajectories in this and the wider mixed run cross the outlet height outside the well. A lateral port check at the recorded frame nearest the crossing excludes both from the exit count. Two additional courses use 50 bricks and add 19.2 mm to the wall. Compare the same time in [the new wall](./#guard-19).

[Inspect peak contact](./#guard-20-peak) with **Peak contact**. At 5.4021 s, ball 28 reaches 1.080 mm of numerical overlap at element 431, a 3004 brick on the downhill fence at LDraw (100, −80, 150). Its center at that instant is (23.33, 25.65, 53.90) mm in the local frame, positive Y above the bed. This exceeds the 1 mm screening threshold. Peak overlap is 0.721 mm for 19 mm and 0.763 mm for mixed. Overlap reports solver penetration, not measured clearance, material compression or force.

[Slower 20 mm replay](./#slow-20). Extending the index from 3.5 to 4.2 seconds kept the same 30 catches, with at least 3.926 seconds between exits. Peak overlap fell to 0.978 mm at 23.2667 s, again at brick 431 with ball 28. The 0.022 mm difference from the screening threshold is too small to call a robust margin. Only 20 mm was repeated at this speed.

## Limits and physical checks

The contact screen uses Rapier 0.21 at 960 Hz, a 30 Hz recording, friction 0.32, 3 g spheres and a 3.5 s smooth position index. A common start grid is used within each comparison family. The inboard and raised-wall runs start the load 14 mm farther uphill than the original wide-bowl studies to avoid intersecting the new wall. The bed, wheel, well and enclosure use oriented boxes from part bounds with top studs suppressed. Internal studs, edge radii, seams within a solid, flex, backlash, cable tension and motor torque are not solved. The wheel is prescribed even under load. A recorded pass is one deterministic trial per load. There is no estimate of hardware reliability.

The viewer reads the MPD part lines and the library triangle cache. Only the payload is rendered with generic spheres. The 30 emotion labels identify individual balls in the replay. A common pool cannot select a requested emotion. The tests use inert balls. This is a mechanical prototype for study, with no medical or dosing application.

[Connection data](checks.json) lists one-based reference pairs in MPD order. Nominal edges come from transformed stud positions beneath part footprints, compatible pin/shaft bounding overlaps and slide supports. These checks can miss interference, a wrong socket or a weak connection. A single graph component does not prove a legal mating or a valid assembly sequence. No automated load or swept interference certification was performed.

Start by securing both runners on a bench fixture. Check the edge contacts and resist side tipping. With power disconnected, inspect the pin engagement, hand-turn both meshes through a full wheel revolution, and check pocket clearance at the shelf. Test the upper port and tray with one inert gauge ball. Check the highlighted fence contact with 20 mm balls. Instrument motor current, index position and outlet events before endurance tests. Stop at the first double, loss, jam, missed pickup after priming or loosened mount.

## Reproduce

The ZIP root contains the CAD, code and the original LDraw subset. Use Python 3.12 and Node 24. From its root run the following commands.

```sh
python -m http.server 8000
# Open http://localhost:8000/brick/
```

In another terminal run the checks or regenerate the studies.

```sh
python -m pip install -r brick/requirements.txt
python src/verify.py
LDRAW_ZIP=missing.zip python src/export.py
(cd brick && node cache.mjs)
cp brick/package.json .
npm install
python src/runs.py
```

The generator uses complete.zip from the [official LDraw library](https://library.ldraw.org/updates) if present. Otherwise it reads brick/library.json. Collision IDs in merged studies refer to merged boxes. Other IDs are MPD row numbers among part references. Replay files contain gzip-compressed little-endian int16 deltas. Each 30 Hz frame has the angle in milliradians followed by 30 XYZ positions in tenths of a millimeter. X = 32767 means the sphere has left the solver.

LDraw geometry © the authors credited per file in brick/library.json. The viewer cache is a triangulation made with Three.js LDrawLoader. See [LDraw attribution](../ldraw/CAreadme.txt), [CC BY 4.0](../ldraw/CAlicense4.txt), [legacy terms](../ldraw/CAlicense.txt) and [Three.js license](../ldraw/three-LICENSE.txt). This is an independent design study.
