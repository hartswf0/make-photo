/* UPBACK D-DAY core. Owner: conductor. The shared contract lives here.
   Metres, kilograms, seconds, newtons. Y up. Land is -z, sea is +z, x runs along the shore.
   No Date.now, performance.now or Math.random inside simulation code. */
'use strict';
const D=window.D={
 DT:1/60, SUBS:4, G:9.81, RHO:1025,
 time:0, tick:0, paused:false,
 mods:[], bodies:[], entities:[], q:new URLSearchParams(location.search)
};
/* ---------- seeded randomness ---------- */
D.seed=(+D.q.get('seed')||71093)>>>0;
D.makeRng=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
D.rnd=D.makeRng(D.seed);
/* ---------- small maths ---------- */
D.clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
D.mix=(a,b,t)=>a+(b-a)*t;
D.sm=(a,b,x)=>{x=D.clamp((x-a)/(b-a));return x*x*(3-2*x)};
D.damp=(a,b,rate,dt)=>b+(a-b)*Math.exp(-rate*dt);
D.wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* ---------- events ---------- */
D.events={on:{},listen(t,f){(this.on[t]=this.on[t]||[]).push(f)},emit(t,e={}){for(const f of this.on[t]||[])f(e,t);for(const f of this.on['*']||[])f(e,t)}};
/* ---------- rigid body. pos is the centre of mass. Local +Z is forward (bow, bonnet), +X is port/left, +Y up. ---------- */
let nextId=1;
D.Body=class{
 constructor(o={}){
  this.id=nextId++;this.name=o.name||'body';this.kind=o.kind||'body';
  this.pos=new THREE.Vector3().copy(o.pos||{x:0,y:0,z:0});this.quat=new THREE.Quaternion();if(o.yaw)this.quat.setFromAxisAngle(new THREE.Vector3(0,1,0),o.yaw);
  this.vel=new THREE.Vector3();this.ang=new THREE.Vector3();         // world frame
  this.F=new THREE.Vector3();this.T=new THREE.Vector3();             // held for a whole 1/60 step
  this.f=new THREE.Vector3();this.t=new THREE.Vector3();             // cleared every substep
  this.setMass(o.mass||100,o.size||{x:1,y:1,z:1});
  this.fixed=!!o.fixed;this.sleep=false;this.gravity=true;
  this.spheres=o.spheres||[];        // collision: [{x,y,z,r}] in local space
  this.walls=o.walls||[];            // local vertical walls people and vehicles cannot cross: [{x1,z1,x2,z2,y0,y1}]
  this.rot=new THREE.Matrix3();this.sync();
 }
 setMass(m,s){this.mass=m;this.size={...s};this.inertia=new THREE.Vector3(m*(s.y*s.y+s.z*s.z)/12,m*(s.x*s.x+s.z*s.z)/12,m*(s.x*s.x+s.y*s.y)/12)}
 sync(){const q=this.quat,e=this.rot.elements,x=q.x,y=q.y,z=q.z,w=q.w;
  e[0]=1-2*(y*y+z*z);e[1]=2*(x*y+z*w);e[2]=2*(x*z-y*w);e[3]=2*(x*y-z*w);e[4]=1-2*(x*x+z*z);e[5]=2*(y*z+x*w);e[6]=2*(x*z+y*w);e[7]=2*(y*z-x*w);e[8]=1-2*(x*x+y*y)}
 toWorld(l,o=new THREE.Vector3()){return o.copy(l).applyMatrix3(this.rot).add(this.pos)}
 dirWorld(l,o=new THREE.Vector3()){return o.copy(l).applyMatrix3(this.rot)}
 toLocal(p,o=new THREE.Vector3()){const e=this.rot.elements,x=p.x-this.pos.x,y=p.y-this.pos.y,z=p.z-this.pos.z;return o.set(e[0]*x+e[1]*y+e[2]*z,e[3]*x+e[4]*y+e[5]*z,e[6]*x+e[7]*y+e[8]*z)}
 dirLocal(d,o=new THREE.Vector3()){const e=this.rot.elements,x=d.x,y=d.y,z=d.z;return o.set(e[0]*x+e[1]*y+e[2]*z,e[3]*x+e[4]*y+e[5]*z,e[6]*x+e[7]*y+e[8]*z)}
 velAt(p,o=new THREE.Vector3()){const x=p.x-this.pos.x,y=p.y-this.pos.y,z=p.z-this.pos.z,a=this.ang,v=this.vel;return o.set(v.x+a.y*z-a.z*y,v.y+a.z*x-a.x*z,v.z+a.x*y-a.y*x)}
 /* Force in newtons at a world point. Inside sub() it lasts one substep, inside step() it lasts the whole step. */
 push(fx,fy,fz,px=this.pos.x,py=this.pos.y,pz=this.pos.z){
  const F=D.inSub?this.f:this.F,T=D.inSub?this.t:this.T,x=px-this.pos.x,y=py-this.pos.y,z=pz-this.pos.z;
  F.x+=fx;F.y+=fy;F.z+=fz;T.x+=y*fz-z*fy;T.y+=z*fx-x*fz;T.z+=x*fy-y*fx}
 impulse(jx,jy,jz,px=this.pos.x,py=this.pos.y,pz=this.pos.z){
  if(this.fixed)return;const x=px-this.pos.x,y=py-this.pos.y,z=pz-this.pos.z;
  this.vel.x+=jx/this.mass;this.vel.y+=jy/this.mass;this.vel.z+=jz/this.mass;
  _t.set(y*jz-z*jy,z*jx-x*jz,x*jy-y*jx);this.invI(_t);this.ang.add(_t)}
 invI(v){const l=this.dirLocal(v,_u);l.x/=this.inertia.x;l.y/=this.inertia.y;l.z/=this.inertia.z;return this.dirWorld(l,v)}
 /* effective inverse mass along unit n at world point p */
 invMassAt(p,n){if(this.fixed)return 0;_r.copy(p).sub(this.pos);_t.crossVectors(_r,n);this.invI(_t);_t.cross(_r);return 1/this.mass+_t.dot(n)}
 integrate(dt){
  if(this.fixed||this.sleep){this.vel.set(0,0,0);this.ang.set(0,0,0);return}
  const m=this.mass;this.vel.x+=dt*(this.F.x+this.f.x)/m;this.vel.y+=dt*((this.F.y+this.f.y)/m-(this.gravity?D.G:0));this.vel.z+=dt*(this.F.z+this.f.z)/m;
  _t.copy(this.T).add(this.t);this.invI(_t);this.ang.addScaledVector(_t,dt);
  const w=this.ang.length();if(w>12)this.ang.multiplyScalar(12/w);const v=this.vel.length();if(v>40)this.vel.multiplyScalar(40/v);
  this.pos.addScaledVector(this.vel,dt);
  const q=this.quat,a=this.ang,h=.5*dt,x=q.x,y=q.y,z=q.z,W=q.w;
  q.x+=h*(a.x*W+a.y*z-a.z*y);q.y+=h*(a.y*W+a.z*x-a.x*z);q.z+=h*(a.z*W+a.x*y-a.y*x);q.w-=h*(a.x*x+a.y*y+a.z*z);q.normalize();this.sync()}
 get yaw(){const e=this.rot.elements;return Math.atan2(e[6],e[8])}
};
const _t=new THREE.Vector3(),_u=new THREE.Vector3(),_r=new THREE.Vector3(),_a=new THREE.Vector3(),_b=new THREE.Vector3(),_n=new THREE.Vector3(),_v=new THREE.Vector3(),_w=new THREE.Vector3();
D.addBody=b=>{D.bodies.push(b);return b};
D.removeBody=b=>{const i=D.bodies.indexOf(b);if(i>=0)D.bodies.splice(i,1);D.sea?.solid?.(b.id,null)};
/* ---------- moving floors. A provider returns the highest surface at (x,z) not above yMax, or null. ---------- */
D.deck={list:[],add(f){this.list.push(f)},
 at(x,z,yMax=1e9){let best=null;for(const f of this.list){const h=f(x,z,yMax);if(h&&(!best||h.y>best.y))best=h}return best}}; // {id,body,y,vx,vy,vz,nx,ny,nz}
/* what a foot or wheel stands on: the higher of sand and deck */
D.floor=(x,z,yMax)=>{const g=D.ground.sample(x,z),d=D.deck.at(x,z,yMax);return d&&d.y>g.y?{...d,friction:.75,wet:.3,deck:true}:{...g,body:null,vx:0,vy:0,vz:0,deck:false}};
/* push a circle out of every body wall. p is {x,y,z}; returns the wall's body or null */
D.hitWalls=(p,r,skip)=>{let hit=null;for(const b of D.bodies){if(!b.walls.length||b===skip)continue;if(Math.abs(p.x-b.pos.x)>14||Math.abs(p.z-b.pos.z)>14)continue;
  b.toLocal(p,_a);for(const w of b.walls){if(_a.y<w.y0-.3||_a.y>w.y1)continue;const dx=w.x2-w.x1,dz=w.z2-w.z1,t=D.clamp(((_a.x-w.x1)*dx+(_a.z-w.z1)*dz)/(dx*dx+dz*dz)),ex=_a.x-w.x1-t*dx,ez=_a.z-w.z1-t*dz,d=Math.hypot(ex,ez);
   if(d<r&&d>1e-6){_a.x+=ex/d*(r-d);_a.z+=ez/d*(r-d);hit=b}}
  if(hit===b){b.toWorld(_a,_b);p.x=_b.x;p.z=_b.z}}return hit};
/* ---------- contact of local points with sand: implicit-ish spring plus Coulomb friction. Call from sub(). ----------
   Returns the total normal force. cb(worldPoint,depth,normalForce,slipSpeed) is optional. */
D.contactGround=(b,pts,{mu=.5,k=0,floor=false,cb=null}={})=>{let N=0;const dt=D.DT/D.SUBS,n=pts.length;k=k||b.mass*D.G/(.03*Math.max(1,n/3));const c=2*Math.sqrt(k*b.mass/n)*.6;
 for(const l of pts){b.toWorld(l,_a);const s=floor?D.floor(_a.x,_a.z,_a.y+.4):D.ground.sample(_a.x,_a.z);if(s.body===b)continue;const d=s.y-_a.y;if(d<=0)continue;
  b.velAt(_a,_v);if(s.body)_v.x-=s.vx,_v.y-=s.vy,_v.z-=s.vz;const vn=_v.x*s.nx+_v.y*s.ny+_v.z*s.nz;const fn=Math.max(0,Math.min(k*Math.min(d,.25)-c*vn,b.mass*60));if(!fn)continue;N+=fn;
  _v.x-=vn*s.nx;_v.y-=vn*s.ny;_v.z-=vn*s.nz;const sp=_v.length();let ff=0;if(sp>1e-5){_n.copy(_v).divideScalar(sp);const im=b.invMassAt(_a,_n);ff=Math.min(mu*(s.friction??1)*fn,.6*sp/(im*dt)/Math.max(1,n*.5))/sp}
  const fx=s.nx*fn-_v.x*ff,fy=s.ny*fn-_v.y*ff,fz=s.nz*fn-_v.z*ff;b.push(fx,fy,fz,_a.x,_a.y,_a.z);if(s.body)s.body.push(-fx,-fy,-fz,_a.x,_a.y,_a.z);cb&&cb(_a,d,fn,sp)}
 return N};
/* ---------- body against body: sphere sets ---------- */
D.collide=()=>{const B=D.bodies;for(let i=0;i<B.length;i++){const a=B[i];if(!a.spheres.length)continue;for(let j=i+1;j<B.length;j++){const b=B[j];if(!b.spheres.length||(a.fixed||a.sleep)&&(b.fixed||b.sleep)||a.ghost===b||b.ghost===a)continue;
  const R=(a.reach??=Math.max(...a.spheres.map(s=>Math.hypot(s.x,s.y,s.z)+s.r)))+(b.reach??=Math.max(...b.spheres.map(s=>Math.hypot(s.x,s.y,s.z)+s.r)));if(a.pos.distanceToSquared(b.pos)>R*R)continue;
  for(const s of a.spheres){a.toWorld(s,_a);for(const t of b.spheres){b.toWorld(t,_b);_n.copy(_b).sub(_a);const d=_n.length(),o=s.r+t.r-d;if(o<=0||d<1e-6)continue;_n.divideScalar(d);_r.copy(_a).addScaledVector(_n,s.r-o/2);const p={x:_r.x,y:_r.y,z:_r.z};
   a.velAt(p,_v);b.velAt(p,_w);_v.sub(_w);const vn=_v.dot(_n),nx=_n.x,ny=_n.y,nz=_n.z,im=a.invMassAt(p,_n)+b.invMassAt(p,_n);if(!im)continue;
   const j=Math.max(0,(vn*(vn>1?1.15:1)+Math.min(1.2,o*8))/im);if(!j)continue;if(j*im>.5||!a.sleep)b.sleep=false;if(j*im>.5||!b.sleep)a.sleep=false;
   const tx=_v.x-vn*nx,ty=_v.y-vn*ny,tz=_v.z-vn*nz,ts=Math.hypot(tx,ty,tz),fj=ts>1e-4?Math.min(.4*j,ts/im*.5)/ts:0;
   const jx=nx*j+tx*fj,jy=ny*j+ty*fj,jz=nz*j+tz*fj;a.impulse(-jx,-jy,-jz,p.x,p.y,p.z);b.impulse(jx,jy,jz,p.x,p.y,p.z);
   if(vn>.7)D.events.emit('hit',{pos:p,impulse:j,a,b,materialA:a.material||'iron',materialB:b.material||'iron'})}}}}};
/* ---------- player control. helm.js writes ctl, the active entity reads it. ----------
   An entity: {id,kind:'craft'|'beast'|'person'|'animal',name,body|null,pos,control(ctl,dt),verbs()->[{key:'a'|'b'|'c',label,icon,on,hold,run(down)}],auto(dt),alive}
   When not active, auto(dt) runs instead of control(). */
D.ctl={steer:0,throttle:0};D.active=null;
D.addEntity=e=>{e.id??=nextId++;D.entities.push(e);return e};
D.select=e=>{if(e===D.active)return;const o=D.active;D.active=e;D.ctl.steer=D.ctl.throttle=0;D.events.emit('select',{entity:e,from:o})};
/* ---------- modules: {name,order,init(),reset(),step(dt),sub(dt),post(dt),frame(dt,time)} ---------- */
D.mod=m=>{D.mods.push(m);return m};
const call=(k,...a)=>{for(const m of D.mods)m[k]&&m[k](...a)};
D.init=()=>{D.mods.sort((a,b)=>(a.order||50)-(b.order||50));call('init')};
D.step=()=>{const dt=D.DT;for(const b of D.bodies){b.F.set(0,0,0);b.T.set(0,0,0)}
 D.inSub=false;for(const e of D.entities)if(e.alive!==false){if(e===D.active)e.control&&e.control(D.ctl,dt);else e.auto&&e.auto(dt)}
 call('step',dt);D.inSub=true;const h=dt/D.SUBS;for(let i=0;i<D.SUBS;i++){for(const b of D.bodies){b.f.set(0,0,0);b.t.set(0,0,0)}call('sub',h);for(const b of D.bodies)b.integrate(h);D.collide()}
 D.inSub=false;call('post',dt);D.time+=dt;D.tick++};
D.advance=s=>{for(let n=Math.round(s/D.DT);n>0;n--)D.step()};
let acc=0;D.frame=dt=>{if(!D.paused){acc=Math.min(acc+dt,.1);let n=0;while(acc>=D.DT&&n<4){D.step();acc-=D.DT;n++}if(n===4)acc=0}call('frame',dt,D.time)};
D.hash=()=>{let h=2166136261;const f=new Float32Array(1),u=new Uint32Array(f.buffer),add=x=>{f[0]=x;h=Math.imul(h^u[0],16777619)>>>0};for(const b of D.bodies){add(b.pos.x);add(b.pos.y);add(b.pos.z);add(b.quat.y)}add(D.time);if(D.sea?.field)for(let i=0;i<D.sea.field.h.length;i+=97)add(D.sea.field.h[i]);return h.toString(16)};
D.reset=()=>{D.bodies.length=0;D.entities.length=0;D.deck.list.length=0;D.active=null;D.time=0;D.tick=0;D.rnd=D.makeRng(D.seed);nextId=1;call('reset')};
