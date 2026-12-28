# UP BACK: P-DAY

The paint and Christmas edition of Up Back: D-Day. One HTML file, made for a phone, works on a desktop.

Play: https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/up-back-p-day/

## What is new since D-Day
- **Presents.** Walk into one or shoot it. A paint weapon comes out. There are eight in all: Sidekick, The Twins, Long Tom, Splatterbuss, Egg Beater, Melon Lobber, The Soaker, Rubber Goose. PAINT fires; the picture beside it changes weapon. After twelve hits, BUCKET drops a pail of paint.
- **Games** (the flag at the top): Storm the beach, Hold the hill, Take the flag, Junkyard war. Two sides of five; people take places before sloplings.
- **Cranes.** The three on the beach can be driven. Walk or drive up and touch CRANE. They lift trucks, sloplings, people, animals, loose parts and pails of paint.
- **Garage.** The train engine, every sea creature and the submarine go up on the stand like anything else, and parts stay on when they leave. Boats do not.
- **Elves.** The sloplings have a workshop beside the tree.
- **Teaser.** A film of its own, played live by the game: https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/up-back-p-day/teaser/ . It is the same page with `?teaser` on the address. It waits for a touch, because phones give no sound before one.

## Controls
- **Move:** the ring at the bottom left. Press an arrow and keep holding. Or touch the ground, and whoever you are goes there.
- **JUMP** is a button. A resting thumb does nothing.
- **Who you are** changes only at the left edge.
- **Together.** Touch *Play together* once. The yard opens, the code shows at the side, and the characters stand in a line in the yard: touch one and you are that one, there and then. The other phone scans the code (or touches *Got a number?* and types the four digits), sees the same line, and chooses too. Nobody waits for the other. A character your friend has is marked as taken. Four players at most. `src/line.js`; tested by `src/test/together.py`. A dropped line reconnects by itself. There is no relay of our own, so some networks may still refuse; the same Wi-Fi is the safest.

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

`../up-back-base-day/src/wild/sculpt.py` makes the models (`wild.json`), `wild.js` moves them, `wildlife.js` is what frightens them, how they sound, and how two phones agree.

## Source
`src/` holds the pieces. `python3 build.py` in that folder writes `index.html` one level up; `syn.py` checks that it parses. All files share one closure, so names must not clash.
| file | what |
|---|---|
| paint.js | weapons, how Chip holds and reloads them, balls, splats, pails from the sky |
| crane.js | the cranes, and trucks falling from them |
| games.js | the three paint games and their sloplings |
| xmas.js | tree, presents, workshop, the Christmas film |
| bench.js, shop.js | the garage |
| teaser.js | the teaser |
| cast.js, folk.js | sloplings, Chip, Marvelle, Wood Chip |
| ease.js | the ring, touch to go, JUMP |
| net.js | playing together (PeerJS; one phone runs the sloplings and keeps the score) |

The guns are invented toys. No real or licensed gun model is used.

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
