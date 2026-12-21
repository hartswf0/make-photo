# Pybricks 3.6.0 City Hub 88009 • A front and B rear, both 26913.
# Verify signs on an unloaded fixture. Zero with the front down, rear raised.
FRONT_SIGN, REAR_SIGN = 1, 1
FRONT, REAR = 145, 77  # 145.3125 and 76.875 degrees rounded for encoders
FRONT_SPEED = 420  # deg/s, trapezoidal 145° travel in about 420 ms
LEASE = 700
TOL = 1

class Gates:
    def __init__(self, front, rear, send):
        self.a, self.b, self.send = front, rear, send
        self.brake()
        self.mode = 'BOOT'
        self.beat = -10000
        self.step = 1
        self.buf = ''
        self.pulse = 0
        self.stable = -1
        self.seat = (front.angle(), rear.angle())
        send('BOOT G1')

    def brake(self):
        try:
            self.a.brake()
        finally:
            self.b.brake()

    def fault(self, why):
        self.mode = 'FAULT'
        self.brake()
        self.send('FAULT ' + why)

    def move(self, t, phase, motor, dest, sign, speed):
        self.mode = phase
        self.started = t
        self.settled = -1
        self.peak = 0
        self.active = motor
        self.target = dest * sign
        motor.run_target(speed, self.target, wait=False)

    def tick(self, t, ch=''):
        if self.mode == 'FAULT':
            return
        if ch == 'X':
            return self.fault('STOP')
        if self.mode not in ('BOOT', 'LINK') and t - self.beat >= LEASE:
            return self.fault('LEASE')
        if self.buf and t - self.partial > 250:
            return self.fault('FRAME')
        a, b = self.a.angle() * FRONT_SIGN, self.b.angle() * REAR_SIGN
        seq = str(self.step)
        state = self.mode
        if state in ('BOOT', 'LINK'):
            if (a,b) != self.seat or self.stable < 0:
                self.stable = t
                self.seat = (a,b)
        elif not (-TOL <= a <= FRONT+TOL and -TOL <= b <= REAR+TOL):
            return self.fault('LIMIT')
        elif state in ('CAL', 'ARM', 'CHECK'):
            if max(abs(a),abs(b)) > TOL:
                return self.fault('DRIFT')
        else:
            if self.settled < 0:
                self.peak = max(self.peak, abs(self.active.load()))
            if self.a.stalled() or self.b.stalled():
                return self.fault('STALL')
            if t - self.started > 800:
                return self.fault('TIME')
            if state in ('BLOCK', 'RETURN') and abs(a) > TOL:
                return self.fault('FRONT')
            if state in ('RAISE', 'LOWER') and abs(b - REAR) > TOL:
                return self.fault('FOLLOWER')
            if self.active.done() and abs(self.active.angle() - self.target) <= TOL:
                if self.settled < 0:
                    self.settled = t
                    if t - self.started < 230:
                        return self.fault('EARLY')
                    self.send({'BLOCK':'HELD','RAISE':'OPEN','LOWER':'SHUT','RETURN':'HOME'}[state] + ' ' + seq + ' ' + str(t - self.started) + ' ' + str(self.peak))
                elif t - self.settled >= (130 if state == 'RAISE' else 55):
                    if state == 'BLOCK':
                        self.move(t,'RAISE',self.a,FRONT,FRONT_SIGN,FRONT_SPEED)
                    elif state == 'RAISE':
                        self.move(t,'LOWER',self.a,0,FRONT_SIGN,FRONT_SPEED)
                    elif state == 'LOWER':
                        self.move(t,'RETURN',self.b,0,REAR_SIGN,260)
                    else:
                        self.brake()
                        self.mode = 'CHECK'
                        self.send('CHECK ' + seq)
            elif self.settled >= 0:
                return self.fault('DRIFT')
        if not ch:
            return
        if ch != '\n':
            if not self.buf:
                self.partial = t
            if len(self.buf) >= 12:
                return self.fault('FRAME')
            self.buf += ch
            return
        line, self.buf = self.buf, ''
        if state == 'BOOT' and line[:1] == 'H' and len(line) == 7 and line[1:].isdigit():
            self.mode = 'LINK'
            self.send('HELLO G ' + line[1:])
        elif state != 'BOOT' and line == 'P' + str(self.pulse + 1):
            self.pulse += 1
            self.beat = t
            self.send(line + ' ' + str(a) + ' ' + str(b))
        elif t - self.beat >= 400:
            self.fault('LEASE')
        elif state == 'LINK' and line == 'C':
            if t - self.stable < 500 or abs(FRONT_SIGN) != 1 or abs(REAR_SIGN) != 1:
                return self.fault('ALIGN')
            self.a.reset_angle(0)
            self.b.reset_angle(0)
            self.mode = 'CAL'
            self.send('CAL G')
        elif state == 'CAL' and line == 'A':
            self.mode = 'ARM'
            self.send('ARM G')
        elif state == 'ARM' and line == 'G' + seq:
            self.send('RUN ' + seq)
            self.move(t,'BLOCK',self.b,REAR,REAR_SIGN,260)
        elif state == 'CHECK' and line == 'R' + seq:
            self.step += 1
            self.mode = 'ARM'
            self.send('READY ' + seq)
        else:
            self.fault('INPUT')

def main():
    from pybricks.hubs import CityHub
    from pybricks.pupdevices import Motor
    from pybricks.parameters import Port, Color
    from pybricks.tools import StopWatch, wait
    from usys import stdin
    from uselect import poll
    hub = CityHub()
    a = Motor(Port.A)
    a.brake()
    b = Motor(Port.B)
    b.brake()
    try:
        a.control.limits(FRONT_SPEED,5600,40)
        b.control.limits(260,3200,40)
        for drive in (a,b):
            drive.control.target_tolerances(15,TOL)
            drive.control.stall_tolerances(20,140)
        clock, keys = StopWatch(), poll()
        keys.register(stdin)
        ctl = Gates(a,b,print)
        while ctl.mode != 'FAULT':
            ch = stdin.buffer.read(1).decode() if keys.poll(0) else ''
            ctl.tick(clock.time(),ch)
            wait(4)
        hub.light.on(Color.RED)
        while True:
            wait(100)
    except Exception:
        try:
            a.brake()
        finally:
            b.brake()
        print('FAULT DEVICE')
    finally:
        try:
            a.brake()
        finally:
            b.brake()

if __name__ == '__main__':
    main()
