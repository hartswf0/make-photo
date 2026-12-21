import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const summary=[0,1,2].map(i=>JSON.parse(readFileSync('pile'+i+'.json')).summary)
const picks=JSON.parse(readFileSync('pile1.json')).picks
assert.equal(readFileSync('stock.bin').length,300*301/2*4*2)
const round=v=>Math.round(1e4*v)/1e4
const cases=[]
for(const [d,m] of [[15.8,2.3],[16,2.3],[18.2,2.8],[18.5,3],[18.8,4],[25,7.8]]){
 const radius=d/2
 // 6 mm nominal outer diameter. Effective area deduced from the manufacturer's flat-surface force.
 const area=1.4/60000
 const curve=.5,accel=1.5,friction=.25,reserve=3
 const demand=reserve*m/1000*(9.81+accel+accel/friction)
 for(const pressure of [40,20,10,5]){
  const available=area*pressure*1000*curve
  cases.push({d,m,kPa:pressure,sagAtLip:round(radius-Math.sqrt(radius**2-3**2)),requiredN:round(demand),availableN:round(available),minKPa:round(demand/area/curve*.001),withinRadius:radius>=8,passesForce:radius>=8&&available>=demand})
 }
}
const z={movingMassG:120,ballG:4,radiusMm:8,reduction:3,efficiency:.7,acceleration:1.5,mountSpanMm:32,axleOverhangMm:16}
const rackN=.001*(z.movingMassG+z.ballG)*(9.81+z.acceleration)
const motor= rackN*z.radiusMm/(z.reduction*z.efficiency)
Object.assign(z,{rackN:round(rackN),motor_mNm:round(motor),mountCoupleEachN:round(motor/z.mountSpanMm),outputBending_mNm:round(rackN*z.axleOverhangMm)})
assert.equal(summary.reduce((n,s)=>n+s.over2s,0),900)
assert.deepEqual(cases.filter(c=>c.d===18.8).map(c=>c.passesForce),[true,true,false,false])
const report={mechanism:'Highest-center vacuum pickup',summary,nominalSeconds:round(picks.reduce((a,v)=>a+v.seconds,0)),forceCases:cases,zAxis:z,qualification:'HOLD. Geometric access and theoretical force only. Timed trajectory misses 2 s. No seal, vision, entrainment, actual extraction or release test.'}
writeFileSync('result.json',JSON.stringify(report,null,1))
console.log(report.nominalSeconds,z)
