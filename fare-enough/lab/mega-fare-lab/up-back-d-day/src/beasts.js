/* beasts.js: the three yard machines. Owner: beasts.
   tusk  half-track wrecker with a crane and winch
   croc  pickup with a working jaw
   duck  floating contraption of drums and tyres
   Positions in SPEC are in the machine frame: origin on the ground under the middle of the machine, +Z ahead, +X left, +Y up.
   The rigid body's origin is the centre of mass, `off` in the machine frame. Picking something up moves `off`. */
D.beasts=[];
{
const Math=window.Math;                           // a local name: global lookups are slow inside the Node test harness
const V3=THREE.Vector3,G=D.G,clamp=D.clamp,hyp=Math.hypot;
const v=(x,y,z)=>({x,y,z});
/* ---------- the machines ----------
   wheels: [x,z,radius,unit]. units: steer 0/1, drive 0/1, turning mass at the tread, type. floats: [x,y,z,volume m3,height].
   intake: the engine drowns when this point stays under water, so intake.y is the wading depth. */
const SPEC={
 tusk:{name:'Tusk',mass:5200,com:v(0,.95,-.36),size:v(2.1,1.5,4.8),hw:1.12,front:2.75,back:2.55,hz:1.7,
  wheels:[[.88,1.65,.52,0],[-.88,1.65,.52,1],[.86,-.75,.34,2],[.86,-1.45,.34,2],[.86,-2.15,.34,2],[-.86,-.75,.34,3],[-.86,-1.45,.34,3],[-.86,-2.15,.34,3]],
  units:[{steer:1,drive:0,m:90,area:.2},{steer:1,drive:0,m:90,area:.2},{steer:0,drive:1,m:450,area:.62,track:1},{steer:0,drive:1,m:450,area:.62,track:1}],
  force:36000,power:95000,top:5.2,lock:.62,intake:v(.45,1.55,.5),float:[[.8,.5,1.65,.32,1],[-.8,.5,1.65,.32,1],[.8,.5,-1.4,.42,1],[-.8,.5,-1.4,.42,1],[0,1.05,1.2,.3,.7],[0,1.05,-.9,.3,.7]],
  dragF:2.4,dragS:4.6,paddle:300,bumpers:[[.72,.8,2.3,.38],[-.72,.8,2.3,.38],[.75,.8,-2.1,.38],[-.75,.8,-2.1,.38],[.75,.8,.2,.36],[-.75,.8,.2,.36]],
  spheres:[[.55,1,2,.58],[-.55,1,2,.58],[.55,1.1,.7,.6],[-.55,1.1,.7,.6],[.55,1.1,-.7,.6],[-.55,1.1,-.7,.6],[.55,1.05,-1.9,.58],[-.55,1.05,-1.9,.58]],
  hull:[[.9,.42,2.4],[-.9,.42,2.4],[1,.42,-2.4],[-1,.42,-2.4],[.75,2.35,.5],[-.75,2.35,.5],[1,1.5,-2.2],[-1,1.5,-2.2]],
  lamps:[[.72,1.15,2.32],[-.72,1.15,2.32],[.5,2.42,.95],[-.5,2.42,.95]]},
 croc:{name:'Croc',mass:3600,com:v(0,1,.05),size:v(2.0,1.4,4.3),hw:1.13,front:3.15,back:2.35,hz:1.35,
  wheels:[[.88,1.35,.62,0],[-.88,1.35,.62,1],[.88,-1.35,.62,2],[-.88,-1.35,.62,3]],
  units:[{steer:1,drive:1,m:130,area:.3},{steer:1,drive:1,m:130,area:.3},{steer:0,drive:1,m:130,area:.3},{steer:0,drive:1,m:130,area:.3}],
  force:25000,power:120000,top:8.5,lock:.58,intake:v(0,1.35,1),float:[[.88,.62,1.35,.52,1.24],[-.88,.62,1.35,.52,1.24],[.88,.62,-1.35,.52,1.24],[-.88,.62,-1.35,.52,1.24],[0,1.1,1.2,.3,.6],[0,1.1,-1.1,.45,.6]],
  dragF:2,dragS:4,paddle:500,bumpers:[[.75,.95,2.3,.36],[-.75,.95,2.3,.36],[.75,.9,-2,.36],[-.75,.9,-2,.36],[.77,.9,.2,.36],[-.77,.9,.2,.36]],
  spheres:[[.55,1.05,1.75,.55],[-.55,1.05,1.75,.55],[.55,1.15,.6,.58],[-.55,1.15,.6,.58],[.55,1.15,-.6,.58],[-.55,1.15,-.6,.58],[.55,1.1,-1.75,.55],[-.55,1.1,-1.75,.55],[0,1.05,2.6,.45]],
  hull:[[.8,.65,2.1],[-.8,.65,2.1],[.9,.65,-2.2],[-.9,.65,-2.2],[.7,2.2,-.4],[-.7,2.2,-.4],[.9,1.5,-2.2],[-.9,1.5,-2.2]],
  lamps:[[.8,1.32,1.85],[-.8,1.32,1.85],[.42,2.5,-.45],[-.42,2.5,-.45]]},
 duck:{name:'Duck',mass:2000,com:v(0,.88,-.05),size:v(2.0,1.2,3.8),hw:1.12,front:2.3,back:2.15,hz:1.2,
  wheels:[[.9,1.2,.5,0],[-.9,1.2,.5,1],[.9,-1.2,.5,2],[-.9,-1.2,.5,3]],
  units:[{steer:1,drive:1,m:90,area:.24},{steer:1,drive:1,m:90,area:.24},{steer:0,drive:1,m:90,area:.24},{steer:0,drive:1,m:90,area:.24}],
  force:10000,power:32000,top:4.6,lock:.6,intake:v(0,1.72,.15),float:[[.9,.5,1.2,.3,1],[-.9,.5,1.2,.3,1],[.9,.5,-1.2,.3,1],[-.9,.5,-1.2,.3,1],[.78,.72,.4,.3,.62],[-.78,.72,.4,.3,.62],[.78,.72,-.45,.3,.62],[-.78,.72,-.45,.3,.62],[0,.75,1.7,.42,.7],[0,.75,-1.6,.42,.7]],
  dragF:1.1,dragS:2.6,paddle:2700,bumpers:[[.72,.8,1.75,.38],[-.72,.8,1.75,.38],[.74,.8,-1.7,.38],[-.74,.8,-1.7,.38]],
  spheres:[[.5,.85,1.5,.6],[-.5,.85,1.5,.6],[.5,.85,.4,.6],[-.5,.85,.4,.6],[.5,.85,-.6,.6],[-.5,.85,-.6,.6],[.5,.85,-1.5,.6],[-.5,.85,-1.5,.6]],
  hull:[[.8,.42,1.9],[-.8,.42,1.9],[.8,.42,-1.9],[-.8,.42,-1.9],[.5,2,.5],[-.5,2,.5],[.9,1.05,-1.9],[-.9,1.05,-1.9]],
  lamps:[[.34,1.6,1.62],[-.34,1.6,1.62]]}};
D.beastSpec=SPEC;
const LIFT_MAX=1900,CLAMP=30000,CRUSH=180000;      // croc: heaviest load off the ground (kg), grip on heavier things (N), bite (N)

const _a=new V3(),_b=new V3(),_c=new V3(),_n=new V3(),_q=new THREE.Quaternion(),X=new V3(1,0,0),SEA={},GS={};
/* ---------- carrying: the carrier takes over the body's motion and mass. Used by croc, duck and the animals. ---------- */
D.takeBody=(b,holder)=>{if(b.held)return false;if(b.laid){b.laid=false;b.spheres=b.S.spheres;D.ground.cover(b.id,null)}
 if(b.root)b.root=null;if(b.S?.big)D.sea.solid(b.id,null);b._free={spheres:b.spheres,fixed:b.fixed,walls:b.walls};b.spheres=[];b.walls=[];b.reach=null;b.fixed=true;b.held=holder;return true};
D.releaseBody=(b,vel)=>{const f=b._free;if(f){b.spheres=f.spheres;b.fixed=f.fixed;b.walls=f.walls;b._free=null}b.reach=null;b.held=null;b.sleep=false;b.still=0;if(vel)b.vel.copy(vel);b.ang.set(0,0,0)};
/* the craft whose hull surrounds a point. Inside a hull the sea outside does not count. */
D.inHull=(x,y,z)=>{for(const c of D.crafts){if(c.sunk)continue;const b=c.body,dx=x-b.pos.x,dz=z-b.pos.z;if(dx*dx+dz*dz>b.size.z*b.size.z*.3)continue;b.toLocal(_a.set(x,y,z),_b);if(Math.abs(_b.x)<b.size.x*.5&&Math.abs(_b.z)<b.size.z*.48)return c}return null};
/* D.floor without the garbage: same rule (the higher of sand and deck), written into o. Machines never stand on themselves. */
const floorAt=(x,z,top,o,self)=>{D.ground.sample(x,z,o);o.body=null;o.vx=o.vy=o.vz=0;o.deck=false;for(const fn of D.deck.list){if(self&&fn.owner===self)continue;const d=fn(x,z,top);if(d&&d.y>o.y&&d.body!==self){o.y=d.y;o.nx=d.nx;o.ny=d.ny;o.nz=d.nz;o.vx=d.vx;o.vy=d.vy;o.vz=d.vz;o.body=d.body;o.friction=.75;o.wet=.3;o.deck=true}}return o};
const FA={},FB={};
const waterAt=(x,y,z,o)=>{D.sea.sample(x,z,o);return o};
/* gap between a point and a body's collision surface */
const gapTo=(b,p)=>{const S=b._free?b._free.spheres:b.spheres.length?b.spheres:b.S?.spheres||[];if(!S.length)return Math.max(0,b.pos.distanceTo(p)-Math.min(b.size.x,b.size.z)*.5);let m=1e9;for(const s of S){b.toWorld(s,_c);const d=_c.distanceTo(p)-s.r;if(d<m)m=d}return m};
const radiusOf=b=>b._rad??=b.spheres.length?Math.max(...b.spheres.map(s=>hyp(s.x,s.z)+s.r)):hyp(b.size.x,b.size.z)/2;

class Beast{
 constructor(kind,o){
  const s=this.spec=SPEC[kind];this.kind='beast';this.type=kind;this.name=o.name||s.name;this.alive=true;
  this.dry=s.mass;this.off=new V3().copy(s.com);this.loads=[];this.order=null;this.wait=false;
  const x=o.x||0,z=o.z||0,f=D.floor(x,z,o.y!==undefined?o.y+.5:1e9),y=o.y!==undefined?Math.max(o.y,f.y>o.y+.5?o.y:f.y):f.y;
  this.body=D.addBody(new D.Body({name:this.name,kind:'beast',mass:s.mass,size:s.size,pos:v(x,y+s.com.y,z),yaw:o.yaw===undefined?Math.PI:o.yaw}));
  const b=this.body;{ // stand it along the slope it is put on, or the uphill springs start out crushed and throw it
   const F=b.rot.elements,h=(X_,Z_)=>D.floor(x+F[0]*X_+F[6]*Z_,z+F[2]*X_+F[8]*Z_,y+1).y,zf=h(0,1.4),zb=h(0,-1.4),xl=h(.9,0),xr=h(-.9,0),P=Math.atan2(zf-zb,2.8),R=Math.atan2(xl-xr,1.8);
   if(Math.abs(P)<.5&&Math.abs(R)<.5){b.quat.multiply(_q.setFromEuler(new THREE.Euler(-P,0,R)));b.sync();_a.set(0,s.com.y,0);b.dirWorld(_a,_b);b.pos.set(x+_b.x,(zf+zb+xl+xr)/4+_b.y,z+_b.z)}}
  b.beast=this;b.material='iron';b.stand=this.stand=s.com.y;this.pos=b.pos;
  // spring rates from the load each wheel carries at rest, so the machine sits level at its drawn height
  const zs=s.wheels.map(w=>w[1]),zf=Math.max(...zs),rear=zs.filter(z=>z!==zf),zr=rear.reduce((a,b)=>a+b)/rear.length,nf=zs.length-rear.length,share=(s.com.z-zr)/(zf-zr),hz=s.hz*2*Math.PI;
  this.wheels=s.wheels.map(([x,z,r,u])=>{const N0=s.mass*G*(z===zf?share/nf:(1-share)/rear.length);return{x,y:r,z,r,u,N0,k:N0/G*hz*hz,c:N0/G*hz*1.1,x0:G/hz/hz,kb:14*N0,cb:.5*N0,N:0,comp:G/hz/hz,dl:0,ds:0,slip:0,ok:false,body:null,rx:0,ry:0,rz:0,qx:0,qy:0,qz:0,nx:0,ny:1,nz:0,vx:0,vy:0,vz:0,mu:.7,rr:.02,sink:0,deck:false}});
  this.units=s.units.map(u=>({...u,u:0,turn:0,goal:0,brake:0,N:0}));
  this.units.forEach((u,i)=>u.w=this.wheels.find(w=>w.u===i));this.drivers=this.units.filter(u=>u.drive).length;
  this.thr=0;this.steerIn=0;this.st=0;this.speed=0;this.rpm=0;this.load=0;this.wheelslip=0;this.airborne=false;
  this.wetT=0;this.dryT=9;this.drowned=false;this.afloat=0;this.depth=0;this.stuckT=0;this.stuck=false;this.tipT=0;this.toppled=false;this.roll=0;this.craft=null;this.belly=false;
  this.lights=[];this.lamps=s.lamps.map(l=>v(...l));this.parts={jaw:kind==='croc',winch:kind==='tusk'};
  this.ai={t:0,back:0,phase:'',job:null,dodge:0,craftOff:null};this.tick=D.beasts.length;
  if(kind==='tusk'){this.boom=.75;this.boomLock=null;this.rope=null;this.pull=50000;this.spade=0}
  if(kind==='croc'){this.jaw=.25;this.jawGoal=.25;this.lift=0;this.liftGoal=0;this.bite=null;this.hold=null;this.clamp=null;this.crushT=0}
  if(kind==='duck'){const d=(X_,Z_,yMax)=>this.deckAt(X_,Z_,yMax);d.owner=this.body;D.deck.add(d)}
  this.settle();if(D.scene)this.mesh=drawBeast(this)}
 get yaw(){return this.body.yaw}
 setDry(m){this.dry=m;this.settle()}               // change the machine's own mass, keeping what it carries
 /* mass, centre of mass and inertia of machine plus loads. Moves the body origin to the new centre without moving the machine. */
 settle(){const b=this.body,s=this.spec,o=this.off;let M=this.dry,x=s.com.x*M,y=s.com.y*M,z=s.com.z*M;for(const l of this.loads){const m=l.body.mass;M+=m;x+=l.p.x*m;y+=l.p.y*m;z+=l.p.z*m}
  x/=M;y/=M;z/=M;_a.set(x-o.x,y-o.y,z-o.z);b.dirWorld(_a,_b);b.pos.add(_b);_c.crossVectors(b.ang,_b);b.vel.add(_c);const ox=x-o.x,oy=y-o.y,oz=z-o.z;o.set(x,y,z);
  b.setMass(this.dry,s.size);const I=b.inertia,add=(m,p)=>{const X=p.x-x,Y=p.y-y,Z=p.z-z;I.x+=m*(Y*Y+Z*Z);I.y+=m*(X*X+Z*Z);I.z+=m*(X*X+Y*Y)};add(this.dry,s.com);for(const l of this.loads){add(l.body.mass,l.p);I.x+=l.body.inertia.x;I.y+=l.body.inertia.y;I.z+=l.body.inertia.z}b.mass=M;
  b.spheres=s.spheres.map(q=>({x:q[0]-x,y:q[1]-y,z:q[2]-z,r:q[3]}));for(const l of this.loads)for(const q of l.body._free?.spheres||[]){_a.copy(q).applyQuaternion(l.q);b.spheres.push({x:_a.x+l.p.x-x,y:_a.y+l.p.y-y,z:_a.z+l.p.z-z,r:q.r})}b.reach=null;
  this.hullPts=s.hull.map(q=>v(q[0]-x,q[1]-y,q[2]-z));for(const w of this.wheels){w.lx=w.x-x;w.ly=w.y-y;w.lz=w.z-z}b.lamps=this.lamps.map(l=>v(l.x-x,l.y-y,l.z-z));this.beams=b.lamps.slice(0,2);D.bitsMoved?.(this,ox,oy,oz)}
 at(p,o){_a.set(p.x-this.off.x,p.y-this.off.y,p.z-this.off.z);return this.body.toWorld(_a,o)}       // machine frame to world
 from(p,o){this.body.toLocal(p,o);return o.add(this.off)}
 take(b,p){if(b.mass>LIFT_MAX||!D.takeBody(b,this))return null;const m=this.body.mass/(this.body.mass+b.mass);this.body.vel.multiplyScalar(m);
  const l={body:b,p:new V3(),q:this.body.quat.clone().invert().multiply(b.quat)};this.from(b.pos,l.p);if(p)l.goal=new V3().copy(p);this.loads.push(l);this.settle();return l}
 give(b,vx=0,vy=0,vz=0){const i=this.loads.findIndex(l=>l.body===b);if(i<0)return;this.carryLoads();this.loads.splice(i,1);this.body.velAt(b.pos,_n);D.releaseBody(b,_n);b.vel.x+=vx;b.vel.y+=vy;b.vel.z+=vz;this.settle()}
 carryLoads(){const b=this.body;for(const l of this.loads){this.at(l.p,l.body.pos);l.body.quat.copy(b.quat).multiply(l.q);b.velAt(l.body.pos,l.body.vel);l.body.sync()}}
 toWorldLamp(i,o){return this.body.toWorld(this.body.lamps[i],o)}

 /* ---------- driving ---------- */
 control(c,dt){this.thr=c.throttle;this.steerIn=c.steer;this.ai.phase='';this.ai.job=null}
 auto(dt){think(this,dt)}
 verbs(){return VERBS[this.type](this)}
 step(dt){
  const b=this.body,s=this.spec,e=b.rot.elements,fx=e[6],fy=e[7],fz=e[8],up=e[4],ws=this.wheels;this.tick++;
  // steering slows with speed so a phone thumb cannot roll the machine
  this.st=D.damp(this.st,this.steerIn*s.lock/(1+Math.abs(this.speed)*.1),7,dt);
  const ss=Math.sin(this.st),cs=Math.cos(this.st),us=this.units;for(const u of us){u.fx=u.steer?-ss:0;u.fz=u.steer?cs:1;u.N=0}
  const going=this.speed>.05?1:this.speed<-.05?-1:this.thr>=0?1:-1;let ground=null,touch=0,vs=0,belly=up<.82,N=0;
  for(const w of ws){ // look at the floor once per step under the hub and once ahead, where the tread meets a kerb first
   const px=b.pos.x+e[0]*w.lx+e[3]*w.ly+e[6]*w.lz,py=b.pos.y+e[1]*w.lx+e[4]*w.ly+e[7]*w.lz,pz=b.pos.z+e[2]*w.lx+e[5]*w.ly+e[8]*w.lz,top=py+w.r*.6;
   const f=floorAt(px,pz,top,FA,b),a=w.r*.6*going,g=floorAt(px+fx*a,pz+fz*a,top,FB,b);
   w.qx=px;w.qz=pz;w.qy=f.y;w.nx=f.nx;w.ny=f.ny;w.nz=f.nz;const on=f.body||null;
   {const rise=g.y-w.r*.2-(f.y-(f.nx*fx+f.nz*fz)*a/f.ny*.8);if(rise>.03&&g.y<py)w.qy+=rise}
   w.body=on;w.deck=!!f.deck;w.vx=f.vx||0;w.vy=f.vy||0;w.vz=f.vz||0;const U=us[w.u];
   if(w.deck){w.mu=1.12*(f.friction??.75);w.rr=.015;w.sink=D.damp(w.sink,0,12,dt);if(on)ground=on}
   else{const pack=f.pack??.7,p=Math.max(w.N,w.N0*.3)/(U.track?U.area/3:U.area);let k=p*3e-6*Math.pow(1-pack,1.5);
    if(D.ground.press&&(this.tick+w.lx*9|0)%4===0&&(Math.abs(this.speed)>.1||w.press===undefined))w.press=D.ground.press(px,pz,.3,p)||0;
    if(w.press!==undefined)k=w.press;w.sink=D.damp(w.sink,Math.min(.2,k),6,dt);
    // rolling resistance grows with the root of the sink depth over the length of the footprint; a track spreads it along two metres
    w.rr=.02+.42*Math.sqrt(w.sink/(U.track?2.2:w.r*2));w.mu=clamp((U.track?.88:D.mix(.62,.76,pack))*(f.friction??1),.3,1.1)}
   if(w.off){w.mu=.22;w.rr=.45}   // a bare hub drags
   if(!D.ground.press)w.qy-=w.sink;w.ok=true;if(w.N>10){touch++;vs+=w.vx*fx+w.vz*fz}N+=w.N;U.N+=w.N;if(w.comp>w.x0+.2)belly=true;
   if(this.spade>.5&&U.track&&!w.deck)w.mu*=1.55}                                                        // the winch spade bites the sand behind the tracks
  this.lights=this.drowned?false:this.beams;
  this.belly=belly;this.airborne=!touch&&this.afloat<.1;this.craft=ground?.kind==='craft'?ground:null;this.grip=0;for(const w of ws)if(us[w.u].drive)this.grip+=w.mu*w.N;
  this.speed=b.vel.x*fx+b.vel.y*fy+b.vel.z*fz-(touch?vs/touch:0);
  this.water(dt);
  // engine
  const live=!this.drowned&&!this.toppled,ask=live?clamp(this.thr,-1,1):0;this.pw=Math.abs(ask)<.05?0:D.damp(this.pw||0,ask,11,dt);const thr=ask?Math.sign(ask)*Math.max(.06,Math.abs(this.pw)*(this.pw*ask>0)):0,   // the engine takes a quarter second to answer
   sp=this.speed,winching=this.rope&&!this.rope.gone&&this.rope.rate;let Nd=1,umax=0,slip=0;for(const u of us)if(u.drive)Nd+=u.N;
  const park=Math.abs(thr)<.05&&(Math.abs(sp)<.5||winching)&&this.afloat<.7,against=thr*sp<0&&Math.abs(sp)>.5;
  for(const u of us){const x=u.w.x;u.goal=0;u.brake=park?60000:against?u.N*.8:Math.abs(thr)<.05?u.N*.22+250:0;
   if(u.drive&&!against){const side=1+Math.sign(x)*this.steerIn*(u.track?.45:.12);u.goal=thr*s.force*(u.N+20)/Nd*side;u.power=s.power/2;umax=Math.max(umax,Math.abs(u.u))}
   if(u.drive&&live&&this.afloat>.7&&Math.abs(thr)<.05&&Math.abs(this.steerIn)>.2){u.goal=Math.sign(x)*this.steerIn*1500;u.power=s.power/2;u.brake=0}}   // afloat with no throttle, the sides paddle against each other
  for(const w of ws){if(w.slip>slip)slip=w.slip;w.slip=0}this.wheelslip=D.damp(this.wheelslip,clamp((slip-.3)/3),10,dt);
  const want=live?.2+.75*clamp(umax/s.top)+(winching?.35:0)+Math.abs(thr)*.08:0;this.rpm=D.damp(this.rpm,clamp(want),live?5:2,dt);
  this.load=D.damp(this.load,live?clamp(Math.max(Math.abs(thr)*(1-.6*clamp(Math.abs(sp)/s.top)),winching?this.rope.tension/this.rope.pull:0)):0,6,dt);
  if(this.wheelslip>.4&&this.tick%8===0&&Math.abs(thr)>.3){const w=ws[this.tick/8%ws.length|0];if(!w.deck&&w.N>200&&us[w.u].drive){D.ground.dig(w.qx,w.qz,w.r*.6,-.004);if(D.spray)D.spray.burst(w.qx,w.qy+.1,w.qz,-fx*2*thr,1.5,-fz*2*thr,2,.08)}}
  if(this.depth>.08&&Math.abs(sp)>1&&this.tick%6===0){const w=ws[this.tick/6%ws.length|0];D.spray&&D.spray.burst(w.qx,w.qy+this.depth,w.qz,b.vel.x*.5+e[0]*Math.sign(w.x)*1.2,1+Math.abs(sp)*.3,b.vel.z*.5+e[2]*Math.sign(w.x)*1.2,2,.12)}
  // stuck: asking to move and not moving
  if(Math.abs(thr)>.3&&Math.abs(sp)<.15&&!winching&&!this.craft)this.stuckT+=dt;else this.stuckT=Math.max(0,this.stuckT-dt*2);this.stuck=this.stuckT>4||this.drowned;
  // on its side: wait, then let the crew roll it back (verb) or, unattended, right itself
  if(up<.35){this.tipT+=dt;if(!this.toppled&&this.tipT>1){this.toppled=true;D.events.emit('topple',{pos:{...b.pos},impulse:b.mass,entity:this})}if(this.tipT>5&&D.active!==this)this.roll=1}else if(up>(this.roll?.97:.8)){this.tipT=0;this.toppled=false;this.roll=0}
  if(this.roll){let tx=-e[5],tz=e[3];const m=hyp(tx,tz);if(m<.05){tx=fx;tz=fz}else{tx/=m;tz/=m}      // axis that turns the machine's up toward the sky
   // turn at a rate that dies away as it comes upright, held just clear of the ground, so it is set down rather than thrown
   const I=(b.inertia.x+b.inertia.z)/2,w=clamp(Math.acos(clamp(up,-1,1))*1.3,.2,1.3),h=b.pos.y-D.ground.sample(b.pos.x,b.pos.z,FA).y-s.com.y;b.T.x+=clamp((tx*w-b.ang.x)*8,-9,9)*I;b.T.z+=clamp((tz*w-b.ang.z)*8,-9,9)*I;b.F.y+=b.mass*clamp(G+(.35-h)*6-b.vel.y*4,0,G*1.8);b.F.x-=b.vel.x*b.mass*2;b.F.z-=b.vel.z*b.mass*2}
  this.walls();this.nudge(dt);TOOLS[this.type](this,dt)}

 /* buoyancy, drag, engine drowning. The water gets every force back through D.sea.push. */
 water(dt){const b=this.body,s=this.spec,F=s.float,n=F.length,e=b.rot.elements;let vol=0,tot=0,dep=0;this.paddleWet=0;
  for(const f of F){const lx=f[0]-this.off.x,ly=f[1]-this.off.y,lz=f[2]-this.off.z,px=b.pos.x+e[0]*lx+e[3]*ly+e[6]*lz,py=b.pos.y+e[1]*lx+e[4]*ly+e[7]*lz,pz=b.pos.z+e[2]*lx+e[5]*ly+e[8]*lz;tot+=f[3];
   if(this.craft&&D.inHull(px,py,pz))continue;const w=waterAt(px,py,pz,SEA);if(w.depth>dep)dep=w.depth;const fr=clamp((w.eta-py)/f[4]+.5);if(fr<=0||w.depth<.02)continue;vol+=fr*f[3];
   b.velAt(_a.set(px,py,pz),_n);const rx=_n.x-(w.u||0),rz=_n.z-(w.w||0),al=rx*e[6]+rz*e[8],si=rx*e[0]+rz*e[2],lim=.4*b.mass/n/dt,hd=.5*D.RHO/n*fr;
   const da=-Math.min(hd*s.dragF*(Math.abs(al)+.25),lim)*al,ds=-Math.min(hd*s.dragS*(Math.abs(si)+.25),lim)*si,FX=da*e[6]+ds*e[0],FZ=da*e[8]+ds*e[2],lift=D.RHO*G*f[3]*fr,FY=lift-_n.y*Math.min(fr*f[3]*D.RHO*2.4,lim);
   b.push(FX,FY,FZ,px,py,pz);D.sea.push(px,pz,.6,-FX,-FY,-FZ)}
  this.depth=dep;this.afloat=clamp(vol*D.RHO/b.mass);
  // wheels as paddles: only the duck has real blades on them
  if(vol>.05&&!this.drowned)for(let i=0;i<this.units.length;i++){const u=this.units[i];if(!u.drive)continue;const w=u.w;const px=b.pos.x+e[0]*w.lx+e[3]*w.ly+e[6]*w.lz,py=b.pos.y+e[1]*w.lx+e[4]*w.ly+e[7]*w.lz,pz=b.pos.z+e[2]*w.lx+e[5]*w.ly+e[8]*w.lz;
    if(this.craft&&D.inHull(px,py,pz))continue;const q=waterAt(px,py,pz,SEA),im=clamp((q.eta-py)/w.r*.5+.5)*clamp(q.depth*4);if(im<=0||im>=1&&w.r<.4)continue;const nd=this.drivers;
    const sl=u.u-this.speed,side=1+Math.sign(w.x)*this.steerIn*.9,T=clamp(s.paddle/nd*im*side*clamp(sl*Math.abs(sl)/6,-1,1),-s.paddle,s.paddle),fx=e[0]*u.fx+e[6]*u.fz,fz=e[2]*u.fx+e[8]*u.fz;
    b.push(fx*T,0,fz*T,px,py,pz);D.sea.push(px,pz,.5,-fx*T,0,-fz*T);this.paddleWet+=im;u.wet=im}
  // the engine: intake under water for a third of a second stops it, four dry seconds bring it back
  this.at(s.intake,_n);const under=!(this.craft&&D.inHull(_n.x,_n.y,_n.z))&&waterAt(_n.x,_n.y,_n.z,SEA).eta>_n.y;
  if(under){this.wetT+=dt;this.dryT=0}else{this.dryT+=dt;this.wetT=Math.max(0,this.wetT-dt)}
  if(!this.drowned&&this.wetT>.35){this.drowned=true;D.events.emit('say',{entity:this,text:'Engine drowned'});D.events.emit('splash',{pos:{x:_n.x,y:_n.y,z:_n.z},impulse:900,size:.8})}
  if(this.drowned&&this.dryT>4){this.drowned=false;D.events.emit('say',{entity:this,text:'Running again'})}}

 /* craft sides, ramps and any other body wall: a contact impulse shared with the wall's owner */
 walls(){const b=this.body;let any=false;for(const o of D.bodies)if(o.walls.length&&o!==b&&Math.abs(o.pos.x-b.pos.x)<15&&Math.abs(o.pos.z-b.pos.z)<15){any=true;break}if(!any)return;for(const q of this.spec.bumpers){_c.set(q[0],q[1],q[2]);this.at(_c,_n);const p={x:_n.x,y:_n.y,z:_n.z},o=D.hitWalls(p,q[3],b);if(!o)continue;let nx=p.x-_n.x,nz=p.z-_n.z;const d=hyp(nx,nz);if(d<1e-5||d>1)continue;nx/=d;nz/=d;
   const P=v(_n.x-nx*(q[3]-d),_n.y,_n.z-nz*(q[3]-d));b.velAt(P,_a);o.velAt(P,_b);const vn=(_a.x-_b.x)*nx+(_a.z-_b.z)*nz,N=new V3(nx,0,nz),J=Math.max(0,(-vn+Math.min(1,d*5))/(b.invMassAt(P,N)+(o.sleep?0:o.invMassAt(P,N))));
   if(!J)continue;if(o.sleep&&J>o.mass*.15)o.sleep=false;   // a sleeping obstacle is a wall until the shove is worth moving it
   b.impulse(nx*J,0,nz*J,P.x,P.y,P.z);o.impulse(-nx*J,0,-nz*J,P.x,P.y,P.z);if(vn<-.7)D.events.emit('hit',{pos:P,impulse:J,a:b,b:o,materialA:'iron',materialB:o.material||'iron'})}}
 /* people and animals are moved aside, never hurt */
 nudge(dt){const s=this.spec,b=this.body,sp=this.speed,far=s.front+3,fa=clamp(sp*.6,0,1.6),ba=clamp(-sp*.6,0,1.6);for(const L of[D.people,D.animals])for(const p of L){const dx=p.pos.x-b.pos.x,dz=p.pos.z-b.pos.z;if(dx*dx+dz*dz>far*far)continue;
   this.from(_b.set(p.pos.x,p.pos.y+.3,p.pos.z),_n);const r=p.radius||.3,ax=s.hw+r-Math.abs(_n.x),az=_n.z>0?s.front+r-_n.z:s.back+r+_n.z;if(ax<=0||az<=-(_n.z>0?fa:ba)||_n.y>1.05||_n.y<-1)continue;
   // in the way of a moving machine: step out sideways, sooner the faster it comes. Touching a standing one: just be outside it.
   const inside=az>0,side=Math.abs(sp)>.25||ax<az,m=inside?Math.min(.12,3*dt+Math.abs(sp)*dt*1.5):2.2*dt;_a.set(side?(_n.x<0?-1:1)*Math.min(ax,m):0,0,side?0:Math.sign(_n.z)*Math.min(az,m));b.dirWorld(_a,_c);p.pos.x+=_c.x;p.pos.z+=_c.z;
   if(p.kind==='person'&&Math.abs(sp)>1&&!(p.nudgeT>D.time)){p.nudgeT=D.time+4;D.events.emit('say',{entity:p,text:'Mind out'})}}}

 /* one 1/240 s substep: springs, tread friction and wheel spin */
 sub(h){const b=this.body,e=b.rot.elements,us=this.units,ux=e[3],uy=e[4],uz=e[5];for(const u of us)u.react=0;
  for(const w of this.wheels){w.qy+=w.vy*h;w.N=0;if(!w.ok)continue;const un=ux*w.nx+uy*w.ny+uz*w.nz;if(un<.35){w.comp=0;continue}
   const rx=e[0]*w.lx+e[3]*w.ly+e[6]*w.lz,ry=e[1]*w.lx+e[4]*w.ly+e[7]*w.lz,rz=e[2]*w.lx+e[5]*w.ly+e[8]*w.lz,hd=((b.pos.x+rx-w.qx)*w.nx+(b.pos.y+ry-w.qy)*w.ny+(b.pos.z+rz-w.qz)*w.nz)/un,x=w.r+w.x0-hd;w.comp=x;
   if(x<=0){w.dl=w.ds=0;continue}
   const cx=rx-ux*hd,cy=ry-uy*hd,cz=rz-uz*hd,A=b.ang,vx=b.vel.x+A.y*cz-A.z*cy-w.vx,vy=b.vel.y+A.z*cx-A.x*cz-w.vy,vz=b.vel.z+A.x*cy-A.y*cx-w.vz,vn=vx*w.nx+vy*w.ny+vz*w.nz;
   let N=w.k*x-w.c*vn;if(x>w.x0+.16)N+=w.k*6*(x-w.x0-.16);N=clamp(N,0,this.body.mass*G*5);w.N=N;if(!N){w.dl=w.ds=0;continue}
   const u=us[w.u];let fx=e[0]*u.fx+e[6]*u.fz,fy=e[1]*u.fx+e[7]*u.fz,fz=e[2]*u.fx+e[8]*u.fz;const d=fx*w.nx+fy*w.ny+fz*w.nz;fx-=d*w.nx;fy-=d*w.ny;fz-=d*w.nz;const L=Math.sqrt(fx*fx+fy*fy+fz*fz)||1;fx/=L;fy/=L;fz/=L;
   const sx=w.ny*fz-w.nz*fy,sy=w.nz*fx-w.nx*fz,sz=w.nx*fy-w.ny*fx,vl=vx*fx+vy*fy+vz*fz-u.u,vs=vx*sx+vy*sy+vz*sz;
   // tread as a bristle: it stores deflection, so a parked machine holds on a slope without creeping
   w.dl+=vl*h;w.ds+=vs*h;let fl=-w.kb*w.dl-w.cb*vl,fs=-w.kb*w.ds-w.cb*vs;const lim=N*w.mu*(Math.abs(vl)>1?.88:1),m=Math.sqrt(fl*fl+fs*fs);if(m>lim){const k=lim/m;fl*=k;fs*=k;w.dl=-fl/w.kb;w.ds=-fs/w.kb;const sl=hyp(vl,vs);if(sl>w.slip)w.slip=sl}
   u.react-=fl;u.rr=w.rr;const FX=w.nx*N+fx*fl+sx*fs,FY=w.ny*N+fy*fl+sy*fs,FZ=w.nz*N+fz*fl+sz*fs,PX=b.pos.x+cx,PY=b.pos.y+cy,PZ=b.pos.z+cz;
   b.push(FX,FY,FZ,PX,PY,PZ);if(w.body)w.body.push(-FX,-FY,-FZ,PX,PY,PZ)}
  const top=this.spec.top;for(const u of us){let F=u.goal||0;const a=Math.abs(u.u);if(F){const c=u.power/Math.max(a,.5);F=clamp(F,-c,c)}const paddle=u.wet?u.wet*250*u.u*a*.1:0;
   u.u+=(F+u.react-paddle)/u.m*h;const hold=(u.brake+(u.rr||0)*u.N)*h/u.m;u.u-=clamp(u.u,-hold,hold);u.u=clamp(u.u,-top,top);u.turn+=u.u*h}
  if(this.belly)D.contactGround(b,this.hullPts,{mu:.45,floor:true});
  if(this.clamp)clampForce(this,h)}
 post(dt){this.carryLoads()}

 /* duck: a plank deck at the back that people and cargo can ride on */
 deckAt(x,z,yMax){const b=this.body,dx=x-b.pos.x,dz=z-b.pos.z;if(dx*dx+dz*dz>5||b.rot.elements[4]<.6)return null;this.from(_a.set(x,b.pos.y,z),_n);if(Math.abs(_n.x)>.85||_n.z<-1.95||_n.z>-.1)return null;_n.y=1.08;const p=this.at(_n,new V3());if(p.y>yMax)return null;const w=b.velAt(p),n=b.rot.elements;return{id:b.id,body:b,y:p.y,vx:w.x,vy:w.y,vz:w.z,nx:n[3],ny:n[4],nz:n[5]}}
}

/* ---------- tools ---------- */
const TUSK_PIVOT=v(0,1.5,-.95),boomTip=(m,o)=>{const a=D.mix(-.1,.98,m.boom);return o.set(0,TUSK_PIVOT.y+Math.sin(a)*2.15,TUSK_PIVOT.z-Math.cos(a)*2.15)};
const hookable=m=>{ // what the crane can reach: grounded craft and stuck machines first, then loose things
 const t=m.at(boomTip(m,_n),new V3());let best=null,bs=1e9;const look=(b,d,w)=>{const s=d*w;if(s<bs){bs=s;best=b}};
 for(const b of D.bodies){if(b===m.body||b.held||b.fixed&&!D.obstacles.includes(b)||!['craft','beast','cargo','obstacle','wreck'].includes(b.kind)&&!D.obstacles.includes(b))continue;const d=Math.max(0,b.pos.distanceTo(t)-(b.kind==='craft'?b.size.z*.45:radiusOf(b)));if(d>12)continue;
  if(b.kind==='craft'&&m.craft===b)continue;const c=b.kind==='craft'&&D.crafts.find(c=>c.body===b);look(b,d+1,c?(c.aground||c.sunk?.4:1.5):b.beast?(b.beast.stuck?.3:1.2):1)}return best};
D.hookOn=(m,b)=>{ // hook the nearest corner or edge of the thing, low down where there is something solid
 const t=m.at(boomTip(m,_n),new V3());b.toLocal(t,_a);const s=b.size,l=v(clamp(_a.x,-s.x*.4,s.x*.4),b.kind==='craft'?-.05:clamp(_a.y,-s.y*.3,s.y*.3),clamp(_a.z,-s.z*.47,s.z*.47));if(b.beast)l.z=Math.sign(l.z)*2.2;
 const sh=b.kind==='craft'&&D.crafts.find(c=>c.body===b)?.shackle;if(sh){const q=_a.z>0?sh.bow:sh.stern;if(q){l.x=q.x*(_a.z>0&&_a.x*q.x<0?-1:1);l.y=q.y;l.z=q.z}}   // craft have lifting eyes
 const p=b.toWorld(l),L=Math.max(1,p.distanceTo(t)+.15);m.rope=D.makeRope({a:m.body,la:v(0,0,0),b,lb:l,length:L,strength:78000,pull:50000,style:'chain'});aimRope(m);D.events.emit('grab',{pos:p,impulse:400,entity:m});return m.rope};
const aimRope=m=>{boomTip(m,_n);const l=m.rope.la;l.x=_n.x-m.off.x;l.y=_n.y-m.off.y;l.z=_n.z-m.off.z};
const letGo=m=>{if(m.rope){m.rope.cut();m.rope=null}m.winch=0};

const jawPoint=(m,z,o)=>{const a=m.lift*.5,y=-.1;return o.set(0,1+m.lift*.3+y*Math.cos(a)+z*Math.sin(a),1.75+z*Math.cos(a)-y*Math.sin(a))};
const bitable=m=>{if(!m.parts.jaw)return null;const p=m.at(jawPoint(m,1.05,_n),new V3()),p2=m.at(v(0,.4,2.6),new V3());let best=null,bd=1.15;   // the jaw also dips to things lying on the sand
 const seen=b=>{if(!b||b.held||b===m.body||b.crushed&&b.mass>LIFT_MAX)return;const d=Math.min(gapTo(b,p),gapTo(b,p2)+.35);if(d<bd){bd=d;best=b}};
 for(const b of D.obstacles)seen(b);for(const b of D.cargo)seen(b);for(const c of D.crafts)if(c.sunk)seen(c.body);for(const b of D.bodies)if(b.kind==='wreck'&&!D.obstacles.includes(b))seen(b);return best};
const grab=(m,b)=>{ // light enough: the jaw carries it. Too heavy: the teeth hold on and it can only be dragged.
 b.sleep=false;const p=m.at(jawPoint(m,1,_n),new V3());
 if(b.mass<=LIFT_MAX){const l=m.take(b);if(l){m.hold=b;let r=.5;const S=b._free.spheres;if(S.length){let q=S[0],bd=1e9;for(const s of S){b.toWorld(s,_c);const d=_c.distanceTo(p);if(d<bd){bd=d;q=s}}m.bitePt=v(q.x,q.y,q.z);r=q.r}else m.bitePt=v(0,0,0);m.load0=l;l.rel=new V3();l.r=r;l.lift=m.lift;l.t=0;l.start=l.p.clone()}}
 else{m.hold=b;let q=null,bd=1e9;for(const s of b.spheres){b.toWorld(s,_c);const d=_c.distanceTo(p);if(d<bd){bd=d;q=s}}m.clamp={b,l:q?v(q.x,q.y,q.z):v(0,0,0),r:q?q.r:.5}}
 m.jawGoal=.45;D.events.emit('bite',{pos:{x:p.x,y:p.y,z:p.z},impulse:1200,entity:m,body:b})};
const drop=m=>{const b=m.hold;if(!b)return;if(m.clamp)m.clamp=null;else m.give(b);m.hold=null;m.liftGoal=0;m.jawGoal=.8;m.dropT=.4;m.crushT=0;D.events.emit('drop',{pos:{...b.pos},impulse:b.mass,entity:m,body:b})};
const clampForce=(m,h)=>{const c=m.clamp,b=c.b,p=m.at(jawPoint(m,1+c.r*.5,_n),new V3()),q=b.toWorld(c.l,new V3()),d=_c.subVectors(q,p),L=d.length();if(L<1e-4)return;d.divideScalar(L);if(L>1.6||!D.bodies.includes(b)){m.dropSoon=true;return}
 const im=m.body.invMassAt(p,d)+b.invMassAt(q,d),k=Math.min(160000,.1/(im*h*h)),x=Math.max(0,L-.25);m.body.velAt(p,_a);b.velAt(q,_b);const vn=(_b.x-_a.x)*d.x+(_b.y-_a.y)*d.y+(_b.z-_a.z)*d.z,T=clamp(k*x+(x>0?.6*Math.sqrt(k/im)*vn:0),0,CLAMP);
 b.sleep=false;m.body.push(d.x*T,d.y*T,d.z*T,p.x,p.y,p.z);b.push(-d.x*T,-d.y*T,-d.z*T,q.x,q.y,q.z)};
const crushNow=m=>{ // props.js decides what crushing does to a thing. The jaw supplies the force.
 const b=m.hold;if(!b)return;const p={x:b.pos.x,y:b.pos.y,z:b.pos.z},held=!m.clamp;if(held){m.give(b)}m.clamp=null;m.hold=null;
 if(typeof b.crush==='function')b.crush(CRUSH);else{b.crushed=true;for(const s of b.spheres){s.r*=.55;s.y*=.4}b.size.y*=.4;b._rad=undefined;b.reach=null;if(b.mesh)b.mesh.scale.y*=.4;D.events.emit('crush',{pos:p,impulse:CRUSH/30,entity:m,body:b})}
 m.jawGoal=.8;m.dropT=.4;m.liftGoal=0};

const TOOLS={
 tusk(m,dt){const r=m.rope;if(r&&(r.snapped||r.gone||!D.bodies.includes(r.b.invMassAt?r.b:r.b.body||r.b)))m.rope=null;
  // under a hard horizontal pull the boom lies down, which keeps the front wheels on the ground
  let flat=.75;if(m.rope){boomTip(m,_n);m.at(_n,_a);D.ropeEnds(m.rope,_b,_c);const drop=(_b.y-_c.y)/Math.max(.5,_b.distanceTo(_c));flat=drop>.75?.9:0}m.boom=D.damp(m.boom,m.boomLock??flat,m.rope?2.5:1.1,dt);
  if(m.rope){aimRope(m);m.rope.pull=m.pull;m.rope.reel((m.winch||0)<0&&!m.drowned&&Math.abs(m.boom-(m.boomLock??flat))<.15?.55:(m.winch||0)>0?-1.1:0)}
  m.spade=D.damp(m.spade,m.rope&&m.winch<0&&Math.abs(m.thr)<.1?1:0,4,dt);if(m.winch&&!m.winchOn)D.events.emit('winch',{pos:{...m.pos},impulse:300,entity:m});m.winchOn=!!m.winch},
 croc(m,dt){if(m.dropSoon){m.dropSoon=false;drop(m)}if(m.dropT>0&&(m.dropT-=dt)<=0)m.jawGoal=.25;
  if(m.bite){m.bite.t+=dt;m.jawGoal=m.bite.t<.22?1:.1;if(m.bite.t>.36){const b=bitable(m);m.bite=null;m.jawGoal=.25;if(b)grab(m,b);else D.events.emit('hit',{pos:{...m.at(jawPoint(m,1,_n),new V3())},impulse:300,a:m.body,b:null,materialA:'iron',materialB:'iron'})}}
  m.jaw=D.damp(m.jaw,m.jawGoal,m.bite&&m.bite.t>.22?30:12,dt);m.lift+=clamp(m.liftGoal-m.lift,-dt*.8,dt*.55);
  if(m.hold&&!m.parts.jaw)drop(m);if(m.hold&&!D.bodies.includes(m.hold)){m.loads=m.loads.filter(l=>l.body!==m.hold);m.settle();m.hold=m.clamp=null}
  const l=m.loads[0];if(l&&m.hold===l.body){ // draw the bitten part into the mouth, then follow the jaw up and down
   l.t=Math.min(1,l.t+dt*2);const a=m.lift*.5,k=D.sm(0,1,l.t);_q.setFromAxisAngle(X,-(m.lift-l.lift)*.5);l.q0??=l.q.clone();l.q.copy(_q).multiply(l.q0);_a.copy(m.bitePt).applyQuaternion(l.q);jawPoint(m,1.05+l.r*.6,_n).sub(_a);l.p.lerpVectors(l.start,_n,k);m.settle()}
  if(m.crushT>0){m.crushT-=dt;m.jawGoal=.12;if(m.crushT<=0)crushNow(m)}},
 duck(m,dt){for(const l of m.loads)if(l.goal&&l.p.distanceToSquared(l.goal)>1e-4){l.p.lerp(l.goal,1-Math.exp(-5*dt));m.settle()}
  for(let i=m.loads.length-1;i>=0;i--)if(!D.bodies.includes(m.loads[i].body)){m.loads.splice(i,1);m.settle()}}};

/* duck: what is floating within reach, person first */
const SLOTS=[v(.42,1.36,-1.5),v(-.42,1.36,-1.5),v(0,1.36,-.65)];
const wetPerson=p=>p.afloat&&!p.rides,looseCargo=b=>!b.held&&!b.stolen&&b.mass<260;
const reachable=m=>{for(const p of D.people)if(wetPerson(p)&&p!==D.active&&hyp(p.pos.x-m.pos.x,p.pos.z-m.pos.z)<3.8)return p;if(m.loads.length<3)for(const b of D.cargo)if(looseCargo(b)&&hyp(b.pos.x-m.pos.x,b.pos.z-m.pos.z)<3.4&&Math.abs(b.pos.y-m.pos.y)<1.6)return b;return null};
const aboard=(m,t)=>{if(t.kind==='person'){m.at(v(0,1.1,-1),_n);t.pos.x=_n.x;t.pos.y=_n.y;t.pos.z=_n.z;if(t.vel){t.vel.x=m.body.vel.x;t.vel.z=m.body.vel.z;if('y'in t.vel)t.vel.y=0}t.afloat=false;if(t.state==='swim')t.state='stand'}else{const s=SLOTS[[0,1,2].find(i=>!m.loads.some(l=>l.slot===i))??2],l=m.take(t,s);if(!l)return;l.slot=SLOTS.indexOf(s)}D.events.emit('grab',{pos:{...m.pos},impulse:300,entity:m,body:t})};
const setDown=m=>{const l=m.loads[m.loads.length-1];if(!l)return;l.p.set(0,1,-m.spec.back-.7);m.settle();m.give(l.body,0,0,0);D.events.emit('drop',{pos:{...l.body.pos},impulse:l.body.mass,entity:m,body:l.body})};
const rollVerb=(m,key)=>({key,label:'Roll over',icon:'roll',on:!m.roll,run:d=>{if(d)m.roll=1}});
const VERBS={
 tusk(m){if(m.toppled)return[rollVerb(m,'a')];if(!m.rope){const t=hookable(m);return[{key:'a',label:'Hook',icon:'hook',on:!!t,run:d=>{if(d&&!m.rope){const t=hookable(m);t&&D.hookOn(m,t)}}}]}
  return[{key:'a',label:'Winch in',icon:'winch',on:!m.drowned,hold:true,run:d=>{m.winch=d?-1:0}},{key:'b',label:'Pay out',icon:'payout',on:true,hold:true,run:d=>{m.winch=d?1:0}},{key:'c',label:'Let go',icon:'letgo',on:true,run:d=>{if(d)letGo(m)}}]},
 croc(m){if(m.toppled)return[rollVerb(m,'a')];if(!m.hold)return[{key:'a',label:'Bite',icon:'bite',on:m.parts.jaw&&!m.bite,run:d=>{if(d)m.snap()}}];
  return[{key:'a',label:'Drop',icon:'drop',on:true,run:d=>{if(d)drop(m)}},{key:'b',label:m.liftGoal?'Lower':'Lift',icon:'lift',on:!m.clamp,run:d=>{if(d)m.liftGoal=1-m.liftGoal}},{key:'c',label:'Crush',icon:'crush',on:m.hold.crushable!==false&&!(m.crushT>0),run:d=>{if(d)m.crushT=.8}}]},
 duck(m){if(m.toppled)return[rollVerb(m,'a')];const t=reachable(m);return[{key:'a',label:'Grab',icon:'grab',on:!!t,run:d=>{if(d){const t=reachable(m);t&&aboard(m,t)}}},{key:'b',label:'Set down',icon:'drop',on:m.loads.length>0,run:d=>{if(d)setDown(m)}}]}};
Object.assign(Beast.prototype,{snap(){if(this.parts.jaw&&!this.hold&&!this.bite)this.bite={t:0}},drop(){this.type==='croc'?drop(this):setDown(this)},letGo(){letGo(this)},crush(){if(this.hold&&this.hold.crushable!==false)this.crushT=.8},grabNear(){const t=reachable(this);t&&aboard(this,t)},hookTarget(){return hookable(this)}});

/* ---------- driving by itself ---------- */
const drive=(m,x,z,dt,{speed=.8,skip=null,near=0}={})=>{
 const A=m.ai,b=m.body,dx=x-b.pos.x,dz=z-b.pos.z,d=hyp(dx,dz);A.t+=dt;if(d<near){m.thr=0;m.steerIn=0;return d}
 if(A.back>0){A.back-=dt;m.thr=m.speed<-1.8?-.05:-.8;m.steerIn=A.bs;return d}
 if(m.stuckT>1.6&&!m.drowned){A.back=1.6;A.bs=((A.flip=-(A.flip||1)));m.stuckT=0;return d}
 const want=Math.atan2(dx,dz);let head=want;
 if(m.tick%6===0||A.head===undefined){ // try headings either side of the goal and take the nearest one with a clear lane
  let best=1e9;for(let i=0;i<11;i++){const o=(i+1>>1)*(i&1?1:-1)*.24,h=want+o,sx=Math.sin(h),sz=Math.cos(h);let cost=Math.abs(o)+(Math.abs(D.wrap(h-(A.head??h)))>.4?.12:0);
   for(const q of D.bodies){if(q===b||q===skip||q.held||q.kind==='cargo'&&q.mass<60||q===m.craft)continue;const px=q.pos.x-b.pos.x,pz=q.pos.z-b.pos.z;if(px*px+pz*pz>196)continue;const rows=q.kind==='craft'?[-.33,0,.33]:[0],R=(q.kind==='craft'?q.size.x*.6:Math.min(3,radiusOf(q)))+m.spec.hw+.25;
    for(const r of rows){const Y=q.yaw,cx=px+Math.sin(Y)*r*q.size.z,cz=pz+Math.cos(Y)*r*q.size.z,al=cx*sx+cz*sz;if(al<0||al>Math.min(9,d+1))continue;const off=Math.abs(cx*sz-cz*sx);if(off<R)cost+=(R-off)/R*(1.6-al*.12)}}
   if(cost<best){best=cost;head=h}}A.head=head}
 head=A.head;const err=D.wrap(head-b.yaw),behind=Math.abs(err)>1.9;m.steerIn=clamp(-err*1.7,-1,1);
 if(behind&&d<7&&!m.stuckT)A.back=Math.max(A.back,.9),A.bs=clamp(err*2,-1,1);
 let t=speed*(1-.45*clamp(Math.abs(err)));t*=clamp(.35+d*.12);for(const p of D.people){m.from(_b.set(p.pos.x,p.pos.y,p.pos.z),_n);if(Math.abs(_n.x)<1.5&&_n.z>0&&_n.z<m.spec.front+2.5&&p.rides!==m&&_n.y<1.2)t*=.35}   // slow behind walkers
 const v0=t*m.spec.top*.75;m.thr=clamp((v0-m.speed)*.9+.12+(m.stuckT>.4?.5:0),-.6,1);if(m.afloat>.6)m.thr=clamp(t*1.3,.45,1);return d};
D.beastDrive=drive;

const hardTrack=(m)=>({x:clamp(m.ai.craftOff?.x??m.pos.x,-40,40)+(m.type==='tusk'?-4:m.type==='duck'?4:0),z:-27});
const think=(m,dt)=>{
 const A=m.ai,b=m.body;m.winch&&!A.job&&(m.winch=0);
 if(m.drowned||m.toppled){m.thr=0;return}
 if(m.craft){ // aboard: wait for the ramp and for whoever is nearer to it
  const c=D.crafts.find(c=>c.body===m.craft);if(!c)return;const l=m.craft.toLocal(b.pos,new V3());A.craftOff={x:c.pos.x};A.phase='off';A.job=null;m.thr=0;m.steerIn=0;
  if(m.wait||c.ramp<.92||Math.abs(c.body.vel.z)>1.2&&!c.aground)return;
  for(const o of D.beasts)if(o!==m&&o.craft===m.craft&&m.craft.toLocal(o.pos,_n).z>l.z+.3&&!o.wait)return;
  const w=c.body.size.z,tip=m.craft.toWorld(v(0,0,w*.5+2.8),new V3()),dep=D.sea.sample(tip.x,tip.z,{}).depth;if(m.type!=='duck'&&dep>m.spec.intake.y-.3)return;                    // too deep: stay aboard
  const g=m.craft.toWorld(v(0,0,l.z+5),new V3()),fw=Math.cos(b.yaw-m.craft.yaw)>=0,err=D.wrap(Math.atan2(g.x-b.pos.x,g.z-b.pos.z)-b.yaw-(fw?0:Math.PI));m.steerIn=clamp(-err*2.2,-1,1)*(fw?1:-1);m.thr=(fw?1:-1)*clamp((1.7-Math.abs(m.speed))*.8+.2,0,.9);return}
 if(m.wait&&!m.order){m.thr=0;m.steerIn=0;return}
 if(m.order){A.job=null;const d=drive(m,m.order.x,m.order.z,dt,{near:m.order.near||1.6});if(d<(m.order.near||1.6)){m.order=null;D.events.emit('landed',{pos:{...b.pos},entity:m,order:true})}return}
 if(A.phase==='off'){if(m.type==='croc'&&JOBS.croc(m,dt,true))return;const h=hardTrack(m);if(drive(m,h.x,h.z,dt)<1||b.pos.z<-25){A.phase='';D.events.emit('landed',{pos:{...b.pos},entity:m})}return}
 if(JOBS[m.type](m,dt))return;m.thr=0;m.steerIn=0;
 if(b.pos.z<=-24)A.idle=D.time;else if(D.time-(A.idle??=D.time)>2){const h=hardTrack(m);drive(m,h.x,h.z,dt)}};
const shallow=(x,z,lim)=>{D.sea.sample(x,z,SEA);return SEA.depth<lim};
const JOBS={
 /* bite the nearest obstacle in a lane, crush it if it can be crushed, otherwise carry it out of the lane */
 croc(m,dt,lane){if(!m.parts.jaw)return false;const A=m.ai,b=m.body;
  if(m.hold){A.t2=(A.t2||0)+dt;if(m.hold.crushable!==false&&!m.hold.crushed){m.thr=0;if(!(m.crushT>0))m.crushT=.8;return true}
   if(m.clamp){m.thr=-.7;m.steerIn=0;if(A.t2>5)drop(m);return true}m.liftGoal=1;if(!A.put){const s=b.pos.x>=(A.craftOff?.x??0)?1:-1;A.put={x:clamp(b.pos.x+s*7,-44,44),z:Math.max(-23,b.pos.z-3)}}if(drive(m,A.put.x,A.put.z,dt,{near:3,speed:.5})<3||A.t2>16){m.hold._moved=true;drop(m);A.put=null;A.back=1.5;A.bs=0}return true}
  A.t2=0;if(A.back>0){A.back-=dt;m.thr=m.speed<-1.8?-.05:-.7;m.steerIn=A.bs;return true}
  let t=A.job;if(!t||t.held||t.crushed||t._moved||!D.obstacles.includes(t)||!D.bodies.includes(t)||A.tries>6){if(t&&A.tries>6)t._moved=true;A.job=t=null;A.tries=0;let bd=lane?9:30;const cx=A.craftOff?.x;for(const o of D.obstacles){if(o.held||o.crushed||o._moved||!D.bodies.includes(o))continue;if(lane&&cx!==undefined&&Math.abs(o.pos.x-cx)>3.5)continue;const d=o.pos.distanceTo(b.pos);if(d<bd&&shallow(o.pos.x,o.pos.z,.7)){bd=d;t=o}}A.job=t}
  if(!t)return false;if(m.bite){m.thr=0;return true}
  if(bitable(m)===t&&Math.abs(m.speed)<1.6){m.thr=0;m.snap();A.tries++;return true}
  const d0=hyp(t.pos.x-b.pos.x,t.pos.z-b.pos.z),d=drive(m,t.pos.x,t.pos.z,dt,{skip:t,speed:d0<8?.24:.6});m.from(t.pos,_n);if(d<radiusOf(t)+3.4&&Math.abs(_n.x)>.8+radiusOf(t)*.4){A.back=1.3;A.bs=clamp(-_n.x,-1,1)*-1;A.tries+=.5}else if(d<radiusOf(t)+3.6)m.thr=Math.min(m.thr,.35+(m.stuckT>.3?.4:0));return true},
 /* pull a stuck machine out with the winch, or shove a stranded craft off with the tusks */
 tusk(m,dt){const A=m.ai,b=m.body;
  if(m.rope){const o=m.rope.b,d=o.pos.distanceTo(b.pos);A.hold=(A.hold||0)+dt;m.thr=0;m.winch=d>6.2?-1:0;if(d<=6.2||A.hold>40||o.beast&&!o.beast.stuck&&A.hold>3&&o.pos.z<-18){letGo(m);A.job=null;A.hold=0}return true}
  let t=A.job;const ok=t=>t&&(t.kind==='beast'?t.stuck&&!t.craft&&shallow(t.pos.x,t.pos.z,2.4):t.aground&&!t.sunk&&t.ramp<.4&&(t.strand||0)>6);
  for(const c of D.crafts)c.strand=c.aground&&(c.order?.home||c.throttle<-.2)&&hyp(c.body.vel.x,c.body.vel.z)<.12?(c.strand||0)+dt:Math.max(0,(c.strand||0)-dt*3);
  if(!ok(t)){A.job=t=null;A.step=0;for(const o of D.beasts)if(o!==m&&ok(o)&&o.pos.distanceTo(b.pos)<45){t=o;break}if(!t)for(const c of D.crafts)if(ok(c)&&c.pos.distanceTo(b.pos)<50){t=c;break}A.job=t}
  if(!t)return false;
  if(t.kind==='craft'){const n=t.body.toWorld(v(0,0,t.body.size.z*.5+6),new V3()),on=t.body.toLocal(b.pos,new V3());if(Math.abs(on.x)<1&&on.z>0&&Math.abs(D.wrap(b.yaw-t.body.yaw-Math.PI))<.4){const g=t.body.toWorld(v(0,0,0),new V3());drive(m,g.x,g.z,dt,{skip:t.body,speed:1});m.thr=1;m.stuckT=0;return true}drive(m,n.x,n.z,dt,{skip:null,speed:.6});return true}
  // stop on the landward side with the crane facing the casualty
  const s=A.step||0,g={x:t.pos.x+(t.pos.x>0?-1:1)*s*1.5,z:t.pos.z-(s?10.5:5.5)};if(drive(m,g.x,g.z,dt,{near:1.8,speed:.6})<1.8)A.step=s+1;if((A.step||0)>=2){m.thr=0;D.hookOn(m,t.body);A.step=0;A.hold=0}return true},
 /* fetch what floats, people first, and bring it above the tide line */
 duck(m,dt){const A=m.ai,b=m.body;let t=null;const deep=o=>{D.sea.sample(o.x,o.z,SEA);return SEA.depth>.45};
  if(m.loads.length<2&&!A.unload){let bd=60;for(const p of D.people)if(wetPerson(p)){const d=hyp(p.pos.x-b.pos.x,p.pos.z-b.pos.z)*.5;if(d<bd){bd=d;t=p}}for(const c of D.cargo)if(looseCargo(c)&&!c.towed&&deep(c.pos)){const d=hyp(c.pos.x-b.pos.x,c.pos.z-b.pos.z);if(d<bd){bd=d;t=c}}}
  if(t){const d=drive(m,t.pos.x,t.pos.z,dt,{skip:t.invMassAt?t:null,speed:.9});if(d<3.4&&(t.kind==='person'?1:t.mass<260))aboard(m,t);return true}
  const guests=D.people.some(p=>{m.from(_b.set(p.pos.x,p.pos.y,p.pos.z),_n);return p!==D.active&&Math.abs(_n.x)<.9&&_n.z<0&&_n.z>-2&&_n.y>.8});
  if(m.loads.length||guests){if(b.pos.z>-20.5&&!A.unload){drive(m,b.pos.x*.9,-24,dt);return true}A.unload=1;m.thr=0;if(m.loads.length&&(A.ut=(A.ut||0)+dt)>.8){A.ut=0;setDown(m);m.thr=.4}if(!m.loads.length)A.unload=0;return m.loads.length>0}A.unload=0;return false}};

D.makeBeast=(kind,o={})=>{if(!SPEC[kind])return null;const m=D.addEntity(new Beast(kind,o));D.beasts.push(m);return m};
D.mod({name:'beasts',order:38,reset(){for(const m of D.beasts)m.mesh&&D.scene.remove(m.mesh.root);D.beasts.length=0},
 step(dt){for(const m of D.beasts)m.step(dt)},sub(h){for(const m of D.beasts)m.sub(h)},post(dt){for(const m of D.beasts)m.post(dt)},frame(dt,t){for(const m of D.beasts)m.mesh&&m.mesh.pose(dt,t)}});

/* ====================================================================================================
   Drawing. Bricks are merged into one vertex-coloured mesh per moving part. */
let MAT=null,GLOW=null;const CUBE=new THREE.BoxGeometry(1,1,1).toNonIndexed(),cyls=new Map();
const cylGeo=(k,n)=>{const id=k.toFixed(2)+n;if(!cyls.has(id))cyls.set(id,new THREE.CylinderGeometry(k,1,1,n,1).toNonIndexed());return cyls.get(id)};
const E=new THREE.Euler(),MM=new THREE.Matrix4(),NM=new THREE.Matrix3(),PV=new V3(),SV=new V3(),Y=new V3(0,1,0),CO=new THREE.Color();
class Bricks{constructor(seed){this.p=[];this.n=[];this.c=[];this.r=D.makeRng(seed)}
 add(g,col,q,x,y,z,sx,sy,sz,vary=.09){PV.set(x,y,z);MM.compose(PV,q,SV.set(sx,sy,sz));NM.getNormalMatrix(MM);CO.set(col);const k=1+(this.r()-.5)*2*vary,P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++){PV.fromBufferAttribute(P,i).applyMatrix4(MM);this.p.push(PV.x,PV.y,PV.z);PV.fromBufferAttribute(N,i).applyMatrix3(NM).normalize();this.n.push(PV.x,PV.y,PV.z);this.c.push(CO.r*k,CO.g*k,CO.b*k)}return this}
 box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){return this.add(CUBE,c,_q.setFromEuler(E.set(rx,ry,rz)),x,y,z,w,h,d)}
 studs(c,x,y,z,nx,nz,p=.2){for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)this.add(cylGeo(1,8),c,_q.identity(),x+(i-(nx-1)/2)*p,y+.028,z+(j-(nz-1)/2)*p,p*.3,.056,p*.3,.05);return this}
 plate(c,x,y,z,w,h,d,p=.2){this.box(c,x,y,z,w,h,d);return this.studs(c,x,y+h/2,z,Math.max(1,Math.round(w/p-.2)),Math.max(1,Math.round(d/p-.2)),p)}
 cyl(c,x,y,z,r,l,axis='y',n=10,taper=1){_q.identity();if(axis==='x')_q.setFromAxisAngle(PV.set(0,0,1),-Math.PI/2);if(axis==='z')_q.setFromAxisAngle(PV.set(1,0,0),Math.PI/2);return this.add(cylGeo(taper,n),c,_q,x,y,z,r,l,r)}
 rod(c,a,b,r=.05,r2=r,n=7){const A=new V3(...a),B=new V3(...b),L=A.distanceTo(B);_q.setFromUnitVectors(Y,B.clone().sub(A).normalize());return this.add(cylGeo(r2/r,n),c,_q,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,L,r)}
 horn(c,pts,r){for(let i=1;i<pts.length;i++)this.rod(c,pts[i-1],pts[i],r*(1-(i-1)/(pts.length-1))+.012,r*(1-i/(pts.length-1))+.012,7);return this}
 tooth(c,x,y,z,s,dir=-1,lean=0){return this.rod(c,[x,y,z],[x+lean,y+dir*s,z],s*.3,.008,6)}
 rust(c,x,y,z,w,h,d,n){for(let i=0;i<n;i++){const s=.08+this.r()*.22;this.box(c,x+(this.r()-.5)*w,y+(this.r()-.5)*h,z+(this.r()-.5)*d,w<.05?.02:s,h<.05?.02:s*.6,d<.05?.02:s)}return this}
 mesh(mat=MAT){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}}
D.Bricks=Bricks;
const C={red:0x8a2f22,rust:0x7a4227,rust2:0x5e3320,iron:0x34373a,dark:0x1d2022,steel:0x7d8486,chrome:0xb9bdbb,bone:0xe6d7ae,wood:0x8c6b45,green:0x77854c,green2:0x5f6e3e,gum:0x7d1f1c,tyre:0x1e1f21,glass:0x2c3a40,blue:0x52697a,ochre:0xc09438,lamp:0xfff0c8,orange:0xf26a1b,sage:0xa9ad86};
const wheelBricks=(r,w,rim,lugs=12)=>{const B=new Bricks(5);B.cyl(C.tyre,0,0,0,r*.93,w,'x',16);for(let i=0;i<lugs;i++){const a=i/lugs*Math.PI*2;for(const s of[-1,1])B.box(i%2?0x232527:0x2b2d2f,s*w*.25,Math.sin(a+s*.12)*r*.94,Math.cos(a+s*.12)*r*.94,w*.5,r*.17,r*.2,-a-s*.12+Math.PI/2)}
 for(const s of[-1,1]){B.cyl(rim,s*w*.5,0,0,r*.56,.05,'x',12);B.cyl(C.dark,s*(w*.5+.03),0,0,r*.4,.02,'x',12);B.cyl(rim,s*(w*.5+.05),0,0,r*.2,.07,'x',8);for(let i=0;i<5;i++){const a=i/5*Math.PI*2;B.box(rim,s*(w*.5+.045),Math.sin(a)*r*.33,Math.cos(a)*r*.33,.03,r*.13,r*.3,-a)}}return B};
const lampMesh=(L,r,z=.06)=>{const B=new Bricks(3);for(const l of L)B.cyl(C.lamp,l.x,l.y,l.z+z,r,.05,'z',10);return B.mesh(GLOW)};

const BUILD={
 tusk(){const B=new Bricks(11);
  B.box(C.dark,0,.62,-.1,.95,.24,4.7).box(C.rust2,.42,.72,-.1,.14,.2,4.7).box(C.rust2,-.42,.72,-.1,.14,.2,4.7);
  // bonnet, grille, bumper
  B.box(C.red,0,1.12,1.35,1.14,.62,1.5).box(C.red,0,1.48,1.33,.96,.12,1.44);B.studs(C.red,0,1.54,1.75,4,2);B.studs(C.rust,0,1.54,.85,4,1);
  B.box(C.steel,0,1.13,2.14,1.02,.8,.14).box(C.dark,0,1.12,2.22,.82,.64,.03);for(let i=0;i<8;i++)B.box(C.chrome,-.35+i*.1,1.12,2.24,.035,.64,.04);B.studs(C.steel,0,1.53,2.14,4,1);
  B.box(C.steel,0,1.63,1.2,.5,.2,.62).box(C.chrome,0,1.8,1.22,.34,.18,.48).box(C.dark,0,1.8,1.47,.28,.12,.03);for(const s of[-1,1])for(let i=0;i<4;i++)B.rod(C.chrome,[s*.24,1.6,.98+i*.15],[s*.5,1.42,.95+i*.15],.04);
  B.plate(C.rust,0,.66,2.42,2.1,.26,.3);B.rust(C.rust2,0,.66,2.58,2,.2,.01,8);
  // tusks: two big curves from the bumper, and a slack chain between them
  for(const s of[-1,1]){B.cyl(C.iron,s*.62,.74,2.56,.17,.24,'z',8);B.horn(C.bone,[[s*.62,.72,2.6],[s*.72,.58,2.86],[s*.82,.6,3.08],[s*.84,.78,3.22],[s*.76,1.02,3.24],[s*.66,1.2,3.16]],.135)}
  for(let i=0;i<9;i++){const t=i/8;B.box(C.iron,D.mix(-.6,.6,t),.62-.26*4*t*(1-t)*.6,2.66,.12,.06,.05,0,0,(t-.5)*.8)}
  // front wings over the wheels
  for(const s of[-1,1]){B.box(C.sage,s*.86,1.13,1.65,.5,.08,.8).box(C.sage,s*.86,1.0,1.17,.5,.08,.36,.75).box(C.rust,s*.86,1.0,2.13,.5,.08,.36,-.75);B.studs(C.sage,s*.86,1.17,1.65,2,3);B.box(C.iron,s*.72,1.15,2.2,.3,.3,.18)}
  // cab with roof spines
  B.box(C.red,0,1.2,.1,1.7,.75,1.05).box(C.glass,0,1.86,.12,1.44,.56,.86);for(const s of[-1,1]){B.box(C.rust,s*.75,1.86,.6,.1,.62,.1,-.12).box(C.red,s*.75,1.86,-.36,.12,.62,.14);B.box(C.red,s*.86,1.26,.1,.06,.6,.86);B.box(C.chrome,s*.91,1.42,-.14,.04,.05,.2);B.rust(C.rust,s*.9,1.1,.1,.02,.4,.8,7);B.box(C.iron,s*1.0,1.75,.6,.05,.3,.18)}
  B.plate(C.red,0,2.22,.12,1.66,.14,1.12);B.rust(C.rust,0,2.3,.12,1.5,.02,1,6);
  for(let i=0;i<5;i++)for(const s of[-1,1]){const x=s*(.16+.2*(i%2)),z=.52-i*.2;B.cyl(C.rust2,x,2.34,z,.075,.08,'y',7);B.horn(C.rust,[[x,2.34,z],[x*1.1,2.56,z-.02],[x*1.25,2.74+.06*(i%3),z-.12]],.07)}
  for(const s of[-1,1])B.cyl(C.iron,s*.5,2.42,.86,.13,.16,'z',9);
  // stack, tank, ladder of pipes
  B.cyl(C.chrome,.94,1.75,-.55,.1,1.5,'y',9).rod(C.chrome,[.94,2.48,-.55],[.94,2.66,-.72],.1);for(let i=0;i<7;i++)B.cyl(C.steel,.94,1.2+i*.12,-.55,.125,.05,'y',9);B.cyl(C.rust,-.93,.8,-.32,.24,.56,'z',10);B.cyl(C.rust,.93,.78,-.12,.2,.5,'z',10);
  // flat bed with plank sides, winch drum, spare tyre
  B.box(C.rust2,0,1.18,-1.55,1.9,.12,1.9);for(const s of[-1,1])for(let i=0;i<2;i++)B.box(i?C.wood:C.sage,s*.98,1.36+i*.2,-1.55,.09,.17,1.86);B.studs(C.rust2,0,1.24,-2.2,8,2,.2);B.box(C.red,0,1.5,-.56,1.7,.6,.14);B.studs(C.red,0,1.8,-.56,8,1);
  B.cyl(C.iron,0,1.42,-1.35,.22,.7,'x',12).cyl(C.steel,.4,1.42,-1.35,.32,.06,'x',12).cyl(C.steel,-.4,1.42,-1.35,.32,.06,'x',12);B.cyl(C.tyre,-.5,1.4,-2.1,.36,.24,'y',12).cyl(C.dark,-.5,1.5,-2.1,.18,.08,'y',10);
  for(const s of[-1,1])B.box(C.iron,s*.3,1.4,-.95,.1,.44,.3);B.box(C.iron,0,.62,-2.5,1.5,.3,.12);
  for(const s of[-1,1]){B.box(C.iron,s*.86,.62,-1.45,.12,.3,1.5);for(const z of[-.75,-1.45,-2.15])B.cyl(C.rust,s*.86,.34,z,.24,.38,'x',12),B.cyl(C.steel,s*1.06,.34,z,.1,.05,'x',8);B.cyl(C.rust,s*.86,.98,-1.45,.22,.38,'x',12).cyl(C.steel,s*1.06,.98,-1.45,.1,.05,'x',8)}
  return B},
 croc(){const B=new Bricks(21);
  B.box(C.dark,0,.86,-.1,.9,.24,3.9);for(const z of[1.35,-1.35]){B.cyl(C.iron,0,.62,z,.1,1.6,'x',8);for(const s of[-1,1])B.rod(C.gum,[s*.5,.68,z],[s*.6,1.12,z-.05],.09)}
  // bonnet and blower
  B.box(C.green,0,1.22,1.15,1.36,.42,1.2);B.box(C.rust,.42,1.45,1.1,.4,.06,1.1).box(C.green,-.36,1.45,1.1,.56,.06,1.1);B.studs(C.green,-.36,1.48,1.45,3,2);B.studs(C.rust,.44,1.48,1.45,2,2);
  B.box(C.gum,0,1.52,.95,.5,.16,.66).box(C.steel,0,1.66,.95,.42,.18,.62).box(C.chrome,0,1.84,1,.32,.2,.56,-.08).box(C.dark,0,1.86,1.29,.26,.13,.03);for(const s of[-1,1])for(let i=0;i<4;i++)B.cyl(C.chrome,s*.27,1.58,.72+i*.15,.05,.16,'x',7);B.cyl(C.dark,0,1.58,1.34,.13,.06,'z',10);B.cyl(C.rust,-.5,1.72,.62,.07,.55,'y',8);B.cyl(C.dark,-.5,2.0,.62,.05,.02,'y',8);
  // wings
  for(const s of[-1,1])for(const z of[1.35,-1.35]){const c=z>0?C.green:C.rust;B.box(c,s*.9,1.42,z,.44,.09,.85).box(c,s*.9,1.3,z+.56,.44,.09,.42,.62).box(s>0?C.green2:C.rust,s*.9,1.3,z-.56,.44,.09,.42,-.62);B.studs(c,s*.9,1.46,z,2,4)}
  for(const s of[-1,1]){B.box(C.rust,s*.78,1.28,1.76,.34,.34,.16);B.box(s>0?C.green:C.rust,s*.74,1.18,-.05,.12,.56,1.3);B.rust(s>0?C.rust:C.green2,s*.81,1.15,-.05,.02,.4,1.2,9);B.box(C.chrome,s*.83,1.36,-.35,.03,.05,.18);B.rod(C.rust,[s*.95,.72,.75],[s*.95,.72,-.75],.07);B.rod(C.rust,[s*.95,.72,.75],[s*.7,.86,.95],.06)}
  // open cab: seats, cage, roof with horns
  B.box(C.dark,0,1.0,-.05,1.36,.1,1.3);for(const s of[-1,1]){B.box(C.wood,s*.34,1.22,-.2,.44,.2,.44).box(C.wood,s*.34,1.55,-.44,.44,.55,.14,-.15);B.rod(C.rust,[s*.7,1.45,.56],[s*.62,2.12,.16],.055);B.rod(C.rust,[s*.7,1.45,-.62],[s*.64,2.12,-.56],.07)}
  B.box(C.glass,0,1.76,.38,1.24,.05,.72,1.05);B.box(C.sage,0,2.16,-.2,1.4,.11,.98);B.box(C.rust,.4,2.23,-.3,.5,.04,.6);B.studs(C.sage,-.24,2.215,-.05,4,3);B.studs(C.rust,.42,2.25,-.3,2,2);
  for(const s of[-1,1]){B.rod(C.chrome,[s*.3,2.32,.0],[s*.3,2.32,.42],.03,.1,9);B.cyl(C.iron,s*.42,2.5,-.52,.15,.16,'z',10)}B.rod(C.rust,[-.62,2.36,-.6],[.62,2.36,-.6],.05);for(const s of[-1,1]){B.rod(C.steel,[s*.62,2.36,-.6],[s*.66,1.45,-.78],.05);B.rod(C.rust,[s*.56,2.36,-.6],[s*.6,1.5,-1.9],.045)}
  // bed, with scutes down the back like a crocodile
  B.box(C.rust,0,1.16,-1.5,1.4,.1,1.6);for(const s of[-1,1]){B.box(s>0?C.green:C.sage,s*.72,1.42,-1.5,.12,.44,1.6);B.rust(C.rust,s*.79,1.4,-1.5,.02,.35,1.5,8);B.studs(C.green,s*.72,1.64,-1.5,1,7,.21)}B.box(C.green2,0,1.4,-2.28,1.5,.46,.1);
  for(let i=0;i<5;i++)for(const s of[-1,1])B.rod(C.green2,[s*.2,1.22,-.95-i*.28],[s*.24,1.5-.02*i,-1.05-i*.28],.11,.01,5);
  B.cyl(C.tyre,.0,1.36,-1.0,.0001,.01);B.box(C.iron,0,.8,-2.36,1.7,.2,.14);B.rod(C.iron,[0,.8,-2.4],[0,.95,-2.75],.09,.02,6);
  B.box(C.iron,0,1,1.72,.9,.36,.3);return B},
 crocUpper(){const B=new Bricks(22); // pivot at the jaw hinge, snout along +Z
  B.box(C.green,0,.2,.3,1.12,.3,.68).box(C.green,0,.16,.86,.94,.22,.62).box(C.green2,0,.12,1.28,.8,.18,.4).box(C.sage,0,.24,1.36,.66,.14,.3);B.box(C.sage,0,.38,.36,.7,.1,.56,.08);
  B.studs(C.green,0,.27,.98,4,2);B.studs(C.sage,0,.31,1.36,3,1);B.studs(C.sage,0,.44,.3,3,2);for(const s of[-1,1]){B.box(C.green2,s*.46,.42,.34,.26,.2,.42);B.studs(C.green2,s*.46,.52,.34,1,2);B.box(C.dark,s*.14,.33,1.48,.1,.06,.08);B.rust(C.rust,s*.5,.16,.8,.12,.1,.7,4);
   for(let i=0;i<6;i++)B.tooth(C.bone,s*(.5-i*.022-(i>3?.06:0)),.06,.22+i*.22,.17+(i%2)*.05,-1);B.tooth(C.bone,s*.32,.04,1.42,.32,-1)}
  B.tooth(C.bone,.1,.04,1.46,.16,-1);B.tooth(C.bone,-.1,.04,1.46,.16,-1);B.box(C.gum,0,.03,.75,.8,.05,1.2);
  B.box(C.dark,.635,.5,.38,.02,.2,.05);B.box(C.green,.5,.6,.2,.3,.08,.16,-.3).box(C.green2,.5,.4,.58,.3,.12,.1);   // slit pupil and heavy lids round the one eye
  B.box(C.iron,-.6,.44,.38,.04,.16,.24).box(C.steel,-.625,.44,.3,.02,.04,.04).box(C.steel,-.625,.44,.46,.02,.04,.04);return B}, // the right eye is a riveted patch
 crocLower(){const B=new Bricks(23);
  B.box(C.rust,0,-.2,.55,1,.2,1.1).box(C.rust,0,-.2,1.24,.82,.18,.42).box(C.rust2,0,-.32,.6,.7,.1,.9);B.box(C.gum,0,-.08,.7,.72,.05,1.1).box(0x9c3a33,0,-.04,.8,.34,.06,.8);
  for(const s of[-1,1]){B.box(C.green2,s*.5,-.16,.5,.08,.22,1);for(let i=0;i<5;i++)B.tooth(C.bone,s*(.44-i*.014),-.1,.3+i*.22,.16+(i%2)*.05,1);B.horn(C.bone,[[s*.36,-.12,1.36],[s*.42,.08,1.46],[s*.4,.3,1.44],[s*.34,.44,1.36]],.075);B.studs(C.rust,s*.46,-.27+.17,1.1,1,1)}
  B.tooth(C.bone,.12,-.1,1.42,.13,1);B.tooth(C.bone,-.12,-.1,1.42,.13,1);for(const s of[-1,1])B.rod(C.steel,[s*.3,-.3,.3],[s*.3,-.42,-.1],.05);return B},
 duck(){const B=new Bricks(31);
  // side drums lashed under a skip-shaped tub, tyre stack bow and stern
  for(const s of[-1,1])for(const[z,c]of[[.42,C.blue],[-.45,C.ochre]]){B.cyl(c,s*.8,.74,z,.31,.82,'z',12);for(const k of[-.2,.2])B.cyl(C.dark,s*.8,.74,z+k,.325,.05,'z',12);B.cyl(C.iron,s*.8,.74,z+(z>0?.42:-.42),.2,.03,'z',10)}
  B.box(C.steel,0,.72,.05,1.06,.5,3.2).box(C.steel,0,.84,1.66,1.02,.44,.5,-.5);B.rust(C.rust,0,.98,.6,1,.02,1.4,8);
  for(const[z,n]of[[1.78,3],[-1.95,2]])for(let i=0;i<n;i++)for(const s of n>2?[0]:[-.45,.45]){B.cyl(C.tyre,s,.58+i*.25,z,.42-.02*i,.22,'y',14);B.cyl(C.dark,s,.7+i*.25,z,.2,.03,'y',10)}
  for(const s of[-1,1])for(const z of[1.2,-1.2])B.box(C.ochre,s*.9,1.08,z,.46,.07,.86),B.studs(C.ochre,s*.9,1.115,z,2,4);
  // plank deck aft with a rail
  for(let i=0;i<7;i++)B.box(i%3?C.wood:C.sage,-.72+i*.24,1.045,-1.03,.22,.07,1.84);for(const s of[-1,1]){for(const z of[-.15,-1.9])B.rod(C.iron,[s*.88,1.05,z],[s*.88,1.45,z],.035);B.rod(C.orange,[s*.88,1.45,-.15],[s*.88,1.45,-1.9],.03)}
  // engine box, exhaust, tiller seat
  B.box(C.blue,0,1.2,.35,.72,.42,.66);B.studs(C.blue,0,1.41,.35,3,3);B.cyl(C.chrome,.24,1.6,.2,.06,.5,'y',8);B.box(C.steel,-.12,1.5,.3,.3,.18,.36);B.box(C.wood,0,1.2,-.12,.5,.16,.2);B.cyl(C.iron,0,1.72,.15,.1,.1,'y',8);
  // neck and head: a drainpipe, an oil can and a shovel for a bill
  B.rod(C.ochre,[0,1.15,1.0],[0,1.4,1.32],.16,.14,9);B.cyl(C.ochre,0,1.62,1.36,.3,.44,'y',12);B.cyl(C.dark,0,1.86,1.36,.31,.04,'y',12);B.studs(C.ochre,0,1.88,1.36,2,2,.2);B.box(C.steel,0,1.52,1.84,.46,.05,.52,.12).box(C.steel,0,1.44,1.8,.4,.04,.42,.26).box(C.wood,0,1.55,1.6,.1,.08,.2);
  B.cyl(C.iron,.34,1.6,1.58,.12,.12,'z',9).cyl(C.iron,-.34,1.6,1.58,.12,.12,'z',9);for(let i=0;i<4;i++)B.rod(C.ochre,[(i-1.5)*.1,1.88,1.3],[(i-1.5)*.16,2.08+.05*(i%2),1.12],.03,.01,5);
  // tail feathers of bent plate
  for(let i=0;i<3;i++)B.box([C.ochre,C.steel,C.rust][i],(i-1)*.3,1.22,-2.14,.26,.42,.05,-.5,0,(1-i)*.2);return B}};
/* belt path of a track: rounded triangle around two end rollers and the raised sprocket */
const beltPath=(()=>{const P=[[-2.15,.34],[-.75,.34],[-1.45,.98]],r=.31,out=[];for(let i=0;i<3;i++){const a=P[i],b=P[(i+1)%3],c=P[(i+2)%3],n=(p,q)=>{const dx=q[0]-p[0],dy=q[1]-p[1],l=hyp(dx,dy);return[dy/l,-dx/l]},n1=n(a,b),n2=n(b,c);out.push([a[0]+n1[0]*r,a[1]+n1[1]*r],[b[0]+n1[0]*r,b[1]+n1[1]*r]);const a1=Math.atan2(n1[1],n1[0]);let da=D.wrap(Math.atan2(n2[1],n2[0])-a1);for(let k=1;k<6;k++){const t=a1+da*k/6;out.push([b[0]+Math.cos(t)*r,b[1]+Math.sin(t)*r])}}
 const len=[0];for(let i=0;i<out.length;i++){const a=out[i],b=out[(i+1)%out.length];len.push(len[i]+hyp(b[0]-a[0],b[1]-a[1]))}const L=len[len.length-1];
 return{L,at(s,o){s=((s%L)+L)%L;let i=0;while(len[i+1]<s)i++;const a=out[i],b=out[(i+1)%out.length],t=(s-len[i])/(len[i+1]-len[i]||1);o.z=a[0]+(b[0]-a[0])*t;o.y=a[1]+(b[1]-a[1])*t;o.a=Math.atan2(b[1]-a[1],b[0]-a[0]);return o}}})();

const NIL=new THREE.Vector3(.001,.001,.001);
const drawBeast=m=>{
 if(!MAT){MAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.12});GLOW=new THREE.MeshStandardMaterial({color:0xfff4da,emissive:0xffe2a0,emissiveIntensity:1.6,roughness:.4})}
 const root=new THREE.Group(),geo=new THREE.Group();root.add(geo);geo.add(BUILD[m.type]().mesh());const lamps=lampMesh(m.lamps,m.type==='duck'?.09:.11);geo.add(lamps);D.scene.add(root);
 const s=m.spec,round=m.wheels.map((w,i)=>i).filter(i=>!m.units[m.wheels[i].u].track),wB=m.type==='tusk'?wheelBricks(.52,.42,C.rust):m.type==='croc'?wheelBricks(.62,.48,C.chrome,14):(()=>{const B=wheelBricks(.46,.36,C.ochre,8);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;B.box(C.wood,0,Math.sin(a)*.46,Math.cos(a)*.46,.42,.05,.2,-a)}return B})();
 const wm=wB.mesh(),wheels=new THREE.InstancedMesh(wm.geometry,MAT,round.length);wheels.castShadow=true;wheels.frustumCulled=false;geo.add(wheels);const P={root,geo,lamps,wheels},M=new THREE.Matrix4(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),p=new V3(),one=new V3(1,1,1),o={};
 if(m.type==='tusk'){const B=new Bricks(12);for(const s of[-1,1]){B.box(C.rust,s*.17,.1,-1.05,.08,.1,2.15).box(C.rust,s*.13,-.12,-1.02,.08,.1,2.1,.0);for(let i=0;i<6;i++)B.box(C.rust2,s*.15,-.01,-.25-i*.34,.05,.05,.38,i%2?.65:-.65)}for(let i=0;i<4;i++)B.box(C.rust,0,.1,-.2-i*.55,.34,.06,.08);B.studs(C.rust,0,.13,-.9,2,8,.24);B.cyl(C.steel,0,0,-2.12,.2,.14,'x',12).cyl(C.iron,0,0,-2.12,.08,.4,'x',8);B.rod(C.steel,[0,.02,-.3],[0,.36,.1],.03);
  P.boom=B.mesh();P.boom.position.copy(TUSK_PIVOT);geo.add(P.boom);const S=new Bricks(13);S.box(C.iron,0,0,0,1.7,.42,.08).box(C.rust,0,.2,.02,1.72,.06,.12);for(let i=0;i<5;i++)S.tooth(C.steel,-.7+i*.35,-.2,0,.16,-1);for(const s of[-1,1])S.rod(C.steel,[s*.5,.1,0],[s*.5,.2,.5],.045);P.spade=S.mesh();geo.add(P.spade);
  const h=new Bricks(14);h.box(C.steel,0,-.05,0,.12,.2,.1).rod(C.iron,[0,-.1,0],[0,-.3,0],.04).rod(C.iron,[0,-.3,0],[0,-.38,.09],.04).rod(C.iron,[0,-.38,.09],[0,-.3,.17],.04,.015).rod(C.iron,[0,.7,0],[0,0,0],.022);P.hook=h.mesh();geo.add(P.hook);
  const t=new Bricks(15);t.box(0x33363a,0,0,0,.42,.05,.15).box(0x24272a,0,.045,0,.42,.05,.05).box(0x3d4145,.13,-.02,0,.05,.09,.09).box(0x3d4145,-.13,-.02,0,.05,.09,.09);P.n=30;P.links=new THREE.InstancedMesh(t.mesh().geometry,MAT,60);P.links.castShadow=true;P.links.frustumCulled=false;geo.add(P.links)}
 if(m.type==='croc'){P.up=BUILD.crocUpper().mesh();P.lo=BUILD.crocLower().mesh();P.eye=new Bricks(24).cyl(0xffffff,.5,.5,.38,.135,.26,'x',12).cyl(0xffffff,.44,.56,.38,.12,.1,'y',12).mesh(new THREE.MeshStandardMaterial({color:0xd06a08,emissive:0xff6a00,emissiveIntensity:1,roughness:.3}));P.up.add(P.eye);geo.add(P.up,P.lo)}
 P.pose=(dt,t)=>{const b=m.body;root.position.copy(b.pos);root.quaternion.copy(b.quat);geo.position.set(-m.off.x,-m.off.y,-m.off.z);lamps.visible=m.lights&&!m.drowned;
  round.forEach((i,k)=>{const w=m.wheels[i],u=m.units[w.u],y=clamp(w.comp-w.x0,-.14,.2);q.setFromAxisAngle(Y,u.steer?-m.st:0);q2.setFromAxisAngle(X,u.turn/w.r);q.multiply(q2);wheels.setMatrixAt(k,M.compose(p.set(w.x,w.y+y,w.z),q,w.off?NIL:one))});wheels.instanceMatrix.needsUpdate=true;
  if(P.boom){P.boom.rotation.x=D.mix(-.1,.98,m.boom);boomTip(m,p);P.hook.position.copy(p);P.hook.visible=!m.rope;P.hook.position.y-=.75;P.hook.rotation.set(Math.sin(t*1.7)*.05,0,Math.sin(t*1.3)*.05);P.spade.position.set(0,D.mix(.85,.12,m.spade),-2.72);
   for(let k=0;k<60;k++){const side=k<30?1:-1,u=m.units[side>0?2:3];beltPath.at(k%30/30*beltPath.L-u.turn,o);q.setFromAxisAngle(X,-o.a);P.links.setMatrixAt(k,M.compose(p.set(side*.86,o.y,o.z),q,one))}P.links.instanceMatrix.needsUpdate=true}
  if(P.up){const j=m.parts.jaw,a=-m.lift*.5,y=1+m.lift*.3,ex=m.rpm*.012*Math.sin(t*40);P.up.visible=P.lo.visible=j;P.up.position.set(0,y,1.75);P.lo.position.set(0,y,1.75);P.up.rotation.x=a-m.jaw*.55+ex;P.lo.rotation.x=a+m.jaw*.42-ex;P.eye.material.emissiveIntensity=m.drowned?.05:.62+.2*Math.sin(t*2.2)+(m.crushT>0||m.bite?.7:0)}};
 return P};
}
