"""Rise build traveler. Run Python 3.9+ audit_parts.py [../Rise.mpd].

Read-only input, no network. Output lives next to this script. Interprets
One Turn's MPD convention of one root and named submodels containing parts.
Rejects quantity drift, references to missing submodels and invalid rotations.
The release state remains HOLD for any model without physical evidence.
"""
from pathlib import Path
from collections import Counter,defaultdict
from html import escape as e
from math import dist, isfinite
import json,csv,sys,hashlib,gzip,struct,os,re

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
COLORS={0:'Black',1:'Blue',2:'Green',4:'Red',7:'Light Gray',14:'Yellow',15:'White',47:'Trans-Clear',71:'Light Bluish Gray',72:'Dark Bluish Gray'}
FAMILY={'3023b':'3023','3069b':'3069','3070b':'3070','32123b':'4265c','2454b':'2454','3648b':'3648','4185b':'4185'}
ELECTRIC={'21980':('45303','Simple medium lift motor','simple-medium-linear-motor'),
          '26913':('88008','Gate position motor','medium-linear-motor'),
          '26912':('88007','Color and distance sensor','color-distance-sensor'),
          '28738':('88009','City Hub · two ports','hub')}
PLUG='23816a'
palette=json.loads((HERE/'palette.json').read_text())
observed=palette['observed']

def fail(why):
    raise ValueError(why)

def partkey(name):
    return name.strip().lower().removesuffix('.dat')

def code_url(p):
    pre='C=31&' if p in ('6636','4162') else ''
    return 'https://www.bricklink.com/v2/catalog/catalogitem.page?'+pre+'P='+p

def market(p,c):
    family=FAMILY.get(p,p)
    if p in ELECTRIC:
        retail,_,url=ELECTRIC[p]
        return ('Device',retail,'https://www.lego.com/en-us/product/'+url+'-'+retail)
    if p==PLUG:
        return ('Integral','','')
    if family not in observed or c not in COLORS:
        tag='Unknown'
    elif c not in observed[family]:
        tag='Unlisted'
    elif p!=family or p=='3648':
        tag='Mold check'
    elif p=='6108' and c==4:
        tag='Rare'
    elif p=='73090b':
        tag='Weigh'
    else:
        tag='Listed'
    return tag,family,code_url(family)

def transform(row):
    v=[float(u) for u in row[2:14]]
    t=v[:3];m=v[3:]
    if len(v)!=12 or not all(map(isfinite,v)):
        fail('Part placement')
    for i in range(3):
        for j in range(3):
            if abs(sum(m[i*3+k]*m[j*3+k] for k in range(3))-int(i==j))>2e-5:
                fail('Nonrigid part placement')
    det=sum(m[i]*(m[3+(i+1)%3]*m[6+(i+2)%3]-m[3+(i+2)%3]*m[6+(i+1)%3]) for i in range(3))
    if abs(det-1)>2e-5:
        fail('Mirror part placement')
    return t,m

def apply(p,m,t=(0,0,0)):
    return tuple(sum(m[i*3+j]*p[j] for j in range(3))+t[i] for i in range(3))

def parse(path):
    sections={}
    for l in path.read_text().splitlines():
        if l.startswith('0 FILE '):
            key=l[7:].strip()
            if key in sections:fail('Duplicate module '+key)
            sections[key]=[]
        if l.startswith(('1 ','3 ')):sections[key].append(l.split())
    root=next(iter(sections)); refs=[]; counts=Counter(); modules=[]; surfaces=[]
    for q in sections[root]:
        if q[0]!='1' or q[-1] not in sections:fail('Unresolved assembly '+q[-1])
        t,m=transform(q)
        name=q[-1].removesuffix('.ldr');modules.append(name)
        for part in sections[q[-1]]:
            if part[0]=='3':
                pts=[apply(list(map(float,part[i:i+3])),m,t) for i in range(2,11,3)]
                if name.lower()=='flex':surfaces.append(pts)
                continue
            if len(part)!=15 or not part[-1].lower().endswith('.dat'):fail('Unsupported part')
            a,b=transform(part);p=partkey(part[-1]);c=int(part[1])
            g=tuple(sum(m[i*3+k]*b[k*3+j] for k in range(3)) for i in range(3) for j in range(3))
            refs.append((name,p,c,apply(a,m,t),g))
            counts[name,p,c]+=1
    if set(sections)-{root}!={name+'.ldr' for name in modules}:fail('Orphan submodel')
    supplied=Counter()
    with path.with_suffix('.csv').open(encoding='utf-8-sig',newline='') as f:
        for row in csv.DictReader(f):
            key=row.get('module') or row['assembly']
            value=int(row.get('count') or row['quantity'])
            if value<=0:fail('Invalid CSV quantity')
            supplied[key,partkey(row['part']),int(row['color'])]+=value
    if supplied!=counts:fail(f'MPD and CSV disagree. Missing {counts-supplied}. Extra {supplied-counts}.')
    return modules,refs,counts,surfaces

def leads(surfaces,refs):
    # Decode powered/cords.py's 80 four-sided segments per lead. Verify the
    # shared cross sections before reporting the transformed centerline.
    if len(surfaces)%640:return []
    def mean(ring):
        return tuple(sum(a)/len(a) for a in zip(*ring))
    result=[]
    for i in range(0,len(surfaces),640):
        line=[]
        for j in range(i,i+640,8):
            a=[surfaces[j+k][0] for k in range(0,8,2)]
            b=[surfaces[j+k][1] for k in range(1,8,2)]
            if line and dist(mean(a),line[-1])>1e-4:fail('Lead mesh discontinuity')
            if not line:line.append(mean(a))
            line.append(mean(b))
        near=lambda r,d:min((dist(r,t),name,p) for name,p,_,t,_ in refs if p in d)
        _,name,p=near(line[0],['21980','26913','26912'])
        sep,hub,_=near(line[-1],[PLUG])
        result.append(dict(index=i//640+1,device=p,originModule=name,toModule=hub,
                     route_mm=round(.4*sum(map(dist,line,line[1:])),2),chord_mm=round(.4*dist(line[0],line[-1]),2),
                     endToPlugOrigin_mm=round(.4*sep,2)))
    return result

def gear(refs):
    gears={'3647':8,'3648':24,'3648b':24,'3649':40}
    values=[(n,p,t,m) for n,p,c,t,m in refs if n in ('pinion','compound','cam') and p in gears]
    def select(name,tooth=None):
        found=[(gears[p],t,m) for n,p,t,m in values if name==n and (tooth is None or gears[p]==tooth)]
        if len(found)!=1:fail('Missing or ambiguous gear in '+name)
        return found[0]
    chain=[select('pinion')]
    if any(n=='compound' for n,p,t,m in values):
        chain.extend((select('compound',24),select('compound',8)))
    chain.append(select('cam'))
    if len(chain)!=len(values):fail('Unexpected gear placement')
    stages=[];ratio=1
    for i in range(0,len(chain),2):
        (a,t,r),(b,u,q)=chain[i:i+2]
        # Technic gear bore axis is local Z. Verify the two centers share
        # an axial plane and the axes are parallel within MPD precision.
        axial=lambda m:apply((0,0,1),m)
        dot=lambda a,b:sum(i*j for i,j in zip(a,b))
        depth=abs(dot(axial(r),[x-y for x,y in zip(t,u)]))*.4
        pitch=(a+b)*.5
        center=round(.4*dist(t,u),3)
        if abs(abs(dot(axial(r),axial(q)))-1)>1e-5 or depth>.01 or abs(center-pitch)>.01:fail('Pitch geometry mismatch')
        ratio*=b/a
        stages.append(dict(input_teeth=a,output_teeth=b,centerDistance_mm=center,nominalPitchDistance_mm=pitch,offset_mm=round(depth,3)))
    if len(stages)>1:
        (_,t,r),(_,u,q)=chain[1:3]
        v=[x-y for x,y in zip(u,t)]
        if dist(v,[dot(v,axial(r))*x for x in axial(r)])*.4 >.01:fail('Compound shaft offset')
    return dict(stages=stages,reduction=ratio,signedMotorTurnsPerCrank=ratio*(-1)**len(stages))

def read_map(path):
    metadata={};raw={}
    for parent in (ROOT.parent/'kiosk',ROOT/'transmission',path.parent):
        f=parent/'partmap.json'
        if not f.exists():continue
        d=json.loads(f.read_text())
        metadata.update({partkey(k):v['desc'] for k,v in d['parts'].items()})
        raw.update(d['colors'])
    return metadata,raw

def report(path):
    modules,refs,counts,surfaces=parse(path)
    descriptions,colors=read_map(path)
    bom=Counter(); groups=defaultdict(dict); ecounts=Counter()
    for (n,p,c),cnt in counts.items():
        bom[p,c]+=cnt;groups[n][(p,c)]=cnt
        if p in ELECTRIC or p==PLUG:ecounts[p]+=cnt
    def row(k):
        p,c=k;flag,sku,url=market(p,c)
        title=descriptions.get(p,p)
        if p in ELECTRIC:title=ELECTRIC[p][1]
        if title.startswith('~Moved to '): title=descriptions.get(title[10:],title)
        return dict(part=p+'.dat',color=c,color_name=COLORS.get(c,'LDraw '+str(c)),label=' '.join(title.split()),
                    references=bom[k],loose_or_device_count=0 if p==PLUG else bom[k],check=flag,catalog_id=sku,source=url)
    rows={k:row(k) for k in sorted(bom)}
    booked=sum(ecounts[p] for p in ('21980','26913','26912'))
    digest=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
    out=dict(release='HOLD',model=path.name,inputs={f.name:digest(f) for f in [path,path.with_suffix('.csv'),HERE/'palette.json']},
             totals=dict(references=len(refs),module_count=len(modules),color_part_pairs=len(bom),part_numbers=len(set(p for p,c in bom)),
                         loose_or_devices=len(refs)-ecounts[PLUG],integral_plugs=ecounts[PLUG],ports_used=booked,
                         ports_available=2*ecounts['28738'],transparent_without_plugs=sum(bom[p,c] for p,c in bom if c==47 and p!=PLUG)),
             device_counts=dict(ecounts),gear=gear(refs),leads=leads(surfaces,refs),
             status_lines=Counter(it['check'] for it in rows.values()),module_bom={n:[dict(part=p+'.dat',color=c,quantity=v) for (p,c),v in sorted(groups[n].items())] for n in modules},
             checks=['Flat MPD references match module, part, color and quantity in the supplied bill.',
                     'All placements are proper rigid transforms. No physical fit, connection or source inventory certification.'])
    return out,rows,groups,colors

def save(path,paired=False):
    out,rows,groups,colors=report(path)
    alt=path.stem=='Rise9'
    suffix='9' if alt else ''
    page=render(path,out,rows,groups,colors,suffix,paired)
    with (HERE/f'parts{suffix}.csv').open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(next(iter(rows.values()))))
        writer.writeheader();writer.writerows(rows.values())
    (HERE/f'audit{suffix}.json').write_text(json.dumps(out,indent=1)+'\n')
    (HERE/('nine.html' if alt else 'index.html')).write_text(page)
    print(path.name,out['totals'],out['gear'],out['status_lines'])
    print([(k,r['check']) for k,r in rows.items() if r['check'] in ('Unlisted','Unknown')])
    return out,rows,groups,colors

def render(path,o,rows,groups,colors,suffix,paired):
    t=o['totals'];g=o['gear'];marks=o['status_lines'];d=o['device_counts']
    def link(url,title):
        if not url:return e(title)
        return f'<a target="_blank" rel="noopener" href="{e(url)}">{e(title)}</a>'
    def num(n):return f'{n:,}'
    def table(headers,lines):
        head=''.join(f'<th>{s}</th>' for s in headers)
        body=''.join('<tr>'+''.join(f'<td>{v}</td>' for v in q)+'</tr>' for q in lines)
        return f'<table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'
    def badge(k):
        p,c=k
        return f'<span class="chip" style="--chip:{colors.get(str(c),"#eee")}"></span>{e(p)} <i>· {c}</i>'
    def label(k):
        v=rows[k]
        return link(v['source'],v['label'])
    def stat(a,b):
        return '<div><b>'+num(a)+'</b><small>'+b+'</small></div>'
    def unique_devices():
        for code,(number,title,_) in ELECTRIC.items():
            key=next((z for z in rows if z[0]==code),None)
            if key:yield [e(code),label(key),number,d[code]]
    def lot(k):
        item=rows[k]
        return [badge(k),label(k),e(item['check']),item['references']]
    def risk(k):
        return rows[k]['check'] in ('Rare','Weigh','Unlisted','Unknown')
    failed=sum(marks[v] for v in ('Unlisted','Unknown'))
    parent=os.path.relpath(path.parent,HERE)
    labelparts=' · '.join(link(parent+'/'+path.stem+'.'+f,n) for f,n in [('mpd','MPD'),('csv','Module CSV')])
    stages=[
        ('Base and bed','Plinth Keel bed','Cross plate seams. Clamp the inclined bed to a jig. Add restraints at every tiled support before loading.'),
        ('Lift drive','saddle journal liftMotor pinion compound cam ways pickup','Brace the motor and shaft bearings. Confirm full pin seating, backlash, gear alignment and exactly one flag per turn.'),
        ('Moving banks','even odd tread0 tread1 tread2 tread3 tread4','Weigh each bank complete. Secure the ballast, hand-turn through both dead centers and record rubbing or binding.'),
        ('Bulk supply','rearMount walls deckStays deck rear side-1 side1','Gauge each deck support gap. Brace, stagger seams, and check the smallest and largest ball at both corners.'),
        ('Gate cartridge','bridgeLegs bridge laneLegs lane front hold frontDrive holdDrive motors','Fit sliders before closing the guides. Verify lateral clearance, tooth overlap and axial capture through each stroke.'),
        ('Catch path','Riser Bank Runway Edge Lip trayLegs cup','Fit support shims and restraints. Check rebound, runout and finger access at the catch with the drives isolated.'),
        ('Power and leads','liftHub gateHub flex','Secure both hubs. Route the integral leads before closing the shell. Retain slack through all service positions.'),
        ('Lower cabinet','Body Arch Sill Nose Corners Skin Back Face Ribs','Dry-fit courses around the mechanism with access for service. Support the arch and catch independently of cosmetic trim.'),
        ('Phone seat','Bracket Dock Cradle Lips','Use a phone dummy first. Test retention, camera field, buttons, connector access and cable pull.'),
        ('Glazing and lid','Globe Cap Handle Glass Crown Lid','Check panel orientation, sag and side restraint. Support the top from both sides. Keep the cabinet weight off the handle.')]
    listed={m for _,names,_ in stages for m in names.split()}
    if set(groups)-listed:stages.append(('Additional sections',' '.join(sorted(set(groups)-listed)),'Locate and verify every interface before closure.'))
    stages=[(title,[m for m in names.split() if m in groups],note) for title,names,note in stages]
    stages=[s for s in stages if s[1]]
    panels=[]; summary=[]
    for i,(title,modules,note) in enumerate(stages,1):
        n=sum(sum(groups[m].values()) for m in modules)
        summary.append([f'<a href="#s{i}">{i:02} &nbsp; {title}</a>',e(note),num(n)])
        cards=[]
        for m in modules:
            entries=groups[m]
            lines=''.join(f'<li><span>{badge(k)}</span><strong>× {v}</strong></li>' for k,v in sorted(entries.items()))
            if not lines:lines='<li>Mesh only · see leads</li>'
            cards.append(f'<section><h3>{e(m)} <i> / {sum(entries.values())}</i></h3><ul>{lines}</ul></section>')
        panels.append(f'<article id="s{i}"><h2>{i:02} &nbsp; {title} <i> / {num(n)}</i></h2><p>{e(note)}</p><div class="cols">{"".join(cards)}</div></article>')
    leadrows=[[f'{r["index"]:02}',e(r['originModule'])+' · '+r['device'],e(r['toModule']),f'{r["chord_mm"]:.1f}',f'{r["route_mm"]:.1f}'] for r in o['leads']]
    group_count=sum(sum(c.values()) for c in groups.values())
    if group_count!=t['references']:fail('Module coverage')
    pitch='Check gearbox externally.'
    pitch=' &nbsp; / &nbsp; '.join(f'{z["input_teeth"]}T → {z["output_teeth"]}T at {z["centerDistance_mm"]:g} mm' for z in g['stages'])
    pitch+=f' · {g["signedMotorTurnsPerCrank"]:+g} motor turns per positive crank turn.'
    version=f'{g["reduction"]:02g}'
    travel='<a href="compare.html">Compare</a> · '+('<a href="index.html">Build 05</a>' if suffix else '<a href="nine.html">Build 09</a>') if paired else ''
    swap='Register both gears on the same intermediate shaft. Check axial capture on both sides before closing the journal stack.' if suffix else 'Dry-fit the driven gear and confirm radial clearance to the supports.'
    
    tests=[
        ('Fit','Photograph both sides of the mounted drive. Capture all shafts and moving banks. Gauge the supports and mark every joint that can lift off.'),
        ('Guard','Block access to the drive, racks and return path. Test an independent cutoff, actual stopping distance and restart inhibition with the fixture unloaded.'),
        ('Calibrate','Confirm gate polarity and physical home. Obstruct the follower. The front must stay closed. Interrupt communication and verify both axes and lift stop.'),
        ('Load','Use inert spheres. Start with 6, then 40, then a full measured charge. Record the largest motor current, case temperature, shaft deflection and slide force.'),
        ('Delivery','Reconcile every command with one caught ball and a fresh ready state or empty tray. Count doubles, misses, spills, uncommanded motion and manual clears.'),
        ('Service','Isolate power before clearing. Inspect pins, teeth and wires. Verify the battery and phone can be removed without disturbing the load path.')]
    checks=''.join(f'<li><b>□ &nbsp;{a}</b> &nbsp; {b}</li>' for a,b in tests)
    totalpins=sum(v['references'] for k,v in rows.items() if k[0]=='2780')
    return f"""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Rise {version} · Production check</title><style>
*{{box-sizing:border-box}}body{{background:#efeee9;margin:0;color:#162438;font:15px/1.47 system-ui,sans-serif;font-variant-numeric:tabular-nums}}main{{max-width:980px;margin:auto;padding:12px}}
article{{background:white;border-top:4px solid #ba291f;margin:0 0 16px;padding:28px}}h1,h2,h3,p{{margin:0 0 12px}}h1{{font-size:clamp(34px,6vw,64px);line-height:1;letter-spacing:-.07em}}h2{{font-size:24px;line-height:1.14;letter-spacing:-.035em}}h3{{font-size:15px}}small,th{{font:650 11px/1.4 ui-monospace,monospace;letter-spacing:.05em;text-transform:uppercase}}small,i{{color:#526176}}i{{font-style:normal;font-weight:500}}
b.hold{{background:#ba291f;color:white;padding:4px 9px;float:right}}a,button{{font-weight:650;color:#005d84;text-underline-offset:3px}}button{{font:inherit;border:0;background:#162438;color:white;padding:7px 13px;border-radius:7px;cursor:pointer}}nav,.stats{{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:14px 0}}.stats{{background:#f6f5f2;padding:14px 18px;justify-content:space-between}}.stats b{{display:block;font-size:29px;letter-spacing:-.05em}}
table{{border-collapse:collapse;width:100%;margin:0 0 16px;font-size:14px}}td,th{{border-bottom:1px solid #d5dce0;padding:6px 8px 6px 0;text-align:left;vertical-align:top;overflow-wrap:anywhere}}td:last-child,th:last-child{{font-weight:bold;text-align:right;padding-right:0}}td:first-child{{min-width:100px}}td a{{text-decoration:none}}a:hover{{text-decoration:underline}}
.cols{{columns:3;column-gap:16px}}section{{break-inside:avoid;padding:7px 0 12px}}section h3{{background:#edf2f6;padding:4px 7px;margin:0 0 4px}}ul{{padding:0;margin:0;list-style:none}}li{{border-bottom:1px solid #e0e3e7;font-size:14px;padding:4px}}section li{{display:flex;justify-content:space-between}}.chip{{display:inline-block;width:.88em;height:.88em;border-radius:50%;border:1px solid #526176;vertical-align:baseline;background:var(--chip);margin-right:6px}}#checks li{{padding:9px 0}}.mark{{color:#a9221c}}.ref{{font-size:13px}}tr,h2{{break-inside:avoid}}h2,h3{{break-after:avoid}}
@media(max-width:690px){{.cols{{columns:2}}article{{padding:14px}}td,th,li{{font-size:12px}}td:first-child{{min-width:65px}}main{{padding:6px}}.stats div{{min-width:42%}}}}
@media(max-width:395px){{.cols{{columns:1}}}}
@page{{margin:12mm}}
@media print{{body{{background:white;font-size:10pt;print-color-adjust:exact}}nav,button{{display:none}}main{{padding:0}}article{{margin:0;padding:9px 0;break-inside:avoid}}.cols li{{padding:1px 3px}}h1{{font-size:32pt}}h2{{font-size:15pt}}h3{{font-size:10pt}}td,th,li,.ref{{font-size:8.5pt;padding:3px}}a{{color:inherit;text-decoration:none}}.stats{{padding:3px 10px}}.stats b{{font-size:15pt}}.page{{break-before:page}}.cols{{columns:3}}section{{padding:0 0 7px}}}}
</style><main>
<article><b class=hold>HOLD</b><small>ATLAS / Build verification</small><h1>Rise {version}</h1>
<p>Bench assembly sequence · unbuilt · inert test spheres only</p>
<nav>{travel}<a href="../?gear=g{g['reduction']:g}">Viewer</a><a href="#drive">Wiring</a><a href="#lots">Sourcing</a><a href="#s1">Modules</a><a href="#checks">Bench</a><button onclick="window.print()">Print</button></nav>
<div class=stats>{stat(t['loose_or_devices'],'Parts + devices')}{stat(t['color_part_pairs'],'Design / color')}{stat(t['module_count'],'MPD groups')}{stat(t['transparent_without_plugs'],'Clear pieces')}</div>
<p><b>{num(t['references'])} references match the module bill.</b> Count the {d.get(PLUG,0)} attached plugs once with their devices. The phone, power cells, fixtures, guards, supplemental sensors and restraints require separate sourcing.</p>
<p class=ref>{labelparts} · <a href="parts{suffix}.csv">Consolidated bill</a> · <a href="audit{suffix}.json">Checks and hashes</a> · <a href="audit_parts.py">Rebuild</a></p>
<h2>Assembly sequence</h2><p>Proposed bench order. Dry-fit modules before final closure. The original file order follows CAD groups.</p>
{table(['Station','Hold point','Refs'],summary)}
<small>MPD SHA-256 · {o['inputs'][path.name][:18]}…</small></article>
<article id=drive class=page><h2>Drive and wiring</h2>
<p><b>{pitch}</b> {swap} Counted {totalpins} friction pins 2780 in the model. Check the actual pin positions, bearing spacing, tooth engagement, shaft retention and motor case reaction with the drive disconnected.</p>
{table(['LDraw','Device','LEGO','Count'],unique_devices())}
<p><b>{t['ports_used']} / {t['ports_available']} hub ports assigned.</b> Lift A drives the 21980. Lift B reads the 26912 phase flag. Gate A operates the front stop. Gate B holds the follower. Provide separate input hardware for any additional wired sensors.</p>
<p>45303 has no integral position reading. Check the flag across a full turn and stop on stale feedback. The two 88008 motors can report rotation. Independently verify slider position after backlash or a skipped tooth.</p>
<p class=ref>{link('https://github.com/pybricks/technical-info/blob/master/assigned-numbers.md','Device IDs')} · {link('https://rcbrick.com/motors-compatible-with-lego-powered-up-app/','Motor feedback')} · {link('https://brickarchitect.com/parts/category-13','Assembly references')}</p>
<h2>Lead allowance</h2>
{table(['Mesh','Near device','Near hub','Direct mm','Path mm'],leadrows)}
<p>Lengths follow modeled ribbon centerlines. Device and hub labels use the nearest CAD reference origins. Verify actual port labels. Measure each captive lead between strain reliefs, including the installed bend, service slack and access for unplugging. Move the hub if the route pulls tight. Keep leads clear of moving parts.</p>
<p><b>Record the bench sample</b> &nbsp; Lift ______ &nbsp; Sensor ______ &nbsp; Front ______ &nbsp; Hold ______ mm</p></article>
<article id=lots class=page><h2>Order review</h2>
<p><b>{failed} unknown or unlisted combinations.</b> The {palette['asOf']} <a href="palette.json">catalog snapshot</a> checks known colors by design family. It does not establish stock, price or mold interchangeability. Check fitted dimensions on {marks['Mold check']} alias lines. Device colors follow the CAD shell.</p>
{table(['Part · color','Priority lines','Action','Qty'],[lot(k) for k in rows if risk(k) or k[0]=='59349'])}
<p>Source one sample of each unusual item first. Check clear panel orientation, red arch availability and ballast mass before ordering a full cabinet. Reweigh both banks after any substitution.</p>
<h2>Largest lots</h2>{table(['Part · color','Description','Catalog','Qty'],[lot(k) for k in sorted(rows,key=lambda z:-rows[z]['references'])[:10]])}
<p>Open a description for its catalog entry. Each module line below uses the LDraw design number and numeric color code. The <a href="parts{suffix}.csv">CSV</a> includes each catalog ID, color name, count and URL.</p></article>
<div class=page>{''.join(panels)}</div>
<article id=checks class=page><small>Physical evidence required</small><h2>Bench record</h2>
<p>Revision __________ &nbsp; Date __________ &nbsp; Builder ________________________</p>
<ul>{checks}</ul>
{table(['Fill','Size range','Requests','Singles','Faults','Clearances'],[[n,'________','________','________','________','________'] for n in [6,40,300]])}
<p>First failed handoff __________________________________________</p>
<p>Measured load limit and basis _________________________________</p>
<p>These fields are blank until physical testing. The model has no food-contact qualification.</p>
</article></main></html>"""

def gears_svg(g):
    """Pitch diameters share one scale. Two axial planes are shown separately."""
    meshes=g['stages']
    v='<svg viewBox="0 0 340 214" role="img" aria-label="Pitch circles by shaft and plane" style="display:block;width:100%;background:#eff3f8;border-radius:10px">'
    v+='<g font-family="system-ui,sans-serif" text-anchor="middle" font-weight="700" font-size="15">'
    def shaft(x,y,teeth,shade):
        r=teeth*2.1
        return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="{shade}" stroke="#172a44" stroke-width="1.5"/>'
                f'<text x="{x}" y="{y+5}" fill="white">{teeth}</text>')
    if len(meshes)==2:
        v+='<path d="M170 52V163" stroke="#ba291f" stroke-width="2" stroke-dasharray="4 4"/>'
    for i,stage in enumerate(meshes):
        a,b=stage['input_teeth'],stage['output_teeth']
        pitch=stage['centerDistance_mm'];length=pitch*4.2
        x=(130 if len(meshes)==1 else 170-length*(1-i))
        y=(107 if len(meshes)==1 else 54+106*i)
        v+=shaft(x,y,a,'#b22522' if i==0 else '#216d88')
        v+=shaft(x+length,y,b,'#172a44' if i+1==len(meshes) else '#216d88')
        v+=f'<text x="49" y="{y+4}" fill="#142e43">{pitch:g} mm</text>'
    v+='</g></svg>'
    return v

def compare(five,nine):
    left,right=five[0],nine[0]
    if left['gear']['reduction']!=5 or right['gear']['reduction']!=9:fail('Expected 5 and 9')
    rows={**five[1],**nine[1]}
    colors={**five[3],**nine[3]}
    def bill(item):
        return Counter({k:r['loose_or_device_count'] for k,r in item[1].items()})
    a,b=bill(five),bill(nine)
    common=a&b
    onlya,onlyb=a-b,b-a
    union=a|b
    if common+onlya!=a or common+onlyb!=b or common+onlya+onlyb!=union:fail('Stock reconciliation')
    def amt(counts):return sum(counts.values())
    def write_parts():
        with (HERE/'common.csv').open('w',newline='') as f:
            w=csv.writer(f)
            w.writerow(['part','color','color_name','label','shared','extra_05','extra_09','total_05','total_09','one_changeover_kit','two_full_machines'])
            for k in sorted(union):
                p,c=k
                w.writerow([p+'.dat',c,rows[k]['color_name'],rows[k]['label'],common[k],onlya[k],onlyb[k],a[k],b[k],union[k],a[k]+b[k]])
    write_parts()
    # Compare both quantities and complete placements per subassembly.
    def placement_data(name):
        modules,refs,counts,surfaces=parse(ROOT/name)
        details=defaultdict(Counter)
        for n,p,c,t,m in refs:
            details[n][(p,c,tuple(round(x,5) for x in (*t,*m)))]+=1
        if surfaces:details['flex'][hashlib.sha256(repr(surfaces).encode()).hexdigest()]+=1
        return details
    ca,cb=placement_data(left['model']),placement_data(right['model'])
    altered=[]
    for k in sorted(set(ca)|set(cb)):
        if ca[k]==cb[k]:continue
        l=five[2].get(k,{});r=nine[2].get(k,{})
        why='Route mesh' if k=='flex' else 'Placement' if l==r else 'Parts'
        altered.append((k,sum(l.values()),sum(r.values()),why))
    def tr(items,tag='td'):
        return '<tr>'+''.join(f'<{tag}>{x}</{tag}>' for x in items)+'</tr>'
    def table(head,body):
        return '<table><thead>'+tr(head,'th')+'</thead><tbody>'+''.join(tr(row) for row in body)+'</tbody></table>'
    def opt(item,label,name,control):
        g=item[0]['gear']
        count=item[0]['totals']['loose_or_devices']
        return (f'<div><h2><a href="{name}">Rise {label} ↗</a></h2>{gears_svg(g)}'
                f'<p><b>{g["signedMotorTurnsPerCrank"]:+g} input turns per crank turn</b><br>{count:,} parts and devices · {control}</p></div>')
    changes=[]
    for k in sorted(set(onlya)|set(onlyb)):
        p,c=k
        chip=f'<span class="chip" style="--chip:{colors.get(str(c),"#ddd")}"></span>'
        name=f'<a href="{e(rows[k]["source"])}">{e(p)} · {c}</a>'
        changes.append([chip+name,e(rows[k]['label']),common[k],onlya[k] or '·',onlyb[k] or '·'])
    leads=[]
    if len(left['leads'])!=len(right['leads']):fail('Lead count changed')
    for lhs,rhs in zip(left['leads'],right['leads']):
        fields=('index','originModule','device','toModule')
        if any(lhs[k]!=rhs[k] for k in fields):fail('Check lead ordering')
        leads.append([lhs['index'],lhs['originModule']+' / '+lhs['device'],lhs['toModule'],lhs['route_mm'],rhs['route_mm']])
    base=(HERE/'index.html').read_text().split('<main>')[0]
    base=base.replace('<title>Rise 05 · Production check','<title>Rise · Drive comparison')
    base=base.replace('</style>','''.pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px}
.pair p{font-size:14px;margin:11px 0}.pair h2{font-size:20px}
@media(max-width:580px){.pair{grid-template-columns:1fr}td:first-child{min-width:65px}td,.chip{font-size:11px}.chip{display:none}th{font-size:10px;word-break:normal}td{overflow-wrap:anywhere}}
@media print{.pair svg{max-height:155px}#change td{font-size:8.4pt}#change td:first-child{min-width:88px}}
</style>''')
    page=f"""{base}<main><article><b class=hold>HOLD</b><small>Atlas / drive selection</small><h1>One cabinet, two drives</h1>
<nav><a href="index.html">Build 05</a><a href="nine.html">Build 09</a><a href="common.csv">Shared inventory ↓</a><a href="#change">Changed parts</a><button onclick="window.print()">Print</button></nav>
<div class=pair>{opt(five,'05','index.html','C5')}{opt(nine,'09','nine.html','C9')}</div>
<p>Pitch circles show tooth count and center distance by gear plane. On 09 the two blue gears share a shaft. The added mesh reverses the required motor direction. Match the control profile and check actual polarity before coupling the load.</p>
<div class=stats><div><b>{amt(common):,}</b><small>Common quantity</small></div><div><b>+{amt(onlya)}</b><small>For 05</small></div><div><b>+{amt(onlyb)}</b><small>For 09</small></div><div><b>{amt(union):,}</b><small>One rebuild kit</small></div></div>
<p>Match exact LDraw part and color across the entire machine. A rebuild kit assumes reuse and disassembly. Two simultaneous builds require {amt(a)+amt(b):,} parts and devices. Each bill treats four plugs as integral.</p>
<h2>Rebuild these sections</h2>
{table(['Module','05 refs','09 refs','Changed'],altered)}
<p>Mark the input, intermediate and output shafts before removal. Re-establish journal positions and motor support before fitting the gears. Hand-cycle without power. Verify axial retention, bearing alignment, free play, wiring and crank phase after the change.</p>
</article><article class=page id=change><h2>Parts that change in quantity</h2>
<p>Columns show shared quantities on changed lines and the extra pieces for each drive. The <a href="common.csv">full bill</a> includes unchanged parts. Part IDs retain mold suffixes. The number after the dot identifies LDraw color.</p>
{table(['ID · color','Part','Shared','+05','+09'],changes)}
<h2>Lead routes in millimeters</h2>{table(['Mesh','Device','Hub','05','09'],leads)}
<p>Modeled ribbon lengths exclude a verified service allowance. Measure installed strain reliefs. The phone charge lead has a separate route.</p>
<small>05 · {left['inputs']['Rise.mpd'][:14]} &nbsp; / &nbsp; 09 · {right['inputs']['Rise9.mpd'][:14]}</small>
</article></main></html>"""
    (HERE/'compare.html').write_text(page)
    print('Shared, extra 05, extra 09, rebuild kit',*[amt(d) for d in (common,onlya,onlyb,union)])
    print('Changed sections',altered)

if __name__=='__main__':
    if len(sys.argv)>1:
        save(Path(sys.argv[1]).resolve())
    else:
        compare(save(ROOT/'Rise.mpd',True),save(ROOT/'Rise9.mpd',True))
