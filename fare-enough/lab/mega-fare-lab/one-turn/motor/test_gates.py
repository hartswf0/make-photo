"""Timing and fault doubles for gates.py. No physical device is driven."""
import unittest
from test_hub import Bench
from types import SimpleNamespace

class Drive:
    def __init__(self, bench, port):
        self.bench, self.port = bench, port
        self.control = SimpleNamespace(limits=lambda *args:None, target_tolerances=lambda *args:None)
        self.start = None
        self.braked = False
    def reset_angle(self,n): assert n==0
    def brake(self):self.braked=True
    def run_target(self,speed,target,**kwargs):
        self.braked=False
        self.start=self.bench.t
        self.target=target
        self.bench.turns.append((self.start,self.port,target))
    def done(self):return self.start is not None and self.bench.t-self.start>=235
    def stalled(self):return self.bench.bad=='stall' and self.port==3 and self.start is not None
    def angle(self):
        if self.start is None:return 0
        d=(self.bench.t-self.start)/1000
        m=min(d,0.2345)
        n=4000*m*m if m<0.0625 else 500*(m-0.03125) if m<=0.172 else 86-4000*(0.2345-m)**2
        fail=self.bench.bad
        if fail=='ahead' and self.port==1 and d>=.09:return 51
        if fail=='late' and self.port==3:return 0
        if fail=='over' and d>.17:return 90
        if fail=='short' and self.port==3 and self.done():return 83
        if fail=='retract' and self.port==1 and self.target==0:return 10
        return round(n if self.target else 86-n)

class GateBench(Bench):
    script='gates.py'
    def __init__(self,windows=((1440,1500),),commands=((360,b'H'),(510,b'V1\n')),**kwargs):
        super().__init__(windows,commands,**kwargs)
        self.drives={}
    def motor(self,port,direction,profile):
        assert direction==-1 and profile==2
        self.drives[port]=Drive(self,port)
        return self.drives[port]
    def wait(self,dt):
        # Let the simulator inject an excessive scheduling delay.
        if self.bad=='jitter' and self.t==1230:dt=25
        super().wait(dt)
        if self.t%201==0 and self.t<self.loss:self.buf.extend(b'.')

class TestGates(unittest.TestCase):
    def test_success(self):
        b=GateBench().simulate()
        self.assertIn('OK 1',b.log)
        self.assertEqual(b.turns,[(1140,1,86),(1236,3,86),(1956,1,0),(2364,3,0)])
        self.assertEqual(b.log.count('OK 1'),1)
        self.assertTrue(all(d.braked for d in b.drives.values()))
    def test_faults(self):
        for reason,options in [
            ('PHASE',dict(bad='ahead')),('PHASE',dict(bad='late')),('PHASE',dict(bad='jitter')),
            ('ANGLE',dict(bad='short')),('ANGLE',dict(bad='retract')),('LIMIT',dict(bad='over')),
            ('STALL',dict(bad='stall')),('MISS',dict(windows=())),('LINK',dict(loss=800)),
            ('STOP',dict(commands=((360,b'H'),(510,b'V1\n'),(1215,b'X')))),
            ('DOUBLE',dict(windows=((1440,1500),(1660,1730)))),
            ('BLOCK',dict(windows=((1440,1800),))),
            ('DRIFT',dict(windows=((900,970),)))
        ]:
            with self.subTest(reason=reason,options=options):
                b=GateBench(**options).simulate()
                self.assertEqual(b.log[-1],'FAULT '+reason)
                self.assertNotIn('OK 1',b.log)
                self.assertTrue(all(d.braked for d in b.drives.values()))
                self.assertNotIn((2364,3,0),b.turns)

if __name__=='__main__':unittest.main()
