import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const report=[]
for(const i of [4,5,6,7,8,9,10,12,13,14,15,16,18,19,22]){
 const r=JSON.parse(readFileSync('flat'+i+'.json'))
 const {n,d,hz,seed}=r.settings
 assert.equal(r.fault,null)
 for(const a of [r.events,r.starts,r.receipts,r.loads])assert.equal(a.length,n)
 assert.equal(r.stranded+r.onSteps+r.inChute,0)
 assert.deepEqual(r.events.map(x=>x.id).sort((a,b)=>a-b),Array.from({length:n},(_,j)=>j))
 assert(r.maxDepth<1)
 let lag=0
 for(let j=0;j<n;j++){
  const a=r.starts[j],e=r.events[j],b=r.receipts[j]
  assert.equal(r.loads[j],1)
  assert.equal(e.id,b.id)
  assert(e.t-a>=.2898 && e.t-a<=1.1002 && e.t<b.t && b.t<=a+2)
  assert(b.speed<=30 && b.y<4)
  if(j)assert(a-r.starts[j-1]>=1.9998)
  lag=Math.max(lag,b.t-a)
 }
 report.push([i,n,d,hz,seed,r.starts[0],r.receipts.at(-1).t,+lag.toFixed(4),r.peakN,r.stockPeak])
}
console.table(report)
const fail=JSON.parse(readFileSync('flat11.json'))
assert(fail.starts.length===1 && fail.out===2 && fail.fault)
for(let i of [5,6]){
 const {r}=JSON.parse(readFileSync('../brick/duty'+i+'.json'))
 assert.equal(r.unsafe,null);assert.equal(r.log.length,300)
 assert.equal(r.events.length,300);assert.equal(new Set(r.catches.map(o=>o[0])).size,300)
 assert(r.log.every((o,i)=>o.ball===r.catches[i][0] && o.captured<=r.log[i+1]?.time || i===299&&o.ball===r.catches[i][0]))
}
