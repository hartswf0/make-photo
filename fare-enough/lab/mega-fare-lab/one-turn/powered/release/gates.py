"""Rise cross-feed lane, indexed rack heads. Local right handed LDraw units.
+Z downhill. Origin on the runway, +Y down. Set LDRAW_ZIP for verify.py only.
"""
import math,json
from pathlib import Path
from collections import defaultdict
I=(1,0,0,0,1,0,0,0,1)
Z=(0,0,-1,0,1,0,1,0,0)
A=(0,0,1,0,1,0,-1,0,0) # hub output toward -X
REV=(-1,0,0,0,1,0,0,0,-1)
FACE=(0,0,-1,1,0,0,0,-1,0)
BACK=(0,0,1,1,0,0,0,1,0)
def spin(t):
 c,s=math.cos(t),math.sin(t)
 return (0,0,1,s,c,0,-c,s,0)
def line(c,x,y,z,m,part):
 return f'1 {c} '+' '.join(f'{v:.9g}' for v in [x,y,z,*m])+f' {part}.dat'
def build():
 d=defaultdict(list);spec={}
 def put(k,p,c,x,y,z,m=I): d[k].append(line(c,x,y,z,m,p))
 brick={1:3005,2:3004,3:3622,4:3010,6:3009,8:3008,10:6111}
 plate={1:3024,2:"3023b",3:3623,4:3710,6:3666,8:3460,10:4477,12:60479}
 tile={1:"3070b",2:"3069b",3:63864,4:2431,6:6636,8:4162}
 def strip(x,y,z,n,kit=brick,col=1,across=False,reverse=False):
  spans=[]
  while n:
   j=max(a for a in kit if a<=n);spans.append(j);n-=j
  for j in (spans[::-1] if reverse else spans):
   put("lane",kit[j],col,x+10*(j-1)*across,y,z+10*(j-1)*(not across),I if across else Z)
   if across:x+=20*j
   else:z+=20*j
 # Lower frame supported below at y=24. Interlocked floor and longitudinal side rails.
 for x in [-20,0,20,40]:strip(x,16,10,31,plate,72)
 for x in [-40,60,80,100,120,140,160]:strip(x,16,350,14,plate,72)
 for z in range(10,620,20):
  strip(-20 if z<340 else -40,8,z,4 if z<340 else 11,plate,71,True)
 for x in [-20,0,20]:strip(x,0,10,31,tile,15)
 # Wall bases. Lapped cross strips are also guides. Roof faces are 32 mm clear.
 for side,z0,n in [(40,10,31),(-40,350,14)]:
  strip(side,0,z0,n,plate,72,reverse=True)
  for y in [-24,-48,-72]:
   strip(side,y,z0,n,brick,47,reverse=y==-48)
  strip(side,-80,z0,n,plate,71,reverse=True)
  for za,nb in [(z0,(450-z0)//20),(470,1),(510,2),(570,3)]:
   strip(side,-88,za,nb,plate,71)
  strip(side,-96,z0,n,plate,1)
  for y in [-120,-144,-168,-216,-240]:
   strip(side,y,z0,n,brick,47,reverse=y%48==0)
  for y in [-176,-184,-192]:
   strip(side,y,z0,(510-z0)//20,plate,71)
   strip(side,y,530,5,plate,71)
  if side==40:strip(side,-264,10,20,brick,47)
  else:strip(side,-264,350,3,brick,47)
  for az in [410,430,450,570,590,610]:
   put("lane",6541 if abs(az-510)==80 or side==40 else 3005,71,side,-264,az,Z)
  strip(side,-264,470,5,brick,1)
  strip(side,-272,z0,n,plate,1)
  strip(side,-280,z0,n,plate,71,reverse=True)
  for y in [-304]:strip(side,y,z0,n,brick,47)
  for za,nb in [(z0,(510-z0)//20),(530,5)]:strip(side,-312,za,nb,plate,1)
  strip(side,-320,z0,n,plate,14,reverse=True)
 for y in [-176,-184,-192]:strip(-40,y,510,6,plate,71,True)
 for z in [450,490,550]:
  strip(-40,-88,z,6,plate,71,True)
 # Backstop across upstream end. Bridged to outer wall by a cap at the top.
 for j in range(13):put('lane',3010,47,10,-24*(j+1),-10)
 strip(-20,-320,-10,4,plate,14,True)
 strip(40,-328,-10,4,plate,14)
 # Cross tie and back guide, between the two moving shafts.
 strip(-40,-312,510,6,plate,1,True)
 # Motor beds. Transverse ledgers bridge between walls and full-depth ribs.
 for x in range(60,161,20):strip(x,0,350,14,plate,72,reverse=True)
 for z in [350,390,470,530,610]:
  for y in range(-24,-193,-24):strip(60,y,z,6,brick,1,True)
 for x in range(60,161,20):
  strip(x,-200,350,14,plate,72,reverse=True)
 for z in range(350,620,20):strip(60,-208,z,6,plate,71,True)
 for x in range(60,161,20):strip(x,-216,350,14,tile,72)
 # Front, red. Retain the original 3 mm lower datum and four-brick clipping profile.
 for i in range(10):
  y=-7.5-24*(i+1)
  if i in (4,9):
   for x in [-20,0,20]:put("front",87087,4,x,y,530,REV)
  else:put("front",3622,4,0,y,530)
 for x in [-20,0,20]:put("front",60479,4,x,-227.5,548,FACE)
 for y in [-147.5,-227.5,-307.5]:put("front",3743,72,0,y,556,FACE)
 # Hold, yellow. Three 1 x 6 smooth tiles at y=-85..-205, z=466..474.
 for x in [-20,0,20]:
  put("hold",6636,14,x,-145,466,BACK)
  put("hold",60479,14,x,-265,474,BACK)
 for y in [-245,-325]:put("hold",3743,72,0,y,466,BACK)
 for y in [-175,-235,-295,-355]:
  for z in [482,490]:put("hold",11212,14,0,y,z,BACK)
 # Common pin line in the x=+40 upright. 6L shaft supported by two journals and the motor hub.
 for k,z,sgn,dy,phase in [('front',590,1,-77.5,2.5),('hold',430,-1,41,-1)]:
  g=k+'Drive'; pivot=[0,-254,z]
  for zz in [z-20,z+20]:put('lane',2780,0,50,-254,zz)
  put('motors',26913,71,110,-288,z,A)
  theta=phase*math.pi/96
  put(g,3706,0,10,-254,z,(1,0,0,0,math.cos(theta),-math.sin(theta),0,math.sin(theta),math.cos(theta)))
  for x in [-20,20]:put(g,3713,71,x,-254,z,spin(theta))
  put(g,3648,14 if k=='hold' else 4,*pivot,spin(theta))
  spec[k]={'delta':[0,dy,0],'units':'LDU'}
  spec[g]={'pivot':pivot,'axis':[1,0,0],'radians':sgn*dy*math.pi/96,'source':k,'outputFace':[50,-254,z]}
 put('gateHub',28738,15,130,-72,280,Z)
 for z in [260,300]:put('gateHub','23816a',47,210,-62,z,Z)
 spec['routes']=[
 [[166,-281,430],[190,-281,430],[239,-261,417],[250,-160,350],[246,-80,309],[218,-62,300]],
 [[166,-281,590],[200,-281,590],[273,-231,565],[279,-116,440],[267,-94,277],[235,-62,260],[218,-62,260]]]
 return dict(d),spec
if __name__=='__main__':
 groups,spec=build()
 print({k:len(v) for k,v in groups.items()});print(spec)
