'use strict';
const $=s=>document.getElementById(s),cl=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),mix=(a,b,u)=>a+(b-a)*u,mod=(v,n)=>(v%n+n)%n,pi=Math.PI,{sin,cos,abs,floor,round,min,max}=Math;
const games=`Passport control|Pearl Court|stop|Stamp when the paper crosses the red die.|Cleared for the train.|The seal missed. The runner lost time.
Last train|Third Expedition|gate|Depart after the last runner boards.|All aboard.|A passenger missed the train.
Clock shop|Brass Witness|pick|Find the gear with the bent axle.|The wobble is gone.|That gear runs true.
Opening night|Temple of Noon|track|Keep the dancer inside the spotlight.|Her mother saw the bow.|She disappeared into the wings.
Lost property|Chocolate Trail|pick|Follow the wet footprints to a suitcase.|Wet boots inside.|That case is dry.
Bike desk|Silent Garage|pick|Match a rider’s jersey to the bike.|Back on the road.|Wrong team colors.
A place kept|Last Saloon|pick|Deliver the letter to the empty chair.|His place stays set.|Someone else opened it.
Paper route|Paper Wing|track|Keep the letter under the umbrella.|Dry ink. The address survived.|The ink ran.
Baggage transfer|Between the Rules|stop|Stop the cart in the striped bay.|The belt is clear.|The cart blocks the belt.
Packing line|Two Minutes Below|catch|Catch the falling tin in the cart.|No dents.|The tin hit the floor.
One bar left|One Ember Left|pick|Choose the longest message the battery can send.|The whole message arrived.|The last word went missing.
Repair shift|Three Harvests|pick|Find the wheel that stopped turning.|The line runs again.|That one was moving.
Alterations|Twelve-Pearl Cut|stop|Cut on the golden bead.|Two sleeves fit.|The cloth came up short.
Ferry landing|Flood Brothers|catch|Bring the boat under the passenger.|A dry landing.|The passenger waits for another boat.
Lamp test|Falling Keys|pick|Replace the lamp that never lights.|All three keys work.|One lamp is still out.
Night dispatch|Ash Map|memory|Remember which bay lights up.|The freight left on time.|The wrong truck left.
Signal box|Lunar Signal|gate|Release the train when both signals turn green.|The line is clear.|The interlock caught it.
Fly tower|Live Wire|stop|Stop the sign level with the gold bolts.|Both pins seated.|The brackets missed.
Harbor watch|Eye of the Fort|memory|Remember which buoy blinked.|The harbor pilot found the channel.|The launch had to turn back.
Photo finish|Watchmaker’s Year|stop|Shoot when the saddle crosses the line.|A clean finish photo.|The saddle is out of frame.
Freight balance|Gate in the Clouds|balance|Balance the orange load against the blue one.|Both crates stayed put.|One side slipped.
Tracking shot|A Desert Made by Hand|track|Keep the actor in the camera’s light.|A clean take.|She left the frame.
Color proof|Spore Archive|pick|Match the three colors on the top print.|The batch is ready.|The colors are reversed.
Line check|Heartbeat Exchange|pick|Find the pulse in sync with the top lamp.|A live connection.|The rhythms drift apart.
Documentary|Who Filmed the Dig?|track|Keep the cue card in frame as the director moves.|The audience saw who wrote it.|The answer looked spontaneous.
The interview|Seven Seats to Shore|track|Follow the speaker with the microphone.|All three stories were recorded.|A voice went unheard.
Glaze test|Glass Ship|pick|Break the test piece with no gold trim.|The vase survived.|A finished vase broke.
Shared water|Last Cistern|balance|Match the water to both yellow marks.|Both gardens have water.|One tank came up short.
Resale stall|Penny Fair|pick|Pay one coin less than the last buyer.|Another sale is possible.|That breaks the chain.
Tape library|Story Machine|sequence|Watch the lights. Play the pattern back.|The tape unlocks.|The tape stays locked.`.split('\n').map(row=>row.split('|'));
const dist=(x,y)=>abs(x-y),lane=j=>4*(j-1),pos=x=>cl(round(x/4)+1,0,2);
const cycles=[3,2.65,2.35];
function turn(i,r,seed,book={}){
 let [job,dream,type,task,yes,no]=games[i-1],n=seed>>>0;
 const roll=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296),j=floor(roll()*3),sign=roll()<.5?-1:1;
 let a={i,r,seed,job,dream,type,task,yes,no,t:0,j,sign,x:0,aim:0,z:0,dt:0,s:0,finish:null,series:[],index:0,hot:-1,hold:0,edge:0,phase:roll()*6,from:sign*3.7,drift:roll()*3.5-1.75,speed:1+.2*r,target:0,gap:cycles[r],ready:0,wait:0,best:0,hits:0,points:0,elapsed:0,fire:false,live:false};
 a.list=[0,1,2];if(roll()>.5)a.list.reverse();a.list.push(...a.list.splice(0,floor(roll()*3)));
 a.need=a.list[j]+1;
 a.left=1+floor(roll()*3);a.weight=1+floor(roll()*2);a.target=a.left/a.weight;
 if(i===28){a.need=1+floor(roll()*5);a.target=(3-a.need)*1.65;a.x=a.need>3?4:-4}
 if(i===21)a.x=4.75;
 a.late=i===2&&book[1]===false?1.25:0;
 a.open=2.3+roll()*1.7+a.late;
 a.window=2.45-.32*r;
 if(i===18)a.mark=2.3+roll()*3.3;else if(i===1)a.mark=0;else a.mark=roll()*5-2.5;
 if(i===13)a.mark=round(a.mark)+.5;
 if(i===28){a.need=1+floor(roll()*3);a.target=(2-a.need)*2.35}
 a.size=(i===18?.99:1.6)-.18*r;
 for(let k=0;k<r+3;k++){let c=floor(roll()*3);if(c===a.series.at(-1))c=(c+1)%3;a.series.push(c)}
 a.ready=type==='memory'?2.4:type==='sequence'?a.series.length*.85+.25:type==='pick'?1.36:.55;
 a.duration=type==='track'?8:type==='catch'?5.1-r*.5:type==='stop'?a.gap*2+.7:type==='gate'?a.open+a.window:type==='balance'?10:a.ready+(type==='sequence'?14:10);
 return a
}
function motion(a,t){
 const {i,sign,r,phase,drift}=a;
 if(a.type==='stop'){
 let frac=cl((t-.5)/a.gap,0,2),k=1-abs(frac-1);
 return i===18?7*k:sign*(14*k-7)
 }
 if(a.type==='catch')return cl(a.from*(1-t/a.duration)+drift+sign*1.55*sin(3.9*t/a.duration+phase),-4.9,4.9);
 let k=max(0,t-1.1);
 if(i===26)return lane((floor(k/(2.35-r*.25))+a.j)%3);
 return 3.65*sin(k*(.74+.15*r)+phase)+.69*sin(2*k+phase)
}
function finish(a,b){if(a.finish===null){a.finish=!!b;a.s=0}}
function isTimed(a){return a.type==='stop'||a.type==='gate'}
function step(a,dt,inX,fire,armed=true){
 if(a.finish!==null){a.s+=dt;return}
 a.t+=dt;a.dt=dt;a.aim=cl(inX,-5.5,5.5);
 let {i,r,t,type,j}=a,m=motion(a,t);
 a.x=mix(a.x,a.aim,1-Math.exp(-dt*(i===14?6:16)));
 if(type==='stop'){if(fire)finish(a,abs(m-a.mark)<=a.size)}
 else if(type==='gate'){if(fire)finish(a,t>=a.open&&t<=a.duration)}
 else if(type==='catch'){if(t>=a.duration)finish(a,abs(a.x-m)<1.5-.14*r)}
 else if(type==='track'){
  a.inside=abs(a.x-m)<2.08-.19*r;
  if(t>1.15){a.elapsed+=dt;if(a.inside)a.points+=dt}
  if(t>=a.duration)finish(a,a.points/a.elapsed>=.62+r*.055)
 }
 else if(type==='balance'){
  let good=abs(a.x-a.target)<(i===21?.65:.79)-r*.08;
  a.hold=good&&armed?a.hold+dt:max(0,a.hold-dt*3);if(a.hold>.94)finish(a,true)
 }
 else if(t>=a.ready&&armed){
  let k=pos(a.aim),over=abs(a.aim-lane(k))<1.55;
  if(a.hot!==k||!over)a.hold=0;
  a.hot=over?k:-1;
  if(a.edge>0){a.edge-=dt;a.hold=0}
  else{
   if(over)a.hold+=dt;
   if(!(handOn()&&!watch&&!finger&&performance.now()>manual)&&a.hold>=(type==='sequence'?.71:1.03)||fire){
    if(type==='sequence'){
     if(k!==a.series[a.index])finish(a,false);
     else if(++a.index===a.series.length)finish(a,true);
     a.edge=.34;a.hold=0
    }else finish(a,k===j)
   }
  }
 }else{a.hold=0;a.hot=-1}
 if(t>a.duration+.015)finish(a,false)
}
function director(a,dt){
 let p=motion(a,a.t+dt),x=a.type==='balance'?a.target:a.type==='sequence'?lane(a.series[a.index]??1):['pick','memory'].includes(a.type)?lane(a.j):p;
 return [x,a.type==='gate'?a.t>=a.open+.38:a.type==='stop'?abs(p-a.mark)<a.size*.4:false]
}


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
 if(armed&&tracking&&!watch&&!nav&&!settling&&A.finish===null&&A.t>.16&&!finger&&performance.now()>manual){nod=true;aimAt=performance.now()}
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
function promptForCam(){
 if(opening)return stream?'Starting tracking…':'Allow the front camera to play.';
 if(profile==='tilt'&&!tracking)return 'Hold the phone steady.';
 if(!tracking){
  if(handOn())return camReady?'Show your hand again.':'Raise one hand. Point with your index finger.';
  return camReady?'Bring your face back into view.':'Look straight ahead for a moment.'
 }
 if(isTimed(A))return handOn()?'Pinch to act.':profile==='tilt'?'Tilt to act.':'Nod to act.';
 if(['pick','sequence','memory'].includes(A.type))return handOn()?'Point and pinch.':'Lean and hold.';
 return handOn()?'Point to steer.':'Lean to steer.'
}
function previewCam(){
 if(!video||video.readyState<2||opening||tracking&&camReady)return;
 const w=min(125,W*.29),h=w*video.videoHeight/video.videoWidth;
 g.save();g.translate(W/2,H*.44);g.scale(-1,1);g.drawImage(video,-w/2,-h/2,w,h);g.strokeStyle=cream;g.lineWidth=2;g.strokeRect(-w/2,-h/2,w,h);g.restore()
}

function pose(a,n,side,k){
 let {t,s,i,j,x,r,aim,finish:ok}=a,done=ok!==null,d=cl(s*1.4),f=cl(s-.62),p=sin(pi*d),m=motion(a,t),l=+n.slice(1),pick=/^p[0-3]$/.test(n)&&done&&pos(aim)===l&&l<3;
 if(!side)return k===0?[0,0]:[0,.13*sin(sceneT*3+k)+.9*(1-cl(pre*1.9-.17*k))];
 let X=0,Y=0,Z=0,angle=0,light=0,bx=0,by=0;
 if(pick){Y=p*.56;light=.32}
 switch(i){
 case 1:
  if(n==='s1'){Y=2.34*(1-p);X=-1.5}
  if(n==='s0'){Y=2.44;X=-1.66}
  if(n==='seal'){if(!ok||s<.32)return null;X=-1.5+f*8}
  if(['ink','paper'].includes(n))X=m+(ok?f*8:0);
  if(n==='guest'&&ok)X=f*8;
  break;
 case 2:case 17:
  if(n==='train')X=(i===17?-15:0)+(ok?f*28:0);
  if(n==='rider'){if(t>=a.open)return null;X=-8.5+10*cl((t-a.open+3)/3);Y=abs(sin(13*t))*.18}
  if(/^p[0-3]$/.test(n)&&t>=a.open-(1-l)*.96)return null;break;
 case 3:case 12:
  if(/^p[0-3]$/.test(n)){bx=lane(l);by=i===3?4.4:2.2;angle=i===12&&l===j&&!ok?0:2.43*(t+s);if(i===3&&l===j&&!ok)X=.37*sin(t*10)}
  if(n==='prop')X=x;break;
 case 4:if(n==='dancer')X=m;break;
 case 5:if(/^a\d+$/.test(n))X=(lane(j)-4)*l/5;if(pick)Y=d*2.5;break;
 case 6:if(n==='bike')X=ok?f*10:0;break;
 case 7:if(n==='prop')X=x;break;
 case 8:if(n==='prop')X=x;else if(n==='runner'||n==='paper')X=m;break;
 case 9:case 20:if(n==='prop')X=m;break;
 case 10:
  if(n==='prop'){X=x;Z=1.3}
  if(n==='can'){X=m+(ok?0:1.8*d);Y=6.45*(1-cl(t/a.duration)**2)-(ok?0:1.24*d);Z=1.3}break;
 case 11:case 23:case 29:if(pick)Y=1.38*d;break;
 case 13:
  if(n==='prop'){X=m;Z=-1.8*d;Y=.45*(1-p)}
  if(/^a\d+$/.test(n))X=l-5.5<=m?-d:d;break;
 case 14:
  if(n==='prop'){X=x;Z=5*f}
  if(n==='guest'){X=m;let u=cl(t/a.duration);Y=2.5*sin(pi*u);Z=4.5*u+(ok?5*f:0)}break;
 case 15:if(n.startsWith('lamp')&&Number(n.slice(4))===j&&!ok)return null;break;
 case 16:
  if(n==='signal'){if(t>1.85||t<.46)return null;X=lane(j)-4}
  if(n==='prop'){X=x;Z=-f*8}
  if(pick)Y=4*d;break;
 case 18:if(n==='prop')Y=m;break;
 case 19:if(l===j&&t>.46&&t<1.85)light=.8;if(n==='prop')X=x;break;
 case 21:
  if(['fixed','bar','prop'].includes(n)){angle=cl((a.left-cl(x,.35,5.2)*a.weight)*.105,-.32,.32);by=2.5;if(n==='fixed')X=3-a.left;if(n==='prop')X=cl(x,.35,5.2)}
  break;
 case 22:if(n==='runner')X=m;if(n==='prop')X=x;break;
 case 24:if(/^p[0-3]$/.test(n))light=sin((t+s)*[4.1,6.5,8.9][l===3?j:l])>.17?.8:0;break;
 case 25:if(n==='coach')X=m-6.75;break;
 case 26:if(n==='prop')X=x;if(/^p[0-3]$/.test(n)&&lane(l)===m){light=.24;Y=.35}break;
 case 27:if(n==='prop'){X=done?lane(pos(aim)):x;Y=1-p*2.57}if(done&&s>.36&&pick)return null;if(/^a\d+$/.test(n))return null;break;
 case 28:
  if(/^w\d\d$/.test(n)){let h=cl(2-x/2.35,0,4);if(+n[2]>=round(n[1]==='0'?h:4-h))return null}
  if(n==='prop')X=x*.38;break;
 case 30:if(n==='prop'&&ok)Y=f*2;
  if(/^p[0-3]$/.test(n)&&((t%.85<.61&&a.series[floor(t/.85)]===l)||(a.edge>0&&a.series[a.index-1]===l)))light=.92;
  break
 }
 return [X,Y,Z,angle,bx,by,light]
}

function createStage([fantasy,jobs,dat,colors,titles,scripts,legal]){
 const T=THREE,canvas=$('world');
 const cache=new Map(),materials=new Map();
function matrix(a){const [x,y,z,b,c,d,e,f,g,h,j,k]=a.slice(2,14).map(Number);return new T.Matrix4().set(b,c,d,x,e,f,g,y,h,j,k,z,0,0,0,1)}
function part(n){
 if(cache.has(n))return cache.get(n);
 const buckets={};
 function walk(name,m,col){if(name=="stud4.dat"||name=="stud3.dat")return;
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
 let entries=Object.entries(buckets).map(([c,v])=>{let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();g.scale(.997,.997,.997);return [c,g]});
 cache.set(n,entries);return entries
}
function material(id){
 if(!materials.has(id)){
 let [color,alpha]=colors[id]||['#'+id.slice(-6),1];if(id=='0')color='#20232a';
 materials.set(id,new T.MeshStandardMaterial({color,roughness:.35,metalness:['82','142','297','179','134','383','334'].includes(id)?.22:0,side:T.DoubleSide,transparent:alpha<1,opacity:alpha,depthWrite:alpha==1}))
 }return materials.get(id)
}

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,S=(x,a=0,b=1)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)},sin=Math.sin,cos=Math.cos,PI=Math.PI,V=T.Vector3;
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:true})}catch(e){$('goal').textContent='Open in a browser with WebGL enabled.';throw e}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.5,140),key=new T.DirectionalLight(0xffebc4,2.36),fill=new T.HemisphereLight(0xfff7ef,0xffccbe,1.44),rim=new T.DirectionalLight(0xb0dbff,1.55);
key.position.set(-9,16,8);rim.position.set(6,9,-8);key.castShadow=true;key.shadow.mapSize.set(768,768);Object.assign(key.shadow.camera,{left:-13,right:13,top:14,bottom:-12,near:.5,far:48});key.shadow.normalBias=.032;key.shadow.bias=-.00025;
let floor=new T.Mesh(new T.PlaneGeometry(165,165),new T.MeshStandardMaterial({roughness:.86}));floor.rotation.x=-PI/2;floor.receiveShadow=true;
const glint=new T.PointLight(0xffd682,0,12,1.45);scene.add(key,fill,rim,floor,glint);
const spot=new T.SpotLight(0xffdda9,72,23,.225,.3,1);scene.add(spot,spot.target);
const cone=new T.Mesh(new T.ConeGeometry(2.35,11,40,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.1,depthWrite:false,color:0xffebc7,blending:T.AdditiveBlending}));scene.add(cone)
let dustG=new T.BufferGeometry(),dustM=new T.PointsMaterial({transparent:true,opacity:.46,size:.052,depthWrite:false,color:0xffecc7}),dust=new T.Points(dustG,dustM);
const motes=new Float32Array(720);for(let j=0;j<motes.length;j++)motes[j]=sin(j*39.1987+cos(j*.3))*15;dustG.setAttribute('position',new T.BufferAttribute(motes,3));scene.add(dust)
let city=new T.Group();scene.add(city);
const block=new T.BoxGeometry(1,1,1),town=new T.MeshLambertMaterial();
for(let j=-16;j<=16;j++){let b=new T.Mesh(block,town);b.scale.set(3.9,7+5*sin(j*73),4);b.position.set(4*j,b.scale.y/2,-22+cos(j)*3);city.add(b)}
const sun=new T.Mesh(new T.SphereGeometry(3.6,32,24),new T.MeshBasicMaterial({color:0xffedbf,fog:false}));scene.add(sun);sun.position.set(-9,12,-34)
const ground=new T.Group();scene.add(ground)
let w,h;
function size(){w=innerWidth;h=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,1.45,Math.sqrt(980000/(w*h))));renderer.setSize(w,h,false);cam.aspect=w/h}
size();addEventListener('resize',size);
let N=0,id=1,t=0,u=0,wrk=false,groups={},parts=[],q,kind,goal,auto,now,paused=false,state,last=-1,down=null,live=false;
let faces=[];
function build(work){
 faces=[];
 for(let mesh of parts){if(mesh.userData.unique)mesh.material.dispose();mesh.dispose?.()}parts=[];groups={};ground.clear();wrk=work;
 let rows=(work?jobs:fantasy)[N].trim().split(/^0 STEP\r?$/m);
 if(work)rows=variant(rows,A);rows.forEach((body,ix)=>{
  let name=work?body.match(/^0 \/\/ (.+)$/m)[1].trim():'f'+ix;
  const parent=new T.Group(),child=new T.Group();ground.add(parent);parent.add(child);groups[name]=parent;
  let sets=new Map(),sum=new V(),k=0,head=null,steps=0;
  for(let l of body.split(/\r?\n/)){
   if(!l.startsWith('1 '))continue;
   let a=l.split(' ');if(work)dress(A,name,a);let m=new T.Matrix4().makeScale(.05,-.05,-.05).multiply(matrix(a));
   sum.add(new V().setFromMatrixPosition(m));k++;
   if(work&&a[14].startsWith('3626bp')){
    head=new T.Group();head.position.setFromMatrixPosition(m);child.add(head);faces.push(head);steps=2;
   }
   if(steps>0){
    let anchor=m.clone();anchor.setPosition(new V().setFromMatrixPosition(m).sub(head.position));
    for(let [c,geo] of part(a[14])){
     let obj=new T.Mesh(geo,material(c==='16'?a[1]:c));obj.matrixAutoUpdate=false;obj.matrix.copy(anchor);obj.castShadow=true;obj.receiveShadow=true;head.add(obj)
    }
    steps--;continue;
   }
   for(let [c,geo] of part(a[14])){
    const col=c=='16'?a[1]:c,key=geo.id+'|'+col;
    if(!sets.has(key))sets.set(key,{geo,col,list:[]});sets.get(key).list.push(m)
   }
  }
  sum.multiplyScalar(1/k);parent.position.copy(sum);child.position.copy(sum).multiplyScalar(-1);parent.userData.home=sum;
  for(let {geo,col,list} of sets.values()){
   let mat=material(col),obj=new T.InstancedMesh(geo,mat,list.length);
   list.forEach((m,i)=>obj.setMatrixAt(i,m));obj.castShadow=!mat.transparent;obj.receiveShadow=true;child.add(obj);parts.push(obj)
  }
 });
 const hue=new T.Color('#'+q[8]),surface=hue.clone().multiplyScalar(.5);town.color.copy(surface);
 floor.position.y=work?-.42:-.815;floor.material.color.copy(surface);
 let sky=hue.clone().lerp(new T.Color(work?0xf6d39e:0x81defe),work?.52:.21);
 if([4,15,17,18,19,24,30].includes(id)&&work)sky=hue.clone().multiplyScalar(.52);
 scene.background=sky;scene.fog=new T.Fog(sky,22,56);sun.visible=![4,15,17,18,19,24,30].includes(id);city.visible=work;
 rim.color.copy(hue).lerp(new T.Color(0xcceaff),.6);fill.intensity=work?1.49:1.32;key.intensity=work?2.34:2.06;
}
function move(name,x=0,y=0,z=0,rz=0,ry=0,rx=0,scale=1){
 let o=groups[name];if(!o)throw Error(id+' '+name);o.visible=scale>.001;if(!o.visible)return;
 o.position.copy(o.userData.home).add(new V(x,y,z));o.rotation.set(rx,ry,rz);o.scale.setScalar(scale);return o
}
function glow(x,y,z,p=8,c=0xffbf54){glint.position.set(x,y,z);glint.intensity=p;glint.color.set(c)}
function look(x,y,z,yaw,el,breadth,minHeight=10.5){
 const view=Math.max(breadth/cam.aspect,minHeight),dist=Math.max(15,Math.min(27,view*1.6));
 cam.fov=360/PI*Math.atan(view/(2*dist));
 cam.position.set(x+dist*sin(yaw)*cos(el),y+dist*sin(el),z+dist*cos(yaw)*cos(el));
 cam.lookAt(x,y,z);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 scene.fog.near=dist+3;scene.fog.far=dist+32
}
function dream(){
 let f=t/4,z=sin(t*3),end=S(f,.73,1),high=[16,19,28].includes(id),a=.54-f*.59;
 look(0,id==19?1:3.65,0,high?.03:a,high?1.2:.36+.07*cos(t),19-3*f-4*end,14.8-3*f-4*end);
 const k=Object.keys(groups).length-1;
 switch(id){
 case 1:move('f2',0,.28*z,0,-.04*z,-.17+.34*f);move('f4',0,.18*cos(4*t),0,.08*z);glow(0,3,5,15,0xffc271);break;
 case 2:case 16:move('f'+k,0,.15*z,0,0,.1*z,0,1+.09*z);glow(0,2,1,18+10*z);break;
 case 3:move('f2',0,.18*z,0,-.1*z);break;
 case 4:move('f3',0,0,0,0,.1*z);glow(-2+3*sin(t),4,-2,26);break;
 case 5:move('f3',f,0,-1.7*f,0,.34*sin(t));break;
 case 6:move('f2',2.7*f,0,0);break;
 case 8:move('f2',0,.14*z,-1*f,0,.25*z);break;
 case 9:move('f2',-2*f);move('f3',-2*f);break;
 case 11:move('f2',0,.5*z,0,.07*z);glow(0,2,0,26);break;
 case 14:move('f2',0,.33*z);move('f3',0,.33*z);break;
 case 15:move('f3',0,2-3*f,0,-.15*z);break;
 case 19:move('f2',0,.32*z);glow(1,1.8,1,10+10*z);break;
 case 21:move('f3',0,-.13*z,0,.06*z);break;
 case 22:move('f2',0,.28*z,0,.04*z);move('f1',-2*f);break;
 case 26:move('f3',0,.1*z,.4*z,0,0,.11*z);break;
 case 30:move('f'+k,0,2*f,-1.4*f);break;
 default:move('f'+k,0,.09*z,0,0,.14*sin(t));glow(2*cos(t),3,2,10+6*z)
 }
 
}

 let stateId='',activeRig=0;
 const point=(x,y,z)=>{let v=new V(x,y,z).project(cam);return [(1+v.x)*W/2,(1-v.y)*H/2]};
 function plane(x,y=3,z=1){
  const a=point(-4,y,z),b=point(4,y,z);
  return cl((x-a[0])*8/(b[0]-a[0])-4,-5.4,5.4)
 }
 function variant(rows,a){
   const id=a.i;
   if(id===11||id===27||id===29){
    let first=rows.slice(1, id===29?4:3);
    let plus=[0,1,2].map(j=>{
      let src=id===29?a.list[j]:id===27?(a.j===j?0:1):j===0?0:1;
      let offset=lane(j)-(id===29?lane(src):src===0?-3:3);
      return first[src].replace(/0 \/\/ p[012]/,'0 // p'+j).replace(/^1 .+$/gm,l=>{
       let v=l.trim().split(' ');v[2]=+v[2]+offset*20;return v.join(' ')
      })
    });
    rows.splice(1,first.length,...plus)
   }
   if(id===23)rows[4]=rows[4].replace(/1 (\d+) (-?\d+) -144 12 /g,(l,c,x)=>'1 '+[14,11,4][mod(+x/20+1+a.j,3)]+' '+x+' -144 12 ');
   if(id===7&&a.j>0){
     let n=0,shift=0;
     rows[0]=rows[0].split('\n').map(l=>{
      let v=l.trim().split(' ');
      if(v[14]==='3815b.dat'){n=10;shift=+v[2]===lane(a.j)*20?-a.j*80:0}
      if(n>0){n--;v[2]=+v[2]+shift;return v.join(' ')}return l
     }).join('\n')
   }
   return rows
 }
 function dress(a,name,v){
  const i=a.i;
  if(i===6&&name==='bike')v[1]=[4,1,14][a.j];
  if(i===9||i===20){if(v[14]==='63864.dat'&&v[1]==='14')v[2]=a.mark*20}
  if(i===13&&/^a\d+$/.test(name)&&v[14]==='98138.dat')v[1]=abs(+v[2]/20-a.mark)<.1?14:15;
  if(i===18&&v[1]==14&&name==='set'&&v[3]==-118)v[3]=-a.mark*20-20;
  return v
 }
 function lightUp(o,b){
  if(!b&&!o.userData.bloom)return;
  if(!o.userData.bloom){
   o.userData.bloom=[];o.traverse(m=>{if(!m.isMesh)return;m.material=m.material.clone();m.userData.unique=true;o.userData.bloom.push(m.material)})
  }
  o.userData.bloom.forEach(m=>m.emissive.setRGB(b*.68,b*.48,b*.18))
 }
 function show(a,opening){
  id=a.i;N=id-1;q=scripts[N];
  const code=id+':'+a.seed+':'+opening;
  if(stateId!==code){build(!opening);stateId=code}
  spot.visible=cone.visible=false;glint.intensity=0;
  dust.rotation.y=sceneT*.048;dust.position.y=id===8&&!opening?8-mod(sceneT*14,15):1.5+sin(sceneT);
  dustM.size=id===8&&!opening?.118:.047;
  if(opening){t=cl(pre/2.5)*3.86;dream()}
  else{
    for(let [n,obj] of Object.entries(groups)){
      let m=pose(a,n,true);obj.visible=!!m;if(!m)continue;
      let [x,y,z,rz,bx,by,b]=m,v=obj.userData.home;
      obj.position.set(v.x+x,v.y+y,v.z+z);
      if(rz){let h=v.x+x-bx,k=v.y+y-by;obj.position.x=bx+h*cos(rz)-k*sin(rz);obj.position.y=by+h*sin(rz)+k*cos(rz)}
      obj.rotation.set(0,0,rz);lightUp(obj,b)
    }
    let f=S(a.s,0,1.1),x=a.x;
    if(id===4||id===22||id===25){
     key.intensity=id===4?.29:1.1;fill.intensity=id===4?.28:1.02;rim.intensity=.46;
     spot.visible=cone.visible=true;spot.position.set(x,11,.8);spot.target.position.set(x,0,0);cone.position.set(x,5.5,.4);cone.rotation.x=.07;
     glow(x,4,1.5,11)
    }
    if(id===1)glow(0,4,3.5,5);
    if(id===19&&a.t>.46&&a.t<1.85)glow(lane(a.j),6,-.1,30);
    if(id===20&&a.s>0&&a.s<.21)glow(0,3,2,120);
    if(id===27&&a.s>.36){
      for(let k=0;k<6;k++){let v=S(a.s,.36,1.1);move('a'+k,lane(pos(a.aim))+cos(k)*2*v,-.4*k+sin(v*PI)*1.55,sin(k)*v*1.32,v*k)}
      groups['p'+pos(a.aim)].visible=false
    }
    let el=({1:.5,2:.51,3:.51,4:.22,5:.73,7:.53,8:.26,9:.57,10:.28,12:.45,13:.81,14:.49,16:.44,17:.4,18:.16,19:.54,21:.21,22:.78,23:.2,24:.16,25:.25,26:.27,28:.2,29:.32,30:.2})[id]??.36;
    let y=({1:4.5,5:1.85,9:2,10:4.6-2.1*cl(a.t/a.duration)**3,11:4.65,18:5,23:5.1,24:5,27:4.9,30:4.3})[id]??3.26;
    let yaw=.105*(1-cl(a.t/2))+(profile==='both'?leanX*.39:profile==='head'?leanX*.19:.025*sin(sceneT));
    let width=({1:15.8,2:18,13:17,17:18,20:18,22:18})[id]||16.3;
    if(lens===1)el=1.03;if(lens===2){yaw+=.32;width-=.6}
    look(0,y,1,yaw,el,width-1.33*f,(id===18||id===10||id===27?14:11.7)-f);
  }
  faces.forEach((o,i)=>{o.rotation.y=.22*sin(sceneT*1.3+i*2.6);o.rotation.x=.056*cos(sceneT*2.1+i)})
  renderer.render(scene,cam)
 }
 return {show,point,plane,scene,renderer,cache,titles,parts:()=>parts.length}
}
function guides(a){
 if(settling)return;
 let {i,j,x,t,aim}=a;
 const at=stage.point,r=cl(W/42,6,12);
 function labelAt(x,y,z,text){
  let [u,v]=at(x,y,z);
  g.save();g.font='bold '+round(r*1.7)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#091320';g.shadowBlur=4;g.fillStyle=cream;g.fillText(text,u,v);g.restore()
 }
 function strip(a,b,c=gold){g.lineWidth=3;g.lineCap='round';g.strokeStyle=c;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()}
 if([1,9,13,20].includes(i)){
   let y=({1:3.79,13:3.85,9:.51,20:.5})[i],z=i===1||i===13?2:1;
   for(let sign of [-1,1]){let u=a.mark+a.size*sign;strip(at(u,y,z+.88),at(u,y,z+1.65))}
 }
 if(i===2||i===17){let color=t>=a.open?green:red;for(let k of [-1,1]){let [X,Y]=i===2?at(1+.42*k,3.05,3.4):at(5*k,6.6,-1.4);if(i===17&&t>a.open-(k===-1?.96:0))color=green;g.fillStyle=color;g.beginPath();g.arc(X,Y,r*.66,0,pi*2);g.fill()}}
 if(i===11||i===29){labelAt(0,8.38,1,(i===11?'Battery  ':'Last bid  ')+(a.need+(i===29?1:0)));for(let k=0;k<3;k++)labelAt(lane(k),i===11?5.95:4.94,i===11?2:4,String(a.list[k]+1))}
 if(i===18)for(let k of [-1,1])strip(at(k*4.25,a.mark+.6,0),at(k*5.47,a.mark+.6,0));
 if(i===21){labelAt(-a.left,5.48,2,'1×');labelAt(cl(x,.35,5.2),5.48,2,a.weight+'×')}
 if(i===28)for(let k of [-1,1]){let y=1.2+.8*(k===-1?a.need:6-a.need);strip(at(k*3-1.18,y,2),at(k*3+1.18,y,2))}
 if(i===30&&a.t>=a.ready){labelAt(0,8.78,0,a.index+' / '+a.series.length)}
 if(armed&&a.finish===null&&!isTimed(a)){
   let [u,v]=at(aim,.52,4.85);
   g.beginPath();g.arc(u,v,r,0,pi*2);g.lineWidth=2;g.strokeStyle=cream;g.fillStyle=pinch?green:'#0518298c';g.fill();g.stroke();
   if(a.hold){g.beginPath();g.arc(u,v,r+4,-pi/2,-pi/2+2*pi*cl(a.hold/(a.type==='balance'?.94:a.type==='sequence'?.71:1.03)));g.lineWidth=4;g.strokeStyle=green;g.stroke()}
 }
}

let A,seed=12348,book={},wins={},log={},active=[],watch=false,settling=true,pre=0,last=0,flash='',until=0,finger=null,keys=new Set(),nav=false,again=false,sourceOpen=false,playTime=0;
function resize(){let r=$('wrap').getBoundingClientRect();W=max(1,r.width);H=max(1,r.height);let d=min(2,devicePixelRatio||1);canvas.width=round(W*d);canvas.height=round(H*d);g.setTransform(d,0,0,d,0,0)}
function note(t,s){flash=t;until=performance.now()+s*1000}
function showText(v){if($('goal').textContent!==v)$('goal').textContent=v}
function paintStuds(){
 [...$('pin').children].forEach((p,j)=>p.className=j<(wins[A.i]||0)?'f':'')
}
function start(i,r=0,retry=false){
 i=mod(i-1,30)+1;r=cl(r,0,2);
 let saved=log[i+'-'+r];
 if(!retry)seed=(Math.imul(seed,48271)+131)>>>0;
 A=turn(i,r,watch&&saved?saved.seed:seed,book);A.replay=watch&&saved?saved:null;
 active=[];playTime=0;pre=0;settling=!retry&&r===0;armed=false;raw=0;steady=0;again=false;nod=false;manual=0;finger=null;
 $('job').textContent=String(i).padStart(2,'0')+'  '+A.job+'  ⌄';
 $('film').textContent=watch?'Ⅱ':'▷';$('film').setAttribute('aria-label',watch?'Take over':'Watch film');paintStuds()
}
function winStamp(){
 if(again)return;again=true;book[A.i]=A.finish;
 if(!watch){
  log[A.i+'-'+A.r]={seed:A.seed,frames:active.slice(),late:A.late};if(A.finish)wins[A.i]=max(wins[A.i]||0,A.r+1);
  paintStuds();persist()
 }
}
function movie(){watch=!watch;start(A.i,watch?0:A.r)}
function user(){if(!watch)return;watch=false;if(A.replay)active=A.replay.frames.slice(0,playTime);A.replay=null;$('film').textContent='▷';if(A.finish!==null)start(A.i,A.r,true)}
function xFrom(px){return settling?cl((px/W-.5)*16,-5.45,5.45):stage.plane(px,[11,23,24].includes(A.i)?4:3,2)}
function setHand(e){
 let rect=canvas.getBoundingClientRect();user();raw=xFrom(e.clientX-rect.left);manual=performance.now()+1150;armed=true;
}
function release(e){if(!finger||finger.id!==e.pointerId)return;let d=finger;finger=null;let dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(abs(dy)>max(74,abs(dx)*1.7)){start(A.i+(dy<0?1:-1));return}
 if(d.ended){start(A.i,A.r,true);return}
 if(d.intro&&isTimed(A)&&A.t<.55)return;
 setHand(e);nod=true
}
canvas.onpointerdown=e=>{
 if(finger)return;canvas.setPointerCapture(e.pointerId);
 if(nav)return;
 let intro=settling,ended=A.finish!==null;
 if(ended){finger={id:e.pointerId,x:e.clientX,y:e.clientY,ended:true};return}
 setHand(e);pre=9;settling=false;
 finger={id:e.pointerId,x:e.clientX,y:e.clientY,intro}
};
canvas.onpointermove=e=>{if(finger?.id===e.pointerId&&!finger.ended)setHand(e)};
canvas.onpointerup=release;canvas.onpointercancel=()=>{finger=null;armed=false;nod=false};
function toggleTray(){nav=!nav;$('tray').style.display=nav?'grid':'none';if(nav)for(let i=0;i<30;i++)$('tray').children[i].className=A.i===i+1?'here':''}
function keypress(e){
 if(e.repeat||document.activeElement?.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))return;
 let k=e.key.toLowerCase();if(k==='escape'){if(nav)toggleTray();else cancelCam();return}
 if(nav)return;
 if(['arrowleft','arrowright',' ','arrowup','arrowdown'].includes(k))e.preventDefault();
 if(k==='arrowup'||k==='arrowdown')start(A.i+(k==='arrowup'?1:-1));
 if(k==='r')start(A.i,A.r,true);if(k==='c')rig();if(k==='f')movie();if(k==='h')startCam('head');if(k==='p')startCam('hand');
 if(k==='0')neutral();
 if([' ','a','d','arrowleft','arrowright','1','2','3'].includes(k)){
  user();if(A.finish!==null){start(A.i,A.r,true);return}
  pre=9;settling=false;armed=true;manual=performance.now()+1000;
  if(k===' ')nod=true;
  if(['1','2','3'].includes(k)){raw=lane(+k-1);nod=true}
  keys.add(k)
 }
}

function rig(){lens=(lens+1)%3;$('rig').textContent=['Cerebro','Overhead','Dolly'][lens]}
function draw(){
 let a=A;g.clearRect(0,0,W,H);stage.show(a,settling);guides(a);
 let msg=a.task,camUse=profile!=='touch'&&!watch&&!finger&&manual<performance.now();
 if(a.i===2&&a.late&&a.t<1.3)msg='The missing stamp cost her time.';
 if(a.type==='memory'&&a.t>=a.ready)msg=a.i===19?'Which buoy blinked?':'Which bay was green?';
 if(a.type==='sequence'&&a.t>=a.ready)msg='Repeat the lights.';
 if((a.i===2||a.i===17)&&a.t>=a.open)msg='Go now.';
 let tip=watch?'Touch to take over':isTimed(a)?'Tap to act':['pick','memory','sequence'].includes(a.type)?'Tap to choose':'Drag to steer';
 if(settling){msg=stage.titles[a.i-1];tip=watch?'Touch to take over':'Touch to begin'}
 if(a.finish!==null){msg=a.finish?a.yes:a.type==='gate'&&a.t>a.duration?'The departure window closed.':a.no;tip=watch?'Touch to take over':a.finish?'Tap to replay':'Try again'}
 if(camUse&&a.finish===null){
  if(!tracking||!camReady){msg=promptForCam();tip='Touch to play manually';previewCam()}
  else if(!settling)tip=promptForCam()
 }
 if(performance.now()<until)msg=flash;
 showText(msg);if($('action').textContent!==tip)$('action').textContent=tip;
}
function persist(){try{localStorage.setItem('to-marks',JSON.stringify([wins,book]));localStorage.setItem('to-'+A.i+'-'+A.r,JSON.stringify(log[A.i+'-'+A.r]))}catch{}}
function restore(){try{[wins,book]=JSON.parse(localStorage.getItem('to-marks')||'[{},{}]');for(let k=1;k<=30;k++)for(let j=0;j<3;j++){let key=k+'-'+j;let s=localStorage.getItem('to-'+key);if(s)log[key]=JSON.parse(s)}}catch{}}

function frame(ms){
 let dt=last?min(.065,max(0,(ms-last)/1000)):0;last=ms;
 if(!nav&&!document.hidden){
  sceneT+=dt;
  if(!finger&&manual<ms)eye(ms);
  let a=A;
  if(keys.has('arrowleft')||keys.has('a'))raw=cl(raw-9*dt,-5.4,5.4);
  if(keys.has('arrowright')||keys.has('d'))raw=cl(raw+9*dt,-5.4,5.4);
  let frozen=profile!=='touch'&&!watch&&!finger&&manual<ms&&(!tracking||!armed);
  if(settling){pre+=dt;if(pre>(watch?3.8:2.65)){settling=false;nod=false}}
  else if(!frozen||a.finish!==null){
   if(a.finish===null){
    if(watch){
     if(a.replay){
      let frames=a.replay.frames;if(playTime<frames.length){let data=frames[playTime];playTime++;step(a,data[0],data[1],data[2],data[3])}else step(a,dt,a.aim,false,false)
     }else step(a,dt,...director(a,dt))
    }else{
     let frame=[dt,raw,nod,armed];active.push(frame);step(a,...frame);
    }
    if(a.finish!==null)winStamp()
   }else{
    a.s+=dt;
    if(a.s>(watch?2.65:2.45)&&!finger){
     if(watch||a.finish&&a.r===2)start(a.i+1);
     else start(a.i,a.finish?a.r+1:a.r,!a.finish);
    }
   }
   nod=false
  }
  draw()
 }
 requestAnimationFrame(frame)
}
function setup(){
 for(let i=0;i<30;i++){
  let b=document.createElement('button');b.textContent=(i+1)+'  '+games[i][0];b.setAttribute('aria-label',games[i][0]);
  b.onclick=()=>{toggleTray();start(i+1)};$('tray').append(b)
 }
 for(let [id,title,fn] of [['tiltBtn','Tilt',()=>tilt()],['center','Center',()=>neutral()],['close','×',()=>{}]]){
  let b=document.createElement('button');b.id=id;b.textContent=title;if(id!=='close')b.dataset.special=1;b.onclick=()=>{toggleTray();fn()};$('tray').append(b)
 }
 $('job').onclick=toggleTray;$('mode').onclick=()=>startCam('head');$('hand').onclick=()=>startCam('hand');$('rig').onclick=rig;
 $('go').onclick=()=>{if(profile!=='touch')neutral();start(A.i,A.r,true)};
 $('next').onclick=()=>start(A.i+1);$('back').onclick=()=>start(A.i-1);$('film').onclick=movie;
 addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe($('wrap'));
 document.addEventListener('keydown',keypress);document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){cancelCam();keys.clear()}});
 addEventListener('pagehide',cancelCam);
 restore();resize();watch=location.search.includes("film");start(cl(parseInt(location.hash.slice(1))||1,1,30));draw();requestAnimationFrame(frame)
}

async function boot(){
 let res=await fetch('./stage.gz');if(!res.ok)throw Error('Could not load the sets');
 const buf=await res.arrayBuffer(),z=new Uint8Array(buf);
 let packed=z[0]===31?await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json():JSON.parse(new TextDecoder().decode(buf));
 if(packed[0].length!==30||packed[1].length!==30)throw Error('Incomplete scenes');
 stage=createStage(packed);setup()
}
boot().catch(e=>{console.error(e);showText('Could not start 3D. Open in a current browser with WebGL. Tap to retry.');canvas.onclick=()=>location.reload()});
