"""Sand3D 1.8.0 • single-pocket dispenser • millimetres, Z up, front at -Y.
Run with Python 3.13. Each pose describes kinematics only.
"""
import argparse, math, json, struct
from pathlib import Path
from dataclasses import dataclass
import sand3d as s
import bpy

INK, TEAL, SUN, RED, IVORY, MINT, BLUE = '#162B3B','#006D71','#FFB000','#E64628','#F5EBD5','#8FE2D6','#2466CF'
PALETTE = [RED, SUN, IVORY, BLUE, '#F08EB1', '#09A671']

@dataclass(frozen=True)
class Spec:
    d:float=16.
    bin_width:float=128.
    bin_height:float=115.2
    sleeve_id:float=19.
    pocket:float=24.
    crank_radius:float=24.
    @property
    def throw(self): return 2*self.crank_radius
    @property
    def shaft(self): return -80+self.crank_radius
    def check(self):
        assert 15.5 <= self.d <= 16.5
        assert self.d < self.sleeve_id < 21.5
        assert self.bin_height > 12.8 and self.bin_width==128
        assert self.pocket == 24 and self.crank_radius == 24, "Re-index brick supports before changing stud pitch"
        # A single sphere fits. No two spheres fit fully inside a closed rectangular pocket.
        assert self.d < 19.2
        assert math.hypot(self.pocket-self.d,self.pocket-self.d,19.2-self.d) < self.d
        assert self.throw - self.pocket/2 - self.sleeve_id/2 > 0

def paint(o,color,alpha=1):
    s.material(o,"glossy_plastic",color,roughness=.29,opacity=alpha)
    return o

def block(name,x0,x1,y0,y1,z0,z1,color,alpha=1):
    assert x1>x0 and y1>y0 and z1>z0
    return paint(s.at(s.box(name,x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,z0),color,alpha)

def axle(name,x,y,z,d,length,color):
    return paint(s.at(s.cylinder(name,d,length),x,y,z,rx=-90),color)

def ring(name,r,R,z,h,col):
    p=s.box(name,2*R,2*R,h)
    s.cut(p,s.at(s.box("void",2*r,2*r,h+2),z=-1))
    return paint(s.at(p,z=z),col)

def deck(c):
    f=block("fixed_bed",-92,76,-28,28,-9.6,0,IVORY)
    s.cut(f,block("exit_cutter",c.throw-12,c.throw+12,-12,12,-11,1,INK))
    roof=block("fixed_shear_plate",-12,76,-28,28,22.4,28.8,TEAL,.65)
    s.cut(roof,block("sleeve_seat",-13,12,-12,12,20,30,INK))
    rails=[block("rail",-92,76,y,y+8,0,22.4,TEAL) for y in [-28,20]]
    return s.group("01_bed_and_rails",f,roof,*rails)

def carriage(c,h=19.2):
    p=[block("tail",-92,-20,-20,20,0,h,RED),
       block("ramp_bed",-20,-12,-12,12,0,h-6.4,RED),
       block("nose",12,20,-20,20,0,h,RED)]
    for y in [-20,12]:
        p.append(block("pocket_wall",-20,12,y,y+8,0,h,RED))
    for y in [-4,4,12]:
        shape=s.poly([(-20,h-6.4),(-12,h-6.4),(-12,h-4.8),(-20,h)])
        p.append(paint(s.at(s.extrude("slope_54200_envelope",shape,8),y=y,rx=90),SUN))
    p += [block("standoff",-92,-68,-20,20,h,41.6,RED),
          block("overpass",-92,-68,-60,20,41.6,51.2,RED)]
    for x in [-92,-76]: p.append(block("fork_tine",x,x+8,-60,-44,-25.6,41.6,RED))
    return s.group("02_moving_carriage",*p)

def crank(c):
    arm=s.extrude("three_stud_throw",s.slot(c.crank_radius+8,8),8)
    s.hole(arm,4.85,on=[(-12,0),(12,0)])
    arm=paint(s.at(arm,c.shaft-12,-68,9.6,rx=-90),SUN)
    return s.group("03_crank",arm,axle("drive",c.shaft,-76,9.6,4.8,16,INK),
          axle("eccentric_pin",-80,-68,9.6,4.8,24,INK),
          paint(s.at(s.tube("follower",7.6,4.9,15.8),-80,-59.9,9.6,rx=-90),IVORY))

def feed(c):
    tube=paint(s.at(s.tube("removable_feed",22,c.sleeve_id,34.4),z=20),MINT,.4)
    funnel=s.loft("square_funnel",s.at(s.rect(24,24),z=54.4),s.at(s.rect(132,132),z=144))
    # Interior surface extrapolates 19 -> 128 across 89.6 mm, overshoots for a clean cut.
    hole=s.loft("funnel_void",*[s.at(s.rect(w,w),z=h) for h,w in
            [(53.4,c.sleeve_id-(128-c.sleeve_id)/89.6),(145,128+(128-c.sleeve_id)/89.6)]])
    s.cut(funnel,hole)
    paint(funnel,TEAL,.66)
    return cabinet(c,tube,funnel,144)

def cabinet(c,tube,funnel,mouth):
    r=c.bin_width/2
    z=mouth+c.bin_height
    parts=[tube,funnel,ring("base_band",r,72,mouth,6.4,TEAL),ring("rim",r,72,z-6.4,6.4,TEAL)]
    for y in [-66,64]:
        parts.append(block("window",-64,64,y,y+2,mouth+6.4,z-6.4,MINT,.17))
    for x in [-66,64]:
        parts.append(block("side_window",x,x+2,-64,64,mouth+6.4,z-6.4,MINT,.17))
    for x in [-72,64]:
        for y in [-72,64]:
            parts.append(block("corner",x,x+8,y,y+8,mouth+6.4,z-6.4,TEAL))
    # Show the stud pitch on the open top rim.
    stud=paint(s.cylinder("rim_stud",4.8,1.8),TEAL)
    frames=[s.Frame((x,y,z)) for x in range(-68,69,8) for y in range(-68,69,8) if max(abs(x),abs(y))==68]
    parts+=s.at(stud,on=frames)
    return s.group("04_hopper",*parts)

def vane():
    # The flag is independent of the motor, actuated only by a passing ball.
    def disk(name,x,y,z,d,L,color):
        return paint(s.at(s.cylinder(name,d,L),x,y,z,ry=90),color)
    q=16/math.sqrt(2)
    return s.group("07_return_vane",disk("sensor_shaft",34,-16,-34,4,28,INK),
        block("light_vane",41,55,-17,-15,-66,-34,SUN),
        disk("black_sector",34,-16,-34,40,1,INK),
        disk("white_mark",33.9,-16+q,-34-q,8,.1,IVORY))

def rack(c,mouth=144):
    p=[block("plinth",-112,96,-160,96,-105.6,-96,INK),
       block("motor_88013_envelope",c.shaft-20,c.shaft+20,-148,-76,-10.4,29.6,IVORY),
       block("motor_mount",c.shaft-20,c.shaft+20,-148,-76,-96,-10.4,TEAL),
       block("hub_88012_envelope",-48,56,32,92,-96,-56,IVORY),
       block("sensor_45605_envelope",-9,23,-28,-4,-66,-34,IVORY),
       block("sensor_mount",-9,23,-28,-4,-96,-66,TEAL),
       block("sensor_window",23,24,-24,-8,-57,-43,INK),
       block("deck_riser",-48,-24,-24,24,-96,-9.6,TEAL),
       block("deck_riser",64,76,-24,24,-96,-9.6,TEAL)]
    for x in [-108,64]:
        for y in [-72,56]:
            p.append(block("tower",x,x+16,y,y+16,-96,mouth-9.6,TEAL))
    for y in [-72,64]:
        p.append(block("crossmember",-108,80,y,y+8,mouth-9.6,mouth,SUN))
    # The two crossmembers require the mouth clear. Relieve their inner edges.
    for bar in p[-2:]:
        s.cut(bar,s.at(s.box("funnel_relief",132,132,16),z=mouth-12))
    # Chute slope is 3:8 and the catch is open to the front.
    for name,w,x0,z0,z1,col in [("chute",24,36,-65,-61,IVORY),("cheek",4,32,-65,-49,SUN),("cheek",4,60,-65,-49,SUN)]:
        shape=s.poly([(16,z0),(-64,z0-30),(-64,z1-30),(16,z1)])
        p.append(paint(s.at(s.extrude(name,shape,w),x=x0,rx=90,rz=90),col))
    p.extend([block("catch",24,72,-128,-64,-96,-91,IVORY),block("lip",24,72,-128,-120,-91,-71,RED)])
    for x in [24,64]: p.append(block("catch_edge",x,x+8,-120,-64,-91,-71,RED))
    return s.group("05_frame_and_electrics",*p)

def load(c):
    # Fit gauges, not a settled granular simulation. Keep the moving pocket unoccupied.
    loc=[]
    for z in [32.,48.]: loc.append((0.,0.,z))
    for z in range(64,144,16):
        # Side clearance along the sloping wall normal.
        avail=c.sleeve_id+(z-54.4)*(128-c.sleeve_id)/89.6-c.d*math.hypot(1,(128-c.sleeve_id)/179.2)
        n=1+int(avail/c.d)
        for i in range(n):
            for j in range(n): loc.append(((i-(n-1)/2)*c.d,(j-(n-1)/2)*c.d,z))
    return gauges(c,144,loc)

def gauges(c,mouth,loc):
    n=int(c.bin_width/c.d)
    layers=min(math.ceil(300/(n*n)),int(c.bin_height/c.d))
    for k in range(layers):
        for i in range(n):
            for j in range(n): loc.append(((i-(n-1)/2)*c.d,(j-(n-1)/2)*c.d,mouth+c.d*(k+.5)))
    out=[]
    with s.facets(14,smooth=True):
        for i,col in enumerate(PALETTE):
            seed=paint(s.sphere("gauge",c.d),col)
            sites=[s.Frame((x,y,z-c.d/2)) for k,(x,y,z) in enumerate(loc) if (17*k+3*(k//7)+(k//11))%len(PALETTE)==i]
            out+=s.at(seed,on=sites)
            for o in out[-len(sites):]: o.data=out[-len(sites)].data
    return s.group("06_static_fit_gauges",*out)

def build(c,fill=False):
    c.check()
    s.empty_scene()
    s.units("mm")
    s.facets(24,smooth=True)
    carrier,wheel=carriage(c),crank(c)
    flag=vane()
    parts=[deck(c),feed(c),rack(c),carrier,wheel,flag]
    if fill: parts.append(load(c))
    m=s.assembly("Gumball",*parts,origin=s.Frame(),pivot=s.Frame((34,-16,-34)),shaft=s.Frame((c.shaft,-64,9.6)))
    s.joint("slide_X",carrier,m.origin,kind="prismatic",axis="+X",range=(0,c.throw))
    s.joint("crank_CW",wheel,m.shaft,kind="continuous",axis="+Y")
    s.joint("exit_vane",flag,m.pivot,axis="-X",range=(0,80))
    return m

def phase(m,c,angle):
    x=c.crank_radius*(1-math.cos(math.radians(angle)))
    s.pose(m,angle,joint="crank_CW")
    s.pose(m,x,joint="slide_X")
    bpy.context.view_layer.update()
    return x


def clip(path,c,stir=0,seconds=2):
    """Add standard, portable glTF rotation/translation channels to a Sand3D home GLB.
    The crank drives the slide. The free exit vane deliberately has no keyframes.
    """
    raw=path.read_bytes()
    size=struct.unpack_from("<I",raw,12)[0]
    doc=json.loads(raw[20:20+size])
    blob=bytearray(raw[28+size:])
    assert len(doc["buffers"])==1 and not doc.get("animations")
    ids={n["name"]:i for i,n in enumerate(doc["nodes"])}
    def stream(values,kind):
        payload=struct.pack("<"+"f"*sum(map(len,values)),*(x for row in values for x in row))
        doc["bufferViews"].append(dict(buffer=0,byteOffset=len(blob),byteLength=len(payload)))
        blob.extend(payload)
        accessor=dict(bufferView=len(doc["bufferViews"])-1,componentType=5126,count=len(values),type=kind)
        if kind=="SCALAR": accessor.update(min=values[0],max=values[-1])
        doc["accessors"].append(accessor)
        return len(doc["accessors"])-1
    n=144
    angles=[2*math.pi*i/n for i in range(n+1)]
    t=stream([[seconds*i/n] for i in range(n+1)],"SCALAR")
    tracks=[("slide_X","translation",stream([[c.crank_radius*(1-math.cos(a)),0,0] for a in angles],"VEC3")),
            ("crank_CW","rotation",stream([[0,0,-math.sin(a/2),math.cos(a/2)] for a in angles],"VEC4"))]
    if stir:
        tracks.append(("stir_X","translation",stream([[stir*(1-math.cos(3*a))/2,0,0] for a in angles],"VEC3")))
    doc["animations"]=[dict(name="Drive only",samplers=[dict(input=t,output=k,interpolation="LINEAR") for _,_,k in tracks],
          channels=[dict(sampler=i,target=dict(node=ids[name],path=channel)) for i,(name,channel,_) in enumerate(tracks)])]
    doc["buffers"][0]["byteLength"]=len(blob)
    raw=json.dumps(doc,separators=(',',':')).encode()
    raw+=b' '*(-len(raw)%4)
    path.write_bytes(struct.pack("<4sIII4s",b"glTF",2,28+len(raw)+len(blob),len(raw),b"JSON")+raw+struct.pack("<I4s",len(blob),b"BIN\0")+blob)

if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--angle",type=float,default=0.)
    ap.add_argument("--height",type=float,default=115.2)
    ap.add_argument("--sleeve",type=float,default=19.)
    ap.add_argument("--animate",action="store_true")
    ap.add_argument("--vane",type=float,default=0.)
    ap.add_argument("--fill",action="store_true")
    ap.add_argument("--trace",action="store_true")
    ap.add_argument("--out",default="machine.glb")
    a=ap.parse_args()
    if a.animate and (a.angle or a.vane or not a.out.endswith(".glb")): ap.error("Animation requires a home GLB")
    c=Spec(bin_height=a.height,sleeve_id=a.sleeve)
    m=build(c,a.fill)
    print("Travel (mm)",phase(m,c,a.angle))
    s.pose(m,a.vane,joint="exit_vane")
    s.export(m,str(Path(a.out)),trace=a.trace)
    if a.animate: clip(Path(a.out),c)
