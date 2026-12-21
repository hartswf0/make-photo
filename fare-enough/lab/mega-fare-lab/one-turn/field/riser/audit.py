"""Oriented nominal body boxes. Omit studs. Does not check engagement, fasteners or clutch."""
import numpy as np, gzip, json
from itertools import combinations
from collections import Counter
lib=json.load(open('../../ldraw/partmap.json'))['parts']
b=gzip.open('../../ldraw/faces.bin').read()
parts={}; sections={}
for line in open('Rise.mpd'):
 a=line.split()
 if a[:2]==['0','FILE']:section=sections[a[2]]=[]
 if a[:1]!=['1']:continue
 t=np.array(a[2:5],float)*.4
 m=np.array(a[5:14],float).reshape(3,3)
 assert np.allclose(m.T@m,np.eye(3)) and np.isclose(np.linalg.det(m),1)
 section.append((a[-1],t,m))
 if a[-1].endswith('.dat') and a[-1] not in parts:
  p=np.concatenate([np.frombuffer(b,'f',count=n,offset=i).reshape(-1,3) for _,(i,n),_ in lib[a[-1]]['faces']])*.4
  l,h=p.min(0),p.max(0);l[1]=0
  parts[a[-1]]=(l+h)/2,(h-l)/2
bs=[]
for name,t,m in sections['Rise.ldr']:
 for part,d,r in sections[name]:
  c,w=parts[part];bs.append((name,part,t+m@(d+r@c),m@r,w))
names,files,c,R,w=map(np.array,zip(*bs))
# Extend every movable group through the full swept volume, excluding internal pairs.
ds={'tread0':-36,'tread1':32,'tread2':-32,'tread3':32,'tread4':-32,'front':-31,'hold':16.4}
d=np.array([dict((g+'.ldr',h) for g,h in ds.items()).get(n,0) for n in names])
v=np.stack([np.zeros_like(d),d,np.zeros_like(d)],axis=-1)
mv=np.stack([m@a for (_,_,_,m,_),a in zip(bs,v)])
# Hold tiles are on edge. Motion follows the parent frame.
for i in np.where(names=='hold.ldr')[0]:mv[i]=next(m for n,t,m in sections['Rise.ldr'] if n==names[i])@v[i]
ext=np.einsum('ijk,ik->ij',np.abs(R.transpose(0,2,1)),np.abs(mv))/2
def check(C,W,internal):
 e=np.einsum('ijk,ik->ij',np.abs(R),W)
 collisions=Counter()
 for i in range(len(C)):
  candidate=np.where(((names==names[i])==internal)&(np.arange(len(C))>i)&(np.abs(C-C[i])<e+e[i]-1e-4).all(1))[0]
  for j in candidate:
   a,b=R[i].T,R[j].T
   ax=np.concatenate([a,b,np.cross(a[:,None],b).reshape(-1,3)])
   ax=ax[np.linalg.norm(ax,axis=1)>1e-6];ax/=np.linalg.norm(ax,axis=1)[:,None]
   overlap=abs(ax@R[i])@W[i]+abs(ax@R[j])@W[j]-abs(ax@(C[i]-C[j]))
   if min(overlap)>1e-4:collisions[names[i]+' '+files[i]+' x '+names[j]+' '+files[j]]+=1
 return dict(collisions)
report=dict(pieces=len(bs),types=len(parts),internal=check(c,w,True),betweenSweeps=check(c+mv/2,w+ext,False))
print(report);json.dump(report,open('audit.json','w'),indent=2)
