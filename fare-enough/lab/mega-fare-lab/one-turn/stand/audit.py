from inspect_fit import *
import fcl
from pathlib import Path
def mesh(a):
 p=np.ascontiguousarray(a,np.float64)
 v=fcl.BVHModel()
 v.beginModel(len(a)//3,len(a));v.addSubModel(p,np.arange(len(a),dtype=np.int32).reshape(-1,3));v.endModel()
 return fcl.CollisionObject(v)
leads=mesh(np.array([l.split()[2:] for l in Path('Index.mpd').read_text().splitlines() if l.startswith('3 256 ')],float).reshape(-1,3))
contacts=[]
for i,(k,p,t,m,l,h) in enumerate(items):
 if fcl.collide(leads,mesh(geom(p)@m.T+t),fcl.CollisionRequest(),fcl.CollisionResult()):contacts.append((k,p))
print('Lead intersections',contacts)
assert not hit and len(loose)==1 and loose[0][1]=='motor'
# Every bore is on a matching Technic brick. Separate input and output axes by three studs per stage.
def count(n,x,y,z):
 return sum(1 for k,p,t,m,l,h in items if p==str(n)+'.dat' and np.allclose(t,[x,y,z]))
assert count(21980,-120,-26,170) and count(32000,-130,-10,140)
assert all(count(2780,x,0,150) for x in (-140,-100))
assert count(6541,-100,-10,140)
assert all(count(6541,x,-10,z) for x,z in [(0,-40),(0,40),(0,60),(-60,60),(-60,140),(-120,100)])
assert count(32073,-120,0,120) and count(3706,-60,0,110) and count(60485,0,0,20)
assert count(3647,-120,0,120) and count(3649,-60,0,120)
assert count(3647,-60,0,80) and count(3649,0,0,80)
assert all(count(6632,0,0,z) for z in [-15,-5,5,15])
assert len(items)==485
moving=json.load(open('clearance.json'))['moving']
assert all(k.split()[1] in ('21980.dat','6541.dat','32000.dat') for k in moving)
report={'geometry':dict(references=len(items),fixedBodyOverlap=hit,studGraphCount=len(seen),motorFrontPins=2,leadContacts=contacts,sweepSteps=720,movingContacts=moving),'runs':[]}
for i in range(4):
 for j,r in enumerate(json.load(open('retest%d.json'%i))):
  params=r['p'];n=params['n']
  ok=(not r['fault'] and r['loads']==[1]*n and r['maxWall']<1 and len(r['receipts'])==n and sorted(o[0] for o in r['receipts'])==list(range(n)) and all(o[0]==r['events'][a][0] and o[1]<4+3*a for a,o in enumerate(r['receipts'])))
  report['runs'].append(dict(**params,accepted=ok,catches=len(r['receipts']),maxOverlapMm=r['maxWall'],momentProxyNmm=r['torque']))
  if j==0:assert ok
print('Trials',len(report['runs']))
json.dump(report,open('audit.json','w'),indent=2)
