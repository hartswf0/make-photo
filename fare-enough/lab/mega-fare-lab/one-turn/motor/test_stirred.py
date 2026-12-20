"""Run each cartridge and inject D faults without connecting a hub."""
from pathlib import Path
from unittest.mock import patch
import unittest
from test_gates import GateBench, Drive

class Paddle(Drive):
    def run_target(self,speed,target,**kwargs):
        self.from_angle=self.angle()
        self.speed=speed
        super().run_target(speed,target,**kwargs)
    def angle(self):
        if self.start is None:return 0
        d=(self.bench.t-self.start)/1000
        if self.bench.bad=='overD' and d>.1:return 45
        if self.bench.bad=='jamD':return 0
        if self.bench.bad=='returnD' and not self.target:return 5
        if self.bench.bad=='driftD' and self.bench.t>3200:return 4
        if self.bench.bad=='unplugD' and d>.1:raise OSError()
        ramp=75/630
        end=19/75+ramp
        v=self.speed
        a=v/ramp
        x=a*d*d/2 if d<ramp else v*(d-ramp/2) if d<end-ramp else (v*19/75-a*(max(0,end-d)**2)/2)
        return round(self.from_angle + (x if self.target else -x))
    def done(self):
        return self.start is not None and self.bench.t-self.start>=373
    def stalled(self):
        return self.bench.bad=='stallD' and self.start is not None

class StirBench(GateBench):
    script='stirred.py'
    def motor(self,port,direction,profile):
        if port!=4:return super().motor(port,direction,profile)
        assert direction==-1 and profile==2
        self.drives[port]=Paddle(self,port)
        return self.drives[port]
    def wait(self,dt):
        if self.bad=='delayD' and self.t==909:dt=35
        super().wait(dt)
    def simulate(self,model='L264'):
        src=Path(__file__).with_name(self.script).read_text()
        with patch.object(Path,'read_text',return_value=src.replace('MODEL = "L264"',f'MODEL = "{model}"')):
            return super().simulate()

class StirTests(unittest.TestCase):
    def test_variants(self):
        for model,sweep in [('L264',19),('L192',19),('L216',38)]:
            with self.subTest(model=model):
                b=StirBench().simulate(model)
                self.assertIn('HOME '+model,b.log)
                self.assertIn('OK 1',b.log)
                paddle=[(t,n) for t,p,n in b.turns if p==4]
                self.assertEqual([n for t,n in paddle],[sweep,0]*3)
                self.assertEqual([t-516 for t,n in paddle],[0,402,801,1200,1602,2001])
                self.assertEqual([x for x in b.turns if x[1]!=4],[(1140,1,86),(1236,3,86),(1956,1,0),(2364,3,0)])
                self.assertTrue(all(d.braked for d in b.drives.values()))
    def test_faults(self):
        for fault,kwargs in [
            ('PADDLE',dict(bad='jamD')),('PADDLE',dict(bad='returnD')),
            ('PADDLE',dict(bad='delayD')),('LIMIT',dict(bad='overD')),
            ('STALL',dict(bad='stallD')),('DEVICE',dict(bad='unplugD')),
            ('ANGLE',dict(bad='driftD')),('LINK',dict(loss=800)),
            ('MISS',dict(windows=())),('PHASE',dict(bad='jitter')),
            ('STOP',dict(commands=((360,b'H'),(510,b'V1\n'),(1215,b'X')))),
        ]:
            with self.subTest(fault=fault,kwargs=kwargs):
                b=StirBench(**kwargs).simulate()
                self.assertEqual(b.log[-1],'FAULT '+fault)
                self.assertNotIn('OK 1',b.log)
                self.assertTrue(all(d.braked for d in b.drives.values()))

if __name__=='__main__':unittest.main()
