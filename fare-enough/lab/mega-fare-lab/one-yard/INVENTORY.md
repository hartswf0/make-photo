# Inventory: what already exists (checked 21 Dec 2026, main e1c1900)

Paths are relative to the repo root. "Lab" means `fare-enough/lab/mega-fare-lab/`.

## One Yard controller branch

[One-Yard.html](pad/One-Yard.html) is a separate offline Cross Country build for W1. [controls.js](pad/controls.js) owns the shared verbs, thumb input and manual press stroke. [deck.html](pad/deck.html) lays out the controller. [build.py](pad/build.py) applies the hooks to a temporary copy of the original studio. See the [replay and gate report](pad/README.md) for scope and evidence. This copy does not replace any public route.

## Up Back frameworks

| Build | Path | What it has | Notes |
|---|---|---|---|
| **Breakaway v2** | Lab `up-back-cerebro/breakaway-v2.html` (4.83 MB, sha256 e59e2f81…) | `window.yard` / `yard.api`: five rigs (tow, trash or packer, dig, runner, press), `mutant` (part slots that update mass, COM, inertia and per-wheel grip, plus wheel swaps), `federal` (part ownership ledger), `cerebro` (route teaching), `studs` (procedural sockets), `smasher`, `recycle`, `tether`, `salvage`, co-op (`?coop`, `?room`, `?join`), `?make` film studio | Runs headless here and is deterministic with a seed (see `tools/`). Full API and route list: Lab `up-back-cerebro/leonidas-second-impact/ADAPTER_CONTRACT.md` |
| **Mountain Build** | Lab `up-back-cerebro/mountain-build.html` (3.42 MB) | Same engine, plus the full LDraw 2026-11 library (`ldraw26/`), a parts tray (`?studs&parts`), Bucket Bet, and a faster vision worker | The best source for LDraw parts and hand tracking |
| **Cross Country** (proposed host) | Lab `up-back/index.html`; modular source in `up-back/Cross-Country-Studio.zip` | Modules: `machines`, `runner`, `earth` (diggable soil heightfield, `yard.earth.audit()`), `junk`, `home`, `ruins`, `woods`, `wild`, `donkey`, `newmammals`, `birds`, `bugs`, `flight`, `wet`, `world`, plus `build.py`. Driving gestures and frame controls taken from CARVE Crossing. Excavator arm, wrecker and refuse jobs, rideable donkey, wildlife, `window.yard` | Modular source means parallel workers can each own one file. `up-back/after-rain.html` is the earlier build |
| **Up Back level** | `up-back/` (`LEVEL.md`, `can.json`) | Overworld level with the Deere loader, zero-turn mower, Denali, Suburban and bicycle; an excavator that digs layered soil; breakable buildings; Uncle Chip, the donkey and a coyote; paint; a door to Hackberry | `can.json` adapter is "ground@1 (planned)" |
| **Walland can** | `cans/rocky-top-up-back/` | "Little River · Walland": 2,780 LDraw instances, route graph, sound planes, ground@1 adapter, fixture tests | Not registered, because no `walland` island exists yet |
| **Billy Upback** | `billy-upback/` | Fridge and can mini-level | |

## CARVE (Up Back's sibling: same driving controls, other ground)

| Build | Path | What it has |
|---|---|---|
| Carve (Coast & Alpine) | Lab `archive/Carve.html` | Five worlds, no Baja yet |
| Breakaway / Aftershock | Lab `archive/Breakaway.html`, `archive/Aftershock.html` | Adds Baja, jump retakes, repair and rebuild |
| **Crossing** (newest) | Lab `Crossing-Lab.html`; studio and QA in `Crossing-Studio.zip`; frame studies in `Crossing-Contact.html` and `archive/Contact.html` | `WORLDS`: coast (Golden Coast & Jade Sea), walland (Walland Cove & Chilhowee), smokies (Smoky High Balds & Tarn), dragon (Calderwood Shore & Deals Gap), linncove (Grandfather High Meadows), baja (Dos Hornos, procedural). `USGS_DEM_BUNDLE` holds 96×72 terrain packs. `GAZETTEER` adds Boone and Mt Mitchell. Custom terrain import. `VEHICLES`: RS-74 coupe, Kei fire-loader, Meyers Baja buggy, vintage 4x4, Stratos wedge, Baja Stepside, each with power, sandGrip, mudGrip and turnRate. Live mode: deliver crates while a black buggy chases you; deliveries upgrade the car |

## Sibling worlds with vehicles or desert

| World | Path | Relevance |
|---|---|---|
| Hackberry | `hackberry/` | Desert corral using the same arm verbs (Arm, Scoop, Dump, Grade, Tip). A picture frame in the Up Back den already leads here |
| Silt | Lab `silt/` | Desert research. An LDraw rig you drive, leave and ride; a Build mode where you drag pieces; a swarm |
| Dust Choir | Lab `dust-choir/` | Desert crossing on an animal, with a 144-locust swarm |
| Mars / MESA CHIP | `mars/`, `mesa/` | Mars is a live ground@1 can with its own physics. MESA CHIP has the horned bike |
| Highland Exposure | `highland-exposure/motion-lab/` | The Bajaj, a Rapier ray-cast vehicle. The Abyssinian kit adds HiAce and Isuzu |
| Knox | `knox/` | Knoxville. A tractor towing a hay wagon whose bales bounce off on rough ground |

## World plumbing

- `atlas/ONE-WORLD.md`: one runtime. Each region loads within 2.6 km of its island and unloads beyond 5.2 km.
- `atlas/JERRYCAN.md`: the package format for regions ("cans").
- `atlas/regions.js`, `atlas/level-doors.js`, `atlas/cans.json`, `atlas/worlds.json`: the region, door and world registries.
- Live cans: Ethiopia highlands, city island, MONOLITH-3, Mars. Up Back, Knox and MESA are planned. Walland and Silt are not registered.

## Physics engines differ

Breakaway and Mountain Build use their own vehicle model (6-point suspension, traction ellipse, shared hydraulic pump). Cross Country and CARVE use the Crossing driving model on a heightfield. Bajaj, Knox and Mars use Rapier. A rig or part can only move between worlds after a shared vehicle-and-part contract exists. The candidate is Breakaway's `mutant` plus `federal`.
