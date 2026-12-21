"""Run from this folder. Use CHROME_BIN for a different Chromium."""
from pathlib import Path
import sys,os,json
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from yardharness import INIT
def start(p):
 return p.chromium.launch(executable_path=os.getenv('CHROME_BIN','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio','--enable-precise-memory-info'])
def open_game(b,file,query='?rig=tow',w=390,h=844,freeze=True):
 pg=b.new_page(viewport=dict(width=w,height=h),has_touch=True)
 pg.on('pageerror',lambda e:print('Error',e,flush=True))
 pg.add_init_script(INIT%7+(';window.__freeze=true;' if freeze else ''))
 pg.goto(Path(file).resolve().as_uri()+query,timeout=120000)
 pg.wait_for_function('!!window.yard',polling=100,timeout=60000)
 return pg
if __name__=='__main__':
 with sync_playwright() as p:
  b=start(p)
  pg=open_game(b,sys.argv[1],w=1280,h=720)
  pg.set_default_timeout(180000)
  print(pg.evaluate("yard.run('[driver.name,driver.z,touch().toArray(),wreck.position.toArray()]')"),flush=True)
  print(pg.evaluate("""async ()=>{
    const frame=()=>new Promise(r=>requestAnimationFrame(r))
    window.__freeze=false
    for(let i=0;i<10;i++)yard.reset()
    for(let i=0;i<6;i++){yard.simulate(1/60);yard.draw(1/60);await frame()}
    let times=[],last=performance.now()
    for(let i=0;i<40;i++){
      yard.simulate(1/60);yard.run("sync()");yard.draw(1/60);await frame()
      let t=performance.now();times.push(+(t-last).toFixed(2));last=t
    }
    let sorted=times.slice().sort((a,b)=>a-b)
    return JSON.stringify({viewport:[innerWidth,innerHeight],canvas:[view.width,view.height],p50:sorted[19],p95:sorted[37],bytes:performance.memory.usedJSHeapSize,times})
  }"""),flush=True)
  pg.screenshot(path=sys.argv[2])
  b.close()
