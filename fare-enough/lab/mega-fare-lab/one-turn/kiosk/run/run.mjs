import {simulate} from './flat.mjs'
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {park} from './park.mjs'
const i=process.argv[5]||process.argv[2]
const p={n:+process.argv[8]||300,depth:128,bin:+process.argv[2],pitch:16,rise:22.4,stroke:32,slope:0,tilt:-6,recess:0,lane:12,cycles:740,hz:+process.argv[3]||360,slowGate:true,it:+process.argv[4]||12,sub:+process.argv[6]||2,freq:+process.argv[7]||1200,film:true}
const r=simulate(p)
if(r.shots){
 let a=new Int16Array(r.shots.length*3*r.settings.n)
 for(let [i,s] of r.shots.entries())for(let [id,x,y,z] of s.frame)a.set([x,y,z].map(q=>Math.round(10*q)),3*(i*r.settings.n+id))
 r.poses=r.shots.map(s=>[s.clock,s.gate]);delete r.shots
 a=park(r,a)
 for(let i=a.length-1;i>=3*r.settings.n;i--)a[i]-=a[i-3*r.settings.n]
 writeFileSync('flat'+i+'.bin',gzipSync(Buffer.from(a.buffer)))

}
park(r)
writeFileSync('flat'+i+'.json',JSON.stringify(r));console.log(i,r.fault,r.out,r.receipts.length,r.maxDepth,r.maxDepth,r.receipts.at(-1))
