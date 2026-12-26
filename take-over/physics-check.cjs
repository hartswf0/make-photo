// Serve the repository root, then run this file with Node and Playwright.
const {chromium}=require('playwright');
const test=ids=>{
 stage.renderer.render=(s,c)=>{s.updateMatrixWorld(true);c.updateMatrixWorld(true)};
 const run=(n,cb)=>{for(let i=0;i<n;i++){advance(A,0,false,false);stage.physics.step();cb?.(i)}};
 const errors=[],result=[];let k=0,rigs=0,bricks=0;
 for(const id of ids){
  try{
   watch=false;start(id,0);run(30);draw(.15);
   const ph=stage.physics;
   const g=ph.actors;
   rigs+=g.length;bricks+=ph.byID.size;
   const loose=[...ph.byID.values()].find(s=>!s.hard&&!s.group.groups&&s.local.y>1.6)||[...ph.byID.values()].find(s=>!s.hard);
   for(const s of [...g.map((z,j)=>z.groups[j%z.groups.length][0]),loose]){
    const p=s.local.clone().applyMatrix4(s.rest.matrixWorld);
    const was=ph.stats();ph.input([1,s.id,...p.toArray()]);
    const n=ph.stats().joints;
    let gap=0;
    if(s.group.groups&&n!==s.group.groups.length-1)throw Error('joint count');
    const t=performance.now();
    for(let j=0;j<10;j++){
     ph.input([2,s.id,p.x+(p.x<0?1:-1)*j*.23,p.y+j*.52,p.z+j*.13]);run(6)
    }
    const before=ph.stats();
    ph.input([3,s.id,p.x<0?11:-11,1,3]);
    run(170,i=>{if(i%5===0)gap=Math.max(gap,ph.stats().gap)});
    draw(.1);
    const after=ph.stats(),file=mpd(A,stage.snapshot);
    const record={id,part:s.file,ms:Math.round(performance.now()-t),gap:+gap.toFixed(4),hits:after.blows-was.blows,bust:after.bust-was.bust,thrown:after.falls-was.falls,n,loose:after.loose};
    if(gap>.35||!Number.isFinite(gap)||/NaN|Infinity/.test(file)||!after.loose&&!A.trouble||after.grab)errors.push(record);
    result.push(record);k++;
    ph.input([0]);run(3);draw(.1);
    if(A.trouble){A.misplay([4,1]);run(75);ph.input([0]);draw(.1)}
   }
  }catch(e){errors.push([id,e.message,e.stack?.slice(0,300)])}
 }
 return {k,rigs,bricks,errors,result}
}
;
const checkScenes=ids=>{
 const results=[],errors=[];
 stage.renderer.render=(s,c)=>{s.updateMatrixWorld(true);c.updateMatrixWorld(true)};
 const tick=n=>{for(let j=0;j<n;j++){
  advance(A,0,false,false);stage.physics.step()
 }draw(.05)};
 for(const id of ids){
  try{
   const simulate=s=>{
    watch=false;start(id,0);tick(8);
    const ph=stage.physics,log=ph.stats();
    A.misplay([2,null,1]);tick(s);
    const during=ph.stats(),before=A.step,was=A.trouble;
    A.misplay([4,1]);tick(155);
    const after=ph.stats(),history=A.company.history;
    return {before,was,after:after.launched,items:during.loose,saved:!A.trouble&&A.step===before,history}
   }
   const fast=simulate(62),slow=simulate(350);
   results.push({id,fast,slow});
   if(!slow.after||fast.after||!fast.saved||!slow.saved||!fast.was||!slow.was||!slow.history.some(h=>h[1]==='say'))errors.push([id,fast,slow])
  }catch(e){errors.push([id,e.message,e.stack.slice(0,300)])}
 }
 return {k:results.length,errors,results}
}
;
const checkHandling=ids=>{
 const omissions=[],errs=[],samples=[];let actors=0;
 stage.renderer.render=(s,c)=>{s.updateMatrixWorld(true);c.updateMatrixWorld(true)};
 const tick=n=>{for(let i=0;i<n;i++){advance(A,0,false,false);stage.physics.step()} draw(.04)};
 for(const id of ids){
  watch=false;start(id,0);tick(10);
  const ph=stage.physics;
  const one=(s)=>{const p=s.local.clone().applyMatrix4(s.rest.matrixWorld);ph.input([1,s.id,...p.toArray()]);return p}
  for(const a of ph.actors){
   actors++;if(a.voice<0)omissions.push([id,a.index,a.head.name]);
  }
  if(!ph.actors.length)continue;
  const actor=ph.actors[0],slot=actor.groups[[3,1,4,0][id%4]][0];
  let p=one(slot);tick(253);
  ph.input([0]);tick(10);
  p=one(slot);tick(90);
  for(const sign of [1,-1,1,-1,1]){ph.input([2,slot.id,p.x+sign,p.y+1,p.z]);tick(8)}
  tick(276);
  const h=A.company.history,said=h.filter(v=>v[1]=='say').map(v=>v[2][1]),wanted=[110,112,111,113][id%4];
  if(!said.includes(wanted)||!said.includes(115)||!said.includes(114))errs.push({id,said,wanted,h});
  samples.push({id,said})
 }
 return {actors,omissions,errs,samples}
}
;
const checkPlaymates=ids=>{
 stage.renderer.render=(s,c)=>{s.updateMatrixWorld(true);c.updateMatrixWorld(true)};
 const runs=[],errors=[];
 function tick(n){
   for(let i=0;i<n;i++){advance(A,0,false,false);stage.physics.step()}
   draw(.06)
 }
 for(const id of ids){
  try{
   watch=false;start(id,0);tick(10);
   let ph=stage.physics;
   const s={id};
   tick(1620);s.idle={...ph.story};
   if(s.idle.received<3||A.finish!==null||A.step!==0||ph.actors.length<2||/NaN|Infinity/.test(mpd(A,stage.snapshot)))errors.push(['idle',id]);
   const toss=(fast)=>{
    start(id,0);tick(25);ph=stage.physics;
    const [first,second]=ph.actors,g=first.body,other=ph.pos(second.body),p=ph.pos(g);
    const aim=other.clone().sub(p);const n=aim.length();
    aim.normalize();const launch=aim.clone().multiplyScalar(fast?24:11.3);
    launch.y+=fast?3:7;
    ph.input([1,g.id,...p.toArray()]);
    for(let i=1;i<=12;i++){
     const q=p.clone().addScaledVector(aim,i/12*Math.max(0,n-4));q.y+=1.4*i/12;
     ph.input([2,g.id,...q.toArray()]);tick(5)
    }
    ph.input([3,g.id,...launch.toArray()]);
    tick(fast?540:226);
    return {...ph.story,gap:ph.stats().gap,history:A.company.history}
   };
   s.soft=toss(false);s.fast=toss(true);
   if((!s.fast.duck&&!s.fast.history.some(q=>q[1]==="floored"))||(!s.soft.rush&&!s.soft.history.some(q=>q[1]==="floored")))errors.push(['response',id]);
   runs.push(s)
  }catch(e){errors.push([id,e.message,e.stack?.slice(0,330)])}
 }
 return {runs,errors}
}
;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:393,height:812},hasTouch:true,isMobile:true});
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
  await page.goto(process.env.GAME_URL||'http://localhost:8000/take-over/');
  await page.waitForFunction(()=>window.document.querySelector('#job')&&typeof A!=='undefined'&&A&&stage.physics,null,{polling:150});
  const {result,errors,k,rigs,bricks}=await page.evaluate(test,Array.from({length:60},(_,i)=>i+1));
  console.log({trials:k,rigs,bricks,maxGap:Math.max(...result.map(r=>r.gap)),errors});
  if(errors.length||k!==200||rigs!==140||bricks!==7243)process.exitCode=1
  const reactions=await page.evaluate(checkScenes,Array.from({length:60},(_,i)=>i+1));
  console.log({rescuePairs:reactions.k,errors:reactions.errors});
  if(reactions.errors.length||reactions.k!==60)process.exitCode=1
  const {actors,omissions,errs,samples}=await page.evaluate(checkHandling,Array.from({length:60},(_,i)=>i+1));
  console.log({mappedActors:actors-omissions.length,handlingScenes:samples.length,omissions,errs});
  if(omissions.length||errs.length||samples.length!==60)process.exitCode=1
  const batch=await page.evaluate(checkPlaymates,Array.from({length:60},(_,i)=>i+1));
  const catches=batch.runs.filter(r=>r.soft.caught).length,returns=batch.runs.filter(r=>r.fast.returns).length;
  console.log({idle:batch.runs.length,catches,returns,errors:batch.errors});
  if(batch.errors.length||batch.runs.length!==60||!catches||!returns)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
