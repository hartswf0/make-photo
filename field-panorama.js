// The tripod stays put. Its orthonormal camera axes rotate inside a 2:1 spherical film.
const tau = Math.PI * 2;
const limit = (n, low, high) => Math.max(low, Math.min(high, n));
const verticalFov = Math.tan(78 * Math.PI / 360);
function basis(yaw, pitch, roll) {
  const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
  const cr=Math.cos(roll), sr=Math.sin(roll);
  return new Float32Array([
    cy*cr-sy*sp*sr, cp*sr, -sy*cr-cy*sp*sr,
    -cy*sr-sy*sp*cr, cp*cr, sy*sr-cy*sp*cr,
    sy*cp, sp, cy*cp
  ]);
}

function gpuProjector() {
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl',{alpha:false,depth:false,stencil:false,antialias:false,
    preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!gl)return null;
  function shader(type, code) {
    const result=gl.createShader(type);
    gl.shaderSource(result,code);gl.compileShader(result);
    if(!gl.getShaderParameter(result,gl.COMPILE_STATUS))throw Error('Panorama shader unavailable');
    return result;
  }
  const vertex=shader(gl.VERTEX_SHADER,
    'attribute vec2 corner;varying vec2 point;void main(){point=corner;gl_Position=vec4(corner,0.,1.);}');
  const fragment=shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec2 point;
    uniform vec2 extent;
    uniform mat3 axes;
    uniform sampler2D sphere;
    void main(){
      vec3 d=normalize(axes*vec3(point*extent,1.0));
      vec2 uv=vec2(fract(.5+atan(d.x,d.z)/6.28318530718),.5-asin(clamp(d.y,-1.,1.))/3.14159265359);
      gl_FragColor=texture2D(sphere,uv);
    }`);
  const program=gl.createProgram();
  gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Panorama program unavailable');
  gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'corner');
  gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  const axes=gl.getUniformLocation(program,'axes'),extent=gl.getUniformLocation(program,'extent');
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  let tw=0,th=0;
  return {canvas, maxPixels:1350000, draw(media,axesValue,aspect,newFrame) {
    if(newFrame){
      const w=media.videoWidth||media.naturalWidth,h=media.videoHeight||media.naturalHeight;
      if(tw!==w || th!==h){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,media);tw=w;th=h;
      }else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,media);
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniformMatrix3fv(axes,false,axesValue);gl.uniform2f(extent,verticalFov*aspect,verticalFov);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }};
}

// A cached inverse projection keeps low-graphics devices on the same spherical film.
// Interpolate longitude on its shortest arc across the seam. Sample the polar cells exactly.
function softwareProjector() {
  const canvas=document.createElement('canvas'),context=canvas.getContext('2d',{alpha:false});
  const source=document.createElement('canvas'),read=source.getContext('2d',{alpha:false,willReadFrequently:true});
  let texture, map, image, lastAxes, lastAspect;
  function lookup(axes,aspect) {
    const w=canvas.width,h=canvas.height,sw=source.width,sh=source.height,step=8;
    const cols=Math.ceil(w/step)+1,rows=Math.ceil(h/step)+1;
    const grid=new Float32Array(cols*rows*2);
    function project(x,y,array,i) {
      const a=(2*x/w-1)*verticalFov*aspect,b=(1-2*y/h)*verticalFov;
      const dx=axes[0]*a+axes[3]*b+axes[6],dy=axes[1]*a+axes[4]*b+axes[7],dz=axes[2]*a+axes[5]*b+axes[8];
      array[i]=.5+Math.atan2(dx,dz)/tau;
      array[i+1]=.5-Math.atan2(dy,Math.hypot(dx,dz))/Math.PI;
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)project(i*step,j*step,grid,2*(j*cols+i));
    if(!map || map.length!==w*h)map=new Uint32Array(w*h);
    if(!image || image.width!==w || image.height!==h)image=context.createImageData(w,h);
    const point=new Float32Array(2);
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
      const k=2*(j*cols+i),m=k+2*cols;
      const u=grid[k],v=grid[k+1],top=grid[k+2]-u,left=grid[m]-u,across=grid[m+2]-u;
      const ut=top-Math.round(top),ul=left-Math.round(left),ur=across-Math.round(across);
      const vt=grid[k+3]-v,vl=grid[m+1]-v,vr=grid[m+3]-v;
      const polar=Math.max(Math.abs(ut),Math.abs(ul),Math.abs(ur))>.18;
      for(let y=j*step;y<Math.min(h,(j+1)*step);y++) {
        const b=(y+.5-j*step)/step;
        for(let x=i*step;x<Math.min(w,(i+1)*step);x++){
          const a=(x+.5-i*step)/step;
          let uu=u+b*ul+a*((1-b)*ut+b*(ur-ul)), vv=v+b*vl+a*((1-b)*vt+b*(vr-vl));
          if(polar){project(x+.5,y+.5,point,0);uu=point[0];vv=point[1];}
          map[y*w+x]=Math.min(sh-1,Math.max(0,Math.floor(vv*sh)))*sw+Math.floor((uu-Math.floor(uu))*sw);
        }
      }
    }
  }
  return {canvas,maxPixels:235000,draw(media,axes,aspect,newFrame) {
    const iw=media.videoWidth||media.naturalWidth,ih=media.videoHeight||media.naturalHeight;
    const w=Math.min(1024,iw),h=Math.round(ih*w/iw);
    if(source.width!==w || source.height!==h){source.width=w;source.height=h;map=null;newFrame=true;}
    if(newFrame || !texture) {
      read.drawImage(media,0,0,w,h);
      texture=new Uint32Array(read.getImageData(0,0,w,h).data.buffer);
    }
    if(!map || image.width!==canvas.width || image.height!==canvas.height || lastAxes!==axes || lastAspect!==aspect){
      lookup(axes,aspect);lastAxes=axes;lastAspect=aspect;
    }
    const pixels=new Uint32Array(image.data.buffer);
    for(let i=0;i<map.length;i++)pixels[i]=texture[map[i]];
    context.putImageData(image,0,0);
  }};
}

export function createPanorama(host,changed) {
  let driver=null, room=null, dest=host, active=null, still=null, film=null, media=null;
  let yaw=0,pitch=0,roll=0,axes=basis(0,0,0),dirty=false,paintJob=0,listenJob=0,lastVideoFrame=-1;
  let wantsMotion=false, playing=false, failed=false,blocked=false, timer=0;
  function notify(type){changed(type);}
  function installDriver(next) {
    const last=driver?.canvas;
    driver=next;
    const canvas=driver.canvas;
    canvas.className='pano-projection';canvas.setAttribute('aria-hidden','true');
    if(last?.parentNode)last.replaceWith(canvas);else dest.prepend(canvas);
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();
      if(driver.canvas!==canvas)return;
      installDriver(softwareProjector());dirty=true;paint();notify('surface');
    });
  }
  function ensureDriver() {
    if(driver)return;
    let gpu;
    try{gpu=gpuProjector();}catch{}
    installDriver(gpu || softwareProjector());
  }
  function relocate(target) {
    if(!target || dest===target)return;
    observer.unobserve(dest);dest=target;
    if(driver)dest.prepend(driver.canvas);
    observer.observe(dest);queueDraw();
  }
  const observer=new ResizeObserver(()=>queueDraw());observer.observe(host);
  function paint() {
    if(!media || !driver || document.hidden)return false;
    const w=dest.clientWidth,h=dest.clientHeight;
    if(!w||!h)return false;
    const scale=Math.min(devicePixelRatio||1,dest===host?1:1.5,Math.sqrt(driver.maxPixels/(w*h)));
    const canvas=driver.canvas,cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));
    if(canvas.width!==cw || canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    driver.draw(media,axes,w/h,dirty);dirty=false;
    notify('frame');return true;
  }
  function queueDraw() {
    if(!media || paintJob || document.hidden)return;
    paintJob=requestAnimationFrame(()=>{paintJob=0;paint();});
  }
  function cancelFrames() {
    if(listenJob)cancelAnimationFrame(listenJob);
    listenJob=0;
  }
  function followVideo() {
    if(!film || listenJob || !wantsMotion || document.hidden || film.paused)return;
    const current=film;
    const tick=()=>{
      listenJob=0;
      if(film!==current || !wantsMotion || current.paused || document.hidden)return;
      // An occluded inline video can decode without dispatching video-frame callbacks.
      // Poll the decoder from the visible view and upload only when its frame changes.
      const decoded=current.getVideoPlaybackQuality?.().totalVideoFrames;
      const frame=decoded || Math.floor(current.currentTime*30);
      if(current.readyState>=2 && frame!==lastVideoFrame){
        media=current;dirty=true;lastVideoFrame=frame;queueDraw();
      }
      followVideo();
    };
    listenJob=requestAnimationFrame(tick);
  }
  function play() {
    if(!film || !wantsMotion || document.hidden || blocked || failed)return;
    const current=film;
    current.play().then(()=>{
      if(film===current && wantsMotion){playing=true;notify('motion');followVideo();}
    }).catch(err=>{
      if(film!==current || !wantsMotion || err?.name==='AbortError')return;
      blocked=true;playing=false;notify('motion');
    });
  }
  function startFilm() {
    if(!active || !wantsMotion || failed || document.hidden)return;
    if(film){if(film.paused)play();else followVideo();return;}
    const v=document.createElement('video');film=v;
    v.className='feed-source pano-film';v.muted=true;v.defaultMuted=true;v.playsInline=true;v.loop=true;
    v.disablePictureInPicture=true;v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');
    v.preload='auto';host.prepend(v);
    v.addEventListener('loadeddata',()=>{
      if(film!==v)return;
      media=v;dirty=true;paint();notify('ready');followVideo();
    });
    v.addEventListener('error',()=>{
      if(film!==v)return;
      failed=true;playing=false;
      if(still?.naturalWidth){media=still;dirty=true;queueDraw();}
      notify('error');
    });
    v.src=active+'.mp4'+room.version;play();
  }
  function resetFilm() {
    clearTimeout(timer);cancelFrames();
    if(film){
      const old=film;film=null;old.pause();old.removeAttribute('src');old.load();old.remove();
    }
    playing=false;blocked=false;failed=false;lastVideoFrame=-1;
  }
  function clear() {
    resetFilm();if(still){still.onload=null;still.onerror=null;}still=media=null;
    active=room=null;wantsMotion=false;
    if(paintJob)cancelAnimationFrame(paintJob);paintJob=0;
    relocate(host);
  }
  function use(row) {
    const url=row.panorama;
    if(room && url===active && room.version===(row.panVersion?'?v='+row.panVersion:''))return;
    clear();ensureDriver();active=url;
    room={version:row.panVersion?'?v='+row.panVersion:''};
    yaw=pitch=roll=0;axes=basis(0,0,0);dirty=true;
    const photo=new Image();still=photo;photo.decoding='async';photo.fetchPriority='high';
    photo.onload=()=>{if(still!==photo || media===film && film)return;media=photo;dirty=true;paint();notify('ready');};
    photo.onerror=()=>{if(still===photo && !media)notify('error');};
    photo.src=url+'.webp'+room.version;
  }
  function setMotion(on,immediate=false) {
    wantsMotion=Boolean(on);clearTimeout(timer);
    if(!on || document.hidden){
      cancelFrames();film?.pause();playing=false;notify('motion');return;
    }
    if(!room)return;
    if(immediate || film)startFilm();
    else timer=setTimeout(startFilm,170);
  }
  function turn(dx,dy,twist=0) {
    yaw=(yaw+dx)%tau;pitch=limit(pitch+dy,-Math.PI/2,Math.PI/2);roll=(roll+twist)%tau;
    axes=basis(yaw,pitch,roll);queueDraw();
  }
  function retry() {
    const imageFailed=!still?.naturalWidth;
    if(imageFailed && still){const src=still.src;still.src=src;}
    if(failed)resetFilm();
    blocked=false;setMotion(true,true);
  }
  function snapshot() {
    if(!paint())return null;
    const image=document.createElement('canvas');image.width=driver.canvas.width;image.height=driver.canvas.height;
    image.getContext('2d').drawImage(driver.canvas,0,0);return image;
  }
  return {use,clear,relocate,setMotion,turn,retry,snapshot,
    get orientation(){return axes.slice();},
    pose(matrix){axes=matrix;yaw=Math.atan2(axes[6],axes[8]);pitch=Math.asin(limit(axes[7],-1,1));roll=Math.atan2(axes[1],axes[4]);queueDraw();},
    center(){yaw=pitch=roll=0;axes=basis(0,0,0);queueDraw();},
    get canvas(){return driver?.canvas;},get ready(){return Boolean(media);},get url(){return active;},
    get playing(){return playing;},get failed(){return failed;},get blocked(){return blocked;}};
}
