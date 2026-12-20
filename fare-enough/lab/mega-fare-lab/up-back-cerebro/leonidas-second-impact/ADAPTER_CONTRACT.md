# LEONIDAS 300 / SECOND IMPACT — BASELINE & ISOLATED FIXTURE ADAPTER CONTRACT

## 1. Executive Context & Purpose

Per `Leonidas-Second-Impact.md` (lines 6, 17–28, 39–95), workers must inspect and launch both live Up Back baselines before changing code, preserve existing routes, rig handling, physical scale, save formats, and touch/Hand Butter/Head Butter controls, and—when operating without a writable working-world checkout inside `/home/antigravity/Leonidas-Swarm`—**produce isolated, reversible browser fixtures paired with a documented adapter and explicit integration gap**.

- **Swarm Workspace (`/home/antigravity/Leonidas-Swarm`)**: Orchestration & specification archive (`Leonidas-Swarm.zip`, SHA-256 `c3065daa0b7174f735613b61428857c44f3eaefef6fcfb642a32e47b099c074d`). Contains `dispatch.py`, `queue.jsonl` (300 orders; 30 Pilot orders across 10 trials), `orders/I..X/`, `pilot.yaml` (*"The last axle"* LEGOS graph), `Leonidas-Second-Impact.md`, `Leonidas-Field-Reel.html`, `Leonidas-YouTube.csv`, and `excluded.json`. It contains **no working-world game checkout**.
- **Upstream Working-World Reference (`hartswf0/make-photo`)**: Public GitHub repository accessible via `gh` and shallowly cloned read-only to `/home/antigravity/make-photo` at `main` HEAD **`e6cca93db2eeccca758bb968e30eed98897f7b4b`** (`2026-12-19T16:21:33Z`, *"Keep the Parts label readable on narrow phones"*). Both live GitHub Pages URLs match this commit byte-for-byte:
  - **Breakaway v2 (`?practice`)**: `fare-enough/lab/mega-fare-lab/up-back-cerebro/breakaway-v2.html` — `4,829,208` bytes (`16,655` lines), SHA-256 `e59e2f8191dae3e19f715c2133944dff999dad0ecd6e1e85dd688c09bd0ed8a7`, ETag `"6b26af96-49b018"`.
  - **Mountain Build (`?animal=Raccoon&studs&parts`)**: `fare-enough/lab/mega-fare-lab/up-back-cerebro/mountain-build.html` — `3,418,433` bytes (`17,927` lines), SHA-256 `a85a6aebc7b88bbca40c28ed95f46d4f09ee4ee2642a95f71b6d962fcad3aaf8`, ETag `"6b26af95-342941"`.

This document defines:
1. The **preserved baseline invariants** (routes, `window.yard` / `yard.api` runtime surface, rig handling, physical & LDraw scales, save/wire schemas, touch/Butter/Cerebro controls, camera rules, and phone/frame budgets).
2. The **`window.leonidasAdapter` (+ `window.yard` compatibility shim) contract** that every isolated Pilot browser fixture under `runs/<trial>/L-<id>/` must implement for deterministic A/B execution, blind Critic (`S3*`) verification, and Stage `S3` world integration.
3. The **12-point Integration Gap** between the `e6cca93` baselines and the Second Impact specification.

---

## 2. Preserved Baseline Architecture (`e6cca93db2eeccca758bb968e30eed98897f7b4b`)

### 2.1 Baseline Variant Split (`breakaway-v2.html` vs. `mountain-build.html`)

Both baselines are self-contained single-file HTML applications bundling Three.js and running the Up Back East Tennessee salvage yard (`window.yard`), sharing ~90% of their core engine while diverging in two capability branches:

| Subsystem | `breakaway-v2.html` (4.83 MB) | `mountain-build.html` (3.42 MB) | Integration Target |
|---|---|---|---|
| Bundled scanned props (`api.scans`) | Present (`?scans` lot) | Omitted (smaller payload) | Keep optional / lazy |
| Spatial route automaton (`api.cerebro`) | Present (`?cerebro`, 2-branch spline teaching around press) | Omitted | Retain route teaching + add Second Impact Cerebro flight-recorder ledger |
| Bucket Bet scenario (`api.bucket`) | Omitted | Present (3 pails, 3 dock spans, landing craft, default intro when query empty) | Preserve route compatibility |
| Studs & LDraw library (`api.studs`, `api.tray`) | Procedural `socketBrick` + `wings` + `spring` only | Full **LDraw 2026-11** (`ldraw26/library.bin` + `00.bin..45.bin`, searchable `#partsBox` via `?studs&parts`) | Adopt `mountain-build` LDraw 2026-11 part pipeline + add pin/clearance/scar physics |
| Vision worker (`api.fingers`) | Main-thread `getImageData` RGBA transfer (384 px) | Zero-readback `VideoFrame` -> `OffscreenCanvas` transfer + `epoch` invalidation (`motion-reliability.md`) | Adopt `mountain-build` `VideoFrame` + epoch/180 ms age gate |

### 2.2 Preserved URL Routes & Query Parameters

Integrated builds and world adapters **must not break** existing URL entry points parsed via `new URLSearchParams(location.search)`:

- **Rig selection**: `?rig=tow|trash|dig|runner` (maps to `machines[0..3]`; defaults to `1` = `trash` hauler).
- **Practice & salvage lots**: `?practice` (`api.practice(false)` — selects rig `1`, populates `parts.bench()`, pre-grabs a door), `?fine` (`api.practice(true)` — opens stud snap mode), `?garage` (`parts.garageRun`), `?bench` (`parts.bench`), `?scrap` (`parts.scrapyard`), `?scans` (`parts.scanLot` in `breakaway-v2`), `?press` (`pick(4)` manual Smasher operator), `?fire` or `?bay=fire` (`api.fire.enter()`).
- **Assembly & LDraw parts**: `?studs` (`draw(0.01); hands.snap(true)`), `?parts` (`mountain-build`: opens `#partsBox` LDraw catalog tray when `studs.active`).
- **Fauna & traversal**: `?animal=<Name>` (`gotoSpot` for `Raccoon`, `Donkey`, `Dog`, `Cat`, `Rat`, `Frog`, `Turtle`, `Squirrel`, etc.), `?park[=<Name>]` (`api.critter.enter`), `?ride` (mounts `Donkey`), `?walk` (first-person foot mode at `sites[0]`).
- **Automation & cinema**: `?cerebro` (`breakaway-v2`: `parts.byPress(); cerebro.enter()`), `?make` (`studio.start()` — 288-frame @ 12 fps A/B camera-dolly editor & `./workshop.dat` LDraw rig builder).
- **2-Seat Co-op**: `?coop[=drive|smash]`, `?room=<28-char-base32>&seat=drive|smash`, `?join=<code>` (encrypted `BroadcastChannel` / WebRTC / WebSocket MQTT relay; scrubbed via `history.replaceState` after join).
- **Pilot / Fixture extension routes (additive only)**: `?trial=<001..100>`, `?variant=control|A|B`, `?seed=<uint32>`, `?replay=<uri|inline>`, `?headless=1`.

### 2.3 Rig Handling, `api.mutant`, and `api.federal` Ownership

1. **Five Selectable Rigs (`yard.rigs` / `federal.rigs[0..4]`)**:
   - `0` (`tow` / `garage`, *"Wrecker"*): `w = 2.3 m, l = 5.8 m`, home `[0, 15.65]`, rear boom/hook, tows `wreck` pickup to Creek Salvage press `[-29, y, 9]`.
   - `1` (`trash` / `packer`, *"Refuse"*): `w = 2.3 m, l = 5.8 m`, home `[-10, -4.12]`, `heavy = 1.25x` base mass factor, rear clamp & hydraulic arm (`turn`, `lift`, `stick`, `curl`), primary `practice` and `mutant` testbed.
   - `2` (`dig` / `digger`, *"Excavator"*): tracked (`track = true`, `1.42x` mass factor, `maxV = 5.35 m/s`), home `[5.9, -21.25]`, deforms `321x321` terrain DEM (`earth`) and loads `skip`.
   - `3` (`runner`, *"Pickup"*): home `[0, -28]`, 4 detachable wheels, drift/jump `trackRunner` dynamics, impact shell buckling.
   - `4` (`press` / `smasher`, *"Smasher"*): stationary hydraulic press at `[-29, y, 9]`, staging arc intake, auto or manual ram cycle, directional `-1 | 0 | +1` rack ejection conserving input mass across output bricks/bales.
2. **Chassis & Hydraulic Dynamics (`driveUtility`, `support`, `workArm`)**:
   - Wheelbase `4.145 m` (front `+2.27 m`, tandem rear `-1.28 m` & `-2.47 m`, effective rear `-1.875 m`; half-track `dx = 0.975 m` wheeled / `0.922 m` tracked; hub height `0.527 m`).
   - Surface grip multipliers: `road = 1.0`, off-road `0.83`, `wet = 0.50` (wheeled) / `0.74` (tracked), scaled by `m.traction`.
   - Tangential rear-axle turn rate `tan(0.66 * steer) * v / 4.145`, traction-ellipse lateral scrub (`m.slip`), brake-before-reverse state transition, damped 6-point terrain suspension (`stiff = 176`, `damp = 17`), and shared-pump hydraulic flow division `flow = dt / max(1, hypot(yaw, lift, ext, curl) * 0.78)`.
3. **Dynamic Load & Running-Gear Compiler (`yard.api.mutant`)**:
   - Unladen reference rig mass: **`3.58` mass units (tonnes)**. Mounted parts (`left | right | top` slots, clamped `(0, 80]` per item) update `totalMass`, 3D `com` (`THREE.Vector3`), symmetric 3x3 `inertia` tensor (9-element array), per-wheel suspension `compression[0..5]`, `armor`, `ram`, airfoil `surfaces` (`lift`, `drag`, airborne `air` trajectory), and thermal `heat`/`cooling`.
   - Wheel swaps (`Road`, `Paddle`, `Flywheel`, `Slick`) modify per-corner `liftOffsets`, `wheelCamber`, `wheelGrip`, `gearing`, `bounce`, `steerTorque`, and signed steering bias `mutant.turn(m, radiusRate)` (mirrored left/right wheel offsets invert steering bias sign).
4. **Exclusive Ownership Lease Ledger (`yard.api.federal`)**:
   - Every interactable body has a monotonic serial `id` (`1..N`), `version` (`0..N`), and exclusive `owner` matching `/^(?:world|press|rack|flight|rig:[0-3]|animal:[1-9]\d*)$/`.
   - `federal.move(body, newOwner, expectedVersion?)` enforces optimistic concurrency (compare-and-swap on `expectedVersion`).

### 2.4 Physical Scale & LDraw Coordinate Conventions

| Domain | Unit / Constant | Exact Baseline Value & Conversion |
|---|---|---|
| World length, time, gravity | SI meters (`m`), seconds (`s`), `g` | `1.0` Three.js world unit = `1.0 m` (`Y`-up, right-handed); `g = 9.81 m/s²` |
| World terrain bounds | `321 x 321` DEM (`1 m` grid) | Playable rig clamp `x ∈ [-112, 112] m`, `z ∈ [-148, 92] m`; water plane `waterY = 3.05 m` |
| Mass convention | Tonnes (`10³ kg` equivalent) | Unladen utility truck = `3.58`; steel plate = `2.0`; iron = `1.6`; fridge = `1.2`; brick/bale = `0.40`; door = `0.38` |
| LDraw library geometry (`ldraw26/`) | LDraw Units (`LDU`) | `1 stud = 20 LDU`, `1 brick height = 24 LDU` (`1.2` studs), `1 plate = 8 LDU` (`0.4` studs). Parts are never normalized to unit boxes. |
| LDraw -> local stud bake (`mountain-build`) | `Matrix4.makeScale(0.05, -0.05, -0.05)` | Maps `20 LDU -> 1.0` local stud unit and flips LDraw (`+Y` down, `-Z` forward) into Three.js (`+Y` up) |
| Yard / Domestic stud scale (`pitch` & `studio`) | **`1 stud = 0.275 m`** (`27.5 cm`) | Ground socket grid `pitch = 0.275 m`; `studio` camera-dolly scale `0.275 / 20 = 0.01375 m/LDU` (`13.75 mm/LDU`) |

> **Scale Note for Pilot Fixtures**: Fixtures operating at full vehicle/shed yard scale MUST use SI meters (`1 unit = 1 m`), seconds (`s`), gravity `9.81 m/s²`, and rig wheelbase/mass conventions (`~2.3 m x 5.8 m`, `~3.58 t` or explicitly declared kg/N). Fixtures assembling LDraw `.dat` bricks in yard space MUST preserve `1 stud = 20 LDU` in part space and declare their LDU-to-meter factor (`0.01375 m/LDU` for yard/domestic scale, or `0.0004 m/LDU` if running a benchtop scale model—never mixing scales silently).

### 2.5 Preserved Save & Wire Formats

1. **Studio / Camera-Rig Cut File (`Yard-Cut.json` & `localStorage['cerebro.upback.4']`)**:
   ```json
   {
     "fps": 12,
     "frames": 288,
     "pair": [
       {
         "parts": [{"uid": 1, "id": "74746", "color": 72, "pos": [-320, 8, 0], "q": [0, 0, 0, 1], "locked": true}],
         "joints": [{"a": 2, "b": 1, "pa": 0, "pb": 1, "kind": "fixed", "point": [-160, 8, 0], "axis": [1, 0, 0]}],
         "pushTarget": 4
       },
       { "parts": [], "joints": [], "pushTarget": 4 }
     ],
     "cuts": [[0, 0], [108, 1], [144, 0]]
   }
   ```
2. **Workshop (`./workshop.dat` `"Cerebro · Mano Guía"`) `localStorage` Keys**: `upback/workbench/v1`, `cerebro/working-cut/v2`, `cerebro/camera-cuts/v1`, `WAG.cerebro.v1`, `cerebro/parts/2`, `WAG.butter.click`.
3. **Co-op Replica Quantized Snapshot (`yard.replica.capture()`)**:
   - Positions quantized to integer centimeters (`Math.round(m * 100)`), rotations/angles to integer milliradians/milli-units (`Math.round(r * 1000)`).
   - Packet `{ n, i, m, p, h, g, l }` paired with `federal.changes()` `[id, version, owner]` tuples and `smasher.snapshot()`.

### 2.6 Controls, Hand Butter, Head Butter, and Camera Invariants

- **No Play-Surface Overlay**: Controls sit in top shelves/docks outside `#stage` or diegetic world cues (cable sag, tire scrub, brace bend, cycling pawl). Never render telemetry HUDs over the play canvas during playable takes.
- **Unified Pointer / Touch Path**: Single `PointerEvent` pipeline handles touch and mouse (`tap < 280 ms` grabs/fits; long-press `> 375–425 ms` plucks stud; 1-finger drag drives/steers or orbits; 2-finger pinch/drag zooms `0.32..2.8` and orbits). Touch and mouse remain live at all times, regardless of camera tracking state.
- **Hand Butter (`yard.api.fingers`)**:
  - **Starts OFF** (`fingers.active === false`); never prompts for webcam permission on cold start.
  - Routes through the **exact same selection, rotation, seating, and release verbs** as touch (`tether.tap`, `mouseArm.goal`, `studs.tap/pluck/rotate`, `shot.pass/drop/flick`, `mutant.mount`).
  - **Gesture grammar**: Thumb+Index pinch (`ratio < 0.455`, 2 open frames `>= 0.66` to release) selects/seats/pulls; Middle cradle (`ratio[1] < 0.61 && support > 0.18`, mass-weighted) steadies/manipulates loose end; Ring touch (`< 400 ms` -> `45°`, `>= 400 ms` -> `90°` via `ringStep`); Pinky chords (`pinky+index` = `pass`, `pinky+middle` = `mount`, `pinky flick` = `shoot`, plain = `drop` when loaded or toggle `studs` when unloaded).
  - **Safety bounds (`motion-reliability.md`)**: Max 1 worker frame in flight, **180 ms max sample age**, 2 open frames before arming, >=14 ms second close sample, 3.6 s–7.5 s watchdog shutdown. **Second Impact Mid-Pull Rule**: Dropping tracking mid-pull MUST preserve the last safe grip/load until explicit release (never drop, throw, or smash on tracking dropout).
- **Head Butter (`yard.api.fingers.pose`)**:
  - `OneEuro`-filtered eye-span pose shifts the **off-axis camera frustum** (`camera.translateX/Y/Z` + `projectionMatrix.elements[8, 9]` shear around `focus`) to change the sight line and keep both tool tip and reaction point in view.
- **Read-Only Camera Contract (`S2`)**:
  - Five baseline lenses (`Track` 37° three-quarter with `tether.focus` widening, `Chase` 52°, `Tilt` 34–38° overview, `Bumper` 73° driver view, `Orbit` 39° low three-quarter).
  - **Hard Invariant**: A camera (including Orbit, Cinema cuts, and Head Butter) **never writes a physics transform** or alters fixed-tick simulation state.

### 2.7 Reference Phone Target & 60 Hz / Frame-Time Budget

- **Reference Mobile Viewport Class**: **`390 × 844` CSS px**, `has_touch: true`, coarse pointer (iPhone 12 / 13 / 14 reference geometry used across baseline CSS `@media(max-width:390px)` and Playwright suites `tests/breakaway-v2.py`, `tests/cerebro.py`, `tests/inputs.py`), with 1.8 MP framebuffer cap and adaptive DPR (`[0.78, 1.55]`, capped at `1.0` when camera tracking is active).
- **World Physics Rate**: **60 Hz fixed world step (`dt = 1/60 s = 16.6667 ms`)** initially, with **selective substeps** (e.g., `4×`–`8×`, `2.08 ms`–`4.17 ms`) restricted to active crush zones, tension-cable snap/take-up, and fast-mover continuous collision sweeps.
- **Frame-Time Budgets**:
  - **Named Physical Mobile Target**: **`p95 <= 33.3 ms`** (`>= 30 fps` sustained). *Desktop/VM viewport emulation (`390×844` SwiftShader) is for functional & CPU-step regression only and CANNOT certify the phone gate.*
  - **Desktop Target**: **`p95 <= 16.7 ms`** (`60 fps` sustained).
  - **Degradation Priority**: Shed distant detail, particles, extra optical post-passes (`lensPass` tilt-shift), and idle work **before** reducing collision quality or substep count.

---

## 3. Standardized Isolated Fixture Adapter Contract (`window.leonidasAdapter`)

Every isolated Pilot Builder fixture (`runs/<trial>/L-<id>/fixture.html` or companion ES module) MUST run standalone in a standard Chromium/mobile browser with zero unapproved network calls and expose **`window.leonidasAdapter`** (plus a lightweight **`window.yard` compatibility shim** mapping `yard.advance`, `yard.draw`, `yard.reset`, `yard.scene`, `yard.camera`, `yard.renderer`, `yard.api.federal`, and `yard.api.fingers`).

### 3.1 Required JavaScript Interface

```ts
interface LeonidasAdapter {
  /** Contract version and trial metadata */
  readonly contractVersion: "leonidas-second-impact/v1";
  readonly meta: {
    trial: string;              // e.g. "065"
    order: string;              // e.g. "L-194"
    company: string;            // e.g. "VII"
    baselineRevision: string;   // "e6cca93db2eeccca758bb968e30eed98897f7b4b"
    units: {
      length: "m";
      mass: "kg" | "t";         // Declare explicitly; 1 t = 1000 kg
      time: "s";
      force: "N";
      lduToMeter: number;       // 0.01375 for Up Back yard scale (0.275m / 20 LDU)
    };
    fixedStepHz: 60;            // 1/60 s primary tick
    maxSubsteps: number;        // e.g. 4 or 8 for crush / cable / fast-mover CCD
  };

  /** 1. Lifecycle & Deterministic Stepping */
  init(config?: {
    seed?: number;              // uint32 deterministic PRNG seed (no Math.random()!)
    variant?: "control" | "variant" | string;
    controls?: Record<string, number | string | boolean>;
    legos?: LegosGraph;         // Optional initial LEGOS YAML/JSON fixture (e.g. pilot.yaml)
    tracking?: "off" | "hand" | "head" | "both"; // MUST default to "off"
  }): Promise<void> | void;

  reset(config?: {
    seed?: number;
    variant?: "control" | "variant" | string;
    controls?: Record<string, number | string | boolean>;
  }): void;

  /** Advance exactly N fixed 60 Hz physics ticks (N * 1/60 s), independent of render rate */
  stepTicks(ticks?: number): TickSummary;

  /** Wall-clock accumulator wrapper compatible with yard.advance(dtSeconds) */
  advance(dtSeconds: number): number; // returns number of 60 Hz ticks executed

  /** Render current interpolated/latest visual pose without mutating any physics state */
  draw(dtSeconds?: number): void;

  /** 2. Matched A/B Experiment & Blind Critic (S1 / S3*) Controls */
  getExperimentSpec(): {
    independentVariable: { name: string; units: string; control: unknown; variant: unknown };
    heldControls: Record<string, { value: unknown; units: string }>;
    predictedSign: { metric: string; direction: "increase" | "decrease" | "invariant" | string; units: string };
    glancingHitConfig?: Record<string, unknown>;
  };

  /** Used by S3* Critic to reverse control, perturb seed, or inject glancing hit without builder commentary */
  applyPerturbation(op: {
    reverseControl?: boolean;
    seedOffset?: number;
    overrideControls?: Record<string, unknown>;
  }): void;

  /** 3. Unified Touch / Hand Butter / Head Butter Input Injection */
  injectInput(event: {
    tick?: number;              // If omitted, applies on next tick
    source: "touch" | "pointer" | "hand_butter" | "head_butter" | "rig_control";
    action:
      | "select" | "rotate" | "seat" | "release"
      | "second_grip" | "sight_line"
      | "tracking_drop"         // MUST preserve last safe grip until explicit "release"
      | "throttle" | "steer" | "brake" | "hitch" | "slack" | "power_kill";
    targetId?: string;
    value?: unknown;            // e.g. {x, y}, degrees (45|90), throttle [-1..1], head eye {x,y,z}
  }): boolean;

  /** 4. Shared Collision, Part Ownership & Salvage Accounting */
  getManifest(): PartManifestEntry[];
  getLegosGraph(): LegosGraph;  // Live entity/relation/shift graph matching pilot.yaml schema
  verifyConservation(): {
    valid: boolean;
    initialMass: number;
    currentMass: number;        // Includes intact parts + bales + offcut residue
    massError: number;
    duplicateOwners: string[];
    maxIntrusion_m: number;
  };

  /** 5. Cerebro Flight Recorder, Replay & Render-Rate Equivalence */
  cerebro: {
    getTrace(): CerebroTrace;
    loadReplay(trace: CerebroTrace, options?: { renderHz?: number }): void;
    /** Deterministic quantized state at current physics tick for 30Hz vs 60Hz replay comparison */
    getQuantizedState(): {
      tick: number;
      seed: number;
      stateHash: string;
      bodies: Array<{
        id: string;
        owner: string;
        rev: number;
        pos_cm: [number, number, number];       // Math.round(m * 100) or mm [Math.round(m * 1000)]
        quat_mrad: [number, number, number, number]; // Math.round(q * 1000)
        linVel_cms: [number, number, number];
        mass_g: number;
        scars: string[];
      }>;
      metrics: Record<string, number>;          // Trial-specific physical observables
    };
  };

  /** 6. Performance & Gate Telemetry */
  getPerfReport(): {
    environment: { userAgent: string; renderer: string; viewport: [number, number]; isPhysicalPhone: boolean };
    coldStart_ms: number;
    p50Frame_ms: number;
    p95Frame_ms: number;
    worstStall_ms: number;
    peakMemory_bytes: number | null;
    activeContacts: number;
    drawCalls: number;
    triangles: number;
  };
}
```

### 3.2 Required Schema Structures (`PartManifest`, `CerebroTrace`, `window.yard` Shim)

1. **`PartManifestEntry` (LDraw + Collision & Scar Record, `Leonidas-Second-Impact.md` L41–43)**:
   ```json
   {
     "entityId": "axle",
     "ldrawPart": "3706.dat",
     "owner": "rig:0",
     "revision": 3,
     "mass_kg": 42.5,
     "transform_m": [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0.85,0,1],
     "collider": { "shape": "compound_capsule_box", "mask": 7, "contactTolerance_m": 0.002 },
     "connections": [
       { "pinId": "receiver_pin_0", "axis": [1, 0, 0], "insertionDepth_m": 0.14, "clearanceRadius_m": 0.03, "strength_N": 18500, "matedTo": "rig:receiver_0", "excludedSurfaces": ["rig:receiver_bore_0"] }
     ],
     "state": "mounted",
     "parentIds": ["donor_pickup_rear_axle"],
     "residueIds": [],
     "scars": [{ "kind": "bent_left", "deflection_rad": 0.19, "plasticSet_m": 0.038, "emptyMountingHoles": 4 }]
   }
   ```

2. **`CerebroTrace` (Deterministic Flight Recorder, `Leonidas-Second-Impact.md` L81–83)**:
   ```json
   {
     "schema": "leonidas-cerebro-trace/v1",
     "trial": "065",
     "order": "L-194",
     "variant": "control",
     "seed": 20261219,
     "fixedStepHz": 60,
     "initialSnapshot": { "legos": {}, "manifest": [], "controls": {} },
     "inputTicks": [
       { "tick": 12, "source": "rig_control", "action": "throttle", "value": 1.0 }
     ],
     "stateTransitions": [
       { "tick": 45, "entityId": "axle", "actor": "rig:0", "cause": "hook_tension", "fromState": "mounted", "toState": "tensioned", "revBefore": 2, "revAfter": 3 }
     ],
     "contactLedger": [
       { "tick": 88, "substep": 3, "bodyA": "axle", "bodyB": "shed:brace_0", "toi": 0.412, "impulse_Ns": 1420.5, "maxIntrusion_m": 0.0014, "duration_ticks": 19 }
     ],
     "cameras": [
       { "tick": 0, "lens": "wide_three_quarter", "pos": [-14.2, 4.8, 16.5], "lookAt": [0, 1.4, 0], "fov": 38, "headOffset": [0, 0, 0] }
     ],
     "audioEvents": [
       { "tick": 88, "source": "cable", "event": "slack_leaves_line", "freq_Hz": 142, "gain": 0.41 }
     ],
     "tickSamples": [
       { "tick": 60, "stateHash": "a91f3c02", "metrics": {} }
     ]
   }
   ```

3. **`window.yard` Compatibility Shim (for direct mounting into Up Back harness)**:
   Every isolated fixture MUST also alias:
   ```js
   window.yard = window.yard || {
     advance: dt => window.leonidasAdapter.advance(dt),
     draw: dt => window.leonidasAdapter.draw(dt),
     reset: () => window.leonidasAdapter.reset(),
     scene, camera, renderer,
     api: {
       adapter: window.leonidasAdapter,
       federal: federalShim,   // .id(t), .lease(t), .move(t, owner, expectedRev), .changes(full)
       fingers: fingersShim,   // .active (false), .solver(), .ringStep(), .pinkyVerb(), .pose()
       cerebro: window.leonidasAdapter.cerebro
     }
   };
   ```

---

## 4. Integration Gap Analysis (Baseline `e6cca93` vs. Second Impact Contract)

| # | Area | Baseline (`breakaway-v2` / `mountain-build` @ `e6cca93`) | Second Impact Requirement (`Leonidas-Second-Impact.md`) | Adapter & Stage `S3` Merge Resolution |
|---|---|---|---|---|
| 1 | **Codebase Packaging** | Single-file closure IIFE (`16.6k`–`17.9k` lines, `3.4`–`4.8 MB` HTML) with private locals (`simulate`, `driveUtility`, `obstacles`) and external `ldraw26/*.bin` (`65.9 MB`). No checkout in `Leonidas-Swarm`. | Isolated reversible fixtures per trial (`S1`), single-writer component ownership (`S2`), progressive company merges (`S3`). | Fixtures implement `window.leonidasAdapter` + `window.yard` shim as modular ES components; `S3` mounts accepted physics modules into `api.stepPlay(dt)` beside `window.yard`. |
| 2 | **Fixed Timestep & Substepping** | Hardcoded **90 Hz** (`1/90 s = 11.11 ms`) loop (`while (carry >= 1/90) simulate(1/90)`); no selective substepping. | **60 Hz** (`1/60 s = 16.67 ms`) primary fixed world step with **selective substeps** for crush zones, cables, and fast contacts (L74, L83). | Fixtures standardize on `60 Hz` primary ticks (`stepTicks`) + local `4..8×` substeps; at `S3` merge, replace `1/90` in `advance(dt)` with `1/60` and retune `dt`-scaled damping constants. |
| 3 | **Seeded Determinism** | Unseeded `Math.random()` in `reset()` tire strengths, `rand()` debris/textures/audio, and shader `buildOrder`. | Explicit `seed`, identical quantized state across render rates (`30 Hz` vs `60 Hz`), seed-perturbation tests (`S1`, `S3*`, L83). | Ban `Math.random()` in fixtures; route all stochasticity through seeded `mulberry32(seed)` stored in `CerebroTrace.seed`. |
| 4 | **Cerebro Flight Recorder** | In `breakaway-v2`, `api.cerebro` is a Creek Salvage spatial route-teaching UI; absent in `mountain-build`. | `Cerebro` records `{initialSnapshot, seed, inputTicks, contactLedger, cameras, audioEvents}` and supports deterministic replay (L81). | Retain `api.cerebro` route-teaching under `api.cerebro.routes` while adding `cerebro.getTrace()` / `loadReplay()` / `getQuantizedState()` ledger API. |
| 5 | **First-Order Flooded Spur Geography** | Yard has separate `[Railway, 0, -123]`, `[Creek Salvage, -25, 9]`, `wreck` pickup, `garage` wrecker, and `smasher`. No advancing smelter train, chalk clearance envelope, or braced 3-bay shed beside track. | Single wide-view **flooded spur** (`pilot.yaml`): advancing smelter train + swept rail clearance envelope + braced 3-bay tin shed + half-stripped bent-axle pickup + empty-receiver truck + cycling baler across track (L8–17). | Build the flooded spur as a dedicated zone/fixture (`location: spur`) matching `pilot.yaml` entity IDs (`rig`, `axle`, `shed`, `train`, `brace`) and graft beside Creek Salvage or `[Railway, 0, -123]`. |
| 6 | **Structural Stress, Grid Cuts & Fracture** | Static `obstacles` discs; scripted `buckle(s)` car vertex warp; no load-bearing joint reaction solver or mass-conserving fracture islands. | Recompute connected components + support reactions/moments (compression, tension, bending); release unsupported islands with inherited velocity; precomputed mass/COM/momentum-matched compound fracture (L72–75). | Company I/III/V fixtures supply the rigid/truss/grid reaction & compound fracture solver synced through `federal` ownership IDs. |
| 7 | **Tension-Only Cable, Yield & Sled Ballast (Trial 065)** | Tow line (`wire`) kinematically copies `wreck.position` behind `garage.tip`; `tether` adds a simple scalar drag term (`held.mass * clamp(tension + 0.21) * 0.22`). | Compliant tension-only cable with slack take-up, plastic rest-length yield, explicit snap, axle-displacement steering error, and **Trial 065 traveling weight-box sled** (`frontTireLoad`, `drawbarTension`, `panNormalForce`, `wheelSlip`, `distance`) carried into the tow rig (L17, L74, L87). | Trial `065` (`L-194`) establishes the exact load-transfer & sled/drawbar equations first, exporting a reusable module for Vehicle Swarm (`019, 033, 067, 076`) and `driveUtility` integration. |
| 8 | **Swept CCD & Contact Intrusion Ledger** | Discrete 2D circle push (`collisions(m, dt)`) without angular sweep or TOI advancement; no intrusion duration ledger. | Linear + angular swept TOI continuous collision detection, bounded retries, safe-pose fallback, and logged `{maxIntrusion, duration, implicatedIds}` (L41). | Fixtures implement swept TOI solver + `contactLedger` entries; exclude only declared mating surfaces and log exclusions. |
| 9 | **LDraw Pin Insertion & Persistent Bent Scars** | `mountain-build` bakes LDraw `.dat` meshes onto socket matrices (`studs`), but lacks pin axes, insertion sweep checks, connection strength, and persistent bent geometry across transfers. | 1 real LDraw `.dat` ref + transform per brick; separate pin axes, insertion depth, clearance volume, strength; reject invalid sweep before commit; preserve `bent_left` asymmetry & empty mounting holes from wreck -> tool -> press -> debris (L12, L41–43). | Extend `PartManifestEntry` with LDraw ID + pin/clearance metadata + persistent deformation transform (`scars`) carried intact across `federal.move` transitions. |
| 10 | **Press Stroke-vs-Load & Offcut Residue** | `smasher` conserves total mass (`sum(bales) == input.mass`) on a fixed timer cycle; cannot stall on a hard core or log separate offcut residue. | Resistance-dependent hydraulic stroke & pressure, hard-core jaw block, power-kill relief verification, single-winner simultaneous grab tie-break in stable ID order, parent list + separate offcut residue (L36, L43, L89). | Mechanic Swarm (`041, 053, 081`) upgrades press solver to force-stroke state machine emitting `{outputId, parentIds, residueIds}` while preserving `smasher.pass` / `collect` hooks. |
| 11 | **Hand Butter Mid-Pull Dropout** | `fingers` stops `mouseArm` after `140–310 ms` occlusion (leaving `tether.held` on rig) and cancels active `cerebro`/`studs` drags (`clearHand`). | Start tracking OFF; **dropping tracking mid-pull preserves last safe grip/tension state until explicit release** (L81). | Latch active pull/grip state on `tracking_drop` event in `injectInput`; hold tension/pose steady until explicit touch/button/reacquired-open `release`. |
| 12 | **LEGOS Graph Sync & Phone Gate** | Saves only `Yard-Cut.json` camera dollies; automated tests run only on desktop/VM SwiftShader (`390×844`). | Live `LEGOS` graph (`pilot.yaml` shifts/relations) + full restore point + **named physical phone certification (`p95 <= 33.3 ms`)** (L45–68, L83, L95). | Emit live `getLegosGraph()` + JSON restore snapshots in every fixture; flag VM timings as `isPhysicalPhone: false` and keep physical phone gate separate per `README.md` L16. |

---

## 5. Pilot Trial-to-Adapter Requirements Matrix (10 Opening Trials)

Per `Leonidas-Second-Impact.md` line 17, **run Trial `065` first**, then carry its load-transfer model into the improvised tow rig across the remaining 9 Pilot trials:

| Trial | Orders (Obs / Bld / Crt) | Company & Case | Required Adapter Metrics (`cerebro.getQuantizedState().metrics`) & Core Contract Focus |
|---|---|---|---|
| **065** *(First)* | `L-193` / `L-194` / `L-195` | VII · Moving ballast | Traveling weight box on sled; locked-aft vs engaged transfer vs drive-disabled transfer at equal mass, hitch height, grade. Must log: `frontTireLoad_N`, `rearTireLoad_N`, `drawbarTension_N`, `panNormalForce_N`, `wheelSlip_ratio`, `distance_m`, `sledBoxOffset_m`. |
| **001** | `L-001` / `L-002` / `L-003` | I · Support maps | Matched impulse on two sheds with identical walls & different bracing; dust disabled toggle. Log: `firstFailedJointId`, `failureTick`, `independentPieceCount`, `supportReactionMax_N`, `railEnvelopeClear`. |
| **019** | `L-055` / `L-056` / `L-057` | II · Slack | Cable slack take-up & hitch geometry on tow rig. Log: `slackLength_m`, `takeUpTick`, `peakCableTension_N`, `rigPitch_rad`, `braceDeflection_m`. |
| **033** | `L-097` / `L-098` / `L-099` | IV · Transfer | Weight/momentum transfer between bent donor axle, receiver mount, and chassis corners. Log: `staticCornerLoads_N[4]`, `rideHeight_m`, `comOffset_m[3]`, `signedSteerError_rad`. |
| **041** | `L-121` / `L-122` / `L-123` | V · Safe path | Swept insertion/articulation clearance & fast-mover CCD path. Log: `sweptToi`, `maxIntrusion_m`, `intrusionDuration_ticks`, `rejectedInvalidAttachments`, `railSweptClearance_m`. |
| **053** | `L-157` / `L-158` / `L-159` | VI · Platen | Hydraulic press platen load-vs-stroke, hard block stall, power-kill relief, mass & residue accounting. Log: `stroke_m`, `platenForce_N`, `chamberPressure_kPa`, `reliefVerified`, `inputMass_kg`, `baleMass_kg`, `residueMass_kg`. |
| **067** | `L-199` / `L-200` / `L-201` | VII · Slack shock | Dynamic shock impulse across slack vs pre-tensioned cable at matched rig speed/mass. Log: `peakTension_N`, `impulse_Ns`, `jointYield_m`, `cableSnapped`, `rearWheelLift_m`. |
| **076** | `L-226` / `L-227` / `L-228` | VIII · Payload | Off-center pinned bent axle (`bent_left` vs reversed right offset) & ballast bale payload handling on one lane. Log: `axleOffset_m`, `cornerLoads_N[4]`, `signedSteeringCorrection_rad`, `laneDrift_m`. |
| **081** | `L-241` / `L-242` / `L-243` | IX · Timed route | Approaching smelter train deadline vs salvage/press/pull cycle timing & belt/ejection congestion. Log: `trainEta_s`, `ejectionInterval_s`, `ownershipConflicts`, `sweptEnvelopeIntrusion_m`. |
| **091** | `L-271` / `L-272` / `L-273` | X · Last intact moment | Read-only low three-quarter wide camera framing, cut on slack leaving line, return to wide, rolling-axle final beat, procedural WebAudio (`motor`, `cable`, `fracture`, `room`, `river`). Log: `cameraWritesPhysics` (`0`), `slackCutTick`, `roofFallPredictableHold_s`, `audioSourcesActive`. |

---

## 6. Builder & Critic Verification Checklist (`runs/<trial>/L-<id>/`)

1. **Isolation & Write Ownership**: Write only inside `runs/<trial>/L-<id>/`. Never mutate `/home/antigravity/make-photo`, `accepted.json`, or another worker's directory.
2. **Deliverable Bundle (Builder)**:
   - `fixture.html` (runnable offline browser fixture exposing `window.leonidasAdapter` + `window.yard` shim; no play-surface HUD overlay; touch + Hand/Head Butter hook ready with tracking `off` by default).
   - `manifest.json` (`PartManifestEntry[]` with real LDraw `.dat` part numbers, masses, colliders, pin axes, and persistent scars).
   - `legos.yaml` or `legos.json` (updated LEGOS state graph extending `pilot.yaml`).
   - `trace_control.json` & `trace_variant.json` (`CerebroTrace` A/B takes with declared independent variable, held controls, seed, and `getPerfReport()`).
3. **Critic (`S3*`) Blind Gate**:
   - Load `fixture.html` in a fresh Playwright context (`390×844` touch + `1280×720` desktop).
   - Watch muted first, then audio-only; call `leonidasAdapter.applyPerturbation({ reverseControl: true })`, `applyPerturbation({ seedOffset: 1 })`, and test one glancing hit.
   - Replay `trace_variant.json` at two render rates (e.g., `60 Hz` vs `20 Hz` `draw()`) and assert `cerebro.getQuantizedState().stateHash` matches at equal `60 Hz` physics ticks.
