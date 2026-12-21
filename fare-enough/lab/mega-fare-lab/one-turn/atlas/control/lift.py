# Pybricks 3.6.0 City Hub 88009 • A 21980, B 26912 • guarded bench only.
# Adjust to measurements with motor isolated. One white flag per output turn.
POWER5 = 32   # signed duty, one gear mesh
POWER9 = -32  # two gear meshes reverse output direction for equal input
# duty, leave deadline, earliest return, latest return (milliseconds)
DRIVES = {'C5': (POWER5,1700,650,9000), 'C9': (POWER9,2700,1200,12500)}
DARK, BRIGHT = 12, 35
LEASE = 700

class Lift:
    def __init__(self, motor, send):
        self.motor, self.send = motor, send
        self.motor.brake()
        self.mode = 'BOOT'
        self.beat = -10000
        self.step = 1
        self.stable = -1
        self.buf = ''
        self.pulse = 0
        send('BOOT L1')

    def fault(self, why):
        self.mode = 'FAULT'
        self.motor.brake()
        self.send('FAULT ' + why)

    def tick(self, t, light, ch=''):
        if self.mode == 'FAULT':
            return
        if ch == 'X':
            return self.fault('STOP')
        if not 0 <= light <= 100:
            return self.fault('EYE')
        if self.mode not in ('BOOT', 'LINK') and t - self.beat >= LEASE:
            return self.fault('LEASE')
        if self.buf and t - self.partial > 250:
            return self.fault('FRAME')
        lit = light >= BRIGHT
        if self.mode in ('BOOT', 'LINK'):
            if not lit:
                self.stable = -1
            elif self.stable < 0:
                self.stable = t
        elif self.mode in ('CAL', 'ARM', 'CHECK', 'PARK') and not lit:
            return self.fault('DRIFT')
        elif self.mode == 'LEAVE':
            if t - self.start > self.leave:
                return self.fault('BLOCK')
            if light > DARK:
                self.stable = -1
            elif self.stable < 0:
                self.stable = t
            elif t - self.stable >= 25:
                self.mode = 'SEEK'
                self.stable = -1
                self.send('DARK ' + str(self.step))
        elif self.mode == 'SEEK':
            if t - self.start > self.late:
                return self.fault('TIME')
            if lit:
                self.motor.brake()
                if t - self.start < self.early:
                    return self.fault('EARLY')
                self.mode = 'PARK'
                self.stable = t
                self.send('PARK ' + str(self.step) + ' ' + str(t - self.start))
        elif self.mode == 'PARK' and t - self.stable >= 400:
            self.mode = 'CHECK'
            self.send('CHECK ' + str(self.step))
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
        seq = str(self.step)
        if self.mode == 'BOOT' and line[:1] == 'H' and len(line) == 7 and line[1:].isdigit():
            self.mode = 'LINK'
            self.send('HELLO L ' + line[1:])
        elif self.mode != 'BOOT' and line == 'P' + str(self.pulse + 1):
            self.pulse += 1
            self.beat = t
            self.send(line + ' ' + str(light))
        elif t - self.beat >= 400:
            self.fault('LEASE')
        elif self.mode == 'LINK' and line in DRIVES:
            self.power,self.leave,self.early,self.late = DRIVES[line]
            if self.stable < 0 or t - self.stable < 500 or not 0 <= DARK < BRIGHT <= 100 or not 0 < abs(self.power) <= 50:
                return self.fault('ALIGN')
            self.mode = 'CAL'
            self.send('CAL L' + line[1])
        elif self.mode == 'CAL' and line == 'A':
            self.mode = 'ARM'
            self.send('ARM L')
        elif self.mode == 'ARM' and line == 'L' + seq:
            self.start = t
            self.stable = -1
            self.mode = 'LEAVE'
            self.send('RUN ' + seq)
            self.motor.dc(self.power)
        elif self.mode == 'CHECK' and line == 'R' + seq:
            self.step += 1
            self.mode = 'ARM'
            self.send('READY ' + seq)
        else:
            self.fault('INPUT')

def main():
    from pybricks.hubs import CityHub
    from pybricks.pupdevices import DCMotor, ColorDistanceSensor
    from pybricks.parameters import Port, Color
    from pybricks.tools import StopWatch, wait
    from usys import stdin
    from uselect import poll
    hub = CityHub()
    motor = DCMotor(Port.A)
    motor.brake()
    try:
        eye = ColorDistanceSensor(Port.B)
        clock, keys = StopWatch(), poll()
        keys.register(stdin)
        ctl = Lift(motor, print)
        while ctl.mode != 'FAULT':
            ch = stdin.buffer.read(1).decode() if keys.poll(0) else ''
            light = eye.reflection()
            ctl.tick(clock.time(), light, ch)
            wait(4)
        hub.light.on(Color.RED)
        while True:
            wait(100)
    except Exception:
        motor.brake()
        print('FAULT DEVICE')
    finally:
        motor.brake()

if __name__ == '__main__':
    main()
