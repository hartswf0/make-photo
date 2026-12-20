import fs from 'node:fs';
import {rig} from './grains.mjs';
import {cycle,settle,crank,loads} from './motion.mjs';
const plan=JSON.parse(fs.readFileSync('plan.json'));
const round=x=>+x.toFixed(4);
export function meter(gene,test,record=null){
 const {hz,n,mu}=test,{w,balls,drawer,walls}=rig(gene,test,true);
 const ticks=(settle+cycle*plan.cycles)*hz,frames=[],fps=30,events=[],samples=[],peaks={},steps=[];
 let overlap=0,limit=null,leaks=0,escape=0,empty=0;
 for(let i=0;i<=ticks;i++){
  const t=i/hz,p=crank(t),turn=Math.floor((t-settle)/cycle);
  drawer.setNextKinematicTranslation({x:p.x,y:0,z:0});if(i)w.step();
  let fx=0,fy=0,staged=0;
  for(const wall of walls)w.contactPairsWith(wall,c=>w.contactPair(wall,c,m=>{
   const a=m.normal();
   for(let j=0;j<m.numContacts();j++){
    const force=Math.abs(m.contactImpulse(j))*hz/1000;
    fx+=force*(Math.abs(a.x)+mu*Math.hypot(a.y,a.z));
    fy+=force*(Math.abs(a.y)+mu*Math.hypot(a.x,a.z))
   }
  }));
  const frame=[],capture=record&&i%(hz/fps)===0;
  for(let b of balls){
   if(b.out){if(capture)frame.push(...b.out);continue}
   const v=b.rb.translation();
   if(capture)frame.push(v.x,v.y,v.z);
   if(v.y<34&&v.y>-10){
    if(v.y<20&&Math.abs(v.x)<12&&Math.abs(v.z)<12)staged++;
    w.contactPairsWith(b.c,c=>w.contactPair(b.c,c,m=>{
     for(let j=0;j<m.numContacts();j++)overlap=Math.max(overlap,-m.contactDist(j))
    }))
   }
   if(v.y< -30){
    const valid=Math.abs(v.x-48)<=12&&Math.abs(v.z)<=12;
    if(!valid)escape++;
    else if(t<=settle)leaks++;
    events.push({ball:b.id,t:round(t),x:round(v.x),z:round(v.z),valid});
    b.out=[v.x,v.y,v.z];w.removeRigidBody(b.rb)
   }
  }
  if(overlap>plan.overlapMaxMm&&limit===null)limit=round(t);
  if(capture)frames.push(frame);
  const demand=loads(fx,fy,p.angle,p.acc,plan.assumptions);
  if(t>settle){
   for(let [name,v] of Object.entries(demand))if(!peaks[name]||v>peaks[name].v)peaks[name]={v,t,turn};
   if(!limit && !staged && p.x<1)empty++;
   samples.push([round(t),round(fx),round(fy),round(demand.torque),round(demand.bend)])
  }
  if(t>settle && (i-settle*hz)%(cycle*hz)===0){
   const out=events.filter(e=>e.valid&&e.t>t-cycle&&e.t<=t).length;
   const result=limit?'overlap':escape?'escape':out>1?'double':out===0?'miss':!staged?'no reload':'single';
   steps.push({out,staged,result});
  }
  if(limit!==null)break
 }
 w.free();
 if(record){
  const quant=frames.map(f=>f.map(x=>Math.round(x*30))),prev=[...quant[0]],bytes=[...prev];
  for(let f of quant.slice(1)){
   let change=[];for(let i=0;i<f.length;i+=3){
    if([0,1,2].some(j=>Math.abs(f[i+j]-prev[i+j])>2)){
     change.push(i/3,...f.slice(i,i+3));for(let j=0;j<3;j++)prev[i+j]=f[i+j]
    }
   }bytes.push(change.length/4,...change)
  }
  fs.writeFileSync(record+'.motion',Buffer.from(new Int16Array(bytes).buffer));
  fs.writeFileSync(record+'.json',JSON.stringify({gene,total:n,d:test.d,events,fps,steps:frames.length-1,scale:30,limit,cycles:steps,samples}))
 }
 const good=!leaks&&!escape&&limit===null&&steps.length===plan.cycles&&steps.every(s=>s.result==='single');
 return {gene,test,steps,leaks,escape,events,overlap:round(overlap),limit,peaks,good,within:!!peaks.torque&&peaks.torque.v<=plan.torqueBudget&&limit===null}
}
