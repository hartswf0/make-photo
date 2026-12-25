const fs=require('fs'),vm=require('vm');
vm.runInThisContext(fs.readFileSync(__dirname+'/machines.js','utf8')+'\n;globalThis.api={catalog,buildMachine,mpd,advance,direct}');
const save=process.argv.includes('--export'),folder='take-over-export';
if (save)fs.mkdirSync(folder);
let variants=[],bad=0;
for(let id=1;id<=60;id++)for(let r=0;r<3;r++){
 let a=api.buildMachine(id,r),b=api.buildMachine(id,r),idle=api.buildMachine(id,r),empty=true,fires=0,first=0,last=0;
 if(save&&r===0){
  const label=String((id-1)%30+1).padStart(2,'0')+(id<=30?'A':'B');
  fs.writeFileSync(folder+'/'+label+'.mpd',api.mpd(a));
 }
 for(let j=0;j<1800;j++){
  if(a.finish!==null)break;
  const [u,f]=api.direct(a);if(!Number.isFinite(u))throw Error(id+' auto');
  if(f){fires++;if(!first)first=a.t;last=a.t}
  api.advance(b,u,f,true);
  for(const [k,ps] of Object.entries(a.poses)){
   if(!ps.every(Number.isFinite))throw Error('Bad pose '+id+' '+k)
  }

  if(JSON.stringify(a.poses)!==JSON.stringify(b.poses))throw Error('Director only state '+id);
 }
 for(let j=0;j<1800&&idle.finish===null;j++)api.advance(idle,0,false,false);
 const rows=Object.values(a.groups).flatMap(g=>g.rows),dup=rows.length-new Set(rows.map(v=>v.slice(2).join(' '))).size;
 if(!a.finish||!b.finish||idle.finish===true||dup){console.log('ERROR',id,a.finish,b.finish,idle.finish,dup);bad++}

 variants.push([id,r,rows.length,a.t.toFixed(2),fires,a.finish,b.finish,String(idle.finish),dup]);
}
console.log(variants.length,'rounds,',bad,'failed');
process.exitCode=bad>0?1:0;
