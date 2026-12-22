/* rope.js: a rope, chain or winch cable between two bodies or people. Owner: beasts.
   Physics is one stiff damped line per rope, solved every substep. Tension only ever pulls. The stiffness comes from
   the strength (it breaks at 4% stretch), and is capped by the lighter end's effective mass so it stays stable at 240 Hz.
   The sag, the links and the falling ends after a snap are drawing only. */
D.ropes=[];
{
const Math=window.Math;                           // a local name: global lookups are slow inside the Node test harness
const STRAIN=.04,GRIP=700;                        // stretch at breaking load; the most a pair of hands holds, in newtons
const A=new THREE.Vector3(),B=new THREE.Vector3(),N=new THREE.Vector3(),VA=new THREE.Vector3(),VB=new THREE.Vector3();
const isBody=o=>o&&o.invMassAt;
const bodyOf=o=>isBody(o)?o:o&&o.body||null;      // an entity with a body counts as that body
const endPoint=(o,l,out)=>{const b=bodyOf(o);if(b)return b.toWorld(l,out);return out.set(o.pos.x+l.x,o.pos.y+l.y,o.pos.z+l.z)};
const endVel=(o,p,out)=>{const b=bodyOf(o);if(b)return b.velAt(p,out);const v=o.vel||{x:0,y:0,z:0};return out.set(v.x||0,v.y||0,v.z||0)};
D.ropeEnds=(r,a,b)=>{endPoint(r.a,r.la,a);endPoint(r.b,r.lb,b)};

/* {a,la,b,lb,length,strength,style:'chain'|'cord',pull}: pull is the most the reel motor can haul, default 0.65 of the strength */
D.makeRope=(o={})=>{
 const person=!bodyOf(o.a)||!bodyOf(o.b);
 const r={a:o.a,b:o.b,la:{x:0,y:person&&!bodyOf(o.a)?1:0,z:0,...o.la},lb:{x:0,y:person&&!bodyOf(o.b)?1:0,z:0,...o.lb},
  strength:o.strength||30000,style:o.style||(person?'cord':'chain'),tension:0,peak:0,snapped:false,stalled:false,gone:0,rate:0,
  reel(v){this.rate=v},                           // metres per second: + winds in, - pays out. Stays set until changed.
  cut(){if(this.snapped||this.gone)return;this.gone=1e-6;this.tension=0;D.ropeEnds(this,this.pa,this.pb)},
  pa:new THREE.Vector3(),pb:new THREE.Vector3()};
 r.pull=o.pull||r.strength*.65;D.ropeEnds(r,r.pa,r.pb);r.length=o.length||r.pa.distanceTo(r.pb)*1.02;D.ropes.push(r);return r};

const pullPerson=(o,nx,ny,nz,T,h)=>{               // the crew file owns how a person walks: give the pull as velocity and as a readable force
 if(o.push){o.push(nx*T/D.SUBS,0,nz*T/D.SUBS);return}const m=o.mass||85,v=o.vel;if(v){v.x+=nx*T/m*h;v.z+=nz*T/m*h}(o.ropePull=o.ropePull||{x:0,z:0});o.ropePull.x=nx*T;o.ropePull.z=nz*T};

const solve=(r,h)=>{
 const a=bodyOf(r.a),b=bodyOf(r.b);D.ropeEnds(r,A,B);N.subVectors(B,A);const d=N.length();if(d<1e-4){r.tension=0;return}N.divideScalar(d);
 if(r.rate){r.stalled=r.rate>0&&r.tension>r.pull;if(!r.stalled)r.length=Math.max(.6,r.length-r.rate*h)}else r.stalled=false;
 const s=d-r.length;if(s<=0){r.tension=0;return}
 const ia=a?a.invMassAt(A,N):1/(r.a.mass||85),ib=b?b.invMassAt(B,N):1/(r.b.mass||85),im=ia+ib;if(!im){r.tension=0;return}
 const me=1/im,k=Math.min(r.strength/(STRAIN*r.length),.2*me/(h*h)),c=.55*Math.sqrt(k*me);
 endVel(r.a,A,VA);endVel(r.b,B,VB);const vn=(VB.x-VA.x)*N.x+(VB.y-VA.y)*N.y+(VB.z-VA.z)*N.z;
 let T=Math.max(0,k*s+Math.max(-k*s,c*vn));
 if(!a||!b){if(T>GRIP){T=GRIP;                     // hands slip before a person is dragged off their feet: the line runs out through them
   r.length=Math.max(r.length,d-GRIP/k)}}
 else if(T>r.strength||s>2.5*STRAIN*r.length&&s>.3){r.peak=T;r.snapped=true;r.gone=1e-6;r.tension=0;r.pa.copy(A);r.pb.copy(B);
  D.events.emit('snap',{pos:{x:(A.x+B.x)/2,y:(A.y+B.y)/2,z:(A.z+B.z)/2},impulse:T*h*4,force:T,rope:r});return}
 r.tension=T;if(T>r.peak)r.peak=T;
 if(a){if(a.sleep&&T>.25*a.mass*D.G)a.sleep=false;a.push(N.x*T,N.y*T,N.z*T,A.x,A.y,A.z)}else pullPerson(r.a,N.x,N.y,N.z,T,h);
 if(b){if(b.sleep&&T>.25*b.mass*D.G)b.sleep=false;b.push(-N.x*T,-N.y*T,-N.z*T,B.x,B.y,B.z)}else pullPerson(r.b,-N.x,-N.y,-N.z,T,h)};

/* ---------- drawing: every rope shares two instanced meshes ---------- */
const MAX=700,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),S=new THREE.Vector3(),P0=new THREE.Vector3(),P1=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1),F={};
const linkGeometry=()=>{const g=[],v=[],n=[];for(const[x,z,w,l]of[[-.045,0,.028,.19],[.045,0,.028,.19],[0,-.085,.09,.028],[0,.085,.09,.028]]){const b=new THREE.BoxGeometry(w,.032,l).toNonIndexed();b.translate(x,0,z);v.push(...b.attributes.position.array);n.push(...b.attributes.normal.array)}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(v,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));return o};
let chain,cord;
const curve=(r,t,out)=>{                           // point t (0..1) along the drawn line
 const d=P0.distanceTo(P1);out.lerpVectors(P0,P1,t);let sag=Math.sqrt(Math.max(0,.375*d*(r.length-d)));if(!r.gone)sag=Math.min(sag+.004*d,4);else sag=0;out.y-=sag*4*t*(1-t);
 if(r.gone){const f=Math.min(1,r.gone*1.6),pull=r.snapped?.35*f:0,side=t<.5?0:1;           // each half drops and recoils toward its own end
  out.lerp(side?P1:P0,pull);out.y-=4.9*r.gone*r.gone*(1-Math.abs(2*t-1)*.6)*3}
 D.ground.sample(out.x,out.z,F);if(out.y<F.y+.03)out.y=F.y+.03;return out};
const U=new THREE.Vector3(),W=new THREE.Vector3();
const draw=()=>{let nc=0,nl=0;for(const r of D.ropes){if(r.hidden)continue;if(r.gone){P0.copy(r.pa);P1.copy(r.pb)}else D.ropeEnds(r,P0,P1);
  const L=Math.max(.3,r.gone?P0.distanceTo(P1):Math.min(r.length,P0.distanceTo(P1)*2)),isC=r.style==='chain',n=Math.max(2,Math.min(isC?110:28,Math.ceil(L/(isC?.155:.5))));curve(r,0,U);
  for(let i=0;i<n;i++){curve(r,(i+1)/n,W);S.subVectors(W,U);const l=S.length()||1e-3;Q.setFromUnitVectors(Z,S.divideScalar(l));
   if(isC){if(i%2)Q.multiply(Q2.setFromAxisAngle(Z,Math.PI/2));if(nc<MAX)chain.setMatrixAt(nc++,M.compose(P0A.addVectors(U,W).multiplyScalar(.5),Q,S.set(1,1,Math.max(.6,l/.155))))}
   else if(nl<MAX)cord.setMatrixAt(nl++,M.compose(P0A.addVectors(U,W).multiplyScalar(.5),Q,S.set(1,1,l*1.04)));U.copy(W)}}
 chain.count=nc;cord.count=nl;chain.instanceMatrix.needsUpdate=cord.instanceMatrix.needsUpdate=true;chain.visible=nc>0;cord.visible=nl>0};
const P0A=new THREE.Vector3();

D.mod({name:'rope',order:36,
 init(){if(!D.scene)return;chain=new THREE.InstancedMesh(linkGeometry(),new THREE.MeshStandardMaterial({color:0x4a4641,roughness:.55,metalness:.45}),MAX);
  cord=new THREE.InstancedMesh(new THREE.CylinderGeometry(.028,.028,1,5).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0xf26a1b,roughness:.9}),MAX);
  for(const m of[chain,cord]){m.frustumCulled=false;m.count=0;m.castShadow=true;D.scene.add(m)}},
 reset(){D.ropes.length=0},
 sub(h){for(const r of D.ropes)if(!r.gone)solve(r,h)},
 post(dt){for(let i=D.ropes.length-1;i>=0;i--){const r=D.ropes[i];if(r.pullTick!==undefined&&D.tick>r.pullTick+3){r.rate=0;r.pullTick=undefined}   // the crew let go of it
  if(r.gone){r.gone+=dt;if(r.gone>1.4)D.ropes.splice(i,1);continue}
  for(const o of[r.a,r.b]){const b=bodyOf(o);if(b&&!D.bodies.includes(b)){r.cut();break}}}},
 frame(){if(chain)draw()}});
}
