from measure import *
from pathlib import Path
import math,csv,json,os
from collections import Counter
I=np.eye(3);Z=rot(90,1)
brick={10:6111,8:3008,6:3009,4:3010,3:3622,2:3004,1:3005}
plate={12:60479,10:4477,8:3460,6:3666,4:3710,3:3623,2:'3023b',1:3024}
tile={8:4162,6:6636,4:2431,3:63864,2:'3069b',1:'3070b'}
wide={12:2445,8:3034,6:3795,4:3020,3:3021,2:3022,1:'3023b'}
def ln(p,c,t,m=I):return '1 '+str(c)+' '+' '.join('%g'%u if abs(u)<1e-9 else '%.9g'%u for u in np.r_[t,m.flatten()])+' '+str(p)
def put(k,p,c,x,y,z,m=I):
 parts.setdefault(k,[]).append(ln(str(p)+'.dat',c,[x,y,z],m))
def bar(k,c,x,y,z,n,kind=brick,along=False,flip=False):
 a=[]
 while n>0:
  u=max(i for i in kind if i<=n);a.append(u);n-=u
 for i in (a[::-1] if flip else a):
  put(k,kind[i],c,x+(0 if along else 10*i),y,z+(10*i if along else 0),Z if along else I)
  if along:z+=20*i
  else:x+=20*i
def panel(k,c,x,y,z,dx,dz,vertical=0):
 # Pack rectangular footprints with crossing seams.
 rects=[(16,6,3027),(12,6,3028),(8,6,3036),(8,4,3035),(6,4,3032),(4,4,3031)]+[(i,2,p) for i,p in wide.items() if i>=2]+[(i,1,p) for i,p in plate.items()]
 def pack(x,z,w,h):
  if w*h==0:return
  size,b,d,p,sw=max((b*d,b,d,p,sw)for i,j,p in rects for sw in (vertical,1-vertical) for b,d in [(j,i) if sw else (i,j)] if b<=w and d<=h and (sw==vertical or i==j or min(h,w)<6 or max(w,h)<12))
  put(k,p,c,x+b*10,y,z+d*10,Z if sw else I)
  if vertical:
   pack(x+b*20,z,w-b,h);pack(x,z+d*20,b,h-d)
  else:
   pack(x+b*20,z,w-b,d);pack(x,z+d*20,w,h-d)
 pack(x,z,dx,dz)
def stack(k,c,x,z,n,bottom,top,along=False):
 assert (bottom-top)%8==0
 while bottom>top:
  dy=24 if bottom-top>=24 else 8;bottom-=dy
  bar(k,c,x,bottom,z,n,brick if dy==24 else plate,along,(bottom//24)%2)
def edit(name,fn):
 out=[]
 for l in parts[name]:
  if not l.startswith('1 '):out.append(l);continue
  q=l.split();r=fn(q[14][:-4],int(q[1]),*map(float,q[2:5]),np.array(q[5:14],float).reshape(3,3))
  if r is not None:
   p,c,x,y,z,m=r;out.append(ln(str(p)+'.dat',c,[x,y,z],m))
 parts[name]=out
def build_rise(n):
 d=n*20
 # 2-layer tray on a gridded level foundation, no protruding legs.
 for k in ['rear','bed','leg0','leg1','rearMount','walls','deckStays','deck','side-1','side1']:parts.pop(k);fr.pop(k)
 def original(k):fr[k]=[np.zeros(3),I]
 original('bed')
 for i in (0,1,2):panel('bed',72 if i!=1 else 0,-d-40,428+8*i,-400,n+27,57,i%2)
 fr['deck']=[np.array([-2.75,.29,0]),rot(-6)]
 for z in range(-150,160,20):bar('deck',72,-d,16,z,n,plate)
 panel('deck',71,-d,8,-160,n,16,1)
 for z in range(-140,160,40):
  for x in range(-d,0,80):
   if x==-40:put('deck','3069b',15,x+20,0,z)
   else:put('deck',87079,15,x+40,0,z)
 # Rear returns and wraparound reinforced hopper.
 fr['rear']=[np.array([-d-11,4,0]),I]
 original('rearMount');original('walls');original('deckStays')
 for z in [-150,-30,90,150]:stack('rearMount',72,-d-21,z,1,428,76)
 for side in [-1,1]:
  k='side'+str(side);fr[k]=[np.array([0,4,171*side]),I]
  for i in range(22):
   y=48-i*24
   bar(k,47 if i<21 else 72,-d,y,0,n+10,brick,False,i%2)
  z=171*side
  for x in list(range(-d,-20,140))+[180]:stack('walls',72,x,z,1,428,84)
  bar('walls',72,-d,76,z,n+10,plate)
 for i in range(22):bar('rear',47,0,48-i*24,-160,16,brick,True,i%2)
 for x in [-d+60,-d*.6,-145]:
  # Snap rising deck support to full plate courses.
  a=math.radians(6);top=428-8*round((428-.29+(x-17.25)*math.tan(a)-24/math.cos(a))/8)
  x=17.25-(top-24/math.cos(a)-.29)/math.tan(a)
  for z in [-130,130]:
   stack('deckStays',72,x-20,z,2,428,top+8)
   bar('deckStays',14,x-20,top,z,2,tile)
 # Tiled drawer bearings instead of exposed studs. Captive between shallow guides.
 parts['trayLegs']=[]
 for x in [160,300]:
  for z in [410,550,710]:stack('trayLegs',72,x,z,2,428,52)
  for a in [x+10,x+30]:bar('trayLegs',0,a,44,400,16,tile,True)
 # Motor saddle ties across its three load posts.
 edit('saddle',lambda p,c,x,y,z,m:None if y in [404,380] else(p,c,x,y,z,m))
 for y in [404,380]:
  for z in range(-380,-270,20):put('saddle',3622,72,60,y,z)
 # Shorten the gate lead excursion within the cabinet.
 for i,l in enumerate(parts['flex']):
  if l.startswith('3 '):
   a=np.array(l.split()[2:],float).reshape(3,3);v=a@R.T;v[:,0]-=np.maximum(0,v[:,0]-515)*.65
   parts['flex'][i]='3 256 '+' '.join('%.3f'%u for u in (v@R).ravel())
 # Eight pairs of support ribs rest on tile caps under inclined deck.
 for x in [-460,-160,180]:
  for z in [-350,-90,210,610]:
   h=452/math.cos(math.radians(12))+(x+20)*math.tan(math.radians(12))
   top=Y-8*round((Y-h)/8)
   for zz in [z,z+20]:
    stack('Keel',72,x-20,zz,2,Y,top+8)
    bar('Keel',0,x-20,top,zz,2,tile)
from transmission import conversion
from production.recolor import split
keyed={}
def place(k,x,y,z,a=0,axis=2):
 keyed[k]=(np.array([x,y,z]),rot(a,axis))
def install(k,x,y,z,m=I):keyed[k]=(np.array([x,y,z]),m)
def glazing(k,x,y,z,n,along=False):
 rem=n
 while rem>=6:
  put(k,59349,47,x+(0 if along else 60),y,z+(60 if along else 0),Z if along else I)
  if along:z+=120
  else:x+=120
  rem-=6
 if rem:
  for i in range(5):bar(k,47,x,y+i*24,z,rem,brick,along)
def outlet():
 # Crosswise 40 degree transfer bank, dropping from the gate on the right.
 place('Bank',80,244,600,-40)
 for i in range(2):
  panel('Bank',72,0,8+i*8,-100,18,11,i)
 for z in range(-90,120,20):bar('Bank',15,0,0,z,18,tile)
 place('Runway',0,278,460,-12,0)
 for i in range(2):panel('Runway',72,-100,8+i*8,0,10,22,i)
 for x in range(-90,100,20):bar('Runway',15,x,0,0,22,tile,True)
 # Vertical guide faces around the two ramps.
 for k,x,y,z,n,h,across in [
 ('Edge',-110,400,460,14,15,1),('Edge',110,400,460,14,5,1),
 ('Lip',-110,400,760,7,5,1),('Lip',110,400,760,7,5,1),('Edge',410,400,500,11,16,1),
 ('Edge',-120,400,430,12,13,0),('Edge',120,400,490,14,14,0),
 ('Edge',120,400,730,15,18,0),('Lip',-120,400,910,12,4,0)]:
  stack(k,4 if k=='Lip' else 72,x,z,n,y,y-h*24,bool(across))
 bar('Riser',72,-120,400,430,12,plate)
 # Cross laminated plinth under the chute. Both banks land on this base.
 panel('Riser',72,-120,400,440,27,15)
 # Through plates lap over the sill and support the vertical return.
 panel('Riser',72,-60,408,420,9,17,1)
 panel('Riser',72,120,408,440,4,16,1)
 panel('Riser',72,200,408,440,11,15,1)
 panel('Riser',72,0,416,440,21,15)
 for x in [80,160,240,320,400]:
  bottom=8*int((428/math.cos(math.radians(12))+(x-20)*math.tan(math.radians(12))-.61)/8)
  for z in [450,550,670,710]:
   stack("Riser",72,x-20,z,2,bottom-8,424)
   bar("Riser",0,x-20,bottom-8,z,2,tile)
 # Short, tiled bearing piers. Fit packers to the measured gaps on assembly.
 for x in (160,240,320):
  for z in (530,670):
   bottom=8*int((452/math.cos(math.radians(12))+(x-20)*math.tan(math.radians(12))-30)/8)
   top=8*math.ceil((244-(x-20-80)*math.tan(math.radians(40))+24/math.cos(math.radians(40)))/8)
   stack('Riser',72,x-20,z,2,400,top+8);bar('Riser',0,x-20,top,z,2,tile)
 for z in (530,670,830,870):
  for x in [-80,40]:
   top=8*math.ceil((278+(z+10-460)*math.tan(math.radians(12))+24/math.cos(math.radians(12)))/8)
   stack('Riser',72,x,z,2,400,top+8);bar('Riser',0,x,top,z,2,tile)
def case():
 # Full-depth foundation and cross-braced skirt.
 for i in range(3):panel('Plinth',15 if i!=1 else 71,-600,Y+i*8,-460,60,61,i%2)
 # Two corner returns and opposed seams in every red course.
 for i in range(34):
  if i==13:
   for x in [-590,590]:bar("Body",4,x,400,-460,61,brick,True)
   bar("Body",4,-580,400,-450,58)
   for x in [-580,200]:bar("Body",4,x,400,750,19)
   bar("Body",4,-200,408,750,7,plate)
   bar("Body",4,-200,416,750,20,plate)
   continue
  y=Y-24*(i+1);c=4 if i>1 else 15
  if i%2:
   for z in [-450,750]:
    if z<0 or not 184<=y<400:bar('Body',c,-600,y,z,60,brick,False,i%3)
    else:
     for x in [-600,120]:bar('Body',c,x,y,z,24,brick,False,i%3)
   for x in [-590,590]:bar('Body',c,x,y,-440,59,brick,True,i%3)
  else:
   for x in [-590,590]:bar('Body',c,x,y,-460,61,brick,True,i%3)
   for z in [-450,750]:
    if z<0 or not 184<=y<400:bar('Body',c,-580,y,z,58,brick,False,i%3)
    else:
     for x in [-580,120]:bar('Body',c,x,y,z,23,brick,False,i%3)
 # Port returns, original LDraw arch and white extended spill shelf.
 put('Arch',6108,4,0,184,750)
 for x in [-110,110]:stack('Arch',4,x-10,750,1,400,256)
 for i in range(3):
  panel('Sill',15,-200,712+i*8,760,20,9,i%2)
 for x in [-170,-130,110,150]:
  for z in [770,850,910]:stack('Nose',4,x-10,z,2,712,408)
 for x in [-190,190]:stack('Nose',4,x,760,9,712,408,True)
 stack('Nose',4,-180,930,18,712,408)
 panel("Sill",15,-200,400,740,20,10,1)
 for x in [-190,-170,-150,-130,130,150,170,190]:bar('Sill',15,x,392,760,9,tile,True)
 # Upper clear inspection panels and two light cap courses.
 for r in range(4):
  y=-200-r*120
  for x in [-590,590]:glazing('Globe',x,y,-440,59,True)
  for z in [-450,750]:glazing('Globe',-540,y,z,54)
  for x in [-590,590]:
   for z in [-450,750]:
    for i in range(5):
     put('Globe',3005,72,x,y+i*24,z)
     put('Globe',3004,47,(-560 if x<0 else 560),y+i*24,z)
 for i in range(3):panel('Cap',15,-600,-568-i*8,-460,60,61,i%2)
 # White tiled top and central handle mounting island.
 for z in range(-450,760,20):
  if 120<=z<160:
   for x in [-600,20]:bar('Cap',15,x,-592,z,29,tile)
  else:bar('Cap',15,-600,-592,z,60,tile)
 put('Cap',3022,15,0,-592,140)
 for y in [-616,-640]:put('Handle',3941,71,0,y,140)
 put('Handle',4150,71,0,-648,140)
 # The studded center and surrounding edge of the plate are clear of tiles.
 # Phone seated in a pitched saddle. Lens on the left in landscape.
 place('Dock',0,34.30,830,12,0)
 for j in range(9):
  y=96-(j+1)*24
  bar('Dock',0,-220,y,-30,22,brick,False,j%2)
  for x in [-210,210]:bar('Dock',0,x,y,-20,2,brick,True)
 for x in [-220,20]:
  for z in [-30,-10,10,30]:bar('Dock',4,x,96,z,10)
 for x in [-220,140]:bar('Dock',4,x,72,30,4)
 for x in [-210,210]:bar('Dock',4,x,-120,20,1,brick,True)
 # Front pillars key into the white shelf and cantilever under the red rail.
 for x in [-190,-170,-150,-130,130,150,170,190]:
  stack("Bracket",4,x,760,6,392,168,True)
  for z in [770,790,810,830,850,870]:bar("Bracket",0,x-10,160,z,1,tile)
 return dict(x=600,z0=-460,z1=940,y0=-648,y1=760,phone=[0,34.30,830],angle=12,port=[-120,120])
def create(nine=False):
 if nine:from transmission import nine as box
 else:box=conversion
 global parts,fr,accent,X,L,F,Y,phone,R,wheel
 wheel=False;parts,fr=read(False);R=world(False);accent=4
 X,L,F,Y,phone=600,-460,760,736,0
 ys=504-452/math.cos(math.radians(12))-200*math.tan(math.radians(12))
 build_rise(22)
 for k in ('cup','trayLegs'):parts.pop(k);fr.pop(k)
 box.modify(parts,fr)
 motion=box.motion(json.load(open('../powered/rise/motion.json')))
 Path('motion9.json' if nine else 'motion.json').write_text(json.dumps(motion,indent=1))
 outlet()
 meta=case()
 split(parts)
 name='Rise9' if nine else 'Rise'
 out=['0 FILE '+name+'.ldr','0 Emotion Gumball / '+name,'0 Name: '+name+'.ldr','0 Author: One Turn']
 counts=Counter();body=[]
 for k,lines in parts.items():
  if k in fr:
   t,m=fr[k];t=R@t+[0,ys,0];m=R@m
  else:t,m=keyed.get(k,(np.zeros(3),I))
  out.extend([ln(k+'.ldr',16,t,m),'0 STEP'])
  body.extend(['0 FILE '+k+'.ldr','0 '+k,'0 Name: '+k+'.ldr','0 Author: One Turn'])
  for l in lines:
   if l.startswith('1 '):
    q=l.split();p=q[-1];c=int(q[1])
    if k in fr and c==1:q[1]=str(4 if k in ('odd','tread1','tread3') else 72)
    if p in ('3743.dat',):q[1]='71'
    l=' '.join(q);counts[k,p,int(q[1])]+=1
   elif not l.startswith('3 '):continue
   body.append(l)
 Path(name+'.mpd').write_text('\n'.join(out+body+['0 NOFILE','']))
 with open(name+'.csv','w') as f:
  table=csv.writer(f);table.writerow(['assembly','part','color','count'])
  for row,v in sorted(counts.items()):table.writerow([*row,v])
 meta.update(ys=ys,parts=sum(counts.values()),R=R.tolist(),inner=list(fr),bin=176)
 Path(name+'.json').write_text(json.dumps(meta,indent=1));print(name,meta['parts'])
if __name__=='__main__':create();create(True)
