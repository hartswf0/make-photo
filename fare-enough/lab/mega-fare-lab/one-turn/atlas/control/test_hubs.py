"""Run on CPython. Exercise the same two state machines deployed to the hubs."""
from lift import Lift
from release import Gates

class Drive:
    def __init__(self):
        self.pos = self.t = 0
        self.history = []
        self.start = -999
        self.jammed = False
    def dc(self,power):
        self.history.append(('power',power))
    def brake(self):
        self.history.append(('brake',))
    def reset_angle(self,p):
        self.pos = p
    def run_target(self,speed,target,wait):
        assert wait is False
        self.history.append(('move',target))
        self.dest,self.start=target,self.t
    def done(self):
        return self.t-self.start >= 380
    def angle(self):
        if self.start >= 0 and self.done():
            self.pos=self.dest
        return self.pos
    def load(self):
        return -28 if self.t-self.start==170 else 10
    def stalled(self):
        return self.jammed

class Fixture:
    def __init__(self,k,ratio='5'):
        self.k=k
        self.a,self.b=Drive(),Drive()
        self.out=[]
        self.ctl=Lift(self.a,self.out.append) if k=='L' else Gates(self.a,self.b,self.out.append)
        self.t=0
        self.light=60
        self.tick()
        self.feed('H032185')
        assert self.out==['BOOT '+k+'1','HELLO '+k+' 032185']
        self.t=600
        self.ping()
        suffix=ratio if k=='L' else ''
        self.feed('C'+suffix)
        if k=='L' and ratio not in ('5','9'):
            self.fault('INPUT')
            return
        self.feed('A')
        assert self.out[-2:]==['CAL '+k+suffix,'ARM '+k]
        assert self.a.history==self.b.history==[('brake',)] or k=='L' and self.a.history==[('brake',)]
    def tick(self,c=''):
        self.a.t=self.b.t=self.t
        if self.k=='L':
            self.ctl.tick(self.t,self.light,c)
        else:
            self.ctl.tick(self.t,c)
    def feed(self,line):
        for c in line+'\n':
            self.tick(c)
    def ping(self):
        self.feed('P'+str(self.ctl.pulse+1))
    def advance(self,ms):
        for i in range(ms//5):
            self.t+=5
            if self.t%180==0:
                self.ping()
            self.tick()
    def fault(self,reason):
        assert self.ctl.mode=='FAULT' and self.out[-1]=='FAULT '+reason,(self.ctl.mode,self.out[-4:])
        assert self.a.history[-1]==('brake',)
        if self.k=='G':
            assert self.b.history[-1]==('brake',)
        old=len(self.a.history)+len(self.b.history)
        self.feed(self.k+'1')
        assert old==len(self.a.history)+len(self.b.history)

def exercise():
    for k in ('L','G'):
        r=Fixture(k)
        for turn in range(1,4):
            r.feed(k+str(turn))
            if k=='L':
                assert r.a.history[-1]==('power',32)
                r.advance(300)
                r.light=5
                r.advance(1400)
                r.light=60
                r.advance(500)
            else:
                r.advance(2000)
                for phase in ['HELD','OPEN','SHUT','HOME']:
                    assert phase+' '+str(turn)+' 380 28' in r.out
                assert [c[1] for c in r.a.history if c[0]=='move']==[145,0]*turn
                assert [c[1] for c in r.b.history if c[0]=='move']==[77,0]*turn
            assert r.out[-1]=='CHECK '+str(turn) or r.ctl.mode=='CHECK'
            r.feed('R'+str(turn))
            assert r.out[-1]=='READY '+str(turn)
        r.feed(k+'3')
        r.fault('INPUT')
        r=Fixture(k);r.feed(k+'1');r.feed(k+'1');r.fault('INPUT')
        r=Fixture(k);r.feed(k+'1');r.tick('X');r.fault('STOP')
        r=Fixture(k);r.feed(k+'1');r.t+=700;r.tick();r.fault('LEASE')
        r=Fixture(k);r.tick(k);r.t+=251;r.tick();r.fault('FRAME')
        r=Fixture(k);r.feed('P1');r.fault('INPUT')
    r=Fixture('L');r.feed('L1');r.advance(1800);r.fault('BLOCK')
    r=Fixture('L');r.feed('L1');r.light=5;r.advance(9050);r.fault('TIME')
    r=Fixture('L');r.feed('L1');r.light=5;r.advance(100);r.light=50;r.advance(20);r.fault('EARLY')
    r=Fixture('L');r.feed('L1');r.light=5;r.advance(800);r.light=50;r.advance(50);r.light=8;r.advance(50);r.fault('DRIFT')
    for bad in ('','0','8','55'):
        Fixture('L',bad)
    r=Fixture('L','9')
    for turn in range(1,4):
        r.feed('L'+str(turn))
        assert r.a.history[-1]==('power',-32)
        r.advance(2000)
        r.light=5;r.advance(2995)
        r.light=60;r.advance(500)
        assert 'PARK '+str(turn)+' 5000' in r.out and r.ctl.mode=='CHECK'
        r.feed('R'+str(turn))
        assert r.out[-1]=='READY '+str(turn)
    r=Fixture('L','9');r.feed('L1');r.advance(2750);r.fault('BLOCK')
    r=Fixture('L','9');r.feed('L1');r.light=5;r.advance(12550);r.fault('TIME')
    r=Fixture('L','9');r.feed('L1');r.light=5;r.advance(1000);r.light=60;r.advance(20);r.fault('EARLY')
    r=Fixture('G');r.feed('G1');r.b.jammed=True;r.advance(10);r.fault('STALL')
    r=Fixture('G');r.feed('G1');r.advance(500);r.b.start=-1;r.b.pos=69;r.advance(5);r.fault('FOLLOWER')
    r=Fixture('G');r.feed('G1');r.a.pos=4;r.advance(5);r.fault('FRONT')
    r=Fixture('G');r.feed('G1');r.b.pos=86;r.advance(5);r.fault('LIMIT')
    r=Fixture('G');r.feed('G1');r.b.start=99999;r.advance(810);r.fault('TIME')
    print('PASS · three commands per 5:1 lift, 9:1 reverse lift and gate unit, peak load, latched faults')

if __name__=='__main__':
    exercise()
