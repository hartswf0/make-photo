# Three stirred gate cartridges

Each variant uses the [L285 metering core](Build.md). A third motor drives a paddle inside the funnel to disturb arches above the throat. Use the [stirred controller](../motor/stirred.md) with its model setting matched to the hardware. Port D has its own rack. A and C retain their gate timing. The [original L285](gates.glb) has no paddle.

| Animated Sand3D model | Funnel slope | Mouth height | Panel face altitude | Paddle travel | Nominal motor target |
|---|---:|---:|---:|---:|---:|
| [L216.glb](L216.glb) | 55° | 123.55 mm | 95.89 mm | 8 mm | 38° |
| [L264.glb](L264.glb) | 65° | 162.95 mm | 130.14 mm | 4 mm | 19° |
| [L192.glb](L192.glb) | 45° | 100.00 mm | 77.78 mm | 4 mm | 19° |

The face altitude is the perpendicular distance between the 18 mm and 128 mm parallel edges of each inner trapezoid. The four panels meet at a square throat 45 mm above the closed lower gate. Height is Z in the source and Y in the GLB. Each 128 × 128 × 112 mm bin sits on uprights matched to the funnel height. The 320 spheres are static fit gauges.

## Follow the drive

Viewed from the front, the extra 24-tooth pinion sits at X = −118 mm, height 78 mm. It drives a rack on a 66 mm pitch line. The carrier is linked to the paddle by an 86.5 mm long, 3 mm diameter rod. Its centerline passes through two guides and a 3.7 mm opening in the sloped panel at height 58 mm. Drill along the horizontal rod axis. Check the opening at both faces of the sloping wall.

The pink paddle measures 3 mm along its travel, 12 mm across and 7 mm high. Its center starts at X = −11 mm. The **D_paddle_X** joint moves toward the throat center by the listed stroke. **D_turn** drives the pinion through the corresponding angle at a nominal 12 mm pitch radius.

The GLB follows three cosine cycles in 2.4 seconds. The paddle reaches maximum insertion at 0.4, 1.2 and 2.0 seconds. The controller approximates those endpoints with profiled moves. Measure actual travel, delays and backlash under load. The motor body, carrier attachment, shaft connection, guides and supports are envelopes. Provide guards, service isolation and an independent physical stop before testing. Use dry inert spheres only.

## Rebuild and audit

Use the [CAD environment](CAD.md). Run from this directory with [variants.py](variants.py), [gates.py](gates.py) and the sibling [machine.py](../sand/machine.py) available.

```sh
python variants.py --audit
python variants.py --model L264 --empty
```

The first command exports all three filled models and checks six channels of 301 keys per model. It samples 101 poses with the static fit gauges excluded. No intersecting mesh surfaces were detected in that screen. The test can miss full containment or contact between samples. It does not establish real drive torque, repeatable dispensing or food-contact suitability.
