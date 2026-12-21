import R from '@dimforge/rapier3d-compat'
import {Worker,isMainThread,parentPort,workerData} from "node:worker_threads"
import fs from 'node:fs'
await R.init()
const round=x=>Math.round(1000*x)/1000
function bank(seed=33091,d=18.5,mu=.24,step=32,hz=240,laneCount=20,record=false){
 const initSeed=seed
 let rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
 const lanes=[],frames=[],pitch=32,cols=15,period=3,wait=.5,stroke=.35
 let peak=0,force=0,penetration=0,latest=0
 for(let row=0;row<laneCount;row++){
 const z=-16-row*pitch
 const w=new R.World({x:0,y:-9810,z:0});w.lengthUnit=100;w.timestep=1/hz;w.numSolverIterations=6
 w.integrationParameters.normalizedAllowedLinearError=.0001;w.integrationParameters.contact_natural_frequency=600;w.integrationParameters.numInternalPgsIterations=2
 const fixed=w.createRigidBody(R.RigidBodyDesc.fixed())
 function box(x,y,z,l,h,b,body=fixed,rot=0,axis='z'){
  return w.createCollider(R.ColliderDesc.cuboid(l/2,h/2,b/2).setTranslation(x,y,z).setFriction(mu).setRestitution(.06).setRotation({x:0,y:0,z:0,[axis]:Math.sin(rot/2),w:Math.cos(rot/2)}),body)
 }
 for(let j=0;j<=cols;j++)box(-pitch*j,15,z,8,28,24)
 for(let k of [-1,1])box(-240,15,z+16*k,488,28,8)
 const slide=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
 const floor=box(-248,-3.2,z,496,6.4,31.8,slide)
 for(let side of [-1,1])box(-488,-10,z+16*side,992,6.4,8)
 function ramp(x1,y1,x2,y2,b,depth,across=false){
  const tilt=Math.atan2(y2-y1,x2-x1),l=Math.hypot(x2-x1,y2-y1)
  let a=(x1+x2)/2,y=(y1+y2)/2
  return across?box(b,y,a,depth,6.4,l,fixed,-tilt,'x'):box(a,y,b,l,6.4,depth,fixed,tilt)
 }
 ramp(-484,-48,8,-160,z,24)
 for(let s of [-1,1])box(-238,-85,z+s*16,492,150,8)
 box(-488,-35,z,8,54,24)
 ramp(-648,-200,8,-352,40,64,true)
 box(76,-238,-320,8,240,656)
 box(4,-265,-320,8,166,656)
 box(40,-200,-652,64,200,8)
 // Receiving bin. Count after a settled bottom contact and remove to model retrieval.
 box(40,-435,76,88,8,152)
 box(40,-390,156,88,100,8)
 box(40,-395,-4,88,78,8)
 for(let x of [-8,88])box(x,-392,76,8,94,152)
 let balls=[]
 for(let id=0;id<cols;id++){
  const size=d||18.2+rand()*.6,mass=(2.8+1.2*rand())*.001
  const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(-16-id*pitch+(rand()-.5)*(23-size),size/2+.5,z+(rand()-.5)*(23-size)).setCcdEnabled(true).setLinearDamping(.12).setAngularDamping(.08))
  w.createCollider(R.ColliderDesc.ball(size/2).setMass(mass).setFriction(mu).setRestitution(.12),b)
  balls.push({b,id,size})
 }
 const lane={row,delivered:0,times:[]}
 lanes.push(lane)
 for(let tick=0;tick<Math.round(hz*(wait+period*cols));tick++){
  let t=tick/hz,u=Math.max(t-wait,0),turn=Math.floor(u/period),f=Math.min(1,(u-turn*period)/stroke)
  let x=-(turn+.5-.5*Math.cos(Math.PI*f))*step
  slide.setNextKinematicTranslation({x,y:0,z:0});w.step()
  let load=0,normal=0
  if(f>0&&f<1){
  w.contactPairsWith(floor,other=>w.contactPair(floor,other,m=>{
   const v=m.normal()
   for(let j=0;j<m.numContacts();j++){
    const F=Math.abs(m.contactImpulse(j))*hz/1000
    penetration=Math.max(penetration,-m.contactDist(j))
    normal+=F;load+=F*(Math.abs(v.x)+mu*Math.hypot(v.y,v.z))
   }
  }))
  peak=Math.max(peak,normal);force=Math.max(force,load)
  }
  let active=record&&row===laneCount-1&&tick%(hz/30)===0
  const frame=active?[round(t),round(x)]:null
  for(let a of balls)if(!a.done){
   const p=a.b.translation()
   if(active)frame.push(a.id,...[p.x,p.y,p.z].map(round))
   if(p.y< -445){lane.fail=['escaped',a.id,p];break}
   if(p.y< -420&&p.z>0&&p.z<152&&p.x> -4&&p.x<84){
    const v=a.b.linvel()
    if(Math.hypot(v.x,v.y,v.z)<100)a.rest=(a.rest||0)+1
    else a.rest=0
    if(a.rest>=hz*.05){
      lane.times.push(round(u-turn*period));latest=Math.max(latest,u-turn*period)
      if(a.id!==turn||turn!==lane.delivered){lane.fail=['wrong arrival',turn,a.id];break}
      a.done=true;lane.delivered++;w.removeRigidBody(a.b)
    }
   }
   else a.rest=0
   if(a.id>turn&&p.y<0){lane.fail=['early',turn,a.id];break}
  }
  if(active)frames.push(frame)
  if((tick+1-Math.round(wait*hz))%(period*hz)===0&&t>wait&&lane.delivered!==turn+1)lane.fail=['late',turn,balls[turn].b.translation()]
  if(lane.fail)break
 }
 w.free()
 if(lane.fail)break
 }
 if(record)fs.writeFileSync('motion.json',JSON.stringify(frames))
 return {seed:initSeed,d,mu,step,hz,requested:laneCount*cols,delivered:lanes.reduce((n,l)=>n+l.delivered,0),failure:lanes.at(-1).fail||null,latest:round(latest),peakN:round(peak),dragN:round(force),maxOverlap:round(penetration),lanes}
}
const cases=[
 [123,18.5,.24,32,240,20,true],[8891,18.2,.15,32,240,20],[7151,18.8,.42,32,240,20],[2109,0,.31,32,360,20],
 [123,18.5,.24,31,240,20],[123,18.5,.24,33,240,20],[123,18.5,.24,64,240,20]
]
if(isMainThread){
 let out=[]
 for(let i=0;i<cases.length;i+=3){
 let batch=await Promise.all(cases.slice(i,i+3).map(c=>new Promise((ok,fail)=>new Worker(new URL(import.meta.url),{workerData:c}).on('message',ok).on('error',fail))))
 out.push(...batch)
 }
 fs.writeFileSync('results.json',JSON.stringify(out))
 console.log(out.map(({lanes,...v})=>v))
}else parentPort.postMessage(bank(...workerData))
