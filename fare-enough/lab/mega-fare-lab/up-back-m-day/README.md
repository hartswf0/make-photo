# UP BACK: M-DAY (Movie Day)

Base-Day's yard, with the four things it lacked as a place to make films: animals that react to each other, sound that tells the story, shots you can keep and cut, and an hour and a weather you can choose.

Built 27 Dec 2026 from `up-back-base-day`. `python3 src/build.py` writes `index.html`; `python3 src/syn.py` checks it parses. The new parts are five files:

| file | what it does |
|---|---|
| `src/play.js` | Eyes, ears, six scenes, and where the camera stands |
| `src/score.js` | The music and the silences |
| `src/reel.js` | The tape and the cutting room |
| `src/sky.js` | The hour and the weather |
| `src/mday.py` | Fits those four into the finished Base-Day page |

## Animals that react
- `LOOK(q, at, secs)` turns a head, then the body if the head is not enough. An idle animal watches whatever moves nearest; the look is sometimes returned.
- `stir(at, loud)` is a noise. Near animals hear it first. Each has its own nerve: a dog goes to see, a deer runs, an armadillo jumps, a possum faints. One that runs makes a noise of its own, at about half the strength, for two more rounds.
- A scene is a generator. It yields a number of seconds, or `[condition, longest wait]`. Six so far: `can`, `dogcat`, `catrat`, `alarm`, `bluff`, `nut`. Add one to `STORY`: `cast()` returns who is free and near, `go(S)` says what happens.
- `S.mark(kind, a, b)` is a cut. The live camera uses it when you leave the controls alone for nine seconds; the clapperboard uses it to divide a kept scene into shots.
- A scene stops if a truck drives through it or somebody picks up an actor. You can be the cat, or the rat.
- `?land` starts with the landing craft, as Base-Day does.

## Sound
All made in the page; no recordings. A creeping animal's own steps play the plucked notes, so when it stops the music stops. `hush` takes out music, birds and wind together. Each animal has an instrument and a few notes for its close-up. Rendered to a file and measured: the hush is at -109 dB or lower half a second after it starts, against about -17 dB for a chase.

## The tape
Ten times a second (fourteen on a desktop) it notes every object that moved, for the last 56 seconds (75). Replays put objects back where they were just before drawing and return them just after, so the yard, and anybody playing with you, carries on. About 8 MB for a 26-second scene. Smoke, dust and spray are not on the tape. Kept shots last until the page is closed; a saved film is yours.

## Sky
A day takes about 21 minutes. Weather: clear, wind, mist, rain, storm, snow. Thunder is a noise like any other, so it sets the animals off. Hour and weather are the same on every phone; the music, the cameras and the tape are each phone's own.

## Checked, and not
Checked: every scene to its end; eyes, cuts and cameras by looking at frames, upright and sideways; keep, open, change angle, close, with the yard's state identical before and after; a film saved with picture and sound; two phones agreeing about a scene, the hour and the weather (`src/test/au10.py`).
Not checked: frame rate on a real phone; saving a film on an iPhone; how the music sounds to a person.
