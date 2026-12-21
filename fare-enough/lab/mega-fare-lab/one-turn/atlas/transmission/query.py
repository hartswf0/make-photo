from pathlib import Path
import fcl,json,gzip,numpy as np,math
from functools import lru_cache
base=Path(__file__).resolve().parent
sources=[]
for src in [base.parent,base]:
 sources.append((json.load(open(src/'partmap.json'))['parts'],gzip.open(src/'faces.bin').read()))
@lru_cache(None)
def geo(p):
 data,b=next((d,b) for d,b in sources if p in d)
 return np.concatenate([np.frombuffer(b,'f',count=n,offset=i).reshape(-1,3) for _,(i,n),_ in data[p]['faces']])
@lru_cache(None)
def model(p):
 a=np.ascontiguousarray(geo(p).astype(float));v=fcl.BVHModel();v.beginModel(len(a)//3,len(a));v.addSubModel(a,np.arange(len(a),dtype=np.int32).reshape(-1,3));v.endModel()
 return v
def obj(p,t,m):return fcl.CollisionObject(model(p),fcl.Transform(m,np.array(t,float)))
def rot(deg):
 a=math.radians(deg);c=math.cos(a);s=math.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def collide(a,b):return bool(fcl.collide(a,b,fcl.CollisionRequest(),fcl.CollisionResult()))
if __name__=='__main__':
 for p in ['3649.dat','3647.dat','3794b.dat']:
  a=geo(p);print(p,len(a),a.min(0),a.max(0))
 for ph in np.arange(0,45,2.5):
  hits=0
  for d in np.arange(0,9,.2):
   a=obj('3649.dat',[100,262,-240],rot(d));b=obj('3647.dat',[40,262,-240],rot(ph-5*d))
   hits+=collide(a,b)
  print(ph,hits)
