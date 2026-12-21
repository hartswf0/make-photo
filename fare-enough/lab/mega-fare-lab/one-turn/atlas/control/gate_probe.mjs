// At the control directory run node gate_probe.mjs with @dimforge/rapier3d-compat 0.21.0.
// Isolated escaper, mm kg s. All tests issue exactly one gate command after settling.
import R from '@dimforge/rapier3d-compat'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
await R.init()
const firmware=readFileSync(new URL('release.py',import.meta.url),'utf8')
for (const snippet of ['FRONT, REAR = 145, 77','FRONT_SPEED = 420','limits(FRONT_SPEED,5600,40)','limits(260,3200,40)',"130 if state == 'RAISE' else 55"])
 assert(firmware.includes(snippet),'Recheck gate schedule after firmware change')
const round=x=>+x.toFixed(5), rad=Math.PI/180, c=Math.cos(12*rad),s=Math.sin(12*rad)
const perDeg=76.8/360, radius=perDeg/rad
// Same screening assumptions as ../redteam/Gates.md, deliberately independent of the lift ratio.
const screen={rpm:126*.8*.8,mNm:40.8*.8*.8,massKg:.04,guideDragN:.5,efficiency:.8}
function leg(angle,v,a){
 const accel=v/a,duration=angle/v+accel
 assert(angle>v*accel)
 return {duration,move:t=>t<=0?0:t<accel?a*t*t/2:t<duration-accel?v*(t-accel/2):t<duration?angle-a*(duration-t)**2/2:angle}
}
function schedule(frontSpeed,delta=0) {
 const front=leg(145,frontSpeed,5600), rear=leg(77+delta,260,3200)
 const open=rear.duration+.055,close=open+front.duration+.130,ret=close+front.duration+.055,end=ret+rear.duration+.055
 return {front:front.duration,rear:rear.duration,open,close,ret,end,
  pos:(i,t)=>i?34-perDeg*(rear.move(t)-rear.move(t-ret)):3+perDeg*(front.move(t-open)-front.move(t-close))}
}
function run({speed,n,d,mu,hz,delta=0}) {
 const p=schedule(speed,delta)
 // Trough frame of solve/flat.mjs. Transform both 12 degree inclines into gravity.
 const w=new R.World({x:9810*s,y:-9810*c*c,z:9810*c*s})
 w.timestep=1/hz;w.lengthUnit=100;w.numSolverIterations=12
 const ip=w.integrationParameters
 ip.numInternalPgsIterations=2;ip.contact_natural_frequency=1200
 ip.normalizedAllowedLinearError=.0001;ip.normalizedPredictionDistance=.08
 const base=w.createRigidBody(R.RigidBodyDesc.fixed())
 const box=(x,y,z,a,b,h,body=base)=>w.createCollider(R.ColliderDesc.cuboid(a/2,b/2,h/2).setTranslation(x,y,z).setFriction(mu).setRestitution(.06),body)
 box(0,-4,124,24,8,248);box(16,65,124,8,130,248);box(-16,24,192,8,48,112)
 for(const z of [180,196,220])box(0,33.6,z,24,3.2,8)
 const fingers=[0,1].map(i=>{
   const xyz=t=>({x:0,y:p.pos(i,t)+(i?24:19.2),z:i?188:212})
   const a=xyz(-1),body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(a.x,a.y,a.z))
   const col=box(0,0,0,24,i?48:38.4,i?3.2:8,body)
   return {body,col,xyz,axialN:0,normalN:0,mNm:0,peakAt:0}
 })
 const balls=Array.from({length:n},(_,i)=>{
   const body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(i%2?-.8:.8,d/2+.03,197.8-i*19.5).setLinearDamping(.1).setAngularDamping(.15).setCcdEnabled(true))
   const col=w.createCollider(R.ColliderDesc.ball(d/2).setMass(.003).setFriction(mu).setRestitution(.11),body)
   return {body,col,i}
 })
 let deep=0,clear=null,staged=false,frontSeat=false,exits=[]
 const seated=b=>!b.out&&Math.abs(b.body.translation().z-(208-d/2))<.5&&Math.abs(b.body.linvel().z)<5
 for(let tick=-hz+1;tick<=Math.ceil((p.end+.5)*hz);tick++){
   const t=tick/hz
   for(const f of fingers)f.body.setNextKinematicTranslation(f.xyz(t))
   w.step()
   if(t===0)staged=seated(balls[0])
   if(t<0)continue
   for(const [i,f] of fingers.entries()){
     let normal=0,axial=0,friction=0
     w.contactPairsWith(f.col,o=>w.contactPair(f.col,o,(m,flip)=>{
       const q=m.normal(),dot=q.y*(flip?1:-1)
       for(let k=0;k<m.numContacts();k++){
         const F=m.contactImpulse(k)*hz/1000
         if(F>0){
           const a=f.col.translation(),b=o.translation()
           assert((flip?1:-1)*(q.x*(a.x-b.x)+q.y*(a.y-b.y)+q.z*(a.z-b.z))>0,'rack sign')
         }
         normal+=F;axial+=dot*F;friction+=F*mu*Math.sqrt(Math.max(0,1-dot**2))
       }
     }))
     // Motor-side envelope. Signed normal with both friction limits; add the full
     // commanded acceleration allowance on every moving step, including cruise.
     const dir=Math.sign(p.pos(i,t)-p.pos(i,t-1/hz))
     const bias=screen.massKg*9.81*c*c+dir*screen.guideDragN
     const inertial=dir?screen.massKg*(i?3200:5600)*perDeg/1000:0
     const torque=(Math.abs(bias-axial)+friction+inertial)*radius/screen.efficiency
     if(torque>f.mNm){f.mNm=torque;f.peakAt=t}
     f.normalN=Math.max(f.normalN,normal);f.axialN=Math.max(f.axialN,Math.abs(axial)+friction)
   }
   for(const b of balls)if(!b.out){
     w.contactPairsWith(b.col,o=>w.contactPair(b.col,o,m=>{
       for(let j=0;j<m.numContacts();j++)deep=Math.max(deep,-m.contactDist(j))
     }))
     const z=b.body.translation().z
     if(!b.i&&z>=216+d/2&&clear===null)clear=t
     if(z>=248){b.out=true;exits.push({id:b.i,t:round(t)});w.removeRigidBody(b.body)}
   }
 }
 frontSeat=n===1||seated(balls[1])
 const reason=!staged?'not staged':exits.length>1?'multiple':!exits.length?'none':exits[0].id!==0?'order':
   clear===null||clear>=p.close?'not clear at closure':!frontSeat?'follower not seated':deep>=1?'overlap':null
 w.free()
 const loads=fingers.map(f=>({normalN:round(f.normalN),axialBoundN:round(f.axialN),mNm:round(f.mNm),peakAt:round(f.peakAt)}))
 return {n,d,mu,hz,delta,speed,reason,exits,clearanceMs:clear===null?null:round((p.close-clear)*1000),overlapMm:round(deep),front:loads[0],rear:loads[1]}
}
const rows=[]
function trial(n,d,mu,hz,delta=0){
 for(const speed of [500,420])rows.push(run({n,d,mu,hz,delta,speed}))
}
for(const hz of [480,720])for(const d of [18.2,18.5,18.8])for(const mu of [.15,.22,.42,.60])for(let n=1;n<=5;n++)trial(n,d,mu,hz)
for(const delta of [-1,1])for(const d of [18.2,18.5,18.8])for(const mu of [.22,.60])for(const n of [3,5])trial(n,d,mu,480,delta)
for(let n=1;n<=5;n++)trial(n,16,.22,480)
const summary={}
for(const speed of [500,420]){
 const p=schedule(speed)
 const r=summary[speed]={frontMs:round(1000*p.front),rearMs:round(1000*p.rear),cycleMs:round(1000*p.end),frontRpm:round(speed/6),frontMarginRpm:round(screen.rpm-speed/6)}
 for(const [label,choose] of Object.entries({primary:x=>x.d>=18&&!x.delta,offset:x=>x.delta,small:x=>x.d<18})){
  const cases=rows.filter(x=>x.speed===speed&&choose(x))
  const extrema=f=>Math.max(...cases.map(f))
  const faults={}
  for(const x of cases)if(x.reason)faults[x.reason]=(faults[x.reason]||0)+1
  r[label]={tests:cases.length,pass:cases.filter(x=>!x.reason).length,faults,
    minClearanceMs:Math.min(...cases.map(x=>x.clearanceMs)),maxOverlapMm:extrema(x=>x.overlapMm),
    maxFrontMNm:extrema(x=>x.front.mNm),maxRearMNm:extrema(x=>x.rear.mNm),
    peakFrontN:extrema(x=>x.front.normalN),peakRearN:extrema(x=>x.rear.normalN)}
 }
}
console.log(summary)
writeFileSync(new URL('gate_probe.json',import.meta.url),JSON.stringify({rapier:R.version(),screen,summary,rows},null,1)+'\n')

for(const r of Object.values(summary)){
 assert.equal(r.primary.pass,120)
 assert.equal(r.offset.pass,24)
 assert.equal(r.small.faults.multiple,4)
}
assert(summary[420].primary.maxFrontMNm<screen.mNm && summary[420].primary.maxRearMNm<screen.mNm)
assert(summary[420].frontMarginRpm>0 && summary[500].frontMarginRpm<0)
