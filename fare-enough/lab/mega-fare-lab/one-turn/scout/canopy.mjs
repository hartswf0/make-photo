// Independent test of a stationary load path over a shut outlet. Smooth rigid surfaces.
import {rig} from '../flow/grains.mjs'
import R from '@dimforge/rapier3d-compat'
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import fs from 'node:fs'
const hz=360,d=18.5,mass=3,width=72
function test({n,span,seed,mu,rise=12,film}){
 const {w,balls,y}=rig('0000000',{seed,d,n,hz,mass,width,mu})
 const frame=w.createRigidBody(R.RigidBodyDesc.fixed())
 const solid=(x,y,wid,height,depth,theta=0)=>w.createCollider(R.ColliderDesc.cuboid(wid/2,height/2,depth/2).setFriction(mu).setRestitution(.08).setTranslation(x,y,0).setRotation({x:0,y:0,z:Math.sin(theta/2),w:Math.cos(theta/2)}),frame)
 const deck=solid(0,25.6,width,6.4,width),roof=[]
 if(span){
  const theta=40*Math.PI/180,L=span/2/Math.cos(theta)
  for(let k of [-1,1])roof.push(solid(k*span/4,y+rise+L/2*Math.sin(theta),L,3.2,135.8,-k*theta))
 }
 // Match pour height and contain initial load above the standard rim.
 for(let k of [-1,1]){solid(k*72,y+210,8,200,152);solid(0,y+210,136,200,8)}
 for(let b of balls){const p=b.rb.translation();b.rb.setTranslation({x:p.x,y:p.y+68,z:p.z},true)}
 function reaction(c){
  let f=0
  w.contactPairsWith(c,other=>w.contactPair(c,other,(m,flipped)=>{
   for(let j=0;j<m.numContacts();j++)f+=m.contactImpulse(j)*m.normal().y*(flipped?-1:1)*hz/1000
  }))
  return f
 }
 const frames=[]
 function capture(i){
  if(!film||i%12)return
  frames.push(balls.flatMap(b=>{if(b.out)return [];let p=b.rb.translation();return [b.id,Math.round(p.x*10),Math.round(p.y*10),Math.round(p.z*10)]}))
 }
 capture(0)
 let support=0,peak=0,floor=0,times=[],idle=0
 for(let i=0;i<hz*1.5;i++){
  w.step()
  capture(i+1);let f=reaction(deck);peak=Math.max(peak,f)
  if(i>=hz){floor+=f*2/hz;for(let c of roof)support+=reaction(c)*2/hz}
 }
 w.removeCollider(deck,true)
 for(let i=1;i<=hz*5;i++){
  w.step();idle++
  for(let b of balls)if(!b.out&&b.rb.translation().y<15){
   b.out=true;w.removeRigidBody(b.rb);times.push(i);idle=0
  }
  capture(i);if(times.length===n||idle>=hz*.65)break
 }
 if(film){capture(0);fs.writeFileSync(film+'.json',JSON.stringify({y,frames,span,rise,n,mu,seed}))}
 w.free()
 return {floor,support,peak,out:times.length,first:times[0],last:times.at(-1)}
}
if(!isMainThread)parentPort.on('message',p=>parentPort.postMessage(test(p)))
else{
 const rows=[],designs=[],workers=Array.from({length:4},()=>new Worker(new URL(import.meta.url)))
 async function stage(list,nums,seeds,final=false){
  const jobs=list.flatMap(g=>nums.flatMap(n=>[.18,.42].flatMap(mu=>seeds.map(seed=>({n,span:g.span,rise:g.rise,mu,seed,...(n===300&&seed===651&&mu===.18&&g.rise===12?{film:'roof'+g.span}:{})})))))
  let i=0
  await Promise.all(workers.map(async w=>{
   while(i<jobs.length){
    let c=jobs[i++];Object.assign(c,await new Promise((ok,no)=>{w.once('message',ok);w.once('error',no);w.postMessage(c)}));w.removeAllListeners('error')
   }
  }))
  for(let c of jobs)rows.push({...c,final})
  for(let g of list){
   const t=jobs.filter(c=>c.n===300&&c.span===g.span&&c.rise===g.rise)
   const desc={...g,left:t.reduce((a,c)=>a+300-c.out,0),mean:t.reduce((a,c)=>a+c.floor,0)/t.length,peak:Math.max(...t.map(c=>c.peak))}
   console.log(desc.span,desc.rise,desc.left,desc.mean,desc.peak)
   if(!final)designs.push(desc)
  }
 }
 const rank=()=>[...designs].sort((a,b)=>a.left-b.left||a.mean-b.mean||a.peak-b.peak)
 await stage([0,48,80].map(span=>({span,rise:12,gen:0})),[300,40,6],[651,997])
 // Retain low-load and free-draining parents separately. Discrete 8 mm span and height steps.
 const low=[...designs].sort((a,b)=>a.mean-b.mean)[0],flow=rank()[0]
 const children=[]
 for(let span of [low.span,low.span-8,low.span-16,low.span-24])for(let rise of [4,20,28]){
  if(rise+span*.42>63)continue
  children.push({span,rise,gen:1,parents:[low.span,flow.span]})
 }
 await stage(children,[300],[651,997])
 const best=rank()[0],elite=rank().filter(g=>g.span)[0]
 await stage([flow,elite],[300,40,6],[7311,8677],true)
 fs.writeFileSync('canopy.json',JSON.stringify({hz,d,mass,width,rows,designs,best,elite},null,1))
 for(let w of workers)await w.terminate()
}
