// Cross Country input adapter. The simulation owns every load, vehicle and animal.
api.controls=(()=>{
 const paths={
  Drive:'M3 16v-5h11V5h4l4 6v5h-2m-5 0H9M3 11V7h7l3 4M8 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m12 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  Walk:'M15 4a1.6 1.6 0 1 1-3.2 0A1.6 1.6 0 0 1 15 4M6 13l2-4 5-1 3 4 4 1m-7-5-2 6 5 3 1 5m-6-8-2 5-5 2',
  Animal:'M6 17q6-12 12 0c3 6-3 3-6 3s-9 3-6-3M5 10a1.4 2 0 1 1-2.8 0A1.4 2 0 1 1 5 10m6-4a1.5 2.2 0 1 1-3 0 1.5 2.2 0 1 1 3 0m6 0a1.5 2.2 0 1 1-3 0 1.5 2.2 0 1 1 3 0m5 4a1.4 2 0 1 1-2.8 0 1.4 2 0 1 1 2.8 0',
  Forge:'M3 21h18M5 21V4h14v17M12 4v6m-4 0h8M8 17h8',
  Yard:'M3 6h6m4 0h8M3 12h12m4 0h2M3 18h3m4 0h11M9 4v4h4V4ZM15 10v4h4v-4ZM6 16v4h4v-4Z',
  hook:'M12 2v6m-3 0h6v3H9zM12 11v2a4.5 4.5 0 1 1-5 4l2 1',
  release:'M5 5 2 2m9 2v-2m6 4 3-3M8 9h6v3H8zM11 12v2a4.5 4.5 0 1 1-5 4l2 1',
  arrow:'M5 15l7-7 7 7',play:'M7 4v16l13-8z',stop:'M5 5h14v14H5Z',
  bin:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
  dig:'M2 18h20M2 11h5l5-8 6 10m3-4v6h-6l6-6ZM4 11v4h5v-4Z'
 };
 const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>';
 const stick=$('stick'),knob=$('knob'),nav=$('deckNav'),action=$('action'),subA=$('subA'),subB=$('subB');
 stick.insertAdjacentHTML('afterbegin',icon('arrow').repeat(4));
 const set=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str};
 const labels=['Drive','Walk','Animal','Forge','Yard'];
 let sheetName='',page=0,items=[],iconNow='',assist=false,slowSteer=false,armBank=0;
 let pointer=null,x=0,y=0,braking=false,latched=false,padX=0,padY=0,padBrake=false;
 let manual=false,direction=0,depth=0,peak=0,rate=1;
 const mode=()=>manual?'Forge':foot?'Walk':animal()||watch?.name?'Animal':watch?'Yard':'Drive';
 const ready=()=>manual&&crush>=5;
 const hooked=()=>dist(wreck.position.clone().add(vector(wreck.rotation.y,2.35)),worldPt(garage.tip))<=2.2;
 const near=()=>reach(wreck.position,-22,9)<10;
 const mask=()=>sheetName||still||document.hidden;
 function park(){
  x=y=0;pointer=null;latched=braking=false;knob.style.transform='';knob.classList.remove('on');subB.classList.remove('active')
 }
 function clear(){
  park();padX=padY=0;padBrake=false;direction=0;
  if(!crush)manual=false;
 }
 function reset(){clear();manual=false;depth=peak=0;rate=1;armBank=0}
 function cancel(){
  const restore=manual;release();manual=restore;running=false;direction=0;sync()
 }
 function leave(){sheetName='';page=0;showDeck();sync()}
 function choose(fn){leave();fn();sync()}
 function switchMode(i){
  if(crush&&i!==3&&i!==4){notify('Raise the press and finish first.');return}
  if(i===0){if(mode()==='Drive')menu('rigs');else pick(driver.i)}
  if(i===1){if(animal())down();else if(!foot)walk();else pick(driver.i)}
  if(i===2){if(mode()==='Animal')menu('wild');else gotoSpot(api.animals.find(a=>a.name==='Donkey'))}
  if(i===3)forge();
  if(i===4)menu('all')
 }
 function showDeck(){
  const open=!!sheetName;
  $('stick').hidden=$('actionSet').hidden=open;
  $('choicesL').hidden=$('choicesR').hidden=!open;
  nav.classList.toggle('browse',open);nav.replaceChildren();
  if(!open){labels.forEach((s,i)=>{let b=button('deckNav',s,()=>switchMode(i));b.insertAdjacentHTML('afterbegin',icon(s))});return}
  $('choicesL').replaceChildren();$('choicesR').replaceChildren();
  const pages=Math.ceil(items.length/6);
  page=(pages+page)%pages;
  items.slice(page*6,page*6+6).forEach(([s,fn,on],i)=>{
   let b=button(i<3?'choicesL':'choicesR',s,()=>choose(fn));
   if(on!=null)b.setAttribute('aria-pressed',String(on))
  });
  if(pages>1)button('deckNav','Previous',()=>{page--;showDeck();sync()});
  else button('deckNav','Yard',()=>menu('all'));
  button('deckNav','Back',leave);
  if(pages>1)button('deckNav','Next',()=>{page++;showDeck();sync()});
  else button('deckNav','Done',leave)
 }
 function menu(which='all',p=0){
  park();keys={};touchBrake=false;analog=null;direction=0;
  if(crush&&which!=='all'&&which!=='look'&&which!=='reset')return;
  const refresh=fn=>()=>{fn();menu(which,p)};
  const groups={
   rigs:[...machines.map(m=>[m.label,()=>pick(m.i),m===driver]),['Tune',()=>menu('tune')],['Camera',()=>menu('look')]],
   wild:[['Field reel',reel],...api.animals.map(a=>[a.name,()=>gotoSpot(a)])],
   places:sites.map(s=>[s[0],()=>gotoSpot(s)]),
   reset:[['Keep playing',()=>{}],['Restore yard',()=>{resetWorld()}]],
   look:[['Next view',()=>{if(!watch&&!foot)$('angle').click();else yaw+=pi/3}],['Zoom in',refresh(()=>zoom=clamp(zoom*.8,.32,2.8))],['Zoom out',refresh(()=>zoom=clamp(zoom*1.25,.32,2.8))],['Centre',resetOrbit],[aperture?'Deep focus':'Tilt shift',()=>aperture=1-aperture],['Clean view',()=>quiet(true)],['Save frame',()=>{photo();let a=document.createElement('a');a.href=view.toDataURL('image/png');a.download='One-Yard.png';a.click()}],['Look up',refresh(()=>pitch=clamp(pitch+(foot?-.15:.15),-1,1.28))],['Look down',refresh(()=>pitch=clamp(pitch+(foot?.15:-.15),-1,1.28))],['Turn left',refresh(()=>yaw+=.3)],['Turn right',refresh(()=>yaw-=.3)]],
   all:[['Hold assist '+(assist?'on':'off'),refresh(()=>assist=!assist),assist],['Slow steer '+(slowSteer?'on':'off'),refresh(()=>slowSteer=!slowSteer),slowSteer],['Camera',()=>menu('look')],[still?'Play':'Pause',pause],[sound?'Sound off':'Sound on',toggleSound],['Reset',()=>menu('reset')],['Vehicles',()=>menu('rigs')],['Wildlife',()=>menu('wild')],['Places',()=>menu('places')],['Tune',()=>menu('tune')],[scrub===1?'Half speed':'Full speed',()=>scrub=scrub===1?.5:1],['Yard reel',reel]],
   tune:[]
  };
  if(crush)groups.all=groups.all.slice(0,6);
  for(const [label,k,min,max] of [['Throttle','launch',.38,1],['Line','line',-3.2,3.2],['Power','power',.5,1.7],['Grip','grip',.45,1.45]]){
   for(const d of [-1,1])groups.tune.push([label+' '+(d<0?'−':'+')+' '+(k==='line'?pickupWind[k].toFixed(1)+' m':Math.round(pickupWind[k]*100)+'%'),refresh(()=>pickupWind[k]=clamp(pickupWind[k]+d*(k==='line'?.2:.05),min,max))])
  }
  groups.tune.push(['Run ridge',takeOff]);
  sheetName=which;items=groups[which];page=p;showDeck();sync()
 }
 function resetWorld(){window.yard.reset();pick(driver.i)}
 function unhook(){
  if(!garage.loaded)return;
  garage.loaded=false;running=false;line.visible=false;
  place(wreck,wreck.position.x,wreck.position.z,wreck.rotation.y);notify('Tow released.')
 }
 function forge(){
  if(manual)return;
  if(crush){notify('Press cycle in progress.');return}
  pick(0);manual=true;sync()
 }
 function delivery(){
  if(running){running=false;return}
  if(garage.loaded&&near()){actionLock=0;operate();return}
  if(!garage.loaded&&!hooked()){manual=false;notify('Back up to the grille to hook.');return}
  // Use native guidance without autoStart's destructive fresh-yard shortcut.
  route=0;running=true;still=false;angle=0;resetOrbit()
 }
 function occupied(){
  const inside=o=>abs(o.x+29)<3.4&&abs(o.z-9)<1.96;
  return machines.some(m=>inside(m))||foot&&inside(foot)||api.animals.some(a=>inside(a.root.position))
 }
 function stroke(dt){
  if(!manual||crush<5)return false;
  if(direction>0&&occupied()){direction=0;notify('Press blocked. Clear the bay.')}
  if(direction===0)return true;
  depth=clamp(depth+dt*direction*rate/2.2);crusher.position.y=1.93-1.30*depth;
  if(depth>peak){
   if(!peak)beep(115,.18);
   peak=depth;buckle(peak);
   tires.forEach((o,i)=>{
    if(o.parent!==wreck)return;
    const strain=peak*(1+.14*abs(cos(winch))+.09*(i%2));
    if(strain>strengths[i]){eject(i,3.2+strain);beep(67,.22);impact=.5}
    else{o.scale.y=1-peak*.52;o.position.y=.409*o.scale.y}
   })
  }
  if(depth===1||depth===0){direction=0;beep(82,.18);refresh()}
  return true
 }
 function finish(){
  if(depth||!peak)return;
  crush=0;crushed=true;progress[0]=1;manual=false;
  notify('Recovered '+tires.filter(o=>o.parent===scene).length+' of '+tires.length+' wheels.')
 }
 function pressCamera(){
  if(!ready())return false;
  const y=ground(-29,9);
  focus.set(-29,y+1.13,9);
  const r=7.6*zoom*Math.max(1,1.12/camera.aspect);
  camera.position.set(-29+r*cos(yaw+.24),y+1.64+pitch*r,9+r*sin(yaw+.24));
  camera.fov=43;camera.updateProjectionMatrix();camera.lookAt(focus);return true
 }
 function pressAction(){
  if(direction)direction=0;
  else if(depth>=1)direction=-1;
  else direction=1
 }
 const verbs={
  Walk:()=>['Drive','Drive',()=>pick(driver.i),'Look',()=>menu('look'),'Run',null,'Walk or turn with the stick'],
  Animal:()=>animal()?['Dismount','Walk',down,'Bray',callDonkey,'Trot',null,'Steer the donkey']:watch?.name==='Donkey'?['Ride','Animal',ride,'Feed',()=>{$('auto').click()},'Wildlife',()=>menu('wild'),'Feed a fig or saddle up']:['Walk here','Walk',walk,tour?'Stop':'Reel',()=>$('auto').click(),'Next',toggle,'Stick to look around'],
  Yard:()=>['Walk here','Walk',walk,'Reel',reel,'Drive',()=>pick(driver.i),'Stick to look around'],
  Forge:()=>{
   if(ready())return [direction?'Stop':depth===1?'Raise':'Press',direction?'stop':'Forge',pressAction,depth?'Raise':peak?'Finish':'View',depth?()=>direction=-1:peak?finish:()=>menu('look'),rate===1?'Slow':'Fast',()=>rate=rate===1?.45:1,occupied()?'Bay blocked':direction?'Stop at the depth you want':peak?'Raise to finish or press again':'Stick to look around'];
   if(crush)return ['Pause','stop',pause,'View',()=>menu('look'),'Yard',()=>menu(),'Winching into the bay'];
   if(crushed)return ['Reset yard','Forge',()=>menu('reset'),'Drive',()=>pick(0),'View',()=>menu('look'),'Cycle complete'];
   return [running?'Stop':garage.loaded?near()?'Winch':'Tow to bay':'Hook wreck',running?'stop':garage.loaded?'Forge':'hook',running||garage.loaded?delivery:command,garage.loaded?'Release':'Guide',garage.loaded?unhook:delivery,'Brake',null,running?'Following the west lane':garage.loaded?'Tow to the west gate':hooked()?'Wreck in reach':'Back up to the grille']
  },
  Drive:()=>{
   if(crush)return ['Pause','stop',pause,'View',()=>menu('look'),'Yard',()=>menu(),'Automatic cycle'];
   if(running)return ['Stop','stop',()=>running=false,'View',()=>menu('look'),'Brake',null,'Guided run'];
   if(driver===garage){
    if(crushed)return ['Reset yard','Forge',()=>menu('reset'),'Rigs',()=>menu('rigs'),'Brake',null,'Press cycle complete'];
    return [garage.loaded?'Release':'Hook wreck',garage.loaded?'release':'hook',garage.loaded?unhook:command,garage.loaded?'Forge':'Guide',()=>{forge();delivery()},'Brake',null,garage.loaded?'Tow secured · Forge for press':hooked()?'Wreck in reach':'Back up to the grille']
   }
   if(driver===digger)return [earth.verb(),'dig',command,isArm()?(armBank?'Boom':'Bucket'):'Auto',isArm()?()=>armBank=1-armBank:autoStart,isArm()?'Tracks':'Arm',toggle,isArm()?armBank?'Lift, lower, curl or tip':'Reach, draw or swing':'Move the tracks'];
   if(driver===packer)return [progress[1]?'Reset yard':driver.stage?'Pause':'Empty bin','bin',progress[1]?()=>menu('reset'):driver.stage?pause:command,'View',()=>menu('look'),'Brake',null,progress[1]?'Bin returned':driver.stage?'Lift, tip and return':'Reverse to the bin'];
   return ['Jump','play',command,'Boost',()=>$('auto').click(),'Slide',null,'Stick to drive · Jump runs ridge']
  }
 };
 function current(){return still?['Play','play',pause,'Step',()=>$('step').click(),'View',()=>menu('look'),'Paused']:verbs[mode()]()}
 function refresh(){
  if(sheetName){
   set('who',({all:'Yard',look:'Camera',wild:'Wildlife',reset:'Reset?',rigs:'Drive'})[sheetName]||sheetName);
   set('speed',(page+1)+' / '+Math.ceil(items.length/6));
   set('hint',sheetName==='reset'?'Restoring clears all work':sheetName==='all'&&!page?'Hold assist keeps the stick on until tapped again':'Choose or go back');return
  }
  const [v,i,,a,,b,,hint]=current();
  if(i!==iconNow){action.querySelector('svg')?.remove();action.insertAdjacentHTML('afterbegin',icon(i));iconNow=i}
  set('verbText',v);set('subA',a);set('subB',b);action.classList.toggle('stop',i==='stop');
  set('who',manual?'Forge':foot?'On foot':animal()?'Donkey':watch?(watch.name||watch[0]):driver.label);
  set('speed',ready()?Math.round(depth*100)+'% closed':watch?'Field view':isArm()?earth.volume.toFixed(2)+' m³':Math.round(abs(foot?.v??(animal()?api.donkey.state.speed:driver.v))*3.6)+' km/h');
  set('hint',latched?'Tap stick to stop':hint);
  set('knob',latched?'Stop':ready()||watch?'Look':isArm()?armBank?'Tip':'Arm':assist?'Tap':'Go');
  Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(mode()===labels[i])))
 }
 function invoke(slot){
  if(sheetName||document.hidden)return;
  const fn=current()[slot];
  if(!fn)return;
  park();fn();sync()
 }
 action.onclick=()=>invoke(2);subA.onclick=()=>invoke(4);
 subB.onclick=()=>{
  if(current()[6]){invoke(6);return}
  if(!assist||mask())return;
  const on=!braking;
  if(!foot&&!animal()&&driver!==runner)park();
  braking=on;subB.classList.toggle('active',on)
 };
 let brakeId=null;
 subB.onpointerdown=e=>{
  if(current()[6]||mask())return;
  if(assist)return;
  if(!foot&&!animal())park();
  brakeId=e.pointerId;subB.setPointerCapture(brakeId);braking=true;subB.classList.add('active')
 };
 subB.onlostpointercapture=subB.onpointercancel=subB.onpointerup=e=>{
  if(brakeId!==e.pointerId)return;brakeId=null;braking=false;subB.classList.remove('active')
 };
 function move(e){
  if(pointer!==e.pointerId)return;
  const r=stick.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;
  const scale=Math.max(.34,length(dx,dy));
  x=abs(dx)<.065?0:-dx/scale;y=abs(dy)<.055?0:-dy/scale;
  if(!x&&!y)y=.52;
  if(!y&&!isArm()&&!watch&&!ready()&&!animal()&&!foot&&driver!==digger)y=.45;
  knob.style.transform='translate('+(-x*62)+'%,'+(-y*62)+'%)';knob.classList.add('on')
 }
 stick.onpointerdown=e=>{
  if(mask()||pointer!==null||e.button!==0)return;
  e.preventDefault();
  if(latched){park();refresh();return}
  if(assist&&braking&&!foot&&!animal()&&driver!==runner)park();
  running=tour=false;pointer=e.pointerId;stick.setPointerCapture(pointer);move(e);
 };
 stick.onpointermove=move;
 stick.onpointerup=e=>{
  if(pointer!==e.pointerId)return;
  pointer=null;if(assist){latched=true;refresh()}else park()
 };
 stick.onpointercancel=stick.onlostpointercapture=e=>{if(pointer===e.pointerId)park()};
 function drive(g,s,b){
  if(mask()||watch||ready()||manual&&crush)return [0,0,true];
  if(isArm())return [0,0,true];
  const moving=x||y||padX||padY;
  let steer=moving?x||padX:s;
  return [(braking||padBrake)&&!foot&&!animal()&&driver!==runner?0:moving?y||padY:g,steer*(slowSteer?.45:1),b||braking||padBrake]
 }
 let armKeys='';
 function step(dt){
  if(armKeys){for(const k of armKeys)delete keys[k];armKeys=''}
  if(mask())return;
  const a=x||padX,f=y||padY;
  if(watch||ready()){
   yaw+=(a||(+!!keys.a- +!!keys.d))*dt*1.7; pitch=clamp(pitch+(f||(+!!keys.w- +!!keys.s))*dt*.9,-.7,1.25);return
  }
  if(isArm()&&(a||f)){
   armKeys=armBank?'cvtg':'qerf';
   [a,-a,f,-f].forEach((v,i)=>keys[armKeys[i]]=Math.max(0,v))
  }
 }
 function keyboard(e){
  const k=key(e);if(e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.target.closest?.('button')&&['enter',' '].includes(k)&&e.target.matches(':focus-visible')){e.stopImmediatePropagation();return}
  if(k==='tab'&&!isArm()&&driver!==digger){e.stopImmediatePropagation();return}
  if(k==='escape'||k==='m'){if(!e.repeat)sheetName?leave():menu();e.stopImmediatePropagation();e.preventDefault();return}
  if(sheetName){e.stopImmediatePropagation();return}
  const map={enter:()=>invoke(2),z:()=>invoke(4),b:()=>invoke(6),'5':()=>switchMode(2),'6':()=>switchMode(3)};
  if(!isArm())map.e=map.enter;
  if(crush&&!['p','f','.','h','w','a','s','d'].includes(k)&&!map[k]){e.stopImmediatePropagation();return}
  if(map[k]){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)map[k]();return}
  if('wasd'.includes(k)&&k.length===1){
   park();if(watch){keys[k]=1;tour=false;e.stopImmediatePropagation();e.preventDefault()}
  }
 }
 addEventListener('keydown',keyboard,true);
 let lastPad='',prev=[],slot=0;
 function disconnect(){lastPad='';prev=[];padBrake=false;padX=padY=0;park();direction=0}
 function poll(){
  if(document.hidden||!navigator.getGamepads)return;
  const pad=Array.from(navigator.getGamepads()).find(p=>p?.connected);
  if(!pad){if(lastPad)disconnect();return}
  let buttons=pad.buttons.map(b=>b.pressed),id=pad.index+' '+pad.id;
  if(lastPad!==id){disconnect();lastPad=id;prev=buttons;return}
  const tap=i=>buttons[i]&&!prev[i];prev=buttons;
  if(sheetName){
   const choices=[...document.querySelectorAll('.choices button,#deckNav button')];
   if(tap(1)){leave();return}
   if(tap(12)||tap(14))slot--;if(tap(13)||tap(15))slot++;
   slot=(slot+choices.length)%choices.length;choices[slot].focus();
   if(tap(0)){choices[slot].click();slot=0}return
  }
  const axis=n=>abs(n)>.18?-n:0;
  padX=axis(pad.axes[0]);padY=axis(pad.axes[1]);padBrake=buttons[1]&&!current()[6];
  if(padX||padY)running=tour=false;
  if(tap(0))invoke(2);else if(tap(2))invoke(4);else if(tap(1))invoke(6);
  else if(tap(9))menu();else if(tap(3))menu('rigs');
  else for(let [i,j] of [[12,0],[13,1],[14,2],[15,3]])if(tap(i)){switchMode(j);break}
 }
 addEventListener('gamepaddisconnected',disconnect);
 addEventListener('blur',()=>{cancel();disconnect()});
 addEventListener('resize',()=>{park();direction=0;camPt=null});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();disconnect()}});
 view.addEventListener('pointerdown',()=>{park();if(ready())direction=0},true);
 showDeck();
 return {verbs,drive,step,menu,clear,reset,forge,stroke,pauseInput(){const saved=manual;release();manual=saved},camera:pressCamera,sync:refresh,poll,
  state:()=>({mode:mode(),assist,slowSteer,latched,x,y,depth,peak,direction,manual,rate,menu:sheetName})}
})();
