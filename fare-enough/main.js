import {cars,fleet,pullIn} from './fleet.js'
import {calls,tripIndex,turnHint} from './dispatch.js'
import {navigatorMap} from './navigation.js'
import {stepControls} from './controls.js'
import {reel} from './reel.js'
import {music} from './music.js'
import {routes,encounter,wrap,demos} from './encounter.js'
import {buildPlace,populate} from './places.js'
import {makeWagon} from './wagon.js'
import {shoot} from './lens.js'
import {mix} from './audio.js'
import {pull,strain,intact,bill,pieceNames} from './damage.js'
import {recorder} from './recall.js'
const $=id=>document.getElementById(id), q=new URLSearchParams(location.search)
let zone=Object.hasOwn(routes,q.get('world'))?q.get('world'):'city',r=routes[zone]
const seed=q.has('seed')?(+q.get('seed')>>>0):crypto.getRandomValues(new Uint32Array(1))[0]
const coarse=matchMedia('(pointer:coarse)').matches
const map=navigatorMap($('map'))
// ?demo=head-on, offset or paint starts the shift staged for that crash.
const demo=zone==='city'&&Object.hasOwn(demos,q.get('demo'))?q.get('demo'):null
let carId=fleet.includes(q.get('car'))?q.get('car'):'checker',first=tripIndex(q.get('rider'))
function updateCard(){
 $('openBoard').hidden=$('dispatch').hidden=$('solo').hidden=$('taxiOpts').hidden=zone!=='city'
 $('cast').textContent=zone==='city'?r.name:r.rider;$('strap').textContent=r.strap
 $('location').textContent=zone==='city'?'CAB 04    /    FOR HIRE':r.name+'   /   '+r.to
 $('directions').textContent=zone==='city'?'Follow the gold line. Match a passenger’s request for $5 extra. Passing cleanly earns up to $3 more. Finish consecutive rides without a bump for a bigger tip.':r.rider+' wants to reach the '+r.to.toLowerCase()+'. '+({
  mars:'Honk twice to stir up the dust. The windmill is on the left.',
  rail:'Watch the crossing lights. The yellow post is on the far bank.',
  yard:'Climb past the garage and keep right. Look for the silver trailer.'})[zone]
 document.querySelector('#rides [aria-current]')?.removeAttribute('aria-current')
 document.querySelector('[data-zone="'+zone+'"]').setAttribute('aria-current','page')
 $('keyhelp').textContent=coarse||innerWidth<700?'Hold Go to drive. Double tap Go to cruise.':'WASD to drive. E to interact. F for the cab.'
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
 if(zone==='city'){s.vehicle=carId;s.traffic=world.traffic;sim.select(first)}
 const people=populate(world,sim),rig=makeWagon(scene,world,sim)
 const film=shoot(renderer,scene,rig,world,sim,filming)
 if(low)film.low(filming)
 return {scene,sky,fog,sun,world,sim,s,people,rig,film}
}
let {scene,sky,fog,sun,world,sim,s,people,rig,film}=await build(zone)
renderer.shadowMap.enabled=zone!=='city'
const selectors=[...document.querySelectorAll('[data-fleet]')]
for(const menu of selectors){
 for(const id of fleet)menu.add(new Option(cars[id].name,id))
 menu.onchange=()=>choose(menu.value)
}
function selection(){
 const highwayRig={comet:'coupe',line:'brubaker',obsidian:'stealth',night:'wagon',ochre:'africar',lounge:'loungetrk',seat:'mechchair',loop:'shuttle',feed:'cluttervan'}[carId]||'loungetrk'
 document.querySelectorAll('[data-highway]').forEach(a=>a.href='./lab/highway.html?rig='+highwayRig)
 for(const menu of selectors)menu.value=carId
 $('labLink').href='./lab/?vehicle='+Math.max(0,fleet.indexOf(carId)-2)+'#paris'
 if(zone!=='city')return
 const model=cars[carId],who=calls[first]
 for(const b of document.querySelectorAll('[data-car],[data-swap]')){
  b.setAttribute('aria-pressed',String((b.dataset.car||b.dataset.swap)===carId))
 }
 $('who').textContent=who.rider+'  →  '+who.to
 $('request').textContent=who.task+'   +$5'
 $('spec').textContent=model.blurb+'  /  '+Math.round(model.top*s.pace*3.6)+' km/h'
 $('location').textContent='CAB '+model.no+'    /    '+who.from
 $('repeat').href='?world=city&car='+carId+'&rider='+who.p+'&seed='+seed
 if(!started&&!starting&&!$('roll').disabled)$('roll').querySelector('span').textContent=demo?'Drive · '+demos[demo][0].split(' · ')[0]:'Pick up '+who.rider
}
function choose(id,i=first){
 if(zone!=='city'||starting&&!started)return
 if(!started&&first!==i){first=i;sim.select(first);world.step(0,0,s)}
 carId=s.vehicle=id
 selection()
 if(started){
  sim.note('taxi',cars[id].name);s.cab.lateral=s.cab.skid=0
  announce(cars[id].name+' · '+cars[id].blurb)
 }else history.replaceState(null,'',$('repeat').href)
}
for(const b of document.querySelectorAll('[data-car],[data-swap]'))b.onclick=()=>choose(b.dataset.car||b.dataset.swap)
$('prev').onclick=()=>choose(carId,(first+calls.length-1)%calls.length)
$('next').onclick=()=>choose(carId,(first+1)%calls.length)
for(const [i,job] of calls.entries()){
 const item=document.createElement('button')
 const route=document.createElement('strong'),request=document.createElement('span'),source=document.createElement('small')
 route.textContent=job.rider+' → '+job.to
 request.textContent=job.task+'  +$5';source.textContent=job.from
 item.append(route,request,source)
 item.onclick=()=>{choose(carId,i);$('board').close();$('roll').focus({preventScroll:true})}
 $('jobs').append(item)
}
$('dismissBoard').onclick=()=>$('board').close()
$('openBoard').onclick=$('riderChoice').onclick=()=>{
 if(starting)return
 $('carLine').textContent='Choose a passenger for the '+cars[carId].name+'.'
 for(const [i,item] of [...$('jobs').children].entries())item.setAttribute('aria-pressed',String(first===i))
 $('board').showModal();$('board').scrollTop=0
}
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
  for(const field of ['t','meters','trips','total','pace','music','log','chain'])dest.s[field]=s[field]
  dest.s.from=s.t
  dispose()
  zone=next;r=routes[zone]
  ;({scene,sky,fog,sun,world,sim,s,people,rig,film}=dest)
  rec.connect(sim);jam.connect(sim);tape.move(scene)
  renderer.shadowMap.enabled=!low&&zone!=='city';lastShadow=-2
  document.body.classList.remove('playing');$('jam').hidden=true
  updateCard()
  $('repeat').href='?world='+zone+'&seed='+seed
  selection();history.replaceState(null,'', $('repeat').href)
  await prepare()
  sim.begin();audio.play('door',.43,.5)
  label.textContent=help;$('info').close();announce(r.name+' · $'+s.total,2600)
 }catch(err){label.textContent='Could not open '+routes[next].name+'. '+err.message;console.error(err)}
 finally{changing=false;$('dismiss').disabled=false}
}
$('info').oncancel=e=>{if(changing)e.preventDefault()}
const rec=reel(canvas,audio,sim,announce,pause,wake),jam=music(s,audio,sim,haptic),tape=recorder(scene)
let frozen=null
$('repeat').href='?world='+zone+'&seed='+seed

selection()
function announce(text,dur=1800,tap=false){$('notice').textContent=text;$('notice').hidden=false;$('notice').classList.toggle('tap',tap);until=performance.now()+dur}
$('notice').onclick=()=>{if($('notice').classList.contains('tap'))recall()}
function haptic(ms){if(rumble)try{navigator.vibrate?.(ms)}catch{}}
function respond(type,e){
 audio.event(type,e)
 if(type==='hit'){
  pulling=false;cruise(false);
  const bent=zone==='city'&&s.crashAt===s.t&&!['freight','donkey','walker'].includes(e.kind)
  if(e.hard)announce(({traffic:'Crash',freight:'Cargo hit',donkey:'Mistletoe!',walker:'Stop to help',train:'Train strike',pier:'Bridge column',curb:'Curb strike'}[e.kind]||'Impact')+(s.rider.state==='aboard'&&sim.count()&&e.v>4.08?'  ·  Can loose!':'')+(bent?'  ·  Recall ↶':''),bent?2600:1370,bent)
  haptic(e.hard?[75,25,115,55,34]:29);wake()}
 if(type==='dent'&&(e.e>0||e.v>2.5)){
  // Chips in the cab's paint, plus the other car's when there is one.
  world.burst?.(e.x,e.z,e.e>0?14:5,e.e>0?(rig.sedan?.userData.paint??0xffae0c):0xffd27a,2+e.v*.3,e.nx,e.nz)
  if(e.car>=0)world.burst?.(e.x,e.z,6,[0xe84f34,0x35ab9c][s.traffic[e.car].paint]??0x235fcd,2+e.v*.3,-e.nx,-e.nz)
 }
 if(type==='piece'){announce(pieceNames[e.i]+' gone',1500);haptic([40,30,40])}
 if(type==='recall')recall()
 if(type==='storm')world.storm()
 if(type==='notice')announce(e.text)
 if(type==='bray')people.mist.bray()
 if(type==='bonus'){haptic([12,22,22]);announce(e.text,2000)}
 if(type==='paid'){haptic([12,35,18]);announce('$'+e.fare+' fare + $'+e.tip+' tip'+(e.chain>1?' · '+e.chain+' clean':''),2950)}
 if(type==='door'){pulling=false;cruise(false)}
 if(type==='door'&&started&&['Back seat','Two-shot'].includes(film.mode))film.center()
 if(type==='aid')film.witness()
 if(type==='water'){people.mist.feed();people.mist.setLoad(0);film.witness();haptic(21)}
 if(type==='latch')haptic([18,40,28])
 if(type==='horn')haptic(18)
 if(type==='skid')haptic([18,20,18])
}
function wake(){lastTouch=performance.now();$('hud').classList.remove('away')}
let cruising=false,lastGo=-1000,pulling=false
const go=document.querySelector('[data-key="forward"]')
function cruise(value){
 cruising=value;go.classList.toggle('on',cruising);go.textContent=cruising?'Cruise':'Go'
}
const inputs={},held=new Map(),bindings={w:'forward',s:'brake',a:'left',d:'right',arrowup:'forward',arrowdown:'brake',arrowleft:'left',arrowright:'right',' ':'hold'}
const pedals=[...document.querySelectorAll('[data-key]')]
function release(){cruise(false);lastGo=-1000;held.clear();for(const key in inputs)inputs[key]=false;pedals.forEach(b=>b.classList.remove('held'))}
// Totaled Recall borrows the driving controls. Arrows scrub, Go plays at quarter
// speed, Brake returns to the hit and the middle button goes back to the shift.
const stopPedal=document.querySelector('[data-key="brake"]')
function recall(){
 if(!started||paused||frozen||s.jam||zone!=='city')return
 if(tape.length<4){announce('Nothing on the tape yet');return}
 const hit=tape.worst(s)
 pulling=false;release();rec.pause();audio.suspend();drag=null
 tape.open(s);tape.trace(hit);tape.marks.visible=true;s.focus=hit
 frozen={hit,T:hit?Math.max(tape.from,hit.t-1/6):tape.to,playing:false,view:film.mode}
 film.view('Table');document.body.classList.add('recall');go.textContent='Play';stopPedal.textContent=hit?'Hit':'Start'
 announce(hit?'Totaled Recall  ·  a sixth of a second before contact':'Totaled Recall  ·  no contact on the tape',2600);wake()
}
function thaw(){
 if(!frozen)return
 tape.close(s);tape.marks.visible=false;s.focus=null;film.view(frozen.view);frozen=null
 document.body.classList.remove('recall');go.textContent='Go';stopPedal.textContent='Brake'
 release();audio.resume();rec.resume();lt=logicalTime=performance.now();wake()
}
function transport(key){
 if(key==='forward'){frozen.playing=!frozen.playing;if(frozen.playing&&frozen.T>=tape.to-.02)frozen.T=tape.from;go.textContent=frozen.playing?'Pause':'Play'}
 else if(key==='brake'){frozen.playing=false;go.textContent='Play';frozen.T=frozen.hit?Math.max(tape.from,frozen.hit.t-1/6):tape.from}
}
// A night can end in debt to the body shop, so the meter prints a sign.
const money=n=>(n<0?'−$':'$')+Math.abs(n)
function wearLine(){
 const k=s.wear,p=pull(k),n=intact(k)
 $('wear').textContent=zone==='city'&&(strain(k)>.02||n<5)?(Math.abs(p)>.012?'Pulls '+(p<0?'left':'right')+' · ':'')+n+'/5 panels':''
}
function controls(){
 const down=new Set(held.values())
 const val=k=>+(inputs[k]||down.has(k)||0)
 if(pulling){
  if(s.cab.v<.17){s.cab.v=0;pulling=false}
  else return {pulling:true,turn:val('right')-val('left')}
 }
 const both=val('forward')&&val('brake')
 const turn=val('right')-val('left')
 return {turn,forward:val('forward')||cruising,brake:val('brake')&&!both,hold:val('hold')||!!both}
}
for(const b of pedals){
 b.onpointerdown=e=>{e.preventDefault();wake()
 if(frozen&&['forward','brake'].includes(b.dataset.key)){transport(b.dataset.key);return}
 if(b.dataset.key==='brake'||b.dataset.key==='forward')pulling=false
 if(b.dataset.key==='forward'){
  const now=performance.now()
  if(cruising){cruise(false);lastGo=-1000}
  else if(now-lastGo<355){cruise(true);lastGo=-1000}
  else lastGo=now
 }else if(b.dataset.key==='brake'){cruise(false);lastGo=-1000}
 b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.key);b.classList.add('held')}
 b.onpointermove=e=>{
  if(!held.has(e.pointerId)||b.parentElement.id!=='steering')return
  const rect=$('steering').getBoundingClientRect(),key=e.clientX<rect.left+rect.width*.5?'left':'right'
  held.set(e.pointerId,key)
  for(const el of b.parentElement.children)el.classList.toggle('held',[...held.values()].includes(el.dataset.key))
 }
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{held.delete(e.pointerId);for(const el of pedals)el.classList.toggle('held',[...held.values()].includes(el.dataset.key))}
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
  else if(film.mode==='Back seat')film.backSeat()
  else sim.action('lens')
 }
 drag=null}
canvas.onpointercancel=()=>drag=null
canvas.ondblclick=()=>{if(!s.jam)film.center()}
function park(){
 if(!started||paused||frozen)return
 wake();release();pulling=false;drag=null;s.jam=!s.jam
 document.body.classList.toggle('playing',s.jam)
 $('jam').hidden=!s.jam
 if(s.jam)sim.action('jam')
 haptic(13)
}
$('keysMode').onclick=$('back').onclick=park
function withinBrake(){return !!pullIn(s)}
function cmd(which){
 if(!started||paused||s.jam)return
 wake()
 if(frozen){
  if(which==='interact')thaw()
  else if(which==='camera')announce(film.cycle(),1150)
  else if(which==='cab')film.cab()
  return
 }
 if(which==='interact'&&pulling)return
 if(which==='interact'&&withinBrake()){
  cruise(false);release();pulling=true;haptic(19);return
 }
 if(which==='cab'){film.cab();haptic(12)}
 else if(which==='camera'){announce(film.cycle(),1150);haptic(12)}
 else{sim.action(which);if(which==='radio')$('radio').classList.toggle('on',s.music)}
}
for(const k of ['cab','camera','horn','radio','action'])$(k).onclick=()=>cmd(k==='action'?'interact':k)
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase()
 if(!started||e.metaKey||e.ctrlKey||e.altKey)return
 if(k==='p'){if(!e.repeat&&!changing){if(paused)document.querySelector('dialog[open]')?.close();else pause('info')}return}
 if(paused)return
 if(k==='t'&&!e.repeat)return frozen?thaw():recall()
 if(frozen){
  const key=bindings[k]
  if(key==='left'||key==='right'){e.preventDefault();inputs[key]=true}
  else if(key&&!e.repeat){e.preventDefault();transport(key)}
  else if(!e.repeat&&(k==='e'||k==='escape'))thaw()
  else if(!e.repeat&&(k==='c'||k==='f'))cmd(k==='c'?'camera':'cab')
  return
 }
 if(!e.repeat){
  if(k==='v')return rec.take()
  if(k==='b')return rec.save()
  if(k==='k')return park()
  if(k==='g'&&!s.jam)return cruise(!cruising)
  if(s.jam&&/^[1-8]$/.test(k))jam.tap(+k-1)
 }
 if(s.jam)return
 if(bindings[k]){if(e.repeat&&!inputs[bindings[k]])return;if(['forward','brake','hold'].includes(bindings[k])&&!e.repeat){cruise(false);pulling=false};e.preventDefault();inputs[bindings[k]]=true;if(!e.repeat)wake()}
 else if(!e.repeat&&({h:1,c:1,e:1,r:1,f:1})[k])cmd(({f:'cab',h:'horn',c:'camera',e:'interact',r:'radio'})[k])
})
addEventListener('keyup',e=>{inputs[bindings[e.key.toLowerCase()]]=false})
addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started&&!paused)pause('info')})
function pause(id){
 if(document.querySelector('dialog[open]'))return
 thaw()
 if(zone==='city'){const cost=bill(s.wear);$('shop').textContent=cost?'Body shop · $'+cost:'Body shop';$('shop').disabled=!cost}
 if(started){paused=true;pulling=false;rec.pause();audio.suspend();release();drag=null}
 $('dismiss').textContent=started?'Resume ↗':'Close ×';$(id).showModal()
}
$('showInfo').onclick=$('pause').onclick=()=>pause('info');$('demoLink').onclick=e=>{e.preventDefault();pause('info');$('demos').scrollIntoView({block:'start'})};$('dismiss').onclick=()=>$('info').close()
$('recallBtn').onclick=()=>{$('info').close();setTimeout(recall,80)}
$('shop').onclick=()=>{const cost=sim.repair();$('shop').textContent=cost?'Paid $'+cost:'Body shop';$('shop').disabled=true;wearLine();if(s.rider.state!=='aboard')$('money').textContent=money(s.total)}
for(const id of ['info','print'])$(id).addEventListener('close',()=>{
 if(paused){audio.resume();rec.resume();lt=logicalTime=performance.now();wake();paused=false}
})
$('pace').onclick=()=>{
 const n=s.pace===.64?'Normal':s.pace===1?'Fast':'Easy'
 s.pace=({Easy:.64,Normal:1,Fast:1.18})[n];$('pace').textContent='Pace · '+n;selection()
}
for(const a of document.querySelectorAll('#info a:not([href^="https"])'))a.onclick=async e=>{
 if(changing){e.preventDefault();return}
 if(started&&zone==='city'&&a.dataset.demo){e.preventDefault();$('info').close();setTimeout(()=>stage(a.dataset.demo),80);return}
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
 map(s)
 wearLine()
 if(frozen){
  const h=frozen.hit,rel=frozen.T-(h?h.t:tape.to),c=s.cab
  $('action').textContent='Resume';$('action').classList.add('glow')
  $('direction').hidden=false;$('arrow').style.transform='none';$('arrow').textContent='↶'
  $('where').textContent='State of affairs · '+(rel<0?'−':'+')+Math.abs(rel).toFixed(2)+' s'+(h?' · '+(h.j/1000).toFixed(1)+' kN·s':'');$('where').classList.remove('upcoming')
  $('speed').hidden=false;$('speed').textContent=Math.round(Math.hypot(c.v,c.lateral)*3.6)+' km/h'
  return
 }
 if($('arrow').textContent!=='↑')$('arrow').textContent='↑'
 $('cab').textContent=film.mode==='Windshield'?'Road':'Cab'
 $('wish').textContent=sim.wish()
 $('hud').classList.toggle('inside',film.mode==='Back seat'||film.mode==='Two-shot')
 const [k,actionLabel]=sim.instruction(),title=pulling?'Braking':withinBrake()?'Pull in':actionLabel,ctx=pulling||title==='Pull in'||k!=='chat'&&k!=='call',c=s.cab,d=s.dest
 if($('action').textContent!==title){$('action').textContent=title;wake()}
 $('action').classList.toggle('glow',ctx)
 const target=s.guide?.target||d
 $('direction').hidden=!target
 if(target){
  const meters=Math.round(s.guide?.meters??Math.hypot(d.x-c.x,d.z-c.z))
  const angle=wrap(Math.atan2(target.x-c.x,c.z-target.z)-c.h)
  $('arrow').style.transform='rotate('+angle+'rad)'
  const hint=turnHint(c,s.guide)
  $('where').textContent=hint?(innerWidth>545&&innerHeight>520?d.name+' · ':'')+hint:d.name+' · '+meters+' m'
  $('where').classList.toggle('upcoming',!!hint)
 }
 const aboard=s.rider.state==='aboard'
 $('meter').classList.toggle('mission',!!$('wish').textContent)
 $('money').textContent=aboard?'$'+s.fare:money(s.total)
 $('ridesDone').textContent=s.trips?s.trips+(s.trips===1?' fare':' fares')+(aboard?' · $'+s.total:''):aboard?'Meter':'For hire'
 $('speed').hidden=false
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
 if(!started||paused||frozen||document.hidden)return
 const now=performance.now(),diff=Math.min(30,(now-logicalTime)/1000)
 logicalTime=now
 if(diff<=0)return
 const keys=controls(),onCruise=cruising
 if(held.size||Object.values(inputs).some(Boolean))wake()
 spare=stepControls(sim,spare+diff,keys,onCruise)
 tape.keep(s)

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
 if(frozen){
  const down=new Set(held.values()),scrub=+(inputs.right||down.has('right')||0)-+(inputs.left||down.has('left')||0)
  if(scrub){frozen.playing=false;go.textContent='Play';frozen.T+=scrub*dt*.8}
  else if(frozen.playing){frozen.T+=dt*.25;if(frozen.T>=tape.to){frozen.playing=false;go.textContent='Play'}}
  frozen.T=Math.max(tape.from,Math.min(tape.to,frozen.T))
  tape.show(s,frozen.T);tape.evidence(s,frozen.hit,frozen.T);world.step(0,s.t,s);dt=1e-6
 }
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
 if(!frames++){$('solo').disabled=$('roll').disabled=false;$('roll').querySelector('span').textContent='Drive';selection()}
}
$('solo').onclick=()=>start(false)
$('roll').onclick=()=>start(zone==='city'&&!demo)
async function start(withFare){
 if(starting)return
 $('solo').disabled=$('showInfo').disabled=true
 starting=true;$('roll').disabled=true;$('roll').querySelector('span').textContent='Checking sound…'
 const [hasAudio]=await Promise.all([audio.open(),prepare()])
 if(document.hidden)await new Promise(resolve=>document.addEventListener('visibilitychange',resolve,{once:true}))
 $('slate').hidden=true;$('hud').hidden=false;wake()
 rec.start();filming=rec.locked
 if(!hasAudio)announce('Voice audio unavailable · Captions on',3900)
 audio.play('door',.5,.55)
 started=true;lt=logicalTime=performance.now();setInterval(advance,1000/50);lastShadow=-2;sim.begin();if(withFare)sim.action('interact');world.step(.001,0,s);haptic(18)
 if(demo)stage(demo)
}
function stage(name){
 if(frozen)thaw()
 const text=sim.stage(name);if(!text)return
 tape.clear();world.step(0,0,s);announce(text,5200);haptic(18)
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
// ?probe exposes the live objects to the console and to tools. Nothing reads it in play.
if(q.has('probe'))globalThis.probe=()=>({sim,s,film,world,rig,rec,tape,frozen,recall,thaw})
world.step(.001,0,s);frame(performance.now())
