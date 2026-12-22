/* CREW. People who walk, wade, swim, fall over, get up and carry things.
   Order of work each 1/60 step:
     control()/auto()  decide what a person wants (p.want, p.mode)
     mod.step          speed from ground, load and water; balance; feet; forces on decks and water
     mod.sub           hands holding cargo pull on it with limited strength
     mod.post          after decks have moved, everyone standing on one is carried with it
   A planted foot is stored in the frame of what it stands on and is not touched until it lifts.
   Local +Z is forward and +X is the person's left, the same as for bodies. */
(()=>{
const {sin,cos,hypot,min,max,abs,sqrt,PI,atan2,sign,floor}=Math,{clamp,sm,mix}=D;
/* cheap forms: no exp or trig, called some thousand times a step */
const damp=(a,b,r,dt)=>b+(a-b)/(1+r*dt),wrap=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a};
const G=D.G,RHO=D.RHO,DOWN='down';
D.people=[];D.crewGoal=D.crewGoal||null;

/* ---------- who they are ---------- */
const ORANGE=0xf26a1b,BONE=0xe2dcc8;
const LOOKS={
 cook :{name:'Ladle',  height:1.80,bulk:1.08,mass:90, pace:1.40,strength:62,coat:0x5a5148,legs:0x3d3c3b,mask:BONE,    likes:{griddle:9,pail:4},job:'help'},
 plank:{name:'Rafter', height:2.16,bulk:.88, mass:92, pace:1.62,strength:66,coat:0x5d6a70,legs:0x44474a,mask:0xb9b2a0,likes:{plate:9},gear:9,job:'dig'},
 wide :{name:'Anvil',  height:1.64,bulk:1.52,mass:124,pace:1.16,strength:98,coat:0x77684f,legs:0x403c33,mask:0x8b8a84,likes:{generator:9,drum:6},job:'push'},
 quick:{name:'Minnow', height:1.38,bulk:.84, mass:52, pace:1.78,strength:34,coat:0xc9c1aa,legs:0x3a3c3f,mask:BONE,    likes:{pail:6},job:'help'},
 pail :{name:'Bucket', height:1.70,bulk:1.0, mass:80, pace:1.36,strength:56,coat:0x4c6266,legs:0x363b3d,mask:0x55524c,likes:{crate:5,pail:5},job:'bail'},
 scarf:{name:'Muffler',height:1.88,bulk:.92, mass:78, pace:1.50,strength:52,coat:0x3d434a,legs:0x6a6253,mask:BONE,    likes:{crate:4},job:'haul'}
};
const NAMED=Object.keys(LOOKS),COATS=[0x5b6468,0x4a453d,0x7a6a52,0x3c4a4a,0x8f8a7c,0x44494d],MASKS=[BONE,0xb9b2a0,0x8b8a84,0x7a6a52];
const EXTRA=['Rivet','Shim','Dowel','Gasket','Cotter','Bung','Trivet','Hasp','Sprocket','Ferrule','Bobbin','Toggle','Skillet','Grommet','Clevis','Washer','Tappet','Swivel','Burlap','Pulley','Lintel','Spigot','Thimble','Ratchet','Tinder','Cleat','Bracket','Funnel','Mallet','Spool'];
const LINES={topple:['Rude.','Again?','Boots full.'],up:['Fine. Fine.','Still dry-ish.'],swim:['Not my plan.','Cold. Noted.'],heavy:['Need a hand.','Other end, please.'],deep:['Too deep.','After you.'],drop:['There. Done.','That lives here.'],stuck:['Who parked this?','Dig, then.'],griddle:['Lunch?','Finally, heat.'],bail:['Sea goes outside.']};
let rng=null,lastSaid=-99,saidCount=0,dropCount=0,extraCount=0;

/* ---------- floor and water under a point ---------- */
const gBuf={},sBuf={};
const mkFloor=()=>({y:0,nx:0,ny:1,nz:0,pack:1,wet:0,friction:1,body:null,vx:0,vz:0,water:undefined});
function floorAt(x,z,yMax,o){const g=D.ground.sample(x,z,gBuf),d=D.deck.at(x,z,yMax);
 if(d&&d.y>g.y){o.y=d.y;o.nx=d.nx;o.ny=d.ny;o.nz=d.nz;o.pack=1;o.wet=.3;o.friction=.75;o.body=d.body;o.vx=d.vx;o.vz=d.vz;o.water=d.water}
 else{o.y=g.y;o.nx=g.nx;o.ny=g.ny;o.nz=g.nz;o.pack=g.pack??.7;o.wet=g.wet??0;o.friction=g.friction??1;o.body=null;o.vx=o.vz=0;o.water=undefined}return o}
const craftOf=b=>{if(!b)return null;for(const c of D.crafts||[])if(c.body===b)return c;return null};
/* inside of a hull in its own frame, read from its walls so any craft design works */
const rects=new WeakMap();
function rect(b){let r=rects.get(b);if(r)return r;r={x0:-1.5,x1:1.5,z0:-5,z1:5};if(b.walls.length){r={x0:9,x1:-9,z0:9,z1:-9};/* the first four walls bound the well; later ones are the outer skin */for(const w of b.walls.slice(0,4)){r.x0=min(r.x0,w.x1,w.x2);r.x1=max(r.x1,w.x1,w.x2);r.z0=min(r.z0,w.z1,w.z2);r.z1=max(r.z1,w.z1,w.z2)}}rects.set(b,r);return r}
const lp=new THREE.Vector3(),wp=new THREE.Vector3(),wv=new THREE.Vector3(),fl=mkFloor(),fl2=mkFloor();
const rampOpen=c=>(c.ramp??0)>.73&&c.rampGoal!==0;   // the bow gate opens at .72; a boat raising its ramp takes nobody
function rampTip(c,o){const f=c.rampFoot&&c.rampFoot();if(f)return c.body.toLocal(f,o);return o.set(0,0,rect(c.body).z1+2.9)}
/* depth of water around someone standing on a deck: bilge water inside a hull, open sea on its ramp or if it has sunk */
function deckWater(p,f,s){if(f.water!==undefined)return f.water;const c=craftOf(f.body);if(!c||c.sunk)return max(0,s.eta-p.pos.y);
 const r=rect(c.body);c.body.toLocal(p.pos,lp);return lp.z>r.z1?max(0,s.eta-p.pos.y):(c.flood||0)/((r.x1-r.x0)*(r.z1-r.z0))}

/* ---------- making a person ---------- */
D.makePerson=(o={})=>{rng=rng||D.makeRng(D.seed^0xC4E3);
 let look=o.look;if(!look&&o.name)look=NAMED.find(k=>LOOKS[k].name===o.name);
 if(!look)look=NAMED.find(k=>!D.people.some(p=>p.look===k))||'hand';
 const a=rng(),b=rng(),c=rng(),K=LOOKS[look]||{name:EXTRA[extraCount%EXTRA.length],height:1.58+.32*a,bulk:.88+.3*b,mass:66+34*b,pace:1.28+.3*c,strength:44+22*b,coat:COATS[extraCount%6],legs:[0x3a3a3b,0x4a4d50,0x5a5142][extraCount%3],mask:MASKS[floor(c*4)],likes:{}};
 if(!LOOKS[look])extraCount++;
 const p=D.addEntity({kind:'person',look,name:o.name||K.name,body:null,alive:true,height:K.height,bulk:K.bulk,mass:K.mass,pace:K.pace,strength:K.strength,K,
  accent:LOOKS[look]?look:['scarf0','cap','bare','cap','scarf0','bare','pail'][floor(a*6.99)],
  pos:{x:o.x||0,y:o.y??0,z:o.z||0},vel:{x:0,y:0,z:0},yaw:o.yaw??PI,state:'stand',carry:null,task:null,job:null,afloat:false,load:K.gear||0,tire:0,
  rv:{x:0,z:0},vy:0,sup:null,dv:{x:0,z:0},da:{x:0,z:0},loc:new THREE.Vector3(),last:{x:1e9,y:0,z:0},
  want:{x:0,z:0,run:false,face:null},mode:null,ext:{x:0,y:0,z:0},
  depth:0,flow:{x:0,z:0},eta:-99,grip:1,slow:1,
  tilt:{x:0,z:0},tv:{x:0,z:0},fav:{x:0,z:0},lean:{x:0,z:0},brace:0,fall:0,swim:0,fdir:{x:0,z:1},timer:0,climb:null,
  ph:0,moving:false,py:0,shift:0,feet:[0,1].map(i=>({i,x:0,y:0,z:0,yaw:PI,down:false,free:false,t:1,T:.3,sx:0,sy:0,sz:0,syaw:0,tx:0,tz:0,gy:0,nx:0,ny:1,nz:0,body:null,loc:new THREE.Vector3(),cyc:false,roll:0})),
  nav:{at:-9,hx:0,hz:0,tx:0,tz:0,side:1,px:0,pz:0,pt:0,detour:0,dx:0,dz:0,cs:[]},lane:null,saidAt:-99,wt:rng()*9,hold:null,
  hand:[{x:0,y:-.5,z:0},{x:0,y:-.5,z:0}],gaze:0,trail:null,
  /* what others may call */
  give(t){/* an order to go somewhere, or the end of one, does not make them drop what they hold */
   const L=this.carry&&lifts.get(this.carry);if(L&&L.men[0]===this&&(t?t.type==='go':this===D.active)){this.task={type:'carry',body:this.carry,to:t?{x:t.x,z:t.z}:null,keep:true};this.job=this.hold=null;return this}
   drop(this);this.job=null;this.hold=null;this.task=t?{...t}:null;return this},
  push(fx,fy,fz){this.ext.x+=fx;this.ext.y+=fy;this.ext.z+=fz},   // newtons, for one step: ropes, bites, jets
  say(text){lastSaid=D.time;this.saidAt=D.time;D.events.emit('say',{entity:this,text,pos:{...this.pos}})},
  topple(dx=0,dz=1){topple(this,dx,dz)},
  control(k,dt){control(this,k,dt)},auto(dt){auto(this,dt)},verbs(){return verbs(this)}});
 place(p);D.people.push(p);return p};
function quip(p,key,chance=.3){if(D.time-lastSaid<7||D.time-p.saidAt<24)return;const l=LINES[key];const r=rng();if(r<chance)p.say(l[(saidCount++)%l.length])}

/* put someone down fresh where they are now: used at birth and when another module moves them */
function place(p){const P=p.pos,f=floorAt(P.x,P.z,P.y+1.2,fl);p.sup=f.body;p.dv.x=f.vx;p.dv.z=f.vz;p.rv.x=p.rv.z=0;p.vy=0;p.climb=null;p.fresh=true;
 if(P.y<f.y||P.y-f.y<1.2)P.y=f.y;
 for(const F of p.feet)setHome(p,F),F.y=P.y,F.yaw=p.yaw,plant(p,F,f,true);
 p.py=P.y+.86*p.height/1.75;p.tilt.x=p.tilt.z=p.tv.x=p.tv.z=0;p.moving=false;p.trail=null;anchor(p)}
function anchor(p){const P=p.pos;if(p.sup)p.sup.toLocal(P,p.loc);p.last.x=P.x;p.last.y=P.y;p.last.z=P.z}
const side=i=>i?-1:1,Xx=p=>cos(p.yaw),Xz=p=>-sin(p.yaw);
const stance=p=>(.115+.05*p.brace)*p.height/1.75*(.6+.4*p.bulk);
function setHome(p,F){const w=stance(p)*side(F.i);F.x=p.pos.x+Xx(p)*w;F.z=p.pos.z+Xz(p)*w}
function plant(p,F,f,quiet){F.down=true;F.free=false;F.t=1;F.roll=0;F.body=f.body;F.nx=f.nx;F.ny=f.ny;F.nz=f.nz;if(F.body)F.body.toLocal(F,F.loc);
 if(quiet)return;const s=hypot(p.rv.x,p.rv.z),wet=p.depth>.03?1:f.wet;D.events.emit('foot',{pos:{x:F.x,y:F.y,z:F.z},wet,hard:f.body?1:f.pack,load:p.mass+p.load,entity:p,impulse:p.mass*(.4+s*.4)});
 if(!f.body&&D.ground.press)D.ground.press(F.x,F.z,.16,(p.mass+p.load)*G/.05);
 if(p.depth>.08&&p.depth<.7&&s>1)D.events.emit('splash',{pos:{x:F.x,y:p.eta,z:F.z},impulse:p.mass*s*.5,size:.25})}

/* ---------- falling and floating ---------- */
function topple(p,dx,dz){if(p.state===DOWN||p.climb||p.afloat)return;const l=hypot(dx,dz)||1;p.fdir.x=dx/l;p.fdir.z=dz/l;p.state=DOWN;p.timer=1.1+p.wt*.06;drop(p);p.hold=null;p.mode=null;
 for(const F of p.feet){F.down=false;F.free=true;F.body=null}
 D.events.emit('topple',{entity:p,pos:{...p.pos},impulse:p.mass*2});if(p.depth>.1){D.events.emit('splash',{pos:{x:p.pos.x,y:p.eta,z:p.pos.z},impulse:p.mass*2.5,size:.7});if(D.spray)D.spray.burst(p.pos.x,p.eta,p.pos.z,p.flow.x*.4,2,p.flow.z*.4,14,.12)}}
function relift(p){for(const F of p.feet){F.free=false;F.down=false;F.sx=F.x;F.sy=F.y;F.sz=F.z;F.syaw=p.yaw;F.t=F.i?-.25:0;F.T=.34;F.gy=p.pos.y;F.cyc=true}p.moving=false}
function setSupport(p,b,vx,vz){if(b===p.sup){p.dv.x=vx;p.dv.z=vz;return}p.rv.x+=p.dv.x-vx;p.rv.z+=p.dv.z-vz;p.dv.x=vx;p.dv.z=vz;p.sup=b;p.da.x=p.da.z=0;p.fresh=true}

/* ---------- one step of one person ---------- */
function physics(p,dt){const P=p.pos,H=p.height,k=H/1.75,W=p.want,rv=p.rv;
 if(abs(P.x-p.last.x)+abs(P.z-p.last.z)+abs(P.y-p.last.y)>.3)place(p);
 const f=floorAt(P.x,P.z,P.y+.55,fl);
 /* two boats rubbing sides: stay on the deck you are on, even if the other is higher */
 if(p.sup&&f.body!==p.sup){const c=craftOf(p.sup),d=c&&c.deck&&c.deck(P.x,P.z,P.y+.55);if(d&&d.y>P.y-.3&&craftOf(f.body)){f.y=d.y;f.nx=d.nx;f.ny=d.ny;f.nz=d.nz;f.vx=d.vx;f.vz=d.vz;f.body=p.sup;f.water=d.water}}
 let s=D.sea.sample(P.x,P.z,sBuf);p.eta=s.eta;
 if(p.climb)return climbStep(p,dt);
 const inHull=f.body&&!p.afloat;const dep=inHull?deckWater(p,f,s):max(0,s.eta-f.y);
 const dryHull=inHull&&abs(dep-(s.eta-P.y))>.01;
 /* past the chest you float; you stand again when the water shallows (two thresholds, so no flicker) */
 if(!p.afloat&&dep>.69*H&&P.y<s.eta-.66*H){const wasDown=p.state===DOWN;p.afloat=true;p.state='swim';p.fall=wasDown?p.fall:0;drop(p);p.hold=null;setSupport(p,null,0,0);for(const F of p.feet){F.down=false;F.free=true;F.body=null}D.events.emit('swim',{entity:p,pos:{...P}});quip(p,'swim')}
 else if(p.afloat&&dep<.61*H){p.afloat=false;p.state='stand';relift(p);D.events.emit('stand',{entity:p,pos:{...P}})}
 p.depth=p.afloat?dep:max(0,min(dep,s.eta-P.y>0||dryHull?dep:0));const d=p.depth;
 const air=!p.afloat&&P.y>f.y+.42;
 if(!p.afloat)setSupport(p,air?null:f.body,air?0:f.vx,air?0:f.vz);
 p.flow.x=dryHull?p.dv.x:s.u;p.flow.z=dryHull?p.dv.z:s.w;
 /* share of body weight the water carries: legs hold about a third of a body's volume */
 const r=d/H,bf=.35*min(1,r/.5)+.65*clamp((r-.5)/.36),M=p.mass+p.load;p.grip=1-bf;
 const down=p.state===DOWN;
 /* frontal area under water: two legs, then the trunk. Legs swing faster than the body, hence the high coefficient */
 const area=(down?.55*min(d,.4)*1.6:.30*min(d,.5*H)+.46*max(0,min(d,.8*H)-.5*H))*p.bulk,C=.5*RHO*1.35*area/M;
 /* ---- wanted speed from the ground ---- */
 let wx=W.x,wz=W.z;const wl=hypot(wx,wz);let vd=0;if(wl>1e-3){const m=min(1,wl);wx/=wl;wz/=wl;vd=p.pace*(W.run?1.85:p.carry&&p!==D.active?1.3:1)*m}/* a crew under a load does not stroll */
 const gu=-(f.nx*wx+f.nz*wz)/f.ny;                                   // rise per metre along the way we want to go
 const soil=f.body?1:mix(.6,1,sm(.05,.75,f.pack))*(1-.06*f.wet),hill=Math.exp(-2.1*max(0,gu))*(1-.5*clamp(-gu-.2)),cap=p.load/p.strength,loadF=1/(1+.3*cap+.05*cap*cap);
 p.slow=soil*hill*loadF;vd*=p.slow*(1-.15*p.tire);
 if(down)vd=0;if(p.afloat)vd=min(vd,.62*k+.12*p.pace);
 /* stagger: when balance is going the feet are driven under the falling body */
 const tl=hypot(p.tilt.x,p.tilt.z);let vx=wx*vd,vz=wz*vd;if(!down&&tl>.1){vx+=p.tilt.x*4;vz+=p.tilt.z*4}
 let ax=p.ext.x/M,az=p.ext.z/M;p.ext.x=p.ext.y=p.ext.z=0;
 const K=p.afloat?1.5:air?.15:down?0:3.3*(p.grip**1.3),lim=(p.afloat?2:7*f.friction*p.grip+.3);
 let jx=K*(vx-rv.x+(p.afloat?p.flow.x:0)),jz=K*(vz-rv.z+(p.afloat?p.flow.z:0));const jl=hypot(jx,jz);if(jl>lim){jx*=lim/jl;jz*=lim/jl}
 const rx=p.flow.x-(rv.x+p.dv.x),rz=p.flow.z-(rv.z+p.dv.z),rs=dryHull&&d<.02?0:hypot(rx,rz),cd=C*rs/(1+dt*C*rs);
 const fx=cd*rx,fz=cd*rz;ax+=jx+fx;az+=jz+fz;
 if(down){const v=hypot(rv.x,rv.z),gr=.55*G*(1-min(1,d/.38)),q=v>1e-4?min(1/dt,gr/v):0;ax-=rv.x*q;az-=rv.z*q}
 /* wet steel or steep sand: slide down what boots cannot hold */
 const tan=sqrt(max(0,1-f.ny*f.ny))/f.ny;if(!air&&!p.afloat&&tan>.62*f.friction+.12){const q=G*(tan-.62*f.friction-.12)/max(1e-3,hypot(f.nx,f.nz));ax+=f.nx*q;az+=f.nz*q}
 rv.x+=ax*dt;rv.z+=az*dt;const v0=hypot(rv.x,rv.z);if(v0>5){rv.x*=5/v0;rv.z*=5/v0}
 P.x+=rv.x*dt;P.z+=rv.z*dt;
 /* the water feels us too. Sent every fourth step at four times the force, to save calls */
 if(rs>.35&&d>.12&&!dryHull&&(D.tick+p.id)%4===0){const q=-4*M;D.sea.push(P.x,P.z,.7,clamp(fx*q,-6000,6000),0,clamp(fz*q,-6000,6000))}
 /* ---- walls, hulls and things ---- */
 walls(p,s.eta);things(p);
 /* ---- height ---- */
 if(p.afloat){const ty=max(f.y,s.eta-.67*H);P.y+=clamp((ty-P.y)*min(1,9*dt),-.08,.08);p.vy=0}
 else if(air){p.vy-=G*dt;if(d>.3||P.y<s.eta-.2)p.vy*=1-min(1,3*dt);const ny=P.y+max(-.095/dt,p.vy)*dt;if(ny<=f.y+.02){P.y=max(ny,f.y);if(p.vy<-5.2)topple(p,rv.x,rv.z+.01);p.vy=0}else P.y=ny}
 else{const dy=f.y-P.y;P.y+=clamp(dy,-4*dt,3*dt);p.vy=0}
 /* ---- balance: an inverted pendulum pushed by surprises. Steady force is learnt and leant against. ---- */
 const Ff=C*hypot(p.flow.x-p.dv.x,p.flow.z-p.dv.z),bx=dryHull?0:Ff*(p.flow.x-p.dv.x)*d*.5/(.52*H),bz=dryHull?0:Ff*(p.flow.z-p.dv.z)*d*.5/(.52*H);
 const ex=bx-p.da.x*.8,ez=bz-p.da.z*.8;p.fav.x=damp(p.fav.x,ex,1.3,dt);p.fav.z=damp(p.fav.z,ez,1.3,dt);
 if(!down&&!p.afloat){const h=.52*H,st=(15+26*p.brace)*(1-.75*bf),c=5.2+3*p.brace;
  for(const a of ['x','z']){const e=(a==='x'?ex:ez)-p.fav[a]*.85;p.tv[a]+=dt*(e/h-st*p.tilt[a]-c*p.tv[a]);p.tilt[a]+=dt*p.tv[a]}
  if(hypot(p.tilt.x,p.tilt.z)>.44)topple(p,p.tilt.x,p.tilt.z)}
 else{p.tilt.x*=.94;p.tilt.z*=.94;p.tv.x=p.tv.z=0}
 p.brace=max(p.braceT>D.time?1:p.sup&&craftOf(p.sup)&&hypot(p.dv.x,p.dv.z)>.6&&wl<.1?.45:0,p.brace-dt*2.2);
 /* ---- getting up ---- */
 p.fall=damp(p.fall,down?1:0,down?6:4.2,dt);p.swim=damp(p.swim,p.afloat?(vd>.1?1:.18):0,3.2,dt);
 if(down){p.timer-=dt*(p.helped?3:1);const calm=C*hypot(p.flow.x,p.flow.z)**2<3.2;if(p.timer<0&&(calm||p.timer<-4)&&d<.6*H){p.state='stand';p.helped=false;relift(p);p.braceT=D.time+.8;D.events.emit('stand',{entity:p,pos:{...P}});quip(p,'up')}}
 else if(!p.afloat&&p.state!==DOWN)p.state=p.climb?'climb':air?'air':p.mode||(hypot(rv.x,rv.z)>.15?(d>.25*H?'wade':p.carry?'carry':v0>1.9?'run':'walk'):'stand');
 /* ---- facing ---- */
 let goal=W.face;if(goal==null&&wl>.05&&!down)goal=atan2(wx,wz);if(goal!=null)p.yaw=wrap(p.yaw+clamp(wrap(goal-p.yaw)*min(1,9*dt),-5*dt,5*dt));
 /* effort tires, standing rests */
 const work=v0*(1+cap)*(1+3*r)*.006+(p.mode==='push'||p.mode==='haul'||p.mode==='bail'||p.mode==='dig'?.02:0);p.tire=clamp(p.tire+dt*(work*(1-p.tire)-.011));
 /* lean of the trunk, as an angle vector in the world */
 let lx=p.tilt.x*1.2-clamp(p.fav.x*.09,-.34,.34)+clamp(jx*.035,-.2,.2),lz=p.tilt.z*1.2-clamp(p.fav.z*.09,-.34,.34)+clamp(jz*.035,-.2,.2);
 const sy=sin(p.yaw),cy=cos(p.yaw),fwd=.035+.055*v0+.13*p.tire+.35*max(0,gu)*min(1,v0)+.24*sm(.15,.5,r)*min(1,v0*2)+(p.mode==='push'?.55:p.mode==='haul'?-.42:p.mode==='dig'||p.mode==='bail'?.38+.16*sin(p.wt*5.2):p.carry&&p.carryStyle==='front'?-.13:0);
 lx+=sy*fwd;lz+=cy*fwd;if(p.carryStyle==='side'&&p.carry){lx+=Xx(p)*.1;lz+=Xz(p)*.1}
 p.lean.x=damp(p.lean.x,lx,9,dt);p.lean.z=damp(p.lean.z,lz,9,dt);p.wt+=dt;
 /* ---- feet, then the forces they pass on ---- */
 gait(p,dt,down||p.afloat||air,v0,k);
 if(p.sup&&!p.sup.fixed){const Fw=-M*G*(1-(dryHull?0:bf)),cx=clamp(-jx*p.mass,-500,500),cz=clamp(-jz*p.mass,-500,500);let n=0;for(const F of p.feet)if(F.down&&F.body===p.sup)n++;
  if(n)for(const F of p.feet){if(F.down&&F.body===p.sup)p.sup.push(cx/n,Fw/n,cz/n,F.x,F.y,F.z)}else p.sup.push(cx,Fw,cz,P.x,P.y,P.z)}
 anchor(p);for(const F of p.feet)if(!F.down&&p.sup)p.sup.toLocal(F,F.loc)}

/* ---------- feet ---------- */
function gait(p,dt,loose,s,k){const P=p.pos,rv=p.rv,A=p.feet,sy=sin(p.yaw),cy=cos(p.yaw),w=stance(p);
 if(loose){/* swimming kick, or legs trailing a fall */
  const an=min(1.5,p.fall*1.4),sw=p.swim,ax=p.fdir.x*sin(an)*p.fall+sy*sin(sw*1.05)*(1-p.fall),az=p.fdir.z*sin(an)*p.fall+cy*sin(sw*1.05)*(1-p.fall),ay=sqrt(max(.02,1-ax*ax-az*az)),hip=pelvisY(p,k);
  for(const F of A){const kick=p.afloat?sin(p.wt*7+F.i*PI)*.12*k:0,L=.72*k,q=1-Math.exp(-11*dt),tx=P.x-ax*L+Xx(p)*w*side(F.i),tz=P.z-az*L+Xz(p)*w*side(F.i),ty=max(P.y,hip-ay*L-.1*k+kick);
   F.down=false;F.free=true;F.x+=(tx-F.x)*q+p.rv.x*dt*(1-q);F.z+=(tz-F.z)*q+p.rv.z*dt*(1-q);F.y+=(ty-F.y)*q;F.yaw=p.yaw;F.roll=damp(F.roll,.9*max(sw,p.fall*.4),8,dt);F.ny=1;F.nx=F.nz=0}
  p.py=hip;p.moving=false;return}
 if(A[0].free||A[1].free)relift(p);
 const deep=sm(.1,.5,p.depth/p.height*2),L=clamp(.25+.23*s,.25,.95)*k*(1-.2*deep)*(1-.4*clamp((1-fl.ny)*14)),duty=mix(.62,.46,sm(1.9,2.9,s)),stride=2*L,moving=s>.13,ux=s>1e-3?rv.x/s:0,uz=s>1e-3?rv.z/s:0;
 if(moving&&!p.moving){/* first step with the foot that is further behind */const b0=(A[0].x-P.x)*ux+(A[0].z-P.z)*uz,b1=(A[1].x-P.x)*ux+(A[1].z-P.z)*uz;p.ph=b0<=b1?0:.5;A[0].cyc=A[1].cyc=false}
 p.moving=moving;if(moving)p.ph=(p.ph+s*dt/stride)%1;
 for(const F of A){const O=A[1-F.i],hx=P.x+Xx(p)*w*side(F.i),hz=P.z+Xz(p)*w*side(F.i);
  if(F.down){const phi=(p.ph+F.i*.5)%1,e=hypot(F.x-hx,F.z-hz),other=O.down||duty<.5&&O.t>.4;let T=0;if(phi>.5)F.cyc=false;
   if(moving&&!F.cyc&&phi<.5&&other){T=clamp((1-duty)*stride/s,.15,.5);F.cyc=true}
   else if(other&&e>L*.85+.2*k)T=.2;
   else if(!moving&&other&&(e>.09*k||abs(wrap(p.yaw-F.yaw))>.45))T=.3;
   if(T){F.down=false;F.t=0;F.T=T;F.sx=F.x;F.sy=F.y;F.sz=F.z;F.syaw=F.yaw;F.gy=P.y;F.r0=F.roll}
   else{/* heel comes up as the body passes over; the ball of the foot stays put */
    const b=moving?((hx-F.x)*sy+(hz-F.z)*cy)/k:0;F.roll=damp(F.roll,.75*sm(.1,.42,b),20,dt);continue}}
  /* swing: from where it left to where the body will be half a stance later */
  F.t+=dt/F.T;const t=clamp(F.t),rem=max(0,1-F.t)*F.T,ahead=moving?max(.05,(stride-s*F.T)/2):0;let tx=hx+rv.x*rem+ux*ahead,tz=hz+rv.z*rem+uz*ahead;
  if(F.t<1){if(p.nearWall){lp2.x=tx;lp2.y=P.y+.12;lp2.z=tz;D.hitWalls(lp2,.13*k);tx=lp2.x;tz=lp2.z}F.tx=tx;F.tz=tz}else{tx=F.tx;tz=F.tz}
  if(F.t<0){continue}
  if(F.t>=.3&&(D.tick+F.i)%3===0){floorAt(tx,tz,P.y+.55,fl2);F.gt=max(fl2.y,P.y-.6)}else if(F.gt===undefined||F.t<.3)F.gt=P.y;
  F.gy=damp(F.gy,F.gt,22,dt);
  const e=t*t*(3-2*t),up=F.gy>F.sy?sm(0,.6,t):e,lift=(.075+.045*s+.1*deep)*k*sin(PI*t**.8);
  if(F.t<1){F.x=mix(F.sx,tx,e);F.z=mix(F.sz,tz,e);F.y=mix(F.sy,F.gy,up)+lift}
  F.yaw=F.syaw+wrap(p.yaw-F.syaw)*e;F.roll=mix(F.r0||0,0,sm(.15,.7,t))-.28*sin(PI*sm(.45,1,t))*min(1,s);
  F.nx=damp(F.nx,fl2.nx,12,dt);F.nz=damp(F.nz,fl2.nz,12,dt);F.ny=sqrt(max(.1,1-F.nx*F.nx-F.nz*F.nz));
  if(F.t>=1){/* land only on real contact: no snapping down onto sand */
   const g=floorAt(F.x,F.z,P.y+.55,fl2);if(g.y<P.y-.62){F.tx=mix(F.tx,P.x,.12);F.tz=mix(F.tz,P.z,.12);F.x=mix(F.x,F.tx,.3);F.z=mix(F.z,F.tz,.3);F.y=max(F.y-3*dt,P.y-.5);if(F.t>2.5){F.t=.4;F.sx=F.x;F.sy=F.y;F.sz=F.z}continue}
   const dy=g.y-F.y;if(abs(dy)<.06){F.y=g.y;F.roll=0;plant(p,F,g)}else F.y+=clamp(dy,-.055,.055)}}
 /* pelvis: as high as the planted legs allow, so it rises over each foot and dips between */
 let stand=p.py2=(.885-.03*min(1,s)-.13*p.brace-.05*p.tire-(p.mode==='push'||p.mode==='haul'?.17:p.mode==='dig'||p.mode==='bail'?.09:0)-(p.carry?.025:0))*k+P.y;
 let hard=1e9;const leg=.784*k,one=A[0].down!==A[1].down?(A[0].down?1:-1):0;p.shift=damp(p.shift,one*.035*k,10,dt);
 for(const F of A){const relax=F.down?0:.1*max(0,min(F.t,1-F.t));const q=ankle(p,F,k),dx=P.x+Xx(p)*(.1*k*side(F.i)+p.shift)-q.x,dz=P.z+Xz(p)*(.1*k*side(F.i)+p.shift)-q.z,h=q.y+sqrt(max(.03,leg*leg-dx*dx-dz*dz))+max(0,relax);hard=min(hard,h)}
 hard=max(hard,P.y+.34*k);p.py=min(damp(p.py,min(stand,hard),16,dt),max(hard,p.py-.07));
 if(p.fall>.02||p.swim>.02)p.py=mix(p.py,pelvisY(p,k),clamp(max(p.fall,p.swim)*1.3))}
const lp2={x:0,y:0,z:0},an={x:0,y:0,z:0},bt={o:[0,0,0],X:[1,0,0],Y:[0,1,0],Z:[0,0,1]};
/* the boot's own frame: flat on the slope, then pitched about the ball of the foot (heel up) or the heel (toe up) */
function boot(F,k){const sy=sin(F.yaw),cy=cos(F.yaw),{o,X,Y,Z}=bt,d=sy*F.nx+cy*F.nz;let zx=sy-d*F.nx,zy=-d*F.ny,zz=cy-d*F.nz;const l=1/hypot(zx,zy,zz);zx*=l;zy*=l;zz*=l;
 const c=cos(F.roll),s=sin(F.roll),b=(F.roll<0?-.12:.10)*k;Z[0]=zx*c-F.nx*s;Z[1]=zy*c-F.ny*s;Z[2]=zz*c-F.nz*s;Y[0]=F.nx*c+zx*s;Y[1]=F.ny*c+zy*s;Y[2]=F.nz*c+zz*s;
 X[0]=Y[1]*Z[2]-Y[2]*Z[1];X[1]=Y[2]*Z[0]-Y[0]*Z[2];X[2]=Y[0]*Z[1]-Y[1]*Z[0];o[0]=F.x+(zx-Z[0])*b;o[1]=F.y+(zy-Z[1])*b;o[2]=F.z+(zz-Z[2])*b;return bt}
function ankle(p,F,k){const {o,Y}=boot(F,k),h=.12*k;an.x=o[0]+Y[0]*h;an.y=o[1]+Y[1]*h;an.z=o[2]+Y[2]*h;return an}
function pelvisY(p,k){const lie=p.pos.y+.17*k,sw=mix(p.pos.y+.8*k,p.eta-.1*k,clamp(p.swim)),up=p.afloat?sw:p.pos.y+.8*k;return mix(p.afloat||p.swim>.02?up:p.pos.y+.82*k,max(lie,p.depth>.3?p.eta-.22*k:lie),p.fall)}

/* ---------- not walking through things ---------- */
const probe={x:0,y:0,z:0},ld=new THREE.Vector3();
function walls(p,eta){const P=p.pos,r=.24*(.5+.5*p.bulk),on=craftOf(p.sup);p.nearWall=p.nearHull=false;let near=!!on;for(const c of D.crafts||[])if(abs(c.body.pos.x-P.x)<11&&abs(c.body.pos.z-P.z)<11)near=true;for(const o of D.obstacles||[])if(o&&o.walls&&o.walls.length&&abs(o.pos.x-P.x)<11&&abs(o.pos.z-P.z)<11)near=true;if(!near)return;p.nearWall=!!p.sup;p.nearHull=true;
 /* a wader's boots pass under a hull but the trunk does not, so test at trunk height unless aboard */
 probe.x=P.x;probe.z=P.z;probe.y=p.sup?P.y+.1:p.afloat?eta-.1:P.y+.45*p.height;
 if(D.hitWalls(probe,r)){let dx=probe.x-P.x,dz=probe.z-P.z,l=hypot(dx,dz);if(l>.075){dx*=.075/l;dz*=.075/l;l=.075}P.x+=dx;P.z+=dz;if(l>1e-5){const n=(p.rv.x*dx+p.rv.z*dz)/l;if(n<0){p.rv.x-=n*dx/l;p.rv.z-=n*dz/l}}}
 /* caught under a hull that drove over us: slide out along the nearest side */
 for(const c of D.crafts||[]){if(p.sup===c.body||abs(c.body.pos.x-P.x)>9||abs(c.body.pos.z-P.z)>9)continue;const R=rect(c.body);probe.y=c.body.pos.y;c.body.toLocal(probe,ld);if(ld.x<R.x0||ld.x>R.x1||ld.z<R.z0||ld.z>R.z1)continue;const q=ld.x>(R.x0+R.x1)/2?1:-1,b=c.body.rot.elements;P.x+=b[0]*q*.05;P.z+=b[2]*q*.05}}
let solids=[];
function gather(){solids.length=0;for(const b of D.bodies){if(!b.spheres.length||b.kind==='craft')continue;b.reach??=max(...b.spheres.map(s=>hypot(s.x,s.y,s.z)+s.r));solids.push(b)}}
function things(p){const P=p.pos,r0=(craftOf(p.sup)?.1:.22)*(.5+.5*p.bulk),H=p.height;for(const b of solids){const R=b.reach+.4,X=P.x-b.pos.x,Z=P.z-b.pos.z;if(X>R||X<-R||Z>R||Z<-R||b===p.sup||b===p.carry||b.held===p)continue;const e=b.rot.elements;
 for(const s of b.spheres){const sy=b.pos.y+e[1]*s.x+e[4]*s.y+e[7]*s.z,lo=max(P.y+.35,min(P.y+H,sy)),h=lo-sy;if(h>=s.r||h<=-s.r)continue;/* lower than a knee: step over it */
  const sx=b.pos.x+e[0]*s.x+e[3]*s.y+e[6]*s.z,sz=b.pos.z+e[2]*s.x+e[5]*s.y+e[8]*s.z,rr=sqrt(s.r*s.r-h*h)+r0,dx=P.x-sx,dz=P.z-sz,d=hypot(dx,dz);if(d>=rr||d<1e-5)continue;
  const nx=dx/d,nz=dz/d,push=min(rr-d,.07);P.x+=nx*push;P.z+=nz*push;const vn=(p.rv.x+p.dv.x-b.vel.x)*nx+(p.rv.z+p.dv.z-b.vel.z)*nz;
  if(vn<0){p.rv.x-=vn*nx;p.rv.z-=vn*nz;/* a moving machine knocks you off balance; you nudge light cargo */
   if(-vn>1.1&&b.mass>60&&hypot(b.vel.x,b.vel.z)>1){p.tv.x+=nx*-vn*.9;p.tv.z+=nz*-vn*.9}
   if(!b.fixed&&b.mass<140)b.push(nx*vn*p.mass*2,0,nz*vn*p.mass*2)}}}}
function crowd(){const A=D.people,n=A.length;for(let i=0;i<n;i++){const a=A[i];if(a.climb)continue;for(let j=i+1;j<n;j++){const b=A[j],dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z;if(dx>.8||dx<-.8||dz>.8||dz<-.8||b.climb)continue;const dy=b.pos.y-a.pos.y;if(dy>1.2||dy<-1.2)continue;
  const r=(a.sup||b.sup?.15:.23)*(1+.5*(a.bulk+b.bulk)),d=hypot(dx,dz);if(d>=r)continue;const l=max(d,1e-3),o=min(r-d,.12)*.25,w=b.mass/(a.mass+b.mass),nx=d>1e-3?dx/l:1,nz=d>1e-3?dz/l:0;
  /* also slide past one another to the right, so two people meeting do not lock */
  a.pos.x-=(nx-nz*.35)*o*w;a.pos.z-=(nz+nx*.35)*o*w;b.pos.x+=(nx-nz*.35)*o*(1-w);b.pos.z+=(nz+nx*.35)*o*(1-w);anchorSoft(a);anchorSoft(b)}}}
function anchorSoft(p){if(p.sup)p.sup.toLocal(p.pos,p.loc);p.last.x=p.pos.x;p.last.z=p.pos.z}

/* ---------- finding a way ---------- */
const FAN=[0,.3,-.3,.6,-.6,.95,-.95,1.35,-1.35,1.8,-1.8];
function circles(p,skipBody,skipCraft){const P=p.pos,cs=p.nav.cs;cs.length=0;const add=(x,z,r)=>{if(hypot(x-P.x,z-P.z)<5.5+r)cs.push(x,z,r)};
 for(const b of solids){if(b===skipBody||b===p.carry||b===p.sup||hypot(b.pos.x-P.x,b.pos.z-P.z)>5.5+b.reach)continue;const e=b.rot.elements;for(const s of b.spheres){const y=b.pos.y+e[1]*s.x+e[4]*s.y+e[7]*s.z;if(y+s.r<P.y+.35||y-s.r>P.y+p.height)continue;add(b.pos.x+e[0]*s.x+e[3]*s.y+e[6]*s.z,b.pos.z+e[2]*s.x+e[5]*s.y+e[8]*s.z,s.r)}}
 for(const c of D.crafts||[]){if(c===skipCraft||c.body===p.sup)continue;const R=rect(c.body),w=(R.x1-R.x0)/2;for(let z=R.z0+w*.7;z<R.z1;z+=w){c.body.toWorld(lp.set((R.x0+R.x1)/2,0,z),wp);add(wp.x,wp.z,w*1.05)}}}
function clearTo(cs,x,z,hx,hz,len,r){let best=len;for(let i=0;i<cs.length;i+=3){const dx=cs[i]-x,dz=cs[i+1]-z,R=cs[i+2]+r,a=dx*hx+dz*hz,d2=dx*dx+dz*dz;if(a<=0)continue;if(d2<R*R){if(a>.35*sqrt(d2))best=min(best,.1);continue}const q=d2-a*a;if(q<R*R)best=min(best,a-sqrt(R*R-q))}return best}
/* head for a point: a fan of headings, the straightest one that is clear and not over its head in water */
function steer(p,x,z,o={}){const P=p.pos,W=p.want,n=p.nav;let dx=x-P.x,dz=z-P.z;const d=hypot(dx,dz),stop=o.stop??.3;if(d<stop){W.x=W.z=0;n.pt=D.time;return true}
 dx/=d;dz/=d;const now=D.time;
 if(now-n.at>.13||abs(n.tx-x)+abs(n.tz-z)>.8){n.at=now+(p.id%5)*.004;n.tx=x;n.tz=z;if(now-(n.ct??-9)>.4){circles(p,o.body,o.craft);n.ct=now}
  if(now-n.pt>1.6){if(hypot(P.x-n.px,P.z-n.pz)<.25&&!o.wait&&now>n.detour+.4){n.detour=now+1.1;const a=(rng()<.5?-1:1)*(1.2+rng());n.dx=dx*cos(a)-dz*sin(a);n.dz=dx*sin(a)+dz*cos(a)}n.px=P.x;n.pz=P.z;n.pt=now}
  /* no nearer after three seconds, though moving: a pocket. Commit to one side for longer. */
  if(n.gx===undefined||hypot(x-n.gx,z-n.gz)>2.5||now-n.gt>9){n.gx=x;n.gz=z;n.gd=d;n.gt=now}else if(now-n.gt>3){if(n.gd-d<.6&&!o.wait&&now>n.detour){n.side=-n.side;n.detour=now+1.3+rng()*1.2;const a=n.side*(1.1+rng()*.9);n.dx=dx*cos(a)-dz*sin(a);n.dz=dx*sin(a)+dz*cos(a)}n.gd=d;n.gt=now}
  let bx=dx,bz=dz,best=-1e9;const len=min(3.4,d),wade=p.depth>.25&&!p.sup&&!o.swim;
  for(const a0 of FAN){const a=a0*n.side,hx=dx*cos(a)-dz*sin(a),hz=dx*sin(a)+dz*cos(a),c=clearTo(n.cs,P.x,P.z,hx,hz,len,craftOf(p.sup)?.12:.34*p.bulk+(p.carry?(lifts.get(p.carry)?.men.length>1?.4:.15):0));let q=c/len*2-abs(a)*.62;if(wade){const s=D.sea.sample(P.x+hx*1.5,P.z+hz*1.5,sBuf);if(s.depth>.56*p.height)q-=1.5*(s.depth/p.height)}
   if(q>best){best=q;bx=hx;bz=hz;n.pick=a}if(a0===0&&c>=len-.01&&!wade)break}
  if(abs(n.pick)>.2)n.side=n.pick>0?1:-1;n.hx=bx;n.hz=bz}
 let hx=n.hx,hz=n.hz;if(now<n.detour){hx=n.dx;hz=n.dz}
 const v=(o.speed??1)*min(1,(d-stop)/.55+.22);W.x=hx*v;W.z=hz*v;W.run=!!o.run&&d>3;return false}
/* walk to a point, going out over a ramp or in over one as needed */
function go(p,x,z,o={}){const on=craftOf(p.sup),P=p.pos;
 if(on&&on!==o.craft){const b=on.body,R=rect(b);probe.x=x;probe.y=b.pos.y;probe.z=z;b.toLocal(probe,lp);const inside=lp.x>R.x0&&lp.x<R.x1&&lp.z>R.z0&&lp.z<R.z1;
  if(!inside){if(!rampOpen(on)){p.want.x=p.want.z=0;return false}
   const tip=rampTip(on,lp).z;b.toLocal(P,lp);const m=(R.x0+R.x1)/2,hw=(R.x1-R.x0)/2,q=clamp(lp.x-m,-hw+.55,hw-.55);
   if(lp.z<R.z1-.3&&abs(lp.x-m)>hw-.45)lp.set(m+q*.8,0,lp.z+.8);else lp.set(m+q*.85,0,tip+1.4);b.toWorld(lp,wp);steer(p,wp.x,wp.z,{...o,stop:.2,wait:true});return false}}
 return steer(p,x,z,o)}
function goAboard(p,c,o={}){const b=c.body,R=rect(b),P=p.pos,m=(R.x0+R.x1)/2,hw=(R.x1-R.x0)/2;b.toLocal(P,lp);const lx=lp.x-m,lz=lp.z;
 if(p.sup===b&&lz<R.z1-.2){if(o.stay)return true;const sx=m+((p.id*7)%5-2)*hw*.3,sz=mix(R.z0+min(2.6,(R.z1-R.z0)*.35),R.z1-1.6,(p.id*.618)%1);b.toWorld(lp.set(sx,0,sz),wp);if(o.at===undefined)o.at=D.time;return steer(p,wp.x,wp.z,{stop:.45,craft:c})||D.time-o.at>6}
 if(rampOpen(c)){const tip=rampTip(c,lp).z;if(lz>R.z1-.4&&abs(lx)<hw-.1||p.sup===b)b.toWorld(lp.set(m+clamp(lx,-hw+.6,hw-.6)*.7,0,R.z1-1.2),wp);
   else if(lz>tip-.2)b.toWorld(lp.set(m,0,tip+.1),wp);else b.toWorld(lp.set(m+sign(lx||1)*(hw+1.5),0,tip+1),wp);
   steer(p,wp.x,wp.z,{craft:c,swim:true,stop:.1});return false}
 /* ramp up: over the side */
 if(abs(lx)<hw+1.1&&lz<R.z1&&lz>R.z0){startClimb(p,c);return false}
 b.toWorld(lp.set(m+sign(lx||1)*(hw+.7),0,clamp(lz,R.z0+1,R.z1-1.5)),wp);steer(p,wp.x,wp.z,{craft:c,swim:true,stop:.15});return false}
function startClimb(p,c){if(p.climb)return;drop(p);const b=c.body,R=rect(b),a=b.toLocal(p.pos,new THREE.Vector3()),m=(R.x0+R.x1)/2,hw=(R.x1-R.x0)/2,s=a.x>m?1:-1,e=new THREE.Vector3(m+s*(hw-.55),0,clamp(a.z,R.z0+.8,R.z1-.9));
 b.toWorld(e,wp);const d=D.deck.at(wp.x,wp.z,b.pos.y+1.6);e.y=d?b.toLocal({x:wp.x,y:d.y,z:wp.z},lp).y:-.35;const l=a.distanceTo(e);p.climb={c,a,e,t:0,T:clamp((l+.9)/1.35,.9,2.6),yaw:wrap(b.yaw+(s>0?-PI/2:PI/2))};setSupport(p,b,0,0);p.afloat=false;p.state='climb';for(const F of p.feet){F.down=false;F.free=true;F.body=null}}
function climbStep(p,dt){const c=p.climb,b=c.c.body;c.t+=dt/c.T;const t=clamp(c.t),e=sm(0,1,t),top=max(c.a.y,c.e.y,.75),u=t<.55?sm(0,.55,t):1;/* up first, then across and down */
 lp.set(mix(c.a.x,c.e.x,sm(.3,1,t)),t<.6?mix(c.a.y,top,sm(0,.6,t)):mix(top,c.e.y,sm(.6,1,t)),mix(c.a.z,c.e.z,e));b.toWorld(lp,wp);p.pos.x=wp.x;p.pos.y=wp.y;p.pos.z=wp.z;p.yaw=wrap(p.yaw+wrap(c.yaw-p.yaw)*min(1,8*dt));p.fall=damp(p.fall,0,5,dt);p.swim=damp(p.swim,0,5,dt);p.lean.x=damp(p.lean.x,sin(p.yaw)*.4,6,dt);p.lean.z=damp(p.lean.z,cos(p.yaw)*.4,6,dt);p.wt+=dt;
 b.push(0,-p.mass*G*min(1,t*2),0,p.pos.x,p.pos.y,p.pos.z);p.rv.x=p.rv.z=0;gait(p,dt,true,0,p.height/1.75);
 if(c.t>=1){p.climb=null;p.state='stand';p.sup=b;relift(p)}anchor(p);for(const F of p.feet)if(p.sup)p.sup.toLocal(F,F.loc)}

/* ---------- carrying: hands are a spring with limited strength ---------- */
const lifts=new Map();   // body -> {men, up, t0, dx, dz}
const isFlat=b=>b.size.y<.3&&max(b.size.x,b.size.z)>1.5;
const long=b=>max(b.size.x,b.size.z),alongX=b=>b.size.x>b.size.z;
function release(b,quiet){const L=lifts.get(b);if(!L)return;lifts.delete(b);b.held=null;const up=L.up;for(const m of L.men){if(m.carry===b){m.carry=null;m.load=m.K.gear||0;m.carryStyle=null}if(m.job&&m.job.body===b&&m.job.type==='carry')m.job=null;if(m.task&&m.task.body===b&&m.task.type==='carry')m.task=null}
 if(up){b.sleep=false;if(D.wake)D.wake(b);if(!quiet)D.events.emit('drop',{entity:L.men[0],body:b,pos:{x:b.pos.x,y:b.pos.y,z:b.pos.z},impulse:b.mass})}}
function leave(p,L){L.men.splice(L.men.indexOf(p),1);p.carryStyle=null;p.load=p.K.gear||0;const b=p.carry;b.held=null;b.sleep=false;if(D.wake)D.wake(b);p.carry=null;p.task=p.job=null;L.set=0;L.up=L.aim=false;L.t0=D.time;for(const m of L.men){m.carry=null;m.load=m.K.gear||0}}
function drop(p){if(p.carry)release(p.carry);else for(const [b,L] of lifts)if(L.men.includes(p)){L.men.splice(L.men.indexOf(p),1);if(!L.men.length)lifts.delete(b)}}
const helpers=b=>min(4,max(1,Math.ceil(b.mass/78+(b.mass>62&&b.mass<=78?1:0)))),muscle=L=>{/* a team lifts more per head for the short haul */let c=0;for(const m of L.men)c+=m.strength;return L.men.length>1?c*1.3:c};
/* where man i stands about the load: odd ones behind, the second pair on the other side */
function slot(L,b,i,o){const n=L.men.length,h=isFlat(b)?.34*long(b):long(b)/2+.3,al=n<2?0:i%2?-h:h,la=n<3?0:(i<2?1:-1)*max(.3,min(b.size.x,b.size.z)*.42);o.x=L.dx*al+L.dz*la;o.z=L.dz*al-L.dx*la;return o}
const o1={x:0,z:0},o2={x:0,z:0};
function carryJob(p,t){const b=t.body;if(!b||!D.bodies.includes(b)||p.state===DOWN||p.afloat){drop(p);return true}
 let L=lifts.get(b);if(!L){if(b.held&&b.held!==p)return true;lifts.set(b,L={men:[],up:false,t0:D.time,dx:0,dz:-1})}
 if(!L.men.includes(p)){if(L.men.length&&(L.men.length>=4||b.mass<=muscle(L)))return true;/* a late helper: everyone resets their grip */if(L.up){L.up=false;b.held=null;if(D.wake)D.wake(b);L.set=0;for(const m of L.men){m.carry=null;m.load=m.K.gear||0}}L.men.push(p);L.t0=D.time;L.aim=false}
 const i=L.men.indexOf(p),lead=L.men[0],n=L.men.length,flat=isFlat(b);
 if(!L.up){/* get to a grip */
  let sx=b.pos.x,sz=b.pos.z,near=min(b.size.x,b.size.z)/2+.62;
  if(n>1){if(!L.aim){/* carry along the long side, leader at the end nearer the goal */L.aim=true;const e=b.rot.elements,go_=(lead.task||lead.job||t).to,gx=go_?go_.x-b.pos.x:0,gz=go_?go_.z-b.pos.z:-1,q0=abs(gx*e[0]+gz*e[2]),q1_=abs(gx*e[6]+gz*e[8]),r=b.size.x/b.size.z,ux=r>1.25||r>.8&&q0>q1_;let ax=ux?e[0]:e[6],az=ux?e[2]:e[8];const l=(hypot(ax,az)||1)*(gx*ax+gz*az>0?1:-1);L.dx=ax/l;L.dz=az/l}slot(L,b,i,o1);sx+=o1.x;sz+=o1.z;near=n>2?.2:.4}
  const d=hypot(sx-p.pos.x,sz-p.pos.z),there=d<near+.1||D.time-L.t0>5&&d<near+.55;if(there){p.want.x=p.want.z=0;p.want.face=atan2(b.pos.x-p.pos.x,b.pos.z-p.pos.z)}else{const c=craftUnder(b),far=hypot(b.pos.x-p.pos.x,b.pos.z-p.pos.z)>5;if(c&&p.sup!==c.body){if(!rampOpen(c)){drop(p);return true}boardFor(p,c,b,far)}else if(c&&!inWell(c,p.pos))boardFor(p,c,b,false);else go(p,sx,sz,{stop:near*.8,body:b,craft:c||t.craft,run:far})}
  p.ready=there&&abs(p.pos.y-b.pos.y)<1.7;const cap=muscle(L),wait=D.time-L.t0;if(b.mass>cap&&p.ready){p.mode='wave';if(i===0)quip(p,'heavy',.02)}
  if(i===0&&(b.mass<=cap||wait>(b.mass>200?4:6)&&(p.job!==t||b.mass<=cap*(b.mass>200?1.7:1.25)))&&L.men.every(m=>m.ready)){L.up=true;b.held=lead;b.sleep=false;L.t0=D.time;L.y=b.pos.y;L.lost=false;if(n<2){L.dx=sin(p.yaw);L.dz=cos(p.yaw)}
   L.men.forEach((m,j)=>{m.carry=b;m.ready=false;m.carryStyle=flat?'over':n>1?(j%2?'front':'rear'):b.mass<30&&long(b)<.7?'side':'front'});D.events.emit('grab',{entity:lead,body:b,pos:{x:b.pos.x,y:b.pos.y,z:b.pos.z},impulse:b.mass})}
  return false}
 /* moving */
 if(D.time-L.t0<.5){p.want.x=p.want.z=0;return false}
 if(i===0){if(p===D.active&&!t.to)return false;if(L.set){/* lower it onto its place in the yard before letting go */p.want.x=p.want.z=0;if(D.time-L.set>1.7||D.time-L.set>.5&&b.pos.y<L.set_y+.05){quip(p,'drop',.12);release(b);return true}return false}
  if(t.to){let gx=t.to.x,gz=t.to.z;if(t.to.yard){slot(L,b,0,o2);if(n<2){const r=flat?.1:min(b.size.x,b.size.z)/2+.27;o2.x=-L.dx*r;o2.z=-L.dz*r}gx+=o2.x;gz+=o2.z}
   const off=hypot(b.pos.x-t.to.x,b.pos.z-t.to.z);if(off<3.5)L.near=(L.near||0)+D.DT;/* near enough: several people shuffle it the last step while lowering */
   if(t.to.yard&&(off<(n>2?1.6:n>1?1:.75)||L.near>7&&off<3)||go(p,gx,gz,{stop:t.to.yard?.3:.5,body:b,wait:n>1})){if(t.keep&&p===D.active){t.to=null;return false}L.set=D.time;L.sx=t.to.yard?t.to.x:b.pos.x;L.sz=t.to.yard?t.to.z:b.pos.z;L.set_y=1e9;for(const m of L.men)m.want.x=m.want.z=0;return false}}
  if(n<2){L.dx=sin(p.yaw);L.dz=cos(p.yaw)}
  if(n>1)turnLoad(p,L,b);return false}
 if(L.set){p.want.x=p.want.z=0;p.want.face=atan2(b.pos.x-p.pos.x,b.pos.z-p.pos.z);return false}
 slot(L,b,i,o1);slot(L,b,0,o2);const tx=lead.pos.x-o2.x+o1.x,tz=lead.pos.z-o2.z+o1.z,v=max(.3,p.pace*p.slow*1.3),lag=hypot(tx-p.pos.x,tz-p.pos.z);
 /* knocked out of step by something in the way: walk round it like anyone else; too far behind and the load goes down */
 if(lag>2.4)L.lost=true;if(lag>.7){steer(p,tx,tz,{body:b,stop:.2});p.want.face=null;return false}
 p.want.x=(tx-p.pos.x)*2.4/v+lead.rv.x/v;p.want.z=(tz-p.pos.z)*2.4/v+lead.rv.z/v;p.want.face=atan2(L.dx,L.dz);const l=hypot(p.want.x,p.want.z);if(l>1.3){p.want.x*=1.3/l;p.want.z*=1.3/l}
 return false}
/* the leader swings the load round no faster than the others can walk, and waits for them */
function turnLoad(p,L,b){const l=hypot(p.want.x,p.want.z);if(l<.1)return;const a=wrap(atan2(p.want.x,p.want.z)-atan2(L.dx,L.dz)),q=atan2(L.dx,L.dz)+clamp(a*2,-.8,.8)*D.DT;L.dx=sin(q);L.dz=cos(q);let lag=0;slot(L,b,0,o2);
 L.men.forEach((m,j)=>{if(!j)return;slot(L,b,j,o1);lag=max(lag,hypot(p.pos.x-o2.x+o1.x-m.pos.x,p.pos.z-o2.z+o1.z-m.pos.z))});const k=clamp(1.25-lag*2,.1,1)*(1-.5*min(1,abs(a)));p.want.x*=k;p.want.z*=k}
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0);
function carrySub(h){for(const [b,L] of lifts){if(!L.up)continue;const A=L.men[0],n=L.men.length,flat=isFlat(b),cap=muscle(L);let x=0,y=0,z=0,vx=0,vz=0,H=0,yaw;for(let i=0;i<n;i++){const m=L.men[i];slot(L,b,i,o1);x+=(m.pos.x-o1.x)/n;y+=m.pos.y/n;z+=(m.pos.z-o1.z)/n;vx+=m.vel.x/n;vz+=m.vel.z/n;H+=m.height/n}
  if(n>1){y+=flat?H+.07:.4*H;yaw=atan2(L.dx,L.dz);const r=b.size.x/b.size.z;if(r>1.25||r>.8&&abs(sin(b.yaw-yaw))>.7)yaw+=PI/2}
  else{const sy=sin(A.yaw),cy=cos(A.yaw),r=min(b.size.x,b.size.z)/2;yaw=A.yaw;if(flat){x+=sy*.1;z+=cy*.1;y+=H+.07;yaw+=alongX(b)?PI/2:0}
   else if(A.carryStyle==='side'){const q=r+.3*A.bulk;x-=cy*q;z+=sy*q;y+=max(.47*H-b.size.y/2,b.size.y/2+.1)}
   else{const q=r+.27*A.bulk;x+=sy*q;z+=cy*q;y+=.56*H;yaw+=alongX(b)?0:PI/2}}
  if(b.mass>cap)y=min(y,A.pos.y+b.size.y/2+.1);
  if(L.set){const f=D.ground.sample(L.sx,L.sz,gBuf).y;x=L.sx;z=L.sz;y=L.set_y=f+b.size.y/2+.02;vx=vz=0;yaw=Math.round(yaw/(PI/2))*PI/2}
  /* hands rise at a human speed */L.y+=clamp(y-L.y,-(L.set?1.5:1.6)*h,1.1*h);
  const m=b.mass,w2=110,c=21,wet=D.sea.sample(b.pos.x,b.pos.z,sBuf).eta>b.pos.y;let fx=m*((x-b.pos.x)*w2+(vx-b.vel.x)*c),fy=m*((L.y-b.pos.y)*w2-b.vel.y*c+G*(wet?.75:1)),fz=m*((z-b.pos.z)*w2+(vz-b.vel.z)*c);const lim=cap*G*.95,fh=hypot(fx,fz);if(fh>lim){fx*=lim/fh;fz*=lim/fh}fy=clamp(fy,0,cap*G*1.05);
  b.push(fx,fy,fz);if(b.mass>cap*.98)D.contactGround(b,(b.S&&b.S.pts)||corners(b),{mu:.55,floor:true});
  for(const q of L.men){q.ext.x-=fx/n/D.SUBS;q.ext.z-=fz/n/D.SUBS;q.load=damp(q.load,fy/G/n+(q.K.gear||0),20,h)}
  /* keep it level and pointing the right way; hands turn it, so set the spin directly */
  qa.setFromAxisAngle(UP,cos(b.yaw-yaw)<0?yaw+PI:yaw);qb.copy(b.quat).invert().premultiply(qa);if(qb.w<0)qb.set(-qb.x,-qb.y,-qb.z,-qb.w);const q=1-1/(1+14*(m>cap?.4:1)*h);b.ang.x+=(qb.x*14-b.ang.x)*q;b.ang.y+=(qb.y*14-b.ang.y)*q;b.ang.z+=(qb.z*14-b.ang.z)*q;
  if(hypot(b.pos.x-x,b.pos.z-z)>1.9&&D.time-L.t0>1&&!L.set)L.lost=true}}
const cornerMap=new WeakMap(),corners=b=>{let c=cornerMap.get(b);if(!c){c=[];for(const x of[-.5,.5])for(const z of[-.5,.5])c.push({x:x*b.size.x,y:-b.size.y/2,z:z*b.size.z});cornerMap.set(b,c)}return c};

/* ---------- jobs. Each returns true when finished. ---------- */
const JOBS={
 meet(p,t){const c=t.craft;if(c.sunk||c.rampGoal&&D.time-t.t0>3&&rampOpen(c)||c.order&&c.order.home)return true;if(go(p,t.x,t.z,{stop:.6,run:true}))p.want.face=atan2(c.body.pos.x-p.pos.x,c.body.pos.z-p.pos.z);return false},
 go(p,t){return go(p,t.x,t.z,{run:t.run,stop:t.stop??.35})},
 board(p,t){if(!t.craft||t.craft.sunk)return true;return goAboard(p,t.craft,t)},
 carry:carryJob,
 push(p,t){const b=t.body;if(!b||b.fixed)return true;let dx,dz;if(typeof t.dir==='number'){dx=sin(t.dir);dz=cos(t.dir)}else if(t.dir){dx=t.dir.x;dz=t.dir.z}else{dx=b.pos.x-p.pos.x;dz=b.pos.z-p.pos.z}const l=hypot(dx,dz)||1;dx/=l;dz/=l;
  /* contact point: the back face of the box, seen along the push */
  const e=b.rot.elements,h=abs(dx*e[0]+dz*e[2])*b.size.x/2+abs(dx*e[6]+dz*e[8])*b.size.z/2,wide=abs(dz*e[0]-dx*e[2])*b.size.x/2+abs(dz*e[6]-dx*e[8])*b.size.z/2;
  t.off??=clamp(((p.pos.x-b.pos.x)*dz-(p.pos.z-b.pos.z)*dx),-wide*.75,wide*.75);const cx=b.pos.x-dx*h+dz*t.off,cz=b.pos.z-dz*h-dx*t.off,sx=cx-dx*.5,sz=cz-dz*.5,ex=sx-p.pos.x,ez2=sz-p.pos.z,al=ex*dx+ez2*dz,la=ex*dz-ez2*dx;
  if(abs(la)>.35||al<-.35||al>.55){p.mode=null;/* walk round to the back */const beh=(p.pos.x-b.pos.x)*dx+(p.pos.z-b.pos.z)*dz>-h;go(p,beh?sx-dx*.6+dz*sign(t.off||1)*wide*.7:sx,beh?sz-dz*.6-dx*sign(t.off||1)*wide*.7:sz,{stop:.15,body:beh?null:b});return false}
  p.want.face=atan2(dx,dz);p.mode='push';const v=max(.2,p.pace*p.slow);p.want.x=(b.vel.x+dx*.25+ex*1.5)/v;p.want.z=(b.vel.z+dz*.25+ez2*1.5)/v;
  /* a person can shove with about half their weight, less when the water floats them, less as it gets away */
  const sp=b.vel.x*dx+b.vel.z*dz,F=p.mass*G*.62*p.grip*(1-.2*p.tire)*clamp(1.15-sp/1.3,0,1);p.force=F;b.sleep=false;b.push(dx*F,F*.12,dz*F,cx,p.pos.y+.62*p.height,cz);if(p.sup&&p.sup!==b)p.sup.push(-dx*F,0,-dz*F,p.pos.x,p.pos.y,p.pos.z);return false},
 haul(p,t){const r=t.rope;if(!r||r.snapped||D.ropes&&!D.ropes.includes(r)){return true}
  const end=ropeEnd(r,p);if(!t.set){const q=(p.id*.618%1)*.9;t.set=1;t.back=.8+q}
  const o=ropeEnd(r,p,true),dx=end.x-o.x,dz=end.z-o.z,l=hypot(dx,dz)||1,sx=end.x+dx/l*(r.a===p||r.b===p?0:.1)-dx/l*t.back,sz=end.z+dz/l*0-dz/l*t.back;
  if(r.a!==p&&r.b!==p&&hypot(sx-p.pos.x,sz-p.pos.z)>.6){p.mode=null;go(p,sx,sz,{stop:.3});return false}
  p.mode='haul';p.want.face=atan2(o.x-p.pos.x,o.z-p.pos.z);p.want.x=p.want.z=0;const cap=p.mass*G*.55*p.grip*(1-.2*p.tire);r.pull=(r.pullTick===D.tick?r.pull:0)+cap;r.pullTick=D.tick;p.force=cap;
  if(r.a===p||r.b===p){/* the rope is in our hands: walk backwards with it */const ux=-(o.x-p.pos.x)/l,uz=-(o.z-p.pos.z)/l,sp=p.rv.x*ux+p.rv.z*uz,F=cap*clamp(1.1-sp/.6,0,1);p.want.x=ux*.3;p.want.z=uz*.3;/* legs drive against the ground, up to what boots can hold */p.push(ux*F,0,uz*F);if(p.sup)p.sup.push(-ux*F,0,-uz*F,p.pos.x,p.pos.y,p.pos.z)}
  else if(r.reel)r.reel(.55*clamp(1-(r.tension||0)/r.pull,-.15,1));return false},
 bail(p,t){const c=t.craft;if(!c||c.sunk)return true;if(p.sup!==c.body){p.mode=null;return goAboard(p,c,{stay:true})&&false}
  if(!(c.flood>.02))return true;const b=c.body,R=rect(b);b.toLocal(p.pos,lp);const s=lp.x>(R.x0+R.x1)/2?1:-1,tx=s>0?R.x1-.5:R.x0+.5;if(abs(lp.x-tx)>.25){p.mode=null;b.toWorld(lp.set(tx,0,clamp(lp.z,R.z0+.6,R.z1-.6)),wp);steer(p,wp.x,wp.z,{stop:.12,wait:true});return false}
  p.mode='bail';p.want.x=p.want.z=0;p.want.face=wrap(b.yaw+(s>0?PI/2:-PI/2));t.n=(t.n||0)+D.DT;if(t.n>1.25){t.n=0;const q=min(c.flood,.014);c.flood-=q;b.toWorld(lp.set(tx+s*.9,.9,lp.z),wp);D.sea.push(wp.x,wp.z,.4,0,-60,0);if(D.spray)D.spray.burst(wp.x,wp.y,wp.z,b.rot.elements[0]*s*1.6,1.4,b.rot.elements[2]*s*1.6,8,.09);D.events.emit('bail',{entity:p,pos:{...p.pos},volume:q});quip(p,'bail',.05)}return false},
 dig(p,t){const d=hypot(t.x-p.pos.x,t.z-p.pos.z);if(t.wait===undefined)t.wait=0;if(d>.95||d<.45){p.mode=null;if(d>.95)go(p,t.x,t.z,{stop:.8,body:t.body});else{p.want.x=(p.pos.x-t.x)/(d||1)*.5;p.want.z=(p.pos.z-t.z)/(d||1)*.5||.3}t.try=(t.try||0)+D.DT;return t.try>12}
  if(p.depth>.45*p.height)return true;p.mode='dig';p.want.x=p.want.z=0;p.want.face=atan2(t.x-p.pos.x,t.z-p.pos.z);t.wait+=D.DT;if(t.wait>1.15){t.wait=0;t.n=(t.n||0)+1;D.ground.dig(t.x,t.z,.5,-.05);D.events.emit('dig',{entity:p,pos:{x:t.x,y:p.pos.y,z:t.z},impulse:60})}return (t.n||0)>=(t.scoops||8)},
 feed(p,t){const a=t.animal;if(!a||a.alive===false)return true;if(!go(p,a.pos.x,a.pos.z,{stop:.95}))return false;p.want.face=atan2(a.pos.x-p.pos.x,a.pos.z-p.pos.z);p.mode='feed';t.n=(t.n||0)+D.DT;if(t.n<1)return false;if(typeof a.feed==='function')a.feed(p);else{a.fed=true;D.events.emit('fed',{entity:a,by:p,pos:{...p.pos}})}return true},
 help(p,t){const o=t.who;if(!o||o.alive===false||o.state!==DOWN&&!o.afloat)return true;t.n=(t.n||0)+D.DT;if(t.n>10)return true;const dx=p.pos.x-o.pos.x,dz=p.pos.z-o.pos.z,d=hypot(dx,dz)||1;
  if(d>1.05){if(p.depth>.56*p.height){p.want.x=p.want.z=0;p.mode='wave';p.want.face=atan2(-dx,-dz);if(d>2.6)return t.n>4}else{go(p,o.pos.x,o.pos.z,{stop:.8,run:true});if(d>2)return false}}
  else{p.want.x=p.want.z=0;p.want.face=atan2(-dx,-dz);p.mode='help'}
  /* a real pull: up to a quarter of our weight, along the arm */const F=p.mass*G*.25*p.grip;if(d<2.6&&d>.7){o.push(dx/d*F,0,dz/d*F);p.push(-dx/d*F*.6,0,-dz/d*F*.6)}if(d<1.3)o.helped=true;return false},
 warm(p,t){const b=t.body;if(!b||b.held)return true;const a=p.id*2.4,r=1.35+max(b.size.x,b.size.z)/2;if(!t.at){if(go(p,b.pos.x+sin(a)*r,b.pos.z+cos(a)*r,{stop:.3}))t.at=D.time;return false}
  p.want.face=atan2(b.pos.x-p.pos.x,b.pos.z-p.pos.z);quip(p,'griddle',.004);if(floor((D.time+p.id*3.7)/7)%2){p.mode='dance';const s=sin(D.time*4.2+p.id);p.want.x=Xx(p)*s*.55;p.want.z=Xz(p)*s*.55}else{p.mode='warm';const dx=b.pos.x+sin(a)*r-p.pos.x,dz=b.pos.z+cos(a)*r-p.pos.z;p.want.x=dx*.5;p.want.z=dz*.5;if(hypot(dx,dz)<.25)p.want.x=p.want.z=0}return D.time-t.at>12}
};
function ropeEnd(r,p,far){let a=r.a,b=r.b,la=r.la,lb=r.lb;const P=(q,l,o)=>q&&q.toWorld?q.toWorld(l||{x:0,y:0,z:0},o):o.copy(q&&q.pos||q);const A=P(a,la,ea),B=P(b,lb,eb);let first=a===p?true:b===p?false:hypot(A.x-p.pos.x,A.z-p.pos.z)<hypot(B.x-p.pos.x,B.z-p.pos.z);return first!==!!far?A:B}
const ea=new THREE.Vector3(),eb=new THREE.Vector3();

/* ---------- what they do when nobody tells them ---------- */
const goalPoint=p=>D.crewGoal||{x:clamp(p.lane??p.pos.x,-40,40),z:-26.5};
/* the yard: every kind has its own row of places, handed out in order, so things end up side by side */
const YARD={generator:i=>[0,-i*1.6],griddle:i=>[2.6,-i*1.7],crate:i=>[-2-1.25*(i%5),-floor(i/5)*1.4],drum:i=>[-2-1.25*(i%5),-1.4-floor(i/5)*1.4],plate:i=>[4.9+1.55*(i%5),-floor(i/5)*.2],pail:i=>[-1.2-.62*(i%9),1.7]};
const dropSpot=(p,b)=>{const g=goalPoint(p),f=YARD[b&&b.cargo]||YARD.crate;let x,z;for(let i=0;i<20;i++){const q=f(i);x=clamp(g.x+q[0],-46,46);z=max(-29.4,g.z+q[1]);let free=true;
  for(const o of D.cargo||[])if(o&&o!==b&&!o.held&&hypot(o.pos.x-x,o.pos.z-z)<(b&&b.cargo==='pail'?.4:.75)){free=false;break}
  if(free)for(const q2 of D.people){const t=q2.task||q2.job;if(t&&t.to&&t.body!==b&&hypot(t.to.x-x,t.to.z-z)<.5){free=false;break}}if(free)break}return{x,z,yard:1}};
const safe=b=>D.crewGoal?abs(b.pos.x-D.crewGoal.x)<13&&abs(b.pos.z-D.crewGoal.z)<3.6||D.crewGoal.z<-24&&b.pos.z<-23.7:b.pos.z<-23.6;
const inWell=(c,q)=>{const R=rect(c.body);c.body.toLocal(q,lp);return lp.x>R.x0&&lp.x<R.x1&&lp.z>R.z0&&lp.z<R.z1};
const craftUnder=b=>{for(const c of D.crafts||[])if(abs(c.body.pos.x-b.pos.x)<10&&abs(c.body.pos.z-b.pos.z)<10&&!c.sunk&&inWell(c,b.pos))return c;return null};
/* from the beach, up the ramp, to something lying in the well */
function boardFor(p,c,b,run){const B=c.body,R=rect(B),m=(R.x0+R.x1)/2,hw=(R.x1-R.x0)/2,tip=rampTip(c,lp).z;B.toLocal(p.pos,lp);const lx=lp.x-m,lz=lp.z,on=p.sup===B;
 if(on||lz>R.z1-.3&&abs(lx)<hw-.3){B.toLocal(b.pos,lp);lp.set(m+clamp(lp.x-m,-hw+.5,hw-.5),0,R.z1-.7)}else if(lz>tip-.4)lp.set(m+clamp(lx,-hw+.6,hw-.6),0,tip-.4);else lp.set(m+sign(lx||1)*(hw+1.4),0,tip+.8);
 B.toWorld(lp,wp);steer(p,wp.x,wp.z,{craft:c,body:b,stop:.1,swim:true,run})}
/* ---------- who fetches what: one look over the whole beach, twice a second ----------
   Cargo still in a landed boat comes first, the generator and griddle before anything else; nobody wades for scrap meanwhile. */
const IDLE=new Set(['go','warm','meet','bail']);
/* a boat with cargo and too few hands is coming in: idle people walk down to the water's edge and wait beside its lane */
function meet(){for(const c of D.crafts||[]){if(c.sunk||!c.order||c.order.home||c.rampGoal||c.order.x===undefined||c.body.pos.z>90)continue;let want=0,have=0;for(const b of D.cargo||[])if(b&&!b.gone&&USEFUL.has(b.cargo)&&craftUnder(b)===c)want+=helpers(b);if(!want)continue;
  for(const p of D.people)if(p.sup===c.body||p.job&&p.job.type==='meet'&&p.job.craft===c)have++;want=min(want,6)-have;if(want<=0)continue;let z=-20;while(z<30&&D.ground.sample(c.order.x,z,gBuf).y>D.sea.level-.15)z+=1;
  for(const p of D.people.filter(p=>!p.task&&p!==D.active&&!p.sup&&!p.carry&&!p.afloat&&p.state!==DOWN&&p.pos.z<20&&(!p.job||p.job.type==='go'||p.job.type==='warm')).sort((a,b)=>abs(a.pos.x-c.order.x)-abs(b.pos.x-c.order.x))){if(want--<=0)break;const s=p.id%2?1:-1;p.job={type:'meet',craft:c,x:c.order.x+s*((c.W||3.3)/2+1.4+(p.id%3)*.8),z,t0:D.time,for:45}}}}
const RANK={generator:0,griddle:1,crate:2,drum:3,plate:4,pail:5,bit:6};
function dispatch(){const free=[],items=[];
 for(const b of D.cargo||[]){if(!b||b.gone||b.fixed||b.mass>330||b.pos.y<-12||!USEFUL.has(b.cargo)||safe(b))continue;const L=lifts.get(b);if(b.held&&!L||L&&L.up&&b.mass<=muscle(L))continue;const c=craftUnder(b);
  if(c){if(!rampOpen(c)||!c.aground&&c.phase&&c.phase!=='wait')continue;items.push({b,c,r:RANK[b.cargo]})}else items.push({b,c:null,r:10+RANK[b.cargo]*.5+hypot(b.pos.x,b.pos.z+20)*.1})}
 if(D.tick%60===7)meet();
 if(!items.length)return;const aboard=items.some(i=>i.c);items.sort((a,b)=>a.r-b.r||a.b.id-b.b.id);
 for(const p of D.people){if(p.task||p===D.active||p.alive===false||p.carry||p.climb||p.afloat||p.state===DOWN||p.fall>.2||(p.rest||0)>D.time)continue;const c=craftOf(p.sup);if(c&&!rampOpen(c))continue;const t=p.job;if(!t||IDLE.has(t.type))free.push(p)}
 for(const it of items){if(!free.length)return;const b=it.b;if(!it.c){const s=D.sea.sample(b.pos.x,b.pos.z,sBuf);/* the yard cannot run without these two, so people wade back for them */if(s.depth>(it.r<11?.75:aboard?.12:.5)||hypot(b.vel.x,b.vel.z)>1.2)continue}
  let men=D.people.filter(p=>{const t=p.task||p.job;return t&&t.type==='carry'&&t.body===b});
  /* hands standing in the same boat take over from people still running down the beach */
  if(it.c&&men.some(m=>!m.task&&m.sup!==it.c.body)){let here=0,n=0;for(const p of free)if(p.sup===it.c.body&&n<4){here+=p.strength;n++}if(here*(n>1?1.3:1)>=b.mass){for(const m of men)if(!m.task&&m.sup!==it.c.body){drop(m);m.job=null;free.push(m)}men=men.filter(m=>m.job||m.task)}}let sum=0;for(const m of men)sum+=m.strength;const cap=()=>men.length>1?sum*1.3:sum;const pick=[];
  while(cap()<b.mass&&men.length<4){let best=null,bs=1e9;for(const p of free){if(pick.includes(p))continue;const d=hypot(p.pos.x-b.pos.x,p.pos.z-b.pos.z),c=craftOf(p.sup);if(d>75||c&&c!==it.c&&items.some(i=>i.c===c))continue;const q=d-(it.c&&c===it.c?25:0)-(p.K.likes[b.cargo]||0)*.4+(p.strength<b.mass*.3?4:0);if(q<bs){bs=q;best=p}}if(!best)break;pick.push(best);men.push(best);sum+=best.strength}
  /* half a team is no use, except for the two heavy things: there the first ones wait for more */
  if(!pick.length||cap()<b.mass*.85&&it.r>1)continue;const old=men.find(m=>!pick.includes(m)),to=(old&&(old.task||old.job).to)||dropSpot(pick[0],b);for(const p of pick){p.job={type:'carry',body:b,to,t0:D.time};free.splice(free.indexOf(p),1)}}}
/* scrap slabs and bales are left for machines */const USEFUL=new Set(['bit','pail','crate','plate','generator','griddle','drum']);
const claimed=(fn,p)=>{let n=0;for(const q of D.people)if(q!==p){const t=q.task||q.job;if(t&&fn(t))n++}return n};
function decide(p){const P=p.pos,c=craftOf(p.sup),H=p.height;
 if(p.afloat){/* swim for the shallows; a craft within reach is better than a long swim */const s=D.sea.sample(P.x+4,P.z,sBuf).bed-D.sea.sample(P.x-4,P.z,sBuf).bed;return{type:'go',x:P.x+clamp(s*2,-3,3),z:P.z-6,for:1.2}}
 if(c&&!rampOpen(c)){if((c.flood||0)>.12)return{type:'bail',craft:c,for:9};return null}
 if(c){const tip=c.body.toWorld(rampTip(c,lp),wp),s=D.sea.sample(tip.x,tip.z,sBuf);p.held_=s.depth>.6*H&&s.depth<1.8&&c.rampGoal?(p.held_||0)+.4:0;/* too deep at first; after a while they swim for it */if(s.depth>.6*H&&p.held_<5){quip(p,'deep',.1);if((c.flood||0)>.05)return{type:'bail',craft:c,for:5};return null}p.lane??=clamp(P.x+(rng()-.5)*9,-42,42)}
 p.lane??=clamp(P.x+(rng()-.5)*6,-42,42);
 /* someone in trouble close by */
 let best=null,bs=1e9;for(const o of D.people)if(o!==p&&(o.state===DOWN&&o.timer<.9||o.afloat)){const d=hypot(o.pos.x-P.x,o.pos.z-P.z)*(p.K.job==='help'?.6:1);if(d<9&&d<bs&&!claimed(t=>t.type==='help'&&t.who===o,p)){const s=D.sea.sample(o.pos.x,o.pos.z,sBuf);if(o.state===DOWN||s.depth<.95*H){bs=d;best=o}}}
 if(best&&!c)return{type:'help',who:best};
 /* a machine that cannot move: dig first, then shove */
 for(const b of D.beasts||[]){if(!b||!b.stuck||!b.body||b.alive===false)continue;const d=hypot(b.body.pos.x-P.x,b.body.pos.z-P.z);if(d>16||claimed(t=>t.on===b,p)>=3)continue;const s=D.sea.sample(b.body.pos.x,b.body.pos.z,sBuf);if(s.depth>.5*H)continue;quip(p,'stuck',.3);const B=b.body;
  if(p.K.job==='push'||(p.dug||0)>0){p.dug=0;return{type:'push',body:B,dir:{x:B.rot.elements[6],z:B.rot.elements[8]},on:b,for:6}}p.dug=1;const w=(b.stuck.x!==undefined?b.stuck:B.toWorld({x:(p.id%2?1:-1)*B.size.x*.55,y:0,z:B.size.z*.3},wp));return{type:'dig',x:w.x,z:w.z,body:B,on:b,scoops:4,for:12}}
 if(!c&&P.z<-18){for(const b of D.cargo||[])if(b&&b.cargo==='griddle'&&!b.held&&safe(b)&&b.rot.elements[4]>.8&&hypot(b.pos.x-P.x,b.pos.z-P.z)<18)return{type:'warm',body:b}}
 const g=goalPoint(p),a=p.id*2.4,x=clamp(g.x+sin(a)*3.2,-46,46),z=max(-29,min(-24.6,g.z+cos(a)*2.6));if(hypot(x-P.x,z-P.z)>1.4)return{type:'go',x,z,for:3,run:!!c||hypot(x-P.x,z-P.z)>12};
 return null}
function auto(p,dt){const W=p.want;W.x=W.z=0;W.run=false;W.face=null;p.mode=null;p.hold=null;p.force=0;
 if(p.climb||p.state===DOWN)return;
 let t=p.task;/* left holding something when the player moved on: finish the job */if(t&&t.type==='carry'&&!t.to&&lifts.get(t.body)?.men[0]===p)t.to=dropSpot(p,t.body);
 if(t){if(JOBS[t.type]?JOBS[t.type](p,t,dt):true){if(p.task===t)p.task=null;p.rest=D.time+3;p.mode=null;W.x=W.z=0;D.events.emit('task',{entity:p,task:t})}return}
 t=p.job;if(t&&(t.for&&D.time-t.t0>t.for||p.afloat&&t.type!=='go'||t.type==='carry'&&!p.carry&&D.time-t.t0>75)){if(t.type==='carry')drop(p);p.job=t=null}
 if(!t&&(p.rest||0)<D.time&&(D.tick+p.id*7)%24===0&&p.fall<.2){t=p.job=decide(p);if(t)t.t0=D.time}
 if(t&&JOBS[t.type](p,t,dt)){if(p.job===t)p.job=null;p.mode=null;W.x=W.z=0}
 if(!p.job&&!p.moving&&W.face==null&&p.K===LOOKS.scarf&&!p.sup)W.face=0;/* he likes to watch the sea */
 if(!p.job&&p.sup&&craftOf(p.sup))W.face=craftOf(p.sup).body.yaw}

/* ---------- the player ---------- */
function control(p,k,dt){const W=p.want;let x=k.steer||0,z=-(k.throttle||0),m=hypot(x,z);W.x=W.z=0;W.run=false;W.face=null;p.mode=null;p.job=null;p.force=0;if(p.climb||p.state===DOWN)return;
 const t=p.hold||p.task;if(t){const stick=m>.2;
  if(t.type==='carry'){const L=lifts.get(t.body);/* one of a team: keep step until the stick moves, then let go and leave it to the rest */
   if(L&&L.up&&L.men[0]!==p){if(stick)leave(p,L);else{if(carryJob(p,t))p.task=null;return}}
   else if(!(L&&L.up)&&stick&&!t.to){drop(p);p.task=null}else if(carryJob(p,t))p.task=null;if(p.task===t&&!(L&&L.up&&(!t.to||stick)))return;W.x=W.z=0;if(stick&&t.to)t.to=null}
  else if(stick&&p.task===t&&!p.hold)p.task=null;
  else{if(t.type==='push'&&stick)t.dir={x:x/m,z:z/m};if(JOBS[t.type]&&JOBS[t.type](p,t,dt)){if(p.hold===t)p.hold=null;else p.task=null}if(p.hold||p.task)return}}
 if(m<.06)return;m=min(1,m);const l=hypot(x,z);W.run=m>.93&&!p.afloat;const v=W.run?1:min(1,m/.85);W.x=x/l*v;W.z=z/l*v}
function verbs(p){if(p.climb||p.state===DOWN)return[];const P=p.pos,out=[],fx=sin(p.yaw),fz=cos(p.yaw),keys=['a','b','c'];
 const add=(label,icon,run,hold=false)=>{if(out.length<3)out.push({key:keys[out.length],label,icon,on:true,hold,run})},once=f=>d=>{if(d)f()},held=t=>d=>{if(d){p.task=null;p.hold=t()}else if(p.hold)p.hold=null};
 if(p.hold){const n={push:'Push',haul:'Haul',bail:'Bail',dig:'Dig'}[p.hold.type]||'Stop';add(n,p.hold.type,d=>{if(!d)p.hold=null},true);return out}
 if(p.carry){add('Put down','drop',once(()=>{release(p.carry);p.task=null}));return out}
 let b=null,bs=1.9;for(const o of D.people)if(o!==p&&(o.state===DOWN||o.afloat)){const d=hypot(o.pos.x-P.x,o.pos.z-P.z);if(d<bs+.8){bs=d;b=o}}if(b)add('Help up','help',once(()=>{p.task={type:'help',who:b}}));
 const on=craftOf(p.sup);for(const c of D.crafts||[]){if(c===on||c.sunk)continue;const R=rect(c.body);c.body.toLocal(P,lp);if(lp.x>R.x0-1.6&&lp.x<R.x1+1.6&&lp.z>R.z0-1&&lp.z<R.z1+3.5&&(p.afloat||!rampOpen(c)||lp.z<R.z1)){add('Climb aboard','climb',once(()=>{const r=rect(c.body);c.body.toLocal(P,lp);if(lp.z<r.z1+.4&&lp.z>r.z0-.4)startClimb(p,c);else p.task={type:'board',craft:c}}));break}}
 if(p.afloat)return out;
 let g=null;bs=9;for(const q of D.cargo||[]){if(!q||q.fixed||q.held)continue;const dx=q.pos.x-P.x,dz=q.pos.z-P.z,d=hypot(dx,dz)-min(q.size.x,q.size.z)/2,s=d-.4*(dx*fx+dz*fz)/(hypot(dx,dz)||1);if(d<1.35&&s<bs&&abs(q.pos.y-P.y)<1.8){bs=s;g=q}}
 if(g)add('Grab','grab',once(()=>{/* the player goes first, and leads if it takes several */const L=lifts.get(g);if(L){for(const m of L.men)m.job=m.task=null;lifts.delete(g)}p.task={type:'carry',body:g,to:null};carryJob(p,p.task);/* too heavy alone: the nearest free hands come over */let need=g.mass-p.strength;const free=D.people.filter(o=>o!==p&&!o.task&&!o.carry&&!o.afloat&&o.state!==DOWN&&hypot(o.pos.x-P.x,o.pos.z-P.z)<16).sort((a,b)=>hypot(a.pos.x-P.x,a.pos.z-P.z)-hypot(b.pos.x-P.x,b.pos.z-P.z));for(const h of free.slice(0,3)){if(need<=0)break;need-=h.strength;h.give({type:'carry',body:g,to:null})}if(need<g.mass-p.strength)quip(p,'heavy',1)}));
 if(on&&(on.flood||0)>.03)add('Bail','bail',held(()=>({type:'bail',craft:on})),true);
 if(D.ropes)for(const r of D.ropes){if(r.snapped)continue;const e=ropeEnd(r,p);if(r.a===p||r.b===p||hypot(e.x-P.x,e.z-P.z)<1.8){add('Haul','haul',held(()=>({type:'haul',rope:r})),true);break}}
 let h=null;bs=1.25;for(const q of D.bodies){if(q.fixed||q===p.sup||q.mass<60||q.held)continue;q.toLocal(P,lp);const dx=max(0,abs(lp.x)-q.size.x/2),dz=max(0,abs(lp.z)-q.size.z/2),d=hypot(dx,dz);if(d<bs&&(q.pos.x-P.x)*fx+(q.pos.z-P.z)*fz>0&&q!==g){bs=d;h=q}}
 if(h)add('Push','push',held(()=>({type:'push',body:h,dir:{x:sin(p.yaw),z:cos(p.yaw)}})),true);
 if(!p.sup&&p.depth<.35)add('Dig','dig',held(()=>({type:'dig',x:P.x+fx*.75,z:P.z+fz*.75,scoops:99})),true);
 return out}

/* ---------- module ---------- */
D.events.listen('aground',e=>{for(const p of D.people)if(p.sup&&(e.body===p.sup||e.entity&&e.entity.body===p.sup||!e.body&&!e.entity))p.braceT=D.time+1.3});
const va=new THREE.Vector3();
D.mod({name:'bodies',order:40,init(){if(D.scene)buildMeshes()},
 reset(){D.people.length=0;lifts.clear();rng=D.makeRng(D.seed^0xC4E3);lastSaid=-99;saidCount=dropCount=extraCount=0;D.crewGoal=null;solids.length=0;for(const m of meshes)m.count=0},
 step(dt){gather();for(const [b,L] of lifts){if(L.lost||L.up&&L.men.some(m=>m.state===DOWN||m.afloat||m.carry!==b))release(b)}
  if(D.tick%30===7)dispatch();
  for(const p of D.people)if(p.alive!==false)physics(p,dt);crowd()},
 sub(h){if(lifts.size)carrySub(h)},
 post(dt){for(const p of D.people){if(p.alive===false)continue;const P=p.pos,b=p.sup;
  if(b){b.toWorld(p.loc,wp);P.x=wp.x;P.y=wp.y;P.z=wp.z;b.velAt(P,va);/* how hard the floor is being pulled from under us */
   if(p.fresh){p.fresh=false;p.lx=va.x;p.lz=va.z}const q=1-Math.exp(-22*dt);p.da.x+=(clamp((va.x-p.lx)/dt,-18,18)-p.da.x)*q;p.da.z+=(clamp((va.z-p.lz)/dt,-18,18)-p.da.z)*q;p.lx=va.x;p.lz=va.z;p.dv.x=va.x;p.dv.z=va.z;p.yaw=wrap(p.yaw+b.ang.y*dt);p.py+=(P.y-p.last.y);p.vel.y=va.y}
  else{p.da.x*=.8;p.da.z*=.8;p.vel.y=p.vy}
  p.vel.x=p.rv.x+p.dv.x;p.vel.z=p.rv.z+p.dv.z;p.last.x=P.x;p.last.y=P.y;p.last.z=P.z;
  for(const F of p.feet){if(F.down){if(F.body){F.body.toWorld(F.loc,wp);F.x=wp.x;F.z=wp.z;F.y=wp.y;F.yaw+=F.body.ang.y*dt;const d=D.deck.at(F.x,F.z,F.y+.3);if(d&&d.body===F.body&&abs(d.y-F.y)<.3){F.y=d.y;F.nx=d.nx;F.ny=d.ny;F.nz=d.nz}else if(!d)F.body=null;
     /* a ramp tip that digs in: the sand is now the higher floor */if(F.body&&F.loc.z>rect(F.body).z1-.3){const g=D.ground.sample(F.x,F.z,gBuf);if(g.y>F.y+.004){F.body=null;F.y=min(g.y,F.y+.05)}}}
    else{const g=D.ground.sample(F.x,F.z,gBuf);F.y=g.y>F.y+.05?F.y+.05:g.y;F.nx=g.nx;F.ny=g.ny;F.nz=g.nz;/* a ramp coming to rest on this spot: step up onto it */if(p.nearHull){const d=D.deck.at(F.x,F.z,g.y+.35);if(d&&d.y>g.y+.01){F.up=min(d.y,(F.up??g.y)+.05);F.y=F.up;if(F.up>=d.y){F.body=d.body;F.body.toLocal(F,F.loc);F.up=undefined}}else F.up=undefined}}}
   else if(b){b.toWorld(F.loc,wp);const dx=wp.x-F.x,dz=wp.z-F.z;F.sy+=wp.y-F.y;F.gy+=wp.y-F.y;F.x=wp.x;F.y=wp.y;F.z=wp.z;F.sx+=dx;F.sz+=dz;F.tx+=dx;F.tz+=dz}}}},
 frame(dt){if(D.scene)draw(dt)}});

/* ================= drawing ================= */
/* One InstancedMesh per part, eleven in all. White faces take the wearer's colour, dark faces stay dark. */
const KINDS=['boot','shin','thigh','torso','upper','fore','head','toque','pail','cap','slab'],meshes=[],byKind={};
const CAP={boot:80,shin:80,thigh:80,torso:40,upper:80,fore:80,head:40,toque:4,pail:48,cap:40,slab:220};
function parts(){const T=THREE,BL=0x0b0b0c,CH=0x1c1d1f,IR=0x6b6963,W=0xffffff,OFF=0xcfcfcf;
 const make=f=>{const pos=[],nor=[],col=[],idx=[];const put=(g,c,x,y,z,rx=0,ry=0,rz=0)=>{g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)));const o=pos.length/3,C=new T.Color(c);pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)col.push(C.r,C.g,C.b);for(const i of g.index.array)idx.push(i+o)};
  const box=(c,x,y,z,w,h,d,rx,ry,rz)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz),cyl=(c,x,y,z,r,h,b=r,n=10,rx,ry,rz)=>put(new T.CylinderGeometry(r,b,h,n),c,x,y,z,rx,ry,rz);f(box,cyl);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);return g};
 return{
  boot:make((b,c)=>{b(BL,0,.022,.045,.19,.044,.36);b(CH,0,.075,.035,.18,.07,.32);b(CH,0,.13,-.03,.165,.07,.19);b(IR,0,.075,.2,.12,.04,.012);c(CH,0,.12,.115,.036,.026,.036,8)}),
  /* limbs hang down from their joint and are one unit long; they are scaled to the bone */
  shin:make((b,c)=>{b(W,0,-.52,0,.165,.92,.18);b(OFF,0,-.5,.098,.12,.42,.03);c(BL,0,-.03,0,.092,.19,.092,10,0,0,PI/2)}),
  thigh:make((b,c)=>{b(W,0,-.45,0,.195,.98,.215);b(BL,.108,-.42,0,.03,.34,.13);c(BL,0,-.02,0,.1,.2,.1,10,0,0,PI/2)}),
  torso:make((b,c)=>{b(BL,0,-.02,0,.44,.13,.27);b(BL,0,.075,0,.47,.07,.3);b(IR,0,.075,.155,.09,.06,.02);b(W,0,.25,0,.45,.3,.28);b(W,0,.4,0,.53,.17,.31);
   for(const s of[-1,1]){b(CH,s*.15,.31,.15,.055,.36,.03);b(CH,s*.15,.31,-.15,.055,.36,.03);c(W,s*.19,.497,0,.05,.028,.05,8);b(BL,s*.2,.15,.13,.1,.12,.07)}b(OFF,0,.3,-.165,.26,.24,.06);c(BL,0,.52,0,.12,.09,.13,10)}),
  upper:make((b,c)=>{c(W,0,-.02,0,.098,.19,.098,8,0,0,PI/2);b(W,0,-.45,0,.14,.86,.15);c(BL,0,-.98,0,.068,.13,.068,8,0,0,PI/2)}),
  fore:make((b,c)=>{b(W,0,-.36,0,.12,.62,.13);b(BL,0,-.7,0,.142,.14,.152);c(BL,0,-.9,.0,.075,.2,.07,8);b(BL,.06,-.9,.03,.05,.13,.06)}),
  /* a bone faceplate set in a black cowl: sockets, nose, teeth */
  head:make((b,c)=>{c(BL,0,.19,-.01,.19,.34,.17,12);c(CH,0,.37,-.01,.13,.05,.17,12);b(W,0,.225,.135,.31,.2,.12);b(OFF,0,.1,.13,.2,.1,.1);
   for(const s of[-1,1]){b(BL,s*.075,.225,.198,.095,.075,.016);b(0xff7426,s*.07,.222,.208,.03,.016,.01);b(W,s*.075,.285,.198,.12,.03,.02,0,0,s*.16);b(BL,s*.012,.158,.198,.02,.042,.016,0,0,s*.25);c(BL,s*.19,.2,0,.075,.05,.075,10,0,0,PI/2);c(IR,s*.218,.2,0,.045,.016,.045,8,0,0,PI/2)}
   b(BL,0,.098,.182,.17,.05,.012);for(let i=-2;i<=2;i++)b(W,i*.033,.1,.19,.024,.058,.012);c(CH,0,.405,-.01,.06,.03,.06,8)}),
  toque:make((b,c)=>{c(W,0,.09,0,.195,.18,.185,14);c(OFF,0,.025,0,.2,.04,.2,14);c(W,0,.27,0,.255,.17,.205,14);c(W,0,.375,0,.2,.06,.25,14);for(let j=0;j<9;j++){const a=j*PI*2/9;b(j%2?OFF:W,sin(a)*.215,.29,cos(a)*.215,.085,.15,.07,0,a,0)}c(OFF,0,.415,0,.075,.03,.075,10)}),
  /* pail, mouth down, four studs on its base, as in the yard */
  pail:make((b,c)=>{c(W,0,.2,0,.165,.38,.215,14);c(OFF,0,.02,0,.228,.04,.23,14);c(OFF,0,.085,0,.218,.018,.22,14);c(OFF,0,.385,0,.17,.02,.17,14);for(const x of[-1,1])for(const z of[-1,1])c(W,x*.065,.408,z*.065,.036,.026,.036,8);for(const s of[-1,1]){c(IR,s*.222,.1,0,.028,.03,.028,8,0,0,PI/2);b(IR,s*.232,.08,.08,.012,.014,.17,.2)}b(BL,0,.22,.196,.045,.1,.012,-.13)}),
  cap:make((b,c)=>{c(W,0,.05,0,.175,.12,.205,12);c(BL,0,-.005,0,.208,.03,.208,12);b(OFF,0,0,.23,.25,.028,.17,.12);c(W,0,.12,0,.055,.03,.055,8)}),
  slab:make(b=>b(W,0,0,0,1,1,1))}}
function buildMeshes(){const G2=parts(),mt=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.04});for(const n of KINDS){const m=new THREE.InstancedMesh(G2[n],mt,CAP[n]);m.name='crew-'+n;m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(CAP[n]*3),3);m.instanceColor.setUsage(THREE.DynamicDrawUsage);D.scene.add(m);meshes.push(m);byKind[n]=m}}
const colours=new Map(),rgb=h=>{let c=colours.get(h);if(!c)colours.set(h,c=new THREE.Color(h));return c};
let sink=null;   // tests read the same matrices the picture uses
function put(kind,ox,oy,oz,X,Y,Z,sx,sy,sz,col){if(sink){sink.push({kind,m:[X[0]*sx,X[1]*sx,X[2]*sx,Y[0]*sy,Y[1]*sy,Y[2]*sy,Z[0]*sz,Z[1]*sz,Z[2]*sz,ox,oy,oz]});return}
 const m=byKind[kind],i=m.count;if(i>=CAP[kind])return;const a=m.instanceMatrix.array,j=i*16;a[j]=X[0]*sx;a[j+1]=X[1]*sx;a[j+2]=X[2]*sx;a[j+3]=0;a[j+4]=Y[0]*sy;a[j+5]=Y[1]*sy;a[j+6]=Y[2]*sy;a[j+7]=0;a[j+8]=Z[0]*sz;a[j+9]=Z[1]*sz;a[j+10]=Z[2]*sz;a[j+11]=0;a[j+12]=ox;a[j+13]=oy;a[j+14]=oz;a[j+15]=1;const c=rgb(col),k=m.instanceColor.array;k[i*3]=c.r;k[i*3+1]=c.g;k[i*3+2]=c.b;m.count=i+1}
const cross=(a,b,o)=>{const x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0];o[0]=x;o[1]=y;o[2]=z;return o},unit=v=>{const l=1/(hypot(v[0],v[1],v[2])||1);v[0]*=l;v[1]*=l;v[2]*=l;return v};
const at=(o,X,Y,Z,x,y,z,r)=>{r[0]=o[0]+X[0]*x+Y[0]*y+Z[0]*z;r[1]=o[1]+X[1]*x+Y[1]*y+Z[1]*z;r[2]=o[2]+X[2]*x+Y[2]*y+Z[2]*z;return r};
const knee=[0,0,0],lX=[0,0,0],lY=[0,0,0],lZ=[0,0,0],pole=[0,0,0];
/* two-bone reach from a to b, bending toward pole. Returns how far short of b the bones fall. */
function reach(a,b,l1,l2,po,k1,k2,wid,c1,c2){let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const d0=hypot(dx,dy,dz)||1e-4,d=clamp(d0,abs(l1-l2)+.01,l1+l2);dx/=d0;dy/=d0;dz/=d0;const q=(l1*l1-l2*l2+d*d)/(2*d),h=sqrt(max(0,l1*l1-q*q)),t=po[0]*dx+po[1]*dy+po[2]*dz;pole[0]=po[0]-dx*t;pole[1]=po[1]-dy*t;pole[2]=po[2]-dz*t;unit(pole);
 knee[0]=a[0]+dx*q+pole[0]*h;knee[1]=a[1]+dy*q+pole[1]*h;knee[2]=a[2]+dz*q+pole[2]*h;bone(k1,a,knee,wid,c1);const e=[a[0]+dx*d,a[1]+dy*d,a[2]+dz*d];bone(k2,knee,e,wid,c2);return d0-d}
function bone(kind,a,b,wid,col){lY[0]=a[0]-b[0];lY[1]=a[1]-b[1];lY[2]=a[2]-b[2];const l=hypot(lY[0],lY[1],lY[2]);unit(lY);cross(lY,pole,lX);if(hypot(lX[0],lX[1],lX[2])<1e-3)lX[0]=1;unit(lX);cross(lX,lY,lZ);put(kind,a[0],a[1],a[2],lX,lY,lZ,wid,l,wid,col)}
const U=[0,1,0],X=[1,0,0],Z=[0,0,1],O=[0,0,0],S=[0,0,0],HD=[[0,0,0],[0,0,0]],A1=[0,0,0],B1=[0,0,0],hU=[0,1,0],hX=[1,0,0],hZ=[0,0,1],po=[0,0,0],N1=[0,0,0],q1=[0,0,0],q2=[0,0,0],q3=[0,0,0],Yup=[0,1,0];
function pose(p,dt){const P=p.pos,H=p.height,k=H/1.75,bw=p.bulk,K=p.K,sy=sin(p.yaw),cy=cos(p.yaw),s=hypot(p.rv.x,p.rv.z),fall=p.fall,swim=p.swim*(1-fall);
 /* trunk: one rotation made of lean, fall and swim */
 const ln=(1-fall)*(1-swim);let lx=p.lean.x*ln+p.fdir.x*fall*1.42+sy*swim*.98,lz=p.lean.z*ln+p.fdir.z*fall*1.42+cy*swim*.98;const an2=hypot(lx,lz),ca=cos(an2),sa=sin(an2),dx=an2>1e-4?lx/an2:0,dz=an2>1e-4?lz/an2:1;
 U[0]=dx*sa;U[1]=ca;U[2]=dz*sa;const c=sy*dx+cy*dz;Z[0]=sy+dx*c*(ca-1);Z[1]=-c*sa;Z[2]=cy+dz*c*(ca-1);unit(Z);cross(U,Z,X);
 const xx=cy,xz=-sy,bob=p.mode==='dance'?abs(sin(D.time*4.2+p.id))*.03*k:0;O[0]=P.x+xx*p.shift-U[0]*.06*k;O[1]=p.py+bob;O[2]=P.z+xz*p.shift-U[2]*.06*k;
 put('torso',O[0],O[1],O[2],X,U,Z,k*bw,k,k*(.45+.55*bw),K.coat);
 /* legs */
 let gap=0;for(const F of p.feet){boot(F,k);const w=.9*k*(.55+.45*bw);put('boot',bt.o[0],bt.o[1],bt.o[2],bt.X,bt.Y,bt.Z,w,k,k,0xffffff);B1[0]=bt.o[0]+bt.Y[0]*.12*k;B1[1]=bt.o[1]+bt.Y[1]*.12*k;B1[2]=bt.o[2]+bt.Y[2]*.12*k;at(O,X,U,Z,side(F.i)*.105*k*(.6+.4*bw),0,0,A1);
  const fy=F.yaw;po[0]=sy+sin(fy)-U[0]*0;po[1]=.15;po[2]=cy+cos(fy);if(fall>.3||swim>.3){po[0]=Z[0];po[1]=Z[1]+.2;po[2]=Z[2]}gap=max(gap,reach(A1,B1,.40*k,.39*k,po,'thigh','shin',w,K.legs,K.legs))}
 p.gap=gap;
 /* hands: a wanted place for each, in the frame of the trunk, reached smoothly */
 const t=p.wt,m=p.mode,b=p.carry,st=min(1,hypot(p.tilt.x,p.tilt.z)*4+p.brace*.8);let tool=null;
 for(let i=0;i<2;i++){const sd=side(i);at(O,X,U,Z,sd*.315*k*bw,.41*k,0,S);let x,y,z,w=null;const F=p.feet[1-i],g=((F.x-P.x)*sy+(F.z-P.z)*cy)/k;
  if(fall>.3){x=sd*.32;y=.12+.2*sin(t*9+i*2);z=.22}
  else if(p.afloat){const a=t*4.6+i*PI;if(swim>.45){x=sd*.05;y=.5*cos(a);z=.42*sin(a)}else{x=sd*(.36+.08*sin(t*3));y=-.12;z=.2+.1*cos(t*3+i)}}
  else if(p.climb){x=0;y=.25+.2*sin(t*8+i*PI);z=.38}
  else if(b){const cs=p.carryStyle;if(cs==='over'){x=sd*.02;y=.5;z=.05}else if(cs==='rear'){x=sd*.03;y=-.48;z=-.2}else if(cs==='side'){if(i){w=q1;w[0]=b.pos.x;w[1]=b.pos.y+b.size.y/2+.09;w[2]=b.pos.z}else{x=.2;y=-.42;z=.3*g}}
   else{const e=b.rot.elements,ax=abs(e[0]*xx+e[2]*xz)*b.size.x/2+abs(e[6]*xx+e[8]*xz)*b.size.z/2,r=min(ax,.34*k*bw);w=q1;const bk=min(b.size.x,b.size.z)*.15;w[0]=b.pos.x+xx*sd*r-sy*bk;w[1]=b.pos.y-b.size.y*.15;w[2]=b.pos.z+xz*sd*r-cy*bk}}
  else if(m==='push'){x=-sd*.04;y=-.03;z=.5}
  else if(m==='haul'){const a=t*3.4+i*PI;x=-sd*.2;y=-.18;z=.36+.13*sin(a)}
  else if(m==='bail'||m==='dig'){const a=t*5.2,h=sin(a);x=-sd*.1+(m==='bail'?.06*h:0);y=m==='dig'?(i?-.3:-.12)-.16*h:-.36-.22*h;z=m==='dig'?(i?.42:.22):.36;tool=m}
  else if(m==='wave'){if(i){x=-.1+.14*sin(t*7);y=.5;z=.1}else{x=.05;y=-.52;z=0}}
  else if(m==='help'){x=-sd*.08;y=-.34;z=.42}
  else if(m==='feed'){x=-sd*.1;y=-.3;z=.42}
  else if(m==='warm'){x=-sd*(.06+.05*sin(t*5));y=-.26;z=.4}
  else if(m==='dance'){const h=sin(D.time*4.2+p.id+(i?PI:0));x=sd*.18;y=.12+.34*h;z=.2}
  else{const run=sm(1.8,2.6,s),q=clamp(g*1.35,-.42,.42);x=sd*(.045+.05*bw);y=mix(-.53+.5*q*q,-.32+.25*q,run);z=mix(q,q*1.1+.12,run)+.07;if(p.depth>.42*H){y=mix(y,-.18,.8);x=sd*.22;z+=.12}/* arms up out of the water */
   if(st>.12){x=mix(x,sd*.42,st);y=mix(y,-.12+.12*sin(t*11+i*2.4),st)}if(K.gear&&i){x=.03;y=-.02;z=.2}}
  const hd=p.hand[i];if(w){const wx=w[0]-S[0],wy=w[1]-S[1],wz=w[2]-S[2];x=(wx*X[0]+wy*X[1]+wz*X[2])/k;y=(wx*U[0]+wy*U[1]+wz*U[2])/k;z=(wx*Z[0]+wy*Z[1]+wz*Z[2])/k}
  const l=hypot(x,y,z),lim=.555;if(l>lim){x*=lim/l;y*=lim/l;z*=lim/l}const q=1-Math.exp(-13*dt);hd.x+=(x-hd.x)*q;hd.y+=(y-hd.y)*q;hd.z+=(z-hd.z)*q;
  at(S,X,U,Z,hd.x*k,hd.y*k,hd.z*k,HD[i]);po[0]=-Z[0]*.7+X[0]*sd*.5-U[0]*.5;po[1]=-Z[1]*.7+X[1]*sd*.5-U[1]*.5;po[2]=-Z[2]*.7+X[2]*sd*.5-U[2]*.5;reach(S,HD[i],.30*k,.26*k,po,'upper','fore',.95*k*(.5+.5*bw),K.coat,K.coat)}
 /* head: keeps itself level, looks where it is going or at the trouble */
 const want=p.want,wl=hypot(want.x,want.z);let gz=wl>.1?clamp(wrap(atan2(want.x,want.z)-p.yaw),-1,1):.55*sin(t*.37+p.id)*sm(.4,.9,sin(t*.23+p.id*2));p.gaze=damp(p.gaze,gz,5,dt);
 const lv=fall>.3?.2:p.afloat?.86:.62,ha=p.yaw+p.gaze;hU[0]=mix(U[0],0,lv)+sy*(p.tire*.16);hU[1]=mix(U[1],1,lv);hU[2]=mix(U[2],0,lv)+cy*(p.tire*.16);unit(hU);hZ[0]=sin(ha);hZ[1]=0;hZ[2]=cos(ha);if(fall>.3){hZ[0]=Z[0];hZ[1]=Z[1];hZ[2]=Z[2]}cross(hU,hZ,hX);if(hypot(hX[0],hX[1],hX[2])<.1){hX[0]=X[0];hX[1]=X[1];hX[2]=X[2]}unit(hX);cross(hX,hU,hZ);
 at(O,X,U,Z,0,.515*k,.01*k,N1);const hs=k*(.96+.06*bw);put('head',N1[0],N1[1],N1[2],hX,hU,hZ,hs,hs,hs,K.mask);
 const ac=p.accent,hat=(kind,y,z,sc,col)=>{at(N1,hX,hU,hZ,0,y*hs,z*hs,q1);put(kind,q1[0],q1[1],q1[2],hX,hU,hZ,sc*hs,sc*hs,sc*hs,col)};
 const slab=(o,x,y,z,w,h,d,col,A=X,B=U,C=Z)=>{at(o,A,B,C,x*k,y*k,z*k,q2);put('slab',q2[0],q2[1],q2[2],A,B,C,w*k,h*k,d*k,col)};
 if(ac==='cook'){hat('toque',.33,-.01,1.12,0xf4efe2);const c2=.45+.55*bw;/* apron over the thighs, swinging a little with the stride */slab(O,0,.2,.165*c2+.01,.36*bw,.34,.022,0x8c7f6c);slab(O,0,-.13,.175*c2+.02+.03*sin(p.ph*PI*4),.40*bw,.36,.02,0x7c705f);slab(O,0,-.08,.195*c2+.03,.27*bw,.13,.02,0x9a8c78);for(let j=-1;j<2;j++)slab(O,j*.07,.24,.19*c2+.005,.02,.08,.02,BONE);neck(1)}
 else if(ac==='pail')hat('pail',p.look==='pail'?.10:.17,0,p.look==='pail'?1.36:1.02,ORANGE);
 else if(ac==='quick'){hat('cap',.33,0,1.12,0xf1e9d6);slab(O,0,.27,-.23,.32,.32,.13,ORANGE)}/* a satchel nearly her own size */
 else if(ac==='wide'){hat('cap',.33,0,.98,0x5e4f3b);for(const q of[-1,1])slab(O,q*.215*bw,.475,0,.16*bw,.06,.36,0x3b3834);slab(O,0,.3,.185*(.45+.55*bw),.5*bw,.05,.02,ORANGE)}
 else if(ac==='plank')hat('cap',.33,0,1,0x3a4246);
 else if(ac==='cap')hat('cap',.33,0,1.02,K.legs===0x3a3a3b?0x6b5a45:0x4b5356);
 else if(ac==='scarf0')neck(.7);
 function neck(q){slab(N1,0,-.005,0,.33,.075,.33,ORANGE,X,U,Z);slab(N1,-.05,-.1,.155*(.45+.55*bw)+.03,.085,.2*q,.03,ORANGE)}
 /* long plank on the right shoulder, slung across the back when the hands are needed */
 if(ac==='plank'){const bk=b||m||p.afloat||fall>.2||p.climb?1:0;p.pk=damp(p.pk??bk,bk,7,dt);const e=p.pk;q3[0]=mix(Z[0],X[0]*.55+U[0]*.83,e);q3[1]=mix(Z[1]+.07,X[1]*.55+U[1]*.83,e);q3[2]=mix(Z[2],X[2]*.55+U[2]*.83,e);unit(q3);const V=e<.5?U:Z,r=cross(V,q3,[0,0,0]);unit(r);const v=cross(q3,r,[0,0,0]);at(O,X,U,Z,mix(-.3,0,e)*k*bw,mix(.555,.32,e)*k,mix(.1,-.27,e)*k,q1);put('slab',q1[0],q1[1],q1[2],r,v,q3,.23*k,.05*k,2.3*k,0xc79a5b);for(const w of[-1,1]){at(q1,r,v,q3,0,0,w*.98*k,q2);put('slab',q2[0],q2[1],q2[2],r,v,q3,.24*k,.056*k,.16*k,ORANGE)}}
 if(ac==='scarf'){slab(N1,0,-.005,0,.35,.09,.35,ORANGE,X,U,Z);trail(p,k,dt)}
 /* tools */
 if(tool==='bail'){at(HD[0],X,U,Z,0,0,0,q1);for(let i=0;i<3;i++)q1[i]=(HD[0][i]+HD[1][i])/2;const ti=.5+.6*max(0,-sin(t*5.2)),cT=cos(ti),sT=sin(ti);for(let i=0;i<3;i++){q2[i]=-(U[i]*cT+Z[i]*-sT);q3[i]=-(Z[i]*cT+U[i]*sT)}cross(q2,q3,A1);put('pail',q1[0]-q2[0]*.2*k,q1[1]-q2[1]*.2*k,q1[2]-q2[2]*.2*k,A1,q2,q3,.72*k,.72*k,.72*k,ORANGE)}
 if(tool==='dig'){for(let i=0;i<3;i++)q3[i]=HD[1][i]-HD[0][i];if(hypot(...q3)<.05)q3[1]=-1;q3[1]-=.12;unit(q3);cross(q3,X,q2);unit(q2);cross(q2,q3,A1);at(HD[0],A1,q2,q3,0,0,.42*k,q1);put('slab',q1[0],q1[1],q1[2],A1,q2,q3,.035*k,.035*k,1.0*k,0xc79a5b);at(HD[0],A1,q2,q3,0,0,.98*k,q1);put('slab',q1[0],q1[1],q1[2],A1,q2,q3,.21*k,.025*k,.28*k,0x4b4e50)}
 return gap}
/* the long scarf: five points on a string, blown a little. Picture only, never read by the simulation. */
function trail(p,k,dt){at(N1,X,U,Z,0,0,-.17*k,q1);const L=.24*k;let T=p.trail;if(!T||hypot(T[0].x-q1[0],T[0].z-q1[2])>1.5){T=p.trail=[];for(let i=0;i<6;i++)T.push({x:q1[0]-Z[0]*L*i*.5,y:q1[1]-L*i*.85,z:q1[2]-Z[2]*L*i*.5,vx:0,vy:0,vz:0})}
 T[0].x=q1[0];T[0].y=q1[1];T[0].z=q1[2];const h=min(dt,.033),wx=1.7+.9*sin(D.time*1.7),wz=.7*sin(D.time*2.3+1),low=max(p.pos.y+.05,p.depth>.1?p.eta+.02:-99);
 for(let i=1;i<6;i++){const q=T[i],o=T[i-1],px=q.x,py=q.y,pz=q.z;const w=1+.5*sin(D.time*6-i*1.1);q.vx+=(wx*w-q.vx)*2.2*h;q.vz+=(wz*w-q.vz)*2.2*h;q.vy+=(-q.vy*2.2-4.2)*h;q.x+=q.vx*h;q.y+=q.vy*h;q.z+=q.vz*h;let ex=q.x-o.x,ey=q.y-o.y,ez3=q.z-o.z;const l=hypot(ex,ey,ez3)||1,f=L/l;q.x=o.x+ex*f;q.y=max(low,o.y+ey*f);q.z=o.z+ez3*f;/* off the back */const back=(q.x-N1[0])*Z[0]+(q.z-N1[2])*Z[2];if(back>-.18*k&&q.y>p.pos.y+.6*k){q.x-=Z[0]*(back+.18*k);q.z-=Z[2]*(back+.18*k)}
  if(h>0){q.vx=clamp((q.x-px)/h,-6,6);q.vy=clamp((q.y-py)/h,-6,6);q.vz=clamp((q.z-pz)/h,-6,6)}
  q3[0]=o.x-q.x;q3[1]=o.y-q.y;q3[2]=o.z-q.z;const ln=hypot(...q3);unit(q3);cross(X,q3,q2);if(hypot(...q2)<.1){q2[0]=0;q2[1]=0;q2[2]=1}unit(q2);cross(q3,q2,A1);put('slab',(o.x+q.x)/2,(o.y+q.y)/2,(o.z+q.z)/2,A1,q3,q2,(.16+.012*i)*k,ln*1.06,.03*k,i===5?0xb84d12:ORANGE)}}
function draw(dt){for(const m of meshes)m.count=0;for(const p of D.people)if(p.alive!==false)pose(p,dt);for(const m of meshes){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
/* the exact matrices of one person, for tests: [{kind, m:[X,Y,Z,origin]}] and how far a leg falls short of its boot */
D.crewPose=(p,dt=D.DT)=>{sink=[];const gap=pose(p,dt),parts=sink;sink=null;return{parts,gap}};
D.crewLifts=lifts;
})();
