// Run node duty.mjs [group reaction in N] [additional moving mass in kg] [residual imbalance kg] [guide drag N]
import fs from 'node:fs'
import assert from 'node:assert/strict'
const grams={3006:5.75,3002:1.92,3034:2.27,3795:1.74,3022:0.64,87079:0.90}
const bom=fs.readFileSync(new URL('../../field/riser/Rise.csv',import.meta.url),'utf8').trim().split(/\r?\n/).map(row=>row.split(','))
const mass=Array.from({length:5},(_,i)=>bom.filter(a=>a[0]==='tread'+i).reduce((s,[,key,,qty])=>s+grams[parseInt(key)]*+qty,0)/1000)
assert(mass.every(v=>Math.abs(v-.14716)<1e-6))
const [contact=2.3612,extra=.20,residual=.020,drag=1]=process.argv.slice(2).map(Number)
assert([contact,extra,residual,drag].every(v=>Number.isFinite(v)&&v>=0))
const r=.016,w=2*Math.PI,mT=6*mass[0]+extra
const gravity=m=>1000*9.81*m*r*Math.cos(Math.PI/15)
const steadyInertia=1000*.5*mT*(w*r)**2
const restartInertia=1000*mT*r*r*w/.25
const required=gravity(residual)+steadyInertia+restartInertia+1000*r*(drag+2*contact)
const report={mass,balancedMovingKg:mT,unbalancedGravityMNm:gravity(mass[0]),residualGravityMNm:gravity(residual),steadyInertia,restartInertia,contact,drag,required,
  bench:[['21980',201,270],['26913',126,171]].flatMap(([motor,rpm75,rpm90])=>[2,2.5,3,5].map(G=>{
   const output=G*.70*40.8
   return {motor,G,rpmRequired:G*60,screen75:rpm75>=G*60,screen90:rpm90>=G*60,outputMNm:output,marginMNm:output-required,forceAllowedNperGroup:(output-required)/32+contact}
  }))}
console.log(JSON.stringify(report,(k,v)=>typeof v==='number'?+v.toFixed(5):v,1))
