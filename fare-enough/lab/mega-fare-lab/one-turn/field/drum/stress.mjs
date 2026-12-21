import {test} from './wheel.mjs'
import fs from 'node:fs'
const cases=[]
for (const c of [{},{d:18.2,seed:31,mu:.15},{d:18.8,seed:963,mu:.42},{seed:313,tilt:75},{seed:112,h:7},{seed:441,width:8},{seed:52,count:6},{seed:83,d:16},{seed:933,d:25},{seed:47,gap:30,width:12,d:25},{seed:49,gap:22,width:20,d:16}]){
 const s={count:40,steps:70,period:.27,...c}
 const r=test(s)
 const first=r.counts.findIndex(v=>v), singles=r.counts.filter(v=>v===1).length,doubles=r.counts.filter(v=>v>1).length
 const out=r.events.length
 console.log(s,first,singles,doubles,out,r.unsafe)
 cases.push({s,r})
}
fs.writeFileSync('stress.json',JSON.stringify(cases))
