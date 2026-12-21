"""Run after ../make.py generates Rise.csv. SI internally, display units in keys."""
import csv,json,math
from pathlib import Path
root=Path(__file__).resolve().parent
unit={'3002':1.92,'3004':.83,'3006':5.75,'3022':.64,'3034':2.27,'3795':1.74,'87079':.90,'2454b':3.49,'3023b':.36,'3005':.44,'3069b':.26,'4162':1.06,'60479':1.95,'3007':4.75,'73090b':53.3}
groups={g:0. for g in ['even','odd']+['tread'+str(i) for i in range(5)]}
trim=0
with (root.parent/'Rise.csv').open() as src:
 for row in csv.DictReader(src):
  g=row['assembly'];p=row['part'].split('.')[0]
  if g not in groups:continue
  grams=int(row['count'])*unit[p]
  groups[g]+=grams
  if g=='odd' and p in ['3034','3007','73090b']:trim+=grams
even=groups['even']+sum(groups[f'tread{i}'] for i in [0,2,4])
odd=groups['odd']+sum(groups[f'tread{i}'] for i in [1,3])
def rounded(**kwargs):return {k:round(v,4) for k,v in kwargs.items()}
r=.016;f=201/5/60;omega=math.tau*f
def gravity(g):return abs(g)*9.81*r*math.cos(math.radians(12))
d=dict(movingGrams=rounded(**groups,evenTotal=even,oddTotal=odd,oddTrim=trim,beforeDelta=even-odd+trim,afterDelta=even-odd),
       reference=rounded(motorRpm=201,motorMilliNm=40.8,assumedEfficiency=.70,speedHz=f,
          outputMilliNm=40.8*5*.70,pinionTangentialN=40.8/4,motorPinCoupleN=40.8/16),
       idealPeakMilliNm=rounded(untrimmedGravity=gravity(even-odd+trim),trimmedGravity=gravity(even-odd),
         residual20g=gravity(20),steadyInertia=.5*(even+odd)*r*r*omega**2,ramp250ms=(even+odd)*r*r*omega/.25),
       partGrams=unit,source={p:'https://www.bricklink.com/v2/catalog/catalogitem.page?P='+({'2454b':'2454','3023b':'3023','3069b':'3069'}.get(p,p)) for p in unit})
print(json.dumps(d['movingGrams']),d['idealPeakMilliNm'])

# Match the installed trial targets, using the same reserves as solve/trials.mjs.
trial={}
for ratio,hz,eff in [(5,.5,.7),(9,.2,.63)]:
 w=math.tau*hz
 source=40.8*.8
 output=source*ratio*eff
 first=source/4
 last=first if ratio==5 else first*3*math.sqrt(eff)
 trial[str(ratio)]=rounded(crankHz=hz,motorRequiredRpm=60*hz*ratio,stockRpmAfterReserve=201*.8,
    budgetMilliNm=output,nominalEfficiency=eff,
    maxGravityTrimMilliNm=gravity(even-odd),steadyInertiaMilliNm=.5*(even+odd)*r*r*w*w,
    ramp250msMilliNm=(even+odd)*r*r*w/.25,
    motorPinCoupleN=source/16,inputPitchForceN=first,finalPinionPitchForceN=last,
    deliveredEquivalentPitchForceN=output/(12 if ratio==9 else 20))
d['trial']=trial
(root/'balance.json').write_text(json.dumps(d,indent=2)+'\n')
