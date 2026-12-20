import {pool} from './pool.mjs';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=k=>JSON.parse(fs.readFileSync(k+'.json'));
const {pop,winner}=read('history'),gene=pop[winner].gene,{cases}=read('plan');
execFileSync('python3',['funnel.py',gene,'E'],{stdio:'inherit'});
const team=pool(6);
const jobs=cases.flatMap((c,i)=>['0000000',gene].map((g,j)=>[g,c,i===0?(j?'evolved':'stock'):i===3?(j?'lightE':'lightS'):null]));
const results=await team.batch(jobs,'meter');
fs.writeFileSync('cycles.json',JSON.stringify(results,null,1));team.close();
for(const r of results)console.log(r.gene,r.test.n,r.steps.map(t=>t.result),r.limit,r.peaks.torque,r.good)
