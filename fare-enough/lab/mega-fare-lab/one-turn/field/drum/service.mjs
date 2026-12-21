import {test} from './wheel.mjs'
import fs from 'node:fs'
for(let [k,extra] of [{period:.55,service:1.45},{tilt:32,period:.55,service:1.45},{period:.27,service:1.73,hz:480}].entries()){
 if(+process.argv[2]!==k)continue
 const s={count:300,steps:12,...extra}
 const r=test(s)
 console.log(s,r.unsafe,r.counts.join(''),r.events.length,r.maxDepth)
 fs.writeFileSync('service'+k+'.json',JSON.stringify({s,r}))
}
