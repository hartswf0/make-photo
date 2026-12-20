import fs from 'node:fs';
const root = new URL('../',import.meta.url)
const src=fs.readFileSync(new URL('physics.mjs',root),'utf8')
.replace(/from '(@dimforge[^']+)'/g,(_,m)=>"from '"+import.meta.resolve(m)+"'")
.replace(/import '\.\/([^']+)'/g,(_,p)=>"import '"+new URL(p,root).href+"'")
.replace(/let shut=clamp[^;]+;/,`
const [v,a,delay]=globalThis.trial;
const ramp=v/a,T=86/v+ramp;
function travel(dt){
if(dt<=0)return 0;
if(dt<ramp)return a*dt*dt/172;
if(dt<T-ramp)return v*(dt-ramp/2)/86;
if(dt<T)return 1-a*(T-dt)*(T-dt)/172;
return 1;
}
const ms=time-warm,lag=delay;
let shut=travel(ms-.624-lag)-travel(ms-1.848),open=travel(ms-.624)-travel(ms-1.440);`)
if(!src.includes('globalThis.trial'))throw Error('arena source changed')
const {cases,run}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
for(let [v,a] of [[500,8000]]){
for(let delay of [.096,.097,.098,.099,.100,.105,.110,.129]){
globalThis.trial=[v,a,delay];
const r=cases.slice(0,delay===.096?9:8).map(c=>run({kind:'gates',bore:18,depth:16,slope:45,phase:.3,stir:0},c));
console.log([v,a,delay],r.map(k=>[k.status,k.peak].join(':')).join(' '));
}
}
