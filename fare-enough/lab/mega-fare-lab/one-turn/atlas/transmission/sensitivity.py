"""Unloaded tooth contact sensitivity to shaft spacing. No strength model."""
from query import *
# Work in LDraw units, shift the second shaft towards the first.
def touches(z,dist,gear,ratio,delta=0):
 big=obj(gear,[0,0,0],rot(z))
 small=obj('3647.dat',[-dist+delta/.4,0,0],rot(22.5-z*ratio))
 return collide(big,small)
res=[]
for gear,ratio,dist in [('3648b.dat',3,40),('3649.dat',5,60)]:
 # Record the first sampled phase with triangle intersections at each offset.
 rows=[]
 for error in [0,.025,.05,.075,.1,.125,.15,.175,.2]:
  phase=next((round(float(v),4) for v in np.arange(0,45/ratio,.05) if touches(v,dist,gear,ratio,error)),None)
  rows.append(dict(closureMm=error,firstHitDegrees=phase))
 print(gear,rows)
 res.append(dict(gear=gear,separationMm=dist*.4,sampleStepDegrees=.05,samples=rows))
(Path(__file__).parent/'sensitivity.json').write_text(json.dumps(res,indent=1)+'\n')
