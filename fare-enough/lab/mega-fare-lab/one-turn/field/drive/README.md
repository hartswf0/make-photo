# One index under load

Run `node screen.mjs` here to rebuild [screen.json](screen.json). The calculation reads five particle traces and includes duty7 and duty8 if present. No hardware has been measured.

**Hold powered use.** The [legacy controller](../../motor/hub.py) commands 360°. A 24-pocket disc needs 15° at the output or 135° at a 9:1 motor. Its legacy settings are 180°/s and 720°/s². The 50 mN·m feedback setting is distinct from rated torque. Following the [earlier audit](../../flow/drive.md), use 25 mN·m as a provisional budget.

For a cycloidal index of angle A over moving time T, peak speed is 2A/T and peak acceleration is 2πA/T². Multiply each by the reduction. Dwell does nothing to reduce the required acceleration if T stays fixed.

| Trial | Motion time | Ratio | Motor rpm peak | Motor °/s² peak |
|---|---:|---:|---:|---:|
| Smooth, 300 | 0.189 s | 1 | 26.46 | 2,638 |
| Stud grid, 40 | 0.210 s | 1 | 23.81 | 2,137 |
| Stud grid, cup | 0.294 s | 1 | 17.01 | 1,090 |
| Slower index | 1.505 s | 9 | 29.90 | 374 |

Only the last row fits both settings. Two 3:1 stages could give 9:1. Allowing 75% total efficiency gives a provisional 169 mN·m output. At 188 mm outer radius a hypothetical uniform 0.4 kg disc uses 5.13 mN·m just to accelerate at the slower pace, versus 264 mN·m at 0.210 s. The model uses I = mR²/2. Weigh the actual rotor and measure inertia. Include reflected gear inertia, drive drag and bearing losses.

A 15:1 alternative at 2.60 s active motion gives 28.85 rpm peak and 281 mN·m provisional output at the assumed efficiency. That move alone exceeds a 2 s service target. This is a gearing comparison only. The slower motion changes the ball dynamics and needs its own tests.

Normal reaction moments in the traces isolate particle contacts. The signed mean can cancel opposing reactions. RMS includes dwell and peaks include solver impacts. None measures motor torque. Verify speed under load and record current, heat and shaft torque at full, partial and depleted fill.

## Fit and mounting

The original simulation's 7.6 mm fixed square inside the 8 mm rotating square contacts at 3.10° and spans 10.75 mm at 45°. The solver does not enforce separation of prescribed bodies from stationary parts. The revised collision model uses a 7.6 mm round axle proxy allowing 0.2 mm nominal radial play. This proxy represents a swept envelope. No corresponding journal or torque connection has been validated in the LDraw assembly. A separate torque coupling and axial restraint are still necessary.

For a proposed bracket spanning 48 mm, the 25 mN·m motor reaction couple requires 0.52 N per side. A 16 mm pitch-radius pinion would carry 1.56 N tangentially before radial gear forces. Support each shaft at two bearings and brace the stationary bin independently. Measure axial runout and loaded sag around the rim. Reserve half the grid model’s 0.4 mm bed clearance for tolerances, leaving 0.2 mm total deflection, equivalent to only 0.061° of pure tilt at 188 mm. This trial target requires a physical gauge test.
