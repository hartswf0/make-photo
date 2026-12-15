// Use the same pedals, contact shapes, traffic and 90 Hz steps as the browser.
import assert from 'node:assert/strict'
import {encounter} from '../encounter.js'
import {makeTraffic,transit,cars,fleet,pullIn} from '../fleet.js'
import {calls,turnHint} from '../dispatch.js'
import {stepControls} from '../controls.js'
function shift(id,rider=0,list=makeTraffic(),walls=[]){
 const f=encounter('city',17,{walls:[...list,...walls],transit:(s,dt)=>transit(list,s,dt)})
 f.s.traffic=list
 f.s.vehicle=id
 f.select(rider);f.begin();f.action('interact')
 assert.equal(f.s.rider.state,'aboard')
 return f
}
function run(f,seconds,keys={}){
 for(let i=0;i<Math.round(seconds*90);i++)stepControls(f,1/90,keys)
}
for(const id of fleet){
 // Start at the garage, pass the moving bus, brake, collect a real fare.
 const f=shift(id),{s}=f,c=s.cab
 let pulling=false,top=0
 for(let i=0;i<1600;i++){
  if(!i||i===57)f.action('horn')
  if(pullIn(s))pulling=true
  run(f,1/90,pulling?{pulling:true}:{forward:true})
  top=Math.max(c.v,top)
  if(pulling&&c.v===0)break
 }
 assert.equal(top,cars[id].top)
 assert.equal(s.contacts,0)
 assert(s.bonus&&s.passes>0)
 assert.equal(f.instruction()[0],'drop');f.action('interact')
 assert(s.trips===1&&s.total>=15)
 console.log(id,Math.round(3.6*top),'km/h, cinema',s.t.toFixed(1),'s, $'+s.total)
 // Full input, at speed. Brake and throttle together break traction.
 const g=shift(id,0,[]),p=g.s.cab
 run(g,1.92,{forward:true})
 run(g,.31,{forward:true,hold:true,turn:-1})
 assert(p.h<-.35&&p.sliding&&p.lateral>1)
 run(g,1.6,{hold:true});assert.equal(p.v,0)
 run(g,1.6,{brake:true});assert(p.v<-3)
 // Stop at different approach speeds, even at a slow presentation rate.
 for(const v of [4,10,cars[id].top*1.18]){
  const h=shift(id,0,[]),b=h.s.cab
  h.s.pace=1.18;b.v=v
  b.z=h.s.goal.z+v*v/(2*cars[id].brake)+4
  assert(pullIn(h.s))
  for(let k=0;k<16;k++)stepControls(h,.25,{pulling:true})
  assert.equal(h.instruction()[0],'drop');assert.equal(b.v,0)
 }
}
function expectCrash(f,kind){
 const {s}=f
 for(let i=0;i<450&&!s.hard;i++)run(f,1/90,{forward:true})
 assert(s.log.some(a=>a.type==='contact'&&a.what===kind),kind)
 assert(s.shock>1&&s.rider.grip>.9&&s.rider.fear>.35)
 assert.equal(f.count(),1)
 run(f,.08,{hold:true})
 assert(s.rider.lean>.15)
}
for(const id of fleet){
 const bus=makeTraffic().find(o=>o.lead)
 const f=shift(id,2,[bus]);f.s.cab.x=bus.x
 expectCrash(f,'traffic')
 assert(bus.speed>bus.target&&f.s.cab.v<cars[id].top)
 const c=shift(id,2,[],[{x:1,z:17,hx:1.2,hz:2.3,ext:2.6,kind:'parked car'}])
 expectCrash(c,'parked car')
 const d=shift(id,2,[],[{x:1,z:15,hx:1,hz:.25,ext:1.3,kind:'pier'}])
 expectCrash(d,'pier')
 const t=shift(id,2,[])
 t.s.freight[0].x=t.s.cab.x;expectCrash(t,'freight')
 assert(t.s.freight[0].y>0)
}
const oncoming=makeTraffic().find(o=>o.north&&o.sign>0&&o.street===0)
oncoming.at=oncoming.z=12
const head=shift('comet',2,[oncoming]);head.s.cab.x=oncoming.x
expectCrash(head,'traffic')
assert(head.s.cab.v<0)
const cross=makeTraffic().find(o=>!o.north&&o.sign>0&&o.street===0)
cross.at=cross.x=-11
const side=shift('checker',2,[cross])
side.s.cab.z=cross.z+10;side.s.cab.v=10
run(side,1.5)
assert(side.s.hard&&Math.abs(side.s.cab.x-.38)>.12&&cross.speed<cross.target)
for(const [i,call] of calls.entries()){
 const f=shift('comet',i),s=f.s
 assert.equal(s.r.p,call.p)
 if(call.p==='a'){run(f,3.7,{forward:true});assert(s.passes>0)}
 if(call.p==='h'){f.action('horn');run(f,.48);f.action('horn')}
 if(call.p==='l'){f.action('jam');for(let j=0;j<4;j++)f.action('note')}
 if(call.p==='t'){
  s.cab.v=16;assert.match(turnHint(s.cab,s.guide),/^Right/);s.cab.v=0
  s.cab.x=s.animal.x+2;s.cab.z=s.animal.z
  f.action('interact')
 }
 if(call.p==='r')f.action('radio')
 if(call.p==='m')assert.equal(turnHint(s.cab,s.guide),'Turn around')
 Object.assign(s.cab,{x:s.goal.x,z:s.goal.z,v:0})
 f.action('interact')
 assert(s.bonus&&s.total>=8,call.p)
}
console.log('Slides, braking, reverse, bus, head-on, cross traffic, parked car, pier, cargo and 8 requests passed.')
