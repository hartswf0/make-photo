import fs from 'node:fs';
import assert from 'node:assert/strict';
import {rig} from './grains.mjs';
const {matrix,packs}=JSON.parse(fs.readFileSync('bulk.json'));
// A difficult, already scored pack. All three views use the exact same seed.
for(const [j,file] of ['U','V','W'].entries()){
 const i=5, {width,rows}=matrix[j],test={...packs[i],width,seconds:5},{hz,n,d}=test;
 const {w,balls}=rig('0000000',test);
 let idle=0,events=[],frames=[],fps=30;
 function sample(){
  let f=[];for(let b of balls){let v=b.last??b.rb.translation();f.push(v.x,v.y,v.z)}
  frames.push(f.map(x=>Math.round(x*30)))
 }
 sample();
 for(let i=1;i<=hz*test.seconds;i++){
  w.step();idle++;
  for(let b of balls)if(!b.last){
   const p=b.rb.translation();
   if(p.y<15){
    b.last=p;w.removeRigidBody(b.rb);events.push({ball:b.id,t:i/hz});idle=0
   }
  }
  if(i%(hz/fps)===0)sample();
  if(events.length===n||idle>=hz*.65)break
 }
 sample();w.free();assert.equal(events.length,rows[i].out);assert.equal(Math.round(events.at(-1).t*hz),rows[i].last);
 const prev=[...frames[0]],bytes=[...prev];
 for(let f of frames.slice(1)){
  let change=[];for(let i=0;i<f.length;i+=3){
   if([0,1,2].some(j=>Math.abs(f[i+j]-prev[i+j])>2)){
    change.push(i/3,...f.slice(i,i+3));for(let j=0;j<3;j++)prev[i+j]=f[i+j]
   }
  }bytes.push(change.length/4,...change)
 }
 fs.writeFileSync(file+'.motion',Buffer.from(new Int16Array(bytes).buffer));
 fs.writeFileSync(file+'.json',JSON.stringify({total:n,d,events,fps,steps:frames.length-1,scale:30,test}));
 console.log(file,events.length)
}
