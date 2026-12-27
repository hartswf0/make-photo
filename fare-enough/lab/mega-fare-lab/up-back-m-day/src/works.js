 /* ================= WHAT IS BUILT CAN COME DOWN, AND GO UP AGAIN. The town, the stations, the train, the jetty, the reef, the wreck, the garage: every one is made of separate bricks,
    and here they are known one by one. Hit it and the bricks near the blow fly off; what they held up falls. Pull one out with a finger and it is yours. MEND puts it all back. ================= */
 /* loose bricks that are not part of any mesh of their own: what falls off an animal */
 const POOL=(()=>{const MAX=42000,G=new T.BufferGeometry(),mk=()=>new T.BufferAttribute(new Float32Array(MAX*3),3).setUsage(T.DynamicDrawUsage);G.setAttribute('position',mk());G.setAttribute('normal',mk());G.setAttribute('color',mk());const m=new T.Mesh(G,new T.MeshPhongMaterial({vertexColors:true,shininess:60,specular:0x444444,side:T.DoubleSide}));m.frustumCulled=false;m.castShadow=true;m.name='Loose bricks';scene.add(m);G.setDrawRange(0,0);let cur=0,hi=0;const L=[],nm=new T.Matrix3(),a=new V(),at_=new V();
  const kill=o=>{SHARD.live.delete(o);G.attributes.position.array.fill(0,o.a*3,(o.a+o.n)*3);rng(G.attributes.position,o.a*3,o.n*3)};
  const add=(P,N,C,s,n,M,hex,pw,dx,dz)=>{if(n>MAX)return{};if(cur+n>MAX)cur=0;const A=cur;cur+=n;hi=Math.max(hi,cur);G.setDrawRange(0,hi);for(let i=L.length-1;i>=0;i--){const o=L[i];if(o.a<A+n&&o.a+o.n>A){SHARD.live.delete(o);L.splice(i,1)}}const p=G.attributes.position.array,q=G.attributes.normal.array,c=G.attributes.color.array;nm.getNormalMatrix(M);for(let i=0;i<n;i++){const k=(A+i)*3,j=i*3,u=(s+i)*3;a.set(P[j],P[j+1],P[j+2]).applyMatrix4(M);p[k]=a.x;p[k+1]=a.y;p[k+2]=a.z;a.set(N[u],N[u+1],N[u+2]).applyMatrix3(nm).normalize();q[k]=a.x;q[k+1]=a.y;q[k+2]=a.z;c[k]=C[u];c[k+1]=C[u+1];c[k+2]=C[u+2]}for(const k of['position','normal','color'])rng(G.attributes[k],A*3,n*3);
   const o=SHARD.piece(m,A,n,hex);o.wood=false;o.born=clock;at_.copy(o.c).add(a.set(-dx*.6+(rand()-.5)*.5,-.35,-dz*.6+(rand()-.5)*.5));SHARD.loose_(o,at_,pw,dx*pw*1.5,0,dz*pw*1.5);L.push(o);return o};
  const step=()=>{for(let i=L.length-1;i>=0;i--){const e=clock-L[i].born;if(e>16){kill(L[i]);L.splice(i,1)}}};const drop=p=>{for(let i=L.length-1;i>=0;i--)if(L[i].src===p){kill(L[i]);L.splice(i,1)}};return{add,step,L,drop}})();
 const WORKS=(()=>{const P=[],S_=[],H=new Map(),A=new V(),B_=new V(),C_=new V(),Mi=new T.Matrix4(),key=(x,z)=>(Math.floor(x/2)+500)*1000+Math.floor(z/2)+500,posts=[],bb0=new T.Box3();let n_=0;
  /* one mesh of bricks. o: {name, move (it goes places), fix(piece) -> it never leaves, solid -> trucks and bricks are stopped by it, lid} */
  const add=(m,o={})=>{const L=m.geometry?.userData.parts;if(!L)return null;m.updateWorldMatrix(true,false);const st=!o.move,S={i:S_.length,name:o.name||'It',m,root:m,fixed_:true,kind:'work',o,L:[],move:!!o.move,n:0,hit:0,box:new T.Box3()};S_.push(S);const I=m.matrixWorld.equals(QM)?null:m;m.geometry.computeBoundingSphere();m.geometry.boundingSphere.radius+=20;if(o.move)m.frustumCulled=false;
   for(const [a,n,hex] of L){const p=SHARD.piece(m,a,n,hex);p.S=S;p.k_=S.L.length;p.k0=P.length;p.own=I;p.wc=p.c.clone();p.b=new T.Box3().setFromCenterAndSize(p.c,p.s);if(I&&st){p.b.applyMatrix4(m.matrixWorld);p.b.getCenter(p.wc)}p.fix=!!o.fix?.(p);p.adj=[];p.cell=[];S.L.push(p);S.box.union(p.b);if(st){P.push(p);const b=p.b;for(let x=Math.floor(b.min.x/2);x<=Math.floor(b.max.x/2);x++)for(let z=Math.floor(b.min.z/2);z<=Math.floor(b.max.z/2);z++){const k=(x+500)*1000+z+500;(H.get(k)||H.set(k,[]).get(k)).push(p)}}}return S};
  /* a sign is two faces of a board: make it one piece */
  const sign=(g_,o)=>{const F=g_.children;if(!g_.isGroup||F.length!==2||!F.every(c=>c.geometry?.type==='PlaneGeometry'))return null;const Q=[],N=[],U=[];for(const c of F){c.updateMatrix();const q=c.geometry.toNonIndexed().applyMatrix4(c.matrix);Q.push(...q.attributes.position.array);N.push(...q.attributes.normal.array);U.push(...q.attributes.uv.array)}const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(Q,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));G.userData.parts=[[0,Q.length/3,0x9c6b3f]];const m=new T.Mesh(G,F[0].material);m.castShadow=true;g_.clear();g_.add(m);return add(m,o)};
  const nearP=(x,z,r,f)=>{const seen=nearP.s;const id=++n_;for(let i=Math.floor((x-r)/2);i<=Math.floor((x+r)/2);i++)for(let j=Math.floor((z-r)/2);j<=Math.floor((z+r)/2);j++){const L=H.get((i+500)*1000+j+500);if(L)for(const p of L)if(p.v_!==id){p.v_=id;f(p)}}void seen};
  /* who touches whom, what stands on the ground, and where a wall stops you */
  const ready=()=>{const e=.07,PQ=new Map();for(const p of P){const b=p.b;nearP(p.wc.x,p.wc.z,Math.max(b.max.x-b.min.x,b.max.z-b.min.z)/2+e,q=>{if(q.k0>=p.k0||q===p)return;const c=q.b;if(b.min.x<c.max.x+e&&b.max.x>c.min.x-e&&b.min.y<c.max.y+e&&b.max.y>c.min.y-e&&b.min.z<c.max.z+e&&b.max.z>c.min.z-e){p.adj.push(q);q.adj.push(p)}});const g_=floorOf(p.wc.x,p.wc.z),low=b.min.y-Math.min(g_,floorOf(b.min.x,b.min.z),floorOf(b.max.x,b.max.z));p.gnd=p.fix||low<.3;
     if(p.S.o.solid){const y0=g_+.42,y1=g_+1.5;if(b.max.y>y0&&b.min.y<y1)for(let x=Math.round(b.min.x/.55);x<=Math.round(b.max.x/.55);x++)for(let z=Math.round(b.min.z/.55);z<=Math.round(b.max.z/.55);z++){const X=clamp(x*.55,b.min.x,b.max.x),Z=clamp(z*.55,b.min.z,b.max.z);if(X-b.min.x>.45&&b.max.x-X>.45&&Z-b.min.z>.45&&b.max.z-Z>.45)continue;const k=Math.round(X/.55)+','+Math.round(Z/.55);let c=PQ.get(k);if(!c){PQ.set(k,c={x:X,z:Z,r:.26,R:.26,n:0,town:1});posts.push(c);obstacles.push(c)}if(!p.cell.includes(c)){c.n++;p.cell.push(c)}}}}};
  const take=(p,on)=>{if(!!p.gone===on)return;p.gone=on;for(const c of p.cell){c.n+=on?-1:1;c.r=c.n>0?c.R:-9}p.S.n+=on?1:-1};
  const loose=(p,at_,pw,dx,dz,vy=0)=>{take(p,true);p.S.hit=clock;off_(p,at_,pw,dx,dz,vy)};
  /* a brick off the train, or off a roof you are looking under, is let go into the world */
  const off_=(p,at_,pw,dx,dz,vy=0)=>{if(p.S.move||p.S.o.lid&&!p.S.m.visible){keep(p);const g_=p.m.geometry.attributes;if(g_.color&&!p.hid)POOL.add(p.P0,g_.normal.array,g_.color.array,p.a,p.n,p.m.matrixWorld,p.hex,pw,dx,dz).src=p;SHARD.live.delete(p);hide(p)}else SHARD.loose_(p,at_,pw,dx*pw*1.5,vy,dz*pw*1.5,p.own)};
  const hide=p=>{const a=p.m.geometry.attributes.position;keep(p);a.array.fill(0,p.a*3,(p.a+p.n)*3);for(let i=p.a;i<p.a+p.n;i++){a.array[i*3]=p.c.x;a.array[i*3+1]=p.c.y;a.array[i*3+2]=p.c.z}rng(a,p.a*3,p.n*3);p.hid=true};
  const keep=o=>{if(o.P0)return;const p=o.m.geometry.attributes.position.array,n=o.m.geometry.attributes.normal.array;o.P0=p.slice(o.a*3,(o.a+o.n)*3);o.N0=n.slice(o.a*3,(o.a+o.n)*3)};
  const show=p=>{const g_=p.m.geometry.attributes;SHARD.live.delete(p);g_.position.array.set(p.P0,p.a*3);g_.normal.array.set(p.N0,p.a*3);rng(g_.position,p.a*3,p.n*3);rng(g_.normal,p.a*3,p.n*3);p.hid=false;p.st=''};
  /* what nothing holds up any more comes down, the lowest first */
  const fall=L=>{const seen=new Set(),drop=[];for(const p0 of L)for(const s of p0.adj){if(s.gone||seen.has(s)||s.gnd)continue;const c=[s],own=new Set(c);let held=false;for(let i=0;i<c.length&&!held;i++)for(const q of c[i].adj){if(q.gone||own.has(q))continue;if(q.gnd||seen.has(q)&&q.ok_===n_){held=true;break}own.add(q);c.push(q)}for(const q of own){seen.add(q);q.ok_=held?n_:-1}if(!held)drop.push(...own)}if(!drop.length)return 0;drop.sort((a,b)=>a.wc.y-b.wc.y);const y0=drop[0].wc.y;for(const p of drop)take(p,true);const go=p=>{if(p.gone&&!p.hid)loose_(p)},loose_=p=>{p.S.hit=clock;C_.copy(p.wc).add(A.set((rand()-.5)*.6,.8,(rand()-.5)*.6));off_(p,C_,.35,0,0,-1.2)};
   for(const p of drop){p.hid=false;setTimeout(()=>go(p),Math.min(900,(p.wc.y-y0)*70+rand()*90))}if(drop.length>14){const p=drop[drop.length>>1].wc;thud({x:p.x,y:floorOf(p.x,p.z),z:p.z},1.2);setTimeout(()=>{impact=Math.max(impact,.3);thud({x:p.x,y:floorOf(p.x,p.z),z:p.z},1.3)},420)}return drop.length};
  let said=0;const smash=(x,y,z,r,pw=1,dx=0,dz=0,heard)=>{const L=[];A.set(x,y,z);nearP(x,z,r,p=>{if(p.gone||p.fix)return;const d=p.b.distanceToPoint(A);if(d<r&&(p.big<2.6||p.wc.distanceTo(A)<r+p.big*.22))L.push(p)});for(const S of S_){if(!S.move||S.o.off?.())continue;B_.set(x,y,z);S.m.worldToLocal(B_);if(S.box.distanceToPoint(B_)>r)continue;for(const p of S.L)if(!p.gone&&!p.fix&&p.b.distanceToPoint(B_)<r&&(p.big<3||p.c.distanceTo(B_)<r+p.big*.2))L.push(p)}if(!L.length)return 0;
   const at_=new V(x-dx*.8,y-.3,z-dz*.8);n_++;for(const p of L)loose(p,at_,pw,dx,dz);for(const it of[...joined])if(it.on?.h.fixed_&&it.p.distanceTo(A)<r+.5)loosen(it,new V(dx*pw*2,3,dz*pw*2));for(let i=0;i<Math.min(8,2+L.length*.2);i++)puff({x:x+(rand()-.5)*r,y:y+rand()-.3,z:z+(rand()-.5)*r},(rand()-.5)*3+dx*2,1+rand()*2,(rand()-.5)*3+dz*2,.3+pw*.12,{col:surfOf(x,z)>y?0xbfe0dc:0xc9ab84,life:1.4,grow:2.8,a:.5,rise:.4,drag:1.8});const d=clamp(1-Math.hypot(me().x-x,me().z-z)/90);impact=Math.max(impact,Math.min(.35,.06+L.length*.008)*d);beepAt({x,z},90+rand()*50,.12*d);steam(.12*d,.35,520);
   fall(L);if(!heard){mp.ev('smw',...[x,y,z,r,pw,dx,dz].map(r2_));if(!said&&d>.6){said=1;tell('It comes apart brick by brick. Stand by it and press MEND to put it back.',4)}}return L.length};
  const push=(x,z,y,r)=>{let hit=false;nearP(x,z,r+.1,p=>{if(p.gone)return;const b=p.b;if(b.max.y<y-r*.7||b.min.y>y+r*.7)return;const qx=clamp(x,b.min.x,b.max.x),qz=clamp(z,b.min.z,b.max.z);let dx=x-qx,dz=z-qz,d=Math.hypot(dx,dz);if(d>=r)return;if(d<1e-4){const l=x-b.min.x,R=b.max.x-x,t=z-b.min.z,u=b.max.z-z,m=Math.min(l,R,t,u);if(m>1.6)return;if(m===l)x=b.min.x-r;else if(m===R)x=b.max.x+r;else if(m===t)z=b.min.z-r;else z=b.max.z+r}else{x+=dx/d*(r-d);z+=dz/d*(r-d)}hit=true});return hit?[x,z]:null};
  const near=(x,y,z,R)=>{let b=null,bd=R;A.set(x,y,z);nearP(x,z,R,p=>{if(p.gone||p.fix)return;const d=p.b.distanceToPoint(A);if(d<bd){bd=d;b=p}});if(!b){for(const S of S_)if(S.move&&!S.o.off?.()){B_.copy(A);S.m.worldToLocal(B_);if(S.box.distanceToPoint(B_)>bd)continue;for(const p of S.L)if(!p.gone&&!p.fix){const d=p.b.distanceToPoint(B_);if(d<bd){bd=d;b=p}}}if(b){B_.copy(A);b.S.m.worldToLocal(B_);b.b.clampPoint(B_,C_);b.S.m.localToWorld(C_);return{x:C_.x,y:C_.y,z:C_.z,p:b}}return null}b.b.clampPoint(A,C_);return{x:C_.x,y:C_.y,z:C_.z,p:b}};
  /* ---------- a finger on a brick ---------- */
  const R2=new T.Ray(),tA=new V(),tB=new V(),tC=new V(),hitA=new V(),pick=(R,far=190)=>{const c=[];const test=(p,ray)=>{if(p.hid)return;const loose_=p.gone&&p.x;if(loose_){tA.copy(p.x);if(p.own&&!p.S.move)p.own.localToWorld(tA);const d=ray.distanceToPoint(tA);if(d<Math.max(.22,p.big*.3))c.push([ray.origin.distanceTo(tA)-.1,p,ray])}else if(!p.gone&&ray.intersectBox(p.b,hitA))c.push([ray.origin.distanceTo(hitA),p,ray])};
   for(const S of S_){if(S.o.off?.()||S.m.visible===false)continue;let r=R;if(S.move){S.m.updateWorldMatrix(true,false);r=new T.Ray().copy(R).applyMatrix4(Mi.copy(S.m.matrixWorld).invert())}bb0.copy(S.box).expandByScalar(S.n?6:.1);if(!r.intersectsBox(bb0))continue;for(const p of S.L)test(p,r)}
   for(let k=0;k<NS;k++){const q=segP(k);if(R.distanceToPoint(q)>9)continue;for(const p of SEGS[k].L){if(!p.b){p.b=new T.Box3().setFromCenterAndSize(p.c,p.s);p.wc=p.c;p.seg=k}p.gone=!!SEGS[k].gone||p.out;test(p,R)}}
   c.sort((a,b)=>a[0]-b[0]);let best=null;for(const [t,p,ray] of c.slice(0,60)){if(best&&t>best.t+.05)break;const a=p.m.geometry.attributes.position;R2.copy(ray);if(p.own&&!p.S.move)R2.applyMatrix4(Mi.copy(p.own.matrixWorld).invert());for(let i=p.a;i<p.a+p.n;i+=3){tA.fromBufferAttribute(a,i);tB.fromBufferAttribute(a,i+1);tC.fromBufferAttribute(a,i+2);if(R2.intersectTriangle(tA,tB,tC,false,hitA)){const q=hitA.clone(),nn=tB.sub(tA).cross(tC.sub(tA)).normalize().clone();const M=p.own?p.own.matrixWorld:null;if(M){q.applyMatrix4(M);nn.transformDirection(M)}const d=q.distanceTo(R.origin);if(d<far&&(!best||d<best.t)){if(nn.dot(R.direction)>0)nn.negate();best={t:d,n:nn,p:q,wk:p}}}}}return best};
  /* taken out by hand: it becomes a thing of its own, and knows where it belongs */
  let bits=0;const bit=(p,quiet)=>{if(p.fix)return null;if([...items].filter(i=>i.kind==='bit').length>60)return null;if(p.seg!=null&&!SEGS[p.seg].gone)cut(p.seg,.5,0,0);const M=p.own?p.own.matrixWorld:null,home0=new V().copy(p.c),q0=new T.Quaternion();const G=new T.BufferGeometry(),s=p.a,n=p.n,ga=p.m.geometry.attributes;keep(p);const pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=p.P0[i*3]-p.c.x;pos[i*3+1]=p.P0[i*3+1]-p.c.y;pos[i*3+2]=p.P0[i*3+2]-p.c.z}G.setAttribute('position',new T.BufferAttribute(pos,3));G.setAttribute('normal',new T.BufferAttribute(p.N0.slice(),3));for(const k of['color','uv'])if(ga[k])G.setAttribute(k,new T.BufferAttribute(ga[k].array.slice(s*ga[k].itemSize,(s+n)*ga[k].itemSize),ga[k].itemSize));
   const view_=new T.Group(),mm=new T.Mesh(G,p.m.material);mm.castShadow=mm.receiveShadow=true;view_.add(mm);kitG.add(view_);const it=item({kind:'bit',name:p.S?p.S.name:'Track',wk:p,s:p.s.clone().max(new V(.05,.05,.05)),m:clamp(p.s.x*p.s.y*p.s.z*.9,.04,2.2),view:view_,set(a,b,k){view_.position.copy(a);view_.quaternion.copy(b);view_.scale.setScalar(k)},show(v_){view_.visible=v_},home:()=>{if(!p.it||p.it!==it)return null;const o={p:p.c.clone(),q:new T.Quaternion()};if(p.own){p.own.localToWorld(o.p);p.own.getWorldQuaternion(o.q)}return o},drop(){kitG.remove(view_);G.dispose()}});
   if(p.gone&&p.x&&!p.hid&&p.seg==null){it.p.copy(p.x);it.q.copy(p.q)}else if(p.seg!=null&&p.x&&p.gone&&clock-SEGS[p.seg].gone>.3){it.p.copy(p.x);it.q.copy(p.q)}else{it.p.copy(home0);it.q.copy(q0)}if(M){it.p.applyMatrix4(M);it.q.premultiply(p.own.getWorldQuaternion(kq2))}const was=p.gone;if(p.S)take(p,true);p.out=1;SHARD.live.delete(p);hide(p);p.it=it;pose(it);if(!was&&p.S){p.S.hit=clock;n_++;if(!p.S.move)fall([p])}if(!quiet&&p.S)mp.ev('plk',p.S.i,p.k_);return it};
  const back=(p,fly)=>{POOL.drop(p);const it=p.it;p.it=null;p.out=0;if(it&&!it.dead){if(it.on&&!it.on.h.fixed_){it.wk=null;it.home=null}else scrap(it)}if(p.hid){show(p);if(fly){p.x=(p.x||new V()).copy(p.c);p.x.y+=5+rand()*3;p.q=(p.q||new T.Quaternion()).identity();SHARD.mend(p,.8,fly)}}else if(p.gone&&p.x)SHARD.mend(p,.9,fly||0);if(p.S)take(p,false)};
  const mendNear=(o,R=16,heard)=>{const L=[];for(const p of P)if((p.gone||p.out)&&length(p.wc.x-o.x,p.wc.z-o.z)<R)L.push(p);for(const S of S_)if(S.move&&S.n){const q=S.m.getWorldPosition(A);if(length(q.x-o.x,q.z-o.z)<R+6)for(const p of S.L)if(p.gone||p.out)L.push(p)}if(!L.length)return 0;L.sort((a,b)=>a.wc.y-b.wc.y);const st=Math.min(.03,2.2/L.length);L.forEach((p,i)=>back(p,.01+i*st));if(!heard)mp.ev('fxw',r2_(o.x),r2_(o.z),R);return L.length};
  const broken=(o,R=13)=>{let k=0;if(!S_.some(S=>S.n))return 0;nearP(o.x,o.z,R,p=>{if((p.gone||p.out)&&length(p.wc.x-o.x,p.wc.z-o.z)<R)k++});for(const S of S_)if(S.move&&S.n){const q=S.m.getWorldPosition(A);if(length(q.x-o.x,q.z-o.z)<R+4)k+=S.n}return k};
  /* ---------- what runs into it ---------- */
  const seen=new Map();const step=dt=>{POOL.step();for(const m of machines){if(!m.root.visible||riders.has(m)||mp.far(m)||m.slung)continue;const v_=m.v||0,sp=abs(v_),need=m.i===2?1.3:3.4;if(sp<need)continue;const s=Math.sign(v_),fx=sin(m.yaw)*s,fz=cos(m.yaw)*s;for(const e of[0,-.8,.8]){const x=m.x+fx*(m.l*.5+.25)+fz*e,z=m.z+fz*(m.l*.5+.25)-fx*e,q=near(x,m.alt+1,z,.55);if(!q||q.p.b.max.y<m.alt+.35||q.p.S.o.soft&&sp<2)continue;if((m.wsT||0)>clock)break;m.wsT=clock+.09;const k=smash(q.x,m.alt+1.1,q.z,.95+sp*.05,.5+sp*.14,fx,fz);if(k){m.v*=q.p.S.o.solid?.86:.95;jolt(m,.05);if(sp>7&&m===driver&&!soul)moment(new V(q.x,m.alt+1.5,q.z),{push:.72,d:1.1});if(sp>9)api.kit.knock(m,Math.min(8,sp*.7),new V(q.x,m.alt+1,q.z))}break}}
   for(const b of phys.L){if(b.kin||b.asleep||!b.user||b.m<.22)continue;const s=Math.hypot(...b.v);if(s<7||(b.wsT||0)>clock)continue;const q=near(b.p[0],b.p[1],b.p[2],b.r*.8+.15+s*dt);if(q&&!q.p.S.o.soft){b.wsT=clock+.16;if(smash(q.x,q.y,q.z,.35+Math.min(1.1,b.m*.35+s*.03),.4+s*.07,b.v[0]/s,b.v[2]/s))for(let i=0;i<3;i++)b.v[i]*=.55}}
   if(tr.wreck)for(const W of WK.L){const b=W.b;if(!b)continue;const s=Math.hypot(...b.v);if(s>4&&(W.wsT||0)<clock){W.wsT=clock+.12;smash(b.p[0],b.p[1],b.p[2],2.6,1.4,b.v[0]/s,b.v[2]/s)}}
   /* and what is stopped by it */
   for(const h of alive_()){if(h.on||riders.has(h)||h.held||mp.far(h))continue;const pr_=isP(h),x=pr_?h.pos.x:h.donkey?h.a.S.x:h.root.position.x,z=pr_?h.pos.z+shore.OZ:h.donkey?h.a.S.z:h.root.position.z,y=pr_?h.pos.y+shore.Y0:h.root.position.y;if(!H.has(key(x,z))&&!H.has(key(x+1,z))&&!H.has(key(x-1,z))&&!H.has(key(x,z+1))&&!H.has(key(x,z-1)))continue;const r=pr_?.26:h.donkey?.4:clamp((h.a?.L||.5)*.28+.05,.12,.4);if(h.rag){for(const p of h.rag.p)if(p){const q=push(p.x,p.z,p.y,.1);if(q){p.x=q[0];p.z=q[1]}}continue}if(!pr_&&h.a?.bird&&y>ground(x,z)+1.5)continue;const q=push(x,z,y+(pr_?.95:h.donkey?.6:.12)+.12,r);if(q){if(pr_){h.pos.x=q[0];h.pos.z=q[1]-shore.OZ;h.last.x=h.pos.x;h.last.z=h.pos.z}else if(h.donkey){h.a.S.x=q[0];h.a.S.z=q[1]}else{h.root.position.x=q[0];h.root.position.z=q[1]}}}};
  const snapTo=to=>{for(const S of S_)if(S.n){const L=S.L.filter(p=>p.gone).map(p=>p.k_);for(let i=0;i<L.length;i+=60)to('wsn',S.i,L.slice(i,i+60))}},hearSn=(i,L)=>{const S=S_[i|0];if(!S||!Array.isArray(L))return;for(const k of L){const p=S.L[k|0];if(p&&!p.gone&&!p.fix)loose(p,(S.move?S.m.localToWorld(C_.copy(p.c)):C_.copy(p.wc)).add(A.set(rand()-.5,-.4,rand()-.5)),.5,0,0)}};
  const reset=()=>{for(const p of P)if(p.gone||p.out)back(p);for(const S of S_)if(S.move&&S.n)for(const p of S.L)if(p.gone||p.out)back(p)};
  return{add,sign,ready,smash,push,near,pick,bit,back,mendNear,broken,step,P,S:S_,posts,snapTo,hearSn,reset,nearP,idOf:p=>p.S?p.S.i+'.'+p.k_:p.seg!=null?'s'+p.seg+'.'+SEGS[p.seg].L.indexOf(p):'',byId:(a,k)=>a[0]==='s'?SEGS[a.slice(1)|0]?.L[k|0]:S_[a|0]?.L[k|0]}})();const QM=new T.Matrix4();
 /* ---------- what there is ---------- */
 {railG.updateMatrixWorld(true);desG.updateMatrixWorld(true);wetG.updateMatrixWorld(true);garG.updateMatrixWorld(true);
  const floor_=p=>p.b.max.y<ground(p.wc.x,p.wc.z)+.14;
  for(const m of desG.children.slice()){if(m.isMesh&&m.geometry.userData.parts&&!weeds.some(w=>w.m===m)&&!weeds.some(w=>w.m.geometry===m.geometry))WORKS.add(m,{name:'Dry Creek',solid:1,fix:floor_});else if(m.isGroup&&HOUSES.some(h=>h.lid===m))for(const c of m.children.slice())c.isMesh?WORKS.add(c,{name:'Dry Creek',solid:1,lid:1}):WORKS.sign(c,{name:'Sign',lid:1});else WORKS.sign(m,{name:'Sign'})}
  railG.children.slice(RAILN).forEach(m=>{if(m.isMesh&&m.geometry.userData.parts)WORKS.add(m,{name:'Station',solid:1,fix:floor_});else if(!cars.some(c=>c.root===m))WORKS.sign(m,{name:'Sign'})});for(const m of railG.children.slice(0,RAILN))WORKS.sign(m,{name:'Sign'});
  for(const c of cars){const m=c.root.children.filter(q=>q.isMesh&&q.geometry.userData.parts).sort((a,b)=>b.geometry.userData.parts.length-a.geometry.userData.parts.length)[0];if(m)WORKS.add(m,{name:c.k==='engine'?'Engine':cap1(c.k),move:1,car:c,fix:p=>p.b.max.y<1.32,off:()=>!!tr.wreck})}
  for(const m of wetG.children.slice()){if(m.isMesh&&!m.isInstancedMesh&&!m.isSkinnedMesh&&m.geometry.userData.parts&&m.matrixWorld.equals(QM)&&!loot.some(l=>l.o===m||l.o.geometry===m.geometry))WORKS.add(m,{name:m.geometry.boundingSphere?.center.z>100?'Reef':'Lake shore'});else WORKS.sign(m,{name:'Sign'})}
  for(const g_ of[garG,frameG])for(const m of g_.children.slice())if(m.isMesh&&m.geometry.userData.parts)WORKS.add(m,{name:'Garage',fix:p=>p.b.max.y<ground(p.wc.x,p.wc.z)+.16||g_===garG&&length(p.wc.x-GAR0.x,p.wc.z-GAR0.z)<4});
  // A short section of garden wall. Its pieces use the same damage, support,
  // vehicle collision and MEND data as the station and Dry Creek.
  {
   const x=-8.65,z=28.12,y=ground(x,z)-.09,B=bag();
   for(const side of [-1,1]){
    const Z=z+side*1.95;
    for(let j=0;j<6;j++)B.box(.74,.28,.74,x,y+.14+j*.285,Z,j===0||j===5?0x473d40:j%2?0xbb6134:0x974725);
    B.box(.91,.15,.91,x,y+1.78,Z,0xf1bf77);
    B.cyl(.225,.28,x,y+1.985,Z,0xffb229);B.cyl(.15,.075,x,y+2.158,Z,0x78391f)
   }
   for(let j=0;j<5;j++){
    let left=-1.60;
    for(const len of (j%2?[.4,.8,.8,.8,.4]:[.8,.8,.8,.8])){
     const shade=[0xc05533,0x9f4930,0xd96c33,0xb44522,0x9a3a23][(j+Math.round((left+1.6)/.4))%5];
     B.box(.44,.28,len-.009,x,y+.14+j*.285,z+left+len/2,j===4?0xffcf84:shade);left+=len
    }
   }
   for(let j=-3;j<=3;j++)B.cyl(.105,.06,x,y+1.45,z+j*.4,0xe79e5d);
   const wall=B.mesh(scene);wall.name='Orchard wall';WORKS.add(wall,{name:'Orchard wall',solid:1});
  }
  // A dry-stacked orchard fence. The same supports and falling bricks as the yard.
  {
   const B=bag(),x=1.14,z=28.9,y=ground(x,z)-.05;
   for(const s of [-1,1]){
    for(let n=0;n<5;n++)B.box(.52,.29,.55,x+s*1.69,y+.145+n*.29,z,n%2?0x9d5534:0x80422b);
    B.box(.66,.16,.66,x+s*1.69,y+1.52,z,0xfcc554);
    B.cyl(.16,.09,x+s*1.69,y+1.62,z,0xffcc65)
   }
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const X=x+(i-1.5)*.71,Y=y+.15+j*.30;
    B.box(.706,.298,.40,X,Y,z,j===3?0xffb343:[0xcb5633,0xe6723e,0xaa3723][(i+j)%3]);
    if(j===3)for(const s of [-1,1])B.cyl(.105,.06,X+.17*s,Y+.18,z,0xffcc63)
   }
   WORKS.add(B.mesh(scene),{name:'Fruit stand',solid:1})
  }
  // These are ordinary, reclaimable yard payloads.
  api.harvest=[];
  for(const [name,x,z,r,tint] of [['Pear crate',-2.80,38.54,.42,0xe29036],['Apple',-.67,38.38,.31,0xe83121],['Lime',.46,36.82,.27,0xb2ca19],['Pumpkin',-2.65,32.6,.41,0xfe8121]]){
   const B=bag(),root=new T.Group();root.position.set(x,ground(x,z)+.045,z);scene.add(root);root.name=name;
   if(name==='Pear crate'){
    B.box(.83,.09,.83,0,.05,0,0x8c411b);
    for(const s of [-1,1])for(const u of [-1,1])B.box(.12,.66,.12,s*.32,.34,u*.32,0x6f391f);
    for(const side of [-1,1])for(let j=0;j<3;j++){
     B.box(.84,.15,.075,0,.15+j*.19,side*.39,j===1?0xffca75:tint);
     B.box(.075,.15,.76,side*.39,.15+j*.19,0,j===1?0xffca75:tint)
    }
    for(const s of [-1,1])for(const u of [-1,1]){B.cyl(.18,.23,s*.17,.58,u*.17,s===u?0xa7c327:0x779524,'y',.14,10);B.cyl(.06,.07,s*.17,.719,u*.17,0x608922)}
   }else{
    B.cyl(.72*r,r*.48,0,.24*r,0,tint,'y',r);B.cyl(r,r*.82,0,r*.88,0,tint);
    B.cyl(r,r*.47,0,r*1.52,0,tint,'y',r*.7);B.cyl(.30*r,.28*r,0,1.9*r,0,0x693719);
    B.box(r*.94,.066,r*.42,r*.38,1.98*r,0,0x559a22,null,0,0,.38)
   }
   B.mesh(root);api.harvest.push(tether.register({root,name,radius:r,halfX:r,halfZ:r,halfY:r*.98,rise:r,mass:r*1.3,tint}))
  }
  WORKS.ready()}
