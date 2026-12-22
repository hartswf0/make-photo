/* CAMERA AND PORTRAIT TAGS. Owner: Helm.
   Main view: high, long lens, slightly tilted, like looking at a model on a table. It follows positions, never hull rotation, so it
   cannot rock. The sea side is always nearest the viewer, so "up" on the stick means "toward land" for people.
   Two event cameras (surf, ramp) cut in only when no action is pressed. The camera needs D.camera only, so it can be tested in Node. */
(()=>{
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),YAW=.2,rad=Math.PI/180;
/* metres that must fit across and up the picture, and the look-down angle, per kind of thing you control */
const FRAME={craft:{w:16,h:27,pitch:50},beast:{w:13,h:17,pitch:47},person:{w:8,h:11,pitch:42},animal:{w:7,h:9,pitch:42},none:{w:46,h:60,pitch:52}};
const C=D.cam={mode:'main',left:0,zoom:1,yaw:YAW,orbit:{yaw:0,pitch:0,idle:9},
 contact:V(),contactRadius:1,target:V(0,0,6),dist:60,pitch:50*rad,fov:26,t:0,
 /* turn of the main view away from its rest direction: helm.js rotates people's stick by this so up stays up in the picture */
 get turn(){return this.orbit.yaw}};
const eye=V(),aim=V(),want=V(),tmp=V(),tmp2=V();
let lastActive=null,snap=true,pend=null,ride=null,armed=true,wasRamp=0,poll=0;
const len=e=>e?.body?.size?.z||{craft:11,beast:4.5}[e?.kind]||1;
const heading=e=>e?.body?e.body.yaw:e?.yaw??Math.PI;
const speedOf=e=>{const v=e?.body?.vel||e?.vel;return v?Math.hypot(v.x,v.z):0};
const seaTop=(x,z)=>{const s=D.sea?.sample?.(x,z);return s?Math.max(s.eta,s.bed):0};
/* nearest thing this one is about to touch, within reach metres of point p */
const near=(p,self,lists,reach)=>{let best=null,bd=reach;for(const L of lists)for(const b of L||[]){if(!b||b===self||b.gone||!b.pos||b.held===self||b.body&&b.body===self)continue;const d=Math.hypot(b.pos.x-p.x,b.pos.z-p.z)-(b.reach||1);if(d<bd){bd=d;best=b}}return best};
/* the contact that matters: bow or ramp foot to sand, wheel or jaw to iron, hand to load */
C.findContact=(e,out=C.contact)=>{if(!e)return out.copy(C.target);const y=heading(e),fx=Math.sin(y),fz=Math.cos(y),P=e.pos;let o=null;
 if(e.kind==='craft'){if(e.ramp>.3&&e.rampFoot){const q=e.rampFoot();out.set(q.x,q.y,q.z)}else out.set(P.x+fx*len(e)/2,0,P.z+fz*len(e)/2);o=near(out,e.body,[D.obstacles],3.5)}
 else if(e.kind==='beast'){out.set(P.x+fx*len(e)*.55,0,P.z+fz*len(e)*.55);o=near(out,e.body,[D.obstacles,D.cargo],3)}
 else{out.set(P.x,0,P.z);const c=e.carry;o=c&&c.pos?c:near(P,e.body,[D.cargo],1.6)}
 if(o)out.lerp(tmp2.set(o.pos.x,0,o.pos.z),.5);out.y=seaTop(out.x,out.z);return out};
/* ---------- public ---------- */
/* shot('surf'|'ramp'|'wide'|'main',seconds). Waits while an action is pressed; gives up after a second. */
C.shot=(name,sec=3)=>{if(D.settings&&!D.settings.cuts&&(name==='surf'||name==='ramp'))return false;pend={name,sec,wait:1};return true};
/* tour([{x,y,z,dist,yaw,pitch,hold,move}],done): glide from point to point. A tap on the picture ends it. */
C.tour=(pts,done)=>{ride={pts:pts.map(p=>({dist:34,yaw:YAW,pitch:46,hold:1.4,move:1.6,...p})),i:0,t:0,done};C.mode='tour';ride.from={x:C.target.x,y:C.target.y,z:C.target.z,dist:C.dist,yaw:YAW,pitch:C.pitch/rad}};
C.skip=()=>{if(C.mode==='tour'){const f=ride?.done;ride=null;C.mode='main';snap=true;f&&f()}};
C.end=()=>{C.mode='end';C.t=0;pend=null};
C.reset=()=>{C.mode='main';C.left=0;pend=ride=null;snap=true;armed=true;wasRamp=0;C.orbit.yaw=C.orbit.pitch=0;C.zoom=1;lastActive=null};
C.drag=(dx,dy)=>{const o=C.orbit;o.yaw=D.clamp(o.yaw-dx*.006,-1.2,1.2);o.pitch=D.clamp(o.pitch+dy*.004,-.38,.42);o.idle=0};
C.pinch=f=>{C.zoom=D.clamp(C.zoom*f,.5,1.9)};
/* ---------- main view ---------- */
const place=(t,d,yaw,pitch)=>{const c=Math.cos(pitch);eye.set(t.x+Math.sin(yaw)*c*d,t.y+Math.sin(pitch)*d,t.z+Math.cos(yaw)*c*d);aim.copy(t)};
const main=dt=>{const e=D.active,f={...FRAME[e?.kind]||FRAME.none},o=C.orbit,cam=D.camera;
 if(e!==lastActive){lastActive=e;C.ease=0;C.since=C.t;if(e&&Math.hypot(e.pos.x-C.target.x,e.pos.z-C.target.z)>70)snap=true}
 C.ease=Math.min(1,(C.ease||0)+dt/1.2);
 C.findContact(e);
 if(e){const y=heading(e),L=len(e),v=e.body?.vel||e.vel||{x:0,z:0},sp=speedOf(e),ahead=Math.min(sp*1.5,L*.8+2)/(sp||1);
  if(e.kind==='craft'){const s=Math.max(1,L/11);f.w*=s;f.h*=s}
  want.set(e.pos.x+Math.sin(y)*L*.28+v.x*ahead,0,e.pos.z+Math.cos(y)*L*.28+v.z*ahead);
  // on the way in, open the view so the beach ahead and the landing posts are in the picture, then close in as she arrives
  if(e.kind==='craft'&&Math.cos(y)<-.2&&!(e.ramp>.1)){const k=D.sm(24,46,e.pos.z)*D.sm(110,90,e.pos.z),h=Math.min(66,e.pos.z+8);if(k>0){const o=(e.site??e.pos.x)-e.pos.x;want.z=D.mix(want.z,e.pos.z-h*.12,k);want.x=D.mix(want.x,e.pos.x+o*.25,k);f.h=D.mix(f.h,h*1.15,k);f.w=D.mix(f.w,Math.max(24,1.5*Math.abs(o)+12),k)}}
  // keep both the thing and its contact inside: open the frame if they are far apart
  const dx=Math.abs(C.contact.x-want.x),dz=Math.abs(C.contact.z-want.z);f.w=Math.max(f.w,2*dx+4);f.h=Math.max(f.h,2*dz+6);
  want.y=Math.max(D.sea?.level??0,D.beachProfile?D.beachProfile(want.x,want.z):0)+.4;if(e.kind!=='craft')want.y=e.pos.y+.7}
 else want.set(0,0,10);
 if(o.idle<3)o.idle+=dt;else{o.yaw=D.damp(o.yaw,0,.45,dt);o.pitch=D.damp(o.pitch,0,.45,dt)}
 const pitch=D.clamp(f.pitch*rad+o.pitch,28*rad,76*rad),tan=Math.tan(C.fov*rad/2)*2;
 // the whole screen is picture; an open card covers part of it, so fit what is left
 const vw=D.helm?.view||{w:390,h:844},cw=Math.max(.3,1-shift.r/(vw.w||1)),ch=Math.max(.3,1-shift.b/(vw.h||1));
 const need=Math.min(150,Math.max(f.w/(tan*cam.aspect*cw),f.h*Math.sin(f.pitch*rad)/(tan*ch))*C.zoom);
 const r=snap?1e3:D.mix(1.6,3.4,C.ease);
 C.target.x=D.damp(C.target.x,want.x,r,dt);C.target.z=D.damp(C.target.z,want.z,r,dt);C.target.y=D.damp(C.target.y,want.y,snap?1e3:.8,dt);
 C.dist=D.damp(C.dist,need,snap?1e3:o.idle<1?6:1.8,dt);C.pitch=D.damp(C.pitch,pitch,snap?1e3:7,dt);C.yaw=D.damp(C.yaw,YAW+o.yaw,snap?1e3:9,dt);snap=false;
 return C.fov};
/* ---------- event cameras. Position follows the craft's place, height follows a slow average, never the rocking hull. ---------- */
let evY=0,evSide=1,ev=null;
const startEvent=n=>{const e=D.active;ev=e;const c=D.crafts?.includes(e)?e:null;if(!c&&n!=='wide')return false;C.mode=n;
 if(c){const y=heading(c),rx=-Math.cos(y),rz=Math.sin(y);evY=c.pos.y;
  // look from the emptier side
  const count=s=>{const x=c.pos.x+rx*s*9,z=c.pos.z+rz*s*9;let k=0;for(const L of[D.obstacles,D.crafts])for(const b of L||[])if(b!==c&&Math.hypot(b.pos.x-x,b.pos.z-z)<9)k++;return k};evSide=count(1)<=count(-1)?1:-1}
 return true};
const event=dt=>{const c=ev;if(C.mode==='wide'){place(tmp.set(0,0,8),62/Math.min(1,D.camera.aspect)*1.5,YAW,50*rad);return 26}
 const y=heading(c),L=len(c),fx=Math.sin(y),fz=Math.cos(y),rx=-fz,rz=fx;evY=D.damp(evY,c.pos.y,.8,dt);
 if(C.mode==='surf'){const b=L*.62+3,s=evSide*(L*.3+4.5);eye.set(c.pos.x-fx*b+rx*s,0,c.pos.z-fz*b+rz*s);eye.y=Math.max(evY+2,seaTop(eye.x,eye.z)*.5+1.7);aim.set(c.pos.x+fx*L*.42,evY+.3,c.pos.z+fz*L*.42);return D.camera.aspect<1?48:36}
 eye.set(c.pos.x-fx*L*.62,evY+5.4,c.pos.z-fz*L*.62);aim.set(c.pos.x+fx*L*.6,evY-.2,c.pos.z+fz*L*.6);return D.camera.aspect<1?46:38};
/* seconds until the bow meets sand at this speed, or null */
C.toSand=c=>{const s=speedOf(c);if(s<.8)return null;const y=heading(c),fx=Math.sin(y),fz=Math.cos(y),v=c.body.vel;if(v.x*fx+v.z*fz<.6)return null;const L=len(c)/2,draft=.75;
 for(let d=0;d<s*4+1;d+=1){const q=D.sea.sample(c.pos.x+fx*(L+d),c.pos.z+fz*(L+d));if((D.sea.level??q.eta)-q.bed<draft)return d/s}return null};
const watch=()=>{const c=D.active;if(!c||c.kind!=='craft'||C.mode!=='main'||!c.body)return;
 if(c.pos.z>40)armed=true;if(armed&&!c.aground&&c.pos.z<48){const t=C.toSand(c);if(t!==null&&t<3.2){armed=false;C.shot('surf',Math.min(4.2,t+1))}}};
/* the picture fills the screen, so slide it: what you control sits a little above centre, clear of the thumbs, and clear of any open card */
const shift={b:0,r:0};
const offset=dt=>{const v=D.helm?.view,i=D.helm?.inset||shift,cam=D.camera;if(!v?.w)return;shift.b=D.damp(shift.b,i.b,7,dt);shift.r=D.damp(shift.r,i.r,7,dt);const rest=C.mode==='main'&&!i.b?.05*v.h:0;C.lift=D.damp(C.lift||0,rest,5,dt);
 cam.setViewOffset(v.w,v.h,Math.round(shift.r/2),Math.round(shift.b/2+C.lift),v.w,v.h)};
/* ---------- each frame ---------- */
const step=dt=>{const cam=D.camera;if(!cam)return;C.t+=dt;if(!D.paused&&(poll+=dt)>.1){poll=0;watch()}
 const a=D.active;if(a?.kind==='craft'){const r=a.ramp||0;if(wasRamp<.04&&r>=.04&&a.rampGoal>.5&&wasRamp>=0)C.shot('ramp',2.1);wasRamp=r}else wasRamp=-1;
 if(pend){if(!D.helm?.pressing?.()){const p=pend;pend=null;if(C.mode==='main'||p.name==='main'||C.mode==='surf'||C.mode==='wide'){if(p.name==='main')C.mode='main';else if(startEvent(p.name))C.left=p.sec}}else if((pend.wait-=dt)<0)pend=null}
 let fov=main(dt),over=false;
 if(C.mode==='surf'||C.mode==='ramp'||C.mode==='wide'){C.left-=dt;if(!(C.left<=0&&!D.helm?.pressing?.())&&(C.mode==='wide'||ev&&ev===D.active))fov=event(dt);else C.mode='main'}
 if(C.mode==='tour'&&ride){const k=ride.pts[ride.i],f=ride.from;ride.t+=dt;const u=D.sm(0,1,ride.t/k.move),g=n=>D.mix(f[n]??0,k[n]??0,u);place(tmp.set(g('x'),g('y'),g('z')),g('dist'),g('yaw'),g('pitch')*rad);over=true;if(ride.t>k.move+k.hold){ride.from={...k};ride.t=0;if(++ride.i>=ride.pts.length)C.skip()}}
 else if(C.mode==='end'){ // slow sweep over the finished beach, kept on the sea side
  let x=0,n=1;for(const b of D.cargo||[])if(b.pos.z<-18){x+=b.pos.x;n++}const d=D.clamp(48/Math.min(1,cam.aspect)*1.25,60,96);place(tmp.set(x/n*.6,1,-10),d,YAW+.75*Math.sin(C.t*.055),(40+6*Math.sin(C.t*.04))*rad);over=true}
 if(C.mode==='main'&&!over)place(C.target,C.dist,C.yaw,C.pitch);
 const floor=(D.ground?.sample?.(eye.x,eye.z)?.y??0)+1;if(eye.y<floor)eye.y=floor;
 cam.up.set(0,1,0);cam.position.copy(eye);cam.lookAt(aim);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}offset(dt);cam.updateMatrixWorld();
 if(D.look){D.look.focus=D.look.focus||V();D.look.focus.copy(C.mode==='main'&&D.active?C.contact:aim);
  // the band that stays sharp sits on the same point (0 bottom .. 1 top of the picture)
  if('focusY'in D.look){tmp.copy(D.look.focus).project(cam);D.look.focusY=D.damp(D.look.focusY,D.clamp(tmp.y*.5+.5,.2,.8),4,dt)}}};
C.layoutTags=()=>layout(); // for tests
/* world point to picture pixels; returns null behind the camera */
C.project=(x,y,z,o={})=>{const c=D.camera,k=D.helm?.view||{w:390,h:500};tmp.set(x,y,z).project(c);if(tmp.z>1||tmp.z<-1)return null;o.x=(tmp.x*.5+.5)*k.w;o.y=(.5-tmp.y*.5)*k.h;return o};
/* ---------- tags: framed heads above people, order mark, working lines ---------- */
let cv,g,ink=false;const heads={};const TAG=34;C.tags=[];
const head=e=>{const k=D.helm.lookOf(e);if(!heads[k]){const im=heads[k]=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(D.helm.face(e))}return heads[k]};
C.tagAt=(x,y)=>{let b=null,bd=26;for(const t of C.tags){if(t.a<.35)continue;const d=Math.max(Math.abs(x-t.x),Math.abs(y-t.y));if(d<bd){bd=d;b=t}}return b};
/* everyone and everything the active one is working with */
C.links=e=>{const out=[],add=p=>{p=p?.pos?p:p?.body;if(p?.pos&&p!==e&&p!==e.body&&!out.includes(p))out.push(p)};if(!e)return out;const t=e.task;
 if(t){add(t.body);add(t.craft);add(t.animal);if(t.rope){add(t.rope.a);add(t.rope.b)}}add(e.carry);
 for(const r of D.ropes||[]){if(r.snapped)continue;if(r.a===e||r.a===e.body&&e.body)add(r.b);if(r.b===e||r.b===e.body&&e.body)add(r.a)}
 for(const p of D.people||[])if(p!==e&&p.task){const q=p.task;if(q.body&&(q.body===e||q.body===e.body||q.body===e.carry)||q.craft===e||q.animal===e||q.rope&&t?.rope===q.rope)add(p)}
 for(const b of D.cargo||[])if(b.held===e)add(b);return out.slice(0,8)};
const layout=()=>{const L=[],k=D.helm.view,ct=C.project(C.contact.x,C.contact.y,C.contact.z)||{x:-99,y:-99};C.contactPx=ct;
 if(C.mode!=='ramp'&&C.mode!=='surf')for(const p of D.people||[]){if(p.alive===false)continue;const a=C.project(p.pos.x,p.pos.y+1.9,p.pos.z,{});if(!a||a.x<-10||a.y<0||a.x>k.w+10||a.y>k.h+30)continue;
  const b=C.project(p.pos.x,p.pos.y,p.pos.z,{});if(!b)continue;const al=1-D.sm(40,64,b.y-a.y);if(al<=.02)continue;L.push({x:a.x,y:a.y-TAG*.5-7,fx:a.x,fy:a.y,a:al,e:p,n:1,all:[p]})}
 L.sort((p,q)=>(q.e===D.active)-(p.e===D.active)||p.e.id-q.e.id);const T=[];
 for(const t of L){const m=T.find(m=>Math.abs(m.x-t.x)<TAG+6&&Math.abs(m.y-t.y)<TAG+6);if(m){m.n++;m.all.push(t.e)}else T.push(t)}
 // stay on the picture and off the contact point: slide sideways, on the side the tag already leans to
 for(const t of T){const w=t.w=TAG+(t.n>1?(t.n>10?34:24):0),R=30;t.x=D.clamp(t.x,TAG/2+3,k.w-w+TAG/2-3);t.y=Math.max(TAG/2+36,t.y);const l=t.x-TAG/2,r=l+w;
  if(ct.x>l-R&&ct.x<r+R&&Math.abs(ct.y-t.y)<TAG/2+R){const right=ct.x<(l+r)/2;t.x=right?ct.x+R+TAG/2:ct.x-R-w+TAG/2;if(t.x<TAG/2+3)t.x=ct.x+R+TAG/2;if(t.x+w-TAG/2>k.w-3)t.x=ct.x-R-w+TAG/2}}
 // what moved may now sit on a neighbour: fold those in too
 const O=[];for(const t of T){const m=O.find(m=>t.x-TAG/2<m.x-TAG/2+m.w+2&&m.x-TAG/2<t.x-TAG/2+t.w+2&&Math.abs(m.y-t.y)<TAG+2);if(m){m.n+=t.n;m.all.push(...t.all);m.w=TAG+(m.n>10?34:24)}else O.push(t)}
 return O};
const line=(a,b,dash)=>{for(const[c,w]of[['#000',4],['#fff',1.6]]){g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash&&w<3?[6,5]:[]);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}g.setLineDash([])};
const ring=(m,r,col)=>{for(const[c,w]of[['#000',6],[col,3]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();let ok=0;for(let i=0;i<=4;i++){const s=i*Math.PI/2+Math.PI/4,q=C.project(m.x+Math.cos(s)*r,m.y+.05,m.z+Math.sin(s)*r);if(q)ok++?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)}g.stroke()}};
const draw=()=>{if(!g||!D.camera||!D.helm)return;const k=D.helm.view,dpr=Math.min(2,window.devicePixelRatio||1);if(!k.w)return;const W=Math.round(k.w*dpr),H=Math.round(k.h*dpr);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;ink=false}
 g.setTransform(dpr,0,0,dpr,0,0);if(ink)g.clearRect(0,0,k.w,k.h);const T=C.tags=layout(),e=D.active,m=D.helm.mark;ink=T.length||e||m;if(C.mode==='end'||C.mode==='tour'){C.tags=[];return}
 if(e&&C.mode==='main'){const a=C.project(e.pos.x,e.pos.y+.8,e.pos.z);if(a)for(const p of C.links(e)){const b=C.project(p.pos.x,p.pos.y+.4,p.pos.z);if(b){line(a,b);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;g.fillRect(b.x-4,b.y-4,8,8);g.strokeRect(b.x-4,b.y-4,8,8)}}
  if(m&&a){const b=C.project(m.x,m.y,m.z);if(b)line(a,b,true)}
  // orange pointer for a few seconds over what you have just taken control of, unless a tag already says so
  if(C.t-C.since<4&&!T.some(t=>t.e===e)){const top=C.project(e.pos.x,e.pos.y+(e.kind==='craft'?2.6:e.kind==='beast'?3.2:2.1),e.pos.z),c=C.contactPx;if(top&&Math.hypot(top.x-c.x,top.y-9-c.y)>26){g.fillStyle='#f26a1b';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(top.x,top.y);g.lineTo(top.x-9,top.y-15);g.lineTo(top.x+9,top.y-15);g.closePath();g.fill();g.stroke()}}}
 if(m)ring(m,(e?.kind==='craft'?2.2:.8)*(1+.12*Math.sin(C.t*5)),'#f26a1b');
 for(const t of T){g.globalAlpha=t.a;const x=t.x-TAG/2,y=t.y-TAG/2,on=t.all.includes(e);line({x:t.x,y:t.y+TAG/2},{x:t.fx,y:t.fy});
  g.fillStyle='#000';g.fillRect(x-2,y-2,t.w+4,TAG+4);g.fillStyle='#fff';g.fillRect(x,y,t.w,TAG);const im=head(on?e:t.e);if(im.complete&&im.naturalWidth)g.drawImage(im,x,y,TAG,TAG);
  if(t.n>1){g.fillStyle='#000';g.fillRect(x+TAG,y,t.w-TAG,TAG);g.fillStyle='#fff';g.font='700 16px "IBM Plex Mono",ui-monospace,Menlo,"DejaVu Sans Mono",monospace';g.textAlign='center';g.textBaseline='middle';g.fillText('+'+(t.n-1),x+TAG+(t.w-TAG)/2,y+TAG/2+1)}
  if(on){g.strokeStyle='#f26a1b';g.lineWidth=4;g.strokeRect(x,y,t.w,TAG)}g.globalAlpha=1}};
D.mod({name:'camera',order:72,init(){cv=typeof document!=='undefined'&&document.getElementById?.('tags');g=cv&&cv.getContext('2d')},reset(){C.reset()},frame(dt){step(dt);draw()}});
})();
