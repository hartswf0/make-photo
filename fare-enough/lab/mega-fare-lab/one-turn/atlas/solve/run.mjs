import {simulate} from './flat.mjs'
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {park} from './park.mjs'
const i=process.argv[5]||process.argv[2]
const p={n:+process.argv[8]||300,depth:128,bin:+process.argv[2],pitch:16,rise:22.4,stroke:32,slope:0,tilt:Number(process.argv[12]??-6),prepack:process.argv[13]==="pack",pred:Number(process.argv[14]??.08),recess:0,lane:12,cycles:Math.ceil((+process.argv[9]===5?1200:750)/(+process.argv[9]||2)),T:+process.argv[9]||2,shelf:+process.argv[10]||0,seed:+process.argv[11]||1234,hz:+process.argv[3]||360,slowGate:true,it:+process.argv[4]||12,sub:+process.argv[6]||2,freq:+process.argv[7]||1200,film:true}
if(i.startsWith('Y'))p.progress=({shots,forces,...r})=>{
  r.partial=true
  r.poses=shots.map(s=>[s.clock,s.gate])
  writeFileSync('partial'+i+'.json',JSON.stringify(r))
  writeFileSync('partial'+i+'-loads.json.gz',gzipSync(JSON.stringify(forces)))
  const a=new Int16Array(shots.length*3*p.n)
  for(let j=0;j<shots.length;j++)for(const [id,x,y,z] of shots[j].frame)a.set([Math.round(10*x),Math.round(10*y),Math.round(10*z)],3*(j*p.n+id))
  for(let j=a.length-1;j>=3*p.n;j--)a[j]-=a[j-3*p.n]
  writeFileSync('partial'+i+'.bin',gzipSync(Buffer.from(a.buffer)))
}
const r=simulate(p)
writeFileSync('loads'+i+'.json.gz',gzipSync(JSON.stringify(r.forces)));delete r.forces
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
