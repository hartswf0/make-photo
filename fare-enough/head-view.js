// A session is started only by a tap. No camera pixels enter the game canvas.
let detector,stream,baseline,active=false,generation=0,seen=0,last=-Infinity,previous=-1
const video=document.createElement('video'),pose=[0,0,0,0],target=[0,0,0,0]
video.muted=video.playsInline=true
const buttons=[...document.querySelectorAll('[data-track]')]
function status(s){for(const b of buttons)if(b.textContent!==s){if(b.closest("#hud"))b.hidden=!active;b.textContent=s;b.setAttribute('aria-pressed',String(active))}}
function stop(msg='Head track'){
 generation++;active=false;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;baseline=null;seen=0;previous=-1;target.fill(0);pose.fill(0);status(msg)
}
async function toggle(){
 if(active){stop();return}
 if(tilting)tilt()
 const id=++generation;active=true;status('Cancel')
 try{
 const src=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:480},height:{ideal:360}},audio:false})
 if(id!==generation){src.getTracks().forEach(t=>t.stop());return}
 stream=src;video.srcObject=src;await video.play()
 if(id!==generation)return
 status('Loading…')
 if(!detector){
 const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/'
 const {FilesetResolver,FaceLandmarker}=await import(base+'vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks(base+'wasm')
 if(id!==generation)return
 const model=await FaceLandmarker.createFromOptions(files,{runningMode:'VIDEO',numFaces:1,baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'}})
 if(id!==generation){model.close();return}
 detector=model
 }
 status('Find face')
 }catch(e){if(id===generation)stop(e.name==='NotAllowedError'?'Cam denied':'Retry cam')}
}
buttons.forEach(b=>b.onclick=toggle)
document.getElementById('neutral').onclick=()=>{baseline=null;target.fill(0)}
addEventListener('pagehide',()=>stop())
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop()})
// Tilt uses the device's motion sensor in place of the camera. It moves the same pose.
let tilting=false,zero=null,felt=false
const levers=[...document.querySelectorAll('[data-tilt]')]
const label=t=>{for(const b of levers){b.textContent=t;b.setAttribute('aria-pressed',String(tilting))}}
function lean(e){
 if(e.beta==null||!tilting)return
 felt=true
 const a=screen.orientation?.angle||0,rad=Math.PI/180,clamp=v=>Math.max(-1,Math.min(1,v))
 let x=e.gamma,y=e.beta
 if(a===90){x=e.beta;y=-e.gamma}else if(a===270){x=-e.beta;y=e.gamma}
 zero??=[x,y]
 // Turning the right edge away puts the eye left of the screen's normal.
 target[0]=clamp(-Math.tan(clamp((x-zero[0])*rad))*1.6);target[1]=clamp(Math.tan(clamp((y-zero[1])*rad))*1.6);target[2]=target[3]=0
}
async function tilt(){
 if(tilting){tilting=false;removeEventListener('deviceorientation',lean);target.fill(0);label('Tilt view');return}
 if(active)stop()
 try{
  const D=window.DeviceOrientationEvent
  if(!D)throw 0
  if(D.requestPermission&&await D.requestPermission()!=='granted')throw 0
  tilting=true;zero=null;felt=false;addEventListener('deviceorientation',lean);label('Tilt on')
  setTimeout(()=>{if(tilting&&!felt){tilting=false;removeEventListener('deviceorientation',lean);label('No tilt sensor')}},1600)
 }catch{label('Tilt blocked')}
}
levers.forEach(b=>b.onclick=tilt)
document.getElementById('neutral').addEventListener('click',()=>{zero=null})
// The estimated eye for the Table view: right, up, back and turn, each within ±1.
export const eye=()=>tilting||active&&seen?pose:null
export function headView(cam,inside,apply=true){
 if(tilting){
  for(let j=0;j<4;j++)pose[j]+=(target[j]-pose[j])*.32
  if(apply){cam.translateX(pose[0]*(inside?.26:1.4));cam.translateY(pose[1]*(inside?.15:.8))}
  return
 }
 if(!active||!stream||!detector)return
 const now=performance.now()
 if(video.readyState>=2&&video.currentTime!==previous&&now-last>=40){
 last=now;previous=video.currentTime
 try{
 const pts=detector.detectForVideo(video,now).faceLandmarks[0]
 if(pts){
 const l=pts[468],r=pts[473],x=1-(l.x+r.x)/2,y=(l.y+r.y)/2,d=Math.hypot(l.x-r.x,(l.y-r.y)*video.videoHeight/video.videoWidth)
 if(d>.012){
 const turn=(x+pts[1].x-1)/d
 baseline??={x,y,d,turn}
 const clamp=a=>Math.max(-1,Math.min(1,a))
 target[0]=clamp((x-baseline.x)*.8/d);target[1]=clamp((baseline.y-y)*.7/d)
 target[2]=clamp((baseline.d/d-1)*1.8);target[3]=clamp((turn-baseline.turn)*2)
 seen=now;status('Stop cam')
 }}
 }catch{stop('Retry cam');return}
 }
 if(now-seen>240){target.fill(0);status('Find face')}
 for(let j=0;j<4;j++)pose[j]+=(target[j]-pose[j])*.32
 if(!apply)return
 cam.translateX(pose[0]*(inside?.26:1.4));cam.translateY(pose[1]*(inside?.15:.8))
 cam.translateZ(pose[2]*(inside?.21:1.8));cam.rotateY(pose[3]*(inside?.72:.38));cam.rotateX(pose[1]*.12)
}
