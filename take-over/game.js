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
let sampleCenter=null,headPeak=0,handAim=false;
function neutral(){
 sampleCenter=null;headPeak=0;handAim=false;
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
 if(armed&&tracking&&!watch&&!nav&&A.finish===null&&A.t>.16&&!finger&&performance.now()>manual){nod=true;flair.arm();aimAt=performance.now()}
}
function headInput(x,y){
 const adjust=(a,b)=>mix(a,b,cl(.28+Math.abs(b-a)*.68,.28,.84));
 leanX=adjust(leanX,cl(x,-1.2,1.2));leanY=adjust(leanY,cl(y,-1.5,1.5));
 if(leanY<.33){headLatch=false;headCount=0}
 if(leanY>.63&&!headLatch){
  if(++headCount>=2){headLatch=true;if(profile!=='both'||!handLive)raw=headPeak;trigger()}
 }else if(!headLatch)headCount=0;
 if(!headLatch&&leanY<.48){
  headPeak=Math.sign(leanX)*cl((abs(leanX)-.065)*6.95,0,5.4);
  if(profile!=='both'||!handLive)raw=headPeak
 }
}
function results({face,hand,time}){
 const now=performance.now();
 if(!time||now-time>300||nav||finger||now<manual||!A)return;
 if(handOn())handLive=!!hand;
 if(faceOn()){
  faceLive=!!face;
  if(face){
   if(!center){
    if(!steady||!sampleCenter||Math.hypot(face.x-sampleCenter.x,face.y-sampleCenter.y)>.052){
     steady=now;sampleCenter={...face}
    }else{
     for(const k of ['x','y','w'])sampleCenter[k]=mix(sampleCenter[k],face[k],.25);
     if(now-steady>=330){center={...sampleCenter};leanX=leanY=headPeak=headCount=0}
    }
   }
   if(center)headInput((face.x-center.x)/cl(center.w*.94,.085,.195),(face.y-center.y)*face.ratio/cl(center.w*.45,.044,.105))
  }else{steady=0;headCount=0;headLatch=true;if(now-lastGood>740)center=null}
 }
 if(handOn()){
  handLive=!!hand;
  if(hand){
   // Measure aperture relative to palm span. Retain aim while pinching.
   const h=cl((hand.x-.5)*19.6,-5.45,5.45);
   if(hand.ratio>.50){
    point=!handAim?h:mix(point,h,cl(.18+abs(point-h)*.32,.18,.84));handAim=true;
    if(abs(point-raw)>.075||nod)raw=point;
    if(hand.ratio>.55){if(++opened>=2){engaged=true;pinch=false}}else opened=0;
    shut=0
   }else if(hand.ratio<.40){
    opened=0;if(++shut>=2&&engaged&&!pinch){pinch=true;engaged=false;trigger()}
   }else{shut=0;opened=0}
  }else{opened=shut=0;engaged=handAim=false;if(profile==="both"&&center&&face)raw=headPeak}
 }
 let ok=(handOn()&&!!hand)||(faceOn()&&!!face&&!!center);
 if(ok){lastGood=now;tracking=camReady=armed=true}
 else if(now-lastGood>175)lost()
}
function lost(){
 tracking=armed=nod=engaged=handAim=false;shut=headCount=opened=0;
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
// Camera pixels stay on the detached analysis surface.
function gauge(show){
 const meter=$('aimMeter');if(meter.hidden===show)meter.hidden=!show;
 if(!show)return;
 const n=cl(abs(raw)/4.8);
 meter.style.setProperty('--distance',round(n*100)+'%');
 meter.classList.toggle('locked',tracking&&n>=.76);
 meter.classList.toggle('lost',!tracking)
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
    const pts=[],buf=buckets[/^3626/.test(n)?'16':c]??=[];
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
let slots,physics;
function assembly(rows,parent,thaw,name){
 const instances=new Map(),box=new T.Box3();
 for(const line of rows){
   if(!slots.has(line))slots.set(line,{line,name,id:line.original||line.castID||10000+slots.size,pieces:[],box:new T.Box3()});
   const m=new T.Matrix4().makeScale(.05,-.05,-.05).multiply(matrix(line));
   for(const [c,g] of part(line[14])){
     const color=c=='16'?String(line[1]):c,k=g.id+'-'+color+(thaw?'-'+thaw[rows.indexOf(line)]:'');
     if(!instances.has(k))instances.set(k,{g,color,ms:[],slots:[],items:[],melt:thaw?.[rows.indexOf(line)]});instances.get(k).ms.push(m);instances.get(k).slots.push(line.original);
     if(!g.boundingBox)g.computeBoundingBox();
     slots.get(line).box.union(g.boundingBox);instances.get(k).items.push(slots.get(line));
     box.union(g.boundingBox.clone().applyMatrix4(m))
   }
 }
 for(const {g,color,ms,slots,items,melt} of instances.values()){
   let b=new T.InstancedMesh(g,material(color),ms.length);
   if(melt!==undefined){
    b.material=b.material.clone();b.material.transparent=true;b.material.depthWrite=true;
    b.userData={own:true,tint:material(String(melt)).color,ice:b.material.color.clone()};
   }
   b.userData.slots=slots;b.userData.key=name;
   b.userData.items=items;
   ms.forEach((v,i)=>{b.setMatrixAt(i,v);items[i].pieces.push({mesh:b,n:i,mat:v})});b.castShadow=b.receiveShadow=true;parent.add(b)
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
// One Rapier world per take. World units are studs. A body owns the same
// LDraw instances as the stage, including the inserts on multi-colour pieces.
function stuntSet(a,slots){
 const R=dynamics, M=T.Matrix4,Q=T.Quaternion;
 const order=[...slots.values()].sort((u,v)=>u.id-v.id),byID=new Map(order.map(s=>[s.id,s]));
 const recent=new Map(),actors=[],moving=new Set(),colliders=new Map(),displayed=new Set(),pins=[];
 let newStrike=false,protectedUntil=-1;
 let sim,queue,hand,snag,lastSound=-1,lastYelp=-2,blows=0,bust=0,falls=0;
 const vec=v=>new V(v.x,v.y,v.z),qof=v=>new Q(v.x,v.y,v.z,v.w);
 const ref=(p,q)=>new M().makeRotationFromQuaternion(q).setPosition(p);
 const axis=(m,n)=>new V().setFromMatrixColumn(m,n).normalize();
 const orient=m=>new Q().setFromRotationMatrix(new M().extractRotation(m)).normalize();
 const bodyMatrix=b=>ref(vec(b.translation()),qof(b.rotation()));
 for(const item of order){
  const {line,box,name}=item;
  item.file=line[14];item.bone=/^(381[5-9]|3820|973\.|3626)/.test(item.file);
  item.offset=box.getCenter(new V());
  item.half=box.getSize(new V()).multiplyScalar(.025);
  item.rest=units[name].c;
  item.matrix=item.pieces[0].mat;
  item.local=item.offset.clone().applyMatrix4(item.matrix);
  item.hard=(!item.bone&&item.local.y<floor.position.y+.55&&Math.max(item.half.x,item.half.z)>1.9)||name==='Plinth'||item.half.length()>6.5;
  item.group={parts:[item]};
 }
 // In the supplied library the uninterrupted build order starts at the hip.
 // Keep helmets on heads, hands on arms and accessories in their hands.
 for(const body of order.filter(s=>s.file==='973.dat')){
  const get=k=>byID.get(body.id+k), groups=[[body,get(-3)],[get(-2)],[get(-1)]];
  let ix=1;
  if(get(ix)?.file==='3838.dat')groups[0].push(get(ix++));
  const head=get(ix++),cap=[head];groups.push(cap);
  if(!get(ix).file.startsWith('3818'))cap.push(get(ix++));
  for(const k of [3818,3819]){
   if(!get(ix)?.file.startsWith(k))break;
   const arm=[get(ix++),get(ix++)];groups.push(arm);
   if(k===3818&&/^(30152|87994)/.test(get(ix)?.file))arm.push(get(ix++))
  }
  if(a.i===1&&get(ix)?.file==='6090.dat')cap.push(get(ix));
  const actor={parts:groups.flat(),groups,index:actors.length,head,body,
   voice:a.cast.findIndex(f=>f.face===head.name)};
  for(const item of actor.parts)item.group=actor;
  actors.push(actor)
 }
 // Stage business. A player always has first claim on a part. The actors
 // use the very same transforms for contacts, touch, replay and MPD export.
 const ball=order.find(s=>s.name===a.ball), moves=new Map();
 const around=(p,m)=>m.setPosition(p.clone().sub(p.clone().applyMatrix4(m)));
 const pos=s=>s.body?vec(s.body.translation()):s.local.clone().applyMatrix4(moves.get(s)||transform(s.name,a.poses));
 const smooth=v=>{v=cl(v);return v*v*(3-2*v)};
 const story={passes:0,received:0,duck:0,rush:0,caught:0,returns:0,hits:0,up:0,steals:0,feints:0};
 let race=null,carry=null,reply=null,game=null,turn=0,beat=0,waitUntil=1.05+(a.i%5)*.12;
 const log=(event,n)=>{story[event]++;cast.trace(event,n);if(a===A){flair.event(event);audience.event(event,n)}};
 const crew=actors.map((g,j)=>{
   const point=s=>new V().setFromMatrixPosition(s.matrix);
   const joints=g.groups.map(([s],k)=>({
    p:point(s),axis:axis(s.matrix,k===3?1:0).normalize()
   }));

   const front=axis(g.body.matrix,2).negate();
   // Forward is the local negative LDraw Z axis.
   const yaw=Math.atan2(front.x,front.z);
   const base=g.body.local.clone(),feet=point(g.groups[1][0]).y-1.4;
   return g.player={g,j,base,feet,yaw,joints,heat:0,luck:0,until:-1,offset:new V(),reach:0,
     arm:g.groups.length===5?4:5,mood:(a.i*7+j*3)%5,voice:g.voice}
 });
 function clearMoves(){
  race=carry=reply=game=null;moves.clear();waitUntil=a.t+2;
  for(const f of crew){f.offset.setScalar(0);f.reach=0;f.until=-1;f.rise=null;f.walk=null;f.heat=0}
 }
 function call(f,id,power=2,lag=.04){
  if(!a.trouble&&!hand)cast.line(f.voice,id,lag,power,.9,'partner')
 }
 function spot(f){return pos(f.g.body)}
 function sound(f,fx,power=.46,rate=1){
  cast.fx(fx,spot(f).x,power,rate)
 }
 function aimAt(f,p,raise=1,duration=.18){
   f.target=p.clone();f.until=a.t+duration;f.strength=raise;
   const dx=p.x-f.base.x;
   if(Math.abs(dx)>.7&&f.g.groups.length>5)f.arm=dx<0?4:5
 }
 function stride(f,delta,t){
  if(f.g.live||f.base.y>5.7||f.g.body.name==='frozen')return;
  const v=delta.clone();v.y=0;
  const wall=Math.min(6.35,dim.x*.5-1.5);
  v.x=cl(f.base.x+v.x,-wall,wall)-f.base.x;
  v.z=cl(f.base.z+v.z,-6.1,6.1)-f.base.z;
  v.clampLength(0,2.5);
  // Reject steps into scenery at shin, chest or head height.
  const clear=vec(f.base);
  for(let i=1;i<=6;i++){
   const c=f.base.clone().addScaledVector(v,i/6);
   if(order.some(s=>{
    if(s.group===f.g||s.body||s===ball||s.name==='Plinth')return false;
    const h=s.half,p=s.local;
    if(p.y+h.y<f.feet+.28||p.y-h.y>f.feet+4.65)return false;
    const gap=(q)=>Math.hypot(Math.max(0,abs(q.x-p.x)-h.x),Math.max(0,abs(q.z-p.z)-h.z));
    return gap(c)<.87&&gap(c)<gap(f.base)-.05
   }))break;
   clear.copy(c)
  }
  v.copy(clear).sub(f.base);
  f.walk={start:a.t,delta:v,duration:t,step:-1}
 }
 function posePlayer(f){
   const g=f.g,t=a.t,walk=f.walk;let pace=0,bob=0;
   if(g.live)return;
   if(f.rise){
    const h=smooth((t-f.rise.at)/.56);
    let root;
    for(let k=0;k<g.groups.length;k++){
     const [s]=g.groups[k],old=f.rise.poses.get(s);
     const end=transform(s.name,a.poses).multiply(s.matrix);
     const rot=old.q.clone().slerp(orient(end),h);
     const x=old.p.clone().lerp(new V().setFromMatrixPosition(end),h);
     x.y+=sin(h*PI)*1.48;
     const m=ref(x,rot).scale(new V(.05,.05,.05)).multiply(s.matrix.clone().invert());
     if(k===0)root=m;
     else{
       const joint=f.joints[k].p;
       const offset=joint.clone().applyMatrix4(root).sub(joint.clone().applyMatrix4(m));
       m.elements[12]+=offset.x;m.elements[13]+=offset.y;m.elements[14]+=offset.z
     }
     for(const piece of g.groups[k])moves.set(piece,m)
    }
    if(h>=1)f.rise=null;
    return
   }
   if(walk){
    const u=(t-walk.start)/walk.duration;
    const run=smooth(u/.32)*(1-smooth((u-.6)/.4));
    f.offset.copy(walk.delta).multiplyScalar(run);
    const k=Math.floor(u*7);
    if(k!==walk.step&&k<7&&k!==3){
     walk.step=k;sound(f,'step',.21,1+.09*(k%2))
    }
    pace=sin(u*7*PI)*(1-smooth((u-.32)/.15)+smooth((u-.52)/.15))*Math.min(1,walk.delta.length()+.4);
    bob=abs(pace)*.25;
    if(u>=1){f.walk=null;f.offset.setScalar(0);pace=bob=0}
   }
   f.reach+=cl((t<f.until?f.strength:0)-f.reach,-STEP*4.8,STEP*7.8);
   const attention=a.cast[f.voice]?.attitude;
   const shield=attention?.weight&&t>=f.until&&!walk&&!a.held&&!a.trouble&&!gentle.matches&&g.body.name!=='frozen'?
      attention.weight*attention.pose:0;
   if(f.reach<.001&&!walk&&!shield)return;
   const base=transform(g.body.name,a.poses),pivot=f.base.clone().applyMatrix4(base);
   const target=f.target||pivot;
   const diff=target.clone().sub(pivot).sub(f.offset);
   const yaw=cl(Math.atan2(diff.x,Math.max(1.8,diff.z))-f.yaw,-1.36,1.36)*f.reach;
   const root=around(pivot,new M().makeRotationY(yaw));
   const duck=f.flee>t?sin(cl((f.flee-t)/.64)*PI):0;
   const tilt=around(pivot,new M().makeRotationX(.45*duck+(f.angry>t?.185:0)));
   root.multiply(tilt).multiply(base);
   root.elements[12]+=f.offset.x;root.elements[13]+=bob-.49*duck;root.elements[14]+=f.offset.z;
   const flex=f.flee>t?1.96:cl(.78+diff.y*.28,.28,1.88);
   for(let n=0;n<g.groups.length;n++){
     const {p,axis}=f.joints[n];
     let swing=n===0?0:n===3?.23*yaw:n<3?(n===1?1:-1)*(.72*pace)-duck*.58:
      (n===4?1:-1)*pace*.52-(n===f.arm||f.brace>t?flex:.12)*f.reach;
     if(n===f.arm&&f.wind>t)swing=mix(swing,-1.63,smooth((f.wind-t)/.14));
     if(shield&&n===f.arm&&g.groups[n].length===2){
      swing-=Math.abs(shield)*(shield<0?.68:.37+.20*sin(12*t))
     }
     const delta=root.clone().multiply(around(p,new M().makeRotationAxis(axis,swing)));
     for(const s of g.groups[n])moves.set(s,delta)
   }
 }
 function palm(f){
   const s=f.g.groups[f.arm][1];
   return new V(0,0,-12).applyMatrix4(s.matrix).applyMatrix4(moves.get(s)||transform(s.name,a.poses))
 }
 function putBall(p,spin){
   const m=new M().makeRotationZ(spin);
   moves.set(ball,m.setPosition(p.clone().sub(ball.local.clone().applyMatrix4(m))))
 }
 function releaseClaim(s){
   if(s===ball){
    if(ball.body)ball.collider.setCollisionGroups(0xffffffff);park=null;ball.park=null;ball.thrownUntil=-1;ball.owner=null;
    if(game||reply)log('steals',s.id);
    game=reply=null
   }
   if(carry&&(s.group===carry.g||s.group===carry.f.g))carry=null;
   if(s.group.player){
    const f=s.group.player;
    if(f===race?.f||race?.g===s.group)race=null;
    if(f===reply?.f){reply=null;if(!ball.body)park={at:a.t,src:pos(ball)}}
    if(f===game?.to||f===game?.from){
     if(!ball.body){ball.park=pos(ball);park={at:a.t,src:ball.park}}
     game=null
    }
    f.rise=f.walk=null;f.until=-1;f.reach=0;f.offset.setScalar(0)
   }
   waitUntil=a.t+1.55
 }
 function thrown(s,v){
   const g=s.group;
   if(v.length()<3.8||a.trouble||!g.live)return;
   const p=vec(s.body.translation()),incoming=v.clone().multiplyScalar(.8);
   const choices=crew.filter(f=>!f.g.live&&!f.rise&&g!==f.g);
   const path=f=>{
    const dx=spot(f).sub(p);
    const eta=cl(dx.dot(incoming)/(incoming.lengthSq()+.001),.02,.66);
    const miss=dx.addScaledVector(incoming,-eta);miss.y+=18*eta*eta;
    return miss.length()+eta*.38
   };
   choices.sort((u,w)=>path(u)-path(w));
   if(!choices.length){
    const down=crew.find(f=>f.g!==g&&f.g.live);
    if(down){if(v.length()>15)protest(down,g,s);cast.trace("floored",down.j)}
    return
   }
   const f=choices[0],speed=v.length(),hard=speed>17.3;
   f.luck++;f.heat+=hard?2:.56;
   const willing=audience.willing(f);
   const flee=hard||f.heat>2.2+willing*.54||willing<0&&speed>7.5||willing<=0&&f.luck%4===3;
   const src=g.groups?g.body:s;
   if(!flee){
    race={f,g,src,t:a.t,prev:p};aimAt(f,p,1,1);f.brace=a.t+1;
    const d=p.clone().addScaledVector(incoming,.22).sub(spot(f));
    stride(f,d.multiplyScalar(.57),1.3);log('rush',f.j);
    call(f,71,2,.1)
   }else{
    race=null;dodge(f,p,v);
    protest(f,g,s)
   }
   for(const w of choices.slice(1)){
    if(path(w)<5.6||hard&&w===choices[1])dodge(w,p,v);
    else aimAt(w,p,.48,.85)
   }
   waitUntil=a.t+2.25
 }
 function dodge(f,p,v){
  const d=spot(f).sub(p);
  let dir=new V(-v.z,0,v.x);
  if(dir.length()<1)dir.copy(d);
  if(dir.dot(d)<0)dir.negate();
  dir.normalize().multiplyScalar(2.35);
  if(abs(f.base.z+dir.z)>6)dir.z*=-1;
  f.flee=a.t+.74;f.brace=a.t+.79;
  stride(f,dir,1.36);aimAt(f,p,1,.86);sound(f,'scuff',.49);
  log('duck',f.j)
 }
 function protest(f,g,s){
   f.angry=a.t+2.7;
   if(!reply&&hand?.s!==ball&&s!==ball&&!a.trouble){
    if(game||park)ball.park=pos(ball);park=null;
    game=null;reply={f,born:a.t,target:g.groups?g.body:s,start:a.t,from:pos(ball)};
    call(f,62,4,.32)
   }
 }

 function catchFlight(){
  if(race){
   const {g,f,t,src}=race;
   if(!g.live||f.g.live||a.t-t>.94||g===hand?.s.group||a.trouble){
    if(!a.trouble&&g!==hand?.s.group){f.next=true;cast.trace('missed',f.j)}
    race=null;return
   }
   const p=pos(src);aimAt(f,p,1,.22);
   const at=palm(f),point=spot(f);
   let best=Infinity,hit;
   for(const b of g.bodies){
    const pt=vec(b.translation()),dist=at.distanceTo(pt);
    if(dist<best){best=dist;hit=b}
   }
   if(a.t-t>.03&&best<(g.groups?1.69:1.29)&&vec(hit.linvel()).length()<23){
    carry={g,f,b:hit,t:a.t};
    f.brace=a.t+.75;f.next=true;
    log('caught',f.j);sound(f,'click',.81);
    call(f,75,5,.08);race=null
   }else if(point.distanceTo(p)>11&&a.t-t>.6){f.next=true;cast.trace("missed",f.j);race=null}
  }
  if(!carry)return;
  const {g,f,b,t}=carry;
  if(!g.live||f.g.live||hand?.s.group===g||a.trouble){carry=null;return}
  const age=a.t-t;
  if(age>.86){
    for(const x of g.bodies)x.applyImpulse({x:(f.base.x<0?1:-1)*x.mass()*2,y:x.mass()*3,z:1},true);
    carry=null;return
  }
  f.until=a.t+.18;
  const gap=palm(f).sub(vec(b.translation()));
  if(gap.length()>3.3){carry=null;return}
  const accel=gap.multiplyScalar(230).addScaledVector(vec(b.linvel()),-26);
  accel.y+=36;
  b.applyImpulse(accel.clampLength(0,450).multiplyScalar(STEP*(g.groups?4.1:b.mass())),true)
 }
 function getUp(f,map){
   const g=f.g;g.safe=a.t+(reply?.f===f?2.4:1.25);
   const poses=new Map(g.parts.map(s=>{
    const mat=bodyMatrix(s.body).multiply(s.relative);
    return [s,{p:new V().setFromMatrixPosition(mat),q:orient(mat)}]
   }));
   home(g,map);f.rise={at:a.t,poses};f.walk=null;f.offset.setScalar(0);f.reach=0;
   sound(f,'ratchet',.36);log('up',f.j)
 }
 function respondToHit(g,other,amount){
  const f=g?.player;
  if(!f||!other||!other.body||other===ball&&ball.owner===f||f.rise||g.safe>a.t||amount<3.4||a.trouble||hand||g===carry?.g||g===race?.g||f.ouch>a.t)return;
  f.ouch=a.t+.68;f.heat+=1.35;
  log('hits',f.j);
  if(other===ball&&ball.thrownUntil>a.t){f.payback=ball.owner;return}
  if(f.heat>2.15&&!reply&&other!==ball&&other.group.groups&&newStrike&&a.t-other.group.when<1.35)protest(f,other.group,other)
 }
 function collect(f,t,src,duration){
   const p=palm(f),u=smooth(t/duration);
   const v=src.clone().lerp(p,u);
   v.y+=sin(PI*u)*Math.min(3,src.distanceTo(p)*.42);
   putBall(v,u*PI*2);
   return p
 }
 function retort(map){
   const {target,f,start,from}=reply,age=a.t-start,tally=a.t-reply.born;
   if(target.group===f.g){reply=null;return}
   if(f.g.live||f.rise){
    // A knocked-down player finishes getting up before winding up.
    reply.start=a.t-.51;reply.got=false;
    if(tally>5.4){reply=null;ball.park=null}
    return
   }
   const p=pos(target);
   aimAt(f,p,1,.48);
   if(age<.94)return;
   if(!reply.got){
    if(ball.body){
     reply.from=pos(ball);home(ball.group,map)
    }
    reply.got=true;f.wind=start+1.39;
    sound(f,'windup',.49);ball.park=null
   }
   const h=collect(f,age-.94,reply.from,.41);
   if(age<1.55)return;
   const time=cl(p.distanceTo(h)*.053,.32,.77),delta=p.clone().sub(h);
   if(target.body)delta.addScaledVector(vec(target.body.linvel()).clampLength(0,4),time*.55);
   const velocity=delta.multiplyScalar(1/time);velocity.y+=18*time;
   if(!sim)startWorld(map);
   spawn(ball.group,map);
   ball.collider.setCollisionGroups(((1<<16)|(65535^(2<<f.j)))>>>0);
   ball.body.setLinvel(velocity.clampLength(0,24),true);
   ball.body.setAngvel({x:2,y:1,z:-8},true);
   ball.thrownUntil=a.t+1.1;ball.owner=f;log('returns',f.j);
   cast.fx('swipe',h.x,.79,1.34);call(f,117,4);
   reply=null;waitUntil=a.t+1.9
 }
 // A short round of keep-away. No timer can advance a player's puzzle.
 // A catch transfers possession. An interruption keeps the token where it was.
 function invite(available,map){
   const origin=pos(ball);newStrike=false;
   let from=available.reduce((best,f)=>spot(f).distanceToSquared(origin)<spot(best).distanceToSquared(origin)?f:best);
   const missed=available.find(f=>f.next);
   if(missed){missed.next=false;from=missed}
   let next=available.filter(f=>f!==from);
   let to=next[(a.i+turn*7)%next.length];
   const hurt=available.find(f=>f.payback&&available.includes(f.payback)&&f.payback!==f);
   if(hurt){from=hurt;to=hurt.payback;hurt.payback=null;from.angry=a.t+1.4}
   if(ball.body)home(ball.group,map);
   ball.park=null;
   game={from,to,origin,at:a.t,style:(turn+a.i+from.mood)%4,passes:0};
   cast.trace('invite',[from.j,to.j]);
   aimAt(from,origin,.84,.4);
   stride(from,origin.clone().sub(spot(from)).multiplyScalar(.53),1.12);
   if((turn+a.i)%3===1)call(from,70,1);
   turn++
 }
 function rally(available,map){
   const r=game,{from,to,at,origin,style}=r,t=a.t-at;
   if(!available.includes(from)||!available.includes(to)||ball.body){
    if(!ball.body){ball.park=pos(ball);park={at:a.t,src:ball.park}}game=null;waitUntil=a.t+1;return
   }
   const recv=spot(to),src=spot(from);
   aimAt(from,recv,.98,.26);aimAt(to,src,.94,.32);
   const take=r.passes?.09:.56,wind=take+(style===2?.75:.32),send=wind+.18;
   const flight=cl(.37+src.distanceTo(recv)*.039+(style===1?.24:0),.5,1.19);
   const u=cl((t-send)/flight);
   if(t<take){
    collect(from,t,origin,take);
    if(t>.32&&!r.tap){sound(from,'click',.33);r.tap=true}
    return
   }
   if(t<wind){
    from.wind=at+wind;
    if(style===2&&t>take+.14&&!r.fake){
     log('feints',from.j);r.fake=true;
     stride(to,src.clone().sub(recv).multiplyScalar(.15),.86);
     sound(from,'squeak',.41)
    }
   }
   const srcHand=palm(from),goal=palm(to);
   if(!r.start&&t<send&&t>wind)from.wind=0;
   if(!r.start&&t>=send){
    log('passes',[from.j,to.j]);r.start=srcHand;
    sound(from,'swipe',.43,style===1?.87:1.3);
    for(const f of available)if(f!==from&&f!==to)aimAt(f,goal,.58,flight)
   }
   if(!r.start){putBall(srcHand,0);return}
   const p=r.start.clone().lerp(goal,u);
   const dy=style===1?4.2:style===0?2.1:style===3?1.16:2.9;
   p.y+=4*u*(1-u)*dy;
   p.z+=sin(PI*u)*Math.min(3.2,src.distanceTo(recv)*.33);
   // Lift the arc over a player or set piece blocking a pass.
   if(r.clearance===undefined){
    let lift=0;
    for(const s of order){
     if(s===ball||s.group===from.g||s.group===to.g||s.name==='Plinth')continue;
     const q=pos(s),h=s.half;
     if(q.y+h.y<Math.min(goal.y,r.start.y))continue;
     for(let j=2;j<=8;j++){
      const v=j/10,z=mix(r.start.z,goal.z,v)+sin(PI*v)*Math.min(3.2,src.distanceTo(recv)*.33);
      if(abs(q.z-z)>h.z+.45||abs(q.x-mix(r.start.x,goal.x,v))>h.x+.45)continue;
      lift=Math.max(lift,(q.y+h.y+.63-mix(r.start.y,goal.y,v))/(4*v*(1-v))-dy)
     }
    }
    r.clearance=cl(lift,0,Math.max(0,6-dy))
   }
   p.y+=4*u*(1-u)*r.clearance;
   putBall(p,(style===1?4:2)*PI*u);
   if(u<1)return;
   if(!r.grabbed){
    r.grabbed=true;to.brace=a.t+.25;log('received',to.j);
    sound(to,material(ball)==='metal'?'tin':material(ball)==='wet'?'drip':'click',.58,.89);
    if(beat++%5===2)call(to,turn%2?76:74,1)
   }
   if(t<send+flight+.29)return;
   if(r.passes<1+(a.i+turn)%3){
    const pals=available.filter(f=>f!==to);
    const circle=pals.filter(f=>f!==from);
    const next=circle.length?circle[(to.j+turn+r.passes)%circle.length]:from;
    game={from:to,to:next,at:a.t,origin:goal,style:(style+1+to.mood)%4,passes:r.passes+1}
   }else{
    ball.park=goal;game=null;waitUntil=a.t+1.1+((turn*3+a.i)%5)*.31;
    // Let the props settle on the table after a rally.
    park={at:a.t,f:to,src:goal}
   }
 }
 let park=null,pressUntil=-1;
 function social(){
   const t=a.t;
   if(ball.body&&ball.thrownUntil&&t>ball.thrownUntil-.89){
    ball.collider.setCollisionGroups(0xffffffff);
    if(t>ball.thrownUntil)ball.thrownUntil=0
   }
   if(t<pressUntil&&!a.held&&!a.trouble&&!hand&&game){
    game.at+=STEP;return
   }
   const busy=a.held||a.trouble||a.toy||a.step>=a.steps.length||hand;
   if(busy){
    waitUntil=t+1.52;
    if(game){if(!ball.body){ball.park=pos(ball);park={at:a.t,src:ball.park}}game=null}
    if(a.trouble||a.held||a.step>=a.steps.length){
     if(reply&&!ball.body){park={at:t,src:pos(ball)};ball.park=null}
     race=reply=carry=null
    }
   }
   moves.clear();
   if(!ball.body&&ball.park)putBall(ball.park,0);
   const available=[];
   let map;
   for(const f of crew){
    const g=f.g;
    if(g.live&&!busy&&g!==snag?.g&&g!==race?.g&&g!==carry?.g&&t-g.when>(reply?.f===f?1.21:2.15)&&(t>(f.ouch||0)+.24||t-g.when>3.0)){
      getUp(f,map??=poseMap())
    }
    f.heat=Math.max(0,f.heat-STEP*.117);
    if(!g.live&&!f.rise&&!(a.i===2&&g.body.name==="frozen"&&a.thaw<.8))available.push(f);
    posePlayer(f)
   }
   if(park&&!ball.body){
    const u=smooth((t-park.at)/.53);
    putBall(park.src.clone().lerp(ball.local,u),2*PI*u);
    if(u>=1){park=null;ball.park=null}
   }
   if(busy)return;
   if(reply){retort(map??=poseMap());return}
   if(carry||race)return;
   if(!game&&available.length>1&&t>waitUntil){
    invite(available,map??=poseMap())
   }
   if(game)rally(available,map)
 }


 const at=(item,map)=>(moves.get(item)||map.get(item.name)).clone().multiply(item.matrix);
 function poseMap(){
  const map=new Map();
  for(const s of order)if(!map.has(s.name))map.set(s.name,transform(s.name,a.poses));
  return map
 }
 // The physical consequences use the actual objects in the shot. A second
 // accident cannot manufacture spare copies of parts still on the floor.
 let callBack=false;
 const cast=a.company,spills=[],surfaces=new Map();
 const partOf=s=>!s.group.groups?'object':s.body===s.group.head.body?'head':s.body===s.group.groups[1][0].body||s.body===s.group.groups[2][0].body?'foot':s.body===s.group.body.body?'body':'arm';
 const material=(s,part=partOf(s))=>{
  if(part!=='object')return part;
  const name=s.name.toLowerCase();
  if(/wave|foam|water|tide|crest|^w[01]\d|cup|drink/.test(name))return 'wet';
  if(/frost|ice|glass|lens|crystal|lamp|prize|jar|bowl/.test(name)||[33,34,35,36,40,41,42,43,45,46,47,57].includes(s.line[1]))return 'glass';
  if(/gear|wheel|tire|bike|rim|roller|train|pulley|valve|pinion/.test(name))return 'metal';
  if(/paper|dress|wing|cloth|cue|plume/.test(name))return 'cloth';
  if(/crown|pearl|coin|penny|gold|brass|pipe/.test(name))return 'bright';
  if(/plug|lamp|signal|lead|^line|ember|flame|fire|beacon/.test(name))return 'wire';
  return s.half.length()>1.6?'heavy':'stud'
 };
 const contactBank={
   head:['knock','bonk','squeak'],arm:['click','creak','windup'],foot:['step','stomp','run'],body:['knock','slam','scuff'],
   metal:['ratchet','tools','clatter'],wet:['drip','gurgle','gurgle'],glass:['chink','tin','spill'],
   cloth:['swipe','scuff','unzip'],bright:['ding','tin','chink'],wire:['click','snap','fizz'],
   heavy:['bonk','slam','rumble'],stud:['click','snap','clatter']
 };
 function ring(hit,against,x,power){
  const wet=[1,10,14,19,26,28,44,49,58].includes(a.i);
  let key=material(hit);
  if(against&&!against.group.groups&&['metal','glass','wet','wire'].includes(material(against)))key=material(against);
  if(wet&&!against&&power>3)key='wet';
  const options=contactBank[key],prev=surfaces.get(key);
  const n=power>6?2:power>2.05?1:0;
  if(prev&&a.t-prev.t<.29)return;
  const k=prev&&prev.n===n&&a.t-prev.t<1.4?(n+1)%3:n,pan=cl(x,-6,6);
  cast.fx(options[k],pan,cl(power*.21,.15,1.38),cl(1.24-hit.half.length()*.11+(blows%3)*.053,.76,1.38));
  surfaces.set(key,{n:k,t:a.t})
 }
 a.scatter=(names,mode,side,number)=>{
   const chosen=[];
   for(const name of names){
    const candidates=order.filter(s=>s.name===name&&!s.group.groups&&!s.hard&&s.group!==hand?.s.group);
    candidates.sort((s,r)=>r.local.y-s.local.y||s.half.length()-r.half.length()||s.id-r.id);
    if(candidates.length)chosen.push(candidates[0])
   }
   if(!chosen.length)return;
   spills.push(...chosen.map((s,i)=>({s,t:a.t+.135*i,side:(i%2?-side:side)*(number%2?1:-1),mode})))
 };
 let launched=0;
 function eject(map){
  while(spills.length&&a.t>=spills[0].t){
   const {s,mode,side}=spills.shift();
   if(hand?.s.group===s.group)continue;
   spawn(s.group,map);const b=s.body;
   const vector={roll:[6.2,4.5,2.7],pop:[3.1,11,2.2],rain:[2.5,7.6,4.2],fan:[7.2,6.8,3.2]}[mode];
   const p=vec(b.translation());
   const force=new V(side*vector[0],vector[1],p.z>center.z+3?-vector[2]:vector[2]);
   b.applyImpulse(force.multiplyScalar(b.mass()),true);
   b.applyTorqueImpulse({x:.26*b.mass(),y:.12*side*b.mass(),z:-.56*side*b.mass()},true);
   launched++;
   cast.fx(mode==='roll'?'roll':'click',p.x,.52,1.26)
  }
 }
 function flutter(){
  for(const g of actors){
   const f=a.cast[g.voice];if(!f)continue;
   if(!g.live){f.at=null;continue}
   const head=g.head.body;
   f.at=head.translation().x;
   const caught=hand?.s.group===g||snag?.g===g;
   const age=a.t-g.when;
   if(caught||age<.55||a.t<g.stir){
    const power=caught?(age<.8?1.15:.54+.33*Math.cos(age*3.7)):age<.55?.76:.49;
    for(let k=1;k<g.groups.length;k++){
     if(k===3)continue;
     const b=g.bodies[k],dir=axis(g.groups[k][0].relative,0).applyQuaternion(qof(b.rotation()));
     const beat=Math.sin(13*age+g.index*2.2+(k%2)*Math.PI);
     b.applyTorqueImpulse(dir.multiplyScalar(beat*power*(k>3?.081:.063)),true)
    }
   }
   if(age>.62&&age<.69&&!caught&&f.hit>g.when-.14&&!g.rallied){
    g.rallied=true;
    const body=g.body.body;
    body.applyImpulse({x:body.translation().x>0?-.7:.7,y:3,z:.22},true);
    body.applyTorqueImpulse({x:.21,y:0,z:.61},true)
   }
   if(f.talk>0&&a.t>=f.talk&&a.t<f.end&&(caught||age<3)){
    const dir=axis(g.head.relative,1).applyQuaternion(qof(head.rotation()));
    head.applyTorqueImpulse(dir.multiplyScalar(.042*Math.sin(22*(a.t-f.talk))),true)
   }
  }
 }


 function shape(s){
  let {x,y,z}=s.half;
  // Remove stud overlap on the bearing face and the recess between a leg
  // and the hip. Rounded items roll on a sphere instead of a square hull.
  const round=/^(32474|30106|30238|54821|bb|22890|4073|98138|3062|3941|6141|3626|553|24866)/.test(s.file);
  const r=Math.min(x,y,z);
  if(round&&Math.max(x,y,z)<r*1.6)return R.ColliderDesc.ball(r*.96);
  if(round&&Math.abs(x-z)<.09)return R.ColliderDesc.cylinder(y*.88,x*.94);
  let shrink=s.group.groups ? .82 : .965;
  if(s.file.startsWith('381'))shrink=.83;
  return R.ColliderDesc.cuboid(Math.max(.065,x*shrink),Math.max(.065,y*(s.bone?shrink:.86)),Math.max(.065,z*shrink))
 }
 function add(s,desc,b){
  const c=sim.createCollider(desc.setFriction(.59).setRestitution(s.group.groups?.17:.32),b);
  s.collider=c;colliders.set(c.handle,s)
 }
 function startWorld(map){
  sim=new R.World({x:0,y:-36,z:0});sim.timestep=STEP;
  sim.numSolverIterations=6;sim.maxCcdSubsteps=2;
  queue=new R.EventQueue(true);
  const y=floor.position.y;
  const wall=(x,h,z,u,v,w)=>sim.createCollider(R.ColliderDesc.cuboid(u,v,w).setTranslation(x,h,z).setRestitution(.39).setFriction(.69));
  wall(0,y-1,0,100,1,100);
  const dx=dim.x*.5+.48,dz=Math.max(dim.z*.5+.45,4.6);
  for(const sign of [-1,1]){
   wall(center.x+sign*(dx+1),y+10,center.z,1,35,60);
   wall(center.x,y+10,center.z+sign*(dz+1),60,35,1)
  }
  for(const s of order){
   const m=at(s,map),p=s.offset.clone().applyMatrix4(m);
   s.previous=null;s.mount=sim.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x,p.y,p.z).setRotation(orient(m)));
   add(s,shape(s),s.mount)
  }
 }
 function spawn(g,map){
  if(g.live)return;
  g.live=true;g.rallied=false;g.when=a.t;g.bodies=[];moving.add(g);
  if(g.groups)falls++;else bust++;
  const pairs=g.groups||[g.parts],mask=g.groups?2<<g.index:1;
  for(const parts of pairs){
   const root=parts[0],m=at(root,map),p=root.offset.clone().applyMatrix4(m);
   const b=sim.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setLinearDamping(.38).setAngularDamping(1.05).setCcdEnabled(true));
   g.bodies.push(b);
   for(const s of parts){
    const mt=at(s,map),local=s.offset.clone().applyMatrix4(mt).sub(p);
    s.relative=mt.clone();s.relative.elements[12]-=p.x;s.relative.elements[13]-=p.y;s.relative.elements[14]-=p.z;
    s.body=b;
    colliders.delete(s.collider.handle);sim.removeRigidBody(s.mount);s.mount=null;
    const volume=8*s.half.x*s.half.y*s.half.z;
    const mass=g.groups?(s===root?(s===g.body?1.55:s===g.head?.87:.62):.25):cl(.32+volume*.26,.35,4.5);
    const desc=shape(s).setTranslation(local.x,local.y,local.z).setRotation(orient(mt)).setMass(mass)
     .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(6);
    if(g.groups)desc.setCollisionGroups(((mask<<16)|(65535^mask))>>>0);
    add(s,desc,b)
   }
   if(g.groups&&root!==g.body){
    const point=new V().setFromMatrixPosition(m),neck=root===g.head,leg=/^381[67]/.test(root.file);
    const hinge=axis(m,neck?1:0),limit=neck?.97:leg?1.49:2.51;
    const base=g.bodies[0],u=point.clone().sub(vec(base.translation())),v=point.clone().sub(p);
    const joint=sim.createImpulseJoint(R.JointData.revolute(u,v,hinge),base,b,true);
    joint.setContactsEnabled(false);joint.setLimits(-limit,limit);
    joint.configureMotorVelocity(0,neck?.15:.065);
    pins.push({base,b,u,v,g})
   }
  }
 }
 function home(g,map){
  if(!g?.live)return;
  if(hand?.s.group===g)hand=null;
  if(snag?.g===g)unhook();
  for(let i=pins.length-1;i>=0;i--)if(pins[i].g===g)pins.splice(i,1);
  for(const s of g.parts)colliders.delete(s.collider.handle);
  for(const b of g.bodies)sim.removeRigidBody(b);
  g.live=false;moving.delete(g);
  for(const s of g.parts){
   s.body=null;const m=at(s,map),p=s.offset.clone().applyMatrix4(m);
   s.previous=null;s.mount=sim.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x,p.y,p.z).setRotation(orient(m)));
   add(s,shape(s),s.mount)
  }
 }
 function reset(){
  clearMoves();park=null;ball.park=null;hand=null;snag=null;
  if(sim){queue.free();sim.free();sim=queue=null}
  for(const s of order){s.body=s.mount=s.collider=null;s.group.live=false}
  recent.clear();pins.length=0;moving.clear();colliders.clear()
 }
 function pointOn(b,local){return local.clone().applyQuaternion(qof(b.rotation())).add(vec(b.translation()))}
 function input([op,id,...args]){
  if(op===0){callBack=false;spills.length=0;cast.reset();reset();newStrike=false;return}
  if(op===7){
   const [direction,power]=args,map=poseMap();
   if(!sim)startWorld(map);
   let seed=id+1;
   const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   const required=[...a.handles.slice(a.step).flat(),...a.steps.slice(a.step).map(s=>s[3]).filter(Boolean)];
   newStrike=false;
   const choices=[...new Set(order.filter(s=>!s.group.parts.some(p=>descends(p.name,required))&&!s.hard&&s!==ball&&!s.group.live&&!s.group.parts.some(p=>p.hard)).map(s=>s.group))];
   const crew=choices.filter(g=>g.groups),loose=choices.filter(g=>!g.groups);
   const grab=list=>list.splice(Math.floor(rand()*list.length),1)[0];
   const groups=[...moving].slice(0,9);
   if(crew.length&&moving.size<10)groups.push(grab(crew));
   while(loose.length&&groups.length<8&&moving.size+groups.length<17)groups.push(grab(loose));
   for(const group of groups){
    if(group===hand?.s.group)continue;
    spawn(group,map);
    const v=new V(direction*(2+rand()*4),4.7+rand()*5,rand()*5-2.5).multiplyScalar(power);
    for(const b of group.bodies){
     b.applyImpulse(v.clone().multiplyScalar(b.mass()),true);
     b.setAngvel({x:rand()*6-3,y:rand()*7-3,z:direction*(2+rand()*4)},true)
    }
   }
   waitUntil=a.t+1.2;return
  }
  if(op===6){pressUntil=a.t+.34;waitUntil=a.t+1.5;return}
  if(op===1||op===5)newStrike=!a.trouble;
  if(op===4){
   if(sim){const map=poseMap();for(const g of moving)if(g.parts.some(s=>descends(s.name,id)))home(g,map)}
   return
  }
  if(op===5){
   const g=actors.find(k=>k.voice===id);if(!g)return;
   const map=poseMap();if(!sim)startWorld(map);spawn(g,map);
   const kick=new V(...args);
   for(const b of g.bodies)b.applyImpulse(kick.clone().multiplyScalar(b.mass()*.76),true);
   g.head.body.applyImpulse(kick.multiplyScalar(.48),true);
   return
  }
  if(op===1){
   const s=byID.get(id);if(!s?.group||s.hard)return;
   const map=poseMap();if(!sim)startWorld(map);
   spawn(s.group,map);releaseClaim(s);
   const b=s.body,target=new V(...args);
   const local=target.clone().sub(vec(b.translation())).applyQuaternion(qof(b.rotation()).invert());
   hand={s,b,local,target};b.wakeUp();
   if(a===A)audience.lift(s.group.voice??-1);
   cast.hold(s.group.voice??-1,partOf(s),target.x);
   cast.fx(({head:'knock',arm:'creak',foot:'squeak',body:'scuff'})[partOf(s)]||contactBank[material(s)][0],target.x,.75,1.13)
  }else if(op===2&&hand){hand.target.set(...args);cast.steer(args[0])}
  else if(op===3&&hand){
   const {b,s,local}=hand;
   const v=new V(...args).clampLength(0,27);
   if(a===A)audience.release(s.group.voice??-1,v.length());
   cast.toss(s.group.voice??-1,v.length(),b.translation().x);
   if(v.length()>1.25){
    const boost=v.clone().sub(vec(b.linvel()).multiplyScalar(.42)).clampLength(0,22);
    for(const body of s.group.bodies)body.applyImpulse(boost.clone().multiplyScalar(body.mass()*.82),true);
    b.applyImpulseAtPoint(boost.multiplyScalar(.16*b.mass()),pointOn(b,local),true)
   }
   hand=null;thrown(s,v)
  }
 }
 function drive(){
  const {s,b,local,target}=hand;
  const grip=pointOn(b,local),error=target.clone().sub(grip);
  const v=vec(b.linvel()),omega=vec(b.angvel());
  const speed=omega.cross(grip.clone().sub(vec(b.worldCom?b.worldCom():b.translation()))).add(v);
  const mass=s.group.groups?4.7:b.mass();
  const change=error.multiplyScalar(215).addScaledVector(v,-17).addScaledVector(speed,-5);
  change.y+=36;
  const impulse=change.clampLength(0,385).multiplyScalar(STEP*mass);
  b.applyImpulseAtPoint(impulse,grip,true)
 }

 function unhook(){
  if(!snag)return;
  const {g,anchor}=snag;
  sim.removeRigidBody(anchor);snag=null;
  for(const b of g.bodies)b.applyImpulse({x:a.side*b.mass()*3.4,y:2.1*b.mass(),z:1.1*b.mass()},true)
 }
 // The claw guides one point on the helmet. All five pins are free while
 // the diver hangs from it. The release leaves velocity in the rig.
 function winch(map){
  if(!a.trouble){unhook();return}
  if(!snag){
   const g=actors.find(g=>g.body.name==='diver'+a.side);
   if(!g)return;
   spawn(g,map);
   const b=g.head.body,pos=vec(b.translation());
   const anchor=sim.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x,pos.y,pos.z));
   sim.createImpulseJoint(R.JointData.spherical(new V(),new V()),anchor,b,true);
   snag={g,anchor}
  }
  const {g,anchor}=snag;
  const target=g.head.local.clone().applyMatrix4(map.get(g.head.name));
  target.z+=.73;target.y+=.15;
  const pos=vec(anchor.translation());
  anchor.setNextKinematicTranslation(pos.add(target.sub(pos).clampLength(0,.137)))
 }
 function step(){
  social();
  // Debris from a mishap may still be bouncing when the rescue ends.
  // Keep solving those contacts without replaying the same scripted beat.
  if(a.trouble){callBack=true;newStrike=false;protectedUntil=a.t+.8}
  if((a.i===1&&a.trouble||spills.length)&&!sim)startWorld(poseMap());
  if(!sim||!moving.size&&!spills.length&&!(a.i===1&&a.trouble)){
   for(const g of actors)if(g.voice>=0)a.cast[g.voice].at=null;
   return
  }
  const map=poseMap();
  if(a.i===1)winch(map);
  // Rescue releases the magnetic catch for pieces needed by upcoming moves.
  // Stray debris stays in play. A fresh throw still overrides the catch.
  if(callBack&&!a.trouble){
   callBack=false;
   const required=a.handles.slice(a.step).flat();
   for(const g of moving){
    if(g===hand?.s.group||!g.parts.some(s=>descends(s.name,required)))continue;
    home(g,map);
    cast.fx('click',g.parts[0].local.x,.43,1.22)
   }
  }
  eject(map);flutter();
  for(const s of order)if(s.mount){
   const m=moves.get(s)||map.get(s.name);
   if(s.previous?.equals(m))continue;
   s.previous=m;
   const p=s.local.clone().applyMatrix4(m);
   s.mount.setNextKinematicTranslation(p);
   s.mount.setNextKinematicRotation(orient(m.clone().multiply(s.matrix)))
  }
  if(hand)drive();
  catchFlight();
  for(const g of moving)for(const b of g.bodies)b.prior=vec(b.linvel());
  sim.step(queue);
  // After a hard squeeze between two colliders the velocity solver can
  // leave a gap. Project the two pin anchors back together by inverse mass.
  for(let iter=0;iter<3;iter++){
   let bad=false;
   for(const {base,b,u,v} of pins){
    const diff=pointOn(base,u).sub(pointOn(b,v));
    if(diff.lengthSq()<.007225)continue;
    const share=b.mass()/(b.mass()+base.mass());
    base.setTranslation(vec(base.translation()).addScaledVector(diff,-share),true);
    b.setTranslation(vec(b.translation()).addScaledVector(diff,1-share),true);
    bad=true
   }
   if(!bad)break
  }
  const breakage=new Map();let accident=0;
  let peak=0,struck,other,where,mass;
  queue.drainContactForceEvents(e=>{
   let s=colliders.get(e.collider1()),t=colliders.get(e.collider2());
   if(!s?.body)[s,t]=[t,s];
   if(!s?.body||t?.group===s.group)return;
   const impulse=e.totalForceMagnitude()*STEP;
   if(impulse<.42)return;
   // A resting contact may carry a big load for several seconds. Only a
   // new impact can make a noise, knock a piece off or start an accident.
   const key=t?Math.min(s.id,t.id)*30000+Math.max(s.id,t.id):s.id;
   const old=recent.get(key)??-1;recent.set(key,a.t);
   if(a.t-old<.095)return;
   const speed=s.body.prior?.clone().sub(t?.body?.prior||new V()).length()||0;
   if(speed<1.15&&impulse<3.5)return;
   if(impulse>peak){
    peak=impulse;struck=t?.group.groups?t:s;other=struck===s?t:s;where=s.body.translation().x;mass=s.body.mass()
   }
   if(t&&s.group!==t.group){
    if(t.group.groups)respondToHit(t.group,s,impulse);
    if(s.group.groups&&t.body)respondToHit(s.group,t,impulse);
    if((race?.g===s.group||carry?.g===s.group)&&t.group===(race||carry).f.g)return;
    if(s===ball&&ball.thrownUntil>a.t&&t.group.player===ball.owner)return
   }
   if(!t||t.hard||t.group.safe>a.t||(!hand&&a.t-s.group.when>1.9&&t.group.groups&&speed<4)||a.t-s.group.when<.085)return;
   if(newStrike&&!a.trouble&&!hand&&!a.held&&!a.finish&&impulse>1.3&&a.step<a.steps.length){
    for(const side of a.i===1?[1,-1]:[1]){
     const [left,right]=a.pair(side);
     const is=(p,k)=>p.group.parts.some(r=>descends(r.name,[k]));
     if(is(s,left)&&is(t,right)||is(s,right)&&is(t,left))accident=side
    }
   }
   if(!a.trouble&&!newStrike&&t.group.parts.some(p=>a.handles.slice(a.step).some(h=>descends(p.name,h))))return;
   if(a.t<protectedUntil&&t.group.parts.some(p=>descends(p.name,a.pair(a.side))||a.handles.slice(a.step).some(h=>descends(p.name,h))))return;
   if(t.body||moving.size>=25||s.group===snag?.g||a.trouble&&descends(t.name,a.pair(a.side)))return;
   const amount=Math.max(speed,vec(s.body.linvel()).length());
   if(amount<3.3&&impulse<9)return;
   if(!s.group.groups&&amount<4.3&&!t.group.groups)return;
   if(s.group===hand?.s.group&&!t.group.groups&&amount<8.5)return;
   if(a.i===1&&/^inside|^outside|^arm/.test(t.name)&&s.group.groups)return;
   const threshold=t.group.groups?1.4:(s.group.groups?6.8:9.5)+Math.min(7,t.half.length()*1.9);
   if(impulse<threshold||breakage.has(t.group))return;
   const n=vec(e.maxForceDirection());
   if(s.collider.handle!==e.collider1())n.negate();
   breakage.set(t.group,{t,delta:n.multiplyScalar(Math.min(13,impulse*.78))})
  });
  if(accident){
   const pair=a.pair(accident);
   for(const g of moving)if(g.parts.some(s=>descends(s.name,pair))&&!(a.i===1&&g.groups))home(g,map);
   newStrike=false;a.misplay([2,null,accident])
  }
  if(peak>.84&&a.t-lastSound>.142){
   lastSound=a.t;blows++;
   ring(struck,other,where,peak);
   if(struck.group.groups&&peak>2.7&&a.t-lastYelp>.74){
    lastYelp=a.t;struck.group.stir=a.t+.41;if(struck.group.voice>=0)a.cast[struck.group.voice].hit=a.t;
    cast.impact(struck.group.voice,where,cl(peak/9,.43,1.22))
   }
  }
  if(breakage.size){
   const people=[...breakage.keys()].filter(g=>g.groups);
   cast.spread(people[0]?.voice??struck?.group.voice??-1,where??0,people.length,breakage.size-people.length)
  }
  for(const [g,{t,delta}] of breakage){
   if(moving.size>=25||a.trouble&&g.parts.some(s=>descends(s.name,a.pair(a.side))))continue;
   spawn(g,map);if(a===A)flair.event('break',g);
   for(const b of g.bodies)b.applyImpulse(delta.clone().multiplyScalar(b.mass()*(g.groups?.44:.79)),true);
   t.body.applyImpulse(delta.clone().multiplyScalar(.28),true)
  }
  for(const g of moving)for(const b of g.bodies){
   if(b.isSleeping())continue;
   const v=vec(b.linvel()),w=vec(b.angvel()),p=b.translation();
   if(!Number.isFinite(v.x+p.y+w.z)||p.y<floor.position.y-2||p.y>bounds.max.y+22){home(g,map);break}
   if(v.lengthSq()>1600)b.setLinvel(v.setLength(40),true);
   if(w.lengthSq()>784)b.setAngvel(w.setLength(28),true)
  }
 }
 function snapshot(){
  if(!moving.size&&!moves.size)return null;
  const out=[];
  for(const [s,m] of moves)if(!s.body)out.push([s.id,m.clone().multiply(s.matrix)]);
  for(const g of moving)for(const s of g.parts){
   const m=bodyMatrix(s.body).multiply(s.relative);
   out.push([s.id,m])
  }
  return out
 }
 function paint(frame){
  if(!displayed.size&&!frame)return;
  model.updateMatrixWorld(true);
  const dirty=new Set(),inverse=new Map();
  function put(s,m){
   for(const {mesh,n,mat} of s.pieces){
    mesh.setMatrixAt(n,m||mat);dirty.add(mesh)
   }
  }
  for(const s of displayed)put(s);
  displayed.clear();
  for(const [id,m] of frame||[]){
   const s=byID.get(id);
   if(!inverse.has(s.name))inverse.set(s.name,s.rest.matrixWorld.clone().invert());
   put(s,inverse.get(s.name).clone().multiply(m));displayed.add(s)
  }
  for(const mesh of dirty){mesh.instanceMatrix.needsUpdate=true;mesh.boundingSphere=null;mesh.frustumCulled=false}
 }
 function pick(x,y){
  ray.setFromCamera({x:x*2/W-1,y:1-y*2/H},cam);
  const h=ray.intersectObject(model,true).find(hit=>hit.object.isInstancedMesh&&hit.object.parent.parent.visible);
  if(!h)return;
  const s=h.object.userData.items[h.instanceId];
  if(!s?.group||s.hard)return;
  return {id:s.id,person:!!s.group.groups,loose:!!s.body,name:s.name,at:h.point,x,y,slot:s}
 }
 function target(p,x,y){
  const m=onPlane(p.at,x,y).add(p.at),d=Math.hypot(p.x-x,p.y-y);
  m.addScaledVector(cam.getWorldDirection(new V()),-Math.min(1.45,d/42));
  m.y=cl(m.y,floor.position.y+.14,bounds.max.y+5);
  m.x=cl(m.x,bounds.min.x,bounds.max.x);
  m.z=cl(m.z,center.z-Math.max(4,dim.z*.5),center.z+Math.max(4,dim.z*.5));
  return m
 }
 function socket(item,roots){
  return item.group.parts.some(s=>descends(s.name,roots))
 }
 function stats(){
  let gap=0,sleep=0;
  for(const p of pins)gap=Math.max(gap,pointOn(p.base,p.u).distanceTo(pointOn(p.b,p.v)));
  for(const g of moving)if(g.bodies.every(b=>b.isSleeping()))sleep++;
  return {launched,hung:!!snag,actors:actors.length,loose:moving.size,sleep,falls,bust,blows,gap,joints:pins.length,grab:hand?.s.id}
 }
 return {story,ball,crew,pos,palm,input,paint,step,reset,snapshot,pick,target,stats,socket,byID,actors,slots,get active(){return !!moving.size}}
}


// Each animated print rides the world matrix of the physical LDraw part.
// Keep color, geometry, grips, hit testing and MPD exports independent of acting.
const prints=[];
let speaker=-1;
function stampGeometry(tile){
 const data=[],uv=[];
 for(let i=0;i<20;i++)for(const [x,j] of [[i,0],[i,1],[i+1,1],[i,0],[i+1,1],[i+1,0]]){
  const a=(x/20-.5)*2.13;
  if(tile)data.push((x-10)*.9,-3.66,(.5-j)*18);
  else data.push(13.12*sin(a),4+13.15*j,-13.12*cos(a));
  uv.push(x/20,1-j)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(data,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return geo
}
const wraps=[stampGeometry(false),stampGeometry(true)];
function preparePrints(a){
 for(const {ink} of prints){ink.material.map.dispose();ink.material.dispose()}
 prints.length=0;
 for(const s of slots.values()){
  const id=s.line[14],tile=a.i===1&&/^eye/.test(s.name)&&id==='98138.dat';
  if(!tile&&!/^3626/.test(id))continue;
  const sheet=document.createElement('canvas');
  sheet.width=192;sheet.height=tile?192:96;
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  const ink=new T.Mesh(wraps[+tile],new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  ink.matrixAutoUpdate=false;ink.renderOrder=1;ink.raycast=()=>{};
  s.pieces[0].mesh.parent.add(ink);
  const j=a.cast?.findIndex(f=>f.face===s.name)??-1;
  prints.push({ink,s,j,id,tile,b:sheet.getContext('2d'),side:s.name==='eye1'?1:-1})
 }
}
function paintPrint(p,mood,lip,blink,look){
 const {b:c,id,tile,side}=p;
 const black='#1a1118',paper='#fffbe3',red='#ce3929';
 c.clearRect(0,0,192,192);c.lineJoin=c.lineCap='round';
 const dot=(x,y,rx,ry,color=black)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*PI);c.fill()
 };
 const arc=(x,y,x1,y1,x2,y2,w=6,color=black)=>{
  c.beginPath();c.strokeStyle=color;c.lineWidth=w;c.moveTo(x,y);c.quadraticCurveTo(x1,y1,x2,y2);c.stroke()
 };
 const grin=mood==='laugh'||mood==='win',shock=mood==='panic'||mood==='wow',mad=mood==='rage',dry=mood==='dry',hurt=mood==='hurt';
 const wink=blink||hurt||mood==='laugh'&&lip>0;
 if(tile){
  c.save();c.translate(96,96);c.rotate(side*(mad?-.37:dry?.19:0));
  if(wink)arc(-54,5,0,grin?-51:30,54,5,16,paper);
  else{
   const h=dry?31:shock?78:65,r=shock?26:43,x=look*20-side*8;
   dot(0,3,70,h,paper);dot(x,6,r,Math.min(r,h),'#160f26');dot(x-8,-4,10,10,paper);
   if(mad||dry)arc(-56,-37,5,-18,54,-55,20,red)
  }
  c.restore();return
 }
 const glasses=/0[ei]/.test(id),lashes=id.includes('02'),beard=id.includes('0e');
 if(glasses)arc(85,39,96,34,107,39,5);
 for(const side of [-1,1]){
  const x=96+side*32,y=39+(dry?side*3:0);
  const tilt=mad?-14:shock?7:mood==='smirk'?side*11:dry?side*8:grin?2:0;
  const brow=(dry?12+side*8:mad?16:10);
  if(glasses){dot(x,y,27,24,black);dot(x,y,22,19,'#ffe264')}
  if(wink||dry&&side===1&&lip===2)arc(x-12,y,x,y+(grin?-15:7),x+12,y,6);
  else{
   const r=shock?15:grin?12:10;
   dot(x+look*4,y,r,dry?7:r+1);
   dot(x+look*4-3,y-(dry?2:4),3.6,3.6,paper);
   if(lashes)arc(x+6*side,y-5,x+13*side,y-6,x+17*side,y-13,4)
  }
  arc(x-side*18,brow-tilt*.5,x,brow-6,x+side*18,brow+tilt*.5,6,beard?'#6b432b':black);
  if(grin)dot(x+side*10,61,11,4,'rgba(242,82,42,.8)')
 }
 if(beard||id.includes('03')){
  for(const d of [-1,1])arc(96,56,96+d*20,50,96+d*34,60,7,beard?'#785445':black)
 }
 if(hurt){arc(77,64,91,84,108,66,6);arc(107,66,115,62,119,73,5)}
 else if(shock&&lip!==2){dot(96,73,12+lip*2,14);dot(95,79,6,3,red)}
 else if(!lip&&!grin){
  const y=dry?74:mad?79:66;
  arc(72,y,96,mad?55:dry?76:93,120,dry?66:mood==='smirk'?y-10:y,7,lashes?'#9e2d21':black)
 }else{
  const w=grin?34:lip===1?16:26,h=grin?91:lip===2?89:81,top=grin?60:66;
  c.fillStyle=black;c.beginPath();c.moveTo(96-w,top);
  c.quadraticCurveTo(96,top+(mad?-8:7),96+w,top);c.quadraticCurveTo(96+w*.8,h,96,h);c.quadraticCurveTo(96-w*.8,h,96-w,top);c.fill();
  c.save();c.clip();dot(97,h,16,8,'#ff6259');arc(96-w*.8,top+3,96,top+10,96+w*.8,top+3,6,paper);c.restore()
 }
}
function expression(p,a){
 const t=a.t,verdict=!flair.replaying&&a.finish===false&&party.active()&&!party.waiting&&playhead===null;
 const who=p.j,actor=a.cast?.[who],now=t+(a.finish!==null?winTime:0);
 const beat=winTime-(rush.turn?.lineAt||0),held=finger?.physical?.active?finger.physical.id:null;
 const reply=actor?.attitude,roleLine=audience.talking&&a===A;
 const speaking=verdict?(who===speaker||p.tile)&&beat>=0&&beat<rush.turn.expiry-.2:roleLine?audience.state.talk.j===who:actor&&t>=actor.talk&&t<actor.end;
 let mood='smile';
 if(verdict){
  const heat=rush.turn.sceneJoke?.heat||0;
  mood=beat<0?'wow':beat<.38?'dry':beat<1.32?['wow','dry','rage','rage'][heat]:beat<1.58?'dry':heat===3?'laugh':'smirk';
  if(who!==speaker&&!p.tile)mood=beat<1?'wow':'laugh'
 }else if(a.trouble||held!=null&&stage.physics?.byID.get(held)?.group===p.s.group)mood='panic';
 else if(actor&&t-actor.hit>=0&&t-actor.hit<.28)mood='hurt';
 else if(a.steps&&a.step===a.steps.length||a.finish===true)mood='win';
 else if(reply?.mood&&a===A&&!watch)mood=reply.mood;
 else if(flair.mood&&a===A)mood=flair.mood;
 else if(a.held)mood=a.grip>.68?'wow':'dry';
 else if(actor&&t-actor.hit<1.32)mood='rage';
 else if(speaking)mood=who%2?'smile':'smirk';
 else if(sin(now*1.6+who*3)>.77)mood='dry';
 const blink=!gentle.matches&&((now+who*.63+1.21)%3.74<.114||verdict&&beat>.98&&beat<1.1);
 const lip=speaking?(verdict&&rush.turn.quoting?null:clicks.lips())??[1,2,1,0,2,0,1][Math.floor(now*11)%7]:0;
 const look=speaking||verdict?0:reply?.weight>.25?reply.look:round(sin(now*2.4+who));
 return a.printKeys?.[prints.indexOf(p)]||[mood,lip,blink,look]
}
function faces(a){
 for(const p of prints){
  const {mesh,n}=p.s.pieces[0];mesh.getMatrixAt(n,p.ink.matrix);p.ink.matrixWorldNeedsUpdate=true;
  const args=p.args=expression(p,a),key=args.join('/');
  if(key===p.key)continue;
  p.key=key;paintPrint(p,...args);p.ink.material.map.needsUpdate=true
 }
}

function mount(a){
 physics?.reset();slots=new Map();liftPart(null);removeGhost();clear(model);units={};bounds=new T.Box3();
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
 physics=a.hands&&dynamics?stuntSet(a,new Map([...slots].filter(([r,s])=>!a.groups[s.name].transient))):null;
 preparePrints(a);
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
  audience.poke(s.index);registerContact(s.index,x>=s.x?-1:1,.57,1);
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
   // Guided shots stay on the rail. A hard crosswise blow transfers the
   // momentum of the handle to an unprotected bystander.
   if(physics&&power>1&&!target&&!g.toy&&A.cast[index].person&&g.free&&
       !descends(block.face,[A.steps[A.step][3]])&&!descends(block.body,g.roots)){
    stunt([5,index,dir*power*6.8,3.1,cl(dy/elapsed,-2,2)])
   }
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

// Freeze simulation during the verdict. Re-pose the actual head, hat and
// pointing arm as rigid units about their existing neck and shoulder pins.
function aside(a,frame,center){
 speaker=-1;const t=rush.turn,age=winTime;
 if(flair.replaying||!party.active()||!t?.sceneJoke||gentle.matches||party.waiting||playhead!==null)return frame;
 const k=S(age,.26,.78),beat=age-(t.lineAt||.22);
 if(!k)return frame;
 const talk=beat<0?0:sin(beat*16)*.5+.5;
 const point=S(beat,.22,.42)*(1-S(beat,.68,1.1))+.56*S(beat,1.52,1.68);
 const crab=A.i===1;
 let anchor,swivel=0;
 if(physics&&!crab){
  const eligible=physics.crew.filter(f=>!f.g.live&&!f.rise&&!(A.i===2&&f.g.body.name==='frozen'&&a.thaw<.8));
  const saved=new Map(frame||[]);
  const matrix=s=>saved.get(s.id)||transform(s.name,a.poses).multiply(s.matrix);
  const loc=s=>s.offset.clone().applyMatrix4(matrix(s));
  const front=f=>{
   const v=loc(f.g.head),face=new V().setFromMatrixColumn(matrix(f.g.head),2).negate().normalize();
   return v.z*.6-.19*Math.abs(v.x)+3.7*face.dot(cam.position.clone().sub(v).normalize())
  };
  eligible.sort((a,b)=>front(b)-front(a));
  const actor=eligible[0];
  if(actor){
   speaker=actor.voice;anchor=loc(actor.g.head);
   const target=cam.position.clone().sub(anchor);
   const {g}=actor;
   const h=matrix(g.head),forward=new V().setFromMatrixColumn(h,2).negate();
   let delta=Math.atan2(target.x,target.z)-Math.atan2(forward.x,forward.z);
   delta=Math.atan2(sin(delta),cos(delta));
   swivel=-cl(delta,-1.48,1.48)*.49;
   // Shoot under the hat brim, and round the ship's rail and packing bench.
   if(A.i===12)swivel=.12;
   if(A.i===26)swivel=.86;
   if(A.i===46)swivel=-1.32;
   if(A.i===29)swivel=-.85;
   swivel*=k;
   const twist=(parts,axis,angle)=>{
    const pin=new V().setFromMatrixPosition(matrix(parts[0]));
    const m=new T.Matrix4().makeRotationAxis(axis,angle);
    m.setPosition(pin.clone().sub(pin.clone().applyMatrix4(m)));
    for(const p of parts)saved.set(p.id,m.clone().multiply(matrix(p)))
   };
   const up=new V().setFromMatrixColumn(h,1).normalize().negate();
   twist(g.groups[3],up,k*(cl(delta+swivel,-1.70,1.70)+.105*sin(beat*6)+.07*talk));
   const limb=g.groups[actor.arm];
   if(limb&&limb.length===2){
    const axis=new V().setFromMatrixColumn(matrix(limb[0]),0).normalize();
    twist(limb,axis,-k*(.32+.76*point+.17*talk))
   }
   frame=[...saved]
  }
 }
 if(!anchor){
  const label=crab?'King crab':a.cast.find(f=>units[f.face])?.face,root=units[label];
  if(root){
   root.p.rotation.y+=k*(.083*sin(beat*6)-.11);
   root.p.rotation.x-=k*(.065*talk+.07*point);
   if(crab)for(const n of ['eye1','eye-1']){
    const eye=units[n].p.rotation;
    eye.x=mix(eye.x,-.28,k);eye.y*=1-k
   }
   root.p.updateWorldMatrix(true,true);
   anchor=root.mid.clone().applyMatrix4(root.c.matrixWorld)
  }
 }
 if(anchor){

  const to=anchor.clone().lerp(center,crab?.13:.12);
  const shift=to.sub(center).multiplyScalar(k);
  const pivot=center.clone().add(shift);
  const arm=cam.position.clone().sub(center);
  const angle=Math.atan2(arm.x,arm.z)+swivel;
  const elevation=mix(el,A.i===12?.065:Math.min(el,.35),A.i===12?k:k*.77);
  const d=arm.length();
  cam.position.set(d*cos(elevation)*sin(angle),d*sin(elevation),d*cos(elevation)*cos(angle)).add(pivot);
  cam.lookAt(pivot);
  cam.zoom*=1+k*(crab?.86:2.52)+.065*point;
  cam.updateProjectionMatrix();cam.projectionMatrix.elements[9]=-.042;
 }
 return frame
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
 const shot=aside(a,physics?(a===A?physics.snapshot():a.debris):null,target);
 if(physics)physics.paint(shot);
 if(a===A&&a.cast&&!watch){
  for(const f of a.cast){
   const u=units[f.face];if(!u)continue;
   u.c.updateWorldMatrix(true,false);
   const [x,y]=screen(u.mid.clone().applyMatrix4(u.c.matrixWorld));
   f.screenX=x/W;f.screenY=y/H
  }
 }
 faces(a);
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
function displaced(row){
 const s=slots.get(row);if(!s)return;
 const {mesh,n,mat}=s.pieces[0],m=new T.Matrix4();
 mesh.getMatrixAt(n,m);
 if(!s.body&&m.elements.every((v,i)=>Math.abs(v-mat.elements[i])<.00001))return;
 const e=m.premultiply(new T.Matrix4().makeScale(20,-20,-20)).elements;
 return [e[12],e[13],e[14],e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]].map(v=>+v.toFixed(7))
}
snapshot.displaced=displaced;
return {get prints(){return prints},get physics(){return physics},mount,show,title,size,pixel,prank,misdirect,pick,greet,collide,silhouettes,plan,move,echo,removeGhost,renderer,reach:()=>reach,aim,cursor,point,snapshot};
}

// Rush uses board time. The first gesture starts a run. Browsing, a
// hidden document, playback and the original untimed mode never spend time.
// One shared phone. Names and each player's history live only in this tab.
// One ledger per possession. Highlight clips are poses from the existing
// ring buffer. Never record a camera image or re-run a scoring input.
const flair=(()=>{
 const paid=new Set(),events=[];
 let total=0,record=0,leader=null,last=null,best=null,film=null,spent=false,
   since=-10,broken=new Set(),cameraCount=0,callAt=-10,source=null,gesture=null;
 const live=()=>rush.on()&&rush.run&&!rush.turn.done&&!director.open&&!film;
 function reset(all=false){
  total=0;paid.clear();events.length=0;
  if(all){record=0;leader=null;for(const p of director.players)p.points=0}
 }
 function mount(){
  if(spent)paid.clear();
  spent=false;last=best=film=gesture=source=null;cameraCount=0;since=callAt=-10;broken.clear()
 }
 function add(id,value,title,line,face,rank=0){
  const key=A.i+'/'+id;
  if(!live()||paid.has(key))return;
  paid.add(key);total+=value;
  const p=party.active()?director.who():null;
  if(p)p.points=max(p.points||0,total);
  if(total>record){record=total;leader=p}
  const hit={id,value,title,line,face,rank,t:A.t,at:sceneT};
  events.push(hit);if(events.length>40)events.shift();
  if(!last||sceneT-last.at>.34)last={...hit};
  else{
   const sum=last.value+value;
   if(rank>=last.rank)last={...hit};
   last.value=sum;last.at=sceneT
  }
  if(rank&&(!best||rank>best.rank))best=hit;
  if(id!=='clear')clicks.play('fx/ding',0,.3,1+min(1,value/135));
  if(!hecklers.active&&!['bluff','save','fly','secret'].includes(id)&&(rank||id.startsWith('cam'))&&rush.turn.left>2&&A.step<A.steps.length&&A.t>callAt&&clicks.remaining()<.12){
   const length=clicks.booth('stunt',line,.04,1.16,.78);
   callAt=A.t+length+1;rush.turn.call=max(rush.turn.call,A.t+length+.14)
  }
 }
 function snap(){
  const final=A.step===A.steps.length;
  if(gesture){
   cameraCount++;
   add('cam'+A.step,50,gesture==='head'?'NOD':'PINCH',gesture==='head'?12:11,'wow');
  }
  if(!final)return;
  add('clear',100,'CLEAR',10,'win');

  if(gesture&&last?.rank===0)last.title=cameraCount===A.steps.length?'NO THUMBS':gesture==='head'?'NOD':'PINCH';
  if(rush.turn.left<=1)add('clutch',100,'AT THE BUZZER',15,'wow',5);
  spent=true
 }
 function launch(person,v){
  if(!live()||v<3)return;
  since=A.t;broken.clear();
  if(person)add('fly',25,'AIR TIME',4,'panic',1);
  else if(v>=12)add('sling',25,'SLINGSHOT',10,'wow',1)
 }
 function event(kind,group){
  if(!live())return;
  if(kind==='steals'){if(finger)add('steal',75,'INTERCEPT',19,'rage',4);return}
  if(A.t-since>2.45)return;
  if(kind==='break'){
   broken.add(group);
   if(broken.size===2)add('chain',75,'CHAIN REACTION',9,'panic',5);
   if(broken.size===4)add('wreck',125,'CARNAGE',16,'hurt',6);
  }else if(kind==='caught')add('catch',100,'STUNT CATCH',5,'wow',6);
  else if(kind==='returns')add('return',75,'RETURN TO SENDER',6,'rage',5);
  else if(kind==='duck')add('duck',50,'NEAR MISS',10,'wow',2);
  else if(kind==='hits')add('hit',50,'CHAOS',0,'hurt',3)
 }
 const secrets=[
  null,
  "CRAB TRAP",
  "HOT HOOD",
  "GEAR FETCH",
  "ROYAL SUNBURN",
  "CANDY CAM",
  "EASY RIDER",
  "HAT NOTE",
  "PAPER AIRLIFT",
  "RADAR LOVE",
  "POWER SURGE",
  "HOT SEAT",
  "TOMATO TOP",
  "DIRECTOR’S CUT",
  "SPECIAL DELIVERY",
  "HIGH NOTE",
  "HOT MAP",
  "SPACE CADET",
  "HANG TIME",
  "LIGHTS OUT",
  "CLOCK HAT",
  "CLOUD SPIN",
  "CAMEL CAM",
  "MUSHROOM CAP",
  "CALL YOURSELF",
  "GOLD RUSH",
  "DRAGON ABOARD",
  "HOT HEAD",
  "SILVER SHOWER",
  "IMP IN A HAT",
  "SPIDER TAXI",
  "STAMP OF APPROVAL",
  "BAG SNATCH",
  "WIND ME UP",
  "HOT FOOT",
  "BAGGAGE CLAIM",
  "PILEUP",
  "SOGGY MAIL",
  "PAPER PILOT",
  "CART ATTACK",
  "KICK THE CAN",
  "LENS MAIL",
  "WRENCH HAT",
  "CLOSE TRIM",
  "MAN OVERBOARD",
  "BULB TOWER",
  "CRATE EXPECTATIONS",
  "TRAIN JAM",
  "RISING STAR",
  "CAPSIZE",
  "HORSE CAM",
  "BOX LUNCH",
  "DOLLY RIDE",
  "MISPRINT",
  "SHORT CIRCUIT",
  "CUE CRASH",
  "MIC FIGHT",
  "VASE DROP",
  "RAIN CHECK",
  "BOTTLE BOWLING",
  "TAPE JAM"
];
 function find(){add('secret',75,secrets[A.i],3,'panic',4)}
 function save(){add('save',50,'RESCUE',8,'laugh',3)}
 function capture(){
  if(!best||best.frames||A.t<best.t+.62&&A.finish===null)return;
  best.frames=reel.filter(x=>x.t>best.t-.84&&x.t<=best.t+.67)
 }
 function replay(){
  if(!best||best.played||gentle.matches||!rush.auto()||!best.frames?.length)return false;
  best.played=true;
  const clip=best.frames;
  const line=A.i===1&&best.id==='secret'?14:[2,1,17,18][(A.i+best.rank)%4];
  const duration=max(1.55,clicks.booth('stunt',line,.015,1.18,.84)+.03);
  film={clip,age:0,duration,frame:clip[0],prev:-1};
  return true
 }
 function tick(dt){
  const f=film;
  f.age+=dt;
  if(f.age>=f.duration){film=null;return}
  const idx=min(f.clip.length-1,floor(f.age/f.duration*f.clip.length));
  f.frame=f.clip[idx];
  if(f.prev!==idx){
   f.prev=idx;
   for(const cue of f.frame.hits.slice(0,2))if(typeof cue[0]==='number'&&!cue[4]?.startsWith('voice/'))clicks.hit(...cue,false)
  }
 }
 function paint(){
  if(party.waiting||!rush.on())return;
  const s=cl(min(W,H)/390,.75,1.15),age=film?0:last?sceneT-last.at:2;
  if(!party.active())director.tag(total+'',W/2,H>W?H*.13:57,132,20*s,gold);
  if(age>1.1)return;
  const stamp=film?best:last;
  const k=gentle.matches||film?1:1+.19*sin(min(1,age/.21)*pi);
  g.save();g.globalAlpha=cl((1.1-age)*4);
  g.translate(W/2,(H>W?H*.725:H-108)-(gentle.matches?0:age*19));
  if(film)director.tag('▶︎  REPLAY',0,-30*s,W*.8,15*s,cream);
  director.tag('+'+stamp.value+'  '+stamp.title,0,0,W*.88,22*s*k,stamp.rank?gold:green);
  g.restore()
 }
 return {bluff:()=>add('bluff',75,'CALLED IT  +2s',10,'laugh',4),mount,reset,launch,event,find,save,snap,replay,capture,tick,paint,events,
  arm(){source=handOn()&&handLive?'hand':faceOn()&&faceLive&&profile==='head'?'head':null},
  use(){gesture=source},flush(){gesture=source=null},skip(){film=null},
  get frame(){return film?.frame},get replaying(){return !!film},
  get winLine(){return cameraCount===A.steps.length?(cameraCount===2?13:gesture==='head'?12:11):rush.turn.left<=1?15:null},
  get mood(){return last&&sceneT-last.at<.74?last.face:null},
  get leader(){return leader},get record(){return record},get total(){return total}}
})();

const backchat=(()=>{
 // Quotes use finalized words only. Keep a few short excerpts per turn,
 // never audio, raw recognizer events, a transcript log or replay metadata.
 const rules=[
  [3,/\b(?:sorry|my bad|apologies|i apologize|forgive me|my fault|i take it back)\b/],
  [12,/\b(?:shut (?:the (?:hell|fuck) )?up|be quiet|zip it|shush|shut it)\b/],
  [9,/\b(?:lagging|laggy|lag|bad controls|the (?:phone|screen|controller|mic)|my (?:phone|screen|controller))\b/],
  [5,/\b(?:rigged|you cheat(?:ed|ing)?|cheater|cheating|unfair|not fair|bullshit|fixed game|game is broken)\b/],
  [6,/\b(?:help(?: me)?|a hint|what do i do|what now|how do i|show me|i'm stuck|i am stuck|too hard|not (?:that |so )?easy)\b/],
  [8,/\b(?:i (?:give up|quit|surrender)|i'm (?:out|done)|we quit|i am done)\b/],
  [4,/\b(?:love you|love this|thank you|thanks|good job|you rock|you're (?:cute|great|amazing)|best friend|well done|nice one)\b/],
  [14,/\b(?:i (?:promise|swear)|i won't (?:drop|throw) you|trust me|i got you)\b/],
  [2,/\b(?:too easy|so easy|i (?:literally )?cannot lose|i can t lose|i can do this blindfolded|i(?:'m| am) (?:unstoppable|unbeatable|invincible|a legend)|i(?:'m| am) going to win|i(?:'ll| will) crush you|i never miss|i never fail|i could do this in my sleep|i own this|piece of cake|easy|can't lose|i never lose|i got this|i'm the best|i am the best|i'm a god|i'm better|i'm winning|i win|watch this|no problem|i'll win|i will win|i can do (?:this|it))\b/],
  [10,/\b(?:ugly|hideous|funny looking|look like trash)\b/],
  [11,/\b(?:you scared|chicken|coward|scared|afraid|you afraid)\b/],
  [7,/\b(?:i dare you|try me|bring it(?: on)?|fight me|make me|let's go|bet|you wish|come at me|do it|prove it|i'll (?:beat|destroy|wreck|throw) you|you're going down|i'll kick your ass)\b/],
  [0,/\b(?:you (?:really )?suck|sucks|suck|you stink|you lose|loser|losers|trash|garbage|dumb|idiot|stupid|pathetic|moron|clown|terrible|useless|lame|the worst|hate you|shut your mouth|a joke)\b/],
  [13,/\b(?:crab|crabby|crabs|lobster|shellfish)\b/],
  [1,/\b(?:fuck(?:ing|er|ed)?(?: you| off)?|motherfucker|shit(?:ty|head)?|piss off|bitch|damn|asshole|ass|hell|screw you|bite me|kiss my ass|bastard|crap|dick|wanker|suck it)\b/],
  [15,/\b(?:hello|hi|hey|yo|testing|can you hear me|what's up|good morning)\b/]
 ];
 function parse(text){
  const line=text.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z'*]+/g,' ').trim();
  for(const [id,pattern] of rules){
   const match=line.match(pattern);
   if(match)return {id,phrase:match[0]}
  }
  // Some speech services mask profanity. Do not try to reconstruct it.
  return {id:/\*{2,}/.test(line)?1:17,phrase:''}
 }
 let enabled=false,live=null,typing=false,retry=0,failures=0,lastReply=-Infinity;
 let lines=[],story=null,history=new WeakMap(),bubbleTimer;
 const button=$('mic'),bar=$('comeback'),input=$('retort'),label=$('hear');
 const canPlay=()=>!!(A?.hands&&!watch&&!nav&&!director.open&&!party.waiting&&!document.hidden&&!flair.replaying&&A.finish===null&&!rush.turn?.done);
 const profanity=/\b(?:\w*fuck\w*|\w*shit\w*|bitch\w*|arse\w*|ass(?:holes?)?|hell|damn\w*|bastard\w*|dicks?|crap|piss\w*|wanker\w*|cunts?|cock|pussy|prick|twat|slut|whore)\b/gi;
 function excerpt(text,match){
  const words=text.trim().replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').split(' ');
  const i=words.findIndex(w=>match&&w.toLowerCase().includes(match.split(' ')[0]));
  const start=cl(i-5,0,max(0,words.length-12));
  const part=words.slice(start,start+12).join(' ').slice(0,80).trim();
  return (start?'…':'')+part+(start+12<words.length||part.length===80?'…':'')
 }
 const clean=t=>t.replace(profanity,'****');
 function quote(record){
  if(!record)return '';
  const text=audience.spicy?record.text:clean(record.text);
  return text?'“'+text+'”':''
 }
 function clearBubble(){
  clearTimeout(bubbleTimer);$('heard').hidden=true;$('heard').textContent=''
 }
 function bubble(text,ms=2100){
  clearBubble();
  if(!text)return;
  $('heard').textContent=text;$('heard').hidden=false;
  bubbleTimer=setTimeout(clearBubble,ms)
 }
 function recall(){
  const who=director.who();
  if(!who||!party.active())return;
  const prev=history.get(who);
  if(!prev||prev.seat===party.seat)return;
  bubble(quote(prev));
  const id=prev.id;
  if(id===2)return ['reply',25];
  if(id===9)return ['relay',24];
  if(id===5)return ['relay',25];
  if(id===4)return ['relay',26];
  if(id===6)return ['reply',27];
  if(prev.phrase==='loser')return ['reply',24];
  if([0,1,7].includes(id)&&audience.spicy)return ['reply',23];
  return ['relay',27]
 }
 function comeback(record){
  const {id,repeats,phrase}=record;
  let n=id;
  if(id===17)n=[17,18,19,28,29][(repeats-1)%5];
  else if(repeats%3===2)n=16;
  else if(repeats%3===0)n=29;
  else if(audience.spicy){
   if(id===1)n=/fuck|off|ass|bitch/.test(phrase)?20:19;
   if(id===2)n=21;
   if(id===3&&audience.state.m.throws)n=22
  }
  const row=id===4&&repeats===2?['relay',28]:['reply',n];
  clicks.wake();clicks.stopSpeech();director.quiet();
  audience.retort(row,id);lastReply=sceneT
 }
 function receive(text,final,segment,closing=false){
  if((!closing&&!canPlay())||!text.trim())return;
  const record=parse(text),id=record.id;
  const who=party.active()?director.who():null;
  const old=lines.at(-1)||history.get(who);
  const repeats=old?.id===id&&record.phrase===old.phrase?(old.repeats||1)+1:1;
  const raw=excerpt(text,record.phrase);
  Object.assign(record,{text:audience.spicy?raw:clean(raw),repeats,seat:party.seat,scene:A.i,throws:audience.state.m.throws});
  if(!final){
   if(segment.cut||id===17||id===15||sceneT-lastReply<1.65)return;
   if(text.trim().split(/\s+/).length<2&&segment.heard!==id){segment.heard=id;return}
   segment.cut=true;comeback(record);return
  }
  if(!closing&&!segment.cut&&sceneT-lastReply>=1.15)comeback(record);
  lines.push(record);if(lines.length>5)lines.shift();
  story=record;
  if(who)history.set(who,story);
  if(!closing)bubble(quote(record))
 }
 // A broken promise or a boast before a loss beats incidental chatter.
 function passLine(){
  if(!lines.length||story?.seat!==party.seat)return;
  const priority=r=>r.id===14&&audience.state.m.throws>r.throws?6:
   r.id===2?5:[0,1,5,7,9,10,11,12,13].includes(r.id)?4:r.id===15?0:r.id===17?2:3;
  story=lines.reduce((best,r)=>priority(r)>=priority(best)?r:best);
  if(director.who())history.set(director.who(),story);
  let id=story.id;
  if(id===13&&(A.i!==1||story.scene!==1))id=7;
  if(id===0&&!story.phrase.includes('loser'))id=7;
  if(id===17)id=18;
  if(audience.spicy){
   if([0,1,7,10,11,12].includes(id))id=20;
   else if(id===2)id=21;
   else if(id===3&&audience.state.m.throws)id=22
  }
  if(story.repeats>1&&id<20&&id!==2)id=16;
  return ['relay',id]
 }
 function status(title,hot=false){
  $('micName').textContent=title;
  button.setAttribute('aria-pressed',String(enabled));
  button.classList.toggle('listening',hot);
  button.setAttribute('aria-label',enabled?'Turn off open mic':'Open mic for all players. Browser may process speech online. Quotes are repeated at handoff.')
 }
 function disconnect(){
  clearTimeout(retry);retry=0;
  const old=live;live=null;
  if(old){
   clearTimeout(old.timer);
   try{old.rec.abort()}catch{}
   old.finish?.()
  }
 }
 // Only an already started segment can finish after the buzzer.
 // Stop capture now and bound the wait for the service's final wording.
 function seal(done){
  const s=live;
  clearBubble();
  if(!s?.segments.size||!s.rec.stop){cancel();done();return}
  clearTimeout(s.timer);s.finish=done;
  s.timer=setTimeout(disconnect,600);
  try{s.rec.stop()}catch{disconnect()}
 }
 function close(){
  if(!typing)return;
  typing=false;bar.hidden=true;input.blur();input.value='';label.textContent='';last=0
 }
 function cancel(){disconnect();close();clearBubble()}
 function off(){enabled=false;failures=0;cancel();status('Mic')}
 function change(){cancel();story=null;lines=[];lastReply=-Infinity}
 function reset(){change();history=new WeakMap()}
 function fallback(message){
  const auto=!live?.started&&!failures;
  off();
  if(!canPlay())return;
  if(!auto||finger){bubble(message+' · Tap Mic to retry',3300);return}
  typing=true;bar.hidden=false;label.textContent=message+' · Dictate or type';
  input.focus({preventScroll:true})
 }
 function retryLater(s,reason){
  if(live!==s)return;
  const quiet=s.started&&performance.now()-s.started>2300;
  disconnect();
  if(!enabled||!canPlay())return;
  failures=quiet&&reason!=='network'?0:failures+1;
  if(failures>3){failures=0;fallback('Speech offline');return}
  status('Wait');
  retry=setTimeout(()=>{retry=0;sync()},quiet?200:350*failures)
 }
 function listen(){
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Speech){fallback('Speech unavailable');return}
  status('Wait');
  const s=live={seat:party.seat,segments:new Map(),finals:0};
  const current=()=>live===s&&enabled&&party.seat===s.seat;
  try{
   const rec=s.rec=new Speech();
   rec.lang='en-US';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;
   s.timer=setTimeout(()=>{if(current())fallback('Speech unavailable')},11500);
   rec.onstart=()=>{
    if(!current()||s.finish)return;
    clearTimeout(s.timer);s.started=performance.now();status('On',true)
   };
   rec.onspeechstart=()=>{if(current())status('Live',true)};
   rec.onspeechend=()=>{if(current())status('On',true)};
   rec.onresult=e=>{
    if(!current()||(!s.finish&&!canPlay()))return;
    failures=0;
    // Continuous mode includes old final results and replaces partials.
    // Address each by its result index, so a correction never fires twice.
    for(let j=max(s.finals,e.resultIndex||0);j<e.results.length;j++){
     const hit=e.results[j],text=hit[0]?.transcript?.trim()||'';
     if(s.finish&&(!hit.isFinal||!s.segments.has(j)))continue;
     const segment=s.segments.get(j)||{};
     if(hit.isFinal){s.finals=j+1;s.segments.delete(j)}
     else s.segments.set(j,segment);
     if(!text||clicks.isEcho(text))continue;
     receive(text,hit.isFinal,segment,!!s.finish)
    }
    for(const j of s.segments.keys())if(j>=e.results.length)s.segments.delete(j);
    if(s.finish&&!s.segments.size)disconnect()
   };
   rec.onerror=e=>{
    if(!current())return;
    if(s.finish){disconnect();return}
    if(['no-speech','network','aborted'].includes(e.error)){retryLater(s,e.error);return}
    fallback(({'not-allowed':'Mic blocked','service-not-allowed':'Speech unavailable','audio-capture':'No mic'})[e.error]||'Speech unavailable')
   };
   rec.onend=()=>{if(current()){if(s.finish)disconnect();else retryLater(s,'end')}};
   rec.start()
  }catch{fallback('Speech unavailable')}
 }
 function sync(){
  const hide=!canPlay();
  if(button.hidden!==hide)button.hidden=hide;
  if(hide){if(!live?.finish&&(live||retry||typing))cancel();return}
  if(enabled&&!live&&!retry)listen()
 }
 function init(){
  status('Mic');
  button.onclick=()=>{
   if(enabled||typing){off();return}
   if(!canPlay())return;
   clicks.prepareTalk();enabled=true;failures=0;button.blur();sync();
   if(enabled)bubble('Open mic · Your words can be quoted',2200)
  };
  $('endMic').onclick=off;
  bar.onsubmit=e=>{
   e.preventDefault();const words=input.value.trim();
   if(words&&typing){close();receive(words,true,{})}
  };
  addEventListener('pagehide',()=>{off();reset()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
 }
 return {init,reset,cancel,change,sync,seal,passLine,recall,parse,
  get enabled(){return enabled},get typing(){return typing},get caption(){return quote(story)}}
})();


// The fourth wall is a two-way gesture. Each named seat owns its own history.
const audience=(()=>{
 let spicy=false,book=new WeakMap(),solo={},seat=null,s;
 const voices={
  idle:[0,1],poke:[2,2],again:[3,2],stare:[11,0],wait:[24,21],camera:[12,0],
  dare:[5,4],shake:[4,3],hold:[7,5],throw:[8,6],panic:[27,7],merciful:[18,20],
  back:[26,17],rough:[14,16],known:[13,15],saved:[20,13],thanks:[15,14],
  win:[17,12],bluff:[16,11],miss:[6,9],bold:[22,21],lost:[25,1],witness:[9,10],
  hint:[1,1],head:[2,2],calm:[3,4],warn:[10,5],help:[20,9],relief:[11,10],
  cheer:[7,7],care:[13,15],watch:[14,16],remember:[15,13],caught:[17,12],
  hush:[21,17],more:[8,8],dareHint:[4,3],oops:[6,11],union:[19,6],laugh:[18,14]
 };
 const alarm=new Set(['hit','throw','danger','lift','sling']);
 const valid=()=>A?.hands&&!watch&&!nav&&!director.open&&!party.waiting&&A.finish===null&&!rush.turn?.done&&!flair.replaying;
 const row=(kind,ally=false)=>[ally?(spicy?'hotAlly':'ally'):(spicy?'hot':'heckle'),voices[kind][+spicy]];
 function anonymous(){
  if(solo.seat!==party.seat)solo={seat:party.seat};return solo
 }
 function reset(){
  backchat.reset();book=new WeakMap();solo={};seat=null
 }
 function mount(){
  if(!A.hands||watch){s=null;return}
  const who=party.active()?director.who():null;
  const key=who||(party.active()?anonymous():solo);
  if(!book.has(key))book.set(key,{throws:0,kindness:0,bluffs:0,greetings:0,visits:0});
  const m=book.get(key);
  const people=A.cast.map((f,i)=>f.person?i:-1).filter(i=>i>=0);
  const lead=A.i===1?0:people[(A.i+A.round)%people.length]??0;
  const helper=people.find(j=>j!==lead)??(lead+1)%A.cast.length;
  const returning=!!who&&seat!==who&&m.visits>0;
  s={m,lead,helper,returning,talk:null,queue:null,after:-1,alert:null,
    focus:null,track:null,hands:0,offered:false,answered:false,taps:0,ready:false,
    first:A.t,idle:0,source:'',last:-10,misses:0,events:[],held:null};
  seat=key;m.visits++;
  A.cast.forEach((f,j)=>{
   f.attitude={j,role:j===lead?'foil':j===helper?'ally':'witness',x:0,y:0,yaw:0,look:0,weight:0,pose:0,mood:null,observed:'idle'}
  })
 }
 function mode(on){
  hecklers.clear();backchat.cancel();spicy=on;
  for(const id of ['pepper','heatBtn']){
   const b=$(id);if(!b)continue;
   b.setAttribute('aria-pressed',String(on));
   b.setAttribute('aria-label','Spicy mode, adult language, '+(on?'on':'off'))
  }
  $('pepper').querySelector('span').innerHTML=on?'Spicy<small>Strong language</small>':'Clean<small>All ages</small>';
  $('heatBtn').textContent=on?'Spicy':'Clean';
  if(s){s.queue=null;s.talk=null}
  clicks.stopSpeech();clicks.language(on)
 }
 function mark(kind,j=s.lead){
  s.events.push([+A.t.toFixed(2),kind,j]);if(s.events.length>24)s.events.shift()
 }
 function ask(kind,ally=false,j=null,rank=2,lag=.02,ttl=1.5){
  if(!s||!valid()||s.queue&&s.queue.rank>rank)return;
  const actor=j??(ally?s.helper:s.lead);
  s.queue={kind,ally,j:actor,rank,due:A.t+lag,expires:A.t+lag+ttl}
 }
 function speak(){
  const q=s.queue,t=A.t;
  if(!q||t<q.due)return;
  if(t>q.expires||A.step>=A.steps.length||rush.on()&&rush.run&&rush.turn.left<1.5){s.queue=null;return}
  if(hecklers.active||t<s.after||clicks.remaining()>.085||rush.on()&&rush.run&&!rush.turn.hint&&rush.turn.call<t+.35&&!A.trouble)return;
  const [key,id]=row(q.kind,q.ally),f=A.cast[q.j];
  if(!f){s.queue=null;return}
  const event=/throw|panic|shake|hold|rough|union/.test(q.kind)?'toss':/miss|oops|bluff|laugh|witness/.test(q.kind)?'miss':/lost|wait|dare|hint/.test(q.kind)?'rush':/saved|thanks|cheer|relief|merciful/.test(q.kind)?'nice':'idle';
  const span=hecklers.say(event,q.ally,.022,[key,id]);
  s.talk={...q,bank:key,id,start:t,end:t+span};
  s.after=t+span+.38;s.queue=null;
  f.talk=t;f.end=t+span;mark('say '+key+' '+q.kind,q.j);
  if(rush.run)rush.turn.call=max(rush.turn.call,t+span+.15)
 }
 function react(kind,focus=-1,duration=1.12){
  if(!s||!valid())return;
  s.alert={kind,focus,start:A.t,end:A.t+duration};mark(kind,focus)
 }
 function retort(row,id,returning=false){
  if(!s||!valid())return;
  const gentle=id===3||id===4||id===6||id===14;
  const ally=row[0]==='relay';
  const j=ally?s.helper:s.lead,t=A.t;
  s.queue=null;s.ready=true;s.at=t;s.last=t;s.focus=null;
  const kind=returning?'remembered':gentle?'peace':id===12?'hush':id===2||id===7?'challenge':'insult';
  hecklers.clear();
  if(!returning){
   if(id===2||id===7){s.offered=true;s.challenge=t;s.hinted=false}
   if(id===6&&rush.run){rush.turn.hint=0}
  }
  const span=id===6?clicks.booth(...row,.065,1.13,.97)+.07:hecklers.say(gentle?'nice':returning||id===15?'idle':'challenge',ally,.065,row)+.07;
  s.talk={kind,ally,j,bank:row[0],id:row[1],start:t,end:t+span};
  s.after=t+span+.25;
  if(rush.run)rush.turn.call=t+span+.14;
  Object.assign(A.cast[j],{talk:t,end:t+span});
  react(kind,j,span);
  s.talk.mood=returning?'smirk':gentle?'smile':id===12?'dry':id===2||id===7?'smirk':[0,1,10,11,13].includes(id)?'rage':'wow';
  mark('say '+row[0]+' '+row[1],j)
 }

 function offer(why){
  if(!s||!valid()||s.offered||A.trouble||A.step>=A.steps.length)return false;
  s.offered=true;s.challenge=A.t;react('dare',s.lead,1.65);
  const cam=profile==='head'&&tracking;
  const shake=why==='lift'&&s.held>=0;
  ask(cam?'head':shake?'shake':'dare',cam,shake&&!cam?s.held:null,4,0,2.3);
  return true
 }
 function answer(){
  if(!valid()||s.answered||A.trouble||A.step>=A.steps.length||!s.offered)return;
  s.answered=true;s.m.bluffs++;s.queue=null;react('bluff',s.lead,1.6);
  if(rush.on()&&rush.run){
   rush.turn.left+=2;
   flair.bluff()
  }
  A.company.fx('ratchet',0,.68,1.2);
  A.company.fx('ding',0,.76,1.24,.12);
  const take=s.m.bluffs%4;
  ask(['more','bluff','cheer','win'][take],take%2===0,null,6,0,2.4)
 }
 function track(x,y,source,down=false){
  if(!valid())return;
  if(!s)mount();
  if(!Number.isFinite(x+y))return;
  const t=A.t,dx=cl(x/W,0,1),dy=cl(y/H,0,1),p=s.track;
  s.focus={x:dx,y:dy,until:t+.74};s.source=source;s.last=t;
  if(down||!p||p.source!==source||t-p.time>1.05&&p.dir!==0){
   s.track={source,x:dx,time:t,dir:0,count:0};return
  }
  if(source==='mouse')return;
  const sign=Math.sign(dx-p.x);
  const threshold=source==='touch'?cl(28/W,.045,.115):.17;
  if(abs(dx-p.x)<threshold)return;
  if(sign!==p.dir){
   if(p.dir&&t-p.time>.038)p.count++;
   p.dir=sign;p.time=t;
   if(p.count===1&&source==='touch'&&(s.held!=null||finger?.grab))offer(s.held!=null&&s.held>=0?'lift':'wait');
   if(p.count>=2&&s.offered&&(source!=='touch'||finger?.grab||finger?.physical?.active||finger?.alt?.moving))answer()
  }
  p.x=dx
 }
 function down(x,y){
  track(x,y,'touch',true);
  if(!valid())return;
  s.hands++;s.at=A.t;
  if(s.hands===1&&s.m.throws>s.m.kindness)react('wary',s.lead,.75)
 }
 function poke(j){
  if(!s||!valid())return;
  s.taps++;s.m.greetings++;
  react('poke',j);
  if(s.taps>1)ask(s.taps%2?'watch':'again',s.taps%2===1,s.taps%2?null:j,3,.15);
  else if(s.m.greetings>1)ask('poke',false,j,2,.29)
 }
 function lift(j){
  if(!s||!valid())return;
  s.held=j;s.liftAt=A.t;
  if(j>=0){
   react('lift',j,1.4);
   ask(s.m.throws?'care':'hold',!!s.m.throws,s.m.throws?(j===s.helper?s.lead:s.helper):j,3,.29)
  }
 }
 function release(j,v){
  if(!s||!valid())return;
  s.held=null;
  if(j<0){if(v>9)react('sling');return}
  if(v>3){
   s.m.throws++;react('throw',j,1.58);
   const witness=j===s.lead?s.helper:s.lead;
   const beat=s.m.throws%4;
   if(beat===1)ask('throw',false,j,5,.08,2);
   else if(beat===2)ask('union',true,witness,5,.08,2);
   else ask(beat?'panic':'warn',!beat,witness,5,.08,2)
  }else if(v<1.4&&A.t-s.liftAt>.55){
   s.m.kindness++;react('gentle',j);
   ask('merciful',false,j,4,.12,1.82)
  }
 }
 function incident(j){
  if(!s||!valid())return;
  s.victim=j;s.held=null;react('danger',j,2);
  ask('help',true,j===s.helper?s.lead:s.helper,5,.52,1.22)
 }
 function rescue(){
  if(!s||!valid())return;
  const victim=s.victim??s.alert?.focus;
  s.m.kindness++;react('gentle',victim??s.lead,1.65);
  if(s.m.kindness%3===0)ask('relief',true,null,6,.16,2);
  else ask(s.m.kindness%2?'saved':'thanks',false,victim>=0?victim:s.lead,6,.16,2)
 }
 function event(kind,j){
  if(!s||!valid())return;
  const actor=stage.physics?.crew[j]?.voice??-1;
  if(kind==='caught'){react('catch',actor);ask('caught',true,null,4)}
  if(kind==='hits'){react('hit',actor);if(s.m.throws)ask('oops',true,null,3);else ask('witness',false,null,3)}
  if(kind==='returns'||kind==='steals')react('wary',actor);
  if(kind==='duck'&&A.t-(s.alert?.start??-2)>.08)react('sling',actor);
  if(kind==='returns')ask(s.m.throws>1?'laugh':'hush',true,null,4);
  if(kind==='steals')ask('bold',false,null,3)
 }
 function miss(){
  if(!s||!valid())return false;
  s.misses++;react('miss');
  if(offer('miss'))return true;
  if(s.misses===2&&s.answered){ask('miss',false,null,3);return true}
  return false
 }
 function step(){
  if(!valid()||!s)return;
  if(s.queue?.kind!=='bluff'&&s.queue?.kind!=='cheer')s.queue=null;s.at=A.t;
  react('win',s.helper,.82)
 }
 function tick(){
  if(!valid())return;
  if(!s)mount();
  const t=A.t;
  if(A.step===A.steps.length)return;
  if(!s.ready&&t>(s.returning ? .005 : .26)){
   s.ready=true;
   if(s.returning){
    const prior=backchat.recall();
    if(prior){retort(prior,-1,true);return}
    const m=s.m;
    const greet=m.throws>m.kindness?'rough':m.kindness?'remember':m.greetings?'known':'back';
    react(greet==='rough'?'wary':'welcome');
    ask(greet,greet==='remember',null,3,.18,3.35)
   }
  }
  if(finger&&s.focus)s.focus.until=t+.72;
  const camera=!finger&&profile!=='touch'&&profile!=='tilt'&&tracking&&armed&&performance.now()>manual;
  if(camera){
   if(!s.seenCam){s.seenCam=true;ask('camera',false,null,2,.15,2.2)}
   track(.5*W+W*raw/12,H*(.44+.16*leanY),profile==='head'?'head':'hand')
  }
  if(!A.trouble){
   const slow=rush.on()&&rush.run&&t-rush.turn.at>2.85&&!rush.turn.bad;
   if(s.held!=null&&t-s.liftAt>1.22)offer(s.held>=0?'lift':'wait');
   else if(slow||A.held&&t-(s.at??s.first)>1.25)offer('wait');
   if(s.offered&&!s.answered&&!s.hinted&&t-s.challenge>1.88){
    s.hinted=true;ask(camera&&profile==='head'?'head':s.m.bluffs?'dareHint':'hint',true,null,4,.04,1.6)
   }
   if(t-s.last>1.3&&s.misses===2&&!s.coached&&rush.run&&rush.turn.left>3.5){
    s.coached=true;ask('calm',true,null,1)
   }
   if(!s.idle&&!finger&&!camera&&t>4.4&&t-s.last>3&&!rush.run){
    s.idle=1;react('stare',s.lead);ask(A.i===1?'stare':'idle')
   }else if(s.idle===1&&!rush.run&&!finger&&!camera&&t>15&&t-s.last>9){
    s.idle=2;react('stare',s.helper);ask(s.hands?'lost':'wait')
   }
  }
  speak()
 }
 function look(){
  if(!s||!valid())return;
  const t=A.t,alert=s.alert,talk=s.talk?.end>t?s.talk:null;
  const target=s.focus?.until>t?s.focus:null;
  const danger=A.trouble;
  A.cast.forEach((f,j)=>{
   const r=f.attitude;
   if(!r)return;
   const onAir=talk?.j===j;
   const action=alert&&t>alert.start+(j===alert.focus?0:.055+.035*(j%4))&&t<alert.end?alert.kind:null;
   const involved=alert?.focus===j;
   const recoil=action&&alarm.has(action);
   const foil=r.role==='foil',nice=r.role==='ally';
   const rough=s.m.throws>s.m.kindness;
   const hold=j===s.held;
   const heed=target||action||talk||hold;
   r.observed=action||(talk?'speech':target?s.source:'idle');
   r.weight+=cl((heed?1:0)-r.weight,-STEP*3.4,STEP*9);
   const x=f.screenX??.5,y=f.screenY??.5;
   // Follow the intruding hand, then look at the victim, then look out
   // at the person holding the device. Reaction latency differs by actor.
   const witness=(recoil||action==='gentle')&&!involved&&t-alert.start<.69?A.cast[alert.focus]:null;
   const glanceOut=onAir||(!target&&!witness)||(recoil&&t-alert.start>.69);
   const gaze=glanceOut?.5:(witness?.screenX??target?.x??.5);
   const side=cl((gaze-x)*3,-1,1);
   r.look=onAir?0:round(side*1.4);
   const bend=cl((onAir?0:(target?.y??.45)-y)*65,-14,14);
   r.yaw+=cl((onAir?0:side*30)-r.yaw,-STEP*195,STEP*195);
   r.y+=cl(bend-r.y,-STEP*95,STEP*95);
   r.pose=onAir?1:recoil||danger?-.84:action==='bluff'?1:target&&rough?-.38:0;
   r.mood=hold?'panic':danger?involved?'panic':'wow':recoil?involved?'hurt':rough&&foil?'rage':'wow':
    action==='gentle'?involved?'smile':'smirk':action==='bluff'?foil?'wow':'laugh':
    action==='win'||action==='catch'||action==='welcome'?'win':
    action==='poke'||action==='wary'||action==='miss'||action==='dare'?nice?'wow':foil||involved?'rage':'dry':
    onAir?nice?'smile':'smirk':target?rough?'dry':nice?'smile':foil?'smirk':'wow':null;
   if(talk?.mood&&!hold&&!danger&&!recoil){
    r.mood=onAir?talk.mood:talk.kind==='peace'?'smile':talk.kind==='insult'?'wow':nice?'laugh':'dry';
    if(!onAir)r.look=round(cl(((A.cast[talk.j]?.screenX??.5)-x)*4,-1,1));
    if(onAir)r.pose=talk.kind==='hush'?-.46:talk.kind==='peace'?.35:1
   }
  })
 }
 // One catch attempt in a close call is a matter of trust. A wildly fast
 // throw still makes everyone duck. History never decides a puzzle result.
 function willing(f){
  if(!s||!valid())return 0;
  const balance=s.m.kindness-s.m.throws;
  return balance>=1?1:balance<=-2&&f.voice!==s.helper?-1:0
 }
 function verdict(reason,heat){
  if(!spicy)return;
  const options=reason==='toss'?['hot',7]:reason==='crab'?['hotAlly',11]:reason==='close'?['hot',8]:reason==='time'?['hot',1]:['hot',9];
  const pool=[['hotAlly',14],['hotAlly',12],['hot',10],['hot',18],['hot',19]];
  if(!heat)return options;
  const candidate=pool[(party.seat+heat)%pool.length];
  if(reason==='toss'&&heat===1)return ['hotAlly',6];
  if(reason==='time'&&heat===1)return ['hot',8];
  return candidate
 }
 return {react,retort,mode,willing,reset,mount,tick,look,down,track,lift,release,poke,incident,rescue,event,miss,step,verdict,row,
  get state(){return s},get spicy(){return spicy},get talking(){return !!s&&A.t<s.talk?.end&&valid()}}
})();

const director=(()=>{
 const colors=['#ffca34','#51f6d2','#ff9eeb','#85caff','#ff9275'];
 const gate=$('casting'),movie=$('intro'),input=$('nick'),chips=$('names');
 let people=[],open=false,rolling=false,used=[],serial=0,utterance,session=0,alarm;
 const who=(step=0)=>people[(party.seat-1+step)%people.length];
 // The local voice reads the player's words, then the recorded witness
 // gets the last word. Release on completion, error or a bounded timeout.
 function quoteCall(text,done){
  if(!text||!clicks.audible||document.hidden)return false;
  try{
   const synth=window.speechSynthesis;
   const v=synth?.getVoices().find(v=>v.localService&&v.lang.startsWith('en'));
   if(!v)return false;
   quiet();
   const u=utterance=new SpeechSynthesisUtterance(text);
   u.voice=v;u.lang=v.lang;u.pitch=1.33;u.rate=1.23;u.volume=.98;
   const release=()=>{
    if(utterance!==u)return;
    clearTimeout(alarm);utterance=null;done()
   };
   u.onend=u.onerror=release;
   alarm=setTimeout(()=>{if(utterance===u){release();synth.cancel()}},5000);
   synth.speak(u);return true
  }catch{quiet();return false}
 }
 function nameCall(p){
  if(!p||!clicks.audible||document.hidden)return 0;
  try{
   const synth=window.speechSynthesis;
   if(!synth)return 0;
   const voices=synth.getVoices().filter(v=>v.localService);
   const voice=voices.find(v=>v.lang.startsWith('en')&&v.default)||voices.find(v=>v.lang.startsWith('en'))||voices[0];
   if(!voice)return 0;
   quiet();
   const u=utterance=new SpeechSynthesisUtterance(p.name+'!');
   u.voice=voice;u.lang=voice.lang;u.rate=1.13;u.pitch=1.12;u.volume=.91;
   u.onend=u.onerror=()=>{if(utterance===u)utterance=null};
   synth.speak(u);
   const d=cl(.55+p.name.length*.058,.73,1.5);
   alarm=setTimeout(()=>{if(utterance===u)quiet()},d*1000);
   return d
  }catch{return 0}
 }
 function quiet(){
  clearTimeout(alarm);
  if(utterance){utterance=null;window.speechSynthesis?.cancel()}
 }
 function render(){
  chips.replaceChildren();
  people.forEach((p,j)=>{
   const b=document.createElement('button');b.type='button';
   b.textContent=p.name+'  ×';b.ariaLabel='Remove '+p.name;b.style.backgroundColor=colors[j%colors.length];
   b.onclick=()=>{people.splice(j,1);render()};chips.append(b)
  });
  chips.scrollTop=chips.scrollHeight;
  input.placeholder=people.length?'Next name':'Player names (optional)'
 }
 function add(){
  for(const raw of input.value.split(/[,;\n]+/)){
   const name=Array.from(raw.trim().replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ')).slice(0,16).join('');
   if(!name)continue;
   let label=name,n=1;
   while(people.some(p=>p.name.toLowerCase()===label.toLowerCase()))label=name+' '+(++n);
   people.push({name:label,losses:0,best:0,last:null,repeats:0})
  }
  input.value='';render()
 }
 function show(){
  hecklers.clear();open=true;gate.hidden=false;nav=false;clicks.stop();clearGrip();keys.clear();
  if(opening||profile!=='touch')cancelCam();
  try{window.speechSynthesis?.getVoices()}catch{}
  $('wrap').classList.add('signing');render()
 }
 function finish(){
  if(!open)return;
  session++;movie.pause();rolling=open=false;gate.hidden=true;gate.classList.remove('rolling');
  $('wrap').classList.remove('signing');last=0;resize();
  party.restart();start(A.i);draw(0);
  nameCall(who())
 }
 function play(){
  if(rolling||!open)return;
  add();input.blur();clicks.stop();
  if(gentle.matches){finish();return}
  rolling=true;gate.classList.add('rolling');
  const tag=++session;
  movie.muted=!clicks.audible;movie.src='intro.mp4?v=cast17';
  const skip=()=>{if(tag===session)finish()};
  movie.onended=movie.onerror=skip;
  movie.play().catch(skip);
  setTimeout(()=>{if(tag===session&&!movie.currentTime&&!document.hidden)finish()},5400)
 }
 function init(){
  gate.classList.remove('loading');$('roster').inert=false;
  $('roster').onsubmit=e=>{e.preventDefault();add();input.focus()};
  $('roll').onclick=()=>{add();input.blur();finish()};$('how').onclick=play;$('skip').onclick=finish;
  movie.onclick=finish;
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){quiet();movie.pause()}
   else if(rolling)movie.play().catch(finish)
  });
  const q=new URLSearchParams(location.search);
  if(party.active()&&!q.has('quick'))show()
 }
 function mark(score){if(who())who().best=Math.max(who().best,score)}
 const bank={
  toss:['j22 j23 w18','w19 w20 w22','w21 w23 j24'],
  close:['j25 j27','w24 w25','w26 j26'],
  crab:['j19 j20','j21 w5','w10 w11'],
  time:['j16 j15 w12','w13 w14 w15 j18','w16 w17'],
  miss:['j12 j14 w0','w8 w9 j13','w10 w11 w5'],
  ordinary:['w1 j9 j10','w2 w3 w6','w4 j11 w5']
 };
 function roast(turn){
  const player=who(),reason=turn.thrown?'toss':A.step&&A.step===A.steps.length-1?'close':
   A.i===1&&turn.bad?'crab':turn.bad>=3?'miss':turn.left===0?'time':'ordinary';
  if(player){
   player.losses++;
   player.repeats=player.last===reason?player.repeats+1:1;
   player.last=reason
  }
  const losses=player?.losses||party.seat;
  const heat=Math.min(3,losses-1+Math.floor(party.score/5));
  const near=bank[reason][Math.min(heat,2)].split(' ');
  const vicious=['w27','w28','w29','w30','w31','w32','w33','w34','w35'];
  const retry=player&&people.length>1&&player.repeats>1?['j28','j29','w27','w33']:[];
  const group=heat===3?vicious:heat===2&&retry.length?[...retry,...near]:near;
  let fresh=group.filter(v=>!used.includes(v));
  if(!fresh.length)fresh=[...bank.ordinary[Math.min(heat,2)].split(' '),...near,...vicious].filter(v=>!used.includes(v));
  const line=fresh[(serial+Math.floor(serial/3))%Math.max(1,fresh.length)]||group[0];
  used.unshift(line);used.length=Math.min(used.length,12);serial++;
  turn.sceneJoke={reason,heat,line};
  return [line[0]==='w'?'witness':'judge',+line.slice(1)]
 }
 function clear(){people=[];input.value='';used=[];serial=0;quiet()}
 function tag(name,x,y,maxWidth,size,color='#fff'){
  if(!name)return;
  g.save();g.translate(x,y);g.font='900 '+size+'px system-ui';
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#041620';g.lineWidth=5;
  g.strokeText(name,0,0,maxWidth);g.fillStyle=color;g.fillText(name,0,0,maxWidth);g.restore()
 }
 return {init,show,clear,roast,quoteCall,nameCall,who,mark,tag,quiet,
  color:(seat)=>colors[((seat-1)%(people.length||5))%colors.length],
  get open(){return open},get rolling(){return rolling},get players(){return people},
  get leader(){return people.reduce((a,p)=>p.best>(a?.best||0)?p:a,null)}}
})();

// Each turn is one continuous possession. Names cycle in signup order.
const party=(()=>{
 const p=new URLSearchParams(location.search);
 let enabled=p.has('party')||!(p.has('free')||p.has('solo')||p.has('film')||p.has('classic'));
 let seat=1,score=0,record=0,bestSeat=0,waiting=false,at=0,press=null,reminded=false;
 const active=()=>enabled&&rush.on();
 const waitingNow=()=>active()&&waiting;
 const key=()=>director.color(seat);
 function win(){
  const old=record;
  score++;director.mark(score);
  if(score>record){record=score;bestSeat=seat}
  if(score===1)return ['pass',seat%2?8:9];
  if(old>1&&score>old&&score===old+1&&score===turnTarget+1)return ['pass',11];
  if(score===turnTarget&&turnTarget>=3)return ['pass',14];
 }
 let turnTarget=0;
 function park(){
  hecklers.clear();waiting=true;at=sceneT;press=null;reminded=false;
  clearGrip();keys.clear();armed=doing=nod=false;
  if(profile!=='touch'||opening)cancelCam();
  $('wrap').classList.add('passing');
  const line=flair.total&&flair.total===flair.record?(score===turnTarget&&seat%2===0?12:15):[0,2,4,6,1,5,10][(seat-1)%7];
  const nameDelay=director.nameCall(director.who(1));
  if(nameDelay)clicks.booth('pass',seat%2?3:7,nameDelay+.1,1.04,.94);
  else clicks.booth('pass',line,.04,1.04,.94);
  $('set').setAttribute('aria-label','Pass the phone. Next player, tap to start.');
  if(navigator.userActivation?.hasBeenActive&&!gentle.matches)navigator.vibrate?.([32,56,32])
 }
 function release(){
  waiting=false;press=null;
  $('wrap').classList.remove('passing');
  $('set').setAttribute('aria-label','Drag the lit bricks into place or hold an arrow and press Space')
 }
 function next(){
  if(!waitingNow()||sceneT-at<.72)return;
  backchat.change();director.quiet();release();flair.reset();seat++;score=0;turnTarget=record;
  start(nextId(A.i));rush.begin();backchat.sync()
 }
 function down(e){
  if(!waitingNow())return false;
  if(!press&&sceneT-at>=.72&&e.isPrimary!==false&&e.button===0){
   press=[e.pointerId,e.clientX,e.clientY,e.timeStamp];canvas.setPointerCapture(e.pointerId)
  }
  return true
 }
 function move(e){
  if(press?.[0]===e.pointerId&&Math.hypot(e.clientX-press[1],e.clientY-press[2])>=22)press=null
 }
 function up(e){
  if(!waitingNow())return false;
  if(press?.[0]===e.pointerId){
   const [,x,y,t]=press;press=null;
   if(Math.hypot(e.clientX-x,e.clientY-y)<22&&e.timeStamp-t<700)next()
  }
  return true
 }
 function swap(){
  director.clear();audience.reset();release();flair.reset(true);enabled=!enabled;
  if(rush.free)rush.swap();
  $('groupBtn').textContent=enabled?'Solo':'Group';
  watch=false;score=record=bestSeat=turnTarget=0;seat=1;
  rush.newPlayer();start(A.i);if(enabled)director.show()
 }
 function badge(x,y,n,tint,trophy,scale=1){
  g.save();g.translate(x,y);g.scale(scale,scale);
  const width=String(n).length*11+39;
  g.beginPath();g.roundRect(-width/2,-14,width,28,14);
  g.fillStyle='#071927e6';g.fill();g.translate(-width/2+16,0);
  g.fillStyle=g.strokeStyle=tint;g.lineWidth=2;
  if(trophy){
   g.beginPath();g.moveTo(-6,-6);g.lineTo(-9,-6);g.quadraticCurveTo(-9,0,-4,0);g.moveTo(6,-6);g.lineTo(9,-6);g.quadraticCurveTo(9,0,4,0);g.stroke();
   g.beginPath();g.arc(0,-3,6,0,Math.PI);g.fill();g.fillRect(-6,-8,12,5);g.fillRect(-1,2,2,5);g.fillRect(-5,6,10,2)
  }else{
   g.fillRect(-8,-4,16,11);g.fillRect(-6,-7,5,3);g.fillRect(1,-7,5,3);g.fillStyle='#fff8';g.fillRect(-8,-4,16,2)
  }
  g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.font='bold 17px system-ui';g.fillText(n,14,0);
  g.restore()
 }
 function paint(){
  if(!active())return;
  const s=cl(min(W,H)/390,.76,1.17);
  if(!waiting){
   const y=H>W?H*.135:57;
   director.tag(director.who()?.name,W/2,y+30*s,W*.64,17*s,key());
   badge(W/2-49*s,y,flair.total,key(),false,.95*s);
   badge(W/2+49*s,y,flair.record,gold,true,.95*s);return
  }
  const age=sceneT-at;
  if(age>4.6&&!reminded){
   reminded=true;clicks.booth('pass',[7,3,13][(seat-1)%3],0,1.08,.86)
  }
  const f=gentle.matches?.5:cl((age%2.3-.32)/1.32);
  const swing=f*f*(3-2*f),x=110*swing-55;
  g.save();g.fillStyle='rgba(4,15,22,'+(.64*cl(age*6))+')';g.fillRect(0,0,W,H);
  g.translate(W/2,H/2);const fit=min(s,H/340);g.scale(fit,fit);
  director.tag(director.who()?.name,-51,-142,95,15,key());
  director.tag(flair.leader?.name,51,-142,95,15,gold);
  director.tag(director.who(1)?.name,0,150,275,26,director.color(seat+1));
  if(backchat.caption){
   const text=backchat.caption;
   let mid=text.length>34?text.lastIndexOf(' ',Math.ceil(text.length*.58)):-1;
   if(mid>0){
    director.tag(text.slice(0,mid),0,-85,304,14,key());
    director.tag(text.slice(mid+1),0,-69,304,14,key())
   }else director.tag(text,0,-81,290,16,key())
  }
  badge(-56,-111,flair.total,key(),false,1.14);badge(56,-111,flair.record,gold,true,1.14);
  // Two minifigure grips and a travelling handset.
  for(const dir of [-1,1]){
   g.save();g.scale(dir,1);
   g.fillStyle='#ffb517';g.strokeStyle='#16181c';g.lineWidth=4;
   g.beginPath();g.roundRect(93,-12,31,24,6);g.fill();g.stroke();
   g.beginPath();g.roundRect(113,-22,55,44,5);
   g.fillStyle=dir===-1?key():director.color(seat+1);
   g.fill();g.stroke();
   g.beginPath();g.arc(87,0,24,-2.15,2.15);g.strokeStyle='#19191b';g.lineWidth=17;g.stroke();g.strokeStyle='#ffba18';g.lineWidth=10;g.stroke();
   g.restore()
  }
  g.save();g.translate(x,-22*Math.sin(swing*pi));g.rotate((swing-.5)*.29);
  g.beginPath();g.roundRect(-26,-47,52,94,10);g.fillStyle='#071827';g.fill();g.lineWidth=3;g.strokeStyle='#fff';g.stroke();
  g.fillStyle='#40efb8';g.fillRect(-20,-35,40,68);
  g.beginPath();g.moveTo(-11,0);g.lineTo(10,0);g.moveTo(0,-10);g.lineTo(10,0);g.lineTo(0,10);
  g.lineWidth=5;g.strokeStyle='#07232a';g.stroke();
  g.fillStyle='#fff';g.fillRect(-7,38,14,3);g.restore();
  if(age>.72){
   const d=gentle.matches?0:Math.sin(6*age);
   g.beginPath();g.arc(0,103,29+d*2,0,pi*2);g.fillStyle=press?'#fff':'#50fcc0';g.fill();
   g.fillStyle='#08212a';g.beginPath();g.moveTo(-6,91);g.lineTo(12,103);g.lineTo(-6,115);g.fill()
  }
  g.restore()
 }
 function restart(){audience.reset();release();flair.reset(true);score=record=bestSeat=turnTarget=0;seat=1;rush.newPlayer()}
 return {active,restart,win,park,release,down,move,up,swap,paint,next,cancel:()=>press=null,
   get seat(){return seat},get score(){return score},get record(){return record},
   get bestSeat(){return bestSeat},get enabled(){return enabled},get waiting(){return waitingNow()}}
})();

const rush=(()=>{
 const params=new URLSearchParams(location.search);
 let free=params.has('free'),caption=params.has('captions');
 let run=false,level=0,streak=0,cold=0,heat=0,rounds=0,clears=0,misses=0;
 let turn,spokenAt=-1,sequence=0;
 const lastRound=new Map();
 const recent=[],events=[];
 const cues=[null,[["a1",0],["a1",1]],[["a1",2],["a1",3]],[["a1",4],["a1",5]],[["a1",6],["a1",7]],[["a1",8],["a1",9]],[["a1",10],["a1",11]],[["a1",12],["a1",13]],[["a1",14],["a1",15]],[["a1",16],["a1",17]],[["a1",18],["a1",19]],[["a2",0],["a2",1]],[["a2",2],["a2",3],["a2",4]],[["a2",5],["a2",6]],[["a2",7],["a2",8]],[["a2",9],["a2",10],["a2",11]],[["a2",12],["a2",13]],[["a2",14],["a2",15]],[["a2",16],["a2",17]],[["a2",18],["a2",19]],[["a2",20],["a2",21]],[["a3",0],["a3",1]],[["a3",2],["a3",3]],[["a3",4],["a3",5]],[["a3",6],["a3",7]],[["a3",8],["a3",9]],[["a3",10],["a3",11]],[["a3",12],["a3",13]],[["a3",14],["a3",15],["a3",16]],[["a3",17],["a3",18]],[["a3",19],["a3",20]],[["pace",0],["pace",7]],[["pace",1],["pace",6]],[["pace",0],["pace",7]],[["pace",4],["pace",1]],[["pace",1],["pace",7]],[["pace",4],["pace",6]],[["pace",0],["pace",7]],[["pace",1],["pace",6]],[["pace",0],["pace",1]],[["pace",4],["pace",7]],[["b2",0],["b2",1]],[["b2",2],["b2",3]],[["b2",4],["b2",5]],[["b2",6],["b2",7]],[["b2",8],["b2",9]],[["b2",10],["b2",11]],[["b2",12],["b2",13],["b2",14]],[["b2",15],["b2",16]],[["b2",17],["b2",18]],[["b2",19],["b2",20]],[["b3",0],["b3",1]],[["b3",2],["b3",3]],[["b3",4],["b3",5]],[["b3",6],["b3",7]],[["b3",8],["b3",9]],[["b3",10],["b3",11],["b3",12]],[["b3",13],["b3",14],["b3",15]],[["b3",16],["b3",17],["b3",18]],[["b3",19],["b3",20]],[["b3",21],["b3",22]]];
 const on=()=>!!(A?.hands&&!watch&&!free);
 const log=(kind,details)=>{events.push([A.i,+A.t.toFixed(2),kind,details]);if(events.length>48)events.shift()};
 const actor=(j,d,lag)=>{
  const f=A.cast?.[j%A.cast.length];
  if(f){f.talk=A.t+lag;f.end=f.talk+d}
 };
 function voice(row,lag=0){
  const [name,id]=row,aside=name==='relay'||name==='judge'||name==='witness'||name==='hot'||name==='hotAlly',judge=aside||name==='burn'||name==='roast';
  const speed=judge?1.035:name==='pace'?1.12:1.08;
  // Let the live line land when a quick move outruns it. Drop stale
  // instructions on the way into a new action.
  lag=aside?Math.max(lag,.34):Math.max(lag,Math.min(judge?1.65:name==='pass'||name==='stunt'?.84:1.25,clicks.remaining()+.078));
  if(aside)turn.lineAt=lag;
  if(!turn.done&&!judge&&name!=='pace'&&name!=='stunt'&&turn.hint===0&&turn.left<lag+1.15)return 0;
  let d;
  if(judge||turn.done&&turn.won){
   const cue=turn.done?turn.won?'win':turn.thrown?'toss':turn.jolts?'aftershock':turn.bad===0?'timeout':'loss':'miss';
   if(turn.done)turn.lineAt=lag;
   d=hecklers.say(cue,turn.won||name==='hotAlly',lag,[name,id])
  }else d=clicks.booth(name,id,lag,speed,name==='pace'?.62:.84);
  actor(judge?1:A.step,d,lag);spokenAt=A.t+lag+d;log(name,id);
  if(judge){lastRound.set(name[0]+id,rounds);recent.unshift(name[0]+id);recent.length=Math.min(recent.length,12)}
  return d+lag
 }
 function crowd(id,lag=.06, gain=.29){clicks.booth('room',id,lag,.97+.04*(sequence%4),gain)}
 function choose(opts){
  let available=opts.split(' ').filter(s=>!recent.includes(s));
  if(!available.length){
   // If this category has run dry, bring back the oldest eligible line.
   const order=opts.split(' ').sort((a,b)=>recent.indexOf(b)-recent.indexOf(a));
   available=order.slice(0,1)
  }
  if(rounds>=4){
    const oldest=Math.min(...available.map(k=>lastRound.get(k)??-1));
    available=available.filter(k=>(lastRound.get(k)??-1)===oldest)
  }
  const s=available[(++sequence*7+level+misses)%available.length];
  return [s[0]==='r'?'roast':'burn',+s.slice(1)]
 }
 function taunt(final){
  const tier=heat+Math.min(5,party.active()&&director.who()?director.who().losses:Math.floor(rounds/4));
  if(A.i===1&&turn.bad>=2&&!recent.includes('r11'))return ['roast',11];
  if(!final&&turn.bad===2&&!recent.includes('b5')&&tier<5)return ['burn',5];
  if(final&&!turn.bad&&tier<=2)return ['burn',0];
  if(final&&turn.bad>1&&tier<4)return choose('b2 b3 b4 r3');
  if(tier<=1)return !recent.includes('r0')?['roast',0]:choose('r1 r17');
  if(final&&turn.bad>=3&&tier<=5)return choose('r18 r13 b13 b14');
  if(final&&!turn.bad&&tier>3)return choose('b0 b1 b4 b10 b14 b15 b16 b17 b18 b19 b20 b21 b22 b29 r3 r7 r8 r16 r19 r20 r21');
  if(final&&tier>6)return choose('b7 b12 b13 b14 b15 b16 b17 b18 b19 b20 b21 b22 b23 b29 r8 r13 r14 r18 r19 r20 r21');
  if(tier<=3)return choose('r3 r6 r7 r10 r5 b9 b8 r1 r17');
  if(tier<=6)return choose('r8 r13 r18 r19 b7 b13 b12 b10 b11');
  return choose('b12 b13 b14 b15 b16 b17 b18 b19 b20 b21 b22 r20 r21 b29 r7 r8 r18 r19 b11')
 }
 function answer(){
  if(turn.saved&&turn.bad===1)return ['pace',25];
  if(turn.bad)return choose(heat>4?'b26 b6 b29 r22 r23 r24':'r4 r22 r23 r24 b26');
  if(streak===2||streak===3||streak===5||streak%10===0)return ['pace',({2:18,3:19,5:20})[streak]??21];
  if(!rounds)return ['pace',16];
  return choose(streak>3?'b25 b27 r26 r27 r28 r29':'b24 b28 b27 b1 r25 r29')
 }
 function instruct(){
  if(!on()||turn.done||A.step>=A.steps.length)return;
  let cmd=A.trouble?['pace',2]:cues[A.i][A.step];
  if(turn.hint&&turn.hint%2)cmd=['pace',A.trouble?2:A.steps[A.step][4]==='spin'?7:1];
  voice(cmd);turn.hint++;turn.call=A.t+5.2
 }
 function begin(){
  if(!on()||turn.done)return;
  director.quiet();if(!turn.input)cold=0;turn.input=true;turn.wakeTap=false;
  if(!run){turn.first=A.t;run=true;turn.call=audience.talking?audience.state.talk.end+.12:A.t+.02;turn.at=A.t;log('start',level)}
 }
 function reset(){
  if(!on()){run=false}
  const duration=Math.max(5.5,10.5-Math.min(level,14)*.36)+(A.steps?.length===3?2.3:0);
  turn={duration,left:duration,step:A.step||0,bad:0,call:run?.12:Infinity,hint:0,at:0,done:false,input:false,blocked:false,lastTick:0,wait:0,expiry:0};
  spokenAt=-1;
  $('wrap').classList.toggle('rush',on())
 }
 function miss(kind){
  if(!on()||!run||turn.done||turn.left<=.22||A.t<turn.wait||A.step>=A.steps.length)return;
  turn.wait=A.t+.34;turn.bad++;misses++;heat++;streak=0;
  log('miss',kind);turn.at=A.t;
  if(kind==='accident'){turn.call=A.t+1.44;crowd(2,.12,.24);if(turn.bad>=3)turn.out=true;return}
  clicks.play('fx/squeak',-1,.26,.82);clicks.play(2,0,.17,.63,.105);
  if(turn.bad>=3){turn.out=true;return}
  if(audience.miss()){turn.call=A.t+3.25;return}
  if(turn.lastBurn>A.t-1.35||clicks.remaining()>1.7)return;
  turn.lastBurn=A.t;
  const jab=audience.spicy?['hot',turn.bad===2?9:10]:taunt(false);
  if(turn.left>1.95+clicks.remaining()){
   turn.call=A.t+voice(jab,.07)+.37;
   if(heat>=3)crowd(heat>6?1:0,1.13,.23)
  }
 }
 function wrap(win){
  if(turn.done)return;
  hecklers.clear();turn.done=true;turn.won=win;winTime=0;
  if(!win){
    heat+=turn.bad?1:2;misses++;streak=0;
    clicks.play('fx/scratch',-1,.49,.89);
    clicks.play('fx/slam',1,.39,.84,.21);
    crowd(heat>=4?1:2,.27);
    let line=party.active()?director.roast(turn):taunt(true);
    const explicit=audience.verdict(turn.sceneJoke?.reason??(turn.thrown?'toss':!turn.bad?'time':'miss'),turn.sceneJoke?.heat??min(3,turn.bad));
    if(explicit){line=explicit;if(turn.sceneJoke)turn.sceneJoke.line=explicit.join('/')}
    turn.cut=!!turn.bad;
    const loss=turn;
    function verdict(){
     if(turn!==loss)return;
     const retelling=party.active()&&backchat.passLine();
     if(retelling){line=retelling;loss.sceneJoke.line=line.join('/')}
     const punch=()=>{
      if(turn!==loss||loss.delivered)return;
      loss.delivered=true;loss.quoting=false;
      loss.expiry=winTime+voice(line,loss.callName?loss.callName+.12:.16)+.17;
      if(loss.lineAt!=null)loss.lineAt+=winTime
     };
     if(retelling&&backchat.caption){
      loss.quoting=true;loss.expiry=winTime+5.1;
      loss.endQuote=punch;
      const speaker=director.who()?.name;
      const heard=(speaker?speaker+' said, ':'You said, ')+backchat.caption;
      if(!director.quoteCall(heard,punch))punch()
     }else{
      if(party.active()&&director.who())loss.callName=director.nameCall(director.who());
      punch()
     }
    }
    if(party.active()){
     director.quiet();clicks.stopSpeech();
     loss.expiry=5.1;
     backchat.seal(verdict)
    }else verdict()
    if(party.active())$('wrap').classList.add('passing');
    cold=turn.input?0:cold+1;
    A.fail('Time!');
  }else{
    streak=turn.bad?0:streak+1;clears++;
    const normal=party.active()&&party.win();
    const call=audience.spicy&&turn.saved?['hot',13]:audience.spicy&&audience.state?.answered?['hot',12]:flair.winLine!==null?['stunt',flair.winLine]:normal||answer();heat=Math.max(0,heat-(turn.bad?0:1));
    if(streak>=2||!rounds)crowd(3,.02,.25);
    else if(turn.bad)crowd(0,.95,.28);
    turn.expiry=voice(call,.13)+.19;
    // Leave the keep-playing and record calls audible before enter() fades the old set.
    turn.keepCall=true;
    cold=0
  }
  rounds++;level+=win?1:0;log(win?'clear':'out',turn.bad);
  if(cold>=2||party.active()&&!win){run=false;cold=0}
 }
 function tick(dt,fire,was){
  if(!on()||turn.done||A.finish!==null)return;
  if(!run){if(!fire&&!A.held&&!A.trouble)return;begin()}
  if(fire||A.held){turn.input=true;cold=0}
  if(A.step!==turn.step){
   flair.snap();
   turn.step=A.step;turn.at=A.t;turn.call=A.t+.23;turn.hint=0;
   if(A.step===A.steps.length){wrap(true);return}
   log('snap',A.step);
   clicks.play('fx/ding',0,.34,1+.12*A.step,.065);
   turn.left=Math.max(turn.left,1.8)
  }else if(fire&&was&&!A.trouble){if(!turn.wakeTap)miss('release');turn.wakeTap=false}
  if(!!A.trouble!==turn.blocked){
   turn.blocked=!!A.trouble;turn.hint=0;turn.at=A.t;
   if(A.trouble){flair.find();miss('accident')}
   else{flair.save();turn.saved=true;turn.call=A.t+.4;turn.left=Math.max(turn.left,2.3)}
  }
  turn.left=Math.max(0,turn.left-dt);
  if(turn.out||turn.left<=0){wrap(false);return}
  const n=Math.ceil(turn.left);
  if(n<=3&&n!==turn.lastTick){
   turn.lastTick=n;
   clicks.play('fx/click',0,.64,1.35-.17*n);
   clicks.play(4,0,.28,1.58-.22*n,.085);
   if(n===3&&!hecklers.active&&!audience.talking&&spokenAt<A.t&&turn.call>A.t+.9)voice(['pace',14])
  }
  if(!hecklers.active&&!audience.talking&&A.t>=turn.call&&turn.left>1.3&&!finger?.physical?.active){
   if((turn.hint===0||!finger)&&A.t>=spokenAt-.16)instruct()
  }
 }
 function replayMiss(){
  if(party.waiting||!on()||(turn?.sceneJoke&&winTime>.58)||!turn?.cut||gentle.matches||finger||reel.length<6)return;
  const u=winTime/(turn.sceneJoke ? .64 : Math.max(.25,turn.expiry));
  if(u<.065||u>.93)return;
  // Wind back through the real failed take, then play the impact in slow motion.
  const distance=u<.32?(u-.065)/.255:1-(u-.32)/.61;
  const offset=Math.round(Math.min(reel.length-1,24)*distance);
  return reel[Math.max(0,reel.length-1-offset)]
 }
 function swap(){
  free=!free;flair.reset(true);newPlayer();
  $('speedBtn').textContent=free?'Race':'Free play';reset()
 }
 function newPlayer(){
  run=false;cold=streak=level=0;
  heat=0
 }
 return {newPlayer,replayMiss,reset,begin,miss,tick,on,swap,events,get free(){return free},get caption(){return caption},get turn(){return turn},get run(){return run},get streak(){return streak},
  auto:()=>on()&&turn.done,delay:()=>Math.max(.42,turn.expiry-(turn.won&&!turn.keepCall?1.38:0))}
})();


// Draw the gesture on the same two projected points the drag tests use.
// One bright stud leaves the source, travels to the socket and clicks.
function teach(){
 const t=rush.turn;
 if(party.waiting||!rush.on()||playhead!==null||nav||!t)return;
 g.save();
 const live=rush.run&& !t.done;
 const s=cl(Math.min(W,H)/397,.8,1.25),y=H>W?H*.81:H-58;
 if(live||t.done){
  const w=Math.min(174*s,W*.45),n=10,u=w/n,x=(W-w)/2;
  const p=t.done?t.won?1:0:t.left/t.duration;
  const ink=t.done?t.won?'#59ffc2':'#ff5941':t.left<=3?'#ff5941':'#ffcd3e';
  const shake=t.left<3&&live?Math.sin(A.t*15)*1.9:0;
  g.translate(0,shake);
  for(let i=0;i<n;i++){
   const b=x+i*u;
   g.fillStyle='#04101cba';g.fillRect(b+.6,y,u-1.2,9*s);
   const f=cl(p*n-i);
   if(f){
    g.fillStyle=ink;g.fillRect(b+.6,y,(u-1.2)*f,6*s);
    if(f>.58){g.fillRect(b+u*.27,y-3*s,u*.46,3*s);g.fillStyle='#fff9';g.fillRect(b+u*.27,y-3*s,u*.46,1.15*s)}
   }
  }
  g.translate(0,-shake)
  // Three studs pop out one by one as the takes go wrong.
  if(!t.done&&t.bad){
   for(let i=0;i<3;i++){
    const px=W*.5+(i-1)*18*s,py=y+21*s;
    g.beginPath();g.arc(px,py,5*s,0,2*pi);
    g.fillStyle=i<t.bad?'#501c1c':'#fff0c3';g.fill();
    g.lineWidth=1.8;g.strokeStyle='#111b26a8';g.stroke();
    if(i<t.bad){
     g.strokeStyle='#ff6747';g.lineWidth=2.25;
     g.beginPath();g.moveTo(px-3,py-3);g.lineTo(px+3,py+3);g.moveTo(px-3,py+3);g.lineTo(px+3,py-3);g.stroke()
    }
   }
  }
 }
 if(t.done){
  const color=t.won?'#7affbc':'#ff633f';
  g.translate(W/2,y-23*s);g.scale(s,s);g.lineJoin='round';g.lineCap='round';
  g.beginPath();g.moveTo(-10,t.won?0:-9);if(t.won)g.lineTo(-3,7);g.lineTo(10,t.won?-9:9);
  if(!t.won){g.moveTo(10,-9);g.lineTo(-10,9)}
  g.strokeStyle='#17131e';g.lineWidth=9;g.stroke();g.lineWidth=5;g.strokeStyle=color;g.stroke();
  g.restore();return
 }
 g.restore();
 if(!A.trouble&&(!A.available&&!A.held||A.step>=A.steps.length))return;
 const rescue=A.trouble,held=!!finger||A.held;
 const grip=finger?.grab;
 if(finger&&(finger.physical?.active||grip?.toy||finger.alt?.moving))return;
 let a,b;
 if(rescue){
  a=stage.pixel(A.rescue);b=[a[0]+(a[0]<W*.5?1:-1)*Math.min(95,W*.25),a[1]-13]
 }else{
  const plan=grip?.from?grip:stage.plan(A.handles[A.step][0],A.step);
  a=plan.from;b=plan.to;
  if(plan.spin||plan.size<12)b=[a[0]+(a[0]<W*.5?1:-1)*(plan.spin?Math.min(116,W*.28):60),a[1]];
 }
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.max(.01,Math.hypot(dx,dy)),dir=Math.atan2(dy,dx);
 const u=gentle.matches?0:mod((A.t-t.at)/1.99,1),f=cl((u-.19)/.48),v=f*f*(3-2*f);
 const ready=grip?.magnet||finger?.alt?.pull>.52;
 const yellow=rescue?'#ff6943':'#ffd333';
 const ring=(x,y,r,color,w=3)=>{
  g.beginPath();g.arc(x,y,r,0,2*pi);g.lineWidth=w+3;g.strokeStyle='#101923bc';g.stroke();
  g.lineWidth=w;g.strokeStyle=color;g.stroke()
 };
 g.save();g.lineJoin='round';g.lineCap='round';
 if(!held)ring(...a,14*s+2.2*cos(u*2*pi),yellow);
 g.save();g.translate(...a);g.rotate(dir);
 if(len>35&&!ready){
  for(let i=21*s;i<len-13*s;i+=11*s){
   g.beginPath();g.arc(i,0,2.25*s,0,pi*2);g.fillStyle='#fffced';g.strokeStyle='#151922c9';g.lineWidth=2.7;g.stroke();g.fill()
  }
 }
 g.translate(len,0);
 if(len>32||held)ring(0,0,(ready?14:10)*s,ready?green:'#fff',2.5);
 if(!ready&&len>17){
  g.beginPath();g.moveTo(-5*s,-5*s);g.lineTo(1*s,0);g.lineTo(-5*s,5*s);
  g.strokeStyle='#0b1421';g.lineWidth=6;g.stroke();g.strokeStyle='#fff';g.lineWidth=3;g.stroke()
 }
 g.restore();
 if(!held&&(!rush.run||t.bad||A.t-t.at<4||u<.88)){
  const tight=u>.13&&u<.67;
  g.translate(a[0]+v*dx,a[1]+v*dy);
  g.globalAlpha=gentle.matches?.87:Math.min(1,(1-u)*7);
  const mag=s*(tight?.91:1);
  g.scale((b[0]>W*.79?-1:1)*mag,mag);
  g.rotate(-.34);g.translate(0,tight?0:4);
  g.shadowColor='#10233583';g.shadowBlur=5;g.shadowOffsetY=3;
  g.beginPath();g.moveTo(-4,19);g.lineTo(-4,5);g.bezierCurveTo(-4,-1,4,-1,4,5);g.lineTo(4,14);
  for(let j=0;j<3;j++){
   const xx=4+7*j,h=14+j*2;
   g.bezierCurveTo(xx+2,h-4,xx+7,h-3,xx+7,h+2)
  }
  g.lineTo(25,27);g.lineTo(21,35);g.lineTo(3,35);g.lineTo(-11,21);
  g.bezierCurveTo(-14,17,-10,13,-4,19);g.closePath();
  g.fillStyle='#fffdf5';g.fill();g.lineWidth=2.6;g.strokeStyle='#101922';g.stroke();
  g.shadowColor='transparent';g.fillStyle=yellow;g.fillRect(3,34,19,6);g.strokeRect(3,34,19,6);
 }
 g.restore()
}

let dynamics;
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
let contacts=[],outtakes=[],stunts=[],lastBlank=-1;
function stunt(op){
 if(stage.physics){stage.physics.input(op);stunts.push(op)}
}
function catchPart(p){
  p.active=true;stage.removeGhost();drop=returning=null;A.toy=null;
  if(finger.alt?.moving)playTrick([5]);
  stunt([1,p.id,...p.at.toArray()]);
  p.last=p.at;p.time=p.since;p.speed=new THREE.Vector3()
  p.end=[p.x,p.y]
}
function tug(e){
 const p=finger.physical;
 if(!p)return false;
 const [x,y]=pxOf(e),d=Math.hypot(x-p.x,y-p.y),elapsed=min((e.timeStamp-p.since)||0,1000*(A.t-p.press));
 if(!p.active){
  if(d<6)return false;
  if(!p.open&&elapsed<260){finger.physical=null;return false}
  if(!p.open&&d>38&&elapsed<340){finger.physical=null;return false}
  catchPart(p)
 }
 p.end=[x,y];
 if(finger.alt&&!finger.alt.undo)stage.misdirect(finger.alt,x,y,finger.grab);
 const target=stage.physics.target(p,x,y);
 if(target.distanceToSquared(p.last)>.00001){
  const dt=cl(e.timeStamp-p.time,10,130);
  p.speed.lerp(target.clone().sub(p.last).multiplyScalar(1000/dt),.64);
  p.time=e.timeStamp;p.last=target;stunt([2,p.id,...target.toArray()])
 }else if(e.timeStamp-p.time>90)p.speed.setScalar(0);
 return true
}
function toss(p){
 const alt=p.alt,h=p.physical;stage.removeGhost();
 flair.launch(h.person,h.speed.length());
 if(h.person&&h.speed.length()>3&&rush.on())rush.turn.thrown=true;
 stunt([3,h.id,...h.speed.clampLength(0,27).toArray()]);
 if(alt?.hit){
  stunt([4,A.i===1&&h.person?[alt.b]:[...A.pair(alt.side),h.name]]);
  playTrick([2,alt.name,alt.side,...alt.delta])
 }else if(!A.trouble&&h.goal&&Math.hypot(h.end[0]-h.goal.to[0],h.end[1]-h.goal.to[1])<25){
  stunt([4,h.goal.roots]);
  drop={index:h.goal.j,value:1,extra:[0,0,0]}
 }
}

function playTrick(event){
 A.misplay(event);outtakes.push(event)
}
function registerContact(...args){
 A.respond(...args);contacts.push(args)
}
function clearGrip(){
 if(audience.state){audience.state.held=null;audience.state.track=null;audience.state.focus=null}
 if(finger?.physical?.active)stunt([3,0,0,0,0]);
 contacts=[];outtakes=[];
 if(finger?.alt){A.misplay([5]);outtakes.push([5])}
 stage.removeGhost();finger=null;drop=returning=null;driver=0;
 if(A)A.toy=null
}
function lift(e){
 const [x,y]=pxOf(e);
 const g=finger.grab=A.trouble?null:stage.pick(x,y);
 const alt=finger.alt=stage.prank(x,y,g);
 const ph=stage.physics?.pick(x,y);
 if(A.trouble){
  const rescue=ph?.slot.group.parts.some(s=>s.name===A.rescue);
  if(rescue&&!alt)finger.alt={undo:true,x,y};
  if(finger.alt){clicks.play('pin',0,.21,1.04);return}
  if(ph)finger.physical={...ph,since:e.timeStamp,press:A.t,open:true};
  return
 }
 if(ph){
  const open=!!(!g||g.toy||ph.loose&&stage.physics.socket(ph.slot,g.roots));
  finger.physical={...ph,since:e.timeStamp,press:A.t,open};
  const roots=A.handles[A.step];
  if(roots&&stage.physics.socket(ph.slot,roots)){
   const goal=stage.plan(roots[0],A.step);
   if(goal.free){finger.physical.goal=goal;if(ph.loose)stage.echo(goal)}
  }
 }
 if(g&&!g.toy&&stage.physics?.active&&!ph?.loose)stunt([4,g.roots]);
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
 audience.track(...pxOf(e),'touch');
 if(tug(e))return;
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
 if(p.physical?.active){toss(p);return}
 const {grab:g,alt}=p;
 if(alt?.undo){
  if(!(alt.pull>.52))rush.miss("rescue");
  playTrick(alt.pull>.52?[4,alt.pull]:[3,0]);return
 }
 if(alt?.moving){
  stage.removeGhost();drop=returning=null;A.toy=null;
  if(alt.hit)playTrick([2,alt.name,alt.side,...alt.delta]);
  else playTrick([5]);
  return
 }
 if(!g){stage.removeGhost();return}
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
 const ph=finger?.physical;
 if(ph&&!ph.active&&A.t-ph.press>=.32){
  catchPart(ph);
  stunt([2,ph.id,ph.at.x,ph.at.y+.52,ph.at.z+.22]);
  touchSound((ph.x/W-.5)*10,.6,1,1,'pin')
 }
 if(A.trouble){
  if(nod&&!finger){playTrick([4,1]);driver=0}
  return [0,false,false]
 }
 if(finger?.physical?.active||finger?.alt?.moving)return [0,false,false];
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
  if(nod)flair.use();
  return [cl(Math.abs(raw)/4.8),nod,true]
 }
 return [0,false,false]
}
function toyFrame(r){
 if(r){
  A.toy=r[4]||null;
  if(r[5])for(const args of r[5])A.respond(...args);
  if(r[6])for(const op of r[6])A.misplay(op);
  if(r[7])for(const op of r[7])stage.physics?.input(op);
 }
}
function grabTip(){
 if(finger?.physical?.active)return 'Flick to throw · Hold still to drop';
 if(stage.physics?.active)return 'Grab again · Double-tap the sky to rebuild';
 if(finger?.grab?.toy)return 'Drag and flick to throw';
 if(stage.physics&&A.t%10>1.8&&A.t%10<3.6)return 'Hold any piece, then fling it';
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
 if(!(rush.on()&&cue?.startsWith('voice/')&&A.step>0&&!A.trouble&&(+cue.split('/')[1]<60||cue.endsWith('/0.08'))))clicks.hit(...event);
 if(f>=1.7){
  impactWhen=sceneT;impact=min(1,f/3.6);
  if(!watch&&doing&&f>=2.45&&!gentle.matches&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(11)
 }
}
function printFrame(){
 if(++stepNo%4!==0&&A.finish===null)return;
 reel.push({printKeys:stage.prints.map(p=>p.args),step:A.step,trouble:A.trouble,held:A.held,grip:A.grip,debris:stage.physics?.snapshot(),poses:{...A.poses},lights:{...A.lights},t:A.t,thaw:A.thaw,fireVisible:A.fireVisible,toy:A.toy,hits:pending});
 pending=[];
 if(reel.length>300)reel.shift();flair.capture()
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
 if(flair.frame)return {...A,...flair.frame,finish:null}
 if(playhead===null){const shot=rush.replayMiss();return shot?{...A,...shot}:A}
 return {...A,...reel[Math.round(playhead)]}
}
function shove(){
 if(gentle.matches||playhead!==null)return 0;
 const elapsed=sceneT-impactWhen;
 return elapsed>.3?0:impact*.022*Math.sin(21*elapsed)*Math.exp(-elapsed*10)
}

function start(i,r){
 if(party.waiting||party.active()&&A?.finish===false&&$('wrap').classList.contains('passing'))return;
 hecklers.clear();backchat.cancel();
 if(r===undefined)r=watch?Math.max(0,(wins[i]||1)-1):(wins[i]||0)%3;
 reel=[];pending=[];stepNo=0;playhead=null;impact=0;clicks.enter(i);
 clearGrip();stunts=[];lastBlank=-1;A=buildMachine(i,r,touchSound,classic);stage.mount(A);rush.reset();flair.mount();audience.mount();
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
 watch=false;filmIcon();replay=null;rush.reset();audience.mount();
 if(A.finish!==null)start(A.i,A.round);
}
function movie(){
 watch=!watch;
 if(watch)start(A.i);else{filmIcon();replay=null;rush.reset();audience.mount()}
}
function setHand(e){
 const px=e.clientX-canvas.getBoundingClientRect().left;
 raw=stage.aim(px,e.clientY)*5.4;
 manual=performance.now()+1200;armed=doing=true
}
canvas.onpointerdown=e=>{
 if(backchat.typing){backchat.cancel();return}
 if(flair.replaying){flair.skip();return}
 if(finger||nav||!A||party.down(e))return;
 if(party.active()&&A.finish===false)return;
 canvas.setPointerCapture(e.pointerId);
 let after=A.finish!==null,take=watch;
 if(take&&after){watch=false;filmIcon();replay=null}else user();
 finger={id:e.pointerId,x:e.clientX,y:e.clientY,after,take,origin:playhead??(reel.length-1)};
 if(!after){
  rush.begin();
  if(A.hands){audience.down(...pxOf(e));stunt([6]);lift(e);return}
  setHand(e);
  if(!take)clicks.play('pin',raw,.155,A.input==='tap'?1.21:.9)
 }
};
canvas.onpointermove=e=>{
 if(!backchat.typing&&!finger&&e.pointerType==='mouse'&&A?.hands)audience.track(...pxOf(e),'mouse');
 if(party.waiting){party.move(e);return}
 if(finger?.id===e.pointerId)finger.after?wind(e):A.hands?drag(e):setHand(e)
};
canvas.onpointerup=e=>{
 if(party.up(e))return;
 if(finger?.id!==e.pointerId)return;
 if(finger.after)wind(e);else if(A.hands&&(finger.grab||finger.alt||finger.physical))drag(e);
 const p=finger;finger=null;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(p.grab||p.alt||p.physical?.active){
  if(rush.on()&&A.t-rush.turn.first<.4&&Math.hypot(dx,dy)<8)rush.turn.wakeTap=true;
  release(p);return
 }
 if(stage.physics?.active&&!p.after&&Math.hypot(dx,dy)<14){
  if(e.timeStamp-lastBlank<370&&lastBlank>=0){if(A.trouble)playTrick([4,1]);stunt([0]);clicks.play('latch',0,.4,1);lastBlank=-1;return}
  lastBlank=e.timeStamp
 }
 if(A.hands&&!p.after&&abs(dy)<=max(70,abs(dx)*1.6)){
  if(!p.greeted&&!p.take&&!stage.physics?.active&&Math.hypot(dx,dy)<16)clicks.air(p.x/W,p.y/H);
  return
 }
 if(abs(dy)>max(70,abs(dx)*1.6)){start(nextId(A.i,dy<0?1:-1));return}
 if(p.pull){winTime=0;return}
 if(p.after){start(A.finish||rush.auto()?nextId(A.i):A.i);return}
 if(p.take&&abs(dx)+abs(dy)<9){nod=false;return}
 setHand(e);nod=true;
};
canvas.onpointercancel=()=>{party.cancel();clearGrip();armed=nod=false};
function side(which){
 for(const [n,b] of [...document.querySelectorAll('.tab')].entries())b.setAttribute('aria-pressed',n===which);
 for(const b of $('tray').querySelectorAll('[data-i]'))b.hidden=(+b.dataset.i>30?1:0)!==which
}
function toggleTray(force=!nav){
 if(force)backchat.cancel();
 nav=force;$('tray').style.display=nav?'grid':'none';clearGrip();nod=false;
 if(nav){hecklers.clear();side(A.i>30?1:0);clicks.stop()}
 if(nav)for(const b of $('tray').querySelectorAll('[data-i]')){
  const id=+b.dataset.i;b.className=(id===A.i?'here ':'')+(wins[id]?'done':'')
 }
}
function rig(){lens=(lens+1)%3;$('rig').textContent=['Cerebro','Overhead','Dolly'][lens]}
function keydown(e){
 if(backchat.typing){if(e.key==='Escape')backchat.cancel();return}
 if(e.target===$('mic')&&(e.key==='Enter'||e.key===' '))return;
 if(flair.replaying){flair.skip();e.preventDefault();return}
 const k=e.key.toLowerCase();
 if(e.repeat||director.open)return;
 if(party.waiting){e.preventDefault();if(k===' '||k==='enter')party.next();return}
 if(party.active()&&A.finish===false)return;
 if(k==='escape'){if(nav)toggleTray(false);else cancelCam();return}
 if(!A||nav||e.target.tagName==='BUTTON'&&(k==='enter'||k===' '))return;
 if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
 if(k==='arrowup'||k==='arrowdown')start(nextId(A.i,k==='arrowup'?1:-1));
 if(k==='r')start(A.i,A.round);if(k==='c')rig();if(k==='f')movie();
 if(k==='j')jolt.kick();if(k==='h')startCam('head');if(k==='p')startCam('hand');if(k==='0')neutral();
 if([' ','a','d','arrowleft','arrowright','1','2','3'].includes(k)){
  user();if(A.finish!==null){start(A.finish||rush.auto()?nextId(A.i):A.i);return}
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
 if(!party.waiting&&(flair.replaying||!idleCamera||playhead!==null||lastSet!==A||lastTick!==A.t||rush.turn?.cut||lastWidth!==W||lastHeight!==H||lastLens!==lens)){
  stage.show(livePose(),dt,shove());lastSet=A;lastTick=playhead===null?A.t:-1;lastWidth=W;lastHeight=H;lastLens=lens
 }
 g.clearRect(0,0,W,H);
 if(flair.replaying){gauge(false);hecklers.clear();$('goal').textContent=$('action').textContent='';flair.paint();return}
 const sensor=profile!=='touch'&&!watch&&!finger&&manual<performance.now();
 let msg=typeof A.hint==='function'?A.hint():A.hint;
 let tip=watch?'Touch to take over':A.input==='tap'?(A.lanes?'Tap a piece':'Tap to act'):(A.tip||'Drag left or right');
 if(A.hands&&!watch){
  tip=A.trouble?(finger?.alt?.pull>.52?'Let go':'Pull the lit piece free'):finger?.alt?.hit?'Let go!':!finger&&!A.held&&A.accident&&A.t%10>3.5&&A.t%10<7.5?A.accident.tease:grabTip();
 }
 if(A.finish!==null){
  msg=A.result;tip=watch?'':A.finish?'Tap for next · Pull left to replay':'Tap to retry · Pull left to replay';
  if(playhead!==null){msg='';tip=finger?'Release to play':''}
 }else if(sensor){
  if(!tracking||!camReady){
   msg=opening?(stream?'Setting up tracking…':'Allow the front camera to play.'):profile==='tilt'?'Hold the phone steady.':handOn()?'Point with an open hand.':'Look straight ahead to center.';
   tip='Touch to play manually'
  }else if(A.hands){
   const handMode=handOn()&&handLive;
   tip=profile==='tilt'?'Tilt • Dip to set':handMode?'Move sideways • Pinch on green':'Lean sideways • Nod on green'
  }
  else tip=handOn()?'Point · Pinch to act':profile==='tilt'?'Tilt · Dip to act':'Lean · Nod to act'
 }
 if(!A.hands&&(sensor&&tracking||keys.size>0)&&A.finish===null){
  const [x,y]=stage.cursor(cl(raw/5.4,-1,1));
  g.save();g.shadowColor='#0008';g.shadowBlur=3;g.fillStyle=sceneT-lastFire<.15?'#ffd542':'#fff';
  g.beginPath();g.arc(x,y,sceneT-lastFire<.15?6:3.5,0,2*pi);g.fill();g.restore()
 }
 gauge(sensor&&A.finish===null&&!party.waiting&&!nav&&!!A.hands);
 if(rush.on()&&!sensor){
   teach();
   if(!rush.caption){msg='';tip=''}
   else if(rush.turn.done)tip='';
  }
  if(performance.now()<until)msg=flash;
  if(!nav&&playhead===null){party.paint();flair.paint()}
  if(A.finish===false&&party.active()&&!party.waiting&&backchat.caption&&playhead===null){
   msg=backchat.caption;tip=''
  }
  if(party.waiting){msg=rush.caption?'Pass the phone':'';tip=rush.caption?'Next player, tap when ready':''}
 if($('goal').textContent!==msg)$('goal').textContent=msg;
 if($('action').textContent!==tip)$('action').textContent=tip;
}
function frame(ms){
 backchat.sync();
 if(backchat.typing){last=0;requestAnimationFrame(frame);return}
 const dt=last?min(.09,max(0,(ms-last)/1000)):0;last=ms;
 if(!nav&&!document.hidden&&!director.open){
  sceneT+=dt;
  if(flair.replaying){flair.tick(dt);if(flair.replaying){draw(dt);requestAnimationFrame(frame);return}}
  if(party.waiting){draw(dt);requestAnimationFrame(frame);return}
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
    if(rush.turn?.quoting&&winTime>=rush.turn.expiry-.1){director.quiet();rush.turn.endQuote()}
    if(winTime>(watch?1.65:rush.auto()?rush.delay():A.finish?2.7:1.85)){
     if(flair.replay()){draw(dt);requestAnimationFrame(frame);return}
     if(party.active()&&!A.finish){rush.newPlayer();party.park()}
     else if(!party.active()&&!A.finish&&rush.auto()){flair.reset();start(nextId(A.i))}
     else start(A.finish||rush.auto()?nextId(A.i):A.i)
    }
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
      if(stunts.length){row[7]=stunts;stunts=[]}
      else if(replay&&watch&&replay[active.length]?.[7])row[7]=replay[active.length][7];
      active.push(row)
     }
     if(fire)lastFire=sceneT;
     const attempt=A.held||on&&A.available;
     const before=A.step,blocked=!!A.trouble;
     if(A.hands&&!watch){audience.tick();audience.look()}
     advance(A,u,fire,on,extra);stage.physics?.step();
     if(A.hands&&!watch){
      if(before!==A.step)audience.step();
      if(!audience.state?.blocked&&A.trouble){
       const who=A.company.history.slice().reverse().find(h=>h[1]==='mishap');
       audience.incident(who?.[2][0]??0)
      }else if(blocked&&!A.trouble)audience.rescue();
      if(audience.state)audience.state.blocked=!!A.trouble
     }
     rush.tick(STEP,fire,attempt);
     flair.flush();if(fire)driver=0;
     nod=false;bank-=STEP;
     const grain=clicks.travel(A);if(grain)pending.push(grain);printFrame();
     if(A.finish!==null){if(!A.finish&&rush.auto())clearGrip();clicks.end(A.finish);remember()}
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
 for(const [id,title,fn] of [['groupBtn',party.enabled?'Solo':'Group',party.swap],['speedBtn',rush.free?'Race':'Free play',rush.swap],['tiltBtn','Tilt',tilt],['center','Center',neutral],['audioBtn',clicks.label(),()=>{hecklers.clear();director.quiet();clicks.toggle()}],['heatBtn','18+',()=>audience.mode(!audience.spicy)],['mpd','↓ MPD',download],['close','Close',()=>{}]]){
  const b=document.createElement('button');b.id=id;b.textContent=title;b.className='utility';b.onclick=()=>{toggleTray(false);fn()};$('utility').append(b)
 }
 jolt.init();backchat.init();
 $('pepper').onclick=()=>audience.mode(!audience.spicy);audience.mode(false);
 $('job').onclick=()=>toggleTray();$('mode').onclick=()=>startCam('head');$('hand').onclick=()=>startCam('hand');$('rig').onclick=rig;
 $('go').onclick=()=>{if(profile!=='touch')neutral();start(A.i,A.round)};
 $('next').onclick=()=>start(nextId(A.i));$('back').onclick=()=>start(nextId(A.i,-1));$('film').onclick=movie;
 addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe($('wrap'));
 addEventListener('hashchange',()=>{if(party.waiting)return;toggleTray(false);start(route())});
 document.addEventListener('keydown',keydown);document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){hecklers.clear();party.cancel();cancelCam();keys.clear()}});
 addEventListener('pagehide',cancelCam);
 resize();watch=location.search.includes('film');start(route());draw(0);director.init();requestAnimationFrame(frame)
}
async function loadSet(url){
 const res=await fetch(url);if(!res.ok)throw Error('Could not load '+url);
 const buf=await res.arrayBuffer(),z=new Uint8Array(buf);
 return z[0]===31?new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json():JSON.parse(new TextDecoder().decode(buf))
}
async function boot(){
 const engine=import('../highland-exposure/motion-lab/vendor/rapier.es.js').then(async({default:R})=>{await R.init();dynamics=R}).catch(e=>console.warn('Rigid bodies unavailable',e));
 const [packed,parts]=await Promise.all([loadSet('./stage.gz'),loadSet('./parts.gz?v=world3'),engine]);
 if(packed[0].length!==30||packed[1].length!==30||catalog.size!==60||partsPlay.size!==60)throw Error('Incomplete scenes');
 install(packed);stage=createStage(packed,parts);setup()
}
boot().catch(e=>{$('casting').hidden=true;console.error(e);$('goal').textContent='Could not start 3D. Tap to retry.';canvas.onclick=()=>location.reload()});

