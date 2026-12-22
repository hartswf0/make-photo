# Beach
GOAL
A beach that holds the history of the landing. After five minutes, someone who missed it can read what happened from the marks.

BUILD
- One heightfield with wetness and packing, using SLOPFEEDER's sand rules: damp sand stands, dry sand slumps, soaked sand flows. Fine detail near the action, coarse elsewhere, one ground.sample.
- Ruts, bow scars, footprints, drag marks and craters. Volume is conserved: what leaves a rut goes to its shoulders. Surf erases marks slowly from the sea upward.
- Bearing strength. A loaded wheel sinks in dry or soaked sand and rides well on damp packed sand. The best route up the beach is something players can see and learn.
- Digging and building that matter: a wall holds water back, a trench drains a pool, scrap plates laid on sand carry a truck.
- Obstacles made of Up Back salvage: welded beam crosses, stakes, tyre stacks, sunken wrecks, a half-buried bus. All are movable bodies with mass, and all can go to the Smasher.
- Four zones a player can tell apart at a glance: surf, wet flat, soft bank, hard track.

TESTS
- Rut volume removed and piled matches within 2%.
- The same truck crosses damp sand and stalls in dry sand. Swap the wetness and the results swap.
- A plate laid over soft sand lets it pass.
- Sand must not look like skin or cake icing. Show three viewers a still with no caption and ask what the material is.
BUDGET 3 ms. OWNS beach.js, obstacles.json.

