import {test} from './wheel.mjs'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const n=+process.argv[2]
const c={count:300,steps:338,period:.27,...[{d:18.2,seed:43,mu:.15},{d:18.8,seed:933,mu:.42},{d:18.5,seed:721,mu:.25,hz:480},{film:93},{smooth:true,period:.42,steps:332}][n]}
const r=test(c)
if(r.frames){
 const film=r.frames
 fs.writeFileSync('disc'+n+'.bin',gzipSync(JSON.stringify(film)));delete r.frames
}
console.log({left:r.left.length,unsafe:r.unsafe,norm:r.maxNormalMomentNmm,first:r.events[0],last:r.events.at(-1),doubles:r.counts.filter(x=>x>1).length})
fs.writeFileSync('sweep'+n+'.json',JSON.stringify({c,r}))
