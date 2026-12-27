# two browsers, no pictures: how long joining takes and by which road, with each road shut in turn. First: npm install peer aedes ws (in this folder)
import sys,http.server,threading,functools,time,subprocess
from playwright.sync_api import sync_playwright
import os
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE);D=os.path.abspath(HERE+'/../..')
from pump import INIT
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=D));port=sv.server_port;threading.Thread(target=sv.serve_forever,daemon=True).start()
ps=[subprocess.Popen(['node','meet.js'],cwd=HERE,stdout=-3),subprocess.Popen(['node','broker.js'],cwd=HERE)];time.sleep(2)
MQ='mq=ws://127.0.0.1:9001'
CASES={'network silently blocks the straight road':f'peer=127.0.0.1:9000&{MQ}','both roads':f'peer=127.0.0.1:9000&{MQ}','straight road shut':f'peer=127.0.0.1:9000&{MQ}&way=relay','meeting server down':f'peer=127.0.0.1:9&{MQ}','no message service':'peer=127.0.0.1:9000&mq=ws://127.0.0.1:9'}
if len(sys.argv)>1:CASES={k:v for k,v in CASES.items() if sys.argv[1] in k}
ST="()=>{const t=yard.all.together;return [t.lob.st,t.peers.size,t.N?.road?.()||'',yard.all.told]}"
with sync_playwright() as p:
    def mk(name):
        b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-features=WebRtcHideLocalIpsWithMdns']);g=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True).new_page();g.set_default_timeout(120000);g.add_init_script(INIT);g.on('pageerror',lambda e:print('ERR',name,(e.stack or str(e))[:500]));g.on('console',lambda m:('together' in m.text or 'aside' in m.text) and print('CON',name,m.text[:300]));return g
    A=mk('A');B=mk('B')
    def go(g,q):
        g.goto(f'http://127.0.0.1:{port}/index.html?'+q);g.wait_for_function("window.yard?.all?.together");g.wait_for_timeout(2500);g.evaluate('__man()');g.evaluate("()=>{yard.peek('renderer').render=()=>0;try{yard.all.skip()}catch{};yard.all.XMAS&&(yard.all.XMAS.seen=true);yard.all.LEARN?.skip?.()}")
    def run(s,L=(A,B),until=None):
        t=time.time()
        while time.time()-t<s:
            for g in L:g.evaluate('__pump(3)')
            if until and until():break
            time.sleep(.03)
        return time.time()-t
    for n,q in CASES.items():
        go(A,q);go(B,q)
        if 'silently' in n:[g.evaluate('()=>{RTCPeerConnection.prototype.addIceCandidate=async()=>{};const o=RTCPeerConnection.prototype.setRemoteDescription;RTCPeerConnection.prototype.setRemoteDescription=function(d){return o.call(this,{type:d.type,sdp:d.sdp.replace(/a=candidate.*\\r\\n/g,"")})}}') for g in(A,B)]
        run(1);A.evaluate("()=>{yard.all.together.open()}");t=run(20,until=lambda:A.evaluate("yard.all.together.lob.st")=='waiting');c=A.evaluate("yard.all.together.code")
        print(f'--- {n}: yard {c} open after {t:.1f}s',A.evaluate(ST)[0],flush=True)
        B.evaluate("c=>{yard.all.together.join(c)}",c);t=run(40,until=lambda:B.evaluate("yard.all.together.lob.st")in('on','off') and A.evaluate("yard.all.together.lob.st")!='waiting');print(f'    joined after {t:.1f}s',A.evaluate(ST)[:3],B.evaluate(ST),flush=True)
        run(3);A.evaluate("()=>{const m=yard.peek('driver');window.k0=m.i;m.v=6}");run(2.5)
        i=A.evaluate("()=>yard.peek('driver').i");P="i=>{const m=yard.peek('machines')[i];return [+m.x.toFixed(1),+m.z.toFixed(1)]}";print('    truck on A',A.evaluate(P,i),'the same truck on B',B.evaluate(P,i))
        A.evaluate("()=>yard.all.together.N.cut()");t=run(3);t=run(30,until=lambda:B.evaluate("yard.all.together.lob.st")=='on' and A.evaluate("yard.all.together.lob.st")=='on');print(f'    line cut, back after {t+3:.1f}s',A.evaluate(ST)[:3],B.evaluate(ST)[:3],flush=True)
        B.evaluate("()=>yard.all.together.quit()");run(2);print('    B leaves:',A.evaluate(ST)[0],B.evaluate(ST)[0])
    if len(sys.argv)<2:
        go(B,CASES['both roads']);run(.5);B.evaluate("()=>{yard.all.together.join('1111')}");t=run(40,until=lambda:'answer yet' in B.evaluate('yard.all.told'));print(f'--- nobody there: says so after {t:.1f}s',B.evaluate(ST));B.evaluate('()=>yard.all.together.quit()');run(1);print('    stopped',B.evaluate(ST)[0],'then the yard opens late:');B.evaluate("()=>{yard.all.together.join('2222')}");run(9);A.evaluate("()=>{yard.all.together.quit();yard.all.together.meetAt&&0}");go(A,CASES['both roads']);A.evaluate("()=>{const u=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{u(a);if(a instanceof Uint32Array)a[0]=1222;return a};yard.all.together.open()}");t=run(30,until=lambda:B.evaluate('yard.all.together.lob.st')=='on');print(f'    joined {t:.1f}s after it opened',A.evaluate(ST)[:3],B.evaluate(ST)[:3])
for x in ps:x.kill()
