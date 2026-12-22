# Landing craft
GOAL
Make the 40 seconds of a landing into the best thing in the game. It has five readable moments: line up, ride the wave in, hit the sand, drop the ramp, get off again.

BUILD
- Grounding: hull-to-sand contact with friction and a small plough mark through ground.dig. The bow grounds first because the hull draws less forward. How far up the beach it lands depends on speed, load, tide and which wave it rode.
- Broaching: a craft caught side-on in surf turns, rolls and can fill. The player can save it with throttle and helm.
- Ramp: hinged at the bow, held by two winched chains, with real mass. It falls, slaps the water and rests on whatever is there: sand, water, a wreck or another boat's deck. Dropped too early it scoops water.
- deck.at for the floor and ramp, so people, animals and vehicles ride, slide and walk down it. A departing 3.58 t truck visibly lifts the bow.
- Retraction: unloaded, engine astern, timed with a wave, or towed off by a beast or the workboat. A craft left behind stays in the world as a solid.

TESTS
- Same craft, half and full load, same throttle: the full one grounds measurably farther out.
- Ramp dropped in 0.5 m, 1.2 m and 2 m of water: three different, sensible outcomes with no scripted branch.
- Ten seeded landings with one input trace moved by one second: the results differ because of the waves.
- A truck driven off while the craft rocks: no jitter, no sinking through the deck, no launch into the air.
- A first-time player lands a craft within three tries without instructions.
BUDGET 2 ms. OWNS craft.js, ramp.js.

