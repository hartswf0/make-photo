"""Replace each nominal transparent 1 × 10 brick with a 1 × 6 and a 1 × 4.

The parent assembly owns the submodel transform. Walk the original brick's
local length axis to preserve its envelope even in rotated deck sections.
This repairs a color mismatch only. Check seam support and wall stiffness.
"""
def split(parts):
    for module, rows in parts.items():
        changes = []
        for line in rows:
            w = line.split()
            if len(w) != 15 or w[:2] != ['1','47'] or w[-1].lower() != '6111.dat':
                changes.append(line)
                continue
            pos = [float(x) for x in w[2:5]]
            axis = [float(w[i]) for i in (5,8,11)]
            lengths = (6,4) if round(pos[1]/24) % 2 == 0 else (4,6)
            cursor = -100
            for n in lengths:
                center = cursor + 10*n
                xyz = [format(p+center*u,'.12g') for p,u in zip(pos,axis)]
                filename = '3009.dat' if n == 6 else '3010.dat'
                changes.append(' '.join(w[:2]+xyz+w[5:14]+[filename]))
                cursor += 20*n
        rows[:] = changes
    return parts
