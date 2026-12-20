# Pybricks 3.6.0. Install as a single script on a Technic Hub 88012.
from pybricks.hubs import TechnicHub
from pybricks.pupdevices import Motor, ColorSensor
from pybricks.parameters import Port, Stop, Color
from pybricks.tools import StopWatch, wait
from usys import stdin
from uselect import poll

TURN = -360  # 1:1. CW seen from motor rear. Use +360 if mirrored.
SPEED = 180  # motor degrees/s
DARK = 15    # maximum reflection with vane at rest (%)
LIGHT = 40   # minimum reflection with white flag present (%)
TOL = 5      # encoder degrees
LEASE = 900  # ms since last heartbeat

hub = TechnicHub()
motor = Motor(Port.A)
motor.brake()
motor.control.limits(SPEED, 720, 50)  # deg/s, deg/s^2, feedback mNm
eye = ColorSensor(Port.B)
keys = poll()
keys.register(stdin)
clock = StopWatch()

# Generated from rattle/src/lib.rt by generate.py
def finish(pulses, error, blocked, fault, age, settled):
    for n in (pulses, error, blocked, fault, age, settled):
        if type(n) is not int or n < 0 or n > 65535:
            return 0
    if pulses != 1:
        return 0
    if error > 5:
        return 0
    if blocked != 0:
        return 0
    if fault != 0:
        return 0
    if age >= 900:
        return 0
    if settled < 1000:
        return 0
    return 1

def fail(reason):
    motor.brake()
    hub.light.on(Color.RED)
    print("FAULT", reason)
    # Only a physical stop/restart returns to HOME.
    while True:
        wait(100)

def run():
    state = "HOME"
    pulse = -LEASE
    report = -500
    ticket = 1
    target = 0
    cleared = -1
    buf = ""
    hub.light.on(Color.YELLOW)
    print("HOME")
    while True:
        level = eye.reflection()
        now = clock.time()
        if state != "HOME" and now - pulse >= LEASE:
            fail("LINK")
        if state == "HOME":
            if level > DARK:
                cleared = -1
            elif cleared < 0:
                cleared = now
            if now - report >= 250:
                print("EYE", level)
                report = now
        elif state == "READY":
            if level > DARK:
                fail("LEAK")
            if abs(motor.angle() - target) > TOL:
                fail("DRIFT")
        else:
            # Require a sustained bright then dark pair. Bound the dwell time.
            if up:
                if now - rise > 300:
                    fail("BLOCK")
                if level <= DARK:
                    if low < 0:
                        low = now
                    elif now - low >= 15:
                        up = False
                        high = -1
                        count += 1
                else:
                    low = -1
            elif level >= LIGHT:
                if high < 0:
                    high = now
                elif now - high >= 15:
                    if count:
                        fail("DOUBLE")
                    up = True
                    rise = high
                    low = -1
            else:
                high = -1
            if state == "RUN":
                if motor.stalled():
                    fail("STALL")
                if now - started >= 4000:
                    fail("TIME")
                if motor.done():
                    motor.brake()
                    state = "VERIFY"
                    parked = now
                    print("VERIFY")
            if state == "VERIFY":
                if abs(motor.angle() - target) > TOL:
                    fail("ANGLE")
                if now - parked >= 1000:
                    if up or level > DARK:
                        fail("BLOCK")
                    if count != 1:
                        fail("MISS")
                    if not finish(count, abs(motor.angle() - target),
                                  int(up or level > DARK), 0, now - pulse, now - parked):
                        fail("VERIFY")
                    state = "READY"
                    hub.light.on(Color.GREEN)
                    print("OK", ticket)
                    ticket += 1
                    print("READY", ticket)
        # Consume at most one byte per pass, even under sustained traffic.
        if keys.poll(0):
            c = stdin.buffer.read(1)
            if c == b"X":
                fail("STOP")
            elif c == b".":
                pulse = now
                if state == "READY":
                    print("IDLE", ticket)
            elif c == b"H" and state == "HOME":
                if cleared < 0 or now - cleared < 300 or now - pulse >= LEASE:
                    fail("HOME")
                motor.reset_angle(0)
                state = "READY"
                hub.light.on(Color.GREEN)
                print("READY", ticket)
            elif state == "READY" and c == b"V" and not buf:
                buf = "V"
            elif state == "READY" and buf and b"0" <= c <= b"9" and len(buf) < 9:
                buf += chr(c[0])
            elif state == "READY" and c == b"\n" and buf == "V" + str(ticket):
                if now - pulse > 500:
                    fail("LINK")
                buf = ""
                state = "RUN"
                high = -1
                up = False
                count = 0
                started = now
                target += TURN
                hub.light.on(Color.BLUE)
                print("RUN", ticket)
                motor.run_target(SPEED, target, then=Stop.BRAKE, wait=False)
            else:
                fail("INPUT")
        wait(5)

try:
    run()
except Exception:
    fail("DEVICE")
finally:
    motor.brake()
