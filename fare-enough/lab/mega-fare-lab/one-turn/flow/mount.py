"""One Turn S1 support audit. Python 3, no dependencies.

Run python flow/mount.py [--force N] [--angle DEGREES] [--out PATH].
With LDRAW_ZIP=/path/to/complete.zip read the full LDraw library, otherwise
read its bundled subset. Coordinates are LDraw x right, y down, z toward
the motor body. Forces are signed, with positive F pushing the pin right.
"""
from pathlib import Path
from functools import lru_cache
import argparse, json, math, os, zipfile

CAD = Path(__file__).resolve().parents[1] / 'ldraw'
MM = 0.4
source = os.getenv('LDRAW_ZIP')
archive = zipfile.ZipFile(source) if source else None
files = ({k[6:].lower(): k for k in archive.namelist() if k.lower().startswith('ldraw/')}
         if archive else json.loads((CAD / 'library.json').read_text(encoding='utf-8')))

def data(name):
    k = name.lower().replace(chr(92), '/')
    for f in ('parts/' + k, 'p/' + k, k):
        if f in files:
            return archive.read(files[f]).decode('utf8', 'replace') if archive else files[f]
    raise KeyError(name)

def transform(row, point):
    return tuple(float(row[i+2]) + sum(float(row[5+i*3+j])*point[j] for j in range(3))
                 for i in range(3))

@lru_cache(None)
def triangles(name):
    faces=[]
    for line in data(name).splitlines():
        r=line.split()
        if not r: continue
        if r[0]=='1':
            faces.extend(tuple(transform(r,p) for p in face) for face in triangles(r[14]))
        elif r[0] in ('3','4'):
            p=[tuple(map(float,r[i:i+3])) for i in range(2,len(r),3)]
            faces.append((p[0],p[1],p[2]))
            if r[0]=='4': faces.append((p[0],p[2],p[3]))
    return faces

def clip(poly, axis, edge, sign):
    """Retain the part of a face inside one tile boundary."""
    out=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        u=(a[axis]-edge)*sign
        v=(b[axis]-edge)*sign
        if u>=0: out.append(a)
        if (u<0)!=(v<0):
            out.append(tuple(x+(y-x)*u/(u-v) for x,y in zip(a,b)))
    return out

def world(row):
    for face in triangles(row[14]):
        yield tuple(tuple(v*MM for v in transform(row,p)) for p in face)

def bounds(row):
    pts=[p for face in world(row) for p in face]
    return tuple(tuple(round(op(col),6) for col in zip(*pts)) for op in (min,max))

def gap(motor,tile):
    lo,hi=bounds(tile)
    bottom=[]
    for face in world(motor):
        for axis in (0,2):
            face=clip(clip(face,axis,lo[axis],1),axis,hi[axis],-1)
        bottom.extend(p[1] for p in face)
    if not bottom: return None
    return round(lo[1]-max(bottom),6)

def center(r): return [round(float(p)*MM,6) for p in r[2:5]]

def audit(force=1, angle=90):
    if not (math.isfinite(force) and math.isfinite(angle)): raise ValueError('Finite inputs required')
    groups={}
    for line in (CAD / 'S1.mpd').read_text().splitlines():
        row=line.split()
        if row[:2]==['0','FILE']: group=row[2].split('.')[0]; groups[group]=[]
        if row[:1]==['1']: groups[group].append(row)
    # Fixed S1 submodel convention, no hidden transforms.
    for r in groups['S1']:
        if list(map(float,r[2:14]))!=[0,0,0,1,0,0,0,1,0,0,0,1]:
            raise ValueError('Re-audit transformed S1 subassembly')
    def pick(group,part): return [r for r in groups[group] if r[14]==part+'.dat']
    motor,=pick('drive','22169')
    if list(map(float,motor[5:14]))!=[1,0,0,0,1,0,0,0,1]:
        raise ValueError('Re-audit motor axis')
    shaft,=pick('crank','3705')
    pin,=pick('crank','4519')
    arms=pick('crank','32449')
    bushes=pick('crank','3713')
    pads=sorted(pick('mount','63864'),key=lambda r:center(r)[2])
    feet=pick('mount','2453b')
    if len(feet)!=4 or len(pads)!=2 or len(arms)!=2 or len(bushes)!=2:
        raise ValueError('S1 support topology changed')
    l,r=sorted(set(center(c)[0] for c in feet))
    a,b=[center(p)[2] for p in pads]
    width,depth=r-l,b-a
    posts=sorted([center(c) for c in feet])
    if {(x,z) for x,y,z in posts}!={(x,z) for x in (l,r) for z in (a,b)}:
        raise ValueError('Check irregular supports')
    ybase=max(bounds(c)[1][1] for c in feet)
    ytop,=set(bounds(p)[0][1] for p in pads)
    mx,my,mz=center(motor)
    if abs((l+r)/2-mx)>1e-5: raise ValueError('Check eccentric motor')
    travel=math.dist(center(shaft)[:2],center(pin)[:2])
    if not (center(pin)[1]==my and center(pin)[0]<mx): raise ValueError('Check crank phase')
    aligned=math.dist(center(shaft)[:2],[mx,my])<1e-5
    bushz=[bounds(c)[j][2] for c in bushes for j in (0,1)]
    yp=sum(center(c)[2] for c in bushes)/len(bushes)  # yoke centre along z
    face=min(p[2] for tri in world(motor) for p in tri)
    armz=sum(center(c)[2] for c in arms)/len(arms)
    checks=[dict(center_mm=center(p),clearance_mm=gap(motor,p)) for p in pads]
    contact=all(p['clearance_mm'] is not None and abs(p['clearance_mm'])<1e-5 for p in checks)
    # Reject any change to the manually inspected load path rather than infer pin fit from AABBs.
    from collections import Counter
    mount=Counter(row[14] for row in groups['mount'])
    known=(mount==Counter({'63864.dat':2,'2453b.dat':4,'3005.dat':8,'3024.dat':8}) and
           len(groups['drive'])==1)
    # Output shaft excluded. Search all other parts for possible housing restraints.
    mlo,mhi=bounds(motor)
    nearby=[]
    for group,rows in groups.items():
        if group in ('S1','crank','drive','mount'): continue
        for row in rows:
            # Group repeated shapes and compute exact transformed vertex bounds once.
            lo,hi=box(row)
            if all(x<=v+1e-5 and y>=u-1e-5 for x,y,u,v in zip(lo,hi,mlo,mhi)):
                nearby.append([group,row[14],center(row)])
    known=known and not nearby
    arm=travel*math.sin(math.radians(angle))
    # Roll from transverse force times height plus the crank torque. Include torque once.
    rail_lever=ytop-my+arm
    foot_lever=ybase-my+arm
    aft=(a-yp)/depth
    near=-(1+aft)
    assert abs(near+aft+1)<1e-8 and abs(a*near+b*aft+yp)<1e-7
    def rounded(x): return round(x,6)
    def roll(h):
        return dict(roll_Nmm=rounded(force*h),vertical_transfer_N_per_side=rounded(abs(force*h/width)),
                    centered_total_preload_N_at_first_lift=rounded(2*abs(force*h/width)))
    return {
        'assembly':'ldraw/S1.mpd',
        'source':'LDraw official surfaces, S1 placements, 0.4 mm/LDU. Positive y downward.',
        'gate':'FAIL' if not contact or known else 'UNVERIFIED',
        'checks':{
          'pad_contact':contact,
          'positive_motor_retention':'ABSENT' if known else 'RECHECK',
          'external_crank_bearing':'ABSENT' if known else 'RECHECK',
          'post_diagonal_or_side_bracing':'ABSENT' if known else 'RECHECK',
          'shaft_axis_aligned':aligned,
          'other_housing_bounds_candidates':nearby,
          'path':'The 22169 housing clears the cradle tiles. The load path to the posts is open. The output axle cannot restrain housing roll.' if known and not contact else 'Reinspect the load path.'},
        'geometry_mm':{
          'motor_origin':center(motor),'output_face_z':rounded(face),'shaft_z':[bounds(shaft)[i][2] for i in range(2)],
          'shaft_past_output_face':rounded(bounds(shaft)[1][2]-face),
          'crank_pair_midplane_z':rounded(armz),'face_to_crank_pair':rounded(face-armz),
          'crank_radius':rounded(travel),'yoke_midplane_z':rounded(yp),
          'face_to_yoke_midplane':rounded(face-yp),'possible_face_to_bush_range':[rounded(face-max(bushz)),rounded(face-min(bushz))],
          'pads':checks,'post_x':[l,r],'post_z':[a,b],'lateral_spacing':rounded(width),'fore_aft_spacing':rounded(depth),
          'base_y':ybase,'post_stack_height_to_tile':rounded(ybase-ytop),'shaft_above_tile':rounded(ytop-my),
          'shaft_above_base':rounded(ybase-my)},
        'ideal_restrained_example':{
          'interpretation':'Required reactions if rebuilt with rigid positive restraints at the indicated rows. The current layout cannot supply these as modelled.',
          'angle_deg':angle,'pin_force_x_N':force,
          'crank_moment_Nmm':rounded(force*arm),
          'output_face_bending_Nmm':rounded(abs(force*(face-yp))),
          'row_reactions_x_N':[rounded(near*force),rounded(aft*force)],
          'tile_plane':roll(rail_lever),'base_plane':roll(foot_lever)},
        'model':[
          'F is signed horizontal pin force in N. Default 1 N is a unit load. Angle starts at the left dead centre and increases as in motion.mjs.',
          'Moment about z equals F r sin(angle). Do not infer a finite peak pin force from motor torque at dead centre.',
          'Bending is a section moment at the output face with the pin load centred on both bushes. The internal bearing location and capacity are unknown.',
          'Rigid end rows at z=a and b give Rb = F (a - zpin)/(b - a) and Ra = -F - Rb. Rows are totals across two posts.',
          'Roll at level y is F (y - yshaft + r sin(angle)). A lateral pair separated by w transfers |roll| / w from one side to the other.',
          'Preload threshold assumes a centred vertical load and unanchored rigid rails. It is a local uplift screen, not whole-machine tipping capacity. No pin friction, inertia, wear or compliance included.'],
        'redesign_and_catch_tests':[
          'Replace loose tiles with a pinned Technic motor cage braced on both sides back to a common base. Add a coaxial outer axle support close to the crank and positive axial stops. Recheck fit, shaft engagement and the full sweep.',
          'With power removed, verify flush seating and restraint under alternating lateral pulls at the pin. Measure pull with a gauge and record flex and shaft runout at both dead centres and midstroke. Reject lift, slip, collision, binding or permanent set.',
          'Use a guarded inert-ball rig and a sensor at the catch cup. Count zero, one and multiple arrivals independently of encoder completion, including the interval after motion stops.',
          'Measure actual force versus phase, output torque, current, temperature and mount deflection under load before setting a limit. Verify shutdown on an instrumented obstruction without a forced stall. No energetic test is approved by these calculations.']}
    
@lru_cache(None)
def cached_box(name,orientation):
    matrix=['1','16','0','0','0',*orientation,name]
    return bounds(matrix)

def box(row):
    base=center(row)
    return tuple([a+b for a,b in zip(p,base)] for p in cached_box(row[14],tuple(row[5:14])))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--force',type=float,default=1.)
    parser.add_argument('--angle',type=float,default=90.)
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    result=json.dumps(audit(args.force,args.angle),indent=2,allow_nan=False)+'\n'
    if args.out: args.out.write_text(result,encoding='utf-8')
    else: print(result,end='')
