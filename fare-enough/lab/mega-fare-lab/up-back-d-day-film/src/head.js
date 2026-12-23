/* THE MOVIE. The screen is the picture. A stick comes up under a thumb and goes when the thumb does.
   What you can reach catches the light. The camera cuts to what happens. Names come only while you hold still. */
const all=api.all=(()=>{
 const S=$('stage'),mk=(tag,cls,p)=>{const e=document.createElement(tag);e.className=cls;p.append(e);return e};
 const css=mk('style','',document.head);css.textContent=`
 #dash,#dock,#arms,#optionsBar,#feedback,#snapTools,#loom,#ghost,#specs,#note,#butterVision>div{display:none!important}
 body.recording .all{display:none!important}
 .all{position:absolute;z-index:6;color:#fffaf0;-webkit-user-select:none;user-select:none;touch-action:none}
 #aInk{inset:0;width:100%;height:100%;pointer-events:none;z-index:5}
 .aBar{left:0;right:0;height:0;background:#000;transition:height .7s cubic-bezier(.3,0,.2,1);z-index:7;pointer-events:none}
 #aTop{top:0}#aBot{bottom:0}body.aFilm .aBar{height:11.5%}@media(orientation:landscape){body.aFilm .aBar{height:9%}}
 #aSay{left:8%;right:8%;bottom:max(5.5%,calc(env(safe-area-inset-bottom) + 14px));z-index:8;pointer-events:none;text-align:center;font:500 18px/1.35 Georgia,'Times New Roman',serif;text-shadow:0 1px 2px #000,0 0 10px #000a;opacity:0;transition:opacity .5s}
 #aSay.on{opacity:1}
 #aTitle{inset:0;z-index:8;display:grid;place-content:center;text-align:center;pointer-events:none;opacity:0;transition:opacity 1.4s;font:600 clamp(34px,11vw,72px)/1 system-ui,sans-serif;letter-spacing:.24em;padding-left:.24em;text-shadow:0 2px 24px #0007}
 #aTitle small{display:block;font-size:.34em;letter-spacing:.5em;margin-top:1.1em;padding-left:.2em}#aTitle.on{opacity:1}`;
 for(const id of['aTop','aBot'])mk('div','all aBar',S).id=id;
 const say=mk('div','all',S),title=mk('div','all',S),ink=mk('canvas','all',S),g=ink.getContext('2d');say.id='aSay';say.setAttribute('role','status');title.id='aTitle';ink.id='aInk';title.innerHTML='UP BACK<small>D-DAY</small>';
 let placedT=0;
 /* ---------- words: one line, only when useful ---------- */
 let told='',toldT=0;const tell=(s,t=2.6)=>{told=s;toldT=clock+t};
 /* ---------- what is out there ---------- */
 const v=new V(),v2=new V(),ground2=new T.Plane(new V(0,1,0),0),ray=new T.Raycaster(),nd=new T.Vector2();
 const px=(p,o={})=>{v.copy(p).project(camera);const r=ink.getBoundingClientRect();o.x=(v.x+1)*.5*r.width;o.y=(1-v.y)*.5*r.height;o.on=v.z<1&&v.z>-1&&o.x>-20&&o.x<r.width+20&&o.y>-20&&o.y<r.height+20;o.front=v.z<1;return o};
 const floorAt=(x,y,h)=>{const r=view.getBoundingClientRect();nd.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);ray.setFromCamera(nd,camera);ground2.constant=-h;const p=new V();if(!ray.ray.intersectPlane(ground2,p))return null;const y2=ground(p.x,p.z);ground2.constant=-y2;return ray.ray.intersectPlane(ground2,p)?p:null};
 const loose=t=>t&&t.kind==='cargo'&&!t.car&&!t.anchored&&!t.disabled&&!t.removed&&!t.stored&&!t.pressing&&!t.flight&&!t.part&&t.root.visible&&t.root.parent===scene&&t.root!==bin&&t.root!==skip&&t.root!==wreck;
 const me=()=>helm?at(helm):foot?foot:animal()?api.donkey.root.position:driver;
 const centre=t=>t.kind==='cargo'&&t.halfY?v2.copy(t.root.position).setY(t.root.position.y+(t.centered?0:t.halfY)):v2.copy(t.root.position).setY(t.root.position.y+.4);
 const REACH=()=>driver===garage?23:driver===digger?16:13;
 const glow=new T.PointLight(0xffd59a,0,9,1.6);scene.add(glow);let near=[],nearAt=0,lean=0,leanPick=null;
 const look=()=>{const a=me(),L=[];for(const list of[tether.bodies,herd.targets()])for(const t of list){if(t.disabled||t.removed||t.stored||t.held||!t.root.visible||t.car===driver||t.root.parent!==scene&&t.kind==='cargo')continue;const d=dist(a,t.root.position);if(d<24)L.push({t,d})}
  L.sort((p,q)=>p.d-q.d);near=L.slice(0,14).map(o=>o.t);
  if(abs(lean)>.16&&near.length){const C=near.slice(0,8).map(t=>({t,q:px(centre(t))})).filter(o=>o.q.on).sort((p,q)=>p.q.x-q.q.x);leanPick=C.length?C[Math.round(clamp(.5+lean*.9)*(C.length-1))].t:null}else leanPick=null};
 const target=()=>leanPick||tether.target;
 const canGrab=()=>isArm()&&!foot&&!animal()&&!crush&&!driver.stage&&!tether.held&&(driver!==garage||!garage.loaded);
 const grab=t=>{if(!t)return false;if(!canGrab()){tell(foot||animal()||driver===runner?'Drag it, or take a machine with an arm.':'Hands full.');return false}
  const q=px(centre(t)),r=ink.getBoundingClientRect();if(dist(worldPt(driver.tip),t.root.position)>REACH()){tell((t.name||'That')+' is too far to grab. Drive closer, or drag it.');return false}
  if(tether.pressGrab(t)){beep(300,.08);sync();return true}return tether.tap(q.x+r.left,q.y+r.top)};
 /* ---------- a dragged thing draws its path; the place remembers it (Cerebro) ---------- */
 /* ---------- parts: three real things wait at the edge of the picture while you stand still. Drag one onto a stud. ---------- */
 const PARTS=['brick','wings','spring'],prop={},slots=[];let part=null,partsA=0,demo=null,built=0;
 try{const R=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R.setSize(192,192,false);R.outputEncoding=T.sRGBEncoding;const sc=new T.Scene(),ca=new T.PerspectiveCamera(26,1,.1,50),sun=new T.DirectionalLight(0xfff0d8,1.05);sun.position.set(-3,6,4);sc.add(sun,new T.HemisphereLight(0xcfe4ff,0x8a6a48,.75));ca.position.set(2.6,2.7,4.6);const O=studs.props;
  const show={brick:()=>{const m=new T.Mesh(O.geometry,new T.MeshPhongMaterial({color:0xffc916,shininess:60}));return [m]},wings:()=>O.wings.map((g,i)=>{const m=new T.Mesh(g,O.wingMat);m.rotation.z=(i?1:-1)*.42;return m}),spring:()=>[new T.Mesh(O.coilShape,O.springMat)]};
  for(const k of PARTS){const G=new T.Group();G.add(...show[k]());if(k==='wings')G.rotation.set(.75,.35,0);const b=new T.Box3().setFromObject(G),c=b.getCenter(new V()),d=b.getSize(new V()).length();{const H=new T.Group();H.add(G);G.position.copy(c).negate();var G2=H}G2.scale.setScalar((k==='wings'?3.1:2.5)/d);sc.add(G2);ca.lookAt(0,0,0);R.render(sc,ca);const cv=document.createElement('canvas');cv.width=cv.height=192;cv.getContext('2d').drawImage(R.domElement,0,0);prop[k]=cv;sc.remove(G2)}R.dispose();R.forceContextLoss?.()}catch(e){console.warn('parts',e)}
 const drawPart=(k,x,y,s,a)=>{const c=prop[k];if(!c)return;g.globalAlpha=a;g.shadowColor='#000a';g.shadowBlur=10;g.shadowOffsetY=5;g.drawImage(c,x-s/2,y-s/2,s,s);g.shadowColor='transparent';g.shadowBlur=g.shadowOffsetY=0;g.globalAlpha=1};
 const partAt=(x,y)=>partsA>.5?slots.find(s=>Math.hypot(s.x-x,s.y-y)<34):null;
 const stackAt=(x,y)=>{let b=null,bd=26;for(const s of studs.stacks){if(!studs.frame(s.g,s.i,m4))continue;v2.set(0,s.items.length*1.18-.5,0).applyMatrix4(m4);if(v2.distanceTo(camera.position)>30)continue;const q=px(v2),d=Math.hypot(q.x-x,q.y-y);if(q.front&&d<bd){bd=d;b=s}}return b},m4=new T.Matrix4();
 const lift=(k,e)=>{studs.set(true);studs.equip(k);part={k,id:e.pointerId,x:e.clientX,y:e.clientY,pin:null,still:clock,sx:e.clientX,sy:e.clientY,n:0}};
 const partMove=e=>{const p=part;p.x=e.clientX;p.y=e.clientY-46;if(Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>12){p.sx=e.clientX;p.sy=e.clientY;p.still=clock}p.moved=p.moved||Math.hypot(e.clientX-p.x0,e.clientY-p.y0)>14;p.pin=studs.target(p.x,p.y);studs.previewAt(p.pin)};
 const clip=p=>{if(!p.pin||!studs.tap(p.x,p.y,p.pin))return false;built++;p.n++;pulse_();if(p.k!=='brick'&&!clip[p.k]){clip[p.k]=1;tell(p.k==='wings'?'Wings. Now throw it, or drive it off something.':'A spring. It bounces when it lands.',4)}return true};
 const partDone=ok=>{const p=part;part=null;if(ok){if(!p.moved)tell(p.k==='brick'?'Drag the brick onto a stud.':'Drag it onto a truck or an animal.');else if(!clip(p)&&!p.n)tell(p.k==='brick'?'Let go over a stud.':'That goes on a truck or an animal.')}studs.set(false);sync()};
 const partStep=()=>{const p=part;if(p&&p.pin&&clock-p.still>.6&&p.k==='brick'){p.still=clock-.2;clip(p);p.pin=studs.target(p.x,p.y);studs.previewAt(p.pin)}};
 /* once, the film shows you: a brick leaves the edge and clips onto your truck */
 const showBuild=()=>{studs.set(true);studs.equip('brick');const r=view.getBoundingClientRect();studs.target(r.left+r.width/2,r.top+r.height/2);let b=null,bd=1e9;for(const c of studs.spots){if(!c.g.rows||api.mutant.ship(c.g.host)!==driver)continue;const x=c.u*r.width,y=(1-c.v)*r.height,d=Math.hypot(x-r.width*.5,y-r.height*.42);if(d<bd&&x>30&&x<r.width-70){bd=d;b=c}}if(!b||!slots[0]){studs.set(false);return false}
  demo={pin:{g:b.g,i:b.i},t:0,x0:slots[0].x,y0:slots[0].y};studs.set(false);return true};
 const demoStep=dt=>{const d=demo;if(!d)return;if(sticks_.size||part||touch||film){demo=null;return}d.t+=dt;if(d.t>1.75&&!d.done){d.done=true;studs.set(true);studs.equip('brick');if(studs.tap(0,0,d.pin))built++;studs.set(false)}if(d.t>2.5)demo=null};
 const paintParts=(w,h,dt)=>{const quiet=!whole&&!drag&&!aim&&!film&&!tether.held&&!foot&&!helm&&(part||demo||abs(driver.v)<2.2&&![...sticks_.values()].some(s=>s.moved));partsA=clamp(partsA+(quiet?dt*3:-dt*4));slots.length=0;const s=w>h?52:58,y0=h*(w>h?.2:.29);PARTS.forEach((k,i)=>slots.push({k,x:w-s*.62+(1-partsA)*s,y:y0+i*(s+(w>h?0:10))}));if(partsA<.02)return;
  for(const q of slots)drawPart(q.k,q.x,q.y,s,(part?.k===q.k||demo&&q.k==='brick'?.35:1)*partsA);
  if(part){const L=studs.spots;let n=0;const r=ink.getBoundingClientRect(),X=part.x-r.left,Y=part.y-r.top;for(const c of L){if(!studs.fits(c.g))continue;const x=c.u*w,y=(1-c.v)*h,d=Math.hypot(x-X,y-Y);if(d>150||n++>160)continue;g.globalAlpha=.95*(1-d/190);g.fillStyle='#ffe2a8';g.beginPath();g.arc(x,y,clamp(c.screenPitch*.14,1.4,4),0,7);g.fill()}g.globalAlpha=1;if(!part.pin)drawPart(part.k,X,Y,s*1.1,1);else if(part.k!=='brick')drawPart(part.k,X,Y-30,s,.8)}
  if(demo&&!demo.done&&studs.frame(demo.pin.g,demo.pin.i,m4)){const q=px(v2.set(0,.6,0).applyMatrix4(m4)),k=sm(.35,1.6,demo.t),x=mix(demo.x0,q.x,k),y=mix(demo.y0,q.y,k)-sin(k*pi)*46;drawPart('brick',x,y,s*mix(1.05,.62,k),1);g.globalAlpha=.8;g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(x+6,y+s*.34,13,0,7);g.stroke();g.globalAlpha=1}};
 const routes=[],jobs=[];let drag=null;
 const seize=t=>{if(tether.held===t)tether.drop();const o={pos:t.root.position.clone(),rot:t.root.quaternion.clone(),locked:t.locked};tether.retire(t);t.locked=false;t.assisted=t.flight=true;t.root.userData.slung=true;federal.move(t,'flight');return o};
 const free=t=>{t.disabled=t.flight=t.assisted=t.root.userData.slung=false;t.velocity.set(0,0,0);t.pressID=0};
 const hover=(t,p)=>{t.root.position.set(p.x,ground(p.x,p.z)+.7+(t.centered?t.halfY:0),p.z)};
 const accepts=(m,t)=>m==='press'?smasher.canPass(t)||t.flight:api.mutant.accept(t)||t.flight&&!t.anchored;
 const overWhat=(x,y)=>{const r=ink.getBoundingClientRect();let best=null,bd=1;const test=(k,p,m)=>{const q=px(p);if(!q.front)return;const R=Math.max(38,m*r.height/(camera.position.distanceTo(p)*2*Math.tan(camera.fov*pi/360))),d=Math.hypot(q.x-(x-r.left),q.y-(y-r.top))/R;if(d<bd){bd=d;best=k}};
  test('press',v2.set(-26.5,ground(-26.5,9)+1.4,9).clone(),3.2);for(const m of machines)if(!m.slung)test(m,m.root.position.clone().add(new V(0,1.6,0)),2.1);return best};
 const land=(t,R)=>{free(t);if(R.to==='press'&&smasher.pass(t,false)){beep(150,.09);return}
  if(R.to&&R.to!=='press'&&api.mutant.accept(t)&&api.mutant.mount('top',R.to,t)){beep(230,.09);return}
  const e=R.pts.at(-1);t.root.position.set(e.x,ground(e.x,e.z)+.25+(t.centered?t.halfY:0),e.z);tether.launch(t,R.kick?R.kick.clone():new V(0,.1,0));federal.move(t,'world')};
 const start=(t,e)=>{const r={t,o:seize(t),id:e.pointerId,pts:[t.root.position.clone()],ts:[0],t0:e.timeStamp,x:e.clientX,y:e.clientY,over:null};tether.cancel?.();const f=floorAt(e.clientX,e.clientY,r.o.pos.y);r.dx=f?clamp(r.o.pos.x-f.x,-4,4):0;r.dz=f?clamp(r.o.pos.z-f.z,-4,4):0;drag=r;hoverMove(e);beep(335,.07)};
 const hoverMove=e=>{const d=drag;d.x=e.clientX;d.y=e.clientY;d.over=overWhat(d.x,d.y-20);if(d.over&&!accepts(d.over,d.t))d.over=null;let p=floorAt(d.x,d.y,d.o.pos.y);if(!p)return;p.x+=d.dx;p.z+=d.dz;const a=d.pts[0],l=dist(a,p),M=34;if(l>M){p.x=a.x+(p.x-a.x)*M/l;p.z=a.z+(p.z-a.z)*M/l}
  p.x=clamp(p.x,-110,110);p.z=clamp(p.z,-146,90);const q=d.pts.at(-1),s=(e.timeStamp-d.t0)/1000;if(dist(p,q)>.12||s-d.ts.at(-1)>.1){d.pts.push(p);d.ts.push(s);if(d.pts.length>240){d.pts=d.pts.filter((_,i)=>i%2===0||i===d.pts.length-1);d.ts=d.ts.filter((_,i)=>i%2===0||i===d.ts.length-1)}}hover(d.t,p)};
 const stopDrag=(e,ok)=>{const d=drag;if(!d)return;drag=null;const n=d.pts.length,end=d.pts.at(-1);if(!ok||n<2||dist(d.pts[0],end)<1&&!d.over){free(d.t);d.t.root.position.copy(d.o.pos);d.t.root.quaternion.copy(d.o.rot);d.t.locked=d.o.locked;federal.move(d.t,'world');return}
  const T_=Math.max(.05,d.ts.at(-1));let k=n-1;while(k>0&&T_-d.ts[k]<.12)k--;const dt=Math.max(.05,T_-d.ts[k]),fling=end.clone().sub(d.pts[k]).setY(0),sp=fling.length()/dt;let kick=null;
  if(!d.over&&sp>13&&e.timeStamp/1000-(d.t0/1000+T_)<.09)kick=fling.normalize().multiplyScalar(clamp(sp*.6,6,19)/Math.sqrt(.6+.5*(d.t.mass||1))).setY(clamp(sp*.28,3.5,8));
  const R={from:d.pts[0].clone(),pts:d.pts.map(p=>p.clone()),ts:d.ts.slice(),secs:clamp(T_,.8,4),to:d.over,kick,wait:clock+2.5,born:clock,n:1};const old=routes.findIndex(q=>dist(q.from,R.from)<1.3);if(old>=0)routes.splice(old,1);routes.push(R);if(routes.length>8)routes.shift();d.t.rested=clock+3;land(d.t,R);
  if(routes.length===1&&R.born===clock&&!stopDrag.said){stopDrag.said=true;tell('The place remembers. Leave another thing there and it follows.',5)}sync()};
 const runRoutes=dt=>{if(tether.held&&!foot&&!animal()&&!keys.w&&!keys.s&&!running){const k=Math.exp(-dt*9);driver.v*=k;driver.side*=k} // parking brake: a held load must not push its own truck along
  for(const R of routes){if(clock<R.wait||jobs.some(j=>j.R===R)||drag)continue;for(const t of tether.bodies)if(loose(t)&&!t.held&&clock>(t.rested||0)&&dist(t.root.position,R.from)<1.25&&t.velocity.lengthSq()<.2){if(R.to==='press'&&!smasher.canPass(t))continue;seize(t);jobs.push({t,R,u:0});R.wait=clock+1.2;R.n++;break}}
  for(let i=jobs.length-1;i>=0;i--){const j=jobs[i],R=j.R;j.u=Math.min(1,j.u+dt/R.secs);const s=j.u*R.ts.at(-1);let k=1;while(k<R.ts.length-1&&R.ts[k]<s)k++;const a=R.pts[k-1],b=R.pts[k],f=clamp((s-R.ts[k-1])/Math.max(.001,R.ts[k]-R.ts[k-1]));hover(j.t,v.copy(a).lerp(b,f));if(j.u>=1){jobs.splice(i,1);j.t.rested=clock+3;land(j.t,R)}}};
 /* ---------- throwing what is rooted, alive or too big to carry by hand: pull back from it, see the arc ---------- */
 let aim=null;const aimDir=new V(),aimV=new V(),aimO=new V();
 const aimMove=e=>{const r=ink.getBoundingClientRect(),dx=e.clientX-aim.x,dy=aim.y-e.clientY,l=Math.hypot(dx,dy);aim.power=clamp((l-10)/170,.05,1);const R_=new V().setFromMatrixColumn(camera.matrixWorld,0).setY(0).normalize(),F=new V(R_.z,0,-R_.x);aimDir.copy(R_).multiplyScalar(dx/(l||1)).addScaledVector(F,dy/(l||1));aimDir.y=.03+aim.power*.34;aim.over=overWhat(e.clientX,e.clientY)};
