# Up Back: D-Day (film)

The Breakaway yard and the D-Day sea in one world. It opens on the landing, then hands over the wheel. No menus.

- Left thumb drives. Right thumb moves the arm. Hold still to see names.
- Pull a part off a parked truck. The green outline shows where it lands and where it belongs. Tap a loose part and it flies home. Tap the truck to call parts back one at a time.
- The right edge is a shelf of bricks. Drag along it to see more, pull across to take one. Hold still to stack, then sweep to lay a row.
- The orange tool takes a whole thing apart. Animals give up legs, wheels, wings, heads and tails, and anyone can wear them.
- Pick up an animal or a person and set them on another, or on a truck. They ride, or drive.
- Bricks on an animal or a person click onto their studs, square, one size for that body, stud on stud. Free studs light up while you hold a piece.
- A claw, tow arm or digger arm works on anyone. What it reaches is marked Grab or Hook. Tap right to take it, tap again to let go.
- As an animal or a person, go up to any loose wheel and tap right to get on. Push up to roll, pull back before you tip. The big yellow and red wheel in the yard takes you inside: run and it runs, and it breaks what it hits.
- The garage mark beside the lens takes whatever you are to the builder's garage by the crusher. It holds still, drag goes round it, and the shelf adds claws, tow arms, digger arms and wheels. Colours, Undo, Mirror and Drive out are along the bottom.
- The lens at the top right, or C, steps the camera: behind, low, side, front, above, eyes. Drag turns it, pinch comes closer.
- Hold still and touch Play together for a QR code. Up to four phones share the yard. `?with=ABCDE` (any five letters except I, L and O) is a standing code: the first to open it keeps the yard, the rest join. Phones connect directly, with the PeerJS server making the introduction.
- Add `?yard` to the address to skip the landing.

`index.html` is built. Edit the files in `src/` and run `python3 src/build.py`. The build reads `../up-back-cerebro/breakaway-v2-leonidas.html` and `../up-back-d-day/src/` and changes neither.

| File | What it does |
| --- | --- |
| `solid.js` | Rigid bodies: boxes and wheels, friction, stacking, sleeping. No drawing, so node can test it. |
| `kit.js` | Trucks cut into named parts, the hand, the green outline, bricks, crashes. |
| `mount.js` | Stud grids on the living, and arms that work. |
| `roll.js` | Riding wheels: balance on top, run inside. |
| `bench.js` | The builder's garage: the stand, spare parts, colours, undo, mirror. |
| `net.js` | Playing together: who runs what, and the ways phones reach each other. |
| `weave.js` | Traded limbs and what they can do, riding and driving. |
| `apart.js` | Animals and scenery taken to pieces. |
| `who.js`, `hurt.js`, `rag.js` | Being an animal or a person, collisions, ragdolls. |
| `head.js`, `tail.js` | The picture: shelf, touch, camera, captions. |
| `shore.js` | Joins the sea to the yard. |
| `beast_*.js`, `beasts.py` | The animals. |
