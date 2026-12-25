 /* ================= EASY HANDS. One stick that is always there: press an arrow and keep the thumb down, no dragging. Or touch the ground and whoever you are goes there.
    One JUMP button. Nothing happens because a thumb rested on the glass. ================= */
 const EASE=(()=>{let used=0,note_=null,go=null,press=null,pulse=0;const auto={kind:'drive',moved:true,auto:true,dx:0,dy:0,X:0,Y:0,t0:0};
  const live=()=>!film&&!bench&&!whole&&!choosing&&!studio.on&&!GAMES.out&&!(war?.over!=null)&&!GAMES.pickingPad&&!mp.keypad;
  const box=()=>{const w=ink.clientWidth,h=ink.clientHeight,wide=w>h,R=wide?56:68;return{x:R+(wide?30:16),y:h-R-(wide?16:26),R}},shown=()=>live()&&!WIDE.fine;
  /* touched on the ring or near it: the middle of the ring is the middle of the stick, so holding an arrow is enough */
  const down=(e,X,Y)=>{if(!shown())return false;const b=box();if(Math.hypot(X-b.x,Y-b.y)>b.R*1.32||[...sticks_.values()].some(s=>s.kind==='drive'))return false;const r=ink.getBoundingClientRect(),s={kind:'drive',fixed:true,m:58/(b.R*.6),x:b.x+r.left,y:b.y+r.top,dx:0,dy:0,X:0,Y:0,hit:null,moved:true,t0:performance.now(),at:e.timeStamp};s.dx=(e.clientX-s.x)*s.m;s.dy=(e.clientY-s.y)*s.m;sticks_.set(e.pointerId,s);setStick(s);press=s;beep(300,.02);return true};
  /* ---------- touch the ground: go there ---------- */
  const halt=()=>{if(!go)return;go=null;sticks_.delete('go');freeStick(auto)},send=(x,z,near_,then)=>{halt();go={x,z,near:near_,then,t:0,best:1e9,bt:0,y:ground(x,z)};auto.X=auto.Y=0;sticks_.set('go',auto);beep(520,.03)};
  const can=()=>live()&&!aboard&&!helm&&!CRANE.on&&!roll_y&&!hold&&!part&&!SW.on&&!ragOf()&&!(soul&&(soul.q||soul.p).on)&&(soul||view_===6&&driver.root.visible&&!tether.held);
  const tap=(cx,cy)=>{if(!can())return false;const h=me(),p=floorAt(cx,cy,ground(h.x,h.z));if(!p)return false;const d=length(p.x-h.x,p.z-h.z);if(d>70||d<.5)return false;if(p.z>158)return false;send(p.x,p.z,soul?.45:2.2);return true};
  const step=dt=>{if(!go||!dt)return;if(!can()||[...sticks_.values()].some(s=>s.kind==='drive'&&s!==auto)||WIDE.kb.w||WIDE.kb.a||WIDE.kb.s||WIDE.kb.d){halt();return}const p=me(),dx=go.x-p.x,dz=go.z-p.z,d=length(dx,dz);go.t+=dt;if(d<go.best-.25){go.best=d;go.bt=0}else go.bt+=dt;if(d<go.near||go.bt>2.4||go.t>25){const f=d<go.near+.6&&go.then;halt();f?.();return}
   const az=view_===2?(viewCam.f?-1:1)*pi/2:view_===3?pi:0,c=!soul||view_===6?camYaw():soul.cy+yaw+az,m=clamp(d/(soul?1.6:7),.35,1)*(soul?.78:.85),wx=dx/d,wz=dz/d;auto.X=(-cos(c)*wx+sin(c)*wz)*m;auto.Y=(sin(c)*wx+cos(c)*wz)*m};
  /* a finger that came down on nothing in particular, and went up again in the same place */
  const mark=e=>{note_={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()}},lift=(e,ok)=>{const n=note_;if(!n||n.id!==e.pointerId)return;note_=null;if(ok&&performance.now()-n.t<650&&Math.hypot(e.clientX-n.x,e.clientY-n.y)<14&&SPACE.pts.size<1)tap(e.clientX,e.clientY)};
  /* ---------- drawing ---------- */
  const tri=(x,y,a,s)=>{g.beginPath();g.moveTo(x+cos(a)*s,y+sin(a)*s);g.lineTo(x+cos(a+2.2)*s,y+sin(a+2.2)*s);g.lineTo(x+cos(a-2.2)*s,y+sin(a-2.2)*s);g.closePath()};
  const paint=(w,h,dt)=>{document.body.classList.toggle('easy',shown());if(go&&live()){const q=px(v2.set(go.x,go.y+.06,go.z));if(q.front){const k=(clock*1.6)%1;g.lineWidth=3;for(const [r,a] of[[13,.95],[13+15*k,.7*(1-k)]]){g.globalAlpha=a;g.strokeStyle='#17121f99';g.lineWidth=6;g.beginPath();g.ellipse(q.x,q.y,r*1.25,r*.75,0,0,7);g.stroke();g.strokeStyle='#ffd23e';g.lineWidth=3;g.stroke()}g.globalAlpha=1}}
   if(!shown())return;const b=box(),s=[...sticks_.values()].find(s=>s.fixed),any=s||null,l=s?Math.hypot(s.dx,s.dy):0,k=l>58?58/l:1,kx=s?s.dx*k/58:0,ky=s?s.dy*k/58:0;if(s)used+=dt;pulse+=dt;
   g.globalAlpha=1;g.fillStyle='#17121f66';g.beginPath();g.arc(b.x,b.y,b.R,0,7);g.fill();g.lineWidth=3;g.strokeStyle='#fffaf0cc';g.stroke();
   const train=aboard&&!aboard.sub;for(const [a,dx,dy] of[[-pi/2,0,-1],[0,1,0],[pi/2,0,1],[pi,-1,0]]){if(train&&dx)continue;const on=s?clamp(kx*dx+ky*dy):0;g.globalAlpha=.8+.2*on;g.fillStyle=on>.45?'#ffd23e':'#fffaf0';tri(b.x+dx*b.R*.68,b.y+dy*b.R*.68,a,b.R*(.2+.05*on));g.fill()}
   g.globalAlpha=1;g.fillStyle=s?'#ffd23e':'#fffaf0';g.strokeStyle='#17121f';g.lineWidth=2;g.beginPath();g.arc(b.x+kx*b.R*.42,b.y+ky*b.R*.42,b.R*.27,0,7);g.fill();g.stroke();
   if(used<1.6)word('Press and hold',b.x+6,b.y-b.R-13,.7+.3*sin(pulse*4),true,16);
   /* JUMP, for anybody with legs */if(soul&&!aboard&&!helm&&!CRANE.on&&!roll_y&&!SW.on&&!ragOf()&&!(soul.q||soul.p).on){const wide=w>h,R=wide?36:44,X=w-R-18,Y=h-R-(wide?22:34),busy=keysB.some(k=>k.big&&Math.hypot(k.x-X,k.y-Y)<30),r=busy?R*.66:R,x=!busy?X:GAMES.on?X:X-R-r-12,y=!busy?Y:GAMES.on?Y-R-r-12:Y+R-r,n=soul.q?.donkey?'HEE-HAW':soul.q?.a.bird?'FLAP':'JUMP';act_(x,y,r,n,'#6a45c9',true);btn(x,y,r+6,jump)}};
  return{down,mark,lift,halt,tap,send,step,paint,shown,box,get going(){return go},get used(){return used},set used(v_){used=v_}}})();
