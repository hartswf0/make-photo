# Gate motors • axial load and timing

**The 3.2166 N impact was lateral.** At 236.9021 s, during request 117, the stationary front gate received one contact. Its signed normal force along the rack was −0.000000012 N, effectively zero. At a friction coefficient of 0.22, the possible axial force lies between −0.708 and +0.708 N. The earlier 43.69 mN·m estimate treated the entire normal as axial, an orientation excluded by the instrumented replay. The guides still have to withstand the transverse load.

**Keep powered operation on hold.** The 380 ms half-cosine front gate in the flow simulation has only 0.69 rpm speed headroom in the nominal screen and falls 19.47 rpm short under the low-supply assumption. Guide binding, high-frequency transients, real torque and heat remain unverified.

[Full A audit](full-audit.json) · [Per-gate and per-direction cases](rack-cases.csv) · [Extremes](rack-summary.json) · [Crank review](README.md)

## What pushes each rack

Each result uses a 300-sphere start, default packing seed 1234 and the matching 5:1 or 9:1 crank timing. Ratios describe the lift. The 26913 gate motors each have a separate 24-tooth pinion. Both racks move on the local lane axis. Columns in each pair give front, then hold. Axial is the maximum absolute signed normal force summed along the rack at one solver step. The friction column allows both tangential directions. Torque adds an illustrative moving mass, guide drag and acceleration. Force and torque maxima need not occur together.

| Probe | Simulated seconds | Receipts | Axial N | With friction N | Shaft mN·m |
|---|---:|---:|---:|---:|---:|
| [A • 5:1](startup-A.json) | 20 | 8 | <0.001 / 1.004 | 0.320 / 1.105 | 7.54 / 11.82 |
| [B • 5:1](rack-B.json) | 20 | 8 | 0.007 / 0.752 | 0.234 / 0.832 | 7.32 / 8.12 |
| [N • 9:1](rack-N.json) | 20 | 6 | <0.001 / 0.751 | 0.417 / 0.829 | 8.85 / 8.07 |
| [S • 9:1](rack-S.json) | 20 | 6 | 0.021 / 0.878 | 0.348 / 0.965 | 7.91 / 9.92 |
| [A extended • 5:1](rack-A.json) | 80 | 38 | 0.004 / 1.004 | 0.499 / 1.105 | 9.97 / 11.82 |
| [A complete • 5:1](rack-FullA.json) | 603.9 | 300 | 0.057 / 1.031 | 0.708 / 1.141 | 12.80 / 12.31 |

A and N ran at 480 Hz, 12 iterations, two inner iterations and contact frequency 1,200. B used 360 Hz and 24 iterations. S used 480 Hz, 16 iterations, three inner iterations and contact frequency 1,500. A's shorter rows are prefixes of the full run. [Z2](rack-Z2.json) stopped after 5 receipts at 17.07 s with 1.186 mm numerical overlap. Its data remain in the CSV outside the summary. The longer N simulation failed the 1 mm screen at 26.64 s. A short load sample cannot qualify a flow design.

The [full replay](rack-FullA.json) matched the original [run A](inputs/flatA.json) exactly on all starts, exits, receipts, per-command counts, contact audits and projected crank maximum. Each rack was sampled 289,872 times after settling. The largest friction-inclusive force on the hold gate occurred at 393.6542 s during request 196 while stationary. Its 1.0315 N upward normal gives a 0.922–1.141 N axial interval. The front gate’s largest direct axial normal occurred on opening at 515.6146 s during request 257. No sampled rack had more than one contact point with positive normal impulse in the same step.

The earlier timestamp 278.5812 s records the deepest gate overlap, a different event from peak force. A failed the independent post-step deck check at 1.0067 mm. The rack results describe a numerical sensitivity case.

## Motor comparison

The [earlier worksheet](previous.json) uses an independent 7.5 V loaded comparison of 40.8 mN·m at 126 rpm. A chosen 20% reserve on each axis gives 32.64 mN·m and 100.8 rpm. The lower supply assumption takes another 20% off both, giving 26.112 mN·m and 80.64 rpm. Actual motor and hub characteristics require bench measurement.

| Illustrative condition | Front mN·m | Hold mN·m | Torque ceiling | Front / hold peak rpm | Speed ceiling |
|---|---:|---:|---:|---:|---:|
| 25 g, 0.25 N drag, 90% efficiency | 12.80 | 12.31 | 32.64 | 100.11 / 69.40 | 100.80 |
| Same mechanics, low supply | 12.80 | 12.31 | 26.11 | 100.11 / 69.40 | 80.64 |
| 40 g, 0.50 N drag, 80%, low supply | 16.55 | 13.96 | 26.11 | 100.11 / 69.40 | 80.64 |

The front moves 31 mm each way in 380 ms. The hold blade descends 16.4 mm in 320 ms and rises in 290 ms. For the modeled half-cosine, peak rpm is 15 times spindle travel in radians divided by leg duration. At the lower speed ceiling each front leg needs at least 472 ms. Extending both by 92 ms while keeping the open dwell shifts front closure from 1.270 to 1.454 s. Retaining the 50 ms interlock would move rear reopening from 1.320 to at least 1.504 s. Recheck the actual closed state and repeat the exit and receipt tests before adopting that change. 

The revised [bench controller](../control/README.md) requests 420°/s and 260°/s, equivalent to 70.00 and 43.33 rpm. These commands use a different motion profile. Its separate trough test estimated higher front torque at the slower setting. Its actual ramps, settling and event-driven handoff require separate timing measurements.

## Calculation and reproduction

[Rack instrumentation](rack.mjs) patches a temporary in-memory copy of the [solver snapshot](rack-model.mjs) and imports it through a temporary module. Each normal impulse is multiplied by Hz and divided by 1,000 to convert kg·mm/s to N. Contact-pair reversal sets the sign on the rack. A center-to-center check verifies orientation at each loaded contact. With the rack's upward axis (0, cos 12°, sin 12°), let d be the signed normal dot product with that axis. At every step sum Fd over the rack. Allow ±0.22 times the sum of F√(1 − d²) for Coulomb friction. This is a modeled allowance. The tangent impulse diagnostics do not determine signed friction.

[Calculation](rack.py) splits up, down and dwell. For each phase it takes the largest absolute value of gravity along the guide plus directed drag minus the signed contact force interval. Gravity is mg cos² 12° for the two tilts. Drag opposes travel and contributes zero in dwell. The script adds peak inertial force mπ² times stroke in metres divided by twice leg duration squared. Dwell acceleration is zero. Convert to shaft torque using the [motion record](rack-motion.json) radius 12.2231 mm divided by assumed efficiency. Running and holding torques are comparison values. The calculation omits breakaway force, load-dependent guide drag, gear inertia, braking control and allowable holding duty.

Use Node 24 with @dimforge/rapier3d-compat 0.21.0 for optional simulations. The archived snapshots require only Python 3.

```sh
node rack.mjs A 80
node rack.mjs FullA
node rack.mjs B 20
node rack.mjs N 20
node rack.mjs S 20
node rack.mjs Z2 20
python3 -B audit_full.py
python3 -B rack.py
python3 -B test_rack.py
```
