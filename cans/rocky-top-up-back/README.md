# Walland · Atlas staging package

The package targets the [ground@1 loader at 884dad9](https://github.com/hartswf0/make-photo/blob/884dad92fb9a07f591331e17a20fed68c7099b43/atlas/regions.js). It leaves the Atlas registry, world, landing sites and terrain tiles untouched. The pinned archipelago has no Walland island.

## Run the isolated fixture

Place this directory under `cans/rocky-top-up-back/` in the pinned checkout. From the checkout root, start `python -m http.server 8080 --bind 127.0.0.1`. Open [the fixture](http://127.0.0.1:8080/cans/rocky-top-up-back/fixture/) and select **Run ten visits**. It uses the checkout’s Three module and regions loader. Its one-island shelf, sloped ground, host callbacks and in-memory storage are local to the fixture. No shelf edits are required. The last recorded run is in `fixture/result.txt`.

Each visit crosses the island edge thresholds at 7,001, 6,999, 2,599, 5,199 and 5,201 metres. Tests cover loading, offset placement, nearby art, porch height, a 12 cm grade change, triangle ray intersection, persisted wheel grooves, duck release, host water draws, visit rolls, cleanup callbacks and disposal events. The fixture does not measure GPU memory, visible rendering in the full host, audio, camera handoff, road access, avatar locomotion or other islands.

## Runtime

Atlas loads `entry.js` at scent distance. At pour, that script imports all three JavaScript packets relative to its own URL. Atlas supplies Three, the camera, light rig, action selection, water draws, ledger and island transform. The can uses a local metre grid, with the 320 m yard centered on the supplied rectangle. Its outer 36 m blend to host heights. The ground mesh and collision sampler share the same triangles. The can supplies its own local pond water, two lamp requests and a fixed furnace blocker. Within 120 m of a landmark the detailed gorge and wildlife appear. The macro view retains terrain and pond water.

The five switches support listening, cutting or leveling wheel grooves, releasing ducks, and inspecting the bridge or still. Wheel grooves demonstrate local edits through a switch. They are saved separately from the host ledger. This adapter does not transfer the standalone pickup simulation, fracture history or music transport to the host.

## Before live registration

Generate and test a reachable, unoccupied island with ID `walland` and at least 320 m square of dry ground. Check the tile collar, low horizon, roads and landings. Then add `../cans/rocky-top-up-back/can.json` to the `cans` array of `atlas/cans.json` and `../cans/rocky-top-up-back/look.json` to the `packets` array of `atlas/looks.json`. If the generator assigns a different island ID, update the site and look key together.
