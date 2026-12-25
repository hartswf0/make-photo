'use strict';
// One dry brick sample bank. Motion drives the gain, pitch and position of each contact.
const clicks=(()=>{
 const offsets=[0,.24591,.59141,1.13795,1.47137,1.794,2.02654,2.45295];
 let ctx,bank,main,send,mute=false,loading,lastTick=-9,serial=0;
 try{mute=localStorage.getItem('stud-sound')==='off'}catch{}
 const wav=fetch('studs.wav').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
 function wake(){
  if(mute)return;
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
    main=ctx.createGain();main.gain.value=.81;
    const limit=ctx.createDynamicsCompressor();limit.threshold.value=-10;limit.ratio.value=5;limit.attack.value=.002;limit.release.value=.085;
    main.connect(limit).connect(ctx.destination);
    const room=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*.22),ctx.sampleRate);
    for(let c=0;c<2;c++){
     let y=ir.getChannelData(c);
     for(let i=0;i<y.length;i++)y[i]=(Math.random()*2-1)*Math.pow(1-i/y.length,4)
    }
    room.buffer=ir;send=ctx.createGain();send.gain.value=.115;send.connect(room).connect(main);
    loading=wav.then(b=>b&&ctx.decodeAudioData(b)).then(b=>{bank=b}).catch(()=>{});
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{}
 }
 function tap(index,x,gain,rate,delay=0){
  if(!ctx||mute||!bank||ctx.state!=='running'||document.hidden)return;
  let now=ctx.currentTime;
  if(gain<=.12&&now-lastTick<.053)return;
  if(gain<=.12)lastTick=now;
  let src=ctx.createBufferSource(),amp=ctx.createGain();
  src.buffer=bank;src.playbackRate.value=rate*(1+.032*Math.sin(++serial*45.7));amp.gain.value=gain;
  let out=src.connect(amp);
  if(ctx.createStereoPanner){let pan=ctx.createStereoPanner();pan.pan.value=cl(x*.118,-.83,.83);out=out.connect(pan)}
  out.connect(main);out.connect(send);
  src.start(now+delay,offsets[index],offsets[index+1]-offsets[index]-.008)
 }
 function hit(x,impulse,mass=1,kind=1){
  let v=cl(Math.sqrt(impulse)*.22,.045,.68);
  tap(kind,x,v,cl(1.25/Math.sqrt(mass),.54,1.85));
  if(impulse>2.5)tap(5,x,v*.7,.69,.008);
 }
 function label(){return mute?'Sound off':'Sound on'}
 function toggle(){
  mute=!mute;try{localStorage.setItem('stud-sound',mute?'off':'on')}catch{}
  if(main)main.gain.value=mute?0:.81;
  if(!mute){wake();loading?.then(()=>tap(0,0,.4,1))}
  $('audioBtn').textContent=label()
 }
 for(let type of ['pointerdown','touchend','keydown','click'])addEventListener(type,wake,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx?.suspend().catch(()=>{});else if(ctx&&!mute)wake()});
 return {hit,tap,label,toggle}
})();
