'use strict';
const by=id=>document.getElementById(id),frame=by('level'),panel=by('panel'),params=new URLSearchParams(location.search);
const level=Dash.mounts.includes(params.get('level'))?params.get('level'):'one',host=Dash.spec(level);
const cars=[...COLLECTION.cars,['stock','47','Switchback pickup']];
let choice=Math.max(0,cars.findIndex(row=>row[0]===params.get('car'))),fitted=choice,fleet,budget,ready=false;
const symbols=['hand','head','press','garage','coop','damage'];
const text=(id,t)=>{if(by(id).textContent!==t)by(id).textContent=t};
function route(id=level,car=cars[fitted][0]){
 const url=new URL('garage/',document.baseURI);
 url.search=new URLSearchParams({level:id,car});
 if(budget?.fast)url.searchParams.set('fast','1');
 return url.href
}
function state(){
 document.title=host.model+' · '+cars[fitted][1]+' · Motor Pool';
 history.replaceState(null,'',route());
 by('bay').innerHTML=Dash.svg('wrench')+cars[fitted][1];
 by('lamps').innerHTML=Dash.lamps(level,symbols);
 by('fast').setAttribute('aria-pressed',String(budget.fast));
 text('fast',budget.fast?'Fast · On':'Fast · Off');
 by('fix').disabled=cars[fitted][0]==='stock';
 update()
}
function update(){
 if(!ready)return;
 const m=fleet.metrics,need=m.crush.length||m.wheels;
 const lamp=by('lamps').lastElementChild;
 lamp.classList.toggle('alarm',!!need);
 by('lamps').setAttribute('aria-label',need?'Equipment and controls. Damage detected. Repair in garage.':'Equipment and controls');
 lamp.title=need?'Damage · Repair in garage':'Vehicle damage';
 if(panel.open){
  text('condition',!fleet.rig?'Original pickup':need?m.crush.join(' / ').toUpperCase()+(m.glass?' · Glass':'')+(m.wheels?' · '+m.wheels+(m.wheels===1?' wheel off':' wheels off'):''):'No CARVE damage');
  text('fps',budget.fps?budget.fps+' FPS':'');
 }
}
function preview(){
 const [id,name,model]=cars[choice];
 by('photo').src=id==='stock'?'screens/one.webp':'plates/car'+choice+'.webp';
 by('photo').alt=model;text('brand',(id==='stock'?'Up Back':'CARVE')+' / '+name);
 text('carName',model);text('fit',choice===fitted?'Drive':'Fit '+name);
}
function systems(){
 by('features').innerHTML=Dash.keys.map(k=>{
  const active=host.lights.includes(k);
  return '<button data-find="'+k+'" class="'+(active?'on':'')+'">'+Dash.lamps(level,[k])+Dash.name(k)+'<small>'+(active?'Equipped':'Unlisted')+' · Find ›</small></button>'
 }).join('');
}
let filter='mount';
function list(){
 by('filter').innerHTML=['all',...Dash.keys].map(k=>'<button aria-pressed="'+(k===filter)+'" data-filter="'+k+'">'+(k==='all'?'All '+ids.length:Dash.svg(k)+Dash.name(k))+'</button>').join('');
 const order=[...Dash.mounts,...ids.filter(id=>!Dash.mounts.includes(id))];
 by('results').innerHTML=order.filter(id=>filter==='all'||Dash.spec(id).lights.includes(filter)).map(id=>{
  const s=Dash.spec(id);
  let target=s.mount?route(id):records[id].path;
  return '<div class="regrow">'+Dash.plate(id)+'<div class="info"><small>'+s.make+'</small>'+s.model+'<span class="lamp-set">'+Dash.lamps(id,s.lights)+'</span></div><a href="'+target+'">'+(s.mount?'Fit '+cars[fitted][1]:'Open')+' ›</a></div>'
 }).join('')
}
function tab(k){
 for(const el of document.querySelectorAll('[data-tab]')){
  const sel=el.dataset.tab===k;
  el.setAttribute('aria-pressed',String(sel));by(el.dataset.tab).hidden=!sel
 }
 if(k==='cars'){choice=fitted;preview();update()}
 if(k==='systems')systems();
 if(k==='worlds')list();
 if(!panel.open)panel.showModal();
 update();
 panel.scrollTop=0
}
function close(){
 panel.close()
}
by('plate').innerHTML=by('tag').innerHTML=Dash.plate(level);
text('model',host.model);text('make',host.make+' / '+host.code);
by('outline').innerHTML=Dash.svg('wheel');text('status',host.model+' / '+cars[choice][1]);
by('plate').onclick=()=>{filter='mount';tab('worlds')};
by('lamps').onclick=()=>tab('systems');
by('bay').onclick=()=>tab('cars');
by('back').onclick=close;
panel.addEventListener('close',()=>frame.contentWindow.focus());
panel.onclick=e=>{
 const d=e.target.closest('button')?.dataset;
 if(!d)return;
 if(d.tab)tab(d.tab);
 if(d.find){filter=d.find;tab('worlds')}
 if(d.filter){filter=d.filter;list()}
};
by('left').onclick=()=>{choice=(choice+cars.length-1)%cars.length;preview()};
by('right').onclick=()=>{choice=(choice+1)%cars.length;preview()};
by('fit').onclick=()=>{
 if(!ready)return;
 try{
  fleet.fit(cars[choice][0]);fitted=choice;state();close()
 }catch(e){text('condition',e.message)}
};
by('fix').onclick=()=>{fleet.repair();update();close()};
by('fast').onclick=()=>{budget.set(!budget.fast);state()};
by('share').onclick=async()=>{
 const url=route(level,cars[choice][0]);
 try{await navigator.clipboard.writeText(url);text('share','Copied');setTimeout(()=>text('share','Copy link'),1800)}
 catch{prompt('Copy this drive',url)}
};
const target=new URL(records[level].path,document.baseURI);
target.searchParams.set('rig','runner');
if(level==='mountain')target.searchParams.set('yard','1');
by('fallback').href=by('original').href=target.href;
function attach(){
 if(ready)return;
 const w=frame.contentWindow;
 // Some original levels unpack their studios asynchronously after load.
 if(!w?.yard){setTimeout(attach,100);return}
 try{
  fleet=installFleet(w,host);fleet.fit(cars[fitted][0]);
  budget=driveBudget(w.yard);if(params.get('fast')==='1')budget.set(true);
  ready=true;state();by('loading').hidden=true;
  frame.contentWindow.focus();setInterval(update,280);
  if(params.has('index')){filter='all';tab('worlds')}
 }catch(e){
  console.error(e);text('status','Car install failed');by('fallback').hidden=false
 }
}
frame.onload=attach;frame.src=target.href;
setTimeout(()=>{if(!ready)by('fallback').hidden=false},12000)
