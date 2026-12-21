'use strict';
const $=id=>document.getElementById(id),field=$('field'),editor=$('editor');
const recipes=[
 {rig:'RS74',world:'road',drive:'carve',damage:'rigid',sky:'clear',view:'yard'},
 {rig:'runner',world:'road',drive:'carve',damage:'dent',sky:'silt',view:'yard'},
 {rig:'dig',world:'silt',drive:'yard',damage:'dent',sky:'silt',view:'DIORAMA'}
];
const schema={
 rig:['Machine',{runner:'One Yard · Switchback 47',dig:'One Yard · Excavator',tow:'One Yard · Wrecker',trash:'One Yard · Refuse',...Object.fromEntries(D.VEHICLES.map(v=>[v.id,'CARVE · '+v.btn]))}],
 world:['Ground',{road:'Endless · All regions',yard:'One Yard · Relief',silt:'SILT · Basin',walland:'CARVE · Walland',smokies:'CARVE · Smokies',dragon:'CARVE · Deals Gap'}],
 drive:['Handling',{carve:'CARVE · Drift',yard:'One Yard · Gravel'}],
 damage:['Impact',{dent:'One Yard · Crush & shear',rigid:'Rigid body · Break walls'}],
 sky:['Sky',{silt:'SILT · Double sun',clear:'Clear daylight'}],
 view:['Camera',{yard:'One Yard · Follow',CHASE:'CARVE · Chase',LOW:'CARVE · Low',DIORAMA:'CARVE · Diorama'}]
};
const entries=Object.entries(schema);
const decode=(str,base)=>Object.fromEntries(entries.map(([k,[,v]],i)=>{
 const id=(str||'').split('.')[i];return [k,Object.hasOwn(v,id)?id:base[k]]
}));
const encode=p=>entries.map(([k])=>p[k]).join('.');
const query=new URLSearchParams(location.search);
const plans=[decode(query.get('a'),recipes[0]),decode(query.get('b'),recipes[1])];
let sideView=query.get('angle')==='side';
let slot=query.get('slot')==='a'?0:1;
function recipeURL(){
 const u=new URL(location.href);
 u.search=new URLSearchParams({a:encode(plans[0]),b:encode(plans[1]),slot:slot?'b':'a'});
 return u.href
}
const nameOf=p=>schema.rig[1][p.rig].split(' · ')[1];
const toolName=()=>({dig:'Scoop',tow:'Lift',trash:'Tip'})[plans[slot].rig]||'Boost';
let notice;
function flash(text){$('flash').textContent=text;clearTimeout(notice);notice=setTimeout(()=>$('flash').textContent='',1700)}
const renderer=new T.WebGLRenderer({canvas:field,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.setPixelRatio(min(devicePixelRatio,1.5,Math.sqrt(1700000/(innerWidth*innerHeight))));
let W,H,live=new Drive(plans[slot],flash),trial=null,paused=false,clock=0,acc=0,then=0;
const throttle={gas:1,steer:0,brake:false,tool:false},held=new Set(),pointer=new Map();
function release(){
 held.clear();pointer.clear();document.querySelectorAll('.held').forEach(e=>e.classList.remove('held'))
}
function sync(){
 history.replaceState(null,'',recipeURL());
 document.querySelectorAll('[data-slot]').forEach((el,i)=>{
  el.setAttribute('aria-pressed',i===slot);
  el.querySelector('span').textContent=nameOf(plans[i])+' · '+(plans[i].drive==='carve'?'Drift':'Gravel')
 });
 document.querySelector('[data-key=tool]').textContent=toolName();
 $('drive').textContent='Drive '+(slot?'B':'A');
 $('region').textContent=titles[live.land.field.biome(live.land.field.zone(live.c.x,live.c.z))];
}
function select(i){
 slot=i;live.compile(plans[i]);release();sync();
 flash((i?'B':'A')+' · '+nameOf(plans[i])+' · '+(plans[i].damage==='dent'?'Crush':'Rigid'))
}
function stopTest(){
 if(!trial)return;
 for(const d of trial)d.dispose();
 trial=null;paused=false;acc=0;
 document.body.classList.remove('testing');
 $('hud').hidden=$('buttons').hidden=document.querySelector('footer').hidden=false;
 $('pairs').hidden=$('testbar').hidden=true;
 $('both').textContent='Test A/B';sync()
}
function test(){
 stopTest();release();clock=0;paused=false;acc=0;$('flash').textContent='';
 trial=plans.map(p=>new Drive(p));document.body.classList.add('testing');
 $('hud').hidden=$('buttons').hidden=document.querySelector('footer').hidden=true;
 $('pairs').hidden=$('testbar').hidden=false;
 $('angle').textContent=sideView?'Follow':'Side';
 $('both').textContent='Back';$('pause').textContent='Pause';
 document.querySelectorAll('#pairs span').forEach((e,i)=>{
  const p=plans[i];e.textContent=nameOf(p)+' · '+(p.drive==='yard'?'Gravel':'Drift')+' · '+(p.damage==='dent'?'Crush':'Rigid')
 })
}
$('both').onclick=()=>trial?stopTest():test();
$('angle').onclick=()=>{sideView=!sideView;$('angle').textContent=sideView?'Follow':'Side';trial.forEach(d=>d.eye=null);render(0)};
$('impact').onclick=()=>{
 sideView=true;test();
 let stop=7;
 while(clock<stop){
  for(const d of trial)d.step(step,throttle);
  clock+=step;
  if(stop===7&&trial.some(d=>d.hitSpeed))stop=clock+.54
 }
 paused=true;$('pause').textContent='Resume';render(0)
};
$('again').onclick=test;$('drive').onclick=stopTest;
$('pause').onclick=()=>{if(clock>=7){test();return}paused=!paused;$('pause').textContent=paused?'Resume':'Pause'};
document.querySelectorAll('[data-slot]').forEach((el,i)=>el.onclick=()=>select(i));
$('cam').onclick=()=>{
 const p=plans[slot],v=Object.keys(schema.view[1]);
 p.view=v[(v.indexOf(p.view)+1)%v.length];
 live.orbit=live.tilt=0;live.eye=null;live.compile(p);sync();flash(schema.view[1][p.view])
};
$('repair').onclick=()=>{live.compile(plans[slot],true);flash('Repaired')};
$('road').onclick=()=>{live.home(Math.round(live.c.z/128)*128);flash('Back on the road')};
const input=()=>{
 const down=k=>held.has(k)||[...pointer.values()].includes(k);
 return {steer:+down('left')-down('right'),gas:+down('gas')-down('back'),brake:down('brake'),tool:down('tool')}
};
document.querySelectorAll('[data-key]').forEach(el=>{
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);pointer.set(e.pointerId,el.dataset.key);el.classList.add('held')};
 el.onpointercancel=el.onlostpointercapture=el.onpointerup=e=>{pointer.delete(e.pointerId);el.classList.remove('held')}
});
window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{release();then=0});
const keys={ArrowUp:'gas',KeyW:'gas',KeyS:'back',ArrowDown:'back',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'tool',ShiftLeft:'brake'};
window.onkeydown=e=>{
 if(editor.open||trial||e.metaKey||e.ctrlKey||e.altKey)return;
 if(keys[e.code]){e.preventDefault();held.add(keys[e.code])}
 if(e.repeat)return;
 if(e.code==='KeyC')$('cam').click();
 if(e.code==='KeyR')$('repair').click();
 if(e.code==='KeyQ'){e.preventDefault();select(1-slot)}
};
window.onkeyup=e=>held.delete(keys[e.code]);
let drag;
field.onpointerdown=e=>{if(trial)return;field.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,live.orbit,live.tilt]};
field.onpointermove=e=>{if(!drag)return;live.orbit=drag[2]+(e.clientX-drag[0])*.01;live.tilt=clamp(drag[3]+(e.clientY-drag[1])*.006,-.29,1.5)};
field.onlostpointercapture=()=>drag=null;
const icons={rig:'wheel',world:'road',drive:'steering',damage:'damage',sky:'sky',view:'camera'};
let channel='rig',config;
const draft=()=>({...config});
function fill(p){
 config=Object.fromEntries(entries.map(([k])=>[k,p[k]]));
 const car=D.VEHICLES.find(v=>v.id===config.rig);
 $('native').href='../garage/?level=one&car='+(car?.id||'RS74');
 $('native').innerHTML=Dash.svg('mount')+(car?.btn||'CARVE')+' in One Yard ›';
 $('fields').innerHTML=entries.map(([k,[label,values]])=>{
  const v=values[config[k]].split(' · ');
  return '<button data-channel="'+k+'" aria-pressed="'+(k===channel)+'">'+Dash.svg(icons[k])+
   '<small>'+label+'</small><b>'+v.at(-1)+'</b><span>'+(v.length>1?v[0]:'Open Road')+'</span></button>'
 }).join('');
 $('options').setAttribute('aria-label',schema[channel][0]);
 $('options').innerHTML=Object.entries(schema[channel][1]).map(([k,v])=>
  '<button data-value="'+k+'" aria-pressed="'+(config[channel]===k)+'" title="'+v+'">'+v.split(' · ').at(-1)+'</button>').join('')
}
$('fields').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 channel=b.dataset.channel;fill(config);$('fields').querySelector('[aria-pressed=true]').focus({preventScroll:true})
};
$('options').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 config[channel]=b.dataset.value;fill(config);$('options').querySelector('[aria-pressed=true]').focus({preventScroll:true})
};
for(const [name,fn] of [['CARVE',()=>recipes[0]],['Crossover',()=>recipes[1]],['SILT',()=>recipes[2]],['Clone '+(slot?'A':'B'),()=>plans[1-slot]]]){
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>fill(fn());$('presets').append(b)
}
for(const [file,title] of [['Crossing-Lab.html','CARVE · Fleet, driving, suspension and elevation'],['one-yard/play.html','One Yard · Machines, steering, damage and relief'],['silt/index.html','SILT · Basin and sky'],['open-road/pack.py','Extraction script'],['open-road/world.js','Adapter and world code']]){
 const a=document.createElement('a');a.href='https://github.com/hartswf0/make-photo/blob/main/fare-enough/lab/mega-fare-lab/'+file;a.target='_blank';a.rel='noopener';a.textContent=title+' ↗';$('sources').append(a)
}
$('mix').onclick=()=>{
 stopTest();release();fill(plans[slot]);$('letter').textContent=slot?'OR-002':'OR-001';
 $('presets').lastChild.textContent='Clone '+(slot?'A':'B');$('copy').textContent='Copy A/B link';$('load').textContent='Load';
 editor.showModal();editor.scrollTop=0
};
editor.onclose=()=>then=0;
$('apply').onclick=()=>{plans[slot]=draft();editor.close();select(slot)};
$('reset').onclick=()=>{editor.close();live.dispose();live=new Drive(plans[slot],flash);sync();flash('Road restored')};
$('copy').onclick=async()=>{
 const u=new URL(recipeURL());u.searchParams.set(slot?'b':'a',encode(draft()));
 try{await navigator.clipboard.writeText(u.href);$('copy').textContent='Copied'}catch{prompt('Copy A/B link',u.href)}
};
$('save').onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,build:draft(),sources:D.spans},null,2)],{type:'application/json'}));
 a.download='open-road-'+draft().rig+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
};
function paint(d,left,width,dt){
 renderer.setViewport(left,0,width,H);renderer.setScissor(left,0,width,H);
 d.draw(width/H,dt);renderer.render(d.scene,d.camera)
}
function render(dt){
 if(W!==field.clientWidth||H!==field.clientHeight){
  W=field.clientWidth;H=field.clientHeight;renderer.setSize(W,H,false)
 }
 renderer.setScissorTest(!!trial);
 if(trial){
  const half=floor(W/2);
  trial.forEach((d,i)=>{
   d.sideView=sideView;paint(d,half*i,i?W-half:half,dt);
   const km=Math.round(d.hitSpeed*3.6);
   $('pairs').children[i].lastChild.textContent=(km?km+' km/h hit':Math.round(hypot(d.c.vx,d.c.vz)*3.6)+' km/h')+' · '+d.land.changes.size+' blocks'+(d.rig.lost()?' · '+d.rig.lost()+' wheel off':'')
  })
 }else{
  paint(live,0,W,dt);
  const c=live.c,f=live.land.field;
  $('speed').textContent=Math.round(hypot(c.vx,c.vz)*3.6);
  $('distance').textContent=Math.round(hypot(c.x,c.z))+' m · '+live.land.changes.size+' broken';
  $('region').textContent=titles[f.biome(f.zone(c.x,c.z))]
 }
}
const step=1/90;
function tick(now){
 const dt=then?clamp((now-then)/1000,0,.1):0;then=now;
 const active=!editor.open&&!paused&&!document.hidden;
 if(active){
  const cmd=input();acc+=dt*(trial&&trial.some(d=>d.c.z< -17&&d.c.z> -35)?.38:1);
  while(acc>=step){
   if(trial){
    trial.forEach(d=>d.step(step,throttle));clock+=step;
    if(clock>=7){paused=true;$('pause').textContent='Run again';acc=0;break}
   }else live.step(step,cmd);
   acc-=step
  }
 }
 if(active||W!==field.clientWidth||H!==field.clientHeight)render(dt);
 requestAnimationFrame(tick)
}
$('load').onclick=()=>$('recipe').click();
$('recipe').onchange=async e=>{
 try{
  const file=e.target.files[0];if(!file)return;
  if(file.size>65536)throw Error();
  const {version,build}=JSON.parse(await file.text());
  if(version!==1||!entries.every(([k,[,values]])=>typeof build[k]==='string'&&Object.hasOwn(values,build[k])))throw Error();
  fill(build);$('load').textContent='Loaded'
 }catch{$('load').textContent='Invalid'}
 finally{e.target.value=''}
};
sync();
if(query.has('impact'))$('impact').click();else if(query.has('test'))test();
render(0);$('boot').hidden=true;
requestAnimationFrame(tick);
