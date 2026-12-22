# Hull
GOAL
A boat with mass, sitting in the water it displaces. A player should feel the load in the turn, the stop and the bow.

BUILD
- Six-degree rigid body. Clip the hull's low-poly collision mesh (60 to 120 triangles) against sea.sample and sum pressure on the wet triangles. Jacques Kerner's two-part "Water interaction model for boats in video games" (Game Developer) describes this and the drag and slamming terms.
- Separate forward, sideways and rotational drag, so the hull tracks and slides.
- Propeller thrust at the stern, below the waterline. It loses bite when it lifts out. Reverse is weak and walks the stern sideways.
- Water inside the hull: a volume that enters over a low side or open ramp, runs to the low end, lowers stability and can be pumped or bailed.
- Push the reaction back through sea.push so the wake is a result, not a decal.
Make three hulls from the same code by changing data only:
  small landing craft: 11.05 x 3.30 m, 8,200 kg empty, draws 0.66 m forward and 0.91 m aft, 9 knots loaded, carries 36 people or 2,700 kg
  wide landing craft: Up Back's existing 11 x 16 m deck, for the 3.58 t rigs, with its mass chosen so it floats at a believable draft
  workboat: a 7 m salvage boat with two outboards and a tow post

TESTS
- Floating draft within 2% of weight / (density x g x waterplane) for a box hull.
- Drop from 1 m: the bounce decays and energy never rises.
- Move 2,000 kg from stern to bow: trim changes in the correct direction and speed falls.
- Raise the load until it capsizes. Predict the height first from metacentric height; be within 15%.
- Set sea.sample to flat water: all rocking must stop. This proves the motion comes from the sea.
BUDGET 2 ms for six hulls on a phone. OWNS hull.js, hulls.json.

