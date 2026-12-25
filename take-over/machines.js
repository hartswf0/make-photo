'use strict';
const catalog=new Map(),STEP=1/120;
const stocked={
 '18674-19':70,'3027-272':72,'3028-272':1,'3068b-22':4,'32018-70':72,'3795-11':322,
 '3941-22':4,'4150-22':4,'4150-3':1,'41539-1':322,'41539-70':19,'4589-10':2,
 '4589-11':1,'87079-11':322,'92438-70':308,'98138-11':322
};
function machine(number,name,make){
 if(catalog.has(number))throw Error('Duplicate model '+number);
 catalog.set(number,{name,make});
}
function buildMachine(i,round=0,sound=()=>{}){
 const {name,make}=catalog.get(i),groups={},poses={};let cur;
 function group(key,x=0,h=0,z=0){
   cur=groups[key]??={pivot:[x,h,z],rows:[]};
 }
 group('frame');
 function part(id,c,x,h,z,y=0){
   // Choose stocked moulds and colors before placing the part, for both screen and MPD.
   if(String(id)==='6143')id=3941;
   c=stocked[id+'-'+c]??c;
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
 const d={i,name,round,groups,poses,group,part,brick,plate,tile,pose,t:0,finish:null,hit:(x=0,f=2,m=1,k=1)=>sound(x,f,m,k)};
 function end(v,s){if(d.finish===null){d.finish=v;d.result=s||(v?'Locked.':'Try again.')}} 
 d.win=s=>end(true,s);d.fail=s=>end(false,s);
 Object.assign(d,make(d));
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
function mpd(a){
 if(a.original)return a.original;
 const id='scene-'+a.i+'.ldr',header=(f,s)=>['0 FILE '+f,'0 '+s,'0 Name: '+f,'0 Author: SCION / Take Over','0 !LDRAW_ORG Unofficial_Model'];
 const root=header(id,a.name),sub=[];
 let n=0;
 for(const [k,g] of Object.entries(a.groups)){
  if(!g.rows.length)continue;
  const [x,h,z]=g.pivot,o=[x*20,-h*8,z*20],file='m'+(++n)+'-'+k.replace(/[^a-z0-9-]/gi,'-')+'.ldr';
  if(n>1)root.push('0 STEP');
  root.push([1,16,...o,1,0,0,0,1,0,0,0,1,file].join(' '));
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
machine(40,'Drop gate',d=>{
 const rows={"bed":[[1,72,-160,-8,-60,1,0,0,0,1,0,0,0,1,"3036.dat"],[1,72,-160,-8,60,1,0,0,0,1,0,0,0,1,"3036.dat"],[1,72,0,-8,-60,1,0,0,0,1,0,0,0,1,"3036.dat"],[1,72,0,-8,60,1,0,0,0,1,0,0,0,1,"3036.dat"],[1,72,160,-8,-60,1,0,0,0,1,0,0,0,1,"3036.dat"],[1,72,160,-8,60,1,0,0,0,1,0,0,0,1,"3036.dat"],[1,0,-180,-16,0,0,0,1,0,1,0,-1,0,0,"3034.dat"],[1,0,180,-16,0,0,0,1,0,1,0,-1,0,0,"3034.dat"],[1,0,-220,-16,-60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,0,-220,-16,60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,0,220,-16,-60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,0,220,-16,60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,0,-80,-16,-70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,0,80,-16,-70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,0,-80,-16,70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,0,80,-16,70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,71,-80,-16,-50,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,-80,-16,-30,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,-80,-16,-10,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,-80,-16,10,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,-80,-16,30,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,-80,-16,50,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,80,-16,-50,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,80,-16,-30,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,80,-16,-10,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,80,-16,10,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,80,-16,30,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,80,-16,50,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,0,-80,-24,-70,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,0,80,-24,-70,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,0,-80,-24,70,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,0,80,-24,70,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,72,-120,-16,-90,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,72,120,-16,-90,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,14,0,-16,-90,1,0,0,0,1,0,0,0,1,"2431.dat"],[1,72,-120,-24,-90,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,72,120,-24,-90,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,72,-120,-16,90,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,72,120,-16,90,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,14,0,-16,90,1,0,0,0,1,0,0,0,1,"2431.dat"],[1,72,-120,-24,90,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,72,120,-24,90,1,0,0,0,1,0,0,0,1,"4162.dat"]],"trestle":[[1,0,-200,-24,60,-1,0,0,0,1,0,0,0,-1,"3020.dat"],[1,0,-180,-32,60,-1,0,0,0,1,0,0,0,-1,"3022.dat"],[1,0,-180,-40,60,-1,0,0,0,1,0,0,0,-1,"3022.dat"],[1,14,-210,-48,60,0,0,1,0,1,0,-1,0,0,"3039.dat"],[1,0,-200,-24,-60,-1,0,0,0,1,0,0,0,-1,"3020.dat"],[1,0,-180,-32,-60,-1,0,0,0,1,0,0,0,-1,"3022.dat"],[1,0,-180,-40,-60,-1,0,0,0,1,0,0,0,-1,"3022.dat"],[1,14,-210,-48,-60,0,0,1,0,1,0,-1,0,0,"3039.dat"],[1,14,-180,-48,60,-1,0,0,0,1,0,0,0,-1,"3022.dat"],[1,0,-180,-56,60,-1,0,0,0,1,0,0,0,-1,"3022.dat"],[1,14,-180,-64,60,-1,0,0,0,1,0,0,0,-1,"3022.dat"],[1,14,-180,-48,-60,-1,0,0,0,1,0,0,0,-1,"3022.dat"],[1,0,-180,-56,-60,-1,0,0,0,1,0,0,0,-1,"3022.dat"],[1,14,-180,-64,-60,-1,0,0,0,1,0,0,0,-1,"3022.dat"],[1,14,-180,-88,60,-1,0,0,0,1,0,0,0,-1,"3003.dat"],[1,14,-180,-88,-60,-1,0,0,0,1,0,0,0,-1,"3003.dat"],[1,14,-180,-112,60,-1,0,0,0,1,0,0,0,-1,"3003.dat"],[1,14,-180,-112,-60,-1,0,0,0,1,0,0,0,-1,"3003.dat"],[1,14,-170,-160,0,0,0,-1,0,1,0,1,0,0,"3307.dat"],[1,14,-190,-160,0,0,0,-1,0,1,0,1,0,0,"3307.dat"],[1,14,-180,-136,70,-1,0,0,0,1,0,0,0,-1,"3004.dat"],[1,14,-180,-136,-70,-1,0,0,0,1,0,0,0,-1,"3004.dat"],[1,14,-180,-160,70,-1,0,0,0,1,0,0,0,-1,"3004.dat"],[1,14,-180,-160,-70,-1,0,0,0,1,0,0,0,-1,"3004.dat"],[1,0,200,-24,-60,1,0,0,0,1,0,0,0,1,"3020.dat"],[1,0,180,-32,-60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,0,180,-40,-60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,14,210,-48,-60,0,0,-1,0,1,0,1,0,0,"3039.dat"],[1,0,200,-24,60,1,0,0,0,1,0,0,0,1,"3020.dat"],[1,0,180,-32,60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,0,180,-40,60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,14,210,-48,60,0,0,-1,0,1,0,1,0,0,"3039.dat"],[1,14,180,-48,-60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,0,180,-56,-60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,14,180,-64,-60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,14,180,-48,60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,0,180,-56,60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,14,180,-64,60,1,0,0,0,1,0,0,0,1,"3022.dat"],[1,14,180,-88,-60,1,0,0,0,1,0,0,0,1,"3003.dat"],[1,14,180,-88,60,1,0,0,0,1,0,0,0,1,"3003.dat"],[1,14,180,-112,-60,1,0,0,0,1,0,0,0,1,"3003.dat"],[1,14,180,-112,60,1,0,0,0,1,0,0,0,1,"3003.dat"],[1,14,170,-160,0,0,0,1,0,1,0,-1,0,0,"3307.dat"],[1,14,190,-160,0,0,0,1,0,1,0,-1,0,0,"3307.dat"],[1,14,180,-136,-70,1,0,0,0,1,0,0,0,1,"3004.dat"],[1,14,180,-136,70,1,0,0,0,1,0,0,0,1,"3004.dat"],[1,14,180,-160,-70,1,0,0,0,1,0,0,0,1,"3004.dat"],[1,14,180,-160,70,1,0,0,0,1,0,0,0,1,"3004.dat"]],"bridge":[[1,0,-120,-168,-60,1,0,0,0,1,0,0,0,1,"2445.dat"],[1,0,120,-168,-60,1,0,0,0,1,0,0,0,1,"2445.dat"],[1,0,-120,-168,60,1,0,0,0,1,0,0,0,1,"2445.dat"],[1,0,120,-168,60,1,0,0,0,1,0,0,0,1,"2445.dat"],[1,14,0,-176,-60,1,0,0,0,1,0,0,0,1,"4282.dat"],[1,14,-200,-176,-60,1,0,0,0,1,0,0,0,1,"3020.dat"],[1,14,200,-176,-60,1,0,0,0,1,0,0,0,1,"3020.dat"],[1,14,0,-176,60,1,0,0,0,1,0,0,0,1,"4282.dat"],[1,14,-200,-176,60,1,0,0,0,1,0,0,0,1,"3020.dat"],[1,14,200,-176,60,1,0,0,0,1,0,0,0,1,"3020.dat"],[1,71,0,-184,-50,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,160,-184,-50,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,-120,-184,-50,1,0,0,0,1,0,0,0,1,"2431.dat"],[1,71,0,-184,50,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,160,-184,50,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,71,-120,-184,50,1,0,0,0,1,0,0,0,1,"2431.dat"],[1,14,-160,-200,-70,1,0,0,0,1,0,0,0,1,"3008.dat"],[1,14,0,-200,-70,1,0,0,0,1,0,0,0,1,"3008.dat"],[1,14,160,-200,-70,1,0,0,0,1,0,0,0,1,"3008.dat"],[1,14,-160,-200,70,1,0,0,0,1,0,0,0,1,"3008.dat"],[1,14,0,-200,70,1,0,0,0,1,0,0,0,1,"3008.dat"],[1,14,160,-200,70,1,0,0,0,1,0,0,0,1,"3008.dat"],[1,0,-160,-208,-70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,0,0,-208,-70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,0,160,-208,-70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,0,-160,-208,70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,0,0,-208,70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,0,160,-208,70,1,0,0,0,1,0,0,0,1,"3460.dat"]],"cart":[[1,1,0,-24,0,1,0,0,0,1,0,0,0,1,"3958.dat"],[1,15,-20,-32,-20,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,15,-20,-32,20,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,15,20,-32,-20,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,15,20,-32,20,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,1,0,-48,-50,1,0,0,0,1,0,0,0,1,"3009.dat"],[1,1,-50,-48,0,0,0,1,0,1,0,-1,0,0,"3010.dat"],[1,1,50,-48,0,0,0,1,0,1,0,-1,0,0,"3010.dat"],[1,1,0,-32,50,1,0,0,0,1,0,0,0,1,"3666.dat"],[1,1,-50,-56,0,0,0,1,0,1,0,-1,0,0,"2431.dat"],[1,1,50,-56,0,0,0,1,0,1,0,-1,0,0,"2431.dat"],[1,14,0,-40,50,1,0,0,0,1,0,0,0,1,"3069b.dat"],[1,1,-30,-40,50,1,0,0,0,1,0,0,0,1,"3070b.dat"],[1,1,30,-40,50,1,0,0,0,1,0,0,0,1,"3070b.dat"],[1,14,-50,-40,50,1,0,0,0,1,0,0,0,1,"6141.dat"],[1,14,50,-40,50,1,0,0,0,1,0,0,0,1,"6141.dat"]],"blade":[[1,72,40,-192,0,1,0,0,0,1,0,0,0,1,"3036.dat"],[1,71,-20,-200,-40,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,71,-20,-200,0,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,71,-20,-200,40,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,71,20,-200,-40,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,71,20,-200,0,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,71,20,-200,40,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,71,60,-200,-40,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,71,60,-200,0,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,71,60,-200,40,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,0,100,-200,-40,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,0,100,-200,40,1,0,0,0,1,0,0,0,1,"3068b.dat"],[1,0,100,-216,0,1,0,0,0,1,0,0,0,1,"3003.dat"],[1,1,100,-240,0,1,0,0,0,1,0,0,0,1,"3941.dat"],[1,15,100,-248,0,1,0,0,0,1,0,0,0,1,"4032a.dat"]],"keeper":[[1,14,-60,-216,0,0,0,1,0,1,0,-1,0,0,"3034.dat"],[1,14,60,-216,0,0,0,1,0,1,0,-1,0,0,"3034.dat"],[1,14,230,-216,0,0,0,1,0,1,0,-1,0,0,"3460.dat"],[1,14,160,-216,-70,1,0,0,0,1,0,0,0,1,"3666.dat"],[1,14,90,-216,-70,1,0,0,0,1,0,0,0,1,"3024.dat"],[1,0,160,-224,-70,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,14,160,-216,70,1,0,0,0,1,0,0,0,1,"3666.dat"],[1,14,90,-216,70,1,0,0,0,1,0,0,0,1,"3024.dat"],[1,0,160,-224,70,1,0,0,0,1,0,0,0,1,"4162.dat"],[1,0,230,-224,0,0,0,1,0,1,0,-1,0,0,"6636.dat"],[1,14,-220,-216,0,0,0,1,0,1,0,-1,0,0,"3034.dat"],[1,0,-210,-224,0,0,0,1,0,1,0,-1,0,0,"4162.dat"],[1,0,-230,-224,0,0,0,1,0,1,0,-1,0,0,"4162.dat"],[1,14,0,-224,-50,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,14,0,-224,50,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,14,-60,-224,0,0,0,1,0,1,0,-1,0,0,"3020.dat"],[1,14,60,-224,0,0,0,1,0,1,0,-1,0,0,"3020.dat"],[1,14,0,-224,-70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,14,0,-224,70,1,0,0,0,1,0,0,0,1,"3460.dat"],[1,14,-70,-248,-20,0,0,-1,0,1,0,1,0,0,"3039.dat"],[1,14,-70,-248,20,0,0,-1,0,1,0,1,0,0,"3039.dat"],[1,14,-60,-248,50,-1,0,0,0,1,0,0,0,-1,"3039.dat"],[1,14,-60,-248,-50,1,0,0,0,1,0,0,0,1,"3039.dat"],[1,14,70,-248,-20,0,0,1,0,1,0,-1,0,0,"3039.dat"],[1,14,70,-248,20,0,0,1,0,1,0,-1,0,0,"3039.dat"],[1,14,60,-248,50,-1,0,0,0,1,0,0,0,-1,"3039.dat"],[1,14,60,-248,-50,1,0,0,0,1,0,0,0,1,"3039.dat"],[1,0,-70,-256,0,0,0,1,0,1,0,-1,0,0,"2431.dat"],[1,0,70,-256,0,0,0,1,0,1,0,-1,0,0,"2431.dat"]],"drum":[[1,4,0,-224,0,1,0,0,0,1,0,0,0,1,"3941.dat"],[1,15,0,-232,0,1,0,0,0,1,0,0,0,1,"4032a.dat"],[1,4,0,-256,0,1,0,0,0,1,0,0,0,1,"3941.dat"],[1,4,0,-264,0,1,0,0,0,1,0,0,0,1,"4032a.dat"]]};
 for(const [key,r] of Object.entries(rows)){d.group(key);d.groups[key].rows=r}
 d.original="0 FILE packing-line.ldr\r\n0 Packing Line 10 / slide gate works\r\n0 Name: packing-line.ldr\r\n0 Author: SCION | Take Over\r\n0 !LDRAW_ORG Unofficial_Model\r\n1 16 0 0 0 1 0 0 0 1 0 0 0 1 bed.ldr\r\n0 STEP\r\n1 16 -180 -16 0 -1 0 0 0 1 0 0 0 -1 trestle.ldr\r\n1 16 180 -16 0 1 0 0 0 1 0 0 0 1 trestle.ldr\r\n0 STEP\r\n1 16 0 -160 0 1 0 0 0 1 0 0 0 1 bridge.ldr\r\n0 STEP\r\n1 16 0 -16 0 1 0 0 0 1 0 0 0 1 cart.ldr\r\n0 STEP\r\n1 16 40 -184 0 1 0 0 0 1 0 0 0 1 blade.ldr\r\n0 STEP\r\n1 16 0 -208 0 1 0 0 0 1 0 0 0 1 keeper.ldr\r\n0 STEP\r\n1 16 0 -200 0 1 0 0 0 1 0 0 0 1 drum.ldr\r\n0 NOFILE\r\n0 FILE bed.ldr\r\n0 Runway / six base plates with two continuous tiled ways\r\n0 Name: bed.ldr\r\n0 Author: SCION | Take Over\r\n0 !LDRAW_ORG Unofficial_Model\r\n1 72 -160 -8 -60 1 0 0 0 1 0 0 0 1 3036.dat\r\n1 72 -160 -8 60 1 0 0 0 1 0 0 0 1 3036.dat\r\n1 72 0 -8 -60 1 0 0 0 1 0 0 0 1 3036.dat\r\n1 72 0 -8 60 1 0 0 0 1 0 0 0 1 3036.dat\r\n1 72 160 -8 -60 1 0 0 0 1 0 0 0 1 3036.dat\r\n1 72 160 -8 60 1 0 0 0 1 0 0 0 1 3036.dat\r\n0 STEP\r\n1 0 -180 -16 0 0 0 1 0 1 0 -1 0 0 3034.dat\r\n1 0 180 -16 0 0 0 1 0 1 0 -1 0 0 3034.dat\r\n1 0 -220 -16 -60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 0 -220 -16 60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 0 220 -16 -60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 0 220 -16 60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 0 -80 -16 -70 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 0 80 -16 -70 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 0 -80 -16 70 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 0 80 -16 70 1 0 0 0 1 0 0 0 1 3460.dat\r\n0 STEP\r\n1 71 -80 -16 -50 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 -80 -16 -30 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 -80 -16 -10 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 -80 -16 10 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 -80 -16 30 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 -80 -16 50 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 80 -16 -50 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 80 -16 -30 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 80 -16 -10 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 80 -16 10 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 80 -16 30 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 80 -16 50 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 0 -80 -24 -70 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 0 80 -24 -70 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 0 -80 -24 70 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 0 80 -24 70 1 0 0 0 1 0 0 0 1 4162.dat\r\n0 STEP\r\n1 72 -120 -16 -90 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 72 120 -16 -90 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 14 0 -16 -90 1 0 0 0 1 0 0 0 1 2431.dat\r\n1 72 -120 -24 -90 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 72 120 -24 -90 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 72 -120 -16 90 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 72 120 -16 90 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 14 0 -16 90 1 0 0 0 1 0 0 0 1 2431.dat\r\n1 72 -120 -24 90 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 72 120 -24 90 1 0 0 0 1 0 0 0 1 4162.dat\r\n0 NOFILE\r\n0 FILE trestle.ldr\r\n0 Yellow end portal / twin arch\r\n0 Name: trestle.ldr\r\n0 Author: SCION | Take Over\r\n0 !LDRAW_ORG Unofficial_Model\r\n1 0 20 -8 -60 1 0 0 0 1 0 0 0 1 3020.dat\r\n1 0 0 -16 -60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 0 0 -24 -60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 14 30 -32 -60 0 0 -1 0 1 0 1 0 0 3039.dat\r\n1 0 20 -8 60 1 0 0 0 1 0 0 0 1 3020.dat\r\n1 0 0 -16 60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 0 0 -24 60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 14 30 -32 60 0 0 -1 0 1 0 1 0 0 3039.dat\r\n0 STEP\r\n1 14 0 -32 -60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 0 0 -40 -60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 14 0 -48 -60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 14 0 -32 60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 0 0 -40 60 1 0 0 0 1 0 0 0 1 3022.dat\r\n1 14 0 -48 60 1 0 0 0 1 0 0 0 1 3022.dat\r\n0 STEP\r\n1 14 0 -72 -60 1 0 0 0 1 0 0 0 1 3003.dat\r\n1 14 0 -72 60 1 0 0 0 1 0 0 0 1 3003.dat\r\n0 STEP\r\n1 14 0 -96 -60 1 0 0 0 1 0 0 0 1 3003.dat\r\n1 14 0 -96 60 1 0 0 0 1 0 0 0 1 3003.dat\r\n0 STEP\r\n1 14 -10 -144 0 0 0 1 0 1 0 -1 0 0 3307.dat\r\n1 14 10 -144 0 0 0 1 0 1 0 -1 0 0 3307.dat\r\n1 14 0 -120 -70 1 0 0 0 1 0 0 0 1 3004.dat\r\n1 14 0 -120 70 1 0 0 0 1 0 0 0 1 3004.dat\r\n1 14 0 -144 -70 1 0 0 0 1 0 0 0 1 3004.dat\r\n1 14 0 -144 70 1 0 0 0 1 0 0 0 1 3004.dat\r\n0 NOFILE\r\n0 FILE bridge.ldr\r\n0 Twin beams / the upper layer crosses each butt joint\r\n0 Name: bridge.ldr\r\n0 Author: SCION | Take Over\r\n0 !LDRAW_ORG Unofficial_Model\r\n1 0 -120 -8 -60 1 0 0 0 1 0 0 0 1 2445.dat\r\n1 0 120 -8 -60 1 0 0 0 1 0 0 0 1 2445.dat\r\n1 0 -120 -8 60 1 0 0 0 1 0 0 0 1 2445.dat\r\n1 0 120 -8 60 1 0 0 0 1 0 0 0 1 2445.dat\r\n0 STEP\r\n1 14 0 -16 -60 1 0 0 0 1 0 0 0 1 4282.dat\r\n1 14 -200 -16 -60 1 0 0 0 1 0 0 0 1 3020.dat\r\n1 14 200 -16 -60 1 0 0 0 1 0 0 0 1 3020.dat\r\n1 14 0 -16 60 1 0 0 0 1 0 0 0 1 4282.dat\r\n1 14 -200 -16 60 1 0 0 0 1 0 0 0 1 3020.dat\r\n1 14 200 -16 60 1 0 0 0 1 0 0 0 1 3020.dat\r\n0 STEP\r\n1 71 0 -24 -50 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 160 -24 -50 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 -120 -24 -50 1 0 0 0 1 0 0 0 1 2431.dat\r\n1 71 0 -24 50 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 160 -24 50 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 71 -120 -24 50 1 0 0 0 1 0 0 0 1 2431.dat\r\n1 14 -160 -40 -70 1 0 0 0 1 0 0 0 1 3008.dat\r\n1 14 0 -40 -70 1 0 0 0 1 0 0 0 1 3008.dat\r\n1 14 160 -40 -70 1 0 0 0 1 0 0 0 1 3008.dat\r\n1 14 -160 -40 70 1 0 0 0 1 0 0 0 1 3008.dat\r\n1 14 0 -40 70 1 0 0 0 1 0 0 0 1 3008.dat\r\n1 14 160 -40 70 1 0 0 0 1 0 0 0 1 3008.dat\r\n0 STEP\r\n1 0 -160 -48 -70 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 0 0 -48 -70 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 0 160 -48 -70 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 0 -160 -48 70 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 0 0 -48 70 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 0 160 -48 70 1 0 0 0 1 0 0 0 1 3460.dat\r\n0 NOFILE\r\n0 FILE blade.ldr\r\n0 Sliding floor / smooth upper skin and paired pull knob\r\n0 Name: blade.ldr\r\n0 Author: SCION | Take Over\r\n0 !LDRAW_ORG Unofficial_Model\r\n1 72 0 -8 0 1 0 0 0 1 0 0 0 1 3036.dat\r\n0 STEP\r\n1 71 -60 -16 -40 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 71 -60 -16 0 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 71 -60 -16 40 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 71 -20 -16 -40 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 71 -20 -16 0 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 71 -20 -16 40 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 71 20 -16 -40 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 71 20 -16 0 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 71 20 -16 40 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 0 60 -16 -40 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 0 60 -16 40 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 0 60 -32 0 1 0 0 0 1 0 0 0 1 3003.dat\r\n0 STEP\r\n1 1 60 -56 0 1 0 0 0 1 0 0 0 1 3941.dat\r\n1 15 60 -64 0 1 0 0 0 1 0 0 0 1 4032a.dat\r\n0 NOFILE\r\n0 FILE keeper.ldr\r\n0 Two cross ties retain blade / throat above\r\n0 Name: keeper.ldr\r\n0 Author: SCION | Take Over\r\n0 !LDRAW_ORG Unofficial_Model\r\n1 14 -60 -8 0 0 0 1 0 1 0 -1 0 0 3034.dat\r\n1 14 60 -8 0 0 0 1 0 1 0 -1 0 0 3034.dat\r\n1 14 230 -8 0 0 0 1 0 1 0 -1 0 0 3460.dat\r\n1 14 160 -8 -70 1 0 0 0 1 0 0 0 1 3666.dat\r\n1 14 90 -8 -70 1 0 0 0 1 0 0 0 1 3024.dat\r\n1 0 160 -16 -70 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 14 160 -8 70 1 0 0 0 1 0 0 0 1 3666.dat\r\n1 14 90 -8 70 1 0 0 0 1 0 0 0 1 3024.dat\r\n1 0 160 -16 70 1 0 0 0 1 0 0 0 1 4162.dat\r\n1 0 230 -16 0 0 0 1 0 1 0 -1 0 0 6636.dat\r\n1 14 -220 -8 0 0 0 1 0 1 0 -1 0 0 3034.dat\r\n1 0 -210 -16 0 0 0 1 0 1 0 -1 0 0 4162.dat\r\n1 0 -230 -16 0 0 0 1 0 1 0 -1 0 0 4162.dat\r\n0 STEP\r\n1 14 0 -16 -50 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 14 0 -16 50 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 14 -60 -16 0 0 0 1 0 1 0 -1 0 0 3020.dat\r\n1 14 60 -16 0 0 0 1 0 1 0 -1 0 0 3020.dat\r\n1 14 0 -16 -70 1 0 0 0 1 0 0 0 1 3460.dat\r\n1 14 0 -16 70 1 0 0 0 1 0 0 0 1 3460.dat\r\n0 STEP\r\n1 14 -70 -40 -20 0 0 -1 0 1 0 1 0 0 3039.dat\r\n1 14 -70 -40 20 0 0 -1 0 1 0 1 0 0 3039.dat\r\n1 14 -60 -40 50 -1 0 0 0 1 0 0 0 -1 3039.dat\r\n1 14 -60 -40 -50 1 0 0 0 1 0 0 0 1 3039.dat\r\n1 14 70 -40 -20 0 0 1 0 1 0 -1 0 0 3039.dat\r\n1 14 70 -40 20 0 0 1 0 1 0 -1 0 0 3039.dat\r\n1 14 60 -40 50 -1 0 0 0 1 0 0 0 -1 3039.dat\r\n1 14 60 -40 -50 1 0 0 0 1 0 0 0 1 3039.dat\r\n0 STEP\r\n1 0 -70 -48 0 0 0 1 0 1 0 -1 0 0 2431.dat\r\n1 0 70 -48 0 0 0 1 0 1 0 -1 0 0 2431.dat\r\n0 NOFILE\r\n0 FILE cart.ldr\r\n0 Blue saddle / the front lip is low to reveal the load\r\n0 Name: cart.ldr\r\n0 Author: SCION | Take Over\r\n0 !LDRAW_ORG Unofficial_Model\r\n1 1 0 -8 0 1 0 0 0 1 0 0 0 1 3958.dat\r\n0 STEP\r\n1 15 -20 -16 -20 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 15 -20 -16 20 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 15 20 -16 -20 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 15 20 -16 20 1 0 0 0 1 0 0 0 1 3068b.dat\r\n1 1 0 -32 -50 1 0 0 0 1 0 0 0 1 3009.dat\r\n1 1 -50 -32 0 0 0 1 0 1 0 -1 0 0 3010.dat\r\n1 1 50 -32 0 0 0 1 0 1 0 -1 0 0 3010.dat\r\n1 1 0 -16 50 1 0 0 0 1 0 0 0 1 3666.dat\r\n0 STEP\r\n1 1 -50 -40 0 0 0 1 0 1 0 -1 0 0 2431.dat\r\n1 1 50 -40 0 0 0 1 0 1 0 -1 0 0 2431.dat\r\n1 14 0 -24 50 1 0 0 0 1 0 0 0 1 3069b.dat\r\n1 1 -30 -24 50 1 0 0 0 1 0 0 0 1 3070b.dat\r\n1 1 30 -24 50 1 0 0 0 1 0 0 0 1 3070b.dat\r\n1 14 -50 -24 50 1 0 0 0 1 0 0 0 1 6141.dat\r\n1 14 50 -24 50 1 0 0 0 1 0 0 0 1 6141.dat\r\n0 NOFILE\r\n0 FILE drum.ldr\r\n0 Loose load / red drum with white band\r\n0 Name: drum.ldr\r\n0 Author: SCION | Take Over\r\n0 !LDRAW_ORG Unofficial_Model\r\n1 4 0 -24 0 1 0 0 0 1 0 0 0 1 3941.dat\r\n1 15 0 -32 0 1 0 0 0 1 0 0 0 1 4032a.dat\r\n1 4 0 -56 0 1 0 0 0 1 0 0 0 1 3941.dat\r\n1 4 0 -64 0 1 0 0 0 1 0 0 0 1 4032a.dat\r\n0 NOFILE\r\n";
 d.view=[16,21];
 let x=-4,v=0,latch=0,drop=0,vy=0,rebounds=0,goal=x,open=false;
 d.pose('cart',x);
 return {
  hint:()=>open?'Watch the red drum.':'Center the blue cart. Let go to open the gate.',
  input:'drag',
  tick(t,u,fire,active,dt){
   if(!open){
    if(active)goal=Math.round(5*u);
    const old=x;v+=(144*(goal-x)-22*v)*dt;x=Math.max(-5,Math.min(5,x+v*dt));
    if(Math.abs(goal-x)<.003&&Math.abs(v)<.035){x=goal;v=0}
    if(Math.round(old)!==Math.round(x))d.hit(x,.28,1,2)
    if(fire){open=true;d.hit(x,1,1,0)}
   }else if(latch<5){
    latch=Math.min(5,latch+11.7*dt);
    if(latch===5)d.hit(5,3,2,1)
   }else{
    vy+=55*dt;drop+=vy*dt;
    const a=Math.abs(x),contact=a<=1.001?8.4:a<3.999?7.2:9.2;
    if(drop>=contact){
     drop=contact;d.hit(0,Math.abs(vy)*.18,1.4,rebounds?0:1);vy*=-.26;
     if(++rebounds===3){if(a<=1.001)d.win('Caught in the cart.');else d.fail(a<3.999?'On the rim.':'The drum missed.')}
    }
   }
   d.pose('cart',x);d.pose('blade',latch);d.pose('drum',0,-drop*2.5)
  },
  auto(t){let k=Math.min(1,Math.max(0,(t-.6)/1.35));return [-.8*(1-k*k*(3-2*k)),!open&&t>2.4]}
 }
});

;
// AIR / fifteen moving interfaces, two memory instruments and two material puzzles.
(()=>{
 const {PI,sin,cos,abs,sign,min,max,round,floor}=Math;
 const clip=(x,a=0,b=1)=>max(a,min(b,x)),fade=n=>{n=clip(n);return n*n*(3-2*n)},
       slide=(x,y,rate,dt)=>x+clip(y-x,-dt*rate,dt*rate),
       lane=u=>clip(round(u*1.5)+1,0,2), pulse=(t,z)=>t>=z&&t<z+1/120,
       wrap=x=>((x+180)%360+360)%360-180;
 const K=0,W=15,Y=14,R=4,B=1,G=2,S=71,N=72,T=19,C=70,O=25;
 const sides=[-1,1],trio=[0,1,2],track=[-4,0,4];
 function rail(d,x,h,z,w,depth,color=S){
   for(let v=z-depth/2;v<z+depth/2;v+=2){
     let left=w;
     while(left){let n=left>=4?4:2;d.tile(n,2,color,x+w/2-left+n/2,h,v+1);left-=n}
   }
 }
 function gear(d,key,x,h,z,size,color){
   // Shaft across a front bearing with a rear stop bush. h references hole axis.
   d.group(key,x,h,z);
   const phase=key==='right'?PI/16:0,c=cos(phase),s=sin(phase),r=[c,s,0,-s,c,0,0,0,1];
   d.part(3705,K,x,h,z-.5,[0,s,c,0,c,-s,-1,0,0]);d.part(3713,S,x,h,z-2,r);
   d.part(size,color,x,h,z+1,r);
   
 }
 function dial(d,key,x,h,z){
   d.group('frame');d.part(3680,K,x,h,z);
   d.group(key,x,h,z);d.part(3679,S,x,h,z)
 }
 function resolve(d,v,ok,bad){if(v)d.win(ok);else d.fail(bad)}
 function ticks(d){
   let prev=null;
   return (x,spacing=1,m=.7)=>{let n=round(x/spacing);if(prev!==n&&prev!==null)d.hit(clip(x,-5,5),.55,m,3);prev=n}
 }
 // 01. A single pearl sled passes between two opposing crab claws.
 machine(1,'Pearl pincers',d=>{
   const {part,brick,plate,tile,group,pose,hit}=d;
   d.view=[6,34];
   plate(16,8,B,0,1,0);rail(d,0,2,0,16,2);
   for(let s of sides){
     for(let x of [-4,0,4]){tile(4,2,x===0?S:B,x,2,s*2);tile(4,1,B,x,2,s*3.5)}
     group(s<0?'far':'near');
     plate(6,2,R,0,3,s*2);
     for(let x of [-2,2]){
       part(6143,R,x,6,s*2);part(6143,R,x,9,s*2);
       part(49668,W,x+.5*sign(x),10,s*1.5,s<0?180:0);
       part(49668,W,x-.5*sign(x),10,s*1.5,s<0?180:0)
     }
     brick(2,1,R,0,6,s*2.5);
     if(s<0){
      for(let x of [-.5,.5]){
        part('3062b',R,x,9,s*2.5);
        part('3062b',W,x,12,s*2.5);
        part(98138,K,x,13,s*2.5)
      }
     }else tile(2,1,O,0,7,s*2.5)
     group('frame')
   }
   group('raft');plate(2,2,Y,0,3,0);part(6143,Y,0,6,0);part(18674,Y,0,7,0);part(33176,W,0,7.5,0);
   let at=null,locked=0;const speed=1.23+.12*d.round,beat=t=>-4.65*cos(t*speed)*(.31+.69*abs(cos(t*speed))),click=ticks(d);
   return {hint:'Tap when the pearl is between the claws.',input:'tap',
    tick(t,u,fire){
      if(at===null){pose('near',0,0,1);pose('far',0,0,-1);locked=beat(t);click(locked);pose('raft',locked);if(fire){at=t;hit(locked,2.6)}}
      else {let p=fade((t-at)/.25);pose('far',0,0,.25*p-1);pose('near',0,0,1-.25*p);
       if(t-at>.58)resolve(d,abs(locked)<.38,'The claws hold the pearl.','The pearl slipped past.')}
    },auto:t=>[0,pulse(t,PI*1.5/speed)]}
 })
 // 02. A floating stair must close a broken blue-white crossing.
 machine(2,'The floe bridge',d=>{
   const {plate,brick,tile,group,part,pose,hit}=d;d.view=[8,42];
   plate(12,6,B,0,1,0);
   for(let x of [-5,5]){
    brick(2,6,1,x,4,0);
    for(let z of [-2,0,2])part('3039',W,x,7,z+(x<0?.5:-.5),x<0?0:180)
   }
   for(let x of [-3,3]){brick(2,6,S,x,4,0);for(let z of [-2,0,2])plate(2,2,W,x,5,z)}
   rail(d,0,2,0,4,6,1);
   let slot=[-2,2,0][d.round];
   group('floe');plate(4,2,1,0,3,0);plate(4,2,B,0,4,0);tile(4,2,W,0,5,0);
   group('crew');
   for(let k of trio){
    let x=-3,z=track[k]/2;
    group(z===slot?'crossing':'crew');part('3062b',z===slot?O:N,x-.5,8,z+.5);part(4589,Y,x-.5,11,z+.5)
   }
   group('flag');part('3062b',R,3.5,8,slot+.5);part('3062b',R,3.5,11,slot+.5);part(6141,Y,3.5,12,slot+.5);
   let z=-slot||-2,locked=null,click=ticks(d);
   return {hint:'Slide the ice toward the red beacon. Release to cross.',input:'drag',
    tick(t,u,fire,active,dt){
     if(locked===null){
      if(active)z=slide(z,clip(round(u*3),-2,2),6,dt);
      pose('floe',0,0,z);click(z);
      if(fire){locked=t;hit(z,2)}
     }else if(abs(z-slot)>.24)d.fail('Open water between the floes.');
     else {
       const p=clip((t-locked-.12)/1.06);
       pose('crossing',6*fade(p),2.4*sin(PI*p));
       if(p===1){hit(2.5,1.5);d.win('The explorer made it across.')}
     }
    },auto:t=>[t<1?-(slot||2)/3:slot/3,pulse(t,3.2)]}
 })
 // 03. Two 16 tooth wheels carried on parallel axles at two-stud pitch.
 machine(3,'Twin witness',d=>{
   let {part,brick,tile,plate,group,pose,hit}=d;d.view=[13,20];
   plate(12,6,N,0,1,0);
   for(let s of sides){
    let x=4*s;
    brick(2,4,C,x,4,-1);brick(2,4,C,x,7,-1);
    part(6143,71,x,10,-1);part(6143,71,x,13,-1);part(6143,71,x,16,-1);
    part('30367c',14,x,19,-1);part(6141,4,x,20,-1);
    part('2412b',71,x,8,.5)
   }
   brick(4,2,C,0,4,-1);brick(4,2,C,0,7,-1);
   for(let s of sides){
    brick(2,1,N,s,10,-.5);
    part(3700,K,s,16,-.5);
    brick(2,1,N,s,13,-.5);
    brick(2,1,C,s,10,-1.5);brick(2,1,C,s,13,-1.5);part(3700,K,s,16,-1.5)
   }
   plate(6,2,Y,0,17,-1);
   for(let s of sides)part(4589,Y,s*2.5,20,-.5);
   // Eye level: independent gears clear the lower face. Two bushings mark the pupils.
   gear(d,'left',-1,14.75,-.5,4019,S);
   gear(d,'right',1,14.75,-.5,4019,S);
   group('frame');brick(4,2,R,0,4,1);tile(2,1,Y,0,2,2.5);
   rail(d,0,5,1,4,2,K);
   group('jaw');plate(2,2,Y,0,6,1);part('2412b',K,0,7,1.5);
   let a=null,x=0,click=ticks(d),rate=2.27+.26*d.round;
   return {hint:'Match the brass tongue to the yellow tile.',input:'tap',
    tick(t,u,fire){
     if(a===null){
      let ang=t*rate;x=.99*cos(ang);
      pose('left',0,0,0,0,ang*180/PI);pose('right',0,0,0,0,-ang*180/PI);
      pose('jaw',x);click(x,.5);
      if(fire){a=t;hit(x,3)}
     }else if(t-a>.4)resolve(d,abs(x)<.39,'The witness falls silent.','The jaw is out of line.')
    },auto:t=>[0,pulse(t,PI*2.5/rate)]}
 })
 // 04. A temple portico moves across the sun disk.
 machine(4,'The noon aperture',d=>{
   let {part,brick,tile,plate,pose,group}=d;d.view=[0,12];
   plate(12,6,T,0,1,0);
   let gx=[2,-3,3][d.round];
   for(let s of sides){
    for(let l=1;l<=3;l++)brick(2,2,C,5*s,1+3*l,-2);
    part('3942c',Y,s*5,16,-2)
   }
   for(let l=1;l<=2;l++)brick(2,2,T,gx,1+3*l,-2);
   part(6143,Y,gx,10,-2);part('30367c',Y,gx,13,-2)
   rail(d,0,2,0,12,2,T);for(let x of track)brick(4,1,C,x,4,1.5);
   group('portal');plate(6,2,N,0,3,0);
   for(let s of sides){
    part(6143,C,2*s,6,0);part(6143,T,2*s,9,0);part(6143,C,2*s,12,0);
   }
   for(let z of [-.5,.5])part(3307,T,0,18,z);
   plate(6,2,Y,0,19,0);
   for(let s of sides)part('3039',T,s*1.5,22,0,s>0?-90:90);
   part(6143,Y,0,22,0);part('30367c',Y,0,25,0);
   let x=-sign(gx)*3,hold=0,click=ticks(d);
   return {hint:'Frame the golden sun beneath the arch.',input:'drag',
    tick(t,u,fire,active,dt){
     if(active)x=slide(x,clip(round(u*6),-3,3),4.3,dt);
     pose('portal',x);click(x);
     hold=active&&abs(x-gx)<.1?hold+dt:0;
     if(hold>.72){d.hit(x,2);d.win('Noon shines through.')}
    },auto:t=>[t<1.3?-sign(gx)*.6:gx/6,false]}
 })
 // 05. Three palm-sized candy barrels. Follow the chocolate as the lids turn away.
 machine(5,'The sugar doors',d=>{
   let {part,brick,plate,tile,pose,group,hit}=d;d.view=[8,30];
   plate(12,6,C,0,1,0);
   const good=[0,2,1][d.round],tones=[O,R,B];
   for(let k of trio){
    let x=track[k];group('frame');
    brick(4,2,C,x,4,0);plate(4,2,T,x,5,0);
    dial(d,'sweet'+k,x,6,0);plate(2,2,W,x,7,0);
    brick(2,1,tones[k],x,10,-.5);brick(2,1,W,x,10,.5);
    plate(2,2,tones[k],x,11,0);part('30367c',W,x,14,0);
    part(6141,tones[k],x,15,0);
    group('frame');plate(4,2,T,x,2,2)
   }
   // Icing seams on a tiled trail identify one dispenser.
   for(let k of trio)part(6141,k===good?C:W,track[k]+.5,3,1.5);
   let picked=-1,at=0;
   return {hint:'Turn the barrel with the chocolate button.',input:'tap',
    tick(t,u,fire){
     if(picked<0&&fire){picked=lane(u);at=t;hit(track[picked],2)}
     if(picked>=0){pose('sweet'+picked,0,0,0,180*fade((t-at)/.63));
      if(t-at>.71)resolve(d,picked===good,'Dark chocolate.','Only icing.')}
    },auto:t=>[track[good]/6,pulse(t,2.75)]}
 })

 // 06. A velocity puzzle. The watchdog sits on a swivelling kennel floor.
 machine(6,'Night watch',d=>{
   let {group,brick,tile,plate,part,hit,pose}=d;d.view=[-12,25];
   plate(16,8,N,0,1,0);rail(d,0,2,2,16,4,N);
   for(let x of [-6,-2,2,6])tile(4,1,x===6?G:Y,x,2,-.5)
   for(let s of sides){
    brick(2,2,S,s*6,4,-2);brick(2,2,S,s*6,7,-2);brick(2,2,N,s*6,10,-2);
    part('30367c',s>0?G:R,s*6,13,-2)
   }
   brick(4,2,C,0,4,-2);dial(d,'guard',0,5,-2);
   plate(2,2,C,0,6,-2);brick(2,2,C,0,9,-2);
   brick(2,2,T,0,13,-2);plate(2,3,T,0,10,-1.5);tile(2,1,K,0,11,-.5);
   for(let s of sides){part(4589,C,s*.5,16,-2.5);part(98138,K,s*.5,14,-1.5)}
   group('bike');part('18895c01',R,-4.1,4.07675,2,-90);
   let x=-3.6,v=0,rattle=0,turn=0,won=0;
   return {hint:'Drag the bike slowly to green. Don’t wake the guard.',input:'drag',
    tick(t,u,fire,active,dt){
     let want=active?clip(u*8,-3.6,3.6):-3.6;
     v=slide(v,clip((want-x)*5.2,-8,8),23,dt);
     x=clip(x+v*dt,-3.6,3.6);
     rattle=clip(rattle+dt*(abs(v)>4.3-.25*d.round?2.2:-1.2));
     turn=slide(turn,rattle*95,155,dt);pose('guard',0,0,0,turn);pose('bike',x+3.6);
     if(rattle>.98){hit(x,4);d.fail('The guard turned around.')}
     won=active&&x>3.52?won+dt:0;
     if(won>.4){hit(4,2);d.win('Through the gate in silence.')}
    },auto:t=>[clip(-.5+max(0,t-.6)*.26,-.5,.5),false]}
 })
 // 07. Three bell plungers rise from a mahogany upright.
 machine(7,'After hours',d=>{
   const {group,part,brick,plate,tile,pose,hit}=d;d.view=[4,32];
   plate(12,6,C,0,1,0);
   for(let k=1;k<=4;k++){brick(6,2,C,-3,3*k+1,-2);brick(6,2,C,3,3*k+1,-2)}
   plate(12,2,K,0,14,-2);for(let x of [-2,2])tile(2,1,W,x,15,-1.5)
   for(let x of [-5.5,-2.5,2.5,5.5]){brick(1,4,C,x,4,1);brick(1,4,C,x,7,1);tile(1,4,K,x,8,1)}
   for(let x of [-4,0,4]){
    for(let z of [0,2])tile(2,2,K,x,2,z);
    part(6143,Y,x,17,-2);part('30367c',Y,x,20,-2)
   }
   for(let x of [-1.5,1.5]){brick(1,4,C,x,4,1);brick(1,4,C,x,7,1);tile(1,4,K,x,8,1)}
   const tune=[[0,2,1],[2,1,2,0],[1,2,0,2,1]][d.round];
   for(let k of trio){let x=track[k];group('key'+k);
     brick(2,4,W,x,5,1);plate(2,4,W,x,6,1);tile(2,2,[R,Y,B][k],x,7,2);tile(2,2,W,x,7,0)}
   let end=tune.length*.68+.24,n=0,last=-1,pressed=-1,at=-2;
   return {hint:()=>d.t<end?'Watch the keys lift.':'Tap the same keys in order.',input:'tap',
    tick(t,u,fire){
      if(t<end){let i=floor(t/.68);if(i!==last&&i<tune.length){pressed=tune[i];last=i;at=t;hit(track[pressed],1.4,1.65-pressed*.48,0)}}
      else if(fire&&n<tune.length){
       let k=lane(u);hit(track[k],2,1.65-k*.48,0);
       if(k!==tune[n])d.fail('Wrong key. Listen again.');else{n++;pressed=k;at=t}
      }
      for(let k of trio)pose('key'+k,0,k===pressed?2.15*sin(PI*clip((t-at)/.46)):0);
      if(n===tune.length&&t-at>.46)d.win('The saloon plays it back.')
    },auto:t=>{let i=clip(floor((t-end)/.64),0,tune.length-1);return [track[tune[i]]/6,pulse(t,end+.27+i*.64)]}}
 })
 // 08. A vane around a turntable. Red tips must point to the two red shores.
 machine(8,'Crosswind',d=>{
  let {group,part,brick,plate,tile,pose,hit}=d;d.view=[8,49];
  let tip=[-3,3,0][d.round],angle=Math.atan(-tip/6)*180/PI;plate(8,8,1,0,1,0);
  for(let s of sides){
    plate(4,8,2,s*6,1,0);
    for(let z of [-3,3])plate(6,2,2,s*5,2,z);
    for(let z of [-3,3])if(z!==tip*s){part(6143,G,s*6,5,z);part(4589,Y,s*6+.5,8,z+.5)}
  }
  for(let s of sides){
    let z=tip*s;
    if(tip===0)plate(4,2,G,s*6,2,0);
    part(6143,R,s*6,5,z);part('30367c',R,s*6,8,z)
  }
  brick(2,2,K,0,4,0);part(6143,Y,0,7,0);dial(d,'wing',0,8,0);
  plate(10,2,W,0,9,0);plate(2,6,W,0,10,0);
  for(let s of sides){plate(2,2,W,0,11,s*2);tile(2,2,R,4*s,10,0);tile(2,2,W,2*s,10,0)}
  part('30367c',Y,0,13,0);
  let a=-87,go=null,click=ticks(d);
  return {hint:'Point both wing tips at the red beacons. Release.',input:'drag',
   tick(t,u,fire,active,dt){
    if(go===null){
     if(active)a=slide(a,-90*u,95,dt);pose('wing',0,0,0,a);click(a/15);
     if(fire){hit(0,2);go=t}
    }else if(t-go>.4)resolve(d,abs(angle-a)<9-d.round,'On course.','The wind caught one wing.')
   },auto:t=>[t<.85?.94:-angle/90,pulse(t,3.4)]}
 })
 // 09. Cross the scanner in the correct direction, then return to the yellow berth.
 machine(9,'Tow and return',d=>{
  let {part,brick,tile,plate,group,pose,hit}=d;d.view=[4,34];
  plate(16,8,N,0,1,0);rail(d,0,2,1,16,4,S);
  let home=[-4,4,-4][d.round];
  for(let x of [-6,-2,2,6]){
   tile(4,1,sign(x)===sign(home)?Y:1,x,2,3.5);
   brick(4,2,N,x,4,-2)
  }
  for(let s of sides){
   let color=s===sign(home)?Y:B;
   brick(4,2,color,4*s,7,-2);plate(4,2,W,4*s,8,-2);
   part('30367c',color,s*4,11,-2)
  }
  part(6143,K,0,7,-2);part(6143,K,0,10,-2);part(6143,K,0,13,-2);dial(d,'scan',0,14,-2);
  plate(4,1,W,0,15,-1.5);plate(4,1,W,0,15,-2.5);
  tile(2,2,1,-1,16,-2);tile(2,2,Y,1,16,-2);
  group('tow');plate(6,2,K,0,3,1);brick(4,2,O,-1,6,1);brick(2,2,K,-1,9,1);
  tile(2,2,O,-1,10,1);part(6143,S,2,6,1);part('30367c',S,2,9,1);
  let x=0,scan=0,park=0,flag=false,click=ticks(d);
  return {hint:()=>flag?'Tow back to yellow and hold.':'Take the tug to blue and hold.',input:'drag',
   tick(t,u,fire,active,dt){
    if(active)x=slide(x,clip(u*8,-5,5),6,dt);pose('tow',x);click(x);
    if(!flag){scan=active&&abs(x+home)<1.45?scan+dt:0;if(scan>.48){flag=true;hit(x,2)}}
    else{park=abs(x-home)<1.15?park+dt:0;if(park>.55){hit(x,3);d.win('Scanned and stowed.')}}
    pose('scan',0,0,0,180*clip(scan/.48));
   },auto:t=>[t<2.2?-home/8:home/8,false]}
 })
 // 10. A predictive twin sonar. Copy a disappearing pointer before the moving one passes it.
 machine(10,'Echo lock',d=>{
  let {part,brick,plate,tile,group,pose,hit}=d;d.view=[0,56];
  plate(16,8,N,0,1,0);
  for(let cx of [-4,4]){
   group('frame');plate(6,6,K,cx,2,0);
   for(let s of sides){
    for(let t of sides)part('4032a',S,cx+s*2,3,t*2);
    for(let x of [-.5,.5]){part(6141,s<0?Y:O,cx+x,3,s*2.5)}
    for(let z of [-.5,.5])part(6141,s<0?G:R,cx+2.5*s,3,z)
   }
   brick(2,2,S,cx,5,0);dial(d,cx<0?'ping':'echo',cx,6,0);
   plate(4,2,G,cx+1,7,0);tile(2,2,N,cx,8,0);tile(2,2,Y,cx+2,8,0)
  }
  let target=[90,-90,180][d.round],at=null,offset=null,rate=96+d.round*17;
  let phase=t=>target+rate*(t-3.9);
  return {hint:'Tap when the right pointer matches the left.',input:'tap',
   tick(t,u,fire){
    if(at===null){
     pose('ping',0,0,0,target);pose('echo',0,0,0,phase(t));
     if(fire){at=t;offset=abs(wrap(phase(t)-target));hit(4,3)}
    }else if(t-at>.45)resolve(d,offset<(21-d.round*2),'Echo aligned.','A different bearing.')
   },auto:t=>[0,pulse(t,3.9)]}
 })

 // 31. Die through a two-stud collar, moving white sheet, gravity strike.
 machine(31,'Red die',d=>{
  const {brick,tile,part,plate,group,pose,hit}=d;d.view=[8,26];
  plate(16,8,S,0,1,0);rail(d,0,2,0,12,4,N);
  for(let s of sides){
   for(let k=1;k<=4;k++)brick(2,4,N,7*s,3*k+1,0);
   brick(2,4,Y,s*7,16,0);brick(16,1,K,0,19,1.5*s)
  }
  for(let s of sides){
   plate(6,4,N,s*4,20,0);tile(4,2,S,s*4,21,0);
   for(let z of [-1.5,1.5])tile(4,1,Y,s*4,21,z);
   brick(1,4,N,s*1.5,23,0)
  }
  for(let x of [-4,0,4])tile(4,1,N,x,2,2.5);
  for(let s of sides)tile(4,1,K,4*s,2,3.5);tile(2,1,Y,0,2,3.5);
  group('passport');plate(6,4,1,0,3,0);
  for(let z of [-1,1])for(let x of [-2,0,2])tile(2,2,x===0?R:W,x,4,z);
  group('stamp');
  // Bottom face rests on the red tiles at zero lift. Full slide stays in the collar.
  plate(2,2,K,0,5,0);
  for(let k=1;k<=7;k++)part(6143,R,0,5+3*k,0);
  plate(4,2,K,0,27,0);brick(4,2,R,0,30,0);tile(4,2,R,0,31,0);
  let x=0,t0=null,thump=false,rate=1.21+.16*d.round,click=ticks(d);
  return {hint:'Press as the red band crosses the yellow mark.',input:'tap',
    tick(t,u,fire){
     if(t0===null){x=-3*cos(t*rate);pose('passport',x);click(x);if(fire)t0=t}
     let p=t0===null?0:clip((t-t0)/.29);
     pose('stamp',0,9*(1-p*p));
     if(p>=1&&!thump){thump=true;hit(x,8,2.8)}
     if(t0!==null&&t-t0>.6)resolve(d,abs(x)<.83,'Both seals line up.','The stamp missed the band.')
    },auto:t=>[0,pulse(t,1.5*PI/rate)]}
 })
 // 32. The passenger plugs a two-stud vacancy. Once aboard it travels with the carriage.
 machine(32,'Last boarding',d=>{
  const {plate,tile,brick,part,pose,group,hit}=d;d.view=[2,34];
  plate(16,8,N,0,1,0);rail(d,0,2,0,16,8,S);
  group('coach');plate(8,2,R,-1,3,-2);brick(8,1,R,-1,6,-2.5);
  for(let x of [-4,2]){
    plate(2,2,R,x,4,-1); // rear studs lock onto the shared plate
    brick(2,2,R,x,7,-1);brick(2,2,W,x,10,-1);part('30367c',K,x,13,-1)
  }
  // Coupling visible across the back wall.
  plate(8,1,W,-1,7,-2.5);
  for(let z of [-2.5])for(let x of [-1.5,-.5]){part('3062b',B,x,10,z);part(6141,Y,x,11,z)}
  group('runner');plate(2,2,G,-1,3,0);part(6143,G,-1,6,0);
  part(6143,Y,-1,9,0);part('30367c',B,-1,12,0);
  let depart=null,boarded=false,click=ticks(d),arrive=3.1+.35*d.round;
  return {hint:'Tap to leave once green is inside the carriage.',input:'tap',
   tick(t,u,fire){
    let now=(depart??t)%(arrive+3),travel=depart===null?0:4*fade((t-depart)/.87);
    if(fire&&depart===null){depart=t;boarded=now>=arrive-.02&&now<=arrive+1.8;hit(-1,3)}
    let retreat=fade((now-arrive-1.8)/.52);
    let x=7*(1-fade(now/(arrive-1)))+7*fade((now-arrive-2.32)/.68),z=2.65*(1-fade((now-arrive+1))+retreat);
    pose('runner',x+(boarded?travel:0),0,z);pose('coach',depart!==null&&!boarded?0:travel);click(x+travel);
    if(depart!==null&&t-depart>.93)resolve(d,boarded,'Last rider aboard.','The departure was mistimed.')
   },auto:t=>[0,pulse(t,arrive+.42)]}
 })
 // 33. Three independent front shafts, stop-start fault at one bearing.
 machine(33,'The slipping shaft',d=>{
  const {plate,brick,part,tile,group,pose,hit}=d;d.view=[0,12];
  plate(12,6,K,0,1,0);
  const off=[2,0,1][d.round];let chosen=-1,at=0,click=ticks(d);
  for(let k of trio){
   let x=track[k];group('frame');
   brick(4,2,71,x,4,-1);brick(4,2,72,x,7,-1);
   for(let z of [-1.5,-.5])part(3700,K,x,10,z);
   for(let s of sides){brick(1,2,C,x+s*1.5,10,-1);part(4589,Y,x+s*1.5,14,-1.5)}
   plate(4,2,N,x,11,-1);tile(2,2,C,x,12,-1);
   brick(4,1,K,x,4,2.5);part('2412b',S,x,5,2.5);
   gear(d,'shaft'+k,x,8.75,-.5,'3648b',S)
  }
  return {hint:'Tap the gear that keeps stopping.',input:'tap',
   tick(t,u,fire){
    if(chosen<0&&fire){chosen=lane(u);at=t;hit(track[chosen],2)}
    let q=chosen<0?t:at;
    for(let k of trio){
     let angle=k===off?floor(q/1.8)*117+min(q%1.8,.91)*117/.91:q*124;
     pose('shaft'+k,0,0,0,0,angle)
    }
    click(q*2);
    if(chosen>=0&&t-at>.43)resolve(d,chosen===off,'The slipping shaft is out.','That shaft runs true.')
   },auto:t=>[track[off]/6,pulse(t,3.22)]}
 })
 // 34. The dancer slides upstage while the operator follows from the footlight rail.
 machine(34,'Footlights',d=>{
  const {part,brick,plate,tile,pose,group,hit}=d;d.view=[0,22];
  plate(16,8,C,0,1,0);
  rail(d,0,2,2,16,2,K);rail(d,0,2,-1,12,2,T);
  for(let s of sides){
   for(let k=1;k<=6;k++)brick(2,4,k===3?Y:R,s*7,1+k*3,-1);
   part('30367c',Y,s*7,22,-1)
  }
  brick(16,1,K,0,22,-2.5);plate(16,2,R,0,23,-2);
  for(let x of [-6,-2,2,6])tile(4,1,T,x,2,3.5);
  group('rose');plate(2,2,W,0,3,-1);
  for(let p of ['3815b','3816c','3817c'])part(p,K,0,p==='3815b'?8:6.5,-1.5,180);
  part(973,29,0,12,-1.5,180);part('3626bp02',Y,0,15,-1.5,180);
  part(12890,K,0,15,-1.5,180);part(71015,334,0,17.25,-1.5,180);
  for(let [id,c,dx,h,dz,M] of [
   [3818,29,-15.552,63,0,[.985467,-.137424,-.099844,.169866,.79726,.579243,0,-.587785,.809017]],
   [3820,Y,-22.088192,54.515625,-19.11841,[.985467,-.167774,.026573,.169866,.973335,-.154161,0,.156434,.987688]],
   [3819,29,15.552,63,0,[.985467,.157497,.063633,-.169866,.913709,.369163,0,-.374607,.927184]],
   [3820,Y,22.826057,50.23493,-16.259185,[.985467,.156362,-.066372,-.169866,.907127,-.385053,0,.390731,.920505]]
  ])part(id,c,-dx/20,3+h/8,-1.5-dz/20,M.map((v,j)=>j>=3&&j<6?v:-v));
  group('lamp');plate(4,2,K,0,3,2);
  for(let x of [-1,1]){part('4032a',S,x,4,2);part('30367c',Y,x,7,2)}
  let x=0,sum=0,clock=0,click=ticks(d),offset=t=>4.35*sin((1.1+.14*d.round)*t-.7);
  return {hint:'Keep both lights in front of the dancer.',input:'drag',
   tick(t,u,fire,active,dt){
    let target=offset(t);pose('rose',target);
    if(active)x=slide(x,clip(u*8,-6,6),11,dt);pose('lamp',x);click(x);
    if(active){clock+=dt;if(abs(target-x)<2.2)sum+=dt}
    if(clock>5.9){hit(x,2);resolve(d,sum>3.75,'The bow stays in light.','She stepped into darkness.')}
   },auto:t=>[offset(t)/8,false]}
 })
 // 35. Rails define independent drawers. A zigzag of drops leads to one pull.
 machine(35,'Lost luggage',d=>{
  const {part,plate,brick,tile,pose,group,hit}=d;d.view=[-6,39];
  plate(16,8,K,0,1,0);
  const answer=[1,0,2][d.round],bins=[-5,0,5];
  for(let x of [-7.5,-2.5,2.5,7.5]){
   brick(1,6,N,x,4,-1);brick(1,6,N,x,7,-1);tile(1,6,T,x,8,-1)
  }
  for(let x of bins){
   group('frame');rail(d,x,2,-1,4,6,S);
   group('case'+x);plate(4,4,C,x,3,-2);brick(4,1,T,x,6,-.5);
   part('2412b',K,x,7,-.5);plate(4,2,70,x,4,-3);
   if(x===bins[answer])for(let l of [-1,1]){brick(1,2,B,x+l-.5,7,-3);part('3062b',B,x+l-.5,10,-3.5)}
   else for(let l of [-1,1])tile(2,2,W,x+l,5,-3)
  }
  group('frame');
  for(let x of [-6,-2,2,6])plate(4,2,T,x,2,3);
  let v=bins[answer];
  for(let k=0;k<2;k++)part(6141,B,v+(k===1?-.5:.5),3,3.5-k);
  let at=null,pick=0;
  return {hint:'Pull the case at the end of the wet trail.',input:'tap',
   tick(t,u,fire){
    if(at===null&&fire){pick=bins[lane(u)];at=t;hit(pick,1.6)}
    if(at!==null){
     pose('case'+pick,0,0,1.97*fade((t-at)/.68));
     if(t-at>.8)resolve(d,pick===v,'Two wet boots.','Only dry papers.')
    }
   },auto:t=>[v/8,pulse(t,2.74)]}
 })

 // 36. Three racing teams. Rotate the matching locker to release its numbered bike.
 machine(36,'Pit colors',d=>{
  const {group,part,brick,plate,tile,pose,hit}=d;d.view=[4,30];
  plate(16,8,N,0,1,0);rail(d,0,2,2,16,4,S);
  const good=[1,2,0][d.round],colors=[W,R,272];
  for(let k of trio){
   let x=track[k];group('frame');
   brick(4,2,K,x,4,-2);dial(d,'jersey'+k,x,5,-2);
   plate(2,2,colors[k],x,6,-2);brick(2,2,colors[k],x,9,-2);brick(2,1,colors[k],x,12,-2.5);
   brick(2,1,W,x,12,-1.5);plate(2,2,colors[k],x,13,-2);
   part(6143,K,x,16,-2);part('30367c',W,x,19,-2)
  }
  group('racer');part('18895c01',colors[good],-.5,4.07675,2,-90);
  let at=null,idx=null;
  return {hint:'Tap the rider wearing the bike’s color.',input:'tap',
   tick(t,u,fire){
    if(fire&&at===null){at=t;idx=lane(u);hit(track[idx],2)}
    if(at!==null){
     let p=fade((t-at)/.56);pose('jersey'+idx,0,0,0,idx===2?-45*p:45*p);
     if(idx===good)pose('racer',3.6*fade((t-at-.46)/.68));
     if(t-at>1.17)resolve(d,idx===good,'Back on the track.','Wrong team.')
    }
   },auto:t=>[track[good]/6,pulse(t,2.24)]}
 })
 // 37. Slide the place card down the long dining table. The vacant chair stays put.
 machine(37,'Reserved',d=>{
  let {brick,plate,tile,part,group,pose,hit}=d;d.view=[4,32];
  let vacancy=[2,0,1][d.round],x=vacancy===2?-4:4;
  plate(16,8,C,0,1,0);
  for(let j of trio){
   let seat=track[j];brick(2,2,T,seat,4,-3);plate(2,2,C,seat,5,-3);brick(2,1,C,seat,8,-3.5);brick(2,1,C,seat,11,-3.5);
   if(j!==vacancy){
    brick(2,1,[B,R,G][j],seat,8,-2.5);brick(2,1,[B,R,G][j],seat,11,-2.5);
    plate(2,2,W,seat,12,-3);part(18674,1,seat,13,-3);part('3626bp01',Y,seat,16,-3,180)
   }
  }
  for(let cx of [-5,5])brick(2,4,N,cx,4,1);
  plate(12,4,T,0,5,1);rail(d,0,6,2,12,2,T);
  for(let x of track){part('4032a',W,x,6,0);part(14769,W,x,7,0)}
  group('card');plate(2,2,W,0,7,2);tile(2,1,W,0,8,1.5);
  part(98138,R,-.5,8,2.5);tile(1,1,W,.5,8,2.5);
  let set=null,click=ticks(d);
  return {hint:'Slide the red seal to the empty seat. Release.',input:'drag',
   tick(t,u,fire,active,dt){
    if(set===null){
     if(active)x=slide(x,clip(u*8,-5,5),8,dt);
     pose('card',x);click(x);
     if(fire){set=t;hit(x,1.5)}
    }else if(t-set>.42)resolve(d,abs(x-track[vacancy])<1.35,'The seat stays reserved.','Another guest got the letter.')
   },auto:t=>[t<1?x/8:track[vacancy]/8,pulse(t,3.04)]}
 })
 // 38. The canopy is a cantilever on a weighted shoe, not a detached roof.
 machine(38,'Dry ink',d=>{
  let {plate,brick,part,tile,group,pose,hit}=d;d.view=[10,19];
  plate(16,8,B,0,1,0);rail(d,0,2,0,16,8,S);
  group('awning');plate(6,4,K,0,3,-2);brick(6,2,R,0,6,-3);
  for(let k=1;k<=3;k++)brick(2,2,K,0,3+k*3,-1);
  plate(2,6,0,0,13,1);plate(6,6,R,0,14,1);
  for(let s of sides){for(let x of track)part(3039,R,x/2,17,1+1.5*s,s>0?180:0)}
  brick(6,2,Y,0,17,1);part('30367c',Y,0,20,1);
  group('letter');plate(2,2,W,0,3,2);tile(2,1,W,0,4,1.5);tile(1,1,W,.5,4,2.5);part(98138,R,-.5,4,2.5);
  const travel=t=>4.75*cos(t*(.91+.14*d.round)+.55);
  let x=0,time=0,wet=0,click=ticks(d);
  return {hint:'Keep the red roof over the white letter.',input:'drag',
   tick(t,u,fire,active,dt){
    let m=travel(t);pose('letter',m);
    if(active)x=slide(x,clip(u*8,-5,5),9,dt);pose('awning',x);click(x);
    if(active){time+=dt;if(abs(x-m)>2)wet+=dt}
    if(time>6.2){hit(x,2);resolve(d,wet<1.8-.18*d.round,'The address stayed dry.','The ink ran.')}
   },auto:t=>[travel(t)/8,false]}
 })
 // 39. Free-running tote with a finite stopping distance.
 machine(39,'Coast to a stop',d=>{
  const {plate,tile,brick,group,pose,part,hit}=d;d.view=[5,39];
  plate(16,8,N,0,1,0);rail(d,0,2,0,16,4,S);
  let berth=[2,0,-2][d.round];
  for(let s of sides){
   for(let j=0;j<8;j++){
    let x=-7+2*j;brick(2,1,K,x,4,s*2.5);
    tile(2,1,abs(x-berth)<2?Y:N,x,5,s*2.5)
   }
   for(let x of [-7,7])part('2412b',Y,x,2,3.5*s)
  }
  group('tote');plate(4,4,B,0,3,0);
  for(let s of sides){brick(4,1,B,0,6,1.5*s);tile(4,1,W,0,7,1.5*s)}
  brick(4,2,C,0,6,0);brick(4,2,T,0,9,0);tile(2,2,C,-1,10,0);tile(2,2,C,1,10,0);
  const speed=4.1+.65*d.round,friction=7.2;
  let x=-6,v=speed,braked=false,elapsed=0,click=ticks(d);
  return {hint:'Brake early. Coast between the yellow bars.',input:'tap',
   tick(t,u,fire,active,dt){
    if(!braked&&fire){braked=true;hit(x,2.5)}
    if(braked)v=slide(v,0,friction,dt);
    x+=v*dt;
    if(abs(x)>6){x=clip(x,-6,6);v=braked?0:-v;hit(x,3)}
    pose('tote',x);click(x);
    if(braked&&v===0){elapsed+=dt;if(elapsed>.32)resolve(d,abs(x-berth)<1.04,'The belt is clear.','The next tote is blocked.')}
   },auto:t=>[x/8, !braked&&t>2.45&&abs(x+v*abs(v)/(2*friction)-berth)<.15]}
 })
})();


;
// Two lives of ten gestures. Every contact occurs in the model's stud frame.
(()=>{
 const {sin,cos,abs,round,min,max,floor,PI}=Math,rad=PI/180;
 const K=0,L=71,D=72,W=15,Y=14,R=4,G=2,B=1,T=11,O=25,N=272,H=19,M=70;
 const clip=(v,a=0,b=1)=>max(a,min(v,b)),ease=v=>(v=clip(v),v*v*(3-2*v)),mix=(a,b,f)=>a+(b-a)*f;
 const index=u=>u<-.31?0:u>.31?2:1,axis=j=>(j-1)*.64,lanes=[-4,0,4];
 const timed=(s,u=0)=>{let done=false;return t=>{let fire=!done&&t>=s;if(fire)done=true;return [typeof u==='function'?u(t):u,fire]}};
 const into=(u,s=3.3)=>timed(s,t=>mix(-.65,u,ease((t-.56)/(s-1.16))));
 // End result is delayed long enough to see the stroke or ejection.
 function shop(d){
  const {group,pose,part,plate,brick,tile,hit}=d;
  const roundel=(c,x,h,z)=>part(98138,c,x,h,z),post=(c,x,h,z)=>part('3062b',c,x,h,z);
  function rail(y,z,n,cols){for(let j=0;j<n;j++){let x=(j-(n-1)/2)*4;
    tile(4,2,typeof cols==='function'?cols(j):cols,x,y,z)}}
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
  return {group,pose,part,plate,brick,tile,hit,roundel,post,play,rail,ratchet,r:d.round||0}
 }

 machine(11,'The ember spoon',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,play,ratchet,r}=shop(d);
  d.view=[-5,46];
  // Three stone sockets on the arc of a six-stud sweeping transfer arm.
  plate(12,6,K,0,1,0);plate(12,6,K,0,1,-6);
  for(let x of [-5.5,5.5]){plate(1,8,D,x,2,-3);for(let z of [-6.5,.5]){post(L,x,5,z);roundel(W,x,6,z)}}
  let target=[2,0,1][r],angles=[-53.13,0,53.13],click=ratchet();
  for(let j=0;j<3;j++){
   let x=lanes[j],z=j===1?-5:-3;
   part(6143,j===target?R:N,x,4,z);part(18674,j===target?O:B,x,5,z);
   roundel(j===target?Y:T,x,6,z)
  }
  for(let x of [-2,2]){
   part(6143,B,x,4,-7);part(18674,W,x,5,-7);part(4589,T,x,8,-7)
  }
  for(let h of [4,7])part(6143,D,0,h,0);part(18674,Y,0,8,0);
  group('spoon',0,8,0);plate(1,8,K,0,9,-1.5);
  post(R,0,12,-5);part(4589,O,0,15,-5);roundel(Y,0,16,-5);roundel(H,0,10,0);post(M,0,12,2);
  return play('Swing the ember over the yellow socket. Release.','drag',into(angles[target]/77),
   (t,u,f,a,dt,end)=>{
    let angle=a?u*77:sin(t*1.9)*34;pose('spoon',0,0,0,-angle);click(round(angle/15),5*sin(angle*rad));
    if(f){let ok=abs(angle-angles[target])<=10;hit(lanes[target],3,1);
     end(t,ok,ok?'The hearth catches.':'The ice takes the heat.',v=>pose('spoon',0,0,0,-mix(angle,ok?angles[target]:0,v)))}
   })
 });

 machine(12,'First fruit',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,play,r}=shop(d);
  d.view=[6,38];plate(12,6,M,0,1,-1);plate(12,2,M,0,1,3);
  for(let x=-5;x<=5;x+=2){tile(2,4,H,x,2,-2);tile(2,4,H,x,2,2)}
  // The three independent drawers have pinstripes underneath their cargo.
  const order=[[1,2,0],[2,0,1],[2,1,0]][r];
  lanes.forEach((x,j)=>{
   group('basket'+j);plate(4,4,2,x,3,-2);
   for(let z of [-3.5,-.5])plate(4,1,M,x,4,z);
   for(let z of [-2.5,-1.5])part("3062b",M,x+1.5,6,z);
   for(let k=0;k<=order.indexOf(j);k++){
    let sx=x-1.5+k;
    part('3062b',G,sx,6,-2.5);part('3062b',R,sx,9,-2.5);roundel(R,sx,10,-2.5)
   }
   tile(1,1,H,x-1.5,5,-.5);tile(1,1,H,x+1.5,5,-.5);brick(2,1,K,x,7,-.5);tile(2,1,[W,Y,B][j],x,8,-.5)
  });
  let n=0,last=-8;
  return play(()=>['Pull the basket with one tomato.','Now pull two.','Finish with three.'][n]||'Three baskets.',
   'tap',t=>[axis(order[n]??1),t>1.4+n*1.3],(t,u,f,a,dt,end)=>{
    if(n)pose('basket'+order[n-1],0,0,4*ease((t-last)/.57));
    if(!f||t-last<.64)return;
    let j=index(u);hit(lanes[j],2,1.4);
    if(order[n]!==j)return end(t,false,'The baskets arrived out of order.');
    last=t;if(++n===3)end(t,true,'One, two, three. Harvest in.',v=>pose('basket'+j,0,0,4*v))
   })
 });

 machine(13,'The pearl rule',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,play,rail,ratchet,r}=shop(d);
  d.view=[0,49];
  plate(16,6,N,0,1,0);
  for(let x of [-7,7])for(let z of [-2,0,2])tile(2,2,M,x,2,z);
  for(let z of [-2,0,2])rail(2,z,3,D);
  let count=[6,4,8][r],cut=count-6,click=ratchet();
  for(let i=0;i<2;i++){
   group('thread'+i);
   let n=i?12-count:count,x=i?count/2:(count-12)/2;
   plate(n,2,1,x,3,-1);
   for(let k=0;k<n;k++){let bead=x+k-(n-1)/2;roundel(W,bead,4,-.5);roundel((bead+6.5)%3===0?B:T,bead,4,-1.5)}
  }
  group('needle');plate(2,2,Y,0,3,1);part(18674,R,0,4,1);part(4589,Y,0,7,1);
  return play('Release after pearl '+count+' from the left.','drag',into(cut/5),
   (t,u,f,a,dt,end)=>{
    let x=a?round(u*5):-5;pose('needle',x);click(x,x);
    if(f){hit(x,3,.75);let ok=x===cut;end(t,ok,ok?'Two lengths, twelve pearls.':'That leaves the wrong length.',
      v=>{if(ok){pose('thread0',-1.4*v);pose('thread1',1.4*v)}})}
   })
 });

 machine(14,'The high water lock',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,play,rail,ratchet,r}=shop(d);
  d.view=[15,23];let hGoal=[8,11,14][r],click=ratchet(),score=0;
  plate(12,6,N,0,1,0);
  for(let x of [-5,5]){
   for(let h=4;h<=19;h+=3){
    let c=h===hGoal+2?Y:h%2?M:H;
    brick(1,2,c,x+Math.sign(x)*.5,h,0);
    for(let z of [-1.5,1.5])brick(2,1,c,x,h,z)
   }
   plate(2,4,K,x,20,0);
   part(18674,0,x,21,0);post(L,x,24,0);roundel(R,x,25,0);
   for(let z of [-2.5,2.5])tile(2,1,H,x,2,z)
  }
  for(let z of [-2,0,2])rail(2,z,2,z?B:T);
  // Loose flood board between two uprights. End tabs land on the rebuilt wharf.
  group('lock');plate(10,2,H,0,3,0);plate(10,2,Y,0,4,0);
  brick(4,2,W,0,7,0);part(18674,R,0,8,0);post(O,0,11,0);roundel(R,0,12,0);
  const u0=(hGoal-4)/7-1;
  return play('Slide right to lift. Hold yellow level with yellow.','drag',into(u0),
   (t,u,f,a,dt,end)=>{
    let h=a?round((u+1)*7):0;pose('lock',0,h);click(h,0,1.7);
    score=a&&h===hGoal-4?score+dt:0;
    if(score>.91){hit(0,4,1.75);end(t,true,'Both banks reached the same level.')}
   })
 });

 machine(15,'The organ combination',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,play,r}=shop(d);
  d.view=[0,42];
  plate(12,6,M,0,1,-2);plate(12,4,M,0,1,3);
  const code=[[1,3,2],[3,2,1],[2,1,3]][r],values=[0,0,0],loc=[0,0,0];
  // A smooth stop passes just under the keyboard fascia.
  lanes.forEach(x=>{
   for(let s of [-1.5,1.5]){
    brick(1,4,M,x+s,4,-2);
    tile(1,4,K,x+s,2,2)
   }
   for(let z of [-2,2])tile(2,4,K,x,2,z);
   plate(4,4,K,x,5,-2);plate(4,4,D,x,6,-2);
  });
  lanes.forEach((x,j)=>{
   for(let s of [-1.5,1.5]){for(let k=0;k<=j;k++)post(L,x+s,9+3*k,-2.5);roundel(K,x+s,10+3*j,-2.5)}
   for(let i=0;i<code[j];i++){
    part(6143,Y,x,9+i*4,-2);part('4032a',K,x,10+i*4,-2)
   }
  });
  lanes.forEach((x,j)=>{
   group('stop'+j);plate(2,4,K,x,3,-1);
   for(let k=0;k<3;k++)for(let side of [-.5,.5])roundel(W,x+side,4,-k-.5);
   tile(2,1,R,x,4,.5)
  });
  let due=1.15;
  return play('Tap red keys. Match white rows to yellow drums.','tap',
    t=>{let j=values.findIndex((v,k)=>v!==code[k]);return [axis(j),j>=0&&t>=due]},
    (t,u,f,a,dt,end)=>{
     if(f){
      let j=index(u);
      if(loc[j]===values[j]){values[j]=(values[j]+1)%4;hit(lanes[j],2,.9);due=t+.64}
     }
     for(let j=0;j<3;j++){
      let gap=values[j]-loc[j];loc[j]+=clip(gap,-9*dt,9*dt);
      if(abs(gap)<.001)loc[j]=values[j];
      pose('stop'+j,0,0,loc[j])
     }
     if(loc.every((v,j)=>v===code[j]&&values[j]===v))end(t,true,'All three stops are in tune.')
    })
 });

 machine(16,'The last chart',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,play,rail,ratchet,r}=shop(d);
  d.view=[7,42];plate(12,6,K,0,1,0);
  let hot=[-4,4,-4][r],click=ratchet();
  // Ash and lava are colored caps under identical rotating chimneys.
  for(let side of [-4,4]){
   part(6143,D,side,4,-2);part(18674,K,side,5,-2);
  }
  for(let x of [-2.5,-1.5,1.5,2.5]){post(D,x,4,-2.5);roundel(L,x,5,-2.5)}
  for(let z of [0,2])rail(2,z,3,L);
  for(let side of [-4,4]){
   group(side<0?'west':'east',side,5,-2);plate(3,1,K,side,6,-2);
   post(K,side,9,-2);
   post(D,side-1,9,-2);roundel(K,side-1,10,-2);
   post(side===hot?O:L,side+1,9,-2);roundel(side===hot?R:L,side+1,10,-2)
  }
  group('atlas');plate(4,2,H,0,3,1);part('3068bp32',H,0,4,1);
  for(let x of [-1.5,1.5])tile(1,2,M,x,4,1);
  return play('Move the map away from the orange vent. Release.','drag',into(-hot/4),
   (t,u,f,a,dt,end)=>{
    let x=round((a?u:0)*4);pose('atlas',x);click(x,x);
    for(let s of [-4,4])pose(s<0?'west':'east',0,0,0,s===hot?36*sin(3*t):0);
    if(f){hit(x,2,1.2);let ok=abs(x+hot)<=1;
     end(t,ok,ok?'The coast survives on paper.':'Ash covers the map.')}
   })
 });

 machine(17,'The lunar throat',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,play,rail,r}=shop(d);
  d.view=[10,37];plate(12,6,D,0,1,-3);plate(12,6,D,0,1,3);
  for(let x of [-1,1])for(let z of [-4,0,4])tile(2,4,W,x,2,z);
  for(let a of [-1,1]){
   plate(2,8,K,4*a,2,0);part(6143,L,a*4,5,0);part(18674,K,4*a,6,0);
   for(let z of [-3,3]){part(6143,L,4*a,5,z);tile(2,2,B,4*a,6,z)}
  }
  for(let a of [-1,1]){
   group(a<0?'west':'east',4*a,6,0);
   plate(4,1,Y,2.5*a,7,0);post(D,4*a,10,0);
   for(let x of [1,3])roundel(R,x*a,8,0)
  }
  group('orbiter');plate(2,4,W,0,3,-3);brick(2,2,R,0,6,-4);
  part(3039,W,0,6,-2.5,180);tile(2,1,B,0,7,-2.5);tile(2,2,R,0,7,-4);
  let period=5-r*.51,at=period*.68;
  return play('Launch when both yellow arms swing clear.','tap',timed(at), (t,u,f,a,dt,end)=>{
   let q=t%period/period,v=side=>ease((q-side)/.22)*ease((1-q)/.15),
    west=v(.18),east=v(.40);
   pose('west',0,0,0,west*-88);pose('east',0,0,0,east*88);
   if(f){let ok=min(west,east)>.78;hit(0,3,2);end(t,ok,ok?'The capsule clears both locks.':'A red tip blocks the rail.',
    v=>pose('orbiter',0,0,v*(ok?6.8:.34)),1.05)}
  })
 });

 machine(18,'Wind coupler',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,play,r}=shop(d);
  d.view=[0,35];plate(16,6,G,0,1,0);
  for(let x of [-4,4]){
   plate(4,4,D,x,2,0);brick(2,2,K,x,5,0);
   for(let h=8;h<=14;h+=3)part(6143,W,x,h,0);
   part(18674,L,x,15,0)
  }
  for(let x of [-1,1]){post(D,x+.5,4,2.5);roundel(Y,x+.5,5,2.5)}
  for(let a of [-1,1]){
   group(a<0?'wind':'line',4*a,15,0);
   plate(6,1,a<0?B:G,3.5*a,16,0);plate(1,6,W,4*a,17,.5);
   roundel(Y,a,17,0);roundel(L,6*a,17,0);
   for(let z of [-2,3])roundel(R,4*a,18,z);
   post(D,4*a,20,0);roundel(Y,4*a,21,0)
  }
  let angle=135+28*r,clock=3.8-.28*r;
  return play('Point yellow at yellow. Slide the right rotor and release.','drag',
    timed(clock,t=>mix(-.5,0,ease((t-1.1)/(clock-1.64)))),
    (t,u,f,a,dt,end)=>{
     let left=360*t/clock,right=a?u*170:angle;
     pose('wind',0,0,0,left);pose('line',0,0,0,right);
     if(f){let ok=cos(left*rad)>.86&&abs(right)<23;hit(0,ok?5:2,1.5);
      end(t,ok,ok?'Power crosses the gap.':'The yellow contacts missed.',
       v=>{if(ok){pose('wind',0,0,0,360*round(left/360)+90*v);pose('line',0,0,0,-90*v)}})}
    })
 });

 machine(19,'The copper watch',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,play,rail,r}=shop(d);
  d.view=[0,49];plate(12,6,B,0,1,0);plate(12,4,B,0,1,5);
  for(let x of [-5,5]){plate(2,6,T,x,2,3);brick(2,2,H,x,5,1);brick(2,2,M,x,8,1);part(18674,H,x,9,1);post(M,x,12,1)}
  brick(8,2,M,0,4,-2);for(let x of [-3.5,-1.5,1.5,3.5])brick(1,1,H,x,7,-2.5);
  brick(2,2,D,0,7,-2);part(6143,D,0,10,-2);part(18674,K,0,11,-2);
  for(let z of [3,5])rail(2,z,2,z===3?B:T);
  group('sight',0,11,-2);plate(1,8,H,0,12,.5);
  for(let z of [-3,4])roundel(z<0?R:Y,0,13,z)
  group('ship');plate(2,4,N,0,3,4);brick(2,2,W,0,6,4);part(18674,L,0,7,4);post(R,0,10,4);
  let at=3.2+r*.28;
  const boat=t=>2.7*sin(t*1.46+.2),ray=t=>29*sin((t-at)*2.6+Math.asin(Math.asin(boat(at)/6)/rad/29));
  return play('Tap when the yellow sight points at the red mast.','tap',timed(at),
   (t,u,f,a,dt,end)=>{
    let x=boat(t),y=ray(t);pose('ship',x);pose('sight',0,0,0,y);
    if(f){let ok=abs(x-6*sin(y*rad))<.88;hit(x,3,1.4);end(t,ok,ok?'The harbor has your bearing.':'The ship slipped past.',v=>{if(ok)pose('ship',x,0,v*.9)})}
   })
 });

 machine(20,'A year in a turn',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,play,r}=shop(d);
  d.view=[0,63];
  plate(8,8,M,0,1,0);
  for(let x of [-5,5])plate(2,8,M,x,1,0);
  for(let z of [-5,5])plate(8,2,M,0,1,z);
  for(let a of [-1,1])for(let b of [-1,1])plate(4,4,H,3*a,2,3*b);
  for(let [x,z] of [[0,-5],[5,0],[0,5],[-5,0]]){
   part(6143,x===0&&z<0?Y:K,x,4,z);part(18674,x===0&&z<0?Y:K,x,5,z);roundel(x===0&&z<0?Y:W,x,6,z)
  }
  for(let a of [-1,1])for(let b of [-1,1])for(let c of [0,1]){
   let x=a*(c?2.5:4.5),z=b*(c?4.5:2.5);post(D,x,5,z);roundel(W,x,6,z)
  }
  part(6143,K,0,4,0);part(6143,Y,0,7,0);part(18674,K,0,8,0);
  group('minute',0,8,0);plate(1,8,D,0,9,-1.5);roundel(R,0,10,-5);post(Y,0,12,0);
  group('hour',0,12,0);plate(1,6,K,0,13,-1.5);roundel(Y,0,14,-4);roundel(L,0,14,0);
  let at=3.88-r*.38;
  return play('Stop both hands at the yellow hour.','tap',timed(at),(t,u,f,a,dt,end)=>{
   let x=(t-at)*135,y=(t-at)*45;pose('minute',0,0,0,x);pose('hour',0,0,0,y);
   if(f){let ok=cos(x*rad)>.935&&cos(y*rad)>.958;hit(0,3,1);
    end(t,ok,ok?'The year closes.':'One hand ran ahead.')}
  })
 });

 machine(41,'The last charge',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,play,rail,r}=shop(d);
  d.view=[2,38];
  plate(12,6,L,0,1,0);
  let target=[2,0,1][r],counts=[[2,3,1],[3,1,2],[3,2,1]][r],need=counts[target];
  // A count of amber cells above the three postage trays.
  brick(8,2,0,0,4,-2);brick(6,2,0,0,7,-2);plate(8,2,K,0,8,-2);
  for(let j=0;j<3;j++){
   let x=(j-1)*2;part(6143,j<need?Y:D,x,11,-2);part(18674,j<need?Y:D,x,12,-2);roundel(K,x,13,-2)
  }
  for(let x of [-5,5]){part(6143,G,x,4,-2);part(18674,K,x,5,-2);
   for(let h of [8,11])post(D,x,h,-2);roundel(L,x,12,-2)}
  for(let z of [0,2])rail(2,z,3,N);
  lanes.forEach((x,j)=>{
   group('packet'+j);plate(4,2,G,x,3,2);
   for(let i=0;i<counts[j];i++)roundel(W,x+i-1.5,4,1.5);
   roundel(K,x+1.5,4,2.5)
  });
  return play('Send one white stud per yellow cell.','tap',timed(3.56,axis(target)),
   (t,u,f,a,dt,end)=>{
    if(!f)return;
    let j=index(u),ok=j===target;hit(lanes[j],2.4,1.4);
    end(t,ok,ok?'The last charge was enough.':'The packet did not match.',
     (v,q)=>pose('packet'+j,0,0,-2*(ok?v:sin(PI*q))),.89)
   })
 });

 machine(42,'Spindle repair',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,play,r,ratchet}=shop(d);
  d.view=[0,54];plate(16,6,N,0,1,0);
  let xs=[-5,0,5];
  for(let x of xs){
   plate(4,4,x?L:Y,x,2,0);part(6143,D,x,5,0);part(18674,0,x,6,0);
   for(let z of [-2.5,2.5])tile(4,1,x?K:Y,x,2,z);
  }
  // The spare shaft has a yellow frame. Its red timing mark must match its neighbors.
  xs.forEach((x,j)=>{
   group('crank'+j,x,6,0);plate(4,1,W,x-.5,7,0);plate(1,3,L,x,8,0);
   post(R,x-2,10,0);roundel(R,x-2,11,0);roundel(K,x+1,8,0);
   for(let z of [-1,1])roundel(H,x,9,z);part(6141,K,x,9,0);roundel(O,x,10,0)
  });
  let mark=[65,-110,135][r],click=ratchet();
  return play('Turn the middle crank. Match all three red tips.','drag',into(mark/165),
   (t,u,f,a,dt,end)=>{
    let angle=a?u*165:0;
    for(let j=0;j<3;j++)pose('crank'+j,0,0,0,j===1?angle:mark);
    click(round(angle/15),0);
    if(f){let ok=cos((angle-mark)*rad)>.922;hit(0,4,1.5);
     end(t,ok,ok?'The three shafts turn as one.':'The middle shaft is out of phase.',v=>{
      if(ok)for(let j=0;j<3;j++)pose('crank'+j,0,0,0,mix(j===1?angle:mark,mark+225,v))
     },1.37)}
   })
 });

 machine(43,'The shearing table',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,play,rail,ratchet,r}=shop(d);
  d.view=[-6,44];plate(16,6,D,0,1,0);let gold=[2.5,-1.5,3.5][r],knock=ratchet();
  for(let x of [-7,7]){brick(2,2,K,x,4,-2);part(6143,L,x,7,-2);part(18674,R,x,8,-2)}
  for(let x of [-3,3]){
   plate(6,2,R,x,2,-2);
   for(let k=0;k<6;k++){let p=x-2.5+k;roundel(gold===p?Y:W,p,3,-1.5);tile(1,1,gold===p?Y:M,p,3,-2.5)}
  }
  for(let z of [0,2])rail(2,z,4,L);
  group('shear');plate(2,2,K,0,3,1);part(18674,D,0,4,1);
  plate(1,4,Y,0,5,.5);part(4589,R,0,8,1);tile(1,2,D,0,6,-1);
  let at=3.44-r*.31;
  let xAt=t=>5.5*sin((t-at)*(1.27+r*.21)+Math.asin(gold/5.5));
  return play('Tap as the blade covers the gold bead.','tap',timed(at),
   (t,u,f,a,dt,end)=>{
    let x=xAt(t);pose('shear',x);knock(round(x-.5),x,.72);
    if(f){let mark=round(x-.5)+.5,ok=mark===gold;hit(x,4,.92,0);
     end(t,ok,ok?'The second sleeve still fits.':'One sleeve is short.',(v,q)=>pose('shear',mix(x,mark,v),0,-sin(PI*q)))}
   })
 });

 machine(44,'The roof ferry',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,rail,play,r}=shop(d);
  d.view=[5,27];plate(16,6,B,0,1,0);
  let j=[0,2,1][r],target=lanes[j];
  for(let x of [-6,-2,2,6])tile(4,2,T,x,2,0);
  rail(2,2,4,B);
  for(let x of lanes){
   for(let sx of [-1.5,1.5])for(let z of [-2.5,-1.5])post(M,x+sx,4,z);
   plate(4,2,H,x,5,-2);
   if(x!==target){
    brick(4,2,W,x,8,-2);part(3037,R,x,11,-2.5,180);tile(4,1,M,x,12,-2.5)
   }
  }
  // A miniature passenger steps from a plank onto the vacant central landing pad.
  group('pilot');part(6143,Y,target,8,-2);part(18674,N,target,9,-2);post(H,target,12,-2);roundel(R,target,13,-2);
  group('barge');plate(6,4,N,0,3,1);plate(6,4,O,0,4,1);plate(2,2,W,0,5,1);
  for(let side of [-1,1]){brick(1,4,O,2.5*side,7,1);tile(1,4,W,2.5*side,8,1)}
  let driver=into(target/5),click=shop(d).ratchet();
  return play('Bring the white pad to the yellow passenger. Release.','drag',driver,
   (t,u,f,a,dt,end)=>{
    let x=round(5*(a?u:.2));pose('barge',x);click(x,x);
    if(f){let ok=x===target;hit(x,2,2);let landing=false;
     end(t,ok,ok?'One more passenger aboard.':'Nobody could step across.',(v,q)=>{
      if(!ok)return;
      let leap=ease(q/.56),sail=ease((q-.56)/.44);
      pose('pilot',-target*sail,4*sin(leap*PI),3*leap);pose('barge',target*(1-sail));
      if(leap>=1&&!landing){landing=true;hit(x,3,1.75)}
     },1.53)}
   })
 });

 machine(45,'The shutter lamps',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,rail,play,r}=shop(d);
  d.view=[0,21];plate(12,6,M,0,1,0);
  let dead=[2,1,0][r],stamps=[.35,1,1.65];
  lanes.forEach(x=>{
   brick(4,2,K,x,4,-2);brick(2,2,D,x,7,-2);part(6143,Y,x,10,-2);
   part(6143,Y,x,13,-2);part(18674,W,x,14,-2);roundel(Y,x,15,-2);
   for(let side of [-1.5,1.5]){for(let h=7;h<=16;h+=3)post(L,x+side,h,-2.5)}
   plate(4,1,D,x,17,-2.5);
  });
  for(let x of lanes){
   tile(2,1,D,x,2,-.5);
   for(let k of [-1.5,1.5]){
    for(let h=4;h<=19;h+=3)brick(1,2,M,x+k,h,0);
    roundel(Y,x+k,20,-.5)
   }
   brick(4,1,K,x,4,1.5);
   tile(4,1,H,x,5,1.5)
  }
  lanes.forEach((x,j)=>{
   group('shade'+j,x,2,0);
   for(let i=1;i<=4;i++)brick(2,1,i===1?R:K,x,2+3*i,-.5);
   tile(2,1,L,x,15,-.5);
  });
  let lift=(j,t)=>j===dead?0:ease((t-stamps[j])/.44);
  return play(()=>d.t<2.2?'Watch the black shutters rise.':'Tap the shutter that stayed down.','tap',timed(3.7,axis(dead)),
   (t,u,f,a,dt,end)=>{
    lanes.forEach((x,j)=>pose('shade'+j,0,lift(j,t)*13));
    if(t<2.2||!f)return;let j=index(u),ok=dead===j;hit(lanes[j],2.7,1.55);
    end(t,ok,ok?'All three lamps are visible.':'That shutter was open.',v=>{if(ok)pose('shade'+j,0,v*13)},.86)
   })
 });

 machine(46,'The loading docket',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,rail,play,r}=shop(d);
  d.view=[4,35];plate(12,6,D,0,1,2);plate(12,4,D,0,1,-3);
  const target=[1,0,2][r];
  for(let x of [-5,-3,-1,1,3,5]){
   tile(2,4,L,x,2,-1);tile(2,4,L,x,2,3)
  }
  for(let x of lanes){
   for(let z of [-4.5,-3.5]){
    for(let side of [-1.5,1.5])brick(1,1,M,x+side,4,z)
   }
   plate(4,2,K,x,5,-4);plate(4,2,D,x,6,-4)
  }
  lanes.forEach((x,j)=>{
   group('truck'+j);
   plate(4,4,K,x,3,-1);brick(4,1,Y,x,6,.5);
   tile(2,1,O,x,7,.5);for(let s of [-1.5,1.5]){roundel(K,x+s,7,.5);roundel(W,x+s,4,-.5)}
   brick(2,2,H,x,6,-2);tile(2,2,M,x,7,-2);
   group('flag'+j,x+1.5,6,-4.5);
   post(D,x+1.5,9,-4.5);plate(3,1,K,x+.5,10,-4.5);
   brick(2,1,j===target?G:D,x,13,-4.5);brick(1,1,K,x+1.5,13,-4.5);tile(3,1,L,x+.5,14,-4.5)
  });
  // Blind side faces forward after the bay marker turns a quarter turn.
  const angle=t=>-90*ease((t%9-1.75)/.6)*ease((9-t%9)/.6);
  return play(()=>d.t%9<2.35||d.t%9>8.4?'Remember the green bay.':'Send the truck from the green bay.','tap',timed(3.98,axis(target)),
    (t,u,f,a,dt,end)=>{
     lanes.forEach((x,j)=>pose('flag'+j,0,0,0,angle(t)));
     if(!f||t%9<2.35||t%9>8.4)return;let j=index(u),ok=j===target;hit(lanes[j],2.55,1.5);
     end(t,ok,ok?'The crate left on the right truck.':'The wrong bay opened.',
      (v,q)=>{pose('truck'+j,0,0,ok?4*v:sin(PI*q));pose('flag'+target,0,0,0,-90*(1-v))},1.02)
    })
 });

 machine(47,'Two clear blocks',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,rail,play,r}=shop(d);
  d.view=[0,24];plate(16,6,D,0,1,0);
  for(let z of [0,2])rail(2,z,4,z?L:K);
  for(let x of [-4,4]){
   brick(4,2,N,x,4,-2);
   for(let h=7;h<=13;h+=3)part(6143,D,x,h,-2);
   part(18674,W,x,14,-2)
  }
  for(let j of [0,1]){
   let x=j?4:-4;
   group('signal'+j,x,14,-2);plate(1,3,K,x,15,-2);
   for(let z of [-3,-1]){brick(1,1,z===-3?G:R,x,18,z);brick(1,1,z===-3?G:R,x,21,z)}
   for(let h of [18,21])brick(1,1,K,x,h,-2);tile(1,3,K,x,22,-2)
  }
  group('engine');plate(6,2,K,-5,3,1);brick(6,2,R,-5,6,1);
  brick(2,2,D,-7,9,1);tile(2,2,Y,-7,10,1);part(6143,K,-3,9,1);part(18674,L,-3,10,1);
  let T=5.8-.42*r,at=.68*T;
  return play('Run the train when both signals face green.','tap',timed(at),
   (t,u,f,a,dt,end)=>{
    let v=t%T/T,clear=[];
    for(let j=0;j<2;j++){
     let start=j?.48:.17,k=ease((v-start)/.105)*ease(((j?.98:.85)-v)/.1);
     pose('signal'+j,0,0,0,180*k);clear.push(k>.92)
    }
    if(f){let ok=clear.every(Boolean);hit(-4,4,2.3);
     end(t,ok,ok?'The line is clear.':'A block is still occupied.',
      v=>pose('engine',v*(ok?10:.48)),1.4)}
   })
 });

 machine(48,'Fly loft',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,rail,play,ratchet,r}=shop(d);
  d.view=[-6,17];plate(12,6,K,0,1,0);
  let goal=[13,10,16][r],click=ratchet();
  for(let x of [-5,5]){
   for(let z of [-2,0,2])brick(2,2,D,x,4,z);
   for(let h=7;h<=22;h+=3){
    for(let z of [-1.5,1.5])brick(2,1,h===goal?Y:M,x,h,z);
    brick(1,2,h===goal?Y:D,x+Math.sign(x)*.5,h,0)
   }
   plate(2,4,K,x,23,0);part(18674,D,x,24,0);roundel(Y,x,25,0)
  }
  for(let z of [-1.5,1.5])plate(12,1,M,0,24,z);
  group('bill');plate(10,2,K,0,5,0);brick(2,1,Y,-4,8,.5);brick(2,1,Y,4,8,.5);
  brick(6,1,Y,0,8,.5);brick(8,1,W,0,8,-.5);plate(8,2,R,0,9,0);
  for(let x of [-2.5,-.5,1.5])tile(1,2,W,x,10,0);
  let at=3.85-r*.32,w=1.55+r*.21,
   position=t=>7*(1+sin((t-at)*w+Math.asin((goal-8)/7-1)));
  return play('Tap to stop the yellow band level with the brass stops.','tap',timed(at),
   (t,u,f,a,dt,end)=>{
    let y=position(t);pose('bill',0,y);click(round(y),0,1.2);
    if(f){
     let ok=abs(8+y-goal)<1.47;hit(0,5,2.4);
     end(t,ok,ok?'Both guides caught.':'The sign slides back down.',v=>pose('bill',0,mix(y,ok?goal-8:0,v)),.75)
    }
   })
 });

 machine(49,'The dipping buoy',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,rail,play,ratchet,r}=shop(d);
  d.view=[-3,26];plate(12,6,N,0,1,0);
  for(let z of [0,2])rail(2,z,3,T);
  let chosen=[2,1,0][r],click=ratchet();
  for(let x of lanes){
    for(let s of [-1.5,1.5]){post(W,x+s,4,-2.5);roundel(N,x+s,5,-2.5)}
    part(6143,B,x,4,-2);part(18674,K,x,5,-2)
  }
  lanes.forEach((x,j)=>{
   group('beacon'+j,x,5,-2);plate(1,3,K,x,6,-2);brick(1,1,Y,x,9,-3);brick(1,1,R,x,9,-1);
   brick(1,1,K,x,9,-2);tile(1,3,L,x,10,-2)
  });
  group('pilot');plate(4,2,N,0,3,1);brick(2,2,W,0,6,1);part(18674,L,0,7,1);post(R,0,10,1);
  for(let x of [-1.5,1.5])tile(1,2,O,x,4,1);
  return play(()=>d.t%9<2.17?'Remember the buoy that turns yellow.':'Pilot the boat to that buoy. Release.','drag',
   into(chosen-1,4.2),(t,u,f,a,dt,end)=>{
    let pulse=ease((t%9-.47)/.44)*ease((2.12-t%9)/.45);pose('beacon'+chosen,0,0,0,180*pulse);
    let x=a?round(4*u):0;pose('pilot',x);click(x,x);
    if(t%9<2.17||!f)return;
    let ok=abs(x-lanes[chosen])<=1;hit(x,3,1.4);end(t,ok,ok?'The pilot found the channel.':'The beacon is on another buoy.',
     v=>{pose('beacon'+chosen,0,0,0,180*v);if(ok)pose('pilot',mix(x,lanes[chosen],v))},.7)
   })
 });

 machine(50,'The finish slit',d=>{
  const {group,pose,part,plate,brick,tile,hit,roundel,post,rail,play,r}=shop(d);
  d.view=[1,19];plate(16,6,G,0,1,0);
  for(let z of [-1,1])rail(2,z,4,H);
  let target=[0,-2,2][r],at=3.42-.31*r;
  for(let s of [-1,1]){
   brick(2,1,K,target,4,2.5*s);
   for(let k of [-.5,.5]){
    let x=target+k;
    post(Y,x,7,s*2.5);
    if(s<0){for(let h=10;h<=19;h+=3)post(h%2?Y:K,x,h,-2.5);roundel(W,x,20,-2.5)}
    else roundel(Y,x,8,2.5)
   }
  }
  group('runner');plate(6,4,D,0,3,0);
  // The horse origin is 57 LDU above its footing. Rotate its -Z muzzle toward +X.
  part('10509p01',M,.2,3+57/8,0,-90);
  part('4491b',Y,.2,3+65/8,0,-90);
  let speed=.81+r*.12;
  return play('Tap when the yellow saddle crosses the striped post.','tap',timed(at),
   (t,u,f,a,dt,end)=>{
    let x=5*sin((t-at)*speed+Math.asin(target/5));pose('runner',x);
    if(f){let ok=abs(x-target)<.93;hit(x,2,.56,0);end(t,ok,ok?'The saddle is on the stripe.':'The shutter caught the wrong moment.')}
   })
 });
})();

;
// SCION • chapters 21–30. Heights are measured at the top face, in plates.
;(()=>{
const {sin,cos,PI,abs,round,floor,max,min}=Math, rad=PI/180,
  cap=(x,a=0,b=1)=>min(b,max(a,x)), smooth=x=>(x=cap(x),x*x*(3-2*x)),
  near=(x,y,r)=>abs(x-y)<r, lane=u=>round(cap(1+u*1.55,0,2)),
  signs=[-1,1], lanes=[0,1,2],
  W=15,K=0,S=71,I=72,R=4,Y=14,O=25,B=1,C=3,G=2,L=10,N=19,H=70,M=22,
  tapAt=(...ts)=>{let i=0;return t=>t>=ts[i]?(i++,true):false};
function kit(d){
  const {part,brick:b,plate:p,tile:f,group:g,pose:q}=d;
  const coin=(c,x,h,z)=>part(98138,c,x,h,z),
        ring=(c,x,h,z)=>part('4032a',c,x,h,z),
        drum=(c,x,h,z)=>part(3941,c,x,h,z),
        disk=(c,x,h,z)=>part(4150,c,x,h,z),
        rod=(c,x,h,z)=>part('3062b',c,x,h,z),
        cone=(c,x,h,z)=>part(4589,c,x,h,z),
        dot=(c,x,h,z)=>part(6141,c,x,h,z);
  function bearing(name,x,h,z){
    g('frame');part(3680,K,x,h,z);g(name,x,h,z);part(3679,S,x,h,z);
  }
  function pin(x,h,z){ // two bricks, side by side in depth, friction pin axis Z
    part(3700,I,x,h,z-.5);part(2780,K,x,h-1.25,z,90);
  }
  function rails(z,h=2,c=S){
    for(const i of signs)for(const dz of signs)f(8,1,c,i*4,h,z+dz*.5);
  }
  function light(c,x,h,z){rod(c,x,h,z);coin(W,x,h+1,z)}
  // Single-stud lens along the forward axis, shooting from the face of the body.
  function lens(x,h,z,c){
    part(87087,K,x,h,z,180);
    const face=[1,0,0,0,0,1,0,-1,0];
    part('3062b',I,x,h-1.25,z+1.7,face);
    part(98138,c,x,h-1.25,z+2.1,face);
  }
  return {part,b,p,f,g,q,coin,ring,drum,disk,rod,cone,dot,bearing,pin,rails,light,lens};
}
// A free skid runs on the two smooth rows. Red and white circus towers are end stops.
machine(21,'The wire walker',d=>{
  const {b,p,f,g,q,part,ring,cone,coin,rod,disk,drum}=kit(d);
  d.view=[-11,27];
  for(const s of signs){
    const x=7*s;
    p(4,6,S,x,1,0);p(2,6,B,x,2,0);
    for(const side of signs){
      const z=side*2;
      drum(W,x,5,z);ring(R,x,6,z);drum(W,x,9,z);
      ring(R,x,10,z);disk(Y,x,11,z);
    }
    b(2,2,B,x,5,0);b(2,2,W,x,8,0);
  }
  part(4282,K,0,9,0);part(4282,B,0,10,0);
  for(const s of signs){
    const x=7*s;
    b(2,2,R,x,13,0);ring(W,x,14,0);drum(B,x,17,0);disk(Y,x,18,0);
    f(6,1,W,s*3,11,-.5);f(4,1,S,s*2,11,.5);f(2,1,s>0?G:R,s*5,11,.5);
  }
  g('walker');p(2,2,K,-5,12,0);b(1,2,R,-5.5,15,0);
  p(1,6,Y,-5.5,16,0);rod(Y,-5.5,19,-.5);cone(R,-5.5,22,-.5);
  for(const s of signs)coin(B,-5.5,17,s*2.5);
  let x=-5,speed=0,last=-5,hold=0;
  return {hint:'Guide the walker to the green end. Hold steady.',input:'drag',
    tick(t,u,fire,on,dt){
      if(!on)return;
      const target=cap(u*8,-5,5);
      speed+=dt*((target-x)*10-5*speed);
      x=cap(x+dt*speed,-5,5);q('walker',5+x);
      if(round(x)!==last){last=round(x);d.hit(x,.8,.5)}
      hold=x>4.64&&abs(speed)<.7?hold+dt:0;
      if(hold>.6)d.win('Across the clouds.');
    },auto:t=>[-.65+1.3*smooth((t-.45)/2.7),false]};
});
machine(22,'The camel exposure',d=>{
  const {b,p,f,g,q,part,cone,coin,rails,rod}=kit(d);
  d.view=[-9,21];p(16,6,N,0,1,0);rails(1,2,N);
  for(const s of signs){
    let x=4*s;
    b(6,2,19,x,4,-2);b(4,2,19,x,7,-2);
    for(const k of signs)part(3039,Y,x+.5*k,10,-2,-90*k);
    f(2,2,O,x,11,-2);
    f(6,1,N,x,2,2.5);
  }
  f(2,1,R,0,2,2.5);b(2,1,H,0,4,-2.5);b(2,1,H,0,7,-2.5);
  b(2,1,Y,0,10,-2.5);f(2,1,O,0,11,-2.5);
  g('puppet');p(6,2,H,0,3,1);
  for(const k of signs)b(1,2,N,k*1.5,6,1);
  b(4,2,N,0,9,1);p(4,2,R,0,10,1);
  b(2,2,N,0,13,1);f(2,2,H,0,14,1);
  b(1,2,N,1.5,13,1);p(2,2,N,2,14,1);
  for(const k of signs){coin(K,2.5,15,1+k*.5);cone(H,1.5,17,1+k*.5)}
  let pulse=tapAt(3.4);
  return {hint:'Tap as the camel’s hump crosses the red mark.',input:'tap',
    tick(t,u,fire){let x=4.85*cos((t-3.4)*(1.4+.2*d.round)+PI/2);
      q('puppet',x);if(fire){d.hit(x,3,.8);near(x,0,1.45)?d.win('One frame of desert.'):d.fail('The hump missed the mark.')}
    },auto:t=>[0,pulse(t)]};
});
machine(23,'Spore centrifuge',d=>{
  const {b,p,f,g,q,drum,ring,disk,bearing,rod,cone,coin,part}=kit(d);
  d.view=[0,44];
  p(6,10,I,0,1,0);
  for(const s of signs){
    b(2,6,K,2*s,4,0);p(4,2,S,4*s,5,0);
    for(const z of signs){rod(G,5.5*s,8,z*.5);coin(Y,5.5*s,9,z*.5)}
    f(2,2,s>0?W:C,0,2,4*s);
  }
  b(2,6,G,0,4,0);drum(S,0,7,0);
  bearing('rotor',0,8,0);
  p(8,2,W,0,9,0);p(2,8,W,0,10,0);drum(K,0,13,0);disk(Y,0,14,0);
  const palette=[G,O,M,B];
  for(let i=0;i<4;i++){
    const x=round(3*sin(i*PI/2)),z=round(3*cos(i*PI/2)),c=palette[i],h=x?9:10;
    ring(K,x,h+1,z);drum(c,x,h+4,z);ring(W,x,h+5,z);disk(c,x,h+6,z);
  }
  const pulse=tapAt(3.55),goal=[0,3,1][d.round];let n;
  return {hint:'Stop the '+['green','blue','orange'][d.round]+' flask at the white front tile.',input:'tap',
    tick(t,u,fire){
      let a=(t-3.55)*(100+12*d.round);q('rotor',0,0,0,a-goal*90);
      if(round(a/90)!==n){n=round(a/90);d.hit(0,.8,.45)}
      if(fire){d.hit(0,3,2);cos(a*rad)>.87?d.win('Specimen filed.'):d.fail('Another sample reached the dock.')}
    },auto:t=>[0,pulse(t)]};
});
machine(24,'Two beating keys',d=>{
  const {b,p,f,g,q,part,rod,coin,light,pin}=kit(d);
  d.view=[6,23];p(16,6,H,0,1,0);
  for(const s of signs){
    let x=4*s;
    b(8,2,I,x,4,-2);b(6,2,H,x,7,-2);
    for(let k=-2.5;k<3;k++)light(k===.5?R:O,x+k,10,-2.5);
    b(2,1,K,x,4,-.5);b(2,1,H,x,7,-.5);pin(x,10,0);
    f(6,1,N,x,2,2.5);
    for(let i=0;i<3;i++)coin(i===1?G:Y,x+i*2-1.5,2,1.5);
  }
  for(const s of signs){
    const x=4*s;g('key'+s,x,8.75,.5);part(3894,K,x,10,.5);
    p(6,1,N,x,11,.5);b(2,1,R,x-2*s,14,.5);
    f(2,1,W,x-2*s,15,.5);f(2,1,Y,x+2*s,12,.5);
  }
  const pulse=tapAt(3.5);let prev=[0,0];
  return {hint:'Tap when both red keys reach the top together.',input:'tap',
    tick(t,u,fire){
      let ok=true;signs.forEach((s,i)=>{
        const level=cos((t-3.5)*(i?4.6:3.1)*(1+.12*d.round));
        q('key'+s,0,0,0,0,-s*level*24);
        if(level>.96&&prev[i]<=.96)d.hit(4*s,1.7,.7);
        prev[i]=level;ok=ok&&level>.53;
      });
      if(fire)ok?d.win('The pulses met.'):d.fail('One key was still falling.');
    },auto:t=>[0,pulse(t)]};
});
machine(25,'Witness cameras',d=>{
  const {b,p,f,g,q,part,bearing,coin,lens,ring,drum,disk,cone}=kit(d);
  d.view=[0,48];p(16,6,N,0,1,0);
  for(const s of signs){
    b(2,2,H,s*7,4,-2);b(2,2,N,s*7,7,-2);
    part(3039,O,s*7.5,10,-2,90*s);
    drum(I,5*s,4,1);ring(K,5*s,5,1);
  }
  b(2,2,H,0,4,-2);ring(K,0,5,-2);drum(Y,0,8,-2);disk(O,0,9,-2);
  for(const s of signs){
    const x=5*s;bearing('eye'+s,x,6,1);p(2,2,S,x,7,1);
    b(2,1,K,x,10,.5);lens(x-.5*s,10,1.5,Y);b(1,1,K,x+.5*s,10,1.5);
    p(2,2,I,x,11,1);p(1,3,Y,x-.5*s,12,1.5);f(1,2,R,x+.5*s,12,1);
  }
  const angle=121;let theta=0,stop=0;
  return {hint:'Drag right to aim both lenses at the gold find. Hold.',input:'drag',
    tick(t,u,fire,on,dt){
      if(on)theta+=(cap(u,0,1)*166-theta)*dt*6;
      for(const s of signs)q('eye'+s,0,0,0,-s*theta);
      stop=on&&near(theta,angle,13)?stop+dt:0;
      if(stop>.6){d.hit(0,2,.4);d.win('Two angles on the same find.')}
    },auto:t=>[.73*smooth((t-.5)/2.55),false]};
});
machine(26,'Seven oars',d=>{
  const {b,p,f,g,q,rod,coin,cone,dot,rails}=kit(d);
  d.view=[14,26];p(16,6,B,0,1,0);rails(0,2,C);
  for(const s of signs){
    for(const z of signs){
      f(6,1,W,s*4,2,z*1.5);f(4,1,C,s*3,2,z*2.5);
      rod(s>0?Y:W,s*7.5,4,z*1.5);coin(R,s*7.5,5,z*1.5);
    }
  }
  g('longship');p(8,2,H,-4,3,0);p(8,2,O,-4,4,0);
  for(let i=0;i<7;i++){
    let x=-7.5+i;
    b(1,1,i%2?R:K,x,7,-.5);dot(Y,x,8,-.5);coin(W,x,9,-.5);
    f(1,1,i%2?Y:R,x,5,.5);
  }
  b(1,2,G,-.5,7,0);b(1,2,G,-.5,10,0);p(2,2,G,0,11,0);
  for(const s of signs){cone(Y,-.5,14,s*.5);coin(K,.5,12,s*.5)}
  let strokes=0,from=0,x=0,start=-1,pulse=tapAt(.5,1.05,1.6,2.15,2.7,3.25,3.8);
  return {hint:()=>strokes===7?'The prow reaches shore.':'Tap once per stroke. '+(7-strokes)+' to shore.',input:'tap',
    tick(t,u,fire){
      if(fire&&t-start>.2&&strokes<7){strokes++;from=x;start=t;d.hit(x-4,2,2)}
      x=from+(8*strokes/7-from)*smooth((t-start)/.5);q('longship',x);
      if(strokes===7&&t>start+.51)d.win('All seven reach shore.');
    },auto:t=>[x/8-.5,pulse(t)]};
});
machine(27,'Kiln shuttle',d=>{
  const {b,p,f,g,q,part,rails,cone,rod,coin}=kit(d);
  d.view=[8,23];p(16,6,I,0,1,0);rails(0,2,K);
  for(const s of signs){
    let x=s*3;
    b(2,2,H,x,4,-2);b(2,2,R,x,7,-2);b(2,2,H,x,10,-2);
    b(2,2,R,x,13,-2);f(2,2,s>0?C:S,s*6,2,2);
  }
  for(let k=-1.5;k<2;k++){
    rod(O,k,4,-1.5);cone(Y,k,7,-1.5);rod(R,k,4,-2.5);cone(O,k,7,-2.5);
  }
  for(const z of [-2.5,-1.5])part(3307,H,0,19,z);
  for(const s of signs)b(1,2,H,3.5*s,16,-2);
  f(6,2,K,0,20,-2);f(4,2,O,0,2,2);
  g('vessel');p(4,2,K,-5,3,0);p(4,2,C,-5,4,0);
  p(4,2,W,-5,5,0);b(1,1,B,-5.5,8,-.5);b(1,1,B,-5.5,11,-.5);
  b(1,1,C,-4.5,8,-.5);f(1,1,Y,-5.5,12,-.5);
  for(const s of signs)coin(C,-5+1.5*s,6,.5);
  let x=-5,heat=0,stage=0;
  return {input:'drag',hint:()=>stage?'Move the ship to the blue cooling tile.':'Hold the ship at the orange kiln. '+floor(100*heat)+'%',
    tick(t,u,fire,on,dt){
      if(!on)return;x+=(cap(8*u,-6,6)-x)*dt*6;q('vessel',x+5);
      if(!stage){
        heat=cap(heat+dt*(abs(x)<1.35?.64:-.2));
        if(heat===1){stage++;d.hit(x,2.4,1)}
      }else if(x>5.1){d.hit(x,2,2);d.win('The sail set in glass.')}
    },auto:t=>[-.625+.625*smooth((t-.45)/1.05)+.75*smooth((t-3.5)/1.1),false]};
});
machine(28,'The well sweep',d=>{
  const {b,p,f,g,q,part,pin,coin,drum,disk,ring}=kit(d);
  d.view=[8,13];p(16,6,N,0,1,0);
  for(let i=0;i<6;i++){
    const x=-5+2*i;ring(H,x,2,2);disk(S,x,3,2);
  }
  b(4,2,H,0,4,-1);b(2,1,H,0,7,-.5);b(2,1,N,0,10,-.5);pin(0,13,0);
  for(const s of signs){
    b(2,2,H,6*s,4,-2);b(2,2,N,6*s,7,-2);
    if(s===1){for(let i=0;i<4;i++)b(2,2,i===3?Y:H,6,10+i*3,-2);f(2,2,Y,6,20,-2)}
    else disk(B,-6,8,-2);
  }
  g('sweep',0,11.75,.5);part(32018,H,0,13,.5);p(12,1,N,0,14,.5);
  b(2,1,K,-5,17,.5);b(2,1,K,-5,20,.5);f(2,1,H,-5,21,.5);
  b(2,1,B,5,17,.5);f(2,1,C,5,18,.5);
  let a=-23,v=0,hold=0;
  return {hint:'Lift the blue bucket level with the gold rim. Hold.',input:'drag',
    tick(t,u,fire,on,dt){
      if(!on){q('sweep',0,0,0,0,a);return}
      v+=((u*29-a)*19-6*v)*dt;a=cap(a+v*dt,-28,28);q('sweep',0,0,0,0,a);
      hold=near(a,13,6)&&abs(v)<9?hold+dt:0;
      if(hold>.75){d.hit(5,2.5,1);d.win('Six bowls for the village.')}
    },auto:t=>[-.74+1.18*smooth((t-.6)/2.15),false]};
});
machine(29,'Penny pitch',d=>{
  const {b,p,f,g,q,part,rod,coin,ring,disk,drum,light}=kit(d);
  d.view=[0,41];p(16,8,H,0,1,0);
  for(const s of signs){
    b(2,2,R,s*7,4,-3);b(2,2,W,s*7,7,-3);b(2,2,R,s*7,10,-3);
    for(const z of [-3.5,-2.5])light(Y,7.5*s,13,z);
    f(6,2,N,3*s,2,-2);
    for(const x of [3,5,7])f(2,4,H,x*s,2,2);
  }
  for(const x of [-.5,.5])f(1,4,I,x,2,2);
  f(2,1,Y,0,2,-.5);
  g('bottle');ring(K,0,3,-2);drum(G,0,6,-2);ring(W,0,7,-2);drum(G,0,10,-2);
  disk(Y,0,11,-2);g('penny');disk(Y,0,3,3);
  const sweep=t=>4.9*sin((t-3.85)*(1.21+.13*d.round));
  let shot=-1,pulse=tapAt(3.36);
  return {hint:'Tap just before the bottle crosses the gold line.',input:'tap',
    tick(t,u,fire){
      if(fire&&shot<0){shot=t;d.hit(0,1,.3)}
      const x=sweep(t),travel=shot<0?0:cap(3*(t-shot)/.49,0,5);
      // Two round 2×2 bases touch at a separation of two studs.
      const contact=x*x+(5-travel)**2<=4;
      q('bottle',x);q('penny',0,0,contact?Math.sqrt(4-x*x)-5:-travel);
      if(contact){d.hit(0,2,.9);d.win('A penny wins the bottle.')}
      else if(travel===5)d.fail('The bottle slipped past.');
    },auto:t=>[0,pulse(t)]};
});
machine(30,'Spider switch',d=>{
  const {b,p,f,g,q,part,bearing,drum,ring,disk,coin,rod}=kit(d);
  d.view=[0,50];p(16,8,K,0,1,0);
  for(const s of signs){
    b(2,2,I,6*s,4,-2);drum(R,6*s,7,-2);disk(S,6*s,8,-2);
    f(6,1,Y,4*s,2,.5);f(2,1,C,5*s,2,-.5);
  }
  const colors=[R,Y,B],word=['red','yellow','blue'];
  for(const i of lanes){
    const x=(i-1)*5;f(2,2,colors[i],x,2,3);p(2,1,S,x,2,1.5);
  }
  b(2,2,I,0,4,-1);bearing('spider',0,5,-1);
  p(2,6,I,0,6,-1);p(6,2,R,0,7,-1);
  for(const s of signs)for(const v of signs){
    p(1,3,S,2.5*s,8,-1+1.5*v); // two legs per side
  }
  drum(H,0,10,-1);ring(K,0,11,-1);disk(R,0,12,-1);
  f(2,2,W,0,7,1);
  const target=[2,0,1][d.round],goal=(target-1)*51,pulse=tapAt(3.6);
  return {hint:'Tap when the white feeler points to '+word[target]+'.',input:'tap',
    tick(t,u,fire){
      const a=68*sin((t-3.6)*1.3+Math.asin(goal/68));q('spider',0,0,0,a);
      if(fire){d.hit(0,2,.4);near(a,goal,17)?d.win('A story wakes.'):d.fail('Another circuit closed.')}
    },auto:t=>[(target-1)*.6,pulse(t)]};
});
// The freight slider and the beam both rotate about the same hole. A translation
// along the beam is resolved into horizontal studs and vertical plates.
machine(51,'The freight scale',d=>{
  const {b,p,f,g,q,part,pin,coin}=kit(d);
  d.view=[0,16];p(8,6,K,0,1,0);p(6,2,I,0,2,-1);b(4,2,Y,0,5,-1);
  b(2,1,K,0,8,-.5);b(2,1,Y,0,11,-.5);pin(0,14,0);
  for(const s of signs){
    b(1,2,I,s*2.5,5,-1);f(1,2,Y,s*2.5,6,-1);
    f(2,1,Y,s*2,2,2.5);coin(K,s*3.5,2,1.5);
  }
  const load=[4,3,5][d.round],axis=12.75;
  g('beam',0,axis,.5);part(3703,I,0,14,.5);
  for(const s of signs){
    p(8,1,K,s*4,15,.5);p(1,1,Y,s*7.5,16,.5);
    b(1,1,K,s*7.5,19,.5);f(1,1,Y,s*7.5,20,.5);
  }
  f(6,1,S,4,16,.5);b(2,1,B,-load,18,.5);p(2,1,W,-load,19,.5);
  b(2,1,B,-load,22,.5);f(2,1,K,-load,23,.5);
  g('freight',0,axis,.5);b(2,1,O,6,19,.5);p(2,1,W,6,20,.5);
  b(2,1,O,6,23,.5);f(2,1,K,6,24,.5);
  let x=6,a=-9,v=0,hold=0,last=6;
  return {hint:'Slide the orange crate until the beam stays level.',input:'drag',
    tick(t,u,fire,on,dt){
      if(on)x+=(cap(8*u,2,6)-x)*dt*7;
      v+=((5*(load-x)-a)*28-7*v)*dt;a=cap(a+v*dt,-17,17);
      q('beam',0,0,0,0,a);q('freight',(x-6)*cos(a*rad),2.5*(x-6)*sin(a*rad),0,0,a);
      if(round(x)!==last){last=round(x);d.hit(x,.9,2)}
      hold=on&&abs(x-load)<.45&&abs(v)<4&&abs(a)<2.25?hold+dt:0;
      if(hold>.8){d.hit(0,2,2);d.win('Both crates stayed put.')}
    },auto:t=>[(6-3.9*smooth((t-.25)/1.5)+(load-2.1)*smooth((t-1.9)/1.4))/8,false]};
});
machine(52,'Twin dolly',d=>{
  const {b,p,f,g,q,part,coin,rod,rails,ring,disk}=kit(d);
  d.view=[-12,39];p(16,6,K,0,1,0);rails(-2,2,S);rails(2,2,I);
  for(const s of signs){
    f(8,1,W,4*s,2,-.5);
    for(let j=0;j<4;j++)f(2,1,j%2?I:Y,s*(2*j+1),2,.5);
  }
  g('runner');p(2,2,R,0,3,-2);b(2,1,I,0,6,-2.5);b(2,1,R,0,9,-2.5);
  p(2,1,W,0,10,-2.5);rod(Y,-.5,13,-2.5);coin(R,-.5,14,-2.5);
  g('dolly');p(4,2,I,0,3,2);ring(K,0,4,2);
  b(2,1,K,0,7,2.5);b(1,1,K,-.5,7,1.5);part(87087,K,.5,7,1.5);
  const forward=[1,0,0,0,0,-1,0,1,0];
  part('3062b',S,.5,5.75,-.2,forward);part(98138,Y,.5,5.75,-.6,forward);
  p(2,2,K,0,8,2);rod(I,-.5,11,2.5);rod(I,.5,11,2.5);coin(R,-.5,12,2.5);coin(W,.5,12,2.5);
  let x=0,film=0,last=0;
  const run=t=>4.55*sin(t*(1.37+.17*d.round))+.55*sin(3*t);
  return {hint:()=>'Track the red actor with the camera. '+floor(100*film/3.9)+'%',input:'drag',
    tick(t,u,fire,on,dt){
      let m=run(t);q('runner',m);if(!on)return;
      x+=(cap(8*u,-6,6)-x)*dt*12;q('dolly',x);
      if(round(x)!==last){d.hit(x,.65,.7);last=round(x)}
      film=max(0,film+dt*(near(m,x,1.75)?1:-.4));
      if(film>3.9)d.win('The actor stayed in frame.');
    },auto:t=>[run(t+.075)/8,false]};
});
machine(53,'Proof drawers',d=>{
  const {b,p,f,g,q,part,coin}=kit(d);
  d.view=[0,35];p(16,8,I,0,1,0);
  for(const s of signs){
    b(2,2,K,2*s,4,-3);b(2,2,I,2*s,7,-3);
    f(1,6,K,s*2.5,2,1);
  }
  p(8,2,K,0,8,-3);
  const samples=[[C,R,Y],[Y,R,C],[R,C,Y]],answer=[2,0,1][d.round];
  for(const i of lanes)f(2,2,samples[answer][i],2*i-2,9,-3);
  for(const i of lanes){
    let x=5*(i-1);
    g('frame');f(2,6,S,x-1,2,1);f(2,6,S,x+1,2,1);
    g('sample'+i);p(4,2,W,x,3,-1);
    for(let j=0;j<3;j++)f(1,2,samples[i][j],x+j-1.5,4,-1);
    f(1,2,K,x+1.5,4,-1);
  }
  let pick=-1,start=0,pulse=tapAt(3.25);
  return {hint:'Tap the strip that matches the top print, left to right.',input:'tap',
    tick(t,u,fire){
      if(fire&&pick<0){pick=lane(u);start=t;d.hit((pick-1)*5,2,1)}
      for(const i of lanes){
        let z=1.55*smooth((t-i*.25)/.65);
        if(pick>=0)z+=(i===pick?2.4:-1.4)*smooth((t-start)/.52);
        q('sample'+i,0,0,cap(z,0,4));
      }
      if(pick>=0&&t>start+.55)pick===answer?d.win('The press is ready.'):d.fail('Check the order of the inks.');
    },auto:t=>[(answer-1)*.62,pulse(t)]};
});
machine(54,'Switchboard rhythm',d=>{
  const {b,p,f,g,q,part,coin,pin,rod}=kit(d);
  d.view=[0,16];p(16,6,K,0,1,0);
  b(4,2,I,0,4,-2);b(2,1,I,0,7,-2.5);b(2,1,K,0,10,-2.5);b(2,1,I,0,13,-2.5);pin(0,16,-2);
  for(const s of signs){
    b(2,2,K,6*s,4,-2);b(2,2,I,6*s,7,-2);
    for(const k of signs){rod(B,6*s+k*.5,10,-2.5);coin(S,6*s+k*.5,11,-2.5)}
  }
  for(const i of lanes){
    const x=6*(i-1);b(2,1,K,x,4,.5);pin(x,7,1);
    f(4,1,Y,x,2,2.5);
  }
  for(let i=0;i<4;i++){
    const master=i===3,x=master?0:(i-1)*6,z=master?-1.5:1.5,h=master?16:7;
    g('needle'+i,x,h-1.25,z);part(3701,I,x,h,z);
    p(4,1,K,x,h+1,z);b(1,1,master?Y:R,x+1.5,h+4,z);
    coin(W,x+1.5,h+5,z);f(2,1,S,x-1,h+2,z);
  }
  const right=[0,2,1][d.round],pulse=tapAt(4);let prev=0;
  return {hint:'Tap the red arm that moves with the gold one.',input:'tap',
    tick(t,u,fire){
      for(let i=0;i<4;i++){
        const a=sin(3.7*t+((i===right||i===3)?0:((i+3-right)%3)*2*PI/3));
        q('needle'+i,0,0,0,0,26*a);
        if(i===3){if(prev<.95&&a>=.95)d.hit(0,1,.5);prev=a}
      }
      if(fire){const i=lane(u);d.hit((i-1)*5,2,.5);i===right?d.win('A live connection.'):d.fail('The rhythms drift apart.')}
    },auto:t=>[(right-1)*.63,pulse(t)]};
});
machine(55,'Director’s slate',d=>{
  const {b,p,f,g,q,part,pin,rails,coin}=kit(d);
  d.view=[0,36];p(16,6,K,0,1,0);rails(2,2,I);rails(-2,2,S);
  b(2,1,K,-5,4,-.5);b(2,1,I,-5,7,-.5);pin(-5,10,0);
  b(10,1,K,1,4,.5);p(10,1,W,1,5,.5);
  for(let j=0;j<5;j++)p(2,1,j%2?K:W,2*j-3,6,.5);
  g('clapper',-5,8.75,.5);part(3895,K,0,10,.5);
  for(let j=0;j<6;j++)f(2,1,j%2?W:K,2*j-5,11,.5);
  g('director');p(2,2,B,0,3,-2);b(2,1,B,0,6,-2.5);
  b(2,1,B,0,9,-2.5);b(2,1,Y,0,12,-2.5);p(2,1,R,0,13,-2.5);b(2,1,K,0,16,-2.5);
  f(2,1,Y,0,17,-2.5);
  g('cue');p(2,2,K,0,3,2);b(2,2,W,0,6,2);f(2,2,W,0,7,2);
  let x=-5,clap=-1,mark=0,pulse=tapAt(3.55);
  const path=t=>4.7*sin(t*(1.24+.14*d.round)-PI/2);
  return {hint:'Slide the white cue under the director. Release to clap.',input:'drag',
    tick(t,u,fire,on,dt){
      if(clap<0){
        mark=path(t);if(on)x=cap(u*8,-6,6);
        if(fire)clap=t;
      }
      q('director',mark);q('cue',x);q('clapper',0,0,0,0,14*(1-(clap<0?0:smooth((t-clap)/.23))));
      if(clap>=0&&t>clap+.23){
        d.hit(x,3.4,1);near(mark,x,1.55)?d.win('The cue made the cut.'):d.fail('The slate closed off cue.');
      }
    },auto:t=>[path(t)/8,pulse(t)]};
});
machine(56,'Passing the microphone',d=>{
  const {b,p,f,g,q,part,pin,rod,coin,bearing,drum,ring,disk}=kit(d);
  d.view=[0,36];p(16,8,H,0,1,0);
  for(const i of lanes){
    let x=(i-1)*5;
    b(4,2,I,x,4,-3);b(2,1,K,x,7,-2.5);pin(x,10,-2);
    f(4,1,W,x,2,-.5);
  }
  for(const i of lanes){
    const x=(i-1)*5,c=[R,G,B][i];g('speaker'+i,x,8.75,-1.5);
    part(3700,c,x,10,-1.5);p(2,1,c,x,11,-1.5);
    b(2,1,Y,x,14,-1.5);f(2,1,c,x,15,-1.5);
  }
  g('frame');drum(K,0,4,3);bearing('boom',0,5,3);
  p(2,4,S,0,6,2);b(2,1,K,0,9,.5);p(2,1,Y,0,10,.5);
  f(2,1,K,0,11,.5);f(2,2,I,0,7,3);
  let index=0,a=0,hold=0,order=[[0,2,1],[2,1,0],[1,0,2]][d.round];
  return {input:'drag',hint:()=>'Point the mic toward the moving guest. '+index+' of 3 recorded.',
    tick(t,u,fire,on,dt){
      const who=order[index],goal=(1-who)*49;
      for(const i of lanes)q('speaker'+i,0,0,0,0,i===who?21*sin(t*8):0);
      if(!on)return;
      a+=(-cap(80*u,-55,55)-a)*dt*9;q('boom',0,0,0,a);
      hold=near(a,goal,16)?hold+dt:max(0,hold-2*dt);
      if(hold>1.06){
        d.hit((who-1)*5,2,.6);index++;hold=0;
        if(index===3)d.win('Three voices on the record.');
      }
    },auto:t=>[((order[index]??1)-1)*.625,false]};
});
machine(57,'The glaze bench',d=>{
  const {b,p,f,g,q,part,pin,ring,disk,drum,coin}=kit(d);
  d.view=[-6,28];p(16,8,H,0,1,0);
  const plain=[1,2,0][d.round];
  for(const i of lanes){
    const x=(i-1)*5;
    g('frame');b(4,2,N,x,4,-3);b(4,2,N,x,4,-1);
    p(4,4,H,x,5,-2);f(4,2,I,x,6,-1);
    f(4,2,K,x,6,-3);f(4,2,R,x,2,2);f(4,1,I,x,2,.5);f(4,1,I,x,2,3.5);
    g('tray'+i);p(2,4,S,x,7,-2);
    ring(W,x,8,-1);drum(C,x,11,-1);ring(i===plain?W:Y,x,12,-1);
    disk(i===plain?W:Y,x,13,-1);
    g('neck'+i,x,15,-1);drum(W,x,16,-1);disk(C,x,17,-1);
  }
  // The selected test tile slides off its high shelf and drops into a red catch tray.
  let start=-1,pick=-1,pulse=tapAt(3.2),cracked=false;
  return {hint:'Tap the test vase with no gold band.',input:'tap',
    tick(t,u,fire){
      if(fire&&pick<0){start=t;pick=lane(u);d.hit(5*(pick-1),1,.7)}
      if(pick<0)return;
      const t0=t-start,x=(pick-1)*5;
      const fall=cap((t0-.45)/.3),impact=cap((t0-.75)/.65);
      q('tray'+pick,0,-4*fall*fall,4*smooth(t0/.45));
      // The neck is loose on a smooth round tile, so impact separates the sample.
      q('neck'+pick,0,-4*fall*fall+3*sin(PI*impact)-8.5*impact*impact,
        4*smooth(t0/.45)+2.75*smooth(impact*1.6),0,0,90*impact);
      if(fall===1&&!cracked){cracked=true;d.hit(x,4,1.7)}
      if(impact===1){d.hit(x,2.5,.75);pick===plain?d.win('The finished glaze is safe.'):d.fail('That one wore a gold band.')}
    },auto:t=>[(plain-1)*.62,pulse(t)]};
});
machine(58,'The twin reservoirs',d=>{
  const {b,p,f,g,q,part,ring,disk,drum,cone,rod,coin}=kit(d);
  d.view=[0,20];p(16,6,N,0,1,0);
  const target=[2,4,3][d.round];
  for(const s of signs){
    const count=s<0?target:6-target;
    b(4,2,H,s*5,4,1);p(4,2,I,5*s,5,1);f(2,2,S,5*s,6,1);
    for(const j of signs){
      const x=s*5+j*1.5;
      p(1,2,N,x,6,1);
      for(let i=0;i<count;i++){
        b(1,2,H,x,9+4*i,1);
        if(i===count-1)f(1,2,Y,x,10+4*i,1);else p(1,2,N,x,10+4*i,1);
      }
    }
    rod(G,s*1.5,4,-1.5);cone(L,s*1.5,7,-1.5);
  }
  for(let i=0;i<6;i++){
    g('water'+i);drum(B,-5,9+4*i,1);disk(W,-5,10+4*i,1);
  }
  let left=6,moving=null,ready=.95,hold=0;
  return {input:'tap',hint:()=>left===target?'Both levels meet the yellow marks.':'Tap the tank that needs water. Fill to both gold marks.',
    tick(t,u,fire,on,dt){
      if(fire&&!moving){
        const dir=u<0?1:-1;
        if(left+dir>=0&&left+dir<=6){
          const id=dir===-1?left-1:left;
          moving={dir,id,start:t};d.hit(dir*5,1,1);
        }
      }
      if(moving){
        const {dir,id,start}=moving,v=cap((t-start)/.73);
        const from=dir<0?id:5-id,to=5-from;
        const lift=4*max(from,to,target,6-target)+2;
        let y=(from-id)*4+(lift-from*4)*smooth(v*3)-(lift-to*4)*smooth(v*3-2);
        q('water'+id,10*(dir<0?smooth(v*3-1):1-smooth(v*3-1)),y);
        if(v===1){d.hit(-dir*5,2.2,1.8);left+=dir;moving=null}
      }
      hold=on&&!moving&&left===target?hold+dt:0;
      if(hold>.48)d.win('Both gardens have water.');
    },auto:t=>{
      const fire=t>=ready&&left>target&&!moving;
      if(fire)ready+=1.02;return [.65,fire];
    }};
});
machine(59,'The penny counter',d=>{
  const {b,p,f,g,q,part,coin,rod,ring,disk,drum}=kit(d);
  d.view=[0,32];p(16,8,H,0,1,0);
  const lists=[[4,2,3],[2,4,3],[3,4,2]],order=lists[d.round],want=[3,2,4][d.round],goal=order.indexOf(want);
  for(const s of signs){
    b(2,2,G,6*s,4,-3);b(2,2,W,6*s,7,-3);b(2,2,G,6*s,10,-3);
    f(2,2,Y,6*s,11,-3);
  }
  b(8,2,H,0,4,-3);b(8,2,H,0,7,-3);p(8,2,K,0,8,-3);
  for(let i=0;i<want+1;i++){rod(Y,i-2.5,11,-2.5);coin(Y,i-2.5,12,-2.5)}
  for(const i of lanes){
    let x=5*(i-1);g('frame');f(4,2,N,x,2,0);f(4,2,N,x,2,2);
    g('bid'+i);p(4,2,G,x,3,0);p(4,2,W,x,4,0);
    for(let j=0;j<order[i];j++){
      rod(Y,x+j-1.5,7,.5);coin(Y,x+j-1.5,8,.5);
    }
  }
  let pick=-1,t0=0,pulse=tapAt(3.15);
  return {input:'tap',hint:'Tap the tray with one fewer coin than the top row.',
    tick(t,u,fire){
      if(fire&&pick<0){pick=lane(u);t0=t;d.hit((pick-1)*5,1,.45)}
      if(pick<0)return;
      q('bid'+pick,0,0,2*smooth((t-t0)/.43));
      if(t-t0>.45){d.hit((pick-1)*5,2,1);pick===goal?d.win('A penny left for resale.'):d.fail('Count one down from the top.')}
    },auto:t=>[(goal-1)*.62,pulse(t)]};
});
machine(60,'Tape synchronizer',d=>{
  const {b,p,f,g,q,coin,bearing,ring,disk,drum,rails}=kit(d);
  d.view=[0,57];p(16,8,I,0,1,0);
  for(const s of signs){
    g('frame');b(8,2,K,4*s,4,-3);b(8,2,K,4*s,4,-1);
    p(8,4,N,4*s,5,-2);
    for(const z of [-3.5,-.5])coin(K,7.5*s,6,z);
    bearing('reel'+s,s*4,6,-2);
    p(4,4,I,s*4,7,-2);ring(W,s*4,8,-2);disk(K,s*4,9,-2);
    coin(Y,s*2.5,8,-.5);coin(K,s*5.5,8,-3.5);
  }
  g('frame');f(2,1,W,0,6,-3.5);p(2,2,K,0,6,-2);f(2,2,Y,0,7,-2);
  f(2,1,W,0,6,-.5);f(2,2,K,0,2,2);for(const s of signs)f(6,2,K,4*s,2,2);
  for(const s of signs){
    f(8,1,S,4*s,2,.5);b(1,2,I,7.5*s,4,2);f(1,2,R,7.5*s,5,2);
    for(let j=0;j<4;j++)f(2,1,j===0?Y:j%2?K:W,(2*j+1)*s,2,3.5);
  }
  g('shuttle');p(2,2,R,0,3,2);drum(R,0,6,2);disk(W,0,7,2);
  // Different radii give the take-up and supply reels different angular speeds.
  const index=[4.25,-3.5,2.75][d.round];let x=0,prev=0,hold=0;
  return {hint:'Slide the red knob until both yellow dots face the center.',input:'drag',
    tick(t,u,fire,on,dt){
      if(on)x+=(cap(u*8,-6,6)-x)*dt*10;
      q('shuttle',x);let aligned=true;
      for(const s of signs){
        const slip=(x-index)*(s>0?37:25);
        q('reel'+s,0,0,0,slip-s*45);
        aligned=aligned&&cos(slip*rad)>.92;
      }
      if(prev!==round(2*x)){prev=round(2*x);d.hit(x,.7,.5,3)}
      hold=on&&aligned?hold+dt:0;
      if(hold>.66){d.hit(0,2.7,1);d.win('The tape is cued.')}
    },auto:t=>[index*(-.36*smooth((t-.3)/.7)+1.36*smooth((t-1.1)/2.35))/8,false]};
});
})();
