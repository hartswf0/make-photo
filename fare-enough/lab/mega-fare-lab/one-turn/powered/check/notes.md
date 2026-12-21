# Rise drive screen

**Hold powered operation.** Start with a 21980 and 3:1 reduction for a guarded, instrumented bench. The desired 1 Hz pace is plausible at the reference load. The conservative load case below exceeds that reference. Instrument the output shaft and both carriages before a full-bin run.

## What moves

Each [tread](../../field/riser/build.py) has these masses from the BrickLink catalog. Actual mold variants and fasteners need weighing.

| Part | Grams per part | Count | Grams |
|---|---:|---:|---:|
| [3006](https://www.bricklink.com/v2/catalog/catalogitem.page?P=3006) | 5.75 | 14 | 80.50 |
| [3002](https://www.bricklink.com/v2/catalog/catalogitem.page?P=3002) | 1.92 | 28 | 53.76 |
| [3034](https://www.bricklink.com/v2/catalog/catalogitem.page?P=3034) | 2.27 | 2 | 4.54 |
| [3795](https://www.bricklink.com/v2/catalog/catalogitem.page?P=3795) | 1.74 | 2 | 3.48 |
| [3022](https://www.bricklink.com/v2/catalog/catalogitem.page?P=3022) | 0.64 | 2 | 1.28 |
| [87079](https://www.bricklink.com/v2/catalog/catalogitem.page?P=87079) | 0.90 | 4 | 3.60 |

Total 147.16 g each. Three treads weigh 441.48 g, two weigh 294.32 g. Balance by reducing mass on the heavier carriage or attaching secured trim to the lighter one. With identical linkage masses, 147.16 g added to the two-tread carriage gives static balance. Weigh the complete moving assemblies. Match within 20 g and distribute mass symmetrically between guides. Never ballast for a particular ball count.

A common 16 mm crank with opposed yokes gives 32 mm stroke on every tread. The old moving recess gave tread zero an extra 4 mm of travel. Use the revised zero-recess geometry. The drive-axis gravity component is g cos 12°. At 1 Hz the peak speed is 101 mm/s and peak acceleration is 632 mm/s².

## Crank budget

Run `node duty.mjs` here. Optional positional inputs are peak contact N per carriage, extra total moving kg beyond six tread equivalents, residual imbalance kg and total sliding drag N. The default stress example imports its 2.3612 N value by hand from [an earlier 300-ball run](../../field/riser/flat7.json). Its geometry differs. Substitute the current run and measured values before judging a particular prototype.

| Contribution | Provisional crank torque |
|---|---:|
| Imbalance after trimming to 20 g | 3.07 mN·m |
| Steady reciprocating inertia, 1.083 kg including 200 g assumed linkage | 5.47 mN·m |
| Additional acceleration over 0.25 s | 6.97 mN·m |
| 1 N assumed total guide and follower drag | 16.00 mN·m |
| One group at 2.3612 N, full lever | 37.78 mN·m |
| Both groups at that magnitude, absolute sum | 75.56 mN·m |

Unbalanced tread gravity alone reaches 22.59 mN·m. For opposed sinusoidal slides the constant-speed inertia term peaks at ½ M r² ω². Gravity cancels when balanced. Inertial torques add. Bound the speed-ramp term by M r² |α|. The single-group example totals 69.29 mN·m. The two-group sum gives 107.07 mN·m. These deliberately combine maxima that need not coincide. Two downward contact loads on opposing slides partly cancel. The solver logs absolute vertical normal impulses and cannot resolve the actual differential torque from their separate peaks. These estimates omit gear inertia, structural flex, unmeasured drag and blocked motion. A jam can exceed both.

## Motor choice

[Philippe Hurbain's independent loaded tests](https://www.philohome.com/motors/motorcomp.htm) list PUP Medium and Boost External at 4.08 N·cm (40.8 mN·m). [Pybricks device mapping](https://github.com/pybricks/technical-info/blob/master/assigned-numbers.md) and [26913 identity](https://brickarchitect.com/parts/26913) distinguish the plain and encoded motors. At 7.5 V / 9 V respectively, 21980 produced 201 / 270 rpm and 26913 produced 126 / 171 rpm. These are regulated-supply observations. Actual hub voltage, thermal duty and output torque under motion need measurement.

| Reduction | rpm needed at 1 Hz | Output at reference torque, assumed 70% efficiency | Measured speed reaches target |
|---|---:|---:|---|
| 2:1 | 120 | 57.12 mN·m | Both at 7.5 V and 9 V |
| 2.5:1 | 150 | 71.40 mN·m | 21980 at both, 26913 at 9 V |
| 3:1 | 180 | 85.68 mN·m | 21980 at both |
| 5:1 | 300 | 142.80 mN·m | Neither at either point |

At 3:1 the 21980 has only 12% speed headroom at the 7.5 V reference. With the other assumed loads, the two-group conservative allowance is just 1.69 N per group. A 5:1 drive at 7.5 V gives about 0.67 Hz for 21980 or 0.42 Hz for 26913 at the reference load. Repeat transfer timing and depletion tests after changing pace. The 26913 encoder aids control, but its gear train still needs output verification.

Use a crank index plus a multi-edge feedback track to measure travel and stalls. [Index](../../stand/README.md) illustrates why one light pulse alone cannot guarantee correct motion. Stop at dead center when the queue fills. Keep a separate cup count. Zero slide velocity at reversal does not give the motor instantaneous braking. Verify starts, coast, and overshoot on the actual drive. Support the crank between bearings. At 85.68 mN·m a pure couple across a 32 mm bracket resolves to 2.68 N per side before gear forces. Gauge shaft runout and relative tread drift across the whole sweep. Reject contact at the nominal 0.4 mm inter-tread gaps. Measure low-voltage current, speed, force vs angle, mount deflection and temperature at 6, 40 and 300 inert spheres. Validate the cutoff separately before unattended use.
