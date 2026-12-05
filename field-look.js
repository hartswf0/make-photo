const rad=Math.PI/180;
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

export function mountLook(surface,tilt,status,feed,glass) {
  const canTilt=window.isSecureContext && 'DeviceOrientationEvent' in window && navigator.maxTouchPoints>0;
  let tiltAbort=null,tiltWait=0,tiltTicket=0;
  const fingers=new Map();
  function say(text){status.textContent=text;}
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
      if(ticket!==tiltTicket || !feed.projector)return;
      tiltAbort=new AbortController();tilt.setAttribute('aria-pressed','true');
      let start=feed.projector.orientation,home=null;
      const calibrate=()=>{start=feed.projector?.orientation || start;home=null;};
      screen.orientation?.addEventListener('change',calibrate,{signal:tiltAbort.signal});
      tiltWait=setTimeout(()=>{stopTilt();say('Tilt is unavailable. Drag to look.');},2400);
      window.addEventListener('deviceorientation',event=>{
        if(event.beta==null || event.gamma==null || !feed.projector || document.hidden || surface.hidden || document.querySelector('dialog[open]'))return;
        clearTimeout(tiltWait);
        const current=deviceAxes(event);
        if(!home){home=multiply(start,transpose(current));say('');}
        feed.projector.pose(multiply(home,current));
      },{signal:tiltAbort.signal,passive:true});
    }catch{if(ticket===tiltTicket){stopTilt();say('Tilt is unavailable. Drag to look.');}}
  }

  surface.addEventListener('pointerdown',e=>{
    if(!feed.projector || e.button!==0)return;
    stopTilt();feed.retry();fingers.set(e.pointerId,[e.clientX,e.clientY]);
    try{surface.setPointerCapture(e.pointerId);}catch{}
  });
  function twist() {
    const [a,b]=fingers.values();return Math.atan2(b[1]-a[1],b[0]-a[0]);
  }
  surface.addEventListener('pointermove',e=>{
    const last=fingers.get(e.pointerId);if(!feed.projector || !last)return;
    const dx=e.clientX-last[0],dy=e.clientY-last[1],two=fingers.size===2;
    const oldAngle=two?twist():0;fingers.set(e.pointerId,[e.clientX,e.clientY]);
    if(!dx && !dy)return;

    if(two){
      const angle=twist()-oldAngle;
      feed.projector.turn(0,0,Math.atan2(Math.sin(angle),Math.cos(angle)));
    }else if(fingers.size===1){
      if(!glass.paused)glass.wipe(last[0],last[1],e.clientX,e.clientY,1);
      const gain=2/Math.max(240,Math.min(surface.clientWidth,surface.clientHeight));
      feed.projector.turn(-dx*gain,dy*gain);
    }
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,e=>fingers.delete(e.pointerId));
  surface.addEventListener('keydown',e=>{
    if(!feed.projector || e.ctrlKey || e.altKey || e.metaKey)return;
    const d=(e.shiftKey?18:5)*rad,delta={ArrowLeft:[-d,0,0],ArrowRight:[d,0,0],ArrowUp:[0,d,0],ArrowDown:[0,-d,0],q:[0,0,-d],e:[0,0,d]}[e.key.length===1?e.key.toLowerCase():e.key];
    if(e.key==='Home'){e.preventDefault();stopTilt();feed.projector.center();}
    if(delta || e.key==='Home')e.stopPropagation();
    if(delta){e.preventDefault();stopTilt();feed.projector.turn(...delta);}
  });
  tilt.addEventListener('click',toggleTilt);
  return function selectSurface(enabled,title) {
    stopTilt();fingers.clear();
    surface.hidden=!enabled;
    surface.setAttribute('aria-label',(title || 'World')+' panorama. Drag to look. Twist to roll. Arrow keys turn. Q and E roll. Home recenters.');
    tilt.hidden=!enabled || !canTilt;
  };
}
