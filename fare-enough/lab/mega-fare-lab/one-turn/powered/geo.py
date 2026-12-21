from look import *
import functools,numpy as np
def path(f):
 f=f.lower().replace('\\','/')
 for prefix in ['parts/','p/','']:
  if 'ldraw/'+prefix+f in files:return prefix+f
 raise ValueError(f)
@functools.lru_cache(None)
def geom(f):
 out=[]
 for line in read(path(f)).splitlines():
  s=line.split()
  if not s:continue
  if s[0]=='1':
   T=np.array(s[2:5],float);A=np.array(s[5:14],float).reshape(3,3)
   out.append(geom(s[-1])@A.T+T)
  if s[0] in ('3','4'):out.append(np.array(s[2:],float).reshape(-1,3))
 return np.vstack(out) if out else np.zeros((0,3))
def span(f):
 a=geom(f+'.dat');print(f,a.min(0),a.max(0),len(a))
if __name__=='__main__':
 import sys
 for f in sys.argv[1:]:span(f)
