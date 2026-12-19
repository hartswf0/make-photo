// Run with Node 22+. No browser, network, camera or installed packages.
// Exercise the actual bundled Three.js transforms, physics, grip solver,
// lease journal and QR/room protocol. Inputs are synthetic and the paired
// clients communicate over a deterministic in-memory BroadcastChannel.
'use strict';
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2] || require('node:path').join(__dirname,'../bucket-bet.html'),'utf8');
let checks=0;
function check(pass,label){assert.ok(pass,label);checks++}
function cut(a,b,start=0){
  const i=html.indexOf(a,start),j=html.indexOf(b,i+1);
  assert(i>=0&&j>i,'Missing section '+a+' to '+b);
  return html.slice(i,j)
}
for(const key of ['id="rail"','id="dockSpot"','<footer','rows.length>=24','Rig full','Pass twice'])check(!html.includes(key),key);
const three={};
vm.runInNewContext(cut('!function(t,e){"object"==typeof exports','</script>'),three);
const T=three.THREE,V=T.Vector3,noop=()=>{},clamp=(n,l=0,h=1)=>Math.min(h,Math.max(l,n));
const api={fire:{heatAt:()=>0}},scene=new T.Scene(),machines=[0,1,2,3].map(i=>({
  i,name:['tow','trash','dig','runner'][i],root:new T.Group(),w:2.3,l:5.8,x:0,z:0,roll:0,nose:0,alt:0,v:0
}));
const [garage,packer,digger,runner]=machines,driver=packer;
const tether={bodies:machines.map(car=>({car,root:car.root,mass:3.58})),retire:noop,launch:noop};
const rows=new Map([[driver,Array.from({length:6},(_,i)=>({type:'Road',hub:{position:{z:i<2?1.6:-1.6}}}))]]);
const lab={api,T,V,scene,machines,garage,packer,digger,runner,driver,rows,tether,ground:()=>0,earth:{height:()=>0},pond:()=>99,studs:{fittings:()=>({studs:0,wings:0,spring:0})},toss:noop,beep:noop,notify:noop,scar:noop,collisions:noop,studio:{on:false},worldPt:r=>r.getWorldPosition(new V()),wreck:{},bin:{},clock:0,clamp,cos:Math.cos,sin:Math.sin,abs:Math.abs,length:Math.hypot,
  sm:(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)},mix:(a,b,k)=>a+(b-a)*k,approach:(a,b,d)=>a+clamp(b-a,-d,d)};
vm.runInNewContext([
  cut('const specs={Road:', 'const shade='),
  cut('function tune(m){','function set(m,a,type)'),
  cut('function driveUtility(m,dt,throttle,wheel,brake){','function support(m,dt)'),
  cut('const mutant=api.mutant=', '\n})();')+'\n})();',
  cut('const bound=clamp,PI=Math.PI,C=',"const video=document.createElement('video')"),
  'api.test={tune,driveUtility,solver,ringStep,pinkyVerb,measure,estimate,euroPose};'
].join('\n'),lab);
const {test,mutant:u}=api,dt=1/90;
function mount(name,mass,size,side='top'){
  const root=new T.Mesh(new T.BoxGeometry(...size),new T.MeshBasicMaterial());
  scene.add(root);const part={name,kind:'cargo',mass,root,velocity:new V()};
  check(u.mount(side,driver,part),'Mount '+name);
  check(!u.mount(side,driver,part),'No double mounts');
  return part
}
function thrust(){
  Object.assign(driver,{v:0,yaw:0,grade:0,steer:0,angular:0,side:0,camber:0,travel:0,x:0,z:0,beltYaw:0,loadPitch:0,loadRoll:0,hitCD:0,trail:0});
  for(let i=0;i<90;i++)test.driveUtility(driver,dt,1,0,false);
  return driver.v
}
const empty=thrust();mount('Steel',2,[1,.1,2],'left');const laden=thrust();
check(laden<empty&&u.stats.armor>0&&u.stats.ram>1,'Steel load changes acceleration and ram');
check(u.stats.com.x<0&&u.stats.com.y>1.35&&u.stats.compression[0]>u.stats.compression[1],'Uneven suspension');
for(let i=1;i<=32;i++){
  mount('Brick',.4,[.5,.3,.6]);
  const s=u.stats,I=s.inertia;
  check(s.count===1+i&&Math.abs(s.totalMass-(3.58+2+.4*i))<1e-9,'Stack mass conservation');
  check(I[0]>0&&I[4]>0&&I[8]>0&&I[1]===I[3]&&I[2]===I[6]&&I[5]===I[7],'Symmetric inertia tensor');
  check(I.every(Number.isFinite)&&s.com.toArray().every(Number.isFinite),'Finite center and inertia')
}
u.reset();check(u.stats.count===0&&Math.abs(thrust()-empty)<1e-10,'Unladen recovery');
for(const v of [-999,0,.01,5,999,Infinity,NaN,undefined]){
 for(const slot of ['left','right','top']){
  const a=u.compile({name:'Door',mass:v},{x:v,y:v,z:v},slot);
  check(a.mass>0&&a.mass<=80&&Number.isFinite(a.lift),'Normalized geometry');
  check(slot==='top'?a.surface===null:Math.abs(a.surface.chordNormal.length()-1)<1e-8,'Unit airfoil normal')
 }
}
mount('Door',.38,[2,.12,1.8],'left');driver.v=15;u.step(dt);
const asymmetric=u.stats.lift;
mount('Door',.38,[2,.12,1.8],'right');driver.v=15;u.step(dt);
const paired=u.stats.lift;
check(paired>asymmetric&&u.stats.drag>0&&driver.v<15,'Opposing doors generate lift and drag');
for(let i=0;i<90;i++)u.step(dt);
const airborne=u.stats.air;check(airborne>0,'Airborne trajectory');
driver.v=0;for(let i=0;i<270;i++)u.step(dt);
check(u.stats.air===0,'Returns to ground');
u.reset();driver.v=0;api.fire.heatAt=()=>1;
function soak(){u.stats.heat=.2;for(let i=0;i<90;i++)u.step(dt);return u.stats.heat}
const hot=soak();mount('Fridge',1.2,[1,2,1]);const cooled=soak();
check(cooled<hot&&cooled<.2,'Refrigeration under equal external heat');
u.reset();api.fire.heatAt=()=>0;
const gear=rows.get(driver);
for(const type of ['Paddle','Flywheel','Slick']){
  const k=[];
  for(let i=0;i<6;i++){
    gear[i].type=type;test.tune(driver);driver.v=8;
    check(driver.liftOffsets[i]!==0&&driver.wheelCamber!==0&&driver.wheelGrip!==1,'Asymmetric running gear');
    check(u.stats.bounce>0&&u.stats.steerTorque!==0,'Rubber response');
    k.push(u.turn(driver,0));gear[i].type='Road'
  }
  check(k[0]*k[1]<0&&k[4]*k[5]<0,'Mirrored wheels reverse steering bias')
}
test.tune(driver);check(driver.gearing===1&&driver.wheelGrip===1&&!driver.wheelCamber,'Stock running gear');
console.log('Physics', {empty,laden,asymmetric,paired,airborne,hot,cooled});
for(const aspect of [1,1.25,1.5]){
 const solve=test.solver(),f=Array.from({length:21},()=>({x:.5,y:.5,z:0}));
 const at=(i,x,y,z=0)=>{f[i]={x,y,z}};
 at(0,.48,.81);at(5,.36,.53);at(9,.49,.5);at(17,.63,.56);
 at(4,.36,.42,.015);at(8,.33,.16);at(12,.49,.12);at(16,.6,.18);at(20,.74,.33);
 let time=0;
 function pose(n=5,mass=3){let d;while(n--)d=solve(f,aspect,time+=40,mass);return d}
 const open=pose();
 check(!open.index.pinch&&!open.ring.touch&&!open.pinky.touch&&!open.middle.cradled,'Open hand');
 check(Math.abs(Math.hypot(...open.thumb.normal)-1)<1e-6&&open.thumb.depth!==0,'Thumb plane');
 at(8,.36,.42);const pinched=pose();
 check(pinched.index.pinch&&pinched.thumb.force>open.thumb.force&&Math.abs(pinched.thumb.datum[0]-.64)<1e-6,'Index and thumb lock');
 at(12,.37,.41);const heavy=pose();
 check(heavy.middle.cradled&&heavy.middle.strength>pose(1,.3).middle.strength,'Load cradle');
 at(8,.33,.15);at(12,.49,.15);at(16,.37,.42);
 check(pose().ring.touch&&test.ringStep(399)===45&&test.ringStep(400)===90,'Indexed rotation');
 at(16,.61,.18);at(20,.36,.43);at(8,.35,.4);
 check(test.pinkyVerb(pose().pinky,true)==='pass','Pass chord');
 at(8,.33,.14);at(12,.37,.41);
 check(test.pinkyVerb(pose().pinky,true)==='mount','Mount chord');
 at(12,.49,.15);check(test.pinkyVerb(pose().pinky,true)==='drop','Release');
 at(20,.74,.33);check(test.pinkyVerb(pose(1).pinky,true)==='shoot'&&!pose().pinky.flick,'Single edge flick');
 const face=x=>test.measure({l:{x:.4-x,y:.5},r:{x:.6+x,y:.5}},aspect);
 const filtered=test.euroPose();
 for(let i=0;i<60;i++){
   const p=filtered(test.estimate(face(.001*(i%2)),face(0),1),i/30);
   check(p.z>2.35&&p.z<=2.4&&Math.abs(p.x)<1e-8,'Stable head depth')
 }
}
console.log('Passed',checks,'physics, subtraction and tracking checks');

// Exercise each host seat. Only the render, press and transport endpoints
// are stand-ins in this section. The co-op reducer runs unmodified.
const code=cut('const federal=api.federal=','const replica=api.replica=')+
           cut('const net=api.net=','const butter=api.fingers=');
const rooms=new Set(),queue=[],packets=[];
let drop=false;
class Channel{
 constructor(name){this.name=name;rooms.add(this)}
 close(){rooms.delete(this)}
 postMessage(data){
  const m=JSON.parse(data)[4];
  if(m?.op==='state'){packets.push(m);if(drop){drop=false;return}}
  for(const c of rooms)if(c!==this&&c.name===this.name)queue.push(()=>c.onmessage({data}))
 }
}
function pump(){let step=0;while(queue.length){assert.ok(++step<100);queue.shift()()}}
function tab(){
 const nodes={},objects=[{},{}],m=[0,1,2,3].map(i=>({i,name:'Rig'+i}));
 const smasher={head:1,made:0,auto:false,direction:0,count:0,busy:false,operator:false,
  enter(){this.operator=true;return true},start(){this.made++;return true},
  snapshot(){return {head:this.head,queue:[],blocks:[['Brick',100,0,0,0,1,1,1]],made:this.made,direction:this.direction,auto:this.auto}},
  mirror(s){assert.equal(s.blocks[0][0],'Brick');Object.assign(this,s);return true}
 };
 const replica={n:0,reset(){},capture(){return {n:++this.n,m:[[1],[2],[3],[4]],p:[[1,this.n],[2,0]],h:[3]}},
  apply(w){assert.equal(w.p[1][0],2);assert.equal(w.m[3][0],4);assert.equal(w.h[0],3);this.seen=w.n;return true}};
 const noop=()=>{},node=()=>({dataset:{},replaceChildren:noop,show(){this.open=true},close(){this.open=false}});
 const api={smasher,replica,bet:{enter:noop},practice:noop,parts:{garageRun:noop}};
 const context={api,machines:m,driver:m[1],clock:0,smasher,tether:{bodies:objects},herd:{targets:()=>[]},salvage:{targets:()=>[]},
  $:k=>nodes[k]??=node(),navigator:{onLine:false},window:{},performance,crypto,URL,BroadcastChannel:Channel,
  addEventListener:noop,setInterval:noop,clearInterval:noop,setTimeout:noop,queueMicrotask:f=>queue.push(f),
  location:{href:'https://example.com/up-back/bucket-bet.html'},studs:{},studio:{},still:false,
  notify:noop,sync:noop,release:noop,pick:noop,reset:noop,beep:noop,impact:0,
  document:{createElement:()=>({style:{},setAttribute:noop,getContext:()=>({fillRect(){nodes.ink=(nodes.ink||0)+1}})})}};
 vm.runInNewContext(code,context);
 return {...api,objects,nodes}
}
for(const first of ['drive','smash']){
 const host=tab(),client=tab(),d=first==='drive'?host:client,s=first==='drive'?client:host;
 assert.equal(host.coop.signal('bogus'),false);
 assert.equal(host.coop.signal('aim'),true);assert.equal(host.smasher.direction,1);
 assert.equal(host.coop.signal('auto'),true);assert.equal(host.smasher.auto,true);
 assert.equal(host.coop.signal('smash'),true);assert.equal(host.smasher.made,1);
 host.coop.invite(first);
 const url=new URL(host.net.url),room=url.searchParams.get('room');
 assert.match(room,/^[A-Z2-9]{28}$/);assert.ok(host.nodes.ink>500);
 d.federal.move(d.objects[0],'rig:1');
 client.coop.join(room,url.searchParams.get('seat'));pump();
 assert.ok(d.coop.linked&&s.coop.linked&&s.coop.viewer&&d.smasher.remote);
 assert.equal(s.federal.remote(1),'rig:1');assert.equal(s.replica.seen,1);
 const before=s.smasher.direction;
 assert.equal(s.coop.signal('aim'),true);assert.equal(s.coop.signal('smash'),false);pump();
 assert.equal(s.smasher.direction,(before+2)%3-1);assert.equal(s.smasher.direction,d.smasher.direction);
 assert.equal(d.coop.signal('aim'),false);
 for(let i=0;i<100;i++){
  const owner=['rig:1','flight','press','rack','world'][i%5];
  d.federal.move(d.objects[0],owner);d.coop.frame(1e6+200*i);pump();
  assert.equal(s.federal.remote(1),owner);
  assert.equal(s.replica.seen,d.replica.n)
 }
 assert.ok(packets.some(p=>p.full===false&&p.world.m[2]===2&&p.world.p[1]===2&&p.world.h===null&&p.p.blocks[0]===0));
 const made=d.smasher.made;
 s.coop.signal('smash');s.coop.frame(1e7);pump();
 assert.equal(d.smasher.made,made+1);assert.equal(s.smasher.made,made+1);
 if(code.includes('r.head===press.head')){
   assert.equal(s.coop.signal('smash'),true);d.smasher.head++;pump();
   assert.equal(d.smasher.made,made+1,'Stale command must not hit the next delivery')
 }
 drop=true;d.coop.frame(2e6);pump();d.coop.frame(2e6+150);pump();d.coop.frame(2e6+300);pump();
 assert.equal(s.replica.seen,d.replica.n);
 client.coop.finish();pump();assert.ok(!host.coop.linked&&!d.smasher.remote);
 client.coop.join(room,url.searchParams.get('seat'));pump();assert.ok(s.coop.linked);
 assert.equal(s.coop.signal('aim'),true);pump();assert.equal(s.smasher.direction,d.smasher.direction);
 host.coop.finish();client.coop.finish();pump()
}
console.log('Passed solo commands, QR generation, both host seats, 200 lease changes, state deltas, command retries, keyframe recovery and reconnection.');

// This time use the actual ram, intake, staging arc and ejection schedule.
// Only the canvas texture and final brick factory are replaced.
{
 const rack=[],sheet=()=>new Proxy({canvas:{cloneNode:()=>({getContext:sheet})}},{get:(o,k)=>o[k]??noop});
 const salvage={targets:()=>[]};
 const pressLab={...lab,obj(g,m,x,y,z,p){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o},pi:Math.PI,sheet,press:new T.Group(),crusher:new T.Group(),impact:0,angle:0,noteEnd:0,crush:0,
   foot:null,watch:null,animal:()=>false,sync:noop,resetOrbit:noop,pick:i=>i===4&&api.smasher.enter(),salvage,herd:salvage,
   reach:(p,x,z)=>Math.hypot(p.x-x,p.z-z),recycle:{pressBlock(t,from,x,z,id){
     const root=new T.Group();root.position.set(x,0,z);scene.add(root);
     const b={root,locked:true,pressID:id};rack.push(b);return b
   }}};
 tether.guides=noop;tether.drop=()=>tether.held=null;
 vm.runInNewContext(cut('const smasher=api.smasher=', '\n})();')+'\n})();\n'+cut('const federal=api.federal=','const replica=api.replica='),pressLab);
 const s=api.smasher,f=api.federal;
 function advance(n){for(let i=0;i<n;i++){pressLab.clock+=dt;s.step(dt)}}
 function pass(){
   const root=new T.Mesh(new T.BoxGeometry(3,3,.6),new T.MeshBasicMaterial());
   scene.add(root);root.position.set(-15,1.5,16.5);
   const t={kind:'cargo',name:'Iron',root,velocity:new V(),mass:1.6};
   tether.held=t;f.move(t,'rig:1');const prev=f.lease(t);
   check(s.pass(t)&&!tether.held&&f.lease(t).owner==='press','Rig to press');
   check(!s.pass(t,false)&&!f.move(t,'world',prev.version),'Exclusive staged load');
   advance(30);check(root.getWorldPosition(new V()).y>2,'Arc apex');
   return t
 }
 const t=pass();advance(300);
 check(s.made===4&&s.available===4&&f.lease(t).owner==='rack','Automatic processing and rack');
 check(Math.abs(rack.reduce((n,b)=>n+b.mass,0)-1.6)<1e-9,'Mass preserved after press');
 check(f.rigs[4].select()&&s.operator&&!s.auto,'Manual press');
 s.direction=1;pass();advance(300);
 check(s.count===1&&s.made===4&&s.start()&&!s.start(),'One cycle per operator tap');
 advance(215);
 check(s.made===8&&rack.slice(4).every(b=>b.root.position.x>-27),'Directional ejection');
 s.exit();s.remote=true;pass();advance(300);
 check(s.made===8&&s.count===1,'Driver waits for operator');
 s.remote=false;advance(215);
 check(s.made===12,'Unattended press resumes on disconnect');
 console.log('Passed direct pass, auto and manual crushing, deferral, recovery and rack mass checks.');
}
