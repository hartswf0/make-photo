"""Rise 09 — reversible 3×3 gear cassette. Same entry points as conversion.py."""
import numpy as np
from math import cos,sin,pi
if __package__:
 from . import conversion as five
else:
 import conversion as five
I,Z=five.I,five.Z
c,s=cos(pi/8),sin(pi/8)
PHASE=np.array([[c,-s,0],[s,c,0],[0,0,1]])
PINION={'pivot':[20,262,0],'axis':[0,0,1],'ratio':9}
COMPOUND={'pivot':[60,262,0],'axis':[0,0,1],'ratio':-3}
LEAD=[[20,235,-388],[20,229,-412],[-41,233,-425],[-98,280,-346],[-121,314,-218],[-120,342,-39]]
PICKUP=five.PICKUP
lead=five.lead

def motion(spec):
 five.motion(spec)
 spec['moving'].update(pinion=dict(PINION),compound=dict(COMPOUND))
 if 'routes' in spec:spec['routes'][0]=LEAD
 return spec

def modify(parts,fr):
 five.modify(parts,fr)
 def put(k,p,c,x,y,z,r=I):
  parts[k].append('1 '+str(c)+' '+' '.join('%.9g'%v for v in (x,y,z,*r.ravel()))+' '+str(p)+'.dat')
 # Keep 5:1 hub, optical pickup, carriage trim, yokes and outboard supports.
 for k in ('saddle','liftMotor'):
  for i,l in enumerate(parts[k]):
   if l.startswith('1 '):
    a=l.split();a[2]=str(int(a[2])-20);parts[k][i]=' '.join(a)
 # Three independent journal planes. The middle bearing leaves room at x100
 # for the output bush. A common 8-stud head carries all three axes at each end.
 parts['journal']=[l for l in parts['journal'] if not l.startswith('1 ') or int(l.split()[4])>-180]
 for x,z,n in [(60,-260,8),(40,-220,4),(60,-180,8)]:
  for i in range(n):put('journal','3794b',72,x+20*i-10*(n-1),420,z,Z)
  for y in (396,372,348,300,276):put('journal',3008 if n==8 else 3010,72,x,y,z)
  put('journal',3702 if n==8 else 3701,0,x,252,z)
  put('journal',3460 if n==8 else 3710,1,x,244,z)
  put('journal',4162 if n==8 else 2431,14,x,236,z)
 # Bond the three independent bearing stacks beneath the gears. Each
 # plate pair spans two journals. Reverse the span on the middle course.
 for y,sign in [(340,-1),(332,1),(324,-1)]:
  for x in (20,60):put('journal',3020,72,x,y,-220+10*sign,Z)
  put('journal',3024,72,-10,y,-220+40*sign)
  put('journal',3623,72,110,y,-220+40*sign)
  put('journal',3460,71,60,y,-220-40*sign)
 # 6L input. Axle starts one stud inside motor and reaches front support.
 parts['pinion']=[l for l in parts['pinion'] if not l.startswith('1 ')]
 put('pinion',3706,0,20,262,-230,Z)
 put('pinion',3713,4,20,262,-240)
 put('pinion',3647,71,20,262,-200)
 # The keyed pair rotates together. Mesh phase is 22.5 degrees on both gears.
 parts['compound']=['0 FILE compound.ldr','0 compound','0 Name: compound.ldr','0 Author: One Turn']
 fr['compound']=(np.zeros(3),I.copy())
 put('compound',32073,71,60,262,-220,PHASE@Z)
 put('compound','3648b',72,60,262,-200,PHASE)
 put('compound',3647,71,60,262,-240,PHASE)
 # Clear old -200 spacer from the swept volume of the first 24-tooth gear.
 parts['cam']=[l for l in parts['cam'] if not (l.startswith('1 ') and int(l.split()[4]) in [-240,-200])]
 put('cam',44294,71,100,262,-210,Z)
 put('cam','32123b',14,100,262,-275)
 put('cam','3648b',72,100,262,-240)
 idx=next(i for i,l in enumerate(parts['flex']) if l.startswith('3 '))
 parts['flex'][idx:idx+640]=lead(LEAD)
 return parts,fr
