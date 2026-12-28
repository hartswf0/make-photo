# UP BACK: BASE-DAY

The plain edition every other edition starts from. One HTML file, made for a phone, works on a desktop.

Play: https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/up-back-base-day/
Play the six steps again: add `?learn` to the address.

## What it does

**Six steps, no film.** Each step asks for one act and ends when the act is done.

| | the line on screen | ends when |
|---|---|---|
| 1 | Press the top arrow. Keep holding. | the truck is on the sand |
| 2 | Touch the ground at the gold ring. | you reach the ring that you touched |
| 3 | Go to the gold ring. Press the big button. | the truck has picked something up |
| 4 | Pull a brick from the right edge. Let go on your truck. | the brick is on |
| 5 | Touch a face on the left edge. | you are that person or animal |
| 6 | Touch the flag. Pick a game. | the game starts |

Shelves stay off the screen until the step that needs them. The phone remembers that you are done. Skip ends it.

**Three signs for a change.** Each has one meaning, on every phone in the yard.

| what you see | what happened |
|---|---|
| a hat flies from one to another | someone became someone else |
| a hat drops from the sky, or goes back up | a person came, or left |
| two coloured doors shut and open | you are now in a different place |

**Together.** Touch *Play together* once. The yard opens, the code shows at the side, and the characters stand in a line in the yard: touch one and you are that one, there and then. The other phone scans the code (or touches *Got a number?* and types the four digits), sees the same line, and chooses too. Nobody waits for the other. A character your friend has is marked as taken. Four players at most. `src/line.js`; tested by `src/test/together.py`. In the picture a friend has a halo over the head and a ring on the ground, in their colour. Out of the picture the halo sits at the rim with an arrow that points to them and the distance; touch it to go there. Touch the tag at the top left to go to a friend, call a friend, show the code or leave.

## Make a new edition

1. In `src/`: `python3 new_edition.py up-back-moon "MOON-DAY"`. This makes the folder beside this one, with its own address and its own yards.
2. Change the new folder's `src/`. Put what is new in a file of its own, and add that file to the list in `build.py` before `wide.js`.
3. `python3 build.py` writes `index.html`. `python3 syn.py` prints nothing when the page parses.
4. `cd test; python3 alone.py 390x780; python3 alone.py 844x390; npm install peer aedes ws; python3 together.py; python3 roads.py`. Look at every picture in `out/`.
5. Push. Then compare the served file with yours.

A repair that every edition needs goes into Base-Day first.

**If someone edits `index.html` directly**, take it back into the source before the next build, or the build will wipe it out: `python3 adopt.py OLD_SRC OLD_PAGE NEW_PAGE`, where the old source builds exactly the old page.

`edition.json`: `id` is the folder and the address. `name` is the word under the title. `season` turns on the Christmas camp and film. `learn` turns on the six steps.

## Climbing, shadows, floors, and things to find (27 Dec 2026)

**Who climbs.** Walk into a trunk and keep walking. Up on the stick is up, across is round. JUMP lets go, or crosses to the next tree.

| climber | speed up | comes down | next tree |
|---|---|---|---|
| Squirrel | 3.1 m/s, in bounds | head first | 6.5 m |
| Baboon | 2.5 m/s, hand over hand | backs down | 5 m |
| Cat | 2.1 m/s, in bounds | backs down | no |
| Rat | 1.6 m/s | head first | no |
| Raccoon | 1.25 m/s | head first | no |
| Possum | 0.7 m/s, one foot at a time | head first | no |

Everything else stays on the ground. The same animals climb walls. On their own they go up a tree when frightened, and come down when it is quiet. Speeds are chosen for play, not measured.

**Things to find.** Five heaps have bones in them: stand by one and the JUMP button says DIG. The parts fly to a slab by the road. With all five the skeleton stands up, night falls for about a minute, and it can be played. A grey baboon near the den wants a can of beer. Seven cans lie about; walk over one to pick it up, walk to him to hand it over. For each can he leads you to one heap. The baboon, the skeleton and its rider were modelled from toys photographed by Watson. The can's label is our own.

**Watching.** Leave the game alone for sixteen seconds and the camera goes down to the height of whatever animal is doing something. Any touch ends it.

**Shadows** (`shade.js`). What stands still is drawn into one shadow map and kept. What moves is drawn over a copy of it. Shadows use a shortened triangle list of each model. `?oldshade` in the address goes back to the old way for comparison. Boxing Day has its own shadow code and keeps it.

**Floors** (`more.js`, FLOOR). People and wheels now stand on the garage pad, the den, the builders' floor and the desert rock instead of sinking into them.

`src/late.py` puts all of this into the finished page, the same way for every edition.

## The wild animals

White-tailed deer (buck, two does, a fawn), two nine-banded armadillos, two Virginia possums. They run on their own, can be played (touch the face on the left edge), knocked over, ridden, and given other parts.

| animal | LDraw pieces | does |
|---|---|---|
| Deer | 325 | grazes with the chest low, listens, grooms, lies down, stamps, then runs with the tail up. Any deer that sees a raised tail runs too. JUMP: a bound |
| Armadillo | 558 | roots and digs, stands up to sniff, jumps straight up when startled, then runs. JUMP: the same leap |
| Possum | 325 | sniffs, washes, opens its mouth at a threat, then faints and lies still until left alone. JUMP: play dead, JUMP again: get up |

**Studied from.** Eadweard Muybridge, *Animal Locomotion* (1887), plates 681 and 683, Virginia deer. On Wikimedia Commons: "Opossum in Missouri (31273107963).webm", "Nine-banded Armadillo" (Armadillo running off, video), "Deer gambolling mid February 2021.webm", a still by gailhampshire (armadillo) and FWNCR_Opossum.jpg. The footage was only looked at; none of it is in the game. The timing of the feet is set by eye and by Muybridge's frames, not measured by a tracker.

**Built from.** The LDraw.org Parts Library (CC BY 4.0 and 2.0), geometry simplified and recoloured. Part authors: Chris Dee [cwdee], James Jessiman, Magnus Forsberg [MagFors], Orion Pobursky [OrionP], Owen Burgoyne [C3POwen], Santeri Piippo [arezey], [PTadmin].

`src/wild/sculpt.py` makes the models (`wild.json`), `wild.js` moves them, `wildlife.js` is what frightens them, how they sound, and how two phones agree.

## Rules

- **No menu on top of the world.** Things to choose slide in from a side, as pieces, and go back.
- **A line on screen names an act**: a verb, then a thing you can see. "Touch the flag", not "Explore game modes".
- **One line at a time**, and it goes when the act is done, not when a timer ends. A line from a friend goes first.
- **Hold to move, touch to do.** Nothing needs a swipe. A resting thumb does nothing.
- **A new kind of change uses one of the three signs**, or it needs a very good reason for a fourth.
- **What only teaches or decorates may not stop the game.** Run it through `safe_` in `tail.js`.

## Source

All files share one closure, so names must not clash. The order is in `build.py`. It also reads `../../up-back-d-day/src/` (the sea) and `../../up-back-cerebro/` (the yard), so keep those folders.

| file | what |
|---|---|
| learn.js | the six steps |
| signs.js | hats, doors, sleep |
| ease.js | the ring, touch the ground to go, JUMP |
| net.js | yards, the code, the tag, calling, the halos |
| relay.js | the second road, for networks that forbid a direct line |
| ride.js | riding in together |
| edge.js | the fence, and the trees on the bluffs |
| yard_edits.json, bonsai.txt | the Bonsai animals, taken back from edits to the page |
| games.js | the games, and the ready check |
| who.js | the faces on the left edge |
| bench.js, shop.js | the garage |
| paint.js, crane.js, rail.js, swim.js | weapons, cranes, train, sea creatures |

## Known limits

- `check/` is a page that tells whether a phone's network reaches the message services.
- The two-phone test runs on one computer. It has not been run on two real phones on different networks.
- The second road runs through three public message services (mqtt.eclipseprojects.io, broker.emqx.io, broker.hivemq.com). They are free, promise nothing, and anyone could read what passes: where the trucks are. Nothing personal is sent. Our own relay would be better.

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

## The rules of a mould, and shadows out to eighty metres (27 Dec 2026, night)

- **Measured from LEGO's own moulds** (LDraw library: 92586 shepherd, 48812 wolf, 13786 cat, 36756 rat, 10509 horse, 64452 cow). The shepherd and the wolf are one moulding, about one stud wide, with one stud on the back. The horse and the cow have two, side by side. The cat, the rat and the squirrel have none.
- **What was wrong:** the ground's studs are 0.275 m apart. The animals wore more than twenty other sizes, from 0.013 to 0.151 m, on bricks cut to fit and tilted round the body, over photographic hair.
- **`legal.py`, `skin.js`:** one size of stud (`LDU = .275/20`), level, as many as the back has room for. Flat LEGO colours chosen in the shader (`api.plastic`), no hair, no whiskers, block feet, printed eyes. The donkey keeps his shape and markings and loses fourteen layers of fur.
- **Building on them:** pieces go on at their true size. The deer, armadillo, possum and baboon take pieces now too, on the first stud, and the pieces follow the back. Our own exception: the cat and the raccoon have a stud so that they can be built on.
- **Shadows (`shade.js`):** there was one map, 25 m round you, so things got their shadows as you walked up to them; and it was drawn again whenever anything came to rest anywhere. Now a second map holds everything that stands still out to 80 m, a part drawn each frame, blended in at the edge of the sharp one. The sharp one is only redrawn for things near it. Boxing Day keeps its old shadows.
- **Checked:** pictures of the whole cast beside the real moulds; pieces on a dog, a deer, a donkey and Chip; the scenes `can`, `dogcat`, `catrat`, `bluff` and `nut` to the end; every edition starts with no graphics error. A critic who had not seen the work scored an earlier cut 2 to 6 out of 10; feet, studs, shins, eyes and the turtle were redone after that.
- **Not right yet:** the elephant, mammoth, toad and triceratops are built from real LDraw pieces, shown smaller than the ground's bricks. The birds still take pieces at a tenth of their size. The frog's and the turtle's toes and the birds' legs are thinner than a mould allows. Frame rate on a real phone is not measured.
