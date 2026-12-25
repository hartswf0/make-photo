# Take Over

[Play](https://hartswf0.github.io/make-photo/take-over/) · [Watch](https://hartswf0.github.io/make-photo/take-over/?film)

Each of the 30 chapters starts with its original LDraw world and cuts to its playable counterpart. Play three rounds or swipe up for the next chapter. Tap the title to jump to any chapter. A link ending in `#7` starts on chapter 7.

- In the film, touch the scene to take over. The triangle at top right starts the film. Completed takes can replay from local browser storage.
- With Head on, face the camera briefly to center. Lean to steer, hold on an object to choose, or nod down to time an action.
- With Hand on, point with an open hand and bring your thumb and index finger together to act. Open again to rearm.
- With both on, lean to move the camera and use your hand to play. Tap a lit control to turn it off. Tap the title and choose Center to recalibrate.
- Touch and drag also work without a camera. Camera input needs HTTPS or localhost, front camera permission and a current browser. Frames stay on the device. Leaving the tab stops tracking.

Serve the repository over HTTP for local use. The build needs WebGL and DecompressionStream. No package installation or film import is required.

## Assets

`stage.gz` holds the 30 opening models, 30 playable models, LDraw part sources with attribution, palette, titles, direction and license information from Take Over. The last array element contains the license texts, including the Three.js MIT license. The runtime groups the pieces and animates them in Three.js.

Tracking uses MediaPipe Tasks Vision 0.10.14 with local WASM and model assets, loaded on demand. See [license](engine/LICENSE.txt). The numbered binary chunks concatenate in numeric order and decompress with gzip. Model sources are [BlazeFace short range](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite) and [Hand Landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task).

## Studs and contact

Touch once for audio. Tap the chapter title to mute. The seven dry plastic sounds in studs.wav were cut from an original generated brick Foley take. Web Audio adjusts playback rate, gain and pan at contact. No microphone or music is used.

The 120 Hz mechanism steps in contact.js run in stud coordinates. Loads and impulses use game units. The moving assemblies have inertia and detents. Packing Line and Ferry Landing test the descending piece against the moving receiver. Freight Balance uses torque about the yellow axle. Glaze Test releases the selected model's constituent parts on impact. Shared Water transfers one blue round brick per stroke. The game uses constrained assemblies and local collision surfaces. It does not simulate every stud or every possible collision in the scenery.

Direct chapters: [Packing Line](./#10), [Freight Balance](./#21), [Glaze Test](./#27), [Shared Water](./#28).
