# Orbit 05. City Hub with BOOST Interactive Motor on A. Prototype.
# Align the empty wheel before starting. Terminal GO requests ONE half-turn.
STEP, SPEED, ACCEL, TORQUE = 1620, 440, 1600, 24
MIN_MV, TOL = 7000, 2

def index_once(motor, hub, clock, wait, read):
    motor.brake()
    try:
        motor.control.limits(SPEED, ACCEL, TORQUE)
        motor.control.target_tolerances(12, TOL)
        motor.control.stall_tolerances(20, 140)
        initial = motor.angle()
        start = clock.time()
        print("Aligned, guarded and clear? Type GO then Enter within 30 s.")
        line = ""
        while True:
            if clock.time() - start > 30000:
                return "NO COMMAND"
            if abs(motor.angle() - initial) > TOL:
                return "MOVED"
            if hub.battery.voltage() < MIN_MV:
                return "LOW BATTERY"
            c = read()
            if c in ("\n", "\r"):
                if line != "GO" or clock.time() - start < 500:
                    return "CANCELLED"
                break
            line += c
            if not "GO".startswith(line):
                return "CANCELLED"
            wait(10)
        motor.reset_angle(0)
        start = last = clock.time()
        best = 0
        motor.run_target(SPEED, STEP, wait=False)
        while True:
            now, a = clock.time(), motor.angle()
            if read() not in ("", "\n", "\r"):
                return "STOP"
            if hub.battery.voltage() < MIN_MV:
                return "LOW BATTERY"
            if a < -TOL or a > STEP + TOL or a < best - 4:
                return "TRAVEL"
            if a > best + 4:
                last, best = now, a
            if motor.stalled() or (a < STEP - 6 and now - last > 220):
                return "STALL"
            if now - start > 5000:
                return "TIMEOUT"
            if motor.done():
                if now - start < 3500 or abs(a - STEP) > TOL:
                    return "POSITION"
                motor.brake()
                wait(450)
                if abs(motor.angle() - STEP) > TOL:
                    return "DRIFT"
                return "INDEX COMPLETE. Check wheel and clear catch."
            wait(5)
    finally:
        motor.brake()

def main():
    from pybricks.hubs import CityHub
    from pybricks.parameters import Port, Direction
    from pybricks.pupdevices import Motor
    from pybricks.tools import StopWatch, wait
    from usys import stdin
    from uselect import poll
    hub = CityHub()
    motor = Motor(Port.A, positive_direction=Direction.COUNTERCLOCKWISE)
    keys = poll()
    keys.register(stdin)
    def read():
        return stdin.buffer.read(1).decode() if keys.poll(0) else ""
    print(index_once(motor, hub, StopWatch(), wait, read))

if __name__ == "__main__":
    main()
