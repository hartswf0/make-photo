// The expedition's optical rain sits in viewport coordinates, in front of the route and its index.
export function mountFieldGlass() {
  const get = id => document.getElementById(id);
  const host = get('weather-glass');
  const view = get('field-view');
  const field = get('plate');
  const pair = get('paired-plate');
  const scene = get('scene-image');
  const print = get('print-image');
  const companion = get('pair-image');
  const toggle = get('rain');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const art = () => !print.hidden && print.complete && print.naturalWidth ? print : scene;
  let moving = !reduced.matches;
  let glass, composite, pending, timer = 0, stamp = 0, elapsed = 0, frame;
  let width = 1, height = 1, edit = 0;

  // Where two images share the window, sample their actual on-screen crop for the lenses.
  function paintFrame(ctx, image, box, scale) {
    if (!image.complete || !image.naturalWidth) return;
    const {x,y,width:w,height:h} = box.getBoundingClientRect();
    const iw = image.naturalWidth, ih = image.naturalHeight;
    const style = getComputedStyle(image);
    const pos = style.objectPosition.split(' ').map(n => parseFloat(n) / 100);
    const fit = Math.max(w / iw, h / ih), contain = style.objectFit === 'contain';
    ctx.save();
    ctx.beginPath();
    ctx.rect(x*scale,y*scale,w*scale,h*scale);
    ctx.clip();
    function draw(size,px,py) {
      const dw = iw*size, dh = ih*size;
      ctx.drawImage(image,(x+(w-dw)*px)*scale,(y+(h-dh)*py)*scale,dw*scale,dh*scale);
    }
    if (contain) {
      ctx.filter = 'blur(12px) brightness(.65)';
      draw(fit,.5,.58);
      ctx.filter = 'none';
    }
    draw(contain ? Math.min(w/iw,h/ih) : fit,pos[0],pos[1] ?? .5);
    ctx.restore();
  }
  function snapshot() {
    const seq = ++edit, image = art();
    composite = null;
    if (!image.complete || !image.naturalWidth) return;
    if (pair.hidden && getComputedStyle(image).objectFit === 'cover') return;
    const surface = document.createElement('canvas');
    const scale = Math.min(1, 820/Math.max(width,height));
    surface.width = Math.max(1,Math.round(width*scale));
    surface.height = Math.max(1,Math.round(height*scale));
    const ctx = surface.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#555445';
    ctx.fillRect(0,0,surface.width,surface.height);
    paintFrame(ctx,image,field,scale);
    if (!pair.hidden) paintFrame(ctx,companion,pair,scale);
    const flat = new Image();
    flat.onload = () => { if (seq === edit) { composite = flat; drops(); } };
    flat.src = surface.toDataURL('image/jpeg', .85);
  }

  // Broad, almost stationary lenses near the edge, with narrower beads leaving a curved wet trace.
  const paths = [
    [.072,.20,17,22,.009,0], [.126,.77,32,23,.005,0], [.215,.58,4,7,.018,.080],
    [.365,.13,5,8,.015,.053], [.482,.87,11,12,.010,.037],
    [.71,.22,6,9,.017,.077], [.83,.57,13,19,.010,.043],
    [.924,.35,6,9,.021,.091], [.955,.78,5,7,.013,.064]
  ];
  function drops() {
    if (!glass) return;
    const size = Math.max(.64, Math.min(1.25,Math.min(width,height)/675));
    const trails = [];
    const bodies = paths.map(([fx,fy,rx,ry,speed,tail],i) => {
      const phase = i*.93+elapsed*.22;
      const y = ((fy+.07+elapsed*speed)%1.14-.07)*height;
      const x = fx*width+Math.sin(phase)*Math.min(width*.012,8);
      if (tail) {
        const nodes = Array.from({length:5},(_,j)=>{
          const p=(4-j)/4;
          return {x:x+Math.sin(p*3.3+phase)*p*7*size,y:y-height*tail*p,r:(.7+(1-p)*1.5)*size,opacity:.70-p*.46};
        });
        trails.push({id:'run-'+i,kind:'water',nodes});
      }
      return {id:'drop-'+i,x,y,rx:rx*size,ry:ry*size,vy:speed*height,kind:'water',opacity:.83};
    });
    glass.setBodies(bodies);
    glass.setTrails(trails);
  }
  function pace() {
    clearInterval(timer);
    const active = moving && !document.hidden;
    if (!glass) return;
    glass.setReducedMotion(!active);
    if (!active) return;
    stamp = performance.now();
    timer = setInterval(() => {
      const now = performance.now();
      elapsed += Math.min(.25,(now-stamp)/1000);
      stamp = now;
      drops();
    }, 105);
  }
  async function start() {
    if (glass || document.hidden || !scene.complete || !scene.naturalWidth) return;
    if (!pending) pending = new Promise((resolve,reject) => {
      if (window.RainModules?.['./fluid-glass.js']) { resolve(); return; }
      const tag=document.createElement('script');
      tag.src='./night-post/rain/engine.js';
      tag.onload=resolve;
      tag.onerror=reject;
      document.head.append(tag);
    });
    try {
      await pending;
      if (glass || document.hidden) return;
      const create=window.RainModules['./fluid-glass.js'].createFluidGlass;
      glass=create(get('wet-glass'),{image:()=>composite||art(),position:{x:.5,y:.5},reducedMotion:!moving});
      glass.setMode('rain');
      glass.setIntensity(.74);
      document.documentElement.classList.add('is-wet');
      drops();
      pace();
    } catch { pending=null; }
  }
  function refresh() {
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(() => {
      const rect=view.getBoundingClientRect(); width=rect.width; height=rect.height;
      snapshot(); drops(); start();
    });
  }
  function indicator() {
    get('rain-state').textContent = moving ? 'moving' : 'still';
    toggle.setAttribute('aria-pressed',String(moving));
  }
  toggle.addEventListener('click',()=>{
    moving=!moving;
    indicator(); pace();
    if (!glass) start();
  });
  reduced.addEventListener('change',()=>{moving=!reduced.matches;indicator();pace();});
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) start(); pace();});
  for (const img of [scene,print,companion]) img.addEventListener('load',refresh);
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(view);
  else window.addEventListener('resize',refresh);
  function openGlass(e) { return !!glass && moving && !e.target.closest('a,button,input,select,summary,details,dialog'); }
  document.addEventListener('pointermove',e=>{
    if (!openGlass(e) || e.pointerType==='touch') return;
    glass.setPointer({x:e.clientX,y:e.clientY,dx:e.movementX,dy:e.movementY,active:true});
  },{passive:true});
  document.addEventListener('pointerout',e=>{if (glass && !e.relatedTarget) glass.setPointer({active:false});});
  get('plates').addEventListener('pointerdown',e=>{if (openGlass(e)) glass.burst(e.clientX,e.clientY,'water');},{passive:true});
  indicator();refresh();
  return refresh;
}
