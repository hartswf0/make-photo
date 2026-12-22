# UPBACK D-DAY: build contract (read all of this first)

You are one builder in a swarm. Work only in this folder. Edit only the files you own. Do not start other agents. Do not touch git.

## The game
Up Back's salvage crew left the yard by boat. D-Day is the arrival. Landing craft carry crew, animals and hybrid salvage machines through real surf onto a beach covered in scrap obstacles while the tide rises. Whatever gets wrecked becomes material: a sunk craft is a breakwater, a crushed obstacle is a ramp. About five minutes, three waves of craft. Win by getting a working yard above the tide line. It is played on a phone.
Tone: what breaks is iron, never a body. No human enemies, real armies, flags, insignia, beach names or deaths. A swamped person floats, swims and comes back cross. Original designs only. No emoji. No real brand names or logos.
Look: overcast pearl sky, slate sea, brown wet sand, dark iron, and safety orange #f26a1b as the only strong colour. Small machines seen from high up with a long lens, like a model on a table. Brick-built, chunky, studs visible on machines and crew (a style from the user's own earlier builds).

## How it runs
Plain scripts in src/, in the order of src/manifest.json, all hanging off the global `D`. src/core.js is the shared engine: READ IT IN FULL. Three.js r160 is the global THREE. No imports, no network, no external assets: textures come from canvas or DataTexture, sound from Web Audio.
- `node tools/build.mjs [out.html]` writes the single-file game. Use your own output path, e.g. /tmp/<you>.html, so parallel builders do not clash.
- `tools/sim.cjs` runs the physics in Node with no drawing: `const {load}=require('./tools/sim.cjs'); const D=load({query:'?seed=1'})`. Fast. Do most testing here. THREE maths works there; canvas and document do not exist, so guard all drawing with `if(D.scene)` or `if(D.gfx)`.
- `python3 tools/shot.py /tmp/you/name --html /tmp/you.html 'JS' 'JS'` takes phone screenshots of the real build in Chrome with software rendering (slow, one at a time across all builders, so batch snippets and use it sparingly). Then look at the PNG with Read. `D.advance(s)` runs time.
- Fixed step 1/60 s with 4 physics substeps. Same seed and inputs must give the same D.hash(). In simulation code use D.time and a D.makeRng stream, never Date.now, performance.now or Math.random.
- Do not leave background processes running. The machine has 2 cores.
The current files are stubs that already make a playable grey-box landing. Other builders are replacing theirs at the same moment. If another file breaks mid-edit, copy src to your own temp folder and carry on against the stub. Write your file in one go when it works rather than leaving it half-edited. Write readable code with short comments on why, not minified.

## World
Metres, kg, seconds, newtons. Y up. Land is -z, sea is +z, x runs along the shore. Body-local +Z is forward, +X is its left. Yaw PI faces the land.
Solved area x -48..48, z -30..66. `D.beachProfile(x,z)` gives four zones: hard track z<-24 (y 2.4), soft bank -24..-16, wet flat -16..20 (slope 1:20, y 0.9 to -0.9), surf and offshore 20..66 (to -5 m). Offshore beyond 66 keeps deepening to -9 m; craft start near z = 95.
Tide: D.sea.level goes from -0.6 (low, waterline near z 14) to +0.9 (high, near z -16).

## Interfaces (names are fixed; you may add, not rename)
SEA  sea.js
 D.sea.level, D.sea.setTide(y)
 D.sea.sample(x,z,out?) -> {eta,bed,depth,u,w,nx,ny,nz,foam}. eta = world height of the surface (equals bed when dry), u,w = flow velocity in x,z. Works everywhere, including outside the solved area. Must be cheap: hundreds of calls per step.
 D.sea.push(x,z,radius,fx,fy,fz)  force in newtons applied TO the water (the reaction to what the water did to a body)
 D.sea.solid(id,{x,z,yaw,hx,hz,top,bottom}|null)  an oriented box that blocks flow; hx,hz half sizes
 D.sea.field = {N:192,dx:.5,x0:-48,z0:-30,h,hu,hv,B,foam} Float32Arrays, index j*N+i, cell centre x0+(i+.5)dx, z0+(j+.5)dx
GROUND  beach.js
 D.beachProfile(x,z) undug shape. D.ground.sample(x,z,out?) -> {y,nx,ny,nz,wet,pack,friction} works everywhere, cheap
 D.ground.dig(x,z,r,dy) moves sand; dy<0 digs and the volume goes to the rim. D.ground.press(x,z,r,load) packs and ruts under a load in pascals, returns sink depth
 D.ground.field = {N:384,dx:.25,x0:-48,z0:-30,y,wet,pack,version} (384 x 384)
PROPS  props.js
 D.makeObstacle(kind,{x,z,yaw}) -> Body, kept in D.obstacles. Kinds: 'cross' (welded beam crosses), 'stake', 'tyres', 'bus' (half-buried bus), 'wreck'
 D.makeCargo(kind,{x,y,z}) -> Body, kept in D.cargo. Kinds: 'pail','crate','plate' (sand track plate 1.2x3 m),'generator','griddle','drum'. body.kind='cargo', body.cargo=kind, body.held=null|holder
HULL AND CRAFT  hull.js, craft.js
 D.hull.forces(body,hullDef)
 D.makeCraft({size:'small'|'wide'|'work',x,z,yaw,name}) -> entity {kind:'craft',size,body,ramp 0 up..1 down,rampGoal,throttle,steer,flood (m3),aground,sunk,order,deck()}, kept in D.crafts
 craft.order={x}|{home:true}|null: autopilot used by auto(dt): sail to landing site x, beach, drop ramp, wait until empty, back off, go home
 craft.place(bodyOrPerson,lx,lz) puts something standing on the deck at local x,z. craft.rampFoot() -> world point just beyond the ramp tip. craft.aboard() -> list of people/beasts/cargo standing on it
CREW  bodies.js
 D.makePerson({name,look,x,y,z}) -> entity {kind:'person',mass,pos (feet),vel,yaw,state,carry,task,afloat}, kept in D.people
 person.give(task). Tasks: {type:'go',x,z}, {type:'board',craft}, {type:'carry',body,to:{x,z}}, {type:'push',body,dir}, {type:'haul',rope}, {type:'bail',craft}, {type:'dig',x,z}, {type:'feed',animal}, null (acts on its own sensibly)
ROPE, BEASTS, ANIMALS  rope.js, beasts.js, animals.js
 D.makeRope({a,la,b,lb,length,strength}) -> {a,b,length,tension,reel(metresPerSec),cut(),snapped}; a or b may be a Body or a person; la, lb local points. kept in D.ropes
 D.makeBeast('tusk'|'croc'|'duck',{x,y,z,yaw}) -> entity {kind:'beast',body,...}, kept in D.beasts
 D.makeAnimal('donkey'|'dog'|'raccoon',{x,z}) -> entity {kind:'animal',fed,...}, kept in D.animals
VIEW  view.js, sea-view.js, spray.js: D.scene, D.camera, D.renderer, D.sun, D.render(), D.look (see file), D.spray.burst(x,y,z,vx,vy,vz,count,size)
HELM AND CAMERA  helm.js, camera.js, style.css. DIRECTOR director.js. SOUND sound.js.
Moving floors: register with D.deck.add(fn). Anything standing on or driving over a deck must push its weight into the returned body. Craft sides are body.walls; use D.hitWalls for round things such as feet.
Entities, control(ctl,dt), auto(dt), verbs(): see the comments in core.js. ctl.steer -1..1 (positive = right as the player sees it when moving forward), ctl.throttle -1..1. For a person or animal, ctl is a direction in the picture: steer = right, throttle = away toward land. verbs() returns at most three, label of one or two words naming what will happen now.

## Events to emit: D.events.emit(type,{pos:{x,y,z},impulse,...})
hit {impulse,materialA,materialB} (core), splash {impulse,size}, breaker {pos,size}, foot {wet,hard,load}, aground {speed,mass}, ramp {what:'release'|'slap'|'land'|'raise'}, engine (none; sound reads craft.rpm 0..1, craft.load 0..1, craft.airborne), topple, swim, stand, grab, drop, bail, dig, snap, winch, bite, crush, steal, fed, bray, bark, sunk, capsize, landed, win, lose, select, say {entity,text}

## Budget
Whole game 33 ms per frame on a mid-range phone, which is roughly 3 to 4 times slower than this machine per core. Share, on THIS machine in Node, per 1/60 step: sea 1.8 ms, hulls and craft 0.5, beach 0.4, crew 0.5, beasts and ropes 0.5. Drawing under 150 draw calls and 350k triangles in total: merge geometry, use InstancedMesh, vertex colours.

## Honesty
A test that only measures its own setup is a failure. For each claimed effect, switch the cause off and show the effect goes away. Say what is untested. Never describe unfinished work as done.

## Return (under 350 words)
What works, numbers from your tests, what other builders must know (exact names), one idea rejected and why, what is untested or weak.
