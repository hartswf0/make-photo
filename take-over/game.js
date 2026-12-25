'use strict';
const $=s=>document.getElementById(s),cl=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),mix=(a,b,u)=>a+(b-a)*u,mod=(v,n)=>(v%n+n)%n,pi=Math.PI,{sin,cos,abs,floor,round,min,max}=Math;
const canvas=$('set'),g=canvas.getContext('2d'),cream='#fff3d2',green='#43fcb5',gold='#ffcc34',red='#ff4031';
let W,H,stage,sceneT=0,lens=0;

function detectorAPI(exports){
const cdn=new URL('./engine/',location.href).href,pack={"vision_wasm_internal": ["vision_wasm_internal-0.bin", "vision_wasm_internal-1.bin", "vision_wasm_internal-2.bin", "vision_wasm_internal-3.bin"], "vision_wasm_nosimd_internal": ["vision_wasm_nosimd_internal-0.bin", "vision_wasm_nosimd_internal-1.bin", "vision_wasm_nosimd_internal-2.bin", "vision_wasm_nosimd_internal-3.bin"], "hand": ["hand-0.bin", "hand-1.bin", "hand-2.bin", "hand-3.bin", "hand-4.bin", "hand-5.bin", "hand-6.bin"]};
let tasks={},wasm;
async function unpack(k){
 const chunks=await Promise.all(pack[k].map(async n=>{let r=await fetch(cdn+n);if(!r.ok)throw Error('Model fetch '+r.status);return r.arrayBuffer()}));
 return new Uint8Array(await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
async function prepare(mode){
 const cfg=await exports.FilesetResolver.forVisionTasks(cdn.slice(0,-1));
 let key=cfg.wasmBinaryPath.includes('nosimd')?'vision_wasm_nosimd_internal':'vision_wasm_internal';
 const [engine,handModel]=await Promise.all([unpack(key),mode==='head'?null:unpack('hand')]);
 const url=URL.createObjectURL(new Blob([engine],{type:'application/wasm'}));
 wasm={...cfg,wasmBinaryPath:url};
 try{

 if((mode==='head'||mode==='both')&&!tasks.face){
   tasks.face=await exports.FaceDetector.createFromOptions(wasm,{runningMode:'VIDEO',minDetectionConfidence:.54,baseOptions:{modelAssetPath:cdn+'face.tflite',delegate:'CPU'}});
 }
 if((mode==='hand'||mode==='both')&&!tasks.hand){
   tasks.hand=await exports.HandLandmarker.createFromOptions(wasm,{runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5,minHandPresenceConfidence:.52,minTrackingConfidence:.5,baseOptions:{modelAssetBuffer:handModel,delegate:'CPU'}});
 }
} finally {URL.revokeObjectURL(url)}
}
function detect(im,mode,ts){
 let face=null,hand=null;
 if(mode!=='hand'){
  let k=tasks.face.detectForVideo(im,ts).detections[0]?.keypoints;
  if(k){
   let w=Math.hypot(k[0].x-k[1].x,(k[0].y-k[1].y)*im.height/im.width);
   if(w>.043)face={x:1-k[2].x,y:k[2].y,w,ratio:im.height/im.width};
  }
 }
 if(mode!=='head'){
  let h=tasks.hand.detectForVideo(im,ts).landmarks[0];
  if(h){
   const dist=(a,b)=>Math.hypot(h[a].x-h[b].x,(h[a].y-h[b].y)*im.height/im.width);
   const scale=Math.max(dist(5,17),dist(0,9)*.78);
   if(scale>.045)hand={x:1-h[8].x,y:h[8].y,palm:1-h[9].x,ratio:dist(4,8)/scale};
  }
 }
 return {face,hand}
}
return {prepare,detect,close:()=>Object.values(tasks).forEach(t=>t.close())}}
// Inputs share a single front-camera stream. Never send images to a server.
let manual=0,armed=false,nod=false,raw=0,profile='touch',steady=0,leanX=0,leanY=0,tracking=false,camReady=false,video=null,stamp=0,tiltAnchor=null;
let epoch=0,worker,stream,lastVideo=-1,lastGood=0,queued=false,center=null,engaged=false,opening=false,modeError='',pinch=false,shut=0,opened=0,point=0,headLatch=false,headCount=0,handLive=false,faceLive=false,aimAt=0,lastSample=0,smile=0,slowMode=false,detector=null,waiter=0;
const handOn=()=>profile==='hand'||profile==='both',faceOn=()=>profile==='head'||profile==='both';
function neutral(){
 center=null;armed=tracking=camReady=engaged=nod=pinch=headLatch=handLive=faceLive=false;
 lastGood=shut=opened=headCount=leanX=leanY=point=steady=raw=0;tiltAnchor=null;stamp=performance.now();lastVideo=-1
}
function status(){
 $('mode').setAttribute('aria-pressed',faceOn());$('hand').setAttribute('aria-pressed',handOn());
 $('mode').classList.toggle('on',faceOn());$('hand').classList.toggle('on',handOn())
}
function cancelCam(){
 epoch++;clearTimeout(waiter);worker?.terminate();worker=null;
 if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;
 if(video){video.pause();video.srcObject=null;video.remove();video=null}
 detector?.close();detector=null;removeEventListener('deviceorientation',tilted);
 profile='touch';queued=opening=slowMode=false;neutral();status();
}
function tilted(e){
 if(profile!=='tilt'||e.gamma==null||e.beta==null)return;
 let theta=(screen.orientation?.angle||0)*pi/180,x=e.gamma*cos(theta)+e.beta*sin(theta),y=e.beta*cos(theta)-e.gamma*sin(theta);
 if(!tiltAnchor)tiltAnchor=[x,y];
 if(manual>performance.now()||finger)return;
 let lean=(x-tiltAnchor[0])/15,dip=(y-tiltAnchor[1])/12;
 headInput(lean,dip);tracking=camReady=armed=true;lastGood=performance.now()
}
async function tilt(){
 cancelCam();let n=epoch;try{
 if(!window.DeviceOrientationEvent)throw Error();
 if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();
 if(n!==epoch)return;profile='tilt';addEventListener('deviceorientation',tilted);waiter=setTimeout(()=>{if(n===epoch&&!camReady)stopReason('Tilt unavailable. Drag to steer.')},3000)
 }catch{if(n===epoch)stopReason('Tilt unavailable. Drag to steer.')}
}
function stopReason(s){cancelCam();note(s,4)}
function trigger(){
 if(armed&&tracking&&!watch&&!nav&&A.finish===null&&A.t>.16&&!finger&&performance.now()>manual){nod=true;aimAt=performance.now()}
}
function headInput(x,y){
 leanX=mix(leanX,cl(x,-1.2,1.2),.51);leanY=mix(leanY,y,.64);
 if(profile==='both')return;
 if(leanY<.38){headLatch=false;headCount=0}
 if(leanY>.76&&!headLatch){if(++headCount>=2){headLatch=true;trigger()}}
 else if(!headLatch)headCount=0;
 if(!headLatch)raw=cl(leanX*5.5,-5.4,5.4)
}
function results({face,hand,time}){
 const now=performance.now();
 if(!time||now-time>300||nav||finger||now<manual||!A)return;
 if(faceOn()){
  faceLive=!!face;
  if(face){
   if(!center){
    if(!steady)steady=now;
    if(now-steady>=430){center={...face};leanX=leanY=0;headCount=0}
   }
   if(center)headInput((face.x-center.x)/cl(center.w*.94,.085,.195),(face.y-center.y)*face.ratio/cl(center.w*.45,.044,.105))
  }else{steady=0;headCount=0;headLatch=true}
 }
 if(handOn()){
  handLive=!!hand;
  if(hand){
   // Measure aperture relative to palm span. Retain aim while pinching.
   const h=cl((hand.x-.5)*15.8,-5.45,5.45);
   if(hand.ratio>.50){
    point=!tracking?h:mix(point,h,.57);raw=point;
    if(hand.ratio>.55){if(++opened>=2){engaged=true;pinch=false}}else opened=0;
    shut=0
   }else if(hand.ratio<.37){
    opened=0;if(++shut>=2&&engaged&&!pinch){pinch=true;engaged=false;trigger()}
   }else{shut=0;opened=0}
  }else{opened=shut=0;engaged=false}
 }
 let ok=handOn()?!!hand:!!face&&!!center;
 if(ok){lastGood=now;tracking=camReady=armed=true}
 else if(now-lastGood>175)lost()
}
function lost(){
 tracking=armed=nod=engaged=false;shut=headCount=0;
 if(A){A.hold=0;A.hot=-1}
}
function fail(n,e){
 if(n!==epoch)return;
 console.warn('Tracking',e?.message||e);
 let denied=e?.name==='NotAllowedError'||e?.name==='SecurityError';
 stopReason(denied?'Camera access is off. Tap or drag to play.':'Camera unavailable. Tap or drag to play.')
}
const feed=document.createElement('canvas'),feedCtx=feed.getContext('2d',{alpha:false});
async function startCam(which='head'){
 let desired=which==='head'?(faceOn()?handOn()?'hand':'touch':handOn()?'both':'head'):(handOn()?faceOn()?'head':'touch':faceOn()?'both':'hand');
 if(desired==='touch'){cancelCam();return}
 // Keep a granted stream across mode changes. Late requests close their own tracks.
 let prev=stream;stream=null;cancelCam();stream=prev;
 let n=epoch;opening=true;profile=desired;status();until=0;manual=0;
 if(watch)user();
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('No camera API');
  let st=prev||await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}},audio:false});
  if(n!==epoch){st.getTracks().forEach(t=>t.stop());return}
  stream=st;let v=document.createElement('video');video=v;v.muted=true;v.autoplay=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:.001;pointer-events:none';document.body.appendChild(v);v.srcObject=st;
  st.getVideoTracks()[0].onended=()=>{if(epoch===n)stopReason('Camera disconnected. Touch to play.')};
  await v.play();if(n!==epoch)return;
  waiter=setTimeout(()=>{if(epoch===n&&opening)fail(n,'Model load timed out')},40000);
  function ready(){if(n!==epoch)return;opening=false;clearTimeout(waiter);neutral()}
  async function fallback(){
   if(n!==epoch||slowMode)return;slowMode=true;worker?.terminate();worker=null;queued=false;
   try{
    let lib=await import('./engine/vision_bundle.mjs');
    if(n!==epoch)return;let local=detectorAPI(lib);await local.prepare(desired);
    if(n!==epoch){local.close();return}detector=local;ready()
   }catch(e){fail(n,e)}
  }
  if(!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap){fallback();return}
  try{
   worker=new Worker('vision.js');worker.onerror=fallback;
   worker.onmessage=({data})=>{if(epoch!==n||slowMode)return;if(data.error){fallback();return}if(data.ready){ready();return}queued=false;results(data)};
   worker.postMessage({init:desired})
  }catch{fallback()}
 }catch(e){fail(n,e)}
}
function eye(ms){
 if(profile==='touch')return;
 if(tracking&&ms-lastGood>275)lost();
 if(profile==='tilt'||opening||(!worker&&!detector)||!video||video.readyState<2||queued||video.currentTime===lastVideo||ms-lastSample<(slowMode?86:46))return;
 let n=epoch;lastVideo=video.currentTime;lastSample=ms;
 let ratio=video.videoWidth/video.videoHeight;if(!Number.isFinite(ratio)||ratio<=0)return;
 let width=round(min(384,420*ratio)),height=round(width/ratio);
 if(feed.width!==width||feed.height!==height){feed.width=width;feed.height=height}
 try{
  feedCtx.drawImage(video,0,0,width,height);let time=performance.now();
  if(detector){results({time,...detector.detect(feed,profile,time)});return}
  queued=true;
  createImageBitmap(feed).then(image=>{
   if(epoch!==n||!worker){image.close();return}
   worker.postMessage({time,mode:profile,image},[image])
  }).catch(e=>fail(n,e))
 }catch(e){fail(n,e)}
}
function previewCam(){
 if(!video||video.readyState<2||opening||tracking&&camReady)return;
 const w=min(125,W*.29),h=w*video.videoHeight/video.videoWidth;
 g.save();g.translate(W/2,H*.44);g.scale(-1,1);g.drawImage(video,-w/2,-h/2,w,h);g.strokeStyle=cream;g.lineWidth=2;g.strokeRect(-w/2,-h/2,w,h);g.restore()
}

function createStage([fantasy,jobs,dat,colors,titles,scripts,legal],extra){
 const T=THREE,canvas=$('world');
 Object.assign(dat,extra);const cache=new Map(),materials=new Map();
function matrix(a){const [x,y,z,b,c,d,e,f,g,h,j,k]=a.slice(2,14).map(Number);return new T.Matrix4().set(b,c,d,x,e,f,g,y,h,j,k,z,0,0,0,1)}
function part(n){
 if(cache.has(n))return cache.get(n);
 const buckets={};
 function walk(name,m,col){
 for(let l of dat[name].split('\n')){
  const a=l.trim().split(/\s+/),t=+a[0],c=a[1]=='16'?col:a[1];
  if(t==1)walk(a[14].toLowerCase().replaceAll('\\','/'),m.clone().multiply(matrix(a)),c);
  if(t==3||t==4){
    const pts=[],buf=buckets[c]??=[];
    for(let j=2;j<=t*3;j+=3)pts.push(new T.Vector3(+a[j],+a[j+1],+a[j+2]).applyMatrix4(m));
    for(let k of t==4?[0,1,2,0,2,3]:[0,1,2])buf.push(pts[k].x,pts[k].y,pts[k].z)
  }
 }}
 walk(n,new T.Matrix4(),'16');
 let entries=Object.entries(buckets).map(([c,v])=>{let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.scale(.997,-.997,.997);g.computeVertexNormals();return [c,g]});
 cache.set(n,entries);return entries
}
function material(id){
 if(!materials.has(id)){
 let [color,alpha]=colors[String(id)]||['#'+String(id).slice(-6),1];if(id=='0')color='#20232a';
 materials.set(id,new T.MeshStandardMaterial({color,roughness:.35,metalness:['82','142','297','179','134','383','334'].includes(id)?.22:0,side:T.DoubleSide,transparent:alpha<1,opacity:alpha,depthWrite:alpha==1}))
 }return materials.get(id)
}

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,S=(x,a=0,b=1)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)},sin=Math.sin,cos=Math.cos,PI=Math.PI,V=T.Vector3;
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:true})}catch(e){$('goal').textContent='Open in a browser with WebGL enabled.';throw e}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.5,140),key=new T.DirectionalLight(0xffebc4,2.36),fill=new T.HemisphereLight(0xfff7ef,0xffccbe,1.44),rim=new T.DirectionalLight(0xb0dbff,1.55);
key.position.set(-9,16,8);rim.position.set(6,9,-8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-13,right:13,top:14,bottom:-12,near:.5,far:48});key.shadow.normalBias=.032;key.shadow.bias=-.00025;
const floor=new T.Mesh(new T.PlaneGeometry(450,450),new T.MeshStandardMaterial({roughness:.79}));
floor.rotation.x=-PI/2;floor.receiveShadow=true;floor.position.y=-.025;
const set=new T.Group(),model=new T.Group(),root=new T.Group();root.add(model);scene.add(root,set,key,rim,fill,floor);
key.position.set(-11,21,10);key.shadow.camera.far=80;key.shadow.camera.updateProjectionMatrix();
fill.intensity=1.93;key.intensity=2.23;rim.intensity=1.44;
const rad=PI/180,flip=new T.Matrix4().makeScale(1,-1,1);
// The scene behind the mechanism is still the original LDraw set. Photograph it
// once per camera pose, then keep the working elements in live, sharp focus.
const backdrop=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
const lensScene=new T.Scene(),lensCam=new T.OrthographicCamera(-1,1,1,-1,0,2);
const matte=new T.Mesh(new T.PlaneGeometry(450,450),new T.ShadowMaterial({opacity:.24}));
matte.rotation.x=-PI/2;matte.position.y=-.015;matte.receiveShadow=true;scene.add(matte);
const dof=new T.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:{plate:{value:backdrop.texture},px:{value:new T.Vector2()}},
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D plate;
 uniform vec2 px;
 varying vec2 st;
 void main(){
   vec2 r=px*(.55+2.9*smoothstep(.42,.98,st.y));
   vec3 c=texture2D(plate,st).rgb*.2;
   for(int i=0;i<8;i++){
     float a=.78539816*float(i);
     c+=.10*texture2D(plate,st+vec2(cos(a),sin(a))*r).rgb;
   }
   c*=1.0-.58*dot(st-.5,st-.5);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`});
lensScene.add(new T.Mesh(new T.PlaneGeometry(2,2),dof));
let plateKey='',horizon;
renderer.autoClear=false;
let bounds,dim,center,units={},yaw=0,el=0;
function assembly(rows,parent){
 const instances=new Map(),box=new T.Box3();
 for(const line of rows){
   const m=new T.Matrix4().makeScale(.05,-.05,.05).multiply(matrix(line)).multiply(flip);
   for(const [c,g] of part(line[14])){
     const color=c=='16'?String(line[1]):c,k=g.id+'-'+color;
     if(!instances.has(k))instances.set(k,{g,color,ms:[]});instances.get(k).ms.push(m);
     if(!g.boundingBox)g.computeBoundingBox();
     box.union(g.boundingBox.clone().applyMatrix4(m))
   }
 }
 for(const {g,color,ms} of instances.values()){
   let b=new T.InstancedMesh(g,material(color),ms.length);
   ms.forEach((v,i)=>b.setMatrixAt(i,v));b.castShadow=b.receiveShadow=true;parent.add(b)
 }
 return box;
}
function clear(p){
 p.traverse(o=>{if(o.isInstancedMesh)o.dispose()});p.clear();p.position.setScalar(0);
}
function size(){
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(1600000/(W*H))));
 renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
 const q=min(1,Math.sqrt(700000/(W*H)));backdrop.setSize(round(W*q),round(H*q));dof.uniforms.px.value.set(1/W,1/H);plateKey='' 
}
function title(i){return i<=30?titles[i-1]:scripts[i-31][0]}
function mount(a){
 clear(model);clear(set);units={};bounds=new T.Box3();
 for(const [name,{rows,pivot}] of Object.entries(a.groups)){
   if(!rows.length)continue;
   let p=new T.Group(),c=new T.Group(),v=new V(pivot[0],pivot[1]*.4,pivot[2]);
   c.position.copy(v).negate();p.add(c);model.add(p);units[name]={p,v};
   bounds.union(assembly(rows,c));
 }
 center=bounds.getCenter(new V());dim=bounds.getSize(new V());root.position.set(-center.x,-bounds.min.y,-center.z);
 const j=(a.i-1)%30,lines=(a.i>30?jobs:fantasy)[j].split(/\r?\n/).filter(l=>l.startsWith('1 ')).map(l=>l.trim().split(/\s+/));
 const decor=assembly(lines,set),dc=decor.getCenter(new V()),ds=decor.getSize(new V());
 const hue=new T.Color('#'+scripts[j][8]);
 const sky=hue.clone().lerp(new T.Color(a.i>30?0xffce93:0x9deafa),.31);
 horizon=sky;plateKey='';scene.fog=new T.Fog(sky,25,60);
 floor.material.color.copy(hue).lerp(new T.Color(0xf2cb96),a.i>30?.49:.27);
 const scale=cl(Math.max(dim.x,14)*1.26/ds.x,.68,1.65);
 set.rotation.y=PI;set.scale.setScalar(scale);
 set.userData={dc,ds,scale,bottom:decor.min.y};
 yaw=(a.view?.[0]??12)*rad;el=(a.view?.[1]??29)*rad;
}
let reach=0;
function show(a,dt){
 for(let [n,{p,v}] of Object.entries(units)){
   const [x,h,z,y,r,b]=a.poses[n]||[0,0,0,0,0,0];
   p.position.copy(v);p.position.x+=x;p.position.y+=h*.4;p.position.z+=z;
   p.rotation.set(b*rad,y*rad,r*rad,'YXZ')
 }
 const tilt=(profile==='both'&&tracking?leanX*.13:0),orbit=watch?.065*sin(.69*a.t):0;
 let dir=lens===1?0:lens===2?-.49:(a.view?.[0]??12)*rad,alt=lens===1?1.31:lens===2?.345:(a.view?.[1]??29)*rad;
 const smooth=1-Math.exp(-dt*10);
 yaw+=(dir+tilt+orbit-yaw)*smooth;el+=(alt-el)*smooth;
 let sw=abs(cos(yaw))*dim.x+abs(sin(yaw))*dim.z,sd=abs(sin(yaw))*dim.x+abs(cos(yaw))*dim.z;
 const sh=sin(el)*sd+cos(el)*dim.y,depth=cos(el)*sd+sin(el)*dim.y;
 const aspect=W/H,scale=max(sw/.94,sh*aspect/(aspect<1?.5:.6));
 let dist=scale/aspect/(2*Math.tan(cam.fov*rad/2))+depth*.3;
 cam.far=max(140,dist+70);
 const cy=dim.y*.5,target=new V(0,cy,0);
 cam.position.set(dist*cos(el)*sin(yaw),cy+dist*sin(el),dist*cos(el)*cos(yaw));
 cam.lookAt(target);cam.updateProjectionMatrix();
 cam.projectionMatrix.elements[9]=(aspect<.88?.10:-.016);
 const s=set.userData,gap=dim.z*.5+4.1+s.ds.z*s.scale*.5;
 set.position.set(s.dc.x*s.scale-gap*sin(yaw)*.87,-s.bottom*s.scale,s.dc.z*s.scale-gap);
 scene.fog.near=dist+depth*.18;scene.fog.far=dist+gap+s.ds.z*s.scale*.7+9;
 reach=cl(sw/scale,.38,.95)*W*.5;
 const poseKey=[yaw,el].map(x=>x.toFixed(3)).join();
 if(plateKey!==poseKey){
  root.visible=matte.visible=false;floor.visible=set.visible=true;scene.background=horizon;
  renderer.setRenderTarget(backdrop);renderer.clear();renderer.render(scene,cam);
  renderer.setRenderTarget(null);plateKey=poseKey;scene.background=null;
  floor.visible=set.visible=false;root.visible=matte.visible=true;
 }
 renderer.clear();renderer.render(lensScene,lensCam);
 renderer.render(scene,cam)
}
return {mount,show,title,size,renderer,reach:()=>reach};
}


const code=i=>String((i-1)%30+1).padStart(2,'0')+(i>30?'B':'A');
const nextId=(i,step=1)=>{const n=mod(((i-1)%30)*2+(i>30?1:0)+step,60);return floor(n/2)+1+(n%2)*30};
const slug=s=>s.replace(/[^a-z0-9]+/gi,'-').replace(/-$/,'');
let A,bank=0,watch=false,doing=false,nav=false,finger=null,until=0,flash='',last=0,winTime=0,keys=new Set(),wins={},active=[],replay=null,lastFire=-1;
try{wins=JSON.parse(localStorage.getItem('sixty-marks-v1'))||{}}catch{}
function note(s,t=2){flash=s;until=performance.now()+t*1000}
function resize(){
 let rect=$('wrap').getBoundingClientRect();W=rect.width;H=rect.height;
 let ratio=min(2,devicePixelRatio||1);canvas.width=round(W*ratio);canvas.height=round(H*ratio);g.setTransform(ratio,0,0,ratio,0,0);
 stage.size()
}
function filmIcon(){
 $('film').textContent=watch?'Ⅱ':'▷';$('film').setAttribute('aria-label',watch?'Take over':'Watch film')
}
function start(i,r){
 if(r===undefined)r=watch?Math.max(0,(wins[i]||1)-1):(wins[i]||0)%3;
 A=buildMachine(i,r,(x,f,m,k)=>clicks.hit(x,f,m,cl(k,0,6)));stage.mount(A);
 bank=winTime=until=manual=raw=0;lastFire=-1;doing=armed=nod=false;finger=null;keys.clear();active=[];replay=null;
 if(watch)try{const frames=JSON.parse(localStorage.getItem('take60-'+i+'-'+r));if(frames?.length>0)replay=frames}catch{}
 $('job').textContent=code(i)+'  '+stage.title(i)+'  ⌄';
 $('job').title=A.name;filmIcon();marks();
 if(location.hash.toUpperCase()!=='#'+code(i))history.replaceState(null,'','#'+code(i));
}
function marks(){
 for(const [n,id] of [1+(A.i-1)%30,31+(A.i-1)%30].entries()){
  const p=$('pin').children[n];p.className=(wins[id]?'f ':'')+(id===A.i?'now':'')
 }
}
function remember(){
 winTime=0;
 if(watch)return;
 if(A.finish){
  wins[A.i]=A.round+1;marks();try{
   localStorage.setItem('sixty-marks-v1',JSON.stringify(wins));
   if(active.length<14000)localStorage.setItem('take60-'+A.i+'-'+A.round,JSON.stringify(active))
  }catch{}
 }
}
function user(){
 if(!watch)return;
 watch=false;filmIcon();replay=null;
 if(A.finish!==null)start(A.i,A.round);
}
function movie(){
 watch=!watch;
 if(watch)start(A.i);else{filmIcon();replay=null}
}
function setHand(e){
 const px=e.clientX-canvas.getBoundingClientRect().left;
 raw=cl((px-W/2)/stage.reach(),-1,1)*5.4;
 if(A.i===2&&finger&&Math.abs(e.clientY-finger.y)>6){
    raw=cl((e.clientY-finger.y)/(Math.min(H*.17,105)),-1,1)*5.4;
 }
 manual=performance.now()+1200;armed=doing=true
}
canvas.onpointerdown=e=>{
 if(finger||nav||!A)return;
 canvas.setPointerCapture(e.pointerId);
 let after=A.finish!==null,take=watch;user();
 finger={id:e.pointerId,x:e.clientX,y:e.clientY,after,take};
 if(!after)setHand(e);
};
canvas.onpointermove=e=>{
 if(finger?.id===e.pointerId&&!finger.after)setHand(e)
};
canvas.onpointerup=e=>{
 if(finger?.id!==e.pointerId)return;
 const p=finger;finger=null;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(A.i!==2&&abs(dy)>max(70,abs(dx)*1.6)){start(nextId(A.i,dy<0?1:-1));return}
 if(p.after){start(A.finish?nextId(A.i):A.i);return}
 if(p.take&&abs(dx)+abs(dy)<9){nod=false;return}
 setHand(e);nod=true;
};
canvas.onpointercancel=()=>{finger=null;armed=nod=false};
function side(which){
 for(const [n,b] of [...document.querySelectorAll('.tab')].entries())b.setAttribute('aria-pressed',n===which);
 for(const b of $('tray').querySelectorAll('[data-i]'))b.hidden=(+b.dataset.i>30?1:0)!==which
}
function toggleTray(force=!nav){
 nav=force;$('tray').style.display=nav?'grid':'none';finger=null;nod=false;
 if(nav)side(A.i>30?1:0);
 if(nav)for(const b of $('tray').querySelectorAll('[data-i]')){
  const id=+b.dataset.i;b.className=(id===A.i?'here ':'')+(wins[id]?'done':'')
 }
}
function rig(){lens=(lens+1)%3;$('rig').textContent=['Cerebro','Overhead','Dolly'][lens]}
function keydown(e){
 const k=e.key.toLowerCase();
 if(e.repeat)return;
 if(k==='escape'){if(nav)toggleTray(false);else cancelCam();return}
 if(!A||nav||e.target.tagName==='BUTTON'&&k==='enter')return;
 if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
 if(k==='arrowup'||k==='arrowdown')start(nextId(A.i,k==='arrowup'?1:-1));
 if(k==='r')start(A.i,A.round);if(k==='c')rig();if(k==='f')movie();
 if(k==='h')startCam('head');if(k==='p')startCam('hand');if(k==='0')neutral();
 if([' ','a','d','arrowleft','arrowright','1','2','3'].includes(k)){
  user();if(A.finish!==null){start(A.finish?nextId(A.i):A.i);return}
  armed=doing=true;manual=performance.now()+1500;keys.add(k);
  if(k===' ')nod=true;
  if(['1','2','3'].includes(k)){raw=(+k-2)*3.54;nod=true}
 }
}
function draw(dt){
 stage.show(A,dt);g.clearRect(0,0,W,H);
 const sensor=profile!=='touch'&&!watch&&!finger&&manual<performance.now();
 let msg=typeof A.hint==='function'?A.hint():A.hint;
 let tip=watch?'Touch to take over':A.input==='tap'?'Tap to act':
  [4,6,9,14,21,25,27,28,34,38,51,52,56,60].includes(A.i)?'Drag left or right':A.i===2?'Drag up or down · Release to cross':'Drag left or right · Release to act';
 if(A.finish!==null){
  msg=A.result;tip=A.finish?'Next · '+stage.title(nextId(A.i)):'Tap to retry'
 }else if(sensor){
  if(!tracking||!camReady){
   msg=opening?'Allow the front camera to play.':profile==='tilt'?'Hold the phone steady.':handOn()?'Point with an open hand.':'Look straight ahead to center.';
   tip='Touch to play manually';previewCam()
  }else tip=handOn()?'Point · Pinch to act':profile==='tilt'?'Tilt · Dip to act':'Lean · Nod to act'
 }
 if((sensor&&tracking||keys.size>0||watch||finger)&&A.finish===null){
  const x=W/2+cl(raw/5.4,-1,1)*stage.reach(),y=H*(H>W?.718:.755);
  g.save();g.shadowColor='#0008';g.shadowBlur=3;g.fillStyle=sceneT-lastFire<.15?'#ffd542':'#fff';
  g.beginPath();g.arc(x,y,sceneT-lastFire<.15?6:3.5,0,2*pi);g.fill();g.restore()
 }
 if(performance.now()<until)msg=flash;
 if($('goal').textContent!==msg)$('goal').textContent=msg;
 if($('action').textContent!==tip)$('action').textContent=tip;
}
function frame(ms){
 const dt=last?min(.09,max(0,(ms-last)/1000)):0;last=ms;
 if(!nav&&!document.hidden){
  sceneT+=dt;
  if(!finger&&manual<ms)eye(ms);
  if(keys.has('arrowleft')||keys.has('a'))raw=cl(raw-8*dt,-5.4,5.4);
  if(keys.has('arrowright')||keys.has('d'))raw=cl(raw+8*dt,-5.4,5.4);
  const paused=profile!=='touch'&&!watch&&!finger&&manual<ms&&(!tracking||!armed);
  if(A.finish!==null){
   winTime+=dt;
   if(winTime>(watch?1.85:2.3)&&!finger)start(A.finish?nextId(A.i):A.i)
  }else if(!paused){
    bank+=dt;
    while(bank>=STEP&&A.finish===null){
     let u=cl(raw/5.4,-1,1),fire=nod,on=armed;
     if(watch){
      if(replay&&active.length<replay.length){[u,fire,on]=replay[active.length]}
      else{[u,fire]=A.auto(A.t);on=true}
      raw=u*5.4
     }
     if(active.length<15000)active.push([u,+!!fire,+!!on]);
     if(fire)lastFire=sceneT;
     advance(A,u,fire,on);nod=false;bank-=STEP;
     if(A.finish!==null)remember()
    }
  }
  draw(dt)
 }
 requestAnimationFrame(frame)
}
function download(){
 const url=URL.createObjectURL(new Blob([mpd(A)],{type:'application/octet-stream'})),a=document.createElement('a');
 a.href=url;a.download=code(A.i)+'-'+slug(stage.title(A.i))+'.mpd';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function route(){
 const s=location.hash.slice(1),n=cl(parseInt(s)||1,1,30);
 return !s||/a$/i.test(s)?n:n+30
}
function setup(){
 for(const [j,b] of [...document.querySelectorAll('.tab')].entries())b.onclick=()=>side(j);
 for(let j=0;j<60;j++){
  const i=nextId(1,j),b=document.createElement('button');b.dataset.i=i;
  const badge=document.createElement('b');badge.textContent=code(i);b.append(badge,stage.title(i));
  b.onclick=()=>{toggleTray(false);start(i)};$('tray').append(b)
 }
 for(const [id,title,fn] of [['tiltBtn','Tilt',tilt],['center','Center',neutral],['audioBtn',clicks.label(),()=>clicks.toggle()],['mpd','↓ MPD',download],['close','Close',()=>{}]]){
  const b=document.createElement('button');b.id=id;b.textContent=title;b.className='utility';b.onclick=()=>{toggleTray(false);fn()};$('utility').append(b)
 }
 $('job').onclick=()=>toggleTray();$('mode').onclick=()=>startCam('head');$('hand').onclick=()=>startCam('hand');$('rig').onclick=rig;
 $('go').onclick=()=>{if(profile!=='touch')neutral();start(A.i,A.round)};
 $('next').onclick=()=>start(nextId(A.i));$('back').onclick=()=>start(nextId(A.i,-1));$('film').onclick=movie;
 addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe($('wrap'));
 addEventListener('hashchange',()=>{toggleTray(false);start(route())});
 document.addEventListener('keydown',keydown);document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){cancelCam();keys.clear()}});
 addEventListener('pagehide',cancelCam);
 resize();watch=location.search.includes('film');start(route());draw(0);requestAnimationFrame(frame)
}
async function loadSet(url){
 const res=await fetch(url);if(!res.ok)throw Error('Could not load '+url);
 const buf=await res.arrayBuffer(),z=new Uint8Array(buf);
 return z[0]===31?new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json():JSON.parse(new TextDecoder().decode(buf))
}
async function boot(){
 const [packed,parts]=await Promise.all([loadSet('./stage.gz'),loadSet('./parts.gz?v=60a')]);
 if(packed[0].length!==30||packed[1].length!==30||catalog.size!==60)throw Error('Incomplete scenes');
 stage=createStage(packed,parts);setup()
}
boot().catch(e=>{console.error(e);$('goal').textContent='Could not start 3D. Tap to retry.';canvas.onclick=()=>location.reload()});

