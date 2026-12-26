const fs=require('fs'),vm=require('vm'),path=require('path');
const out=process.argv.includes('--export')?'take-over-export':null;
if(out)fs.mkdirSync(out,{recursive:true});
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'machines.js'),'utf8')+'\n;globalThis.api={install,catalog,buildMachine,mpd,advance,direct}');
const packed=JSON.parse(require('zlib').gunzipSync(fs.readFileSync(path.join(__dirname,'stage.gz'))));
api.install(packed);
const sources=packed.slice(0,2).flat();
let variants=[],bad=0,originalCount=0;
for(let id=1;id<=60;id++)for(let r=0;r<3;r++){
 let spoken=false;
 let a=api.buildMachine(id,r,(_x,_f,_m,_k,cue)=>{if(cue?.startsWith('voice/'+(id-1)+'/'))spoken=true}),b=api.buildMachine(id,r),idle=api.buildMachine(id,r),empty=true,fires=0,first=0,last=0;
 if(!a.hands||a.steps.length<2||a.steps.length>3)throw Error('Missing linked gestures '+id);
 const tap=api.buildMachine(id,r);
 for(let k=0;k<69;k++)api.advance(tap,0,k===5,k<=5);
 if(tap.step!==0||tap.grip||tap.finish)throw Error('Tapped through '+id);
 if(!tap.cast?.length)throw Error('No company '+id);
 for(const [j,f] of tap.cast.entries()){
  if(!tap.groups[f.face]?.rows.length)throw Error('No face '+id);
  tap.respond(j,1,.88,2);api.advance(tap,0,false,false);
  if(f.hit<0||!Object.values(tap.poses).every(p=>p.every(Number.isFinite)))throw Error('No reaction '+id)
 }
 const mishap=api.buildMachine(id,r);
 const side=r===1?-1:1;
 for(const k of mishap.pair(side))if(!mishap.groups[k]?.rows.length)throw Error('Missing participant '+id+' '+k);
 for(let move=0;move<mishap.steps.length;move++){
  mishap.misplay([2,null,side]);
  for(let j=0;j<150;j++){
   api.advance(mishap,0,false,false);
   if(j%15===0&&!Object.values(mishap.poses).every(p=>p.every(Number.isFinite)))throw Error('Accident pose '+id)
  }
  if(!mishap.trouble||mishap.step!==move)throw Error('Accident failed to hold '+id);
  mishap.misplay([4,1]);
  for(let j=0;j<75;j++)api.advance(mishap,0,false,false);
  if(mishap.trouble||mishap.step!==move)throw Error('Lost progress '+id);
  for(let j=0;j<500&&mishap.step===move;j++)api.direct(mishap);
  if(mishap.step!==move+1)throw Error('Blocked after rescue '+id)
 }
 const firstPose={},moving=new Set(),source=sources[id-1].split(/\r?\n/).filter(l=>l.startsWith('1 ')).map(l=>l.trim().split(/\s+/)[14]);
 const groups=Object.entries(a.groups);
 if(!r)originalCount+=source.length;
 const ids=groups.flatMap(([k,g])=>g.rows.filter(x=>x.original)).sort((a,b)=>a.original-b.original);
 if(ids.length!==source.length||ids.some((v,j)=>j+1!==v.original||v[14]!==source[j]))throw Error('Lost or replaced source parts in '+id);
 if(out&&!r){
  const code=String(1+(id-1)%30).padStart(2,'0')+(id<=30?'A':'B');
  fs.writeFileSync(path.join(out,code+'.mpd'),api.mpd(a))
 }
 for(let j=0;j<1800;j++){
  if(a.finish!==null)break;
  const [u,f,on]=api.direct(a);if(!Number.isFinite(u))throw Error(id+' auto');
  if(f){fires++;if(!first)first=a.t;last=a.t}
  api.advance(b,u,f,on);
  for(const [k,ps] of Object.entries(a.poses)){
   if(!ps.every(Number.isFinite))throw Error('Bad pose '+id+' '+k)
  }
  for(const [k,g] of groups){
   const pose=a.poses[k]||[0,0,0,0,0,0];
   if(!j)firstPose[k]=pose;
   if(!moving.has(k)&&g.rows.some(v=>v.original)&&pose.some((v,n)=>Math.abs(v-firstPose[k][n])>1e-5))moving.add(k)
  }
  if(JSON.stringify(a.poses)!==JSON.stringify(b.poses))throw Error('Director only state '+id);
 }
 for(let j=0;j<1800&&idle.finish===null;j++)api.advance(idle,0,false,false);
 const rows=Object.values(a.groups).filter(g=>!g.transient).flatMap(g=>g.rows),dup=rows.length-new Set(rows.map(v=>v.slice(2).join(' '))).size;
 if(!spoken||fires!==a.steps.length||a.step!==fires||b.step!==fires||!a.finish||!b.finish||idle.finish===true||dup||!moving.size){console.log('ERROR',id,a.finish,b.finish,idle.finish,dup);bad++}

 variants.push([id,r,rows.length,a.t.toFixed(2),fires,a.finish,b.finish,String(idle.finish),dup,ids.length,moving.size,a.cast.length,spoken]);
}
if(out)fs.writeFileSync(path.join(out,'verification.csv'),'id,round,type1,elapsed,actions,director_win,input_replay_win,idle_result,duplicate_placements,original_rows,moving_original_groups,performers,voice_cued\n'+variants.map(x=>x.join(',')).join('\n')+'\n');

console.log({rounds:variants.length,bad,originalCount});process.exitCode=bad>0?1:0;
