import {simulate} from './step.mjs'
import {writeFileSync} from 'node:fs'
const hz=Number(process.argv[2]||240)
const r=simulate({n:300,bin:240,depth:128,lane:12,tilt:6,cycles:630,seed:1234,d:18.5,recess:4,hz})
console.log(r.out,r.loads.length,r.stranded,r.fault,r.events.at(-1),r.maxDepth)
writeFileSync('deplete'+hz+'.json',JSON.stringify(r))
