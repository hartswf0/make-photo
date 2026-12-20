import {parse,allowed,cases,machine,duration,hz,warm,period,evaluate} from './physics.mjs';
import {breed} from './breed.mjs';
import {arena,cad} from './render.mjs';
const $=id=>document.getElementById(id),html=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const all=await (await fetch('./campaign.json')).json(),find=id=>all.find(q=>q.id===id);
const label={gates:'Twin gates',shuttle:'Drawer',wheel:'Rotor'},selected=[find('S1'),find('L285')],map=[0,1];
let turn=1;let rigs=[],playing=false,overview=false,rate=1,previous=0,ticks=0,serial=0,session=[];
const load=$('load'),play=$('play'),notice=$('notice');
load.replaceChildren(...cases.map((c,i)=>new Option(c.title+' · '+c.d+' mm',i)));load.value='3';
const view=arena($('canvas'));
cad($('cad'),$('cadSelect'),(url,error)=>{$('glb').href=url;if(error)$('cadinfo').textContent='Model preview unavailable. Use the GLB download.'});
function score(r){return r.traces.filter(x=>x.status==='single').length}
const first=['L285','L116','L031','D6','W8','S1','S2','S3','S4','S5','S6','G8','W5'];
function fill(i){
 const q=selected[i],s=$('s'+i);
 s.replaceChildren(...[...new Set([q,...session,...first.map(find),...all])].map(a=>new Option(a.id+' · '+label[a.spec.kind],a.id)));
 s.value=q.id;s.onchange=()=>{selected[i]=[...all,...session].find(u=>u.id===s.value);reset()};
 $('meta'+i).textContent=(i?'B':'A')+' / Gen '+q.gen+' · '+score(q)+'/5 clean';
}
function prompt(i){
 const q=selected[i];
 return '<article class="paper"><div class=line><h3>'+q.id+' · '+label[q.spec.kind]+'</h3><span class="micro family">'+(q.parent?'From '+q.parent+(q.donor?' + '+q.donor:''):'Seed')+'</span></div><p class=faint>'+html(q.reason)+'</p><label for=p'+i+'>Task prompt</label><textarea rows=7 id=p'+i+'>'+html(q.P)+'</textarea><label for=m'+i+'>Mutation prompt</label><textarea rows=4 id=m'+i+'>'+html(q.M)+'</textarea><div class=line><button class=dark id=test'+i+'>Test edit</button><button id=copy'+i+'>Copy prompts</button></div><span class=stamp id=msg'+i+'></span><div class=stamp id=events'+i+'></div></article>'
}
function freeze(){playing=false;play.textContent=(rigs[0]?.time>=duration?'Replay':'Run both')+' ▶'}
function start(){if(rigs[0].time>=duration)reset(true);previous=performance.now();playing=true;play.textContent='Pause Ⅱ'}
function update(){
 let m=rigs[0],done=m.time>=duration;
 if(done)freeze();
 $('next').disabled=!done||busy;
 $('next').textContent=done?'Next turn · '+(turn+1):'Turn '+turn;
 $('meter').style.width=100*m.time/duration+'%';$('clock').textContent=m.time.toFixed(2)+' / '+duration.toFixed(2)+' s';
 rigs.forEach((a,i)=>{
  const q=a.result(),details=q.events.map(e=>e.t.toFixed(3)+'s '+e.event+(e.ball===undefined?'':' #'+(e.ball+1))).join(' · ');
  let state=done?q.status:(q.events.find(e=>e.event==='pinch')?'pinch':a.time<warm?'settling':a.time<warm+period?'driving':'checking');
  if(q.exits>1)state='double';
  $('o'+i).innerHTML='<b class="'+(state==='single'?'ok':['pinch','double','no exit','blocked','leak'].includes(state)?'bad':'')+'">'+q.exits+' out · '+state+'</b><small>Peak '+q.peak.toFixed(2)+' mm'+(q.events.length?' · '+q.events.at(-1).t.toFixed(3)+' s':'')+'</small>';
  $('events'+i).textContent=details||'No crossing recorded.';
 });
 view.draw()
}
function advance(n){
 for(let t=0;t<n&&rigs[0].time<duration;t++)for(let m of rigs)m.step();
 update()
}
function reset(zero=false){
 freeze();turn=1;ticks=0;notice.textContent='';
 rigs.forEach(m=>m.free());rigs=selected.map(q=>machine(q.spec,cases[+load.value]));
 map.forEach(fill);$('editors').innerHTML=map.map(prompt).join('');
 map.forEach(i=>{
  $('test'+i).onclick=()=>test(i);
  $('copy'+i).onclick=async()=>{let t=$('p'+i).value+'\n\n'+$('m'+i).value;try{await navigator.clipboard.writeText(t);$('msg'+i).textContent='Copied.'}catch{$('p'+i).select();$('msg'+i).textContent='Select and copy each prompt.'}}
 });
 view.mount(rigs.map((m,i)=>({m,spec:selected[i].spec})));$('tip').textContent='Drag to orbit · '+cases[+load.value].n+' balls per rig';
 if(!zero&&load.value!=='8')advance(Math.round(.58*hz));else update();
 freeze()
}
function loop(t){
 requestAnimationFrame(loop);
 if(!playing)return;
 ticks+=Math.max(0,Math.min(65,t-previous))*rate*hz/1000;previous=t;
 const n=Math.min(load.value==='8'?8:20,Math.floor(ticks));ticks-=n;if(n)advance(n)
}
$('next').onclick=()=>{
 if(!rigs.every(m=>m.time>=duration))return;
 turn++;ticks=0;rigs.forEach(m=>m.continueCycle());update();start();
 notice.textContent='Simulation only. Balls stay in place between turns. Physical controllers stop on a fault.'
};
play.onclick=()=>playing?freeze():start();$('restart').onclick=()=>reset(true);
$('step').onclick=()=>{freeze();if(rigs[0].time>=duration)reset(true);advance(18)};
$('speed').onclick=()=>{rate=rate===1?.25:rate===.25?.5:1;$('speed').textContent=rate+'× speed'};
$('zoom').onclick=()=>{overview=!overview;view.zoom(overview);$('zoom').textContent=overview?'See meter':'Zoom out'};
load.onchange=()=>{if(load.value==='8'&&!overview)$('zoom').click();reset(true)};
function replay(a,b,c){
 selected.splice(0,2,find(a),find(b));load.value=String(c);if(c===1||c===2){if(!overview)$('zoom').click()}else if(overview)$('zoom').click();reset(true);$('s0').scrollIntoView({block:'center'});start()
}
$('steady').onclick=()=>replay('L285','L264',3);
$('fail').onclick=()=>replay('W5','L285',3);
$('pair').onclick=()=>replay('G8','S1',1);$('pair2').onclick=()=>replay('G8','S1',2);
function rows(){
 const data=all.filter(q=>!$('filter').value||q.spec.kind===$('filter').value).sort((a,b)=>b.score-a.score);
 $('board').innerHTML=data.map(q=>'<tr><td>'+q.id+'</td><td>'+label[q.spec.kind]+'</td><td>'+score(q)+'</td><td>'+q.score.toFixed(2)+'</td><td>'+(q.hold?score(q.hold)+'/3':'·')+'</td><td>'+(q.bulk?.status||'·')+'</td><td><button data-i=0 data-id='+q.id+'>A</button> <button data-i=1 data-id='+q.id+'>B</button></td></tr>').join('')
}
$('filter').onchange=rows;
$('board').onclick=e=>{let {i,id}=e.target.dataset;if(!id)return;selected[i]=find(id);reset();$('s0').scrollIntoView({block:'center'})};
$('report').textContent=all.filter(q=>score(q)===5).length+' cleared every training load. L285 led training and delivered one ball in a 300-ball simulation. It pinched on the high-grip holdout. A dot means untested.';
let busy=false;
async function scoreNew(q,i){
 if(busy)return;busy=true;freeze();
 const controls=[...document.querySelectorAll('button,select,textarea')];controls.forEach(b=>b.disabled=true);
 notice.textContent='Testing five loads…';$('msg'+i).textContent=notice.textContent;
 await new Promise(r=>setTimeout(r,50));
 try{
  q.id='T'+(++serial);q.spec=parse(q.P);
  Object.assign(q,await evaluate(q.spec));session.unshift(q);selected[i]=q;reset(true);start();$('s0').scrollIntoView({block:'center'});
  notice.textContent=q.id+' passed '+score(q)+' of 5 training loads. '+q.reason
 }catch(e){$('msg'+i).textContent=notice.textContent=e.message}
 finally{busy=false;controls.forEach(b=>b.disabled=false);$('next').disabled=true}
}
function test(i){return scoreNew({P:$('p'+i).value,M:$('m'+i).value,parent:selected[i].id,reason:'Manual edit',gen:selected[i].gen+1},i)}
$('breed').onclick=()=>{
 for(let i of map)if($('p'+i).value!==selected[i].P||$('m'+i).value!==selected[i].M){notice.textContent='Test your edited prompt before crossing.';return}
 try{
  let [a,b]=[...selected].sort((a,b)=>b.score-a.score);
  const q=breed(a,b,Math.random,new Set([...selected,...session].map(x=>JSON.stringify(x.spec))));
  q.gen=Math.max(a.gen,b.gen)+1;selected[0]=a;scoreNew(q,1)
 }catch(e){notice.textContent=e.message}
};
$('export').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({case:cases[+load.value],turn,seconds:rigs[0].time,selected,live:rigs.map(q=>q.result()),session},null,2)],{type:'application/json'}));a.download='One-Turn.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
rows();reset();requestAnimationFrame(loop);
