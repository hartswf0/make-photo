"""Check the latest A snapshot. No writing until completion."""
from rack import HERE,read,TIMES,OPTIONS,analyze
import hashlib
import json
from math import isclose
def audit():
    ref=read('inputs/flatA.json')
    full=read('rack-FullA.json')
    initial=read('rack-A.json')
    seconds=full['seconds']
    assert full['fault'] is None
    assert full['receipts']==sum(x['t']<=seconds for x in ref['receipts'])
    assert full['exits']==sum(x['t']<=seconds for x in ref['events'])
    assert full['peakFingerNormalN']<=ref['peakFingerNormalN']+.0001
    rows=analyze(full)
    result=dict(seconds=seconds,receipts=full['receipts'],exits=full['exits'],complete=full.get('complete',False),gates={})
    for g in TIMES:
        z=full[g]['all']
        if seconds>=80:
            for field in ('bound','largest','abs','sum','loaded','samples'):
                previous=initial[g]['all'][field]
                current=z[field]
                assert (current[field]>=previous[field]) if isinstance(current,dict) else (current>=previous)
        m=z['largest']
        assert m['largest']<=m['sum']+1e-8 and m['n']>=1
        if m['phase']>=0:
            assert abs(m['t']-m['phase']-ref['starts'][m['request']-1])<.00006
        loads={}
        for case in OPTIONS:
            sector=[r for r in rows if r['case']==case and r['gate']==g]
            peak=max(sector,key=lambda r:r['requiredMNm'])
            loads[case]=dict(peakTorqueMNm=peak['requiredMNm'],direction=peak['phase'],marginMNm=peak['marginMNm'],
                             minSpeedMarginRPM=min(r['speedMarginRPM'] for r in sector),passes=all(r['passBoth'] for r in sector))
        result['gates'][g]=dict(maxPositiveContacts=z['n']['n'],largestManifold=m,maxAxial=z['abs'],
                                maxWithFriction=z['bound'],loads=loads)
    if result['complete']:
        assert full['matchesReference'] and full['receipts']==300 and full['exits']==300
        assert full['referenceSHA256']==hashlib.sha256((HERE/'inputs/flatA.json').read_bytes()).hexdigest()
        assert full['peakFingerNormalN']==ref['peakFingerNormalN'] and full['peak']==ref['loadCase']
        (HERE/'full-audit.json').write_text(json.dumps(result,indent=2)+'\n')
    return result
if __name__=='__main__':
    x=audit()
    print(x['seconds'],x['exits'],x['receipts'],x['complete'])
    for key,data in x['gates'].items():
        print(key)
        for metric in ('largestManifold','maxAxial','maxWithFriction'):
            m=data[metric]
            print(metric,m['t'],m['request'],m['direction'],m['largest'],m['normal'],m['low'],m['high'])
        print(data['loads'])
