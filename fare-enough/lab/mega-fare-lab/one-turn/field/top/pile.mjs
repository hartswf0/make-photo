import R from '@dimforge/rapier3d-compat'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
await R.init()
const coarse=Boolean(process.env.COARSE)
const scenario=Number(process.argv[2]||0)
const [d,mass,mu,seed]=[[18.2,2.8,.15,981],[18.5,3,.24,775],[18.8,4,.42,993]][scenario]
let salt=seed
const rand=()=>(salt=Math.imul(salt,1664525)+1013904223>>>0)/4294967296
const r=d/2, half=80, height=144, fly=170, cupX=112, headRadius=5, count=300
const w=new R.World({x:0,y:-9810,z:0})
w.lengthUnit=100;w.timestep=1/(coarse?240:360);w.numSolverIterations=coarse?6:8
w.integrationParameters.normalizedAllowedLinearError=.0001
w.integrationParameters.contact_natural_frequency=600;w.integrationParameters.numInternalPgsIterations=2
const frame=w.createRigidBody(R.RigidBodyDesc.fixed())
function wall(x,y,z,b,h,l){
 w.createCollider(R.ColliderDesc.cuboid(b/2,h/2,l/2).setTranslation(x,y,z).setFriction(mu),frame)
}
wall(0,-4,0,176,8,176)
for(let k of [-1,1]){wall(k*84,72,0,8,144,176);wall(0,72,k*84,160,144,8)}
const stock=[]
for(let id=0;id<count;id++){
 const x=id%8,z=Math.floor(id/8)%8,y=Math.floor(id/64)
 const a=(x-3.5)*20+rand()-.5,b=(z-3.5)*20+rand()-.5
 const body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(a,40+y*20+rand(),b).setCcdEnabled(true).setLinearDamping(.1).setAngularDamping(.3))
 w.createCollider(R.ColliderDesc.ball(r).setMass(mass/1000).setFriction(mu).setRestitution(.08),body)
 stock.push({id,body})
}
const round=x=>Math.round(x*1000)/1000
// Trapezoidal travel, mm and s. XY straight-line move is vector-speed limited.
function move(mm){const v=400,a=1500;return mm<=v*v/a?2*Math.sqrt(mm/a):mm/v+v/a}
function candidate(){
 const pile=stock.map(b=>({...b,...b.body.translation()})).sort((a,b)=>b.y-a.y)
 const t=pile[0]
 const clearWall=half-Math.max(Math.abs(t.x),Math.abs(t.z))
 let ballClear=clearWall-r,wandClear=clearWall-headRadius
 for(let i=1;i<pile.length;i++){
  const c=pile[i],dr=Math.hypot(t.x-c.x,t.z-c.z),dy=t.y-c.y
  // vertical sweep begins at crown minus 1 mm. All other centers lie below this plane.
  wandClear=Math.min(wandClear,Math.hypot(Math.max(0,dr-headRadius),dy+r-1)-r)
  ballClear=Math.min(ballClear,Math.hypot(dr,dy)-d)
 }
 const seconds=2*(move(Math.hypot(cupX-t.x,t.z))+move(fly-t.y))+.5
 return {id:t.id,x:round(t.x),y:round(t.y),z:round(t.z),ballClear:round(ballClear),wandClear:round(wandClear),seconds:round(seconds)}
}
const picks=[],frames=[]
for(let tick=0;tick<(coarse?360:540);tick++)w.step()
while(stock.length){
 const t=candidate()
 if(scenario===1)frames.push(stock.flatMap(b=>{const {x,y,z}=b.body.translation();return [b.id,...[x,y,z].map(v=>Math.round(v*10))]}))
 picks.push(t)
 const [removed]=stock.splice(stock.findIndex(b=>b.id===t.id),1)
 w.removeRigidBody(removed.body)
 // Re-settle after each ideal vertical deletion. Time compression permitted only in this reachability test.
 for(let i=0;i<(coarse?16:36);i++)w.step()
}
w.free()
assert.equal(new Set(picks.map(t=>t.id)).size,count)
const summary={d,mass,mu,seed,selected:picks.length,firstCrown:round(picks[0].y+r),lastCrown:round(picks.at(-1).y+r),minBallClear:Math.min(...picks.map(p=>p.ballClear)),minWandClear:Math.min(...picks.map(p=>p.wandClear)),sweepRejected:picks.filter(p=>p.ballClear<-.2||p.wandClear<1||p.y+r>height||p.y<r-.2).length,worstSeconds:Math.max(...picks.map(p=>p.seconds)),over2s:picks.filter(p=>p.seconds>2).length}
console.log(summary)
writeFileSync('pile'+scenario+'.json',JSON.stringify({summary,picks}))
if(scenario===1&&!coarse)writeFileSync('stock.bin',new Uint8Array(new Int16Array(frames.flat()).buffer))
