// First twenty seconds of dispensing from a full bin under matched solver conditions.
import {simulate} from './flat.mjs'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const data=[]
for(const [T,ratio] of [[5,9],[2,5],[2.5,6],[1,3]]){
 const p={n:300,depth:128,bin:176,pitch:16,rise:22.4,stroke:32,slope:0,tilt:-6,recess:0,lane:12,cycles:20/T,T,hz:480,slowGate:true,it:12,sub:2,freq:1200}
 const {settings,loadCase,peakN,maxDepth,fault,receipts,forces,audit,starts,restarts,peakFingerNormalN}=simulate(p)
 data.push({settings,ratio,loadCase,peakN,maxDepth,fault,catches:receipts.length,first:receipts[0]?.t,forces,audit,starts,restarts,peakFingerNormalN})
 console.log(T,receipts.length,maxDepth,loadCase.peak,fault)
 writeFileSync('pace.json',JSON.stringify(data))
}
