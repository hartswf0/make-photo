const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));

export function mountCamera(glass, describe, onOpenChange) {
  const id = key => document.getElementById(key);
  const camera=id('camera'), surface=id('ground-glass'), gate=id('film-gate');
  const work=id('camera-work'), review=id('print-review'), release=id('expose');
  let trigger, box, bounds, center={x:.5,y:.5}, pointer=null, objectURL='', job=0;

  function position() {
    if (!camera.open || work.hidden) return;
    const head=camera.querySelector('.camera-head').getBoundingClientRect();
    const bench=work.querySelector('.camera-bench').getBoundingClientRect();
    const view=surface.getBoundingClientRect();
    const w=Math.min(view.width,glass.width), h=Math.min(view.height,glass.height);
    const gutter=Math.min(22,w*.04);
    const t=head.bottom+8, b=Math.min(h-8,bench.top-8);
    const available=Math.max(20,b-t);
    const ratio=w>=h?5/4:4/5;
    const bw=Math.min((w-gutter*2)*.9,available*.92*ratio), bh=bw/ratio;
    bounds={left:gutter+bw/2,right:w-gutter-bw/2,top:t+bh/2,bottom:b-bh/2};
    const cx=clamp(center.x*w,bounds.left,bounds.right), cy=clamp(center.y*h,bounds.top,bounds.bottom);
    box={x:cx-bw/2,y:cy-bh/2,w:bw,h:bh};
    Object.assign(gate.style,{left:box.x+'px',top:box.y+'px',width:bw+'px',height:bh+'px'});
    id('zone-reading').textContent=glass.reading(cx,cy) || '—';
  }
  function move(x,y) {
    if(!bounds)return;
    center={x:clamp(x,bounds.left,bounds.right)/glass.width,y:clamp(y,bounds.top,bounds.bottom)/glass.height};
    position();
  }
  function frame() {
    camera.classList.remove('reviewing');review.hidden=true;work.hidden=false;
    id('camera-title').textContent=describe().title;
    id('camera-error').textContent='';
    release.disabled=false;position();
    surface.focus({preventScroll:true});
  }
  function open(button) {
    if(camera.open || !describe().ready)return;
    trigger=button?.nodeType===1?button:id('make-plate');
    const take=describe();
    onOpenChange(true);glass.settle();
    center={x:.5,y:.5};
    id('camera-caption').textContent=take.caption;
    document.documentElement.classList.add('camera-open');
    camera.showModal();frame();
  }
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    pointer=e.pointerId;surface.setPointerCapture(pointer);move(e.clientX,e.clientY);
  });
  surface.addEventListener('pointermove',e=>{if(e.pointerId===pointer)move(e.clientX,e.clientY);});
  surface.addEventListener('lostpointercapture',()=>{pointer=null;});
  surface.addEventListener('keydown',e=>{
    const step=e.shiftKey?40:12;
    const directions={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
    if(!directions[e.key] || !box)return;
    e.preventDefault();
    const [dx,dy]=directions[e.key];move(box.x+box.w/2+dx,box.y+box.h/2+dy);
  });
  window.addEventListener('resize',position);
  if('ResizeObserver' in window)new ResizeObserver(position).observe(surface);
  release.addEventListener('click',async()=>{
    if(!box || release.disabled)return;
    const ticket=++job, take=describe();
    id('zone-reading').textContent=glass.reading(box.x+box.w/2,box.y+box.h/2);
    const info=[take.focus==='glass'?'Glass focus':'Place focus',id('zone-reading').textContent];
    if(take.look!=='As captured')info.push(take.look);
    const label=take.comparing?take.caption+' / '+take.pair:take.caption;
    release.disabled=true;id('camera-error').textContent='';
    try {
      const blob=await glass.capture({...box});
      if(ticket!==job || !camera.open)return;
      if(objectURL)URL.revokeObjectURL(objectURL);
      objectURL=URL.createObjectURL(blob);
      const image=id('developed-plate');
      image.alt=label+', photographed with '+info.join(', ')+'.';
      image.src=objectURL;
      await image.decode();
      if(ticket!==job || !camera.open)return;
      id('print-location').textContent=label;id('print-details').textContent=info.join(' · ');
      const download=id('download-plate');
      download.href=objectURL;
      download.download='make-photo-'+take.key+'-'+take.focus+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.jpg';
      id('print-enter').href=take.entry;id('print-enter').textContent=take.action+' ↗';
      work.hidden=true;review.hidden=false;camera.classList.add('reviewing');
      id('camera-title').textContent='Field plate';download.focus({preventScroll:true});
    } catch {
      if(ticket===job){release.disabled=false;id('camera-error').textContent='This exposure could not be saved. Try the shutter again.';}
    }
  });
  id('make-plate').addEventListener('click',open);
  id('frame-again').addEventListener('click',frame);
  id('close-camera').addEventListener('click',()=>camera.close());
  camera.addEventListener('close',()=>{
    onOpenChange(false);job++;pointer=null;document.documentElement.classList.remove('camera-open');
    camera.classList.remove('reviewing');review.hidden=true;work.hidden=false;
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL='';id('developed-plate').removeAttribute('src');id('download-plate').removeAttribute('href');
    trigger?.focus({preventScroll:true});trigger=null;
  });
  return {position,open};
}
