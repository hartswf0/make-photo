'use strict';
// The shelf compares one operation or artifact per layer. It never loads a game to score it.
const Architecture=(()=>{
 const {builds:db,revision}=LAB_INTERFACES;
 const layers={control:'Controller',ui:'Interface',world:'World',physics:'Physics',rig:'Machines',camera:'Camera',save:'Saves'};
 const keys=Object.keys(layers);
 const states={tested:['Tested','✓'],same:['Same page','='],code:['Shared code','≡'],part:['Partial','~'],diff:['Different','×'],unknown:['Unverified','?']};
 const intersect=(x=[],y=[])=>x.filter(v=>y.includes(v));
 const same=(a,b,k)=>a.code[k]&&a.code[k][1]===b.code[k]?.[1];
 const src=(r,line)=>'https://github.com/hartswf0/'+(r.repo||'make-photo')+'/blob/'+(r.rev||revision)+'/'+r.source+(line?'#L'+line:'');
 const route=(a,b,k='control')=>'#architecture/'+a+'/'+b+'/'+k;
 const launch=id=>records[id].path+(db[id].probe?.query||'');
 const isMedia=r=>['reel','contact','review'].includes(r.family);
 const familyNotes={
  yard:'window.yard exposes a rig list and pick(index). Resolve the rig by name each time.',
  carve:'CARVE keeps driving state inside the page. The car and terrain buttons change it.',
  basin:'window.basin exposes sim, go and stats for the crawler.',
  shift:'Salvage Garden exposes UpBack.step and shift instead of yard.pick.',
  pilot:'The Last Axle has a yard shim for time and drawing. It has no machine list or pick method.',
  wheel:'The Last Wheel uses its own 2D simulation and object state.',
  choir:'Dust Choir reads the rider and desert from local scripts.',
  studio:'Cerebro edits a scene through poses, tools and a timeline.',
  butter:'Head Butter tracks the head and hands at the build table.',
  turn:'The bench reads assembly data and motion for its own mechanism.',
  highway:'Highway selects a rig in the dashboard or by URL.',
  fare:'The car step receives gas, turn and drift values.',
  contact:'The scrubber reads recorded frames.',reel:'The reel selects trial pairs.',review:'The viewer plays recorded trials.'
 };
 function compareLayer(x,y,k){
  const a=db[x],b=db[y],f=a.family,t=f===b.family?f:'',shared=intersect(a.buttons,b.buttons);
  const result=(state,note,fn)=>({state,note,fn});
  const partial=(msg,fn)=>result('part',msg,fn);
  const diff=(msg,fn)=>result('diff',msg,fn);
  const unknown=(msg)=>result('unknown',msg);
  const matched=(name,msg)=>result('code',msg,name);
  if(k==='save'){
   if(!a.key||!b.key)return unknown('No shared save format was verified for both builds. Keep their progress separate.');
   if(a.key!==b.key)return diff('Different storage keys. No migration was tested.');
   return partial(t==='yard'?'Both read the camera pair and cuts from the same key. Editing cuts can affect the other build. This does not transfer the yard.':t==='carve'?'Both read jump distance per world. Vehicle damage and position are separate.':t==='highway'?'Both use a per-rig tuning key. Different rigs can have different presets.':'The project key overlaps. Opening the same saved scene in both builds has not been tested.');
  }
  if(k==='control'&&t==='yard'&&a.probe&&b.probe){
   return result('tested','Both selected the excavator by name, advanced 1/30 s and drew a frame. Steering, touch gestures and gamepads remain local.','pick');
  }
  if(k==='control'&&t==='carve'&&a.probe&&b.probe)return result('tested','The same two button presses changed vehicle and terrain in both builds. Each keeps its own driving state.','cycleVehicle');
  if(a.source===b.source&&k!=='world')return result('same','These are launch options of one page. The startup settings differ, but both use the same implementation.');
  if(k==='control'){
   if(isMedia(a)||isMedia(b))return t==='contact'?partial('Both have a scrubber and playback buttons. Their frame sets differ.'):diff('At least one page is a recording or an index. It cannot receive live driving commands.');
   if(t==='basin')return partial('Both expose basin.go(), sim(dt) and stats(). Only Swarm Attack exposes strike and lure. No control swap was run.');
   if(t==='studio')return partial('Both have rig and pose tools. Their scene and project settings differ.');
   if(t==='fare')return partial('Both vehicle steps take gas, turn and drift. A shared input adapter would still need to supply each scene’s obstacles.','step');
   if(t==='choir'||t==='turn')return partial('Some actions look alike. The event handlers live in different scripts and no shared input entry was verified.');
   if([f,b.family].includes('carve')&&[f,b.family].includes('yard'))return diff('Driving gestures overlap. CARVE cycles vehicles through page buttons. Up Back selects a named rig from yard.machines. A translator is needed.');
   return diff(familyNotes[f]+' '+familyNotes[b.family]);
  }
  if(k==='ui'){
   const text=shared.length+' button IDs in common. '+(shared.length?'Examples include '+shared.slice(0,4).join(', ')+'. ':'');
   if(t==='carve')return partial('Both accept btn-car and btn-world. The surrounding panels belong to each page.');
   if(t==='yard'&&[x,y].some(id=>['one','forge'].includes(id)))return partial(text+'One Yard adds a mode dock and thumb stick. Older buttons can remain hidden.');
   if(shared.length>=2&&t)return partial(text+'Matching IDs alone do not establish interchangeable panels.');
   return diff('Separate panels. '+(shared.length?text:'')+'No shared mount point was identified.');
  }
  if(k==='world'){
   if(a.source===b.source)return result('same',t==='studio'?'One scene editor loads different sets from the query string.':'These launch routes share the world code in one page. A route can change the starting location.');
   if(isMedia(a)||isMedia(b))return unknown('A recording can show a place without providing its terrain or objects.');
   if(t==='choir')return matched(null,'Both import the same world.js, beast.js and tracks.js files. The journey and battle run different loops.');
   if(same(a,b,'queryGround'))return matched('queryGround','The terrain sampler matches. Shared destinations include '+intersect(a.places,b.places).join(', ')+'. '+(a.places.length!==b.places.length?'Baja is missing from the original.':'Terrain edits stay local.'));
   for(const key of ['ground','height'])if(same(a,b,key))return matched(key,'The '+key+'(x,z) helper matches exactly. It reads local terrain. Map contents, coordinates and object placement still need checking.');
   if(t==='yard')return partial('Both sample ground(x,z). Bounds or bridge surfaces differ. Check the grid and origin before moving objects.','ground');
   if(t==='turn')return partial('Both display LDraw assemblies. The surrounding stages and physical constraints belong to separate benches.');
   return diff('These pages own their scenes. Atlas lists no mountable region for either page.');
  }
  if(k==='physics'){
   if(isMedia(a)||isMedia(b))return unknown('Recorded outcomes cannot be used to establish a shared solver.');
   if(same(a,b,'simulate'))return matched('simulate','The simulate(dt) function matches. Its inputs, machine definitions and callers can still change the result.');
   if(t==='carve')return same(a,b,'stepRide')?partial('The ride step matches, but the main stepPhysics function differs. Recheck the impact before comparing damage.','stepRide'):diff('The two stepPhysics functions differ. Do not transfer tuning values without another run.','stepPhysics');
   if(t==='yard')return a.hz===b.hz?partial('Both advance at '+a.hz+' Hz. The simulation code differs, so matching time steps do not guarantee matching collisions.','simulate'):diff('One uses 90 Hz and the other uses 240 Hz. Pass elapsed seconds instead of copying frame counts.','simulate');
   if(t==='fare')return partial('The vehicle step has the same parameters, with different implementations.','step');
   if(t==='basin')return partial('Both expose basin.sim. The attack adds a separate combat update.','simulate');
   if(t==='turn')return diff('Playback and load data are specific to the assembly. A common brick model does not supply a common solver.');
   return diff('No common physics step was identified. Keep the simulation in its original runtime.');
  }
  if(k==='rig'){
   const names=intersect(a.rigs,b.rigs);
   if(names.length)return partial('Shared IDs include '+names.join(', ')+'. '+(t==='yard'?'Select by name. Slot 4 can mean a press or a Denali.':'Damage stays with the vehicle in its original page.'));
   if(t==='basin')return partial('Both expose the rover and kit. Combat adds separate state.');
   if(t==='choir')return matched(null,'Both load the same beast.js. World state stays with each page.');
   if(t==='turn')return partial('Both use LDraw parts. A common part name does not specify the joints or feed path.');
   if(isMedia(a)||isMedia(b))return unknown('One or both builds show the machine in a recording.');
   return diff('No common machine registry was verified. Moving a model would also require its joints and physical parameters.');
  }
  if(isMedia(a)||isMedia(b))return unknown('Recorded viewpoints cannot accept a live camera rig.');
  for(const name of ['moveCam','stepCamera','cameraStep'])if(same(a,b,name))return matched(name,'The camera update matches exactly. It still reads its own scene, target and controls.');
  if(t==='yard'&&a.key==='cerebro.upback.4'&&a.key===b.key)return partial('Both read a dolly pair and camera cuts. Their moveCam functions differ.','moveCam');
  if(t==='studio')return partial('Both use pose and dolly tools. Validate the target IDs before reusing a shot.');
  if(t==='turn')return partial('Orbit controls recur, with a separate camera and framing per assembly.');
  return diff('The camera is bound to its own scene. No interchangeable camera interface was verified.',t==='yard'?'moveCam':t==='carve'?'stepCamera':t==='fare'?'updateEye':null);
 }
 const tag=s=>'<span class="grade '+s+'">'+states[s][0]+'</span>';
 const smallLink=(u,t)=>link(u,t,'arch-link');
 function sourceLink(id,k,letter,fn){
  const r=db[id],line=k==='save'?r.keyLine:r.code[fn]?.[0]||(k==='physics'?r.tickLine:null)||r.apiLine;
  return smallLink(src(r,line),'Source '+letter+(line?' · L'+line:'')+' ↗');
 }
 function tile(id,letter){
  const r=db[id],entries=shotOrder.map(i=>[i,title(i)+' · '+records[i].group]);
  return '<section><div class="stamp">'+letter+' / '+esc(records[id].group)+'</div><label class="version-choice">'+esc(title(id))+'<select data-arch="'+letter+'" aria-label="Build '+letter+'">'+options(entries,id)+'</select></label>'+Snapshots.frame(shot(id),letter==='A'?0:1)+Dash.badge(id)+'</section>';
 }
 function details(x,y,k,e){
  const a=db[x],b=db[y];
  const proof=k==='control'&&e.state==='tested';
  const detail=r=>k==='save'?r.key:k==='control'&&proof?(r.probe.echo?(r.probe.query||'Default')+' → '+r.probe.echo.join(' / '):r.probe.before.join(' / ')+' → '+r.probe.after.join(' / ')):k==='physics'&&r.hz?r.hz+' Hz':e.fn&&r.code[e.fn]?e.fn+'() · '+r.code[e.fn][1].slice(0,8):null;
  const refs=[x,y].map((id,i)=>'<div>'+(detail(db[id])?'<code>'+esc(detail(db[id]))+'</code>':'')+sourceLink(id,k,i?'B':'A',e.fn)+'</div>').join('');
  const extra=e.state==='code'&&a.family==='choir'?smallLink(src({...a,source:'fare-enough/lab/mega-fare-lab/dust-choir/'+(k==='world'?'world.js':'beast.js')}),'Shared module ↗'):'';
  return '<section class="evidence"><div class="row"><h3>'+layers[k]+'</h3>'+tag(e.state)+'</div><p>'+esc(e.note)+'</p><div class="evidence-links">'+refs+'</div>'+extra+
   (proof?'<div class="trials">'+[x,y].map((id,i)=>btn('data-trial="'+id+'"','Try '+(i?'B':'A')+' · '+(a.family==='yard'?'Digger':'Car + world'),'solid')).join('')+'</div>':'')+'</section>';
 }
 function matrix(a,b,k){
  const rows=shotOrder.filter(i=>i!==a).map(id=>({id,d:keys.map(key=>compareLayer(a,id,key).state)}));
  const rank=Object.keys(states),n=keys.indexOf(k);
  rows.sort((u,v)=>rank.indexOf(u.d[n])-rank.indexOf(v.d[n]));
  const labels=['Input','UI','Map','Sim','Rig','Cam','Save'];
  return '<details class="all-builds" id="all-builds"><summary>Compare A with all '+rows.length+' others</summary><p>Choose a column to sort. Tap a build to put it in B.</p><div class="key">'+rank.map(s=>'<span><b class="mark '+s+'">'+states[s][1]+'</b> '+states[s][0]+'</span>').join('')+'</div>'+
   '<div class="matrix-head"><strong>'+esc(title(a))+'</strong>'+keys.map((key,i)=>'<button aria-label="Sort by '+layers[key]+'" aria-pressed="'+(k===key)+'" data-sort="'+key+'">'+labels[i]+'</button>').join('')+'</div>'+
   rows.map(({id,d})=>'<a class="matrix-row" '+(b===id?'aria-current="true"':'')+' href="'+route(a,id,k)+'"><strong>'+esc(title(id))+'</strong>'+d.map((s,i)=>'<b class="mark '+s+'" aria-label="'+layers[keys[i]]+' · '+states[s][0]+'" title="'+layers[keys[i]]+' · '+states[s][0]+'">'+states[s][1]+'</b>').join('')+'</a>').join('')+'</details>';
 }
 function shelf(){
  const ref=(p,t)=>smallLink('https://github.com/hartswf0/make-photo/blob/'+revision+'/'+p,t+' ↗');
  const tested=family=>Object.values(db).filter(r=>r.family===family&&r.probe);
  const yards=tested('yard');
  return '<details class="standard" id="standard"><summary>Jerrycan and the lab standard</summary>'+
   '<h3>One command, several controllers</h3><p>On '+yards.length+' routes across '+new Set(yards.map(r=>r.source)).size+' pages, the same command selects an excavator. Find <code>dig</code> in <code>yard.machines</code>, then call <code>yard.pick(index)</code>. A shared controller could send the rig name and elapsed seconds. Each build would keep its own physics clock and controls.</p>'+
   '<p>'+tested('carve').length+' CARVE driving builds accept the same two button clicks. SILT has its own <code>basin</code> interface. The Last Axle exposes <code>yard</code> but lacks <code>pick</code>.</p>'+
   '<h3>A common world needs more</h3><p>Atlas owns the player, camera and clock. A <code>ground@1</code> region receives the host’s ground sampler and returns a root, an update function and a way to dispose of it. None of these 51 lab routes is registered there.</p>'+
   '<p>The Atlas shelf lists Ethiopia Highlands on <code>terrain@1</code> and City, Grand Teton and Mars on <code>ground@1</code>. Walland has a separate package outside the shelf. The root Up Back level lists its adapter as planned.</p>'+
   '<div class="actions">'+ref('atlas/JERRYCAN.md','Jerrycan')+ref('atlas/cans.json','Shelf')+ref('atlas/regions.js','Runtime')+ref('cans/rocky-top-up-back/can.json','Walland')+ref('up-back/can.json','Root Up Back')+'</div>'+
   '<h3>How to read the evidence</h3><p>Tested means the named action passed in a local browser. Shared code means one named function matched byte for byte or both pages import the same file. Partial means a shared piece needs more work. Different means the observed interfaces differ. Unverified means there is insufficient evidence.</p>'+
   '<p>The local tests paused animation and omitted gamepad input. They checked one command and a short step, without testing saved games, audio or full playthroughs. Source links point to the audited revisions. Short codes are SHA-256 prefixes for the compared functions.</p>'+
   btn('data-manifest','Download interface data','outline')+'</details>';
 }
 // Only link compiled parts that have an adapter in Open Road.
 function workshop(a,b){
  const choices={
   cross:['CARVE + One Yard damage','RS74.road.carve.dent.clear.yard'],
   one:['Switchback + CARVE drift','runner.road.carve.dent.silt.yard'],
   silt:['Drive CARVE in SILT','PICKUP.silt.carve.dent.silt.CHASE']
  };
  const [label,plan]=choices[b]||choices[a]||choices.cross;
  const host=[b,a].find(id=>Dash.mounts.includes(id));
  return '<div class="road-links">'+(host?link('garage/?level='+host,'Fit CARVE · '+Dash.spec(host).tag,'gold'):link('#dash/mount','CARVE swaps','gold'))+
   link('#dash','Dashboard','arch-link')+
   link('open-road/?test&angle=side&b='+plan,label+' →','arch-link')+'</div>';
 }
 let currentLayer='control';
 function render(a,b,layer){
  currentLayer=keys.includes(layer)?layer:'control';
  const results=Object.fromEntries(keys.map(k=>[k,compareLayer(a,b,k)]));
  const both=[a,b],cards=both.map((id,i)=>tile(id,i?'B':'A')).join('');
  const menu=keys.map(k=>'<button class="layer" data-layer="'+k+'" aria-pressed="'+(k===currentLayer)+'"><span>'+esc(db[a].layer[k]||'Unknown')+'</span><strong>'+layers[k]+tag(results[k].state)+'</strong><span>'+esc(db[b].layer[k]||'Unknown')+'</span></button>').join('');
  const cases=[['country','one','Thumb controls'],['v2','mountain','Salvage & shore'],['jump','shock','CARVE physics','physics'],['cross','country','Driving controls'],['river','ldraw','River ground','world'],['silt','swarm','SILT cameras','camera'],['v2','pilot','Two yard APIs']];
  return '<div class="architecture"><div class="arch-title"><h1>Architecture</h1>'+btn('id="copy"','Copy link','outline')+'</div>'+
   '<div class="arch-nav">'+link('#compare/'+a+'/'+b,'Screenshots')+link(route(b,a,currentLayer),'Swap A / B')+btn('data-matrix','All builds')+'</div>'+
   workshop(a,b)+'<div class="arch-pair">'+cards+'</div><div class="arch-help">Tap a layer for evidence.'+btn('data-standard','Jerrycan guide ↓')+'</div><div class="layers">'+menu+'</div>'+
   '<div id="detail">'+details(a,b,currentLayer,results[currentLayer])+'</div>'+
   '<div id="matrix">'+matrix(a,b,currentLayer)+'</div>'+shelf()+
   section('Compare another pair')+actions(cases.map(([x,y,t,k])=>link(route(x,y,k),t,'pill')).join(''))+'</div>';
 }
 function tryCommand(id){
  const r=db[id];
  if(!r?.probe)return;
  const modal=document.createElement('dialog');
  modal.className='arch-run';
  modal.setAttribute('aria-label',title(id));
  modal.innerHTML='<form method="dialog"><b>'+esc(title(id))+'</b><button>Close ×</button></form><div role="status">Loading '+(r.family==='yard'?'the excavator':'the drive')+'…</div><iframe allowfullscreen title="'+esc(title(id))+'"></iframe>';
  document.body.append(modal);
  const frame=modal.querySelector('iframe'),status=modal.querySelector('[role=status]');
  let timer,done=false;
  const finish=t=>{clearTimeout(timer);status.textContent=t;done=true};
  const stop=()=>modal.close();
  window.addEventListener('hashchange',stop);
  modal.onclose=()=>{window.removeEventListener('hashchange',stop);clearTimeout(timer);modal.remove()};
  const start=Date.now();
  function attempt(){
   if(!modal.open||done)return;
   if(Date.now()-start>45000)return finish('The interface did not load. Try the native controls.');
   try{
    const doc=frame.contentDocument;
    if(r.family==='yard'){
     const y=frame.contentWindow.yard;
     if(typeof y?.pick==='function'&&Array.isArray(y.machines)){
      const index=y.machines.findIndex(m=>m.name==='dig');
      if(index<0)return finish('This route has no digger.');
      y.pick(index);
      return finish('Sent dig to yard.pick('+index+'). Use the controls below.');
     }
    }else{
     const car=doc.getElementById('btn-car'),world=doc.getElementById('btn-world');
     if(car&&world){
      doc.getElementById('studio')?.click();
      const old=[car.textContent,world.textContent];
      car.click();world.click();
      return finish(old[0]!==car.textContent&&old[1]!==world.textContent?old.join(' / ')+' → '+car.textContent+' / '+world.textContent:'Preset unchanged. Use the native controls.');
     }
    }
   }catch{return finish('This build did not accept the control.')}
   timer=setTimeout(attempt,200);
  }
  frame.onload=attempt;
  frame.src=url(launch(id));modal.showModal();
 }
 function focusLayer(k,all){
  const [a,b]=currentPair;
  currentLayer=k;
  const hash=route(a,b,k);
  history.replaceState(null,'',hash);lastHash=hash;
  for(const el of main.querySelectorAll('[data-layer]'))el.setAttribute('aria-pressed',el.dataset.layer===k);
  main.querySelector('.arch-nav a:nth-child(2)').href=route(b,a,k);
  $('detail').innerHTML=details(a,b,k,compareLayer(a,b,k));
  $('matrix').innerHTML=matrix(a,b,k);
  $('all-builds').open=all;
  (all?$('matrix'):$('detail')).scrollIntoView({block:all?'start':'nearest'});
 }
 function events(e){
  if(lastView!=='architecture')return;
  const el=e.target.closest('button');
  if(!el)return;
  const d=el.dataset;
  if(d.layer)focusLayer(d.layer,false);
  if(d.sort)focusLayer(d.sort,true);
  if('standard' in d){$('standard').open=true;$('standard').scrollIntoView()}
  if('matrix' in d){$('all-builds').open=true;$('matrix').scrollIntoView()}
  if(d.trial)tryCommand(d.trial);
  if('manifest' in d){
   const a=document.createElement('a');
   a.download='mega-fare-interfaces.json';
   a.href=URL.createObjectURL(new Blob([JSON.stringify(LAB_INTERFACES,null,2)],{type:'application/json'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
 }
 function change(el){
  if(!el.dataset.arch)return;
  const [a,b]=currentPair;
  if(el.value===a||el.value===b)location.hash=route(b,a,currentLayer);
  else location.hash=el.dataset.arch==='A'?route(el.value,b,currentLayer):route(a,el.value,currentLayer);
 }
 return {render,events,change,compareLayer};
})();
