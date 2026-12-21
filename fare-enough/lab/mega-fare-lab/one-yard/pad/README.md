# One Yard controller

Download [One-Yard.html](One-Yard.html) and open it in a WebGL browser. Everything runs locally. This branch starts in the wrecker so the hook is in reach. Use Drive to select the pickup, refuse truck or digger.

## Try the loop

* Tap **Hook wreck**. A short press above the centre of the stick moves forward. Pull down to reverse. **Release** leaves the wreck where you dropped it. **Walk** puts you beside your rig.
* With the wreck attached, choose **Forge** and **Tow to bay**. For a guided trip from the initial position, tap **Guide** instead. The native tow and winch bring the wreck into the press. Wait for **Press**, then stop it partway. **Raise** reverses the ram. Existing dents remain. After it has risen, choose **Finish** or press deeper. **Slow** changes ram speed.
* **Animal** opens the donkey view. Feed, ride and dismount. The other 13 wildlife subjects have their existing observation controls. Pick **Animal** again for the field guide.
* On the digger, choose **Bucket** to switch from reach and swing to lift and curl. **Boom** switches back. **Tracks** drives the crawler. **Scoop** starts an assisted stroke.
* **Yard** holds the camera, pause, sound, restore, tuning, places and accessibility controls. Hold assist latches the stick until a second tap. Slow steer scales steering demand to 45%. The world remains visible as menus replace the controls. Clean view hides the deck until the next tap.

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Drive | WASD or arrows | Left stick |
| Main action | Enter or E outside arm mode | A |
| Secondary actions | Z and B, Space for brake or run | X and B |
| Rig selection | 1 pickup, 2 wrecker, 3 refuse, 4 digger | Y |
| Modes | X walk, 5 animal, 6 Forge | D-pad up drive, down walk, left animal, right Forge |
| Yard | M, Esc to close | Start, D-pad to select, A to accept, B to close |

The original scene gestures, frame step and arm key bindings remain. In arm mode Enter works the bucket. Search parameters handled by Cross Country remain in the host input module. This copy adds `?forge` and `?rig=press`. Breakaway-only routes and saves stay with their original builds. No live page, save or registry changed.

## Scope

This is W1 plus the part of W2 needed to control a real press. The shared action table is `yard.api.controls.verbs`. Inspect `yard.api.controls.state()` during a run. The manual stroke drives the host crusher, buckle and tire ejection. The occupancy check samples vehicle centres and animal roots. It can miss overhangs. The original automatic job is still available with `?rig=tow&auto`.

The Forge uses the existing single-ended press. A through lane, force charging, bite selection, a second yard view, hub stalls, part ownership, fabrication and new output classes remain open. There are no new animal species, theft, free placement, CARVE regions or co-op repairs in this branch.

## Rebuild and replay

Run from this directory with Python, Playwright and a WebGL-enabled Chromium. Point CHROME_BIN to the executable. The build checks the SHA-256 of the sibling studio zip and runs its original builder in a temporary directory. The parent project and studio are never edited.

```sh
python build.py
python check.py
python probe.py
python preview.py
python bench.py ../../up-back/index.html /tmp/before.png
python bench.py One-Yard.html /tmp/after.png
```

[check.py](check.py) contains the input trace. [check.txt](check.txt) records the run. The runner uses seed 7 from yardharness.py, freezes the animation loop and steps the host at 1/60 s. It drives Chromium through Playwright pointer, keyboard, touch and touch cancellation. The original live game advances internally at 1/90 s. Automated time cannot measure how quickly someone discovers a control.

## Observations and tests

The source archive produced the same Git blob as the live Cross Country index at the start of the run, 06bdd1bde24ce8ab6253d281d3317efb79e3fd9d. The host sends a nearby hooked wreck directly into a timed crush on unhook. The new release action drops the load, and the Forge action runs a separate guided trip.

| Prediction and failure condition | Variable and controls | Measurement |
| --- | --- | --- |
| Reorientation keeps every main target at least 56 px. Clipping or scrolling fails. | Seven viewports, same wrecker deck and first Yard menu | Minimum 56 CSS px and 16 px type. No clipped buttons or body scroll in the checks. |
| The same input sequence reaches walking in both layouts. A missed hook, release or walk fails. | Portrait 390 × 844 and landscape 844 × 390, same session. Drive 12 ticks, coast 18, hook, wait 40, release, walk. | Both completed. Wrecker moved 0.176 m per sequence. |
| Slow steer reduces steering demand. Equal demand refutes it. | Toggle slow steer with the same left key in walk mode | 1.00 to 0.45 normalized input |
| A cancelled touch must leave the rig unloaded with no throttle. | Cancel over hook and stick separately | Both passed. No hardware tracking test. |
| The ram can hold its position and then rise. Drift during the hold or no increase fails. | Same load. Press 60 ticks, stop 40, raise 26. | 1.339 m stationary, then 1.595 m above the press origin. |
| Other jobs still change the world. An empty scoop or stalled bin fails. | Original jobs, seed 7, new input deck | Bucket 0.397 m³, soil error below 1e-12 m³. Bin returned. |

**Rejected hypothesis.** A successful physics replay alone would establish that the press was playable. Rendering the first Forge view exposed a camera name collision. The corrected build passed the added camera assertion and rendered the approach and press in Chromium.

[probe.py](probe.py) restarts the seed and resets the yard for every condition. These are paired runs with the same seed, never statistical replicates. The prediction was that the tow would reduce forward speed. Equal or higher loaded speed would refute it. After 30 settling steps and 150 forward steps, the wrecker reached 15 m/s alone and 10 m/s with the wreck attached. This is the original host's speed cap under load. It does not establish a new mass or traction model.

The second prediction was that a longer stroke would release more wheels. Equal or fewer loose wheels would refute it. The same seed, tow, 1,100-step delivery window and normal ram rate produced these [paired results](probe.txt).

| Downstroke | Jaw height | Loose wheels |
| --- | ---: | ---: |
| 30 ticks / 0.5 s | 1.635 m | 0 |
| 132 ticks / 2.2 s | 0.630 m | 3 |

The separate interaction replay recovered two wheels. It starts the seed before world generation. The paired probe restarts it immediately before each yard reset, which changes the randomized tire strengths relative to that replay. These results apply only to those loads.

## Frame cost

The same 1280 × 720 viewport, Chromium 133 and SwiftShader ran both builds on a shared cloud machine. [bench.py](bench.py) resets the yard ten times, warms up six frames, then samples 40 animation frame intervals with a fixed simulation step, one UI update and one draw. The last column is the used JavaScript heap at the end of the run. It excludes GPU allocations.

| Build | Canvas pixels | p50 ms | p95 ms | Heap MiB |
| --- | --- | ---: | ---: | ---: |
| [Cross Country](before.json) | 1536 × 756 | 1,885.9 | 6,342.4 | 128.91 |
| [One Yard](after.json) | 1012 × 711 | 1,165.1 | 3,039.1 | 129.13 |

Both runs failed the 16.7 ms desktop target. The controller leaves fewer pixels for the canvas and the shared machine had variable load. These samples cannot isolate the cost of the input code or predict phone performance. No hardware phone was available for the 33 ms test.

## Gates for this controller slice

| Gate | Status | Evidence |
| --- | --- | --- |
| F1 | Pass | Switching modes kept the dropped wreck in the same session. Cancelling restore preserved the pressed state. |
| F2 | Pass | With the identical forward input for 2.5 s, the unloaded wrecker reached 15 m/s. The loaded rig reached 10 m/s. |
| F3 | Pass | Four distinct rigs selected. Donkey moved under input, then dismounted. |
| F4 | Pass | The same wreck can be dropped intact or taken to the press for wheels. |
| F5 | Pass | Reviewed both wrecker orientations and the portrait press view. The deck leaves the hook and jaw visible in those views. |
| F6 | Untested | No material or force listening trial. |
| F7 | Pass | No modal in either replayed hook sequence. |
| F8 | Fail | Desktop software rendering exceeded budget. No physical phone result. |
| F9 | Pass | Fixed-step inputs, probe, checks and frame samples are included. |
| F10 | Untested | No independent team trial. |

**Next decision.** Test the controller on a real phone with a first-time player and an older player before freezing its layout. Compare mis-taps and completion time with the original. The two-minute target, gamepad hardware, long-session memory and small screens with large safe-area insets remain unverified.
