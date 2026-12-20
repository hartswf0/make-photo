"""Build stud-aligned LDraw models. Coordinates x=right z=front in studs, h=up in plates."""
import json,collections,sys,csv,itertools,math,re
from pathlib import Path
from geo import *
I='1 0 0 0 1 0 0 0 1'
R='0 0 -1 0 1 0 1 0 0'
M='-1 0 0 0 1 0 0 0 -1'
J='0 0 1 0 1 0 -1 0 0'
palette=[I,R,M,J]
pieces=set()
plates={1:3024,2:'3023b',3:3623,4:3710,6:3666,8:3460,10:4477,12:60479}
bricks={1:3005,2:3004,3:3622,4:3010,6:3009,8:3008,10:6111}
tiles={1:'3070b',2:'3069b',3:63864,4:2431,6:6636,8:4162}
def line(s,id,c,x,y,z,m=I):
 assert abs(np.linalg.det(np.fromstring(m,sep=' ').reshape(3,3))-1)<1.e-5
 parts[s].append(f'1 {c} {x:g} {y:g} {z:g} {m} {id}.dat')
def grid(s,id,c,x,z,h,m=I):line(s,id,c,x*20,-h*8,z*20,m)
def rail(s,x,z,h,w,c,k=plates,along=False):
 while w:
  n=max(i for i in k if i<=w)
  grid(s,k[n],c,x if along else x+(n-1)/2,z+(n-1)/2 if along else z,h,R if along else I)
  if along:z+=n
  else:x+=n
  w-=n
def tower(s,x,z,start,end,c,double=False):
 while end>start:
  gap=end-start
  if gap>=15:start+=15;grid(s,'2454b' if double else '2453b',c,x+.5*double,z,start)
  elif gap>=3:start+=3;grid(s,3004 if double else 3005,c,x+.5*double,z,start)
  else:start+=1;grid(s,'3023b' if double else 3024,c,x+.5*double,z,start)
def turn(x,z,k):
 for j in range(k):x,z=-z,x
 return x,z
def side(s,id,c,x,z,h,k,idx=0):grid(s,id,c,*turn(x,z,k),h,palette[(k+idx)%4])
def ring(s,r,h,c,k=plates):
 for i in range(4):
  x=-r
  while x<r:
   n=max(n for n in k if n<=r-x);side(s,k[n],c,x+(n-1)/2,r,h,i);x+=n
def root():
 # Base plate upper layer at -26, with crossed seams.
 for x in [-9.5,-3.5,2.5,8.5]:
  for zz in [-5.5,10.5]:grid('plinth',3027,72,x,zz,-27,R)
 for zz in [-10.5,-4.5,1.5,7.5,13.5]:
  for x in [-6.5,5.5]:grid('plinth',3028,71,x,zz,-26)
 for x in [-6.5,5.5]:grid('plinth',2445,71,x,17.5,-26)
 # hub, seated on tiled ledge
 for zz in range(-13,-4):rail('plinth',-4,zz,-25,9,72,tiles)
 line('power',22127,71,0,150,-180)
 for x in [-11,10]:
  for zz in [-9,9]:
   tower('frame',x,zz,-26,4,navy,True)
   tower('frame',x,zz,4,7,accent,True)
   tower('frame',x,zz,7,34,navy,True)
   tower('frame',x,zz,34,40,accent,True)
 for zz in (-9,9):rail('frame',-11,zz,41,23,navy)
 ring('frame',9,40,navy)
 # independent catch box at the foot of the outlet
 for i in range(-1,2):
  rail('cup',outx+i,outz-2,-25,8,15,tiles,True)
 for x in [outx-2,outx+2]:
  for h in [-23,-20]:
   rail('cup',x,outz-3,h,10,navy if h==-23 else accent,bricks,True)
  rail('cup',x,outz-3,-19,10,accent,tiles,True)
 for zz in [outz-3,outz+6]:
  for h in [-23,-20]:
   rail('cup',outx-1,zz,h,3,47 if zz>0 else navy,bricks)
  rail('cup',outx-1,zz,-19,3,accent,tiles)
def hopper():
 # Square throat and 7 layers of 45 degree slopes, including true concave corners.
 for r in range(2,9):
  h=18+3*(r-1)
  for i in range(4):
   x=1-r
   while x<r:
    n=min(4,r-x)
    side('funnel',{4:3037,3:3038,2:3039,1:'3040b'}[n],15 if r%2 else 71,x+(n-1)/2,r+1,h,i)
    x+=n
   side('funnel',3046,15 if r%2 else 71,-r-1,r+1,h,i)
 # Bridge the corner seams on top of the slope ring.
 for x in [-9,9]:rail('rim',x,-8,41,17,accent,plates,True)
 for band in range(2):
  h=56+band*15
  for k in range(4):
   for x in [-5.5,5.5]:side('glass',59349,47,x,9,h,k,2)
   for x in [-2,-1,0,1,2]:side('glass','2453b',47,x,9,h,k)
   side('rim','2453b',navy,-9,9,h,k)
 ring('crown',9,72,navy)
 for i in range(4):
  for x in [-6.5,-.5,5.5]:side('crown',3666,accent,x,9,73,i)

  for x in [-8.5,-5.5,-1.5,2.5,6]:side('crown', { -8.5:'3069b',-5.5:2431,-1.5:2431,2.5:2431,6:63864}[x],navy,x,9,74,i)
  side('crown',6141,15,8,9,74,i)
def neck():
 # 3x3 feed well. Front, back and right sit on the cassette cover.
 for h in [12,15,18]:
  for zz in [-2,2]:rail('neck',-1,zz,h,4,47,bricks)
  rail('neck',2,-1,h,3,47,bricks,True)
 if key in ['S1','D6']:
  rail('neck',-2,-2,17,5,71,plates,True)
  rail('neck',-2,-2,18,5,71,plates,True)
 else:
  for h in [12,15,18]:rail('neck',-2,-2,h,5,47,bricks,True)
def drawer():
 src=Path('../build/'+('Load' if key=='S1' else 'D6')+'.mpd').read_text()
 for row in src.splitlines():
  if row.startswith('0 FILE '):name=row.split()[-1].split('.')[0]
  if row.startswith('1 ') and row.endswith('.dat'):
   if name=='crank' and row.endswith('3713.dat'):name2='crank'
   else:name2=name
   parts[name2].append(row)
 # End pillars below rail edges, shaft plugs into the +Z facing housing
 for x in [-11,9]:
  for zz in [-3,3]:tower('feet',x,zz,-26,-3,navy,x<0)
 for zz in [11,17]:
  for x in [-8,-6]:tower('mount',x,zz,-26,-3,72)
  rail('mount',-8,zz,-2,3,accent,tiles)
 line('drive',22169,71,-140,-24,220)
 # The original tower travels up to the left lip. Keep all housing below the bridge.
def gates():
 # 3 stud travel. Each rack sits outside the stock channel.
 for x in [-3,3]:
  for zz in [-3,3]:tower('feet',x,zz,-26,7,navy)
 for zz in [-2,2]:
  for h in [-1,2,5,7]:rail('guide',-4,zz,h,9,71,plates if h==7 else bricks)
  rail('guide',-4,zz,6,9,71)
 for h in [8,9]:
  for zz in [-3,-2,2,3]:rail('cover',-3,zz,h,7,15)
  for x in [-2,2,3]:rail('cover',x,-1,h,3,15,plates,True)
 for x in [-2,2]:
  grid('guide',3622,47,x,0,3,R)
  rail('guide',x,-1,4,3,47,plates,True)
  rail('guide',x,-1,5,3,47,tiles,True)
 for tag,sign,start,h,c in [('lower',1,-1,0,4),('upper',-1,-13,7,1)]:
  for zz in [-1,0,1]:
   rail(tag,start,zz,h-1,12,c)
  for x in range(start,start+12,4):
   grid(tag,26603 if x==start+(0 if sign==1 else 8) else 3021,c,x+.5,0,h,R)
   grid(tag,26603 if x==start+(0 if sign==1 else 8) else 3021,c,x+2.5,0,h,R)
  # pinion axis at x= +/-7.5 studs. Top plate terminates in the rack.
  # full extension moves toward +X, adjust rack home accordingly
  for x in ([4.5,8.5] if sign==1 else [-12.5,-8.5]):
   grid(tag,3743,14,x,0,h+1)
  # rack pitch line 2 LDU below its datum
  sx=sign*150;sy=-8*(h+1)-28
  line('pin'+tag,'3648b',14,sx,sy,0)
  line('pin'+tag,3705,0,sx,sy,-30,R)
  line('drive',22169,71,sx,sy,-60,M)
  # motor mounting struts at rear
  for zz in [-7,-4]:
   for xx in [-1,1]:
    tower('mount',int(sx/20+xx*.5),zz,-26,h-2,72)
    grid('mount','3070b',71,int(sx/20+xx*.5),zz,h-1)
 for zz in [-1,0,1]:

  for x in [-10,2]:
   rail('guide',x,zz,-3,8,71)
   rail('guide',x,zz,-2,8,71,tiles)
def rotor():
 # Through-pocket rotor about (3.5, .5), 180 degrees per vend.
 for x in (-3,10):
  for zz in [-6,7]:
   if zz==-6 and x==-3:zz=-4
   if zz==7 and x==10:zz=8
   tower('feet',x,zz,-26,-3,navy)
   tower('feet',x,zz,0,7,navy)
 for h in [-2,-1,0,8,9]:
  for zz in range(-6,8):
   if h>0: pairs=[(-3,2),(2,9)] if abs(zz)<=1 else [(-3,14)]
   else:
    gaps=set()
    if abs(zz-1)<=1:gaps.update([6,7,8])
    if zz in [0,1]:gaps.update([3,4])
    pairs=[];x=-3
    while x<=10:
     if x in gaps:x+=1;continue
     y=x
     while y<=10 and y not in gaps:y+=1
     pairs.append((x,y-x));x=y
   for x,n in pairs:rail('cover' if h>0 else 'runway',x,zz,h,n,15 if h>0 else 71,tiles if h==0 else plates)
 # axle clear at x3..4 z0..1 through the bottom plate
 for h in range(1,7):
  if h<6:grid('rotor','4032a',14,3.5,.5,h)
  else:grid('rotor',87079,14,3.5,.5,h)
  for zz in range(-2,4):
   x=-2
   while x<=9:
    def hole(x,z):return ((x in ([3,4] if h<6 else [2,3,4,5]) and z in [0,1]) or (abs(x)<=1 and abs(z)<=1) or (abs(x-7)<=1 and abs(z-1)<=1))
    if hole(x,zz):x+=1;continue
    n=1
    while x+n<=9 and not hole(x+n,zz):n+=1
    if h%2 or h==6:rail('rotor',x,zz,h,n,4 if h%2 else 14,tiles if h==6 else plates)
    x+=n
  if h in (2,4):
   for x in range(-2,10):
    zz=-2
    while zz<=3:
     if hole(x,zz):zz+=1;continue
     n=1
     while zz+n<=3 and not hole(x,zz+n):n+=1
     rail('rotor',x,zz,h,n,14,plates,True);zz+=n
 line('rotor',3705,0,70,1,10,'0 1 0 -1 0 0 0 0 1')
 line('drive',22169,71,70,34,10,'1 0 0 0 0 1 0 -1 0')
 for x in [3,4]:tower('mount',x,0,-26,-23,71)
def save():
 out=['0 FILE '+key+'.ldr','0 One Turn / '+key,'0 Name: '+key+'.ldr','0 Author: One Turn']
 for s in parts:out+=['1 16 0 0 0 '+I+' '+s+'.ldr','0 STEP']
 rows=[]
 for s,lines in parts.items():
  out+=['0 FILE '+s+'.ldr','0 '+s.title(),'0 Name: '+s+'.ldr','0 Author: One Turn']+lines
  for l in lines:
   a=l.split();assert len(a)==15
   pieces.add(a[-1]);rows.append((s,a[-1],a[1]))
 Path(key+'.mpd').write_text('\n'.join(out+['0 NOFILE','']))
 print(key,len(rows),len(set(r[1] for r in rows)))
 with open(key+'.csv','w') as o:
  w=csv.writer(o);w.writerow(['module','part','colour','quantity','title'])
  for (s,f,c),n in sorted(collections.Counter(rows).items()):w.writerow([s,f,c,n,read(path(f)).splitlines()[0][2:]])
for key,navy,accent,outx,outz in [('S1',1,14,6,0),('D6',4,15,6,0),('G',10,14,0,0),('R',25,1,8,1)]:
 parts=collections.defaultdict(list)
 root()
 if key in ['S1','D6']:drawer()
 elif key=='G':gates()
 else:rotor()
 neck();hopper();save()
pack={}
def collect(f):
 k=f.replace('\\','/').lower()
 if k.startswith('s/'):k='parts/'+k
 elif k.startswith('48/'):k='p/'+k
 if k in pack:return
 a=pack[k]=read(path(f))
 for l in a.splitlines():
  if l.startswith('1 '):collect(l.split()[-1])
for f in sorted(pieces):collect(f)
Path('library.json').write_text(json.dumps(pack,ensure_ascii=False,separators=(',',':')))
for f in ['CAreadme.txt','CAlicense.txt','CAlicense4.txt','LDConfig.ldr']:Path(f).write_text(read(f))
print(len(pack),'dependencies')
