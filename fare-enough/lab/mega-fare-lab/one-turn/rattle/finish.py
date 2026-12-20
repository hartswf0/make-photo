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
