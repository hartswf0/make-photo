/* BITS. Breaking and building. Owner: conductor.
   Everything big is cut into chunks. A hard knock, a crocodile bite or a burst air bottle tears the nearest chunk off;
   the chunk is the machine's own geometry and becomes a loose piece with its own mass.
   A piece can be set on anything: sand, a boat, a beast, another piece. It then blocks waves, carries feet and wheels, floats or weighs
   its host down, plugs a torn side, and can be knocked off again. Nothing here is scored as a trick; it only has to be physically there. */
(()=>{
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{clamp}=D,UP=V(0,1,0),a=V(),b_=V(),c_=V(),q_=new THREE.Quaternion(),g_={},s_={};
const CAP=80;D.bits=[];const bits=D.bits;let rng=D.makeRng(5),serial=0;
/* plain pieces that need no parent. size, mass, v = air inside in m3 */
const STOCK={beam:{size:[.32,.32,2.6],mass:150,color:'rust'},plank:{size:[.5,.12,2.4],mass:28,v:.1,wood:1,color:'wood'},panel:{size:[1.7,.14,1.2],mass:70,color:'steel'},tyre:{size:[1.05,.34,1.05],mass:38,v:.14,rubber:1,color:'tyre'},
 bottle:{size:[.42,.42,1.1],mass:34,v:.12,charge:1,color:'orange'}};
D.bitStock=STOCK;
/* ---------- chunks: which boxes of a machine can come off. Boxes are in body space. ---------- */
const boxesOf=h=>{const out=[],add=(id,x0,x1,y0,y1,z0,z1,mass,str,o={})=>out.push({id,box:[x0,y0,z0,x1,y1,z1],mass,str,...o});
 if(h.kind==='craft'){const S=D.craftSizes[h.size],dk=S.deck,cy=S.hull.cg.y,hs=S.house,big=h.size==='wide',n=big?5:h.size==='small'?4:3,z0=hs.z+hs.d/2+.2,z1=S.L/2-(big?1.7:1.1);
  for(const e of[1,-1])for(let i=0;i<n;i++){const p=D.mix(z0,z1,i/n),q=D.mix(z0,z1,(i+1)/n);add((e>0?'L':'R')+i,e>0?dk.x-.12:-dk.x-1.2,e>0?dk.x+1.2:-dk.x+.12,dk.y+.16-cy,9,p,q,big?320:120,big?34000:9500,{side:e,open:{x:e*dk.x,y:dk.y+.12-cy,z:(p+q)/2,w:q-p}})}
  add('roof',-hs.w/2-.3,hs.w/2+.3,dk.y+hs.h*.55-cy,9,hs.z-hs.d/2-.3,hs.z+hs.d/2+.3,big?260:110,big?34000:9500)}
 else if(h.kind==='beast'){const o=h.off,s=(id,x0,x1,y0,y1,z0,z1,m)=>add(id,x0-o.x,x1-o.x,y0-o.y,y1-o.y,z0-o.z,z1-o.z,m,9000);
  s('hood',-1.4,1.4,.86,4,.6,3.4,130);s('cab',-1.4,1.4,1.02,4,-.7,.6,150);s('bedL',0,1.6,.86,4,-3.6,-.7,100);s('bedR',-1.6,0,.86,4,-3.6,-.7,100);
  h.wheels.forEach((w,i)=>{if(h.units[w.u].track)return;add('wheel'+i,w.lx-.3,w.lx+.3,w.ly-w.r,w.ly+w.r,w.lz-w.r,w.lz+w.r,62,11000,{wheel:w})})}
 return out};
const chunks=h=>h.chunks??=boxesOf(h);
/* ---------- drawing: cut triangles out of a machine, and give them to the piece ---------- */
let MAT=null;const cache=new Map(),shapes={};
const frameMeshes=h=>h.kind==='craft'?h.mesh?[h.parts.hull,...h.mesh.children.filter(m=>m.isMesh&&m!==h.parts.hull&&m.material===h.parts.hull.material)]:[]:h.mesh?.geo?[h.mesh.geo.children[0]]:[];
const shift=h=>h.kind==='beast'?h.off:{x:0,y:0,z:0};
const inside=(B,x,y,z)=>x>=B[0]&&x<=B[3]&&y>=B[1]&&y<=B[4]&&z>=B[2]&&z<=B[5];
const cut=(mesh,B,o,take)=>{let g=mesh.geometry;if(!mesh.userData.own){g=mesh.geometry=g.clone();mesh.userData.own=g}const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,P=p.array;let hit=false;
 for(let i=0;i<p.count;i+=3){const k=i*3;if(P[k]===P[k+3]&&P[k]===P[k+6]&&P[k+1]===P[k+4]&&P[k+1]===P[k+7])continue;const x=(P[k]+P[k+3]+P[k+6])/3-o.x,y=(P[k+1]+P[k+4]+P[k+7])/3-o.y,z=(P[k+2]+P[k+5]+P[k+8])/3-o.z;if(!inside(B,x,y,z))continue;hit=true;
  if(take)for(let j=0;j<9;j++){take.p.push(P[k+j]-[o.x,o.y,o.z][j%3]);take.n.push(n.array[k+j]);take.c.push(c?c.array[k+j]:.5)}for(let j=0;j<9;j++)P[k+j]=0}
 if(hit)p.needsUpdate=true};
/* the same, but sawn through at the box faces: for things that go to pieces completely */
const saw=(g,B)=>{const t={p:[],n:[],c:[]},P=g.attributes.position.array,N=g.attributes.normal.array,C=g.attributes.color?.array,ix=g.index?.array,n=ix?ix.length:P.length/3;
 for(let i=0;i<n;i+=3){const id=[0,1,2].map(k=>ix?ix[i+k]:i+k);let poly=id.map(k=>[P[3*k],P[3*k+1],P[3*k+2]]);for(let f=0;f<6&&poly.length;f++){const ax=f%3,lo=f<3,v=B[f],o=[];for(let j=0;j<poly.length;j++){const p=poly[j],q=poly[(j+1)%poly.length],dp=lo?p[ax]-v:v-p[ax],dq=lo?q[ax]-v:v-q[ax];if(dp>=0)o.push(p);if(dp>=0!==dq>=0){const u=dp/(dp-dq);o.push(p.map((x,k)=>x+(q[k]-x)*u))}}poly=o}
  for(let j=2;j<poly.length;j++)for(const p of[poly[0],poly[j-1],poly[j]]){t.p.push(...p);t.n.push(N[3*id[0]],N[3*id[0]+1],N[3*id[0]+2]);const k=3*id[0];C?t.c.push(C[k],C[k+1],C[k+2]):t.c.push(.35,.35,.33)}}return t};
const finish=(t,B)=>{if(!t.p.length)return null;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<t.p.length;i++){const k=i%3;lo[k]=Math.min(lo[k],t.p[i]);hi[k]=Math.max(hi[k],t.p[i])}const m=lo.map((v,k)=>(v+hi[k])/2);for(let i=0;i<t.p.length;i++)t.p[i]-=m[i%3];
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(t.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(t.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(t.c,3));return{g,mid:m,size:lo.map((v,k)=>hi[k]-v)}};
const stockGeo=k=>{if(shapes[k])return shapes[k];const B=new D.Bricks(7),[w,h,l]=STOCK[k].size,C={rust:0x7a4227,wood:0x8c6b45,steel:0x747d7b,tyre:0x1e1f21,orange:0xf26a1b};
 if(k==='beam'){B.box(C.rust,0,h*.4,0,w,h*.2,l).box(C.rust,0,-h*.4,0,w,h*.2,l).box(0x5e3320,0,0,0,w*.3,h*.7,l);B.studs(C.rust,0,h/2,0,1,8,.3);B.box(C.orange,0,h*.41,l*.44,w+.01,h*.21,.2)}
 else if(k==='tyre'){B.cyl(C.tyre,0,0,0,.52,.3,'y',16);B.cyl(0x7a4227,0,0,0,.26,.34,'y',12);for(let i=0;i<12;i++){const t=i/12*Math.PI*2;B.box(0x2b2d2f,Math.cos(t)*.5,0,Math.sin(t)*.5,.1,.3,.14,0,-t,0)}}
 else if(k==='bottle'){B.cyl(C.orange,0,0,0,.2,.9,'z',12);B.cyl(0xe2ded0,0,0,.2,.205,.14,'z',12);B.cyl(0x34373a,0,0,.5,.09,.14,'z',8);B.box(0x34373a,0,0,.56,.22,.05,.05)}
 else B.plate(C[STOCK[k].color],0,0,0,w,h-.05,l,.3);return shapes[k]=B.mesh().geometry};
/* ---------- a piece ---------- */
const shapeUp=b=>{const s=b.size,A=[['x',s.x],['y',s.y],['z',s.z]].sort((p,q)=>q[1]-p[1]),r=clamp(A[2][1]*.55,.15,.42),n=clamp(Math.round(A[0][1]/(r*2.4)),1,4),m=clamp(Math.round(A[1][1]/(r*3)),1,2),S=[];
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const o={x:0,y:0,z:0,r};o[A[0][0]]=n>1?(i/(n-1)-.5)*(A[0][1]-2*r):0;o[A[1][0]]=m>1?(j/(m-1)-.5)*(A[1][1]-2*r):0;S.push(o)}b.spheres=b.balls=S;b.reach=undefined;
 b.pts=[];for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])b.pts.push({x:x*s.x*.46,y:y*s.y*.5,z:z*s.z*.46});b.thin=A[2][0];b.long=A[0][0]};
D.makeBit=(o={})=>{const S=STOCK[o.stock]||{},size=o.size||{x:S.size[0],y:S.size[1],z:S.size[2]};for(const k in size)size[k]=Math.max(.1,size[k]);
 const b=D.addBody(new D.Body({name:o.stock||'piece',kind:'cargo',mass:o.mass||S.mass||60,size,pos:o.pos}));if(o.quat){b.quat.copy(o.quat);b.sync()}b.cargo='bit';b.bit=true;b.held=null;b.stock=o.stock||null;b.shape=o.shape||null;b.charge=!!S.charge;b.air=S.v??.12*size.x*size.y*size.z;b.material=S.rubber?'rubber':S.wood?'wood':'iron';b.still=0;b.age=serial++;b.host=null;b.turnN=0;
 shapeUp(b);bits.push(b);D.cargo.push(b);if(D.scene){MAT??=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.14,side:THREE.DoubleSide});const g=o.geo||(b.stock?stockGeo(b.stock):o.shape&&cache.get(o.shape)?.g)||new THREE.BoxGeometry(size.x,size.y,size.z).toNonIndexed();if(!g.attributes.color)g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.3),3));b.mesh=new THREE.Mesh(g,MAT);b.mesh.castShadow=b.mesh.receiveShadow=true;D.scene.add(b.mesh)}
 if(bits.length>CAP){const old=bits.find(k=>!k.set&&!k.held&&!k.charge&&k!==b);if(old)D.removeBit(old)}return b};
D.removeBit=b=>{if(b.set)unset(b);b.gone=true;b.held=null;D.removeBody(b);for(const L of[bits,D.cargo]){const i=L.indexOf(b);if(i>=0)L.splice(i,1)}if(b.mesh)D.scene.remove(b.mesh);if(D.build.held===b)D.build.held=null};
/* ---------- tearing off ---------- */
const boxMid=(h,B)=>{const S=h.kind==='craft'?D.craftSizes[h.size]:null,x=S?(B[0]>0?S.deck.x+.12:B[3]<0?-S.deck.x-.12:0):(B[0]+B[3])/2,top=S?S.hull.parts.at(-1).st[0][1].at(-1)-S.hull.cg.y:1.6-(h.off?.y||0),y=S&&B[4]>5&&B[0]*B[3]<0?B[1]+.5:(B[1]+Math.min(B[4],top))/2;return V(x,y,(Math.max(B[2],-9)+Math.min(B[5],9))/2)};
const chunkAt=(h,p,R)=>{let best=null,bd=R;for(const c of chunks(h)){if(c.lost)continue;h.body.toWorld(boxMid(h,c.box),a);const d=a.distanceTo(p);if(d<bd){bd=d;best=c}}return best&&{h,c:best,d:bd}};
/* the machine's origin moves when it picks something up: keep welded pieces and cut lines where they were */
D.bitsMoved=(h,x,y,z)=>{if(h.chunks)for(const c of h.chunks){const b=c.box;b[0]-=x;b[3]-=x;b[1]-=y;b[4]-=y;b[2]-=z;b[5]-=z}for(const b of bits.concat(D.cargo.filter(b=>!b.bit&&b.set)))if(b.host===h.body){b.hl.x-=x;b.hl.y-=y;b.hl.z-=z;for(const s of b.balls){a.set(s.x,s.y,s.z).applyQuaternion(b.hq).add(b.hl);h.body.spheres.push({x:a.x,y:a.y,z:a.z,r:s.r,of:b})}}};
const nearestChunk=(p,R,skip)=>{let best=null;for(const L of[D.crafts,D.beasts])for(const h of L){if(h===skip||!h.body||h.alive===false||h.body.pos.distanceTo(p)>12)continue;const k=chunkAt(h,p,best?best.d:R);if(k)best=k}return best};
const weigh=(body,m)=>{const c=D.crafts.find(c=>c.body===body);if(c)c.extra=(c.extra||0)+m;else{const k=body.beast;if(k)k.dry=Math.max(400,k.dry+m);body.mass=Math.max(300,body.mass+m)}};
const tear=(h,c,vel)=>{c.lost=true;if(c.wheel){const w=c.wheel,b=D.makeBit({stock:'tyre',mass:c.mass,pos:h.body.toWorld({x:w.lx,y:w.ly,z:w.lz}),quat:h.body.quat.clone().multiply(q_.setFromAxisAngle(V(0,0,1),Math.PI/2))});w.r0=w.r;w.r=.2;w.off=true;c.lost=true;weigh(h.body,-c.mass);h.body.velAt(b.pos,b.vel);if(vel)b.vel.add(vel);b.ghost=h.body;b.ghostT=.6;D.events.emit('tear',{pos:{...b.pos},impulse:5000,entity:h,part:c.id,piece:b});D.hud?.message?.('Wheel off. Set a tyre on the hub.',3);return b}
 const mid=boxMid(h,c.box),B=c.box,key=(h.size||h.type)+c.id;let made=null;
 for(const m of frameMeshes(h)){const t={p:[],n:[],c:[]};cut(m,B,shift(h),t);const f=finish(t,B);if(f&&!made){made=f;if(!cache.has(key))cache.set(key,f)}}
 const S=h.kind==='craft'?D.craftSizes[h.size]:null,size=made?{x:made.size[0],y:made.size[1],z:made.size[2]}:S&&c.side?{x:.4,y:1.1,z:c.open.w}:{x:1.4,y:.6,z:1.3};if(made)mid.set(...made.mid);
 // sizes must not depend on drawing, or a game with and without pictures would differ
 const sim=S&&c.side?{x:.36,y:h.size==='wide'?.95:1.05,z:c.open.w}:S?{x:S.house.w+.2,y:.8,z:S.house.d+.2}:c.id==='cab'?{x:1.6,y:.9,z:1.2}:c.id==='hood'?{x:1.6,y:.6,z:1.5}:{x:.7,y:.6,z:1.6};
 const pos=h.body.toWorld(boxMid(h,c.box)),b=D.makeBit({size:sim,mass:c.mass,pos,quat:h.body.quat,geo:made?.g,shape:key});h.body.velAt(pos,b.vel);if(vel)b.vel.add(vel);b.ang.set(rng()*4-2,rng()*4-2,rng()*4-2);b.ghost=h.body;b.ghostT=.5;
 weigh(h.body,-c.mass);D.events.emit('tear',{pos:{x:pos.x,y:pos.y,z:pos.z},impulse:c.str*.4,entity:h,part:c.id,piece:b});D.events.emit('hit',{pos:{x:pos.x,y:pos.y,z:pos.z},impulse:900,materialA:'iron',materialB:'iron'});return b};
D.tear=tear;D.nearestChunk=nearestChunk;
/* an obstacle goes to pieces instead of vanishing into two bales */
const SPLIT={bus:[2,1,4],wreck:[2,1,3]};
D.shatter=(o,push=2)=>{const out=[],P=o.pos;const fling=b=>{a.copy(b.pos).sub(P).setY(0);b.vel.set(a.x*push*.6+(rng()-.5),1.5+rng()*push,a.z*push*.6+(rng()-.5));b.ang.set(rng()*5-2.5,rng()*5-2.5,rng()*5-2.5);b.scrapOf=o.obstacle;out.push(b)};
 const N=SPLIT[o.obstacle];if(!N){const k=o.obstacle==='tyres'?'tyre':'beam',n=o.obstacle==='tyres'?4:o.obstacle==='cross'?3:1;for(let i=0;i<n;i++)fling(D.makeBit({stock:k,mass:o.obstacle==='cross'?o.mass/3:undefined,pos:V(P.x+(rng()-.5)*.8,P.y+.3+i*.35,P.z+(rng()-.5)*.8),quat:q_.setFromAxisAngle(UP,rng()*6)}));return out}
 const s=o.size,src=D.propMeshes?.[o.obstacle];for(let i=0;i<N[0];i++)for(let k=0;k<N[2];k++){const B=[-s.x*.62+i*s.x*.62,-9,-s.z*.56+k*s.z*1.12/N[2],-s.x*.62+(i+1)*s.x*.62,9,-s.z*.56+(k+1)*s.z*1.12/N[2]],key=o.obstacle+i+k;
  if(src&&!cache.has(key)){const f=finish(saw(src.geometry,B),B);if(f)cache.set(key,f)}
  fling(D.makeBit({size:{x:s.x*.5,y:s.y*.6,z:s.z/N[2]*.9},mass:Math.min(320,o.mass/(N[0]*N[2])),pos:o.toWorld(V((B[0]+B[3])/2,0,(B[2]+B[5])/2)),quat:o.quat,shape:key}))}return out};
/* knocks */
const wear=new Map();
D.events.listen('hit',e=>{if(!e.a||!e.b||e.impulse<250)return;queue.push(e)});const queue=[];
D.events.listen('holed',e=>{const k=e.impulse>5200&&e.entity&&chunkAt(e.entity,a.set(e.pos.x,e.pos.y+1,e.pos.z).clone(),6);if(k)later.push(()=>!k.c.lost&&tear(k.h,k.c,V(0,2,0)))});const later=[];
const knock=e=>{const p=b_.set(e.pos.x,e.pos.y,e.pos.z).clone();for(const x of[e.a,e.b]){if(x.gone)continue;if(x.charge&&e.impulse>700){light(x,.05);continue}if(x.bit&&x.set){if(e.impulse>x.weld)loosen(x,e);continue}
  const h=x.beast||D.crafts.find(c=>c.body===x);if(!h)continue;let w=null,wd=1.6;for(const k of bits)if(k.host===x){const d=k.pos.distanceTo(p);if(d<wd){wd=d;w=k}}if(w){if(e.impulse>w.weld)loosen(w,e);continue}
  const k=chunkAt(h,p,3.4);if(!k)continue;k.c.hurt=(k.c.hurt||0)+Math.max(0,e.impulse/k.c.str-.3);if(k.c.hurt>=.7){a.copy(k.h.body.pos);tear(h,k.c,b_.copy(p).sub(a).setY(.5).normalize().multiplyScalar(-1.5).clone())}}};
/* ---------- air bottles ---------- */
const fuses=[];const light=(b,t)=>{if(b.lit)return;b.lit=true;fuses.push({b,t})};
const blast=b=>{const p=b.pos.clone(),R=5.2;D.removeBit(b);D.events.emit('blast',{pos:{x:p.x,y:p.y,z:p.z},impulse:26000});D.events.emit('crush',{pos:{x:p.x,y:p.y,z:p.z},impulse:9000,what:'bottle',pieces:[]});
 const out=(q,k)=>{a.copy(q).sub(p);const d=a.length()||.1;return a.multiplyScalar(k*clamp(1.15-d/R)/d).setY(Math.max(a.y,0)+k*.45*clamp(1.1-d/R)).clone()};
 for(const L of[D.crafts,D.beasts])for(const h of [...L]){if(!h.body||h.body.pos.distanceTo(p)>R+8)continue;for(const c of chunks(h))if(!c.lost&&h.body.toWorld(boxMid(h,c.box),c_).distanceTo(p)<R*.72)tear(h,c,out(c_,9));const w=h.body.pos.distanceTo(p),f=out(h.body.pos,1);if(w<R+3)h.body.impulse(f.x*9000,f.y*7000,f.z*9000,p.x,h.body.pos.y,p.z)}
 for(const k of [...bits])if(k.pos.distanceTo(p)<R){if(k.charge){light(k,.12+rng()*.2);continue}if(k.set)unset(k);D.wakeBit(k);k.vel.add(out(k.pos,11));k.ang.set(rng()*8-4,rng()*8-4,rng()*8-4)}
 for(const o of [...D.obstacles])if(!o.gone&&o.pos.distanceTo(p)<R*.85)o.crush(9e6);for(const o of D.cargo)if(!o.bit&&!o.gone&&!o.held&&o.pos.distanceTo(p)<R){D.wake(o);o.vel.add(out(o.pos,7))}
 for(const w of D.people){const d=Math.hypot(w.pos.x-p.x,w.pos.z-p.z);if(d<R)w.topple?.((w.pos.x-p.x)/(d||1),(w.pos.z-p.z)/(d||1))}
 const g=D.ground.sample(p.x,p.z,g_);if(p.y-g.y<1.4)D.ground.dig(p.x,p.z,1.7,-.5);D.spray?.burst?.(p.x,Math.max(p.y,g.y)+.2,p.z,0,7,0,14,1.5)};
/* ---------- setting a piece ---------- */
const footprint=b=>{const e=b.rot.elements,s=b.size,ay=[Math.abs(e[1]),Math.abs(e[4]),Math.abs(e[7])],half=(ay[0]*s.x+ay[1]*s.y+ay[2]*s.z)/2,k=ay[0]>ay[1]&&ay[0]>ay[2]?'x':ay[2]>ay[1]?'z':'y';return{half,up:k,flat:k===b.thin&&ay['xyz'.indexOf(k)]>.9}};
const unset=b=>{if(!b.set)return;const h=b.host;b.set=false;b.fixed=false;b.held=null;D.sea.solid?.(b.id,null);b.walls=[];if(h){h.spheres=h.spheres.filter(s=>s.of!==b);h.reach=undefined;weigh(h,-b.mass);b.host=null;if(D.bodies.indexOf(b)<0)D.bodies.push(b);h.velAt(b.pos,b.vel);b.ghost=h;b.ghostT=.6}b.spheres=b.balls;b.reach=undefined;b.sleep=false;b.still=0;for(const k of bits)if(k.on===b){k.on=null;later.push(()=>k.set&&unset(k))}b.on=null};
const loosen=(b,e)=>{unset(b);const o=e.a===b||e.a===b.host?e.b:e.a;if(o)b.vel.addScaledVector(o.vel,.5);b.vel.y+=1.2;D.events.emit('tear',{pos:{...e.pos},impulse:e.impulse,piece:b})};
/* put piece b at world position p with orientation q. host = body it is welded to, or null for sand. on = the piece it rests on */
D.setBit=(b,p,q,host=null,on=null)=>{if(b.set)unset(b);if(!b.bit){D.wake(b);if(b.laid)b.spheres=b.S.spheres}b.balls??=b.spheres;b.pos.copy(p);b.quat.copy(q);b.vel.set(0,0,0);b.ang.set(0,0,0);b.sync();b.set=true;b.sleep=false;b.held='set';b.on=on;b.weld=1500+b.mass*9;b.thin??=['x','y','z'].sort((i,j)=>b.size[i]-b.size[j])[0];
 const f=footprint(b);b.flat=f.flat;b.topH=f.half;if(host){b.host=host;b.hl=host.toLocal(p).clone();b.hq=host.quat.clone().invert().multiply(q);
  if(b.stock==='tyre'&&host.beast){const c=chunks(host.beast).find(c=>c.lost&&c.wheel&&Math.hypot(c.wheel.lx-b.hl.x,c.wheel.ly-b.hl.y,c.wheel.lz-b.hl.z)<1.2);if(c){c.lost=false;c.hurt=0;c.wheel.off=false;c.wheel.r=c.wheel.r0;weigh(host,c.mass);b.set=false;b.host=null;b.held=null;D.events.emit('set',{pos:{...p},impulse:600,piece:b,host});D.removeBit(b);return b}}
  weigh(host,b.mass);for(const s of b.balls){const w=host.toLocal(b.toWorld(s,a),c_);host.spheres=[...host.spheres,{x:w.x,y:w.y,z:w.z,r:s.r,of:b}]}host.reach=undefined;const i=D.bodies.indexOf(b);if(i>=0)D.bodies.splice(i,1)}
 else{b.fixed=true;if(D.bodies.indexOf(b)<0)D.bodies.push(b);const s=b.size,up=f.up,[u,w]=['x','y','z'].filter(k=>k!==up);
  if(!f.flat&&f.half>.3){const P=(i,j)=>({[u]:i*s[u]/2,[w]:j*s[w]/2,[up]:0}),k=[P(-1,-1),P(1,-1),P(1,1),P(-1,1)].map(l=>b.toWorld({x:0,y:0,z:0,...l}).clone());b.fence=k}
  solid(b)}
 D.events.emit('set',{pos:{x:p.x,y:p.y,z:p.z},impulse:300+b.mass*3,piece:b,host});D.events.emit('hit',{pos:{x:p.x,y:p.y,z:p.z},impulse:400+b.mass*3,materialA:b.material,materialB:host?'iron':'sand'});return b};
const solid=b=>{const e=b.rot.elements,top=b.pos.y+b.topH,bot=b.pos.y-b.topH,g=D.ground.sample(b.pos.x,b.pos.z,g_);if(b.topH<.25||bot-g.y>.5||g.y>1.2)return;const s=b.size,ex=[0,3,6].map((i,k)=>[Math.hypot(e[i],e[i+2])*[s.x,s.y,s.z][k],Math.atan2(e[i],e[i+2])]).sort((p,q)=>q[0]-p[0]);D.sea.solid?.(b.id,{x:b.pos.x,z:b.pos.z,yaw:ex[0][1],hz:ex[0][0]/2,hx:Math.max(.35,ex[1][0]/2),top,bottom:g.y-.2})};
D.wakeBit=b=>{b.ride=null;b.onT=0;b.sleep=false;b.still=0};
/* people and wheels cannot walk through a standing piece */
const hw=D.hitWalls;D.hitWalls=(p,r,skip)=>{let hit=hw(p,r,skip);for(const b of bits){const F=b.fence;if(!b.set||!F||b.host||Math.abs(p.x-b.pos.x)>4||Math.abs(p.z-b.pos.z)>4||p.y>b.pos.y+b.topH-.35||p.y<b.pos.y-b.topH-1.6)continue;
  for(let i=0;i<4;i++){const A=F[i],B=F[(i+1)%4],dx=B.x-A.x,dz=B.z-A.z,l=dx*dx+dz*dz;if(l<.01)continue;const t=clamp(((p.x-A.x)*dx+(p.z-A.z)*dz)/l),ex=p.x-A.x-t*dx,ez=p.z-A.z-t*dz,d=Math.hypot(ex,ez);if(d<r&&d>1e-5){p.x+=ex/d*(r-d);p.z+=ez/d*(r-d);hit=b}}}return hit};
/* a flat piece is a floor: a jetty, a bridge, a ramp */
const floorOf=(x,z,yMax)=>{let best=null;for(const b of bits){if(!b.set||!b.flat||Math.abs(x-b.pos.x)>3||Math.abs(z-b.pos.z)>3)continue;const e=b.rot.elements,i='xyz'.indexOf(b.thin)*3,s=e[i+1]<0?-1:1,nx=e[i]*s,ny=e[i+1]*s,nz=e[i+2]*s,t=b.size[b.thin]/2,y=b.pos.y+ny*t-((x-b.pos.x-nx*t)*nx+(z-b.pos.z-nz*t)*nz)/ny;if(y>yMax||best&&best.y>y)continue;
  b.toLocal({x,y,z},a);const o=['x','y','z'].filter(k=>k!==b.thin);if(Math.abs(a[o[0]])>b.size[o[0]]/2+.08||Math.abs(a[o[1]])>b.size[o[1]]/2+.08)continue;const h=b.host;if(h)h.velAt(a.set(x,y,z),c_);best={id:b.id,body:h||null,y,vx:h?c_.x:0,vy:h?c_.y:0,vz:h?c_.z:0,nx,ny,nz}}return best};
/* ---------- the player's hands ---------- */
const POSE=[[0,0],[0,Math.PI/2],[1,0],[1,Math.PI/2],[1,Math.PI/4],[0,Math.PI/4],[1,-Math.PI/4]]; // [standing?, turn]
const orient=(b,n,base,k)=>{const [stand,yaw]=POSE[k%POSE.length],th=V(),lo=V();th[b.thin]=1;lo[b.long]=1;const up=n.clone(),Z=V(Math.sin(base+yaw),0,Math.cos(base+yaw));Z.addScaledVector(up,-Z.dot(up));if(Z.lengthSq()<.01)Z.set(1,0,0).addScaledVector(up,-up.x);Z.normalize();const X=up.clone().cross(Z);
 // the long side runs along Z. The thin side faces the surface when lying, and sideways when standing.
 const T=stand?X:up,W=T.clone().cross(Z),mid=th.clone().cross(lo),M=new THREE.Matrix4().makeBasis(th,lo,mid).invert(),N=new THREE.Matrix4().makeBasis(T,Z,W);return new THREE.Quaternion().setFromRotationMatrix(N.multiply(M))};
const halfAlong=(b,q,n)=>{let h=0;for(const k of['x','y','z']){a.set(0,0,0);a[k]=1;a.applyQuaternion(q);h+=Math.abs(a.dot(n))*b.size[k]/2}return h};
const canPick=b=>b&&!b.gone&&(b.bit||['plate','crate','drum','slab','bale','pail'].includes(b.cargo))&&(!b.held||b.held==='set');
let ray=null;
const B=D.build={held:null,last:null,lastT:0,reachM:17,get charges(){let n=0;for(const b of bits)if(b.charge&&!b.lit&&b!==this.held)n++;return n},
 label(){const h=this.held;return h?(h.charge?'Air bottle. Tap where it goes, then Pop.':'Tap where it goes.'):this.last?'Turn it, or tap another piece.':''},
 pick(b){if(!canPick(b))return false;if(this.held)this.drop();if(b.set)unset(b);b.held='hand';b.turnN=0;this.held=b;this.last=null;D.events.emit('grab',{pos:{...b.pos},body:b});return true},
 drop(){const b=this.held;if(!b)return;this.held=null;b.held=null;b.bit?D.wakeBit(b):D.wake(b);b.vel.set(0,0,0)},
 rotate(){const b=this.held||this.last;if(!b)return;b.turnN=(b.turnN+1)%POSE.length;if(this.last===b&&b.at){this.lastT=6;this.put(b,b.at)}},
 /* at = {p,n,host,on,base} */
 put(b,at){const n=at.host?at.host.dirWorld(at.nl).clone():at.n,p=at.host?at.host.toWorld(at.pl).clone():at.p,base=at.base+(at.host?at.host.yaw:0),q=orient(b,n,base,b.turnN),h=halfAlong(b,q,n);D.setBit(b,p.clone().addScaledVector(n,h-(at.host||at.on?.01:Math.min(.12,h*.3))),q,at.host,at.on);b.at=at},
 place(p,n,host=null,on=null){const b=this.held;if(!b)return false;const A=D.active?.pos;if(A&&Math.hypot(A.x-p.x,A.z-p.z)>this.reachM){D.hud?.message?.('Too far. Go closer.',2);return true}const at={p:p.clone(),n:n.clone(),host,on,base:D.cam?.turn||0};if(host){at.pl=host.toLocal(p).clone();at.nl=host.dirLocal(n).clone();at.base-=host.yaw}
  if(b.charge)b.turnN=0;else if(!host&&!on&&n.y>.8&&b.turnN===0&&b.size[b.thin]<.5&&b.stock!=='plank'&&b.cargo!=='plate')b.turnN=3; // on sand a panel stands up as a wall first; Turn lays it down
  this.held=null;b.held=null;this.put(b,at);if(b.gone)return true;this.last=b;this.lastT=6;return true},
 pop(){let t=.35;for(const b of [...bits].sort((p,q)=>p.age-q.age))if(b.charge&&!b.lit&&b!==this.held&&(b.set||bits.length)){const A=D.active?.pos;if(b.set||A&&A.distanceTo?.(b.pos)<this.reachM||A&&Math.hypot(A.x-b.pos.x,A.z-b.pos.z)<this.reachM){light(b,t);t+=.45}}},
 tapPicture(x,y){if(!D.camera||!D.renderer||D.game?.phase!=='live')return false;const c=D.renderer.domElement.getBoundingClientRect();ray??=new THREE.Raycaster();ray.setFromCamera({x:(x-c.left)/c.width*2-1,y:-(y-c.top)/c.height*2+1},D.camera);const O=ray.ray.origin,R=ray.ray.direction;
  if(this.held){const T=[];for(const b of bits)if(b.set&&b.mesh)T.push(b.mesh);for(const h of D.crafts)if(h.mesh)T.push(h.parts.hull,h.parts.ramp);for(const m of D.beasts)if(m.mesh)T.push(m.mesh.geo.children[0]);const I=ray.intersectObjects(T,false)[0],G=march(O,R);
   if(I&&(!G||I.distance<G.d)){const n=I.face.normal.clone().transformDirection(I.object.matrixWorld);if(n.dot(R)>0)n.negate();const on=bits.find(b=>b.mesh===I.object),h=on?on.host:(D.crafts.find(c=>c.parts?.hull===I.object||c.parts?.ramp===I.object)||D.beasts.find(m=>m.mesh?.geo.children[0]===I.object))?.body;return this.place(I.point,n,h||null,on||null)}
   if(G)return this.place(G.p,G.n);return true}
  let best=null,bd=1;for(const b of D.cargo){if(!canPick(b))continue;a.copy(b.pos).sub(O);const t=a.dot(R),d=a.addScaledVector(R,-t).length()/(Math.max(b.size.x,b.size.z)*.5+.45);if(d<bd){bd=d;best=b}}
  if(!best)return false;for(const e of D.entities){if(e.alive===false||e===D.active||e.kind==='craft')continue;a.copy(e.pos).sub(O);a.y+=.8;const t=a.dot(R);if(a.addScaledVector(R,-t).length()<bd*.6*(e.kind==='beast'?1.2:.6))return false}
  const A=D.active?.pos;if(A&&Math.hypot(A.x-best.pos.x,A.z-best.pos.z)>this.reachM)return false;return this.pick(best)}};
const march=(O,R)=>{let t=2,pd=1;for(let i=0;i<260;i++){a.copy(O).addScaledVector(R,t);const y=D.ground.sample(a.x,a.z,g_).y,d=a.y-y;if(d<.02){return{d:t,p:V(a.x,y,a.z),n:V(g_.nx,g_.ny,g_.nz)}}t+=Math.max(.05,d*.7);if(t>300)return null}return null};
/* ---------- the crew builds too: scrap brought to the square goes up as a wall round it ---------- */
let slots=null;const plan=()=>{const L=[];for(let i=0;i<6;i++)L.push([-8+i*3.2,-32.6,0]);for(let i=0;i<3;i++){L.push([-9.6,-31+i*2.4,1]);L.push([9.6,-31+i*2.4,1])}for(const x of[-8,-4.8,4.8,8])L.push([x,-24.4,0]);return L.map(([x,z,r])=>({x,z,r,b:null}))};
const raise=()=>{slots??=plan();for(const s of slots)if(s.b&&(!s.b.set||s.b.gone))s.b=null;const s=slots.find(s=>!s.b);if(!s)return;for(const b of D.cargo){if(b.gone||b.held||b.charge||b===B.last||!(b.bit||b.cargo==='slab'||b.cargo==='bale')||Math.abs(b.pos.x)>13||b.pos.z>-20||b.vel.lengthSq()>.05)continue;
  const w=D.people.find(p=>p!==D.active&&!p.carry&&!p.afloat&&Math.hypot(p.pos.x-b.pos.x,p.pos.z-b.pos.z)<7);if(!w)continue;b.balls??=b.spheres;b.thin??=['x','y','z'].sort((i,j)=>b.size[i]-b.size[j])[0];b.long??=['x','y','z'].sort((i,j)=>b.size[j]-b.size[i])[0];const y=D.ground.sample(s.x,s.z,g_).y,q=orient(b,UP,s.r?0:Math.PI/2,2),h=halfAlong(b,q,UP);D.setBit(b,V(s.x,y+h-.08,s.z),q);b.byCrew=true;s.b=b;return}};
/* ---------- saving at the horn ---------- */
D.saveBits=()=>({bits:bits.filter(b=>!b.host).map(b=>({stock:b.stock,shape:b.shape,size:{...b.size},mass:b.mass,pos:b.pos.clone(),quat:b.quat.clone(),set:b.set})),lost:D.beasts.map(m=>chunks(m).filter(c=>c.lost).map(c=>c.id)),on:D.beasts.map(m=>bits.filter(b=>b.host===m.body).map(b=>({stock:b.stock,shape:b.shape,size:{...b.size},mass:b.mass,l:b.hl.clone(),q:b.hq.clone()})))});
D.loadBits=k=>{if(!k)return;for(const o of k.bits){const b=D.makeBit(o);if(o.set)D.setBit(b,o.pos.clone(),o.quat.clone())}k.lost.forEach((L,i)=>{const m=D.beasts[i];if(m)for(const c of chunks(m))if(L.includes(c.id)){c.lost=true;if(c.wheel){c.wheel.r0=c.wheel.r;c.wheel.r=.2;c.wheel.off=true;continue}for(const g of frameMeshes(m))cut(g,c.box,shift(m))}});k.on.forEach((L,i)=>{const m=D.beasts[i];if(m)for(const o of L){const b=D.makeBit({...o,pos:m.body.toWorld(o.l)});D.setBit(b,m.body.toWorld(o.l).clone(),m.body.quat.clone().multiply(o.q),m.body)}})};
/* ---------- module ---------- */
D.mod({name:'bits',order:36,init(){D.deck.add(floorOf)},reset(){for(const b of bits)if(b.mesh)D.scene.remove(b.mesh);bits.length=0;queue.length=later.length=fuses.length=0;slots=null;B.held=B.last=null;rng=D.makeRng(D.seed^0xb175);serial=0;D.deck.add(floorOf)},
 step(dt){for(const e of queue.splice(0))knock(e);for(const f of later.splice(0))f();for(let i=fuses.length-1;i>=0;i--){const f=fuses[i];f.t-=dt;if(f.t<=0){fuses.splice(i,1);if(!f.b.gone)blast(f.b)}}
  if(B.last&&(B.lastT-=dt)<0)B.last=null;if(D.tick%75===0&&D.game?.phase==='live')raise();
  /* a torn side lets the sea in until something is set over the gap */
  for(const c of D.crafts){if(c.sunk||!c.chunks)continue;for(const k of c.chunks){if(!k.lost||!k.open)continue;if(D.tick%20===0)k.plug=bits.some(b=>b.host===c.body&&Math.abs(b.hl.x-k.open.x)<.9&&Math.abs(b.hl.z-k.open.z)<k.open.w*.75);if(k.plug)continue;const p=c.body.toWorld(k.open,a),s=D.sea.sample(p.x+c.body.rot.elements[0]*k.side*.5,p.z+c.body.rot.elements[2]*k.side*.5,s_),d=s.eta-p.y;if(d>0&&s.depth>.1)c.flood+=Math.min(.12,k.open.w*1.1*d*Math.sqrt(d)*dt)}}
  /* the crocodile's bite works on machines and walls, not only on loose iron */
  for(const m of D.beasts){if(m.type!=='croc'||!m.bite||m.hold||m.tore){if(!m.bite)m.tore=false;continue}if((m.bite.t??0)<.12)continue;const p=m.body.toWorld({x:0,y:.25,z:2.6},c_).clone();let w=null,wd=1.9;for(const b of bits)if(b.set&&b.host!==m.body){const d=b.pos.distanceTo(p)-b.size[b.long||'z']*.3;if(d<wd){wd=d;w=b}}const k=nearestChunk(p,2.6,m);
   if(w&&(!k||wd<k.d)){m.tore=true;unset(w);w.vel.set(0,2.2,0).addScaledVector(m.body.vel,.5)}else if(k){m.tore=true;tear(k.h,k.c,a.copy(m.body.pos).sub(p).setY(1.6).normalize().multiplyScalar(2.6).clone())}}
  for(const b of bits){if(b.held||b.sleep||b.set)continue;const r=b.size[b.long]/2+.25+Math.max(0,-b.vel.y)*dt;b.floorOn=!!D.deck.at(b.pos.x,b.pos.z,b.pos.y+.5);b.far=!b.floorOn&&b.pos.y-r>D.ground.sample(b.pos.x,b.pos.z,g_).y;const s=D.sea.sample(b.pos.x,b.pos.z,s_);b.wet=0;if(s.depth>.03&&s.eta>b.pos.y-b.size.y*.6&&!dry(b)){const H=footprint(b).half,k=clamp((s.eta-b.pos.y)/(2*H)+.5);if(k>0){b.wet=k;const up=D.RHO*D.G*(b.air+b.mass/7600)*k,r=b.mass*1.6*k;b.push((s.u-b.vel.x)*r,up-b.vel.y*b.mass*2.2*k,(s.w-b.vel.z)*r);b.ang.multiplyScalar(1-.03*k)}}}
  for(const L of[bits,D.cargo])for(const b of L){if(!b.set||L===D.cargo&&b.bit)continue;const h=b.host;if(!h){if(D.tick%40===b.id%40){const g=D.ground.sample(b.pos.x,b.pos.z,g_).y;if(!b.on&&b.pos.y-b.topH-g>.45)unset(b)}continue}
   if(D.bodies.indexOf(h)<0){unset(b);continue}h.toWorld(b.hl,b.pos);b.quat.copy(h.quat).multiply(b.hq);b.sync();h.push(0,-b.mass*D.G,0,b.pos.x,b.pos.y,b.pos.z);h.push(0,b.mass*D.G,0);const s=D.sea.sample(b.pos.x,b.pos.z,s_),V_=(b.air??(b.S?.float||[]).reduce((t,f)=>t+f.v,0))+b.mass/7600;if(s.depth>.05){const k=clamp((s.eta-b.pos.y)/(2*b.topH)+.5);if(k>0&&!dry(b)){const u=D.RHO*D.G*V_*k;h.push(0,u,0,b.pos.x,b.pos.y,b.pos.z)}}}
  const h=B.held;if(h){const A=D.active;if(!A||h.gone)B.drop();else{const y=(A.pos.y||0)+(A.kind==='person'?2.6:A.kind==='craft'?3.4:3);h.pos.x=D.damp(h.pos.x,A.pos.x,9,dt);h.pos.z=D.damp(h.pos.z,A.pos.z,9,dt);h.pos.y=D.damp(h.pos.y,y+.12*Math.sin(D.time*3),9,dt);h.vel.set(0,0,0);h.ang.set(0,0,0);h.quat.slerp(orient(h.balls||h.bit?h:(h.thin='y',h.long='z',h),UP,D.cam?.turn||0,h.turnN),.2);h.sync()}}},
 sub(){for(const b of bits){if(b.held||b.set)continue;if(b.sleep)continue;if(b.far){b.touch=false;continue}const n=D.contactGround(b,b.pts,{mu:b.material==='rubber'?.9:.6,floor:b.floorOn});b.touch=n>0}},
 post(dt){for(const b of bits){if(b.held||b.set){if(b.held&&!b.set&&typeof b.held!=='string'){b.vel.set(0,0,0)}continue}if(b.ghostT>0&&(b.ghostT-=dt)<=0)b.ghost=null;
   if(b.sleep&&b.ride){const R=b.ride,h=R.h;if(D.bodies.indexOf(h)<0||h.rot.elements[4]<.8||b.F.lengthSq()>(b.mass*4)**2)D.wakeBit(b);else{h.toWorld(R.l,b.pos);b.quat.copy(h.quat).multiply(R.q);h.velAt(b.pos,b.vel);b.sync();h.push(0,-b.mass*D.G,0,b.pos.x,b.pos.y,b.pos.z)}continue}
   if(b.sleep){if(b.F.lengthSq()>(b.mass*3)**2||D.tick%30===b.id%30&&(Math.abs(D.ground.sample(b.pos.x,b.pos.z,g_).y-b.bed)>.1||D.sea.sample(b.pos.x,b.pos.z,s_).depth>.5&&b.air*D.RHO>b.mass*.7))D.wakeBit(b);continue}
   const q=b.vel.lengthSq()<.02&&b.ang.lengthSq()<.06&&b.touch&&b.wet<.4;b.still=q?b.still+1:0;if(b.still>40||b.floorOn&&b.touch&&b.age+0>=0&&(b.onT=(b.onT||0)+dt)>2.5){b.onT=0;const h=D.deck.at(b.pos.x,b.pos.z,b.pos.y+.3)?.body;b.sleep=true;b.still=0;b.ride=h?{h,l:h.toLocal(b.pos).clone(),q:h.quat.clone().invert().multiply(b.quat)}:null;b.bed=D.ground.sample(b.pos.x,b.pos.z,g_).y}if(b.pos.y<-14)D.removeBit(b)}},
 frame(){for(const b of bits)if(b.mesh){b.mesh.position.copy(b.pos);b.mesh.quaternion.copy(b.quat)}
  /* a sinking boat swaps in crumpled plates: cut what was already lost out of those too */
  for(const c of D.crafts)if(c.wrecked&&!c.recut&&c.chunks){c.recut=true;for(const m of frameMeshes(c)){m.userData.own=null;for(const k of c.chunks)if(k.lost)cut(m,k.box,shift(c))}}}});
const dry=b=>{for(const c of D.crafts){const w=c.body?.walls;if(!w||c.sunk||c.flood>4||Math.abs(b.pos.x-c.body.pos.x)>9||Math.abs(b.pos.z-c.body.pos.z)>9)continue;c.body.toLocal(b.pos,a);if(a.x>w[0].x1&&a.x<w[1].x1&&a.z>w[0].z1&&a.z<w[0].z2&&a.y>-2&&a.y<2.4)return true}return false};
})();
