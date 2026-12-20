from gates import *
from mathutils.bvhtree import BVHTree
import bpy,itertools
m=build(False)
scene=bpy.context.scene
meshes=[o for o in scene.objects if o.type=='MESH']
def poses(f):
    for k,d in positions(f).items():
        s.pose(m,d,joint=k+'_slide')
        s.pose(m,math.degrees(d/12),joint=k+'_turn')
    s.pose(m,80*f,joint='B_flag')
    bpy.context.view_layer.update()
def geometry(ob):
    points=[ob.matrix_world@v.co for v in ob.data.vertices]
    return [(min(v),max(v)) for v in zip(*points)],BVHTree.FromPolygons(points,[p.vertices[:] for p in ob.data.polygons])
seen=set()
for i in range(101):
    f=i/100
    poses(f)
    g={o:geometry(o) for o in meshes if i==0 or o.parent.name[:2] in ['01','02','06']}
    if i==0:base=g.copy()
    else:base.update(g)
    for a,b in itertools.combinations(meshes,2):
        if (a.name,b.name) in seen or (a not in g and b not in g):continue
        ba,ta=base[a]
        bb,tb=base[b]
        overlap=[min(y,v)-max(x,u) for (x,y),(u,v) in zip(ba,bb)]
        if min(overlap)<.002:continue
        if ta.overlap(tb):
            print(a.name,b.name,i,overlap)
            seen.add((a.name,b.name))
print('detected collisions',len(seen))
assert not seen, seen
raw=Path('gates.glb').read_bytes()
assert raw[:4]==b'glTF' and struct.unpack_from('<I',raw,8)[0]==len(raw)
n=struct.unpack_from('<I',raw,12)[0]
d=json.loads(raw[20:20+n])
names=[q['name'] for q in d['nodes']]
assert len([t for t in names if t.startswith('gauge')])==320
assert len([q for q in d['nodes'] if 's3d_joint' in q.get('extras',{})])==5
assert abs(d['nodes'][names.index('L285')]['scale'][0]-.001)<1e-9
clip=d['animations'][0]
assert len(clip['channels'])==4
for c in clip['channels']:
    sampler=clip['samplers'][c['sampler']]
    name=names[c['target']['node']]
    assert name in {'A_slide','A_turn','C_slide','C_turn'}
    item=d['accessors'][sampler['output']]
    offset=d['bufferViews'][item['bufferView']]['byteOffset']+28+n
    dim=3 if name.endswith('slide') else 4
    assert item['count']==101
    for i in range(101):
        v=struct.unpack_from('<'+'f'*dim,raw,offset+i*4*dim)
        x=positions(i/100)[name[0]]
        expected=[x,0,0] if dim==3 else [0,0,sin(x/24),cos(x/24)]
        assert max(abs(a-b) for a,b in zip(v,expected))<.00001
print('PASS 101 poses, 320 static fit gauges, 5 joints and 4 channels with 101 keys each')
