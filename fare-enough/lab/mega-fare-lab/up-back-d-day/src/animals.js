/* animals.js: a donkey, a dog and the raccoons on the bank. Owner: beasts.
   Each one is a walking point with four feet. pos is on the ground between the feet, as for people.
   Feet stay where they are put until the body has moved a stride past them, then step ahead of it. */
D.animals=[];D.raccoonPile={x:-13,z:-21.5,items:[]};
{
const Math=window.Math;                           // a local name: global lookups are slow inside the Node test harness
const V3=THREE.Vector3,G=D.G,clamp=D.clamp,hyp=(a,b)=>Math.sqrt(a*a+b*b),F={},SE={},_a=new V3(),_b=new V3();
/* leg: hip height, half stance width, half stance length, stride. swim: depth at which it floats, back below the surface */
const KIND={
 donkey:{mass:180,hip:.88,wide:.17,long:.42,stride:.62,radius:.5,walk:1.3,run:3,swim:1.15,draft:.95,name:'Donkey'},
 dog:{mass:32,hip:.42,wide:.1,long:.24,stride:.42,radius:.28,walk:2.2,run:5.2,swim:.5,draft:.4,name:'Dog'},
 raccoon:{mass:9,hip:.2,wide:.08,long:.15,stride:.24,radius:.2,walk:1.4,run:2.6,swim:.3,draft:.22,name:'Raccoon'}};
let rng=D.makeRng(1),count=0;

/* push a point of radius r out of machines, obstacles and craft sides */
const solid=(p,r,skip,me)=>{let hit=false;for(const b of D.bodies){if(b===skip||b.held||me&&me.type==='raccoon'&&b.stolen)continue;const dx=p.x-b.pos.x,dz=p.z-b.pos.z;if(dx*dx+dz*dz>30)continue;
  if(b.kind==='cargo'&&b.mass<60)continue;for(const s of b.spheres){b.toWorld(s,_a);const y=_a.y-p.y;if(y<-.1-s.r||y>s.r+.9)continue;const ex=p.x-_a.x,ez=p.z-_a.z,R=r+s.r*.92,d=hyp(ex,ez);if(d<R&&d>1e-4){p.x+=ex/d*(R-d);p.z+=ez/d*(R-d);hit=true}}}
 const q={x:p.x,y:p.y+.4,z:p.z};if(D.hitWalls(q,r,skip)){p.x=q.x;p.z=q.z;hit=true}return hit};
const dist=(a,b)=>hyp(a.x-b.x,a.z-b.z);
/* D.floor written into o, without garbage */
const floorAt=(x,z,top,o)=>{D.ground.sample(x,z,o);o.body=null;o.vx=o.vy=o.vz=0;o.deck=false;for(const fn of D.deck.list){const d=fn(x,z,top);if(d&&d.y>o.y){o.y=d.y;o.nx=d.nx;o.ny=d.ny;o.nz=d.nz;o.vx=d.vx;o.vy=d.vy;o.vz=d.vz;o.body=d.body;o.wet=.3;o.deck=true}}return o};
const F1={},F2={},F3={};
const strandedCargo=b=>!b.held&&!b.towed&&b.kind==='cargo';

class Animal{
 constructor(kind,o){const k=this.k=KIND[kind];this.kind='animal';this.type=kind;this.name=o.name||k.name;this.alive=true;this.body=null;this.mass=k.mass;this.radius=k.radius;
  const x=o.x||0,z=o.z||0,f=D.floor(x,z,o.y!==undefined?o.y+.5:1e9);this.pos={x,y:f.y,z};this.vel={x:0,y:0,z:0};this.yaw=o.yaw??Math.PI;this.home={x,z};this.index=count++;
  this.fed=0;this.mood=0;this.refusing=false;this.nextBalk=20+rng()*30;this.coax=0;this.loads=[];this.afloat=false;this.wetT=0;this.shake=0;this.speak=0;this.job=null;this.t=rng()*3;this.want={x:0,z:0,run:0};this.goal=null;this.deckBody=null;this.task='';
  this.feet=[];for(let i=0;i<4;i++){const h=this.homeFoot(i);this.feet.push({x:h.x,y:f.y,z:h.z,sx:h.x,sz:h.z,sy:f.y,t:1,air:0,lift:0})}}
 homeFoot(i,lead=0){const k=this.k,s=i&1?-1:1,f=i<2?1:-1,sn=Math.sin(this.yaw),cs=Math.cos(this.yaw),lx=s*k.wide,lz=f*k.long;return{x:this.pos.x+cs*lx+sn*lz+this.vel.x*lead,z:this.pos.z-sn*lx+cs*lz+this.vel.z*lead}}
 feed(by){const sec=typeof by==='number'?by:90;this.fed=Math.max(+this.fed||0,sec);this.refusing=false;this.nextBalk=60+rng()*40;this.job=null;if(this.type==='raccoon'&&this.loads.length)this.putDown();D.events.emit('fed',{pos:{...this.pos},entity:this})}
 give(t){this.order=t&&t.type==='go'?{x:t.x,z:t.z}:null;this.job=null}   // orders from the helm
 control(c,dt){const m=hyp(c.steer,c.throttle);this.walk(c.steer,-c.throttle,m>.85,dt)}
 auto(dt){MIND[this.type](this,dt)}
 verbs(){return VERBS[this.type](this)}
 toward(x,z,run,dt){const dx=x-this.pos.x,dz=z-this.pos.z,d=hyp(dx,dz);if(d<.12){this.walk(0,0,false,dt);return d}
  // slide round whatever blocked the last step
  if(this.blocked>0)this.blocked-=dt;const s=this.blocked>0?(this.index&1?1:-1)*1.1:0,c=Math.cos(s),n=Math.sin(s),k=Math.min(1,d*1.5);this.walk((dx*c-dz*n)/d*k,(dx*n+dz*c)/d*k,run,dt);return d}
 /* mx,mz: wanted direction in the world, length 0..1 */
 walk(mx,mz,run,dt){const k=this.k,p=this.pos,v=this.vel;let sp=run?k.run:k.walk;
  if(this.type==='donkey'){sp/=1+.3*this.loads.length;if(this.refusing||this.shake>0)sp=0}else if(this.shake>0)sp=0;
  if(this.type==='raccoon'&&this.loads.length)sp*=clamp(14/(8+this.loads[0].mass),.32,.8);
  D.sea.sample(p.x,p.z,SE);const f=floorAt(p.x,p.z,p.y+.55,F1),aboard=f.deck&&D.inHull?.(p.x,p.y+.2,p.z),depth=aboard?0:Math.max(0,SE.eta-f.y),swim=depth>k.swim;
  if(swim)sp=Math.min(sp,k.walk*.62);else sp*=1-.5*D.sm(k.hip*.4,k.swim,depth);
  const fx=swim?SE.u||0:f.vx,fz=swim?SE.w||0:f.vz,a=1-Math.exp(-(swim?2.5:9)*dt);v.x+=(mx*sp+fx-v.x)*a;v.z+=(mz*sp+fz-v.z)*a;
  if(!swim&&depth>.12){const g=clamp(depth/k.swim)*.5*dt;v.x+=((SE.u||0)-v.x)*g;v.z+=((SE.w||0)-v.z)*g}
  const ox=p.x,oz=p.z;p.x+=v.x*dt;p.z+=v.z*dt;const m=hyp(mx,mz);
  const g=floorAt(p.x,p.z,p.y+.55,F2);if(!g.deck&&g.ny<.45&&g.y>p.y){p.x=ox;p.z=oz}
  for(const o of D.animals)if(o!==this){const dx=p.x-o.pos.x,dz=p.z-o.pos.z,d=hyp(dx,dz)||.01,R=k.radius+o.k.radius;if(d<R){p.x+=(dx||.01)/d*(R-d)*.2;p.z+=dz/d*(R-d)*.2}}
  if(solid(p,k.radius,null,this)&&m>.3){this.blocked=.7;this.bumped=(this.bumped||0)+1}
  p.x=clamp(p.x,-46,46);if(m>.1&&sp){const w=Math.atan2(mx,mz);this.yaw=D.wrap(this.yaw+clamp(D.wrap(w-this.yaw),-6*dt,6*dt))}
  const h=floorAt(p.x,p.z,p.y+.55,F2);D.sea.sample(p.x,p.z,SE);const dep=h.deck&&aboard?0:Math.max(0,SE.eta-h.y);this.afloat=dep>k.swim;
  const y=this.afloat?SE.eta-k.draft:h.y;p.y=y>p.y?D.damp(p.y,y,14,dt):Math.max(y,p.y-(this.fall=Math.min(6,(this.fall||0)+G*dt))*dt);if(p.y<=y+.01)this.fall=0;
  if(h.body&&!this.afloat&&p.y<y+.1){const M=this.mass+this.loads.reduce((s,b)=>s+b.mass,0);h.body.push(0,-M*G,0,p.x,p.y,p.z)}this.deckBody=h.body||null;this.depth=dep;
  this.speed=hyp(v.x-(swim?fx:h.vx||0),v.z-(swim?fz:h.vz||0));this.stepFeet(dt,h)}
 stepFeet(dt,h){const k=this.k,F_=this.feet;if(this.afloat){this.paddle=(this.paddle||0)+dt*9;for(let i=0;i<4;i++){const f=F_[i],q=this.homeFoot(i),a=this.paddle+(i===0||i===3?0:Math.PI);f.x=q.x+Math.sin(this.yaw)*Math.sin(a)*k.stride*.3;f.z=q.z+Math.cos(this.yaw)*Math.sin(a)*k.stride*.3;f.y=this.pos.y+k.hip*(.1+.12*Math.cos(a));f.t=1}return}
  const dv=h.vx||0,dw=h.vz||0,T=clamp(k.stride*.45/Math.max(.3,this.speed),.07,.28);                    // a faster body makes quicker steps
  // diagonal pairs take turns; the pair left furthest behind goes next
  let next=-1,worst=0,busy=false;for(let i=0;i<4;i++){const f=F_[i];if(f.t<1){busy=true;break}const q=this.homeFoot(i),far=hyp(f.x-q.x,f.z-q.z);if(far>worst){worst=far;next=i===0||i===3?0:1}}
  if(!busy&&next>=0&&worst>(this.speed>.15?k.stride*.3:k.stride*.2))for(const i of next?[1,2]:[0,3]){const f=F_[i];f.t=0;f.T=T;f.sx=f.x;f.sy=f.y;f.sz=f.z}
  for(let i=0;i<4;i++){const f=F_[i],q=this.homeFoot(i);if(hyp(f.x-q.x,f.z-q.z)>k.stride*3){f.x=q.x;f.z=q.z;f.y=this.pos.y;f.t=1}}   // it was put somewhere else
  for(let i=0;i<4;i++){const f=F_[i];if(f.t<1){f.t=Math.min(1,f.t+dt/f.T);const q=this.homeFoot(i,.5*k.stride/Math.max(.6,this.speed)*(this.speed>.15?1:0)),s=D.sm(0,1,f.t);f.x=D.mix(f.sx,q.x,s);f.z=D.mix(f.sz,q.z,s);const g=floorAt(f.x,f.z,this.pos.y+.4,F3);f.y=D.mix(f.sy,g.y,s)+Math.sin(Math.PI*f.t)*k.hip*.22;
    if(f.t===1){f.y=g.y;if(i===(this.last=((this.last||0)+1)%4)&&this.type==='donkey')D.events.emit('foot',{pos:{x:f.x,y:f.y,z:f.z},wet:g.wet||0,hard:g.deck?1:g.pack??.7,load:this.mass*G/2})}}
   else{f.x+=dv*dt;f.z+=dw*dt;if(h.deck)f.y=D.damp(f.y,this.pos.y,20,dt)}}}
 /* carrying */
 pick(b){if(!D.takeBody(b,this))return false;this.loads.push(b);b.towed=null;D.events.emit('grab',{pos:{...b.pos},impulse:80,entity:this,body:b});return true}
 putDown(i=this.loads.length-1,at){const b=this.loads[i];if(!b)return null;this.loads.splice(i,1);D.releaseBody(b);const s=Math.sin(this.yaw),c=Math.cos(this.yaw);if(at){b.pos.x=at.x;b.pos.z=at.z;b.pos.y=at.y}else{const d=this.type==='donkey'?.95:.5,sd=this.type==='donkey'?1:0;b.pos.x=this.pos.x+(sd?c*d:s*d);b.pos.z=this.pos.z+(sd?-s*d:c*d);b.pos.y=D.floor(b.pos.x,b.pos.z,this.pos.y+.6).y+b.size.y/2+.03}b.vel.set(this.vel.x,0,this.vel.z);b.sync();D.events.emit('drop',{pos:{...b.pos},impulse:b.mass,entity:this,body:b});return b}
 carryLoads(){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),k=this.k;for(let i=0;i<this.loads.length;i++){const b=this.loads[i];let lx=0,ly=0,lz=0;if(this.type==='donkey'){lx=(i?-1:1)*(.27+Math.min(b.size.x,b.size.z)*.42);ly=k.hip+.02;lz=-.08}else if(this.type==='raccoon'){ly=.34+b.size.y/2;lz=.02}else{ly=k.hip*.95;lz=k.long+.28}
   b.pos.set(this.pos.x+c*lx+s*lz,this.pos.y+ly,this.pos.z-s*lx+c*lz);b.quat.setFromAxisAngle(UP,this.yaw+(this.type==='donkey'&&b.size.x>b.size.z?Math.PI/2:0));b.vel.set(this.vel.x,0,this.vel.z);b.sync()}}
 step(dt){this.t+=dt;if(this.fed===true)this.fed=90;if(this.fed>0)this.fed=Math.max(0,this.fed-dt);if(this.speak>0)this.speak-=dt;
  for(let i=this.loads.length-1;i>=0;i--)if(!D.bodies.includes(this.loads[i]))this.loads.splice(i,1);
  // someone standing by with a feed task feeds it
  if(!this.fed&&(D.tick+this.index*7)%20===0)for(const p of D.people)if(p.task&&p.task.type==='feed'&&p.task.animal===this&&dist(p.pos,this.pos)<1.7){this.feed();break}
  if(this.depth>.1)this.wetT=Math.min(4,this.wetT+dt);else if(this.wetT>0){if(this.wetT>1.2&&this.type==='dog'&&!this.shake&&this.depth<.02&&!this.deckBody){this.shake=1.1;this.wetT=0;D.events.emit('splash',{pos:{x:this.pos.x,y:this.pos.y+.4,z:this.pos.z},impulse:60,size:.3})}else this.wetT=Math.max(0,this.wetT-dt*.1)}
  if(this.shake>0){this.shake=Math.max(0,this.shake-dt);if(D.tick%4===0&&D.spray){const a=this.t*17;D.spray.burst(this.pos.x,this.pos.y+.45,this.pos.z,Math.cos(a)*2.2,1.6,Math.sin(a)*2.2,3,.05)}}}
}
const UP=new V3(0,1,0);

/* ---------- what each one wants ---------- */
const nearCargo=(a,r,ok)=>{let best=null,bd=r;for(const b of D.cargo){if(!strandedCargo(b)||!D.bodies.includes(b)||!ok(b))continue;const d=dist(b.pos,a.pos);if(d<bd){bd=d;best=b}}return best};
const floating=b=>{D.sea.sample(b.pos.x,b.pos.z,SE);return SE.depth>.25&&b.pos.y>SE.eta-.8};
const anyone=(p,r)=>{for(const q of D.people)if(dist(q.pos,p)<r)return q;for(const m of D.beasts)if(m===D.active&&dist(m.pos,p)<r+1)return m;return null};
const MIND={
 donkey(a,dt){ // walks off the craft with its load, up to the hard track, then ferries what is lying about
  a.balk(dt);const p=a.pos;
  if(a.wait&&!a.order)return a.walk(0,0,false,dt);if(a.order){if(a.toward(a.order.x,a.order.z,false,dt)<.6)a.order=null;return}
  const c=a.deckBody?.kind==='craft'&&D.crafts.find(c=>c.body===a.deckBody);if(c){if(c.ramp<.92)return a.walk(0,0,false,dt);const l=c.body.toLocal(_a.set(p.x,p.y,p.z),_b),w=c.body.toWorld({x:0,y:0,z:l.z+3},_a);a.toward(w.x,w.z,false,dt);return}
  if(a.loads.length&&(a.loads.length>1||!a.job)){if(p.z>-25.5){a.toward(p.x,-27,false,dt);return}if((a.dropT=(a.dropT||0)+dt)>.7){a.dropT=0;a.putDown()}return a.walk(0,0,false,dt)}
  if(!a.job||a.job.held||!D.bodies.includes(a.job))a.job=D.tick%30===a.index%30?nearCargo(a,30,b=>b.mass<=95&&b.pos.z>-23&&!b.stolen&&!floating(b)):null;
  if(a.job){if(a.toward(a.job.pos.x,a.job.pos.z,false,dt)<1.05){a.pick(a.job);a.job=null}return}
  if(p.z>-18)a.toward(p.x,-25,false,dt);else a.walk(0,0,false,dt)},
 dog(a,dt){ // brings floating cargo in, keeps to the crew otherwise
  const p=a.pos;let b=a.job;if(a.wait&&!a.order)return a.walk(0,0,false,dt);if(a.order){if(a.toward(a.order.x,a.order.z,true,dt)<.6)a.order=null;return}
  if(a.tow){b=a.tow;const to=anyone({x:p.x,z:-15},12),x=to?to.pos.x+1:p.x;a.toward(x,-19,true,dt);if(b.pos.z<-16.5)a.letGo();return}
  if(!b||b.held||b.towed&&b.towed!==a||!D.bodies.includes(b))a.job=b=(D.tick+a.index)%30===0?nearCargo(a,55,b=>b.mass<=60&&floating(b)):null;
  if(b){a.toward(b.pos.x,b.pos.z,true,dt);if(dist(b.pos,p)<.75+Math.max(b.size.x,b.size.z)*.5)a.seize(b);return}
  for(const r of D.animals)if(r.type==='raccoon'&&r.loads.length&&!r.fed&&dist(r.pos,p)<14){a.toward(r.pos.x,r.pos.z,true,dt);if(dist(r.pos,p)<3&&a.speak<=0)a.bark();return}
  const f=anyone(p,40);if(f&&dist(f.pos,p)>3.2)a.toward(f.pos.x+1.2,f.pos.z+.8,dist(f.pos,p)>7,dt);else a.walk(0,0,false,dt)},
 raccoon(a,dt){
  const p=a.pos,pile=D.raccoonPile;
  if(a.scare>0){a.scare-=dt;return void a.toward(a.home.x+(p.x-a.home.x)*.2,-23.5,true,dt)}
  if(a.loads.length){const b=a.loads[0];
   if(a.fed>0){if(a.toward(p.x*.96,-26.5,true,dt)<1.2||p.z<-25.6){a.putDown();b.helped=true;b.stolen=false}return}                    // helping: up to the hard track
   const s=slot(b);if(a.toward(s.x,s.z,true,dt)<.55){const n=pile.items.filter(q=>D.bodies.includes(q)&&q.stolen);a.putDown(0,{x:s.x,y:s.y+b.size.y/2+.04,z:s.z});b.stolen=true;n.push(b);pile.items=n}return}
  if(!a.job||a.job.held||!D.bodies.includes(a.job)||a.fed>0===!!a.job._mine)a.job=null;
  if(!a.job&&(D.tick+a.index*11)%40===0)a.job=a.fed>0?nearCargo(a,40,b=>b.mass<=95&&!b.helped&&!floating(b)&&!taken(a,b)&&b.pos.z>-24.5):nearCargo(a,30,b=>b.mass<=95&&!b.stolen&&!b.helped&&unattended(b)&&!taken(a,b)),a.job&&(a.job._mine=!(a.fed>0));
  if(a.job){if(!a.fed&&!unattended(a.job)){a.job=null;return}const b=a.job;if(a.toward(b.pos.x,b.pos.z,true,dt)<.42+Math.max(b.size.x,b.size.z)*.5){if(a.fed>0&&b.stolen)pile.items=pile.items.filter(q=>q!==b);if(a.pick(b)&&!a.fed){D.events.emit('steal',{pos:{...b.pos},entity:a,body:b,impulse:60})}a.job=null}return}
  const w=a.t*.35+a.index*2.1;a.toward(a.home.x+Math.sin(w)*1.6,a.home.z+Math.cos(w*1.3)*.8,false,dt)}};
const taken=(a,b)=>D.animals.some(o=>o!==a&&o.job===b);
/* unattended: on the bank between the tide line and the hard track, at rest, and nobody within five metres */
const unattended=b=>{D.sea.sample(b.pos.x,b.pos.z,SE);return SE.depth<.05&&b.pos.z<-13&&b.pos.z>-24.5&&hyp(b.vel.x,b.vel.z)<.4&&!b.fixed&&!anyone(b.pos,5)};
/* the pile grows as a stack of rings, four to a layer */
const slot=b=>{const P=D.raccoonPile,n=P.items.filter(q=>D.bodies.includes(q)&&q.stolen&&q!==b).length,layer=n/4|0,i=n%4,r=layer?.42:.6,a=i*Math.PI/2+layer*.8,x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r;let y=D.ground.sample(x,z,F).y;for(const q of P.items)if(q!==b&&q.stolen&&hyp(q.pos.x-x,q.pos.z-z)<(q.size.x+b.size.x)*.45)y=Math.max(y,q.pos.y+q.size.y/2);return{x,y,z}};
Object.assign(Animal.prototype,{
 /* a donkey stops at deep water, on ramps, or just because. Food or three pats gets it going. */
 balk(dt){if(this.type!=='donkey')return;if(this.fed>0){this.refusing=false;return}if(this.refusing)return;this.nextBalk-=dt*(this.depth>.45?4:1)*(this.speed>.2||this.depth>.45?1:0);if(this.nextBalk<=0){this.refusing=true;this.coax=0;this.nextBalk=35+rng()*45;D.events.emit('say',{entity:this,text:'No'});this.bray()}},
 pat(){if(!this.refusing)return;if(++this.coax>=3){this.refusing=false;D.events.emit('say',{entity:this,text:'Fine'})}},
 bray(){this.speak=1.3;D.events.emit('bray',{pos:{...this.pos},impulse:100,entity:this})},
 bark(){this.speak=.45;D.events.emit('bark',{pos:{...this.pos},impulse:60,entity:this});for(const r of D.animals)if(r.type==='raccoon'&&!r.fed&&dist(r.pos,this.pos)<6){r.scare=4;r.job=null;if(r.loads.length)r.putDown()}},
 seize(b){this.tow=b;b.towed=this;b.sleep=false;this.job=null;this.rel=Math.max(b.size.x,b.size.z)*.5+this.k.long+.25;D.events.emit('grab',{pos:{...b.pos},impulse:60,entity:this,body:b})},
 letGo(){if(this.tow){this.tow.towed=null;D.events.emit('drop',{pos:{...this.tow.pos},impulse:this.tow.mass,entity:this,body:this.tow});this.tow=null}},
 /* the dog holds a thing in its teeth and pulls; the thing keeps floating, dragging and bumping on its own */
 drag(dt){const b=this.tow;if(!b)return;if(!D.bodies.includes(b)||b.held){b.towed=null;this.tow=null;return}const dx=this.pos.x-b.pos.x,dz=this.pos.z-b.pos.z,d=hyp(dx,dz)||1,x=d-this.rel;if(d>3){this.letGo();return}if(x<=0)return;b.sleep=false;
  const rv=(this.vel.x-b.vel.x)*dx/d+(this.vel.z-b.vel.z)*dz/d,T=clamp(b.mass*(28*x+7*rv),0,420);b.F.x+=dx/d*T;b.F.z+=dz/d*T;b.F.y+=T*.35;const k=Math.min(.8,T/this.mass*dt);this.vel.x-=dx/d*k*.6;this.vel.z-=dz/d*k*.6}});

const reach=(a,r,m)=>nearCargo(a,r,b=>b.mass<=m);
const VERBS={
 donkey(a){if(a.refusing)return[{key:'a',label:'Coax',icon:'pat',on:true,run:d=>{if(d)a.pat()}},{key:'b',label:'Bray',icon:'bray',on:true,run:d=>{if(d)a.bray()}}];const t=a.loads.length<2&&reach(a,2,95);
  return[{key:'a',label:'Load',icon:'grab',on:!!t,run:d=>{if(d){const t=a.loads.length<2&&reach(a,2,95);t&&a.pick(t)}}},{key:'b',label:'Unload',icon:'drop',on:a.loads.length>0,run:d=>{if(d)a.putDown()}},{key:'c',label:'Bray',icon:'bray',on:true,run:d=>{if(d)a.bray()}}]},
 dog(a){const t=!a.tow&&reach(a,1.8,60);return[a.tow?{key:'a',label:'Drop it',icon:'drop',on:true,run:d=>{if(d)a.letGo()}}:{key:'a',label:'Fetch',icon:'grab',on:!!t,run:d=>{if(d){const t=reach(a,1.8,60);t&&a.seize(t)}}},{key:'b',label:'Bark',icon:'bark',on:true,run:d=>{if(d)a.bark()}}]},
 raccoon(){return[]}};

D.makeAnimal=(kind,o={})=>{if(!KIND[kind])return null;if(kind==='raccoon'&&!D.animals.some(a=>a.type==='raccoon')){const x=clamp(o.x||0,-38,38);D.raccoonPile.x=Math.abs(x)<9?(x<0?-9:9):x}   // the first one picks the spot
 const a=D.addEntity(new Animal(kind,o));D.animals.push(a);return a};
D.mod({name:'animals',order:42,init(){rng=D.makeRng(D.seed^0x5a17);if(D.scene)makeMeshes()},reset(){D.animals.length=0;count=0;rng=D.makeRng(D.seed^0x5a17);D.raccoonPile.items=[]},
 step(dt){for(const a of D.animals){a.step(dt);if(a===D.active)a.balk(dt);a.drag(dt)}},post(){for(const a of D.animals)a.carryLoads();const P=D.raccoonPile;if(D.tick%30===0&&P.items.length)P.items=P.items.filter(b=>{const ours=D.bodies.includes(b)&&!(b.held&&b.held.type!=='raccoon')&&hyp(b.pos.x-P.x,b.pos.z-P.z)<3;if(!ours)b.stolen=false;return ours})/* taken back: no longer stolen */},frame(dt,t){if(cubes)drawAll(t)}});

/* ---------- drawing: every animal is a stack of instanced bricks, two draw calls for all of them ---------- */
let cubes=null,studs=null,nc=0,ns=0;const MAXC=420,MAXS=160,M=new THREE.Matrix4(),L=new THREE.Matrix4(),R0=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new V3(),P=new V3(),CO=new THREE.Color(),EU=new THREE.Euler();
const makeMeshes=()=>{const mat=new THREE.MeshStandardMaterial({roughness:.8});cubes=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,MAXC);studs=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,8),mat,MAXS);for(const m of[cubes,studs]){m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.setColorAt(0,CO.set(0xffffff));D.scene.add(m)}};
const put=(base,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,stud=0)=>{if(nc>=MAXC)return;L.compose(P.set(x,y,z),Q.setFromEuler(EU.set(rx,ry,rz)),S.set(w,h,d));cubes.setMatrixAt(nc,M.multiplyMatrices(base,L));cubes.setColorAt(nc++,CO.set(c));
 if(stud){const nx=Math.max(1,Math.round(w/stud)),nz=Math.max(1,Math.round(d/stud));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){if(ns>=MAXS)return;L.compose(P.set((i-(nx-1)/2)*stud,h/2+stud*.12,(j-(nz-1)/2)*stud).applyQuaternion(Q).add(_a.set(x,y,z)),Q,S.set(stud*.3,stud*.26,stud*.3));studs.setMatrixAt(ns,M.multiplyMatrices(base,L));studs.setColorAt(ns++,CO.set(c))}}};
const joint=(base,x,y,z,rx,ry=0,rz=0)=>new THREE.Matrix4().compose(P.set(x,y,z),Q.setFromEuler(EU.set(rx,ry,rz)),S.set(1,1,1)).premultiply(base);
/* two-bone leg from hip to the planted foot, knee bending back (behind) or forward */
const leg=(a,base,inv,i,w,c1,c2,hy)=>{const k=a.k,f=a.feet[i],s=i&1?-1:1,fr=i<2,hz=(fr?1:-1)*k.long;P.set(f.x,f.y,f.z).applyMatrix4(inv);const fx=P.x,fy=P.y,fz=P.z,dy=fy+w*.35-hy,dz=fz-hz,l=k.hip*.55,D_=Math.min(hyp(dy,dz),l*1.98),A=Math.atan2(dz,-dy),b=Math.acos(clamp(D_/(2*l),-1,1)),up=A+(fr?-b:b)*(1),lo=A-(fr?-b:b),x=s*k.wide+(fx-s*k.wide)*.5;
 const ky=hy-Math.cos(up)*l,kz=hz+Math.sin(up)*l;put(base,c1,x,(hy+ky)/2,(hz+kz)/2,w*1.25,l*1.05,w*1.35,-up);const ey=ky-Math.cos(lo)*l,ez=kz+Math.sin(lo)*l;put(base,c1,x,(ky+ey)/2,(kz+ez)/2,w*.95,l*1.02,w,-lo);put(base,c2,x,ey-w*.05,ez+w*.15,w*1.15,w*.6,w*1.5)};
const INV=new THREE.Matrix4();
const drawAll=t=>{nc=ns=0;for(const a of D.animals){const p=a.pos,k=a.k,sh=a.shake>0?Math.sin(a.t*48)*.32*Math.min(1,a.shake*2):0,bob=Math.sin((a.feet[0].t<1?a.feet[0].t:a.feet[1].t)*Math.PI)*k.hip*.03,sw=a.afloat?-.12:0;
  R0.compose(P.set(p.x,p.y+bob,p.z),Q.setFromEuler(EU.set(sw,a.yaw,sh,'YXZ')),S.set(1,1,1));EU.order='XYZ';INV.copy(R0).invert();DRAW[a.type](a,R0.clone(),INV,t)}
 cubes.count=nc;studs.count=ns;for(const m of[cubes,studs]){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}};
const DRAW={
 donkey(a,b,inv,t){const g=0x6f6961,d=0x4a4540,w=0xc9bfae,h=.88;for(let i=0;i<4;i++)leg(a,b,inv,i,.13,g,0x2a2725,h);
  put(b,g,0,h+.12,0,.44,.44,1.1,0,0,0,.2);put(b,w,0,h-.08,0,.38,.1,.8);put(b,d,0,h+.36,.1,.07,.04,.7);
  // pack saddle
  put(b,0x8c6b45,0,h+.38,-.08,.5,.09,.46);put(b,0xf26a1b,0,h+.33,-.08,.47,.06,.62);for(const s of[-1,1])put(b,0x5e4630,s*.24,h+.14,-.08,.05,.42,.4);
  const no=a.refusing?.25:0,br=a.speak>0?-.35+Math.sin(a.t*22)*.07:0,n=joint(b,0,h+.24,.5,-.75+no+br+Math.sin(t*.9+a.index)*.03,a.refusing?Math.sin(a.t*2.4)*.35:0);put(n,g,0,.1,.26,.24,.28,.62);put(n,d,0,.27,.22,.07,.1,.56);
  const q=joint(n,0,.14,.56,.95);put(q,g,0,.02,.16,.27,.28,.42,0,0,0,.18);put(q,w,0,-.03,.46,.23,.22,.24);put(q,w,0,-.17-(a.speak>0?.06+.05*Math.sin(a.t*22):0),.4,.18,.07,.26);for(const s of[-1,1]){put(q,d,s*.1,.34,.0,.08,.42,.06,-.25-no*2,0,-s*(.18+no));put(q,0x141210,s*.14,.07,.24,.02,.06,.06);put(q,0x2a2725,s*.06,.0,.585,.04,.05,.01)}
  const tl=joint(b,0,h+.24,-.55,.35+Math.sin(t*2.1+a.index)*.12,0,Math.sin(t*1.6)*.2);put(tl,g,0,-.2,0,.06,.4,.06);put(tl,d,0,-.45,0,.09,.16,.09)},
 dog(a,b,inv,t){const g=0xb58a55,d=0x6b4a2c,w=0xe4d8c0,h=.42;for(let i=0;i<4;i++)leg(a,b,inv,i,.075,g,w,h);
  put(b,g,0,h+.07,0,.23,.23,.62,0,0,0,.12);put(b,d,0,h+.17,-.05,.24,.07,.38);put(b,w,0,h-.02,.24,.2,.14,.18);put(b,0xf26a1b,0,h+.16,.33,.2,.18,.05,-.4);
  const n=joint(b,0,h+.24,.4,a.tow?.25:-.05+(a.speak>0?-.3:0));put(n,g,0,.03,.06,.22,.21,.22,0,0,0,.11);put(n,w,0,-.03,.24,.12,.11,.18);put(n,0x1a1614,0,.02,.335,.06,.05,.03);put(n,w,0,-.1-(a.speak>0?.04:0),.22,.09,.03,.15);for(const s of[-1,1]){put(n,d,s*.12,.04,.02,.05,.17,.1,0,0,s*.2);put(n,0x141210,s*.065,.07,.172,.035,.035,.01)}
  const wg=Math.sin(t*(a.job||a.tow?16:9))*.5,tl=joint(b,0,h+.16,-.31,.75,wg);put(tl,g,0,.0,-.16,.06,.06,.32);put(tl,w,0,0,-.34,.06,.06,.08)},
 raccoon(a,b,inv,t){const g=0x77736c,d=0x24211f,w=0xd9d2c4,h=.2;for(let i=0;i<4;i++)leg(a,b,inv,i,.055,d,d,h);
  put(b,g,0,h+.07,-.02,.2,.19,.38,0,0,0,.1);const up=a.loads.length?-.5:0,n=joint(b,0,h+.16,.2,up);put(n,g,0,.02,.05,.2,.16,.16,0,0,0,.1);put(n,d,0,.025,.135,.205,.055,.02);put(n,w,0,-.035,.16,.09,.07,.11);put(n,d,0,-.015,.22,.035,.035,.02);for(const s of[-1,1]){put(n,d,s*.075,.12,.02,.055,.07,.03);put(n,w,s*.05,.027,.147,.025,.025,.01)}
  const tl=joint(b,0,h+.1,-.2,.5+Math.sin(t*2+a.index)*.12,Math.sin(t*1.4+a.index*2)*.35);for(let i=0;i<5;i++)put(tl,i&1?d:g,0,0,-.05-i*.075,.1,.1,.075)}};
}
