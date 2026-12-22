# Helm and camera
GOAL
One hand steers, the other acts. The picture always shows the contact that matters: bow to sand, wheel to ramp, jaw to iron.

BUILD
- Left thumb: move or steer. Right thumb: one large button that names what it will do now (Throttle, Drop ramp, Tow, Grab, Bail), plus two small ones. The same layout for boat, beast and person. Tap a person, craft or beast to become it.
- Keyboard and gamepad follow the same map. Offer hold-assist and slower steering.
- Main camera: high, long-lens and slightly tilted, like looking at a model on a table. Depth blur is mild and never covers the thing being controlled.
- Two others: a low surf-line camera for the approach, and a ramp camera behind the crew as it falls. Cuts happen on events, never in the middle of an input.
- The horizon stays level. The boat rocks; the camera does not. Reduced motion turns off shake and blur.
- From the high camera, crew carry small portrait tags. Selecting one draws lines to the people and things they are working with. Tags merge when crowded and fade when close.

TESTS
- At 390 x 844 and 844 x 390, nothing overlaps, no text is under 16 px and no target is under 56 px. SLOPFEEDER's 33 buttons are 22 px high or hidden; do not carry them over.
- In 20 seeded landings the point of contact is on screen and uncovered at least 95% of the time.
- One older player and one new player complete board, land, ramp, unload in under four minutes without help.
- Losing touch, focus or tracking never fires an action.
BUDGET 1 ms plus 2 ms for blur. OWNS helm.js, camera.js, tags.js.

