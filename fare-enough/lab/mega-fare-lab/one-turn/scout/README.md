# Relay · reproducible bench

[Regular and X-ray](./) · [Hopper replay](./#tests) · [Evidence](./#sources) · [Dispatch](Leonidas-Relay.md)

**HOLD.** The bulk bin, ideal flight controller and two-stop rail are separate experiments. No assembly here can vend under motor power as supplied. The original One Turn motor and firmware do not drive this study. No food-contact approval, load rating, radio validation or physical test is implied.

## Rebuild

In a fresh extraction of [One-Turn.zip](../One-Turn.zip) use Node 24, npm and Python 3. Run from One-Turn. The test generators replace results in the copy. No LLM keys are needed to rerun the mechanical experiments.

```sh
npm ci
cd scout
node canopy.mjs
node breed.mjs
node buffer.mjs
node link.mjs
node drop.mjs
node stage.mjs
node verify.mjs
cd ..
python3 -m http.server 8000
```

Open http://localhost:8000/scout/ with WebGL 2. The viewer plays recorded trajectories with 30 Hz samples. The engine steps at 360 or 720 Hz. The main views offer the five replay files, the MPD for the selected fixture and a downloadable prompt. The hopper comparison shows the full depth projected onto a section. It deliberately draws contact boundaries. The rail renderer resolves official LDraw library faces via [the cache and license](../ldraw/parts.html).

## Bulk support

[canopy.mjs](canopy.mjs) imports the 72 mm throat fixture from [grains.mjs](../flow/grains.mjs). Each sphere is 18.5 mm, 3 g. A 300-ball charge weighs 8.829 N. Elevated guide walls retain the initial pour. The 136 mm square bin converges through a stepped slope to a 72 mm square throat. A 3.2 mm rigid two-panel roof reaches almost the full depth. Panels tilt 40° from horizontal. Width is horizontal span. Rise is eave center height above the shoulder. Roof and bottom plate reactions integrate signed vertical normal impulses, excluding tangential forces. Side walls also support load. Report averages over the last 0.5 s of a 1.5 s fill period. Peak is a single-step bottom reaction including impacts, sensitive to stiffness and solver step. No angular compliance or sleeping-load correction is fitted.

Remove the bottom plate instantly and measure **free discharge**. Count centers crossing y < 15 mm. End after 0.65 s of no crossings, full clearance or 5 s. Residual stock at timeout may still move later. This test does not model opening a loaded shutter. In [canopy.json](canopy.json) the original three shapes use four cases per quantity (300, 40, 6 balls) with two seeds and two friction settings. The second wave sweeps 12 variants from the low-load parent, scoring full bins only. Rank by total residuals, mean bottom force and peak bottom force. Recheck the bare control and best roof at all three quantities on fresh seeds. Total 36 + 48 + 24 trials. The other 13 geometries have no fresh-seed comparison. The 80 mm roof at 12 mm rise leaves 28 mm on either side in plan and trapped 1,007 of 1,200 across the original four fills. The 56 mm by 28 mm roof stranded one ball in the fresh 1,200. The open control cleared all four fresh fills. Neither experiment qualifies a meter.

## Evolution

Files a, b, c are the three independent language-model submissions. Files aa, bb, cc are language-model rewrites after the first 54 request outcomes. These six inputs are frozen. [breed.mjs](breed.mjs) runs the actual Rapier tournaments. Generations 2–5 produce 24 new specs by seeded tournament and scripted changes to tilt, timing, tip height or crossover, inheriting or resampling a mutation operator. P in the scripted rounds encodes pitch / degrees / gap / thin flag / lag in seconds. The generator uses structured fields rather than executing the prose with an LLM. This tests the emitted designs. It cannot establish that a prompt generalizes to new models. The longer [dispatch order](Leonidas-Relay.md) specifies how to make that comparison.

Every unit saw the same six three-request packs. All delivered 18 singles. Force and timing changed the ranking. A preliminary run led to a minimum 40 ms closed dwell requirement. The final protocol uses different withheld seeds. The full ranking is in breed.mjs and the Trials tab. Unit 28 uses 14°, a 24 mm lane, 24 mm pitch, 3.2 mm blade and a 17.6 mm rear tip above deck. The 24 fresh short packs vary mass, friction, diameter and integration rate. The 16 and 25 mm transfer packs reuse the first 12 conditions with altered mass and diameter. The oversized unadapted case fails before stepping. The small unadapted replay actually releases three.

## Handoff and loads

[cassette.mjs](cassette.mjs) uses simplified contact volumes for a smooth rail and prescribed stop positions. Gate lift proxy sums the absolute vertical normal component plus a friction allowance per contact. It is sensitive to interpenetration and omits drive dynamics. The calculator uses pinion force × pitch radius, divided by reduction and efficiency for motor torque. The case couple is motor torque divided by mount spacing. Pinion bending is force × overhang. These are separate loads. For validation measure real torque, overhung reaction, bearing forces, gear separating forces, retention and bracket motion. [Original motor audit](../flow/drive.md).

The preloaded test uses a continuous ceiling except for gate slots. The drop trials use roof straps. The MPDs show nominal straps and vertical loose rear tiles. They need a carrier, lateral guides, running clearance, travel stops, drive and supports. Slider heights and slope are applied in the viewer. The static MPDs are local neutral subassemblies. [rail.py](rail.py) checks occupancy, nominal stud adjacency and tile mesh bounds. None amounts to joint strength or operating clearance validation.

[link.mjs](link.mjs) varies ideal floor placement. [drop.mjs](drop.mjs) starts empty and releases spheres 36 mm above the lane, 100 mm upstream. At most two flights plus queued balls combined. Launch spacing ≥250 ms, nominal transit 700 ms. Three continuous 300-request runs share a seed and differ in diameter, mass and friction. The late 1.4 s arrival fails startup. The source is timed and the detector removes a ball at x ≥ 40 mm. No bulk pickup or physical cup is in that simulation. The three runs do not estimate a field failure probability.

[buffer.mjs](buffer.mjs) compares three discrete-event controllers against eight service cases and nine injected faults each. It assumes a reference cup count and idealized mechanics. The fault log contains early and late events. The reserved policy diagnosed all nine, including a delivered pair, and starved in the slow service scenario. For the next build test a step over a rim with blocked return and coast, then feed the measured arrival distribution into the rail. The release condition remains one verified cup delivery, home and reload per command under full, partial and last-item loads with no intervention.
