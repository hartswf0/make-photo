'use strict';
// One dry brick sample bank. Motion drives the gain, pitch and position of each contact.
const clicks=(()=>{
 const offsets=[0,.24591,.59141,1.13795,1.47137,1.794,2.02654,2.45295];
 let ctx,bank,main,send,mute=false,loading,lastTick=-9,serial=0;
 try{mute=localStorage.getItem('stud-sound')==='off'}catch{}
 const wav=fetch('studs.wav').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
 function wake(){
  if(mute)return;
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
    main=ctx.createGain();main.gain.value=.81;
    const limit=ctx.createDynamicsCompressor();limit.threshold.value=-10;limit.ratio.value=5;limit.attack.value=.002;limit.release.value=.085;
    main.connect(limit).connect(ctx.destination);
    const room=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*.22),ctx.sampleRate);
    for(let c=0;c<2;c++){
     let y=ir.getChannelData(c);
     for(let i=0;i<y.length;i++)y[i]=(Math.random()*2-1)*Math.pow(1-i/y.length,4)
    }
    room.buffer=ir;send=ctx.createGain();send.gain.value=.115;send.connect(room).connect(main);
    loading=wav.then(b=>b&&ctx.decodeAudioData(b)).then(b=>{bank=b}).catch(()=>{});
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{}
 }
 function tap(index,x,gain,rate,delay=0){
  if(!ctx||mute||!bank||ctx.state!=='running'||document.hidden)return;
  let now=ctx.currentTime;
  if(gain<=.12&&now-lastTick<.053)return;
  if(gain<=.12)lastTick=now;
  let src=ctx.createBufferSource(),amp=ctx.createGain();
  src.buffer=bank;src.playbackRate.value=rate*(1+.032*Math.sin(++serial*45.7));amp.gain.value=gain;
  let out=src.connect(amp);
  if(ctx.createStereoPanner){let pan=ctx.createStereoPanner();pan.pan.value=cl(x*.118,-.83,.83);out=out.connect(pan)}
  out.connect(main);out.connect(send);
  src.start(now+delay,offsets[index],offsets[index+1]-offsets[index]-.008)
 }
 function hit(x,impulse,mass=1,kind=1){
  let v=cl(Math.sqrt(impulse)*.22,.045,.68);
  tap(kind,x,v,cl(1.25/Math.sqrt(mass),.54,1.85));
  if(impulse>2.5)tap(5,x,v*.7,.69,.008);
 }
 function label(){return mute?'Sound off':'Sound on'}
 function toggle(){
  mute=!mute;try{localStorage.setItem('stud-sound',mute?'off':'on')}catch{}
  if(main)main.gain.value=mute?0:.81;
  if(!mute){wake();loading?.then(()=>tap(0,0,.4,1))}
  $('audioBtn').textContent=label()
 }
 for(let type of ['pointerdown','touchend','keydown','click'])addEventListener(type,wake,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx?.suspend().catch(()=>{});else if(ctx&&!mute)wake()});
 return {hit,tap,label,toggle}
})();

// Distances in studs, height in studs (one plate = 0.4). Mechanisms use fixed 1/120 s steps.
function mechanism(a){
 if(a.i===21){
  a.left=a.weight===2?2:1+a.seed%3;a.target=a.left/a.weight;a.x=4;
 }
 if([9,20].includes(a.i))a.mark=round(a.mark);
 if(a.i===18){a.mark=round(a.mark/.4)*.4;a.size=.61}
 if([9,20].includes(a.i))a.size=1.49;
 if(a.i===1)a.size=.5;
 if(a.i===13)a.size=.5;
 if(a.i===28){a.need=(a.seed>>>5)%2?1:3;a.x=0;a.target=(2-a.need)*2}
 return {v:0,angle:0,w:0,rest:0,tooth:0,press:0,offset:0,lift:0,land:0,
  got:false,drop:null,shards:[],beam:0,travel:0,water:2,pour:null,detent:round(a.x),lastLamp:-1}
}
function operate(a,dt){
 let b=a.mech,i=a.i,heavy=[10,14,21,22,28].includes(i);
 if(i===27)b.startX=a.x;
 let goal=i===21?cl(a.aim,1,4):i===28?cl(a.aim,-4,4):a.aim;
 let spacing=i===28?2:1,weight=i===14?3:i===10?2.35:i===21?a.weight:heavy?1.75:1;
 if(abs(goal-b.detent)>spacing*.56)b.detent=round(goal/spacing)*spacing;
 let target=cl(b.detent,-5,5);
 if(a.type==='pick'||a.type==='sequence'||a.type==='memory')target=lane(pos(a.aim));
 let stiffness=heavy?280:485,limit=heavy?185:310;
 b.v+=cl((target-a.x)*stiffness-1.8*Math.sqrt(stiffness*weight)*b.v,-limit,limit)*dt/weight;
 a.x+=b.v*dt;
 if(abs(a.x-target)<.012&&abs(b.v)<.25){a.x=target;b.v=0}
 if(i===21){
  let arm=a.x,moment=a.left-arm*a.weight;
  let inertia=2+a.left*a.left+arm*arm*a.weight;
  b.w+=((moment*48-50*b.angle)/inertia-4.4*b.w)*dt;
  b.angle+=b.w*dt;
  if(abs(b.angle)>.365){let side=Math.sign(b.angle);
   if(abs(b.w)>.34)clicks.hit(side*-4,abs(b.w)*1.7,2);
   b.angle=.365*side;b.w*=-.21
  }
  if(abs(moment)<.03&&abs(b.angle)<.004&&abs(b.w)<.022)b.angle=b.w=0
 }
 if(i===28){
  let wanted=cl(2-round(a.x/2),0,4);
  if(!b.pour&&wanted!==b.water){
   let left=wanted>b.water,from=left?1:0,to=1-from;
   b.pour={from,to,h0:left?3-b.water:b.water-1,h1:left?b.water:4-b.water,time:0};
   clicks.tap(3,from?3:-3,.21,1.35)
  }
  if(b.pour){
   let p=b.pour;p.time+=dt;
   if(p.time>=.45){b.water+=p.to===0?1:-1;clicks.hit(p.to?3:-3,2,.94,0);b.pour=null}
  }
 }
 if([10,14].includes(i))landing(a,dt);
}
function landing(a,dt){
 const b=a.mech,cart=a.i===10;
 // Start each descent on the last segment of the approach, then cross the rim and bed.
 if(!b.drop&&a.t>=a.duration-1.46){
  let u=a.duration-a.t,dx=round(motion(a,a.duration))-motion(a,a.t);
  b.drop={home:motion(a,a.t),x:motion(a,a.t),vx:dx/u,y:cart?6.45:0,vy:cart?0:6.6,g:cart?12.9/u**2:13.2/u,z:0,roll:0,rim:false}
 }
 let d=b.drop;if(!d)return;
 let prev=d.y;d.x+=d.vx*dt;d.vy-=d.g*dt;d.y+=d.vy*dt;
 d.z=cart?1.3:4.5*cl(1-(a.duration-a.t)/1.46);
 const ex=d.x-a.x,relative=d.vx-b.v;
 if(cart&&!d.rim&&prev>=1.2&&d.y<1.2){
  d.rim=true;
  if(abs(ex)>.29&&abs(ex)<2.98){
   const sign=Math.sign(ex),inward=ex*relative<0&&abs(ex)<1.16;
   const side=inward?-sign:sign;
   clicks.hit(d.x,abs(d.vy)*.57,1.25,0);
   let impulse=(side*3.5-relative)*.68;
   d.vx+=impulse;b.v-=impulse/2.35;d.roll=side*.27;
   d.y=1.2;d.vy*=.2;d.g=21;
   if(!inward)d.deflected=side;
  }
 }
 if(d.y<=0&&d.vy<0){
  let ok=!d.deflected&&abs(ex)<(cart?.95:1.05)&&abs(relative)<(cart?7:8.5);
  b.got=ok;b.offset=ok?cl(ex,-.27,.27):ex;b.lift=0;b.land=-d.vy*(cart?.32:.145);
  b.v=ok?(b.v*(cart?2.35:3)+d.vx)/(cart?3.35:4):b.v;
  if(!ok&&cart){d.vx=(d.deflected||Math.sign(ex)||1)*max(3.7,abs(d.vx));d.vy=.65;d.g=23}
  if(ok)clicks.hit(a.x,abs(d.vy),cart?1.45:2.8);
  else clicks.tap(3,d.x,.22,1.3);
  finish(a,ok)
 }
}
function teeth(a){
 let b=a.mech,i=a.i,p=motion(a,a.t),k=a.type==='stop'?round(p/(i===18?.4:1)):round(a.x);
 if(a.type==='gate')k=a.t>=a.open?2:i===17&&a.t>=a.open-.96?1:0;
 if(a.type==='sequence')k=floor(a.t/.85)<a.series.length?floor(a.t/.85)+1:a.series.length+a.index;
 if(a.type==='memory')k=a.t>=.46&&a.t<=1.85?1:0;
 if(a.t>.04&&b.tooth!==k){
  if(['memory','sequence','gate'].includes(a.type))clicks.tap(0,a.type==='sequence'?lane(a.series[(k-1)%a.series.length]??1):0,.26,k?1.6:.85);
  else if(a.type!=='balance'||i===21)clicks.tap(i===13?4:3,k,.072+min(.045,abs(b.v)*.003),[9,10,18,21].includes(i)?.89:1.43)
 }
 b.tooth=k
}

// Follow through after input locks. Each detached piece keeps its own velocity.
function follow(a,h){
 const b=a.mech,i=a.i,s=a.s,d=b.drop;
 if(i===10||i===14){
  if(!d)return;
  if(b.got){
   b.v*=Math.exp(-6*h);a.x+=b.v*h;
   b.offset*=Math.exp(-16*h);b.land-=(i===10?27:19)*h;b.lift+=b.land*h;
   if(b.lift<0){
    b.lift=0;if(b.land<-.8)clicks.hit(a.x,-b.land*.45,1,0);
    b.land=b.land<-.6?-b.land*.28:0
   }
  }else if(i===10){
   d.vy-=h*23;d.y+=d.vy*h;d.x+=d.vx*h;d.roll+=h*d.vx*.57;
   if(d.y<-1.45){d.y=-1.45;
    if(d.vy<-.85)clicks.hit(d.x,-d.vy*.56,1.38,1);
    d.vy=d.vy<-.65?-d.vy*.37:0;d.vx*=Math.exp(-h*5.7)
   }
   if(abs(d.x)>7.2){d.x=cl(d.x,-7.2,7.2);d.vx*=-.35}
  }
  return
 }
 if(i===1||i===27||i===13){
  if(a.t>a.duration)return;
  let mallet=i===27,depth=i===1?2.34:mallet?(a.finish?3.2:1.6):.8;
  if(mallet&&s<.21)return;
  if(!b.struck){
   b.down=(b.down||0)+h*78;b.press+=b.down*h;
   if(b.press>=depth){
    b.struck=true;b.press=depth;b.down*=-.18;b.at=s;
    clicks.hit(mallet?lane(pos(a.aim)):i===1?0:a.mark,i===13?2:9,mallet?3:i===1?2.35:1.1,mallet?1:0);
    if(mallet){
     let count=a.finish?2:4;
     for(let k=0;k<count;k++){
      let dir=(k%2?1:-1),x=lane(pos(a.aim));
      b.shards.push({x,z:2,y:[4,4.4,5.6,6][k],vy:4+k*1.4,vx:dir*(3+k*.75),vz:2.3+k*.84,
       spin:dir*(4+k),angle:0,stop:false,height:k%2?.4:1.2})
     }
    }
   }
  }else{
   if(s-b.at>.055){
    b.down+=(-280*b.press-28*b.down)*h;b.press=max(0,b.press+b.down*h)
   }
   for(let p of b.shards){
    if(p.stop)continue;
    p.x+=p.vx*h;p.z+=p.vz*h;p.vy-=28*h;p.y+=p.vy*h;p.angle+=p.spin*h;
    let surface=abs(p.x)<6&&p.z<5?2.8:0;
    let bottom=surface+p.height;
    if(p.y<bottom&&p.vy<0){
     p.y=bottom;
     if(p.vy<-.7)clicks.hit(p.x,-p.vy*.22,p.height+.39,p.height<1?3:0);
     p.vy*=-.32;p.spin*=-.59;p.vx*=.65;p.vz*=.65;
     if(p.vy<.49){p.stop=true;p.angle=0}
    }
   }
  }
 }else if(i===21){
  b.w+=h*((a.left-a.x*a.weight)*4-12*b.angle-6*b.w);b.angle=cl(b.angle+b.w*h,-.365,.365)
 }else if(i===28&&b.pour)operate(a,h)
}
function resolveContact(a){
 let b=a.mech,i=a.i;
 if([10,14,1,27,13].includes(i))return;
 let x=isTimed(a)?motion(a,a.t):a.x;
 if(i===9||i===18){
  clicks.hit(i===18?0:x,6,2.6);
  clicks.tap(3,x,.21,1.04,.108)
 }else if(i===2||i===17){
  clicks.hit(0,5,2.3);
  if(a.finish)for(let k=0;k<6;k++)clicks.tap(3,k-3,.17,1+k*.035,.63+k*.14)
 }else if(i===20)clicks.hit(x,3,1,1);
 else if(i===21||i===28)clicks.hit(x,1.5,1.22,6);
 else if(a.type==='track')clicks.hit(x,2,1.7,0);
 else{
  clicks.tap(3,lane(pos(a.aim)),.15,1.2);
  clicks.tap(a.finish?0:6,lane(pos(a.aim)),.39,a.finish?1.15:.8,.29)
 }
}
function settle(a,dt){
 let b=a.mech;b.rest+=dt;
 while(b.rest>=1/120){b.rest-=1/120;a.s+=1/120;follow(a,1/120)}
}
function stopPosition(a){
 const m=motion(a,a.t);
 if(a.finish===null)return m;
 const unit=a.i===18?.4:1,spot=round((m-(a.i===13?.5:0))/unit)*unit+(a.i===13?.5:0);
 return spot+(m-spot)*Math.exp(-a.s*17)*cos(24*a.s)
}
function buildSteps(id,rows,a){
 const piece=(n,c,x,y,z)=>'1 '+[c,round(20*x),round(-20*y),round(-20*z)].join(' ')+' 1 0 0 0 1 0 0 0 1 '+n+'.dat';
 const add=(name,...parts)=>rows.push('0 // '+name+'\n'+parts.join('\n'));
 if(id===10){
  add('gantry',piece(3003,72,0,10.85,2.8),piece(3022,14,0,11.25,2.8));
  add('track',...[0,1].map(k=>piece(2445,0,k?5:-5,11.65,2.8)),
     ...[-6,6].flatMap(x=>Array.from({length:9},(_,k)=>piece('3062b',72,x,1.2*(k+1),2.8)).concat(piece(6141,14,x,11.2,2.8))))
 }
 if(id===21){
  if(a.weight===2){
   let j=rows.findIndex(g=>g.includes('// prop'));
   rows[j]=rows[j].replace(/^(1 \d+ 0 )(-88|-96) /gm,(_,p,y)=>p+(+y-24)+' ')+'\n'+piece(3003,25,0,5.2,2);
  }
  add('pivot','1 14 0 -50 -64 1 0 0 0 0 -1 0 1 0 98138.dat')
 }
 if(id===28){
  let j0=rows.findIndex(g=>g.includes('// prop'));
  let lines=rows[j0].split('\n');
  add('lever',...lines.filter(l=>l.startsWith('1 4 ')));
  rows[j0]=lines.filter(l=>!l.startsWith('1 4 ')).join('\n');
  for(let k=0;k<2;k++){
   let j=rows.findIndex(g=>g.includes('// stand'+k));rows[j]=rows[j].replace(/^1 .*4032a\.dat$/gm,'');
   let x=k?4.5:-4.5,y=1.2+1.2*(k?4-a.need:a.need),rail=[];
   for(let u=1;u<=(k?5-a.need:1+a.need);u++)rail.push(piece('3062b',72,x,1.2*u,1));
   add('rail'+k,...rail,piece(6141,14,x,y+.4,1))
  }
  add('flow',piece(6143,11,0,0,1))
 }
 if(id===27){
  rows=rows.filter(g=>!g.match(/\/\/ a\d/));
  for(let j=0;j<3;j++){
   let lines=rows[j+1].split('\n').filter(l=>l.startsWith('1 '));
   lines.forEach((l,k)=>add('loose'+j+k,l))
  }
 }
 if(id===4||id===25){
  add('slider',piece(3022,0,0,.4,4),piece(6141,14,0,.8,4),
   ...(id===25?[piece('3062b',0,0,2,4),piece(3003,15,0,3.2,4)]:[]))
 }
 if(['pick','sequence','memory'].includes(a.type)){
  add('cursor',piece(3022,14,0,.4,6),piece(6141,0,0,.8,6))
 }
 if([2,17].includes(id)){
  for(let k=0;k<2;k++)for(let c=0;c<2;c++){
   let x=id===2?1+(k-.5):k?5:-5,y=id===2?3:6.6,z=id===2?3.4:-1.4;
   add('light'+k+c,'1 '+(c?3:4)+' '+round(x*20)+' '+round(-20*y)+' '+round(-20*z)+' 1 0 0 0 0 -1 0 1 0 98138.dat')
  }
 }
 if(id===1){
  add('guide',piece(3024,14,0,3.2,4.5));
  add('indexTile',piece(3070+'b',4,0,4,3.5))
 }
 if(id===11||id===29){
  if(id===29)for(let k=0;k<3;k++){
   rows[k+1]=rows[k+1].replace(/^1 297 (\S+) (\S+) /gm,(_,x,y)=>'1 '+(y==='-76'?14:297)+' '+x+' '+(-64-8*round((-Number(y)-64)/12))+' ')
  }
  let scaffold=[];
  if(id===29){
   rows[0]=rows[0].replace(/^1 297 0 -136 .*6141.dat$/gm,'');
   scaffold.push(piece(3020,0,0,6.8,2))
  }else{
   rows=rows.filter(g=>!g.includes('// signal'));
   for(let k=1;k<=4;k++)scaffold.push(piece('3062b',0,0,3.2+1.2*k,-1));
   scaffold.push(piece(3020,0,0,8.4,-1))
  }
  add('scoreRail',...scaffold);
  for(let k=id===29?3:0;k<4;k++){
   let count=k===3?a.need+(id===29?1:0):a.list[k]+1;
   let parts=Array.from({length:count},(_,l)=>piece(6141,k===3?14:15,(k===3?0:lane(k))+l-(count-1)*.5,k===3?(id===11?8.8:7.2):(id===11?6:.4),k===3?(id===11?-.5:2.5):id===11?2:6));
   if(k<3)rows[k+1]+='\n'+parts.join('\n');else add('count'+k,...parts)
  }
 }
 return rows
}
