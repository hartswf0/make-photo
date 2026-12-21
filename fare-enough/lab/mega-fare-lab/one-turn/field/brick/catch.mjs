import {test} from './wheel.mjs'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const n=+process.argv[2],config=[{},{d:18.2,mu:.15,seed:88},{d:18.8,mu:.42,seed:990},{tilt:42},{count:300},{count:300,seed:291,d:18.8,mu:.38},{count:300,d:18.2,seed:192,mu:.16},{count:60,period:.6,tilt:42},{count:6,seed:553}]
const c={count:40,rim:21,h:12.8,rad:19,slots:24,hz:480,tilt:25,period:.42,d:18.5,seed:721,mu:.25,cup:true,...config[n]}
c.steps=c.count+50
const r=test({...c,film:n===4?12:n===0?30:false})
if(r.frames){fs.writeFileSync('catch'+n+'.bin',gzipSync(JSON.stringify(r.frames)));delete r.frames}
fs.writeFileSync('catch'+n+'.json',JSON.stringify({c,r}))
console.log(n,c.count,r.elapsed,r.unsafe,r.maxDepth,r.events.length,r.catches.length,r.counts.filter(v=>v>1).length,r.runRms,r.maxTorqueBoundNmm)
