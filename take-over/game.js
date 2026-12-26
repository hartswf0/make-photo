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
 let entries=Object.entries(buckets).map(([c,v])=>{let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return [c,g]});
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
const model=new T.Group();
scene.add(model,key,rim,fill,floor);
key.position.set(-13,25,14);key.shadow.camera.far=90;key.shadow.camera.updateProjectionMatrix();
fill.intensity=1.35;key.intensity=2.20;rim.intensity=1.27;
const rad=PI/180;
let bounds,dim,center,units={},yaw=0,el=0;
function assembly(rows,parent,thaw,name){
 const instances=new Map(),box=new T.Box3();
 for(const line of rows){
   const m=new T.Matrix4().makeScale(.05,-.05,-.05).multiply(matrix(line));
   for(const [c,g] of part(line[14])){
     const color=c=='16'?String(line[1]):c,k=g.id+'-'+color+(thaw?'-'+thaw[rows.indexOf(line)]:'');
     if(!instances.has(k))instances.set(k,{g,color,ms:[],slots:[],melt:thaw?.[rows.indexOf(line)]});instances.get(k).ms.push(m);instances.get(k).slots.push(line.original);
     if(!g.boundingBox)g.computeBoundingBox();
     box.union(g.boundingBox.clone().applyMatrix4(m))
   }
 }
 for(const {g,color,ms,slots,melt} of instances.values()){
   let b=new T.InstancedMesh(g,material(color),ms.length);
   if(melt!==undefined){
    b.material=b.material.clone();b.material.transparent=true;b.material.depthWrite=true;
    b.userData={own:true,tint:material(String(melt)).color,ice:b.material.color.clone()};
   }
   b.userData.slots=slots;b.userData.key=name;
   ms.forEach((v,i)=>b.setMatrixAt(i,v));b.castShadow=b.receiveShadow=true;parent.add(b)
 }
 return box;
}
function clear(p){
 p.traverse(o=>{if(o.isInstancedMesh){if(o.userData.own)o.material.dispose();o.dispose()}});p.clear();p.position.setScalar(0);
}
function size(){
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(1600000/(W*H))));
 renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
}
function title(i){return i<=30?titles[i-1]:scripts[i-31][0]}
function mount(a){
 liftPart(null);removeGhost();clear(model);units={};bounds=new T.Box3();
 for(const [name,{rows,pivot}] of Object.entries(a.groups)){
   if(!rows.length&&!Object.values(a.groups).some(g=>g.parent===name))continue;
   const p=new T.Group(),c=new T.Group(),v=new V(pivot[0],pivot[1]*.4,-pivot[2]);
   p.name=name;c.position.copy(v).negate();p.add(c);model.add(p);
   const box=assembly(rows,c,a.groups[name].thaw,name);
   units[name]={p,c,v,mid:box.getCenter(new V())};if(!a.groups[name].transient)bounds.union(box);
 }
 for(const [name,unit] of Object.entries(units)){
   const parent=a.groups[name].parent;
   if(parent)units[parent].c.add(unit.p)
 }
 center=bounds.getCenter(new V());dim=bounds.getSize(new V());
 const hue=new T.Color('#'+scripts[(a.i-1)%30][8]);
 const sky=hue.clone().lerp(new T.Color(a.i>30?0xffdb9e:0x94dfea),a.i===1?.32:.2);
 scene.background=sky;scene.fog=new T.Fog(sky,30,80);
 floor.material.color.copy(hue).lerp(new T.Color(0xffcc8c),a.i>30?.26:.07);
 floor.position.y=bounds.min.y-.018;
 if(a.i===1){
  floor.material.color.set('#096472');sky.set('#178e9e');rim.color.set('#79f8ff');
 }else rim.color.set('#b0dbff');
 yaw=(a.view?.[0]??12)*rad;el=(a.view?.[1]??27)*rad;
}
// Use the actual transformed LDraw triangles, including nested pivots.
// Small pieces get a finger-width allowance around their projected surface.
const ray=new T.Raycaster(),ghost=new T.Group(),shadowInk=new T.MeshBasicMaterial({
 color:0xfff1a9,transparent:true,opacity:.32,depthWrite:false,side:T.FrontSide
});
scene.add(ghost);
let selected=null,guide=null;
const screen=v=>{const p=v.clone().project(cam);return [(1+p.x)*W*.5,(1-p.y)*H*.5]};
function transform(name,poses){
 const mat=new T.Matrix4();
 for(let j=name;j;j=A.groups[j]?.parent){
  const {v}=units[j], [x,h,z,y,r,b]=poses[j]||[0,0,0,0,0,0];
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(b*rad,-y*rad,r*rad,'YXZ'));
  m.setPosition(v.clone().add(new V(x,h*.4,-z)).sub(v.clone().applyMatrix4(m)));
  mat.premultiply(m)
 }
 return mat
}
function descends(k,roots){
 for(let n=k;n;n=A.groups[n]?.parent)if(roots.includes(n))return true;
 return false
}
function removeGhost(){
 for(const mesh of ghost.children)mesh.dispose();
 ghost.clear();guide=null
}
function echo(grip){
 removeGhost();
 if(!grip||grip.spin)return;
 for(const [k,unit] of Object.entries(units)){
  if(!descends(k,grip.roots))continue;
  const m=transform(k,grip.goal);
  for(const b of unit.c.children){
   if(!b.isInstancedMesh)continue;
   const v=new T.InstancedMesh(b.geometry,shadowInk,b.count);
   v.instanceMatrix=b.instanceMatrix.clone();v.matrixAutoUpdate=false;
   v.matrix.copy(m);v.frustumCulled=false;ghost.add(v)
  }
 }
 guide=grip
}
// Play happens on a shallow stage. Project each head and chest separately.
// A swept disc catches fast flicks even when neither endpoint is inside.
function silhouettes(){
 const list=[];
 A.cast.forEach(({face,body,person},index)=>{
  const u=units[face],at=u.mid.clone().applyMatrix4(u.c.matrixWorld);
  const [x,y]=screen(at),pixel=Math.abs(screen(at.clone().add(new V(1,0,0)))[0]-x);
  const r=cl(pixel*(person?.7:.89),9,38);
  list.push({x,y,r,index,body,face});
  if(person&&face!==body){
   const torso=at.clone().add(new V(0,-1.32,0));
   let [x1,y1]=screen(torso);
   if(A.groups[body].rows.length<=12&&units[body]){
    const pos=units[body].mid.clone().applyMatrix4(units[body].c.matrixWorld);
    if(pos.distanceTo(at)<2.7)[x1,y1]=screen(pos)
   }
   list.push({x:x1,y:y1,r:r*1.23,index,body,face})
  }
 });
 return list
}
function greet(g,x,y){
 const s=silhouettes().filter(s=>Math.hypot(x-s.x,y-s.y)<s.r+4)
    .sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0];
 if(s){
  registerContact(s.index,x>=s.x?-1:1,.57,1);
  if(g)g.sender=s.index;
  return true
 }
}
function collide(g,x,y,stamp=A.t*1000){
 if(g.spin)return [x,y];
 const ox=g.toy?0:g.from[0]+g.start*(g.to[0]-g.from[0])-g.x;
 const oy=g.toy?0:g.from[1]+g.start*(g.to[1]-g.from[1])-g.y;
 const a=g.prevX??(g.x+ox),b=g.prevY??(g.y+oy);
 const elapsed=cl(stamp-(g.time??(stamp-24)),8,100);g.time=stamp;
 let u=x+ox,v=y+oy;
 const dx=u-a,dy=v-b,len=dx*dx+dy*dy;
 if(len<.1)return [x,y];
 const unit=Math.max(1,Math.min(W,H)/390),power=cl(Math.sqrt(len)/elapsed/unit*.51,.23,1.32);
 const target=!g.toy&&Math.hypot(u-g.to[0],v-g.to[1])<Math.max(24,g.size*.22);
 const near=new Set();
 let first=2,block;
 for(const s of silhouettes()){
  if(g.sender===s.index||g.name===s.face||g.name===s.body||g.roots&&descends(s.face,g.roots))continue;
  const radius=s.r+cl((g.radius||.57)*s.r,5,21);
  const ax=a-s.x,ay=b-s.y,proj=-(ax*dx+ay*dy),c=ax*ax+ay*ay-radius*radius;
  if((u-s.x)**2+(v-s.y)**2<(radius+7)**2)near.add(s.index);
  const det=proj*proj-len*c;
  if(det<0||proj<=0)continue;
  const f=(proj-Math.sqrt(det))/len;
  if(f>1||f<-.03||f>=first)continue;
  first=Math.max(0,f);block={...s,radius}
 }
 if(block){
  const {x:cx,y:cy,radius,index}=block;
  if(!g.inside?.has(index)){
   const dir=Math.sign(dx)||1;
   registerContact(index,dir,power,2);
   if(g.sender!==undefined)registerContact(g.sender,-dir,power*.65,2)
  }
  near.add(index);
  if(!target&&(g.free||g.toy)){
   const nx=(a+first*dx-cx)/radius,ny=(b+first*dy-cy)/radius;
   const impulse=Math.min(0,dx*nx+dy*ny)*(1-first);
   // Remove normal velocity, retaining tangential travel and a small rebound.
   const bounce=Math.min(8,power*4);
   u+=nx*(bounce-impulse);v+=ny*(bounce-impulse)
  }
 }
 g.inside=near;g.prevX=u;g.prevY=v;
 return [u-ox,v-oy]
}

// Find the real group under the fingertip, with leeway for small props.
// Attachment tests use the point grabbed as well as the group's center.
function worldPoint(name){
 const b=units[name];return b.mid.clone().applyMatrix4(b.c.matrixWorld)
}
function pixel(name){return screen(worldPoint(name))}
function prank(x,y,primary){
 if(!A.accident||A.step>=A.steps.length)return;
 const dist=([u,v])=>Math.hypot(x-u,y-v);
 const options=[];
 if(A.trouble){
  const at=pixel(A.rescue);
  if(dist(at)<Math.max(78,min(W,H)*.23)||A.fireVisible&&dist(pixel('blaze'))<65)return {undo:true,x,y};
  ray.setFromCamera({x:x*2/W-1,y:1-y*2/H},cam);
  const hit=ray.intersectObject(units[A.rescue].p,true).length;
  return hit?{undo:true,x,y}:null
 }
 for(const side of (A.i===1?[1,-1]:[1])){
   const [source,target]=A.pair(side);
   for(const [a,b] of [[source,target],[target,source]]){
    const from=pixel(a),to=pixel(b);
    let rank=dist(from);
    if(primary?.name===a||primary&&descends(primary.name,[a]))rank=Math.min(rank,19);
    if(rank>32){
     ray.setFromCamera({x:x*2/W-1,y:1-y*2/H},cam);
     if(!ray.intersectObject(units[a].p,true).length)continue;
     rank=27
    }
    // Carry a whole figure when its helmet or head is touched.
    let name=a;
    const parent=A.groups[a].parent;
    if(parent&&A.links.some(l=>l.name===a)&&A.groups[parent].rows.length<=14)name=parent;
    options.push({a,b,name,rank,side,x,y,from,to,at:worldPoint(a),span:Math.hypot(from[0]-to[0],from[1]-to[1])})
   }
 }
 if(options.length)return options.sort((u,v)=>u.rank-v.rank)[0];
 if(primary?.toy){
  let name=primary.name;
  if(A.links.some(l=>l.name===name))name=A.groups[name].parent;
  name=A.belts.find(p=>p.feet===name)?.name||name;
  const rows=A.groups[name].rows;
  if(rows.length<=14&&rows.some(r=>r[14]==='973.dat')){
   return {name,b:name,solo:true,x,y,from:[x,y],to:[x,y],span:0,side:1,at:primary.at}
  }
 }
}
function misdirect(alt,x,y,g){
 const dx=x-alt.x,dy=y-alt.y,d=Math.hypot(dx,dy);
 if(alt.undo){
  alt.pull=cl(d/Math.min(80,W*.21));return
 }
 const q=pixel(alt.b),start=alt.from;
 const end=([u,v])=>Math.min(Math.hypot(x-u,y-v),Math.hypot(start[0]+dx-u,start[1]+dy-v));
 const gap=Math.min(end(q),end(alt.to));
 const goal=g&&!g.toy&&g.to&&!g.spin?Math.hypot(g.from[0]+dx-g.to[0],g.from[1]+dy-g.to[1]):Infinity;
 const near=cl(alt.span*.47,16,36);
 alt.hit=!alt.solo&&d>=Math.min(15,alt.span*.42)&&gap<near&&gap+3<goal;
 if(g?.spin&&(A.step>0||alt.rank>7&&gap>12))alt.hit=false;
 const off=g?.to&&!g.spin?Math.abs((g.to[1]-g.from[1])*dx-(g.to[0]-g.from[0])*dy)/Math.max(1,g.size):0;
 alt.loose=(!g||g.toy||alt.hit||off>20&&gap<alt.span*.8)&&d>3;
 if(!alt.loose)return;
 const delta=onPlane(alt.at,start[0]+dx,start[1]+dy);
 const lift=Math.min(2.25,d/24);
 delta.addScaledVector(cam.getWorldDirection(new V()),-lift);
 delta.y=Math.max(delta.y,floor.position.y+.65-alt.at.y);
 if(A.groups[alt.name].rows.some(r=>r[14]==='973.dat'))delta.y=Math.max(delta.y,0);
 const parent=A.groups[alt.name].parent;
 if(parent)delta.applyQuaternion(units[parent].c.getWorldQuaternion(new T.Quaternion()).invert());
 alt.delta=[delta.x,delta.y*2.5,-delta.z]
}

function pick(x,y){
 if(!A.hands||A.step>=A.steps.length)return;
 const roots=A.handles[A.step],near=[],pieces=[];
 for(const [name,unit] of Object.entries(units)){
  if(!unit.p.visible)continue;
  const wanted=descends(name,roots);
  for(const b of unit.c.children)if(b.isInstancedMesh)(wanted?near:pieces).push(b)
 }
 ray.setFromCamera({x:x*2/W-1,y:1-y*2/H},cam);
 let hit=ray.intersectObjects(near,false)[0];
 if(!hit){
  let best=Math.min(34,Math.max(23,W*.047)),closest;
  // Test every physical instance, so a long lever also works at its far end.
  for(const b of near){
   const m=new T.Matrix4(),mid=b.geometry.boundingBox.getCenter(new V());
   for(let n=0;n<b.count;n++){
    b.getMatrixAt(n,m);
    const p=mid.clone().applyMatrix4(m).applyMatrix4(b.matrixWorld),[u,v]=screen(p);
    const r=Math.hypot(u-x,v-y);
    if(r<best){best=r;closest={object:b,instanceId:n,point:p}}
   }
  }
  hit=closest
 }
 if(!hit){
  hit=ray.intersectObjects(pieces,false)[0];if(!hit)return;
  const b=hit.object,ix=hit.instanceId,slot=b.userData.slots[ix],name=b.userData.key;
  if(!slot||name==='Plinth'||b.geometry.boundingBox.getSize(new V()).length()>265)return;
  return {toy:slot,at:hit.point,x,y,name,radius:cl(b.geometry.boundingBox.getSize(new V()).length()/52,.42,1.35)}
 }
 const name=roots[0],unit=units[name];
 const g=plan(name,A.step);
 g.x=x;g.y=y;g.start=A.grip;g.value=g.start;g.extra=[0,0,0];
 g.angle=Math.atan2(y-g.from[1],x-g.from[0]);g.turn=0;
 g.radial=Math.hypot(y-g.from[1],x-g.from[0])>11;
 echo(g);
 return g
}
function plan(name,j){
 const start=A.preview(j,0),goal=A.preview(j,1),roots=A.handles[j];
 const local=units[name].mid;
 const kind=A.steps[j][4],spin=kind==='spin';
 const a=local.clone().applyMatrix4(transform(name,start)),b=local.clone().applyMatrix4(transform(name,goal));
 const from=screen(a),to=screen(b);
 const rot=(goal[name]?.[4]||0)-(start[name]?.[4]||0);
 const size=Math.hypot(from[0]-to[0],from[1]-to[1]);
 return {name,roots,goal,j,from,to,size,spin,free:kind===true,rot,local}
}
function onPlane(at,x,y){
 const v=at.clone().project(cam);
 return new V(x*2/W-1,1-y*2/H,v.z).unproject(cam).sub(at)
}
function move(g,x,y){
 const dx=x-g.x,dy=y-g.y;
 if(g.toy){
  const [u,v]=screen(g.at);
  const delta=onPlane(g.at,u+dx,v+dy);
  delta.y=Math.max(delta.y,floor.position.y+.35-g.at.y);
  const q=units[g.name].c.getWorldQuaternion(new T.Quaternion()).invert();
  const length=Math.hypot(dx,dy);
  delta.addScaledVector(cam.getWorldDirection(new V()),-Math.min(1.25,length/36));
  return delta.applyQuaternion(q).toArray()
 }
 if(g.spin){
  const angle=Math.atan2(y-g.from[1],x-g.from[0]);
  g.turn+=Math.atan2(sin(angle-g.angle),cos(angle-g.angle));g.angle=angle;
  const fraction=Math.abs(g.turn)/Math.max(1,Math.abs(g.rot*rad));
  g.value=clamp(g.start+Math.max(g.radial?fraction:0,Math.abs(dx)/Math.min(115,W*.28),Math.abs(dy)/104));
  return
 }
 let [u,v]=g.from,X=g.to[0]-u,Y=g.to[1]-v;
 // Keep the grab offset at touch down. A sideways camera can make a rail end-on.
 const length=Math.max(1,g.size);
 let w=g.start+(X*dx+Y*dy)/(length*length);
 if(length<12)w=g.start+Math.hypot(dx,dy)/58;
 const ax=u+X*g.start+dx,ay=v+Y*g.start+dy;
 const gap=Math.hypot(g.to[0]-ax,g.to[1]-ay);
 if(length>=12&&gap<Math.min(23,length*.36))w=1;
 g.value=clamp(w);
 if(g.free&&length>=12){
  // A hand wide of the pocket cannot close the jaw by crossing its axis.
  if(gap>=Math.min(23,length*.36))g.value=Math.min(g.value,clamp(1-gap/length));
  const poses=A.preview(g.j,g.value);
  const expected=g.local.clone().applyMatrix4(transform(g.name,poses));
  let d=onPlane(expected,ax,ay);
  if(gap<Math.min(23,length*.36))d.multiplyScalar(0);
  if(A.groups[g.name].rows.some(r=>r[14]==='973.dat'))d.y=Math.max(d.y,0);
  if(A.groups[g.name].parent){
    const parent=transform(A.groups[g.name].parent,poses);
    d.applyQuaternion(new T.Quaternion().setFromRotationMatrix(parent).invert())
  }
  g.extra=[d.x,d.y*2.5,-d.z]
 }
}
function liftPart(toy){
 if(selected){
  for(const [mesh,n,base] of selected){
   mesh.setMatrixAt(n,base);mesh.instanceMatrix.needsUpdate=true;mesh.boundingSphere=null
  }
  selected=null
 }
 if(!toy)return;
 const unit=units[toy[0]];if(!unit)return;
 selected=[];
 for(const mesh of unit.c.children){
  if(!mesh.isInstancedMesh)continue;
  const n=mesh.userData.slots.indexOf(toy[1]);if(n===-1)continue;
  const m=new T.Matrix4();mesh.getMatrixAt(n,m);
  selected.push([mesh,n,m]);
  const next=m.clone();next.elements[12]+=toy[2];next.elements[13]+=toy[3];next.elements[14]+=toy[4];
  mesh.setMatrixAt(n,next);mesh.instanceMatrix.needsUpdate=true;mesh.boundingSphere=null
 }
}

let reach=0;
function show(a,dt,kick=0){
 for(let [n,{p,c,v}] of Object.entries(units)){
   const [x,h,z,y,r,b]=a.poses[n]||[0,0,0,0,0,0];
   if(a.groups[n].transient)p.visible=!!a.fireVisible;
   p.position.copy(v);p.position.x+=x;p.position.y+=h*.4;p.position.z-=z;
   p.rotation.set(b*rad,-y*rad,r*rad,'YXZ');
   if(a.groups[n].thaw)for(const m of c.children){
     if(!m.isInstancedMesh||!m.userData.ice)continue;
     m.material.opacity=.42+.58*a.thaw;
     m.material.color.copy(m.userData.ice).lerp(m.userData.tint,a.thaw)
   }
   let k=a.lights[n]||0;
   if(k||c.userData.lit){
    for(const mesh of c.children)if(mesh.isInstancedMesh){
     if(!mesh.userData.own){mesh.userData.own=true;mesh.material=mesh.material.clone()}
     const mat=mesh.material;
     mat.emissive.copy(mat.color).lerp(new T.Color(0xffcd61),.2);
     mat.emissiveIntensity=Math.max(0,k)
    }
    c.userData.lit=k>0
   }
 }
 const tilt=(profile==='both'&&tracking?leanX*.13:0),orbit=watch?.075*sin(.65*a.t):0;
 let dir=lens===1?0:lens===2?-.47:(a.view?.[0]??12)*rad,alt=lens===1?1.28:lens===2?.35:(a.view?.[1]??27)*rad;
 const smooth=1-Math.exp(-dt*10);
 yaw+=(dir+tilt+orbit-yaw)*smooth;el+=(alt-el)*smooth;
 const aspect=W/H,f=a.focus;
 const target=f?new V(f[0],.4*f[1],-f[2]):center.clone();
 const w=f?f[3]:dim.x+.13*dim.z,h=f?f[4]:dim.y+.36*dim.z;
 const viewWidth=max(w/.925,h*aspect/(aspect<.9?.635:.68));
 const dist=viewWidth/aspect/(2*Math.tan(cam.fov*rad/2));
 cam.position.set(dist*cos(el)*sin(yaw),dist*sin(el),dist*cos(el)*cos(yaw)).add(target);
 cam.far=max(150,dist+80);cam.near=.45;
 cam.zoom=1+kick;cam.lookAt(target);cam.updateProjectionMatrix();
 cam.projectionMatrix.elements[9]=aspect<.9?-.036:-.044;
 scene.fog.near=dist+3;scene.fog.far=dist+32;
 reach=W/2*w/viewWidth;
 liftPart(a.toy);
 if(guide)shadowInk.opacity=.24+.12*(1+sin(6*a.t));
 renderer.render(scene,cam)
}
// Map touches to the projected actors. Three lanes may have different depths.
function point(u){
 const unit=units[u];if(!unit)return null;
 return unit.mid.clone().applyMatrix4(unit.c.matrixWorld).project(cam)
}
function lanePoint(u){
 if(typeof u==='number')return W/2+(u-(A.focus?.[0]??center.x))*2*reach/(A.focus?.[3]??dim.x);
 const q=point(u);return q?(1+q.x)*W/2:NaN
}
function aim(px,py){
 let u=(px-W/2)/reach;
 if(A.lanes?.length===3){
  const loc=A.lanes.map(lanePoint);
  let best=Infinity;
  loc.forEach((x,j)=>{const d=Math.abs(px-x);if(d<best){u=(j-1)*.66;best=d}})
 }
 return cl(u,-1,1)
}
function cursor(u){
 if(A.lanes?.length===3){
  const k=cl(round(u/.66)+1,0,2),name=A.lanes[k],p=point(name);
  if(p)return [(1+p.x)*W/2,(1-p.y)*H/2];
 }
 return [W/2+u*reach,H*(H>W?.718:.755)]
}
// Map the displayed root of each assembly back into the LDraw coordinate frame.
// Includes every ancestor, so e.g. both teeth and the caught pearl share the arm's lift.
function snapshot(name,[x,y,z]){
 const B=new T.Matrix4().makeScale(.05,-.05,-.05);
 const m=B.clone().invert().multiply(units[name].c.matrixWorld).multiply(B);
 const v=new V(x,y,z).applyMatrix4(m),e=m.elements;
 return [v.x,v.y,v.z,e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]].map(v=>+v.toFixed(8))
}
return {mount,show,title,size,pixel,prank,misdirect,pick,greet,collide,silhouettes,plan,move,removeGhost,renderer,reach:()=>reach,aim,cursor,point,snapshot};
}

const code=i=>String((i-1)%30+1).padStart(2,'0')+(i>30?'B':'A');
const nextId=(i,step=1)=>{const n=mod(((i-1)%30)*2+(i>30?1:0)+step,60);return floor(n/2)+1+(n%2)*30};
const slug=s=>s.replace(/[^a-z0-9]+/gi,'-').replace(/-$/,'');
let A,bank=0,watch=false,doing=false,nav=false,finger=null,until=0,flash='',last=0,winTime=0,keys=new Set(),wins={},active=[],replay=null,lastFire=-1;
try{wins=JSON.parse(localStorage.getItem('world-marks-v2'))||{}}catch{}
const classic=new URLSearchParams(location.search).has('classic');
const savePrefix=classic?'world60-':'hands6-';
let drop=null,returning=null,driver=0;
function pxOf(e){
 const rect=canvas.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top]
}
let contacts=[],outtakes=[];
function playTrick(event){
 A.misplay(event);outtakes.push(event)
}
function registerContact(...args){
 A.respond(...args);contacts.push(args)
}
function clearGrip(){
 contacts=[];outtakes=[];
 if(finger?.alt){A.misplay([5]);outtakes.push([5])}
 stage.removeGhost();finger=null;drop=returning=null;driver=0;
 if(A)A.toy=null
}
function lift(e){
 const [x,y]=pxOf(e);
 const g=finger.grab=A.trouble?null:stage.pick(x,y);
 const alt=finger.alt=stage.prank(x,y,g);
 if(A.trouble){if(alt)clicks.play('pin',0,.21,1.04);return}
 finger.greeted=stage.greet(g,x,y);
 if(!g)return;
 const prev=A.toy;
 A.toy=null;returning=null;
 if(g.toy){
  g.base=prev&&prev[0]===g.name&&prev[1]===g.toy?prev.slice(2):[0,0,0];
  g.delta=g.base;g.last=e.timeStamp;g.flight=[0,0,0];
  clicks.play('pin',(x/W-.5)*10,.2,1.25);
  return
 }
 doing=armed=true;manual=performance.now()+1200;nod=false
}
function drag(e){
 const {grab:g,alt}=finger;
 if(alt){
  stage.misdirect(alt,...pxOf(e),g);
  if(alt.undo){playTrick([3,alt.pull]);return}
  if(alt.loose){
    if(!alt.used)stage.removeGhost();
    alt.used=true;alt.moving=true;A.toy=null;returning=null;
    playTrick([1,alt.name,alt.side,...alt.delta]);return
  }
  if(alt.moving){playTrick([5]);alt.moving=false}
 }
 if(!g)return;
 const [x,y]=stage.collide(g,...pxOf(e),e.timeStamp);
 if(g.toy){
  const delta=stage.move(g,x,y).map((v,i)=>v+g.base[i]);
  const dt=e.timeStamp-g.last;
  if(dt>0&&(dt>85||delta.some((v,i)=>Math.abs(v-g.delta[i])>.001))){
   g.flight=delta.map((v,i)=>cl((v-g.delta[i])*45/Math.max(dt,15),-1.7,1.7));
   g.delta=delta;g.last=e.timeStamp
  }
  A.toy=[g.name,g.toy,...delta];return
 }
 stage.move(g,x,y);
 if(!g.magnet&&g.value>=.86&&Math.hypot(g.extra[0],g.extra[1]*.4,g.extra[2])<1.1){
   g.magnet=true;clicks.play('pin',0,.15,1.56)
 }else if(g.value<.75)g.magnet=false
}
function release(p){
 const {grab:g,alt}=p;
 if(alt?.undo){
  playTrick(alt.pull>.52?[4,alt.pull]:[3,0]);return
 }
 if(alt?.moving){
  stage.removeGhost();drop=returning=null;A.toy=null;
  if(alt.hit)playTrick([2,alt.name,alt.side,...alt.delta]);
  else playTrick([5]);
  return
 }
 if(!g)return;
 stage.removeGhost();
 if(g.toy){
  if(A.toy)returning={from:A.toy,t:A.t,flight:g.flight,power:Math.min(1,Math.hypot(...g.flight)/1.7)};
  return
 }
 drop={index:g.j,value:g.value,extra:g.extra};
 manual=performance.now()+600;nod=false
}
function partReturn(){
 if(!returning)return;
 const {power,flight}=returning;
 const f=cl((A.t-returning.t)/(.32+.24*power));
 if(f===1){
  touchSound(cl(returning.from[2],-6,6),.56+.84*power,1+.55*power,1,'pin');returning=null;A.toy=null;return
 }
 const [k,n,...dist]=returning.from;
 A.toy=[k,n,...dist.map(z=>z*(1-f*f*(3-2*f)))]
}
function handFrame(){
 partReturn();
 if(A.trouble){
  if(nod&&!finger){playTrick([4,1]);driver=0}
  return [0,false,false]
 }
 if(finger?.alt?.moving)return [0,false,false];
 const g=finger?.grab;
 if(g&&!g.toy&&g.j===A.step)return [g.value,false,true,g.extra];
 if(drop&&A.available){
  const shot=drop;drop=null;
  if(shot.index===A.step)return [shot.value,true,true,shot.extra]
 }
 const arrow=keys.has('arrowright')||keys.has('d')||keys.has('arrowleft')||keys.has('a');
 if(arrow)driver=cl(driver+STEP*1.05);
 if(nod&&keys.has(' '))return [driver,true,true];
 if(arrow||driver>0)return [driver,nod,true];
 if(profile!=='touch'&&tracking&&armed&&!finger&&manual<performance.now()){
  return [cl(Math.abs(raw)/4.8),nod,true]
 }
 return [0,false,false]
}
function toyFrame(r){
 if(r){
  A.toy=r[4]||null;
  if(r[5])for(const args of r[5])A.respond(...args);
  if(r[6])for(const op of r[6])A.misplay(op)
 }
}
function grabTip(){
 if(finger?.grab?.toy)return 'Let go to snap it back';
 if(A.step>=A.steps.length)return '';
 const spin=A.steps[A.step][4]==='spin';
 if(A.held)return A.grip>=.76&&(!finger?.grab||Math.hypot(finger.grab.extra[0],finger.grab.extra[1]*.4,finger.grab.extra[2])<1.32)?'Release to set it':spin?'Turn the wheel':'Follow the outline';
 if(keys.size)return 'Hold an arrow · Space to set';
 return spin?'Turn or slide the lit part':'Drag the lit piece'
}

function note(s,t=2){flash=s;until=performance.now()+t*1000}
function resize(){
 let rect=$('wrap').getBoundingClientRect();W=rect.width;H=rect.height;
 let ratio=min(2,devicePixelRatio||1);canvas.width=round(W*ratio);canvas.height=round(H*ratio);g.setTransform(ratio,0,0,ratio,0,0);
 stage.size()
}
function filmIcon(){
 $('film').textContent=watch?'Ⅱ':'▷';$('film').setAttribute('aria-label',watch?'Take over':'Watch film')
}
// A short strip of actual poses. No physics or scoring runs a second time.
// Poses are replaced, never edited in place. Keep ten seconds at 30 Hz.
let reel=[],pending=[],stepNo=0,playhead=null,impact=0,impactWhen=-9;
const gentle=matchMedia('(prefers-reduced-motion: reduce)');
function touchSound(x,f,m,k,cue){
 const event=[x,f,m,cl(k,0,6),cue];
 pending.push(event);
 clicks.hit(...event);
 if(f>=1.7){
  impactWhen=sceneT;impact=min(1,f/3.6);
  if(!watch&&doing&&f>=2.45&&!gentle.matches&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(11)
 }
}
function printFrame(){
 if(++stepNo%4!==0&&A.finish===null)return;
 reel.push({poses:{...A.poses},lights:{...A.lights},t:A.t,thaw:A.thaw,fireVisible:A.fireVisible,toy:A.toy,hits:pending});
 pending=[];
 if(reel.length>300)reel.shift()
}
function seek(target){
 if(reel.length<2)return;
 target=cl(target,0,reel.length-1);
 const from=Math.round(playhead??(reel.length-1)),to=Math.round(target);
 playhead=target;
 if(from===to)return;
 const dir=from<to?1:-1;
 if(finger&&floor(from/6)!==floor(to/6))clicks.play(3,0,.095,dir<0?.93:1.24,0,false,.08);
 let sounded=0;
 for(let j=from;j!==to;j+=dir){
  const shot=reel[dir<0?j:j+dir];
  for(const event of shot.hits)if(sounded++<3){
   if(typeof event[0]==='string')clicks.play(...event,0,dir<0,.29);
   else if(dir>0||!event[4]?.startsWith('voice/'))clicks.hit(...event,dir<0)
  }
 }
}
function wind(e){
 const p=finger,dx=e.clientX-p.x;
 if(!p.after||reel.length<2||!p.pull&&dx>-10)return;
 if(!p.pull){p.pull=true;clicks.stop()}
 seek(p.origin+dx*reel.length/(W*.64));winTime=0
}
function livePose(){
 if(playhead===null)return A;
 return {...A,...reel[Math.round(playhead)]}
}
function shove(){
 if(gentle.matches||playhead!==null)return 0;
 const elapsed=sceneT-impactWhen;
 return elapsed>.3?0:impact*.022*Math.sin(21*elapsed)*Math.exp(-elapsed*10)
}

function start(i,r){
 if(r===undefined)r=watch?Math.max(0,(wins[i]||1)-1):(wins[i]||0)%3;
 reel=[];pending=[];stepNo=0;playhead=null;impact=0;clicks.enter(i);
 clearGrip();A=buildMachine(i,r,touchSound,classic);stage.mount(A);
 bank=winTime=until=manual=raw=0;lastFire=-1;doing=armed=nod=false;finger=null;keys.clear();active=[];replay=null;
 if(watch)try{const frames=JSON.parse(localStorage.getItem(savePrefix+i+'-'+r));if(frames?.length>0)replay=frames}catch{}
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
   localStorage.setItem('world-marks-v2',JSON.stringify(wins));
   if(active.length<14000)localStorage.setItem(savePrefix+A.i+'-'+A.round,JSON.stringify(active))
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
 raw=stage.aim(px,e.clientY)*5.4;
 manual=performance.now()+1200;armed=doing=true
}
canvas.onpointerdown=e=>{
 if(finger||nav||!A)return;
 canvas.setPointerCapture(e.pointerId);
 let after=A.finish!==null,take=watch;
 if(take&&after){watch=false;filmIcon();replay=null}else user();
 finger={id:e.pointerId,x:e.clientX,y:e.clientY,after,take,origin:playhead??(reel.length-1)};
 if(!after){
  if(A.hands){lift(e);return}
  setHand(e);
  if(!take)clicks.play('pin',raw,.155,A.input==='tap'?1.21:.9)
 }
};
canvas.onpointermove=e=>{
 if(finger?.id===e.pointerId)finger.after?wind(e):A.hands?drag(e):setHand(e)
};
canvas.onpointerup=e=>{
 if(finger?.id!==e.pointerId)return;
 if(finger.after)wind(e);else if(A.hands&&(finger.grab||finger.alt))drag(e);
 const p=finger;finger=null;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(p.grab||p.alt){release(p);return}
 if(A.hands&&!p.after&&abs(dy)<=max(70,abs(dx)*1.6)){
  if(!p.greeted&&!p.take&&Math.hypot(dx,dy)<16)clicks.air(p.x/W,p.y/H);
  return
 }
 if(abs(dy)>max(70,abs(dx)*1.6)){start(nextId(A.i,dy<0?1:-1));return}
 if(p.pull){winTime=0;return}
 if(p.after){start(A.finish?nextId(A.i):A.i);return}
 if(p.take&&abs(dx)+abs(dy)<9){nod=false;return}
 setHand(e);nod=true;
};
canvas.onpointercancel=()=>{clearGrip();armed=nod=false};
function side(which){
 for(const [n,b] of [...document.querySelectorAll('.tab')].entries())b.setAttribute('aria-pressed',n===which);
 for(const b of $('tray').querySelectorAll('[data-i]'))b.hidden=(+b.dataset.i>30?1:0)!==which
}
function toggleTray(force=!nav){
 nav=force;$('tray').style.display=nav?'grid':'none';clearGrip();nod=false;
 if(nav){side(A.i>30?1:0);clicks.stop()}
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
let lastSet, lastTick, lastWidth, lastHeight, lastLens;
function draw(dt){
 // Leave the existing WebGL canvas on screen while loading vision or waiting
 // for the first tracking sample. The separate HUD and video still update.
 const idleCamera=profile!=='touch'&&!watch&&!finger&&(opening||!tracking)&&manual<performance.now();
 if(!idleCamera||playhead!==null||lastSet!==A||lastTick!==A.t||lastWidth!==W||lastHeight!==H||lastLens!==lens){
  stage.show(livePose(),dt,shove());lastSet=A;lastTick=playhead===null?A.t:-1;lastWidth=W;lastHeight=H;lastLens=lens
 }
 g.clearRect(0,0,W,H);
 const sensor=profile!=='touch'&&!watch&&!finger&&manual<performance.now();
 let msg=typeof A.hint==='function'?A.hint():A.hint;
 let tip=watch?'Touch to take over':A.input==='tap'?(A.lanes?'Tap a piece':'Tap to act'):(A.tip||'Drag left or right');
 if(A.hands&&!watch){
  tip=A.trouble?(finger?.alt?.pull>.52?'Let go':'Pull the lit piece free'):finger?.alt?.hit?'Let go!':!finger&&!A.held&&A.accident&&A.t%10>3.5?A.accident.tease:grabTip();
 }
 if(A.finish!==null){
  msg=A.result;tip=watch?'':A.finish?'Tap for next · Pull left to replay':'Tap to retry · Pull left to replay';
  if(playhead!==null){msg='';tip=finger?'Release to play':''}
 }else if(sensor){
  if(!tracking||!camReady){
   msg=opening?'Allow the front camera to play.':profile==='tilt'?'Hold the phone steady.':handOn()?'Point with an open hand.':'Look straight ahead to center.';
   tip='Touch to play manually';previewCam()
  }else if(A.hands)tip=handOn()?'Move sideways · Pinch to set':'Lean · Nod to set';
  else tip=handOn()?'Point · Pinch to act':profile==='tilt'?'Tilt · Dip to act':'Lean · Nod to act'
 }
 if(!A.hands&&(sensor&&tracking||keys.size>0)&&A.finish===null){
  const [x,y]=stage.cursor(cl(raw/5.4,-1,1));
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
   if(playhead!==null){
    if(!finger){
     seek(playhead+dt*30);
     if(playhead>=reel.length-1){playhead=null;winTime=0}
    }
   }else if(!finger){
    winTime+=dt;
    if(winTime>(watch?1.65:A.finish?2.7:1.85))start(A.finish?nextId(A.i):A.i)
   }
  }else if(!paused){
    bank+=dt;
    while(bank>=STEP&&A.finish===null){
     let u=cl(raw/5.4,-1,1),fire=nod,on=armed,extra;
     if(watch){
      if(replay&&active.length<replay.length){const row=replay[active.length];[u,fire,on,extra]=row;toyFrame(row)}
      else if(!A.hands&&replay&&A.i===1){
       // A one-pearl take from the earlier version has no bonus input.
       u=0;fire=false;on=false
      }else{[u,fire,on=true]=A.auto(A.t)}
      raw=u*5.4
     }else if(A.hands)[u,fire,on,extra]=handFrame();
     if(active.length<15000){
      const row=[u,+!!fire,+!!on];
      if(extra||A.toy)row.push(extra||null);
      if(A.toy)row.push(A.toy);
      if(contacts.length){row[5]=contacts;contacts=[]}
      else if(replay&&watch&&replay[active.length]?.[5])row[5]=replay[active.length][5];
      if(outtakes.length){row[6]=outtakes;outtakes=[]}
      else if(replay&&watch&&replay[active.length]?.[6])row[6]=replay[active.length][6];
      active.push(row)
     }
     if(fire)lastFire=sceneT;
     advance(A,u,fire,on,extra);
     if(fire)driver=0;
     nod=false;bank-=STEP;
     const grain=clicks.travel(A);if(grain)pending.push(grain);printFrame();
     if(A.finish!==null){clicks.end(A.finish);remember()}
    }
  }
  draw(dt)
 }
 requestAnimationFrame(frame)
}
function download(){
 const url=URL.createObjectURL(new Blob([mpd(A,stage.snapshot)],{type:'application/octet-stream'})),a=document.createElement('a');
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
 const [packed,parts]=await Promise.all([loadSet('./stage.gz'),loadSet('./parts.gz?v=world3')]);
 if(packed[0].length!==30||packed[1].length!==30||catalog.size!==60||partsPlay.size!==60)throw Error('Incomplete scenes');
 install(packed);stage=createStage(packed,parts);setup()
}
boot().catch(e=>{console.error(e);$('goal').textContent='Could not start 3D. Tap to retry.';canvas.onclick=()=>location.reload()});

