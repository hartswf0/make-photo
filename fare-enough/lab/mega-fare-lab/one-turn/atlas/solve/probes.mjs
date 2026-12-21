// Short matched comparisons. Rebuild with node probes.mjs.
import {simulate} from './flat.mjs'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const rows=[]
for(const [key,options] of [
 ['reverseControl',{it:20,freq:1500}],
 ['reverseShelf',{it:20,freq:1500,shelf:-80}],
 ['floorControl',{}],
 ['shallowerFloor',{tilt:-8}],
 ['steeperFloor',{tilt:-4}]
]){
 const p={n:300,depth:128,bin:176,pitch:16,rise:22.4,stroke:32,slope:0,tilt:-6,recess:0,lane:12,cycles:4,T:2,hz:480,slowGate:true,it:12,sub:2,freq:1200,prepack:true,...options}
 const {settings,loadCase,peakN,maxDepth,fault,receipts,forces,audit}=simulate(p)
 rows.push({key,settings,loadCase,peakN,maxDepth,fault,catches:receipts.length,forces,audit})
 console.log(key,receipts.length,maxDepth,loadCase.peak,fault)
 writeFileSync('probes.json',JSON.stringify(rows))
}
