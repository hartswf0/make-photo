# Sea
GOAL
Build one sea that boats, people, sand, foam and sound all read. Swell arrives from offshore, steepens, breaks, runs up the beach and drains back. A hull or a wreck changes it.

START FROM
The solver idea in SLOPFEEDER is sound (hydrostatic reconstruction, wet and dry cells, groundwater). Its scale is wrong. At 5 cm cells it needs steps under 4.5 ms and covers 13 m. At 0.5 m cells a 96 x 96 m sea takes one step per 1/60 s. The seed at the end of this prompt did that in 1.5 to 1.8 ms per step on one server CPU core, kept still water still for 60 s (2e-14 m/s) and conserved volume. Phone speed is unmeasured. Running it on the CPU means physics can read it with no GPU readback; upload it as a texture for drawing.

BUILD
- The coarse solver as the only authority for eta, depth and flow near shore.
- Offshore swell as a sum of waves with correct speed, omega^2 = g k tanh(k h), feeding the solver's seaward edge. No visible seam.
- Breaking where the wave is too tall for the depth, producing foam that moves with the water.
- Two-way coupling: sea.push makes wakes, sea.solid makes calm water behind a wreck.
- Fine ripples and foam lace in the shader only, always driven by the solver's flow. SLOPFEEDER's lace is the look to keep.
- A tide that raises the whole level by 1.5 m over a five-minute landing.
Read Sierra Water (patch.gg/rehan/sierra-water, MIT code) for how one field can drive bed, hull and shading. Credit anything you reuse.

TESTS
- Still tank over an uneven bed, 60 s: speed under 1 mm/s, volume change under 0.1%.
- A 10 m wave in 5 m of water: measured speed within 5% of theory.
- 10 s of simulation takes 10 s of play at 60, 30 and 20 fps.
- Put a wreck across the surf. Wave height behind it drops by at least 30%. Remove the wreck and the drop must vanish.
- No blow-up in 10 minutes of the largest surf with six hulls.
BUDGET 6 ms on a phone. OWNS sea.js, sea-shader.js.

