import R from '@dimforge/rapier3d-compat'
import fs from 'node:fs'
await R.init()
function test({n=10,wall=70,roof=74,diam=18.5,hz=240,mu=.22,step=1.65,phase=0,film=false,seed=42,order=[2,1,3,0],gap=30,side=10,tip=9,rad=40,ramp=.13}={}){
 const w=new R.World({x:0,y:24525,z:0})
 w.lengthUnit=250;w.timestep=1/hz;w.numSolverIterations=42
 w.integrationParameters.normalizedAllowedLinearError=.0001
 w.integrationParameters.contact_natural_frequency=1100
 const add=(c,b)=>w.createCollider(c.setFriction(mu).setRestitution(.08),b)
 const box=(x,y,z,a,b,c)=>add(R.ColliderDesc.cuboid(a/2,b/2,c/2).setTranslation(x,y,z))
 const high=650
 box(wall+10,(110-high)/2,0,20,high+110,60)
 box(side-10,-(roof+high)*.5,0,20,high-roof,60)
 box(-80,0,0,20,2*roof,60)
 box(-40,126,0,60,80,60)
 for(let k of [-1,1])box(10,(86-high)/2,(gap+10)*k,220,86+high,20)
 // cup floor and captive walls
 box(30,162,-60,80,8,180)
 for(let k of [-1,1]){
  box(30+k*50,126,-60,20,80,180)
  box(30,126,-60+k*100,80,80,20)
 }
 const M=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
 const coll=[],angles=[],q=a=>({x:0,y:0,z:Math.sin(a/2),w:Math.cos(a/2)})
 for(let i=0;i<4;i++){
  const a=order[i]*Math.PI/2,z=(i-1.5)*10,x=Math.cos(a),y=Math.sin(a)
  const pt=[]
  for(let dz of [-5,5])for(let j=0;j<32;j++){
   const t=j*Math.PI/16,l=(Math.cos(t)>0?rad:0)+9*Math.cos(t),m=9*Math.sin(t)
   pt.push(l*x-m*y,l*y+m*x,z+dz)
  }
  coll.push(add(R.ColliderDesc.convexHull(new Float32Array(pt)),M))
 }
 for(let i=0;i<4&&tip;i++){
   const a=order[i]*Math.PI/2,x=rad*Math.cos(a),y=rad*Math.sin(a)
   coll.push(add(R.ColliderDesc.cylinder(20,tip).setTranslation(x,y,0).setRotation({x:Math.SQRT1_2,y:0,z:0,w:Math.SQRT1_2}),M))
 }
 for(let i=0;i<4&&tip;i++){
  const a=order[i]*Math.PI/2,x=rad*Math.cos(a),y=rad*Math.sin(a)
  for(let [l,h] of [[12,4],[4,12]])coll.push(add(R.ColliderDesc.cuboid(l/2,h/2,29.5).setTranslation(x,y,0),M))
 }
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5
 const d=diam*2.5,balls=[]
 for(let i=0;i<n;i++){
  const rb=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(wall-30+rand()*10,-90-i*50,rand()*10).setCcdEnabled(true))
  add(R.ColliderDesc.ball(d/2).setMass(.003),rb)
  balls.push({i,rb})
 }
 const events=[],receipts=[],frames=[],loads=[]
 let maxWall=0,worst=null;let fault='',maxPen=0,peak=0,torque=0,previous=0,started=0
 const warm=1,period=step+1.35
 for(let k=0;k<=Math.round((warm+n*period)*hz);k++){
  let t=k/hz,u=Math.max(0,(t-warm)/period),j=Math.floor(u+1e-7),s=Math.max(0,Math.min(1,(u-j)*period/step)),a=phase+j*90+90*((s<ramp?s*s/(2*ramp):s>1-ramp?1-ramp-(1-s)**2/(2*ramp):s-ramp/2)/(1-ramp))
  M.setNextKinematicRotation(q(a*Math.PI/180))
  w.step()
  let sum=0
  for(let c of coll)w.contactPairsWith(c,o=>w.contactPair(c,o,(m,flip)=>{
   if(!o.parent()?.isDynamic())return
   for(let h=0;h<m.numContacts();h++){
    let p=m.solverContactPoint(0),normal=m.normal(),force=Math.abs(m.contactImpulse(h))*hz*.0004
    const depth=-m.contactDist(h)*.4
    maxPen=Math.max(maxPen,depth)
    peak=Math.max(peak,force)
    if(p)sum+=force*(Math.abs(p.x*normal.y-p.y*normal.x)+mu*Math.hypot(p.x,p.y))*.4
   }
  }))
  torque=Math.max(torque,sum)
  for(let b of balls)if(!b.done){
   const p=b.rb.translation()
   w.contactPairsWith(b.rb.collider(0),o=>w.contactPair(b.rb.collider(0),o,m=>{
    for(let h=0;h<m.numContacts();h++){
      let depth=-m.contactDist(h)*.4
      if(depth>maxWall){maxWall=depth;worst=[t,b.i,p.x,p.y,p.z]}
    }
   }))
  }
  const frame=[t,a]
  for(let b of balls)if(!b.done){
   let p=b.rb.translation(),v=b.rb.linvel()
   if(p.y>88&&!b.exit){events.push([b.i,t,j]);b.exit=t}
   if(b.exit&&p.x> -10&&p.x<70&&p.z<30&&p.z> -150&&p.y>158-d/2-2&&Math.hypot(v.x,v.y,v.z)<75)b.dwell=(b.dwell??0)+1;else b.dwell=0
   if(b.dwell>=hz*.1){receipts.push([b.i,t]);b.done=true;w.removeRigidBody(b.rb)}
   if(!b.done)frame.push([b.i,...[p.x,p.y,p.z].map(x=>+x.toFixed(2))])
   if(p.y>180||p.x<-100||p.z< -180||p.z>55||p.x>100)fault='escape'
  }
  if(film&&k%(hz/30)===0)frames.push(frame)
  if(j>started){loads.push(events.length-previous);previous=events.length;started=j}
  if(maxPen>1)fault='penetration'
  if(fault||j===n)break
 }
 w.free()
 return {maxWall,worst,fault,loads,events,receipts,maxPen,peak,torque,frames,high}
}
export {test}
