# The Bucket Bet • Hand Butter and Head Butter

The failure that matters is a machine acting on a movement the player has already abandoned. In the original build, a replay of two pinches captured **410 ms earlier** took iron panel 01. The worker had one outstanding frame, but the game used the arrival time to refresh the wrist. A limit on the number of frames did nothing to limit their age.

## Combined tracking trial

[Play the excavator](bucket-bet.html?rig=dig) · [Open the field reel](bucket-bet-reel/) · [Inspect the measurements](bucket-bet-reel/world-motion.json)

One perception worker runs both models. A MessageChannel delivers landmarks to a second worker for wrist matching, filtering and gesture recognition. The game thread validates ownership and age before committing a command. It also runs the world and renders it. A nonblocking GPU fence limits outstanding draws. When a draw takes over 180 ms, the controller allows another 155 ms for tracking before submitting the next draw. The fallback trades frame rate for tracking time.

**The 30 FPS target remains open.** In a 30-second Chromium 131 test at 640 × 400 with ANGLE SwiftShader, the full world submitted 53 frames (1.77 FPS). The game accepted 45 hand and 52 face updates. There were 37 replies with two hands visible. Recognition took 0.2 ms at p95 and total reply age reached 534.7 ms at p95, including rejected samples. These are software-rendered draw submissions. Phone presentation rate and intentional gesture accuracy remain unmeasured.

Run `DURATION=30 python tests/world-motion.py` with FFmpeg. The test loops the first 20 seconds of [Fuzheado’s ASL demonstration with Travis Dougherty](https://commons.wikimedia.org/wiki/File:American_Sign_Language_demo_-_Travis_Dougherty.ogv) as a 24 Hz camera feed. It checks liveness only. The footage is [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) and is downloaded for local testing.

## What a camera frame can authorize

A frame belongs to one session, one job, one camera calibration, one rig, one role, one build mode and one load. A reply must match its submission before the controller will use it. Recenter, manual release, rig changes and camera shutdown invalidate pending intent. Counters remain available through `yard.api.fingers.stats`. No debug overlay or camera image log is needed.

| Input condition | Allowed outcome |
| --- | --- |
| Worker busy | Keep one job in flight and zero waiting images. Remember only the newest skipped timestamp for up to 42 ms. |
| Duplicate or out-of-order response | Ignore it. It cannot retire another job. |
| Age over 180 ms at dispatch or receipt | Discard the gesture. Leave any held load on its rig. |
| Truncated, nonfinite, degenerate or excessive hands | Reject the sample. Never run the pinch solver on those landmarks. |
| Closed fingers on entry | Wait for two open observations before arming. |
| Single brief index pinch | Require a second close observation at least 14 ms after the first. |
| Tracking goes missing while aimed | Cancel the pending pass. Reacquire open. |
| Camera or worker stalls after startup | Stop capture and release both workers after a 3.6 s watchdog interval following the first reply (15 s before that reply), subject to browser scheduling. Touch and mouse remain available. |
| One model fails to load | Continue with the model that loaded. Keep manual input available. |

The age limit is a starting point for this game. It applies to the timestamps available to the browser. When the browser omits capture time, timing starts at presentation or sampling. It cannot account for latency hidden inside the camera. The controller checks the threshold at submission and after recognition. The display can still show the result later.

## What is bounded

- An iterative walk through the starting excavator scene counted 2,089 objects and a maximum depth of 14 edges from the root. These numbers describe a single starting scene. They do not measure JavaScript stack frames or constrain later assemblies.
- A scan of named calls found two small recursive paths in game code. Garage supports could call the release function again on roof pieces. The co-op viewer could reopen the controls function for the hands section. Both paths now use a single pass. Asynchronous video callbacks return between frames. Three.js traversal, bundled networking code and browser internals remain outside that analysis.
- The worker draws into one reused surface, with a longest side of 384 pixels. At 384 × 288 the previous RGBA readback allocated 442,368 bytes per capture. A 66-submission baseline moved 29,196,288 bytes through that path. On supported browsers the new path transfers a VideoFrame and closes it in a finally block. The fallback still allocates a bounded RGBA image. Neither path bounds total browser memory.
- The solver reuses vector scratch space per wrist. Landmark objects, detector output, scene geometry, browser-managed frames, WebAssembly and GPU resources still have their own lifetimes. This game has no hard real-time guarantee, no proven worst-case stack bound and no flight-software certification.

## Repeat the checks

Run from the folder containing `bucket-bet.html`. Use Node 20+, Python 3.10+, Playwright 1.48+ and a WebGL-capable Chromium. Set `CHROME_BIN` to the browser executable if needed. Run browser tests one at a time.

```sh
node tests/shore.cjs
python tests/motion.py
python tests/vision.py
python tests/vision.py --rgba
python tests/inputs.py
python tests/bucket-bet.py
```

The motion test injects landmark packets and clock faults through the controller. It covers queue pressure, delayed and duplicated replies, malformed hands, start and stop, role changes, occlusion, feints, offhand passing and denial of camera access.

The vision test downloads hash-checked copies of the pinned MediaPipe files and a public Google sample image into temporary storage. It can instead use an existing `VISION_FIXTURES` directory. The test moves the image across a 640 × 480 canvas stream and runs the actual detectors in a worker. Full game rendering is disabled during measurement. In one Chromium software-rendering run, both models loaded, the hand detector returned hands in 60 of 60 post-warmup replies and the controller accepted 63 of 65 total replies. Two late replies were discarded. Raw readback bytes on the main thread fell to zero on the VideoFrame path. Throughput on the VideoFrame path varied across runs, around eight to nine submissions per second. The RGBA fallback ran at 11.6 submissions per second in a separate run, with 29,638,656 bytes of JavaScript pixel buffers across 67 submissions. The runs were sequential on a shared machine. The lower allocation path did not demonstrate a speed advantage. This demonstrates the data path and rejection behavior. It cannot predict gesture accuracy or latency on a phone.

For device validation, measure ten intended pickups, ten feints and ten offhand passes per device under bright light and backlighting. Repeat while turning the head and briefly hiding one wrist. Count missed actions separately from unintended actions. A single unintended throw, pass or smash during a dropout warrants investigation. Report sample age, rejected frames and actual contact-to-display latency separately.

## Reading and viewing

- [Gerard Holzmann, The Power of 10, NASA/JPL, 2006](https://spinroot.com/gerard/pdf/Power_of_Ten.pdf) covers control flow, loop bounds, post-initialization allocation and assertions.
- [McDougall and Holzmann, Experience using the Power of Ten coding rules](https://spinroot.com/gerard/pdf/P10exp.pdf) discusses use at JPL.
- [TigerStyle, safety section](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/TIGER_STYLE.md#safety) describes negative-space assertions and testing both sides of a validity boundary.
- [Joran Greef, TigerStyle!](https://www.youtube.com/watch?v=w3WYdYyjek4) and [Gerard Holzmann, Mars Code](https://www.youtube.com/watch?v=16dQLBgOwbE) are the two starting talks. [Denis Radin at JSConf EU](https://www.youtube.com/watch?v=z8hG-3Ak_b4) takes the question into JavaScript.
- [MDN on video frame callbacks](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback) and [VideoFrame ownership](https://developer.mozilla.org/en-US/docs/Web/API/VideoFrame) explain the browser primitives.
