/* HURT. Everything alive is solid. A slow touch moves it aside; a hard one takes its legs away and the ragdoll has it until it can stand. */
const hurt=api.hurt=(()=>{
 const TALL=[2.7,2.8,2.7,1.8],boxes=machines.map(m=>({m})),v=new V(),n=new V(),c0=new V(),OZ=SHORE.oz,Y0=SHORE.y0,live=[];let tick=0,wake=false;
 const gather=()=>{for(const b of boxes){const m=b.m,s=sin(m.yaw),c=cos(m.yaw);b.far=!!api.all?.together?.far(m);b.on=!m.slung&&m.root.visible;b.x=m.x;b.z=m.z;b.s=s;b.c=c;b.w=m.w*.47;b.l=m.l*.48;b.lo=m.alt+.4+(m.lastL||0);b.hi=m.alt+TALL[m.i]+(m.lastL||0);b.vx=s*(m.v||0)+c*(m.side||0);b.vz=c*(m.v||0)-s*(m.side||0);b.sp=length(b.vx,b.vz)}};
 /* what one ragdoll can touch */
 const env={ground:(x,z,y)=>api.foot?api.foot(x,z,y-.3):ground(x,z,y),water:(x,z)=>z>OZ-25?(shore.depth(x,z)>.15?seaTop(x,z):-99):pond(x,z)<1?waterY:-99,near:[],posts:[],balls:[],push(a,r,b,h){
  for(const B of env.near){const dx=a.x-B.x,dz=a.z-B.z,rx=B.c*dx-B.s*dz,fz=B.s*dx+B.c*dz,px=B.w+r-abs(rx),pz=B.l+r-abs(fz);if(px<=0||pz<=0)continue;const top=B.hi+r-a.y,bot=a.y-B.lo+r;if(top<=0||bot<=0)continue;const k=Math.min(px,pz,top,bot);let nx=0,ny=0,nz=0;if(k===top)ny=1;else if(k===bot)ny=-1;else if(k===px){const s=Math.sign(rx)||1;nx=B.c*s;nz=-B.s*s}else{const s=Math.sign(fz)||1;nx=B.s*s;nz=B.c*s}
   const d=Math.min(k,.16);a.x+=nx*d;a.y+=ny*d;a.z+=nz*d;b.x+=nx*d;b.y+=ny*d;b.z+=nz*d;const vn=((a.x-b.x)*nx+(a.y-b.y)*ny+(a.z-b.z)*nz)/h,want=B.vx*nx+B.vz*nz,j=Math.max(0,want-vn)*h;b.x-=nx*j;b.y-=ny*j;b.z-=nz*j;if(ny>0){b.x+=(a.x-b.x-B.vx*h)*.25;b.z+=(a.z-b.z-B.vz*h)*.25}}
  for(const o of env.posts){const dx=a.x-o.x,dz=a.z-o.z,R=o.r+r,d=length(dx,dz);if(d>=R||d<1e-5)continue;const k=(R-d)/d;a.x+=dx*k;a.z+=dz*k;b.x+=dx*k*.85;b.z+=dz*k*.85}
  for(const t of env.balls){const p=t.root.position,y=p.y+(t.centered?0:t.halfY||.3),dx=a.x-p.x,dy=a.y-y,dz=a.z-p.z,R=(t.radius||.5)*.82+r,d=Math.hypot(dx,dy,dz);if(d>=R||d<1e-5)continue;const k=Math.min(.1,R-d)/d;a.x+=dx*k;a.y+=dy*k;a.z+=dz*k;b.x+=dx*k*.8;b.y+=dy*k*.8;b.z+=dz*k*.8}}};
 const so={},seaTop=(x,z)=>{D.sea.sample(x,z-OZ,so);return so.eta+Y0};
 const cargo=t=>!t.car&&t.root.visible&&t.root.parent===scene&&!t.flight&&!t.disabled&&!t.removed&&!t.stored;
 const look=(G,x,z)=>{if(!G.env||tick-G.env>9||!G.near){G.env=tick;G.near=boxes.filter(b=>b.on&&abs(b.x-x)<11&&abs(b.z-z)<11);G.posts=obstacles.filter(o=>o.r>0&&o.r<4&&abs(o.x-x)<4+o.r&&abs(o.z-z)<4+o.r);G.balls=tether.bodies.filter(t=>cargo(t)&&abs(t.root.position.x-x)<4&&abs(t.root.position.z-z)<4)}env.near=G.near;env.posts=G.posts;env.balls=G.balls};
 const run=G=>{G.centre(c0);look(G,c0.x,c0.z);G.step(env);for(const a of G.p)if(a){a.x=clamp(a.x,-112,112);a.z=clamp(a.z,-148,195)}
  if(G.hits>3.2){beep(70+G.hits*4,.05);if(G.hits>5)toss(G.centre(c0),5,1.6,0xb8955c)}G.hits=0;return G.centre(c0)};
 /* ---------- animals ---------- */
 const begin=q=>{const G=q.rag=q.a.ragStart();G.bounce=q.spring?.74:q.mutant.bounce?.5:0;q.a.leap=null;return G};
 const fly=(q,dt)=>{const a=q.a;if(!a.ragStart||q.gliding&&!q.rag)return false;let G=q.rag;
  if(!G){G=begin(q);G.kick(q.velocity,clamp(q.spin||.6,.35,1.25))}else if(q.dangling){G.pin=null;G.t=0;G.up0=false;G.kick(q.velocity,.5)}q.dangling=false;
  const c=run(G),p=q.root.position;G.vel(q.velocity);p.copy(c);q.root.rotation.set(0,a.yaw,0,q.order);
  if(!q.held&&!G.up0&&(G.t>.5&&G.calm>.55||G.t>6.5)&&!a.limp){G.up0=true;G.up=.75;G.upAt=G.t}
  if(G.up0&&a.limp)G.up0=false,G.up=0;
  /* the wild ones are light: stop lifting once they are up on their feet, and a possum does not get up at all */if(!G.up0||G.t<G.upAt+.8&&!(a.wild&&(a.wild==="Possum"||p.y-ground(p.x,p.z)>a.seatAt.y*.72)))return true;
  a.ragSkin(G);q.root.updateWorldMatrix(true,false);a.ragKeep?.();const e=G.body().elements;a.yaw=Math.atan2(e[8],e[10]);p.set(c.x,(api.foot?api.foot(c.x,c.z,c.y):ground(c.x,c.z))+q.offset,c.z);q.root.rotation.set(0,a.yaw,0,q.order);q.rag=null;a.ragEnd();q.velocity.set(0,-1,0);q.spin=0;q.hops=99;return true};
 const dangle=q=>{const a=q.a;if(!a.ragStart)return;const G=q.rag||begin(q);q.dangling=true;G.pin=G.pin||new V();G.pin.copy(q.root.position);G.up=0;run(G)};
 const strike=(q,V_,spin=1,foe)=>{api.all?.unride?.(q);api.all?.together?.claim(q);herd.suspend(q);q.velocity.copy(V_);q.rag=null;q.spin=spin;if(foe&&(q.name==='Dog'||q.name==='Raccoon')&&!q.a.drive)q.foe=foe;if(q.donkey)api.donkey.bray();animalCall(q);if(q.wings||q.mutant.wing)q.gliding=true};
 const shift=(q,dx,dz)=>{const p=q.root.position;if(q.donkey){const S=api.donkey.state;S.x+=dx;S.z+=dz}else{p.x+=dx;p.z+=dz}};
 const inside=(B,x,z,r)=>{const dx=x-B.x,dz=z-B.z,rx=B.c*dx-B.s*dz,fz=B.s*dx+B.c*dz,px=B.w+r-abs(rx),pz=B.l+r-abs(fz);if(px<=0||pz<=0)return 0;if(px<pz){const s=Math.sign(rx)||1;n.set(B.c*s,0,-B.s*s);return px}const s=Math.sign(fz)||1;n.set(B.s*s,0,B.c*s);return pz};
 const own=q=>{const a=q.a,s=a.speed||(q.donkey?api.donkey.state.speed||0:0);return v.set(sin(a.yaw)*s,0,cos(a.yaw)*s)};
 const touch=(q,dt)=>{const a=q.a,p=q.root.position,r=q.donkey?.42:q.radius*.8;if(a.bird&&(a.trip||a.drive&&p.y>ground(p.x,p.z)+1))r;
  for(const B of boxes){if(!B.on||abs(B.x-p.x)>7||abs(B.z-p.z)>7||p.y>B.hi+r||p.y<B.lo-1.4)continue;const k=inside(B,p.x,p.z,r);if(!k)continue;const me=own(q),rel=(B.vx-me.x)*n.x+(B.vz-me.z)*n.z,m=B.m;
   if(B.sp>1.7&&rel>1.5&&!(q.cool>.55)){const o=1.1+.05*B.sp,V_=new V(B.vx*.82+n.x*o,clamp(.7+B.sp*.2,.9,4.2),B.vz*.82+n.z*o),res=1/Math.sqrt(1+.33*q.mutant.ratio+.6*q.mutant.armor);strike(q,V_.multiplyScalar(res),1,m===driver?m:null);m.v*=1-Math.min(.5,.075*q.mass);m.tilt=clamp(m.v*.013,-.1,.1)*Math.min(2.3,q.mass);impact=Math.max(impact,Math.min(.4,.12*q.mass));toss(p,7,2.1,0xcfab79);beep(150,.09);return}
   shift(q,n.x*k,n.z*k);if(!a.drive)a.fear=Math.max(a.fear,.8)}
  for(const t of tether.bodies){const o=t.root.position,dx=p.x-o.x,dz=p.z-o.z,R=r+(t.radius||.5)*.86;if(abs(dx)>R||abs(dz)>R||!cargo(t))continue;const d=length(dx,dz);if(d>=R||d<1e-4||p.y-q.offset>o.y+(t.centered?t.halfY:(t.halfY||.5)*2)+.05)continue;const w=t.velocity,rel=(w.x*dx+w.z*dz)/d;
   if(rel>2.4&&!(q.cool>.55)){strike(q,new V(w.x*.8+dx/d,Math.max(1.2,w.y*.4+1.4),w.z*.8+dz/d));return}
   const me=own(q),into=-(me.x*dx+me.z*dz)/d,light=(t.mass||1)<.35+q.mass*1.6;if(a.drive&&into>.6&&light&&!t.held&&!t.anchored){const f=into*(a.leap?1.7:1.05);tether.launch(t,new V(-dx/d*f,a.leap?1.6:.12,-dz/d*f));t.velocity.set(-dx/d*f,a.leap?1.6:.12,-dz/d*f)}
   shift(q,dx/d*(R-d),dz/d*(R-d))}};
 const at=x=>x.q?x.q.root.position:v.set(x.p.pos.x,x.p.pos.y+Y0+.4,x.p.pos.z+OZ);
 const pairs=()=>{live.length=0;for(const q of herd.targets())if(!q.a.apart&&!q.a.seat&&!q.held&&!api.all?.together?.far(q))live.push({q,r:q.donkey?.42:q.radius*.8,m:q.mass,down:!!q.rag});for(const p of D.people)if(!p.seat&&!p.cab&&!api.all?.together?.far(p))live.push({p,r:p.br?p.br*.85:.27,m:2,down:!!p.rag});for(const x of live){const p=at(x);x.x=p.x;x.y=p.y;x.z=p.z}
  for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],b=live[j],dx=b.x-a.x,dz=b.z-a.z,R=a.r+b.r;if(abs(dx)>R||abs(dz)>R||abs(a.y-b.y)>.9||a.p&&b.p&&!a.p.br&&!b.p.br&&!a.down&&!b.down)continue;const d=length(dx,dz);if(d>=R||d<1e-4)continue;
   if(a.down||b.down){if(a.down&&b.down)continue;const f=a.down?a:b,s=a.down?b:a,G=(f.q||f.p).rag;G.vel(c0);const sp=c0.length();if(sp>2.6&&(s.p||!(s.q.cool>.3))){const V_=c0.clone().multiplyScalar(.75*Math.min(1.2,f.m/s.m+.35)).setY(1.1+sp*.12);s.q?strike(s.q,V_):fell(s.p,V_)}continue}
   const k=(R-d)/d,w=b.m/(a.m+b.m),mv=(o,x,z)=>{if(o.q)shift(o.q,x,z);else{o.p.pos.x+=x;o.p.pos.z+=z}};mv(a,-dx*k*w,-dz*k*w);mv(b,dx*k*(1-w),dz*k*(1-w));
   const leaper=a.q?.a.leap?a:b.q?.a.leap?b:null,hit=leaper===a?b:a;if(leaper&&!leaper.q.a.leap.done&&leaper.m>hit.m*.32){leaper.q.a.leap.done=true;const L=leaper.q.a.leap,V_=new V(L.vx*.9,1.8,L.vz*.9);hit.q?strike(hit.q,V_):fell(hit.p,V_)}}};
 /* ---------- people ---------- */
 const RP=[.1,.1,.11,.11,.12,.15,.1,.07,.07,.06,.06,.06,.06,.05,.05];
 const fell=(p,V_,spin=.9)=>{api.all?.unride?.(p);api.all?.together?.claim(p);if(p.rag){p.rag.add(V_);return}const {parts}=D.crewPose(p,0),k=p.height/1.75,bw=p.bulk,t=parts.find(q=>q.kind==='torso').m,un=(i,s)=>new V(t[i]/s,t[i+1]/s,t[i+2]/s),X=un(0,k*bw),U=un(3,k),Z=un(6,k*(.45+.55*bw)),O=new V(t[9],t[10]+Y0,t[11]+OZ),w=(x,y,z)=>O.clone().addScaledVector(X,x*k).addScaledVector(U,y*k).addScaledVector(Z,z*k),hx=.105*(.6+.4*bw),sx=.315*bw;
  const rest=[w(hx,0,0),w(-hx,0,0),w(sx,.41,0),w(-sx,.41,0),w(0,.25,-.15),w(0,.72,.02),w(0,.7,.17),w(hx,-.4,0),w(-hx,-.4,0),w(sx,.11,0),w(-sx,.11,0),w(hx,-.79,0),w(-hx,-.79,0),w(sx,-.15,0),w(-sx,-.15,0)],now=rest.map(q=>q.clone()),by=(kind,i)=>parts.filter(q=>q.kind===kind)[i]?.m,o=(m,e)=>m&&new V(m[9]-(e?m[3]:0),m[10]-(e?m[4]:0)+Y0,m[11]-(e?m[5]:0)+OZ);
  for(let i=0;i<2;i++){now[7+i]=o(by('shin',i))||now[7+i];now[11+i]=o(by('shin',i),1)||now[11+i];now[9+i]=o(by('fore',i))||now[9+i];now[13+i]=o(by('fore',i),1)||now[13+i]}
  if(p.carry)p.give(null);p.rag=new Rag(now,rest,RP.map(x=>x*k));p.rag.kick(V_,spin);p.task=p.job=null;p.sup=null;p.climb=null;p.state='down';beep(190,.07);const s=['Rude.','Ow.','Really?','My hat.'];if(rand()<.5)p.say?.(s[Math.floor(rand()*4)])};
 const person=(p,dt)=>{if(p.seat||p.cab)return;const x=p.pos.x,z=p.pos.z+OZ,y=p.pos.y+Y0;
  if(p.rag){const G=p.rag,c=run(G);p.pos.x=c.x;p.pos.z=c.z-OZ;p.pos.y=ground(c.x,c.z,c.y+.6)-Y0;p.last.x=p.pos.x;p.last.y=p.pos.y;p.last.z=p.pos.z;p.rv.x=p.rv.z=p.vy=0;
   if((G.t>.6&&G.calm>.6||G.t>7)&&!p.limp){const hip=G.p[0].clone().add(G.p[1]).multiplyScalar(.5),sh=G.p[2].clone().add(G.p[3]).multiplyScalar(.5),dx=sh.x-hip.x,dz=sh.z-hip.z,l=length(dx,dz)||1,e=G.body().elements,up=e[9]>0;p.fdir.x=dx/l;p.fdir.z=dz/l;p.yaw=up?Math.atan2(-dx,-dz):Math.atan2(dx,dz);p.pos.x=hip.x;p.pos.z=hip.z-OZ;p.pos.y=ground(hip.x,hip.z,hip.y+.6)-Y0;p.last.x=p.pos.x;p.last.y=p.pos.y;p.last.z=p.pos.z;p.py=hip.y-Y0;p.fall=1;p.timer=.35;p.fresh=true;p.rag=null;for(const F of p.feet){const a=G.p[11+F.i];F.x=a.x;F.y=a.y-Y0;F.z=a.z-OZ;F.down=false;F.free=true}}return}
  for(const B of boxes){if(!B.on||abs(B.x-x)>7||abs(B.z-z)>7||y>B.hi-.2||y+1.5<B.lo)continue;const k=inside(B,x,z,p.br||.24);if(!k)continue;const rel=(B.vx-p.rv.x)*n.x+(B.vz-p.rv.z)*n.z;
   if(B.sp>1.5&&rel>1.3){fell(p,new V(B.vx*.86+n.x*.9,clamp(.6+B.sp*.2,.8,4),B.vz*.86+n.z*.9));if(!B.far){B.m.v*=p.br?1-.16*p.br:.93;B.m.tilt=clamp(B.m.v*.012,-.08,.08)}impact=Math.max(impact,B.m===driver||p===api.all?.soulQ?.p?.26:.08);beep(120,.1);if(p.tt)p.tt.sv=-6;return}p.pos.x+=n.x*k;p.pos.z+=n.z*k}
  for(const t of tether.bodies){const o=t.root.position,dx=x-o.x,dz=z-o.z,R=.24+(t.radius||.5)*.86;if(abs(dx)>R||abs(dz)>R||!cargo(t)||y>o.y+(t.halfY||.5)*1.8||y+1.7<o.y)continue;const d=length(dx,dz);if(d>=R||d<1e-4)continue;const w=t.velocity,rel=(w.x*dx+w.z*dz)/d;if(rel>2.2){fell(p,new V(w.x*.8+dx/d*.6,1.3,w.z*.8+dz/d*.6));return}p.pos.x+=dx/d*(R-d);p.pos.z+=dz/d*(R-d)}
  if(z<112){const q=separate(x,z,Math.min(.4,p.br||.22));p.pos.x+=q[0]-x;p.pos.z+=q[1]-z}};
 /* ---------- a few people live in the yard ---------- */
 const crew=()=>{for(const [x,z,look] of[[4.2,-3.5,'cook'],[-5.4,7.5,'pail'],[6.5,20,'quick'],[-7,-14,'wide']]){const p=D.makePerson({look,x,y:ground(x,z)-Y0,z:z-OZ});p.home_=[x,z];p.rest=1e12;p.next=clock+1+rand()*6}api.castCrew?.()};
 const wander=()=>{for(const p of D.people)if(p.home_&&!api.all?.together?.far(p)&&!p.rag&&!p.task&&!p.seat&&!p.rider&&p!==D.active&&clock>p.next){p.next=clock+5+rand()*11;const a=rand()*tau_,r=2+rand()*5;p.give({type:'go',x:clamp(p.home_[0]+sin(a)*r,-30,30),z:p.home_[1]+cos(a)*r-OZ,stop:.4})}},tau_=pi*2;
 const step=dt=>{tick++;gather();wake=false;for(const p of D.people){if(abs(p.pos.x-camera.position.x)<50&&abs(p.pos.z+OZ-camera.position.z)<50)wake=true;person(p,dt)}if(tick%3===0)pairs();if(tick%45===0)wander()};
 const frame=()=>{for(const p of D.people)if(p.rag)p.ragPts=p.rag.p.map((a,i)=>{const o=p.ragPts?.[i]||[0,0,0];o[0]=a.x;o[1]=a.y-Y0;o[2]=a.z-OZ;return o});else p.ragPts=null};
 return {step,frame,fly,dangle,touch,strike,fell,crew,boxes,get wake(){return wake}}
})();
