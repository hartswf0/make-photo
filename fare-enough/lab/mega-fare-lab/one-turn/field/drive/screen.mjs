// From field/drive run node screen.mjs. Only the trace summaries are solver outputs.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const assumptions={
  motorSpeedDegS:180,motorAccelDegS2:720,feedbackSettingMNm:50,
  torqueBudgetMNm:25,efficiency:0.75,bracketSpanMm:48,loadLeverMm:16,
  testMassKg:[0.2,0.4,0.8],discMassCoefficient:0.5,clearanceFractionForDeflection:0.5,
  hypotheticalMoveS:1.505
}
const A=assumptions
const fixed=x=>+x.toFixed(5)
function evaluate(name,radiusMm,clearanceMm){
 const {c,r}=JSON.parse(fs.readFileSync('../'+name+'.json','utf8'))
 assert(!c.smooth)
 const step=360/(c.slots||24)
 const scenarios=[]
 for(const move of [0.7*c.period,A.hypotheticalMoveS,2.6]){
  const omega=2*step/move,accel=2*Math.PI*step/move**2
  for(const ratio of [1,3,9,12,15]){
   const speed=ratio*omega,alpha=ratio*accel
   const budget=A.torqueBudgetMNm*A.efficiency*ratio
   const cases=A.testMassKg.map(kg=>{
    const I=A.discMassCoefficient*kg*(radiusMm/1000)**2
    const T=I*accel*Math.PI/180*1000
    return {kg,inertiaKgM2:fixed(I),wheelAccelMNm:fixed(T),motorAccelMNm:fixed(T/(ratio*A.efficiency)),remainingAtPeakAccelMNm:fixed(budget-T)}
   })
   scenarios.push({moveS:fixed(move),ratio,motorPeakRpm:fixed(speed/6),motorPeakAccelDegS2:fixed(alpha),speedAccelWithinSettings:speed<=A.motorSpeedDegS+1e-6&&alpha<=A.motorAccelDegS2+1e-6,outputBudgetMNm:fixed(budget),inertiaCases:cases,
   shortestMoveS:fixed(Math.max(2*step*ratio/A.motorSpeedDegS,Math.sqrt(2*Math.PI*step*ratio/A.motorAccelDegS2)))})
  }
 }
 const runout=A.clearanceFractionForDeflection*clearanceMm
 return {source:name,count:c.count,activeS:fixed(c.period*.70),stop:r.unsafe,stepDeg:step,radiusMm,normalReactionMNm:{signedMean:r.runMean,rms:r.runRms,peak:r.runPeak},clearanceMm,trialAxialRunoutMm:runout,tiltOnlyDeg:fixed(Math.atan(runout/radiusMm)*180/Math.PI),scenarios}
}
let report={assumptions,isolatedMotorMountForcePerSideN:fixed(A.torqueBudgetMNm/A.bracketSpanMm),pinionTangentialForceN:fixed(A.torqueBudgetMNm/A.loadLeverMm),cases:[
 evaluate('drum/sweep3',168,.35),evaluate('brick/run6',188,.4),evaluate('brick/run0',188,.4),evaluate('brick/run2',188,.4),evaluate('brick/catch0',188,.4)
]}
for(let n of [7,8])if(fs.existsSync('../brick/duty'+n+'.json'))report.cases.push(evaluate('brick/duty'+n,188,.4))
report.initialSquareProxy={widthMm:7.6,boreMm:8,projection45Mm:fixed(7.6*Math.SQRT2),firstContactDeg:fixed(45-Math.acos(8/(7.6*Math.SQRT2))*180/Math.PI),roundPivotRadialAllowanceMm:fixed((8-7.6)*.5)}
for(const v of report.cases){
 if(v.activeS<.3)assert(!v.scenarios[0].speedAccelWithinSettings)
 assert(v.scenarios[7].speedAccelWithinSettings)
 console.log(v.source,v.normalReactionMNm,v.scenarios[0].motorPeakAccelDegS2)
}
fs.writeFileSync('screen.json',JSON.stringify(report,null,1)+'\n')
