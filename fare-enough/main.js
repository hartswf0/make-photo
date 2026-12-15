import {stepControls} from './controls.js'
import {reel} from './reel.js'
import {music} from './music.js'
import {routes,encounter,wrap} from './encounter.js'
import {buildPlace,populate} from './places.js'
import {makeWagon} from './wagon.js'
import {shoot} from './lens.js'
import {mix} from './audio.js'
const $=id=>document.getElementById(id), q=new URLSearchParams(location.search)
let zone=Object.hasOwn(routes,q.get('world'))?q.get('world'):'city',r=routes[zone]
const seed=q.has('seed')?(+q.get('seed')>>>0):crypto.getRandomValues(new Uint32Array(1))[0]
const coarse=matchMedia('(pointer:coarse)').matches
function updateCard(){
 $('cast').textContent=zone==='city'?r.name:r.rider;$('strap').textContent=r.strap
 $('location').textContent=zone==='city'?'CAB 04    /    FOR HIRE':r.name+'   /   '+r.to
 $('directions').textContent=zone==='city'?'Pick up Hana and her dog, or drive on your own. Follow the gold dots under the railway. Brake at the cinema and tap Let out to collect. The next fare will be a little farther up the street.':r.rider+' wants to reach the '+r.to.toLowerCase()+'. '+({
  mars:'Honk twice to stir up the dust. The windmill is on the left.',
  rail:'Watch the crossing lights. The yellow post is on the far bank.',
  yard:'Climb past the garage and keep right. Look for the silver trailer.'})[zone]
 document.querySelector('#rides [aria-current]')?.removeAttribute('aria-current')
 document.querySelector('[data-zone="'+zone+'"]').setAttribute('aria-current','page')
 if(coarse||innerWidth<700)$('keyhelp').textContent='Hold Go to drive. Double tap Go to cruise.'
 for(const link of document.querySelectorAll('.routes a:not(#repeat)')){
  const on=new URL(link.href).searchParams.get('world')===zone
  link.setAttribute('aria-current',on?'page':'false')
 }
}
updateCard()
const audio=mix(r),canvas=$('picture')
const T=window.THREE,renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
// Do not let slow GPU frames build a queue of stale steering images.
const gl=renderer.getContext()
let fence=null
const chars=$('dialogue')
let started=false,starting=false,paused=false,filming=false,rumble=true,cc=true,until=0,
    lt=performance.now(),lastTouch=0,lastShadow=-5,lastCaption='',low=false,changing=false
async function build(zone){
 const scene=new T.Scene(),sky=new T.Color(zone==='yard'?0xc4ccd0:zone==='rail'?0xffd8a1:0xf3cba6)
 scene.background=sky.clone()
 const fog=zone==='yard'?.0125:zone==='rail'?.0013:.0036
 scene.fog=new T.FogExp2(sky,fog)
 const hemi=new T.HemisphereLight(zone==='yard'?0xe2efff:0xfff3dc,zone==='mars'?0xcf8671:0x9c7868,1.54)
 const sun=new T.DirectionalLight(zone==='yard'?0xffebcd:0xffe2af,zone==='yard'?1.38:2.4)
 sun.position.set(38,45,24);sun.castShadow=true
 sun.shadow.mapSize.set(coarse?512:1024,coarse?512:1024)
 Object.assign(sun.shadow.camera,{left:-31,right:31,top:31,bottom:-31,near:2,far:135})
 sun.shadow.normalBias=.029;sun.shadow.bias=-.00028;sun.shadow.camera.updateProjectionMatrix()
 scene.add(hemi,sun,sun.target)
 const world=await buildPlace(zone,scene)
 const sim=encounter(zone,seed,world,respond),{s}=sim
 const people=populate(world,sim),rig=makeWagon(scene,world,sim)
 const film=shoot(renderer,scene,rig,world,sim,filming)
 if(low)film.low(filming)
 return {scene,sky,fog,sun,world,sim,s,people,rig,film}
}
let {scene,sky,fog,sun,world,sim,s,people,rig,film}=await build(zone)
renderer.shadowMap.enabled=zone!=='city'
function dispose(){
 const items=new Set([sun.shadow.map])
 const add=o=>{
  if(o.geometry)items.add(o.geometry)
  if(o.skeleton)items.add(o.skeleton)
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m)continue
   items.add(m)
   for(const t of Object.values(m))if(t?.isTexture)items.add(t)
  }
 }
 scene.traverse(add)
 for(const ch of rig.people.values())ch.group.traverse(add)
 for(const asset of items)asset?.dispose?.()
 film.dispose()
}
// Warm the GL programs and wait for the first shot before advancing the audio,
// input or recorder clocks. The canvas may be very slow on a software renderer.
async function prepare(){
 world.step(0,s.t,s)
 const c=s.cab
 sun.position.set(c.x+34,46,c.z+24);sun.target.position.set(c.x,0,c.z)
 renderer.shadowMap.needsUpdate=true
 people.tick(.001,s.t,true);rig.tick(.001,s.t,true)
 film.draw(s.t,false)
 if(gl.fenceSync){
  const ready=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  gl.flush()
  while(ready&&!gl.isContextLost()&&gl.clientWaitSync(ready,0,0)===gl.TIMEOUT_EXPIRED){
   await new Promise(requestAnimationFrame)
  }
  if(ready)gl.deleteSync(ready)
 }else gl.finish()
}
async function travel(next){
 if(changing||!routes[next])return
 if(next===zone){$('info').close();return}
 changing=true;$('dismiss').disabled=true
 const label=$('switchInfo'),help=label.textContent
 label.textContent='Pulling into '+routes[next].name+'…'
 try{
  const dest=await build(next)
  await audio.change(routes[next])
  if(s.voice)sim.note('interrupted',s.voice.id)
  sim.note('change',routes[next].name,{leaving:s.r.name})
  for(const field of ['t','meters','trips','total','pace','music','log'])dest.s[field]=s[field]
  dest.s.from=s.t
  dispose()
  zone=next;r=routes[zone]
  ;({scene,sky,fog,sun,world,sim,s,people,rig,film}=dest)
  rec.connect(sim);jam.connect(sim)
  renderer.shadowMap.enabled=!low&&zone!=='city';lastShadow=-2
  document.body.classList.remove('playing');$('jam').hidden=true
  updateCard()
  $('repeat').href='?world='+zone+'&seed='+seed
  history.replaceState(null,'', $('repeat').href)
  await prepare()
  sim.begin();audio.play('door',.43,.5)
  label.textContent=help;$('info').close();announce(r.name+' · $'+s.total,2600)
 }catch(err){label.textContent='Could not open '+routes[next].name+'. '+err.message;console.error(err)}
 finally{changing=false;$('dismiss').disabled=false}
}
$('info').oncancel=e=>{if(changing)e.preventDefault()}
const rec=reel(canvas,audio,sim,announce,pause,wake),jam=music(s,audio,sim,haptic)
$('repeat').href='?world='+zone+'&seed='+seed

function announce(text,dur=1800){$('notice').textContent=text;$('notice').hidden=false;until=performance.now()+dur}
function haptic(ms){if(rumble)try{navigator.vibrate?.(ms)}catch{}}
function respond(type,e){
 audio.event(type,e)
 if(type==='hit'){cruise(false);haptic(e.hard?[75,25,115,55,34]:29);wake()}
 if(type==='storm')world.storm()
 if(type==='notice')announce(e.text)
 if(type==='bray')people.mist.bray()
 if(type==='paid'){haptic([12,35,18]);announce('$'+e.fare+' fare + $'+e.tip+' tip',2950)}
 if(type==='aid')film.witness()
 if(type==='water'){people.mist.feed();people.mist.setLoad(0);film.witness();haptic(21)}
 if(type==='latch')haptic([18,40,28])
 if(type==='horn')haptic(18)
 if(type==='skid')haptic([18,20,18])
}
function wake(){lastTouch=performance.now();$('hud').classList.remove('away')}
let cruising=false,lastGo=-1000
const go=document.querySelector('[data-key="forward"]')
function cruise(value){
 cruising=value;go.classList.toggle('on',cruising);go.textContent=cruising?'Cruise':'Go'
}
const inputs={},held=new Map(),bindings={w:'forward',s:'brake',a:'left',d:'right',arrowup:'forward',arrowdown:'brake',arrowleft:'left',arrowright:'right',' ':'hold'}
const pedals=[...document.querySelectorAll('[data-key]')]
function release(){cruise(false);lastGo=-1000;held.clear();for(const key in inputs)inputs[key]=false;pedals.forEach(b=>b.classList.remove('held'))}
function controls(){
 const down=new Set(held.values())
 const val=k=>+(inputs[k]||down.has(k)||0)
 return {turn:val('right')-val('left'),forward:val('forward')||cruising,brake:val('brake'),hold:val('hold')}
}
for(const b of pedals){
 b.onpointerdown=e=>{e.preventDefault();wake()
 if(b.dataset.key==='forward'){
  const now=performance.now()
  if(cruising){cruise(false);lastGo=-1000}
  else if(now-lastGo<355){cruise(true);lastGo=-1000}
  else lastGo=now
 }else if(b.dataset.key==='brake'){cruise(false);lastGo=-1000}
 b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.key);b.classList.add('held')}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{held.delete(e.pointerId);b.classList.remove('held')}
 b.onclick=e=>{if(e.detail===0){inputs[b.dataset.key]=true;setTimeout(()=>inputs[b.dataset.key]=false,300)}}
}
let drag
canvas.onpointerdown=e=>{if(!started||paused)return
 if(s.jam){jam.tap(film.playKey(e.clientX,e.clientY));return}
 drag=[e.clientX,e.clientY,0];canvas.setPointerCapture(e.pointerId);wake()}
addEventListener('pointermove',e=>{
 if(started&&!paused&&e.pointerType==='mouse'&&performance.now()-lastTouch>260)wake()
})
canvas.onpointermove=e=>{
 if(!drag)return
 const x=e.clientX-drag[0],y=e.clientY-drag[1]
 drag[2]+=Math.hypot(x,y)
 if(drag[2]>7)film.angle(x,y)
 drag[0]=e.clientX;drag[1]=e.clientY
}
canvas.onpointerup=()=>{if(drag&&drag[2]<7){
  const [x,y]=drag
  if(film.inMirror(x,y)){film.backSeat();sim.action('lens');announce('Back seat · Tap to return',1200)}
  else if(film.mode==='Back seat')film.center()
  else sim.action('lens')
 }
 drag=null}
canvas.onpointercancel=()=>drag=null
canvas.ondblclick=()=>{if(!s.jam)film.center()}
function park(){
 if(!started||paused)return
 wake();release();drag=null;s.jam=!s.jam
 document.body.classList.toggle('playing',s.jam)
 $('jam').hidden=!s.jam
 if(s.jam)sim.action('jam')
 haptic(13)
}
$('keysMode').onclick=$('back').onclick=park
function cmd(which){
 if(!started||paused||s.jam)return
 wake()
 if(which==='camera'){announce(film.cycle(),1150);haptic(12)}
 else{sim.action(which);if(which==='radio')$('radio').classList.toggle('on',s.music)}
}
for(const k of ['camera','horn','radio','action'])$(k).onclick=()=>cmd(k==='action'?'interact':k)
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase()
 if(!started||e.metaKey||e.ctrlKey||e.altKey)return
 if(k==='p'){if(!e.repeat&&!changing){if(paused)document.querySelector('dialog[open]')?.close();else pause('info')}return}
 if(paused)return
 if(!e.repeat){
  if(k==='v')return rec.take()
  if(k==='b')return rec.save()
  if(k==='k')return park()
  if(k==='g'&&!s.jam)return cruise(!cruising)
  if(s.jam&&/^[1-8]$/.test(k))jam.tap(+k-1)
 }
 if(s.jam)return
 if(bindings[k]){if(['forward','brake','hold'].includes(bindings[k]))cruise(false);e.preventDefault();inputs[bindings[k]]=true;if(!e.repeat)wake()}
 else if(!e.repeat&&({h:1,c:1,e:1,r:1})[k])cmd(({h:'horn',c:'camera',e:'interact',r:'radio'})[k])
})
addEventListener('keyup',e=>{inputs[bindings[e.key.toLowerCase()]]=false})
addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started&&!paused)pause('info')})
function pause(id){
 if(document.querySelector('dialog[open]'))return
 if(started){paused=true;rec.pause();audio.suspend();release();drag=null}
 $('dismiss').textContent=started?'Resume ↗':'Close ×';$(id).showModal()
}
$('showInfo').onclick=$('pause').onclick=()=>pause('info');$('dismiss').onclick=()=>$('info').close()
for(const id of ['info','print'])$(id).addEventListener('close',()=>{
 if(paused){audio.resume();rec.resume();lt=logicalTime=performance.now();wake();paused=false}
})
$('pace').onclick=()=>{
 const n=s.pace===.72?'Normal':s.pace===1?'Fast':'Easy'
 s.pace=({Easy:.72,Normal:1,Fast:1.4})[n];$('pace').textContent='Pace · '+n
}
for(const a of document.querySelectorAll('#info a:not([href^="https"])'))a.onclick=async e=>{
 if(changing){e.preventDefault();return}
 if(started&&a.matches('.routes a:not(#repeat)')){
  e.preventDefault();return travel(new URL(a.href).searchParams.get('world'))
 }
 if(rec.recording){e.preventDefault();if(confirm('Stop this take and open Clips?')){await rec.take();$('info').close();setTimeout(()=>$('clips').click(),100)}}
 else if(rec.hasClips&&!confirm('Leaving this shift clears this tray. Leave this shift?'))e.preventDefault()
}
$('monitor').onclick=()=>$('monitor').textContent=audio.toggle()?'Sound off':'Sound on'
$('captions').onclick=()=>{cc=!cc;$('captions').textContent=cc?'Captions on':'Captions off'}
$('rumble').onclick=()=>{rumble=!rumble;$('rumble').textContent=rumble?'Haptics on':'Haptics off';haptic(25)}
function overlay(now){
 rec.update()
 if(changeSize&&!rec.working&&!changing)fit()
 const [k,title]=sim.instruction(),ctx=k!=='chat'&&k!=='call',c=s.cab,d=s.dest
 if($('action').textContent!==title){$('action').textContent=title;wake()}
 $('action').classList.toggle('glow',ctx)
 const target=s.guide?.target||d
 $('direction').hidden=!target
 if(target){
  const meters=Math.round(s.guide?.meters??Math.hypot(d.x-c.x,d.z-c.z))
  const angle=wrap(Math.atan2(target.x-c.x,c.z-target.z)-c.h)
  $('arrow').style.transform='rotate('+angle+'rad)'
  $('where').textContent=d.name+' · '+meters+' m'
 }
 const aboard=s.rider.state==='aboard'
 $('money').textContent=aboard?'$'+s.fare:'$'+s.total
 $('ridesDone').textContent=s.trips?s.trips+(s.trips===1?' fare':' fares')+(aboard?' · $'+s.total:''):aboard?'Meter':'For hire'
 $('speed').textContent=(c.v<-.1?'R ':'')+Math.round(Math.abs(c.v)*3.6)+' km/h'
 const v=s.voice
 const line=cc&&v?v.words:''
 if(lastCaption!==line){chars.textContent=line;chars.classList.toggle('driver',!!v?.driver);lastCaption=line}
 $('hud').classList.toggle('away',!s.jam&&!ctx&&now-lastTouch>9500&&Math.abs(c.v)<.4)
 $('deskhint').hidden=s.t>8
}
const tint=new T.Color(0xcb956e)
// Advance the encounter and audio from their own clock, independently of GPU throughput.
let spare=0,frames=0,slow=0,logicalTime=0
function advance(){
 if(!started||paused||document.hidden)return
 const now=performance.now(),diff=Math.min(30,(now-logicalTime)/1000)
 logicalTime=now
 if(diff<=0)return
 const keys=controls(),onCruise=cruising
 if(held.size||Object.values(inputs).some(Boolean))wake()
 spare=stepControls(sim,spare+diff,keys,onCruise)

 world.step(diff,s.t,s);audio.tick(s)
 jam.tick()
}
function frame(now){

 requestAnimationFrame(frame)
 if(paused||document.hidden||starting&&!started)return
 if(fence){
  if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return
  gl.deleteSync(fence);fence=null
 }
 let diff=Math.max(0,(now-lt)/1000)
 if(!started&&diff<(low?.105:.04)&&frames)return
 lt=now
 let dt=Math.min(diff,.12)
 if(started){advance();overlay(now)}
 if(!low&&frames>0&&diff>.08&&(diff>.65||++slow>2)){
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
 if(gl.fenceSync){fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}
 if(!frames++){$('roll').disabled=false;$('roll').querySelector('span').textContent='Drive'}
}
$('roll').onclick=async()=>{
 if(starting)return
 $('showInfo').disabled=true
 starting=true;$('roll').disabled=true;$('roll').querySelector('span').textContent='Checking sound…'
 const [hasAudio]=await Promise.all([audio.open(),prepare()])
 if(document.hidden)await new Promise(resolve=>document.addEventListener('visibilitychange',resolve,{once:true}))
 $('slate').hidden=true;$('hud').hidden=false;wake()
 rec.start();filming=rec.locked
 if(!hasAudio)announce('Voice audio unavailable · Captions on',3900)
 audio.play('door',.5,.55)
 started=true;lt=logicalTime=performance.now();setInterval(advance,1000/50);lastShadow=-2;sim.begin();world.step(.001,0,s);haptic(18)
}
let changeSize=false
function fit(){
 changeSize=false;canvas.style.objectFit=''
 film.resize()
 if(filming){filming=rec.reframe();announce('View rotated · Replay starts here',1700)}
}
addEventListener('resize',()=>{
 if(!filming){film.resize();return}
 // Keep the recorded dimensions constant through a take. A new orientation
 // starts a fresh replay buffer without clearing the saved tray.
 changeSize=Math.abs(Math.log(canvas.width*innerHeight/(canvas.height*innerWidth)))>.22
 canvas.style.objectFit=changeSize?'contain':''
 if(changeSize&&!rec.working&&!changing)fit()
})
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 if(started)pause('info')
 $('fail').hidden=false;$('fail').textContent='Graphics paused. Download your clips before reloading.'
})
canvas.addEventListener('webglcontextrestored',()=>{$('fail').hidden=true})
world.step(.001,0,s);frame(performance.now())
