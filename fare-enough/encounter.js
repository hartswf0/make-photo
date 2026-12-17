// No renderer or timers here. All contact, attention, speech and decisions use simulation time.
import {cars,integrate,limit,shunt} from './fleet.js'
import {bank} from './sound/bank.js'
import {calls,nextCall,routeTo} from './dispatch.js'
import {wear,strike,settle,bill,mend} from './damage.js'
// Crash demos: the line each one shows, the cab's sideways offset, and whether it runs alongside.
export const demos={
 'head-on':['Head-on · hold Go, then tap Recall',0,0],
 offset:['Offset hit · hold Go, then let go of the arrows',.9,0],
 paint:['Trading paint · hold Go, tap {arrow} into the car beside you',2.3,1]
}
export const routes={
 city:{...calls[0],name:'Overpass',song:0,origin:[.38,38],link:'fare-enough/',bounds:[-196,196,-196,196],strap:'Addis Ababa to Washington, D.C.'},
 mars:{name:'Ethiopia on Mars',cast:'tex',rider:'Tex Lexington',p:'t',song:0,origin:[0,22],goal:[-5,-55],to:'Windmill',link:'mars/',bounds:[-170,170,-390,135],strap:'Water for a dead man'},
 yard:{name:'Up Back',cast:'etta',rider:'Etta',p:'e',song:2,origin:[-2.9,25],goal:[18,-71],to:'Airstream',link:'up-back/',bounds:[-49,49,-101,43],strap:'A reel nobody was meant to see'},
 rail:{name:'Sealed Line',cast:'makeda',rider:'Makeda',p:'m',song:1,origin:[0,39],goal:[4,-21],to:'Yellow post',link:'train/',bounds:[-160,160,-24,175],strap:'A queen on the run'}
}
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),damp=(a,b,s,dt)=>b+(a-b)*Math.exp(-s*dt)
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function random(seed){
 let n=seed>>>0
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function encounter(zone,seed,world,output=()=>{}){
 const rnd=random(seed), r={...routes[zone]}, [ox,oz]=r.origin
 const cab={lateral:0,reverse:0,x:ox,z:oz,h:0,v:0,steer:0,skid:0,roll:0,pitch:0}
 const goal={x:r.goal[0],z:r.goal[1],name:r.to}
 const rider={trust:.48+.37*rnd(),fear:0,patience:.28+.46*rnd(),candor:rnd(),hurt:0,
  state:'aboard',attention:'road',lookUntil:0,side:0,grip:0,lean:0,vel:0,insists:false}
 const bb=zone==='yard'?-1:1
 const animal={x:(rnd()<.5?1:-1)*(3+rnd()*3),z:oz-13-rnd()*7,scared:0,given:false,met:false}
 const walker={x:bb*(2+5*rnd()),z:oz-22-rnd()*5,dir:-bb,tumble:0,down:false,aid:false,heading:0}
 const train={x:-12-rnd()*76,v:10.5+rnd()*8,end:0,wait:0,seen:false}
 const cans=[-1,1].map((sign,i)=>({sign,id:i,place:'roof',x:0,z:0,tilt:0}))
 const freight=[]
 for(let i=0;i<6;i++)freight.push({x:ox+((i%2?1:-1)*(1.25+rnd()*5.8)),z:oz-8-i*(zone==='yard'?11:8.3)-rnd()*2,y:0,r:.54,vx:0,vz:0,vy:0,tilt:0,spin:0,id:i})
 // Some mornings the freight is in the lane. Braking or going round it is up to you.
 if(rnd()<.68){freight[0].x=ox+(rnd()-.5)*1.98;freight[0].z=oz-10-rnd()*3}
 const city=zone==='city'
 if(city){
  // Keep the first intersection clear and let the driver decide how much risk to take.
  freight.splice(0,freight.length,...[[5.63,16],[-5.67,-38],[60.86,38],[66.65,-41],[-61.7,16],[-5.75,-113]].map(([x,z],i)=>({...freight[i],x,z})))
  animal.x=-5.3;animal.z=12;walker.z=-25
 }
 const state={pace:1,vehicle:city?'checker':'woody',dispatched:false,chain:0,style:0,rideHits:0,passes:0,notes:0,honks:0,bonus:false,noise:false,broken:false,call:0,trips:0,total:0,fare:city?0:3,tip:0,tripM:0,from:0,guide:null,jam:false,barkUntil:0,seed,zone,r,cab,rider,goal,animal,walker,train,freight,cans,t:0,meters:0,contacts:0,hard:0,nearMiss:0,
  music:false,buzz:0,dust:0,shock:0,flash:0,jolt:0,ended:false,wear:wear(city?'checker':'woody'),crashAt:-99,hits:[],offer:0,log:[],said:{},voice:null,
  demand:0,moved:false,stationary:0,questions:0,storm:false,opening:rnd()<.5?'intro':'intro2',dest:goal}
 const s=state,journal=s.log
 if(city){s.pick=nextCall(s,0);s.dest=s.pick;rider.state='waiting';s.guide=routeTo(cab,s.dest)}
 const note=(type,what,details={})=>journal.push({at:+s.t.toFixed(2),world:zone,type,what,x:+cab.x.toFixed(1),z:+cab.z.toFixed(1),...details})
 const emit=(type,data={})=>output(type,data)
 const mood=(intimacy,alarm)=>{
  rider.trust=clamp(rider.trust+intimacy,0,1)
  rider.fear=clamp(rider.fear+alarm,0,1)
  if(Math.abs(intimacy)>.045||Math.abs(alarm)>.05)
   note('reaction',alarm>.05?'Tensed up':alarm<-.05?'Relaxed':'Trust shifted',{trust:+rider.trust.toFixed(3),fear:+rider.fear.toFixed(3)})
 }
 function look(what,duration,side=0){
  rider.attention=what;rider.lookUntil=s.t+duration;rider.side=side
 }
 let waiting=[],next=0,hornLast=-10,lastHit=-10,missLast=-10,brakeLast=-10,hot=0,quiet=0,focus=0
 let lastAsk=-10,horns=0,askedForStop=0,pullTime=0,lastHeld=-10
 const clip=id=>bank[r.p+'_'+id]?r.p+'_'+id:id
 const once=id=>s.said[id]||waiting.some(q=>q.id===id)||s.voice?.id===id
 function speak(id,priority=2,after=0,life=6){
  if(s.ended||!id||(!onBoard()&&priority<8)||rider.state==='waiting')return
  const key=clip(id),item=bank[key]
  if(!item)throw Error('Unvoiced cue '+id)
  if(priority<6&&s.voice?.id===id)return
  if(priority>=7){
   waiting=[]
   if(s.voice){
    note('interrupted',s.voice.id);s.voice=null;emit('silence')
   }
   next=0
  }
  if(waiting.some(q=>q.id===id))return
  waiting.push({id,key,priority,when:s.t+after,expires:s.t+after+life,duration:item[2],driver:item[3]==='d',words:item[4]})
  if(!after)talk()
 }
 function talk(){
  if(s.voice&&s.t>=s.voice.end){s.voice=null;next=s.t+.16}
  if(s.voice||s.t<next)return
  waiting=waiting.filter(q=>q.expires>=s.t).sort((a,b)=>b.priority-a.priority||a.when-b.when)
  const n=waiting.findIndex(q=>q.when<=s.t)
  if(n<0)return
  const v=waiting.splice(n,1)[0]
  v.start=s.t;v.end=s.t+v.duration;s.voice=v;s.said[v.id]=(s.said[v.id]||0)+1
  if(!v.driver&&v.priority<7&&v.priority>=2&&rider.attention!=='animal')look(v.id.startsWith('film')?'lens':'driver',v.duration*.9)
  note('line',v.words,{by:v.driver?'Driver':r.rider,cue:v.id,key:v.key});emit('say',v)
  if(r.p==='h'&&['film','horn','under','jam'].includes(v.id))s.barkAt=v.end+.24
 }
 function begin(){note('shift',r.name,{cab:s.vehicle,rider:r.rider,temperament:{trust:rider.trust,candor:rider.candor,patience:rider.patience}});if(onBoard())speak(s.opening,3,.58)}
 const onBoard=()=>rider.state==='aboard'
 const count=()=>cans.filter(o=>o.place==='roof').length
 const loose=()=>cans.filter(o=>o.place==='road').sort((a,b)=>dist(a,cab)-dist(b,cab))[0]
 function bonus(){
  if(!city||s.bonus||!onBoard())return
  s.bonus=true;note('request',r.task);emit('bonus',{text:r.task+'  +$5'})
  mood(.105,-.09)
  speak('bonus',4,.12,7)
 }
 function wish(){
  if(!city||!onBoard())return ''
  if(s.bonus)return '✓ $5  '+r.task
  if(r.p==='s'&&s.rideHits||r.p==='m'&&s.noise||r.p==='e'&&s.broken)return ''
  return '+$5  '+r.task+(r.p==='l'?' · '+s.notes+'/4':r.p==='h'&&s.honks?' · 1/2':'')
 }
 function instruction(){
  // For nine seconds after bent metal, a slow cab can look at what happened.
  const nearby=loose(),fresh=s.crashAt>s.t-9&&Math.abs(cab.v)<5
  if(rider.state==='waiting')return dist(cab,s.pick)<8.6?['pick','Pick up']:fresh?['recall','Recall']:city&&dist(cab,s.pick)>28?['hail','New fare']:['call','Locate']
  if(!onBoard())return fresh?['recall','Recall']:['call','Next fare']
  if(dist(cab,goal)<8.15)return ['drop','Let out']
  if(walker.down&&dist(cab,walker)<9)return ['aid','Help him']
  if(nearby&&dist(nearby,cab)<6.3)return ['recover','Load can']
  if(dist(cab,animal)<7.5&&!animal.given&&count()>0)return ['give','Give water']
  if((rider.insists||rider.trust<.42||rider.fear>.48)&&s.t-lastHeld>3)return ['sorry','Apologize']
  if(rider.insists)return ['drop','Let out']
  if(fresh)return ['recall','Recall']
  return ['chat',s.questions?'Ask more':'Ask']
 }
 function leave(reason){
  if(!onBoard())return
  if(reason==='arrived'){
   if(city&&(r.p==='e'&&!s.broken&&count()===2||r.p==='s'&&!s.rideHits||r.p==='m'&&!s.noise))bonus()
   s.chain=s.rideHits?0:s.chain+1
   const streak=Math.min(4,Math.max(0,s.chain-1))
   s.tip=(s.bonus?5:0)+s.style+streak+Math.max(0,Math.round(4*rider.trust-1.2*s.hard+1.1*(animal.given||walker.aid)))
   s.total+=s.fare+s.tip;s.trips++
   note('meter','Fare paid',{fare:s.fare,tip:s.tip,total:s.total})
   emit('paid',{fare:s.fare,tip:s.tip,chain:s.chain})
  }else {s.chain=0;emit('notice',{text:r.rider+' walked · You’re still on shift'})}
  rider.state=reason;rider.outAt=s.t;s.barkAt=0;s.dest=null;s.guide=null
  rider.exitX=cab.x;rider.exitZ=cab.z;rider.exitH=cab.h
  waiting=[];emit('door');note('exit',reason,{onRack:count(),trust:+rider.trust.toFixed(2)})
  speak(s.bonus&&['s','e','m'].includes(r.p)&&reason==='arrived'?'bonus':reason==='walked'?'fled':loose()?'endbad':animal.given?'emptied':'arrive',8)
 }
 function dispatch(index=s.call+1,atStart=false){
  s.dispatched=!atStart;s.call=index
  if(city)Object.assign(r,calls[s.call%calls.length])
  Object.assign(goal,{x:r.goal[0],z:r.goal[1],name:r.to})
  if(city)s.call=s.call%calls.length
  rider.state='waiting';rider.outAt=null;rider.insists=false;s.fare=0;s.hard=0
  s.pick=nextCall(s,s.call);s.dest=s.pick
  s.guide=city?routeTo(cab,s.pick):null
  if(!atStart){note('hail',r.rider);emit('notice',{text:r.rider+' → '+r.to})}
 }
 function pickup(){
  Object.assign(rider,{state:'aboard',trust:.51+.31*rnd(),fear:0,patience:.33+.4*rnd(),candor:rnd(),hurt:0,
    attention:'road',lookUntil:0,side:0,grip:0,lean:0,vel:0,insists:false})
  waiting=[];quiet=hot=0;lastHit=-12;lastAsk=lastHeld=-10;next=0;pullTime=0
  Object.assign(s,{style:0,passes:0,notes:0,honks:0,rideHits:0,bonus:false,noise:s.music,broken:false,from:s.t,tripM:0,questions:0,said:{},hard:0,dest:goal,moved:false,fare:3})
  animal.given=false;animal.met=false;walker.aid=false
  cans.forEach(o=>Object.assign(o,{place:'roof',tilt:0}))
  const intro=city&&['t','e','m'].includes(r.p)?'city':s.trips%2?'intro2':'intro'
  s.guide=city?routeTo(cab,goal):null
  s.contractMeters=s.guide?.meters||dist(cab,goal)
  note('pickup',r.rider,{to:r.to,trust:rider.trust,patience:rider.patience})
  emit('door');speak(intro,3,.22)
  if(city&&['h','r','s'].includes(r.p))speak('wish',2,bank[clip(intro)][2]+.62)
  if(city&&s.music&&r.p==='r')bonus()
 }
 function request(){
  if(rider.insists||!onBoard())return
  rider.insists=true;askedForStop=s.t;pullTime=0;note('choice','Asked to get out')
  speak('stop',5,1.15)
 }
 function decide(){
  if(!rider.insists&&(rider.trust<.14||rider.fear>.9&&rider.trust<.46||s.hard>=3&&rider.trust<.6))request()
 }
 function action(which){
  if(s.ended)return
  const [type]=instruction()
  if(which==='interact'&&type==='recall'){emit('recall');return}
  if(which==='interact'&&!onBoard()){
   if(type==='pick'){
    if(Math.abs(cab.v)>1.65){emit('notice',{text:'Brake to pick up'});return}
    pickup()
   }else if(type==='hail'){
    dispatch()
    s.guide=routeTo(cab,s.pick)
   }else if(rider.state!=='waiting'){
    if(s.voice){note('interrupted',s.voice.id);s.voice=null;emit('silence')}
    waiting=[];dispatch()
   }else emit('notice',{text:s.pick&&rider.state==='waiting'?'Follow the arrow to '+s.pick.name:'Looking for a fare…'})
   return
  }
  if(which==='note'&&onBoard()&&city){
   s.notes++;if(r.p==='l'&&s.notes===4)bonus()
   return
  }
  if(which==='jam'&&city&&onBoard()&&!once('jam')){speak('jam',3,.66);return}
  if(!onBoard()&&!['horn','radio'].includes(which))return
  if(which==='radio'){
   s.music=!s.music;emit('radio',{on:s.music});note('radio',s.music?'On':'Off')
   if(!onBoard())return
   if(s.music){s.noise=true;if(r.p==='r')bonus()}
   if(s.music&&!once('tune')&&rider.fear<.45)speak('tune',3,.9)
   if(s.music&&rider.fear>.45)mood(-.06,.1)
  }else if(which==='horn'){
   if(s.t-hornLast<.34)return
   const twice=s.t-hornLast<2;hornLast=s.t;horns++;emit('horn');note('horn','Honk')
   if(onBoard()){s.noise=true;s.honks++;if(r.p==='h'){s.barkAt=s.t+.27;if(s.honks===2)bonus()}}
   // A driver who hears the horn in time gives up some of the lane.
   for(const o of s.traffic||[]){
    const dx=o.x-cab.x,dz=o.z-cab.z,sn=Math.sin(cab.h),cs=Math.cos(cab.h)
    const front=dx*sn-dz*cs
    if(front>3&&front<33&&Math.abs(dx*cs+dz*sn)<4.5&&o.vx*sn-o.vz*cs>-.1){
     o.yieldUntil=s.t+4.6
    }
   }
   if(dist(cab,walker)<13&&!walker.down)walker.dir=Math.sign(walker.x-cab.x)||1
   if(dist(cab,animal)<16){
    animal.scared=4.5;emit('bray');look('animal',3);mood(-.09,.12)
    if(!once('bolt'))speak('bolt',4,.28)
   }else if(horns%3===1)speak('horn',3,.48)
   if(!onBoard())return
   if(twice){mood(-.05,.045);if(zone==='mars')storm()}
   decide()
  }else if(which==='interact'){
   if(type==='chat'&&s.t-lastAsk<.65)return
   lastAsk=s.t
   if(type!=='chat'&&Math.abs(cab.v)>1.6){emit('notice',{text:'Brake to '+instruction()[1].toLowerCase()});return}
   if(type==='drop'){leave(dist(goal,cab)<8.15?'arrived':'walked');return}
   if(type==='recover'){
    loose().place='roof';note('care','Reloaded the lost can');emit('latch')
    mood(.23,-.43);rider.insists=false;speak('found',7,.1)
   }else if(type==='aid'){
    walker.down=false;walker.aid=true;walker.dir=walker.x>=cab.x?1:-1;walker.tumble=0
    mood(.27,-.55);rider.insists=false;note('care','Stopped to help the walker');emit('aid');speak('help',7)
    speak('aid',5,bank.help[2]+.4)
   }else if(type==='give'){
    animal.given=true;animal.scared=0;cans.find(o=>o.place==='roof').place='gift'
    emit('water');note('care','Gave a can to Mistletoe');mood(.23,-.36);rider.insists=false
    speak('water',7);if(city&&r.p==='t')bonus();else speak('give',5,bank.water[2]+.45);look('animal',4.8)
   }else if(type==='sorry'){
    lastHeld=s.t
    const accepts=!walker.down&&s.hard<3&&rider.trust+rider.patience>.52
    if(accepts){mood(.22,-.5);rider.insists=false;note('care','Apology accepted')}
    else note('choice','Apology declined')
    speak('apology',7);speak(accepts?'forgive':'sorry',5,bank.apology[2]+.4)
   }else{
    if(s.voice?.priority>=6||waiting.some(q=>q.driver)){emit('notice',{text:'Give them a second'});return}
    const q=['ice','again','then','pay'][s.questions%4]
    const a=rider.fear>.48?'snub':!s.questions&&!once('ask')?'ask':rider.trust>.65&&s.questions&&!once('private')?'private':
     (s.questions?['reply','joke','quiet','film2','take','ask']:['ask','joke','take']).find(k=>!once(k))||'quiet'
    s.questions++;mood(.04,-.02);speak(q,5,0,8);speak(a,4,bank[q][2]+.19,10)
   }
   s.offer=0
  }else if(which==='lens'){
   if(s.t-focus>2||!focus){focus=s.t;look('lens',3)
    if(rider.fear<.6&&!once('film'))speak(rnd()<.5?'film':'film2',3,.2)
    else if(rider.fear>.6)speak('snub',3)}
  }
 }
 function storm(){
  if(s.storm)return
  s.storm=true;note('weather','Dust front released');emit('storm')
 }
 const toss=(p,v,sign)=>{p.vx=Math.sin(cab.h)*v+sign*2.7;p.vz=-Math.cos(cab.h)*v+sign*.6;p.spin=4*sign;p.vy=1.6+Math.abs(v)*.16}
 // The overlap test leaves the contact normal and which of the five circles touched.
 // Impulse uses the lab's scale: closing speed times this car's share of the two
 // masses, per 1280 kg. A wall takes no share. Soft things do not bend metal.
 let touch=null
 function bend(kind,v,side){
  if(!city||['walker','donkey','freight'].includes(kind))return null
  const body=s.wear,spec=cars[s.vehicle],sn=Math.sin(cab.h),cs=Math.cos(cab.h),lean=Math.sqrt(Math.max(0,1-side*side))
  const n=touch&&s.t-touch.t<.03?touch:{nx:-sn*lean-cs*side,nz:cs*lean-sn*side,off:spec.axle,o:null}
  const along=n.nx*sn-n.nz*cs,across=n.nx*cs+n.nz*sn
  let x=clamp(-across*spec.radius*1.1,-body.W,body.W),z=clamp(along*spec.radius*1.3-n.off,-body.L,body.L)
  // The circles cannot tell an offset hit from a square one. Where the obstacle
  // overlaps the body's width, or its length for a side hit, can.
  if(n.o){
   const o=n.o,dx=o.x-cab.x,dz=o.z-cab.z,u=Math.cos(o.ry||0),w=Math.sin(o.ry||0)
   const span=(ax,az)=>o.hx!=null?o.hx*Math.abs(u*ax-w*az)+o.hz*Math.abs(w*ax+u*az):o.r||0
   if(Math.abs(along)>.5){
    const c=dx*cs+dz*sn,r=span(cs,sn),lo=Math.max(-body.W,c-r),hi=Math.min(body.W,c+r)
    if(lo<hi)x=(lo+hi)/2
   }else{
    const c=dx*sn-dz*cs,r=span(sn,-cs),lo=Math.max(-body.L,c-r),hi=Math.min(body.L,c+r)
    if(lo<hi)z=-(lo+hi)/2
    x=(across<0?1:-1)*body.W
   }
  }
  const other=kind==='traffic'&&n.o?.mass?n.o:null,share=other?other.mass/(spec.mass+other.mass):1
  const j=1536*v*share,out=strike(body,x,z,j),wx=cab.x+cs*x-sn*z,wz=cab.z+sn*x+cs*z
  let car=-1
  if(other){
   other.wear??=wear(other.model);car=(s.traffic||[]).indexOf(other)
   const a=other.yaw+other.ry,c2=Math.cos(a),s2=Math.sin(a),dx=wx-other.x,dz=wz-other.z,k=other.wear
   const lx=clamp(dx*c2-dz*s2,-k.W,k.W),lz=clamp(dx*s2+dz*c2,-k.L,k.L)
   strike(k,lx,lz,1536*v*(1-share))
   // Below the yield line two doors only exchange paint.
   if(!out.e&&Math.abs(across)>.55){body.paint=[Math.sign(x)||1,z,other.paint];k.paint=[Math.sign(lx)||1,lz,2];emit('notice',{text:'Paint traded'});note('paint',other.model)}
  }
  if(out.e>0)s.crashAt=s.t
  s.hits.push({t:s.t,x:wx,z:wz,nx:n.nx,nz:n.nz,j,v,kind,car,e:out.e});if(s.hits.length>24)s.hits.shift()
  if(out.e>0)note('dent',kind,{kNs:+(j/1000).toFixed(2),pull:+((body.cr[1]-body.cr[0])*.23).toFixed(3)})
  emit('dent',{kind,j,e:out.e,x:wx,z:wz,nx:n.nx,nz:n.nz,v,latched:out.latched,loose:out.loose,car})
  return out
 }
 function impact(kind,v,side=0,object=null){
  if(v<.48)return
  const hard=v>4.0||['train','walker','donkey'].includes(kind)
  if(object&&kind==='freight'){toss(object,v*.91,side||1);object.y=.08}
  if(s.t-lastHit<(hard?.6:.38)&&!['walker','donkey','train'].includes(kind))return
  if(v<1.55&&!hard){emit('tap');s.flash=Math.max(s.flash,.25);lastHit=s.t;s.contacts++;s.rideHits++;note('tap',kind);bend(kind,v,side);return}
  lastHit=s.t;s.contacts++;s.rideHits++
  bend(kind,v,side);if(hard)s.crashAt=s.t
  const strength=clamp(v/9,.24,1.35)
  if(hard)s.hard++
  rider.vel+=Math.min(12,17*strength);rider.hurt=clamp(rider.hurt+strength*.35,0,1)
  s.jolt=strength;s.strike={x:cab.x+Math.cos(cab.h)*side+Math.sin(cab.h)*1.91,z:cab.z+Math.sin(cab.h)*side-Math.cos(cab.h)*1.91}
  cab.pitch=-.095*strength;s.shock=hard?1.9:.69;s.flash=hard?1:.38;rider.grip=1
  mood(hard?-(.14+strength*.17):-.062,hard?.43+strength*.25:.24)
  look('impact',hard?1.32:.73,side)
  note('contact',kind,{speed:+v.toFixed(2),trust:+rider.trust.toFixed(2),fear:+rider.fear.toFixed(2)})
  emit('hit',{kind,v,side,hard,strength})
  if(kind==='walker'){walker.down=true;walker.tumble=1.36;walker.aid=false;mood(-.12,.14)}
  if(kind==='donkey'){animal.scared=5;emit('bray');mood(-.1,.15)}
  if(!onBoard())return
  if(r.p==='h'&&hard)s.barkAt=s.t+.25
  let id=kind==='train'?'railhit':kind==='walker'?'person':kind==='donkey'?'bad':hard?(s.hard%2?'hit':'hit2'):'light'
  speak(id,9,.045)
  if(hard&&count()&&v>4.08){
   const can=cans.find(o=>o.place==='roof'&&o.sign===(side<0?-1:1))||cans.find(o=>o.place==='roof')
   Object.assign(can,{place:'road',x:cab.x+can.sign*.78,z:cab.z,y:2.35})
   toss(can,clamp(v*.36,1.5,5),can.sign)
   s.broken=true;note('cargo','Lost can '+(can.id+1));speak('lose',5,bank[clip(id)][2]+.42,4)
   if(zone==='rail'){s.buzz=9;speak('hive',4,3.45)}
  }
  if(zone==='mars'&&hard)storm()
  decide()
 }

 // Five overlapping contact circles approximate the wheelbase. Thin walls are oriented boxes.
 const wall=(x,z,radius,o)=>{
  const dx=x-o.x,dz=z-o.z
  if(o.hx!=null){
   const u=Math.cos(o.ry||0),v=Math.sin(o.ry||0)
   let a=dx*u-dz*v,b=dx*v+dz*u
   const ax=a-clamp(a,-o.hx,o.hx),az=b-clamp(b,-o.hz,o.hz)
   if(ax===0&&az===0){
    const side=o.hx-Math.abs(a)<o.hz-Math.abs(b)
    const nx=side?(Math.sign(a)||1):0,nz=side?0:(Math.sign(b)||1)
    return [nx*u+nz*v,nz*u-nx*v,radius+(side?o.hx-Math.abs(a):o.hz-Math.abs(b))]
   }
   const l=Math.hypot(ax,az)
   return l<radius?[(ax*u+az*v)/l,(az*u-ax*v)/l,radius-l]:null
  }
  if(dx===0&&dz===0)return [1,0,radius+o.r]
  const l=Math.hypot(dx,dz)
  return l<radius+o.r?[dx/l,dz/l,radius+o.r-l]:null
 }
 let scrape=-2,slideTime=0,skidAt=-2
 function drive(dt,keys){
  // A different car is a different body. The old record stays with the old car.
  if(s.wear.id!==s.vehicle)s.wear=wear(s.vehicle)
  const spec=cars[s.vehicle],{sn,cs,speed,v0,stop}=integrate(s,dt,keys)
  const off=settle(s.wear,dt,{x:cab.x,z:cab.z,h:cab.h,v:cab.v},(cab.v-v0)/dt,cab.lateral*3)
  if(off!=null){emit('piece',{i:off});note('piece','Lost a piece',{i:off})}
  for(const o of s.traffic||[])if(o.wear)settle(o.wear,dt,{x:o.x,z:o.z,h:-o.yaw-o.ry,v:o.speed})
  let vx=sn*cab.v+cs*cab.lateral,vz=-cs*cab.v+sn*cab.lateral
  if(cab.sliding||speed>9&&Math.abs(cab.steer)>.81)slideTime+=dt
  else slideTime=0
  if((stop&&v0>8||cab.sliding)&&s.t-skidAt>1.85){
   skidAt=s.t;emit('skid');rider.vel+=3.1;rider.grip=.75
  }
  if(slideTime>.36&&s.t-scrape>2.2){
   scrape=s.t;emit('skid')
  }
  s.stationary=speed<.65?s.stationary+dt:0
  if(speed>1)s.moved=true
  const startX=cab.x-vx*dt,startZ=cab.z-vz*dt
  let nearest=null
  function test(o,kind,range=spec.radius){
   let best=null,at=0
   for(const offset of [spec.axle,spec.axle*.48,0,-spec.axle*.48,-spec.axle]){
    const hit=wall(cab.x+sn*offset,cab.z-cs*offset,range,o)
    if(hit&&(!best||best[2]<hit[2])){best=hit;at=offset}
   }
   if(!best){
    if(kind==='traffic'&&city&&onBoard()){
     const dx=o.x-cab.x,dz=o.z-cab.z,forward=sn*dx-cs*dz
     const parallel=(o.vx*sn-o.vz*cs)
     if(parallel>1&&forward>3.3&&forward<12&&speed>parallel+.6)o.seen=s.t
     if(forward<-4.6&&forward>-8.1&&Math.abs(dx*cs+dz*sn)<6.85&&parallel>1&&speed>parallel+1&&s.t-o.seen<4&&s.t-o.bump>4&&s.t-lastHit>1.3&&s.t-(o.passed??-20)>10){
      o.passed=s.t;s.passes++;note('pass',o.model)
      if(r.p==='a'&&!s.bonus)bonus()
      else if(s.style<3){s.style++;emit('bonus',{text:'Clean pass  +$1'})}
     }
    }
    return
   }
   touch={nx:best[0],nz:best[1],off:at,o,t:s.t}
   const [nx,nz,depth]=best,closing=Math.max(0,-(vx-(kind==='train'?train.v:(o.vx||0)))*nx-(vz-(o.vz||0))*nz)
   const side=-(nx*cs+nz*sn)
   if(kind==='freight'){
    if(speed>.52&&(!o.cool||s.t>o.cool)){impact(kind,speed,side,o);o.cool=s.t+1;cab.v*=1-.42/spec.mass;cab.lateral-=side*speed*.13}
    o.x-=nx*(depth+.01);o.z-=nz*(depth+.01);return
   }
   if(kind==='traffic'){
    const ratio=o.mass/(spec.mass+o.mass)
    const nudge=closing*1.38
    // Separate both bodies and exchange velocity along the impact normal.
    cab.x+=nx*(depth*ratio+.004);cab.z+=nz*(depth*ratio+.004)
    if(closing>.05){
     const force=nudge*ratio
     cab.v+=force*(nx*sn-nz*cs)
     cab.lateral=clamp(cab.lateral+force*(nx*cs+nz*sn),-9,9)
     shunt(o,nx,nz,depth*(1-ratio),nudge*(1-ratio),side)
     if(s.t-o.bump>.76&&closing>.48){
      o.bump=s.t;impact(kind,closing,side)
      cab.skid=-side*clamp(force*.21,0,1.85)
     }
    }
    return
   }
   if(kind==='train'&&s.t-(s.railTime??-8)>1.2){
    s.railTime=s.t;impact(kind,Math.max(speed,train.v*.85),side);cab.v*=-.24;cab.skid=1.3;cab.x+=.6
   }
   if((kind==='donkey'||kind==='walker')&&speed>.9){
    impact(kind,speed,side);cab.v*=-.22;cab.skid=-side*.45
   }
   cab.x+=nx*(depth+.005);cab.z+=nz*(depth+.005)
   if(closing>.01&&(!nearest||closing>nearest.closing))nearest={kind,side,closing,at:touch}
  }
  for(const o of world.walls)if(Math.abs(o.z-cab.z)<(o.ext||o.r||1)+4&&Math.abs(o.x-cab.x)<(o.ext||o.r||1)+4)test(o,o.kind||'wall')
  if(zone==='rail'&&Math.abs(cab.z)<5.5)test({x:train.x-76,z:0,hx:85,hz:1.56},'train')
  if(animal.scared<4.78)test({...animal,r:.82},'donkey')
  if(!walker.down)test({...walker,r:.41},'walker')
  for(const o of freight)if(o.y<1.9)test(o,'freight')
  if(nearest&&!['train','donkey','walker','traffic'].includes(nearest.kind)){
   const {kind,side,closing}=nearest
   touch=nearest.at
   if(closing>.48)impact(kind,closing,side)
   // A glancing collision keeps the component along the wall.
   if(Math.abs(side)>.46){
    cab.v*=Math.max(.16,side*side*.95)
    cab.lateral-=side*closing*.24
    cab.skid=-side*Math.sign(cab.v)*Math.min(1.76,.54+speed*.10)
   }else{cab.v*=-.25;cab.skid=-side*Math.min(1.75,speed*.22)}
  
  }
  const b=r.bounds
  if(cab.x<b[0]||cab.x>b[1]||cab.z<b[2]||cab.z>b[3]){
   cab.x=clamp(cab.x,b[0],b[1]);cab.z=clamp(cab.z,b[2],b[3]);cab.v*=-.18
   emit('notice',{text:'End of the road · Turn back'})
  }
  const traveled=Math.min(speed*dt,Math.hypot(cab.x-startX,cab.z-startZ))
  s.meters+=traveled
  if(onBoard()){
   s.tripM+=traveled;s.fare=3+Math.floor(Math.min(s.tripM,(s.contractMeters||dist({x:ox,z:oz},goal))*1.3)/21)
  }
  for(const p of [animal,walker,...freight]){
   const d=dist(p,cab)
   if(d>11||speed<5||(p===walker&&p.down)||Math.abs((p.x-cab.x)*cs+(p.z-cab.z)*sn)>1.85)continue
   if(((p.x-cab.x)*sn-(p.z-cab.z)*cs)*cab.v>0&&s.t-missLast>4&&s.t-lastHit>1.5){
    missLast=s.t;s.nearMiss++;rider.grip=1;look('road',1.1);if(!once('brace')||s.t>12)speak('brace',6,0,1)
   }
  }
 }
 function life(dt){
  if(city){
   world.transit?.(s,dt)
   if(onBoard()&&Math.abs(cab.z)<4.8&&!once('under'))speak('under',3,.18)
   if(s.barkAt&&s.t>s.barkAt){s.barkUntil=s.t+.93;s.barkAt=0;emit('bark')}
  }
  if(zone==='rail'){
   train.x+=dt*train.v
   if(train.x>295){train.x=-245;train.v=10+rnd()*10;train.seen=false;train.wait=0}
   const occupied=train.x>-10&&train.x<165
   if(!train.seen&&train.x>-55&&cab.z<33&&cab.z>4){
    train.seen=true;emit('whistle');speak('rail',4,0,3.5)
   }
   if(onBoard()&&occupied&&Math.abs(cab.v)<1.5&&cab.z<15&&cab.z>3.5)train.wait+=dt
   if(onBoard()&&train.wait>1.5&&train.x>165&&!once('railwait')&&s.railTime==null){mood(.19,-.2);speak('railwait',4);note('care','Waited for the train')}
  }
  if(zone==='yard'&&dist(cab,{x:1.5,z:12.5})<7&&!once('silver'))speak('silver',2)
  if(zone==='yard'&&dist(cab,{x:-9,z:2})<7&&!once('paint'))speak('paint',2)
  if(zone==='mars'&&cab.z<-15&&!s.storm)storm()
  if(onBoard()&&s.dust>.4&&!once('rain')){mood(-.02,.15);speak('rain',5)}
  if(s.future&&!once('future')&&s.dust<.2)speak('future',3)
  if(!walker.down){
   const dx=walker.x-(city?0:ox)
   if(Math.abs(dx)>7)walker.dir=-Math.sign(dx)
   let h=dist(cab,walker),dodge=h<6.5&&Math.abs(cab.v)>1
   walker.run=dodge
   if(dodge&&Math.abs(walker.x-cab.x)>.75)walker.dir=Math.sign(walker.x-cab.x)
   walker.heading=walker.dir*Math.PI/2;walker.x+=walker.dir*dt*(dodge?2.35:.72)
  }else{walker.tumble=Math.max(0,walker.tumble-dt);walker.x+=walker.dir*dt*walker.tumble*.85}
  animal.scared=Math.max(0,animal.scared-dt)
  if(onBoard()&&dist(cab,animal)<8&&!animal.met){
   animal.met=true;look('animal',2.8);speak('goat',3,.18,4)
  }
 }
 function debris(dt){
  for(const o of [...freight,...cans]){
   if(o.place&&o.place!=='road'||!o.vy&&!o.vx&&!o.vz)continue
   o.x+=o.vx*dt;o.z+=o.vz*dt;o.y+=o.vy*dt;o.vy-=10.6*dt;o.tilt+=dt*o.spin
   if(o.y<0){
    if(o.vy<-2.1&&dist(o,cab)<14)emit('bounce',{pan:clamp((o.x-cab.x)*.13,-1,1)})
    o.vy=Math.abs(o.vy)*.35;o.vx*=.58;o.vz*=.58;o.spin*=.46;o.y=0
    if(o.vy<.4)o.vx=o.vz=o.vy=o.spin=0
   }
  }
 }
 function attention(dt){
  if(!onBoard())return
  const speed=Math.abs(cab.v)
  rider.fear=damp(rider.fear,0,rider.insists?.045:.12,dt)
  rider.hurt=damp(rider.hurt,0,.16,dt)
  if(speed>limit(s)*.89){hot+=dt;if(hot>1.2&&!once('fast'))speak('fast',4);mood(-dt*(r.p==='a'?0:.011),dt*.023)}
  else if(speed>1&&speed<7&&s.t-lastHit>4)mood(dt*.009,0)
  decide()
  // The passenger can request a stop. Only Let out actually opens the door.
  if(!onBoard())return
  const can=loose()
  const target=walker.down&&!walker.aid&&dist(cab,walker)<15?{...walker,name:'Walker'}:can&&dist(cab,can)<13?{...can,name:'Lost can'}:goal
  s.dest=dist(goal,cab)<8.15?goal:target
  if(dist(goal,cab)<10&&!once('near'))speak('near',4)
  if(s.t>=rider.lookUntil){
   const right=(animal.x-cab.x)*Math.cos(cab.h)+(animal.z-cab.z)*Math.sin(cab.h)
   if(dist(animal,cab)<8&&rnd()<.6)look('animal',1.4,Math.sign(right))
   else look(rider.insists?'door':s.voice?.driver?'driver':rnd()<.38?'window':rnd()<.52?'driver':'road',.8+2.6*rnd(),rnd()<.5?1:-1)
  }
  if(s.t-lastHit>3.2&&s.t-lastHit<8&&s.hard&&!once('after')&&!rider.insists&&!s.voice)speak('after',2)
  if(s.voice||waiting.length){quiet=0;return}
  quiet+=dt
  if(!s.jam&&quiet>9+rider.patience*13){
   quiet=0
   const b=rider.insists?null:s.stationary>14&&!once('wait')?'wait':!s.moved&&!once('quiet')?'quiet':
    !s.moved&&!once('call')&&zone==='mars'?'call':zone==='yard'&&s.meters>20&&!once('hill')?'hill':
    s.music&&!once('tune')?'tune':rider.trust>.67&&rider.fear<.15&&s.tripM>15+20*(1-rider.candor)&&!once('private')?'private':
    s.tripM>9&&rider.fear<.34?['take','joke','quiet'].find(k=>!once(k)):null
   if(b)speak(b,1)
  }
 }
 function tick(dt,keys={}){
  if(s.ended)return
  s.t+=dt;s.shock=Math.max(0,s.shock-dt);s.flash=Math.max(0,s.flash-dt*3)
  s.buzz=Math.max(0,s.buzz-dt)
  rider.vel+=dt*(-rider.lean*120-rider.vel*12);rider.lean=clamp(rider.lean+rider.vel*dt,-.25,.68)
  rider.grip=damp(rider.grip,0,2.05,dt)
  life(dt);drive(dt,s.jam?{hold:true}:keys);attention(dt)
  if(!onBoard()&&rider.state!=='waiting'&&s.t-rider.outAt>3.6&&!s.voice)dispatch()
  if(city&&s.dest&&(!s.guide||s.t>(s.guide.at||0)+.15)){
   s.guide=routeTo(cab,s.dest);s.guide.at=s.t
  }
  debris(dt);talk()
 }
 // The body shop takes its price from the shift total and returns a straight car.
 function repair(){
  const cost=bill(s.wear);if(!cost)return 0
  mend(s.wear);s.total-=cost;s.crashAt=-99;note('shop','Body shop',{cost});emit('notice',{text:'Body shop  ·  −$'+cost});return cost
 }
 // Crash demos stage the cab against a real car on the street. The street is
 // seeded, so a link repeats. Each returns the line the notice shows.
 function stage(name){
  const d=demos[name];if(!city||!d)return null
  const o=(s.traffic||[]).filter(o=>o.north&&o.model!=='bus'&&o.speed>4&&Math.abs(o.z)>60&&Math.abs(o.z)<150).sort((a,b)=>Math.abs(a.z)-Math.abs(b.z))[0]
  if(!o)return null
  let [text,off,along]=d;const sg=Math.sign(o.vz)||1
  if(!along)Object.assign(cab,{x:o.x+off,z:o.z+sg*55,h:sg>0?0:Math.PI,v:0,lateral:0,steer:0,skid:0})
  else{
   // A pace behind the car in the next strip of road, at its speed. The street holds
   // a cab straight until you steer, so the touch is yours. A tap trades paint.
   const side=Math.sign(o.street*64-o.x)||1,h=sg>0?Math.PI:0
   Object.assign(cab,{x:o.x+side*off,z:o.z-sg*3,h,v:o.speed,lateral:0,steer:0,skid:0})
   text=text.replace('{arrow}',-side*Math.cos(h)>0?'›':'‹')
  }
  mend(s.wear);s.crashAt=-99;s.hits.length=0;note('demo',name)
  return text
 }
 return {s,begin,action,tick,impact,instruction,note,loose,count,wish,repair,stage,
  select(i){if(city&&rider.state==='waiting'&&calls[i])dispatch(i,true)}
 }
}
