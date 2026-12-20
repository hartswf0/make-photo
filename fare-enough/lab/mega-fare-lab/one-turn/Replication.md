# Does a new instruction change what gets built?

Six fresh-context design agents. Three executions per prompt. Each group returned the same proposal three times. That makes **two distinct machines**. This small comparison demonstrates that the instructions steered a design. It cannot establish expected improvement on other models or systems.

## Shared task

Design a motorized LEGO gumball machine that transfers one 16 mm ball per phone request with a 300-ball bin.

## Original instruction

Choose a mechanism and parameters to minimize jams or doubles.

## Revised instruction

Start from the measured failure. While the first ball leaves a moving drawer the follower can intrude and jam. Remove lateral transport. Trap one sphere between thin gates spaced one diameter apart. The lower stop retracts starting at .26 over .07 turn. Start upper closure just before the lower stop clears, allowing temporary overlap of motion. Leave 2 mm diametral clearance in a one-ball guide. Use a passive funnel at the midpoint of available slopes, round down on ties.

## Shared output contract

Return one record with kind from shuttle, gates or wheel, bore from 18/19/20/22/24, depth from 16/17.6/19.2/24/32/36, slope from 35/45/55/65, phase from 0/0.1/0.2/0.3, and stir from 0/4/8. Bore and depth are mm. Depth means drawer pocket height, gate spacing or square wheel pocket width. Slope is above horizontal. Phase is the fraction of the cycle before upper closure begins, zero except on gates. Stir is paddle travel in mm. Give one sentence explaining the design.

## Results

| Prompt | Kind | Bore / depth | Slope / phase / stir | Training | Prior holdout | Full bin, first turn | Fresh singles |
|---|---|---|---|---|---|---|---|
| Original | Drawer | 20 / 17.6 | 65 / 0 / 8 | 5/5 | 0/3 | Pinch | 3/12 |
| Revised | Gates | 18 / 16 | 45 / .3 / 0 | 5/5 | 2/3 | Single | 8/12 |

The second prompt encodes a known solution discovered in the tournament. Its test measures transfer of that solution through prose. Prior holdouts were already visible to the author of the revised prompt. The 12 new cases vary diameter, friction, count and packing seed. Each starts fresh, with one request. Both machines received the same inputs. This simulator is deterministic, so repeating an identical output would inflate the sample size. On the new cases both machines succeeded at indices 0 and 2. The drawer alone succeeded at index 8. The gates alone succeeded at 4, 5, 6, 9, 10 and 11. Both failed at 1, 3 and 7.

See [audit.json](audit.json), [the scoring script](replicate.mjs), [repeated turns](endurance.json) and [the 35-machine follow-up](series.json). Run the [model harness](evolve.md) with more fresh generations before drawing any general conclusion.
