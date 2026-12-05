import { printPlate } from './field-print.js?v=3bb9a5421758';
import { createPanorama } from './field-panorama.js?v=6818e50295c8';

function frame(image, crop) {
  return {image,crop:crop?crop.split(' ').map(Number):[0,0,1,1],aim:.5};
}

// Keep the current world on the glass until the next source can draw.
export function mountFeed(host,glass,report) {
  const fallback=document.getElementById('scene-image'),pictures=new Map();
  let take=null,request=0,warmup=0,film=null,incoming=null;
  let moving=true,suspended=false,ready=false,glassSource=null;
  const sphere=createPanorama(host,sphereChanged);

  function imageAt(url) {
    if(!url)return Promise.reject(Error('Missing source'));
    if(pictures.has(url))return pictures.get(url);
    const image=fallback?.getAttribute('src')===url?fallback:new Image();
    if(image!==fallback)image.src=url;
    const decoded=image.decode().then(()=>image).catch(error=>{pictures.delete(url);throw error;});
    if(pictures.size>=9)pictures.delete(pictures.keys().next().value);
    pictures.set(url,decoded);return decoded;
  }
  function discard(video) {
    if(!video)return;
    video.onloadeddata=video.onerror=null;video.pause();video.removeAttribute('src');video.load();video.remove();
  }
  function readyView() {
    ready=true;host.dataset.view=take.row.key;host.removeAttribute('aria-busy');
    report({ready:true,look:take.look,compare:take.compare});
  }
  function rawSphere() {return take?.row.panorama && take.look==='raw' && !take.compare;}
  function sphereChanged(event) {
    if(!take || sphere.url!==take.row.panorama)return;
    if(rawSphere() && sphere.ready && !suspended) {
      if(glassSource!==sphere.canvas || !ready) {
        glassSource=sphere.canvas;glass.setFrames([frame(glassSource)]);readyView();
      }else if(event==='frame')glass.refreshWorld();
      host.dataset.playback=sphere.playing?'loop':'still';
    }
    if(event==='error' && !sphere.ready)report({ready:false,failed:true});
  }
  function playFlat() {
    if(!ready || !moving || suspended || !take?.row.clip || take.look!=='raw' || take.compare) {
      film?.pause();if(incoming){discard(incoming);incoming=null;}
      if(ready)host.dataset.playback=film?'paused':'still';
      return;
    }
    if(film) {
      const current=film;
      current.play().then(()=>{if(current===film)host.dataset.playback='loop';}).catch(()=>{});
      return;
    }
    if(incoming)return;
    const ticket=request;
    const video=document.createElement('video');incoming=video;
    video.muted=video.defaultMuted=video.playsInline=video.loop=true;
    video.preload='auto';video.setAttribute('playsinline','');video.setAttribute('aria-hidden','true');
    video.className='feed-source';host.prepend(video);
    video.onerror=()=>{if(incoming===video){incoming=null;discard(video);}};
    video.onloadeddata=async()=>{
      try {
        await video.play();
        if(incoming!==video || ticket!==request || suspended || !moving)return;
        glass.setFilm(video);film=video;incoming=null;host.dataset.playback='loop';
      }catch{if(incoming===video){incoming=null;discard(video);}}
    };
    video.src=take.row.clip;video.load();
  }
  function playback() {
    if(rawSphere()) {
      film?.pause();
      sphere.setMotion(moving && !suspended);
    }else {
      if(sphere.url)sphere.setMotion(false);
      playFlat();
    }
  }
  async function draw(ticket,row,look,compare) {
    if(ticket!==request)return;
    if(rawSphere()) {
      sphere.use(row);sphereChanged('ready');playback();return;
    }
    try {
      let [main,pair]=await Promise.all([imageAt(row.still),compare?imageAt(row.pair).catch(()=>null):null]);
      if(ticket!==request)return;
      if(look!=='raw'){
        try {
          const {blob}=await printPlate(main,look);
          if(ticket!==request)return;
          const proof=new Image(),url=URL.createObjectURL(blob);
          try{proof.src=url;await proof.decode();main=proof;}finally{URL.revokeObjectURL(url);}
        }catch{look='raw';}
      }
      if(ticket!==request)return;
      const frames=[frame(main,row.crop)];if(pair)frames.push(frame(pair,row.pairWindow));
      glassSource=null;glass.setFrames(frames);take={row,look,compare:Boolean(pair)};readyView();playback();
    }catch{
      if(ticket!==request)return;
      host.removeAttribute('aria-busy');host.dataset.playback='unavailable';report({ready:false,failed:true});
    }
  }
  return {
    show(row,look,compare,immediate=false) {
      const ticket=++request;ready=false;glassSource=null;cancelAnimationFrame(warmup);
      const warm=host.querySelector('video[data-warm]');
      if(warm && (!row?.panorama || look!=='raw' || compare ||
        warm.src!==new URL(row.panorama+'.mp4?v='+row.panVersion,document.baseURI).href))discard(warm);
      discard(incoming);incoming=null;discard(film);film=null;
      if(sphere.url && sphere.url!==row?.panorama)sphere.clear();
      else if(sphere.url)sphere.setMotion(false);
      take=row?{row,look,compare}:null;host.dataset.playback=row?'loading':'still';
      host.setAttribute('aria-busy',String(Boolean(row)));report({ready:false});
      if(!row)return;
      if(immediate)draw(ticket,row,look,compare);
      else warmup=requestAnimationFrame(()=>draw(ticket,row,look,compare));
    },
    get projector(){return rawSphere() && sphere.url===take.row.panorama ? sphere : null;},
    get canTurn(){return Boolean(this.projector);},
    turn(dx,dy){this.projector?.turn(dx,dy);},
    retry(){if(this.projector && moving && (sphere.failed || sphere.blocked))sphere.retry();},
    setMotion(on){moving=on;playback();if(on)this.retry();},
    suspend(on){suspended=on;playback();},
    get ready(){return ready;}
  };
}
