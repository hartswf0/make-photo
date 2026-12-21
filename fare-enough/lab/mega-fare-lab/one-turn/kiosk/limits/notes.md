# Drive and wear check

**Hold powered operation on both builds.** Rise is the better candidate for a reduced-speed, instrumented prototype. Its lift ran for about 55 seconds of a ten-minute simulation. The wheel spent about 70% of its short full-bin test in motion. The two machines ran different tests, so these results cannot establish comparative reliability or service life.

Run `python3 screen.py` here to rebuild [report.json](report.json) with the Python standard library. Add `--check` to require byte identity between the ten [input snapshots](input/) and their source files in the adjacent powered tree. The report records paths and SHA-256 digests. The script reads the existing simulations and CAD. It does not run fresh particle trials.

## What fails first

| Existing mechanism | Test | Demand | Screening ceiling | Margin |
|---|---|---:|---:|---:|
| Rise lift, 360 Hz | One bank / both banks | 78.30 / 123.18 mN·m | 68.54 mN·m | −9.76 / −54.63 |
| Rise lift, 240 Hz | One bank / both banks | 66.23 / 99.04 mN·m | 68.54 mN·m | +2.31 / −30.49 |
| Rise front gate | Half-cosine peak speed | 140.9 rpm | 100.8 rpm | −40.1 |
| Rise rear gate | Half-cosine peak speed | 69.4 rpm | 100.8 rpm | +31.4 |
| Wheel, 300 loaded | Net normal / absolute plus friction | 540.68 / 1,402.97 mN·m | 571.20 mN·m | +30.52 / −831.77 |
| Wheel, 40 loaded | Net normal / absolute plus friction | 135.04 / 560.52 mN·m | 571.20 mN·m | +436.16 / +10.68 |

[Hurbain's independent tests](https://www.philohome.com/motors/motorcomp.htm) at a regulated 7.5 V and 40.8 mN·m recorded 201 rpm for PUP Medium and 126 rpm for Boost External. This worksheet uses these as comparison points for the 21980 and 26913. Actual hub performance, permitted current, thermal duty and structural limits remain unknown. A chosen 20% reserve on both speed and torque gives ceilings of 160.8 and 100.8 rpm, and 32.64 mN·m at the motor. We assume 70% end-to-end gearbox efficiency and 90% rack efficiency. The resulting ceilings reject design cases for further study. They provide no validated motor rating, clutch setting or trip current.

## Rise

- Both 18.5 mm runs delivered 300 receipts from 300 commands, with the same seed and different solver settings. Each logged 55 turns in 50 runs, longest run 5 s. Each slide travels 3.52 m. Each gate makes 600 strokes. Front travel reaches 18.6 m at 26.9% motion duty and rear travel reaches 9.84 m at 30.4%. Inspect the front rack and guide for wear first. Holding current during dwell is unknown.
- The current worksheet uses estimated masses of 263.2 and 183.1 g, 1 N total sliding drag, 16 mm crank radius, a 12° incline and an assumed 0.25 s ramp. Sum the imbalance torque, reciprocating inertia, start acceleration, drag and one or two copies of the worst recorded bank force times crank radius. The two-bank sum aligns peaks that could occur at different crank angles or cancel. Simulated drives prescribe motion even through overload. Neither stress case bounds a hard jam. Rounded masses change totals by about 0.001 mN·m.
- CAD places the 8T and 24T axes 16 mm apart. The driven pitch radius is 12 mm. This supersedes the 9.6 mm divisor used for gear force in the archived current worksheet. The two-bank stress cases imply 8.25–10.26 N tangential tooth load and 2.95–3.67 N per motor pin for pure torque reaction across 16 mm. Bearings, side loads, pin bending and frame flexibility need separate checks.
- Test a 5:1 pair on 24 mm centres at 0.50 Hz. Redistribute the same mass to within 10 g imbalance and target at most 0.5 N guide drag. Reusing the highest original contact force gives 101.29 mN·m against 114.24 mN·m and 150 motor rpm against 160.8 rpm. This requires new CAD, new flow trials and measured drag. Slower lifting may starve the lane.
- The worst reported finger load is a single contact manifold from either gate. Applying it separately to each rack leaves only 0.44 N for other contacts, guide drag and inertia in the 240 Hz case. Measure forces across the complete gate. Increase both front legs from 270 to at least 378 ms. Keep the 170 ms open dwell and move the rear reopening from 1.130 to 1.346 s or later to retain the 40 ms nominal overlap. Verify actual gate closure before releasing the rear finger.

## Wheel

- The 300-ball clip covers six catches over 12 indexes, only half a rotor turn. The 40-ball trial covers 40 catches over two turns. The first catch takes about 15 s in both. Each cycloidal index moves for 70% of 2.15 s. Motion fractions exclude the 0.7 s warmup. The drive peaks at 83.06 motor rpm. Idle torque and motor temperature are unknown.
- The 25:1 train uses two 8T to 40T stages on 24 mm centres. The 300-ball contact stress case implies 70.15 N at the last mesh and 5.01 N per motor pin in pure reaction. The net normal estimate alone gives 27.03 N at that mesh. The higher estimate sums absolute normal moments plus an assumed sliding-friction allowance at the rim. The actual contact torque may differ in either direction.
- As a sensitivity test, put 1 kg at 187 mm radius. This illustrative inertia adds 25.40 mN·m at peak acceleration. The 300-ball net-normal case then leaves 5.12 mN·m for all other losses. Even with zero bearing drag the absolute-contact case requires 61.1% less contact torque to fit. Isolate filling to a shallow local supply, support thrust near the rim and test the output key and plate joints for slip before considering more reduction.

## Protective limits and bench evidence

Keep independent covers over the crank, gears, gate path and wheel nip. Measure the swept envelope, flex, axial play, runout, cable motion and post-trip coast. At peak simulated speed an illustrative 50 ms delay alone permits about 5.03 mm slide motion, 9.02 mm front rack motion, 4.44 mm rear rack motion or 3.25 mm wheel rim motion before braking. These are travel examples. They do not establish a safe guard spacing. A crank close to dead centre can generate large pinch force at small input torque.

Before judging each drive, measure the weakest link at the output including the shaft, mount, gear, hub and actual load. Apply the reserve to the lowest verified limit. Reject the drive if the largest normal demand plus sensor error reaches that ceiling after accounting for measured shutdown overshoot. Independently verify position feedback, end stops and safe shutdown on lost feedback, excessive force or stalled motion. Require manual inspection and reset after a fault. Record no-load and loaded drag, temperature, current, lost motion, permanent deformation and tooth or pin wear over repeated complete fills. The physical protection fields remain unset until these data exist.
