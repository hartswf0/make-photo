import R from '@dimforge/rapier3d-compat';
import './patterns.js';
import './rattle/check.js';
await R.init();
export const allowed={kind:['shuttle','gates','wheel'],bore:[18,19,20,22,24],depth:[16,17.6,19.2,24,32,36],slope:[35,45,55,65],phase:[0,.1,.2,.3],stir:[0,4,8]};
export function parse(P){
 const spec={};
 for(let [k,values] of Object.entries(allowed)){
  const m=P.match(new RegExp('\\b'+k+'=([a-z0-9.]+)','g'));
  if(m?.length!==1)throw Error('Specify '+k+' once');
  let v=m[0].split('=')[1];spec[k]=k==='kind'?v:Number(v);
  if(!values.includes(spec[k]))throw Error(k+' allows '+values.join(', '));
 }
 return spec;
}
export function unit(idea,M,kind,bore,depth,slope,phase,stir){
 const P=idea+'\nBuild kind='+kind+' bore='+bore+' depth='+depth+' slope='+slope+' phase='+phase+' stir='+stir+'\nUse millimetres, hopper angle above horizontal and fractional phase. Test one exit per request. Report jams and extras.';
 return {P,M,spec:parse(P)};
}
export const seeds=[
 unit('Isolate one ball in a travelling drawer. Move the outlet six studs away and use a three-stud crank.','Protect the follower. Compare a steeper funnel against a narrower inlet.','shuttle',19,19.2,55,0,0),
 unit('Close the upper stop before withdrawing the lower one.','Resolve double feeds by advancing closure, then reduce spacing.','gates',19,17.6,55,.1,4),
 unit('Index opposing through pockets half a turn under a fixed mask.','Separate loading from discharge. Tighten the pocket before increasing speed.','wheel',20,19.2,55,0,4),
 unit('Challenge the meter with room for a batch.','When two emerge shorten the chamber without changing the chute.','shuttle',24,36,35,0,0),
 unit('Keep the inlet open briefly as the outlet starts to move.','Advance upper closure until no extra ball escapes.','gates',24,36,35,.3,0),
 unit('Try a nearly line-to-line rotor fit.','When a ball hangs at the lip add width and keep the drive slow.','wheel',18,16,65,0,0)
];
const pi=Math.PI, {sin,cos}=Math, vec=(x,y,z)=>({x,y,z}), clamp=t=>Math.max(0,Math.min(1,t));
export const cases=[
 {title:'Queue',d:16,n:4,mu:.24,seed:1},
 {title:'Five A',d:16,n:5,mu:.24,pair:0,seed:2},
 {title:'Five B',d:16,n:5,mu:.24,pair:1,seed:2},
 {title:'Small',d:15.5,n:10,mu:.19,seed:3},
 {title:'Large',d:16.5,n:12,mu:.4,seed:4},
 {title:'Last ball',d:16.4,n:1,mu:.28,seed:5},
 {title:'Offset',d:15.8,n:16,mu:.31,seed:23},
 {title:'High grip',d:16.3,n:20,mu:.5,seed:63},
 {title:'Bulk · 300',d:16,n:300,mu:.28,seed:13}
];
export const hz=360, warm=0.7, period=2.4, duration=warm+period+.35;
export function machine(s,test=cases[0]){
 const world=new R.World(vec(0,-9810,0)); world.lengthUnit=100;world.timestep=1/hz;world.numSolverIterations=6;world.integrationParameters.normalizedAllowedLinearError=.0001;world.integrationParameters.contact_natural_frequency=600;world.integrationParameters.numInternalPgsIterations=2;
 const parts=[],balls=[],events=[],{kind,bore:b,depth:h,slope,phase,stir}=s,{d,mu,n}=test;
 let seed=test.seed,random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const gate=kind==='gates',wheel=kind==='wheel',H=wheel?19.2:h,Y=H+29,r=b/2,t=slope*pi/180,L=(64-r)/cos(t),top=Y+sin(t)*L;
 const body=(x,y,z,move)=>{const q=move?R.RigidBodyDesc.kinematicPositionBased():R.RigidBodyDesc.fixed();return world.createRigidBody(q.setTranslation(x,y,z))};
 const frame=body(0,0,0,false);
 function box(type,x,y,z,w,a,l,rb=frame,rx=0,rz=0){
  let c=R.ColliderDesc.cuboid(w/2,a/2,l/2).setTranslation(x,y,z).setFriction(mu).setRotation({w:cos((rx+rz)/2),x:sin(rx/2),y:0,z:sin(rz/2)});
  parts.push({type,size:[w,a,l],c:world.createCollider(c,rb)});
 }
 function plate(y,center,w,type='deck'){
 for(let side of [-1,1]){
  box(type,center+side*(w/2+52),y,0,104,4,110);
  box(type,center,y,side*(w/2+22),w,4,44);
 }}
 for(let i of [-1,1]){
   // Inner faces meet at the throat, square hopper in plan.
   let u=(r+64)/2+1.5*sin(t),v=(Y+top)/2-1.5*cos(t);
   box('slope',i*u,v,0,L,3,130,frame,0,i*t);
   box('slope',0,v,i*u,130,3,L,frame,-i*t,0);
   box('bin',i*65.5,top+56,0,3,112,132);
   box('bin',0,top+56,i*65.5,132,112,3);
   box('neck',i*(r+2),H+15,0,4,28,b+8);
   box('neck',0,H+15,i*(r+2),b,28,4);
 }
 let moving=body(wheel?24:0,0,0,true),upper;
 if(gate){
  for(let i of [-1,1]){
   box('neck',i*(r+2),H/2,0,4,H,b+8);
   box('neck',0,H/2,i*(r+2),b,H,4);
  }
  upper=body(-b,0,0,true);
  box('moving',0,-1,0,b,2,b,moving);
  box('moving',0,H+1,0,b,2,b,upper);
 }else{
  plate(-2,48,24);plate(H+2.8,0,b,'mask');
  if(wheel){
   const w=48-h;
   box('moving',0,H/2,0,w,H,h,moving);
   for(let i of [-1,1]){
    box('moving',i*(24+h/2+6),H/2,0,12,H,h,moving);
    box('moving',0,H/2,i*(h/2+11),72+h,H,22,moving);
   }
  }else for(let i of [-1,1]){
   if(i===1)box('moving',42,H/2,0,60,H,40,moving);
   else{
    box('moving',-46,H/2,0,52,H,40,moving);
    const vertices=[-12,0,12].flatMap(z=>[-20,0,z,-12,0,z,-12,H-4.8,z,-20,H,z]);
    const c=R.ColliderDesc.convexHull(new Float32Array(vertices)).setFriction(mu);
    parts.push({type:'ramp',vertices,c:world.createCollider(c,moving)});
   }
   box('moving',-4,H/2,i*16,32,H,8,moving);
  }
 }
 const ag=stir?body(0,Y+13,0,true):null;
 if(ag)box('paddle',-r-2,0,0,3,7,12,ag);
 const out=gate?0:48;
 for(let i of [-1,1]){
  box('exit',out+i*15,-21,0,3,34,30);
  box('exit',out,-21,i*15,30,34,3);
 }
 function ball(x,y,z){
  let rb=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setCcdEnabled(true).setLinearDamping(.08).setAngularDamping(.18));
  let c=world.createCollider(R.ColliderDesc.ball(d/2).setFriction(mu).setRestitution(.12).setMass(.003),rb);
  balls.push({rb,c,id:balls.length,done:false});
 }
 if(test.pair!==undefined) for(let [x,y,z] of PatternScout.pair(d)[test.pair])ball(x,top+y,z);
 else{
  let k=Math.min(n,Math.floor((Y-2)/(d+.25)));
  for(let i=0;i<k;i++) ball(0,(i+.5)*(d+.25),0);
  for(let j=0;j<n-k;j++){
   let col=(j*23%49)%7-3,row=Math.floor(j*23%49/7)-3;
   ball(col*17.45+(random()-.5)*.7,top+9+Math.floor(j/49)*17.45,row*17.45+(random()-.5)*.7);
  }
 }
 let cycle=0,tick=0,peak=0,clipped=0,exits=0,bad=0,overlap=0;
 function step(){
   tick++;
   let time=tick/hz,f=clamp((time-warm)/period),stroke=(1-cos(2*pi*f))/2;
   if(gate){
    let shut=clamp((f-phase)/.07)-clamp((f-.77)/.07),open=clamp((f-.26)/.07)-clamp((f-.60)/.07);
    upper.setNextKinematicTranslation(vec(b*(shut-1),0,0));
    moving.setNextKinematicTranslation(vec(b*open,0,0));
   }else if(wheel){
    let angle=pi*(cycle+.5-.5*cos(pi*f));moving.setNextKinematicRotation({w:cos(angle/2),x:0,y:sin(angle/2),z:0});
   }else moving.setNextKinematicTranslation(vec(stroke*48,0,0));
   if(ag)ag.setNextKinematicTranslation(vec(stir*(.5-.5*cos(6*pi*f)),Y+13,0));
   world.step();
   let worst=0;
   for(let a of balls){
    if(a.done)continue;
    const p=a.rb.translation();
    if(p.y < -30){
     a.done=true;const ok=Math.abs(p.x-out)<=14&&Math.abs(p.z)<=14&&time>warm;
     if(ok)exits++;else bad++;
     events.push({t:+time.toFixed(3),ball:a.id,event:ok?'exit':'leak'});
    }else if(p.y<H+10){
     world.contactPairsWith(a.c,c=>world.contactPair(a.c,c,m=>{
       for(let i=0;i<m.numContacts();i++)worst=Math.max(worst,-m.contactDist(i));
     }));
    }
   }
   peak=Math.max(peak,worst);
   overlap=worst>1?overlap+1:0;
   if(overlap===4&&!clipped){clipped=1;events.push({t:+time.toFixed(3),event:'pinch'});}
 }
 function result(){
  const blocked=balls.some(a=>!a.done&&a.rb.translation().y<-3);
  const status=bad?'leak':exits>1?'double':clipped?'pinch':blocked?'blocked':!exits?'no exit':'single';
  return {case:test.title,status,exits,peak:+peak.toFixed(2),events:[...events]};
 }
 function continueCycle(){
  if(tick/hz<duration)throw Error('Cycle still active');
  cycle++;tick=peak=clipped=exits=bad=overlap=0;events.length=0;
 }
 return {parts,balls,step,result,continueCycle,H,top,out,d,get time(){return tick/hz},free:()=>world.free()};
}
export function run(s,c){let m=machine(s,c);try{while(m.time<duration)m.step();return m.result()}finally{m.free()}}
export async function evaluate(spec,heldOut=false){
 const traces=cases.slice(heldOut?5:0,heldOut?8:5).map(c=>run(spec,c));
 let score=traces.reduce((a,q)=>a+({single:10,'no exit':0,double:-12,pinch:-6,leak:-18,blocked:-6}[q.status])-Math.min(q.peak,4)*.2,0);
 return {score:+score.toFixed(3),traces};
}
