/* CRAFT. Three landing boats made from one set of rules and a table of numbers. Owner: craft builder.
   Lengths in the table are measured from the keel at the stern (y=0) and from midships (z=0); they are shifted to the
   centre of mass when the craft is made. What each part does:
     water on the hull ....... D.hull.forces, once a step
     water in the hull ....... leak(): in over a low side, the open bow or a hole; out by scuppers, bow and pump
     sand under the hull ..... D.contactGround on keel and bilge points, with a plough mark
     ramp .................... one hinge angle, its own weight, chains that can only pull, and whatever it lands on
   Useful to others: craft.L, W, deckY (local), hinge, theta (ramp angle, radians above level), shackle {bow,stern} local tow points,
   holes (m2), floodCap (m3), pumpOn, phase (autopilot), assist. */
D.crafts=[];
(({abs,sin,cos,sqrt,min,max,hypot,sign,exp,atan2,PI,round,floor},THREE,D)=>{ // local names: outer globals are slow to reach in the Node test sandbox
/* ---------- the three boats ---------- */
const SIZES={
 small:{mass:8200,light:600,L:11.05,
  hull:{waterline:.91,cg:{y:1.05},grid:[2,6],cf:.004,slam:.25,drag:{x:[220,.6],y:[1000,.9],z:[120,.42]},
   /* a narrow skeg carries the draught, a shallow vee above it carries the weight, as on the real type */
   parts:[{rim:1,st:[[-5.525,[.44,.64,.95,1.95],[.1,.18,1.3,1.6]],[-3.9,[0,.52,.86,1.95],[.12,.18,1.36,1.65]],[-1.3,[.07,.50,.83,1.97],[.12,.2,1.4,1.65]],[1.5,[.15,.50,.83,2.02],[.12,.2,1.38,1.65]],[3.7,[.22,.50,.86,2.12],[.14,.24,1.3,1.64]],[5.525,[.72,.8,.96,2.3],[.5,.8,1.3,1.6]]]}]},
  deck:{y:.88,x:1.46,z0:-5.3,z1:5.5},ramp:{L:2.35,x:1.4,mass:380,up:1.36,low:-.5,rate:.5,hold:9e4,lift:1.6e4},
  screws:[{x:0,y:.35,z:-5.2,r:.3}],thrust:15500,pitch:9.5,astern:.6,walk:.16,rudder:1.0,swivel:0,
  pump:.035,scupper:0,house:{x:0,z:-4.55,w:1.5,d:1.25,h:1.95},keel:[[-3.9,0],[-1.3,.07],[1.5,.15],[3.7,.22],[4.7,.5]],bilge:[1.05,.2]},
 wide:{mass:31000,light:1200,L:16,
  hull:{waterline:.82,cg:{y:1.25},grid:[3,5],cf:.004,slam:.25,drag:{x:[200,.4],y:[1100,.9],z:[120,.3]},
   parts:[...[-4.35,4.35].map(x=>({x,st:[[-8,[.35,1.12],[.66,.8]],[-5.5,[0,1.12],[.7,.8]],[0,[.04,1.12],[.7,.8]],[5.2,[.08,1.12],[.7,.8]],[8,[.72,1.12],[.66,.8]]]})),
    {x:0,rim:1,st:[[-8,[1.12,2.1],[5.4,5.5]],[0,[1.12,2.1],[5.4,5.5]],[8,[1.12,2.1],[5.4,5.5]]]}]},
  deck:{y:1.26,x:5.2,z0:-7.75,z1:7.95},ramp:{L:3.7,x:5,mass:2100,up:1.33,low:-.5,rate:.34,hold:9e5,lift:7e4},
  screws:[{x:-4.35,y:.4,z:-7.8,r:.42},{x:4.35,y:.4,z:-7.8,r:.42}],thrust:25000,pitch:8,astern:.6,walk:.05,rudder:2.2,swivel:0,twin:.45,
  pump:.08,scupper:.22,house:{x:0,z:-6.75,w:2.6,d:1.7,h:2.1},keel:[[-5.5,0],[0,.04],[5.2,.08],[7,.5]],bilge:null},
 work:{mass:2500,light:250,L:7,
  hull:{waterline:.42,cg:{y:.62},grid:[2,4],cf:.004,slam:.22,drag:{x:[420,1.1],y:[900,.8],z:[60,.14]},
   parts:[{rim:1,st:[[-3.5,[.12,.38,1.2],[.2,.98,1.22]],[-1.6,[.0,.35,1.2],[.2,1.06,1.3]],[.6,[.05,.37,1.24],[.2,1.06,1.3]],[2.3,[.16,.45,1.34],[.22,.94,1.26]],[3.5,[.46,.62,1.45],[.6,.95,1.15]]]}]},
  deck:{y:.66,x:1.08,z0:-3.3,z1:3.45},ramp:{L:1.7,x:.95,mass:110,up:1.36,low:-.45,rate:.8,hold:3e4,lift:6e3},
  screws:[{x:-.55,y:-.02,z:-3.75,r:.19},{x:.55,y:-.02,z:-3.75,r:.19}],thrust:3900,pitch:12,astern:.55,walk:.03,rudder:0,swivel:.4,
  pump:.03,scupper:.05,foam:true,house:{x:0,z:-.2,w:1.0,d:.9,h:1.75},keel:[[-1.6,0],[.6,.05],[2.3,.16],[3,.38]],bilge:[.85,.1]}
};
const G=D.G,RHO=D.RHO,v1=new THREE.Vector3(),v2=new THREE.Vector3(),v3=new THREE.Vector3(),S={},R={};
let skipDeck=null; // set while a ramp asks what is under it, so it does not find itself
/* centroid shift of shallow water in a tray of length L, mean depth h, when its surface slopes by s */
const pool=(s,L,h)=>{const a=abs(s);if(h<1e-4||a<1e-6)return 0;return sign(s)*(a*L/2<=h?a*L*L/(12*h):L/2-sqrt(2*h*L/a)/3)};

D.makeCraft=(o={})=>{
 const size=SIZES[o.size]?o.size:'small',q=SIZES[size],h=q.H??=D.hull.define(q.hull),cg=h.cg,gun=max(...q.hull.parts.map(p=>max(...p.st.map(s=>s[1][s[1].length-1])))),W=h.W;
 const at=(x,y,z)=>({x,y:y-cg.y,z:z-cg.z}),yaw=o.yaw??PI,X=o.x||0,Z=o.z??95;
 const b=D.addBody(new D.Body({name:o.name||'craft',kind:'craft',mass:q.mass,size:{x:W,y:1.9,z:q.L*.94},yaw,pos:{x:X,y:0,z:Z}}));b.material='iron';
 const s0=D.sea.sample(X,Z),dk=q.deck,Y0=dk.y-cg.y,z0=dk.z0-cg.z,z1=dk.z1-cg.z,hz=z1,rp=q.ramp,rimY=gun-cg.y;
 b.pos.y=max(D.sea.level-q.hull.waterline+.07,s0.bed)+cg.y; // the empty boat, a little lighter than its marks
 /* people and wheels stop at these; the bow one opens with the ramp */
 const wall=(x1,za,x2,zb,top=gun)=>({x1,z1:za,x2,z2:zb,y0:.1-cg.y,y1:top-cg.y}),hs=q.house,hx=hs.w/2,ha=hs.z-hs.d/2-cg.z,hb=hs.z+hs.d/2-cg.z,ht=dk.y+hs.h;
 const gate=wall(-dk.x,z1,dk.x,z1);b.walls=[wall(-dk.x,z0,-dk.x,z1),wall(dk.x,z0,dk.x,z1),wall(-dk.x,z0,dk.x,z0),gate,wall(-hx,ha,-hx,hb,ht),wall(hx,ha,hx,hb,ht),wall(-hx,hb,hx,hb,ht),wall(-hx,ha,hx,ha,ht)];
 /* balls for boat against obstacle and boat against boat: a belt of fenders outside the walls, and the bottom. All stay below or outside the deck. */
 const sp=[],r=size==='wide'?.45:size==='small'?.34:.26,n=size==='wide'?7:size==='small'?7:5;for(let i=0;i<n;i++)for(const e of[-1,1]){const z=D.mix(-q.L/2+r,q.L/2-r,i/(n-1));sp.push({...at(e*(W/2-r*.55),dk.y+.12,z),r})}
 for(const x of size==='wide'?[-4.35,4.35]:[0])for(const [z,y] of q.keel.slice(0,4)){const rr=min(.42,(dk.y-y)/2-.03);sp.push({...at(x,y+rr,z),r:rr})}
 for(const x of size==='wide'?[-3.4,-1.1,1.1,3.4]:[-.7*dk.x,0,.7*dk.x])sp.push({...at(x,dk.y-.3,q.L/2-.25),r:.26});b.spheres=sp;
 /* where it can touch sand: keel, bilge runners, and the top edges for a boat that has rolled over */
 const pts=[],roof=[];for(const x of size==='wide'?[-4.9,-3.8,3.8,4.9]:[0])for(const [z,y] of q.keel)pts.push(at(x,y,z));if(q.bilge)for(const [z,y] of q.keel.slice(0,4))for(const e of[-1,1])pts.push(at(e*q.bilge[0],y+q.bilge[1],z));
 for(const x of[-W/2,W/2])for(const z of[-q.L*.45,0,q.L*.45])roof.push(at(x,gun,z));roof.push(at(0,ht,hs.z));
 const floorA=2*dk.x*(dk.z1-dk.z0),cap=floorA*(gun-.12-dk.y),bilgeMax=max(0,h.total-cap)*.97;

 const c=D.addEntity({kind:'craft',size,name:o.name||{small:'Bucket',wide:'Tray',work:'Tug'}[size],number:o.number??D.crafts.length+1,body:b,pos:b.pos,alive:true,
  L:q.L,W,deckY:Y0,hinge:{x:0,y:Y0,z:hz},gunwale:rimY,shackle:{bow:at(-dk.x,dk.y+.5,q.L/2-.6),stern:size==='work'?at(0,dk.y+1.05,-1.9):at(0,dk.y+.7,-q.L/2)},
  ramp:0,rampGoal:0,theta:rp.up,throttle:0,steer:0,flood:0,floodCap:cap,bilge:0,holes:0,pumpOn:false,cut:false,aground:false,sunk:false,capsized:false,
  rpm:0,load:0,airborne:false,order:null,phase:'idle',assist:null,home:{x:X,z:Z},hull:h,draft:0});
 const rs={props:[],near:true,pushed:null,w:0,chain:rp.up,locked:true,tStep:0,tSub:0,wasWet:false,landed:false,fell:false,eta:[-99,-99,-99],flow:[0,0]}; // ramp innards
 const slosh={x:0,z:0,vx:0,vz:0};let rudder=0,loose=0,awash=0,over=0,near=true,touch=0,dry=99,quiet=0,slamWait=0,solidAt=null,px=0,pz=0,ax=0,az=0,N=0,stamp=0,contacts=[],anchor=null;
 c.slosh=slosh;

 /* ---------- ramp geometry in the world ---------- */
 const hinge=new THREE.Vector3(),along=new THREE.Vector3(),up=new THREE.Vector3(),side=new THREE.Vector3();
 const frame=()=>{const s=sin(c.theta),k=cos(c.theta);b.toWorld(c.hinge,hinge);b.dirWorld(v1.set(0,s,k),along);b.dirWorld(v1.set(0,k,-s),up);b.dirWorld(v1.set(1,0,0),side)};
 /* A push on the ramp turns the ramp; only the hinge passes it to the boat. So a truck on a grounded ramp weighs on the sand, not the bow.
    Doing it inside push() means feet, wheels and ropes need not know the ramp is a separate part. */
 const push=D.Body.prototype.push;
 const onRamp=(fx,fy,fz,lx,s)=>{const t=(fx*up.x+fy*up.y+fz*up.z)*s;if(D.inSub)rs.tSub+=t;else rs.tStep+=t;push.call(b,fx,fy,fz,hinge.x+side.x*lx,hinge.y+side.y*lx,hinge.z+side.z*lx)};
 b.push=function(fx,fy,fz,x=b.pos.x,y=b.pos.y,z=b.pos.z){
  if(!rs.locked){frame();const dx=x-hinge.x,dy=y-hinge.y,dz=z-hinge.z,s=dx*along.x+dy*along.y+dz*along.z,t=dx*up.x+dy*up.y+dz*up.z,l=dx*side.x+dy*side.y+dz*side.z;
   if(s>.03&&s<rp.L+.4&&abs(t)<.6&&abs(l)<rp.x+.3)return onRamp(fx,fy,fz,l,min(s,rp.L))}
  push.call(b,fx,fy,fz,x,y,z)};

 /* ---------- the floor others stand on: deck plane, then ramp plane at its true angle ---------- */
 c.deck=(x,z,yMax=1e9)=>{const dx=x-b.pos.x,dz=z-b.pos.z;if(skipDeck===c||dx*dx+dz*dz>(q.L*.5+rp.L+1.5)**2)return null;const e=b.rot.elements;if(e[4]<.25)return null;
  let nx=e[3],ny=e[4],nz=e[5],y=b.pos.y+(Y0-nx*dx-nz*dz)/ny,dy=y-b.pos.y,lx=e[0]*dx+e[1]*dy+e[2]*dz,lz=e[6]*dx+e[7]*dy+e[8]*dz,w=0,s=0;
  if(lz>hz&&c.theta<1&&!rs.locked){frame();nx=up.x;ny=up.y;nz=up.z;if(ny<.25)return null;y=hinge.y-(nx*(x-hinge.x)+nz*(z-hinge.z))/ny;dy=y-hinge.y;s=(x-hinge.x)*along.x+dy*along.y+(z-hinge.z)*along.z;lx=(x-hinge.x)*side.x+dy*side.y+(z-hinge.z)*side.z;if(s<-.05||s>rp.L||abs(lx)>rp.x)return null;w=rs.w*s}
  else if(abs(lx)>dk.x+.1||lz<z0-.1||lz>hz+.05)return null;
  if(y>yMax)return null;const v=b.velAt(v3.set(x,y,z),v2);return{id:b.id,body:b,craft:c,ramp:s>0,y,vx:v.x+nx*w,vy:v.y+ny*w,vz:v.z+nz*w,nx,ny,nz}};
 D.deck.add(c.deck);
 c.place=(e,lx=0,lz=0)=>{const p=b.toWorld({x:lx,y:Y0,z:lz}),B=e.body||(e instanceof D.Body?e:null);
  if(B){let low=B.size.y/2;for(const s of B.spheres)low=max(low,s.r-s.y);low=e.stand??B.stand??low;B.pos.copy(b.toWorld({x:lx,y:Y0+low+.01,z:lz}));B.quat.copy(b.quat);B.sync();B.vel.copy(b.velAt(B.pos,v2));B.ang.copy(b.ang);B.sleep=false}
  if(e.pos&&e.pos!==B?.pos){e.pos.x=p.x;e.pos.y=p.y;e.pos.z=p.z;if(e.vel){const v=b.velAt(p,v2);e.vel.x=v.x;e.vel.z=v.z;if('y'in e.vel)e.vel.y=v.y}e.yaw=b.yaw}return e};
 c.rampFoot=(extra=.6)=>{const k=cos(min(c.theta,.3)),p=b.toWorld({x:0,y:Y0+sin(min(c.theta,.3))*rp.L,z:hz+rp.L*k+extra});return{x:p.x,y:D.ground.sample(p.x,p.z,R).y,z:p.z}};
 c.isOn=p=>{b.toLocal(p,v1);const out=v1.z>hz;return abs(v1.x)<dk.x+.15&&v1.z>z0-.15&&v1.z<hz+(c.theta<1&&!rs.locked?rp.L*cos(c.theta)*.9:.05)&&v1.y>Y0-(out?rp.L:.6)&&v1.y<Y0+(out?1.2:2.6)};
 c.aboard=()=>{const a=[];for(const list of[D.people,D.beasts,D.animals])for(const e of list||[])if(e&&e.pos&&e.alive!==false&&c.isOn(e.pos))a.push(e);for(const g of D.cargo||[]){const B=g.body||g;if(B.pos&&!g.held&&!B.held&&c.isOn(B.pos))a.push(g)}return a};

 /* ---------- player ---------- */
 c.control=(k,dt)=>{if(abs(k.throttle)>.08||abs(k.steer)>.08){c.order=null;c.phase='idle';if(abs(k.throttle)>.08)c.assist=null}anchor=null;
  if(c.assist==='back'&&backOff(dt))c.assist=null;if(!c.assist){c.throttle=k.throttle;c.steer=k.steer}};
 let spareAt=-99,spareIs=false;const canScuttle=()=>{if(D.tick-spareAt>14||D.tick<spareAt){spareAt=D.tick;spareIs=!c.sunk&&!c.scuttled&&D.beachProfile(b.pos.x,b.pos.z-40)>D.sea.level&&!c.aboard().length}return spareIs};
 c.scuttle=0;c.scuttling=c.scuttled=false;
 c.verbs=()=>{const v=[];if(c.sunk)return v;const open=c.rampGoal>0;v.push({key:'a',label:open?'Raise ramp':'Drop ramp',icon:'ramp',on:true,run:d=>{if(d)c.rampGoal=open?0:1}});
  /* an empty boat near the beach is worth more as a breakwater: hold to open her up where she lies */
  const spare=canScuttle();if(spare)v.push({key:'c',label:'Scuttle',icon:'scuttle',on:true,hold:true,run:d=>{c.scuttling=!!d;if(!d)c.scuttle=0}});
  const e=spare?'b':'c';if(c.flood>.25)v.push({key:'b',label:c.pumpOn?'Stop pump':'Pump',icon:'pump',on:true,run:d=>{if(d)c.pumpOn=!c.pumpOn}});
  if(v.some(o=>o.key===e))return v;
  if(c.aground&&c.assist!=='back')v.push({key:e,label:'Back off',icon:'back',on:!open,run:d=>{if(d){c.cut=false;c.assist='back';timer=0}}});
  else if(c.cut)v.push({key:e,label:'Start engine',icon:'engine',on:true,run:d=>{if(d)c.cut=false}});
  else if(c.assist||abs(c.throttle)>.05||c.rpm>.1)v.push({key:e,label:'Cut engine',icon:'engine',on:true,run:d=>{if(d){c.cut=true;c.assist=null}}});return v};

 /* ---------- autopilot: it uses the same throttle, helm and ramp as the player ---------- */
 let timer=0,tries=0,still=0,hold=0;
 const offX=x=>D.clamp(x-b.pos.x-b.vel.x*1.6,-12,12); // how far off the lane we will be shortly
 const bowDepth=()=>{b.toWorld(v1.set(0,0,q.L/2),v2);return D.sea.sample(v2.x,v2.z,S).depth},speed=()=>hypot(b.vel.x,b.vel.z);
 const steerTo=(dx,dz,gain=1.8)=>{const e=D.wrap(atan2(dx,dz)-b.yaw);c.steer=D.clamp(-gain*e+1.6*b.ang.y,-1,1);return abs(e)};
 /* aim beside any wreck that lies in the lane */
 const lane=x=>{for(const k of D.crafts)if(k!==c&&k.sunk&&k.pos.z<b.pos.z&&k.pos.z>-14){const r=(W+k.W)/2+2.2,d=x-k.pos.x;if(abs(d)<r)x=k.pos.x+(d>=0?r:-r)}return D.clamp(x,-38,38)};
 const next=p=>{c.phase=p;timer=0;still=0};
 const backOff=dt=>{timer+=dt;c.rampGoal=0;c.throttle=c.ramp<.6?-1:0;const e=D.wrap(PI-b.yaw);c.steer=D.clamp(e*1.2-b.ang.y,-1,1)*.6;
  if(speed()<.12&&timer>5)c.steer=sin(timer*1.7); // stuck: work the stern from side to side
  return !c.aground&&bowDepth()>1.7};
 c.auto=dt=>{if(c.sunk){c.throttle=c.steer=0;return}if(c.flood>.4)c.pumpOn=true;c.cut=false;
  if(c.assist==='back'){if(backOff(dt))c.assist=null;return}
  const O=c.order,P=b.pos;if(!O){c.phase='idle';c.steer=0;c.throttle=c.ramp>.5&&c.aground?.3:0; // hold the bow on the sand, or lie to an anchor
   if(!c.aground&&c.rampGoal===0){if(!anchor||hypot(P.x-anchor.x,P.z-anchor.z)>9)anchor={x:P.x,z:P.z};const k=b.mass*.12,m=b.mass*.45,fx=D.clamp((anchor.x-P.x)*k-b.vel.x*k,-m,m),fz=D.clamp((anchor.z-P.z)*k-b.vel.z*k,-m,m);b.toWorld(v1.set(0,-.3,q.L*.4),v2);push.call(b,fx,0,fz,v2.x,v2.y,v2.z)}else anchor=null;return}
  anchor=null;timer+=dt;if(O!==c.lastOrder){c.lastOrder=O;tries=0;next(O.home?(c.aground||b.pos.z<36&&Math.cos(b.yaw)<0?'back':'home'):'sail')}
  switch(c.phase){
   case'sail':{c.rampGoal=0;const e=steerTo(offX(lane(O.x)),-16);c.throttle=.95*(e>.7?.6:1);
    for(const k of D.crafts)if(k!==c&&!k.sunk){const dx=k.pos.x-P.x,dz=P.z-k.pos.z;if(dz>2&&dz<18&&abs(dx)<(W+k.W)/2+1.5&&hypot(k.body.vel.x,k.body.vel.z)<hypot(b.vel.x,b.vel.z))c.throttle=min(c.throttle,.25)}
    if(P.z<58&&abs(lane(O.x)-P.x)<3.5)next('lull');else if(P.z<46)next('beach');break}
   case'lull':{const e=steerTo(offX(lane(O.x)),-18);const w=D.sea.nextLull?D.sea.nextLull()-6:0; // the run in takes a few seconds
    c.throttle=w>1?(P.z<54?.12:.3):.9;if(w<=1||timer>16||P.z<48)next('beach');break}
   case'beach':{steerTo(offX(lane(O.x)),-20,2.2);c.throttle=c.aground?.6:.8;still=c.aground&&speed()<.35?still+dt:0;if(still>.5||timer>14&&c.aground)next('ramp');else if(timer>30){tries++;next('back')}break}
   case'ramp':steerTo(O.x-P.x,-22);c.throttle=.45;c.rampGoal=1;if(c.ramp>.9&&timer>1||timer>6)next('wait');break;
   case'wait':steerTo(0,-1);c.throttle=.35;hold=c.aboard().length?0:hold+dt;if(hold>1.2||timer>70){hold=0;tries=9;next('back')}break;
   case'back':if(backOff(dt)&&timer>1&&bowDepth()>2.4){if(tries&&tries<3)next('sail');else next('turn')}else if(timer>60)timer=20;break;
   case'turn':{const hx=(O.home?c.home.x:P.x+(c.home.x>P.x?6:-6))-P.x,e=steerTo(hx,14);c.throttle=e>.5&&P.z<44&&timer<6?-.9:.8;if(c.throttle<0)c.steer*=-.4;if(e<.35)next('home');break}
   case'home':{const dx=c.home.x-P.x,dz=c.home.z-P.z,d=hypot(dx,dz);steerTo(dx,dz);c.throttle=D.clamp(d/14,.25,.9);c.rampGoal=0;if(d<5||dz<0&&d<9){c.order=c.lastOrder=null;c.throttle=c.steer=0;c.phase='idle';D.events.emit('home',{entity:c,pos:P});if(!c.aboard().length&&!(D.ropes||[]).some(t=>t.a===b||t.b===b))c.done=true}break}
  }};

 /* ---------- engine, screw and rudder. Forces for the whole step. ---------- */
 const drive=dt=>{const dead=c.sunk||c.cut||c.flood>cap*.62,want=dead?0:D.clamp(c.throttle,-1,1);
  const auto=abs(c.steer)<.05?D.clamp(b.ang.y*1.4,-.35,.35):0; // hands off, the helmsman holds her straight
  rudder+=D.clamp(D.clamp(c.steer+auto,-1,1)-rudder,-dt*3.2,dt*3.2);
  const f=b.dirWorld(v1.set(0,0,1),new THREE.Vector3()),p=b.dirWorld(v1.set(1,0,0),new THREE.Vector3());let load=0,bite=0,j=0;
  for(const s of q.screws){const w=b.toWorld(at(s.x,s.y,s.z)),wt=D.sea.sample(w.x,w.z,S),in_=wt.depth>.05?D.clamp((wt.eta-w.y+s.r)/(2*s.r)):0,V=b.velAt(w,v2),u=(V.x-wt.u)*f.x+(V.z-wt.w)*f.z,sl=(V.x-wt.u)*p.x+(V.z-wt.w)*p.z;bite+=in_/q.screws.length;
   /* rpm runs up fast when the screw has only air to turn in */
   if(!j++)c.rpm+=(D.clamp(abs(want)*(in_<.3?1.25:1),0,1)-c.rpm)*(1-exp(-dt*(in_<.3?7:2.6)));
   const dir=sign(want||1),diff=q.twin?1+dir*-sign(s.x||0)*-1*q.twin*rudder:1,n=c.rpm*(want?1:.3);
   let t=q.thrust*n*n*in_*max(0,1-dir*u/(q.pitch*(dir>0?1:.5)*max(.25,n)))*(dir>0?1:q.astern)*max(.2,diff);load+=n*n*in_/q.screws.length;if(!want)t=0;
   let fx=0,fz=dir*t;if(q.swivel){const a=rudder*q.swivel;fx=fz*sin(a);fz*=cos(a);
     fx+=-.5*RHO*.09*in_*(sl-u*sin(a)*1.1)*abs(u)} // the legs act as small rudders when coasting
   else{ /* the rudder needs flow: way through the water, plus the screw's wash when going ahead */
    const wash=dir>0?t*q.rudder*.42/(.5*RHO*PI*s.r*s.r):0,uu=sign(u)*u*u+wash,fade=u<0&&!wash?.45:1;fx=.5*RHO*q.rudder/q.screws.length*in_*fade*(1.9*sin(rudder*.62)*uu-1.6*sl*sqrt(abs(uu)));
    if(dir<0)fx+=q.walk*t} // astern, the screw walks the stern to port
   const gx=f.x*fz+p.x*fx,gy=f.y*fz+p.y*fx,gz=f.z*fz+p.z*fx;push.call(b,gx,gy,gz,w.x,w.y,w.z);if(t>50)D.sea.push(w.x,w.z,1,-gx,-gy*.3,-gz)}
  /* going astern, the screws throw water forward under the hull and wash the sand from the keel: that is how a boat gets off */
  loose=D.clamp(loose+(want<-.3&&bite>.4&&c.aground?c.rpm*dt/5:-dt/2));
  c.load=D.clamp(load);c.airborne=bite<.25&&!c.aground&&!c.sunk};

 /* ---------- water inside ---------- */
 const leak=(dt,m)=>{const e=b.rot.elements,area=floorA,lx=2*dk.x,lz=dk.z1-dk.z0,zc=(z0+hz)/2;let V=c.flood,depth=V/area,Q=0,mean=0,k=0;
  const inside=(x,z)=>Y0+depth+slosh.sx*x+slosh.sz*(z-zc);
  for(const [a,z,len] of h.rim){const d=(m.d[a]+m.d[z])/2;mean+=d;k++;if(d>0)Q+=1.4*len*d*sqrt(d);else{const i=inside((h.v[3*a]+h.v[3*z])/2,(h.v[3*a+2]+h.v[3*z+2])/2)-h.v[3*a+1];if(i>0)Q-=1.4*len*i*sqrt(i)}}mean/=k;
  /* the bow is a weir whose sill is the deck edge, or the ramp's lip while it is still partly up */
  if(!rs.locked||e[4]<.2){const wet=m.eta[h.ns-1]===m.eta[h.ns-1]||m.eta[h.ns-h.def.grid[0]]===m.eta[h.ns-h.def.grid[0]],sill=Y0+max(0,sin(c.theta))*rp.L*.7,i=inside(0,hz)-sill;let out=-9;
   if(wet){out=(m.d[h.bow[0]]+m.d[h.bow[1]])/2/max(.3,e[4])+h.v[3*h.bow[0]+1]-sill;const way=b.vel.x*e[6]+b.vel.z*e[8]-rs.flow[0]*e[6]-rs.flow[1]*e[8];if(way>0&&out>-.3)out+=way*way/(2*G)*.5}
   const g=1.5*2*rp.x*(c.theta<.9?1:.4);if(out>0)Q+=g*out*sqrt(out);if(i>0)Q-=g*i*sqrt(i)}
  const head=mean+rimY-(Y0+depth); // outside level above inside level, amidships
  if(q.scupper&&head<0&&depth>.004)Q-=q.scupper*sqrt(-2*G*head)*min(1,depth*12);
  if(c.holes)Q+=.6*c.holes*sqrt(2*G*max(0,head+depth));
  if(c.scuttled)Q+=cap/4;
  Q-=c.pumpOn&&!c.sunk&&c.flood>0?q.pump:c.sunk?0:.002;if(c.pumpOn&&c.flood<.02)c.pumpOn=false;
  c.inflow=Q;V=D.clamp(V+Q*dt,0,cap);
  /* swamped: once the sides are under or the well is full, the spaces below the deck go too, unless they are full of foam */
  awash=mean>-.02||V>cap*.8?awash+dt:max(0,awash-dt*2);if(c.scuttled||!q.foam&&(awash>2.5||c.sunk||c.capsized)){c.bilge=min(bilgeMax,c.bilge+bilgeMax*dt/7);if(!c.sunk&&c.bilge>bilgeMax*.45){c.sunk=true;c.order=c.assist=null;c.pumpOn=false;D.events.emit('sunk',{pos:{x:b.pos.x,y:b.pos.y,z:b.pos.z},entity:c})}}
  over=e[4]<.1?over+dt:0;if(over>1&&!c.capsized){c.capsized=true;D.events.emit('capsize',{pos:{x:b.pos.x,y:b.pos.y,z:b.pos.z},entity:c})}
  if(c.capsized&&q.foam){if(e[4]<.8){const s=b.mass*4*(e[3]*1||.1);v1.set(0,0,1);b.dirWorld(v1,v2);const roll=-sign(b.dirLocal(v3.set(0,1,0),v1).x||1)*b.mass*5;b.T.addScaledVector(v2,roll)}else c.capsized=false} // foam high in the sides turns the workboat back up
  /* the water adds its mass, and shares its stillness with the boat */
  c.flood=V;const was=b.mass,open=c.sunk?min(1,(c.gutted=(c.gutted||0)+dt/5)):0,now=q.mass+(c.extra||0)+RHO*(V+c.bilge)*(1-open);m.keep=1-.96*open;if(abs(now-was)>1e-6){const g=now/was;b.mass=now;b.inertia.multiplyScalar(g);if(g>1){b.vel.multiplyScalar(1/g);b.ang.multiplyScalar(1/g)}}
  /* slosh: the pool's centre chases the low end like a pendulum with the pool's own period */
  ax+=((b.vel.x-px)/dt-ax)*.15;az+=((b.vel.z-pz)/dt-az)*.15;px=b.vel.x;pz=b.vel.z;const u=b.dirLocal(v1.set(D.clamp(ax,-4,4),G,D.clamp(az,-4,4)),v2),uy=max(1,u.y),sx=D.clamp(-u.x/uy,-2,2),sz=D.clamp(-u.z/uy,-2,2);depth=V/area;
  if(V<.003){slosh.x=slosh.z=slosh.vx=slosh.vz=slosh.sx=slosh.sz=0;return}
  for(const [a,L,s] of[['x',lx,sx],['z',lz,sz]]){const w=D.clamp(PI/L*sqrt(G*depth),.7,6),t=pool(s,L,depth);slosh['v'+a]+=(w*w*(t-slosh[a])-.5*w*slosh['v'+a])*dt;slosh[a]=D.clamp(slosh[a]+slosh['v'+a]*dt,-L*.46,L*.46);
   const f=abs(slosh[a]);slosh['s'+a]=sign(slosh[a])*(f<=L/6?12*depth*f/(L*L):2*depth*L/(9*(L/2-f)**2))} // surface slope that has this centre
  const r_=b.dirWorld(v1.set(slosh.x,Y0+depth/2,zc+slosh.z),v2),w=RHO*V*G*m.keep;b.T.x+=r_.z*w;b.T.z-=r_.x*w};
 slosh.sx=slosh.sz=0;

 /* ---------- one substep of the ramp ---------- */
 const swing=dt=>{const t=rs.tStep+rs.tSub;rs.tSub=0;const goal=c.rampGoal>0;
  if(rs.locked){if(!goal){c.theta=rp.up;return}rs.locked=false;rs.w=-.35;rs.fell=true;rs.landed=rs.wasWet=false;D.events.emit('ramp',{what:'release',pos:{x:hinge.x,y:hinge.y,z:hinge.z},entity:c})}
  if(goal){rs.chain=max(rp.low,min(rs.chain,c.theta)-dt*8);rs.up=false}
  else{if(!rs.up){rs.up=true;rs.chain=max(rs.chain,c.theta);D.events.emit('ramp',{what:'raise',pos:{x:hinge.x,y:hinge.y,z:hinge.z},entity:c})}if(c.theta>rs.chain-.06)rs.chain=min(rp.up+.03,rs.chain+rp.rate*dt)}
  frame();const I=rp.mass*rp.L*rp.L/3;let tq=t-rp.mass*G*rp.L/2*up.y,cd=0;const vh=b.velAt(hinge,v1),vn0=vh.x*up.x+vh.y*up.y+vh.z*up.z;
  /* water: three strips, each buoyed a little and dragged by the square of its speed. This is the slap. */
  let wet=false,sx=0,sy=0,sz=0;for(let i=0;i<3;i++){const s=rp.L*(i+.5)/3,y=hinge.y+along.y*s,d=rs.eta[i]-y;if(d<=0)continue;wet=true;const f=min(1,d/.2),B=.5*rp.mass*G/3*f,vn=vn0+rs.w*s-rs.flow[0]*up.x-rs.flow[1]*up.z,k=.5*RHO*1.3*(2*rp.x*rp.L/3)*f*abs(vn),q_=D.clamp(-k*vn,-b.mass*6,b.mass*6);
   tq+=B*up.y*s+q_*s;cd+=k*s*s;push.call(b,up.x*q_,B+up.y*q_,up.z*q_,hinge.x,hinge.y,hinge.z);sx+=up.x*q_;sy+=up.y*q_;sz+=up.z*q_;
   if(!rs.wasWet&&i===2&&vn<-1){rs.wasWet=true;const p={x:hinge.x+along.x*rp.L,y:rs.eta[2],z:hinge.z+along.z*rp.L},j=k*vn*-dt*4;D.events.emit('ramp',{what:'slap',pos:p,impulse:rp.mass*-vn,entity:c});D.events.emit('splash',{pos:p,impulse:rp.mass*-vn,size:rp.x})}}
  if(wet)rs.pushed=[(rs.pushed?.[0]||0)-sx/D.SUBS,(rs.pushed?.[1]||0)-sy/D.SUBS,(rs.pushed?.[2]||0)-sz/D.SUBS];
  /* whatever is under it: sand, another deck, a wreck, an obstacle */
  const kc=max(rp.mass*G/.02,rp.hold/rp.L/.12)/2,cc=2*.5*sqrt(kc*rp.mass/3);let rest=0;const bear=(s,l,d,nx,ny,nz,B,bx,by,bz,mu)=>{const nu=nx*up.x+ny*up.y+nz*up.z;if(nu<.15)return;const vx=vh.x+up.x*rs.w*s-bx,vy=vh.y+up.y*rs.w*s-by,vz=vh.z+up.z*rs.w*s-bz,vn=vx*nx+vy*ny+vz*nz,fn=max(0,kc*min(d,.3)-cc*vn);if(!fn)return;rest+=fn;tq+=fn*nu*s;cd+=cc*s*s*0;
   const tx=vx-vn*nx,ty=vy-vn*ny,tz=vz-vn*nz,sp=hypot(tx,ty,tz),ff=sp>1e-4?min(mu*fn,.12*sp*b.mass/dt*.25)/sp:0,fx=nx*fn-tx*ff,fy=ny*fn-ty*ff,fz=nz*fn-tz*ff;push.call(b,fx,fy,fz,hinge.x+side.x*l,hinge.y+side.y*l,hinge.z+side.z*l);if(B&&B!==b)B.push(-fx,-fy,-fz,hinge.x+along.x*s+side.x*l,hinge.y+along.y*s+side.y*l,hinge.z+along.z*s+side.z*l)};
  if(rs.near){skipDeck=c;for(const [s,l] of[[rp.L,-.8*rp.x],[rp.L,.8*rp.x],[rp.L*.55,0]]){const x=hinge.x+along.x*s+side.x*l,y=hinge.y+along.y*s+side.y*l,z=hinge.z+along.z*s+side.z*l,f=D.floor(x,z,y+.5),d=f.y-y;if(d>0)bear(s,l,d,f.nx,f.ny,f.nz,f.body,f.vx||0,f.vy||0,f.vz||0,.6)}skipDeck=null}
  for(const O of rs.props)for(const s of O.spheres){O.toWorld(s,v2);const dx=v2.x-hinge.x,dy=v2.y-hinge.y,dz=v2.z-hinge.z,a=dx*along.x+dy*along.y+dz*along.z,l=dx*side.x+dy*side.y+dz*side.z,n=dx*up.x+dy*up.y+dz*up.z,d=n+s.r;if(a<.1||a>rp.L+.1||abs(l)>rp.x+.1||d<=0||n>.15)continue;O.velAt(v2,v3);bear(min(a,rp.L),l,d,up.x,up.y,up.z,O.fixed?null:O,v3.x,v3.y,v3.z,.5)}
  if(rest>rp.mass*G*.15&&!rs.landed&&goal){rs.landed=true;D.events.emit('ramp',{what:'land',pos:{x:hinge.x+along.x*rp.L,y:hinge.y+along.y*rp.L,z:hinge.z+along.z*rp.L},impulse:rp.mass*abs(rs.w)*rp.L/2,entity:c})}
  /* chains pull, never push. The winch gives up above its lift; the brake holds more. */
  const lag=rs.chain-c.theta,ch=lag>0?min(goal?rp.hold:max(rp.lift*rp.L,0),lag*rp.hold/.12-rs.w*2*sqrt(rp.hold/.12*I)*.5):0;if(ch>0){tq+=ch;b.t.addScaledVector(side,ch)}c.tension=max(0,ch)/rp.L;
  rs.w=(rs.w+tq/I*dt)/(1+cd*dt/I*.5);if(goal)rs.w*=1-.25*dt;c.theta+=D.clamp(rs.w,-7,7)*dt;
  if(c.theta>rp.up){c.theta=rp.up;rs.w=min(0,rs.w);if(!goal){rs.locked=true;rs.w=0;rs.chain=rp.up}}else if(c.theta<rp.low-.25){c.theta=rp.low-.25;rs.w=max(0,rs.w)}};

 /* ---------- step, substep, after ---------- */
 c.step=dt=>{frame();
  if(c.scuttling){if(c!==D.active){c.scuttling=false;c.scuttle=0}else if((c.scuttle=min(1,c.scuttle+dt/1.5))>=1){c.scuttled=true;c.scuttling=false;c.order=c.assist=null;c.cut=true;D.events.emit('scuttle',{entity:c,pos:{x:b.pos.x,y:b.pos.y,z:b.pos.z}})}}
  if(b.sleep){if(hypot(b.F.x,b.F.z)>b.mass*3)b.sleep=false;else return}
  const m=D.hull.forces(b,h);c.wet=m;c.draft=m.any?(m.d[0]+m.d[h.def.parts[0].st[0][1].length*2-1])/2:0;
  if(!rs.locked){for(let i=0;i<3;i++){const s=rp.L*(i+.5)/3,w=D.sea.sample(hinge.x+along.x*s,hinge.z+along.z*s,S);rs.eta[i]=w.depth>.03?w.eta:-99;if(i===2)rs.near=hinge.y+min(along.y,-.1)*rp.L-w.bed<1.4||D.crafts.some(k=>k!==c&&hypot(k.pos.x-hinge.x,k.pos.z-hinge.z)<k.L*.6+rp.L+1);if(i===1)rs.flow=[w.u,w.w]}
   if(rs.pushed){const p=rs.pushed;D.sea.push(hinge.x+along.x*rp.L*.6,hinge.z+along.z*rp.L*.6,min(2.5,rp.x),p[0],p[1],p[2]);rs.pushed=null}
   rs.props=(D.obstacles||[]).map(o=>o?.body||o).filter(o=>o?.spheres?.length&&o.pos.distanceToSquared(hinge)<36)}
  drive(dt);leak(dt,m);
  if(m.slam>b.mass*G*.5&&slamWait<=0&&(c===D.active||c.order||c.aground)){slamWait=.35;D.events.emit('splash',{pos:{...m.slamPos},impulse:m.slam*dt,size:W/2,entity:c})}slamWait-=dt;
  /* only ask the sand when it could matter */
  const e=b.rot.elements;let low=99;for(const z of[-q.L*.35,q.L*.35]){b.toWorld(v1.set(0,-cg.y,z),v2);low=min(low,v2.y-D.ground.sample(v2.x,v2.z,S).y)}near=low<.9||e[4]<.75};
 c.sub=dt=>{if(b.sleep)return;swing(dt);N=0;stamp++;if(!near)return;const mu=D.mix(.42,.17,loose),note=(p,d,fn,sp)=>{if(stamp%D.SUBS===0&&fn>b.mass*.25)contacts.push([p.x,p.z,fn,sp])};
  N=D.contactGround(b,pts,{mu,cb:note});if(b.rot.elements[4]<.75)N+=D.contactGround(b,roof,{mu,k:b.mass*G/.1})};
 c.post=dt=>{rs.tStep=0;c.ramp=D.clamp((rp.up-c.theta)/(rp.up-.14));gate.y1=c.ramp>.72?-99:gun-cg.y;
  const v=hypot(b.vel.x,b.vel.z),hitN=N>b.mass*G*.02;if(hitN){if(dry>1&&!c.aground)D.events.emit('aground',{speed:v,mass:b.mass,pos:c.rampFoot(-rp.L),entity:c});dry=0;touch+=dt}else{dry+=dt;if(dry>.4)touch=0}c.aground=dry<.4;
  /* the keel cuts a furrow where it slides and beds in where it sits */
  if(contacts.length){contacts.sort((a,z)=>z[2]-a[2]);let i=0;for(const [x,z,fn,sp] of contacts){if(i++>1)break;const g=fn/(b.mass*G);if(sp>.25&&D.tick%3===0)D.ground.dig(x,z,size==='wide'?.9:.6,-min(.03,.05*g*sp));else if(D.tick%20===0&&D.ground.press)D.ground.press(x,z,.6,fn/1.1)}contacts.length=0}
  /* at rest on the bottom it becomes a breakwater; a lively hull is felt through sea.push instead */
  quiet=(c.aground||c.sunk)&&v<.2&&abs(b.vel.y)<.2&&b.ang.length()<.12?quiet+dt:0;
  if(quiet>1.2){const y=b.yaw,s=solidAt;if(!s||abs(s.x-b.pos.x)+abs(s.z-b.pos.z)>.2||abs(D.wrap(s.yaw-y))>.05||abs(s.y-b.pos.y)>.08){solidAt={x:b.pos.x,y:b.pos.y,z:b.pos.z,yaw:y};const e=b.rot.elements,hy=abs(e[3])*W/2+abs(e[5])*q.L/2;D.sea.solid(b.id,{x:b.pos.x,z:b.pos.z,yaw:y,hx:W/2-.25,hz:q.L/2-.4,top:b.pos.y+(e[4]>0?rimY:cg.y)*max(.35,abs(e[4])),bottom:b.pos.y-cg.y})}}
  else if(solidAt&&quiet===0&&hypot(solidAt.x-b.pos.x,solidAt.z-b.pos.z)>.3||solidAt&&!c.aground&&!c.sunk){solidAt=null;D.sea.solid(b.id,null)}
  if(c.sunk&&quiet>2.5)b.sleep=true};
 /* hard knocks open seams. Beam crosses and stakes do it at any real speed: that is what they are for, and why a lane is worth clearing. */
 c.rip=(o,speed)=>{if(q.foam||speed<1.8||D.time-(c.ripT??-9)<1)return;c.ripT=D.time;c.holes=min(.16,c.holes+.012*speed);D.events.emit('holed',{pos:{x:o.pos.x,y:o.pos.y,z:o.pos.z},impulse:speed*2000,entity:c,by:o.obstacle})};
 c.knock=e=>{const dv=e.impulse/b.mass;if(dv>1.3&&!q.foam){c.holes=min(.12,c.holes+(dv-1)*.012)}};
 if(D.scene&&D.craftModel)D.craftModel(c,q,h);
 D.crafts.push(c);return c};
D.craftSizes=SIZES;
D.events.listen('hit',e=>{for(const c of D.crafts)if(e.a===c.body||e.b===c.body){c.knock(e);const o=e.a===c.body?e.b:e.a;if((o?.obstacle==='cross'||o?.obstacle==='stake')&&!o.gone&&e.impulse>200)c.rip(o,Math.hypot(c.body.vel.x,c.body.vel.z))}});
/* A boat that is home and empty leaves the game: body, floor, walls and collision go at once, the picture fades. */
const fading=[];
const retire=c=>{c.alive=false;c.order=null;c.rpm=c.load=0;const b=c.body,i=D.deck.list.indexOf(c.deck);if(i>=0)D.deck.list.splice(i,1);b.walls=[];b.spheres=[];D.removeBody(b);D.crafts.splice(D.crafts.indexOf(c),1);if(c.mesh){c.fade=1;c.mesh.traverse(o=>{if(o.material&&o!==c.parts.mask){o.material=o.material.clone();o.material.transparent=true;o.castShadow=false}});c.parts.mask.visible=false;fading.push(c)}};
D.mod({name:'craft',order:30,reset(){for(const c of[...D.crafts,...fading])c.unmount?.();D.crafts.length=fading.length=0},step(dt){for(const c of D.crafts)c.step(dt)},sub(dt){for(const c of D.crafts)c.sub(dt)},post(dt){for(const c of[...D.crafts]){c.post(dt);if(c.done&&!c.sunk&&c!==D.active)retire(c)}},
 frame(dt,t){for(const c of D.crafts)c.draw?.(dt,t);for(const c of[...fading]){c.fade-=dt/1.5;c.mesh.traverse(o=>{if(o.material&&o!==c.parts.mask)o.material.opacity=max(0,c.fade)});if(c.fade<=0){c.mesh.traverse(o=>{if(o.material&&o!==c.parts.mask)o.material.dispose()});c.unmount();fading.splice(fading.indexOf(c),1)}}}});
})(Math,THREE,D);

/* ---------- the look: brick-built iron, one merged mesh per part, vertex colours. Seven or eight draw calls a craft.
   Materials are in D.craftMat for the light builder: hull, wreck, chain, water, mask.
   mask is an unseen lid over the well. It draws just before the sea (transparent queue, renderOrder -1) so the sea surface does not show through the deck. ---------- */
{
const C=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},lit=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
const IRON=C(0x55645a),IRON2=C(0x66766b),DARK=C(0x39443e),DECK=C(0x6c6a5e),RUST=C(0x7a4a33),WET=C(0x272e2b),ORANGE=C(0xf26a1b),WHITE=C(0xe2ded0),GLASS=C(0x141b1e),TYRE=C(0x1d1f20),STEEL=C(0x8b9390);
const FONT=[[7,5,5,5,7],[2,6,2,2,7],[7,1,7,4,7],[7,1,7,1,7],[5,5,7,1,1],[7,4,7,1,7],[7,4,7,5,7],[7,1,1,1,1],[7,5,7,5,7],[7,5,7,1,7]];
/* a pile of coloured triangles */
class Pile{constructor(seed=1){this.p=[];this.n=[];this.c=[];this.r=D.makeRng(seed)}
 tri(a,b,d,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z);if(l<1e-9)return;x/=l;y/=l;z/=l;for(const q of[a,b,d]){this.p.push(q[0],q[1],q[2]);this.n.push(x,y,z);this.c.push(c[0],c[1],c[2])}}
 quad(a,b,d,e,c){this.tri(a,b,d,c);this.tri(a,d,e,c)}
 /* eight corners, bottom ring then top ring, turned to face outward */
 hexa(P,c,jit=.1){c=lit(c,1-jit/2+this.r()*jit);const m=[0,1,2].map(i=>P.reduce((s,p)=>s+p[i],0)/8);for(const f of[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){const [a,b,d,e]=f.map(i=>P[i]),u=b.map((v,i)=>v-a[i]),v=e.map((w,i)=>w-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],o=[0,1,2].reduce((s,i)=>s+n[i]*((a[i]+d[i])/2-m[i]),0);o>=0?this.quad(a,b,d,e,c):this.quad(a,e,d,b,c)}}
 box(x,y,z,w,h,d,c,jit){w/=2;h/=2;d/=2;const r=s=>[[x-w,y+s*h,z-d],[x+w,y+s*h,z-d],[x+w,y+s*h,z+d],[x-w,y+s*h,z+d]];this.hexa([...r(-1),...r(1)],c,jit)}
 beam(a,b,w,t,c){const A=new THREE.Vector3(...a),d=new THREE.Vector3(...b).sub(A),n=d.clone().normalize(),s=new THREE.Vector3(0,1,0);if(Math.abs(n.y)>.9)s.set(0,0,1);const u=s.clone().cross(n).normalize().multiplyScalar(w/2),v=n.clone().cross(u).normalize().multiplyScalar(t/2),r=o=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[a[0]+u.x*i+v.x*j+d.x*o,a[1]+u.y*i+v.y*j+d.y*o,a[2]+u.z*i+v.z*j+d.z*o]);this.hexa([...r(0),...r(1)],c)}
 rod(a,b,r,c,k=8){const A=new THREE.Vector3(...a),d=new THREE.Vector3(...b).sub(A),n=d.clone().normalize(),s=Math.abs(n.y)>.9?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0),u=s.cross(n).normalize(),v=n.clone().cross(u),q=(i,o)=>{const t=i/k*Math.PI*2,x=Math.cos(t)*r,y=Math.sin(t)*r;return[a[0]+u.x*x+v.x*y+d.x*o,a[1]+u.y*x+v.y*y+d.y*o,a[2]+u.z*x+v.z*y+d.z*o]};
  for(let i=0;i<k;i++){this.quad(q(i,0),q(i+1,0),q(i+1,1),q(i,1),c);if(i>1){this.tri(q(0,1),q(i-1,1),q(i,1),lit(c,1.08));this.tri(q(0,0),q(i,0),q(i-1,0),c)}}}
 stud(x,y,z,r,c,h=.07,k=8){const q=(i,o)=>[x+Math.sin(i/k*6.28318)*r,y+o,z+Math.cos(i/k*6.28318)*r];for(let i=0;i<k;i++){this.quad(q(i,0),q(i+1,0),q(i+1,h),q(i,h),c);if(i>1)this.tri(q(0,h),q(i-1,h),q(i,h),lit(c,1.12))}}
 geo(cg,wreck){const g=new THREE.BufferGeometry(),p=new Float32Array(this.p);if(cg)for(let i=0;i<p.length;i+=3){p[i]-=cg.x;p[i+1]-=cg.y;p[i+2]-=cg.z}g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));return g}}
const cut=(P,a,v,keep)=>{const o=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],dp=(p[a]-v)*keep,dq=(q[a]-v)*keep;if(dp>=0)o.push(p);if(dp>=0!==dq>=0){const t=dp/(dp-dq);o.push(p.map((x,k)=>x+(q[k]-x)*t))}}return o};
/* half-width of the outer side at height y, station z */
const flank=(part,z,y)=>{const S=part.st;let i=0;while(i<S.length-2&&z>S[i+1][0])i++;const t=D.clamp((z-S[i][0])/(S[i+1][0]-S[i][0])),k=S[i][1].length,Y=[],W=[];for(let j=0;j<k;j++){Y.push(D.mix(S[i][1][j],S[i+1][1][j],t));W.push(D.mix(S[i][2][j],S[i+1][2][j],t))}for(let j=0;j<k-1;j++)if(y<=Y[j+1]||j===k-2)return{w:D.mix(W[j],W[j+1],D.clamp((y-Y[j])/(Y[j+1]-Y[j]))),gun:Y[k-1],low:Y[k-2]}};
const numerals=(P,s,px,put,c)=>{s=String(s);const w=s.length*4-1;[...s].forEach((ch,n)=>{const f=FONT[+ch]||FONT[0];for(let r=0;r<5;r++)for(let k=0;k<3;k++)if(f[r]>>(2-k)&1)put(P,((n*4+k)-(w-1)/2)*px,(2-r)*px,px*1.02,c)})};
const cache={};
const build=(size,q,h)=>{const P=new Pile(7+size.length),dk=q.deck,L=q.L,cg=h.cg,big=size==='wide',tiny=size==='work',wl=q.hull.waterline,top=q.hull.parts[q.hull.parts.length-1],gunMax=Math.max(...top.st.map(s=>s[1].at(-1)));
 /* hull skin, cut into courses like brickwork; dark where the sea keeps it wet, one orange course */
 const course=big?.3:tiny?.24:.29,len=big?1.6:tiny?.8:1.1,sr=big?.2:tiny?.1:.13,stripe=Math.min(...top.st.map(s=>s[1].at(-1)))-(big?.36:.28);
 for(let t=0;t<h.nt;t++){if(h.tag[t]==='top')continue;let poly=[0,1,2].map(k=>{const v=h.tri[3*t+k];return[h.v[3*v],h.v[3*v+1]+cg.y,h.v[3*v+2]+cg.z]});if(h.tag[t]==='bow'){poly=cut(poly,1,dk.y,-1);if(poly.length<3)continue}
  const y0=Math.min(...poly.map(p=>p[1])),y1=Math.max(...poly.map(p=>p[1]));for(let r=Math.floor((y0-wl-.1)/course);r<=Math.floor((y1-wl-.1)/course);r++){const a=wl+.1+r*course,row=cut(cut(poly,1,a,1),1,a+course,-1);if(row.length<3)continue;const za=Math.min(...row.map(p=>p[2])),zb=Math.max(...row.map(p=>p[2])),off=(r&1)*len/2;
   for(let k=Math.floor((za-off)/len);k<=Math.floor((zb-off)/len);k++){const br=row.length>2?cut(cut(row,2,k*len+off,1),2,(k+1)*len+off,-1):[];if(br.length<3)continue;const x=Math.abs(Math.sin(k*12.9898+r*78.233+(poly[0][0]>0?3:0))*43758.5)%1;const isO=Math.abs(a+course/2-stripe)<course/2,c=isO?lit(ORANGE,.94+x*.1):r<0?lit(WET,.8+x*.4):lit(x>.93?RUST:x>.5?IRON:IRON2,.88+x*.2);for(let i=1;i<br.length-1;i++)P.tri(br[0],br[i],br[i+1],c)}}}
 /* inner walls and gunwale cap with studs */
 /* seams where a side can tear, so a torn panel ends in a clean edge */
 const seam=(()=>{const h0=q.house,n=big?5:tiny?3:4,z0=h0.z+h0.d/2+.2,z1=L/2-(big?1.7:1.1),Z=top.st.map(s=>s[0]);for(let i=0;i<=n;i++)Z.push(D.mix(z0,z1,i/n));Z.sort((a,b)=>a-b);const out=[];for(const z of Z){if(out.length&&z-out.at(-1)[0]<.02)continue;let i=0;while(i<top.st.length-2&&z>top.st[i+1][0])i++;const A=top.st[i],B=top.st[i+1],t=D.clamp((z-A[0])/(B[0]-A[0]));out.push([z,A[1].map((v,k)=>D.mix(v,B[1][k],t)),A[2].map((v,k)=>D.mix(v,B[2][k],t))])}return out})();
 for(let s=0;s<seam.length-1;s++)for(const e of[-1,1]){const [za,ya,wa]=seam[s],[zb,yb,wb]=seam[s+1],k=ya.length-1,xi=dk.x,cap=big?.34:tiny?.2:.24;
P.hexa([[e*xi,dk.y-.05,za],[e*(xi+.06),dk.y-.05,za],[e*(xi+.06),dk.y-.05,zb],[e*xi,dk.y-.05,zb],[e*xi,ya[k],za],[e*(xi+.06),ya[k],za],[e*(xi+.06),yb[k],zb],[e*xi,yb[k],zb]],lit(DARK,1.2));
  const r=(z,y,w)=>[[e*(w+.05),y-.06,z],[e*(w+.05-cap),y-.06,z],[e*(w+.05-cap),y+.07,z],[e*(w+.05),y+.07,z]];P.hexa([...r(za,ya[k],wa[k]),...r(zb,yb[k],wb[k])],IRON2);
  const n=Math.round((zb-za)/(sr*3.2));for(let i=0;i<n;i++){const t=(i+.5)/n;P.stud(e*(D.mix(wa[k],wb[k],t)+.05-cap/2),D.mix(ya[k],yb[k],t)+.07,D.mix(za,zb,t),sr*.8,IRON2,.06,6)}}
 P.box(0,(dk.y+top.st[0][1].at(-1))/2,dk.z0-.05,2*dk.x,top.st[0][1].at(-1)-dk.y+.02,.1,lit(DARK,1.2));P.box(0,top.st[0][1].at(-1)+.005,dk.z0-.06,2*dk.x,.13,.3,IRON2);
 /* ribs outside, frames inside */
 const nr=big?8:tiny?5:8;for(let i=0;i<nr;i++){const z=D.mix(-L/2+.35,L/2-.35,i/(nr-1));for(const e of[-1,1]){const g=flank(top,z,9),lo=big?1.14:Math.max(g.low,.3)+.02,a=flank(top,z,lo),w=big?.3:tiny?.12:.17;P.beam([e*(a.w+.03),lo,z],[e*(g.w+.03),g.gun-.08,z],.12,w,DARK);if(i&&i<nr-1&&!tiny)P.box(e*(dk.x-.05),(dk.y+g.gun)/2,z+.05,.1,g.gun-dk.y-.1,w*.8,IRON)}}
 /* tyre fenders: they sit where the collision balls are */
 for(const z of big?[-5,-1.7,1.7,5]:tiny?[-1.6,1.2]:[-3.4,-.6,2.2])for(const e of[-1,1]){const y=big?1.5:tiny?.82:1.28,x=flank(top,z,y).w,r=big?.46:tiny?.24:.34;P.rod([e*x,y,z],[e*(x+.2),y,z],r,TYRE,10);P.rod([e*(x+.19),y,z],[e*(x+.215),y,z],r*.45,DARK,8)}
 /* deck: planks with rows of studs, rails where the wheels run */
 const nz=Math.round((dk.z1-dk.z0)/(big?1:.62)),dz=(dk.z1-dk.z0)/nz;for(let i=0;i<nz;i++)for(let j=0;j<(big?4:1);j++){const w=2*dk.x/(big?4:1);P.box(-dk.x+w*(j+.5),dk.y-.07,dk.z0+dz*(i+.5),w-.015,.13,dz-.02,(i+j)%5===4?lit(RUST,.8):DECK,.16)}
 const sx=big?1.05:tiny?.5:.58,nx=Math.floor((dk.x-.12)/sx);for(let i=0;i<nz;i+=big?1:1)for(let j=-nx;j<=nx;j++)if((i+j)%2===0)P.stud(j*sx,dk.y-.005,dk.z0+dz*(i+.5),sr,DECK,.03,6);
 /* bow posts that hold the chains, with a sheave on each and a tie down to the gunwale */
 const pz=L/2-(big?1.2:.75),ph=big?4.3:tiny?1.95:3.05,post=[];for(const e of[-1,1]){const x=e*(flank(top,pz,9).w-(big?.2:.1)),g=flank(top,pz,9).gun,w=big?.42:tiny?.16:.24;P.box(x,(g+ph)/2-.1,pz,w,ph-g+.2,w,IRON2);P.box(x,ph,pz,w*1.5,w*.8,w*1.5,DARK);P.stud(x,ph+w*.4,pz,w*.5,STEEL);P.beam([x,ph-.15,pz],[x,g,pz-(big?2:tiny?.7:1.2)],w*.5,w*.5,IRON);P.rod([x-e*w*.6,ph-.05,pz+.02],[x-e*w*1.1,ph-.05,pz+.02],w*.7,STEEL,8);post.push([x-e*w*.8,ph,pz])}
 /* winch drum in front of the house */
 const hs=q.house,hx=hs.w/2,hh=hs.h+dk.y;if(!tiny){const z=hs.z+hs.d/2+(big?.55:.36),r=big?.3:.19,w=hs.w*.42;P.rod([-w,dk.y+r+.1,z],[w,dk.y+r+.1,z],r*.8,RUST,8);for(const e of[-1,1])P.rod([e*w,dk.y+r+.1,z],[e*(w+.08),dk.y+r+.1,z],r*1.25,STEEL,10)}
 /* wheelhouse: brick base, dark glass, slab roof with a plain number */
 const wh=hs.h*.52,ey=dk.y+wh,k=Math.max(2,Math.round(wh/.3));for(let i=0;i<k;i++){const y=dk.y+wh*(i+.5)/k;P.box((i&1?1:-1)*hs.w*.25,y,hs.z,hs.w*.5,wh/k-.01,hs.d,IRON2,.2);P.box((i&1?-1:1)*hs.w*.25,y,hs.z,hs.w*.5,wh/k-.01,hs.d,IRON,.2)}
 P.box(0,ey+(hh-ey)/2,hs.z,hs.w-.14,hh-ey,hs.d-.14,GLASS,0);for(const x of[-hx+.07,0,hx-.07])for(const z of[-1,1])P.box(x,ey+(hh-ey)/2,hs.z+z*(hs.d/2-.06),.13,hh-ey,.12,IRON2);P.box(0,hh+.06,hs.z,hs.w+.3,.16,hs.d+.3,IRON2,0);
 for(const x of[-1,1])for(let i=0;i<4;i++)P.stud(x*(hx+.02),hh+.14,hs.z+(i-1.5)*(hs.d+.1)/4,sr*.8,IRON2,.06,6);
 P.rod([hx*.8,hh,hs.z-hs.d*.45],[hx*.8,hh+(big?1.7:1.05),hs.z-hs.d*.45],.05,STEEL,6);P.box(hx*.8,hh+(big?1.7:1.05),hs.z-hs.d*.45,.16,.16,.16,WHITE); // lamp mast
 if(tiny){ // tow post, a frame to keep the line off the engines, and lockers
  P.rod([0,dk.y,-1.9],[0,dk.y+1.15,-1.9],.13,STEEL,8);P.rod([-.42,dk.y+.85,-1.9],[.42,dk.y+.85,-1.9],.08,STEEL,8);P.stud(0,dk.y+1.15,-1.9,.17,DARK,.09);for(const e of[-1,1])P.beam([0,dk.y+.7,-1.9],[e*.5,dk.y,-1.2],.1,.1,IRON);
  for(const e of[-1,1])P.rod([e*1.12,1.2,-2.75],[e*1.0,1.75,-2.75],.05,IRON2,6);P.rod([-1,1.75,-2.75],[1,1.75,-2.75],.055,IRON2,6);P.box(0,1.0,-3.42,1.9,.36,.12,DARK)}
 else{ // stern gear: exhaust, screw guard and rudder
  for(const s of q.screws){P.box(s.x,s.y+.05,s.z-.28,.09,s.r*2.4,.4,DARK);P.rod([s.x,s.y,s.z+.05],[s.x,s.y,s.z-.06],s.r,STEEL,8)}P.rod([-hx-.18,dk.y+.4,hs.z-.2],[-hx-.18,hh+.35,hs.z-.2],big?.13:.09,RUST,8)}
 /* the ramp, lying along +z from its hinge */
 const R=new Pile(5),rp=q.ramp,t=big?.2:tiny?.08:.13,n=big?9:tiny?6:7;for(let i=0;i<n;i++)for(let j=0;j<(big?4:2);j++){const w=2*rp.x/(big?4:2);R.box(-rp.x+w*(j+.5),-t/2,rp.L*(i+.5)/n,w-.012,t,rp.L/n-.02,(i*3+j)%7===3?lit(RUST,.9):IRON2,.2)}
 for(let i=0;i<n;i++)R.box(0,.02,rp.L*(i+.5)/n,2*rp.x-.3,.05,.09,DARK);for(const e of[-1,1]){R.box(e*(rp.x-.07),.05,rp.L/2,.14,.16,rp.L,IRON);for(let i=0;i<n;i++)R.stud(e*(rp.x-.07),.13,rp.L*(i+.5)/n,sr*.55,IRON2,.05,6);R.beam([e*rp.x*.55,-t-.05,.1],[e*rp.x*.55,-t-.05,rp.L-.1],.14,.1,DARK)}R.box(0,-t/2,rp.L-.02,2*rp.x,t*1.3,.1,STEEL);R.rod([-rp.x,-.02,0],[rp.x,-.02,0],t*.7,STEEL,8);
 return{hull:P.geo(cg),ramp:R.geo(),post,t,hh,wreck:null}};
const LINK=(()=>{let g;return()=>{if(g)return g;const P=new Pile(3);for(const [x,y,w,h] of[[0,.5,1,.28],[0,-.5,1,.28],[.42,0,.26,1],[-.42,0,.26,1]])P.box(x*.55,y*.1*0,(y),.0001+w*.62,.22,h,STEEL);g=P.geo();return g}})();
D.craftModel=(c,q,h)=>{const m=cache[c.size]??=build(c.size,q,h),M=D.craftMat??={hull:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.2}),wreck:new THREE.MeshStandardMaterial({vertexColors:true,color:0xb08468,roughness:.92,metalness:.05}),chain:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.4}),
   water:new THREE.MeshStandardMaterial({color:0x3f5a60,roughness:.16,metalness:0,transparent:true,opacity:.84}),mask:new THREE.MeshBasicMaterial({colorWrite:false,transparent:true,side:THREE.DoubleSide})};
 const g=c.mesh=new THREE.Group(),cg=h.cg,dk=q.deck,big=c.size==='wide',tiny=c.size==='work',top=q.hull.parts.at(-1),add=(geo,mat,parent=g)=>{const o=new THREE.Mesh(geo,mat);o.castShadow=o.receiveShadow=true;parent.add(o);return o};
 const hull=add(m.hull,M.hull),hingeG=new THREE.Group();hingeG.position.set(0,c.deckY,c.hinge.z);g.add(hingeG);const ramp=add(m.ramp,M.hull,hingeG);
 /* painted number: both sides, wheelhouse roof, and the outside of the ramp */
 const N=new Pile(),px=big?.17:tiny?.13:.19,nz_=big?3.4:tiny?.35:.8,ny=big?1.62:tiny?.86:1.45;
 for(const e of[-1,1])numerals(N,c.number,px,(P,u,v,s,k)=>{const z=nz_-e*u,y=ny+v,x=flank(top,z,y).w;P.box(e*(x+.005),y,z,.03,s,s,k,0)},WHITE);
 const hs=q.house,rx=Math.min(hs.w/4,hs.d/5.5);numerals(N,c.number,rx,(P,u,v,s,k)=>P.box(-u,m.hh+.15,hs.z+v,s,.03,s,k,0),WHITE);add(N.geo(cg),M.hull);
 const F=new Pile(),fx=big?.42:tiny?.18:.3;numerals(F,c.number,fx,(P,u,v,s,k)=>P.box(u,-m.t-.06,q.ramp.L*.52+v,s,.05,s,k,0),WHITE);add(F.geo(),M.hull,hingeG);
 /* chains: links laid along a sagging line from post to ramp lip */
 const nl=big?16:tiny?9:12,ch=new THREE.InstancedMesh(LINK(),M.chain,nl*2);ch.castShadow=true;ch.frustumCulled=false;g.add(ch);
 /* water in the well */
 const nx=3,nz=9,wg=new THREE.PlaneGeometry(2*dk.x,dk.z1-dk.z0,nx-1,nz-1).rotateX(-Math.PI/2),w=new THREE.Mesh(wg,M.water);w.position.z=(dk.z0+dk.z1)/2-cg.z;w.renderOrder=-2;w.visible=false;g.add(w);
 const lid=[];for(const s of top.st)lid.push(s);const LP=new Pile();for(let i=0;i<lid.length-1;i++){const a=lid[i],b=lid[i+1],y=(s)=>s[1].at(-1)-.03,W=s=>s[2].at(-1)-.02;LP.quad([-W(a),y(a),a[0]],[-W(b),y(b),b[0]],[W(b),y(b),b[0]],[W(a),y(a),a[0]],WHITE)}const mask=new THREE.Mesh(LP.geo(cg),M.mask);mask.renderOrder=-1;g.add(mask);
 const legs=[];if(tiny)for(const s of q.screws){const P=new Pile(9);P.box(0,1.02,-.05,.3,.5,.42,DARK);P.box(0,1.3,-.05,.32,.08,.46,IRON2);P.stud(0,1.34,-.05,.1,IRON2,.05,6);P.box(0,.42,0,.12,.8,.2,IRON);P.box(0,s.y+.02,-.02,.13,.13,.42,DARK);P.rod([0,s.y,-.22],[0,s.y,-.27],s.r,STEEL,8);const o=add(P.geo(),M.hull);o.position.set(s.x,-cg.y,s.z-cg.z+.05);legs.push(o)}
 D.scene.add(g);c.parts={hull,ramp,mask,water:w,chains:ch};
 const A=new THREE.Vector3(),B=new THREE.Vector3(),T=new THREE.Vector3(),mx=new THREE.Matrix4(),qt=new THREE.Quaternion(),Zed=new THREE.Vector3(0,0,1),roll=new THREE.Quaternion(),sc=new THREE.Vector3(),taut=[];let shown=9;
 c.draw=(dt)=>{const b=c.body;g.position.copy(b.pos);g.quaternion.copy(b.quat);hingeG.rotation.x=-c.theta;for(const o of legs)o.rotation.y=-c.steer*q.swivel;
  if(Math.abs(shown-c.theta)>.002){shown=c.theta;const ls=big?.3:tiny?.13:.17;let i=0;for(const [x,y,z] of m.post){const e=Math.sign(x);A.set(x,y-cg.y,z-cg.z);B.set(e*(q.ramp.x-.1),c.deckY+Math.sin(c.theta)*q.ramp.L*.94,c.hinge.z+Math.cos(c.theta)*q.ramp.L*.94);const len=A.distanceTo(B),sag=Math.min(.5,(1-c.ramp)*.25+(c.tension>0?0:.12))*(big?2:tiny?.5:1);let pX=A.x,pY=A.y,pZ=A.z;
    for(let k=1;k<=nl;k++){const t=k/nl;T.lerpVectors(A,B,t);T.y-=sag*4*t*(1-t);const dx=T.x-pX,dy=T.y-pY,dz=T.z-pZ,l=Math.hypot(dx,dy,dz)||1;qt.setFromUnitVectors(Zed,sc.set(dx/l,dy/l,dz/l));roll.setFromAxisAngle(Zed,k&1?Math.PI/2:0);qt.multiply(roll);mx.compose(sc.set((pX+T.x)/2,(pY+T.y)/2,(pZ+T.z)/2),qt,new THREE.Vector3(ls,ls,l*.86));ch.setMatrixAt(i++,mx);pX=T.x;pY=T.y;pZ=T.z}}ch.instanceMatrix.needsUpdate=true}
  w.visible=c.flood>.12&&!c.capsized;if(w.visible){const p=wg.attributes.position,d=c.flood/(4*dk.x*(dk.z1-dk.z0)/2),s=c.slosh;for(let i=0;i<p.count;i++)p.setY(i,c.deckY+Math.min(c.gunwale-c.deckY-.05,Math.max(-.03,d+.02+s.sx*p.getX(i)+s.sz*p.getZ(i))));p.needsUpdate=true;wg.computeVertexNormals()}
  mask.visible=!c.sunk&&!c.capsized&&c.flood<c.floodCap*.7;
  if(c.sunk&&!c.wrecked){c.wrecked=true; // crumple: the back sags, plates buckle, paint goes
   const crush=(geo,amp,L)=>{const n=geo.clone(),p=n.attributes.position,v=[0,0,0];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.round(x*3)*12.99+Math.round(z*2)*78.2+Math.round(y*3)*37.7,j=k=>((Math.sin(a+k*5.1)*4375.85)%1)*amp,u=z/L;p.setXYZ(i,x+j(1)+u*u*x*.12+(y>0?.35*Math.sin(u*5+1)*amp*2:0),y+j(2)-Math.max(0,u-.1)*.7*amp*6*Math.max(0,x*.35+.6)*.3,z+j(3))}n.computeVertexNormals();return n};
   hull.geometry=crush(m.hull,big?.2:tiny?.09:.13,q.L/2);hull.material=M.wreck;ramp.geometry=crush(m.ramp,big?.14:.08,q.ramp.L);ramp.material=M.wreck}};
 c.unmount=()=>{D.scene.remove(g);wg.dispose();ch.dispose?.()}};
}
