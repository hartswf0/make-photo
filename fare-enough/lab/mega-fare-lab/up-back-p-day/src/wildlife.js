 /* ================= THE WILD ONES IN THE YARD: what frightens them, what they sound like, and the same animal on every phone ================= */
 const WILD=api.wild?(()=>{const at=new Map();const A=api.wild.all;
  api.threat=(x,z,a)=>{let b=null;const see=(h,r)=>{if(!h||h===a.actor||h.a?.wild&&h!==soul?.q)return;const p=posOf(h);if(!p)return;const d=Math.max(0,length(p.x-x,p.z-z)-r),v=Math.min(16,Math.abs(speedOf(h)||0)),k=d-v*.42;if(!b||k<b.k)b={d,v,x:p.x,z:p.z,k}};
   for(const m of machines)if(m===driver&&!soul&&!helm||Math.abs(m.v||0)>.5)see(m,1.1);if(soul)see(soul.q||soul.p,.2);if(mp.on)for(const P of mp.peers.values())if(P.who)see(mp.ent(P.who),isM(mp.ent(P.who))?1.1:.2);return b};
  api.wildFar=a=>!!(mp.on&&a.actor&&mp.far(a.actor));
  const hush=(a,L)=>{const c=api.all?.ear?.()||driver,p=a.root.position,q=c.root?.position||c;return cl_(1-Math.hypot(p.x-q.x,p.z-q.z)/L)},cl_=x=>x<0?0:x>1?1:x;let nb=null;
  /* breath, hiss, thump and scrape: shaped noise */
  const noise=(a,{f=1800,q=.8,d=.2,g=.2,to=f,type='bandpass',at:w=0,L=26})=>{const v=hush(a,L);if(!audio||!sound||v<.05)return;const {ctx,mix}=audio,t=ctx.currentTime+w;if(!nb){nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const c=nb.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}const s=ctx.createBufferSource(),F=ctx.createBiquadFilter(),G=ctx.createGain();s.buffer=nb;s.loop=true;s.playbackRate.value=.8+Math.random()*.4;F.type=type;F.Q.value=q;F.frequency.setValueAtTime(f,t);F.frequency.exponentialRampToValueAtTime(to,t+d);G.gain.setValueAtTime(.0001,t);G.gain.exponentialRampToValueAtTime(g*v,t+Math.min(.03,d*.2));G.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(F);F.connect(G);G.connect(mix);s.start(t);s.stop(t+d+.02)};
  const dust=(a,n,back,col=0xb59a72)=>{if(!SMOKE_())return;const p=a.root.position,y=a.yaw;for(let i=0;i<n;i++)SMOKE_()({x:p.x-Math.sin(y)*back+(rand()-.5)*.2,y:p.y+.06,z:p.z-Math.cos(y)*back+(rand()-.5)*.2},-Math.sin(y)*(1+rand())*.8+(rand()-.5)*.4,.5+rand()*.5,-Math.cos(y)*(1+rand())*.8+(rand()-.5)*.4,.16,{col,life:.7,a:.45})},SMOKE_=()=>puff;
  let said=0;
  api.wildSay=(a,n,x,y)=>{const near=hush(a,30)>0;
   if(n==='act'){if(mp.on&&a.actor&&!mp.muted&&!mp.far(a.actor))mp.ev('wa',a.name,A.indexOf(a),x,+(+y).toFixed(1));return}
   if(!near)return;
   if(n==='flee'){noise(a,{f:2600,to:900,q:.7,d:.26,g:.5});if(clock-said>40&&hush(a,14)>0&&!soul?.q?.a?.wild){said=clock;tell('Its tail is up: every deer that sees it runs.',3.4)}}
   else if(n==='stamp'){noise(a,{f:140,to:60,type:'lowpass',q:1,d:.12,g:.9,L:20});noise(a,{f:2100,to:1200,q:.6,d:.18,g:.22,at:.25})}
   else if(n==='hiss'){noise(a,{f:3600,to:2600,q:.5,d:1.5,g:.42});noise(a,{f:3300,to:2400,q:.5,d:1.1,g:.34,at:1.7})}
   else if(n==='faint'){noise(a,{f:420,to:120,type:'lowpass',d:.2,g:.6});if(clock-(said2||-99)>40){said2=clock;tell(soul?.q===a.actor?'Playing dead. JUMP again to get up.':'It is not dead. Walk away and watch.',3.6)}}
   else if(n==='dig'){noise(a,{f:900+rand()*500,to:500,q:1.2,d:.09,g:.22,L:16});dust(a,1,.1)}
   else if(n==='jump'){noise(a,{f:700,to:1900,q:.8,d:.13,g:.26});dust(a,3,0)}
   else if(n==='land'){noise(a,{f:180,to:70,type:'lowpass',d:.13,g:.5});dust(a,3,0)}
   else if(n==='foot'&&a.name==='Deer'&&x>.4)noise(a,{f:200,to:80,type:'lowpass',d:.07,g:.24,L:18})};let said2=0;
  const heard=(u,name,i,n,d)=>{const a=A[i|0];if(a&&a.name===name&&typeof n==='string'&&Number.isFinite(+d))a.puppet(n,clamp(+d,.2,30))};
  return{all:A,heard,noise,who:n=>A.filter(a=>a.name===n)}})():null;
