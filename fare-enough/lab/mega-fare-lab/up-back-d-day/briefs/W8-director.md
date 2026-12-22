# Director
GOAL
Turn working physics into a game people replay. The question every wave: what do we put on this boat, and where do we land it?

THE LANDING
Three waves of craft and one rising tide, about five minutes.
  First wave: low water, long wet beach, every obstacle showing. Few boats, light loads. Clear a lane.
  Second wave: half tide, obstacles just under the surface. Players must remember where they were. Heavy machines.
  Third wave: high water, short beach, biggest surf, everyone else and the cook's griddle.
Goal: get a working yard above the tide line. Score only what is there and usable at the end.

THE IDEA TO PROTECT
Loss becomes ground. A sunk craft calms the water behind it. A crushed obstacle fills a hole. A stranded truck is an anchor. Good players will wreck something on purpose. Let the physics make this true; do not add a bonus for it.

BUILD
- Loading: choose people, beasts and cargo on a real deck, by placing them. Bad trim is visible before departure.
- Landing sites that suit different loads. No site is best at all three tides.
- The crew works without orders, badly but sensibly: rescues floaters, passes pails, digs out wheels. The player intervenes where it matters.
- A persistent beach. The next landing starts on what the last one left.
- Two seats: one at the helm, one on the beach. Both can finish alone.
- An end picture: high camera, tide turning, everything where it finished.

TESTS
- Bots with three strategies (light and fast, heavy and few, sink a breakwater first) each win at least one seed. None wins more than half.
- Freeze the tide: play must get worse. If it does not, the tide is decoration.
- Turn off sea.solid: the breakwater strategy must stop working.
- Five people play twice. At least three start a third run unprompted. Write down what they said.
BUDGET 1 ms. OWNS director.js, scenario.json.

