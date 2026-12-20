import {run} from './cassette.mjs'
import fs from 'node:fs'
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
if(!isMainThread){
 parentPort.on('message',({s,c})=>parentPort.postMessage(run(s,c)))
}else{
 const read=k=>JSON.parse(fs.readFileSync(k+'.json')),save=(k,v)=>fs.writeFileSync(k+'.json',JSON.stringify(v,null,1))
 const training=[18.2,18.5,18.8].flatMap((d,i)=>[.15,.38].map((mu,j)=>({seed:1201+13*i+j,d,mu,n:3,mass:3,turns:3,hz:360})))
 const crew=Array.from({length:5},()=>new Worker(new URL(import.meta.url)))
 async function batch(tasks){
  let next=0,rows=[]
  await Promise.all(crew.map(async w=>{while(next<tasks.length){
   let i=next++;rows[i]=await new Promise((ok,no)=>{w.once('message',ok);w.once('error',no);w.postMessage(tasks[i])});w.removeAllListeners('error')
  }}));return rows
 }
 const pop=[],seen=new Set()
 const code=s=>[s.pitch,s.angle,s.gap,s.thin?1:0,s.lag].join('/')
 function compare(a,b){return b.eligible-a.eligible||b.pass-a.pass||b.good-a.good||Math.ceil(a.lift*4)-Math.ceil(b.lift*4)||a.latest-b.latest||a.depth-b.depth||a.id-b.id}
 async function stage(lines,gen){
  const tasks=[]
  for(let l of lines){
   const s=l.spec;s.width=24
   if(seen.has(code(s)))throw Error('duplicate '+code(s));seen.add(code(s))
   for(let c of training)tasks.push({s,c})
  }
  const scores=await batch(tasks)
  for(const l of lines){
   const traces=scores.splice(0,training.length)
   const row={...l,id:pop.length,gen,traces,pass:traces.filter(r=>r.pass).length,good:traces.reduce((n,r)=>n+r.good,0),lift:Math.max(...traces.map(r=>r.liftN)),depth:Math.max(...traces.map(r=>r.maxDepth))}
   row.latest=Math.max(0,...traces.flatMap(t=>t.events.map((v,i)=>+(v.t-2*i-1.2).toFixed(4))))
   row.eligible=Number(row.pass===training.length&&row.latest<=.83&&row.spec.lag>=.04&&row.spec.gap<=17.8&&row.lift<=1)
   pop.push(row);console.log(row.id,code(l.spec),row.pass,row.good,row.lift,row.depth)
  }
  save('lineage',{training,pop,leader:[...pop].sort(compare)[0].id})
 }
 await stage(['a','b','c'].map(read),0)
 await stage(['aa','bb','cc'].map(read),1)
 const instructions={tilt:'Vary inclination by two degrees and challenge cold reload.',cross:'Transfer a stop or timing setting from a different parent.',timing:'Vary the interval with both stops engaged, then test follower leakage.',gap:'Change the rear tip height by 0.2 mm to trade retention against pinch.'}
 let rnd=98217
 const pick=a=>a[(rnd=(Math.imul(1664525,rnd)+1013904223)>>>0)%a.length]
 for(let gen=2;gen<=5;gen++){
  let kids=[],attempts=0
  const pool=[...pop].sort(compare).slice(0,12)
  while(kids.length<6){
   if(++attempts>5000)throw Error('no novel designs')
   let a=pick(pool),b=pick(pool.filter(p=>p!==a))
   if(compare(a,b)>0)[a,b]=[b,a]
   let s={...a.spec}
   let op=(attempts%3===0||!a.op)?pick(Object.keys(instructions)):a.op
   const sign=pick([-1,1])
   if(op==='tilt')s.angle+=sign*2
   if(op==='timing')s.lag=+((s.lag+sign*.04).toFixed(2))
   if(op==='gap')s.gap=+((s.gap+sign*.2).toFixed(1))
   if(op==='cross'){
    const diff=['gap','angle','thin','lag'].filter(k=>s[k]!==b.spec[k])
    if(!diff.length)continue
    const k=pick(diff);s[k]=b.spec[k]
   }
   if(s.angle<6||s.angle>14||s.gap>17.8||s.gap<16||s.lag<0||s.lag>.12||seen.has(code(s))||kids.some(k=>code(k.spec)===code(s)))continue
   const next=pick(Object.keys(instructions))
   kids.push({spec:s,parent:a.id,duel:[a.id,b.id],donor:op==='cross'?b.id:null,mutation:op,op:next,P:'Hold the follower before release. Test one exit and reload on each request. '+code(s),M:instructions[next],why:'Paired tournament. '+instructions[op]})
  }
  await stage(kids,gen)
 }
 const win=[...pop].sort(compare)[0]
 const unseen=Array.from({length:24},(_,i)=>({n:3,turns:3,d:[18.2,18.35,18.5,18.8][i%4],mass:[2.8,3,4][i%3],mu:[.18,.29,.42][Math.floor(i/4)%3],seed:72101+i*197,hz:i<12?360:720}))
 const test=await batch(unseen.map(c=>({s:win.spec,c})))
 const extra=[{d:16,width:24,pitch:16,gap:15.2,mass:2.3},{d:25,width:32,pitch:32,gap:23.8,mass:7.8}]
 const transfers=[]
 for(let part of extra){
  const {width,pitch,gap,d,mass}=part
  for(let adapted of [false,true]){
   const s=adapted?{...win.spec,width,pitch,gap}:win.spec
   const cases=unseen.slice(0,12).map((c,i)=>({...c,d:d+[-.2,0,.2][i%3],mass}))
   const results=await batch(cases.map(c=>({s,c})))
   transfers.push({adapted,part,s,cases,results})
  }
 }
 save('unseen',{win:win.id,s:win.spec,unseen,test,transfers})
 console.log('winner',win.id,win.spec,test.filter(t=>t.pass).length,transfers.map(x=>x.results.filter(t=>t.pass).length))
 crew.forEach(w=>w.terminate())
}
