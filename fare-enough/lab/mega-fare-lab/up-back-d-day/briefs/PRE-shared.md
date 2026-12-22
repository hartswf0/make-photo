# Shared preamble
You are one worker on UPBACK D-DAY, a landing game inside Up Back. Repo: hartswf0/make-photo. Lab folder: fare-enough/lab/mega-fare-lab/. All numbers below were measured on 22 Dec 2026 at commit e26ac9b. If yours differ, report the difference before building.

THE GAME IN FOUR SENTENCES
Up Back's crew has already pressed three pails, walked aboard and left the yard by water. D-Day is the arrival. Landing craft carry crew, animals and hybrid salvage machines through surf onto a beach covered in scrap obstacles, while the tide rises. Whatever gets wrecked becomes material: a sunk craft is a breakwater, a crushed obstacle is a ramp.

TONE
What breaks is iron, never a body. The opposition is surf, tide, weight, scrap and thieving animals. There are no human enemies, no real armies, flags, insignia or beach names, and nobody dies. A swamped person floats, swims and comes back cross.

HOST
Start from up-back-cerebro/mountain-build.html (sha256 09781482...). It already has a sloping beach, a pier, an 11 x 16 m craft, a crew that walks aboard, the mutant part system, LDraw parts and co-op. Take the sand and water look from THE SLOPFEEDER (sha256 45e9a030...). Work in a copy under lab folder up-back-d-day/. Never edit a live page.

WHAT IS TRUE TODAY
- Up Back craft: slides along z only. Its deck height is a constant. No heave, pitch, roll, steering or grounding.
- Up Back sea: a vertex-shader wave. Physics cannot read it. Seabed at x = -21 falls from 0.63 m (z 24) to -4.65 m (z 70), so there is enough depth for a real hull.
- SLOPFEEDER craft: position never changes. Roll and pitch are sine functions of the clock. Mean water depth is 0.15 m amidships and 0.08 m at the bow. A real hull of this type draws 0.66 m forward and 0.91 m aft.
- SLOPFEEDER water: a good shallow-water solver on a 13 x 13 m patch, too small for an 11 m boat. It advances 8.8 ms per frame, so it runs at 53% of real time at 60 fps and 26% at 30 fps. Boats and crew never read it; they use a separate formula.
- SLOPFEEDER swell: travels at 41 to 61% of the correct deep-water speed for its wavelengths.
- SLOPFEEDER crew: walk at 1.15 m/s at any depth, ignore dug or built sand, and the lower boot slides about 0.66 m per step.

SHARED CONTRACT (the conductor owns it; ask before changing it)
Units are metres, kilograms, seconds, newtons. Y is up. Up Back's mutant masses are tonnes; convert once, at the boundary.
  sea.sample(x, z)  -> { eta, bed, depth, u, w, nx, ny, nz, foam }    eta is world height of the water surface
  sea.push(x, z, radius, fx, fy, fz)   a body's reaction on the water, in newtons
  sea.solid(id, footprint | null)      a hull or wreck that blocks flow
  ground.sample(x, z) -> { y, nx, ny, nz, wet, pack, friction }
  ground.dig(x, z, radius, dy)         volume is conserved
  bodies: { id, mass, com, inertia, pos, quat, vel, angVel, owner }
  deck.at(x, z, yMax) -> { id, y, vel, normal } | null    a moving floor
  events.emit(type, { pos, impulse, materialA, materialB, id })   sound, look and director listen here
Fixed step 1/60 s. Seeded randomness. No Date.now, performance.now or Math.random inside simulation code.

RULES
1. One sea and one ground. Nothing that floats, wades, foams or makes a splash sound may use its own wave formula.
2. If your feature needs a mechanic the engine lacks, add it to the engine. A test that only measures its own setup is a failure.
3. Edit only the files you own. If another worker's module is not ready, use the stub in stubs/ and say so.
4. Phone first: simulation on top, controls below, no scrolling, portrait and landscape, 56 px targets, drawn icons, no emoji. No buttons along the top.
5. Budget: 33 ms per frame on a phone, with your own share stated in your prompt. If you cannot test on a phone, write "phone: untested".
6. Original designs only. Reference images supply questions about weight, light and motion, never assets.

RETURN
Branch and commit; one playable URL or file with a seed; before and after numbers for your tests; a 10-second clip or 6 stills of the hardest case; one idea you rejected and why; what is still untested. Do not describe unfinished work as done.

