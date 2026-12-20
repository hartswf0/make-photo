# L285 | Two motors, one ball

**Bench prototype.** Build the metering cartridge first. Use inert gauge balls and keep the drive behind a clear guard. The Technic drive is paired with a fabricated insert because the 18 mm throat and 2 mm shutters require finer spacing than the stud grid. No physical unit has been tested. The assembly is unsuitable for edible stock without a separate food-contact and cleaning assessment.

[Print the A4 part patterns](Gate-Core.svg) at actual size. Check the 50 mm mark with a ruler. Trace the black outlines above the assembly drawing, allowing for your cutting tool. The lower drawing is at 75%. Use the template for the fabricated layers and the Sand3D model for overall placement. Rack teeth, supports and motor envelopes in the model are approximate.

## Parts for the first cartridge

| Qty | Item | Use |
|---:|---|---|
| 1 | Technic Hub 88012 | Secure at the rear with stop button exposed |
| 2 | Technic Large Motor 88013 | A lower and C upper |
| 2 each | Technic 24-tooth spur 3648 or equivalent, rack 3743 | Direct pinion above each horizontal rack |
| 2 each | 6L cross axles and stiff motor cradles | Adjust axle length for the actual mounting depth |
| 4 each | Bushes and axle-bearing liftarms | Support both ends adjacent to each gear |
| 1 | Color sensor 45605 | B, watching a sprung exit flag |
| 1 set | Machined plastic layers, blades, carriers, rails | See template. Use smooth rigid stock such as acetal for moving parts |
| 4 sets | M3 × 50 flat-head screws and locking nuts | Through the housing, clear of the slides |
| 8 sets | M2 × 10 countersunk screws and nuts | Fasten carriers with screw heads flush below the blades |
| 2 each | Tail support shoes and removable covers | Prevent flex and shield both mechanisms |

Also provide a rigid base, independent hopper supports, a catch tray large enough for a full dump, an outlet ramp and a removable blank for unloading the hopper. The frame and guards must suit the measured hardware. This list covers the metering core, not every fastener in the enclosure.

## Build from the lower gate up

1. Set the lower gate's top face to Y = 0. Looking at the machine from the front, X is right, Y is up, Z points toward you. Sand3D uses Z for height. Centre the throat at X = Z = 0.
2. Make three 48 × 48 layers from pattern 01 with a square 18 × 18 through hole, then cut four rails from pattern 02. Drill all four Ø3.3 holes as a matched stack on 32 mm centres. Countersink the underside of the floor flush with each screw head. Recess the nuts into the neck top in Ø8 × 6 deep counterbores. Insert the nuts before installing the funnel and check that both ends of every screw stay flush or below the surface. Keep internal edges smooth. Check that a 16.5 mm gauge falls freely through the aligned bore.
3. Assemble the following stack. Keep the rails against the outer front and rear edges. The clear channel is 22.4 wide for a 22 wide blade. Nominal free play is 0.2 on either side and 0.2 vertically. A 2.0 blade must slide freely in a 2.2 channel under bolt preload.

| From bottom up | Y limits (mm) | Thickness |
|---|---|---:|
| Floor | −6 to −2 | 4 |
| Lower rails and A blade | −2 to 0.2 | 2.2 |
| Metering block | 0.2 to 16 | 15.8 |
| Upper rails and C blade | 16 to 18.2 | 2.2 |
| Neck | 18.2 to 45 | 26.8 |

4. Make each 100 × 22 × 2 blade from flat stock. Ease only the sharp corners of the working edge, radius at most 0.25. Mount each 38 × 22 × 4 carrier on top, its centre 56 from the working tip. Drill the blade and carrier together at 44 and 68 from that tip, 3 in from both long edges. Countersink from below. Provide four raised stud bosses along each carrier centreline, 8 apart, starting 7 from the carrier end. Trial-fit a coupon before making the final part. The rack must stay seated without adhesive or rubbing against screw heads.
5. Insert A from the right and C from the left. At home the left tip of A and right tip of C both lie at X = −9. A covers the square aperture while C leaves it clear. Slide either carrier right 18 mm to place its tip at X = +9. Add support shoes under the tails from |X| = 27 to 88, clearing the moving underside by 0.2. Leave the entire ±110 travel envelope free. Position stop tabs to arrest each carrier at −1 and +19 mm displacement from home, clear of the normal stroke. Never drive into the stops to establish zero.
6. Attach both motors from the rear. Support each cross axle on both sides of its gear. Set spur and rack centreplanes at Z = 0. Place shims under the independent cradles until each drive moves by hand without binding or lifting the rack. Keep the axle parallel to Z. Use witness marks for home and full stroke.

| Drive | Pinion centre X, Y | Rack centre X at home → advanced | Rack pitch Y |
|---|---|---|---:|
| A lower | +56, 20 | +47 → +65 | 8 |
| C upper | −56, 38 | −65 → −47 | 26 |

The pinion contacts the rack 9 mm either side of its centre at the stroke endpoints, leaving 7 mm to each rack end. The ideal 12 mm pitch radius gives 18.01 mm for 86°. A [3743 rack](https://library.ldraw.org/library/official/parts/3743.dat) has ten teeth per 32 mm, so a tooth-count estimate gives 18.35 mm for the same command. **Measure both actual strokes.** Aim for 18.0 to 18.4 mm and verify that both openings clear completely. A 2° encoder error is about 0.43 mm before slop. Adjust indexing and repeat the tests if a tip protrudes. Never infer position from motor angle alone.

## Load path

Support a 128 × 128 mm clear square bin, 112 mm high, on its own uprights. Under it fit a 45° funnel, 55 mm vertical drop to the 18 mm throat. The mouth is at Y = 100, throat at Y = 45. Each of its four thin inner panels is a trapezoid with parallel edges 128 and 18 and face altitude 77.78. Correct the outer seams for sheet thickness. Keep screw tips outside the flow. Use a removable lid and an isolation slide above the throat for servicing. The rectangular bin alone holds 1.835 L. Three hundred 16 mm spheres occupy about 0.643 L of solid volume. Space is available, but reliable discharge of that many successive balls remains untested.

Below the floor transition to a 27 mm square outlet, then a sloping tray with a return flag. Follow the [two-gate controller guide](../motor/gates.md). For the vane only, see step 3 of [Fit and align](../motor/setup.md#fit-and-align). One optical transition can hide two touching balls, so independently count the balls during acceptance.

## Timing and rejection

Use [the two-motor program](../motor/gates.py). Never load the single-motor shuttle program onto this assembly. With the drives disengaged, confirm both shafts rotate counterclockwise as seen from the front for a positive command. With power off, align the blades manually before acknowledging HOME.

| Ideal 2.4 s cycle | Start | Finish | Action |
|---|---:|---:|---|
| A advances | 624 ms | 792 ms | Begin to release the lowest ball |
| C advances | 720 ms | 888 ms | Catch the descending follower |
| A retracts | 1440 ms | 1608 ms | Restore support |
| C retracts | 1848 ms | 2016 ms | Refill the lower pocket |

The release overlap is intentional. The upper blade starts **96 ms after** the lower one. The original constant-speed model has A open by 10.29 mm at that instant. Acceleration changes that position. With 500°/s and 8000°/s² the ideal ramp predicts about 32° of movement at 96 ms. Follow the firmware's encoder window and verify both blades with slow-motion video. A nearby simulated timing change from 96 to 97 ms produced a pinch in one load case. Treat that as a warning about sensitivity, not a measured hardware tolerance. A command to brake cannot mechanically close an open gate.

Test unloaded with guards in place. Then try one, two, five, twenty and finally a full bin of gauge balls. At each stage stop on any extra ball, missed exit, gate drag, count mismatch, slipped rack or control fault. Record both encoder traces, real stroke and observed exits. On failure disconnect power, isolate the stock and clear the mechanism before restarting. Do not approve unattended use from a simulation score.
