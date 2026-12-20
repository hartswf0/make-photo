"""Generate a seven-riser variation of the S1 LDraw model.

Run python funnel.py 1230120 E for E.mpd and E.csv. Digits give extra
vertical plates *before* successive slope courses from throat to reservoir.
One plate is 8 LDU or 3.2 mm, one stud is 20 LDU or 8 mm. No new DAT files.
"""
from collections import Counter
from pathlib import Path
import argparse
import csv
import json
import re

LDRAW = Path(__file__).resolve().parent.parent / "ldraw"
# The stock beams, colours and rotation conventions follow ldraw/make.py.
PLATES = {2:"3023b", 4:"3710", 6:"3666", 8:"3460", 10:"4477", 12:"60479"}
BRICKS = {2:"3004", 4:"3010", 6:"3009", 8:"3008", 10:"6111"}
AXES = ("1 0 0 0 1 0 0 0 1", "0 0 -1 0 1 0 1 0 0")


def stack(height):
    """Yield layer top relative to the starting course, and part family."""
    top = 0
    while top < height:
        thick = 3 if height - top >= 3 else 1
        top += thick
        yield top, BRICKS if thick == 3 else PLATES


def ring(radius, height, family, reverse):
    """Cover each boundary stud once, alternating corner bonds by layer."""
    occupied = set()
    for side in range(4):
        along_z = side % 2
        direction = 1 if side < 2 else -1
        start = -radius + int(reverse)
        left = 2 * radius
        while left:
            n = max(k for k in family if k <= left)
            points = []
            for u in range(start, start+n):
                x, z = (u, radius) if not along_z else (-radius, u)
                points.append((direction*x, direction*z))
            assert not occupied.intersection(points)
            occupied.update(points)
            x, z = (10*(a+b) for a,b in zip(points[0], points[-1]))
            yield f"1 14 {x} {-8*height} {z} {AXES[along_z]} {family[n]}.dat"
            start += n
            left -= n
    assert len(occupied) == 8*radius


def generate(code, dest):
    if not re.fullmatch(r"[0-6]{7}", code):
        raise ValueError("Expect seven digits from 0 through 6, e.g. 1230120")
    dest = Path(dest)
    if not re.fullmatch(r"[A-Za-z0-9_-]+", dest.name):
        raise ValueError("Use a filename stem, e.g. E")
    parts = json.loads((LDRAW/"partmap.json").read_text())["parts"]
    rises = list(map(int,code))
    total = sum(rises)
    seen = set()
    supports = set()
    records = []
    tally = Counter()

    def emit(row):
        records.append(row)
        if row.startswith("1 ") and row.endswith(".dat"):
            fields = row.split()
            if fields[-1] not in parts:
                raise ValueError(f"Missing part {fields[-1]}")
            tally[group,fields[-1],fields[1]] += 1

    for row in (LDRAW/"S1.mpd").read_text().splitlines():
        if row.startswith("0 FILE "):
            group = row.split()[-1][:-4]
        if group == "S1" and row.startswith("0 "):
            row = row.replace("S1", dest.name)
        if not row.startswith("1 ") or not row.endswith(".dat"):
            emit(row)
            continue
        f = row.split()
        x, y, z = map(int, f[2:5])
        lift = 0
        if group == "funnel":
            i, rem = divmod(-y - 21*8, 24)
            assert rem == 0 and 0 <= i < 7
            if i not in seen:
                seen.add(i)
                base = 18 + 3*i + sum(rises[:i])
                for layer,(dh, family) in enumerate(stack(rises[i])):
                    emitrows = ring(i+2, base+dh, family, layer % 2)
                    for wall in emitrows:
                        emit(wall)
            lift = sum(rises[:i+1])
        elif group in ("glass","rim","crown"):
            lift = total
        elif group == "frame":
            # Four two-stud columns terminate at h=40. The one-plate
            # perimeter tie (h=40) and two bridge rails (h=41) move up.
            if y == -320 and abs(x) == 210 and abs(z) == 180:
                assert f[-1] == "3004.dat"
                supports.add((x,z))
                emit(row)
                for dh,family in stack(total):
                    emit(f"1 1 {x} {-8*(40+dh)} {z} {AXES[0]} {family[2]}.dat")
                continue
            if y <= -320:
                lift = total
        if lift:
            f[3] = str(y - 8*lift)
            row = " ".join(f)
        emit(row)
    assert len(seen) == 7 and len(supports) == 4
    dest.with_suffix(".mpd").write_text("\n".join(records) + "\n")
    with dest.with_suffix(".csv").open("w", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(("module","part","colour","quantity","title"))
        for (group,file,color),count in sorted(tally.items()):
            writer.writerow((group,file,color,count,parts[file]["desc"]))
    print(f"{dest.name} {code} {sum(tally.values())} parts, +{3.2*total:.1f} mm")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("code")
    parser.add_argument("dest")
    args = parser.parse_args()
    generate(args.code,args.dest)
