"""Stationary cell wall and moving tile tray, one isolated row. Stud pairing uses exact nominal cell indices."""
import json,collections
from pathlib import Path
parts=json.load(open('../../ldraw/partmap.json'))['parts']
I='1 0 0 0 1 0 0 0 1'
C='0 0 -1 0 1 0 1 0 0'
refs={'cells':[],'slider':[]}; seen={};links=collections.defaultdict(set)
def add(g,n,x,z,y,l,b=1,cross=False,color=1):
    part=str(n)+'.dat';assert part in parts
    if cross:l,b=b,l
    # Positions measured in LDU relative to x=0 at rightmost divider center.
    refs[g].append(f'1 {color} {20*x+10*l} {y} {20*z+10*b} {C if cross else I} {part}')
    id=len(refs[g])
    for u in range(x,x+l):
        for v in range(z,z+b):
            key=g,u,v,y
            assert key not in seen,key
            seen[key]=id
            contact=seen.get((g,u,v,y+(24 if g=='cells' else 8)))
            if contact:links[g,id].add(contact);links[g,contact].add(id)
def wall(x,z,y,l,cross=False):
    add('cells',{1:3005,2:3004,3:3622,4:3010,6:3009,8:3008,10:6111}[l],x,z,y,l,1,cross,15 if y==-50 else 1)
for y in [-26,-50,-74]:
    for i in range(16):
        wall(-60+4*i,-1 if y==-50 else (-2 if i%2==(0 if y==-26 else 1) else -1),y,3 if y==-50 else 4,True)
    for z in [-2,2]:
        start=-60
        for i in range(62):
            x=i-60
            if x==1 or (y!=-50 and i%8==(0 if (z==-2)==(y==-26) else 4)):
                while x>start:
                    l=min(10,x-start)
                    if l in [9,7,5]:l-=1
                    wall(start,z,y,l);start+=l
                start+=1
for i in range(7):add('slider',3035,-62+8*i,-2,8,8,4,color=71)
for z in [-2,0]:
    add('slider',3795,-6,z,8,6,2,color=71)
    x=-62
    for length in [3]+[4]*14+[3]:
        add('slider',87079 if length==4 else 26603,x,z,0,length,2,color=14)
        x+=length
for g in refs:
    connected={1}
    for _ in refs[g]:
        connected.update(set.union(*(links[g,i] for i in connected)))
    assert len(connected)==len(refs[g]),g
out=['0 FILE magazine.ldr','0 Isolated 15-cell slider cartridge, no support fixture']
for g in refs:out+= [f'1 16 {(-10 if g=="cells" else 0)} 0 {(-10 if g=="cells" else 0)} {I} {g}.ldr']
for g in refs:out += [f'0 FILE {g}.ldr','0 '+g]+refs[g]
Path('magazine.mpd').write_text('\n'.join(out+['0 NOFILE','']))
print({k:len(v) for k,v in refs.items()})
