# Single-pocket dispenser

[View the assembly and three cassette positions](sheet.svg) · [Open the animated GLB](machine.glb) · [Inspect the geometry tree in metres](machine.trace.json)

A [Sand3D 1.8.0](https://github.com/Sandflow-ai/sand3d) model using its [placement, assembly and joint API](https://github.com/Sandflow-ai/sand3d/blob/main/docs/api.md). Built and exported with Python 3.13.5 and bpy 5.2.6. The Python wheel runs headlessly. The GLB opens in glTF viewers without installing Python.

## Reproduce

Run in this directory with an isolated Python 3.13 environment.

```sh
python3.13 -m venv .venv
. .venv/bin/activate
python -m pip install sand3d==1.8.0 bpy==5.2.6
python machine.py --fill --trace --animate
python audit.py
python render.py
python sheet.py
```

The audit expects the default filled animated export. To inspect other positions or a taller bin, run these separately.

```sh
python machine.py --angle 90 --out isolated.glb
python machine.py --angle 180 --vane 45 --out inspection.glb
python machine.py --height 134.4 --sleeve 19.5 --out tall.glb
```

## What moves

The bed is at Z = 0 mm. Look toward +Y from behind the motor. A clockwise turn moves the eccentric pin from X = −80 toward X = −32 mm. The 24 mm crank arm drives a Scotch yoke. The pocket center travels along +X by 24(1 − cos θ) mm. The 24 × 24 × 19.2 mm through pocket starts under the 19 mm sleeve. At 90° the inlet is covered. At 180° the floor opening aligns. At 360° the pocket returns home.

The GLB contains the Sand3D joint metadata and a two-second drive animation sampled every 2.5°. The nominal speed is 180°/s. Acceleration and load are omitted. The exit vane pivots freely, independently of the crank. Its white spot aligns with the sensor axis at 45°. Moving it with the motor would falsely imply a successful dispense. Use the separate vane pose to inspect the optical path.

## What the geometry establishes

The 128 × 128 × 115.2 mm straight bin contains 320 static spheres arranged in five ideal layers of 8 × 8. Perfect 16 mm diameters leave zero side clearance across each layer. An additional 84 static gauges illustrate the feed. These positions do not predict random packing or usable capacity.

The default audit sampled 73 crank positions and 17 independent vane positions at 5° increments. It checked the pin, nose and optical marker against their expected coordinates, screened moving meshes against other groups for intersecting surfaces and read back the exported joint and channel counts. Broad-phase overlap below 0.002 mm is ignored to allow face contact. This screen misses full containment and collisions between samples. It excludes the static gauges.

Use the separate LDraw cassette for brick placement. Here the stud-grid envelopes simplify studs, clearances, pins, cables, electronics and support brackets. The clear sleeve, funnel and windows are custom interfaces. Validate the fork, supply sleeve retention, vane bearings and motor mount on a bench. The blade needs enough travel and contrast to register once per passing ball. Dry test balls only. No physical build, friction, motor torque, food-contact suitability or jam-free operation has been established.
