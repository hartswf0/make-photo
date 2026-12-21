# Pybricks 3.6.x, City Hub. Bench firmware. Align a tip with the sensor first.
# Set from the bench. Verify the direction and the contrast with the tray empty.
POWER = 32
DARK, BRIGHT = 12, 32
LEAVE_MS, TURN_MS = 1600, 4500
LEASE_MS = 700

class Index:
    def __init__(self, motor, notify):
        self.motor = motor
        self.emit = notify
        self.mode = 'HOME'
        self.ticket = 1
        self.buf = ''
        self.heartbeat = -10000
        self.stable = -1
        self.sent = -200
        self.motor.brake()
        self.emit('HOME INDEX')

    def stop(self, reason):
        self.motor.brake()
        self.mode = 'FAULT'
        self.emit('FAULT ' + reason)

    def signal(self, t, condition, duration):
        if not condition:
            self.stable = -1
        elif self.stable < 0:
            self.stable = t
        return self.stable >= 0 and t - self.stable >= duration

    def tick(self, t, light, c=b''):
        if self.mode == 'FAULT':
            return
        if c == b'X':
            return self.stop('STOP')
        if self.mode != 'HOME' and t-self.heartbeat > LEASE_MS:
            return self.stop('LINK')
        if not 0 <= light <= 100:
            return self.stop('DEVICE')
        bright = light >= BRIGHT
        if self.mode == 'HOME':
            self.signal(t, bright, 500)
            if t-self.sent >= 150:
                self.emit('EYE '+str(light))
                self.sent=t
        elif self.mode == 'READY':
            if self.signal(t, not bright, 50):
                return self.stop('DRIFT')
        elif self.mode == 'LEAVE':
            if t-self.start > LEAVE_MS:
                return self.stop('BLOCK')
            if self.signal(t, light <= DARK, 25):
                self.stable=-1
                self.mode='SEEK'
        elif self.mode == 'SEEK':
            if t-self.start > TURN_MS:
                return self.stop('TIME')
            if self.signal(t, bright, 15):
                self.motor.brake()
                if t-self.start < 450:
                    return self.stop('EARLY')
                self.mode='CHECK'
                self.parked=t
                self.emit('VERIFY')
        elif self.mode == 'CHECK':
            if not bright:
                return self.stop('DRIFT')
            if t-self.parked >= 650:
                self.emit('OK '+str(self.ticket))
                self.ticket += 1
                self.mode='READY'
                self.stable=-1
                self.emit('READY '+str(self.ticket))
        if not c:
            return
        if c==b'.':
            self.heartbeat=t
            if self.mode=='READY':
                self.emit('IDLE '+str(self.ticket))
        elif c==b'H' and self.mode=='HOME':
            if t-self.heartbeat>350 or self.stable<0 or t-self.stable<500:
                return self.stop('HOME')
            self.mode='READY'
            self.stable=-1
            self.emit('READY 1')
        elif self.mode=='READY' and c==b'V' and not self.buf:
            self.buf='V'
        elif self.mode=='READY' and self.buf and b'0'<=c<=b'9' and len(self.buf)<8:
            self.buf+=chr(c[0])
        elif self.mode=='READY' and c==b'\n' and self.buf=='V'+str(self.ticket):
            if t-self.heartbeat>400 or not bright:
                return self.stop('HOME')
            self.buf=''
            self.mode='LEAVE'
            self.stable=-1
            self.start=t
            self.emit('RUN '+str(self.ticket))
            self.motor.dc(POWER)
        else:
            self.stop('INPUT')

def main():
    from pybricks.hubs import CityHub
    from pybricks.pupdevices import DCMotor, ColorDistanceSensor
    from pybricks.parameters import Port, Color
    from pybricks.tools import StopWatch, wait
    from usys import stdin
    from uselect import poll
    hub=CityHub()
    motor=DCMotor(Port.A)
    motor.brake()
    try:
        sensor=ColorDistanceSensor(Port.B)
        clock=StopWatch()
        reader=poll()
        reader.register(stdin)
        ctl=Index(motor,print)
        while ctl.mode!='FAULT':
            key=stdin.buffer.read(1) if reader.poll(0) else b''
            ctl.tick(clock.time(),sensor.reflection(),key)
            wait(5)
        hub.light.on(Color.RED)
        while True:
            wait(100)
    except Exception:
        motor.brake()
        print('FAULT DEVICE')
        hub.light.on(Color.RED)
    finally:
        motor.brake()

if __name__=='__main__':
    main()
