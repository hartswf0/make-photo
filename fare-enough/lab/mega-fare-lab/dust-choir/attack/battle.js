'use strict'
// One real-time encounter. Flight, contacts and cooldowns use the same clock.
const hero=makePilot(T,scene),whale=makeBeast(T,scene,height),flock=makeFlock(T,scene,height)
const raids=makeRaiders(T,scene,180),fx=makeBurst(T,scene,height)
const actor=hero.root.position.set(0,height(0,5)-.055,5)
uni.eye.value.copy(actor)
const enemies=[], focus=new V(),projected=new V(),pointer=new T.Vector2()
const canvas=$('view'),pilot=new URLSearchParams(location.search)
const n=Number(pilot.get('seed'))
seed=pilot.has('seed')&&Number.isFinite(n)?n>>>0:(Math.random()*4294967296)>>>0
const counts=[48,84,144],waves=['The scouts','Split sky','The brood']
let time=0,sim=0,wave=0,age=0,hp=100,kills=0,autoplay=pilot.get('auto')!=='0',paused=false,outcome='',gap=0,high=0
let firing=0,press=false,held=false,locked=null,selected=null,volley=0,veil=0,veilCool=0,breachCool=0,quake=null,impact=0,aiming=0
let lens=0,aspect=1,scale=1,sound=null,audio=false,notice='',expires=0,focused=0
let score=0,streak=0,best=0,lastKill=-10,lastUI=-1,meter=0,frames=0
const lockMark=new T.Group()
for(let i=0;i<3;i++){
 const edge=new T.Mesh(new T.RingGeometry(.94,1,15,1,2*pi*i/3,1.24),new T.MeshBasicMaterial({color:0xffe693,transparent:true,opacity:.82,side:T.DoubleSide,depthWrite:false}))
 lockMark.add(edge)
}
scene.add(lockMark)
const attack=$('launch'),shield=$('shield'),breach=$('breach'),bar=$('health')
const setText=(el,t)=>{if(el.textContent!==t)el.textContent=t}
const note=(s,d=1.3)=>{notice=s;expires=sim+d}
const attackButton=(id)=>{const b=$(id);b.classList.add('flash');setTimeout(()=>b.classList.remove('flash'),155)}
function resize(){
 const w=$('frame').clientWidth,h=$('frame').clientHeight
 if(!w||!h)return
 camera.aspect=aspect=w/h
 const d=min(1.52,devicePixelRatio,sqrt(800000/(w*h)))*scale
 renderer.setSize(Math.round(w*d),Math.round(h*d),false)
 camera.updateProjectionMatrix()
}
new ResizeObserver(resize).observe($('frame'));resize()
// Long-exposure tails are placed in world space on moving wings.
const paths=new Float32Array(144*6),colors=new Float32Array(paths.length)
const lines=new T.BufferGeometry(),trail=new T.LineSegments(lines,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.64,depthWrite:false,blending:T.AdditiveBlending}))
lines.setAttribute('position',new T.BufferAttribute(paths,3));lines.setAttribute('color',new T.BufferAttribute(colors,3));trail.frustumCulled=false;scene.add(trail)
function drawTrails(){
 let count=0
 for(const p of flock.birds){
  if(!p.foe&&veil<=0)continue
  const k=6*count++,q=veil>0?.093:.078
  paths[k]=p.x;paths[k+1]=p.y;paths[k+2]=p.z
  paths[k+3]=p.x-p.vx*q;paths[k+4]=p.y-p.vy*q;paths[k+5]=p.z-p.vz*q
  colors[k]=veil>0?.16:1;colors[k+1]=veil>0?1:.76;colors[k+2]=veil>0?.88:.24
 }
 lines.setDrawRange(0,count*2);lines.attributes.position.needsUpdate=lines.attributes.color.needsUpdate=true
}
const veilMesh=new T.Mesh(new T.SphereGeometry(4.45,28,15,pi,pi),new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{clock:{value:0},power:{value:0}},
 vertexShader:`varying vec3 v,n;varying vec2 st;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=p.xyz;n=normalMatrix*normal;st=uv;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 v,n;varying vec2 st;uniform float clock,power;void main(){
 float rim=pow(1.-abs(dot(normalize(n),normalize(v))),3.);
 float stripe=pow(.5+.5*cos(st.y*95.-clock*5.),18.);
 gl_FragColor=vec4(.14,1.,.9,power*(.046+.52*rim+.11*stripe));}`
}))
veilMesh.position.copy(actor);veilMesh.position.y+=1;scene.add(veilMesh)
function begin(i){
 wave=i;age=0;gap=0;locked=null;selected=null;enemies.length=0
 for(let j=0;j<counts[i];j++){
  const boss=i===2&&j===0,lane=j%3,pack=Math.floor(j/(10+i*3)),angle=rand()*pi*2
  const side=lane-1,span=i===1?12:8
  const x0=(side*span+5*sin(pack*2.2)+rand()*6-3)*1.22
  const z0=-23-rand()*16
  const timing=boss?0:pack*(2.88-i*.32)+rand()*1.25
  const life=boss?127:5+i+(j%7===1?2:0)
  enemies.push({x:x0,y:9+7*rand(),z:z0,x0,z0,y0:7+rand()*6,h:pi,bank:0,alive:true,size:boss?4.4:.96+rand()*.48,boss,hp:life,hit:0,stings:0,angle,launch:timing,
    duration:boss?22:5.35-.53*i+rand()*1.55,sway:(1+rand()*2.4)*(j%2?1:-1),pursuit:0,priority:0,d:50})
 }
 note(waves[i],2);sound?.strike(i+1)
}
function reset(){
 time=sim=0;hp=100;kills=score=best=streak=0;outcome='';lastKill=-10;lastUI=-1
 impact=veil=veilCool=breachCool=volley=aiming=firing=0;press=held=false;quake=null
 for(let p of flock.birds){p.foe=null;p.cool=0}
 fx.update(12)
 begin(0);pause(false);setText(attack,'Strike');setText($('auto'),'Auto')
}
function end(win){
 outcome=win?'Ridge held':'Ridge lost';veil=0;lastUI=-1
 press=held=false;firing=0;locked=selected=null
 for(const e of enemies)e.alive=false
 for(const p of flock.birds)p.foe=null
 setText(attack,'Again');setText($('auto'),'Report')
 sound?.strike(win?3:1)
}
function dispatch(){
 if(veil>0||outcome||gap)return
 const group=enemies.filter(e=>e.alive&&((e.d<(e.boss?29:12.5)&&age>=e.launch-.3)||(locked?.alive&&hypot(e.x-locked.x,e.y-locked.y,e.z-locked.z)<6)))
 if(!group.length)return
 for(const e of group){
   let target=locked?.alive?hypot(e.x-locked.x,e.y-locked.y,e.z-locked.z):0
   e.priority=e.d*.7+target*.89-(e.boss?4:0)
 }
 group.sort((a,b)=>a.priority-b.priority)
 let sent=0
 for(const p of flock.birds){
  if(p.cool>0||p.foe)continue
  let found=null
  for(const e of group){
   if(e.pursuit>=min(e.boss?10:4,e.hp))continue
   found=e;break
  }
  if(!found)break
  p.foe=found;found.pursuit++
  if(++sent===10)break
 }
}
function protect(){
 if(veilCool>0||paused||outcome)return
 veil=3;veilCool=9;locked=null
 for(let p of flock.birds){p.foe=null;p.cool=0}
 sound?.strike(2);note('Veil raised');attackButton('shield')
}
function summon(){
 if(breachCool>0||paused||outcome)return
 let target=locked?.alive?locked:enemies.filter(e=>e.alive).sort((a,b)=>a.d-b.d)[0]
 if(!target)return
 breachCool=13
 quake={x:clamp(target.x,-10,10),z:clamp(target.z,-23,-9),age:0,started:false,sign:target.x>=0?1:-1}
 sound?.strike(3);note('Breach');attackButton('breach')
}
function destroy(e,guard=false){
 e.alive=false;kills++
 streak=sim-lastKill<1.1?streak+1:1;best=max(best,streak);lastKill=sim
 score+=(e.boss?1200:80)+min(20,streak)*5
 sound?.contact(e.x,e.d,guard?1:e.boss?2:0)
 fx.hit(e.x,e.y,e.z,e.boss?3:1,guard?'shield':'fire')
 impact=max(impact,e.boss?.5:.036)
 if(e.boss){note('Crown down');sound?.strike(3)}
}
function enemyStep(dt){
 let danger=0,living=0,close=0
 for(const e of enemies){
  if(!e.alive)continue
  e.pursuit=0;e.stings=0;e.hit=max(0,e.hit-4.7*dt)
  const u=clamp((age-e.launch)/e.duration)
  const f=e.boss?pow(u,4):u*(1.37-.37*u),w=age*.83+e.angle
  const x=e.x,z=e.z
  e.z=(e.boss?-18:e.z0+2.65*sin(w))*(1-f)+actor.z*f
  e.x=(e.boss?7*sin(age*.51):e.x0+3.5*cos(w)+e.sway*sin(10*u))*(1-f)
  const floor=height(e.x,e.z)
  e.y=max(floor+.64,(e.boss?11+sin(w):e.y0+1.92*sin(w*1.35)+1.15*sin(u*8))*(1-f)+(actor.y+1.23)*f)
  e.h=clamp(atan2(e.x-x,max(.03,e.z-z)),-1.09,1.09)
  e.bank=-.41*e.h+.27*sin(1.83*w)
  e.d=hypot(e.x,e.y-actor.y-1,e.z-actor.z)
  if(veil>0&&e.d<5.1&&!e.boss){destroy(e,true);continue}
  if(quake?.started&&!e.blast&&hypot(e.x-quake.x,e.z-quake.z)<min(19,(quake.age-.42)*21)){
    e.blast=true;e.hp-=e.boss?59:12;e.hit=1
    if(e.hp<=0){destroy(e);continue}
  }
  if(veil>0&&e.d<5.1&&e.boss){
    e.launch+=dt*2.8;e.hp-=dt*35;e.hit=1
    if(e.hp<=0)destroy(e,true)
    else living++
    continue
  }
  if(e.d<1.12||u===1){
    e.alive=false;hp=max(0,hp-(e.boss?52:wave+5));impact=.58;sound?.contact(0,0,2);streak=0;fx.hit(e.x,e.y,e.z,.72,'fire')
    if(hp===0){end(false);return}continue
  }
  living++;if(e.d<9)danger++;if(e.d<24)close++
 }
 if(autoplay&&living){
   if(danger>=3&&!veilCool)protect()
   if(close>=14&&!breachCool&&!veil&&age>3)summon()
 }
 if(!living&&!gap){
   if(wave===2){end(true);return}
   gap=2.35;note('Wave cleared',2.35);hp=min(100,hp+14)
 }
}
function whaleStep(dt){
 let x,z,h,b
 if(quake){
  let q=quake;q.age+=dt
  if(q.age>=.42&&!q.started){
    q.started=true;fx.wave(q.x,q.z,19);fx.hit(q.x,height(q.x,q.z)+.38,q.z,2)
    impact=.43;for(const e of enemies)e.blast=false
  }
  x=q.x+q.sign*(q.age-.42)*8;z=q.z+2*sin(q.age);h=q.sign*1.47
  b=clamp(q.age*1.77)*clamp((4-q.age)*1.35)
  if(q.age>=4)quake=null
 }else{
  x=cos(time*.31)*21;z=-19+2*sin(time*.31);h=sin(time*.31)>0?-1.5:1.5
  b=outcome?.89:.52*clamp(1-time*.33)
 }
 whale.update(dt,time,x,z,h,b,actor)
}
function update(dt){
 if(paused)return
 time+=dt;uni.t.value=time;uni.sunset.value=wave*.33
 impact*=exp(-dt*6.8)
 if(!outcome){
  sim+=dt;age+=dt
  veil=max(0,veil-dt);veilCool=max(0,veilCool-dt);breachCool=max(0,breachCool-dt)
  firing=max(0,firing-dt);volley=max(0,volley-dt);aiming=max(0,aiming-dt)
  if(gap>0){gap=max(0,gap-dt);if(!gap)begin(wave+1)}
  whaleStep(dt);enemyStep(dt)
  for(let p of flock.birds){
    if(p.foe?.alive)p.foe.pursuit++;else p.foe=null
    p.cool=max(0,(p.cool||0)-dt)
  }
  if((press||locked&&firing>0)&&(!locked?.alive||aiming<=0)){selectTarget();aiming=.12}
  if(!press&&!firing)locked=null
  if((autoplay||press||held||firing>0)&&volley<=0&&!outcome){
   dispatch();volley=autoplay?.25:.215
  }
 }else whaleStep(dt)
 flock.update(dt,time,actor,veil>0)
 for(let e of enemies)if(e.alive&&e.stings){
  e.hp-=e.stings;e.hit=1
  if(e.hp<=0)destroy(e)
  else if(e.stings>1)fx.hit(e.x,e.y,e.z,.38,'shield')
 }
 raids.draw(enemies,time);drawTrails();fx.update(dt)
 veilMesh.visible=veil>0;veilMesh.material.uniforms.clock.value=time;veilMesh.material.uniforms.power.value=min(1,veil*3)
 hero.root.rotation.y=ease(hero.root.rotation.y,locked?.alive?-atan2(locked.x,5-locked.z):.08*sin(time),1-exp(-dt*8))
 hero.update(dt,time,0,1);hero.command(dt,time,veil>0||firing>0||held||press||lines.drawRange.count?1:0,veil>0,locked);hero.root.rotation.x=-impact*.18;uni.eye.value.copy(actor)
 const hostility=veil>0?'veil':outcome?'guide':'call'
 sound?.update(dt,time,0,quake?8:35,quake?.started?1:impact,hostility)
 viewStep()
 lockMark.visible=!!(locked?.alive&&(press||firing>0)&&!veil)
 if(lockMark.visible){
  lockMark.position.set(locked.x,locked.y,locked.z);lockMark.quaternion.copy(camera.quaternion)
  lockMark.rotateZ(time*1.85);lockMark.scale.setScalar(max(locked.size*.89,lockMark.position.distanceTo(camera.position)*.036))
 }
 renderUI()
}
function viewStep(){
 const narrow=aspect<.82,high=lens===1
 let r=impact,pan=.35*sin(time*.32)
 camera.position.set((high?4:narrow?.92:1.94)+pan+sin(time*50)*r*.22,actor.y+(high?16:narrow?2.28:2.63)+r*.22*cos(time*63),actor.z+(high?11.4:narrow?7.5:8.74))
 camera.fov=high?62:narrow?62:46
 camera.updateProjectionMatrix()
 focus.set(.15,actor.y+(high?1.85:2.55),high?-9:-5.1)
 camera.lookAt(focus);camera.updateMatrixWorld();sky.position.copy(camera.position)
}
function renderUI(){
 if(time-lastUI<.079&&!outcome)return
 lastUI=time
 setText($('wave'),outcome||'Wave '+(wave+1)+' / 3')
 setText($('hp'),hp+'%');bar.style.transform='scaleX('+hp/100+')';bar.style.background=hp>35?'#8ce5cc':'#ff6341'
 setText($('status'),outcome?score+' pts':enemies.filter(e=>e.alive).length+' left')
 setText($('alert'),outcome?kills+' down':paused?'Paused':sim<expires?notice:veil?'Veil '+veil.toFixed(1)+'s':autoplay?'Drag to attack':press||firing||held?'Swarm engaged':'Hold to strike')
 for(const [b,c,k,name] of [[shield,veilCool,9,'Veil'],[breach,breachCool,13,'Whale']]){
  b.disabled=c>0||!!outcome||paused
  b.lastElementChild.style.transform='scaleX('+(1-c/k)+')'
  setText(b.firstElementChild,c?name+' '+Math.ceil(c):name)
 }
 $('auto').classList.toggle('on',autoplay&&!outcome)
 $('auto').setAttribute('aria-pressed',String(autoplay))
 attack.disabled=paused
}
function pause(b){
 paused=b;press=held=false
 $('pause').setAttribute('aria-label',paused?'Resume battle':'Pause battle')
 $('pause').querySelector('path').setAttribute('d',paused?'M6 4L19 12L6 20Z':'M8 5v14M16 5v14')
 sound?.toggle(audio&&!paused);lastUI=-1;renderUI()
}
function manual(){autoplay=false;expires=0}
function book(b){
 $('book').hidden=!b;pause(b)
 $('stats').textContent=kills+' down · Best chain '+best+' · '+score+' pts'
 resize()
}
function selectTarget(){
 let best=1e6;locked=null
 for(let e of enemies){
  if(!e.alive)continue
  projected.set(e.x,e.y,e.z).project(camera)
  const d=hypot((projected.x-pointer.x)*aspect,projected.y-pointer.y)+e.d*.001
  if(d<best){best=d;locked=e}
 }
}
function point(e){
 const r=canvas.getBoundingClientRect()
 pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);selectTarget()
}
function fire(){if(!paused&&!outcome){manual();firing=3.25;attackButton('launch')}}
canvas.onpointerdown=e=>{
 if(paused||outcome||!e.isPrimary)return
 canvas.setPointerCapture(e.pointerId);press=true;fire();point(e)
}
canvas.onpointermove=e=>{if(press&&e.isPrimary)point(e)}
canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=()=>{press=false}
attack.onpointerdown=e=>{if(!outcome){attack.setPointerCapture(e.pointerId);held=true;fire()}}
attack.onpointercancel=attack.onlostpointercapture=attack.onpointerup=()=>{held=false}
attack.onclick=()=>{if(outcome){manual();reset()}else{locked=enemies.filter(e=>e.alive).sort((a,b)=>a.d-b.d)[0];if(locked){projected.set(locked.x,locked.y,locked.z).project(camera);pointer.set(projected.x,projected.y)}fire()}}
shield.onclick=()=>{manual();protect()}
breach.onclick=()=>{manual();summon()}
$('auto').onclick=()=>{
 if(outcome)return book(true)
 if(paused)book(false)
 autoplay=!autoplay;note(autoplay?'Auto engaged':'Hold to strike')
}
$('lens').onclick=()=>{lens=1-lens;setText($('lensname'),lens?'Aerial':'Ridge');viewStep();renderer.render(scene,camera)}
$('help').onclick=()=>book($('book').hidden)
$('close').onclick=()=>book(false)
$('restart').onclick=()=>{book(false);reset()}
$('pause').onclick=()=>{$('book').hidden=true;pause(!paused)}
$('sound').onclick=()=>{
 if(!sound)sound=makeScore()
 audio=!audio;sound.toggle(audio&&!paused)
 $('sound').classList.toggle('on',audio);$('sound').setAttribute('aria-pressed',String(audio))
}
window.addEventListener('keydown',e=>{
 let k=e.key.toLowerCase()
 if(k===' '&&!e.repeat){e.preventDefault();held=true;fire()}
 if(!e.repeat&&k==='v')shield.click()
 if(!e.repeat&&k==='w')breach.click()
 if(!e.repeat&&k==='p')$('pause').click()
})
window.onkeyup=e=>{if(e.key===' ')held=false}
window.onblur=()=>{press=held=false}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)})
let then=0,carry=0
function frameLoop(now){
 const dt=clamp((now-then)/1000,0,.12);then=now
 if(!paused){
  carry+=dt
  while(carry>=1/45){update(1/45);carry-=1/45}
  renderer.render(scene,camera)
  meter+=dt
  if(++frames===32){
   if(meter>1.12&&scale>.64){scale*=.83;resize()}
   else if(meter<.62&&scale<.94){scale=min(1,scale*1.06);resize()}
   frames=meter=0
  }
 }
 requestAnimationFrame(frameLoop)
}
reset();update(.02);requestAnimationFrame(frameLoop)
