from measure import rot
import numpy as np,json,gzip
from collections import Counter
from functools import lru_cache
data=json.load(open('partmap.json'))['parts']
b=gzip.open('faces.bin').read()
@lru_cache(None)
def geo(p):
 return np.concatenate([np.frombuffer(b,'f',count=n,offset=i).reshape(-1,3) for _,(i,n),_ in data[p]['faces']])
def assembly(name):
 sections={}
 for row in open(name+'.mpd'):
  a=row.split()
  if a[:2]==['0','FILE']:section=sections[a[2]]=[]
  if a[:1]!=['1']:continue
  t=np.array(a[2:5],float)
  m=np.array(a[5:14],float).reshape(3,3)
  section.append((a[-1],t,m))
 for k,t,m in next(iter(sections.values())):
  for p,d,r in sections[k]:
   yield (k[:-4],p,t+m@d,m@r)
def test(name):
 cfg=json.load(open(name+'.json'));wheel=name=='Orbit';inner=set(cfg['inner']);meta=[]
 for k,p,t,m in assembly(name):
  l,h=geo(p).min(0),geo(p).max(0)
  if -4.01<=l[1]<=-.1:l[1]=0
  # Conservative full stroke envelope from one end to the other.
  delta=np.array(cfg["R"])@np.array([0,0,-180 if wheel else 126]) if k=='cup' else np.zeros(3)
  if k=='cup' and not wheel:delta=delta
  if k in ('even','tread0','tread2','tread4'):delta=np.array(cfg["R"])@np.array([0,-80,0])
  if k in ('odd','tread1','tread3'):delta=np.array(cfg["R"])@np.array([0,80,0])
  meta.append((k,p,t+m@((l+h)/2)+delta/2,m,(h-l)/2+np.abs(m.T@delta)/2,t))
 assert len(meta)==cfg['parts']
 ph=np.array(cfg['phone']);meta.append(('Phone','ref',ph,rot(12,0),np.array([196,95,15]),ph))
 groups,parts,c,R,w,T=map(np.array,zip(*meta));e=np.einsum('ijk,ik->ij',abs(R),w)
 hits=Counter();pair={};used=0;adj=[set() for _ in meta]
 for i in range(len(c)):
  for j in np.where((np.arange(len(c))>i)&(abs(c-c[i])<=e+e[i]+.002).all(1))[0]:
   s,t=groups[i],groups[j]
   if s==t=='cup':continue
   if s in inner and t in inner and not ({s,t}&({'cup','Slides'} if wheel else {'cup','walls','deck','deckStays','side-1','side1','rear','rearMount','saddle','bed','trayLegs'})):continue
   if s not in inner and t not in inner and not {s,t}&{'Dock','Phone','Bank','Runway'}:
    o=e[i]+e[j]-abs(c[i]-c[j])
    if abs(o[1])<.002 and min(o[[0,2]])>10:
     adj[i].add(j);adj[j].add(i)
   else:
    a,b=R[i].T,R[j].T
    ax=np.concatenate([a,b,np.cross(a[:,None],b).reshape(-1,3)])
    ax=ax[np.linalg.norm(ax,axis=1)>1e-6];ax/=np.linalg.norm(ax,axis=1)[:,None]
    o=abs(ax@a.T)@w[i]+abs(ax@b.T)@w[j]-abs(ax@(c[i]-c[j]))
   used+=1
   if o.min()>.005:
    key=str(s)+' '+str(t);hits[key]+=1
    pair[key]=(str(parts[i]),T[i].round(1).tolist(),str(parts[j]),T[j].round(1).tolist(),round(float(o.min()),1))
 for k,n in hits.items():print(k,n,pair[k])
 todo=[i for i,k in enumerate(groups) if k=='Plinth' and T[i,1]==cfg['y1']-8];seen=set(todo)
 for i in todo:
  for j in adj[i]-seen:seen.add(j);todo.append(j)
 islands=Counter(str(g) for i,g in enumerate(groups) if g not in inner and g!='Phone' and i not in seen)
 print(name,len(c)-1,used,sum(hits.values()),'islands',islands)
 fov=ph+rot(12,0)@np.array([-175,0,15])
 # Check a conservative box around the first 25 LDU of a +/- 35 degree field.
 obstruct=np.where((np.abs(c-(fov+[0,0,12.51]))<e+[18,18,12.5]).all(1))[0]
 print('lens',fov,'obstacles',groups[obstruct[groups[obstruct]!='Phone']])
 json.dump(dict(count=len(meta)-1,checked=used,hits=dict(hits),outsideFoundation=islands,lens=fov.tolist(),lensBlocks=int(sum(groups[obstruct]!="Phone"))),open(name+'-check.json','w'),indent=1)
if __name__=='__main__':
 for n in ['Rise','Rise9']:test(n)
