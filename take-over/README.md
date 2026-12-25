# Take Over · Play inside 60 LDraw scenes

[Play](https://hartswf0.github.io/make-photo/take-over/) · [Watch and take over](https://hartswf0.github.io/make-photo/take-over/?film) · [All 60 editable scenes](./Take-Over-60.zip)

Start at the Pearl Court. Tap when the pearl reaches the open claw. The two red teeth close, then the arm carries the captured pearl. An early snap drops it back into its pan. Catch one to advance. The other claw gets a faster second chance. Land both and the crown flips. The next shot puts a stamp in your hand at Passport Control. Each of the 30 chapters now plays in two worlds. A is the opening world. B is the everyday job. Clear either scene to advance or use the arrows at any time. The title opens the chapter list and the MPD download of the current pose.

- [01A · Pearl Court](./#01A) Time the pincers.
- [06A · Silent Garage](./#06A) Roll the motorcycle past the sleeping dog.
- [10B · Packing Line](./#10B) Slide the tray under the hanging can and release.
- [15A · Falling Keys](./#15A) Catch the three keys in a row.
- [21B · Freight Balance](./#21B) Move the load until the beam rests level.
- [30B · Tape Library](./#30B) Replay the sequence on the tape deck.

## Controls

After a win or miss, pull left across the stage to wind back the last ten seconds. Move either way to find a contact. Release to run forward with the original timing. You can repeat this until you tap to continue. Reviewing an ending leaves the outcome and saved take intact.

Sound begins on the first tap or key press. Use the scene title to toggle sound. Heavy impacts give a short vibration on supported devices during manual play. Reduced motion disables that vibration and the camera kick.

Tap or drag the scene. Use the triangle at top right for film. Touch the film to take over at that instant. The director supplies the same controls as a player. Successful takes under about 116 seconds can replay locally. Returning after a win cycles through three rounds. The two dots show the active world and which side of this chapter you have cleared.

**Head** starts a front camera on HTTPS or localhost. Center for a moment, lean to position and nod to act. With **Hand**, point with your index finger. Pinch and reopen to trigger once. With both active, lean to shift the view and use your hand for the pieces. Camera processing stays on-device. Leaving the page stops the stream. Tap the title to center, select tilt, mute, or save the scene. Touch works without camera access.

**Keys** use left and right to move, space to act, 1 through 3 to select lanes, up and down for scenes, F for film, C for view and R to retry. H toggles head tracking, P hand tracking and 0 centers the camera. The circular arrow resets the current challenge. A vertical swipe changes scene.

Links accept #01A through #30B. Legacy #10 opens the job side of chapter ten. Use ?film#10B to watch a particular mechanism first.

## Models and tests

The 60 source stages in stage.gz are the moving models. The game loads the original type 1 rows from each stage, splits the moving parts into named groups and attaches pivots. The same WebGL scene holds the set, characters and playable pieces. Color cues, placement and poses can change during play. The train gains a two-plate footboard, Opening Night adds a sliding footlight and Packing Line gains a two-plate hanger.

machines.js contains the motion rules, camera framing, director inputs and MPD writer. game.js applies rigid transforms to each group and maps touches to projected objects or a continuous axis. contact.js mixes seven plastic contacts from studs.wav with 20 original generated Foley cuts in foley.mp3. The material changes with the scene. Moving parts trigger short sounds at travel intervals. Impulse, mass and lateral position control gain, speed and stereo pan. On rewind the contact samples reverse. The current pose and light values are replayed from the simulation. Time advances in fixed 1/120 second increments.

The title menu pauses the action. Choose **↓ MPD** to save the displayed pose, including the transformations inherited from other parts. Lighting effects and changes in ice transparency are renderer effects. The archive contains the 60 first-round models at their source placements, grouped for editing, plus links, parts inventories and test results. Use an LDraw editor with the official parts library.

Serve this folder over HTTP with WebGL and DecompressionStream support. Run `node take-over/check.cjs` from the repository root. Each of the 180 trials runs the director, an independent player receiving the same input and an idle control. The checker verifies source instance retention by row ID and part file, finite poses, live motion of original parts, replay agreement, initial duplicate placements and outcomes. Use `node take-over/check.cjs --export` to write the first round of each MPD and verification.csv into take-over-export.

These are digital play scenes. The game supplies hand movement, timing, buoyancy, gravity, stops and couplings. Motion is scripted or constrained by each scene's rules. The checks do not establish physical connections, clearance throughout every movement, color availability or operation with real bricks.

## Credits

stage.gz carries the LDraw part sources, authors, original stage models, palette, directions, license texts and Three.js MIT license. parts.gz adds official LDraw data for the mechanisms with the part headers retained. See [LDraw](https://library.ldraw.org/) and the [parts library agreement](https://www.ldraw.org/article/349.html).

Tracking uses local MediaPipe Tasks Vision 0.10.14 assets on demand. See [license](engine/LICENSE.txt). Numbered chunks concatenate in numeric order and decompress with gzip. Model sources are [BlazeFace short range](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite) and [Hand Landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task).
