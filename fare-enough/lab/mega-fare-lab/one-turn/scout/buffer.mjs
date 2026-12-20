// Run node buffer.mjs in scout/. This is a discrete-event control experiment.
// No mechanical load, ball motion, or sensor reliability is predicted.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const policies = {
  run:'Lift at every flight opportunity until the last request finishes.',
  level:'Start at the low mark and stop at the high mark. Flights in transit continue.',
  reserve:'Reserve one slot per launched flight until its encoder window closes. Cross-check ready and high beams against independent entry and departure counts.'
};
const setup={tickMs:50,railCapacity:3,high:2,low:1,launchPitchMs:250,flightMs:700,readySettleMs:150,strokeMs:2000,releaseMs:600,exitMs:850,checkMs:1100,deadlineMs:3500,requestSpacingMs:2000};
const cases=[
 {id:'cold',stock:300,requests:12},
 {id:'coast',stock:40,requests:12,flightMs:1400},
 {id:'deplete',stock:300,requests:300},
 {id:'last six',stock:6,requests:6},
 {id:'empty and paired flights',stock:40,requests:12,pattern:[0,0,2,0,1,1,0,2,1]},
 {id:'consecutive doubles',stock:40,requests:12,pattern:[2,2,1,1]},
 {id:'slow pickup',stock:40,requests:12,pattern:[0,0,0,1],flightMs:1200},
 {id:'return blocked',stock:40,requests:12,blocked:true},
 {id:'empty elevator',stock:300,requests:6,pattern:[0],expected:'starved'},
 {id:'ready stuck on',stock:40,requests:6,ready:true,expected:'level disagreement'},
 {id:'ready stuck off',stock:40,requests:6,ready:false,expected:'level disagreement'},
 {id:'high stuck off',stock:40,requests:6,high:false,expected:'level disagreement'},
 {id:'high stuck on',stock:40,requests:6,high:true,expected:'level disagreement'},
 {id:'blocked chute',stock:40,requests:6,blockChute:true,expected:'missing exit'},
 {id:'missing count',stock:40,requests:6,noPulse:true,expected:'counter disagreement'},
 {id:'one pulse for two',stock:40,requests:6,double:true,expected:'counter disagreement'},
 {id:'spurious pulse',stock:40,requests:6,bounce:true,expected:'counter disagreement'}
];
export function simulate(policy,scenario){
 assert(Object.hasOwn(policies,policy));
 const {stock,requests,flightMs=setup.flightMs,pattern=[1]}=scenario;
 let t=0,bulk=stock,rail=0,ledger=0,flights=[],chute=0,cup=0,lost=0,returned=0,pickups=0,empties=0,attempts=0,confirmed=0;
 let current=null,lastReady=0,enabled=true,stop=null,peak=0,late=0,spareUsed=0,maxWait=0,commands=new Set();
 const traces=[],events=[],violations=new Set();
 const note=(event,value=0)=>{const item=[t,event,value,rail,flights.length,bulk,cup];if(traces.length<15)traces.push(item);else{events.push(item);if(events.length>9)events.shift()}};
 const halt=why=>{if(!stop){stop={t,why,issued:attempts};note(why)}};
 const by=()=>confirmed*setup.requestSpacingMs;
 const invariant=(cond,name)=>{if(!cond)violations.add(name)};
 const booked=()=>flights.reduce((n,f)=>n+f.count,0);
 note('boot');
 const end=(requests+4)*setup.requestSpacingMs+flightMs;
 for(t=0;t<=end;t+=setup.tickMs){
  // A stop cannot recall a flight. Resolve every arrival and count any return.
  while(flights.length&&flights[0].due<=t){
   const f=flights.shift();
   if(!enabled||stop||confirmed===requests)late+=f.count;
   let admitted=Math.min(setup.railCapacity-rail,f.count),extra=f.count-admitted;
   if(admitted&&rail===0)lastReady=t+setup.readySettleMs;
   rail+=admitted;ledger+=admitted;
   if(rail>peak)peak=rail;
   if(rail>setup.high&&admitted)spareUsed++;
   note('arrival',admitted);
   if(extra){
    if(scenario.blocked){lost+=extra;note('uncontained',extra);halt('overflow')}
    else{bulk+=extra;returned+=extra;note('return',extra)}
   }
  }
  // A commissioned stroke completes mechanically even if a later fault latches.
  if(current){
   const dt=t-current.t;
   if(dt===setup.releaseMs){
    const n=Math.min(rail,scenario.double&&attempts===2?2:1);
    rail-=n;ledger-=n;chute+=n;current.picked=n;lastReady=t+setup.readySettleMs;
    note('isolator',n);if(!n)violations.add('empty stroke');
   }
   if(dt===setup.exitMs&&!(scenario.blockChute&&attempts===2)){
    current.arrived=chute;cup+=chute;chute=0;
    current.pulses=Number(current.arrived>0);
    if(scenario.noPulse&&attempts===2)current.pulses=0;
    if(scenario.bounce&&attempts===2)current.pulses++;
    note('cup',current.arrived);
    if(current.arrived>1)violations.add('double delivered')
   }
   if(dt===setup.checkMs){
    if(!current.arrived)halt('missing exit');
    else if(current.pulses!==1||current.arrived!==1)halt('counter disagreement');
    else if(!stop){confirmed++;note('confirmed',confirmed)}
   }
   if(dt===setup.strokeMs)current=null;
  }
  const available=t>=lastReady;
  const ready=scenario.ready??(rail>0&&available),high=scenario.high??(rail>=setup.high);
  if(!stop&&confirmed<requests){
   if(policy==='reserve'&&available&&(ready!==(ledger>0)||high!==(ledger>=setup.high)))halt('level disagreement');
   if(!stop&&!current&&t>=by()){
    if(t-by()>=setup.deadlineMs)halt('starved');
    else if(ready){
     invariant(!commands.has(confirmed),'duplicate command');commands.add(confirmed);
     maxWait=Math.max(maxWait,t-by());current={t,arrived:0,pulses:0,picked:0};attempts++;note('start',attempts)
    }
   }
   if(policy==='level')enabled=!high;
   if(policy==='reserve')enabled=!high&&ledger+flights.length<setup.high;
   if(!stop&&enabled&&t%setup.launchPitchMs===0){
    // One launch per pitch. The simulated pickup may miss or carry a pair.
    const count=Math.min(bulk,pattern[pickups%pattern.length]);
    pickups++;if(!count)empties++;bulk-=count;
    flights.push({count,due:t+flightMs});note('launch',count)
   }
  }
  invariant(bulk+rail+chute+booked()+cup+lost===stock,'mass balance');
  invariant(rail>=0&&rail<=setup.railCapacity,'rail capacity');
  invariant(!lost,'uncontained overflow');
  invariant(confirmed<=attempts&&attempts<=requests,'duplicate command');
  invariant(!stop||attempts===stop.issued,'stroke after fault');
  invariant(cup>=confirmed,'false confirmation');
  if((stop||confirmed===requests)&&!flights.length&&!current)break
 }
 if(t>end)halt('simulation timeout');
 const pass=!stop&&!violations.size&&confirmed===requests&&cup===requests;
 const expectedFault=scenario.expected?stop?.why===scenario.expected&&attempts<=confirmed+1:null;
 return {policy,case:scenario.id,pass,expectedFault,confirmed,attempts,cup,peak,returned,lost,pickups,empties,late,spareUsed,maxWaitMs:maxWait,stop,remaining:{bulk,rail,chute},violations:[...violations],trace:[...traces,...events]};
}
export function run(){
 const runs=Object.keys(policies).flatMap(key=>cases.map(c=>simulate(key,c)));
 for(let row of runs){
  for(let check of ['mass balance','rail capacity','duplicate command','stroke after fault','false confirmation'])assert(!row.violations.includes(check),row.case+' '+check);
  if(row.policy==='reserve'){
   if(row.expectedFault!==null)assert(row.expectedFault,row.case+' expected stop');
   else if(row.case==='slow pickup')assert(!row.pass&&row.stop?.why==='starved','deadline must reject underfed policy');
   else assert(row.pass,row.case+' failed');
  }
 }
 assert(runs.some(r=>r.violations.includes('uncontained overflow')));
 assert(runs.some(r=>r.violations.includes('double delivered')&&r.expectedFault));
 assert(runs.some(r=>r.late>0&&r.returned>0));
 assert(runs.find(r=>r.policy==='reserve'&&r.case==='consecutive doubles').returned>0);
 const summary=Object.keys(policies).map(policy=>{
  const group=runs.filter(r=>r.policy===policy),tests=group.filter(r=>r.expectedFault===null),faults=group.filter(r=>r.expectedFault!==null);
  return {policy,service:tests.filter(r=>r.pass).length,serviceCases:tests.length,diagnosed:faults.filter(r=>r.expectedFault).length,faultCases:faults.length,returns:tests.reduce((s,t)=>s+t.returned,0),uncontained:tests.reduce((s,t)=>s+t.lost,0)}
 });
 return {sources:['US5360314A elevator with high and low sensors','GB2285752A passive surplus route and oscillating cam','US6536623B1 deliberate paired load as an adversarial test','JTooker Bakers Dozen GBC dry pickup and recirculation'],model:'Discrete events. Assumed successful rail transport and gate isolation except injected faults. No torque, geometric fit, optical resolution or real sensor timing inferred.',setup,policies,cases,summary,assumptions:['Initially empty rail. First demand at time zero. Fixed 2 s service spacing. One outstanding stroke, no automatic repetition.','Three rail places with a passive surplus path. Rejected arrivals return immediately, or count as uncontained in a blocked-return case. High means two or more, low means at most one.','Reservation requires indexed flight tracking and independent rail entry and departure counts. A calibrated cup verifier is assumed independent of the passage counter. Fault diagnosis cannot undo a delivered double.','The empty elevator is a sequence of dry flights despite remaining stock. Single faults start at boot for beams or stroke 2 for exit checks. A controller stops new strokes on fault and allows existing flights to finish.'],traceColumns:['ms','event','value','rail','flights','bulk','cup'],traceNote:'First 15 and final 9 events of each case. Flight counts are commands, including empty flights.',runs};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=run();writeFileSync(new URL('./buffer.json',import.meta.url),JSON.stringify(report));console.table(report.summary)
}
