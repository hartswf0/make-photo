"""L285 • Sand3D 1.8.0 nominal cassette, mm, +Z up. Front at -Y.
Run with Python 3.13, sand3d and bpy, beside ../sand/machine.py.
"""
import sys, json, math, struct, argparse
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'sand'))
from machine import s, Spec, paint, block, cabinet, gauges, axle, INK, SUN, TEAL, RED, MINT, IVORY, BLUE
from math import pi, tan, radians, sin, cos
C=Spec(sleeve_id=18,bin_height=112)
PINS={'A':(56,0,47,RED),'C':(-56,18,-65,BLUE)}
def drill(body,side=0):
    for dx in (-16,16):
        for dy in (-16,16):
            if side*dy>=0:
                s.cut(body,s.at(s.cylinder('cut',3.3,54),dx,dy,-7))
    return body
def feed():
    # Sleeve starts above the upper tail, which extends outside the ideal simulated gate.
    tube=drill(block('18mm_bore',-24,24,-24,24,18.2,45,MINT,.4))
    s.cut(tube,block('neck_core',-9,9,-9,9,18,46,INK))
    f=s.loft('45deg_hopper',s.at(s.rect(26,26),z=45),s.at(s.rect(136,136),z=100))
    s.cut(f,s.loft('void',s.at(s.rect(16,16),z=44),s.at(s.rect(130,130),z=101)))
    paint(f,TEAL,.45)
    return cabinet(C,tube,f,100)

def gears(tag):
    x,h,u,col=PINS[tag]
    left,right=(-9,91) if tag=='A' else (-109,-9)
    blade=block(tag+'_blade',left,right,-11,11,h-2,h,col)
    mount=block(tag+'_carrier',u-19,u+19,-11,11,h,h+4,col)
    for dx in (-12,12):
        for dy in (-8,8):
            for obj in [blade,mount]:
                s.cut(obj,s.at(s.cylinder('seat',2.2,8),u+dx,dy,h-3))
    # Nominal 20° module-one rack. Match the central gap to the pinion at home.
    a=tan(radians(20))
    centers=[x-3*pi+(i-4.5)*pi for i in range(10)]
    vertices=[(u-16,h+4),(u+16,h+4),(u+16,h+6.65)]
    for xc in reversed(centers):
        for direction,level in [(1,-1.35),(1,.95),(-1,.95),(-1,-1.35)]:
            vertices.append((xc+direction*(pi/4-.065-level*a),h+8+level))
    vertices.append((u-16,h+6.65))
    rack=paint(s.at(s.extrude(tag+'_rack',s.poly(vertices),8),y=4,rx=90),IVORY)
    studs=[]
    for delta in [-12,-4,4,12]:
        studs.append(paint(s.at(s.cylinder('stud',4.8,1.6),u+delta,0,h+4),col))
        s.cut(rack,s.at(s.cylinder('stud_socket',4.94,1.85),u+delta,0,h+3.9))
    moving=s.group('01_'+tag+'_slider',blade,mount,rack,*studs)
    gear=paint(s.at(s.gear(tag+'_24T',24,1,8,bore=4.95),x,4,h+20,rx=90),SUN)
    hub=axle(tag+'_shaft',x,-7,h+20,4.8,27,INK)
    spoke=block(tag+'_mark',x-1,x+1,-4.6,-4,h+23,h+30,col)
    rotor=s.group('02_'+tag+'_drive',gear,hub,spoke)
    return moving,rotor

def base(mouth=100):
    p=[block('plinth',-120,120,-136,108,-106,-96,INK),
        block('88012_hub',-52,52,44,104,-96,-56,IVORY)]
    for x in [-96,80]:
        for y in [-80,64]:
            p.append(block('upright',x,x+16,y,y+16,-96,mouth-9,TEAL))
    for y in [-80,68]:
        p.append(block('beam',-96,96,y,y+12,mouth-9,mouth,SUN))
    for tag,(x,h,u,col) in PINS.items():
        p.extend([block(tag+'_88013',x-20,x+20,20,92,h,h+40,IVORY),
                  block(tag+'_cradle',x-20,x+20,20,44,-96,h,TEAL),
                  block(tag+'_index',x-12,x+12,19,20,h+31,h+39,col)])
        # Load-bearing support under the long blade tails.
        l,r=(27,88) if tag=='A' else (-88,-27)
        p.append(block(tag+'_shoe',l,r,-11,11,h-10,h-2.2,TEAL))
        p.append(block(tag+'_shoe_foot',l,r,-9,9,-96,h-10,TEAL))
    return s.group('03_frame',*p)

def cassette():
    p=[]
    for y in [-24,11.2]:
        for z in [-2,16]:
            p.append(drill(block('slide_fence',-24,24,y,y+12.8,z,z+2.2,TEAL),y))
    for z1,z2 in [(-6,-2),(.2,16)]:
        core=drill(block('window',-24,24,-24,24,z1,z2,MINT,.5))
        s.cut(core,block('window_cut',-9,9,-9,9,z1-1,z2+1,INK))
        p.append(core)
    for y in [-17,13.5]:
        p.append(block('exit_y',-13.5,13.5,y,y+3.5,-38,-6,MINT,.45))
    for x in [-17,13.5]:
        p.append(block('exit_x',x,x+3.5,-17,17,-38,-6,MINT,.45))
    for x in [-23,17]:
        p.append(block('post',x,x+6,12,22,-96,-6,TEAL))
    return s.group('04_body',*p)

def chute():
    p=[]
    for name,w,x,z1,z2,col in [('ramp',24,-12,-72,-68,IVORY),('cheek',4,-16,-72,-56,SUN),('cheek',4,12,-72,-56,SUN)]:
        profile=s.poly([(16,z1),(-64,z1-24),(-64,z2-24),(16,z2)])
        p.append(paint(s.at(s.extrude(name,profile,w),x=x,rx=90,rz=90),col))
    p.append(block('ramp_support',-12,12,8,16,-96,-74.4,TEAL))
    p.extend([block('bin',-24,24,-128,-64,-96,-92,IVORY),block('lip',-24,24,-128,-120,-92,-71,RED),
              block('45605_B',-60,-28,-44,-20,-66,-34,IVORY),
              block('B_bracket',-60,-28,-44,-20,-96,-66,TEAL),
              block('B_lens',-28,-27,-39,-25,-59,-45,INK)])
    for x in [-24,16]:p.append(block('edge',x,x+8,-120,-64,-92,-71,RED))
    for x in [-20,16]:
        p.append(block('vane_pillar',x,x+4,-36,-28,-96,-45,TEAL))
        p.append(paint(s.at(s.tube('vane_bushing',6,4.15,4),x,-32,-42,ry=90),IVORY))
    return s.group('05_collector',*p)

def vane():
    def disc(name,x,y,z,d,L,color):
        return paint(s.at(s.cylinder(name,d,L),x,y,z,ry=90),color)
    q=10/math.sqrt(2)
    v=block('light_vane',-8,8,-33,-31,-70,-42,SUN)
    s.cut(v,disc('void',-9,-32,-42,4.02,18,INK))
    return s.group('06_flag',disc('pivot',-20,-32,-42,4,40,INK),v,
        disc('black_sector',-21,-32,-42,32,1,INK),
        disc('white_mark',-21.1,-32+q,-42-q,6,.1,IVORY))

def build(fill=True):
    s.empty_scene()
    s.units('mm')
    s.facets(32,smooth=True)
    A,pa=gears('A')
    Cc,pc=gears('C')
    flag=vane()
    parts=[feed(),A,pa,Cc,pc,base(),cassette(),chute(),flag]
    if fill: parts.append(gauges(C,100,[]))
    m=s.assembly('L285',*parts,origin=s.Frame(),lower=s.Frame((56,0,20)),upper=s.Frame((-56,0,38)),pivot=s.Frame((-20,-32,-42)))
    for t,blade,rotor,frame in [('A',A,pa,m.lower),('C',Cc,pc,m.upper)]:
        s.joint(t+'_slide',blade,m.origin,kind='prismatic',axis='+X',range=(0,18))
        s.joint(t+'_turn',rotor,frame,axis='-Y',range=(0,86))
    s.joint('B_flag',flag,m.pivot,axis='-X',range=(0,80))
    return m

def positions(t):
    def ramp(start):return min(1,max(0,(t-start)/.07))
    return {'A':18*(ramp(.26)-ramp(.60)),'C':18*(ramp(.30)-ramp(.77))}

def animate(path,model='L285',stroke=0):
    raw=path.read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size])
    blob=bytearray(raw[28+size:])
    ids={n['name']:i for i,n in enumerate(doc['nodes'])}
    def stream(values,kind):
        payload=struct.pack('<'+'f'*sum(map(len,values)),*(x for row in values for x in row))
        doc['bufferViews'].append(dict(buffer=0,byteOffset=len(blob),byteLength=len(payload)))
        blob.extend(payload)
        accessor=dict(bufferView=len(doc['bufferViews'])-1,componentType=5126,count=len(values),type=kind)
        if kind=='SCALAR':accessor.update(min=values[0],max=values[-1])
        doc['accessors'].append(accessor)
        return len(doc['accessors'])-1
    n=300 if stroke else 100
    times=[i/n for i in range(n+1)]
    t=stream([[2.4*i] for i in times],'SCALAR')
    tracks=[]
    for tag in PINS:
        travel=[positions(i)[tag] for i in times]
        tracks.append((tag+'_slide','translation',stream([[d,0,0] for d in travel],'VEC3')))
        tracks.append((tag+'_turn','rotation',stream([[0,0,sin(d/24),cos(d/24)] for d in travel],'VEC4')))
    if stroke:
        travel=[stroke*(1-cos(6*pi*i))/2 for i in times]
        tracks.append(('D_paddle_X','translation',stream([[d,0,0] for d in travel],'VEC3')))
        tracks.append(('D_turn','rotation',stream([[0,0,sin(d/24),cos(d/24)] for d in travel],'VEC4')))
    doc['animations']=[dict(name=model+' nominal 2.4s',samplers=[dict(input=t,output=k,interpolation='LINEAR') for _,_,k in tracks],
          channels=[dict(sampler=i,target=dict(node=ids[name],path=channel)) for i,(name,channel,_) in enumerate(tracks)])]
    doc['buffers'][0]['byteLength']=len(blob)
    raw=json.dumps(doc,separators=(',',':')).encode()
    raw+=b' '*(-len(raw)%4)
    path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(raw)+len(blob),len(raw),b'JSON')+raw+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--empty',action='store_true')
    ap.add_argument('--out',default='gates.glb')
    a=ap.parse_args()
    m=build(not a.empty)
    s.export(m,a.out,trace=True)
    animate(Path(a.out))
