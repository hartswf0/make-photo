# The first empty turn

[Watch 300 balls](../index.html?flow&xray) · [Fitness](index.html) · [Original cold-start audit](patterns.md) · [Motor audit](drive.md)

**Release status is HOLD.** S1 and #115 each pass 0 of 6 metered packs. In the nominal example both release 1, 1, 0. A visually successful first turn with three balls already at the meter conceals this failure. The new tests start entirely above the hopper slopes.

## Reproduce

From the extracted One-Turn directory with Node 24, npm and Python 3, run the following. No key is needed. Results replace the generated files in flow. Use a spare copy when comparing experiments.

```sh
npm ci
sh flow/reproduce.sh
python3 -m http.server 8000
```

Open http://localhost:8000/flow/ for the scorecard. To check saved results without regenerating everything, run `cd flow && node verify.mjs`. A passing test suite means the scoring logic worked. It is possible and expected for that logic to reject every machine.

## What evolved

Each digit of the seven-digit profile inserts 0 to 6 plates of vertical wall immediately below a ring, from throat outward. A plate is 3.2 mm. The total extra height is capped at 15 plates. The stepped contact surfaces in grains.mjs and the actual LDraw brick placements in funnel.py share this code. S1 is 0000000. The selected 0610204 adds 41.6 mm. E.mpd and E.csv contain the assembly and inventory. This produces a practical height change as well as a change to flow.

This is a hybrid inspired by [Promptbreeder](https://arxiv.org/abs/2309.16797). Ten founders include three independent design prompts in prompts.json. A language model read the initial outcomes and wrote six children. I revised the affected prompts and parent choices after reducing the 19 mm starting jitter to prevent wall contact. The final children.json freezes those decisions. The corrected run used fresh validation and metered seeds. Replaying the search reuses the recorded model outputs.

The remaining 108 unique children use a restricted grammar. Only the rise token and the mutation verb execute. Two random contenders from the best 18 compete, then another tournament supplies a crossover donor. The operator is inherited or changed with probability 0.38. Duplicate genes and out-of-range heights are rejected. history.json includes the task, mutation, parent links, tournaments and all ten results per design. This search cannot demonstrate that the free prose improved an arbitrary model.

The free-flow rank prioritizes worst-case count, fewer zero starts, more packs giving at least three balls, greater total exits and lower height, in order. Training used ten packs at 240 Hz. The training winner was frozen before 30 new packs at 360 Hz. It gained first entries but lost aggregate exits on validation. It is a failed candidate. No new winner was selected on those results. The grain model uses spherical rigid bodies, friction, restitution and gravity with simplified collision surfaces, omitting sugar dust, wear, humidity, compliance, seams and detailed studs. No fluid pressure model is used.

## Frozen gate

[plan.json](plan.json) defines three requests for each of six same-world scenarios. Each starts with one second of settling. The crank accelerates for 0.25 seconds to 180 degrees/s, runs steadily, decelerates and dwells for 0.75 seconds. A valid exit is one unique centre crossing 30 mm below the deck within the 24 mm output. The ball leaves the simulation there. A reload requires exactly one centre below 20 mm in the pocket at home. No initial leaks, escapes, misses or extras. A meter overlap greater than 1 mm stops scoring. This numerical warning cannot identify a specific arch or a physical stall. Metered and free-flow replays remove test balls at their counting planes. Static .mpd files only show the mechanism.

fitness.mjs requires three or more free exits on each holdout, all six metered scenarios passing every turn and the restraint audit passing. Torque demand must stay at or below 25 mN·m. This is a provisional rejection rule, half the configured feedback cap. It is not a continuous motor rating. The desktop and phone charts vary the drive assumptions on one recorded trace at a time. They leave the frozen ranking intact. The model prescribes the stroke regardless of torque. It cannot show whether a real motor completes it.

The structural audit clips the official DAT surfaces of the S1 housing to each rail. #115 retains the identical drive, frame below the hopper and mount. Retention, bearing support, bracing and acceptable bending and pin loads must be established physically before any powered trial. Never use a simulation pass as firmware authorization.

## Why the outlet study matters

[Width screen](width.json) uses 16 packs of 48. [Bulk check](bulk.json) uses eight 300-ball packs with 18–19 mm balls and friction 0.22 or 0.40. Each removes inner slope rings and extends the new vertical outlet to the original lower edge. This changes both width and neck length. The outlet is completely open with no drawer. A centre below 15 mm counts. Timeout is 0.65 seconds without another exit, capped at 1.5 seconds for small packs and 5 seconds for bulk. The 56 mm outlet cleared all 16 small packs but only six bulk packs. The viewer uses bulk pack 6 for all three diameters because 56 mm fails on it. The displayed 24, 56 and 72 mm results are 2, 74 and 300 exits respectively.

[Transfer challenge](transfer.json) is an additional physics-only experiment. Directly seat the wide column over an extended sliding floor, offset 24 mm so the outlet edge meets the pocket at home. Keep the same nominal mass assumption to isolate particle loading. Five runs breach the overlap limit and the remaining run breaches the torque limit. Treat loads after solver breakdown as unusable. The logical next experiment is a separate pressure-relieved buffer and a low-head singulator. Verify buffer overflow and recovery, as well as the existing release gate, before promotion.
