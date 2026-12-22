/* DIRECTOR. The five-minute landing: three waves, one rising tide, one yard to raise above the tide line.
   Owner: conductor. Everything counts only where it physically is. No bonus points for tricks. */
const G=D.game={phase:'title',wave:0,t:0,length:300,round:1,crafts:[],log:[],auto:false,result:null};
/* where the yard goes: the hard track, above the highest water */
G.YARD_Z=-23.5;
G.need=[
 {id:'power',label:'Generator',icon:'power',need:1,count:()=>ashore(b=>b.cargo==='generator')},
 {id:'kitchen',label:'Griddle',icon:'griddle',need:1,count:()=>ashore(b=>b.cargo==='griddle')},
 {id:'stores',label:'Stores',icon:'crate',need:5,count:()=>ashore(b=>['crate','plate','drum','bale','slab'].includes(b.cargo))},
 {id:'beast',label:'Beast',icon:'beast',need:1,count:()=>{let n=0;for(const b of D.beasts){if(b.pos.z<G.YARD_Z+3)b.landed=true;if(b.landed&&!b.drowned)n++}return n}},
 {id:'crew',label:'Crew',icon:'person',need:6,count:()=>{let n=0;for(const p of D.people){if(p.pos.z<G.YARD_Z+4&&!p.afloat)p.landed=true;if(p.landed&&p.alive!==false)n++}return n}}];
const ashore=f=>D.cargo.filter(b=>!b.gone&&b.pos.z<G.YARD_Z&&f(b)).length;

/* What can be put aboard. slots = deck squares used. kg is shown so trim is a decision. */
const STOCK={
 hands:{label:'Three hands',kg:255,slots:1,icon:'person',put:(c,x,z)=>{for(let i=0;i<3;i++)c.place(crew(c),x+(i-1)*.62,z+(i%2)*.5)}},
 plates:{label:'Sand plates',kg:360,slots:1,icon:'plate',put:(c,x,z)=>{for(let i=0;i<3;i++)cargo('plate',c,x,z,i*.16)}},
 crates:{label:'Two crates',kg:300,slots:1,icon:'crate',put:(c,x,z)=>{cargo('crate',c,x-.55,z);cargo('crate',c,x+.55,z)}},
 pails:{label:'Orange pails',kg:60,slots:1,icon:'pail',put:(c,x,z)=>{for(let i=0;i<3;i++)cargo('pail',c,x+(i-1)*.6,z)}},
 generator:{label:'Generator',kg:420,slots:1,icon:'power',put:(c,x,z)=>cargo('generator',c,x,z)},
 griddle:{label:'Griddle and cook',kg:340,slots:1,icon:'griddle',put:(c,x,z)=>{cargo('griddle',c,x,z);c.place(crew(c,'cook'),x+.95,z-.3)}},
 donkey:{label:'Donkey',kg:220,slots:1,icon:'donkey',put:(c,x,z)=>animal('donkey',c,x,z)},
 dog:{label:'Dog',kg:30,slots:1,icon:'dog',put:(c,x,z)=>animal('dog',c,x,z)},
 duck:{label:'The Duck',kg:2000,slots:2,icon:'beast',put:(c,x,z)=>beast('duck',c,x,z)},
 croc:{label:'Crocodile',kg:3600,slots:2,icon:'beast',put:(c,x,z)=>beast('croc',c,x,z)},
 tusk:{label:'Tusker',kg:5200,slots:2,icon:'beast',put:(c,x,z)=>beast('tusk',c,x,z)}};
G.stock=STOCK;
/* deck squares, bow first. Beasts take two squares in the same column. */
const SQUARES={small:[[0,3.5],[0,1.5],[0,-.5],[0,-2.3]],wide:[[-2.6,5],[2.6,5],[-2.6,1],[2.6,1],[-2.6,-2.6],[2.6,-2.6]],work:[[0,1.2]]};
G.WAVES=[
 {name:'First wave',water:'Low water. Every obstacle shows. Clear a lane.',at:0,surf:.75,
  lead:{size:'small',x:-6,load:['hands','plates','pails','hands'],stock:{hands:2,plates:2,pails:1,crates:1,donkey:1,duck:1}},
  others:[{size:'small',x:14,load:['hands','crates','crates','dog']}]},
 {name:'Second wave',water:'Half tide. The obstacles are just under.',at:88,surf:1,
  lead:{size:'wide',x:4,load:['croc','tusk','generator','hands'],stock:{croc:1,tusk:1,generator:1,hands:2,plates:1,crates:2}},
  others:[{size:'small',x:-20,load:['hands','crates','donkey']}]},
 {name:'Third wave',water:'High water, short beach, biggest surf.',at:182,surf:1.3,
  lead:{size:'small',x:-2,load:['griddle','crates','hands'],stock:{griddle:1,crates:2,hands:1,generator:1,plates:1,duck:1}},
  others:[{size:'small',x:20,load:['crates','hands','crates']},{size:'work',x:-14,load:[]}]}];

const LOOKS=['plank','wide','quick','pail','scarf'];let looks=0;
const crew=(c,look)=>{const p=D.makePerson({look:look||(looks<LOOKS.length?LOOKS[looks++]:'hand'),x:c.body.pos.x,y:c.body.pos.y,z:c.body.pos.z});p.home=c;return p};
const cargo=(k,c,x,z,up=0)=>{const b=D.makeCargo(k,{x:c.body.pos.x,y:c.body.pos.y+up,z:c.body.pos.z});if(b){c.place(b,x,z);if(up)b.pos.y+=up}return b};
const beast=(k,c,x,z)=>{const b=D.makeBeast(k,{x:c.body.pos.x,y:c.body.pos.y+1,z:c.body.pos.z,yaw:Math.PI});if(b)c.place(b.body||b,x,z);return b};
const animal=(k,c,x,z)=>{const a=D.makeAnimal(k,{x:c.body.pos.x,z:c.body.pos.z});if(a)c.place(a,x,z);return a};

/* turn a list of names into squares, front to back; anything that does not fit stays on the ship */
G.pack=(size,list)=>{const sq=SQUARES[size],used=sq.map(()=>null),cols=size==='wide'?2:1;for(const id of list){const s=STOCK[id];
  for(let i=0;i<sq.length;i++){if(used[i])continue;if(s.slots===1){used[i]={id,first:true,at:sq[i]};break}
   const j=i+cols;if(j<sq.length&&!used[j]){const at=[sq[i][0],(sq[i][1]+sq[j][1])/2];used[i]={id,first:true,at};used[j]={id,first:false,at};break}}}
 return used};
G.kg=list=>list.reduce((s,id)=>s+STOCK[id].kg,0);
G.spawn=(def,z=74)=>{// the open lane nearest the planned spot that no other boat or wreck is lying in
 const L=G.lanes,busy=x=>D.crafts.reduce((n,c)=>n+(c.order?.home&&!c.sunk?0:Math.max(0,1-Math.abs((c.site??c.pos.x)-x)/9)),0);
 if(L?.length)def={...def,x:[...L].sort((a,b)=>Math.abs(a.x-def.x)*.05+busy(a.x)*3-Math.abs(b.x-def.x)*.05-busy(b.x)*3)[0].x};
 const c=D.makeCraft({size:def.size,x:def.x,z,yaw:Math.PI,name:def.name});for(const s of G.pack(def.size,def.load))if(s?.first)STOCK[s.id].put(c,...s.at);
 c.site=def.x;c.born=G.t;c.load0=def.load.slice();G.crafts.push(c);return c};

/* ---------- running order ---------- */
G.begin=()=>{G.phase='load';G.openWave(0)};
G.openWave=n=>{G.wave=n;const w=G.WAVES[n];G.lead={...w.lead,load:[...w.lead.load]};G.phase='load';G.loadT=0;D.events.emit('wave',{n,what:'load'});if(!G.auto){G.loadCard();D.sound?.music?.('loading')}};
G.launch=()=>{if(G.phase!=='load')return;const w=G.WAVES[G.wave];D.hud?.card?.(null);D.sound?.music?.(null);D.sea.surf=w.surf;
 for(const c of D.crafts)if(c.lead&&!c.sunk)c.order={home:true};
 const lead=G.spawn({...G.lead,name:'No. '+(1+G.crafts.length)});lead.lead=true;w.others.forEach((o,i)=>{const c=G.spawn({...o,name:'No. '+(1+G.crafts.length)},84+10*i);c.order=o.size==='work'?null:{x:c.site};if(o.size==='work')c.job='tow'});
 G.phase='live';G.launched=G.t;D.select(lead);D.cam?.shot?.('wide',3);G.told=0;D.events.emit('wave',{n:G.wave,what:'launch'});
 say(G.wave?w.water:'Push up. Land between the two orange posts.',6)};
G.finish=why=>{if(G.phase==='end')return;const got=G.need.map(n=>({...n,have:n.count(),ok:n.count()>=n.need}));const won=got.every(n=>n.ok);
 G.result={won,why,got:got.map(({id,label,have,need,ok})=>({id,label,have,need,ok})),time:Math.round(G.t),sunk:D.crafts.filter(c=>c.sunk).length,crushed:G.crushed||0};
 G.phase='end';D.events.emit(won?'win':'lose',{result:G.result});D.look?.set?.(won?'break':'night',6);D.cam?.end?.();if(!G.auto)G.endCard()};
/* something useful to control when the old choice is gone: a person first, then a beast, then a boat */
G.handOver=()=>{const a=D.active?.pos||{x:0,z:0},near=L=>L.filter(e=>e!==D.active&&e.alive!==false&&!e.sunk&&!e.drowned&&!e.extra).sort((p,q)=>Math.hypot(p.pos.x-a.x,p.pos.z-a.z)-Math.hypot(q.pos.x-a.x,q.pos.z-a.z))[0];const e=near(D.people)||near(D.beasts)||near(D.crafts);if(e)D.select(e)};
const say=(t,s)=>{G.last=t;D.hud?.message?.(t,s||4)};

/* ---------- cards ---------- */
G.titleCard=()=>D.hud?.card?.({title:'Upback D-Day',lines:['Land the yard before the tide does.','Three waves. Five minutes. Iron breaks, people swim.'],buttons:[{label:'Load the first boat',main:true,run:G.begin}]});
G.loadCard=()=>{const w=G.WAVES[G.wave],L=G.lead,used=G.pack(L.size,L.load),fits=used.filter(u=>u?.first).map(u=>u.id),free=used.filter(u=>!u).length;L.load=fits;
 const left=id=>(L.stock[id]||0)-L.load.filter(x=>x===id).length;const kg=G.kg(L.load),mz=used.reduce((s,u)=>s+(u?.first?STOCK[u.id].kg*u.at[1]:0),0)/Math.max(1,kg);
 D.hud?.card?.({kind:'load',title:w.name,lines:[G.note||w.water,`${kg} kg aboard, ${mz>1.1?'heavy at the bow':mz<-1.1?'heavy at the stern':'level'}.`],
  slots:used.map((u,i)=>({i,at:SQUARES[L.size][i],id:u?.id||null,first:!!u?.first,label:u?STOCK[u.id].label:'Empty',icon:u?STOCK[u.id].icon:null,run:()=>{if(u){L.load.splice(L.load.indexOf(u.id),1);G.loadCard()}}})),size:L.size,
  tray:Object.keys(L.stock).map(id=>({id,label:STOCK[id].label,kg:STOCK[id].kg,icon:STOCK[id].icon,left:left(id),on:left(id)>0,run:()=>{if(left(id)<=0)return;if(G.pack(L.size,[...L.load,id]).filter(u=>u?.first).length>L.load.length)L.load.push(id);else G.note=STOCK[id].slots>1?'No room. It needs two squares in a line.':'The deck is full. Tap a square to clear it.';G.loadCard()}})),
  buttons:[{label:'Launch',main:true,run:G.launch}]});G.note=null};
G.endCard=()=>{const r=G.result;D.hud?.card?.({kind:'end',title:r.won?'The yard is up':'The tide has it',lines:[r.won?'Power, kitchen, stores, a beast and a dry crew.':'Still needed: '+r.got.filter(g=>!g.ok).map(g=>g.label.toLowerCase()).join(', ')+'.',r.sunk?`${r.sunk} craft lost. They stay where they are.`:'Every craft came home.'],
  buttons:[{label:'Same beach, next tide',main:true,run:()=>G.again(true)},{label:'Fresh beach',run:()=>G.again(false)}]})};

/* The next landing starts on what this one left: sand, wrecks, moved iron. */
G.again=keep=>{const f=D.ground.field,save=keep?{y:f?.y?.slice(),pack:f?.pack?.slice(),obs:D.obstacles.filter(b=>!b.gone).map(b=>({kind:b.obstacle||'cross',pos:b.pos.clone(),quat:b.quat.clone()})),wrecks:D.crafts.filter(c=>c.sunk).map(c=>({pos:c.body.pos.clone(),yaw:c.body.yaw})),round:G.round+1}:{round:1};
 G.carry=save;D.hud?.card?.(null);if(!keep)D.seed=D.seed+1>>>0;D.reset();G.begin()};

D.mod({name:'director',order:80,
 init(){this.setup();D.events.listen('crush',()=>G.crushed=(G.crushed||0)+1);D.events.listen('sunk',e=>{say('She is down. She breaks the waves now.',4);if(D.active?.sunk)G.handOver()});
  // leaving the player's boat with its ramp down: the crew takes her home when she is empty
  D.events.listen('select',e=>{const c=e.from;if(c?.lead&&!c.sunk&&c.ramp>.5&&!c.order)c.order={x:c.pos.x}});
  D.events.listen('steal',()=>say('The raccoons have it.',3));D.events.listen('capsize',()=>say('Over she goes.',3));if(!G.auto&&D.gfx)setTimeout(()=>{if(G.phase==='title'){if(D.q.has('play')){G.begin();G.launch()}else G.titleCard()}},0)},
 reset(){this.setup()},
 setup(){G.phase='title';G.wave=0;G.t=0;G.crafts=[];G.result=null;G.crushed=0;G.lit=false;G.told=0;G.hold=0;looks=0;D.sea.setTide(-.6);D.sea.surf=.75;D.crewGoal={x:0,z:-27};D.look?.set?.('morning',0);
  const k=G.carry;G.carry=null;G.round=k?.round||1;
  if(k?.obs){const f=D.ground.field;if(f&&k.y){f.y.set(k.y);f.pack.set(k.pack);f.version++;if(f.stripVersion)for(let i=0;i<f.stripVersion.length;i++)f.stripVersion[i]=(f.stripVersion[i]||0)+1}for(const o of k.obs){const b=D.makeObstacle(o.kind,{x:o.pos.x,z:o.pos.z});if(b){b.pos.copy(o.pos);b.quat.copy(o.quat);b.sync()}}for(const w of k.wrecks)D.makeObstacle('wreck',{x:w.pos.x,z:w.pos.z,yaw:w.yaw})}
  else G.lanes=D.scatterObstacles?.(D.makeRng(D.seed^0x5a17))?.lanes||G.lanes;
  const r=D.makeRng(D.seed^77);for(let i=0;i<3;i++)D.makeAnimal('raccoon',{x:-30+r()*60,z:-30-r()*3})},
 step(dt){if(G.phase==='title'||G.phase==='end')return;
  if(!(G.phase==='load'&&G.wave===0))G.t+=dt;
  // the tide does not wait for loading
  D.sea.setTide(D.mix(-.6,.9,D.clamp(G.t/(G.length*.92))));
  if(G.phase==='load'){G.loadT+=dt;if(G.wave>0&&G.loadT>40)G.launch()}
  else if(G.wave<2&&G.t>=G.WAVES[G.wave+1].at&&!(D.active?.lead&&D.active.kind==='craft'&&!D.active.sunk&&!D.active.done&&G.t<G.WAVES[G.wave+1].at+25))G.openWave(G.wave+1);
  if(D.tick%30===0){const n=G.need.map(n=>({id:n.id,icon:n.icon,label:n.label,have:Math.min(n.need,n.count()),need:n.need}));G.items=n;D.hud?.set?.({goal:n.every(i=>i.have>=i.need)?'Yard complete':'Get the yard above the tide line',tide:G.t/G.length,time:Math.max(0,G.length-G.t),items:n});
   if(n.every(i=>i.have>=i.need)&&G.wave===2&&G.phase==='live'){G.hold=(G.hold||0)+.5;if(G.hold>4)G.finish('complete')}else G.hold=0}
  const a=D.active;
  if(G.told===0&&a?.lead&&a.aground&&a.ramp>.9){G.told=1;G.toldAt=G.t;say('They know the job. Tap a face to help carry.',6)}
  // the boat's work is done: step ashore with the crew unless the player is still using her
  if(G.told===1&&G.t-G.toldAt>5&&a?.lead){if(Math.abs(D.ctl.throttle)<.1&&Math.abs(D.ctl.steer)<.1){G.told=2;const b=D.beasts.find(b=>a.aboard?.().includes(b));if(b)D.select(b);else G.handOver();say(D.active?.kind==='beast'?'Drive her past the road.':'Carry it to the orange square.',6)}else G.toldAt=G.t-3}
  for(const b of D.beasts)if(b.drowned&&!b.mourned){b.mourned=true;say(G.wave<2?'Drowned. The Duck can still come later.':'Drowned. Winch her out.',5);if(b===a)G.handOver()}
  if(G.t>=G.length)G.finish('tide');
  if(D.look?.set&&!G.lit&&G.t>205){G.lit=true;D.look.set('break',40)}}});

/* The two things a newcomer must find in the picture: where to land, and where the yard goes. */
D.mod({name:'marks',order:81,init(){if(!D.scene)return;const m=new THREE.MeshStandardMaterial({color:0xf26a1b,roughness:.6,emissive:0xf26a1b,emissiveIntensity:.25}),bar=(w,d,x,z)=>{const n=Math.ceil(Math.max(w,d)/1.2),q=new THREE.InstancedMesh(new THREE.BoxGeometry(.8,.1,.8),m,n),t=new THREE.Matrix4();for(let i=0;i<n;i++){const a=(i+.5)/n-.5,X=x+a*w*(w>d),Z=z+a*d*(d>=w);t.makeTranslation(X,D.ground.sample(X,Z).y+.04,Z);q.setMatrixAt(i,t)}q.receiveShadow=true;return q};
  this.yard=new THREE.Group();this.yard.add(bar(20,.5,0,-24),bar(20,.5,0,-33),bar(.5,9,-10,-28.5),bar(.5,9,10,-28.5));D.scene.add(this.yard);
  const post=()=>{const g=new THREE.Group(),a=new THREE.Mesh(new THREE.BoxGeometry(.4,5,.4),m),b=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.1,.2),m);a.position.y=2.2;b.position.y=4.4;a.castShadow=b.castShadow=true;g.add(a,b);D.scene.add(g);return g};this.posts=[post(),post()]},
 frame(){if(!this.posts)return;const c=[...G.crafts].reverse().find(c=>c.lead&&!c.sunk&&c.alive!==false),on=!!c&&G.phase==='live'&&c.ramp<.9&&!c.order?.home;this.posts.forEach((p,i)=>{p.visible=on;if(on){const w=(c.size==='wide'?7:3.4)*(i?1:-1),z=2,x=c.site+w;p.position.set(x,D.ground.sample(x,z).y,z)}})}});
