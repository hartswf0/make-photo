import zipfile,json,os
from pathlib import Path
lib=zipfile.ZipFile(os.getenv("LDRAW_ZIP","/tmp/bricks/complete.zip"))
paths={k.lower():k for k in lib.namelist()}
pack={}
def visit(name):
 name=name.lower().replace('\\','/')
 key='parts/'+name if name.startswith("s/") else 'p/'+name if name.startswith(('8/','48/')) else name
 if key in pack:return
 path=next(paths[t] for t in ('ldraw/parts/'+name,'ldraw/p/'+name,'ldraw/'+name) if t in paths)
 pack[key]=lib.read(path).decode('utf8','replace').replace('\r','')
 for l in pack[key].splitlines():
  if l.startswith('1 '):visit(l.split()[-1])
for name in ['3649.dat','3794b.dat','3020.dat','3032.dat','73090b.dat','3007.dat','3702.dat','44294.dat']:
 visit(name)
Path('3649.dat').write_text(pack['3649.dat'])
Path('extra.json').write_text(json.dumps(pack,separators=(',',':')))
