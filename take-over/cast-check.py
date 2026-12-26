from playwright.sync_api import sync_playwright
import os
url=os.getenv('GAME_URL','http://127.0.0.1:8000/take-over/?party')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 t=b.new_page(viewport={'width':393,'height':812},has_touch=True,is_mobile=True)
 t.on('pageerror',lambda e:print('ERROR',e))
 t.on('console',lambda m:print(m.text[:220]) if m.type=='error' else None)
 t.add_init_script("window.requestAnimationFrame=fn=>(window.cb=fn,1);")
 # Exercise the name queue without using a system voice in CI.
 t.add_init_script("""window.said=[];
 Object.defineProperty(window,'speechSynthesis',{value:{
 getVoices:()=>[{lang:'en-US',localService:true}],speak:o=>said.push(o.text),cancel(){}}});
 window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}""")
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



 assert ev('director.open')
 t.locator('#nick').fill('Pat, Jo, Kiki, Pat')
 t.locator('#nick').press('Enter')
 assert ev("director.players[3].name==='Pat 2'")
 t.locator('#names button').last.click()
 t.locator('#roll').click()
 t.wait_for_function("$('intro').currentTime>.1",timeout=12000,polling=100)
 assert ev('director.rolling&&!rush.run')
 t.touchscreen.tap(166,255)
 ev('run(5,true)')
 assert ev('!director.open&&said[0]==="Pat!"')
 pull();pull()
 ev('run(51)')
 assert ev('director.who().best===1')
 for k in range(10):
  assert ev('director.who().name')==['Pat','Jo','Kiki'][k%3]
  if k==0:
   for j in range(3):
    pull(True)
    if j<2:ev('run(12)')
  else:
   ev('rush.turn.left=.12;run(2)')
  ev('run(13);run(1,true)')
  roast=ev('rush.turn.sceneJoke')
  assert roast['heat']==k//3 and roast['reason']==('miss' if k==0 else 'time'),roast
  assert ev('said.at(-1)===director.who().name+"!"')
  ev('run(64)')
  assert ev('party.waiting&&said.at(-1)===director.who(1).name+"!"')
  touch('Start',[179,520]);touch('End');ev('run(5)')
 assert not errors and ev('party.seat===11&&said.length===21&&director.leader.name==="Pat"')
 print('Intro, ten named handoffs and four tiers passed')
 b.close()
