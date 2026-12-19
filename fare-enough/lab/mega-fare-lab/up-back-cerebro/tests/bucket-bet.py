"""The Bucket Bet integration checks. Use --frames for the game render fixtures.

Run python tests/bucket-bet.py with Node 20+, Python 3.10+ and Playwright
1.48+ with Chromium installed. Set CHROME_BIN to override the executable.
The two peers share a browser using BroadcastChannel. That test exercises
the game protocol, not public signaling, NAT traversal or phone cameras.
Add --relay to run the two-page test over encrypted WebSocket messages
with an in-memory test broker. Use --no-browser for the fast checks only.
Each browser closes before the next starts. Simulation advances explicitly.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, subprocess, sys
os.chdir(Path(__file__).resolve().parent.parent)
game = Path("bucket-bet.html")
source = game.read_text(encoding="utf8")
for old in ['id="rail"', '<footer', 'id="dockSpot"', 'rows.length>=24',
            'id="navPause"', 'Rig full', 'KEEP CLEAR']:
 assert old not in source, old
def start(pw):
 return pw.chromium.launch(executable_path=os.getenv("CHROME_BIN"),
  args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
def quick(b,q='?practice',w=390,h=844):
 p=b.new_page(viewport=dict(width=w,height=h),has_touch=w<700)
 p.on("pageerror",lambda exc:print('PAGEERROR',exc,exc.stack[:400]))
 p.add_init_script("window.requestAnimationFrame=fn=>{window.fn=fn;return 42}")
 p.goto(Path('bucket-bet.html').resolve().as_uri()+q,wait_until="domcontentloaded")
 p.wait_for_function("!!window.yard",polling=100,timeout=30000)
 p.evaluate("yard.renderer.render=()=>{};yard.advance(.1);yard.draw(.04);yard.dash.sync()")
 return p

room_checks=r"""// node room-test.js [bucket-bet.html]
// No browser, camera, GPU or Internet. Real room codec + QR encoder + leases,
// with a deterministic local channel and fake machine/scene endpoints.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):null;
const code=src?src.slice(src.indexOf('const federal=api.federal='),src.indexOf('const replica=api.replica='))+src.slice(src.indexOf('const net=api.net='),src.indexOf('const butter=api.fingers=')):
 ['federal','net','coop'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n');
const rooms=new Set(),queue=[],packets=[];
let drop=false;
class Channel{
 constructor(name){this.name=name;rooms.add(this)}
 close(){rooms.delete(this)}
 postMessage(data){
  const m=JSON.parse(data)[4];
  if(m?.op==='state'){packets.push(m);if(drop){drop=false;return}}
  for(const c of rooms)if(c!==this&&c.name===this.name)queue.push(()=>c.onmessage({data}))
 }
}
function pump(){let step=0;while(queue.length){assert.ok(++step<100);queue.shift()()}}
function tab(){
 const nodes={},objects=[{},{}],m=[0,1,2,3].map(i=>({i,name:'Rig'+i}));
 const smasher={made:0,auto:false,direction:0,count:0,busy:false,operator:false,
  enter(){this.operator=true;return true},start(){this.made++;return true},
  snapshot(){return {queue:[],blocks:[['Brick',100,0,0,0,1,1,1]],made:this.made,direction:this.direction,auto:this.auto}},
  mirror(s){assert.equal(s.blocks[0][0],'Brick');Object.assign(this,s);return true}
 };
 const replica={n:0,reset(){},capture(){return {n:++this.n,m:[[1],[2],[3],[4]],p:[[1,this.n],[2,0]],h:[3]}},
  apply(w){assert.equal(w.p[1][0],2);assert.equal(w.m[3][0],4);assert.equal(w.h[0],3);this.seen=w.n;return true}};
 const noop=()=>{},node=()=>({dataset:{},replaceChildren:noop,showModal(){this.open=true},close(){this.open=false}});
 const api={smasher,replica,bet:{enter:noop},practice:noop,parts:{garageRun:noop}};
 const context={api,machines:m,driver:m[1],clock:0,smasher,tether:{bodies:objects},herd:{targets:()=>[]},salvage:{targets:()=>[]},
  $:k=>nodes[k]??=node(),navigator:{onLine:false},window:{},performance,crypto,URL,BroadcastChannel:Channel,
  addEventListener:noop,setInterval:noop,clearInterval:noop,setTimeout:noop,queueMicrotask:f=>queue.push(f),
  location:{href:'https://example.com/up-back/bucket-bet.html'},studs:{},studio:{},still:false,
  notify:noop,sync:noop,release:noop,pick:noop,reset:noop,beep:noop,impact:0,
  document:{createElement:()=>({style:{},setAttribute:noop,getContext:()=>({fillRect(){nodes.ink=(nodes.ink||0)+1}})})}};
 vm.runInNewContext(code,context);
 return {...api,objects,nodes}
}
for(const first of ['drive','smash']){
 const host=tab(),client=tab(),d=first==='drive'?host:client,s=first==='drive'?client:host;
 assert.equal(host.coop.signal('bogus'),false);
 assert.equal(host.coop.signal('aim'),true);assert.equal(host.smasher.direction,1);
 assert.equal(host.coop.signal('auto'),true);assert.equal(host.smasher.auto,true);
 assert.equal(host.coop.signal('smash'),true);assert.equal(host.smasher.made,1);
 host.coop.invite(first);
 const url=new URL(host.net.url),room=url.searchParams.get('room');
 assert.match(room,/^[A-Z2-9]{28}$/);assert.ok(host.nodes.ink>500);
 d.federal.move(d.objects[0],'rig:1');
 client.coop.join(room,url.searchParams.get('seat'));pump();
 assert.ok(d.coop.linked&&s.coop.linked&&s.coop.viewer&&d.smasher.remote);
 assert.equal(s.federal.remote(1),'rig:1');assert.equal(s.replica.seen,1);
 const before=s.smasher.direction;
 assert.equal(s.coop.signal('aim'),true);assert.equal(s.coop.signal('smash'),false);pump();
 assert.equal(s.smasher.direction,(before+2)%3-1);assert.equal(s.smasher.direction,d.smasher.direction);
 assert.equal(d.coop.signal('aim'),false);
 for(let i=0;i<100;i++){
  const owner=['rig:1','flight','press','rack','world'][i%5];
  d.federal.move(d.objects[0],owner);d.coop.frame(1e6+200*i);pump();
  assert.equal(s.federal.remote(1),owner);
  assert.equal(s.replica.seen,d.replica.n)
 }
 assert.ok(packets.some(p=>p.full===false&&p.world.m[2]===2&&p.world.p[1]===2&&p.world.h===null&&p.p.blocks[0]===0));
 const made=d.smasher.made;
 s.coop.signal('smash');s.coop.frame(1e7);pump();
 assert.equal(d.smasher.made,made+1);assert.equal(s.smasher.made,made+1);
 drop=true;d.coop.frame(2e6);pump();d.coop.frame(2e6+150);pump();d.coop.frame(2e6+300);pump();
 assert.equal(s.replica.seen,d.replica.n);
 client.coop.finish();pump();assert.ok(!host.coop.linked&&!d.smasher.remote);
 client.coop.join(room,url.searchParams.get('seat'));pump();assert.ok(s.coop.linked);
 assert.equal(s.coop.signal('aim'),true);pump();assert.equal(s.smasher.direction,d.smasher.direction);
 host.coop.finish();client.coop.finish();pump()
}
console.log('Passed solo commands, QR generation, both host seats, 200 lease changes, state deltas, command retries, keyframe recovery and reconnection.');
"""
subprocess.run(["node","-",str(game)],input=room_checks,text=True,check=True)
if "--no-browser" in sys.argv: sys.exit(0)

if "--frames" in sys.argv:
 import base64
 with sync_playwright() as pw:
  b=start(pw)
  p=b.new_page(viewport=dict(width=1100,height=690))
  errors=[]
  p.on('pageerror',lambda exc:errors.append(str(exc)))
  p.on('console',lambda msg:errors.append(msg.text[:1024]) if msg.type=='error' else None)
  p.add_init_script("window.requestAnimationFrame=fn=>1")
  p.goto(game.resolve().as_uri()+'?rig=dig',wait_until='domcontentloaded')
  def frame(tag,program):
   raw=p.evaluate("()=>{const y=yard,a=y.api;"+program+";y.draw(.08);return y.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1]}")
   data=base64.b64decode(raw)
   print(tag,len(data),errors)
   assert len(data)>12000 and not errors
   Path(tag+'.jpg').write_bytes(data)
  frame('shore',"y.advance(.4)")
  frame('crew',"document.getElementById('navCam').click()")
  frame('hook',"a.bet.pull();y.advance(.33)")
  frame('ram',"y.shot.pass();y.advance(1.2);y.pick(4)")
  frame('tide',"y.pick(2);y.advance(3);for(let i=0;i<2;i++){a.bet.pull();y.shot.pass();y.advance(3.6)}y.advance(9);if(!a.bet.done)throw Error('unforged')")
  b.close()
 sys.exit(0)

hand_checks=r"""() => {
 const fingers=yard.api.fingers,solve=fingers.solver(),out={};
 const check=(name,b)=>{if(!b)throw Error('Hand Butter · '+name);out[name]=true};
 const f=Array.from({length:21},()=>({x:.5,y:.5,z:0}));
 function at(i,x,y,z=0){f[i]={x,y,z}}
 at(0,.48,.81);at(5,.36,.53);at(9,.49,.5);at(17,.63,.56);
 at(4,.36,.42,.015);at(8,.33,.16);at(12,.49,.12);at(16,.6,.18);at(20,.74,.33);
 let now=0;
 const step=(count=1,k=3)=>{let d;for(let i=0;i<count;i++)d=solve(f,1.25,now+=40,k);return d};
 const a=step();
 check('thumbPlane',Math.abs(Math.hypot(...a.thumb.normal)-1)<1e-6&&a.thumb.depth!==0);
 check('open',!a.index.pinch&&!a.middle.cradled&&!a.ring.touch&&!a.pinky.touch);
 at(8,.36,.42);
 const b=step(4);
 check('index',b.index.pinch&&b.index.ray.x>0&&b.thumb.force>a.thumb.force);
 check('datum',Math.abs(b.thumb.datum[0]-.64)<1e-6);
 at(12,.37,.41);
 const c=step(5);
 check('cradle',c.middle.cradled&&c.middle.strength>.72);
 check('massWeight',step(1,.3).middle.strength<c.middle.strength);
 at(8,.33,.15);at(12,.49,.15);at(16,.37,.42);
 const d=step(5);
 check('ring',d.ring.touch&&!d.index.pinch&&!d.middle.cradled);
 check('shortRing',fingers.ringStep(181)===45);
 check('longRing',fingers.ringStep(480)===90);
 at(16,.61,.18);at(20,.36,.43);at(8,.35,.4);
 const e=step(5);
 check('passChord',e.pinky.touch&&fingers.pinkyVerb(e.pinky,true)==='pass');
 at(8,.33,.14);at(12,.37,.41);
 const g=step(5);
 check('mountChord',fingers.pinkyVerb(g.pinky,true)==='mount');
 at(12,.49,.15);
 check('discard',fingers.pinkyVerb(step(5).pinky,true)==='drop');
 at(20,.74,.33);
 const h=step();
 check('flick',h.pinky.flick&&fingers.pinkyVerb(h.pinky,true)==='shoot');
 check('release',!step(6).pinky.flick);
 check('noCamera',!fingers.active);
 return out
}
"""

with sync_playwright() as pw:
 b=start(pw);p=quick(b)
 def ev(js):
  return p.evaluate("()=>{const y=yard,{coop:c,federal:f,smasher:s,tether:t,mutant:u,parts:r,machines:m,api:a,shot:h,fire:o,herd:l,recycle:v}=y;const el=id=>document.getElementById(id),button=id=>el(id).click(),driver=m[1],stat=driver.mutant,update=()=>{y.advance(.1);y.draw(.05);y.dash.sync()};"+js+"}")
 def probe(label,js):
  try:
   res=ev(js);print(label,json.dumps(res)[:500],flush=True)
   if res[0]!=True:fail.append(label)
  except Exception as e:
   print('FAIL',label,str(e)[:360]);fail.append(label)
 fail=[]
 probe('practice',"""const door=t.held;el('playPass').dispatchEvent(new MouseEvent('click',{shiftKey:true}));update();let n=document.querySelectorAll('[data-catch]').length;
  button('playPass');const lease=f.lease(door);y.advance(5);update();return [n>0&&lease.owner==='press'&&s.made>=1&&s.available>=1,n,lease,s.made,s.available,f.lease(door)]""")
 probe('retrieve',"""const got=s.collect();update();const held=t.held;button('playMount');el('optionsBar').querySelector('.hot')?.click();return [!!held&&stat.count===1,got,held?.name,stat.count]""")
 probe('manual',"""y.reset();y.pick(4);const ok=c.signal('aim')&&c.signal('smash');y.advance(3);update();return [ok&&s.made===3&&s.direction===1&&s.available===3,ok,s.made,s.direction,s.available,v.blocks.filter(b=>b.pressID).map(b=>[b.mass,b.root.position.x,f.lease(b).owner])]""")
 probe('funnel',"""y.reset();y.pick(1);const q=v.fridges[0];q.root.position.copy(s.intake);update();const lease=f.lease(q);y.advance(4);return [lease.owner==='press'&&s.made>=3,lease,s.made]""")
 probe('pass truck',"""y.reset();a.practice();update();const door=t.held;const ok=h.pass(m[0]),lease=f.lease(door);y.advance(4);update();return [ok&&lease.owner==='flight'&&f.lease(door).owner==='rig:0',lease,f.lease(door),m[0].mutant.count]""")
 probe('momentum',"""y.reset();a.practice();const door=t.held;door.velocity.set(3,0,-2);h.drop();return [!t.held&&door.velocity.x===3&&f.lease(door).owner==='world',door.velocity.toArray()]""")
 probe('shoot',"""y.reset();a.practice();update();const q=t.held;h.shoot();update();const range=h.range,aim=h.active;h.shoot();const state=f.lease(q);y.advance(9);return [aim&&!t.held&&range>0&&state.owner==='flight',range,state,f.lease(q)]""")
 probe('craft',"""y.reset();y.pick(1);r.bench();update();const base=stat.totalMass,p=stat.power;const ok=u.mount('left',driver,r.doors[0])&&u.mount('right',driver,r.doors[1]);driver.v=14;u.step(.05);return [ok&&stat.totalMass>base&&p>stat.power&&stat.air>0&&stat.lift>0,base,stat.totalMass,p,stat.power,stat.lift,stat.air,stat.surfaces.length,stat.com,stat.inertia]""")
 probe('wheel',"""y.reset();y.pick(1);update();const q=r.spares.find(t=>t.wheelType==='Paddle');q.root.position.copy(driver.root.position);const initial=[stat.steerTorque,stat.camber,stat.friction];r.fit();return [!!stat.camber,initial,[stat.steerTorque,stat.camber,stat.friction]]""")
 probe('cold',"""y.reset();y.pick(1);update();stat.heat=.7;driver.v=13;u.step(.4);const ambient=stat.heat;const ok=u.mount('top',driver,v.fridges[2]);stat.heat=.7;u.step(.4);return [ok&&stat.cooling===1&&stat.heat<ambient,ambient,stat.heat,stat.cooling]""")
 probe('fauna',"""y.reset();y.pick(1);a.critter.enter('Dog');const q=l.targets().find(q=>q.name==='Dog'),b=v.fridges[0];const ok=a.critter.mount(b,q)&&a.critter.mount(r.doors[0],q);update();const z=[q.mutant.cooling,q.loads.length,f.lease(b).owner];a.critter.undo(q);a.critter.undo(q);return [!!ok&&z[1]===2&&!q.loads.length,z]""")
 probe('fire',"""y.reset();y.pick(1);o.enter();o.ignite();y.advance(.2);return [o.heatAt(20,59)>0&&o.heatAt(20,52)===0,o.heatAt(20,59),o.heatAt(20,52),o.records.length]""")
 probe('reset',"""y.reset();y.pick(1);update();return [f.changes(true).length===0&&m.every(m=>m.mutant.count===0),f.changes(true).length]""")
 probe("Tide", """y.reset();a.bet.enter();update();const snaps=[a.bet.snapshot()];const tip=m[2].tip.getWorldPosition(m[2].root.position.clone()).toArray();
 for(let i=0;i<3;i++){
   button('dockAction');update();if(t.held?.wallIndex==null)return [false,'no iron',i,t.held?.name,el('dockAction').outerHTML,snaps];
   button('playPass');y.advance(3.6);update();snaps.push(a.bet.snapshot())
 }
 const success=a.bet.done&&s.made===12; y.advance(8);update(); y.reset(); a.bet.enter();update();
 return [success&&a.bet.broken===0&&a.bet.forged===0,tip,snaps,a.bet.snapshot()]""")
 print('hands',p.evaluate(hand_checks))
 print('FAILURES',fail,flush=True);b.close()
 if fail:sys.exit(1)

with sync_playwright() as pw:
 b=start(pw);p=quick(b);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def tap(what):
  x,y=p.evaluate("""what=>{const box=document.querySelector(what).getBoundingClientRect();return [box.x+box.width/2,box.y+box.height/2]}""",what)
  print(what,round(x),round(y),p.evaluate("a=>document.elementFromPoint(...a).closest('button')?.id",[x,y]))
  p.touchscreen.tap(x,y)
  p.evaluate("yard.draw(.01);yard.dash.sync()")
 tap('#playPass')
 assert p.evaluate("yard.smasher.count===1")
 p.evaluate("yard.advance(5);yard.dash.sync()");tap('#dockAction');tap('#playMount');tap('#optionsBar .hot')
 assert p.evaluate("yard.mutant.stats.count===1")
 p.evaluate("yard.api.practice()");tap('#playDrop');assert p.evaluate("!yard.tether.held")
 p.evaluate("yard.reset();yard.api.practice()");tap('#playShoot');assert p.evaluate("yard.shot.active");tap('#playShoot');assert p.evaluate("!yard.tether.held")
 tap('#fleet');tap('#groups button:nth-child(5)')
 assert p.evaluate("yard.smasher.operator")
 tap('#pressAim');tap('#dockPress');assert p.evaluate('yard.smasher.direction===1 && yard.smasher.busy')
 p.evaluate("yard.advance(3);yard.dash.sync()");tap('#pressLeave')
 p.set_viewport_size({'width':1280,'height':720})
 p.mouse.move(300,300);p.evaluate("yard.reset();yard.api.practice();yard.draw(.02)")
 p.keyboard.press('2');assert p.evaluate('yard.smasher.count===1')
 p.evaluate("yard.reset();yard.api.practice();yard.draw(.02)")
 p.keyboard.press("4");p.evaluate("yard.draw(.02)");p.keyboard.press("4");assert p.evaluate("!yard.tether.held")
 print("mouse mode",p.evaluate("document.body.classList.contains('mouseInput')"),"errors",errors)
 assert not errors
 b.close()

with sync_playwright() as pw:
 b=start(pw);ctx=b.new_context(viewport=dict(width=390,height=844),has_touch=True)
 base='https://hartswf0.github.io/make-photo/fare-enough/lab/mega-fare-lab/up-back-cerebro/bucket-bet.html'
 ctx.route("**/*",lambda route:route.fulfill(path="bucket-bet.html",content_type="text/html") if route.request.url.startswith(base) else route.abort())
 ctx.add_init_script("window.requestAnimationFrame=fn=>{window.fn=fn;return 42}")
 if '--relay' not in sys.argv:
  ctx.route_web_socket('**',lambda ws: None)
 else:
  # Local MQTT routing only. Exercise browser relay with direct transports unavailable.
  frames=[]
  inbox={}
  def broker(ws):
   if 'mqtt' not in ws.url:return
   def route(packet):
    if packet[0]==16:ws.send(bytes([32,2,0,0]))
    if packet[0]==130:
     inbox[(ws.url,packet[6:-1])]=ws
     ws.send(bytes([144,3,0,1,0]))
    if packet[0]==48:
     i=1
     while packet[i]&128:i+=1
     i+=1
     topic=packet[i+2:i+2+packet[i+1]]
     frames.append(len(packet))
     dest=inbox.get((ws.url,topic))
     if dest:dest.send(packet)
   ws.on_message(route)
  ctx.add_init_script('delete window.BroadcastChannel; delete window.RTCPeerConnection')
  ctx.route_web_socket('**',broker)
 errors=[]
 def opened(url):
  p=ctx.new_page()
  p.on("pageerror",lambda exc: (print("ERROR",exc,exc.stack[:400]),errors.append(exc)))
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('!!window.yard',polling=100,timeout=30000)
  p.evaluate('yard.renderer.render=()=>{};yard.advance(.1);yard.draw(.04);yard.dash.sync()')
  return p
 def wait(p,cond):p.wait_for_function(cond,timeout=15000,polling=50)
 def click(p,id):p.evaluate("document.getElementById('"+id+"').click()")
 d=opened(base+'?rig=dig')
 click(d,'dockAction')
 click(d,'pairBtn');click(d,'pairDriver')
 url=d.evaluate('yard.net.url');assert '?room=' in url and 'seat=smash' in url
 print("QR ready",d.evaluate("document.querySelector('#pairQR').innerHTML.length"))
 s=opened(url)
 wait(d,"yard.coop.linked");wait(s,"yard.coop.linked")
 def send(dt=0):
  d.evaluate("dt=>{yard.advance(dt);yard.coop.frame(performance.now()+(window.i=(window.i||0)+250));yard.dash.sync()}",dt)
 send();wait(s,"yard.replica.ready")
 print('both connected',d.evaluate('[yard.coop.seat,yard.net.status]'),s.evaluate('[yard.coop.seat,yard.net.status,yard.smasher.operator]'))
 if '--relay' in sys.argv:assert d.evaluate('yard.net.transport')=='Relay' and len(frames)>0
 uid=d.evaluate("yard.federal.id(yard.tether.held)")
 wait(s,"yard.federal.remote(%s)==='rig:2'"%uid)
 click(d,'playPass');send(1.2)
 wait(s,"yard.smasher.count===1 && yard.federal.remote(%s)==='press'"%uid)
 click(s,'pressAim');wait(d,'yard.smasher.direction===1');wait(s,'!yard.coop.waiting&&yard.smasher.direction===1')
 click(s,'dockPress');wait(d,'yard.smasher.busy');wait(s,'!yard.coop.waiting')
 send(5);wait(s,'yard.smasher.available>0&&yard.federal.remote(%s)==="rack"'%uid)
 print('operator smashed and ejected',s.evaluate('[yard.smasher.made,yard.smasher.direction,yard.smasher.available]'))
 assert s.evaluate('yard.api.bet.forged===1')
 d.evaluate('yard.smasher.collect()');send(.1)
 print("collected",d.evaluate("yard.tether.held?.name"))
 assert d.evaluate("!!yard.tether.held")
 s.evaluate("yard.coop.finish()");wait(d,'!yard.coop.linked && yard.smasher.auto')
 print('unmanned restored',not errors)
 assert not errors
 b.close()
