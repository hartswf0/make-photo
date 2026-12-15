import {bank} from './sound/bank.js'
import {routes,encounter,clamp,wrap} from './encounter.js'
import {buildPlace,populate} from './places.js'
import {makeWagon} from './wagon.js'
import {shoot} from './lens.js'
import {mix,cameraRoll} from './audio.js'
const $=id=>document.getElementById(id), q=new URLSearchParams(location.search)
const zone=Object.hasOwn(routes,q.get('world'))?q.get('world'):'mars',r=routes[zone]
const seed=q.has('seed')?(+q.get('seed')>>>0):crypto.getRandomValues(new Uint32Array(1))[0]
const coarse=matchMedia('(pointer:coarse)').matches
$('cast').textContent=r.rider;$('strap').textContent=r.strap
$('location').textContent=r.name+'   /   '+r.to
$('directions').textContent=r.rider+' wants to reach the '+r.to.toLowerCase()+'. '+({
 mars:'Honk twice to stir up the dust. The windmill is on the left.',
 rail:'Watch the crossing lights. The yellow post is on the far bank.',
 yard:'Climb past the garage and keep right. Look for the silver trailer.'})[zone]
document.querySelector('[data-zone="'+zone+'"]').setAttribute('aria-current','page')
if(coarse||innerWidth<700)$('keyhelp').textContent='Hold Go to drive. Tap Ask to start talking.'
const audio=mix(r),canvas=$('picture'),rec=cameraRoll(canvas,audio)
const T=window.THREE,renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
// Low frame rates below are detected from actual render timings.
const scene=new T.Scene(),sky=new T.Color(zone==='yard'?0xc4ccd0:zone==='rail'?0xffd8a1:0xf3cba6)
scene.background=sky.clone()
const fog=zone==='yard'?.0125:zone==='rail'?.0013:.0036
scene.fog=new T.FogExp2(sky,fog)
const hemi=new T.HemisphereLight(zone==='yard'?0xe2efff:0xfff3dc,zone==='mars'?0xcf8671:0x9c7868,1.54)
const sun=new T.DirectionalLight(zone==='yard'?0xffebcd:0xffe2af,zone==='yard'?1.38:2.4)
sun.position.set(38,45,24);sun.castShadow=true
sun.shadow.mapSize.set(coarse?768:1536,coarse?768:1536)
Object.assign(sun.shadow.camera,{left:-31,right:31,top:31,bottom:-31,near:2,far:135})
sun.shadow.normalBias=.029;sun.shadow.bias=-.00028;sun.shadow.camera.updateProjectionMatrix()
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
scene.add(hemi,sun,sun.target)
const chars=$('dialogue')
let started=false,starting=false,paused=false,wrapped=false,filming=false,rumble=true,cc=true,until=0,
    lt=performance.now(),lastTouch=0,lastShadow=-5,lastCaption='',low=false
const world=await buildPlace(zone,scene)
const sim=encounter(zone,seed,world,respond),{s}=sim
const people=populate(world,sim),rig=makeWagon(scene,world,sim)
const film=shoot(renderer,scene,rig,world,sim)

function announce(text,dur=1800){$('notice').textContent=text;$('notice').hidden=false;until=performance.now()+dur}
function haptic(ms){if(rumble)try{navigator.vibrate?.(ms)}catch{}}
function respond(type,e){
 audio.event(type,e)
 if(type==='hit'){haptic(e.hard?[75,25,115,55,34]:29);wake()}
 if(type==='storm')world.storm()
 if(type==='notice')announce(e.text)
 if(type==='bray')people.mist.bray()
 if(type==='wrap')finish()
 if(type==='aid')film.witness()
 if(type==='water'){people.mist.feed();people.mist.setLoad(0);film.witness();haptic(21)}
 if(type==='latch')haptic([18,40,28])
 if(type==='horn')haptic(18)
 if(type==='skid')haptic([18,20,18])
}
function wake(){lastTouch=performance.now();$('hud').classList.remove('away')}
const inputs={},held=new Map(),bindings={w:'forward',s:'brake',a:'left',d:'right',arrowup:'forward',arrowdown:'brake',arrowleft:'left',arrowright:'right',' ':'hold'}
const pedals=[...document.querySelectorAll('[data-key]')]
function release(){held.clear();for(const key in inputs)inputs[key]=false;pedals.forEach(b=>b.classList.remove('held'))}
function controls(){
 const down=new Set(held.values())
 const val=k=>+(inputs[k]||down.has(k)||0)
 return {turn:val('right')-val('left'),forward:val('forward'),brake:val('brake'),hold:val('hold')}
}
for(const b of pedals){
 b.onpointerdown=e=>{e.preventDefault();wake();b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.key);b.classList.add('held')}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{held.delete(e.pointerId);b.classList.remove('held')}
 b.onclick=e=>{if(e.detail===0){inputs[b.dataset.key]=true;setTimeout(()=>inputs[b.dataset.key]=false,300)}}
}
let drag
canvas.onpointerdown=e=>{if(!started||paused||wrapped)return;drag=[e.clientX,e.clientY,0];canvas.setPointerCapture(e.pointerId);wake()}
addEventListener('pointermove',e=>{
 if(started&&!wrapped&&!paused&&e.pointerType==='mouse'&&performance.now()-lastTouch>260)wake()
})
canvas.onpointermove=e=>{
 if(!drag)return
 const x=e.clientX-drag[0],y=e.clientY-drag[1]
 drag[2]+=Math.hypot(x,y)
 if(drag[2]>7)film.angle(x,y)
 drag[0]=e.clientX;drag[1]=e.clientY
}
canvas.onpointerup=()=>{if(drag&&drag[2]<7)sim.action('lens');drag=null}
canvas.onpointercancel=()=>drag=null
function cmd(which){
 if(wrapped||!started||paused)return
 wake()
 if(which==='camera'){announce(film.cycle(),1150);haptic(12)}
 else{sim.action(which);if(which==='radio')$('radio').classList.toggle('on',s.music)}
}
for(const k of ['camera','horn','radio','action'])$(k).onclick=()=>cmd(k==='action'?'interact':k)
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase()
 if(!started||wrapped||e.metaKey||e.ctrlKey||e.altKey)return
 if(k==='p'){if(!e.repeat)paused?$('info').close():notes();return}
 if(paused)return
 if(bindings[k]){e.preventDefault();inputs[bindings[k]]=true;if(!e.repeat)wake()}
 else if(!e.repeat&&({h:1,c:1,e:1,r:1})[k])cmd(({h:'horn',c:'camera',e:'interact',r:'radio'})[k])
})
addEventListener('keyup',e=>{inputs[bindings[e.key.toLowerCase()]]=false})
addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started&&!paused&&!wrapped)notes()})
function notes(){
 if($('info').open)return
 if(started){paused=true;rec.pause();audio.suspend();release()}
 $('dismiss').textContent=started?'Resume ↗':'Close ×';$('info').showModal()
}
$('showInfo').onclick=$('pause').onclick=notes;$('dismiss').onclick=()=>$('info').close()
$('info').onclose=()=>{if(paused){audio.resume();rec.resume();lt=logicalTime=performance.now();wake();paused=false}}
$('monitor').onclick=()=>$('monitor').textContent=audio.toggle()?'Sound off':'Sound on'
$('captions').onclick=()=>{cc=!cc;$('captions').textContent=cc?'Captions on':'Captions off'}
$('rumble').onclick=()=>{rumble=!rumble;$('rumble').textContent=rumble?'Haptics on':'Haptics off';haptic(25)}
function tc(seconds){
 return [Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>('0'+n).slice(-2)).join(':')
}
function overlay(now){
 const [k,title]=sim.instruction(),ctx=k!=='chat'&&k!=='wrap',c=s.cab,d=s.dest
 if($('action').textContent!==title){$('action').textContent=title;wake()}
 $('action').classList.toggle('glow',ctx)
 const meters=Math.round(Math.hypot(d.x-c.x,d.z-c.z)),angle=wrap(Math.atan2(d.x-c.x,c.z-d.z)-c.h)
 $('counter').textContent=tc(s.t)
 $('arrow').style.transform='rotate('+angle+'rad)'
 $('where').textContent=d.name+' · '+meters+' m'
 $('speed').textContent=(c.v<-.1?'R ':'')+Math.round(Math.abs(c.v)*3.6)+' km/h'
 const v=s.voice
 const line=cc&&v?v.words:''
 if(lastCaption!==line){chars.textContent=line;chars.classList.toggle('driver',!!v?.driver);lastCaption=line}
 const leaving=s.rider.state!=='aboard'
 $('hud').classList.toggle('away',leaving||(!ctx&&now-lastTouch>4500&&Math.abs(c.v)<.4))
 $('deskhint').hidden=s.t>8
}
const tint=new T.Color(0xcb956e)
// Advance the encounter and audio from their own clock, independently of GPU throughput.
let spare=0,frames=0,slow=0,logicalTime=0,timer
function advance(){
 if(!started||wrapped||paused)return
 const now=performance.now(),diff=Math.min(4,(now-logicalTime)/1000)
 logicalTime=now
 if(diff<=0)return
 const keys=controls()
 if(held.size||Object.values(inputs).some(Boolean))wake()
 spare+=diff
 while(spare>=1/90&&!wrapped){
  sim.tick(1/90,keys);spare-=1/90
 }
 if(wrapped)return
 world.step(diff,s.t,s);audio.tick(s)
 if(s.t>=300)finish()
}
function frame(now){
 if(wrapped)return
 requestAnimationFrame(frame)
 if(paused||document.hidden)return
 let diff=Math.max(0,(now-lt)/1000)
 if(!started&&diff<(low?.105:.04)&&frames)return
 lt=now
 let dt=Math.min(diff,.12)
 if(started){advance();if(wrapped)return;overlay(now)}
 if(!low&&frames>0&&diff>.08&&++slow>2){
  low=true;renderer.shadowMap.enabled=false;film.low(filming)
 }
 if(now>until)$('notice').hidden=true
 const t=started?s.t:now/1000
 scene.fog.color.copy(sky).lerp(tint,s.dust);scene.background.copy(scene.fog.color)
 scene.fog.density=fog+s.dust*.085
 const c=s.cab
 if(t-lastShadow>.18||lastShadow>t){
  lastShadow=t
  sun.position.set(c.x+34,46,c.z+24);sun.target.position.set(c.x,0,c.z);renderer.shadowMap.needsUpdate=true
 }
 people.tick(dt,t,!started);rig.tick(dt,t,!started);film.draw(t,!started)
 if(!frames++){$('roll').disabled=false;$('roll').querySelector('span').textContent='Roll camera'}
}
$('roll').onclick=async()=>{
 if(starting)return
 starting=true;$('roll').disabled=true;$('roll').querySelector('span').textContent='Checking sound…'
 const hasAudio=await audio.open()
 $('slate').hidden=true;$('hud').hidden=false;wake()
 filming=rec.start()
 if(!filming){$('wrap').querySelector('.rec').style.background='#bbb';announce('Video capture unavailable · Your ride log will still save',4100)}
 if(!hasAudio)announce('Voice audio unavailable · Captions on',3900)
 audio.play('door',.5,.55)
 started=true;lt=logicalTime=performance.now();timer=setInterval(advance,1000/50);lastShadow=-2;sim.begin();world.step(.001,0,s);haptic(18)
}
$('wrap').onclick=finish
function asFile(el,name,content,type){el.href=URL.createObjectURL(new Blob([content],{type}));el.download=name}
function subtitle(t){return ('0'+Math.floor(t/3600)).slice(-2)+':'+tc(t)+','+String(Math.floor(t*1000)%1000).padStart(3,'0')}
async function finish(){
 if(wrapped)return
 wrapped=true;clearInterval(timer);release();$('hud').hidden=true;$('notice').hidden=true;chars.textContent=''
 sim.note('wrap',s.rider.state)
 const stop=rec.stop();audio.finish()
 const walked=s.rider.state==='walked',done=s.rider.state==='arrived'
 const title=walked?'I’ll walk':s.walker.aid?'Can you stand?':s.animal.given?'One for the road':s.railTime?'How do you miss a train?':
  sim.loose()?'Left behind':s.hard?'Before the rattle':done?r.to:r.strap
 $('endTitle').textContent=title;$('duration').textContent=tc(s.t)
 $('byline').textContent=r.rider+'  /  '+r.name+'  ·  '+Math.round(s.meters)+' m  ·  '+(done?'Dropped off':walked?'Walked away':'Wrapped on the road')
 $('print').hidden=false;$('reset').href='?world='+zone;$('repeat').href='?world='+zone+'&seed='+seed
 const file='Fare-Enough-'+zone+'-'+seed
 asFile($('log'),file+'.json',JSON.stringify({title,world:zone,seed,passenger:r.rider,exit:s.rider.state,meters:Math.round(s.meters),time:s.t,remaining:sim.count(),events:s.log},null,2),'application/json')
 let subtitles=[],n=0
 for(const [i,e] of s.log.entries()){
  if(e.type==='line'){
   const end=s.log.slice(i+1).find(q=>['line','interrupted','wrap'].includes(q.type))?.at??s.t
   const close=Math.min(end-.01,e.at+(bank[r.p+'_'+e.cue]||bank[e.cue])[2])
   if(close>e.at)subtitles.push(++n+'\n'+subtitle(e.at)+' --> '+subtitle(close)+'\n'+e.by+': '+e.what+'\n')
  }
  if(e.type==='cut'||e.type==='reaction')continue
  const li=document.createElement('li');li.textContent=tc(e.at)+'  '+(e.by||e.type)+' · '+e.what;$('events').appendChild(li)
 }
 asFile($('srt'),file+'.srt',subtitles.join('\n'),'application/x-subrip')
 const recording=await stop
 if(recording){
  $('exporting').hidden=true;$('screen').hidden=false;$('screen').src=recording.url
  $('movie').hidden=false;$('movie').href=recording.url;$('movie').download=file+'.'+recording.format
 }else $('exporting').textContent='No video captured on this browser. The log and subtitles are available.'
}

addEventListener('resize',()=>{if(!filming&&!wrapped)film.resize()})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(started)finish();else{$('fail').hidden=false;$('fail').textContent='Graphics interrupted. Reload to try again.'}})
world.step(.001,0,s);frame(performance.now())

