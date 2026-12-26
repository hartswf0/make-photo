"""Play all sixty sets with synthetic continuous speech events and a local TTS spy."""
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
 window.spoken=[];window.haveVoice=true;window.starts=0;
 Object.defineProperty(window,'speechSynthesis',{value:{
   getVoices:()=>haveVoice?[{localService:true,lang:'en-US'}]:[],
   speak(u){window.current=u;spoken.push(u.text)},cancel(){window.current=null}
 }});
 window.SpeechSynthesisUtterance=class{ constructor(text){this.text=text} };
 window.SpeechRecognition=class {
  start(){window.starts++;this.results=[];window.rec=this;this.onstart()}
  stop(){this.stopping=true}
  abort(){this.stopped=true;this.onend()}
  send(transcript,final=true){
    const i=this.results.length-(this.results.at(-1)?.isFinal===false?1:0);
    this.results[i]={0:{transcript},isFinal:final};
    this.onresult({resultIndex:i,results:this.results})
  }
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
  window.lose=()=>{rush.begin();rush.turn.left=.06;run(4)};
  run(3)
 }""")
 def shot(name):
  if os.getenv('SHOTS'):t.screenshot(path=os.environ['SHOTS']+name+'.jpg')
 assert ev("!window.rec&&director.open")
 t.locator('#nick').fill('Sam, Lee')
 t.locator('#roll').click()
 ev("$('skip').click();run(6,true);rush.begin()")
 assert not any('heat20' in r or 'talk20.mp3' in r for r in requests)
 t.locator('#mic').tap()
 assert ev("backchat.enabled&&rec.continuous&&rec.interimResults&&rec.lang==='en-US'")
 t.wait_for_function("performance.getEntriesByType('resource').some(e=>e.name.includes('talk20.mp3'))",polling=150,timeout=50000)
 ev("window.before=rush.turn.left;run(9);window.firstRec=rec")
 assert ev("rush.turn.left<before-.5&&rec===firstRec&&!rec.stopped")
 dev=t.context.new_cdp_session(t)
 def touch(kind,pt=None):
  dev.send('Input.dispatchTouchEvent',{'timestamp':1725000000+ev('clock')/1000,'type':'touch'+kind,'touchPoints':[{'x':pt[0],'y':pt[1]}] if pt else []})
 a,z=ev("()=>{const g=stage.plan(A.handles[0][0],0);return [g.from,g.to]}")
 touch('Start',a)
 ev("run(1);rec.send('This is too easy',false);run(1)")
 assert ev("finger?.grab&&audience.state.talk.id===2&&!backchat.caption")
 ev("rec.send('This is too easy, even',false);rec.send('This is too easy, even for a lobster!');run(1,true)")
 shot("live")
 assert ev("lines.filter(l=>l[0]==='reply').length===1&&backchat.caption==='“This is too easy, even for a lobster!”'")
 for i in range(1,5):
  touch('Move',[x+(y-x)*i/4 for x,y in zip(a,z)])
  ev('run(1)')
 print('held',ev('[finger?.grab?.name,finger?.grab?.value,A.step,A.grip,A.trouble,raw]'),a,z)
 touch('End')
 print('drag',ev('[A.step,A.grip,starts,rec===firstRec,rush.turn.left]'))
 assert ev("run(6);A.step===1&&rec===firstRec&&starts===1")
 ev("rec.send('oh well');run(3);start(31);run(5);lose();run(6,true)")
 shot('quote')
 assert ev("spoken.at(-1)==='Sam said, “This is too easy, even for a lobster!”'&&rush.turn.quoting&&rec.stopped")
 ev("current.onend();run(75,true)")
 shot('pass')
 assert ev("party.waiting&&rush.turn.sceneJoke.line==='relay/2'&&backchat.enabled")
 ev("window.old=rec;party.next();run(4);old.send('sorry')")
 assert ev("director.who().name==='Lee'&&rec!==old&&!backchat.caption&&backchat.enabled")
 ev("rec.send('That ref is cheating',false);lose()")
 assert ev("rec.stopping&&!rec.stopped")
 ev("rec.send('That ref is cheating again');run(2)")
 assert ev("rush.turn.sceneJoke.line==='relay/5'&&spoken.at(-1).includes('That ref is cheating again')")
 ev("current.onend();run(80);party.next();run(5)")
 print("Return",ev("[director.who().name,audience.state.talk.id,spoken.slice(-5)]"))
 assert ev("audience.state.talk.kind==='remembered'&&audience.state.talk.id===25&&!backchat.caption")
 ev("window.old=rec;rec.onend()")
 t.wait_for_function("rec!==old",polling=100)
 ev("rec.send('you are a fucking fraud');run(2)")
 assert ev("backchat.caption==='“you are a **** fraud”'")
 ev("audience.mode(true);run(28);rec.send('fuck off, little bricks');run(2)")
 assert ev("audience.state.talk.id===20&&backchat.caption.includes('fuck off')")
 ev("audience.mode(false);run(2)")
 assert ev("!backchat.caption.includes('fuck')&&clicks.booth('reply',20)===0")
 ev("window.old=rec;$('mic').click();run(3);old.send('late trash')")
 assert ev("!backchat.enabled&&old.stopped&&!backchat.caption.includes('late')")
 ev("window.saved=SpeechRecognition;window.webkitSpeechRecognition=window.SpeechRecognition=null;$('mic').click()")
 assert ev("!$('retort').hidden&&backchat.typing")
 t.locator('#retort').fill('Sorry for dropping you')
 t.locator('#retort').press('Enter')
 assert ev("!backchat.typing&&backchat.caption==='“Sorry for dropping you”'")
 ev("window.SpeechRecognition=saved;$('mic').click();rec.onerror({error:'not-allowed'})")
 assert ev("!backchat.enabled")
 ev("$('endMic').click();party.restart();start(1);run(5);$('mic').click();movie();run(4)")
 assert ev("rec.stopped&&$('mic').hidden&&!backchat.caption")
 ev("movie();run(5)")
 cases=['you suck','get the hell off my lawn','that was easy','my bad','love you','rigged','help me','bring it','I quit','the phone','ugly','chicken','shut up','crab','I promise','hello','indigo carousel']
 for i in range(1,61):
  if i%10==1:print('Scene',i)
  n=(i-1)%len(cases)
  result=ev("""([i,text])=>{
    party.restart();start(i,0);run(4);rush.begin();
    if(!backchat.enabled||rec.stopped)throw Error('mic '+i);
    const input='Round '+i+' '+text;
    rec.send(input,false);rec.send(input);run(3);
    const {bank,id,kind,j}=audience.state.talk;
    if(!A.cast[j]||!A.cast.every(f=>f.attitude.observed===kind))throw Error('cast '+i);
    lose();const cb=rush.turn.sceneJoke.line;
    if(!spoken.at(-1).includes('Round '+i+' '))throw Error('quote '+i+' '+spoken.at(-1));
    current.onend();run(68);
    if(!party.waiting||!rec.stopped)throw Error('pass '+i);
    party.next();run(3);
    if(rec.stopped||backchat.caption||backchat.passLine())throw Error('wrong seat '+i);
    return [bank,id,cb]
  }""",[i,cases[n]])
  expected=n if n<16 else 17
  relay=7 if n==0 or n==13 and i!=1 else 18 if n==16 else n
  assert result==['reply',expected,'relay/'+str(relay)],(i,result)
 ev("rec.send('I promise to catch you');run(2);audience.state.m.throws++;rec.send('I never lose');lose()")
 assert ev("spoken.at(-1).includes('promise to catch you')")
 ev("run(115);party.next();run(4)")
 assert ev("!party.waiting&&!backchat.caption")
 ev("haveVoice=false;rec.send('I never miss on a Tuesday');lose();run(74)")
 assert ev("party.waiting&&backchat.caption==='“I never miss on a Tuesday”'&&rush.turn.sceneJoke.line==='relay/2'")
 assert ev("!JSON.stringify(localStorage).includes('Tuesday')")
 assert not errors,errors
 print('60 replies, quotes and handoffs. Live drag, restart, seat changes, opt-out, fallback and mute filters passed.')
 b.close()
