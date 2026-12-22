# Upback D-Day: prompt swarm

## Shared preamble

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

## Conductor

You are the conductor. You do not build features. You keep one playable build alive and decide what merges.

FIRST, before any worker starts:
1. Create up-back-d-day/ with separate source modules and one build command that writes a single HTML file playable on a phone.
2. Write the shared contract as code, plus stubs: a flat sea with one travelling wave, a plane-slope beach, a box body and a flat moving deck. Every worker must be able to run alone against the stubs.
3. Make a grey-box landing with no art: one box craft drives in, grounds, drops a ramp, one capsule walks off to a flag. It must be playable from start to finish. If it is dull in grey boxes, stop and report that before spending more.
4. Set up one deterministic headless runner that steps at 1/60 s and saves a state hash. Same seed and inputs must give the same hash.

THEN run the waves:
  Wave 1, in parallel: Sea, Hull, Bodies, Beach.
  Wave 2, after Sea and Hull merge: Landing craft, Beasts, Helm and camera.
  Wave 3, after a full landing works: Director, Light, Sound.

MERGE RULE
A piece merges when its critic, in a fresh context, has run the real build and written PASS with evidence. After each merge replay the grey-box landing. If the landing got worse, revert, even if the piece passed its own tests.

EACH ROUND, tell each builder the single biggest remaining gap, not a list. Keep one progress page showing the current build, the last clip, the failing test and the next decision. Keep the best build so far and return to it if a round makes things worse.

STOP and ask Watson when: the host cannot carry the sea within budget, two workers need the same file, or the landing is still not fun after wave 2.

## Sea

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

SEED: swe.js, a tested starting point. Run "node swe.js" for still water and "node swe.js wave" for surf.

const N=192,dx=.5,g=9.81,S=N*N;let h=new Float32Array(S),hu=new Float32Array(S),hv=new Float32Array(S),h2=new Float32Array(S),u2=new Float32Array(S),v2=new Float32Array(S),B=new Float32Array(S);
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;B[k]=-5+Math.max(0,(i-60)*dx*.09)+(Math.hypot(i-90,j-90)<8?1.5:0);h[k]=Math.max(0,-B[k])}
const still=process.argv[2]!=='wave';if(!still)for(let j=0;j<N;j++)for(let i=5;i<25;i++)h[j*N+i]+=.6;
const V0=h.reduce((a,b)=>a+b,0);
function step(dt){const c=dt/dx;h2.set(h);u2.set(hu);v2.set(hv);
 for(let d=0;d<2;d++){const o=d?N:1;for(let j=0;j<N-d;j++)for(let i=0;i<N-1+d;i++){const a=j*N+i,b=a+o,Bm=Math.max(B[a],B[b]),hl=Math.max(0,B[a]+h[a]-Bm),hr=Math.max(0,B[b]+h[b]-Bm);
 const n=d?hv:hu,t=d?hu:hv,ul=h[a]>1e-3?n[a]/h[a]:0,ur=h[b]>1e-3?n[b]/h[b]:0,tl=h[a]>1e-3?t[a]/h[a]:0,tr=h[b]>1e-3?t[b]/h[b]:0;
 if(hl+hr<1e-6&&h[a]<1e-6&&h[b]<1e-6)continue;
 const s=Math.max(Math.abs(ul)+Math.sqrt(g*hl),Math.abs(ur)+Math.sqrt(g*hr)),f0=.5*(hl*ul+hr*ur-s*(hr-hl)),f1=.5*(hl*ul*ul+hr*ur*ur+.5*g*(hl*hl+hr*hr)-s*(hr*ur-hl*ul)),f2=.5*(hl*ul*tl+hr*ur*tr-s*(hr*tr-hl*tl));
 const N1=d?v2:u2,T1=d?u2:v2;h2[a]-=c*f0;h2[b]+=c*f0;N1[a]-=c*(f1-.5*g*hl*hl);N1[b]+=c*(f1-.5*g*hr*hr);T1[a]-=c*f2;T1[b]+=c*f2}}
 // reflecting outer walls contribute only the balanced pressure, omitted for both sides
 for(let k=0;k<S;k++)if(h2[k]<1e-4){if(h2[k]<0)h2[k]=0;u2[k]=v2[k]=0}
 [h,h2]=[h2,h];[hu,u2]=[u2,hu];[hv,v2]=[v2,hv]}
const n=3600,t0=process.hrtime.bigint();let mx=0;for(let i=0;i<n;i++)step(1/60);const ms=Number(process.hrtime.bigint()-t0)/1e6/n;
for(let k=0;k<S;k++)if(h[k]>.05)mx=Math.max(mx,Math.hypot(hu[k],hv[k])/h[k]);
console.log(still?'still':'wave','ms/step',ms.toFixed(2),'max speed after 60 s',mx.toExponential(2),'volume change',((h.reduce((a,b)=>a+b,0)/V0-1)*100).toFixed(4)+'%','finite',h.every(Number.isFinite));

## Hull

GOAL
A boat with mass, sitting in the water it displaces. A player should feel the load in the turn, the stop and the bow.

BUILD
- Six-degree rigid body. Clip the hull's low-poly collision mesh (60 to 120 triangles) against sea.sample and sum pressure on the wet triangles. Jacques Kerner's two-part "Water interaction model for boats in video games" (Game Developer) describes this and the drag and slamming terms.
- Separate forward, sideways and rotational drag, so the hull tracks and slides.
- Propeller thrust at the stern, below the waterline. It loses bite when it lifts out. Reverse is weak and walks the stern sideways.
- Water inside the hull: a volume that enters over a low side or open ramp, runs to the low end, lowers stability and can be pumped or bailed.
- Push the reaction back through sea.push so the wake is a result, not a decal.
Make three hulls from the same code by changing data only:
  small landing craft: 11.05 x 3.30 m, 8,200 kg empty, draws 0.66 m forward and 0.91 m aft, 9 knots loaded, carries 36 people or 2,700 kg
  wide landing craft: Up Back's existing 11 x 16 m deck, for the 3.58 t rigs, with its mass chosen so it floats at a believable draft
  workboat: a 7 m salvage boat with two outboards and a tow post

TESTS
- Floating draft within 2% of weight / (density x g x waterplane) for a box hull.
- Drop from 1 m: the bounce decays and energy never rises.
- Move 2,000 kg from stern to bow: trim changes in the correct direction and speed falls.
- Raise the load until it capsizes. Predict the height first from metacentric height; be within 15%.
- Set sea.sample to flat water: all rocking must stop. This proves the motion comes from the sea.
BUDGET 2 ms for six hulls on a phone. OWNS hull.js, hulls.json.

## Landing craft

GOAL
Make the 40 seconds of a landing into the best thing in the game. It has five readable moments: line up, ride the wave in, hit the sand, drop the ramp, get off again.

BUILD
- Grounding: hull-to-sand contact with friction and a small plough mark through ground.dig. The bow grounds first because the hull draws less forward. How far up the beach it lands depends on speed, load, tide and which wave it rode.
- Broaching: a craft caught side-on in surf turns, rolls and can fill. The player can save it with throttle and helm.
- Ramp: hinged at the bow, held by two winched chains, with real mass. It falls, slaps the water and rests on whatever is there: sand, water, a wreck or another boat's deck. Dropped too early it scoops water.
- deck.at for the floor and ramp, so people, animals and vehicles ride, slide and walk down it. A departing 3.58 t truck visibly lifts the bow.
- Retraction: unloaded, engine astern, timed with a wave, or towed off by a beast or the workboat. A craft left behind stays in the world as a solid.

TESTS
- Same craft, half and full load, same throttle: the full one grounds measurably farther out.
- Ramp dropped in 0.5 m, 1.2 m and 2 m of water: three different, sensible outcomes with no scripted branch.
- Ten seeded landings with one input trace moved by one second: the results differ because of the waves.
- A truck driven off while the craft rocks: no jitter, no sinking through the deck, no launch into the air.
- A first-time player lands a craft within three tries without instructions.
BUDGET 2 ms. OWNS craft.js, ramp.js.

## Bodies

GOAL
People who walk on this ground, in this water, on this moving deck. Up Back's crew has the right character: chef's hat, skull face, orange pail. Keep the brick build. Fix the walking.

BUILD
- Feet first. Each foot is planted at a world position (or a deck position) and stays there until it lifts. The body moves over it. Flex the knee as the leg swings forward, not while it is planted.
- Speed comes from the ground: slower in soft sand, slower with load, slower with depth. Knee-deep is a wade, waist-deep leans into the flow, past chest height they float and swim.
- Push from moving water. A wave can stagger or topple a person. They get up again.
- Balance on a deck: lean against acceleration, step to recover, brace when the hull hits sand.
- Work: carry a pail with weight, pass a pail down a line, haul a rope, push a stuck vehicle, bail, tamp. Two people carrying one thing share its weight.
- Six named crew who differ in size, pace, load and habit, and who can be told apart from the high camera by silhouette alone.
- 36 or more on the beach. Full motion for the nearest 12, cheaper motion for the rest, no visible switch.

TESTS
- Planted boot moves under 2 cm per step on flat sand, a 15-degree ramp and a rocking deck. Today's SLOPFEEDER crew: about 66 cm.
- Boots stay within 2 cm of the sand, including dug trenches and built walls.
- Speed against depth is a measured curve that falls steadily. Set flow and depth to zero: the slowdown must vanish.
- Walk off a craft, down the ramp, through surf and up the beach with no teleport or pop.
- Show 6 seconds without texture or sound. A viewer can tell who is loaded, who is tired and where the current is.
BUDGET 3 ms. OWNS bodies.js, gait.js, crew.json.

## Beach

GOAL
A beach that holds the history of the landing. After five minutes, someone who missed it can read what happened from the marks.

BUILD
- One heightfield with wetness and packing, using SLOPFEEDER's sand rules: damp sand stands, dry sand slumps, soaked sand flows. Fine detail near the action, coarse elsewhere, one ground.sample.
- Ruts, bow scars, footprints, drag marks and craters. Volume is conserved: what leaves a rut goes to its shoulders. Surf erases marks slowly from the sea upward.
- Bearing strength. A loaded wheel sinks in dry or soaked sand and rides well on damp packed sand. The best route up the beach is something players can see and learn.
- Digging and building that matter: a wall holds water back, a trench drains a pool, scrap plates laid on sand carry a truck.
- Obstacles made of Up Back salvage: welded beam crosses, stakes, tyre stacks, sunken wrecks, a half-buried bus. All are movable bodies with mass, and all can go to the Smasher.
- Four zones a player can tell apart at a glance: surf, wet flat, soft bank, hard track.

TESTS
- Rut volume removed and piled matches within 2%.
- The same truck crosses damp sand and stalls in dry sand. Swap the wetness and the results swap.
- A plate laid over soft sand lets it pass.
- Sand must not look like skin or cake icing. Show three viewers a still with no caption and ask what the material is.
BUDGET 3 ms. OWNS beach.js, obstacles.json.

## Beasts

GOAL
The Upback Salvage hybrids come off the ramp: the tusked half-track wrecker and the crocodile-jawed pickup. Each has one job on the beach that nothing else can do.

BUILD
- Use yard.api.mutant for mass, centre of mass, inertia and wheel loads. Add water: buoyancy, drag, engine flooding depth, loss of tyre grip as the body floats.
- Tusked half-track: tracks for soft sand, crane and winch for hauling craft off the beach. The crane's load can tip it.
- Crocodile pickup: a jaw that grips, lifts and crushes obstacles. Bite point and force matter; the outcome goes to the existing Smasher rules.
- One amphibious machine of your own design, built from yard parts, that floats badly and usefully.
- Rope and chain with real tension, able to tow, snap and drag the puller backwards.
- Animals: a donkey that carries and refuses, a dog that fetches from the water and collides with solid things, and raccoons that steal unattended cargo and build with it. Feed them and they help.

TESTS
- Winch a stranded craft off the sand. Lighten the wrecker by half: it should drag itself instead.
- Drive into deepening water: grip fades, then the machine floats or floods, at a depth you predicted.
- Remove the jaw: the obstacle can no longer be cleared that way. The function must live in the part.
- Raccoons take an unattended crate within two minutes, and leave it when fed. The stolen part keeps its original ID.
BUDGET 3 ms. OWNS beasts.js, rope.js, shore-animals.js.

## Helm and camera

GOAL
One hand steers, the other acts. The picture always shows the contact that matters: bow to sand, wheel to ramp, jaw to iron.

BUILD
- Left thumb: move or steer. Right thumb: one large button that names what it will do now (Throttle, Drop ramp, Tow, Grab, Bail), plus two small ones. The same layout for boat, beast and person. Tap a person, craft or beast to become it.
- Keyboard and gamepad follow the same map. Offer hold-assist and slower steering.
- Main camera: high, long-lens and slightly tilted, like looking at a model on a table. Depth blur is mild and never covers the thing being controlled.
- Two others: a low surf-line camera for the approach, and a ramp camera behind the crew as it falls. Cuts happen on events, never in the middle of an input.
- The horizon stays level. The boat rocks; the camera does not. Reduced motion turns off shake and blur.
- From the high camera, crew carry small portrait tags. Selecting one draws lines to the people and things they are working with. Tags merge when crowded and fade when close.

TESTS
- At 390 x 844 and 844 x 390, nothing overlaps, no text is under 16 px and no target is under 56 px. SLOPFEEDER's 33 buttons are 22 px high or hidden; do not carry them over.
- In 20 seeded landings the point of contact is on screen and uncovered at least 95% of the time.
- One older player and one new player complete board, land, ramp, unload in under four minutes without help.
- Losing touch, focus or tracking never fires an action.
BUDGET 1 ms plus 2 ms for blur. OWNS helm.js, camera.js, tags.js.

## Director

GOAL
Turn working physics into a game people replay. The question every wave: what do we put on this boat, and where do we land it?

THE LANDING
Three waves of craft and one rising tide, about five minutes.
  First wave: low water, long wet beach, every obstacle showing. Few boats, light loads. Clear a lane.
  Second wave: half tide, obstacles just under the surface. Players must remember where they were. Heavy machines.
  Third wave: high water, short beach, biggest surf, everyone else and the cook's griddle.
Goal: get a working yard above the tide line. Score only what is there and usable at the end.

THE IDEA TO PROTECT
Loss becomes ground. A sunk craft calms the water behind it. A crushed obstacle fills a hole. A stranded truck is an anchor. Good players will wreck something on purpose. Let the physics make this true; do not add a bonus for it.

BUILD
- Loading: choose people, beasts and cargo on a real deck, by placing them. Bad trim is visible before departure.
- Landing sites that suit different loads. No site is best at all three tides.
- The crew works without orders, badly but sensibly: rescues floaters, passes pails, digs out wheels. The player intervenes where it matters.
- A persistent beach. The next landing starts on what the last one left.
- Two seats: one at the helm, one on the beach. Both can finish alone.
- An end picture: high camera, tide turning, everything where it finished.

TESTS
- Bots with three strategies (light and fast, heavy and few, sink a breakwater first) each win at least one seed. None wins more than half.
- Freeze the tide: play must get worse. If it does not, the tide is decoration.
- Turn off sea.solid: the breakwater strategy must stop working.
- Five people play twice. At least three start a third run unprompted. Write down what they said.
BUDGET 1 ms. OWNS director.js, scenario.json.

## Light

GOAL
One frame, seen for a second on a phone, says: small machines, big water, early morning.

BUILD
- Overcast base: pearl sky, slate sea, brown wet sand, and safety orange as the only strong colour. SLOPFEEDER's beach is the standard.
- Long low light when the cloud opens. Shadows lie across the sand so ruts and footprints read.
- Wet sand reflects sky and silhouettes, then dulls as it drains. Hulls show a wet band that follows the real waterline.
- Spray, bow splash and wheel spray come from events and stay few and large. No fog of tiny dots.
- A night landing: headlamp cones, dim moon, and surf that glows where it is disturbed. Tyre tracks glow and fade. The glow comes from the sea's foam and flow, not a separate effect.
- Scale cues: grain size, wave size, droplet size and blur must agree, or it will read as a toy bath.
- One quality setting that adapts to frame time.

TESTS
- Compare a still, side by side, with the SLOPFEEDER beach frame and with the night coast frame. A fresh critic names which is stronger and why. Keep going until yours is chosen or the critic can only name taste.
- Turn the picture grey: craft, crew and obstacles are still separable.
- Remove your effects one at a time. Delete any that nobody misses.
BUDGET 8 ms on a phone, all drawing included. OWNS light.js, wet.js, spray.js.

## Sound

GOAL
With eyes closed, a player knows how big the wave is, how loaded the boat is and when the bow has touched.

BUILD
- Everything comes from events.emit and sea.sample. Nothing plays on a timer.
- Surf in three layers driven by real breaking, run-up and drain, placed left to right along the beach.
- Diesel under load: pitch follows revs, roughness follows load, a flutter when the propeller lifts out.
- Impacts from material pair and impulse: hull on sand, ramp on water, chain on steel, brick on brick, pail on deck.
- Inside the hull the sea is muffled and loud with resonance. When the ramp drops, the beach arrives all at once. This is the main moment; protect the quiet before it.
- Crew: breath, effort, short calls. Animals: hungry, friendly, leaving.
- Music only at loading and at the end picture, unless Watson supplies a track.
- Reuse the SLOPFEEDER ledger of Freesound recordings. Check each licence again and keep the credits.

TESTS
- Eyes closed, six clips: listeners identify at least five of surf size, load, grounding, ramp, truck off, engine lifting out.
- Mute the sea's data: the surf sound must stop.
- No sound before a tap. No clipping with 40 events in one second.
BUDGET 1 ms. OWNS sound.js, sound-credits.json.

## Critic

You are a critic on UPBACK D-DAY. You did not build this and you have not seen the builder's explanation. Do not ask for it until step 4.

1. Run the real build with the given seed. Play it by hand for two minutes. Write what you saw, in order, with times.
2. Write your judgment now: what is the single biggest reason this does not yet feel real, or fun? Name the moment it happens.
3. Run the piece's tests. For each one, switch off the claimed cause and run again. If the effect survives, the claim is false. If the effect only exists because of the test setup, write CIRCULAR.
4. Read the builder's return. Try one rival explanation for their best result.
5. Compare one still or clip against the named reference, unlabelled and in random order. Say which is better and why.

In the last swarm six of eleven trials were circular, and critics saw labels and shared scripts before judging. Finish every blind judgment before you open any builder file. Remove variant names and input traces from anything you publish.

VERDICT, one of:
  PASS, with the evidence
  FAIL, with the one gap to fix next
  CIRCULAR, with the setup that causes it
  UNTESTED, with what is missing
Do not soften the verdict and do not list more than one gap. If the build is good, say PASS and stop.