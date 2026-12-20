import assert from 'node:assert/strict'
import fs from 'node:fs'
const read=k=>JSON.parse(fs.readFileSync(k+'.json'))
const sources=['candy','spheres','lego','service','factory','flow','industry'].flatMap(read)
assert.equal(sources.length,54)
for(let r of sources){
 for(let k of ['title','medium','observed','test','locator','transfer','url'])assert(r[k]?.trim(),JSON.stringify(r))
 assert.equal(new URL(r.url).protocol,'https:')
}
const roof=read('canopy'),u=read('unseen'),l=read('lineage')
assert.equal(roof.rows.length,108);assert.equal(roof.designs.length,15)
assert.equal(roof.best.span,0)
for(let span of [0,48,80]){
 let v=read('roof'+span),r=roof.rows.find(r=>r.film==='roof'+span)
 assert.equal(v.frames.at(-1).length/4,300-r.out)
 assert(v.frames.every((e,i)=>e.length%4===0&&(!i||e.length<=v.frames[i-1].length)))
}
assert.deepEqual(roof.rows.filter(r=>r.final&&r.n===300&&r.span).map(r=>r.out).sort(),[299,300,300,300])
assert.equal(l.pop.length,30);assert.equal(l.leader,u.win)
assert.deepEqual(u.s,l.pop[u.win].spec)
for(let m of l.pop){
 assert.equal(m.traces.length,6)
 assert(m.P&&m.M)
 for(let k of [m.parent,m.donor])if(k!=null)assert(k<m.id)
}
function check(r,n){
 assert(r.pass&&r.first===1&&r.good===n)
 assert.equal(r.events.length,n)
 assert.equal(new Set(r.events.map(e=>e.id)).size,n)
 for(let [i,e] of r.events.entries()){
  assert.equal(r.out[i],1);assert.equal(r.reload[i],+(i<n-1))
  assert(e.t>=1.49+i*2&&e.t<=2.03+i*2)
 }
}
assert.equal(u.test.length,24)
for(let r of u.test)check(r,3)
assert.deepEqual(u.transfers.map(t=>t.results.filter(x=>x.pass).length),[0,8,0,12])
const drop=read('drop')
for(let {r} of drop.slice(0,3)){
 check(r,300);assert.equal(r.peakStock,2);assert.equal(r.arrivals.length,300)
 for(let e of r.events)assert(r.arrivals[e.id]<e.t)
}
assert.equal(drop[3].r.fail,'start')
assert.deepEqual(read('coupled').map(v=>v.r.good),[0,0,0,300,300,300])
assert.equal(read('buffer').runs.length,51)
assert.deepEqual(read('buffer').summary.map(v=>v.diagnosed),[5,5,9])
for(let [k,f] of Object.entries({rail:null,big:null,wrong:'double',pinch:'overlap',slow:'start'})){
 let r=read(k+'-replay')
 assert.equal(r.fail,f)
 if(!f)check(r,3)
 if(k==='wrong')assert.equal(r.out[0],3)
 const parts=read('../ldraw/partmap').parts
 const rows=fs.readFileSync(k+'.mpd','utf8').split('\n').filter(v=>v.startsWith('1 ')&&v.endsWith('.dat'))
 for(let row of rows)assert(parts[row.split(' ').at(-1)])
 assert.equal(rows.length,fs.readFileSync(k+'.csv','utf8').trim().split('\n').slice(1).reduce((n,v)=>n+Number(v.split(',')[3]),0))
}
console.log('Verified records, hopper traces, lineage, withheld packs, arrivals, failures and MPD inventories.')
