import numpy as np,sys
sys.path.insert(0,'../powered')
from collections import defaultdict
def rot(a,axis=2):
 u=np.deg2rad(a);r=np.eye(3);i=(axis+1)%3;j=(axis+2)%3
 r[i,i]=r[j,j]=np.cos(u);r[i,j]=-np.sin(u);r[j,i]=np.sin(u);return r
def read(wheel):
 k='wheel/Wheel' if wheel else 'rise/Rise-Bench';s=open('../powered/'+k+'.mpd').read()
 sections={};frame={}
 for l in s.splitlines():
  a=l.split()
  if l.startswith('0 FILE'):g=a[2][:-4];sections[g]=[]
  if l.startswith('1 '):
   t=np.array(a[2:5],float);m=np.array(a[5:14],float).reshape(3,3)
   if a[-1].endswith('.ldr'):frame[a[-1][:-4]]=(t,m)
  sections[g].append(l)
 return {j:sections[j] for j in frame},frame
def world(w):return (rot(180,1)@rot(-25.0168934781,0) if w else rot(12))
if __name__=='__main__':
 from fit import geo
 for w in [0,1]:
  sections,frame=read(w);R=world(w)
  for name,lines in sections.items():
   t,m=frame[name];v=[]
   for l in lines:
    a=l.split()
    if a[0]=='1':v.extend((geo(a[-1])@np.array(a[5:14],float).reshape(3,3).T+np.array(a[2:5],float))@m.T+t)
    if a[0]=='3':v.extend(np.array(a[2:],float).reshape(3,3))
   if len(v):
    q=np.array(v)@R.T
    print(name,*(' '.join(str(round(c)) for c in i) for i in [q.min(0),q.max(0)]))
