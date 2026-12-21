import {simulate} from './old-receive.mjs'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const n=+process.argv[2]
const v=simulate({lane:12,tilt:6,recess:4,n:300,depth:128,bin:240,cycles:655,hz:120,...[{film:true},{d:18.2,seed:5789,film:true},{d:18.8,seed:8175},{hz:240,film:true},{n:12,cycles:40}][n]})
if(v.shots){
 const a=new Int16Array(v.shots.length*3*v.settings.n)
 for(let [i,s] of v.shots.entries())for(let [id,x,y,z] of s.frame)a.set([x,y,z].map(q=>Math.round(10*q)),3*(i*v.settings.n+id))
 for(let i=a.length-1;i>=3*v.settings.n;i--)a[i]-=a[i-3*v.settings.n]
 fs.writeFileSync('early'+n+'.bin',gzipSync(Buffer.from(a.buffer)))
 v.poses=v.shots.map(s=>[s.clock,s.gate]); delete v.shots
}
fs.writeFileSync('early'+n+'.json',JSON.stringify(v))
console.log(n,v.fault,v.out,v.receipts.length,v.receipts.at(-1),v.peakN,v.maxDepth)
