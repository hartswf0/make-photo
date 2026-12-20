import {machine,cases,duration} from './physics.mjs';
import fs from 'node:fs';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
function test(row,c,n){
 const m=machine(row.spec,c);
 const traces=[];
 for(let i=0;i<n;i++){
  while(m.time<duration)m.step();
  const q=m.result();traces.push(q);
  if(q.status!=='single')break;
  m.continueCycle();
 }
 m.free();return {ok:traces.filter(t=>t.status==='single').length,traces}
}
if(!isMainThread)parentPort.on('message',({a,c,n})=>parentPort.postMessage(test(a,c,n)));
else{
 let arr=JSON.parse(fs.readFileSync('campaign.json')).filter(r=>r.traces.every(t=>t.status==='single')).map(({id,spec})=>({id,spec}));
 let team=Array.from({length:6},()=>new Worker(new URL(import.meta.url)));
 async function evaluate(rows,key,c,n){
  let i=0;
  await Promise.all(team.map(async w=>{while(i<rows.length){
   let a=rows[i++];a[key]=await new Promise(resolve=>{w.once('message',resolve);w.postMessage({a,c,n})});
   fs.writeFileSync('series.json',JSON.stringify(arr));console.log(key,a.id,a[key].ok)
  }}))
 }
 await evaluate(arr,'small',cases[3],10);
 await evaluate(arr,'medium',{d:16,n:16,mu:.28,seed:55,title:'Medium'},10);
 const best=arr.sort((a,b)=>(b.small.ok+b.medium.ok)-(a.small.ok+a.medium.ok));
 const chosen=[...new Set([...best.slice(0,3),...['shuttle','gates','wheel'].map(k=>best.find(x=>x.spec.kind===k))])];
 console.log(chosen.map(q=>[q.id,q.spec]));
 await evaluate(chosen,'bulk',cases[8],10);
 team.forEach(w=>w.terminate());
}
