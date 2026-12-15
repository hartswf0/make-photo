import {stepControls} from '../controls.js'
// node fare-enough/tools/check.mjs
import assert from 'node:assert/strict'
import {encounter,routes} from '../encounter.js'
import {calls} from '../dispatch.js'
import {bank} from '../sound/bank.js'
function run(f,d,keys){for(let i=0;i<Math.round(d*90)&&!f.s.ended;i++)f.tick(1/90,keys)}
const fresh=(zone,seed=51,walls=[])=>{
 const f=encounter(zone,seed,{walls})
 f.begin();return f
}
const paths=new Set(),lines=new Set(),outcomes={}
for(const zone of Object.keys(routes)){
 for(let seed=3;seed<101;seed++){
  const f=fresh(zone,seed),s=f.s
  if(zone==='city')f.action('interact')
  for(let i=0;i<96&&!s.ended;i++){
   if((i+seed)%17===0)f.action('interact')
   if(i%19===0&&seed%2===0)f.action('horn')
   if(i%33===0)f.action('radio')
   if(i===39)f.action('lens')
   run(f,.36,{forward:i<29||i>62,turn:Math.sin(i*.32+seed)*.3,hold:i>=37&&i<56})
   for(const obj of [s.cab,s.animal,s.walker,...s.cans,...s.freight,s.rider]){
    for(const [key,val] of Object.entries(obj))if(typeof val==='number')assert(Number.isFinite(val),key)
   }
  }
  const spoken=s.log.filter(e=>e.type==='line').map(e=>e.cue)
  for(const e of s.log)if(e.type==='line')assert(bank[e.key])
  paths.add(spoken.join('/'));spoken.forEach(id=>lines.add(id))
  outcomes[s.rider.state]=(outcomes[s.rider.state]||0)+1
 }
 // Neither speaking nor just waiting can deliver the fare.
 const F=fresh(zone)
 run(F,360,{})
 assert.equal(F.s.meters,0);assert.equal(F.s.rider.state,zone==='city'?'waiting':'aboard')
 if(zone==='city')F.action('interact')
 assert.equal(F.s.rider.state,'aboard')
 F.s.cab.x=F.s.goal.x;F.s.cab.z=F.s.goal.z
 run(F,9);assert.equal(F.s.rider.state,'aboard')
 F.action('interact');assert.equal(F.s.rider.state,'arrived')
 assert.equal(F.s.trips,1);const earned=F.s.total;assert(earned>0)
 run(F,12);assert.equal(F.s.rider.state,'waiting');assert(!F.s.ended)
 F.s.cab.x=F.s.pick.x;F.s.cab.z=F.s.pick.z
 F.action('interact');assert.equal(F.s.rider.state,'aboard');assert.equal(F.s.total,earned)
}
const city=fresh('city',22)
const drive=city.s
for(let i=0;i<calls.length;i++){
 assert.equal(drive.r.p,calls[i%calls.length].p)
 drive.cab.x=drive.pick.x;drive.cab.z=drive.pick.z
 city.action('interact');run(city,.9)
 assert.equal(drive.rider.state,'aboard')
 city.action('jam');drive.jam=true
 run(city,2,{forward:true});assert.equal(drive.cab.v,0)
 drive.jam=false
 drive.cab.x=drive.goal.x;drive.cab.z=drive.goal.z
 city.action('interact');run(city,11)
 assert.equal(drive.trips,i+1)
 assert.equal(drive.rider.state,'waiting')
}
const call=fresh('city',4)
call.s.cab.z=-56;assert.equal(call.instruction()[0],'hail')
call.action('interact');assert.equal(call.s.r.p,'a')
const speeds=[.64,1,1.18].map(n=>{
 const cab=fresh('city');cab.s.pace=n
 cab.s.walker.z=-99;cab.s.animal.x=-9
 run(cab,6,{forward:true})
 return +cab.s.cab.v.toFixed(2)
})
assert(speeds[0]<11&&speeds[1]>16&&speeds[0]<speeds[1]&&speeds[1]<speeds[2])
const fork=care=>{
 const f=fresh('mars',81)
 run(f,1.1);assert(f.s.voice)
 f.impact('wall',11,.31);run(f,.85)
 assert.equal(f.count(),1);assert(f.s.log.some(x=>x.type==='interrupted'))
 if(care){f.s.cab.x=f.loose().x;f.s.cab.z=f.loose().z;f.action('interact');assert.equal(f.count(),2)}
 run(f,1.1)
 f.impact('wall',11,.31);run(f,.92)
 if(care){f.s.cab.x=f.loose().x;f.s.cab.z=f.loose().z;f.action('interact')}
 run(f,11)
 return f
}
const yes=fork(true),no=fork(false)
assert.equal(yes.s.rider.state,'aboard')
assert.equal(no.s.rider.state,'aboard')
assert(no.s.rider.insists)
no.impact('wall',9);run(no,4)
no.s.cab.x=12;no.s.cab.z=26
no.action('interact');run(no,1)
no.action('interact');assert.equal(no.s.rider.state,'walked')
let f=fresh('yard',1234,[{x:-3.6,z:13,hx:4,hz:.4,kind:'truck',ext:5}])
f.s.freight.forEach(o=>o.x+=23);f.s.animal.x=-15;run(f,4.05,{forward:1})
assert(f.s.hard>0);assert(f.s.cab.z>13);assert(f.s.log.some(x=>x.type==='contact'&&x.what==='truck'))
const helper=fresh('rail');run(helper,.42);helper.impact('walker',3);run(helper,.8);helper.s.cab.x=helper.s.walker.x;helper.s.cab.z=helper.s.walker.z
assert.equal(helper.instruction()[0],'aid');helper.action('interact');assert(helper.s.walker.aid)
const gift=fresh('mars');gift.s.cab.x=gift.s.animal.x;gift.s.cab.z=gift.s.animal.z;gift.action('interact');assert.equal(gift.count(),1);assert(gift.s.animal.given)
const crossing=fresh('rail',9)
crossing.s.cab.z=9;crossing.s.train.x=80;crossing.s.train.v=12
crossing.s.animal.x=20;crossing.s.walker.z=28;crossing.s.freight.forEach(o=>o.x+=24)
run(crossing,8,{hold:1})
assert.equal(crossing.s.log.filter(o=>o.what==='Waited for the train').length,1)
assert(!crossing.s.hard)
const collision=fresh('rail',9)
collision.s.train.x=80;collision.s.cab.z=6
collision.s.freight.forEach(o=>o.x+=24)
run(collision,2.3,{forward:1})
assert(collision.s.railTime>0)
const exit=fresh('yard')
exit.impact('wall',11);exit.s.cab.x=exit.s.goal.x;exit.s.cab.z=exit.s.goal.z
exit.action('interact');run(exit,2)
assert.equal(exit.loose().y,0,'cargo must settle even after exit')
assert(paths.size>50)
console.log({speeds,overpassFares:drive.trips,uniqueExchanges:paths.size,heard:lines.size,voices:Object.values(bank).filter(k=>k.length>4).length,outcomes,stoppedAndHelped:yes.s.rider.state,ignoredLoss:no.s.rider.state})

// Thirty frames per second and one frame per second must cover the same
// street, with identical freight and steering inputs.
const cruiseAt=hz=>{
 const sim=fresh('city',9)
 let spare=0
 for(let i=0;i<6*hz;i++)spare=stepControls(sim,spare+1/hz,{forward:1},true)
 return sim.s
}
const fastFrames=cruiseAt(30),slowFrames=cruiseAt(1)
assert(slowFrames.cab.v>5&&slowFrames.meters>23)
assert.equal(slowFrames.cab.z,fastFrames.cab.z)
assert.equal(slowFrames.cab.v,fastFrames.cab.v)
console.log('six seconds of cruise at both frame rates',slowFrames.meters.toFixed(2),'m')
