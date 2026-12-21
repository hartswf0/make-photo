"""Rebuild report.json from the adjacent input snapshots, without a solver.
Run with --check to also verify byte equality against the powered tree.
"""
import csv
import hashlib
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'input'
SOURCE = {
    'current.json':'check/current.json', 'flat22.json':'sim/flat22.json',
    'flat23.json':'sim/flat23.json', 'short.json':'wheel/short.json',
    'small.json':'wheel/small.json','rise-motion.json':'rise/motion.json',
    'wheel-motion.json':'wheel/motion.json','Rise-Bench.mpd':'rise/Rise-Bench.mpd',
    'Wheel.csv':'wheel/Wheel.csv', 'Wheel.mpd':'wheel/Wheel.mpd'
}
def read(name):
    return json.loads((DATA/name).read_text())
def audit():
    result = {}
    for name, path in SOURCE.items():
        buf = (DATA/name).read_bytes()
        if '--check' in sys.argv and (ROOT/'../../powered'/path).read_bytes() != buf:
            raise ValueError('stale snapshot of powered/'+path)
        result[name] = dict(source='powered/'+path,sha256=hashlib.sha256(buf).hexdigest())
    return result

def pitch(motion, fast, slow):
    a,b = (motion['moving'][name] for name in (fast,slow))
    ratio = abs(a['ratio']/b['ratio'])
    centres = .4 * math.dist(a['pivot'], b['pivot'])
    return ratio, centres * ratio / (1+ratio)
def mount(name, group):
    pins=[]
    inside=False
    for line in (DATA/name).read_text().splitlines():
        if line.startswith('0 FILE '):
            inside = line.strip()=='0 FILE '+group+'.ldr'
        elif inside and line.endswith('2780.dat'):
            xyz = list(map(float,line.split()[2:5]))
            if group!='mount' or xyz[2]==0:
                pins.append(xyz)
    assert len(pins)==2
    return .4*math.dist(*pins)

ref=read('current.json')
rise=read('rise-motion.json')
wheel=read('wheel-motion.json')
riseRatio,riseRadius=pitch(rise,'pinion','cam')
first,firstRad=pitch(wheel,'drive','compound')
second,wheelRadius=pitch(wheel,'compound','wheel')
wheelRatio=first*second
riseSpan=mount('Rise-Bench.mpd','liftMotor')
wheelSpan=mount('Wheel.mpd','mount')
T=ref['torque']
eta=ref['eff']
reserve=.20
factor=1-reserve
rpm=201
rackRPM=126
rackEta=.90
ringKg=1
ringM=.187
exampleDelay=.05
assert T==40.8
def drive(torque,ratio,radius,span,peakRPM):
    req=torque/(ratio*eta)
    budget=T*ratio*eta
    return dict(outputDemand_mNm=torque, referenceOutput_mNm=budget,
        referenceMargin_mNm=budget-torque, screeningCeiling_mNm=budget*factor,
        screeningMargin_mNm=budget*factor-torque, inputDemand_mNm=req,
        minimumInputWithReserve_mNm=req/factor, lastMeshTangential_N=torque/radius,
        mountCouplePerPin_N=req/span, peakRPM=peakRPM, speedMarginRPM=rpm*factor-peakRPM,
        minMeasuredOutputLimitWithReserve_mNm=torque/factor,
        meshLoadAtScreeningCeiling_N=budget*factor/radius,
        mountReactionAtScreeningCeiling_N=T*factor/span,
        stressAndSpeedFit=torque<=budget*factor and peakRPM<=rpm*factor)
def lift(r,ratio,radius,hz,imbalance,drag):
    rad=r['settings']['stroke']/2
    w=math.tau*hz
    gravity=imbalance*9.81*rad*math.cos(math.pi/15)
    accel=sum(ref['masses'])*rad**2/1000*(.5*w*w+w/ref['start'])
    base=gravity+accel+drag*rad
    one=base+rad*r['peakN']
    speed=hz*ratio*60
    return dict(imbalanceKg=imbalance, guideDragN=drag, crankHz=hz, ratio=ratio,
        slidePeak_mm_s=w*rad, exampleDelayTravel_mm=w*rad*exampleDelay,
        gravity_mNm=gravity, inertia_mNm=accel, equalBankContactCeiling_N=(factor*T*ratio*eta-base)/(2*rad),
        oneBank=drive(one,ratio,radius,riseSpan,speed),
        bothBanks=drive(one+rad*r['peakN'],ratio,radius,riseSpan,speed))
def gate(r,name,legs,period,n):
    gear=rise['release']
    distance=.4*math.hypot(*gear[name]['delta'])
    rad=abs(gear[name+'Drive']['radians'])
    radius=distance/rad
    speed=15*rad/min(legs)
    worst=r['peakFingerNormalN']
    return dict(stroke_mm=distance, effectivePitchRadius_mm=radius, legTimes_s=legs,
        positionMotion_pct=100*n*sum(legs)/period, linearTravel_m=2*n*distance/1000,
        strokes=2*n, rackPeak_mm_s=speed*math.tau*radius/60,
        exampleDelayTravel_mm=speed*math.tau*radius/60*exampleDelay,
        shaftTurnsAbsolute=n*rad/math.pi, peakRPM=speed,
        referenceMinLeg_s=15*rad/rackRPM, screeningMinLeg_s=15*rad/(factor*rackRPM),
        screeningSpeedMarginRPM=rackRPM*factor-speed,
        inputContactOnly_mNm=worst*radius/rackEta,
        remainingDragAndInertia_N=T*rackEta*factor/radius-worst)
def ramp(case):
    r=read('flat%d.json'%case['trial'])
    s=r['settings']
    assert s['slowGate'] and s['whole'] and s['stroke']==32 and s['pitch']==16
    turns=len(r['restarts'])
    assert turns==r['park']['turns']
    duration=max(r['park']['home'],r['park']['closed'])
    tx=r['restarts']
    bursts=[1]
    for t0,t1 in zip(tx,tx[1:]):
        if t1-t0>s['T']+.0002:
            bursts.append(0)
        bursts[-1]+=1
    n=len(r['starts'])
    m1,m2=ref['masses']
    orig=lift(r,riseRatio,riseRadius,1/s['T'],abs(m1-m2),ref['drag'])
    assert abs(orig['bothBanks']['outputDemand_mNm']-case['bothBanks'])<.03
    return dict(hz=s['hz'],seed=s['seed'],fill=s['n'], diameter_mm=s['d'],
        receipts=len(r['receipts']), commands=n, peakContact_N=r['peakN'],
        worstEitherGate_N=r['peakFingerNormalN'], elapsed_s=duration,crankTurns=turns,
        motorTurns=turns*riseRatio, motion_pct=100*turns*s['T']/duration,
        contiguousRuns=len(bursts),longestRun_s=s['T']*max(bursts),
        slideTravelPerBank_m=turns*2*s['stroke']/1000, current=orig,
        hypothetical5to1=lift(r,5,20,.50,.010,.5),
        front=gate(r,'front',[.27,.27],duration,n),rear=gate(r,'hold',[.32,.29],duration,n))
def disk(name):
    row=read(name)
    c,r=row['c'],row['r']
    active=r['elapsed']-r['log'][0]['time']
    move=c['period']*.70
    speed=120*wheelRatio/(c['slots']*move)
    alpha=math.tau**2/(c['slots']*move**2)
    inertia=ringKg*ringM**2*alpha*1000
    net=r['runPeak']
    stress=r['maxTorqueBoundNmm']
    def mesh(v):
        return drive(v,wheelRatio,wheelRadius,wheelSpan,speed)
    budget=factor*T*eta*wheelRatio
    return dict(fill=c['count'], diameter_mm=c['d'], seed=c['seed'], hz=c['hz'],
        commands=c['demand'],catches=len(r['catches']), indexes=r['clock'],
        firstCatchDelay_s=r['log'][0]['latency'], afterWarmup_s=active,
        motion_pct=100*r['clock']*move/active, outputTurns=r['clock']/c['slots'],
        motorTurns=wheelRatio*r['clock']/c['slots'], peakTotalNormal_N=r['maxN'],
        rimPeak_mm_s=1000*ringM*speed*math.tau/(60*wheelRatio),
        exampleDelayTravel_mm=1000*ringM*speed*math.tau*exampleDelay/(60*wheelRatio),
        normalRMS_mNm=r['runRms'], normalOnly=mesh(net), absoluteContact=mesh(stress),
        assumedRingInertia_mNm=inertia, absolutePlusRing=mesh(stress+inertia),
        remainingAfterNormalAndRing_mNm=budget-net-inertia,
        minContactReductionWithRing_pct=max(0,100*(1-(budget-inertia)/stress)))
def rounded(x):
    if isinstance(x,dict):
        return {k:rounded(v) for k,v in x.items()}
    if isinstance(x,list):
        return [rounded(v) for v in x]
    return round(x,4) if isinstance(x,float) else x
with (DATA/'Wheel.csv').open() as f:
    rotating=sum(int(row['count']) for row in csv.DictReader(f) if row['module']=='wheel')
report=rounded(dict(
    status='Sizing only. No physical release. Hardware trip values remain unset.',
    measuredTestPoint=dict(reference='https://www.philohome.com/motors/motorcomp.htm',
        regulatedVolts=7.5,load_mNm=T,PUPMediumRPM=rpm,BoostExternalRPM=rackRPM),
    assumptions=dict(reserveFraction=reserve,overallGearEfficiency=eta,rackEfficiency=rackEta,
        liftStarts_s=ref['start'],bankMasses_kg=ref['masses'],wheelSensitivityMass_kg=ringKg,
        wheelSensitivityRadius_m=ringM,exampleDelay_s=exampleDelay),
    geometry=dict(riseRatio=riseRatio,riseDrivenPitchRadius_mm=riseRadius,risePinSpan_mm=riseSpan,
        wheelRatio=wheelRatio,wheelDrivenPitchRadius_mm=[firstRad,wheelRadius],wheelPinSpan_mm=wheelSpan,
        wheelModuleReferences=rotating),
    rise=[ramp(case) for case in ref['cases']],wheel=[disk('short.json'),disk('small.json')],
    physicalProtection=dict(torqueTrip_mNm=None,currentTrip_A=None,thermalLimit_C=None,
        maximumDuty_pct=None,stopOvershoot_mm=None,release=False),
    inputs=audit()))
(ROOT/'report.json').write_text(json.dumps(report,indent=2)+'\n')
