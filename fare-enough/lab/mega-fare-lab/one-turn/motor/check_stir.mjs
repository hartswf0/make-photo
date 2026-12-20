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
.replace("stir*(.5-.5*cos(6*pi*f))", "globalThis.wiggle(stir,f)")
// Three 800 ms out-and-back passes. The direct D pinion is nominally r = 12 mm.
globalThis.wiggle=(stir,f)=>{
  const leg=f*6, reverse=Math.floor(leg)%2, dt=(leg%1)*.4;
  const v=75,a=630,ramp=v/a,T=19/v+ramp;
  const deg=dt<ramp?a*dt*dt/2:dt<T-ramp?v*(dt-ramp/2):dt<T?19-a*(T-dt)*(T-dt)/2:19;
  return (reverse?19-deg:deg)*12*Math.PI/180*stir/4;
};
if(!src.includes('globalThis.trial')||!src.includes('globalThis.wiggle'))throw Error('arena source changed')
const {cases,run}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const v=500,a=8000;
for(let [id,slope,stir] of [["L264",65,4],["L192",45,4],["L216",55,8]]){
for(let delay of [.096,.097,.100,.105]){
globalThis.trial=[v,a,delay];
const r=cases.slice(0,delay===.096?9:8).map(c=>run({kind:'gates',bore:18,depth:16,slope,phase:.3,stir},c));
console.log([id,delay],r.map(k=>[k.status,k.peak].join(':')).join(' '));
}
}
