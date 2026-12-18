# Rocky Top / Little River
## LDraw edition

Start with Play. The frog, radio and porch belong to the same yard you drive through. Tap Act III to get to the bucket. Drag the picture to take control, or press Drive. Screening returns to the current bar. The song keeps running. On slower devices the audio takes priority over the simulation.

### Make a change

* Tap Build to freeze the current view. Use Find a model, select a match and tap Frame. Try a name or a category such as Fleet or Terrain. Try Switchback 47, a mallard, the frog, a tree or a dolly.
* Grab a part and drag it. Empty space orbits the build. Pinch to zoom. Use X or Z for one stud and Y for one plate. Tilt and Rotate turn 90 degrees. Detach removes a piece. Selecting its part number and pressing Add with no selection restores a matching missing original socket first.
* To move a part between assemblies, select it, press Carry, choose another model, select an anchor part and press Fit. Finish the transfer before saving. Undo reverses a change. Rebuild resets the active assembly. Save and Load use browser-local storage. MPD exports the current pose in LDraw units. Export before closing a private tab.
* Jump to the runner and remove a 3705 axle. Its wheel loses 88% of its grip. Rebuild restores the socket. Extra mass also affects acceleration. The original chassis, joint and body solvers remain in charge of collision. A fitted part does not automatically acquire a new drivetrain role.
* Studio opens Cut to crew. In the crew view, use Build to edit the working camera. Its 30148 body determines the optical origin. Removing it holds the crew view. Restore the camera to resume shooting. The edit still positions each rig for the planned shot. Rails and hinges do not enforce arbitrary new builds or calculate tip-over.
* Rig selects a machine. Drag forward to drive or pull back to reverse. WASD and arrows also work. Space brakes. In ARM, the left half swings and extends, the right half lifts and curls. Tracks returns to travel. The trailer is towed. Wild follows animals. Takes opens the older yard contact tests, with their own clock.
* The top radio cycles between full mix, Garage and Off. In Garage the camera's distance and heading determine level, filtering and stereo position. Off leaves the edit running silently. Foley switches yard sounds separately. Studio selects a watch or a different recording when bundled. Only the vocal master has a timed edit.
* Record reel captures the running canvas and music bus where MediaRecorder supports it. Stop with Save reel. It records in real time and can drop frames. An offline film uses separate, sampled exposures.

### What is built

The scene runs on Up Back preview-v2 with the Cerebro dolly assemblies, Three r128 and a shared library of 60 preprocessed LDraw geometries. The build records store part identifiers, colour, parent and local transform. Bodies are sampled into brick courses and attached to their animated parent transforms. Cell spacing adapts to the model scale. Distant assemblies can switch to a lighter shell built from the same digital part set. The original sculpted wildlife is available with the LDraw switch off. Terrain is a patchwork of editable studded sections. The detailed world includes forest layers, tiny insects and jointed animal builds. Flowing water, light, rain, mist, sparks and some transient debris use native rendering. The stock includes both placed and dormant assemblies. These are digital assemblies. Neither fit nor mechanical stability has been certified for a physical kit.

The five acts revisit the same 320 by 410 metre map. The northern edge reaches z = −280. The upper crag is a compressed landscape. The four sky watches use a solar model at 35.7° N and a sidereal star field of 4,096 measured stars and 8,192 synthesized dust points. The local pool has 1,024 synchronizing fireflies, 512 spark and ember slots and 512 fixture, vehicle and ascent slots. They emit according to conditions. No test requires all slots to shine at once.

The yard uses a 240 Hz integration step, damage cages, suspension, articulated hydraulic tools, a winch, a press, soil displacement and moving debris. The creek uses a one-dimensional flow calculation alongside the existing local water grid. It does not solve a 1,024-square coupled watershed. Screening seeks realign music, cameras and score-driven events. They do not rewind every collision, soil edit, animal or loose part. Use a fresh session for a clean take.

### Release boundary

The Atlas folder is an isolated loader fixture. It has no production island registration or live Trough connection. Several requested systems remain research work, including full skeletal and behaviour parity across species, hand tracking in this workshop, generalized stud and pin constraints, unconstrained destruction, autonomous performance direction and deterministic 60 fps replay. No sustained frame-rate claim is made. Software WebGL is especially demanding. The public edition has its own directory.

### Credits

Up Back, Cerebro, Crossing Lab, Little River and supplied audio belong to the project. The score is the supplied Rocky Top Little River recording. LDraw part geometry derives from the project's Cerebro parts archive and the LDraw Parts Library contributors, https://www.ldraw.org/ . Geometry has been batched and adapted to Three.js. See the parts library for individual author credits and terms. Three.js licensing is included in the bundle. Star positions and photometry use XHIP via Olaf Frohn's d3-celestial stars.6.json. The notice is included in s16.js.
