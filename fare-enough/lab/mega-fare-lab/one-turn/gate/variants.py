"""Sand3D L216, L264, L192. Run in gate/ with the environment described in CAD.md."""
from gates import *
from math import degrees
import bpy
from mathutils.bvhtree import BVHTree
from itertools import combinations
MODELS={'L216':(55,8),'L264':(65,4),'L192':(45,4)}
def hopper(slope,mouth):
    tube=drill(block('18mm_bore',-24,24,-24,24,18.2,45,MINT,.4))
    s.cut(tube,block('neck_core',-9,9,-9,9,18,46,INK))
    f=s.loft(str(slope)+'deg_hopper',s.at(s.rect(26,26),z=45),s.at(s.rect(136,136),z=mouth))
    step=2/tan(radians(slope))
    s.cut(f,s.loft('void',s.at(s.rect(18-step,18-step),z=44),s.at(s.rect(128+step,128+step),z=mouth+1)))
    s.cut(f,s.at(s.cylinder('pushrod_bore',3.7,28),-40,0,58,ry=90))
    paint(f,TEAL,.45)
    return cabinet(C,tube,f,mouth)

def stirrer():
    x=-118
    paddle=block('D_paddle',-12.5,-9.5,-6,6,54.5,61.5,'#EE4D8A')
    rod=paint(s.at(s.cylinder('D_pushrod',3,86.5),-99,0,58,ry=90),INK)
    slider=block('D_carrier',x-19,x+19,-8,8,54,62,TEAL)
    pts=[(x-16,62),(x+16,62),(x+16,64.65)]
    for i in range(9,-1,-1):
        for sign,d in [(1,-1.35),(1,.95),(-1,.95),(-1,-1.35)]:
            pts.append((x+(i-4.5)*pi+sign*(pi/4-.065-d*tan(radians(20))),66+d))
    pts.append((x-16,64.65))
    rack=paint(s.at(s.extrude('D_rack',s.poly(pts),8),y=4,rx=90),IVORY)
    drive=s.group('07_slider',slider,rack,paddle,rod)
    gear=paint(s.at(s.gear('D_24T',24,1,8,bore=4.95),x,4,78,rx=90),SUN)
    shaft=axle('D_shaft',x,-7,78,4.8,27,INK)
    mark=block('D_index',x-1,x+1,-4.6,-4,81,88,BLUE)
    rotor=s.group('08_pinion',gear,shaft,mark)
    parts=[block('D_plinth',-144,-120,-24,108,-106,-96,INK),
           block('D_88013',x-20,x+20,20,92,58,98,IVORY),
           block('D_bracket',x-20,x+20,20,48,-96,58,TEAL),
           block('D_rail',-140,-90,-9,9,46,53.8,TEAL),
           block('D_support',-140,-112,-9,9,-96,46,TEAL),
           block('D_guide_beam',-90,-31,-10,10,52,53.8,TEAL)]
    for xx in [-85,-42]:
        parts.append(paint(s.at(s.tube('D_bearing',8.4,3.4,8),xx,0,58,ry=90),IVORY))
    return drive,rotor,s.group('09_driver',*parts)

def make(name,fill):
    slope,stroke=MODELS[name]
    mouth=45+55*tan(radians(slope))
    s.empty_scene()
    s.units('mm')
    s.facets(32,smooth=True)
    A,pa=gears('A')
    Cc,pc=gears('C')
    D,pd,frame=stirrer()
    flag=vane()
    parts=[hopper(slope,mouth),A,pa,Cc,pc,base(mouth),cassette(),chute(),flag,D,pd,frame]
    if fill:parts.append(gauges(C,mouth,[]))
    m=s.assembly(name,*parts,origin=s.Frame(),lower=s.Frame((56,0,20)),upper=s.Frame((-56,0,38)),pivot=s.Frame((-20,-32,-42)),pin=s.Frame((-118,0,78)))
    for t,blade,rotor,pt in [('A',A,pa,m.lower),('C',Cc,pc,m.upper)]:
        s.joint(t+'_slide',blade,m.origin,kind='prismatic',axis='+X',range=(0,18))
        s.joint(t+'_turn',rotor,pt,axis='-Y',range=(0,86))
    s.joint('B_flag',flag,m.pivot,axis='-X',range=(0,80))
    s.joint('D_paddle_X',D,m.origin,kind='prismatic',axis='+X',range=(0,stroke))
    s.joint('D_turn',pd,m.pin,axis='-Y',range=(0,degrees(stroke/12)))
    return m

def audit(name,m):
    stroke=MODELS[name][1]
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.name.startswith('gauge')]
    dynamic={o for o in meshes if o.parent.name[:2] in ['01','02','06','07','08']}
    def shape(ob):
        points=[ob.matrix_world@v.co for v in ob.data.vertices]
        return [(min(v),max(v)) for v in zip(*points)], BVHTree.FromPolygons(points,[p.vertices[:] for p in ob.data.polygons])
    cache={}
    found=set()
    for i in range(101):
        t=i/100
        d=stroke*(1-cos(6*pi*t))/2
        s.pose(m,d,joint='D_paddle_X')
        s.pose(m,degrees(d/12),joint='D_turn')
        s.pose(m,80*t,joint='B_flag')
        for tag,mm in positions(t).items():
            s.pose(m,mm,joint=tag+'_slide')
            s.pose(m,degrees(mm/12),joint=tag+'_turn')
        bpy.context.view_layer.update()
        p=bpy.context.scene.objects['D_paddle'].matrix_world.translation
        assert abs(p.x+11-d)<1e-4 and abs(p.z-54.5)<1e-4
        for o in (dynamic if i else meshes):cache[o]=shape(o)
        for a,b in combinations(meshes,2):
            if i and a not in dynamic and b not in dynamic:continue
            ba,ta=cache[a]
            bb,tb=cache[b]
            if all(min(y,v)-max(x,u)>.002 for (x,y),(u,v) in zip(ba,bb)) and ta.overlap(tb):found.add((a.name,b.name))
    print(name, 'sampled surface conflicts:',sorted(found))
    assert not found

def readback(path,stroke):
    raw=path.read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size])
    clip=doc['animations'][0]
    assert len(clip['channels'])==6
    assert len([n for n in doc['nodes'] if 's3d_joint' in n.get('extras',{})])==7
    for c in clip['channels']:
        key=doc['nodes'][c['target']['node']]['name']
        sampler=clip['samplers'][c['sampler']]
        item=doc['accessors'][sampler['output']]
        off=28+size+doc['bufferViews'][item['bufferView']]['byteOffset']
        dim=3 if item['type']=='VEC3' else 4
        assert item['count']==301
        for i in range(301):
            t=i/300
            d=stroke*(1-cos(6*pi*t))/2 if key[0]=='D' else positions(t)[key[0]]
            expected=[d,0,0] if dim==3 else [0,0,sin(d/24),cos(d/24)]
            values=struct.unpack_from('<'+'f'*dim,raw,off+i*4*dim)
            assert max(abs(x-y) for x,y in zip(expected,values))<1e-5
    print(path,'verified 6 x 301 keys')
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--model',choices=MODELS)
    ap.add_argument('--audit',action='store_true')
    ap.add_argument('--empty',action='store_true')
    args=ap.parse_args()
    for name in ([args.model] if args.model else MODELS):
        m=make(name,not args.empty)
        path=Path(name+('-empty' if args.empty else '')+'.glb')
        s.export(m,str(path))
        animate(path,name,MODELS[name][1])
        readback(path,MODELS[name][1])
        if args.audit:audit(name,m)
