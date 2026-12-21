import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
for(const i of process.argv.length>2?process.argv.slice(2):[4,5,6]){
 const r=JSON.parse(readFileSync('flat'+i+'.json'))
 const {n,d,hz,seed}=r.settings
 assert.equal(r.settings.pitch,16);assert.equal(r.settings.rise,22.4)
 assert.equal(r.settings.stroke,32);assert.equal(r.settings.recess,0)
 assert.equal(r.fault,null)
 for(const a of [r.events,r.starts,r.receipts,r.loads])assert.equal(a.length,n)
 assert.equal(r.stranded+r.onSteps+r.inChute,0)
 assert.deepEqual(r.events.map(x=>x.id).sort((a,b)=>a-b),Array.from({length:n},(_,j)=>j))
 assert.equal(Object.keys(r.audit).length,20)
 assert(r.maxDepth<1)
 assert(Math.abs(r.maxDepth-Math.max(...Object.values(r.audit).map(a=>a.depth)))<1e-4)
 let lag=0
 for(let j=0;j<n;j++){
  const a=r.starts[j],e=r.events[j],b=r.receipts[j]
  assert.equal(r.loads[j],1)
  if(n===300&&hz===240&&r.settings.rest===0&&j)assert(a-r.starts[j-1]<=2.0002)
  assert.equal(e.id,b.id)
  assert(e.t-a>=.2898 && e.t-a<=1.1002 && e.t<b.t && b.t<=a+2)
  assert(b.speed<=30 && b.y<4)
  if(j)assert(a-r.starts[j-1]>=1.9998)
  lag=Math.max(lag,b.t-a)
 }
 if(r.settings.whole){
  assert(r.restarts.every((a,j)=>!j||a-r.restarts[j-1]>=.9998))
  assert.equal(r.restarts.length,r.clock)
  assert(r.restarts.at(-1)<=r.receipts.at(-1).t)
  if(r.poses){
   const raw=gunzipSync(readFileSync('flat'+i+'.bin'))
   assert.equal(raw.length,6*r.poses.length*n)
   const frames=new Int16Array(raw.buffer,raw.byteOffset,raw.length/2)
   for(let j=3*n;j<frames.length;j++)frames[j]+=frames[j-3*n]
   assert(frames.slice(-3*n).every(v=>v===0))
   const deadlines=[]
   for(const p of r.receipts)deadlines[p.id]=p.t+.6
   for(let j=0;j<r.poses.length;j++){
    const t=(j+1)/20
    for(let id=0;id<n;id++){
     const off=3*(j*n+id)
     const visible=frames[off]!==0||frames[off+1]!==0||frames[off+2]!==0
     if(Math.abs(t-deadlines[id])>.0002)assert.equal(visible,t<deadlines[id])
    }
   }
   for(let j=1;j<r.poses.length;j++){
    const x=r.poses[j][0],dx=x-r.poses[j-1][0]
    if(dx===0)assert.equal(x,Math.round(x))
   }
  }
 }
 console.log({i,n,d,hz,seed,start:r.starts[0],end:r.receipts.at(-1).t,lag:+lag.toFixed(4),peak:r.peakN,depth:r.maxDepth,stock:r.stockPeak,turns:r.clock})
}
