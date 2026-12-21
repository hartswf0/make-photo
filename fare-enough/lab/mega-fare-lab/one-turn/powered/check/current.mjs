// A conservative simultaneous-peak screen. Inputs in kg, N, s and SI dimensions.
import fs from 'node:fs'
const rows=fs.readFileSync(new URL('../rise/Rise-Bench.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(','))
// First six legacy catalog figures from notes.md, remainder explicitly assumed for sensitivity.
const grams={3006:5.75,3002:1.92,3034:2.27,3795:1.74,3022:.64,87079:.90,3004:.83,2454:3.9,3023:.36,3005:.45,3069:.28,4162:1.05,60479:1.68}
const masses=[0,0]
for(let [g,p,c,n] of rows)if(/^(even|odd|tread\d)$/.test(g)){
 const i=g==='even'?0:g==='odd'?1:+g.at(-1)%2
 masses[i]+=grams[parseInt(p)]*Number(n)*.001
}
if(!masses.every(Number.isFinite))throw Error('unknown mass')
const [drag=1,eff=.70,torque=40.8,start=.25]=process.argv.slice(2).map(Number)
const radius=.016,w=2*Math.PI,kg=masses[0]+masses[1]
const gravity=1000*Math.abs(masses[0]-masses[1])*9.81*radius*Math.cos(Math.PI/15)
const inertia=1000*kg*radius**2*(.5*w*w+w/start)
const budget=torque*3*eff
const cases=[22,23].map(trial=>{
 const r=JSON.parse(fs.readFileSync(new URL('../sim/flat'+trial+'.json',import.meta.url)))
 const oneBank=gravity+inertia+1000*radius*(drag+r.peakN)
 const bothBanks=oneBank+1000*radius*r.peakN
 return {trial,peakN:r.peakN,oneBank,bothBanks,margin:budget-bothBanks,gearForceN:bothBanks/9.6,mountCoupleForceN:bothBanks/(3*eff*16),gateContactOnlyMNm:r.peakFingerNormalN*76.8/w}
})
const round=(k,v)=>typeof v==='number'?+v.toFixed(4):v
console.log(JSON.stringify({masses,drag,eff,torque,start,gravity,inertia,budget,cases},round,2))
