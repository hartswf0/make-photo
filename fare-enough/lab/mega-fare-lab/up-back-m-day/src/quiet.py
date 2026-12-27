# floors in ground(), animals on roofs in the old code paths, and a calmer sound
r("function ground(x,z,top){\n","""function ground(x,z,top){
 const F_=api.floors;if(F_&&x>60&&x<104&&z>18&&z<66)for(const f of F_){const a=Math.max(abs(x-f[0])-f[2],abs(z-f[1])-f[3]);if(a<.8){const g=ground0(x,z,top);return a<=0?Math.max(g,f[4]):Math.max(g,mix(f[4],g,a/.8))}}
 return ground0(x,z,top)}
function ground0(x,z,top){
""")
r("let floor=ground(p.x,p.z)+q.offset;\n","let floor=(api.foot?api.foot(p.x,p.z,p.y-q.offset):ground(p.x,p.z))+q.offset;\n")
r("y=max(y,ground(x,z)+.12*rise);","y=max(y,ground(x,z)+.12*rise);if(api.top){const T_=api.top(x,z);if(u>.06&&u<.94&&T_>y-.2&&T_<y+7)y=T_+.2;else y=max(y,api.foot(x,z,y))}")
r("a.fly(t,dt);a.shadow&&a.shadow.position.set(p.x,ground(p.x,p.z)+.014,p.z)","a.fly(t,dt);a.shadow&&a.shadow.position.set(p.x,(api.foot?api.foot(p.x,p.z,p.y):ground(p.x,p.z))+.014,p.z)")
r("a.go(t,dt,alert);a.shadow.position.set(p.x,ground(p.x,p.z)+.014,p.z)","a.go(t,dt,alert);a.shadow.position.set(p.x,(a.gy??ground(p.x,p.z))+.014,p.z)")
r("        let floor=ground(p.x,p.z);\n        if(a.wet","        let floor=api.foot?api.foot(p.x,p.z,p.y-a.h):ground(p.x,p.z);\n        if(a.wet")
# ---- sound: no more sweeps from high to low, never more than a few at once, and nothing from far away
i=s.index("function beep(f,l){");j=s.index("function toggleSound(){",i)
s=s[:i]+"""const beepQ=[];
function beep(f,l){
 if(!sound||!audio)return;
 let {ctx,mix}=audio,n=ctx.currentTime;while(beepQ.length&&(n-beepQ[0]>.6||beepQ[0]>n))beepQ.shift();if(beepQ.length>4||beepQ.length&&n-beepQ[beepQ.length-1]<.045)return;beepQ.push(n);
 let o=ctx.createOscillator(),g=ctx.createGain(),q=ctx.createBiquadFilter();const hi=f>260;o.type=hi?'sine':'triangle';q.type='lowpass';q.frequency.value=hi?1100:700;l=Math.max(l,hi?.09:.06);o.frequency.setValueAtTime(hi?f:f*1.5,n);o.frequency.exponentialRampToValueAtTime(hi?f*.97:f*.6,n+l);g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(hi?.11:.3,n+.006);g.gain.exponentialRampToValueAtTime(.0001,n+l);o.connect(q).connect(g).connect(mix);o.start();o.stop(n+l+.03)
}
/* bricks and boards: a short dull knock, only close by, a few a second at the most */
const beepAt=(p,f,l)=>{const c=api.all?.ear?.()||driver;if(Math.hypot(p.x-c.x,p.z-c.z)<26)beep(f,l)};
let knockT=-9;function knock(x,z,h,big){
 if(!sound||!audio)return;const {ctx,mix}=audio,n=ctx.currentTime,c=api.all?.ear?.()||driver,k=1-Math.hypot(x-c.x,z-c.z)/24;if(k<=.04||n-knockT<.1&&n>=knockT)return;knockT=n;
 const o=ctx.createOscillator(),g=ctx.createGain(),q=ctx.createBiquadFilter(),f=(big?88:150)*(1+rand()*.35);o.type='triangle';q.type='lowpass';q.frequency.value=480;o.frequency.setValueAtTime(f*1.5,n);o.frequency.exponentialRampToValueAtTime(f*.7,n+.05);g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(Math.min(.26,.05+h*.02)*k*k,n+.004);g.gain.exponentialRampToValueAtTime(.0001,n+.075);o.connect(q).connect(g).connect(mix);o.start();o.stop(n+.09)
}
"""+s[j:]
r(" q.soundAt=clock+.13;\n const {ctx,mix}=audio,t=ctx.currentTime;\n"," const mine_=api.all?.mineQ?.(q),c_=api.all?.ear?.()||driver,P_=q.root?.position||c_,near_1=mine_?1:1-Math.hypot(P_.x-c_.x,P_.z-c_.z)/20;if(near_1<.08)return;if(!mine_&&clock<(animalCall.t??-1)&&clock>(animalCall.t??0)-9)return;animalCall.t=clock+1.1;q.soundAt=clock+(mine_?.6:4);\n const {ctx,mix}=audio,t=ctx.currentTime;\n")
r("||[1490,2070,1630,2390,.125,'sine'];","||(q.a?.bird?[980,1240,1100,1320,.09,'sine']:null)||[190,150,170,120,.12,'triangle'];")
r("const level=action==='land'?.53:1,","const level=(action==='land'?.53:1)*near_1*(q.a?.bird?.4:.8),")
r("if(m.hang>.16){impact=clamp(-m.vy*.08);beep(48,.34);","if(m.hang>.16&&m.vy<-1.6){impact=clamp(-m.vy*.08);if(m===driver&&!api.all?.soulQ)beep(48,.3);")
r("filter.frequency.value=970;filter.Q.value=.65;\n wind.connect(filter)","filter.frequency.value=420;filter.Q.value=.4;\n wind.connect(filter)")
r("+sin(clock*13)*.75+","+sin(clock*1.7)*.4+")
r("filter.frequency.setTargetAtTime(960+90*v+sin(clock)*97,n,.1)","filter.frequency.setTargetAtTime(420+45*v+sin(clock*.31)*60,n,.3)")
# the pieces that used to beep
def rx(a,b,c=1):
    global s
    assert s.count(a)==c,(a[:60],s.count(a));s=s.replace(a,b)
rx("const f=b.m<.12?900:b.m<.4?420:150;beep(f+rand()*f*.35,.03+Math.min(.07,h*.006));","knock(at[0],at[2],h,b.m>.4);")
rx("step.t=clock+.045;beep(520+rand()*420,.02)","step.t=clock+.09;knock(o.x.x,o.x.z,2)")
rx("beep(o.wood?170+rand()*90:420+rand()*520,.03)","knock(A.x,A.z,-o.v.y,o.big>.6)")
rx("if(!b){beep(420,.03);return}const crunch=()=>{impact=Math.max(impact,.1+pw*.03);beep(120,.09);steam(.07,.1,900)}","const nr=me_?1:clamp(1-dist(me(),s)/22);if(!b)return;const crunch=()=>{if(nr<=.05)return;impact=Math.max(impact,(.1+pw*.03)*nr);if(nr>.4)beep(120,.09);steam(.07*nr,.1,700)}")
rx("if(dist(mine,f.p)<80)beep(48,.16)","if(dist(mine,f.p)<26)beep(48,.16)")
rx("const g0=clamp(1-far/110);if(g0>0){steam(.16*q*g0,.35+.3*q,Math.max(260,1500-420*q));if(p>1.2)steam(.1*q*g0,.7+.3*q,3600)}","const g0=clamp(1-far/60)**2;if(g0>.02&&(clock-(SPL_t.t??-9)>.22||clock<SPL_t.t||p>1.6)){SPL_t.t=clock;steam(.12*q*g0,.35+.3*q,Math.max(240,900-260*q));if(p>1.6)steam(.05*q*g0,.7+.3*q,2200)}")
rx(" const SPL=(()=>{"," const SPL_t={};const SPL=(()=>{")

# no steady hiss and no buzz: the engine is heard when it works, the air only at speed, and nothing clips
r("const ctx=new (window.AudioContext||window.webkitAudioContext)(),mix","const ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'}),windG=ctx.createGain(),press=ctx.createDynamicsCompressor(),mix")
r("idle.type='sawtooth';idle.frequency.value=34;power.gain.value=.07;","idle.type='triangle';idle.frequency.value=48;power.gain.value=0;windG.gain.value=0;press.threshold.value=-20;press.ratio.value=8;press.attack.value=.004;press.release.value=.18;")
r("for(let i=0;i<samples.length;i++)samples[i]=Math.random()*.12-.06;","{let b=0;const n=samples.length;for(let i=0;i<n;i++){b=(b+.03*(Math.random()*2-1))/1.03;samples[i]=b*1.6}for(let i=0,m=4000;i<m;i++){const k=i/m;samples[n-m+i]=samples[n-m+i]*(1-k)+samples[i]*k*0+samples[0]*k}}")
r("filter.type='bandpass';","filter.type='lowpass';")
r("wind.connect(filter).connect(mix);wind.start();mix.gain.value=.001;mix.connect(ctx.destination);audio={ctx,mix,idle,power,filter}","wind.connect(filter).connect(windG).connect(mix);wind.start();mix.gain.value=.001;mix.connect(press).connect(ctx.destination);audio={ctx,mix,idle,power,filter,windG}")
i=s.index("power.gain.setTargetAtTime(");j=s.index(",n,.08)",i)
s=s[:i]+"power.gain.setTargetAtTime(watch||foot||api.donkey?.ridden||still||api.all?.soulQ||api.all?.bench||v<.5&&!m.stage&&!crush?0:Math.min(.075,.03+.003*v)"+s[j:].replace(",n,.08)",",n,.16);audio.windG.gain.setTargetAtTime(Math.min(.12,Math.max(0,v-7)*.014),n,.4)",1)
r("31+m.i*4+45*","46+m.i*4+45*")

# every voice comes from voice.js
r("function animalCall(q,action='launch'){\n","function animalCall(q,action='launch'){\n if(api.vox)return api.vox(q,action);\n")
