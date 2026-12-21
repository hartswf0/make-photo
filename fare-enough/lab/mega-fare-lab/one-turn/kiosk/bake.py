from geo import *
from pathlib import Path
import json
pack={}
def visit(f):
 k=f.replace('\\','/').lower()
 if k.startswith('s/'):k='parts/'+k
 elif k.startswith('48/'):k='p/'+k
 if k in pack:return
 pack[k]=read(path(f))
 for row in pack[k].splitlines():
  if row.startswith('1 '):visit(row.split()[-1])
for p in ['Rise.mpd','Orbit.mpd','limits/input/Rise-Bench.mpd','limits/input/Wheel.mpd']:
 for row in Path(p).read_text().splitlines():
  if row.startswith('1 ') and row.endswith('.dat'):visit(row.split()[-1])
Path('library.json').write_text(json.dumps(pack,separators=(',',':')))
