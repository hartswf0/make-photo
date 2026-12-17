# F.A.R.E. Lab
Force, Acceleration & Resistance Engineering

## Paris, 1914

Two drivers approach a crossing. The red car comes from the left. The cab has a clear lane straight ahead. Freeze the model a sixth of a second before contact. From inside the cab the red car has barely entered the windshield. From above, the paths are already legible.

Move your head and the evidence stays put. Move one car back six metres and the evidence changes.

That distinction is the experiment. A miniature can make a claim through the arrangement of its parts. A running model adds another claim about what follows from that arrangement. Its assumptions deserve the same scrutiny as its results.

The title refers to the courtroom model in Wittgenstein’s September 1914 notebook discussion. The street, vehicles and runs here are invented. For the connection to engineering models, see Susan G. Sterrett, [Pictures, Models, and Measures](https://wittgenstein-initiative.com/pictures-models-and-measures/).

## Try the counterexample

1. Open dist/index.html. Tap Impact. At 1.350 s the taxi and red car meet. The impulse is 7.47 kN·s.
2. Tap Totaled Recall to read State of Affairs. Cyan tracks cab velocity. White follows the red car. Orange shows the contact normal acting on the cab.
3. Tap Table to sit in the cab. Drag sideways. Tap again for Orbit, Street, Chase and Table.
4. Tap What if? Set Cross traffic delay to 0.50 s. Keep approach speed at 62 km/h. Run B. The engine moves the incoming car back by its initial speed multiplied by the delay. Neither vehicle touches the other in the 3.25 s observation period.
5. Reopen What if? to compare the two outcomes. Original A restores the baseline. B changes the starting conditions of the scripted run. It does not replay your manual steering.

## Other experiments

- Trading Paint models a gentle sideswipe. The doors exchange paint below the impulse needed for a permanent dent.
- Curb Your Enthusiasm stops the ride on curb contact. Change the braking distance to stop short.
- Keep the Change tests asymmetric steering pull after an offset hit.
- Cross traffic adds a second crossing vehicle. Head-on tests mutual deformation.
- Flight and Hammer take place in the proving pit.
- Depth study puts a pink marker in front of the screen plane. Drag sideways to compare it with the recessed knot.
- Open dist/impact.html for the original five driving tests, including free drive and the timed slalom.
- Open [proving-ground.html](proving-ground.html) for five more demos on one page: fares, four lanes of traffic, a curb street, barrier protocols and the proving table. Add `#fare`, `#paint`, `#curb`, `#barrier` or `#table` to open one directly.

## Controls

Drive starts a manual trial. Press Start or hold gas. The crossing, sideswipe and head-on trials use rolling starts. Other trials start from rest. Use the wheel, brake for reverse, both pedals to slide, or WASD and space. R resets and C switches the camera. Recall returns to the strongest recorded hit in the last 12 seconds.

The replay records poses and mechanical state at 60 Hz plus event steps. Scrub or play at 1/8, 1/4, 1/2 or full speed. Next hit visits later contacts. The three-dot menu saves JSON or records a silent scene video for up to one minute on supported browsers. Tap REC to finish. Save before leaving or changing runs.

Head track requests the front camera only on demand. Use HTTPS or localhost and allow the model download. Recenter from your natural seated position. The Table camera translates with the estimated eye. Drag rotates the model itself. For simulated head motion choose Drag to lean. In Cab, head movement shifts the viewpoint and nose position relative to the eyes estimates turning. The camera preview never enters canvas video. Tap Stop cam to release it. The simulation and manual views work without network access.

## Model limits

Three.js r160 is embedded. The 240 Hz solver uses planar rigid bodies, vertical launch and landing, sprung pitch and roll, and load-limited tires. Equal and opposite contact impulses feed separate damage fields. Eight shader anchors per vehicle displace the body. Wheel drag and toe derive from the same impact record. A corner can therefore alter the path of the next collision. Vehicle contacts use oriented boxes and a single approximate contact point. The scenery is illustrative. Contact impulses, corner crush and eye distances are game estimates. They cannot establish liability, injury or a certified crash response.

Open About & checks for the 18 checks. These verify selected mechanical and optical cases. They cannot measure camera latency, calibration or frame rate on a particular phone.

## Garage

Choose Garage, rotate the vehicle, then select Run demo or Drive. Close keeps your current trial. Starting a new trial replaces the replay. The selection is saved locally when storage is available. Use ?vehicle=5#head-on for the lounge truck, or ?vehicle=6#head-on for the chair. Watch the red car after contact.

The nine vehicle IDs in order are Taxi, Obsidian, Night Train, Ochre, Enough, Living Room, Hot Seat, Loop and Feed. In Feed, use Cab and look up. The cards are fictional and entirely local.

Mass, steering rate, drive force, axle spacing, rotational inertia and collision dimensions vary. The scooter and chair start 35 cm left in Keep the Change. Enough starts 50 cm right in Hammer. Trading Paint adjusts the other lane to the width of the selected vehicle. In What if, set offset to zero to see how a narrow body can miss the post.

Every vehicle uses four effective tire patches and five breakaway pieces. The scooter pairs the patches close to its centre line and the truck combines its tandem wheels into one rear axle for the dynamics. The scooter balances automatically. Enclosed vehicles share a simplified cockpit. Trim, mirrors and the spare tire can extend outside the collision box. All masses and handling values are fictional.

## Highway

Open [Living Room](highway.html?rig=loungetrk&mode=free) and press **Test**. The truck starts at 21 m/s toward a fixed wall. The view pauses 0.20 s after contact. Change the belt setting and repeat. The readout reports the strongest recent contact for each occupant and peak chassis velocity change. The side-facing sofa has no airbag. Inside makes the body transparent. Press Play to watch recovery or reset for free driving.

In [Excavator](highway.html?rig=excavator), tap DIG for one cycle or hold Space and release to lift. Move Swing, then tap Tip load. Reach changes the cutting radius. The payload counts discrete pieces. Reset restores the pile.

Highway runs separately at 120 Hz. Its 13-point occupants respond to the vehicle's change in linear and angular velocity. Plane constraints approximate cabin surfaces. The belt limits pelvic and upper body travel. A rapid forward impulse can inflate a front bag. These are game approximations, with no injury or safety prediction. The chair and open lounge allow exits. Highway uses its own vehicles and cast. The city and garage open the corresponding model when available, otherwise the sofa comparison. The original lab replays stay in the lab.
