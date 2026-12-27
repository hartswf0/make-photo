  /* ================= DEER, ARMADILLO, POSSUM. Sculpted from LDraw pieces (sculpt.py); moved the way they move on film.
     Deer: Muybridge, Animal Locomotion 1887, plates 681 and 683, Virginia deer walking, startled and galloping.
     Armadillo and possum: open footage and photographs on Wikimedia Commons (list in the README).
     One mesh each. Every piece belongs to one bone; the bones are moved on the graphics card. ================= */
  api.wild=(()=>{
   const DATA=/*WILD*/[];
   const V=T.Vector3,M4=T.Matrix4,TAU=Math.PI*2,S=Math.sin,CO=Math.cos,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=x=>(x=cl(x),x*x*(3-2*x)),S5=(a,b,x)=>sm((x-a)/(b-a)),fr=v=>v-Math.floor(v),wrap=v=>Math.atan2(S(v),CO(v)),R=(a,b)=>a+Math.random()*(b-a),bump=(p,c,w)=>{const d=Math.abs(fr(p-c+.5)-.5);return d<w?.5+.5*CO(Math.PI*d/w):0};
   const u8=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),NB=28;
   for(const d of DATA){d.P=new Int16Array(u8(d.pos).buffer);d.M=u8(d.meta);d.mid=[];{const n=[];for(let i=0;i<d.M.length/2;i++){const j=d.M[i*2],v=d.mid[j]??=new V();n[j]=(n[j]||0)+200;v.x+=d.P[i*9];v.y+=d.P[i*9+1];v.z+=d.P[i*9+2]}d.mid.forEach((v,j)=>v.multiplyScalar(1/n[j]))}d.pos=d.meta=null;for(const k in d.J){const j=d.J[k];d.J[k]=Array.isArray(j[0])?j.map(p=>new V(...p)):new V(...j)}}
   const geo=(d,skip,paint)=>{let n=0;const F=d.M.length/2;for(let i=0;i<F;i++)if(d.M[i*2]!==skip)n++;const P=new Int16Array(n*9),C=new Uint8Array(n*9),G=new Uint8Array(n*3),c=new T.Color();let o=0;for(let i=0;i<F;i++){const g=d.M[i*2];if(g===skip)continue;P.set(d.P.subarray(i*9,i*9+9),o*9);const q=d.c[d.M[i*2+1]];c.set(paint?.[q]??q);for(let k=0;k<3;k++){C[o*9+k*3]=c.r*255;C[o*9+k*3+1]=c.g*255;C[o*9+k*3+2]=c.b*255;G[o*3+k]=d.g[g]==='antler'?d.g.indexOf('head'):g}o++}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,3,true));g.setAttribute('gid',new T.BufferAttribute(G,1));g.computeBoundingBox();g.computeBoundingSphere();g.boundingSphere.radius*=1.3;return g};
   const inject=B=>q=>{q.uniforms.WB={value:B};q.vertexShader='attribute float gid;uniform mat4 WB['+NB+'];\n'+q.vertexShader.replace('#include <begin_vertex>','vec3 transformed=(WB[int(gid+.5)]*vec4(position*.005,1.)).xyz*200.;')};
   const KIND={
    /* how each one is timed. walk: which foot when (hind left, front left, hind right, front right), how long it stays down. run: the same at speed */
    Deer:{d:0,mass:1.35,run:7.4,walk:1.15,L:1.55,off:{walk:[0,.25,.5,.75],trot:[0,.5,.5,0],run:[0,.44,.06,.52]},duty:[.64,.5,.24],to:[1.7,2.9,3.6,5.2],stride:[1.35,.44],hi:[.12,.2,.34],spine:['rump','loin','chest'],tail:['tail']},
    Armadillo:{d:1,mass:.55,run:3.9,walk:.42,L:.8,off:{walk:[0,.25,.5,.75],trot:[0,.5,.5,0],run:[0,.5,.1,.6]},duty:[.62,.5,.36],to:[2.2,4,7,11],stride:[1.7,.5],hi:[.16,.22,.3],spine:['rump','b1','b2','b3','chest'],tail:['tail0','tail1','tail2','tail3']},
    Possum:{d:2,mass:.5,run:2.3,walk:.36,L:.7,off:{walk:[0,.3,.5,.8],trot:[0,.5,.5,0],run:[0,.5,.5,0]},duty:[.68,.52,.42],to:[2.4,4.2,20,30],stride:[1.7,.42],hi:[.16,.2,.24],spine:['rump','loin','chest'],tail:['tail0','tail1','tail2','tail3','tail4','tail5']},
    /* the two off the shelf: a grey baboon with a beard, and three horns' worth of bones with somebody riding it */
    Baboon:{d:3,mass:.95,run:5.2,walk:.8,L:1.25,off:{walk:[0,.25,.5,.75],trot:[0,.5,.5,0],run:[0,.5,.08,.58]},duty:[.64,.5,.34],to:[2,3.4,4.6,7],stride:[1.5,.46],hi:[.14,.2,.28],spine:['rump','loin','chest'],tail:['tail0','tail1','tail2','tail3']},
    Triceratops:{d:4,mass:2.6,run:5.6,walk:.9,L:2.3,off:{walk:[0,.25,.5,.75],trot:[0,.5,.5,0],run:[0,.5,.1,.6]},duty:[.68,.54,.4],to:[2,3.4,5,8],stride:[1.4,.44],hi:[.12,.18,.24],spine:['rump','loin','chest'],tail:['tail0','tail1','tail2','tail3','tail4','tail5']}};
   const t1=new V(),t2=new V(),t3=new V(),t4=new V(),t5=new V(),t6=new V(),b4=new V(),b5=new V(),b6=new V(),A1=new M4(),A2=new M4(),EU=new T.Euler(),q1=new T.Quaternion(),q2=new T.Quaternion();
   const basis=(m,p,q,x)=>{b5.copy(q).sub(p).normalize();b4.copy(x).addScaledVector(b5,-x.dot(b5)).normalize();b6.copy(b4).cross(b5);return m.makeBasis(b4,b5,b6)};
   /* carry a rest bone p>q onto P>Q */
   const bone=(m,p,q,P,Q,x)=>{basis(A1,p,q,t6.set(1,0,0));basis(A2,P,Q,x);A1.transpose();m.multiplyMatrices(A2,A1);const e=m.elements;e[12]=P.x-p.x*e[0]-p.y*e[4]-p.z*e[8];e[13]=P.y-p.x*e[1]-p.y*e[5]-p.z*e[9];e[14]=P.z-p.x*e[2]-p.y*e[6]-p.z*e[10]};
   const about=(m,j,x,y,z)=>{EU.set(x,y,z,'YXZ');m.makeRotationFromEuler(EU);const e=m.elements;e[12]=j.x-j.x*e[0]-j.y*e[4]-j.z*e[8];e[13]=j.y-j.x*e[1]-j.y*e[5]-j.z*e[9];e[14]=j.z-j.x*e[2]-j.y*e[6]-j.z*e[10];return m};
   const all=[];
   const make=(name,X,Z,o={})=>{
    const K=KIND[name],D=DATA[K.d],J=D.J,size=o.size||1,k=D.k*size,deer=K.d===0,dillo=K.d===1,poss=K.d===2,bab=K.d===3,trike=K.d===4,a=specimen(name,X,Z,K.L*size,1),g=a.root,P=g.position;
    const gi=n=>D.g.indexOf(n),WB=Array.from({length:NB},()=>new M4()),mat=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,shininess:26,specular:0x3a3730});mat.onBeforeCompile=inject(WB);mat.customProgramCacheKey=()=>'wild';a.mat=mat;
    const key=K.d+(o.doe?'d':'')+(o.fawn?'f':''),G=make.G[key]??=geo(D,o.doe||o.fawn?gi('antler'):-1,o.fawn?{[0xA9764B]:0xB07A4A,[D.c.spot]:0xF2F0E8}:null);
    const mesh=new T.Mesh(G,mat);mesh.name=name+' / '+D.parts+' LDraw pieces';mesh.scale.setScalar(k*.005);mesh.castShadow=mesh.receiveShadow=true;const dep=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});dep.onBeforeCompile=inject(WB);dep.customProgramCacheKey=()=>'wildD';mesh.customDepthMaterial=dep;g.add(mesh);
    const legs=[['hL',0],['fL',1],['hR',2],['fR',3]].map(([n,i])=>{const [A,B,C,E]=J[n];return{n,i,front:n[0]==='f',side:n[1]==='R'?1:-1,A,B,C,D:E,ab:A.distanceTo(B),bc:B.distanceTo(C),m:[gi(n+'0'),gi(n+'1'),gi(n+'2')],w:new V(),from:new V(),down:null,k:1,ready:true,p:new V(),kn:new V(),ho:new V(),hi_:new V()}});
    const legH=J.fL[0].y*k,HIP=J.rump,HL=J.hL[0],SL=J.fL[0],SP=K.spine,nS=SP.length-1,iS=SP.map(gi),iN=gi('neck'),iH=gi('head'),iJ=gi('jaw'),iE=[gi('earL'),gi('earR')],iBd=gi('beard'),iCn=gi('can'),iRd=gi('rider'),iT=K.tail.map(gi),jT=K.tail.map(n=>J[n]);
    /* the pose: each number eases to what the moment asks of it */
    const Q={hip:0,sh:0,neck:0,head:0,yaw:0,tilt:0,arch:0,bend:0,roll:0,tail:0,wag:0,curl:0,ears:0,earY:0,jaw:0,fz:0,paw:0,stamp:0,up:0,limp:0},W={...Q},vQ={...Q},RATE={hip:70,sh:70,neck:42,head:80,yaw:40,tilt:60,arch:60,bend:40,roll:46,tail:120,wag:90,curl:26,ears:160,earY:90,jaw:200,fz:60,paw:120,stamp:300,up:46,limp:60};
    let last=-1,ph=Math.random(),vf=0,act='',actT=0,actD=0,forced=0,init=false,yawW=0,LP=new V(),still=0,look=0,lookT=0,tick=0,wary=0,flee=0,fx=0,fz=0,dead=0,puffT=0,runT=0,fade=0;const lag=[0,0,0,0,0,0,0,0,0,0,0,0,0,0],old=WB.map(()=>new M4());
    Object.assign(a,{quad:true,wild:name,h:0,run:K.run*(o.fawn?.82:1),yaw:R(-3,3),mass:K.mass*size,leap:null,muzzle:null});g.rotation.y=a.yaw;
    const ACT=deer?{graze:6,listen:2.2,groom:1,rest:o.fawn?1.6:.7}:dillo?{root:6,dig:3,stand:1.4}:bab?{sit:7,scratch:2,listen:1}:trike?{sway:4,toss:1.4,listen:1}:{sniff:5,listen:1.2,wash:2};
    const LONG={graze:[7,16],listen:[2.4,5],groom:[3,5],rest:[14,26],root:[3,7],dig:[2.6,5],stand:[2.4,4],sniff:[3,7],wash:[4,7],threat:[2.6,3.6],dead:[9,15],wake:[3.4,3.4],stamp:[2.4,3.4],hunch:[2.5,4],sit:[6,11],scratch:[3,4.5],beg:[3.4,3.4],drink:[6.2,6.2],point:[5,5],sway:[4,8],toss:[1.8,1.8]};
    const led=()=>!api.wildFar?.(a),go_=(n,t)=>{act=n;actT=0;actD=t??R(...LONG[n]);a.wait=Math.max(a.wait,actD+.2);if(led())say('act',n,actD)};a.puppet=(n,d)=>{if(!(n in LONG))return;act=n;actT=0;actD=d;dead=n==='dead'||n==='wake'?1:0};
    const choose=()=>{if(!led()){act='';return}let s=0;for(const n in ACT)if(n!==act)s+=ACT[n];let r=Math.random()*s;for(const n in ACT)if(n!==act&&(r-=ACT[n])<=0){go_(n);return}go_(Object.keys(ACT)[0])};
    a.show=n=>{if(n in LONG){go_(n,8);a.speed=vf=0;still=1;a.tx=P.x;a.tz=P.z}};a.acts=Object.keys(LONG).filter(n=>n in ACT||(poss?['threat','dead'].includes(n):deer?n==='stamp':n==='hunch'));
    const say=(n,...r)=>{try{api.wildSay?.(a,n,...r)}catch{}};
    const spread=(x,z)=>{for(const b of all)if(b!==a&&b.wild==='Deer'&&deer&&!b.drive&&b.root.position.distanceTo(P)<16)b.warned?.(x,z)};
    a.warned=(x,z)=>{if(flee<=0&&!dead){fx=x;fz=z;setTimeout(()=>{if(!a.drive&&flee<=0){flee=R(2.6,3.8);say('flee')}},R(60,420))}};
    /* knocked down, or frightened past bearing: the possum does not decide this, it happens to it */
    const faint=()=>{if(!poss||dead)return;dead=1;go_('dead');a.speed=0;say('faint')};a.faint=faint;
    a.isDead=()=>!!dead;
    /* JUMP, when you are the animal, is the thing the animal is known for */
    a.trick=()=>{a.gripped=true;if(a.leap)return true;if(poss){if(dead){if(act==='dead')go_('wake')}else faint();return true}
     if(trike){go_('toss');say('horns');return true}a.leap={y:.01,vy:deer?5.4:bab?5.6:4.7,vx:S(a.yaw)*Math.max(a.speed,deer?2.4:0),vz:CO(a.yaw)*Math.max(a.speed,deer?2.4:0),own:1};say('jump');return true};
    const gnd=(x,z)=>a.flat?a.flat(x,z):a.seat?a.seat.y:(()=>{if(!api.foot||a.gy===undefined)return ground(x,z);const y=api.foot(x,z,a.gy);return y<a.gy-.5?a.gy:y})()+(a.lift||0);
    a.go=(t,dt,alert)=>{
     const dr=a.drive,mine=led();if(dr)dr.alive=true;if(dr||!mine){alert=false;a.fear=0;flee=0;wary=0}if(!mine&&dr&&dr.s>.1&&act!=='wake'&&act!=='drink'&&act!=='graze'&&act!=='root'&&act!=='sniff'){act='';dead=0}
     if(api.foot&&(a.gy===undefined||Math.abs(P.y-(a.leap?.y||0)-a.gy)>.9))a.gy=api.foot(P.x,P.z,P.y);
     /* what is out there: how near, how fast */
     let th=null,near=99,quick=0;if(!dr&&mine&&api.threat&&(tick%4===0||a.th)){th=a.th=tick%4===0?api.threat(P.x,P.z,a):a.th;if(th){near=th.d;quick=th.v}}
     if(!dr&&mine&&!a.leap&&!a.seat&&!a.actor?.rider&&!a.actor?.rag){
      if(deer&&!dead){if(flee<=0){if(near<2.6+quick*.42||alert){flee=R(2.4,3.6);fx=th?th.x:P.x-S(a.yaw);fz=th?th.z:P.z-CO(a.yaw);say('flee');spread(fx,fz)}else if(near<9+quick*.5){if(act!=='stamp'&&act!=='alert'&&wary<=0){go_(Math.random()<.55?'stamp':'listen');wary=R(5,9);fx=th.x;fz=th.z}}}else if(th&&near<11){fx=th.x;fz=th.z;flee=Math.max(flee,.8)}}
      if(dillo&&flee<=0&&(alert||near<1.7+quick*.32)){fx=th?th.x:P.x;fz=th?th.z:P.z;a.leap={y:.01,vy:R(4.1,4.9),vx:0,vz:0};flee=R(2.2,3.4);say('jump')}
      if(poss){if(!dead&&act!=='threat'&&wary<=0&&(near<3.4+quick*.2||alert)){go_('threat');wary=8;fx=th?th.x:P.x+S(a.yaw);fz=th?th.z:P.z+CO(a.yaw);say('hiss')}else if(act==='threat'&&(near<1.7||alert&&quick>1))faint();else if(act==='threat'&&actT>actD-.1){if(near<4)faint();else{flee=2.4}}}
     }
     if(!dr||dr.s<.05)a.gripped=false;if(mine&&dr&&dr.s>.08&&!a.gripped&&dead&&act==='dead')go_('wake');
     if(flee>0)flee-=dt;if(wary>0)wary-=dt;
     let dir=a.yaw,want=0;
     if(a.frozen){a.speed=0;act='';g.rotation.set(0,a.yaw,0);P.y=a.gy??P.y;a.pose(t);return}
     if(dr){dir=dr.h;want=act==='wake'||dead?0:dr.s*a.run*(a.skate?1.6:1)*(.3+.7*Math.max(0,CO(wrap(dir-a.yaw))))}
     else if(a.order&&mine){/* somewhere to be */const o_=a.order,D_=Math.hypot(o_.x-P.x,o_.z-P.z),far=D_>(a.speed>.3?o_.r*.8:o_.r);dir=far?Math.atan2(o_.x-P.x,o_.z-P.z):o_.face?Math.atan2(o_.face.x-P.x,o_.face.z-P.z):a.yaw;want=far?Math.min(a.run*(o_.run||.5),.5+D_*.9):0;if(!far&&Math.abs(wrap(dir-a.yaw))<.1)dir=a.yaw;if(far)act='';else if(o_.act&&act!==o_.act&&!(act==='drink'))go_(o_.act)}
     else if(!dead&&!a.seat&&mine){
      if(flee>0){dir=Math.atan2(P.x-fx,P.z-fz)+(deer?.35*S(t*1.7+a.phase):dillo?.7*S(t*4+a.phase):0);const hx=a.homeX-P.x,hz=a.homeZ-P.z,hd=Math.hypot(hx,hz);if(hd>20)dir+=wrap(Math.atan2(hx,hz)-dir)*cl((hd-20)/14);want=a.run*(poss?.9:.96);act='run';if(flee<dt*1.5&&deer){go_('listen',R(2.5,4));wary=2}}
      else if(act==='threat'||act==='stamp'||(act==='listen'&&wary>0)){dir=Math.atan2(fx-P.x,fz-P.z);want=0;const e=wrap(dir-a.yaw);if(Math.abs(e)>.25&&act!=='threat')dir=a.yaw+e*.4}
      else if(!far_()){}
      else{const ax=a.tx-P.x,az=a.tz-P.z,D_=Math.hypot(ax,az);if(a.wait>0){a.wait-=dt;/* grazing and rooting go forward a step at a time */if((act==='graze'||act==='root'||act==='sniff')&&fr(actT*(deer?.13:.3))<(deer?.16:.55)){want=K.walk*(deer?.42:.62);dir=a.yaw+(dillo?.9*S(actT*2.1+a.phase):.25*S(actT*.4+a.phase))*dt*14*.12}}else if(D_>.5){dir=Math.atan2(ax,az);want=Math.min(D_*1.4,K.walk*(deer?1:1.25));act='walk'}else{let x,z,n=0;do{x=a.homeX+R(-9,9);z=a.homeZ+R(-9,9)}while(n++<6&&o.ok&&!o.ok(x,z));if(o.follow&&Math.random()<.75){const f=o.follow.root.position;x=f.x+R(-2.6,2.6);z=f.z+R(-2.6,2.6)}a.tx=x;a.tz=z;choose()}}
     }
     if(!dr&&act==='walk'&&a.wait>0)act='';
     const e=wrap(dir-a.yaw),tr=(dr||flee>0?(deer?6.5:9):poss?2.4:3.4);a.yaw+=cl(e*tr,-7,7)*dt*(a.leap?.3:1);
     if(!dr)want*=Math.max(flee>0?.35:.1,CO(e));a.speed+=(want-a.speed)*Math.min(1,dt*(flee>0||dr?(deer?5.5:8):3.6));if(!want&&a.speed<.03)a.speed=0;
     let vx=S(a.yaw)*a.speed,vz=CO(a.yaw)*a.speed;const U=a.leap;
     if(U?.clm){U.vx=U.vz=0;U.vy=3.3+11*dt}if(U){U.vy=a.wing?Math.max(-2.2,U.vy-(U.vy<0?3.4:6)*dt):U.vy-11*dt;U.y+=U.vy*dt;vx=U.vx||0;vz=U.vz||0;if(U.y<=0&&U.vy<0){a.leap=null;init=false;vQ.hip=vQ.sh=7*(deer?1:.5);say('land')}}
     P.x+=vx*dt;P.z+=vz*dt;
     if(api.clearBody&&!(U&&(U.y>.8||U.clm))&&!(a.gy>ground(P.x,P.z)+1.2)){const q=api.clearBody(P.x,P.z,deer?.3*size:.17);if(flee<=0&&!dr&&Math.hypot(q[0]-P.x,q[1]-P.z)>.02&&a.wait<=0&&a.speed>.1){a.wait=.1;a.tx=P.x;a.tz=P.z}P.x=q[0];P.z=q[1]}
     if(api.foot&&!a.seat){const g0=a.gy??ground(P.x,P.z),L=a.leap,H=g0+(L?Math.max(L.y,0):0),y=api.foot(P.x,P.z,H-(L?.12:0));if(L){L.y+=g0-y;if(L.clm&&H>L.clm+.1){L.clm=0;L.vy=2.6;L.vx=S(a.yaw)*3;L.vz=CO(a.yaw)*3}}else if(y<g0-.45)a.leap={y:g0-y,vy:0,vx,vz};a.gy=y}
     g.rotation.order=U?.clm?'YXZ':'XYZ';g.rotation.set(U?.clm?-1.2:0,a.yaw,0);a.pose(t)};
    const far_=()=>true;
    a.pose=t=>{
     const dt=last<0?0:Math.min(.05,Math.max(0,t-last));last=t;tick++;actT+=dt;
     const off_=a.airborne||a.actor?.recover>0,leap=a.leap?.y||0,air=off_||leap>.02,Y=off_?0:g.rotation.y,cy=CO(Y),sy=S(Y);
     if(!init||P.distanceToSquared(LP)>4){init=true;for(const l of legs)l.down=null}LP.copy(P);
     vf+=(a.speed/k-vf)*Math.min(1,dt*14);const LH=J.fL[0].y,v=air?0:vf,n=v/LH,mov=!a.skate&&!a.seat&&n>.12;still=mov||air?0:still+dt;
     let yr=dt?wrap(a.yaw-yawW)/dt:0;yawW=a.yaw;yr=cl(yr,-6,6);
     const trot=S5(K.to[0],K.to[1],n),fast=S5(K.to[2],K.to[3],n),walk=1-trot,mv=S5(.1,.7,n),stride=LH*Math.min(deer?3.4:3,K.stride[0]+K.stride[1]*n),Ts=stride/Math.max(.05,v),duty=Math.min(.86,(K.duty[0]*walk+K.duty[1]*trot)*(1-fast)+K.duty[2]*fast);
     if(mov)ph=fr(ph+dt/Ts);const w2=ph*TAU,O=K.off;
     for(const l of legs){const i=l.i;let o1=O.walk[i],o2=O.trot[i],o3=O.run[i];if(o2-o1>.5)o2-=1;if(o1-o2>.5)o2+=1;const m=o1+(o2-o1)*trot;if(o3-m>.5)o3-=1;if(m-o3>.5)o3+=1;l.off=m+(o3-m)*fast}
     /* ---- what it is doing ---- */
     lookT-=dt;if(lookT<0){lookT=R(.6,2.6);look=R(-.8,.8)}
     for(const n_ in W)W[n_]=0;const T_=t+a.phase*3,br=S(T_*(deer?2.1:3.3));let nod=0,quiver=0,dig=0,shiver=0;
     W.neck=deer?.12:0;W.tail=deer?-1.15:dillo?0:0;W.earY=.3*S(T_*.7)*S(T_*1.9);
     if(!mov&&!air&&still>.3&&!a.seat){
      if(act==='run'||act==='walk'||!act)choose();const u=actT,D_=actD,env=S5(0,.6,u)*(1-S5(D_-.5,D_,u));
      if(u>D_&&act!=='dead'&&(led()||act==='wake'||u>D_+3)){if(act==='wake'){dead=0;act='';a.wait=0;flee=a.drive?0:1.2}else if(a.wait<=.1||a.drive)choose();else choose()}
     }
     switch(act){
      /* head down and pulling; before it goes down, and as it comes up, the tail flicks */
      case'graze':{const up=fr(actT*.105)>.84;if(!up){W.neck=1.62;W.head=.3;W.sh=2.7;W.hip=-.35;W.fz=.7;nod=.05*S(actT*7.5)*(S(actT*1.3)>-.3?1:0);W.yaw=.3*S(actT*.5);W.jaw=0}else{W.neck=-.02;W.head=-.02;W.yaw=look*.9;W.ears=.35;quiver=.05*S(actT*15)}const f=fr(actT*.105);if(f>.78&&f<.86||f>.97)W.wag=.75*S(actT*26);break}
      case'listen':W.neck=-.14;W.head=-.03;W.yaw=wary>0?0:look;W.ears=.45;W.earY=wary>0?.55:look*.7;W.tail=deer?(wary>0?-.12:-1.0):0;if(poss){W.sh=-.8;W.head=-.25}break;
      case'groom':W.neck=.75;W.head=.7;W.yaw=1.25*(a.phase>3?1:-1);W.bend=.35*(a.phase>3?1:-1);W.tilt=.4;nod=.09*S(actT*9);break;
      case'rest':W.hip=deer?6.9:1;W.sh=deer?6.6:1;W.neck=.05+(fr(actT*.07)>.6?.5:0);W.yaw=look*.5;W.ears=.1;nod=.018*S(actT*8);break;
      /* forefoot up high, held, then down: a warning to whatever is watching */
      case'stamp':{const q=fr(actT*.8);W.neck=-.16;W.head=-.02;W.ears=.55;W.earY=.6;W.tail=-.1;W.stamp=q<.55?S5(0,.3,q):0;W.sh=q>.55&&q<.68?.35:0;if(W.stamp&&!a.stampy)a.stampy=1;else if(!W.stamp&&a.stampy){a.stampy=0;say('stamp')}break}
      case'root':W.head=.42;W.sh=.35;W.yaw=.45*S(actT*2.6);nod=.09*S(actT*14);W.arch=.1;break;
      case'dig':W.head=.3+.05*S(actT*9);W.sh=-.5;W.hip=.2;W.arch=.14;dig=1;W.wag=.2*S(actT*9);puffT-=dt;if(puffT<0&&still>.4){puffT=.17;say('dig')}break;
      case'stand':W.sh=-6.6;W.hip=.9;W.arch=.2;W.head=.1+.14*S(actT*11)*(S(actT*2.4)>0?1:.2);W.yaw=.5*S(actT*1.3);W.paw=1;W.ears=.2;break;
      case'hunch':W.hip=.5;W.sh=.6;W.arch=.85;W.head=1.05;W.tail=-.35;break;
      /* on his backside, hands on his knees */
      case'sit':case'beg':case'drink':case'point':W.hip=4.5;W.sh=-1.1;W.arch=.34;W.paw=1;W.head=.62;W.yaw=act==='sit'?look*.9:0;W.tail=-.5;nod=.02*br;if(act==='beg')W.head=.5+.08*S(actT*5);
       if(act==='drink'){const q=S5(.5,1.2,actT)*(1-S5(4.4,5,actT));W.head=.62-1.15*q;nod=q*.05*S(actT*9);if(actT>5.1&&!a.burped){a.burped=1;say('burp')}if(actT>5.1&&actT<5.5)W.head=.1}else a.burped=0;break;
      case'scratch':W.hip=4.5;W.sh=-1.1;W.arch=.4;W.paw=1;W.head=.8;W.yaw=.5;W.bend=.3;W.tail=-.5;break;
      /* dry bones, shifting their weight */
      case'sway':W.neck=0;W.head=.14+.1*S(actT*1.1);W.yaw=.35*S(actT*.8);W.roll=.05*S(actT*1.6);W.wag=.3*S(actT*1.3);W.jaw=.12+.1*S(actT*2.3);break;
      case'toss':{const q=S5(0,.5,actT)*(1-S5(.6,.95,actT));W.head=.62*q-.55*S5(.55,.8,actT)*(1-S5(1.2,1.7,actT));W.sh=2*q;W.jaw=.4*S5(.6,.8,actT);W.wag=.5*S(actT*7);shiver=.012*S(actT*60);break}
      case'sniff':W.head=.34;W.sh=.45;W.yaw=.55*S(actT*1.2);nod=.05*S(actT*12);break;
      case'wash':W.sh=-3.4;W.hip=.8;W.arch=.35;W.paw=1.2+.0;W.head=.55+.12*S(actT*10);break;
      /* mouth wide open, fifty teeth, swaying, drooling: all of it bluff */
      case'threat':W.jaw=.92;W.head=-.24;W.sh=-.4;W.hip=.35;W.arch=.22;W.yaw=.16*S(actT*2.2);W.bend=.12*S(actT*2.2);shiver=.018*S(actT*47);W.ears=-.4;W.tail=.25;break;
      /* and when that fails: over on its side, feet curled, tongue out */
      case'dead':W.limp=1;W.roll=1.5;W.hip=2.7;W.sh=2.6;W.arch=.5;W.jaw=.42;W.head=.35;W.curl=.34;W.tilt=.1;W.ears=actT>actD-2.4?.35*S(actT*31)*(S(actT*3)>.4?1:0):0;if(actT>actD&&led()&&!a.drive){if(near_()<4.5)actD=actT+1.5;else go_('wake')}break;
      case'wake':{const q=actT;W.limp=q<1.7?1:0;W.roll=q<1.7?1.5:0;W.hip=q<1.7?2.7:.2;W.sh=q<1.7?2.6:0;W.arch=.4*(1-S5(1.6,2.4,q));W.head=q<1.7?-.2:-.1;W.yaw=q<1.7?0:.8*S(q*3.4);W.curl=.2;W.ears=.2;if(q>=actD){dead=0;act='';a.wait=.2;flee=a.drive?0:1.4}break}}
     if(mov){W.yaw=cl(yr*.16,-.5,.5)+(act==='graze'||act==='root'||act==='sniff'?W.yaw*.6:0);W.bend=cl(yr*.09,-.4,.4);if(deer&&act!=='graze'){W.neck=.12+.2*trot-.12*fast;W.head=0;W.sh=0;W.hip=0;W.tail=-1.05;W.ears=fast>.3?-.5:.1}
      if(deer&&(flee>0||a.drive&&fast>.5)){W.tail=.75;W.wag=.34*S(w2)}
      if(dillo&&act!=='root'){W.head=.12;W.ears=-.2;W.tail=.1*fast}if(poss&&act!=='sniff'){W.head=.05;W.ears=.05}}
     if(bab&&!Q.paw&&!mov)W.head=Math.max(W.head,.12);if(bab&&mov){W.head=.1;W.tail=.1}if(trike&&mov){W.head=.1;W.jaw=.1;W.wag=.2*S(w2)}
     /* on a trunk: chin up, belly in, tail against the bark */
     if(a.flat){for(const n_ of['hip','sh','roll','limp','paw','stamp','jaw'])W[n_]=0;W.hip=W.sh=bab?1.6:.5;W.head=-.3;W.yaw=mov?0:look*.8;W.arch=bab?.12+.14*S(w2)*mv:.05;W.tail=bab?-.35:poss?.12:.1;W.curl=poss?.2:0;W.ears=.2}
     if(a.noLegs)W.hip=W.sh=W.limp=W.roll=0;
     if(air){W.tail=deer?.85:.3;W.stamp=0;W.limp=0;W.roll=0;const vy=a.leap?.vy||0;W.hip=W.sh=0;if(dillo){W.arch=-.55+.9*S5(2,-2,vy);W.head=-.1}if(deer){W.neck=-.05;W.arch=cl(-vy*.06,-.25,.25);W.up=0}}
     if(a.seat?.bench){for(const n_ in W)W[n_]=0;W.neck=deer?.12:0;W.tail=deer?-1.1:poss?.22:0;W.yaw=look*.4;act='';actT=0}else if(a.seat){W.hip=deer?5:1.2;W.sh=deer?0:.6;W.tail=deer?-1.1:0}
     for(const n_ in W){const c=RATE[n_],w=Math.sqrt(c);vQ[n_]+=((W[n_]-Q[n_])*c-1.8*w*vQ[n_])*dt;Q[n_]+=vQ[n_]*dt}
     const gy=gnd(P.x,P.z);if(!off_)P.y=gy+leap;
     let rise=0;if(!air){const d=.32*a.L;rise=(gnd(P.x+sy*d,P.z+cy*d)-gnd(P.x-sy*d,P.z-cy*d))/(2*d)}
     /* ---- the trunk. At a run the back closes under the gathered feet and opens as the hind feet leave the ground (plate 683) ---- */
     const F=fast*mv,Tr=trot*(1-fast)*mv,Wk=walk*mv,SP_=SL.z-HL.z;
     let up=F*LH*(deer?.23*bump(ph,.33,.26)+.08*bump(ph,.82,.2)-.08:.12*S(w2*2))+Tr*LH*.045*CO(w2*2+.5)+Wk*LH*.014*CO(w2*2)+.02*br*(1-mv);
     const arch=Q.arch+F*(deer?.42:dillo?.5:.16)*CO(w2-TAU*.93),pit=Math.asin(cl((Q.sh-Q.hip)/SP_,-.93,.85))-Math.atan(rise)*.92-F*(deer?.17:.13)*CO(w2-TAU*.13),roll=(deer?.03:dillo?.09:.12)*Wk*S(w2)+(poss?.09:.03)*Tr*S(w2)-cl(yr*v*.004,-.16,.16)+shiver,lat=Q.bend+(poss?.16:dillo?.1:.02)*(Wk+Tr)*S(w2+.4);
     const side=Q.roll,m0=WB[iS[0]];
     about(A1,HIP,pit-arch*.5,-lat*.5,roll);const e0=A1.elements;e0[13]+=up-Q.hip;m0.copy(A1);
     for(let i=1;i<=nS;i++){const m=WB[iS[i]];m.multiplyMatrices(WB[iS[i-1]],about(A2,J[SP[i]],arch/nS,lat/nS,0))}
     if(side>.01){/* lying down on one side: the spine comes to rest half a body's width off the ground */const wd=deer?2.1:dillo?4:2.05,h=HIP.y+up-Q.hip,s_=S(side);A2.makeRotationZ(side);A2.elements[12]=h*s_;A2.elements[13]=h+(wd-h)*s_-h*CO(side);for(const i of iS)WB[i].premultiply(A2)}
     const ch=WB[iS[nS]],rp=m0;
     /* ---- neck and head: the head stays level while the body works under it ---- */
     const lev=(pit+arch*.5)*(side>.4?0:.86),stepN=Wk*(deer?.07:.03)*S(w2*2+.3)+F*(deer?.13:.05)*S(w2+1.2);
     if(iN>=0){about(A2,J.neck,Q.neck-lev*.7+stepN*.7,Q.yaw*.45,0);WB[iN].multiplyMatrices(ch,A2);about(A2,J.head,Q.head-Q.neck*(Q.neck>.5?.0:1)*1-lev*.3-stepN*.5+nod+(Q.neck>.5?(Q.head>.5?.0:0):0),Q.yaw*.6,Q.tilt);if(Q.neck>.5){about(A2,J.head,Q.head-Q.neck*.62+nod,Q.yaw*.6,Q.tilt)}WB[iH].multiplyMatrices(WB[iN],A2)}
     else{about(A2,J.head,Q.head-lev+stepN+nod+quiver,Q.yaw,Q.tilt+shiver*2);WB[iH].multiplyMatrices(ch,A2)}
     if(iJ>=0){about(A2,J.jaw,Q.jaw,0,0);A2.elements[13]+=.42*(1-cl(Q.jaw*5));WB[iJ].multiplyMatrices(WB[iH],A2)}
     for(let i=0;i<2;i++){if(iE[i]<0)continue;const s=i?1:-1,tw=Math.pow(Math.max(0,CO(T_*2.1+i*2.3)),24)*.5;about(A2,J[i?'earR':'earL'],Q.ears*(deer?.5:.3)+tw*.6,s*(Q.earY*.9+tw)+(deer?s*Q.ears*.6:0),s*(Q.ears<0?-Q.ears*.7:0));WB[iE[i]].multiplyMatrices(WB[iH],A2)}
     /* the beard hangs: it stays plumb while the head goes up and down */
     if(iBd>=0){const e=WB[iH].elements,p_=Math.atan2(e[6],e[5]);lag[12]+=(-p_*.85-lag[12])*Math.min(1,dt*9);lag[13]+=((-yr*.12+.06*S(w2)*mv)-lag[13])*Math.min(1,dt*7);about(A2,J.beard,cl(lag[12]+(a.flat?-1.2:0),-1.5,1.5)+.1*S(w2*2)*mv,0,lag[13]);WB[iBd].multiplyMatrices(WB[iH],A2)}
     if(iRd>=0){about(A2,J.rider,.1*S(w2*2+1)*mv-.12*F,.25*S(T_*.7),.08*S(w2)*mv);WB[iRd].multiplyMatrices(ch,A2)}
     /* ---- tail: the root leads, the tip comes after ---- */
     const nT=iT.length,sw=Q.wag+(dillo?.12*S(w2)*mv:poss?.1*S(T_*.8)+.12*S(w2)*mv:0)-yr*.05;let pr=rp;
     for(let i=0;i<nT;i++){const tx=i?lag[(i-1)*2]:sw,ty=i?lag[(i-1)*2+1]:Q.tail;lag[i*2]+=(tx-lag[i*2])*Math.min(1,dt*(i?11:30));lag[i*2+1]+=(ty-lag[i*2+1])*Math.min(1,dt*(i?10:30));
      let px=0,py=lag[i*2]*(nT>1?.6:1);if(deer)px=Q.tail;else{const c=i/nT;px=i?-.02:-lag[1]*.8-pit*.7+arch*.4;if(poss){px-=i?(.05+.05*S(T_*.6+i*.8)):0;py+=Q.curl+.12*S(T_*.5-i*.7);if(i>2)px-=.12*(1+S(T_*.37))}if(act==='stand')px+=i?.12:0;if(Q.limp>.02){const q=cl(Q.limp);px+=(-.2-px)*q;py+=((i===0?.62:i===2?-.6:0)-py)*q}}
      about(A2,jT[i],px,py,0);WB[iT[i]].multiplyMatrices(pr,A2);pr=WB[iT[i]]}
     /* ---- feet: put down, stay where they were put, and the body goes over them ---- */
     const world=(x,z,o)=>o.set(P.x+k*(x*cy+z*sy),0,P.z+k*(z*cy-x*sy));let st=0;for(const l of legs)if(l.down===false)st++;
     const lie=cl(Math.max(Q.hip/LH-.35,0)*2.4),X_=t5.setFromMatrixColumn(ch,0).normalize();
     for(const l of legs){
      const fnt=l.front,par=fnt?ch:rp,D_=l.D;t1.copy(l.A).applyMatrix4(par);l.hi_.copy(t1);
      let nx=D_.x+(t1.x-l.A.x)*.55,nz=D_.z+(t1.z-l.A.z)*(fnt?1:.8)+(fnt?Q.fz*(l.side<0?1.5:-1.1):0)+(lie?(fnt?-1.6:3.4)*lie*(deer||bab?1:.3):0),tx,ty,tz,ang=0;
      if(l.down===null||a.skate||a.seat){world(nx,nz,l.w);l.from.copy(l.w);l.down=true;l.k=1}
      const u=fr(ph-l.off);if(u<duty)l.ready=true;
      if(!air){world(nx,nz,t2);const miss=Math.hypot(t2.x-l.w.x,t2.z-l.w.z)/k;
       if(l.down){let go=0;if(mov){if(u>=duty&&l.ready||miss>LH*1.1)go=1}else if(miss>(still>.3&&!st?.35:1.1)&&st<2)go=2;if(go){l.down=false;l.k=0;l.from.copy(l.w);l.ready=false;l.dur=go===2?.2:cl((1-duty)*Ts,.05,.5);l.h=LH*(go===2?.1:K.hi[0]*walk+K.hi[1]*trot*(1-fast)+K.hi[2]*fast);st++}}
       if(!l.down){l.k=Math.min(1,l.k+dt/l.dur);const rem=(1-l.k)*l.dur;world(nx,nz+(mov?v*duty*Ts*.5+v*rem:0),t2);const e=l.k*l.k*(3-2*l.k);l.w.x=l.from.x+(t2.x-l.from.x)*e;l.w.z=l.from.z+(t2.z-l.from.z)*e;if(l.k>=1){l.down=true;st--;if(mov)say('foot',F)}}
       const wx=(l.w.x-P.x)/k,wz=(l.w.z-P.z)/k,q=l.down?0:S(Math.PI*l.k);tx=wx*cy-wz*sy;tz=wx*sy+wz*cy;ty=(gnd(l.w.x,l.w.z)-P.y)/k+D_.y+(l.down?0:q*l.h);
       ang=l.down?0:(fnt?-1:1)*S(Math.PI*Math.min(1,l.k*1.2))*(mov?(fnt?.7+.75*fast:.45+.35*fast):.4)
      }else{l.down=null;const vy=a.leap?.vy||0,o_=S5(-1,3,vy),fl=off_?1:0;/* in the air: hind legs trail as it goes up and swing under as it comes down */tx=D_.x*1.02;tz=D_.z+(fnt?(deer?-1.6*o_+2.4*(1-o_):dillo?.9:.3):(deer?-4.2*o_+2.2*(1-o_):dillo?-1.6*o_+.4:0));ty=D_.y+LH*(fnt?.3*o_+.08:.16+.12*(1-o_));ang=fnt?-1.2*o_:.35*o_;if(fl){const w_=t*7+l.i*1.5;tz+=.8*S(w_);ty+=LH*.1*CO(w_)}}
      /* the paws at work */
      if(fnt&&dig&&!mov){const c=actT*13+(l.side>0?Math.PI:0);tz+=1.6+1.7*S(c);ty+=1.1*Math.max(0,CO(c));tx-=l.side*.7;ang=-.3*CO(c)}
      if(!fnt&&dig&&!mov&&fr(actT*.55)>.82&&l.side>0){const q=fr(actT*.55);tz-=2.6*S((q-.82)/.18*Math.PI);ty+=.8*S((q-.82)/.18*Math.PI)}
      if(fnt&&bab&&Q.paw>.02&&!a.flat){const R_=l.side>0,hz=HL.z;t3.set(l.side*1.75,3.9,hz+4.7);if(R_&&act==='beg')t3.set(1.1,5.4+.5*S(actT*5),hz+9.2);if(R_&&act==='point')t3.set(1.4,8.2,hz+9.6);if(R_&&act==='drink'){const q=S5(.3,1.1,actT)*(1-S5(4.5,5.1,actT));t2.set(0,5.9,10.2).applyMatrix4(WB[iH]);t2.y-=1.4;t3.lerp(t2,q)}if(R_&&act==='scratch')t3.set(2.3,6.2+.7*S(actT*16),hz+2.6);const q=cl(Q.paw);tx+=(t3.x-tx)*q;ty+=(t3.y-ty)*q;tz+=(t3.z-tz)*q;ang+=(R_&&act==='drink'?-.5:-.35)*q}
      else if(fnt&&Q.paw>.02&&!bab){const c=act==='wash'?actT*8.5:0;t3.set(l.side*(poss?.8:1.7),act==='wash'?J.head.y+.2+.5*S(c):SL.y-2.1+.2*S(actT*4+l.side),(act==='wash'?J.head.z+3.1+.5*CO(c):SL.z+1.7)).applyMatrix4(ch);const q=cl(Q.paw);tx+=(t3.x-tx)*q;ty+=(t3.y-ty)*q;tz+=(t3.z-tz)*q;ang+=(-.9-ang)*q}
      if(fnt&&l.side<0&&Q.stamp>.01){ty+=4.6*Q.stamp;tz+=1.4*Q.stamp;ang-=1.25*Q.stamp}
      if(Q.limp>.02){const q=Q.limp;t3.set(l.D.x*.8,l.A.y-(l.A.y-l.D.y)*.55,l.D.z+(fnt?-.5:1.4)).applyMatrix4(par);tx+=(t3.x-tx)*q;ty+=(t3.y-ty)*q;tz+=(t3.z-tz)*q;ang+=((fnt?-.8:.7)-ang)*q}
      if(lie>0&&deer)ang+=(fnt?-1.35:1.05)*lie;
      /* cannon bone up from the foot, then two bones from there to the hip */
      const hy=l.C.y-D_.y,hz=l.C.z-D_.z,cs=CO(ang),sn=S(ang);t2.set(tx+(l.C.x-D_.x),ty+hy*cs+hz*sn,tz+hz*cs-hy*sn);t3.copy(t2).sub(t1);let d=t3.length();const mx=(l.ab+l.bc)*.998;
      if(d>mx){t3.multiplyScalar(mx/d);d=mx;const cx=t1.x+t3.x,cy_=t1.y+t3.y,cz=t1.z+t3.z;if(!l.down||air){tx+=cx-t2.x;ty+=cy_-t2.y;tz+=cz-t2.z}else ty=Math.max(ty,D_.y*.4);t2.set(cx,cy_,cz)}
      d=Math.max(d,Math.abs(l.ab-l.bc)+.01);const ca=cl((l.ab*l.ab+d*d-l.bc*l.bc)/(2*l.ab*d),-1,1),al=l.ab*ca,sd=l.ab*Math.sqrt(1-ca*ca);t3.normalize();t4.setFromMatrixColumn(par,2).multiplyScalar(fnt?-1:1);if(lie&&!fnt)t4.x+=l.side*(bab?.8:.35);t4.addScaledVector(t3,-t4.dot(t3)).normalize();
      l.kn.copy(t1).addScaledVector(t3,al).addScaledVector(t4,sd);l.ho.copy(t2);l.p.set(tx,ty,tz);
      bone(WB[l.m[0]],l.A,l.B,l.hi_,l.kn,X_);bone(WB[l.m[1]],l.B,l.C,l.kn,l.ho,X_);bone(WB[l.m[2]],l.C,D_,l.ho,l.p,X_)
     }
     if(a.noLegs)for(const l of legs)for(const i of l.m)WB[i].makeScale(0,0,0).setPosition(l.hi_.x,l.hi_.y,l.hi_.z);if(a.actor?.wv?.tail)for(const i of iT){t1.copy(jT[0]).applyMatrix4(WB[iS[0]]);WB[i].makeScale(0,0,0).setPosition(t1.x,t1.y,t1.z)}if(a.noHead)for(const i of[iH,iJ,iBd,...iE])if(i>=0){t1.copy(J.head).applyMatrix4(iN>=0?WB[iN]:ch);WB[i].makeScale(0,0,0).setPosition(t1.x,t1.y,t1.z)}
     if(iCn>=0){if(a.can){WB[iCn].copy(WB[gi('fR2')])}else WB[iCn].makeScale(0,0,0)}
     if(a.have)for(const [n_,L_] of SETS)if(!a.have.has(n_))for(const i of L_)WB[i].makeScale(0,0,0);
     if(fade>0){fade=Math.max(0,fade-dt/.4);const f=fade*fade*(3-2*fade);if(a.keepW){/* where the limp body lay, seen from where the animal now stands */A1.copy(g.matrixWorld.compose(P,g.quaternion,g.scale)).invert().multiply(a.keepW);const e=A1.elements;e[12]/=k;e[13]/=k;e[14]/=k;for(const m of old)m.premultiply(A1);a.keepW=null}
      WB.forEach((m,i)=>{const c=D.mid[i];if(!c)return;q1.setFromRotationMatrix(m);q2.setFromRotationMatrix(old[i]);t1.copy(c).applyMatrix4(m).lerp(t2.copy(c).applyMatrix4(old[i]),f);m.makeRotationFromQuaternion(q1.slerp(q2,f));t2.copy(c).applyMatrix4(m);m.setPosition(t1.sub(t2))})}
    };
    const SETS=trike?[['skull',['head','jaw']],['ribs',['rump','loin','chest']],['tail',K.tail],['front',['fL0','fL1','fL2','fR0','fR1','fR2']],['hind',['hL0','hL1','hL2','hR0','hR1','hR2']],['rider',['rider']]].map(([n,L])=>[n,L.map(gi)]):[];
    /* one part of it by itself, for carrying about */
    a.piece=n=>{const L=SETS.find(s=>s[0]===n)[1],F=D.M.length/2,P_=[],C_=[],c=new T.Color();for(let i=0;i<F;i++)if(L.includes(D.M[i*2])){c.set(D.c[D.M[i*2+1]]);for(let q=0;q<9;q++)P_.push(D.P[i*9+q]*.005*k);for(let q=0;q<3;q++)C_.push(c.r,c.g,c.b)}const G_=new T.BufferGeometry();G_.setAttribute('position',new T.Float32BufferAttribute(P_,3));G_.setAttribute('color',new T.Float32BufferAttribute(C_,3));G_.computeVertexNormals();const at=new V();G_.computeBoundingBox();G_.boundingBox.getCenter(at);G_.translate(-at.x,-at.y,-at.z);return{geo:G_,at}};
    const near_=()=>a.th?a.th.d:99;
    /* ---- limp: the yard's ragdoll takes the bones, and gives them back when it gets up ---- */
    const sK=new M4().makeScale(k,k,k),order=[legs[2],legs[0],legs[3],legs[1]],TOP=new V(0,J.chest.y+1,(HL.z+SL.z)/2),HB=J.head.clone(),NBs=new V(0,J.head.y,J.head.z+(deer?4.4:poss?4.8:bab?4:trike?6:5.4)),TA=jT[0],TZ=deer?new V(0,TA.y-.3,TA.z-4.4):J['tail'+iT.length]||new V(0,TA.y-2,TA.z-7);
    a.ragStart=()=>{g.updateWorldMatrix(true,false);const W_=g.matrixWorld,at=(v,m)=>v.clone().applyMatrix4(WB[m]).multiplyScalar(k).applyMatrix4(W_),b=v=>v.clone().multiplyScalar(k),now=[],rest=[];
     order.forEach((l,i)=>{now[i]=at(l.A,l.front?iS[nS]:iS[0]);rest[i]=b(l.A);now[7+i]=at(l.B,l.m[0]);rest[7+i]=b(l.B);now[11+i]=at(l.D,l.m[2]);rest[11+i]=b(l.D)});now[4]=at(TOP,iS[nS>>1]);rest[4]=b(TOP);now[5]=at(HB,iH);rest[5]=b(HB);now[6]=at(NBs,iH);rest[6]=b(NBs);now[15]=at(TA,iT[0]);rest[15]=b(TA);now[16]=at(TZ,iT[iT.length-1]);rest[16]=b(TZ);const w=deer?.13:dillo?.17:bab?.2:trike?.24:.12;return new Rag(now,rest,[w,w,w,w,.1,.1,.05,.05,.05,.05,.05,.04,.04,.04,.04,.04,.03])};
    const rI=new M4(),rM=new M4(),pull=(i,p,q,P2,p_,q_)=>{t6.set(1,0,0);bone(WB[i],p,q,p_,q_,t5.setFromMatrixColumn(WB[iS[0]],0).normalize());t1.copy(p).applyMatrix4(WB[i]);const e=WB[i].elements;e[12]+=P2.x-t1.x;e[13]+=P2.y-t1.y;e[14]+=P2.z-t1.z};
    a.ragSkin=G=>{if(!G)return a.pose(last);g.updateWorldMatrix(true,false);rI.copy(g.matrixWorld).invert();const L=G.wl??=G.p.map(v=>v&&new V());G.p.forEach((v,i)=>v&&L[i].copy(v).applyMatrix4(rI).multiplyScalar(1/k));
     rM.copy(G.body()).multiply(sK);rM.premultiply(rI);const e=rM.elements;for(let i=0;i<12;i++)if(i%4!==3)e[i]/=k;e[12]/=k;e[13]/=k;e[14]/=k;for(const i of iS)WB[i].copy(rM);
     if(iN>=0)pull(iN,J.neck,HB,t2.copy(J.neck).applyMatrix4(rM).clone(),t2.clone(),L[5]);pull(iH,HB,NBs,iN>=0?t2.copy(HB).applyMatrix4(WB[iN]).clone():t2.copy(HB).applyMatrix4(rM).clone(),L[5],L[6]);if(iJ>=0)WB[iJ].multiplyMatrices(WB[iH],about(A2,J.jaw,poss?.4:0,0,0));for(const i of iE)if(i>=0)WB[i].copy(WB[iH]);if(iBd>=0)WB[iBd].copy(WB[iH]);if(iRd>=0)WB[iRd].copy(rM);if(iCn>=0&&!a.can)WB[iCn].makeScale(0,0,0);
     order.forEach((l,i)=>{const h=l.A.clone().applyMatrix4(rM);pull(l.m[0],l.A,l.B,h,L[i],L[7+i]);const kn=l.B.clone().applyMatrix4(WB[l.m[0]]);pull(l.m[1],l.B,l.C,kn,L[7+i],t3.copy(L[7+i]).lerp(L[11+i],.55).clone());const ho=l.C.clone().applyMatrix4(WB[l.m[1]]);pull(l.m[2],l.C,l.D,ho,L[7+i],L[11+i])});
     const n=iT.length,b0=TA.clone().applyMatrix4(rM);pull(iT[0],TA,TZ,b0,L[15],L[16]);for(let i=1;i<n;i++)WB[iT[i]].copy(WB[iT[0]]);init=false};
    a.ragKeep=()=>{a.keepW=g.matrixWorld.clone();WB.forEach((m,i)=>old[i].copy(m))};
    a.ragEnd=()=>{if(a.keepW){fade=1;init=false}act='';actT=actD=0;for(const n of Object.keys(Q))Q[n]=vQ[n]=0;/* a possum that has been thrown does the sensible thing */if(poss){dead=1;go_('dead',R(5,9));Q.roll=1.5;Q.limp=1;Q.hip=2.7;Q.sh=2.6}};
    a.rig={get act(){return act},set act(v){act=v},Q,W,legs,get phase(){return ph},set phase(v){ph=v},WB,limbs:legs.map(l=>({Av:l.A.clone().multiplyScalar(k),Bv:l.B.clone().multiplyScalar(k),Dv:l.D.clone().multiplyScalar(k),side:l.side,front:l.front,l,get w(){return l.w}}))};
    a.hipAt=(J.hL[0].y+J.fL[0].y)/2*k;a.wingAt=new V((deer?1.5:dillo?3.2:1.9)*k,(J.chest.y+(deer?1:dillo?1.6:1))*k,(J.chest.z-.4)*k);a.tailAt=new V(0,jT[0].y*k,jT[0].z*k);a.neck=(J.neck||J.head).clone().multiplyScalar(k);a.seatAt=new V(0,(J.chest.y+(deer?1.6:dillo?3.9:bab?2.4:trike?1.2:2))*k,(deer?-.5:-1)*k);a.headAt=()=>t1.set(0,J.head.y,J.head.z+2).applyMatrix4(WB[iH]).multiplyScalar(k).applyMatrix4(g.matrixWorld);
    a.k=k;a.pieces=D.parts;all.push(a);a.pose(0);return a};make.G={};
   return{make,all,KIND,DATA}})();
  /* who lives where: a small herd on the open grass by the road in, the diggers in soft ground, the possums near the scrap */
  {const M=api.wild.make,doe=M('Deer',-9,56,{doe:1,size:.92});M('Deer',-5,60.5,{size:1.04});M('Deer',-12,60,{doe:1,size:.88,follow:doe});M('Deer',-10.4,57.6,{fawn:1,size:.56,follow:doe});
   /* he lives by the den. The bones are in the ground, so what stands on the slab is nothing yet */const bones=M('Triceratops',8,50);bones.have=new Set();bones.frozen=true;bones.yaw=2.2;M('Baboon',-5,45);
   M('Armadillo',-19,33);M('Armadillo',21,21,{size:.9});M('Possum',-14,-20);M('Possum',10,30,{size:.92})}
