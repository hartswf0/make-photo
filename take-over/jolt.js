'use strict';
// Store direction, strength and seed in the ordinary stunt stream. Playback
// uses the same bodies without consulting the accelerometer again.
const jolt=(()=>{
 const button=document.getElementById('jolt');
 let peak=null,base=null,last=-Infinity,bound=false,asking=false,received=false;
 const eligible=()=>A?.hands&&!document.hidden&&!watch&&!nav&&!director.open&&!party.waiting&&!flair.replaying&&!finger&&!backchat.typing&&playhead===null&&A.finish===null&&!rush.turn?.done&&A.step<A.steps.length;
 function kick(x=1,force=1){
  if(!eligible()||performance.now()-last<1250)return;
  if(!stage.physics){note('Physics unavailable. Reload to shake.',2);return}
  last=performance.now();peak=null;
  if(rush.on()){rush.begin();rush.turn.jolts=(rush.turn.jolts||0)+1}
  stunt([7,Math.floor(Math.random()*10000),x,force]);
  impact=1.8*force;impactWhen=sceneT;
  clicks.play('fx/clatter',x,.72,.83);clicks.play('fx/rumble',-x,.5,1.25,.09);
  audience.react('panic',-1,1.3);clicks.stopSpeech();
  const span=hecklers.say('shake',false,0);
  if(rush.run)rush.turn.call=A.t+span+.1;
  if(audience.state){audience.state.after=A.t+span;audience.state.queue=null}
  if(!gentle.matches)navigator.vibrate?.(24);
  button.classList.add('hit');setTimeout(()=>button.classList.remove('hit'),315)
 }
 function sample(e){
  const gravity=e.acceleration?.x==null;
  const a=gravity?e.accelerationIncludingGravity:e.acceleration;
  if(!a||a.x==null)return;
  if(!received){received=true;button.classList.add('ready');button.title='Shake the phone or tap to scatter bricks'}
  const v=[a.x,a.y,a.z],now=e.timeStamp||performance.now();
  if(gravity){
   if(!base)base=v.slice();
   for(let i=0;i<3;i++){const d=v[i]-base[i];base[i]+=.13*d;v[i]=d}
  }
  if(!eligible()||performance.now()-last<1250){peak=null;return}
  const length=Math.hypot(...v);
  if(length<9)return;
  if(!peak||now-peak.at>390){peak={at:now,v,length};return}
  const dot=v.reduce((n,k,i)=>n+k*peak.v[i],0)/(peak.length*length);
  if(now-peak.at>=36&&dot<-.35){
   const angle=(screen.orientation?.angle||0)*Math.PI/180;
   kick(Math.sign(v[0]*Math.cos(angle)+v[1]*Math.sin(angle))||1,cl((peak.length+length)/32,.78,1.5))
  }
 }
 function listen(){
  if(!bound){bound=true;addEventListener('devicemotion',sample,{passive:true})}
 }
 function init(){
  const D=window.DeviceMotionEvent;
  if(!D?.requestPermission)listen();
  button.onclick=async()=>{
   if(asking||!eligible())return;
   clicks.wake();
   if(D?.requestPermission&&!bound){
    asking=true;
    try{if(await D.requestPermission()==='granted')listen()}catch{}finally{asking=false}
    if(!bound)note('Motion off. Tap to shake.',2)
   }
   kick(Math.random()<.5?-1:1)
  };
  document.addEventListener('visibilitychange',()=>{base=peak=null})
 }
 return {init,kick}
})();
