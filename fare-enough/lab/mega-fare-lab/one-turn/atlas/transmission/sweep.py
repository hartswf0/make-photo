from query import *
import sys
nine='--nine' in sys.argv
if nine:import nine as cassette
else:import conversion as cassette
lead,LEAD,PICKUP=cassette.lead,cassette.LEAD,cassette.PICKUP
axes=cassette.motion({'moving':{'cam':{'pivot':[100,262,0],'axis':[0,0,1],'ratio':1}}})['moving']
suffix='9' if nine else ''
sys.dont_write_bytecode=True
out=Path(__file__).resolve().parent
def load():
 # Parse the same assembled MPD that the viewer uses. Undo the common display
 # transform and snap only numerical residue from the nine-place LDraw text.
 stem='Rise'+suffix
 meta=json.loads((out.parent/(stem+'.json')).read_text())
 saved=json.loads((out.parent/('motion'+suffix+'.json')).read_text())
 assert saved['moving']==axes and saved['routes'][:2]==[LEAD,PICKUP]
 sections={};fr={}
 for line in (out.parent/(stem+'.mpd')).read_text().splitlines():
  if line.startswith('0 FILE '):
   section=line.split()[2][:-4];sections[section]=[]
  elif line.startswith(('1 ','3 ')):sections[section].append(line)
 assert sections['flex'][:1280]==list(lead(LEAD))+list(lead(PICKUP))
 R=np.array(meta['R'])
 def snap(a):return np.where(abs(a-a.round())<2e-6,a.round(),a)
 for line in sections[stem]:
  a=line.split()
  t=R.T@(np.array(a[2:5],float)-[0,meta['ys'],0])
  m=R.T@np.array(a[5:14],float).reshape(3,3)
  fr[a[-1][:-4]]=(snap(t),snap(m))
 return sections,fr
parts,fr=load();L=[]
for group in fr:
 assert group in parts
 t,m=fr[group]
 for l in parts[group]:
  if not l.startswith('1 '):continue
  a=l.split();v=t+m@np.array(a[2:5],float);r=m@np.array(a[5:14],float).reshape(3,3)
  L.append((group,a[-1],v,r))
assert len(L)==json.loads((out.parent/('Rise'+suffix+'.json')).read_text())['parts']
S=[]
for g,p,t,m in L:
 v=geo(p)@m.T+t
 S.append((v.min(0),v.max(0)))
low,high=map(np.array,zip(*S))
names=[g for g,*_ in L]
def tag(i):
 k=names[i]
 return ('even' if int(k[-1])%2==0 else 'odd') if k.startswith('tread') else k
def label(i):return str(i)+':'+names[i]+' '+L[i][1]+' '+' '.join('%g'%v for v in L[i][2])
obs=[obj(p,t,m) for g,p,t,m in L]
def near(i):
 return np.where(((np.minimum(high[i],high)-np.maximum(low[i],low))>.055).all(1))[0]
def sweep(step=2):
 moving=[i for i in range(len(L)) if tag(i) in ['even','odd',*axes]]
 changed=[i for i in moving if tag(i) in ['pinion','compound'] or (tag(i)=='cam' and L[i][2][2]<=-180) or (names[i]=='odd' and L[i][2][1]>=280)]
 movingSet=set(moving);changed=set(changed)
 stats={};checks=0
 wires=[]
 for path in [LEAD,PICKUP]:
  points=np.array([list(map(float,l.split()[2:])) for l in lead(path)]).reshape(-1,3)
  z=fcl.BVHModel();z.beginModel(len(points)//3,len(points));z.addSubModel(points,np.arange(len(points),dtype=np.int32).reshape(-1,3));z.endModel()
  wires.append((points.min(0),points.max(0),fcl.CollisionObject(z,fcl.Transform())))
 wireChecks=0
 lo=low.copy();hi=high.copy()
 # Exact envelope for the prescribed linear strokes, disk envelope for shafts.
 envelopeLo=lo.copy();envelopeHi=hi.copy()
 for i in moving:
  if tag(i)=='even':envelopeLo[i,1]-=80
  elif tag(i)=='odd':envelopeHi[i,1]+=80
  else:
   g,p,t,m=L[i];axis=np.array(axes[g]['pivot'])
   radius=np.linalg.norm((geo(p)@m.T+t-axis)[:,:2],axis=1).max()
   envelopeLo[i,:2]=axis[:2]-radius;envelopeHi[i,:2]=axis[:2]+radius
 candidates={i:np.where(((np.minimum(envelopeHi,envelopeHi[i])-np.maximum(envelopeLo,envelopeLo[i]))>.01).all(1))[0] for i in moving}
 def localnear(i):
  ids=candidates[i]
  return ids[((np.minimum(high[i],high[ids])-np.maximum(low[i],low[ids]))>.001).all(1)]
 for deg in np.arange(0,360,step):
  for i in moving:
   g,p,t,m=L[i]
   if g in axes:
    a=axes[g]['ratio']*deg;axis=np.array(axes[g]['pivot'])
    q=rot(a);T=q@(t-axis)+axis;M=q@m
    b=geo(p)@M.T+T;low[i]=b.min(0);high[i]=b.max(0)
   else:
    d=np.array([0,(-40 if tag(i)=='even' else 40)*(1-np.cos(np.deg2rad(deg))),0])
    T=t+d;M=m;low[i]=lo[i]+d;high[i]=hi[i]+d
   obs[i]=obj(p,T,M)
  for i in moving:
   for index,(a,b,w) in enumerate(wires):
    if (np.minimum(b,high[i])-np.maximum(a,low[i])>.01).all():
     wireChecks+=1
     assert not collide(w,obs[i]),(index,label(i),deg)
   for j in localnear(i):
    if tag(i)==tag(j) or (j in movingSet and j<i):continue
    if (i not in changed and j not in changed) and tag(j) not in ['saddle','journal','liftMotor','liftHub','pickup']:continue
    checks+=1
    if collide(obs[i],obs[j]):
     key=label(i)+' / '+label(j)
     if key not in stats:stats[key]=[float(deg),0]
     stats[key][1]+=1
 return dict(assemblyParts=len(L),degrees=step,queries=checks,leadQueries=wireChecks,hits=stats)
if __name__=='__main__':
 result=sweep(2)
 assert len(result['hits'])==(12 if nine else 8)
 assert all(v==[0,180] and (':journal ' in k or ':liftMotor 21980' in k) for k,v in result['hits'].items())

 print(json.dumps(result,indent=1))
 (out/f'contacts{suffix}.json').write_text(json.dumps(result,indent=1))
