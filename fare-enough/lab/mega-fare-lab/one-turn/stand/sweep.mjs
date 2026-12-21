import {test} from './rig.mjs'
import fs from 'node:fs'
const i=+process.argv[2]
let list=[]
for(let [n,diam,mu] of [[10,19.5,.22],[10,19,.22],[10,18.5,.22],[10,19.5,.12],[6,19.5,.22],[10,20,.22],[10,19.5,.3]]){
 let p={n,diam,mu,seed:[42,1981,955,42][i],hz:i===3?480:240,order:[0,1,2,3],film:true}
 const {frames,...r}=test(p)
 console.log(i,n,diam,mu,r.loads.join(''),r.maxWall.toFixed(3),r.torque.toFixed(2),r.fault)
 list.push({p,...r})
 if(i===0 && [1,3].includes(list.length))fs.writeFileSync(list.length===1?'trace.json':'rejected.json',JSON.stringify(frames))
}
fs.writeFileSync('retest'+i+'.json',JSON.stringify(list))
