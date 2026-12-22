/* PROPS. Scrap obstacles and cargo: rigid bodies that sleep until something touches them. Owner: beach builder.
   A flat thing lying still (plate, crushed slab) becomes part of the ground through D.ground.cover, so wheels and feet ride over it.
   Wake one by hand with D.wake(body). body.crush(newtons) returns the new pieces, or null if it held. */
D.obstacles=[];D.cargo=[];
{
const Math=window.Math;
const q3=1/Math.sqrt(3),ring=(n,r,y,o=0)=>Array.from({length:n},(_,i)=>({x:Math.cos((i+o)/n*6.2832)*r,y,z:Math.sin((i+o)/n*6.2832)*r}));
const quad=(x,y,z)=>[{x,y,z},{x:-x,y,z},{x,y,z:-z},{x:-x,y,z:-z}];
/* three beam directions of a welded cross, standing on three tips */
const AX=[0,1,2].map(i=>{const a=i*2.0944,s=Math.sqrt(2/3);return{x:Math.cos(a)*s,y:q3,z:Math.sin(a)*s}}),HB=1.12;
const tips=AX.flatMap(a=>[{x:a.x*HB,y:a.y*HB,z:a.z*HB},{x:-a.x*HB,y:-a.y*HB,z:-a.z*HB}]);
/* mass kg; sit = centre height over the sand; pts = what touches sand; area = m2 under one point; float = [{x,y,z,v m3,r}]; drag = wetted face m2; crush = newtons it stands */
const SPEC={
 cross:{ob:1,mass:640,size:{x:1.8,y:1.8,z:1.8},sit:HB*q3-.03,pts:tips,area:.05,spheres:[{x:0,y:0,z:0,r:.5},...tips.map(t=>({x:t.x*.8,y:t.y*.8,z:t.z*.8,r:.2}))],drag:.9,mu:.75,crush:26e3,into:[['slab',460],['plate',180]],
  walls:[{x1:-.6,z1:-.6,x2:.6,z2:.6,y0:-.7,y1:1},{x1:-.6,z1:.6,x2:.6,z2:-.6,y0:-.7,y1:1}]},
 stake:{ob:1,mass:170,size:{x:.4,y:3,z:.4},sit:.72,pts:[...ring(3,.14,1.45),...ring(3,.14,-1.45),{x:0,y:0,z:.16}],area:.04,spheres:[-1.1,-.4,.4,1.1].map(y=>({x:0,y,z:0,r:.2})),drag:.45,mu:.7,crush:9e3,into:[['plate',170]],rooted:1,
  walls:[{x1:-.1,z1:0,x2:.1,z2:0,y0:-1.4,y1:1.4}]},
 tyres:{ob:1,mass:150,size:{x:1.1,y:1.2,z:1.1},sit:.58,pts:[...ring(6,.46,-.6),...ring(6,.46,.6,.5),...ring(4,.55,0,.25)],area:.06,spheres:[-.33,0,.33].map(y=>({x:0,y,z:0,r:.54})),float:[{x:0,y:-.35,z:0,v:.17,r:.32},{x:0,y:.35,z:0,v:.17,r:.32}],drag:.9,mu:.8,crush:14e3,into:[['bale',90],['bale',60]],
  walls:[{x1:-.3,z1:-.3,x2:.3,z2:.3,y0:-.7,y1:.7},{x1:-.3,z1:.3,x2:.3,z2:-.3,y0:-.7,y1:.7}]},
 bus:{ob:1,mass:5200,size:{x:2.4,y:2,z:7.6},sit:.35,pts:[...quad(1,-.4,3.4),...quad(1,-.4,1.2)],area:.8,spheres:[-3,-1.5,0,1.5,3].flatMap(z=>[{x:-.35,y:0,z,r:.9},{x:.35,y:0,z,r:.9}]),drag:7,mu:.95,crush:95e3,into:[['slab',1300],['slab',1300],['bale',900],['bale',900],['plate',800]],big:1,
  walls:[{x1:-1.2,z1:-3.8,x2:1.2,z2:-3.8,y0:-1,y1:1.4},{x1:1.2,z1:-3.8,x2:1.2,z2:3.8,y0:-1,y1:1.4},{x1:1.2,z1:3.8,x2:-1.2,z2:3.8,y0:-1,y1:1.4},{x1:-1.2,z1:3.8,x2:-1.2,z2:-3.8,y0:-1,y1:1.4}]},
 wreck:{ob:1,mass:6400,size:{x:3.2,y:1.6,z:6.4},sit:.42,pts:[...quad(1.3,-.5,2.7),...quad(1.3,-.5,.9)],area:1,spheres:[-2.3,-.8,.8,2.3].flatMap(z=>[{x:-.75,y:-.05,z,r:.85},{x:.75,y:-.05,z,r:.85}]),drag:7,mu:.95,crush:120e3,into:[['slab',1700],['slab',1700],['bale',1200],['bale',1000],['plate',800]],big:1,
  walls:[{x1:-1.6,z1:-3.2,x2:1.6,z2:-3.2,y0:-1,y1:1},{x1:1.6,z1:-3.2,x2:1.6,z2:2.4,y0:-1,y1:1},{x1:1.6,z1:2.4,x2:-1.6,z2:3.2,y0:-1,y1:1},{x1:-1.6,z1:3.2,x2:-1.6,z2:-3.2,y0:-1,y1:1}]},
 pail:{mass:9,size:{x:.34,y:.38,z:.34},sit:.19,pts:[...ring(4,.13,-.19),...ring(4,.17,.19,.5)],area:.03,spheres:[{x:0,y:0,z:0,r:.2}],float:[{x:0,y:.02,z:0,v:.032,r:.18}],drag:.09,mu:.6},
 crate:{mass:85,size:{x:.8,y:.7,z:.8},sit:.35,pts:[...quad(.4,-.35,.4),...quad(.4,.35,.4)],area:.12,spheres:[...quad(.2,0,.2).map(p=>({...p,r:.27})),{x:0,y:0,z:0,r:.4}],float:quad(.24,0,.24).map(p=>({...p,v:.11,r:.33})),drag:.5,mu:.6},
 drum:{mass:38,size:{x:.6,y:.9,z:.6},sit:.45,pts:[...ring(6,.3,-.45),...ring(6,.3,.45)],area:.04,spheres:[{x:0,y:-.2,z:0,r:.3},{x:0,y:.2,z:0,r:.3}],float:[{x:0,y:-.24,z:0,v:.115,r:.27},{x:0,y:.24,z:0,v:.115,r:.27}],drag:.4,mu:.5},
 generator:{mass:235,size:{x:.8,y:.8,z:1.2},sit:.4,pts:[...quad(.38,-.4,.55),...quad(.38,.4,.55)],area:.14,spheres:[{x:0,y:0,z:-.28,r:.4},{x:0,y:0,z:.28,r:.4}],float:[{x:0,y:0,z:0,v:.12,r:.4}],drag:.7,mu:.65},
 griddle:{mass:120,size:{x:.9,y:.5,z:1.3},sit:.3,pts:[...quad(.4,-.3,.55),...quad(.42,.2,.6)],area:.05,spheres:[{x:0,y:0,z:-.35,r:.28},{x:0,y:0,z:.35,r:.28}],float:[{x:0,y:0,z:0,v:.03,r:.2}],drag:.4,mu:.6},
 plate:{mass:62,size:{x:1.2,y:.08,z:3},sit:.04,pts:[...quad(.58,0,1.45),{x:.58,y:0,z:0},{x:-.58,y:0,z:0}],area:.4,spheres:[-1.1,-.4,.4,1.1].map(z=>({x:0,y:0,z,r:.22})),float:[{x:0,y:0,z:0,v:.008,r:.05}],drag:.5,mu:.7,floor:{hx:.6,hz:1.5,h:.07}},
 slab:{mass:460,size:{x:2.2,y:.34,z:3.2},sit:.15,pts:[...quad(1,-.12,1.5),{x:1,y:-.12,z:0},{x:-1,y:-.12,z:0},...quad(.9,.15,.6)],area:.8,spheres:[-1,0,1].flatMap(z=>[{x:-.6,y:-.05,z,r:.3},{x:.6,y:-.05,z,r:.3}]),float:[{x:0,y:0,z:0,v:.06,r:.15}],drag:1,mu:.85,floor:{hx:1.1,hz:1.6,h:.3,bevel:1}},
 bale:{mass:300,size:{x:.9,y:.7,z:.9},sit:.35,pts:[...quad(.42,-.35,.42),...quad(.42,.35,.42)],area:.2,spheres:[...quad(.2,0,.2).map(p=>({...p,r:.3})),{x:0,y:0,z:0,r:.42}],float:[{x:0,y:0,z:0,v:.08,r:.35}],drag:.6,mu:.8}};
const so={},go={},v1=new THREE.Vector3(),v2=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),qt=new THREE.Quaternion(),EMPTY=[];
let all=[],turn=0,queue=[],serial=0;
const make=(kind,o,cargo)=>{const S=SPEC[kind];if(!S)return null;const x=o.x||0,z=o.z||0,g=D.ground.sample(x,z,go);
 const b=D.addBody(new D.Body({name:kind,kind:cargo?'cargo':'obstacle',mass:o.mass||S.mass,size:S.size,pos:{x,y:o.y??g.y+S.sit,z},yaw:o.yaw||0,spheres:S.spheres,walls:S.walls||[]}));
 if(o.y==null&&!S.rooted){v1.set(g.nx,g.ny,g.nz);qt.setFromUnitVectors(UP,v1);b.quat.premultiply(qt);b.sync()}
 b.S=S;b.material=kind==='tyres'?'rubber':kind==='crate'?'wood':'iron';b.still=0;b.prop=kind;b.cp=[];b.ncp=0;b.serial=serial++;b.sleep=o.y==null;b.grip=g.y;b.lastPress=0;
 if(cargo){b.cargo=kind;b.held=null}else{b.obstacle=kind;b.crushable=true;b.damage=0;if(S.rooted)b.root={x,z,yaw:o.yaw||0,lean:(o.lean||0)}}
 b.crush=S.into?f=>crush(b,f):()=>null;
 if(b.root){b.quat.setFromEuler(new THREE.Euler(b.root.lean,o.yaw||0,0,'YXZ'));b.sync();b.rootQ=b.quat.clone();b.rootP=b.pos.clone()}
 if(b.sleep)rest(b);all.push(b);shape=true;return b};
D.makeObstacle=(kind,o={})=>{const b=SPEC[kind]?.ob?make(kind,o,false):null;if(b)D.obstacles.push(b);return b};
D.makeCargo=(kind,o={})=>{const b=SPEC[kind]&&!SPEC[kind].ob?make(kind,o,true):null;if(b)D.cargo.push(b);return b};
D.removeProp=b=>{lift(b);D.removeBody(b);for(const L of[all,D.obstacles,D.cargo]){const i=L.indexOf(b);if(i>=0)L.splice(i,1)}b.gone=true;shape=true};
D.wake=b=>{b.sleep=false;b.still=0;b.stow=null;b.quiet=0};
/* going to sleep: flat iron joins the ground, big iron blocks the sea */
const rest=b=>{const S=b.S,p=b.pos;b.sleep=true;b.vel.set(0,0,0);b.ang.set(0,0,0);b.grip=D.ground.sample(p.x,p.z,go).y;
 if(S.floor&&!b.held){const e=b.rot.elements,s=e[4]<0?-1:1,ny=e[4]*s;if(ny>.86){const nx=e[3]*s,nz=e[5]*s,t=S.floor.h/2;b.laid=true;b.spheres=EMPTY;D.ground.cover(b.id,{x:p.x+nx*t,y:p.y+ny*t,z:p.z+nz*t,nx,ny,nz,yaw:Math.atan2(e[6],e[8]),hx:S.floor.hx,hz:S.floor.hz,h:S.floor.h,bevel:S.floor.bevel,body:b})}}
 if(S.big)D.sea?.solid?.(b.id,{x:p.x,z:p.z,yaw:b.yaw,hx:S.size.x/2,hz:S.size.z/2,top:p.y+S.size.y*.55,bottom:p.y-S.size.y*.5})};
const lift=b=>{if(b.laid){b.laid=false;b.spheres=b.S.spheres;D.ground.cover(b.id,null)}};
/* flattening keeps every kilogram: the pieces weigh what the obstacle weighed */
const crush=(b,f)=>{if(b.gone||!b.S.into)return null;b.damage+=Math.max(0,f/b.S.crush-.35);if(f<b.S.crush&&b.damage<1){return null}
 const p=b.pos.clone(),yaw=b.yaw,out=[];if(D.shatter){D.removeProp(b);out.push(...D.shatter(b,f>1e6?6:2));D.events.emit('crush',{pos:{x:p.x,y:p.y,z:p.z},impulse:f*.05,what:b.obstacle,pieces:out});return out}D.removeProp(b);b.S.into.forEach(([k,m],i)=>{const big=b.S.big,a=big?(i-1.5)*1.9:i?1.5:0,side=big?(i&1?.8:-.8):i?.6:0,x=p.x+Math.sin(yaw)*a+Math.cos(yaw)*side,z=p.z+Math.cos(yaw)*a-Math.sin(yaw)*side;
  const c=D.makeCargo(k,{x,y:D.ground.sample(x,z,go).y+SPEC[k].sit+.05+i*.02,z,yaw:yaw+(i?.5*i:0),mass:m});c.scrapOf=b.obstacle;c.vel.y=.4;out.push(c)});
 D.events.emit('crush',{pos:{x:p.x,y:p.y,z:p.z},impulse:f*.05,what:b.obstacle,pieces:out});return out};
/* a craft (over 6 t) that rams an obstacle hard flattens it (8 t into a cross: at about 3.5 m/s, not at 2).  Queued, because hits arrive in the middle of the collision loop. */
D.events.listen('hit',e=>{for(const[b,o]of[[e.a,e.b],[e.b,e.a]])if(b&&b.crushable&&o&&o.mass>6000&&!o.S&&e.impulse/.035>b.S.crush)queue.push([b,e.impulse/.035])});
/* ---------- water on one awake prop. Forces last the whole step. Returns how much of its weight the sea carries. ---------- */
/* the sea does not reach things standing in a dry well: the first four body walls bound it */
const dryWell=b=>{for(const c of D.crafts){const B=c.body,w=B?.walls;if(!w||w.length<4||c.sunk||c.flood>4||Math.abs(b.pos.x-B.pos.x)>10||Math.abs(b.pos.z-B.pos.z)>10)continue;
 B.toLocal(b.pos,v1);if(v1.x>w[0].x1-.1&&v1.x<w[1].x1+.1&&v1.z>w[0].z1-.1&&v1.z<w[0].z2+.1&&v1.y>-2&&v1.y<2.2)return true}return false};
/* Cargo that has settled on a dry deck rides with it as one piece and only presses its weight on it.
   It comes loose when picked up, shoved, wetted, or when the deck leans more than about 20 degrees. */
const stowed=b=>{const w=b.stow,c=w.c,B=c.body;if(b.held||c.sunk||c.flood>4||B.rot.elements[4]<.94||D.bodies.indexOf(B)<0){D.wake(b);return false}
 B.toWorld(w.l,b.pos);b.quat.copy(B.quat).multiply(w.q);b.sync();B.velAt(b.pos,b.vel);B.push(0,-b.mass*D.G,0,b.pos.x,b.pos.y,b.pos.z);b.vel.set(0,0,0);return true};
const stow=b=>{const d=D.deck.at(b.pos.x,b.pos.z,b.pos.y+.4),c=d&&D.crafts.find(c=>c.body===d.body);if(!c||c.sunk||!dryWell(b)){b.quiet=0;return}
 b.velAt(b.pos,v1);v2.set(d.vx,d.vy,d.vz);if(v1.distanceTo(v2)>.12||b.ang.distanceTo(c.body.ang)>.25){b.quiet=0;return}
 if((b.quiet=(b.quiet||0)+1)<40)return;b.stow={c,l:c.body.toLocal(b.pos).clone(),q:c.body.quat.clone().invert().multiply(b.quat)};b.sleep=true};
const water=(b,dt)=>{if(b.pos.z>8&&dryWell(b))return 0;const S=b.S,F=S.float||EMPTY,n=F.length||1;let lift_=0,under=0;
 for(let i=0;i<n;i++){const l=F[i]||{x:0,y:0,z:0,v:b.mass/7600,r:S.size.y*.4};b.toWorld(l,v1);const s=D.sea.sample(v1.x,v1.z,so);if(s.depth<.02)continue;const k=D.clamp((s.eta-v1.y+l.r)/(2*l.r));if(k<=0)continue;under+=k/n;
  b.velAt(v1,v2);const up=D.RHO*D.G*l.v*k;lift_+=up;const rx=s.u-v2.x,rz=s.w-v2.z,ry=(s.etaV||0)-v2.y,sp=Math.hypot(rx,ry,rz),m=b.mass/n,cap=.35*m/dt,c=Math.min(.5*D.RHO*1.1*S.drag/n*k*sp+m*.4*k,cap);
  const slope=up*.9,fx=rx*c-s.nx*-slope*(F.length?1:0),fz=rz*c+s.nz*slope*(F.length?1:0);b.push(fx,up+ry*Math.min(c+m*2.2*k,cap),fz,v1.x,v1.y,v1.z);
  if(b.mass>60&&sp>.4)D.sea.push(v1.x,v1.z,Math.max(.4,S.size.x*.5),-rx*c,0,-rz*c)}
 if(under>0)b.ang.multiplyScalar(1-Math.min(.5,under*1.6*dt));b.wetness=under;return lift_/(b.mass*D.G)};
/* would the sea or missing sand move this sleeper? checked for two sleepers a step */
/* a thing lying on other scrap, not on sand, wakes when that scrap shifts */
const heap=b=>{let s=0;for(const c of all)if(c!==b&&c.pos.distanceToSquared(b.pos)<9)s+=c.pos.x+c.pos.y*3+c.pos.z*7;return s};
const disturbed=b=>{if(b.stow)return false;const p=b.pos,S=b.S;if(b.propped&&Math.abs(heap(b)-b.heap)>.1)return true;if(Math.abs((b.laid?b.grip:D.ground.sample(p.x,p.z,go).y)-b.grip)>.07)return true;const s=D.sea.sample(p.x,p.z,so);if(s.depth<.05)return false;
 let vol=0;if(S.float)for(const f of S.float)vol+=f.v;const k=D.clamp((s.eta-p.y)/S.size.y+.5),W=b.mass*D.G,up=D.RHO*D.G*(vol||b.mass/7600)*k,U=s.u*s.u+s.w*s.w,dr=.5*D.RHO*1.1*(b.laid?.1:S.drag)*k*U;return up>.85*W||!b.root&&dr>S.mu*Math.max(0,W-up)*.8};
let cur=null;const note=(p,d,fn,sp)=>{const c=cur.cp[cur.ncp]||(cur.cp[cur.ncp]={});cur.ncp++;c.x=p.x;c.z=p.z;c.n=fn;c.s=sp};
let shape=true,marks=0;
D.mod({name:'props',order:28,
 reset(){all=[];queue=[];turn=0;serial=0;D.obstacles.length=0;D.cargo.length=0;shape=true},
 step(dt){for(const[b,f]of queue)crush(b,f);queue.length=0;
  for(const b of all){if(b.sleep)continue;if(b.laid)lift(b);if(b.held)continue;b.carried=water(b,dt);
   /* drag marks and settling: the sand takes the load the contacts reported */
   if(b.ncp&&D.tick%3===b.serial%3){let k=0;for(let i=0;i<b.ncp&&k<3;i++){const c=b.cp[(i+D.tick)%b.ncp];if(c.n<b.mass*.4)continue;k++;D.ground.press(c.x,c.z,.22,c.n/b.S.area);
     if(c.s>.25&&b.mass>50){const l=b.lm;if(!l||Math.hypot(l.x-c.x,l.z-c.z)>.35){b.lm={x:c.x,z:c.z};D.ground.mark(c.x,c.z,Math.atan2(b.vel.x,b.vel.z),'drag')}}}}}
  const n=all.length;for(let i=0;i<2&&n;i++){turn=(turn+1)%n;const b=all[turn];if(b.sleep&&!b.held&&disturbed(b))D.wake(b)}},
 sub(){for(const b of all){if(b.stow){stowed(b);continue}if(b.sleep||b.held)continue;b.ncp=0;
   if(b.root){/* driven into the sand: a stiff spring until it is pulled over */
    const m=b.mass,p=b.rootP,w=60*60;b.push(((p.x-b.pos.x)*w*.12-b.vel.x*25)*m,((p.y-b.pos.y)*w*.12-b.vel.y*25+D.G)*m,((p.z-b.pos.z)*w*.12-b.vel.z*25)*m);qt.copy(b.rootQ).multiply(v4.copy(b.quat).invert());const s=qt.w<0?-2:2,I=b.inertia.x;
    b.t.x+=(qt.x*s*420-b.ang.x*24)*I;b.t.y+=(qt.y*s*420-b.ang.y*24)*b.inertia.y;b.t.z+=(qt.z*s*420-b.ang.z*24)*I;
    if(b.pos.distanceTo(p)>.09||Math.abs(qt.w)<.985){b.root=null;b.pos.y+=.35;D.ground.dig(p.x,p.z,.3,-.18);D.events.emit('topple',{pos:{x:p.x,y:b.pos.y,z:p.z},impulse:m*2,what:'stake',body:b})}continue}
   cur=b;D.contactGround(b,b.S.pts,{mu:b.S.mu,floor:b.pos.y>D.ground.sample(b.pos.x,b.pos.z,go).y+.7||b.onDeck,cb:note});if(b.ncp)b.onDeck=!!D.deck.list.length&&!!D.deck.at(b.pos.x,b.pos.z,b.pos.y+.4)}},
 post(){for(const b of all){if(b.stow){if(b.held||b.F.lengthSq()>(b.mass*3)**2)D.wake(b);continue}if(b.onDeck&&!b.held&&!b.sleep){stow(b);if(b.stow)continue}if(b.held){if(b.laid)lift(b);b.still=0;continue}
   if(b.sleep){const f=Math.hypot(b.F.x+b.f.x*1,b.F.y+b.f.y,b.F.z+b.f.z);if(f>b.mass*D.G*.3||b.vel.lengthSq()>.01)D.wake(b);continue}      // a rope or a shove
   const slow=b.vel.lengthSq()<.012&&b.ang.lengthSq()<.03;b.still=slow?b.still+1:Math.max(0,b.still-3);if(b.still>32&&!((b.carried||0)>.6)&&(b.ncp||b.root||b.still>120)&&!b.onDeck){b.propped=!b.ncp&&!b.root;rest(b);if(b.propped)b.heap=heap(b)}}},
 init(){if(D.scene)draw(this)},frame(){this.draw&&this.draw()}});
const v4=new THREE.Quaternion();
/* ---------- layout ----------
   Four gaps through the scrap that all look open from the sea. Which is which changes with the seed:
   clean = nothing in it; soft = open but the sand high up is dry and deep; snag = one cross that the rising tide hides; tight = narrow. */
D.scatterObstacles=(rng=D.makeRng(D.seed^0x5ca7))=>{const kinds=['clean','soft','snag','tight'];for(let i=3;i>0;i--){const j=rng()*(i+1)|0;[kinds[i],kinds[j]]=[kinds[j],kinds[i]]}
 const lanes=[-20.5,-7,7,20.5].map((x,i)=>({x:x+(rng()-.5)*1.6,half:kinds[i]==='tight'?2.5:3.2,kind:kinds[i]})),put=[];
 const far=(x,z,r)=>put.every(p=>Math.hypot(p.x-x,p.z-z)>r+p.r),free=(x,r)=>lanes.every(l=>Math.abs(x-l.x)>l.half+r);
 const add=(kind,x,z,yaw,r,lane)=>{if(!lane&&!free(x,r*.8)||!far(x,z,r))return null;const b=D.makeObstacle(kind,{x,z,yaw,lean:kind==='stake'?.25+rng()*.2:0});if(b)put.push({x,z,r});return b};
 const gaps=[];const e=[-33,...lanes.flatMap(l=>[l.x-l.half,l.x+l.half]),33];for(let i=0;i<e.length;i+=2)gaps.push([e[i],e[i+1]]);
 const mid=g=>(g[0]+g[1])/2,big=[1,2,3].sort(()=>rng()-.5);
 add('bus',mid(gaps[big[0]]),-5+rng()*4,(rng()-.5)*.5+(rng()<.5?Math.PI:0),1.7);add('wreck',mid(gaps[big[1]]),15+rng()*3,Math.PI+(rng()-.5)*.6,2);
 for(const l of lanes){if(l.kind==='snag')add('cross',l.x+(rng()<.5?-1:1)*(.6+rng()*.6),6+rng()*4,rng()*6,1,true);if(l.kind==='soft')D.ground.set(l.x,-8.5,6.5,{tone:.5,wet:.05,pack:.16,soft:1});if(l.kind==='clean')D.ground.set(l.x,-4,9,{tone:-.03,pack:.8,soft:1})}
 /* low rows stakes, middle rows crosses, tyres toward the top */
 for(const[z,kind,n]of[[21,'stake',8],[13,'cross',7],[6,'cross',5],[1,'stake',4],[-6,'tyres',4],[-11,'cross',3]])for(let i=0,t=0;i<n&&t<n*9;t++){const g=gaps[rng()*gaps.length|0],r=kind==='cross'?1:.6;if(g[1]-g[0]<r*2)continue;if(add(kind,D.mix(g[0]+r*.8,g[1]-r*.8,rng()),z+(rng()-.5)*4,rng()*6.28,r))i++}
 return{lanes}};
/* =============== picture: one instanced mesh per kind, 13 draw calls at most =============== */
const draw=mod=>{const iron=0x57443a,rust=0x84502f,dark=0x33302e,org=0xf26a1b,rub=0x232323,steel=0x74787a,mesh={},mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.12});
 const weedy=lo=>(x,y,z)=>y<lo?.55:y<lo+.25?.75:1,K=()=>new D.Kit(21);
 const G={
 cross(){const k=K();AX.forEach((a,i)=>{const d=new THREE.Vector3(a.x,a.y,a.z),o=new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,d));k.m.copy(o);const s=weedy(-.35),L=HB*2;k.box(.3,L,.07,0,0,.13,i?iron:rust,0,0,0,.1,s);k.box(.3,L,.07,0,0,-.13,iron,0,0,0,.1,s);k.box(.07,L,.2,0,0,0,dark,0,0,0,.1,s);for(let n=-4;n<=4;n++)if(n){k.tube(.07,.07,.06,0,n*.235,(n&1?1:-1)*.185,n>2&&!i?org:rust,Math.PI/2,0,0,6)}if(!i)k.box(.32,.3,.34,0,HB-.32,0,org,0,0,0,.04)});k.m.identity();k.box(.55,.55,.55,0,0,0,dark,.6,.4,.3);return k},
 stake(){const k=K(),s=weedy(-.2);k.tube(.13,.15,3,0,0,0,iron,0,0,0,8,.1,s);for(let i=-1;i<3;i++)k.tube(.17,.17,.07,0,i*.55,0,rust,0,0,0,8,.1,s);k.box(.3,1.5,.09,0,.35,.17,0x5b4a38,.0,0,.1,.15);k.studs(1,2,.4,0,1.5,0,rust,.07,.07);k.box(.32,.22,.32,0,1.36,0,org,0,0,0,.05);k.box(.09,1.5,.09,0,-.35,-.5,iron,-.72,0,0,.1,s);return k},
 tyres(){const k=K();for(let i=0;i<4;i++){const y=-.45+i*.3,x=(i&1?.05:-.04),z=(i&2?.05:-.04);const g=new THREE.TorusGeometry(.4,.155,7,14);k.add(g,x,y,z,Math.PI/2,0,0,rub,.18);for(let a=0;a<14;a++)k.box(.09,.2,.05,x+Math.cos(a*.4488)*.555,y,z+Math.sin(a*.4488)*.555,0x2f2e2c,0,-a*.4488+Math.PI/2,0,.2)}for(const a of[.4,2.5,4.6])k.box(.1,1.22,.05,Math.cos(a)*.6,0,Math.sin(a)*.6,org,0,-a+Math.PI/2,0,.04);return k},
 bus(){const k=K(),e=0x5e6f6c,r=0x9a9484;k.m.makeRotationFromEuler(new THREE.Euler(.07,0,.13));const s=(x,y,z)=>y<-.05?.6:y<.15?.8:1;for(let i=0;i<8;i++){const z=-3.35+i*.957;for(const q of[-1,1]){k.box(.1,1,.94,q*1.17,-.55,z,i===2?rust:e,0,0,0,.14,s);k.box(.12,.62,.16,q*1.17,.26,z-.4,e,0,0,0,.1);k.box(.12,.14,.95,q*1.17,.62,z,rust,0,0,0,.12)}if(i!==5)k.box(2.4,.09,.94,0,.74,z,i===1?rust:r,0,0,0,.12);k.studs(4,1,.5,0,.78,z,i===1?rust:r,.09,.07)}
  k.box(2.3,.1,7.6,0,-.45,0,0x7b6a50);for(let i=0;i<5;i++)for(const q of[-.7,.7])k.box(.7,.5,.12,q,-.15,-2.7+i*1.2,0x3a4a55,.1);for(const q of[-1,1]){k.box(2.4,1,.1,0,-.5,q*3.8,e,0,0,0,.1,s);k.box(2.4,.16,.12,0,.62,q*3.8,rust);k.box(.12,.7,.12,q*1.1,.25,3.8,e);k.box(.12,.7,.12,q*1.1,.25,-3.8,e);k.box(.1,.7,.1,0,.25,q*3.8,e)}k.box(1.7,.2,.06,0,.62,3.88,org,0,0,0,.05);for(const q of[-.8,.8])k.tube(.15,.15,.08,q,-.12,3.88,0xb9b7a8,Math.PI/2,0,0,8);k.box(.9,.05,1.1,1.5,.05,-1,rust,0,.3,-.9);return k},
 wreck(){const k=K(),c=0x4b5559;k.m.makeRotationFromEuler(new THREE.Euler(-.08,0,-.14));k.box(3,.14,6.1,0,-.45,0,rust,0,0,0,.1);for(let i=0;i<7;i++){const z=-2.7+i*.9,h=[1.3,1.25,1.3,1.1,.7,.95,.45][i],h2=[1.3,1.3,1.1,1.25,1.2,.8,.7][i];k.box(.12,h,.88,-1.5,-.4+h/2,z,i%3?c:rust,0,0,0,.13);k.box(.12,h2,.88,1.5,-.4+h2/2,z,i%3===1?rust:c,0,0,0,.13);for(const q of[-1,1])k.box(.14,.9,.12,q*1.4,0,z-.44,iron);k.box(3,.12,.12,0,-.34,z-.44,iron);if(i<4)for(const[q,hh]of[[-1,h],[1,h2]])k.studs(1,2,.44,q*1.5,-.4+hh,z,iron,.08,.07)}k.box(3.1,1.2,.14,0,.2,-3.1,c);k.box(3.12,.16,.16,0,.72,-3.1,org,0,0,0,.05);k.box(1.7,1,1.5,.3,.05,-2.1,0x6d6a5f,0,.06);k.studs(3,3,.5,.3,.55,-2.1,0x6d6a5f,.1,.08);k.box(2.6,.1,1.9,.4,-.35,3.3,iron,.25,.2,.1);k.tube(.1,.1,1.9,-.9,.4,-1.4,dark,.5,0,.3);return k},
 pail(){const k=K();k.tube(.175,.135,.36,0,0,0,org,0,0,0,12,.02);k.tube(.19,.19,.04,0,.17,0,0xd95a14,0,0,0,12,0);k.tube(.15,.15,.02,0,.19,0,0x3a2a20,0,0,0,12,0);for(let i=0;i<7;i++){const a=i/6*Math.PI;k.box(.06,.018,.018,Math.cos(a)*.18,.2+Math.sin(a)*.12,0,steel,0,0,a+Math.PI/2)}return k},
 crate(){const k=K(),w=0x8a6d46,d=0x6b5233;k.box(.7,.62,.7,0,0,0,d);for(let i=0;i<4;i++)for(const q of[-1,1]){k.box(.78,.14,.05,0,-.26+i*.175,q*.37,w);k.box(.05,.14,.78,q*.37,-.26+i*.175,0,w)}for(const a of[-1,1])for(const b of[-1,1])k.box(.1,.7,.1,a*.37,0,b*.37,d);for(let i=0;i<4;i++)k.box(.78,.05,.17,0,.325,-.3+i*.2,w);k.studs(2,2,.4,0,.35,0,w,.09,.05);k.box(.3,.16,.02,0,.02,.4,org,0,0,0,0);return k},
 drum(){const k=K(),c=0x4f6469;k.tube(.29,.29,.88,0,0,0,c,0,0,0,14,.05);for(const y of[-.43,-.15,.15,.43])k.tube(.31,.31,.045,0,y,0,y>0?rust:c,0,0,0,14,.08);k.tube(.05,.05,.04,.14,.46,0,steel);k.box(.32,.2,.02,0,0,.29,org,0,0,0,0);return k},
 generator(){const k=K();k.box(.8,.1,1.2,0,-.35,0,dark);k.box(.68,.5,.66,0,-.05,-.2,0x5c625a);k.tube(.24,.24,.42,0,-.06,.34,steel,Math.PI/2,0,0,12);for(let i=0;i<5;i++)k.box(.7,.04,.02,0,-.2+i*.09,-.54,dark);for(const a of[-1,1])for(const b of[-1,1])k.box(.07,.78,.07,a*.37,0,b*.55,org,0,0,0,.04);for(const a of[-1,1])k.box(.07,.07,1.17,a*.37,.37,0,org,0,0,0,.04);k.studs(2,2,.3,0,.2,-.2,0x5c625a,.08,.06);k.tube(.05,.05,.3,.2,.32,-.3,dark);return k},
 griddle(){const k=K();k.box(.9,.07,1.3,0,.1,0,0x26282a,0,0,0,.05);k.box(.94,.1,.05,0,.15,.65,steel);k.box(.94,.1,.05,0,.15,-.65,steel);k.box(.05,.14,1.3,.45,.16,0,steel);k.box(.8,.2,1.15,0,-.03,0,0x6a6f70);for(const a of[-1,1])for(const b of[-1,1])k.box(.07,.36,.07,a*.38,-.13,b*.52,dark);for(let i=0;i<4;i++)k.tube(.045,.045,.05,-.43,-.02,-.4+i*.27,org,0,0,Math.PI/2,8);return k},
 plate(){const k=K(),c=0x74706a;k.box(1.2,.045,3,0,0,0,c,0,0,0,.04);for(const q of[-1,1])k.box(.06,.09,3,q*.57,.01,0,rust);for(let i=0;i<4;i++)for(let j=0;j<10;j++)k.tube(.07,.07,.035,-.39+i*.26,.035,-1.31+j*.29,(i+j)%5?c:rust,0,0,0,6);for(const q of[-1,1])k.box(1.1,.06,.07,0,.03,q*1.46,org,0,0,0,.04);return k},
 slab(){const k=K();for(const q of[-1,1])k.box(2.1,.1,1.12,0,-.02,q*1.06,rust,q*.27,0,0,.12);k.box(2.15,.28,1.25,0,.0,0,iron);for(let i=0;i<7;i++)k.box(.18+k.r()*.3,.07,.9+k.r()*1.6,-.9+i*.3,.09+k.r()*.06-.03,(k.r()-.5)*.7,[iron,rust,dark,steel][i&3],0,(k.r()-.5)*.5,0,.2);k.studs(6,3,.34,0,.14,0,rust,.07,.05);k.box(.3,.09,1.1,.55,.13,.1,org,0,.3,0,.06);return k},
 bale(){const k=K();for(let i=0;i<5;i++)for(let j=0;j<3;j++)k.box(.84+k.r()*.08,.21,.17,0,-.23+j*.23,-.36+i*.18,[iron,rust,dark,steel,0x5e6f6c][k.r()*5|0],k.r()*.1,k.r()*.14-.07,k.r()*.1-.05,.2);for(const q of[-.22,.22])for(const[y,h,w]of[[.36,.03,.95],[-.35,.03,.95]])k.box(w,h,.06,0,y,q,org,0,0,0,.04);for(const q of[-.22,.22])for(const a of[-1,1])k.box(.03,.72,.06,a*.475,0,q,org,0,0,0,.04);return k}};
 const CAP={cross:32,stake:32,tyres:16,bus:4,wreck:4,plate:48,slab:32,bale:32,pail:32,crate:32,drum:24,generator:8,griddle:8},c=new THREE.Color(),m4=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1);
 for(const n in G){const I=mesh[n]=new THREE.InstancedMesh(G[n]().build(),mat,CAP[n]);I.name='prop-'+n;I.count=0;I.visible=false;I.castShadow=I.receiveShadow=true;I.frustumCulled=false;I.setColorAt(0,c.set(0xffffff));D.scene.add(I)}
 D.propMeshes=mesh;
 mod.draw=()=>{let moved=shape;for(const b of all){const p=b.pos,q=b.quat,s=p.x+p.y*3+p.z*7+q.x*11+q.y*13+q.z*17;if(s!==b.seen){b.seen=s;moved=true}}if(!moved)return;shape=false;const n={};
  for(const b of all){const I=mesh[b.prop],i=n[b.prop]=(n[b.prop]??-1)+1;if(i>=CAP[b.prop]){n[b.prop]--;continue}I.setMatrixAt(i,m4.compose(b.pos,b.quat,one));const h=Math.imul(b.serial+7,2654435761)>>>24;I.setColorAt(i,c.setRGB(.86+h/900,.86+h/1000,.86+h/1100))}
  for(const k in mesh){const I=mesh[k];I.count=(n[k]??-1)+1;I.visible=I.count>0;I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true}}};
D.propSpec=SPEC;
}
