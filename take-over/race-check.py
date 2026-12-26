from playwright.sync_api import sync_playwright
import os
url=os.getenv('GAME_URL','http://127.0.0.1:8000/take-over/?solo')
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

 print('before input',ev('run(160);[A.i,A.step,rush.run,stage.physics.story.received]'))
 for i in range(3):
  pull(True)
  if i<2:ev('run(15)')
  print('miss',i,ev('[rush.turn.bad,A.finish,rush.events.slice(-2)]'))
 assert ev('A.finish===false&&rush.turn.bad===3')
 # Speech uses the audio clock, which may lag the accelerated frame clock.
 ev("()=>{for(let i=0;i<65&&A.i===1;i++)run(1)}")
 print('advance',ev('[A.i,rush.run]'))
 assert ev('A.i===31')
 print('timeouts',ev('run(400);[A.i,rush.run,rush.events.slice(-9)]'))
 assert ev('A.i===32&&!rush.run')
 ev("start(1);run(6)")
 count=0
 for i in range(60):
  ev('run(4)')
  n=ev('A.i')
  assert n==1+i//2+(i%2)*30,(n,i)
  for j in range(ev('A.steps.length')):
   pull()
   assert ev('A.step')==j+1,(n,j,ev('[A.step,A.grip,A.held]'))
   count+=1
  assert ev('rush.turn.won'),n
  ev('run(16)')
  if i%10==0:print(i,count,ev('[rush.turn.duration,rush.streak]'))
  ev("()=>{for(let i=0,n=A.i;i<60&&A.i===n;i++)run(1)}")
 print('All',count,ev('[A.i,rush.streak]'),errors)
 assert not errors and ev('A.i===1&&rush.streak===60')
 ev('rush.swap();run(160)')
 assert ev('!rush.run&&rush.free&&A.finish===null')
 b.close()
