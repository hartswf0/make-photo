# One turn • bench guide

This controller runs the direct-drive, **one revolution per vend** cartridge. Keep the phone away from untested variants. The arena cannot send parameters or start the motor.

For L285, use [gates.py](gates.py) and the [two-gate guide](gates.md). For D6, the extra agitator needs a separate three-lobe paddle cam with **three strokes per crank revolution**. The control program drives the crank alone. Without that mechanical linkage, the agitation in the simulation is absent.

## Fit and align

| Connection | Hardware | Setup |
|---|---|---|
| Controller | [Technic Hub 88012](https://www.lego.com/en-us/product/technic-hub-88012) | Keep the physical stop button and power compartment accessible outside the guard. |
| A | [Technic Large Motor 88013](https://www.lego.com/en-us/product/technic-large-motor-88013) | Direct 1:1 drive. Support the crank axle with bearings. Install a witness mark on the crank and a matching mark on the frame. |
| B | [SPIKE Color Sensor 45605](https://education.lego.com/en-us/products/lego-technic-color-sensor/45605/) | Read a hinged vane just downstream of the meter. The sensor measures the vane, independent of ball color. LEGO lists this sensor as retired. |

1. Use 16 mm dry, inert test spheres. Keep them away from children. Keep off-the-shelf candy out of the prototype until a suitable food-contact path and cleaning process have been verified separately.
2. With power isolated, set the pocket directly under the inlet. Mark this as zero. Hand-turn one full cycle. Confirm full closure, clearance and return to zero. The front view looks toward the rear of the motor, with the output shaft pointing away. The desired crank rotation appears clockwise in that view. The script uses `TURN = -360` for this mounting. Use `+360` when mirrored. Verify first with the drive uncoupled. The encoder cannot detect a slipping coupling.
3. Over the slow exit ramp, mount a light, gravity-return paddle across the lane. Place its pivot above the balls. Make the intercept adjustable. The bench drawing uses a 14 × 32 mm PET vane with 7 mm under its tip, so a 16 mm sphere overlaps by roughly 9 mm. If that traps a ball, increase the gap toward 14 mm and adjust the flag angle to suit the reduced swing. Provide enough travel to clear the tallest test ball. On the other side of the pivot, a white tab should swing across the sensor in place of a matte black background. Shield the sensor from room light. Adjust leverage and slope until the vane returns freely between balls. Validate the optical dwell with the actual speed of travel.
4. Put guards around moving parts. Disconnect power before changing the drive, clearing a jam or moving the vane by hand. Press the hub button to stop a running program. A phone connection cannot serve as a physical emergency stop.

## Load and run

1. Back up existing programs. Install Pybricks firmware targeting [v3.6.0](https://docs.pybricks.com/en/v3.6.0/hubs/technichub.html) with [Pybricks Code](https://code.pybricks.com/), replacing stock firmware. Download **hub.py** as one Python program. Stop any running program and disconnect Pybricks Code. No other app may hold the BLE connection.
2. Serve **phone.html** over HTTPS. Open it directly in [Chrome on Android](https://developer.chrome.com/docs/capabilities/bluetooth), allow nearby devices and keep the screen awake. Power on the hub, leave it idle, tap **Connect hub**, select it and wait for the connection. Press the hub button once to start the installed program. A yellow light means the controller is awaiting manual confirmation.
3. Before arming, the phone displays reflection. Verify the idle reading stays at or below 15%. During calibration, use a static white target fitted with power off. Restart and verify at least 40% in the flag position. Return the vane to rest with power isolated. For a sweep test, use a separate slow roll or slow-motion video. Aim for 40–200 ms of white and at least 40 ms of dark between passes. A single pulse can represent two touching balls. Always compare with a physical cup count.
4. With home marks aligned and guards closed, tap **Confirm home & arm**. This zeros the motor encoder in place. There is no automated homing motion. Green means ready. Pick a feeling for a local light and vibration cue or skip. Tap **Dispense one**. Blue means busy. The color choice remains on the handset. A green light and a confirmed exit report require an encoder return and one completed sensor pulse. Inspect the cup.
5. Red, lost connection or an uncertain result means stop at the hub, isolate power, inspect the cup and mechanism, then clear and realign before restarting from step 2. There is no remote reset or automatic retry. A manually restarted program begins at ticket 1. Never issue another vend to see if the previous one worked.

## Bench acceptance

Begin without a coupled cartridge. Observe shaft direction and return. An empty pass should produce a MISS lockout. Verify the physical stop and link-loss brake under no load. With the cartridge coupled and guarded, test single spheres first. Compare every successful phone report with actual cup counts at low, half and full fill. Record stalls, late drops, uncommanded leaks and paired balls as separate failures. Inspect after each failure. Stop if the marks drift or a vane sticks. No real hardware runs have been logged here.

## Protocol and checks

The [Pybricks command/event characteristic](https://docs.pybricks.com/projects/pybricksdev/en/latest/api/ble/pybricks.html) carries writes prefixed with 0x06 and stdout notifications prefixed with 0x01, following the [Pybricks example](https://pybricks.com/projects/tutorials/wireless/hub-to-device/pc-communication/). The phone sends a dot every 200 ms, H for alignment, V plus the current decimal ticket and LF to vend, and X to latch a stop. The ticket rejects repeats inside a session. It provides no authentication. Operate under supervision.

The [motor control loop](https://docs.pybricks.com/en/v3.6.0/pupdevices/motor.html) commands 180°/s with a 720°/s² acceleration limit and 50 mNm feedback torque limit. These are starting estimates. A passive brake follows the turn. The embedded Rattle-derived finish predicate requires one pulse, ≤5° encoder error, a clear flag, no fault, heartbeat age <900 ms and ≥1000 ms settling. A four-second motion timeout, stall, [flag](https://docs.pybricks.com/en/v3.6.0/pupdevices/colorsensor.html) held over 300 ms, extra pulse or unexpected command latches a fault. Physical stopping distance and sensor behavior remain unmeasured.

Run `python3 test_hub.py` for 17 scripted scenarios using simulated ports. Run `python3 test_phone.py` with Playwright and Chromium for a mock BLE flow. Set the CHROMIUM environment variable to override the browser path. Both run without a radio.
