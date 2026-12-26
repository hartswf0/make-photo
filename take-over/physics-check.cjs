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
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:393,height:812},hasTouch:true,isMobile:true});
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>1});
  await page.goto(process.env.GAME_URL||'http://localhost:8000/take-over/');
  await page.waitForFunction(()=>window.document.querySelector('#job')&&typeof A!=='undefined'&&A&&stage.physics,null,{polling:150});
  const {result,errors,k,rigs,bricks}=await page.evaluate(test,Array.from({length:60},(_,i)=>i+1));
  console.log({trials:k,rigs,bricks,maxGap:Math.max(...result.map(r=>r.gap)),errors});
  if(errors.length||k!==157||rigs!==97||bricks!==6753)process.exitCode=1
  const reactions=await page.evaluate(checkScenes,Array.from({length:60},(_,i)=>i+1));
  console.log({rescuePairs:reactions.k,errors:reactions.errors});
  if(reactions.errors.length||reactions.k!==60)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
