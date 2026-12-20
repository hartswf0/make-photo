# Pybricks 3.6.0. Install as a single script on a Technic Hub 88012.
from pybricks.hubs import TechnicHub
from pybricks.pupdevices import Motor, ColorSensor
from pybricks.parameters import Port, Stop, Color, Direction
from pybricks.tools import StopWatch, wait
from usys import stdin
from uselect import poll

# Select the fitted cartridge here before installing the script.
MODEL = "L264"
if MODEL == "L264" or MODEL == "L192":
    SCALE = 1  # 4 mm paddle, 65 or 45 degree hopper
elif MODEL == "L216":
    SCALE = 2  # 8 mm paddle, 55 degree hopper
else:
    raise ValueError("Unknown cartridge")
SWEEP = 19 * SCALE
PADDLE_SPEED = 75 * SCALE
STROKE = 86
SPEED = 500
ACCEL = 8000
DARK = 15
LIGHT = 40
TOL = 2
LEASE = 900
hub = TechnicHub()
lower = Motor(Port.A, Direction.COUNTERCLOCKWISE, profile=2)
upper = Motor(Port.C, Direction.COUNTERCLOCKWISE, profile=2)

paddle = Motor(Port.D, Direction.COUNTERCLOCKWISE, profile=2)

def brake():
    try:
        lower.brake()
    finally:
        try:
            upper.brake()
        finally:
            paddle.brake()

brake()
for drive in (lower, upper):
    drive.control.limits(SPEED, ACCEL, 50)
    drive.control.target_tolerances(10, TOL)

paddle.control.limits(PADDLE_SPEED, 630*SCALE, 30)
paddle.control.target_tolerances(10, TOL)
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
    brake()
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
    cleared = -1
    buf = ""
    hub.light.on(Color.YELLOW)
    print("HOME", MODEL)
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
            if max(abs(lower.angle()), abs(upper.angle()), abs(paddle.angle())) > TOL:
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
                elapsed = now - started
                a, c = lower.angle(), upper.angle()
                if lower.stalled() or upper.stalled() or paddle.stalled():
                    fail("STALL")
                if min(a, c) < -TOL or max(a, c) > STROKE + TOL:
                    fail("LIMIT")
                if elapsed >= 3000:
                    fail("TIME")
                # Six alternating half strokes. No catch-up after missed deadlines.
                d = paddle.angle()
                if d < -TOL or d > SWEEP+TOL:
                    fail("LIMIT")
                if elapsed >= leg*400:
                    if elapsed-leg*400 > 20 or abs(d-goal) > TOL or not paddle.done():
                        fail("PADDLE")
                    if leg < 6:
                        goal = 0 if leg % 2 else SWEEP
                        paddle.run_target(PADDLE_SPEED, goal, then=Stop.HOLD, wait=False)
                        leg += 1
                if phase == 0:
                    if max(abs(a), abs(c)) > TOL or level > DARK:
                        fail("DRIFT")
                    if elapsed >= 624:
                        lower.run_target(SPEED, STROKE, then=Stop.HOLD, wait=False)
                        opening = clock.time()
                        phase = 1
                elif phase == 1:
                    age = now - opening
                    if age >= 96:
                        # Reject drift in the narrow crossover window.
                        if age > 105 or a < 28 or a > 39 or abs(c) > TOL:
                            fail("PHASE")
                        upper.run_target(SPEED, STROKE, then=Stop.HOLD, wait=False)
                        phase = 2
                elif phase == 2:
                    age = now - opening
                    if age >= 190 and c < 19:
                        fail("PHASE")
                    if age >= 400 and (not lower.done() or not upper.done()
                                       or max(abs(a-STROKE), abs(c-STROKE)) > TOL):
                        fail("ANGLE")
                    if elapsed >= 1440:
                        if count != 1 or up or level > DARK:
                            fail("MISS")
                        lower.run_target(SPEED, 0, then=Stop.HOLD, wait=False)
                        phase = 3
                elif phase == 3:
                    if abs(c-STROKE) > TOL:
                        fail("DRIFT")
                    if elapsed >= 1848:
                        if abs(a) > TOL or not lower.done():
                            fail("ANGLE")
                        upper.run_target(SPEED, 0, then=Stop.HOLD, wait=False)
                        phase = 4
                else:
                    if abs(a) > TOL:
                        fail("DRIFT")
                    if elapsed >= 2400:
                        if abs(c) > TOL or not upper.done():
                            fail("ANGLE")
                        brake()
                        state = "VERIFY"
                        parked = now
                        print("VERIFY")
            if state == "VERIFY":
                if max(abs(lower.angle()), abs(upper.angle()), abs(paddle.angle())) > TOL:
                    fail("ANGLE")
                if now - parked >= 1000:
                    if up or level > DARK:
                        fail("BLOCK")
                    if count != 1:
                        fail("MISS")
                    if not finish(count, max(abs(lower.angle()), abs(upper.angle()), abs(paddle.angle())),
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
                lower.reset_angle(0)
                upper.reset_angle(0)
                paddle.reset_angle(0)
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
                phase = 0
                hub.light.on(Color.BLUE)
                print("RUN", ticket)
                leg = 1
                goal = SWEEP
                started = clock.time()
                paddle.run_target(PADDLE_SPEED, goal, then=Stop.HOLD, wait=False)
            else:
                fail("INPUT")
        wait(3)

try:
    run()
except Exception:
    fail("DEVICE")
finally:
    brake()
