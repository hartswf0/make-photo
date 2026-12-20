import {run} from './cassette.mjs'
import fs from 'node:fs'
const {s}=JSON.parse(fs.readFileSync('unseen.json'))
const results=[]
for(let [d,mass,mu,transit] of [[18.5,3,.24,.7],[18.2,2.8,.15,.7],[18.8,4,.42,.7],[18.5,3,.24,1.4]]){
 let c={n:300,d,mass,mu,supply:true,drop:true,transit,entry:100,turns:300,hz:360,seed:6578}
 let r=run(s,c);console.log(c.d,c.transit,r.good,r.fail,r.normalN,r.liftN,r.maxDepth);results.push({s,c,r})
}
fs.writeFileSync('drop.json',JSON.stringify(results))
