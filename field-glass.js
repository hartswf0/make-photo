import { makeSurfaceWater } from './field-water.js?v=f721d901b2aa';

// The photograph, condensation and moving water occupy three different image planes.
const makeCanvas = () => document.createElement('canvas');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;
const zones = ['0','I','II','III','IV','V','VI','VII','VIII','IX','X'];

function generator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function fitImage(ctx, frame, x, y, w, h) {
  const {image} = frame;
  const [left, top, width, height] = frame.crop;
  const iw = image.videoWidth || image.naturalWidth || image.width, ih = image.videoHeight || image.naturalHeight || image.height;
  if (!iw || !ih) return;
  const sw = iw * width, sh = ih * height;
  const scale = Math.max(w / sw, h / sh);
  const sx = iw * left + (sw - w / scale) * frame.aim;
  const sy = ih * top + (sh - h / scale) * .5;
  ctx.drawImage(image, sx, sy, w / scale, h / scale, x, y, w, h);
}

function beadPath(ctx, rx, ry, lean) {
  ctx.beginPath();
  ctx.moveTo(lean * rx, -ry);
  ctx.bezierCurveTo(rx * .72, -ry, rx * 1.03, -ry * .12, rx * .97, ry * .31);
  ctx.bezierCurveTo(rx * .90, ry * .92, rx * .35, ry * 1.03, -rx * .12, ry);
  ctx.bezierCurveTo(-rx * .80, ry, -rx, ry * .60, -rx * .96, ry * .23);
  ctx.bezierCurveTo(-rx, -ry * .33, -rx * .48, -ry * .97, lean * rx, -ry);
  ctx.closePath();
}

export function mountFieldGlass(host, feedback) {
  const world = host.querySelector('#world-canvas');
  const dew = host.querySelector('#dew-glass');
  const rain = host.querySelector('#wet-glass');
  const worldCtx = world.getContext('2d');
  const dewCtx = dew.getContext('2d');
  const rainCtx = rain.getContext('2d');
  const sharp = makeCanvas(), soft = makeCanvas(), spot = makeCanvas();
  spot.width=spot.height=21;
  const spotCtx=spot.getContext('2d',{willReadFrequently:true});
  const sharpCtx = sharp.getContext('2d');
  const wiped = host.querySelector('#wiped-glass'), polished = wiped.getContext('2d');
  const mask = makeCanvas(), maskCtx = mask.getContext('2d');
  const before = makeCanvas(), oldCtx = before.getContext('2d');
  const contact = host.querySelector('#contact-glass'), touchCtx = contact.getContext('2d');
  const trialLayer=document.getElementById('trial-glass');
  const liveGlass=document.getElementById('trial-wipe'),liveCtx=liveGlass.getContext('2d');
  const sample = makeCanvas(), sampleCtx = sample.getContext('2d');
  const probe=makeCanvas(),probeCtx=probe.getContext('2d',{willReadFrequently:true});
  probe.width=sample.width=224;probe.height=sample.height=142;
  let paneActive=false, sampleSource=null, sampled=false, lastSample=0, rebeadAt=0, hadWater=false;
  const water = makeSurfaceWater(collect,feedback);
  const brush = makeCanvas(); brush.width=brush.height=96;
  const brushCtx=brush.getContext('2d'), feather=brushCtx.createRadialGradient(49,46,4,48,48,47);
  feather.addColorStop(0,'rgba(255,255,255,.98)');feather.addColorStop(.53,'rgba(255,255,255,.94)');
  feather.addColorStop(.82,'rgba(255,255,255,.58)');feather.addColorStop(1,'rgba(255,255,255,0)');
  brushCtx.fillStyle=feather;brushCtx.fillRect(0,0,96,96);
  let blendStart=0, lastWipe=0, lastMaskFade=0, liveFrame=null, mediaTime=-1;
  const softCtx = soft.getContext('2d');
  let width = 0, height = 0, dpr = 1, frames = [], beads = [], streams = [];
  let focus = 'glass', paused = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let elapsed = 0, handle = 0, previous = 0;
  const hasBlur = 'filter' in worldCtx;

  function sources(ctx) {
    if (frames.length === 1) {
      fitImage(ctx, frames[0], 0, 0, width, height);
    } else if (frames.length === 2) {
      if (width >= height) {
        fitImage(ctx, frames[0], 0, 0, width / 2, height);
        fitImage(ctx, frames[1], width / 2, 0, width / 2, height);
      } else {
        fitImage(ctx, frames[0], 0, 0, width, height / 2);
        fitImage(ctx, frames[1], 0, height / 2, width, height / 2);
      }
    }
  }

  function worldPlane(now=performance.now()) {
    if (!frames.length || !width) return;
    sharpCtx.setTransform(dpr,0,0,dpr,0,0);
    sources(sharpCtx);
    worldCtx.setTransform(dpr,0,0,dpr,0,0);
    if (focus==='glass') {
      const sw=Math.max(1,Math.round(width*.30)), sh=Math.max(1,Math.round(height*.30));
      if(soft.width!==sw || soft.height!==sh){soft.width=sw;soft.height=sh;}
      softCtx.imageSmoothingQuality='high';
      if(hasBlur)softCtx.filter='blur(.52px)';
      softCtx.drawImage(sharp,-1,-1,sw+2,sh+2);
      worldCtx.drawImage(soft,1,1,sw-2,sh-2,0,0,width,height);
    } else worldCtx.drawImage(sharp,0,0,width,height);
    if(blendStart) {
      const t=clamp((now-blendStart)/560,0,1);
      if(t<1){worldCtx.save();worldCtx.globalAlpha=1-t*t*(3-2*t);worldCtx.drawImage(before,0,0,width,height);worldCtx.restore();}
      else blendStart=0;
    }
    host.classList.add('ready');
  }

  // Water stays in pane coordinates while the view underneath it changes.
  function clearTrace() {
    lastWipe=0;lastMaskFade=0;
    maskCtx.clearRect(0,0,mask.width,mask.height);
    polished.clearRect(0,0,wiped.width,wiped.height);
  }
  function paintTrace(now) {
    if(!lastWipe)return;
    const age=now-lastWipe;
    if(age>4800){clearTrace();return;}
    if(age>390) {
      const dt=Math.max(0,now-Math.max(lastMaskFade,lastWipe+390));
      maskCtx.save();maskCtx.globalCompositeOperation='destination-out';
      maskCtx.fillStyle='rgba(0,0,0,'+(1-Math.exp(-dt/770))+')';
      maskCtx.fillRect(0,0,mask.width,mask.height);maskCtx.restore();
    }
    lastMaskFade=now;
    if(paneActive)return;
    polished.clearRect(0,0,wiped.width,wiped.height);
    polished.drawImage(sharp,0,0,wiped.width,wiped.height);
    polished.save();polished.globalCompositeOperation='destination-in';
    polished.drawImage(mask,0,0,wiped.width,wiped.height);polished.restore();
  }
  function wipe(ax,ay,bx,by,weight=1) {
    if(paused || !frames.length)return;
    const radius=clamp(Math.min(width,height)*.15,49,126)*clamp(weight,.7,1.25);
    const dx=bx-ax,dy=by-ay,count=clamp(Math.ceil(Math.hypot(dx,dy)/(radius*.16)),1,32);
    const sx=mask.width/width,sy=mask.height/height;
    maskCtx.save();maskCtx.setTransform(sx,0,0,sy,0,0);
    for(let i=0;i<=count;i++){
      const u=i/count,x=ax+dx*u,y=ay+dy*u;
      maskCtx.save();maskCtx.translate(x,y);maskCtx.rotate(-.29);
      maskCtx.drawImage(brush,-radius,-radius*.62,2*radius,1.24*radius);maskCtx.restore();
    }
    maskCtx.restore();
    lastWipe=lastMaskFade=performance.now();
    paintTrace(lastWipe);
  }
  function bead(ctx, x, y, rx, ry, lean, pigment) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(lean * .29);
    if (rx < 1.5) {
      ctx.fillStyle = 'rgba(7,18,17,.53)';
      ctx.beginPath(); ctx.ellipse(0,0,rx,ry,lean*.25,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = 'rgba(239,250,244,.79)';
      ctx.fillRect(-rx*.45,ry*.2,Math.max(.50,rx*.85),Math.max(.60,ry*.56));
      ctx.restore(); return;
    }
    beadPath(ctx,rx,ry,lean);
    ctx.fillStyle = 'rgba(8,21,21,.46)'; ctx.fill();
    ctx.save(); ctx.clip();
    const lens = paneActive ? (sampled ? sample : null) : sharp;
    if (lens && frames.length && rx > 2) {
      // A bead refracts the current scene upside down.
      const pixelX=lens.width/width, pixelY=lens.height/height;
      const area=Math.min(lens.width,lens.height,Math.max(30,rx*13)*Math.min(pixelX,pixelY));
      const sx=clamp(x*pixelX-area/2,0,lens.width-area), sy=clamp(y*pixelY-area/2,0,lens.height-area);
      ctx.save();ctx.scale(-1,-1);ctx.globalAlpha=.83;
      ctx.drawImage(lens,sx,sy,area,area,-rx,-ry,2*rx,2*ry);
      ctx.restore();
    }
    const bend=ctx.createLinearGradient(-rx*.2,-ry,rx*.19,ry);
    bend.addColorStop(0,'rgba(229,240,227,.51)');
    bend.addColorStop(.13,'rgba(20,34,33,.80)');
    bend.addColorStop(.47,'rgba(11,23,23,.45)');
    bend.addColorStop(.70,pigment?'rgba(53,195,203,.58)':'rgba(196,222,217,.38)');
    bend.addColorStop(.86,pigment?'rgba(78,235,236,.91)':'rgba(232,246,240,.86)');
    bend.addColorStop(1,'rgba(42,61,58,.44)');
    ctx.fillStyle=bend;ctx.fillRect(-rx-1,-ry-1,rx*2+2,ry*2+2);
    ctx.beginPath();ctx.ellipse(-rx*.27,ry*.44,rx*.36,Math.max(.5,ry*.16),-.38,0,Math.PI*2);
    ctx.fillStyle='rgba(249,255,245,.75)';ctx.fill();
    ctx.restore();
    ctx.beginPath();ctx.moveTo(-.78*rx,.52*ry);ctx.quadraticCurveTo(-rx*1.12,-.13*ry,-rx*.62,-.6*ry);
    ctx.lineWidth=Math.max(.4,rx*.085);ctx.strokeStyle='rgba(233,246,237,.56)';ctx.stroke();
    ctx.restore();
  }

  function geometry() {
    const rand=generator(80473);
    beads=[];
    const density=Math.min(2000,Math.round(width*height/440));
    for(let i=0;i<density;i++){
      const x=rand()*width, y=rand()*height, size=rand();
      const rx=size<.74 ? mix(.5,1.8,rand()) : size<.963 ? mix(1.6,3.7,rand()) : mix(3.5,6.4,rand());
      const openField=Math.sin(x/71+y/127)+Math.sin(y/51-x/153);
      if(openField>.95 && rand()<.64) continue;
      const ry=rx*(1+rand()*(size>.90?1.10:.68));
      beads.push({x,y,rx,ry,lean:rand()*.75-.375,pigment:rand()<.025});
    }
    const n=clamp(Math.round(width/135),4,13);
    streams=Array.from({length:n},(_,i)=>{
      const accent=i===n-1 || (n>7 && i===Math.floor(n*.37));
      const x=(i===n-1 ? .84 : (i+.24+rand()*.55)/n)*width;
      return {x,offset:i===n-1?height*.47:rand()*height,length:accent ? Math.min(320,height*.34) : mix(40,Math.min(180,height*.25),rand()),
        radius:accent ? mix(3.4,5.0,rand()):mix(1.3,3.7,rand()),speed:mix(13,42,rand()),phase:rand()*9,accent,amplitude:accent?mix(5,8,rand()):mix(2,6.5,rand())};
    });
  }
  function condensation() {
    dewCtx.setTransform(dpr,0,0,dpr,0,0);
    dewCtx.clearRect(0,0,width,height);
    for(const b of beads) if(!(b.dryUntil>elapsed)) bead(dewCtx,b.x,b.y,b.rx,b.ry,b.lean,b.pigment);
  }
  function collect(x,y,radius) {
    if(paused)return 0;
    let area=0;
    for(const b of beads) {
      if(b.dryUntil>elapsed || Math.abs(b.x-x)>radius || Math.hypot(b.x-x,b.y-y)>radius)continue;
      area+=b.rx*b.ry*.45;
      b.dryUntil=elapsed+2.4+b.rx*.3;
      const reach=Math.ceil(Math.max(b.rx,b.ry)+2);
      dewCtx.clearRect(b.x-reach,b.y-reach,reach*2,reach*2);
      rebeadAt=rebeadAt || elapsed+2.5;
      if(area>32)break;
    }
    return area;
  }
  function drawContact() {
    touchCtx.setTransform(dpr,0,0,dpr,0,0);
    touchCtx.clearRect(0,0,width,height);water.draw(touchCtx,bead);
  }
  function composeTrial() {
    if(!paneActive)return;
    const tracing=Boolean(lastWipe);
    if(liveGlass.hidden===tracing){
      liveGlass.hidden=!tracing;trialLayer.classList.toggle('tracing',tracing);
    }
    // In ordinary playback the compositor moves three persistent layers independently.
    if(!tracing)return;
    liveCtx.clearRect(0,0,liveGlass.width,liveGlass.height);
    liveCtx.drawImage(dew,0,0);liveCtx.drawImage(rain,0,0);
    liveCtx.save();liveCtx.globalCompositeOperation='destination-out';
    liveCtx.drawImage(mask,0,0,liveGlass.width,liveGlass.height);liveCtx.restore();
  }
  function sampleWorld(now) {
    if(!paneActive || !sampleSource || now-lastSample<950)return;
    lastSample=now;
    const source=sampleSource;
    // Refresh the small refraction texture independently of the falling water.
    source.ownerDocument.defaultView?.requestAnimationFrame(()=>{
      if(!paneActive || source!==sampleSource)return;
      try {
        probeCtx.clearRect(0,0,probe.width,probe.height);
        probeCtx.drawImage(source,0,0,probe.width,probe.height);
        const center=probeCtx.getImageData(probe.width/2-1,probe.height/2-1,3,3).data;
        if(!center.some((v,i)=>i%4===3 && v>10))return;
        sampleCtx.clearRect(0,0,sample.width,sample.height);sampleCtx.drawImage(probe,0,0);
        if(!sampled){sampled=true;condensation();}
      } catch {probe.width=224;sampleSource=null;}
    });
  }

  function spine(s,y) {
    return s.x+s.amplitude*(Math.sin(y*.029+s.phase)*.60+Math.sin(y*.081+s.phase)*.21+Math.sin(y*.13+s.phase)*.045+Math.sin(y*.013+s.phase)*.43);
  }
  function runoff(ctx,s,head) {
    const tail=head-s.length;
    if(head < -5 || tail > height+5) return;
    const x=spine(s,head);
    const tint=ctx.createLinearGradient(0,tail,0,head+1);
    tint.addColorStop(0,'rgba(208,232,223,0)');
    tint.addColorStop(.30,'rgba(212,225,217,.17)');
    tint.addColorStop(.72,s.accent?'rgba(72,206,212,.64)':'rgba(227,237,228,.51)');
    tint.addColorStop(1,s.accent?'rgba(49,220,227,.91)':'rgba(192,219,214,.70)');
    ctx.lineCap='round';ctx.lineJoin='round';
    const path=(dx,start)=>{
      ctx.beginPath();ctx.moveTo(spine(s,start)+dx,start);
      for(let y=start+3;y<head;y+=3)ctx.lineTo(spine(s,y)+dx,y);
      ctx.lineTo(x+dx,head);
    };
    path(-.6,tail);ctx.lineWidth=s.radius*.69;ctx.strokeStyle='rgba(17,38,36,.22)';ctx.stroke();
    path(.4,tail);ctx.lineWidth=s.radius*(s.accent?.72:.52);ctx.strokeStyle=tint;ctx.stroke();
    path(.8,head-s.length*.25);ctx.lineWidth=.65;ctx.strokeStyle=s.accent?'rgba(138,252,248,.70)':'rgba(242,249,239,.53)';ctx.stroke();
    bead(ctx,x,head,s.radius,s.radius*1.5,.14,s.accent);
  }
  function drawStreams(ctx) {
    for(const s of streams) {
      const length=height+s.length+14;
      const glide=elapsed*s.speed + s.speed*.85*(Math.sin(elapsed*.92+s.phase)-Math.sin(s.phase));
      const head=(s.offset+glide)%length;
      runoff(ctx,s,head);
      runoff(ctx,s,head-length);
    }
  }

  function movingWater() {
    rainCtx.setTransform(dpr,0,0,dpr,0,0);
    rainCtx.clearRect(0,0,width,height);
    drawStreams(rainCtx);
  }

  function tick(now) {
    handle=0;
    if(paused || document.hidden) return;
    if(now-previous>=40) {
      const dt=previous ? Math.min((now-previous)/1000,.09) : 0;
      elapsed+=dt;
      previous=now;
      const changed=liveFrame && liveFrame.readyState>=2 && !liveFrame.seeking && Math.abs(liveFrame.currentTime-mediaTime)>.045;
      if(changed || blendStart){
        if(changed)mediaTime=liveFrame.currentTime;
        worldPlane(now);
      }
      if(rebeadAt && elapsed>=rebeadAt){
        condensation();rebeadAt=beads.some(b=>b.dryUntil>elapsed)?elapsed+.45:0;
      }
      sampleWorld(now);movingWater();paintTrace(now);
      const wet=water.tick(dt);
      if(wet || hadWater)drawContact();
      hadWater=wet;composeTrial();
    }
    handle=requestAnimationFrame(tick);
  }
  function schedule() {
    if(handle)cancelAnimationFrame(handle);
    handle=0;previous=0;
    if(!paused && !document.hidden)handle=requestAnimationFrame(tick);
  }

  function resize() {
    const w=host.clientWidth,h=host.clientHeight,scale=Math.min(1.35,window.devicePixelRatio||1,Math.sqrt(850000/Math.max(1,w*h)));
    if(!w || !h || (w===width && h===height && scale===dpr))return;
    width=w;height=h;dpr=scale;
    for(const layer of [world,sharp,dew,rain,wiped,before,contact,liveGlass]){
      layer.width=Math.round(w*scale);layer.height=Math.round(h*scale);
    }
    mask.width=Math.max(1,Math.ceil(w*.32));mask.height=Math.max(1,Math.ceil(h*.32));
    blendStart=0;clearTrace();water.resize(w,h);geometry();worldPlane();condensation();movingWater();drawContact();composeTrial();
  }
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(host);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',schedule);
  resize();schedule();

  function reading(x,y) {
    if(!frames.length)return '';
    const region=21*dpr, sx=clamp(x*dpr-region/2,0,world.width-region), sy=clamp(y*dpr-region/2,0,world.height-region);
    spotCtx.drawImage(world,sx,sy,region,region,0,0,21,21);
    spotCtx.save();
    if(focus==='place'){
      spotCtx.globalAlpha=.36;
      if(hasBlur)spotCtx.filter='blur(2.2px)';
    }
    for(const layer of [dew,rain]) spotCtx.drawImage(layer,sx,sy,region,region,0,0,21,21);
    spotCtx.restore();
    if(lastWipe)spotCtx.drawImage(wiped,sx,sy,region,region,0,0,21,21);
    spotCtx.drawImage(contact,sx,sy,region,region,0,0,21,21);
    const data=spotCtx.getImageData(8,8,5,5).data;
    const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
    let light=0;
    for(let i=0;i<data.length;i+=4) light+=.2126*linear(data[i])+.7152*linear(data[i+1])+.0722*linear(data[i+2]);
    // Perceptual print lightness places an 18% gray near V and paper white at X.
    const yBar=light/25;
    const lightness=yBar<=.008856?903.3*yBar:116*Math.cbrt(yBar)-16;
    const zone=clamp(Math.round(lightness/10),0,10);
    return 'Zone '+zones[zone];
  }
  function capture(box) {
    const print=makeCanvas();
    print.width=box.w>=box.h?1500:1200; print.height=box.w>=box.h?1200:1500;
    const ctx=print.getContext('2d');
    const k=print.width/box.w;
    ctx.imageSmoothingQuality='high';
    if(focus==='glass' && !hasBlur) {
      ctx.drawImage(world,box.x*dpr,box.y*dpr,box.w*dpr,box.h*dpr,0,0,print.width,print.height);
    } else {
      ctx.save();
      ctx.setTransform(k,0,0,k,-box.x*k,-box.y*k);
      if(focus==='glass')ctx.filter='blur('+2.15*k+'px)';
      sources(ctx);
      ctx.restore();
    }
    // Reprint the same menisci and runoff positions at plate resolution.
    const water=makeCanvas();
    water.width=print.width;water.height=print.height;
    const wc=water.getContext('2d');
    wc.setTransform(k,0,0,k,-box.x*k,-box.y*k);
    for(const b of beads) {
      if(b.dryUntil>elapsed || b.x+b.rx<box.x || b.x-b.rx>box.x+box.w || b.y+b.ry<box.y || b.y-b.ry>box.y+box.h)continue;
      bead(wc,b.x,b.y,b.rx,b.ry,b.lean,b.pigment);
    }
    drawStreams(wc);
    let overlay=water;
    ctx.save();
    if(focus==='place') {
      ctx.globalAlpha=.36;
      if(hasBlur)ctx.filter='blur('+2.2*k+'px)';
      else {
        overlay=makeCanvas();overlay.width=Math.ceil(box.w/4);overlay.height=Math.ceil(box.h/4);
        overlay.getContext('2d').drawImage(water,0,0,overlay.width,overlay.height);
      }
    }
    ctx.drawImage(overlay,0,0,print.width,print.height);
    ctx.restore();
    if(lastWipe)ctx.drawImage(wiped,box.x*dpr,box.y*dpr,box.w*dpr,box.h*dpr,0,0,print.width,print.height);
    ctx.drawImage(contact,box.x*dpr,box.y*dpr,box.w*dpr,box.h*dpr,0,0,print.width,print.height);
    return new Promise((resolve,reject)=>print.toBlob(blob=>blob?resolve(blob):reject(Error('Plate encoding failed')),'image/jpeg',.95));
  }
  return {
    setFrames(next,blend=true){
      if(blend && frames.length && !paused && !document.hidden){
        oldCtx.drawImage(world,0,0,before.width,before.height);blendStart=performance.now();
      } else if(blend || !frames.length)blendStart=0;
      frames=next;liveFrame=null;mediaTime=-1;
      worldPlane();condensation();movingWater();paintTrace(performance.now());
    },
    setFilm(video){
      if(!frames.length || !video?.videoWidth)return;
      frames[0]={...frames[0],image:video,crop:[0,0,1,1]};liveFrame=video;mediaTime=video.currentTime;
      worldPlane();paintTrace(performance.now());
    },
    refreshWorld(){worldPlane();if(lastWipe)paintTrace(performance.now());},
    settle(){blendStart=0;worldPlane();paintTrace(performance.now());},
    wipe,
    press(x,y,p){if(paused){feedback('tap',x/Math.max(1,width),6,0);return;}water.press(x,y,p);drawContact();composeTrial();},
    move(x,y){if(!paused)water.move(x,y);},
    release(sound){water.release(sound);},
    setTrial(on){
      if(paneActive!==on){
        if(on)trialLayer.append(dew,rain,liveGlass,contact);
        else {host.insertBefore(dew,wiped);host.insertBefore(rain,wiped);host.append(contact);}
      }
      paneActive=on;sampleSource=null;sampled=false;lastSample=0;
      liveGlass.hidden=true;trialLayer.classList.remove('tracing');
      clearTrace();condensation();movingWater();drawContact();composeTrial();
    },
    sampleFrom(source){if(paneActive)sampleSource=source;},
    holdPhoto(image) {
      const previousFrames=frames, previousFilm=liveFrame;
      const update=()=>{blendStart=0;clearTrace();worldPlane();condensation();movingWater();drawContact();};
      frames=[{image,crop:[0,0,1,1],aim:.5}];liveFrame=null;update();
      return ()=>{frames=previousFrames;liveFrame=previousFilm;mediaTime=-1;update();};
    },
    setFocus(next){focus=next;host.dataset.focus=focus;worldPlane();},
    setPaused(on){paused=on;if(on){blendStart=0;water.clear();drawContact();clearTrace();worldPlane();composeTrial();}schedule();}, get paused(){return paused;},
    get width(){return width;},get height(){return height;},reading,capture
  };
}
