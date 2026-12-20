import R from '@dimforge/rapier3d-compat'
await R.init()
const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
export const lead=1.2,period=2
export function poses(t,s){
 const u=t<lead?-1:(t-lead)%period
 const rear=ease((u-.02)/.32)-ease((u-1.13)/.29)
 const front=ease((u-.34-s.lag)/.18)-ease((u-.87)/.19)
 return [3+front*31,34+(s.gap-34)*rear]
}
const round=v=>Math.round(v*1e4)/1e4
export function run(s,c,record=false){
 const {pitch,width,angle}=s,{n,d,seed,mu,mass,turns,hz=360}=c
 if(d>=width||d>31||(!c.supply&&n*(d+.8)+46>320)||width>=2*d)return {pass:false,fail:'fit',out:[],good:0,attempts:turns}
 let salt=seed;const rand=()=>((salt=Math.imul(salt,1664525)+1013904223>>>0)/4294967296)
 const a=angle*Math.PI/180,w=new R.World({x:9810*Math.sin(a),y:-9810*Math.cos(a),z:0})
 w.timestep=1/hz;w.lengthUnit=100;w.numSolverIterations=6;w.integrationParameters.normalizedAllowedLinearError=.0001
 w.integrationParameters.contact_natural_frequency=600;w.integrationParameters.numInternalPgsIterations=2
 const fixed=w.createRigidBody(R.RigidBodyDesc.fixed())
 const box=(x,y,z,b,h,l,rb=fixed)=>w.createCollider(R.ColliderDesc.cuboid(b/2,h/2,l/2).setTranslation(x,y,z).setFriction(mu).setRestitution(.04),rb)
 box(-140,-3.2,0,360,6.4,width+16)
 for(let k of [-1,1])box(-140,16,k*(width+8)/2,360,32,8)
 box(-324,16,0,8,32,width)
 if(c.drop){
  for(let x of new Set([-40,-34,-28,-22,-16,-10,-pitch/8-1,-pitch/8+1,-1,1,4]))box(x*8+4,33.6,0,8,3.2,width)
 }else for(let [x1,x2] of [[-320,-pitch],[-pitch+8,0],[8,40]])box((x1+x2)/2,33.6,0,x2-x1,3.2,width)
 const gates=[4,4-pitch].map((x,i)=>{
  const b=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x,poses(0,s)[i],0))
  return {b,x,coll:box(0,i&&s.thin?24:19.2,0,i&&s.thin?3.2:8,i&&s.thin?48:38.4,width,b)}
 })
 const spawn=id=>{
  const x=c.supply?-c.entry:-42-id*(d+.8)-rand()*.5,z=(rand()-.5)*(width-d-.2)
  const body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,(c.drop?36:0)+d/2+.2+rand()*1.5,z).setCcdEnabled(true).setLinearDamping(.09).setAngularDamping(.09))
  w.createCollider(R.ColliderDesc.ball(d/2).setMass(mass/1000).setFriction(mu).setRestitution(.14),body)
  return {id,body}
 }
 const balls=c.supply?[]:Array.from({length:n},(_,i)=>spawn(i))
 let flight=[],arrivals=[],lastLaunch=-1,launched=0,peakStock=0
 let events=[],out=[],reload=[],frames=[],maxDepth=0,normalN=0,liftN=0,peakAt=0,fail=null,good=0,first=0,empty=0
 let total=lead+period*turns,previous=0
 for(let tick=0;tick<=Math.round(total*hz);tick++){
  let t=tick/hz,ys=poses(t,s)
  if(c.supply){
   // At the chute interface. A flight contains one ball and consumes a slot in advance.
   if(launched<n&&launched-events.length<2&&t-lastLaunch>=.25-1e-7){
    lastLaunch=t;flight.push({id:launched++,at:t+c.transit})
   }
   if(flight.length&&t>=flight[0].at-1e-7){
    const inletBlocked=balls.some(b=>!b.last&&Math.abs(b.body.translation().x+c.entry)<d+.1)
    if(inletBlocked){fail='inlet conflict';break}
    let {id}=flight.shift();balls.push(spawn(id));arrivals.push(round(t));peakStock=Math.max(peakStock,arrivals.length-events.length)
   }
  }
  gates.forEach(({b,x},k)=>b.setNextKinematicTranslation({x,y:ys[k],z:0}))
  if(tick)w.step()
  let forces=[0,0]
  for(let [i,{coll}] of gates.entries()){
   let f=0,load=0
   w.contactPairsWith(coll,other=>w.contactPair(coll,other,m=>{
    const v=m.normal()
    for(let j=0;j<m.numContacts();j++){
     maxDepth=Math.max(maxDepth,-m.contactDist(j))
     const force=Math.abs(m.contactImpulse(j))*hz/1000
     f+=force;load+=force*(Math.abs(v.y)+mu*Math.hypot(v.x,v.z))
    }
   }))
   normalN=Math.max(normalN,f);forces[i]=load
   if(load>liftN){liftN=load;peakAt=t}
  }
  let frame=[],staged=0
  for(let b of balls){
   const p=b.last||b.body.translation()
   if(!b.last&&p.x>=40){
    events.push({t:round(t),id:b.id});b.last=p;w.removeRigidBody(b.body)
    if(t<=lead||t>lead&&(t-lead)%period<.29)fail??='leak'
   }
   if(!b.last&&p.x<0&&p.x>=-d*.85&&p.y<d)staged++
   if(record)frame.push(...[p.x,p.y,p.z].map(round))
  }
  if(record&&tick%(hz/30)===0)frames.push([round(t),...ys.map(round),...forces.map(round),...frame])
  if(maxDepth>1)fail??='overlap'
  if(tick===Math.round(hz*lead)){first=staged;if(staged!==1)fail??='start'}
  if(tick>Math.round(lead*hz)&&(tick-Math.round(lead*hz))%(hz*period)===0){
   const count=events.length-previous;previous=events.length
   out.push(count);reload.push(staged)
   if(count!==1)fail??=count?'double':'miss'
   if(staged!==Number(events.length<n))fail??='reload'
   if(!fail)good++
  }
  if(c.supply&&!record)while(balls[0]?.last)balls.shift()
  if(fail)break
 }
 w.free()
 return {pass:!fail&&good===turns,fail,out,reload,first,good,attempts:turns,maxDepth:round(maxDepth),normalN:round(normalN),liftN:round(liftN),peakAt:round(peakAt),events,...c.supply?{arrivals,peakStock}:{},...record?{frames,s,c}:{}}
}
