"""Compose the CAD views rendered by render.py into a standalone SVG contact sheet."""
from pathlib import Path
import base64

def view(name,x,y,w,h):
    data=base64.b64encode(Path(name+'.png').read_bytes()).decode('ascii')
    return f'<image x="{x}" y="{y}" width="{w}" height="{h}" xlink:href="data:image/png;base64,{data}" />'

def label(x,y,t,size,fill="#162b3b",weight=400,mono=False):
    family='monospace' if mono else 'Arial, sans-serif'
    return f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" font-weight="{weight}" fill="{fill}">{t}</text>'

c=['''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1300" height="1100" viewBox="0 0 1300 1100">
<title>Single-pocket dispenser. Sand3D assembly and three positions of the same sliding cassette.</title>
<rect width="1300" height="1100" fill="#f5f2e9"/>
<path stroke="#b9c2ba" fill="none" d="M46 132 H1254 M662 132 V1000 M46 1000 H1254 M662 421 H1254 M662 711 H1254"/>
<rect x="46" y="40" width="12" height="67" fill="#ef5027"/>''',
label(79,57,"SAND3D   /   01    +    KINEMATIC STUDY",18,"#006d71",600,True),
label(75,106,"Single-pocket dispenser",50,weight=700),
label(937,63,"24 mm crank radius",22,weight=700),
label(937,97,"48 mm stroke   /   1:1 drive",22),
view("hero",44,149,614,758),
label(55,929,"128 × 128 × 115.2 mm  /  straight bin",23,weight=700),
label(55,962,"320 balls shown in five ideal 8 × 8 layers.",21)]
for i,(angle,header,desc) in enumerate([(0,'Load','The pocket sits below the sleeve.'),
              (90,'Isolate','The solid tail closes the inlet.'),
              (180,'Release','The pocket aligns with the exit.')]):
    top=132+i*290
    c.extend([view("plate"+str(angle),658,top+39,380,210),
              label(1030,top+77,f"{angle:03d}°  /  {24*i:02d} mm",18,'#006d71',600,True),
              label(1030,top+113,header,31,weight=700)])
    for j,line in enumerate([('The pocket sits below','the sleeve.'),('The solid tail closes','the inlet.'),('The pocket aligns','with the exit.')][i]):
        c.append(label(1030,top+151+27*j,line,20))
c.extend([label(55,1041,"The cover is hidden in the three cutaways. The return stroke retraces the same path.",21,weight=600),
          label(55,1073,"Nominal geometry only. The 16 mm spheres are static fit gauges. Feed reliability and capacity require physical tests.",20),
          '</svg>'])
Path('sheet.svg').write_text('\n'.join(c))
