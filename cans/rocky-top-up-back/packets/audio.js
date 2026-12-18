// audio@1 consumes a host context and return. Never creates or resumes a context.
// Local sources own P1…P5. P0 and P6 are permanent host sends and stay untouched.
export default function sound(host,bounds){
 const planes=['Soma','Blades','Foley','Sonsigns','Room Shells','Horizons','Abyss/Sky'];
 const ctx=host?.context,output=host?.destination,active=!!(ctx&&output),owned=new Set(),sources=new Set(),bus={};
 let seed=97813,closed=false,storm=false,level=0,room=null,x=0,z=0,next=0,wind,fall,wet,delay,feedback,cut,returnGain;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 function node(n,to){owned.add(n);if(to)n.connect(to);return n}
 function gain(value,to){const n=node(ctx.createGain(),to);n.gain.value=value;return n}
 function set(p,v,t=.08){p.setTargetAtTime(v,ctx.currentTime,t)}
 function noise(freq,plane){
   const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),v=buf.getChannelData(0);
   for(let j=0;j<v.length;j++)v[j]=random()*2-1;
   const vol=gain(0,bus[plane]),filter=node(ctx.createBiquadFilter(),vol);filter.type='bandpass';filter.frequency.value=freq;
   const src=node(ctx.createBufferSource(),filter);src.buffer=buf;src.loop=true;src.start();sources.add(src);return vol.gain;
 }
 if(active){
   returnGain=gain(0,output);
   for(let i=1;i<=5;i++)bus[i]=gain(.72,returnGain);
   feedback=gain(.34);delay=node(ctx.createDelay(1),feedback);feedback.connect(delay);
   wet=gain(.32,bus[4]);delay.connect(wet);cut=node(ctx.createBiquadFilter(),delay);
   cut.type='lowpass';cut.frequency.value=15000;
   for(const p of [1,2,3,5])bus[p].connect(cut);
   wind=noise(3600,1);fall=noise(370,5);
 }
 const voices={
   metal:[2,930,.54,[1,1.74,2.67]],clay:[2,295,.23,[1,1.41,2.17]],gravel:[2,1670,.075,[1,1.38,1.82,3.1]],water:[2,668,.16,[1,1.17]],
   keg:[3,120,.32,[1,2.18]],banjo:[3,329,.44,[1,2,3,4]],tab:[3,1960,.18,[1,1.83]],dulcimer:[3,293.66,1.35,[1,1.5,2,3]],
   train:[5,232,2.1,[1,1.22,1.47]],crow:[5,536,.42,[1,1.96,2.95]],blade:[1,1900,.053,[1,1.61]]
 };
 function roomAt(X,Z){return bounds.rooms.find(([,a,b,c,d])=>X>a&&X<c&&Z>b&&Z<d)}
 function emit(id,X=x,Z=z){
   if(closed||!voices[id])return;
   const [plane,freq,duration,partials]=voices[id],d=Math.hypot(X-x,Z-z);
   const occluded=roomAt(X,Z)!==room,arrival=d/343,echo=arrival+(room?.[5]||1)*.102+.072;
   const hit={plane,arrival,echo,cutoff:occluded?bounds.wallHz:15000};
   if(!active||level<=0)return hit;
   for(const reflected of [false,true]){
     const start=ctx.currentTime+(reflected?echo:arrival),attenuation=(reflected?.27:1)/(1+d/(plane===5?68:13));
     const filter=node(ctx.createBiquadFilter(),bus[plane]);filter.type='lowpass';filter.frequency.value=hit.cutoff;
     let remaining=partials.length;
     partials.forEach((ratio,k)=>{
       const env=gain(0,filter),src=node(ctx.createOscillator(),env),t=start+(id==='gravel'?random()*.118:0);
       const f=freq*ratio*(.984+.032*random());src.frequency.value=f;
       if(id==='water'||id==='crow'||id==='keg'){src.frequency.setValueAtTime(f,t);src.frequency.exponentialRampToValueAtTime(f*(id==='water'?1.87:.68),t+duration)}
       env.gain.setValueAtTime(.00001,t);env.gain.linearRampToValueAtTime(.08*attenuation/(k+1),t+.005);
       env.gain.exponentialRampToValueAtTime(.00001,t+duration);
       sources.add(src);src.onended=()=>{sources.delete(src);src.disconnect();owned.delete(src);env.disconnect();owned.delete(env);if(!--remaining){filter.disconnect();owned.delete(filter)}};
       src.start(t);src.stop(t+duration+.01);
     });
   }
   return hit;
 }
 function update(dt,t,pos,near,pour){
   if(closed)return;
   const moving=Math.hypot(pos.x-x,pos.z-z)>.005;
   x=pos.x;z=pos.z;room=roomAt(x,z);
   level=near?1:0;storm=!!pour;
   if(!active)return;
   const rt=storm?.12:room?.[5]||.43,lag=room?.[0]==='gorge'?.127:.053;
   // Evacuated Container Collapse shortens room tails and drains the wet return.
   set(delay.delayTime,lag);set(feedback.gain,Math.pow(.001,lag/rt));set(wet.gain,storm?.012:room?.39:.08);
   set(cut.frequency,room?bounds.wallHz:15000);set(returnGain.gain,level);
   set(fall,.095/(1+Math.hypot(x+10,z+88)/37));set(wind,moving?.061:.009);
   if(near&&t>=next){emit(random()<.5?'train':'crow',0,-123);next=t+13+random()*23}
 }
 function dispose(){
   if(closed)return;closed=true;
   for(const src of sources){src.onended=null;try{src.stop()}catch{}}
   for(const n of owned)n.disconnect();
   sources.clear();owned.clear();
 }
 return {planes,active,update,emit,dispose,get state(){return {room:room?.[0],storm,rt60:storm?.12:room?.[5]||.43,nodes:owned.size,sources:sources.size}}};
}
