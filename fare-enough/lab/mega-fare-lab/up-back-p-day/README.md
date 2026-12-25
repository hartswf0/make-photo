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
- **Together:** touch Play together. One phone starts a yard, the other scans the code or joins with its four digit number. The tag at the top left shows the yard number and who is in it; the same number on both phones means the same yard. A dropped line reconnects by itself. There is no relay of our own, so some networks may still refuse; the same Wi-Fi is the safest.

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
