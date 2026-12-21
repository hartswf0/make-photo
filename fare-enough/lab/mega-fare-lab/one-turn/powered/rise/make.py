import os,sys,math,json,csv
from collections import defaultdict,Counter
from pathlib import Path
import numpy as np
sys.path.insert(0,'release')
import gates
I=np.eye(3)
Z=np.array([[0,0,-1],[0,1,0],[1,0,0]])
def rot(deg,axis=2):
 a=math.radians(deg);c=math.cos(a);s=math.sin(a);m=I.copy()
 i,j=(axis+1)%3,(axis+2)%3
 m[i,i]=m[j,j]=c;m[j,i]=s;m[i,j]=-s
 return m
def line(p,c,t,m=I):
 assert abs(np.linalg.det(m)-1)<1e-5
 return '1 '+str(c)+' '+' '.join(f'{x:.8g}' for x in [*t,*m.flatten()])+' '+p
groups=defaultdict(list)
frames={}
def put(g,p,c,x,y,z,m=I):groups[g].append(line(str(p)+'.dat',c,[x,y,z],m))
def frame(k,t,m=I):frames[k]=(np.array(t),m)
pl={1:3024,2:'3023b',3:3623,4:3710,6:3666,8:3460,10:4477,12:60479}
br={1:3005,2:3004,3:3622,4:3010,6:3009,8:3008,10:6111}
ti={1:'3070b',2:'3069b',3:63864,4:2431,6:6636,8:4162}
def strip(g,x,y,z,n,c,kind=pl,r=False,flip=False):
 seg=[]
 while n:
  j=max(w for w in kind if w<=n);seg.append(j);n-=j
 for j in seg[::-1] if flip else seg:
  put(g,kind[j],c,x+(0 if r else (j-1)*10),y,z+((j-1)*10 if r else 0),Z if r else I)
  if r:z+=20*j
  else:x+=20*j
def column(g,x,z,start,end,n=1,c=1,r=False,fast=False):
 assert (start-end)%8==0 and start>=end,(g,start,end)
 while start>end:
  if fast and start-end>=120 and n in (1,2):
   start-=120; put(g,'2453b' if n==1 else '2454b',c,x+(10 if n==2 and not r else 0),start,z+(10 if n==2 and r else 0),Z if r else I);continue
  h=24 if start-end>=24 else 8;start-=h
  strip(g,x,start,z,n,c,br if h==24 else pl,r,bool((start//24)%2))
# Copy the previous model's deck, bridge, walls and cup. Their local coordinates stay intact.
for row in Path('../field/riser/Rise.mpd').read_text().splitlines():
 a=row.split()
 if row.startswith('0 FILE'):k=a[2][:-4]
 if not row.startswith('1 '):continue
 if k=='Rise':
  name=a[-1][:-4];frame(name,list(map(float,a[2:5])),np.array(a[5:14],float).reshape(3,3))
 elif k in ['deck','rear','side1','side-1','bridge','cup']:groups[k].append(row)
frame('bridge',[210,-280,0]);frame('cup',[250,20,560])
# Tilted structural chassis, 60 by 60, overlapping 6x12 plates.
for row in range(10):
 for j in range(5):
  put('bed',3028,72,-520+240*j,436,-380+120*row)
  put('bed',3028,1,-580+120*row,428,-320+240*j,Z)
# Tie the 12-stud seams on both axes.
for x in [-400,-160,80,320]:
 for z in [-200,40,280,520]:put('bed',3031,72,x,444,z)
# Transverse load trestles. Hinges float relative to each other in X on a level bench.
for i,x in enumerate([-540,460]):
 k='leg'+str(i)
 for z in [-320,60,460]:
  for y in [444,452]:put('bed',3710,71,x,y,z)
  put('bed',3701,71,x,460,z)
  put('bed',3706,0,x,470,z,Z)
  for t in [-1,1]:
   put('bed',3713,4,x,470,z+t*40)
 frame(k,[x,470,0],rot(-12))
 for z in [-320,60,460]:
  for t in [-1,1]:
   put(k,3701,71,0,-10,z+20*t)
   column(k,-30,z+20*t,278-208*i,14,4,72)
  for y in [278-208*i,286-208*i]:
   for xx in [-20,20]:put(k,3034,1,xx,y,z,Z)
# 5 treads. Short faces terminate in load posts on front and back rails.
for j in range(5):
 k='tread'+str(j);x=20+40*j;c=14 if j%2==0 else 1;y=-56*j-(80 if j%2 else 0)
 frame(k,[0,0,0]);rail=70 if j%2 else 130
 for z in [-120,-40,40,120]:put(k,87079,c,x,y,z,Z)
 for z in [-80,80]:put(k,3034,c,x,y+8,z,Z)
 for z,w in [(-140,3022),(-60,3795),(60,3795),(140,3022)]:put(k,w,c,x,y+16,z,Z)
 for z in [-80,80]:put(k,3034,c,x,y+24,z,Z)
 for row in range(5):
  z=-160
  for n in ([10,3,3] if row%2 else [3,3,10]):
   put(k,3006 if n==10 else 3002,c,x,y+32+row*24,z+10*n,Z);z+=20*n
 # Bottom at y + 152. Two studs in X per sliding leg.
 for z in [-rail,rail]:
  column(k,x-10,z,248-(80 if j%2 else 0),y+152,2,c,fast=True)
# Four parallel Scotch yokes, two opposed pairs. 60 LDU followers in 64 LDU slots.
for i,z in enumerate([-130,-70,70,130]):
 high=abs(z)==70; g='odd' if high else 'even';c=1 if high else 14
 d=-80 if high else 0
 for y in [248,256,264,344,352]:strip(g,-10,y+d,z,12,c)
 for x in [-10,210]:
  column(g,x,z,344+d,272+d,1,c)
 strip(g,10,336+d,z,10,71,ti)
 # each eccentric carried between paired thin arms
 q=rot(180 if high else 0)
 for off in [-15,15]:
  put('cam',6632,4,100,262,z+off,q@np.array([[1,0,0],[0,0,1],[0,-1,0]]))
 put('cam',3704,0,100,302+d,z,Z)
 for off in [-5,5]:put('cam','4185b',71,100,302+d,z+off)
 # sliding guide channels at the end posts
 for x in [-31,231]:
  column('ways',x,z,428,108,1,72,fast=True)
for z in [-100,100]:put('cam',3704,0,100,262,z,Z)
put('cam',3706,0,100,262,0,Z)
put('cam',3706,0,100,262,-200,Z)
put('cam',32073,0,100,262,190,Z)
def journal(x,z,n=2):
 g='journal';column(g,x-(n-1)*10,z,428,276,n,72)
 put(g,3701 if n==4 else 3894 if n==6 else 3700,71,x,252,z)
 strip(g,x-(n-1)*10,244,z,n,1)
 strip(g,x-(n-1)*10,236,z,n,14,ti)
for z in [-180,-100,100,180]:journal(100,z,4)
journal(60,-220)
journal(80,-260,6)
for z in [-160,-200,-220,160,200]:
 put('cam',3713,4,100,262,z)
put('cam','3648b',14,100,262,-240)
# 3:1 input. Motor's socket faces +Z, seated at Z=-270.
put('liftMotor',21980,71,60,236,-290,Z@Z)
for x in [40,80]:put('liftMotor',2780,0,x,262,-270,Z)
for x in [40,60,80]:
 column('saddle',x,-380,428,300,6,1,True)
 strip('saddle',x,292,-380,6,71,ti,True)
for p,c,z in [(32073,0,-240),(3647,71,-240),(3713,4,-200)]:
 put('pinion',p,c,60,262,z,rot(22.5)@(Z if p==32073 else I))
# Optical phase mark, one flag per revolution, an independently mounted read head.
put('cam',6632,15,100,262,215,np.array([[0,0,1],[1,0,0],[0,1,0]]))
put('cam',3713,4,100,262,230)
put('cam',3704,0,140,262,215,Z)
put('cam','32123b',14,140,262,205)
put('cam','32123b',14,140,262,225)
put('pickup',26912,15,130,236,290)
for z in [270,310]:
 for j in range(6):put('pickup',3003,1,130,404-j*24,z)
put('liftHub',28738,15,-90,332,60)
for x in [-110,-70]:put('liftHub','23816a',47,x,342,-20)
# Posts supporting the hopper, working level bridge, side screens and tray.
for k in ['rear','side-1','side1']:frames[k][0][1]+=4
for x in [-590,-430,-270,-110,10,170]:
 for z in [-171,171]:
  # feet stand on the continuous side beams below the chamber
  column('walls',x,z,428,84,2 if x<160 else 1,1,fast=True)
for z in [-171,171]:
 for j in range(4):
  strip('walls',-590+j*200,76,z,10,72)
# Deck fastening faces sit 24 LDU below tilted tiles. Use short cradles on a level chassis.
for i,x in enumerate([-549,-340,-160]):
 y=math.ceil(.29-(x-20+2.75)*math.tan(math.radians(6))+24/math.cos(math.radians(6)))
 for z in [-130,130]:
  n=round((428-y)/8);x=17.25-(428-n*8-24/math.cos(math.radians(6))-.29)/math.tan(math.radians(6))
  column('deckStays',x-10,z,428,428-8*n+8,2,72,fast=True)
  strip('deckStays',x-10,428-8*n,z,2,14,ti)
for z in [-150,-30,90,150]:column('rearMount',-610,z,428,76,1,1,fast=True)
# Bridge supports and underdeck frame.
for z in [-150,-110,-30,30,110,150]:
 column('bridgeLegs',210,z,428,-252,1,72,fast=True)
# Catch floor is 44 LDU above the nominal zero in local down coordinates.
for z in [410,550,710]:
 for x in [170,310]:column('trayLegs',x,z,428,44,2,1,fast=True)
# Local cartridge frame
a=rot(-12,0);t=np.array([250,-280,-160])
modules,spec=gates.build()
for key,ls in modules.items():groups[key]=ls;frame(key,t,a)
# Long ribs under inclined lane, two rows under both rack decks.
for x,zset in [(260,[-130,0,140,265,350]),(390,[110,220,320,410])]:
 for z in zset:
  bottom=-280+24/math.cos(math.radians(12))+(z+160)*math.tan(math.radians(12))
  if z>=380 and x<370:continue
  n=round((428-bottom-2.13)/8);z=(428-8*n+280-24/math.cos(math.radians(12)))/math.tan(math.radians(12))-170
  column('laneLegs',x,z,428,428-n*8+8,2,1,fast=True)
  strip('laneLegs',x,428-n*8,z,2,14,ti)
# handoff for the animation
routes=[[ [60,235,-388],[60,229,-412],[-24,233,-425],[-98,280,-346],[-111,314,-218],[-110,342,-39] ],
[[130,244,326],[130,240,348],[-46,256,274],[-61,277,151],[-66,294,23],[-72,315,-57],[-70,342,-39]]]
for route in spec['routes']:routes.append([(t+a@np.array(x)).tolist() for x in route])
motion=dict(moving={'cam':dict(pivot=[100,262,0],axis=[0,0,1],ratio=1),'pinion':dict(pivot=[60,262,0],axis=[0,0,1],ratio=-3)},release=spec,routes=routes)
lines=['0 FILE Rise-Bench.ldr','0 Rise / dual yoke 300','0 Name: Rise-Bench.ldr','0 Author: One Turn']
bill=Counter()
for k in groups:lines.extend([line(k+'.ldr',16,*frames.get(k,([0,0,0],I))),'0 STEP'])
for k,ls in groups.items():
 lines+=['0 FILE '+k+'.ldr','0 '+k,'0 Name: '+k+'.ldr','0 Author: One Turn']+ls
 for row in ls:
  if row.startswith('1 '):bill[k,row.split()[-1],row.split()[1]]+=1
Path('rise/Rise-Bench.mpd').write_text('\n'.join(lines+['0 NOFILE','']))
motion['parts']=sum(bill.values());Path('rise/motion.json').write_text(json.dumps(motion,indent=2))
with open('rise/Rise-Bench.csv','w') as o:
 w=csv.writer(o);w.writerow(['module','part','color','quantity'])
 for (k,p,c),v in sorted(bill.items()):w.writerow([k,p,c,v])
print(motion['parts'],len(groups))
