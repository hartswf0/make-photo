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
 const files=['studs.wav','foley.mp3?v=1','troupe.mp3?v=1','air.mp3?v=1','critters.mp3?v=1'].map(f=>fetch(f).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
 // Three tape paths share one performance. Two loops run at different
 // lengths and octaves. A successful placement opens the high register.
 const lines=[[0.0,1.47],[1.57,1.7],[3.37,1.14],[4.61,1.88],[6.59,1.37],[8.06,1.66],[9.82,1.15],[11.07,1.34],[12.51,1.43],[14.04,1.39],[15.53,1.18],[16.81,1.19],[18.1,1.29],[19.49,1.45],[21.04,1.36],[22.5,1.35],[23.95,1.16],[25.21,1.33],[26.64,1.31],[28.05,1.42],[29.57,1.09],[30.76,1.31],[32.17,1.33],[33.6,1.28],[34.98,1.35],[36.43,1.22],[37.75,1.32],[39.17,1.34],[40.61,1.86],[42.57,1.13],[43.8,1.51],[45.41,1.4],[46.91,1.27],[48.28,1.35],[49.73,1.6],[51.43,1.31],[52.84,1.55],[54.49,1.39],[55.98,1.48],[57.56,1.06],[58.72,1.4],[60.22,1.27],[61.59,1.55],[63.24,1.26],[64.6,1.51],[66.21,1.21],[67.52,1.46],[69.08,1.58],[70.76,1.4],[72.26,1.43],[73.79,1.26],[75.15,0.65],[75.9,1.26],[77.26,1.26],[78.62,1.0],[79.72,1.32],[81.14,1.22],[82.46,1.4],[83.96,1.55],[85.61,1.5],[87.21,0.33],[87.64,1.59],[89.33,0.85],[90.28,1.05],[91.43,1.34],[92.87,1.36],[94.33,1.5],[95.93,0.98],[97.01,2.03],[99.14,1.2],[100.44,0.85],[101.39,1.23],[102.72,0.67],[103.49,1.92],[105.51,1.07],[106.68,0.93],[107.71,1.17],[108.98,1.25],[110.33,0.94],[111.37,0.71]];
 let beds=[],space,solo,lastGesture=-1,measure=0;
 function roomTone(){
  if(!bank[3]||beds.length)return;
  const now=ctx.currentTime;
  space=ctx.createGain();space.gain.value=.91;space.connect(main);
  for(let i=0;i<3;i++){
   const s=ctx.createBufferSource(),f=ctx.createGain(),pan=ctx.createStereoPanner?.();
   s.buffer=bank[3];s.loop=true;
   s.loopStart=[0,4.2,11.6][i];s.loopEnd=Math.min(s.buffer.duration,[42,39.2,38.1][i]);
   s.playbackRate.value=[1,.5,2][i];f.gain.value=0;
   let out=s.connect(f);
   if(pan){pan.pan.value=[0,-.47,.53][i];out=out.connect(pan)}
   out.connect(space);
   // Bring a different bell into earshot on entering each world.
   s.start(now,[39.05,6.1,19.4][i]-(i===0?scene%4*.12:0));beds.push(f);
  }
  openWindow(0);
 }
 function openWindow(step){
  if(!beds.length)return;
  const now=ctx.currentTime;
  const levels=[.42,.078+((scene*7)%5)*.027,step?.14:.051];
  beds.forEach((v,i)=>{
   v.gain.cancelScheduledValues(now);
   v.gain.setTargetAtTime(levels[i],now,step?.48:.84)
  })
 }
 function say(cue,x){
  const [,id,wait]=cue.split('/').map(Number);
  if(!bank[2]){
   const e=epoch,t=ctx.currentTime;
   ready[2].then(b=>{if(b&&e===epoch&&ctx.currentTime-t<1.05&&!mute&&!document.hidden)say(cue,x)});
   return
  }
  const [at,len]=lines[id],now=ctx.currentTime,when=now+wait;
  const speed=(id%2===0?.87:1.01)*[.96,1.04,1,.91,1.08][Math.abs(scene+Math.round(x))%5];
  if(solo&&solo.until>when&&id>=60)return;
  if(solo&&solo.until>now){
   solo.amp.gain.cancelScheduledValues(now);solo.amp.gain.setTargetAtTime(0,now,.021)
  }
  const src=ctx.createBufferSource(),amp=ctx.createGain(),until=when+len/speed;
  src.buffer=bank[2];src.playbackRate.value=speed;
  const volume=id<60?.55:.39;
  amp.gain.setValueAtTime(0,when);
  amp.gain.linearRampToValueAtTime(volume,when+.006);
  amp.gain.setValueAtTime(volume,until-.04);amp.gain.linearRampToValueAtTime(0,until);
  let o=src.connect(amp);
  if(ctx.createStereoPanner){let pan=ctx.createStereoPanner();pan.pan.value=cl(x*.095,-.64,.64);o=o.connect(pan)}
  o.connect(main);o.connect(send);
  if(space){
   space.gain.cancelScheduledValues(now);space.gain.setTargetAtTime(.47,now,.05);
   space.gain.setTargetAtTime(.91,until,.42)
  }
  const pair=[src,amp];voices.add(pair);
  src.onended=()=>{voices.delete(pair);src.disconnect();amp.disconnect();o.disconnect()};
  solo={amp,until};
  src.start(when,at,len)
 }
 // Calls and footsteps belong to the moving cast.
 const pets={1:7,3:0,6:1,8:3,11:11,14:10,18:5,22:6,26:10,27:10,28:10,30:2,44:10,49:10,50:5,58:10};
 function score(a){
  if(!a.hands||!ctx||mute)return;
  if(!a.held&&a.step<a.steps.length&&a.t>(last.aside??(2.8+a.i*.217%3))){
   last.aside=a.t+10.3+a.i%7;
   const pet=pets[a.i];
   if(pet!==undefined)play('live/'+pet,-lastX,.26,.94);
   else if(a.cast.some(v=>v.person))play('live/8',-3,.21,1.1,0,false,.84)
  }
  if(a.step!==measure){
   measure=a.step;openWindow(measure);
   const pet=pets[a.i];
   if(pet!==undefined&&a.step===1)play('live/'+pet,lastX,.41,1.03,.06);
   if(a.i===22&&a.step===2)play('live/5',-3,.26,1.45);
   if(a.i===3&&a.step===2)play('live/0',-4,.21,.82,.86);
   last.aside=a.t+7;
   
   if(!mute&&bank[3]){
    // Echo a resonant fragment of the performance at the point of contact.
    const start=ctx.currentTime+.018;
    const s=ctx.createBufferSource(),f=ctx.createGain();
    s.buffer=bank[3];s.playbackRate.value=[.5,1,2][(a.i+measure)%3];
    s.connect(f).connect(space);
    f.gain.setValueAtTime(0,start);f.gain.linearRampToValueAtTime(.25,start+.038);
    f.gain.exponentialRampToValueAtTime(.001,start+2.3);
    s.start(start,[38.93,6.31,20.3][(a.i*5+measure)%3]);s.stop(start+2.35);
    const pair=[s,f];voices.add(pair);s.onended=()=>{voices.delete(pair);s.disconnect();f.disconnect()}
   }
  }
  if(!a.held){lastGesture=-1;return}
  const h=a.grip;
  if(lastGesture<0){lastGesture=h;return}
  if(Math.abs(h-lastGesture)<.115)return;
  const dir=h>lastGesture;lastGesture=h;
  const part=a.steps[a.step];
  if(!part)return;
  const tex=part[4]==='spin'?'gears':part[4]===true?'brush':'rub';
  if(a.t-(last.stroke??-1)>.12){last.stroke=a.t;play(tex,lastX,part[4]===true?.056:.13,dir?1.19:.86,0,false,.135)}
 }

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
    ready=files.map((f,k)=>f.then(b=>b&&ctx.decodeAudioData(b)).then(b=>{bank[k]=b;if(k===3)roomTone();return b}).catch(()=>null));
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
  voices.clear();solo=null
 }
 function enter(i){
  stop();scene=i;measure=0;lastGesture=-1;openWindow(0);last={};anchor=undefined;lastX=0;trackTime=0;
  if(send)send.gain.value=[1,10,19,27,28,49].includes(i)?.23:i>30?.073:.14
 }
 function play(key,x,volume=1,rate=1,delay=0,back=false,duration=0){
  if(!ctx||mute||document.hidden||volume<=0)return;
  const id=typeof key==='number'?0:key.startsWith("live/")?4:1,b=bank[id],now=ctx.currentTime;
  if(!b){
   const e=epoch;ready[id].then(buf=>{if(e===epoch&&buf&&ctx.currentTime-now<.22)play(key,x,volume,rate,delay,back,duration)});
   return
  }
  if(voices.size>21||volume<.16&&voices.size>10)return;
  let span=id===4?[Number(key.slice(5))*2.5,2.47]:id?cuts[key]:[offsets[key],offsets[key+1]-offsets[key]-.008];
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
  if(!back&&cue==='brush'&&k===3&&f<.7)return; // carry noise comes from the travelled distance
  if(cue?.startsWith("voice/")){if(!back)say(cue,x);return}
  const now=ctx.currentTime,vol=cl(Math.sqrt(f)*.33,.105,.74),speed=cl(1.16/Math.sqrt(m),.55,1.65);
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
  score(a);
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
 // A tap in the wings plays the room. Horizontal position selects a
 // real bell from the score, height brings in a lower or upper octave.
 function air(x,y,amount=1){
  if(!ctx||mute||document.hidden)return;
  if(!bank[3]){
   const e=epoch;ready[3].then(b=>{if(b&&e===epoch)air(x,y,amount)});return
  }
  if(voices.size>16)return;
  const now=ctx.currentTime;
  if(now-(last.bell??-1)<.105)return;
  last.bell=now;
  const src=ctx.createBufferSource(),f=ctx.createGain(),p=ctx.createStereoPanner?.();
  src.buffer=bank[3];
  const pitch=y<.37?2:y>.66?.5:1;
  const offset=[38.94,6.38,9.84,20.36,30.04][Math.min(4,Math.floor(cl(x)*5))];
  src.playbackRate.value=pitch;
  const stop=Math.min(4.35,(src.buffer.duration-offset)/pitch-.01);
  f.gain.setValueAtTime(0,now);f.gain.linearRampToValueAtTime(.58*amount,now+.06);
  f.gain.exponentialRampToValueAtTime(.001,now+stop);
  let out=src.connect(f);
  if(p){p.pan.value=cl(x*2-1,-.88,.88);out=out.connect(p)}
  out.connect(space);out.connect(send);
  const pair=[src,f];voices.add(pair);
  src.onended=()=>{voices.delete(pair);src.disconnect();f.disconnect();out.disconnect()};
  src.start(now,offset);src.stop(now+stop+.005)
 }

 function label(){return mute?'Sound off':'Sound on'}
 function toggle(){
  mute=!mute;try{localStorage.setItem('stud-sound',mute?'off':'on')}catch{}
  if(mute)stop();
  if(main)main.gain.setTargetAtTime(mute?0:.88,ctx.currentTime,.015);
  if(!mute){wake();play(0,0,.37,1)}
  $('audioBtn').textContent=label()
 }
 for(let type of ['pointerdown','touchend','keydown','click'])addEventListener(type,wake,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();ctx?.suspend().catch(()=>{})}else if(ctx&&!mute)wake()});
 return {enter,play,air,hit,travel,end,stop,label,toggle}
})();
