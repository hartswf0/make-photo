import {readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const code=process.argv[2]||'A'
const trials={FullA:[2,480,12],A:[2,480,12],B:[2,360,24],N:[5,480,12],S:[5,480,16,3,1500],Z2:[5,480,12,2,1200,.04]}
assert.ok(code in trials)
const [T,hz,it,sub=2,freq=1200,pred=.08,seed=1234,tilt=-6,prepack=false]=trials[code]
const duration=+(process.argv[3]||(code==='FullA'?750:20))
assert.ok(duration>0&&duration%T===0)
const params={n:300,depth:128,bin:176,pitch:16,rise:22.4,stroke:32,slope:0,tilt,prepack,pred,recess:0,lane:12,cycles:duration/T,T,shelf:0,seed,hz,slowGate:true,it,sub,freq,film:false}
const model=readFileSync('./rack-model.mjs','utf8')
const digest=createHash('sha256').update(model).digest('hex')
const data={sourceSHA256:digest,code,params,front:{},hold:{}}
function capture(i,t,request,phase,displacement,n,sum,normal,friction,tangent,largest){
 const gate=data[i?'hold':'front']
 const direction=Math.abs(displacement)<1e-8?'dwell':displacement>0?'up':'down'
 const record={t,request,phase,direction,velocity:displacement*hz,n,sum,normal,low:normal-friction,high:normal+friction,abs:Math.abs(normal),bound:Math.abs(normal)+friction,tangentBound:Math.abs(normal)+tangent,largest}
 for (const name of [direction,'all']){
  const bag=gate[name]??={samples:0,loaded:0}
  bag.samples++
  if(n)bag.loaded++
  for(const key of ['sum','bound','abs','largest','high','low','tangentBound','n']){
   if(!bag[key]||(key==='low'?record[key]<bag[key][key]:record[key]>bag[key][key]))bag[key]=record
  }
 }
}
function snapshot(state){
 Object.assign(data,state)
 if(code==='A'&&state.seconds===20)writeFileSync('startup-A.json',JSON.stringify(data,null,2)+'\n')
 writeFileSync('rack-'+code+'.json',JSON.stringify(data,null,2)+'\n')
 console.log(code,state.seconds,state.receipts,state.fault,data.front.all.bound.bound,data.hold.all.bound.bound,state.peakFingerNormalN)
}
const fragment=`
  for(let [i,{c}] of fingers.entries()){
   let n=0,sum=0,normal=0,friction=0,tangent=0,largest=0
   world.contactPairsWith(c,other=>world.contactPair(c,other,(m,flipped)=>{
    inspect("fingers",m,t)
    let force=0
    const q=m.normal(),dot=(flipped?1:-1)*(q.y*co+q.z*si)
    const lateral=Math.sqrt(Math.max(0,1-dot*dot))
    for(let j=0;j<m.numContacts();j++){
      maxDepth=Math.max(maxDepth,-m.contactDist(j))
      const F=m.contactImpulse(j)*hz/1000
      force+=F
      if(F>0){
       const pc=c.translation(),po=other.translation()
       assert.ok((flipped?1:-1)*(q.x*(pc.x-po.x)+q.y*(pc.y-po.y)+q.z*(pc.z-po.z))>0,'flipped normal')
       n++;sum+=F;normal+=dot*F;friction+=mu*lateral*F
       tangent+=lateral*Math.hypot(m.contactTangentImpulseX(j),m.contactTangentImpulseY(j))*hz/1000
      }
    }
    largest=Math.max(largest,force)
    peakLift=Math.max(peakLift,force)
   }))
   const phase=active<0?-1:t-active
   if(t>0)capture(i,t,starts.length,phase,toLocal(gatePos(phase,i)).y-toLocal(gatePos(phase-1/hz,i)).y,n,sum,normal,friction,tangent,largest)
  }
  if(t>0&&k%hz===Math.round(warm*hz)&&Math.round(t)%20===0)snapshot({seconds:t,receipts:receipts.length,exits:events.length,peakFingerNormalN:peakLift,maxDepth,fault})
`
const a=model.indexOf('  for(let {c} of fingers)'),b=model.indexOf('  if(maxDepth>1)',a)
assert.ok(a>0&&b>a)
const source=(model.slice(0,a)+fragment+model.slice(b)).replace('export function simulate({','export function simulate(capture,snapshot,{')
const name=new URL('./.rack-'+crypto.randomUUID()+'.mjs',import.meta.url)
writeFileSync(name,source,{flag:'wx'})
let run
try{run=(await import(name.href)).simulate}finally{unlinkSync(name)}
const r=run(capture,snapshot,params)
if(code==='FullA'){
 const ref=JSON.parse(readFileSync('inputs/flatA.json','utf8'))
 for(const key of ['starts','events','receipts','loads','audit','peakFingerNormalN','maxDepth','loadCase','fault'])assert.deepStrictEqual(r[key],ref[key],key)
 assert.equal(r.receipts.length,300)
 assert.equal(new Set(r.receipts.map(x=>x.id)).size,300)
 data.matchesReference=true
 data.referenceSHA256=createHash('sha256').update(readFileSync('inputs/flatA.json')).digest('hex')
}
snapshot({seconds:data.front.all.samples/hz,receipts:r.receipts.length,exits:r.out,peakFingerNormalN:r.peakFingerNormalN,maxDepth:r.maxDepth,peak:r.loadCase,fault:r.fault,complete:true})
