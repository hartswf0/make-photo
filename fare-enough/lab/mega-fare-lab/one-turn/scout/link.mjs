import {run} from './cassette.mjs'
import fs from 'node:fs'
const {s}=JSON.parse(fs.readFileSync('unseen.json'))
const results=[]
for(let entry of [305,112])for(let [d,mass,mu] of [[18.5,3,.24],[18.2,2.8,.15],[18.8,4,.42]]){
 let c={n:300,d,mass,mu,supply:true,transit:.70,entry,turns:300,hz:360,seed:827}
 let r=run(s,c);console.log(c.entry,c.d,r.good,r.fail,r.normalN,r.liftN,r.maxDepth);results.push({s,c,r})
}
fs.writeFileSync('coupled.json',JSON.stringify(results))
