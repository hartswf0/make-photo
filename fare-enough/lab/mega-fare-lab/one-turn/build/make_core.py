"""Python 3.9+. Write two staged LDraw models, BOM, and a geometric screen. No external modules."""
import csv, math, itertools, collections, sys, subprocess
D6 = '--d6' in sys.argv
from pathlib import Path
OUT=Path(__file__).resolve().parent
I='1 0 0 0 1 0 0 0 1'
R='0 0 -1 0 1 0 1 0 0'
specs = {
'brick':{(1,1):3005,(1,2):3004,(1,3):3622,(1,4):3010,(1,6):3009,(1,8):3008,(1,10):6111,(2,2):3003,(2,3):3002,(2,4):3001,(2,8):3007,(2,10):3006},
'plate':{(1,2):'3023b',(1,3):3623,(1,4):3710,(1,6):3666,(1,8):3460,(1,10):4477,(1,12):60479,(2,2):3022,(2,3):3021,(2,4):3020,(2,6):3795,(2,8):3034,(2,10):3832,(2,12):2445,(2,16):4282,(3,3):11212,(4,6):3032,(4,8):3035},
'tile':{(1,2):'3069b',(1,3):63864,(1,4):2431,(1,6):6636,(1,8):4162},
'slope':{(1,1):54200},'pillar':{(1,2):'2454b'}}
sizes={'brick':3,'plate':1,'tile':1,'slope':2,'pillar':15}
def record(c,x,y,z,m,part):
    return f'1 {c} {x:g} {y:g} {z:g} {m} {part}.dat'
parts=collections.defaultdict(list)
bom=collections.Counter()
grid={}
ids={}
def step(s): parts[g].extend(['0 STEP','0 // '+s])
def put(kind,x,y,h,w,d,c,raw=False):
    if D6 and g=='shuttle' and -2<=y and h==0 and kind=='brick':
        for dz in [0,1]:put('plate',x,y,dz,w,d,c)
        return
    if D6 and g=='shuttle' and -2<=y and 3<=h<=5 and not raw:
        h-=1
    key=tuple(sorted([w,d]))
    p=specs[kind][key]
    mat=R if d>w or kind=='slope' else I
    # 54200 datum is bottom center. Local high +Z maps to -X.
    depth=sizes[kind]
    t=h if kind=='slope' else h+depth
    parts[g].append(record(c,(2*x+w-1)*10, -t*8, -(2*y+d-1)*10,mat,p))
    i=len(ids)
    ids[i]=(g,p,x,y,h,kind,w,d)
    for coord in itertools.product(range(x,x+w),range(y,y+d),range(h,h+depth)):
        assert coord not in grid, (coord,ids[grid.get(coord)],ids[i])
        grid[coord]=i
    bom[g,str(p),kind+' '+'x'.join(map(str,key)),c]+=1
def row(k,x,y,h,widths,c,d=1):
    for w in widths:
        put(k,x,y,h,w,d,c)
        x+=w
g='runway'
parts[g].append('0 // Long seams run along X. Leave the outlet clear.')
for y in (-3,2): row('plate',-11,y,-3,[10,8,3],72,2)
for y,d in [(-1,2),(1,1)]: row('plate',-11,y,-3,[8,8],72,d)
put('plate',8,-1,-3,2,3,72)
step('Cross tie the two sides of the floor')
for x in [*range(-11,5,2),8]:
    y=-3 if x%4==1 else -2
    put('plate',x,y,-2,2,6,71)
    put('plate',x,3 if y==-3 else -3,-2,2,1,71)
for y in (-3,2): put('plate',5,y,-2,3,2,71)
step('Tile the bed except the outer guide rows')
for y in (-3,3): row('plate',-11,y,-1,[8,10,3],72)
for y in (-2,2): row('tile',-11,y,-1,[8,6,4,3],71)
for y in (-1,0,1):
    row('tile',-11,y,-1,[6,6,4],71)
    row('tile',8,y,-1,[2],71)
step('Guides spaced five studs apart')
for y in [-3,3]:
    row('brick',-11,y,0,[10,8,3],72)
    row('brick',-11,y,3,[6,8,4,3],72)
    row('plate',-11,y,6,[8,10,3],72)
g='shuttle'
parts[g].append('0 // Build separately on a flat surface')
for y in (-2,2): row('brick',-11,y,0,[8,6],4)
put('brick',-11,-1,0,10,2,4)
put('brick',-11,1,0,10,1,4)
put('brick',2,-1,0,1,3,4)
step('Tie the walls and trailing shelf')
put('plate',-11,-2,3,8,4,4)
put('plate',-11,2,3,8,1,4)
put('plate',-3,-2,3,2,3,4)
put('plate',-3,1,3,2,2,4)
for y in [-2,2]: put('plate',-1,y,3,3,1,4)
put('plate',2,-2,3,1,3,4)
put('plate',2,1,3,1,2,4)
step('Low edge of the three cheese slopes faces the pocket')
for y in [-2,2]: row('plate',-11,y,4,[6,8],4)
for y in [-1,0,1]:
    row('plate',-11,y,4,[6,3],4)
    put('slope',-2,y,4,1,1,14)
put('plate',2,-1,4,1,3,4)
step('Cap the deck and start the tower')
for y in [-2,2]: row('tile',-8,y,5,[8,3],14)
for y in [-1,0,1]: put('tile',-8,y,5,6,1,14)
put('tile',2,-1,5,1,3,14)
put('plate',-11,-2,5,3,3,4)
put('plate',-11,1,5,3,2,4)
if D6:
    put('plate',-11,-2,5,3,2,4,True)
    put('plate',-11,0,5,3,3,4,True)
for h in [6,9]:
    y=-2 if h==6 else -1
    put('brick',-11,y,h,3,2,4)
    put('brick',-11,y+2,h,3,2,4)
    put('brick',-11,2 if h==6 else -2,h,3,1,4)
put('plate',-11,-2,12,3,2,4)
put('plate',-11,0,12,3,3,4)
step('Bridge ten studs toward the motor. Tie across its width.')
for h in [13,14,15]:
    x=-11 if h!=14 else -10
    put('plate',x,-7,h,2,10,4)
    put('plate',-9 if x==-11 else -11,-7,h,1,10,4)
step('Hang both guide fingers from the underside of the bridge')
for x in [-11,-9]:
    put('pillar',x,-7,-2,1,2,14)
    for h in [-5,-8]: put('brick',x,-7,h,1,2,14)
g='cover'
parts[g].append('0 // Seat on guide rails after hand sliding the shuttle')
for y in [-3,2]: row('plate',-1,y,7,[8,3],15,2)
for y in [-1,0,1]: put('plate',2,y,7,8,1,15)
step('Tie the mouth leaving three clear studs')
for y in [-3,2]: put('plate',-1,y,8,3,2,15)
for x in range(2,10,2):
    put('plate',x,-3,8,2,6,15)
    put('plate',x,3,8,2,1,15)
# Structural check with nominal stud-grid occupied cells and abstract vertical stud/anti-stud connections.
links=collections.defaultdict(set)
for (x,y,h),i in grid.items():
    j=grid.get((x,y,h+1))
    if j is not None and i!=j and ids[j][0]==ids[i][0] and ids[i][5] not in ('tile','slope'):
        links[i].add(j);links[j].add(i)
for group in parts:
    members={i for i,k in ids.items() if k[0]==group}
    seen=set(); todo=[min(members)]
    while todo:
        i=todo.pop()
        if i not in seen:
            seen.add(i);todo.extend(links[i]-seen)
    assert members==seen, (group,[ids[i] for i in members-seen])
for s in range(7):
    for (x,y,h),i in grid.items():
        if ids[i][0]=='shuttle':
            j=grid.get((x+s,y,h))
            assert j is None or ids[j][0]=='shuttle',(s,ids[i],ids[j])
for x in range(-1,2):
    for y in range(-1,2):
        assert all((x,y,h) not in grid for h in range(9))
        assert all((x+6,y,h) not in grid for h in range(-3,0))
def crank(released):
    # CAD Z points towards viewer (-world Y). Axle along Z. Two 4x0.5 beams form one crank.
    px=-80 if not released else -32
    def t(c,x,y,z,m,p,name):
        if not released: bom['crank',str(p),name,c]+=1
        return record(c,2.5*x,-2.5*z,-2.5*y,m,p)
    return [t(0,-56,-76,9.6,R,3705,'Axle 4L'),
            *[t(1,(px-56)/2,y,9.6,'0 0 1 1 0 0 0 1 0',32449,'Thin beam 4L') for y in (-66,-62)],
            '0 STEP',t(14,px,-56,9.6,R,4519,'Axle 3L'),
            *[t(71,px,y,9.6,I,3713,'Full bush') for y in (-56,-48)]]
for released in [False,True]:
    name=('D6-Release' if released else 'D6') if D6 else ('Release' if released else 'Load')
    document=['0 FILE '+name+'.ldr','0 Single-pocket cassette / '+name,'0 Name: '+name+'.ldr','0 Author: Thermopolis']
    parts['crank']=crank(released)
    if D6:
        # Custom made spacer and throat as a visibly distinct conceptual (non-library) subassembly.
        def panel(x0,x1,y0,y1,z0,z1,c):
            nodes=list(itertools.product([x0,x1],[y0,y1],[z0,z1]))
            for face in [(0,2,6,4),(1,5,7,3),(0,4,5,1),(2,3,7,6),(0,1,3,2),(4,6,7,5)]:
                xyz=' '.join(f'{x*2.5:g} {-z*2.5:g} {-y*2.5:g}' for x,y,z in (nodes[q] for q in face))
                parts['custom'].append(f'4 {c} {xyz}')
        parts['custom']=['0 // Non-LEGO slide mask and throat. Fabricate separately.']
        for outside,inside,x0,x1,high,c in [(19.6,11.2,-14,74,22.4,3),(11,10,-11,11,45,46)]:
            for lo,hi in [(-outside,-inside),(inside,outside)]:
                panel(x0,x1,lo,hi,16.8,high,c)
            for lo,hi in [(x0,-inside),(inside,x1)]:
                panel(lo,hi,-inside,inside,16.8,high,c)
    for key in parts:
        document.extend([f'1 16 {120 if key=="shuttle" and released else 0} 0 0 {I} {key}.ldr','0 STEP'])
    for key,lines in parts.items():
        document.extend(['0 FILE '+key+'.ldr','0 '+key.capitalize(),'0 Name: '+key+'.ldr','0 Author: Thermopolis',*lines])
    document.append('0 NOFILE')
    (OUT/(name+'.mpd')).write_text('\n'.join(document)+'\n')
with (OUT/('D6-Core.csv' if D6 else 'Core.csv')).open('w') as f:
    w=csv.writer(f)
    w.writerow(['Group','LDraw ID','Description','LDraw color','Qty','LDraw part'])
    for (group,p,k,c),n in sorted(bom.items()):w.writerow([group,p,k,c,n,'https://library.ldraw.org/library/official/parts/'+str(p)+'.dat'])
print('Core count',sum(bom.values()),{k:sum(n for p,n in bom.items() if p[0]==k) for k in parts})
for d in [15.5,16,16.5]:
    delta=math.hypot(24-d,24-d,(16.8 if D6 else 19.2)-d)
    print('diameter',d,'maximum center separation in rectangular pocket',round(delta,3),'fully contained pair excluded',delta<d)

# Standalone shop sheet. The top views are generated from the very same tuples as the MPD.
html = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Single pocket / Assembly</title>
<style>
*{box-sizing:border-box}body{background:#efeee7;color:#132b35;max-width:1050px;margin:auto;padding:clamp(16px,4vw,48px);font:16px/1.45 system-ui,sans-serif}a{color:inherit;text-decoration-thickness:1px;text-underline-offset:4px}nav,small,output,figcaption{font:600 12px/1.6 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.045em}
nav,header{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}h1{font-size:clamp(44px,8vw,96px);line-height:.92;letter-spacing:-.065em;margin:36px 0 20px}h2{font-size:25px;line-height:1.1;letter-spacing:-.03em;margin:9px 0}p{max-width:72ch}figure{background:#fffef9;padding:clamp(12px,2.6vw,32px);margin:18px 0;break-inside:avoid;border-radius:8px}svg{display:block;width:100%;margin:20px auto;font:600 12px ui-monospace,monospace}figcaption,header{color:#365b61}input{accent-color:#d34429;width:100%;height:34px}b{color:#ad341e}section{overflow-x:auto}section svg{min-width:var(--min)}#motion{max-width:760px}header{border-bottom:1px solid #ccd3d1;padding-bottom:8px}summary{cursor:pointer;font-weight:650}details{padding:10px 0}li{margin:.6em 0} @media print{body{padding:0;background:white}figure{border:1px solid #aaa;margin:10px 0}section svg{min-width:0}input{display:none}*{print-color-adjust:exact}}
</style>
<nav><span>Thermopolis / build 01</span><span><a href="Load.mpd">Load</a> · <a href="Release.mpd">Release</a> · <a href="Core.csv">Parts</a> · <a href="Bench.md">Bench</a></span></nav>
<h1>One pocket.<br>Six studs.</h1>
<p>159 pieces build the cassette and crank. Both LDraw files show the same set. This is an unbuilt prototype for dry test spheres. The bin, fixtures, actuator, sleeve and exit sensor are separate.</p>
<figure><header><small>Motion check / side elevation</small><output id="read"></output></header>
<svg id="motion" viewBox="-108 -70 200 115" style="font-size:5px" role="img" aria-label="Hand crank motion diagram">
<g fill="#173844"><path d="M-92 0H36V6H-92Z M60 0H76V6H60Z M-11 -23V-48H-9.5V-23Z M9.5 -23V-48H11V-23Z"/><text x="0" y="-55" text-anchor="middle">INLET</text><text x="48" y="17" text-anchor="middle">EXIT</text></g>
<g id="slide" fill="#e1482c"><path d="M-92 0V-51H-68V-19.2H-20L-12 -14.4V0Z M12 0V-19.2H20V0Z"/><path fill="#ebaa15" d="M-92 -41.6H-84V25.6H-92Z M-76 -41.6H-68V25.6H-76Z"/></g>
<circle cx="-56" cy="-9.6" r="24" stroke="#173844" fill="none" stroke-dasharray="1 2" stroke-width=".5"/>
<g id="arm"><path stroke="#166479" stroke-linecap="round" stroke-width="7.5" d="M-56 -9.6H-80"/><circle fill="#111" cx="-56" cy="-9.6" r="2"/><circle fill="white" cx="-80" cy="-9.6" r="2"/></g></svg>
<label><small>Drag the crank from home to release and back</small><input id="theta" type="range" min="0" max="360" step="1" value="0"></label>
<figcaption>24 mm radius · 2 thin 32449 beams · 4L main axle · 3L eccentric axle with 2 bushes</figcaption>
</figure>
<script>const $=id=>document.getElementById(id);function pose(){let a=+$('theta').value,x=24*(1-Math.cos(a*Math.PI/180));$('arm').setAttribute('transform','rotate('+a+' -56 -9.6)');$('slide').setAttribute('transform','translate('+x+' 0)');$('read').textContent=a+'° / '+x.toFixed(1)+' mm'}$('theta').oninput=pose;pose()</script>
<p><b>Read from above.</b> The motor is at the bottom of each map. X increases rightward. Each label is an LDraw part ID. Faint gray shows previous layers. Numbers above the grid are stud positions measured from inlet center. Scroll across wider maps on a phone.</p>
"""
titles={'runway':'Runway','shuttle':'Shuttle','cover':'Cover'}
notes={'runway':['Keep the three-stud outlet open.','Stagger the cross ties.','Tile only the five central rows.','Build the outside guides.','Overlap the joints below.','Seat the cover on these rows after fitting the slide.'],
'shuttle':['Build the carriage separately.','Tie both edges of the pocket.','Point the low edge of each yellow slope to the right.','Cap the sliding surface with tiles.','Start the raised support.','Stagger the support joints.','Join the support.','Extend the bridge toward the motor.','Overlap the long seam.','Lock the bridge.','Under the bridge, attach the two tall pillars.','Extend both tines down one brick.','Add the final two bricks. Leave one stud clear between tines.'],
'cover':['Build the cover separately. The inlet opens left.','Cross the seams and mount the cover on the runway.']}
if D6:
    html=html.replace('build 01','build D6').replace('Load.mpd','D6.mpd').replace('Release.mpd','D6-Release.mpd').replace('Core.csv','D6-Core.csv').replace('159 pieces',str(sum(bom.values()))+' pieces').replace('159 pieces',str(sum(bom.values()))+' pieces').replace('19.2','16.0').replace('14.4','11.2').replace('The bin, fixtures, actuator, sleeve and exit sensor are separate.', 'A separate custom mask at 16.8 mm and square sleeve appear in the MPD. Fabricate these separately. See Bench.md for the hopper, motor, paddle and sensor constraints.')
    notes['shuttle'][0:1]=['Start on plates instead of bricks.','Repeat this course.']
    notes['shuttle'].insert(5,'Add a plate under the tower to keep the crank center fixed.')
stage=0
for group in titles:
    pieces=[v for v in ids.values() if v[0]==group]
    xmin=min(a[2] for a in pieces);xmax=max(a[2]+a[6] for a in pieces)
    ymin=min(a[3] for a in pieces);ymax=max(a[3]+a[7] for a in pieces)
    order=list(dict.fromkeys(a[4] for a in pieces))
    assert len(order)==len(notes[group])
    W=(xmax-xmin)*46;H=(ymax-ymin)*46
    seen=[]
    for idx,h in enumerate(order):
        stage+=1
        current=[a for a in pieces if a[4]==h]
        if group=='shuttle' and h==-2:seen=[]
        html+=f'<figure><header><small>{stage:02} / {titles[group]}</small><small>{len(current)} pieces · base Z {h*3.2:g} mm</small></header><h2>{notes[group][idx]}</h2><section><svg role="img" aria-label="{group} layer {idx+1}" style="--min:{W*.78:.0f}px;max-width:{W}px" viewBox="0 -22 {W} {H+22}">'
        for x in range(xmin,xmax):html+=f'<text x="{(x-xmin)*46+23}" y="-7" text-anchor="middle" fill="#698489">{x}</text>'
        for a in seen+current:
            _,part,x,y,_,kind,w,d=a
            shade=('#dde3e1' if a in seen else {'brick':'#235a66','plate':'#177a7c','pillar':'#235a66','tile':'#da4327','slope':'#f4b735'}[kind])
            html+=f'<g transform="translate({(x-xmin)*46},{(ymax-y-d)*46})"><rect x="1" y="1" width="{w*46-2}" height="{d*46-2}" fill="{shade}" rx="4"/>'
            if a in current:
                if kind not in ['tile','slope']:
                    for xx,yy in itertools.product(range(w),range(d)):
                        html+=f'<circle cx="{xx*46+23}" cy="{yy*46+23}" r="13" fill="none" stroke="#ffffff" opacity=".3"/>'
                html+=f'<text x="{w*23}" y="{d*23+4}" text-anchor="middle" fill="{"#132b35" if kind=="slope" else "white"}">{part}</text>'
            html+='</g>'
        seen+=current
        listing=collections.Counter((p,k) for _,p,_,_,_,k,_,_ in current)
        html+='</svg></section><figcaption>'+' · '.join(f'{n} × {p} {k}' for (p,k),n in listing.items())+'</figcaption></figure>'
html+='<h2>Fit the crank</h2><p>Connect the paired beam ends with the 4L axle. Fit the shorter axle and two bushes at the opposite end. Place the bushes between the two fork tines with the eccentric pointing left. Check every quarter-turn by hand with the motor disconnected. Follow <a href="Bench.md">Bench.md</a> for cradle alignment and qualification.</p></html>'
(OUT/('D6.html' if D6 else 'Assembly.html')).write_text(html)
if not D6: subprocess.run([sys.executable,str(Path(__file__).resolve()),'--d6'],check=True)
