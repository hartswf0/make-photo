import json, gzip, numpy as np, functools, fcl
from collections import Counter
data=json.load(open('../partmap.json'))['parts']
b=gzip.open('../faces.bin').read()
@functools.lru_cache(None)
def tri(p):
 return np.concatenate([np.frombuffer(b,'f',count=n,offset=i).reshape(-1,3) for _,(i,n),_ in data[p]['faces']]).astype(float)
@functools.lru_cache(None)
def model(p):
 a=tri(p);m=fcl.BVHModel();m.beginModel(len(a)//3,len(a));m.addSubModel(a,np.arange(len(a),dtype=np.int32).reshape(-1,3));m.endModel();return m
motion=json.load(open('motion.json'))['moving']
items=[]
def build(i,a):
 k,p,t,m=items[i]
 if k in motion:
  u=motion[k];c,s=np.cos(a*u['ratio']),np.sin(a*u['ratio'])
  A=np.array([[c,0,s],[0,1,0],[-s,0,c]]);v=np.array(u['pivot']);t=A@(t-v)+v;m=A@m
 q=tri(p)@m.T+t
 return fcl.CollisionObject(model(p),fcl.Transform(m,t)),q.min(0),q.max(0)
for line in open('Wheel.mpd'):
 a=line.split()
 if a[:2]==['0','FILE']:k=a[2][:-4]
 if a[:1]!=['1'] or not a[-1].endswith('.dat'):continue
 p=a[-1];t=np.array(a[2:5],float);m=np.array(a[5:14],float).reshape(3,3)
 if k in ['braces','mount','motor','bearing','drive','compound'] or k=='wheel' and (t[1]>0 or p=='4032a.dat') or k=='bed' and p in ('15535.dat','3709b.dat'):items.append((k,p,t,m))
print(len(items),flush=True)
def name(i):return items[i][0]+' '+items[i][1]
def hit(i,j):return fcl.collide(obs[i],obs[j],fcl.CollisionRequest(),fcl.CollisionResult())
obs,L,H=zip(*(build(i,0) for i in range(len(items))))
L,H=np.array(L),np.array(H);obs=list(obs);n=len(items)
static=Counter()
for i in range(n):
 for j in np.where((np.arange(n)<i)&((np.minimum(H[i],H)-np.maximum(L[i],L))>.05).all(1))[0]:
  if hit(i,j):static[name(i)+' vs '+name(j)]+=1
print(static,flush=True)
swept=Counter();active=[i for i in range(n) if items[i][0] in motion]
for deg in np.arange(0,360,.5):
 for i in active:obs[i],L[i],H[i]=build(i,np.deg2rad(deg))
 for i in active:
  for j in np.where(((np.minimum(H[i],H)-np.maximum(L[i],L))>.05).all(1))[0]:
   if items[i][0]==items[j][0] or j in active and i>j:continue
   if hit(i,j):swept[name(i)+' vs '+name(j)]+=1
print(swept)
json.dump(dict(samples=720,contactPairsAtHome=static,sweptContactPairs=swept),open('sweep.json','w'),indent=1)
