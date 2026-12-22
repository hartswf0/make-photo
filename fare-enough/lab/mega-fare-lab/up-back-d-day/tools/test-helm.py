"""Touch tests for helm.js, camera.js, style.css on the real build, at four sizes, with real browser touch events.
 python3 tools/test-helm.py [--html dist/index.html] [--shots /tmp/helm/s] [--only 390x844]
 Parts that other builders have not delivered yet (place, cargo, beasts, animals) get small stand-ins, listed in the output."""
import sys,fcntl,argparse,os,json
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('--html',default='dist/index.html');a.add_argument('--shots',default='');a.add_argument('--only',default='');a=a.parse_args()
MOCK=r'''
window.MOCKED=[];(()=>{const mk=D.makeCraft,n=k=>MOCKED.includes(k)||MOCKED.push(k);
D.makeCraft=o=>{const c=mk(o);if(!c.place){n('craft.place');c.place=(b,x,z)=>{const p=c.body.toWorld({x,y:0,z});b.pos.x=p.x;b.pos.y=p.y;b.pos.z=p.z;b.vel&&(b.vel.x=b.vel.z=0)}}if(o.size)c.body.name=o.size;return c};
const mp=D.makePerson;D.makePerson=o=>{const p=mp(o);p.look??=o.look;return p};
const box=(w,h,d,col)=>{if(!D.scene)return null;const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:col}));D.scene.add(m);return m};
const all=[];if(D.makeCargo.toString().includes('=>null')){n('cargo');D.makeCargo=(k,o)=>{const b={kind:'cargo',cargo:k,held:null,pos:new THREE.Vector3(o.x,o.y,o.z),vel:new THREE.Vector3(),reach:.5};b.mesh=box(.7,.7,.7,k==='pail'?0xf26a1b:0x333333);D.cargo.push(b);all.push(b);return b}}
if(D.makeObstacle.toString().includes('=>null')){n('obstacles');D.makeObstacle=(k,o)=>{const b={kind:'obstacle',obstacle:k,pos:new THREE.Vector3(o.x,D.beachProfile(o.x,o.z)+.5,o.z),quat:new THREE.Quaternion(),reach:1,sync(){}};b.mesh=box(1.6,1.2,1.6,0x3a2a20);D.obstacles.push(b);all.push(b);return b};
 D.scatterObstacles=D.scatterObstacles||(r=>{for(let i=0;i<30;i++)D.makeObstacle('cross',{x:-40+80*r(),z:-10+26*r()})})}
if(D.makeBeast.toString().includes('=>null')){n('beasts');D.makeBeast=(k,o)=>{const e=D.addEntity({kind:'beast',beast:k,name:k,yaw:Math.PI,body:null,pos:new THREE.Vector3(o.x,o.y,o.z),vel:{x:0,z:0},control(c,dt){this.yaw-=c.steer*dt;this.pos.x+=Math.sin(this.yaw)*c.throttle*2*dt;this.pos.z+=Math.cos(this.yaw)*c.throttle*2*dt},auto(){},verbs(){return[{key:'a',label:'Bite',icon:'bite',on:true,hold:true,run(){}}]}});e.mesh=box(2.4,2,4.4,0x555);D.beasts.push(e);all.push(e);return e}}
if(D.makeAnimal.toString().includes('=>null')){n('animals');D.makeAnimal=(k,o)=>{const e=D.addEntity({kind:'animal',animal:k,name:k,yaw:0,pos:new THREE.Vector3(o.x,D.beachProfile(o.x,o.z),o.z),vel:{x:0,z:0},control(c,dt){this.pos.x+=c.steer*2*dt;this.pos.z-=c.throttle*2*dt},auto(){},verbs(){return[]}});e.mesh=box(.5,.8,1,0x222);D.animals.push(e);all.push(e);return e}}
D.mod({name:'mock',order:45,frame(){for(const b of all)b.mesh&&b.mesh.position.set(b.pos.x,b.pos.y+.4,b.pos.z)},reset(){for(const b of all)b.mesh&&D.scene.remove(b.mesh);all.length=0;for(const L of[D.cargo,D.obstacles,D.beasts,D.animals])if(MOCKED.length)L.length=0}});
})();'''
PROBE=r'''()=>{const out=[],vis=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.visibility!=='hidden'&&s.display!=='none'&&r.width>0&&r.height>0};
const app=document.getElementById('app'),R=e=>e.getBoundingClientRect(),nm=e=>(e.id||e.className||e.tagName)+':'+(e.textContent||'').slice(0,18);
const T=[...document.querySelectorAll('button,#stick')].filter(vis);
for(const e of T){const r=R(e);if(r.width<55.5||r.height<55.5)out.push('small target '+nm(e)+' '+r.width.toFixed(0)+'x'+r.height.toFixed(0));if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)out.push('off screen '+nm(e)+JSON.stringify(r))}
for(const e of T){const k=e.parentElement;if(k.id==='hud'||k.id==='app')continue;const r=R(e),q=R(k);if(r.top<q.top-1||r.bottom>q.bottom+1||r.left<q.left-1||r.right>q.right+1)out.push('button cut off '+nm(e))}
const parts=[...T,...['view','goal','clock','items','gauge'].map(i=>document.getElementById(i)).filter(vis),...document.querySelectorAll('#card h1,#card p')];
for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){const p=parts[i],q=parts[j];if(p.contains(q)||q.contains(p))continue;let a=R(p),b=R(q);if(p.id==='goal'&&q.id==='clock'){const g=document.createRange();g.selectNodeContents(p);a=g.getBoundingClientRect()}if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push('overlap '+nm(p)+' / '+nm(q))}
const w=document.createTreeWalker(app,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(!n.textContent.trim()||!vis(n.parentElement))continue;const fs=parseFloat(getComputedStyle(n.parentElement).fontSize);if(fs<16)out.push('text '+fs+'px '+n.textContent.slice(0,20));
 const g=document.createRange();g.selectNodeContents(n);const r=g.getBoundingClientRect();let c=n.parentElement;while(c&&!c.matches('button,#stick,#goal,#card,#clock,#items,.lines'))c=c.parentElement;if(c){const k=R(c);if(r.left<k.left-1||r.right>k.right+1||r.top<k.top-(c.id==='clock'?4:2)||r.bottom>k.bottom+(c.id==='clock'?4:2))out.push('clipped text "'+n.textContent.slice(0,24)+'" in '+nm(c))}}
const d=document.scrollingElement;if(d.scrollHeight>innerHeight||d.scrollWidth>innerWidth)out.push('page scrolls');window.scrollTo(0,50);if(scrollY)out.push('page scrolled');const k=document.getElementById('card');if(!k.hidden&&k.scrollHeight>k.clientHeight+1)out.push('card overflows '+k.scrollHeight+'>'+k.clientHeight);
const v=R(document.getElementById('view'));return{bad:out,view:[Math.round(v.width),Math.round(v.height)],share:+(v.width*v.height/innerWidth/innerHeight).toFixed(2)}}'''
sizes=[(390,844),(360,640),(844,390),(1280,800)]
if a.only:sizes=[tuple(map(int,a.only.split('x')))]
lock=open('/tmp/dday-browser.lock','w');fcntl.flock(lock,fcntl.LOCK_EX);fails=0
html=open(a.html).read();mark='<script>/* ==== main.js ==== */';assert mark in html;tmp='/tmp/helm-test.html';open(tmp,'w').write(html.replace(mark,'<script>'+MOCK+'</script>'+mark))
def ok(c,m,extra=''):
    global fails
    if not c:fails+=1
    print('  '+('ok   ' if c else 'FAIL ')+m,extra if (extra!='' and not c) else '')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-networking'])
    for w,h in sizes:
        print(f'{w}x{h}');c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=w<1000);g=c.new_page();g.set_default_timeout(240000)
        g.on('pageerror',lambda e:(ok(False,'page error '+str(e)[:300])))
        g.goto('file://'+tmp+'?seed=1');g.wait_for_function('window.D&&D.scene&&D.hud');g.evaluate('D.manual=true');g.wait_for_timeout(400)
        cdp=c.new_cdp_session(g);J=g.evaluate
        def f(n=2,dt=1/30):J(f'(()=>{{for(let i=0;i<{n};i++)D.frame({dt})}})()')
        def shot(n):
            if a.shots:
                g.wait_for_timeout(120);f(1);J('D.render()');g.screenshot(path=f'{a.shots}-{w}-{n}.png')
        def lay(n,mn=0):
            g.wait_for_timeout(60);f(8);r=J(PROBE);ok(not r['bad'],f'layout {n} (picture {r["view"]}, {r["share"]*100:.0f}% of screen)',r['bad'][:6]);shot(n)
        def touch(t,x=None,y=None):cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if x is None else [{'x':x,'y':y,'id':1}]})
        def mid(s):r=J(f'(()=>{{const r=document.querySelector({json.dumps(s)}).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]}})()');return r
        def tap(x,y):touch('touchStart',x,y);touch('touchEnd');f(2)
        lay('title');J("document.querySelector('#card .main').click()")
        lay('load1');n0=J("document.querySelectorAll('.deck .full').length");tap(*mid('.deck .full'));ok(J("document.querySelectorAll('.deck .full').length")==n0-1,'tapping a full deck square takes it off')
        J("D.game.openWave(1)");lay('load2');ok(J("Math.max(...[...document.querySelectorAll('.deck .full')].map(e=>e.offsetHeight))")>110,'a beast covers two squares')
        J("D.game.openWave(2)");lay('load3')
        J("D.game.wave=0;D.game.openWave(0);D.game.launch()");f(20);J("D.step();D.hud.set({goal:'Get the yard above the tide line',tide:.35,time:221,items:D.game.need.map(n=>({...n,have:n.id==='crew'?6:n.count(),count:0}))})");J('D.hud.state.msgT=0');lay('craft')
        # three actions with long labels, one hold
        J("""(()=>{const e=D.active;window.LOG=[];window.V=[{key:'a',label:'Drop ramp',icon:'ramp',on:true,run:d=>LOG.push('a'+d)},{key:'b',label:'Bail',icon:'bail',on:true,hold:true,run:d=>LOG.push('b'+d)},{key:'c',label:'Full astern',icon:'astern',on:true,run:d=>LOG.push('c'+d)}];window.OV=e.verbs;e.verbs=()=>V;D.crafts[1].aground=true;D.hud.message('Push up for engine. Aim for a gap in the iron.',30)})()""");lay('acts')
        A='[data-k=a]';B='[data-k=b]'
        x,y=mid(A);touch('touchStart',x,y);f();touch('touchCancel');f();ok(J('LOG.join()')=='','press then touch cancel fires nothing',J('LOG'))
        touch('touchStart',x,y);f();touch('touchMove',x-260 if x>260 else x+200,y-150);touch('touchEnd');f();ok(J('LOG.join()')=='','sliding off the button fires nothing',J('LOG'))
        touch('touchStart',x,y);f();J("dispatchEvent(new Event('blur'))");touch('touchEnd');f();ok(J('LOG.join()')=='','losing focus mid-press fires nothing',J('LOG'))
        touch('touchStart',x,y);f();J("dispatchEvent(new Event('resize'))");touch('touchEnd');f();ok(J('LOG.join()')=='','resize mid-press fires nothing',J('LOG'))
        tap(x,y);ok(J('LOG.join()')=='atrue,afalse','control: a plain tap does fire once',J('LOG'));J('LOG.length=0')
        x,y=mid(B);touch('touchStart',x,y);f();s=J('LOG.join()');touch('touchCancel');f();ok(s=='btrue' and J('LOG.join()')=='btrue,bfalse','hold action runs while held and stops on cancel',J('LOG'));J('LOG.length=0;D.settings.hold=true')
        tap(x,y);f(5);s=J('LOG.join()');tap(x,y);ok(s=='btrue' and J('LOG.join()')=='btrue,bfalse','hold-assist: tap starts, tap stops',J('LOG'));J('D.settings.hold=false')
        # stick
        x,y=mid('#stick');touch('touchStart',x,y);touch('touchMove',x+4,y-60);f(12);t=J('[D.ctl.steer,D.ctl.throttle]');ok(t[1]>.8 and abs(t[0])<.1,'stick up is throttle, small sideways slip ignored',t);shot('stick')
        touch('touchMove',x+60,y);f(12);full=J('D.ctl.steer');J('D.settings.slow=true');f(40);slow=J('D.ctl.steer');J('D.settings.slow=false');ok(full>.8 and slow<full*.7,'slower steering option',[full,slow])
        touch('touchCancel');f(20);ok(J('D.ctl.steer===0&&D.ctl.throttle===0'),'stick released by cancel stops')
        J("dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))");f(12);k=J('D.ctl.throttle');J("dispatchEvent(new Event('blur'))");f(12);ok(k>.8 and J('D.ctl.throttle')==0,'keyboard W drives, blur stops it',k)
        # real label change when the ramp falls
        J("(()=>{D.active.verbs=OV;D.hud.state.msgT=0})()");f(3);l0=J(f"document.querySelector('{A}').textContent");tap(*mid(A));cut=[]
        for i in range(10):f(6);cut.append(J('D.cam.mode'))
        l1=J(f"document.querySelector('{A}').textContent");ok(l0!=l1 and 'amp' in l0,f'label changes when the ramp drops ("{l0}" to "{l1}")');ok('ramp' in cut,'ramp camera cuts in',cut);f(60);ok(J('D.cam.mode')=='main','and hands back')
        # tapping others in the picture
        J("D.game.lead=null;D.cam.orbit.idle=9");f(30);J('window.P=D.people.find(p=>p!==D.active)')
        def at(e,up=.9):return J(f"(()=>{{const r=document.getElementById('view').getBoundingClientRect(),q=D.cam.project({e}.pos.x,{e}.pos.y+{up},{e}.pos.z);return q?[q.x+r.x,q.y+r.y]:null}})()")
        J("(()=>{const p=P;p.pos.x=D.active.pos.x+5.5;p.pos.z=D.active.pos.z-1;p.auto=()=>{}})()");f(3);x,y=at('P',.3);tap(x+14,y);ok(J('D.active===P'),'tapping near a person selects them',J('D.active.name'))
        f(60);shot('person');J("(()=>{const p=D.people.find(p=>p!==P);window.Q=p;P.pos.x=6;P.pos.z=-6;p.pos.x=9;p.pos.z=-8;p.auto=()=>{};D.crafts.forEach(c=>c.auto=()=>{})})()");f(90);
        J("D.obstacles.forEach(b=>{if(Math.hypot(b.pos.x-6,b.pos.z+6)<9)b.pos.x+=40})");z0=J('[P.pos.x,P.pos.z]')
        r=J("(()=>{const r=document.getElementById('view').getBoundingClientRect(),q=D.cam.project(3.5,D.beachProfile(3.5,-8),-8);return[q.x+r.x,q.y+r.y]})()");tap(*r);m=J('D.helm.mark&&[D.helm.mark.x,D.helm.mark.z]');ok(m and abs(m[0]-3.5)<.8 and abs(m[1]+8)<.8,'tapping sand marks that spot',m);shot('order');J('P.auto=undefined')
        x,y=at('Q');tap(x,y);ok(J('D.active===Q'),'tapping a second person selects them');J('D.select(D.beasts[0]||D.crafts[0])')
        f(20);x,y=mid('#chips .chip');J('D.select(P)');f(8);tap(*mid('#chips .chip'));ok(J("D.active.kind")=='craft','chip selects a craft',J('D.active.kind'))
        J("D.select(P)");f(30)
        # turned picture: the stick still means up in the picture
        x,y=mid('#view');touch('touchStart',x,y);
        for i in range(12):touch('touchMove',x-i*10,y)
        touch('touchEnd');f(20);ok(J('Math.abs(D.cam.orbit.yaw)>.4'),'one finger turns the view');ok(J('D.active===P'),'dragging does not select');
        q=J("(()=>{const s=[0,0];P.K=null;P.control=(k,dt)=>{P.K=[k.steer,k.throttle]};return 1})()");sx,sy=mid('#stick');touch('touchStart',sx,sy);touch('touchMove',sx,sy-60);f(6);q2=J("(()=>{const r=D.cam.project(P.pos.x+P.K[0],P.pos.y,P.pos.z-P.K[1],{}),s=D.cam.project(P.pos.x,P.pos.y,P.pos.z,{});return[r.x-s.x,r.y-s.y]})()");touch('touchEnd');ok(q2[1]<0 and abs(q2[0])<.42*abs(q2[1]),'after turning, stick up still moves up the picture',q2)
        f(500);ok(J('Math.abs(D.cam.orbit.yaw)<.05'),'view eases back',J('D.cam.orbit.yaw'));lay('person2')
        tap(*mid('.menu'));lay('menu');ok(J('D.paused'),'menu pauses');J("document.querySelector('#card .main').click()");ok(not J('D.paused'),'and resumes')
        J("D.game.finish('tide')");f(3);lay('end');print('  stand-ins used:',J('MOCKED.join(\", \")'));c.close()
    b.close()
print('FAILS',fails);sys.exit(1 if fails else 0)
