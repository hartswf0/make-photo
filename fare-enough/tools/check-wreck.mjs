import assert from 'node:assert/strict'
import {encounter} from '../encounter.js'
import {pull,rub,strain,intact,bill,wear,strike,settle,copy,paste} from '../damage.js'
import {makeTraffic} from '../fleet.js'
const run=(f,d,keys)=>{for(let i=0;i<Math.round(d*90);i++)f.tick(1/90,keys)}
// wall straight ahead of the origin, offset to the left half of the cab
for(const off of [0,-.9,.9]){
 const ev=[],f=encounter('city',17,{walls:[{x:.38+off,z:38-30,hx:.9,hz:.6,kind:'wall'}]},(t,e)=>ev.push([t,e]));f.begin()
 run(f,6,{forward:true});const k=f.s.wear
 console.log('offset',off,'cr',k.cr.map(x=>x.toFixed(2)).join(' '),'dents',k.dents.map(d=>d.map(x=>+x.toFixed(2))).join(' | '),'panels',k.panels.map(p=>p.state).join(''),'pull',pull(k).toFixed(3),'strain',strain(k).toFixed(2),'bill',bill(k),'events',ev.filter(e=>e[0]==='dent').map(e=>(e[1].j/1000).toFixed(1)).join(','),'v',f.s.cab.v.toFixed(1))
 if(off<0){ // free road after: hands off, does it pull left?
  const g=encounter('city',17,{walls:[]});g.begin();paste(g.s.wear,copy(k));g.s.cab.v=0;run(g,5,{forward:true});console.log('  hands-off drift x',(g.s.cab.x-.38).toFixed(2),'h',g.s.cab.h.toFixed(3),'top',g.s.cab.v.toFixed(1))
  assert(g.s.cab.x<.38-.3)
 }
}
// monotone, yield gate
{const k=wear('checker');strike(k,-1,-2.5,3000);assert.equal(k.dents.length,0);assert.equal(strain(k),0);let last=0;for(let i=0;i<40;i++){strike(k,Math.sin(i)*1,Math.cos(i)*2.5,5000+i*700);const s=strain(k);assert(s>=last);last=s}
 assert(k.dents.length<=8);console.log('monotone ok, strain',last.toFixed(2),'intact',intact(k))}
// traffic takes its share
{const traffic=makeTraffic(),o=traffic[0];Object.assign(o,{north:true,x:.38,z:20,at:20,lane:.38,speed:0,target:0,hx:.972,hz:2.09,yaw:0})
 const f=encounter('city',17,{walls:[o],transit(){}});f.s.traffic=[o];f.begin();run(f,5,{forward:true});console.log('traffic hit: cab strain',strain(f.s.wear).toFixed(2),'other',o.wear?strain(o.wear).toFixed(2):'none','hits',f.s.hits.length,'instr',f.instruction())}
// crash demos stage against the nearest moving car and name the arrow to tap
{const traffic=makeTraffic(),o=traffic[0];Object.assign(o,{north:true,street:1,sign:1,x:64-2.85,z:100,at:100,speed:6,vz:6,model:'sedan'})
 const f=encounter('city',17,{walls:[],transit(){}});f.s.traffic=[o];f.begin()
 assert.match(f.stage('head-on'),/^Head-on/);assert.equal(f.s.cab.z,155);assert.equal(f.s.cab.h,0)
 assert.equal(f.stage('offset')&&f.s.cab.x,o.x+.9)
 const t=f.stage('paint');assert.match(t,/tap › into/);assert.equal(f.s.cab.x,o.x+2.3);assert.equal(f.s.cab.v,6)
 assert.equal(f.stage('nope'),null);console.log('demos:',t)}
console.log('ok')
