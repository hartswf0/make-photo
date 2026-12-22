"""Screenshots of the real build. One browser at a time (locked). Usage:
 python3 tools/shot.py OUTPREFIX [--size 390x844] [--query '?seed=1'] [--html index.html] 'JS' 'JS' ...
 Each JS snippet runs in the page (D is global; use D.advance(seconds) to run time), then one frame is drawn and saved as OUTPREFIX-N.png."""
import sys,fcntl,argparse,os
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('out');a.add_argument('--size',default='390x844');a.add_argument('--query',default='?seed=1');a.add_argument('--html',default='index.html');a.add_argument('--touch',action='store_true');a.add_argument('js',nargs='*');a=a.parse_args()
lock=open('/tmp/dday-browser.lock','w');fcntl.flock(lock,fcntl.LOCK_EX)
w,h=map(int,a.size.split('x'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-networking'])
    c=b.new_context(viewport={'width':w,'height':h},has_touch=a.touch,is_mobile=a.touch);g=c.new_page();g.set_default_timeout(240000)
    g.on('pageerror',lambda e:print('PAGE ERROR',e));g.on('console',lambda m:print('console',m.type,m.text[:300]) if m.type in('error','warning') else None)
    g.goto('file://'+os.path.abspath(a.html)+a.query);g.wait_for_function('window.D&&D.scene');g.evaluate('D.manual=true')
    for i,s in enumerate(a.js or ['0']):
        r=g.evaluate('(()=>{const r=('+s+');for(let i=0;i<3;i++){D.paused=true;for(const m of D.mods)m.frame&&m.frame(1/30,D.time);D.paused=false}D.render();try{return JSON.stringify(r)?.slice(0,600)}catch{return ""}})()');print(i,r)
        g.screenshot(path=f'{a.out}-{i}.png')
    b.close()
