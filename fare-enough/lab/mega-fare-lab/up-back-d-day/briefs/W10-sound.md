# Sound
GOAL
With eyes closed, a player knows how big the wave is, how loaded the boat is and when the bow has touched.

BUILD
- Everything comes from events.emit and sea.sample. Nothing plays on a timer.
- Surf in three layers driven by real breaking, run-up and drain, placed left to right along the beach.
- Diesel under load: pitch follows revs, roughness follows load, a flutter when the propeller lifts out.
- Impacts from material pair and impulse: hull on sand, ramp on water, chain on steel, brick on brick, pail on deck.
- Inside the hull the sea is muffled and loud with resonance. When the ramp drops, the beach arrives all at once. This is the main moment; protect the quiet before it.
- Crew: breath, effort, short calls. Animals: hungry, friendly, leaving.
- Music only at loading and at the end picture, unless Watson supplies a track.
- Reuse the SLOPFEEDER ledger of Freesound recordings. Check each licence again and keep the credits.

TESTS
- Eyes closed, six clips: listeners identify at least five of surf size, load, grounding, ramp, truck off, engine lifting out.
- Mute the sea's data: the surf sound must stop.
- No sound before a tap. No clipping with 40 events in one second.
BUDGET 1 ms. OWNS sound.js, sound-credits.json.

