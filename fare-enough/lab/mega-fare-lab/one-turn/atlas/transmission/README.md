# Rise • two gearboxes

The 9∶1 version trades speed for torque. It also puts more force on a small pinion. Keep power off until the shafts turn freely by hand, both moving stacks are captive, and weight retention, guards and a cutoff have been verified on the fixture.

| Crank drive | 5∶1 control | 9∶1 alternative |
|---|---:|---:|
| Tooth pairs | 8 → 40 | 8 → 24, then 8 → 24 |
| Shaft centers | 24 mm | 16 mm twice |
| Motor turns per positive crank turn | −5 | +9 |
| Target crank frequency | 0.50 Hz | 0.20 Hz |
| Required motor speed | 150 rpm | 108 rpm |
| Assumed overall efficiency | 70% | 63% |
| Comparison torque after reserve | 114 mN·m | 185 mN·m |
| Final pinion tangential load before final losses | 8.2 N | 19.4 N |
| Motor ribbon centerline | 214 mm | 209 mm |
| Pickup ribbon centerline | 231 mm | 231 mm |
| Mesh contacts at tested nominal phases | 0 of 360 | 0 of 1,200 |

## Assembly and alignment

- The red [40T gear](3649.dat) in the control sits at (100, 262, −240) LDU. Place its 8T at (40, 262, −240) with 22.5° starting phase. Align the motor socket with the cross axle by hand. The static 21980 shortcut includes a fixed socket orientation.
- In [Rise9](../Rise9.mpd), 8T and 24T share a plane at Z = −200. The 24T and the next 8T are keyed together at X = 60 with 22.5° initial phase. This compound shaft turns −3 times per crank turn. The second stage sits at Z = −240. Motor, compound and crank centers are X = 20, 60 and 100 at Y = 262. Both outer gears start at 0°. The front and rear 1×8 bearing beams capture all three axes. Three courses of plates tie the pedestals together. A grid check finds the 15 ties and 6 adjacent bricks connected with 20, 28, 28 and 20 stud pairs across the four interfaces.
- The two motor pins span 16 mm. A tiled saddle carries body weight. The six bearing piers sit on 24 or 32 half-stud jumpers. Check lead length, bend radius, plug seating, axle retention and strain relief physically. Calibrate the optical index at its installed spacing.

## Bench limits

[Independent data](https://www.philohome.com/motors/motorcomp.htm) gives 201 rpm for 21980 at 7.5 V under 40.8 mN·m. The [comparison](balance.json) applies the same 20% reserve on torque and speed as [the trials](../solve/trials.mjs). Motor reaction alone creates a couple equivalent to 2.04 N per mounting pin at the reserved torque. Equal stage efficiencies give 19.4 N at the compound pinion before second-stage losses, versus 15.4 N equivalent at the delivered output. None of these numbers establish tooth strength, a safe trip point or performance at the controller's starting duty. Instrument shaft movement, current, temperature, friction, speed and cutoff separately.

[Balance](balance.json) uses BrickLink estimates and related mold weights. Three 3034 ties, four 3007 bricks and one 73090b weight add 79.11 g under the two-step carriage. Lowest clearance to bed studs is 3.2 mm nominal. The three-step carriage weighs about 263 g versus 262 g trimmed. Weigh both, adjust symmetrically within 20 g and secure the hanging ballast. With a 16 mm crank, estimated gravity imbalance drops from 12.30 to 0.15 mN·m. A 20 g residual costs 3.07 mN·m. Ideal steady inertia peaks at ½Mr²ω². A 250 ms linear ramp adds at most Mr²ω/0.25. Friction, balls, impact, rotary inertia and blocked motion need separate treatment.

[Control](fitcheck.json) and [compound](fitcheck9.json) tooth meshes were sampled every 0.025° of output over a repeating period. Minimum unloaded face distances were 0.033 and 0.044 mm. Closing centers by 0.075 and 0.050 mm respectively produces triangle contact at fixed phase in a [sensitivity test](sensitivity.json). Actual backlash and loaded deformation must be measured.

Both [5∶1](contacts.json) and [9∶1](contacts9.json) checks use the viewer MPDs and sample the changed transmission and trim every 2° against the assembly. They report eight and twelve persistent shaft-to-bore or motor socket intersections respectively. The nominal axle radius and bearing bore radius both measure 6 LDU in these polygonal meshes. Verify running fit on real parts. No moving parts struck either modeled lift lead. Static checks skip engagement depths up to 4 LDU and retain the two motor pin and two plug connections. Scope excludes other stud checks, moving release mechanisms, cable flex, tolerances and continuous collision between samples.

## Repeat

After both MPDs, motion files and the triangle library are built, run these commands here with NumPy, SciPy and python-fcl.

```sh
python -B balance.py
python -B fitcheck.py
python -B fitcheck.py --nine
python -B sweep.py
python -B sweep.py --nine
python -B sensitivity.py
```

The part subset comes from the official LDraw complete.zip. Refresh it with `LDRAW_ZIP=/path/to/complete.zip python -B source.py` followed by `node extra.mjs`.

## Outlet replay

[Control](outlet-fit.json) and [compound](outlet9-fit.json) reports use the corresponding MPD's fixed part triangles in world coordinates. A 23.125 LDU sphere is checked at each 60 Hz sample and along each straight segment used by the viewer. Peak overlap equals the radius minus the minimum distance to the part surface. Each report names the worst part, ball ID, frame, sphere center and closest surface point per group. One LDU equals 0.4 mm. Counts above 1 mm are distinct clips for that group. Check each file's clip count before comparing variants. These tests cover outlet clips only. They exclude gate motion, leads, ball-to-ball contacts and the transition into each clip. They do not rerun ball dynamics on the detailed meshes.

Run `python -B outlet_fit.py` and `python -B outlet_fit.py --nine` after regenerating the outlet files.
