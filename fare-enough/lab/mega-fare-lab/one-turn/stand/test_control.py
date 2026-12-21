from index_hub import Index
class Motor:
 def __init__(self):self.count=0
 def brake(self):self.power=0
 def dc(self,p):self.power=p;self.count+=1
def init(code=b'V1\n'):
 m=Motor()
 msgs=[]
 x=Index(m,msgs.append)
 x.tick(0,50)
 x.tick(550,50,b'.')
 x.tick(600,50,b'H')
 for j,b in enumerate(code):x.tick(630+10*j,50,bytes([b]))
 return x,m,msgs
for mode in ('pass','stuck','timeout','heartbeat','stop','drift','early','replay','unlit'):
 x,m,l=init(b'V2\n' if mode=='replay' else b'V1\n')
 for t in range(680,5500,10):
  c=b'.' if t%200==0 and mode!='heartbeat' else b''
  if mode=='stop' and t==900:c=b'X'
  level=50 if t<790 or t>=2100 else 4
  if mode=='timeout' and t>=800:level=4
  if mode=='stuck':level=50
  if mode=='early' and t>=890:level=50
  if mode=='drift' and t>2230:level=0
  x.tick(t,level,c)
  if mode=='unlit':break
 if mode=='unlit':
  x=Index(m,l.append);x.tick(0,1,b'.');x.tick(100,1,b'H')
 if mode=='pass':
  assert m.count==1 and x.mode=='READY' and 'OK 1' in l and 'READY 2' in l
 else:
  assert x.mode=='FAULT' and 'OK 1' not in l and m.count==int(mode!='replay')
 assert m.power==0
 print(mode,x.mode,l[-1])
