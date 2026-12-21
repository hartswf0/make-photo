import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const load=k=>JSON.parse(readFileSync(k+'.json','utf8'))
for(const key of ['deplete120','deplete240',...Array.from({length:10},(_,i)=>'pass'+i)]){
 const x=load(key),n=x.settings.n
 assert(!x.fault&&x.out===n&&x.loads.length===n)
 assert.equal(new Set(x.events.map(e=>e.id)).size,n)
 for(let [i,e] of x.events.entries()){
  assert(e.id>=0&&e.id<n&&x.loads[i]===1)
  assert(e.t-x.starts[i]>=.29&&e.t-x.starts[i]<=1.1)
 }
 console.log(key,x.out,x.maxDepth,Math.max(...x.starts.slice(1).map((s,i)=>s-x.starts[i])).toFixed(4))
}
assert.equal(load('trial3').out,50)
assert.equal(load('trial5').out,17)
assert.equal(load('trial6').fault,'exit window or double')
for(let k of ['deplete120','pass6','trial3']){
 let q=load(k),stride=q.settings.n*3
 const raw=gunzipSync(readFileSync(k+'.bin'))
 const ints=new Int16Array(raw.buffer,raw.byteOffset,raw.byteLength/2),n=ints.length/(stride+1)
 assert(Number.isInteger(n))
 for(let i=stride;i<n*stride;i++)ints[i]+=ints[i-stride]
 let left=0
 for(let i=1;i<stride;i+=3)if(ints[(n-1)*stride+i])left++
 assert.equal(left,q.settings.n-q.out)
}
