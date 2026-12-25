#!/usr/bin/env python3
"""Start a new edition from Base-Day.
   python3 new_edition.py up-back-moon "MOON-DAY"
Copies this folder's src beside it, names it, builds it. Then edit the new src/, never this one."""
import sys,os,shutil,json,subprocess,re
if len(sys.argv)!=3 or not re.fullmatch(r'up-back-[a-z0-9-]+',sys.argv[1]):sys.exit(__doc__)
id_,name=sys.argv[1:];S=os.path.dirname(os.path.abspath(__file__));N=os.path.abspath(S+'/../../'+id_)
if os.path.exists(N):sys.exit(N+' is already there')
shutil.copytree(S,N+'/src',ignore=shutil.ignore_patterns('out','node_modules','__pycache__','movie.js','new_edition.py'))
title='Up Back · '+'-'.join(w.capitalize() for w in name.split('-'))
json.dump({'id':id_,'name':name,'title':title,'season':False,'learn':True},open(N+'/src/edition.json','w'),ensure_ascii=False)
open(N+'/README.md','w').write(f'# UP BACK: {name}\n\nStarted from Base-Day. The process is in ../up-back-base-day/README.md\n')
subprocess.run([sys.executable,N+'/src/build.py'],check=True)
print('made',N+'/index.html')
