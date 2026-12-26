from playwright.sync_api import sync_playwright
import os
url=os.getenv('GAME_URL','http://127.0.0.1:8000/take-over/?party')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--mute-audio','--disable-extensions','--disable-background-networking','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 t=b.new_page(viewport={'width':393,'height':812},has_touch=True,is_mobile=True)
 t.on('pageerror',lambda e:print('ERROR',e))
 t.on('console',lambda m:print(m.text[:220]) if m.type=='error' else None)
 t.add_init_script("window.requestAnimationFrame=fn=>(window.cb=fn,1);")
 gets=[]
 t.on("request",lambda req:gets.append(req.url))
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
  dev.send('Input.dispatchTouchEvent',{'timestamp':1725000000+ev('window.clock')/1000,'type':'touch'+k,'touchPoints':[{'x':pt[0],'y':pt[1]}] if pt else []})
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
  if "screens" in __import__("sys").argv:
   ev('run(1,true)')
   t.screenshot(path=name+'.jpg')
 assert ev("director.open&&!audience.spicy&&clicks.booth('hot',1)===0")
 assert not any('spicy19.mp3' in url for url in gets)
 t.locator('#nick').fill('Sam, Lee')
 t.locator('#pepper').click()
 assert ev("audience.spicy&&$('pepper').getAttribute('aria-pressed')==='true'")
 t.wait_for_function("performance.getEntriesByType('resource').some(e=>e.name.includes('spicy19.mp3'))",polling=100)
 shot('lobby')
 t.locator('#roll').click()
 ev("$('skip').click();run(5,true)")
 assert ev("director.who().name==='Sam'&&audience.spicy")
 ev("window.lines=[];window.orig=clicks.booth;clicks.booth=(...args)=>{lines.push(args.slice(0,2));return orig(...args)}")
 # Hold and perform three lateral strokes on a movable brick, then repeat.
 a,b0,name=info()
 touch('Start',a);ev("run(24)")
 print('held',ev("[finger.grab?.name,audience.state.events]"))
 left=ev('rush.turn.left')
 for dx in (43,-43,43):
  touch('Move',[a[0]+dx,a[1]]);ev("run(2)")
 print('wiggle',ev('[audience.state.track,audience.state.answered,rush.turn.left,flair.events]'))
 assert ev("audience.state.answered&&rush.turn.left")>left+1
 assert ev("flair.events.filter(h=>h.id==='bluff').length===1")
 shot('bluff')
 for dx in (-43,43,-43):
  touch('Move',[a[0]+dx,a[1]]);ev("run(2)")
 touch('End')
 assert ev("flair.events.filter(h=>h.id==='bluff').length===1")
 print('Bluff paid once',ev('[flair.total,audience.state.events]'))
 ev("start(1,0);run(5,true)")
 xy=ev("()=>{const f=stage.silhouettes().find(f=>f.face.startsWith('mask'));return [f.x,f.y]}")
 touch('Start',xy);ev("run(6)");touch('Move',[189,305]);touch('End')
 ev("run(5);rush.turn.left=.1;run(16)")
 print('Spicy throw',ev("[audience.state.m,rush.turn.sceneJoke,lines]"))
 assert ev("audience.state.m.throws>0&&rush.turn.sceneJoke.line.startsWith('hot')")
 shot('roast')
 ev('run(95);party.next();run(6)')
 assert ev("director.who().name==='Lee'&&audience.state.m.throws===0")
 ev("rush.turn.left=.12;run(93);party.next();run(8)")
 assert ev("director.who().name==='Sam'&&audience.state.returning&&audience.state.m.throws>0")
 assert ev("audience.state.events.some(e=>e[1]==='wary')")
 print('Remembered returning player',ev("audience.state.events"))
 ev("$('job').click();$('heatBtn').click()")
 assert ev("!audience.spicy&&clicks.booth('hotAlly',1)===0")
 # Drive the head position signal through the same gesture path as tracking.
 ev("""party.restart();start(1,0);run(5);rush.begin();rush.miss('release');
 profile='head';neutral();center={x:.5,y:.5,w:.14};
 for(const x of [.5,.68,.31,.68]){
  for(let i=0;i<4;i++)results({time:performance.now(),face:{x,y:.5,w:.14,ratio:1}});
  lastGood=clock+2000;run(2)
 }""")
 assert ev("audience.state.answered&&flair.total===75")
 ev("cancelCam();party.restart();start(1,0);run(5);movie();run(5)")
 assert ev("watch&&!audience.state&&!flair.total")
 ev("movie();run(2)")
 assert ev("!watch&&!!audience.state")
 # Idle, attention, mishap, rescue. Check every enrolled actor.
 stats=ev("""()=>{
  let cast=0,heads=0;
  for(let i=1;i<=60;i++){
   party.restart();start(i,0);run(4);
   audience.track(16,210,'mouse');run(4);
   const first=A.cast.map(f=>f.attitude.yaw);
   audience.track(W-16,260,'mouse');run(5);
   if(!A.cast.every((f,j)=>f.attitude.weight>.5&&f.attitude.yaw>first[j]))throw Error('gaze '+i);
   cast+=A.cast.length;heads+=stage.prints.filter(p=>!p.tile).length;
   rush.begin();playTrick([2,null,1]);run(7);
   if(!A.cast.every(f=>f.attitude.observed==='danger'))throw Error('alarm '+i);
   playTrick([4,1]);run(10);
   if(!A.cast.every(f=>f.attitude.observed==='gentle')||audience.state.m.kindness!==1)throw Error('rescue '+i)
  }
  return [cast,heads]
 }""")
 print('60 ensembles passed',stats,errors)
 assert not errors
 b.close()
