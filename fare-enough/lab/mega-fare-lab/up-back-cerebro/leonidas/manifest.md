# LEONIDAS · sled load-path run (mountain-build.html)

Builder output for the Observer → Builder → Critic squad. The Critic passed it, with legibility as the required repair, which is now done. See `LEDGER.md`.

## Files

| Path | What |
|---|---|
| `../mountain-build.html` | `api.sled` module, created only when the URL has `?sled`. See the insertion points below. |
| `../tests/sled.cjs` | A standalone, deterministic Node Playwright test. Its predictions are written in the header. |
| `runs/sled/A.csv` | Mode A trace, one row per 1/90 s step, 12 s. |
| `runs/sled/B.csv` | Mode B trace with the transfer connected. |
| `runs/sled/B-disconnected.csv` | Mode B trace with `transfer:false`. |
| `runs/sled/summary.json` | Final distance, peak Npan, peak slip, peak drawbar and min front load for each run, plus a 10–12 s window, the ablations and the prediction verdict. |
| `runs/sled/regression.json` | Refuse-truck speed at 1–6 s with no flag. |
| `runs/sled/take-A.webm`, `take-B.webm` | 12 s side takes at 15 fps. They are captured from the game canvas in deterministic sim time and encoded with ffmpeg (VP9). |
| `runs/sled/still-A.png`, `still-B.png` | Frame at t = 11 s from each take. |
| `runs/sled/still-{A,B}-6s.png`, `still-{A,B}-12s.png` | Frames at t = 6 s and t = 12 s. |

CSV columns: `t,u,x,xSled,v,vSled,p,Npan,Nrear,Fpan,Fdraw,Ndrive,Nfront,Fe,Ft,slip,vWheel`. Units are s, m, m/s and N; `u` and `slip` are dimensionless. `x` is the rig distance. `Fpan` is the sliding capacity μ_pan·N_pan.

## Insertion points in mountain-build.html (after the edit)

- **L6861, `simulate`:** when `api.sled?.active` and `m===api.sled.rig`, the module calls `api.sled.drive(m,dt,throttle,brake)`. Otherwise it calls the original `driveUtility(...)`, unchanged.
- **L7040, `draw`:** `api.sled?.lens();` runs before `photo()`. It is the optional side camera and does nothing unless `side` is set.
- **L17902–18047:** the sled module, inserted before `const options=...`.
- **L18051 and L18058:** `'sled'` is added to the two flag lists. With `?sled`, the bucket take and practice do not auto-start.
- **L18071:** if `api.sled` exists, the page sets `yard.sled = api.sled` and runs `start({mode: ?sled value or 'B'})`. `&side=1` or `&side=-1` turns on the side lens.

With no flag, `api.sled` and `yard.sled` are `undefined`, so the three hooks do nothing.

## Legibility cues (visual only, inside `api.sled`, L17944–18033)

None of these cues feed back into `drive()` or the trace. After they were added, the A, B and B-disconnected CSVs and `summary.json` are byte-identical to the earlier run.

- **Pan sink, driven by N_pan only:** the sled body hinges about its rear axle so the pan end drops `0.18·N_pan/N_pan,max` m. This is exaggerated for visibility.
- **Plough pile, driven by ∫F_pan·v_sled dt:** a soil box ahead of the pan. Length is `min(3.2, 0.15 + kJ/420)` m and height is `min(0.55, 0.05 + kJ/2600)` m.
- **Windrow, driven by F_pan:** every 0.4 m of sled travel, a soil segment of height `0.02 + 0.3·F_pan/F_pan,max` m is left in the world on the pan track. The lane keeps the record: a thin line in A, a growing bank in B.
- **Drawbar, driven by F_draw only:** 10 links hang with sag `0.45/(1 + (F_draw/6000)²)` m. Colour and emissive glow shift from dark grey to orange-red with `F_draw/(0.85·forceMax)`. Stretch is not exaggerated.
- **Rig pitch, driven by N_front:** a nose-up term of `−0.3·(1 − N_front/N_front,static)` rad is added to the game's acceleration squat. It is clamped to [−0.09, 0.058] and only changes `m.loadPitch`, which is the pose.

## Constants (`SLED`, frozen; SI)

g 9.81 · rigMass 12000 kg · driveShare 0.62 · wheelbase 4.1 m · hitchHeight 0.9 m · muTraction 0.45 · power 90 kW · forceMax 38 kN · vMin 1 m/s · wheelInertia 600 kg (equivalent mass at the tyre) · rigRolling 0.012 · frameMass 1500 kg · framePanShare 0.5 · boxMass 6000 kg · length 4 m · muPan 0.6 · sledRolling 0.02 · ratio 0.09 m/m · drawbar k 4e5 N/m, c 3e4 N·s/m, rest 1.5 m · lane x −71, z 66, yaw π/2.

`yard.sled.start({mode, transfer, <any numeric SLED key>})` overrides constants for ablation. The values actually used are available as `yard.sled.K` and are stored in `summary.json`.

## Model, step by step (each 1/90 s)

1. Box position: `p = (mode B && transfer) ? min(L, ratio·sledTravel) : 0`.
2. Load split: `N_pan = g(frameMass·framePanShare + boxMass·p/L)` and `N_rear = g(frameMass+boxMass) − N_pan`.
3. Drawbar (tension only): `F_d = max(0, k·gap + c·Δv)` when `gap > 0`.
4. Sled: resistance is `μ_pan·N_pan + c_rr·N_rear`. Friction holds the sled at rest when `F_d` is at or below that resistance; otherwise `a = (F_d − resist)/m`. Sled speed is never allowed below 0.
5. Rig axle loads: `N_drive = 0.62·W + F_d·h/wb` and `N_front = 0.38·W − F_d·h/wb`. The traction cap is `μ_t·N_drive`.
6. Engine force: `F_e = u·min(F_max, P/max(|v_wheel|, v_min))`. While the wheels grip and `F_e ≤ cap`, the tyre force is `F_e` and `v_wheel = v`. Otherwise the tyre force is the cap and `J·dv_wheel/dt = F_e − cap`. Grip returns when `v_wheel ≤ v`. Slip is `(v_wheel − v)/max(v_wheel, 1e-3)`.
7. Rig: `M·dv/dt = F_t − F_d − c_rr·W`. Speed is clamped at 0, so the rig does not roll back (documented rule).

The module has no speed cap and no multiplier. `driveUtility`, `maxV` and the other rigs are not touched.

## Rerun

```
cd fare-enough/lab/mega-fare-lab/up-back-cerebro
NODE_PATH=/opt/node-tools/node_modules node tests/sled.cjs            # full run, about 2 min with takes
NODE_PATH=/opt/node-tools/node_modules node tests/sled.cjs --no-takes # about 17 s
```

To play it by hand, open `mountain-build.html?sled=B&side=1` (or `?sled=A`) and drive with the normal throttle key.

## `?shed` minute (round 2; the sled line numbers above are now 10 lines lower)

The minute is off unless the URL has `?shed`. With no flag, `api.shed` is `undefined` and every hook is an `api.shed?.…` call or a `!api.shed?.active` gate, so it does nothing. Every hook carries `// LEONIDAS ?shed`. Round 1 is kept in `tests/shed.cjs`: its predictions are in the header and its outputs are in `runs/shed/round1/`.

### Insertion points

- **L6574–6575, `resetRig`:** uses `m.homeYaw ?? pi`.
- **L7040, `draw`:** `api.shed?.lens()`. This applies the catch, break and landing framing to the player's camera, or the side lens with `&side=±1`.
- **L9984, `hands.aim`:** tap-to-inspect.
- **L10787, `pressBlock`:** `api.shed.pressed(t,b)`.
- **L13896–13898, `federal`:** `adopt` and `restore`.
- **L17486 and L17639:** hide the "Fit tire" prompt while the minute is on.
- **L17487 and L17640:** "Fit to carrier".
- **L17502, Build tray:** "Flip axle end".
- **L17578:** the header chip shows the step (`STEP n/5`) instead of the pails count.
- **L17612 and L17626:** the dash line (`#feedback`) shows the step prompt and the shed messages. `#note` is hidden by CSS.
- **L17706–17707:** `api.shed?.step(dt)` and `api.shed?.reset()`.
- **L18059–18689:** the module. The `SHED` constants are at L18074.
- **L18692, L18699 and L18713:** the flag lists and the start call.
- **Inside the module:** `api.mountain.restart` (New tide) restarts the minute, and `api.bucket.reset` re-parks the pails.

### Model

- **Catch:** needs overlap > 0 and the straight hub outboard. The bent 13° hub slides off the diagonal.
- **Link:** k = 4000 N/m, c = 250 N·s/m. It breaks the brace when its in-plane pull reaches Fbreak (lane bay 6.5 kN, press bay 8 kN).
- **At the break:** the load drops to zero. The hook reseats unstretched on the rafter end, so the rig's own motion drags the roof. There is no fixed impulse.
- **Hook slip:** after 0.15 s of slack, a roof tilt above 30°, or a pull above 12 kN.
- **Roof:** a 2-D rigid body of 150 kg with μ 0.45, on the surviving eave, the ground and the press plate.
- **Press:** the brick keeps the source's mass ("press keeps mass, changes shape"), and this is logged.

### Layout

| Item | Position or size |
|---|---|
| Road (carrier lane) | x −12.1…16, z 7.6…10.4. It is drawn on the ground: grey, white edges, dashed centre, "CARRIER ROAD", red-white kerb |
| Truck | (−6.6, 17.2) |
| Axle | x −8.1 |
| Wrecker spawn | (−10.4, 13.4), yaw −π/2 |
| Carrier | starts at 15 s, 1 m/s, x 11 → −7.4 |

### Rerun

```
NODE_PATH=/opt/node-tools/node_modules node tests/shed.cjs --no-takes
NODE_PATH=/opt/node-tools/node_modules node tests/shed.cjs --sled-baseline=<dir with pre-change sled CSVs>
```

`--only=touch` and `--only=takes` run just that part. Open `mountain-build.html?shed` to play.
