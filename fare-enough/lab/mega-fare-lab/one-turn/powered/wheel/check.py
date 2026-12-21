from build import *
items=[]
for k,ps in parts.items():
 for p,c,t,m in ps:
  a=geom(p)@m.T+t
  l=a.min(0);h=a.max(0)
  if k not in ['motor','mount','plug'] and (k not in ['wheel','drive','compound'] or t[1]<0): l[1]=t[1]
  if k=='wheel' and t[1]==83 and p=='3737.dat':l[1]=a.min(0)[1]
  items.append((k,p,t,m,l,h))
L=np.array([i[4]for i in items]);H=np.array([i[5]for i in items])
from collections import Counter
hit=Counter();samples={}
for i,(k,p,t,m,l,h) in enumerate(items):
 for j in np.where(((np.minimum(h,H)-np.maximum(l,L))>.05).all(1)&(np.arange(len(items))<i))[0]:
  K,P_,T_,M_,x,y=items[j]
  tag=(K,P_,k,p);hit[tag]+=1;samples[tag]=[T_.tolist(),t.tolist()]
for h,n in hit.items():print(n,h,*samples[h])
def graph(sel):
 roots={i:i for i in sel}
 def find(i):
  while roots[i]!=i:
   roots[i]=roots[roots[i]];i=roots[i]
  return i
 for i in sel:
  k,p,t,m,l,h=items[i]
  overlap=np.minimum(h,H)-np.maximum(l,L)
  for j in np.where((abs(overlap[:,1])<.01)&(overlap[:,0]>19.99)&(overlap[:,2]>19.99))[0]:
   if j in roots and i<j:
    below=i if L[i,1]>L[j,1] else j
    if items[below][1] in [str(p)+'.dat' for a,b,p in T]:continue
    roots[find(j)]=find(i)
 sets=collections.defaultdict(list)
 for i in sel:sets[find(i)].append(i)
 for v in sorted(sets.values(),key=len,reverse=True)[:18]:
  k,p,t=items[v[0]][:3];print(len(v),k,p,t);
  if 2<len(v)<100:print([(items[n][1],items[n][2].tolist()) for n in v][:15])
 print('components',len(sets))
 assert len(sets)==1
graph([i for i,a in enumerate(items) if a[0] not in ['wheel','mount','motor','plug','compound','drive']])
graph([i for i,a in enumerate(items) if a[0]=='wheel' and a[2][1]<0])
def classify(tag):
 k,p,l,q=tag
 return (p in {'3737.dat','3707.dat'} or q in {'3737.dat','3707.dat'} or {p,q}=={'3647.dat','3649.dat'} or '2780.dat' in (p,q) or {p,q}=={'28738.dat','23816a.dat'})
assert all(classify(t) for t in hit)
assert all(len(parts[k]) for k in ['motor','mount','bearing','battery','plug'])
assert sum(p=='2780.dat' for p,*_ in parts['mount'])==6
assert len(items)==3600
