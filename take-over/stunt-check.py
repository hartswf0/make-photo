from playwright.sync_api import sync_playwright
import os
url=os.getenv('GAME_URL','http://127.0.0.1:8000/take-over/?party&quick')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 t=b.new_page(viewport={'width':393,'height':812},has_touch=True,is_mobile=True)
 t.on('pageerror',lambda e:print('ERROR',e))
 t.on('console',lambda m:print(m.text[:220]) if m.type=='error' else None)
 t.add_init_script("window.requestAnimationFrame=fn=>(window.cb=fn,1);")
 t.goto(url,timeout=60000)
 t.wait_for_function("typeof A!=='undefined'&&!!A",polling=200,timeout=25000)
 ev=t.evaluate;dev=t.context.new_cdp_session(t)
 t.on('pageerror',lambda e:errors.append(str(e)))
 errors=[]
 ev("""()=>{
  window.clock=1000;
  const render=stage.renderer.render.bind(stage.renderer);
  stage.renderer.render=(s,c)=>{s.updateMatrixWorld();c.updateMatrixWorld();if(window.picture)render(s,c)};
  window.run=(n,paint=false)=>{for(let j=0;j<n;j++){window.picture=paint&&j===n-1;cb(clock+=85)}return [A.i,A.t,A.step,A.finish,watch]};
  run(3)
 }""")
 def touch(k,pt=None):
  dev.send('Input.dispatchTouchEvent',{'type':'touch'+k,'touchPoints':[{'x':pt[0],'y':pt[1]}] if pt else []})
 def info():
  return ev("""()=>{let g=stage.plan(A.handles[A.step][0],A.step);return [g.from,g.spin?[g.from[0]+(g.from[0]>196?-130:130),g.from[1]]:g.to,g.name]}""")
 def pull(bad=False):
  a,b,name=info()
  touch('Start',a);ev('run(1)')
  key=ev('finger?.grab?.name')
  if key!=name:raise Exception(('wrong piece',key,name,a,b,ev('A.i')))
  for i in range(1,5):
   pt=[x+(y-x)*i/(10 if bad else 4) for x,y in zip(a,b)]
   touch('Move',pt); ev('run(1)')
  touch('End');ev('run(6)')


 def shot(name):
  if 'screens' in __import__('sys').argv:
   ev('run(1,true)')
   t.screenshot(path=name+'.jpg')
 def state():
  return ev("[A.i,A.step,A.finish,flair.total,flair.events.map(e=>e.id),flair.replaying,party.waiting]")
 assert ev("stage.prints.filter(p=>p.tile).length===2")
 pull();pull()
 print('touch',state())
 assert ev('flair.total===100')
 ev("""party.restart();start(1,0);run(4);profile='hand';manual=0;
 window.pinchTest=()=>{for(const ratio of [.8,.8,.2,.2])results({time:performance.now(),hand:{x:.83,ratio}});lastGood=clock+2000};
 pinchTest();run(7)""")
 print('pinch',state())
 assert ev("A.step===1&&flair.total===50")
 ev("""profile='head';neutral();center={x:.5,y:.5,w:.14};
 for(const y of [.5,.5,.5,.5,.59,.59,.59])results({time:performance.now(),face:{x:.656,y,w:.14,ratio:1}});
 lastGood=clock+2000;run(5)""")
 print('nod',state())
 assert ev('A.step===2&&flair.total===200')
 ev("cancelCam();party.restart();start(1,0);run(6);rush.begin();playTrick([2,null,1]);run(12);playTrick([4,1]);run(9)")
 print('rescue',state())
 assert ev('flair.total===125')
 ev('playTrick([2,null,1]);run(8);playTrick([4,1]);run(9);rush.turn.left=.16;run(17)')
 shot('stunt-crab')
 assert ev('flair.total===125')
 ev('for(let i=0;i<55&&!flair.replaying;i++)run(1)')
 print('replay',state())
 assert ev('flair.replaying&&flair.total===125')
 ts=ev('A.t')
 ev('run(8)')
 shot('stunt-replay')
 assert ev('A.t')==ts and ev('flair.total===125')
 ev('run(33);party.next();run(3)')
 assert ev('flair.total===0&&flair.record===125&&party.seat===2')
 ev('start(1,0);run(5,true)')
 xy=ev("()=>{const f=stage.silhouettes().find(f=>f.face.startsWith('mask'));return [f.x,f.y]}")
 touch('Start',xy);ev('run(6)');touch('Move',[189,305]);touch('End')
 ev('run(9)')
 print('toss',state())
 assert ev("flair.events.some(e=>e.id==='fly')") and not errors,errors
 # Inject existing mishap operations. This checks scoring and rescue,
 # independent of how the touch, actor or collision set them off.
 names=ev("""()=>{
  const names=[];
  for(let i=1;i<=60;i++){
   party.restart();start(i,0);run(3);rush.begin();
   playTrick([2,null,1]);run(7);
   if(flair.total!==75||!A.trouble)throw Error('secret '+i);
   names.push(flair.events[0].title);
   playTrick([4,1]);run(7);
   if(flair.total!==125||A.trouble)throw Error('rescue '+i)
  }
  return names
 }""")
 assert len(set(names))==60 and not errors,errors
 print('All 60 discovery and rescue pairs passed')
 b.close()
