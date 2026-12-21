import {test} from './wheel.mjs'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const n=+process.argv[2],cases=[{}, {seed:501,mu:.15,d:18.2}, {seed:991,mu:.42,d:18.8}, {rim:20.6},{count:40,rim:22},{count:40,rim:21.4},{count:40},{count:40,rim:20.6},{count:40,d:16},{count:40,d:20.5},{count:40,h:16},{count:40,tilt:25},{count:40,period:.6},{count:40,tilt:58},{count:40,seed:170,mu:.35}]
const c={count:300,rim:21,h:12.8,rad:19,slots:24,hz:480,tilt:42,period:.30,d:18.5,seed:721,mu:.25,...cases[n]}
c.steps=c.count+46
const r=test({...c,film:n===0?14:n===4||n===6?26:false})
if(r.frames){
 fs.writeFileSync('run'+n+'.bin',gzipSync(JSON.stringify(r.frames)));delete r.frames
}
fs.writeFileSync('run'+n+'.json',JSON.stringify({c,r}))
console.log(n,c.count,r.elapsed,r.unsafe,r.maxDepth,r.events.length,r.counts.filter(v=>v>1).length,r.runRms,r.maxTorqueBoundNmm)
