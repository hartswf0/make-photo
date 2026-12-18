# Walland · staging can

This district mounts through [Atlas ground@1 at 884dad9](https://github.com/hartswf0/make-photo/blob/884dad92fb9a07f591331e17a20fed68c7099b43/atlas/regions.js). The pinned world has no Walland island. The included test shelf keeps registration local to the fixture. No registry, roads, tiles or landings outside the package have changed.

## Run the fixture

From this directory, run `node fixture/check.mjs /path/to/make-photo` with a checkout at the pinned revision. The test uses the checkout’s Three module and regions loader, with file-backed script loading, an isolated shelf and an in-memory ledger. To repeat the offline sound check, install `web-audio-engine@0.13.4` in a test directory and run `node fixture/audio-check.mjs /path/to/node_modules/web-audio-engine`. See `fixture/result.txt` for the last results.

For the interactive test, place the package at `cans/rocky-top-up-back/` in the checkout. From the checkout root start `python -m http.server 8080 --bind 127.0.0.1` and open [the fixture](http://127.0.0.1:8080/cans/rocky-top-up-back/fixture/).

Each of ten visits crosses edge distances of 7,001, 6,999, 2,599, 5,199 and 5,201 m. Checks cover loading, offset placement, LDraw counts, the garage-to-crest route, porch height, visible triangle intersections at the 12 cm wheel grooves, persisted terrain edits, duck release, water draws, visit rolls and disposal. This is a loader test. Production terrain access, GPU rendering, avatar locomotion and camera handoff remain untested.

## Packet roles

All five typed files contain versioned JSON. The entry fetches them relative to its own script during pour. No proprietary binary parser is needed.

| File | Runtime use |
| --- | --- |
| walland.ytyp | Eleven part geometries, model-local transforms and colors for five builds |
| walland.ymap | Landmarks including the garage at (18, 8), three lamp requests and the 120 m detail radius |
| walland.ybn | Three collision footprints, room boundaries and occlusion frequency |
| walland.ynd | Twelve connected route nodes, available through the can’s route function |
| walland.ipl | Placements of Switchback 47, the Den, garage, camper and crest trailer |

The five models contain 2,780 LDraw instances. The supplied Cerebro MPDs provide 2,649 placements. The garage adds a 131-piece frame and roof to the supplied slab. The can converts LDraw axes and winding when it builds instanced meshes. Part shapes derive from the project’s Cerebro archive and [LDraw Parts Library contributors](https://www.ldraw.org/).

The yard occupies x = −160…160 and z = −280…130 m. Its origin is 75 m south of the island rectangle’s center. The outer 36 m blend to the host’s sampled heights. The collision sampler uses the visible terrain triangles. The grade switch stores local terrain edits in a versioned sparse record. The parked pickup is a visual assembly. The can does not transfer standalone vehicle dynamics, fracture history or the film transport.

## Audio extension

The host supplies `options.host.audio = {context, destination}` or an equivalent `options.audio`. The can never starts or resumes a context. Without the extension the district remains playable silently. The host retains P0 Soma and P6 Abyss/Sky. The can connects P1 Blades, P2 modal Foley, P3 Sonsigns, P4 Room Shells and P5 Horizons to the provided return. P1 and P5 use seeded filtered noise. The local metal, clay, gravel, water, keg, banjo, tab, dulcimer, train and crow cues use synthesized modes.

Shell decay targets are 1.32 s in the pole barn, 0.78 s under tin and 3.2 s in the gorge. Crossing a room boundary applies a 420 Hz low-pass. A high-water roll or host `stormPour` flag reduces the decay target to 0.12 s and suppresses the wet return. The offline test renders 144,000 stereo frames. It checks scheduled arrival, reflection and filter settings, finite samples, peak and disposal. It does not measure the acoustic response of a real room.

## Before registration

A reachable, unoccupied island with the ID `walland` needs a dry 320 × 410 m site. Check its low horizon, ground collar, roads and landings before adding the can and look to the host’s shelves. The route graph describes local links and cannot create a new island.
