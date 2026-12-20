"""Run the actual control loop against deterministic, timescheduled port doubles."""
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
import sys
import unittest

class Done(BaseException):
    pass

class Bench:
    script = "hub.py"
    def motor(self, port, *args, **kwargs):return self
    def __init__(self, windows=((1100,1170),), commands=((350, b'H'), (500, b'V1\n')), loss=10000, bad=''):
        self.windows = windows
        self.commands = dict(commands)
        self.loss = loss
        self.bad = bad
        self.t = 0
        self.turns = []
        self.log = []
        self.angle0 = 0
        self.buf = bytearray()
        self.braked = False
    def reflection(self):
        if self.t==1050 and self.bad=='eye': raise OSError()
        return 65 if any(a<=self.t<b for a,b in self.windows) else 7
    def wait(self,dt):
        self.t+=dt
        if self.t>8000 or (self.log and self.log[-1].startswith('FAULT')):
            raise Done()
        if self.t%200==0 and self.t<self.loss:self.buf.extend(b'.')
        self.buf.extend(self.commands.get(self.t,b''))
    def brake(self):self.braked=True
    def run_target(self,speed,target,**kwargs):
        self.braked=False
        self.turns.append((self.t,target))
    def done(self):return self.bad!='slow' and self.t-self.turns[-1][0]>2000
    def stalled(self):return self.bad=='stall'
    def angle(self):
        if self.bad=='drift' and self.t>420:return 11
        return (self.turns[-1][1] if self.turns else 0)+(8 if self.bad=='angle' and self.turns else 0)
    def read(self,n):
        c=self.buf[:n];del self.buf[:n]
        return bytes(c)
    def simulate(self):
        no_op=lambda *args:None
        self.control=SimpleNamespace(limits=no_op)
        self.reset_angle=no_op
        hub=SimpleNamespace(light=SimpleNamespace(on=no_op))
        keys=SimpleNamespace(register=no_op,poll=lambda _:bool(self.buf))
        names={
            'pybricks':{},'pybricks.hubs':dict(TechnicHub=lambda:hub),
            'pybricks.pupdevices':dict(Motor=self.motor,ColorSensor=lambda _:self),
            'pybricks.parameters':dict(Port=SimpleNamespace(A=1,B=2,C=3,D=4),Stop=SimpleNamespace(BRAKE=1,HOLD=2),Direction=SimpleNamespace(COUNTERCLOCKWISE=-1),Color=SimpleNamespace(RED=1,BLUE=2,YELLOW=3,GREEN=4)),
            'pybricks.tools':dict(StopWatch=lambda:SimpleNamespace(time=lambda:self.t),wait=self.wait),
            'usys':dict(stdin=SimpleNamespace(buffer=self)),'uselect':dict(poll=lambda:keys)
        }
        modules={name:ModuleType(name) for name in names}
        for name, module in modules.items():vars(module).update(names[name])
        with patch.dict(sys.modules,modules):
            try:
                exec(Path(__file__).with_name(self.script).read_text(),dict(print=lambda *args:self.log.append(' '.join(map(str,args)))))
            except Done:pass
        return self

class Vend(unittest.TestCase):
    def test_single(self):
        b=Bench().simulate()
        self.assertIn('OK 1',b.log)
        self.assertIn('READY 2',b.log)
        self.assertEqual([abs(v) for t,v in b.turns],[360])
        self.assertFalse(any('FAULT' in s for s in b.log))
    def test_consecutive(self):
        b=Bench(((1100,1180),(5000,5100)),commands=((350,b'H'),(500,b'V1\n'),(4000,b'V2\n'))).simulate()
        self.assertIn('OK 2',b.log)
        self.assertEqual([abs(v) for t,v in b.turns],[360,720])
    def test_latches(self):
        cases=[
            ('HOME',dict(windows=((0,800),))),
            ('LEAK',dict(windows=((425,470),))),
            ('LINK',dict(loss=800)),
            ('MISS',dict(windows=())),
            ('MISS',dict(windows=((1100,1110),))),
            ('BLOCK',dict(windows=((1100,1600),))),
            ('DOUBLE',dict(windows=((1100,1170),(3200,3270)))),
            ('STOP',dict(commands=((350,b'H'),(500,b'V1\n'),(800,b'X')))),
            ('INPUT',dict(commands=((350,b'H'),(500,b'V1\n'),(4000,b'V1\n')))),
            ('INPUT',dict(commands=((350,b'H'),(500,b'V1\nV1\n')))),
            ('STALL',dict(bad='stall')),('ANGLE',dict(bad='angle')),
            ('DRIFT',dict(bad='drift')),('DEVICE',dict(bad='eye')),('TIME',dict(bad='slow'))
        ]
        for fault,kwargs in cases:
            with self.subTest(fault=fault,kwargs=kwargs):
                b=Bench(**kwargs).simulate()
                self.assertEqual(b.log[-1],'FAULT '+fault)
                self.assertTrue(b.braked)
                self.assertLessEqual(len(b.turns),1)

if __name__=='__main__':unittest.main()
