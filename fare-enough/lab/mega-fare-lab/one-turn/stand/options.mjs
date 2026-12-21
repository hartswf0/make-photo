import {test} from './short.mjs'
import fs from 'node:fs'
const i=+process.argv[2]
let pool=[]
for(let [wall,side] of [[70,10],[80,20],[70,-10]])for(let diam of [18.5,20,19.5,19])for(let tip of [9,0,6]){
 let p={order:[[2,1,3,0],[1,3,0,2],[0,1,2,3],[1,2,0,3]][i],n:6,diam,tip,wall,side,hz:180}
 let {frames,...r}=test(p)
 console.log(i,wall,side,diam,tip,r.loads.join(''),r.receipts.length,r.maxWall.toFixed(3),r.torque.toFixed(2))
 pool.push({p,...r})
}
fs.writeFileSync('opt'+i+'.json',JSON.stringify(pool))
