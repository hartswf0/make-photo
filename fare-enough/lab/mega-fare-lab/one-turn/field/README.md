# One Turn · Open architecture trial

[Run the comparison](./) · [Replay Rise](riser/) · [LDraw](riser/Rise.mpd) · [Parts](riser/Rise.csv) · [Original research](../scout/)

## The change in the search

The previous rail search kept one feed topology. Independent teams explored a step feeder, an inclined disc, pre-isolated cells, suction and the wheel drive. The grid wheel translates the smooth disc to parts. Rise translates the sloped stair trial to flat tiles on a tilted frame. These are directed design revisions with test feedback. This comparison has no statistically established best prompt. Different families have different levels of evidence.

**Build the stair test stand first.** It supports poured stock, isolates the release from the bulk load and has an observable path to the cup. The wheel also clears a full load. It has more parts and needs a large flat bearing. The stairs trade that problem for guide friction and moving mass. If they rack, compare against one preloaded row before spending more on the bulk bin.

## Selection rule

Load 300 balls together with no hand-staged queue. Require 300 distinct IDs caught one per command, none outside the release window, no remaining stock, no spill, and no reported moving-contact overlap above 1 mm. Carry elapsed fill-to-empty time and force proxies separately. Check the last ball, a changed lot and a finer time step. Reject the physical design until measured drive margins, load retention, sensors and a stall test pass.

Rise uses Rapier with 3 g spheres. Settle a jittered grid for 0.6 s. The 12° frame tilt acts via the gravity vector. The deck rises 6° in frame coordinates. Five 16 × 128 mm treads alternate on 16.4 mm centers, with 22.4 mm steps and 32 mm travel. The first starts 4 mm lower and travels 36 mm. A fixed 8 mm bridge transfers into a 24 mm clear cross lane at 12° to the frame. The simulation uses smooth contacts. Three in the lane pause the lift. In-flight balls can still enter. The high water mark was nine in trials 4 to 7.

Continuous demand is accepted once one ball is ready and the preceding two-second stroke and catch are complete. The rear finger closes to 17.6 mm before the front one rises. The rear retracts after the front returns. Count a crossing between 0.29 and 1.10 s after acceptance. Require the same ball near the cup floor with total speed below 30 mm/s continuously for 100 ms. Delete the ball as if retrieved. No user delay, sticky shells, springback, servo limits or sensor noise. Times exclude settling. The viewer adds settling and interpolates 20 Hz positions. A fault between samples can appear just after the final stored pose.

| Rise cases | Outcome |
|---|---|
| 0 to 3 | Four 60-ball geometry screens. The flush first tread also cleared this flat variant. The recess mattered on the [sloped tread](step/README.md). |
| 4 to 7 | 18.5, 18.8, 18.2, 18.5 mm. Seeds 1234, 8175, 5789, 1234. Friction 0.22. Three 120 Hz fills and the nominal 240 Hz repeat each delivered 300 singles. First accepted at 1.717 to 1.792 s. Last catch by 600.967 s. |
| 8, 9, 13 | 60 each at diameter/friction pairs 18.8/0.42, 18.2/0.15, 18.5/0.60. Cleared. |
| 10, 12 | Low-fill tests of 12 and one. Lone ball caught at 5.1 s. |
| [11](riser/#11), [19](riser/#19), 20 | Same fill of 60 at 16 mm. A 17.6 mm gap gave two exits 42 ms apart. A 15 mm gap gave 60 singles. At 14.6 mm, excess overlap after one catch. |
| 14 to 18 | 60 balls. Six seconds between commands and 120 ms nominal lift feedback lag, 380 ms in 15. Both nominal cases passed. The 16 mm lot passed at a 15 mm gap and failed at 14.6. The 20 mm lot passed at 17.6. |
| 21, 22 | 300 × 16 mm with a 15 mm gap. At 120 Hz, 1.278 mm simulated penetration stopped the run at 13 catches. At 240 Hz, 300 catches. Exclude this size pending physical testing. |

No mixed-lot claim. The coarse and fine traces are numerical checks. A penetration fault invalidates a result without proving a physical jam.

## Parts and load

The LDraw file places 896 library parts in 14 groups. [Box audit](riser/audit.py) checks library transforms and full sliding sweeps using nominal oriented part bodies. It omits studs, engagement, clutch and tolerances. The viewer omits internal surfaces and hides walls in X-ray. The MPD uses shorter cutaway walls, a small floor setback, a 57.6 mm cup wall in place of 56 mm, and omits three idealized overhead lane restraints. Independent walls, loose hold tiles and moving blocks need support. The nominal 24 mm sliders have zero side allowance in the 24 mm lane. Make clearance and test for side binding before committing to tooling. Verify each color is actually sold.

In cases 4 to 7 the largest vertical normal contact sum on an alternating group was 2.3612 N. At an 18 mm effective lever this term alone corresponds to 42.5 mN·m. The largest recorded individual finger contact was 1.128 N. The contact solver drives the stairs regardless of load. Each additional 100 g of unbalanced moving mass adds about 17.3 mN·m of gravity moment at that arm, before acceleration and losses. A 36 mm sinusoidal stroke at 1 Hz peaks at 0.711 m/s² acceleration. Instant stopping violates that smooth profile.

Weigh each carriage. Measure peak pull through a cycle, empty first and then loaded. Compare a counterbalanced crank with separate lifts. Use opposing bearings and measure guide skew across 128 mm under load. Verify a torque limiter and de-energized retention with the outlet blocked. Instrument home, queue and cup. Latch a fault on timeout or extra passage, never retry blindly. Only enable phone requests after that interlock works. The older hub program has a different cycle. Keep it disconnected. Use test spheres for development.

## Reproduce

Install the root lockfile with npm ci, then serve One-Turn over HTTP. From field/riser, use Python 3 and NumPy for the optional bounds check.

~~~sh
python3 build.py
python3 audit.py
for i in $(seq 0 22); do node run.mjs "$i"; done
node check.mjs
~~~

From field/brick run node build.mjs, then node campaign.mjs, node catch.mjs and node duty.mjs with one numeric argument each (0 through 14, 0 through 4 and 0 through 8 respectively). The wheel uses 24 pockets and a round shaft collision proxy. Duty 5 and 6 are full demand runs at 480 and 360 Hz. Both caught 300 with a 50 ms low-speed criterion. They request before priming, unlike Rise. The wide wall left 18 of 40 behind. See [drive limits](drive/README.md), [disc](drum/README.md), [cells](mag/README.md), [suction](top/README.md) and [stairs](step/README.md). All are simulations.

## Next breeding instruction

Task prompt. Start from an empty outlet. Propose a different way of separating the weight of 300 poured balls from the last ball. Name the load path, motion, actual brick interfaces, feedback, cold-start delay and first falsifying test. Show a regular and cutaway view with permanent IDs from the same solver. Return geometry, commands and every failed trace.

Mutation prompt. On a double, vary the geometry that restrains the follower with the fill held fixed. On a starved last ball, vary pickup height or bed slope. On excessive load, change which part carries the column before changing the motor. Cross the best storage and release only after matching pitch, direction, speed and sensor states. Rerun the coupled assembly. If two solver rates disagree, preserve the failure and mutate this instruction to require a physical measurement of that interface. Keep an untouched fill for validation.
