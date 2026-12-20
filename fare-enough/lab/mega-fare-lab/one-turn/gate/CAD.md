# L285 motion study

[Open the animated model](gates.glb) · [Inspect the geometry trace](gates.trace.json) · [Build the cartridge](Build.md)

The transparent throat holds still while two independent racks advance to the right. Follow the red A gate first. Its leading edge starts moving at 0.624 seconds. The blue C gate follows 96 milliseconds later. It crosses the throat while A withdraws. At 1.440 seconds A begins to return. At 1.848 seconds C follows. The independent sensor flag has no animation track. Motion of a motor cannot confirm a delivered ball.

The 320 spheres in the bin are static 16 mm fit gauges in five 8 × 8 layers. They illustrate an ideal arrangement with no lateral clearance. The separate arena handles ball trajectories. The Sand3D source uses Z for height and the outlet is toward negative Y. The glTF export uses Y for height, metres at the root and millimetres inside the assembly.

## Reproduce

Keep [machine.py](../sand/machine.py) in the sibling sand directory. Use an isolated Python 3.13 environment inside this directory.

```sh
python3.13 -m venv .venv
. .venv/bin/activate
python -m pip install sand3d==1.8.0 bpy==5.2.6
python gates.py
python audit_gates.py
python gates.py --empty --out empty.glb
```

The audit samples 101 poses of the empty model. It checks for intersecting mesh surfaces with bounding-box overlap of at least 0.002 mm on every axis. It checks all four exported animation tracks, joint count, gauge count and scale. This screen can miss complete containment and events between samples.

The gears use ideal module-one teeth and an 18 mm stroke. Calibrate the actual LEGO racks separately. The model simplifies shaft couplings, hardware, motor mounts and vane supports. Screws, guards, wiring, bearings, lid, service slide and mechanical stops require bench integration. The simulated contact model omits the extended blade tails and mounting hardware. Test with inert spheres only.
