"""Boundary cross-products for the Rattle-derived Python and JS adapters."""
from pathlib import Path
from itertools import product
import json
import subprocess
import sys

sys.dont_write_bytecode = True
from finish import finish
ROOT = Path(__file__).resolve().parent
subprocess.run([sys.executable, 'generate.py', '--check'] + sys.argv[1:], cwd=ROOT, check=True)
subprocess.run([sys.executable, "clauses.py"], cwd=ROOT, check=True)
cases = []
for args in product([0,1,2,65535], [0,4,5,6,65535], [0,1,65535], [0,1,65535],
                    [0,500,899,900,901,65535], [0,999,1000,1001,65535]):
    pulses, err, blocked, fault, age, settled = args
    ok = int(pulses == 1 and err <= 5 and blocked == fault == 0 and age < 900 and settled >= 1000)
    if finish(*args) != ok:
        raise AssertionError(args)
    cases.append([args,ok])
for i in range(6):
    for bad in [-1,65536,None,'1',1.5,True]:
        args = [1,5,0,0,899,1000]
        args[i] = bad
        if finish(*args):
            raise AssertionError(args)
        cases.append([args,0])
print(f'Python finish passed {len(cases)} cases',flush=True)

# Independent oracle uses the diameter of the possible centre box, including
# equality at tangency. All specified dimensions are tenths of a millimetre.
js = """
require('./check.js');
const {finish, fits} = globalThis.VendContract;
const rows=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
for (const [row,expected] of rows) {
  if (finish(...row)!==expected) throw Error(row.join(','));
}
console.log('JS finish passed',rows.length,'cases');
let rejects=0, accepts=0;
for (const d of [140,145,150,155,160,165,170,185,192,200])
for (const w of [160,180,200,220,240,280,320,360])
for (const l of [160,180,200,220,240,280,320,360])
for (const h of [160,176,192,240,320,360])
for (const s of [320,400,479,480,481,640,720]) {
  const expected = d < w && d < l && d < h && Math.hypot(w-d,l-d,h-d) < d - 1e-10 && s-l >= l;
  if (fits(d,w,l,h,s)!==Number(expected)) throw Error([d,w,l,h,s].join(','));
  if (expected) accepts++; else rejects++;
}
if (!fits(160,240,240,192,480) || fits(160,240,240,192,479) || fits(144,240,240,192,480)) throw Error('nominal or boundary error');
console.log('JS pocket passed',accepts+rejects,'cases,', accepts,'accepted,',rejects,'rejected');
"""
subprocess.run(['node','-e',js],input=json.dumps(cases),text=True,cwd=ROOT,check=True)
