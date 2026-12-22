/* HELM. Owner: Helm. Everything the player touches: stick, action buttons, who-you-are chips, taps on the picture, keyboard, gamepad,
   status lines and cards. Safe to load in Node: without a document only the state and D.press work.
   Rule kept throughout: letting go by accident (lost touch, lost focus, resize, hidden page) stops things and never starts one. */
(()=>{
/* ---------- drawn icons, 24 x 24 strokes ---------- */
const I={
 ramp:'M3 19h8l10-8M3 19V8M17 5v5h5',raise:'M4 20h9l5-13M4 20V9M9 11V4M6 7l3-3 3 3',craft:'M3 8h15l3 3-3 7H6l-3-4zM7 8V4h5v4',person:'M8 3h8v7H8zM6 21v-9h12v9M10 6h.1M14 6h.1',
 plate:'M3 8l12-3 6 11-12 3zM8 8l5 9M12 7l5 9',crate:'M4 4h16v16H4zM4 4l16 16M20 4L4 20',pail:'M5 9h14l-2 12H7zM5 9c1-8 13-8 14 0',drum:'M6 4h12v16H6zM6 9h12M6 15h12',
 power:'M13 2L5 13h6l-1 9 9-12h-6z',griddle:'M3 11h18v4H3zM6 15v6M18 15v6M8 8V4M12 8V4M16 8V4',donkey:'M5 21v-9h11v9M16 13l4-4V6l-3-1V1M14 1v5l-3 6M5 12l-2 5',dog:'M4 20v-8h11v8M15 12h5V7h-4l-2-3v8M4 12L2 8',
 beast:'M3 18V9l5-4h8v5h5v8M3 18h18M17 14l5-6M8 9h.1M7 18v3M16 18v3',tusk:'M3 17V8l5-4h7l2 5v8M3 17h14M16 12c5 1 6-2 6-6M8 8h.1M6 17v4M14 17v4',croc:'M2 15V9h7l2-3h3v3h8v3H11M2 15h20M12 12l2 3 2-3 2 3 2-3M5 15v4M10 15v4',duck:'M9 10V4h6v3h5v2h-5v3h5l-3 7H6l-3-5V9l3 3zM12 6.5h.1',
 raccoon:'M4 9V3l4 3h8l4-3v6l-3 10H7zM5 11h14M9 11v2M15 11v2M12 17h.1',throttle:'M4 20V4M4 20h16M8 16l8-9M12 6h5v5',astern:'M12 4v15M6 13l6 6 6-6',grab:'M6 11V5M10 11V3M14 11V4M18 12V7M6 11v5l4 5h5l3-5v-4',drop:'M12 3v11M7 10l5 5 5-5M4 20h16',lift:'M12 15V4M7 9l5-5 5 5M4 20h16',
 bail:'M4 12h9l-1 8H5zM14 9l3-4M17 12l4-2M12 7V3',tow:'M3 8h7v8H3zM10 12h7M17 12a2.5 2.5 0 1 1 3 3',winch:'M5 6h10v12H5zM8 6v12M12 6v12M15 12h7',rope:'M4 20C4 10 20 14 20 4M4 20h4M20 4h-4',bite:'M3 7l4 5 3-5 3 5 3-5 3 5 2-5M3 19l4-5 3 5 3-5 3 5 3-5 2 5',crush:'M12 2v8M8 7l4 4 4-4M4 14h16M7 14l-2 7M17 14l2 7M12 14v7',
 dig:'M14 3l7 7M17 6L9 14M5 12l7 7-5 3-5-5z',push:'M3 12h11M10 7l5 5-5 5M19 4v16',haul:'M21 12H9M13 7l-5 5 5 5M4 4v16',feed:'M4 13h16l-3 7H7zM9 10c0-3 6-3 6-7',board:'M3 20h12M5 20v-6h4V9h4V4h7M17 4v8',swim:'M2 17c3-4 5 4 9 0s6 4 11 0M7 12l5-5 5 3',cut:'M4 4l13 13M4 20L17 7M17 17h3v3M17 7h3V4',anchor:'M12 6v14M9 3h6v3H9zM4 13c0 9 16 9 16 0M8 10h8',
 aground:'M3 6h18l-3 8H6zM2 19h4l2-2h8l2 2h4',stuck:'M8 5h8v8H8zM3 13h5v5h8v-5h5M6 21h12',afloat:'M2 10c3-4 5 4 9 0s6 4 11 0M2 17c3-4 5 4 9 0s6 4 11 0',flooded:'M3 6v14h18V6M3 13c3-3 5 3 9 0s6 3 9 0',sunk:'M12 3v10M7 9l5 5 5-5M2 19c3-3 5 3 9 0s6 3 11 0',carry:'M6 3h12v9H6zM4 12v6h16v-6M8 18v3M16 18v3',
 bottle:'M8 21V9l2-3V3h4v3l2 3v12zM8 13h8',plank:'M3 17L17 3l4 4L7 21zM8 15h.1M15 8h.1',burst:'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3M10 10h4v4h-4z',turn:'M20 12a8 8 0 1 1-3-6M17 2v5h-5',
 pump:'M5 21V9h8v12zM5 13h8M9 9V4h9v7M15 11h6',engine:'M4 9h3l2-3h7v3h4v8h-4l-2 3H9l-2-3H4zM1 13h3M11 6V3',
 horn:'M3 10v4h4l9 5V5L7 10zM19 9q3 3 0 6',menu:'M4 6h16M4 12h16M4 18h16',more:'M9 5l7 7-7 7',act:'M12 4v16M4 12h16',flag:'M6 21V3h13l-4 5 4 5H6'};
/* an unknown icon name falls back to a word in the label, then to a plain mark: the label always carries the meaning */
const alias={generator:'power',crew:'person',stores:'crate',kitchen:'griddle',hands:'person',tyres:'drum',bale:'crate',scrap:'crate',boat:'craft',lower:'drop',release:'drop',climb:'board',hook:'tow',jaw:'bite',shovel:'dig',tamp:'crush',reel:'winch',paddle:'swim',quack:'horn',bray:'horn',bark:'horn',stern:'astern',back:'astern',reverse:'astern',place:'drop',put:'drop',throw:'throttle',take:'grab',pick:'grab',go:'throttle',plates:'plate',bottles:'bottle',charge:'bottle',air:'bottle',planks:'plank'};
const iconName=(n,label='')=>{if(I[n])return n;if(alias[n])return alias[n];for(const w of String(label).toLowerCase().split(/\W+/)){if(I[w])return w;if(alias[w])return alias[w]}return'act'};
const svg=(n,label)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[iconName(n,label)]}"/></svg>`;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* ---------- drawn heads: skull faces told apart by headgear and head shape, black, white and orange only ---------- */
const HATS={plank:'<path d="M14 14V3h20v11z" fill="#000"/>',wide:'<path d="M3 16h42M8 16V6h32v10z" fill="#000"/><path d="M2 42h11M35 42h11" stroke-width="8"/>',quick:'<path d="M11 15V6h24v9h11v3H11z" fill="#fff"/><path d="M34 38h12v9H34z" fill="#f26a1b"/>',cap:'<path d="M11 15V8h24v7h11v3H11z" fill="#000"/>',
 pail:'<path d="M9 17L12 2h24l3 15z" fill="#f26a1b"/><path d="M9 17h30"/>',scarf:'<path d="M6 38h36v8H6zM32 38v10h8V38" fill="#f26a1b"/><path d="M19 13V8h10v5" fill="#fff"/>',cook:'<path d="M13 16V11C2 9 9-2 18 3c4-5 12-4 14 0 9-3 14 7 3 9v4z" fill="#fff"/>',hand:'<path d="M18 13V7h12v6" fill="#fff"/>'};
const lookOf=e=>{let l=e?.accent||e?.look;if(l&&typeof l==='object')l=l.id||l.name||l.kind||l.hat;l=String(l||'hand').toLowerCase();return HATS[l]?l:{chef:'cook',tall:'plank',scarf0:'scarf'}[l]||'hand'};
const face=e=>{const k=lookOf(e),wide=k==='wide',tall=k==='plank',x=wide?6:tall?14:11,w=48-2*x;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 48 48" fill="none" stroke="#000" stroke-width="2.5"><path d="M0 0h48v48H0z" fill="#fff" stroke="none"/><path d="M7 49v-7h34v7" fill="#000"/><path d="M${x} 14h${w}v20l-4 6H${x+4}l-4-6z" fill="#fff"/><path d="M${24-w*.3} 20h${w*.2}v6h-${w*.2}zM${24+w*.1} 20h${w*.2}v6h-${w*.2}z" fill="#000"/><path d="M18 33h12M21 31v5M24 31v5M27 31v5" stroke-width="2"/>${HATS[k]}</svg>`};
/* ---------- settings ---------- */
const S=D.settings={sound:true,hold:false,slow:false,cuts:true};
const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced)S.cuts=false;
try{Object.assign(S,JSON.parse(localStorage.getItem('dday-settings')||'{}'))}catch{}
const setSetting=(k,v)=>{S[k]=v;try{localStorage.setItem('dday-settings',JSON.stringify(S))}catch{}D.events.emit('setting',{key:k,value:v})};
/* ---------- actions ---------- */
const live={};  // key -> {verb,entity,mode:'press'|'hold'|'latch'|'armed'}
const verbs=()=>D.active?.verbs?.()||[];
const find=k=>verbs().find(v=>v&&v.key===k&&v.on!==false);
const finish=(k,cancel)=>{const h=live[k];if(!h)return;delete live[k];if(h.mode!=='armed')h.verb.run(false,{cancel:!!cancel})};
/* direct press, used by keyboard, gamepad, bots and tests: runs on the way down */
D.press=(k,down)=>{if(!down)return finish(k);if(live[k])return;const v=find(k);if(!v)return;live[k]={verb:v,entity:D.active,mode:'press'};v.run(true)};
/* touch: a plain action runs when the finger lifts inside the button, so sliding off or losing the touch does nothing.
   An action marked hold runs while held; with hold-assist, one tap starts it and the next stops it. */
const touchDown=k=>{if(live[k]){if(live[k].mode==='latch')finish(k);return}const v=find(k);if(!v)return;const h=live[k]={verb:v,entity:D.active,mode:v.hold?(S.hold?'latch':'hold'):'armed'};if(v.hold)v.run(true);return h};
const touchUp=(k,inside)=>{const h=live[k];if(!h||h.mode==='latch')return;if(h.mode==='armed'){delete live[k];const v=find(k);if(inside&&v&&h.entity===D.active&&v.label===h.verb.label){v.run(true);v.run(false,{cancel:false})}}else finish(k,!inside)};
/* ---------- move input ---------- */
const stick={id:null,x:0,y:0,cx:0,cy:0,sx:0,sy:0,moved:false,latch:0},keys={};let pad={x:0,y:0,b:0},drove=false,mute=0,driven={s:0,t:0};
const releaseAll=()=>{for(const k of Object.keys(live))finish(k,true);stick.id=null;stick.x=stick.y=0;stick.latch=0;for(const k in keys)delete keys[k];ptr.clear();tap=null;D.ctl.steer=D.ctl.throttle=0;driven.s=driven.t=0;drove=false;armKeys=false;H.dirty=true};
const input=()=>{let x=stick.x,y=stick.y;if(stick.latch)y=y||stick.latch;x+=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+pad.x;y+=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+pad.y;return[D.clamp(x,-1,1),D.clamp(y,-1,1)]};
const drive=dt=>{if(mute>0)mute-=dt;let[x,y]=mute>0||H.card?[0,0]:input();const on=x||y;if(!on&&!drove)return;const e=D.active,foot=e?.kind==='person'||e?.kind==='animal';
 if(S.slow&&!foot)x*=.55;if(foot&&D.cam?.turn){const a=D.cam.turn,c=Math.cos(a),s=Math.sin(a);[x,y]=[x*c-y*s,x*s+y*c]}
 const r=S.slow?5:16;driven.s=D.damp(driven.s,x,r,dt);driven.t=D.damp(driven.t,y,16,dt);if(!on&&Math.abs(driven.s)+Math.abs(driven.t)<.02)driven.s=driven.t=0;D.ctl.steer=driven.s;D.ctl.throttle=driven.t;drove=!!(on||driven.s||driven.t)};
/* ---------- orders. The active one is normally steered by hand; while an order runs its own auto() (or a simple pilot for beasts)
   takes the place of control(). Any stick movement hands it straight back. ---------- */
const H=D.helm={mark:null,inset:{b:0,r:0},open:false,view:{w:0,h:0},card:null,dirty:true,lookOf,face,icon:svg,pressing:()=>Object.values(live).some(h=>h.mode!=='latch'),releaseAll,settings:S};
let follow=null;
const stopFollow=()=>{const f=follow;if(!f)return;follow=null;H.mark=null;if(f.own)f.e.control=f.orig;else delete f.e.control};
const giveGo=(e,p)=>{if(e.carry&&e.task?.type==='carry')e.task.to={x:p.x,z:p.z};else if(e.give&&e.carry&&e.carry.pos)e.give({type:'carry',body:e.carry,to:{x:p.x,z:p.z}});else if(e.give)e.give({type:'go',x:p.x,z:p.z});else e.goal={x:p.x,z:p.z}};
D.orderTo=(e,p)=>{if(!e||e.kind==='animal'&&!e.give)return false;stopFollow();const by=e.kind==='beast'?'pilot':'auto';
 if(e.kind==='craft')e.order={x:p.x};else if(e.kind==='beast')e.order={x:p.x,z:p.z};else giveGo(e,p);
 follow={e,p,by,orig:e.control,own:Object.hasOwn(e,'control'),t:0};H.mark={x:p.x,y:p.y??0,z:p.z};const f=follow;
 e.control=function(k,dt){f.t+=dt;const drop=()=>{if(follow===f)stopFollow()};
  if(Math.abs(k.steer)+Math.abs(k.throttle)>.15){drop();if(e.kind==='person'&&e.task){if(e.task.type==='carry')e.task.to=null;else e.task=null} /* not give(null), which would drop the load */if('goal'in e)e.goal=null;if(e.kind!=='person')e.order=null;return f.orig.call(e,k,dt)}
  const dx=p.x-e.pos.x,dz=p.z-e.pos.z,d=Math.hypot(dx,dz);
  // the craft hands the wheel back once the ramp is down; walkers and beasts when they arrive
  if(e.kind==='craft'?(e.ramp>.85||e.sunk||!e.order):d<(by==='pilot'?2:.7)||f.t>90){drop();if(e.kind!=='person')e.order=null;return f.orig.call(e,k,dt)}
  if(by==='auto')return e.auto(dt);const err=D.wrap(Math.atan2(dx,dz)-(e.body?e.body.yaw:e.yaw));return f.orig.call(e,{steer:D.clamp(-err*1.6,-1,1),throttle:Math.abs(err)>1.2?.45:D.clamp(d/5,.4,1)},dt)};
 D.events.emit('order',{entity:e,pos:p});return true};
/* ---------- who can be chosen ---------- */
const usable=e=>e&&e.control&&e.alive!==false&&!e.gone&&!e.sunk&&!e.done;
const RANK={craft:0,beast:1,person:2,animal:3};
const roster=()=>D.entities.filter(e=>usable(e)&&!e.extra&&e.animal!=='raccoon'&&e.species!=='raccoon'&&!(e.kind==='animal'&&/raccoon/i.test(e.name||e.type||''))).sort((a,b)=>(RANK[a.kind]??9)-(RANK[b.kind]??9)||(b.lead?1:0)-(a.lead?1:0)||a.id-b.id);
const stateOf=e=>{if(!e)return null;const f=e.flood||0;if(e.sunk)return['sunk','sunk'];if(e.kind==='craft'&&f>(e.floodWarn||.4))return['flooded','taking water'];if(e.stuck)return['stuck','stuck'];if(e.aground)return['aground','aground'];if(e.kind!=='craft'&&e.afloat)return['afloat',e.kind==='person'?'swimming':'afloat'];if(e.carry)return['carry','carrying '+(e.carry.cargo||'load')];return null};
const artOf=e=>e.kind==='person'?`<svg class="face" ${face(e).slice(5)}`:e.kind==='craft'?svg('craft'):svg(I[e.beast]?e.beast:I[e.type]?e.type:I[e.species]?e.species:I[e.animal]?e.animal:e.kind==='animal'?(iconName(null,e.name)==='act'?'dog':iconName(null,e.name)):iconName(null,e.name)==='act'?'beast':iconName(null,e.name));
const cycle=d=>{const L=roster();if(!L.length)return;const i=L.indexOf(D.active);D.select(L[(i+d+L.length)%L.length])};
/* ---------- status, messages, cards: D.hud ---------- */
const U={goal:'',tide:null,time:null,items:[],msg:null,msgT:0};
D.hud={state:U,pick:null,icons:I,
 message(text,sec=3){U.msg=text;U.msgT=Math.min(sec,3);H.dirty=true},
 set(o={}){for(const k of['goal','tide','time','items','horn'])if(o[k]!==undefined)U[k]=o[k];H.dirty=true},
 /* card(null) closes. {title,lines,buttons:[{label,run,main,icon,on}],kind,...}. kind 'load' draws the deck plan and tray.
    A button closes the card unless its run() opened another or returned true. */
 card(c){if(H.inMenu){H.inMenu=false;D.paused=H.was||false}const was=H.card;H.card=c||null;H.page=0;if(H.card&&!was)releaseAll();if(H.card&&was?.kind!==H.card.kind)H.focus=-1;showCard()},
 /* for bots and tests: press button i of the open card */
 choose(i){const c=H.card,b=c?.buttons?.[i];if(b)runCard(b)},
 /* what is under a picture point: {x,y,z,entity} */
 pickAt:(px,py)=>pickAt(px,py),
 menu:()=>openMenu()};
const runCard=b=>{const c=H.card,keep=b.run?.();if(H.card===c&&keep!==true&&!b.stay)D.hud.card(null)};
/* pause panel. It sits over whatever card was open and gives it back afterwards. */
let sure=false;
const menuCard=()=>{const t=(k,l)=>({label:l,on:!!S[k],toggle:true,stay:true,run:()=>{setSetting(k,!S[k]);menuCard()}});
 H.card={kind:'menu',title:'Paused',lines:[],buttons:[t('sound','Sound'),t('hold','Hold assist'),t('slow','Slow steering'),t('cuts','Event cameras'),{label:sure?'Yes, restart':'Restart',stay:true,run:()=>{if(!sure){sure=true;return menuCard()}closeMenu(true);D.reset();D.game?.begin?.()}},{label:'Back to the boat',main:true,stay:true,run:()=>closeMenu()}]};if(D.active&&D.active.kind!=='craft')H.card.buttons[5].label='Back to the beach';showCard()};
const openMenu=()=>{if(H.card)return;releaseAll();H.inMenu=true;H.was=D.paused;D.paused=true;sure=false;H.focus=-1;menuCard()};
const closeMenu=()=>{H.inMenu=false;D.paused=H.was||false;H.card=null;showCard()};
/* ---------- picture: what is under a point ---------- */
const ray=(px,py)=>{const c=D.camera,v=H.view,o=c.position,d=new THREE.Vector3(px/v.w*2-1,1-py/v.h*2,.5).unproject(c).sub(o).normalize();if(d.y>-.01)return null;let t=Math.max(0,(6-o.y)/d.y),last=t;
 const top=k=>{const x=o.x+d.x*k,y=o.y+d.y*k,z=o.z+d.z*k,s=D.sea.sample(x,z),g=D.ground.sample(x,z).y,dk=D.deck.at(x,z,1e9);return{x,z,g,dry:s.depth<.12||s.eta<=g+.12,deck:dk?.body||null,h:Math.max(g,s.eta,dk?dk.y:-99),y}};
 for(let i=0;i<500;i++,t+=.5){let q=top(t);if(q.y<=q.h){let a=last,b=t;for(let j=0;j<8;j++){const m=(a+b)/2;q=top(m);if(q.y<=q.h)b=m;else a=m}q=top(b);return{x:q.x,y:q.h,z:q.z,dry:q.dry,deck:q.deck,depth:Math.max(0,q.h-q.g)}}last=t}return null};
const segDist=(p,a,b)=>{const x=b.x-a.x,y=b.y-a.y,t=D.clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1));return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)};
const entityAt=(px,py)=>{const tag=D.cam?.tagAt?.(px,py);if(tag){const i=tag.all.indexOf(D.active);return i>=0&&tag.all.length>1?tag.all[(i+1)%tag.all.length]:tag.e}
 let best=null,bd=1e9;const q={x:px,y:py},P=D.cam.project;for(const e of D.entities){if(!usable(e))continue;let d;const y=e.body?e.body.yaw:0;
  if(e.kind==='craft'||e.kind==='beast'){ // its footprint as drawn on screen, plus a margin
   const l=(e.body?.size?.z||4)/2,w=(e.body?.size?.x||2)/2,S=Math.sin(y),C=Math.cos(y),Q=[[w,l],[-w,l],[-w,-l],[w,-l]].map(([u,v])=>P(e.pos.x+u*C+v*S,e.pos.y,e.pos.z-u*S+v*C,{}));if(Q.some(c=>!c))continue;
   let inside=false,m=1e9;for(let i=0,j=3;i<4;j=i++){const A=Q[i],B=Q[j];if(A.y>py!==B.y>py&&px<(B.x-A.x)*(py-A.y)/(B.y-A.y)+A.x)inside=!inside;m=Math.min(m,segDist(q,A,B))}
   if(!inside&&m>(e.kind==='craft'?16:30))continue;d=inside?14:14+m}
  else{const a=P(e.pos.x,e.pos.y,e.pos.z,{}),b=P(e.pos.x,e.pos.y+1.7,e.pos.z,{});if(!a||!b)continue;d=segDist(q,a,b);if(d>44)continue;if(d>22&&best)d+=8}
  if(d<bd){bd=d;best=e}}return best};
const pickAt=(px,py)=>{const p=ray(px,py)||{x:0,y:0,z:0,none:true};return{...p,entity:entityAt(px,py),sx:px,sy:py}};
const tapPicture=(px,py)=>{if(D.cam.mode==='tour')return D.cam.skip();if(H.open){H.open=false;chipSig='';paintChips();return}
 if(!H.card&&D.build?.tapPicture?.(px,py))return; // building has first call on a tap
 const h=pickAt(px,py);if(typeof D.hud.pick==='function'&&D.hud.pick(h))return;if(H.card)return;
 if(h.entity&&h.entity!==D.active){D.select(h.entity);return}if(h.entity||h.none)return;const e=D.active;if(!e)return;
 // sand for everyone; a craft may also be sent by tapping the shallows in front of the beach
 if(e.kind==='craft'){if(h.dry||h.depth<.9)D.orderTo(e,h)}else if(h.dry||h.depth<1)D.orderTo(e,h)};
/* ================= everything below needs a page ================= */
let ptr=new Map(),tap=null,armKeys=false,$={},pageNo=0,chipSig='',actSig={},goalShown='',itemSig='';
const el=(t,c,h)=>{const n=document.createElement(t);if(c)n.className=c;if(h!=null)n.innerHTML=h;return n};
const button=(cls,html,run,label)=>{const b=el('button',cls,html);b.type='button';if(label)b.setAttribute('aria-label',label);b.addEventListener('click',e=>{e.preventDefault();run&&run()});return b};
let fitN=0;
const showCard=()=>{if(!$.card)return;const c=H.card,box=$.card;$.app.classList.toggle('carded',!!c);box.hidden=!c;if(!c){box.replaceChildren();H.inset={b:0,r:0};H.dirty=true;chipSig='';return}
 H.open=false;box.className=(c.kind||'')+(c.size==='wide'?' wide':'');box.setAttribute('aria-label',c.title||'');
 const lines=(c.lines||[]).filter(l=>l!=null&&l!==''),L=el('div','lines');const mk=l=>el('p','',typeof l==='object'?(l.icon?svg(l.icon,l.text):'')+`<span>${esc(l.text)}</span>`:esc(l));for(const l of lines)L.append(mk(l));
 const btn=b=>button((b.main?'main ':'')+(b.toggle?'tog ':'')+(b.on?'on ':''),(b.icon?svg(b.icon,b.label):'')+`<span>${esc(b.label)}</span>`+(b.toggle?'<i class="box"></i>':''),()=>runCard(b));
 const title=c.title?[el('h1','',esc(c.title))]:[];
 if(c.kind==='load'&&c.slots){box.replaceChildren(...loadPlan(c,btn,[...title,L]));const T=box.querySelector('.tray'),n=getComputedStyle(T).gridTemplateColumns.split(' ').length,k=(c.tray||[]).length%n,b=T.lastElementChild;if(b.classList.contains('main'))b.style.gridColumn=k?`${k+1} / -1`:'1 / -1'}
 else{const B=el('div','btns');for(const b of c.buttons||[]){const n=btn(b);if(b.toggle)n.setAttribute('aria-pressed',!!b.on);B.append(n)}
  // the main choice takes a whole row, the others go two to a row
  if(c.kind!=='menu'){const o=[...B.children].filter(b=>!b.classList.contains('main'));for(const b of B.children)if(b.classList.contains('main')||o.length%2&&b===o[o.length-1])b.style.gridColumn='1 / -1'}
  box.replaceChildren(...title,...(lines.length?[L]:[]),B)}
 // never scroll: if a long card does not fit, show its lines a page at a time
 if(lines.length>1&&c.kind!=='load'){fitN=lines.length;const from=H.page||0;const show=n=>{L.replaceChildren(...lines.slice(from,from+n).map(mk));if(from+n<lines.length||from)L.append(button('',`<span>${from+n<lines.length?'More':'From the top'}</span>`,()=>{H.page=from+n<lines.length?from+n:0;showCard()}))};
  if(from)show(lines.length);while(box.scrollHeight>box.clientHeight+1&&fitN>1)show(--fitN)}
 // tell the camera how much of the picture is covered
 H.inset=landscape()?{b:0,r:box.offsetWidth}:{b:box.offsetHeight,r:0};paintFocus()};
/* deck from above, bow at the top. Body-local +X is port, which is the left side of this plan. */
const loadPlan=(c,btn,head)=>{const w=el('div','pack'),deck=el('div','deck'+(c.size==='wide'?' wide':'')),zs=[...new Set(c.slots.map(s=>s.at[1]))].sort((a,b)=>b-a),xs=[...new Set(c.slots.map(s=>s.at[0]))].sort((a,b)=>b-a);
 deck.innerHTML='<svg viewBox="0 0 100 14" preserveAspectRatio="none"><path d="M1 14L22 1H78L99 14" vector-effect="non-scaling-stroke"/></svg>';
 for(const s of c.slots){if(s.id&&!s.first)continue;const mate=s.id&&c.slots.find(o=>o!==s&&o.id===s.id&&!o.first&&o.at[0]===s.at[0]&&zs.indexOf(o.at[1])===zs.indexOf(s.at[1])+1);
  const b=button(s.id?'full':'empty',s.id?svg(I[s.id]?s.id:s.icon,s.label):'',s.id?s.run:null,s.id?'Take off '+s.label:'Empty square');b.style.gridColumn=xs.indexOf(s.at[0])+1;b.style.gridRow=zs.indexOf(s.at[1])+1+' / span '+(mate?2:1);if(!s.id)b.tabIndex=-1;deck.append(b)}
 const tray=el('div','tray');for(const t of c.tray||[]){const b=button(t.on?'':'off',`<span class="kg">${svg(I[t.id]?t.id:t.icon,t.label)}${t.kg}kg</span><span class="nm">${esc(t.label)}</span><span class="pips">${'<i></i>'.repeat(Math.min(4,Math.max(0,t.left)))}</span>`,t.on?t.run:null,`Put on ${t.label}, ${t.kg} kilograms, ${t.left} left`);b.setAttribute('aria-disabled',!t.on);tray.append(b)}
 for(const b of c.buttons||[])tray.append(btn(b));const side=el('div','side');
 // a narrow deck is tall, so its words go beside it; a wide deck is short, so they go above
 if(c.size==='wide'){side.append(tray);if(landscape()){const l=el('div','side');l.append(deck,tray.lastElementChild);w.append(l,side)}else w.append(deck,side);return[...head,w]}side.append(...head,tray);w.append(deck,side);return[w]};
const focusables=()=>[...$.card.querySelectorAll('button')];
const paintFocus=()=>{const F=focusables();F.forEach((b,i)=>b.classList.toggle('focus',i===H.focus))};
const moveFocus=d=>{const n=focusables().length;if(n){H.focus=((H.focus??-1)<0?(d>0?0:n-1):(H.focus+d+n)%n);paintFocus()}};
const cardGo=()=>{const F=focusables(),b=H.focus>=0?F[H.focus]:F.find(b=>b.classList.contains('main'))||F[0];b&&b.click()};
/* ---------- drawing the controls. Each part is rebuilt only when what it shows has changed. ---------- */
/* who you are: one square. Opened, it is a row of the others with the menu at the end. */
const chip=(e,run)=>{const st=stateOf(e),n=e.kind==='craft'?(String(e.name||'').match(/\d+/)||[''])[0]:'',nm=e.kind==='craft'?(n?'No. '+n:'Boat'):String(e.name||e.kind).split(' ')[0].slice(0,7);const b=button('chip'+(e.lead?' lead':''),artOf(e)+`<span class="nm">${esc(nm)}</span>`+(st?`<span class="st">${svg(st[0])}</span>`:''),run,(e.name||e.kind)+(st?', '+st[1]:''));return b};
const setOpen=v=>{H.open=v;if(v){for(const k of Object.keys(live))finish(k,true);pageNo=0}chipSig='';$.hud.classList.toggle('open',v);paintChips()};
const paintChips=()=>{const box=$.chips,e=D.active,open=!!H.open;$.hud.classList.toggle('open',open);
 if(!open){const sig='who'+e?.id+(stateOf(e)?.[0]||'')+(e?.lead?'l':'');if(sig===chipSig)return;chipSig=sig;const b=e?chip(e,()=>setOpen(true)):button('chip',svg('person')+'<span class="nm">Who</span>',()=>setOpen(true));b.classList.add('who');b.setAttribute('aria-label',`You are ${e?.name||'nobody'}. Change, or open the menu`);b.setAttribute('aria-expanded','false');box.replaceChildren(b);return}
 const L=roster().filter(o=>o!==e),cap=Math.max(2,Math.floor((H.view.w-16+6)/62)-1),paged=L.length>cap,per=paged?cap-1:cap,pages=Math.max(1,Math.ceil(L.length/per));pageNo%=pages;const show=L.slice(pageNo*per,pageNo*per+per);
 const sig=[cap,pageNo,L.length,...show.map(o=>o.id+(stateOf(o)?.[0]||''))].join();if(sig===chipSig)return;chipSig=sig;const kids=show.map(o=>chip(o,()=>{setOpen(false);D.select(o)}));
 if(paged)kids.push(button('chip next',svg('more')+'<span class="nm">More</span>',()=>{pageNo++;chipSig='';paintChips()},'More people and machines'));kids.push(button('chip menu',svg('menu')+'<span class="nm">Menu</span>',()=>{setOpen(false);openMenu()},'Pause and settings'));box.replaceChildren(...kids)};
const paintActs=()=>{const V=verbs();for(const b of $.act){const k=b.dataset.k,v=V.find(v=>v&&v.key===k),h=live[k],sig=v?v.label+'|'+v.icon+'|'+(v.on!==false)+'|'+(h?h.mode:''):'none';if(actSig[k]===sig)continue;actSig[k]=sig;const big=k==='a';
  b.className='act '+(big?'big':'small')+(v?v.on!==false?' ready':' off':' none')+(h?' down':'');b.disabled=!v;b.innerHTML=v?svg(v.icon,v.label)+`<span>${esc(v.label)}</span>`:'';b.setAttribute('aria-label',v?v.label:'No action here')}
 const B=D.build,held=!!B?.held,turn=held||!!B?.last,pop=B?.charges>0,sig=''+held+turn+pop; // a piece just placed can still be turned
 if(sig!==buildShown){buildShown=sig;$.build.hidden=!turn;$.build.children[1].hidden=!held;$.held.hidden=!held;$.pop.hidden=!pop}if(held){const t=String(D.build.label?.()??'');if(t!==heldText)$.held.textContent=heldText=t}};
let buildShown='',heldText='';
/* The horn asks once more before it starts the clock. */
let sureHorn=0,hornShown='';const tapHorn=()=>{if(!U.horn)return;if(sureHorn){sureHorn=0;const f=U.horn;U.horn=null;releaseAll();f()}else{sureHorn=1;H.dirty=true;setTimeout(()=>{sureHorn=0;H.dirty=true},3000)}};
const paintStatus=()=>{if(U.goal!==lastGoal){lastGoal=U.goal;if(U.goal&&U.msgT<=0){U.msg=U.goal;U.msgT=3}}const g=U.msgT>0?U.msg:'';if(goalShown!==g){goalShown=g;$.goal.textContent=g||'';$.goal.classList.toggle('long',String(g||'').length>28)}
 if(U.tide!=null)$.tide.style.transform=`scaleX(${D.clamp(U.tide)})`;{const h=!!U.horn;if(!h)sureHorn=0;const t=h?(sureHorn?'Sure?':'Horn'):'';if(hornShown!==t){hornShown=t;$.horn.hidden=!h;$.horn.innerHTML=h?svg('horn')+`<span>${t}</span>`:'';$.horn.classList.toggle('sure',!!sureHorn);$.horn.setAttribute('aria-label',sureHorn?'Press again to start the tide':'Sound the horn and start the tide')}}
 $.time.style.visibility=U.time==null?'hidden':'';if(U.time!=null){const s=Math.max(0,Math.ceil(U.time));$.time.textContent=(s/60|0)+':'+String(s%60).padStart(2,'0')}
 // needs fill from the bottom as they are met; only those that need more than one carry a number
 const sig=JSON.stringify(U.items);if(sig!==itemSig){itemSig=sig;$.items.innerHTML=(U.items||[]).map(i=>{const f=D.clamp(i.have/(i.need||1)),g=svg(i.icon,i.label);return`<span class="${f>=1?'ok':''}" role="img" aria-label="${esc(i.label||i.icon)} ${i.have} of ${i.need}"><i class="ic">${g}<i class="fill" style="clip-path:inset(${((1-f)*100).toFixed(0)}% 0 0 0)">${g}</i></i>${i.need>1?Math.min(i.have,99)+'/'+i.need:''}</span>`}).join('')}};
let lastGoal='';
/* the ring appears under the thumb once it moves or rests; at rest only a small hint shows where */
const RING=52;const paintStick=()=>{const on=stick.id!=null&&stick.show||!!stick.latch;$.stick.classList.toggle('on',on);$.stick.classList.toggle('latch',!!stick.latch);if(!on)return;const x=stick.id!=null?stick.cx:64,y0=stick.id!=null?stick.cy:H.view.h-150,y=stick.y||stick.latch;$.base.style.transform=`translate(${x}px,${y0}px)`;$.knob.style.transform=`translate(${stick.x*34}px,${-y*34}px)`};
const landscape=()=>innerWidth>innerHeight;
const measure=()=>{const c=$.view;H.view.w=c.clientWidth;H.view.h=c.clientHeight};
/* ---------- wiring ---------- */
const wire=()=>{
 $.horn.addEventListener('click',tapHorn);addEventListener('keydown',e=>{if(e.code==='KeyH'&&!e.repeat)tapHorn()});
 // action buttons
 for(const b of $.act){const k=b.dataset.k;let id=null;const inside=e=>{const r=b.getBoundingClientRect(),m=14;return e.clientX>r.left-m&&e.clientX<r.right+m&&e.clientY>r.top-m&&e.clientY<r.bottom+m};
  b.addEventListener('pointerdown',e=>{if(id!=null||e.button)return;e.preventDefault();id=e.pointerId;try{b.setPointerCapture(id)}catch{}touchDown(k)});
  b.addEventListener('pointerup',e=>{if(e.pointerId!==id)return;id=null;touchUp(k,inside(e))});const lose=e=>{if(e.pointerId!==id)return;id=null;touchUp(k,false)};b.addEventListener('pointercancel',lose);b.addEventListener('lostpointercapture',lose);
  // screen readers and switch control send a click with no pointer
  b.addEventListener('click',e=>{if(e.detail===0&&!live[k]){const v=find(k);if(v?.hold){touchDown(k);if(live[k])live[k].mode='latch'}else{D.press(k,true);D.press(k,false)}}})}
 // picture. Lower left: the stick, which appears under the thumb; a quick tap there is still a tap on the picture.
 // Elsewhere: tap to choose or order, drag to look round, pinch or wheel to come closer.
 const v=$.view,at=e=>{const r=v.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};let gap=0;
 const steer=p=>{let x=(p.x-stick.cx)/50,y=-(p.y-stick.cy)/50;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}const foot=D.active?.kind==='person'||D.active?.kind==='animal';
  if(foot){if(m<.18)x=y=0}else{const dz=(v,d)=>Math.abs(v)<d?0:(v-Math.sign(v)*d)/(1-d);x=dz(x,.2);y=dz(y,.14);x=x*(.6+.4*Math.abs(x))}
  if(x||y){stick.moved=true;stick.latch=0}stick.x=x;stick.y=y};
 const inZone=p=>!H.card&&!H.open&&D.active&&D.cam.mode!=='tour'&&p.x<H.view.w*.55&&p.y>H.view.h*.4;
 v.addEventListener('pointerdown',e=>{e.preventDefault();if(e.button)return;const p=at(e);try{v.setPointerCapture(e.pointerId)}catch{}
  if(stick.id==null&&!ptr.size&&inZone(p)){Object.assign(stick,{id:e.pointerId,cx:D.clamp(p.x,60,H.view.w-60),cy:D.clamp(p.y,60,H.view.h-60),px:p.x,py:p.y,t:e.timeStamp,far:false,show:false,moved:false,x:0,y:0});const me=stick.t;setTimeout(()=>{if(stick.id===e.pointerId&&stick.t===me)stick.show=true},160);return}
  ptr.set(e.pointerId,p);tap=ptr.size===1?{x:p.x,y:p.y,t:e.timeStamp,id:e.pointerId}:null;if(ptr.size===2){const[a,b]=[...ptr.values()];gap=Math.hypot(a.x-b.x,a.y-b.y)}});
 v.addEventListener('pointermove',e=>{const p=at(e);if(e.pointerId===stick.id){if(!stick.far&&Math.hypot(p.x-stick.px,p.y-stick.py)<9)return;stick.far=stick.show=true;steer(p);return}
  const o=ptr.get(e.pointerId);if(!o)return;if(ptr.size===1){if(tap&&Math.hypot(p.x-tap.x,p.y-tap.y)<12)return;tap=null;D.cam.drag(p.x-o.x,p.y-o.y)}ptr.set(e.pointerId,p);if(ptr.size===2){const[a,b]=[...ptr.values()],n=Math.hypot(a.x-b.x,a.y-b.y);if(gap>10&&n>10)D.cam.pinch(gap/n);gap=n}});
 const endStick=(e,ok)=>{const y=stick.y,moved=stick.moved,quick=ok&&!stick.far&&e.timeStamp-stick.t<350,was=stick.latch;stick.id=null;stick.show=false;stick.x=stick.y=0;if(ok&&moved&&S.hold&&D.active?.kind==='craft'&&Math.abs(y)>.3)stick.latch=Math.sign(y)*Math.max(.5,Math.abs(y));else stick.latch=0;if(quick&&!was)tapPicture(stick.px,stick.py)};
 v.addEventListener('pointerup',e=>{if(e.pointerId===stick.id)return endStick(e,true);const t=tap;ptr.delete(e.pointerId);tap=null;if(t&&t.id===e.pointerId&&e.timeStamp-t.t<600)tapPicture(t.x,t.y)});
 const drop=e=>{if(e.pointerId===stick.id)return endStick(e,false);ptr.delete(e.pointerId);if(tap?.id===e.pointerId)tap=null};v.addEventListener('pointercancel',drop);v.addEventListener('lostpointercapture',drop);
 v.addEventListener('wheel',e=>{e.preventDefault();D.cam.pinch(Math.exp(D.clamp(e.deltaY,-120,120)*.0016))},{passive:false});
 $.build.children[0].addEventListener('click',()=>D.build?.rotate?.());$.pop.innerHTML=svg('burst')+'<span>Pop</span>';$.pop.addEventListener('click',()=>D.build?.pop?.());$.build.children[1].addEventListener('click',()=>D.build?.drop?.());
 // keyboard
 const ACT={Space:'a',KeyE:'b',KeyQ:'c'};
 addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const c=e.code;if(H.card){if(['ArrowDown','ArrowRight'].includes(c)||c==='Tab'&&!e.shiftKey)moveFocus(1);else if(['ArrowUp','ArrowLeft','Tab'].includes(c))moveFocus(-1);else if(c==='Space'||c==='Enter'){if(!e.repeat)cardGo()}else if((c==='Escape'||c==='KeyP')&&H.inMenu)closeMenu();else return;e.preventDefault();return}
  if(c==='Tab'){e.preventDefault();if(!e.repeat)cycle(e.shiftKey?-1:1);return}if(c==='Escape'||c==='KeyP'){openMenu();return}if(D.build&&!e.repeat){const B=D.build;if(c==='KeyR'&&(B.held||B.last)){B.rotate?.();return}if(c==='KeyX'&&B.held){B.drop?.();return}if(c==='KeyB'&&B.charges>0){B.pop?.();return}}if(ACT[c]){e.preventDefault();if(!e.repeat){keys[c]=1;D.press(ACT[c],true)}return}if(/^(Key[WASD]|Arrow)/.test(c)){e.preventDefault();keys[c]=1}});
 addEventListener('keyup',e=>{const c=e.code;if(ACT[c]&&keys[c])finish(ACT[c]);delete keys[c]});
 // anything that takes the page away lets go of everything
 addEventListener('blur',releaseAll);addEventListener('pagehide',releaseAll);addEventListener('resize',()=>{releaseAll();measure();chipSig='';if(H.card)showCard()});document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()});
 addEventListener('gamepaddisconnected',()=>{pad={x:0,y:0,b:0};releaseAll()});for(const t of['contextmenu','gesturestart','dblclick','selectstart','dragstart'])document.addEventListener(t,e=>e.preventDefault());
 document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false})};
/* gamepad: left stick moves, right stick looks, A / X / B are the three actions, bumpers change who you are, menu pauses */
const readPad=dt=>{let p=null;try{p=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected)}catch{}if(!p||!document.hasFocus()){if(pad.x||pad.y){pad.x=pad.y=0}return}const dz=v=>Math.abs(v)<.18?0:(v-Math.sign(v)*.18)/.82;pad.x=dz(p.axes[0]||0);pad.y=-dz(p.axes[1]||0);const lx=dz(p.axes[2]||0),ly=dz(p.axes[3]||0);if(lx||ly)D.cam.drag(-lx*260*dt,ly*200*dt);
 let b=0;p.buttons.forEach((q,i)=>{if(q.pressed)b|=1<<i});if(!pad.seen){pad.seen=true;pad.b=b;return}const down=i=>b>>i&1&&!(pad.b>>i&1),up=i=>!(b>>i&1)&&pad.b>>i&1;
 if(H.card){if(down(13)||down(15))moveFocus(1);if(down(12)||down(14))moveFocus(-1);if(down(0))cardGo();if(down(9)&&H.inMenu)closeMenu()}
 else{for(const[i,k]of[[0,'a'],[2,'b'],[1,'c']]){if(down(i))D.press(k,true);if(up(i))finish(k)}if(down(5))cycle(1);if(down(4))cycle(-1);{const B=D.build;if(B){if(down(12)&&(B.held||B.last))B.rotate?.();if(down(13)&&B.held)B.drop?.();if(down(3)&&B.charges>0)B.pop?.()}}if(down(9))openMenu()}
 if(b>>6&1)D.cam.pinch(1+dt);if(b>>7&1)D.cam.pinch(1-dt);pad.b=b};
D.events.listen('select',()=>{ // a new body in hand: let go of the old one, and ignore a still-held stick for a moment
 for(const k of Object.keys(live))finish(k,true);stopFollow();stick.latch=0;mute=stick.id!=null||Object.keys(keys).length?.5:0;driven.s=driven.t=0;H.dirty=true});
let slowT=0;
D.mod({name:'helm',order:70,
 init(){if(!D.gfx)return;for(const n of['app','hud','view','goal','time','items','chips','stick','base','knob','acts','build','held','pop','horn','card'])$[n]=document.getElementById(n);$.tide=document.getElementById('tidefill');$.act=[...$.acts.querySelectorAll('.act')];$.build.children[0].innerHTML=svg('turn')+'<span>Turn</span>';$.build.children[1].innerHTML=svg('drop')+'<span>Drop</span>';wire();measure();new ResizeObserver(()=>{measure();chipSig=''}).observe($.view);paintStick()},
 reset(){stopFollow();for(const k of Object.keys(live))delete live[k];U.msg=null;U.msgT=0;U.items=[];H.dirty=true;if(H.inMenu){H.inMenu=false;D.paused=false}H.card=null;H.open=false;releaseAll();showCard()},
 frame(dt){if(!$.view)return;readPad(dt);
  for(const k of Object.keys(live)){const h=live[k];if(h.entity!==D.active||h.verb.hold&&!find(k))finish(k,true)}
  drive(dt);if(U.msgT>0&&(U.msgT-=dt)<=0)H.dirty=true;if(H.card)return;paintStick();paintActs();slowT+=dt;if(H.dirty||slowT>.2){slowT=0;H.dirty=false;paintStatus();paintChips()}}});
})();
