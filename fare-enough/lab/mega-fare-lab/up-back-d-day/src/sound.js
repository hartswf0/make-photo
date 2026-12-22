/* SOUND. Everything is synthesised here: no recordings, no network.
   How it is put together:
   1. BAKE   short sounds and loops are computed once as arrays (modal resonators, filtered noise, a small
             formant voice). Playing one costs four audio nodes, which is what makes 40 events a second possible on a phone.
   2. GRAPH  D.soundGraph(audioContext) builds buses, beds and engine voices for ANY context, live or offline.
   3. CONTROL graph.update() reads the sea, the craft, the beasts and the ropes once a frame and moves gains and pitches.
   4. EVENTS D.events drives the one-shots.
   Nothing here writes to the simulation or takes numbers from D.rnd, so sound cannot change D.hash(). */
'use strict';
(()=>{
const TAU=Math.PI*2,SR=32000,clamp=D.clamp,sm=D.sm,mix=D.mix;
let rng=D.makeRng(0x50554E44);const live=rng,rr=(a,b)=>a+(b-a)*rng();
const num=(x,d=0)=>typeof x==='number'&&isFinite(x)?x:d;

/* ================= 1. BAKE ================= */
const buf=s=>new Float32Array(Math.max(1,Math.round(s*SR)));
/* RBJ biquad run over an array, in place. Two passes over loops so that the join is seamless. */
function filt(a,type,f,q=.7,loop=false){
 const w=TAU*Math.min(f,SR*.45)/SR,c=Math.cos(w),al=Math.sin(w)/(2*q),n=1+al;let b0,b1,b2;
 if(type==='lp'){b0=(1-c)/2;b1=1-c;b2=b0}else if(type==='hp'){b0=(1+c)/2;b1=-1-c;b2=b0}else{b0=al;b1=0;b2=-al}
 b0/=n;b1/=n;b2/=n;const a1=-2*c/n,a2=(1-al)/n;let z1=0,z2=0;
 if(loop)for(let i=a.length>>1;i<a.length;i++){const x=a[i],y=b0*x+z1;z1=b1*x-a1*y+z2;z2=b2*x-a2*y}
 for(let i=0;i<a.length;i++){const x=a[i],y=b0*x+z1;z1=b1*x-a1*y+z2;z2=b2*x-a2*y;a[i]=y}return a}
const white=s=>{const a=buf(s);for(let i=0;i<a.length;i++)a[i]=rng()*2-1;return a};
const band=(s,type,f,q,loop)=>filt(white(s),type,f,q,loop);
const env=(a,f)=>{for(let i=0;i<a.length;i++)a[i]*=f(i/SR);return a};
const add=(a,b,g=1,at=0,wrap=false)=>{const o=Math.round(at*SR),n=a.length;for(let i=0;i<b.length;i++){let k=i+o;if(k>=n){if(!wrap)break;k%=n}a[k]+=b[i]*g}return a};
const norm=(a,p=.9)=>{let m=1e-9,d=0;for(const x of a)d+=x;d/=a.length;for(let i=0;i<a.length;i++){a[i]-=d;m=Math.max(m,Math.abs(a[i]))}for(let i=0;i<a.length;i++)a[i]*=p/m;return a};
const tail=a=>{const n=Math.min(200,a.length);for(let i=0;i<n;i++)a[a.length-1-i]*=i/n;return a}; // no click at the end
/* add one decaying sine, optionally gliding: the modal resonator */
function mode(a,f,dec,amp,at=0,glide=0){let p=rng()*.6;const o=Math.round(at*SR),n=Math.min(a.length-o,Math.ceil(dec*7*SR)),k=Math.exp(-1/(dec*SR)),up=.0006*SR;let e=amp;
 for(let i=0;i<n;i++){a[o+i]+=Math.sin(p)*e*(i<up?i/up:1);p+=TAU*(f*(1+glide*Math.exp(-i/SR/.03)))/SR;e*=k}return a}
/* noise burst with attack and decay */
const burst=(s,type,f,q,att,dec)=>env(band(s,type,f,q),t=>(t<att?t/att:1)*Math.exp(-Math.max(0,t-att)/dec));
/* bubbles are gas pockets ringing at their own size (Minnaert), pitch rising as they reach the surface */
function bubbles(a,n,f0,f1,g,wrap){for(let i=0;i<n;i++){const f=f0*Math.pow(f1/f0,rng()),d=rr(4,13)/f,b=buf(d*5),r=rr(.05,.35);let p=0,e=1;const k=Math.exp(-1/(d*SR));
 for(let j=0;j<b.length;j++){b[j]=Math.sin(p)*e*Math.min(1,j/20);e*=k;p+=TAU*f*(1+r*j/b.length)/SR}add(a,b,g*rr(.2,1)*Math.pow(f0/f,.4),rng()*(a.length/SR-(wrap?0:d*5)),wrap)}return a}
/* a throat: glottal pulses plus breath through three formants. f(t) pitch in Hz, e(t) loudness, forms(t) -> [[hz,q,gain]..] fixed */
function throat(s,f,e,forms,breath=.15,rough=0){const src=buf(s);let p=0,jit=1;
 for(let i=0;i<src.length;i++){const t=i/SR;p+=f(t)*jit/SR;if(p>=1){p-=1;jit=1+rr(-rough,rough)}const g=p<.6?Math.sin(Math.PI*p/.6)**2*(1-p):0;src[i]=((g-.22)*(1-breath)+(rng()*2-1)*breath*.6)*e(t)}
 const o=buf(s);for(const[hz,q,g]of forms)add(o,filt(src.slice(),'bp',hz,q),g);return tail(norm(o))}
const bump=(a,s,r)=>t=>sm(0,a,t)*(1-sm(s-r,s,t)); // rise in a, end at s, release r

/* Loops. Each is written so that its end joins its start. */
const LOOPS={
 crash(){const a=band(3.7,'lp',1500,.5,true),b=band(3.7,'bp',520,.6,true);return norm(add(a,b,1.4))},
 wash(){const a=band(3.1,'bp',1500,.45,true);const n=a.length;for(let i=0;i<n;i++)a[i]*=1+.35*Math.sin(TAU*7*i/n)+.25*Math.sin(TAU*17*i/n+1);return norm(a)},
 drain(){const a=band(2.7,'hp',3200,.6,true);for(let i=0;i<a.length;i++)a[i]*=.22;return norm(bubbles(a,480,900,5200,.8,true))},
 rumble(){const a=band(4.9,'lp',130,.6,true);return norm(filt(a,'hp',38,.7,true))},
 wind(){return norm(band(5.3,'bp',420,.5,true))},
 /* 48 firings at 60 a second. Smooth is a loafing engine; rough is the same firings with combustion knock and uneven cylinders. */
 dieselSoft(){return diesel(.12,.12)},dieselHard(){return diesel(.45,1)},
 ratchet(){const a=buf(.8);for(let i=0;i<16;i++){const t=i*.05;mode(a,1450,.006,.8,t);mode(a,620,.01,.7,t);add(a,burst(.02,'bp',2600,1,.0005,.004),.6,t)}add(a,band(.8,'bp',300,1,true),.25);return norm(a)}
};
function diesel(vary,knock){const n=48,per=1/60,a=buf(n*per),cyl=[1,.86,1.1,.8,1.04,.93];
 for(let i=0;i<n;i++){const v=1+(cyl[i%6]-1)*vary*4+rr(-vary,vary)*.4,t=(i+rr(-vary,vary)*.05)*per+per,o=buf(.03);mode(o,78,.011,.6);mode(o,190,.008,1);mode(o,390,.006,.8);mode(o,640,.003,.6);
  add(a,o,v,t,true);if(knock>.2){add(a,burst(.016,'bp',1300,1.2,.0004,.003),knock*v*4.4,t,true);add(a,burst(.012,'bp',2700,1.5,.0003,.002),knock*v*3.4,t+.0015,true)}}
 norm(a);for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*2.4);return norm(a)}// squash the peaks: every firing counts

/* What each material does when struck. modes: [Hz, decay s, level]; noise: [band Hz, decay s, level]; hard: how short the contact is. */
const MAT={
 iron:{hard:1,modes:[[143,.16,.9],[231,.42,1],[392,.5,.8],[617,.38,.7],[981,.3,.55],[1523,.2,.45],[2310,.13,.3],[3480,.07,.2]],noise:[3000,.006,.5]},
 wood:{hard:.6,modes:[[172,.05,1],[318,.045,.9],[655,.028,.6],[1120,.016,.35]],noise:[900,.012,.5]},
 pail:{hard:.55,modes:[[268,.09,1],[446,.12,.9],[731,.08,.6],[1190,.05,.4],[1870,.025,.2]],noise:[1800,.008,.35]},
 rubber:{hard:.15,modes:[[68,.07,1],[133,.05,.9],[262,.03,.7],[410,.02,.4]],noise:[500,.03,.5]},
 sand:{hard:.05,modes:[[82,.03,.3]],noise:[700,.06,3]},
 brick:{hard:.9,modes:[[1180,.018,.7],[1940,.014,1],[2870,.011,.8],[4350,.007,.5]],noise:[4200,.006,.8]}
};
const ALIAS={steel:'iron',metal:'iron',chain:'iron',hull:'iron',rust:'iron',bus:'iron',timber:'wood',plank:'wood',crate:'wood',stake:'wood',canvas:'rubber',plastic:'pail',bucket:'pail',tyre:'rubber',tyres:'rubber',tire:'rubber',ground:'sand',mud:'sand',stone:'brick',concrete:'brick',lego:'brick',flesh:'rubber',person:'rubber'};
const bodyMat=(b,m)=>b?.cargo==='pail'?'pail':matOf(b?.cargo==='crate'?'wood':m);
const matOf=m=>MAT[m]?m:ALIAS[m]||'iron';
const strike=m=>{const M=MAT[m],last=Math.max(...M.modes.map(x=>x[1])),a=buf(Math.min(1.8,Math.max(.12,last*4.5)));for(const[f,d,g]of M.modes)mode(a,f*rr(.985,1.015),d,g);
 const[nf,nd,ng]=M.noise;add(a,burst(Math.min(a.length/SR,nd*8),m==='sand'?'lp':'bp',nf,.7,.0008,nd),ng*1.6);return tail(norm(a))};

/* One-shots. */
const HAH=[[640,5,1],[1150,7,.6],[2500,8,.25]],HEY=[[470,5,1],[1900,9,.5],[2600,9,.3]],OH=[[430,5,1],[820,7,.7],[2400,8,.12]],MM=[[260,4,1],[1000,6,.15],[2200,8,.06]];
const SHOTS={
 breaker(){const a=burst(2.2,'lp',1100,.6,.09,.5);add(a,a.slice(),1);add(a,burst(2.2,'hp',1800,.6,.16,.6),.35);mode(a,62,.18,.3,.03,.5);return tail(norm(a))},
 splash(){const a=burst(.9,'bp',1100,.5,.008,.13);add(a,burst(.9,'hp',2600,.6,.03,.2),.4);bubbles(a,26,350,1500,.25);return tail(norm(a))},
 slap(){const a=burst(1.5,'lp',3200,.6,.002,.07);mode(a,84,.12,.4,0,.6);mode(a,151,.08,.35);add(a,burst(1.5,'bp',1500,.5,.05,.3),1);bubbles(a,30,300,1200,.12);return tail(norm(a))},
 land(){const a=burst(1.1,'lp',700,.7,.003,.08);add(a,a.slice(),.8);mode(a,54,.13,.45,0,.7);for(const[f,d,g]of MAT.iron.modes.slice(0,5))mode(a,f*.62,d*.45,g*.3);add(a,burst(.7,'bp',1900,.5,.03,.12),.25,.04);return tail(norm(a))},
 slam(){const a=burst(1,'lp',420,.8,.006,.1);mode(a,63,.15,.4,0,.3);mode(a,118,.12,.45);mode(a,231,.12,.25);add(a,burst(.9,'bp',900,.5,.03,.16),.3);return tail(norm(a))},
 chain(){const a=buf(2.6);let t=0;while(t<2.5){const f=rr(1700,4600);mode(a,f,rr(.008,.03),rr(.3,1),t);mode(a,f*1.53,.01,.4,t);add(a,burst(.02,'bp',3600,.8,.0004,.004),rr(.2,.7),t);t+=rr(.012,.05)}return tail(norm(a))},
 crunch(){const a=buf(1.5);let t=0;while(t<1.45){const e=Math.exp(-t/.5);add(a,burst(.05,'bp',rr(380,2300),1.1,.001,rr(.004,.016)),rr(.2,1)*e,t);t+=rr(.002,.012)}add(a,burst(1.5,'lp',420,.6,.03,.4),.9);return tail(norm(a))},
 stepDry(){const a=burst(.2,'bp',950,.6,.018,.03);add(a,burst(.2,'lp',220,.7,.004,.025),.7);return tail(norm(a))},
 stepWet(){const a=burst(.24,'bp',620,.8,.006,.028);add(a,burst(.16,'bp',2100,.9,.02,.03),.5,.055);mode(a,130,.02,.6);return tail(norm(a))},
 stepDeck(){const a=buf(.3);mode(a,148,.035,1);mode(a,263,.05,.5);mode(a,590,.025,.25);add(a,burst(.05,'lp',1500,.7,.001,.01),.5);return tail(norm(a))},
 wade(){const a=burst(.55,'bp',760,.6,.07,.1);add(a,burst(.5,'hp',2500,.6,.1,.08),.25);bubbles(a,14,420,1700,.3);return tail(norm(a))},
 creak(){const a=buf(.34);let t=.01,d=.0085;while(t<.31){const g=Math.sin(Math.PI*t/.32);mode(a,760,.004,g,t);mode(a,1290,.003,g*.6,t);mode(a,2050,.002,g*.3,t);t+=d*rr(.9,1.1);d*=1.012}return tail(norm(a))},
 snap(){const a=burst(.6,'hp',1700,.6,.0004,.012);mode(a,196,.14,.7,.004,1.4);mode(a,393,.09,.4,.004,1.2);add(a,burst(.3,'bp',900,.7,.02,.05),.35,.03);return tail(norm(a))},
 bite(){const a=buf(.7);for(let i=0;i<7;i++)add(a,burst(.05,'bp',rr(700,2400),1.3,.0006,.009),rr(.5,1),i*.028+rr(0,.01));mode(a,92,.05,.45);mode(a,520,.12,.35,.05);mode(a,1240,.09,.25,.09);return tail(norm(a))},
 crush(){const a=buf(1.6);let t=0;while(t<1.2){const e=1-t/1.5,f=rr(190,1500);mode(a,f,rr(.03,.16),rr(.2,.8)*e,t,rr(-.1,.25));add(a,burst(.05,'bp',rr(900,3400),1,.001,.012),rr(.2,.9)*e,t);t+=rr(.012,.09)}mode(a,64,.16,.5);return tail(norm(a))},
 bail(){const a=buf(1.1);const s=env(band(.5,'bp',520,1),t=>Math.sin(Math.PI*clamp(t/.4))**2);add(a,s,1);add(a,burst(.6,'bp',1500,.6,.05,.12),.8,.42);bubbles(a,34,300,1300,.35);return tail(norm(a))},
 dig(){const a=env(band(.5,'bp',1500,.6),t=>sm(0,.12,t)*(1-sm(.18,.3,t))*(1+.5*Math.sin(t*210)));add(a,burst(.2,'lp',360,.7,.004,.04),1.2,.3);return tail(norm(a))},
 gurgle(){const a=buf(2.8);bubbles(a,70,95,520,.9);add(a,env(band(2.8,'lp',300,.8),t=>sm(0,.5,t)*(1-sm(1.6,2.8,t))),.8);return tail(norm(a))},
 groan(){const a=buf(1.9);let p=0;for(let i=0;i<a.length;i++){const t=i/SR,f=88-26*sm(.1,1.5,t)+5*Math.sin(t*11);p+=f/SR;a[i]=((p%1)*2-1)*sm(0,.2,t)*(1-sm(1.1,1.9,t))*(1+.6*(rng()-.5))}const o=filt(a.slice(),'bp',310,5);add(o,filt(a.slice(),'bp',690,8),.7);add(o,filt(a,'lp',160,.7),.5);return tail(norm(o))},
 hup(){return throat(.24,t=>150+190*sm(0,.14,t),bump(.02,.22,.09),HAH,.18,.02)},
 hey(){return throat(.42,t=>265-95*sm(.08,.4,t)+25*sm(0,.06,t),bump(.03,.4,.2),HEY,.15,.02)},
 oh(){return throat(.38,t=>190+90*Math.sin(Math.PI*clamp(t/.36)),bump(.04,.36,.16),OH,.14,.015)},
 grunt(){return throat(.27,t=>132-34*sm(.03,.25,t),bump(.012,.25,.17),HAH,.34,.07)},
 breath(){const a=env(white(.5),bump(.09,.46,.3)),o=filt(a.slice(),'bp',900,1.2);add(o,filt(a,'bp',2100,1.5),.6);return tail(norm(o))},
 bray(){const a=buf(2.3);// in-breath squeal, out-breath honk, twice and tiring
  for(const[t,g]of[[0,.8],[.86,1],[1.62,.6]]){add(a,throat(.34,x=>520+190*sm(0,.25,x),bump(.05,.33,.1),[[900,5,1],[1900,7,.7],[3100,7,.3]],.4,.05),.55*g,t);
   add(a,throat(.5,x=>235-60*sm(.1,.5,x),bump(.03,.48,.2),[[620,4,1],[1250,5,.8],[2500,7,.3]],.16,.09),g,t+.33)}return tail(norm(a))},
 bark(){const a=throat(.2,t=>330+260*sm(0,.03,t)-330*sm(.05,.18,t),bump(.006,.19,.12),[[720,3,1],[1500,4,.8],[2700,6,.3]],.25,.09);return a},
 yip(){return throat(.15,t=>620+280*sm(0,.05,t)-300*sm(.06,.14,t),bump(.006,.14,.08),[[1100,3,1],[2100,5,.6]],.18,.05)},
 chitter(){const a=buf(.95);let t=0,i=0;while(t<.85){const f=1150+260*Math.sin(i*1.9)+rr(-90,90);add(a,throat(.036,x=>f*(1+.35*x/.036),bump(.004,.034,.02),[[1500,3,1],[3000,4,.6]],.3,.03),.5+.5*Math.sin(Math.PI*t/.9),t);t+=rr(.042,.056);i++}return tail(norm(a))},
 munch(){const a=buf(.95);for(let k=0;k<3;k++)for(let i=0;i<5;i++)add(a,burst(.05,'bp',rr(500,1900),1.2,.001,.01),rr(.3,1),k*.3+i*.018);return tail(norm(filt(a,'lp',2600,.7)))},
 /* band: a reed at D4, a bass at D2 with enough upper harmonics for a phone speaker, a sand shaker */
 reed(){const n=2.6,a=buf(n),T=new Float32Array(4096);for(let h=1;h<=11;h++)for(let i=0;i<4096;i++)T[i]+=(h&1?1:.45)/h*Math.sin(TAU*h*i/4096);let p=0,q=0;for(let i=0;i<a.length;i++){const t=i/SR,v=1+.006*sm(.35,.8,t)*Math.sin(TAU*5.1*t),f=293.66*v;p+=f*1.0021/SR;q+=f*.9979/SR;a[i]=(T[(p%1)*4096|0]+T[(q%1)*4096|0])*(sm(0,.045,t)*(.8+.2*Math.exp(-t/.2)))*(1-sm(n-.15,n,t))}
  const o=a.slice();add(o,filt(a.slice(),'bp',1150,2),.9);add(o,filt(a,'bp',2500,3),.5);return tail(norm(o))},
 bass(){const a=buf(1.5);let p=0;for(let i=0;i<a.length;i++){const t=i/SR;p+=73.42*(1+.03*Math.exp(-t/.02))/SR;let s=0;for(let h=1;h<=8;h++)s+=Math.sin(TAU*h*p)*Math.pow(h,-.75)*Math.exp(-t*h*.9);a[i]=s*sm(0,.018,t)*Math.exp(-t/.7)}add(a,burst(.05,'bp',500,1,.004,.012),.35);return tail(norm(a))},
 shaker(){return tail(norm(burst(.13,'hp',4800,.7,.02,.022)))}
};
for(const m in MAT)SHOTS['hit_'+m]=()=>strike(m);
const baked={};
/* each sound has its own seed, so it is the same whatever was computed before it */
const bake=n=>{if(baked[n])return baked[n];let h=7;for(const c of n)h=h*31+c.charCodeAt(0)>>>0;rng=D.makeRng(h);try{return baked[n]=(SHOTS[n]||LOOPS[n])()}finally{rng=live}};
const allNames=[...Object.keys(LOOPS),...Object.keys(SHOTS)];

/* ================= 2. GRAPH ================= */
const VOICES=28,SLOTS=[-.88,-.45,0,.45,.88],COLS=9,ENGINES=4,PER_FRAME=10;
D.soundGraph=(ac,dest=ac.destination)=>{
 const abuf={},store=n=>{if(abuf[n])return abuf[n];const a=bake(n),b=ac.createBuffer(1,a.length,SR);b.getChannelData(0).set(a);return abuf[n]=b};
 const all=[],keep=n=>{all.push(n);return n};
 const gain=(v,to)=>{const g=keep(ac.createGain());g.gain.value=v;to&&g.connect(to);return g};
 const filter=(type,f,q,to)=>{const b=keep(ac.createBiquadFilter());b.type=type;b.frequency.value=f;b.Q.value=q;to&&b.connect(to);return b};
 const pan=(v,to)=>{const p=keep(ac.createStereoPanner());p.pan.value=v;to&&p.connect(to);return p};
 const loops=[];const loop=(n,to,rate=1)=>{const s=keep(ac.createBufferSource());s.buffer=store(n);s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(ac.currentTime,rng()*s.buffer.duration*.9);loops.push(s);return s};
 /* Move a parameter only when the target really changed: this keeps the frame cheap. */
 const ctl=(p,v,tau=.05)=>{if(!isFinite(v))return;const l=p._t;if(l!==undefined&&Math.abs(v-l)<=Math.abs(l)*.012+1e-5)return;p._t=v;p.setTargetAtTime(v,ac.currentTime,tau)};

 /* master: level -> gentle compressor -> fast limiter -> hard ceiling. The shaper cannot output more than .95. */
 const shaper=keep(ac.createWaveShaper()),cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i/1024-1)*4,s=Math.abs(x);cv[i]=Math.sign(x)*(s<.6?s:.6+.35*Math.tanh((s-.6)/.35))}shaper.curve=cv;shaper.connect(dest);
 const pre=gain(.25,shaper);// the curve covers inputs up to +-4
 const comp=(t,k,r,a,rel,to)=>{const c=keep(ac.createDynamicsCompressor());c.threshold.value=t;c.knee.value=k;c.ratio.value=r;c.attack.value=a;c.release.value=rel;c.connect(to);return c};
 const limiter=comp(-6,3,20,.001,.12,pre),glue=comp(-20,12,2.5,.012,.25,limiter),master=gain(.8,glue);
 /* world -> [open or muffled path] + [hull resonance] -> duck -> master. near = things in the same hull as the listener. */
 const duckG=gain(1,master),engDuck=gain(1,master),near=gain(1,master),music=gain(.5,master);
 const muffle=filter('lowpass',18000,.5,duckG),outside=gain(1,muffle);
 const hull=gain(0,duckG);for(const[f,q,g]of[[92,5,.45],[171,7,.6],[283,8,.55]]){const b=filter('bandpass',f,q,gain(g,hull));outside.connect(b)}
 const engMuffle=filter('lowpass',9000,.5,engDuck);

 /* surf: five places from left to right, three layers each */
 const surf=gain(1.7,outside);
 const slots=SLOTS.map(p=>{const o=pan(p,surf),cf=filter('lowpass',900,.4,o),cg=gain(0,cf),wg=gain(0,o),dg=gain(0,o);loop('crash',cg,rr(.9,1.1));loop('wash',wg,rr(.92,1.08));loop('drain',dg,rr(.92,1.08));return{cf,cg,wg,dg,c:0,w:0,d:0,h:0}});
 const rumble=gain(0,surf);loop('rumble',rumble);
 const windF=filter('bandpass',420,.6,outside),wind=gain(0,windF);loop('wind',wind);
 /* engines: a fixed pool, given to the loudest machines */
 const engines=[];for(let i=0;i<ENGINES;i++){const p=pan(0,engMuffle),out=gain(0,p),flut=gain(1,out),lp=filter('lowpass',900,.6,flut),soft=gain(.8,lp),hard=gain(0,lp),s=loop('dieselSoft',soft),h=loop('dieselHard',hard),lfo=keep(ac.createOscillator()),depth=gain(0,flut.gain),wf=filter('bandpass',900,.6,p),wg=gain(0,wf);
  loop('wash',wg,rr(.9,1.1));lfo.type='triangle';lfo.frequency.value=9.5;lfo.connect(depth);lfo.start(ac.currentTime);loops.push(lfo);engines.push({p,out,lp,soft,hard,s,h,lfo,depth,wf,wg,ent:null,free:0})}
 const winchP=pan(0,near),winchG=gain(0,winchP),winchS=loop('ratchet',winchG);
 const hold={winch:{t:-9,g:0,pan:0,rate:1}};

 /* ---------- one-shot voices ---------- */
 const voices=new Set();let started=0;
 const drop=v=>{if(!voices.delete(v))return;for(const n of v.nodes)try{n.disconnect()}catch{}};
 const fade=(v,t=.02)=>{const now=ac.currentTime;v.dying=true;v.end=Math.min(v.end,now+t*5);v.g.gain.cancelScheduledValues(now);v.g.gain.setTargetAtTime(0,now,t);try{v.src.stop(now+t*5)}catch{}};
 /* o: gain, rate, lp (Hz), pan, bus, delay, dur (hold then release), rel, prio, at (absolute start time) */
 function play(name,o={}){
  const g=num(o.gain,1);if(g<.004)return null;const prio=g*(o.prio||1),now=ac.currentTime;
  if(voices.size>=VOICES){let low=null,n=0;for(const v of voices)if(!v.dying){n++;if(!low||v.prio<low.prio)low=v}if(n>=VOICES-4){if(!low||low.prio>prio)return null;fade(low,.008)}if(voices.size>=VOICES+6)return null}
  const b=store(name),rate=clamp(num(o.rate,1),.2,4),t=Math.max(now,o.at||now+(o.delay||0)),src=ac.createBufferSource(),f=ac.createBiquadFilter(),vg=ac.createGain(),p=ac.createStereoPanner();
  src.buffer=b;src.playbackRate.value=rate;f.type='lowpass';f.frequency.value=clamp(num(o.lp,15000),60,15000);f.Q.value=.5;p.pan.value=clamp(num(o.pan),-1,1);
  src.connect(f);f.connect(vg);vg.connect(p);p.connect(o.bus||near);vg.gain.value=g;let end=t+b.duration/rate;
  if(o.dur){const r=o.rel||.06;vg.gain.setValueAtTime(g,t);vg.gain.setTargetAtTime(0,t+o.dur,r);end=Math.min(end,t+o.dur+r*6)}
  src.start(t);src.stop(end+.01);const v={src,g:vg,nodes:[src,f,vg,p],prio,end:end+.05,name};voices.add(v);src.onended=()=>drop(v);return v}

 /* ================= 3. CONTROL ================= */
 const L={x:0,z:0,rx:1,rz:0,R:15,ok:false};               // the point the picture is about, and its right-hand direction
 function listen(){const c=D.camera,e=c?.matrixWorld?.elements;let got=false;
  if(e){const dx=-e[8],dy=-e[9],dz=-e[10];const h=e[13]-num(D.sea?.level),t=dy<-.05?h/-dy:0;const l=Math.hypot(e[0],e[2]);if(l>.1){L.rx=e[0]/l;L.rz=e[2]/l}
   const f=D.look?.focus;if(f&&isFinite(f.x)&&isFinite(f.z)&&(f.x||f.z)){L.x=f.x;L.z=f.z;L.R=clamp(Math.hypot(e[12]-f.x,e[13]-num(f.y),e[14]-f.z)*.4,9,30);got=true}
   else if(t>0&&t<300){L.x=e[12]+dx*t;L.z=e[14]+dz*t;L.R=clamp(t*.4,9,30);got=true}}
  if(!got){const p=D.active?.pos;if(p){L.x=num(p.x);L.z=num(p.z)}L.R=15}}
 const place=(x,z)=>{const dx=num(x,L.x)-L.x,dz=num(z,L.z)-L.z,d=Math.hypot(dx,dz);return{d,att:1/(1+(d/L.R)**2),pan:clamp((dx*L.rx+dz*L.rz)/(L.R*1.5),-1,1)*.85}};

 /* Listening posts along the beach, fixed in the world so that a moving camera is not mistaken for a moving sea. */
 const NZ=96,cols=[];for(let i=0;i<COLS;i++)cols.push({x:-44+11*i,t:-1,eta:new Float32Array(NZ),foam:new Float32Array(NZ),crash:0,wash:0,drain:0,roar:0,H:0,z:10});
 let turn=0;const so={};
 function readColumn(c){const S=D.sea;if(!S||!S.field?.h&&!S.sample)return;const F=S.field&&S.field.h?S.field:null,t=D.time,dt=t-c.t,first=c.t<0||dt<0||dt>1||c.F!==!!F;if(!first&&dt<.03)return;c.t=t;c.F=!!F;
  const n=F?NZ:18,step=F?1:5;let grow=0,act=0,wet=0,inn=0,out=0,lo=1e9,hi=-1e9,edge=null,prev=0,i=0;if(F)i=clamp(Math.round((c.x-F.x0)/F.dx),0,F.N-1);
  for(let k=0;k<n;k++){let h,eta,foam,w,z;
   if(F){const q=Math.min(F.N-1,k*2)*F.N+i;h=F.h[q];eta=h+F.B[q];foam=F.foam?F.foam[q]:0;w=h>.02?F.hv[q]/h:0;z=F.z0+(Math.min(F.N-1,k*2)+.5)*F.dx}
   else{z=-20+k*step;S.sample(c.x,z,so);h=so.depth;eta=so.eta;foam=so.foam||0;w=so.w||0}
   if(h>.02){edge??=z;wet++;if(!first){const df=foam-c.foam[k];if(df>.004)grow+=df*step;act+=Math.abs(eta-c.eta[k])}
    if(h>.35){if(eta<lo)lo=eta;if(eta>hi)hi=eta;const s=Math.abs(eta-prev)/(F?1:step);if(k&&s>.22&&prev!==0)grow+=(s-.22)*dt*3}
    if(h<.45){const m=Math.min(h,.3)*step*Math.min(3,Math.abs(w));if(w<0)inn+=m;else out+=m}prev=eta}else prev=0;
   c.eta[k]=eta;c.foam[k]=foam}
  if(first||!wet)return;
  const a=act/wet/dt,live=clamp(a/.012),H=hi>lo?hi-lo:0;// live: a sea whose surface does not change makes no sound, whatever velocity it reports
  const to=(k,v,up,down)=>{c[k]=D.damp(c[k],v,v>c[k]?up:down,dt)};
  to('crash',clamp(live*grow/dt*.05*(.3+H),0,2.2),14,2.2);to('wash',clamp(live*inn*.24,0,1.2),10,3);to('drain',clamp(live*out*.17,0,1.2),6,2.5);to('roar',clamp(a*2,0,1)*clamp(H*.7,0,1.3),2,1);to('H',H,3,1);if(edge!==null)c.z=edge}

 const st={inside:0,open:0,duckUntil:-1,duckAmt:0,opened:-99,rampHold:-1,craft:null,lastT:-1,still:0,surfLevel:0};
 let swell=0,odd=0;
 function surfUpdate(alive){for(const s of slots)s.c=s.w=s.d=s.h=0;let R=0,W=1e-6;
  for(const c of cols){const dx=c.x-L.x,dz=c.z-L.z,lat=dx*L.rx+dz*L.rz,d=Math.hypot(dx,dz),at=1/(1+(d/30)**2),f=clamp((lat/L.R/1.5*.85+.88)/.44,0,4),a=Math.min(3,Math.floor(f)),b=f-a;
   for(const[k,w]of[[a,1-b],[a+1,b]]){const s=slots[k],g=w*at;s.c+=g*c.crash*c.crash;s.w+=g*c.wash*c.wash;s.d+=g*c.drain*c.drain;s.h=Math.max(s.h,c.H*w)}R+=c.roar*at;W+=at}
  R/=W;const far=clamp(1/(1+(Math.min(...cols.map(c=>Math.hypot(c.x-L.x,c.z-L.z)))/60)**2),.1,1),up=(1+swell)*alive;let sum=0;
  /* big waves are louder AND lower: the roll-off of the crash moves down with wave height while the rumble comes in */
  for(const s of slots){const c=Math.sqrt(s.c),w=Math.sqrt(s.w),d=Math.sqrt(s.d);sum+=s.c;ctl(s.cg.gain,Math.pow(c,.8)*.42*up,.05);ctl(s.cf.frequency,clamp(700+2600*c/(.6+s.h*1.4),300,6000),.1);ctl(s.wg.gain,w*.2*up,.07);ctl(s.dg.gain,d*.24*up,.12)}
  st.surfLevel=Math.sqrt(sum);ctl(rumble.gain,clamp(R*.13*far+st.surfLevel*.12,0,.35)*up,.15)}

 const slipOf=e=>num(e.slip,num(e.wheelslip,num(e.wheelSlip)));
 const SIZE={small:1.15,wide:.95,work:.8,tusk:.74,croc:.88,duck:1.3};
 function engineUpdate(alive){const now=ac.currentTime,list=[];
  for(const arr of[D.crafts,D.beasts])if(arr)for(const e of arr){if(!e||e.sunk||e.alive===false||e.dead)continue;const p=e.pos||e.body?.pos;if(!p)continue;const rpm=clamp(num(e.rpm,.18+.75*Math.abs(num(e.throttle)))),v=e.body?.vel,q=place(p.x,p.z),sp=v?Math.hypot(num(v.x),num(v.z)):0;
   const off=e.stalled||e.cut||e.engineOn===false||rpm<.01&&(e.kind==='beast'||e.phase==='idle'&&e!==D.active),lvl=q.att*(off?0:.35+.65*rpm);if(lvl>.03||q.att*sp>.05)list.push({e,rpm,q,sp,off,lvl:lvl+q.att*.1})}
  list.sort((a,b)=>b.lvl-a.lvl);list.length=Math.min(list.length,ENGINES);
  for(const v of engines)if(v.ent&&!list.some(l=>l.e===v.ent)){v.ent=null;v.free=now+.3;ctl(v.out.gain,0,.06);ctl(v.wg.gain,0,.06)}
  for(const l of list){const{e,rpm,q,sp,off}=l;let v=engines.find(v=>v.ent===e);if(!v){v=engines.find(v=>!v.ent&&v.free<=now);if(!v)continue;v.ent=e}
   const beast=e.kind==='beast',load=clamp(num(e.load,Math.abs(num(e.throttle))*.6)),air=beast?0:clamp(num(+e.airborne)),slip=clamp(slipOf(e)),pitch=SIZE[e.size]||SIZE[e.beast]||SIZE[e.type]||SIZE[e.name]||1;
   // 30 firings a second at idle, 105 flat out. Load drags the revs a little; a lifted propeller lets them run away.
   const fire=(30+75*rpm)*pitch*(1-.07*load)*(1+.22*air)*(1+((e.id||0)%5-2)*.012),rate=fire/60;
   ctl(v.s.playbackRate,rate,.06);ctl(v.h.playbackRate,rate,.06);const on=off?0:1;
   ctl(v.hard.gain,(.12+.95*load)*(1-.6*air),.06);ctl(v.soft.gain,.85-.4*load,.08);ctl(v.lp.frequency,500+900*rpm+2600*load*(1-.7*air)+1300*air,.08);
   ctl(v.depth.gain,air*.75,.03);ctl(v.lfo.frequency,8+7*rpm,.1);ctl(v.out.gain,on*q.att*(.07+.1*rpm+.09*load)*alive*(1-.35*air),.06);ctl(v.p.pan,q.pan,.1);
   // the machine's own noise: water past the hull, sand under a dragged keel, sand under a spinning wheel
   const drag=e.aground?clamp(sp/1.5):0,w=beast?slip*.34+clamp(sp/5)*.05:drag*.34+(1-drag)*(clamp(sp/4)**1.5*.2+rpm*.05)+air*.12;ctl(v.wg.gain,w*q.att*alive,.07);ctl(v.wf.frequency,beast?650+900*slip:drag?480+200*drag:900+260*sp,.1)}}

 /* Rope complaint: fibres slip when tension CHANGES under load, so a creak is spent for each step of change. */
 const ropeMem=new WeakMap();let ropeGate=0;
 function ropes(){if(!D.ropes)return;const now=ac.currentTime;for(const r of D.ropes){const s=num(r.strength,20000)||20000,k=clamp(num(r.tension)/s,0,1.2);let m=ropeMem.get(r);if(!m)ropeMem.set(r,m={k,sum:0});m.sum+=Math.abs(k-m.k)*(k>.12?1:0);m.k=k;
   if(m.sum>.09&&now>ropeGate){m.sum=0;ropeGate=now+.07;const p=r.b?.pos||r.a?.pos;const q=p?place(p.x,p.z):place();play('creak',{gain:q.att*(.06+.3*k),rate:rr(.75,.95)+.7*k,pan:q.pan,bus:near})}else if(m.sum>.4)m.sum=.4}}

 /* Which hull is the listener in, and has the sea just hit it hard? */
 const slamMem=new WeakMap();
 function interior(dt){let best=null,bd=1e9;for(const c of D.crafts||[]){const p=c?.pos||c?.body?.pos;if(!p||c.sunk)continue;const d=Math.hypot(p.x-L.x,p.z-L.z);if(d<bd){bd=d;best=c}
   const vy=num(c.body?.vel?.y),m=slamMem.get(c);if(m){const j=vy-m.v;m.v=vy;if(j>.28&&!c.aground&&ac.currentTime>m.t){m.t=ac.currentTime+.3;const q=place(p.x,p.z);play('slam',{gain:q.att*clamp(j*.5,0,.7),rate:rr(.9,1.1),pan:q.pan})}}else slamMem.set(c,{v:vy,t:0})}
  let v=0;if(best){const a=D.active===best||D.active&&D.active.pos&&Math.hypot(D.active.pos.x-(best.pos||best.body.pos).x,D.active.pos.z-(best.pos||best.body.pos).z)<6;v=(1-sm(.12,.5,num(best.ramp)))*(1-sm(a?12:6,a?18:11,bd))}
  st.craft=best;if(ac.currentTime-st.opened<1.2)v=0;st.inside=v}

 function mixUpdate(){const now=ac.currentTime,I=st.inside;
  if(st.rampHold>0&&now>st.rampHold)release(false);
  const dk=now<st.duckUntil?st.duckAmt:0,since=now-st.opened;swell=since<4?1.3*Math.exp(-since/1.1):0;
  const fast=since<.3?.012:dk?.05:.18,quiet=music._on?.55:1;
  ctl(muffle.frequency,mix(18000,420,Math.sqrt(I)),fast);ctl(outside.gain,mix(1,.6,I),fast);ctl(hull.gain,I*.9,fast);ctl(duckG.gain,(1-dk)*quiet,fast);ctl(engDuck.gain,(1-dk*.8)*mix(1,1.15,I)*quiet,fast);ctl(engMuffle.frequency,mix(9000,1500,I),fast)}
 /* The main moment. The pin goes: the sea drops away and only the chain is left. The ramp hits: the whole beach arrives. */
 const HOLD=2.4;let chainV=null;
 function rampRelease(q){st.duckAmt=.9;st.duckUntil=ac.currentTime+HOLD;st.rampHold=ac.currentTime+HOLD}
 function release(open){st.rampHold=-1;st.duckUntil=-1;if(open)st.opened=ac.currentTime;if(chainV&&voices.has(chainV)&&!chainV.dying)fade(chainV,.03);chainV=null}

 /* ---------- music: 76 beats a minute, salvage-yard band. Eight bars in D, original. ---------- */
 const BEAT=60/76;
 const LEAD=[[0,1.5,0],[1.5,.5,3],[2,1,5],[3,.75,7],[4,2.2,5],[6.5,.5,3],[7,.9,0],[8,1,3],[9,.5,5],[9.5,.5,3],[10,1.6,-2],[12,2.6,0],[16,1,7],[17,.5,10],[17.5,1.4,7],[19,.9,5],[20,1.5,8],[21.5,.5,7],[22,1.6,3],[24,1,5],[25,.5,3],[25.5,.5,0],[26,1.4,-2],[27.5,.5,-5],[28,3,0]];
 const BASS=[0,7,5,0,-2,5,0,7,3,-2,0,5,-5,2,0,-5];   // one note every two beats
 const PAILS=[[0,.62,1],[1.5,.95,.5],[2,1.25,.7],[3,.95,.6],[3.5,1.25,.35]];
 const UNDER={'-5':-12,'-2':-9,0:-9,3:-5,5:-4,7:-2,8:0,10:3};// the second reed: sixths and fifths below the tune
 const semi=s=>Math.pow(2,s/12);let tune=null;
 function setMusic(name){if((tune&&tune.name)===name)return;if(tune)for(const v of[...voices])if(v.tune&&!v.dying)fade(v,.12);tune=null;music._on=!!name;if(name)tune={name,beat:0,t0:ac.currentTime+.12}}
 function musicUpdate(){if(!tune)return;const now=ac.currentTime,lose=tune.name==='lose',full=!lose&&tune.name!=='loading';
  // the tune is written a quarter second ahead of the clock, in half beats
  if(tune.t0+tune.beat*BEAT<now-.5)tune.t0=now+.05-tune.beat*BEAT;
  while(tune.t0+tune.beat*BEAT<now+.25){const b=tune.beat%32,at=tune.t0+tune.beat*BEAT,say=(n,o)=>{const v=play(n,{bus:music,prio:9,...o});if(v)v.tune=true};
   for(const[s,d,n]of LEAD)if(s===b){if(!lose||b<16)say('reed',{at:at+rr(0,.012),gain:.4,rate:semi(n-(lose?5:0)),dur:d*BEAT*.88,rel:.05,pan:.15});if(full&&d>=1)say('reed',{at:at+.02,gain:.2,rate:semi(UNDER[n]),dur:d*BEAT*.8,rel:.06,pan:-.3})}
   if(b%2===0)say('bass',{at,gain:.62,rate:semi(BASS[b/2])*(lose?.75:1),pan:0});
   if(!lose){const k=b%4;for(const[s,r,g]of PAILS)if(s===k)say('hit_pail',{at:at+rr(0,.008),gain:.42*g,rate:r,pan:-.25});if(k%1===.5)say('shaker',{at:at+.03,gain:.13,pan:.4});if(k===3)say('hit_iron',{at,gain:.12,rate:1.7,dur:.15,pan:.35})}
   tune.beat+=.5}}

 function update(dt=1/60){started=0;const now=ac.currentTime;for(const v of voices)if(now>v.end+.3)drop(v);
  // paused or missing simulation: the beds fade with it
  if(D.time===st.lastT)st.still+=dt;else st.still=0;st.lastT=D.time;const alive=st.still>.3?0:1;
  listen();for(let i=0;i<2;i++)readColumn(cols[turn++%COLS]);interior(dt);mixUpdate();
  if(odd^=1){surfUpdate(alive);const g=D.time;// wind: a slow wander of three unrelated waves, stronger when the picture is higher up
   const w=.5+.28*Math.sin(g*.37)+.17*Math.sin(g*.83+1)+.1*Math.sin(g*1.71+2);ctl(wind.gain,(.03+.075*w)*clamp(L.R/16,.6,1.6)*alive,.3);ctl(windF.frequency,300+330*w,.3)}
  else{engineUpdate(alive);ropes();const h=hold.winch,w=h.ent;if(w?.winch&&w.rope&&!w.rope.gone&&w.rope.rate){/* one event starts it; it runs for as long as the drum turns */const p=w.pos||w.body?.pos,q=place(p?.x,p?.z);h.t=now;h.g=q.att*(.08+.16*clamp(num(w.load,.5)));h.pan=q.pan;h.rate=.7+.5*clamp(Math.abs(num(w.rope.rate,.5)))}const on=now-h.t<.16?1:0;ctl(winchG.gain,on*h.g,.03);ctl(winchS.playbackRate,h.rate,.05);ctl(winchP.pan,h.pan,.1)}
  musicUpdate()}

 /* ================= 4. EVENTS ================= */
 const last={};const gate=(k,s)=>{const t=ac.currentTime;if(t-(last[k]??-9)<s)return false;last[k]=t;return true};
 const pairs=new Map();
 const loud=j=>clamp((Math.log10(Math.max(1,num(j,50)))-.4)/3.9,.03,1)**1.4;     // N s to loudness: 5 is a pail, 16000 is a craft
 const busAt=(p,q)=>{const c=st.craft,b=c&&(c.pos||c.body?.pos);return st.inside>.3&&b&&Math.hypot(num(p?.x)-b.x,num(p?.z)-b.z)<7?near:outside};
 const throatOf=e=>{const s=e.entity||e.person||e.animal||{},id=num(s.id,String(s.name||'').length);return .84+.09*(id*7%6)};
 const strikeAt=(A,B,vel,q,bus,mA=300,mB=300)=>{const a=MAT[A],b=MAT[B],soft=Math.min(a.hard,b.hard),lp=300+9000*soft*(.35+.65*vel)+2500*vel;
  const one=(m,M,o,mass,g)=>play('hit_'+m,{gain:vel*q.att*g,rate:clamp(Math.pow(300/Math.max(2,num(mass,300)),.13),.6,1.7)*rr(.94,1.06),lp,pan:q.pan,bus,...(o.hard<.3&&M.hard>.5?{dur:.03,rel:.05}:{})}); // sand and rubber stop iron ringing
  one(A,a,b,mA,A===B?.9:.7);if(A!==B)one(B,b,a,mB,.75)};
 const E={
  hit(e,q,b){const A=bodyMat(e.a,e.materialA),B=bodyMat(e.b,e.materialB),k=(e.a?.id??A)+'|'+(e.b?.id??B),t=ac.currentTime,j=num(e.impulse,50),o=pairs.get(k);if(o&&t-o.t<.11&&j<o.j*2)return;if(pairs.size>200)pairs.clear();pairs.set(k,{t,j});strikeAt(A,B,loud(j),q,b,e.a?.mass,e.b?.mass)},
  splash(e,q,b){if(ac.currentTime-(last.rampHit??-9)<.12||!gate('splash'+(q.pan*3|0),.05))return;const c=e.entity;if(c?.kind==='craft'){const m=slamMem.get(c);if(m)m.t=ac.currentTime+.35;play('slam',{gain:q.att*.7*loud(e.impulse),rate:rr(.9,1.1),pan:q.pan,bus:b,prio:2})}const s=clamp(num(e.size,.5)/2),g=Math.max(s,loud(e.impulse));play(g>.6?'slap':'splash',{gain:q.att*(.1+.75*g),rate:1.35-.6*g,lp:3000+6000*g,pan:q.pan,bus:b})},
  breaker(e,q){if(!gate('breaker'+Math.round(q.pan*2),.22))return;const s=clamp(num(e.size,.6)/1.6);play('breaker',{gain:q.att*(.1+.6*s),rate:1.3-.55*s,lp:1500+4000*s,pan:q.pan,bus:outside})},
  foot(e,q,b){if(q.att<.12||!gate('foot',.028))return;const W=num(e.load,800),l=clamp((W<450?W*9.8:W)/1200,.3,1.6),p=e.pos,deck=num(+e.hard)>.95&&(!p||!D.deck||!!D.deck.at(p.x,p.z,num(p.y,1e9)+.4));let dep=num(e.depth);// load arrives in kg from people, N from animals
   if(!e.depth&&!deck&&p&&D.sea?.sample){D.sea.sample(p.x,p.z,so);dep=so.depth}
   const n=dep>.1?'wade':deck?'stepDeck':num(+e.wet)>.45?'stepWet':'stepDry';play(n,{gain:q.att*l*(n==='wade'?.12+.2*clamp(dep):n==='stepDeck'?.17:.15),rate:rr(.86,1.14)*(l>1.1?.8:1),lp:n==='stepDry'?3500:7000,pan:q.pan,bus:b,prio:.6})},
  aground(e,q){if(!gate('aground',.3))return;const s=clamp(num(e.speed,1)/3,.12,1),m=clamp(num(e.mass,8000)/16000,.3,1.3);play('crunch',{gain:q.att*(.25+.65*s),rate:1.15-.3*m,lp:1200+3800*s,pan:q.pan,prio:3,dur:.35+.9*s,rel:.15});play('land',{gain:q.att*.5*s,rate:.85,lp:500,pan:q.pan,prio:2})},
  ramp(e,q,b){const w=e.what,here=q.d<Math.max(13,L.R);
   if(w==='release'){play('hit_iron',{gain:q.att*.32,rate:1.5,lp:6000,pan:q.pan,prio:3,dur:.12});const v=play('chain',{gain:q.att*.17,rate:rr(.95,1.05),lp:5200,pan:q.pan,prio:5,delay:.05});if(here){rampRelease(q);chainV=v}}
   else if(w==='slap'||w==='land'){last.rampHit=ac.currentTime;if(here&&(st.rampHold>0||st.inside>.3))release(true);play(w,{gain:q.att*.95,rate:rr(.95,1.03),pan:q.pan,prio:8});if(w==='land')play('crunch',{gain:q.att*.3,rate:1.2,dur:.2,pan:q.pan})}
   else if(w==='raise'){hold.winch={t:ac.currentTime+.9,g:.16*q.att,pan:q.pan,rate:.8};play('chain',{gain:q.att*.1,rate:.6,lp:3500,pan:q.pan,dur:1.1})}},
  winch(e,q){hold.winch={ent:e.entity,t:ac.currentTime,g:q.att*(.1+.12*clamp(num(e.load,.5))),pan:q.pan,rate:.7+.5*clamp(num(e.rate,.5))}},
  snap(e,q,b){play('snap',{gain:q.att*.85,pan:q.pan,bus:b,prio:4})},
  bite(e,q,b){play('bite',{gain:q.att*.55,rate:rr(.9,1.1),pan:q.pan,bus:b})},
  crush(e,q,b){if(!gate('crush',.12))return;play('crush',{gain:q.att*(.35+.5*loud(e.impulse??2000)),rate:rr(.85,1.05),pan:q.pan,bus:b,prio:2})},
  topple(e,q,b){if(e.entity&&e.entity.kind!=='person'){play('groan',{gain:q.att*.3,rate:1.2,pan:q.pan,bus:b});return strikeAt('iron','sand',clamp(loud(e.impulse),.3,.9),q,b,e.impulse)}
   if(e.what||e.body&&!e.entity){play('creak',{gain:q.att*.3,rate:.7,pan:q.pan,bus:b});return strikeAt(bodyMat(e.body,e.body?.material||'wood'),'sand',clamp(loud(e.impulse),.25,.8),q,b,e.body?.mass)}play('stepWet',{gain:q.att*.4,rate:.6,pan:q.pan,bus:b});if(gate('v',.25))play('oh',{gain:q.att*.22,rate:throatOf(e),pan:q.pan,bus:b})},
  swim(e,q,b){if(gate('swim',.2))play('wade',{gain:q.att*.35,rate:.8,pan:q.pan,bus:b})},
  stand(e,q,b){if(gate('v',.3))play('breath',{gain:q.att*.12,rate:throatOf(e),pan:q.pan,bus:b})},
  grab(e,q,b){if(e.entity&&e.entity.kind==='beast')return void play('hit_iron',{gain:q.att*.3,rate:1.1,lp:4000,dur:.12,pan:q.pan,bus:b});play('hit_pail',{gain:q.att*.12,rate:1.3,lp:2500,pan:q.pan,bus:b});effort(e,q,b)},
  drop(e,q,b){const o=e.body||e.item||{},m=bodyMat(o,e.material||o.material||'pail');strikeAt(m,'sand',clamp(.25+num(o.mass,20)/400,.25,.7),q,b,o.mass)},
  bail(e,q,b){if(!gate('bail',.12))return;play('bail',{gain:q.att*.34,rate:rr(.9,1.12),pan:q.pan,bus:b});effort(e,q,b)},
  dig(e,q,b){if(!gate('dig',.09))return;play('dig',{gain:q.att*.3,rate:rr(.85,1.15),pan:q.pan,bus:b});effort(e,q,b)},
  steal(e,q,b){play('chitter',{gain:q.att*.3,rate:rr(.95,1.1),pan:q.pan,bus:b,prio:2})},
  fed(e,q,b){play('munch',{gain:q.att*.28,rate:rr(.9,1.1),pan:q.pan,bus:b})},
  bray(e,q,b){if(gate('bray',.6))play('bray',{gain:q.att*.42,rate:(e.mood==='fed'?.88:1)*rr(.95,1.05),pan:q.pan,bus:b,prio:2})},
  bark(e,q,b){const k=e.kind||e.entity?.animal||e.entity?.species||e.entity?.name;if(k==='raccoon')return E.steal(e,q,b);if(gate('bark',.1))play(e.mood==='friendly'?'yip':'bark',{gain:q.att*.4,rate:rr(.92,1.1),pan:q.pan,bus:b,prio:2})},
  chitter(e,q,b){E.steal(e,q,b)},
  sunk(e,q){play('gurgle',{gain:q.att*.6,rate:.85,pan:q.pan,prio:3});play('groan',{gain:q.att*.35,rate:.8,pan:q.pan,prio:3})},
  capsize(e,q){play('groan',{gain:q.att*.5,pan:q.pan,prio:3});play('slap',{gain:q.att*.8,rate:.7,pan:q.pan,delay:.25,prio:3})},
  landed(e,q){play('hit_pail',{gain:.22*q.att+.05,rate:1,pan:q.pan});play('hit_pail',{gain:.22*q.att+.05,rate:1.335,pan:q.pan,delay:.16})},
  select(){play('hit_brick',{gain:.07,rate:.8})},
  say(e,q,b){if(e.entity?.kind&&e.entity.kind!=='person')return;if(!gate('say',.35))return;const n=String(e.text||'').length;play(/!/.test(e.text||'')?'hey':n<9?'hup':n%2?'oh':'hey',{gain:q.att*.26,rate:throatOf(e),pan:q.pan,bus:b,prio:2})},
  win(){setMusic('end')},lose(){setMusic('lose')}
 };
 function effort(e,q,b){if((!e.entity?.kind||e.entity.kind==='person')&&gate('v',.45))play(rng()<.55?'grunt':'breath',{gain:q.att*.15,rate:throatOf(e),pan:q.pan,bus:b,delay:.03})}
 function event(type,e={}){const f=E[type];if(!f||started>=PER_FRAME&&type!=='ramp'&&type!=='win'&&type!=='lose')return;started++;const p=e.pos||e.entity?.pos||e.body?.pos,q=p?place(p.x,p.z):{d:0,att:.7,pan:0};if(q.att<.025&&type!=='win'&&type!=='lose')return;f(e,q,busAt(p,q))}

 return{ac,update,event,play,duck(a,s){st.duckAmt=clamp(num(a,.8));st.duckUntil=ac.currentTime+num(s,.6)},music:setMusic,setLevel(v,tau=.05){ctl(master.gain,.8*v,tau)},
  clear(keepTune=null){if(!tune||tune.name!==keepTune)setMusic(null);for(const v of[...voices])if(!v.dying&&!v.tune)fade(v,.02);hold.winch.t=-9;st.duckUntil=st.rampHold=-1;st.opened=-99;for(const c of cols){c.t=-1;c.crash=c.wash=c.drain=c.roar=c.H=0}for(const v of engines){v.ent=null;v.free=0}},
  dispose(){for(const v of[...voices]){try{v.src.stop()}catch{}drop(v)}for(const s of loops)try{s.stop()}catch{}for(const n of all)try{n.disconnect()}catch{}},
  state:st,cols,taps:{surf,engine:engDuck,master,near,outside,music},get voices(){return voices.size},get tune(){return tune&&tune.name}}};

/* ================= LIVE ================= */
let G=null,ac=null,wanted=null,hideTimer=0;
const guard=f=>{try{return f()}catch(err){if(!D.sound._err){D.sound._err=err;console.warn('sound',err)}}}; // a sound fault must never stop the game
D.sound={on:true,
 /* Safe to call at any time. It does nothing until the browser has seen a tap or a key. */
 unlock(){if(!this.on||typeof window==='undefined')return false;const A=window.AudioContext||window.webkitAudioContext;if(!A||navigator.userActivation&&!navigator.userActivation.hasBeenActive)return false;
  return!!guard(()=>{if(!ac){ac=new A({latencyHint:'interactive'});G=D.soundGraph(ac);G.setLevel(0,.001);G.setLevel(1,.15);if(wanted)G.music(wanted)}if(ac.state!=='running'&&!document.hidden)ac.resume()?.catch?.(()=>{});return true})},
 set(on){this.on=!!on;clearTimeout(hideTimer);if(on){this.unlock();G&&G.setLevel(1,.08)}else if(G){G.setLevel(0,.04);hideTimer=setTimeout(()=>{if(!this.on&&ac)ac.suspend()},300)}},
 duck(amount=.8,seconds=.6){G&&guard(()=>G.duck(amount,seconds))},            // amount 1 = silence
 music(name=null){wanted=name;G&&guard(()=>G.music(name))},                    // 'loading' | 'end' | 'lose' | null
 /* tests: run the game's events and frames into another graph, for example on an OfflineAudioContext */
 use(graph){G=graph;return graph},get graph(){return G},get context(){return ac},names:allNames,bake};
D.events.listen('*',(e,type)=>{if(type==='win')wanted='end';if(type==='lose')wanted='lose';if(G&&D.sound.on)guard(()=>G.event(type,e||{}))});
D.events.listen('setting',e=>{if(e?.key==='sound')D.sound.set(e.value)}); // the switch in helm.js
D.mod({name:'sound',order:90,
 init(){if(D.settings?.sound===false)D.sound.on=false;if(!D.gfx||typeof document==='undefined')return;
  const go=()=>{if(D.sound.on&&(!ac||ac.state!=='running'))D.sound.unlock()};for(const t of['pointerdown','pointerup','touchend','click','keydown'])addEventListener(t,go,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend();else if(D.sound.on)ac.resume()});
  // compute the arrays one at a time while the player is still looking at the first picture
  let i=0;const next=()=>{if(i<allNames.length){guard(()=>bake(allNames[i++]));setTimeout(next,12)}};setTimeout(next,300)},
 /* the director resets before us and may already have asked for 'loading': only the end picture's tune is dropped */
 reset(){if(wanted!=='loading')wanted=null;G&&guard(()=>{G.clear(wanted);G.music(wanted)})},
 frame(dt){if(G&&D.sound.on)guard(()=>G.update(dt))}});
})();
