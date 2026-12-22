/* Tests of src/sea.js. node tools/test-sea.cjs [numbers of the tests to run]   prints numbers. ENGINE=js tests the fallback; each effect is also measured with its cause off.
   Loads core.js, sea.js and a fixed undug beach, so results do not depend on other files. */
const fs=require('fs'),vm=require('vm'),path=require('path'),R=path.join(__dirname,'..'),SEA=process.env.SEA||R+'/src/sea.js';
const load=(bed)=>{const w={console,Math,performance,URLSearchParams,location:{search:'?seed=1'+(process.env.ENGINE==='js'?'&sea=js':'')}};w.window=w;w.self=w;w.globalThis=w;vm.createContext(w);const log=console.warn;console.warn=()=>{};
 for(const f of ['vendor/three.min.js','src/core.js'])vm.runInContext(fs.readFileSync(R+'/'+f,'utf8'),w);console.warn=log;vm.runInContext(fs.readFileSync(R+'/src/sea-wasm.js','utf8'),w);vm.runInContext(fs.readFileSync(SEA,'utf8'),w);const D=w.D;
 D.beachProfile=bed||((x,z)=>{const s=z+6*(.35*Math.sin(x*.11)+.2*Math.sin(x*.23+1.3));return Math.max(-9,s<-24?2.4+.02*(-24-s):s<-16?D.mix(.9,2.4,D.sm(-16,-24,s)):s<20?.9-.05*(s+16):-.9-.0891*(s-20))});
 D.ground={sample(x,z,o={}){o.y=D.beachProfile(x,z);o.nx=o.nz=0;o.ny=1;return o}};D.init();D.reset();return D};
const pick=process.argv.slice(2).map(Number),want=n=>!pick.length||pick.includes(n);
console.log('engine',load().sea.engine);let bad=0;const say=(ok,...a)=>{if(!ok)bad++;console.log(ok?'pass':'FAIL',...a)};
const vol=D=>{let v=0;for(const q of D.sea.field.h)v+=q;return v*.25};
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,o={};
/* significant height: four standard deviations of the surface */
const heights=(D,pts,sec)=>{const A=pts.map(()=>[]);for(let i=0;i<sec*60;i++){D.step();if(i%4===0)pts.forEach((p,q)=>A[q].push(D.sea.sample(p[0],p[1],o).eta))}return A.map(a=>{const m=mean(a);return 4*Math.sqrt(mean(a.map(x=>(x-m)**2)))})};

if(want(1)){// 1. still tank over an uneven bed with dry islands and a step
 const D=load((x,z)=>-3+.06*(20-z)+1.6*Math.sin(x*.4)*Math.cos(z*.31)+(Math.hypot(x-10,z-20)<5?2.5:0)+(Math.abs(x+20)<2?1:0));D.sea.closed=true;D.sea.settle(-.6);const v=vol(D),F=D.sea.field;let dry=0;for(const q of F.h)dry+=q===0;D.advance(60);let m=0;for(let k=0;k<F.h.length;k++)if(F.h[k]>.01)m=Math.max(m,Math.hypot(F.hu[k],F.hv[k])/F.h[k]);
 say(m<1e-3&&dry>500,'1 still tank 60 s: top speed',m.toExponential(1),'m/s, dry cells',dry,', volume change',((vol(D)/v-1)*100).toExponential(1)+'%');
 // 2. closed and stirred: volume must hold while water sloshes over dry ground
 for(let i=0;i<120;i++){D.sea.push(-5,30,4,0,0,-60000);D.step()}let k=0;D.sea.solid(9,{x:0,z:10,yaw:.4,hx:1.5,hz:4,top:3,bottom:-9});for(let i=0;i<3600;i++){k+=1/60;D.sea.solid(9,{x:12*Math.sin(k*.3),z:20+12*Math.cos(k*.3),yaw:k*.3,hx:1.5,hz:4,top:3,bottom:-9});D.step()}
 say(Math.abs(vol(D)/v-1)<1e-3,'2 closed, pushed, solid driven round at 3.6 m/s for 60 s: volume change',((vol(D)/v-1)*100).toExponential(2)+'%')}
if(want(3)){// 3. long wave speed: a low hump in 5 m of water. An open flat tank, so only the hump moves
 const D=load(()=>-5.6);D.sea.closed=true;D.sea.settle(-.6);const F=D.sea.field;for(let j=0;j<192;j++)for(let i=0;i<192;i++)F.h[j*192+i]+=.02*Math.exp(-(((j-60)*.5)**2)/18);
 const at=t0=>{let b=0,s=0,w=0;for(let j=62;j<190;j++){const e=Math.max(0,F.h[j*192+96]-5.004);w+=e;s+=e*j}return s/w*.5};D.advance(2);const a=at();D.advance(4);const c=(at()-a)/4,th=Math.sqrt(9.81*5);say(Math.abs(c/th-1)<.05,'3 long wave in 5 m:',c.toFixed(2),'m/s, theory',th.toFixed(2),'error',((c/th-1)*100).toFixed(1)+'%')}
if(want(4)){// 4. swell heights over one full envelope, wave by wave
 const D=load(),zs=[80,66,60,50,40,25,15],H=zs.map(()=>[]),p=zs.map(()=>({hi:-9,lo:9,was:0}));let foam=0,ev=0,seam=0;D.events.listen('breaker',()=>ev++);const F=D.sea.field;
 const still=zs.map(z=>Math.max(D.sea.level,D.beachProfile(4,z)+.05)),tot=zs.map(()=>[]),lullLog=[];
 for(let i=0;i<114*60;i++){D.step();zs.forEach((z,q)=>{const e=D.sea.sample(4,z,o).eta,c=p[q];tot[q].push(e);const up=e>still[q]+.01;if(up&&!c.was){if(c.lo<8)H[q].push(c.hi-c.lo);c.hi=-9;c.lo=9}c.was=up;c.hi=Math.max(c.hi,e);c.lo=Math.min(c.lo,e)});if(i%60===0)for(let z=50;z<70;z+=.25){const a=D.sea.sample(4,z,{}).eta,b=D.sea.sample(4,z+.25,{}).eta;seam=Math.max(seam,Math.abs(a-b)/.25)}}
 zs.forEach((z,q)=>{const s=H[q].slice().sort((a,b)=>b-a),m=mean(tot[q]);console.log('     z',z,'still depth',Math.max(0,D.sea.level-D.beachProfile(4,z)).toFixed(1),'significant',(4*Math.sqrt(mean(tot[q].map(x=>(x-m)**2)))).toFixed(2),'largest',(s[0]||0).toFixed(2),'waves',H[q].map(x=>x.toFixed(1)).join(' '))});
 const big=q=>Math.max(...H[q]);say(big(4)/big(2)>.85,'4 biggest wave keeps',(100*big(4)/big(2)).toFixed(0)+'% of its height from z 60 to z 40; z 50 (4 m deep)',big(3).toFixed(2),'m; breaker events',ev);
 say(seam<.45,'5 steepest surface slope anywhere across the join z 50..70:',seam.toFixed(2))
}
if(want(6)){// 6. sets and lulls: forecast against what the solver then does at the surf line
 const D=load();let z=60;while(D.sea.level-D.beachProfile(0,z)>1.3)z-=.5;const e=[],f=[];for(let i=0;i<228*60;i++){D.step();if(i%6===0){e.push(D.sea.sample(0,z,o).eta);f.push(D.sea.heightIn(0))}}
 const env=e.map((_,i)=>{const s=e.slice(Math.max(0,i-32),i+33),m=mean(s);return 2.83*Math.sqrt(mean(s.map(x=>(x-m)**2)))}),cor=l=>{let a=[],b=[];for(let i=100;i<e.length-100;i++){a.push(env[i+l]);b.push(f[i])}const x=mean(a),y=mean(b);let p=0,q=0,r=0;a.forEach((v,i)=>{p+=(v-x)*(b[i]-y);q+=(v-x)**2;r+=(b[i]-y)**2});return p/Math.sqrt(q*r)};let best=0;for(let l=-60;l<=60;l+=2)if(cor(l)>cor(best))best=l;
 const calm=[],rough=[];f.forEach((v,i)=>{if(i<100||i>e.length-100)return;(v<.42?calm:rough).push(env[i])});
 say(cor(0)>.7,'6 forecast at surf line z',z,'correlation',cor(0).toFixed(2),'best at',(best/10).toFixed(1),'s offset; measured height in forecast lulls',mean(calm).toFixed(2),'m, otherwise',mean(rough).toFixed(2),'m; calm',(100*calm.length/(calm.length+rough.length)).toFixed(0)+'% of the time');
 D.reset();const a=D.sea.nextLull();D.advance(5);const b=D.sea.nextLull();say(Math.abs(a-b-5)<.6,'7 nextLull at start',a,'s, five seconds later',b)}
if(want(8)){// 8. calm behind a wreck. Same place, same time, with and without
 const pts=[[0,24],[3,24],[-3,24],[0,21]],box={x:0,z:30,yaw:0,hx:12,hz:2,top:1.5,bottom:-9},run=f=>{const D=load();if(f)D.sea.solid(1,f);D.advance(12);return mean(heights(D,pts,57))};
 const a=run(null),b=run(box),c=run({...box,top:-1.1}),d=(()=>{const D=load();D.sea.solid(1,box);D.advance(12);D.sea.solid(1,null);D.advance(20);return mean(heights(D,pts,57))})(),ref=(()=>{const D=load();D.advance(32);return mean(heights(D,pts,57))})();
 say(b<.7*a,'8 behind a 24 m wreck: height',b.toFixed(3),'m, without it',a.toFixed(3),'drop',(100*(1-b/a)).toFixed(0)+'%; top under water at -1.1:',(100*(1-c/a)).toFixed(0)+'%');say(Math.abs(d/ref-1)<.1,'9 wreck removed: height back to',(100*d/ref).toFixed(0)+'% of a sea that never had one')
 const small=run({...box,hx:4});console.log('     an 8 m wreck (one craft broadside): drop',(100*(1-small/a)).toFixed(0)+'%')}
if(want(10)){// 10. a push leaves a wake; no push, no wake
 const run=(fz,fy)=>{const D=load(()=>-3.6);D.sea.surf=0;D.sea.settle(-.6);D.advance(20);let z=45,m=0;for(let i=0;i<360;i++){z-=3/60;D.sea.push(0,z,1.5,0,fy,fz);D.step();if(i>180)for(let x=-8;x<=8;x+=1)m=Math.max(m,Math.abs(D.sea.sample(x,z+3,o).eta-D.sea.level))}return[m,D.sea.sample(0,z,o).w]};
 const a=run(-4000,-40000),b=run(0,0),c=run(-4000,0);say(a[0]>.04+b[0],'10 hull load 40 kN moving at 3 m/s: wake',a[0].toFixed(3),'m, flow',a[1].toFixed(2),'m/s; thrust only',c[0].toFixed(3),'; nothing',b[0].toFixed(3),'(chop)')}
if(want(11)){// 11. a floating box coupled both ways must settle, not sink or ring
 const D=load(()=>-3.6);D.sea.surf=0;D.sea.settle(-.6);D.advance(20);let y=.4,v=0,lo=9,hi=-9;const m=8000,A=18;for(let i=0;i<3600;i++){for(let q=0;q<9;q++){const s=D.sea.sample((q%3-1),30+(q/3|0)*2-2,o),d=Math.max(0,s.eta-y),F=d>0?1025*9.81*A/9*d-900*v:0;v+=F/m/60;D.sea.push(q%3-1,30+(q/3|0)*2-2,1,0,-F,0)}v-=9.81/60;y+=v/60;if(i>2400){lo=Math.min(lo,y);hi=Math.max(hi,y)}}
 const want=-.6-m/1025/A;say(Math.abs((lo+hi)/2-want)<.05&&hi-lo<.12,'11 box dropped from 1 m floats at',((lo+hi)/2).toFixed(3),'expected',want.toFixed(3),', bobbing',(hi-lo).toFixed(3),'m')}
if(want(12)){// 12. tide
 const D=load(),line=()=>{const a=[];for(let i=0;i<20*30;i++){D.step();if(i%10)continue;for(let x=-40;x<=40;x+=8){let z=40;while(z>-29&&D.sea.sample(x,z,o).depth>.03)z-=.25;a.push(z)}}return mean(a)};D.sea.surf=0;D.advance(30);const lo=line();D.sea.setTide(.9);let last=D.sea.level,jump=0;for(let i=0;i<60*60;i++){D.step();jump=Math.max(jump,D.sea.level-last);last=D.sea.level}D.advance(40);const hi=line();let z=0,m=[];for(let q=0;q<60;q++){D.advance(.5);m.push(D.sea.sample(0,20,o).eta)}
 say(Math.abs(lo-14)<4&&Math.abs(hi+16)<3,'12 tide: waterline z',lo.toFixed(1),'to',hi.toFixed(1),'; level',D.sea.level,'; water at z 20 averages',mean(m).toFixed(2),'; fastest rise',(jump*60).toFixed(3),'m/s')}
if(want(13)){// 13. same seed, same sea; reset returns to the start
 const D=load();D.advance(9);const a=D.hash();D.sea.solid(3,{x:0,z:20,yaw:0,hx:4,hz:2,top:2,bottom:-9});D.sea.surf=1.5;D.advance(5);D.reset();D.advance(9);const E=load();E.advance(9);say(a===D.hash()&&a===E.hash(),'13 repeat after reset',D.hash(),'fresh load',E.hash(),'first run',a)}
if(want(14)){// 14. dig a hole under water: it dips and fills
 const D=load();D.sea.surf=0;const M=384,y=new Float32Array(M*M);for(let j=0;j<M;j++)for(let i=0;i<M;i++)y[j*M+i]=D.beachProfile(-48+(i+.5)*.25,-30+(j+.5)*.25);D.ground.field={N:M,dx:.25,x0:-48,z0:-30,y,version:0};D.sea.settle(-.6);D.advance(40);const before=D.sea.sample(0,18,o).depth;for(let j=0;j<M;j++)for(let i=0;i<M;i++)if(Math.hypot(-48+i*.25,-30+j*.25-18)<2)y[j*M+i]-=.5;D.ground.field.version++;D.advance(20);say(D.sea.sample(0,18,o).depth>before+.4,'14 hole of 0.5 m at z 18: depth',before.toFixed(2),'to',o.depth.toFixed(2))}
if(want(15)){// 15. cost
 for(const lite of[false,true])for(const L of[-.6,.9]){const D=load();D.sea.lite=lite;D.sea.settle(L);for(let q=0;q<6;q++)D.sea.solid(q,{x:q*12-30,z:20,yaw:.3*q,hx:1.6,hz:4,top:1.5,bottom:-9});D.advance(5);const c=process.cpuUsage(),n=1800;for(let i=0;i<n;i++)D.step();const u=process.cpuUsage(c);const t=process.cpuUsage();for(let i=0;i<2e5;i++)D.sea.sample((i*7.3)%90-45,(i*3.7)%90-25,o);const s=process.cpuUsage(t),t2=process.cpuUsage();for(let i=0;i<5e4;i++)D.sea.push((i*7.3)%90-45,20+(i*3.7)%40,1,10,-10,10);const p=process.cpuUsage(t2);
  const ms=(u.user+u.system)/1e3/n;say(ms<1.8,lite?'15 lite,':'15 cost,','tide',L,':',ms.toFixed(2),'ms per step with six solids; sample',((s.user+s.system)/2e5).toFixed(2),'us; push',((p.user+p.system)/5e4).toFixed(2),'us')}
 const D=load();let t=process.hrtime.bigint();D.sea.sample(0,0);const a=Number(process.hrtime.bigint()-t)/1e6;D.reset();t=process.hrtime.bigint();D.sea.sample(0,0);console.log('     first fill',a.toFixed(0),'ms, after a reset',(Number(process.hrtime.bigint()-t)/1e6).toFixed(0),'ms')}
if(want(16)){// 16. ten minutes of the largest surf
 const D=load();D.sea.surf=1.5;D.sea.setTide(.3);let top=0,hi=0,ok=true;const F=D.sea.field;for(let i=0;i<36000;i++){const t=i/60;for(let q=0;q<6;q++){const x=q*14-35+4*Math.sin(t*.4+q),z=30+26*Math.sin(t*.13+q);D.sea.solid(q,{x,z,yaw:Math.sin(t*.2+q),hx:1.6,hz:4.5,top:1.5,bottom:q&1?-9:-1});D.sea.push(x,z,2,3000*Math.sin(t),-50000,-6000)}D.step();if(i%60===0)for(let k=0;k<F.h.length;k++){const d=F.h[k];if(!(d>=0&&d<50)||!Number.isFinite(F.hu[k]+F.hv[k]+F.foam[k]))ok=false;if(d>.1){top=Math.max(top,Math.hypot(F.hu[k],F.hv[k])/d);hi=Math.max(hi,F.B[k]+d)}}}
 let m=0;for(let q=0;q<40;q++){D.advance(.5);m+=D.sea.sample(0,55,o).eta/40}say(ok&&hi<6&&Math.abs(m-.3)<.25,'16 ten minutes at surf 1.5, six moving solids: finite',ok,', top speed',top.toFixed(1),'m/s, highest water',hi.toFixed(2),'m, mean level at z 55',m.toFixed(2),'(tide 0.30)')}
console.log(bad?bad+' FAILED':'all passed');process.exit(bad?1:0);
