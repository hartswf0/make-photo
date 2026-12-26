# Take Over · 60 playable LDraw scenes

[Play](https://hartswf0.github.io/make-photo/take-over/) · [Watch and take over](https://hartswf0.github.io/make-photo/take-over/?film) · [Classic timing games](https://hartswf0.github.io/make-photo/take-over/?classic) · [All 60 editable scenes](./Take-Over-60.zip)

## Pass the phone

[Play together](./?party#01A) · [Solo Rush](./?solo#01A) · [Free play](./?free#01A)

Add a name and press +, or enter a comma-separated list in turn order. Tap a name to remove it. Play also accepts the last name in the field. Leaving the list empty keeps turns anonymous. The crab gives a [short demonstration](./intro.mp4). Tap to skip it, or go straight to [quick play](./?quick).

In a named game the player under the brick hands off to the name beneath the phone. Names, personal bests and repeat offenses stay in memory in this tab. The game asks for an installed, local speech voice to say names. Without one the names still appear and the cast gives recorded directions. The voices for the host, cast and heckles are prerecorded. Reduced motion skips the movie and camera push.

Share one phone with any number of people. Group play is the default. Win to keep the phone and face a faster scene. Three misses in one scene or an empty clock end your turn. The cast calls the handoff and the game waits. Pass the phone. The next person taps anywhere to start the next scene at full time. A swipe or a tap during the first 0.72 seconds of the handoff will not start the clock.

The brick counts points in the current turn. The trophy marks the highest turn score in the group, including points earned on a failed scene. A tie keeps the first record holder on the trophy. Reload to start a new competition. Open the scene title to switch to Solo. Space or Enter accepts a handoff on a keyboard.

## Talking back

Tap **Mic** once in the scene and allow speech access. Red means the open mic is listening. Keep moving the bricks while you talk. Tap it again to switch it off. Everyone sharing the phone should know the mic is on and the game can repeat their words. The mic stops for handoffs, menus, film, replays and hidden tabs. It automatically resumes in active play, including the next player's turn. A reload starts with it off.

Try “This is too easy, even for a lobster.” A character can cut in as soon as the browser recognizes a boast, even while you're dragging the pearl. Shake it to call their bluff. Only finalized words count toward a quote. The cast uses English phrase matching and recorded performances. It gives a general comeback for words it misses.

On a loss, the cast picks one of the last five lines from that turn. A broken promise or an overconfident prediction outranks a passing hello. Quotes use the recognized words, up to 12 words and 80 characters. Clean mode masks common profanity. The game displays the quote at handoff and uses an installed English voice to read it before the recorded roast when available. The active seat gets credit for any nearby speaker. Add names for callbacks on later turns.

The game holds short excerpts and their topics in memory only, along with one remembered line per named player. Reload to forget them. The game saves no audio or quotes to replays or local storage. Browser speech services and keyboard dictation may process audio online. Recognition quality, interim results and automatic restart depend on your browser. If speech is unavailable, use dictation or type in the fallback field. Only that field pauses play.

Choose **Spicy 18+** beside Play for uncensored language and adult jokes. In a game, open the scene title and use the 18+ switch. The setting applies to the group. Switching it off stops the voice and clears its next line. A reload starts clean. The separate adult recording loads only after opt-in.

Hold the pearl and wait for the dare. Shake it left, right, left while holding it. With Head tracking, shake your head sideways. With Hand tracking, sweep an open hand. A timed round gives you 75 points and two seconds the first time you answer. A normal clear still works. Fast moves, lost time and failed catches can interrupt a conversation.

Watch the bystanders. They follow a moving touch, camera aim or mouse pointer, then turn to the person in trouble. A different actor can help you call the bluff. The cast keeps a separate tally of throws and gentle releases or rescues for each named player. More rescues make a catch attempt more likely. Rough play can make a witness dodge a marginal throw. A high-speed throw still sends everyone ducking. These memories end with the session. Anonymous handoffs start fresh. The game uses the existing tracking signals for head and hand gestures.

For the scripted mobile test, serve the repository root on port 8000 and run `python take-over/awareness-check.py` with Playwright and Chromium. It uses touch input for the dare, simulated face positions for a head shake and direct mishap cues to check all 60 ensembles.

## Style and discoveries

Take a risk before the clock runs out. In the first scene, drag a diver to a claw, then pull the diver free by the boots. That earns 125 even if the pearl gets away. You still have to win to keep the phone.

| Move | Points |
| --- | ---: |
| Clear the scene | 100 |
| Lock a move with a tracked nod or pinch | 50 per step |
| Finish in the last second | 100 |
| Throw a person or sling a loose brick hard | 25 each |
| Make someone duck or take a hit | 50 each |
| Steal a pass or provoke a return throw | 75 each |
| Get someone caught in midair | 100 |
| Knock two groups loose in a throw | 75 |
| Reach four in the same throw | 125 more |
| Discover the scene’s accident | 75 |
| Rescue the victim or undo the damage | 50 |

Style awards pay once per kind per scene until a clear or handoff. Film, Free Play and replay earn nothing. A successful two-move scene played by camera earns 200. A three-move one earns 250. Tracking alone earns zero.

After the verdict, the strongest stunt gets one short replay. Tap to skip. Reduced motion skips it automatically. The clip uses the existing pose buffer with expressions, sound cues and physics transforms. No camera frames go into the clip. The 140 minifigure faces and the crab’s eyes animate in the game. Model downloads keep the original LDraw parts and printed variants.

Run `python take-over/stunt-check.py` against the same local server to compare touch with simulated tracking samples and check scoring, the replay clock and the handoff.

Serve the repository root on port 8000 and run `python take-over/party-check.py` with Playwright and Chromium. It checks a win, three misses, a long pause, a stray swipe, a fresh turn, a timeout and all 127 moves over 60 scenes. Run `python take-over/cast-check.py` to test the movie, name order and roast escalation. The latter uses a simulated local voice to check the call order. See the [performance script](./CAST.md).

## Solo Rush

[Start a run](./?solo#01A) · [Untimed free play](./?free) · [Race with written hints](./?solo&captions)

Watch the hand, then drag the circled piece along the dots. Your first touch enables sound and starts the clock. Ten studs count down. Complete the move before the last one disappears. A flick can still send a character flying. Pull a trapped character away from the accident to resume.

Three misses or an expired clock send you straight to the next set. A missed round never counts as a win. The rewind uses the last 0.8 seconds of your actual take. Reduced motion skips that rewind. Win and the cast cuts the next round by 0.36 seconds, from 10.5 down to 5.5 seconds. Three-move sets get an extra 2.3 seconds. Two untouched timeouts stop the race until you touch again. The cast keeps playing.

Misses, clean streaks, and completed rounds change who gets the last word. The judge remembers recent jokes and gets harsher across sets. A clean win cools things off. This memory lives in the open tab. The game saves successful takes as before. Open the scene title and choose Free play to disable the clock.

The 127 gestures use the same projected positions as touch input. The sound bank adds 107 move calls, 28 shared cues, 60 judge recordings and four audience reactions. Scenes 01B through 10B use shared calls with their own on-screen demonstrations. The mixer ducks contact effects during speech. All voices are local recordings served as game assets. No speech service runs during play.

Run the touch race regression with Python, Playwright and Chromium. Serve the repository root on port 8000 and run `python take-over/race-check.py`. It checks idle play, three misses, two timeouts, a full run in alternating A/B order and untimed play. Set GAME_URL or CHROME_PATH to override the test environment.

## Free play

Drag the glowing piece. A pale copy shows where it will fit. Release close to the copy and the cast responds. Leave it short and it springs back. Wheels turn under a circular stroke or a slide. Carts, shutters and other constrained objects follow their tracks. For free play, hold a brick or minifig for a third of a second until it lifts. Drag by the head, a boot or an arm. Flick to throw, stop before releasing to drop, or grab it again in midair. The base stays put.

Double-tap empty sky to put loose pieces back without losing completed moves. Use ↻ to restart a round. Try throwing the middle guest across the interview desk in [26B](./#26B), swinging a diver from the crab in [01A](./#01A), or knocking the ice into the other keeper in [11A](./#11A).

Every stage has at least two linked moves. Seven have three. Try these first.

- [01A · The Pearl Court](./#01A) Feed a pearl to each claw. Watch the crown.
- [03A · The Brass Witness](./#03A) Fit a gear and wind it to wake the dog.
- [21A · The Gate in the Clouds](./#21A) Walk the wire and put the plume on the acrobat’s hat.
- [22A · A Desert Made by Hand](./#22A) Seat the rider and march the camel past the pyramids.
- [17B · Signal Box](./#17B) Move two red lamps onto the train and pull it out.
- [27B · The Glaze Test](./#27B) Drive the mallet down and recover the rim you knocked off.

## Let them play

Put the phone down. The cast starts passing a spare part. Watch for a wind-up, a fake and a second player breaking toward the ball. In the interview they pass a coffee mug. At the dragons they play with a snowball. Touch a flying part, hold and drag to take it. A rally can continue through several exchanges without advancing the puzzle.

Flick a figure gently toward another player. The receiver steps in, raises a hand and tries to hold whichever part comes within reach. A miss gives them first choice on the next rally. Hard throws and repeated scares make the nearest witness dodge and try to throw the spare back. A keeper who gets flattened can get up and finish the throw. Intercept the spare during the wind-up to stop it. Starting a puzzle move or a rescue takes priority.

The 33 solo stages gained one supporting player each. Five empty stages gained two each. The 43 new players use ten-part outfits from the original cast. Each scene also gained one loose LDraw element. The archive lists the new cast and prop in playmates.csv. All 6,742 original instances remain.

Idle passes and recovery use directed movements. Targets, timing and turns depend on who's upright and who was last hit. Returns, thrown figures and the grip used for a catch use Rapier. The pinned shoulder and hip poses also drive the moving colliders. A short collision check limits a sidestep. There is no full path planner. In crowded scenes a pass can still brush through scenery and a figure can get up through debris. The original directed film, tactile puzzles and classic timing mode remain available. Autonomous play runs in the default WebAssembly game.

## The cast and the room

Touch a face and wait for the answer. In the Pearl Court, lift the crown and brush an eye. The eye recoils and the crown changes course. Pull the two pearls into the claws and listen for the king. In The Interview each guest competes for the microphone.

Drag a character or prop onto the wrong partner. Listen for the warning. Rescue them immediately or wait about two seconds to see what else goes wrong. The second time you get less warning. Pull the pulsing part away to rescue the cast, then continue from the last successful move. Every scene has its own pairing. See accidents.csv in the archive for the full list.

- [The Pearl Court](./#01A) Feed either diver into the claw on that side. Pull the diver out by the boots.
- [One Ember Left](./#11A) Drop the ember on the red keeper. Pull him clear to put out the fire.
- [The Interview](./#26B) Bring the outside guests together. Pull the microphone out of the argument.

Pick the same person up twice in one take. Try a boot, an arm or the head. Change direction three times while holding someone. Watch the neighbors when a brick flies past. They can duck, shout a warning, or get hit themselves. Grabs, taps and collisions change each actor’s replies until the scene restarts.

If the crab holds the diver too long, the crown pops off. In the interview the microphone flies out of the argument. After a rescue, essential pieces return so you can finish. Other debris can still be picked up and thrown. The extra moving parts require WebAssembly.

A tap in empty space plays one short sound. Horizontal position selects the recording fragment and height sets pitch. The room falls silent between events. The title menu sound switch also controls voices and effects.

Head, arm and leg turns use the installed pin axes. Split lower bodies follow their torsos. These constraints reduce joint separation. The actors can still overlap each other and parts of a set. A loose flame appears only during a fire in 02A, 11A or 27A. Export a burning pose to include it in the MPD.

## Free play

The default game uses Rapier 3D 0.14.0 from the existing [Make Photo motion lab](../highland-exposure/motion-lab/vendor/rapier.es.js). Serve the repository root so this module is accessible. With WebAssembly unavailable the earlier guided play remains available. Classic mode keeps its timing rules.

The 140 minifigs use a torso and hip body with independent neck, shoulder and hip pins for the installed limbs. Hats move with heads and hands with arms. A damped grip applies impulses at the picked point. The crab can hold one point on the helmet while gravity acts on the rest of the diver. Body rotation, loose brick impacts and joint motion are solved at 120 Hz. A release preserves momentum. Resetting loose parts, knocking them free, and clamping the diver are game rules.

Collision shapes use LDraw part bounds with an inset for stud clearance, plus round proxies for selected parts. Density, friction, break thresholds and gravity are tuned for play. The plinth and large supports stay anchored. Attached pieces follow their animated transforms until detached. Breakage propagation stops at 25 loose groups to limit work on phones. You can still pull more off by hand. Contacts within one figure are disabled. Slopes, tiny details and fast strikes can overlap. This is not a stud fit or clutch strength simulation.

Normal puzzle moves keep their rails, projected contact checks and socket priority. The 60 special mishaps include authored poses. Hand moves and release impulses go into the take alongside the normal controls. The last ten seconds of scrub store actual loose part poses. MPD export includes the displayed loose parts.

## Controls

The title opens the chapter list. A is the imagined world. B is the everyday job. The dots mark your progress. The arrows let you change scenes whenever you like. Swipe vertically in empty space to change scene. Come back to a completed scene to try the next of three rounds.

Press ▷ to watch. Touch the scene to take over. A successful take under about 116 seconds can replay locally. At the end, pull left to scrub the last ten seconds and release to watch your moves again. Tap to advance. The circular arrow resets your attempt.

Sound begins on the first touch or key press. Use the scene title to toggle sound. Heavy impacts give a short vibration on supported devices during manual play. Reduced motion disables vibration and camera kick.

**Head** starts a front camera on HTTPS or localhost. Center for a moment, lean to move the active piece and nod to set it. With **Hand**, point sideways with your index finger and pinch to set. With both active, lean to shift the view and use your hand for the pieces. Camera processing stays on-device. Leaving the page stops the stream. Tap the title to center, select tilt, mute, or save the scene. Touch works without camera access.

**Keys** Hold either horizontal arrow to move the active piece and press Space to set it. Up and down change scenes, F switches film mode, C changes view and R retries. H toggles head tracking, P hand tracking and 0 centers the camera.

Links accept #01A through #30B. Legacy #10 opens the job side of chapter ten. Use ?film#10B to watch first or ?classic#10B for the previous timing game.

## Models and tests

The 60 source stages in stage.gz are the moving models. The game loads the original type 1 rows from each stage, splits the moving parts into named groups and attaches pivots. The same WebGL scene holds the set, characters and playable pieces. Color cues, placement and poses can change during play. The train gains a two-plate footboard, Opening Night adds a sliding footlight and Packing Line gains a two-plate hanger.

machines.js contains the motion rules, camera framing, director inputs and MPD writer. game.js applies rigid transforms to each group and picks individual instances with a ray through the touch point. contact.js mixes seven plastic contacts from studs.wav with 20 original generated Foley cuts in foley.mp3. The material changes with the scene. Moving parts trigger short sounds at travel intervals. Impulse, mass and lateral position control gain, speed and stereo pan. On rewind the contact samples reverse. The current pose and light values are replayed from the simulation. Time advances in fixed 1/120 second increments.

The title menu pauses the action. Choose **↓ MPD** to save the displayed pose, including the transformations inherited from other parts. Lighting effects and changes in ice transparency are renderer effects. The archive contains the 60 first-round models at their source placements, grouped for editing, plus links, the gesture list, parts inventories and test results. Use an LDraw editor with the official parts library.

Serve this folder over HTTP with WebGL and DecompressionStream support. Run `node take-over/check.cjs` from the repository root. Each of the 180 trials runs the director, an independent player receiving the same input and idle and tap-only controls. The checker verifies source instance retention by row ID and part file, finite poses, live motion of original parts, replay agreement, initial duplicate placements and outcomes. Use `node take-over/check.cjs --export` to write the first round of each MPD and verification.csv into take-over-export.

With Playwright installed, run `node take-over/physics-check.cjs` against a server on port 8000. Set GAME_URL for a different address. The test throws every minifig and one prop per scene and checks finite MPDs and sampled joint drift. It compares immediate and delayed rescues across all 60 worlds. It also checks untouched rallies, soft and hard throws, voice mapping and repeated handling.

These are digital play scenes. The game supplies hand movement, timing, buoyancy, gravity, stops and couplings. Motion is scripted or constrained by each scene's rules. The checks do not establish physical connections, clearance throughout every movement, color availability or operation with real bricks.

## Sound

The cast uses original generated performances in troupe.mp3. Each scene has a closing line, with shorter shared reactions between gestures. critters.mp3 contains animal and movement Foley. air.mp3 is an original ambient performance. answer.mp3 adds 44 spoken reactions and 29 Foley cues cut from original generated sessions. Impact speed, piece shape and what the player did select the sounds. All recordings are served directly with the game. Browser sound starts after a user gesture.

## Credits

stage.gz carries the LDraw part sources, authors, original stage models, palette, directions, license texts and Three.js MIT license. parts.gz adds official LDraw data for the mechanisms with the part headers retained. See [LDraw](https://library.ldraw.org/) and the [parts library agreement](https://www.ldraw.org/article/349.html).

Tracking uses local MediaPipe Tasks Vision 0.10.14 assets on demand. See [license](engine/LICENSE.txt). Numbered chunks concatenate in numeric order and decompress with gzip. Model sources are [BlazeFace short range](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite) and [Hand Landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task).

Run `python take-over/talk-check.py` with Playwright and the repository served on port 8000. This sends synthetic final and interim speech results through the Mic control and checks the text sent to a simulated device voice. It checks replies and handoffs in all 60 scenes, and exercises permission errors and the text fallback. Test actual recognition on a mic-equipped phone separately. The original generated voices return as the heckler and witness in talk20.mp3 and heat20.mp3, trimmed and mixed into clean and adult tracks.
