import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {run} from './cassette.mjs'
const {s,transfers}=JSON.parse(fs.readFileSync('unseen.json'))
const sample={n:3,d:18.5,mass:3,mu:.24,turns:3,hz:360,seed:6578}
const drops={supply:true,drop:true,entry:100,transit:.7}
for(let [name,design,c] of [
 ['rail',s,{...sample,...drops}],
 ['wrong',s,{...sample,d:16,mass:2.3}],
 ['pinch',{...s,thin:false,gap:8},sample],
 ['big',transfers[3].s,{...sample,d:25,mass:7.8}],
 ['slow',s,{...sample,...drops,transit:1.4}]
]){
 let replay=run(design,c,true)
 console.log(name,replay.fail,replay.out,replay.liftN,replay.maxDepth)
 fs.writeFileSync(name+'-replay.json',JSON.stringify(replay))
 execFileSync('python3',['rail.py',String(design.pitch),String(design.width),name,...design.thin?['--thin']:[]])
}
