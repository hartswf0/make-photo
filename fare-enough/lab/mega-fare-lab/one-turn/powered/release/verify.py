from gates import *
import numpy as np, os, sys, collections, functools, fcl, gzip
sys.path.append(str(Path(__file__).resolve().parents[2]/'stand'))
from geo import read,path
@functools.lru_cache(None)
def geom(f):
 out=[]
 for line in read(path(f)).splitlines():
  s=line.split()
  if not s:continue
  if s[0]=='1':
   T=np.array(s[2:5],float);A=np.array(s[5:14],float).reshape(3,3)
   out.append(geom(s[-1])@A.T+T)
  if s[0] in ('3','4'):
   v=np.array(s[2:],float).reshape(-1,3)
   out.append(v if len(v)==3 else v[[0,1,2,0,2,3]])
 return np.vstack(out) if out else np.zeros((0,3))
@functools.lru_cache(None)
def model(p):
 a=np.ascontiguousarray(geom(p).astype('float64'))
 v=fcl.BVHModel();v.beginModel(len(a)//3,len(a));v.addSubModel(a,np.arange(len(a),dtype=np.int32).reshape(-1,3));v.endModel()
 return v
d,spec=build()
items=[]
for k,lines in d.items():
 for l in lines:
  v=l.split();t=np.array(v[2:5],float);m=np.array(v[5:14],float).reshape(3,3);p=v[-1]
  assert abs(np.linalg.det(m)-1)<1e-5
  items.append((k,p,t,m))
ob=[None]*len(items);low=np.zeros((len(items),3));high=low.copy()
def update(i,a=0,b=0):
 k,p,t,m=items[i]
 f=a if k.startswith('front') else b
 if k in ('front','hold'):t=t+np.array(spec[k]['delta'])*f
 if k.endswith('Drive'):
  pivot=np.array(spec[k]['pivot']);ang=spec[k]['radians']*f
  C,S=math.cos(ang),math.sin(ang);q=np.array([[1,0,0],[0,C,-S],[0,S,C]])
  t=q@(t-pivot)+pivot;m=q@m
 pts=geom(p)@m.T+t
 ob[i]=fcl.CollisionObject(model(p),fcl.Transform(m,t))
 low[i],high[i]=pts.min(0),pts.max(0)
def hit(i,j):
 return fcl.collide(ob[i],ob[j],fcl.CollisionRequest(),fcl.CollisionResult())
def tag(i):return items[i][0]+' '+items[i][1]
def cross(i):
 return np.where(((np.minimum(high[i],high)-np.maximum(low[i],low))>.05).all(1))[0]
for i in range(len(items)):update(i)
bodies=low.copy()
graph=collections.defaultdict(set)
bs=[i for i,(k,p,t,m) in enumerate(items) if k=='lane' and p!='2780.dat']
for i in bs:
 low[i,1]=items[i][2][1]
for i in bs:
 for j in bs:
  if i<=j:continue
  o=np.minimum(high[i],high[j])-np.maximum(low[i],low[j])
  assert min(o)<=.01,(i,j,o)
  if abs(o[1])<.01 and min(o[0],o[2])>19.99 and items[i if low[i,1]>low[j,1] else j][1] not in ["3070b.dat","3069b.dat","63864.dat","2431.dat","6636.dat","4162.dat"]:
   graph[i].add(j);graph[j].add(i)
from itertools import groupby
todo=set(bs)
while todo:
 root=todo.pop();seen={root};q=[root]
 while q:
  for j in graph[q.pop()]:
   if j not in seen:
    seen.add(j);q.append(j)
 assert len(seen)==len(bs)
 todo-=seen
low=bodies
dyna=[i for i,(k,*_) in enumerate(items) if k in spec]
sweep=collections.Counter()
for f in np.linspace(0,1,81):
 for i in dyna:update(i,f,f)
 for i in dyna:
  for j in cross(i):
   if items[i][0]==items[j][0] or (j in dyna and j>i):continue
   if hit(i,j):sweep[tag(j)+' vs '+tag(i)]+=1
assert all(key.startswith(("lane 6541.dat vs ","motors 26913.dat vs ")) and key.endswith("3706.dat") for key in sweep)
for z in [430,590]:
 for x in [-40,40]:
  assert any(p=="6541.dat" and np.allclose(t,[x,-264,z]) for k,p,t,m in items)
 for zz in [z-20,z+20]:
  assert any(p=="2780.dat" and np.allclose(t,[50,-254,zz]) for k,p,t,m in items)
  assert any(p=="6541.dat" and np.allclose(t,[40,-264,zz]) for k,p,t,m in items)
 assert any(p=="26913.dat" and np.allclose(t,[110,-288,z]) for k,p,t,m in items)
report=dict(parts=len(items),connectedLaneBodies=len(bs),steps=81,contacts=dict(sweep),gates={})
for k,stroke,duration in [("front",31,.18),("hold",16.4,.32)]:
 theta=spec[k+"Drive"]["radians"]
 assert abs(abs(theta)*96/math.pi*.4-stroke)<1e-9
 report["gates"][k]=dict(strokeMm=stroke,angleDeg=math.degrees(theta),peakRPM=abs(theta)*15/duration)
print(json.dumps(report,indent=1))
Path('audit.json').write_text(json.dumps(report,indent=1)+'\n')
