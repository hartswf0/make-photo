// Freeze an in-progress checkpoint in three files and verify frame accounting.
// Usage: node snapshot.mjs Y5 clipY5
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const [id,prefix]=process.argv.slice(2)
assert.match(id,/^Y[1-5]$/)
assert.match(prefix,/^[A-Za-z][A-Za-z0-9_-]*$/)
const names=['.json','.bin','-loads.json.gz']
const files=names.map(x=>fs.readFileSync('partial'+id+x))
const r=JSON.parse(files[0])
const {T,n}=r.settings, frames=r.poses.length
const raw=gunzipSync(files[1])
const loads=JSON.parse(gunzipSync(files[2]))
assert.equal(raw.length,6*n*frames)
assert.equal(loads.length,frames-12)
assert.equal(r.partial,true)
assert.ok(r.maxDepth<=1)
assert.ok(r.loads.every(x=>x===1))
let rec=0
const pos=new Int16Array(3*n)
for(let k=0;k<frames;k++){
 const t=(k+1)/20-.6
 const a=r.poses[k][0],b=k?r.poses[k-1][0]:0
 assert.ok(a>=b && a-b<=.05/T+.00011)
 if(k>=12)assert.ok(Math.abs(loads[k-12][0]-t)<.0001 && loads[k-12][1]===a)
 while(rec<r.receipts.length && r.receipts[rec].t<=t+.00005)rec++
 let visible=0
 for(let j=0;j<3*n;j++)pos[j]+=raw.readInt16LE(2*(k*3*n+j))
 for(let j=0;j<3*n;j+=3)if(pos[j]||pos[j+1]||pos[j+2])visible++
 assert.equal(visible,n-rec)
}
assert.equal(rec,r.receipts.length)
for(const suffix of names)assert.ok(!fs.existsSync(prefix+suffix),'Choose an unused snapshot name')
names.forEach((suffix,i)=>fs.writeFileSync(prefix+suffix,files[i],{flag:'wx'}))
console.log(prefix,frames/20,'seconds',r.events.length,'exits',rec,'receipts',r.maxDepth,'mm',r.loadCase.peak,'mN mm',files.map(b=>b.length))
