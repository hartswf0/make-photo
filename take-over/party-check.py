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
 assert ev('party.active()&&!rush.run')
 shot('open')
 pull();pull()
 assert ev('party.score===1&&party.record===1&&rush.turn.won')
 shot('win')
 ev("run(46)")
 print('kept',ev('[A.i,rush.turn.duration,party.seat,rush.run,party.score]'))
 assert ev('A.i===31&&party.seat===1&&rush.run')
 for i in range(3):
  pull(True)
  if i<2:ev('run(11)')
 assert ev('A.finish===false&&rush.turn.bad===3')
 ev("()=>{for(let i=0;i<65&&!party.waiting;i++)run(1)}")
 touch('Start',[193,499]);touch('End')
 assert ev('party.waiting')
 print('transfer',ev('[A.i,party.waiting,rush.run,party.score,party.record,party.seat]'))
 assert ev('party.waiting&&!rush.run')
 shot('pass')
 ev('run(600)')
 assert ev('A.i===31&&party.waiting')
 touch('Start',[190,299]);touch('Move',[270,432]);touch('End')
 ev('run(10)')
 assert ev('party.waiting')
 touch('Start',[190,455]);touch('End');ev('run(4)')
 print('fresh turn',ev('[A.i,party.seat,party.score,party.record,rush.turn.left,rush.run]'))
 assert ev('A.i===2&&party.seat===2&&party.score===0&&party.record===1&&rush.turn.left>10&&rush.run')
 shot('next')
 ev('run(210,true)')
 assert ev('party.waiting&&A.i===2&&party.seat===2&&!rush.run')
 shot('lost')
 touch('Start',[160,425]);touch('End');ev('run(4)')
 assert ev('A.i===32&&party.seat===3&&party.record===1')
 print('timeout passed')
 count=0
 for i in range(60):
  ev('run(4)')
  n=ev('A.i')
  for j in range(ev('A.steps.length')):
   pull()
   assert ev('A.step')==j+1,(n,j,ev('[A.step,A.grip,A.held]'))
   count+=1
  assert ev('rush.turn.won'),n
  ev('run(16)')
  if i%10==0:print(i,count,ev('[rush.turn.duration,party.seat,party.score]'))
  ev("()=>{for(let i=0,n=A.i;i<45&&A.i===n;i++)run(1)}")
 print('All',count,ev('[A.i,party.seat,party.score,party.record]'),errors)
 assert not errors and ev('A.i===32&&party.score===60&&party.seat===3&&party.record===60')
 # Exercise each scene as the end of a turn, including the B30 to A01 wrap.
 for i in range(60):
  scene=ev("A.i")
  ev('run(4);rush.begin();rush.turn.left=.16;run(68)')
  assert ev("party.waiting&&!rush.run"),scene
  touch('Start',[193,526]);touch('End')
  assert ev("!party.waiting&&rush.run&&party.score===0&&party.record===60")
  assert ev("A.i")== (scene+30 if scene<=30 else 1+scene%30)
 assert ev("party.seat===63&&A.i===32") and not errors
 print('All 60 timeout handoffs passed')
 b.close()
