import numpy as np, gzip,json,csv
from collections import Counter
from audit import assembly,geo
from measure import world,read
from pathlib import Path
def extent(name):
 v=[]
 for k,p,t,m in assembly(name):v.append((geo(p)@m.T+t)@(world('Wheel' in name).T if 'limits' in name else np.eye(3)))
 for line in open(name+'.mpd'):
  if line.startswith('3 '):v.append(np.array(line.split()[2:],float).reshape(3,3)@world('Wheel' in name or name=='Orbit').T)
 a=np.vstack(v);e=(a.max(0)-a.min(0))*.4
 return np.array([e[0],e[2],e[1]])
def compare(name,old):
 stats=json.load(open(name+'-check.json'))
 assert stats['lensBlocks']==0 and not stats['outsideFoundation'] and not stats['hits']
 counts=Counter()
 for l in open(name+'.mpd'):
  if l.startswith('0 FILE '):module=l.split()[2].split('.')[0]
  if l.startswith('1 ') and l.endswith('.dat\n'):counts[module,l.split()[-1],l.split()[1]]+=1
 assert counts=={(i['assembly'],i['part'],i['color']):int(i['count']) for i in csv.DictReader(open(name+'.csv'))}
 a=extent('limits/input/'+old);b=extent(name)
 return dict(previous_mm=a.round(2).tolist(),current_mm=b.round(2).tolist(),volume_saved_pct=round(float(100-100*np.prod(b)/np.prod(a)),2),footprint_saved_pct=round(float(100-100*np.prod(b[:2])/np.prod(a[:2])),2),parts=sum(counts.values()))
def checkR(key):
 r=json.load(open('run/flat'+key+'.json'))
 assert not r['fault'] and r['maxDepth']<1
 assert r['loads']==[1]*300 and len(r['receipts'])==len(r['events'])==len(r['starts'])==300
 assert sorted(x['id'] for x in r['receipts'])==list(range(300))
 for i,(s,e,c) in enumerate(zip(r['starts'],r['events'],r['receipts'])):
  assert e['id']==c['id'] and s<=e['t']<=c['t']<s+2
 a=np.frombuffer(gzip.open('run/flat'+key+'.bin').read(),np.int16).reshape(-1,300,3).cumsum(0)
 assert len(a)==len(r['poses']) and not np.any(a[-1])
 return dict(count=300,period_ms=380,peak_N=r['peakN'],peak_rack_N=r['peakFingerNormalN'],overlap_mm=r['maxDepth'],turns=r['park']['turns'],oneBank_mNm=round(12.2993+5.1264+16*(1+r['peakN']),2),twoBanks_mNm=round(12.2993+5.1264+16*(1+2*r['peakN']),2))
def checkO():
 r=json.load(open('limits/input/short.json'))['r']
 assert not r['unsafe'] and len(r['catches'])==6 and len(set(c[0] for c in r['catches']))==6
 maxZ=max(max(row[5::4]) for row in json.load(gzip.open('run/orbit.bin')))/10
 margin=328*.4-maxZ-18.5/2
 assert margin>0
 return dict(count=6,loaded=300,steps=r['clock'],peakZ_mm=maxZ,headroom_mm=round(margin,2))
results=dict(rise=compare('Rise','Rise-Bench'),orbit=compare('Orbit','Wheel'),rise480=checkR('176'),rise360=checkR('d'),orbitLog=checkO())
s=json.dumps(results,indent=2);print(s);Path('checks.json').write_text(s)
