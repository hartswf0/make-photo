 /* what only decorates or teaches must never be able to stop the game */
 let safeN=0;const safe_=f=>{try{f()}catch(e){if(safeN++<5)console.warn('aside',e)}};
 /* ---------- boats are things you can be, too ---------- */
 let helm=null;const at=c=>shore.world(c.body.pos),boatAt=(x,y)=>{const r=ink.getBoundingClientRect();let b=null,bd=1;for(const c of D.crafts){const p=at(c).add(new V(0,1.6,0)),q=px(p);if(!q.front)continue;const R=Math.max(34,c.L*.3*r.height/(camera.position.distanceTo(p)*2*Math.tan(camera.fov*pi/360))),d=Math.hypot(q.x-(x-r.left),q.y-(y-r.top))/R;if(d<bd&&!machines.some(m=>m.ride===c&&(()=>{const k=px(m.root.position.clone().add(new V(0,1.6,0)));return Math.hypot(k.x-(x-r.left),k.y-(y-r.top))<R*.8})())){bd=d;b=c}}return b};
 const take=c=>{if(mp.taken(c))return busy_(mp.taken(c));setWhole(false);leave();if(tether.held)tether.setDown();foot=null;watch=null;helm=c;D.select(c);c.order=null;camPt=null;boatPt=null;sync()},leave=()=>{unsoul();if(helm){D.active=null;D.ctl.steer=D.ctl.throttle=0;helm.order=null;helm=null;camPt=null}};
 const be=f=>()=>{setWhole(false);leave();f();sync()};
 /* ---------- your own machine: touch it and it does the likeliest thing; if there is nothing to do, a brick goes on where you touched ---------- */
 const label=id=>{const e=$(id);return e.hidden?'':e.textContent.trim()};
 const own=(x,y)=>{if(tapIt({m:driver}))return;if(tether.held){if(api.mutant.canMount&&api.mutant.mount('top')!==false)return;tether.setDown();return}
  if(api.parts.canFit())return api.parts.fit();if(api.parts.lost(driver)){api.parts.repair(driver);const {x:a,z:b,yaw:c}=driver;resetRig(driver);Object.assign(driver,{x:a,z:b,yaw:c});return}
  if(driver===runner)return command();if(label('dockAction'))return $('dockAction').click();if(label('dockJob'))return $('dockJob').click();
  studs.set(true);studs.equip('brick');studs.kind=SHAPES[shape];const pin=studs.target(x,y);if(pin&&studs.tap(x,y,pin))beep(620,.05);studs.set(false);studs.kind=null};
 /* ---------- thumbs ---------- */
 const sticks_=new Map();let rest=null,touch=null,moved=0,drove=0;
 const armed=()=>soul||isArm()&&driver!==runner&&!foot&&!animal()&&!helm;
 const setStick=s=>{const R=58,l=Math.hypot(s.dx,s.dy),k=l>R?R/l:1,x=s.dx*k/R,y=-s.dy*k/R,z=a=>abs(a)<.14?0:Math.sign(a)*(abs(a)-.14)/.86;const X=z(x),Y=z(y);s.X=X;s.Y=Y;if(soul){if(s.kind==='arm'&&(aboard||view_===6&&!roll_y)){yaw-=(s.dx-(s.ox||0))*.007;pitch=clamp(pitch+(s.dy-(s.oy||0))*.004,-.5,1);s.ox=s.dx;s.oy=s.dy;return}if(s.kind==='arm'){soul.cy-=(s.dx-(s.ox||0))*.007;pitch=clamp(pitch+(s.dy-(s.oy||0))*.004,-.5,1);s.ox=s.dx;s.oy=s.dy}return}
  if(s.kind==='drive'){if(helm){D.ctl.throttle=Y;D.ctl.steer=-X;return}running=false;keys.d=Math.max(0,X);keys.a=Math.max(0,-X);keys.w=Math.max(0,Y);keys.s=Math.max(0,-Y)}else{keys.e=Math.max(0,X);keys.q=Math.max(0,-X);keys.t=Math.max(0,Y);keys.g=Math.max(0,-Y)}};
 const freeStick=s=>{if(soul){if(s.kind==='arm'&&s.limp)limp(false);return}if(s.kind==='drive'){keys.w=keys.a=keys.s=keys.d=0;D.ctl.throttle=D.ctl.steer=0}else keys.q=keys.e=keys.t=keys.g=0};
 const hitThing=(x,y)=>{const r=ink.getBoundingClientRect(),X=x-r.left,Y=y-r.top;
  if(whole||namesA>.35)for(const L of labels)if(abs(X-L.x)<Math.max(26,L.w/2+6)&&abs(Y-L.y)<22)return{label:L};if(whole)return null;
  const h=tether.held;if(h){const q=px(tether.pin()||h.root.position);if(Math.hypot(q.x-X,q.y-Y)<58)return{t:h,held:true}}
  let b=null,bd=1;for(const t of near){const p=centre(t),q=px(p);if(!q.on)continue;const R=clamp((t.radius||.6)*r.height/(camera.position.distanceTo(p)*2*Math.tan(camera.fov*pi/360)),26,80),d=Math.hypot(q.x-X,q.y-Y)/R;if(d<bd){bd=d;b=t}}if(b)return{t:b};{const xx=!hold&&(XMAS.tapAt(X,Y)||CRANE.tapAt(X,Y));if(xx)return xx}const pp=personAt(X,Y);if(pp)return{p:pp};{const bm=!hold&&!bench&&!war&&bioAt(X,Y);if(bm)return bm}{const xm=!hold&&!bench&&TOYS.mobAt(X,Y);if(xm)return{ex:xm}}
  const c=boatAt(x,y);if(c)return{boat:c};const m=overWhat(x,y);if(m==='press')return{press:true};if(m)return m.kind==='animal'?{t:m}:{m};
  if(driver===digger&&!foot&&!animal()){const q=px(v2.copy(pile.position).setY(pile.position.y+.8));if(q.on&&Math.hypot(q.x-X,q.y-Y)<70)return{dirt:true}}
  if(api.donkey){const q=px(v2.copy(api.donkey.root.position).setY(api.donkey.root.position.y+.8));if(q.on&&Math.hypot(q.x-X,q.y-Y)<40)return{donkey:true}}return null};
 const eat=e=>{e.preventDefault();e.stopImmediatePropagation()};
 // Direct manipulation gets first refusal on the play surface.
 for(const event of ['pointermove','pointerup','pointercancel','lostpointercapture'])
  addEventListener(event,e=>{if(api.pasture?.pointer(e))eat(e)},true);
 addEventListener('pointerdown',e=>{if(e.target!==view||studio.on||e.button)return;
  if(film){if(TEASER.tap()){if(!heard){heard=true;if(!sound)toggleSound()}return eat(e)}const x_=film.xmas;if(film.opening)skip();else endFilm();if(film||x_){return eat(e)}}
  if(!heard){heard=true;if(!sound)toggleSound()}
  {const r=ink.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;if(mp.card&&mp.cardAt(X,Y)){eat(e);mp.cardDown(e);return}const k=mp.markAt(X,Y);if(k&&!hold){eat(e);mp.go2(k.P);return}if(!hold){const b=keysB.filter(b=>b.big||b.all).reverse().find(b=>b.all?abs(X-b.x)<b.rx&&abs(Y-b.y)<b.r:Math.hypot(X-b.x,Y-b.y)<b.r)||keyAt(X,Y);if(b){eat(e);b.grip?gripDown(e,b):b.run();return}if(choosing||war?.over!=null){eat(e);return}if(!hold&&!part&&LEARN.take(X,Y)){eat(e);return}if(!hold&&!part&&EASE.down(e,X,Y)){eat(e);view.setPointerCapture(e.pointerId);return}}if(LEARN.calm&&!hold&&!part){eat(e);if(LEARN.at!==3||!SHOP.down(e))EASE.mark(e);return}if(!lensAt(X,Y)&&api.pasture?.pointer(e)){eat(e);return}EASE.halt();if(SPACE.down(e)){eat(e);return}if(!bench&&armDown(e)||SHOP.down(e)){eat(e);return}if(!hold&&!bench&&lensAt(X,Y)){eat(e);setView(nextView(1));return}}
  const w=innerWidth,h=innerHeight,h0=hitThing(e.clientX,e.clientY),low=e.clientY>h*.52;const r0=ink.getBoundingClientRect(),ps=!part&&partAt(e.clientX-r0.left,e.clientY-r0.top);if(ps){eat(e);view.setPointerCapture(e.pointerId);if(ps.k==='tool')lift('tool',e);else shelf={k:ps.k,id:e.pointerId,x:e.clientX,y:e.clientY,r0:roll,ly:e.clientY,lt:performance.now()};return}if(hold){eat(e);turnHeld();return}const ws=!part&&whoAtPt(e.clientX-r0.left,e.clientY-r0.top);if(ws){eat(e);view.setPointerCapture(e.pointerId);touch={who:ws,dead:true,id:e.pointerId,x:e.clientX,y:e.clientY};return}const pc=!whole&&!part&&!touch&&clouds.length&&!(e.clientY>h*.62&&e.clientX<w*(clouds.some(c=>!c.kept)?.26:.5))&&!h0?.held&&pieceAt(e.clientX-r0.left,e.clientY-r0.top);if(pc){eat(e);view.setPointerCapture(e.pointerId);touch={pc,id:e.pointerId,x:e.clientX,y:e.clientY};return}const stickz=e.clientY>h*.6&&(e.clientX<w*.42||armed()&&e.clientY>h*.74),live_=h0&&(h0.p||h0.donkey||h0.t?.kind==='animal'||h0.held||h0.label||h0.boat),gi=(!war||bench)&&!whole&&!part&&!touch&&!live_&&!stickz&&(G_=>bench&&!G_?.it?null:G_)(pullAt(e.clientX,e.clientY));if(gi&&(gi.it||gi.P||gi.wk||gi.m&&missing(gi.m).length)){eat(e);view.setPointerCapture(e.pointerId);touch={...(h0||{}),gi,id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()};rest={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()};return}rest={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()};const st=!whole&&!h0?.held&&!h0?.label&&!(h0?.t)&&stackAt(e.clientX-r0.left,e.clientY-r0.top);if(st&&h0?.m!==undefined||st&&!h0){eat(e);view.setPointerCapture(e.pointerId);touch={...(h0||{}),st,id:e.pointerId,x:e.clientX,y:e.clientY};return}
  const pick_=(!war||bench)&&h0&&(h0.label||h0.held||h0.t&&loose(h0.t)&&e.clientY<h*.74||(h0.t?.kind==='animal'||h0.p||h0.donkey||h0.ex||h0.bio)&&!soul&&!(e.clientX<w*.4&&e.clientY>h*.7));
  if(!whole&&low&&!pick_&&(!bench||e.clientX<w*.5&&e.clientY>h*.62)){const kind=bench||e.clientX<w*.5||!armed()?'drive':'arm';if(![...sticks_.values()].some(s=>s.kind===kind)){eat(e);view.setPointerCapture(e.pointerId);sticks_.set(e.pointerId,{kind,x:e.clientX,y:e.clientY,dx:0,dy:0,X:0,Y:0,hit:h0,t0:performance.now(),at:e.timeStamp});return}}
  if(touch||fingers.size){return}if(!h0||war&&!bench){if(!whole){eat(e);EASE.mark(e);SPACE.look(e);return}return}eat(e);view.setPointerCapture(e.pointerId);touch={...h0,id:e.pointerId,x:e.clientX,y:e.clientY}},true);
 addEventListener('pointermove',e=>{if(SPACE.move(e)||SHOP.move(e)||armDrag(e)){eat(e);return}if(rest?.id===e.pointerId&&Math.hypot(e.clientX-rest.x,e.clientY-rest.y)>9)rest=null;
  const s=sticks_.get(e.pointerId);if(s){eat(e);s.dx=(e.clientX-s.x)*(s.m||1);s.dy=(e.clientY-s.y)*(s.m||1);const l=Math.hypot(s.dx,s.dy);if(l>10){s.moved=true;namesT=0}if(l>96&&!s.fixed){s.x+=s.dx*(1-96/l);s.y+=s.dy*(1-96/l);s.dx=e.clientX-s.x;s.dy=e.clientY-s.y}if(s.moved)setStick(s);return}
  if(shelf?.id===e.pointerId){eat(e);const s=shelf,dx=s.x-e.clientX,dy=e.clientY-s.y,wide=innerWidth>innerHeight,gap=wide?Math.min(56,innerHeight*.1+14):69;if(!s.rolling&&abs(dy)>12&&abs(dy)>dx*1.5)s.rolling=true;if(s.rolling&&dx<54){roll=s.r0-dy/gap;const t=performance.now();rollV=-(e.clientY-s.ly)/gap/Math.max(.008,(t-s.lt)/1000)*.6;s.ly=e.clientY;s.lt=t;return}if(dx>16||Math.hypot(dx,dy)>26){shelf=null;rollV=0;take_(s.k,e)}return}
  if(TOYS.carry?.id===e.pointerId){eat(e);return TOYS.carryMove(e)}
  if(hold?.id===e.pointerId){eat(e);return holdMove(e)}
  if(hand?.id===e.pointerId){eat(e);return handMove(e)}
  if(part?.id===e.pointerId){eat(e);return partMove(e)}
  if(!touch||touch.id!==e.pointerId)return;eat(e);if(touch.who)return;if(touch.gi){if(Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>11){const G=touch.gi;/* a quick swipe across your own truck looks round; it takes a moment's hold to pull a part off */if(G.P&&!bench&&performance.now()-(touch.at||0)<190){touch={id:touch.id,x:touch.x,y:touch.y,turning:true};return}const it=G.it||G.P&&takeOff_(G.P)||G.wk&&WORKS.bit(G.wk);if(!it){if(G.m){touch={...touch,gi:null,t:null};return}}else{touch=null;namesT=0;holdUp(it,e,G.P?'home':'yard');holdMove(e)}}return}if(touch.pc){if(Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>10&&touch.pc.P.mode!==4&&!touch.pc.C.shut){const pc=touch.pc;touch=null;weaveUp(e,pc);partMove(e)}return}if(touch.st&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>12){const {st,x,y}=touch;touch=null;const top_=st.items.at(-1),k=top_.gear?.type||(top_.kind?'piece':'brick');studs.set(true);if(studs.pluck(x,y,{g:st.g,i:st.i})){part={k,id:e.pointerId,x,y,x0:x,y0:y,sx:x,sy:y,pin:null,still:clock,n:1,moved:true};partMove(e)}else studs.set(false);return}if(touch.st)return;if(drag)return hoverMove(e);if(aim)return aimMove(e);if(touch.dead||Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<12)return;const t=touch.t;
  if(touch.ex){if(TOYS.pass<10)return;const m=touch.ex;touch=null;namesT=0;TOYS.carryUp(m,e);return}const liv=!whole&&!bench&&!touch.held&&(touch.p||(t?.kind==='animal'?t:touch.donkey?herd.targets().find(q=>q.donkey):null));if(liv&&dist(me(),posOf(liv))<30){touch=null;namesT=0;handUp(liv,e);return}
  if(whole||!t){orbit(e.clientX-(touch.lx??touch.x),e.clientY-(touch.ly??touch.y));touch.lx=e.clientX;touch.ly=e.clientY;touch.turning=true;return}
  if(loose(t)&&dist(me(),t.root.position)<26){namesT=0;return start(t,e)}
  if(!touch.held&&!grab(t)){touch.dead=true;return}touch.held=true;aim={x:touch.x,y:touch.y,power:.1};aimMove(e)},true);
 const act=(h,x,y)=>{if(!h||bench&&!h.who&&!h.label)return;if(h.ex)return TOYS.castClick(h.ex);if(h.bio)return bioTap(h);if(h.label)return h.label.run();if(h.who)return h.who.run();if(h.pc)return h.pc.C.kept?null:shut(h.pc.C);/* who you are only changes at the left edge: a touch out there walks you over, it never swaps you by surprise */if((h.p||h.donkey||h.t?.kind==='animal'&&!h.held)&&EASE.tap(x,y))return;if(h.p)return beP(h.p);if(h.donkey)return beA(herd.targets().find(q=>q.donkey));if(h.t?.kind==='animal'&&!h.held)return beA(h.t);if(soul&&h.t)return takeUp(h.t);if(h.t){if(h.held){tether.setDown();return sync()}leanPick=null;return void grab(h.t)}
  if(h.boat)return h.boat===helm?(h.boat.rampGoal=h.boat.rampGoal>0?0:1):take(h.boat);if(h.dirt)return command();if(h.press)return smash();if(h.m){if(h.m===driver&&!foot&&!animal()&&!helm&&!soul)return own(x,y);be(()=>pick(h.m.i))()}};
 const done=ok=>e=>{EASE.lift(e,ok);if(SPACE.up(e)||SHOP.up(e)||armLift(e)){eat(e);return}const held=rest?.id===e.pointerId?rest.shown:0;if(rest?.id===e.pointerId)rest=null;if(shelf?.id===e.pointerId){eat(e);shelf=null;return}if(TOYS.carry?.id===e.pointerId){eat(e);TOYS.carryDone();return}if(hold?.id===e.pointerId){eat(e);holdDone(ok);return}if(hand?.id===e.pointerId){eat(e);handDone(ok);return}if(part?.id===e.pointerId){eat(e);partDone(ok);return}
  const s=sticks_.get(e.pointerId);if(s){eat(e);sticks_.delete(e.pointerId);freeStick(s);if(soul&&s.kind==='arm'){if(ok&&!s.moved&&!s.limp)!roll_y&&!nearWheel()&&!(myArm()&&(myArm().arm?.load||armMark.o))&&s.hit&&(s.hit.t||s.hit.m||s.hit.p||s.hit.boat)&&!(s.hit.t&&s.hit.t.kind!=='animal'&&!loose(s.hit.t))?act(s.hit,e.clientX,e.clientY):e.timeStamp-s.at<450&&((myArm()?false:EASE.tap(e.clientX,e.clientY))||jump());return}if(ok&&!soul&&!helm&&!s.moved&&!held&&myArm()&&(myArm().arm?.load||armMark.o)&&e.clientX>innerWidth*.5&&armTap())return;if(ok&&!soul&&!helm&&!s.moved&&!held&&canJump(driver)&&(e.clientY>innerHeight*.66||driver.hop?.y>.1||!s.hit?.p&&!s.hit?.t)&&e.clientX>innerWidth*.5&&e.timeStamp-s.at<900){leapM(driver);return}if(ok&&!s.moved&&!held&&e.timeStamp-s.at<900)s.hit?act(s.hit,e.clientX,e.clientY):EASE.tap(e.clientX,e.clientY);return}
  if(!touch||touch.id!==e.pointerId)return;const h=touch;touch=null;eat(e);if(h.gi?.wk&&ok&&soul&&!held&&Math.hypot(e.clientX-h.x,e.clientY-h.y)<11){EASE.tap(e.clientX,e.clientY)||jump();return}if(h.gi&&ok&&!held&&(soul&&!roll_y&&rollable(h.gi.it)&&nearWheel()&&getOn(h.gi.it)||tapIt(h.gi)))return;if(ok&&!bench&&!drag&&!aim&&!soul&&!helm&&!foot&&!h.who&&!h.turning&&!held&&canJump(driver)&&e.clientX>innerWidth*.5&&(e.clientY>innerHeight*.66||driver.hop?.y>.1)){leapM(driver);return}if(drag){const t=drag.t,n=routes.length;stopDrag(e,ok);const R=routes.at(-1);if(routes.length&&R.born===clock){if(R.to==='press')watchPress=clock+6;else if(R.kick)follow(t)}return}
  if(aim){const a=aim,t=tether.held;aim=null;if(!ok||a.power<.1)return;if(a.over==='press'&&smasher.canPass(t)){shot.pass(null);watchPress=clock+6}else if(a.over&&a.over!==driver&&a.over!=='press'&&shot.pass(a.over)){}else{tether.aimed(a.power,aimDir);if(a.power>.3)follow(t)}sync();return}
  if(h.who||h.pc){if(ok)act(h);return}if(!ok||h.turning||h.dead||held)return;act(h,e.clientX,e.clientY)};
 addEventListener('pointerup',done(true),true);addEventListener('pointercancel',done(false),true);
 addEventListener('blur',()=>{if(part){part=part.pc?(part.pc.P.mode===1&&(part.pc.P.mode=2),null):null;studs.set(false);studs.kind=null}for(const s of sticks_.values())freeStick(s);sticks_.clear();rest=touch=null});
 const smash=()=>{if(smasher.busy)return;if(!smasher.load)return tell('Drag something onto the smasher.');watchPress=clock+4;smasher.start();beep(90,.2)};
 /* ---------- pull back ---------- */
 let whole=false,sure=0;const setWhole=on=>{if(whole===on)return;whole=on;zoom=1;yaw=pitch=0;camPt=null;labels.length=0;};
 const place_=(x,z,a)=>()=>{const m=driver;Object.assign(m,{x,z,yaw:a,v:0,side:0,steer:0,angular:0,vy:0});m.alt=m.road=ground(x,z);if(m===runner)m.air=false;place(m.root,x,z,a);camPt=null};
 const places=[['Builder’s garage',-28,.3,()=>goIn()],['The beach',3,136,place_(3,130,0)],['Smasher',-26,9,()=>api.parts.byPress?.()],['Scrap row',-3,-9,()=>api.parts.scrapyard(driver)],['Salvage lot',-10,20,()=>api.parts.scanLot()],['Garage',17,13,()=>api.parts.garageRun(driver)],['Animal park',0,37,()=>api.critter.enter('Donkey')],['The saloon',82,42,place_(82,44,pi)],['Fire yard',20,58,()=>api.fire.enter()]];
 /* ---------- names: like a caption, never a box ---------- */
 let labels=[],namesA=0,namesT=0;const word=(s,x,y,a,on,size=16)=>{g.globalAlpha=a;g.font='500 '+size+"px Georgia,'Times New Roman',serif";g.textAlign='center';g.textBaseline='middle';g.lineWidth=4;g.strokeStyle='#000b';g.strokeText(s,x,y);g.fillStyle=on?'#ffc873':'#fffaf0';g.fillText(s,x,y);g.globalAlpha=1;return g.measureText(s).width};
 const lineOn=(pts,c,a,n=1)=>{g.globalAlpha=a;for(const [w,k] of[[6,'#0005'],[2.5,c]]){g.lineWidth=w;g.strokeStyle=k;g.beginPath();let on=false;for(let i=0;i<pts.length;i+=n){const p=pts[i],q=px(v2.set(p.x,p.flat===false?p.y:ground(p.x,p.z)+.08,p.z));if(!q.front){on=false;continue}on?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);on=true}g.stroke()}g.globalAlpha=1};
 const paint=dt=>{const w=ink.clientWidth,h=ink.clientHeight,dp=Math.min(2,devicePixelRatio||1);if(ink.width!==Math.round(w*dp)||ink.height!==Math.round(h*dp)){ink.width=Math.round(w*dp);ink.height=Math.round(h*dp)}g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,w,h);g.lineCap=g.lineJoin='round';labels=[];if(studio.on||film)return;
  const show=whole;namesA=clamp(namesA+(show?dt*4:-dt*2));
  for(const s of sticks_.values()){if(!s.moved||s.auto||s.fixed)continue;const l=Math.hypot(s.dx,s.dy),k=l>58?58/l:1;g.globalAlpha=.5;g.lineWidth=1.5;g.strokeStyle='#fff';g.beginPath();g.arc(s.x,s.y,58,0,7);g.stroke();g.globalAlpha=.75;g.fillStyle='#fff';g.beginPath();g.arc(s.x+s.dx*k,s.y+s.dy*k,15,0,7);g.fill();g.globalAlpha=1}
  for(const R of routes){const a=Math.max(clamp(2.2-(clock-R.born)),namesA*.8);if(a>.02)lineOn(R.pts,'#ffe2a8',a*.9,2)}
  if(drag)lineOn(drag.pts,'#ffe2a8',.95);
  paintParts(w,h,dt);word_();rings(w,h);mp.draw(w,h);lens(w);benchPaint(w,h);if(!film)mp.mark(w);SPACE.paint();WIDE.paint(w,h);warPaint(w,h);TOYS.castPaint(w,h,dt);swimPaint(w,h,dt);PAINT.paint(w,h);CRANE.paint(w,h);GAMES.paint(w,h);EASE.paint(w,h,dt);api.pasture?.preview(w,h);if(!TEASER.on)mp.tag(w,h);safe_(()=>LEARN.paint(w,h));safe_(()=>SIGN.paint(w,h,dt));breakPaint(w,h);if(!part&&!hand)for(const C of clouds)if(!C.kept&&!C.shut&&C.t>1.4){const by={};for(const P of C.L)if(P.set&&P.mode===0)(by[P.set]??=[]).push(P);const at_=[];for(const k in by){v2.set(0,0,0);let hi=-1e9;for(const P of by[k]){v2.add(P.p);hi=Math.max(hi,P.p.y+P.d*.4)}v2.multiplyScalar(1/by[k].length).setY(hi+.05);const q=px(v2);if(q.on){let y=Math.max(24,q.y);for(let n=0;n<4;n++)for(const [a,b] of at_)if(abs(a-q.x)<58&&abs(b-y)<21)y=b+22;at_.push([q.x,y]);word(cap1(k),clamp(q.x,40,w-40),y,clamp((C.t-1.4)*2),true,17)}}}if(hand?.over)word(isM(hand.over)?'Drive':'Ride',hand.x-ink.getBoundingClientRect().left,Math.max(30,hand.y-52-ink.getBoundingClientRect().top),1,true,20);if(aim&&tether.held){tether.forecast(aim.power,aimDir,aimO,aimV);const L=[];for(let i=0;i<44;i++){const s=i*.09,p=new V(aimO.x+aimV.x*s,aimO.y+aimV.y*s-4.9*s*s,aimO.z+aimV.z*s);p.flat=false;L.push(p);if(p.y<ground(p.x,p.z))break}lineOn(L,'#fff3d6',.9)}
  if(namesA<.02)return;
  const put=(s,p,run,hot)=>{const q=px(p);if(!q.front||q.x<-30||q.x>w+30||q.y<0||q.y>h)return;g.font="500 16px Georgia,serif";const tw=g.measureText(s).width;let x=clamp(q.x,tw/2+8,w-tw/2-8),y=clamp(q.y,26,h-(w>h?56:100));for(let n=0;n<6&&labels.some(L=>abs(L.x-x)<(L.w+tw)/2+6&&abs(L.y-y)<23);n++)y-=23;if(y<20)return;word(s,x,y,namesA,hot);labels.push({x,y,w:tw,run})};
  const up=(p,d)=>new V(p.x,p.y+d,p.z),mU_=m=>up(m.root.position,2.7);
  for(const m of machines)put(['Wrecker','Garbage truck','Digger','Pickup'][m.i],mU_(m),be(()=>pick(m.i)),m===driver&&!foot&&!animal()&&!helm&&!soul);
  D.crafts.forEach((c,i)=>!c.sunk&&put('Boat '+(c.number||i+1),up(at(c),3.4),()=>{setWhole(false);take(c)},c===helm));
  for(const p of D.people){const q=v2.set(p.pos.x,p.pos.y+shore.Y0+1.9,p.pos.z+shore.OZ).clone();if(whole||q.distanceTo(camera.position)<26)put(p.you?'You':p.name,q,()=>{setWhole(false);beP(p)},p===soul?.p)}
  if(whole)for(const [n,x,z,f] of places)put(n,new V(x,ground(x,z)+1,z),be(f));
  else{if(partsA>.5)slots.forEach(q=>{const n={brick:SHAPES[shape]?.name||'Brick',piece:'Your piece',wings:'Wings',spring:'Spring',tool:'Take apart'}[q.k]||stockOf(q.k)?.n||limbOf(q.k)?.n||SHAPES[+q.k.slice(5)]?.name||'Brick';word(n,q.x-62,q.y,namesA)});whos.forEach(q=>word(q.n,q.x+q.r+44,q.y,namesA));if(smasher.load||tether.held)put('Smasher',new V(-26.5,ground(-26.5,9)+3.4,9),smash);let n=0;for(const t of near){if(n>6)break;n++;const p=centre(t);put(t.name||'Scrap',new V(p.x,p.y+(t.radius||.5)+.3,p.z),t.kind==='animal'?()=>beA(t):()=>soul?takeUp(t):grab(t))}}
  const row=[['Junkyard war',()=>{setWhole(false);namesT=0;startWar()}],[soul||foot?'Drive':'On foot',()=>{setWhole(false);if(soul||foot)be(()=>pick(driver.i))();else onFoot()}],[whole?'Back':'See it all',()=>setWhole(!whole)],[sound?'Silence':'Sound',()=>{toggleSound();heard=true}],[butter.mode==='head'?'Lean + hands':butter.mode?'Stop camera':'Lean',()=>{const m=butter.mode;if(!m)butter.start('head');else if(m==='head')butter.start('both');else butter.stop();lean=0}],[mp.on?(mp.link?'Invite':'Together'):'Play together',()=>{setWhole(false);namesT=0;if(!mp.card)mp.open()}],mp.on?['Leave',()=>{namesT=0;mp.quit()}]:[sure>clock?'Sure?':'Again',()=>{if(sure>clock){sure=0;setWhole(false);leave();reset();opening()}else{sure=clock+3;namesT=clock+3}}]];
  /* down the two sides, only from up here, and never across the ground */if(!whole)return;g.font="500 16px Georgia,serif";for(const [S,L] of[[0,[0,1,2]],[1,[3,4,5,6]]])L.forEach((n,k)=>{const W_=g.measureText(row[n][0]).width,X=S?w-W_/2-12:W_/2+12,Y=h*.5+(k-(L.length-1)/2)*Math.min(46,h*.13);word(row[n][0],X,Y,namesA);labels.push({x:X,y:Y,w:W_+18,run:row[n][1]})})}; /* ---------- the film ---------- */
 let film=null,heard=false,watchPress=0,lastCut=-9;const P=new V(),L_=new V(),lp=new V();
 const roll_=shots=>{film={shots,i:-1,t:0,opening:false};next()},next=()=>{const f=film;f.i++;f.t=0;const s=f.shots[f.i];if(!s)return endFilm();s.start?.();f.fresh=true;document.body.classList.add('aFilm')};
 const endFilm=()=>{if(!film)return;const o=film.opening;film=null;document.body.classList.remove('aFilm');title.classList.remove('on');scrub=1;camPt=null;lastCut=clock;if(o){coach=0;coachT=clock+1.2}};
 const onBoat=(c,x,y,z)=>{const p=c.body.toWorld({x,y:c.deckY+y,z},v2);return new V(p.x,p.y+shore.Y0,p.z+shore.OZ)};
 let star=null;
 /* the yard is already up to something */
 const company=()=>{const f=n=>herd.targets().find(q=>q.name===n),L=D.people.find(p=>p.look==='cook');rideOn(f('Cat'),L);rideOn(f('Dog'),f('Donkey'));rideOn(f('Raccoon'),digger);told='';toldT=0};
 api.castCrew=TOYS.castCrew;try{const q=new URLSearchParams(location.search).get('pass')??localStorage.upBackPass;if(q!=null&&+q>=0&&+q<TOYS.n)TOYS.pass=+q}catch(e){}
 const opening=()=>{pick(1);const c=star=shore.boat({size:'wide',x:0,z:54,yaw:pi,name:'No. 1'});c.order={x:0};const aboard=c.aboard;c.aboard=()=>[...aboard(),...machines.filter(m=>m.ride===c)];shore.load(packer,c,-1.2);
  const b=shore.boat({size:'small',x:18,z:64,yaw:pi,name:'No. 2'});b.order={x:18};const ab=b.aboard;b.aboard=()=>[...ab(),...machines.filter(m=>m.ride===b)];shore.load(runner,b,0);runner.air=false;
  const d=shore.boat({size:'small',x:-19,z:70,yaw:pi,name:'No. 3'});d.order={x:-19};
  try{for(const [q,n] of[[c,3],[d,6]])for(let i=0;i<n;i++){const p=D.makePerson({});q.place(p,q===c?(i-1)*2.6+(i===1?3:0):(i%2?.7:-.7),q===c?5.6:-1.2+i*.9)}}catch(e){console.warn('crew',e)}
  lead_=[[c,0],[b,18],[d,-19]];hurt.crew();company();for(let i=0;i<30;i++)shore.step(1/60);tell('',0);
  roll_([
   {d:4.6,start(){this.c=at(c);title.classList.add('on')},cam(t){const p=at(c);P.set(23-t*.6,shore.Y0+D.sea.level+1.7+t*.1,p.z-21+t*.6);L_.set(p.x+1.5,p.y+1.2,p.z);return 34}},
   {d:3.8,start(){title.classList.remove('on')},cam(t){P.copy(onBoat(c,-4.3,1.25+t*.05,-6.6));L_.copy(onBoat(c,1.2,1.5,9));return 52}},
   {d:9,until:()=>c.body.pos.z<30,cam(t){const p=at(c);P.set(p.x+4.6-t*.25,shore.Y0+4.4-t*.05,p.z+25-t*.7);L_.set(p.x,p.y+1.6,p.z-6);return 44}},
   {d:15,least:2.4,until:()=>c.ramp>.97&&(this_.r=(this_.r||0)+1)>40,start(){this_.r=0},cam(t){const p=at(c);P.set(p.x+9.5-t*.2,ground(p.x+9,p.z-31)+1.15,p.z-31+t*.35);L_.set(p.x-.3,p.y+1.6,p.z-5);return 38}}]);film.opening=true;if(/[?&]teaser/.test(location.search)&&!opening.t){opening.t=1;TEASER.play(c)}};const this_={};
 /* the landing always lands: the boats come in on a straight line at a good speed, whatever is swimming about */
 const isIn=c=>!c||c.sunk||c.ramp>.5||!c.order&&c.phase==='idle'||mp.far(c)||helm===c;let lead_=[];const guide=(dt,k=1)=>{if(!lead_.length)return;lead_=lead_.filter(([c])=>{if(!D.crafts.includes(c)||c.sunk||helm===c)return false;/* down on the sand with a truck in it, it stays until the truck is off */if((c.kept||c.ramp>.4)&&machines.some(m=>!m.slung&&length(m.x-c.body.pos.x,m.z-shore.OZ-c.body.pos.z)<c.L*.5+6)){if(c.ramp<=.9)return true;c.kept??=c.order||{x:c.body.pos.x};c.order=c.assist=null;c.rampGoal=1;return true}if(c.kept){c.order=c.kept;c.kept=null;return false}return !isIn(c)});for(const [c,x] of lead_){if(!c.kept&&c.ramp>.5)continue;const b=c.body,z=b.pos.z+shore.OZ,end=c.size==='wide'||c===star?163.6:162.4,v_=clamp((z-end)*.9,.5,4.4)*k;b.sleep=false;b.pos.x+=(x-b.pos.x)*Math.min(1,dt*2.5);b.vel.x*=1-Math.min(1,dt*5);const e=norm(pi-b.yaw);b.ang.y=clamp(e*2,-.6,.6);if(c.kept){c.hz??=z;b.pos.z+=(c.hz-z)*Math.min(1,dt*2);b.vel.z*=1-Math.min(1,dt*5);continue}if(z>end+.4)b.vel.z=mix(b.vel.z,-v_,Math.min(1,dt*(k>1?20:3)))}};
 const skip=()=>{
  if(skip.pending)return;const intro=film;
  let n=0;
  const chunk=()=>{
   if(film!==intro){skip.pending=false;return}
   const deadline=performance.now()+7;
   while(n++<420&&star&&star.ramp<.97&&!star.sunk){
    guide(1/60,3.4);shore.step(1/60);
    if(handheld&&performance.now()>deadline){setTimeout(chunk,0);return}
   }
   skip.pending=false;endFilm()
  };skip.pending=true;chunk()
 };
 const follow=t=>{if(!t||clock-lastCut<5||film)return;const side=new V();roll_([{d:1.9,start(){scrub=.55;side.set(-(t.velocity?.z||0),0,t.velocity?.x||1).normalize();lp.copy(t.root.position)},cam(s){lp.lerp(t.root.position,.35);P.copy(lp).addScaledVector(side,6.5-s*.6);P.y=Math.max(ground(P.x,P.z)+.7,lp.y+.5);L_.copy(lp);return 40}}])};
 const pressShot=()=>roll_([{d:2.6,cam(t){P.set(-15.6-t*.35,ground(-16,10)+1.5,10.2);L_.set(-27.6,ground(-27,9)+1.35,9);return 34}}]);
 let boatPt=null,sway=0;
 const cam=dt=>SPACE.glide(film?'film':whole?'map':CRANE.on?'c':bench?'g':wetOn()?'w':aboard?'r':'v'+view_+(soul?'s'+(soul.q?.name||soul.p?.look||''):helm?'h':'m'+driver.i),cam_,dt);const cam_=dt=>{if(film){const s=film.shots[film.i];film.t+=dt;const fov=s.cam(film.t);sway+=dt;const k=P.distanceTo(L_)*.0016;P.x+=k*sin(sway*1.7);P.y+=k*sin(sway*2.3+1);P.y=Math.max(P.y,ground(P.x,P.z)+.25);
   camera.near=.1;camera.fov=fov*(camera.aspect<1?1.28:1);camera.updateProjectionMatrix();camera.position.copy(P);focus.copy(L_);camera.lookAt(focus);camera.rotateZ(.006*sin(sway*.9));if(film.t>=s.d||s.until?.()&&film.t>(s.least||0))next();return true}
  if(whole){const cx=yaw*-30,cz=78-pitch*60,W_=112*zoom,k=Math.tan(20*pi/180),H=Math.max(W_/2/(k*camera.aspect),118*zoom/k*(camera.aspect>1?.84:.5));camera.near=1;camera.fov=40;camera.updateProjectionMatrix();focus.set(cx,0,cz);camera.position.set(cx,H*.97,cz+H*.22);camera.lookAt(focus);return true}
  if(CRANE.on)return CRANE.cam(dt);if(bench)return benchCam(dt);if(camera.view?.enabled)camera.clearViewOffset();if(wetOn())return wetCam(dt);wc.p=null;if(view_===6&&!roll_y)return dioCam(dt);const vw=vw_();if(aboard&&!vw)return railCam(dt);if(vw&&!(helm&&view_===6)||roll_y?.in)return viewCam(dt);if(soul)return soulCam(dt);
  if(helm){const b=helm.body,p=at(helm),a=b.yaw+pi+yaw,R=(helm.L*1.15+4)*zoom,t=new V(p.x+sin(a)*R,p.y+R*(.42+pitch*.6),p.z+cos(a)*R);boatPt?boatPt.lerp(t,1-Math.exp(-dt*3)):boatPt=t;camera.near=.15;camera.fov=46;camera.updateProjectionMatrix();camera.position.copy(boatPt);camera.position.y=Math.max(camera.position.y,shore.Y0+.9,ground(camera.position.x,camera.position.z)+.6);focus.set(p.x+sin(b.yaw)*4,p.y+1.2,p.z+cos(b.yaw)*4);camera.lookAt(focus);return true}
  return false};
 /* ---------- where you watch from. The lens at the top right, or C, steps round. A drag still turns and a pinch still comes closer, in every one. ---------- */
 const VIEWS=[['Behind'],['Low',0,.04,.92,64],['Side',pi/2,.12,1.15,48],['Front',pi,.12,1.1,50],['Above',0,1.36,2.1,44],['Its eyes'],['Diorama']];let view_=6,vPt=null,vF=null;
 const ORD=[6,0,2,4,1,3,5],nextView=d=>ORD[(ORD.indexOf(view_)+d+ORD.length)%ORD.length];
 const setView=n=>{if(bench)return;view_=(n+VIEWS.length)%VIEWS.length;vPt=vF=camPt=boatPt=null;if(soul){soul.pt=null;soul.R=undefined}resetOrbit();yaw=pitch=0;zoom=1;setWhole(false);dio.p=null;tell(view_===5?soul?.p?'Through '+(soul.p.you?'your':'their')+' eyes.':soul||helm?'Through its eyes.':'From the cab.':'Camera: '+VIEWS[view_][0].toLowerCase()+'.',2)};
 const vw_=()=>view_===6?0:view_,camYaw=()=>wetOn()?wc.a+yaw+pi:view_===6&&!roll_y?dio.a+yaw+pi:soul?soul.cy+yaw:driver.yaw+yaw;
 /* the diorama: a long lens, high at the corner, always from the same side of the world, so it looks like something on a table. It steps round a tree that is in the way. */
 let calmA=1;const dio={b:.52,g:null,a:.52,o:0,R:60,t:0,p:null,v:new V(),w:null,idle:0},dioCam=dt=>{const sp0=dio.v.length(),s=soul,k=aboard?rides[SEATS[aboard.k][0]]:null,m=aboard?isM(aboard.h):!s&&!helm,p=k?t_.set(k.root.position.x,k.root.position.y+1.5,k.root.position.z).addScaledVector(k.dir,aboard.sub?0:3).clone():s?soulAt().clone():helm?at(helm).clone():driver.root.position.clone(),L=k?0:s?(s.q?(s.q.donkey?1.9:s.q.a.bird?.7:s.q.a.L):1.75):helm?helm.L:driver.l,inn=lidY>.4,W_=FSH.st&&FSH.st!=='show'?13:aboard?.sub?aboard.sub.bio?8+aboard.sub.L*aboard.sub.g*1.7:(aboard.sub.pond?21:26):k?50:helm?30+helm.L*.7:m?14+13*sm(7,18,Math.hypot(p.x+3,p.z-35)):GAMES.on&&s?21:s?.q?.a.grove?12:s?.p?.you&&Math.hypot(p.x,p.z-34)<11?12:RIDE.on&&!aboard?27:inn?9.5:Math.max(HI.small()&&L<.8?5.6:8,(HI.small()&&L<.8?3.6:7)+L*3.2)+(HI.small()?Math.min(14,HI.lift()*(HI.perched&&sp0<.6?2.7:.9)):0),tall=camera.aspect<1,fov=tall?42:32,h=Math.tan(fov*pi/360);p.y+=k?0:m?1.2:s?.p?.35:L*.1;if(!s&&!k&&!helm)p.y+=hopOf()*.6;
  /* it leads you, widens as you go faster, and settles in when you stop */
  if(!dio.w||dio.w.distanceTo(p)>9)dio.w=p.clone();const iv=1/Math.max(dt,.008);if(dt)dio.v.lerp(v.copy(p).sub(dio.w).multiplyScalar(iv).clampLength(0,24),Math.min(1,dt*2.4));dio.w.copy(p);const sp=dio.v.length();dio.idle=sp<.4&&!aimP?dio.idle+dt:0;calmA+=((sp>1.2&&!film?.32:1)-calmA)*Math.min(1,dt*3);const env=cineEnv(),lead=v2.copy(dio.v).setY(0).multiplyScalar(.75).clampLength(0,W_*.2);
  const F_=p.clone().add(lead);if(cine.track&&!cine.track.dead&&nowS()-cine.trackT<2.5)F_.lerp(cine.track.p,.55);else cine.track=null;if(aimP){const a=aimTo();if(a)F_.lerp(a.to,.42)}if(FSH.st&&FSH.st!=='show')F_.lerp(FSH.p,.55);/* a friend close by is kept in the picture */{let b=null,bd=17;for(const P of mp.peers.values()){const o=P.said&&mp.ent(P.who);if(!o||D.crafts.includes(o))continue;const q=posOf(o),d=length(q.x-p.x,q.z-p.z);if(d<bd){bd=d;b=q}}if(b&&!GAMES.on)F_.add(v2.set(b.x-p.x,0,b.z-p.z).multiplyScalar(.38))}{const G=GAMES.on&&s&&GAMES.goal();if(G)F_.add(v2.set(G.x-p.x,0,G.z-p.z).multiplyScalar(.5).clampLength(0,7.5))}/* a look up or down goes home as you drive on */if(sp>2)pitch-=pitch*Math.min(1,dt*.5);if(env)F_.lerp(cine.p,.72*env);
  SPACE.aimAt(F_);if(sp>2.2&&zoom<.7)zoom+=(.72-zoom)*Math.min(1,dt*1.5);const goal=W_/2/(h*Math.min(camera.aspect,1.05))*zoom*SPACE.room*(1+Math.min(.22,sp*.012))*(1-.13*sm(3,13,dio.idle))*mix(1,cine.push,env)*(aimP&&aimP.len>16?1.08:1);if(!dio.p||dio.p.distanceTo(p)>60){dio.p=F_.clone();dio.R=goal}else dio.p.lerp(F_,1-Math.exp(-dt*(env?5:3.4)/Math.max(.3,scrub)));dio.R+=(goal-dio.R)*Math.min(1,dt*(SPACE.halo||SPACE.busy?6:env?3.4:1.5)/Math.max(.3,scrub));
  if((dio.t-=dt)<0){dio.t=.5;const bad=o=>{const a=dio.b+o+yaw,sx=sin(a),cx=cos(a);let n=abs(o)*.35;for(const t of api.salvage.targets()){if(t.removed||t.kind!=='tree'&&(t.radius||0)<1.2)continue;const q=t.point||t.root.position,dx=q.x-p.x,dz=q.z-p.z,l=dx*sx+dz*cx;if(l<.6||l>11)continue;if(abs(dx*cx-dz*sx)<1.7+L*.16)n+=1}if(p.z>146&&p.z<174&&dio.v.length()<2.5&&!aboard)for(let l=3;l<13;l+=2){const i=RL.at(p.x+sx*l,p.z+cx*l);if(i!==undefined&&RL.P[i].z>150){n+=1.4;break}}for(const [x_,z_,r_,h_,o_] of TALL){if(o_&&lidY>.3)continue;const dx=x_-p.x,dz=z_-p.z,l=dx*sx+dz*cx;if(l<.3||l-r_>h_/.72||dx*dx+dz*dz<r_*r_*.5)continue;const w=r_+1.2+L*.2-abs(dx*cx-dz*sx);if(w>0)n+=1+Math.min(2,w)}for(const [t,f] of fixed)if(f.p[1]>-99){const dx=f.p[0]-p.x,dz=f.p[2]-p.z,l=dx*sx+dz*cx;if(l>.6&&l<8&&abs(dx*cx-dz*sx)<2)n+=.8}return n};let b=dio.o,n=bad(b)-.4;for(const o of[0,.55,-.55,1.1,-1.1,1.7,-1.7,2.4]){const v_=bad(o);if(v_<n){n=v_;b=o}}dio.o=b}
  /* in a game the goal is up the screen, so the top arrow is the way there; it turns only when the goal is somewhere else */{const G=GAMES.on&&s&&GAMES.goal(),d=G?length(G.x-p.x,G.z-p.z):0;if(!GAMES.on)dio.b=RIDE.on?.04:-.235+.755*sm(10,21,Math.hypot(p.x,p.z-34));/* on the boat the top arrow is straight out over the ramp */else if(G&&d>7){const w=Math.atan2(p.x-G.x,p.z-G.z);if(dio.g!==G.x+'/'+G.z||abs(norm(w-dio.b))>1.25){dio.g=G.x+'/'+G.z;dio.b=w}}else if(!GAMES.on)dio.g=null}if(!GAMES.on)dio.g=null;if(RIDE.on)dio.o=0;dio.a+=norm(dio.b+dio.o+(hinNow?.f<0?pi:0)-dio.a)*Math.min(1,dt*2.2);/* beside the long bridge it looks down over the rail, not through it */const ov=!aboard&&p.z>150&&p.z<(RIDE.on?196:172)?.3:0;dio.up=(dio.up??ov)+(ov-(dio.up??ov))*Math.min(1,dt*1.3);const a=dio.a+yaw,e=(pitch=clamp(pitch,-.62,.73),clamp(.72+dio.up+pitch,.1,1.45)),R=dio.R,F=dio.p;cine.sway+=dt;camera.position.set(F.x+sin(a)*R*cos(e),F.y+R*sin(e),F.z+cos(a)*R*cos(e));const y0=ground(camera.position.x,camera.position.z)+1;if(camera.position.y<y0)camera.position.y=y0;camera.position.x+=R*.0022*sin(cine.sway*.7);camera.position.y+=R*.0018*sin(cine.sway*1.03+2);camera.near=Math.max(.1,Math.min(R-12-(k||helm?12:0),R*.62));camera.fov=fov;camera.updateProjectionMatrix();focus.copy(F);camera.lookAt(focus);camera.rotateZ(impact*.012*sin(46*clock));return true};
 const viewCam=dt=>{const view_=vw_(),drum=roll_y?.in&&view_!==5?roll_y:null,V_=drum&&!view_?['',.75,.16,1,52]:VIEWS[view_],flank=view_===2||drum&&!view_,s=soul;let p=drum?drum.it.p:s?soulAt():helm?at(helm):driver.root.position,a=s?s.cy:helm?helm.body.yaw:driver.yaw,L=drum?2.05:s?(s.q?(s.q.donkey?1.6:s.q.a.bird?.62:s.q.a.L):1.75):helm?helm.L*.8:driver.l*.62,top=drum?0:s?(s.p?.55:L*.2):1.5;camera.near=view_===5?.05:.14;
  if(view_===5){const h=s?(s.q?(s.q.donkey?1.5:L*.36+.06):1.02):helm?2.6:2.15,f=s?(s.q?(s.q.donkey?1.15:L*.55):.2):helm?-helm.L*.3:driver.l*.5-1.2,c=a+yaw;t_.set(p.x+sin(a)*f,p.y+h,p.z+cos(a)*f);if(!vPt||vPt.distanceTo(t_)>3)vPt=t_.clone();else vPt.lerp(t_,1-Math.exp(-dt*26));camera.fov=clamp(66*zoom,24,90);camera.updateProjectionMatrix();camera.position.copy(vPt);focus.set(vPt.x+sin(c)*4,vPt.y-(pitch+.06)*4,vPt.z+cos(c)*4);camera.lookAt(focus);return true}
  /* it comes in closer, or goes to the other flank, when something stands in the way */
  const pet=view_===3&&!drum&&s?.q?.a?.grove?s.q.a:null;
  if(pet){
   const riding=pet.actor.rider?.you;
   const lead=riding?.45:pet.species===1?1.6:pet.species===2?.88:.9;
   if(riding)top+=.7;
   p=p.clone();p.x+=sin(pet.yaw)*lead;p.z+=cos(pet.yaw)*lead;
  }
  if(view_===3&&s?.p?.you&&!drum){
   const nearby=api.grove?.active?.a||api.grove?.nearby();
   L=4.42;top=.64;
   if(nearby){
    const to=nearby.root.position,amount=.45*(1-sm(3.8,7,dist(p,to)));
    p=p.clone();p.x+=amount*(to.x-p.x);p.z+=amount*(to.z-p.z);
    L+=clamp((dist(p,to)-1.3)*.54,0,1.5)
   }
   L*=camera.aspect<1?clamp(.51/camera.aspect,1,1.3):.82
  }
  const b=clamp(V_[2]+pitch,-.05,1.5),R0=(1.15+L*1.75)*V_[3]*zoom*(camera.aspect<1?1.15:1),room=c=>{const ux=sin(c)*cos(b),uy=sin(b),uz=cos(c)*cos(b),y0=p.y+top;let R=R0;const hit=(x,y,z,r)=>{const dx=x-p.x,dy=y-y0,dz=z-p.z,l=dx*ux+dy*uy+dz*uz,d2=dx*dx+dy*dy+dz*dz-l*l;if(l<0||l>R+r||d2>r*r||dx*dx+dy*dy+dz*dz<r*r)return;R=Math.max(R0*.62,Math.min(R,l-Math.sqrt(r*r-d2)-.15))};for(const m of machines)if((s||helm||m!==driver)&&!m.slung&&dist(m,p)<R0+4)for(const k of[-.33,0,.33])hit(m.x+sin(m.yaw)*m.l*k,m.alt+1.3,m.z+cos(m.yaw)*m.l*k,1.5);for(const o of obstacles)if(o.r>0&&o.r<3&&abs(o.x-p.x)<R0+3&&abs(o.z-p.z)<R0+3)hit(o.x,Math.min(y0+uy*Math.hypot(o.x-p.x,o.z-p.z),ground(o.x,o.z)+1.2),o.z,o.r);for(const [t,f] of fixed)if(f.p[1]>-99)for(const k of[-.6,.6]){const h=f.boxes[0].h,a_=t.rotation.y;hit(f.p[0]+sin(a_)*h[2]*k,f.p[1]+.2,f.p[2]+cos(a_)*h[2]*k,Math.max(h[0],h[1])*1.25)}for(const i of items)if(i.body&&i.s.length()>.9)hit(i.p.x,i.p.y,i.p.z,i.s.length()*.38);return R};
  let c=a+pi+V_[1]+yaw,rm=room(c);if(flank){if((viewCam.n=(viewCam.n||0)-1)<0){viewCam.n=40;const o=room(a+pi-V_[1]+yaw),r_=room(a+pi+V_[1]+yaw);if(viewCam.f?r_>o*1.5:o>r_*1.5)viewCam.f=!viewCam.f}if(viewCam.f){c=a+pi-V_[1]+yaw;rm=room(c)}}viewCam.R=viewCam.R>rm?rm:(viewCam.R||rm)+(rm-(viewCam.R||rm))*Math.min(1,dt*2.5);const R=viewCam.R;t_.set(p.x+sin(c)*R*cos(b),p.y+top+R*sin(b),p.z+cos(c)*R*cos(b));t_.y=Math.max(t_.y,ground(t_.x,t_.z)+.14+L*.06);if(helm)t_.y=Math.max(t_.y,shore.Y0+.7);if(!vPt||vPt.distanceTo(t_)>20)vPt=t_.clone();else vPt.lerp(t_,1-Math.exp(-dt*7));vF=(vF||new V(p.x,p.y+top,p.z)).lerp(v.set(p.x,p.y+top,p.z),1-Math.exp(-dt*12));
  camera.fov=V_[4];camera.updateProjectionMatrix();camera.position.copy(vPt);focus.copy(vF);camera.lookAt(focus);return true},t_=new V();
 const lensAt=(x,y)=>!film&&!bench&&Math.hypot(x-(ink.clientWidth-30),y-30)<27,lens=w=>{if(film||bench)return;const x=w-30,y=30;g.globalAlpha=view_!==6?1:.8*calmA;g.shadowColor='#000b';g.shadowBlur=7;g.fillStyle=view_!==6?'#ffc873':'#fffaf0';g.beginPath();g.moveTo(x-13,y-6);g.lineTo(x-6,y-6);g.lineTo(x-4,y-10);g.lineTo(x+4,y-10);g.lineTo(x+6,y-6);g.lineTo(x+13,y-6);g.lineTo(x+13,y+9);g.lineTo(x-13,y+9);g.closePath();g.fill();g.shadowBlur=0;g.shadowColor='transparent';g.fillStyle='#1b1710';g.beginPath();g.arc(x,y+1.5,5.4,0,7);g.fill();g.fillStyle=view_!==6?'#ffc873':'#fffaf0';g.beginPath();g.arc(x,y+1.5,2.4,0,7);g.fill();g.globalAlpha=1};
 addEventListener('keydown',e=>{if(e.key.toLowerCase()==='c'&&!e.metaKey&&!e.ctrlKey&&!e.repeat&&!film&&!studio.on&&!/INPUT|TEXTAREA/.test(e.target.tagName||'')){e.stopImmediatePropagation();setView(nextView(e.shiftKey?-1:1))}},true);
 let lead=0,camUp=0,camHill=0,back_=0;const breathe=dt=>{if(CRANE.on&&!film){camera.updateMatrixWorld();return}if((view_===5||bench||view_===6&&!roll_y)&&!film&&!whole){camera.updateMatrixWorld();return}camUp+=(hopOf()-camUp)*Math.min(1,dt*7);camera.position.y+=camUp*.85;{const open_=!film&&!soul&&!helm&&!foot&&kits_[driver.i]&&(hold?.it.P||kits_[driver.i].L.filter(P=>P.off).length>2)&&abs(driver.v)<3?1:0;back_+=(open_-back_)*Math.min(1,dt*2.4);if(back_>.002){const tall_=innerHeight>innerWidth?1:0,k=back_*back_*(3-2*back_);v.set(0,0,1).applyQuaternion(camera.quaternion);camera.position.addScaledVector(v,k*(4+3.5*tall_));camera.position.y+=k*(1.4+tall_);v.set(1,0,0).applyQuaternion(camera.quaternion);camera.position.addScaledVector(v,k*(.4+.9*tall_))}}if(!film&&!helm){const a=me(),b=camera.position,y0=ground(a.x,a.z)+(soul?.5:1.6);let up=0;for(const k of[.3,.5,.7,.85,1]){const x=mix(a.x,b.x,k),z=mix(a.z,b.z,k);up=Math.max(up,(ground(x,z)+.35-mix(y0,b.y,k))/k)}camHill+=(Math.max(0,Math.min(9,up))-camHill)*Math.min(1,dt*5);b.y+=camHill}lead+=(((tether.held||driver.v<-.4)?0:sm(.8,5,driver.v))-lead)*Math.min(1,dt*1.1);sway+=dt;const k=clamp(camera.position.distanceTo(focus),2,30)*.0011,s=.6+Math.min(1.6,abs(driver.v)*.12);camera.translateX(k*s*sin(sway*1.3));camera.translateY(k*s*sin(sway*1.9+2));camera.rotateZ(.0022*s*sin(sway*.8));camera.updateMatrixWorld()};
 /* ---------- a few captions, once each ---------- */
 let coach=9,coachT=0,startAt=null;const coaching=()=>{/* whoever has done the six steps has done these too */if(ED.learn){if(coach<.8)coach=.8;if(coach===1)coach=2}if(LEARN.on||bench||war||aboard||CRANE.on||GAMES.on)return;if(clock<coachT||film||whole||clock<toldT)return;if(coach>0&&(part||hand||clouds.some(c=>!c.kept&&!c.shut)))return;if(coach===0&&!soul&&!helm){startAt??={x:driver.x,z:driver.z};if(length(driver.x-startAt.x,driver.z-startAt.z)>7||driver!==packer){coach=.5;coachT=clock+2}else{told=WIDE.fine?'W A S D drives. Take her ashore.':'Press and hold the top arrow. Drive ashore.';toldT=clock+.3}}else if(coach===.5){if(partsA>.9&&!near.some(q=>q===tether.held)){if(!built&&showBuild())tell('Build anywhere. Pull a piece in from the right edge; slide along the edge for more.',5);coach=.7;coachT=clock+9}}else if(coach===.7){if(partsA>.9&&!film){tell('Pull a part off your truck. Let go near the outline and it clicks back.',5.5);coach=.8;coachT=clock+13}}else if(coach===.8){if(partsA>.9){if(!clouds.length&&!cloudShot.n)tell('Orange tool: drag it onto a truck or an animal and it comes apart.',5.5);coach=1;coachT=clock+16}}else if(coach===1){if(whoA>.9){if(!soul)tell('On the left is everyone you can be. Touch one.',5.5);coach=2;coachT=clock+18}}else if(coach===2){tell('Pick up anyone and set them on anyone. They ride. On a truck, they drive.',5.5);coach=3;coachT=clock+18}else if(coach===3){tell('Hold a finger on anything to see its pieces. Two fingers go closer.',5);coach=9}};
 let tick=0,wasBusy=false,noteWas='';const frame=dt=>{tick++;readQueue.poll();api.pasture?.frame(dt);
   SHOP.frame();if(handheld&&dt>0){
   if(readQueue.pending<2){
    const shopVisible=bench||part||shelf||partsA>.02;
    if(shopVisible&&(!prop.tool||tick%3===0&&PARTS.some(k=>!prop[k])))nextProp();
    else if(bench||part||shelf)stockPics();
    else if(tick%6===2&&clock>1.35)HI.step(dt);
    else if(tick%9===1&&partsA>.1)stockPics();
   }
  }SPACE.step(dt||.016);SMK.draw();if(clock>nearAt||clock<nearAt-1){nearAt=clock+.12;look();coaching();
   const s=clock<toldT&&(!film||film.xmas)&&namesA<.1?told:'';if(s&&say.textContent!==s)say.textContent=s;say.classList.toggle('on',!!s);const n=$('note').textContent;if(n!==noteWas){noteWas=n;if(/camera|track|model/i.test(n))tell(n,4)}}
  partStep(dt||.016);demoStep(dt);weaveFrame(dt||.016);seatRider();apartFrame();if(part?.w&&part.over||hand?.over){hostAt((part||hand).over,v2);v2.y+=1.6;glow.position.copy(v2);glow.intensity=2.8}if(soul)for(const s of sticks_.values())if(s.kind==='arm'&&!s.moved&&!s.limp&&false){s.limp=true;limp(true);pulse_()}if(part?.k==='tool'&&part.tg){const q=part.tg;v2.copy(q.near?q.near.p:q.root.position);v2.y+=1.4;glow.position.copy(v2);glow.intensity=2.4}if(rest&&!film&&!drag&&!aim&&!part&&!(soul&&sticks_.get(rest.id)?.kind==='arm')&&!rest.shown&&performance.now()-rest.at>480){const s=sticks_.get(rest.id);if(!s?.moved){rest.shown=true;namesT=clock+3.2;pulse_()}}if(rest?.shown)namesT=clock+3.2;
  if(clock<watchPress&&!smasher.busy&&smasher.count&&smasher.load){smasher.start();beep(90,.2)}
  if(smasher.busy&&!wasBusy&&(clock<watchPress||dist(me(),{x:-26,z:9})<26&&clock-lastCut>4)&&!film&&!sticks_.size)pressShot();wasBusy=smasher.busy;
  if(!whole&&!film&&zoom>2.6)setWhole(true);
  /* the light: on what a touch would take, or on where a dragged thing would go */
  let p=null,k=1.25;const over=(drag||aim)?.over;if(over)p=over==='press'?v2.set(-26.5,ground(-26.5,9)+3,9):v2.copy(over.root.position).setY(over.root.position.y+3.6),k=2.6;else if(!film&&!whole&&!helm&&!foot&&!animal()&&!soul&&!tether.held&&!drag){const t=target();if(t){p=centre(t);v2.y+=(t.radius||.5)+1.1}}
  const goal=p?k*(.85+.15*sin(clock*3.2)):0;glow.intensity+=(goal-glow.intensity)*Math.min(1,dt*7);if(p)glow.position.lerp(v2,glow.intensity<.15?1:Math.min(1,dt*12));paint(dt||.016)};
 /* from up there you point, and the truck goes that way. Pull straight back and it reverses. */
 /* on a boat with its ramp down there is one way off: any push that is not straight back takes you out through the middle of it */
 const offBoat=h=>{for(const c of D.crafts){if(c.sunk||c.ramp<.4)continue;const b=c.body,a=b.yaw,dx=driver.x-b.pos.x,dz=driver.z-shore.OZ-b.pos.z,lz=dx*sin(a)+dz*cos(a),lx=dx*cos(a)-dz*sin(a);if(abs(lx)>c.W*.5+1.2||lz<-c.L*.5-1||lz>c.L*.5+5.5)continue;if(cos(h-a)<-.9)return a+pi+Math.atan2(lx,9);const f=c.L*.5+9;return Math.atan2(b.pos.x+sin(a)*f-driver.x,b.pos.z+shore.OZ+cos(a)*f-driver.z)}return h};
 let backing=false;const pointGo=()=>{if(CRANE.on||view_!==6||soul||helm||foot||aboard||bench||roll_y||whole)return;for(const s of sticks_.values())if(s.kind==='drive'&&s.moved){const m=Math.min(1,Math.hypot(s.X,s.Y));if(m<.12){keys.w=keys.s=keys.a=keys.d=0;return}const c=camYaw(),h=offBoat(Math.atan2(sin(c)*s.Y-cos(c)*s.X,cos(c)*s.Y+sin(c)*s.X)),d=norm(h-driver.yaw);backing=abs(d)>(backing?1.9:2.5)&&driver.v<4;const e=backing?-norm(d+pi):d,t=clamp(e*1.7,-1,1);keys.a=t>.05?t:0;keys.d=t<-.05?-t:0;keys.w=backing?0:m*Math.max(.42,cos(d));keys.s=backing?m:0;return}};
 const dioOn=()=>!CRANE.on&&view_===6&&!film&&!whole&&!bench&&!roll_y&&!wetOn();
 const pulse_=()=>{if(navigator.userActivation?.hasBeenActive&&window.top===window)navigator.vibrate?.(8)};
 const FOG=scene.fog.density,fit=()=>{tether.guides(false);scene.fog.density=whole?.0004:dioOn()?FOG*Math.min(1,15/dio.R)*(1+deepA*2.7):FOG};
  {
   // Original, short noise and resonator gestures feeding the yard's sound bus.
   let buffer,prior=-1;
   function soundAt(a,kind){
    if(!audio||!sound)return;
    const p=a.root.position,c=audio.ctx,d=soul?.q===a.actor?0:dist(me(),p),level=clamp(1-d/18)**2;
    if(level<.01)return;
    const now=c.currentTime+.002;
    if(!buffer){buffer=c.createBuffer(1,c.sampleRate,c.sampleRate);const s=buffer.getChannelData(0);for(let j=0;j<s.length;j++)s[j]=Math.random()*2-1}
    function hit(noise,f,end,gain,dur,delay=0,q=.9,attack=.004){
     const n=noise?c.createBufferSource():c.createOscillator(),v=c.createGain(),b=c.createBiquadFilter(),t=now+delay;
     if(noise){n.buffer=buffer;b.type='bandpass';b.Q.value=q;n.connect(b).connect(v)}
     else{n.type='sine';n.connect(v)}
     const pitch=noise?b.frequency:n.frequency;pitch.setValueAtTime(f,t);pitch.exponentialRampToValueAtTime(end,t+dur);
     v.gain.setValueAtTime(.00001,t);v.gain.linearRampToValueAtTime(level*gain,t+attack);v.gain.exponentialRampToValueAtTime(.00001,t+dur);
     v.connect(audio.mix);n.start(t,noise?Math.random()*.20:0);n.stop(t+dur+.01)
    }
    const j=.9+Math.random()*.2;
    if(kind==='step'||kind==='land'){
     const frog=a.species===2,l=kind==='land'?1.45:1;
     if(!frog&&now-prior<.055)return;prior=now;
     hit(false,(frog?198:a.species?95:115)*j,frog?66:39,.18*l,.21);
     hit(true,frog?1250:535,120,.33*l,.18);hit(true,3750*j,1200,.105,.11,.024);
     if(frog)hit(false,392,141,.09,.07,.04)
    }else if(kind==='bite'){
     for(let i=0;i<3;i++){hit(true,3800,420,.41,.10,.107*i);hit(false,465-58*i,136,.091,.074,.107*i)}
    }else if(kind==='bump'){
     hit(true,1210,360,.39,.35);hit(false,116,59,.38,.32);hit(false,592,380,.12,.24,.066)
    }else if(kind==='break'){
     hit(false,145,37,.41,.46);hit(true,620,118,.63,.59);
     for(let n=0;n<9;n++){const at=n*.039+Math.random()*.035,f=700+Math.random()*2100;
      hit(true,4200,650,.20,.11,at);hit(false,f,f*.72,.067,.075,at)}
    }else if(kind==='lick'||kind==='spit'){
     hit(true,2600,320,.27,.18);hit(false,kind==='lick'?250:830,kind==='lick'?890:207,.16,.14);hit(true,690,1760,.19,.1,.038,2)
    }else if(kind==='stick'){
     hit(true,810,2400,.39,.1);hit(false,450*j,95,.24,.135);hit(false,192,530,.10,.09,.045)
    }else if(kind==='grasp'){
     hit(true,820,215,.29,.26);hit(false,330,135,.16,.098);hit(true,3200,1700,.17,.13,.03)
    }else if(kind==='reach'){hit(true,290,1470,.30,.44,0,2,.16);hit(true,1400,480,.16,.3,.14)}
    else if(kind==='hop'){hit(true,840,2300,.25,.17);hit(false,160,435,.086,.115)}
    else if(kind==='rush'){hit(true,435,144,.37,.68,0,.7,.14);hit(false,108,46,.20,.51);VOX.animal(a.actor,'fear')}
    else if(kind==='toss'){hit(true,260,2300,.37,.35,0,1,.08);hit(false,230,68,.13,.16)}
   }
   
   const ease=u=>(u=clamp(u),u*u*(3-2*u));
   const groundPt=(a,r,h)=>new V(0,h,r).applyQuaternion(a.root.quaternion).add(a.root.position);
   const toLocal=(a,p)=>p.clone().sub(a.root.position).applyQuaternion(a.root.quaternion.clone().invert());
   const getP=q=>q.root.position.clone().add(new V(0,q.bug||q.centered?0:q.halfY||q.rise||.2,0));
   function eligible(t,frog){
    if(!t||!t.root||t.held||t.locked||t.part||t.flight||t.removed||t.disabled||t.pressing||t.stored||t.anchored||t.assisted||t.car||t.root.parent!==scene||!t.root.visible||t.root===bin||t.root===wreck||t.root===junk.skip||t.kind!=='cargo')return false;
    const it=cargoIt.get(t);if(it&&(it.on||it.remote||it.hung||it===hold?.it||it.body?.user?.length>1))return false;
    return (t.radius||.4)<=(frog?.73:1.24)&&(t.mass||.2)<=(frog?1.1:2.85)
   }
   function find(a,preferred){
    const frog=a.species===2,p=a.root.position;let best=null,cost=1e6;
    const check=q=>{
     if(q.bug?(q.caughtBy||q.drive||q.hush||q.restUntil>clock):!eligible(q,frog))return;
     const u=q.root.position,dx=u.x-p.x,dz=u.z-p.z,d=Math.hypot(dx,dz),angle=Math.abs(norm(Math.atan2(dx,dz)-a.yaw));
     if(d>(frog?6.8:6.6)||Math.abs(u.y-p.y)>(frog?3.2:2.1))return;
     const c=d+angle*2.75+(q.bug?-1.3:0);
     if(c<cost){best=q;cost=c}
    };
    if(preferred)check(preferred);
    else{for(const q of tether.bodies)check(q);if(frog)for(const q of api.creatures)if(q.bug)check(q)}
    return best
   }
   function cancel(a){
    if(!a?.grove)return;
    const q=a.work?.q;
    if(q?.bug&&q.caughtBy===a){q.caughtBy=null;q.fear=1.7;q.landed=0}
    a.tongue?.(null);a.work=a.intent=null;a.reach=a.wrap=a.brace=a.jaw=a.nod=a.pulse=a.coil=0;a.bigHop=false;a.rest=4
   }
   function release(a,speed){
    const q=soul?.load;if(!q)return;
    const p=q.root.position,sz=q.halfY||q.rise||.2;
    p.y=Math.max(p.y,ground(p.x,p.z)+(q.centered?sz:0)+.05);
    letGo(speed);soundAt(a,a.species===2?'spit':speed>3?'toss':'grasp');pulse_()
   }
   function take(a,q){
    if(q.bug){q.caughtBy=a;return true}
    if(!eligible(q,a.species===2)||soul?.q!==a.actor||soul.load)return false;
    const it=cargoIt.get(q);if(it?.body)unbody(it);
    seize(q);soul.load=q;return true
   }
   function action(a,preferred=null,place=false){
    // Accept a second tap while the trunk or tongue is retracting.
    if(a?.work?.mode==='in'&&a.work.got&&soul?.q===a.actor&&soul.load===a.work.q){
     a.work.thenDo=place?'set':'fire';return true
    }
    if(!a?.grove||api.grove?.active||a.airborne||a.work||a.pulse>0||a.actor.on||a.actor.rag||a.actor.held||soul?.q!==a.actor)return false;
    if(a.species===1){
     a.pulse=1.33;a.ramCooldown=0;a.broken=0;a.chargeYaw=a.yaw;
     soundAt(a,'rush');pulse_();return true
    }
    if(soul.load){a.work={mode:place?'set':'fire',q:soul.load,u:0};return true}
    const q=find(a,preferred),frog=a.species===2;
    if(!q&&!frog){tell('Face a loose crate, wheel or drum and get closer.',2);return false}
    a.work={mode:'aim',q,u:0};return true
   }
   function ram(a,x,z,dt){
    a.ramCooldown-=dt;if(a.speed<3.4)return;api.grove?.ramCar(a,x,z);
    const dx=sin(a.yaw),dz=cos(a.yaw),y=a.root.position.y;
    let count=0;
    for(const side of [0,-1,1]){
     const X=x+dx*(side?2.04:1.22)+side*.90*dz,Z=z+dz*(side?2.04:1.22)-side*.90*dx;
     if(WORKS.near(X,y+.95,Z,1.22))count+=WORKS.smash(X,y+.95,Z,1.25,.96+a.speed*.10,dx,dz)
    }
    for(const q of tether.bodies){
     if(q===soul?.load||q.flight||!eligible(q,false))continue;
     const p=q.root.position;
     if(Math.abs(p.y-y)<2.25&&Math.hypot(p.x-x-dx*1.65,p.z-z-dz*1.65)<1.14+q.radius){
      if(tether.launch(q,new V(7*dx,4.9,7*dz)))count++
     }
    }
    if(count){
     a.broken+=count;
     if(a.ramCooldown<=0){impact=Math.max(impact,.26);a.ramCooldown=.21;soundAt(a,'break');pulse_();a.dip=1;a.speed*=.86}
    }
   }
   function move(q,p,a){
    q.root.position.copy(p);
    if(!q.bug){if(!q.centered)q.root.position.y-=q.halfY||q.rise||.2;q.root.rotation.y=a.yaw}
   }
   function tick(a,t,dt){
    const frog=a.species===2,mine=soul?.q===a.actor;
    a.pulse=Math.max(0,a.pulse-dt);
    if(api.pasture?.tick(a,dt))return;
    if(api.grove?.frame(a,dt))return;
    if(a.species===1){
     a.brace+=(Math.min(1,a.pulse*5)-a.brace)*(1-Math.exp(-dt*13));
     if(a.pulse>1.04)a.intent={dir:a.chargeYaw,walk:0};else a.intent=null;
     return
    }
    if(!mine){
     if(a.work&&!a.work.wild){cancel(a);return}
     // Local wildlife forages when unoccupied. Only chase flying insects,
     // never claim player cargo or break a structure without a driver.
     if(!a.work&&frog&&!a.drive&&!a.leap&&!a.social&&clock>(a.huntAt??8)&&!mp.on&&!war&&!film){
      a.huntAt=clock+7+rand()*6;
      const prey=api.creatures.filter(q=>q.bug&&!q.caughtBy&&!q.hush&&q.root.visible&&dist(a.root.position,q.root.position)<4.1&&Math.abs(q.root.position.y-a.root.position.y)<2.2);
      if(prey.length)a.work={mode:'aim',u:0,wild:true,q:prey[0]}
     }
     if(!a.work){
      if(!frog){const graze=.5-.5*cos(t*.81+a.phase);a.nod=.105*graze;a.wrap=0;a.reach=graze*.73;a.aimTip.set(.39*sin(t*1.26),.19,2.04+.29*graze)}
      return
     }
    }else if(a.work?.wild){cancel(a);return}
    const W=a.work,q=W?.q,load=mine?soul.load:null;
    const origin=frog?new V(0,.81,1.01):new V(0,.97,2.36);
    const sz=load?.halfY||load?.rise||.22;
    const rest=frog?new V(0,.81,1.10+Math.min(.48,sz)):new V(.085*sin(t*2.4),1.03+sz*.36+.042*sin(a.step),2.34+sz*.52);
    if(load&&!W){
     if(load.removed||load.stored||load.root.parent!==scene){soul.load=null;cancel(a);return}
     if(frog)a.jaw=.36;
     else{a.curlR=sz;a.aimTip.copy(rest);a.reach=1;a.wrap=1}
     move(load,rest.clone().applyQuaternion(a.root.quaternion).add(a.root.position),a);return
    }
    if(!W){a.jaw=a.nod=a.reach=a.wrap=0;return}
    W.u+=dt;
    if(W.mode==='aim'){
     if(a.leap)return;
     const p=a.root.position,o=q?q.root.position:groundPt(a,4,.35),D=dist(o,p),dir=Math.atan2(o.x-p.x,o.z-p.z);
     a.intent={dir,walk:frog?0:clamp((D-3.12)*1.4,0,.72)};
     if(W.u>3.6){cancel(a);if(mine)tell('Move within reach.',1.5);return}
     if(Math.abs(norm(dir-a.yaw))>.13||(!frog&&D>3.27))return;
     a.speed=0;W.mode='out';W.u=0;W.goal=q?getP(q):o;soundAt(a,frog?'lick':'reach')
    }
    if(W.mode==='out'){
     if(q)W.goal.copy(getP(q));
     const f=clamp(W.u/(frog?.24:.52)),u=ease(f),end=toLocal(a,W.goal);
     if(frog){
      a.jaw=ease(f*3);a.nod=-.18*sin(f*pi);
      a.tongue(origin.clone().lerp(end,ease((f-.16)/.84)),u)
     }else{
      a.reach=u;a.wrap=0;a.aimTip.copy(end).add(new V(0,(q.halfY||.24)*.7,-.10));
      a.nod=.13*u
     }
     if(f>=1){
      W.mode='in';W.u=0;W.from=W.goal.clone();
      W.got=!!(q&&dist(W.goal,a.root.position)<(frog?7.8:3.7)&&take(a,q));
      if(W.got){soundAt(a,frog?'stick':'grasp');if(mine)pulse_()}
      else if(frog&&mine)tell('Aim near a bug or a small loose piece.',1.45)
     }
     return
    }
    if(W.mode==='in'){
     const f=clamp(W.u/(frog?.32:.60)),u=ease(f);
     const local=toLocal(a,W.from).lerp(W.got&&!q.bug?rest:origin,u);
     local.y+=sin(f*pi)*(frog?.13:.32);
     if(frog){a.jaw=1-.7*u;a.nod=.08*sin(f*pi);a.tongue(local,1)}
     else{a.reach=W.got?1:1-u;a.wrap=u;a.curlR=sz;a.aimTip.copy(local).add(new V(0,sz*.7*(1-u),-.10*(1-u)));a.nod=.13-.20*u}
     if(W.got)move(q,local.applyQuaternion(a.root.quaternion).add(a.root.position),a);
     if(f>=1){
      if(frog)a.tongue(null);a.intent=null;a.work=null;a.nod=0;
      if(W.thenDo&&mine&&load===q)a.work={mode:W.thenDo,u:0,q};
      if(q?.bug&&W.got){a.work={mode:'bug',u:0,q,wild:W.wild};a.jaw=0;soundAt(a,'stick')}
     }
     return
    }
    if(W.mode==='bug'){
     const u=clamp(W.u/.58);a.jaw=.12*sin(u*pi*2);move(q,groundPt(a,.90,.79),a);
     if(u>=1){q.caughtBy=null;q.restUntil=clock+3;q.landed=0;q.fear=2;q.root.position.copy(groundPt(a,1.55,1.42));a.work=null;a.jaw=0;soundAt(a,'spit')}
     return
    }
    if(W.mode==='return'){
     const u=ease(W.u/(frog?.14:.34));
     if(frog){a.tongue(W.from.clone().lerp(origin,u),1-u);a.jaw=.76*(1-u)}
     else a.reach=1-u;
     if(u>=1){a.tongue?.(null);a.work=null}return
    }
    if(!load){cancel(a);return}
    const set=W.mode==='set',u=clamp(W.u/(set?.45:frog?.16:.29));
    if(set){rest.z+=.39*ease(u);rest.y+=(sz-.95-sz*.36)*ease(u)}
    else{rest.z+=ease(u)*(frog?.72:.64);rest.y+=ease(u)*.48}
    if(frog){a.jaw=.76;if(!set)a.tongue(rest,.4)}
    else{a.aimTip.copy(rest);a.wrap=set?1-ease((u-.68)/.32):1-ease((u-.48)/.52)}
    move(load,rest.applyQuaternion(a.root.quaternion).add(a.root.position),a);
    if(u>=1){release(a,set?.36:frog?9.3:8.7);a.work={mode:'return',u:0,from:toLocal(a,rest)};a.pulse=.21}
   }
   api.field={tick,ram,action,find,cancel,sound:soundAt,foot:(a,fore,side)=>{
    soundAt(a,'step');
    if(!a.root.visible||a.speed<2.1||dist(me(),a.root.position)>16)return;
    const p=new V(.51*side,.058,(fore?.73:-.57)+.29).applyQuaternion(a.root.quaternion).add(a.root.position);
    puff(p,-sin(a.yaw)*.45,.12,-cos(a.yaw)*.45,.15+.10*a.brace,{life:.36,grow:1.9,rise:.12,a:.19+.09*a.brace,col:0xe9ba88})
   },interrupt:q=>{if(q.a.grove){api.grove?.stop(q.a);cancel(q.a);if(soul?.q===q)letGo(0)}}};
  }
  // Chip and the three residents use the yard's existing rider links. A
  // pickup changes the rider's anchor until the trunk reaches the saddle.
  const residents=(()=>{
   const herd3=api.bonsai, [ell,mam,bufo]=herd3;
   const chip=()=>D.people.find(p=>p.you);
   const pt=p=>new V(p.pos.x,p.pos.y+shore.Y0,p.pos.z+shore.OZ);
   const here=a=>a.root.position;
   const atLocal=(a,x,y,z)=>new V(x,y,z).applyQuaternion(a.root.quaternion).add(here(a));
   const local=(a,v)=>v.clone().sub(here(a)).applyQuaternion(a.root.quaternion.clone().invert());
   const ease=v=>(v=clamp(v),v*v*(3-2*v)),arc=v=>sin(pi*clamp(v));
   const ready=a=>a&&a.growth===1&&!a.rooted&&!a.apart&&!a.airborne&&!a.seat&&!a.actor.held&&!a.actor.rag&&!a.actor.on&&!a.actor.removed&&!mp.far(a.actor);
   const snack=new T.Group(),heart=new T.Group();
   scene.add(snack,heart);snack.visible=heart.visible=false;
   const B=bag();B.cyl(.137,.13,0,-.09,0,0xda411c,'y',.20,9);B.cyl(.20,.16,0,.05,0,0xff6434,'y',.153,9);
   B.cyl(.045,.09,0,.16,0,0x6b3519);B.box(.19,.055,.115,.10,.18,0,0x8bc831,null,0,0,.24);B.mesh(snack);
   const H=bag();for(const [j,w] of [1,3,5,5,3].entries())for(let i=-(w-1)/2;i<=w/2;i++){
    if(j===4&&i===0)continue;
    H.box(.118,.118,.09,i*.119,j*.119,0,i===-1&&j===3?0xffdbcd:0xf53250)
   }H.mesh(heart);
   let bond=null,request=null,liked=null,next=0,partner=ell,arrived=0;
   const ripe=()=>soul?.p?.you&&soul.load&&api.harvest.includes(soul.load)&&soul.load!==api.harvest[0]?soul.load:null;
   const orchard=api.harvest.map(q=>q.root.position.clone());
   const eaten=new Map();
   function serve(b){
    const q=ripe();if(!q)return;
    soul.load=null;b.fruit=q;
    q.disabled=true;q.root.visible=false
   }
   function sharedMeal(i,k){
    const q=api.harvest[i],a=herd3[k];
    if(!q||!a||!i||q.held||q.stored||q.flight||q.disabled||q===soul?.load)return;
    q.disabled=true;q.root.visible=false;eaten.set(q,clock+12);
    a.meals=(a.meals||0)+1;like(a)
   }
   function replenish(q){
    const v=orchard[api.harvest.indexOf(q)];
    free(q);q.root.position.set(v.x,ground(v.x,v.z)+.045,v.z);
    q.root.quaternion.identity();q.root.scale.setScalar(1);q.root.visible=true;
    federal.move(q,'world');eaten.delete(q)
   }
   const beat=(a,kind)=>{a.behavior=kind;return a};
   function clear(){
    const a=bond?.a;
    if(a){a.reach=a.wrap=a.nod=a.jaw=0;a.tongue?.(null);a.intent=null;a.brace=0;a.speed=0;a.pause=clock+.55}
    if(bond?.fruit&&!bond.fed)replenish(bond.fruit);
    if(bond?.p?.tt)bond.p.tt.arm=undefined;
    snack.visible=false;bond=null;request=null
   }
   function like(a){
    liked=a;heart.visible=true;next=clock+1.27;a.warm=clock+14;
    VOX.animal(a.actor,'idle');pulse_()
   }
   function seat(a,o){
    const k=a.species;
    o.set(0,[2.18,2.42,1.04][k]+.035*sin(a.step*2)*clamp(a.speed/a.run)-.088*(a.coil||a.dip||0),k===2?-.23:-.18);
    if(bond?.a===a&&bond.kind!=='feed'&&bond.seat)o.copy(bond.seat);
    return o
   }
   function adjacent(a,p,front=false){
    const d=a.species===2?1.88:2.68;
    let v=atLocal(a,front?1.20:1.05,0,front?d:d*.65);
    const [x,z]=separate(v.x,v.z,.41);
    if(p.cab){p.cab=null;p.tt.yaw=undefined}
    setAt(p,x,z,Math.atan2(here(a).x-x,here(a).z-z));p.tt.yaw=p.yaw;p.tt.car=null;p.seat=false;p.rag=null;p.limp=false;
    p.vel.x=p.vel.z=p.rv.x=p.rv.z=0;p.fall=0;p.lift=0;p.sup=null;p.task=p.job=null;p.rest=1e12;
    a.pause=clock+3;partner=a;arrived=clock+3
   }
   const nearby=()=>{
    const p=soul?.p;if(!p?.you)return null;
    const x=pt(p);let pick=null,d=7;
    for(const a of herd3)if(ready(a)&&!a.actor.rider){
     const n=dist(x,here(a))-(a===partner?(clock<arrived?1.6:.6):0);
     if(n<d){pick=a;d=n}
    }
    if(pick)partner=pick;return pick
   };
   const framed=a=>{if(soul)soul.cy=a.yaw};
   function off(a){
    const p=chip();clear();if(!p)return;
    if(p.on)unride_(p);
    onFoot();if(soul?.p!==p)return;
    adjacent(a,p);soul.cy=a.yaw;
   }
   function foot(a,first=false){
    const p=chip();
    if(a?.actor.rider?.you)return off(a);
    clear();onFoot();if(!p||soul?.p!==p)return;
    if(a&&ready(a)){partner=a;arrived=clock+3}
   }
   function invite(a,kind){
    if(!ready(a)||a.actor.rider||mp.taken(a.actor)||war||film||bench||hand||roll_y||aboard)return;
    if(bond||request)return;
    const p=chip();if(!p||p.rag||p.on||mp.taken(p))return tell('Chip needs both feet on the ground.',1.7);
    if(soul?.load&&!(kind==='feed'&&ripe()))return tell('Put down the load first.',1.6);
    EASE.halt();api.field.cancel(a);
    if(soul?.q===a.actor){foot(a);if(p.cab||dist(pt(p),here(a))>5)adjacent(a,p,true)}
    if(soul?.p!==p)return;
    partner=a;arrived=clock+5;a.pause=clock+1;
    request={a,p,kind,until:clock+7};a.intent=null;
    if(dist(pt(p),here(a))>4)VOX.toon(p,'poke');
   }
   function begin(a,p,kind){
    request=null;
    if(!ready(a)||soul?.p!==p||p.rag||p.on||a.actor.rider)return;
    const start=pt(p);a.speed=0;a.intent=null;api.field.cancel(a);
    const carry=kind==='lift';
    if(kind!=='feed'){
     if(!rideOn(p,a.actor))return;
     if(soul?.q!==a.actor)beA(a.actor);
     if(soul?.q!==a.actor){unride_(p);return}
     framed(a)
    }
    bond={a,p,delivered:api.pasture?.delivery(a),kind:carry?'lift':kind,u:0,from:local(a,start),seat:null};
    beat(a,bond.kind);a.intent={walk:0,dir:a.yaw};
    if(kind==='feed'){serve(bond);p.yaw=a.yaw+pi;p.tt.arm=1.05;p.tt.ex='grin';p.tt.hold=clock+1.8;snack.visible=!bond.fruit}
    api.field.sound(a,carry?'reach':kind==='feed'?'toss':'hop');
    pulse_()
   }
   function bondStep(a,dt){
    const b=bond,p=b.p,feed=b.kind==='feed',lift=b.kind==='lift',k=a.species;
    if(!ready(a)||p.rag||!p.you||(feed?soul?.p!==p||dist(pt(p),here(a))>5.5:soul?.q!==a.actor||p.on!==a.actor)){clear();return}
    const u=b.u=Math.min(1,b.u+dt/(feed?1.62:lift?2.12:.94));
    a.intent={walk:0,dir:a.yaw};a.speed=0;
    if(feed){
     const start=local(a,pt(p)).add(new V(.1,1.16,-.1)),f=ease((u-.08)/.36);
     const target=new V(0,k===2?.81:1.20,k===2?1.54:2.18);
     const v=b.delivered?local(a,b.delivered).lerp(target,ease(u/.39)):start.lerp(target,f);if(!b.delivered)v.y+=arc(f)*.78;
     const eat=ease((u-.44)/.23);
     v.lerp(new V(0,k===2?.82:1.38,k===2?1.01:1.40),eat);v.y+=.15*arc(eat);
     if(!b.fed){
      const o=b.fruit?.root||snack;
      o.position.copy(atLocal(a,v.x,v.y,v.z));o.visible=true;
      o.rotation.set(b.fruit?0:f*1.3,a.yaw+u*4,0);o.scale.setScalar(1-.98*eat);
      if(b.fruit)o.position.y-=b.fruit.halfY*o.scale.x
     }
     p.tt.arm=1.3*(1-ease((u-.31)/.32));
     a.nod=.16*arc(u/.61)+.065*sin(u*29)*ease((u-.52)*6);a.jaw=arc((u-.29)/.46);
     if(k!==2){a.reach=ease(u/.37)*(1-ease((u-.66)/.34));a.wrap=0;a.aimTip.copy(target).lerp(v,ease((u-.36)/.11))}
     else a.tongue(u>.33&&u<.67?new V(0,.81,1).lerp(v,ease((u-.33)/.11)):null,1);
     if(u>.44&&!b.grab){b.grab=true;api.field.sound(a,k===2?'stick':'grasp')}
     if(u>.65&&!b.fed){b.fed=true;snack.visible=false;
      if(b.fruit){b.fruit.root.visible=false;eaten.set(b.fruit,clock+12);mp.ev('bite',api.harvest.indexOf(b.fruit),k)}
      a.meals=(a.meals||0)+1;api.field.sound(a,'bite');like(a);tell(a===ell?'Tap its back to ride or its trunk for a lift':'Tap its back to climb',4)}
    }else{
     const v=b.seat=b.from.clone(),saddle=new V(0,[2.18,2.42,1.04][k],k===2?-.23:-.18);
     if(lift){
      // Two-stage lift, then a short transfer from the coiled tip onto the back.
      const up=ease((u-.22)/.44),pass=ease((u-.62)/.34);
      v.lerp(new V(.03,2.92,1.70),up);v.z+=.39*arc(up);v.lerp(saddle,pass);v.y+=.53*arc(pass);
      a.nod=.16*arc(u/.42)-.18*arc((u-.28)/.61);a.reach=ease(u/.20)*(1-ease((u-.69)/.31));
      a.aimTip.copy(v).add(new V(0,.22,.06));a.aimTip.z=Math.max(1.69,a.aimTip.z);a.wrap=ease((u-.10)/.14)*(1-ease((u-.62)/.12));a.curlR=.25;
      if(u>.22&&!b.grab){b.grab=true;api.field.sound(a,'grasp');p.tt.ex='shock';p.tt.hold=clock+.75}
      if(u>.63&&!b.sent){b.sent=true;api.field.sound(a,'toss')}
     }else{const side=Math.sign(b.from.x)||1;
      v.lerp(new V(side*(k===2?.83:1.02),saddle.y*.71,.2),ease(u/.53));
      v.lerp(saddle,ease((u-.43)/.57));v.y+=.25*arc(u)+.22*arc((u-.43)/.57);a.dip=.67*arc(u)}
     v.y+=.10*(1-u);
    }
    if(u>=1){
     if(!feed){a.dip=.75;p.tt.ex='grin';p.tt.hold=clock+1.2;api.field.sound(a,'land');pulse_()}
     clear()
    }
   }
   function frame(a,dt){
    
    if(a===ell&&heart.visible){
     const u=1-(next-clock)/1.27;
     if(u>=1||u<0)heart.visible=false;
     else{heart.position.copy(here(liked));heart.position.y+=[2.63,2.92,1.54][liked.species]+u*.81;heart.quaternion.copy(camera.quaternion);heart.scale.setScalar(Math.max(.001,1.2*ease(u*6)*ease((1-u)*4)))}
    }
    if(request?.a===a){
     const r=request,p=r.p;
     if(clock>r.until||soul?.p!==p||!ready(a)||p.rag||p.on||war||film||p.cab){request=null;a.intent=null;return false}
     const z=pt(p),d=dist(z,here(a)),h=Math.atan2(z.x-here(a).x,z.z-here(a).z),goal=a===bufo?1.94:2.67;
     a.intent=null;a.behavior='coming';
     if(!a.leap&&d<goal+.3&&(r.kind==='ride'||abs(norm(a.yaw-h))<.24))begin(a,p,r.kind);
     return true
    }
    if(bond?.a===a){bondStep(a,dt);return true}
    return false
   }
   // Match the animals' speed and direction before entering the normal
   // gait rig. Each one has a home range, a companion and a different
   // response to traffic.
   function think(a,t,dt){
    const P=here(a),k=a.species,frog=k===2;
    a.social=0;
    if(bond?.a===a)return {dir:a.yaw,walk:0};
    if(request?.a===a&&request.kind==='ride')return {dir:a.yaw,walk:0};
    if(request?.a===a){const p=pt(request.p),d=dist(p,P)-(frog?1.94:2.67);
     return{dir:Math.atan2(p.x-P.x,p.z-P.z),walk:d>.17?clamp(d*.64,.29,.84):0}}
    if(a.drive||a.seat||a.airborne||mp.far(a.actor)||war||film||bench||GAMES.on)return null;
    if(api.pasture?.waiting(a))return {dir:a.yaw,walk:0};
    const stop=()=>({dir:a.yaw,walk:0});
    const seek=(p,r,s,desc,goAway=false)=>{
     const x=p.x-P.x,z=p.z-P.z,D=Math.hypot(x,z);a.behavior=desc;
     return{dir:Math.atan2(x,z)+(goAway?pi:0),walk:goAway?s:D<r+.13?0:clamp((D-r)*.54,.16,s)}
    };
    if(a.work)return stop();
    const player=chip(),mine=player?.you&&!player.cab&&!player.on&&soul?.p===player;
    let close=null,delta=Infinity;
    for(const m of machines)if(m.root.visible&&!m.slung&&!m.ride&&abs(m.root.position.y-P.y)<3){
     const dx=P.x-m.x,dz=P.z-m.z,V=m.v||0,fwd=dx*sin(m.yaw)+dz*cos(m.yaw),lateral=dx*cos(m.yaw)-dz*sin(m.yaw);
     const gap=Math.hypot(dx,dz);
     if(gap<delta){delta=gap;close=m}
     if(abs(V)>1&&fwd*V>0&&abs(fwd)<m.l*.6+2.4+abs(V)*.95&&abs(lateral)<m.w*.5+1.45){
      if((a.warned||0)<clock){a.warned=clock+2;VOX.animal(a.actor,'fear');if(frog&&!a.leap)a.bigHop=true}
      const side=lateral>0?1:-1;a.evade={end:clock+.75,dir:m.yaw+side*pi/2}
     }
    }
    if(a.evade?.end>clock){a.behavior='dodge';return{dir:a.evade.dir,walk:.95}}
    if(clock<a.pause){a.behavior='watch';return stop()}
    if(mine&&a.warm>clock&&dist(pt(player),P)<28){
     const p=pt(player),r=frog?2.25:3.24,d=dist(p,P);
     return d<r-.7?seek(p,r,.28,'make room',true):seek(p,r,.71,'follow')
    }
    const cycle=(t+(frog?2:0))%44;
    const other=k===0?(cycle<16?mam:bufo):ell;
    if(close&&delta<5.6&&abs(close.v||0)<.5&&clock>(a.bumpUntil||0)&&!mp.on&&!close.stage){
     if(frog){
      if(!a.leap&&delta<4.6){a.bigHop=true;a.bumpUntil=clock+6;api.field.sound(a,'hop')}
      return seek(close,2,.63,'car hop',true)
     }
     if(delta<4.15&&Math.abs(norm(Math.atan2(close.x-P.x,close.z-P.z)-a.yaw))<.37){
      a.bumpUntil=clock+9;a.sniff=clock+1.22;
      if(k===1)pushCar(a,close,.46);else{VOX.animal(a.actor,'poke');api.field.sound(a,'reach')}
     }
     return seek(close,3.6,.35,'inspect')
    }
    if(a.sniff>clock){a.behavior='sniff';return stop()}
    if(t<3+k*.75){a.behavior='watch';return stop()}
    if(k===1&&t<7.5)return stop();
    if(k===1&&cycle>=15&&cycle<32&&close&&delta<27&&!mp.on){
     return seek(close,3.8,.53,'visit car')
    }
    if(ready(other)&&!other.actor.rider&&((cycle<15&&!frog)||(cycle>=16&&cycle<26&&k!==1))){
     const p=here(other),r=frog||other===bufo?2.85:4.38,d=dist(p,P);
     if(d<18){
      if(d<r-.75)return seek(p,r,.34,'yield',true);
      if(d<r+.45){
       a.social=1;
       if((a.hello||0)<clock){a.hello=clock+5.8;a.greets=(a.greets||0)+1;VOX.animal(a.actor,'idle');if(frog)a.coil=.56}
      }
      return seek(p,r,frog?.49:.37,d<r+.45?'greet':'join')
     }
    }
    if(a.pauseUntil>t){a.behavior='graze';return stop()}
    if(!a.way||a.way.end<t||dist(a.way,P)<.68){
     const h=t*.61+k*2.09,r=frog?3.1:4.3;
     a.way={x:a.homeX+sin(h)*r,z:a.homeZ+cos(h)*r,end:t+5.1};
     a.pauseUntil=t+.62+1.28*rand();return stop()
    }
    return seek(a.way,.42,frog?.48:.43,'browse')
   }
   function pushCar(a,m,strength){
    if(mp.on||m.slung||m.stage||m.ride||m.loaded||m===runner||!m.root.visible||abs(m.v||0)>2)return;
    const p=here(a),h=Math.atan2(m.x-p.x,m.z-p.z);
    m.herdPush={x:sin(h)*strength,z:cos(h)*strength,life:.75};
    a.nudges=(a.nudges||0)+1;api.field.sound(a,'bump');a.dip=.95;VOX.animal(a.actor,'poke')
   }
   function carsStep(dt){
    if(eaten.size)for(const [q,when] of eaten)if(clock>=when||when-clock>12.1)replenish(q);
    for(const m of machines){
     const b=m.herdPush;if(!b)continue;
     if((b.life-=dt)<=0||mp.on||m.slung||m.stage||abs(m.v||0)>2){m.herdPush=null;continue}
     const u=dt*4.9*Math.exp(-4.4*(.75-b.life)),x=m.x+u*b.x,z=m.z+u*b.z;
     const q=separate(x,z,m.w*.5);
     if(Math.hypot(q[0]-x,q[1]-z)<.05&&!WORKS.near(x,m.root.position.y+.6,z,m.w*.5)){m.x=x;m.z=z;m.travel=(m.travel||0)+u*(b.x*sin(m.yaw)+b.z*cos(m.yaw))}
    }
   }
   function react(a,t){
    if(a.drive||a.work||a.actor.rider||request?.a===a||bond?.a===a||a.strike)return;
    const k=a.species;
    if(a.social){
     const n=.5+.5*sin(3.45*t-k*.65);
     a.nod=.16*n;
     if(k===0){a.reach=.84;a.aimTip.set(.18*cos(t*3.8),1.06+.45*n,2.42)}
     if(k===1)a.brace=.39*n;
     if(k===2)a.jaw=n*.5
    }else if(k===0&&a.sniff>clock){
     const s=arc((a.sniff-clock)/1.22);a.reach=s;a.aimTip.set(0,1.05+.40*s,2.87)
    }else if(k===1)a.nod=.06+.082*sin(t*1.84);
    else if(k===2)a.jaw=0
   }
   function ramCar(a,x,z){
    if(mp.on||a.speed<3.2)return;
    for(const m of machines){
     if(!m.root.visible||m.slung||m.ride||m.stage||m.loaded||abs(m.root.position.y-a.root.position.y)>2.3||clock<(m.ramWait||0))continue;
     const dx=x+sin(a.yaw)*2-m.x,dz=z+cos(a.yaw)*2-m.z;
     if(abs(dx*cos(m.yaw)-dz*sin(m.yaw))>m.w*.55+.59||abs(dx*sin(m.yaw)+dz*cos(m.yaw))>m.l*.55+.44)continue;
     m.ramWait=clock+1.2;
     knock(m,12,new V(x+sin(a.yaw)*2,m.root.position.y+.88,z+cos(a.yaw)*2),true);
     if(m===runner||abs(m.v||0)>2){m.v*=.50;a.dip=.9;api.field.sound(a,'bump')}
     else pushCar(a,m,2.12);
     a.pulse=.09;a.speed*=.23;pulse_()
    }
   }
   function stop(a){
    if(a&&a!==bond?.a&&a!==request?.a)return;
    clear()
   }
   return{ripe,sharedMeal,foot,off,frame,think,react,nearby,seat,invite,ramCar,carsStep,stop,framed,
    get active(){return bond||request},get partner(){return partner},get mounted(){return chip()?.on?.a},get current(){return soul?.q?.a?.grove?soul.q.a:null}}
  })();
  api.grove=residents;
  addEventListener('visibilitychange',()=>{if(document.hidden){
   EASE.halt();for(const s of sticks_.values())freeStick(s);sticks_.clear();aimP=touch=null;
   D.ctl.throttle=D.ctl.steer=0;for(const k of ['w','a','s','d'])keys[k]=WIDE.kb[k]=0
  }else{last=0;carry=0}});
  // The orchard is the same scene and simulation. Gestures operate on its
  // actual cargo, rider links, vehicle kits and destructible construction.
  const pasture=api.pasture=(()=>{
 // Limit the close camera to geometry around Chip. Undo the visibility mask
 // after each render so distant actors can still move, collide and be ridden.
 const cutList=[],hidden=[],noShade=[],worldBox=new T.Box3(),inst=new T.Matrix4();
 // Clip large batches per camera. Socket addresses, destruction,
 // physics and multiplayer continue to use the unmodified arrays.
 const cuts=[],packs=[],clipped=[],packed=[],clipMatrix=new T.Matrix4(),localView=new T.Frustum();
 const ball=new T.Sphere();
 function indexView(o){
  const src=o.geometry,geo=new T.BufferGeometry(),ix=src.index;
  for(const [k,v] of Object.entries(src.attributes))geo.setAttribute(k,v);
  geo.boundingSphere=src.boundingSphere;geo.boundingBox=src.boundingBox;
  geo.setIndex(new T.BufferAttribute(new ix.array.constructor(ix.count),1).setUsage(T.DynamicDrawUsage));
  const ranges=[],p=src.attributes.position;
  // Local runs keep the original triangle order and share all vertex data.
  for(let i=0;i<ix.count;i+=384){
   const end=Math.min(i+384,ix.count),box=new T.Box3(),v=new V();
   for(let j=i;j<end;j++)box.expandByPoint(v.fromBufferAttribute(p,ix.array[j]));
   ranges.push({i,end,box,on:false})
  }
  cuts.push({o,src,geo,ranges,version:-1})
 }
 function clipIndex(c){
  const {o,src,geo,ranges}=c;
  if(!o.visible||o.geometry!==src||!o.parent)return;
  localView.setFromProjectionMatrix(clipMatrix.multiplyMatrices(pm,o.matrixWorld));
  const ix=src.index;let dirty=c.version!==ix.version;
  for(const r of ranges){
   const on=localView.intersectsBox(r.box);
   if(on!==r.on){r.on=on;dirty=true}
  }
  if(dirty){
   let n=0;const dst=geo.index;
   for(const r of ranges)if(r.on){
    dst.array.set(ix.array.subarray(r.i,r.end),n);n+=r.end-r.i
   }
   geo.setDrawRange(0,n);c.version=ix.version;
   if(n){dst.updateRange.count=n;dst.needsUpdate=true}
  }
  if(!geo.drawRange.count){o.visible=false;hidden.push(o);return}
  o.geometry=geo;clipped.push(c)
 }
 function clipInstances(c,projection=pm){
  const {o}=c;
  if(!o.visible||!o.parent||!o.count||o.instanceMatrix!==c.src)return;
  const {src,col}=c,mat=src.array,sphere=o.geometry.boundingSphere;
  const n=o.count;
  if(n>src.count||o.instanceColor!==col)return;
  localView.setFromProjectionMatrix(clipMatrix.multiplyMatrices(projection,o.matrixWorld));
  let count=0,diff=c.version!==src.version||c.tint!==col?.version;
  for(let i=0;i<n;i++){
   inst.fromArray(mat,i*16);
   ball.copy(sphere).applyMatrix4(inst);
   if(!ball.radius||!localView.intersectsSphere(ball))continue;
   if(c.ids[count]!==i){diff=true;c.ids[count]=i}
   count++
  }
  if(!count){o.visible=false;hidden.push(o);c.version=-1;return}
  if(count===n){c.version=-1;return}
  if(diff||c.count!==count){
   for(let j=0;j<count;j++){
    const i=c.ids[j];
    for(let k=0;k<16;k++)c.m.array[16*j+k]=mat[16*i+k];
    if(col)for(let k=0;k<3;k++)c.rgb.array[3*j+k]=col.array[3*i+k]
   }
   c.version=src.version;c.tint=col?.version;c.count=count;
   c.m.updateRange.count=16*count;c.m.needsUpdate=true;
   if(col){c.rgb.updateRange.count=3*count;c.rgb.needsUpdate=true}
  }
  c.n=n;o.count=count;o.instanceMatrix=c.m;o.instanceColor=c.rgb;packed.push(c)
 }
 function packView(o){
  const src=o.instanceMatrix,col=o.instanceColor;
  if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
  const buffer=k=>new T.InstancedBufferAttribute(new Float32Array(src.count*k),k).setUsage(T.DynamicDrawUsage);
  packs.push({o,src,col,m:buffer(16),rgb:col?buffer(3):null,ids:new Uint32Array(src.count),version:-1})
 }

 const surveyMatrix=new T.Matrix4();
 function survey(cam,roots){
  if(!handheld||!scanned)return;
  surveyMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  for(const c of packs){
   let root=c.o;
   while(root.parent&&root.parent!==scene)root=root.parent;
   if(roots.includes(root))clipInstances(c,surveyMatrix)
  }
 }
 let scanned=false;
 function mask(){
  if(!scanned){
   scene.updateMatrixWorld(true);
   scene.traverse(o=>{
    const g=o.geometry;
    if(!g||o.userData.cell||o===land||!o.isMesh)return;
    let n=o.name||o.parent?.name||'';
    if(o.isInstancedMesh&&o.count>=14&&(o.count*(g.index||g.attributes.position).count>9000)&&
       !Object.values(g.attributes).some(a=>a.isInstancedBufferAttribute)&&!o.material.isShaderMaterial&&
       !/The cast|Loose bricks/.test(n))packView(o);
    if(!o.isInstancedMesh&&g.index&&(n==='Creek Salvage'||n==='Fluted trunks'||n==='Pasture snags'))indexView(o);

    if(o.isInstancedMesh){
     if((o.count>=100||n==='The edge')&&/Meadow|Mill|Lost railway|Windfall|crown-|The edge/.test(n)){/* a hill goes out of the picture with its stones and its trunks, or they hang in the sky */
      if(!g.boundingBox)g.computeBoundingBox();
      const b=new T.Box3();
      for(let i=0;i<o.count;i++){o.getMatrixAt(i,inst);b.union(worldBox.copy(g.boundingBox).applyMatrix4(inst))}
      cutList.push({o,b,group:n});
     }else if(n==='Under water'||n==='Railroad')cutList.push({o,group:n});
     return
    }
    if(g.attributes?.position?.count<320&&!o.castShadow)return;
    if(!g.boundingBox)g.computeBoundingBox();
    if(!g.boundingBox||g.boundingBox.isEmpty())return;
    if(!o.frustumCulled&&!o.name&&!o.parent?.name&&g.boundingBox.getSize(new V()).length()<.01)return;
    if(n==='Loose bricks'||n==='The cast')return;
    if(o.isSkinnedMesh){
     if(n==='Water animal'||o.parent?.name==='Under water')cutList.push({o,group:'Under water'});
     return
    }
    cutList.push({o,b:g.boundingBox,group:n})
   });scanned=true
  }
  scene.updateMatrixWorld(true);
  for(const {o,b,group} of cutList){
   if(!o.visible||!o.parent)continue;
   let hide=group==='Under water'&&focus.z<82&&Math.hypot(focus.x-35,focus.z+59)>34;
   if(group==='Railroad'&&o.isInstancedMesh&&focus.z>22&&Math.abs(focus.x)<22)hide=true;
   
   let d=0;
   if(!hide&&b){
    worldBox.copy(b).applyMatrix4(o.matrixWorld);
    d=worldBox.distanceToPoint(focus);
    hide=d>Math.max(26,api.sight.value*1.12)||d>8&&!cone.intersectsBox(worldBox)
   }
   if(hide){o.visible=false;hidden.push(o)}
   else if(o.castShadow&&(d>6||o.isInstancedMesh&&o.count>100||group==='Fluted trunks')){o.castShadow=false;noShade.push(o)}
  }
  for(const c of cuts)clipIndex(c);
  for(const c of packs)clipInstances(c);
 }
 function restore(){
  for(const c of clipped)c.o.geometry=c.src;
  for(const c of packed){c.o.count=c.n;c.o.instanceMatrix=c.src;c.o.instanceColor=c.col}
  clipped.length=packed.length=0;
  for(const o of hidden)o.visible=true;for(const o of noShade)o.castShadow=true;hidden.length=noShade.length=0}
   const [elephant,mammoth,toad]=api.bonsai, herd3=api.bonsai;
   const G=api.grove,place=a=>a.root.position;
   let task=null,dragging=null,meal=null;
   const unit=new V(0,1,0);
   const valid=()=>!war&&!film&&!bench&&!whole&&!CRANE.on&&!studio.on&&!GAMES.on&&!GAMES.picking&&!LEARN.on&&!roll_y&&!aboard&&!choosing&&!helm&&!hand&&!part;
   const active=()=>valid()&&!!(soul?.p?.you||G.current);
   const chip=()=>D.people.find(p=>p.you);
   const person=()=>{const p=chip();return new V(p.pos.x,p.pos.y+shore.Y0,p.pos.z+shore.OZ)};
   const local=(a,x,y,z)=>new V(x,y,z).applyQuaternion(a.root.quaternion).add(place(a));
   const mouth=a=>a===toad?local(a,0,.8,1.04):local(a,0,a===elephant?1.24:1.5,1.54);
   const trunk=a=>a.tipPoint?a.muzzle.localToWorld(a.tipPoint.clone().sub(a.muzzle.position)):mouth(a);
   const back=a=>local(a,0,[2.1,2.43,1][a.species],-.2);
   const hint=(text,t=3)=>tell(text,t);
   const caption=mk('span','',S);caption.id='orchardNote';caption.hidden=true;
   const marker=new T.Mesh(new T.RingGeometry(.27,.31,32),new T.MeshBasicMaterial({color:0xffe294,transparent:true,depthWrite:false,side:T.DoubleSide}));
   marker.rotation.x=-pi/2;scene.add(marker);marker.visible=false;
   const screen=v=>{const u=v.clone().project(camera),r=view.getBoundingClientRect();return {x:r.left+(u.x+1)*r.width/2,y:r.top+(1-u.y)*r.height/2,visible:Math.abs(u.z)<1}};
   const gap=(x,y,v)=>{const p=screen(v);return p.visible?Math.hypot(x-p.x,y-p.y):Infinity};
   const scale=v=>view.clientHeight/(2*camera.position.distanceTo(v)*Math.tan(camera.fov*pi/360));
   function creature(x,y,food=false){
    let best=null,d=1;
    for(const a of herd3){
     if(a.rooted||a.growth<1||a.actor.removed||a.apart||a.actor.held||!a.root.visible)continue;
     const k=a.species,w=scale(place(a));
     const test=(q,r,id)=>{const cost=gap(x,y,q)/Math.max(food?41:24,r*w);if(cost<d){d=cost;best={a,id}}};
     test(mouth(a),food?1.5:.67,'face');
     if(k!==2){test(trunk(a),food?1.2:.58,'trunk');test(mouth(a).lerp(trunk(a),.48),.58,'trunk')}
     test(back(a),k===2?.8:.92,'back');
     test(local(a,0,k===2?.56:1.28,-.3),k===2?1.15:1.44,'body');
     test(local(a,0,k===2?.6:1.4,.84),k===2?.75:1,'body')
    }
    return best
   }
   function fruit(x,y){
    let q=null,d=1;
    for(const t of api.harvest.slice(1)){
     if(t.flight||t.disabled||t.held||t.stored||!t.root.visible||t.root.parent!==scene)continue;
     const v=t.root.position.clone();v.y+=t.halfY;
     const z=gap(x,y,v)/Math.max(28,t.radius*1.5*scale(v));if(z<d){d=z;q=t}
    }
    return q
   }
   // One shared petal pool for all three animal rigs.
   const leaves=new T.InstancedMesh(new T.BoxGeometry(.072,.055,.13),new T.MeshBasicMaterial(),72);
   const petal=new T.Object3D();leaves.frustumCulled=false;scene.add(leaves);
   for(let i=0;i<72;i++)leaves.setColorAt(i,new T.Color([0xffed88,0x9fffaa,0xff9dcc,0xfff9da][i%4]));
   // The grove has one travelling spirit per species. Trees retain their own
   // geometry and a stable address even after moving across the map.
   const trees=[],changed=new Set(),names=['Elephant','Mammoth','Toad'];
   const standing=t=>t&&!t.live&&(!t.wood||t.wood.anchored&&!t.wood.removed);
   function initTrees(){
    const add=(x,z,h,fields)=>{
     const p=new V(x,ground(x,z),z);
     trees.push({id:trees.length,p,origin:p.clone(),h,amount:1,rev:0,preferred:0,...fields})
    };
    for(const a of herd3)add(place(a).x,place(a).z,3.44,{mini:a,preferred:a.species,yaw:a.yaw});
    for(const w of api.salvage.targets())if(w.kind==='tree')add(w.point.x,w.point.z,w.h||3.36,{wood:w,preferred:w.name==='Pine'?1:w.name==='Fig tree'?2:0});
    for(const b of yardSections.bluff)add(b.x,b.z,b.h+1,{bluff:b,preferred:1});
    for(const e of yardSections.edge)add(e.x,e.z,e.h,{edge:e,preferred:e.pine?1:0})
   }
   // Snapshot only when a bonsai first lends its rig to another tree.
   function splitBonsai(a){
    const t=trees[a.species];if(t.copy)return;
    const group=t.copy=new T.Group();
    group.position.copy(t.p);scene.add(group);a.root.updateWorldMatrix(true,true);
    const rel=new T.Matrix4().makeTranslation(-t.p.x,-t.p.y,-t.p.z);
    a.root.traverse(m=>{
     if(!m.isMesh||!m.name.includes(' / '))return;
     const geo=new T.BufferGeometry();
     for(const [key,attr] of Object.entries(m.geometry.attributes))geo.setAttribute(key,key==='position'?attr.clone():attr);
     geo.setIndex(m.geometry.index);geo.computeBoundingSphere();
     const copy=new T.Mesh(geo,m.material);
     copy.matrix.multiplyMatrices(rel,m.matrixWorld);copy.matrixAutoUpdate=false;
     copy.castShadow=copy.receiveShadow=true;group.add(copy)
    });
    a.hibernating=true
   }
   function plant(t,x,z,u){
    if(t.amount===u&&t.p.x===x&&t.p.z===z)return;
    changed.add(t);t.amount=u;
    const p=t.p.set(x,ground(x,z),z);
    if(t.wood)api.salvage.transplant(t.wood,x,z,u);
    else if(t.mini){
     t.copy.position.copy(p);t.copy.visible=u>0;t.copy.scale.setScalar(Math.max(u,.001))
    }else if(t.bluff){
     const b=t.bluff;
     if(!b.parts)b.parts=[[b.K,b.k],...[0,1,2,3].map(j=>[b.P,b.a+j])].map(([m,i])=>{
      const mat=new T.Matrix4();m.getMatrixAt(i,mat);return [m,i,mat]
     });
     const shift=new T.Matrix4().makeScale(u,u,u);
     shift.setPosition(x-b.x*u,p.y-b.y*u,z-b.z*u);
     for(const [m,i,mat] of b.parts){m.setMatrixAt(i,inst.multiplyMatrices(shift,mat));m.instanceMatrix.needsUpdate=true}
     Object.assign(b.disc,{x,z,r:u===1?.45:0});
     const i=obstacles.indexOf(b.disc);
     if(u<1&&i>=0)obstacles.splice(i,1);
     if(u===1&&i<0)obstacles.push(b.disc)
    }else{
     const e=t.edge,g=yardSections.horizon.geometry,pos=g.attributes.position;
     if(!e.local)e.local=Array.from({length:12},(_,i)=>new V().fromBufferAttribute(pos,e.offset+i).sub(t.origin));
     e.local.forEach((v,i)=>pos.setXYZ(e.offset+i,x+u*v.x,p.y+u*v.y,z+u*v.z));pos.needsUpdate=true
    }
   }
   function moveSpirit(a,x,z,yaw){
    a.yaw=yaw;a.root.rotation.set(0,yaw,0);a.gy=ground(x,z);place(a).set(x,a.gy,z);
    a.actor.far=null;a.speed=0;a.way=a.intent=a.strike=a.leap=null;a.bigHop=false;
    a.homeX=a.tx=x;a.homeZ=a.tz=z;a.pause=clock+6;a.rest=6
   }
   function grow(a){
    const t=a.seed;if(!t)return;
    const u=t.mini===a?+(a.growth>0):sm(0,.34,a.growth);
    a.root.scale.setScalar(Math.max(.001,u));
    plant(t,t.p.x,t.p.z,1-u);
    if(a.rooted&&!a.growth){
     a.seed=t.live=null;a.hibernating=true;a.root.visible=false;a.root.scale.setScalar(1)
    }
   }
   function settle(a,x,z){
    const t=a.seed;if(!t)return;
    plant(t,x,z,1);t.live=a.seed=null;
    a.hibernating=true;a.root.visible=false;a.root.scale.setScalar(1);
    a.rooted=true;a.growth=0;a.bloom(0)
   }
   function resetTrees(){
    for(const a of herd3){
     if(a.seed){
      const t=a.seed;
      if(t.wood&&!t.wood.graft){
       a.seed=t.live=null;a.rooted=true;a.growth=0;a.bloom(0);a.root.scale.setScalar(1)
      }else settle(a,t.origin.x,t.origin.z)
     }
     const t=trees[a.species];if(!t)continue;
     moveSpirit(a,t.origin.x,t.origin.z,t.yaw);a.epoch=0;a.hibernating=!!t.copy
    }
    for(const t of changed){
     if(t.wood&&!t.wood.graft){t.amount=1;t.p.copy(t.origin)}
     else plant(t,t.origin.x,t.origin.z,1);
     t.rev=0;t.live=null
    }
    changed.clear()
   }
   // Host serialises each exchange. Per-tree and per-spirit revisions allow
   // simultaneous casts elsewhere without a stale drag taking someone's ride.
   function applySeed(k,id,root,x,z,yaw,epoch,rev,quiet=false){
    const a=herd3[k],t=trees[id];
    if(!a||!t||epoch<=(a.epoch||0)||![x,z,yaw].every(Number.isFinite))return;
    splitBonsai(a);if(t.mini)splitBonsai(t.mini);
    a.epoch=epoch;t.rev=rev;changed.add(t);
    if(root){
     if(a.seed!==t)return;
     moveSpirit(a,x,z,yaw);plant(t,x,z,0);
     form(a,true,quiet);grow(a)
    }else{
     if(a.seed){a.seed.rev++;settle(a,x,z)}
     a.seed=t;t.live=a;a.hibernating=false;
     moveSpirit(a,t.p.x,t.p.z,yaw);
     form(a,false,quiet);grow(a)
    }
   }
   function authorize(u,k,id,root,epoch,rev,x,z,yaw){
    if(!Number.isInteger(k)||!Number.isInteger(id)||![x,z,yaw].every(Number.isFinite)||abs(x)>165||abs(z)>315)return;
    const a=herd3[k],t=trees[id];
    if(!a||!t||(a.epoch||0)!==epoch||t.rev!==rev||a.apart||a.actor.removed||a.actor.held||a.actor.rag||a.actor.rider||a.work)return;
    if(root?a.seed!==t||a.rooted:!standing(t)||a.seed&&a.rooted)return;
    const other=mp.taken(a.actor);if(other&&other.id!==u)return;
    if(root&&Math.hypot(x-place(a).x,z-place(a).z)>8)return;
    if(!root){x=place(a).x;z=place(a).z}
    const event=[k,id,!!root,x,z,yaw,epoch+1,rev+1];
    applySeed(...event);mp.ev('seed',...event);return true
   }
   function request(a,t,root,yaw=a.yaw){
    if(!t||a.actor.held||a.actor.rider||a.airborne||a.actor.rag||a.work||a.leap||a.apart||a.actor.removed||mp.taken(a.actor)||a.seed&&a.growth!==1)return false;
    const args=[a.species,t.id,root,a.epoch||0,t.rev,place(a).x,place(a).z,yaw];
    if(mp.on&&!mp.host){mp.ev('seedAsk',...args);return true}
    return authorize(mp.uid,...args)
   }
   function syncTrees(to){
    const map=Array.from(changed,t=>[t.id,t.p.x,t.p.z,t.rev]);
    to('forest',map,herd3.map(a=>[a.epoch||0,a.rooted?-1:a.seed?.id??-1,place(a).x,place(a).z,a.yaw]))
   }
   function loadTrees(map,actors){
    if(!Array.isArray(map)||map.length>trees.length||!Array.isArray(actors)||actors.length!==3)return;
    resetTrees();
    for(const [id,x,z,r] of map){
     const t=trees[id];if(!t||![x,z,r].every(Number.isFinite))continue;
     if(t.mini)splitBonsai(t.mini);plant(t,x,z,1);t.rev=r;changed.add(t)
    }
    actors.forEach(([epoch,id,x,z,yaw],k)=>{
     const a=herd3[k],t=trees[id];
     if(!t){a.epoch=epoch;return}
     applySeed(k,id,false,x,z,yaw,epoch,t.rev,true);moveSpirit(a,x,z,yaw)
    })
   }
   const guide='← Elephant    ↑ Mammoth    Toad →';
   function treeAt(x,y,driving){
    const o=me();let best=null,score=1;
    for(const t of trees){
     const p=t.p;
     if(driving&&!t.mini||abs(o.x-p.x)>29||abs(o.z-p.z)>29||!standing(t)||dist(o,p)>29)continue;
     const h=t.h,b=screen(p),c=screen(p.clone().addScaledVector(unit,h*.87));
     if(!b.visible||!c.visible)continue;
     const dx=c.x-b.x,dy=c.y-b.y;
     const f=clamp(((x-b.x)*dx+(y-b.y)*dy)/(dx*dx+dy*dy+.01),.08,1);
     const d=Math.hypot(x-b.x-f*dx,y-b.y-f*dy);
     const width=t.mini?.65+.74*f:t.wood?.name==='Fig tree'?.52+f*1.32:h*(.052+.169*sm(.25,.7,f));
     const cost=d/Math.max(17,scale(p)*width)+.003*dist(o,p);
     if(cost<score){score=cost;best=t}
    }
    return best
   }
   function choice(d){
    if(Math.hypot(d.dx,d.dy)<24)return d.tree.preferred;
    if(abs(d.dx)>abs(d.dy))return d.dx<0?0:2;
    return d.dy<0?1:-1
   }
   function preview(w,h){
    const d=dragging;if(!d?.tree)return;
    const rect=view.getBoundingClientRect(),X=x=>(x-rect.left)*w/rect.width,Y=y=>(y-rect.top)*h/rect.height;
    const k=choice(d),moved=Math.hypot(d.dx,d.dy)>=24;
    const col=k<0?'#ffc4ab':['#ffe58c','#ffd2af','#baffbc'][k];
    g.save();g.strokeStyle=col;g.lineWidth=2;g.shadowColor='#13231a';g.shadowBlur=4;
    g.beginPath();g.arc(X(d.x0),Y(d.y0),19+2*sin(clock*7),0,pi*2);g.stroke();
    if(moved){
     g.beginPath();g.moveTo(X(d.x0),Y(d.y0));g.lineTo(X(d.x),Y(d.y));g.stroke()
    }
    const label=moved?(k<0?'Cancel':names[k]):guide;
    const x=moved?clamp(X(d.x),64,w-64):w/2,y=clamp(Y(Math.min(d.y,d.y0))-61,55,h-48);
    g.font='bold '+(moved?19:Math.min(16,w/20))+'px system-ui';g.textAlign='center';g.textBaseline='middle';
    g.strokeStyle='#13231a';g.lineJoin='round';g.lineWidth=5;g.strokeText(label,x,y);g.fillStyle=col;g.fillText(label,x,y);g.restore()
   }
   function form(a,asTree,quiet=false){
    if(!a||a.apart||a.rooted===asTree)return;
    a.rooted=asTree;a.speed=0;a.intent=null;a.strike=null;a.pulse=a.brace=0;a.leap=null;
    if(quiet){a.growth=asTree?0:1;a.bloom(a.growth);return}
    a.cast=clock;a.homeX=place(a).x;a.homeZ=place(a).z;a.pause=clock+6;
    api.field.sound(a,asTree?'toss':'reach');
    pulse_()
   }
   function cast(a,root,t=a.seed){
    if(!soul?.p?.you)return;
    const yaw=root?a.yaw:t.mini?t.yaw:Math.atan2(person().x-t.p.x,person().z-t.p.z);
    if(!request(a,t,root,yaw)){hint('That spirit is busy',2);return}
    mp.claim(a.actor,9);
    const p=soul.p;p.yaw=Math.atan2(place(a).x-person().x,place(a).z-person().z);
    p.tt.arm=1.4;p.tt.ex='grin';p.tt.hold=clock+1.4;
    caster={p,a,time:clock};hint(root?'Swipe on a tree to wake it':'Drag fruit to its mouth',3.3)
   }
   let caster=null;
   function seasons(dt){
    if(caster&&(clock-caster.time>1.35||soul?.p!==caster.p)){caster.p.tt.arm=undefined;caster=null}
    let n=0;
    for(const a of herd3){
     if(a.apart||a.actor.removed)continue;
     if(a.hibernating){a.shadow.position.y=-100;continue}
     const target=a.rooted?0:1;
     if(a.growth!==target){
      a.growth=clamp(a.growth+(target?1:-1)*Math.min(dt,.07)/1.42);
      a.bloom(a.growth);
      grow(a);
      if(a.growth===target){
       a.pause=clock+5.5;a.warm=0;
       if(dist(place(a),me())<20){api.field.sound(a,'land');if(target)VOX.animal(a.actor,'idle')}
      }
     }
     if((a.growth===1&&!a.rooted)||dist(place(a),me())>38)continue;
     const t=a.growth,k=Math.sin(t*pi),o=place(a);
     for(let j=0;j<(k>.03?24:7);j++){
      const h=j*2.4+clock*(1.12+k*2),r=1.04+.31*sin(h*2+j)+k;
      petal.position.set(o.x+r*cos(h),o.y+.41+((clock*.37+j*.138)%1)*2.93,o.z+r*sin(h));
      if(caster?.a===a&&j%3===0)petal.position.lerp(person().addScaledVector(unit,1.32),clamp(1.1-(clock-caster.time)*1.75+j*.014));
      petal.rotation.set(h,h*2.3,h*.6);petal.scale.setScalar(.67+.46*sin(h+j)+k*.84);petal.updateMatrix();
      leaves.setMatrixAt(n++,petal.matrix)
     }
    }
    leaves.visible=!!n;leaves.count=n;if(n)leaves.instanceMatrix.needsUpdate=true
   }
   function stepOut(){
    if(soul||helm||aboard||foot||tether.held||driver.slung||abs(driver.v)>2.4)return;
    EASE.halt();driver.v=0;driver.exitSide=0;
    let nearest=10;
    for(const a of herd3){
     const o=place(a),d=dist(o,driver);
     if(d<nearest){nearest=d;driver.exitSide=Math.sign((o.x-driver.x)*cos(driver.yaw)-(o.z-driver.z)*sin(driver.yaw))}
    }
    beP.said=1;onFoot();
    hint(guide,5)
   }
   function door(m){
    if(mp.taken(m))return busy_(mp.taken(m));
    if(!soul?.p?.you||G.active||m.slung||m.stage||abs(m.v)>2.4)return;
    task=null;
    const p=person(),side=Math.sign((p.x-m.x)*cos(m.yaw)-(p.z-m.z)*sin(m.yaw))||1;
    const r=(m.w*.5+.89)*side;
    const x=m.x+cos(m.yaw)*r,z=m.z-sin(m.yaw)*r;
    EASE.send(x,z,.84,()=>{
     if(!soul?.p?.you||dist(person(),m)>m.w*.5+2.1||m.slung||m.stage||mp.taken(m)||abs(m.v)>2.4)return;
     mp.claim(m);const pos=person();chip().tt.vault={start:clock,x:pos.x,y:pos.y,z:pos.z,inbound:true};be(()=>pick(m.i))();hint('Back at the wheel',1.35);pulse_()
    })
   }
   function vehicle(x,y){
    const ray=rayAt(x,y).clone();let d=Infinity,v=null;
    for(const m of machines){
     if(!m.root.visible||m.stage||m.slung||m.ride||m.loaded)continue;
     const w=m.w*.5+.14,l=m.l*.49,localRay=ray.clone();localRay.origin.sub(m.root.position).applyAxisAngle(unit,-m.yaw);localRay.direction.applyAxisAngle(unit,-m.yaw);
     const p=localRay.intersectBox(new T.Box3(new V(-w,0,-l),new V(w,2.5,l)),new V());
     if(p&&p.distanceTo(localRay.origin)<d){d=p.distanceTo(localRay.origin);v=m}
    }return v
   }
   function point(p){marker.position.copy(p);marker.position.y=ground(p.x,p.z)+.065;marker.visible=true;marker.material.opacity=.95;marker.scale.setScalar(1)}
   function aim(p,a,kind,extra){
    EASE.halt();task={p,a,kind,extra,end:clock+10};
    if(!a)point(p);
    if(a){a.pause=clock+2;VOX.animal(a.actor,'poke')}
   }
   function approach(a,kind){
    if(a.actor.rider||G.active||a.airborne)return;
    aim(place(a),a,kind);
   }
   function feed(a,t){
    meal={a,t,spot:mouth(a),end:clock+9};soul.load=t;
    aim(place(a),a,'feed')
   }
   function drop(t,p){
    if(soul?.load===t)soul.load=null;
    free(t);t.root.visible=true;t.root.position.copy(p);t.root.position.y=ground(p.x,p.z)+.035;
    t.root.quaternion.identity();tether.launch(t,new V(0,.34,0));federal.move(t,'world')
   }
   function resetInput(){
    if(dragging?.fruit)drop(dragging.fruit,dragging.from);
    if(meal&&soul?.load===meal.t)drop(meal.t,person());
    queued=meal=dragging=task=null;
   }
   function input(X,Y){
    if(G.active)return [0,0];
    if(X||Y){task=null;return [X,Y]}
    if(!task)return [0,0];
    const {a,p,kind,extra}=task,o=G.current?place(G.current):person();
    let goal=p,r=G.current?.63:.33;
    if(a){
     const k=a.species;
     if(kind==='root'){goal=p;r=3.65}
     else if(kind==='ride'){
      if(!task.side){const delta=o.clone().sub(p).applyQuaternion(a.root.quaternion.clone().invert());task.side=delta.x<0?-1:1}
      goal=local(a,task.side*(k===2?1.22:1.56),0,.12);r=.69;
     }else{goal=local(a,0,0,k===2?1.74:2.39);r=.7}
    }else if(kind==='awaken')r=extra.tree.mini?2.78:4.3;else if(kind==='strike')r=[3.04,5.4,5.3][G.current?.species??0];
    const dx=goal.x-o.x,dz=goal.z-o.z,d=Math.hypot(dx,dz);
    if(clock>task.end||a&&(a.airborne||a.actor.rag||a.actor.rider)){
     resetInput();hint('Come a little closer',1.4);return [0,0]
    }
    if(kind==='strike'&&d<r&&G.current?.leap||kind==='root'&&a.leap)return [0,0];
    if(d<r||a&&kind!=='ride'&&dist(p,o)<(a===toad?2.1:2.86)||a&&kind==='ride'&&dist(p,o)<(a===toad?1.55:2.06)){
     task=null;
     if(kind==='awaken'){if(standing(extra.tree))cast(herd3[extra.k],false,extra.tree)}else if(kind==='root')cast(a,true);
     else if(a){G.invite(a,kind);if(!G.active&&meal)resetInput()}
     if(kind==='strike'&&G.current)attack(G.current,p,extra);
     return [0,0]
    }
    const s=clamp(d*.69,.28,1)/d,c=view_===6?camYaw():soul.cy+yaw+(view_===2?(viewCam.f?-1:1)*pi/2:view_===3?pi:0);
    return [(-cos(c)*dx+sin(c)*dz)*s,(sin(c)*dx+cos(c)*dz)*s]
   }
   function directDrag(d){
    const q=creature(d.x,d.y,true),t=d.fruit;
    d.over=q?.a||null;
    const pos=rayAt(d.x,d.y).at(camera.position.distanceTo(d.from),new V());
    pos.y=Math.max(pos.y,ground(pos.x,pos.z)+t.halfY+.08);
    if(d.over)pos.lerp(mouth(d.over),.52);
    t.root.position.copy(pos);t.root.position.y-=t.halfY;t.root.rotation.y=d.dx*.02
   }
   function atPerson(x,y){
    const p=person(),ride=G.mounted;
    for(const j of (ride?[.60,1.03]:[.32,.94,1.48]))if(gap(x,y,p.clone().addScaledVector(unit,j))<Math.max(16,scale(p)*.44))return true;
    return false
   }
   function tap(d){
    const {x,y}=d,mount=G.current;
    if(G.active){
     if(G.mounted&&d.self)G.off(G.mounted);
     else if(G.active.kind==='feed'){const next=creature(x,y);if(next)queued=next}
     return
    }
    const hit=creature(x,y),p=floorAt(x,y,me().y||0);
    if(mount){
     if(d.self){task=null;mount.strike=mount.intent=null;G.off(mount);hint('Tap the truck to walk back · Hold an animal to root it',3);return}
     if(hit?.a===mount){
      if(mount===toad&&hit.id!=='face')jump();
      else api.field.action(mount);
      return
     }
     if(soul.load){api.field.action(mount);return}
     const ray=rayAt(x,y).clone(),wk=WORKS.pick(ray,48);
     let target=wk&&!wk.wk.gone&&!wk.wk.fix?{point:wk.p,part:wk.wk}:null;
     for(const it of items){
      if(!it.body||it.fly||it.vis===false||it.body.kin||it.p.distanceTo(place(mount))>16)continue;
      const h=rayBox(ray,it,.07);
      if(h&&(!target||h.t<target.point.distanceTo(ray.origin)))target={point:ray.at(h.t,new V()),it}
     }
     for(const m of machines){
      if(!m.root.visible||m.slung||m.ride)continue;
      const o=m.root.position.clone();o.y+=.92;
      const pt=ray.intersectBox(new T.Box3().setFromCenterAndSize(o,new V(abs(cos(m.yaw))*m.w+abs(sin(m.yaw))*m.l,2,abs(cos(m.yaw))*m.l+abs(sin(m.yaw))*m.w)),new V());
      if(pt&&(!target||pt.distanceTo(ray.origin)<target.point.distanceTo(ray.origin)))target={point:pt,m}
     }
     if(target){aim(target.point,null,'strike',target);return}
     if(mount!==mammoth){
      const candidates=mount===toad?[...tether.bodies,...api.creatures.filter(q=>q.bug)]:tether.bodies;
      let pick=null,best=45;
      for(const q of candidates){
       if(!q.root?.visible||dist(place(mount),q.root.position)>6.7||!api.field.find(mount,q))continue;
       const d=gap(x,y,q.root.position);if(d<best){best=d;pick=q}
      }
      if(pick){api.field.action(mount,pick);return}
     }
    }else{
     if(hit){approach(hit.a,hit.a===elephant&&hit.id==='trunk'?'lift':'ride');return}
     if(d.self)return
    }
    if(p&&dist(p,me())<34)aim(p,null,'walk');
   }
   function pointer(e){
    const id=e.pointerId,x=e.clientX,y=e.clientY,start=e.type==='pointerdown';
    if(start){
     if(e.target!==view||e.button||!valid()||mp.keypad||hold||shelf||touch||dragging||SPACE.pts.size||tether.held||SW.on||ragOf())return false;
     const driving=!soul&&!foot&&!animal();
     if(!driving&&!active())return false;
     const hit=creature(x,y),self=!driving&&atPerson(x,y);
     const t=!driving&&!G.current&&!G.active&&!meal&&!soul.load&&fruit(x,y);
     const car=!G.current&&vehicle(x,y);
     const tree=!hit&&!car&&!t&&!self&&!G.current&&!G.active&&treeAt(x,y,driving);
     const strike=G.current&&!hit&&!self&&(WORKS.pick(rayAt(x,y).clone(),80)||vehicle(x,y)||pullAt(x,y));
     if(driving){
      const o=driver.root.position.clone().addScaledVector(unit,1.68),range=Math.max(22,scale(o)*1.27);
      const cab=o.clone().addScaledVector(new V(sin(driver.yaw),.4,cos(driver.yaw)),driver.l*.31);
      if(!hit&&!tree&&(abs(driver.v)>2.4||Math.min(gap(x,y,cab),gap(x,y,o),gap(x,y,cab.addScaledVector(unit,.92)))>range))return false
     }else if(!tree&&!hit&&!t&&!strike&&!car&&!(self&&G.current))return false;
     if(hit&&dist(place(hit.a),me())>20&&!car)return false;
     EASE.halt();task=null;
     try{view.setPointerCapture(id)}catch{}
     if(t){const it=cargoIt.get(t);if(it?.body)unbody(it);seize(t);api.field.sound(elephant,'grasp')}
     dragging={id,x,y,x0:x,y0:y,dx:0,dy:0,tree,self,fruit:t,from:t?place(t).clone():null,hit,car,driving,at:e.timeStamp};
     return true
    }
    const d=dragging;if(!d||id!==d.id)return false;
    if(e.type==='pointermove'){
     d.x=x;d.y=y;d.dx=x-d.x0;d.dy=y-d.y0;
     if(d.tree)return true;
     if(d.fruit)directDrag(d);
     else if(Math.hypot(d.dx,d.dy)>12){
      // A drag on a vehicle goes back to the regular parts / camera handler.
      if(!d.hit&&!d.self){
       dragging=null;
       const gi=pullAt(d.x0,d.y0);
       touch={id,x:d.x0,y:d.y0,gi,at:performance.now()-(e.timeStamp-d.at),turning:!gi};
       return false
      }
      d.move=true
     }
     return true
    }
    dragging=null;
    if(e.type!=='pointerup'||!valid()){if(d.fruit)drop(d.fruit,d.from);return true}
    if(d.tree){
     d.dx=x-d.x0;d.dy=y-d.y0;const k=choice(d);
     if(k<0)return true;
     if(d.driving)stepOut();
     if(soul?.p?.you&&standing(d.tree))aim(d.tree.p.clone(),null,'awaken',{tree:d.tree,k});
     return true
    }
    const down=y-d.y0>39&&y-d.y0>abs(x-d.x0);
    if(!d.driving&&!d.fruit&&!G.active&&(down||!d.move&&e.timeStamp-d.at>620)){
     const a=d.hit?.a||(d.self&&G.mounted);
     if(a&&a.seed&&(!G.current||G.mounted===a)){
      if(G.mounted===a)G.off(a);
      if(a.growth===1){a.pause=clock+7;aim(place(a),a,'root')}
      return true
     }
    }
    if(d.fruit){
     const match=creature(x,y,true)?.a;
     if(match&&!match.actor.rider&&match.growth===1&&!mp.taken(match.actor)){
      mp.claim(match.actor,10);feed(match,d.fruit);pulse_()
     }else{const p=floorAt(x,y,0);drop(d.fruit,p&&dist(p,d.from)<12?p:d.from)}
    }else if(!d.move){
     if(d.driving){stepOut();return true}
     if(d.hit&&!G.current&&!G.active){
      const a=d.hit.a;
      if(mp.taken(a.actor)){busy_(mp.taken(a.actor));return true}
      if(a.growth<1)return true;
      mp.claim(a.actor,10);
     }
     if(d.car&&!d.hit&&!d.driving)door(d.car);
     else tap(d)
    }else if(d.self&&!G.current){
     const a=creature(x,y);
     if(a&&a.a.growth===1)approach(a.a,a.id==='trunk'&&a.a===elephant?'lift':'ride')
    }else if(d.hit?.id==='trunk'&&d.hit.a===elephant&&!G.current)approach(elephant,'lift')
    return true
   }
   // A charge drives the normal ram. A swipe is a swept trunk contact.
   // A tongue latches on first and pulls the brick toward the mouth.
   function attack(a,p,target){
    if(a.strike||a.work||a.pulse>0||a.leap)return;
    const o=place(a);a.strike={p:p.clone(),target,t:0,dir:Math.atan2(p.x-o.x,p.z-o.z)};
   }
   function breakAt(a,p,target,r){
    const k=a.species,o=place(a),x=sin(a.yaw),z=cos(a.yaw),sign=k===2?-1:1;
    let count=0;
    if(target?.m){
     const m=target.m;
     if(!m.stage&&!m.slung&&!mp.taken(m)&&dist(m,o)<(k===2?9:6)){
      knock(m,[9.4,12,8.8][k],p,true);
      m.sv={x:x*sign*2.5,z:z*sign*2.5,r:sign*.34};count++
     }
    }else if(target?.part?.seg!=null){cut(target.part.seg,1.35,x,z);count++}
    else count=WORKS.smash(p.x,p.y,p.z,r,[1.55,2.35,1.15][k],sign*x,sign*z);
    for(const b of phys.L.slice()){
     if(!b.user?.length||b.kin||Math.hypot(b.p[0]-p.x,b.p[1]-p.y,b.p[2]-p.z)>r+Math.min(1.8,b.r))continue;
     b.asleep=false;b.v=[x*sign*5,3.8,z*sign*5];b.w=[-z*5,1,x*5];
     phys.onHit(b,[8.2,12,6.3][k],[p.x,p.y,p.z],null);count++
    }
    if(count){a.broken=(a.broken||0)+count;api.field.sound(a,'break');a.dip=.63;pulse_()}
    return count
   }
   function prepare(a,dt){
    if(!a.strike)return;
    if(!active()||G.current!==a||G.active){a.strike=a.intent=null;a.tongue?.(null);return}
    a.intent={dir:a.strike.dir,walk:0}
   }
   function tick(a,dt){
    const b=a.strike;if(!b)return false;
    if(a.leap||abs(norm(a.yaw-b.dir))>.13)return true;
    if(a===mammoth){
     a.strike=a.intent=null;api.field.action(a);return true
    }
    const frog=a===toad,t=b.t+=dt,u=clamp(t/(frog?.68:.82));
    if(!b.call){b.call=true;api.field.sound(a,frog?'lick':'reach')}
    const end=b.p.clone().sub(place(a)).applyQuaternion(a.root.quaternion.clone().invert());
    if(frog){
     a.jaw=Math.sin(pi*u);a.nod=-.14*a.jaw;
     const f=sm(.10,.39,u)*(1-sm(.47,.88,u));
     a.tongue(new V(0,.81,1).lerp(end,f),1)
    }else{
     a.nod=-.22*Math.sin(u*2*pi);a.reach=sm(0,.34,u)*(1-sm(.62,1,u));a.wrap=0;
     a.aimTip.copy(end);a.aimTip.x+=1.4*Math.sin((u-.46)*4.4);a.aimTip.y+=.72*(1-sm(.15,.46,u))
    }
    if(!b.hit&&u>=.46){
     b.hit=true;
     if(dist(place(a),b.p)<(frog?5.9:3.7))breakAt(a,b.p,b.target,frog?.37:.85)
    }
    if(u>=1){a.strike=a.intent=null;a.tongue?.(null);a.jaw=a.reach=a.nod=0}
    return true
   }
   function contact(a,dt){
    const landing=a.wasFlying&&!a.leap;a.wasFlying=!!a.leap;
    if(!active()||G.current!==a||G.active||a.strike||a.work||a.leap||soul.load||clock<(a.nextImpact||0))return;
    const k=a.species;
    if(k===2?!landing:a.speed<1.55)return;
    const o=place(a),z=[1.52,2.03,.72][k],p=local(a,0,.73,z),r=[.82,1.14,.94][k];
    if(k===1&&a.pulse>0)return;
    if(WORKS.near(p.x,p.y,p.z,r)||phys.L.some(b=>b.user?.length&&Math.hypot(b.p[0]-p.x,b.p[2]-p.z)<r+.8)){
     if(breakAt(a,p,null,r))a.nextImpact=clock+.27
    }
    for(const m of machines){
     if(!m.root.visible||m.stage||m.slung||abs(m.root.position.y-o.y)>2.1||dist(m,p)>m.l*.7)continue;
     const dx=p.x-m.x,dz=p.z-m.z;
     if(abs(dx*cos(m.yaw)-dz*sin(m.yaw))<m.w*.5+.52&&abs(dx*sin(m.yaw)+dz*cos(m.yaw))<m.l*.5+.52){
      breakAt(a,p,{m},r);a.nextImpact=clock+.64;break
     }
    }
   }
   let hadMount=false,queued=null;
   function frame(dt){
    seasons(dt);
    if(!active()){if(meal||task||dragging&&!dragging.driving||queued)resetInput();hadMount=false;return}
    if(queued&&!G.active){
     const {a,id}=queued;queued=null;if(!G.current)approach(a,a===elephant&&id==='trunk'?'lift':'ride')
    }
    const mounted=!!G.mounted;
    if(mounted&&!hadMount)hint('Tap a build to smash · Swipe down on your ride to plant',3.7);
    
    hadMount=mounted;
    
    if(marker.visible){marker.scale.addScalar(dt);marker.material.opacity-=dt*1.7;if(marker.material.opacity<0)marker.visible=false}
    if(meal){
     if(meal.t!==soul?.load)meal=null;
     else if(clock>meal.end||(!G.active&&!task))resetInput();
     else{const v=mouth(meal.a);meal.spot.copy(v);meal.t.root.position.copy(v);meal.t.root.position.y-=meal.t.halfY}
    }
   }
   addEventListener('blur',resetInput);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput()});
   return {mask,survey,restore,form,initTrees,trees,resetTrees,request,applySeed,authorize,syncTrees,loadTrees,preview,frame,prepare,tick,contact,input,pointer,
    waiting:a=>active()&&(task?.a===a||!!dragging?.fruit||dist(place(a),me())<3&&!G.current&&!a.warm),
    holdFruit:()=>!!meal&&meal.t===soul?.load,
    delivery:a=>meal?.a===a?meal.spot.clone():null,
    get active(){return active()},
    get inland(){return handheld&&!mp.on&&!api.coop?.linked&&!film&&!whole&&!helm&&!aboard&&!war&&!GAMES.on&&focus.z<65&&camera.position.z<110&&!D.crafts.length&&!SW.on}
   }
  })();
  const groveStart=()=>{
   for(const a of api.bonsai){
    a.actor.empty=a.actor.mass;
    pasture.form(a,true,true)
   }
   pasture.initTrees();
   if((q0.has('bonsai')||q0.has('druid'))&&!['room','join','with','coop','make','rig','garage','walk'].some(k=>q0.has(k))){
    pick(0);place_(-4.45,35.58,pi)();coach=9;powerPaint.said=1;
    tell('Tap the cab to step out · Swipe on any tree',7)
   }
   $('orchardNote').dataset.ready='yes';
  };
 const q0=new URLSearchParams(location.search);const quietStart=['yard','druid','bonsai','room','join','with','coop','rig','park','garage','practice','fine','bench','scans','scrap','press','fire','walk','animal','ride','studs','lastwheel','leonidas','cerebro','make'].some(k=>q0.has(k));
 setTimeout(()=>{resize();LEARN.lay();if(!quietStart)opening();else{hurt.crew();company();coach=.5;coachT=clock+1;const j=q0.get('join');if(j){coach=9;pick(mp.firstFree());mp.join(j)}const wi=q0.get('with');if(wi){coach=9;pick(mp.firstFree());mp.meetAt(wi)}}groveStart()},30);
 return {ev:x=>eval(x),get made(){return made},get soul(){return soul},gearOf,clearBack:s=>{for(const j of junks.filter(j=>(j.p.x>0?1:0)===s)){if(j.body)unbody(j);j.p.set(CRUSH[s].x,ground(CRUSH[s].x,CRUSH[s].z)+1,CRUSH[s].z);j.remote=null}return junks.length},ear:me,mineQ:q=>!!soul&&soul.q===q,get war(){return war},get SPL_t(){return SPL_t},get soulQ(){return soul},get warBody(){return warBody},warTeams,scout,together:mp,cut,cutPier,derail,mendHere,gaps,SEGS,SHARD,subBreak,segAt,SPL,bios,bioOn,bite,leapUp,setCfg,hurtB,flop,SCH,WORKS,POOL,HI,SHOP,XMAS,PAINT,CRANE,SAME,RECORD,GAMES,TEASER,EASE,SIGN,LEARN,RIDE,ED,camYaw,SPACE,VOX,skip,get film(){return film},get star(){return star},get isWhole(){return whole},WIDE,HOUSES,townIn,wc,wetOn,preyB,PRE,AQ,restOf,SW,floorOf,FSH,castLine,yank:yank_,surfOf,TOYS,get pass(){return TOYS.pass},setPass:TOYS.setPass,mob:TOYS.mob,four:TOYS.four,tower:TOYS.tower,bucket:TOYS.bucket,castClick:TOYS.castClick,eyeL:TOYS.eyeL,SCH,bedOf,wetG,subs,subOn,subOff,loot,whale,cine,moment,castAt,aimTo,get aimP(){return aimP},set aimP(v_){aimP=v_},shoot,PIERS,enterSaloon,leaveSaloon,get helm(){return helm},takeBoat:c=>take(c),unb:i=>{if(i.body)unbody(i)},get dio(){return dioOn()},get wet(){return wetOn()},soulNow:()=>soul?.p,get dioA(){return dio.a+yaw},SMK,props,lid,doors,train:tr,cars,rail:RL,trk,stops:STOPS,riders,railed,railOn,railOff,whistle,get aboard(){return aboard},startWar,joinSide,press:press_,getRide,getOff,gearOf,myRoot,useGear,closeWar,get war(){return war},get warBody(){return warBody},get junks(){return junks},get choosing(){return choosing},get keys(){return keysB},goIn,goOut,get bench(){return bench},get joined(){return joined},gnd:(x,z)=>ground(x,z),wat:(x,z)=>wat(x,z),get obst(){return obstacles},spare,undoPiece,setMirror(v_){mirror=v_},getOn,rollOff,bigWheel,get rolling(){return roll_y},setView,jump,get soul(){return soul},get view(){return view_},mountOf,mountM,clickOn,armOf,settle,busy:busy_,kits:kits_,hitThing,phys,bodyFrom,items,joined,missing,burst,takeOff:takeOff_,goHome,brick,ping,pullAt,get hold(){return hold},pre:preStep,unride(h){if(h.on)unride_(h);if(h.rider){const r=h.rider;unride_(r);const V_=new V(rand()*3-1.5,2.6,rand()*3-1.5);isP(r)?hurt.fell(r,V_):hurt.strike(r,V_)}},give,plain,rideOn,kitOf,leapM,get hand(){return hand},frame,cam,breathe,fit,step(dt){pointGo();if(!driver.root.visible){driver.v=driver.side=0;keys.w=keys.s=0}runRoutes(dt);EASE.step(dt);safe_(()=>SIGN.step(dt));safe_(()=>RIDE.step(dt));safe_(()=>LEARN.step(dt));soulStep(dt);apartStep(dt)},get crewSoul(){return !!soul?.p},get soul(){return soul},get clouds(){return clouds},get whos(){return whos},apart,shut,under,leave,beA,beP,onFoot,jump,limp,SHAPES,set shape(i){shape=i},head(x){lean=clamp(x,-.6,.6)},reset(){routes.length=jobs.length=0;drag=aim=part=demo=null;for(const C of clouds.slice()){for(const P of C.L)if(P.mode===4)P.mode=0;gone(C,true)}hand=null;queue.length=0;kitReset();for(const h of[...machines,...herd.targets(),...D.people]){if(h.wv)plain(h);unride_(h)}heal();unsoul();lastKind=null;helm=null},setWhole,opening,skip,endFilm,follow,pressShot,get lead(){return lead},get film(){return film},get helm(){return helm},get whole(){return whole},get near(){return near},get routes(){return routes},get labels(){return labels},px,take,get part(){return part},get slots(){return slots},get built(){return built},showBuild,get told(){return say.classList.contains('on')?say.textContent:''},get star(){return star},sent(){watchPress=clock+6}}
})();
