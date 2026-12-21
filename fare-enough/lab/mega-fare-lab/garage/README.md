# Motor Pool

[Drive the RS-74](./?level=one&car=RS74) · [Equipment by build](../#dash)

Use the plate to change levels, the lights to find equipment and the wrench to fit a car. Amber means the host offers the feature. Red flags current CARVE damage. Gray means unlisted. A co-op light describes the host's multiplayer mode. Custom models and damage are local to this browser.

## Assembly

The garage loads an original same-origin page with its runner selected. Serve the repository over HTTP. The adapter installs on that machine in place and uses the host's Three.js instance. The world, camera, driving model, input, terrain, collisions, Forge and other rigs stay with the host. The CARVE body, deformation, glass, wheels and debris come from Crossing. This does not transfer CARVE handling. Original pages still run independently.

| URL key | Supported values |
| --- | --- |
| level | one, country, v2, mountain |
| car | RS74, KEI, BUGGY, SAFARI, WEDGE, PICKUP, stock |
| fast | 1 limits resolution and shadow updates |

Switching cars replaces the vehicle and clears its damage. Switching worlds opens the requested level fresh. A copied link records the configuration only. Open Road has its own A/B recipes.

## Maintenance

Run `python3 pack.py` here to regenerate `carve.js` after reviewing the line spans in Crossing-Lab.html. Each span includes its source lines and content fingerprint. Edit the integration in `adapter.js`. The host provides a runner with pose, attitude, hit and repair hooks, its root, ground sampler, simulation clock and wheel state. The adapter forwards local contact positions into the CARVE world-space contact path. Detached wheels also affect the host suspension and traction. Cross Country uses pose ticks for the damage clock.

Before adding a mount to `../dash.js`, verify driving, swapping without replacing the scene, front and rear impacts, wheel loss, repair, stock restoration and original mode switching. The registry assigns stable plate IDs separately from source filenames. Equipment flags describe the original level and do not enable devices.
