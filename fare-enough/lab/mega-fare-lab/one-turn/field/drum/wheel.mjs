import R from '@dimforge/rapier3d-compat'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
await R.init()
const pi=Math.PI,round=k=>+k.toFixed(4)
export function test({count=60,d=18.5,seed=721,h=13,tilt=42,mu=.25,hz=240,period=.37,steps=24,film=false,slots=24,width=16,gap=26,smooth=false,service=0}={}){
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const slope=tilt*pi/180
 const w=new R.World({x:0,y:-9810*Math.sin(slope),z:-9810*Math.cos(slope)})
 w.lengthUnit=100;w.timestep=1/hz;w.numSolverIterations=6;w.integrationParameters.contact_natural_frequency=600;w.integrationParameters.normalizedAllowedLinearError=.0001
 const bed=w.createRigidBody(R.RigidBodyDesc.fixed()),rotor=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
 const rot=a=>({x:0,y:0,z:Math.sin(a/2),w:Math.cos(a/2)})
 function block(x,y,z,l,b,t,a=0,r=bed){
  return w.createCollider(R.ColliderDesc.cuboid(l/2,b/2,t/2).setTranslation(x,y,z).setRotation(rot(a)).setFriction(mu).setRestitution(.06),r)
 }
 const R0=168,r=R0-gap/2,holes=32
 // stationary base with a top square exit
 for(let k of [-1,1]){
  block(k*(200+holes/2)/2,0,-4,200-holes/2,400,8)
  const Y=r+k*holes/2
  block(0,(Y+k*200)/2,-4,holes,200-k*Y,8)
 }
 for(let j=0;j<72;j++){
  const a=j*2*pi/72
  block(-172*Math.sin(a),172*Math.cos(a),93,16,8,202,a)
 }
 const v=[]
 for(let j=0;j<slots;j++){
  const a=(j+.5)*2*pi/slots
  v.push(block(-r*Math.sin(a),r*Math.cos(a),h/2+.35,width,gap-.8,h,a,rotor))
 }
 v.push(w.createCollider(R.ColliderDesc.cylinder(h/2,R0-gap).setRotation({x:Math.SQRT1_2,y:0,z:0,w:Math.SQRT1_2}).setTranslation(0,0,h/2+.35).setFriction(mu),rotor))
 // Loose stock above the lower half of the disk. No initial ball occupies a pocket.
 const cells=[],spacing=Math.max(20,d+1.2)
 for(let i=-7;i<=7;i++)for(let j=-7;j<=0;j++)if(Math.hypot(i,j)*spacing<Math.min(156,166-d/2))cells.push([i,j])
 let balls=[],pool=[]
 for(let i=0;i<count;i++){
  if(!pool.length)pool=cells.slice()
  const [x,y]=pool.splice(Math.floor(rng()*pool.length),1)[0]
  const body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x*spacing+rng()-.5,y*spacing+rng()-.5,h+14+Math.floor(i/cells.length)*spacing+rng()*.4).setCcdEnabled(true).setAngularDamping(.2).setLinearDamping(.14))
  w.createCollider(R.ColliderDesc.ball(d/2).setMass(.003).setRestitution(.1).setFriction(mu),body)
  balls.push({body,i})
 }
 let runPeak=0,runMean=0,runRms=0,nRun=0,maxDepth=0,maxN=0,maxTorque=0,maxNormalMoment=0,events=[],frames=[],unsafe=null,elapsed=0
 const delay=.7,warm=6,counts=Array(steps).fill(0)
 
 for(let t=1;t<=Math.round(hz*(delay+period*steps+service*(steps-warm)));t++){
  const time=t/hz,x=!service||time<=delay+warm*period?Math.max(0,(time-delay)/period):warm+(time-delay-warm*period)/(period+service),index=Math.floor(x),u=Math.min(1,(x-index)/.70*(index<warm?1:1+service/period)),theta=(smooth?x:(index+u-Math.sin(2*pi*u)/(2*pi)))*pi*2/slots
  rotor.setNextKinematicRotation(rot(theta));w.step()
  let N=0,moment=0,signed=0
  for(let c of v)w.contactPairsWith(c,o=>w.contactPair(c,o,(m,flip)=>{
   const n=m.normal()
   for(let j=0;j<m.numContacts();j++){
    maxDepth=Math.max(maxDepth,-m.contactDist(j))
    const F=Math.abs(m.contactImpulse(j))*hz/1000
    N+=F
    const p=o.parent().translation()
    signed+=F*(flip?1:-1)*(p.x*n.y-p.y*n.x)
    moment+=F*(Math.abs(p.x*n.y-p.y*n.x)+R0*mu)
   }
  }))
  if(time>delay){runPeak=Math.max(runPeak,Math.abs(signed));runMean+=signed;runRms+=signed*signed;nRun++}
  maxNormalMoment=Math.max(maxNormalMoment,Math.abs(signed));maxTorque=Math.max(maxTorque,moment);maxN=Math.max(maxN,N)
  let frame=film&&time<=film&&t%Math.round(hz/15)===0?[round(time),round(theta)]:null
  for(let b of balls)if(b.body){
   const p=b.body.translation()
   if(p.z< -20){
    if(Math.abs(p.x)>24||Math.abs(p.y-r)>24)unsafe??='escape'
    let pocket=Math.min(steps-1,Math.ceil(x)-1)
    if(pocket<0)unsafe??='uncommanded';else counts[pocket]++
    events.push([b.i,round(time),pocket]);w.removeRigidBody(b.body);b.body=null
   }else if(Math.hypot(p.x,p.y)>180||p.z>195)unsafe??='overflow'
   else if(frame)frame.push(b.i,Math.round(p.x*10),Math.round(p.y*10),Math.round(p.z*10))
  }
  if(frame)frames.push(frame)
  if(maxDepth>1.0)unsafe??='overlap'
  elapsed=round(time)
  if(unsafe)break
 }
 const left=balls.filter(b=>b.body).map(b=>b.i)
 if(new Set([...left,...events.map(e=>e[0])]).size!==count||left.length+events.length!==count)throw Error('balance')
 w.free()
 return {elapsed,unsafe,runPeak:round(runPeak),runMean:round(runMean/nRun),runRms:round(Math.sqrt(runRms/nRun)),maxDepth:round(maxDepth),maxN:round(maxN),maxNormalMomentNmm:round(maxNormalMoment),maxTorqueBoundNmm:round(maxTorque),events,left,counts:counts.slice(0,!unsafe?steps:Math.max(0,Math.floor((elapsed-delay+.5/hz)/period))),...(film?{frames}:{})}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const c=JSON.parse(process.argv[2]||'{}')
 const r=test(c)
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({c,r}))
 console.log({...r,frames:undefined,left:r.left.length})
}
