"""Generate a gravity-lane test section. Usage: python rail.py PITCH_MM WIDTH_MM PREFIX [--thin]

+X points downstream. Y in the output is LDraw down. The deck, walls and
roof stay fixed. Front and back are unrestrained test sliders, both down
in the file. This is nominal stud geometry, with no imposed running gap,
actuator, end stops, or claim of a low-friction fit. Check travel on a jig.
--thin replaces the back blade with loose 1x6 tiles, faces upstream, that
require a common carrier outside this model. Each strip has 2.4 mm of
clearance at either side of its 8 mm slot in the direction of travel.
"""
import argparse
import collections
import csv
import gzip
import json
from pathlib import Path
import struct

HERE = Path(__file__).resolve().parent.parent / 'ldraw'
I = '1 0 0 0 1 0 0 0 1'
R = '0 0 -1 0 1 0 1 0 0'
PLATE = {1:3024,2:'3023b',3:3623,4:3710,6:3666,8:3460,10:4477,12:60479}
DOUBLE = {2:3022,3:3021,6:3795,8:3034,10:3832,12:2445}
TILE = {1:'3070b',2:'3069b',3:63864,4:2431,6:6636,8:4162}
BRICK = {1:3005,2:3004,3:3622,4:3010,6:3009,8:3008,10:6111}


def build(pitch, width, prefix, thin=False):
    palette = json.loads((HERE/'partmap.json').read_text())
    faces = gzip.decompress((HERE/'faces.bin').read_bytes())
    shapes = {}
    groups = collections.defaultdict(list)
    bom = collections.Counter()
    occupied = {}
    components = {}
    w = width // 8
    d = pitch // 8
    span = w+2

    def mesh_extent(part):
        if part not in shapes:
            pts = []
            for _, (offset,count), _ in palette['parts'][part]['faces']:
                pts.extend(struct.iter_unpack('<fff',faces[offset:offset+count*4]))
            shapes[part] = tuple((min(a),max(a)) for a in zip(*pts))
        return shapes[part]

    def add(group, types, color, x, z, bottom, length, cross=False):
        # x,z index the first stud cell. z starts at the outer left wall.
        # bottom is the lower face in plate heights above the tiled floor.
        part = str(types[length])+'.dat'
        assert str(color) in palette['colors']
        breadth = 2 if types is DOUBLE else 1
        h = 3 if types is BRICK else 1
        stud = 0 if types is TILE else 4
        assert mesh_extent(part) == ((-10*length,10*length),(-stud,8*h),(-10*breadth,10*breadth)), part
        a,b = (breadth,length) if cross else (length,breadth)
        X,Y,Z = x*20+a*10, -8*(bottom+h), z*20+b*10-span*10
        idx = len(components)
        components[idx] = group
        for i in range(x,x+a):
            for j in range(z,z+b):
                for k in range(bottom,bottom+h):
                    assert (i,j,k) not in occupied, ('overlap',group,i,j,k)
                    occupied[i,j,k] = idx
        groups[group].append(f'1 {color} {X} {Y} {Z} {R if cross else I} {part}')
        bom[group,part,color] += 1

    def line(group, types, color, z, bottom, runs):
        x = -40
        for length in runs:
            add(group,types,color,x,z,bottom,length)
            x += length
        assert x == 5

    # Two crossed plate courses. Reverse adjacent rows so the joins overlap.
    for z in range(0,span,2):
        runs = [12,12,10,8,3]
        line('plinth',DOUBLE if z+1 < span else PLATE,72,z,-3,runs if z%4==0 else runs[::-1])
    for x in range(-40,5):
        z = 0
        runs = {5:[2,3],6:[6],7:[3,4]}[span]
        for length in (runs if x%2 else runs[::-1]):
            add('plinth',PLATE,71,x,z,-2,length,True)
            z += length
    for z in range(1,w+1):
        line('runway',TILE,15,z,-1,([8]*5+[3,2])[::1 if z%2 else -1])
    for z in (0,span-1):
        line('frame',PLATE,71,z,-1,[12,12,10,8,3])
        for row in range(3):
            runs = [8,8,8,8,8,3,2]
            line('frame',BRICK,1,z,3*row,runs if row%2==0 else runs[::-1])
        line('frame',PLATE,15,z,9,[3,8,10,12,12])

    # Cross straps on each side of both slider slots. Odd-width frames use
    # a one-stud overhang on the far side. No half-stud offsets at joints.
    straps = {-40,-34,-28,-22,-16,-10,-d-1,-d+1,-1,1,4}
    for x in sorted(straps):
        add('cover',PLATE,71,x,0,10,span+span%2,True)
    for group,x,color in [('front',0,4),('back',-d,14)]:
        if thin and group=='back':
            # Local long axis maps to -Y, smooth tile face points toward -X.
            # Check the actual turned LDraw bounds, not just the stud grid.
            part = '6636.dat'
            assert mesh_extent(part) == ((-60,60),(0,8),(-10,10))
            X = x*20+6
            assert (X+4)==10-20*d and x not in straps
            for i in range(w):
                Z = (2*i+1-w)*10
                assert -10*w <= Z-10 and Z+10 <= 10*w
                groups[group].append(f'1 {color} {X} -60 {Z} 0 1 0 -1 0 0 0 0 1 {part}')
                bom[group,part,color] += 1
            continue
        for row in range(4):
            z = 1
            for length in ([w] if w<5 else ([2,3] if row%2 else [3,2])):
                add(group,BRICK,color,x,z,row*3,length,True)
                z += length

    # Exact nominal volumes, excluding studs. Every cell in the 32 mm bore
    # must be empty except at the gate planes. Check unlimited upward sweep.
    def at(x,z,y):
        return components.get(occupied.get((x,z,y)))
    for x in range(-40,5):
        for z in range(span):
            assert at(x,z,-3) == at(x,z,-2) == 'plinth'
            if z in (0,span-1):
                assert all(at(x,z,k)=='frame' for k in range(-1,10))
            else:
                assert at(x,z,-1)=='runway'
                expected = {0:'front',-d:None if thin else 'back'}.get(x)
                assert all(at(x,z,k)==expected for k in range(10))
                if expected:
                    assert at(x,z,10)==at(x,z,11)==expected
                else:
                    assert at(x,z,10)==('cover' if x in straps else None)

    # Verify each connected assembly, excluding loose tiles. The tiled floor
    # has no exposed studs, so contact there does not connect the blades.
    neighbors = collections.defaultdict(set)
    for (x,z,k),part in occupied.items():
        above = occupied.get((x,z,k+1))
        if above is not None and part!=above and components[part]!='runway':
            neighbors[part].add(above)
            neighbors[above].add(part)
    remaining = set(components)
    islands = []
    while remaining:
        stack = [remaining.pop()]
        island = set()
        while stack:
            part = stack.pop()
            island.add(components[part])
            links = remaining & neighbors[part]
            remaining -= links
            stack.extend(links)
        islands.append(island)
    assert len(islands)==(2 if thin else 3) and ({'back'} in islands)==(not thin) and {'front'} in islands, islands

    def header(name, title):
        return [f'0 FILE {name}.ldr','0 '+title,f'0 Name: {name}.ldr','0 Author: One Turn']
    suffix = '-thin' if thin else ''
    out = header(f'rail-{pitch}-{width}{suffix}',f'Gravity lane / {pitch} mm pitch / {width} mm clear{suffix}')
    for name in groups:
        out.extend([f'1 16 0 0 0 {I} {name}.ldr','0 STEP'])
    for name,rows in groups.items():
        out += header(name,name.title())+rows
    Path(str(prefix)+'.mpd').write_text('\n'.join(out+['0 NOFILE','']))
    with Path(str(prefix)+'.csv').open('w',newline='') as file:
        writer = csv.writer(file)
        writer.writerow(['module','part','colour','quantity','title'])
        for (group,part,color),n in sorted(bom.items()):
            writer.writerow([group,part,color,n,palette['parts'][part]['desc']])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pitch',type=int,choices=[16,24,32,40])
    parser.add_argument('width',type=int,choices=[24,32,40])
    parser.add_argument('prefix')
    parser.add_argument('--thin',action='store_true',help='Loose vertical 1x6 tiles for the rear gate')
    args = parser.parse_args()
    build(args.pitch,args.width,args.prefix,args.thin)
