import gzip,json,numpy as np, collections
b=gzip.open('faces.bin').read()
lib=json.load(open('partmap.json'))['parts']
def geom(p):
 return np.concatenate([np.frombuffer(b,'f',count=n,offset=i).reshape(-1,3) for _,(i,n),_ in lib[p]['faces']])
def gather():
 for line in open('Index.mpd'):
  v=line.split()
  if line.startswith('0 FILE '):key=v[2][:-4]
  if not line.startswith('1 ') or not v[-1].endswith('.dat'):continue
  p=v[-1];t=np.array(v[2:5],float);m=np.array(v[5:14],float).reshape(3,3)
  assert abs(np.linalg.det(m)-1)<.0001
  a=geom(p)@m.T+t
  l,h=a.min(0),a.max(0)
  if key not in ['compound','wheel','drive','plug','mount']:l[1]=t[1]
  yield key,p,t,m,l,h
items=list(gather())
beam=[i for i,it in enumerate(items) if it[0] not in ['compound','wheel','drive','plug','mount']]
g=collections.defaultdict(set);hit=[]
for i in beam:
 k,p,t,m,l,h=items[i]
 for j in beam:
  if j>=i:break
  K,P,T,M,L,H=items[j]
  overlap=np.minimum(h,H)-np.maximum(l,L)
  if min(overlap)>.01:hit.append([i,j,k,K,p,P,list(overlap)])
  if abs(overlap[1])<.01 and min(overlap[[0,2]])>19.99:
   if (p if l[1]>L[1] else P) not in {'3070b.dat','3069b.dat','63864.dat','4162.dat','2431.dat','6636.dat'}:
    g[i].add(j);g[j].add(i)
seen=set([0]);todo=[0]
while todo:
 for j in g[todo.pop()]:
  if j not in seen:seen.add(j);todo.append(j)
loose=[(i,items[i][0],items[i][1],list(items[i][2])) for i in beam if i not in seen]
print('Fixed',len(beam),'Overlap',len(hit),hit[:5],'Outside stud graph',len(loose),loose[:7])
print('Axes',[(p,t.tolist()) for k,p,t,m,l,h in items if k in ['drive','compound','wheel'] and p not in ('32123b.dat','4519.dat')])
