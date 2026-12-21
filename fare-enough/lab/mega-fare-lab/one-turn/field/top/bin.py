"""Nominal 20 x 20 stud open bin. Y=0 is the tiled floor."""
from pathlib import Path
import csv, collections, json, struct, gzip
lib=Path('../../ldraw')
palette=json.loads((lib/'partmap.json').read_text())['parts']
geo=gzip.decompress((lib/'faces.bin').read_bytes())
parts={1:{10:6111,8:3008,6:3009,4:3010},2:{12:2445,10:3832},3:{8:4162,4:2431},4:{12:60479,10:4477}}
mpd=['0 FILE store.ldr','0 Open bin, 160 x 160 mm clear','0 Name: store.ldr','0 Author: Relay']
bom=collections.Counter()
cells={}
seen=set()
for layer in range(-3,15):
 name='course'+str(layer+3)+'.ldr'
 mpd.append('1 16 0 0 0 1 0 0 0 1 0 0 0 1 '+name)
 mpd.append('0 STEP')
mpd.append('0 NOFILE')
def row(group,runs,x,z,top,c,swap):
 for length in runs:
  part=str(parts[group][length])+'.dat'
  w=2 if group==2 else 1
  h=3 if group==1 else 1
  if part not in seen:
   vs=[]
   for _,(offset,n),_ in palette[part]['faces']:
    vs.extend(struct.iter_unpack('<fff',geo[offset:offset+n*4]))
   assert [(min(a),max(a)) for a in zip(*vs)]==[(-10*length,10*length),(-4 if group!=3 else 0,8*h),(-10*w,10*w)],part
   seen.add(part)
  a,b=(w,length) if swap else (length,w)
  for i in range(x,x+a):
   for j in range(z,z+b):
    for k in range(top-h,top):
     assert (i,j,k) not in cells
     cells[i,j,k]=part
  rot='0 0 -1 0 1 0 1 0 0' if swap else '1 0 0 0 1 0 0 0 1'
  mpd.append(f'1 {c} {x*20+a*10-220} {-8*top} {z*20+b*10-220} {rot} {part}')
  bom[part,c]+=1
  if swap:z+=length
  else:x+=length
for layer in range(-3,15):
 name='course'+str(layer+3)+'.ldr'
 mpd.extend(['0 FILE '+name,'0 Course '+str(layer+3),'0 Name: '+name,'0 Author: Relay'])
 if layer<-1:
  for i in range(0,22,2):row(2,[10,12][::1 if i%4 else -1],i if layer==-2 else 0,i if layer==-3 else 0,layer+1,72,layer==-2)
 else:
  if layer==-1:
   for i in range(1,21):row(3,[8,8,4][::1 if i%2 else -1],1,i,0,15,False)
  top=(layer+1)*3;c=15 if layer in (0,13) else 1 if layer!=14 else 4
  for i in (0,21):
   for swap in (True,False):
    full=bool(layer%2)==swap
    run=[8,8,6] if full else [6,10,4]
    if layer==-1:run=[12,10] if full else [10,10]
    s=0 if full else 1
    row(4 if layer==-1 else 1,run[::1 if (layer//2+i)%2 else -1],i if swap else s,s if swap else i,top,c,swap)
 mpd.append('0 NOFILE')
assert len(cells)==22*22*3+(22*22-20*20)*45
Path('store.mpd').write_text('\n'.join(mpd)+'\n')
with open('store.csv','w') as f:
 w=csv.writer(f);w.writerow(['part','color','quantity'])
 for (p,c),n in sorted(bom.items()):w.writerow([p,c,n])
print('Parts',sum(bom.values()))
