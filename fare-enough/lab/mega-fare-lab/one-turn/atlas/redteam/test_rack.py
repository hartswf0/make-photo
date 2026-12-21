from rack import *
import unittest
class Axial(unittest.TestCase):
    def test_radii(self):
        for g in TIMES:
            self.assertAlmostEqual(limits(g)[2],76.8/(2*math.pi))
    def test_load_direction(self):
        # An upward contact subtracts from gravity during dwell.
        for g in TIMES:
            weight=.025*9.81*math.cos(math.radians(12))**2
            self.assertAlmostEqual(evaluate(g,'dwell',weight,weight,'illustrative')['requiredMNm'],0)
            cold=evaluate(g,'up',0,0,'lowSupply')
            self.assertEqual(cold['passBoth'],g=='hold')
    def test_full(self):
        from audit_full import audit
        d=audit()
        self.assertTrue(d['complete'])
        self.assertEqual(d['receipts'],300)
        front=d['gates']['front']
        self.assertAlmostEqual(front['largestManifold']['largest'],3.2166014,6)
        self.assertEqual(front['largestManifold']['request'],117)
        self.assertEqual(front['largestManifold']['direction'],'dwell')
        self.assertLess(abs(front['largestManifold']['normal']),1e-6)
        self.assertAlmostEqual(front['maxWithFriction']['bound'],.7076523,6)
        self.assertAlmostEqual(d['gates']['hold']['maxWithFriction']['bound'],1.1411989,6)
        self.assertAlmostEqual(front['loads']['illustrative']['peakTorqueMNm'],12.80,2)
        self.assertAlmostEqual(d['gates']['hold']['loads']['illustrative']['peakTorqueMNm'],12.31,2)
    def test_trace(self):
        z=read('rack-S.json')
        self.assertEqual(z['params']['sub'],3)
        self.assertAlmostEqual(z['peakFingerNormalN'],1.5811,4)
        self.assertAlmostEqual(z['hold']['all']['bound']['bound'],.965135,5)
        self.assertEqual(read('rack-Z2.json')['fault'],'penetration')
        for f in ('rack-A.json','rack-B.json','rack-N.json','rack-S.json','startup-A.json'):
            r=read(f)
            self.assertIsNone(r['fault'])
            self.assertEqual(len(analyze(r)),18)
            if r['code'] in ('A','B'):
                ref=read('inputs/flat'+r['code']+'.json')
                self.assertEqual(r['receipts'],sum(e['t']<=r['seconds'] for e in ref['receipts']))
                self.assertLessEqual(r['peakFingerNormalN'],ref['peakFingerNormalN']+.0001)
            if r['code']=='N':
                self.assertEqual(r['peak'],read('nine.json')['loadCase'])
            for g in TIMES:
                for p in ('up','down','dwell','all'):
                    d=r[g][p]
                    self.assertAlmostEqual(d['low']['low'],d['low']['normal']*2-d['low']['high'])
                    self.assertLessEqual(d['bound']['bound'],d['sum']['sum']*math.sqrt(1+.22**2)+1e-6)
if __name__=='__main__':unittest.main()
