import {shape} from './grid.mjs'
import R from '@dimforge/rapier3d-compat'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
await R.init()
const pi=Math.PI,round=k=>+k.toFixed(4)
export function test({count=60,d=18.5,seed=721,rad=19,rim=22,h=12.8,tilt=42,mu=.25,hz=240,period=.37,steps=24,film=false,slots=24,width=16,gap=26,smooth=false,cup=false,demand=0}={}){
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const slope=tilt*pi/180
 const w=new R.World({x:0,y:-9810*Math.sin(slope),z:-9810*Math.cos(slope)})
 w.lengthUnit=100;w.timestep=1/hz;w.numSolverIterations=6;w.integrationParameters.contact_natural_frequency=600;w.integrationParameters.normalizedAllowedLinearError=.0001
 const bed=w.createRigidBody(R.RigidBodyDesc.fixed()),rotor=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
 const rot=a=>({x:0,y:0,z:Math.sin(a/2),w:Math.cos(a/2)})
 function block(x,y,z,l,b,t,a=0,r=bed){
  return w.createCollider(R.ColliderDesc.cuboid(l/2,b/2,t/2).setTranslation(x,y,z).setRotation(rot(a)).setFriction(mu).setRestitution(.06),r)
 }
 const R0=8*rim,r=rad*8,holes=32
 // stationary base with a top square exit
 for(let k of [-1,1]){
  block(k*(200+holes/2)/2,0,-4,200-holes/2,400,8)
  const Y=r+k*holes/2
  block(0,(Y+k*200)/2,-4,holes,200-k*Y,8)
 }
 const catches=[]
 if(cup){
  // Rear receiver. Inside x ±40, y 64 to 192, z -80 to -9.6.
  block(0,128,-84.8,96,144,9.6)
  for(let k of [-1,1]){
   block(44*k,128,-44.8,8,128,70.4)
   block(0,128+k*68,-44.8,96,8,70.4)
  }
 }
 const geo=shape({slots,rad,rim,h})
 for(let [x,y,b,l] of geo.wall)block(x,y,h+96+1.4,b,l,192)
 w.createCollider(R.ColliderDesc.cylinder(h/2,3.8).setRotation({x:Math.SQRT1_2,y:0,z:0,w:Math.SQRT1_2}).setTranslation(0,0,h/2).setFriction(mu),bed)
 const v=[]
 for(let [x,y,b,l] of geo.rotor)v.push(block(x,y,h/2+.4,b,l,h,0,rotor))
 // Loose stock above the lower half of the disk. No initial ball occupies a pocket.
 const cells=[]
 for(let i=-7;i<=7;i++)for(let j=-7;j<=0;j++)if(Math.hypot(i,j)*20<148)cells.push([i,j])
 let balls=[],pool=[]
 for(let i=0;i<count;i++){
  if(!pool.length)pool=cells.slice()
  const [x,y]=pool.splice(Math.floor(rng()*pool.length),1)[0]
  const body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x*20+rng()-.5,y*20+rng()-.5,h+14+Math.floor(i/cells.length)*20+rng()*.4).setCcdEnabled(true).setAngularDamping(.2).setLinearDamping(.14))
  w.createCollider(R.ColliderDesc.ball(d/2).setMass(.003).setRestitution(.1).setFriction(mu),body)
  balls.push({body,i})
 }
 let runPeak=0,runMean=0,runRms=0,nRun=0,maxDepth=0,maxN=0,maxTorque=0,maxNormalMoment=0,events=[],frames=[],unsafe=null,elapsed=0
 const delay=.7,counts=Array(steps).fill(0)
 
 let issued=0,clock=0,ready=delay,command=-1,next=delay,started=false,turn=0
 const log=[]
 for(let t=1;t<=Math.round(hz*(delay+(period+(demand?3:0))*steps));t++){
  const time=t/hz
  if(demand&&time>=next&&time>=ready){
   if(issued===catches.length&&issued<demand){
    command=time;issued++;log.push({time:round(time),id:issued});next=time+2
   }
  }
  if(demand&&time>=ready&&issued>events.length&&clock<steps){
   started=true;turn=time;ready=time+period-1e-8;clock++
  }
  const x=demand?(started?clock-1+Math.min(1,(time-turn)/period):0):Math.max(0,(time-delay)/period),index=Math.floor(x),u=Math.min(1,(x-index)/.70),theta=(smooth?x:(index+u-Math.sin(2*pi*u)/(2*pi)))*pi*2/slots
  rotor.setNextKinematicRotation(rot(theta));w.step()
  let N=0,moment=0,signed=0
  for(let c of v)w.contactPairsWith(c,o=>w.contactPair(c,o,(m,flip)=>{
   if(!o.parent().isDynamic())return;const n=m.normal()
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
   if(cup&&p.z< -20){
    if(b.enter==null){
     b.enter=time;let pocket=demand?clock-1:Math.ceil((time-delay)/period)-1
     if(demand&&events.length>=issued)unsafe??="extra delivery"
     if(pocket<0)unsafe??='uncommanded';else if(++counts[pocket]>1)unsafe??='double index'
     events.push([b.i,round(time),pocket])
    }
    if(Math.abs(p.x)>40||p.y<64||p.y>192||p.z< -80)unsafe??='catch escape'
    if(frame)frame.push(b.i,Math.round(p.x*10),Math.round(p.y*10),Math.round(p.z*10))
    const vel=b.body.linvel()
    b.dwell=(p.z< -68&&p.y<77&&Math.hypot(vel.x,vel.y,vel.z)<30)?(b.dwell??0)+1:0
    if(b.dwell>=hz*.05){
     catches.push([b.i,round(time),round(time-b.enter)])
     if(demand&&log.length)Object.assign(log.at(-1),{ball:b.i,latency:round(time-command),captured:round(time)})
     w.removeRigidBody(b.body);b.body=null
    }
   }else if(p.z< -20){
    if(Math.abs(p.x)>28||Math.abs(p.y-r)>28)unsafe??='escape'
    let pocket=Math.min(steps-1,Math.ceil((time-delay)/period)-1)
    if(pocket<0)unsafe??='uncommanded';else counts[pocket]++
    events.push([b.i,round(time),pocket]);w.removeRigidBody(b.body);b.body=null
   }else if(Math.hypot(p.x,p.y)>R0+13||p.z>h+193)unsafe??='overflow'
   else if(frame)frame.push(b.i,Math.round(p.x*10),Math.round(p.y*10),Math.round(p.z*10))
  }
  if(frame)frames.push(frame)
  if(maxDepth>1.0)unsafe??='overlap'
  elapsed=round(time)
  if(demand&&issued>catches.length&&time-command>Math.max(7,period*17))unsafe??="timeout"
  if(demand&&clock>=steps&&time>=ready&&events.length===catches.length)break
  if(unsafe||(demand?catches.length>=demand&&time>=next:(cup?catches:events).length===count&&time>=delay+(events.at(-1)[2]+1)*period))break
 }
 const left=balls.filter(b=>b.body).map(b=>b.i)
 let done=cup?catches:events
 if(new Set([...left,...done.map(e=>e[0])]).size!==count||left.length+done.length!==count)throw Error('balance')
 w.free()
 return {...(demand?{log,clock}:{}),...(cup?{catches}:{}),elapsed,unsafe,runPeak:round(runPeak),runMean:round(runMean/nRun),runRms:round(Math.sqrt(runRms/nRun)),maxDepth:round(maxDepth),maxN:round(maxN),maxNormalMomentNmm:round(maxNormalMoment),maxTorqueBoundNmm:round(maxTorque),events,left,counts:counts.slice(0,demand?clock:Math.max(0,Math.floor((elapsed-delay+.5/hz)/period))),...(film?{frames}:{})}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const c=JSON.parse(process.argv[2]||'{}')
 const r=test(c)
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({c,r}))
 console.log(c,r.elapsed,r.unsafe,r.maxDepth,r.events.length,r.counts.join(''),r.maxTorqueBoundNmm)
}
