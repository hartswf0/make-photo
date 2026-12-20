"""Generate 24, 56 and 72 mm open-outlet LDraw flow rigs from S1.
Run python outlet.py inside flow. The meter and motor are absent by design.
"""
from collections import Counter
from pathlib import Path
import csv
import json
import sys

sys.dont_write_bytecode = True
from funnel import LDRAW, ring, BRICKS, AXES

GROUPS = ("plinth", "frame", "neck", "funnel", "rim", "glass", "crown")


def generate(name, skip):
    radius = 2 + skip
    bore = (2*radius-1)*8
    shoulder = 18 + 3*skip
    parts = json.loads((LDRAW/"partmap.json").read_text())["parts"]
    groups = {k: [] for k in GROUPS}
    for row in (LDRAW/"S1.mpd").read_text().splitlines():
        if row.startswith("0 FILE "):
            key = row.split()[-1][:-4]
        if key not in groups or key == "neck" or not row.endswith(".dat"):
            continue
        if key == "funnel" and -int(row.split()[3]) < (shoulder+3)*8:
            continue
        groups[key].append(row)
    # The inner faces are radius minus half a stud from centre. Brick
    # top h=12 puts its bottom at h=9. The last course meets a slope toe.
    for layer, top in enumerate(range(12, shoulder+1, 3)):
        groups["neck"].extend(ring(radius, top, BRICKS, layer % 2))
    assert min(-int(row.split()[3]) for row in groups["funnel"]) == (shoulder+3)*8
    assert min(-int(row.split()[3]) for row in groups["neck"]) == 12*8
    assert max(-int(row.split()[3]) for row in groups["neck"]) == shoulder*8
    tally = Counter()
    out = []
    def header(filename, title):
        out.extend([f"0 FILE {filename}.ldr", f"0 {title}",
                    f"0 Name: {filename}.ldr", "0 Author: One Turn"])
    header(name, f"One Turn / {bore} mm square free discharge")
    for group in GROUPS:
        out.extend([f"1 16 0 0 0 {AXES[0]} {group}.ldr", "0 STEP"])
    for group,rows in groups.items():
        header(group, group.title())
        for row in rows:
            fields = row.split()
            assert fields[0] == "1" and fields[-1] in parts
            tally[group, fields[-1], fields[1]] += 1
            out.append(row)
    Path(name+".mpd").write_text("\n".join(out+["0 NOFILE", ""]))
    with open(name+".csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(("module","part","colour","quantity","title"))
        for (group,file,color),n in sorted(tally.items()):
            w.writerow((group,file,color,n,parts[file]["desc"]))
    print(f"{name}: {bore} mm, neck 28.8 to {3.2*shoulder:.1f} mm, {sum(tally.values())} parts")


if __name__ == "__main__":
    generate("U", 0)
    generate("V", 2)
    generate("W", 3)
