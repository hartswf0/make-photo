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
function buildOriginal(i,round=0,sound=()=>{}){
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
function advance(d,u,fire,active,extra){
 if(d.finish!==null)return;
 d.tick(d.t,Math.max(-1,Math.min(1,u)),!!fire,!!active,STEP,extra);
 d.t+=STEP;
}
function direct(d){
 const [u,fire,on=true]=d.auto(d.t);
 advance(d,u,fire,on);return [u,fire,on];
}
// Output the build pose. Each moving assembly remains a named section with its own local pivot.
function mpd(a,placement=null){

 const id='scene-'+a.i+'.ldr',header=(f,s)=>['0 FILE '+f,'0 '+s,'0 Name: '+f,'0 Author: SCION / Take Over','0 !LDRAW_ORG Unofficial_Model'];
 const root=header(id,a.name),sub=[];
 let n=0;
 for(const [k,g] of Object.entries(a.groups)){
  if(!g.rows.length||g.transient&&(!placement||!a.fireVisible))continue;
  const [x,h,z]=g.pivot,o=[x*20,-h*8,z*20].map(v=>+v.toFixed(7)),file='m'+(++n)+'-'+k.replace(/[^a-z0-9-]/gi,'-')+'.ldr';
  if(n>1)root.push('0 STEP');
  const xf=placement?placement(k,o):[...o,1,0,0,0,1,0,0,0,1];
  root.push([1,16,...xf,file].join(' '));
  sub.push(...header(file,k));
  let last=-Infinity;
  for(const v of g.rows){
   const row=v.slice(),matrix=placement?.displaced?.(v);if(matrix)row.splice(2,12,...matrix);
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

;// The tactile edition uses the same part instances, camera and connections as
// the timing edition. Actions have a driven DOF plus a free carry vector.
const partsPlay = new Map();
function act(id,build){
 if(partsPlay.has(id))throw Error('Duplicate action '+id);
 partsPlay.set(id,build)
}
const keep=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const easeOut=x=>1-(1-keep(x))**3;
const stepList=s=>Array.isArray(s[0])?s[0]:[s[0]];
function buildMachine(id,round=0,sound,classic=false){
 const d=buildOriginal(id,round,sound);
 if(classic||!partsPlay.has(id))return d;
 const locked=[];
 let ready=0,index=0,p=0,back=null,carry=[0,0,0],held=false,notch=0;
 d.beat=k=>locked[k]===undefined?0:Math.max(0,d.t-locked[k]);
 for(const key in d.poses)delete d.poses[key];
 for(const key in d.lights)delete d.lights[key];
 const action=partsPlay.get(id)(d);
 roundUp(d);
 const crew=company(d);d.cast=crew.cast;d.respond=crew.respond;
 for(const g of Object.values(d.groups))g.pivot??=middle(g.rows);
 const constrain=pinConstraints(d);mishaps(d);
 const steps=action.steps,handles=steps.map(stepList);
 for(const [j,step] of steps.entries()){
  for(const name of [...handles[j],...(step[3]?[step[3]]:[])])if(!d.groups[name]?.rows.length)throw Error(id+' invalid moving piece '+name);
 }
 const current=()=>Math.min(index,steps.length-1);
 // Edits to a frame never change the base LDraw placements.
 function perform(j,value,extra){
   const args=[0,0,0];for(let i=0;i<j;i++)args[i]=1;
   args[j]=value;
   for(const k in d.poses)delete d.poses[k];
   for(const k in d.lights)delete d.lights[k];
   action.draw(d.t,...args);
   if(extra)for(const n of handles[j]){
     const ps=d.poses[n]||[0,0,0,0,0,0];
     d.pose(n,ps[0]+extra[0],ps[1]+extra[1],ps[2]+extra[2],...ps.slice(3))
   }
 }
 function draw(){
  perform(current(),index===steps.length?1:p,carry);
  d.step=index;d.grip=p;d.held=held;d.available=index<steps.length&&d.t>=ready&&!back;
  crew.act();constrain();
  d.aftermath?.();constrain();
  if(d.trouble){d.available=false;return}
  if(index>=steps.length)return;
  const flash=.12+.41*(.5+.5*Math.cos(5*d.t));
  for(const k of handles[index])d.light(k,Math.max(d.lights[k]||0,held?.3:flash));
  let target=steps[index][3];
  if(target&&held)d.light(target,Math.max(d.lights[target]||0,p>.77?.49:.27))
 }
 function preview(j,val){
  const saved={...d.poses},glow={...d.lights},ice=d.thaw;
  perform(j,val);const poses={...d.poses};
  for(const k in d.poses)delete d.poses[k];
  for(const k in d.lights)delete d.lights[k];
  Object.assign(d.poses,saved);Object.assign(d.lights,glow);d.thaw=ice;
  return poses
 }
 function tick(t,u,fire,active,dt,extra){
   if(d.trouble){
    held=false;p=0;carry=[0,0,0];back=null;draw();return
   }
   if(index===steps.length){
    draw();
    if(d.beat(index-1)>1.38)d.win(action.win);
    return
   }
   const [k,hint,cue,target,kind]=steps[index],handle=handles[index][0];
   const x=()=>d.groups[handle].pivot[0]+(d.poses[handle]?.[0]||0);
   if(back){
    const w=1-easeOut((t-back.t)/.32);
    p=back.p*w;carry=back.v.map(q=>q*w);
    if(w<=0)back=null
   }else if(t>=ready&&(active||held)){
    if(active&&!held){held=true;notch=0;d.hit(x(),.59,.83,0,'pin')}
    if(held){
     if(active){p=keep(u);carry=kind===true&&extra?extra:[0,0,0]}
     let next=Math.floor(p*(kind==='spin'?7:4));
     if(next!==notch){
      if(!fire)d.hit(x(),.25+.06*next,1.1,3,kind==='spin'?'pin':kind===true?'brush':'rub');
      notch=next
     }
     if(fire||!active){
      const offset=Math.hypot(carry[0],carry[1]*.4,carry[2]);
      if(fire&&p>=.76&&offset<1.32){
        const j=index;held=false;p=1;carry=[0,0,0];
        perform(j,1);locked[j]=t;index++;
        d.hit(x(),index===steps.length?3.35:2.55,kind==='spin'?1.5:1,1,cue);
        ready=t+.38;p=0
      }else{
        held=false;back={p,v:carry,t};d.hit(x(),.86,1.6,2,'rub')
      }
     }
    }
   }
   draw()
 }
 Object.assign(d,{hands:true,steps,handles,preview,input:'grip',tick,
  hint:()=>d.trouble?d.accident.fix:index===steps.length?action.win:steps[index][1],
  auto:t=>{
   let age=t-ready-.48;
   if(index>=steps.length||age<0)return [0,false,false];
   let w=keep(age/(1.16-round*.09));
   return [w*w*(3-2*w),w===1,true]
  }
 });
 draw();return d
}

;// The two acts in each shot share a prop, a witness or a mechanical coupling.
;(()=>{
const {sin,cos,min,max,PI,abs}=Math,cap=u=>max(0,min(1,u)),ease=u=>(u=cap(u),u*u*(3-2*u));
const arc=u=>sin(PI*cap(u)),bell=(age,delay=0,width=.55)=>arc((age-delay)/width);
// Separate attacks, pauses and recoveries. A chorus answers just off the beat.
function cue(t,offset,width=.5,period=4.65){
 const u=(t+period-offset)%period/width;
 return u>=0&&u<1?sin(PI*u)**2:0
}
function twice(t,offset=0,width=.48,period=4.65){
 return cue(t,offset,width,period)+.76*cue(t,offset+width*1.13,width*.78,period)
}
const idx=(a,b=a)=>(_,i)=>i>=a&&i<=b;
function child(d,key,from,choose,...pivot){
 const g=d.take(key,from,choose,...pivot);g.parent=from;
}
function head(d,from,accessory=5){
 const k=from+' gaze',r=d.groups[from].rows[4];
 child(d,k,from,idx(4,accessory),r[2]/20,-r[3]/8,r[4]/20);
 return k
}
function hand(d,from,key,first){
 const r=d.groups[from].rows[first];
 child(d,key,from,idx(first,first+1),r[2]/20,-r[3]/8,r[4]/20);
}

// Rotate about the first LDraw basis vector at the actual joint.
// The shoulder pins on a minifigure slope, even when the hips are square.
function hinge(d,key,degrees){
 const m=d.groups[key].rows[0],x=m[5],y=-m[8],z=-m[11],a=degrees*PI/180,c=cos(a),v=sin(a),u=1-c;
 const p=max(-1,min(1,x*v-y*z*u)),gimbal=abs(p)>.9999999;
 const yaw=gimbal?Math.atan2(z*x*u-y*v,c+x*x*u):-Math.atan2(x*z*u+y*v,c+z*z*u);
 const roll=gimbal?0:Math.atan2(x*y*u+z*v,c+y*y*u);
 d.pose(key,0,0,0,yaw*180/PI,roll*180/PI,Math.asin(p)*180/PI)
}

// Both pearls stay parented to the shoulders. The arm is stationary until
// the ball is seated between the two red teeth, then lifts the whole grip.
act(1,d=>{
 const {pose:q,light:l}=d,s=d.round===1?-1:1;
 d.view=[-s*7,30];d.focus=[0,11.6,-.8,15.5,14];
 for(const j of [-1,1]){
  hand(d,'diver'+j,'wave'+j,j>0?7:9);
  child(d,'mask'+j,'diver'+j,(_,i)=>i===5||i===6||i===9,5*j,12.5,-1.8);
  d.groups['eye'+j].parent='King crab'
 }
 d.groups.crown.parent='King crab';
 for(let k=5;k>=0;k--){
  const limb=17+2*k,r=d.groups['King crab'].rows[limb];
  child(d,'paddle'+k,'King crab',idx(limb,limb+1),r[2]/20,-r[3]/8,r[4]/20)
 }
 d.take('pedestal','King crab',idx(0,2));
 d.pivot('King crab',0,9,2);
 return {steps:[
  ['pearl','Lift the pearl into the open claw.','claw','inside'+s,true],
  ['otherPearl','Feed the other claw.','crown','inside'+(-s),true]
 ],win:'Two pearls for the king!',draw(t,a,b){
   const h=cap((d.beat(1)-.22)/.62),tip=arc(h);
   const wait=(1-a)+a*(1-b),ask=cue(t,.04,1.25)-cue(t,1.52,1.25);
   const rattle=twice(t,3.25,.33),look=s*(1-a*2+b),nod=bell(d.beat(0),0,.46);
   q('King crab',0,0,0,look*9*wait+4*ask,-4*look*wait+4*nod-4*tip,-5*nod);
   q('crown',0,3.85*tip+.9*rattle,0,360*ease(h),16*sin(2*PI*h)+7*ask);
   for(let k=0;k<6;k++){
    const sign=k<3?-1:1,w=twice(t,.15+.16*k,.39,2.64);
    q('paddle'+k,0,0,0,0,sign*(29*w+17*tip+18*nod))
   }
   [s,-s].forEach((j,i)=>{
    const progress=i?b:a,elapsed=d.beat(i),ready=i?a:1;
    const close=ease((progress-.84)/.16),lift=ease((elapsed-.05)/.52),kick=bell(elapsed,.36,.39);
    const snap=twice(t,i?1.48:.06,.43),offer=cue(t,.42+i*1.66,1.45);
    const open=ready*51+(1-ready)*(34+9*sin(t*4.2))-snap*(1-progress)*30;
    const cheer=bell(elapsed,.15),hop=bell(d.beat(1),.5+i*.11,.42);
    q('links'+j,0,0,0,90);
    q(i?'otherPearl':'pearl',(1.575*j-(.5+3*j))*progress,10.125*progress,.9*progress);
    q('arm'+j,0,0,0,-j*(26*lift+5*kick+4*offer*lift),0,-36*lift-7*kick-8*hop+5*offer*lift);
    q('inside'+j,0,0,0,j*(open+(17-open)*close));
    q('outside'+j,0,0,0,-j*(open+(22.4-open)*close));
    q('eye'+j,0,1.45*tip+.58*offer,0,-31*look+12*ask,0,31*(1-progress)*ready-16*tip-18*nod);
    q('diver'+j,.72*j,2.4*cheer+1.65*hop+1.05*snap,-2.67,-j*(14*cheer+23*offer-9*snap),j*(6*cheer+7*offer));
    q('mask'+j,0,0,0,j*(32*offer-23*snap),0,-16*offer+19*progress-13*cheer);
    hinge(d,'wave'+j,-9*sin(3*t)-57*cheer-46*hop-54*offer-22*snap);
    l('inside'+j,.18*progress);
   })
 }}
});

act(2,d=>{
 const {pose:q,light:l}=d,side=d.round===1?-1:1,left='Ice seats and the third explorer';
 d.view=[10*side,35];d.focus=[0,9,.2,16.6,15];
 child(d,'left hood',left,idx(5,6),-4,12.375,-1);
 child(d,'right hood','right',idx(5,6),4,12.375,-1);
 hand(d,left,'warm left',7);hand(d,'right','warm right',5);
 hand(d,'right','freed',5);
 for(let i=3;i>0;i--)child(d,'wick'+i,'Flare',idx(i));
 return {steps:[
  ['Flare','Bring the flare between the two guides.','embers','frozen',true],
  ['frozen','Pull the explorer out of the ice.','crunch','Flare',true]
 ],win:'Three warm hands by the fire.',draw(t,a,b){
   const hot=ease((a-.25)/.75),shake=bell(d.beat(0),0,.74),joy=bell(d.beat(1),.08,.53);
   q('Flare',-side*4.8*(1-a),.65*arc(a),-2.65*(1-a));
   for(let i=1;i<=3;i++){
    const pulse=sin(t*13+i*2.3);
    q('wick'+i,0,.18*pulse,0,pulse*17,6*pulse);
    l('wick'+i,.25+.42*hot+.18*pulse)
   }
   d.thaw=hot;
   q('frozen',side*2.5*(1-b)+.09*shake*sin(41*t),2*arc(b)+2.25*joy,1.9-4.5*b,-side*(20*(1-b)+14*joy),6*shake*sin(t*32),6*b-14*joy);
   const shiver=(1-hot)*sin(22*t)*(cue(t,0,1.5)+cue(t,2.4,.8)),call=twice(t,1.2,.51);
   q('left hood',0,0,0,-23*sin(t*2.5)-27*b,0,11*joy+9*shiver-18*call);
   q('right hood',0,0,0,24*sin(t*2.5-.8)+23*b,0,14*bell(d.beat(1),.21)+21*call);
   hinge(d,'warm left',-25-15*shiver-39*hot+25*joy-29*call);
   hinge(d,'warm right',-31+18*shiver-31*hot-40*joy-26*twice(t,2.43));
   hinge(d,'freed',-66*b+18*shake-24*joy);
   l('Glacier arch',.32*shake)
 }}
});

act(3,d=>{
 const {pose:q,light:l,take}=d;
 take('smith','Boiler and machinist',idx(16,25),-1.5,0,3);
 hand(d,'smith','beckon',8);const gaze=head(d,'smith');
 for(const i of [5,3]){
  const r=d.groups.head.rows[i];
  child(d,'ear'+i,'head',idx(i),r[2]/20,-r[3]/8,r[4]/20)
 }
 for(const n of ['head','nearGear','farGear'])d.groups[n].parent='Brass witness';
 d.pivot('Brass witness',-4.24,0,-1.16);
 d.view=[13,22];d.focus=[0,13,-.2,16.7,16];
 return {steps:[
  ['valve','Fit the loose gear to the boiler.','latch','fire',true],
  ['valve','Wind the gear to wake the dog.','steam',null,'spin']
 ],win:'The brass dog howls.',draw(t,a,b){
   const seat=bell(d.beat(0)),howl=bell(d.beat(1),0,.62),wag=bell(d.beat(1),.42);
   const teeth=122*b+16*howl;
   const sleep=cue(t,.21,2.6)*(1-a),twitch=twice(t,2.73,.33),wake=cue(t,.2,1.46)*a;
   q('Brass witness',0,1.12*wag,0,-8*wag,8*howl+2*sleep+2*seat);
   q('ear3',0,0,0,0,-34*twitch+18*seat,-18*howl);
   q('ear5',0,0,0,0,32*twice(t,3.04,.33)-27*seat,18*howl);
   q('valve',0,-11*(1-a),-10.4+4.1*a,0,teeth);
   for(const j of [-1,1])q('wheel'+j,0,0,0,0,-3*teeth);
   q('nearGear',0,0,0,0,2*teeth);q('farGear',0,0,0,0,2*teeth);
   q('head',0,0,0,13*sin(4*t)*(1-b)-19*wag+24*twitch,-24+4*cos(t*2)+53*b+11*howl-19*wag-8*sleep+12*wake+10*seat,-13*seat+11*sleep);
   q(gaze,0,0,0,-30*a+43*b+28*sleep-15*twitch,0,17*sleep-18*howl);
   hinge(d,'beckon',-24*a-43*howl-24*seat-47*sleep-37*twitch);
   q('smith',-3.65,1.8*howl,0,-8*a+10*b-19*sleep,5*seat+8*sleep);
   l('eyes',.2*a+.68*b+.24*howl);l('fire',.14+.82*b+.3*seat)
 }}
});

act(4,d=>{
 const {pose:q,light:l}=d;
 child(d,'plume','king',idx(10));d.groups.plume.parent='king gaze';
 hand(d,'king','shield',8);
 hand(d,'king','royal greeting',6);
 for(const i of [2,1])child(d,'stride'+i,'king',idx(i),-4,4.5,-3);
 // The shoulders and feet have left the parent. The face is now its third row.
 child(d,'king gaze','king',idx(2,3),-4,13,-3);
 const gaze='king gaze',theta=47+2*d.round,length=8*cos(PI/15),x=3.25-length*cos(theta*PI/180),z=length*sin(theta*PI/180)-1;
 d.view=[-7,28];d.focus=[0,12,.7,18.4,15];
 return {steps:[
  [['mirror','light ray'],'Slide the mirror left to light the sun.','glass','gold sun'],
  ['gold sun','Turn the sun to raise the gold gate.','gears','Gold frame','spin']
 ],win:'Daylight in the temple.',draw(t,a,b){
   const flash=bell(d.beat(0),0,.5),end=ease(d.beat(1)/.87),lift=bell(d.beat(1),0,.42);
   for(const n of ['mirror','light ray'])q(n,2.65-3.4*a,0,0,theta-36-35*(1-a));
   q('gold sun',x+1,-6.96,z+.7-6,0,-140*b);
   q('Gold frame',0,9*b+.58*lift);
   const shade=cue(t,.05,1.6)*(1-a),summon=twice(t,2.2,.67),march=sin(3*PI*end);
   q('king',2.15*end,1.1*abs(march),4.8*end,20*shade+18*a-150*end,-6*shade);
   q(gaze,0,0,0,-26*a+38*b-29*summon,0,-15*flash-13*shade);
   hinge(d,'shield',-71*shade-66*flash+23*march);
   hinge(d,'royal greeting',-35*a-39*lift-28*summon-22*march);
   hinge(d,'stride1',28*march);hinge(d,'stride2',-28*march);
   q('plume',0,0,0,0,14*flash+10*march);
   l('gold sun',.6*flash+.33*b);l('light ray',.22+.47*a);l('Jungle temple',.3*b)
 }}
});

act(5,d=>{
 const {pose:q,light:l,round:r}=d,target=[3,1,4][r],mark='sweet'+target;
 const x=[-1.5,-1.5,-.5,.5,1.5,2.5][target],z=2*target-6.5;
 const gaze=head(d,'Inspector');
 hand(d,'Inspector','deduction',6);
 d.view=[-7,46];d.focus=[0,8.5,0,18.4,18.8];
 d.take('arch','Sugar gate',idx(32,33));
 return {steps:[
  [['lens','Inspector'],'Move the magnifier over the pink sweet.','pop',mark],
  [mark,'Put the sweet on top of the arch.','glass','arch',true]
 ],win:'A sugar crown for the gate.',draw(t,a,b){
   const yaw=-85,roll=-33,offset=-29.5/20*(.473149*cos(roll*PI/180)-.877513*sin(roll*PI/180));
   const retreat=ease((d.beat(0)-.19)/.52),hop=abs(sin(PI*4*a))*.68;
   const dx=x+2.53039-cos(yaw*PI/180)*offset-sin(yaw*PI/180)*.1152-3.35*(1-a)-1.49*retreat;
   const dz=z+2.63157+sin(yaw*PI/180)*offset-cos(yaw*PI/180)*.1152+(target<3?4:-3.6)*(1-a);
   q('Inspector',dx,hop,dz,yaw);q('lens',dx,hop,dz,yaw,roll+23*retreat);
   const study=twice(t,.34,.51),found=bell(d.beat(0),0,.54);
   q(gaze,0,0,0,19*study-17*cue(t,2.1,1.27)+28*b,0,15*retreat-16*found-14*b);
   hinge(d,'deduction',-34*study-62*found-74*b);
   q(mark,-x*b,22*b,(6.5-z)*b,200*b);
   for(let j=0;j<6;j++)if(j!==target)q('sweet'+j,0,2.3*bell(d.beat(1),j*.09,.44)+1.25*cue(t,2+j*.17,.42)*(1-a));
   l('arch',b*.51);l(mark,.19+.1*cos(6*t))
 }}
});

act(6,d=>{
 const {pose:q,light:l}=d,driver='Racer and courier',flowers='Sleeping machine';
 d.view=[6,33];d.focus=[0,8,-.8,18,15];
 child(d,'snout','dog',idx(3,5),-.13,3,-4.34);
 d.groups.eyes.parent='snout';
 hand(d,driver,'reach',8);
 child(d,'visor',driver,(_,i)=>i===4||i===5||i===8,4,12,1.8);
 return {steps:[
  [flowers,'Give the sleeping dog a sniff of flowers.','brush','eyes',true],
  ['bike','Roll the bike right to the courier.','tread',driver]
 ],win:'The dog races ahead!',draw(t,a,b){
   const sniff=bell(d.beat(0),.04,.69),jump=bell(d.beat(1)),dart=ease(d.beat(1)/.79);
   q(flowers,9.55*a+3.15*dart,2*a+4*arc(a)+3.3*jump,.26*a,0,18*sniff*sin(19*t));
   const dream=cue(t,.14,1.95)*(1-a),scratch=twice(t,2.5,.38)*(1-b);
   q('dog',3.15*dart,.55*sniff+3.3*jump,0,5*sniff*sin(17*t)+9*scratch,5*sniff+9*jump);
   q('snout',0,0,0,8*scratch,9*dream-5*(1-a)+8*sniff*sin(21*t)+15*jump+6*a);
   l('eyes',.16+.57*a+.3*sin(18*t)*sniff);
   q('bike',-1.4+5.3*b,.85*bell(d.beat(1),0,.22),-3.65,0,3*jump);
   q('visor',0,0,0,7*sin(t*2.4)-27*a+24*b,0,12*sniff-12*jump);
   q(driver,1.27,1.4*jump,0,-16*dream,6*scratch);
   hinge(d,'reach',-42*dream-39*b-29*scratch)
 }}
});

act(7,d=>{
 const {pose:q,light:l,take}=d,band='Missing guest';
 take('barkeep',band,idx(12,21),5,1,3);
 take('player',band,idx(2,11),-4.8,1,-1.45);
 hand(d,'player','play',6);hand(d,'singer','belt',8);
 child(d,'hat','cowboy',idx(5));
 const listen=head(d,'guest'),gaze=head(d,'barkeep');
 child(d,'sit','guest',idx(1,2),0,3.5,3);
 d.view=[1,41];d.focus=[0,10,-.5,17.5,15.6];
 return {steps:[
  ['guest','Lift the guest onto the white seat.','land',band,true],
  ['singer','Bring the singer left to the piano.','crown','player']
 ],win:'One more for the road!',draw(t,a,b){
   const sing=bell(d.beat(1)),tune=.31+a*(.2+.49*b),sway=tune*sin(t*11),hush=cue(t,1.46,.97)*(1-a);
   const stomp=twice(t,.07,.38,2.35),tip=cue(t,3.25,1);
   q('guest',-.13+1.63*a,3*a+2.5*arc(a)+.48*sing,.86-5.86*a,20*a,-3*sing);
   hinge(d,'sit',-90*a);
   q(listen,0,0,0,-27*a+57*b,0,11*sway);
   q('singer',-7.7*b,abs(sin(6*PI*b))*.96+1.8*sing,-.9*b,31*b,6*sway,-18*sing);
   hinge(d,'belt',-73*b-21*sway-54*hush-32*stomp*(1-b));
   q('keys',0,-.35*abs(sway));q('player',0,0,0,0,-5*sway);
   hinge(d,'play',17*sway);
   q('cowboy',0,1.2*abs(sway)+1.7*stomp,0,-15*a-26*tip,6*sin(t*3));q('hat',0,4.4*sing+.95*tip,0,360*ease(d.beat(1)/.55),16*sing+22*tip);
   q('barkeep',0,.67*stomp,0,-17*hush,6*tip);
   q(gaze,0,0,0,44*b+8*sin(t*2),0,-9*sway);l('keys',.29*abs(sway))
 }}
});

act(8,d=>{
 const {pose:q,light:l}=d,keeper='One paper wing',ch=d.groups.chick.pivot;
 d.view=[-4,32];d.focus=[0,12,-1.5,17.7,15];
 hand(d,keeper,'release',6);const watch=head(d,keeper);
 child(d,'neck','crane',idx(5,7),-4.93,16.65,-3.5);
 for(const j of [2,1])child(d,'wing'+j,'chick',idx(j),j===1?4.5:5.5,2,-4);
 return {steps:[
  ['crane','Glide the crane right to the chick.','swish','chick',true],
  ['chick','Lift the chick onto the white wing.','puff','crane',true]
 ],win:'A flying lesson for two.',draw(t,a,b){
   const age=d.beat(1),flap=bell(age,0,.69),flight=ease(age/1.26),dip=bell(d.beat(0),0,.58);
   const x=6*a-5.3*flight,h=-5*a+2.9*arc(a)+6*flight+1.9*flap,z=1.5-5.25*arc(a)-a+4*flight;
   q('crane',x,h,z,0,3*cos(4*t)*(1-a)+15*arc(a),7*flap);
   const bob=twice(t,.14,.52),answer=twice(t,1.73,.4,3.5);
   q('neck',0,0,0,16*sin(3*t),20*dip-15*flap+18*bob);
   for(const j of [1,2])q('wing'+j,0,0,0,0,(j===1?-1:1)*(-36*answer-19*flap+11*sin(t*19)*b));
   q('chick',5.5-ch[0]+(x-8.33)*b,1.67-ch[1]+(14+h)*b+1.7*dip,-6-ch[2]+(1.5+z)*b,0,11*dip,7*flap);
   hinge(d,'release',-38*arc(a)-25*b-24*flap-29*bob-23*answer);
   q(watch,0,0,0,25-57*a+56*flight,0,17*dip-16*flight);l('chick',.15+.19*flap)
 }}
});

act(9,d=>{
 const {take,pose:q,light:l}=d,tug='Tow tractor',wheels=['wheel3','wheel4','wheel6','wheel7'];
 for(const n of wheels)d.groups[n].parent=tug;
 take('pilot','sled',idx(11,21),4,5.375,-2);
 child(d,'helmet','pilot',(_,i)=>i===4||i===5||i===10,4,12.375,-2);
 hand(d,'pilot','salute',6);
 d.view=[0,32];d.focus=[0,8,-1.5,20,16];
 return {steps:[
  ['pilot','Set the pilot on the right skid.','land','sled',true],
  [[tug,'sled','pilot'],'Pull the tow tractor left.','tread','west']
 ],win:'Skids clear. Launch!',draw(t,a,b){
   const lock=bell(d.beat(0)),jolt=bell(d.beat(1),0,.31),travel=2.25-4.5*b;
   q(tug,travel);q('sled',travel);
   q('pilot',travel-5.25*(1-a),2.2*(1-a)+2.8*arc(a),-4.6*(1-a),-45*(1-a),11*lock-16*arc(b)+19*jolt);
   const wink=twice(t,.3,.48),scan=cue(t,1.8,1.6);
   q('helmet',0,0,0,-36*scan+25*lock,8*arc(b),-17*wink);
   hinge(d,'salute',-67*wink-47*arc(a)-75*jolt-28*b);
   for(const n of wheels)q(n,0,0,0,0,285*b);
   for(const n of ['east','west']){
    q(n,0,0,0,180*t);l(n,(n==='east'?1-a:a)*(.34+.29*sin(t*8)))
   }
 }}
});

act(10,d=>{
 const {pose:q,light:l,take}=d,air='Sonar operator and cylinders';
 take('starboard',air,idx(7,9));take('port',air,idx(4,6));
 hand(d,'operator','signal',8);const check=head(d,'operator');
 d.view=[0,27];d.focus=[0,11,-1.4,16.5,16];
 return {steps:[
  ['port','Lift the left cell onto the left monitor.','pin','aqua',true],
  ['starboard','Power the right monitor with the other cell.','bubble','red',true]
 ],win:'Two signals. One contact.',draw(t,a,b){
   const age=d.beat(1),ping=bell(d.beat(0)),pulse=bell(age)+bell(age,.55,.47);
   [a,b].forEach((u,i)=>{
    const side=i?'starboard':'port',glow=i?'red':'aqua',s=i?1:-1;
    q(side,0,17*u+2.8*arc(u),4*u);
    q(glow,s*.4*sin(6*t)*u,.44*cos(6*t)*u);l(glow,.08+.7*u+.3*pulse);
    q(side+' knob',0,0,0,0,s*(130*u+9*ping+12*pulse))
   });
   const hear=cue(t,.06,1.47)-cue(t,2.14,1.46),hail=twice(t,1.21,.43);
   q('operator',0,2.8*pulse,0,10-19*b+20*hear,7*hear);q(check,0,0,0,21*a-45*b+23*hear,0,-19*pulse+12*hail);
   hinge(d,'signal',-23*ping-56*b-22*pulse-52*hail*(1-b));
   q('echo',2.8*ease(age),3*pulse);l('echo',.32*b+.56*pulse)
 }}
});


act(31,d=>{
 const {take,pose:q,light:l}=d;
 take('officer','set',idx(171,180),-4.3,0,1.8);
 hand(d,'officer','push',8);hand(d,'guest','receive',6);
 const check=head(d,'officer'),relief=head(d,'guest');
 d.view=[-6,30];d.focus=[0,13,-1.7,16.9,15];
 return {steps:[
  ['s1','Press the red stamp onto the passport.','stamp','seal'],
  ['paper','Slide the passport to the visitor.','brush','guest']
 ],win:'Cleared to cross.',draw(t,a,b){
   const lock=d.beat(0),puff=bell(lock,0,.29),thanks=bell(d.beat(1),.18,.42);
   q('s1',0,8.5*(1-a)+6*max(b,ease((lock-.09)/.39)));
   q('s0',0,2.5+1.1*puff);q('paper',3.15*b,0,.83*b);
   // Inspection, double take, then the visitor starts to answer.
   const sizeUp=cue(t,.03,1.48),plead=twice(t,1.63,.46),wait=cue(t,2.9,1.65);
   q('guest',0,1.18*plead*(1-a),0,-15*b-16*wait,6*thanks+7*plead);
   q('officer',0,1.47*puff,0,-15*sizeUp,6*sizeUp,-4*wait);
   q(relief,0,0,0,-22*sizeUp+25*a-15*b,0,23*thanks+18*plead);
   q(check,0,0,0,-27*sizeUp-14*b,0,14*a-18*b+13*puff+19*wait);
   hinge(d,'receive',-34*b-16*thanks-38*plead);
   hinge(d,'push',-16*a-24*arc(b)+11*b-54*sizeUp-19*wait);l('seal',.48*a+.36*puff)
 }}
});

act(32,d=>{
 const {pose:q,light:l}=d;
 hand(d,'rider','sendoff',6);
 const look=head(d,'rider');
 hand(d,'rider','call out',4);
 for(let i=2;i>=0;i--)for(let j=1;j>=0;j--)child(d,'rim'+(2*i+j),'train',idx(11+13*i+j));
 d.view=[0,29];d.focus=[0,8,-4.6,19,15];
 return {steps:[
  ['bag','Put the red bag on the yellow step.','latch','train',true],
  ['rider','Board next to the bag.','steam','bag',true]
 ],win:'Last train out!',draw(t,a,b){
   const age=d.beat(1),depart=5.5*cap(age/1.46)**2,bump=bell(age,.23,.37),call=bell(d.beat(0));
   q('bag',4.9*(1-a)+.45*a+depart,3.5*a+3*arc(a)+.62*bump,-2.2+3.1*a,0,8*bump);
   q('rider',-3.9+4.92*b+depart,3.5*b+1.9*arc(b),-2.15+3.05*b,82*b,11*bump);
   const whistle=twice(t,.13,.6),check=cue(t,1.7,1.33);
   hinge(d,'sendoff',-72*b+27*sin(15*t)*b-23*call-56*whistle*(1-b));
   hinge(d,'call out',-31*call-64*check*(1-a)-47*arc(b));
   q(look,0,0,0,-28*whistle+21*call+24*bump+24*check,0,17*check-12*bump);
   q('train',depart);
   for(let i=0;i<6;i++)q('rim'+i,0,0,0,0,-depart*114);
   l('stop',.58*(1-b));l('go',.83*b)
 }}
});

act(33,d=>{
 const {round:r,pose:q,light:l}=d,k=[1,0,2][r],key='p'+k;
 const gaze=head(d,'watchmaker');
 hand(d,'watchmaker','pendulum',4);
 d.view=[4,22];d.focus=[.55,8,-2.6,16.8,13.5];
 return {steps:[
  [key,'Lift the loose gear onto its axle.','pin','stand'+(4*k-4),true],
  [key,'Turn the new gear one third of a turn.','gears',null,'spin']
 ],win:'Three gears keeping time.',draw(t,a,b){
   const tick=bell(d.beat(0)),start=bell(d.beat(1),0,.19),tock=bell(d.beat(1),.36,.19),rot=120*b+15*ease(d.beat(1)/.17)+15*ease((d.beat(1)-.36)/.16);
   for(let i=0;i<3;i++){
    const loose=i===k?1-a:0;
    q('p'+i,0,-7.4*loose,-2.9*loose,0,(i===1?-1:1)*(k===1?-rot:rot));
    l('p'+i,.28*(i===1?start:tock))
   }
   const sway=sin(PI*t*1.55),skip=twice(t,2.15,.35,3.87);
   q('watchmaker',4.68,1.6*start+1*tock+.92*skip,0,13+18*sway,14*tick+8*(start-tock)+6*sway);
   hinge(d,'pendulum',-42+31*sway-21*skip-21*tick);
   q(gaze,0,0,0,-27*sway+14*tick,9*start-9*tock,21*(1-a)-13*skip)
 }}
});

act(34,d=>{
 const {pose:q,light:l}=d,sign=d.round===1?-1:1;
 hand(d,'dancer','left',8);hand(d,'dancer','right',6);const gaze=head(d,'dancer',6);
 child(d,'arabesque','dancer',idx(2),0,3.5,0);
 d.view=[0,22];d.focus=[0,9,-1.3,16,12.8];
 return {steps:[
  ['footlight','Slide the lamp under the dancer.','glass','dancer'],
  ['dancer',sign>0?'Sweep the dancer to the left.':'Sweep the dancer to the right.','swish']
 ],win:'Curtain call!',draw(t,a,b){
   const age=d.beat(1),bow=bell(age,.26,.86),lift=bell(d.beat(0)),reach=arc(b),x=sign*(3-6.3*b);
   q('footlight',x-sign*8*(1-a));
   const wait=(1-b)*(1-lift),prep=cue(t,.09,1.57)*wait,step=twice(t,2.23,.63)*wait;
   q('dancer',x,1.8*lift+4.8*reach+1.45*step,0,sign*(720*b+39*prep-27*step),sign*(9*lift-12*reach+7*prep),27*bow+11*prep);
   hinge(d,'right',-24*a-53*lift-57*reach+39*bow-58*prep-22*step);
   hinge(d,'left',-32*a-63*lift-65*reach-32*bow-74*step+12*prep);
   hinge(d,'arabesque',39*prep+47*reach-19*step+15*bow);
   q(gaze,0,0,0,sign*(21*(1-a)+11*reach-32*prep),0,12*bow-23*lift-19*prep);
   l('dancer',.25*a+.19*reach);l('footlight',.67*a+.16*lift+.13*cos(8*t))
 }}
});

act(35,d=>{
 const {round:r,pose:q,light:l}=d,k=[2,0,1][r],start=[-4,4,-4][r],end=4*(k-1),dx=start-end;
 const gaze=head(d,'porter');
 hand(d,'porter','directions',6);
 d.view=[0,38];d.focus=[0,6,-2.2,17.5,15.5];
 return {steps:[
  ['case'+k,'Carry the tan case down the blue trail.','drop','a0',true],
  ['p'+k,'Stack its brown twin on top.','thump','case'+k,true]
 ],win:'A matching pair.',draw(t,a,b){
   const first=bell(d.beat(0)),jolt=bell(d.beat(1),0,.26),answer=bell(d.beat(1),.21,.5);
   for(let i=0;i<6;i++){
    const f=i/5;
    q('a'+i,start+(end-start)*f+4-i*1.6);
    l('a'+i,.18+.38*max(0,cos((f+t)*5)))
   }
   q('case'+k,dx*a,-4*a+3*arc(a),-6.5*a);
   q('p'+k,dx*b,6*b+5*arc(b)+1.45*jolt,-6.5*b,0,7*jolt);
   q('porter',.6*dx*(a-.5),1.35*first+1.85*answer+.65*abs(sin(4*PI*a)),0,-11*dx/4,8*answer);
   const seek=cue(t,.05,1.52)-cue(t,1.84,1.52),point=twice(t,3.35,.45);
   q(gaze,0,0,0,37*seek+dx*(a-b)*2,0,21*answer+14*point);
   hinge(d,'directions',-25-21*seek-53*point-38*first-26*answer)
 }}
});


act(36,d=>{
 const {pose:q,light:l,round:r}=d,k=[1,2,0][r],rider='p'+k,home=4*(k-1),start=k===0?3.2:-3.2;
 hand(d,rider,'bars',8);hand(d,rider,'brake',6);
 const eyes=['p0','p1','p2'].map(n=>head(d,n));
 for(let i=0;i<3;i++)if(i!==k)hand(d,'p'+i,'pick me'+i,i<k?6:4);
 child(d,'knees',rider,idx(1,2),home,3.5,1);
 d.view=[-3,27];d.focus=[0,8,-1.3,18,14];
 return {steps:[
  [rider,'Seat the rider in the matching jacket.','latch','bike',true],
  [['bike',rider],start<0?'Roll the bike to the right.':'Back the bike to the left.','tread']
 ],win:'Ready for the road.',draw(t,a,b){
   const jolt=bell(d.beat(1),0,.37),nod=bell(d.beat(0)),x=start*(1-2*b);
   q('bike',x,.2,0,-12);
   q(rider,(x-home-.5)*a,4.85*a+3.8*arc(a),-5*a,-90*a,0,5*a+9*jolt);
   hinge(d,'knees',-72*a);hinge(d,'brake',-16*a);
   for(let i=0;i<3;i++){
    const cheer=bell(d.beat(1),.1*i,.4);
    const volunteer=twice(t,.1+i*1.13,.49)*(1-a);
    if(i===k){
     q(eyes[i],0,0,0,23*sin(t*3)*(1-a)-15*a,0,17*nod-9*jolt-17*volunteer);
     hinge(d,'bars',-29*a-75*volunteer)
    }
    else{
     q('p'+i,0,2.1*cheer+1.8*volunteer,0,0,7*cheer);
     hinge(d,'pick me'+i,-76*volunteer-63*cheer-25*nod);
     q(eyes[i],0,0,0,6*(4*(i-1)-x),0,-12*nod+10*cheer+14*volunteer)
    }
   }
   l('bike',.23*nod+.27*jolt)
 }}
});

act(37,d=>{
 const {round:r,pose:q,light:l}=d,goal=[-4,4,0][r],other=goal===0?4:0;
 const left='middle diner',right='right diner',cup='cup'+goal;
 const scans=[head(d,left),head(d,right)];
 hand(d,left,'offer',6);hand(d,right,'acknowledge',4);
 // Take the cups from right to left so that the place setting indices stay stable.
 for(let i=2;i>=0;i--){
   d.take('cup'+(4*i-4),'set',idx(156+i*4));
   d.take('plate'+(4*i-4),'set',idx(155+i*4))
 }
 d.view=[0,34];d.focus=[0,10,-.7,16,12.3];
 return {steps:[
  ['prop','Slide the letter to the empty plate.','brush','plate'+goal],
  [cup,'Raise the empty seat’s cup for a toast.','glass','cup'+other,true]
 ],win:'A toast to the missing guest.',draw(t,a,b){
   const lift=bell(d.beat(0)),clink=bell(d.beat(1),0,.34),bow=bell(d.beat(1),.28,.7);
   const dx=other-goal;
   q('prop',goal+(goal===0?-4:-goal*2)*(1-a),-a,a);
   q(cup,.68*dx*b,5.75*b+.5*clink,-1.1*b,0,-Math.sign(dx)*(14*b+8*clink));
   q('cup'+other,-.06*dx*b,5.75*b+.46*clink,-1.1*b,0,Math.sign(dx)*14*b);
   q(left,goal===0?-4:0,0,0,0,5*lift,7*bow);
   q(right,goal===4?-8:0,0,0,0,-5*lift,9*bow);
   const ask=cue(t,.03,1.3)*(1-b),reply=twice(t,1.65,.63)*(1-b);
   scans.forEach((k,i)=>q(k,0,0,0,-7*goal*a+(i?1:-1)*(31*ask+24*reply),0,14*lift-15*b+19*bow+17*(i?reply:ask)));
   hinge(d,'offer',-46*ask-52*b-12*clink+20*bow);
   hinge(d,'acknowledge',-34*reply-45*b-15*clink+15*bow);
   l('prop',.3*lift);l(cup,.46*clink)
 }}
});

act(38,d=>{
 const {pose:q,light:l}=d;
 const look=head(d,'runner');
 child(d,'stride','runner',idx(2),-.5,4.5,0);child(d,'step','runner',idx(1),-.5,4.5,0);
 hand(d,'runner','shade',4);
 d.view=[-4,21];d.focus=[0,11,-1,17.8,14];
 return {steps:[
  ['prop','Carry the umbrella over the paper.','puff','runner',true],
  [['runner','prop','paper'],'Run the paper to the right.','brush']
 ],win:'A dry delivery!',draw(t,a,b){
   const x=-4+8*b,gust=bell(d.beat(0)),skip=bell(d.beat(1)),walk=sin(PI*6*b),hop=.82*abs(walk)+2.15*skip;
   q('runner',x,hop,0,-22*arc(b),-6*arc(b)+7*skip);
   hinge(d,'stride',-24*walk);hinge(d,'step',24*walk);
   const rain=cue(t,.04,1.68)*(1-a),drip=twice(t,2,.45)*(1-a);
   hinge(d,'shade',-74*rain-45*drip-54*a-26*walk);
   q(look,0,0,0,28*rain-19*arc(b),0,-20*rain+17*drip-15*gust+13*skip);
   q('paper',x,hop+.54*gust,0,0,-6*walk+8*skip,12*gust);
   q('prop',x+7.6*(1-a),hop+2.5*(1-a),-2.15*(1-a),0,4*cos(t*4)*(1-a)+12*gust+7*walk-6*skip);
   l('paper',.42*gust+.43*skip)
 }}
});

act(39,d=>{
 const {pose:q,light:l,round:r}=d,goal=[2,-2,0][r],sign=r===1?-1:1;
 for(let j=5;j>=2;j--)child(d,'wheel'+j,'prop',idx(j));
 hand(d,'handler','haul',6);const gaze=head(d,'handler');
 hand(d,'handler','halt',4);
 d.view=[0,35];d.focus=[0,6,-1,17.2,13];
 return {steps:[
  [['prop','load'],'Park the trolley on the yellow bars.','tread','bay'],
  ['load','Hand the parcel to the baggage handler.','thump','handler',true]
 ],win:'Baggage delivered.',draw(t,a,b){
   const x=-5*sign*(1-a)+goal*a,tilt=bell(d.beat(0),0,.42),heave=bell(d.beat(1)),lift=ease(d.beat(1)/.43);
   q('bay',goal-2);l('bay',.24+.21*a);
   q('prop',x,.32);
   for(let j=2;j<=5;j++)q('wheel'+j,0,0,0,0,-x*114);
   q('load',x+(5.35*sign-goal)*b,.32+1.2*tilt+3*arc(b)-1.12*b+1.4*heave,2.3*b,0,-9*sign*tilt+6*sign*heave);
   q('handler',4*sign-4,.62*heave,0,-29-41*sign*b,sign*5*lift,9*heave);
   const guide=twice(t,.07,.69,3.4)*(1-a),stop=cue(t,1.66,.91,3.4);
   q(gaze,0,0,0,sign*(33*(1-a)-23*guide),0,9*tilt+14*heave+17*guide);
   hinge(d,'haul',-26*b-23*heave-58*guide);
   hinge(d,'halt',-43*guide-68*stop*(1-a)-53*a-23*tilt)
 }}
});

act(40,d=>{
 const {pose:q,light:l,round:r}=d,slot=[0,1,-1][r],sign=slot<0?-1:1;
 d.take('packer','set',idx(112,121),-4,0,2);
 hand(d,'packer','lever',8);const gaze=head(d,'packer');
 for(let j=4;j>=2;j-=2)child(d,'roller'+j,'prop',idx(j));
 d.view=[0,21];d.focus=[0,10,-1.5,15.7,13];
 return {steps:[
  ['prop','Slide the tray under the can.','rattle','carrier'],
  ['can','Pull the red can down between the sides.','latch','prop']
 ],win:'Packed and rolling.',draw(t,a,b){
   const brake=bell(d.beat(0)),bounce=bell(d.beat(1),0,.23),wave=bell(d.beat(1),.27,.75);
   const exit=sign*2.4*ease((d.beat(1)-.2)/.81),x=slot*a-sign*3.4*(1-a)+exit;
   q('prop',x);
   for(const j of [2,4])q('roller'+j,0,0,0,0,-x*114);
   q('can',slot+exit,9*(1-b)+.73*bounce);
   q('carrier',0,.38*brake+.34*bounce);
   const count=twice(t,.21,.42,3.54)*(1-a),up=cue(t,1.4,1.47,3.54)*(1-b);
   q(gaze,0,0,0,-6*x+23*count,0,-21*a+37*b-17*up+14*count);
   hinge(d,'lever',-39*a+22*b-(57+23*cos(16*t))*wave-48*count-29*up);
   q('packer',0,1.3*bounce+.76*count,0,-16*up,-6*brake+6*count);
   l('carrier',.29*brake)
 }}
});
})();


;// From the pipe organ to the photo finish. All actions use source assemblies.
;(()=>{
 const {sin,cos,PI,min,max,abs}=Math;
 const sat=x=>min(1,max(0,x)),ease=x=>(x=sat(x),x*x*(3-2*x)),arch=x=>4*x*(1-x);
 const pulse=(d,i,delay=0,width=.55)=>sin(PI*sat((d.beat(i)-delay)/width));
 const done=(d,i,delay=0,width=.55)=>ease((d.beat(i)-delay)/width);
 // Isolate a minifigure and rotate the head and its attached hat at the neck.
 function player(d,source,key,at=0,n=10){
  const parts=d.groups[source].rows.slice(at,at+n),hip=parts[0];
  d.take(key,source,r=>parts.includes(r),hip[2]/20,0,hip[4]/20);
  const head=parts.find(r=>r[14].startsWith('3626b')),hair=parts[parts.indexOf(head)+1];
  d.take(key+' face',key,r=>r===head||r===hair,head[2]/20,-head[3]/8,head[4]/20).parent=key;
  return (angle,t=0)=>d.pose(key+' face',0,0,0,angle+4*sin(t*3+at))
 }
 function arm(d,k,id,first,last){
  const a=d.groups[k].rows[first];
  d.take(id,k,(_,j)=>j>=first&&j<=last,a[2]/20,-a[3]/8,a[4]/20).parent=k;
 }
 // Little phrases with held poses, separated by rests. Adjacent players
 // answer one another a beat late instead of swaying in unison.
 function phrase(t,period,delay,length,hold=.34){
  const u=(((t-delay)%period+period)%period)/length;
  return ease(min(u,1-u)*2/(1-hold))
 }
 // Each shoulder has a different installed angle. Measure its forearm in
 // the torso frame, then turn the attached hand and prop on the actual pin.
 function reach(d,k,side=0){
  const rows=d.groups[k].rows;
  const id=k+' shoulder '+side,i=rows.findIndex(r=>r[14]===(side?'3819.dat':'3818.dat'));
  arm(d,k,id,i,i+1);
  return swing(d,k,id)
 }
 function swing(d,k,id){
  const base=d.groups[k].rows.find(r=>r[14]==='973.dat');
  const [pin,fist]=d.groups[id].rows;
  const ahead=-(fist[2]-pin[2])*base[7]-(fist[4]-pin[4])*base[13];
  const start=Math.atan2(ahead,fist[3]-pin[3]),x=pin[5],y=-pin[8],z=-pin[11],deg=180/PI;
  return angle=>{
   const a=start-angle/deg,c=cos(a),sn=sin(a),u=1-c,p=max(-1,min(1,x*sn-y*z*u));
   const pole=abs(p)>.9999999;
   const yaw=pole?Math.atan2(z*x*u-y*sn,c+x*x*u):-Math.atan2(x*z*u+y*sn,c+z*z*u);
   const roll=pole?0:Math.atan2(x*y*u+z*sn,c+y*y*u);
   d.pose(id,0,0,0,yaw*deg,roll*deg,Math.asin(p)*deg)
  }
 }
 // A single orb makes a relay. Both jaws track it before the second bite.
 act(11,d=>{
  const {pose:q,light:l}=d,side=d.round===1?1:-1;
  const keeper=[player(d,'Last ember','red keeper',17),player(d,'Last ember','blue keeper',7)];
  const beckon=[reach(d,'red keeper',1),reach(d,'blue keeper')];
  const name=j=>j<0?'frost':'Two dragons';
  for(const s of [-1,1]){
   let k=name(s);d.pivot(k,s*5,20.8,5);
   d.take('jaw'+s,k,(_,i)=>i===1||i===2,s*4.8,18.6,4.9).parent=k;
  }
  return {steps:[
   ['ember','Feed the '+(side<0?'blue':'orange')+' dragon.','embers',name(side),true],
   ['ember','Pass the spark to the other mouth.','puff',name(-side),true]
  ],win:'Two dragons share one flame.',draw(t,a,b){
   const x=side*2.18*(a-2*b),lift=4*pulse(d,1);
   q('ember',x,10.5*a+2*arch(a)+5*arch(b)+lift,5.48*a-1.7*arch(b));l('ember',.36+.18*cos(10*t));
   for(const s of [-1,1]){
    const own=s===side?a-b:b,bite=pulse(d,s===side?0:1,0,.32),tilt=sin(3*t+s);
    const call=phrase(t,4.7,s===side?.05:2.2,1.35)*(1-a),idx=s<0?1:0;
    const answer=phrase(t,4.7,s===side?.65:2.8,1.05)*(1-a);
    q(name(s),-.43*s*call,.4*tilt+lift+1.6*call,0,-5*s*tilt,5*s*tilt*(1-own),-5*lift-14*call);
    q('jaw'+s,0,0,0,0,s*(4+19*own+7*tilt-11*bite+call*(20+7*sin(t*14))));
    l(name(s),.36*own+.3*bite);
    keeper[idx](7*x+s*29*answer,t);q(s<0?'blue keeper':'red keeper',0,2.8*pulse(d,1,s<0?.16:0,.4),0,s*17*answer);
    beckon[idx](34+answer*(83+19*sin(15*t))+47*own+46*bite);
   }
  }}
 });
 act(12,d=>{
  d.view=[-5,18];
  const {pose:q,light:l}=d,side=d.round===1?1:-1;
  const gaze=[player(d,'Farmers','checker',20),player(d,'Farmers','farmer1',10),player(d,'Farmers','farmer-1',0)];
  arm(d,'checker','glove',4,5);
  const point=swing(d,'checker','glove'),farm=[reach(d,'farmer-1'),reach(d,'farmer1',1)];
  d.take('balance','Single spanner',(_,i)=>i===0||i>=3,0,7,-3.5);
  const stage=s=>s<0?'fruit0':'fruit2';
  return {steps:[
   [stage(side),'Put the end tomato on the '+(side<0?'left':'right')+' fork.','pop','balance',true],
   [stage(-side),'Balance it with the opposite tomato.','pop','balance',true],
   ['fruit1','Drop the last one in the middle.','thump','balance',true]
  ],win:'Three tomatoes. One perfect balance.',draw(t,a,b,c){
   const tilt=-side*(a-b)*9+3*sin(22*d.beat(1))*pulse(d,1)+2*sin(32*d.beat(2))*pulse(d,2);
   q('balance',0,0,0,0,tilt);
   for(const s of [-1,1]){
    const f=s===side?a:b,j=s<0?0:2,w=pulse(d,2,s<0?.08:.2,.42);
    q(stage(s),(s*2.58-(s<0?-2.2:1.3))*f,2+f*(9.1-(14.75+j*2.5)-2+tilt*s*.115)+6*arch(f)+w*3,-6.5*f,0,32*arch(f)*s);
    const offer=phrase(t,4.6,s===side?.2:2,1.44)*(1-f);
    q('farmer'+s,0,2.7*w,0,s*22*offer);gaze[s<0?2:1](-22*s*f+27*s*offer,t);
    farm[s<0?0:1](28+67*offer+38*arch(f)+92*w);
   }
   q('fruit1',.5*c,2-11.1*c+7*arch(c),-6.5*c,0,25*arch(c));
   const judge=phrase(t,4.6,.47,1.5)-phrase(t,4.6,2.35,1.5);
   point(29+60*c+57*abs(judge)*(1-c)+24*pulse(d,2));gaze[0](side*(26*(a-b)+37*judge*(1-c)),t);
   for(let i=0;i<3;i++)q('gear'+i,0,0,0,0,(i===1?-1:1)*(95*(a+b+c)+6*sin(3*t)));
   l('balance',.28*b);
  }}
 });
 act(13,d=>{
  d.view=[0,27];
  const {pose:q,light:l}=d,seam=[-2,2,0][d.round];
  const gaze=[player(d,'Tailors and scissors','tailor1',10),player(d,'Tailors and scissors','tailor-1',0)];
  const stitch=[reach(d,'tailor1'),reach(d,'tailor-1',1)];
  for(const s of [-1,1]){
   d.take('handle'+s,'reel'+s,r=>r[14]==='98138.dat').parent='reel'+s;
  }
  return {steps:[
   ['reel-1','Wind the purple reel clockwise.','gears',null,'spin'],
   ['snips','Slide the snips to the gold pair.','snip','trim-1']
  ],win:'The two hems spring apart.',draw(t,a,b){
   let f=done(d,1),snip=pulse(d,1,0,.28),x=(seam>0?-4.4:4.4)*(1-b)+seam*b;
   for(const s of [-1,1]){
    q('reel'+s,0,0,0,0,s*(127*a+225*f));q('handle'+s,s*1.04,0,.4);
    q('trim'+s,s*(1.35*(1-a)+1.6*f),.6*sin(t*2)*arch(a),-.2*f);
    const tug=phrase(t,3.24,s<0?0:1.62,1.25,.13)*(1-b),jump=pulse(d,1,s<0?.18:.08,.43);
    stitch[s<0?1:0](34+65*tug+56*a+44*jump-28*b);
    gaze[s<0?1:0](-x*6+28*s*tug,t);q('tailor'+s,0,3.2*jump,0,s*(8*f+18*tug-24*jump));
   }
   q('snips',x-1.5,1.65-1.2*snip,0,14*snip,65+20*snip);
   l('reel1',.25*a);
  }}
 });
 act(14,d=>{
  const {pose:q,light:l}=d,side=d.round===1?-1:1,x=side===1?4.5:-5;
  const gaze=[],oars=[];
  for(let j=2;j>=0;j--){
   gaze[j]=player(d,'Rescue crew','pilot'+j,11*j,11);
   oars[j]=reach(d,'pilot'+j,j%2);
   d.take('visor'+j,'pilot'+j,r=>r[14]==='2447b.dat').parent='pilot'+j+' face';
   d.groups['pilot'+j].parent='Hover platform';
  }
  d.groups['Rescue crew'].parent='Hover platform';
  d.focus=[0,15,.2,23,19];
  return {steps:[
   [['Hover platform','support'],'Slide the raft under the red roof.','swish','roof'],
   ['parcel','Carry the white parcel to the roof.','land','roof',true]
  ],win:'A rooftop delivery.',draw(t,a,b){
   let dx=x*a-2*side*(1-a),h=.35+.35*sin(t*3),wave=pulse(d,1);
   q('Hover platform',dx,h,-2.3);q('support',dx,0,-2.3);
   q('parcel',dx,h*(1-b)+b*1.3+5*arch(b),-2.3+9.8*b);
   l('roof',.26+.34*b);
   for(let i=0;i<3;i++){
    const row=phrase(t,2.8,i*.18,1.54,.09)*(1-b);
    gaze[i](side*(-19+12*a+17*row)-32*b,t);q('pilot'+i,0,2.8*pulse(d,1,i*.1,.4),0,-side*b*48+16*row,-4*side*arch(a));
    oars[i](23+92*row+85*pulse(d,1,.11*i,.73));
   }
   l('parcel',wave*.36);
  }}
 });
 act(15,d=>{
  const {pose:q,light:l}=d,look=player(d,'Falling keys','maestro',0,11);
  arm(d,'maestro','baton',4,6);
  const conduct=swing(d,'maestro','baton'),cue=reach(d,'maestro',1);
  for(let i=0;i<5;i++)d.take('pipe cap'+i,'Pipe organ',r=>r[14]==='98138.dat'&&r[3]<-150&&r[2]===-110+i*20);
  d.view=[-6,31];
  return {steps:[
   ['key0','Fit the high key on the left.','pin','Pipe organ',true],
   ['key1','Fit the middle key beside it.','latch','key0',true],
   ['key2','Bring up the last key.','glass','key1',true]
  ],win:'The pipes take a bow.',draw(t,a,b,c){
   for(let i=0;i<3;i++){
    const k='key'+i,[x,h,z]=d.groups[k].pivot,p=[a,b,c][i];
    q(k,(1.08+i*.18)*(1-p)+(-5+2*i-x)*p,(11.8-h)*p+1.5*arch(p)-pulse(d,i,0,.28),(-1.35-z)*p,0,(24+13*i)*p+4*sin(t*3+i)*(1-p),-40*p);
   }
   let flourish=0;
   for(let i=0;i<5;i++){
    let v=pulse(d,2,i*.085,.34)+(1-c)*.42*phrase(t,3.8,.4+i*.22,.56,0);
    q('pipe cap'+i,0,v*4);l('pipe cap'+i,v*.55);flourish+=v;
   }
   const beat=phrase(t,3.8,0,1.55,.05),up=phrase(t,3.8,2.1,.86,.2);
   look(12*(a+b+c)-24*beat,t);conduct(38+75*beat+33*up+16*flourish);
   cue(32+79*up+64*c);q('maestro',0,1.9*pulse(d,2,.25,.4),0,21*beat-22*up);
   l('Cathedral glass',.35*flourish);
  }}
 });
 act(16,d=>{
  const {pose:q,light:l}=d,s=d.round===1?1:-1;
  d.take('flame','Burning map',r=>r[14]==='6126b.dat');
  d.take('second vent','Two vents',r=>r[2]*s<0);
  d.take('other puff','second vent',r=>r[14]==='15470.dat');
  for(const [i,color] of [4,25,14].entries())
   d.take('magma'+i,'Basalt bed',r=>r[14]==='98138.dat'&&r[1]===color,0,8,0);
  d.view=[0,48];d.focus=[0,9,.5,18,16];
  return {steps:[
   ['flame','Move the fire to the smoking vent.','steam','smoke',true],
   ['Burning map','Pull the map out of the lava.','crunch']
  ],win:'The hidden vent blows.',draw(t,a,b){
   q('flame',(4*s-1.85)*a,-2.8*a+2*arch(a),4.2*a,0,4*sin(13*t));
   q('Burning map',.8*s*b,-5.5*b,-5.8*b,29*b,0,4*b);
   const hiss=phrase(t,3.5,.1,1.54,.08);
   q('smoke',s*hiss*.81,1.2+1.1*sin(4*t)+a*5+6*pulse(d,0)+6*hiss,.43*hiss,50*t);l('smoke',.3+.3*sin(t*6));
   for(let j=0;j<3;j++){
    q('magma'+j,0,0,0,(j===1?-1:1)*(16*t+151*b));l('magma'+j,.12+.78*phrase(t,3.5,j*.2,1.3,.16)+.5*a);
   }
   q('other puff',0,b*(7+2*sin(t*5))+7*pulse(d,1),0,55*t);
   l('flame',.34+.14*cos(t*12));l('second vent',.43*b);
  }}
 });
 act(17,d=>{
  const {pose:q,light:l}=d;
  d.take('salute','astronaut',(_,i)=>i===9||i===10,2.8,7.9,-1.9).parent='astronaut';
  const salute=swing(d,'astronaut','salute');
  d.take('space helmet','astronaut',r=>['3626bp01.dat','30124b.dat','2447b.dat'].includes(r[14]),2,10,-2).parent='astronaut';
  d.focus=[0,11,0,19,16];
  return {steps:[
   ['astronaut','Set the astronaut between the rails.','latch','rails',true],
   ['signal','Pull the red signal straight down.','steam','rails']
  ],win:'Clear for launch!',draw(t,a,b){
   let run=done(d,1,.09,.85),blast=pulse(d,1,.08,.82);
   q('astronaut',-4*a,3*a+3*arch(a)+blast*9,-2*a+9.4*run,157-27*a+50*run,0,20*blast);
   const check=phrase(t,4.7,.24,2.3,.42);
   salute(29+check*(92+14*sin(t*10))*(1-b)+122*b);
   q('space helmet',0,0,0,-42*check*(1-a)+47*phrase(t,4.7,2.84,1.34)+28*arch(a));
   q('signal',0,-11*b,0,0,160*b);l('rails',.35*a+.28*b);l('signal',.32*(1-b));
  }}
 });
 act(18,d=>{
  const {pose:q,light:l}=d;
  d.take('lineman','Worker and power line',(_,i)=>i<10,0,0,-3);
  d.groups['Worker and power line'].parent='lineman';
  const coax=reach(d,'lineman');
  const s=d.round===1?-1:1;
  // Transfer the harness into the horse's rotation frame as the plug seats.
  const [x,h,z]=d.groups['Mechanical horse'].pivot;
  d.pivot('lead',x+2.1,h-3.6,z-3.8);
  return {steps:[
   ['fan'+s,'Turn the '+(s===1?'right':'left')+' rotor clockwise.','gears',null,'spin'],
   ['lead','Lift the blue lead to the horse.','latch','Mechanical horse',true]
  ],win:'The wind horse kicks!',draw(t,a,b){
   let kick=pulse(d,1,.04,.68),run=done(d,1,0,.98);
   q('fan'+s,0,0,0,0,-130*a-495*run);
   q('fan'+(-s),0,0,0,0,11*sin(t*2)-104*a-495*run);
   const wind=phrase(t,4.4,.14,1.8),paw=phrase(t,4.4,1.68,.53,.06)+phrase(t,4.4,2.3,.45,.03);
   coax(38+82*wind*(1-a)+66*a+28*kick);
   q('lineman',-1.8*b,0,0,-28*b+27*s*wind*(1-a),6*arch(b));
   q('Mechanical horse',-.6*kick,6*kick+1.2*paw*(1-b),0,0,-21*kick-7*paw*(1-b));
   q('lead',-2.1*b-.6*kick,3.6*b+6*kick,3.8*b,0,-21*kick);
   l('lead',.35*a);l('Mechanical horse',.42*kick);
  }}
 });
 act(19,d=>{
  const {pose:q,light:l}=d;
  d.take('lamp','Seawall and waves',r=>r[2]===130&&r[4]===110&&r[3]<-48);
  d.take('tide','Seawall and waves',r=>r[14]==='15068.dat');
  for(let j=0;j<6;j++)d.take('crest'+j,'tide',(_,i)=>i===0).parent='tide';
  d.view=[-6,56];d.focus=[0,6,-.4,18,17];
  return {steps:[
   ['iris','Slide the eye right over the teal wave.','pin','foam'],
   ['foam','Pull the teal wave up to the eye.','splash','iris',true]
  ],win:'The lighthouse comes alive.',draw(t,a,b){
   let rise=pulse(d,1),glow=done(d,1);
   const beam=phrase(t,4,.28,1.5,.1);
   q('iris',-2+4*a,1+5*b,0,0,0,-12*rise+15*beam*(1-a));l('iris',.42*a+.6*beam);
   for(let j=0;j<6;j++){
    const swell=phrase(t,2.8,.22*j,1.36,.08);
    q('crest'+j,0,1.95*swell,.35*swell,0,0,12*swell);l('crest'+j,.4*swell);
   }
   q('foam',0,.35*sin(t*3)*(1-b),4*b,0,0,15*arch(b));l('foam',.24);
   q('tide',0,.41*abs(sin(t*4))+2*rise,-.72*rise);l('tide',.32*rise);
   q('lamp',0,2*rise,0,255*glow);l('lamp',.7*phrase(t,4,1.74,.8)+b*(.9+.46*sin(t*8)));
  }}
 });
 act(20,d=>{
  const {pose:q,light:l}=d;
  d.take('clock door','Clockwork gate',r=>r[14]==='3010.dat');
  for(const sign of [-1,1])d.take('column'+sign,'Clockwork gate',r=>r[2]===sign*100&&r[4]===70);
  const look=player(d,'Watchmaker','maker',5,11);
  arm(d,'maker','key hand',6,8);
  const unlock=swing(d,'maker','key hand');
  d.view=[0,23];
  const s=d.round===1?-1:1;
  return {steps:[
   ['wheel'+s,'Turn the '+(s>0?'right':'left')+' brass wheel clockwise.','gears',null,'spin'],
   ['Crystal and gear','Lift the crystal under the crown.','glass','crown',true]
  ],win:'The gate strikes midnight.',draw(t,a,b){
   let run=done(d,1,.07,.94),w=-131*a-219*run;
   for(const j of [-1,1]){
    q('column'+j,j*1.86,0,.85);
    q('wheel'+j,0,0,-1.55,0,s*j*w);
    q('pinion'+j,0,0,-1.55,0,-1.5*s*j*w);
   }
   q('clock door',0,17*run);q('crown',0,0,0,0,-s*1.5*w);
   q('Crystal and gear',3.4*s*(1-b)-1.5,(-7.8)*(1-b)+3*arch(b),4.6*b);
   const tick=phrase(t,3.56,.2,.91),tock=phrase(t,3.56,1.92,.91);
   q('maker',2-2.95*s+1.6*s*run,abs(sin(run*4*PI))*1.43,-1+4.5*run,-14*b+164*run+29*s*(tick-tock)*(1-b));look(-22*s*(1-b),t);
   unlock(28+72*tick*(1-a)+88*a-44*b+20*sin(run*4*PI));
   l('Clockwork gate',.7*pulse(d,1));l('Crystal and gear',.5*b);
  }}
 });
 // The text and photo travel as two physical packets up the same antenna.
 act(41,d=>{
  const {pose:q,light:l}=d,swap=d.round===1?6:0;
  const look=player(d,'set','sender',36);
  arm(d,'sender','send',4,5);
  const signal=swing(d,'sender','send');
  d.focus=[0,13,-.5,16,14];
  return {steps:[
   ['lines','Lift the white message to the aerial.','pin','beacon',true],
   ['lens','Add the pink camera lens.','glass','lines',true]
  ],win:'Photo and message sent.',draw(t,a,b){
   let burst=pulse(d,1,0,.42)+pulse(d,1,.46,.58),fire=done(d,1);
   q('p0',swap);q('p1',-swap);
   q('lines',swap+(3-swap)*a,9*a+7*fire,4.3*a);
   q('lens',-swap+(swap-3)*b,9.5*b+7*fire,3.9*b,0,-75*arch(b));
   q('beacon',0,1.7*burst);l('beacon',.26+.18*sin(9*t)+1.4*burst);
   l('lines',.55*burst);l('lens',.9*burst);
   const seek=phrase(t,4.7,.3,1.8)-phrase(t,4.7,2.6,1.54);
   q('sender',0,2.7*burst+1.65*abs(seek)*(1-b),0,31*seek*(1-b));look(-25+45*a+16*seek,t);
   signal(22+88*burst+phrase(t,4.7,1.08,2.1)*(1-b)*(87+15*cos(t*13)));
  }}
 });
 act(42,d=>{
  const {pose:q,light:l}=d,s=d.round===1?-1:1;
  const look=[0,1,2].map(j=>player(d,'stand'+j,'fitter'+j));
  const pass=[0,1,2].map(j=>reach(d,'fitter'+j,j%2));
  d.focus=[0,8,-1,15,10.7];
  // Lay the jaw flat to camera by turning it about the long axis of the handle.
  const wrench=d.groups.prop.rows[0];
  for(let i=5;i<14;i+=3)[wrench[i],wrench[i+2]]=[-wrench[i+2],wrench[i]];
  // After the spanner seats, rotating the index on the wheel drives the other two.
  return {steps:[
   ['prop','Fit the spanner on the middle axle.','latch','p1',true],
   [['p1','prop'],'Turn the center gear clockwise.','gears',null,'spin']
  ],win:'All three marks line up.',draw(t,a,b){
   let turn=120*b+360*done(d,1,.17,1),shift=done(d,1,0,.25);
   q('prop',s*4.35*(1-a),.5+1.6*arch(a)-3*shift,.82*a-shift,0,79-120*b+39*shift);
   for(let j=0;j<3;j++){
    const k=(j===1?-1:1),jump=pulse(d,1,.15*j,.52);
    q('p'+j,0,0,0,0,90+k*(turn-120));l('p'+j,.44*jump);
    const relay=phrase(t,3.9,j*.57,1.26,.18)*(1-b);
    q('fitter'+j,0,3*jump+2.5*relay,0,(1-j)*21*a+23*(1-j)*relay,3*sin(t*3+j)*b);look[j](15*s*(1-a)+24*relay,t);
    pass[j](23+89*relay+117*jump+16*b);
   }
  }}
 });
 act(43,d=>{
  const {pose:q,light:l}=d,j=[8,3,6][d.round],x=j-5.5,s=x>0?1:-1;
  const gaze=player(d,'set','tailor',144);
  const tip=reach(d,'tailor');
  d.take('button','a'+j,(_,i)=>i===1);
  d.focus=[0,10,-1,17,13];
  return {steps:[
   ['prop','Slide the scissors to the gold stitch.','snip','button'],
   ['button','Pin the gold button on the tailor’s hat.','crown','tailor face',true]
  ],win:'A golden hatpin.',draw(t,a,b){
   let open=done(d,0,0,.34),snip=pulse(d,0,0,.25),bow=pulse(d,1,.1,.82);
   q('prop',-4*s*(1-a)+x*a+1.8*s*open,2.3-snip*1.5,-1.3+.4*snip,0,72+18*snip);
   for(let i=0;i<12;i++)q('a'+i,(i<j?-.82:.82)*open,.75*pulse(d,0,abs(j-i)*.028,.28));
   q('button',(-2-x)*b,(6.25+2*bow)*b+4*arch(b)+1.7*open*(1-b),4.5*b);
   const test=phrase(t,4.4,.15,1.7)*(1-a);
   q('tailor',0,2*bow,0,32*s*test);gaze((x+2)*6*(1-b),t);
   tip(32+test*(79+13*cos(12*t))+94*b+28*bow);
   l('button',.26+.18*sin(7*t)+bow);
  }}
 });
 act(44,d=>{
  const {pose:q,light:l}=d,s=d.round===1?1:-1;
  const look=[player(d,'set','host1',44),player(d,'set','host-1',34)];
  arm(d,'host-1','scarf',4,5);arm(d,'host1','cap',6,7);
  arm(d,'guest','guest hand',6,7);
  const goodbye=swing(d,'guest','guest hand'),shore=[swing(d,'host-1','scarf'),swing(d,'host1','cap')];
  d.view=[0,38];d.focus=[0,9,-.4,18,15];
  return {steps:[
   ['prop','Dock the ferry below the passenger.','splash','guest'],
   ['guest','Lift the passenger onto the white deck.','land','prop',true]
  ],win:'One more wave goodbye.',draw(t,a,b){
   const sail=done(d,1,.16,1.2),x=s*(5.2*(1-a)-4.8*sail),h=.32+.31*sin(t*4);
   q('prop',x,h,-.7-1.6*sail);
   q('guest',-s*4.8*sail,h*b+7*arch(b),-5.2*b-1.6*sail,-s*94*sail);
   goodbye(37+74*b+24*sin(10*t)*b+74*phrase(t,5,.12,1.4)*(1-b));
   for(const j of [-1,1]){
    look[j<0?1:0](5*x-j*14,t);
    const flag=phrase(t,5,1.93+j*.58,1.75)*(1-b);
    shore[j<0?0:1](25+83*b+95*flag+21*(flag+b)*sin(12*t+j));
    q('host'+j,0,2*pulse(d,1,j<0?.21:.08,.45),0,25*flag*j);
   }
   l('prop',.32*pulse(d,0));
  }}
 });
 act(45,d=>{
  const {pose:q,light:l}=d,i=[2,0,1][d.round],k='lamp'+i,s=i===2?1:-1;
  d.take('charger','set',r=>r[14]==='3062b.dat'&&r[1]===46&&r[2]===120*s);
  arm(d,'technician','tester',8,9);
  const test=swing(d,'technician','tester'),shield=reach(d,'technician');
  d.focus=[0,12,-.4,17,15];
  return {steps:[
   [k,'Take the dark bulb up to the gold charger.','glass','charger',true],
   [k,'Return the bulb to the empty black socket.','latch','p'+i,true]
  ],win:'Three lights for opening night.',draw(t,a,b){
   let u=a-b,charged=done(d,0,.06,.28),jump=pulse(d,1,.1,.5);
   q(k,(s*6-(i-1)*4)*u,10*u+1.5*(arch(a)+arch(b)),6*u,240*(a+b));
   const sweep=phrase(t,4.5,.2,1.84)-phrase(t,4.5,2.4,1.6);
   q('technician',-2*s,2.5*jump,0,s*26*u+33*sweep*(1-a));
   test(31+85*u+68*abs(sweep)*(1-a));shield(27+108*pulse(d,0,.02,.83)+102*jump);
   for(let j=0;j<3;j++)l('lamp'+j,(i===j?charged*1.7:.24+.5*phrase(t,4.5,.23+j*.74,.98))+.9*pulse(d,1,.21*j,.41));
   l('charger',.3+.19*cos(5*t)+.59*u);
  }}
 });
 act(46,d=>{
  const {pose:q,light:l}=d,bay=[2,0,1][d.round],target=(bay-1)*4,start=target<0?4.5:-4.5;
  d.focus=[0,13,-1.4,19,15];
  arm(d,'driver','directions',8,9);
  const traffic=swing(d,'driver','directions'),stop=reach(d,'driver');
  d.take('freight','prop',r=>r[3]<-48);
  for(let j=0;j<4;j++){
   const wheel=d.groups.prop.rows.find(r=>r[14]==='98138.dat');
   d.take('tire'+j,'prop',r=>r===wheel).parent='prop';
  }
  return {steps:[
   ['p'+bay,'Raise the glowing yellow shutter.','rattle','signal'],
   ['prop','Roll the red truck to the green bay.','tread','signal']
  ],win:'A night delivery.',draw(t,a,b){
   const unload=done(d,1,.08,.58),x=start+(target-start)*b,exit=done(d,1,.63,.68);
   for(let j=0;j<3;j++){
    q('stand'+j,0,0,.8);q('p'+j,0,j===bay?14*a-1.1*pulse(d,0,0,.29):0,-.86);
   }
   q('signal',target-4,0,1.27);l('signal',.32*a+.42*unload);
   const halt=phrase(t,3.4,.15,1.68)*(1-a),direct=phrase(t,3.4,1.98,.89);
   q('driver',-2.45,0,-1,-10*b-23*halt+15*direct);
   traffic(24+71*a+24*sin(t*6)*a+62*direct*(1-a));stop(24+92*halt+78*unload);
   q('prop',x+(start-target)*.48*exit,0,1.8*b-1.45*unload);
   for(let j=0;j<4;j++)q('tire'+j,0,0,0,0,(start-target)*115*(b-.48*exit));
   // Clear the flatbed before lowering the cargo onto the dock.
   q('freight',x,-6*done(d,1,.54,.29)+1.6*arch(unload),1.8*b+1.46*unload);
  }}
 });
 act(47,d=>{
  const {pose:q,light:l}=d,first=d.round===1?1:0,s=first===1?-1:1;
  d.focus=[0,10,0,27,14];
  const panes=d.groups.train.rows.filter(r=>r[14]==='3004.dat');
  for(let j=0;j<3;j++)d.take('windows'+j,'train',r=>panes.slice(4*j,4*j+4).includes(r)).parent='train';
  // The two red stop signals become running lights on opposite ends of the train.
  return {steps:[
   ['p'+first,'Fit the '+(first?'right':'left')+' red light on the last window.','pin','train',true],
   ['p'+(1-first),'Fit the other light at the opposite end.','latch','train',true],
   ['train','Pull the train to the '+(s>0?'right.':'left.'),'steam']
  ],win:'Express through the junction.',draw(t,a,b,c){
   const roll=done(d,2,0,1.22),dx=s*(8*c+15*roll),rise=.18*abs(sin(t*22))*(arch(c)+arch(roll));
   for(let j=0;j<2;j++){
    const u=first===j?a:b;
    q('p'+j,(j===0?-6:6)*u+dx,-5.5*u+rise+6*arch(u),-4.69*ease(u*1.35));
    l('clear'+j,.92*u);l('p'+j,.42*roll+1.4*(1-u)*phrase(t,2.76,.32+j*1.38,.74));
   }
   q('train',dx,rise);
   for(let j=0;j<3;j++)l('windows'+j,1.54*phrase(t,3.82,.54*j,1.44)+.54*b);
  }}
 });
 act(48,d=>{
  const {pose:q,light:l}=d,look=player(d,'set','operator',94);
  d.take('ropes','prop',r=>r[14]==='3062b.dat').parent='prop';
  arm(d,'operator','encore',6,7);arm(d,'operator','curtain',4,5);
  const flourish=swing(d,'operator','encore'),invite=swing(d,'operator','curtain');
  d.focus=[0,14,0,17,16];d.view=[0,12];
  return {steps:[
   ['prop','Raise the light bar to the yellow stops.','gears','stops'],
   ['operator','Bring the actor under the center light.','crown','prop',true]
  ],win:'Take a bow.',draw(t,a,b){
   let h=9.75*a+1.25*pulse(d,0,0,.29)+3*b,bow=pulse(d,1,.28,.81),hop=pulse(d,1,0,.28);
   for(let s of [-1,1])q('wheel'+s,0,0,0,0,15*s*h);
   q('prop',0,h);l('prop',.34*a+.86*b);l('stops',.25+.18*cos(t*6));
   const count=phrase(t,3.66,.21,1.5,.14),lift=phrase(t,3.66,1.78,1.3);
   q('operator',-5*b,1.6*arch(b)+2.2*hop,-1.5*b,(15+32*count-19*lift)*(1-b),0,-34*bow);
   flourish(27+103*b+19*sin(t*7)*b+81*count*(1-b));
   invite(28+65*b-29*bow+100*lift*(1-b));look(-23*(1-b),t);
  }}
 });
 act(49,d=>{
  const {pose:q,light:l}=d,i=[2,0,1][d.round],x=(i-1)*4,start=x<0?4:-4;
  d.focus=[0,9,-1,17,14];d.view=[5,43];
  d.take('bridge','prop',r=>r[14]==='3040b.dat').parent='prop';
  return {steps:[
   ['prop','Steer the launch below the flashing buoy.','splash','p'+i],
   ['p'+i,'Carry its lantern onto the boat.','glass','prop',true]
  ],win:'A floating lighthouse.',draw(t,a,b){
   const drift=done(d,1,.08,1.2),sway=sin(4*t),h=.55+.48*sway;
   const dx=(start-x)*.94*drift;
   const swell=phrase(t,4.1,.2,2.03,.07)*(1-a);
   q('prop',start+(x-start)*a+dx,h+1.6*swell,-1.7*drift,15*swell,(5*sway+7*swell)*(1-b));
   q('bridge',0,-1,0,90);
   for(let j=0;j<3;j++){
    const bob=phrase(t,4.1,.78+j*.41,1.74,.05)*(1-a);
    q('stand'+j,0,1.34*bob);
    l('p'+j,j===i?.53+.48*sin(t*9):.88*bob+.85*pulse(d,1,.28*j,.31));
    if(j!==i)q('p'+j,0,1.34*bob);
    if(j===i)q('p'+j,dx,h*b+4*arch(b)+1.34*bob,-6*b-1.7*drift);
   }
  }}
 });
 act(50,d=>{
  const {pose:q,light:l}=d;
  const look=player(d,'camera crew','photographer',2);
  const ready=reach(d,'photographer');
  d.take('shutter','camera crew',(_,j)=>j===1);
  d.take('saddle','prop',(_,j)=>j===1);
  d.focus=[0,9,-1,19,14];
  return {steps:[
   ['saddle','Fit the red saddle on the horse.','latch','prop',true],
   [['prop','saddle'],'Ride across the yellow line.','tread','finish']
  ],win:'Caught in midair!',draw(t,a,b){
   let leap=pulse(d,1,0,.8),go=done(d,1,0,1.2),flash=pulse(d,1,.19,.17)+pulse(d,1,.44,.18);
   const wave=phrase(t,4.85,.13,1.24)*(1-b),rear=phrase(t,4.85,1.12,1.6,.16)*(1-b);
   ready(31+104*wave+54*b+31*flash);
   const x=-3.65+3.65*b+4.7*go,rise=1+4*leap+arch(b)*abs(sin(4*PI*b))+1.7*rear,bank=10*leap+4*sin(4*PI*b)+13*rear;
   q('prop',x,rise,0,0,bank);
   q('saddle',x+7*(1-a)-.4*sin(bank*PI/180),rise-6.6*(1-a)+6*arch(a),0,0,bank);
   q('camera crew',-1.37,0,-2.75);q('photographer',-1.37,0,-2.75,0,0,6*flash);
   q('shutter',-1.37,0,-2.75,-25*b-14*go,0,-9*leap);look(-24*b+29*wave,t);
   l('finish',.36*a);l('shutter',3.2*flash);l('prop',1.14*flash);
  }}
 });
})();

;// The second move belongs to the character who witnessed the first.
;(()=>{
 const {sin,cos,PI,min,max,abs}=Math, rad=PI/180;
 const unit=v=>min(1,max(0,v)),arc=v=>sin(PI*unit(v)),curve=v=>(v=unit(v),v*v*(3-2*v));
 const wave=(d,i,offset=0,time=.67)=>arc((d.beat(i)-offset)/time);
 const ease=(d,i,offset=0,time=.6)=>curve((d.beat(i)-offset)/time);
 const pulse=t=>.5-.5*cos(6*t),both=[-1,1];
 // Give a held pose time to read. Different windows can trade a gesture,
 // e.g. one guest begins a thought and a second cuts them off.
 const cue=(t,start,length,period=4.9)=>{
  const u=((t-start)%period+period)%period;
  return curve(u/(length*.24))*curve((length-u)/(length*.36))
 };
 // A hand travels with its arm. Rotate around the slanted pin, in the
 // shoulder's actual local orientation (the first column of the part).
 function arm(d,body,side){
  const key=body+(side<0?' left arm':' right arm'),rows=d.groups[body].rows;
  const index=rows.findIndex(r=>r[14]===(side<0?'3818.dat':'3819.dat'));
  if(index<0||rows[index+1]?.[14]!=='3820.dat')throw Error('Shoulder missing '+key);
  const r=rows[index],x=r[5],y=-r[8],z=-r[11];
  d.take(key,body,(_,i)=>i===index||i===index+1,r[2]/20,-r[3]/8,r[4]/20).parent=body;
  return degrees=>{
   const a=-degrees*rad,c=cos(a),s=sin(a),q=1-c;
   d.pose(key,0,0,0,-Math.atan2(q*x*z+s*y,c+q*z*z)/rad,
    Math.atan2(q*x*y+s*z,c+q*y*y)/rad,Math.asin(min(1,max(-1,s*x-q*y*z)))/rad)
  }
 }
 function arms(d,body){
  const left=arm(d,body,-1),right=arm(d,body,1);
  return (a,b=a)=>{left(a);right(b)}
 }
 // A head and its hair turn as one about the neck stud. The chest keeps
 // its own inherited offset when the entire figure crosses the stage.
 function neck(d,body,key='gaze'){
  const r=d.groups[body].rows,n=r.findIndex(x=>x[14].startsWith('3626'));
  if(n<0)throw Error('Missing head on '+body);
  d.take(key,body,(_,i)=>i===n||i===n+1,r[n][2]/20,-r[n][3]/8-3,r[n][4]/20);
  d.groups[key].parent=body;
 }
 act(21,d=>{
  const {pose:q,light:l}=d;
  d.take('plume','walker',r=>r[14]==='64647.dat');
  neck(d,'walker');
  const balance=arms(d,'walker');
  for(const j of [1,2]){
   d.take('boot'+j,'walker',r=>r[14]==='381'+(5+j)+'c.dat',2,20,-1.5);
   d.groups['boot'+j].parent='walker';
  }
  d.focus=[0,16,0,20,17];
  return {steps:[
   ['walker','Walk the acrobat across the wire.','rub','beacon'],
   ['plume','Tuck the red plume into her hair.','pin','gaze',true]
  ],win:'A curtsy in the clouds.',draw(t,a,b){
   const bow=wave(d,1,.08,.82),step=sin(8*PI*a),x=7.7*a-3.8;
   const slip=(cue(t,.55,.98)-cue(t,1.35,.72))*(1-a);
   const poise=cue(t,.22,1.4,3.3)*a*(1-b);
   balance(64+38*slip-34*step+62*poise-41*bow,64-45*slip+34*step-25*poise-41*bow);
   q('walker',x-2,abs(step)*.59,0,0,arc(a)*step*6+(1-b)*sin(t*3)*2+9*slip,3*step);
   q('boot1',0,0,0,0,0,17*step-2*bow);q('boot2',0,0,0,0,0,-17*step-2*bow);
   q('gaze',0,0,0,-24+31*a+7*sin(3*t)-33*slip+28*poise,0,29*bow);
   q('plume',(-5.95*(1-b)+x*b)-2,.7*(1-b)+5*arc(b)-.43*bow,1.5*(1-b)-.68*bow,360*b,0,29*bow);
   l('beacon',(.21+.29*pulse(t))*(1-a)+wave(d,0));
  }};
 });
 act(22,d=>{
  const {pose:q,light:l}=d;
  d.take('rider','camel',(_,i)=>i>=1,0,14,0);
  neck(d,'rider');neck(d,'director','look');
  const reins=arms(d,'rider');
  d.focus=[0,15,0,22,17];
  return {steps:[
   ['rider','Lift the rider onto the camel.','land','camel',true],
   ['camel','March the camel left past the pyramids.','tread','Pyramids on rods']
  ],win:'The desert moves behind the rider.',draw(t,a,b){
   const flash=wave(d,1,0,.27),walk=sin(PI*b*7),x=3.1-6*b;
   const y=.48*abs(walk),sit=wave(d,0,0,.44);
   q('Camel puppet',0,0,2.15);
   const hail=cue(t,.06,1.6,4.4),snort=cue(t,1.55,.84,4.4)*(1-a),hat=wave(d,1,.22,.85);
   reins((1-a)*hail*(58+18*sin(13*t))+walk*19,hat*78-14*walk+31*sit);
   q('camel',x,y+.88*snort,0,0,2*walk-5*snort);
   q('rider',x-7.1*(1-a),.15*(1-a)+6*arc(a)+a*y+.7*sit,2.15*(1-a),17*(1-a),2*walk);
   q('gaze',0,0,0,-18+51*a-28*b+8*sin(3*t),0,10*sit+8*walk);
   q('Pyramids on rods',-1.4+2.8*b);
   q('director',0,0,0,5*x,6*flash+8*snort,-7*wave(d,0)-10*hail);
   q('look',0,0,0,-6+12*walk+37*hail,0,10*flash);
   q('camera',0,0,0,Math.atan2(x-6,5)/rad+50,0,8*flash);
   l('camera',2*flash);l('camel',.9*flash);
  }};
 });
 act(23,d=>{
  const {pose:q,light:l}=d;
  const source=[2,0,1][d.round],name='cap'+source;
  const cx=(source-1)*2.5,h=source===1?19:16;
  d.take('jar','flasks',r=>r[2]===50);
  d.take('lamp','Specimen flasks and lamp',r=>r[14]==='86500.dat');
  neck(d,'archivist');
  const sample=arms(d,'archivist');
  return {steps:[
   [name,'Pick the nodding cap. Set it on the right jar.','pop','jar',true],
   ['lamp','Lower the yellow shade over the sample.','glass',name,true]
  ],win:'The whole colony wakes up.',draw(t,a,b){
   const phase=(t%1.63),nod=arc(phase/.5)+arc((phase-.55)/.5);
   for(const i of [0,1,2]){
    if(i===source)continue;
    const answer=wave(d,1,.09*i,.55);
    const sneeze=cue(t,1.35+.38*i,.44)*(1-b);
    q('cap'+i,0,1.8*sneeze+.3*answer,0,0,7*sin(t*2+i)+28*answer-15*sneeze);
    l('cap'+i,.72*answer);
   }
   const ring=wave(d,1),lean=wave(d,0);
   q(name,(2.5-cx)*a,(14-h)*a+3*arc(a),-10*a,0,15*nod*(1-a));
   q('lamp',-2.5*b,7.65*b+3.8*arc(b),-1.5*b);
   const peek=cue(t,.2,1.35)*(1-b),sneeze=cue(t,2.32,.55)*(1-b);
   sample(52*peek+73*sneeze+28*lean,62*sneeze+58*ring);
   q('archivist',0,0,0,0,-6*lean+9*peek,12*ring-14*sneeze);
   q('gaze',0,0,0,-22*a+12*sin(3*t)+32*peek,0,9*lean-13*ring+12*peek);
   l(name,.45*nod*(1-a)+.25*b+.65*ring);l('lamp',.72*b);l('jar',ring);
  }};
 });
 act(24,d=>{
  const {pose:q,light:l}=d;
  d.take('phone','listener',r=>r[14]==='4609.dat');
  neck(d,'listener');
  const reach=arm(d,'listener',1);
  // Each little cap on the switchboard is a separate signal, allowing
  // a call to travel down one bank and an answering beat to travel back.
  for(const j of both)for(let k=9;k>0;k--)d.take('line'+j+'-'+k,'lights'+j,(_,i)=>i===k);
  return {steps:[
   ['horn','Carry the brass horn to the red post.','latch','Receiver and listener',true],
   ['phone','Lift the black receiver to the listener.','pin','gaze',true]
  ],win:'Two hearts answer together.',draw(t,a,b){
   const ring=wave(d,0),swing=wave(d,1,.05,.81);
   q('horn',-4.5*(1-a),1.1*(1-a)+4*arc(a),-2*(1-a),0,6*sin(44*t)*ring);
   q('phone',5.5*(1-b)+.12*b,2*(1-b)+3*arc(b),-2*(1-b)-.68*b,0,52*(1-b)+23*b);
   const call=(cue(t,.1,.44,2.6)+cue(t,.56,.46,2.6))*(1-b);
   reach(44*call+81*ring+43*swing);
   q('listener',0,0,0,0,5*sin(3*t)*(1-b)-9*ring+7*call,9*swing);
   q('gaze',0,0,0,18-34*a+18*b+28*call,0,6*sin(13*t)*b);
   for(const j of both)for(let k=0;k<10;k++){
    const n=k?'line'+j+'-'+k:'lights'+j;
    const x=(j<0?k:9-k),power=arc((t*9%15-x)/3.6)*(j<0?.35+.65*a:b);
    l(n,power*1.65);q(n,0,.49*power);
   }
   l('glass',b*.4*pulse(t));l('horn',ring+.42*b*pulse(t));
  }};
 });
 act(25,d=>{
  const {pose:q,light:l}=d;
  d.take('tripod','Witness cameras',(_,i)=>i<3);
  d.take('witness','Witness cameras',(_,i)=>i>=3&&i<10,-5,5,-5.5);
  neck(d,'witness');
  const signal=arm(d,'witness',1);
  // Both diggers follow the prize before they look across at one another.
  neck(d,'Contested find','west glance');neck(d,'Contested find','east glance');
  d.take('second witness','Witness cameras',(_,i)=>i>=9,5,5,-5.5);
  neck(d,'second witness','second look');
  const reply=arm(d,'second witness',-1);
  return {steps:[
   [['west','tripod'],'Slide the left camera out to the witness.','tread','witness'],
   ['prize','Lift the gold sphere into both hands.','glass','west hand',true]
  ],win:'Two angles. One discovery.',draw(t,a,b){
   const shutter=wave(d,1,0,.26),second=wave(d,1,.24,.27),cheer=wave(d,1,.26,.85);
   const pan=3.7*(1-a);
   q('tripod',pan);q('west',pan,0,0,-36*(1-a),0,-7*shutter);
   q('east',0,0,0,-13*(1-b),0,-7*second);
   const point=cue(t,.1,1.17)*(1-b),answer=cue(t,1.25,1.08)*(1-b);
   signal(61*point+53*cheer);reply(55*answer+47*second);
   q('second witness',0,0,0,-12*answer,7*answer,15*second);
   q('second look',0,0,0,36*point-23*answer,0,12*cheer);
   q('west glance',0,0,0,28*point-12*b,0,24*(1-b)-11*cheer);
   q('east glance',0,0,0,-29*answer+11*b,0,24*(1-b)-11*cheer);
   q('witness',0,0,0,0,-5*a-8*point,12*shutter+2*sin(t*3));
   q('gaze',0,0,0,-19*(1-b),0,22*wave(d,0));
   q('prize',0,-6.4*(1-b)+2.5*cheer,-4.7*(1-b),360*b);
   for(const j of both){
    const n=j<0?'west':'east';q(n+' hand',0,0,0,0,-j*(24*cheer+3*sin(t*4)));
    l(n,j<0?shutter:second);
   }
   l('prize',max(shutter,second));
  }};
 });
 act(26,d=>{
  const {pose:q,light:l}=d;
  d.view=[0,38];d.focus=[0,10,0,20.5,18];
  d.take('dragon','Dragon crest',r=>r[14]==='43900.dat');
  const stroke=[];
  for(let i=0;i<7;i++){
   neck(d,'seat'+i,'head'+i);
   stroke.push(arms(d,'seat'+i));
   d.take('bench'+i,'Rowers',(_,k)=>k<3);
  }
  const left=['head1','seat1','seat0','seat2','seat3'],right=['head5','seat5','seat4','seat6'];
  left.push('bench0','bench1','bench2','bench3');right.push('bench4','bench5','bench6');
  const hand=d.round===1?1:-1;
  return {steps:[
   [hand<0?left:right,hand<0?'Pull the left crew to the right.':'Pull the right crew to the left.','swish'],
   [hand<0?right:left,hand<0?'Pull the right crew to the left.':'Pull the left crew to the right.','splash','dragon']
  ],win:'Seven rowers wake the dragon.',draw(t,a,b){
   const burst=wave(d,1,.07,.81),sprint=ease(d,1,.06,.2);
   for(let i=0;i<7;i++){
    const j=i<4?-1:1,k=j===hand?0:1,w=k===0?a:b;
    const pull=wave(d,k,.055*(i%4),.49);
    const drive=w*(1-sprint)+sprint*(.5+.46*cos(10*d.beat(1)-.29*(i%4)));
    const crouch=i===3?.36:1;
    const count=cue(t,.13+.21*(i<4?i:10-i),.88,3.8)*(1-w);
    stroke[i](53*count+48*drive+18*pull,30*count+46*drive+28*pull);
    const lean=(-6+42*drive-14*pull+2*sin(3*t+i)+9*count)*crouch;
    const slide=-j*(.47+crouch*1.48*drive);
    q('bench'+i,slide);
    q('seat'+i,slide,0,0,0,j*lean);
    q('head'+i,0,0,0,4*sin(t*4+i)-j*24*count,-j*lean*.31,-14*pull-10*count);
   }
   q('dragon',0,2*burst,0,22*cue(t,1.94,1.3)*(1-b),25*burst,0);l('dragon',burst*1.26);
   l('Dragon crest',.4*burst);
  }};
 });
 act(27,d=>{
  const {pose:q,light:l}=d;
  neck(d,'Maker and crucible');
  d.take('glassworker','Maker and crucible',r=>r[14]==='973.dat',-2,6,-2);
  d.groups.gaze.parent=d.groups.pipe.parent='glassworker';
  const j=d.round===1?-1:1;
  return {steps:[
   ['Glass ship','Guide the ship across both fires.','embers','fire'+j],
   ['Glass ship','Carry the hot hull to the red bowl.','glass','bowl',true]
  ],win:'The hull rings as it cools.',draw(t,a,b){
   const x=j*(4*a-2)*(1-b)+3*b,bell=wave(d,1),breathe=sin(5*t);
   q('Glass ship',x,arc(b)*4-4.46*b,-6*b,0,2*breathe*(1-b)+9*bell*sin(28*t));
   const inhale=cue(t,.08,1.26,3.6)*(1-b),blow=cue(t,1.34,1.69,3.6)*(1-b);
   q('glassworker',0,0,0,-5*x,4*blow+8*bell,7*inhale-10*blow);
   q('pipe',0,0,0,-7*x,-6+6*breathe-16*bell+7*inhale);
   q('gaze',0,0,0,-7*x+92*ease(d,1,.14,.48),0,9*bell+3*breathe+12*blow);
   for(const s of both)q('fire'+s,0,.85*blow*(1+.42*sin(t*17+s)));
   for(const s of both)l('fire'+s,.12+(.74+.2*sin(t*14+s))*(1-b)*unit(1-abs(x-2*s)*.42));
   l('Glass ship',.46*a*(1-b)+.88*bell);l('bowl',.75*bell);
  }};
 });
 act(28,d=>{
  const {pose:q,light:l}=d;
  d.take('drink','Six silver bowls',(_,i)=>i===4||i===5);
  d.take('cup','Six silver bowls',r=>r[14]==='3899.dat');
  for(let i=0;i<3;i++)neck(d,'guest'+i,'head'+i);
  const toast=[arm(d,'guest0',1),arm(d,'guest1',-1),arm(d,'guest2',-1)];
  return {steps:[
   [['platform','Six silver bowls','drink','cup'],'Hoist the silver dishes to the rim.','gears'],
   ['drink','Pass the front bowl to the left bank.','swish','guest0',true],
   ['cup','Pass the cup to the front right guest.','drop','guest2',true]
  ],win:'Water on both banks.',draw(t,a,b,c){
   const h=9*a;
   q('lines',0,h*.56);q('platform',0,h);q('Six silver bowls',0,h);
   q('drink',-3*b,h+4.1*b+5*arc(b),.38*b,0,0,-11*wave(d,1));
   q('cup',5*c,h+4*c+5*arc(c),-1.7*c,0,-23*wave(d,2));
   for(let i=0;i<3;i++){
    const j=i?1:-1,bend=wave(d,i===0?1:2,i===1?.24:0,.8);
    const ask=cue(t,.14+i*1.01,.94,4.16)*(1-(i===0?b:c));
    toast[i](ask*(56+14*sin(t*15))+26*bend);
    q('guest'+i,0,0,0,0,j*(8*a+8*bend-8*ask),5*bend);
    q('head'+i,0,0,0,8*sin(2*t+i)+8*c+25*j*ask,0,13*(1-a)-18*bend);
   }
  }};
 });
 act(29,d=>{
  const {pose:q,light:l}=d;
  neck(d,'seller','sell');neck(d,'buyer','buy');
  const deal=arm(d,'seller',-1),bid=arm(d,'buyer',1);
  d.groups.penny.parent='bottle';
  const s=d.round===1?-1:1;
  return {steps:[
   ['Imp','Lure the imp down to the bottle.','puff','bottle',true],
   ['penny','Seal the bottle with the penny.','coin','bottle',true]
  ],win:'The imp missed its chance.',draw(t,a,b){
   const launch=wave(d,0),rattle=wave(d,1),rock=8*rattle*sin(t*33);
   q('Imp',s*(2.8*(1-a)-3*b),5.4*(1-a)+sin(5*t)+5*b+2*rattle,0,360*a-360*b,14*sin(6*t)+rock);
   q('penny',.5-2*b,6*b+5.8*arc(b),0,720*b);
   q('bottle',0,0,0,0,rock);
   const offer=cue(t,.26,1.45,4.1)*(1-b),shake=cue(t,1.47,.95,4.1)*(1-b);
   deal(49*offer+73*rattle);bid(57*shake+68*launch);
   q('buyer',0,0,0,0,5+11*launch-6*rattle-8*shake);
   q('seller',0,0,0,0,-4-10*launch+8*rattle+8*offer);
   q('buy',0,0,0,17*(1-a)+26*sin(15*t)*shake,0,-11+22*a+8*sin(t*15)*rattle);
   q('sell',0,0,0,-20*(1-a),0,-8+21*a-6*sin(t*15)*rattle);
   l('bottle',.8*b+.5*rattle);l('Fairground lamps',.65*rattle);
  }};
 });
 act(30,d=>{
  const {pose:q,light:l}=d;
  return {steps:[
   ['cat','Lead the cat to the lamp.','rub','lamp'],
   ['spider','Run the spider up the silver thread.','latch','Memory cassette']
  ],win:'A story slips out.',draw(t,a,b){
   const step=abs(sin(a*6*PI)),lift=ease(d,1,0,.53),fright=wave(d,1,.13,.58);
   const twitch=cue(t,.1,.59,3.7)+cue(t,.7,.4,3.7),stalk=cue(t,1.1,1.35,3.7)*(1-b);
   const bounce=(arc((t%3.7-2.6)/.52)+.4*arc((t%3.7-3.14)/.33))*(1-b);
   q('cat',6.7*a-1.8*ease(d,1,.13,.55),step*.73+4*fright+1.68*bounce,.7*a,20+53*a-175*ease(d,1,.12,.58)+8*sin(4*t)-63*stalk,0,7*step-11*stalk+12*bounce);
   q('spider',.16*sin(48*b),10.5*b+1.2*twitch*(1-b),3.15*b,47*twitch*(1-b),6*sin(44*b+2*t));
   q('lid',0,0,0,0,0,-76*lift);
   l('lamp',.73*a*(1-lift)+.52*twitch);l('Circuit paths',.57*b);l('Memory cassette',.29*lift+.76*fright);
  }};
 });

 act(51,d=>{
  const {pose:q,light:l}=d;
  d.take('boots','set',r=>['3815b.dat','3816c.dat','3817c.dat'].includes(r[14]));
  d.groups.porter.parent='boots';
  neck(d,'porter');
  const balance=arms(d,'porter');
  return {steps:[
   ['fixed','Slide the left crate out to the tip.','rub','bar'],
   ['prop','Slide the orange crate right to balance.','thump','fixed']
  ],win:'A level load.',draw(t,a,b){
   const left=1.05+3.8*a,right=1.05+3.8*b;
   const angle=3.25*(left-right)+wave(d,0,0,.38)*2+wave(d,1,0,.4)*-4+wave(d,1,.4,.4)*2;
   // All three pivots coincide at the fulcrum. Both contact patches
   // follow the beam through the tilt and the recoil after the snap.
   const slide=(name,x)=>q(name,x*cos(angle*rad),2.5*x*sin(angle*rad),0,0,angle);
   slide('bar',0);slide('fixed',3-left);slide('prop',right);
   q('boots',-2.45);
   const compare=cue(t,.18,1.4)-cue(t,1.7,1.4);
   balance(33+25*compare+2*angle,33-25*compare-2*angle);
   q('porter',0,0,0,-18*compare,-1.12*angle+7*compare,2*sin(3*t)+14*wave(d,1,.21));
   q('gaze',0,0,0,13*a-52*b+3*sin(5*t),-.4*angle,6*sin(t*13)*wave(d,1));
   l('bar',wave(d,1,.25));l('fixed',.43*wave(d,1));
  }};
 });
 act(52,d=>{
  const {pose:q,light:l}=d,side=d.round===1?-1:1;
  neck(d,'crew');neck(d,'runner','star');
  const pump=arms(d,'runner'),mark=arm(d,'crew',1);
  return {steps:[
   ['runner',side>0?'Run the actor to the right.':'Run the actor to the left.','tread'],
   ['prop','Roll the camera after the actor.','gears','runner']
  ],win:'A running close-up.',draw(t,a,b){
   const x=side*(9*a-4.5),shot=wave(d,1,.11,.3),greet=wave(d,1,.21);
   const run=sin(PI*a*12),breath=abs(run);
   const wait=cue(t,.26,1.2,3.9)*(1-a),stretch=cue(t,1.6,1.02,3.9)*(1-a),pose=cue(t,.23,1.6,3.4)*a*(1-b);
   pump(42*run+88*greet+74*stretch,-42*run+72*greet+74*stretch+55*pose);
   mark(56*wait+61*shot+pose*28);
   q('runner',x,.73*breath+2.8*greet,0,-side*60*arc(a),-side*(7*arc(a)+16*greet+4*stretch),0);
   q('star',0,0,0,side*(18*arc(a)+20*(b-a)+3*sin(t*2)-29*wait+32*pose),0,11*shot);
   for(const i of [1,2])q('leg'+i,0,0,0,0,side*(i===1?1:-1)*(20*run+23*greet));
   q('prop',side*(-1.55+4.1*b),.11*abs(sin(PI*13*b)));
   q('crew',0,0,0,-2*x,side*6*arc(b),12*shot);
   q('gaze',0,0,0,-2*x+4*sin(t*2),0,5*sin(t*17)*greet);
   l('prop',shot);l('runner',.46*shot);
  }};
 });
 act(53,d=>{
  const {pose:q,light:l}=d;
  neck(d,'printer');
  const sort=arms(d,'printer');
  return {steps:[
   ['p1','Stack the middle proof on the right.','brush','p2',true],
   [['p0','p3'],'Slide the matching pair to the center.','stamp']
  ],win:'Both rows match.',draw(t,a,b){
   const nod=wave(d,1,.08,.52),reveal=wave(d,0),press=ease(d,1,.07,.32);
   q('printer feet',7,0,0,43);
   const fan=cue(t,.22,1.4,4.35),match=cue(t,1.87,.97,4.35);
   sort(43*fan+35*nod,43*match+35*nod);
   q('printer',0,0,0,0,9*reveal+8*(fan-match),14*nod);
   q('gaze',0,0,0,-24*a+26*b+3*sin(t*3)+31*(fan-match),0,16*nod+8*reveal);
   q('p1',4*curve(2*a-.45),6*curve(2*a)+1.7*arc(a),0,0,-5*arc(a));
   q('p0',4*b);q('p3',-4+4*b, -1.9+2.1*nod*(1-press),-4);
   l('p3',.21+.25*pulse(t)+.5*nod);l('p0',.62*nod);l('p2',.42*reveal);
  }};
 });
 act(54,d=>{
  const {pose:q,light:l}=d;
  neck(d,'operator');
  const test=arms(d,'operator');
  d.view=[0,23];d.focus=[0,10,-2,18.5,13.3];
  return {steps:[
   ['p1','Fit the left plug into the middle socket.','pin','stand1',true],
   ['p3','Lift the last plug to the top socket.','latch','stand3',true]
  ],win:'A pulse through every line.',draw(t,a,b){
   q('operator feet',-7,0,0,-38);
   q('stand3',0,-1.5,-3);
   q('p1',-3.65*(1-a),-7.4*(1-a),-2.2*(1-a),0,0,-90*(1-a));
   q('p3',3.65*(1-b),-1.5-13.4*(1-b),-3-2.2*(1-b),0,0,-90*(1-b));
   for(const j of [0,1,2,3])l('p'+j,1.52*wave(d,1,[.22,.12,.35,0][j],.38)+.65*wave(d,0,.12*j,.32));
   const check=cue(t,.18,.7,3.1)+cue(t,.94,.52,3.1),buzz=wave(d,1,.2);
   test(29*check+56*buzz,69*buzz+35*wave(d,0));
   q('operator',0,0,0,-15*check,-9*wave(d,1,.16),6*sin(3*t)+11*check);
   l('stand0',check*.39*(1-a));l('stand2',check*.39*a*(1-b));
   q('gaze',0,0,0,-17*a+13*b,5*sin(t*3),13*a-28*b+14*wave(d,1,.32));
  }};
 });
 act(55,d=>{
  const {pose:q,light:l}=d;
  neck(d,'coach');
  for(const i of [0,1]){
   const key='guest'+i, x=i?1.5:-1.6;
   const rows=d.groups.set.rows,idx=rows.findIndex(r=>r[14]==='973.dat');
   d.take(key,'set',(_,k)=>k>=idx&&k<idx+7,x,5,1);
   neck(d,key,'look'+i);
  }
  const direct=arms(d,'coach'),extras=[arm(d,'guest0',-1),arm(d,'guest1',1)];
  return {steps:[
   ['cue','Lift the cue card to the director.','brush','coach',true],
   [['lens','cam'],'Slide the camera between the guests.','tread','guest0']
  ],win:'They both turn on cue.',draw(t,a,b){
   const cut=wave(d,1,.05,.34),read=wave(d,0,.04);
   const places=cue(t,.1,1.44,5)*(1-b);
   direct(63*places+35*cut,49*places+35*cut);
   q('coach',-1,0,-1.38,-18*places,0,5*read);
   q('gaze',0,0,0,13*sin(3*t)-12*read,0,21*(1-a)+18*cut);
   q('cue',-4.9+2.4*a,-6.75+5.4*a-3*cut,-1.75,0,11*arc(a));
   q('cam',5.3*b);q('lens',5.3*b,0,0,-43*b,0,-4*cut);
   for(const i of [0,1]){
    const doubleTake=wave(d,1,.2*i,.55),late=cue(t,1.37+.86*i,1.07,5)*(1-b);
    extras[i](late*58+35*doubleTake);
    q('guest'+i,0,0,0,0,(i?1:-1)*(9*doubleTake+7*late),6*sin(4*t+i));
    q('look'+i,0,0,0,-21*a+(i?-21:56)*b,0,14*doubleTake+8*read);
   }
   l('lens',cut);l('cue',read*.48);
  }};
 });


 act(56,d=>{
  const {pose:q,light:l}=d,s=d.round===1?-1:1;
  for(let i=0;i<3;i++)neck(d,'voice'+i,'head'+i);
  const speak=[0,1,2].map(i=>arms(d,'voice'+i));
  return {steps:[
   ['prop',s>0?'Hand the mic to the right.':'Hand the mic to the left.','swish',s>0?'voice2':'voice0',true],
   ['prop','Pass it all the way across.','pop',s>0?'voice0':'voice2',true],
   ['prop','Give the middle guest the last word.','pin','voice1',true]
  ],win:'All three stories recorded.',draw(t,a,b,c){
   const x=s*4*(a-2*b+c),relay=arc(a)-arc(b)+arc(c);
   q('prop',x+.88,1.22*a+2.1*abs(relay),-.34*a,0,13*s*relay,-10*a);
   for(let i=0;i<3;i++){
    const j=i-1,step=j===0?2:j===s?0:1;
    const speaking=unit(1-abs(x-4*j)/3.1)*a,answer=wave(d,step,0,.53);
    const bow=wave(d,2,.18+.09*i,.63),look=unit((4*j-x)/4+.5)-.5;
    const interrupt=cue(t,.04+step*1.4,1.56,5.5)*(1-speaking);
    const accent=cue(t,.18+.21*i,.54,1.29)*speaking;
    speak[i](i===0?45*accent:48*interrupt+35*accent,i===0?57*interrupt:22*accent+31*answer);
    q('voice'+i,0,0,0,32*look,6*speaking*sin(t*8)-j*10*answer-6*interrupt,16*bow+6*speaking-10*accent);
    q('head'+i,0,0,0,34*look-24*interrupt,4*sin(3*t+i),speaking*10*sin((11+i)*t)-16*answer);
    l('voice'+i,.3*answer);
   }
  }};
 });
 act(57,d=>{
  const {pose:q,light:l}=d;
  neck(d,'potter');
  const brace=arms(d,'potter');
  d.focus=[0,15.5,-1.3,16,16];
  return {steps:[
   ['prop','Move the mallet over the short pot.','swish','rim'],
   ['prop','Drive it down to pop the rim.','crunch','p0'],
   ['rim','Fit the fallen rim back on the pot.','glass','p0',true]
  ],win:'A clean break and a perfect fit.',draw(t,a,b,c){
   const rebound=ease(d,1,0,.48),shock=wave(d,1,0,.48),split=curve((b-.84)/.16),tap=wave(d,2,0,.3);
   q('prop',-3*a+3*rebound,4-8*b+8*rebound,0,0,-6*arc(a)+12*shock);
   q('p0',0,0,0,0,5*shock-4*tap);
   const u=split*(1-c);
   q('rim',-2*u,-9*u+4.6*arc(split)+6*arc(c),-4.15*u,0,360*(split+c));
   q('p1',0,0,0,0,6*shock*sin(24*t));
   for(let i=0;i<6;i++)q('a'+i,0,i*.27*wave(d,1,.025*i,.32));
   const measure=(cue(t,.21,.68,3.2)+cue(t,.9,.67,3.2))*(1-b);
   brace(30*measure+62*shock+26*tap,17*measure+76*shock+29*tap);
   q('potter',0,0,0,16*a+13*measure,12*shock,-18*shock+11*tap+9*measure);
   q('gaze',0,0,0,14*u,0,8*a+5*sin(3*t)+22*shock-16*tap);
   l('rim',.6*tap);l('p1',.5*shock);
  }};
 });
 act(58,d=>{
  const {pose:q,light:l}=d,start=d.round===1?1:0,side=start?-1:1;
  const from='w'+start, to='w'+(1-start),posts=[],markers=[];
  for(const s of both)neck(d,'gardener'+s,'look'+s);
  const hail=both.map(s=>arms(d,'gardener'+s));
  for(let i=0;i<2;i++)for(let j=0;j<4;j++)posts.push(['pole'+i+j,i*6-3,6+3*j]);
  // Rebuild the eight original round bricks into two measuring rods.
  // Each cap marks a different fill height. No water is created or lost.
  for(let i=0;i<2;i++){
   const s=i*2-1,n=i===start?2:6;
   for(let j=0;j<n;j++){
    const [name,x,h]=posts.shift();
    markers.push([name,s*(j?5.5:4.5)-x,(j?3*j+3:6)-h,j?-.6:-1.6]);
   }
   markers.push(['stand'+i,2*s],['mark'+i,2.5*s,3*n+1-16,.5]);
  }
  return {steps:[
   [from+'3',side>0?'Carry water to the right garden.':'Carry water to the left garden.','bubble',to+'3',true],
   [from+'2','Move one more blue brick to reach the mark.','splash','mark'+(1-start),true],
   ['lever',side>0?'Pull the pump handle to the right.':'Pull the pump handle to the left.','claw']
  ],win:'Both gardens have water.',draw(t,a,b,c){
   for(const target of markers)q(...target);
   const spray=wave(d,2,0,.62);
   for(let i=0;i<2;i++){
    const s=2*i-1,gift=wave(d,0,.02*i)+wave(d,1,.1*i);
    const scoop=cue(t,.2+1.68*i,1.42,4.31)*(1-c);
    hail[i](32*scoop+21*gift+71*spray,61*scoop+72*spray);
    q('gardener'+s,2.5*s,spray*2.3,0,s*(18-17*scoop),0,0);
    q('look'+s,0,0,0,s*9*sin(t*3),s*12*gift,-22*spray+9*gift);
    l('mark'+i,1+spray);
    for(let j=0;j<4;j++){
     const k='w'+i+j;
     const p=k===from+'3'?a:k===from+'2'?b:0;
     q(k,6*side*p,-3+(j===3?3:9)*p+7*arc(p),0,180*p);
     l(k,.89*wave(d,2,.07*j,.42));
    }
   }
   q('prop',0,0,-3);
   q('lever',0,0,-3,0,side*(52-104*c-5*spray));
  }};
 });
 act(59,d=>{
  const {pose:q,light:l}=d;
  neck(d,'merchant');
  const haggle=arms(d,'merchant');
  return {steps:[
   ['p0','Add the single coin to the pair.','coin','p1',true],
   ['bottle','Slide the bottle left to the buyer.','glass',null,true]
  ],win:'Three coins on each side.',draw(t,a,b){
   const delight=wave(d,0,.04),sold=wave(d,1,.14);
   q('p0',4*a,2.5*a+4.2*arc(a),0,540*a,38*arc(a));
   q('bottle',-4*b,2.6*arc(b),-1.2*b,180*b,9*arc(b));
   const counting=cue(t,.1,.48)+cue(t,.63,.48)+cue(t,1.19,.62);
   haggle(32*counting+53*delight,45*cue(t,2.1,1.53)+60*sold);
   q('merchant',0,0,0,14*counting,-10*delight+9*sold,11*sold+8*counting);
   q('gaze',0,0,0,-31*a+46*b+6*sin(2*t),0,7+11*delight*sin(t*15)-15*sold);
   l('p2',.7*delight);l('bottle',.58*sold);
  }};
 });
 act(60,d=>{
  const {pose:q,light:l}=d,s=d.round===1?-1:1;
  neck(d,'librarian');
  const conduct=arms(d,'librarian');
  return {steps:[
   ['prop','Slide the tape to the center of the deck.','latch','p1'],
   ['p1',s>0?'Drag the yellow shuttle right to play.':'Drag the yellow shuttle left to play.','gears',s>0?'p2':'p0']
  ],win:'A voice from the archive.',draw(t,a,b){
   const sing=wave(d,1,.09,.96),vibe=sin(d.beat(1)*17)*sing;
   q('librarian feet',-3.82,0,0,-13);
   const hum=cue(t,.13,2.53,4.76),beat=sin(t*6.72)*hum;
   conduct(28+26*beat+42*sing,26-26*beat+51*sing);
   q('librarian',0,0,0,16*beat,10*vibe+4*sin(3*t)+6*beat,12*wave(d,0));
   q('gaze',0,0,0,22-14*a-8*b,0,14*vibe-13*sing);
   q('prop',4.1*s*(a-1),0,0);
   q('p0',-1);q('p2',1);
   q('p1',s*(5.6*b-2.8),0,0,0,-540*b*s);
   for(let i=0;i<3;i++)l('p'+i,1.4*wave(d,1,.12*i,.36)+wave(d,1,.78-.1*i,.32));
   l('prop',.24*sing+.43*wave(d,0));
  }};
 });
})();


;const wardrobe=[[[1,0,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,29,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp02.dat"],[1,0,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"12890.dat"],[1,29,-15.552,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,29,15.552,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,0,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,4,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp02.dat"],[1,0,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"12890.dat"],[1,4,-15.552000000000007,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192000000006,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,4,15.552000000000007,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,28,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,28,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,28,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,1,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp03.dat"],[1,272,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"11303c01.dat"],[1,1,-15.552,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,1,15.552,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,28,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,28,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,28,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,14,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp0e.dat"],[1,15,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"87995.dat"],[1,14,-15.552000000000007,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,14,15.552000000000007,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057000000006,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,0,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,25,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp01.dat"],[1,191,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"30287.dat"],[1,25,-15.552,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,25,15.552,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,0,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,3,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp01.dat"],[1,191,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"30287.dat"],[1,3,-15.552000000000007,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192000000006,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,3,15.552000000000007,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,28,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,28,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,28,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,17,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp0e.dat"],[1,15,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"87995.dat"],[1,17,-15.552,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,17,15.552,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,0,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,3,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp02.dat"],[1,0,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"12890.dat"],[1,3,-15.552,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192,-54.515625,-19.118409999999997,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,3,15.552,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057,-50.234930000000006,-16.259185000000002,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,0,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,15,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp02.dat"],[1,0,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"12890.dat"],[1,15,-15.552,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,15,15.552,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,272,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,272,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,272,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,25,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp01.dat"],[1,70,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3901.dat"],[1,25,-15.552000000000007,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192000000006,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,25,15.552000000000007,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,0,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,0,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,3,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp02.dat"],[1,0,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"12890.dat"],[1,3,-15.552,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,3,15.552,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]],[[1,28,0.0,-40.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3815b.dat"],[1,28,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3816c.dat"],[1,28,0.0,-28.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3817c.dat"],[1,15,0.0,-72.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"973.dat"],[1,14,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"3626bp03.dat"],[1,272,0.0,-96.0,0.0,1.0,0.0,0.0,0.0,1.0,0.0,0.0,0.0,1.0,"11303c01.dat"],[1,15,-15.552000000000007,-63.0,0.0,0.985467,-0.137424,-0.099844,0.169866,0.79726,0.579243,0.0,-0.587785,0.809017,"3818.dat"],[1,14,-22.088192,-54.515625,-19.11841,0.985467,-0.167774,0.026573,0.169866,0.973335,-0.154161,0.0,0.156434,0.987688,"3820.dat"],[1,15,15.552000000000007,-63.0,0.0,0.985467,0.157497,0.063633,-0.169866,0.913709,0.369163,0.0,-0.374607,0.927184,"3819.dat"],[1,14,22.826057000000006,-50.23493,-16.259185,0.985467,0.156362,-0.066372,-0.169866,0.907127,-0.385053,0.0,0.390731,0.920505,"3820.dat"]]];
const casting=[null,[[],"Practice pearl","32474.dat",15,-4.5,-0.4625,0.5],[[],"Heat cell","3062b.dat",25,0.5,-1.2,0.5],[[[5,5,-1.5,0.0]],"Pinion","3647.dat",297,-0.5,-0.6215,1.5],[[[7,4,-4.5,-0.4]],"Sunstone","30153.dat",41,2.5,-0.7,-4.5],[[[8,5,3.5,0.0]],"Truffle","15470.dat",308,4.5,0.0,1.5],[[[9,5,-3.5,0.0]],"Hub","3647.dat",72,2.5,-0.6215,-0.5],[[],"Tin mug","3899.dat",179,4.5,-1.2,-4.5],[[[0,5,-1.5,0.0]],"Blossom","24866.dat",25,1.5,-1.2,-4.5],[[[5,-2,-5.5,0.0]],"Pylon","4589.dat",36,-0.5,-1.2,-4.5],[[[4,1,-5.5,-0.4]],"Beacon","3062b.dat",46,1.5,-1.6,0.5],[[],"Snowball","32474.dat",15,-2.5,-1.2625,-2.5],[[],"Tomato","32474.dat",4,-4.5,-0.4625,-4.5],[[],"Bobbin","3062b.dat",29,-1.5,-1.6,3.5],[[],"Buoy","32474.dat",14,-5.5,-0.4625,-2.5],[[[10,-3,-6.5,0.0]],"Music box","3005.dat",320,2.5,-1.2,-3.5],[[[4,4,-5.5,0.0],[5,-4,-5.5,0.0]],"Cinder","32474.dat",4,-1.5,-0.4625,-4.5],[[[5,6,-1.5,0.0]],"Moon rock","30153.dat",11,2.5,-0.3,-3.5],[[[4,-6,-5.5,0.0]],"Fuse","3062b.dat",15,0.5,-1.2,-4.5],[[[11,-5,-2.5,-0.8],[2,4,-1.5,-0.8]],"Lens","30153.dat",47,2.5,-1.1,-2.5],[[[4,5,1.5,0.0]],"Escapement","3647.dat",142,-1.5,-0.6215,-2.5],[[[11,-2,-5.5,0.0]],"Juggling ball","32474.dat",4,5.5,-1.2625,-2.5],[[],"Marker cone","4589.dat",41,0.5,-1.2,-2.5],[[[10,-5,-2.5,-0.4]],"Specimen","15470.dat",47,-4.5,-0.4,-4.5],[[[0,3,-6.5,0.0]],"Relay","3005.dat",46,0.5,-1.2,-3.5],[[],"Ruby","30153.dat",41,-0.5,-0.3,0.5],[[],"Float","32474.dat",14,-3.5,-0.4625,-0.5],[[[5,6,-2.5,-0.4]],"Glass drop","30153.dat",47,-1.5,-0.7,-3.5],[[],"Water cup","3899.dat",320,3.5,-1.2,1.5],[[],"Token","98138.dat",297,-2.5,-1.2,-4.5],[[[9,-6,-2.5,0.0],[10,1,-6.5,0.0]],"Yarn","32474.dat",4,-5.5,-0.4625,-4.5],[[],"Ink pad","3005.dat",320,-2.5,-1.2,1.5],[[],"Signal cone","4589.dat",36,-3.5,-1.6,2.5],[[[1,5,-5.5,0.0]],"Spare cog","3647.dat",71,1.5,-0.6215,0.5],[[[3,5,-3.5,-0.4]],"Rose","24866.dat",25,1.5,-0.4,0.5],[[[6,-5,-3.5,0.0]],"Parcel","3005.dat",19,-2.5,-1.2,2.5],[[],"Spare gear","3647.dat",72,-3.5,-0.6215,-0.5],[[],"Coffee","3899.dat",320,0.5,-1.2,4.5],[[[2,5,-4.5,0.0]],"Stamp","3070b.dat",4,3.5,-0.4,-4.5],[[[5,5,-4.5,0.0]],"Carry on","3005.dat",41,3.5,-1.2,-4.5],[[[4,4,-3.5,0.0]],"Can","3062b.dat",4,2.5,-1.2,-4.5],[[[1,-5,-5.5,0.0]],"Battery","3062b.dat",14,0.5,-1.2,0.5],[[],"Sprocket","3647.dat",72,-3.5,-0.6215,3.5],[[[6,-5,-5.5,0.0]],"Spool","3062b.dat",29,-1.5,-1.2,0.5],[[],"Float","32474.dat",14,-3.5,-0.4625,0.5],[[[5,-5,-5.5,0.0]],"Bulb","32474.dat",15,0.5,-0.4625,0.5],[[[4,-5,-3.5,0.0]],"Traffic cone","4589.dat",36,-4.5,-1.2,2.5],[[[5,-5,-6.5,0.0],[4,4,-6.5,0.0]],"Signal light","3062b.dat",46,-4.5,-1.2,-4.5],[[[4,-4,-2.5,0.0]],"Counterweight","3005.dat",72,3.5,-1.2,-1.5],[[[5,-5,-4.5,0.0],[4,4,-4.5,0.0]],"Buoy","32474.dat",4,-4.5,-0.4625,-2.5],[[[2,4,-3.5,0.0]],"Stopwatch","98138.dat",14,-5.5,-0.4,-4.5],[[[5,5,-4.5,0.0]],"Ballast","3005.dat",134,3.5,-1.2,1.5],[[],"Stunt ball","32474.dat",4,0.5,-0.4625,3.5],[[[8,-5,-5.5,0.0]],"Ink block","3005.dat",41,0.5,-1.2,0.5],[[[4,5,-5.5,0.0]],"Spare plug","3062b.dat",25,1.5,-1.2,0.5],[[],"Film can","3062b.dat",134,5.5,-1.2,-0.5],[[],"Coffee mug","3899.dat",320,2.5,-2.0,-0.5],[[[1,-5,-5.5,0.0]],"Clay lump","15470.dat",308,-0.5,0.0,0.5],[[],"Seed","24866.dat",2,-4.5,-0.4,1.5],[[[6,-5,-6.5,0.0]],"Lucky stone","30153.dat",11,-1.5,-0.3,0.5],[[[7,4,-2.5,0.0]],"Spare reel","3062b.dat",323,2.5,-1.2,-3.5]];

;// Casting data reuses ten-part outfits from the installed LDraw library.
// Each new instance has its own body, head, pin axes and collision IDs.
function roundUp(d){
 const [extras,label,file,color,u,y,v]=casting[d.i];
 extras.forEach(([kit,x,z,h],n)=>{
  const body='Understudy '+(n+1);
  d.group(body,x,-h*2.5,z);
  for(const r of wardrobe[kit])d.part(r[14],r[1],x+r[2]/20,-(h*20+r[3])/8,z+r[4]/20,r.slice(5,14));
  const part=d.groups[body].rows[4];
  d.groups[body].rows.forEach((r,j)=>r.castID=20000+n*10+j);
  d.take(body+' face',body,(_,j)=>j===4||j===5,x,-part[3]/8,z).parent=body
 });
 d.ball='Pass - '+label;d.group(d.ball,u,-y*2.5,v);
 d.part(file,color,u,-y*2.5,v);
}

;// The second beat belongs to the set. Each row specifies the warning sound,
// the actual group that can spill, its release direction, and the payoff.
// A negative delay would be a bug: every first mishap must allow a rescue.
const secondBeats=[null,
 ['creak','crown','pop','gurgle',1.9],
 ['fizz','wick2','fan','snap',1.6],
 ['ratchet','nearGear','roll','tin',1.9],
 ['chink','plume','fan','swipe',2.2],
 ['squeak','sweet0 sweet1 sweet2','rain','roll',1.8],
 ['windup','eyes','pop','rumble',2.1],
 ['scuff','keys','pop','tin',1.95],
 ['swipe','wing2 wing1','fan','squeak',2.15],
 ['ratchet','wheel4 wheel7','roll','rumble',1.7],
 ['fizz','aqua red','fan','gurgle',1.85],
 ['fizz','frost','rain','snap',1.8],
 ['ratchet','fruit0 fruit2','rain','squeak',1.7],
 ['unzip','handle-1 handle1','roll','click',1.7],
 ['windup','visor1 visor2','pop','gurgle',2],
 ['chink','key1 key2','rain','tin',1.95],
 ['rumble','other puff smoke','pop','slam',1.55],
 ['fizz','EVA warning','pop','click',1.65],
 ['creak','fan1','roll','unzip',1.75],
 ['gurgle','crest1 crest3 crest5','fan','drip',1.75],
 ['ratchet','pinion-1 pinion1','roll','tin',1.85],
 ['creak','plume','fan','swipe',2.2],
 ['shutter','Pyramids on rods','pop','rumble',2.3],
 ['squeak','cap0 cap1 cap2','pop','chink',1.7],
 ['ding','glass','fan','scratch',2.1],
 ['shutter','tripod','roll','shutter',1.9],
 ['creak','Dragon crest','pop','gurgle',2.2],
 ['fizz','fire-1','pop','chink',1.65],
 ['gurgle','cup','fan','drip',2.1],
 ['tin','penny','roll','ding',1.8],
 ['ratchet','lid','pop','scratch',2],
 ['slam','ink','pop','click',1.75],
 ['creak','rim0 rim1','roll','rumble',2.2],
 ['windup','p0 p2','roll','tin',1.9],
 ['fizz','rail','pop','snap',2.2],
 ['creak','case2','fan','slam',2],
 ['squeak','bike','roll','clatter',2.3],
 ['drip','cup-4 cup4','fan','spill',1.85],
 ['swipe','paper','fan','scuff',2],
 ['rumble','load','rain','slam',1.55],
 ['creak','roller2 roller4','roll','tin',1.75],
 ['click','beacon','pop','ding',1.85],
 ['tin','p0 p2','fan','tools',1.7],
 ['unzip','button','pop','roll',1.95],
 ['gurgle','set','pop','drip',2.1],
 ['fizz','lamp1','pop','chink',1.85],
 ['rumble','tire0 tire1','roll','slam',1.9],
 ['ding','clear0 clear1','pop','scratch',1.65],
 ['ratchet','stops','rain','slam',1.95],
 ['gurgle','p0','fan','drip',1.75],
 ['shutter','finish','fan','swipe',2.05],
 ['creak','bar','roll','slam',2],
 ['shutter','set','pop','scratch',1.8],
 ['scuff','p2 p3','fan','slide',1.85],
 ['fizz','p0 p2','pop','snap',1.6],
 ['shutter','cam','roll','scratch',1.85],
 ['scratch','prop','pop','bonk',2.25],
 ['chink','p0 rim','rain','spill',1.65],
 ['gurgle','w10 w11 w12 w13','rain','drip',1.85],
 ['tin','p0 p1','fan','clatter',1.6],
 ['ratchet','p0','roll','scratch',1.8]
];
// 80..123 are the new, individually trimmed takes. Other IDs use the
// established cast's short replies. The two sides of the house alternate.
const mishapLines=[
 67,80,66,81,68,82,66,83,119,84,
 80,85,61,86,118,87,119,88,96,89,
 119,90,96,91,104,92,80,93,97,94,
 118,95,114,96,113,97,108,98,117,99,
 68,100,110,101,120,102,84,103,113,104,
 121,105,85,106,104,107,121,108,120,109
];
function ensemble(d,cast){
 const [warning,targets,kind,payoff,delay]=secondBeats[d.i];
 const now=()=>d.t;
 const people=cast.map((f,i)=>f.person?i:-1).filter(i=>i>=0);
 const lead=people[0]??0;
 const valid=n=>n>=0&&n<cast.length?n:lead;
 const who=name=>{
  const i=cast.findIndex(f=>f.face===name||f.body===name);
  if(i>=0)return i;
  const j=cast.findIndex(f=>d.groups[f.face]?.parent===name||d.groups[f.body]?.parent===name);
  return j>=0?j:lead
 };
 const other=n=>people.find(i=>i!==n)??(cast.length>1?(n+1)%cast.length:n);
 const mem=cast.map((f,j)=>({grabs:0,taps:0,crashes:0,saves:0,last:-1,guard:0,rate:[1.06,.92,1.14,.98,1.1][(d.i+j)%5]}));
 const xAt=j=>cast[j].at??d.groups[cast[j].face].pivot[0];
 let calls=[],effects=[],busy=-1,priority=-1,scare=null,look=null,held=null,sequence=0,repeat=0,chain=null,lastRescue=-3,lastBump=-3,lastSpill=-3,history=[];
 function trace(type,data){
  history.push([+d.t.toFixed(3),type,data]);if(history.length>42)history.shift()
 }
 const fx=(sound,x=0,power=1,rate=1,wait=0)=>{
  if(wait){effects.push({sound,x,power,rate,t:d.t+wait});return}
  d.hit(x,power,rate,2,'fx/'+sound)
 };
 const line=(j,id,wait,rank,ttl=1.05,tag='')=>{
  j=valid(j);
  const due=d.t+wait;
  calls=calls.filter(v=>!(v.tag===tag&&tag&&v.rank<=rank));
  if(calls.length<10)calls.push({j,id,due,rank,expiry:due+ttl,tag})
 };
 function attend(j,power=.7,x=xAt(j)){
  look={j,x,t:d.t,until:d.t+1.15,power};
  for(let i=0;i<cast.length;i++){
   if(i===j)continue;
   const f=cast[i],dist=Math.abs(xAt(i)-x);
   f.brace=d.t+.055+Math.min(.28,dist*.023);f.flinch=power/(1+dist*.11);f.away=xAt(i)<x?-1:1
  }
 }
 function tell(h){
  const f=cast[h.j],m=mem[h.j],id=h.id;
  f.talk=d.t;f.end=d.t+(id>=80?1.54/m.rate:id===60?.4:id===68?.4:1.13/m.rate);m.last=id;
  priority=h.rank;busy=f.end+.13;
  d.hit(xAt(h.j),.4,1,0,'voice/'+id+'/0/'+m.rate+'/'+h.rank);
  trace('say',[h.j,id])
 }
 function tap(j,dir,power,kind){
  j=valid(j);const m=mem[j];
  if(kind===1){
   m.taps++;
   if(m.taps>1)attend(j,.48+.18*Math.min(4,m.taps));
   const ids=[68,69,62,63,72];
   line(j,m.taps===3?115:ids[(j+d.i+m.taps)%ids.length],.36,1,.28,'tap');
   return
  }
  m.crashes++;attend(j,power);
  if(held||scare||d.t-lastRescue<1.8||d.t-lastBump<.75||d.t<lastSpill+.6)return;
  lastBump=d.t;
  const hurt=power>.76?[60,118,66,62]:[64,67,65,68];
  line(j,hurt[(m.crashes+j)%hurt.length],.035,3,.55,'bump')
 }
 function hold(j,part,x){
  calls=calls.filter(h=>!['tap','bump','lift','reply'].includes(h.tag));
  if(j<0){held=null;return}
  j=valid(j);const m=mem[j];m.grabs++;
  held={j,at:d.t,turn:0,dx:0,sign:0,x,said:false};
  const id=m.grabs===2?115:m.grabs>=3?(m.grabs%2?123:79):part==='head'?110:part==='arm'?111:part==='foot'?112:113;
  line(j,id,.29,5,1.15,'lift');attend(j,.4,x);trace('grab',[j,part,m.grabs])
 }
 function steer(x){
  if(!held)return;
  const dx=x-held.x;held.x=x;
  if(Math.abs(dx)<.19)return;
  if(held.sign&&held.sign!==Math.sign(dx))held.turn++;
  held.sign=Math.sign(dx);
  if(!held.said&&held.turn>=3){
   line(held.j,114,.05,5,1.85,'spin');held.said=true;trace('dizzy',held.j)
  }
 }
 function toss(j,v,x){
  held=null;chain=null;
  if(v<4.1)return;
  calls=calls.filter(h=>h.tag!=='lift');
  const n=valid(j),w=other(n);
  fx(v>14?'swipe':'scuff',x,.8,1.12);
  if(v>9)line(j>=0&&v<16?n:w,j>=0&&v<16?116:v>20?119:117,0,3,.55,'flight');
  attend(n,Math.min(1.3,v*.073),x);
  trace('throw',+v.toFixed(1))
 }
 function impact(j,x,power){
  if(j<0)return;
  tap(j,x>0?-1:1,power,2)
 }
 function spread(j,x,peopleHit,parts){
  if(!chain||d.t-chain.at>1.2)chain={at:d.t,people:0,parts:0,stage:0};
  chain.people+=peopleHit;chain.parts+=parts;
  const level=chain.people>=2||chain.parts>=5?2:chain.parts>=2||chain.people?1:0;
  if(level<=chain.stage)return;
  chain.stage=level;const witness=other(valid(j));
  attend(valid(j),level===2?1.42:.83,x);
  fx(level===2?'clatter':'run',x,level===2?.85:.5,1.07,.08);
  if(!held&&!scare&&d.t-lastSpill>1.1&&d.t-lastRescue>1.7){
    line(witness,level===2?121:chain.people?117:120,.19,4,1.25,'spill');
    lastSpill=d.t
  }
  trace('cascade',[level,chain.people,chain.parts])
 }
 function incident(){
  const [source,target,rescue]=d.pair(d.side);
  const j=who(d.i===1?source:target),w=other(j),x=xAt(j);
  const n=++repeat;
  calls=[];effects=[];held=null;
  scare={at:d.t,deadline:d.t+delay*(n===1?1:.76),j,w,x,fired:false};
  attend(j,1.6,x);
  const id=n===1?mishapLines[d.i-1]:n%2===0?123:115;
  line(j,id,.09,7,.9,'scene');
  fx(warning,x,1.36,1.05,.12);
  trace('mishap',[j,id])
 }
 function rescued(){
  if(!scare)return;
  const {j,w,x,fired}=scare;scare=null;
  mem[j].saves++;lastRescue=d.t;
  calls=calls.filter(v=>v.tag!=='panic'&&v.tag!=='reply');
  effects=[];
  fx(fired?'ratchet':'ding',x,.8,1.12,.21);
  const replies=fired?[118,123,66,76,79]:w===j?[75,72,76]:[122,75,77,74];
  line(fired?j:w,replies[(d.i+Math.floor(d.i/8)+mem[j].saves-1)%replies.length],.31,5,1.42,'reply');
  trace(fired?'late':'saved',j)
 }
 function reset(){
  calls=[];effects=[];held=null;chain=null;look=null;
  if(scare)scare.fired=true
 }
 function tick(){
  const t=d.t;
  if(scare&&d.trouble&&!scare.fired){
   const s=scare;
   if(t>=s.deadline){
    s.fired=true;sequence++;
    const side=d.side||1;
    d.scatter?.(d.groups[targets]?[targets]:targets.split(' '),kind,side,sequence);
    fx(payoff,s.x,1.7,.93);
    attend(s.j,1.34,s.x);
    const reply=({1:120,2:67,8:119,11:117,12:119,16:119,18:106,22:105,24:91,26:101,28:108,44:108,49:101,54:106,56:105,58:108,60:96})[d.i]??(kind==='rain'?119:kind==='roll'?120:kind==='fan'?117:121);
    line(s.w,reply,.13,4,1.6,'panic');
    trace('aftershock',targets)
   }else if(!s.warned&&t>=s.deadline-.57){
    s.warned=true;fx(warning,-s.x,.65,1.37);
    const f=cast[s.w];f.brace=t;f.flinch=1.2;f.away=s.x<0?1:-1
   }
  }
  while(effects.some(h=>h.t<=t)){
   const k=effects.findIndex(h=>h.t<=t),v=effects.splice(k,1)[0];
   fx(v.sound,v.x,v.power,v.rate)
  }
  if(d.step===d.steps.length){calls=[];return}
  if(!calls.length)return;
  calls=calls.filter(h=>t<=h.expiry);
  let best=null;
  for(const h of calls)if(t>=h.due&&(!best||h.rank>best.rank))best=h;
  if(!best||t<busy&&!(best.rank>=6&&priority<best.rank))return;
  calls=calls.filter(h=>h!==best&&h.rank>=best.rank);
  tell(best)
 }
 function playEyes(i){
  const t=now(),f=cast[i],dt=t-f.brace;
  const gaze=look&&t<look.until&&i!==look.j?Math.sign(look.x-xAt(i))*36:null;
  const flinch=dt>=0&&dt<.9?Math.sin(Math.min(1,dt/.18)*Math.PI/2)*Math.exp(-Math.max(0,dt-.18)*4.6)*f.flinch:0;
  const guard=look&&t<look.until&&i!==look.j&&mem[i].crashes>0?Math.min(1,mem[i].crashes*.3):0;
  return {gaze,flinch:flinch*(1+guard)}
 }
 return {history,mem,line,attend,trace,fx,tick,tap,hold,steer,toss,impact,spread,incident,rescued,reset,playEyes,
  get speaking(){return busy>d.t},get count(){return sequence}}
}


;// A company member is an existing head, creature, or expressive mechanism.
// Each response is timed in simulation seconds, including during replay.
function company(d){
 const G=d.groups,cast=[],special={
  1:['eye1','eye-1','arm1','arm-1'],3:['head'],6:['dog'],8:['chick','crane'],
  11:['jaw1','jaw-1'],16:['smoke','other puff'],19:['iris'],22:['camel'],
  29:['Imp'],30:['cat','spider'],47:['train','clear0','clear1'],49:['bridge','p0','p2'],50:['prop']
 };
 const add=(face,body=face,person=false)=>{
  if(G[face]?.rows.length)cast.push({face,body,person,hit:-20,talk:-20,end:-20,dir:1,power:0})
 };
 for(const f of special[d.i]||[])add(f);
 for(const [body,g] of Object.entries(G)){
  const heads=g.rows.filter(r=>/^3626/.test(r[14]));
  for(const r of heads){
   if(g.thaw||g.rows.length<=3){add(body,g.parent||body,true);continue}
   const idx=g.rows.indexOf(r),cap=g.rows[idx+1],last=cap&&!/^38(18|19|20)/.test(cap[14])&&Math.abs(cap[2]-r[2])<7&&Math.abs(cap[4]-r[4])<7?idx+1:idx;
   const name='portrait '+r.original;
   d.take(name,body,(_,k)=>k>=idx&&k<=last,r[2]/20,-r[3]/8-3,r[4]/20).parent=body;
   add(name,body,true)
  }
 }
 if(!cast.length)throw Error('No performers '+d.i);
 const {sin,cos,exp,PI}=Math;
 const company=d.company=ensemble(d,cast);
 let quiet=0,focus=0,lastBeat=-1;
 const nudge=(name,h,yaw,roll,pitch,x=0)=>{
  const [a,b,c,z,r,p]=d.poses[name]||[0,0,0,0,0,0];
  d.pose(name,a+x,b+h,c,z+yaw,r+roll,p+pitch)
 };
 function speak(index,clip,delay=0){
  const f=cast[index],x=G[f.face].pivot[0]+(d.poses[f.face]?.[0]||0);
  f.talk=d.t+delay;f.end=f.talk+(clip<60?1.1:.74);
  quiet=f.end+.65;
  d.hit(x,.45,1,0,'voice/'+clip+'/'+delay)
 }
 function respond(index,dir,power,kind){
  const f=cast[index];if(!f||d.t-f.hit<.23)return;
  f.hit=d.t;f.dir=dir;f.power=power;focus=index;
  const x=G[f.face].pivot[0]+(d.poses[f.face]?.[0]||0);
  d.hit(x,.62+power*1.9,f.person?.84:1.38,kind===1?2:4,kind===1?(f.person?'brush':'pin'):f.person?'thump':d.i===1?'bubble':'rattle');
  if(d.step<d.steps.length)company.tap(index,dir,power,kind)

 }
 function act(){
  const t=d.t;company.tick();
  if(d.step>0&&lastBeat!==d.step){
   lastBeat=d.step;
   const final=d.step===d.steps.length;
   focus=(d.step-1)%cast.length;
   if(final)speak(d.i===56?1:focus,d.i-1,.17);
   else if(t>quiet&&!company.speaking)speak(focus,60+2*(d.i===1?7:[6,7,8][(d.i+d.step)%3])+(d.i%2),.08)
  }
  for(let j=0;j<cast.length;j++){
   const f=cast[j],phase=t+j*1.17+d.i*.31,age=t-f.hit,hit=age<1?sin(age*16)*exp(-age*5)*f.power:0;
   const talk=t>=f.talk&&t<f.end?sin(PI*(t-f.talk)/(f.end-f.talk)):0;
   const aside=cast[focus],watching=aside!==f&&(t<aside.end||t-aside.hit<.9);
   const target=watching?G[aside.face].pivot[0]:d.held?(G[d.handles[d.step][0]].pivot[0]+(d.poses[d.handles[d.step][0]]?.[0]||0)):null;
   const {gaze:attention,flinch}=company.playEyes(j);
   const eyes=f.attitude,w=eyes?.weight||0;
   let gaze=attention??(target===null?15*Math.tanh(2.2*sin(phase*1.46)):Math.sign(target-G[f.face].pivot[0])*29);
   if(w){
    const r=G[f.face].rows[0];
    const yaw=f.person?Math.atan2(-r[7],r[13])*180/PI:0;
    const desired=Math.max(-49,Math.min(49,yaw-eyes.yaw));
    gaze+=(desired-gaze)*w;
    if(!f.person){
     const scale=f.face.startsWith('eye')?1:f.face==='train'?.08:.32;
     nudge(f.face,0,-eyes.yaw*w*scale,0,eyes.y*w*scale)
    }
   }
   const reply=talk*(.5+.5*sin(29*(t-f.talk)));
   if(flinch>.01){
    if(!f.person)nudge(f.face,flinch*.95,12*flinch,6*f.away*flinch,0);
    else if(f.face!==f.body&&G[f.body].rows.length<=10&&G[f.body].rows.some(r=>r[14]==='973.dat')){
     nudge(f.body,.23*flinch,0,-7*f.away*flinch,-5*flinch);
     for(const {name} of d.links||[]){
      const g=G[name];
      if(g.parent===f.body&&/^381[89]/.test(g.rows[0][14]))nudge(name,0,0,0,0,-53*flinch)
     }
    }
   }
   if(f.person){
    nudge(f.face,0,gaze+hit*27*f.dir+talk*9,0,-4*sin(3*phase)-hit*18+reply*13-5*talk);
    if(f.face!==f.body&&G[f.body].rows.length<=12&&!['set','frame'].includes(f.body)){
     nudge(f.body,hit*1.75+.48*reply,0,hit*17*f.dir,0,hit*.6*f.dir)
    }
   }else{
    const scale=f.face==='train'?.16:1;
    nudge(f.face,scale*(1.4*hit+.72*reply),scale*(hit*20*f.dir+talk*9),scale*(hit*21*f.dir+reply*6),scale*(hit*12+reply*8),scale*.39*hit*f.dir)
   }
   if(hit>.01||talk>.01)d.light(f.face,Math.max(d.lights[f.face]||0,hit*.75+.21*reply))
  }
 }
 return {cast,respond,act}
}

;// Alternate outcomes for the same LDraw take. All displacements are local,
// with the same YXZ order and 20:8 unit conversion as the stage.
const accidents=new Map();
function gag(id,source,target,rescue,fix,tease,cue,act){
 if(accidents.has(id))throw Error('Repeated accident '+id);
 accidents.set(id,{source,target,rescue,fix,tease,cue,act})
}
function mishaps(d){
 const entry=accidents.get(d.i);
 if(!entry)return;
 const G=d.groups,zero=[0,0,0,0,0,0],rad=Math.PI/180;
 if(d.i===2||d.i===11||d.i===27){
   d.group('blaze');d.part('6126b',57,0,0,0,[1,0,0,0,0,-1,0,1,0]);
   G.blaze.transient=true
 }
 d.accident=entry;d.side=1;
 const center={},vec=([x,h,z])=>[x,h*.4,-z];
 for(const [n,g] of Object.entries(G))center[n]=vec(middle(g.rows));
 function rot(p,pose,reverse){
   const angles=[pose[5],-pose[3],pose[4]],order=reverse?[1,0,2]:[2,0,1];
   for(let k of order){
    const a=angles[k]*rad*(reverse?-1:1);if(!a)continue;
    const i=(k+1)%3,j=(k+2)%3,v=p[i],c=Math.cos(a),s=Math.sin(a);
    p[i]=v*c-p[j]*s;p[j]=v*s+p[j]*c
   }
   return p
 }
 function locate(k){
  let p=center[k].slice();
  for(;k;k=G[k].parent){
   const pivot=vec(G[k].pivot),ps=d.poses[k]||zero,move=vec(ps);
   for(let j=0;j<3;j++)p[j]-=pivot[j];
   rot(p,ps,false);
   for(let j=0;j<3;j++)p[j]+=pivot[j]+move[j]
  }
  return p
 }
 function add(name,x=0,h=0,z=0,y=0,r=0,b=0){
   const ps=d.poses[name]||zero;
   d.pose(name,ps[0]+x,ps[1]+h,ps[2]+z,ps[3]+y,ps[4]+r,ps[5]+b)
 }
 let w=0;
 function meet(name,target,x=0,h=0,z=0,weight=w,anchor=name){
  const s=locate(anchor),a=locate(target),v=vec([x,h,z]).map((u,j)=>(a[j]-s[j]+u)*weight);
  const chain=[];for(let key=G[name].parent;key;key=G[key].parent)chain.push(key);
  for(const k of chain.reverse())rot(v,d.poses[k]||zero,true);
  add(name,v[0],v[1]*2.5,-v[2])
 }
 const smooth=u=>{u=keep(u);return u*u*(3-2*u)};
 const paint={add,meet,d,light:d.light};
 let drop,carry,free=0,clearing=null,losing=null;
 d.pair=side=>d.i===1&&side===-1?['diver-1','inside-1','diver-1']:[entry.source,entry.target,entry.rescue];
 d.misplay=msg=>{
  if(!msg||d.step>=d.steps.length)return;
  const [kind,key,side=1,...v]=msg;
  if(kind===1&&!d.trouble){
   d.side=side;carry={key,v};losing=null
  }else if(kind===2&&!d.trouble){
   d.side=side;drop=d.t;d.trouble=true;d.rescue=d.pair(side)[2];free=0;clearing=losing=null;
   carry=key?{key,v}:null;
   d.hit(3*side,3.5,1.45,4,entry.cue);
   d.company.incident()
  }else if(kind===3&&d.trouble&&clearing===null){
   free=keep(key)
  }else if(kind===4&&d.trouble&&clearing===null){
   clearing=d.t;free=keep(key);d.company.rescued();
   d.hit(-d.side,2,.81,3,d.i===1?'splash':G.blaze?'steam':'latch')
  }else if(kind===5){
   if(!d.trouble&&carry)losing=d.t;
   free=0
  }
 };
 d.aftermath=()=>{
  d.fireVisible=false;
  let residual=1,drag=carry;
  if(d.trouble){
   const t=d.t-drop;
   const heal=clearing===null?free*.6:free*.6+(1-free*.6)*smooth((d.t-clearing)/.42);
   w=smooth(t/.48)*(1-heal);
   residual=1-smooth(t/.48);
   if(heal>=1){
    d.trouble=false;carry=null;d.rescue=null;clearing=null;return
   }
   paint.t=t;paint.w=w;
   entry.act(paint);
   d.fireVisible=!!G.blaze&&w>.2;
   d.light(d.rescue,.12+.095*Math.sin(t*7));
   if(!residual)carry=null
  }else if(losing!==null){
    residual=1-smooth((d.t-losing)/.32);
    if(!residual)carry=null
  }
  if(drag&&residual){
   const [x,y,z]=drag.v;
   add(drag.key,x*residual,y*residual,z*residual)
  }
 }
}

;// Preserve the pin origin. Decompose free rotations into a twist around the
// installed LDraw axis, dropping swing that would put a joint through its socket.
function pinConstraints(d){
 const {abs,atan2,sin,cos,asin,PI,hypot}=Math,rad=PI/180;
 // Some source shots packed a figure's lower half with the furniture.
 // Extract just the three original leg/hip rows, never a copy. The hip origin
 // on the pelvis is the hinge the animated torso was authored around.
 const belts=[];
 for(const [name,g] of Object.entries(d.groups)){
  if(g.rows[0]?.[14]!=='973.dat'||g.rows.some(r=>/^3815/.test(r[14])))continue;
  const [x,h,z]=g.pivot;
  for(const [other,part] of Object.entries(d.groups)){
   const j=part.rows.findIndex(r=>/^3815/.test(r[14])&&Math.hypot(r[2]-20*x,r[3]+8*h,r[4]-20*z)<1);
   if(j<0||g.parent===other)continue;
   const cluster=part.rows.slice(j,j+3);
   if(cluster.length!==3||!cluster.every(r=>/^381[567]/.test(r[14])))continue;
   const feet=part.rows.length===3?other:name+' boots';
   if(feet!==other)d.take(feet,other,r=>cluster.includes(r),x,h,z);
   d.groups[feet].pivot=[x,h,z];
   belts.push({name,feet});
   break
  }
 }
 d.belts=belts;

 const links=[];
 for(const [name,g] of Object.entries(d.groups)){
  const r=g.rows[0];if(!g.parent||!r||g.rows.some(x=>x[14]==='973.dat'))continue;
  const head=/^3626/.test(r[14]),arm=/^381[89]\./.test(r[14]),leg=/^381[67]/.test(r[14]);
  if(!head&&!arm&&!leg)continue;
  const axis=head?[r[6],-r[9],-r[12]]:[r[5],-r[8],-r[11]];
  const norm=hypot(...axis);
  if(norm<.95)continue;
  g.pivot=[r[2]/20,-r[3]/8,r[4]/20];
  links.push({name,axis:axis.map(v=>v/norm),limit:(head?53:leg?66:139)*rad})
 }
 d.links=links;
 return ()=>{
  for(const {name,feet} of belts){
   const [x,h,z,y]=d.poses[name]||[0,0,0,0];
   d.pose(feet,x,h,z,y)
  }
  for(const {name,axis:[x,y,z],limit} of links){
   const pose=d.poses[name];if(!pose)continue;
   const [a,b,c]=[pose[5]*rad/2,-pose[3]*rad/2,pose[4]*rad/2];
   const i=sin(a),j=sin(b),k=sin(c),l=cos(a),m=cos(b),n=cos(c);
   const q=x*(i*m*n+l*j*k)+y*(l*j*n-i*m*k)+z*(l*m*k-i*j*n),r=l*m*n+i*j*k;
   const phi=keep(2*atan2(r<0?-q:q,abs(r)),-limit,limit),s=sin(phi),u=cos(phi),v=1-u;
   const p=keep(x*s-y*z*v,-1,1),pole=abs(p)>.99999999;
   const yaw=pole?atan2(z*x*v-y*s,u+x*x*v):-atan2(x*z*v+y*s,u+z*z*v);
   const roll=pole?0:atan2(x*y*v+z*s,u+y*y*v);
   d.pose(name,0,0,0,yaw/rad,roll/rad,asin(p)/rad)
  }
 }
}

;// Twenty wrong handoffs. Keep all secondary motion local to the original
// hinges. A grabbed object follows its captor even while the rig is moving.
;(()=>{
 const {sin,cos,abs,max,min,PI}=Math;
 const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x));
 const hop=t=>sin(PI*min(1,max(0,t)));
 function set({d,w,add},key,...v){
  const p=d.poses[key]||[];
  add(key,...v.map((x,j)=>(x-(p[j]||0))*w))
 }
 // Rotate round the actual local pin rather than the stage's X axis.
 function swing(b,key,a){
  const m=b.d.groups[key].rows[0],x=m[5],y=-m[8],z=-m[11],th=a*PI/180,c=cos(th),v=sin(th),u=1-c;
  const pitch=max(-1,min(1,x*v-y*z*u)),gimbal=abs(pitch)>.9999999;
  const yaw=gimbal?Math.atan2(z*x*u-y*v,c+x*x*u):-Math.atan2(x*z*u+y*v,c+z*z*u);
  const roll=gimbal?0:Math.atan2(x*y*u+z*v,c+y*y*u);
  set(b,key,0,0,0,yaw*180/PI,roll*180/PI,Math.asin(pitch)*180/PI)
 }
 gag(1,'diver1','inside1','diver1','Pull the diver out by the boots.','Feed a diver to a claw.','claw',b=>{
  const {d,t,w,add,meet,light}=b,j=d.side||1,first=d.round===1?-1:1;
  const lift=ease((t-.31)/.52),snap=ease((t-.21)/.24),shake=sin(8*t)*(.28+.72*cos(2*t)**4);
  const occupied=d.step>0&&j===first;
  const arm='arm'+j,man='diver'+j,teeth='inside'+j;
  // Keep the pearl back on the weighing pan if the claw was already full.
  set(b,arm,0,0,0,-j*9*lift,0,-(29+4*shake)*lift);
  set(b,teeth,0,0,0,j*(53-26*snap));
  set(b,'outside'+j,0,0,0,-j*(53-22*snap));
  const pearl=j===first?'pearl':'otherPearl';
  const plate='links'+j;
  meet(pearl,plate,0,-5.875,0,w);
  set(b,man,0,0,0,j*(8+13*sin(t*3)),j*(31+11*shake),-23+9*shake);
  set(b,'mask'+j,0,0,0,0,0,0);
  // The helmet is the anchor. Swing the boots, never the neck.
  meet(man,teeth,j*(.02+.48*lift),-.13+1.16*lift,-1.99+.48*lift,w,'mask'+j);
  swing(b,'wave'+j,-53+35*sin(t*16));
  swing(b,'wave'+(-j),-54+29*sin(t*9));
  add('diver'+(-j),0,w*1.85*abs(sin(6*t)));
  add('crown',0,w*(4*hop((t-.18)*2)+.8*abs(shake)),0,0,8*w*shake);
  light(teeth,.47*w);
  if(occupied)light(pearl,.45*w)
 });
 gag(2,'Flare','right hood','right hood','Pull the burning hood out of the fire.','Touch the flare to the right hood.','embers',b=>{
  const {t,w,meet,add,light}=b,f=sin(11*t),head='right hood';
  set(b,head,0,0,0,32*f,0,0);
  for(let i=1;i<=3;i++){
   const spark='wick'+i;
   add(spark,0,0,0,32*w*sin(t*7+i),7*w*cos(i*2+13*t));
   meet(spark,head,(i-2)*.41,1.05+.33*abs(sin(14*t+i)),.05,w);
   light(spark,w*(.75+.22*sin(19*t+i)))
  }
  meet('blaze',head,0,1.6,-.15,w);
  light('blaze',w);light(head,.36*w);light('Flare',.07);
  swing(b,'warm right',-93+37*f);swing(b,'freed',-93-37*f);
  swing(b,'warm left',-62+17*sin(4*t))
 });
 gag(3,'valve','head','valve','Pry the gear out of his jaws.','Play fetch with the brass gear.','gears',b=>{
  const {t,w,meet,add,light}=b,chew=abs(sin(t*8));
  set(b,'head',0,0,0,9*sin(5*t),9+8*chew,0);
  set(b,'valve',0,0,0,0,-(80*t)%360);
  meet('valve','head',1.57,1.35+.25*chew,-1.37,w);
  add('ear3',0,0,0,0,w*30*chew);add('ear5',0,0,0,0,-w*30*chew);
  swing(b,'beckon',-68+18*sin(6*t));light('valve',.32*w);light('eyes',.64*w)
 });
 gag(4,'mirror','king','mirror','Turn the glare away from the king.','Aim the mirror at the king.','glass',b=>{
  const {t,w,add,light}=b,flash=abs(sin(4*t));
  set(b,'mirror',-1.7,0,-.2,-52+3*sin(4*t));
  set(b,'light ray',-1.7,0,-.2,-52+3*sin(4*t));
  swing(b,'shield',-109+14*flash);swing(b,'royal greeting',-82-24*flash);
  add('king',-.7*w,1.1*w*flash,-.9*w,0,-6*w,10*w);
  add('plume',0,w*(2.4*flash+2.7),0,w*(190*t%360),w*31);
  light('king gaze',flash*w);light('light ray',w*.96);light('gold sun',.08)
 });
 gag(5,'sweet5','lens','lens','Shake the sweets off the lens.','Put the end sweet against the lens.','pop',b=>{
  const {t,w,meet,add,light}=b;
  add('Inspector',0,0,0,0,4*w*sin(6*t));
  swing(b,'deduction',-61+25*sin(9*t));
  add('lens',0,4*w,0,0,-31*w);
  for(let i=0;i<6;i++){
   const a=PI*i/3+t*2;
   meet('sweet'+i,'lens',1.31*cos(a),3.28*sin(a),-.7,w);
   light('sweet'+i,w*(.3+.26*cos(a)))
  }
 });
 gag(6,'dog','bike','dog','Pull the dog off the motorcycle.','Put the dog on the motorcycle.','tread',b=>{
  const {t,w,add,meet}=b,bump=abs(sin(8*t));
  add('bike',w*(1.4+2*sin(2.8*t)),w*(2.7+bump),0,0,w*(26+7*bump));
  set(b,'dog',0,0,0,0,18+8*bump);
  meet('dog','bike',-.3,8.2,-.74,w);
  add('snout',0,0,0,0,13*w*sin(8*t));
  swing(b,'reach',-61+27*sin(7*t))
 });
 gag(7,'singer','cowboy','hat','Return the hat to the cowboy.','Sing right in the cowboy’s ear.','puff',b=>{
  const {t,w,add,meet}=b,note=abs(sin(7*t));
  set(b,'singer',-8,1.5*note,-2.2,62,5*note);
  swing(b,'belt',-83+28*note);
  add('cowboy',0,2*w*note,0,-26*w,11*w);
  add('hat',0,0,0,w*(t*220%360),-18*w);
  meet('hat','singer',0,7+3*note,0,w);
  add('keys',0,-.5*w*note);swing(b,'play',-52+20*note)
 });
 gag(8,'crane','One paper wing','One paper wing','Pull the keeper down to earth.','Let the crane take the keeper.','swish',b=>{
  const {t,w,meet,add}=b,bob=sin(t*4);
  set(b,'crane',3.8+1.25*sin(t*2),6.4+1.25*bob,-1.75,0,6*bob);
  add('One paper wing',0,0,0,0,12*w*sin(4*t));
  meet('One paper wing','crane',1.59,-5.2,-1.14,w,'One paper wing gaze');
  swing(b,'release',-85+37*sin(13*t));add('chick',0,w*2*abs(sin(6*t)))
 });
 gag(9,'pilot','west','pilot','Pull the pilot off the radar.','Drop the pilot on the left beacon.','gears',b=>{
  const {t,w,meet,light}=b;
  set(b,'pilot',0,0,0,180*t%360,78,0);
  meet('pilot','west',3.3+1.06*cos(PI*t),.75+sin(7*t),-5.11-.57*sin(PI*t),w);
  swing(b,'salute',-101+25*sin(8*t));light('west',w*.8);light('east',w*abs(sin(9*t)))
 });
 gag(10,'port','starboard','operator','Haul the operator back down.','Touch the two power cells together.','bubble',b=>{
  const {t,w,add,meet,light}=b,burst=abs(sin(4*t));
  add('operator',0,w*(7.4+2.5*burst),-2.2*w,0,w*11*sin(4*t));
  for(let j=0;j<2;j++){
   const s=j?1:-1,n=j?'starboard':'port';
   meet(n,'operator',s*.83,-7.2,-.16,w);light(n,.63*w);
   light(j?'aqua':'red',w*(.5+s*.47*sin(11*t)))
  }
  swing(b,'signal',-79+34*sin(13*t));add('echo',0,0,0,0,33*w*sin(4*t))
 });
 gag(31,'s1','guest gaze','s1','Pull the stamp off the visitor.','Stamp the visitor instead.','stamp',b=>{
  const {t,w,add,meet,light}=b,squash=hop((t-.3)*3);
  add('guest',0,w*(2*abs(sin(4*t))),0,0,w*5*sin(7*t));
  add('guest gaze',0,0,0,18*w*sin(t*5));
  meet('s1','guest gaze',0,6.95+1.45*squash,0,w);
  swing(b,'receive',-93+32*sin(13*t));swing(b,'push',-37+15*sin(t*5));
  light('guest gaze',w*.47)
 });
 gag(32,'bag','rider','bag','Save the bag from the train.','Give the rider the red bag.','steam',b=>{
  const {t,w,add,meet,light}=b,x=ease((t-.33)/.92),shake=sin(t*17);
  // The unattended train leaves, taking the suitcase but not the passenger.
  add('train',w*4.9*x);
  for(let i=0;i<6;i++)add('rim'+i,0,0,0,0,-w*4.9*x*114);
  set(b,'bag',-.8+4.9*x,3.5+.22*abs(shake),.9,0,4*shake);
  add('rider',w*(4.2*x+.57*sin(t*4)),w*(1.12*abs(shake)),0,0,9*w);
  swing(b,'sendoff',-112+25*shake);swing(b,'call out',-84-17*shake);
  light('stop',w*abs(shake));light('go',w*.85)
 });
 gag(33,'p1','watchmaker','watchmaker','Pull the watchmaker off the axle.','Wind the watchmaker instead.','gears',b=>{
  const {t,w,add,meet}=b,n=Math.floor(t*4),v=ease((t*4-n)*3),a=30*(n+v)%360;
  // The hand jumps, rests, then takes the entire maker around with it.
  for(let i=0;i<3;i++)add('p'+i,0,0,0,0,w*(i===1?-a:a));
  set(b,'watchmaker',0,0,0,0,-a,0);
  meet('watchmaker','p1',0,b.d.round===0?4.1:0,-2.4,w);
  swing(b,'pendulum',-92+30*hop(v))
 });
 gag(34,'footlight','dancer gaze','dancer','Lift the dancer off the lamp.','Aim the lamp at the dancer’s face.','chop',b=>{
  const {t,w,add,meet}=b,kick=sin(t*9);
  // A two-footed bow goes all the way round to a headstand.
  add('footlight',(b.d.round===1?-1:1)*4.9*w);
  set(b,'dancer',0,0,0,0,180+7*kick,0);
  set(b,'dancer gaze',0,0,0,8*kick,0,0);
  meet('dancer','footlight',0,4.67+.44*abs(kick),0,w,'dancer gaze');
  swing(b,'arabesque',34*kick);swing(b,'right',-83+23*kick);swing(b,'left',-83-23*kick)
 });
 gag(35,'case0','porter','case1','Catch the top suitcase.','Hand the left case to the porter.','rattle',b=>{
  const {t,w,meet,add}=b,sway=sin(5*t);
  set(b,'porter',2,.85*abs(sway),-10,0,6*sway);
  for(const [i,n] of ['case0','case2','case1'].entries()){
   add(n,0,0,0,0,w*4*sway);
   meet(n,'porter gaze',-.15*sway*(i+1),5.2+5.25*i,.14,w)
  }
  swing(b,'directions',-102+12*sway)
 });
 gag(36,'p0','p2','bike','Pull the bike out of the scrum.','Put the two outside riders together.','tread',b=>{
  const {t,w,add}=b,k=[1,2,0][b.d.round],bump=abs(sin(t*9));
  const x=.82*sin(t*3.2);
  set(b,'bike',x,.4+.58*bump,0,-12);
  for(let i=0;i<3;i++){
   const name='p'+i,side=i-1;
   set(b,name,x+side*2.55-side*4,7.2+bump+.63*abs(sin(t*7+i)), -5,-90,4*sin(t*6+i));
   add(name+' gaze',0,0,0,side*w*27);
   if(i!==k)swing(b,'pick me'+i,-73+28*sin(11*t+i))
  }
  swing(b,'knees',-78);swing(b,'bars',-44);swing(b,'brake',-44)
 });
 gag(37,'cup0','prop','prop','Wring out the letter.','Spill the middle cup on the letter.','splash',b=>{
  const {t,w,meet,add,light}=b,f=sin(t*6);
  // Wet letter sticks to the horrified host's face.
  add('middle diner',0,1.8*w*abs(f),0,0,6*w*f);
  add('prop',0,0,0,0,7*w*f,90*w);
  meet('prop','middle diner gaze',0,-.9,-1.25,w);
  add('cup0',0,0,0,0,115*w);
  meet('cup0','plate0',0,1.7,.05,w);
  swing(b,'offer',-92+19*f);swing(b,'acknowledge',-64-28*f);light('prop',w*.33)
 });
 gag(38,'paper','prop','runner','Pull the runner down by the boots.','Put the paper on the umbrella.','swish',b=>{
  const {t,w,add}=b,x=4+2.7*sin(t*2.7),lift=5.8+2.1*sin(4*t);
  set(b,'runner',x-4,lift,0,0,9*sin(t*5),0);
  set(b,'prop',x-4,lift,0,0,3*sin(t*5),0);
  set(b,'paper',x-4,lift+11,1,0,3*sin(t*5),0);
  swing(b,'stride',31*sin(t*14));swing(b,'step',-31*sin(t*14));
  swing(b,'shade',-125)
 });
 gag(39,'prop','handler','handler','Pull the handler out of the cart.','Run the trolley into the handler.','tread',b=>{
  const {t,w,add,meet}=b,run=2.6*sin(t*3),slip=abs(sin(10*t));
  set(b,'prop',run,.52+slip*.55,0,0,0,0);
  for(let j=2;j<=5;j++)set(b,'wheel'+j,0,0,0,0,-run*114);
  set(b,'handler',0,0,0,0,83+5*slip,0);
  meet('handler','prop',.32,4.4,-.18,w);
  set(b,'load',-run*.72,.3,2.9,0,-6*slip);
  swing(b,'halt',-83+21*sin(9*t));swing(b,'haul',-71-28*sin(t*9))
 });
 gag(40,'can','packer','can','Snatch the runaway can.','Hand the hanging can to the packer.','pop',b=>{
  const {t,w,add,light}=b,flight=(t*1.06)%1,bounce=sin(PI*flight);
  // A spring-loaded tray keeps firing the lid back into the gantry.
  set(b,'prop',1.2,0,0,0,4*(1-bounce),0);
  set(b,'can',1.2,-1.8+9.52*bounce,-1.25,0,360*flight);
  for(const n of [2,4])add('roller'+n,0,0,0,0,180*w*sin(6*t));
  add('packer',0,w*1.8*(1-bounce),0,0,7*w*(1-bounce));
  add('packer gaze',0,0,0,0,0,-18*w*bounce);
  swing(b,'lever',-105+54*bounce);light('carrier',w*bounce)
 });
})();

;// Each prank edits the posed rig. A retrieved prop leaves the successful
// handoffs intact, even when the accident interrupts a later beat.
;(()=>{
 const {sin,cos,PI,abs,max}=Math;
 const jump=(t,p=9)=>max(0,sin(p*t));
 const slip=w=>sin(PI*w);
 gag(11,'ember','red keeper face','red keeper','Pull the keeper out of the fire.','Drop the ember on the red keeper.','embers',({t,w,add,meet,light})=>{
  // The dragon sneezes the spark back. Keeper runs in place, hopping
  // from foot to foot. The translucent flame follows the actual hood.
  const run=sin(8*t),hop=abs(run);
  add('red keeper',.94*w*run,3.5*w*hop,-1.03*w,w*(-60+run*24),w*run*6);
  add('red keeper face',0,0,0,w*23*cos(9*t));
  add('blue keeper',-.6*w,2.4*w*jump(t-.24),0,-25*w);
  add('jaw1',0,0,0,0,w*(19+12*sin(16*t)));
  meet('blaze','red keeper face',0,2.23+.29*sin(24*t),-.1,1);
  add('blaze',0,0,0,w*18*sin(8*t),w*10*cos(18*t));
  meet('ember','jaw1',-1.45,1.34+.7*hop+4*slip(w),-1.7);
  light('blaze',w*(.81+.19*sin(27*t)));light('red keeper',w*(.36+.25*sin(18*t)));
 });
 gag(12,'fruit1','checker face','fruit1','Pick the tomato off the straw hat.','Bounce the middle tomato off the judge.','pop',({t,w,add,meet,light})=>{
  const tip=sin(6*t);
  add('checker',.68*w*tip,w*1.1*abs(tip),0,17*w*tip);
  meet('fruit1','checker face',.55*tip,3.82+4*slip(w),0);add('fruit1',0,0,0,0,-18*tip*w);
  add('balance',0,0,0,0,w*12*tip);
  for(let j of [-1,1])add('farmer'+j,0,2.6*w*max(0,j*tip),0,-w*j*27);
  light('fruit1',.38*w)
 });
 gag(13,'snips','reel1','snips','Pull the snips out of the reel.','Try the scissors on the teal reel.','snip',({t,w,add,meet})=>{
  // A severed drive sends the two ribbons back over the stalled reels.
  for(const j of [-1,1]){
   add('reel'+j,0,0,0,0,w*j*220*sin(4*t));
   add('trim'+j,-1.5*w,w*((j<0?11.5:17)+.65*sin(5*t+j)),.5*w,0,j*8*w);
   add('tailor'+j,0,w*3.5*jump(t-.12*j,7),0,-j*54*w);
  }
  add('snips',0,0,0,0,w*(211*sin(4*t)+55));
  meet('snips','reel1',0,0,-3.65)
 });
 gag(14,'parcel','pilot0 face','parcel','Peel the package off the visor.','Aim the parcel at the blue helmet.','thump',({t,w,add,meet})=>{
  // One blind pilot. The other two countersteer in turn.
  const rock=sin(5*t);
  add('Hover platform',0,w*(.9+.75*rock),0,12*w*rock,8*w*rock);
  add('support',0,0,0,12*w*rock);
  for(let j=0;j<3;j++){
   add('pilot'+j,0,w*(j===0?0:2.2*jump(t-j*.15,5)),0,w*(j===0?26*rock:-37));
   add('pilot'+j+' face',0,0,0,w*(j===0?-33*rock:-23))
  }
  meet('parcel','pilot0 face',0,-.1,-1.54)
 });
 gag(15,'key0','maestro face','key0','Lift the key off the conductor.','Drop the high key on the conductor.','glass',({t,w,add,meet,light})=>{
  // The maestro becomes a sixth pipe. Every cap repeats the missed note.
  const bounce=jump(t,7);
  add('maestro',0,w*3*bounce,0,-21*w);
  for(let j=0;j<5;j++){
   let h=jump(t-.16*j,7);
   add('pipe cap'+j,0,w*5*h);light('pipe cap'+j,w*h)
  }
  meet('key0','maestro face',.22*sin(5*t),3.5+2*bounce+4*slip(w),0);
  add('key0',0,0,0,0,w*19*cos(7*t));light('key0',w*bounce)
 });
 gag(16,'flame','second vent','Burning map','Pull the map down before it burns.','Light the quiet volcano.','steam',({t,w,add,meet,light})=>{
  // Wrong vent turns the map into a kite, carried on a hot jet.
  meet('flame','second vent',0,5.7,0);
  add('other puff',0,9*w,0,0,24*w*sin(t*4));
  add('Burning map',1.2*w*sin(3*t),w*(11.8+1.8*cos(5*t)),w*(-.8+.3*cos(t)),w*167*sin(2*t),13*w*sin(6*t));
  for(let i=0;i<3;i++)light('magma'+i,w*(.58+.36*sin(9*t+i)));
  light('flame',.95*w)
 });
 gag(17,'astronaut','signal','astronaut','Pull the astronaut back to earth.','Touch the astronaut to the red button.','steam',({t,w,add,meet,light})=>{
  // A premature launch before the boots engage.
  add('signal',0,0,0,0,w*158);light('signal',w*(.54+.45*sin(11*t)));
  add('astronaut',0,0,0,-150*w,w*(178+18*sin(3*t)));
  meet('astronaut','signal',-3.3+1.46*sin(3*t),2*cos(4*t),-2.8);
  light('rails',w*jump(t))
 });
 gag(18,'lead','fan-1','lineman','Catch the dangling lineman.','Feed the cable to the left rotor.','gears',({t,w,add,meet,light})=>{
  const sway=sin(4*t);
  add('fan-1',0,0,0,0,w*154*sway);
  add('lead',0,0,0,0,w*(64+15*sway));
  meet('lead','fan-1',1+.33*sway,-1.6,-2.1);
  add('lineman',0,0,0,w*31,w*10*sway);
  meet('lineman','fan-1',1.3+1.08*sway,-7.8+abs(sway),-3.7);
  add('Mechanical horse',0,w*2.4*jump(t),0,0,w*9*jump(t));
  light('lead',w*(.57+.4*sin(14*t)))
 });
 gag(19,'foam','lamp','lamp','Fish the lantern out of the surf.','Throw a wave at the beacon.','splash',({t,w,add,meet,light})=>{
  const swell=sin(t*4);
  add('foam',3.5*w,6*w,10.5*w,0,0,w*85);
  add('lamp',0,0,0,0,w*(92+17*swell));
  meet('lamp','crest4',0,4+1.2*swell+7*slip(w),.65);
  for(let j=0;j<6;j++)add('crest'+j,0,w*(1+sin(t*5-j)),0,0,0,w*27*cos(t*5-j));
  light('lamp',w*jump(t,12))
 });
 gag(20,'Crystal and gear','maker face','Crystal and gear','Remove the clockmaker’s tall hat.','Crown the maker with the crystal.','coin',({t,w,add,meet,light})=>{
  const tick=Math.tanh(4*sin(6*t));
  add('maker',0,1.2*w*abs(tick),0,w*42*tick);
  meet('Crystal and gear','maker face',0,7.14+2*slip(w),0);
  add('Crystal and gear',0,0,0,w*42*tick);
  for(const j of [-1,1]){
   add('wheel'+j,0,0,0,0,j*108*w*tick);
   add('pinion'+j,0,0,0,0,-j*162*w*tick)
  }
  add('clock door',0,5*w*max(0,tick));light('Crystal and gear',w*.47)
 });
 gag(41,'lens','lines','lines','Pull the message out of the camera.','Mail the lens to the message.','pop',({t,w,add,meet,light})=>{
  // The phone spits the undelivered message back at its sender.
  const flap=sin(9*t);
  add('sender',0,2.1*w*jump(t),0,29*flap*w);
  add('lines',0,0,0,0,11*w*flap);
  meet('lines','sender face',0,.3+abs(flap)*.63+4*slip(w),-1.4);
  meet('lens','beacon',0,-.3,-1.05);
  light('lens',w*jump(t,13));light('sender face',w*jump(t,13))
 });
 gag(42,'prop','fitter1 face','prop','Lift the wrench off the crew.','Hand the spanner to the middle hat.','gears',({t,w,add,meet,light})=>{
  // The wrench lands horizontally across the central fitter's hard hat.
  // Both flanking heads duck in alternation, throwing the opposite gear.
  const rock=sin(7*t);
  add('fitter1',0,1.1*w*abs(rock));
  add('prop',0,0,0,0,w*(11+22*rock));
  meet('prop','fitter1 face',0,4.56+2*slip(w),0);
  for(const j of [-1,1]){
   const pop=max(0,j*rock);
   add('fitter'+(1+j),0,w*(3.6*pop+.9),0,-45*j*w);
   add('p'+(1-j),0,4.4*w*pop,-1.6*w,0,162*rock*w);light('p'+(1-j),pop*w)
  }
 });
 gag(43,'prop','tailor face','prop','Pull the scissors out of the fringe.','Give the tailor a haircut.','snip',({d,t,w,add,meet,light})=>{
  // The spool unravels into a spring around the tailor. Each panel is a
  // rigid tile with its own stud, thrown clear of the cutting table first.
  add('tailor',0,2.25*w*jump(t,6),0,49*w*sin(t*4));
  add('prop',0,0,0,0,w*36*cos(t*10));
  meet('prop','tailor face',0,4.37+abs(sin(t*4)),-.34);
  for(let j=0;j<12;j++){
   const u=2*PI*j/12+1.64*t,dx=3.5*cos(u),dz=2.27*sin(u);
   const k='a'+j;
   add(k,0,0,0,w*u*180/PI,w*74);
   meet(k,'tailor face',dx,1.5*cos(u)-5.5+7*slip(w),dz);
   if(j===[8,3,6][d.round])meet('button',k,0,1.58,0);
   light(k,w*max(0,sin(u)))
  }
 });
 gag(44,'guest','host1 face','guest','Fish the passenger out.','Knock the right greeter off the pier.','splash',({t,w,add,meet})=>{
  // Wrong queue. Both passenger and greeter go overboard, heads above water.
  const bob=sin(6*t);
  add('guest',1.36*w,w*(-4.31+10*slip(w)+.83*bob),-5.16*w,-78*w,24*w);
  add('host1',1.59*w,w*(-4.1+9*slip(w)+1.13*(1-bob)),-5.56*w,0,0,-16*w);
  add('host-1',0,2.5*w*jump(t),0,46*w);
  meet('prop','guest',-5.6,-2.41,0);add('prop',0,0,0,0,-w*11*bob)
 });
 gag(45,'lamp0','lamp2','lamp2','Pull the top bulb off the stack.','Stack the two outside lamps.','glass',({t,w,add,meet,light})=>{
  // Three lights accidentally wired in series, balancing like circus balls.
  const lean=sin(4*t);
  add('lamp1',0,0,0,0,w*3*lean);
  meet('lamp0','lamp1',.54*lean,6.65+3*slip(w),0);
  meet('lamp2','lamp0',.93*lean,6.64+4*slip(w),0);
  for(let j=0;j<3;j++)light('lamp'+[1,0,2][j],w*jump(t-.13*j,8));
  add('technician',0,1.82*w*jump(t),0,37*w*lean)
 });
 gag(46,'freight','driver','freight','Unload the dispatcher.','Deliver the crate to the dispatcher.','thump',({t,w,add,meet,light})=>{
  // The package is delivered directly to the marshal. The empty truck
  // takes advantage of the confusion to do a wheelie.
  const wobble=sin(t*6);
  add('driver',w*(1.22+.55*wobble),w*abs(wobble),-2*w,24*w*wobble);
  meet('freight','driver',0,11+6*slip(w),0);
  add('prop',0,w*(2.35+abs(wobble)),0,0,w*(36+9*wobble));
  for(let j=0;j<4;j++)add('tire'+j,0,0,0,0,w*(116*sin(7*t)));
  light('signal',w*jump(t))
 });
 gag(47,'p0','p1','train','Pull the train out of the jam.','Put both red signals together.','rattle',({t,w,add,meet,light})=>{
  // Twin stop lamps: all three window strips pop out toward the camera.
  const shunt=sin(6*t);
  meet('p0','p1',0,3.07,0);
  add('train',1.53*w*shunt,w*(1.1+.95*abs(shunt)),0,0,w*2.7*shunt);
  for(let j=0;j<3;j++){
   const wave=sin(6*t-j*2);
   add('windows'+j,0,w*(3.65+3*wave),-2.85*w,0,8*w*wave);
   light('windows'+j,w*abs(wave))
  }
  light('p0',w*jump(t));light('p1',w*jump(t-.27))
 });
 gag(48,'operator','wheel-1','operator','Lower the star back to the stage.','Winch the star up to the left gear.','rattle',({t,w,add,meet,light})=>{
  // The actor, rather than the light bar, is flown.
  const swing=sin(5*t);
  add('operator',0,0,0,0,w*(172+18*swing));
  meet('operator','wheel-1',1.08*swing,-5.75,-4.48,w,'operator face');
  add('wheel-1',0,0,0,0,101*w*swing);
  add('prop',0,1.55*w*abs(swing),0,0,w*3*swing);light('prop',w*jump(t))
 });
 gag(49,'p1','p2','prop','Right the capsized launch.','Put two lanterns on the right buoy.','splash',({t,w,add,meet,light})=>{
  const roll=sin(5*t);
  meet('p1','p2',.87*roll,6.8+4*slip(w),0);
  add('prop',0,w*(3.4+1.4*abs(roll)),0,0,w*(170+13*roll));
  add('stand1',0,w*abs(roll)*4);light('p1',w*jump(t));light('p2',w*jump(t-.32))
 });
 gag(50,'saddle','shutter','shutter','Take the camera back from the horse.','Saddle the camera.','snip',({t,w,add,meet,light})=>{
  // The horse gets the camera. The human races past the finish instead.
  const trot=sin(5*t),flash=jump(t,9)**7;
  add('photographer',w*(10.85+1.76*trot),w*(4.35*abs(trot)+9*slip(w)),1.2*w,62*w);
  meet('saddle','photographer face',0,3.98,0);
  meet('shutter','prop',.3,2.28+.32*sin(3*t),-.14);
  light('shutter',w*flash);light('photographer',w*flash)
 });
})();

;;(()=>{
 const {sin,cos,abs,PI,max,min}=Math;
 const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x));
 const jump=(t,start,duration)=>sin(PI*min(1,max(0,(t-start)/duration)));
 const approach=w=>sin(PI*w);
 // A hooked boot turns the entire acrobat into a pendulum at the wire.
 gag(21,'walker','House above clouds','gaze','Pull her out of the spin.','Drop the acrobat toward the house.','swish',({d,t,w,add,light})=>{
  const x=d.poses.walker[0]+2;
  add('walker',-x*w,0,0,0,w*(134+8*sin(5*t)),9*w);
  add('boot1',0,0,0,0,0,-18*w);
  add('gaze',0,0,0,27*w*sin(7*t));
  light('beacon',w*(.5+.5*cos(16*t)));
 });
 // The unattended camera goes for a ride and films the empty saddle.
 gag(22,'camera','camel','camera','Take the camera off the camel.','Put the camera on the camel.','tread',({d,t,w,add,meet,light})=>{
  if(d.step)add('rider',-7.1*w,.15*w,2.15*w,17*w);
  const trot=sin(t*6);
  add('camel',-.85*w*sin(t*2),1.34*w*abs(trot),0,0,4*w*trot);
  add('camera',0,0,0,(135+46*trot)*w,0,8*w*trot);
  meet('camera','camel',.54,7.25+3*approach(w),0);
  add('director',0,0,0,0,-10*w,9*w*cos(t*4));
  light('camera',w*max(0,cos(t*9))**8);
 });
 gag(23,'lamp','gaze','lamp','Peel off the mushroom shade.','Lower the shade over the archivist.','pop',({t,w,add,meet,light})=>{
  const hop=max(0,sin(t*6))**4;
  add('archivist',0,0,0,0,8*w*sin(6*t));
  add('lamp',0,0,0,0,5*w*cos(6*t));
  meet('lamp','gaze',0,2.25+1.25*hop+7*approach(w),0);
  for(let i=0;i<3;i++)add('cap'+i,0,w*2*max(0,sin(6*t-i))**4);
  light('lamp',w*(.5+.5*hop));
 });
 gag(24,'phone','horn','phone','Break the feedback loop.','Let the receiver call its own horn.','rattle',({d,t,w,add,meet,light})=>{
  const hum=sin(t*31),ring=.5+.5*sin(t*8);
  add('horn',w*(-1.5-d.poses.horn[0]),.55*w*hum,2*w,0,6*w*hum);
  add('phone',0,0,0,0,w*(-d.poses.phone[4]+8*hum));
  meet('phone','horn',0,2.5+2.8*ring,-.62);
  add('listener',0,0,0,0,-12*w,7*w*hum);
  for(let j of [-1,1])for(let k=0;k<10;k++)light(k?'line'+j+'-'+k:'lights'+j,w*max(0,sin(15*t-k*.45*j)));
 });
 gag(25,'prize','east','prize','Unplug the golden lens.','Point the gold orb at the right camera.','glass',({t,w,add,meet,light})=>{
  const flash=max(0,sin(8*t))**6;
  add('east',0,0,0,147*w,0,5*flash*w);
  meet('prize','east',-.36,.44+6*approach(w),-2.67);
  add('west',0,0,0,65*w);
  add('second witness',0,0,0,0,7*w,-16*flash*w);
  add('west glance',0,0,0,38*w);add('east glance',0,0,0,-40*w);
  light('prize',w*(.45+.55*flash));light('east',w*flash);
 });
 // The figurehead heckles the crew. The wave rolls down one side then up the other.
 gag(26,'dragon','seat6','dragon','Send the stowaway back to the prow.','Introduce the dragon to the front right.','splash',({t,w,add,meet,light})=>{
  for(let i=0;i<7;i++){
   const order=i<4?i+3:6-i,duck=max(0,sin(5*t-order*.74))**3;
   add('seat'+i,0,0,0,0,w*(i<4?1:-1)*21*duck);
   add('head'+i,0,0,0,0,0,w*14*duck);
  }
  add('dragon',0,0,0,145*w,0,w*12*sin(t*10));
  meet('dragon','head6',-2.5,1.6+sin(t*5)+7*approach(w),0);
  light('dragon',w*(.55+.33*sin(5*t)));
 });
 gag(27,'fire1','gaze','fire1','Snatch the flame off his hat.','Bring the right flame to the hat.','embers',({d,t,w,add,meet,light})=>{
  const flap=sin(t*13),spark=abs(sin(t*17));
  add('glassworker',0,0,0,0,10*w*flap,0);
  add('pipe',0,0,0,0,w*(27+20*flap));
  add('fire1',0,0,0,0,9*flap*w,-72*w);
  meet('fire1','gaze',0,2.5+.42*spark+3*approach(w),0);
  if(d.groups.blaze){add('blaze',0,0,0,0,11*flap);meet('blaze','fire1',0,.62,0,1);light('blaze',.65+.34*spark)}
  light('fire1',w*(.6+.4*spark));light('gaze',w*.39*spark);
 });
 gag(28,'drink','head1','drink','Take away the silver shower.','Tip the front bowl on the far guest.','splash',({t,w,add,meet,light})=>{
  add('guest1',0,0,0,0,6*w*sin(10*t),5*w*cos(12*t));
  add('drink',0,0,0,0,w*(171+8*sin(6*t)));
  meet('drink','head1',0,2.75+5*approach(w),0);
  add('head2',0,0,0,w*45);
  add('head0',0,0,0,0,0,-10*abs(sin(t*9))*w);
  light('drink',.57*w);
 });
 gag(29,'Imp','sell','Imp','Pull the imp out of the top hat.','Send the imp to the seller.','puff',({t,w,add,meet,light})=>{
  const leap=max(0,sin(t*6));
  add('seller',0,0,0,0,w*(-18+6*cos(6*t)));
  add('Imp',0,0,0,w*55*sin(7*t),0,w*13*cos(t*6));
  meet('Imp','sell',0,4.6+1.1*leap,0);
  add('penny',0,w*4*leap,0,w*350*leap);
  light('Fairground lamps',w*leap);
 });
 gag(30,'spider','cat','spider','Brush the spider off the cat.','Give the spider a ride on the cat.','swish',({d,t,w,add,meet,light})=>{
  const run=sin(t*5);
  add('cat',w*(3.3+2.6*run-d.poses.cat[0]),w*(4+5*abs(run)),0,78*w*cos(5*t),0,7*w*run);
  add('spider',0,0,0,w*120*run);
  meet('spider','cat',0,7.9+1.2*abs(run),0);
  add('lid',0,0,0,0,0,-54*w*abs(run));light('lamp',w*abs(run));
 });

 // Send the spare crate across the fulcrum and launch the other load.
 gag(51,'fixed','gaze','fixed','Unpack the porter.','Deliver the grey crate to the porter.','thump',({t,w,add,meet,light})=>{
  const kick=jump(t,.27,.52),strain=abs(sin(6*t));
  add('porter',0,0,0,0,w*(12*strain-9),11*w*kick);
  add('fixed',0,0,0,0,w*6*sin(6*t));
  meet('fixed','gaze',0,6.3+6*approach(w),0);
  add('bar',0,0,0,0,-9*w);
  add('prop',0,w*4*kick,0,0,-9*w);
  light('fixed',w*strain);
 });
 gag(52,'runner','prop','runner','Get the star off the dolly.','Let the runner jump onto the camera.','tread',({t,w,add,meet})=>{
  const dash=sin(4*t),roll=sin(9*t);
  add('prop',2.45*w*dash,.34*w*abs(roll));
  add('runner',0,0,0,0,9*w*dash,4*w*roll);
  meet('runner','prop',0,13.9+4*approach(w),0);
  add('crew',0,0,0,19*w*dash,7*w*roll);
  add('leg1',0,0,0,0,24*w*roll);
  add('leg2',0,0,0,0,-24*w*roll);
 });
 // Wrong pile, wrong orientation. One face of every proof now points out.
 gag(53,'p1','p0','p1','Pull the upside-down proof free.','Stack the center proof on the left.','stamp',({t,w,add,meet,light})=>{
  const tilt=sin(4*t);
  add('p1',0,0,0,0,180*w);
  meet('p1','p0',0,8+5*approach(w),0);
  add('p2',0,w*2.25*abs(tilt),0,0,w*21*tilt);
  add('p3',0,w*2.25*abs(tilt),0,0,-w*21*tilt);
  add('printer',0,0,0,0,w*(24+6*tilt));
  for(let j=0;j<4;j++)light('p'+j,w*max(0,sin(t*7-j)));
 });
 gag(54,'p1','p3','p3','Unstick the shorted plugs.','Touch the two loose plugs together.','latch',({t,w,add,meet,light})=>{
  const short=sin(t*31),pop=abs(sin(7*t));
  add('p3',w*(-3.55+.15*short),w*(5.5+.9*pop),0,0,w*11*short);
  meet('p1','p3',-1.94+.1*short,0,0);
  add('p0',0,0,-1.1*w*pop);add('p2',0,0,-1.1*w*(1-pop));
  add('operator',0,0,0,0,9*w*short);
  for(let i=0;i<4;i++)light('p'+i,w*(.5+.5*(i%2?short:-short)));
 });
 gag(55,'cue','lens','cue','Clear the cue card from the shot.','Hold the cue card in front of the lens.','brush',({t,w,add,meet,light})=>{
  const blink=max(0,sin(9*t))**5;
  add('lens',0,0,0,0,0,w*5*blink);
  add('cue',0,0,0,0,w*9*sin(t*5));
  meet('cue','lens',.62,1.8,-2.38);
  for(let i=0;i<2;i++){
   const j=2*i-1;
   add('guest'+i,0,0,0,0,w*j*(15+6*sin(5*t)));
   add('look'+i,0,0,0,w*j*32);
  }
  add('coach',0,0,0,0,-12*w,8*w*blink);
  light('cue',w*blink);
 });
 gag(56,'voice0','voice2','prop','Pull the mic out of the argument.','Introduce the two outside guests.','rattle',({t,w,add,meet,light})=>{
  const side=sin(7*t);
  for(let i=0;i<3;i++){
   const j=i-1;
   add('p'+i,-1.07*j*w,0,0);
   add('voice'+i,-1.07*j*w,0,0,0,w*(j?j*(12+7*j*side):9*side));
   add('head'+i,0,0,0,w*(j?52*j:-49*side));
  }
  add('prop',0,0,0,0,w*34*side);
  meet('prop','head1',1.1*side,2.35+1.8*abs(side),-2.42);
  light('prop',w*abs(side));
 });
 gag(57,'prop','p1','p1','Put the tall vase upright.','Hit the tall vase with the mallet.','crunch',({d,t,w,add,light})=>{
  const ring=sin(9*t),hit=jump(t,.18,.58);
  add('prop',w*(3-d.poses.prop[0]),w*(-d.poses.prop[1]+1.8+2.6*abs(ring)-2*hit),0,0,w*11*ring);
  add('p1',0,w*(2+abs(ring)),w*-1.8,0,0,w*(90+9*ring));
  add('potter',0,0,0,0,-15*w,6*w*ring);
  add('rim',0,4*w*hit);
  light('p1',w*(.6+.26*ring));
 });
 gag(58,'w03','look1','w03','Pull the shower off the gardener.','Soak the right gardener with left water.','splash',({t,w,add,meet,light})=>{
  const flow=sin(7*t);
  add('gardener1',0,0,0,0,10*w*flow);
  for(let i=0;i<4;i++){
   const k='w0'+i,phase=sin(6*t-i);
   add(k,0,0,0,w*85*phase,0,14*w*phase);
   meet(k,'look1',-1.7*(3-i),5+4*sin(i*PI/3)+.65*phase,-.5, w*ease((t-.08*(3-i))/.28));
   light(k,w*(.66+.32*phase));
  }
  add('lever',0,0,0,0,w*17*flow);
 });
 gag(59,'bottle','p2','bottle','Stop the bottle from rolling.','Bowl the bottle into the tallest stack.','coin',({d,t,w,add,light})=>{
  const run=cos(4*t);
  add('bottle',w*(1.92*run-d.poses.bottle[0]),w*(-5.66+6*approach(w)),w*(-2.4-d.poses.bottle[2]),w*(-d.poses.bottle[3]),90*w,0);
  for(let i=0;i<3;i++){
   const r=sin(t*5+i*.86);
   add('p'+i,0,w*(7.8+2*r),0,w*120*r,w*39*r);
   light('p'+i,w*(.55+.42*r));
  }
  add('merchant',0,0,0,0,w*7*run,-7*w);
 });
 gag(60,'prop','p2','prop','Pull the skipping tape clear.','Try the green end of the tape deck.','gears',({d,t,w,add,meet,light})=>{
  const skip=sin(13*t),reverse=sin(5*t);
  add('prop',0,0,0,0,w*(22+13*skip));
  meet('prop','p2',-.7,3.9+1.51*abs(skip),-1.7);
  add('p1',-w*d.poses.p1[0]+2*w*reverse,0,0,0,490*w*reverse);
  add('librarian',0,0,0,w*12*skip,w*12*skip);
  for(let i=0;i<3;i++)light('p'+i,w*max(0,sin(13*t+2*i)));
 });
})();
