"""Shared builder harness for Leonidas swarm. Usage (python -I):
  from yardharness import Yard
  with Yard(game_html_path, seed=7) as y:
      y.reset(); y.step(120)            # 120 fixed 1/60 s steps via yard.simulate
      y.js("()=>yard.machines.map(m=>m.name)")
      y.shot('/path.png')
Math.random is replaced by a seeded mulberry32 before page scripts run.
requestAnimationFrame is frozen after load, so time only advances when you call step().
"""
import sys
from playwright.sync_api import sync_playwright
INIT="""(()=>{let a=%d>>>0;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
window.__freeze=false;const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>window.__freeze?0:raf(cb);})()"""
class Yard:
  def __init__(s,path,seed=1,query='?scans',w=1000,h=700):s.path,s.seed,s.query,s.w,s.h=path,seed,query,w,h
  def __enter__(s):
    s.pw=sync_playwright().start()
    s.b=s.pw.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio'])
    s.p=s.b.new_page(viewport={'width':s.w,'height':s.h});s.errors=[]
    s.p.on('pageerror',lambda e:s.errors.append(str(e)[:300]))
    s.p.add_init_script(INIT%s.seed)
    s.p.goto('file://'+s.path+s.query,timeout=180000);s.p.wait_for_function('!!window.yard',timeout=180000)
    s.p.wait_for_timeout(3000);s.p.evaluate('window.__freeze=true');s.p.wait_for_timeout(200);return s
  def js(s,src,arg=None):return s.p.evaluate(src,arg)
  def reset(s):s.js('()=>yard.reset()')
  def step(s,n=1,dt=1/60,draw_last=False):
    return s.js('([n,dt,d])=>{for(let i=0;i<n;i++)yard.simulate(dt);if(d)yard.draw?.();return n}',[n,dt,draw_last])
  def shot(s,path):s.js('()=>yard.draw?.()');s.p.screenshot(path=path)
  def __exit__(s,*a):s.b.close();s.pw.stop()
