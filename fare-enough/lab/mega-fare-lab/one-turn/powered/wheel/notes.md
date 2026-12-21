# Powered 24 · inclined wheel

[Wheel.mpd](Wheel.mpd) · [Inventory](Wheel.csv) · [Axes and cable](motion.json) · [Sweep](sweep.json)

The study has 3,600 LDraw part references. The drive cage sits between the bed and the lower truss. Rotate underneath to see the motor face and both gear pairs. The MPD uses the original rotor’s local coordinates. Mount the assembly at arctan(7/15) ≈ 25.017° with the discharge high. The two foot edges differ by 392 LDU over 840 LDU of run.

## Mechanical chain

- The 21980 motor faces two 32316 beams. Two 2780 pins couple the housing to the beams. Four more pins couple the beams to 2444 plates in the cage. The 28738 hub sits on a separate lower shelf. The proposed cable centerline is about 127 mm before slack and bends. Check actual lead length, bend radius and strain relief. The cable route lives in motion.json.
- The first 8-tooth pinion drives a 40-tooth gear at y = 103 LDU. The same shaft carries the next pinion at y = 63 LDU. Both meshes use 60 LDU center distance. Shaft axes are parallel to local +Y. An ideal 15° output step needs 375° motor motion. The 25-fold ratio implies 29.1 rpm mean motor speed over 2.15 s, before accounting for any dwell. Motor speed under load remains unmeasured.
- A 3737 shaft transmits torque to two keyed 4032a plates. A 32001 bridge reaches two diametrically opposed 87580 jumpers. This joint, the tiled bed and the Technic plate bearing holes require physical tests for torque, drag and wear. The large disc has no modeled elastic deformation or proven thrust support.
- Fourteen rim pillars land on center-stud jumpers outside the rotor. The 50-stud bed retains its 4 × 4 opening. The receiver retains the earlier envelope, with its tiled floor limited to the interior so its walls have studded support.

## What was checked

Running check.py regenerates the design with Python, NumPy, the sibling geometry helpers, the earlier rotor MPD and the official complete.zip selected by LDRAW_ZIP. A nominal footprint graph joins the 2,877 stationary studded parts and separately the 701 disc layers. The remaining 22 references represent the drive, mount and plug interfaces. The graph tests adjacent footprints and smooth surface exclusions. It cannot measure clutch or certify all individual stud engagements.

Running sweep.py with python-fcl and the shared baked faces samples 720 output angles in 0.5° increments. It checks the drivetrain, mount and journals against one another. The moving contacts found were coaxial shaft, bore and motor interfaces. No sampled tooth interpenetration was detected. The test cannot establish backlash or strength. The rotating wheel's farthest corner sweeps a radius of 23.377 studs. The nearest pillar face is at 23.5 studs, leaving about 0.98 mm nominal clearance. The rotor has 0.4 mm to the bed and 2.8 mm to the rim.

The earlier particle trace used a rim underside 1.4 mm closer to the disc and simplified center details. This MPD changes those features and adds a physical drive. A replay cannot qualify the revised mechanism. Inspect the center bridge, free travel, motor torque, shaft deflection, catches and rail support before any powered trial. Use a guarded bench with inert test spheres. This assembly has no independent pocket or cup sensor.
