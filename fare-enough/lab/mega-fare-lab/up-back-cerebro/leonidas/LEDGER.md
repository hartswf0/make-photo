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

---

# Second pass: the shed minute (`?shed`)

The user asked for the full minute next. Spec: "You see the last axle on a stripped truck. The carrier is coming. A little red recovery rig has one empty hardpoint. Pull the axle out, pin it crosswise as a hook and catch the diagonal of the shed. Pull the wrong way and the roof lands in the road. Pull from the other bay and the roof may fold into the press. You can still unhook the axle, fit it to the carrier, or feed it to the rollers. Keep the same scratches, mass, bent end and instance ID across every move."

Workers: Observer, Builder (three rounds), Critic, and a stranger who did a blind read and played on touch. Video calls: 0, because YouTube is still blocked here.

| # | Who | Action | Evidence | Result |
|---|---|---|---|---|
| 8 | Observer (read-only) | Mapped the systems the minute could reuse. | The axle had no body of its own. The wrecker's side slots already turn a part crosswise. A tether breaks fixed pieces. `federal` IDs survive mount and release. The press makes a new brick that loses identity. The garage is 11 m from the road and 44 m from the press, and its roof floats or shatters. | Decided on a new shed behind `?shed`. The default garage is left as it is. |
| 9 | Builder, round 1 | Built the shed, truck and axle, the catch, the roof, the carrier, and a press hook that keeps identity. | P1, P4 and P5 passed. In P2, the press bay missed the mouth by 0.25 m. P3 was 9.2% late at 1.5 m/s. | Reported honestly, with no tuning. |
| 10 | Critic | Blind read, own touch route, claim checks, path guard. | Blind read **wrong**: it picked X for the road at 55% confidence; the key was Y. The shed's messages went to the hidden `#note`. The road was not drawn. The catch was a 6 cm knife edge. The roof impulse was fixed, so the press could not be reached by any pull. The path guard passed. | **FAIL**, with 5 repairs required. |
| 11 | Builder, round 2 | The five repairs. The roof is dragged by the seated hook and slips at 0.15 s slack, 30° tilt or 12 kN. A visible bent end decides the catch. | P2 sweep of 108 runs: the press bay pulled toward the press is fed at 2.5–6 m/s and misses at 2 m/s or less. The lane bay reaches the road from 2 m/s up. Three of its own predictions missed: heading spread 1.67 m against a 1.5 m bound, 1 of 27 press-to-lane runs never broke, and lane at 9 m/s was +12.9% against a 12% bound. | Committed as checkpoint e84e650. |
| 12 | Stranger | Blind read on new takes, then its own touch play at 390×844. | Blind read **right** (X = road, key X = road), but mostly from the ticker. From the picture alone it was about 65% sure. Blockers: forward drive dead at half push, blind aiming, GRAB taking a spool, a double break with a wrong ticker, the landing off-screen, the bend invisible. | "A stranger would stall." |
| 13 | Builder, round 3 | Fixed only the stranger's blockers. No physics constant changed. | Cause of the dead drive: the drive pad's centre jumps about 38 px when a load is pinned, so a thumb at half push lands in the deadzone. Under `?shed` the stick is now measured from where the thumb lands, giving 7.5 m/s at 40 px. Also added: one break per minute, a ghost reach line with green/white/red, GRAB preferring the axle, Detach dropping the axle in view, a camera that holds the landing, and BENT END / STRAIGHT labels. | 78 of 81 checks pass. The 3 failures are round 2's prediction misses, with the same numbers and no tuning. Sled CSVs are byte-identical to HEAD, no-flag speeds are unchanged, and there are 0 page errors. |
| 14 | Commander | Checked the round-3 diff and stills. | Every edit on the default path is a no-op without the flag: the stick origin, the tap window and GRAB preference sit behind `api.shed?.`. The landing still shows the rust-red roof across the painted CARRIER road, and the catch still shows both end labels. | Committed. **Round 3 has not been re-played by an independent stranger.** The Builder's own stranger-style run passed, but that run is not independent. |

## Epitaph, second pass

The minute plays behind `?shed`: pull the axle, pin it, see whether it reaches, hook a brace, and drag a roof onto the road or into the press, depending on bay, speed and heading. Then unhook it, fit it to the carrier or press it, and ID 449 keeps its 310 kg, 7 scratches and 13° bend all the way. Two outside readers found what the builder could not see: hidden messages, a dead stick, a knife-edge catch and an unreachable press. The default game is untouched.

## Still open

1. A fresh stranger has not yet re-played round 3 on a real phone.
2. Posts fall as scripted swings, the roof is a 2-D rigid body, and the carrier only collides with shed pieces.
3. The pressed brick keeps the axle's mass by a stated rule ("press keeps mass, changes shape"), not by simulation.
4. The black frame during Pass is not proven fixed.
5. The spec's "one empty hardpoint" is three empty slots in the game.
6. Phone frame rate is untested. All timing so far was measured with headless swiftshader.

## Rerun

```
NODE_PATH=/opt/node-tools/node_modules node tests/shed.cjs
```

To play it, open `mountain-build.html?shed`.
