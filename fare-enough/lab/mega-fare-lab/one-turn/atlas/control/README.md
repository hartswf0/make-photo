# ATLAS • guarded bench controller

Prototype for two LEGO 88009 City Hubs running Pybricks 3.6.0. Only simulated devices have been tested. Use inert test balls. There is no tray sensor, blockage protection on the lift motor, independent gate limit switch, automatic recovery or safety-rated stop. Provide guards, mechanical retention against falling loads and independent, immediately accessible power isolation for **both** hubs before commissioning. A brake command cannot guarantee holding a load. Keep people clear and isolate stored energy before reaching inside.

## Prepare the fixture

| Hub name | Saved program | A | B |
|---|---|---|---|
| ATLAS-L | lift.py | 21980 DC motor with 5∶1 or 9∶1 reduction | 26912 sensor viewing one bright flag per output turn |
| ATLAS-G | release.py | 26913 front stop | 26913 rear stop |

1. Verify port assignments, gearing, shaft flag and mechanical travel with power isolated. Validate directions on an unloaded, guarded fixture with drives disengaged from the mechanism. Set FRONT_SIGN and REAR_SIGN so positive normalized motion raises the front and lowers the rear. Check POWER5 and POWER9 polarity and measure dark and bright reflection percentages under operating lighting. Place DARK and BRIGHT between the observed bands with margin. The defaults of 12 and 35 are examples.
2. Save one standalone program per hub in Pybricks Code and set distinct device names. Disconnect Code. With power isolated set the lift at its single bright flag, front stop 3 mm off deck, rear 34 mm off deck. Close guards. Power up and leave the saved programs idle.
3. On a phone supporting Web Bluetooth open the controller over HTTPS. Pair each by exact name, then start its saved program with its hub button once the controller prompts. Keep the page visible, screen awake and power cutoffs at hand. Stop and inspect if either program fails to link.
4. Choose the physically installed gearing. While commissioning, select **Unloaded fixture test only** with all compartments empty. Confirm alignment, set zero, then separately confirm guards and arm. Calibration requires at least 500 ms of stable readings. The controller trusts the manually set gate positions. Under supervision test empty individual turns and empty gate strokes. Inspect return to home after each. No receipt credit is given in fixture mode. Stop and isolate both units to change modes, gearing or load. A new session must start at step 2. Never certify a queue or receipt that you have not seen.
5. In a loaded test with guards and tray verified, index only into an empty lane or release only a visibly seated ball. Inspect after every move. Confirm receipt only after exactly one ball reaches the tray and both stops return home. Use the stop action on any ambiguity. Reinspect and realign with both hubs isolated before restarting. Never assume an interrupted order went undelivered.

## Measure before tuning

The ratio must match the installation. It is set once at calibration. The program cannot identify the gearing. The signed defaults below assume the same motor orientation with one additional gear mesh.

| Gear ratio | Signed duty | Dark required by | Valid bright return | Example time and estimated speed |
|---|---|---|---|---|
| 5∶1 single stage | +32% | 1700 ms | 650–9000 ms | 2000 ms, 30 output rpm, 150 motor rpm |
| 9∶1 two stages | −32% | 2700 ms | 1200–12500 ms | 5000 ms, 12 output rpm, 108 motor rpm |

* Lift duty starts at 32% magnitude with a software ceiling of 50% magnitude. This is an unverified starting setting. The motor has no encoder. The index must go dark for 25 ms within the selected deadline, return bright within the selected window after starting, then stay bright for 400 ms under brake. The displayed time measures start to first bright return. Approximate motor rpm equals 60000 multiplied by the selected reduction divided by elapsed ms, assuming one complete revolution with no slip. Flag width and coasting affect the estimate. A missed flag could permit extra turns. A timeout cannot protect a stalled motor from damage. Cut power promptly on binding, slip, unexpected motion or heating.
* Record several guarded turns, both unloaded and with representative loads. Inspect friction, supply, angular overrun and sensor alignment before changing duty. If warranted, change the constant offline in small steps and reload the program. Do not increase duty to force through a jam. There is no automatic speed escalation.
* With a direct 24-tooth pinion at 76.8 mm per revolution, 31 and 16.4 mm require 145.3125° and 76.875°. The program rounds to 145° and 77° and checks within one encoder degree. The planned trapezoids take approximately 420 ms and 377 ms using speed/acceleration pairs 420/5600 and 260/3200 in degrees per second and degrees per second squared. Record each measured travel time. Under load these profiles may differ. The 40 mN·m controller feedback limit is not a measurement of available shaft torque or a certified force limit. Check endpoint clearance, backlash, mount deflection and stall behavior separately.
* The log captures the largest absolute Pybricks Motor.load() estimate on the moving motor during each gate stroke, from the first control loop sample through the first reported arrival. It excludes the subsequent dwell. Treat this as an estimate for comparing repeated tests on the same setup. It cannot substitute for a calibrated torque transducer, detect all transient loads or tell you lift torque.
* The rear closes first, then the front opens, closes, and the rear returns. Each move must reach position after at least 230 ms and complete its dwell within 800 ms. Dwell is 130 ms while open and 55 ms elsewhere. Encoder drift, an invalid sequence or reported stall locks the controller.

## Gate-speed comparison

The firmware now requests **420°/s front and 260°/s rear**. At 420°/s the front motor needs 70 rpm and the first ball has more time clear of the front blade before closure. The slower motion also increased the worst modeled front torque. Recheck this tradeoff on the fixture.

| Front setting | Travel per leg | Four legs with dwells | Speed margin at 80.64 rpm | Minimum time clear before closing | Peak front / rear torque estimate |
|---|---|---|---|---|---|
| 500°/s | 379 ms | 1.808 s | −2.69 rpm | 139 ms | 17.39 / 13.79 mN·m |
| 420°/s | 420 ms | 1.890 s | +10.64 rpm | 168 ms | 19.96 / 13.79 mN·m |

The table describes ideal trapezoids under the bench program. The full-machine animation uses a different half-cosine profile. Real commands wait for measured arrival and dwell. Polling can add time at each endpoint and dwell. A 4 ms polling mock gave 424 ms front, 380 ms rear and 1.908 s overall. The base protocol fixtures use fixed 380 ms replies for message testing only.

Run `node gate_probe.mjs` with Node 24 and `@dimforge/rapier3d-compat@0.21.0`. The [isolated trough simulation](gate_probe.mjs) writes [all 298 results](gate_probe.json). Each speed passed 120 of 120 primary cases. These cross one to five identical 3 g balls, diameters 18.2/18.5/18.8 mm, friction coefficients 0.15/0.22/0.42/0.60 and 480/720 Hz. Both passed 24 more cases with ±1° rear travel error. At 16 mm every queue of two to five balls released **all balls** at both speeds. The lowered rear tip sits about 17.57 mm above the runway. A smaller ball needs a different stop geometry.

Each test settles the queue for one second, moves the gates once and watches for 0.5 s after return. Passing requires a seated first ball, that ball alone passing the 248 mm edge, its trailing surface clearing the front blade before closure begins, the next ball seated if present and numerical overlap below 1 mm during the command and observation period. The largest primary overlap was 0.363 mm at 420°/s. The test excludes upstream loading, the catch tray, tilted or sticky balls, electrical limits, backlash, flex and unit variation. These deterministic cases cannot establish reliability.

The [independent Boost External motor test](https://www.philohome.com/motors/motorcomp.htm) reports 126 rpm under 40.8 mN·m at 7.5 V. Applying two illustrative 0.8 factors gives 80.64 rpm and 26.112 mN·m for comparison. This is a sizing assumption. At the published 6 V point, applying one 20% reserve to 84 rpm leaves only 67.2 rpm, below the selected speed. Measure loaded performance before use.

The model uses the two 12° inclines, 24 mm runway, 24-tooth pinion, signed normal impulse per step and a Coulomb bound on axial friction. It assumes 40 g per rack, 0.5 N running guide drag and 80% efficiency, adding full acceleration allowance throughout each moving stroke. These are separate estimates from the live motor log. The highest 420°/s front estimate occurred during dwell as the next ball hit the closed stop. Prescribed positions cannot simulate a motor stalling or teeth skipping.

## Link

Embed a div with id hardware followed by a module script loading control/ui.mjs. No credentials, images or commands are stored. The controller uses service c5f50001-8280-46da-89f4-6d8051e4aeef and characteristic c5f50002-8280-46da-89f4-6d8051e4aeef. Writes with response start with 0x06. Stdout notifications start with 0x01. Commands and replies are newline-terminated ASCII except immediate stop X.

Each program sends BOOT L1 or BOOT G1. The phone sends H plus a six-digit challenge and checks the role and echo. This checks routing and freshness only. It does not authenticate the device. Numbered P heartbeats start at one and report reflection or normalized angles. The phone aims for a 160 ms interval, blocks commands with stale replies and faults after 570 ms. From calibration onward each hub checks for 700 ms heartbeat loss inside its own control loop. This depends on the loop continuing to run. On failure the phone invalidates queued writes and attempts X on both links. A blocked, disconnected or suspended device may miss it.

Calibration uses C5 or C9 for the lift and C for gates. CAL L5 or CAL L9 and CAL G must match. A then requires ARM from both hubs. L plus a ticket expects RUN, DARK, PARK and CHECK. G plus a ticket expects RUN, HELD, OPEN, SHUT, HOME and CHECK. Endpoint replies include elapsed milliseconds. Gate endpoints append the estimated peak mN·m. Only a positive manual inspection permits R with the same ticket, followed by READY and the next per-hub ticket. No replay or reconnect runs automatically.

## Checks and references

Run `python -B test_hubs.py` and `CHROMIUM=/path/to/chromium python -B test_phone.py` from this directory. The second uses Python Playwright with simulated GATT and the adjacent hardware.html when present. These tests exercise logic only. Verify firmware compatibility, memory, real BLE timing, mechanical alignment and load limits on the guarded rig.

* [Pybricks hub communication example](https://pybricks.com/projects/tutorials/wireless/hub-to-device/pc-communication/) and [BLE protocol](https://docs.pybricks.com/projects/pybricksdev/en/latest/api/ble/pybricks.html)
* [City Hub](https://docs.pybricks.com/en/v3.6.0/hubs/cityhub.html), [Motor](https://docs.pybricks.com/en/v3.6.0/pupdevices/motor.html), [DCMotor](https://docs.pybricks.com/en/v3.6.0/pupdevices/dcmotor.html) and [ColorDistanceSensor](https://docs.pybricks.com/en/v3.6.0/pupdevices/colordistancesensor.html)
* [Web Bluetooth selection](https://developer.mozilla.org/en-US/docs/Web/API/Bluetooth/requestDevice) and [writes with response](https://developer.mozilla.org/en-US/docs/Web/API/BluetoothRemoteGATTCharacteristic/writeValueWithResponse)

## Visitor request and bench log

With both hubs armed and no move in progress, **Open visitor camera** presents a separate screen in a frame. It clears the previous lane and guard confirmations. Camera and expression matching are optional. A tap on **Request one ball** closes the frame and asks the operator for one ball. The frame passes only a request or a dismissal. No expression, mood, image or motor instruction travels with it. Closing the frame leaves the physical checks in force. The operator must check the guards, empty tray and queue and explicitly command a single stroke. Unloaded mode suppresses visitor requests. Stop both before leaving the page.

**Session log → Save session JSON** exports the chronological motor events with elapsed page milliseconds, operating state and confirmed count. The display retains the latest 40 rows. Export before resetting or navigating away. The in-memory log excludes camera sessions and feelings. Receipt counts require a human observer. Use a second count for qualification.
