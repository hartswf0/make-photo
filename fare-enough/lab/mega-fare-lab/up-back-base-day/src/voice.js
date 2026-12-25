 /* ---------- VOICES. Every animal, everything in the water and every slopling has its own, made from a throat and a mouth: a buzz, two resonances that move, and breath.
    They speak when something happens to them, and now and then when you are close. One idle voice at a time, never a chorus. ---------- */
 const VOX=(()=>{let nb=null,said=0,idleT=3,busy=[];const cool=new Map();
  const noise=()=>{const c=audio.ctx;if(!nb){nb=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rand()*2-1}return nb};
  const curve=(p,L,t,d,k=1)=>{p.setValueAtTime(L[0]*k,t);for(let i=1;i<L.length;i++)p.linearRampToValueAtTime(L[i]*k,t+d*i/(L.length-1))};
  /* one sound of the throat. f: pitch path; m: [mouth paths]; a: loudness; b: breath; r: rattle in Hz; w: wave */
  const say=(t,d,{f,m=[[700],[1300]],a=.2,b=0,r=0,rd=.6,w='sawtooth',at=.018,q=5},vol)=>{const {ctx,mix}=audio,g_=ctx.createGain(),src=[];g_.gain.setValueAtTime(.0001,t);g_.gain.linearRampToValueAtTime(a*vol,t+Math.min(at,d*.3));g_.gain.setValueAtTime(a*vol,t+d*.55);g_.gain.linearRampToValueAtTime(.0001,t+d);
   const mouth=m.map(path=>{const F=ctx.createBiquadFilter();F.type='bandpass';F.Q.value=q;curve(F.frequency,path,t,d);F.connect(g_);return F});const body=ctx.createBiquadFilter();body.type='lowpass';body.frequency.value=Math.max(...f)*1.6;const bg=ctx.createGain();bg.gain.value=.35;body.connect(bg).connect(g_);
   const o=ctx.createOscillator();o.type=w;curve(o.frequency,f,t,d);for(const F of mouth)o.connect(F);o.connect(body);src.push(o);
   if(b){const n=ctx.createBufferSource(),ng=ctx.createGain();n.buffer=noise();n.loop=true;ng.gain.value=b;n.connect(ng);for(const F of mouth)ng.connect(F);src.push(n)}
   let out=g_;if(r){const am=ctx.createGain(),l=ctx.createOscillator(),lg=ctx.createGain();am.gain.value=1-rd/2;l.type='triangle';l.frequency.value=r;lg.gain.value=rd/2;l.connect(lg).connect(am.gain);g_.connect(am);out=am;src.push(l)}
   out.connect(mix);for(const s of src){s.start(t);s.stop(t+d+.03)}return d};
  const J=(k=.08)=>1+(rand()*2-1)*k,V_={
   Elephant:(t,v,h)=>say(t,.71,{f:[178,345,455,284,158],m:[[560,1320,510],[1770,2030,1120]],a:.16,b:.23,r:23,rd:.16,at:.07},v),
   Mammoth:(t,v,h)=>say(t,.85,{f:[87,155,178,101,67],m:[[273,550,244],[875,1240,682]],a:.29,b:.45,r:18,rd:.32,at:.065},v),
   Toad:(t,v,h)=>say(t,.42,{f:[179,235,146],m:[[397,850,533],[990,1320,922]],a:.17,b:.22,r:37,rd:.76},v),
   Dog:(t,v,h)=>{const n=h==='idle'?1:h==='hurt'?1:2;if(h==='hurt')return say(t,.34,{f:[620,880,520],m:[[900,1300,800],[2000,1700]],a:.2},v);let e=0;for(let i=0;i<n;i++)e=.2*i,say(t+e,.15,{f:[210*J(),330,170],m:[[500,900,480],[1300,1500,1100]],a:.36,b:.28,at:.008,q:3},v);return e+.16},
   Cat:(t,v,h)=>h==='hurt'?say(t,.42,{f:[700,980,620],m:[[1100,1600,900],[2500,2200]],a:.2,b:.12},v):say(t,.62*J(),{f:[430,560,600,400],m:[[600,1000,1250,650],[1900,1700,1500,1100]],a:.21},v),
   Donkey:(t,v,h)=>{const n=h==='idle'?1:2;let e=0;for(let i=0;i<n;i++){say(t+e,.34,{f:[520,690,640],m:[[900,1200],[2100,1900]],a:.15,b:.4,r:31,rd:.4},v);e+=.36;say(t+e,.46,{f:[300,250,190],m:[[720,620,480],[1200,1000]],a:.34,b:.16,r:24,rd:.5},v);e+=.5}return e},
   Raccoon:(t,v,h)=>{const n=h==='idle'?4:7;for(let i=0;i<n;i++)say(t+i*.075,.055,{f:[430*J(.12),350],m:[[800],[1700]],a:.22,b:.3,r:60},v);return n*.075},
   Squirrel:(t,v,h)=>{const n=h==='idle'?3:5;for(let i=0;i<n;i++)say(t+i*.12,.05,{f:[760,430],m:[[1300,800],[2300]],a:.17,b:.35},v);if(h!=='idle')say(t+n*.12,.26,{f:[620,480,560],m:[[1100,900]],a:.13,b:.3,r:38},v);return n*.12+.26},
   Rat:(t,v)=>{for(let i=0;i<2;i++)say(t+i*.11,.07,{f:[900,1250,1000],m:[[1500],[2400]],a:.09,w:'triangle'},v);return .22},
   Turtle:(t,v)=>{say(t,.42,{f:[92,80],m:[[480,380],[900]],a:.16,b:1.1},v);return say(t+.3,.22,{f:[130,100],m:[[340]],a:.22},v)+.3},
   Frog:(t,v)=>{say(t,.17,{f:[165,190],m:[[520,760],[1250]],a:.3,r:46,rd:.9},v);return .2+say(t+.2,.26,{f:[200,150],m:[[820,560],[1500]],a:.3,r:52,rd:.9},v)},
   Bird:(t,v,h)=>{const n=h==='idle'?2:3;for(let i=0;i<n;i++)say(t+i*.2,.15,{f:[1500,1050,980],m:[[1300]],a:.09,w:'sine',q:1},v);return n*.2},
   gator:(t,v,h)=>say(t,h==='bite'?.5:1.05,{f:[74,88,60],m:[[300,430,260],[760,600]],a:.5,b:.3,r:19,rd:.85,at:.08,q:3},v),
   thing:(t,v)=>{say(t,.7,{f:[120,170,84],m:[[360,620,300],[1000,700]],a:.36,b:.5,r:27,rd:.7,q:4},v);return .7},
   orca:(t,v)=>{for(let i=0;i<4;i++)say(t+i*.05,.02,{f:[900,500],m:[[1400]],a:.13,b:.5},v);return .25+say(t+.25,.62,{f:[520,880,760,980],m:[[900,1200]],a:.13,w:'sine',q:1},v)},
   jaws:(t,v)=>{say(t,.22,{f:[120,62],m:[[260,160]],a:.4,b:.5,q:2},v);return .16+say(t+.16,.07,{f:[150,70],m:[[620],[1100]],a:.4,b:.9,at:.004,q:2},v)},
   angler:(t,v)=>say(t,1.1,{f:[196,185,208,174],m:[[420,300]],a:.2,w:'triangle',r:5.5,rd:.6,at:.2},v),
   fish:(t,v)=>{for(let i=0;i<3;i++)say(t+i*.1,.07,{f:[240,520],m:[[500,800]],a:.13,w:'sine',q:1.5},v);return .3}};
  V_.shark=V_.hammer=V_.marlin=V_.jaws;
  /* the sloplings talk nonsense, each in its own voice: Orange round and quick, Purple slow and through the nose, Black deep, Yellow small and high */
  const TALK=[{p:215,s:.105,m:[[[620,420],[900,760]],[[420,640],[820,1050]],[[520,520],[950,1300]]],w:'sawtooth'},{p:142,s:.17,m:[[[340,480],[1500,1100]],[[480,330],[1150,1650]]],w:'sawtooth'},{p:92,s:.15,m:[[[420,560],[780,900]],[[560,380],[900,700]]],w:'sawtooth'},{p:330,s:.09,m:[[[420,900],[2000,1500]],[[850,500],[1500,1900]],[[600,700],[1300,1700]]],w:'triangle'},{p:112,s:.17,m:[[[560,700],[1050,1250]],[[700,430],[1200,900]],[[380,560],[1600,1150]]],w:'sawtooth'},{p:262,s:.13,m:[[[500,800],[1400,1800]],[[780,480],[1700,1200]]],w:'sawtooth'},{p:112,s:.17,m:[[[560,700],[1050,1250]]],w:'sawtooth'},{p:62,s:.24,m:[[[380,620],[760,980]],[[600,360],[1000,720]],[[320,520],[900,640]]],w:'sawtooth'}];
  const slop=(i,t,v,h)=>{const K=TALK[i]||TALK[0],P=K.p*J(.07);if(h==='hit')return say(t,.34,{f:[P*1.5,P*2.3,P*1.1],m:[[700,1000,560],[1500,1300]],a:.3,b:.12},v);if(h==='fly')return say(t,.75,{f:[P*1.5,P*2.4,P*2.1,P*1.2],m:[[500,900,800,420],[1300,1600,1100]],a:.24},v);if(h==='land')return say(t,.13,{f:[P*1.1,P*.7],m:[[520,330],[900]],a:.34,b:.35,at:.006},v);if(h==='fear'){say(t,.1,{f:[P*1.5,P*1.8],m:[[600,850],[1500]],a:.24},v);return .12+say(t+.12,.16,{f:[P*1.9,P*1.5],m:[[850,600],[1500]],a:.26},v)}
   const n=h==='poke'?2:2+Math.floor(rand()*3),up=rand()<.4;let e=0;for(let q=0;q<n;q++){const M=K.m[Math.floor(rand()*K.m.length)],d=K.s*J(.25),l=q===n-1,f0=P*(1+.16*sin(q*2.1+P));say(t+e,d*(l?1.5:1),{f:l?[f0,up?f0*1.4:f0*.76]:[f0,f0*J(.1)],m:M,a:h==='poke'?.26:.17,b:.05,w:K.w},v);e+=d*(l?1.5:1)+.02}return e};
  /* how loud from here, and whether there is room to speak */
  const loud=(x,z,R=26)=>{const e=me();return clamp(1-length(x-e.x,z-e.z)/R)},go=(fn,v,pri)=>{if(!audio||!sound||v<.05)return false;const c=audio.ctx,t=c.currentTime+.01;busy=busy.filter(x=>x>t&&x<t+4);if(busy.length>=(pri?4:1))return false;const d=fn(t,Math.min(1,v)*1.7);said++;busy.push(t+(d||.3));return true};
  const ok=(k,s)=>{const c=cool.get(k)??-9;if(clock<c&&c-clock<30)return false;cool.set(k,clock+s);return true};
  const nameOf_=h=>h.bio_?(h.m?.thing?'thing':h.kind):h.a?.bird?'Bird':h.name;
  const animal=(h,how='hi')=>{const n=nameOf_(h),f=V_[n];if(!f)return;const p=h.bio_?h:h.root.position,mine=soul?.q===h||aboard?.sub===h;if(!ok(h,how==='idle'?9:mine?.7:1.6))return;return go((t,v)=>f(t,v,how),mine?1:loud(p.x,p.z)*(n==='Bird'?.6:1),how!=='idle')};
  const toon=(o,how='hi')=>{const i=o.toon??o.i,x=o.pos?o.pos.x:o.x,z=o.pos?o.pos.z+shore.OZ:o.z,mine=soul?.p===o;if(!ok(o,how==='idle'?7:how==='fly'||how==='land'?.5:.9))return;return go((t,v)=>slop(i,t,v*1.3,how),mine?1:loud(x,z),how!=='idle')};
  /* watch for the moments that deserve a sound */
  let was=null;const seen=new Map(),edge=(k,v)=>{const o=seen.get(k);seen.set(k,v);return v&&!o};
  const step=dt=>{if(!audio||!sound||film)return;const now=soul?.q||soul?.p||aboard?.sub||null;if(now!==was){was=now;if(now){cool.delete(now);if(isP(now)){if(now.toon!==undefined)toon(now)}else if(now.bio_||now.a)animal(now)}}
   for(const q of herd.targets()){if(!q.root.visible)continue;if(edge(q,!!q.a.leap)&&(soul?.q===q||rand()<.4))animal(q,'jump');const f=(q.a.fear||0)>1.1;if(edge(q.a,f)&&soul?.q!==q&&loud(q.root.position.x,q.root.position.z,14)>.05)animal(q,'fear')}
   for(const s of bios)if(!s.dead&&edge(s,s.bt>.05))animal(s,'bite');
   for(const p of TOYS.four){const r=!!p.rag;if(edge(p,r))toon(p,'hit');if(edge(p.tt,!!p.tt.air&&!r)&&soul?.p===p)toon(p,'poke')}
   if((idleT-=dt)<0){idleT=4.5+rand()*5;const L=[],e=me();for(const m of TOYS.mob)if(m.see&&m.st!=='fly'&&m.st!=='held'&&dist(e,m)<17)L.push([m,1]);for(const p of TOYS.four)if(!p.rag&&length(p.pos.x-e.x,p.pos.z+shore.OZ-e.z)<20)L.push([p,1],[p,1]);for(const q of herd.targets())if(q.root.visible&&!q.rag&&!q.a.bird&&dist(e,q.root.position)<20)L.push([q,0],[q,0]);const sub=aboard?.sub;if(sub?.bio_)L.push([sub,0]);if(L.length){const [o,t]=L[Math.floor(rand()*L.length)];t?toon(o,'idle'):animal(o,'idle')}}};
  api.vox=(q,a)=>animal(q,a==='land'?'land':a==='angry'?'fear':'hurt');
  return{step,animal,toon,V_,slop,go,get said(){return said}}})();
