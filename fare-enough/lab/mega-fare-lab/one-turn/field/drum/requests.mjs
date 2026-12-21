import {test} from './wheel.mjs'
import fs from 'node:fs'
const cases=[]
for (const q of [{count:300,steps:12,service:1.73},{count:40,steps:56,service:1.73},{count:40,steps:56,d:13.5,width:8,gap:30,seed:319},{count:40,steps:56,d:10,width:8,gap:30,seed:428}]){
 const s={period:.27,...q}
 const r=test(s)
 console.log(s,r.unsafe,r.counts.join(''),r.events.length,r.maxDepth)
 cases.push({s,r})
}
fs.writeFileSync('requests.json',JSON.stringify(cases))
