import fs from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
const read=name=>JSON.parse(fs.readFileSync(name+'.json'))
for(const k of [...Array(5).keys()]){
 const {r,c}=read('sweep'+k)
 assert(!r.unsafe&&r.left.length===0)
 assert.equal(new Set(r.events.map(v=>v[0])).size,c.count)
 assert.equal(r.counts.reduce((a,b)=>a+b,0),c.count)
 for(const [i,e] of r.events.entries())if(i)assert(e[1]>r.events[i-1][1])
 if(k<4){
  assert.equal(r.counts.findIndex(x=>x===1),6)
  assert.equal(Math.max(...r.counts),1)
  assert.equal(r.events.at(-1)[2],k===3?307:305)
 }
}
const film=JSON.parse(gunzipSync(fs.readFileSync('disc3.bin'))),events=read('sweep3').r.events
for(const [time,angle,...coords] of film){
 const seen=new Set()
 for(let j=0;j<coords.length;j+=4)seen.add(coords[j])
 assert.equal(coords.length,seen.size*4)
 const exits=events.filter(([id,t])=>t<=time)
 for(let [id] of exits)assert(!seen.has(id))
 assert.equal(seen.size+exits.length,300)
}
for(const label of ['stress','requests'])for(let {s,r} of read(label)){
 assert.equal(new Set([...r.left,...r.events.map(v=>v[0])]).size,s.count)
 assert.equal(r.left.length+r.events.length,s.count)
 console.log(label,s.count,s.d??18.5,r.counts.join(''),r.events.length,r.unsafe)
}
console.log('Replay and counts reconcile.')

for(let i=0;i<3;i++){
 const {s,r}=read('service'+i)
 assert(!r.unsafe)
 assert.deepEqual(r.counts,[0,0,0,0,0,0,1,1,1,1,1,1])
 assert.equal(r.left.length,294)
}
console.log('Six single crossings under each revised start condition.')
