# S1 drive audit

**Hold powered trials.** In [S1.mpd](../ldraw/S1.mpd) the motor floats above two smooth tiles. There are no retaining pins, torque braces or external shaft bearings in this assembly. Even a perfect feed score leaves this mechanical requirement open.

## Geometry checked

The model uses [0.4 mm per LDraw unit](https://library.ldraw.org/documentation/ldraw-file-format/ldraw-file-format-specification). These are nominal CAD measurements. The earlier [cassette guide](../build/Bench.md) describes a separate adjustable fixture.

| Path | What the part geometry shows |
|---|---|
| Motor to cradle | Motor 22169 sits at y = −24 LDU. The two 63864 tile tops sit at y = 16. Clipping the motor faces in [the part library](../ldraw/library.json) to the front and rear tile footprints gives maximum motor-local y of 29 and 39 LDU. That leaves air gaps of 4.4 and 0.4 mm. |
| Head to crank | Axle 3705 spans z = 150.5 to 229.5 LDU. The output face lies at z = 210, so nominal insertion is 7.8 mm. Verify usable engagement with the real socket. |
| Crank to drawer | Two 32449 liftarms connect axle 3705 to eccentric axle 4519. The 60 LDU offset gives a 24 mm radius and a 48 mm stroke. The two 3713 bushes span z = 110 to 150 LDU. Their load acts 24 to 40 mm ahead of the output face. |

## Separate three loads

Let F be the horizontal force at the yoke in newtons, including guide drag, ball contact and moving mass acceleration. The frame should bear the bin weight. A 300-ball fill at an assumed 3 g each weighs 8.83 N. Applying all of it horizontally to the crank would misrepresent the load path.

1. **Shaft torque.** For an ideal 1:1 sliding yoke, x = 24(1 − cos θ) mm. The magnitude of the torque due to F is 24 F |sin θ| mN·m. Include slot friction, losses and rotary inertia separately. At midstroke, 1 N requires 24 mN·m before losses. At dead centre the ideal torque term vanishes while the side force may be high. Check force and pinching independently.
2. **Head bending.** A 1 N transverse load gives a nominal 32 mN·m bending moment at the output face, up to 40 mN·m for contact at the outer edge. The internal bearing location and allowable side load are unknown. Bending and drive torque act on different axes.
3. **Mount reaction.** A torque T in mN·m reacted as a pure couple across the 16 mm column spacing needs T/16 N on each side, one in tension. At 50 mN·m that is 3.13 N per side before direct shear and overhung loads. The present tiles cannot supply that tension. For an illustrative replacement with supports 48 mm apart along the shaft and a transverse force 36 mm beyond the front support, the transverse reactions are 1.75 F and −0.75 F. Recompute for the actual bearing locations.

## Limits and evidence

[LEGO 88013](https://www.lego.com/en-us/product/technic-large-motor-88013) has a position sensor. [Philippe Hurbain's independent Control+ L tests](https://www.philohome.com/motors/motorcomp.htm) measured 88.1 mN·m at 141 rpm on 7.5 V and 198 rpm on 9 V with a regulated supply. These operating points do not establish continuous capacity at the hub's commanded speed, a bearing rating or a jam limit.

[hub.py](../motor/hub.py) requests 180°/s (30 rpm), 720°/s² and 50 mN·m maximum **feedback** torque. [Pybricks 3.6](https://docs.pybricks.com/en/v3.6.0/pupdevices/motor.html) defines that parameter and describes motor.load() as an estimate. A provisional 2× design reserve against 50 mN·m would allow 25 mN·m, or 1.04 N at ideal midstroke. This is a screening choice. It cannot certify the hardware.

## Bench release

* Capture the motor through its mounting holes in a cross-braced frame. Support the output axle near the crank in a coaxial bearing, check pin retention, socket depth and the full sweep. Anchor the hopper independently.
* With power disconnected, gauge drag both ways at empty, partial and full fill. Record force against displacement, including any pinch. Measure displacement of the axle and mount under known side load. Reject contact, separation, permanent movement or binding. Require measured limits for the rebuilt fixture before assigning a structural pass.
* With guards closed, use inert balls and the intended hub at the lowest service battery voltage. Calibrate estimated load against known torque, measure speed, load, current and temperature through repeated cycles and verify stopping on faults. Never infer force near dead centre by dividing by sin θ. Isolate power before clearing.
* Record cup count, return to home and manual clears per request. Require the [physical acceptance run](../build/Bench.md) separately. A particle simulation alone cannot pass these checks.
