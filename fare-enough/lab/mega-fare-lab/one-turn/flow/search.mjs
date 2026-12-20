import fs from 'node:fs';
import {random,cost,parse} from './grains.mjs';
import {pool} from './pool.mjs';
const read=f=>JSON.parse(fs.readFileSync(f)),write=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,1));
const team=pool(),rnd=random(6142),pick=a=>a[Math.floor(rnd()*a.length)];
const train=Array.from({length:10},(_,i)=>({seed:442+i*143,d:[18,18.5,19,18.5,16][i%5],mu:i<5?.2:.36,n:i%2?32:24,hz:240}));
const hold=Array.from({length:30},(_,i)=>({seed:92081+i*53,d:[18.5,19,18,16,18.5][i%5],mu:[.18,.28,.4][i%3],n:[12,24,36][Math.floor(i/5)%3],hz:360}));
let pop=[],seen=new Set();
function score(rows){
 const out=rows.map(r=>r.out);return {floor:Math.min(...out),three:out.filter(v=>v>=3).length,starved:out.filter(v=>v===0).length,balls:out.reduce((s,x)=>s+x,0),cleared:rows.filter(r=>r.clear).length}
}
const by=(a,b)=>b.stats.floor-a.stats.floor||a.stats.starved-b.stats.starved||b.stats.three-a.stats.three||b.stats.balls-a.stats.balls||cost(a.gene)-cost(b.gene)||a.id-b.id;
async function generation(gen,kids){
 let batch=kids.map((item,k)=>{
  let gene=parse(item.P);if(pop.some(p=>p.gene===gene))throw Error(gene);seen.add(gene);
  return {...item,id:pop.length+k,gen,gene}
 });
 if(new Set(batch.map(x=>x.gene)).size!==batch.length)throw Error('duplicate');
 const data=await team.batch(batch.flatMap(b=>train.map(t=>[b.gene,t])));
 for(const b of batch){b.rows=data.splice(0,train.length);b.stats=score(b.rows);pop.push(b)}
 const winner=[...pop].sort(by)[0];console.log(gen,pop.length,winner.gene,winner.stats);write('history.json',{train,pop,winner:winner.id})
}
const m={local:'local Step one ring up or down by one plate.',exchange:'exchange Transfer one plate between two rings.',cross:'cross Replace a consecutive band with donor heights.',explore:'explore Sample two fresh riser heights to escape a local plateau.'};
await generation(0,[{P:'Retain the original seven LEGO slope rings. rise=0000000',M:m.explore},...read('prompts.json'),...['1020304','1203210','0006000','2222222','0010010','3030303'].map(g=>({P:'Test a stepped convergence from an empty throat. rise='+g,M:pick(Object.values(m))}))]);
if(process.argv.includes('seed')){team.close();process.exit()}
await generation(1,read('children.json'));
for(let gen=2;gen<=10;gen++){
 let kids=[],attempts=0;
 const elite=[...pop].sort(by).slice(0,18);
 function duel(){
  let a=pick(elite),b=pick(elite.filter(x=>x!==a));
  return [a,b].sort(by)
 }
 while(kids.length<12){
  if(++attempts>20000)throw Error('no novelty');
  let [a,loser]=duel(),[b,other]=duel();if(a===b)continue;
  let op=a.M.split(' ')[0],v=[...a.gene].map(Number),i=Math.floor(7*rnd()),j=Math.floor(7*rnd());
  if(op==='local')v[i]+=pick([-1,1]);
  else if(op==='exchange'){v[i]--;v[j]++}
  else if(op==='cross'){for(let t=Math.min(i,j);t<=Math.max(i,j);t++)v[t]=Number(b.gene[t])}
  else if(op==='explore'){v[i]=Math.floor(rnd()*7);v[j]=Math.floor(rnd()*7)}
  else throw Error(op);
  let g=v.join('');if(v.some(t=>t<0||t>6)||cost(g)>15||seen.has(g)||op==='cross'&&g===b.gene)continue;
  seen.add(g);
  const meta=rnd()<.38?pick(Object.keys(m).filter(x=>x!==op)):op;
  const fault=a.stats.starved?'Reduce dry starts':a.stats.three<train.length?'Preserve first entry and improve the third':'Increase sustained discharge';
  kids.push({parent:a.id,donor:op==='cross'?b.id:null,duels:[[a.id,loser.id],[b.id,other.id]],op,
   P:fault+'. Compare identical unprimed packs. rise='+g,M:m[meta]+' '+fault+'.'})
 }
 await generation(gen,kids)
}
// Lock training champion before opening the higher-resolution holdout.
let best=[...pop].sort(by)[0];const valid=[];
for(let p of [pop[0],best]){
 const rows=await team.batch(hold.map(t=>[p.gene,t]));valid.push({gene:p.gene,id:p.id,rows,stats:score(rows)})
}
write('held.json',{hold,valid});console.log(valid.map(x=>[x.gene,x.stats]));team.close()
