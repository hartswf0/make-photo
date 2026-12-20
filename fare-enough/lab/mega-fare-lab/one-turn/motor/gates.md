# L285 • two independent gates

**Supervised bench prototype.** Test with dry, smooth 16 mm inert balls. Keep the hopper capped and place a catch bin under the exit. Both gates can be partly open during a stop, so the whole load may drop. A power loss or a brake command cannot close a gate. Use an independent manual hopper shutoff before servicing. Keep hands out, shield all pinch points and isolate power before any adjustment. The motor encoders cannot detect a detached rack.

## Setup

Use [the shared handset](phone.html), the [Technic Hub and exit-vane guide](setup.md), and **[gates.py](gates.py)** as the single program in Pybricks 3.6. The crank program would overrun these racks. Test motor polarity with both pinions uncoupled first.

| Port | Part | Home | Positive motion |
|---|---|---|---|
| A | Technic Large Motor 88013 | Lower gate centered and closed | Open right |
| B | SPIKE Color Sensor 45605 | Dark background, vane free | White pulse when a ball exits |
| C | Technic Large Motor 88013 | Upper gate left and open | Close right |

Each motor drives its own 24-tooth pinion over a rack. Viewed facing the output shaft, counterclockwise rotation moves the rack right. Use witness marks on both blades. At a nominal 12 mm pitch radius an 86° turn moves 18.01 mm. Measure the actual displacement under the assembled guides. Aim for 18.0–18.4 mm with full aperture clearance. Fit stops 1 mm behind zero and 19 mm ahead of zero, leaving room for backlash. Inspect manually for binding along the entire stroke. Stop if either gate contacts its hard stop in normal use. The 2° encoder tolerance corresponds to about 0.42 mm before backlash.

1. Connect with the hub idle and the program stopped. Start the program using the hub button. Check the phone says **Two gates** before confirming home. Confirm only after inspecting both marks, the exit and the guards.
2. Run an empty test. A missing exit pulse locks the program with the upper gate closed and the lower open if the opening sequence completes. Power off, isolate the hopper and realign both racks before another run. Test the physical stop at no load.
3. Run one sphere, then two with a second observer counting actual exits. Film both witness marks and the flag. Keep the feed small until the timing and count are repeatable. Stop on any pinch, displaced mark, missed pulse or uncommanded release. A successful pulse can still mask a pair touching each other.
4. Any fault requires physical stop, isolation, inspection and manual rehoming. No automatic retry. The phone remains a request device. The hub schedules both motors.

## Cycle

| Time after accepting V | Action |
|---|---|
| 624 ms | A opens. |
| A start + 96 ms | C closes. Abort if delayed past 105 ms or if A is outside 28–39°. |
| A start + 190 ms | Require C at least 19° along. |
| A start + 400 ms | Both drives must have settled near 86°. |
| 1,440 ms | A closes only after one complete exit pulse. |
| 1,848 ms | C opens only after A returns within 2° of zero. |
| 2,400 ms | Both at home. Brake and observe another 1,000 ms before accepting the result. |

The [Pybricks motor profile](https://docs.pybricks.com/en/v3.6.0/pupdevices/motor.html) requests 500°/s, 8,000°/s² and a 50 mNm feedback limit. Drive timing is a hypothesis. The original arena translates blades at constant speed for 168 ms. A trapezoidal 86° move at the configured limits takes about 234.5 ms. At 96 ms the lower shaft should have traversed 32.4°, compared with 49.1° under the constant-speed assumption. The 105 ms cutoff rejects gross delay. It does **not** establish a safe timing margin.

## Why one millisecond matters

Run `node motor/check_profile.mjs` from the source tree with the arena dependencies installed. It substitutes a prescribed trapezoidal trajectory in memory and retains the same balls, contact solver and cases. [Recorded results](profile.txt) show status and peak sampled overlap in mm, in arena order. Only the 96 ms trial includes Bulk.

| Simulated upper delay | Single exits without flagged failures | Failure |
|---|---|---|
| 96 ms | 9 of 9 | None in this sample |
| 97–100 ms and 105 ms | 7 of 8 at each delay | High grip pinched |
| 110 ms | 6 of 8 | Large and High grip pinched |
| 129 ms | 6 of 8 | Large pinched and High grip leaked |

A one-millisecond shift changes which 360 Hz solver step sees the blade. This test exposes sensitivity in the discrete model. It cannot measure physical timing tolerance. Real friction, motor tracking, button latency on the hub, backlash, vane drag and load deflection remain unverified. The controller does not claim to have solved high-grip feeding. Reject sticky or irregular stock in bench testing.

Run `python3 motor/test_gates.py` for 14 controller scenarios with scripted motors, sensor pulses, jitter and failures. These test the Python decision logic independently of the Rapier trajectory.
