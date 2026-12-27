# Up Back · Boxing Day

## Not-list

- Base-Day keeps its own page and room codes.
- The yard stays open. Players can drive, ride and build without opening any gifts.
- The edition adds no menu, timer, score panel or automatic film.
- Players in other editions do not share this round.
- A screenshot or a triangle count cannot establish a stable frame rate.

## Play

1. [Open Boxing Day](https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/boxing-day/).
2. Tap the cab to get out.
3. Tap a nearby present to walk to the present.
4. After each pickup, follow the arrow in the message.
5. To play with friends, use **Play together** inside Boxing Day.

The orchard, the road to the garage, the garage and the camp contain 26 presents in total.
The group shares the count. The last gift ends the hunt. The yard stays open.

## Option Map

| Option | Benefit | Risk | Cost if omitted |
| --- | --- | --- | --- |
| Update Base-Day | Current links open the event. | The event changes existing sessions. | Players need a separate link. |
| Make a smaller map | The renderer draws fewer objects. | Players lose locations and interactions. | The full yard still needs memory. |
| Use a separate edition | Players keep the original map and controls. | Both pages need future fixes. | Players lose the option to choose editions. |

## Decision Record

The release uses the separate edition. The original gift system supplies 26 presents. Each present opens once per round.

The main objection concerns memory. A smaller map could reduce memory use. This release keeps the map and reduces the work for each frame.

The decision applies from 25 December 2026 through the first release. Reopen the decision only for a condition in Kill Criteria.

## Stop-Doing Ledger

| Change | Work removed | Capacity available | Owner | Date |
| --- | --- | --- | --- | --- |
| Start at the orchard | Skip the opening film and automatic camp film. | Players control the truck immediately after load. | Game maintainer | 25 Dec 2026 |
| Use a gift trail | Move existing presents and stop the 40-second resets. | The trail needs no extra boxes. | Game maintainer | 25 Dec 2026 |
| Show the next direction | Replace the pickup caption. | One message uses the existing space. | Game maintainer | 25 Dec 2026 |
| Show the edition title | Replace the loading graphic. | The title needs no separate screen. | Game maintainer | 25 Dec 2026 |
| Draw the mobile view | Remove the blur and edge filters. | The lens uses one color sample per pixel. | Game maintainer | 25 Dec 2026 |
| Rotate the view | Delay canvas changes until the next draw. | One frame handles all pending size changes. | Game maintainer | 25 Dec 2026 |
| Build the scenery | Read vertex data directly. | The builder skips a temporary geometry copy for each part. | Game maintainer | 25 Dec 2026 |
| Cache local shadows | Skip repeated shadow draws while the light and nearby scene stay stable. | More time for moving objects. | Game maintainer | 26 Dec 2026 |
| Load roof and floor heights | Skip 48 initial scans on compatible phones. | The renderer can draw the first playable frames sooner. | Game maintainer | 26 Dec 2026 |
| Simplify distant detail | Draw fewer triangles for distant animals, bonsais and dig sites. | Nearby objects keep their detail. | Game maintainer | 26 Dec 2026 |
| Reduce mobile texture sizes | Remove the unused depth texture and reduce texture resolution. | The renderer needs less memory. | Game maintainer | 26 Dec 2026 |

## Kill Criteria

The game maintainer applies these rules from 25 December 2026.

1. If the page changes Base-Day, stop the release to protect existing sessions.
2. If the phone repeatedly stops responding on the garage route, pause expansion. Test a smaller active area.
3. If two players see different open gifts after a join, pause group play tests. Check the shared state.
4. If a gift reopens or the total exceeds 26, stop the round. Check the gift identifiers.


## Mobile tests, 26 December 2026

Chromium used software WebGL and a 393 × 819 touch viewport. The flight test also used 819 × 393.
The table counts triangles in the main view and the shadow map. It excludes other passes.

| Sample | Previous triangles | New triangles | Previous shadow draws | New shadow draws |
| --- | ---: | ---: | ---: | ---: |
| Orchard at start | 898,426 | 260,197 | 112 | 5 |
| Garage in flight | 333,702 | 228,074 | 115 | 16 |
| Next garage sample | 322,561 | 194,333 | 115 | 0 |

The test covered flight, screen rotation, driving, feeding, riding, destruction and tree changes.
Two local tabs used BroadcastChannel to check gifts, tree changes and a late join. This test skipped graphics draws.
Software rendering still showed slow frames. These tests cannot predict frame times on a physical phone.

## Changes to the map

The mobile renderer loads the initial heights from `surfaceSeed`. Changes during play still use `HI.mark()`.
If a future release moves buildings, regenerate the height data for the new layout.
To use the live survey instead, set `surfaceSeed` to `null`.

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

The deer, armadillos and possums come from Base-Day: `python3 up-back-base-day/src/wild/fit.py boxing-day/index.html` puts them into a finished page. What was studied, and who made the LDraw parts, is in the [Base-Day README](../up-back-base-day/README.md).

## Shadows that stay put, tails above ground, new coats (27 Dec 2026, evening)
- **Flicker.** (Not this edition, which keeps its own shadows.) While part of the next shadow map was being drawn the lamp stood in the wrong place, so every shadow jumped for a frame. The lamp now goes back (`back_` in `shade.js`). Something that starts or stops moving keeps its shadow until the new map holds it, and a shadow that falls into the picture from outside it is drawn. Share of the picture flickering, camera still: 0.61% before, 0.03% after; the old shadows measured 0.03%.
- **Tails.** `rest_` (wild.js) and `tailUp` (late.py) turn each tail bone up until its far end lies on the floor.
- **Coats.** Deer, armadillo, possum and baboon are resculpted in `skin.js` as one skin over the whole animal, two bones to a point, with the hair the dog and cat wear. The brick build remains for the skeleton and the can.
- **Getting up.** An animal told to go somewhere while sitting or grazing used to slide along in that pose. It gets up first.

## Half brick, half sculpt; studied again from film (27 Dec 2026, night)

- **Build.** Deer, armadillo, possum and baboon now carry studded bricks as the dog, cat and raccoon do: saddle or spine, joint tiles, round-brick tails, the armadillo's nine hoops, the baboon's mantle and beard. Faces, legs, bellies and the possum's long hair stay sculpted. Skin is smooth-shaded, bricks hard-edged. One mesh and one draw each (about 7,000 to 13,000 corners).
- **Seen on film** (Wikimedia Commons, stepped at about five frames a second): "Olive baboon (Papio anubis) follows the camera", "A yawning Baboon", "White-tailed Deer in Rock Creek", "Deer departs from the backyard", "Opossum in Missouri", "Nine-banded Armadillo ... running off video". Nothing from them is in the game.
- **What that changed.** Baboon: each hind foot is followed by the opposite hand, one round in about 1.1 s (it was same-side and 1.7 s); new yawn. Deer: drinks with the tail half out, then looks round with it down; turns its neck right round to groom the flank; tail hangs in view. Armadillo: shell stays level at a run and comes down over the legs. Possum: nose in the leaves with the hump highest.
- **Not seen.** The armadillo's face and feet and the possum's walk are hidden in those clips; they come from general anatomy and earlier stills. Phone frame rate has not been measured.
