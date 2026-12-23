 /* ---------- boats are things you can be, too ---------- */
 let helm=null;const at=c=>shore.world(c.body.pos),boatAt=(x,y)=>{const r=ink.getBoundingClientRect();let b=null,bd=1;for(const c of D.crafts){const p=at(c).add(new V(0,1.6,0)),q=px(p);if(!q.front)continue;const R=Math.max(34,c.L*.3*r.height/(camera.position.distanceTo(p)*2*Math.tan(camera.fov*pi/360))),d=Math.hypot(q.x-(x-r.left),q.y-(y-r.top))/R;if(d<bd&&!machines.some(m=>m.ride===c&&(()=>{const k=px(m.root.position.clone().add(new V(0,1.6,0)));return Math.hypot(k.x-(x-r.left),k.y-(y-r.top))<R*.8})())){bd=d;b=c}}return b};
 const take=c=>{leave();if(tether.held)tether.setDown();foot=null;watch=null;helm=c;D.select(c);c.order=null;camPt=null;boatPt=null;sync()},leave=()=>{if(helm){D.active=null;D.ctl.steer=D.ctl.throttle=0;helm.order=null;helm=null;camPt=null}};
 const be=f=>()=>{setWhole(false);leave();f();sync()};
 /* ---------- your own machine: touch it and it does the likeliest thing; if there is nothing to do, a brick goes on where you touched ---------- */
 const label=id=>{const e=$(id);return e.hidden?'':e.textContent.trim()};
 const own=(x,y)=>{if(tether.held){if(api.mutant.canMount&&api.mutant.mount('top')!==false)return;tether.setDown();return}
  if(api.parts.canFit())return api.parts.fit();if(api.parts.lost(driver)){api.parts.repair(driver);const {x:a,z:b,yaw:c}=driver;resetRig(driver);Object.assign(driver,{x:a,z:b,yaw:c});return}
  if(driver===runner)return command();if(label('dockAction'))return $('dockAction').click();if(label('dockJob'))return $('dockJob').click();
  studs.set(true);studs.equip('brick');const pin=studs.target(x,y);if(pin&&studs.tap(x,y,pin))beep(620,.05);studs.set(false)};
 /* ---------- thumbs ---------- */
 const sticks_=new Map();let rest=null,touch=null,moved=0,drove=0;
 const armed=()=>isArm()&&driver!==runner&&!foot&&!animal()&&!helm;
 const setStick=s=>{const R=58,l=Math.hypot(s.dx,s.dy),k=l>R?R/l:1,x=s.dx*k/R,y=-s.dy*k/R,z=a=>abs(a)<.14?0:Math.sign(a)*(abs(a)-.14)/.86;const X=z(x),Y=z(y);s.X=X;s.Y=Y;
  if(s.kind==='drive'){if(helm){D.ctl.throttle=Y;D.ctl.steer=-X;return}running=false;keys.d=Math.max(0,X);keys.a=Math.max(0,-X);keys.w=Math.max(0,Y);keys.s=Math.max(0,-Y)}else{keys.e=Math.max(0,X);keys.q=Math.max(0,-X);keys.t=Math.max(0,Y);keys.g=Math.max(0,-Y)}};
 const freeStick=s=>{if(s.kind==='drive'){keys.w=keys.a=keys.s=keys.d=0;D.ctl.throttle=D.ctl.steer=0}else keys.q=keys.e=keys.t=keys.g=0};
 const hitThing=(x,y)=>{const r=ink.getBoundingClientRect(),X=x-r.left,Y=y-r.top;
  if(whole||namesA>.35)for(const L of labels)if(abs(X-L.x)<Math.max(26,L.w/2+6)&&abs(Y-L.y)<22)return{label:L};if(whole)return null;
  const h=tether.held;if(h){const q=px(tether.pin()||h.root.position);if(Math.hypot(q.x-X,q.y-Y)<58)return{t:h,held:true}}
  let b=null,bd=1;for(const t of near){const p=centre(t),q=px(p);if(!q.on)continue;const R=clamp((t.radius||.6)*r.height/(camera.position.distanceTo(p)*2*Math.tan(camera.fov*pi/360)),26,80),d=Math.hypot(q.x-X,q.y-Y)/R;if(d<bd){bd=d;b=t}}if(b)return{t:b};
  const c=boatAt(x,y);if(c)return{boat:c};const m=overWhat(x,y);if(m==='press')return{press:true};if(m)return{m};
  if(driver===digger&&!foot&&!animal()){const q=px(v2.copy(pile.position).setY(pile.position.y+.8));if(q.on&&Math.hypot(q.x-X,q.y-Y)<70)return{dirt:true}}
  if(api.donkey){const q=px(v2.copy(api.donkey.root.position).setY(api.donkey.root.position.y+.8));if(q.on&&Math.hypot(q.x-X,q.y-Y)<40)return{donkey:true}}return null};
 const eat=e=>{e.preventDefault();e.stopImmediatePropagation()};
 addEventListener('pointerdown',e=>{if(e.target!==view||studio.on||e.button)return;
  if(film){if(film.opening)skip();else endFilm();if(film){return eat(e)}}
  if(!heard){heard=true;if(!sound)toggleSound()}
  const w=innerWidth,h=innerHeight,h0=hitThing(e.clientX,e.clientY),low=e.clientY>h*.52;const r0=ink.getBoundingClientRect(),ps=!part&&partAt(e.clientX-r0.left,e.clientY-r0.top);if(ps){eat(e);view.setPointerCapture(e.pointerId);lift(ps.k,e);part.x0=e.clientX;part.y0=e.clientY;return}rest={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()};const st=!whole&&!h0?.held&&!h0?.label&&!(h0?.t)&&stackAt(e.clientX-r0.left,e.clientY-r0.top);if(st&&h0?.m!==undefined||st&&!h0){eat(e);view.setPointerCapture(e.pointerId);touch={...(h0||{}),st,id:e.pointerId,x:e.clientX,y:e.clientY};return}
  const pick_=h0&&(h0.label||h0.held||h0.t&&loose(h0.t)&&e.clientY<h*.74);
  if(!whole&&low&&!pick_){const kind=e.clientX<w*.5||!armed()?'drive':'arm';if(![...sticks_.values()].some(s=>s.kind===kind)){eat(e);view.setPointerCapture(e.pointerId);sticks_.set(e.pointerId,{kind,x:e.clientX,y:e.clientY,dx:0,dy:0,X:0,Y:0,hit:h0,at:e.timeStamp});return}}
  if(touch||fingers.size){return}if(!h0)return;eat(e);view.setPointerCapture(e.pointerId);touch={...h0,id:e.pointerId,x:e.clientX,y:e.clientY}},true);
 addEventListener('pointermove',e=>{if(rest?.id===e.pointerId&&Math.hypot(e.clientX-rest.x,e.clientY-rest.y)>9)rest=null;
  const s=sticks_.get(e.pointerId);if(s){eat(e);s.dx=e.clientX-s.x;s.dy=e.clientY-s.y;const l=Math.hypot(s.dx,s.dy);if(l>10){s.moved=true;namesT=0}if(l>96){s.x+=s.dx*(1-96/l);s.y+=s.dy*(1-96/l);s.dx=e.clientX-s.x;s.dy=e.clientY-s.y}if(s.moved)setStick(s);return}
  if(part?.id===e.pointerId){eat(e);return partMove(e)}
  if(!touch||touch.id!==e.pointerId)return;eat(e);if(touch.st&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>12){const {st,x,y}=touch;touch=null;const k=st.items.at(-1).gear?.type||'brick';studs.set(true);if(studs.pluck(x,y,{g:st.g,i:st.i})){part={k,id:e.pointerId,x,y,x0:x,y0:y,sx:x,sy:y,pin:null,still:clock,n:1,moved:true};partMove(e)}else studs.set(false);return}if(touch.st)return;if(drag)return hoverMove(e);if(aim)return aimMove(e);if(touch.dead||Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<12)return;const t=touch.t;
  if(whole||!t){orbit(e.clientX-(touch.lx??touch.x),e.clientY-(touch.ly??touch.y));touch.lx=e.clientX;touch.ly=e.clientY;touch.turning=true;return}
  if(loose(t)&&dist(me(),t.root.position)<26){namesT=0;return start(t,e)}
  if(!touch.held&&!grab(t)){touch.dead=true;return}touch.held=true;aim={x:touch.x,y:touch.y,power:.1};aimMove(e)},true);
 const act=(h,x,y)=>{if(!h)return;if(h.label)return h.label.run();if(h.donkey||h.t?.donkey||h.t?.name==='Donkey')return be(ride)();if(h.t){if(h.held){tether.setDown();return sync()}leanPick=null;return void grab(h.t)}
  if(h.boat)return h.boat===helm?(h.boat.rampGoal=h.boat.rampGoal>0?0:1):take(h.boat);if(h.dirt)return command();if(h.press)return smash();if(h.m){if(h.m===driver&&!foot&&!animal()&&!helm)return own(x,y);be(()=>pick(h.m.i))()}};
 const done=ok=>e=>{const held=rest?.id===e.pointerId?rest.shown:0;if(rest?.id===e.pointerId)rest=null;if(part?.id===e.pointerId){eat(e);partDone(ok);return}
  const s=sticks_.get(e.pointerId);if(s){eat(e);sticks_.delete(e.pointerId);freeStick(s);if(ok&&!s.moved&&!held&&e.timeStamp-s.at<900)act(s.hit,e.clientX,e.clientY);return}
  if(!touch||touch.id!==e.pointerId)return;const h=touch;touch=null;eat(e);if(drag){const t=drag.t,n=routes.length;stopDrag(e,ok);const R=routes.at(-1);if(routes.length&&R.born===clock){if(R.to==='press')watchPress=clock+6;else if(R.kick)follow(t)}return}
  if(aim){const a=aim,t=tether.held;aim=null;if(!ok||a.power<.1)return;if(a.over==='press'&&smasher.canPass(t)){shot.pass(null);watchPress=clock+6}else if(a.over&&a.over!==driver&&a.over!=='press'&&shot.pass(a.over)){}else{tether.aimed(a.power,aimDir);if(a.power>.3)follow(t)}sync();return}
  if(!ok||h.turning||h.dead||held)return;act(h,e.clientX,e.clientY)};
 addEventListener('pointerup',done(true),true);addEventListener('pointercancel',done(false),true);
 addEventListener('blur',()=>{for(const s of sticks_.values())freeStick(s);sticks_.clear();rest=touch=null});
 const smash=()=>{if(smasher.busy)return;if(!smasher.load)return tell('Drag something onto the smasher.');watchPress=clock+4;smasher.start();beep(90,.2)};
 /* ---------- pull back ---------- */
 let whole=false,sure=0;const setWhole=on=>{if(whole===on)return;whole=on;zoom=1;yaw=pitch=0;camPt=null;labels.length=0;};
 const place_=(x,z,a)=>()=>{const m=driver;Object.assign(m,{x,z,yaw:a,v:0,side:0,steer:0,angular:0,vy:0});m.alt=m.road=ground(x,z);if(m===runner)m.air=false;place(m.root,x,z,a);camPt=null};
 const places=[['The beach',3,136,place_(3,130,0)],['Smasher',-26,9,()=>api.parts.byPress?.()],['Scrap row',-3,-9,()=>api.parts.scrapyard(driver)],['Salvage lot',-10,20,()=>api.parts.scanLot()],['Garage',17,13,()=>api.parts.garageRun(driver)],['Animal park',0,37,()=>api.critter.enter('Donkey')],['Fire yard',20,58,()=>api.fire.enter()]];
 /* ---------- names: like a caption, never a box ---------- */
 let labels=[],namesA=0,namesT=0;const word=(s,x,y,a,on,size=16)=>{g.globalAlpha=a;g.font='500 '+size+"px Georgia,'Times New Roman',serif";g.textAlign='center';g.textBaseline='middle';g.lineWidth=4;g.strokeStyle='#000b';g.strokeText(s,x,y);g.fillStyle=on?'#ffc873':'#fffaf0';g.fillText(s,x,y);g.globalAlpha=1;return g.measureText(s).width};
 const lineOn=(pts,c,a,n=1)=>{g.globalAlpha=a;for(const [w,k] of[[6,'#0005'],[2.5,c]]){g.lineWidth=w;g.strokeStyle=k;g.beginPath();let on=false;for(let i=0;i<pts.length;i+=n){const p=pts[i],q=px(v2.set(p.x,p.flat===false?p.y:ground(p.x,p.z)+.08,p.z));if(!q.front){on=false;continue}on?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);on=true}g.stroke()}g.globalAlpha=1};
 const paint=dt=>{const w=ink.clientWidth,h=ink.clientHeight,dp=Math.min(2,devicePixelRatio||1);if(ink.width!==Math.round(w*dp)||ink.height!==Math.round(h*dp)){ink.width=Math.round(w*dp);ink.height=Math.round(h*dp)}g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,w,h);g.lineCap=g.lineJoin='round';labels=[];if(studio.on||film)return;
  const show=whole||!drag&&!aim&&(clock<namesT||rest?.shown);namesA=clamp(namesA+(show?dt*4:-dt*2));
  for(const s of sticks_.values()){if(!s.moved)continue;const l=Math.hypot(s.dx,s.dy),k=l>58?58/l:1;g.globalAlpha=.5;g.lineWidth=1.5;g.strokeStyle='#fff';g.beginPath();g.arc(s.x,s.y,58,0,7);g.stroke();g.globalAlpha=.75;g.fillStyle='#fff';g.beginPath();g.arc(s.x+s.dx*k,s.y+s.dy*k,15,0,7);g.fill();g.globalAlpha=1}
  for(const R of routes){const a=Math.max(clamp(2.2-(clock-R.born)),namesA*.8);if(a>.02)lineOn(R.pts,'#ffe2a8',a*.9,2)}
  if(drag)lineOn(drag.pts,'#ffe2a8',.95);
  paintParts(w,h,dt);if(aim&&tether.held){tether.forecast(aim.power,aimDir,aimO,aimV);const L=[];for(let i=0;i<44;i++){const s=i*.09,p=new V(aimO.x+aimV.x*s,aimO.y+aimV.y*s-4.9*s*s,aimO.z+aimV.z*s);p.flat=false;L.push(p);if(p.y<ground(p.x,p.z))break}lineOn(L,'#fff3d6',.9)}
  if(namesA<.02)return;
  const put=(s,p,run,hot)=>{const q=px(p);if(!q.front||q.x<-30||q.x>w+30||q.y<0||q.y>h)return;g.font="500 16px Georgia,serif";const tw=g.measureText(s).width;let x=clamp(q.x,tw/2+8,w-tw/2-8),y=clamp(q.y,26,h-(w>h?56:100));for(let n=0;n<6&&labels.some(L=>abs(L.x-x)<(L.w+tw)/2+6&&abs(L.y-y)<23);n++)y-=23;if(y<20)return;word(s,x,y,namesA,hot);labels.push({x,y,w:tw,run})};
  const up=(p,d)=>new V(p.x,p.y+d,p.z),mp=m=>up(m.root.position,2.7);
  for(const m of machines)put(['Wrecker','Garbage truck','Digger','Pickup'][m.i],mp(m),be(()=>pick(m.i)),m===driver&&!foot&&!animal()&&!helm);
  D.crafts.forEach((c,i)=>!c.sunk&&put('Boat '+(c.number||i+1),up(at(c),3.4),()=>{setWhole(false);take(c)},c===helm));
  if(api.donkey)put('Donkey',up(api.donkey.root.position,1.6),be(ride),animal());
  if(whole)for(const [n,x,z,f] of places)put(n,new V(x,ground(x,z)+1,z),be(f));
  else{if(partsA>.5)slots.forEach(q=>{const n={brick:'Brick',wings:'Wings',spring:'Spring'}[q.k];word(n,q.x-52,q.y,namesA)});if(smasher.load||tether.held)put('Smasher',new V(-26.5,ground(-26.5,9)+3.4,9),smash);let n=0;for(const t of near){if(n>6)break;n++;const p=centre(t);put(t.name||'Scrap',new V(p.x,p.y+(t.radius||.5)+.3,p.z),()=>grab(t))}}
  const row=[[foot?'Drive':'On foot',be(()=>{if(foot)pick(driver.i);else{watch=null;walk();foot.h+=pi}})],[whole?'Back':'See it all',()=>setWhole(!whole)],[sound?'Silence':'Sound',()=>{toggleSound();heard=true}],[butter.mode==='head'?'Lean + hands':butter.mode?'Stop camera':'Lean',()=>{const m=butter.mode;if(!m)butter.start('head');else if(m==='head')butter.start('both');else butter.stop();lean=0}],['Two players',()=>api.coop.open()],[sure>clock?'Sure?':'Again',()=>{if(sure>clock){sure=0;setWhole(false);leave();reset();opening()}else{sure=clock+3;namesT=clock+3}}]];
  g.font="500 16px Georgia,serif";const W_=row.map(o=>g.measureText(o[0]).width),two=W_.reduce((a,b)=>a+b+22,0)>w-12,rows=two?[[0,1,2],[3,4,5]]:[[0,1,2,3,4,5]];rows.forEach((R,j)=>{const tot=R.reduce((a,i)=>a+W_[i],0),gap=(w-tot)/(R.length+1);let x=gap;for(const i of R){const X=x+W_[i]/2,Y=h-(rows.length-1-j)*40-26;word(row[i][0],X,Y,namesA);labels.push({x:X,y:Y,w:W_[i]+14,run:row[i][1]});x+=W_[i]+gap}})};
 /* ---------- the film ---------- */
 let film=null,heard=false,watchPress=0,lastCut=-9;const P=new V(),L_=new V(),lp=new V();
 const roll_=shots=>{film={shots,i:-1,t:0,opening:false};next()},next=()=>{const f=film;f.i++;f.t=0;const s=f.shots[f.i];if(!s)return endFilm();s.start?.();f.fresh=true;document.body.classList.add('aFilm')};
 const endFilm=()=>{if(!film)return;const o=film.opening;film=null;document.body.classList.remove('aFilm');title.classList.remove('on');scrub=1;camPt=null;lastCut=clock;if(o){coach=0;coachT=clock+1.2}};
 const onBoat=(c,x,y,z)=>{const p=c.body.toWorld({x,y:c.deckY+y,z},v2);return new V(p.x,p.y+shore.Y0,p.z+shore.OZ)};
 let star=null;
 const opening=()=>{pick(1);const c=star=shore.boat({size:'wide',x:0,z:54,yaw:pi,name:'No. 1'});c.order={x:0};const aboard=c.aboard;c.aboard=()=>[...aboard(),...machines.filter(m=>m.ride===c)];shore.load(packer,c,-1.2);
  const b=shore.boat({size:'small',x:18,z:64,yaw:pi,name:'No. 2'});b.order={x:18};const ab=b.aboard;b.aboard=()=>[...ab(),...machines.filter(m=>m.ride===b)];shore.load(runner,b,0);runner.air=false;
  const d=shore.boat({size:'small',x:-19,z:70,yaw:pi,name:'No. 3'});d.order={x:-19};
  try{for(const [q,n] of[[c,3],[d,6]])for(let i=0;i<n;i++){const p=D.makePerson({});q.place(p,q===c?(i-1)*2.6+(i===1?3:0):(i%2?.7:-.7),q===c?5.6:-1.2+i*.9)}}catch(e){console.warn('crew',e)}
  for(let i=0;i<30;i++)shore.step(1/60);tell('',0);
  roll_([
   {d:4.6,start(){this.c=at(c);title.classList.add('on')},cam(t){const p=at(c);P.set(15-t*.5,shore.Y0+D.sea.level+1.5+t*.1,p.z-31+t*1.1);L_.set(p.x+1.5,p.y+1.2,p.z);return 34}},
   {d:3.8,start(){title.classList.remove('on')},cam(t){P.copy(onBoat(c,-4.3,1.25+t*.05,-6.6));L_.copy(onBoat(c,1.2,1.5,9));return 52}},
   {d:9,until:()=>c.body.pos.z<30,cam(t){const p=at(c);P.set(p.x+30-t*1.1,shore.Y0+7.5-t*.35,p.z+15-t*.6);L_.set(p.x-1,p.y+.8,p.z-5);return 36}},
   {d:15,least:2.4,until:()=>c.ramp>.97&&(this_.r=(this_.r||0)+1)>40,start(){this_.r=0},cam(t){const p=at(c);P.set(p.x+9.5-t*.2,ground(p.x+9,p.z-31)+1.15,p.z-31+t*.35);L_.set(p.x-.3,p.y+1.6,p.z-5);return 38}}]);film.opening=true};const this_={};
 const skip=()=>{for(let n=0;n<2400&&star&&star.ramp<.97;n++)shore.step(1/60);endFilm()};
 const follow=t=>{if(!t||clock-lastCut<5||film)return;const side=new V();roll_([{d:1.9,start(){scrub=.55;side.set(-(t.velocity?.z||0),0,t.velocity?.x||1).normalize();lp.copy(t.root.position)},cam(s){lp.lerp(t.root.position,.35);P.copy(lp).addScaledVector(side,6.5-s*.6);P.y=Math.max(ground(P.x,P.z)+.7,lp.y+.5);L_.copy(lp);return 40}}])};
 const pressShot=()=>roll_([{d:2.6,cam(t){P.set(-15.6-t*.35,ground(-16,10)+1.5,10.2);L_.set(-27.6,ground(-27,9)+1.35,9);return 34}}]);
 let boatPt=null,sway=0;
 const cam=dt=>{if(film){const s=film.shots[film.i];film.t+=dt;const fov=s.cam(film.t);sway+=dt;const k=P.distanceTo(L_)*.0016;P.x+=k*sin(sway*1.7);P.y+=k*sin(sway*2.3+1);P.y=Math.max(P.y,ground(P.x,P.z)+.25);
   camera.near=.1;camera.fov=fov*(camera.aspect<1?1.28:1);camera.updateProjectionMatrix();camera.position.copy(P);focus.copy(L_);camera.lookAt(focus);camera.rotateZ(.006*sin(sway*.9));if(film.t>=s.d||s.until?.()&&film.t>(s.least||0))next();return true}
  if(whole){const cx=yaw*-30,cz=78-pitch*60,W_=112*zoom,k=Math.tan(20*pi/180),H=Math.max(W_/2/(k*camera.aspect),118*zoom/k*(camera.aspect>1?.84:.5));camera.near=1;camera.fov=40;camera.updateProjectionMatrix();focus.set(cx,0,cz);camera.position.set(cx,H*.97,cz+H*.22);camera.lookAt(focus);return true}
  if(helm){const b=helm.body,p=at(helm),a=b.yaw+pi+yaw,R=(helm.L*1.15+4)*zoom,t=new V(p.x+sin(a)*R,p.y+R*(.42+pitch*.6),p.z+cos(a)*R);boatPt?boatPt.lerp(t,1-Math.exp(-dt*3)):boatPt=t;camera.near=.15;camera.fov=46;camera.updateProjectionMatrix();camera.position.copy(boatPt);camera.position.y=Math.max(camera.position.y,shore.Y0+.9,ground(camera.position.x,camera.position.z)+.6);focus.set(p.x+sin(b.yaw)*4,p.y+1.2,p.z+cos(b.yaw)*4);camera.lookAt(focus);return true}
  return false};
 let lead=0;const breathe=dt=>{lead+=(((tether.held||driver.v<-.4)?0:sm(.8,5,driver.v))-lead)*Math.min(1,dt*1.1);sway+=dt;const k=clamp(camera.position.distanceTo(focus),2,30)*.0011,s=.6+Math.min(1.6,abs(driver.v)*.12);camera.translateX(k*s*sin(sway*1.3));camera.translateY(k*s*sin(sway*1.9+2));camera.rotateZ(.0022*s*sin(sway*.8));camera.updateMatrixWorld()};
 /* ---------- a few captions, once each ---------- */
 let coach=9,coachT=0,startAt=null;const coaching=()=>{if(clock<coachT||film||whole||clock<toldT)return;if(coach===0){startAt??={x:driver.x,z:driver.z};if(length(driver.x-startAt.x,driver.z-startAt.z)>7||driver!==packer){coach=.5;coachT=clock+2}else{told='Left thumb drives. Take her ashore.';toldT=clock+.3}}else if(coach===.5){if(partsA>.9&&!near.some(q=>q===tether.held)){if(!built&&showBuild())tell('These are your parts. Drag one onto a stud, on anything.',5);coach=.7;coachT=clock+9}}else if(coach===.7){if(partsA>.9){tell(built>1?'Hold still to stack. Drag a brick off to take it back.':'Wings fly. Springs bounce. Bricks take the hit.',5);coach=1;coachT=clock+9}}else if(coach===1){tell('Touch a thing to take hold of it. Drag it where you want it.',5);coach=2;coachT=clock+16}else if(coach===2){tell('Drop junk on your truck and it stays there, as armor.',5);coach=3;coachT=clock+16}else if(coach===3){tell('Hold still, and everything tells you its name.',5);coach=9}};
 let tick=0,wasBusy=false,noteWas='';const frame=dt=>{tick++;if(clock>nearAt||clock<nearAt-1){nearAt=clock+.12;look();coaching();
   const s=clock<toldT&&!film&&namesA<.1?told:'';if(s&&say.textContent!==s)say.textContent=s;say.classList.toggle('on',!!s);const n=$('note').textContent;if(n!==noteWas){noteWas=n;if(/camera|track|model/i.test(n))tell(n,4)}}
  partStep();demoStep(dt);if(rest&&!film&&!drag&&!aim&&!rest.shown&&performance.now()-rest.at>480){const s=sticks_.get(rest.id);if(!s?.moved){rest.shown=true;namesT=clock+3.2;pulse_()}}if(rest?.shown)namesT=clock+3.2;
  if(clock<watchPress&&!smasher.busy&&smasher.count&&smasher.load){smasher.start();beep(90,.2)}
  if(smasher.busy&&!wasBusy&&(clock<watchPress||dist(me(),{x:-26,z:9})<26&&clock-lastCut>4)&&!film&&!sticks_.size)pressShot();wasBusy=smasher.busy;
  if(!whole&&!film&&zoom>2.6)setWhole(true);
  /* the light: on what a touch would take, or on where a dragged thing would go */
  let p=null,k=1.25;const over=(drag||aim)?.over;if(over)p=over==='press'?v2.set(-26.5,ground(-26.5,9)+3,9):v2.copy(over.root.position).setY(over.root.position.y+3.6),k=2.6;else if(!film&&!whole&&!helm&&!foot&&!animal()&&!tether.held&&!drag){const t=target();if(t){p=centre(t);v2.y+=(t.radius||.5)+1.1}}
  const goal=p?k*(.85+.15*sin(clock*3.2)):0;glow.intensity+=(goal-glow.intensity)*Math.min(1,dt*7);if(p)glow.position.lerp(v2,glow.intensity<.15?1:Math.min(1,dt*12));paint(dt||.016)};
 const pulse_=()=>{if(navigator.userActivation?.hasBeenActive&&window.top===window)navigator.vibrate?.(8)};
 const FOG=scene.fog.density,fit=()=>{tether.guides(false);scene.fog.density=whole?.0004:FOG};
 const q0=new URLSearchParams(location.search);const quietStart=['yard','room','join','coop','rig','park','garage','practice','fine','bench','scans','scrap','press','fire','walk','animal','ride','studs','lastwheel','leonidas','cerebro','make'].some(k=>q0.has(k));
 setTimeout(()=>{resize();if(!quietStart)opening();else{coach=.5;coachT=clock+1}},30);
 return {frame,cam,breathe,fit,step:runRoutes,head(x){lean=clamp(x,-.6,.6)},reset(){routes.length=jobs.length=0;drag=aim=part=demo=null;helm=null},setWhole,opening,skip,endFilm,follow,pressShot,get lead(){return lead},get film(){return film},get helm(){return helm},get whole(){return whole},get near(){return near},get routes(){return routes},get labels(){return labels},px,take,get part(){return part},get slots(){return slots},get built(){return built},showBuild,get told(){return say.classList.contains('on')?say.textContent:''},get star(){return star},sent(){watchPress=clock+6}}
})();
