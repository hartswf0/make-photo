// Example: node --expose-gc batch.mjs shell 19
import {trial} from './trial.mjs'
import {keys} from './model.mjs'
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const [key='shell',size='20',mode='normal']=process.argv.slice(2)
if(!keys.includes(key)||!['19','20','0'].includes(size))throw Error('Use a rig name and 19, 20 or 0 for alternating.')
const opts=mode==='old'?{fast:true,old:true}:mode==='fast'?{fast:true}:mode==='passive'?{passive:true}:{}
const prefix=key+'-'+size+'-'+mode
let frames=[]
await trial({key,d:+size,opts},({frames:chunk,...r})=>{
 frames.push(Buffer.from(chunk.buffer))
 global.gc?.()
 if(r.done){
 const unique=new Set(r.exits.map(a=>a[0])).size
 const ok=unique===30&&r.exits.length===30&&r.peak<=1&&!r.lost.length
 writeFileSync(prefix+'.i16.gz',gzipSync(Buffer.concat(frames)))
 writeFileSync(prefix+'.json',JSON.stringify({...r,unique,ok,scaleMM:.1,fps:30,hiddenX:32767},null,2))
 console.log(prefix,unique,'unique exits, peak overlap',r.peak,'mm, accepted by count and overlap',ok)
 if(!ok)process.exitCode=1
 }
})