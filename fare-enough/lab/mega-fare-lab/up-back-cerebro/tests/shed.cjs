// LEONIDAS · ?shed minute test for mountain-build.html.
// ═══ ROUND 1 (superseded by round 2 below; kept as written) ═══
//
// Predictions, written BEFORE the first run of this file. Disclosure: while building I ran
// one development scenario (press bay pulled toward the press, left wing, rig 2.85 m/s):
// break 0.678 s after the catch, roof centroid x = -18.71 ("neither", 0.24 m short of the
// press mouth edge x = -18.95). After that run I moved the truck east (so a rig can reach
// the lane bay from the east) and set the lane's west edge to the lane bay's drip line + 5 cm
// (x = -12.1). The shed, brace forces, link, impulse and roof model were not changed.
//
//   Geometry: braced wall z = 11.0, eave top y = 3.241, rig (Wrecker, w 2.4 m) at z = 13.4 ->
//   rig side 1.2 m from the brace plane. Axle reach past the side ~2.24 m (straight end out).
//   Bent end: 13 deg over 0.9 m; geometric shortening 0.023 m; reach lost in a side slot
//   (box-aligned) 0.038 m.
//
// P1 catch: over every logged brace pass, caught <=> overlap > 0, no exceptions.
//   a) left wing, straight end outboard, gap 1.2 m, heading west  -> catch, overlap ~ +1.0 m.
//   b) gap set midway between the measured straight-end and bent-end reach:
//      left wing heading west (straight out)  -> catch, overlap ~ +0.019 m;
//      right wing heading east (bent end out)  -> miss,  overlap ~ -0.019 m, cause "bent end".
//   c) right wing heading west (axle points away from the shed) -> miss, overlap < -3 m,
//      cause "axle on the far side".
// P2 roof (rig cruise 2.5 m/s, gap 1.2 m). Impulse J = Fbreak * 0.06 s on a 150 kg panel.
//   1. lane bay -> toward lane (east, right wing): ROAD. Centroid x ~ -11.65 +- 0.4
//      (v0 2.6 m/s off the inner eave, ~0.73 s fall, little slide after a flat landing).
//   2. lane bay -> toward press (west, left wing): NEITHER. The panel jams against the
//      standing press-bay roof (2 cm gap), swings down on its lane side about the inner eave
//      and lands inside its own footprint: centroid x in [-14.5, -12.5].
//   3. press bay -> toward press (west, left wing): the "may" case. NEITHER, centroid
//      x = -18.71 +- 0.05 (the development run above; it misses the mouth).
//   4. press bay -> toward lane (east, right wing): NEITHER, mirror of 2: x in [-17.4, -15.4].
// P3 break time t ~ Fbreak/(k v), press bay 8000 N, k 4000 N/m:
//   v 1.5 m/s -> 1.333 s;  v 3.0 m/s -> 0.667 s. Measured shorter by about c/k = 0.0625 s
//   (damping), |relative error| <= 12 % at both speeds.
// P4 identity: federal id, mass 310 kg, 7 scratches (same hash, 7 strips on the mesh) and
//   bend 13 deg are equal at start, pull, pin, catch, unhook and fit (run A) and at start,
//   pull, pin, catch, unhook and press (run B: the brick reports the axle's federal id).
// P5 carrier: in case 1 the carrier holds short of the first piece in its path with a
//   clearance in [0.30, 0.40] m (stop margin 0.35 m); the blocking piece is the lane bay's
//   outer eave (toppled east to x ~ -9.6). In cases 2-4 it arrives at 33.4 s +- 0.02 s
//   (start 15 s, 18.4 m at 1.0 m/s).
// Regression: no flag -> refuse truck v at 1..6 s equal to leonidas/runs/sled/regression.json;
//   tests/sled.cjs --no-takes CSVs byte-identical (checked by `--sled-baseline=<dir>`);
//   cold load and yard.reset() with zero page errors on ?shed and ?animal=Raccoon&studs&parts.
// Touch: one full case with real touch events (CDP) on the real controls: GRAB, Drive pad,
//   Mount -> Left wing, Drive pad (press-bay catch and roof), Build -> Detach, tap the axle on
//   the canvas, Pass -> Smasher; the brick carries the axle's id, mass, scratches and bend.
//
// Post-run note (added after running; the predictions above are unchanged):
//   Run 1 failed P2 cases 2-4 and the reset check. Cause: a landed roof overwrote its own
//   home pose, so reset put it back where it had landed and later cases started from there.
//   Fixed (pieces keep home0/rot0). Run 2: everything passes, P2 centroids -11.59, -13.86,
//   -18.71, -15.95. The press "may" case misses the press mouth by 0.25 m. P3 sign was wrong
//   at 1.5 m/s: the break came 9 % late, not early. The 12 % bound still held.
//
//
// ═══ ROUND 2 (after the Critic's FAIL). Predictions written BEFORE the first run of this file in
// its round-2 form. The round-1 predictions and post-run note above are unchanged.
// Model changes: a catch needs overlap > 0 AND the straight hub outboard (the bent hub face slides
// off the diagonal); Build → "Flip axle end" turns the pinned axle end for end; no fixed impulse:
// at the break the brace load drops to zero, the hook seats unstretched on the roof's rafter end
// and the rig's own motion loads the same spring-damper until it is slack 0.15 s, the roof tilts
// 30° or the tension passes 12 kN; the truck moved north to (-6.6, 17.2) so the rig can reverse
// east along the wall.
// Disclosure, development runs seen before writing this (scratch probes, not this file):
//   placed rig, yaw 0, 0.5 s follow-through: press->press x = -17.04 (1 m/s), -18.86 (2), -19.74
//   (2.5), -20.70 (3), -21.92 (3.5), -23.14 (4), -26.29 (5), -23.27 (6); lane->lane -13.38 (1),
//   -10.69..-11.19 "lane" (2..6); press->lane -14.8..-15.7; lane->press -14.3..-15.1.
//   Break times, press bay 8 kN: 2.456 (1), 1.022 (2), 0.633 (3), 0.456 (4), 0.344 (5), 0.267 (6) s;
//   lane bay 6.5 kN: 1.878, 0.800, 0.489, 0.344, 0.267, 0.211 s. Driven (no pose writes): road case
//   lane roof -10.18 "lane"; press case -21.03 "pressMouth", then fed.
//
// P1 hook rule: over every logged pass, caught <=> (overlap > 0 AND straight end out).
//   a) driven: pull, back up to x -13.6, Left wing (straight out), forward west 3 m/s -> catch,
//      overlap ~ +1.0 m (normal driving line z 13.4, gap ~ 1.2 m).
//   b) identical to a) plus Build -> Flip axle end -> miss "bent end out", overlap ~ +0.98 (> 0).
//   c) identical to a) but Right wing (axle on the far side) -> miss, overlap < -3 m.
//   d) placed, straight end out, gap 2.6 m -> miss "short", overlap ~ -0.4 m.
// P2 sweep: placed rig at speed v, heading +-pi/2 plus d in {-8, 0, +8} deg; hold v until 0.5 s
//   after the break, then brake. v in {1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6} m/s.
//   press->press: v <= 2 -> miss ("neither", short of x -18.95); 2.5 <= v <= 6 -> "pressMouth", then
//     fed by the press's own rule. Reasonable pull = 2.5-6 m/s. The "may" is the 2 / 2.5 m/s
//     boundary; at d = +-8 deg one of those two cells may flip. Centroid moves west with v from 1
//     to 5 m/s at every d (monotone); no adjacent-speed step larger than 3.5 m.
//   lane->lane: v <= 1.5 -> "neither" (short of the road edge x -12.1); v >= 2 -> "lane" (road).
//   press->lane and lane->press: "neither" for every v and d (the panel meets the standing
//     neighbour roof and drops by the shared posts), centroid x in [-16.8, -14.0].
//   Continuity: press->press centroids at d = -8 and +8 deg differ by <= 1.5 m at the same v.
// P3 break time. Round-1 formula F/(kv) misfit (Critic): +22.8 % at 1 m/s, -30 % at 9 m/s; it left
//   out the damper. Refit: t = F/(k v) - c/k (k 4000 N/m, c 250 N s/m). Predicted: for v >= 2 m/s
//   measured t within [-8 %, +12 %] of the refit; for v < 2 m/s later, by +5 % to +40 % (the link
//   yaws the rig, so the hardpoint leaves the pull line). v in {1, 1.25, 1.5, 2, 3, 5, 8, 9} m/s,
//   press bay (8 kN, Left wing west) and lane bay (6.5 kN, Right wing flipped, east).
// P4 identity, two driven runs with zero pose writes after start. Run A: pull, pin, catch (press
//   bay), unhook, back to the carrier, fit. Run B: same through unhook, then Pass -> Smasher.
//   id, mass 310 kg, 7 scratches (7 on the mesh, same hash), bend 13 deg equal at every stage.
//   Brick mass rule "press keeps mass, changes shape": brick 310 kg, logged beside the default rule.
// P5 carrier: driven road case -> holds short, clearance in [0.30, 0.40] m, first piece in its path
//   "Lane bay roof"; driven press case -> arrives at 33.4 +- 0.02 s.
// Messages: shed messages and tap-inspect text show in #feedback (visible at 390x844 and 1280x720);
//   tapping a brace, a post, a standing roof, the axle and the carrier socket names it with ID, mass,
//   scratches and bend. New tide (Yard menu) under ?shed restarts the minute (no pails intro), and
//   resetPlay, yard.reset and New tide all restore the cold state exactly.
// Regression: as round 1 (no-flag speeds, sled CSVs byte-identical, zero errors on both URLs).
//
// Round-2 post-run note (added after the run; the predictions above are unchanged). 3 misses:
//   - Heading: press->press centroids at -8 vs +8 deg differ by up to 1.67 m (5 m/s), not <= 1.5.
//     At 6 m/s yaw 0 lands at -29.67 against -23.2 / -23.3 at +-8 deg: the hook lets go by slack
//     at yaw 0 and by roof tilt at +-8 deg, so the outcome splits there. (Still "pressMouth".)
//   - press->lane at 1 m/s, +8 deg: caught but never broke within the 10 s window (26/27 in range).
//   - P3 lane bay at 9 m/s: +12.9 % against the refit (bound 12 %).
//   Everything else passed, including the press "may": 2 m/s misses by 0.03-0.13 m, 2.5 m/s lands.
//
// ── Round 3 predictions (written before the round-3 run; round-1/2 predictions above stand) ──
// Cause of the dead forward push (found before writing these): not physics. The drive pad moves
// when the body's hasLoad layout changes. Holding the axle its centre is (56.5, 768), 97.5 px wide;
// once the axle is pinned the load is gone, the dock row goes, and the centre is (68.2, 730.4),
// 105.3 px wide. A thumb at (56, 768) is then 38 px below centre (= Back); a 40 px push up ends at
// the centre's deadzone (round-2 mapping: y = (728 - 730.4)/37.9 -> W = 0), so v = 0; 68 px works
// and Back pushes deeper back. Fix: under ?shed the stick is measured from the touch-down point.
// R3-1 drive: 'pad' events log the pad centre at each touch-down; centre while holding != centre
//   after pinning (shift > 30 px). Touch at the held-load centre, drag 40 px up, hold 1 s with the
//   axle pinned -> rig v > 1.5 m/s (round 2: 0). Back 40 px from the same spot -> v < -0.5 m/s.
// R3-2 one brace per minute: pinned Left wing at x -19.6 facing west, reverse east along the wall at
//   ~2.5 m/s to x -8 (crosses the press brace, then the lane brace): exactly 1 break (press bay),
//   1 catch, >= 1 'passAfterBreak'; the step sequence never decreases; once the roof is down the
//   ticker reads "5 Unhook · Press roof <in road|in press|clear of both>" matching roofLanded.where.
//   The same script on the round-2 build gives 2 breaks and a step sequence that goes 4 -> 5 -> 4.
// R3-3 aim: Left wing at x -13.6, straight out -> aim = lane brace, overlap = hook().overlap (1.10),
//   ticker "Reaches lane brace +1.10 m · drive on", ghost, bar and ring visible; Flip -> ticker
//   "Bent end out: slides off · Build→Flip", aim colour red; Right wing -> no aim, ticker "Axle on
//   far side · use the other wing". Reach values unchanged from round 2 (P1a overlap as before).
// R3-4 GRAB: after Detach with a non-axle body nearer the hook than the axle, GRAB takes the axle.
//   A touch on the axle held 0.5 s of sim time (several real seconds here) grabs it.
// R3-5 Detach at rig x -21 in front of the press: 'drop' event inPress false, axle z >= 14,
//   no 'axleFed' within 8 s; the axle projects inside the canvas. Pass -> Smasher then presses it.
// R3-6 camera: cycle the camera to Bumper, New tide -> label Track, angle 0. Screenshot taken right
//   after the Pass -> Smasher tap, no sim step: canvas mean luminance > 40 (not black). Takes:
//   camera >= 10 m from the rig on every frame; from landing to the end the roof centroid projects
//   inside the canvas; the press take runs on until the roof is fed and the press intake projects
//   inside the canvas while it is fed.
// R3-7 legibility: #specs hidden under ?shed; every ticker line shown in the touch runs is <= 51
//   characters and #feedback never overflows (scrollWidth <= clientWidth) at 390 px; the BENT END and
//   STRAIGHT labels project inside the canvas at the catch still; the press mouth group exists.
// Stranger run (390x844, reviewer-style open-loop 40 px pad pulses from the learned spot, no
//   closed loop): GRAB, pull, Mount -> Left wing, forward pulses west -> catch -> 1 break, Back
//   pulses, Build -> Detach, GRAB (axle), Pass -> Smasher -> axle pressed; no page errors.
// Regressions: no-flag speeds, sled CSVs byte-identical, zero errors. P1-P5 as round 2, including
//   its 3 misses (nothing is tuned); P2 cells could change only where round 2 caught a second brace.
//
// Round-3 post-run note (added after the run; the predictions above are unchanged). 85 pass, 3 fail:
//   the same 3 round-2 misses with the same numbers (heading 1.666 m, press->lane 26/27, P3 lane
//   9 m/s +12.9 %); nothing was tuned. All R3 predictions held. R3-1 measured 7.5 m/s (a 40 px push
//   is past full deflection, 38 px). Caveat on R3-6: one replay of the reviewer's black-frame run on
//   the round-2 build was not black either, so the not-black check would also pass on round 2; the
//   redraw after the layout resize is a guard for a race this harness does not reproduce.
//
// Run:  NODE_PATH=/opt/node-tools/node_modules node tests/shed.cjs [--no-takes] [--sled-baseline=DIR]
// Out:  leonidas/runs/shed/*
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const here=path.join(__dirname,'..'),gameArg=(process.argv.find(a=>a.startsWith('--game='))||'').split('=')[1];
const game='file://'+(gameArg?path.resolve(gameArg):path.join(here,'mountain-build.html'));   // --game: another copy (used with --only=double)
const out=path.join(here,'leonidas/runs/shed');fs.mkdirSync(out,{recursive:true});
const takes=!process.argv.includes('--no-takes');
const only=(process.argv.find(a=>a.startsWith('--only='))||'').split('=')[1]||'';   // dev: 'touch', 'r3', 'takes' or 'double' runs just that part
const sledBase=(process.argv.find(a=>a.startsWith('--sled-baseline='))||'').split('=')[1];
const ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'];
let failures=0;const checks=[];
const check=(ok,label,data)=>{console.log((ok?'PASS ':'FAIL ')+label);checks.push({ok:!!ok,label,...(data!==undefined?{data}:{})});if(!ok)failures++};
const write=(f,s)=>fs.writeFileSync(path.join(out,f),typeof s==='string'?s:JSON.stringify(s,null,1));
const csv=(rows,cols)=>cols.join(',')+'\n'+rows.map(r=>cols.map(k=>r[k]??'').join(',')).join('\n')+'\n';

// In-page helper. Scripted driving uses the same seam as tests/sled.cjs (bucket.take.driving):
// throttle, steering wheel and brake only. H.place is the one pose write (P1d, P2, P3 only).
const HELPER=()=>{window.H={
 ctl:[0,0,false],poses:0,
 install(){Object.defineProperty(yard.bucket.take,'active',{get:()=>true,configurable:true});yard.bucket.take.driving=()=>typeof H.ctl==='function'?H.ctl():H.ctl;
  const S=yard.shed;if(!S.pose.counted){const p=S.pose;S.pose=(...a)=>{H.poses++;return p(...a)};S.pose.counted=true}},
 fresh(o={}){yard.renderer.render=()=>{};yard.reset();yard.pick(0);yard.shed.start(o);H.ctl=[0,0,false];H.poses=0},
 adv(sec,stop){for(let t=0;t<sec-1e-9;t+=1/90){yard.advance(1/90);if(stop&&stop())return true}return false},
 // Pull the axle with the tether exactly as a player does: grab, drive away until it tears free.
 pull(){const Y=yard,S=Y.shed;H.adv(.2);Y.tether.down();H.adv(.1);Y.tether.up();H.ctl=[1,0,false];H.adv(6,()=>!S.axle.anchored);H.ctl=[0,0,true];H.adv(1);H.ctl=[0,0,false];return !S.axle.anchored&&Y.tether.held===S.axle},
 cruise(v){const m=yard.machines[0];return ()=>[Math.min(1,v/(19.4*(m.gearing??1)*(m.mutant?.speed??1))),0,false]},
 // Wheel-and-pedal line holding along z = Z facing west: v > 0 forward (west), v < 0 reverse (east).
 lineCtl(vWant,Z=13.4){const m=yard.machines[0];return ()=>{
  const fwd=vWant>=0,maxV=(fwd?19.4:7.25)*(m.gearing??1)*(m.mutant?.speed??1);
  let e=m.yaw+Math.PI/2;e=Math.atan2(Math.sin(e),Math.cos(e));const dz=m.z-Z,sg=fwd?1:-1;
  const eDes=Math.max(-.25,Math.min(.25,-sg*.6*dz)),steer=Math.max(-1,Math.min(1,2.2*(eDes-e)*sg));
  return [Math.max(-1,Math.min(1,vWant/maxV)),steer,false]}},
 toX(X,v=2,Z=13.4){const m=yard.machines[0],dir=Math.sign(X-m.x),fwd=dir<0;
  H.ctl=()=>{const left=(X-m.x)*dir,vv=Math.min(v,Math.max(.6,left*1.2));return H.lineCtl(fwd?vv:-vv,Z)()};
  H.adv(30,()=>(X-m.x)*dir<=.05);H.ctl=[0,0,true];H.adv(1.2,()=>Math.abs(m.v)<.01);H.ctl=[0,0,false];return [m.x,m.z,m.yaw]},
 // Pose write (test only): put the rig so the hook point starts at hookX, side `gap` from the brace plane.
 place(hookX,heading,v,gap=1.2,dyaw=0){const m=yard.machines[0],S=yard.shed,yaw=(heading>0?Math.PI/2:-Math.PI/2)+dyaw,z=S.K.zN+m.w/2+gap;
  const off=(yard.mutant.items(m).find(a=>a.t===S.axle)?.holder.position.z||0)*heading;S.pose(hookX-off,z,yaw,v);H.adv(1/90);return S.hook()},
 events:type=>yard.shed.events.filter(e=>!type||e.type===type)
};};

async function open(browser,query,viewport={width:640,height:360},ctx={}){
  const context=await browser.newContext({viewport,...ctx});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{window.requestAnimationFrame=fn=>{window.fn=fn;return 42}});
  await page.addInitScript(HELPER);
  await page.goto(game+query);
  await page.waitForFunction(()=>!!window.yard,null,{timeout:180000});
  return {page,errors,context};
}
const first=r=>r.passes?.[0]||null;
// R3-2 scenario as a page function (also run with --game=<round-2 copy> --only=double).
const DOUBLE=()=>{H.fresh();const S=yard.shed,Y=yard,m=Y.machines[0];H.pull();H.toX(-19.6,2);Y.mutant.mount('left');H.adv(.3);
  const steps=[];let last=null;const rec=()=>{const n=S.stage().n;if(n!==last){steps.push([+S.t.toFixed(3),n]);last=n}};
  H.ctl=H.lineCtl(-2.5);H.adv(16,()=>{rec();return m.x>-8});H.ctl=[0,0,true];H.adv(8,()=>{rec();return false});
  Y.api.dash.sync();const fb=document.getElementById('feedback').textContent;const ev=t=>S.events.filter(e=>e.type===t);
  return {breaks:ev('break').map(e=>e.bay),catches:ev('catch').map(e=>e.bay),after:ev('passAfterBreak').length,landed:ev('roofLanded').map(e=>[e.bay,e.where]),steps,fb,x:m.x}};

(async()=>{
  const browser=await chromium.launch({args:ARGS});
  const summary={game:'mountain-build.html?shed',round:3,when:new Date().toISOString().slice(0,10)};

  let runA,runB,p1,p3,driven;
  if(only==='double'){
    const {page,errors,context}=await open(browser,'?shed');await page.evaluate(()=>H.install());
    const d=await page.evaluate(DOUBLE);console.log(JSON.stringify(d));
    check(d.breaks.length===1&&d.steps.every((s,i)=>!i||s[1]>=d.steps[i-1][1]),'R3-2 on '+(gameArg||'mountain-build.html')+': breaks '+JSON.stringify(d.breaks)+', steps '+d.steps.map(s=>s[1]).join('>')+', ticker "'+d.fb+'"');
    check(errors.length===0,'zero page errors '+errors.join(' | '));await context.close();await browser.close();
    console.log(failures?failures+' check(s) failed':'all checks passed');process.exit(failures?1:0);
  }
  if(!only){
  // ── Regression 1: no flag.
  {
    const {page,errors,context}=await open(browser,'');
    const r=await page.evaluate(()=>{
      yard.renderer.render=()=>{};
      const before=[typeof yard.shed,typeof yard.api.shed];
      yard.reset();yard.pick(1);const m=yard.machines[1];m.x=-80;m.z=66;m.yaw=Math.PI/2;m.v=0;
      Object.defineProperty(yard.bucket.take,'active',{get:()=>true,configurable:true});
      yard.bucket.take.driving=()=>[1,0,false];
      const v=[];for(let i=0;i<6;i++){yard.advance(1);v.push(m.v)}
      return {before,v,wreckerHome:yard.machines[0].home,wreckerYaw:yard.machines[0].yaw};
    });
    const base=JSON.parse(fs.readFileSync(path.join(here,'leonidas/runs/sled/regression.json'),'utf8')).v_at_1_to_6s;
    check(r.before.join()==='undefined,undefined','no flag: yard.shed and api.shed are undefined');
    check(r.v.every((x,i)=>x===base[i]),'no flag: refuse-truck v at 1..6 s equal (===) to sled/regression.json',{v:r.v,base});
    check(r.wreckerHome.join()==='0,15.65'&&r.wreckerYaw===Math.PI,'no flag: Wrecker home (0, 15.65) yaw pi unchanged');
    check(errors.length===0,'no flag: zero page errors '+errors.join(' | '));
    summary.regression={noFlag:r};
    await context.close();
  }

  const {page,errors,context}=await open(browser,'?shed');
  await page.evaluate(()=>H.install());

  // ── P1: hook rule.
  p1={};
  for(const [k,slot,flip] of [['a','left',0],['b','left',1],['c','right',0]])
    p1[k]=await page.evaluate(([slot,flip])=>{H.fresh();const S=yard.shed;H.pull();H.toX(-13.6,2);yard.mutant.mount(slot);if(flip)S.flip();
      const h=S.hook();H.ctl=H.lineCtl(3);H.adv(4,()=>S.events.some(e=>e.type==='catch'||e.type==='miss')&&yard.machines[0].x<-18.5||yard.machines[0].x<-20);
      H.ctl=[0,0,true];H.adv(1);return {hook:{bentOut:h.bentOut,overlap:h.overlap,gap:h.gap},passes:S.events.filter(e=>e.type==='catch'||e.type==='miss'),poses:H.poses}},[slot,flip]);
  p1.d=await page.evaluate(()=>{H.fresh();const S=yard.shed;H.pull();yard.mutant.mount('left');const h=H.place(-15.6,-1,3,2.6);H.ctl=H.cruise(3);
    H.adv(3,()=>yard.machines[0].x<-20);H.ctl=[0,0,true];H.adv(1);return {hook:{bentOut:h.bentOut,overlap:h.overlap,gap:h.gap},passes:S.events.filter(e=>e.type==='catch'||e.type==='miss')}});
  const allPasses=Object.values(p1).flatMap(x=>x.passes);
  check(allPasses.length>=4&&allPasses.every(p=>(p.type==='catch')===(p.overlap>0&&!p.bentEndOutboard)),'P1: every logged pass: caught <=> overlap > 0 and straight end out ('+allPasses.length+' passes)');
  check(first(p1.a)?.type==='catch'&&first(p1.a).overlap>.8&&first(p1.a).overlap<1.2&&p1.a.poses===0,'P1a: driven, Left wing, straight end out -> catch, overlap '+first(p1.a)?.overlap+' at gap '+first(p1.a)?.gap);
  check(first(p1.b)?.type==='miss'&&first(p1.b).bentEndOutboard&&first(p1.b).overlap>0&&/bent end out/.test(first(p1.b).why)&&p1.b.poses===0,
    'P1b: same drive + Flip -> miss, overlap '+first(p1.b)?.overlap+' ('+first(p1.b)?.why+')');
  check(first(p1.c)?.type==='miss'&&first(p1.c).overlap< -3,'P1c: Right wing heading west -> miss, overlap '+first(p1.c)?.overlap+' ('+first(p1.c)?.why+')');
  check(first(p1.d)?.type==='miss'&&!first(p1.d).bentEndOutboard&&first(p1.d).overlap<0&&/short/.test(first(p1.d).why),'P1d: gap 2.6 m, straight end out -> miss, overlap '+first(p1.d)?.overlap+' ('+first(p1.d)?.why+')');
  write('p1.json',p1);

  // ── P2: sweep over speed and heading for each bay and pull direction.
  const CASES=[
    {id:'press-to-press',bay:'press',toward:'press',slot:'left',flip:0,heading:-1,hookX:-15.0},
    {id:'press-to-lane',bay:'press',toward:'lane',slot:'right',flip:1,heading:1,hookX:-18.6},
    {id:'lane-to-lane',bay:'lane',toward:'lane',slot:'right',flip:1,heading:1,hookX:-14.5},
    {id:'lane-to-press',bay:'lane',toward:'press',slot:'left',flip:0,heading:-1,hookX:-11.8}];
  const SPEEDS=[1,1.5,2,2.5,3,3.5,4,5,6],YAWS=[-8,0,8],FOLLOW=.5;
  const sweep=[];
  for(const c of CASES)for(const v of SPEEDS)for(const yd of YAWS){
    const r=await page.evaluate(([c,v,yd,FOLLOW])=>{H.fresh();const S=yard.shed,m=yard.machines[0];H.pull();yard.mutant.mount(c.slot);if(c.flip)S.flip();
      H.place(c.hookX-c.heading*1.0,c.heading,v,1.2,yd*Math.PI/180);H.ctl=H.cruise(v);
      H.adv(10,()=>{const br=S.events.find(e=>e.type==='break'&&e.bay===c.bay);return (br&&S.t>=br.t+FOLLOW)||m.x<-31||m.x>-1});
      H.ctl=[0,0,true];H.adv(12,()=>S.events.some(e=>e.type==='roofLanded'&&e.bay===c.bay));
      H.adv(8,()=>S.events.some(e=>e.type==='roofFed'&&e.bay===c.bay));
      const E=t=>S.events.find(e=>e.type===t&&e.bay===c.bay),br=E('break'),sl=E('slip'),ld=E('roofLanded');
      return {caught:!!E('catch'),tBreak:br?.tBreak??null,vBreak:br?.vRigNow??null,yawBreak:br?.yawNow??null,slip:sl?.why??null,hold:sl?.tHold??null,Jx:sl?.Jx??null,
        x:ld?.centroid[0]??null,y:ld?.centroid[1]??null,angleDeg:ld?.angleDeg??null,where:ld?.where??null,fed:!!E('roofFed')}},[c,v,yd,FOLLOW]);
    sweep.push({case:c.id,bay:c.bay,toward:c.toward,v,yawDeg:yd,...r});
  }
  write('p2-sweep.csv',csv(sweep,['case','bay','toward','v','yawDeg','caught','tBreak','vBreak','yawBreak','slip','hold','Jx','x','y','angleDeg','where','fed']));
  const cell=(id,v,yd)=>sweep.find(s=>s.case===id&&s.v===v&&s.yawDeg===yd);
  {
    const pp=sweep.filter(s=>s.case==='press-to-press');
    const low=pp.filter(s=>s.v<=2),high=pp.filter(s=>s.v>=2.5);
    const lowMiss=low.filter(s=>s.where==='neither'&&s.x>-18.95),highHit=high.filter(s=>s.where==='pressMouth');
    const flips=[...low.filter(s=>s.v===2&&s.where!=='neither'),...high.filter(s=>s.v===2.5&&s.where!=='pressMouth')];
    const strict=[...low.filter(s=>s.v<2&&s.where!=='neither'),...high.filter(s=>s.v>2.5&&s.where!=='pressMouth')];
    check(strict.length===0&&flips.length<=1&&flips.every(s=>s.yawDeg!==0),'P2 press->press: v<=2 miss, 2.5..6 press mouth (boundary flips allowed only at +-8 deg, max 1): misses '+lowMiss.length+'/'+low.length+', hits '+highHit.length+'/'+high.length+', boundary flips '+flips.length,{strict,flips});
    check(high.filter(s=>s.where==='pressMouth').every(s=>s.fed),'P2 press->press: every roof in the press mouth was fed by the press rule ('+highHit.filter(s=>s.fed).length+'/'+highHit.length+')');
    const mono=YAWS.map(yd=>{const xs=[1,1.5,2,2.5,3,3.5,4,5].map(v=>cell('press-to-press',v,yd).x);return {yd,xs,mono:xs.every((x,i)=>!i||x<xs[i-1]),maxStep:Math.max(...xs.slice(1).map((x,i)=>Math.abs(x-xs[i])))}});
    check(mono.every(m=>m.mono),'P2 press->press: centroid moves west monotonically with v from 1 to 5 m/s at every heading',mono);
    check(mono.every(m=>m.maxStep<=3.5),'P2 press->press: no adjacent-speed step > 3.5 m (max '+Math.max(...mono.map(m=>m.maxStep)).toFixed(3)+' m)');
    const dyaw=SPEEDS.map(v=>Math.abs(cell('press-to-press',v,-8).x-cell('press-to-press',v,8).x));
    check(dyaw.every(d=>d<=1.5),'P2 press->press: heading -8 vs +8 deg moves the centroid by <= 1.5 m (max '+Math.max(...dyaw).toFixed(3)+' m)',dyaw);
    const ll=sweep.filter(s=>s.case==='lane-to-lane'),llBad=ll.filter(s=>s.v<=1.5?s.where!=='neither':s.where!=='lane');
    check(llBad.length===0,'P2 lane->lane: v<=1.5 neither, v>=2 road ('+(ll.length-llBad.length)+'/'+ll.length+' as predicted)',llBad);
    for(const id of ['press-to-lane','lane-to-press']){const s=sweep.filter(q=>q.case===id),bad=s.filter(q=>q.where!=='neither'||!(q.x>=-16.8&&q.x<=-14.0));
      check(bad.length===0,'P2 '+id+': neither, centroid in [-16.8, -14.0] ('+(s.length-bad.length)+'/'+s.length+')',bad)}
    check(sweep.every(s=>s.caught),'P2: every sweep run caught its brace ('+sweep.filter(s=>s.caught).length+'/'+sweep.length+')');
  }
  summary.p2sweep={protocol:'placed rig at speed v (pose write), heading +-pi/2 + yawDeg, hold v until '+FOLLOW+' s after the break, then brake',
    columns:['case','v','yawDeg','x','where','fed','tBreak','slip','hold'],
    table:sweep.map(s=>[s.case,s.v,s.yawDeg,s.x,s.where,s.fed,s.tBreak,s.slip,s.hold])};

  // ── P3: break time vs the refit t = F/(kv) - c/k.
  p3=[];
  for(const B of [{bay:'press',F:8000,slot:'left',flip:0,heading:-1,hookX:-15.0},{bay:'lane',F:6500,slot:'right',flip:1,heading:1,hookX:-14.5}])
    for(const v of [1,1.25,1.5,2,3,5,8,9]){
      const r=await page.evaluate(([B,v])=>{H.fresh();const S=yard.shed,m=yard.machines[0];H.pull();yard.mutant.mount(B.slot);if(B.flip)S.flip();H.place(B.hookX-B.heading*1.0,B.heading,v);H.ctl=H.cruise(v);
        H.adv(8,()=>S.events.some(e=>e.type==='break')||m.x<-31||m.x>-1);H.ctl=[0,0,true];H.adv(.2);const br=S.events.find(e=>e.type==='break'&&e.bay===B.bay);return br?{tBreak:br.tBreak,vBreak:br.vRigNow,yawCatch:br.yawAtCatch,yawBreak:br.yawNow}:null},[B,v]);
      const refit=B.F/(4000*v)-250/4000,old=B.F/(4000*v),err=r?(r.tBreak-refit)/refit:null,errOld=r?(r.tBreak-old)/old:null;
      const ok=r&&(v>=2?err>=-.08&&err<=.12:err>=.05&&err<=.40);
      p3.push({bay:B.bay,F:B.F,v,...r,refit_s:refit,relErrRefit:err,round1_s:old,relErrRound1:errOld,ok});
      check(ok,'P3 '+B.bay+' v='+v+': t '+r?.tBreak+' s vs refit '+refit.toFixed(4)+' s, error '+(100*err).toFixed(1)+' % (round-1 formula '+(100*errOld).toFixed(1)+' %)');
    }
  write('p3.csv',csv(p3,['bay','F','v','tBreak','refit_s','relErrRefit','round1_s','relErrRound1','vBreak','yawCatch','yawBreak','ok']));

  // ── P5 + driven outcome cases (road and press), traced.
  const COLS=['t','rigX','rigZ','rigV','linkExt','linkF','linkFx','roofX','roofY','roofTh','carX','car'];
  driven={};
  for(const kind of ['road','press']){
    const r=await page.evaluate(kind=>{H.fresh();const S=yard.shed;H.pull();H.toX(kind==='road'?-15.7:-13.6,2);yard.mutant.mount('left');
      H.ctl=H.lineCtl(kind==='road'?-2.5:3);H.adv(6,()=>S.events.some(e=>e.type==='break'));const tb=S.t;H.adv(.5);H.ctl=[0,0,true];
      H.adv(40-S.t);const s=S.summary();return {poses:H.poses,events:s.events,roofs:s.roofs,carrier:s.carrier,laneFirst:s.laneFirst,trace:S.trace}},kind);
    driven[kind]=r;write('case-'+kind+'.csv',csv(r.trace,COLS));write('case-'+kind+'.events.json',r.events);
  }
  {
    const rd=driven.road,pr=driven.press,lr=rd.roofs.find(x=>x.bay==='lane'),prr=pr.roofs.find(x=>x.bay==='press');
    check(rd.poses===0&&lr?.where==='lane','driven road case: lane bay roof in the road at x '+lr?.centroid?.[0]+' (no pose writes)');
    check(pr.poses===0&&prr?.where==='pressMouth'&&pr.events.some(e=>e.type==='roofFed'),'driven press case: press bay roof in the press mouth at x '+prr?.centroid?.[0]+', fed '+pr.events.some(e=>e.type==='roofFed'));
    check(rd.carrier.state==='held'&&rd.carrier.holdClear>=.30&&rd.carrier.holdClear<=.40&&rd.carrier.holdBy?.name==='Lane bay roof','P5 road: carrier holds short, clearance '+rd.carrier.holdClear+' m to '+rd.carrier.holdBy?.name+' (first in lane: '+rd.laneFirst?.name+')');
    check(pr.carrier.state==='arrived'&&Math.abs(pr.carrier.tArr-33.4)<=.02,'P5 press: carrier arrives '+pr.carrier.tArr+' (planned 33.4)');
  }

  // ── P4: identity, two driven runs (no pose writes).
  const runP4=fin=>page.evaluate(fin=>{H.fresh();const S=yard.shed,Y=yard,m=Y.machines[0];
    H.pull();H.toX(-13.6,2);Y.mutant.mount('left');H.ctl=H.lineCtl(3);H.adv(6,()=>S.events.some(e=>e.type==='break'));H.adv(.5);H.ctl=[0,0,true];H.adv(2);
    H.toX(-16.5,1.5);Y.mutant.undo(m);H.adv(1.5);
    const grab=Y.tether.pressGrab(S.axle);H.adv(.4);
    let done=false,extra={};
    if(fin==='fit'){H.toX(-9.6,2.5);H.adv(30,()=>S.canFit);extra.canFit=S.canFit;done=S.fit();H.adv(1)}
    else{extra.sent=Y.smasher.pass();H.adv(10,()=>S.events.some(e=>e.type==='press'&&e.source==='Last axle'));H.adv(2);
      const b=Y.recycle.blocks.find(b=>b.shedRec&&b.shedRec.name==='Last axle');done=!!b;
      extra.brick=b?{id:Y.federal.id(b),axleId:Y.federal.id(S.axle),mass_kg:b.mass*1000,desc:S.describe(b)}:null;extra.pressEvent=S.events.find(e=>e.type==='press'&&e.source==='Last axle')}
    return {fin,grab,done,poses:H.poses,ids:S.identity,events:S.events.map(e=>e.type),rig:[m.x,m.z],...extra}},fin);
  runA=await runP4('fit');runB=await runP4('press');
  // Identity rows of the axle (and its brick). A roof fed to the press logs its own 'press' row.
  const axleRows=rows=>rows.filter(r=>r.name==='Last axle');
  const same=rows0=>{const rows=axleRows(rows0),k=['id','mass_kg','scratches','scratchesOnMesh','scratchHash','bendDeg'];return rows.length>1&&rows.every(r=>k.every(f=>r[f]===rows[0][f]))};
  const stages=rows=>axleRows(rows).map(r=>r.stage).join(',');
  check(runA.poses===0&&runA.done&&same(runA.ids)&&['start','pull','pin','catch','unhook','fit'].every(s=>axleRows(runA.ids).some(r=>r.stage===s)),'P4 run A (driven, 0 pose writes): identity equal at '+stages(runA.ids)+'; fitted at rig x '+runA.rig[0].toFixed(2));
  check(runB.poses===0&&runB.done&&same(runB.ids)&&['start','pull','pin','catch','unhook','press'].every(s=>axleRows(runB.ids).some(r=>r.stage===s))&&runB.brick?.id===runB.brick?.axleId,'P4 run B (driven, 0 pose writes): identity equal at '+stages(runB.ids)+'; brick id '+runB.brick?.id+' = axle id '+runB.brick?.axleId);
  check(runB.pressEvent?.massRule==='press keeps mass, changes shape'&&runB.pressEvent.brickKg===310&&runB.pressEvent.sourceKg===310,'P4 mass rule logged: "'+runB.pressEvent?.massRule+'", source '+runB.pressEvent?.sourceKg+' kg, brick '+runB.pressEvent?.brickKg+' kg (default rule would give '+runB.pressEvent?.defaultRuleKg+' kg)');
  const ICOLS=['run','stage','t','body','name','id','mass_kg','scratches','scratchesOnMesh','scratchHash','bendDeg'];
  write('identity.csv',csv([...runA.ids.map(r=>({run:'A-fit',...r})),...runB.ids.map(r=>({run:'B-press',...r}))],ICOLS));
  write('p4.json',{runA,runB});

  // ── Reset: resetPlay, yard.reset and New tide restore the cold state exactly.
  const resetCheck=await page.evaluate(()=>{
    const S=yard.shed,Y=yard,m=Y.machines[0];
    const snap=()=>JSON.stringify({pieces:S.pieces.map(p=>[p.name,p.state,...p.root.position.toArray().map(v=>+v.toFixed(6)),...p.root.quaternion.toArray().map(v=>+v.toFixed(6)),p.root.parent===Y.scene]),
      axle:[S.axle.anchored,S.axle.kind,...S.axle.root.position.toArray().map(v=>+v.toFixed(6)),...S.axle.root.quaternion.toArray().map(v=>+v.toFixed(6)),S.axle.root.parent===Y.scene,Y.federal.id(S.axle)],
      carrier:[S.carrier.x,S.carrier.state,S.carrier.fitted],rig:[m.x,m.z,m.yaw,m.v],mounts:Y.mutant.items(m).length,held:!!Y.tether.held,t:S.t,events:S.events.filter(e=>e.type!=='newTide').length,link:!!S.link});
    const mess=()=>{H.pull();H.toX(-13.6,2);Y.mutant.mount('left');H.ctl=H.lineCtl(3);H.adv(6,()=>S.events.some(e=>e.type==='break'));H.ctl=[0,0,true];H.adv(4)};
    H.fresh();const a=snap();
    mess();Y.api.resetPlay();Y.pick(0);const b=snap();
    mess();Y.reset();Y.pick(0);const c=snap();
    mess();Y.api.mountain.restart();const d=snap();const intro=Object.getOwnPropertyDescriptor(Y.bucket.take,'active')?.get?null:Y.bucket.take.active;
    return {same:a===b&&a===c&&a===d,a,b,c,d,newTideEvent:S.events.map(e=>e.type),intro};
  });
  check(resetCheck.same,'reset: resetPlay, yard.reset and New tide restore shed, axle, carrier and wrecker exactly');
  check(resetCheck.newTideEvent.includes('newTide'),'New tide under ?shed restarts the shed minute (event newTide logged)');
  if(!resetCheck.same)write('reset-diff.json',resetCheck);
  // ── Round 3, scripted page (wheel-and-pedal driving, no pose writes unless stated).
  {
    // R3-2: one brace per minute; step and ticker follow the bay that broke and where its roof is.
    const dbl=await page.evaluate(DOUBLE);
    summary.r3={double:dbl};
    check(dbl.breaks.length===1&&dbl.breaks[0]==='press'&&dbl.catches.length===1&&dbl.after>=1,'R3-2: reverse east across both braces: breaks '+JSON.stringify(dbl.breaks)+', catches '+JSON.stringify(dbl.catches)+', passes after the break '+dbl.after,dbl);
    check(dbl.steps.every((s,i)=>!i||s[1]>=dbl.steps[i-1][1]),'R3-2: step never decreases: '+dbl.steps.map(s=>s[1]).join('>'));
    const want={lane:'in road',pressMouth:'in press',neither:'clear of both'}[dbl.landed[0]?.[1]];
    check(dbl.landed.length===1&&/^5 Unhook · Press roof /.test(dbl.fb)&&dbl.fb.includes(want),'R3-2: ticker after landing "'+dbl.fb+'" matches roofLanded '+JSON.stringify(dbl.landed));
    // R3-3: aim aid, three pins at x -13.6 (straight out, bent out, far side).
    const aim=await page.evaluate(()=>{const S=yard.shed,Y=yard,out={};const vis=n=>!!Y.scene.getObjectByName(n)?.visible;
      for(const [k,slot,flip] of [['a','left',0],['b','left',1],['c','right',0]]){H.fresh();H.pull();H.toX(-13.6,2);Y.mutant.mount(slot);if(flip)S.flip();H.adv(.2);
        out[k]={aim:S.aim,overlap:S.hook().overlap,stage:S.stage(),line:vis('Shed aim line'),bar:vis('Shed aim bar'),ring:vis('Shed aim ring'),col:Y.scene.getObjectByName('Shed aim line').material.color.getHex()}}
      return out});
    summary.r3.aim=aim;
    check(aim.a.aim?.bay==='lane'&&Math.abs(aim.a.aim.overlap-aim.a.overlap)<1e-3&&aim.a.line&&aim.a.bar&&aim.a.ring&&aim.a.col===0x37e07a&&/^Reaches lane brace \+1\.10 m · drive on$/.test(aim.a.stage.b),'R3-3a: straight out -> aim lane brace, overlap '+aim.a.aim?.overlap+', green ghost, "'+aim.a.stage.b+'"');
    check(aim.b.aim&&aim.b.col===0xff3b2a&&aim.b.stage.b==='Bent end out: slides off · Build→Flip','R3-3b: bent out -> red ghost, "'+aim.b.stage.b+'"');
    check(!aim.c.aim&&!aim.c.line&&aim.c.stage.b==='Axle on far side · use the other wing','R3-3c: far side -> no aim, "'+aim.c.stage.b+'"');
    // R3-4/5: Detach in front of the press; the axle lands beside the rig, out of the mouth, is not fed;
    // GRAB takes it although other bodies are nearer; Pass -> Smasher presses it.
    const det=await page.evaluate(()=>{const S=yard.shed,Y=yard,m=Y.machines[0];H.fresh();H.pull();H.toX(-21,2);Y.mutant.mount('left');H.adv(.3);
      Y.mutant.undo(m);H.adv(1.5);const drop=S.events.find(e=>e.type==='drop')||null;
      H.adv(8);const fedLoose=S.events.some(e=>e.type==='axleFed');const ax=S.axle.root.position.toArray().map(v=>+v.toFixed(3));
      // Reviewer's case: the axle ~7 m from the hook, a cable reel right at it. Back up 2.6 m, put the
      // reel at the hook (test pose write of a non-shed body), then GRAB with the shed preference
      // switched off, and again with it on.
      H.toX(-18.4,1.5);const tip=m.tip.getWorldPosition(S.socket.clone());
      const cand=Y.tether.bodies.find(t=>t.name==='Cable reel'&&!t.disabled&&!t.held&&t.root.parent===Y.scene);
      cand.root.position.set(tip.x,S.axle.root.position.y+.3,tip.z+.6);cand.velocity?.set(0,0,0);H.adv(1);
      const near=[[cand.name,+cand.root.position.distanceTo(tip).toFixed(2)]],dAxle=+S.axle.root.position.distanceTo(tip).toFixed(2);
      const pf=S.prefers;S.prefers=()=>false;Y.tether.down();H.adv(.1);Y.tether.up();H.adv(.3);const without=Y.tether.held?.name||null;if(Y.tether.held)Y.tether.drop();H.adv(1);S.prefers=pf;
      Y.tether.down();H.adv(.1);Y.tether.up();H.adv(.3);const held=Y.tether.held?.name||null;
      const sent=Y.smasher.pass();H.adv(12,()=>S.events.some(e=>e.type==='press'&&e.source==='Last axle'));
      return {drop,fedLoose,ax,near,dAxle,without,held,sent,pressed:S.events.some(e=>e.type==='press'&&e.source==='Last axle'),ev:S.events.map(e=>e.type)}});
    summary.r3.detach=det;
    check(det.drop&&det.drop.inPress===false&&det.ax[2]>=14&&!det.fedLoose,'R3-5: Detach at rig x -21: axle down at ('+det.ax[0]+', '+det.ax[2]+'), inPress '+det.drop?.inPress+', fed while loose: '+det.fedLoose);
    check(det.held==='Last axle'&&det.without&&det.without!=='Last axle','R3-4: GRAB, axle '+det.dAxle+' m from the hook, '+det.near[0][0]+' '+det.near[0][1]+' m: without the shed preference it takes '+det.without+', with it '+det.held,det.near);
    check(det.sent&&det.pressed,'R3-5: Pass -> Smasher presses the axle (sent '+det.sent+', pressed '+det.pressed+')');
  }
  check(errors.length===0,'?shed scripted cases: zero page errors '+errors.join(' | '));
  await context.close();

  // ── New tide from the real Yard menu (no test seam): shed restarts, no pails intro.
  {
    const {page,errors,context}=await open(browser,'?shed',{width:1280,height:720});
    const r=await page.evaluate(()=>{yard.renderer.render=()=>{};for(let i=0;i<180;i++)yard.advance(1/90);const t0=yard.shed.t;
      yard.api.mountain.restart();for(let i=0;i<90;i++)yard.advance(1/90);
      return {t0,t:yard.shed.t,take:yard.bucket.take.active,events:yard.shed.events.map(e=>e.type),feedback:(yard.api.dash.sync(),document.getElementById('feedback').textContent)}});
    check(r.t<1.01&&r.take===false&&r.events.includes('newTide')&&!/pails/i.test(r.feedback),'New tide (Yard menu path) under ?shed: shed clock restarted ('+r.t0.toFixed(2)+' -> '+r.t.toFixed(2)+' s), take.active '+r.take+', banner "'+r.feedback+'"');
    // Desktop: tap-inspect text is visible in #feedback.
    const ins=await page.evaluate(()=>{yard.draw(.016);const S=yard.shed,out=[];
      for(const name of ['Lane bay brace','Press bay post outer N','Press bay roof']){const p=S.pieces.find(q=>q.name===name);p.root.updateMatrixWorld(true);
        const V=S.socket.constructor,c=p.root.localToWorld(name.includes('brace')?new V(p.L*.6,0,0):new V(0,name.includes('post')?1.2:0,0));c.project(yard.camera);
        const r=document.getElementById('view').getBoundingClientRect(),x=r.left+(c.x+1)/2*r.width,y=r.top+(1-c.y)/2*r.height;
        const used=S.inspect(x,y);yard.api.dash.sync();const fb=document.getElementById('feedback'),cs=getComputedStyle(fb),rc=fb.getBoundingClientRect();
        out.push({name,hit:S.summary().lastInspect?.name,feedback:fb.textContent,visible:cs.display!=='none'&&cs.visibility!=='hidden'&&rc.height>0&&rc.width>0})}
      return out});
    check(ins.every(i=>i.visible&&i.hit===i.name&&/^(Lane brace|Post|Press roof) · ID \d+ · \d+ kg · /.test(i.feedback)),'1280x720: tap-inspect of brace, post and roof shows in visible #feedback: '+ins.map(i=>'"'+i.feedback+'"').join(' | '),ins);
    check(errors.length===0,'1280x720 page: zero page errors '+errors.join(' | '));
    summary.desktop={newTide:r,inspect:ins};
    await context.close();
  }

  // ── Cold load + reset, zero page errors.
  for(const q of ['?shed','?animal=Raccoon&studs&parts']){
    const {page,errors,context}=await open(browser,q);
    await page.evaluate(()=>{yard.renderer.render=()=>{};yard.advance(1);yard.draw(.016);yard.reset();yard.advance(1);yard.draw(.016)});
    check(errors.length===0,q+': cold load + reset, zero page errors '+errors.join(' | '));
    await context.close();
  }

  }
  // ── Touch, 390x844: one full case on the real controls, driven to the carrier.
  if(!only||only==='touch'){
    const {page,errors,context}=await open(browser,'?shed',{width:390,height:844},{hasTouch:true,isMobile:true,deviceScaleFactor:1});
    const cdp=await context.newCDPSession(page);
    const touch=async(type,x,y,id=1)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id,radiusX:4,radiusY:4,force:1}]});
    const center=async sel=>page.evaluate(s=>{const e=document.querySelector(s);if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return r.width&&r.height?[r.left+r.width/2,r.top+r.height/2]:null},sel);
    const step=s=>page.evaluate(s=>{for(let t=0;t<s-1e-9;t+=1/90)yard.advance(1/90);yard.draw(1/15);yard.api.dash.sync()},s);
    const tap=async sel=>{const c=await center(sel);if(!c)throw Error('not visible: '+sel);await touch('touchStart',c[0],c[1]);await step(.05);await touch('touchEnd');await step(.05);return c};
    const tray=()=>page.evaluate(()=>[...document.querySelectorAll('#optionsBar button')].map(b=>b.textContent.trim()));
    const tapText=async txt=>{const c=await page.evaluate(t=>{const b=[...document.querySelectorAll('#optionsBar button')].find(b=>b.textContent.trim()===t);if(!b)return null;const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},txt);
      if(!c)throw Error('no tray button '+txt+' in '+(await tray()).join('/'));await touch('touchStart',c[0],c[1]);await touch('touchEnd');await step(.05);return c};
    const state=()=>page.evaluate(()=>{const S=yard.shed,m=yard.machines[0],fb=document.getElementById('feedback'),cs=getComputedStyle(fb);return {t:S.t,x:m.x,z:m.z,yaw:m.yaw,v:m.v,held:yard.tether.held?.name||null,anch:S.axle.anchored,
      mounted:yard.mutant.items(m).map(a=>a.slot),ev:S.events.map(e=>e.type),feedback:fb.textContent,fits:fb.scrollWidth<=fb.clientWidth+1,feedbackVisible:cs.display!=='none'&&fb.getBoundingClientRect().height>0,chip:document.getElementById('rate').textContent,dock:document.getElementById('dockAction')?.textContent.trim()}});
    const log=[];const L=async(stepName,extra={})=>{const s=await state();log.push({step:stepName,...s,...extra});return s};
    // Drive pad (#left): closed loop on speed (pad up/down) and line z 13.4 (pad left/right).
    const drive=async(vWant,until,maxSec=20)=>{
      const c=await center('#left');let dy=vWant>0?-(3.4+1.78*vWant):6*Math.abs(vWant);
      await touch('touchStart',c[0],c[1],2);
      for(let i=0;i<maxSec*15;i++){
        const s=await page.evaluate(()=>{const m=yard.machines[0];return {x:m.x,z:m.z,yaw:m.yaw,v:m.v}});
        if(await page.evaluate(until))break;
        const fwd=vWant>0,sg=fwd?1:-1;let e=s.yaw+Math.PI/2;e=Math.atan2(Math.sin(e),Math.cos(e));
        const eDes=Math.max(-.25,Math.min(.25,-sg*.6*(s.z-13.4))),steer=Math.max(-1,Math.min(1,2.2*(eDes-e)*sg));
        if(i>8)dy+=(fwd?1:-1)*.8*(Math.abs(s.v)-Math.abs(vWant));dy=Math.max(-40,Math.min(40,dy));
        await touch('touchMove',c[0]-steer*14,c[1]+dy,2);await step(1/15);
      }
      await touch('touchEnd',0,0,2);await step(1.2);
    };
    await page.evaluate(()=>{yard.resize();yard.draw(.016);yard.api.dash.sync()});
    await L('load');
    // Tap-inspect on the canvas: brace, post, standing roof (projected centres).
    const proj=name=>page.evaluate(name=>{const S=yard.shed;yard.draw(.016);const p=name==='Carrier'?{root:yard.scene.getObjectByName('Carrier')}:name==='Last axle'?{root:S.axle.root}:S.pieces.find(q=>q.name===name);
      const V=S.socket.constructor,o=p.root;o.updateMatrixWorld(true);const c=name.includes('brace')?o.localToWorld(new V(p.L*.62,0,0)):name.includes('post')?o.localToWorld(new V(0,1.6,0)):name==='Carrier'?S.socket.clone():o.localToWorld(new V(0,0,0));
      c.project(yard.camera);const r=document.getElementById('view').getBoundingClientRect();return [r.left+(c.x+1)/2*r.width,r.top+(1-c.y)/2*r.height,Math.abs(c.x)<1&&Math.abs(c.y)<1]},name);
    // A tap must end within 280 ms of real time (game rule), so no sim step between start and end.
    const inspectTap=async name=>{const [x,y,on]=await proj(name);await touch('touchStart',x,y,5);await touch('touchEnd',0,0,5);await step(.03);
      const s=await page.evaluate(()=>({hit:yard.shed.summary().lastInspect?.name||null,text:document.getElementById('feedback').textContent}));return {name,at:[x,y],onScreen:on,...s}};
    const taps=[];
    for(const n of ['Lane bay brace','Lane bay post outer N','Lane bay roof'])taps.push(await inspectTap(n));
    await L('inspect taps',{taps});
    // 1. Tap the axle on the truck (inspect text, then the tether grabs it), drive away until it tears free.
    taps.push(await inspectTap('Last axle'));
    if(!(await page.evaluate(()=>yard.tether.held===yard.shed.axle))){const c=await center('#grip');await touch('touchStart',c[0],c[1],3);await step(.15);await touch('touchEnd',0,0,3);await step(.05)}
    await L('grab');
    await drive(2.5,()=>!yard.shed.axle.anchored,12);await L('pulled');
    // 2. Back up along the wall (pad down), then Mount -> Left wing; Flip twice (Build tray) to see both ends.
    await drive(-2,()=>yard.machines[0].x>-14.0,15);await L('backed up');
    await tap('#playMount');await L('mount tray',{tray:await tray()});
    await tapText('Left wing');await step(.2);await L('pinned');
    await tap('#dockBuild');await L('build tray',{tray:await tray()});await tapText('Flip axle end');await L('flipped (bent out)');
    await tap('#dockBuild');await tapText('Flip axle end');await L('flipped back (straight out)');
    // 3. Forward west along the wall: catch the press-bay brace, pull until it breaks, 0.5 s more.
    await drive(3.2,()=>{const S=yard.shed,b=S.events.find(e=>e.type==='break');return !!b&&S.t>b.t+.5},12);
    await step(3);await L('roof');
    // 4. Back up clear of the press mouth, Build -> Detach.
    await drive(-1.5,()=>yard.machines[0].x>-16.5,10);
    await tap('#dockBuild');await L('build tray 2',{tray:await tray()});await tapText('Detach');await step(1.5);await L('detached');
    // 5. Tap the axle on the canvas (tether grabs it), drive back to the carrier, Fit to carrier.
    const ax=await page.evaluate(()=>{const S=yard.shed,p=S.axle.root.getWorldPosition(S.socket.clone());yard.draw(.016);p.project(yard.camera);const r=document.getElementById('view').getBoundingClientRect();return [r.left+(p.x+1)/2*r.width,r.top+(1-p.y)/2*r.height]});
    await touch('touchStart',ax[0],ax[1],4);await touch('touchEnd',0,0,4);await step(.3);await L('tap axle',{at:ax});
    await drive(-2.5,()=>yard.machines[0].x>-9.8,20);await L('at the road');
    for(let i=0;i<40&&!(await page.evaluate(()=>yard.shed.canFit));i++)await step(1);
    await L('carrier near',{canFit:await page.evaluate(()=>yard.shed.canFit)});
    const dockLabel=await page.evaluate(()=>document.getElementById('dockAction')?.textContent.trim());
    // While the tether holds the axle the dock shows the hold controls; Fit sits in the Mount tray.
    if(await center('#dockAction')&&/Fit to carrier/.test(dockLabel||''))await tap('#dockAction');
    else{await tap('#playMount');await L('mount tray 2',{tray:await tray()});await tapText('Fit to carrier')}
    await step(1);await L('fit',{dockLabel});
    taps.push(await inspectTap('Carrier'));
    const tr=await page.evaluate(()=>{const S=yard.shed;return {ids:S.identity,events:S.events,messages:S.summary().messages,carrier:S.carrier,poses:H.poses}});
    const axIds=tr.ids.filter(r=>r.name==='Last axle');
    const okIds=axIds.length>1&&axIds.every(r=>r.id===tr.ids[0].id&&r.mass_kg===310&&r.scratches===7&&r.scratchesOnMesh===7&&r.bendDeg===13);
    check(['pull','pin','flip','catch','break','roofLanded','unhook','fit'].every(t=>tr.events.some(e=>e.type===t))&&okIds&&tr.carrier.fitted&&tr.poses===0,
      'touch 390x844: full case on real controls (canvas tap on the axle, Drive pad forward and back, Mount/Left wing, Build/Flip x2, Build/Detach, canvas tap, Mount/Fit to carrier); identity '+axIds.map(r=>r.stage).join(',')+(log.find(l=>l.step==='grab')?.held==='Last axle'?' (axle grabbed by canvas tap)':''));
    const fl=log.find(l=>l.step==='flipped (bent out)'),fb2=log.find(l=>l.step==='flipped back (straight out)');
    check(/bent end out/i.test(fl?.feedback||'')&&/straight end out/i.test(fb2?.feedback||''),'touch: Flip shows in #feedback: "'+fl?.feedback+'" then "'+fb2?.feedback+'"');
    check(log.every(l=>l.feedbackVisible)&&!log.some(l=>/pails/i.test(l.feedback)||/Fit tire/.test(l.dock||'')),'touch: #feedback visible at every step, never the pails banner or "Fit tire"; chips '+[...new Set(log.map(l=>l.chip))].join(' / '));
    const tapOk=taps.filter(t=>(t.hit===t.name||t.name==='Carrier'&&t.hit==='Carrier fit socket')&&(t.name==='Carrier'?/^Carrier · socket takes the last axle/.test(t.text):/ · ID \d+ · \d+ kg · /.test(t.text)));
    check(tapOk.length===taps.length,'touch: canvas taps show short name, ID and mass (scratches and bend, or break force): '+taps.map(t=>t.name+' -> '+(t.hit||'nothing')).join('; '),taps);
    check(log.every(l=>l.fits),'R3-7 (touch fit case): #feedback never overflows at 390 px ('+log.length+' steps)');
    check(errors.length===0,'touch: zero page errors '+errors.join(' | '));
    write('touch.json',{log,taps,identity:tr.ids,events:tr.events,messages:tr.messages});
    summary.touch={steps:log.map(l=>[l.step,l.feedback,l.chip]),taps,roof:tr.events.find(e=>e.type==='roofLanded')||null,fit:tr.events.find(e=>e.type==='fit')||null};
    await context.close();
  }

  // ── Round 3, touch 390x844: drive pad after pinning, slow axle tap, camera reset, and a
  // stranger-style run (open-loop 40 px pad pulses from the spot learned while holding a load).
  if(!only||only==='touch'||only==='r3'){
    const {page,errors,context}=await open(browser,'?shed',{width:390,height:844},{hasTouch:true,isMobile:true,deviceScaleFactor:1});
    const cdp=await context.newCDPSession(page);
    const touch=async(type,x,y,id=1)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id,radiusX:4,radiusY:4,force:1}]});
    const center=async sel=>page.evaluate(s=>{const e=document.querySelector(s);if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return r.width&&r.height?[r.left+r.width/2,r.top+r.height/2]:null},sel);
    const step=s=>page.evaluate(s=>{for(let t=0;t<s-1e-9;t+=1/90)yard.advance(1/90);yard.draw(1/15);yard.api.dash.sync()},s);
    const tap=async sel=>{const c=await center(sel);if(!c)throw Error('not visible: '+sel);await touch('touchStart',c[0],c[1]);await step(.05);await touch('touchEnd');await step(.05);return c};
    const tray=()=>page.evaluate(()=>[...document.querySelectorAll('#optionsBar button')].map(b=>b.textContent.trim()));
    const tapText=async txt=>{const c=await page.evaluate(t=>{const b=[...document.querySelectorAll('#optionsBar button')].find(b=>b.textContent.trim()===t);if(!b)return null;const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},txt);
      if(!c)throw Error('no tray button '+txt+' in '+(await tray()).join('/'));await touch('touchStart',c[0],c[1]);await touch('touchEnd');await step(.05);return c};
    const S0=()=>page.evaluate(()=>{const S=yard.shed,m=yard.machines[0],fb=document.getElementById('feedback');return {t:S.t,x:m.x,z:m.z,v:m.v,yaw:m.yaw,held:yard.tether.held?.name||null,anch:S.axle.anchored,pinned:yard.mutant.items(m).map(a=>a.slot),
      fb:fb.textContent,fits:fb.scrollWidth<=fb.clientWidth+1,n:S.stage().n,cam:document.getElementById('navCam').textContent.trim(),specs:document.getElementById('specs').hidden}});
    const pulse=async(at,dy,sec)=>{await touch('touchStart',at[0],at[1],2);await step(.03);await touch('touchMove',at[0],at[1]+dy,2);await step(sec);const s=await S0();await touch('touchEnd',0,0,2);await step(.05);return s};
    const log=[];const L=async(name,extra={})=>{const s=await S0();log.push({step:name,...s,...extra});return s};
    await page.evaluate(()=>{yard.resize();yard.draw(.016);yard.api.dash.sync()});
    await L('load');
    // Camera reset: cycle to Bumper, then New tide from the Yard menu path.
    for(let i=0;i<5&&(await S0()).cam!=='Bumper';i++)await tap('#navCam');
    const camBefore=(await S0()).cam;await page.evaluate(()=>yard.api.mountain.restart());await step(.2);const camAfter=(await S0()).cam;
    check(camBefore==='Bumper'&&camAfter==='Track','R3-6: camera Bumper -> New tide -> '+camAfter);
    // Stranger run. 1. GRAB (button), learn the pad centre while the load is held.
    await tap('#grip');await step(.3);await L('grab');
    const learned=await center('#left');
    // 2. 40 px pushes up until the axle tears off.
    for(let i=0;i<8&&(await S0()).anch;i++)log.push({step:'pull pulse',...await pulse(learned,-40,.8)});
    await step(1.2);await L('pulled');
    // 3. Mount -> Left wing.
    await tap('#playMount');await tapText('Left wing');await step(.5);const pinned=await L('pinned',{learned});
    // R3-1 here: same spot, 40 px up, 1 s, axle pinned.
    const fwd=await pulse(learned,-40,1.0);log.push({step:'R3-1 forward 40 px',...fwd});await step(1.5);
    const back=await pulse(learned,40,1.0);log.push({step:'R3-1 back 40 px',...back});await step(1.5);
    const pads=await page.evaluate(()=>yard.shed.events.filter(e=>e.type==='pad'&&e.pad==='left'));
    const held=pads.find(p=>p.hasLoad),pin=pads.find(p=>p.pinned);
    const shift=held&&pin?Math.hypot(held.centre[0]-pin.centre[0],held.centre[1]-pin.centre[1]):0;
    const k=pin?pin.width*.36:1,oldW=pin?Math.max(0,Math.min(1,(-((learned[1]-40)-pin.centre[1])/k-.09)/.91)):null;
    check(fwd.v>1.5&&back.v< -.5&&shift>30,'R3-1: pad centre '+JSON.stringify(held?.centre)+' holding -> '+JSON.stringify(pin?.centre)+' pinned (shift '+shift.toFixed(1)+' px); 40 px up from the learned spot: v '+fwd.v.toFixed(2)+' m/s (round-2 mapping W = '+oldW?.toFixed(3)+'), 40 px back: v '+back.v.toFixed(2),{pads,learned,fwd,back});
    // 4. Pulses toward the nearer brace until one breaks (Back = east when west of the braces).
    const dir=(await S0()).x< -16.3?40:-40;
    for(let i=0;i<30&&!(await page.evaluate(()=>yard.shed.events.some(e=>e.type==='break')));i++)log.push({step:'aim pulse',...await pulse(learned,dir,.4)});
    for(let i=0;i<6;i++)log.push({step:'after break pulse',...await pulse(learned,dir,.4)});
    await step(4);await L('roof down');
    // 5. Forward pulses west to the press front, Build -> Detach.
    for(let i=0;i<40&&(await S0()).x>-20.5;i++)log.push({step:'forward pulse',...await pulse(learned,-40,.4)});
    await step(1.5);await L('at press');
    await tap('#dockBuild');await tapText('Detach');await step(1.5);
    const onScreen=await page.evaluate(()=>{const S=yard.shed,p=S.axle.root.getWorldPosition(S.socket.clone());yard.draw(.016);p.project(yard.camera);return Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z<1});
    await L('detached',{onScreen});
    // 6. Slow tap on the axle (0.5 s sim between down and up; several seconds of real time here).
    const ax=await page.evaluate(()=>{const S=yard.shed,p=S.axle.root.getWorldPosition(S.socket.clone());yard.draw(.016);p.project(yard.camera);const r=document.getElementById('view').getBoundingClientRect();return [r.left+(p.x+1)/2*r.width,r.top+(1-p.y)/2*r.height]});
    const t0=Date.now();await touch('touchStart',ax[0],ax[1],4);await step(.5);await touch('touchEnd',0,0,4);const ms=Date.now()-t0;await step(.3);
    const slow=await L('slow tap',{at:ax,ms});
    check(slow.held==='Last axle'&&ms>280,'R3-4: slow tap on the axle ('+ms+' ms real time) grabs it: held '+slow.held);
    if(slow.held!=='Last axle'){await tap('#grip');await step(.3)}
    const g2=await L('held for pass');
    // 7. Pass -> Smasher; screenshot at once, no sim step.
    await tap('#playPass');const passTray=await tray();
    const c=await page.evaluate(()=>{const b=[...document.querySelectorAll('#optionsBar button')].find(b=>/Smasher/.test(b.textContent));if(!b)return null;const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
    if(c){await touch('touchStart',c[0],c[1]);await touch('touchEnd')}
    const shot=await page.screenshot({clip:{x:0,y:100,width:390,height:500}});
    const mean=await page.evaluate(b64=>new Promise(res=>{const im=new Image();im.onload=()=>{const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,cv.width,cv.height).data;let s=0;for(let i=0;i<d.length;i+=4)s+=.299*d[i]+.587*d[i+1]+.114*d[i+2];res(s/(d.length/4))};im.src='data:image/png;base64,'+b64}),shot.toString('base64'));
    check(c&&mean>40,'R3-6: frame right after Pass -> Smasher is not black (mean luminance '+mean.toFixed(1)+', tray '+passTray.join('/')+')');
    await step(12);await L('pressed');
    const tr=await page.evaluate(()=>{const S=yard.shed;return {events:S.events,ticks:S.ticks,steps:S.steps}});
    const ev=t=>tr.events.filter(e=>e.type===t);
    const fedBy=ev('axleFed').length&&ev('press').some(e=>e.source==='Last axle');
    check(ev('break').length===1&&fedBy,'stranger run: 1 break ('+ev('break').map(e=>e.bay)+'), roof '+JSON.stringify(ev('roofLanded').map(e=>e.where))+', axle pressed after Pass: '+fedBy);
    check(onScreen&&ev('drop')[0]?.inPress===false,'R3-5 (touch): detached axle on screen and out of the mouth '+JSON.stringify(ev('drop')[0]));
    const longest=Math.max(...tr.ticks.map(s=>s.length));
    check(tr.ticks.every(s=>s.length<=51)&&log.every(l=>l.fits),'R3-7: '+tr.ticks.length+' ticker lines, longest '+longest+' chars, #feedback never overflows at 390 px',tr.ticks);
    check(log.every(l=>l.specs),'R3-7: #specs (mass badge) hidden throughout');
    const st=tr.steps.map(s=>s.n);
    check(st.every((n,i)=>!i||n>=st[i-1]),'stranger run: steps '+st.join('>'));
    check(errors.length===0,'R3 touch: zero page errors '+errors.join(' | '));
    write('stranger.json',{log,events:tr.events,ticks:tr.ticks,steps:tr.steps});
    summary.stranger={steps:log.filter(l=>!/pulse/.test(l.step)).map(l=>[l.step,l.fb,+l.x.toFixed(2),+l.v.toFixed(2)]),fwd,back,pads,shift,oldW,mean,ticks:tr.ticks.length,longest};
    await context.close();
  }

  // ── Takes: the player's own camera at 390x844 with the catch/break/landing framing, driven.
  if(takes&&(!only||only==='takes'))for(const kind of ['road','press']){
    const {page,errors,context}=await open(browser,'?shed',{width:390,height:844},{hasTouch:true,isMobile:true,deviceScaleFactor:1});
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'shed-take-'));
    await page.evaluate(kind=>{H.install();yard.reset();yard.pick(0);yard.shed.start();H.ctl=[0,0,false];H.pull();H.toX(kind==='road'?-15.7:-13.6,2);yard.mutant.mount('left');
      H.ctl=H.lineCtl(kind==='road'?-2.5:3);yard.resize();yard.draw(0);yard.api.dash.sync()},kind);
    // Round 3: the take runs 7.5 s; the press take runs at least until the roof has been fed plus 2 s (max 12 s).
    // Per frame: camera distance to the rig; once landed, is the roof inside the frame; while the press
    // feeds it, is it inside the frame; at the catch, are the end labels inside the frame.
    const fps=15;let T=7.5;const stills=[],pend={},cam=[];
    for(let i=0;i<=T*fps;i++){
      const st=await page.evaluate(([i,fps])=>{if(i){for(let k=0;k<6;k++)yard.advance(1/90)}const S=yard.shed,br=S.events.find(e=>e.type==='break');
        if(!H.braked&&br&&S.t>br.t+.5){H.ctl=[0,0,true];H.braked=true}yard.draw(1/fps);yard.api.dash.sync();
        const C=yard.camera,m=yard.machines[0],R=S.roofBodies[0],inF=v=>{const p=v.clone().project(C);return Math.abs(p.x)<=1&&Math.abs(p.y)<=1&&p.z<1};
        const tb=yard.scene.getObjectByName('Shed tag bent'),ts=yard.scene.getObjectByName('Shed tag straight');
        return {t:S.t,ev:S.events.map(e=>e.type),frame:S.frame,dRig:C.position.distanceTo(m.root.position),landed:!!R?.result,roofIn:R?inF(R.p.root.getWorldPosition(S.socket.clone())):null,
          pressing:!!R?.p.pressing,fed:!!R?.fed,tags:tb.visible&&ts.visible&&inF(tb.position)&&inF(ts.position)}},[i,fps]);
      cam.push(st);
      if(kind==='press'){const f=cam.findIndex(c=>c.fed);T=Math.min(12,f>=0?Math.max(7.5,f/fps+2):12)}
      const png=await page.screenshot();fs.writeFileSync(path.join(dir,String(i).padStart(4,'0')+'.png'),png);
      for(const [ev,name,lag] of [['catch','catch',4],['break','break',5],['roofLanded','landing',0]]){
        if(pend[name]==null&&st.ev.includes(ev))pend[name]=i;
        if(pend[name]!=null&&!stills.includes(name)&&i>=pend[name]+lag){fs.writeFileSync(path.join(out,'still-'+kind+'-'+name+'.png'),png);stills.push(name)}
      }
    }
    execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(fps),'-i',path.join(dir,'%04d.png'),
      '-vf','scale=390:-2','-c:v','libvpx-vp9','-b:v','0','-crf','34','-pix_fmt','yuv420p',path.join(out,'take-'+kind+'.webm')]);
    fs.rmSync(dir,{recursive:true,force:true});
    const land=await page.evaluate(()=>yard.shed.events.find(e=>e.type==='roofLanded')||null);
    const minD=Math.min(...cam.map(c=>c.dRig)),after=cam.filter(c=>c.landed&&!c.pressing&&!c.fed),feed=cam.filter(c=>c.pressing),atCatch=cam[pend.catch??0];
    check(minD>=10&&after.length&&after.every(c=>c.roofIn)&&(kind!=='press'||feed.length&&feed.every(c=>c.roofIn))&&atCatch?.tags,
      'R3-6/7 take '+kind+': camera >= '+minD.toFixed(1)+' m from the rig on every frame; roof in frame '+after.filter(c=>c.roofIn).length+'/'+after.length+' frames after landing'+(kind==='press'?', '+feed.filter(c=>c.roofIn).length+'/'+feed.length+' while fed':'')+'; end labels in frame at the catch: '+atCatch?.tags,
      {frames:cam.map(c=>[+c.t.toFixed(3),c.frame?.kind||null,+c.dRig.toFixed(2),c.roofIn,c.pressing])});
    check(errors.length===0&&land&&land.where===(kind==='road'?'lane':'pressMouth')&&['catch','break','landing'].every(n=>stills.includes(n)),'take '+kind+' (player camera, 390x844): roof '+(land?land.where+' x '+land.centroid[0]:'not landed')+'; stills '+['catch','break','landing'].filter(n=>stills.includes(n)).join(', '));
    await context.close();
  }
  await browser.close();

  // ── Regression 2: tests/sled.cjs --no-takes byte-identical CSVs.
  if(sledBase&&!only){
    execFileSync(process.execPath,[path.join(__dirname,'sled.cjs'),'--no-takes'],{stdio:'inherit',env:process.env});
    for(const f of ['A.csv','B.csv','B-disconnected.csv']){
      const a=fs.readFileSync(path.join(sledBase,f)),b=fs.readFileSync(path.join(here,'leonidas/runs/sled',f));
      check(Buffer.compare(a,b)===0,'sled regression: '+f+' byte-identical to '+sledBase);
    }
  }

  if(!only)Object.assign(summary,{p1,p3,p4:{A:runA.ids,B:runB.ids,brick:runB.brick,pressEvent:runB.pressEvent},
    driven:{road:{roofs:driven.road.roofs,carrier:driven.road.carrier,laneFirst:driven.road.laneFirst},press:{roofs:driven.press.roofs,carrier:driven.press.carrier}},checks,failures});
  if(!only)write('summary.json',summary);
  console.log(failures?failures+' check(s) failed':'all checks passed');
  process.exit(failures?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
