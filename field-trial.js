import { listenToGlass } from './field-water.js?v=f721d901b2aa';

const id=name=>document.getElementById(name);
const rad=Math.PI/180;
export function trialLabel(row) {
  if(row?.panorama)return 'Look around';
  return row?.clip?'Watch clip':'';
}

function multiply(a,b) {
  const m=new Float32Array(9);
  for(let c=0;c<3;c++)for(let r=0;r<3;r++)m[3*c+r]=a[r]*b[3*c]+a[3+r]*b[3*c+1]+a[6+r]*b[3*c+2];
  return m;
}
function transpose(a){return new Float32Array([a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8]]);}
function deviceAxes(event) {
  const a=(event.alpha||0)*rad,b=event.beta*rad,g=event.gamma*rad;
  const angle=(screen.orientation?.angle??window.orientation??0)*rad;
  const rz=t=>[Math.cos(t),Math.sin(t),0,-Math.sin(t),Math.cos(t),0,0,0,1];
  const rx=[1,0,0,0,Math.cos(b),Math.sin(b),0,-Math.sin(b),Math.cos(b)];
  const ry=[Math.cos(g),0,-Math.sin(g),0,1,0,Math.sin(g),0,Math.cos(g)];
  // Device +Z points out of the display. The virtual camera looks through its back.
  const screenAxes=rz(-angle);screenAxes[8]=-1;
  return multiply(multiply(multiply(rz(a),rx),ry),screenAxes);
}

export function mountTrial({glass,sound,feed,openCamera,changed}) {
  const dialog=id('field-trial'),slot=id('trial-frame'),plate=id('trial-plate'),status=id('trial-status');
  const motion=id('trial-motion'),tilt=id('trial-tilt'),gestureHint=id('trial-hint');
  const canTilt=window.isSecureContext && 'DeviceOrientationEvent' in window && navigator.maxTouchPoints>0;
  let row=null,projector=null,flat=null,restorePhoto=null,unbind=null;
  let backTo='',owned=false,ignoreReturn='',trigger=null,waitNote=0,flatFailed=false;
  let tiltAbort=null,tiltWait=0,tiltTicket=0;
  const fingers=new Map();
  function say(text){status.textContent=text;id('trial-message').hidden=!text;}
  function stopTilt() {
    tiltTicket++;clearTimeout(tiltWait);tiltAbort?.abort();tiltAbort=null;
    tilt.setAttribute('aria-pressed','false');
  }
  async function toggleTilt(){
    if(tiltAbort){stopTilt();return;}
    const ticket=++tiltTicket;
    try {
      if(typeof DeviceOrientationEvent.requestPermission==='function' && await DeviceOrientationEvent.requestPermission()!=='granted'){
        if(ticket===tiltTicket)say('Tilt is off. Drag to look.');return;
      }
      if(ticket!==tiltTicket || !projector)return;
      tiltAbort=new AbortController();tilt.setAttribute('aria-pressed','true');
      const start=projector.orientation;let home=null;
      const calibrate=()=>{home=null;};
      screen.orientation?.addEventListener('change',calibrate,{signal:tiltAbort.signal});
      tiltWait=setTimeout(()=>{stopTilt();say('Tilt is unavailable. Drag to look.');},2400);
      window.addEventListener('deviceorientation',event=>{
        if(event.beta==null || event.gamma==null || !projector || document.hidden || restorePhoto)return;
        clearTimeout(tiltWait);gestureHint.hidden=true;
        const current=deviceAxes(event);
        if(!home){home=multiply(start,transpose(current));say('');}
        projector.pose(multiply(home,current));
      },{signal:tiltAbort.signal,passive:true});
    }catch{if(ticket===tiltTicket){stopTilt();say('Tilt is unavailable. Drag to look.');}}
  }

  function showState(event,p) {
    if(!row || !row.panorama)return;
    if(p.ready) {
      clearTimeout(waitNote);dialog.dataset.ready='true';plate.hidden=false;glass.sampleFrom(p.canvas);
      if(event!=='error' && !p.failed)say('');
    }
    motion.textContent=p.playing?'Pause':'Play';
    motion.setAttribute('aria-label',p.playing?'Pause 360° video':'Play 360° video');
    motion.hidden=false;
    if(p.failed)say('The film could not load. Press Play to retry.');
    else if(event==='error' && !p.ready)say('Loading the film…');
  }
  function markFlat() {
    if(!flat)return;
    motion.textContent=flat.paused?'Play':'Pause';motion.setAttribute('aria-label',motion.textContent+' clip');
    if(flat.readyState>=2){clearTimeout(waitNote);dialog.dataset.ready='true';plate.hidden=false;glass.sampleFrom(flat);say('');}
  }
  function loadFlat(){
    const video=document.createElement('video');flat=video;flatFailed=false;
    video.className='field-clip';video.playsInline=true;video.muted=true;video.defaultMuted=true;video.loop=true;
    video.poster=row.still;video.setAttribute('playsinline','');video.preload='auto';
    for(const type of ['loadeddata','playing','pause'])video.addEventListener(type,markFlat);
    video.addEventListener('error',()=>{if(flat===video){flatFailed=true;say('The clip could not load. Press Play to retry.');}});
    slot.replaceChildren(video);video.src=row.clip;motion.hidden=false;markFlat();
    if(!glass.paused)video.play().catch(markFlat);
  }
  function changeMotion(){
    if(projector){feed.viewMotion(!projector.playing);return;}
    if(!flat)return;
    if(flatFailed){flatFailed=false;flat.load();}
    if(flat.paused)flat.play().catch(()=>say('Playback is unavailable.'));else flat.pause();
  }
  function open(next,button,push=true) {
    if(!trialLabel(next) || dialog.open)return;
    row=next;trigger=button;ignoreReturn='';
    const u=new URL(location.href);backTo=u.href;owned=push && u.hash!=='#play';
    if(owned){u.hash='play';history.pushState({...history.state,fieldTrial:true},'',u);}
    id('trial-title').textContent=row.title;id('trial-enter').href=row.link.href;
    id('trial-enter').textContent=row.panorama?'Enter world':'Open full page';
    const help=Boolean(row.panorama);
    slot.setAttribute('aria-label',row.title+(help?' · 360° video. Drag or use the arrow keys to look. Twist or use Q and E to roll. Home recenters.':' · field clip'));
    gestureHint.hidden=!help;tilt.hidden=!help || !canTilt;plate.hidden=true;motion.hidden=true;
    motion.textContent='Play';stopTilt();say('');
    document.documentElement.classList.add('trial-open');dialog.showModal();sound.setWorld(true);changed();
    glass.setTrial(true);
    waitNote=setTimeout(()=>{if(!dialog.dataset.ready)say('Loading the view…');},650);
    unbind=listenToGlass(slot,{point:e=>({x:e.clientX,y:e.clientY}),accept:()=>true,stamp:true,wake:sound.wake,water:glass,wipe:glass.wipe});
    if(row.panorama)projector=feed.look(row,slot,showState);else loadFlat();
    slot.focus({preventScroll:true});
  }
  function leave(navigate=true) {
    if(!row)return;
    const previous=backTo,back=owned && navigate && history.state?.fieldTrial && location.hash==='#play';
    clearTimeout(waitNote);stopTilt();fingers.clear();unbind?.();unbind=null;
    if(restorePhoto){if(id('camera').open)id('camera').close();restorePhoto();restorePhoto=null;}
    if(flat){const film=flat;flat=null;film.pause();film.removeAttribute('src');film.load();film.remove();}
    row=null;
    if(projector){projector=null;feed.leaveView();}
    glass.setTrial(false);delete dialog.dataset.ready;say('');
    document.documentElement.classList.remove('trial-open');if(dialog.open)dialog.close();
    sound.setWorld(false);changed();trigger?.focus({preventScroll:true});trigger=null;
    if(back){ignoreReturn=previous;history.back();}
    else if(navigate && location.hash==='#play'){const u=new URL(location.href);u.hash='';history.replaceState(null,'',u);}
    owned=false;
  }
  function historyChanged(){
    if(row && location.hash!=='#play'){const same=backTo.split('#')[0]===location.href.split('#')[0];leave(false);return same;}
    if(!row && ignoreReturn===location.href){ignoreReturn='';return true;}
    ignoreReturn='';return false;
  }
  slot.addEventListener('pointerdown',e=>{
    if(!projector || e.button!==0)return;
    stopTilt();fingers.set(e.pointerId,[e.clientX,e.clientY]);
    try{slot.setPointerCapture(e.pointerId);}catch{}
  });
  function twist() {
    const [a,b]=fingers.values();return Math.atan2(b[1]-a[1],b[0]-a[0]);
  }
  slot.addEventListener('pointermove',e=>{
    const last=fingers.get(e.pointerId);if(!projector || !last)return;
    const dx=e.clientX-last[0],dy=e.clientY-last[1],two=fingers.size===2;
    const oldAngle=two?twist():0;fingers.set(e.pointerId,[e.clientX,e.clientY]);
    if(!dx && !dy)return;
    gestureHint.hidden=true;
    if(two){
      const angle=twist()-oldAngle;
      projector.turn(0,0,Math.atan2(Math.sin(angle),Math.cos(angle)));
    }else if(fingers.size===1){
      const gain=2/Math.max(240,Math.min(slot.clientWidth,slot.clientHeight));
      projector.turn(-dx*gain,dy*gain);
    }
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])slot.addEventListener(type,e=>fingers.delete(e.pointerId));
  slot.addEventListener('keydown',e=>{
    if(!projector || e.ctrlKey || e.altKey || e.metaKey)return;
    const d=(e.shiftKey?18:5)*rad,delta={ArrowLeft:[-d,0,0],ArrowRight:[d,0,0],ArrowUp:[0,d,0],ArrowDown:[0,-d,0],q:[0,0,-d],e:[0,0,d]}[e.key.length===1?e.key.toLowerCase():e.key];
    if(e.key==='Home'){e.preventDefault();stopTilt();projector.center();}
    if(delta){e.preventDefault();stopTilt();gestureHint.hidden=true;projector.turn(...delta);}
  });
  plate.addEventListener('click',()=>{
    if(!row || plate.hidden || restorePhoto)return;
    let image;
    if(projector)image=projector.snapshot();
    else if(flat?.readyState>=2){
      image=document.createElement('canvas');image.width=flat.videoWidth;image.height=flat.videoHeight;
      image.getContext('2d').drawImage(flat,0,0);flat.pause();
    }
    if(!image)return;
    glass.setTrial(false);restorePhoto=glass.holdPhoto(image);openCamera(plate);
  });
  function resumePhoto(){
    if(!restorePhoto)return;
    restorePhoto();restorePhoto=null;glass.setTrial(true);glass.sampleFrom(projector?.canvas||flat);
    if(flat && !glass.paused)flat.play().catch(markFlat);
  }
  motion.addEventListener('click',changeMotion);tilt.addEventListener('click',toggleTilt);
  id('leave-trial').addEventListener('click',()=>leave());
  dialog.addEventListener('cancel',e=>{e.preventDefault();leave();});
  dialog.addEventListener('close',()=>{if(!dialog.open && row)leave();});
  return {open,leave,historyChanged,resumePhoto,get active(){return Boolean(row);},get world(){return row;},get holding(){return Boolean(restorePhoto);}};
}
