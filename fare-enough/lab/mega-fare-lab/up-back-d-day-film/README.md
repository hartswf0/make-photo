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
- **The match: Slopfeeders against Animals.** Each side has a Back with 14 pieces of junk and a crusher. First to empty their own Back wins; after five minutes, fewest left wins. As soon as a friend joins by link or QR code, both phones ask for a side, then count down 3, 2, 1. Both show the winner, and either player can press PLAY AGAIN. The flag starts it alone, against the computer. "Just the yard, no match" skips it.
- The big button is what you can do: the tow truck casts its hook, the garbage truck gulps, the digger scoops, the pickup dashes, a claw grabs, hands carry. Press again to throw. Ride another player and you work their arms while they steer.
- The picture opens in the diorama view: a long lens from high at the corner, always the same side of the world, with a miniature blur. It steps round trees and rocks. The left thumb points where to go, trucks included; straight back reverses. The lens at the top right steps to behind, side, above, low, front and its eyes.
- The pond and the sea have a world under them. A yellow submarine waits in each: touch SUB, steer with the left thumb, press the big button to dive. There is gold to find, 5 pieces in the pond and 12 in the sea, a shipwreck, coral, weed, fish that scatter, and a whale.
- Hold the big button and pull to aim: dots show the arc and a ring shows where it lands. Let go. The garbage truck sprays while you hold. The tow truck's winch hooks junk, yanks trucks, and pulls itself to trees, rocks and the bridge.
- Boats go where you point too, and back off the sand when you pull away from it. The bridge legs are solid. So are the railway's posts and low decks; where the line is low you can drive across.
- Big hits slow down and the picture goes wide for a second (no slowing down when others are playing).
- Over the tracks on the east side is the desert: red rock, cactus, tumbleweed and a town. Touch SALOON when you are near, from a truck or on foot, or walk through the doors; the roof lifts off. Chairs, tables, barrels and cactus can be picked up, thrown and knocked down. The train stops there.
- The railroad runs round the whole place: over the old stone viaduct at the north end, down a tall trestle to the pond, and across the sea. Touch Train at the left, or the TRAIN button beside it, to get on as anyone. Push up to go faster, down to slow and back up; the big button whistles. Trucks and junk ride the flat cars, and in the war it delivers your junk to the other side. Left alone, it runs itself and makes five stops.
- The garage mark takes you to the builders stand by the crusher. Push the left thumb, or touch the mark again, to leave.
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
| `bench.js` | The builder's garage: the stand, spare parts, animal parts, colours, undo. |
| `power.js` | The big button: taking, casting, throwing. |
| `war.js` | Junkyard War: the ground, the junk, the sides, the computer's team, the score. |
| `smoke.js` | Smoke, steam, exhaust and dust, all in one draw. |
| `desert.js` | The desert and the saloon town. |
| `cine.js` | Bridge and boat collisions, steering a boat, aiming, the winch, slow moments, the saloon button. |
| `water.js` | The pond, the sea floor, fish, the whale, the submarines. |
| `rail.js` | The railroad: track, bridges, stations, the train, riding, cargo. |
| `net.js` | Playing together: who runs what, and the ways phones reach each other. |
| `weave.js` | Traded limbs and what they can do, riding and driving. |
| `apart.js` | Animals and scenery taken to pieces. |
| `who.js`, `hurt.js`, `rag.js` | Being an animal or a person, collisions, ragdolls. |
| `head.js`, `tail.js` | The picture: shelf, touch, camera, captions. |
| `shore.js` | Joins the sea to the yard. |
| `beast_*.js`, `beasts.py` | The animals. |

## The cast and the thirteen passes (`cast.js`)
From Slopfeeder (`hartswf0/bolas/paeleo/slopfeeder`). Everything is drawn here in code; no footage is used.

- **Yellow, Orange, Purple and Black** are people in the game's sense: be them, lift them, put them on the train. Eyes turn before feet; a planted foot stays planted.
- **The workforce.** Touch a worker and the group doubles. Drag one to carry it. Drive into them and they scatter. They queue on the pier, wait on platforms and ride in the coach. They are local to each phone and are not sent in multiplayer.
- **Vehicles look back**: engine, four machines, boats, submarines. Their eyes are placed by casting a ray at the bodywork.
- **The tower** walks on six legs beyond the bridge. **One passenger**: Yellow in a bucket; bring a boat or the submarine alongside and take it ashore.
- **The eyes at the top right** step through the passes, 00 to 13. The world keeps its place; the light, colour and what is present change. `?pass=8` opens on one. Each pass keeps what the earlier ones added: figures from 04, faces on vehicles from 05, the city from 08, workers from 09, the hand and the bucket from 10, the tower from 12, the pier line in 13. Pass 03 marks where each body's weight is.

## Train, lake and fish
- `rail.js`: engine 2027 (12.6 m), tender, two flat cars, boxcar, tank car, coach, caboose. Rods and crossheads are worked out from the crank. Tightest curve 19 m. Trees are kept 9.5 m from the line.
- `water.js`: the lake (`LAKE`, `LAKEP` in build.py) is about 40 by 56 m and just under 5 m deep, with an island, a jetty, a boathouse and a waterfall. Fish are lofted bodies that bend as they swim and school by keeping together, keeping apart and turning together. Shark, rays, turtle, jellyfish, whale.

## In the water, and breaking (`swim.js`, `break.js`)
- **Be a fish, an alligator, a shark or the Lake Thing.** Touch one, or pick it at the left edge when you are near water. Touch any schooling fish to be that kind. They share the submarine's seat, camera and network messages (`BIO`, `bios`).
- Hold LEAP to go down, let go to fly out. BITE or GRAB takes hold of a worker, knocks people and animals over, and breaks track, bridge piers and submarines. Fish and sharks eat what is smaller and grow. The alligator and the Lake Thing walk on land.
- **Swim** as any person: hold DIVE to go down, let go to come up and out. Four-legged animals paddle.
- **Fish** as any person at the water's edge: FISH, wait, PULL when the float goes under, hold REEL and ease off while it runs. In the lake the alligator sometimes takes it.
- **Splashes** (`SPL`): a torn crown, drops, a column after a big one, foam and drops on the lens. Anything that goes through the surface makes one (`wetWatch`).
- **The railroad breaks** in lengths of four metres (`SEGS`), into the pieces it was built from (`SHARD`). A fast truck, the digger, something heavy thrown, a boat hard against a pier, a bite, or the orange tool will do it. The level crossing is spared.
- The train stops for a gap when nobody is driving. If it cannot, or somebody drives it on, it wrecks and is lifted back on after about 17 seconds. MEND puts track back at once; otherwise a crew does after 17 seconds.
- **The submarines break** after three knocks, one very hard one, or two bites, and rebuild in 15 seconds.
- Fishing is local to each phone. Animals, breaks, wrecks and mends are sent.

## Water animals you build, and a world that comes apart (`aqua.js`, `bio.js`, `works.js`, `town.js`)
This replaces the water animals described above.
- **`aqua.js`** makes each animal from brick panels: a head with a working jaw, a body in three lengths, a stem in two, a tail, fins and a back piece. Any head goes on any body (`PRE` holds the ready-made ones, `PARTS_` the choices). The Lake Thing is an original design.
- **`bio.js`** runs them. A spine of seven points bends, trails and collides with people, trucks, boats, fish, junk and each other, and goes limp when thrown. DOWN and UP change depth. BITE eats what is small enough, holds people and junk, and tears bricks off anything else. Hurt animals lose the bricks nearest the blow and regrow them by eating.
- BUILD swaps parts and colours; bricks from the shelf click onto the plate on the back. Your build is remembered on that device.
- The camera goes under the surface with you (`wetCam`), for animals, swimmers and submarines.
- **`works.js`** knows every brick of the town, stations, train cars, reef, lake shore and garage. `smash` knocks bricks out and what they held up falls; `bit` pulls one out by hand; `mendNear` puts them back. Bricks can be built onto any of it.
- **`town.js`**: five buildings you can enter: saloon, general store, jail, bank and livery stable.
- Two players see the same builds, damage and mending. A brick pulled out by hand shows only as missing on the other phone.

## Up high, and quiet (`high.js`, `quiet.py`)

- `high.js` draws the top of everything that stands still, from above, into two height maps (the top surface, and the floors near the ground), 25 cm a cell. It redraws a tile when something there breaks or is mended.
- Birds land on roofs and signs, fly over what is ahead of them, and walk in through doors when pushed gently. Tap to climb higher; let go to settle on the nearest perch.
- Cat, raccoon, squirrel and rat: tap facing a wall and they climb it. Walk off a roof and they fall.
- In a match an Animal can press FLY to become a bird and GROUND to go back. From more than two metres up, everyone on that side sees where the other side is.
- `quiet.py` patches the sound: bricks, boards and distant fish no longer beep. Knocks are short and low, only heard close by, and never more than a few a second.

## One space: pieces, garage, casting, wide screens (`space.js`, `shop.js`, `power.js`, `wide.js`)

Rule: no menu, panel or card is ever drawn over the world. Anything you can choose is a piece at the left or right edge, or a thing in the world.

- **Hold a finger on anything** (truck, animal, water animal, Slopfeeder with something on) and the view comes closer while its pieces float out round it (`SPACE.open`). Pull one out of the air and put it on anything. Truck parts come off the truck; animal parts are copies, so the animal stays whole. Touch elsewhere and they go back.
- **Two fingers**, or the wheel, go closer and further: one part, the body, the garage, the yard, the whole map. `SPACE.glide` moves the camera between views without a cut. **A finger on open ground** looks round.
- You land on the beach. Building works everywhere: beach, yard or garage, with the same right edge.
- **The right edge** (`SHOP.paint`, `spots`, `listOf`) is one rolling strip. Slide up or down it, or use the wheel over it. Touch the top piece to see every kind (bricks, tools, paint, each animal); touch a kind to open it. Tap a piece to put it on what you are; pull it in to place it yourself.
- Under the strip: the orange tool takes things apart, and the piece with the curved arrow is the last one you added; touch it and it goes back.
- **Paint** (`dye`): pull a pot onto a piece you added. **Mirror** (in tools): what goes on one side goes on the other.
- **The left edge** is who you can be. In the garage, touching one drives it onto the stand while the other rolls off.
- Nothing appears or vanishes: pieces grow out of the edge into your hand (`outOf`), overshoot and settle when they click on (`it.pop`), and shrink back into the edge (`back`). Trucks roll aside (`roll1`), the roof lifts (`roof`), and the camera swings round what it looks at (`SPACE.glide`).
- Ways out of the garage: the OUT sign at the bottom left, the house at the top, the left thumb in any direction, or pinching out past the whole garage.
- Slopfeeders carry parts on their drawn bodies (`TOYS.skin`, `frameT`), and bricks stack on top of them. They face you on the stand.
- Sound: no noise bed. The engine is silent when parked, the air is heard only at speed, and a compressor stops clipping (end of `quiet.py`).
- A part you touch gets three rings (turn, tilt, roll) and a ball (size), in the world. Drag the part to slide it; pull it clear to take it off. This works outside the garage too.
- The arm is its own handle: drag it to swing, tap it to centre, tap what hangs from it to let go.
- Casting: what the hook will take is outlined and named before you let go. Hold REEL to wind in, pull and let go to SLING.
- `wide.js`: full-screen button, and keys. WASD or arrows move, Space is the tool (move the mouse while holding it to aim), G garage, F full screen, C camera, X drop, Shift jump. The wheel zooms; Shift and the wheel turn a part. In the garage Q/E turn, R/T tilt, Z/X roll, +/- size, M mirror, Delete off, wheel turns.
- Another player's truck now hits your characters, and the four Slopfeeders are as wide as they look.

## Voices and sloplings (`voice.js`, `cast.js`)

- `VOX` gives every land animal, water animal and slopling its own voice, made in the browser from a buzz, moving mouth resonances and breath. They speak when hit, scared, jumping, biting, picked up, landing or when you become them, and now and then when you are close. One idle voice at a time, 4 to 10 seconds apart.
- Sloplings are solid (`bump`): trucks, trains, junk, loose bricks, walls, animals, people and each other. A slow truck shoves them, a fast one sends them flying and loses a little speed.
- There are 18, not 63. Touching one makes it hop and talk; it no longer multiplies. Extra ones from a train wreck leave after about 14 seconds, and there are never more than about 26.

## Chip Upback

You are Chip, a brick-toy man: straw hat, round white glasses, a red beard that ends silver, a blue check shirt, legs that swing from a hinge. The figures are in `src/folk.js`; `src/cast.js` draws them. He has seven expressions (happy, grin, shock, grit, sad, smirk, sleep) and `mood` picks one from what is happening to him. While you drive he sits on the roof; at the helm he stands on the boat; on foot he is you. Everyone who joins is a Chip in a shirt of their own colour.

## Paintball

`src/paint.js`. On foot, hold PAINT. He turns to the nearest thing in front of him and fires. Paint stays where it lands, on trucks, sloplings, the tree, the motorhome and the ground, and moves with it. The other players see it too.

## Playing in the same yard

Touch the small square code at the top of the screen. A code slides in at the left edge. Point the other phone's camera at it, or touch it to send the link. Play goes on behind it; it leaves when somebody arrives, or when you flick it off the edge. Up to four.

## Christmas

`src/xmas.js`. Between the beach and the yard: a tree, presents, and Great-Aunt Marvelle's motorhome with its awning, fire drum and flamingos. In December and the first week of January it snows, and the film plays once when you come near. Touch the presents to see it again; touch the screen to stop it. Add `?xmas` to the address for snow in any month. The tree is Wood Chip. Touch him and you are the tree. Knock three times on the motorhome.
