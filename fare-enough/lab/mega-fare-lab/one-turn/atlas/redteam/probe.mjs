// Independent short-run instrumentation of the shared slide model. Leave source unchanged.
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {createHash} from 'node:crypto'
const nine=process.argv.includes('--nine')
const alternate=nine||process.argv.includes('--alternate')
const original=readFileSync(new URL('./solver.mjs',import.meta.url),'utf8')
const source=original.replace('let totalForce=[0,0]', 'let totalForce=[0,0],side=0')
.replace('totalForce[i%2]+=', 'side+=Math.sqrt(Math.max(0,1-contact.normal().y**2))*Math.abs(contact.contactImpulse(j))*hz/1000; totalForce[i%2]+=')
.replace('if(k%(hz/20)===0)forces.push([round(t),round(clock/T),...totalForce.map(round),round(M)])', 'forces.push([t,clock/T,...totalForce,M,side,lever*(totalForce[0]+totalForce[1]+mu*side)])')
if(!source.includes('side+=')||!source.includes('mu*side')) throw Error('Check instrumentation markers')
const name=new URL('./.probe-'+crypto.randomUUID()+'.mjs',import.meta.url)
writeFileSync(name,source,{flag:'wx'})
try{
 const {simulate}=await import(name.href)
 const result=simulate({n:300,d:18.5,depth:128,bin:176,pitch:16,rise:22.4,stroke:32,slope:0,tilt:-6,recess:0,lane:12,cycles:4,T:nine?5:2,seed:1234,hz:alternate?480:360,slowGate:true,it:alternate?12:24,sub:2,freq:1200,film:false})
 const {forces,loadCase,settings,fault,maxDepth,peakN,out,receipts}=result
 const peak=col=>forces.reduce((a,b)=>a[col]>b[col]?a:b)
 if(!forces.length||Math.abs(peak(4)[4]-loadCase.peak)>1e-6 || peak(6)[6]<loadCase.peak)throw Error('Inconsistent projected load')
 const probe={sourceSHA256:createHash('sha256').update(original).digest('hex'),settings,fault,maxDepth,out,receipts:receipts.length,peakN,loadCase,samples:forces.length,keys:['timeS','turns','evenN','oddN','normalMNm','sideN','frictionBoundMNm'],normal:peak(4),withFriction:peak(6)}
 writeFileSync(new URL(nine?'./nine.json':alternate?'./alternate.json':'./probe.json',import.meta.url),JSON.stringify(probe,null,2)+'\n');console.log(probe)
}finally{unlinkSync(name)}
