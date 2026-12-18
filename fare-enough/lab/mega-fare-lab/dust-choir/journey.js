'use strict'
const hero=makePilot(T,scene),whale=makeBeast(T,scene,height),flock=makeFlock(T,scene,height)
let riding=false,rideSpeed=0,rideTimer=0,time=0, x=0,z=5,h=0,speed=0,autopilot=true,chapter=0,lens=0,formation='guide',bx=-8,bz=-17,bh=1.18,breach=.94,hold=0,signal=0,callX=0,callZ=0,score=null,sounding=false,ptr=null,dx=0,dy=0,camAngle=0,resizeScale=1
const keys=new Set,aim=new V(),loc=new V(),path=[],marks=[...$('marks').children],lensNames=['Trail','Aerial','Whale','Orbit'],record=[]
let flight=-1,msg='',until=0,camInit=true,aspect=1
function size(){
 let w=$('frame').clientWidth,h=$('frame').clientHeight
 if(!w||!h)return
 aspect=w/h;camera.aspect=aspect;camera.updateProjectionMatrix()
 let d=min(1.6,devicePixelRatio,sqrt(1100000/(w*h)))*resizeScale
 renderer.setSize(Math.round(w*d),Math.round(h*d),false)
}
new ResizeObserver(size).observe($('frame'));size()
function tell(s,d=2){msg=s;until=time+d}
function auto(enabled){
 autopilot=enabled
 $('guideMode').classList.toggle('on',enabled)
 $('guideMode').textContent=riding?'↻  Again':chapter===3?'Ride ↗':enabled?'Ⅱ  Auto':'▶  Auto'
}
function mode(f){
 formation=f
 for(let b of document.querySelectorAll('[data-flock]'))b.classList.toggle('on',b.dataset.flock===f)
}
function changeLens(i){flight=-1;lens=i;$('viewname').textContent=lensNames[lens];camInit=true}
function call(a,b){
 mode('call');callX=a;callZ=b;signal=7.5;score?.strike(1)
 tell('Calling the kiln whale')
}
function home(){
 time=0;x=0;z=5;riding=false;rideTimer=0;rideSpeed=0;hero.root.rotation.set(0,0,0);$('hint').textContent='Drag to steer · Tap the sand to call';h=0;speed=0;chapter=0;hold=0;signal=0;bx=-8;bz=-17;bh=1.18;breach=.94;camAngle=0;until=0;record.length=0;trace.count=0;stepIndex=stride=0
 for(let i=0;i<3;i++){marks[i].classList.remove('fill');sites[i].token.children.forEach((c,n)=>c.material.color.set([0xffe6a1,0xffb24e,0xfff3b0][n]))}
 $('log').textContent='No gates sounded yet.';mode('guide');auto(true);changeLens(0);book(false)
}
function update(dt){
 time+=dt;uni.t.value=time
 if(riding){rideStep(dt);return}
 let goal=sites[min(chapter,2)],dist=hypot(goal.x-x,goal.z-z),dir=atan2(goal.x-x,z-goal.z)
 let ax=dx+(keys.has('d')?1:0)-(keys.has('a')?1:0),ay=dy+(keys.has('w')?1:0)-(keys.has('s')?1:0)
 let wanted=h,mag=clamp(hypot(ax,ay))
 if(autopilot){
   wanted=bypass(goal,dir);mag=hold>0||time<2.75||chapter===3?0:clamp((dist-10)*.085,.34,.57)
 }else if(mag>.06)wanted=atan2(ax,ay)+manualAxis
 h+=wrap(wanted-h)*(1-exp(-dt*7.5))
 speed=ease(speed,mag*8.7,1-exp(-dt*(mag?4:8)))
 let nx=clamp(x+speed*sin(h)*dt,-43,43),nz=clamp(z-speed*cos(h)*dt,-116,47)
 for(let gate of sites){
   if(abs(nx-gate.x)<9.1&&abs(nx-gate.x)>1.24&&abs(nz-gate.z)<(abs(nx-gate.x)>3.45?5.75:2.34)){
    if(abs(x-gate.x)<1.25||abs(x-gate.x)>9.09)nx=x;else nz=z
   }
 }
 x=nx;z=nz
 if(chapter<3&&dist<14&&hold<=0){
   marks[chapter].classList.add('fill')
   record.push(goal.name+' · '+time.toFixed(1)+' s · '+goal.y.toFixed(1)+' m elevation')
   $('log').textContent=record.join('\n')
   chapter++;hold=6;call(x+sin(dir+.96)*15,z-cos(dir+.96)*15);auto(autopilot)
   tell(chapter===3?'Gates open · Ride the whale':'Gate '+chapter+' answered',4)
   score?.strike(chapter)
 }
 if(hold>0){hold-=dt;if(hold<=0&&formation==='call')mode('guide')}
 signal=max(0,signal-dt)
 if(formation==='call'&&!signal)mode('guide')
 trackStep(dt)
 let y=height(x,z);hero.root.position.set(x,y-.055,z);hero.root.rotation.y=-h;hero.update(dt,time,speed,.7+.27*sin(time*.54));uni.eye.value.copy(hero.root.position)
 for(let i=0;i<3;i++){
  let token=sites[i].token;token.rotation.y=sin(time*.6+i)*.72;token.position.y=sites[i].y+7+.34*sin(time*1.8+i)
  token.children[1].rotation.y=time*.94
  if(i<chapter)token.children.forEach(c=>c.material.color.set(0x93ffed))
 }
 let tx=formation==='call'?callX:goal.x,tz=formation==='call'?callZ:goal.z
 if(chapter===3&&formation==='guide'){tx=x+12*sin(.43*time);tz=z+12*cos(.43*time)}
 flock.update(dt,time,x,z,tx,tz,formation)
 let chasing=formation==='call', wx=chasing?tx:x+22*sin(.245*time-.2),wz=chasing?tz:z-13-8*cos(time*.34)
 let turn=wrap(atan2(wx-bx,bz-wz)-bh)
 bh+=clamp(turn,-1.2,1.2)*dt*(chasing?1.74:1)
 let whspd=chasing?clamp(hypot(wx-bx,wz-bz)*.86,3,13):5.7
 bx+=sin(bh)*dt*whspd;bz-=cos(bh)*dt*whspd
 let proximity=hypot(x-bx,z-bz)
 breach=ease(breach,formation==='veil'||proximity<4?0:chasing||time<7?1:clamp(.39+.67*cos(.45*time-1)),1-exp(-dt*2.8))
 whale.update(dt,time,bx,bz,bh,breach,hero.root.position)
 score?.update(dt,time,speed,proximity,breach,formation)
 uni.sunset.value=ease(uni.sunset.value,chapter/3,dt*.8)
 if(time>until)$('station').textContent=chapter===3?'Crossing complete':goal.name
 else $('station').textContent=msg
 $('distance').textContent=chapter===3?'3 / 3':hold>0?chapter+' / 3':Math.round(dist)+' m'
 cameraStep(dt,dir,y)
}
function cameraStep(dt,dir,y){
 let high=aspect<.88,fac=camInit?1:1-exp(-dt*5), wanted=autopilot?dir:h
 if(!autopilot)wanted=manualAxis
 if(autopilot&&(hold>0||chapter===3))wanted=atan2(sites[chapter-1].x-x,z-sites[chapter-1].z)+.35
 if(time<2.3&&autopilot)wanted=0
 camAngle+=wrap(wanted-camAngle)*(1-exp(-dt*2.7))
 let az=camAngle,range=high?6.1:7.1,up=2.16,look=1.55,offset=high?.57:1.45
 let fov=high?59:44
 if(lens===1){range=16;up=21;offset=0;look=1.8;fov=56}
 if(lens===3){az=time*.29;range=4.8;up=1.54+.59*sin(.7*time);offset=0;look=1.21}
 if(hold>0&&lens===0&&autopilot){range=6;up=2.7;look=high?2.1:1.66;offset=.7;range=high?7.4:8.4;fov=high?64:51}
 let cx=x-range*sin(az)+offset*cos(az),cz=z+range*cos(az)+offset*sin(az)
 loc.set(cx,max(y+up,height(cx,cz)+1.3),cz)
 let add=lens===1?5:0
 aim.set(x+sin(az)*add,y+look,z-cos(az)*add)
 if(lens===0){
   aim.x+=offset*cos(az)*.88;aim.z+=offset*sin(az)*.88
   aim.y+=.32+clamp((height(cx,cz)-y)*.13,-.19,.24)
 }
 if(lens===2){
   cx=bx+cos(bh)*11+sin(bh)*7;cz=bz+sin(bh)*11-cos(bh)*7
   loc.set(cx,max(whale.head.y+4,height(cx,cz)+2),cz);aim.copy(whale.head);aim.y=max(aim.y+1,height(bx,bz)+.5)
 }
 if(riding&&lens!==1){
   let a=h+(lens===3?time*.35:lens===2?2.5:-1.04),r=lens===2?13:lens===3?11:high?12:14
   loc.set(x-r*sin(a),y+(lens===2?1:4.8),z+r*cos(a));aim.set(x,y+.35,z)
   fov=high?53:40
 }
 if(flight>=0){
   let u=min(flight/3,path.length-1),a=path[min(path.length-2,Math.floor(u))],b=path[min(path.length-1,Math.floor(u)+1)],k=u>=path.length-1?1:u%1
   k=k*k*(3-2*k);loc.copy(a.pos).lerp(b.pos,k);aim.copy(a.tgt).lerp(b.tgt,k);fov=ease(a.fov,b.fov,k);fac=1
   flight+=dt;if(u>=path.length-1){flight=-1;tell('Camera path complete')}
 }
 camera.position.lerp(loc,fac)
 camera.position.y=max(height(camera.position.x,camera.position.z)+.67,camera.position.y)
 if(!riding&&flight<0&&(lens===0||lens===3)){
  for(const gate of sites){
   for(let i=1;i<14;i++){
    const k=i/14
    let gx=abs(ease(x,camera.position.x,k)-gate.x),gz=abs(ease(z,camera.position.z,k)-gate.z)
    if(gx<9&&gx>1.1&&gz<(gx>3.45?5.7:2.4)){
     let b=max(.01,k-.1)
     camera.position.x=ease(x,camera.position.x,b);camera.position.z=ease(z,camera.position.z,b)
     camera.position.y=max(camera.position.y,y+4.4)
     aim.x=x;aim.z=z;aim.y=y+1
     break
    }
   }
  }
  for(let i=1;i<=12;i++){
   const k=i/13,hy=height(ease(x,camera.position.x,k),ease(z,camera.position.z,k))
   camera.position.y=max(camera.position.y,(hy+.17-(y+.41)*(1-k))/k)
  }
  if(lens===0)aim.y=min(aim.y,y+1.22+.12*range)
 }
 camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(aim)
 sky.position.copy(camera.position);camInit=false
}
function mountWhale(){
 riding=true;rideTimer=0;rideSpeed=5;hold=0;signal=0;mode('guide');changeLens(0);auto(true)
 bx=x;bz=z;bh=pi;camAngle=pi;breach=1
 $('hint').textContent='Drag sideways to steer · Push up to race'
 tell('Ride · Drag to steer',4)
 score?.strike(3)
}
const socket=new V()
function rideStep(dt){
 rideTimer+=dt
 let steer=clamp(dx+(keys.has('d')?1:0)-(keys.has('a')?1:0),-1,1)
 let drive=clamp(dy+(keys.has('w')?1:0)-(keys.has('s')?1:0),-1,1)
 rideSpeed=ease(rideSpeed,8+drive*6,dt*2)
 let steerH=bh+steer*1.35*dt
 if(!steer){
  let a=rideTimer*.252
  steerH+=clamp(wrap(atan2(30*sin(a)-bx,bz+39+46*cos(a))-bh),-1.15,1.15)*dt
 }
 let pushX=0,pushZ=0
 for(let gate of sites){
  let gx=bx-gate.x,gz=bz-gate.z,d=max(.01,hypot(gx,gz))
  let danger=clamp((24-d)/9)
  pushX+=gx/d*danger*1.36;pushZ+=gz/d*danger*1.36
 }
 pushX-=Math.sign(bx)*clamp((abs(bx)-27)/8)*2
 pushZ-=Math.sign(bz+37)*clamp((abs(bz+37)-52)/11)*2
 if(pushZ||pushX){
  let avoid=wrap(atan2(sin(steerH)+pushX,cos(steerH)-pushZ)-bh)
  steerH=bh+clamp(avoid,-2.6*dt,2.6*dt)
 }
 h=bh=steerH
 bx+=sin(h)*dt*rideSpeed;bz-=cos(h)*dt*rideSpeed
 x=bx;z=bz;breach=.97+.03*sin(time*1.7)
 whale.update(dt,time,x,z,h,breach,hero.root.position,true)
 let crest=whale.crest
 socket.set(1.08,2.27,-.52).applyQuaternion(crest.quaternion).add(whale.head)
 hero.root.position.copy(socket);hero.root.quaternion.copy(crest.quaternion);hero.update(dt,time,0,1)
 uni.eye.value.set(500,0,500);score?.update(dt,time,0,1,breach,formation)
 signal=max(0,signal-dt);if(formation==='call'&&!signal)mode('guide')
 let a=h+2.4*sin(time)
 flock.update(dt,time,x,z,x+sin(formation==='call'?a:h)*24,z-cos(formation==='call'?a:h)*24,formation)
 $('station').textContent=time<until?msg:'Riding the kiln whale'
 $('distance').textContent=Math.round(rideSpeed*3.6)+' km/h'
 cameraStep(dt,h,socket.y)
}
// A short detour if free exploration left a tower between Osa and the next gate.
function bypass(goal,direct){
 let hit=null,nearest=Infinity
 for(const p of sites){
   if(p===goal)continue
   let vx=goal.x-x,vz=goal.z-z,u=clamp(((p.x-x)*vx+(p.z-z)*vz)/(vx*vx+vz*vz||1))
   if(u<nearest&&u>0&&abs(x+vx*u-p.x)<10.1&&abs(z+vz*u-p.z)<7.4){nearest=u;hit=p}
 }
 if(!hit)return direct
 if(abs(x-hit.x)<10){
  if(abs(z-hit.z)<6.2)return z>=hit.z?pi:0
  return atan2((x>=hit.x?12:-12)+hit.x-x,z-hit.z-(z>hit.z?7:-7))
 }
 return atan2((x>=hit.x?11:-11)+hit.x-x,z-hit.z-(goal.z>hit.z?9:-9))
}
let manualAxis=0
function manual(){if(riding)return;if(autopilot||lens>1)manualAxis=camAngle;if(lens>1)changeLens(0);auto(false);flight=-1;hold=0}
let turnTouch=null
const screen=$('view')
screen.onpointerdown=e=>{if(ptr){manual();ptr.moved=true;turnTouch={id:e.pointerId,x:e.clientX};screen.setPointerCapture(e.pointerId)}if(!ptr){screen.setPointerCapture(e.pointerId);ptr={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}}}
screen.onpointermove=e=>{
 if(e.pointerId===turnTouch?.id){manualAxis-=(e.clientX-turnTouch.x)*.009;turnTouch.x=e.clientX;return}
 if(e.pointerId!==ptr?.id)return
 let a=e.clientX-ptr.x,b=e.clientY-ptr.y
 if(!ptr.moved&&hypot(a,b)>7){manual();ptr.moved=true}
 if(ptr.moved){dx=a/69;dy=-b/69}
}
function end(e){
 if(e.pointerId===turnTouch?.id){turnTouch=null;return}
 if(e.pointerId!==ptr?.id)return
 if(!ptr.moved&&e.type==='pointerup'&&riding){call(x+sin(h)*16,z-cos(h)*16)}else if(!ptr.moved&&e.type==='pointerup'){
  let r=screen.getBoundingClientRect(),q=new V((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2,.5).unproject(camera).sub(camera.position).normalize()
  let v=new V()
  for(let i=.5;i<=47;i+=.5){v.copy(camera.position).addScaledVector(q,i);if(v.y<height(v.x,v.z))break}
  call(v.x,v.z)
 }
 turnTouch=ptr=null;dx=dy=0
}
screen.onpointerup=screen.onpointercancel=screen.onlostpointercapture=end
window.onkeydown=e=>{let k=e.key.toLowerCase();if('wasd'.includes(k)&&!e.ctrlKey&&!e.metaKey){manual();keys.add(k)}if(k==='c')capture();if(k==='arrowleft'||k==='arrowright'){manual();manualAxis+=k==='arrowleft'?-.12:.12}}
window.onkeyup=e=>keys.delete(e.key.toLowerCase())
window.onblur=()=>{keys.clear();dx=dy=0;ptr=null}
$('guideMode').onclick=()=>{if(riding)home();else if(chapter===3)mountWhale();else if(autopilot)manual();else{changeLens(0);auto(true)}}
$('lens').onclick=()=>changeLens((lens+1)%4)
for(let b of document.querySelectorAll('[data-flock]'))b.onclick=()=>{
 let m=b.dataset.flock
 if(m==='call')call(x+sin(camAngle)*10,z-cos(camAngle)*10)
 else{mode(m);tell(m==='veil'?'Veil · quiet crossing':'Follow the locusts')}
}
$('sound').onclick=()=>{sounding=!sounding;if(!score)score=makeScore();score.toggle(sounding);$('sound').classList.toggle('on',sounding);$('sound').setAttribute('aria-pressed',sounding)}
function book(b){$('book').hidden=!b;$('studio').classList.toggle('on',b);$('studio').setAttribute('aria-expanded',b)}
$('studio').onclick=()=>book($('book').hidden);$('close').onclick=()=>book(false);$('restart').onclick=home
function capture(){
 renderer.render(scene,camera)
 if(path.length>=16)path.shift()
 path.push({pos:camera.position.clone(),tgt:aim.clone(),fov:camera.fov,thumb:screen.toDataURL('image/jpeg',.91)})
 refresh();tell('View saved · '+path.length)
}
function refresh(){
 $('reel').replaceChildren();$('count').textContent=path.length?'Shots '+path.length:'Capture'
 $('fly').disabled=path.length<2;$('clear').disabled=$('save').disabled=!path.length
 $('still').style.display=path.length?'inline-flex':'none'
 $('tip').textContent=path.length?'Select a frame to save its photo.':'Use the camera button to collect views.'
 path.forEach((p,i)=>{
   let b=document.createElement('button'),img=document.createElement('img');img.src=p.thumb;img.alt='Frame '+(i+1)
   b.appendChild(img);$('reel').appendChild(b)
   b.onclick=()=>{$('still').href=p.thumb;$('still').textContent='Save still '+(i+1)}
   if(i===path.length-1)b.onclick()
 })
}
$('snap').onclick=capture
$('clear').onclick=()=>{path.length=0;flight=-1;refresh()}
$('fly').onclick=()=>{book(false);flight=0}
$('save').onclick=()=>{
 let blob=new Blob([path.map((p,i)=>'0 !MENTO SHOT "Dust '+(i+1)+'" POS '+p.pos.toArray().map(n=>n.toFixed(4)).join(' ')+' TGT '+p.tgt.toArray().map(n=>n.toFixed(4)).join(' ')+' LENS '+(12/Math.tan(p.fov*pi/360)).toFixed(2)).join('\n')],{type:'text/plain'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Dust-Choir.mpd';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
let last=performance.now(),frameCount=0,period=0
function tick(now){
 let elapsed=(now-last)*.001;last=now;let rem=clamp(elapsed,.001,.12)
 while(rem>.0001){let dt=min(rem,.033);update(dt);rem-=dt}
 renderer.render(scene,camera)
 period+=min(elapsed,.2)
 if(++frameCount===40){
  if(period>1.48&&resizeScale>.65){resizeScale*=.84;size()}
  else if(period<.81&&resizeScale<.93){resizeScale=min(1,resizeScale*1.06);size()}
  frameCount=period=0
 }
 requestAnimationFrame(tick)
}
home();refresh()
if(new URLSearchParams(location.search).has('ride')){
 x=-18;z=-20;mountWhale()
}
requestAnimationFrame(tick)
