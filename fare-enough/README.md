# Fare Enough!

Drive the Woody with a camera in the back. One passenger, two cans, and a trip you can keep as a video.

- [Tex Lexington in Ethiopia on Mars](https://hartswf0.github.io/make-photo/fare-enough/?world=mars) owes somebody a drink. Watch the road before you reach the windmill. Two taps on the horn call a dust front.
- [Etta in Up Back](https://hartswf0.github.io/make-photo/fare-enough/?world=yard) is returning a reel to the silver trailer. Ask another question when she starts talking about her sister.
- [Makeda at the Sealed Line](https://hartswf0.github.io/make-photo/fare-enough/?world=rail) wants to cross before the count. Her bees are on that train.

## Try the same morning twice

[Start with Tex and seed 9](https://hartswf0.github.io/make-photo/fare-enough/?world=mars&seed=9). Hold Go straight ahead for about two seconds. A barrel is in your lane. When a can comes off the roof, stop near it and pick it up. Wrap the ride, save it, then choose **Same setup**. This time leave the can behind. Compare the conversations and each passenger decision under **What happened**.

A seed repeats the initial temperament, cargo layout, train timing and starting positions. The driver, the moving animal, the renderer and the timing of events can change what happens next. **New ride** draws another seed. The numbers in the ride log describe simulated characters. They have no diagnostic meaning.

## Drive and film

Choose **Roll camera**. Hold the pedals and steering controls or use WASD / arrows. Brake through zero to reverse. Space holds the car. E asks a question or takes the action shown on the middle button. Slow down to offer help, reload a can, give water or drop someone off. Tap the picture to attract the passenger’s attention. H honks, R operates the radio, C changes cameras and P pauses. Drag to orbit. Auto looks for a reaction after a bump. The on-screen controls fade when you stop. Move the pointer or touch the screen to bring them back.

**Wrap** ends the take. Leaving the cab ends it automatically after a few seconds. Each take has a five-minute limit. Save before leaving the page. Recording runs locally using the browser's canvas capture, Web Audio and MediaRecorder. The MP4 or WebM includes the shot and sound mix. Save captions as SRT and the event log as JSON. The controls, map cues and captions stay out of the recorded picture. Muting the monitor leaves sound in the recording. No microphone or upload. Capture, codecs, haptics and frame rate depend on the device. If recording is unavailable the event log and subtitles still work.

## How the encounter works

`encounter.js` advances the car, people, moving rail crossing, speech and cargo in 1/90 second steps. Contacts use a three-circle vehicle footprint, oriented boxes, speed and direction. A passenger interrupts speech, braces, judges what happened and may ask to get out. Fear subsides. Slowing down, recovering a can or helping someone can repair trust. An apology can fail. There is no prescribed sequence of stops. The dialogue is a finite set of 126 English cues synthesized with Kokoro. They are selected and interrupted at runtime. Repeated encounters can reuse lines.

`places.js` mounts the original Mars world and the Sealed Line train and terrain modules. The yard uses the original Up Back builders for its ground, vehicles, leaves and scenery. These are driving areas adapted from the source worlds. Run `node fare-enough/tools/bind-yard.mjs` from the repository root after changing the source builders. The other games' network sessions, objectives and inventories remain separate.

`wagon.js` fits seats, a live dashboard, a woven interior and a second camera to the Make Photo wagon and drives the existing cast, eyes, eyelids, head, expression and hand rigs. `lens.js` composes shots in real time, renders a second view of the same actor in the mirror and grades the picture. `audio.js` mixes speech, cabin, engine, weather, music and impact sound. `sound/bank.js` holds clip offsets, words and mouth movement envelopes. The ride log records speech, interruptions, cuts, contact, shifts in trust and fear, and the passenger’s exit.

Serve the **repository root** with a static HTTP server and open `/fare-enough/`. No package install or build step is required. With recent Node, run `node fare-enough/tools/check.mjs` for simulation checks. These include 294 stress runs, two controlled impacts with different responses, a passenger handoff, a truck, a walker, a water gift, a moving train and cargo after exit. These checks exercise the rules separately from the GPU.

## Sound and type

The radio arrangements and synthesized effects were made for Fare Enough. Short CC0 recordings from Freesound are mixed into the rides and earlier editions.

- [Cab interior by squareal](https://freesound.org/people/squareal/sounds/237374/)
- [Horn by qubodup](https://freesound.org/people/qubodup/sounds/185479/)
- [Door by Sadiquecat](https://freesound.org/people/Sadiquecat/sounds/832395/)
- [Donkeys by felix.blume](https://freesound.org/people/felix.blume/sounds/246406/)
- [Bottles by craigsmith](https://freesound.org/people/craigsmith/sounds/487136/)
- [Bark by qubodup](https://freesound.org/people/qubodup/sounds/827323/) in the earlier studio

Barlow Condensed, DM Sans and DM Mono are bundled with their OFL notices. The [first drive](./archive/drive.html) and [episode studio](./archive/studio.html) remain accessible from Field notes.
