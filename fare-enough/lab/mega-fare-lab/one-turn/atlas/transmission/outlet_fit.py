"""Outlet audit of the visible replay. Run with --nine for the 9:1 cassette.
Distances in LDraw world units except mm fields. Each sphere center moves along
the straight segment between adjacent samples, never between different clips.
"""
from query import *
from scipy.spatial import cKDTree
import sys
root=base.parent
radius=23.125
tiny=.0001
def parts(stem):
 sections={}
 for l in (root/(stem+'.mpd')).read_text().splitlines():
  if l.startswith('0 FILE '):
   k=l.split()[2];sections[k]=[]
  if not l.startswith('1 '):continue
  a=l.split();sections[k].append((a[-1],np.array(a[2:5],float),np.array(a[5:14],float).reshape(3,3)))
 for g,t,m in sections[stem+'.ldr']:
  g=g[:-4]
  if g in ('front','hold','frontDrive','holdDrive','pinion','compound','cam','odd','even') or g.startswith('tread'):continue
  for p,a,b in sections[g+'.ldr']:
   yield g,p,t+m@a,m@b

def worldmesh(v):
 model=fcl.BVHModel()
 model.beginModel(len(v)//3,len(v))
 model.addSubModel(np.asarray(v,dtype=float),np.arange(len(v),dtype=np.int32).reshape(-1,3))
 model.endModel()
 return fcl.CollisionObject(model,fcl.Transform())

def capsule(a,b):
 f=b-a;length=np.linalg.norm(f)
 if length<1.e-9:return fcl.CollisionObject(fcl.Sphere(tiny),fcl.Transform(np.eye(3),a))
 f/=length
 r=np.cross(f,[0.,1.,0.] if abs(f[1])<.99 else [1.,0.,0.]);r/=np.linalg.norm(r)
 m=np.column_stack([r,np.cross(f,r),f])
 return fcl.CollisionObject(fcl.Capsule(tiny,length),fcl.Transform(m,(a+b)/2))

def test(suffix,clips,swept):
 starts=[];ends=[];tags=[]
 for c in clips:
  points=np.array(c['clip']).reshape(-1,3)/10
  n=len(points)-int(swept)
  starts.extend(points[:n]);ends.extend(points[int(swept):])
  tags.extend((c['i'],j) for j in range(n))
 starts=np.array(starts);ends=np.array(ends)
 mid=(starts+ends)/2;tree=cKDTree(mid);maxstep=np.linalg.norm(starts-ends,axis=1).max()/2
 lower=np.minimum(starts,ends);upper=np.maximum(starts,ends)
 req=fcl.DistanceRequest(enable_nearest_points=True)
 stats={};count=checks=0;probes={}
 for g,p,t,m in parts('Rise'+suffix):
  v=geo(p)@m.T+t;lo=v.min(0);hi=v.max(0)
  q=tree.query_ball_point((hi+lo)/2,radius+maxstep+np.linalg.norm(hi-lo)/2)
  if not q:continue
  q=np.array(q)
  q=q[np.linalg.norm(np.maximum(0,np.maximum(lo-upper[q],lower[q]-hi)),axis=1)<=radius]
  if not len(q):continue
  count+=1;ob=worldmesh(v)
  for i in q:
   checks+=1
   if i not in probes:probes[i]=capsule(starts[i],ends[i])
   result=fcl.DistanceResult()
   d=fcl.distance(ob,probes[i],req,result);depth=radius-max(d+tiny,0)
   if depth<=0:continue
   s=stats.setdefault(g,dict(peak=0,clips=set(),over1mm=set(),samples=set()))
   ball,frame=tags[i]
   s['clips'].add(ball);s['samples'].add(i)
   if depth>2.5:s['over1mm'].add(ball)
   if depth>s['peak']:
    point=np.asarray(result.nearest_points[0])
    dv=ends[i]-starts[i];u=np.clip((point-starts[i])@dv/max(dv@dv,1e-12),0.,1.)
    center=starts[i]+dv*u
    assert abs(np.linalg.norm(center-point)-max(0,d+tiny))<.001
    s.update(peak=round(depth,5),mm=round(depth*.4,5),ball=ball,sample=round(frame+u,5),part=p,pos=t.round(3).tolist(),center=center.round(3).tolist(),point=point.round(3).tolist())
 for s in stats.values():
  for k in ('clips','over1mm','samples'):s[k]=len(s[k])
 return dict(clips=len(clips),samples=len(starts),partsNearPath=count,queries=checks,radiusLDU=radius,groups=stats)
if __name__=='__main__':
 suffix='9' if '--nine' in sys.argv else ''
 clips=json.loads(gzip.open(root/f'outlet{suffix}.bin').read())
 out=test(suffix,clips,False)
 out['linearSegments']=test(suffix,clips,True)
 for q in [out,out['linearSegments']]:print(q['clips'],q['samples'],q['queries'],{k:v['mm'] for k,v in q['groups'].items()})
 (base/f'outlet{suffix}-fit.json').write_text(json.dumps(out,indent=1)+'\n')
