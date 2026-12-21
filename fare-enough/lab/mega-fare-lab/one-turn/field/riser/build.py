# Dimensions are millimetres. Frame coordinates +X downstream, +Y up, +Z along bin width.
from math import sin,cos,radians
from collections import Counter,defaultdict
import json
parts=json.load(open('../../ldraw/partmap.json'))['parts']
I='1 0 0 0 1 0 0 0 1'
Z='0 0 -1 0 1 0 1 0 0'
def rx(q):
 c,s=cos(radians(q)),sin(radians(q))
 return f'1 0 0 0 {c:.9f} {s:.9f} 0 {-s:.9f} {c:.9f}'
def rz(q):
 c,s=cos(radians(q)),sin(radians(q))
 return f'{c:.9f} {s:.9f} 0 {-s:.9f} {c:.9f} 0 0 0 1'
def line(c,x,y,z,mat,file):
 return f'1 {c} {x*2.5:.6f} {-y*2.5:.6f} {z*2.5:.6f} {mat} {file}'
root=[];groups=defaultdict(list);bom=Counter()
def sub(name,x,y,z,mat=I):
 root.append(line(16,x,y,z,mat,name+'.ldr'))
def add(name,id,color,x,y,z,mat=I):
 key=str(id)+'.dat';assert key in parts
 groups[name].append(line(color,x,y,z,mat,key));bom[name,key,color]+=1
for j in range(5):
 name='tread'+str(j);c=14 if j%2==0 else 1
 sub(name,16.4*(j+.5),j*22.4+(32 if j%2 else (-4 if j==0 else 0)),0)
 for row in range(14):
  z=-64
  for n in ([10,3,3] if row%2 else [3,3,10]):
   add(name,3006 if n==10 else 3002,c,0,-144+9.6*(row+1),z+4*n,Z)
   z+=8*n
 for z in [-32,32]:add(name,3034,c,0,-6.4,z,Z)
 for z in [-56,-24,24,56]:add(name,3795 if abs(z)==24 else 3022,c,0,-3.2,z,Z)
 for z in [-48,-16,16,48]:add(name,87079,c,0,0,z,Z)
# Tiled floor, two crossing courses, slight setback at rear.
sub('deck',-1.1,-.116,0,rz(6))
for z in range(-60,61,8):
 for center,n in [(-48,60479),(-144,60479),(-216,3666)]:add('deck',n,72,center,-6.4,z)
for x in range(-216,0,48):add('deck',3027,71,x,-3.2,0,Z)
for z in range(-56,57,16):
 for x in range(-224,0,32):add('deck',87079,15,x,0,z)
 add('deck','3069b',15,-4,0,z,Z)
 add('deck','3069b',15,-12,0,z,Z)
# Wall strips align with tilted frame, independent brackets needed.
for j in [-1,1]:
 name='side'+str(j);sub(name,-76,0,68.4*j)
 for i in range(22):
  x=-164
  for n in ([10,10,10,8,2] if i%2 else [2,8,10,10,10]):
   add(name,{10:6111,8:3008,2:3004}[n],47 if i<21 else 71,x+4*n,-28.8+9.6*(i+1),0)
   x+=8*n
sub('rear',-244,0,0)
for i in range(22):
 z=-64
 for n in ([10,6] if i%2 else [6,10]):
  add('rear',6111 if n==10 else 3009,1,0,-28.8+9.6*(i+1),z+4*n,Z);z+=8*n
# Fixed bridge across the top of the steps.
sub('bridge',86,112,0)
for z in [-32,32]:add('bridge',3460,71,0,-6.4,z,Z)
for z,n in [(-56,'3023b'),(-24,3666),(24,3666),(56,'3023b')]:add('bridge',n,71,0,-3.2,z,Z)
for z in [-32,32]:add('bridge',4162,15,0,0,z,Z)
# Cross trough in a second local frame. Two unsupported sliders.
sub('lane',102,110,-64,rx(12))
for x in [-8,0,8]:
 z=0
 for p,n in [(60479,12),(60479,12),(3666,6),(3024,1)]:
  add('lane',p,72,x,-6.4,z+4*n,Z);z+=8*n
for z in range(4,248,8):add('lane',3623,71,0,-3.2,z)
for x in [-8,0,8]:
 z=0
 for p,n in [(4162,8),(4162,8),(4162,8),(6636,6),('3070b',1)]:
  add('lane',p,15,x,0,z+4*n,Z);z+=8*n
# Walls on two vertical sides of the cross trough
for xx,start,N in [(16,0,13),(-16,136,5)]:
 for j in range(N):
  z=start
  seq=[10,10,8,3] if xx>0 else [8,6]
  for n in seq[::-1] if j%2 else seq:
   add('lane',{10:6111,8:3008,6:3009,3:3622}[n],47,xx,(j+1)*9.6,z+4*n,Z);z+=8*n
for j in range(13):add('lane',3622,47,0,(j+1)*9.6,-4)
a=radians(12)
for name,y,z in [('front',3,212),('hold',34,188)]:
 sub(name,102,110+cos(a)*y-sin(a)*z,-64+sin(a)*y+cos(a)*z,rx(12))
for i in range(4):add('front',3622,4,0,(i+1)*9.6,0)
for x in [-8,0,8]:add('hold',6636,14,x,24,-1.6,'0 0 1 1 0 0 0 1 0')
# Receiving cup. 10 x 16 clear, 56 mm tall in contact model, 57.6 mm in bricks.
sub('cup',102,-8,224)
for z in [-48,0,48]:add('cup',3028,72,0,-6.4,z)
for x in [-32,0,32]:
 for z in [-40,24]:add('cup',3035,71,x,-3.2,z,Z)
for x in [-24,24]:add('cup',3795,71,x,-3.2,64)
for x in [-44,44]:
 for z in [-36,36]: 
  add('cup',3460,14,x,0,z+(-4 if z<0 else 4),Z)
 add('cup','3023b',14,x,0,0,Z)
for z in [-68,68]:add('cup',4477,14,0,0,z)
for z in range(-56,57,16):
 for x in [-24,8]:add('cup',87079,14,x,0,z)
 for x in [28,36]:add('cup','3069b',14,x,0,z,Z)
for j in range(6):
 for s in [-1,1]:
  z=-64
  for n in ([10,6] if j%2 else [6,10]):
   add('cup',6111 if n==10 else 3009,47,44*s,(j+1)*9.6,z+4*n,Z);z+=8*n
  for x in [-24,24]:add('cup',3009,47,x,(j+1)*9.6,68*s)
lines=['0 FILE Rise.ldr','0 Five step prototype / tilt frame -12 degrees about X travel plane normal Z','0 Name: Rise.ldr','0 Author: One Turn']+root
for name,v in groups.items():lines+=['0 FILE '+name+'.ldr','0 '+name,'0 Name: '+name+'.ldr','0 Author: One Turn']+v
open('Rise.mpd','w').write('\n'.join(lines+['0 NOFILE','']))
open('Rise.csv','w').write('assembly,part,colour,quantity\n'+''.join(f'{name},{p},{c},{n}\n' for (name,p,c),n in sorted(bom.items())))
print(sum(bom.values()),len(groups))
