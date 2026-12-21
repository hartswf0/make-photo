import os,sys,csv,collections,math,json
from pathlib import Path
if 'LDRAW_ZIP' not in os.environ:
 for src in ['complete.zip','../complete.zip','/tmp/bricks/complete.zip']:
  if Path(src).is_file():os.environ['LDRAW_ZIP']=src;break
sys.path.insert(0,'..' if Path('../geo.py').is_file() else '../../stand')
from geo import *
I=np.eye(3);Z=np.array([[0,0,-1],[0,1,0],[1,0,0]]);M=np.array([[1,0,0],[0,0,1],[0,-1,0]])
parts=collections.defaultdict(list)
def put(k,p,c,x,y,z,m=I):
 parts[k].append((str(p)+'.dat',c,np.array([x,y,z],float),m))
def ry(deg):
 a=math.radians(deg);c,s=math.cos(a),math.sin(a)
 return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def plate(k,p,c,x,y,z,v=False):put(k,p,c,x*20,y,z*20,Z if v else I)
P=[(16,6,3027),(12,6,3028),(8,4,3035),(12,2,2445),(10,2,3832),(8,2,3034),(6,2,3795),(3,2,3021),(2,2,3022),(12,1,60479),(10,1,4477),(8,1,3460),(6,1,3666),(4,1,3710),(3,1,3623),(2,1,'3023b'),(1,1,3024)]
T=[(4,2,87079),(3,2,26603),(8,1,4162),(6,1,6636),(4,1,2431),(3,1,63864),(2,1,'3069b'),(1,1,'3070b')]
B=[(10,2,3006),(4,2,3001),(3,2,3002),(2,2,3003),(10,1,6111),(8,1,3008),(6,1,3009),(4,1,3010),(3,1,3622),(2,1,3004),(1,1,3005)]
def fill(k,c,y,points,lib,order=0):
 cells=set(points)
 d=-1 if order%4>=2 else 1
 for x,z in sorted(cells,key=lambda q:(q[1],q[0]) if order%2 else q,reverse=d<0):
  if (x,z) not in cells:continue
  for a,b,p in lib:
   for flip in [order%2,1-order%2]:
    u,v=(b,a) if flip else (a,b)
    keys={(x+d*i,z+d*j) for i in range(u) for j in range(v)}
    if keys<=cells:break
   else:continue
   cells-=keys
   X,L=x+d*(u-1)/2,z+d*(v-1)/2
   plate(k,p,c(X,L) if callable(c) else c,X,y,L,flip)
   break
 assert not cells
def rect(x,z,w,h):return {(x+i,z+j) for i in range(w) for j in range(h)}
def stack(k,x,z,w,h,a,b,c=1):
 while a<b:
  t=24 if a+24<=b else 8
  fill(k,c,a,rect(x,z,w,h),B if t==24 else P,a//8);a+=t
 assert a==b
# Retain the dimensions of the tested 24 pockets, shelf and receiver.
pockets=[(-round(19*math.sin(i*math.pi/12)),-round(19*math.cos(i*math.pi/12))) for i in range(24)]
disc={(x,z) for x in range(-22,23) for z in range(-22,23) if math.hypot(x,z)<22.75 and not any(abs(u-x)<=1 and abs(v-z)<=1 for u,v in pockets)}
bed=rect(-24.5,-24.5,50,50)-rect(-1.5,-20.5,4,4)
posts=set()
for i in [-1,1]:
 for j in [-4,-2,0,2,4]:
  posts.add((i*24,j))
 for j in [-4,4]:
  posts.add((j,i*24))
for idx,y in enumerate([16,8,0]):
 cells=bed-rect(-1.5,-.5,4,2)
 if y:
  plate('bed','3709b',71,0,y,0)
 else:
  plate('bed',15535,71,0,y,0)
  for q in [-1.5,1.5]:plate('bed','3069b',71,q,y,0,True)
  for x,z in sorted(posts):
   cells-=rect(x-.5,z-.5,2,2);plate('bed',87580,71,x,0,z)
 fill('bed',72 if y else lambda x,z:4 if abs(x)<5 and abs(z+19)<4 else 71,y,cells,P if y else T,idx)
# 1 LDU sliding clearance. Keyed centre is bridged to two opposed jumpers.
for i,y in enumerate([-9,-17,-25,-33]):
 cells=disc-(rect(-1,-1,3,3) if i==0 else rect(-3,-1,7,3))
 fill('wheel',1 if i<3 else lambda x,z:14 if math.hypot(x,z)>16 else (15 if 0<=x<=5 and z<-1 else 1),y,cells,P if i<3 else T,i)
 if i<2:plate('wheel','4032a',4,0,y,0)
 if i==1:
  for k in [-1,1]:plate('wheel',87580,14,k*2.5,y,k*.5)
 if i==2:plate('wheel',32001,14,0,y,0)
 if i==3:
  for k in [-1,1]:plate('wheel',26603,4,k*1.5,y,0)
for x,z in sorted(posts):
 stack('uprights',x,z,1,1,-40,0,1)
wall={(x,z) for x in range(-24,25) for z in range(-24,25) if 21<=math.hypot(x,z)<23}
for i in range(20):
 cells=wall.copy() if i<16 else {(x,z)for x in range(-24,25) for z in range(-24,25) if math.hypot(x,z)>=21}
 if i==0:
  for x,z in sorted(posts):
   if abs(x)==24:
    plate('wall',3010,1,x*.9375,-64,z)
    cells-={(x*k/24,z)for k in [21,22]}
   else:
    plate('wall',3010,1,x,-64,z*.9375,True)
    cells-={(x,z*k/24)for k in [21,22]}
 fill('wall',1 if i in (0,19) else 47,-64-i*24,cells,B,i)
for l in Path('../../field/brick/rotor.mpd').read_text().split('0 FILE cup.ldr')[1].splitlines():
 if l.startswith('1 '):
  q=l.split();put('cup',q[-1][:-4],int(q[1]),*map(float,q[2:5]),np.array(q[5:14],float).reshape(3,3))
plate('bed',3034,72,-14,24,24)
for x in [-3,3]:
 plate('cup',3028,4,x,224,-18,True)
parts['cup']=[r for r in parts['cup'] if r[2][1]!=200]
cupfloor=rect(-5.5,-24.5,12,18)
inside=rect(-4.5,-23.5,10,16)
fill('cup',4,200,cupfloor-inside,P)
fill('cup',15,200,inside,T)
# Axial journals and open-sided reduction cage.
for y in [24,32,40]:
 put('bearing',3738,71,-60,y,0)
for x in [-7.5,-6.5,-1.5,-.5,.5,1.5]:
 for z in [-4.5,3.5]:stack('braces',x,z,1,2,24,120,72)
# Frame seats on the bed and hangs the three journal strips clear of both gears.
for z in [-1,1]:
 for x in [-7,-5,-3,-1,1,3]:plate('braces',3021,71,x,120,z*3.5,True)
 for x in [-6,-2,2]:plate('braces',3710,71,x,128,z*3.5)
for z in [-2,0,2]:
 put('bearing',3738,1,-100,128,20*z)
 put('bearing',32001,1,40,128,20*z)
for x in [-60,0,60]:put('bearing',32001,71,x,136,0,Z)
for y in [144,152]:put('bearing',3738,71,0,y,0)
for x in [-140,-100]:
 for z in [-40,40]:
  put('bearing',2444,71,x,136,z)
  put('mount',2780,0,x,155,z,M@Z)
 put('mount',32316,4,x,165,0)
 put('mount',2780,0,x,175,0,M@Z)
put('motor',21980,71,-120,195,26,M)
# Paired 8:40 meshes in separate planes.
for name,x,shaft,center,phase,extra in [
 ('drive',-120,3707,115,0,[(3647,103,71),(3713,70,4)]),
 ('compound',-60,3707,104,22.5,[(3647,63,71),(3713,83,71),(3649,103,14),(3713,170,4)]),
 ('wheel',0,3737,83,0,[(3649,63,14),(3713,83,71),(3713,170,4)])]:
 a=ry(phase)@M
 put(name,shaft,0,x,center,0,a@Z)
 for p,y,c in extra:put(name,p,c,x,y,0,a)
# Box beams under the table and crossed foundations.
for x in [-21.5,-10.5,9.5,20.5]:
 for z in [-21.5,-10.5,8.5,19.5]:stack('legs',x,z,2,4,24,304,1)
def tie(k,z,y,i,c):
 if i!=1:fill(k,c,y,rect(-23.5,z,48,4),P,i)
 else:
  for x in [-23.5,-19.5,-11.5,-3.5,4.5,12.5,20.5]:fill(k,c,y,rect(x,z,4 if x in (-23.5,20.5) else 8,4),P,0)
for z in [-22.5,-9.5,8.5,20.5]:
 for i in range(3):tie('base',z,304+i*8,i,[14,72,1][i])
for x in [-22.5,-10.5,8.5,20.5]:
 for i in range(3):fill('base',72,328+i*8,rect(x,-22.5,3,47),P,i+1)
# Hingeless stand. 840 LDU between outer contact lines and 392 LDU rise.
for x in [-22.5,-10.5,8.5,20.5]:
 for z,end in [(-22.5,744),(19.5,352)]:
  if end>352:stack('legs',x,z,3,4,352,end,1)
# Extend the far-contact bar and shorten the near bar to two matching edges.
for i in range(3):
 for z,y in [(-22.5,744),(19.5,352)]:tie('foot',z,y+8*i,i,[72,1,14][i])
# Battery on studded cross slats beside the motor.
for i in range(3):fill('base',72,304+i*8,rect(-17.5,-5.5,8,14),P,i)
put('battery',28738,15,-280,208,40)
put('plug','23816a',47,-260,218,-40)
wire=[[-120,292,27],[-120,299,35],[-181,284,44],[-215,263,-35],[-221,230,-98],[-260,218,-99],[-260,218,-57]]
# Output
def ln(p,c,t,m):
 assert abs(np.linalg.det(m)-1)<1e-6
 return '1 '+str(c)+' '+' '.join(f'{v:.8g}' for v in [*t,*m.flatten()])+' '+p
rows=['0 FILE PoweredWheel.ldr','0 Relay / Powered 24','0 Name: PoweredWheel.ldr','0 Author: One Turn']
bill=collections.Counter()
for k in parts:rows.extend([ln(k+'.ldr',16,[0]*3,I),'0 STEP'])
for k,ps in parts.items():
 rows.extend(['0 FILE '+k+'.ldr','0 '+k,'0 Name: '+k+'.ldr','0 Author: One Turn'])
 for p,c,t,m in ps:
  rows.append(ln(p,c,t,m));bill[k,p,c]+=1
Path('Wheel.mpd').write_text('\n'.join(rows+['0 NOFILE','']))
with open('Wheel.csv','w') as f:
 w=csv.writer(f);w.writerow(['module','part','color','count','description'])
 for (k,p,c),v in sorted(bill.items()):w.writerow([k,p,c,v,read(path(p)).splitlines()[0][2:]])
motion={'units':'LDU','tilt':math.degrees(math.atan(7/15)),'moving':{k:dict(pivot=[x,0,0],axis=[0,1,0],ratio=r) for k,x,r in [('drive',-120,25),('compound',-60,-5),('wheel',0,1)]},'wire':wire,'parts':sum(bill.values())}
Path('motion.json').write_text(json.dumps(motion,indent=1))
print(sum(bill.values()))
