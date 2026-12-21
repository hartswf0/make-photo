# Ribbon sweep in the model and viewer. Centerlines show the route, not cable deflection.
from scipy.interpolate import CubicSpline
import numpy as np,json
from pathlib import Path
src=Path('Index.mpd').read_text().split('0 FILE flex.ldr')[0].split('0 NOFILE')[0]
src=src.replace('0 FILE base.ldr','1 16 0 0 0 1 0 0 0 1 0 0 0 1 flex.ldr\n0 FILE base.ldr') if '1 flex.ldr' not in src else src
lines=['0 FILE flex.ldr','0 Installed leads / bend study','0 Name: flex.ldr','0 Author: One Turn','0 BFC CERTIFY CCW']
paths=[
[[-120,-27,267],[-120,-33,283],[-154,-40,306],[-246,-34,296],[-306,-20,240],[-308,15,128],[-301,47,55],[-277,77,40],[-270,80,58],[-270,80,72]],
[[-50,-18,-126],[-50,-18,-154],[-97,-18,-170],[-173,18,-156],[-217,50,-89],[-230,80,28],[-230,80,72]]]
for route in paths:
 pts=np.array(route)
 l=np.r_[0,np.linalg.norm(np.diff(pts,axis=0),axis=1).cumsum()]
 g=CubicSpline(l,pts)
 pp=g(np.linspace(0,l[-1],101));print('lead span mm',np.linalg.norm(np.diff(pp,axis=0),axis=1).sum()*.4)
 rows=[]
 for j,v in enumerate(pp):
  v1=pp[min(j+1,100)]-pp[max(j-1,0)]
  r=np.cross([0,1,0],v1);r/=np.linalg.norm(r)
  up=np.cross(v1,r);up/=np.linalg.norm(up)
  rows.append([v+r*x+up*y for x,y in [(-9,-2),(9,-2),(9,2),(-9,2)]])
 for i in range(100):
  for j in range(4):
   pts=[rows[a][b%4] for a,b in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
   for a,b,c in [(0,1,2),(2,3,0)]:
    lines.append('3 256 '+' '.join(f'{v:.3f}' for k in (a,b,c) for v in pts[k]))
Path('Index.mpd').write_text(src+'\n'.join(lines+['0 NOFILE','']))
