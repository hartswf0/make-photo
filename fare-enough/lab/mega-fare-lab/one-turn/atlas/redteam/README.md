# Rise 300 • crank and overload review

[Rack force tests](Gates.md) · [Drive comparison](comparison.md) · [200 candidates](standings.csv) · [Calculations and sensitivity](report.json)

**Keep the drive on hold.** The 9:1 reduction at 0.20 Hz preserves speed margin under a hypothetical low supply. The 5:1 at 0.50 Hz loses it. The 9:1 option still fails the most severe simultaneous overload assumption. A slower crank can starve the lane. The load ranking alone cannot predict delivery performance.

## Current hardware

The [revised inventory](atlas.csv) and [catalog estimates](balance.json) give 263.29 g and 262.29 g, including 79.11 g added to the lighter bank. Both totals are recalculated from parts. These assemblies have not been weighed. At 16 mm crank radius the 1 g imbalance adds 0.154 mN·m. A 250 ms ramp plus steady inertia adds 0.783 mN·m at 0.20 Hz or 2.355 mN·m at 0.50 Hz. The assumed 0.5 N total guide drag adds 8 mN·m at either pace.

The [prior worksheet](previous.json) cites [Hurbain’s tests](https://www.philohome.com/motors/motorcomp.htm) of the 21980 reference at 7.5 V, 201 rpm under 40.8 mN·m. Motor curves, actual duty, voltage, current, temperature and torque remain unmeasured on this assembly. Open-loop duty cannot be equated with a target speed.

| Screen | Two 8T → 24T stages at 0.20 Hz | 8T → 40T at 0.50 Hz |
|---|---:|---:|
| Required motor rpm | 108 | 150 |
| Assumed efficiency | 70% × 90% = 63% | 70% |
| Reference output, mN·m | 231.34 | 142.80 |
| Screened output, mN·m at 160.8 rpm motor limit | 185.07 | 114.24 |
| Low supply, mN·m at 128.64 rpm motor limit | 148.06 | 91.39 |
| Combined stress, mN·m at 128.64 rpm motor limit | 116.33 | 71.81 |

The nominal screen holds back 20% on both reference axes. The low-supply case multiplies both screened limits by another 0.80. Combined stress also lowers the base efficiency to 55%, retains 90% for the extra mesh, assumes 2 N drag, adds 10 g to the heavy bank, halves the ramp time and raises contact by 25%. This yields 49.5% efficiency for the compound train. These are assumed losses. The comparison tests torque and speed against one loaded point.

## Contact evidence

[Matched 20 s tests](pace.json) began with 300 inert 18.5 mm spheres of 3 g each, seed 1234, a 176 mm bin, no shelf and prescribed movement. At 480 Hz with 12 iterations the 9:1 pace produced six receipts and the 5:1 pace produced eight. The 0.40 Hz test with the same solver settings exceeded the 1 mm numerical overlap threshold.

| Instrumented test | Samples after settling | Max overlap, mm | Projected normal, mN·m | Friction allowance included, mN·m |
|---|---:|---:|---:|---:|
| [0.50 Hz, 8 s, 360 × 24](probe.json) | 2,880 | 0.869 | 41.95 | 49.21 |
| [0.50 Hz, 8 s, 480 × 12](alternate.json) | 3,840 | 0.839 | 48.52 | 57.88 |
| [0.20 Hz, 20 s, 480 × 12](nine.json) | 9,600 | 0.956 | 44.56 | 54.78 |

[Run A](inputs/flatA.json) at 0.50 Hz delivered 300 distinct receipts on 300 commands and parked after 55 turns. Its projected normal maximum rose to 49.52 mN·m at 8.44 s. At 0.20 Hz the [longer run N](failed-N.json) failed after 10 receipts when floor overlap reached 1.0432 mm at 26.6375 s. This disqualifies that numerical run. It cannot identify a physical jam. The 20-second sample provides a load comparison only.

- **Projected normals.** At each solver step the probe multiplies a modeled normal impulse by solver Hz and divides by 1,000 for millimetre units. Sum the absolute vertical force across both banks, then multiply by 16 |sin θ| mm. Opposing reactions can partly cancel in practice.
- **Probe allowance.** For a normal force F with unit vector vertical component nᵧ, use F × (|nᵧ| + 0.22 √(1 − nᵧ²)) before projecting. This assumes all possible vertical sliding friction opposes motion. Take the larger of this short-run peak and any longer projected normal peak at that speed. Later friction remains unknown.
- **Twice peak.** Apply two copies of the largest recorded bank force simultaneously at full 16 mm leverage. This aligns peaks that may occur at different times or cancel. The short 9:1 run reached 2.7937 N and full run A reached 3.1448 N.
- **Non-contact terms.** Add independent maxima for imbalance, reciprocating inertia and guide drag. Gravity uses 16 mm × |mass difference| × 9.81 cos 12°. Inertia uses 1,000 M × 0.016² × (ω²/2 + ω/ramp time), in mN·m with total kg and rad/s. Gear inertia, frame flex, impact compliance and drive feedback are absent.

## Checking the earlier percentage

The [archived 5:1 calculation](previous.json) used a 2.8048 N peak twice, 446.3 g total mass, 10 g residual imbalance, 0.5 N total drag and 250 ms ramp. At 0.50 Hz that requires 101.29 mN·m against 114.24, leaving 12.95 mN·m or **11.34% of the ceiling**. Using demand as denominator gives 12.79%. A 4.53% figure can be reproduced by substituting 1 N drag and dividing by the resulting 109.29 mN·m demand. That changes both assumptions. The revised masses alone give 100.26 with the old contact. Using run A’s peak raises demand to 111.14, leaving **2.71% of the ceiling**. The comparable slower 9:1 sample leaves 46.87% nominally and fails the combined stress case by 30.59 mN·m.

## Completing a fill and checking overlap

[Run B](inputs/flatB.json) completed 300 receipts at the 5:1 pace. At 9:1, [run S](inputs/flatS.json) completed 300 with 50.80 mN·m total projected demand or 92.79 with two bank peaks. The latter leaves 92.28 mN·m nominally and a 23.67 mN·m deficit under combined stress. The [9:1 run Y5](inputs/flatY5.json) also completed 300, with 39.05 mN·m projected contact and 2.6654 N worst bank force. Adding the revised masses and nominal losses gives 47.98 mN·m, or 94.23 using twice the largest bank force. The 9:1 comparison includes the larger early loads from the 20 s probe.

[Independent post-step distances](deck-checks.json) exceeded 1 mm on A (1.0067 mm in 66 s) and Y5 (1.0141 mm in 5 s). B reached 0.9401 mm in its initial 70 s and S reached 0.9930 mm in its initial 25 s. These checks cover only the stated intervals. Keep A and Y5 as load sensitivity studies. A completed receipt count cannot resolve these numerical failures.

## Comparing candidates

[Full table](standings.csv) · [Drive-specific results](comparison.md) · [Sensitivity](report.json)

The tournament compares five gear trains, ten paces and four mass layouts. Only the CAD trim uses the revised inventory. The other three use the [prior inventory](Rise.csv) as built in CAD, with 40 g transferred or with 80 g added. Every candidate sees the same contact case, 57.88 mN·m in the archived comparison. This is the largest of the short friction screens and qualifying normal traces. The separate drive tables use their own pace-specific loads.

The 144 cases per entry cross 55/70/80% base efficiency, 100/80% supply factors, 0.5/1/2 N drag, 250/125 ms ramps, 0/10 g extra imbalance and 1/1.25 times contact. Ranking prioritizes passing cases, then worst fractional reserve across torque and speed, then pace and nominal reserve. Under the common contact screen the trimmed 9:1 at 0.20 Hz passes 144/144 versus 60/144 for 5:1 at 0.50 Hz. With the separate twice-peak screen those counts fall to 126 and 11. These counts describe deterministic cases. They are not probabilities.

## Jam and overload tests

1. **Drag and obstruction.** A virtual extra 1–5 N opposing load at mid-stroke adds 16 mN·m per N. The trimmed 5:1 twice-peak case has only 3.10 mN·m left, equivalent to another 0.19 N. For 9:1 the nominal twice-peak allowance is 5.42 N. Never treat these as physical trip limits. A [rejected shelf test](rejected.json) reached 102.66 mN·m normal projection and 1.022 mm numerical overlap. Its different geometry is excluded.
2. **Near reversal.** A virtual 4 N obstruction adds 64 mN·m at 90°, 5.58 at 5° and zero at exact dead center. A torque-only alarm can miss a trapped object. Inject missing travel, feedback loss, false home and blocked-gate signals with the drive isolated. Require a latched stop, no retry or second release and deliberate rehoming after inspection. A single home flag provides one observation every two or five seconds.
3. **Stop latency.** At frequency f, maximum slide travel over short delay Δt is 32 sin(π f Δt) mm. In 50 ms the slide can move 2.51 mm at 0.50 Hz or 1.01 mm at 0.20 Hz before braking. Add measured coast and flex. Validate an independent cutoff and travel feedback on a guarded, torque-limited fixture. Avoid live hard jams.
4. **Rack risk.** Run A’s 3.2166 N impact acted sideways on the stationary front gate at 236.9021 s. The direct axial term was effectively zero. With friction the rack reaction at that instant could reach ±0.708 N. The [rack audit](Gates.md) gives the peak loads on both gates. The simulation’s 380 ms front move calls for 100.11 rpm versus 100.8 screened, or 80.64 at low supply. The revised bench controller targets 70 rpm under a different profile.
5. **Qualification.** Hand-cycle disconnected, measure both masses and guide drag, then use instrumented 6, 40 and 300 sphere trials after fixture review. Record shaft torque versus phase, voltage, current, speed, guide deflection, temperature, exits and receipts. Reject binding, unexpected movement, failed receipts, excessive coast or a measured limit violation. Set trip levels from the weakest measured part and actual stopping tests.

## Repeat

Python 3 uses only its standard library. Optional probe rebuilds use Node 24 with @dimforge/rapier3d-compat 0.21.0 installed here or in an ancestor. The local probe instruments every step in a temporary copy of the shared solver, checks its normal peak and deletes the temporary module.

```sh
node probe.mjs
node probe.mjs --alternate
node probe.mjs --nine
python3 -B tournament.py
python3 -B test.py
```

The default rebuild uses the short probes and the complete traces in inputs. To rescore with additional matching complete traces, pass all desired paths as arguments to tournament.py. It checks distinct receipts, single exits, parking, no fault, empty hopper and lane, at most 1 mm overlap and matching core geometry and period. The script replaces the CSV, report.json and comparison.md. This narrative describes the archived inputs.
