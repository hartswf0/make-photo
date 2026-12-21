import {simulate} from './flat.mjs'
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {park} from './park.mjs'
const i=+process.argv[2]
const p={n:60,depth:128,bin:240,pitch:16.0,rise:22.4,stroke:32,slope:0,tilt:-6,recess:0,lane:12,cycles:148,hz:240,...[
 {},{stopAt:1},{stopAt:2},{whole:false},
 {n:300,cycles:660,film:true},{n:300,cycles:660,d:18.8,seed:8175},{n:300,cycles:660,d:18.2,seed:5789},{n:300,cycles:660,hz:120,it:8,sub:2,pred:.08},
 {mu:.42,d:18.8,seed:712},{mu:.15,d:18.2,seed:211},{n:12,cycles:40},{d:16,cycles:40,film:true},{n:1,cycles:20},{mu:.60,seed:891},
 {lag:.12,rest:6,cycles:385,seed:2345},{lag:.38,rest:6,cycles:385,seed:2345},{lag:.12,rest:6,cycles:385,seed:2345,d:16,tip:15},
 {n:300,cycles:660,stopAt:1},{n:300,cycles:660,stopAt:2},{d:16,tip:15,film:true},{slowGate:true,film:true},{n:300,cycles:660,slowGate:true,film:true},{n:300,cycles:660,slowGate:true,film:true,hz:360},{n:300,cycles:660,slowGate:true,film:true,it:12}][i]}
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
