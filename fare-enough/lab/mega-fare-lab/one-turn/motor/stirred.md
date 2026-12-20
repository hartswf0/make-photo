# Three drives • optional stirring cartridge

The extra 88013 on **port D** moves a small paddle just above the throat. It makes three out-and-back strokes in each 2.4-second gate cycle. A and C still meter the ball. B still watches the discharge vane. This is a bench prototype for dry, inert test balls.

## Match the hardware

Install [stirred.py](stirred.py) alone on the Technic Hub 88012 in Pybricks 3.6. Before downloading, set the `MODEL` line to the fitted cartridge. The setting is local to the hub. The phone cannot change stroke lengths. Keep the original [two-gate controller](gates.py) on L285 with no paddle.

| MODEL | Hopper angle above horizontal | D stroke | Motor target | Speed and acceleration |
|---|---:|---:|---:|---:|
| L264 (default) | 65° | 4 mm | 19° | 75°/s and 630°/s² |
| L192 | 45° | 4 mm | 19° | 75°/s and 630°/s² |
| L216 | 55° | 8 mm | 38° | 150°/s and 1,260°/s² |

1. Fit the [A and C racks, isolated hopper shutoff and catch bin](gates.md). Follow the [B vane calibration and BLE setup](setup.md). Guard the third drive and shield the pushrod opening as well. Keep the hub button reachable.
2. Put a 24-tooth pinion above D's rack. Face the output shaft. Counterclockwise rotation must advance the rack toward the hopper center. The drawing locates the pinion center at x = −118 mm and height 78 mm above the lower gate, with a 66 mm rack pitch line. Support the 3 mm pushrod through two aligned guides at height 58 mm. Check free movement through the wall. The 3 mm thick, 12 mm wide, 7 mm high paddle starts with its center 11 mm to the left of the throat centerline.
3. With power isolated, mark the retracted paddle as zero. Hand-check travel to the inner mark 4 or 8 mm away. Leave clearance beyond the mark for backlash. At 12 mm pitch radius the rounded motor targets give 3.98 and 7.96 mm. A 2° shaft error alone represents about 0.42 mm. Measure the real rack displacement before loading. A worn rack can slip undetected.
4. First test motor direction uncoupled. With power isolated again, couple and set A closed, C open and D retracted. Close guards before powering. Connect [the handset](phone.html) to the idle hub, start the installed program with its physical button and check the displayed cartridge ID before confirming home. Confirmation zeros all three encoders in place.
5. Validate with an empty hopper first. A missed exit pulse should latch a fault before the final paddle stroke. Stop and rehome. Use a single test sphere for the first complete run. Film the witness marks and cup, then try two spheres. Increase fill only if the observed count, gate timing and all three endpoints agree. Reject sticky, irregular or oversize stock.

## Motion and stop behavior

D advances at 0, 800 and 1,600 ms, then retracts at 400, 1,200 and 2,000 ms. Each [profiled move](https://docs.pybricks.com/en/v3.6.0/pupdevices/motor.html) takes about 372 ms on paper, leaving about 28 ms to settle before reversal. The feedback torque limit is 30 mNm. These settings need physical validation. The firmware checks each endpoint, rejects delays over 20 ms and aborts on excess travel or stall. At 2,400 ms all three drives must be home. One additional second of exit monitoring precedes acknowledgment.

**Stop at the physical hub** if anything binds or the phone becomes unresponsive. A detected fault requests braking on all three motors, including D. A passive brake cannot guarantee that the hopper stays closed. Do not reach inside. Close the independent feed shutoff from outside the guard, isolate power, check for a free-flowing stack, clear the fault and align all marks before restarting. No automatic restart, reversal or second dose occurs.

## Evidence and limits

Run `python3 motor/test_stirred.py` for 14 scripted scenarios, including each cartridge, D overtravel, a disconnected paddle, lost heartbeats, missed timing and a phone stop. The tests use motor doubles.

Run `node motor/check_stir.mjs` from the source tree to substitute trapezoidal motor trajectories for the arena's idealized blade and paddle motion. [Results](stirred-profile.txt) list status and peak overlap in mm in arena order. Only the 96 ms run includes the bulk case.

| Cartridge | 96 ms delay | 97 ms delay |
|---|---|---|
| L264 | 8/9 single, Large pinched | 7/8 single, High grip pinched |
| L192 | 9/9 single | 7/8 single, High grip pinched |
| L216 | 8/9 single, High grip pinched | 6/8 single, Large and High grip pinched |

The 360 Hz solver can put two commands a millisecond apart on different simulation steps. These results challenge the timing margin. They do not predict the physical jam rate. The model prescribes rack movement and omits electrical load, torque saturation, lag, imperfect alignment, vane dynamics and gear backlash. No physical cartridge has been qualified.
