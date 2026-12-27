# Two phones: two separate browsers, a real meeting server, a real connection. First: npm install peer (in this folder). Look at out/loball.png
# needs: pip install playwright pillow; playwright install chromium
import os,sys,glob
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE);PAGE=os.path.abspath(HERE+'/../..');OUT=HERE+'/out/';os.makedirs(OUT,exist_ok=True)
import http.server,threading,functools,time,subprocess
from playwright.sync_api import sync_playwright
from pump import INIT
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8777),functools.partial(Q,directory=PAGE));threading.Thread(target=sv.serve_forever,daemon=True).start()
ps=subprocess.Popen(['node',HERE+'/meet.js'],cwd=HERE,stdout=subprocess.DEVNULL);time.sleep(1.5)
n=[0]
with sync_playwright() as p:
    def mk(name):
        b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-features=WebRtcHideLocalIpsWithMdns']);c=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True);g=c.new_page();g.set_default_timeout(120000);g.add_init_script(INIT);g.on('pageerror',lambda e:print('ERR',name,(e.stack or str(e))[:400]));g.on('console',lambda m:('together' in m.text or 'aside' in m.text) and print('CON',name,m.text[:300]));return g
    A=mk('A');B=mk('B')
    def go(g,q):
        g.goto('http://127.0.0.1:8777/index.html?'+q);g.wait_for_timeout(8000);g.evaluate('__man()');g.evaluate("()=>{const P=yard.peek('renderer');window.RR=P.render.bind(P);window.ND=true;P.render=(...a)=>ND?0:RR(...a)}")
    def run(s,L):
        t=time.time()
        while time.time()-t<s:
            for g in L:g.evaluate('__pump(3)')
            time.sleep(.02)
    def shot(t,L=None):
        for k,g in (L or [('a',A),('b',B)]):
            g.evaluate("()=>{ND=false}");g.evaluate("__pump(1)");g.screenshot(path=OUT+f'lob{n[0]:02d}{k}.png');g.evaluate("()=>{ND=true}")
        print(n[0],t,[g.evaluate("()=>[yard.all.together.lob.st,yard.all.together.code,yard.all.together.peers.size,yard.all.told]") for g in(A,B)],flush=True);n[0]+=1
    K="()=>yard.all.keys.filter(k=>k.all).map(k=>[Math.round(k.x),Math.round(k.y)])"
    P0='peer=127.0.0.1:9000'
    go(A,P0);go(B,P0)
    for g in(A,B):g.evaluate("()=>{yard.all.skip();yard.all.XMAS.seen=true}")
    run(1,[A,B])
    def tap(g,x,y):g.touchscreen.tap(x,y);run(.4,[A,B])
    tap(A,390-162,30);shot('A pressed play together');k=A.evaluate(K);print(k);tap(A,*k[0]);run(4,[A,B]);shot('A started a yard')
    code=A.evaluate("yard.all.together.code")
    tap(B,390-162,30);k=B.evaluate(K);tap(B,*k[1]);shot('B keypad');print(B.evaluate(K))
    def typ(g,c):
        for d in c:
            k=g.evaluate(K)[-12:];tap(g,*k['123456789X0<'.index(d)])
    typ(B,'0000' if code!='0000' else '1111');run(8,[A,B])
    tap(B,390-162,30);shot('nobody there: stop trying');k=B.evaluate(K);tap(B,*next(q for q in k if q[0]<120 and q[1]>100));run(.5,[A,B]);tap(B,390-162,30);k=[q for q in B.evaluate(K) if q[1]>100];tap(B,*k[1]);typ(B,code);run(7,[A,B]);shot('B typed the right number')
    print('dist',B.evaluate("()=>{const d=yard.peek('driver');return [d.x,d.z]}"),A.evaluate("()=>{const d=yard.peek('driver');return [d.x,d.z]}"))
    run(14,[A,B]);shot('later')
    # A's phone sleeps 12 seconds
    pass
    # the line breaks
    A.evaluate("()=>{const N=yard.all.together.N;window.__c=0;for(const k in N);}")
    B.evaluate("()=>{}")
    exec(open(HERE+'/together_2.py').read())
    b=None
ps.kill()
from PIL import Image
import glob
f=sorted(glob.glob(OUT+'lob[0-9]*.png'));w,h=390,760;c=8;r=(len(f)+c-1)//c;o=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(f):o.paste(Image.open(x).convert('RGB'),(i%c*w,i//c*h))
o.save(OUT+'loball.png')
