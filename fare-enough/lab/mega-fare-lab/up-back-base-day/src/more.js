 /* ================= FLOORS. A slab is something you stand on. The map of tops (HI) already knows where the garage pad, the den, the builders' floor and the desert rock are; people and wheels now use it too, not only small animals. ================= */
 const FLOOR=(()=>{let F=null,done=false,since=0;const CS=.25,X0=-76,Z0=-128;
  const make=()=>{done=true;const {NX,NZ,lowM}=HI,D=new Float32Array(NX*NZ),seen=new Uint8Array(NX*NZ),g_=ground;api.slab=null;
   for(let j=1;j<NZ-1;j++)for(let i=1;i<NX-1;i++){const o=j*NX+i,h=lowM[o];if(h<=-29000)continue;const d=h/100-g_(X0+(i+.5)*CS,Z0+(j+.5)*CS);if(d>.025&&d<.95)D[o]=d}
   const Y=o=>lowM[o]/100;let kept=0;
   for(let o=0;o<D.length;o++){if(!D[o]||seen[o])continue;const L=[o],q=[o];seen[o]=1;while(q.length){const a=q.pop();for(const b of[a+1,a-1,a+NX,a-NX])if(D[b]&&!seen[b]&&Math.abs(Y(a)-Y(b))<.07){seen[b]=1;q.push(b);L.push(b)}}
    /* big enough to stand about on, and low enough to step onto unless it is ground in its own right */
    let m=0;for(const a of L)m+=D[a];m/=L.length;if(L.length<56||m>.5&&L.length<260)for(const a of L)D[a]=0;else kept+=L.length}
   F=D;const at=(x,z)=>{const u=(x-X0)/CS-.5,v=(z-Z0)/CS-.5,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=NX-1||j>=NZ-1)return 0;const o=j*NX+i,a=F[o],b=F[o+1],c=F[o+NX],d=F[o+NX+1];if(!(a||b||c||d))return 0;const f=u-i,g=v-j;return(a*(1-f)+b*f)*(1-g)+(c*(1-f)+d*f)*g};
   api.slab=at;FLOOR.kept=kept};
  return{step(){if(done||HI.dead)return;if(!HI.ready){since=clock;return}if(clock-since>1.5||clock<since)make()},get done(){return done},now(){HI.redo();make()}}})();
 /* ================= CLIMBING. To an animal on a trunk the bark is the floor: the same legs, the same gait, stood on end. Some are made for it and some are not. ================= */
 const CLIMB=(()=>{const V=T.Vector3,TAU=pi*2,wr=v=>Math.atan2(sin(v),cos(v)),cl=(x,a=0,b=1)=>x<a?a:x>b?b:x;
  /* up: metres a second. turn: comes down head first, because its hind feet turn round. A cat's do not, so it backs down. hop: how far to the next tree */
  const SK={Squirrel:{v:3.1,turn:1,hop:6.5,hup:1},Baboon:{v:2.5,hop:5,hand:1},Cat:{v:2.1,hup:1},Rat:{v:1.6,turn:1},Raccoon:{v:1.25,turn:1},Possum:{v:.72,turn:1}};
  const skill=a=>a.apart||a.noLegs||a.skate||a.frozen?null:SK[a.name]||null;
  /* the line up the middle of each tree, from the pieces it was built out of */
  const TR=yardSections.trees.map((t,i)=>{const b=t.bones||[],P=[],rad=t.h*(t.pine?.018:.024);let p=null;for(let k=0;k<b.length;k+=6)if(b[k+4]>b[k+1]){p=[b[k],b[k+1],b[k+2]];break}if(!p)return null;P.push(p);const lim=t.pine?t.h*.72:t.h*.53;for(let n=0;n<14;n++){let q=null;for(let k=0;k<b.length;k+=6)if(Math.hypot(b[k]-p[0],b[k+1]-p[1],b[k+2]-p[2])<.01&&b[k+4]>p[1]+.3){const s=[b[k+3],b[k+4],b[k+5]],l=Math.hypot(s[0]-p[0],s[2]-p[2])/(s[1]-p[1]);if(!q||l<q.l)q={s,l}}if(!q||q.l>.8||q.s[1]+1.54>lim*1.15)break;P.push(p=q.s)}
   if(P.length<2)return null;const L=[0],W=P.map(p=>new V(t.x+p[0],t.y+1.32+p[1],t.z+p[2]));for(let k=1;k<W.length;k++)L.push(L[k-1]+W[k].distanceTo(W[k-1]));const S=L.at(-1)-.12;
   return{i,x:t.x,z:t.z,y:t.y,W,L,S,r:s=>{const u=cl(s/Math.max(1,L.at(-1)));return rad*(t.pine?1.2-1.0*u:1.22-.5*u)*(s<t.h*.25?1+.5*(1-s/(t.h*.25)):1)},mark:0}});
  const secs=new Map();const up_=t=>{let k=secs.get(t);if(k===undefined){k=api.salvage.targets().find(q=>q.kind==='tree'&&q.point&&Math.hypot(q.point.x-t.x,q.point.z-t.z)<.02)||null;secs.set(t,k)}return !k||!k.removed&&k.anchored!==false};
  const c1=new V(),t1=new V(),o1=new V(),x1=new V(),f1=new V(),m1=new T.Matrix4();
  const line=(t,s,c,d)=>{let k=1;while(k<t.L.length-1&&t.L[k]<s)k++;const a=t.W[k-1],b=t.W[k];d.copy(b).sub(a).normalize();c.copy(a).addScaledVector(d,s-t.L[k-1]);return c};
  /* where on the surface: c the point on the bark, o the way out of it */
  const spot=c=>{if(c.wall){const w=c.wall;t1.set(0,1,0);o1.copy(w.n);x1.set(w.n.z,0,-w.n.x);c1.set(w.x,w.y+c.s,w.z).addScaledVector(x1,c.u||0);return 0}
   const t=c.tree;line(t,c.s,c1,t1);o1.set(sin(c.phi),0,cos(c.phi));o1.addScaledVector(t1,-o1.dot(t1)).normalize();x1.crossVectors(t1,o1);const r=t.r(c.s);c1.addScaledVector(o1,r);return r};
  const near=(x,z,R,test)=>{let b=null,bd=R;for(const t of TR){if(!t)continue;const d=Math.hypot(t.x-x,t.z-z)-t.r(.6);if(d<bd&&(!test||test(t))&&up_(t)){bd=d;b=t}}return b};
  const on=(a,c)=>{a.clb=Object.assign({s:.2,phi:0,psi:0,z:0,v:0,t:clock},c);a.leap=null;a.fear=0;a.speed=0;if(a.drive?.self)a.drive=null;const p=a.root.position;c=a.clb;if(c.tree){c.phi=Math.atan2(p.x-c.tree.x,p.z-c.tree.z);const y=p.y-c.tree.W[0].y;c.s=cl(y,.25*a.L+.1,c.tree.S)}c.ease=0;c.p0=p.clone();c.q0=a.root.quaternion.clone();scrape(a,.5);share(a,1);return c};
  const off=(a,push=0,vy=0)=>{const c=a.clb;if(!c)return;a.clb=null;a.noGrab=clock+.7;a.root.rotation.order='XYZ';const p=a.root.position;spot(c);const o={x:c.wall?c.wall.n.x:sin(c.phi),z:c.wall?c.wall.n.z:cos(c.phi)},k=.22*a.L+.12;p.x+=o.x*k;p.z+=o.z*k;const g_=ground(p.x,p.z);a.gy=g_;a.yaw=c.keep??Math.atan2(o.x,o.z);a.root.rotation.set(0,a.yaw,0);const h=Math.max(0,p.y-g_-(a.h||0));if(h>.12)a.leap={y:h,vy,vx:o.x*push,vz:o.z*push,done:true};else p.y=g_+(a.h||0);a.wait=.6;a.tx=p.x+o.x*3;a.tz=p.z+o.z*3;c.goal=null;share(a,1)};
  const scrape=(a,k)=>{if(api.all?.ear&&Math.random()<k)WILD?.noise?.(a,{f:2400,to:1300,q:1.4,d:.05,g:.16,L:15})};
  /* from one tree to the next */
  const hopTo=(a,sk,h)=>{const p=a.root.position,c=a.clb;const t=near(p.x,p.z,sk.hop,t=>t!==c?.tree&&cos(wr(Math.atan2(t.x-p.x,t.z-p.z)-h))>.35);if(!t)return false;const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz),T_=Math.max(.32,d/6.2),y=cl(p.y-.3,t.y+.8,t.y+t.S-.3);off(a);a.leap={y:Math.max(.05,p.y-ground(p.x,p.z)),vy:(y-p.y)/T_+5.5*T_,vx:dx/T_,vz:dz/T_,done:true};a.yaw=Math.atan2(dx,dz);a.grab={t,until:clock+T_+.5};return true};
  const wallBy=a=>{const p=a.root.position,g0=a.gy??p.y;let b=null;for(let k=-3;k<=3;k++){const h=a.yaw+k*.26;for(let l=.15;l<.4+.55*a.L;l+=.12){const t=HI.top(p.x+sin(h)*l,p.z+cos(h)*l);if(t>g0+.8&&t<g0+12){if(!b||l<b.l-.02)b={l,h,t};break}}}if(!b)return null;/* square on: the shortest way to it is along the way out of it */const n=new V(-sin(b.h),0,-cos(b.h));return{x:p.x+sin(b.h)*Math.max(0,b.l-.08),z:p.z+cos(b.h)*Math.max(0,b.l-.08),y:g0,n,top:b.t}};
  const share=(a,now)=>{if(!mp.on||mp.muted||!a.actor||mp.far(a.actor))return;if(!now&&clock-(a.cbT||0)<.2)return;a.cbT=clock;const c=a.clb,e=mp.eid(a.actor),r=x=>Math.round(x*100)/100;if(!c)return mp.ev('cb',e,-1);if(c.wall){const w=c.wall;mp.ev('cb',e,-2,r(c.s),0,r(c.psi),r(c.v),r(w.x),r(w.y),r(w.z),r(w.n.x),r(w.n.z),r(w.top))}else mp.ev('cb',e,c.tree.i,r(c.s),r(c.phi),r(c.psi),r(c.v))};
  const heard=(u,e,i,s,phi,psi,v,x,y,z,nx,nz,top)=>{const q=mp.ent(e),a=q?.a;if(!a||!mp.far(q))return;if(i===-1){if(a.clb)mp.quiet(()=>off(a));return}if(![s,phi,psi,v].every(Number.isFinite))return;let c=a.clb;if(i===-2){if(![x,y,z,nx,nz,top].every(Number.isFinite))return;if(!c?.wall)c=on(a,{wall:{x,y,z,n:new V(nx,0,nz),top}})}else{const t=TR[i|0];if(!t)return;if(c?.tree!==t)c=on(a,{tree:t})}c.to={s,phi,psi,v,at:clock}};
  const go=(a,t,dt)=>{const c=a.clb,sk=skill(a),g_=a.root,p=g_.position,far=a.actor&&mp.far(a.actor);
   if(!sk||c.tree&&!up_(c.tree)||a.actor?.rider){off(a,1.5,1);return}
   c.t2=(c.t2||0)+dt;let up=0,lat=0;const top=c.tree?c.tree.S:c.wall.top-c.wall.y;spot(c);const h0=Math.atan2(-o1.x,-o1.z);
   if(far){const n=c.to;if(n){if(clock-n.at>4){off(a);return}const k=1-Math.exp(-dt*9);c.s+=(n.s-c.s)*k;c.phi+=wr(n.phi-c.phi)*k;c.psi+=wr(n.psi-c.psi)*k;c.v=n.v;c.z+=c.v*dt}}
   else{const d=a.drive;if(d&&!d.self){d.alive=true;if(d.s<.12)c.in=null;else{/* the push that brought it here still means up, until the thumb lets go or turns; after that up is up and across is round */const X=d.X||0,Y=d.X===undefined?0:d.Y,A=Math.atan2(X,Y);if(d.X===undefined){const e=d.h;up=(sin(e)*-o1.x+cos(e)*-o1.z)*d.s;lat=(sin(e)*x1.x+cos(e)*x1.z)*d.s}else{if(c.in===undefined)c.in=A;if(c.in!==null&&Math.abs(wr(A-c.in))<.7)up=d.s;else{c.in=null;up=Y;const E_=camera.matrixWorld.elements;lat=X*(E_[0]*x1.x+E_[2]*x1.z>=0?1:-1)}}if(Math.abs(lat)<.35*Math.abs(up))lat=0}c.goal=null}
    else if(c.goal){const G=c.goal;if(G.down){up=-1}else if(c.s<Math.min(G.s,top)-.1){up=1;lat=sk.turn?.35*sin(c.t2*1.7+a.phase):0}else{const th=api.threat?.(p.x,p.z,a);if(th&&th.d<7)G.until=Math.max(G.until,clock+4);if(clock>G.until)G.down=1}}
    let v=Math.min(1,Math.hypot(up,lat));const back_=!sk.turn&&up<-.15;
    if(v>.06){const want=back_?0:Math.atan2(lat,sk.turn?up:Math.max(up,0));c.psi+=wr(want-c.psi)*Math.min(1,dt*(sk.hup?9:5))}
    const hup=sk.hup?1+.7*sin(c.z*TAU/(a.L*.95)):sk.hand?1+.45*sin(c.z*TAU/.9):1;v*=sk.v*(back_?-.45:up<0?.85:1)*Math.max(.25,hup)*(1-.45*cl((c.s/top-.8)*4));c.v+=(v-c.v)*Math.min(1,dt*10);if(Math.abs(c.v)<.02)c.v=0;
    const r=c.tree?c.tree.r(c.s)+.05:1;c.s+=cos(c.psi)*c.v*dt;if(c.tree)c.phi+=sin(c.psi)*c.v*dt/r;else c.u=(c.u||0)+sin(c.psi)*c.v*dt;c.z+=c.v*dt;if(c.v&&Math.floor(c.z*3)!==c.zz){c.zz=Math.floor(c.z*3);scrape(a,.6)}
    if(c.s<.18*a.L+.06&&(up<-.05||c.goal?.down)){off(a);return}c.s=cl(c.s,.12*a.L+.05,top);
    if(c.wall&&c.s>=top-.02&&up>.05){/* over the edge */const n=c.wall.n,y=c.wall.top;a.clb=null;p.set(p.x-n.x*(.45+.3*a.L),y+(a.h||0),p.z-n.z*(.45+.3*a.L));a.gy=y;a.yaw=Math.atan2(-n.x,-n.z);a.root.rotation.set(0,a.yaw,0);a.leap={y:.03,vy:1.6,vx:-n.x*1.4,vz:-n.z*1.4,done:true};share(a,1);return}
    if(c.wall&&c.v&&HI.top(c1.x-o1.x*.35,c1.z-o1.z*.35)<c.wall.y+c.s-.3){c.u-=sin(c.psi)*c.v*dt*2}
    share(a)}
   /* stand it on the bark: pose it on a floor that curves away to each side, then turn that floor up on end */
   const r=spot(c),k0=a.speed;f1.copy(t1).multiplyScalar(cos(c.psi)).addScaledVector(x1,sin(c.psi)).normalize();a.speed=c.v>0?c.v:0;a.leap=null;a.yaw=0;g_.rotation.order='XYZ';g_.rotation.set(0,0,0);p.set(0,0,c.z);
   a.flat=c.tree?(x)=>{const q=Math.min(Math.abs(x),r*.92);return Math.sqrt(r*r-q*q)-r}:()=>0;a.pose(t);a.flat=null;const h=p.y;
   /* near the top of a hardwood there is a fork to sit in */
   m1.makeBasis(x1.crossVectors(o1,f1),o1,f1);g_.quaternion.setFromRotationMatrix(m1);p.copy(c1).addScaledVector(o1,h-.015*a.L);
   if(c.ease<1){c.ease=Math.min(1,c.ease+dt*5);const e=c.ease*c.ease*(3-2*c.ease);p.lerpVectors(c.p0,x1.copy(p),e);t4_.copy(g_.quaternion);g_.quaternion.copy(c.q0).slerp(t4_,e)}
   a.yaw=c.keep=h0;a.gy=p.y-(a.h||0);a.speed=Math.abs(c.v);a.wait=1;if(a.shadow)a.shadow.position.y=-60};const t4_=new T.Quaternion();
  /* ---- what they do when nobody is steering ---- */
  const mind=a=>{const q=a.actor;if(!q||q.on||q.held||q.rag||q.rider||a.drive&&!a.drive.self||a.clb||a.seat||a.leap||a.isDead?.()||mp.far(q)||soul?.q===q)return;const sk=skill(a),p=a.root.position,g_=a.goalT;
   if(g_){if(clock>g_.end||!up_(g_.tree)){a.goalT=null;if(a.drive?.self)a.drive=null}return}
   const th=api.threat?.(p.x,p.z,a),scared=a.fear>0||th&&th.d<3.2+th.v*.45;let t=null;if(scared&&Math.random()<(a.name==='Possum'?.25:.8))t=near(p.x,p.z,11,t=>!th||Math.hypot(t.x-th.x,t.z-th.z)>Math.hypot(t.x-p.x,t.z-p.z)*.8);else if(!scared&&!a.order&&Math.random()<({Squirrel:.03,Cat:.008,Raccoon:.01,Possum:.008,Baboon:me()&&dist(me(),p)>14?.012:0}[a.name]||0))t=near(p.x,p.z,8);
   if(t)a.goalT={tree:t,end:clock+7,fast:scared,s:scared?2+Math.random()*2.6:1.2+Math.random()*(t.S-1)}};
  let mt=0;const step=dt=>{if(!dt)return;if((mt-=dt)<0){mt=.4;if(!film&&!war)for(const q of herd.targets())if(SK[q.name]&&q.a.root.visible!==undefined)mind(q.a)}};
  const wrapOne=q=>{const a=q.a,go0=a.go;if(!go0||!SK[q.name]||a.climbs)return;a.climbs=true;a.go=(t,dt,al)=>{
    if(a.clb){if(q.on||q.held||q.rag||a.seat){const c=a.clb;a.clb=null;a.root.rotation.order='XYZ';return go0(t,dt,al)}return go(a,t,dt)}
    const p=a.root.position,G=a.goalT;if(G&&!a.leap&&!q.on&&!q.rag){const dx=G.tree.x-p.x,dz=G.tree.z-p.z;if(soul?.q===q||a.seat){a.goalT=null}else{a.drive={h:Math.atan2(dx,dz),s:G.fast?1:.4,self:1};if(Math.hypot(dx,dz)<G.tree.r(.4)+.34*a.L+.22){a.goalT=null;a.drive=null;const c=on(a,{tree:G.tree});c.goal={s:G.s,until:clock+(G.fast?5:7)+Math.random()*9};return}}}
    go0(t,dt,al);if(q.on||q.held||q.rag||a.seat||mp.far(q))return;const sk=skill(a);if(!sk)return;
    if(a.leap){const g_=a.grab;if(g_&&clock>g_.until)a.grab=null;if(a.leap.vy<3.5&&(g_||a.drive&&!a.drive.self&&!(a.noGrab>clock))){const t_=g_?g_.t:near(p.x,p.z,.12+.2*a.L);if(t_&&up_(t_)&&Math.hypot(t_.x-p.x,t_.z-p.z)<t_.r(Math.max(0,p.y-t_.y))+.2+.16*a.L&&p.y>t_.y+.25&&p.y<t_.y+t_.S){a.grab=null;on(a,{tree:t_})}}return}
    /* walk into a trunk and keep walking: up it goes */
    const d=a.drive;if(d&&!d.self&&d.s>.35){const t_=near(p.x,p.z,.3+.36*a.L,t=>cos(wr(Math.atan2(t.x-p.x,t.z-p.z)-d.h))>.72);a.push=t_?(a.push||0)+dt:0;if(a.push>.1&&!(a.noGrab>clock)){a.push=0;on(a,{tree:t_});return}
     if(HI.ready&&(a.wt=(a.wt||0)+dt)>.18){a.wt=0;const w=cos(wr(a.yaw-d.h))>.7&&a.speed<sk.v*1.2+1?wallBy(a):null;a.wp=w?(a.wp||0)+1:0;if(a.wp>1){a.wp=0;on(a,{wall:w});a.clb.s=.2*a.L}}}
    else a.push=a.wp=0}};
  for(const q of herd.targets())wrapOne(q);
  /* the trees open up to show you what is behind them. Not when what you are looking at is on one */
  api.onTree=()=>!!(soul?.q?.a.clb||WATCH.shot?.q?.a.clb);
  /* JUMP on a trunk lets go, or crosses to the next tree. JUMP at the foot of one starts higher up */
  const jump=q=>{const a=q.a,sk=skill(a);if(!sk||q.on)return false;if(a.clb){spot(a.clb);const o=Math.atan2(o1.x,o1.z),d=a.drive,h=d&&d.s>.25?d.h:o;if(sk.hop&&(hopTo(a,sk,h)||hopTo(a,sk,o)))animalCall(q);else off(a,2.6,2.2);return true}
   if(a.leap)return false;const p=a.root.position,t=near(p.x,p.z,.55+.45*a.L,t=>cos(wr(Math.atan2(t.x-p.x,t.z-p.z)-a.yaw))>.3);if(t){const c=on(a,{tree:t});c.s=Math.min(t.S,.5+.5*a.L);return true}const w=HI.ready&&wallBy(a);if(w){on(a,{wall:w});a.clb.s=Math.min(w.top-w.y,.4+.3*a.L);return true}return false};
  return{step,jump,heard,on,off,near,SK,TR,skill,get any(){return herd.targets().filter(q=>q.a.clb).length}}})();
 /* ================= THE THINGS TO FIND. Bones in the ground, cans in the grass, and somebody who will trade one for the other. ================= */
 const EGG=(()=>{if(!WILD)return{step(){},press:()=>false,word:()=>null,heard(){},night:0};
  const bones=WILD.who('Triceratops')[0],bab=WILD.who('Baboon')[0],V=T.Vector3,G_=new T.Group();G_.name='Things to find';scene.add(G_);
  const PART=['skull','ribs','tail','front','hind'],SAY={skull:'the skull',ribs:'the ribs',tail:'the tail',front:'the front legs',hind:'the back legs'};
  const fit=(x,z,r=.7)=>{const [a,b]=api.clearBody(x,z,r);return{x:a,z:b}};
  const at=[[-20,31],[20,23],[28,62],[-29,57],[16,-14]].map(p=>fit(...p,1)),got=new Set(),fly=[],mat=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:22,specular:0x33302a});
  const SL=fit(8,50,2.6),slabY=()=>ground(SL.x,SL.z)+.1;
  /* the slab it stands on when it is found: sand-coloured, with a dark place for each part */
  const box=(w,h,d,c,x,y,z,o=G_)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshPhongMaterial({color:c,shininess:20}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;o.add(m);return m};
  const slab=new T.Group();slab.position.set(SL.x,ground(SL.x,SL.z),SL.z);slab.rotation.y=bones.yaw;G_.add(slab);box(3.1,.16,5.2,0xc8ae7c,0,.02,0,slab);for(const e of[-1,1]){box(3.3,.24,.16,0x7a5a34,0,.03,e*2.62,slab);box(.16,.24,5.4,0x7a5a34,e*1.6,.03,0,slab)}
  bones.root.position.set(SL.x,slabY(),SL.z);bones.root.rotation.y=bones.yaw;bones.homeX=SL.x;bones.homeZ=SL.z;bones.h=0;bones.apart=true;bones.root.userData.apart=true;bones.root.visible=false;
  const pieces={},stand=n=>{const P=pieces[n]??=bones.piece(n),m=new T.Mesh(P.geo,mat);m.castShadow=m.receiveShadow=true;return m},home=n=>new V().copy((pieces[n]??=bones.piece(n)).at).applyAxisAngle(new V(0,1,0),bones.yaw).add(new V(SL.x,slabY(),SL.z)),shown={};
  /* a heap with something pale sticking out of it */
  const heap=at.map((p,i)=>{const o=new T.Group(),r=(k=>()=>(k=k*16807%2147483647)/2147483647)(77+i*991),y=ground(p.x,p.z);for(let k=0;k<15;k++){const a=r()*pi*2,l=Math.sqrt(r())*.95,h=.2*(1.15-l);box(.55-.2*l,h,.4,[0x6b4a2d,0x7c5836,0x5a3c24][k%3],cos(a)*l,h/2-.01,sin(a)*l,o).rotation.y=Math.round(r()*3)*pi/2}
   for(const [dx,ry,L] of[[0,.5,.62],[.26,-.7,.42]]){const b=new T.Mesh(new T.CylinderGeometry(.055,.075,L,7),new T.MeshPhongMaterial({color:0xe9dfc3,shininess:40}));b.position.set(dx,.2+L*.32,0);b.rotation.set(.3,ry,.55*(dx?-1:1));b.castShadow=true;o.add(b);const k=new T.Mesh(new T.SphereGeometry(.1,8,6),b.material);k.position.set(0,L/2,0);b.add(k)}
   o.position.set(p.x,y,p.z);G_.add(o);o.userData.y=y;return o});
  const hole=p=>{const m=new T.Mesh(new T.CircleGeometry(.85,14),new T.MeshPhongMaterial({color:0x2e2016,shininess:4}));m.rotation.x=-pi/2;m.position.set(p.x,ground(p.x,p.z)+.02,p.z);m.receiveShadow=true;G_.add(m);scar(p.x,p.z,1.3)};
  /* cans. Our own label */
  const tex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#e0701e';x.fillRect(0,0,256,128);x.fillStyle='#f6ecd0';x.fillRect(0,34,256,60);x.fillStyle='#8c2f12';x.font='900 44px Arial Black,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('BILLY',64,66);x.fillText('BILLY',192,66);const t=new T.CanvasTexture(c);t.anisotropy=4;return t})();
  const canG=new T.CylinderGeometry(.13,.13,.36,14),canM=[new T.MeshPhongMaterial({map:tex,shininess:70}),new T.MeshPhongMaterial({color:0xc9ced2,shininess:90}),new T.MeshPhongMaterial({color:0xc9ced2,shininess:90})];
  const WHERE=['by the den','by the road','by the red camper','by the garage','behind the garage','under the trees','down past the garage'],cans=[[-3,39],[9,31],[-20,-22],[12,18],[25,12],[-12,62],[8,-20]].map((p,i)=>{const q=fit(...p,.5),m=new T.Mesh(canG,canM);m.castShadow=true;m.position.set(q.x,ground(q.x,q.z)+.18,q.z);G_.add(m);return{i,x:q.x,z:q.z,m,by:null,back:0}});
  let beers=0,hits=0,hitAt=-1,night=0,dark=0,busy=0,lead=-1,said={},drinkT=0;
  const once=(k,s,t=4)=>{if(said[k])return;said[k]=1;tell(s,t)},me_=()=>soul?(soul.q||soul.p):null,eidMe=()=>{const m=me_();return m?mp.on?mp.eid(m):'me':''},body=e=>e==='me'?me_():mp.ent(e),pos=h=>h.q?posOf(h):posOf(h);
  const share=(...e)=>{if(mp.on)mp.ev(...e)};
  const dirt=(p,n)=>{toss(new V(p.x,ground(p.x,p.z)+.2,p.z),n,3.2,0x6b4a2d);for(let i=0;i<5;i++)puff({x:p.x+(rand()-.5)*.8,y:ground(p.x,p.z)+.2,z:p.z+(rand()-.5)*.8},(rand()-.5)*1.6,1.1+rand(),(rand()-.5)*1.6,.3,{col:0x8a6846,life:.9,a:.55})};
  const found=(i,quiet)=>{if(got.has(i))return;got.add(i);const n=PART[i],p=at[i];heap[i].visible=false;hole(p);const to=home(n),m=stand(n);m.quaternion.setFromAxisAngle(new V(0,1,0),bones.yaw);G_.add(m);shown[n]=m;
   if(quiet){m.position.copy(to);whole_();return}
   dirt(p,16);beep(90,.14);tones(262,330,392,523);m.position.set(p.x,ground(p.x,p.z)+.4,p.z);fly.push({m,t:0,a:m.position.clone(),b:to,q:m.quaternion.clone(),n});const near_=me_()&&dist(pos(me_()),p)<40;if(near_){tell('You dug up '+SAY[n]+'. '+(got.size<5?got.size+' of 5.':''),4);WATCH.follow(()=>fly.find(f=>f.m===m)?m.position:to,3.6,4.2)}if(lead===i)lead=-1};
  const whole_=()=>{if(got.size<5||!bones.apart||fly.length)return;/* all of it */for(const n in shown)G_.remove(shown[n]);bones.apart=false;bones.root.userData.apart=false;bones.root.visible=true;for(const n of PART)bones.have.add(n);dark=1;busy=5.2;bones.gy=slabY();tones(196,247,294,392,494);if(me_()&&dist(pos(me_()),SL)<70)WATCH.follow(()=>bones.root.position,6.5,6.4,.9)};
  const digStep=i=>{const p=at[i],h=me_();if(hitAt!==i){hitAt=i;hits=0}hits++;const need=h.a?.name==='Armadillo'?1:h.a?.name==='Dog'||h.a?.wild?2:3;h.a?.show?.('dig');if(!h.a?.wild)dirt(p,7);else dirt(p,10);beep(110-hits*8,.08);heap[i].position.y+=.07;heap[i].rotation.y+=.2;if(h.pos&&!h.vy){h.pos.y+=.16;h.vy=1.5}if(hits>=need){share('bo',i);found(i)}};
  const nearHeap=()=>{const h=me_();if(!h||h.on||aboard)return -1;const p=pos(h);for(let i=0;i<5;i++)if(!got.has(i)&&Math.hypot(at[i].x-p.x,at[i].z-p.z)<1.9+(h.a?.L||0)*.3)return i;return -1};
  const press=()=>{const i=nearHeap();if(i<0)return false;digStep(i);return true};
  const word=()=>nearHeap()>=0?'DIG':null;
  /* ---- the baboon ---- */
  const drink=()=>{beers++;bab.can=true;bab.order={x:bab.root.position.x,z:bab.root.position.z,r:2,act:'drink'};bab.show?.('drink');bab.order.act='drink';drinkT=6.2;tones(523,392)};
  const give=c=>{c.by=null;c.m.visible=false;c.back=clock+70;share('be',c.i);drink();tell('He takes it.',2.4)};
  const brain=dt=>{const a=bab,q=a.actor,h=me_(),p=a.root.position;if(!q||mp.far(q)||a.goalT)return;if(a.clb){/* company: he comes down to see what they have brought */const m=me_();if(m&&m!==q&&a.clb.goal&&dist(pos(m),p)<9)a.clb.goal.down=1;return}if(soul?.q===q||q.on||q.rider){a.order=null;return}
   if(drinkT>0)return;const L=[me_(),...(mp.on?[...mp.peers.values()].map(P=>P.who&&mp.ent(P.who)):[])].filter(Boolean);let b=null,bd=1e9;for(const o of L){const d=dist(pos(o),p);if(d<bd){bd=d;b=o}}
   if(!beers){if(b&&bd<8){a.order={x:p.x,z:p.z,r:9,act:'beg',face:pos(b)};if(b===h&&!cans.some(c=>c.by===eidMe())){let c=null;for(const k of cans)if(!k.by&&k.m.visible&&(!c||dist(k,p)<dist(c,p)))c=k;once('beg','He wants a can of Billy beer. '+(c?'There is one '+WHERE[c.i]+'.':''),6)}}else a.order=null;return}
   if(lead<0||got.has(lead)){lead=-1;let bl=1e9;at.forEach((s,i)=>{if(!got.has(i)&&dist(s,p)<bl){bl=dist(s,p);lead=i}})}
   if(lead>=0&&beers>got.size-(said.free||0)){const s=at[lead],wait_=b&&bd>17;a.order=wait_?{x:p.x,z:p.z,r:3,act:'sit',face:pos(b)}:{x:s.x+1.3,z:s.z+.5,r:1.1,run:.5,act:'point',face:s};if(bd<14)once('lead'+beers,'Follow him. He knows where something is buried.',5)}
   else if(lead>=0&&b&&bd<8){a.order={x:p.x,z:p.z,r:9,act:'beg',face:pos(b)};once('more'+beers,'He will show you the next one for another can.',5)}
   else a.order=b&&bd<30&&lead<0?{x:pos(b).x,z:pos(b).z,r:2.8,run:.8,act:'sit'}:null};
  const step=dt=>{if(!dt)return;
   for(let k=fly.length-1;k>=0;k--){const f=fly[k];f.t+=dt/2.6;const u=Math.min(1,f.t),e=u*u*(3-2*u);f.m.position.lerpVectors(f.a,f.b,e);f.m.position.y+=sin(pi*u)*Math.min(9,2.5+f.a.distanceTo(f.b)*.12);f.m.quaternion.copy(f.q).multiply(new T.Quaternion().setFromAxisAngle(new V(.4,1,.2).normalize(),(1-e)*9));if(u>=1){fly.splice(k,1);f.m.quaternion.copy(f.q);beep(760,.05);setTimeout(()=>beep(990,.05),60);for(let i=0;i<8;i++)puff({x:f.b.x,y:slabY()+.1,z:f.b.z},cos(i)*2,.4,sin(i)*2,.22,{col:0xc8ae7c,life:.7,a:.5});whole_()}}
   if(busy>0){busy-=dt;if(busy<2.6&&!bones.have.has('rider')){bones.have.add('rider');tones(784,988,1175)}if(busy<=0){bones.frozen=false;bones.show('toss');tell('All five. It can walk. Touch its face to ride it.',6);setTimeout(()=>{dark=0},70000)}}
   night+=Math.sign(dark-night)*Math.min(Math.abs(dark-night),dt/4.5);
   for(const c of cans){if(c.by){const h=body(c.by);if(!h||h.on||h.rag){c.by=null;if(h){const p=pos(h);c.x=p.x;c.z=p.z}c.m.position.set(c.x,ground(c.x,c.z)+.18,c.z);c.m.rotation.set(0,0,0);c.m.scale.setScalar(1);continue}const p=pos(h),y=yawOf(h),k=h.a?h.a.L*.5:.34,s=h.a?0:.3;c.m.visible=true;c.m.position.set(p.x+sin(y)*k+cos(y)*s,(h.a?h.root.position.y+.22*h.a.L:h.pos.y+shore.Y0+.86),p.z+cos(y)*k-sin(y)*s);c.m.rotation.set(0,y,h.a?1.2:0);c.m.scale.setScalar(h.a?clamp(h.a.L*.55,.4,1):1);if(c.by===eidMe()&&!mp.far(bab.actor||{})|| c.by===eidMe()){if(h!==bab.actor&&dist(p,bab.root.position)<2.3+(h.a?.L||0)*.3&&drinkT<=0&&!bab.clb)give(c)}}
    else if(!c.m.visible){if(clock>c.back){c.m.visible=true;c.m.position.set(c.x,ground(c.x,c.z)+.18,c.z);c.m.rotation.set(0,0,0);c.m.scale.setScalar(1)}}
    else{const h=me_();if(h&&!h.on&&!h.rag&&!aboard&&h!==bab.actor&&!cans.some(k=>k.by===eidMe())&&!(c.no>clock)){const p=pos(h);if(Math.hypot(p.x-c.x,p.z-c.z)<.75+(h.a?.L||0)*.3){c.by=eidMe();share('ca',c.i,c.by);beep(620,.05);tell(beers?'A can of Billy beer.':'A can of Billy beer. Somebody by the den wants that.',4)}}}}
   if(drinkT>0&&(drinkT-=dt)<=0){bab.can=false;bab.order=null;toss(bab.root.position.clone().setY(bab.root.position.y+.8),2,3,0xe0701e);dirt.n=0}
   brain(dt);
   if(mp.on&&(step.t=(step.t||0)-dt)<0){step.t=4;let m=0;for(const i of got)m|=1<<i;if(m||beers)mp.ev('eg',m,beers)}};
  const heard={bo:(u,i)=>{if(Number.isInteger(i)&&i>=0&&i<5)found(i)},ca:(u,i,e)=>{const c=cans[i|0];if(c&&typeof e==='string'){for(const k of cans)if(k.by===e)k.by=null;c.by=e}},be:(u,i)=>{const c=cans[i|0];if(!c)return;c.by=null;c.m.visible=false;c.back=clock+70;drink()},eg:(u,m,b)=>{for(let i=0;i<5;i++)if((m|0)>>i&1&&!got.has(i))found(i,true);if(Number.isInteger(b)&&b>beers&&b<999)beers=b}};
  return{step,press,word,heard:(k,...e)=>heard[k]?.(...e),at,cans,got,bones,bab,SL,get night(){return night},set night(v){night=dark=v},set dark(v){dark=v},get beers(){return beers},find:i=>found(i)}})();
 /* ================= WATCHING. Leave it alone for a while and the camera goes and finds something that is happening, gets down to its height, and stays on it. Touch anything and you are back. ================= */
 const WATCH=(()=>{const V=T.Vector3,P=new V(),L=new V(),IT={drink:9,threat:8,dig:7,stand:7,toss:7,scratch:5,wash:5,groom:4,graze:3,root:4,rest:2,sniff:3,sit:4,beg:6,point:6,stamp:7,sway:4,run:6};let idle=0,shot=null,last=null,bars=0,fo=null,n=0;
  const bar=[0,1].map(i=>{const d=document.createElement('div');d.style.cssText='position:fixed;left:0;right:0;height:0;background:#000;z-index:4000;pointer-events:none;'+(i?'bottom:0':'top:0');document.body.append(d);return d});
  const free=()=>!film&&!whole&&!bench&&!war&&!aboard&&!helm&&!CRANE.on&&!GAMES.on&&!GAMES.picking&&!LEARN.on&&!roll_y&&!hand&&!part&&!hold&&!choosing&&!wetOn()&&!mp.ways&&!mp.keypad&&!lostGL&&!studio.on&&!tether.held;
  const wake=()=>{idle=0;if(shot&&!shot.force){shot=null}};for(const e of['pointerdown','keydown','wheel'])addEventListener(e,wake,true);
  const score=q=>{const a=q.a;if(a.apart||q.on||q.held||a.hibernating||a.frozen)return 0;const s=a.clb?(a.clb.v?10:6):q.rag?6:a.leap?5:(IT[a.rig?.act]||1)+(a.speed>2?4:a.speed>.2?1.5:0);return q===last?s*.12:s*(a.wild||a.climbs?1.3:1)};
  const pick_=()=>{const f=me();let b=null,bs=0;for(const q of herd.targets()){const p=q.root.position,d=Math.hypot(p.x-f.x,p.z-f.z);if(d>70||p.z>120)continue;const s=score(q)*(1.2-d/100)*(.7+Math.random()*.6);if(s>bs){bs=s;b=q}}return b};
  /* a place to stand: low, at its own height, with nothing in the way */
  const stand=(p,R,h,want)=>{let b=null;for(let k=0;k<12;k++){const a=want+(k%2?-1:1)*Math.ceil(k/2)*.52,x=p.x+sin(a)*R,z=p.z+cos(a)*R;let bad=k*.12;for(let u=.2;u<1.05;u+=.1){const X=p.x+(x-p.x)*u,Z=p.z+(z-p.z)*u,Y=p.y+h*.5+(h*.6)*u;if(Math.max(HI.top(X,Z),ground(X,Z))>Y-.05)bad+=3;for(const t of CLIMB.TR)if(t&&Math.abs(t.x-X)+Math.abs(t.z-Z)<.9)bad+=1.2}for(const m of machines)if(dist(m,{x,z})<3.4)bad+=4;if(!b||bad<b.bad)b={a,bad}}return b.a};
  const begin=(q,d)=>{const a=q.a,p=q.root.position,L_=a.L,k=n++%3,R=L_*[3.1,4.6,2.5][k]+.7,h=L_*[.34,.6,.22][k]+.16;last=q;shot={q,t:0,d,R,h,fov:[30,26,38][k],sp:(n%2?1:-1)*[.05,.03,.09][k],a:stand(p,R,h,(a.clb?Math.atan2(sin(a.yaw+pi),cos(a.yaw+pi)):a.yaw)+[1.2,.5,2.2][k]*(n%2?1:-1)),at:()=>q.root.position,up:a.clb?0:L_*.22}};
  /* told where to look: a thing in the air, a thing standing up */
  const follow=(at,d,R=4,h=1.2)=>{if(film||bench||whole)return;const p=at(),c=camera.position;shot={force:1,at,t:0,d,R:R*1.5,h,fov:38,sp:.12,a:Math.atan2(c.x-p.x,c.z-p.z),up:.4}};
  const step=dt=>{const ok=free();idle=ok&&!sticks_.size&&!fingers.size&&(soul?((soul.q?.a.speed||0)<.1):Math.abs(driver.v||0)<.1)?idle+dt:0;if(shot){shot.t+=dt;if(shot.t>shot.d||!ok&&!shot.force||shot.q&&(shot.q.on||shot.q.a.apart)){const f=shot.force;shot=null;fo=null;if(!f&&ok){const q=pick_();if(q){begin(q,5+Math.random()*3);fo=null}}}}else if(idle>16&&ok){const q=pick_();if(q){fo=null;begin(q,6)}else idle=8}
   bars+=((shot?1:0)-bars)*Math.min(1,dt*3.4);if(bars<.004)bars=0;const H=(innerWidth>innerHeight?.11:.085)*innerHeight*bars;if(H!==step.h){step.h=H;for(const b of bar)b.style.height=H.toFixed(1)+'px';{const o_=shot&&!shot.force?1-bars:bars>.01?1-.5*bars:'';ink.style.opacity=o_;const w_=document.getElementById('aSay');if(w_)w_.style.opacity=shot&&!shot.force?1-bars:''}}};
  const cam=dt=>{const s=shot,p=s.at();s.a+=s.sp*dt;const R=s.R*(1-.05*sin(s.t*.4));L.set(p.x,p.y+s.up,p.z);fo?fo.lerp(L,1-Math.exp(-dt*7)):fo=L.clone();P.set(fo.x+sin(s.a)*R,p.y+s.h,fo.z+cos(s.a)*R);const g_=Math.max(ground(P.x,P.z),HI.top(P.x,P.z)<P.y+2?HI.top(P.x,P.z):-99)+.14;if(P.y<g_)P.y=g_;if(s.p)s.p.lerp(P,1-Math.exp(-dt*5));else s.p=P.clone();camera.near=.06;camera.fov=s.fov*(camera.aspect<1?1.35:1);camera.updateProjectionMatrix();camera.position.copy(s.p);focus.copy(fo);camera.lookAt(focus);return true};
  return{step,cam,follow,begin,pick:pick_,get on(){return !!shot},get key(){return shot?.force?'see':'watch'},set idle(v){idle=v},get idle(){return idle},get shot(){return shot}}})();
 /* night, when there is something to see by it */
 const MORE={sun0:sunDirection.clone(),step(dt){FLOOR.step();CLIMB.step(dt);EGG.step(dt);WATCH.step(dt);const k=EGG.night;if(!WILD)return;const e=k*k*(3-2*k);if(e>0||MORE.was){MORE.was=e>0;const c=MORE.c??=new T.Color(),h=MORE.h??=scene.children.find(o=>o.isHemisphereLight);SKYC.lerp(c.setHex(0x141f45),e*.96);FOGC.lerp(c.setHex(0x22325e),e*.92);sun.color.lerp(c.setHex(0x9db8ff),e*.85);sun.intensity*=1-.42*e;h.color.lerp(c.setHex(0x8fa3e2),e*.8);h.intensity*=1-.22*e;if(api.shade)sunDirection.copy(MORE.sun0).lerp(MORE.v??=new V(-52,30,-24),e);EGG.bones.mat.emissive.setHex(0x9dff8a).multiplyScalar(e*.62)}}};
