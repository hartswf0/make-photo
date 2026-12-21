"""Additional geometry and reference checks. Run from this directory."""
from sweep import *
from scipy.interpolate import CubicSpline
def box(i,j):return np.minimum(high[i],high[j])-np.maximum(low[i],low[j])
def fresh(i):return names[i] in ['journal','saddle','liftMotor','liftHub','pickup'] or (names[i]=='odd' and L[i][2][1]>=280)
hits=[]
for i in range(len(L)):
 if not fresh(i):continue
 for j in near(i):
  if j==i or (fresh(j) and i>=j) or tag(j) in axes:continue
  overlap=box(i,j)
  if overlap[1]<=4.01:continue
  if collide(obs[i],obs[j]):hits.append([label(i),label(j)])
print('static',hits)
assert all('2780.dat' in str(v) or '23816a.dat' in str(v) for v in hits)
def route(path):
 a=np.array([list(map(float,l.split()[2:])) for l in lead(path)]).reshape(-1,3)
 z=fcl.BVHModel();z.beginModel(len(a)//3,len(a));z.addSubModel(a,np.arange(len(a),dtype=np.int32).reshape(-1,3));z.endModel()
 wire=fcl.CollisionObject(z,fcl.Transform())
 whits=[]
 for i in np.where(((np.minimum(a.max(0),high)-np.maximum(a.min(0),low))>.001).all(1))[0]:
  if collide(wire,obs[i]):whits.append(label(i))
 p=np.array(path);ln=np.r_[0,np.linalg.norm(np.diff(p,axis=0),axis=1).cumsum()]
 pts=CubicSpline(ln,p)(np.linspace(0,ln[-1],81))
 wirelength=float(np.linalg.norm(np.diff(pts,axis=0),axis=1).sum()*.4)
 print('lead',wirelength,whits)
 return wirelength,whits,wire
wirelength,whits,w1=route(LEAD)
sensorlength,shits,w2=route(PICKUP)
assert not collide(w1,w2)
# Re-evaluate the gears in their actual MPD positions and key phases.
def gear(group,name,deg):
 g,p,t,m,=next(v for v in L if v[0]==group and v[1]==name)
 a=axes[group]
 assert np.allclose(t[:2],a['pivot'][:2])
 return obj(p,t,rot(deg*a['ratio'])@m)
def pair(g1,p1,g2,p2,deg):
 a=gear(g1,p1,deg);b=gear(g2,p2,deg)
 assert not collide(a,b),(deg,g1,g2)
 d=fcl.distance(a,b,fcl.DistanceRequest(),fcl.DistanceResult())
 result.append([float(d),float(deg)])
result=[]
for deg in np.arange(0,15 if nine else 9,.025):
 if nine:
  pair('cam','3648b.dat','compound','3647.dat',deg)
  pair('compound','3648b.dat','pinion','3647.dat',deg)
 else:
  pair('cam','3649.dat','pinion','3647.dat',deg)
print('mesh',min(result),max(result))
def bounds(name):
 return [i for i in range(len(L)) if names[i]==name]
# Each jumper spans two underlying studs and offers one centered top stud.
jumpers=[i for i in bounds('journal') if L[i][1]=='3794b.dat']
for i in jumpers:
 g,p,t,m=L[i]
 assert all(t[a]%20==q for a,q in [(0,10),(2,0)])
 assert low[i][1]==416 and high[i][1]==428
 for dz in [-10,10]:
  assert any(low[j][1]==424 and all(low[j][a]<t[a]+d<high[j][a] for a,d in [(0,0),(2,dz)]) for j in bounds('bed'))
assert len(jumpers)==(32 if nine else 24)
# Trace the stud grid across each of the three bond courses and both
# neighboring solid brick courses. A cell may have only one owner per layer.
def ties():
 zlev=(-260,-240,-220,-200,-180)
 layers=[];adj={};studcounts=[]
 for y in (300,324,332,340,348):
  row={}
  for i in bounds('journal'):
   if L[i][2][1]!=y or L[i][2][2]>-180:continue
   adj[i]=set()
   for x in range(-10,140,20):
    for z in zlev:
     if low[i][0]<x<high[i][0] and low[i][2]<z<high[i][2]:
      assert (x,z) not in row
      row[x,z]=i
  if layers:
   common=set(row)&set(layers[-1])
   studcounts.append(len(common))
   for key in common:
    a,b=row[key],layers[-1][key];adj[a].add(b);adj[b].add(a)
  layers.append(row)
 assert len(adj)==21 and studcounts==[20,28,28,20]
 seen=set();todo=[next(iter(adj))]
 while todo:
  i=todo.pop();seen.add(i);todo.extend(adj[i]-seen)
 assert seen==adj.keys()
 return dict(componentParts=len(seen),studPairsByPlane=studcounts)

summary=dict(gearPitchMm=16 if nine else 24,meshTrials=len(result),closestGearSeparationMm=round(min(result)[0]*.4,5),staticFittedContacts=hits,leadLengthMm=round(wirelength,2),leadCollisions=whits,sensorLengthMm=round(sensorlength,2),sensorCollisions=shits,bedJumpers=len(jumpers),tieGrid=ties() if nine else None)
(out/f'fitcheck{suffix}.json').write_text(json.dumps(summary,indent=1))
