// Produce a deterministic first-turn replay in mm. Only contact envelopes enter Rapier.
// The renderer gets ALL machine geometry from the MPD and official DAT dependencies.
import R from '@dimforge/rapier3d-compat';
import {writeFileSync} from 'node:fs';
import {pose} from './motion.mjs'
globalThis.gateTiming=process.argv[5]?Number(process.argv[5]):.30;
await R.init();
const key=process.argv[2],G=key==='G',Rim=key==='R',total=Number(process.argv[3]||300),d=Number(process.argv[4]||18.5),mu=.22;
const w=new R.World({x:0,y:-9810,z:0});w.lengthUnit=100;w.numSolverIterations=7;w.timestep=1/360;w.integrationParameters.contact_natural_frequency=600;w.integrationParameters.normalizedAllowedLinearError=.0001;w.integrationParameters.numInternalPgsIterations=2;
const xyz=(x,y,z)=>({x,y,z});
const fixed=w.createRigidBody(R.RigidBodyDesc.fixed()),act=(x=0,z=0)=>w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x,0,z));
function rect(x,y,z,a,b,c,rb=fixed){
 w.createCollider(R.ColliderDesc.cuboid(a/2,b/2,c/2).setTranslation(x,y,z).setFriction(mu).setRestitution(.08),rb)
}
const hull=(points,rb=fixed)=>w.createCollider(R.ColliderDesc.convexHull(new Float32Array(points.flat())).setFriction(mu),rb);
const outx=G?0:Rim?56:48,outz=Rim?8:0,deck=key==='D6'?16:19.2,dr=act(Rim?28:0,Rim?4:0),top=act();
function ring(x,y,z,r,h,outer){
 for(let i of [-1,1]){
  rect(x+i*(r+outer)*.5,y,z,outer-r,h,outer*2);
  rect(x,y,z+i*(r+outer)*.5,2*r,h,outer-r);
 }
}
ring(0,43.2,0,12,28.8,20);
for(let i=0;i<7;i++){
 let r=12+i*8,y=57.6+9.6*i;
 for(let k=0;k<4;k++){
  let points=[];
  for(let a of [-1,1])for(let [x,h] of [[r,y],[r,y+1.6],[r+8,y+9.6],[r+16,y+9.6],[r+16,y]]){
   let z=a*(r+16);
   for(let j=0;j<k;j++) [x,z]=[-z,x];
   points.push([x,h,z])
  }
  hull(points)
 }
}
ring(0,180,0,68,110.4,76);
if(G){
 rect(36,-3.2,0,96,6.4,24,dr);
 rect(-60,19.2,0,96,6.4,24,top);
 ring(0,8,0,12,16,20);
 ring(0,25.6,0,12,6.4,20);
}else{
 ring(outx,-4.8,outz,12,9.6,100);
 ring(0,25.6,0,12,6.4,100);
 if(!Rim){
  rect(-56,deck/2,0,72,deck,40,dr);rect(16,deck/2,0,8,deck,40,dr);
  for(let a of [-1,1])rect(-4,deck/2,a*16,32,deck,8,dr);
  hull([-12,12].flatMap(z=>[[-20,0,z],[-12,0,z],[-12,deck-4.8,z],[-20,deck,z]]),dr)
 }else{
  rect(0,9.6,0,32,19.2,48,dr);
  for(let a of [-1,1]){
   rect(44*a,9.6,0,8,19.2,48,dr);
   rect(28*a,9.6,20*a,24,19.2,8,dr);rect(28*a,9.6,-16*a,24,19.2,16,dr);
  }
 }
}
let cx=Rim?64:outx;
rect(cx,-81.6,outz+12,40,3.2,80);
for(let i of [-1,1]){rect(cx+i*16,-70.4,outz+12,8,19.2,80);rect(cx,-70.4,outz+12+i*36,24,19.2,8)}
let balls=[],seed=827,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<total;i++){
 let j=i-3,n=j*23%49;
 let p=i<3?[0,(i+.5)*(d+.1),0]:[(n%7-3)*(d+.45)+rand()-.5,136+Math.floor(j/49)*(d+.6),(Math.floor(n/7)-3)*(d+.45)+rand()-.5]
 let body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p).setLinearDamping(.1).setAngularDamping(.3).setCcdEnabled(true));
 let c=w.createCollider(R.ColliderDesc.ball(d/2).setMass(.003).setFriction(mu).setRestitution(.14),body);
 balls.push({body,c})
}
const data=[],fps=45,steps=144,events=[],offset=360;
let worst=0,limit=null;
for(let tick=-offset;tick<=steps*8;tick++){
 const t=tick/360,p=pose(key,t);
 if(Rim)dr.setNextKinematicRotation({x:0,y:Math.sin(p.rotor/2),z:0,w:Math.cos(p.rotor/2)});
 else if(G){dr.setNextKinematicTranslation(xyz(p.lower,0,0));top.setNextKinematicTranslation(xyz(p.upper,0,0))}
 else dr.setNextKinematicTranslation(xyz(p.shuttle,0,0));
 w.step();
 if(tick>=0){
  let frame=[];
  for(let i=0;i<total;i++){
   let b=balls[i],v=b.body.translation();
   if(v.y<32&&v.y>-10)w.contactPairsWith(b.c,c=>w.contactPair(b.c,c,m=>{for(let j=0;j<m.numContacts();j++)worst=Math.max(worst,-m.contactDist(j))}));
   if(v.y<-30&&!b.done){events.push({ball:i,t,x:v.x,z:v.z});b.done=true}
   if(worst>1 && limit===null)limit={t,ball:i};
   if(tick%8===0)frame.push(v.x,v.y,v.z)
  }
  if(frame.length)data.push(frame)
 }
}
if(limit){
 const at=Math.max(0,Math.ceil(limit.t*fps)-1);
 limit.stop=at/fps;
 for(let j=at+1;j<data.length;j++)data[j]=data[at];
}
let frames=data.map(row=>row.map(v=>Math.round(v*30)));
let prev=frames[0],delta=[...prev];
for(let frame of frames.slice(1)){let moved=[];for(let i=0;i<frame.length;i+=3){
 if([0,1,2].some(k=>Math.abs(frame[i+k]-prev[i+k])>2)){
  moved.push(i/3,...frame.slice(i,i+3));for(let k=0;k<3;k++)prev[i+k]=frame[i+k]
 }
}delta.push(moved.length/4,...moved)}
const report={key,events:events.filter(e=>!limit||e.t<=limit.stop),limit,worst,d,total,fps,steps,scale:30};
console.log(report,frames.at(-1).slice(0,9));
writeFileSync((process.env.OUT||(key+(d===16?"-16":"")))+'.motion',Buffer.from(new Int16Array(delta).buffer));writeFileSync((process.env.OUT||(key+(d===16?"-16":"")))+'.json',JSON.stringify(report,null,2));w.free();
