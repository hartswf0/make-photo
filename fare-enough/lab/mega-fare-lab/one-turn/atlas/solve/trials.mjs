// Run one named test with 'node trials.mjs A'. Audit all existing traces with no arguments.
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// solver Hz, iterations, crank period, shelf, seed, floor tilt, prepack, contact frequency
const matrix={
 A:[480,12], B:[360,24],
 C:[360,24,2,60], D:[480,12,2,72], E:[360,24,2.5],
 F:[480,12,2,0,779], G:[480,12,2,-80,1234,-6,true],
 H:[360,16,2,0,1234,-8,true], I:[360,12,2,0,1234,-6,true],
 J:[480,12,2,0,779,-6,true], K:[480,20,2,-80,1234,-6,true,1500],
 L:[480,12,2,0,1234,-8,true], M:[480,16,2,0,779,-6,true],
 N:[480,12,5],O:[360,24,5],P:[480,16,5],Q:[600,12,5],
 R:[480,24,5],S:[480,16,5,0,1234,-6,false,1500,3],T:[480,12,5,0,1234,-6,true],
 U:[360,16,5],V:[480,12,5,0,1234,-6,false,1200,3],
 W:[480,12,5,0,1234,-6,false,1200,2,.005],X:[360,12,5,0,1234,-6,false,1200,2,.005],
 Y:[240,12,5,0,1234,-6,false,1200,2,.01],
 Z1:[480,12,5,0,1234,-6,false,1200,2,.02],Z2:[480,12,5,0,1234,-6,false,1200,2,.04],
 Z3:[480,12,5,0,1234,-8,true],Z4:[480,12,5,0,1234,-6,true,1200,2,.02],
 Y1:[360,24,4,0,1234,-6,true],Y2:[360,24,4],Y3:[480,12,4],
 Y4:[480,12,5,0,1234,-6,false,3600],Y5:[360,16,5,0,1234,-6,false,3600]
}
const selected=process.argv[2]
if(selected){
 assert.ok(selected in matrix)
 const [hz,it,T=2,shelf=0,seed=1234,tilt=-6,prepack=false,freq=1200,sub=2,pred=.08]=matrix[selected]
 const proc=spawnSync(process.execPath,['run.mjs',176,hz,it,selected,sub,freq,300,T,shelf,seed,tilt,prepack?'pack':'drop',pred],{stdio:'inherit'})
 process.exit(proc.status??1)
}
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
function drive(r){
 const {T}=r.settings, alt=T===2.5, slow=T>=4
 const stage=slow?'8-24 & 8-24':alt?'8-16 & 8-24':'8-40',rpm=60*(slow?9:alt?6:5)/T
 const budget=40.8*.80*(slow?9*.63:alt?6*.65:5*.7)
 const peak=r.loadCase.peak
 const w=2*Math.PI/T
 const cases=[
  ['stock',.2632,.1831,1],
  ['transfer35g',.2282,.2181,.5],
  ['add60g',.2632,.2431,.5],
  ['trim',.26329,.26229,.5]
 ].map(([name,evenKg,oddKg,dragN])=>{
  const gravity=16*Math.abs(evenKg-oddKg)*9.81*Math.cos(Math.PI/15)
  const inertia=(evenKg+oddKg)*.256*(.5*w*w+w/.25)
  const drag=16*dragN
  const total=gravity+inertia+drag+peak
  const margin=budget-total
  return {name,evenKg,oddKg,gravity,inertia,drag,contact:peak,total,margin,remainingDragN:margin/16,
    stressMargin:budget-(gravity+inertia+drag+2*16*r.peakN),toothN:total/((alt||slow)?12:20)}
 })
 return {stage,rpm,rpmMargin:201*.8-rpm,budget,cases}
}
function checkReplay(code,r){
 const {n,T}=r.settings
 const raw=gunzipSync(fs.readFileSync('flat'+code+'.bin'))
 const trace=JSON.parse(gunzipSync(fs.readFileSync('loads'+code+'.json.gz')))
 assert.equal(raw.byteLength,r.poses.length*n*6)
 assert.equal(trace.length,Math.max(0,r.poses.length-12))
 const pos=new Int16Array(3*n)
 const angle=-r.settings.tilt*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle)
 const sampledSide={mm:0,coordinateRoundingMm:.05005}
 const sampledDeck={mm:0,coordinateRoundingMm:.05005*(Math.abs(co)+Math.abs(si))}
 let gone=0, hopperTop=-1e6,stairTop=-1e6
 for(let k=0;k<r.poses.length;k++){
  const a=r.poses[k][0],last=k?r.poses[k-1][0]:0
  assert.ok(a>=last && a-last<=.05/T+.00011)
  const t=(k+1)/20-.6
  if(k>=12){
   const [at,turn,e,o,M]=trace[k-12]
   assert.ok(Math.abs(at-t)<.0001 && turn===a)
   assert.ok(M<r.loadCase.peak+.0001)
   assert.ok(Math.max(e,o)<=r.peakN+.0001)
  }
  for(let j=0;j<pos.length;j++)pos[j]+=raw.readInt16LE(2*(k*pos.length+j))
  while(gone<r.receipts.length && r.receipts[gone].t<=t+.00005)gone++
  let visible=0
  for(let j=0;j<pos.length;j+=3)if(pos[j]||pos[j+1]||pos[j+2]){
   visible++
   const top=pos[j+1]/10+r.settings.d/2
   if(pos[j]>=-10*r.settings.bin && pos[j]<=880 && pos[j+1]>=-1000 && pos[j+1]<=3240){
    const depth=Math.abs(pos[j+2]/10)+r.settings.d/2-r.settings.depth/2-.4
    if(depth>sampledSide.mm)Object.assign(sampledSide,{mm:depth,seconds:t,id:j/3,z:pos[j+2]/10})
   }
   if(pos[j]<0){
    hopperTop=Math.max(top,hopperTop)
    const x=pos[j]/10+1.1,y=pos[j+1]/10+.116
    const u=x*co+y*si,z=-x*si+y*co
    if(u>=-r.settings.bin && u<=0 && Math.abs(pos[j+2]/10)<=r.settings.depth/2 && z>=0){
     const depth=r.settings.d/2-z
     if(depth>sampledDeck.mm)Object.assign(sampledDeck,{mm:depth,seconds:t,id:j/3})
    }
   }
   else if(pos[j]<880)stairTop=Math.max(top,stairTop)
  }
  assert.equal(visible,n-gone)
 }
 if(r.park){
  assert.equal(r.poses.at(-1)[0],r.park.turns)
  assert.equal(r.poses.at(-1)[1],-1)
  assert.equal(r.restarts.length,r.park.turns)
  assert.ok(r.poses.length/20-.6>=Math.max(r.park.closed,r.park.home)-.00011)
  assert.equal(gone,n)
 }
 const band=[]
 for(let i=0;i<trace.length;i++){
  const [t,turn,evenN,oddN,M]=trace[i]
  const n=Math.floor(t/60)
  const b=band[n]??={from:n*60,to:t,evenN:0,oddN:0,moment:0,turn}
  b.evenN=Math.max(b.evenN,evenN);b.oddN=Math.max(b.oddN,oddN)
  b.moment=Math.max(b.moment,M);b.to=t;b.turn=turn
 }
 return {band,sampledDeck,sampledSide,hopperTop:hopperTop<0?null:hopperTop,stairTop:stairTop<0?null:stairTop}
}
const results=[]
for(const code in matrix){
 if(!fs.existsSync('flat'+code+'.json'))continue
 const r=read('flat'+code+'.json')
 const {shelf,T,hz,it,seed,tilt,prepack=false,n,freq,sub,pred}=r.settings
 const {peakN,loadCase,maxDepth,peakFingerNormalN,park,stockPeak,fault}=r
 const {band:bands,sampledDeck,sampledSide,hopperTop,stairTop}=checkReplay(code,r)
 const complete=!fault && park && park.turns>0 && r.out===n && r.receipts.length===n &&
  new Set(r.receipts.map(x=>x.id)).size===n && r.loads.length===n && r.loads.every(n=>n===1) &&
  r.starts.length===n && maxDepth<=1 && !r.stranded && !r.onSteps && !r.inChute
 const worst=Object.entries(r.audit).sort((a,b)=>b[1].depth-a[1].depth)[0]
 const byTurn=Array(r.restarts.length+1).fill(0)
 for(const event of r.events)byTurn[r.restarts.filter(t=>t<=event.t).length]++
 const cycleStarts=r.restarts.filter((t,i,a)=>!i || t-a[i-1]>T+.0002)
 const duration=park?Math.max(park.closed,park.home):r.poses.length/20-.6
 results.push({code,complete:!!complete,seed,tilt,prepack,shelf,T,hz,it,freq,sub,pred,
   exits:r.out,catches:r.receipts.length,first:r.receipts[0]?.t,duration,
   fault:fault||(!complete?'timeout':null),maxDepth,deepest:worst[0],stockPeak,
   peakN,peakFingerNormalN,loadCase,park,sampledDeck,sampledSide,hopperTop,stairTop,contiguousRuns:cycleStarts.length,exitsByLatestTurn:byTurn,liftMotionPct:complete?100*park.turns*T/duration:null,
   drive:complete?drive(r):null,sampledByMinute:bands})
 console.log(code,complete?'complete':(fault||'timeout'),r.receipts.length,maxDepth,worst[0],loadCase.peak.toFixed(3))
}
const round=(_,v)=>typeof v==='number'?+v.toFixed(6):v
fs.writeFileSync('report.json',JSON.stringify({results},round,2)+'\n')
const rows=[['trial','status','solverHz','iterations','periodSeconds','shelfSetting','packing','seed','deckDegrees','catches','maxOverlapMm','deepestPair','contactPeakMNm','worstBankN','gateManifoldN','liftTurns','motionPct','trimmedOutputMNm','trimmedMarginMNm','trimmedStressMarginMNm']]
for(const row of results){
 const trim=row.drive?.cases.find(c=>c.name==='trim')
 rows.push([row.code,row.complete?'complete':(row.fault.kind||row.fault),row.hz,row.it,row.T,row.shelf,row.prepack?'deck':'drop',row.seed,row.tilt,row.catches,row.maxDepth,row.deepest,row.loadCase.peak,row.peakN,row.peakFingerNormalN,row.park?.turns,row.liftMotionPct,trim?.total,trim?.margin,trim?.stressMargin].map(x=>round(null,x)??''))
}
fs.writeFileSync('trials.csv',rows.map(r=>r.join(',')).join('\n')+'\n')
