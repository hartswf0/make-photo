from geo import *
import collections,json,csv,math
from pathlib import Path
parts=collections.defaultdict(list)
I=np.eye(3);Z=np.array([[0,0,-1],[0,1,0],[1,0,0]])
def rot(deg):
 a=math.radians(deg); c,s=math.cos(a),math.sin(a)
 return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def put(k,p,c,x,y,z,m=I):
 parts[k].append([str(p)+'.dat',c,[x,y,z],m])
def tile(k,p,c,x,y,z,r=False):put(k,p,c,x*20,y,z*20,Z if r else I)
pl={1:3024,2:'3023b',3:3623,4:3710,6:3666,8:3460,10:4477,12:60479}
br={1:3005,2:3004,3:3622,4:3010,6:3009,8:3008,10:6111}
ti={1:'3070b',2:'3069b',3:63864,4:2431,6:6636,8:4162}
def line(k,c,x,y,z,n,r=0,ids=br):
 while n>0:
  u=max(v for v in ids if v<=n)
  tile(k,ids[u],c,x+(0 if r else (u-1)*.5),y,z+((u-1)*.5 if r else 0),r)
  x+=0 if r else u;z+=u if r else 0;n-=u
def stack(k,c,x,z,n,bottom,top,r=0):
 while bottom>top:
  h=24 if bottom-top>=24 else 8
  bottom-=h;line(k,c,x,bottom,z,n,r,br if h==24 else pl)
 assert bottom==top
nav=1; dark=72; gold=14;glass=47;red=4
# 24 by 24 studs. Offset seams in both directions.
for z in [-6.5,-.5,5.5,11.5]:
 for x in [-10.5,1.5]:tile('base',3028,72,x,182,z)
for x in [-13.5,-7.5,-1.5,4.5]:
 for z in [-6.5,2.5,11.5]:tile('base',3028 if z==2.5 else 3958,nav,x,174,z,True)
for z in [-6.5,-.5,5.5,11.5]:
 for x,n in ([-13.5,3036],[-3.5,3028],[4.5,3032]):
  if n==3036:tile('base',3036,dark,-12.5,166,z)
  if n==3028:tile('base',3028,dark,-2.5,166,z)
  if n==3032:tile('base',3032,dark,5.5,166,z,True)
# Tiled accessible pocket. A 4 x 9 well, open at the top in front.
for z in range(-7,2):line('catch',15,0,158,z,4,0,ti)
for z in [-8,2]: stack('catch',nav,0,z,4,166,94)
for x in [-1,4]:stack('catch',nav,x,-8,11,166,94,1)
for z in [-8,2]:line('catch',gold,-1,86,z,6,0,pl)
for x in [-1,4]:
 line('catch',gold,x,86,-7,6,1,ti)
 line('catch',gold,x,86,-1,3,1,pl)
# Solid left buttress below chamber.
for x in range(-4,-1):stack('foot',dark,x,-1,3,166,86,1)
for z in (-2,2):stack('foot',nav,-4,z,3,166,86)
# Front and rear tied shells. Rear wall doubles as an axle journal.
for z,name in [(-2,'window'),(2,'back')]:
 line(name,nav,-4,78,z,10,0,pl)
 for y in [54,30]:line(name,glass if z<0 else dark,-4,y,z,10)
 line(name,nav,-4,22,z,10,0,pl)
 line(name,dark,-4,14,z,10,0,pl)
 tile(name,6541,71,0,-10,z)
 for y in [-10,-18,-26]:
  kind=br if y==-10 else pl
  if z<0:
   line(name,nav,-4,y,z,1,0,kind);line(name,nav,-1,y,z,1,0,kind)
  else:line(name,nav,-4,y,z,4,0,kind)
  line(name,glass if z<0 else dark,1,y,z,4,0,kind)
  if y!=-10:line(name,nav,0,y,z,1,0,kind)
 for y in [-50,-74]:line(name,glass if z<0 else dark,-4,y,z,10)
for x in [-4,4]:
 stack('cheeks',nav if x<0 else gold,x,-1,3,86,-74,1)
# Tie tops of both side frames together.
for x in [-4,-3,-2,-1]:
 line('bridge',gold,x,-82,-2,5,1,pl)
 line('bridge',nav,x,-90,-2,5,1,ti)
# Square hopper, corners change hands on each course.
for i in range(24):
 y=-98-i*24
 for v in [-1,1]:
  line('tower',glass if v<0 else 71,1-i%2,y,v*2,3+2*(i%2))
  line('tower',nav if v<0 else gold,2+v*2,y,-2+i%2,5-2*(i%2),1)
for z in [-2,2]:line('rim',gold,0,-658,z,5,0,pl)
for x in [0,4]:line('rim',gold,x,-658,-1,3,1,pl)
for x in [0,4]:line('rim',red,x,-666,-2,5,1,ti)
for z in [-2,2]:line('rim',red,1,-666,z,3,0,ti)
# Sensor on a solid front plinth with the light path inside the window.
for z in [-5.5,-3.5]:
 for j in range(6):tile('scope',3003,nav,-2.5,142-24*j,z)
tile('scope',26912,15,-2.5,-26,-4.5,False)
parts['scope'][-1][-1]=Z@Z
# gearbox: open for inspection. Bearings use actual 6541 and 32000 round bores.
for z,x,n,holes in [(3,-4,6,[-3,0]),(5,-7,3,[-6]),(7,-7,6,[-7,-6,-5,-3])]:
 stack('bearing',dark,x,z,n,166,14)
 for j in range(x,x+n):
  if j==-6 and z==7:continue
  if j==-7 and z==7:tile('bearing',32000,71,-6.5,-10,z);continue
  tile('bearing',6541 if j in holes else 3005,71 if j in holes else nav,j,-10,z)
 line('bearing',nav,x,-18,z,n,0,pl)
 line('bearing',gold,x,-26,z,n,0,ti)
# Rigid links across gearbox below wheels, and two-spanning upper ties via second plates.
for z in [4,5,6]:stack('cradle',nav,-4,z,3,166,70)
for z in [4,6]:stack('cradle',dark,-7,z,3,166,70)
# Removable two-wall gearbox hood with lapped lid.
for x in [-8,4]:
 for j in range(10):line('guard',nav if j<3 else glass,x,142-j*24,3,6,1)
 line('guard',gold,x,-82,3,6,1,pl)
for z in range(3,9):
 line('guard',glass,-8,-90,z,10 if z%2 else 3,0,pl)
 line('guard',glass,2 if z%2 else -5,-90,z,3 if z%2 else 10,0,pl)
tile('guard',3028,glass,-2.5,-98,5.5)
line('guard',gold,4,-98,3,6,1,pl)
# Motor support. Pin pair attaches front casting to the last journal.
for j in range(5):
 for x in [-7,-6,-5]:line('saddle',nav,x,142-24*j,8,6,1)
for z in range(8,14):
 line('saddle',dark,-7,38,z,3,0,pl)
 line('saddle',71,-7,30,z,3,0,ti)
put('motor',21980,71,-120,-26,170)
for x in [-140,-100]:put('mount',2780,0,x,0,150,Z)
# Two-port battery hub on the common plinth.
put('battery',28738,15,-250,70,170)
for x in [-270,-230]:put('plug','23816a',47,x,80,90)
# 8:40 then 8:40. Intermediate phase is half an eight-tooth pitch.
for name,x,center,shaft,angle,components in [
 ('drive',-120,120,32073,0,[(3713,80,4),(3647,120,71)]),
 ('compound',-60,110,3706,22.5,[(3647,80,71),(3713,100,71),(3649,120,14),(3713,160,4)]),
 ('wheel',0,20,60485,0,[(3713,-60,4),('32123b',-25,14),('32123b',25,14),(3649,80,14),(3713,100,4)])]:
 m=rot(angle)
 put(name,shaft,0,x,0,center,m@Z)
 for p,z,c in components:put(name,p,c,x,0,z,m)
# Cross keyed paddles. Sleeve the tip axle up to the two adjacent faces.
for i in range(4):
 m=rot(i*90);xx,yy,_=m@[40,0,0]
 put('wheel',6632,15,0,0,10*i-15,m@np.array([[0,0,1],[1,0,0],[0,1,0]]))
 put('wheel',4519,71,xx,yy,0,m@Z)
 for j in range(4):
  if j!=i:put('wheel','32123b',14,xx,yy,10*j-15,m)
# Each submodel uses world coordinates, so rotation pivots are explicit in motion.json.
def ln(p,c,t,m):
 assert abs(np.linalg.det(m)-1)<1e-6
 return '1 '+str(c)+' '+' '.join(f'{v:.8g}' for v in [*t,*m.flatten()])+' '+p
root=['0 FILE Index.ldr','0 One Turn / Index bench','0 Name: Index.ldr','0 Author: One Turn']
bill=collections.Counter();lib={}
def collect(f):
 k=f.lower().replace('\\','/')
 if k.startswith('s/'):k='parts/'+k
 elif k.startswith(('48/',)):k='p/'+k
 if k in lib:return
 v=lib[k]=read(path(f))
 for l in v.splitlines():
  if l.startswith('1 '):collect(l.split()[-1])
for k in parts:root.extend([ln(k+'.ldr',16,[0]*3,I),'0 STEP'])
for k,ps in parts.items():
 root.extend(['0 FILE '+k+'.ldr','0 '+k,'0 Name: '+k+'.ldr','0 Author: One Turn'])
 for p,c,t,m in ps:
  bill[k,p,c]+=1;collect(p);root.append(ln(p,c,t,m))
Path('Index.mpd').write_text('\n'.join(root+['0 NOFILE','']))
with open('Index.csv','w') as o:
 w=csv.writer(o);w.writerow(['module','part','color','count','description'])
 for (k,p,c),v in sorted(bill.items()):w.writerow([k,p,c,v,lib[p].splitlines()[0][2:]])
Path('library.json').write_text(json.dumps(lib,ensure_ascii=False,separators=(',',':')))
print(len(parts),sum(bill.values()),len(lib))
