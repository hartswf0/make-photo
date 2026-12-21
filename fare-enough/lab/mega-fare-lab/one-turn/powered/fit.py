import numpy as np,json,gzip
from collections import Counter
from functools import lru_cache
data=json.load(open('partmap.json'))['parts']
b=gzip.open('faces.bin').read()
@lru_cache(None)
def geo(p):
 return np.concatenate([np.frombuffer(b,'f',count=n,offset=i).reshape(-1,3) for _,(i,n),_ in data[p]['faces']])
def assembly():
 sections={}
 for row in open('rise/Rise-Bench.mpd'):
  a=row.split()
  if a[:2]==['0','FILE']:section=sections[a[2]]=[]
  if a[:1]!=['1']:continue
  t=np.array(a[2:5],float)
  m=np.array(a[5:14],float).reshape(3,3)
  section.append((a[-1],t,m))
 for k,t,m in sections['Rise-Bench.ldr']:
  for p,d,r in sections[k]:
   yield (k[:-4],p,t+m@d,m@r)
items=list(assembly())
if __name__=='__main__':
 gates=['gateHub','front','hold','motors','frontDrive','holdDrive','lane']
 omit=['cam','pinion']
 meta=[]
 for k,p,d,r in items:
  if k in omit or p in ['23816a.dat','3706.dat','2780.dat','3713.dat']:continue
  v=geo(p)
  l,h=v.min(0),v.max(0)
  if -4.01<=l[1]<=-.1:l[1]=0
  delta=-80 if k in ['even','tread0','tread2','tread4'] else 80 if k in ['odd','tread1','tread3'] else 0
  meta.append((k,p,d+r@((l+h)/2)+np.array([0,delta/2,0]),r,(h-l)/2+np.abs(r.T@np.array([0,delta/2,0])),d))
 groups,parts,c,R,w,T=map(np.array,zip(*meta))
 e=np.einsum('ijk,ik->ij',abs(R),w)
 hits=Counter();pair={}
 for i in range(len(c)):
  for j in np.where((np.arange(len(c))>i)&(abs(c-c[i])<e+e[i]-.0001).all(1))[0]:
   s,t=groups[i],groups[j]
   if (s.startswith("tread") and t==("even" if int(s[-1])%2==0 else "odd")) or (s in gates and t in gates) or s==t and (s.startswith('tread') or s in ('even','odd')):continue
   a,b=R[i].T,R[j].T
   ax=np.concatenate([a,b,np.cross(a[:,None],b).reshape(-1,3)])
   ax=ax[np.linalg.norm(ax,axis=1)>1e-6];ax/=np.linalg.norm(ax,axis=1)[:,None]
   o=abs(ax@a.T)@w[i]+abs(ax@b.T)@w[j]-abs(ax@(c[i]-c[j]))
   if o.min()>.0001:
    key=s+' '+t;hits[key]+=1
    pair[key]=(str(parts[i]),T[i].round(1).tolist(),str(parts[j]),T[j].round(1).tolist(),round(float(o.min()),1))
 for k,n in hits.items():print(k,n,pair[k])
 print(len(c),sum(hits.values()))
