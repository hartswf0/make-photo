import {test} from './wheel.mjs'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const n=+process.argv[2]
const c={count:40,rim:21,h:12.8,rad:19,slots:24,hz:480,tilt:25,period:.42,d:18.5,seed:721,mu:.25,cup:true,demand:40,steps:88,...[{}, {d:18.2,seed:211,mu:.15},{d:18.8,seed:712,mu:.42},{count:300,demand:10,steps:32},{count:6,demand:6,steps:40},{count:300,demand:300,steps:395},{count:300,demand:300,steps:395,hz:360},{period:2.15,demand:12},{period:2.15,count:300,demand:6,steps:26}][n]}
const r=test({...c,film:n===5?660:n===0?85:n===3?25:false})
if(r.frames){fs.writeFileSync('duty'+n+'.bin',gzipSync(JSON.stringify(r.frames)));delete r.frames}
fs.writeFileSync('duty'+n+'.json',JSON.stringify({c,r}))
console.log(n,c.count,r.elapsed,r.unsafe,r.maxDepth,r.events.length,r.catches.length,r.counts.filter(v=>v>1).length,r.runRms,r.maxTorqueBoundNmm)
