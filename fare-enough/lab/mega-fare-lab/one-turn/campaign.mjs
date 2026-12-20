import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import fs from 'node:fs';
import {seeds,evaluate,parse,cases,run} from './physics.mjs';
import {breed} from './breed.mjs';
if(!isMainThread){
 parentPort.on('message',async({q,type})=>parentPort.postMessage(type==='bulk'?run(q,cases[8]):await evaluate(q,type==='hold')));
}else{
const team=Array.from({length:5},()=>new Worker(new URL(import.meta.url)));
async function batch(rows,type='train'){
 let i=0;
 await Promise.all(team.map(async w=>{while(i<rows.length){
  const row=rows[i++],q=parse(row.P);
  const data=await new Promise((ok,no)=>{w.once('message',ok);w.once('error',no);w.postMessage({q,type})});
  w.removeAllListeners('error');
  if(type==='train')Object.assign(row,{spec:q},data);else row[type]=data;
 }}))
}
let seed=7913;
const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const pick=arr=>arr[Math.floor(rng()*arr.length)],kinds=['shuttle','wheel','gates'];
const rank=(a,b)=>b.score-a.score;
const list=seeds.map((s,i)=>({...s,id:'S'+(i+1),gen:0,reason:'Seed'}));
for(let k of kinds){
 for(let r of JSON.parse(fs.readFileSync(k+'.json'))){
  const p=list.find(p=>p.id===r.parent);
  if(!p)throw Error(r.parent);
  list.push({...r,gen:p.gen+1,spec:parse(r.P)});
 }
}
await batch(list);
const seen=new Set(list.map(r=>JSON.stringify(r.spec)));
let gen=1+Math.max(...list.map(q=>q.gen));
const record=()=>{fs.writeFileSync('campaign.json',JSON.stringify(list));console.log(list.length, kinds.map(k=>list.filter(q=>q.spec.kind===k).sort(rank)[0]).map(q=>[q.id,q.score,q.spec]))};
record();
while(list.length<300){
 const kids=[];
 while(kids.length<30 && list.length+kids.length<300){
  const k=kinds[(list.length+kids.length)%3],pool=list.filter(q=>q.spec.kind===k).sort(rank).slice(0,14);
  const parent=[pick(pool),pick(pool)].sort(rank)[0], donor=pick(list.filter(q=>q.spec.kind!==k).sort(rank).slice(0,12));
  let child;try{child=breed(parent,donor,rng,seen)}catch{continue}
  seen.add(JSON.stringify(child.spec));kids.push({...child,id:'L'+String(list.length+kids.length+1).padStart(3,'0'),gen});
 }
 await batch(kids);list.push(...kids);gen++;record();
}
const finalists=[...new Set([...list.slice(0,3),...kinds.flatMap(k=>list.filter(q=>q.spec.kind===k).sort(rank).slice(0,3))])];
await batch(finalists,'hold');record();
const full=[...new Set([list[0],...kinds.map(k=>list.filter(q=>q.spec.kind===k).sort(rank)[0])])];
await batch(full,'bulk');record();
for(let w of team)w.terminate();
}
