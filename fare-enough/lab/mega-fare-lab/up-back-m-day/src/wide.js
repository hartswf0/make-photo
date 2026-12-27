 /* ================= SIDEWAYS, ON A DESK, FULL SCREEN. The same game with a mouse, a keyboard and all of the glass. ================= */
 const WIDE=(()=>{
  const root=document.documentElement,can=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled),isF=()=>!!(document.fullscreenElement||document.webkitFullscreenElement),fine=matchMedia('(pointer:fine)').matches;
  const toggle=async()=>{try{if(isF())await(document.exitFullscreen||document.webkitExitFullscreen).call(document);else{await(root.requestFullscreen||root.webkitRequestFullscreen).call(root,{navigationUI:'hide'});if(!fine)try{await screen.orientation?.lock?.('landscape')}catch{}}}catch(e){tell('This browser will not go full screen here.',2.6)}setTimeout(()=>resize(),120)};
  for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,()=>{resize();SHOP.ui.sync()});
  /* four corners, beside the other marks along the top */
  const paint=(w,h)=>{if(!can||film||bench||choosing||war?.over!=null)return;const x=w-250,y=30;if(war&&x<290||w<360)return;const o=isF()?-1:1;g.globalAlpha=.85*calmA;g.strokeStyle='#fffaf0';g.lineWidth=3;g.shadowColor='#000b';g.shadowBlur=7;g.lineCap='butt';for(const a of[-1,1])for(const b of[-1,1]){const X=x+a*(o>0?11:4),Y=y+b*(o>0?9:4),L=o>0?6:7;g.beginPath();g.moveTo(X-a*o*L,Y);g.lineTo(X,Y);g.lineTo(X,Y-b*o*L);g.stroke()}g.shadowBlur=0;g.shadowColor='transparent';g.globalAlpha=1;keysB.push({x,y,r:24,run:toggle})};
  /* the keyboard */
  const kb={w:0,a:0,s:0,d:0},MAP={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};let ms={x:innerWidth/2,y:innerHeight/2},sp=false;
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){ms={x:e.clientX,y:e.clientY};if(sp&&aimP?.id==='key'){aimP.dx=ms.x-aimP.x;aimP.dy=ms.y-aimP.y;aimP.len=Math.hypot(aimP.dx,aimP.dy)}}},true);
  const typing=e=>/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||''),stop=e=>{e.preventDefault();e.stopImmediatePropagation()};
  addEventListener('keydown',e=>{if(studio.on||typing(e)||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase(),m=MAP[k]||k;if(film){if(k===' '||k==='enter'||k==='escape'){stop(e);TEASER.tap()||(film.opening?skip():endFilm())}return}if(mp.card){if(k==='escape'){stop(e);mp.shutCard()}return}
   if(k==='f'&&can){stop(e);if(!e.repeat)toggle();return}
   if(bench){const it=SHOP.sel,D_={q:['turn',1],e:['turn',-1],r:['tilt',-1],t:['tilt',1],z:['roll',1],x:['roll',-1],'=':['size',1],'+':['size',1],'-':['size',-1]}[k];if(D_&&it){stop(e);SHOP.axis=D_[0];SHOP.turnBy(D_[1]*(D_[0]==='size'?10:it.kind==='brick'||it.P?46:14));return}if((k==='delete'||k==='backspace')&&it){stop(e);SHOP.off(it);return}if(k==='m'&&it){stop(e);SHOP.twin(it);return}if(k==='g'||k==='escape'){stop(e);if(!e.repeat)it&&k==='escape'?SHOP.choose(null):SHOP.outScreen(1);return}return}
   if(k==='g'&&!aboard&&!helm){stop(e);if(!e.repeat)goIn();return}
   if(k===' '&&!roll_y){stop(e);if(e.repeat||sp||choosing)return;sp=true;aimP={id:'key',x:ms.x,y:ms.y,dx:0,dy:0,len:0,t:nowS(),n:0,sp:0};return}
   if(k==='x'&&myRoot()){const G=gearOf(myRoot());if(G?.L.length){stop(e);letDrop(G);return}}
   if(soul&&'wasd'.includes(m)&&m.length===1){stop(e);kb[m]=1;return}if(soul&&k==='shift'){stop(e);if(!e.repeat)jump()}},true);
  addEventListener('keyup',e=>{const k=e.key.toLowerCase(),m=MAP[k]||k;if(k===' '&&sp){sp=false;stop(e);const A=aimP;if(A?.id!=='key')return;const a=aimTo();aimP=null;if(A.len<16||!a){if(G_loaded())return;if(!A.sp)press_()}else if(!A.sp)shoot(a);return}if(kb[m]!==undefined)kb[m]=0},true);
  addEventListener('blur',()=>{for(const k in kb)kb[k]=0;if(sp){sp=false;if(aimP?.id==='key')aimP=null}});
  /* the wheel turns what you are placing */
  view.addEventListener('wheel',e=>{if(SHOP.wheel(e)){stop(e);return}if(!bench||!SHOP.sel||!e.shiftKey)return;stop(e);SHOP.turnBy(Math.sign(e.deltaY||e.deltaX)*(SHOP.sel.kind==='brick'||SHOP.sel.P?46:14))},{capture:true,passive:false});
  return{paint,kb,toggle,fine,can,get full(){return isF()}}})();
