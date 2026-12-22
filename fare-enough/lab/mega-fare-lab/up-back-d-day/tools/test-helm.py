"""Touch tests for helm.js, camera.js, style.css on the real build, at four sizes, with real browser touch events.
 python3 tools/test-helm.py [--html index.html] [--shots /tmp/helm/s] [--only 390x844]
 Parts that other builders have not delivered yet (place, cargo, beasts, animals) get small stand-ins, listed in the output."""
import sys,fcntl,argparse,os,json
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('--html',default='index.html');a.add_argument('--shots',default='');a.add_argument('--only',default='');a=a.parse_args()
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
PROBE=r'''()=>{const out=[],vis=e=>{if(!e||e.closest('[hidden]'))return false;const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.visibility!=='hidden'&&s.display!=='none'&&r.width>0&&r.height>0};
const R=e=>e.getBoundingClientRect(),nm=e=>(e.id||e.className||e.tagName)+':'+(e.textContent||'').slice(0,18);
const T=[...document.querySelectorAll('button')].filter(vis);
for(const e of T){const r=R(e);if(r.width<55.5||r.height<55.5)out.push('small target '+nm(e)+' '+r.width.toFixed(0)+'x'+r.height.toFixed(0));if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)out.push('off screen '+nm(e));if(document.getElementById('card').hidden&&r.top<100&&innerHeight>380)out.push('button at the top '+nm(e))}
const parts=[...T,...['goal','items','time','held'].map(i=>document.getElementById(i)).filter(e=>vis(e)&&e.textContent!==''||e&&e.id==='items'&&vis(e)),...document.querySelectorAll('#card h1,#card p')];
for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){const p=parts[i],q=parts[j];if(p.contains(q)||q.contains(p))continue;const a=R(p),b=R(q);if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push('overlap '+nm(p)+' / '+nm(q))}
const w=document.createTreeWalker(document.getElementById('app'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const P=n.parentElement;if(!n.textContent.trim()||!vis(P))continue;const fs=parseFloat(getComputedStyle(P).fontSize),tiny=P.closest('.chip,.act.small,#horn,#pop,#build,.tray');if(fs<(tiny?12:16))out.push('text '+fs+'px '+n.textContent.slice(0,20));
 const g=document.createRange();g.selectNodeContents(n);const r=g.getBoundingClientRect(),c=P.closest('button,#goal,#card,#items');if(c){const k=R(c);if(r.left<k.left-1||r.right>k.right+1||r.top<k.top-2||r.bottom>k.bottom+2)out.push('clipped text "'+n.textContent.slice(0,24)+'" in '+nm(c)+' '+[r.left-k.left,k.right-r.right,r.top-k.top,k.bottom-r.bottom].map(x=>x.toFixed(0)))}}
const d=document.scrollingElement;if(d.scrollHeight>innerHeight||d.scrollWidth>innerWidth)out.push('page scrolls');const k=document.getElementById('card'),open=!k.hidden;let cover=0;
if(open){const r=R(k);if(k.scrollHeight>k.clientHeight+1)out.push('card overflows '+k.scrollHeight+'>'+k.clientHeight);if(innerHeight>innerWidth?r.height>innerHeight*.451:r.width>innerWidth*.401)out.push('card too big '+r.width+'x'+r.height);cover=r.width*r.height}
else for(const e of [...T,...['items','time','goal','held','hint'].map(i=>document.getElementById(i)).filter(vis)]){const r=R(e);if(e.textContent||e.tagName==='BUTTON'||e.id==='hint')cover+=r.width*r.height}
const v=R(document.getElementById('view'));if(v.width!==innerWidth||v.height!==innerHeight)out.push('picture is not full screen');return{bad:out,cover:+(cover/innerWidth/innerHeight*100).toFixed(1)}}'''
sizes=[(390,844),(360,640),(844,390)]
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
        def lay(n,cap=None):
            g.wait_for_timeout(60);f(8);r=J(PROBE);ok(not r['bad'] and (not cap or r['cover']<cap),f'layout {n}: controls cover {r["cover"]}%',r['bad'][:6]);shot(n)
        def touch(t,*pts):cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':q[0],'y':q[1],'id':i+1} for i,q in enumerate(pts)]})
        def mid(s):return J(f'(()=>{{const r=document.querySelector({json.dumps(s)}).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]}})()')
        def tap(q):touch('touchStart',q);touch('touchEnd');f(2)
        A='[data-k=a]';B='[data-k=b]';L0=[w*.3,h*.72] if h>w else [w*.3,h*.6]
        lay('title');J("document.querySelector('#card .main').click()");lay('load1')
        n0=J("document.querySelectorAll('.deck .full').length");tap(mid('.deck .full'));ok(J("document.querySelectorAll('.deck .full').length")==n0-1,'tapping a full deck square takes it off');lay('load1b')
        J("D.game.launch()");f(20);J("D.cam.shot('main');D.hud.state.msgT=0");f(4);lay('rest',12)
        J("(()=>{const e=D.active;window.LOG=[];window.V=[{key:'a',label:'Drop ramp',icon:'ramp',on:true,run:d=>LOG.push('a'+d)},{key:'b',label:'Pump',icon:'pump',on:true,hold:true,run:d=>LOG.push('b'+d)},{key:'c',label:'Cut engine',icon:'engine',on:true,run:d=>LOG.push('c'+d)}];window.OV=e.verbs;e.verbs=()=>V;D.hud.set({horn:()=>LOG.push('horn')});D.hud.message('The tide is coming. Get her in.',6);window.RB=D.build;window.BL=[];D.build={held:{},charges:2,pop:()=>BL.push('pop'),tapPicture:(x,y)=>{BL.push([x,y]);return !!window.EAT},rotate:()=>BL.push('turn'),drop:()=>BL.push('drop'),label:()=>'Steel beam, 40 kg. Tap to place it.'}})()");f(8);lay('all')
        tap(mid('#build button'));tap(mid('#build button:last-child'));tap(mid('#pop'));ok(J('BL.join()')=='turn,drop,pop','Turn, Drop and Pop reach D.build',J('BL'));J('BL.length=0')
        J("window.SEL=0;D.events.listen('select',()=>SEL++);window.EAT=true");tap([w*.6,h*.35]);ok(J('BL.length')==1 and J('SEL')==0,'building sees a picture tap first');J("D.build={held:null,last:{},charges:0,label(){return''}}");f(3);ok(J("!document.getElementById('build').hidden&&document.getElementById('build').children[1].hidden&&document.getElementById('pop').hidden"),'after placing, only Turn stays');J("D.build.last=null");f(3);ok(J("document.getElementById('build').hidden"),'Turn and Drop hide when nothing is held')
        J('D.paused=true;D.hud.set({horn:()=>LOG.push("horn")})');f(8);tap(mid('#horn'));f(8);ok(J('LOG.length')==0 and 'Sure' in J("document.getElementById('horn').textContent"),'horn asks once more');tap(mid('#horn'));f(8);ok(J('LOG.join()')=='horn' and J("document.getElementById('horn').hidden"),'second press sounds it');J('LOG.length=0;D.paused=false')
        q=mid(A);away=[w*.5,h*.4];none=lambda m:ok(J('LOG.join()')=='',m,J('LOG'))
        touch('touchStart',q);f();touch('touchCancel');f();none('press then touch cancel fires nothing')
        touch('touchStart',q);f();touch('touchMove',away);touch('touchEnd');f();none('sliding off the button fires nothing')
        touch('touchStart',q);f();J("dispatchEvent(new Event('blur'))");touch('touchEnd');f();none('losing focus mid-press fires nothing')
        touch('touchStart',q);f();J("dispatchEvent(new Event('resize'))");touch('touchEnd');f();none('resize mid-press fires nothing')
        tap(q);ok(J('LOG.join()')=='atrue,afalse','control: a plain tap does fire once',J('LOG'));J('LOG.length=0')
        q=mid(B);touch('touchStart',q);f();t=J('LOG.join()');touch('touchCancel');f();ok(t=='btrue' and J('LOG.join()')=='btrue,bfalse','hold action runs while held, stops on cancel',J('LOG'));J('LOG.length=0;D.settings.hold=true')
        tap(q);f(5);t=J('LOG.join()');tap(q);ok(t=='btrue' and J('LOG.join()')=='btrue,bfalse','hold-assist: tap starts, tap stops',J('LOG'));J('D.settings.hold=false')
        # floating stick
        ok(J("getComputedStyle(document.getElementById('base')).display")=='none','no ring at rest');touch('touchStart',L0);touch('touchMove',[L0[0]+4,L0[1]-60]);f(12);t=J('[D.ctl.steer,D.ctl.throttle]');ok(t[1]>.8 and abs(t[0])<.1,'thumb up is throttle, small sideways slip ignored',t)
        bx=mid('#base');ok(abs(bx[0]-L0[0])<2 and abs(bx[1]-L0[1])<2,'ring sits where the thumb landed',[bx,L0]);shot('stick')
        touch('touchMove',[L0[0]+60,L0[1]]);f(12);full=J('D.ctl.steer');J('D.settings.slow=true');f(40);slow=J('D.ctl.steer');J('D.settings.slow=false');ok(full>.8 and slow<full*.7,'slower steering option',[full,slow])
        touch('touchCancel');f(20);ok(J('D.ctl.steer===0&&D.ctl.throttle===0'),'cancel lets the stick go')
        J('LOG.length=0');touch('touchStart',L0,mid(A));touch('touchMove',[L0[0],L0[1]-60],mid(A));f(12);t=J('D.ctl.throttle');touch('touchEnd');f(20);ok(t>.8 and J('LOG.join()')=='atrue,afalse','steering and acting with two thumbs at once',[t,J('LOG')])
        J("dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))");f(12);k=J('D.ctl.throttle');J("dispatchEvent(new Event('blur'))");f(12);ok(k>.8 and J('D.ctl.throttle')==0,'keyboard W drives, blur stops it',k)
        # label change with the real ramp
        J("(()=>{D.active.verbs=OV})()");f(3);l0=J(f"document.querySelector('{A}').textContent");tap(mid(A));cut=[]
        for i in range(8):f(6);cut.append(J('D.cam.mode'))
        l1=J(f"document.querySelector('{A}').textContent");ok(l0!=l1 and 'amp' in l0,f'label changes when the ramp drops ("{l0}" to "{l1}")');ok('ramp' in cut,'ramp camera cuts in',cut);f(70);ok(J('D.cam.mode')=='main','and hands back')
        # who you are
        tap(mid('.who'));f(3);lay('row');ok(J("document.querySelector('#chips').lastElementChild.classList.contains('menu')"),'menu is at the end of the row');e0=J('D.active.id');tap(mid('#chips .chip'));f(8);ok(J('D.active.id')!=e0 and J("document.querySelectorAll('#chips .chip').length")==1,'choosing switches and closes the row')
        J("(()=>{window.P=D.people[0];window.Q=D.people[1];for(const[p,x,z]of[[P,6,-8],[Q,8.6,-9]]){p.pos.x=x;p.pos.z=z;p.pos.y=D.ground.sample(x,z).y;p.vel&&(p.vel.x=p.vel.z=0);p.auto=()=>{}}D.obstacles.forEach(b=>{if(Math.hypot(b.pos.x-6,b.pos.z+8)<9)b.pos.x+=40});D.select(P)})()");f(100);lay('person',12)
        at=lambda e:J(f"(()=>{{const q=D.cam.project({e}.pos.x,{e}.pos.y+.8,{e}.pos.z);return[q.x,q.y]}})()")
        t=at('P');ok(h*.3<t[1]<h*.52 and w*.3<t[0]<w*.7,'the one you control sits a little above centre',[t[0]/w,t[1]/h])
        J("window.BL=[]");r=J("(()=>{const y=D.beachProfile(4.2,-6);const q=D.cam.project(4.2,y,-6);return[q.x,q.y]})()");tap(r);m=J('D.helm.mark&&[D.helm.mark.x,D.helm.mark.z]');ok(m and abs(m[0]-4.2)<.8 and abs(m[1]+6)<.8,'tapping sand marks that spot',[m,r,J('D.active.name')]);shot('order')
        J('(()=>{const m=D.active;D.ctl.throttle=0})()');z=[w*.2,h*.8];J("D.helm.mark=null");tap(z);ok(J('!!D.helm.mark'),'a quick tap in the stick area is still a tap on the picture',z)
        t=at('Q');tap(t);ok(J('D.active===Q'),'tapping a second person selects them',t)
        touch('touchStart',[w*.8,h*.3]);[touch('touchMove',[w*.8-i*10,h*.3]) for i in range(12)];touch('touchEnd');f(6);ok(J('Math.abs(D.cam.orbit.yaw)>.4 && D.active===Q'),'one finger elsewhere turns the view');f(500);ok(J('Math.abs(D.cam.orbit.yaw)<.05'),'view eases back')
        tap(mid('.who'));tap(mid('.menu'));lay('menu');ok(J('D.paused'),'menu pauses');J("document.querySelector('#card .main').click()");ok(not J('D.paused'),'and resumes')
        J("D.game.openWave(1)");lay('load2');J("D.game.openWave(2)");lay('load3');J("D.game.finish('tide')");f(40);lay('end');print('  stand-ins used:',J('MOCKED.join(", ")'));c.close()
    b.close()
print('FAILS',fails);sys.exit(1 if fails else 0)
