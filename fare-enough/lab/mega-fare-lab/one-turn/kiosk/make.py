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
   for dx in [-20,0]:
    stack('Keel',72,x+dx,z,1,Y,top+8)
    bar('Keel',0,x+dx,top,z,1,tile)
def build_wheel():
 # Take eight courses from the upper cylinder and remove the projecting trestle.
 edit('wall',lambda p,c,x,y,z,m:None if y< -328 else(p,accent if y==-328 else c,x,y,z,m))
 edit('legs',lambda p,c,x,y,z,m:None if y>=352 else(p,c,x,y,z,m))
 parts.pop('foot');fr.pop('foot')
 # Replace the high receiver's locking studs with a tiled slide at the bed.
 edit('cup',lambda p,c,x,y,z,m:None if y==24 else(p,c,x,y,z,m))
 for z in [-490,-150]:bar('cup',0,-120,24,z,12,tile)
 for x in [-110,110]:bar('cup',0,x,24,-480,16,tile,True)
 fr['Slides']=[np.zeros(3),I]
 for x in [-90,90]:
  for z in [-390,-210]:
   stack('Slides',72,x,z-30,3,304,248,True)
  bar('Slides',72,x,240,-540,20,plate,True)
  bar('Slides',0,x,232,-540,20,tile,True)
 for x in [-440,-200,200,440]:
  for z in [-150,-30,210,450]:
   h=352/math.cos(math.atan(7/15))-(z-10)*7/15
   top=Y-8*round((Y-h)/8)
   for dx in [-20,0]:
    stack('Keel',72,x+dx,z,1,Y,top+8);bar('Keel',0,x+dx,top,z,1,tile)
def case():
 # Fixed lateral buttresses. Rounded returns. Stack alternating bond beams.
 A=-X;B=X
 for i in range(3):panel('Plinth',[0,72,0][i],A,Y+8*i,L,(B-A)//20,(F-L)//20,i%2)
 shade=0
 sx=phone
 portL,portR=(-160,160) if wheel else (80,420)
 height=45 if wheel else 48
 ty=Y-24*height
 for j in range(height):
  y=Y-24*(j+1)
  hi=height-1-j
  col=0 if j<2 else accent if hi<5 or j<17 else 15
  if hi==5:col=0
  if j==16:col=0
  for x,z,q in [(X-30,L+30,0),(X-30,F-30,-90),(-X+30,F-30,180),(-X+30,L+30,90)]:
   put('Corners',27925 if False else 85080,col,x,y,z,rot(q,1))
  # Side walls and rear cover with contrasting waist and light band.
  for x in [A+10,B-10]:
   if 6<=hi<25:
    a=L+40
    bar('Glass',col,x,y,a,4,brick,True,j%2)
    bar('Glass',47,x,y,a+80,(F-L-240)//20,brick,True,j%2)
    bar('Glass',col,x,y,F-120,4,brick,True,j%2)
   else:
    bar('Skin',col,x,y,L+40,(F-L-80)//20,brick,True,j%2)
  bar('Back',col,A+40,y,L+10,(B-A-80)//20,brick,False,j%2)
  # Cross-bonding studs just behind each corner.
  for side in [-1,1]:
   x=side*(X-30)
   for z,sign in [(L+40,1),(F-40,-1)]:
    if not wheel and y>=240:continue
    if j%2==0:bar('Ribs',col,x,y,z if sign>0 else z-60,3,brick,True)
    else:bar('Ribs',col,x-(50 if side>0 else 10),y,z+sign*10,3)
  # Front product grille. A continuous opening surrounds the moving drawer.
  inPort= (-384<=y<192 if wheel else -152<=y<184)
  inDock= j>= (21 if wheel else 22) and j< (38 if wheel else 39)
  left=A+40
  def front(a,b):
   if a>=b:return
   code=col
   if 6<=hi<21 and a>=sx+120:code=47
   bar('Glass' if code==47 else 'Face',code,a,y,F-10,(b-a)//20,brick,False,j%2)
  if j==(19 if wheel else 20):
   front(left,sx-120);front(sx-80,sx+80);left=sx+120
  if inDock:
   front(left,sx-120)
   left=sx+120
  if inPort:
   front(left,portL);left=portR
  front(left,B-40)
 # Seat, vented phone back and steel-colored lip trim. Width 80 mm and 16 mm slot depth.
 bot=Y-24*(21 if wheel else 22);top=bot-408
 for y in range(bot-24,top-1,-24):
  for s in [-1,1]:
   x=sx+s*110
   bar('Cradle',0,x,y,F-80,3,brick,True)
   bar('Lips',0,sx+80 if s>0 else sx-120,y,F-10,2)
  bar('Cradle',0,sx-100,y,F-70,10)
 for y in [bot,top-24]:
  for x in [sx-120,sx+40]:
   for z in [F-70,F-50,F-30]:bar('Cradle',0,x,y,z,4)
 # Opening for a charging lead through seat and two removable end columns.
 for x in [sx-120,sx+80]:
  for dx in [10,30]:bar('Cradle',0,x+dx,bot+24,F-80,4,brick,True)
 # Roof perimeter. Leave filling opening unobstructed.
 for i in range(2):
  y=ty-8*(i+1)
  if i:
   for x in [A,B-60]:panel('Crown',accent,x,y,L,3,(F-L)//20,1)
   for z in [L,F-60]:panel('Crown',accent,A+60,y,z,(B-A-120)//20,3,0)
  else:
   for z in [L,F-60]:panel('Crown',accent,A,y,z,(B-A)//20,3,0)
   for x in [A,B-60]:panel('Crown',accent,x,y,L+60,3,(F-L-120)//20,1)
 for z in [L+10,L+30,L+50,F-10,F-30,F-50]:bar('Crown',accent,A,ty-24,z,2*X//20,tile)
 for x in [A+10,A+30,A+50,B-10,B-30,B-50]:bar('Crown',accent,x,ty-24,L+60,(F-L-120)//20,tile,True)
 # Lift-off transparent roof with a lapped border. Panel seams alternate.
 for i in range(2):
  y=ty-32-8*i
  panel('Lid',47,A+40,y,L+40,(B-A-80)//20,(F-L-80)//20,i) if i==0 else panel('Lid',47,A,y,L,(B-A)//20,(F-L)//20,i)
  if i==0:
   for z in [L,F-40]:panel('Lid',accent,A,y,z,(B-A)//20,2)
   for x in [A,B-40]:panel('Lid',accent,x,y,L+40,2,(F-L-80)//20,1)
  else:
   pass
 return dict(x=X,z0=L,z1=F,y0=ty-44,y1=Y+24,phone=[sx,bot-204,F-40],port=[portL,portR],slotTop=top,slotBase=bot)
def create(w,n):
 global parts,fr,accent,X,L,F,Y,phone,R,wheel
 wheel=w;parts,fr=read(w);R=world(w);accent=3 if w else 4
 X,L,F,Y,phone=(540,-620,640,536,-320) if w else (600 if n<=22 else 640,-460,780,592,-260)
 ys=(464-(352/math.cos(math.atan(7/15))+160*7/15)) if w else (504-452/math.cos(math.radians(12))-200*math.tan(math.radians(12)))
 if w:build_wheel()
 else:build_rise(n)
 # Double-width pull engages the front wall and projects toward the user.
 y,z=(128,-490) if w else (-120,170)
 edit('cup',lambda p,c,x,b,d,m:None if d==z and b==y else (p,c,x,b,d,m))
 for sign in [-1,1]:
  put('cup',3004 if w else 3622,0,sign*(80 if w else 90),y,z)
 put('cup',2456,25,0,y,z+(-10 if w else 10))
 bar('cup',0,-60,y-8,z+(-20 if w else 20),6,tile)
 meta=case()
 name='Orbit' if w else 'Rise'
 out=['0 FILE '+name+'.ldr','0 Emotion Gumball / '+name,'0 Name: '+name+'.ldr','0 Author: One Turn']
 counts=Counter();body=[]
 for k,lines in parts.items():
  if k in fr:
   t,m=fr[k];t=R@t+[0,ys,0];m=R@m
  else:t,m=np.zeros(3),I
  out.extend([ln(k+'.ldr',16,t,m),'0 STEP'])
  body.extend(['0 FILE '+k+'.ldr','0 '+k,'0 Name: '+k+'.ldr','0 Author: One Turn'])
  for l in lines:
   if l.startswith('1 '):
    q=l.split();p=q[-1];c=int(q[1])
    if k in fr and c==1:q[1]=str(accent if k in ('wheel','wall','odd','tread1','tread3') else 72)
    if k in fr and k=='cup' and c not in [47,15]:q[1]=str(0 if c==4 or c==14 else 72)
    if k=='cup' and c==47:q[1]='47'
    l=' '.join(q);counts[k,p,int(q[1])]+=1
   elif not l.startswith('3 '):continue
   body.append(l)
 Path(name+'.mpd').write_text('\n'.join(out+body+['0 NOFILE','']))
 with open(name+'.csv','w') as f:
  table=csv.writer(f);table.writerow(['assembly','part','color','count'])
  for row,v in sorted(counts.items()):table.writerow([*row,v])
 meta.update(ys=ys,parts=sum(counts.values()),R=R.tolist(),inner=list(fr),bin=n*8 if not w else None)
 Path(name+'.json').write_text(json.dumps(meta,indent=1));print(name,meta['parts'],meta['phone'])
if __name__=='__main__':
 create(False,int(sys.argv[1]) if len(sys.argv)>1 else 22);create(True,0)
