import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parse,screen} from './grains.mjs';
import {loads,crank} from './motion.mjs';
import {assess} from './fitness.mjs';
const get=k=>JSON.parse(fs.readFileSync(k+'.json'));
const {pop,winner,train}=get('history'),{valid}=get('held'),plan=get('plan'),mount=get('mount'),rows=get('cycles');
assert.equal(new Set(pop.map(p=>p.gene)).size,pop.length);
for(const p of pop){
 assert.equal(p.gene,parse(p.P));assert.equal(p.rows.length,train.length);
 assert.equal(p.stats.balls,p.rows.reduce((s,r)=>s+r.out,0));
 if(p.gen)assert(p.parent<p.id);
 if(p.donor!=null)assert(p.donor<p.id);
 if(p.duels)assert.equal(pop[p.parent].M.split(' ')[0],p.op)
}
assert.equal(pop[winner].gene,valid[1].gene);
for(const g of valid){
 const cases=rows.filter(r=>r.gene===g.gene);
 const verdict=assess(cases,plan,mount,g);
 assert(verdict.full);assert(!verdict.eligible);
 assert.deepEqual(screen(g.gene,train[0]),pop[g.id].rows[0]);
 console.log(g.gene,g.stats,verdict.checksPassed+'/'+cases.length,'mount',mount.gate)
}
const ideal={grams:0,slot:0,rail:0,eta:1};
assert.equal(loads(1,0,Math.PI/2,0,ideal).torque,24);assert.equal(loads(1,0,0,0,ideal).torque,0);
assert.equal(loads(1,0,0,0,ideal).bend,32);assert.equal(crank(1).x,0);assert.equal(crank(2.125).x,48);
const good=plan.cases.map(test=>({test,steps:Array.from({length:3},()=>({out:1,staged:1})),leaks:0,escape:0,overlap:.1,limit:null,peaks:{torque:{v:20}}}));
const fakeMount={gate:'PASS',checks:{pad_contact:true,positive_motor_retention:'PRESENT',external_crank_bearing:'PRESENT'}};
const check=(r=good,m=fakeMount)=>assess(r,plan,m,{rows:[{out:3}]}).eligible;
assert(check());assert(!check(good,mount));assert(!check(good.slice(1)));
for(const fault of [r=>r.steps[0].out=2,r=>r.steps[0].out=0,r=>r.steps[0].staged=0,r=>r.leaks=1,r=>r.escape=1,r=>r.overlap=1.1,r=>r.peaks.torque.v=25.1]){
 const copy=structuredClone(good);fault(copy[1]);assert(!check(copy))
}
for(let k of ['U','V','W','stock','evolved','lightS','lightE']){
 const meta=get(k),data=new Int16Array(new Uint8Array(fs.readFileSync(k+'.motion')).buffer);
 let at=meta.total*3;for(let i=0;i<meta.steps;i++){const count=data[at++];assert(count>=0&&count<=meta.total);at+=count*4}
 assert.equal(at,data.length);assert.equal(new Set(meta.events.map(e=>e.ball)).size,meta.events.length);
}
console.log('Tests passed. Hardware eligibility remains blocked.')
