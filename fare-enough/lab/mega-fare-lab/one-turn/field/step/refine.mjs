import {simulate} from './step.mjs'
import {writeFileSync} from 'node:fs'
let jobs=[
 {tilt:6,recess:4},
 {tilt:6,recess:8},
 {tilt:12,recess:8},
 {tilt:12,recess:4,pitch:20},
 {tilt:12,recess:4},
 {tilt:6,recess:4,pitch:20},
 {n:60,depth:64,tilt:6,recess:4,cycles:150},
 {n:60,depth:64,tilt:6,recess:8,cycles:150},
 {n:60,depth:64,tilt:6,recess:4,cycles:150,d:18.8,seed:8175},
 {n:60,depth:64,tilt:6,recess:4,cycles:150,d:18.2,seed:5789}
]
for(let i of process.argv.slice(2)){
 let q=simulate({lane:12,n:24,depth:24,cycles:76,...jobs[i]})
 console.log(i,q.out,q.stranded,q.fault,q.maxDepth,q.starts.length,q.loads.length,q.inChute,q.events.at(-1))
 writeFileSync('pass'+i+'.json',JSON.stringify(q))
}
