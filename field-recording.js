// A reframable field recording for browsers that cannot start a world's 3D renderer.
export function openRecording(mount, row, motion, onFrame, onError) {
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
  const controller=new AbortController(), events={signal:controller.signal};
  const still=new Image();
  let film=null, media=null, raf=0, finger=null, last=0;
  let aimX=.5, aimY=.5, cropX=0, cropY=0;
  const clamp=n=>Math.max(0,Math.min(1,n));
  canvas.className='field-recording';canvas.tabIndex=0;
  canvas.setAttribute('aria-label',row.title+' field recording. Drag or use arrow keys to reframe.');
  mount.replaceChildren(canvas);

  function draw() {
    if(!media || !canvas.clientWidth || !canvas.clientHeight)return;
    const w=canvas.clientWidth,h=canvas.clientHeight, dpr=Math.min(devicePixelRatio||1,1.5);
    if(canvas.width!==Math.round(w*dpr) || canvas.height!==Math.round(h*dpr)) {
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    const iw=media.videoWidth || media.naturalWidth, ih=media.videoHeight || media.naturalHeight;
    if(!iw || !ih)return;
    const scale=1.18*Math.max(w/iw,h/ih);
    cropX=iw*scale-w;cropY=ih*scale-h;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.drawImage(media,-aimX*cropX,-aimY*cropY,iw*scale,ih*scale);
  }
  function tick(t) {
    raf=0;if(!film || film.paused || document.hidden)return;
    if(t-last>=65){last=t;draw();}
    raf=requestAnimationFrame(tick);
  }
  function start() {
    if(!raf && !document.hidden && film && !film.paused)raf=requestAnimationFrame(tick);
  }
  function aim(x,y) {aimX=clamp(x);aimY=clamp(y);draw();}
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    finger={id:e.pointerId,x:e.clientX,y:e.clientY};
    try {canvas.setPointerCapture(e.pointerId);} catch {}
  },events);
  canvas.addEventListener('pointermove',e=>{
    if(!finger || finger.id!==e.pointerId)return;
    aim(aimX-(e.clientX-finger.x)/Math.max(cropX,1),aimY-(e.clientY-finger.y)/Math.max(cropY,1));
    finger.x=e.clientX;finger.y=e.clientY;
  },events);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{finger=null;},events);
  canvas.addEventListener('keydown',e=>{
    const step=e.shiftKey?.18:.045;
    const delta={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
    if(delta){e.preventDefault();aim(aimX+delta[0],aimY+delta[1]);}
  },events);
  const resize=new ResizeObserver(draw);resize.observe(canvas);
  still.onload=()=>{if(!media){media=still;draw();onFrame(canvas);}};
  still.onerror=()=>{if(!film || film.error)onError();};
  still.src=row.still;
  if(row.clip && motion) {
    film=document.createElement('video');film.className='feed-source';film.setAttribute('aria-hidden','true');
    film.muted=true;film.defaultMuted=true;film.playsInline=true;film.loop=true;film.preload='auto';
    film.addEventListener('loadeddata',()=>{media=film;draw();onFrame(canvas);film.play().catch(()=>{});},events);
    film.addEventListener('playing',start,events);
    film.addEventListener('error',()=>{if(still.complete && !still.naturalWidth)onError();},events);
    film.src=row.clip;mount.prepend(film);
  }
  document.addEventListener('visibilitychange',()=>{if(!film)return;if(document.hidden)film.pause();else film.play().catch(()=>{});},events);
  return ()=>{controller.abort();resize.disconnect();cancelAnimationFrame(raf);
    still.onload=null;still.onerror=null;
    if(film){film.pause();film.removeAttribute('src');film.load();}
    mount.replaceChildren();
  };
}
