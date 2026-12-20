// LEONIDAS · sled load-path test for mountain-build.html (?sled).
//
// Written BEFORE the first run of this file:
//   Variable        : box position p on the sled, moved only by the transfer
//                     linkage (mode B: p = min(L, ratio * sled travel); mode A: p = 0).
//   Held controls   : identical scripted throttle u(t) = min(1, t/2) for 12 s,
//                     same rig (refuse truck, 12000 kg), same sled frame 1500 kg,
//                     same box 6000 kg, same lane (x -71 -> east, z 66, flat at -4.65),
//                     same mu_pan 0.6, mu_traction 0.45, rolling coefficients.
//   Predicted sign  : B carries more pan load (peak Npan_B > Npan_A), so it covers
//                     less distance at 12 s (x_B < x_A), and near the end
//                     (10-12 s) shows a higher drawbar pull and higher drive slip.
//   Units           : distance m, speed m/s, forces and loads N, slip dimensionless.
//   Falsifier       : |x_A(12 s) - x_B(12 s)| < 0.05 m, or B with transfer
//                     disconnected differs from A (any trace value).
//   Integrity checks: no ?sled flag -> refuse-truck baseline unchanged
//                     (v = 5.54 @1 s, 9.58 @2 s, plateau 16.2, within 0.01);
//                     same inputs on a fresh page -> identical traces;
//                     equal contact coefficients (mu_pan = sled rolling) -> A and B
//                     motion identical, since total sled resistance no longer depends on p.
//                     Recorded, not asserted: mu_pan = 0 alone (rear rolling c_rr*N_rear
//                     still depends on p, so B is expected to be slightly AHEAD there),
//                     and mu_pan = 0 with c_rr = 0 (expected bit-identical motion).
//
// Run:  NODE_PATH=/opt/node-tools/node_modules node tests/sled.cjs [--no-takes]
// Out:  leonidas/runs/sled/{A,B,B-disconnected}.csv, summary.json,
//       take-A.webm, take-B.webm, still-{A,B}.png (11 s), still-{A,B}-{6,12}s.png
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const here=path.join(__dirname,'..'),game='file://'+path.join(here,'mountain-build.html');
const out=path.join(here,'leonidas/runs/sled');fs.mkdirSync(out,{recursive:true});
const takes=!process.argv.includes('--no-takes');
const ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'];
let failures=0;
const check=(ok,label)=>{console.log((ok?'PASS ':'FAIL ')+label);if(!ok)failures++};

async function open(browser,query,viewport={width:640,height:360}){
  const page=await browser.newPage({viewport}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{window.requestAnimationFrame=fn=>{window.fn=fn;return 42}});
  await page.goto(game+query);
  await page.waitForFunction(()=>!!window.yard,null,{timeout:180000});
  return {page,errors};
}

// The scripted throttle is passed as source so every run uses the same function.
const THROTTLE='t=>Math.min(1,t/2)';
async function run(page,opts){
  return page.evaluate(([opts,thr])=>{
    yard.renderer.render=()=>{};
    yard.reset();yard.pick(1);
    yard.sled.start(opts);yard.sled.throttleTrace(eval(thr));
    yard.sled.step(12);
    return {K:yard.sled.K,mode:yard.sled.mode,transfer:yard.sled.transfer,trace:yard.sled.trace};
  },[opts,THROTTLE]);
}
const COLS=['t','u','x','xSled','v','vSled','p','Npan','Nrear','Fpan','Fdraw','Ndrive','Nfront','Fe','Ft','slip','vWheel'];
const csv=trace=>COLS.join(',')+'\n'+trace.map(r=>COLS.map(k=>+r[k].toFixed(6)).join(',')).join('\n')+'\n';
function summarize(r){
  const T=r.trace,last=T[T.length-1],end=T.filter(q=>q.t>=10-1e-9);
  const max=(a,k)=>Math.max(...a.map(q=>q[k])),min=(a,k)=>Math.min(...a.map(q=>q[k]));
  return {mode:r.mode,transfer:r.transfer,steps:T.length,
    finalDistance_m:last.x,finalSledDistance_m:last.xSled,finalSpeed_ms:last.v,finalBoxPos_m:last.p,
    peakNpan_N:max(T,'Npan'),peakSlip:max(T,'slip'),peakDrawbar_N:max(T,'Fdraw'),minFrontLoad_N:min(T,'Nfront'),
    endWindow_10to12s:{peakSlip:max(end,'slip'),meanDrawbar_N:end.reduce((s,q)=>s+q.Fdraw,0)/end.length,meanNpan_N:end.reduce((s,q)=>s+q.Npan,0)/end.length}};
}
const same=(a,b)=>JSON.stringify(a.trace)===JSON.stringify(b.trace);
// Motion columns only: p, Npan, Nrear and Fpan differ between modes by construction.
const MOTION=['t','u','x','xSled','v','vSled','Fdraw','Ndrive','Nfront','Fe','Ft','slip','vWheel'];
const motionGap=(a,b)=>Math.max(...a.trace.map((r,i)=>Math.max(...MOTION.map(k=>Math.abs(r[k]-b.trace[i][k])))));

(async()=>{
  const browser=await chromium.launch({args:ARGS});

  // 1. No flag: the default drive servo is untouched.
  {
    const {page,errors}=await open(browser,'');
    const r=await page.evaluate(()=>{
      yard.renderer.render=()=>{};
      const before=[typeof yard.sled,typeof yard.api.sled];
      yard.reset();yard.pick(1);const m=yard.machines[1];m.x=-80;m.z=66;m.yaw=Math.PI/2;m.v=0;
      Object.defineProperty(yard.bucket.take,'active',{get:()=>true,configurable:true});
      yard.bucket.take.driving=()=>[1,0,false];
      const v=[];for(let i=0;i<6;i++){yard.advance(1);v.push(m.v)}
      return {before,v};
    });
    console.log('no-flag v@1..6 s',r.v.map(x=>x.toFixed(3)).join(' '));
    check(r.before.join()==='undefined,undefined','no flag: yard.sled and api.sled are undefined');
    check(Math.abs(r.v[0]-5.54)<.01&&Math.abs(r.v[1]-9.58)<.01&&Math.abs(r.v[4]-16.2)<.01,'no flag: refuse truck 5.54@1s, 9.58@2s, 16.2 plateau');
    check(errors.length===0,'no flag: zero page errors '+errors.join(' | '));
    fs.writeFileSync(path.join(out,'regression.json'),JSON.stringify({query:'',v_at_1_to_6s:r.v},null,1));
    await page.close();
  }

  // 2-3. A, B, B with transfer disconnected, plus mu_pan = 0 ablation.
  const {page,errors}=await open(browser,'?sled');
  const A=await run(page,{mode:'A'}),B=await run(page,{mode:'B'}),Bd=await run(page,{mode:'B',transfer:false});
  const Aeq=await run(page,{mode:'A',muPan:.02}),Beq=await run(page,{mode:'B',muPan:.02});
  const A0=await run(page,{mode:'A',muPan:0}),B0=await run(page,{mode:'B',muPan:0});
  const A00=await run(page,{mode:'A',muPan:0,sledRolling:0}),B00=await run(page,{mode:'B',muPan:0,sledRolling:0});
  check(errors.length===0,'?sled: zero page errors '+errors.join(' | '));
  await page.close();
  fs.writeFileSync(path.join(out,'A.csv'),csv(A.trace));
  fs.writeFileSync(path.join(out,'B.csv'),csv(B.trace));
  fs.writeFileSync(path.join(out,'B-disconnected.csv'),csv(Bd.trace));
  const ablation={
    equalCoefficients_muPan_eq_cRR_002:{maxMotionDiff:motionGap(Aeq,Beq),xA:Aeq.trace.at(-1).x,xB:Beq.trace.at(-1).x},
    muPan0:{maxMotionDiff:motionGap(A0,B0),xA:A0.trace.at(-1).x,xB:B0.trace.at(-1).x},
    muPan0_cRR0:{maxMotionDiff:motionGap(A00,B00),xA:A00.trace.at(-1).x,xB:B00.trace.at(-1).x}};
  console.log('ablation',JSON.stringify(ablation));
  check(ablation.equalCoefficients_muPan_eq_cRR_002.maxMotionDiff<1e-6,'ablation: mu_pan = c_rr makes A and B motion identical (<1e-6)');

  // 4. Same inputs on a fresh page give identical traces.
  {
    const {page}=await open(browser,'?sled');
    const A2=await run(page,{mode:'A'}),B2=await run(page,{mode:'B'}),Bd2=await run(page,{mode:'B',transfer:false});
    check(same(A,A2)&&same(B,B2)&&same(Bd,Bd2),'determinism: rerun traces identical (A, B, B-disconnected)');
    await page.close();
  }

  const sA=summarize(A),sB=summarize(B),sBd=summarize(Bd),gap=sA.finalDistance_m-sB.finalDistance_m;
  const prediction={
    distanceGap_m:gap,
    disconnectedEqualsA:same(A,Bd),
    falsified:Math.abs(gap)<.05||!same(A,Bd),
    sign:{BpanHigher:sB.peakNpan_N>sA.peakNpan_N,BshorterAt12s:gap>0,
      BdrawbarHigherEnd:sB.endWindow_10to12s.meanDrawbar_N>sA.endWindow_10to12s.meanDrawbar_N,
      BslipHigherEnd:sB.endWindow_10to12s.peakSlip>sA.endWindow_10to12s.peakSlip}
  };
  const summary={game:'mountain-build.html?sled',throttle:THROTTLE,duration_s:12,step_s:1/90,constants:A.K,
    A:sA,B:sB,'B-disconnected':sBd,ablation,prediction};
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,1));
  console.log(JSON.stringify({A:sA,B:sB,Bd:sBd,prediction},null,1));
  console.log(prediction.falsified?'PREDICTION FALSIFIED':'prediction not falsified (falsifier did not fire)');

  // 5. Existing quick check.
  {
    const {page,errors}=await open(browser,'?animal=Raccoon&studs&parts');
    await page.evaluate(()=>{yard.renderer.render=()=>{};yard.advance(1)});
    check(errors.length===0,'?animal=Raccoon&studs&parts: zero page errors '+errors.join(' | '));
    await page.close();
  }

  // Takes: deterministic sim time, one canvas capture per 1/15 s, encoded to webm.
  if(takes)for(const mode of ['A','B']){
    const {page,errors}=await open(browser,'?sled='+mode+'&side=1');
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sled-take-'));
    await page.evaluate(([mode,thr])=>{yard.reset();yard.pick(1);yard.sled.start({mode});yard.sled.side(1);yard.sled.throttleTrace(eval(thr));yard.resize();yard.draw(0)},[mode,THROTTLE]);
    const fps=15;
    for(let i=0;i<=12*fps;i++){
      const url=await page.evaluate(([i,fps])=>{if(i)yard.sled.step(1/fps);yard.draw(1/fps);return document.getElementById('view').toDataURL('image/png')},[i,fps]);
      const png=Buffer.from(url.split(',')[1],'base64');
      fs.writeFileSync(path.join(dir,String(i).padStart(4,'0')+'.png'),png);
      if(i===11*fps)fs.writeFileSync(path.join(out,'still-'+mode+'.png'),png);
      if(i===6*fps||i===12*fps)fs.writeFileSync(path.join(out,'still-'+mode+'-'+i/fps+'s.png'),png);
    }
    execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(fps),'-i',path.join(dir,'%04d.png'),
      '-vf','scale=640:-2','-c:v','libvpx-vp9','-b:v','0','-crf','36','-pix_fmt','yuv420p',path.join(out,'take-'+mode+'.webm')]);
    fs.rmSync(dir,{recursive:true,force:true});
    check(errors.length===0,'take '+mode+': zero page errors '+errors.join(' | '));
    await page.close();
  }

  await browser.close();
  console.log(failures?failures+' check(s) failed':'all checks passed');
  process.exit(failures?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
