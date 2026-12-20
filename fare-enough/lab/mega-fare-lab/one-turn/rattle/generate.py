"""Reproducible guard translator. Only accepts the tiny subset in src/lib.rt."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent
text = (ROOT / 'src/lib.rt').read_text()
uncommented = re.sub('//[^\\n]*', '', text).strip()
fn = re.compile(r'#\[total\]\s+pub fn (\w+)\(([^)]*)\) -> u8\s+(?:ensures \w+ \{[^{}]+\}\s+)+\{\s*([\s\S]*?)\s*\n\}')
guard = re.compile(r'if (\w+) (==|!=|>=|<=|>|<) (\w+) \{ return 0; \}')
js = """// Generated from src/lib.rt by generate.py. The AnTT obligations are separate.
(function () {
'use strict';
function short(x) { return Number.isInteger(x) && x >= 0 && x <= 65535; }
function uint(x) { return Number.isInteger(x) && x >= 0 && x <= 4294967295; }
"""
py = '# Generated from rattle/src/lib.rt by generate.py\n'
names = []
while uncommented:
    m = fn.match(uncommented)
    if not m:
        raise ValueError('Outside guard subset: ' + uncommented[:80])
    name, pars, body = m.groups()
    uncommented = uncommented[m.end():].strip()
    names.append(name)
    args = []
    for p in pars.split(', '):
        args.append(re.fullmatch(r'([a-z][a-z0-9_]*): u(?:16|32)',p)[1])
    bits = 16 if name == 'finish' else 32
    if pars.count(f': u{bits}') != len(args):
        raise ValueError("Wrong widths")
    signature = f"{name}({', '.join(args)})"
    js += "function " + signature + " {\n  if (![" + ','.join(args) + "].every(" + ("short" if bits==16 else "uint") + ")) return 0;\n"
    if name == 'finish':
        py += 'def ' + signature + ':\n'
        py += '    for n in (' + ', '.join(args) + '):\n        if type(n) is not int or n < 0 or n > 65535:\n            return 0\n'
    lines = body.splitlines()
    if lines.pop().strip() != '1':
        raise ValueError('Invalid guard result')
    for line in lines:
        a, op, b = guard.fullmatch(line.strip()).groups()
        if a not in args or (b not in args and not b.isdecimal()):
            raise ValueError('Unknown argument')
        jsop = {'==':'===','!=':'!=='}.get(op,op)
        js += f"  if ({a} {jsop} {b}) return 0;\n"
        if name == 'finish':
            py += f"    if {a} {op} {b}:\n        return 0\n"
    js += "  return 1;\n}\n"
    if name == 'finish':
        py += "    return 1\n"
if names != ['finish', 'pocket']:
    raise ValueError('Unexpected functions')
js += """// Dimensions in 0.1 mm. The two apertures are each length l along travel.
function fits(d,w,l,h,stroke) {
  if (![d,w,l,h,stroke].every(uint)) return 0;
  return pocket(d, Math.min(w,l,h), (w-d)**2 + (l-d)**2 + (h-d)**2, d*d, stroke, 2*l);
}
const api = Object.freeze({finish,pocket,fits});
if (typeof module !== 'undefined' && module.exports) module.exports = api;
globalThis.VendContract = api;
})();
"""
for f, data in [('check.js',js), ('finish.py',py)]:
    if '--check' in sys.argv:
        if (ROOT / f).read_text() != data:
            sys.exit('Stale generated file: ' + f)
    else:
        (ROOT / f).write_text(data)
if '--hub' in sys.argv:
    hub = (ROOT.parent/'motor'/'hub.py').read_text()
    if py.strip() not in hub or hub.count('finish(') < 2:
        sys.exit('Expected generated guard and invocation in motor/hub.py')
