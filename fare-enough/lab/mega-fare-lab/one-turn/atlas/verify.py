"""Reconcile selected replays, load times, LDraw selection and assembly lists."""
import csv, gzip, json, hashlib, struct, os
from pathlib import Path
from collections import Counter
os.chdir(Path(__file__).resolve().parent)
def read(f):return json.loads(Path(f).read_text())
def ungzip(p):return gzip.open(p,'rb').read()
def verify(k,v):
 n=v['file'];m=read(n+'.json');motion=read(v['drive']+'.json')
 assert abs(motion['moving']['pinion']['ratio'])==int(k[1])
 bill=read('production/audit'+('9' if k=='g9' else '')+'.json')
 for f,h in bill['inputs'].items():
  p=Path('production',f) if f=='palette.json' else Path(f)
  assert hashlib.sha256(p.read_bytes()).hexdigest()==h
 assert bill['totals']['references']==m['parts']==sum(int(c['count']) for c in csv.DictReader(open(n+'.csv')))
 check=read(n+'-check.json');assert check['hits']=={} and check['lensBlocks']==0
 assert set(check['outsideFoundation'])=={'Bank','Runway','Dock'}
 p=v['trace'];r=read(p+'.json');clips=json.loads(ungzip(v['path']+'.bin'));ramp=read(v['path']+'.json')
 assert ramp['angle']==40 and not ramp['bad']
 forces=json.loads(ungzip(v['loads']))
 assert len(forces)+12==len(r['poses'])==len(ungzip(p+'.bin'))//1800
 assert r['loads']==[1]*300 and r['park']['turns']>0 and not r['fault'] and r['maxDepth']<=1
 assert len(r['starts'])==len(r['receipts'])==len(clips)==300
 assert sorted(x['i'] for x in clips)==list(range(300))
 assert [x['i'] for x in clips]==[x['id'] for x in r['events']]
 timings=[]
 for x,s in zip(clips,r['starts']):
  t=x['t']-.6-s
  assert t>=0 and x['ok']>0
  assert abs(x['ok']-(len(x['clip'])//3-1)/60)<1/60+.00001
  timings.append(t+x['ok'])
 assert all(a['t']+a['ok']+.65<b['t'] for a,b in zip(clips,clips[1:]))
 fit=read('transmission/'+v['path']+'-fit.json')['linearSegments']
 assert fit['clips']==300 and max(x['mm'] for x in fit['groups'].values())<1
 return dict(model=n,source=p,parts=m['parts'],timesteps=len(r['poses']),receipts=len(clips),first=round(clips[0]['t']+clips[0]['ok'],3),last=round(clips[-1]['t']+clips[-1]['ok'],3),maxRequestToTray=round(max(timings),4),turns=r['park']['turns'],sweptQueries=fit['queries'],worstOverlap=max(x['mm'] for x in fit['groups'].values()),contactMax=r['maxDepth'])
if __name__=='__main__':
 summary={k:verify(k,v) for k,v in read('variants.json').items()}
 print(summary);Path('verified.json').write_text(json.dumps(summary,indent=2)+'\n')
