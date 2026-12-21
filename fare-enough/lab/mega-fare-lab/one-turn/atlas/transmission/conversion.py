"""5:1 Rise retrofit. Apply to the in-memory kiosk sections before cabinet construction."""
from math import cos,sin,radians
import numpy as np
I=np.eye(3);Z=np.array([[0,0,-1],[0,1,0],[1,0,0]])
PINION={'pivot':[40,262,0],'axis':[0,0,1],'ratio':-5}
LEAD=[[40,235,-388],[40,229,-412],[-24,233,-425],[-98,280,-346],[-121,314,-218],[-120,342,-39]]
PICKUP=[[140,244,336],[126,241,358],[52,247,330],[-24,254,247],[-65,277,151],[-70,302,23],[-77,320,-57],[-80,342,-39]]
def lead(route=LEAD):
 from scipy.interpolate import CubicSpline
 p=np.array(route);ln=np.r_[0,np.linalg.norm(np.diff(p,axis=0),axis=1).cumsum()]
 pts=CubicSpline(ln,p)(np.linspace(0,ln[-1],81))
 rows=[];up=np.array([0.,1,0])
 for i,v in enumerate(pts):
  f=pts[min(i+1,80)]-pts[max(i-1,0)]
  r=np.cross(up,f);r/=np.linalg.norm(r)
  up=np.cross(f,r);up/=np.linalg.norm(up)
  rows.append([v+x*r+y*up for x,y in [(-8,-2),(8,-2),(8,2),(-8,2)]])
 for i in range(80):
  for j in range(4):
   q=[rows[a][b%4] for a,b in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
   for u,v,w in [(0,1,2),(2,3,0)]:
    yield '3 256 '+' '.join(f'{f:.3f}' for k in (u,v,w) for f in q[k])
def motion(spec):
 spec['moving']['pinion']=dict(PINION)
 if 'routes' in spec:spec['routes'][:2]=[LEAD,PICKUP]
 return spec

def modify(parts,fr):
 def put(k,p,c,x,y,z,r=I):
  parts[k].append('1 '+str(c)+' '+' '.join('%g'%v for v in (x,y,z,*r.ravel()))+' '+str(p)+'.dat')
 for k in ['liftMotor','pinion','cam','saddle','journal','odd','flex']:
  assert np.allclose(fr[k][0],0) and np.allclose(fr[k][1],I),k
 assert sum(l.endswith('3648b.dat') for l in parts['cam'])==1
 parts['cam']=[l.replace('3648b.dat','3649.dat').replace('1 14 ','1 4 ',1) if l.endswith('3648b.dat') else l for l in parts['cam']]
 for k in ['liftMotor','pinion']:
  for i,l in enumerate(parts[k]):
   if not l.startswith('1 '):continue
   a=l.split();a[2]=str(int(a[2])-20);parts[k][i]=' '.join(a)
 # Shared aligned 1x6 perforated block supports the motor pins at 20 and 60,
 # input shaft at 40, crankshaft at 100. Six load piers above half-stud jumpers.
 for k in ['journal','saddle']:parts[k]=[l for l in parts[k] if not l.startswith('1 ')]
 for x,z,n in [(100,-180,4),(100,-100,4),(100,100,4),(100,180,4),(40,-220,2),(60,-260,6)]:
  for i in range(n):put('journal','3794b',72,x+20*i-10*(n-1),420,z,Z)
  for y in range(396,275,-24):put('journal',{2:3004,4:3010,6:3009}[n],72,x,y,z)
  put('journal',{2:3700,4:3701,6:3894}[n],71,x,252,z)
  put('journal',{2:'3023b',4:3710,6:3666}[n],1,x,244,z)
  put('journal',{2:'3069b',4:2431,6:6636}[n],14,x,236,z)
 # Woven seat, bed stud centers at 10 mod 20 along X and Z.
 for y in [404,356,308]:
  for x in [10,30,50,70]:put('saddle',3009,1,x,y,-340,Z)
 for y in [380,332]:
  for z in range(-390,-279,20):put('saddle',3010,72,40,y,z)
 put('saddle',3032,1,40,300,-340,Z)
 for x in [10,30,50,70]:put('saddle',6636,71,x,292,-340,Z)
 # Cross-ties exactly straddle odd rails. The 53.3 g ballast is centered.
 for x in [60,100,140]:
  put('odd',3034,71,x,280,0,Z)
  if x==100:put('odd','73090b',0,x,288,0,Z)
  else:
   for y in [288,312]:put('odd',3007,72,x,y,0,Z)
 for k,dx,dz in [('pickup',10,10),('liftHub',-10,0)]:
  assert np.allclose(fr[k][0],0) and np.allclose(fr[k][1],I)
  for i,l in enumerate(parts[k]):
   if not l.startswith('1 '):continue
   q=l.split();q[2]=str(int(q[2])+dx);q[4]=str(int(q[4])+dz);parts[k][i]=' '.join(q)
 idx=next(i for i,l in enumerate(parts['flex']) if l.startswith('3 '))
 parts['flex'][idx:idx+640]=lead()
 parts['flex'][idx+640:idx+1280]=lead(PICKUP)
 return parts,fr
