"""Check independent angular samples on the Sand3D scene and exported glTF data."""
from machine import build, Spec, phase, s, bpy
import json,struct,math,itertools
from mathutils.bvhtree import BVHTree

import argparse
p=argparse.ArgumentParser(description=__doc__)
p.add_argument("--d6",action="store_true")
d6=p.parse_args().d6
if d6:
    import d6 as alt
    c=alt.C
    m=alt.build(False)
else:
    c=Spec()
    m=build(c)
scene=bpy.context.scene
def bound(ob):
    pts=[ob.matrix_world@v.co for v in ob.data.vertices]
    return [(min(v),max(v)) for v in zip(*pts)]
def tree(ob):
    pts=[ob.matrix_world@v.co for v in ob.data.vertices]
    return BVHTree.FromPolygons(pts,[p.vertices[:] for p in ob.data.polygons])
def scan(group):
    moving=[o for o in scene.objects if o.type=="MESH" and o.parent.name[:2] in group]
    static=[o for o in scene.objects if o.type=="MESH" and o not in moving]
    # AABB broad phase rejects face-only contact. BVH checks intersecting surfaces only.
    pairs=itertools.chain(itertools.product(moving,static),
                          ((a,b) for a,b in itertools.combinations(moving,2) if a.parent!=b.parent))
    boxes={o:bound(o) for o in moving+static}
    for a,b in pairs:
        overlap=[min(y,v)-max(x,u) for (x,y),(u,v) in zip(boxes[a],boxes[b])]
        if min(overlap)<0.002: continue
        if tree(a).overlap(tree(b)): raise AssertionError((a.name,b.name,angle,overlap))
for angle in range(0,361,5):
    if d6: s.pose(m,2*(1-math.cos(3*math.radians(angle))),joint="stir_X")
    dx=phase(m,c,angle)
    pin=scene.objects["eccentric_pin"].matrix_world.translation
    nose=scene.objects["nose"].matrix_world.translation
    assert abs(pin.x+80-dx)<.001 and abs(pin.z-9.6-24*math.sin(math.radians(angle)))<.001
    assert abs(nose.x-16-dx)<.001
    if d6:
        a=scene.objects["stir_paddle"].matrix_world.translation
        assert abs(a.x+12-2*(1-math.cos(3*math.radians(angle))))<.001
    scan({"02","03","08"})
for angle in range(0,81,5):
    s.pose(m,angle,joint="exit_vane")
    bpy.context.view_layer.update()
    if angle==45:
        mark=scene.objects["white_mark"].matrix_world.translation
        assert abs(mark.y+16)<.001 and abs(mark.z+50)<.001
    scan({"07"})
raw=open("d6.glb" if d6 else "machine.glb","rb").read()
assert len(raw)==struct.unpack_from("<I",raw,8)[0]
n=struct.unpack_from("<I",raw,12)[0]
doc=json.loads(raw[20:20+n])
assert len(doc["animations"][0]["channels"])==2+int(d6)
assert len([x for x in doc["nodes"] if "s3d_joint" in x.get("extras",{})])==3+int(d6)
assert len([x for x in doc["nodes"] if x.get("name","").startswith("gauge") and x["translation"][1]>=(alt.MOUTH-.01 if d6 else 143.99)])==320
print(f"PASS 73 drive positions, 17 independent vane positions, 320 bulk gauges, {3+int(d6)} joints, {2+int(d6)} glTF channels")
