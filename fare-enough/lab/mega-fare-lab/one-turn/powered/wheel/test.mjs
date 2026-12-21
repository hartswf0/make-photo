import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
import {test} from './model.mjs'
const id=process.argv[2]
const c={count:300,rim:21,h:12.8,rad:19,slots:24,hz:360,tilt:25.0168934781,period:2.15,d:18.5,seed:721,mu:.25,cup:true,demand:6,steps:32,...({small:{count:40,demand:40,steps:86},short:{},fast:{period:.42,steps:395,demand:300},full:{steps:410,demand:300}})[id]}
let r=test({...c,film:id==='short'?150:false})
if(r.frames){fs.writeFileSync(id+'.bin',gzipSync(JSON.stringify(r.frames)));delete r.frames}
fs.writeFileSync(id+'.json',JSON.stringify({c,r}))
console.log(id,r.catches.length,r.unsafe,r.elapsed,r.clock,r.maxDepth,r.maxTorqueBoundNmm)
