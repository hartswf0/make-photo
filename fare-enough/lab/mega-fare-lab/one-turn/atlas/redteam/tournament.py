"""Offline crank screen, units N, mm, mN·m, kg, seconds. No motor commands."""
import csv, itertools, hashlib, json, math, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
REF_RPM, REF_MNM, RESERVE = 201,40.8,.80
# module-1 examples, final shaft driven by last gear. Compound layouts are hypothetical.
DRIVES = {'8-24':(3,1,12),'8-40':(5,1,20),'16-40 + 16-40':(6.25,2,20),
          '8-24 + 16-40':(7.5,2,20),'8-24 + 8-24':(9,2,12)}
PACES = (.20,.25,.30,1/3,.4,.45,.5,.6,.75,1)
# Total efficiency for a single stage. An assumed extra 0.90 multiplier per extra stage.
CORNERS = list(itertools.product((.55,.70,.80),(.8,1.),(.5,1.,2.),(.25,.125),(0,.010),(1,1.25)))
NOMINAL = (.70,1.,.5,.25,0.,1.)
def banks():
    grams={3006:5.75,3002:1.92,3034:2.27,3795:1.74,3022:.64,87079:.90,3004:.83,2454:3.9,3023:.36,3005:.45,3069:.28,4162:1.05,60479:1.68}
    mass=[0.,0.]
    with (HERE/'Rise.csv').open() as inp:
        for row in csv.reader(inp):
            group,part,_,n=row
            if re.fullmatch('even|odd|tread[0-4]',group):
                i=int(group[-1])%2 if group.startswith('tread') else int(group=='odd')
                mass[i]+=grams[int(re.match(r'\d+',part)[0])]*int(n)*.001
    return mass
def cad_banks():
    parts=json.loads((HERE/'balance.json').read_text())
    mass=[0.,0.]
    with (HERE/'atlas.csv').open() as inp:
        for row in csv.DictReader(inp):
            group=row['assembly']
            if re.fullmatch('even|odd|tread[0-4]',group):
                i=int(group[-1])%2 if group.startswith('tread') else int(group=='odd')
                mass[i]+=parts['partGrams'][row['part'].split('.')[0]]*int(row['count'])
    for m,k in zip(mass,('evenTotal','oddTotal')):
        assert math.isclose(m,parts['movingGrams'][k])
    return tuple(m/1000 for m in mass)
CAD='CAD trim'
EVEN,ODD=banks()
BALANCE={CAD:cad_banks(),'stock':(EVEN,ODD),'move 40 g':(EVEN-.04,ODD+.04),'add 80 g':(EVEN,ODD+.08)}
def screen(drive,pace,balance,contact,case=NOMINAL,*,reserve=RESERVE):
    ratio,stages,pitch=DRIVES[drive]
    a,b=BALANCE[balance]
    eta,battery,drag,ramp,error,load_scale=case
    eta*=.9**(stages-1)
    w=math.tau*pace
    gravity=16*9.81*math.cos(math.radians(12))*(abs(a-b)+error)
    inertia=1000*(a+b+error)*.016**2*(.5*w*w+w/ramp)
    load=contact*load_scale+gravity+inertia+16*drag
    budget=REF_MNM*reserve*ratio*eta*battery
    rpm=60*ratio*pace
    cap=REF_RPM*reserve*battery
    return dict(gravity=gravity,inertia=inertia,drag=16*drag,contact=contact*load_scale,
        required=load,budget=budget,margin=budget-load,motorMNm=load/(eta*ratio),toothN=load/pitch,
        motorRPM=rpm,rpmLimit=cap,speedMargin=cap-rpm,dragLimitN=drag+(budget-load)/16,
        torqueMarginPctOfBudget=100*(1-load/budget),spare=min(1-load/budget,1-rpm/cap))
def score(contact):
    rows=[]
    for drive,pace,balance in itertools.product(DRIVES,PACES,BALANCE):
        scenarios=[screen(drive,pace,balance,contact,x) for x in CORNERS]
        worst=min(scenarios,key=lambda t:t['spare'])
        rows.append(dict(drive=drive,hz=pace,balance=balance,passes=sum(t['spare']>=0 for t in scenarios),
                         worstSpare=worst['spare'],minMargin=min(t['margin'] for t in scenarios),
                         minRPM=min(t['speedMargin'] for t in scenarios),**screen(drive,pace,balance,contact)))
    # First prefer meeting both limits everywhere, then broad coverage, minimax reserve, pace, nominal reserve.
    return sorted(rows,key=lambda r:(r['passes'],r['worstSpare'],r['hz'],r['spare'],r['margin']),reverse=True)
def read(path):
    return json.loads(path.read_text())
def eligible(r):
    p=r['settings']
    return (not r['fault'] and r['maxDepth']<=1 and r['out']==p['n']==len(set(z['id'] for z in r['receipts']))==len(r['receipts'])==300
            and r.get('park',{}).get('turns',0)>0 and len(r['starts'])==300
            and sorted(e['id'] for e in r['events'])==list(range(300))
            and all(r[k]==0 for k in ('stranded','onSteps','inChute'))
            and p['tilt']==-6 and not p.get('prepack') and p['depth']==128
            and r['loads']==[1]*300 and p['bin']==176 and p['T'] in (2,5) and p['stroke']==32 and p['shelf']==0 and p['d']==18.5)
ADVERSE=(.55,.8,2.,.125,.010,1.25)
def legacy():
    old=read(HERE/'previous.json')
    r=max(old['rise'],key=lambda t:t['peakContact_N'])
    ass=old['assumptions']
    check=r['hypothetical5to1']
    assert check['ratio']==5 and check['crankHz']==.5 and check['guideDragN']==.5
    assert ass['reserveFraction']==.2 and ass['overallGearEfficiency']==.7
    total=sum(ass['bankMasses_kg'])
    gravity=16*check['imbalanceKg']*9.81*math.cos(math.pi/15)
    inertia=.256*total*(.5*math.pi**2+math.pi/ass['liftStarts_s'])
    contact=32*r['peakContact_N']
    budget=check['bothBanks']['screeningCeiling_mNm']
    def data(drag):
        load=gravity+inertia+16*drag+contact
        return dict(dragN=drag,demand=load,margin=budget-load,pctOfCeiling=100*(1-load/budget),
                    pctOfDemand=100*(budget/load-1))
    actual=data(.5)
    assert round(actual['demand'],4)==check['bothBanks']['outputDemand_mNm']
    return dict(peakBankN=r['peakContact_N'],gravity=gravity,inertia=inertia,contact=contact,
                budget=budget,original=actual,oneNewtonAlternative=data(1),
                trimWithOldPeak=screen('8-40',.5,CAD,contact))
def comparison(peak,projected,envelope,drive='8-40',hz=.5):
    out={}
    for name,contact in [('projected',projected),('screen',envelope),('oneBank',16*peak),('bothBanks',32*peak)]:
        point=(drive,hz,CAD,contact)
        nominal=screen(*point)
        out[name]=dict(reference=screen(*point,reserve=1.),nominal=nominal,
            lowSupply=screen(*point,(.7,.8,.5,.25,0.,1.)),
            drag1N=screen(*point,(.7,1.,1.,.25,0.,1.)),adverse=screen(*point,ADVERSE),
            passingCases=sum(screen(*point,case)['spare']>=0 for case in CORNERS),
            extraMidStrokeN=nominal['margin']/16)
    return out
def calculate(paths):
    probe=read(HERE/'probe.json')
    other=read(HERE/'alternate.json')
    rejected=read(HERE/'rejected.json')
    assert rejected['fault']=='penetration' and rejected['maxDepth']>1
    for run in (probe,other):
        assert run['sourceSHA256']==hashlib.sha256((HERE/'solver.mjs').read_bytes()).hexdigest()
        assert not run['fault'] and run['samples']==8*run['settings']['hz']
        assert run['normal'][4]<=run['withFriction'][6]
    raw=max(r['normal'][4] for r in (probe,other))
    bound=max(r['withFriction'][6] for r in (probe,other))
    nine=read(HERE/'nine.json')
    pace=read(HERE/'pace.json')
    assert nine['sourceSHA256']==probe['sourceSHA256'] and nine['samples']==20*480
    assert nine['fault'] is None and nine['maxDepth']<=1
    slow=next(x for x in pace if x['ratio']==9)
    fast=next(x for x in pace if x['ratio']==5)
    assert not slow['fault'] and not fast['fault']
    assert slow['settings']==nine['settings'] and slow['peakN']==nine['peakN']
    assert slow['loadCase']==nine['loadCase'] and slow['catches']==nine['receipts']
    probes=read(HERE/'deck-checks.json')
    traces=[]
    for path in sorted(paths):
        r=read(path)
        assert eligible(r),path
        z=r['loadCase']
        assert math.isclose(z['peak'],z['leverMm']*(z['evenN']+z['oddN']))
        traces.append(dict(file=path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),settings=r['settings'],
                           maxDepth=r['maxDepth'],peakBankN=r['peakN'],loadCase=z,
            deckCheck=probes.get(path.stem.removeprefix('flat')),receipts=len(r['receipts']),
            paceProjected=screen('8-40' if r['settings']['T']==2 else '8-24 + 8-24',1/r['settings']['T'],CAD,z['peak']),
            paceTwicePeak=screen('8-40' if r['settings']['T']==2 else '8-24 + 8-24',1/r['settings']['T'],CAD,32*r['peakN']),
            adverseTwicePeak=screen('8-40' if r['settings']['T']==2 else '8-24 + 8-24',1/r['settings']['T'],CAD,32*r['peakN'],ADVERSE)))
    # Keep full-run normal-only peaks separate from the short-run friction screen.
    active=[r for r in traces if r['settings']['T']==2]
    slowtraces=[r for r in traces if r['settings']['T']==5]
    slowpeak=max([slow['peakN']]+[t['peakBankN'] for t in slowtraces])
    slowproject=max([slow['loadCase']['peak']]+[t['loadCase']['peak'] for t in slowtraces])
    slowbound=max(slowproject,nine['withFriction'][6])
    contact=max([bound,slowbound,fast['loadCase']['peak']]+[t['loadCase']['peak'] for t in traces])
    rows=score(contact)
    key=('8-40',.5,CAD,contact)
    peak=max([fast['peakN']]+[t['peakBankN'] for t in active])
    normal=max([fast['loadCase']['peak']]+[t['loadCase']['peak'] for t in active])
    sensitivity={}
    for i,(label,changed) in enumerate(zip(('efficiency','lowSupply','drag','ramp','imbalance','contact'),(.55,.8,2.,.125,.01,1.25))):
        variant=list(NOMINAL);variant[i]=changed
        sensitivity[label]=screen(*key,variant)
    report=dict(reference=dict(rpm=REF_RPM,mNm=REF_MNM,reserveFactor=RESERVE),banksKg=BALANCE,
        probeNormal=raw,probeFrictionScreen=bound,fullRuns=traces,contact=contact,casesPerEntry=len(CORNERS),
        entries=len(rows),allPass=sum(r['passes']==len(CORNERS) for r in rows),best=rows[0],
        bestHalfHz=next(r for r in rows if r['hz']==.5),
        proposed=screen(*key),stock=screen('8-40',.5,'stock',contact),
        adverse=screen(*key,ADVERSE),sensitivity=sensitivity,legacy=legacy(),
        comparison=comparison(peak,normal,max(bound,normal)),peakBankN=peak,
        nine=comparison(slowpeak,slowproject,slowbound,'8-24 + 8-24',.2),ninePeakN=slowpeak,
        nineSource=[r['file'] for r in slowtraces] or [],
        comparisonSource=[r['file'] for r in active] or [])
    report['jam']=dict(
        rejectedShelf=screen('8-40',.5,'stock',rejected['loadCase']['peak']),
        rejectedTrim=screen('8-40',.5,CAD,rejected['loadCase']['peak']),
        trimExtraMidStrokeN={f:report['proposed']['margin']-16*f for f in (1,2,3,4,5)},
        extraMidStrokeN={f:report['stock']['margin']-16*f for f in (1,2,3,4,5)},
        extra4NAtAngleMNm={a:4*16*math.sin(math.radians(a)) for a in (0,5,15,45,90)},
        maxTravelBeforeBrakingMm={ms:32*math.sin(math.pi*.5*ms*.001) for ms in (10,25,50,100,200)},
        lowSupplyMaxHz=RESERVE*REF_RPM*.8/(5*60))
    report['jam']['nineTravelMm']={ms:32*math.sin(math.pi*.2*ms*.001) for ms in (10,25,50,100,200)}
    report['jam']['nineLowSupplyMaxHz']=RESERVE*REF_RPM*.8/(9*60)
    a=read(HERE/'inputs/flatA.json')
    old=read(HERE/'previous.json')
    front=old['rise'][0]['front']
    pitch=front['effectivePitchRadius_mm']
    report['gateA']=dict(normalN=a['peakFingerNormalN'],pitchMm=pitch,
        hypotheticalIfFullyAxialMNm=a['peakFingerNormalN']*pitch/.90,ceilingMNm=.8*REF_MNM,
        rpm=15*front['shaftTurnsAbsolute']*math.tau/(2*300*.38),ceilingRPM=126*.8)
    if (HERE/'full-audit.json').exists():
        impact=read(HERE/'full-audit.json')['gates']['front']['largestManifold']
        assert math.isclose(impact['largest'],a['peakFingerNormalN'],abs_tol=.00005)
        report['gateA']['replayedFrontImpact']=impact
    return rows,report
def output(paths):
    rows,report=calculate(paths)
    with (HERE/'standings.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0].keys());w.writeheader()
        for row in rows:w.writerow({k:round(v,6) if isinstance(v,float) else v for k,v in row.items()})
    (HERE/'report.json').write_text(json.dumps(report,indent=2)+'\n')
    headers=['# Crank comparison with the revised inventory','',
        'The tables use 263.29 g and 262.29 g as estimated moving masses. All torques are in mN·m at the crank. Headroom is the difference divided by the stated ceiling. Rows use unrounded inputs.','']
    if report['fullRuns']:
        headers.extend(['## Complete dispensing traces','',
            'A completed trace has 300 distinct receipts and single exits. The [independent deck check](deck-checks.json) measures post-step overlap during an initial interval. Values above 1 mm fail that check. Those traces still provide sensitivity cases. No whole-run geometric certification follows from a short check.','',
            '| Trace | Crank Hz | Manifold mm | Direct mm / seconds checked | Projected demand | Twice-peak demand | Twice-peak margin | Combined stress margin at twice peak |',
            '|---|---:|---:|---:|---:|---:|---:|---:|'])
        for trace in report['fullRuns']:
            d=trace['deckCheck']
            direct=f"{d['analyticMaxDuringProbe_mm']:.4f} / {d['checkedThrough_s']}" if d else 'Unavailable'
            if d and d['exceeds1mmInProbe']:direct+=' (fails)'
            headers.append(f"| {trace['file']} | {1/trace['settings']['T']:.2f} | {trace['maxDepth']:.4f} | {direct} | {trace['paceProjected']['required']:.2f} | {trace['paceTwicePeak']['required']:.2f} | {trace['paceTwicePeak']['margin']:+.2f} | {trace['adverseTwicePeak']['margin']:+.2f} |")
        headers.extend(['','The following tables take the highest contact estimates at each speed across both complete and short traces. The 9:1 early sample can exceed a complete trace.',''])
    for name,key,sources in [('9:1 at 0.20 Hz','nine',report['nineSource']),('5:1 at 0.50 Hz','comparison',report['comparisonSource'])]:
        part=report[key]
        headers.extend(['## '+name,'','Contact data from '+', '.join(sources+['20 s pace trial'])+'. The friction allowance comes only from the short probe at this pace.','',
            '| Load model | Condition | Required | Ceiling | Margin | Headroom | Motor rpm / limit |',
            '|---|---|---:|---:|---:|---:|---:|'])
        for k,label in [('projected','Projected normals'),('screen','With probe allowance'),('bothBanks','Twice peak')]:
            for c,name2 in [('reference','Reference'),('nominal','Screened'),('lowSupply','Low supply'),('adverse','Combined stress')]:
                row=part[k][c]
                headers.append(f"| {label} | {name2} | {row['required']:.2f} | {row['budget']:.2f} | {row['margin']:+.2f} | {row['torqueMarginPctOfBudget']:.2f}% | {row['motorRPM']:.0f} / {row['rpmLimit']:.2f} |")
        headers.extend(['',f"Across 144 stress combinations, projected normals pass {part['projected']['passingCases']}, the probe allowance passes {part['screen']['passingCases']} and twice peak passes {part['bothBanks']['passingCases']}.",''])
    headers.append('See [assumptions and limitations](README.md) and the [complete calculations](report.json).')
    (HERE/'comparison.md').write_text('\n'.join(headers)+'\n')
    print(json.dumps(report,indent=2))
if __name__=='__main__':
    output([Path(s) for s in sys.argv[1:]] if sys.argv[1:] else sorted((HERE/'inputs').glob('flat*.json')))
