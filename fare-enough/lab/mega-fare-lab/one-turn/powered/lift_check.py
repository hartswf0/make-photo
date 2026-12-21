from fit import *
import fcl
from pathlib import Path
import math
@lru_cache(None)
def model(p):
 a=np.ascontiguousarray(geo(p).astype(float))
 v=fcl.BVHModel();v.beginModel(len(a)//3,len(a));v.addSubModel(a,np.arange(len(a),dtype=np.int32).reshape(-1,3));v.endModel()
 return v
def obj(p,t,m):
 return fcl.CollisionObject(model(p),fcl.Transform(m,t))
moving=['pinion','cam','even','odd']+['tread'+str(i) for i in range(5)]
L=sorted(items,key=lambda x:x[0] not in moving)
def name(i):return L[i][0]+' '+L[i][1]
def tag(i):
 n=L[i][0];return ('even' if int(n[-1])%2==0 else 'odd') if n.startswith('tread') else n
n=sum(1 for k,*_ in L if k in moving)
ob=[obj(p,t,m) for k,p,t,m in L]
r=[geo(p)@m.T+t for k,p,t,m in L]
low=np.array([v.min(0) for v in r]);high=np.array([v.max(0) for v in r]);U=low.copy();H=high.copy()
contact={}
for deg in range(0,360,2):
 for i in range(n):
  g,p,t,m=L[i]
  if g in ['cam','pinion']:
   a=np.deg2rad(deg if g=='cam' else -3*deg)
   o=np.array([100 if g=='cam' else 60,262,0])
   q=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]])
   T=q@(t-o)+o;M=q@m
   b=geo(p)@M.T+T;low[i]=b.min(0);high[i]=b.max(0)
  else:
   d=np.array([0,(-40 if tag(i)=='even' else 40)*(1-np.cos(np.deg2rad(deg))),0])
   T=t+d;M=m;low[i]=U[i]+d;high[i]=H[i]+d
  ob[i]=obj(p,T,M)
 for i in range(n):
  for j in np.where(((np.minimum(high[i],high)-np.maximum(low[i],low))>.06).all(1))[0]:
   if j<=i or tag(i)==tag(j):continue
   if fcl.collide(ob[i],ob[j],fcl.CollisionRequest(),fcl.CollisionResult()):
    key=name(i)+' vs '+name(j)
    if key not in contact:contact[key]=[deg,0,L[i][2].tolist(),L[j][2].tolist()]
    contact[key][1]+=1
print(contact)
Path('rise/mesh.json').write_text(json.dumps(contact,indent=2))
