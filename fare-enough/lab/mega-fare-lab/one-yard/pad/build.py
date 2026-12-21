"""Apply narrow hooks to a private copy of the pinned Cross Country studio."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib, subprocess, sys, zipfile
here=Path(__file__).resolve().parent
src=Path(sys.argv[1]) if len(sys.argv)>1 else here.parents[1]/'up-back/Cross-Country-Studio.zip'
if hashlib.sha256(src.read_bytes()).hexdigest()!='91aaf231ecac462f23c92aa92f1dd5e40565d5467289571b91b23b0ac032a5df':
    raise ValueError("Studio changed. Check the hooks before rebuilding.")
def edit(name,old,new):
    path=temp/name
    s=path.read_text()
    if s.count(old)!=1: raise ValueError((name,old))
    path.write_text(s.replace(old,new))
with TemporaryDirectory() as directory:
    temp=Path(directory)
    with zipfile.ZipFile(src) as z: z.extractall(temp)
    edit('ui.html','UP BACK   /   Cross Country','One Yard · Up Back')
    edit('ui.html','</head><body>', '</head><body>\n'+(here/'deck.html').read_text())
    edit('input.js','function release(){','function release(){\n api.controls?.clear();')
    edit('input.js','const options=new', (here/'controls.js').read_text()+'\nconst options=new')
    edit('input.js','chosen<0?3:chosen',"chosen<0?(options.has('rig')?3:0):chosen")
    edit('input.js','if(!document.hidden', 'api.controls.poll();if(!document.hidden')
    edit('input.js','sync();requestAnimationFrame(loop);',"""if(options.get('rig')==='press'||options.has('forge'))api.controls.forge();
sync();requestAnimationFrame(loop);""")
    edit('play.js','function sync(){','function sync(){\n api.controls?.sync();')
    edit('play.js',"function panel(which='all'){","function panel(which='all'){\n if(api.controls)return api.controls.menu(which);")
    edit('ride.js','return [gas,steering,brake]', 'return api.controls.drive(gas,steering,brake)')
    edit('mechanics.js','function reset(){','function reset(){\n api.controls?.reset();')
    edit('mechanics.js','function simulate(dt){','function simulate(dt){\n api.controls.step(dt);')
    edit('mechanics.js','let old=crush;crush+=dt;',"""let old=crush;
 if(api.controls.stroke(dt))return;
 crush+=dt;""")
    edit('play.js','if(tour){\n  let list=', 'if(api.controls?.camera(dt))return;\n if(tour){\n  let list=')
    edit('play.js','radius=15.9;', 'radius=camera.aspect<1.2?17.8:15.9;')
    edit('input.js','function pause(){still=!still;release();sync()}', 'function pause(){still=!still;api.controls.pauseInput();sync()}')
    subprocess.run([sys.executable,'build.py'],cwd=temp,check=True)
    (here/'One-Yard.html').write_bytes((temp/'Up-Back-Cross-Country.html').read_bytes())
