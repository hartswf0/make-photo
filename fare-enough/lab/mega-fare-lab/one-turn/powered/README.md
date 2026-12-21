# One Turn • Powered 300

[Watch Rise](./) · [Watch Wheel](./?wheel) · [Both models and source](Powered.zip)

Two digital test stands for 18.5 mm spheres. Drag to orbit. Pinch or scroll to inspect. Select a close-up, then toggle X-ray to bring the supporting frame back. The time slider scrubs recorded 3D contact simulations. Both use prescribed actuator positions. Part counts include electrical plugs. Flexible cables are illustrative meshes. The viewer uses LDraw geometry with simplified edges and hidden detail on rectangular stock. The MPDs retain native library references.

## Rise · 1,911 references

[Assembly](rise/Rise-Bench.mpd) · [Inventory](rise/Rise-Bench.csv) · [Motion](rise/motion.json) · [Gate fixture](release/README.md) · [Trials](sim/notes.md) · [Watch the rejected run](./?stop)

A 21980 turns an 8T pinion and 24T gear. Four paired crank arms on a common shaft carry rollers in two opposed sets of slots. Five treads travel 32 mm on a 16 mm pitch. The first tread lost its former extra 4 mm of travel so all five can use the same crank radius. A 26912 faces a phase flag. Two 26913 motors operate separate racks over the delivery lane. Two 28738 hubs split the lift and sensor from the gate motors. The front rack takes 270 ms each way, about 141 rpm peak, down from 211. The earlier 7.5 V loaded reference was 126 rpm. Confirm actual speed and stop positions before trying to synchronize the drives.

The original faster timing recorded 300 single catches apiece at 18.2, 18.5 and 18.8 mm. With the slower gates, trial 23 at 240 Hz and 12 iterations and trial 22 at 360 Hz and 8 iterations each recorded 300 distinct catches from the same 18.5 mm fill. Trial 21 at 240 Hz and 8 iterations stopped after 66 with 1.0486 mm numerical overlap at the right wall. This flags solver sensitivity. It cannot identify a physical jam. The viewer defaults to trial 23. A catch requires settling, then the simulator removes the ball from the cup. Queue, cup and staging sensors are idealized.

The fixed-body and moving-envelope screen in fit.py checked 1,838 bodies with exclusions for shafts, pins, co-moving members and the separately checked gate. The [crank mesh check](rise/mesh.json) sampled 180 positions and the [gate check](release/audit.json) sampled 81. The gate file records the original timing. The new timing uses the same travel. Check shaft insertion depths and gear engagement in person. The bed uses hinged trestles. The hopper, tray, guides, bridge and lane have supports, but several contacts are off the stud grid or rest on tiles or stud tips. Those joints require positive fastening and running clearance. No full clutch or load-path verification has been performed.

### Drive hold

[Current estimate](check/current.json) · [Assumptions](check/current.mjs) · [Motor data and older heavy-tread screen](check/notes.md)

The inventory estimate gives 263 g and 183 g per moving bank. Several individual masses are assumptions. At 70% efficiency, 40.8 mN·m input and 3:1 reduction, the reference output is 85.7 mN·m. With 1 N total slide drag and 0.25 s acceleration the single-bank scenarios require 66 to 78 mN·m. Summing both banks at simultaneous peak contact gives 99 to 123 mN·m. This is a stress case, not a measured torque trace. The corresponding 24T tangential mesh loads reach 10.3 to 12.8 N. The simplified reaction couple at 16 mm pin spacing requires about 2.9 to 3.7 N per side, apart from gear forces. Weigh and balance the banks, instrument the shaft and gauge deflection at the motor face before loading. Measure drag and rerun the calculation with those values.

## Wheel · 3,600 references

[Assembly](wheel/Wheel.mpd) · [Inventory](wheel/Wheel.csv) · [Drive sweep](wheel/notes.md) · [Full-bin start](wheel/short.json) · [Small fill](wheel/small.json) · [Earlier geometry replay](./?wheel&prior)

Two 8T to 40T stages couple the pinned 21980 to a keyed 24-pocket disc. A separate 28738 sits on a shelf. The new bed tilt is 25.017°. The revised contact model uses a closed, tiled center and a rim underside 16 mm above the bed. At 360 Hz and 2.15 s per step it delivered 40/40 from a small fill. From a 300-ball fill it delivered all six requested balls in twelve indexes. The first took 14.93 s from request through settling. The default replay shows exactly that test. The optional 300-catch trace used an earlier rim 1.4 mm lower and 0.42 s steps. It does not qualify the current design.

The eased motion calls for 83 rpm peak at the motor. Full-bin particle contacts produced 541 mN·m peak net normal moment. A conservative sum including possible sliding friction reached 1,403 mN·m, above the 714 mN·m reference at 70% total efficiency. Neither includes measured disc inertia, bearing drag, shaft flex or wear. The wheel simulator applies its overlap screen to rotor contacts. It assumes perfect detection, withdrawal and the ability to seek the next loaded pocket. A 21980 alone cannot count steps.

## Before powering

These are CAD and simulation studies. Neither has been built. No compatible phone firmware, synchronized motor control, actual load test or food-contact qualification is included. The smaller Index 01 controller uses different geometry and timing. Do not run it on these assemblies.

1. Verify stud engagement, bracing, under-bed clearances, guides, rack retention, end stops, full shaft insertion, lead slack and guards. Hand-cycle disconnected drives through their full travel. Secure every resting joint before loading.
2. Instrument the shafts and mounts, fit independent staging and receipt sensors, and verify a fail-closed stop on loss of position, timeout, excess load or a second crossing. Check power drop and stopping distance.
3. On a guarded fixture, try 6, 40, then 300 inert spheres. For every request record exactly one exit and one settled receipt, with no unscheduled exits. Retain failed trials. Verify the last ball and repeat with low power and different fills.

## Reproduce

Serve the extracted One-Turn directory with Python's HTTP server and open /powered/. The viewer has no build step. For the simulations use npm ci in One-Turn, then run the commands in sim/notes.md from powered/sim. In powered/wheel run node test.mjs short and node test.mjs small. In powered/check run node current.mjs. The optional inputs are guide drag in N, efficiency, reference torque in mN·m and acceleration time in seconds.

For CAD generation install Python, NumPy and python-fcl. Set LDRAW_ZIP to the absolute path of an official complete.zip. Run the following from powered.

```sh
(cd wheel && python check.py)
python rise/make.py
python cords.py
python bake.py
node cache.mjs
python fit.py
python lift_check.py
(cd wheel && python sweep.py)
(cd release && python verify.py)
```

Part authors and source headers are in library.json. See the accompanying LDraw contributor agreements and licenses in ldraw, and Three.js and Rapier licenses in vendor.
