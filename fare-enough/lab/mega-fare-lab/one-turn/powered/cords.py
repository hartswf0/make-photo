import numpy as np,json
from scipy.interpolate import CubicSpline
from pathlib import Path
for p in ['rise/Rise-Bench.mpd','wheel/Wheel.mpd']:
 a=Path(p);spec=json.load(open(a.parent/'motion.json'))
 src=a.read_text().split('0 FILE flex.ldr')[0].split('0 NOFILE')[0]
 index=src.index('0 FILE ',3)
 if '1 flex.ldr' not in src:src=src[:index]+'1 16 0 0 0 1 0 0 0 1 0 0 0 1 flex.ldr\n'+src[index:]
 lines=['0 FILE flex.ldr','0 Integral leads / route estimate','0 Name: flex.ldr','0 Author: One Turn','0 BFC CERTIFY CCW']
 routes=spec['routes'] if 'routes' in spec else [spec['wire']]
 for route in routes:
  pts=np.array(route);l=np.r_[0,np.linalg.norm(np.diff(pts,axis=0),axis=1).cumsum()]
  pp=CubicSpline(l,pts)(np.linspace(0,l[-1],81));print(p,round(np.linalg.norm(np.diff(pp,axis=0),axis=1).sum()*.4,2))
  rows=[]
  for j,v in enumerate(pp):
   v1=pp[min(j+1,80)]-pp[max(j-1,0)]
   up=np.array([0,1,0]) if j==0 else up
   r=np.cross(up,v1)
   if np.linalg.norm(r)<.00001:r=np.cross([1,0,0],v1)
   r=r/np.linalg.norm(r)
   up=np.cross(v1,r);up/=np.linalg.norm(up)
   rows.append([v+r*x+up*y for x,y in [(-8,-2),(8,-2),(8,2),(-8,2)]])
  for i in range(80):
   for j in range(4):
    pts=[rows[a][b%4] for a,b in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
    for u,v,w in [(0,1,2),(2,3,0)]:lines.append('3 256 '+' '.join(f'{c:.3f}' for k in (u,v,w) for c in pts[k]))
 a.write_text(src+'\n'.join(lines+['0 NOFILE','']))
