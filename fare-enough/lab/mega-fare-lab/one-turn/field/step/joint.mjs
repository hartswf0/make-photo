import {simulate} from './step.mjs'
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const jobs=[
 {depth:128,bin:240,n:300,tilt:6,cycles:31,film:true},
 {depth:128,bin:240,n:300,tilt:6,cycles:31,seed:5789,d:18.2},
 {depth:128,bin:240,n:300,tilt:6,cycles:31,seed:8175,d:18.8},
 {n:60,tilt:6,cycles:150},
 {n:60,tilt:0,cycles:150},
 {n:24,tilt:6,depth:24,cycles:90},
 {n:60,tilt:6,cycles:16,d:16}
]
for(let i of process.argv.slice(2)){
 let r=simulate({lane:12,...jobs[i]})
 console.log(i,r.out,r.stockPeak,r.fault,r.maxDepth,r.starts.length,r.loads.length,r.inChute)
 if(r.shots){
  let shots=r.shots.slice(0,352),store=new Int16Array(shots.length*r.settings.n*3),n=0
  for(let s of shots){
   for(let [id,x,y,z] of s.frame)store.set([x,y,z].map(q=>Math.round(q*10)),n+3*id)
   n+=3*r.settings.n
  }
  for(let j=n-1;j>=r.settings.n*3;j--)store[j]-=store[j-r.settings.n*3]
  writeFileSync('joint.bin',gzipSync(Buffer.from(store.buffer)))
  r.poses=shots.map(s=>[s.clock,s.gate])
  delete r.shots
 }
 writeFileSync('trial'+i+'.json',JSON.stringify(r))
}
