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
    # is there a picture, or only the writing on top of it? Draw once and read it back
    LIT="()=>{const r=yard.peek('renderer'),s=yard.peek('scene'),c=yard.peek('camera');RR(s,c);const g=r.getContext(),p=new Uint8Array(4*400);let n=0;g.readPixels((g.drawingBufferWidth/2-10)|0,(g.drawingBufferHeight/2-10)|0,20,20,g.RGBA,g.UNSIGNED_BYTE,p);for(let i=0;i<1600;i+=4)n+=p[i]+p[i+1]+p[i+2];return Math.round(n/1200)+' gl'+g.getError()+' lost'+g.isContextLost()}"
    def lit(g):print('   light',g.evaluate(LIT))
    def shot(t,L=None):
        for k,g in (L or [('a',A),('b',B)]):
            g.evaluate("()=>{ND=false}");g.evaluate("__pump(1)");lit(g);g.screenshot(path=OUT+f'lob{n[0]:02d}{k}.png');g.evaluate("()=>{ND=true}")
        print(n[0],t,[g.evaluate("()=>[yard.all.together.lob.st,yard.all.together.code,yard.all.together.peers.size,yard.all.told]") for g in(A,B)],flush=True);n[0]+=1
    K="()=>yard.all.keys.filter(k=>k.all).map(k=>[Math.round(k.x),Math.round(k.y)])"
    P0='peer=127.0.0.1:9000'
    go(A,P0);go(B,P0)
    for g in(A,B):g.evaluate("()=>{yard.all.skip();yard.all.XMAS.seen=true}")
    run(6,[A,B])
    def tap(g,x,y):g.touchscreen.tap(x,y);run(.4,[A,B])
    AT="n=>yard.all.ev(\"JSON.stringify(LINE.at(LINE.list.find(c=>c.n==='\"+n+\"')).foot)\")"
    WHO="()=>yard.all.ev(\"LINE.on?'line':soul?(soul.q?.name||'Chip'):'driver '+driver.i\")"
    import json
    def be(g,who):p=json.loads(g.evaluate(AT,who));tap(g,p['x'],p['y'])
    def where(g,name):return g.evaluate("n=>yard.all.ev(\"(p=>[p.x.toFixed(1),p.z.toFixed(1)].join())(herd.targets().find(q=>q.name==='\"+n+\"').root.position)\")",name)
    tap(A,390-162,30);run(3,[A,B]);shot('A touched Play together');code=A.evaluate("yard.all.together.code")
    be(A,'Dog');run(1,[A,B]);shot('A chose, before anybody came');print('A is',A.evaluate(WHO))
    tap(B,390-162,30);run(2,[A,B]);tap(B,390-74,78);shot('B: got a number')
    for d in code:
        k=B.evaluate(K)[-12:];tap(B,*k['123456789X0<'.index(d)])
    run(1,[A,B]);shot('B typed it');run(7,[A,B]);shot('B is in')
    be(B,'Dog');run(1,[A,B]);print('B asked for the taken dog, is',B.evaluate(WHO))
    be(B,'Raccoon');run(1.5,[A,B]);shot('both in');print('A is',A.evaluate(WHO),'B is',B.evaluate(WHO))
    a0=where(B,'Dog');A.evaluate("()=>dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',code:'ArrowUp',bubbles:true}))");run(3,[A,B]);A.evaluate("()=>dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowUp',code:'ArrowUp',bubbles:true}))");run(1,[A,B])
    print('the dog as B sees it',a0,'->',where(B,'Dog'),'as A has it',where(A,'Dog'));shot('A ran')
    A.evaluate("()=>yard.all.together.N.cut()");run(10,[A,B]);shot('line cut and back');print('A is',A.evaluate(WHO),'B is',B.evaluate(WHO))
    B.evaluate("()=>yard.all.together.quit()");run(2,[A,B]);shot('B left')
ps.kill()
from PIL import Image
import glob
f=sorted(glob.glob(OUT+'lob[0-9]*.png'));w,h=390,760;c=8;r=(len(f)+c-1)//c;o=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(f):o.paste(Image.open(x).convert('RGB'),(i%c*w,i//c*h))
o.save(OUT+'loball.png')
