"""Exercise the live game with synthetic browser recognition events. No microphone needed."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 opts={}
 if os.getenv('GAME_URL','').startswith('https') and os.getenv('HTTPS_PROXY'):
  opts['proxy']={'server':os.environ['HTTPS_PROXY']}
 b=p.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--mute-audio','--disable-http2','--use-angle=swiftshader','--enable-unsafe-swiftshader'],**opts)
 t=b.new_page(ignore_https_errors=bool(opts),viewport={'width':393,'height':812},has_touch=True,is_mobile=True)
 errors=[];requests=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.on("request",lambda r:requests.append(r.url))
 t.add_init_script("""window.requestAnimationFrame=fn=>(window.cb=fn,1);
 window.SpeechRecognition=class {
  start(){ window.rec=this;this.onstart() }
  abort(){this.stopped=true;this.onend()}
  send(transcript,final=true){this.onresult({resultIndex:0,results:[{0:{transcript},isFinal:final}]})}
 }""")
 t.goto(os.getenv('GAME_URL','http://localhost:8000/take-over/?party'),timeout=125000,wait_until='domcontentloaded')
 t.wait_for_function("typeof A!=='undefined'&&!!A",polling=150,timeout=60000)
 ev=t.evaluate
 ev("""()=>{
  window.clock=1000;
  const render=stage.renderer.render.bind(stage.renderer);
  stage.renderer.render=(s,c)=>{s.updateMatrixWorld();c.updateMatrixWorld();if(window.picture)render(s,c)};
  window.run=(n,paint=false)=>{for(let j=0;j<n;j++){window.picture=paint&&j===n-1;cb(clock+=85)}};
  window.lines=[];const original=clicks.booth;
  clicks.booth=(...args)=>{lines.push(args.slice(0,2));return original(...args)};
  window.sayIt=text=>{$('mic').click();rec.send(text);run(3)};
  window.lose=()=>{rush.begin();rush.turn.left=.06;run(4)};
  run(3)
 }""")
 def shot(name):
  if os.getenv('SHOTS'): t.screenshot(path=os.environ['SHOTS']+name+'.jpg')
 assert ev("!window.rec&&director.open")
 t.locator('#nick').fill('Sam, Lee')
 t.locator('#roll').click()
 ev("$('skip').click();run(6,true);rush.begin()")
 shot('start')
 assert not any('heat20' in r or 'talk20.mp3' in r for r in requests)
 t.locator('#mic').tap()
 shot('listen')
 assert ev("backchat.active&&!rec.continuous&&rec.lang==='en-US'")
 ev("window.before=rush.turn.left;rec.send('too',false);run(50)")
 assert ev("backchat.active&&rush.turn.left===before&&!backchat.passLine()")
 t.wait_for_function("performance.getEntriesByType('resource').some(e=>e.name.includes('talk20.mp3'))",polling=150,timeout=45000)
 ev("rec.send('This is way too easy!');run(5,true)")
 print('Brag',ev('[audience.state.talk,backchat.caption,lines.at(-1),clicks.remaining()]'))
 shot('answer')
 assert ev("!backchat.active&&rec.stopped&&audience.state.talk.id===2&&audience.state.offered&&backchat.caption==='“too easy”'")
 assert not any('heat20' in r for r in requests)
 ev("start(31);run(7);lose()")
 assert ev("rush.turn.sceneJoke.line==='relay/2'")
 ev("run(78,true)")
 shot('pass')
 assert ev("party.waiting&&backchat.caption==='“too easy”'")
 ev("party.next();run(4);rec.send('sorry')")
 assert ev("director.who().name==='Lee'&&!backchat.caption&&!backchat.passLine()")
 ev("sayIt('you CHEATED');lose()")
 assert ev("rush.turn.sceneJoke.line==='relay/5'")
 ev("run(85);party.next();run(5)")
 print('Returning',ev("[director.who().name,audience.state.talk]"))
 assert ev("audience.state.talk.kind==='remembered'&&audience.state.talk.id===25&&!backchat.caption")
 ev("audience.mode(true);sayIt('fuck you');run(2)")
 assert ev("audience.state.talk.id===20&&backchat.passLine()[1]===20")
 ev("audience.mode(false)")
 assert ev("!backchat.caption&&backchat.passLine()[1]===1&&clicks.booth('reply',20)===0")
 ev("$('mic').click();rec.onerror({error:'not-allowed'})")
 shot('type')
 assert ev("!$('retort').hidden")
 t.locator('#retort').fill('Sorry')
 t.locator('#retort').press('Enter')
 assert ev("!backchat.active&&audience.state.talk.id===3")
 ev("$('mic').click();start(1);rec.send('ugly');run(3)")
 assert ev("!backchat.active&&backchat.passLine()[1]===3")
 ev("window.saved=SpeechRecognition;window.webkitSpeechRecognition=window.SpeechRecognition=null;$('mic').click()")
 assert ev("!$('retort').hidden")
 ev("$('endMic').click();window.SpeechRecognition=saved;party.restart();start(1);movie();run(5)")
 assert ev("$('mic').hidden&&!backchat.caption")
 ev("movie();run(3)")
 cases=['you suck','fuck off','that was easy','my bad','love you','rigged','help me','bring it','I quit','the phone','ugly','chicken','shut up','crab','I promise','hello','indigo carousel']
 ev("if(!clicks.audible)clicks.toggle()")
 for i in range(1,61):
  if i%5==1:print('Scene',i)
  n=(i-1)%len(cases)
  result=ev("""([i,text])=>{
    party.restart();start(i,0);run(4);rush.begin();sayIt(text);
    const {bank,id,kind,j}=audience.state.talk;
    if(!A.cast[j]||!A.cast.every(f=>f.attitude.observed===kind))throw Error('cast '+i);
    lose();const cb=rush.turn.sceneJoke.line;
    run(66);
    if(!party.waiting)throw Error('pass '+i);
    party.next();run(3);
    if(backchat.caption||backchat.passLine())throw Error('wrong seat '+i);
    return [bank,id,cb]
  }""",[i,cases[n]])
  expected=n if n<16 else 17
  relay=7 if n==0 or n==13 and i!=1 else 18 if n==16 else n
  assert result==['reply',expected,'relay/'+str(relay)],(i,result)
 assert not errors,errors
 print('60 replies, 60 callbacks and clean transfers. Cancel, permission denial, unsupported browser, typed fallback and opt-out passed.')
 b.close()
