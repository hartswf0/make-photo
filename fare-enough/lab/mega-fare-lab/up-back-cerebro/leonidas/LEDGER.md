# LEONIDAS run on Mountain Build: ledger

Prompt: `leonidas/LEONIDAS.md` in `hartswf0/in-other-worlds`, branch `claude/peaceful-edison-xam8no`.
Target: `mountain-build.html?animal=Raccoon&studs&parts`.
Budget: LINE = 3 workers, CALLS = 8.
Spent: 3 workers and 1 call. 0 video windows were actually watched.

## The pass

Pointing question: when a sled with a sliding pan is pulled, does moving the load forward onto the pan change what the rig can do? Can a player see why?

| # | Who | Action | Evidence | Result |
|---|---|---|---|---|
| 0 | Commander | Measured the baseline on a phone (390×844, touch) and on desktop (1400×900). | Phone: ready in 5.5 s, 0 page errors, advance+draw p50 7.2 ms / p95 13.3 ms. Desktop: ready in 16 s, p50 6.2 ms / p95 18.5 ms. This was headless swiftshader, so it does not represent a phone. Headless, the parts tray shows "Library unavailable". | The baseline is recorded. |
| 1 | Observer (read-only) | Read the drive code. | `driveUtility` sets `demand = throttle·maxV`. Mass only scales acceleration. There is no per-wheel normal load, no μN and no slip, so moving the load fore/aft cannot matter. No-flag speeds: 5.54, 9.58, then a plateau of 16.2 m/s. | **Breakthrough.** The game has a hidden speed rule. A rival reading is that the arcade feel is deliberate. |
| 2 | Council | Decided between rewriting the default and adding an opt-in. | One for the opt-in. The dissent is recorded: "the arcade rule may be the design". | The default is kept. The new model exists only behind the `?sled` flag. |
| 3 | Builder | Built a sled load-path model behind the flag and wrote its predictions first. | Over 12 s: A goes 53.12 m and B goes 37.63 m. Peak N_pan is 7.4 kN in A and 57.0 kN in B. Peak drawbar is 16.8 kN in A and 32.1 kN in B. B with the transfer disconnected is bit-identical to A. | 3 of 4 predictions held. **"B slips more at the end" failed:** slip is 0 in both runs from 10 to 12 s. The constants were pre-tuned in a Python prototype, which the Builder disclosed. |
| 4 | Critic and path guard | Ran a blind A/B read, ablations and a hook audit. | The blind read was X = B, and the key says X = B. Divergence starts at 0.478 s. With μ_pan = c_rr the gap is 0. With μ_pan = 0 the sign reverses. Every ±25% perturbation kept a positive gap of 12.4–18.1 m. The no-flag path matches HEAD. | **PASS.** The required repair was legibility: the pan, the drawbar and the tyres looked the same in both takes. Minor finding: `Nfront` is unclamped in physics. |
| 5 | Call 1 of 8, card 065 *Moving ballast* | Trigger: the physics is right but a viewer can't read it. Prediction: the pan visibly digs in and pushes dirt. | YouTube returned 403 in this environment, so I fell back to the preview stills hq1–3. They show an engine and a presenter, not the pan. | **Inconclusive.** I am not claiming this window was watched. The watching move "preview stills only" changed no decision, so I dropped it. I stopped further calls because the evidence channel is blocked. |
| 6 | Builder | Repaired legibility only. | Added a pan sink (N_pan), a plough pile (∫F_pan·v dt), a windrow left in the world (F_pan), drawbar sag and glow (F_draw), and rig pitch (N_front). Every addition is marked VISUAL ONLY. | `A.csv`, `B.csv`, `B-disconnected.csv` and `summary.json` are byte-identical to the copies taken before the repair. The commander checked them again with `cmp`. |
| 7 | Commander | Looked at the stills at 12 s. | B shows a tall windrow, the box over the pan and a glowing bar. A shows a thin line and a dark bar. | It reads better. **This was not verified blind:** no fresh critic re-read it. The truck's lift arm hides part of the drawbar sag from the side, so colour carries that cue. |

## Epitaph

The game had a hidden rule: speed came from throttle and nothing else. Behind `?sled`, load now goes through the pan, and moving the box forward costs 15.5 m over 12 s, for a reason that ablation can confirm. The default game is untouched. The run spent 1 call out of 8, and that call could not open its video.

## Smallest reproducible failure, for next time

1. The slip prediction was wrong. The power limit, not traction, binds at the end of the run. Next, try a steeper grade or a lower μ_t, and predict before running.
2. Video windows cannot be opened from this container because YouTube returns 403. Run calls from a machine that can play the window, or hand them to a person.
3. The full Mountain Build minute is not built: hooking the sled axle to the shed and playing through it in the real scene.
4. The legibility cues have not had a blind read.

## Rerun

```
NODE_PATH=/opt/node-tools/node_modules node tests/sled.cjs --no-takes
```

To play it by hand, open `mountain-build.html?sled=B&side=1`, then `?sled=A&side=1`.
