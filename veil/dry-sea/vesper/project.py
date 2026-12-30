"""Regenerate the wall atlas in this directory.
Extract Vesper-Fit-Kit.zip into a working directory. Pass that directory as
the argument. Use the kit dependencies plus opencv-python-headless.
The printed device and the digital scene both use the Rev A stop at X 10.
After regeneration, replace the flux array in shutter.js with area.json.
"""
import sys
from pathlib import Path
out=Path(__file__).resolve().parent
sys.path.insert(0,str(Path(sys.argv[1]).resolve()/'source'))
from verify import *
import cv2
# Each LED sample sees different silhouettes of the 18 mm port and both leaves.
# Source plane X -210. Target plane X 260. X 10 is exit stop.
N=192
atlas=np.zeros((N*10,N*10),np.uint8)
ap=C.circle(9,96)
src=[(0.,0.)]+[(r*math.cos(i*2*math.pi/n),r*math.sin(i*2*math.pi/n)) for n,r in [(6,.5),(12,1.1),(18,1.75)] for i in range(n)]
fractions=[]
for step in range(0,181):
 if step<=68 and step:fractions.append(fractions[0]);continue
 if step>=151:fractions.append(0);continue
 s=9-step*.1
 blades=[moved(objects[i][1],k,s) for i,k in [(5,1),(6,-1)]]
 intensity=np.zeros((N*2,N*2),np.float32)
 for y,z in src:
  rem=ap
  for m in blades:
   def project(p):
    return (p[0],y+(p[1]-y)*220/(p[0]+210),z+(p[2]-z)*220/(p[0]+210))
   rem=rem-m.warp(project).rotate((0,-90,0)).project()
  polys=[]
  for poly in rem.to_polygons():
   a=((np.array(poly)-[-z,y])*470/220+[-z,y])*(-N*2/50)+N
   polys.append(np.int32(np.round(a*256)))
  layer=np.zeros_like(intensity,dtype=np.uint8)
  if polys:cv2.fillPoly(layer,polys,255,lineType=cv2.LINE_AA,shift=8)
  intensity+=layer
 result=cv2.resize(intensity/len(src),(N,N),interpolation=cv2.INTER_AREA).round().astype(np.uint8)
 idx=max(0,step-68);u=idx%10*N;v=idx//10*N;atlas[v:v+N,u:u+N]=result
 fractions.append(float(result.sum()))
 if step%10==0:print(step,round(fractions[-1]/fractions[0],5),flush=True)
assert fractions[-31]==0
cv2.imwrite(str(out/'light.png'),atlas,[cv2.IMWRITE_PNG_COMPRESSION,9])
(out/'area.json').write_text(json.dumps([round(x/fractions[0]*100,2) for x in fractions]))
