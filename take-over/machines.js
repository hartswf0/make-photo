'use strict';
const catalog=new Map(),STEP=1/120;
let archive;
function install(stages){archive=stages.slice(0,2).flat()}
function loadWorld(i){
 const groups={},source=archive[i-1];let label,serial=0;
 for(const line of source.split(/\r?\n/)){
   if(line.startsWith('0 // '))label=line.slice(5).trim();
   if(!line.startsWith('1 '))continue;
   const row=line.trim().split(/\s+/).map((s,k)=>k===14?s:+s);
   row.original=++serial;
   (groups[label]??={rows:[]}).rows.push(row)
 }
 return groups
}
function middle(rows){
 let pivot=[0,0,0];for(const r of rows){pivot[0]+=r[2]/20;pivot[1]-=r[3]/8;pivot[2]+=r[4]/20}
 return pivot.map(x=>x/Math.max(1,rows.length))
}
function machine(number,name,make){
 if(catalog.has(number))throw Error('Duplicate model '+number);
 catalog.set(number,{name,make});
}
function buildMachine(i,round=0,sound=()=>{}){
 const {name,make}=catalog.get(i),groups=loadWorld(i),poses={},lights={};let cur;
 function group(key,x=0,h=0,z=0){
   cur=groups[key]??={pivot:[x,h,z],rows:[]};
 }
 function pivot(key,x,h,z){groups[key].pivot=[x,h,z]}
 function take(key,from,pick,x,h,z){
   const section=groups[from],pass=[],keep=[];
   if(!section)throw Error(i+' missing '+from);
   section.rows.forEach((r,k)=>(pick(r,k)?pass:keep).push(r));
   if(!pass.length)throw Error(i+' empty '+key);
   section.rows=keep;
   cur=groups[key]??={rows:[]};
   cur.rows.push(...pass);
   if(x!==undefined)pivot(key,x,h,z);
   return cur;
 }
 function light(key,intensity=.45){lights[key]=intensity}
 group('frame');
 function part(id,c,x,h,z,y=0){
   let a=y*Math.PI/180,C=Math.cos(a),S=Math.sin(a);
   let r=Array.isArray(y)?y:[C,0,S,0,1,0,-S,0,C];
   if(![x,h,z,+c,...r].every(Number.isFinite)||r.length!==9)throw Error([i,id,c,x,h,z,y].join(' '));
   cur.rows.push([1,c,...[20*x,-8*h,20*z,...r].map(v=>+v.toFixed(8)),String(id).replace(/\.dat$/,'')+'.dat']);
 }
 function piece(table){return function place(w,d,c,x,h,z){
   const k=Math.min(w,d)+'x'+Math.max(w,d);
   if(k==='2x8'&&!table[k]){
    for(const sign of [-2,2])place(Math.min(w,4),Math.min(d,4),c,x+(w>d?sign:0),h,z+(d>w?sign:0));return
   }
   if(!table[k])throw Error('No part for '+k+' in '+i);
   part(table[k],c,x,h,z,d>w?90:0)
 }}
 const brick=piece({'1x1':3005,'1x2':3004,'1x3':3622,'1x4':3010,'1x6':3009,'1x8':3008,'1x10':6111,'1x12':6112,'1x16':2465,'2x2':3003,'2x3':3002,'2x4':3001,'2x6':2456,'2x8':3007,'2x10':3006});
 const plate=piece({'1x1':3024,'1x2':3023,'1x3':3623,'1x4':3710,'1x5':78329,'1x6':3666,'1x8':3460,'1x10':4477,'1x12':60479,'2x2':3022,'2x3':3021,'2x4':3020,'2x6':3795,'2x8':3034,'2x10':3832,'2x12':2445,'2x14':91988,'2x16':4282,'4x4':3031,'4x6':3032,'4x8':3035,'4x10':3030,'4x12':3029,'6x6':3958,'6x8':3036,'6x10':3033,'6x12':3028,'6x16':3027,'6x24':3026,'8x8':41539,'8x16':92438,'16x16':91405});
 const tile=piece({'1x1':'3070b','1x2':'3069b','1x3':63864,'1x4':2431,'1x6':6636,'1x8':4162,'2x2':'3068b','2x3':26603,'2x4':87079,'2x6':69729});
 function pose(key,x=0,h=0,z=0,yaw=0,roll=0,pitch=0){
  if(!groups[key])throw Error('Missing group '+key+' in '+i);
  poses[key]=[x,h,z,yaw,roll,pitch];
 }
 const d={i,name,round,groups,poses,take,pivot,lights,light,group,part,brick,plate,tile,pose,t:0,finish:null,hit:(x=0,f=2,m=1,k=1,cue)=>sound(x,f,m,k,cue)};
 function end(v,s){if(d.finish===null){d.finish=v;d.result=s||(v?'Locked.':'Try again.')}} 
 d.win=s=>end(true,s);d.fail=s=>end(false,s);
 Object.assign(d,make(d));
 for(const g of Object.values(groups))g.pivot??=middle(g.rows);
 return d;
}
function advance(d,u,fire,active){
 if(d.finish!==null)return;
 d.tick(d.t,Math.max(-1,Math.min(1,u)),!!fire,!!active,STEP);
 d.t+=STEP;
}
function direct(d){
 const [u,fire]=d.auto(d.t);
 advance(d,u,fire,true);return [u,fire];
}
// Output the build pose. Each moving assembly remains a named section with its own local pivot.
function mpd(a,placement=null){

 const id='scene-'+a.i+'.ldr',header=(f,s)=>['0 FILE '+f,'0 '+s,'0 Name: '+f,'0 Author: SCION / Take Over','0 !LDRAW_ORG Unofficial_Model'];
 const root=header(id,a.name),sub=[];
 let n=0;
 for(const [k,g] of Object.entries(a.groups)){
  if(!g.rows.length)continue;
  const [x,h,z]=g.pivot,o=[x*20,-h*8,z*20].map(v=>+v.toFixed(7)),file='m'+(++n)+'-'+k.replace(/[^a-z0-9-]/gi,'-')+'.ldr';
  if(n>1)root.push('0 STEP');
  const xf=placement?placement(k,o):[...o,1,0,0,0,1,0,0,0,1];
  root.push([1,16,...xf,file].join(' '));
  sub.push(...header(file,k));
  let last=-Infinity;
  for(const v of g.rows){
   const row=v.slice();
   if(-row[3]>last+7.9&&last!==-Infinity&&g.rows.length>5)sub.push('0 STEP');
   last=Math.max(last,-row[3]);
   for(let j=0;j<3;j++)row[2+j]=+(row[2+j]-o[j]).toFixed(7);
   sub.push(row.join(' '))
  }
  sub.push('0 NOFILE')
 }
 return [...root,'0 NOFILE',...sub,''].join('\r\n')
}

;
(()=>{
 const {sin,cos,abs,min,max,round,PI}=Math;
 const clamp=(x,a=0,b=1)=>max(a,min(b,x)),S=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,k)=>a+(b-a)*k;
 const pulse=(t,when)=>t>=when&&t<when+1/120;
 // Pearl Court · the two teeth rotate at their own studs. The arm then
 // carries both teeth and the pearl on the original shoulder pivot.
 machine(1,'The king’s pincers',d=>{
  const {groups,take,pose,hit,light}=d;
  const crab='King crab',scales='Pearls and scale',s=d.round===1?-1:1;
  d.focus=[0,11.1,-.78,15.3,13];d.view=[-s*9,28];
  for(const j of [-1,1]){
   const arm='arm'+j;
   take(arm,crab,r=>r[2]*j>20&&r[4]<0,3.31*j,10.875,-.08);
   for(const k of ['inside','outside']){
    const tooth=k+j;
    take(tooth,arm,r=>r[14]==='49668.dat'&&(abs(r[2])<45)===(k==='inside'));
    groups[tooth].parent=arm
   }
   take('eye'+j,crab,r=>r[2]===16*j&&r[4]<0, .8*j,16.25,-.5);
  }
  take('crown',crab,r=>r[14]==='71015.dat');
  const period=[3.55,3.1,2.7][d.round],second=period*.72;
  const arms=[s,-s].map((side,k)=>{
   const name=k?'otherPearl':'pearl',origin=.5+3*side;
   take(name,scales,r=>r[14]==='32474.dat'&&r[2]*side>0);
   groups[name].parent='arm'+side;
   take('links'+side,scales,r=>r[14]==='87994.dat'&&r[2]*side>0,origin,9.5,-4.5);
   pose('links'+side,0,0,0,90);
   take('diver'+side,'Divers',r=>r[2]*side>0,5*side,0,-1.8);
   return {side,name,origin,at:null,ok:false,pop:false,snap:false,back:false}
  });
  const [first,bonus]=arms;
  function reach(a,t,h,fire,ready){
   const {name,side:j,origin}=a;
   if(ready&&a.at===null){
    if(h>.07&&!a.pop){a.pop=true;hit(j*3,.35,.45,0,'bubble')}
    if(h<.03&&a.pop){a.pop=false;hit(j*3,.65,.72,0,'drop')}
    if(fire){
     a.at=t;a.lock=h;a.ok=h>.89;
     hit(j*2,.55,.62,0,'pin')
    }
   }
   const elapsed=a.at===null?0:t-a.at;
   const close=S(elapsed/.19),lift=a.ok?S((elapsed-.18)/.58):0;
   const rise=a.at===null?h:a.ok?mix(a.lock,1,close):a.lock*(1-S(elapsed/.56));
   const k=1-(1-rise)**2;
   const dip=-14+22*k,angle=dip*PI/180,co=cos(angle),si=sin(angle);
   const H=(29-87)*(1-rise)+rise*(23*co-70.4*si);
   const Z=(90-1.6)*(1-k)+k*(23*si+70.4*co);
   const bounce=!a.ok&&a.lock?sin(PI*clamp((elapsed-.56)/.17))*a.lock:0;
   pose(name,(1.575*j-origin)*k,(H*co+Z*si+58)/8+bounce,(88.4+H*si-Z*co)/20);
   const hinge=a.ok?close:close*(1-S((elapsed-.36)/.45));
   const kick=a.ok?sin(PI*clamp((elapsed-.55)/.32)):0;
   pose('arm'+j,0,0,0,-j*(26*lift+4*kick),0,mix(dip,-36,lift)-kick*6);
   const open=ready?51:25+sin(t*5)*9;
   pose('inside'+j,0,0,0,j*mix(open,a.ok?17:5,hinge));
   pose('outside'+j,0,0,0,-j*mix(open,a.ok?22.4:5,hinge));
   light('inside'+j,rise>.89&&a.at===null?.48:0);
   light('outside'+j,rise>.89&&a.at===null?.48:0);
   const leap=a.ok?sin(PI*clamp((elapsed-.27)/.48)):0;
   pose('diver'+j,0,leap*2.6,0,-j*18*leap,7*leap*j);
   if(elapsed>.18&&!a.snap){hit(j*2.5,3.1,1.65,1,a.ok?'claw':'chop');a.snap=true}
   if(!a.ok&&elapsed>.56&&!a.back){a.back=true;hit(j*3,1.3,.87,0,'drop')}
   if(a.ok&&elapsed>.75&&!a.back){a.back=true;hit(j*4,.75,.88,0,'land')}
  }
  let crowned=false;
  return {input:'tap',hint:()=>first.at===null?'Tap when the pearl reaches the open claw.':!first.ok?'It slipped.':bonus.at===null?'Other claw! Catch the second pearl.':bonus.ok?'Two claws, two pearls!':'One safe in the claw.',
   tick(t,u,fire){
    reach(first,t,sin(PI*t/period)**2,fire,true);
    const age=first.ok?t-first.at-.58:-1;
    reach(bonus,t,sin(PI*clamp(age/second))**2,fire&&age>.08,age>=0);
    const since=bonus.at===null?-1:t-bonus.at;
    const hop=bonus.ok?clamp((since-.39)/.54):0;
    pose('crown',0,4*4.5*hop*(1-hop),0,360*hop,15*sin(hop*PI*2));
    for(const j of [-1,1])pose('eye'+j,0,sin(hop*PI)*1.4,0,s*(age<0?-26:23),0,-12*cos(t*4));
    if(hop>=1&&!crowned){crowned=true;hit(0,2,.48,0,'crown')}
    if(first.at!==null&&!first.ok&&t-first.at>.88)d.fail('The pearl fell back.')
    if(since>1.13||bonus.at===null&&age>second+.05)d.win(bonus.ok?'Double catch!':'One pearl for the king.')
   },auto:t=>[first.ok?-s*.35:s*.35,first.at===null?pulse(t,period*.485):pulse(t,first.at+.58+second*.49)]}
 });
 machine(2,'The third explorer',d=>{
  const {take,pose,hit,light,groups}=d;
  const ice='Ice seats and the third explorer';
  take('frozen',ice,(_,i)=>i>=22,0,0,2);
  take('right',ice,(_,i)=>i>=11,4,0,-1);
  const r=d.round,sign=r===1?-1:1;
  let x=sign*-3.6,heat=0,at=-1,prev=-1;
  d.focus=[0,9,.7,15.2,13];d.view=[10,24];
  // Only the actual clear figure changes material as the ice melts.
  groups.frozen.thaw=[28,28,28,3,14,3,14,3,14];
  d.thaw=0;
  const target=t=>sign*(1.5+r*.44)*sin(t*.92);
  return {hint:()=>heat>=1?'The third explorer can move.':'Keep the flare below the frozen explorer.',input:'drag',
   tick(t,u,fire,active,dt){
    const tx=target(at<0?t:at);
    if(active)x=clamp(x+clamp(5.6*u-x,-dt*8,dt*8),-4,4);
    if(at<0){
     heat=clamp(heat+dt*(active&&abs(tx-x)<1.04?.5:-.18));
     if(heat>=1){at=t;hit(x,3,1.4)}
    }
    const h=at<0?0:S((t-at)/1.2);
    if(round(heat*6)!==prev){prev=round(heat*6);if(prev>0)hit(x,.9,1.25-.12*prev,3)}
    pose('Flare',x,0,0,sin(8*t)*7);
    pose('frozen',tx*(1-h),sin(PI*h)*2,-1.7*h,-18*sign*h);
    d.thaw=heat;light('Flare',.52+.26*sin(14*t));
    if(h===1)d.win('Three explorers by the fire.')
   },auto:t=>[t<.8?-sign*.62:target(t)/5.6,false]}
 });
 machine(3,'The boiler dog',d=>{
  const {take,pose,hit,light}=d,body='Brass witness',boiler='Boiler and machinist';
  take('head',body,(_,i)=>i>=12,-2.05,10,-2.68);
  take('nearGear',body,r=>r[14]==='4019.dat'&&r[4]<-30);
  take('farGear',body,r=>r[14]==='4019.dat');
  take('valve',boiler,r=>r[14]==='3648b.dat');
  for(const s of [-1,1])take('wheel'+s,boiler,r=>r[14]==='3647.dat'&&s*(r[2]-80)>0);
  take('fire',boiler,r=>r[14]==='2412b.dat');
  take('eyes',boiler,r=>r[14]==='98138.dat');
  const rate=1.77+.23*d.round;
  let at=-1,ok=false,prev=0,angle=0;
  d.view=[25,21];d.focus=[.2,13.2,.1,16.2,15];
  return {input:'tap',hint:'Tap when the brass dog lifts its nose.',tick(t,u,fire){
    if(at<0){angle=t*rate;if(fire){ok=cos(angle)<-.72;at=t;hit(-2,2.4,1.45)}}
    const h=at<0?0:S((t-at)/.83),up=.5-.5*cos(angle);
    pose('head',0,0,0,0,-29+up*55-12*h);
    pose('valve',0,0,0,0,-angle*47);
    for(const j of [-1,1])pose('wheel'+j,0,0,0,0,j*(angle*130+360*h));
    pose('nearGear',0,0,0,0,angle*61);
    pose('farGear',0,0,0,0,angle*61);
    light('eyes',ok?h*.9:0);light('fire',.17*up+(ok?h*1.5:0));
    if(floorTick(angle)!==prev){prev=floorTick(angle);hit(-3,.29,1.6,3)}
    if(h>=1)ok?d.win('The boiler wakes.'):d.fail('The dog missed the stroke.')
   },auto:t=>[-.28,pulse(t,PI/rate)]}
  function floorTick(a){return Math.floor(2.4*a)}
 });
})();

(()=>{
 const {sin,cos,abs,max,min,PI}=Math;
 const clamp=(x,a=0,b=1)=>max(a,min(b,x)),S=x=>(x=clamp(x),x*x*(3-2*x));
 const pulse=(t,when)=>t>=when&&t<when+1/120;
 machine(31,'A second stamp',d=>{
  const {pose,groups,hit,light}=d;
  groups.ink.parent=groups.seal.parent='paper';
  d.focus=[0,11,-1.7,15.7,12];d.view=[9,27];
  const freq=1.75+.34*d.round;
  let at=-1,x=0,good=false,clack=false,over=false;
  return {input:'tap',hint:'Tap when the red stamp is over its dot.',
   tick(t,u,fire){
    if(at<0){
     x=1.1+2.05*cos(t*freq);
     const lined=abs(x)<.5;
     if(lined&&!over)hit(1.5,.72,.52,0,'pin');
     over=lined;
     if(fire){at=t;good=abs(x)<.5;hit(x,1.1,1)}
    }
    const e=at<0?0:t-at,press=S(e/.21)-S((e-.36)/.32),pass=good?S((e-.7)/.67):0;
    pose('s0',0,2.6*S(t/.36),0);
    pose('s1',x*(1-(good?S(e/.18):0)),5*(1-press),0);
    pose('paper',2.9*pass,0,1.2*pass);
    pose('guest',0,.64*sin(pass*PI),0,-pass*11);
    light('seal',abs(x)<.5?.64:.1);
    if(e>=.2&&!clack){hit(x+1.5,3.7,1.38,1);clack=true}
    if(e>1.41)good?d.win('The passport slides across.'):d.fail('The stamp missed the seal.')
   },auto:t=>[0,pulse(t,Math.acos(-1.1/2.05)/freq+2*PI/freq)]}
 });
 machine(40,'The packing chute',d=>{
  const {group,plate,brick,pose,hit,light}=d;
  d.view=[2,20];d.focus=[0,10,-1.5,15.3,12];
  const s=[0,1,-1][d.round];
  group('carrier');plate(2,4,0,s,18,-1);plate(2,4,14,s,17,-1);
  let x=s===-1?3.4:-3.4,at=-1,good=false,drop=0,landed=false;
  const aligned=()=>abs(x-s)<.46;
  return {input:'drag',hint:'Slide the tray under the can. Let go.',tip:'Drag and release',
   tick(t,u,fire,active,dt){
    if(at<0){
     if(active)x+=clamp(u*6.8-x,-dt*13,dt*13);
     x=clamp(x,-3.48,3.48);
     if(fire){
      at=t;good=aligned();drop=good?9:abs(x-s)<3?6:12;hit(s,1,.57)
     }
    }
    const e=at<0?0:t-at,air=Math.sqrt(drop/76),after=max(0,e-air);
    const bounce=after<.21?sin(after*PI/.21)*.85:0;
    const exit=good?S((after-.28)/.65)*(s<0?-1:1)*2.35:0;
    pose('prop',x+(good?(s-x)*S(e/.23):0)+exit);
    pose('can',s+exit,9-min(drop,e*e*76)+bounce,0,0,good?0:15*Math.sign(s-x)*S(after/.4));
    light('prop',aligned()?.25:0);
    if(after>0&&!landed){hit(x,3.5,2.2,1);landed=true}
    if(after>1)good?d.win('One can packed.'):d.fail('The can missed the tray.')
   },auto:t=>[(-3.35*(s===-1?-1:1)*(1-S((t-.55)/1.4))+s*S((t-.55)/1.4))/6.8,pulse(t,2.31)]}
 });
})();

;
(()=>{
const {PI,sin,cos,abs,round,floor,min,max}=Math;
const clip=(n,a=0,b=1)=>min(max(a,n),b),ease=n=>(n=clip(n),n*n*(3-2*n)),slide=(x,y,v,dt)=>x+clip(y-x,-v*dt,v*dt);
const pulse=(t,n)=>t>=n&&t<n+1/120, lane=u=>clip(round(1.5*u)+1,0,2),pick=i=>(i-1)*2/3;
const between=(a,b=a)=>(_,k)=>k>=a&&k<=b, lanes=['p0','p1','p2'];

machine(4,'Catch the sun',d=>{
 const {take,pose,light,hit,round:r}=d;
 take('gold sun','Jungle temple',between(42,43),-1,21.25,6);
 take('king','Mirror and ray',between(16,26),-4,1,-3);
 take('light ray','Mirror and ray',between(14,15),4,10.125,-1);
 take('mirror','Mirror and ray',between(0,13),4,1,-1);
 // The pair of 4L bars are inclined 12 degrees. Aim the tip into the hub.
 const x=[-1.25,-2.10,-.88][r],length=8*cos(PI/15);
 const alpha=Math.acos((4-x)/length)*180/PI-36;
 const z=length*sin((36+alpha)*PI/180)-1;
 d.view=[-3,23]; d.focus=[0,11,1,18,15];
 let angle=0,held=0,lock=null,prev=-1;
 return {hint:'Turn the mirror. Hold the ray on the gold wheel.', input:'drag',
  tick(t,u,fire,active,dt){
   if(lock===null)angle=slide(angle,active?7+14*u:-7,60,dt);
   const gap=abs(angle-alpha),p=clip(1-gap/13);
   if(active&&lock===null){
    held=gap<5.5?held+dt:max(0,held-dt*2);
    if(held>.72){lock=t;hit(x,3,2,3)}
   }
   const f=lock===null?0:ease((t-lock)/.86);
   if(f)angle=slide(angle,alpha,25,dt);
   pose('mirror',0,0,0,angle); pose('light ray',0,0,0,angle);
   pose('gold sun',x+1,-6.96,z+.7-6,0,360*f-40*held);
   pose('king',0,2*sin(f*PI),0,-35*f);
   light('gold sun',.08+.42*p);light('light ray',.34);light('Gold frame',.44*f);
   if(held>0&&floor(held*5)>prev){prev=floor(held*5);hit(x,1,.6,1)}
   if(f===1)d.win('The sun turns.')
  },auto:t=>[-1+((alpha-7)/14+1)*ease((t-.75)/2.3),false]};
});

machine(5,'Under the glass',d=>{
 const {take,pose,light,hit,round:r}=d,target=[3,1,4][r],x=[-1.5,-1.5,-.5,.5,1.5,2.5];
 for(let i=5;i>=0;i--)take('sweet'+i,'Chocolate evidence',between(i));
 d.groups['sweet'+target].rows[0][1]=29;
 // The tool origin is the hand. Its lens sits 29.5 LDU down the local -Y axis.
 const grip=[-2.53039,4.62436,-2.63157];
 const lens=take('lens','Inspector',between(8),...grip);
 lens.rows[0][1]=0;
 d.pivot('Inspector',...grip);d.view=[-9,48];d.focus=[0,5,-1,17,15];
 let stop=null,ok=false,mark=-1;
 const pace=.82-.07*r;
 return {hint:'Tap when the glass reaches the pink swirl.',input:'tap',
  tick(t,u,fire,active,dt){
   if(fire&&stop===null)stop=t;
   const s=(stop??t)/pace, a=4-abs(4-s%8),k=floor(a),f=ease((a-k-.19)/.62);
   const px=x[k]+(x[k+1]-x[k])*f,pz=-6.5+2*(k+f);
   const lean=stop===null?0:ease((t-stop)/.55);
   if(round(a)!==mark){mark=round(a);hit(px,1.4,.85,0)}
   ok=round(a)===target&&abs(k+f-target)<.43;
   const yaw=-85,roll=-33+8*lean,ca=cos(yaw*PI/180),sa=sin(yaw*PI/180);
   const offset=-29.5/20*(.473149*cos(roll*PI/180)-.877513*sin(roll*PI/180));
   const dx=px-grip[0]-ca*offset-sa*.1152,dz=pz-grip[2]+sa*offset-ca*.1152;
   const hop=abs(sin(PI*f))*.9;
   pose('Inspector',dx,hop,dz,yaw);pose('lens',dx,hop,dz,yaw,roll);
   light('sweet'+target,.26+.20*cos(6*t));
   if(lean===1){
    hit(px,2.5,1.3,1); if(ok)d.win('A trace of icing.');else d.fail('Plain chocolate.')
   }
  },auto:t=>[0,pulse(t,pace*(r===1?8-target:target))]};
});

machine(6,'Quiet wheels',d=>{
 const {take,pose,hit,light,round:r}=d;
 const bike=take('bike','Racer and courier',between(0),-1.5,2.125,3);
 bike.rows[0][1]=4;
 take('dog','Sleeping machine',between(0,11),-2.9,2.5,-3.6);
 take('eyes','dog',(_,k)=>k===8||k===11,-2.9,2.5,-3.6);
 d.pivot('Racer and courier',4,0,1.8);
 d.view=[7,31];d.focus=[0,7,0,17,14];
 let x=-3.4,v=0,sound=0,stop=null,ok=false,track=0;
 return {hint:'Drag right slowly. Reach the courier without waking the dog.',input:'drag',
  tick(t,u,fire,active,dt){
   if(active&&stop===null){
    // Speed builds as the distance to the player's hand grows. A sustained rush wakes the dog.
    v=slide(v,clip((u*4.7-x)*6,-7,7),13,dt);
    x=clip(x+dt*v,-3.4,3.3);
    sound=clip(sound+dt*clip((abs(v)-3.6+.25*r)*.9,-.95,4));
    track+=dt*abs(v);
    if(track>.75){track=0;hit(x,.65+abs(v)*.3,1,0)}
    if(sound>=1||x>2.6){
     ok=sound<1;
     stop=t;hit(x,ok?1.6:5,2,ok?1:4)
    }
   }
   const f=stop===null?0:ease((t-stop)/.65);
   pose('bike',x+1.5,.48,1,-17);
   pose('Racer and courier',0,ok?sin(f*PI):0,-.75,ok?60*f:0);
   for(const g of ['dog','eyes'])pose(g,0,.15*abs(sin(2*t)),0,0,8*sound+(ok?0:19*f));
   light('eyes',sound*.5);
   if(f===1){if(ok)d.win('Quiet delivery.');else d.fail('The dog woke up. Go slower.')}
  },auto:t=>[(-3.4+clip((t-.45)/4.6)*6.65)/4.7,false]};
});

machine(7,'Saloon echo',d=>{
 const {take,pose,light,hit,round:r}=d;
 const q=[[2,0],[1,2,0],[0,2,1]][r],names=['cowboy','guest','singer'];
 for(const [j,start,x,z] of [[0,42,-5,-5],[2,32,6,-3],[1,22,0,3]])take(names[j],'Missing guest',between(start,start+9),x,0,z);
 take('keys','Upright piano',between(6));
 d.lanes=names;d.view=[0,34];d.focus=[0,8,0,18,13];
 const start=q.length*.9+.5;
 let count=0,pressed=-1,tap=-10,ok=null,note=-1;
 const reprise=t=>pressed<0?t%(start+4.3):start;
 return {hint:()=>reprise(d.t)<start?'Remember who jumps, in order.':'Tap the guests in the same order.',input:'tap',
  tick(t,u,fire){
   const beat=reprise(t),step=floor((beat-.25)/.9),playing=beat<start;
   if(playing&&step>=0&&step<q.length&&step!==note){
    note=step;hit((q[note]-1)*5,2,1+q[note],1)
   }
   if(fire&&!playing&&ok===null&&t-tap>.24){
    pressed=lane(u);tap=t;hit((pressed-1)*5,2,1+pressed,1);
    if(pressed!==q[count])ok=false;
    else if(++count===q.length)ok=true
   }
   const who=playing?q[step]:pressed;
   const h=sin(PI*clip((playing?beat-.25-.9*step:t-tap)/.6));
   names.forEach((g,j)=>{
    const a=j===who?h:0;
    pose(g,0,4.5*a,j===1?-2:0,0,8*a);light(g,a*.48)
   });
   pose('keys',0,-.35*h);light('keys',.5*h);
   if(ok!==null&&t-tap>.63){if(ok)d.win('Encore.');else d.fail('Listen for the order.')}
  },auto:t=>[pick(q[min(count,q.length-1)]),pulse(t,start+.45+count*.77)]};
});

machine(8,'Fold and fly',d=>{
 const {take,pose,hit,light,round:r}=d;
 take('crane','One paper wing',between(8,15),-2.83,12.14,-4);
 const goal=[4,-3.5,0][r],slot=[1,0,3][r];
 const bird=take('chick','Maple pond',between(40+slot*3,42+slot*3));
 bird.rows.forEach(row=>row[1]=14);
 // Bring the small target into open water, keeping the large wing clear of the trees.
 const bx=[5,-4,0][r],bz=[-4,0,2][r];
 d.view=[0,39];d.focus=[0,10,0,19,16];
 let start=null,land=null,x=-2.83,v=0,ok=false;
 return {hint:'Line up the big crane with the yellow bird. Release to glide.',input:'drag',
  tick(t,u,fire,active,dt){
   if(active&&start===null)start=t;
   const rise=start===null?0:ease((t-start)/.75);
   if(rise>.55&&land===null){
    const prior=x;x=slide(x,clip(u*8,-5.5,5.5),7.5,dt);v+=(x-prior-v*dt)*11;
    if(fire){land=t;ok=abs(x-goal)<1.48;hit(x,1,.4,0)}
   }
   const f=land===null?0:ease((t-land)/1.23);
   if(ok)x=slide(x,goal,3,dt);
   pose('crane',x+2.83,7*rise-15.3*f+.25*sin(t*5)*rise*(1-f),4.25*rise,0,15*rise-v*(1-f),-9*sin(PI*f));
   pose('chick',goal-bx,.45*abs(sin(4*t)),-7-bz,8*sin(t*3));light('chick',.35);
   pose('One paper wing',0,0,0,-20*rise);
   if(f===1){hit(x,1,1,1);if(ok)d.win('A pair on the pond.');else d.fail('Aim for the yellow bird.')}
  },auto:t=>[(-2.83+(goal+2.83)*ease((t-.55)/2.15))/8,pulse(t,3.05)]};
});

machine(9,'Radar clearance',d=>{
 const {take,pose,light,hit,round:r}=d;
 take('east','Hangar and radar',between(29,31));
 take('west','Hangar and radar',between(18,20));
 take('sled','Skids and pilot',between(0,23));
 for(const [i,x,z] of [[7,-2,-3.5],[6,-2,-.5],[4,-6,-3.5],[3,-6,-.5]])take('wheel'+i,'Tow tractor',between(i),x,3.25,z);
 d.view=[0,26];d.focus=[0,9,0,18,14];
 let freeze=null,ok=false,last='';
 const interval=3.5-.22*r;
 return {hint:'Tap to tow while both domes are lit.',input:'tap',
  tick(t,u,fire){
   const p=((freeze??t)%interval)/interval;
   const left=p<.21||p>.53&&p<.89,right=p>.24&&p<.43||p>.70;
   if(last!==''+left+right){last=''+left+right;hit(left?-5:5,1,1,1)}
   if(fire&&freeze===null){freeze=t;ok=left&&right;hit(-4,3,3,2)}
   const f=freeze===null?0:ease((t-freeze)/1.05);
   const x=ok?1-2*f:1-.28*sin(PI*f);
   light('west',left?.49:0);light('east',right?.49:0);
   pose('Tow tractor',x);pose('sled',x);
   for(const i of [7,6,4,3])pose('wheel'+i,x,0,0,0,(1-x)*44);
   if(f===1){if(ok)d.win('Clear to tow.');else d.fail('Wait for both towers.')}
  },auto:t=>[0,pulse(t,interval*.785)]};
});

machine(10,'Twin sonar',d=>{
 const {take,pose,hit,light,round:r}=d;
 for(const [j,n] of [[24,'starboard knob'],[20,'red'],[14,'port knob'],[10,'aqua']])take(n,'Two monitors',between(j));
 take('operator','Sonar operator and cylinders',between(0,9),0,1,1.5);
 take('echo','Submarine window',between(34,36));
 const height=[.45,-.65,.12][r],rate=1.78+.22*r;
 let stop=null,ok=false,near=false;
 d.view=[0,18]; d.focus=[0,12,-1.5,15,11];
 return {hint:'Tap when the red and blue dots are level.',input:'tap',
  tick(t,u,fire){
   const y=1.47*cos(rate*(stop??t));
   const close=abs(y-height)<.56;
   if(close&&!near)hit(3,.8,.6,1);near=close;
   if(stop===null&&fire){stop=t;ok=close;hit(0,2,1.2,3)}
   const f=stop===null?0:ease((t-stop)/.86);
   pose('aqua',0,height);pose('red',0,y+(ok?height-y:0)*f);
   pose('starboard knob',0,0,0,0,y*58);pose('port knob',0,0,0,0,180*f);
   pose('operator',0,0,0,26*sin((stop??t)*2)*(1-f),0,ok?sin(f*PI)*13:0);
   light('red',close?.5:.16);light('aqua',close?.5:.16);light('echo',ok?.5*f:0);
   if(f===1){if(ok)d.win('One return.');else d.fail('Different depths.')}
  },auto:t=>[0,pulse(t,(2*PI-Math.acos(height/1.47))/rate)]};
});

machine(32,'The last footboard',d=>{
 const {pose,take,group,plate,light,hit,round:r}=d;
 take('go','set',between(47));
 take('stop','set',between(46));
 take('bag','rider',between(10,12));
 // Tie the new footboard into the underside of the middle carriage. The rider stays visible.
 group('train');plate(4,4,272,0,2.5,-3);plate(4,2,14,0,3.5,-4);
 d.view=[3,24];d.focus=[-1,8,-2,21,12];
 let launch=null,ok=false,last=-1;
 const board=2.2+.36*r;
 return {hint:'Wait for both feet and the bag. Tap to depart.',input:'tap',
  tick(t,u,fire){
   const a=launch??t,p=clip(a/board),step=ease((a-board)/.61),bag=ease((a-board-.34)/.48);
   const on=bag>.96;
   if(last!==floor(p*5)){last=floor(p*5);hit(6*p-5,1,.9,0)}
   if(fire&&launch===null){launch=t;ok=on;hit(0,3,3,3)}
   const f=launch===null?0:clip((t-launch)/1.05);
   const dx=4*f*f,jump=sin(step*PI),hoist=sin(bag*PI);
   const px=1-6*(1-p)+(ok?dx:0);
   pose('rider',px,3.5*step+3*jump+.7*abs(sin(p*PI*5)),2.45*step-1.55,0,-5*jump);
   pose('bag',px-.5,3.5*bag+3.5*hoist,2.45*bag-1.55,0,15*hoist);
   pose('train',dx);light('stop',on?0:.5);light('go',on?.5:0);
   if(f===1){if(ok)d.win('All aboard.');else d.fail('The footboard was still empty.')}
  },auto:t=>[0,pulse(t,board+1.15)]};
});

machine(33,'The loose axle',d=>{
 const {pose,hit,take,light,round:r}=d,bad=[1,0,2][r];
 take('watchmaker','set',between(121,130));
 for(let j=0;j<3;j++)d.pivot(lanes[j],(j-1)*4,11,-3.6);
 d.lanes=lanes;d.view=[0,14];d.focus=[0,10,-2,14.5,10];
 let tap=null,which=-1,tick=-1;
 return {hint:'Tap the wheel that wobbles.',input:'tap',
  tick(t,u,fire){
   if(tap===null&&fire){tap=t;which=lane(u);hit((which-1)*4,3,1.6,1)}
   const s=t*(2.4+r*.22),f=tap===null?0:ease((t-tap)/.8);
   if(floor(s*1.9)!==tick){tick=floor(s*1.9);hit((bad-1)*4,.75,.5,0)}
   lanes.forEach((g,i)=>{
    const wobble=i===bad?1-(which===bad?f:0):0;
    pose(g,.41*sin(3*s)*wobble,1.58*cos(3*s)*wobble,-.4*wobble,0,s*57.2958*(i===1?-1:1));
    light(g,i===which?.42*sin(PI*f):0)
   });
   pose('watchmaker',0,0,0,22*cos(s*.85)*(1-f));
   if(f===1){if(which===bad)d.win('The axle runs true.');else d.fail('That wheel ran true.')}
  },auto:t=>[pick(bad),pulse(t,2.65)]};
});

machine(34,'Follow the dancer',d=>{
 const {pose,light,hit,part,group,plate,round:r}=d;
 // A single sliding footlight marks the pool of light in front of the performer's feet.
 group('rail');for(const x of [-4,4])for(const z of [-3.5,-2.5])d.tile(8,1,0,x,1,z);
 group('footlight');plate(2,2,0,0,2,-3);part('4032a',14,0,3,-3);part('30367c',46,0,6,-3);
 d.view=[0,20];d.focus=[0,10,0,16,12];
 d.pivot('dancer',0,0,0);
 const path=t=>4.4*sin((1.38+.16*r)*t+r*1.54);
 let x=-5,charge=0,finish=null,last=-1;
 return {hint:'Drag the footlight. Keep the dancer lit.',input:'drag',
  tick(t,u,fire,active,dt){
   const m=path(finish??t),f=finish===null?0:ease((t-finish)/1.1);
   if(active)x=slide(x,finish===null?clip(u*7.3,-7,7):m,11,dt);
   const strength=clip(1-abs(x-m)/2.1);
   if(active&&finish===null){
    charge=max(0,charge+dt*(strength>.36?1:-.65));
    if(charge>2.75){finish=t;hit(m,2.6,1.6,1)}
   }
   if(floor(charge*2)>last){last=floor(charge*2);hit(m,.9,.6,0)}
   pose('footlight',x);light('footlight',.45);
   pose('dancer',m,(1-f)*1.4*abs(sin(t*5)),0,28*sin(t*3)*(1-f)+360*ease(f*2),0,30*sin(PI*clip(2*f-1)));
   light('dancer',.45*strength);
   if(f===1)d.win('Curtain call.')
  },auto:t=>[path(t)/7.3,false]};
});

machine(35,'A trail of studs',d=>{
 const {pose,take,light,hit,round:r}=d;
 const answer=[2,0,1][r],target=4*(answer-1),start=[-4,4,-4][r];
 lanes.forEach((g,j)=>take('case'+j,g,between(3,5)));
 take('porter','set',between(112,121));
 d.lanes=lanes;d.view=[0,36];d.focus=[0,5,-2,16,13];
 let tap=null,choice=-1,step=-1;
 return {hint:'Follow the blue studs. Tap the case at the end.',input:'tap',
  tick(t,u,fire){
   if(fire&&tap===null){tap=t;choice=lane(u);hit((choice-1)*4,2,1,1)}
   const f=tap===null?0:ease((t-tap)/1.13);
   for(let j=0;j<6;j++){
    const x=start+(target-start)*j/5,a=clip(1-abs(j-((t*3.2)%9)));
    pose('a'+j,x+4-1.6*j);
    light('a'+j,.08+.42*a);
    if(a>.7&&step!==j&&tap===null){step=j;hit(x,.65,.5,1)}
   }
   if(choice>=0){
    const right=choice===answer;
    const goalX=choice===2?2:-2;
    const carry=right?ease(f/.7):0;
    pose('case'+choice,(goalX-target)*carry,2.6*sin(PI*f)-5*ease((f-.7)/.3)*(right?1:0),2.4*carry,0,right?0:18*sin(2*PI*f));
    pose('porter',(goalX+3)*carry,abs(sin(PI*carry*3))*.8,0,-26*f*(choice-1));
    if(f===1){hit(target,2,1.4,1);if(right)d.win('Case returned.');else d.fail('Try the end of the trail.')}
   }
  },auto:t=>[pick(answer),pulse(t,2.72)]};
});

machine(36,'The matching jacket',d=>{
 const {pose,hit,light,round:r}=d;
 const answer=[1,2,0][r],colours=[4,272,15],x=4*(answer-1);
 lanes.forEach((g,j)=>{
  d.groups[g].rows.filter(row=>/^(973|3818|3819)\.dat$/.test(row[14])).forEach(row=>row[1]=colours[j]);
  d.pivot(g,4*(j-1),0,1)
 });
 d.groups.bike.rows[0][1]=colours[answer];
 d.view=[0,25];d.focus=[0,7,-1,17,12];d.lanes=lanes;
 let tap=null,choice=-1;
 return {hint:'Tap the rider whose jacket matches the bike.',input:'tap',
  tick(t,u,fire){
   if(tap===null&&fire){tap=t;choice=lane(u);hit((choice-1)*4,2,1,1)}
   const progress=tap===null?0:clip((t-tap)/1.66);
   const ok=choice===answer,f=ease(progress/.68),meet=ease((progress-.42)/.58);
   const arrive=3.4*ease(t/1.45)-3.4;
   pose('bike',arrive*(1-f)+(ok?x*f:0),.25,0,-12);
   lanes.forEach((g,j)=>{
    const approach=j===choice&&ok?meet:0;
    const shrug=j===choice&&!ok?sin(PI*progress):0;
    pose(g,0,1.15*abs(sin(PI*approach*2)), -2.25*approach,24*shrug,8*shrug,7*approach);
    light(g,j===choice?.34*sin(PI*progress):0)
   });
   if(progress===1){if(ok)d.win('Ready to ride.');else d.fail('The jacket is a different colour.')}
  },auto:t=>[pick(answer),pulse(t,2.35)]};
});

machine(37,'A place kept',d=>{
 const {pose,take,hit,light,round:r}=d;
 take('right diner','set',between(173,182),4,8,2);
 take('middle diner','set',between(159,168),0,8,2);
 const goal=[-4,4,0][r],shiftA=goal===4?-8:0,shiftB=goal===0?-4:0;
 d.view=[0,32];d.focus=[0,8,0,15.4,11.5];
 let x=2.8,drop=null,ok=false;
 return {hint:'Slide the letter to the empty place. Release to serve.',input:'drag',
  tick(t,u,fire,active,dt){
   if(active&&drop===null){
    x=slide(x,clip(u*7,-5,5),12,dt);
    if(fire){drop=t;ok=abs(x-goal)<1.5;hit(x,1,.5,0)}
   }
   const f=drop===null?0:ease((t-drop)/.9);
   const seated=ok?f:0;
   pose('prop',x+(goal-x)*seated,3-4*f,-1+2*seated,0,0,16*(1-f));
   pose('right diner',shiftA,0,0,20*seated*Math.sign(4+shiftA-goal));
   pose('middle diner',shiftB,0,0,20*seated*Math.sign(shiftB-goal));
   light('prop',.14);
   if(f===1){hit(x,1.5,1,1);if(ok)d.win('A seat saved.');else d.fail('Leave it at the empty chair.')}
  },auto:t=>[(2.8+(goal-2.8)*ease((t-.5)/1.98))/7,pulse(t,2.87)]};
});

machine(38,'Rain cover',d=>{
 const {pose,hit,light,round:r}=d;
 const walk=t=>5.6*sin(t*(1.13+r*.16)-1.3);
 d.view=[0,19];d.focus=[0,10,-1,18,12];
 d.pivot('prop',0,18.5,-1);
 let canopy=3.5,stop=null,step=-1,ok=false;
 return {hint:'Drag the umbrella. Release over the newspaper.',input:'drag',
  tick(t,u,fire,active,dt){
   const clock=stop??t,x=walk(clock),bob=abs(sin(clock*7));
   const f=stop===null?0:ease((t-stop)/.91);
   if(active&&stop===null)canopy=slide(canopy,8*u,14,dt);
   const covered=abs(x-canopy)<1.22;
   if(fire&&stop===null){stop=t;ok=covered;hit(x,1.5,.7,1)}
   if(step!==floor(clock*7/PI)){step=floor(clock*7/PI);hit(x,.9,.75,0)}
   pose('runner',x,bob*.65*(1-f),0,0,0,7*sin(PI*f));
   pose('paper',x,bob*.65*(1-f)-.9*f,0,0,0,12*f);
   // While travelling across the runner the handle stays in front of the parcel.
   const meet=ok?ease(f/.55):0;
   pose('prop',canopy+(x-canopy)*meet,4.5-4.5*ease((f-.56)/.44),-2.6+2.6*meet,0,2.5*sin(clock*3)*(1-f));
   light('paper',covered?.25:0);
   if(f===1){if(ok)d.win('The paper stayed dry.');else d.fail('The paper is still exposed.')}
  },auto:t=>[.45+(walk(t)/8-.45)*ease((t-1)/1.6),pulse(t,2.96)]};
});

machine(39,'Brake the trolley',d=>{
 const {pose,take,hit,light,round:r}=d;
 take('bay','set',between(34,35));
 take('handler','set',between(24,33));
 take('load','prop',between(6,8),0,6,-1);
 for(const row of d.groups.prop.rows)if(row[1]===14)row[1]=272;
 const goal=[2,-2,0][r],speed=[3.1,3.56,2.5][r],decel=7.5;
 d.view=[0,34];d.focus=[0,6,-1,17,12];
 let x=-5.3,v=speed,brake=null,halt=null,tread=0,ok=false;
 const approach=r===1?2*(5.3+5.3)-(goal+5.3):goal+5.3;
 return {hint:'Tap the brake. Stop the cart between the yellow bars.',input:'tap',
  tick(t,u,fire,active,dt){
   if(brake===null&&fire){brake=t;hit(x,1.6,1.4,2)}
   if(halt===null){
    const prev=v;
    if(brake!==null)v=slide(v,0,decel,dt);
    const dx=(v+prev)*.5*dt;
    x+=dx;tread+=abs(dx);
    if(tread>.81){tread=0;hit(x,.67,.7,0)}
    if(abs(x)>=5.3){v=-v;x=clip(x,-5.3,5.3)}
    if(!v){halt=t;ok=abs(x-goal)<1.05;hit(x,2.5,2,2)}
   }
   const f=halt===null?0:ease((t-halt)/.73);
   const tilt=brake===null?0:-Math.sign(v)*6*sin(PI*clip((t-brake)*decel/speed));
   pose('bay',goal-2);light('bay',.32);
   pose('prop',x,.32);pose('load',x,.32+.22*abs(tilt),0,0,tilt);
   pose('handler',0,0,0,16*sin(f*PI),0,ok?7*sin(PI*f):0);
   if(f===1){if(ok)d.win('In the bay.');else d.fail('Brake just before the middle.')}
  },auto:t=>[0,pulse(t,(approach-.5*speed*speed/decel)/speed)]};
});
})();

;
// Two lives of ten gestures. Every contact occurs in the model's stud frame.
(()=>{
 const {sin,cos,abs,round,min,max,floor,PI}=Math,rad=PI/180;
 const D=72,W=15,Y=14,R=4,G=2;
 const clip=(v,a=0,b=1)=>max(a,min(v,b)),ease=v=>(v=clip(v),v*v*(3-2*v)),mix=(a,b,f)=>a+(b-a)*f;
 const index=u=>u<-.31?0:u>.31?2:1,axis=j=>(j-1)*.64,lanes=[-4,0,4];
 const timed=(s,u=0)=>{let done=false;return t=>{let fire=!done&&t>=s;if(fire)done=true;return [typeof u==='function'?u(t):u,fire]}};
 const into=(u,s=3.3)=>timed(s,t=>mix(-.65,u,ease((t-.56)/(s-1.16))));
 // End result is delayed long enough to see the stroke or ejection.
 function shop(d){
  const {pose,hit}=d;
  function play(hint,input,auto,update){
   let terminal=null;
   const finish=(t,ok,message,effect=null,hold=.58)=>{
    if(terminal)return;terminal={t,ok,message,effect,hold}
   };
   return {hint:()=>terminal?terminal.message:typeof hint==='function'?hint():hint,input,auto,
    tick(t,u,fire,active,dt){
     if(terminal){
      let v=clip((t-terminal.t)/terminal.hold);if(terminal.effect)terminal.effect(ease(v),v);
      if(v>=1)(terminal.ok?d.win:d.fail)(terminal.message);return;
     }
     update(t,u,fire,active,dt,finish)
    }}
  }
  function ratchet(){let last;return (k,x,m=.6)=>{if(last!==undefined&&last!==k)hit(x,.45,m,3);last=k}}
  return {take:d.take,pivot:d.pivot,pose,hit,light:d.light,play,ratchet,r:d.round||0}
 }

 const pulse=t=>.35+.25*sin(6*t), arc=u=>4*u*(1-u);
 machine(11,'The last ember',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[0,30];d.focus=[0,13,.8,19,16];
  take('frost','Two dragons',(_,i)=>i<5);
  take('ember','Last ember',a=>a[14]==='32474.dat');
  const side=[-1,1,-1][r],dragon=side>0?'Two dragons':'frost';
  return play('Drag the ember toward the nodding dragon.','drag',into(.75*side),(t,u,f,a,dt,end)=>{
   let x=clip(9*u,-5,5),h=abs(x)*2.7,lift=1.6+1.5*sin(4*t);
   pose(dragon,0,lift,0,0,0,-8*lift);light(dragon,pulse(t));light('ember',.55);
   pose('ember',x,h,-1.8,0,0);
   if(f){
    let ok=x*side>=3; hit(x,1,.5);
    end(t,ok,ok?'The dragon wakes.':'The ember fades.',v=>{
     pose('ember',mix(x,5*side,v*ok),mix(h,ok?11+lift:-8,v)+10*arc(v),-1.8+7.6*v*ok);
     light('ember',.55*(1-v));
     if(ok){light(dragon,.7*v);pose(dragon,0,lift+5*v,0,0,-12*v*side,-8*lift+30*v)}
    },.95)
   }
  })
 });
 machine(12,'Three harvests',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[0,30];d.focus=[0,11,0,16,14];
  let xs=[-2.2,-.5,1.3],order=[[2,0,1],[0,1,2],[1,2,0]][r],n=0,start=null,k=0;
  for(let j=2;j>=0;j--){
   take('fruit'+j,'Tomato conveyor',(_,i)=>i===3+2*j||i===4+2*j);
   take('gear'+j,'Harvester chassis',(_,i)=>i===13+j)
  }
  d.lanes=xs;
  function auto(t){let j=min(k,2),f=t>=1.25+1.55*k;if(f)k++;return [axis(order[j]),f]}
  return play('Tap each tomato as it pops up.','tap',auto,(t,u,f,a,dt,end)=>{
   let j=order[n],fruit='fruit'+j,x=xs[j];
   for(let i=0;i<3;i++)pose('gear'+i,0,0,0,0,(i===1?-1:1)*t*120);
   if(start===null){
    light(fruit,pulse(t));pose(fruit,0,3.5+sin(6*t),0);
    if(!f)return;
    if(index(u)!==j){hit(x,.8);return end(t,false,'That tomato is still on the belt.')}
    start=t;hit(x,1.5,.6);
   }
   let v=ease((t-start)/.82);
   pose(fruit,(lanes[j]*.65-x)*v,mix(3.5+sin(6*start),1.25-(14.75+j*2.5),v)+15*arc(v),-9*v,0,360*v);
   light(fruit,.36*(1-v));
   if(v===1){hit(lanes[j]*.65,1.8,.65);n++;start=null;if(n===3)end(t,true,'Three picked clean.')}
  })
 });
 machine(13,'Pearl seam',d=>{
  const {take,pose,hit,light,play,ratchet,r}=shop(d);
  d.view=[0,43];d.focus=[0,11,0,17,14];
  const seam=[-2,2,0][r],tick=ratchet();
  take('snips','Tailors and scissors',a=>a[14]==='18920.dat');
  for(let s of [-1,1]){
   take('reel'+s,'Silk reels',a=>a[2]*s>0&&a[14]!=='6143.dat',5*s,16.25,4);
   let row=take('trim'+s,'Cutting table',a=>a[14]==='98138.dat'&&(a[2]/20-seam)*s>0);
   for(let a of row.rows)if(abs(a[2]/20-seam)<1)a[1]=Y;
  }
  return play('Slide the scissors between the gold beads.','drag',into(seam/8),(t,u,f,a,dt,end)=>{
   let x=clip(round(8*u),-5,5);tick(x,x);pose('snips',x-1.5,.75,0,0,55);
   for(let s of [-1,1])pose('reel'+s,0,0,0,0,s*x*24);
   if(f){
    let ok=x===seam;hit(x,1.5,.5);
    end(t,ok,ok?'Both hems are intact.':'You cut through the pattern.',v=>{
     pose('snips',x-1.5,.75+arc(v),1.3*v,12*arc(v),55);
     if(ok)for(let s of [-1,1]){
      pose('trim'+s,.85*s*v,0,0);pose('reel'+s,0,0,0,0,s*(x*24+95*v));
     }
    },.85)
   }
  })
 });
 machine(14,'Roof drop',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[0,49];d.focus=[0,14,0,22,18];
  let x=[4.5,-5,4.5][r],m=0;
  take('roof','Stilt houses',(_,i)=>x>0?i===38||i===39:i===18||i===19).rows.forEach(row=>row[1]=R);
  take('support','Hover platform',(_,i)=>i<4);
  take('parcel','Rescue crew',(_,i)=>i===34).rows[0][1]=W;
  return play('Line up the red pilot with the red roof.','drag',into(x/10),(t,u,f,a,dt,end)=>{
   m=clip(10*u,-5,5);let h=.65+.6*sin(t*3);
   light('roof',pulse(t)+.15);
   for(let k of ['support','Hover platform','Rescue crew','parcel'])pose(k,m,k==='support'?0:h,-2.15);
   if(f){
    let ok=abs(m-x)<1.4;hit(m,2,.7);
    end(t,ok,ok?'Supplies delivered.':'Too far from the roof.',v=>{
     pose('parcel',mix(m,ok?x:m,v),mix(h,ok?1.5:-4,v)+18*arc(v),-2.15+9.65*v,0,360*v);
     if(ok)light('roof',.3*(1-v))
    },.96)
   }
  })
 });

 machine(15,'Catch the falling chord',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[-5,23];d.focus=[0,14,0,18,15];
  for(let j=2;j>=0;j--)take('key'+j,'Falling keys',(_,i)=>i===2*j||i===2*j+1);
  // Three falling keys oscillate with a shared beat. Stop them as they flatten into one bank.
  const period=3.6-r*.4;let aligned=false;
  function keys(t){
   let bend=sin(t*PI*2/period),fall=(1-cos(t*PI*2/period))/2;
   for(let j=0;j<3;j++){
    let p=d.groups['key'+j].pivot,[x,h,z]=p;
    pose('key'+j,(-5+2*j-x)*fall,(11.8-h)*fall,(-2-z)*fall,0,(24+13*j)*fall+22*bend,-40*fall);
    light('key'+j,fall>.94?.45:0)
   }
   return fall
  }
  return play('Tap when the three falling keys form a row.','tap',timed(1.5*period),(t,u,f,a,dt,end)=>{
   let fall=keys(t);
   if(fall>.925&&!aligned)hit(-3,1,.86,3,'glass');
   aligned=fall>.925;
   if(f){
    let ok=fall>.925;hit(-3,2,.85);
    end(t,ok,ok?'The organ sings again.':'The keys are still falling.',v=>{
      if(ok){keys(1.5*period);light('Cathedral glass',.7*arc(v));light('Pipe organ',.32*arc(v))}
      else keys(t+v*.5)
    },.8)
   }
  })
 });
 machine(16,'The burning map',d=>{
  const {take,pivot,pose,hit,light,play,ratchet,r}=shop(d);
  d.view=[0,53];d.focus=[0,7,1,17,15];
  let side=[-1,1,-1][r],target=side===1?-18:-91,tick=ratchet();
  take('smoke','Two vents',a=>a[2]*side>0&&a[14]==='15470.dat');
  pivot('Burning map',0,10,0);
  return play('Turn the flames toward the smoking vent.','drag',into((target+54)/85),(t,u,f,a,dt,end)=>{
   let theta=round((85*u-54)/6)*6;
   pose('Burning map',0,0,0,theta);tick(theta,0);
   let puff=3+4.7*(1+sin(4*t));
   pose('smoke',0,puff);light('smoke',pulse(t));
   if(f){
    let ok=abs(theta-target)<16;hit(4*side,2,1.4);
    end(t,ok,ok?'Pressure released.':'The other vent is still active.',v=>{
     pose('smoke',0,puff+9*v,0,180*v);
     pose('Burning map',0,ok?0:4*arc(v),0,mix(theta,ok?target:theta+30,v));
     light('Two vents',ok?.6*arc(v):0)
    },.94)
   }
  })
 });
 machine(17,'Clear the launch rails',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[3,31];d.focus=[0,10,0,17,15];
  take('astronaut','EVA warning',(_,i)=>i<13);
  take('signal','Oxygen tank and signal',(_,i)=>i===14||i===15);
  take('rails','Magnetic launch rails',a=>a[14]==='2431.dat');
  let cycle=3.95-.45*r,open=false;
  return play('Tap to launch when the rails flash.','tap',timed(cycle),(t,u,f,a,dt,end)=>{
   let clear=cos(2*PI*(t-cycle)/cycle)>.61&&t>cycle/2;
   if(clear!==open)hit(0,1,.7,3,clear?'latch':'pin');
   open=clear;
   light('signal',clear?0:.45+pulse(t));light('rails',clear?.88:0);
   pose('astronaut',0,clear?.55:0,0,clear?-50:-25);
   if(f){
    hit(2,2,1.7);
    if(!clear)return end(t,false,'Red signal. Hold the launch.');
    end(t,true,'Clear of the hangar.',(v,q)=>{
     let jump=ease(q/.54),speed=ease((q-.54)/.46);
     pose('astronaut',-4*jump,3*jump+8*arc(jump),-4*speed,-50+50*jump,0,speed*23);
     light('rails',.82*(1-speed));
    },1.2)
   }
  })
 });
 machine(18,'The wind horse',d=>{
  const {take,pose,hit,light,play,ratchet,r}=shop(d);
  d.view=[0,17];d.focus=[0,14,1.5,19,17];
  for(let s of [-1,1])take('fan'+s,'Wind farm',a=>a[14]==='4617b.dat'&&a[2]*s>0);
  take('lead','Worker and power line',(_,i)=>i>10);
  // Front rotors begin at +48 and -48 degrees. Each has 120-degree symmetry.
  let left=[0,-53,58][r],goal=left-24+(r===1?120:0),tick=ratchet();
  return play('Turn the right blades to match the left.','drag',into(goal/90),(t,u,f,a,dt,end)=>{
   let right=round(15*u)*6,ok=abs((right-goal)/120-round((right-goal)/120))<.11;
   pose('fan-1',0,0,0,0,left);pose('fan1',0,0,0,0,right);
   tick(right,6);light('lead',ok?.72:0);light('fan1',ok?.35:0);
   if(f){
    hit(6,1.5,1);
    end(t,ok,ok?'The horse has power.':'The blades are out of step.',(v,q)=>{
     if(!ok)return;
     pose('fan-1',0,0,0,0,left+420*q*q);pose('fan1',0,0,0,0,right+420*q*q);
     pose('Mechanical horse',0,5*arc(v),-1.8*v,0,16*arc(v));
     light('Mechanical horse',.45*arc(v))
    },1.15)
   }
  })
 });
 machine(19,'The seawall eye',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[0,66];d.focus=[0,4,-1,17,16];
  take('iris','Searchlight',(_,i)=>i>=2&&i<=4);
  take('foam','Seawall and waves',(_,i)=>i===3);
  const crest=d.groups.foam.rows[0];crest[1]=11;crest[3]-=24;
  // Leave the outer corner open, rather than a hole in the center of the water.
  const endWave=d.groups['Seawall and waves'].rows[10];endWave[2]=60;endWave[4]=-100;
  let speed=[1.45,1.82,2.1][r],place=t=>1+1.95*sin(t*speed),auto=t=>(place(t)-1)/2.6;
  return play('Track the teal wave. Release with the eye above it.','drag',timed(3.65,auto),(t,u,f,a,dt,end)=>{
   let wave=place(t),x=clip(2.6*u,-2,2),ok=abs(1+x-wave)<.72;
   pose('foam',wave-3,.4+.65*cos(4*t));light('foam',.4);
   pose('iris',x,1);light('iris',ok?.8:.08);
   if(f){
    hit(1+x,2,.75);
    end(t,ok,ok?'The fort spotted the swell.':'The wave passed unseen.',v=>{
     pose('foam',wave-3,.4-.65*v,-1.6*v,0,0,35*arc(v));
     light('Seawall and waves',ok?.6*arc(v):0)
    },.8)
   }
  })
 });
 machine(20,'The clockwork gate',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[0,18];d.focus=[0,14,2,18,15];
  for(let s of [-1,1]){
   take('wheel'+s,'Clockwork gate',a=>a[14]==='3648b.dat'&&a[2]*s>0);
   take('pinion'+s,'Clockwork gate',a=>a[14]==='4019.dat'&&a[2]*s>0)
  }
  take('crown','Clockwork gate',a=>a[2]===0&&a[14]==='4019.dat');
  const cycle=3.7-r*.38;
  function spin(t){
   for(let s of [-1,1]){
    pose('wheel'+s,0,0,0,0,s*t*54);pose('pinion'+s,0,0,0,0,-s*t*81)
   }
   pose('crown',0,0,0,0,90*t)
  }
  return play('Tap as the crystal passes under the top gear.','tap',timed(cycle*1.25),(t,u,f,a,dt,end)=>{
   let x=3.1*cos(2*PI*t/cycle);spin(t);
   pose('Crystal and gear',x-1.5,4,0,0,0);
   if(f){
    let ok=abs(x)<1;hit(x,2,1.3);
    end(t,ok,ok?'The lock turns.':'The crystal misses the lock.',v=>{
     pose('Crystal and gear',mix(x,ok?0:x,v)-1.5,mix(4,ok?0:-10,v),3.5*v*ok,0,0);
     if(ok){spin(t+v*1.8);light('Clockwork gate',.57*arc(v))}
    },.95)
   }
  })
 });

 machine(41,'One bar left',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[0,18];d.focus=[0,12,-.5,16,12];
  const swap=r===1,side=swap?1:-1;
  // The white grille spells a text packet. Its route costs the last bar.
  take('beacon','signal',(_,i)=>i===3);
  take('lines','p0',(_,i)=>i>2);
  take('lens','p1',(_,i)=>i>2);
  let off=swap?6:0;
  for(let n of ['p0','lines'])pose(n,off);
  for(let n of ['p1','lens'])pose(n,-off);
  return play('One bar left. Tap the message with white lines.','tap',timed(3.05,side*.5),(t,u,f,a,dt,end)=>{
   light('beacon',pulse(t)+.25);
   if(f){
    let ok=u*side>0,name=ok?'lines':'lens';
    hit(3*Math.sign(u),1,.6);
    end(t,ok,ok?'Message sent.':'The photo needs more power.',v=>{
     let s=ok?side:-side,hop=ok?v:arc(v)*.24;
     pose(name,(ok?off:-off)-3*s*hop,13*hop+7*arc(hop),4*hop);
     light(name,arc(v)*.8);light('beacon',ok?.92*v:0)
    },1.03)
   }
  })
 });
 machine(42,'Set the timing',d=>{
  const {pose,pivot,hit,light,play,ratchet,r}=shop(d);
  d.view=[0,12];d.focus=[0,8,-1,15,10];
  let goal=[90,-45,135][r],tick=ratchet();
  for(let j=0;j<3;j++){
   const key='p'+j;
   pivot(key,lanes[j],5.5,-2.5);
   // Move the red index caps off the rotation axis, so phase is readable.
   d.groups[key].rows[1][2]+=20;
   pose(key,0,0,0,0,goal)
  }
  return play('Turn the middle gear. Match all three red marks.','drag',into(goal/180),(t,u,f,a,dt,end)=>{
   let ang=15*round(12*u),ok=abs(ang-goal)<=15;
   pose('p1',0,0,0,0,ang);pose('prop',0,0,0,0,ang+57);
   light('p1',ok?.45:0);tick(ang,0);
   if(f){
    hit(0,2,1.3);
    end(t,ok,ok?'The gears mesh.':'The timing is off.',v=>{
     if(ok)for(let j=0;j<3;j++)pose('p'+j,0,0,0,0,goal+(j===1?-1:1)*270*v);
     pose('prop',0,-1.5*v,-v,0,ang+57+v*22)
    },1)
   }
  })
 });
 machine(43,'The last stitch',d=>{
  const {pose,hit,light,play,r}=shop(d);
  d.view=[0,40];d.focus=[0,9,-1,16,11];
  const j=[8,3,6][r],mark=j-5.5,speed=1.05+.16*r;
  for(let i=0;i<12;i++)d.groups['a'+i].rows[1][1]=i===j?Y:W;
  let at=(2*PI-Math.acos(mark/4.55))/speed;
  return play('Tap to snip at the gold stitch.','tap',timed(at),(t,u,f,a,dt,end)=>{
   let x=4.55*cos(t*speed);
   pose('prop',x,2.2,-1.1,0,75);light('a'+j,pulse(t)*.48);
   if(f){
    let ok=abs(mark-x)<.88;hit(x,1.35,.4);
    end(t,ok,ok?'The hem fits.':'You cut the wrong stitch.',(v,q)=>{
     pose('prop',x,2.2-1.2*arc(v),-1.1+2.4*v,0,75);
     for(let i=0;i<12;i++)pose('a'+i,(i-5.5<x?-1:1)*ease((q-.42)/.58),0,0)
    },.85)
   }
  })
 });
 machine(44,'The last ferry',d=>{
  const {pose,hit,light,play,r}=shop(d);
  d.view=[-2,30];d.focus=[0,9,0,18,14];
  let period=4.3-r*.42;
  return play('Tap to board when the ferry is centered.','tap',timed(.75*period),(t,u,f,a,dt,end)=>{
   let x=-5*cos(2*PI*t/period),swell=.38+.35*sin(5*t);
   pose('prop',x,swell);pose('guest',0,abs(x)*.12);light('guest',pulse(t)*.42);
   if(f){
    let ok=abs(x)<1.46;hit(0,1,1.2);
    end(t,ok,ok?'All aboard.':'The ferry slipped past.',(v,q)=>{
     let j=ok?ease(q/.62):.33*arc(v),away=ok?ease((q-.62)/.38):0;
     pose('guest',j*x+away*2,9*arc(j),-4.5*j-3*away);
     pose('prop',x+away*2,swell*(1-j),-3*away);
    },1.22)
   }
  })
 });
 machine(45,'Lamp test',d=>{
  const {pose,hit,light,play,r}=shop(d);
  d.view=[0,24];d.focus=[0,10,-1.5,15,12];
  d.take('technician','set',(_,i)=>i>=78&&i<88);pose('technician',-2);
  const dead=[2,0,1][r];d.lanes=['lamp0','lamp1','lamp2'];
  for(let j=0;j<3;j++)for(let row of d.groups['lamp'+j].rows)row[1]=j===dead?D:Y;
  return play('Tap the dark bulb to reseat it.','tap',timed(3.45,axis(dead)),(t,u,f,a,dt,end)=>{
   for(let i=0;i<3;i++)if(i!==dead)light('lamp'+i,.22+pulse(t+i*2));
   if(f){
    let pick=index(u),ok=pick===dead;hit(lanes[pick],1.15,.55);
    end(t,ok,ok?'All three lit.':'That bulb was working.',v=>{
     pose('lamp'+pick,0,4*arc(v),0,180*v);
     light('lamp'+pick,ok?1.8*v:.5*(1-v))
    },.86)
   }
  })
 });
 machine(46,'Night dispatch',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[0,22];d.focus=[0,10,-2,17,12];
  let bay=[2,0,1][r],base=lanes[bay],x=0;
  take('driver','set',(_,i)=>i>=112);pose('driver',-2.4);
  // Put the green board behind the yellow shutter, the black frame behind both.
  for(let j=0;j<3;j++){
   pose('stand'+j,0,0,.8);
   // A full-height door screens the signal when closed.
   const front=d.groups['p'+j].rows;
   front[3][3]-=24;
   const slat=take('p'+j,'stand'+j,(_,i)=>i===3).rows.at(-1);
   slat[1]=Y;slat[4]=front[0][4];
   const cap=take('p'+j,'stand'+j,(_,i)=>i===3).rows.at(-1);
   cap[4]=front[0][4];cap[3]=-112;
   pose('p'+j,0,0,-.86);
  }
  pose('signal',base-4,0,1.27);
  const cab=take('prop','signal',(_,i)=>i===4).rows.at(-1);
  cab[2]=0;cab[3]=-96;cab[4]=-100;
  return play(()=>d.t<2.1?'Remember the green bay.':'Park the truck at the green bay from memory.','drag',into(base/7,4.3),(t,u,f,a,dt,end)=>{
   let phase=t%7,open=phase<2.15?1-ease((phase-1.35)/.8):ease((phase-6.45)/.55);
   light('signal',open*.6);
   for(let j=0;j<3;j++)pose('p'+j,0,14*open,-.86);
   x=clip(7*u,-5,5);pose('prop',x);
   if(!f||open>.05)return;
   let ok=abs(x-base)<1.25,door=index(x/6);hit(x,2,1.6);
   end(t,ok,ok?'Dispatch confirmed.':'That bay is empty.',v=>{
    pose('p'+door,0,13*v,-.86);
    pose('prop',mix(x,lanes[door],v),0,ok?v*1.9:0);
    light('signal',.55*v)
   },.94)
  })
 });
 machine(47,'Clear the line',d=>{
  const {take,pivot,pose,hit,light,play,r}=shop(d);
  d.view=[0,15];d.focus=[0,10,0,24,14];
  let first=r===1?1:0,step=0,prev=-1,c=0;
  // Two semaphore discs. Swing each red shutter down to reveal a green lens.
  for(let j=0;j<2;j++){
   let x=j?5:-5;
   take('clear'+j,'stand'+x,a=>a[14]==='98138.dat').rows[0][1]=G;
   pivot('p'+j,x,14,1.6)
  }
  function auto(t){let j=c===0?first:1-first,f=c<2&&t>=1.85+c*1.6;if(f)c++;return [j?.52:-.52,f]}
  return play('Tap the flashing signals in turn.','tap',auto,(t,u,f,a,dt,end)=>{
   let j=step===0?first:1-first;
   pose('train',first?10:-10);
   for(let i=0;i<2;i++){
    let down=i===first&&step>0?ease((t-prev)/.35):0;
    pose('p'+i,0,0,0,0,down*150);
    light('p'+i,i===j?.5+.5*sin(9*t):0);light('clear'+i,down*.72)
   }
   if(!f)return;
   let chosen=u>=0?1:0;hit(chosen?5:-5,1.2,.7);
   if(chosen!==j)return end(t,false,'Wait for the flashing signal.');
   prev=t;step++;
   if(step===2)end(t,true,'The line is clear.',(v,q)=>{
    pose('p'+j,0,0,0,0,150*ease(q/.25));
    light('clear'+j,.65*v);light('p'+j,0);
    pose('train',(first?1:-1)*(10-25*ease((q-.17)/.83)));
   },1.45)
  })
 });
 machine(48,'Fly tower',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[0,7];d.focus=[0,15,0,17,16];
  for(let s of [-1,1])take('wheel'+s,'set',a=>a[14]==='3648b.dat'&&a[2]*s>0);
  take('stops','set',a=>a[14]==='3004.dat'&&a[1]===Y);
  // The two outside lamps and the uprights occupied one layer in the source.
  // Route the cable heads above the lamps.
  for(let a of d.groups.prop.rows)if(a[14]==='3062b.dat')a[3]-=24;
  let target=14.75-1.5-3.5,cycle=4.5-.37*r;
  const at=cycle*(1-Math.acos(1-target/8)/(2*PI));
  function lift(h){
   pose('prop',0,h);
   for(let s of [-1,1])pose('wheel'+s,0,0,0,0,s*15*h)
  }
  return play('Brake when the orange stripe meets both yellow stops.','tap',timed(at),(t,u,f,a,dt,end)=>{
   let height=8-8*cos(2*PI*t/cycle);
   lift(height);light('stops',.36);
   if(f){
    let ok=abs(height-target)<2.2;hit(0,2.7,2);
    end(t,ok,ok?'The bar holds level.':'The stripe missed the stops.',v=>{
     lift(mix(height,ok?target:0,v)+arc(v)*.6);
     light('prop',ok?.55*v:0)
    },.75)
   }
  })
 });
 machine(49,'Harbor watch',d=>{
  const {pose,hit,light,play,r}=shop(d);
  d.view=[0,24];d.focus=[0,8,-1,16,12];
  let route=[[2,0,1],[0,1,2],[1,2,0]][r],leg=0,arrived=-1,x=0;
  function auto(t){
   let i=min(2,floor(t/2)),from=i?lanes[route[i-1]]:0,to=lanes[route[i]];
   return [mix(from,to,ease((t-i*2)/1.12))/7,false]
  }
  return play('Hold the launch under each flashing beacon.','drag',auto,(t,u,f,a,dt,end)=>{
   x=clip(7*u,-5,5);
   let j=route[leg],target=lanes[j];
   if(a&&abs(x-target)<1.16){if(arrived<0)arrived=t}else arrived=-1;
   let progress=arrived<0?0:clip((t-arrived)/.76);
   for(let i=0;i<3;i++){
    light('p'+i,i===j?.5+pulse(t):0);
    pose('p'+i,0,i===j?1.2+.75*sin(t*5):0)
   }
   pose('prop',x,abs(.48*sin(4*t)),1.9*progress,0,3*sin(t*4));
   if(progress===1){
    hit(target,1,.65);arrived=-1;leg++;
    if(leg===3)end(t,true,'All three beacons checked.',v=>{
     pose('prop',x,.2,1.9-4*v);light('p'+j,1-v)
    },.94)
   }else if(f&&abs(x-target)>1.16)end(t,false,'Wrong beacon. Watch the light.')
  })
 });
 machine(50,'Photo finish',d=>{
  const {take,pose,hit,light,play,r}=shop(d);
  d.view=[0,32];d.focus=[0,9,-1,19,13];
  take('camera crew','set',(_,i)=>i>=32&&i<=43);
  d.groups.prop.rows[1][1]=R;
  take('finish','set',a=>a[14]==='63864.dat'&&a[1]===Y);
  // Bring the photographer off the track. Keep the saddle as the timing reference.
  pose('camera crew',0,0,-2.75);
  const cycle=4.55-.48*r;
  return play('Tap when the red saddle crosses yellow.','tap',timed(cycle*.75),(t,u,f,a,dt,end)=>{
   let x=6*cos(2*PI*t/cycle),h=1.15*abs(sin(9*t));
   let yaw=180*ease(.5+1.75*sin(2*PI*t/cycle));
   pose('prop',x,h+1,0,yaw,4*sin(9*t));
   light('finish',.42);
   if(f){
    let ok=abs(x)<1.35;hit(-5,1,.4);
    end(t,ok,ok?'Photo finish.':'The saddle missed the line.',v=>{
     light('camera crew',max(0,2-7*v));light('prop',max(0,1.2-5*v))
    },.72)
   }
  })
 });
})();


;
// The original stage pieces are also the actors and controls. Subsets here are
// selected from the source step before any rows move into their own pivots.
;(()=>{
const {sin,cos,PI,abs,min,max,round,floor}=Math,rad=PI/180,
  clamp=(v,a=0,b=1)=>max(a,min(v,b)),ease=v=>(v=clamp(v),v*v*(3-2*v)),
  tap=(...times)=>{let i=0;return t=>t>=times[i]?(i++,true):false},
  lane=u=>clamp(round(u*1.5)+1,0,2),aim=i=>(i-1)*.66,
  three=[0,1,2],both=[-1,1],flash=t=>t<0?0:1-ease(t*3.2);
function split(d,source){
  const rows=d.groups[source].rows.slice();
  return (name,a,b,...pivot)=>{
    const pick=typeof a==='function'?a:(_,i)=>i>=a&&i<=b;
    const selected=new Set(rows.filter(pick));return d.take(name,source,r=>selected.has(r),...pivot);
  }
}
function player(d,key,source='set'){
  const head=d.groups[source].rows.findIndex(r=>r[14]==='3815b.dat');
  const v=d.groups[source].rows[head];
  return d.take(key,source,(r,j)=>j>=head+3&&j<head+10,v[2]/20,-v[3]/8,v[4]/20);
}
// Place the original operator beside the counter with both feet on the floor.
function beside(d,key,x,yaw){
  const original=d.groups.set.rows.find(r=>r[14]==='3815b.dat'),sx=original[2]/20;
  player(d,key);
  const n=key+' feet',first=d.groups.set.rows.findIndex(r=>r===original);
  d.take(n,'set',(r,i)=>i>=first&&i<first+3,sx,0,original[4]/20);
  d.groups[key].parent=n;d.pose(n,x-sx,0,0,yaw);
}
function stop(d,yes,ok,no){if(yes)d.win(ok);else d.fail(no)}
machine(21,'Across the wire',d=>{
  const {pose:q,light}=d,wire=split(d,'Wire');
  d.view=[-4,17];d.focus=[0,16,0,19,15];
  wire('walker',3,13,2,14.5,-1.55);
  d.take('beacon','Circus spires',r=>r[2]===120&&r[4]===0&&r[3]<=-168);
  let x=-4.1,v=0,step=-4,hold=0,end=-1;
  q('walker',x-2);
  return {hint:'Walk the wire to the glowing tower. Hold steady.',input:'drag',
    tick(t,u,fire,on,dt){
      if(on&&end<0){
        const target=clamp(7*u,-4.1,4.1);
        v=clamp(v+dt*((target-x)*17-v*6),-3.6,3.6);
        x=clamp(x+dt*v,-4.1,4.1);
        if(round(x)!==step){step=round(x);d.hit(x,1,.35)}
        hold=x>3.7&&abs(v)<.6?hold+dt:0;
        if(hold>.38){end=t;d.hit(x,2,1)}
      }
      let f=end<0?0:clamp((t-end)/.65),speed=clamp(abs(v)/3);
      q('walker',x-2,speed*.48*abs(sin(PI*x)),0,0,-v*1.5,5*speed*sin(PI*x)+23*sin(PI*f));
      light('beacon',.44+.28*cos(5*t));light('walker',.65*sin(f*PI));
      if(f===1)d.win('A bow above the clouds.');
    },auto:t=>[-.65+1.3*ease((t-.4)/2.5),false]};
});
machine(22,'The camel close-up',d=>{
  const {pose:q,light}=d,puppet=split(d,'Camel puppet'),crew=split(d,'Crew and camera');
  d.view=[0,15];d.focus=[0,15.5,0,20,17];
  puppet('camel',(r,i)=>i===0||i>=25,null,0,13,0);
  crew('camera',1,1,6,13.25,-5);crew('director',5,12,-6,5,-4);
  const pulse=tap(3.35),run=t=>3.25*sin((t-3.35)*(1.58+.18*d.round));
  let shot=-1,mark=0,step;
  return {hint:'Tap the shutter as the rider passes between the pyramids.',input:'tap',
    tick(t,u,fire){
      if(shot<0){mark=run(t);if(fire){shot=t;d.hit(5,3,.42)}}
      const f=shot<0?0:clamp((t-shot)/.7),moving=shot<0?1:0;
      const bounce=abs(sin(mark*PI));
      // Move the curtain with the animal. The scenery rods travel the other way.
      q('Camel puppet',mark*.34,.24*bounce);q('Pyramids on rods',-mark*.66);
      q('camel',mark*.34,.36*bounce,0,0,1.5*sin(mark*PI));q('director',0,0,0,mark*3,-6*sin(f*PI));
      q('camera',0,0,0,Math.atan2(mark*.34-6,5)/rad+50);
      if(step!==round(mark)&&moving){step=round(mark);d.hit(mark,.72,1.2)}
      light('camera',shot<0?0:flash(t-shot));light('camel',shot<0?0:.67*flash(t-shot));
      if(f===1)stop(d,abs(mark)<1.16,'The desert fits in a frame.','The rider was off center.');
    },auto:t=>[0,pulse(t)]};
});
machine(23,'The living specimen',d=>{
  const {pose:q,light}=d,chamber=split(d,'Spore chamber');
  const centers=[-2.5,0,2.5],heights=[14.12,17.12,14.12],goal=[2,0,1][d.round];
  d.view=[0,21];d.focus=[0,12,1.3,16.8,13];d.lanes=three.map(i=>'cap'+i);
  for(const i of three){
    let n=[21,26,30][i];chamber('cap'+i,n,n+2,centers[i],heights[i],6.5);
  }
  d.take('flasks','Specimen flasks and lamp',(r,i)=>i<4);
  d.take('archivist','Specimen record',(r,i)=>i>=14&&i<=20,-1,6,.5);
  const pulse=tap(3.2);let pick=-1,start=0;
  return {hint:'Tap the mushroom that nods twice per beat.',input:'tap',
    tick(t,u,fire){
      if(fire&&pick<0){pick=lane(u);start=t;d.hit(centers[pick],2,.7)}
      const f=pick<0?0:clamp((t-start)/.95),phase=t%1.55;
      for(const i of three){
        const bob=pick<0?sin(PI*clamp(phase/.49))+(i===goal?sin(PI*clamp((phase-.55)/.49)):0):0;
        q('cap'+i,0,bob*.7,0,0,16*bob);light('cap'+i,.38*bob+(pick===i?.5:0));
      }
      if(pick>=0){
        const correct=pick===goal;
        q('archivist',0,0,0,-18*sin(f*PI),-8*sin(f*PI));
        if(correct){q('flasks',0,2.3*sin(f*PI),0,0,-10*sin(f*PI));light('flasks',ease(f*2))}
        if(f===1)stop(d,correct,'Living spores on file.','That cap nodded only once.');
      }
    },auto:t=>[aim(goal),pulse(t)]};
});
machine(24,'Two lines, one beat',d=>{
  const {take,pose:q,light}=d,receiver=split(d,'Receiver and listener');
  d.view=[0,38];d.focus=[0,9,0,18.5,15];
  receiver('listener',8,15,1.6,5,-1);receiver('horn',3,4,-1.5,9,-1);
  for(const s of both)take('lights'+s,'Switchboards',r=>r[2]===s*110&&r[3]===-64);
  take('glass','Amber windows',r=>r[14]==='60581.dat');
  const pulse=tap(3.55);let start=-1,ok=false,previous=[false,false];
  return {hint:'Tap when both banks of lights flash together.',input:'tap',
    tick(t,u,fire){
      let pair=true;
      both.forEach((s,i)=>{
        const beat=cos((t-3.55)*(i?4.85:3.22)*(1+.11*d.round)),lit=beat>.55;
        if(lit&&!previous[i]&&start<0)d.hit(5*s,1.3,.45);
        previous[i]=lit;pair=pair&&lit;
        light('lights'+s,start<0?clamp((beat-.36)*5):ok?.9:0);
        q('lights'+s,0,start<0?.72*clamp((beat-.38)*2.2):0);
      });
      if(fire&&start<0){start=t;ok=pair;d.hit(0,2.5,1)}
      const f=start<0?0:clamp((t-start)/.85);
      q('listener',0,0,0,0,ok?-16*ease(f):3*sin(4*t));q('horn',0,0,0,0,-11*sin(f*PI));
      light('glass',ok?.68*sin(PI*f):0);
      if(f===1)stop(d,ok,'The listener heard both hearts.','Only one line was live.');
    },auto:t=>[0,pulse(t)]};
});
machine(25,'Two witnesses',d=>{
  const {pose:q,light}=d,eyes=split(d,'Witness cameras'),find=split(d,'Contested find');
  d.view=[0,32];d.focus=[0,12,0,18.5,15];
  eyes('west',3,7,-3.5,9.5,-3.3);eyes('east',21,25,3.5,9.5,-3.3);
  find('prize',20,20);find('west hand',8,9,-1.55,7.88,2.64);find('east hand',16,17,1.62,7.88,2.68);
  let pan=-39,hold=0,end=-1;
  return {hint:'Drag right until both cameras point at the gold ball.',input:'drag',
    tick(t,u,fire,on,dt){
      if(end<0&&on)pan+=(clamp(u*68-35,-42,30)-pan)*dt*7;
      const aligned=abs(pan)<7;
      hold=on&&aligned?hold+dt:0;
      if(hold>.52&&end<0){end=t;d.hit(-3.5,2,.45)}
      const f=end<0?0:clamp((t-end)/.85);
      for(const s of both){
        const name=s<0?'west':'east';q(name,0,0,0,-s*pan);
        light(name,aligned?.4+.6*flash(t-end):0);q(name+' hand',0,0,0,0,-s*32*sin(PI*f));
      }
      q('prize',0,3.2*sin(f*PI));light('prize',aligned?.86:.16);
      if(f===1)d.win('Both cameras caught the handoff.');
    },auto:t=>[-.12+.64*ease((t-.35)/2.85),false]};
});
machine(26,'Answer the crew',d=>{
  const {pose:q,light}=d,crew=split(d,'Rowers');
  const seats=[[-6,5],[-6,1],[-6,-3],[-6,-6],[6,5],[6,1],[6,-3]];
  seats.forEach(([x,z],i)=>crew('seat'+i,i*10+3,i*10+9,x,5.38,z));
  d.view=[0,47];d.focus=[0,9,0,21,20];
  const strokes=[[-1,1,-1,1,-1,1,-1],[1,-1,-1,1,1,-1,1],[-1,1,1,-1,1,-1,-1]][d.round];
  let count=0,at=-1,side=0,miss=false,next=.8;
  return {input:'tap',hint:()=>count===7?'All seven pull together.':'Tap the glowing side to row. '+count+' of 7.',
    tick(t,u,fire){
      if(fire&&t-at>.39&&count<7&&!miss){
        side=u<0?-1:1;at=t;miss=side!==strokes[count];
        if(!miss)count++;d.hit(side*5,2.5,2);
      }
      const f=clamp((t-at)/.52),pull=sin(PI*f);
      seats.forEach(([x],i)=>{
        let s=Math.sign(x),waiting=s===strokes[count]&&f>.63;
        const stroke=count===7||s===side?pull:0;
        q('seat'+i,0,0,0,0,s*(stroke*27+(waiting?6*sin(7*t):0)));
        light('seat'+i,waiting?.62+.2*sin(8*t):stroke*.24);
      });
      q('Dragon crest',0,0,0,0,side*pull*2);light('Dragon crest',count===7?f*.68:0);
      if(miss&&f===1)d.fail('The other side called for a stroke.');
      if(count===7&&f===1)d.win('All seven reach shore.');
    },auto:t=>{
      const fire=t>=next&&count<7;if(fire)next+=.71;
      return [(strokes[count]??1)*.65,fire];
    }};
});
machine(27,'Temper the glass',d=>{
  const {pose:q,light}=d,maker=split(d,'Maker and crucible');
  maker('pipe',6,10,-2,9,-2);maker('bowl',11,13);
  for(const s of both)d.take('fire'+s,'Kiln wall',r=>r[2]===s*40&&['43898.dat','4740.dat'].includes(r[14]));
  d.view=[-4,23];d.focus=[0,12,1,17.5,14.5];
  const path=d.round%2?1:-1;
  let x=0,station=0,heat=0,finish=-1;
  return {hint:()=>station===2?'The glass cools on the red bowl.':'Hold the glass ship over the glowing flame. '+floor(100*heat)+'%',input:'drag',
    tick(t,u,fire,on,dt){
      const side=station===0?path:-path;
      if(on&&finish<0)x+=(clamp(u*8,-2.95,3.4)-x)*dt*6;
      if(station<2&&on){
        heat=clamp(heat+dt*(abs(x-2*side)<.78?1.06:-.28));
        if(heat===1){d.hit(x,2.4,1.1);station++;heat=0;if(station===2)finish=t}
      }
      let f=finish<0?0:ease((t-finish)/1.18);
      for(const s of both)light('fire'+s,station<2&&s===side?.82+.16*sin(t*12):.08);
      q('Glass ship',x+(3-x)*f,2*sin(PI*f)-4.46*f,-6*f,0,1.4*sin(4*t)*(1-f));
      q('pipe',0,0,0,-8*x,4*sin(t*5));light('Glass ship',.1+station*.19+heat*.18);light('bowl',.65*f);
      if(f===1){d.hit(3,2,.55);d.win('The hull cooled in one piece.')}
    },auto:t=>[(station===0?path:-path)*.25*ease((t-.4)/.73),false]};
});
machine(28,'The bowl lift',d=>{
  const {pose:q,light}=d,villagers=split(d,'Three villagers'),ropes=split(d,'Water lift and ropes');
  ropes('platform',2,2);ropes('lines',r=>r[14]==='30374.dat');
  const positions=[[-6,-2],[6,3],[6,-4]];
  positions.forEach(([x,z],i)=>villagers('guest'+i,10*i+3,10*i+9,x,21,z));
  d.view=[-11,29];d.focus=[0,14,0,20,17];
  let h=0,v=0,mark=0,end=-1,hold=0;
  return {hint:'Drag right to lift the bowls level with the canyon rim.',input:'drag',
    tick(t,u,fire,on,dt){
      if(on&&end<0){
        v+=((clamp(u)*14-h)*19-6.7*v)*dt;h=clamp(h+dt*v,0,14.2);
        if(mark!==round(h)){mark=round(h);d.hit(0,.8,1.1)}
        hold=abs(h-9)<1.05&&abs(v)<2?hold+dt:0;
        if(hold>.58){end=t;d.hit(0,2,2.6)}
      }
      const f=end<0?0:ease((t-end)/.66);
      const level=h+(9-h)*f;
      q('platform',0,level);q('Six silver bowls',0,level);q('lines',0,.56*level);
      light('Six silver bowls',abs(level-9)<1.05?.5:0);
      positions.forEach(([x],i)=>q('guest'+i,0,0,0,0,-Math.sign(x)*15*f));
      if(f===1)d.win('The villagers can reach the bowls.');
    },auto:t=>[.82*ease((t-.5)/1.7)-.18*ease((t-2.27)/.95),false]};
});
machine(29,'The imp’s penny',d=>{
  const {pose:q,light}=d,stall=split(d,'Bottle and penny');
  stall('bottle',3,3);stall('penny',4,4);stall('seller',8,14,-4,6,-3);stall('buyer',18,24,4,6,-3);
  d.view=[0,18];d.focus=[0,11,-2.3,16.5,13.8];
  const pulse=tap(3.4);let when=-1,x=0,won=false;
  return {input:'tap',hint:'Tap when the flying imp is directly over the green bottle.',
    tick(t,u,fire){
      if(when<0){
        x=4.6*sin((t-3.4)*(1.25+.16*d.round));
        if(fire){when=t;won=abs(x)<1.32;d.hit(x,1.4,.4)}
      }
      const f=when<0?0:clamp((t-when)/1.06),swoop=sin(PI*ease(f*.95)),drop=ease((f-.48)/.52);
      q('Imp',x*(1-ease(f*.55)),(when<0?.7*sin(t*6):0)+6*drop,0,0,-4*x*(1-f));
      q('penny',-1.5*ease(f*2.1),6.4*ease(f*2.1)+5*sin(PI*clamp(2*f))+(won?0:-7.4*drop),won?0:-1.1*drop,720*f);
      if(!won&&f>.48)q('penny',-1.5+1.5*drop,6.4*(1-drop)+.7*sin(PI*drop),-1.15*sin(PI*drop),720*f);
      q('seller',0,0,0,0,-8*swoop);q('buyer',0,0,0,0,8*swoop);
      light('penny',.5);light('bottle',won?drop*.86:0);light('Fairground lamps',won?drop*.68:0);
      if(f===1){d.hit(0,2,.5);stop(d,won,'A penny seals the bottle.','The imp slipped away.')}
    },auto:t=>[0,pulse(t)]};
});
machine(30,'Up the silver thread',d=>{
  const {pose:q,light}=d,line=split(d,'Thread and spider'),chest=split(d,'Memory cassette');
  line('spider',3,3);line('cat',4,4,-3.3,4,-4.7);line('lamp',5,8);
  chest('lid',1,1,0,30.625,4.9);
  d.view=[9,24];d.focus=[0,16,0,18,17];
  let progress=0,last=0,finished=-1;
  // The original silver bars rise eight plates for every 2.4 studs of depth.
  return {hint:'Drag right to climb the thread while the cat looks away.',input:'drag',
    tick(t,u,fire,on,dt){
      const away=cos((t-1.25)*(2.22+.18*d.round))>-.18;
      const turn=ease((cos((t-1.25)*(2.22+.18*d.round))+.45)*1.6);
      q('cat',0,0,0,125*turn);light('lamp',away?.85:0);
      if(on&&finished<0){
        if(u>.2)progress=clamp(progress+dt*(away?.49*clamp(u*1.7):-.26));
        if(last!==floor(progress*9)){last=floor(progress*9);d.hit(0,.7,.22)}
        if(progress>=1){finished=t;d.hit(0,2,1.6)}
      }
      const f=finished<0?0:ease((t-finished)/.83);
      q('spider',.09*sin(progress*42),10.5*progress,3.15*progress,0,4*sin(progress*42));
      q('lid',0,0,0,0,0,-69*f);light('Memory cassette',f*.82);light('Circuit paths',progress*.5);
      if(f===1)d.win('The story chest opened.');
    },auto:t=>[cos((t-1.25)*(2.22+.18*d.round))>.05?.75:0,false]};
});
// Jobs. The operator and all moving cargo come from the unmodified stage steps.
machine(51,'Balance the freight',d=>{
  const {pose:q,light}=d;d.view=[0,15];d.focus=[0,7,-1,15.8,9.6];
  player(d,'porter');
  for(const key of ['bar','prop','fixed'])d.pivot(key,0,6,-2);
  const left=[3,4,2][d.round];
  let x=4.95,a=-11,v=0,hold=0,last=5,done=-1;
  const rotate=(key,dx)=>q(key,dx*cos(a*rad),dx*2.5*sin(a*rad),0,0,a);
  function update(){rotate('bar',0);rotate('fixed',3-left);rotate('prop',x)}
  update();
  return {hint:'Slide the orange load until the beam stays level.',input:'drag',
    tick(t,u,fire,on,dt){
      if(on&&done<0)x+=(clamp(u*7.9,.95,5)-x)*dt*8;
      if(done>=0)x+=(left-x)*dt*12;
      v+=(32*(clamp((left-x)*5,-16,16)-a)-7.2*v)*dt;
      a=clamp(a+v*dt,-17,17);update();
      if(round(x)!==last){last=round(x);d.hit(x,.8,1.7)}
      hold=on&&abs(x-left)<.43&&abs(a)<2.1&&abs(v)<4?hold+dt:0;
      if(hold>.64&&done<0){done=t;d.hit(0,2.4,2)}
      const f=done<0?0:clamp((t-done)/.7);
      light('fixed',.46*f);light('prop',.46*f);
      q('porter',0,0,0,0,4*sin(f*PI),-17*sin(f*PI));
      if(f===1)d.win('Both crates stayed put.');
    },auto:t=>[(4.95-3.85*ease((t-.24)/1.41)+(left-1.1)*ease((t-1.83)/1.25))/7.9,false]};
});
machine(52,'Follow the actor',d=>{
  const {pose:q,light}=d;d.view=[-4,29];d.focus=[0,8,0,18,11];
  const run=t=>4.5*sin(t*(1.25+.17*d.round))+.4*sin(3.4*t);
  const performer=split(d,'runner');
  for(const i of [1,2]){
    const key='leg'+i;performer(key,i,i,0,5,2);d.groups[key].parent='runner';
  }
  player(d,'crew');d.pivot('runner',0,0,2);
  let x=0,time=0,prev=0,done=-1,subject=0;
  return {input:'drag',hint:()=>'Track the red actor with the camera. '+floor(100*clamp(time/3.9))+'%',
    tick(t,u,fire,on,dt){
      if(done<0){
        subject=run(t);
        if(on)x+=(clamp(u*9,-5.4,5.4)-x)*dt*12;
        time=max(0,time+(on&&abs(x-subject)<1.45?dt:-.5*dt));
        if(time>3.9){done=t;d.hit(x,2.4,.6)}
      }
      let f=done<0?0:clamp((t-done)/.64);
      q('runner',subject,(1-f)*.45*abs(sin(12*t)),0,-17*(1-f)*cos(t*1.34));
      for(const i of [1,2])q('leg'+i,0,0,0,0,(i===1?1:-1)*13*sin(12*t)*(1-f));
      q('prop',x+(subject-x)*ease(f));q('crew',0,0,0,-subject*3,0,12*sin(f*PI));
      light('runner',on&&abs(x-subject)<1.45?.33+.54*f:0);
      if(round(x)!==prev){d.hit(x,.67,.62);prev=round(x)}
      if(f===1)d.win('A clean take.');
    },auto:t=>[run(t+.068)/9,false]};
});
machine(53,'Approve the print',d=>{
  const {pose:q,light}=d;d.view=[0,20];d.focus=[0,11,-1,18.5,11.5];
  beside(d,'printer',7,43);
  // The reference keeps its printed discs. Move the three proofs between slots.
  const order=[[1,2,0],[2,0,1],[0,1,2]][d.round],goal=order.indexOf(0);
  let pick=-1,start=0;const pulse=tap(3.15);
  function place(t){
    const f=pick<0?0:clamp((t-start)/.92);
    for(const i of three){
      let n=order[i],selected=i===pick;
      q('p'+n,4*(i-n),selected?3.1*sin(PI*f):0,selected?-1.18*ease(f):0,0,
        selected&&pick!==goal?18*sin(f*PI):0);
      light('p'+n,selected?.49:0);
    }
    light('p3',pick<0?.23+.12*cos(4*t):pick===goal?.59:0);
    q('printer',0,0,0,0,pick===goal?8*sin(PI*f):0,-8*sin(PI*f));
    return f;
  }
  d.lanes=order.map(i=>'p'+i);place(0);
  return {input:'tap',hint:'Tap the lower print with the same three colors in order.',
    tick(t,u,fire){
      if(fire&&pick<0){pick=lane(u);start=t;d.hit((pick-1)*4,1.8,.7)}
      if(place(t)===1){d.hit((pick-1)*4,2,1);stop(d,pick===goal,'The press is ready.','The color order changed.')}
    },auto:t=>[aim(goal),pulse(t)]};
});
machine(54,'Find the live line',d=>{
  const {pose:q,light}=d;d.view=[0,20];d.focus=[0,11,-1,18.5,11.5];
  d.lanes=['p0','p1','p2'];beside(d,'operator',-7,-38);
  const master=[1,2,0][d.round],pulse=tap(4.06);
  let pick=-1,start=0,last=false;
  return {input:'tap',hint:'Tap the lower lamp that flashes with the top lamp.',
    tick(t,u,fire){
      if(fire&&pick<0){pick=lane(u);start=t;d.hit(4*(pick-1),1.7,.55)}
      const f=pick<0?0:clamp((t-start)/.88);
      for(let i=0;i<4;i++){
        const phase=i===3||i===master?0:((i-master+3)%3)*2*PI/3;
        const signal=clamp((cos((4.48+.25*d.round)*t+phase)-.2)*3.2);
        let power=pick<0?signal:(i===3||i===pick&&i===master?1:0);
        light('p'+i,1.58*power);
        q('p'+i,0,0,i===pick?.31*sin(PI*f):-.1*power);
        if(i===3&&pick<0){if(!last&&signal>.7)d.hit(0,1,.33);last=signal>.7}
      }
      if(pick>=0)q('operator',0,0,0,0,-(pick-1)*10*sin(f*PI));
      if(f===1)stop(d,pick===master,'A live connection.','The rhythms drift apart.');
    },auto:t=>[aim(master),pulse(t)]};
});
machine(55,'Cue the director',d=>{
  const {pose:q,light}=d;d.view=[4,25];d.focus=[0,7,-1.6,17.8,11];
  d.take('cue','coach',(r,i)=>i>=10,6.5,9.75,-1);
  d.take('lens','cam',r=>r[14]==='30148.dat',-5,13.25,-5);
  d.pivot('coach',7,0,.5);
  const path=t=>3.55*cos((1.36+.15*d.round)*t+.3)+.92;
  let at=-1,director=0,x=-2.5;
  const pulse=tap(3.36);
  function show(t){
    const f=at<0?0:clamp((t-at)/.73);
    q('coach',director-7,at<0?.37*abs(sin(10*t)):0,-3,0,0,-11*sin(f*PI));
    q('cue',x-6.5,-6+2*sin(f*PI),-3.34);
    q('lens',0,0,0,Math.atan2(director+5,2.5)/rad-44);
    light('cue',abs(x-director)<1.15?.68:.2);light('lens',at<0?0:flash(t-at));
    return f;
  }
  director=path(0);show(0);
  return {input:'drag',hint:'Slide the white cue under the orange director. Release to film.',
    tick(t,u,fire,on){
      if(at<0){
        director=path(t);if(on)x=clamp(8.9*u,-3,6);
        if(fire){at=t;d.hit(-5,2.8,.48)}
      }
      if(show(t)===1)stop(d,abs(x-director)<1.15,'The answer looked spontaneous.','The cue arrived off camera.');
    },auto:t=>[path(t)/8.9,pulse(t)]};
});
machine(56,'Pass the microphone',d=>{
  d.view=[0,18];d.focus=[0,8,0,16,10];
  const {pose:q,light}=d,order=[[2,0,1],[0,1,2],[1,2,0]][d.round];
  for(const i of three)d.take('voice'+i,'p'+i,(r,k)=>k>=3,4*(i-1),6,1);
  let record=0,x=0,hold=0,end=-1;
  return {hint:()=>record===3?'Three stories recorded.':'Follow the speaking guest with the mic. '+record+' of 3.',input:'drag',
    tick(t,u,fire,on,dt){
      const who=order[record],f=end<0?0:clamp((t-end)/.68);
      for(const i of three){
        const speaking=i===who,emphasis=sin(t*8.5);
        q('voice'+i,0,0,0,speaking?9*emphasis:0,speaking?7*emphasis:0,
          speaking?-8-6*sin(13*t):-12*sin(PI*f));
        light('voice'+i,speaking?.48+.25*sin(t*12):0);
      }
      if(on&&end<0)x+=(clamp(u*8,-5,5)-x)*dt*9;
      q('prop',x,2.4*clamp(hold)-f*1.75,0,0,0,-8*clamp(hold));
      if(on&&end<0){
        hold=abs(x-4*(who-1))<1.39?hold+dt:max(0,hold-dt*2.6);
        if(hold>1.1){d.hit(x,1.8,.6);hold=0;if(++record===3)end=t}
      }
      if(f===1)d.win('All three stories recorded.');
    },auto:t=>[((order[record]??1)-1)/2,false]};
});
machine(57,'Strike the test piece',d=>{
  const {pose:q,light}=d;
  d.view=[-3,19];d.focus=[0,14,-1.3,16,15];
  const target=d.round===1?3:-3;
  d.take('rim','p0',r=>r[14]==='4032a.dat');
  d.pivot('p0',-3,7,-2);d.pivot('p1',3,7,-2);
  player(d,'potter');
  let x=0,start=-1,which=0,struck=false;
  const pulse=tap(3.2);
  function place(t){
    const age=start<0?0:t-start,down=clamp((age-.12)/.26),shock=clamp((age-.38)/.73);
    const fall=which===target?6:which===0?4:2,side=target/3;
    q('prop',x,2-down*down*fall+7*ease(shock));
    if(!struck&&start>=0&&down===1){struck=true;d.hit(x,4.4,2.7)}
    const broke=struck&&which===target?shock:0;
    q('p0',target+3+side*.4*broke,1.8*sin(PI*broke),0,0,-side*13*sin(PI*broke));
    q('rim',target+3-side*1.3*ease(broke),5*sin(PI*broke)-3*ease(broke),-1.9*ease(broke),0,360*side*broke);
    q('p1',-target-3,0,0,0,which===-target?side*8*sin(PI*shock):0);
    q('potter',0,0,0,-x*5,0,-14*sin(PI*shock));
    for(let i=0;i<6;i++)q('a'+i,0,which===0?.09*i*sin(PI*shock):0);
    light('rim',.54*broke);
    return shock;
  }
  place(0);
  return {hint:'Drag the hammer to the round pot without gold. Release.',input:'drag',
    tick(t,u,fire,on,dt){
      if(start<0){
        if(on)x=clamp(8*u,-3.45,3.45);
        if(fire){start=t;which=round(x/3)*3}
      }else x+=(which-x)*dt*22;
      if(place(t)===1)stop(d,which===target,'The finished vase survived.',which===0?'That was the stack of chips.':'The gold rim cracked.');
    },auto:t=>[target/8*ease((t-.47)/2.18),pulse(t)]};
});
machine(58,'Share the water',d=>{
  const {pose:q,light}=d;d.view=[0,13];d.focus=[0,12.5,0,16,14.5];
  d.take('lever','prop',(r,i)=>i>=2,0,6,0);
  // Each stand becomes a measuring post. Repurpose its cap as the signal.
  const goal=[2,6,3][d.round],blocks=[[],[]],posts=[];
  const gardeners=split(d,'set');
  for(const s of both){
    gardeners('gardener'+s,r=>s*r[2]>0&&r.original>=33);
    q('gardener'+s,2.5*s);
  }
  d.focus=[0,10.5,0,19,13.5];
  for(const i of [0,1]){
    const s=2*i-1,n=i?8-goal:goal;
    d.take('mark'+i,'stand'+i,r=>r[14]==='4032a.dat');
    q('mark'+i,2.5*s,3*n+1-16,.5);light('mark'+i,3.3);
    for(let j=0;j<4;j++){
      const name='pole'+i+j;
      d.take(name,'stand'+i,r=>r[14]==='3062b.dat'&&r[3]===-8*(6+3*j));
      posts.push({name,x:3*s,y:6+3*j});
      const key='w'+i+j;
      blocks[i].push({name:key,x:3*s,y:6+3*j});q(key,0,-3);
    }
    q('stand'+i,2*s);
  }
  for(const i of [0,1]){
    const n=i?8-goal:goal,s=2*i-1;
    for(let j=0;j<n;j++){
      const post=posts.shift(),foot=j===0;
      q(post.name,s*(foot?4.5:5.5)-post.x,(foot?6:3*j+3)-post.y,foot?-1.6:-.6);
    }
  }
  let flight=null,next=1.62,end=-1;
  return {input:'tap',hint:'Tap to move water to that side. Match both lit marks.',
    tick(t,u,fire,on,dt){
      if(fire&&!flight&&end<0){
        const to=u<0?0:1,from=1-to;
        if(blocks[from].length&&blocks[to].length<7){
          const block=blocks[from].pop();
          const source=blocks[from].length*3+3,dest=blocks[to].length*3+3;
          flight={start:t,block,from,to,source,dest};d.hit(from*6-3,1.3,.89);
        }
      }
      if(flight){
        const {start,block,from,to,source,dest}=flight,s=clamp((t-start)/.85);
        const top=max(20,source+3.5,dest+3.5);
        const x=6*from-3+6*(to-from)*ease((s-.24)/.5);
        const h=source+(top-source)*ease(s/.25)+(dest-top)*ease((s-.74)/.26);
        q(block.name,x-block.x,h-block.y,-.5*sin(PI*s));
        q('lever',0,0,0,0,(from-to)*20*sin(PI*s));light(block.name,.42*sin(PI*s));
        if(s===1){
          d.hit(x,2.5,1.4);blocks[to].push(block);flight=null;
          if(blocks[0].length===goal)end=t;
        }
      }
      if(end>=0){
        let f=clamp((t-end)/.9);
        for(const i of [0,1]){
          light('mark'+i,3.3+ease(f));
          for(const brick of blocks[i])light(brick.name,.52*sin(f*PI));
        }
        if(f===1)d.win('Both gardens have water.');
      }
    },auto:t=>{let fire=t>=next&&!flight&&end<0;if(fire)next+=1.02;return [goal<4?.62:-.62,fire]}};
});
machine(59,'A penny less',d=>{
  const {pose:q,light}=d;d.view=[0,22];d.focus=[0,9,-2,15.9,10.5];
  d.take('bottle','set',(r,i)=>i>=163);player(d,'merchant');
  const value=[3,4,2][d.round],goal=value-2;
  d.lanes=['p0','p1','p2'];
  // The merchant counts the asking price by tapping the bottle on the counter.
  const period=.62*value+1.25,pulse=tap(3.78);
  let last=-1,pick=-1,start=0;
  return {hint:'Count the bottle hops. Tap one fewer coin.',input:'tap',
    tick(t,u,fire){
      const beat=(t%period-.33)/.62,n=floor(beat);
      if(fire&&pick<0){pick=lane(u);start=t;d.hit(4*(pick-1),1.3,.65)}
      if(pick<0){
        let hop=n>=0&&n<value?sin(PI*clamp((beat-n)/.77)):0;
        q('bottle',0,4*hop);light('bottle',.88*hop);
        if(n!==last&&n>=0&&n<value)d.hit(0,1.5,.45);
        last=n;
      }else{
        const f=clamp((t-start)/1.06),buy=pick===goal;
        const arc=sin(PI*f),travel=buy?ease(f):0;
        const bend=buy?(pick===1?1:0)*arc:0;
        q('bottle',(pick-1)*4*travel+bend,(buy?8:1.6)*arc,-2*travel,0,buy?0:14*sin(4*PI*f));
        q('p'+pick,(1-pick)*4*travel-bend,(buy?2:4)*arc,2*travel);
        light('p'+pick,.45);light('bottle',buy?f*.46:0);
        q('merchant',0,0,0,0,(pick-1)*8*sin(PI*f),-13*sin(PI*f));
        if(f===1)stop(d,buy,'A penny left for the next sale.','Count one down from the hops.');
      }
    },auto:t=>[aim(goal),pulse(t)]};
});
machine(60,'Play the tape back',d=>{
  const {pose:q,light}=d;d.view=[-1,16];d.focus=[0,10,0,18.2,11.6];
  d.lanes=['p0','p1','p2'];beside(d,'librarian',-7.05,-13);
  const seq=[[2,0,1],[1,2,0,1],[0,1,0,2,1]][d.round],tempo=.7,ready=.74+tempo*seq.length;
  let latest=-1,idx=0,action=-1,pressed=-1,end=-1,error=false;
  return {input:'tap',hint:()=>d.t<ready?'Watch the three buttons on the tape deck.':'Replay the flashes in order. '+idx+' of '+seq.length+'.',
    tick(t,u,fire){
      const p=(t-.45)/tempo,i=floor(p);
      if(i>=0&&i<seq.length&&i!==latest){latest=i;d.hit((seq[i]-1)*4,1.5,.54)}
      if(fire&&t>=ready&&t-action>.19&&end<0){
        action=t;pressed=lane(u);d.hit((pressed-1)*4,1.8,.5);
        if(pressed!==seq[idx]){error=true;end=t}
        else if(++idx===seq.length)end=t;
      }
      const f=end<0?0:clamp((t-end)/1.05);
      for(const k of three){
        const signal=seq[i]===k?sin(PI*clamp((p-i)/.75)):0;
        const manual=pressed===k?sin(PI*clamp((t-action)/.39)):0;
        const power=max(signal,manual);
        q('p'+k,0,0,-.42*power);light('p'+k,1.65*power);
      }
      if(!error){
        q('prop',0,4*ease(2*f),-2.7*ease((f-.5)*2));
        light('prop',f*.43);q('librarian',0,0,0,0,-12*ease(f));
      }else q('prop',.29*sin(PI*f*6)*(1-f));
      if(f===1)stop(d,!error,'The tape unlocked.','That button was out of sequence.');
    },auto:t=>[aim(seq[idx]??1),t>=ready+.43+idx*.58&&idx<seq.length]};
});
})();
