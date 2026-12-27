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
The hour stays where you put it, so shots match and shadows do not creep. Weather: clear, wind, mist, rain, storm, snow. Thunder is a noise like any other, so it sets the animals off. Hour and weather are the same on every phone; the music, the cameras and the tape are each phone's own.

## Checked, and not
Checked: every scene to its end; eyes, cuts and cameras by looking at frames, upright and sideways; keep, open, change angle, close, with the yard's state identical before and after; a film saved with picture and sound; two phones agreeing about a scene, the hour and the weather (`src/test/au10.py`).
Not checked: frame rate on a real phone; saving a film on an iPhone; how the music sounds to a person.

## Shadows that stay put, tails above ground, new coats (27 Dec 2026, evening)
- **Flicker.** While part of the next shadow map was being drawn the lamp stood in the wrong place, so every shadow jumped for a frame. The lamp now goes back (`back_` in `shade.js`). Something that starts or stops moving keeps its shadow until the new map holds it, and a shadow that falls into the picture from outside it is drawn. Share of the picture flickering, camera still: 0.61% before, 0.03% after; the old shadows measured 0.03%.
- **Tails.** `rest_` (wild.js) and `tailUp` (late.py) turn each tail bone up until its far end lies on the floor.
- **Coats.** Deer, armadillo, possum and baboon are resculpted in `skin.js` as one skin over the whole animal, two bones to a point, with the hair the dog and cat wear. The brick build remains for the skeleton and the can.
- **Getting up.** An animal told to go somewhere while sitting or grazing used to slide along in that pose. It gets up first.

## Half brick, half sculpt; studied again from film (27 Dec 2026, night)

- **Build.** Deer, armadillo, possum and baboon now carry studded bricks as the dog, cat and raccoon do: saddle or spine, joint tiles, round-brick tails, the armadillo's nine hoops, the baboon's mantle and beard. Faces, legs, bellies and the possum's long hair stay sculpted. Skin is smooth-shaded, bricks hard-edged. One mesh and one draw each (about 7,000 to 13,000 corners).
- **Seen on film** (Wikimedia Commons, stepped at about five frames a second): "Olive baboon (Papio anubis) follows the camera", "A yawning Baboon", "White-tailed Deer in Rock Creek", "Deer departs from the backyard", "Opossum in Missouri", "Nine-banded Armadillo ... running off video". Nothing from them is in the game.
- **What that changed.** Baboon: each hind foot is followed by the opposite hand, one round in about 1.1 s (it was same-side and 1.7 s); new yawn. Deer: drinks with the tail half out, then looks round with it down; turns its neck right round to groom the flank; tail hangs in view. Armadillo: shell stays level at a run and comes down over the legs. Possum: nose in the leaves with the hump highest.
- **Not seen.** The armadillo's face and feet and the possum's walk are hidden in those clips; they come from general anatomy and earlier stills. Phone frame rate has not been measured.

## Why the cut scenes failed, and what changed (27 Dec 2026, evening)

- **Watched, as frames:** *Caminandes 3: Llamigos* (about 12 to 80 s), *Big Buck Bunny* (about 140 to 165 s), Buster Keaton's *One Week* (two frames of the piano gag). Nothing from them is in the game.
- **What was wrong, seen on our own frames:** the theft, the collapse and the chase happened off screen, behind junk or between cuts. Actors were a tenth of the picture's height over an empty floor. The background jumped round at a cut. Nothing showed what anybody wanted. Scenes stopped instead of ending.
- **`STAGE`, `S.set`:** a scene is now played on a clean place found by rendering candidates, in one held picture. `S.put` sets marks, `clear_` moves everybody else out. The barrier by the big tree is hidden during scenes played there.
- **`DIRECT`:** solves the distance from where the actors are on the screen, instead of using a set distance. Works upright and sideways.
- **Turns:** each story has a picture for the turn itself (the paws on the can, the rat with the nut behind its owner, the jump that shakes the can loose), and most end on a face.
- **A fault in the yard, not only in scenes:** on phones the beach hills and pine foliage were left out of the picture to save work while their stones and trunks were still drawn, hanging in the sky. They now go together (`tail.js`; Base-Day and Boxing Day too).
- **Christmas film:** reframed for a tall screen in every edition.
- **Checked:** all six scenes to the end; frames about every 0.6 s upright, dog-and-cat and the deer sideways on an earlier cut; keep, open and close in the cutting room. Two critics who had not seen the work: the first gave 2 to 5 out of 10, the second 3 to 6, on strips made before the last repairs.
- **Not checked:** how the timing and sound feel to a person; a real phone. Small animals are still small in the wide pictures on a tall screen, the can in the raccoon's mouth is not the same drawing as the can in the baboon's hand, and a purple slopling can still stand far behind a close-up.

## The rules of a mould, and shadows out to eighty metres (27 Dec 2026, night)

- **Measured from LEGO's own moulds** (LDraw library: 92586 shepherd, 48812 wolf, 13786 cat, 36756 rat, 10509 horse, 64452 cow). The shepherd and the wolf are one moulding, about one stud wide, with one stud on the back. The horse and the cow have two, side by side. The cat, the rat and the squirrel have none.
- **What was wrong:** the ground's studs are 0.275 m apart. The animals wore more than twenty other sizes, from 0.013 to 0.151 m, on bricks cut to fit and tilted round the body, over photographic hair.
- **`legal.py`, `skin.js`:** one size of stud (`LDU = .275/20`), level, as many as the back has room for. Flat LEGO colours chosen in the shader (`api.plastic`), no hair, no whiskers, block feet, printed eyes. The donkey keeps his shape and markings and loses fourteen layers of fur.
- **Building on them:** pieces go on at their true size. The deer, armadillo, possum and baboon take pieces now too, on the first stud, and the pieces follow the back. Our own exception: the cat and the raccoon have a stud so that they can be built on.
- **Shadows (`shade.js`):** there was one map, 25 m round you, so things got their shadows as you walked up to them; and it was drawn again whenever anything came to rest anywhere. Now a second map holds everything that stands still out to 80 m, a part drawn each frame, blended in at the edge of the sharp one. The sharp one is only redrawn for things near it. Boxing Day keeps its old shadows.
- **Checked:** pictures of the whole cast beside the real moulds; pieces on a dog, a deer, a donkey and Chip; the scenes `can`, `dogcat`, `catrat`, `bluff` and `nut` to the end; every edition starts with no graphics error. A critic who had not seen the work scored an earlier cut 2 to 6 out of 10; feet, studs, shins, eyes and the turtle were redone after that.
- **Not right yet:** the elephant, mammoth, toad and triceratops are built from real LDraw pieces, shown smaller than the ground's bricks. The birds still take pieces at a tenth of their size. The frog's and the turtle's toes and the birds' legs are thinner than a mould allows. Frame rate on a real phone is not measured.
