'use strict';
// Every cue starts from a real change in the shot. A contact has a stud
// transient plus material, followed by a separate release when the task settles.
const clicks=(()=>{
 const offsets=[0,.24591,.59141,1.13795,1.47137,1.794,2.02654,2.45295];
 const cuts={"bubble": [0.0, 0.6], "pop": [0.64, 0.187], "pin": [0.867, 0.178], "brush": [1.085, 0.35204], "stamp": [1.47704, 0.364], "snip": [1.88104, 0.418], "rattle": [2.33904, 0.462], "glass": [2.84104, 0.478], "coin": [3.35904, 0.49704], "rub": [3.89608, 0.35], "latch": [4.28608, 0.40904], "thump": [4.73513, 0.533], "splash": [5.30813, 0.887], "swish": [6.23513, 0.625], "gears": [6.90013, 0.926], "tread": [7.86613, 1.05], "puff": [8.95613, 0.524], "steam": [9.52013, 0.677], "embers": [10.23713, 1.458], "crunch": [11.73513, 1.09]};
 // Scene order. Small contact / main contact / the consequence.
 const cues=[null,
 'pin glass bubble','embers crunch swish','pin gears steam','rattle coin glass','pin pop pop',
 'pin latch rub','thump thump latch','brush brush splash','tread latch gears','bubble pop swish',
 'embers puff steam','pop pop latch','pin snip rattle','brush latch splash','pin latch glass',
 'embers steam puff','pin steam tread','pin gears puff','bubble splash swish','gears latch coin',
 'rub thump puff','tread snip latch','pop pop bubble','pin thump rub','pin snip latch',
 'swish splash bubble','puff steam glass','rattle gears splash','pin coin glass','rub latch rattle',
 'pin stamp brush','pin latch tread','pin gears latch','pin latch brush','pin latch rattle',
 'rub latch tread','brush brush glass','swish brush splash','tread latch thump','pin thump tread',
 'pop latch pin','pin gears latch','snip snip brush','swish splash thump','pin latch pop',
 'tread latch thump','latch latch tread','gears thump latch','swish splash bubble','snip snip tread',
 'rub thump latch','pin snip tread','brush stamp brush','pop latch pin','pin snip gears',
 'brush latch rub','pin glass rattle','bubble splash swish','coin rattle coin','pin latch gears'
 ].map(v=>v&&v.split(' '));
 // Moving part, axis, spacing (studs, plates or degrees), texture, gain.
 const slide={
  2:['Flare',0,2.2,'embers',.075],4:['mirror',3,6,'rub',.11],
  6:['bike',0,1.3,'tread',.12],8:['crane',0,2,'brush',.15],
  11:['ember',0,2.1,'embers',.09],13:['snips',0,1.6,'brush',.14],
  14:['Hover platform',0,2,'puff',.075],16:['Burning map',3,24,'embers',.1],
  18:['fan1',4,50,'puff',.09],19:['iris',0,1.7,'swish',.1],
  20:['crown',4,45,'pin',.17],23:['cap1',1,1.6,'rub',.08],
  25:['west',3,12,'gears',.08],27:['Glass ship',0,2.25,'puff',.1],
  28:['platform',1,4,'gears',.09],31:['s1',0,1.9,'brush',.095],
  34:['footlight',0,2.8,'rub',.11],37:['prop',0,1.6,'brush',.19],
  38:['prop',0,2.6,'swish',.12],40:['prop',0,1.6,'tread',.15],
  42:['p1',4,48,'gears',.11],43:['prop',0,2.35,'brush',.085],44:['prop',0,3,'swish',.11],46:['driver',0,2,'tread',.12],
  48:['prop',1,4,'gears',.14],49:['prop',0,1.7,'swish',.1],
  50:['prop',0,2.1,'thump',.13],51:['prop',0,1.4,'brush',.13],52:['prop',0,2,'tread',.08],55:['cue',0,1.6,'brush',.12],
  56:['prop',0,2.3,'rub',.08],57:['prop',0,2,'brush',.11]
 };
 let ctx,main,send,mute=false,room,scene=0,serial=0,ready,voices=new Set(),bank=[],reverse=new Map();
 let last={},anchor,lastX=0,epoch=0,trackTime=0;
 try{mute=localStorage.getItem('stud-sound')==='off'}catch{}
 const files=['studs.wav','foley.mp3?v=1'].map(f=>fetch(f).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
 function wake(){
  if(mute)return;
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
    main=ctx.createGain();main.gain.value=.88;
    const limit=ctx.createDynamicsCompressor();
    limit.threshold.value=-11;limit.knee.value=8;limit.ratio.value=6;limit.attack.value=.002;limit.release.value=.08;
    main.connect(limit).connect(ctx.destination);
    room=ctx.createConvolver();
    const ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*.32),ctx.sampleRate);
    for(let c=0;c<2;c++){
     let y=ir.getChannelData(c);
     for(let j=0;j<y.length;j++)y[j]=(Math.random()*2-1)*(1-j/y.length)**4
    }
    room.buffer=ir;send=ctx.createGain();send.gain.value=.115;send.connect(room).connect(main);
    ready=files.map((f,k)=>f.then(b=>b&&ctx.decodeAudioData(b)).then(b=>bank[k]=b).catch(()=>null));
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }catch{}
 }
 function stop(){
  epoch++;
  if(!ctx)return;
  let t=ctx.currentTime;
  for(const [src,amp] of voices){
   amp.gain.cancelScheduledValues(t);amp.gain.setTargetAtTime(0,t,.005);
   try{src.stop(t+.026)}catch{}
  }
  voices.clear()
 }
 function enter(i){
  stop();scene=i;last={};anchor=undefined;lastX=0;trackTime=0;
  if(send)send.gain.value=[1,10,19,27,28,49].includes(i)?.23:i>30?.073:.14
 }
 function play(key,x,volume=1,rate=1,delay=0,back=false,duration=0){
  if(!ctx||mute||document.hidden||volume<=0)return;
  const id=typeof key==='number'?0:1,b=bank[id],now=ctx.currentTime;
  if(!b){
   const e=epoch;ready[id].then(buf=>{if(e===epoch&&buf&&ctx.currentTime-now<.22)play(key,x,volume,rate,delay,back,duration)});
   return
  }
  if(voices.size>17||volume<.16&&voices.size>10)return;
  let span=id?cuts[key]:[offsets[key],offsets[key+1]-offsets[key]-.008];
  if(!span)return;
  let [offset,len]=span;
  if(duration)len=Math.min(len,duration);
  let src=ctx.createBufferSource(),amp=ctx.createGain();
  if(!back)src.buffer=b;
  if(back){
   let tag=key+'/'+len;
   if(!reverse.has(tag)){
    const start=Math.round(offset*b.sampleRate),n=Math.min(Math.floor(len*b.sampleRate),b.length-start);
    const inv=ctx.createBuffer(1,n,b.sampleRate);
    inv.getChannelData(0).set(b.getChannelData(0).slice(start,start+n).reverse());
    reverse.set(tag,inv)
   }
   src.buffer=reverse.get(tag);offset=0
  }
  let speed=cl(rate*(1+.025*Math.sin(++serial*23.7)),.48,2.15);
  src.playbackRate.value=speed;
  const start=now+delay,end=start+len/speed;
  amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(volume,start+.002);
  amp.gain.setValueAtTime(volume,Math.max(start+.003,end-Math.min(.045,len/speed*.25)));
  amp.gain.linearRampToValueAtTime(0,end);
  let out=src.connect(amp);
  if(ctx.createStereoPanner){let pan=ctx.createStereoPanner();pan.pan.value=cl(x*.128,-.8,.8);out=out.connect(pan)}
  out.connect(main);out.connect(send);
  const pair=[src,amp];voices.add(pair);src.onended=()=>{voices.delete(pair);src.disconnect();amp.disconnect();out.disconnect()};
  src.start(start,offset,len)
 }
 function hit(x,f,m,k,cue,back=false){
  if(mute||!ctx)return;
  const now=ctx.currentTime,vol=cl(Math.sqrt(f)*.235,.06,.58),speed=cl(1.16/Math.sqrt(m),.55,1.65);
  lastX=x;
  if(f<1.1&&now-(last.soft??-1)<.065)return;
  if(f<1.1)last.soft=now;
  const effect=cues[scene]||['pin','latch','rub'];
  const name=cue||effect[+(f>=1.65)];
  if(back){play(cuts[name]?name:k,x,.28,1.45,0,true,.34);return}
  play(k,x,vol*.76,speed);
  if(name==='claw'){
   play('latch',x,.32,1.3);play('glass',x,.41,x>0?1.07:1.31,.047);play('pop',x,.18,1,.155)
  }else if(name==='chop'){play('snip',x,.36,1.33)}
  else if(name==='crown'){play('coin',x,.33,1.04);play('glass',x,.28,1.56,.122)}
  else if(name==='land'){play('thump',x,.26,1.65)}
  else if(name==='drop'){play('splash',x,.28,1.38);play('pop',x,.24,.85,.095)}
  else if(name==='bubble'){play(name,x,.25,1.04)}
  else{
   const long=['gears','tread','swish','splash','embers','crunch'].includes(name);
   const lane=[7,12,23,26,47,54,60].includes(scene);
   const pitch=scene===26?.97+.034*x:lane?1.1+.071*x:cl(speed*.66+.34,.69,1.5);
   if(now-(last[name]??-2)>(long?.27:.066)||f>=2){
    last[name]=now;play(name,x,vol*(long?.68:1.12),pitch,.006,false,long&&f<1.5?.31:0)
   }
  }
  if(scene===57&&f>4)play('coin',x,.34,1.36,.112)
  if(scene===15&&f>=2)play('rattle',-2,.28,.73,.073)
  if(f>=2.5&&name!=='thump')play('thump',x,vol*.52,cl(.98/Math.sqrt(m),.58,1.58),.007)
 }
 function travel(a){
  const s=slide[a.i];if(!s)return;
  const [key,axis,span,name,level]=s,q=a.poses[key]?.[axis];
  if(q===undefined)return;
  if(anchor===undefined)anchor=q;
  if(Math.abs(q-anchor)<span)return;
  const right=q>anchor;anchor=q;
  if(a.t-trackTime<.175)return;
  trackTime=a.t;
  const grain=[name,axis===0?q:0,level,right?1.18:.91];
  play(...grain,0,false,.29);return grain
 }
 function end(ok){
  if(ok){
   if(scene!==1)play(cues[scene][2],lastX,.25,1.14,.047);
   play(6,lastX,.205,1.28,.09);play(4,lastX*.6,.14,1.63,.175)
  }else{
   play('rub',lastX,.19,.82);play(2,lastX,.23,.74,.12);play(0,lastX,.13,.72,.31)
  }
 }
 function label(){return mute?'Sound off':'Sound on'}
 function toggle(){
  mute=!mute;try{localStorage.setItem('stud-sound',mute?'off':'on')}catch{}
  if(mute)stop();
  if(main)main.gain.value=mute?0:.88;
  if(!mute){wake();play(0,0,.37,1)}
  $('audioBtn').textContent=label()
 }
 for(let type of ['pointerdown','touchend','keydown','click'])addEventListener(type,wake,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();ctx?.suspend().catch(()=>{})}else if(ctx&&!mute)wake()});
 return {enter,play,hit,travel,end,stop,label,toggle}
})();
