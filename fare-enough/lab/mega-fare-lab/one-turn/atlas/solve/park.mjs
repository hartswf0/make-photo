// The solver suppresses fresh starts after the final receipt and advances
// the last in-flight turn to home. No replay frame needs to be synthesized.
import assert from 'node:assert/strict'
export function park(r,buffer){
 const {whole,hz,n,T}=r.settings
 if(!whole||r.receipts.length!==n||r.loads.length!==n||r.fault||r.park)return buffer
 const last=r.receipts.at(-1).t
 const turns=r.restarts.length
 assert.ok(r.restarts.at(-1)<=last)
 const home=+(r.restarts.at(-1)+T-1/hz).toFixed(4)
 const closed=+(r.starts.at(-1)+2).toFixed(4)
 assert.equal(r.clock,turns)
 if(r.poses){
   assert.equal(r.poses.at(-1)[0],turns)
   assert.equal(r.poses.at(-1)[1],-1)
   assert.ok(r.poses.length/20-.6>=Math.max(home,closed)-.00011)
 }
 r.park={home,last,closed,turns}
 return buffer
}
