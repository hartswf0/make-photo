"""Read per-step extremal snapshots from rack.mjs. All forces in N and torques in mN·m."""
import csv,hashlib,json,math
from pathlib import Path
HERE=Path(__file__).resolve().parent
def read(filename):
    return json.loads((HERE/filename).read_text())
MOTION=read('rack-motion.json')['release']
RATING=read('previous.json')['measuredTestPoint']
REF_T=RATING['load_mNm']
REF_SPEED=RATING['BoostExternalRPM']
TIMES={'front':{'up':.38,'down':.38},'hold':{'up':.29,'down':.32}}
OPTIONS={'illustrative':(.025,.25,.90,1),'lowSupply':(.025,.25,.90,.8),'stress':(.040,.5,.80,.8)}
def limits(name):
    stroke=.4*math.hypot(*MOTION[name]['delta'])
    angle=abs(MOTION[name+'Drive']['radians'])
    return stroke,angle,stroke/angle
def evaluate(name,phase,lo,hi,case):
    stroke,angle,radius=limits(name)
    kg,drag,eta,supply=OPTIONS[case]
    dur=TIMES[name].get(phase)
    speed=15*angle/dur if dur else 0
    accel=math.pi**2*stroke*.001/(2*dur*dur) if dur else 0
    bias=kg*9.81*math.cos(math.radians(12))**2
    bias+=drag*dict(up=1,down=-1,dwell=0)[phase]
    # Actuator force offsets gravity, directed guide drag and signed force on rack.
    force=max(abs(bias-lo),abs(bias-hi))+kg*accel
    torque=force*radius/eta
    ceiling=REF_T*.8*supply
    cap=REF_SPEED*.8*supply
    return dict(requiredMNm=torque,marginMNm=ceiling-torque,ceilingMNm=ceiling,rpm=speed,
                limitRPM=cap,speedMarginRPM=cap-speed,forceN=force,accelMps2=accel,
                minLegSec=15*angle/cap,passBoth=torque<=ceiling and speed<=cap)
def analyze(r):
    assert hashlib.sha256((HERE/'rack-model.mjs').read_bytes()).hexdigest()==r['sourceSHA256']
    result=[]
    for gate in TIMES:
        full=r[gate]['all']
        assert full['samples']==round(r['seconds']*r['params']['hz'])
        assert sum(r[gate][d]['samples'] for d in ('up','down','dwell'))==full['samples']
        assert full['bound']['bound']>=full['abs']['abs']-1e-6
        assert abs(max(r[k]['all']['largest']['largest'] for k in TIMES)-r['peakFingerNormalN'])<.00006
        for phase in ('up','down','dwell'):
            z=r[gate][phase]
            lo,hi=z['low']['low'],z['high']['high']
            assert math.isclose(max(abs(lo),abs(hi)),z['bound']['bound'],abs_tol=1e-8)
            assert z['bound']['direction']==phase
            for case in OPTIONS:
                result.append(dict(run=r['code'],gate=gate,phase=phase,case=case,seconds=r['seconds'],
                    receipts=r['receipts'],fault=r['fault'],samples=z['samples'],loaded=z['loaded'],
                    simultaneous=z['n']['n'],peakManifoldN=z['largest']['largest'],
                    sumNormalN=z['sum']['sum'],maxAbsAxialN=z['abs']['abs'],minWithFrictionN=lo,
                    maxWithFrictionN=hi,absWithFrictionN=z['bound']['bound'],peakTime=z['bound']['t'],
                    **evaluate(gate,phase,lo,hi,case)))
    return result
def summarize():
    paths=sorted(HERE.glob('rack-[A-Z]*.json'))
    probes=[read(path) for path in paths]
    probes=[p for p in probes if p['code']!='FullA' or p.get('matchesReference')]
    for p in probes:
        if p['code']=='FullA':
            assert p['complete'] and p['matchesReference'] and not p['fault']
            assert p['referenceSHA256']==hashlib.sha256((HERE/'inputs/flatA.json').read_bytes()).hexdigest()
            assert p['receipts']==p['exits']==300
            assert p['peakFingerNormalN']==read('inputs/flatA.json')['peakFingerNormalN']
    startup=read('startup-A.json')
    assert startup['seconds']==20 and startup['code']=='A'
    startup['code']='A20'
    probes.append(startup)
    assert probes
    rows=[x for r in probes for x in analyze(r)]
    with (HERE/'rack-cases.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0].keys())
        w.writeheader()
        for row in rows:w.writerow({k:round(v,7) if isinstance(v,float) else v for k,v in row.items()})
    summary={}
    for g in TIMES:
        out=summary[g]={}
        for c in OPTIONS:
            tests=[x for x in rows if x['gate']==g and x['case']==c and not x['fault']]
            out[c]=dict(worstTorque=max(tests,key=lambda x:x['requiredMNm']),maxRPM=max(t['rpm'] for t in tests),
                        minimumRPMmargin=min(t['speedMarginRPM'] for t in tests),
                        peakBoundN=max(t['absWithFrictionN'] for t in tests))
    (HERE/'rack-summary.json').write_text(json.dumps(summary,indent=2)+'\n')
    print('runs',[(r['code'],r['seconds'],r['receipts'],r['fault'],r['peakFingerNormalN']) for r in probes])
    for g in TIMES:
        for c,x in summary[g].items():
            w=x['worstTorque']
            print(g,c,w['run'],w['phase'],[round(z,4) for z in (w['requiredMNm'],w['marginMNm'],x['peakBoundN'],x['maxRPM'],x['minimumRPMmargin'])])
if __name__=='__main__':summarize()
