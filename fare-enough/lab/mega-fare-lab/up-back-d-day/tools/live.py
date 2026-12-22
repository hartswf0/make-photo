"""Plays the live loop with real taps for N seconds and reports errors and speed."""
import sys,fcntl,time
from playwright.sync_api import sync_playwright
f=sys.argv[1];n=int(sys.argv[2]) if len(sys.argv)>2 else 25
lock=open('/tmp/dday-browser.lock','w');fcntl.flock(lock,fcntl.LOCK_EX)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-networking'])
    g=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True).new_page();g.set_default_timeout(120000);errs=[]
    g.on('pageerror',lambda e:errs.append(str(e)[:200]))
    g.goto('file://'+f+'?seed=1');g.wait_for_function('D.game.phase=="title"');g.get_by_text('Load the first boat').tap();g.wait_for_function('D.game.phase=="load"');g.get_by_text('Launch').tap();g.wait_for_function('D.game.phase=="live"')
    g.evaluate('D.look.quality=0');a=g.evaluate('[D.tick,performance.now()]');time.sleep(n);c=g.evaluate('[D.tick,performance.now()]')
    print('engine',g.evaluate('D.sea.engine'),'ticks',c[0]-a[0],'in',round((c[1]-a[1])/1000,1),'s; errors',errs);b.close()
