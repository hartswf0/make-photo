from geo import *
from collections import Counter
import sys
def boxes(key):
 rows=[]
 for l in open(key+'.mpd'):
  if l.startswith('0 FILE'):g=l.split()[-1].split('.')[0]
  if l.startswith('1 ') and l.strip().endswith('dat'):
   t=l.split();a=geom(t[-1])@np.array(t[5:14],float).reshape((3,3)).T+np.array(t[2:5],float)
   lo=a.min(0);hi=a.max(0)
   if t[-1].split('.')[0] not in ['22169','22127','32449','54200','4519','3713','3705','3648b','3743','2431','63864','3069b','3070b','6636','4162','3068b','26603']:lo[1]+=4
   rows.append((g,t[-1][:-4],lo,hi))
 return rows
if __name__=='__main__':
 for key in sys.argv[1:]:
  rows=boxes(key);lo=np.array([q[2] for q in rows]);hi=np.array([q[3] for q in rows])
  def inspect(dx=0):
   offset=np.array([[dx if q[0] in ['shuttle','lower','upper'] else 0,0,0] for q in rows])
   x=lo+offset;y=hi+offset
   overlap=np.minimum(y[:,None,:],y[None,:,:])-np.maximum(x[:,None,:],x[None,:,:])
   c=Counter()
   for i,j in zip(*np.where(np.triu(overlap.min(-1)>.01,1))):
    A,B=rows[i],rows[j]
    c[str(A[:2])+' '+str(B[:2])]+=1
    if c[str(A[:2])+' '+str(B[:2])]==1:print(A[:2],x[i].round(1),B[:2],x[j].round(1),overlap[i,j].round(1))
   print(key,dx,sum(c.values()))
  inspect()
  if key!='R':inspect(60 if key=='G' else 120)
