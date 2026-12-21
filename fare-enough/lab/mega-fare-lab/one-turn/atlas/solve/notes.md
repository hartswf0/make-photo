# Rise drive trials

[Replay and force audit](report.json) · [Early pressure tests](probes.json) · [Pace tests](pace.json)

Seven of 34 full-size simulations completed 300 orders and parked. The others crossed the original 1 mm contact threshold. Several tests used the same initial arrangement and changed only the solver. This count cannot predict field reliability. [Independent depth checks](geometry.json) found additional discrepancies among completed runs.

| Trial | First receipt (s) | Park (s) | Turns | Lift in motion | Projected contact (mN·m) | Trimmed stress margin (mN·m) |
|---|---:|---:|---:|---:|---:|---:|
| A | 4.33 | 603.89 | 55 | 18.2% | 49.52 | +3.10 |
| B | 4.26 | 603.80 | 53 | 17.6% | 41.95 | +14.37 |
| E | 4.98 | 603.71 | 55 | 22.8% | 41.97 | +28.01 |
| L | 4.29 | 603.84 | 57 | 18.9% | 41.29 | +8.86 |
| S | 8.26 | 607.03 | 51 | 42.0% | 41.86 | +92.28 |
| Y1 | 6.86 | 608.43 | 54 | 35.5% | 40.18 | +83.34 |
| Y5 | 8.23 | 607.79 | 51 | 42.0% | 39.05 | +90.84 |

The 9:1 lift in S and Y5 doubles the wait for the first receipt relative to A and B. Once the lane fills, the buffer lets the two-second gate cycle continue. The calculated stress margin grows, while the longer motion duty increases the importance of temperature and wear measurements. Inspect the gate separately before any power test. Neither shaft torque nor heat was physically measured.

Each run starts with 300 rigid 18.5 mm spheres of 3 g each in a 176 × 128 mm hopper. The lift has opposed banks of three and two treads, a 16 mm crank, 32 mm travel, 16 mm horizontal pitch and 22.4 mm height increments. The housing tilts 12°. A deck at −6° relative to the housing gives a 6° effective downhill slope.

The lift runs when the lane has fewer than three spheres and finishes the current revolution before pausing. Once the last sphere reaches the cup it completes any turn in progress and stays parked. The front rack opens over 380 ms starting at 0.38 s and closes over 380 ms starting at 0.89 s. The rear finger closes over 320 ms starting at 0.02 s and opens over 290 ms starting at 1.32 s. The model knows exactly where the balls and gates are. Real sensors, backlash, power loss and control latency require separate tests.

## Reproduce

Use Node 24 and `@dimforge/rapier3d-compat@0.21.0`. Run these commands in this directory.

- `node trials.mjs A` runs the primary case. Replace A with another trial letter to reproduce it.
- `node trials.mjs` validates every available trace and rebuilds the report. Each full trace receives a frame-by-frame check of sphere counts, angular progress, final position and 20 Hz force alignment.
- `node probes.mjs` compares shelf and floor configurations over eight seconds from a full load.
- `node pace.mjs` compares four crank speeds over twenty seconds at 480 Hz with 12 iterations. Gear ratios are candidate reductions for a given pace. Rapier prescribes the shaft motion.

### Trial matrix

| Trial | Crank Hz | Solver Hz × iterations | Difference from A |
|---|---:|---:|---|
| A | 0.50 | 480 × 12 | Standard deck and drop, 5:1 |
| B | 0.50 | 360 × 24 | Solver cross-check, same packing seed 1234 |
| C | 0.50 | 360 × 24 | Forward shelf centred 72 mm above datum |
| D | 0.50 | 480 × 12 | Forward shelf centred 84 mm above datum |
| E | 0.40 | 360 × 24 | 6:1 compound alternative |
| F | 0.50 | 480 × 12 | Packing seed 779 |
| G | 0.50 | 480 × 12 | Reverse shelf at 80 mm, deck-following pack |
| H | 0.50 | 360 × 16 | −8° deck, deck-following pack |
| I | 0.50 | 360 × 12 | Deck-following pack |
| J | 0.50 | 480 × 12 | Deck-following pack, seed 779 |
| K | 0.50 | 480 × 20 | Reverse shelf, deck-following pack, contact frequency parameter 1500 |
| L | 0.50 | 480 × 12 | −8° deck, deck-following pack |
| M | 0.50 | 480 × 16 | Deck-following pack, seed 779 |
| N | 0.20 | 480 × 12 | Two 3:1 stages, 1,200 s cutoff |
| O | 0.20 | 360 × 24 | Same drive as N |
| P | 0.20 | 480 × 16 | Same drive as N |
| Q | 0.20 | 600 × 12 | Same drive as N |

Forward shelves use a 76 × 8 × 128 mm plate at a 1:3 downward slope. The reverse shelf uses a 96 × 8 × 128 mm plate at a 1:2 upward slope, directing upper-layer weight away from the first step. Initial layers move up 40 mm where the shelf requires space. These are exploratory collision shapes outside the current CAD. The high starting layers of C/D extend above the physical wall. The alternate deck and shelf therefore need separate mechanical validation.

## Interpretation

A run qualifies only with 300 distinct settled receipts, exactly one exit on every two-second gate command, no balls left, no detected escape, no missed cup and a parked crank. The maximum allowed numerical overlap is 1 mm across walls, stairs, spheres, blades and the cup. A penetration failure rejects the numerical run. It cannot by itself demonstrate a physical jam. A receipt requires 100 ms of near-rest in the pocket. Each received sphere is removed, which assumes that the user empties the pocket between orders.

The idealized walls are 324 mm high and the rear plane is 0.4 mm inside the nominal CAD brick face. The report includes the highest sampled sphere surfaces over the hopper and stair region for comparison with the 180.8 mm physical wall. Samples occur at 20 Hz after release from the initial packing. The standard initial load has a maximum possible top of 153.85 mm. Smooth collision solids omit seams and studs. Success on a deterministic packing does not estimate a field failure rate.

At every physics step, the code sums absolute vertical normal reactions separately for even and odd banks. It multiplies their simultaneous sum by the instantaneous lever arm 16 |sin θ| mm. This intentionally preserves both bank loads even when their signs might cancel. The exact highest projected moment, time, angle and individual forces are in `loadCase`. A stopped crank at dead centre may carry high linear force with near-zero moment. Monitor both quantities. The calculation omits side friction, compliance, gear inertia and actual jam force.

The drive comparison uses estimated 263.2 g and 183.1 g moving banks. It compares the stock masses at 1 N total drag with transferring 35 g or adding 60 g to the lighter side at 0.5 N drag. The trim model uses the revised CAD estimates of 263.29 and 262.29 g at 0.5 N drag. The drag reductions are separate design targets. A 0.25 s ramp is assumed for crank acceleration. Estimated gravity, inertia and drag maxima are added to the simultaneous projected contact peak. The separate stress margin replaces that contact term with two copies of the largest bank force at full lever arm.

A [regulated 7.5 V test point](https://www.philohome.com/motors/motorcomp.htm) supplies 40.8 mN·m at 201 rpm as a comparison for the lift. Apply an assumed 20% reserve to both values. For 8T → 40T assume 70% efficiency. For 8T → 16T then 8T → 24T assume 65% overall efficiency. The compound option needs 12 mm and 16 mm shaft centre distances. The 12 mm spacing needs a half-stud offset. The 9:1 drive uses two 8T → 24T stages on 16 mm centres and assumes 63% overall efficiency. At 0.20 Hz this requires 108 motor rpm. These estimates provide no safe trip value, thermal rating or physical release.

### Replay format

- `flatA.json` contains frame poses, commands, exit events, settled receipts, faults and peak contact measurements. In `poses[k]`, element zero is cumulative crank **revolutions**, element one is gate-cycle seconds or −1 for idle. Frame time is (k + 1) / 20 − 0.6 seconds. Startup begins with 0.6 seconds of settling. `restarts` records every revolution including adjacent ones.
- `flatA.bin` is gzip-compressed little-endian Int16. Each frame contains 300 XYZ triples in sphere ID order. Add frame deltas to the preceding frame, starting from zero, then divide by ten for millimetres. A removed sphere has a decoded zero triple.
- `loadsA.json.gz` is a gzip-compressed JSON array of time in seconds, turns, even-bank N, odd-bank N and projected contact mN·m sampled at 20 Hz from 0.05 s onward. The report's per-minute bands use these samples. Use the solver-rate peaks for sizing.
- The raw event `stroke` and `counts` fields use elapsed time bins of length T. Pauses make these different from actual crank turns. The report's `exitsByLatestTurn` groups exits by the most recently started revolution, with slot zero before any motion. Gates draw from a buffer, so this is a timing relationship.

### Slower drive follow-ups

The follow-up runs R through Z4 use T = 5 s at the same 300-ball fill. Y1, Y2 and Y3 use T = 4 s. Y4 and Y5 repeat T = 5 s with higher contact frequency. In all of these, a two-stage 9:1 reduction yields 108 or 135 motor rpm. [The matrix](trials.mjs) records the exact frequency, solver iterations, subiterations, prediction distance, geometry and packing choice. Changing contact settings at fixed packing is a sensitivity study. All the results are retained, including runs that invalidated themselves during settling. A different result at a different timestep is an uncertainty to address before building.

For Y-numbered traces only, the solver periodically emits a checkpoint with the prefix `partial`, for example `partialY1.json` and `partialY1.bin`. The same format applies to pose and sphere data. A partial trace is unfinished and has no parked endpoint. Completed or rejected runs replace it for scoring. The raw checkpoint's load observations have a separate file named `partialY1-loads.json.gz`.

### Reading the evidence

[Trial table](trials.csv) lists finished and rejected runs only. For a running Y1 or Y5 trial, `node snapshot.mjs Y5 clipY5` validates and saves the latest available minute boundary under an unused name. The `previewY1` and `previewY5` files each preserve their first minute. No unfinished trace is counted as a success.

The two standard 5:1 cross-checks both completed 300 commands. Run A took 55 lift turns, run B took 53. Projected normal moments were 49.52 and 41.95 mN·m. The gate contact peaks differed by almost a factor of two (3.22 versus 1.74 N). Each is one contact manifold's normal force. The axial load on a rack depends on contact direction, simultaneous contacts, friction and inertia. The gate drive cannot be approved from these numbers.

The alternate −8° floor with a deck-following pack completed 300 commands in trial L. Its projected moment was 41.29 mN·m. In the matched eight-second floor probes, −6° gave 46.69, −8° gave 41.29 and −4° gave 41.19 mN·m. That sensitivity makes a simple relationship between floor slope and load hard to defend. All four shelf trials crossed the contact-overlap rejection threshold. The reverse shelf lowered the early projected moment, but K reached 1.0034 mm at the left wall after only 17 settled receipts.

The 0.40 Hz alternative completed 300 commands at 360 Hz in E. The 480 Hz pace probe at the same crank speed invalidated itself with 1.0834 mm overlap before the first catch. Use the passing replay to inspect the mechanism and the failed trace to define the next validation test. No single replay establishes reliable physical operation.

### Independent depth check

[Geometry records](geometry.json) supplement the original manifold results. At each solver step in the stated intervals, compute the signed normal distance of every sphere centre over the finite deck face. Subtract it from the 9.25 mm radius. At the deepest point, recreate the cuboid and cross-check the distance with Rapier's point-projection query. The solver's contact manifold can describe a different instant from the integrated sphere position. Report both quantities. The numerical-depth screen is separate from dispensing accuracy.

| Trial | Checked duration after settling | Reported deck depth | Direct deck depth |
|---|---:|---:|---:|
| A | 66 s | 0.8837 mm | **1.0067 mm** |
| B | 70 s | 0.8784 mm | 0.9401 mm |
| E | 25 s | 0.8652 mm | 0.8904 mm |
| L | 2 s | 0.8749 mm | 0.8917 mm |
| S | 25 s | 0.9814 mm | 0.9930 mm |
| Y1 | 8 s | 0.9855 mm | **1.0040 mm** |
| Y5 | 5 s | 0.9885 mm | **1.0141 mm** |

A, Y1 and Y5 fail the separate 1 mm geometric screen even though the manifold reports less. In A the direct peak occurs 65.223 s after settling, well after initialization. Y5 finished all 300 receipts and parked in 607.79 s despite the discrepancy. A full count and an acceptable geometric model are independent outcomes. These are limited checks. No claim is made for the unobserved intervals. The low-rate replay stores 0.1 mm coordinates, so it can locate a concerning interval but cannot resolve hundredths of a millimetre. `sampledDeck` in the trial report contains that low-rate estimate and the maximum coordinate-rounding contribution.

To regenerate, run `node trials.mjs` on the existing recordings. Then run `node deck.mjs`, `node deckA.mjs`, `node deckS.mjs`, `node deckBEL.mjs` and finally `node geometry.mjs`. The first four deck scripts perform actual short re-simulations. The final script verifies the cuboid projection and reports the check intervals.

For the sidewalls the replay audit separately computes overlap against the inner faces at ±64.4 mm. The largest sampled value in E is 1.05 mm, subject to approximately ±0.05 mm coordinate rounding. E warrants a fresh unrounded sidewall check before using that candidate. A completed trial in the CSV denotes the original solver and count tests only. Consult the independent table above alongside it.
