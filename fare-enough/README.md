# Fare Enough!

[Drive the night shift](https://hartswf0.github.io/make-photo/fare-enough/)

Hana is at the curb with her dog, Sir. She wants to go to the old cinema. Her mother's kitchen is in a blue can on the roof. The train passes overhead every minute.

Pick her up, take the side streets, or head out alone. You can stay on shift as long as you want. Come to a stop at the marker and choose **Let out** to get paid. The next fare appears up the street. If you drive away from a city pickup, **New fare** calls a different passenger nearby. Your tip depends on how you drove and what you did after a mishap.

## Driving

| Action | Touch | Keyboard |
| --- | --- | --- |
| Steer and accelerate | Hold arrows and Go | WASD or arrows |
| Cruise until canceled | Double tap Go, tap a pedal to cancel | G |
| Slow down, then reverse | Hold Brake | S or down arrow |
| Pick up, ask, help, reload, apologize, let out | Center button | E |
| Horn and radio | Right side | H and R |
| Change view | Camera, or drag the street to orbit | C |
| Park at the keyboard | Keys icon | K, then 1–8 |
| Pause or switch worlds | Ⅱ | P |
| Keep the last few seconds | ↶ | B |
| Start or stop a recording | Rec or Stop | V |

Start on Easy. Tap **Pace** in the cab guide to change to Normal or Fast. Tap the mirror to face the passengers, then tap the picture to return. The camera follows your cab until you select another view. Auto cuts between the road, reactions and the back seat. Tap the street to see who looks at the camera.

At the keyboard, choose **Keys**, **Organ** or **Bass**. Tap **Loop**, then play your first note. You have four seconds. Head back out while it plays. You can play over a loop, stop it or clear it.

## One shift, four places

Use **Change worlds** in the pause menu to leave the current fare. It keeps your shift total, music loop, replay buffer, saved clips and any open take. You start at the new location. Each place has its own driving area.

- [Overpass](https://hartswf0.github.io/make-photo/fare-enough/?world=city) joins two imagined neighborhoods drawn from Addis and D.C. Follow the gold marks. Watch for cross traffic. Hana and Sir, Solomon and Ruth have different ideas about the right way to transport a can.
- [Ethiopia on Mars](https://hartswf0.github.io/make-photo/fare-enough/?world=mars) puts Tex Lexington in the passenger seat. Try honking twice.
- [Up Back](https://hartswf0.github.io/make-photo/fare-enough/?world=yard) takes Etta up the hill to the Airstream. Ask about her sister.
- [Sealed Line](https://hartswf0.github.io/make-photo/fare-enough/?world=rail) takes Makeda to the far bank. Wait for the last car to pass. Listen for the bees.

[First Drive](https://hartswf0.github.io/make-photo/fare-enough/archive/drive.html) and [Episode Studio](https://hartswf0.github.io/make-photo/fare-enough/archive/studio.html) are the two earlier editions. Each has its own entry in [Make Photo](https://hartswf0.github.io/make-photo/?q=fare).

## Keep a moment

The camera buffers locally after you press **Drive**. Nothing goes to a server. Choose a 15, 30 or 60 second window under **Ⅱ**. The nearest complete video keyframe sets the replay length. A browser that only records MP4 uses overlapping takes with approximate lengths. **Rec** runs separately until you hit **Stop**. You can save a replay during a take.

**Clips** pauses the drive. Watch each clip and download its video, subtitle file if anyone spoke, or event log. The picture, mirror, voices, live keyboard and game sounds go on the recording. The controls and captions stay off the image. Muting the monitor keeps audio in the mix. There is no microphone input.

The tab holds saved clips in memory. Download them before leaving the game, refreshing or choosing Same setup. Long takes and many saved clips can use substantial memory. Rotate before recording for the best framing. Rotating outside a take starts a new replay buffer. Capture, codec, haptics and frame rate vary by browser. With no recording support you can still play and save the shift log.

## Building and testing

Serve the repository root with a static HTTP server. Open `/fare-enough/`. The game uses Make Photo’s local Three.js, cast, eye and expression rigs, wagon, donkey, train and terrain. The yard and city use adapted builders from Up Back and First Drive. The keyboard, mirror and dog run in the same 3D scene. You can rebuild the derived modules with `node fare-enough/tools/bind-yard.mjs` and `node fare-enough/tools/bind-city.mjs`.

`encounter.js` updates the car, cargo and decisions in 1/90 second steps. `dispatch.js` chooses pickup positions and scores routes through the intersections. Contact can interrupt a line and spill cargo. Stop and pick it up, or listen to what happens if you drive away. A rider can ask to get out. The driver opens the door. English dialogue uses 240 authored cues with synthetic Kokoro voices and recorded amplitude envelopes. Lines can recur. A seed repeats the starting conditions.

Run `node fare-enough/tools/check.mjs` with recent Node for the driving and passenger checks. Run `node fare-enough/tools/check-replay.mjs` with FFmpeg for a 92-second rolling capture test. This checks retention and decodes both the audio and the video of three saved clips.

## Sound and type

The radio arrangements and synthesized effects were made for Fare Enough. Short CC0 recordings from Freesound are mixed into the rides and earlier editions.

- [Cab interior by squareal](https://freesound.org/people/squareal/sounds/237374/)
- [Horn by qubodup](https://freesound.org/people/qubodup/sounds/185479/)
- [Door by Sadiquecat](https://freesound.org/people/Sadiquecat/sounds/832395/)
- [Donkeys by felix.blume](https://freesound.org/people/felix.blume/sounds/246406/)
- [Bottles by craigsmith](https://freesound.org/people/craigsmith/sounds/487136/)
- [Bark by qubodup](https://freesound.org/people/qubodup/sounds/827323/)

Barlow Condensed, DM Sans and DM Mono are bundled with their OFL notices.
