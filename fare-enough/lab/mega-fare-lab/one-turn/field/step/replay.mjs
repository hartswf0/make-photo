import {simulate} from './step.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
for(const id of process.argv.length>2?process.argv.slice(2):['deplete120','pass6','trial3']){
 const prior=JSON.parse(readFileSync(id+'.json'))
 const v=simulate({...prior.settings,film:true})
 assert.deepEqual(v.events,prior.events)
 const store=new Int16Array(v.shots.length*(v.settings.n*3+1))
 let k=0
 for(let s of v.shots){
   for(let [id,x,y,z] of s.frame)store.set([x,y,z].map(q=>Math.round(q*10)),k+3*id)
   k+=3*v.settings.n
 }
 for(let j=k-1;j>=v.settings.n*3;j--)store[j]-=store[j-v.settings.n*3]
 for(let s of v.shots)store[k++]=Math.round(s.clock*200)
 writeFileSync(id+'.bin',gzipSync(Buffer.from(store.buffer)))
}
