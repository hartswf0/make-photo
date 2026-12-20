# Cassette 01 · physical build and rejection plan

Start with **Assembly.html** for the reference or **D6.html** for the shallow test variant. Load.mpd and Release.mpd are views of the *same* 159 parts. Open Load.mpd in an LDraw editor with the standard parts library and follow the STEP records inside each submodel. Release.mpd is the alignment gauge at half a turn. Core.csv is the order list for one cassette. Colors are suggestions. Rebuild all models, parts lists and maps with `python3 make_core.py`. No packages are required.

**Prototype status.** No physical cycles have been run. Work with dry, nonfood test spheres under adult supervision. Keep loose balls away from small children. Enclose the crank and gate, anchor the tall bin to a rigid bench, and disconnect power before servicing. Treat the hopper, frame, sleeve, sensor fixture and motor mount as separate fabrication jobs. The MPDs describe the moving mechanism, guides, roof and crank. The Sand3D model establishes the larger layout.

## D6 · shallow test variant

[D6.html](D6.html) shows the individual layers. [D6.mpd](D6.mpd) and [D6-Release.mpd](D6-Release.mpd) show 168 LEGO pieces and **two custom components** in green and translucent yellow. Use [D6-Core.csv](D6-Core.csv) for LEGO counts only. The remaining sections describe the 19.2 mm reference. For D6, override those dimensions as follows.

| Feature | D6 change | Bench consequence |
|---|---|---|
| Shuttle | Replace the first 7 bricks with matching plates in two courses. Add one 2×3 plate and one 3×3 plate beneath the tower. | Deck Z 16.0, unchanged crank center and stroke |
| Shear edge | Same three 54200 slopes | Toe at Z 11.2 and heel near 16.0. Effective rise about 4.8 |
| Mask | 88 × 39.2 × 5.6 smooth insert under the cover. Span X −14 to 74, Y ±19.6, Z 16.8 to 22.4. Square hole 22.4 centered at X 0, Y 0 | Only 0.8 running clearance above tiles. A 16.5 ball has 0.3 overhead. Gauge under load before use |
| Feed | Square sleeve, ID 20, OD 22, from Z 16.8 to 45 | Bore matches the simulator. Break sharp edges and fit flush to mask bottom |
| Funnel | 20 to 128 opening, 55° above horizontal. Vertical rise 77.12, panel face height 94.15. Rim at Z 122.12 | Lower the support ring to the rim. Straight bin target 112, equivalent to 11 brick courses and 2 plates. A 12-course wall adds 3.2 headroom |
| Stir | 3 × 12 × 7 paddle at Y 0, Z 58. Center moves from X −12 to −8 | Separate 4 mm linear excursion. No installed actuator or verified timing |

The mask is a fabrication envelope. Place the mask against the underside before fitting the cover. Register it from the sleeve. Secure it with a removable clamp or countersunk retainers outside the travel path, checking the underside for protrusions. The particular clamp, insert stiffness and allowance for the LEGO underside are unresolved. Measure the gap along the entire stroke. Reject sag, a seam that catches the sphere or a raised roof. A 16.5 mm sphere projects 0.5 above the moving wall. Hand test the upper diameter limit before connecting the motor.

The optional paddle needs a guided rod, a sealed wall penetration, travel stops and a separately controlled actuator. It appears in the full layout only. The one-motor firmware does not drive it. Perform an A/B test with the paddle removed and then a guarded independent fixture. Do not treat a simulated 4 mm stirring result as a prediction for the unstirred LEGO cassette. The drive ratio and controller gate remain unchanged. The simulator idealizes the ramp, guide lengths and surface texture.

## 1 · Reference

All dimensions in mm. From the motor side, +X is right, +Y is away, +Z is up. The tiled surface under the ball is Z = 0. Origin is centered under the inlet. Stud pitch 8, plate 3.2, brick 9.6. MPD coordinates are (2.5X, −2.5Z, −2.5Y), with Y down in LDraw.

| Feature | Nominal | Check |
|---|---|---|
| Bed | X −92 to 76, Y ±28, Z −9.6 to 0 | No lips across tile seams |
| Guides | Inner faces at Y ±20, top 22.4 | No twist. Slide by hand without lifting |
| Carriage | 14 × 5 studs including tower | 24 × 24 clear pocket, height 19.2 |
| Deck opening | X 36 to 60, Y ±12 | Clear through all three courses |
| Feed sleeve | 19 ID, 22 OD, length 34.4 | Lower end at Z 20, held independently |
| Eccentric | Center X −56, Z 9.6, radius 24 | One full turn for one out-and-back stroke |

The trailing three 54200 slopes face downhill toward the pocket. The low edge begins around Z 14.4. A centered 16 mm pair puts the second ball's bottom at 16, penetrating a square-edged 19.2 shelf by 3.2. The slopes aim to lift that ball. An off-center first ball, friction or rough seams can still cause a pinch. The 19 mm bore controls only the upper ball. Test the pair from every pocket corner before applying power.

## 2 · Hand test the cassette

1. Build the runway and shuttle separately. Press every tile flush. The two guide rows stay studded under the cover. Put the yellow fork over the front side of the runway. Its two tines straddle an 8 mm vertical slot. Press the cover on the guides, starting one stud left of inlet center. The sleeve slot opens to the left.
2. Hold the carrier level, slide from X = 0 to 48 and back twenty times. Pass a 16.5 mm ball through the discharge and then through the sleeve. Check clearances with the full roof installed. Any drag, side rocking that lifts a tile, or loosening of a hanging tine is a failed trial.
3. Push two 32449 thin beams side by side onto a 3705 4L axle through one common end hole. At the opposite end pass the 4519 3L axle through both beams and fit two 3713 bushes side by side toward the fork. These slide against the tines. Leave no projecting axle on the motor-facing side of the eccentric. Keep the main axle flush on the fork side. Shim the motor mount for a free-running gap between crank and tines and retain sufficient bush contact. Never force a tight bush through the fork.
4. Turn the uncoupled crank in a temporary bearing. At home the eccentric points left, under the inlet the pocket is centered, and the crank pin is at X = −80. At 90° the pin is up, at 180° it points right, and at 270° it is down. Measure 0, 24, 48, 24, 0 mm displacement. Reject if endpoint error exceeds 1 mm. Measure drag with a pull gauge over the middle of the stroke. At midstroke 1 N needs 24 mN·m before drivetrain loss. Measure available drive margin under load. Near dead center the mechanism can generate high pinch forces despite a low torque setting.

## 3 · Surrounding hardware and fabrication list

These are additional quantities for **one possible bench rig**, outside Core.csv. Use slotted fixtures and mock up cable and pin clearance with the actual hardware before drilling. The nominal 3D electronics blocks are envelopes.

| Qty | Part | Purpose |
|---:|---|---|
| 1 each | 88012 Technic Hub, 88013 Technic Large Motor, 45605 SPIKE Color Sensor | Control, A, B respectively |
| 1 each | Adjustable motor cradle and sensor clamp, bench plate at least 260 × 300 | Bolt to bench with guards and strain relief |
| 2 | Rigid risers 86.4 tall | Support underside of runway at Z −9.6 from base Z −96 |
| 4 | Rigid columns 230.4 tall plus perimeter support ring and diagonal braces | Carry hopper independently at Z 144 |
| 96 + 24 | 3008 1×8 bricks and 3004 1×2 bricks | Optional 12-course, 18×18 outside, 16×16 inside bin |
| 4 | Smooth trapezoid panels | Funnel template below |
| 1 each | Square-to-round collar, removable sleeve, lid, removable shutoff slide | Isolate sleeve for service |
| 1 each | Chute, cup, guarded 2 mm pivot rod, two low-friction supports, vane and optical sector | Exit check |

Use the two risers under the solid bed near X −40 and +68. Leave the exit and fork path unobstructed. The four outer columns need lateral bracing and a perimeter ledge supporting the bin wall outside its clear mouth. For the LEGO wall, make each long side 8 + 8 + 2 studs and each short side 8 + 8 between them. Rotate the long sides by 90° each course. Reverse segment order every second course. Lock corners to a studded ring. Keep hopper load off the roof and crank.

For the four funnel faces use an internal top edge of 128, a lower edge of 19, and a perpendicular **face height of 104.9** (89.6 vertical drop, 54.5 horizontal inset). Trim for material thickness, join on the outside, and smooth the inside. Transition the 19 square to a concentric 19 circle without a projecting shoulder at Z 54.4. Use a removable low-friction sleeve with its bottom 0.8 above the flat shelf. Support the sleeve from the funnel. Fit an independent shutoff above it. If the throat arches, stop the trial and compare an asymmetric wall or an upstream agitator with the same fill and lot.

**Capacity target.** The 128 × 128 × 115.2 straight section alone has 1.887 L. At an assumed occupied volume fraction of 0.50 and diameter 16.5, that is about 401 balls before headspace. A 300-ball fill would occupy about 86 mm at that fraction. Verify by counting 300 measured samples and weighing the load. The estimate says nothing about reliable emptying.

## 4 · Integrate the drive and count the exit

- Bolt the motor in an adjustable cradle facing +Y, coaxial with X −56 and Z 9.6. Nominal output face Y −76. The main axle extends 24 mm from the beams, allowing 8 mm stand-off and 16 mm insertion **if the socket accepts it**. Verify actual engagement and stand-off before locking down. Check a full hand sweep. Install an enclosure covering the complete crank and yoke path. Leave the hub stop accessible.
- Use a 24 mm clear chute centered X 48, dropping 30 over 80 toward the viewer. From Y 16, Z −61 to Y −64, Z −91, end in a lipped cup. Keep the rear shield outside the ball fall line.
- A light hanging vane on an X-parallel pivot near Y −16, Z −34 can intercept a rolling ball. Start with 14 × 32 mm thin PET centered on X 48. Check clearance to the ramp throughout the swing. The nominal rest gap is 7 mm. Adjust the overlap and patch angle as a pair. Use a low-friction axle, gravity return and soft stop. Put a matte black sector on the shaft outside the lane, with a white patch at radius 16. Locate the sensor looking +X toward the sector. Start at a 10 mm gap with the sensor lens at X 24, Y −16, Z −50. For a 45° trip angle, set the spot at X 34, Y −4.69, Z −45.31 at rest. Tune against measured reflection. Move the white patch until the resting path is dark and a passing ball produces one distinct bright pulse. Shield from room light.
- Follow [the hub setup](../motor/setup.md) for calibration, heartbeat, direction and fault behavior. Compare each pulse to physical cup count. Two touching balls can hold a vane open for one long pulse. A vane pulse alone does not prove one vend.

## 5 · Acceptance gate

Record lot, diameter, fill, firmware, stroke, vane edges, cup count, jam location and reset action in [Trials.csv](Trials.csv). Never award physical credit for a simulated run.

1. With power isolated, test 15.5, 16 and 16.5 mm singles, then pairs with the first ball displaced to all four corners. Inspect the slope toes and sleeve. Reject pinching or a second exit.
2. With guards closed, test standalone vane behavior and verify that a missing exit, two separate exits, a held vane and link loss all latch a fault. Use flags and empty cycles for fault injection. Keep hands out of the running mechanism.
3. Run one full 300-ball depletion on each of the three measured lots. Count the physical result of every request. Check the first and last 20 separately. Record bridges and residual inventory even when no double-feed occurs.
4. Require one physical ball per request, one pulse, verified home, no manual clearing and no broken parts across all 900 requests before calling this configuration a working prototype. Any miss restarts qualification after a documented repair. Passing still does not qualify materials for food service.

## Part references

The [LDraw library](https://library.ldraw.org/) supplies the part definitions linked per row in Core.csv. See the [54200 slope](https://library.ldraw.org/parts/10089), [32449 crank arm](https://library.ldraw.org/parts/5752) and [3713 bush](https://library.ldraw.org/parts/6784). The generator checks nominal body occupancy for the brick-built structures at seven translation stations and a same-subassembly stud-contact graph. It excludes the Technic crank from that grid check. It cannot resolve clutch force, molding tolerances, wear, bending, real rolling friction or sensor reliability.
