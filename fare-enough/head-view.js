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
export function headView(cam,inside){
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
 cam.translateX(pose[0]*(inside?.26:1.4));cam.translateY(pose[1]*(inside?.15:.8))
 cam.translateZ(pose[2]*(inside?.21:1.8));cam.rotateY(pose[3]*(inside?.72:.38));cam.rotateX(pose[1]*.12)
}
