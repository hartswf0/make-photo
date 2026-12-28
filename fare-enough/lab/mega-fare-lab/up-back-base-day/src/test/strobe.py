# Does the light hold still? Runs about in the yard and checks, frame by frame, that the picture is always lit by the same shadow map.
# On 27 December 2026 one frame in two was lit by the wrong one while you moved, and every shadow in the yard went out and came back: a strobe.
# needs: pip install playwright; playwright install chromium
import os,sys,http.server,threading,functools
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE);PAGE=os.path.abspath(sys.argv[1] if len(sys.argv)>1 else HERE+'/../..')
from playwright.sync_api import sync_playwright
from pump import INIT
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8778),functools.partial(Q,directory=PAGE));threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']);g=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True).new_page();g.set_default_timeout(120000);g.add_init_script(INIT)
    g.goto('http://127.0.0.1:8778/index.html');g.wait_for_function('window.yard&&yard.all',timeout=120000);g.wait_for_timeout(6000)
    g.evaluate('''()=>{__man();const r=yard.peek('renderer'),R=r.render.bind(r),S=yard.peek('scene'),C=yard.peek('camera'),sun=yard.peek('sun');window.off=true;window.maps={};r.render=(s,c)=>{if(off)return;const v=R(s,c);if(s===S&&c===C){const k=sun.shadow.map?.texture.id;maps[k]=(maps[k]||0)+1}return v};yard.all.skip()}''')
    P=lambda n:[g.evaluate('__pump(5)') for _ in range(n)]
    P(25);g.evaluate("yard.all.ev('film&&skip()')");P(10);g.evaluate("yard.all.ev('LINE.start()')");P(8);g.evaluate("yard.all.ev(\"LINE.pick('Dog')\")");P(8);g.evaluate("()=>{off=false}")
    g.keyboard.down('ArrowUp');P(70);g.keyboard.up('ArrowUp');m=g.evaluate('maps');n=sum(m.values());print('frames',n,'lit by',m,'STEADY' if len(m)==1 and n>50 else 'STROBE');b.close();sys.exit(0 if len(m)==1 and n>50 else 1)
