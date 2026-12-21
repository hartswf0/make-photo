from inspect_fit import *
import fcl
from functools import lru_cache
@lru_cache(None)
def model(p):
 a=np.ascontiguousarray(geom(p).astype('float64'))
 v=fcl.BVHModel();v.beginModel(len(a)//3,len(a));v.addSubModel(a,np.arange(len(a),dtype=np.int32).reshape(-1,3));v.endModel()
 return v
def obj(p,t,m):
 return fcl.CollisionObject(model(p),fcl.Transform(m,t))
def bounds(it):
 k,p,t,m,l,h=it;a=geom(p)@m.T+t
 return a.min(0),a.max(0)
boxes=list(map(bounds,items))
low,high=np.array([x for x,y in boxes]),np.array([y for x,y in boxes])
groups=['drive','compound','wheel']
ob=[obj(p,t,m) for k,p,t,m,l,h in items]
def check(i,j):
 return fcl.collide(ob[i],ob[j],fcl.CollisionRequest(),fcl.CollisionResult())
cross=collections.Counter()
def tag(i):return items[i][0]+' '+items[i][1]
for i,(k,p,t,m,l,h) in enumerate(items):
 for j in np.where(((np.minimum(high[i],high)-np.maximum(low[i],low))>.09).all(1)&(np.arange(len(items))<i))[0]:
  if check(i,j):cross[tag(j)+' vs '+tag(i)]+=1
print(cross,flush=True)
def rz(a):
 a=np.deg2rad(a)
 return np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]])
fixed=[i for i,(k,*_) in enumerate(items) if k not in groups]
dynamic=[i for i,(k,*_) in enumerate(items) if k in groups]
pairs={}
for deg in np.arange(0,360,.5):
 for i in dynamic:
  k,p,t,m,l,h=items[i]
  z=groups.index(k);a=rz(deg*[25,-5,1][z]);o=np.array([-120,-60,0])[z]*np.array([1,0,0])
  pos=(t-o)@a.T+o
  ob[i]=obj(p,pos,a@m)
  v=geom(p)@(a@m).T+pos;low[i]=v.min(0);high[i]=v.max(0)
 for i in dynamic:
  for j in np.where(((np.minimum(high[i],high)-np.maximum(low[i],low))>.08).all(1))[0]:
   if items[i][0]==items[j][0] or (j in dynamic and j>i):continue
   if check(i,j):
    key=tag(j)+' vs '+tag(i)
    if key not in pairs:pairs[key]=[float(deg),0]
    pairs[key][1]+=1
print(pairs,flush=True)
json.dump(dict(initial=dict(cross),moving=pairs),open('clearance.json','w'),indent=2)
