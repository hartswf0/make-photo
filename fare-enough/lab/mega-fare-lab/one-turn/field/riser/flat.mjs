/* Bulk stair trial. x = downstream, y = up, z = across; mm, kg, seconds. Run from this directory. */
import R from '@dimforge/rapier3d-compat'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
await R.init()
const round=n=>+n.toFixed(4)
export function simulate({n=60,d=18.5,depth=64,bin=160,seed=1234,rise=24,stroke=34,pitch=16,slope=12,T=1,cycles=7,hz=240,steps=5,tilt=0,mu=.22,film=false,lane=0,tip=17.6,stopAt=3,recess=0,lag=0,rest=0}={}){
 const settings={n,d,depth,bin,seed,rise,stroke,pitch,slope,T,cycles,hz,steps,tilt,mu,lane,tip,stopAt,recess,lag,rest}
 let salt=seed;const rand=()=>((salt=Math.imul(salt,1664525)+1013904223>>>0)/4294967296)
 const theta=12*Math.PI/180
 const world=new R.World({x:9810*Math.sin(theta),y:-9810*Math.cos(theta),z:0})
 world.timestep=1/hz;world.lengthUnit=100;world.numSolverIterations=5
 world.integrationParameters.contact_natural_frequency=600
 world.integrationParameters.normalizedAllowedLinearError=.0001
 const base=world.createRigidBody(R.RigidBodyDesc.fixed())
 const add=(spec,b=base)=>world.createCollider(spec.setFriction(mu).setRestitution(.06),b)
 const rect=(x,y,z,a,b,c)=>add(R.ColliderDesc.cuboid(a/2,b/2,c/2).setTranslation(x,y,z))
 const runout=pitch*steps,lip=steps*rise,delta=pitch*Math.tan(slope*Math.PI/180),rear=bin*Math.tan(tilt*Math.PI/180)
 function ramp(L,high,low,zMax,x0,body=base){
   const points=[]
   for(let z of [-zMax,zMax])for(let [x,y] of [[x0,-110],[x0,high],[x0+L,low],[x0+L,-110]])points.push(x,y,z)
   return add(R.ColliderDesc.convexHull(Float32Array.from(points)),body)
 }
 // Deck and retaining walls
 ramp(bin,rear,0,depth/2,-bin)
 rect(-bin-4,112,0,8,424,depth)
 const fence=lane?runout+8:runout+80
 for(let k of [-1,1])rect((fence-bin)/2,112,k*(depth/2+4.4),fence+bin,424,8)
 ramp(lane?8:80,lip,lip,depth/2,runout)
 const co=Math.cos(lane*Math.PI/180),si=Math.sin(lane*Math.PI/180),ax=runout+20,ay=lip,az=-depth/2
 function toWorld(y,z){return {x:ax,y:ay+co*y-si*z,z:az+si*y+co*z}}
 function toLocal(p){return {y:(p.y-ay)*co+(p.z-az)*si,z:(p.z-az)*co-(p.y-ay)*si}}
 const Q={x:Math.sin(lane*Math.PI/360),y:0,z:0,w:Math.cos(lane*Math.PI/360)}
 const fingers=[]
 let inLane=0,held=0,clock=0,active=-1,starts=[],loads=[],stock=[],peakLift=0,previous=0,fault=null,stockPeak=0
 const gatePos=(t,i)=>{
  const ease=u=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,u)))
  const u=i?ease((t-.02)/.32)-ease((t-1.13)/.29):ease((t-.38)/.18)-ease((t-.87)/.19)
  return toWorld(i?34+(tip-34)*u+24:3+31*u+19.2,i?188:212)
 }
 if(lane){
  function part(x,y,z,w,h,l){
   const p=toWorld(y,z)
   return add(R.ColliderDesc.cuboid(w/2,h/2,l/2).setTranslation(p.x+x,p.y,p.z).setRotation(Q))
  }
  part(0,-4,124,24,8,248)
  part(16,65,124,8,130,248)
  part(0,65,-4,24,130,8)
  part(-16,24,(248+depth)*.5+4,8,48,240-depth)
  part(0,33.6,177,24,3.2,10)
  part(0,33.6,200,24,3.2,8)
  part(0,33.6,223,24,3.2,8)
  for(let i=0;i<2;i++){
   const pos=gatePos(-1,i)
   const b=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x,pos.y,pos.z).setRotation(Q))
   const c=add(R.ColliderDesc.cuboid(12,i?24:19.2,i?1.6:4),b)
   fingers.push({b,c})
  }
 }
 const height=(i,t)=>{let a=.5-.5*Math.cos(2*Math.PI*t/T);return i*rise+stroke*(i%2?1-a:a)-(i===0?recess*(1-a):0)}
 const moving=Array.from({length:steps},(_,i)=>{
   const x=i*pitch+(pitch-16)/2
   const b=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x,height(i,0),0))
   return {b,x,c:add(R.ColliderDesc.cuboid(8,72,64).setTranslation(8,-72,0),b)}
 })
 const countZ=Math.floor(depth/20),countX=Math.floor(bin/20),per=countZ*countX
 const balls=[]
 for(let i=0;i<n;i++){
  const x=-bin+(i%countX+.5)*bin/countX+(rand()-.5)*.8
  const z=-depth/2+(Math.floor(i/countX)%countZ+.5)*depth/countZ+(rand()-.5)*.8
  const y=Math.max(0,rear)+24+Math.floor(i/per)*20+rand()*.6
  const rb=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setLinearDamping(.1).setAngularDamping(.15).setCcdEnabled(true))
  world.createCollider(R.ColliderDesc.ball(d/2).setMass(.003).setFriction(mu).setRestitution(.11),rb)
  balls.push({rb,id:i})
 }
 // Cup for the 128 mm wide supply only. World coordinates, fixed walls.
 assert.equal(depth,128)
 rect(ax,-12,224,96,8,144)
 for(let k of [-1,1]){
  rect(ax+k*44,20,224,8,56,128)
  rect(ax,20,224+68*k,96,56,8)
 }
 const receipts=[]
 const shots=[],counts=Array(cycles).fill(0),events=[]
 let stranded=0,peakN=0,maxDepth=0,readyN=0,looseN=0
 const warm=.6,feedback=Array(Math.round(lag*hz)).fill(0)
 for(let k=1;k<=Math.round((warm+cycles*T)*hz);k++){
  const t=Math.max(0,k/hz-warm)
  if(lane){
   if(active>=0&&t>=active+2-1e-7){
    loads.push(events.length-previous)
    previous=events.length;active=-1
    if(loads.at(-1)!==1)fault='wrong exit count'
   }
   if(t>=(starts.at(-1)??0)+rest&&active<0&&held===1&&t>0&&receipts.length===events.length){active=t;starts.push(round(t));stock.push(inLane)}
   feedback.push(inLane);const seen=feedback.shift()
   if(t>0&&seen<stopAt)clock+=1/hz
   fingers.forEach(({b},i)=>b.setNextKinematicTranslation(gatePos(active<0?-1:t-active,i)))
  }
  moving.forEach(({b,x},i)=>b.setNextKinematicTranslation({x,y:height(i,lane?clock:t),z:0}))
  world.step()
  let totalForce=[0,0]
  for(let [i,m] of moving.entries())world.contactPairsWith(m.c,other=>world.contactPair(m.c,other,contact=>{
   for(let j=0;j<contact.numContacts();j++){
    maxDepth=Math.max(maxDepth,-contact.contactDist(j))
    totalForce[i%2]+=Math.abs(contact.normal().y)*contact.contactImpulse(j)*hz/1000
   }
  }))
  if(t>0)peakN=Math.max(peakN,...totalForce)
  held=0;inLane=0
  for(let {c} of fingers)world.contactPairsWith(c,other=>world.contactPair(c,other,m=>{
    let force=0
    for(let j=0;j<m.numContacts();j++){
      maxDepth=Math.max(maxDepth,-m.contactDist(j))
      force+=m.contactImpulse(j)*hz/1000
    }
    peakLift=Math.max(peakLift,force)
  }))
  if(maxDepth>1)fault="penetration"
  let frame=[]
  for(let b of balls)if(!b.out){
   const p=b.rb.translation()
   const q=toLocal(p)
   if(b.enter!=null){
    if(p.y<0-8||p.z>288||p.x<ax-40||p.x>ax+40||p.z<160){fault='missed cup';break}
    const v=b.rb.linvel()
    b.dwell=(p.y<4&&Math.hypot(v.x,v.y,v.z)<30)?(b.dwell||0)+1:0
    if(b.dwell>=hz*.10){
     b.out=true
     receipts.push({id:b.id,t:round(t),wait:round(t-b.enter),x:round(p.x),y:round(p.y),z:round(p.z),speed:round(Math.hypot(v.x,v.y,v.z))})
     world.removeRigidBody(b.rb)
    }else if(film&&k%(hz/20)===0)frame.push([b.id,round(p.x),round(p.y),round(p.z)])
    continue
   }
   if(lane&&p.x>ax-12){
    if(q.z>208-d*.85&&q.z<208&&q.y<d)held++
    inLane++
    stockPeak=Math.max(stockPeak,inLane)
    if(p.x>ax+12||q.y<0||q.z<0){fault='spill';break}
   }
   if(lane?p.x>ax-12&&q.z>=248:p.x>=runout+40){
    const strokeIndex=Math.max(0,Math.ceil(t/T-1e-6)-1)
    counts[strokeIndex]++
    events.push({id:b.id,t:round(t),stroke:strokeIndex+1})
    if(lane&&(active<0||t-active<.29||t-active>1.1||events.length-previous>1))fault='exit window or double'
    b.enter=t; if(film&&k%(hz/20)===0)frame.push([b.id,round(p.x),round(p.y),round(p.z)])
   }else{
    if(p.y<Math.min(0,rear)-d||p.y>=324||(p.x<=ax-12&&Math.abs(p.z)>depth/2)||p.x< -bin){fault={kind:"escaped",t,id:b.id,p};break}
    if(film&&k%(hz/20)===0)frame.push([b.id,round(p.x),round(p.y),round(p.z)])
   }
  }
  if(film&&k%(hz/20)===0)shots.push({t:round(t),frame,clock:round(clock),gate:round(active<0?-1:t-active)})
  if(fault||(lane&&loads.length===n&&receipts.length===n))break
 }
 for(let b of balls)if(!b.out&&b.enter==null){
   const p=b.rb.translation()
   if(p.x<0)stranded++;else if(p.x<runout+(lane?8:0))looseN++;else readyN++
 }
 assert.equal(events.length+stranded+looseN+readyN,n)
 world.free()
 return {receipts,settings,counts,out:events.length,stranded,onSteps:looseN,inChute:readyN,peakN:round(peakN),maxDepth:round(maxDepth),events,...(lane?{stockPeak,fault,clock:round(clock),starts,loads,stock,peakFingerNormalN:round(peakLift)}:{}),...(film?{shots}:{})}
}
