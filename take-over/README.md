# Take Over · 60 moving sets

[Play](https://hartswf0.github.io/make-photo/take-over/) · [Watch and take over](https://hartswf0.github.io/make-photo/take-over/?film) · [All 60 editable mechanisms](./Take-Over-60.zip)

Start at the Pearl Court. Tap while the pearl passes between the claws. The next shot puts a stamp in your hand at Passport Control. Each of the 30 chapters now plays in two worlds. A is the opening world. B is the everyday job. Clear either scene to advance or use the arrows at any time. The title opens the chapter list and the MPD download for the current round.

- [01A · Pearl Court](./#01A) Time the pincers.
- [06A · Silent Garage](./#06A) Push slowly enough to avoid waking the guard.
- [10B · Packing Line](./#10B) Drag the tray to the matching marks and release the drum.
- [15A · Falling Keys](./#15A) Set the three organ stops.
- [21B · Freight Balance](./#21B) Move the load until the beam rests level.
- [30B · Tape Library](./#30B) Wind both reels until the yellow marks face each other.

## Controls

Tap or drag the scene. Use the triangle at top right for film. Touch the film to take over at that instant. The director supplies the same controls as a player. Successful takes under about 116 seconds can replay locally. Returning after a win cycles through three rounds. The two dots show the active world and which side of this chapter you have cleared.

**Head** starts a front camera on HTTPS or localhost. Center for a moment, lean to position and nod to act. With **Hand**, point with your index finger. Pinch and reopen to trigger once. With both active, lean to shift the view and use your hand for the pieces. Camera processing stays on-device. Leaving the page stops the stream. Tap the title to center, select tilt, mute, or save the mechanism. Touch works without camera access.

**Keys** use left and right to move, space to act, 1 through 3 to select lanes, up and down for scenes, F for film, C for view and R to retry. H toggles head tracking, P hand tracking and 0 centers the camera. The circular arrow resets the current challenge. A vertical swipe changes scene except on the ice crossing, where vertical movement drives the floe.

Links accept #01A through #30B. Legacy #10 opens the job side of chapter ten. Use ?film#10B to watch a particular mechanism first.

## Models and tests

The original 60 LDraw stages in stage.gz are the scenery. Each shot adds a dedicated LDraw mechanism in the foreground. The exact same type 1 rows and pivot groups feed the instanced renderer and MPD writer. Packing Line uses its original multi-level MPD with the two trestle occurrences expanded for live motion.

machines.js defines all 60 builds, their control laws and the director for each one. Contact sounds in studs.wav use seven original plastic Foley cuts, mixed by contact impulse and mass. Time advances in fixed 1/120 second increments. The original scene is rendered into a soft background texture when the camera changes. Interactive components remain at full resolution.

Serve the folder over HTTP with WebGL and DecompressionStream support. From the repository root, run `node take-over/check.cjs` to run all 180 rounds. Each test runs a director, an independent player receiving the same input, and an idle player. It checks the moving poses, duplicate placements and results. Use `node take-over/check.cjs --export` to write the first round of each MPD into a new local output folder.

The archive contains the 60 first-round mechanisms, scene links, inventory rows and test results. These are digital play models. Some pieces represent a hand moving loose parts. The software supplies timing, gravity, guidance or coupled movement where required. No motor, unseen gear train or physical reliability is implied. The original stage scenery is separate from the exported moving models.

## Credits

stage.gz carries the LDraw part sources, authors, original stage models, palette, directions, license texts and Three.js MIT license. parts.gz adds official LDraw data for the mechanisms with the part headers retained. See [LDraw](https://library.ldraw.org/) and the [parts library agreement](https://www.ldraw.org/article/349.html). Catalog comparisons use [Rebrickable](https://rebrickable.com/downloads/).

Tracking uses local MediaPipe Tasks Vision 0.10.14 assets on demand. See [license](engine/LICENSE.txt). Numbered chunks concatenate in numeric order and decompress with gzip. Model sources are [BlazeFace short range](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite) and [Hand Landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task).
