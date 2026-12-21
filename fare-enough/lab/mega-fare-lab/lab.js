'use strict';
const root=document.body.dataset.archive?'../':'',archive=!!root;
const $=id=>document.getElementById(id), main=$('main');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const url=s=>/^https:|^#/.test(s)?s:root+s;
const link=(u,t,c='')=>'<a class="'+c+'" href="'+esc(url(u))+'">'+esc(t)+'</a>';
const btn=(attr,t,c='')=>'<button class="'+c+'" '+attr+'>'+esc(t)+'</button>';
const dir=t=>'#directory/'+encodeURIComponent(t);
const docBase='https://github.com/hartswf0/make-photo/blob/main/fare-enough/lab/mega-fare-lab/';
const source=p=>docBase+p+(p.endsWith('/')?'index.html':'');
const still=p=>p.startsWith('@')?'up-back-versions/frames/'+p.slice(1)+'.webp':p.includes('/')||p.includes('.')?p:'plates/'+p+'.webp';
const picture=(p,alt='',eager=false)=>'<img '+(eager?'fetchpriority="high"':'loading="lazy"')+' decoding="async" src="'+url(still(p))+'" alt="'+esc(alt)+'">';
const meta=s=>'<div class="stamp">'+esc(s)+'</div>';
const actions=s=>'<div class="actions">'+s+'</div>';
const heading=(tag,h,desc='',options='')=>'<div class="title"><div>'+meta(tag)+'<h1>'+esc(h)+'</h1>'+(desc?'<p>'+esc(desc)+'</p>':'')+'</div>'+options+'</div>';
const section=(h,controls='')=>'<div class="section"><div class="row"><h2>'+esc(h)+'</h2>'+controls+'</div></div>';
const title=id=>records[id].title;
let first=null,lastView='',query='',category='';
function pick(id){return btn('data-pick="'+id+'" aria-pressed="'+(first===id)+'" aria-label="Compare '+esc(title(id))+'"',id===first?'Remove A':first?'Choose B':'+ Compare')}
function card(id){
 const r=records[id];
 return '<article class="card"><a class="poster" aria-label="Open '+esc(r.title)+'" href="'+esc(url(r.path))+'">'+picture(r.img,r.title+' screenshot')+'</a>'+meta(r.group)+'<h3>'+link(r.path,r.title)+'</h3><p>'+esc(r.summary)+'</p><div class="row">'+link(r.path,r.kind,'arrow')+pick(id)+'</div></article>';
}
const grid=(list,four=false)=>'<div class="grid'+(four?' four':'')+'">'+list.map(card).join('')+'</div>';
function trail(id,i){
 const r=records[id];return '<div class="trail"><a href="'+esc(url(r.path))+'" aria-label="Open '+esc(r.title)+'">'+picture(r.img,r.title+' screenshot')+'</a><article>'+meta(String(i+1).padStart(2,'0')+' / '+r.group)+'<h3>'+link(r.path,r.title)+'</h3><p>'+esc(r.summary)+'</p></article>'+actions(link(r.path,r.kind,'arrow')+pick(id))+'</div>'
}
const film=(u,t)=>btn('data-film="'+u+'"','Watch film','play');
function hero(isArchive){
 const side=(id,tag,txt,href)=>'<a class="scene side" href="'+url(href)+'">'+picture(records[id].img,'',true)+'<span class="tag">'+tag+'</span>'+txt+'<b>→</b></a>';
 return '<div class="cover"><section class="scene big">'+picture('crossing.jpg','A black pickup rolls through a tire wall in Baja.',true)+'<span class="tag">'+(isArchive?'Archive / 06 studies':'Driving / Collision')+'</span><div class="caption"><h1>CARVE</h1><p>'+(isArchive?'From the coast to the tire wall.':'Six vehicles. Six landscapes. One wall.')+'</p>'+actions(link('Crossing-Lab.html','Drive Crossing','gold arrow')+(isArchive?link('#fleet','Choose a car','outline'):link('carve/','CARVE archive','outline'))+film('crossing.mp4'))+'</div></section>'+
 (isArchive?side('coast','Original / 01','Coast &amp; Alpine','archive/Carve.html')+side('contact','Four takes / 06','Contact','Crossing-Contact.html'):side('one','Playtest','One Yard','one-yard/play.html')+side('country','18 versions','Up Back','up-back-versions/'))+'</div>';
}
function worlds(){
 return hero(false)+'<div class="jumpbar">'+meta('Quick starts')+link('garage/','CARVE in One Yard','arrow')+link('#dash','Dashboard','arrow')+link('open-road/','Drive Open Road','arrow')+link('#shots','All screenshots','arrow')+link('#architecture','Architecture','arrow')+link('one-yard/play.html?forge','Work the Forge','arrow')+link('carve/#fleet','Pick a CARVE car','arrow')+link('#directory','Full directory','arrow')+'</div>'+
 section('Roads & proving grounds',link('#physics','Physics tests','arrow'))+grid(['paris','impact','highway'])+
 section('The yard',link('up-back-versions/','Up Back archive','arrow'))+grid(['one','country','v2','mountain','bet','wheel'])+
 section('Desert crossings')+grid(['silt','choir','swarm','attack'],true)+
 section('Workshops & cameras',link('#machines','Machines','arrow'))+grid(['turn','technic','office','head'],true)+
 section('Films & field trials',link(dir('film'),'Search films','arrow'))+grid(['river','leonidas','reel','pilot'],true)+
 section('More from the lab')+actions(['Hand Butter','Cerebro','Odyssey','Film Butter','One Turn','Leonidas','Co-op'].map(n=>link(dir(n),n,'pill')).join(''))+directory(true)
}
function carveArchive(){
 return hero(true)+'<div class="jumpbar">'+link('garage/','CARVE in One Yard','arrow')+link('#dash','Dashboard','arrow')+link('open-road/?test&angle=side&b=RS74.road.carve.dent.clear.yard','Test One Yard damage','arrow')+link('#architecture/jump/shock','Architecture','arrow')+link('crossing.mp4','Watch the film','arrow')+link('#compare/jump/shock','Compare landings','arrow')+link('#compare/old/contact','Compare contact sheets','arrow')+link('#tests','Test data','arrow')+link('Crossing-Studio.zip','Studio ZIP','arrow')+'</div>'+
 section('Six studies',link('#shots/carve','Compare screenshots','arrow'))+grid(carve)+section('Drive your own test')+fleet();
}
function pills(list,chosen,base){return '<div class="pills">'+list.map(([id,label])=>'<a href="#'+base+'/'+id+'" class="pill" aria-pressed="'+(id===chosen)+'">'+label+'</a>').join('')+'</div>'}
const ground=[['coast','Golden Coast'],['walland','Walland Cove'],['smokies','Smoky High Balds'],['dragon','Deals Gap'],['linncove','Grandfather Meadows'],['baja','Baja']];
const options=(values,v)=>values.map(([x,label])=>'<option value="'+esc(x)+'" '+(v===x?'selected':'')+'>'+esc(label)+'</option>').join('');
const carNames=COLLECTION.cars.map((x,i)=>[String(i),x[1]+' · '+x[2]]);
const pickers=(i=0,j=0)=>'<div class="pickers"><label><span class="stamp">Vehicle</span><select id="car">'+options(carNames,String(i))+'</select></label><label><span class="stamp">Terrain</span><select id="ground">'+options(ground,ground[j][0])+'</select></label></div>';
const stats=items=>'<div class="stats">'+items.map(([x,t])=>'<div><b>'+x+'</b><small>'+t+'</small></div>').join('')+'</div>';
const fleet=()=>'<div class="panel" id="fleet">'+picture('car0','RS-74',true)+'<section>'+meta('CARVE / Free drive')+'<h2 id="model"></h2>'+pickers()+'<div id="specs"></div>'+actions('<a id="launch" class="solid arrow">Drive</a>'+link('Crossing-Lab.html','Original start','outline'))+'</section></div>';
const machineGroups=[['fleet','Cars'],['work','Heavy equipment'],['forge','Presses & salvage'],['build','Mechanisms'],['camera','Cameras & controls'],['wild','Animals & swarms']];
function machines(selected){
 const key=machineGroups.some(g=>g[0]===selected)?selected:'fleet';
 const groups={work:['dig','tow','loader','exc','truck','garden','silt','country','one'],forge:['forge','v2','breakaway','bet','feeder','slop','chorus','mountain','wheel'],build:['turn','bench','rise','orbit','garage','porch','ldraw','technic'],camera:['office','cerebro','jib','road','head','leonidas'],wild:['choir','attack','swarm','silt','mountain','rain']};
 const routes={work:[['up-back/?rig=dig&auto','Cut the bank'],['up-back/?rig=tow&auto','Tow and press'],['up-back/?rig=trash&auto','Refuse truck']],wild:[['up-back/?ride','Ride the donkey'],['up-back-cerebro/mountain-build.html?animal=Raccoon&studs&parts','Raccoon parts'],['up-back/?animal=Cardinal','Follow the cardinal']],camera:[[dir('hand butter'),'Hand Butter'],[dir('Odyssey'),'Odyssey kits'],[dir('Cerebro'),'Cerebro versions']],build:[[dir('One Turn'),'All One Turn studies']],forge:[[dir('co-op'),'Co-op starts'],['up-back-cerebro/breakaway-v2.html?scans','Salvage lot'],['up-back-cerebro/breakaway-v2.html?cerebro','Teach a route']]};
 return heading('Browse by equipment','Machines')+pills(machineGroups,key,'machines')+(key==='fleet'?fleet()+section('Across the lab',link('carve/','All CARVE studies','arrow'))+grid(['impact','country','truck','paris','jump','shock']):grid(groups[key])+section('More starts')+actions(routes[key].map(([u,t])=>link(u,t,'outline')).join('')));
}
function syncCar(){
 const i=$('car').selectedIndex,j=$('ground').selectedIndex,car=COLLECTION.cars[i],g=ground[j];
 if($('fleet')){
  const im=$('fleet').querySelector('img');im.src=url(still('car'+i));im.alt=car[2];
  $('model').textContent=car[2];$('specs').innerHTML=stats([[car[3],'Power'],[car[4],'Sand grip'],[car[5],'Mud grip'],[car[6],'Turn rate']])+'<small>Relative values in the CARVE model</small>';
  $('launch').href='#drive/'+i+'/'+j;$('launch').textContent='Drive '+car[1];
 }else{
  const d=COLLECTION.fleet.find(x=>x[0]===g[0]&&x[1]===car[0]);
  $('measure').innerHTML=meta('Peak tilt in degrees')+[0,1].map(n=>'<div class="bar '+(n?'new':'')+'"><span>'+(n?'Revised':'Earlier')+'</span><i style="width:'+Math.min(69,Number(d[n+2])/180*69)+'%"></i>'+Number(d[n+2]).toFixed(1)+'°</div>').join('')+'<p>Wheels lost · '+d[4]+' earlier, '+d[5]+' revised.</p>'+link('#drive/'+i+'/'+j,'Drive '+car[1]+' · '+g[1],'outline arrow');
 }
}
function drive(i,j){
 return '<div class="row">'+link(archive?'#fleet':'#machines/fleet','← Fleet')+'<span id="driveState" role="status">Loading '+COLLECTION.cars[i][1]+'…</span>'+link('Crossing-Lab.html','Original')+'</div><iframe id="ride" title="CARVE free drive" allowfullscreen></iframe>';
}
function loadDrive(i,j){
 const f=$('ride'),status=$('driveState');
 f.onload=()=>{
  try{
   const doc=f.contentDocument;
   doc.querySelector('#studio').click();
   const terrains=doc.querySelector('#world-chips').children,cars=doc.querySelector('#fleet-chips').children;
   if(terrains.length!==6||cars.length!==6)throw Error();
   terrains[j].click();cars[i].click();
   const current=doc.querySelector('#btn-car').textContent;
   if(current!==COLLECTION.cars[i][1]||doc.querySelector('#btn-world').textContent.toLowerCase()!==ground[j][0])throw Error();
   status.textContent=current+' / '+ground[j][1];f.focus();
  }catch{status.textContent='Preset unavailable. Choose Tune in the game.'}
 };
 f.src=url('Crossing-Lab.html');
}
function tests(){
 const [total,tip,lost]=COLLECTION.stats;
 return '<div class="runs"><section class="testbox">'+picture('contact')+'<h3>One wall, '+total.toLocaleString('en-US')+' runs</h3><p>Every run targets 70 km/h, straight on and centered. Each seed varies the contact conditions.</p>'+stats([[tip,'Tipped'],[lost,'Lost a wheel or more']])+'<p>A run can count in both groups.</p>'+actions(link('Crossing-Contact.html','Scrub four takes','solid')+link('1000-runs.csv','Runs CSV','outline'))+'</section><section class="testbox">'+meta('36 recorded fleet tests')+'<h3>How much did it roll?</h3><p>Choose a car and terrain to see the recorded peak tilt for the earlier and revised models. One pair per combination.</p>'+pickers(0,5)+'<div id="measure" class="rail"></div>'+actions(link('fleet-comparison.csv','Fleet CSV','arrow')+link('Crossing-Studio.zip','Source & tests','arrow'))+'</section></div>';
}
const questions=[
 ['contact','Contact','When does a wheel come off?','Scrub four shots from first contact. Compare that result with the earlier paired landing test.',['contact','old','shock','impact']],
 ['traction','Traction','What changes when the ground changes?','Take the same CARVE vehicle from Coast to Baja. Compare steering and slip, then repeat with the buggy.',['coast','cross','country','silt']],
 ['load','Loads','Where does the weight go?','Watch the moving ballast trial, then follow a load through the hoist and the shed.',['sled','pilot','mountain','tow']],
 ['soil','Excavation','What counts as a load of dirt?','Compare the Highway digging cycle with the articulated bucket and editable yard.',['exc','dig','country','garden']],
 ['salvage','Destruction','What survives the press?','Try to stop a stroke in One Yard. Follow a crate through Breakaway v2, then decide where the last wheel belongs.',['forge','v2','wheel','bet']],
 ['control','Perception','What can the driver see?','Freeze the crossing in Paris. Move your view before you move either vehicle. Compare the view from a camera dolly.',['paris','road','office','head']],
 ['feed','Mechanisms','Can one turn release one ball?','Compare the lift path, wheel and motor. These are digital tests. Physical reliability is still open.',['turn','orbit','rise','bench']]
];
function physics(key){
 const [id,label,h,p,list]=questions.find(x=>x[0]===key)||questions[0];
 const extra={contact:[['Crossing-Lab.html','Change the inputs']],traction:[['carve/#fleet','Set car and terrain']],load:[[second+'trials/065.html','Moving ballast'],[second+'trials/019.html','Hoist slack'],[second,'All ten trials']],soil:[[up+'?rig=dig&auto','Cut the bank']],salvage:[[c+'breakaway-v2.html?scans','Throw the crate'],[second+'trials/053.html','Press trial'],[source('one-yard/WAVE-1.md'),'Wave 1 results']],control:[[dir('Head Butter'),'Motion studies']],feed:[[turn+'field/results.html','Field results'],[turn+'flow/','Load tests']]};
 return heading('Browse by experiment','Physics')+pills(questions,id,'physics')+'<div class="panel">'+picture(records[list[0]].img,'',true)+'<section>'+meta(label)+'<h2>'+h+'</h2><p>'+p+'</p>'+actions(link(records[list[0]].path,'Open study','solid arrow')+link('#compare/'+list[0]+'/'+list[1],'Compare','outline'))+'</section></div><div class="jumpbar">'+extra[id].map(([u,t])=>link(u,t,'arrow')).join('')+'</div>'+section('Related experiments')+grid(list,true)+(id==='contact'?section('Crossing results')+tests():'');
}
const lines=[
 ['carve','CARVE','From drifting to crash analysis','The driving builds and their accompanying contact sheets, in release order.',carve],
 ['yard','Up Back','From the creek to One Yard','After Rain branches into shift work and free driving. Cross Country is the starting point for the One Yard controller.',['rain','garden','country','one','forge']],
 ['salvage','Breakaway','From a camera rig to a working press','The Up Back branch follows the brick fleet into salvage, co-op and physical trials. CARVE’s Breakaway is a separate driving game.',['cerebro','breakaway','v2','sled','pilot']],
 ['shore','Bucket Bet','Four crossings and a mountain','Compare the different rules for opening a route. The iron panels, two pail missions and chorus are alternate designs.',['bet','feeder','slop','chorus','mountain']],
 ['film','Little River','From a vehicle test to a film','Screenings, alternate cuts and editable brick sets share the river.',['preview','river','rocky','leonidas','ldraw','porch','technic']],
 ['turn','One Turn','The dispenser studies','Compare the parallel Rise and Orbit designs and their test benches.',['turn','bench','orbit','rise']]
];
function evolution(key){
 const [id,label,h,p,list]=lines.find(x=>x[0]===key)||lines[0];
 const pair=id==='carve'?'jump/shock':id==='yard'?'country/one':list[0]+'/'+list[list.length-1];
 return heading('Project histories','Evolution','Follow a project through its playable versions, alternate designs and tests.',link('#shots','All screenshots','solid'))+pills(lines,id,'evolution')+section(h,link('#compare/'+pair,'Compare builds','arrow'))+'<p>'+p+'</p>'+list.map(trail).join('')+
 section('Where the projects meet')+'<div class="panel">'+picture('up-back/ridge.jpg')+'<section>'+meta('CARVE / Up Back / One Yard')+'<h2>One Yard</h2><p>Cross Country carried CARVE’s driving controls into the salvage yard. One Yard adds a thumb controller and manual press. Bringing the full CARVE fleet and terrain into that yard is still a goal.</p>'+actions(link('one-yard/play.html','Play One Yard','solid')+link(source('one-yard/INVENTORY.md'),'Inventory','outline')+link(source('one-yard/BRIEF.md'),'Brief','outline'))+'</section></div>';
}
const families=[...new Set(COLLECTION.links.map(r=>r[1]))].sort();
const normalize=s=>s.toLowerCase().replace(/carver\b/g,'carve').replace(/[^a-z0-9]/g,'');
function directory(folded=false){
 return '<section id="studies">'+(folded?section('Full directory',link('#directory','Search all','arrow')):heading('Games, films, tools & data','Directory'))+'<div class="directory"><input type="search" placeholder="Search all '+COLLECTION.links.length+' links" id="query" aria-label="Search all lab links"><select aria-label="Project" id="family">'+options([['','All projects'],...families.map(g=>[g,g])],category)+'</select></div><div class="row"><small role="status" id="matches"></small>'+btn('id="reset"','Clear','link')+'</div><div id="results"></div><button class="outline" id="more">Show all links</button></section>';
}
function fill(){
 const el=$('query');if(!el)return;
 query=el.value;category=$('family').value;
 const terms=query.split(/\s+/).map(normalize).filter(Boolean);
 const list=COLLECTION.links.filter(([u,g,t,d])=>(!category||g===category)&&terms.every(term=>normalize([t,g,d,u].join(' ')).includes(term)));
 const limited=lastView==='worlds'&&!terms.length&&!category;
 $('results').innerHTML=list.slice(0,limited?7:undefined).map(([u,g,t,d])=>'<a class="record" href="'+esc(url(u))+'"><small>'+esc(g)+'</small><b>'+esc(t)+'</b><span>'+esc(d)+'</span><i>→</i></a>').join('');
 $('matches').textContent=limited?'7 of '+list.length+' links':list.length?list.length+' matching links':'No matches. Try a project name or clear the search.';
 $('more').hidden=!limited;
}
function selection(id){
 first=id;document.querySelectorAll('[data-shot]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.shot===id));$('tray').hidden=!id;$('selection').textContent=id?'A / '+title(id)+(lastView==='shots'?' · Pick B':''):'';
 document.querySelectorAll('[data-pick]').forEach(el=>{
  el.textContent=el.dataset.pick===id?'Remove A':id?'Choose B':'+ Compare';
  el.setAttribute('aria-pressed',el.dataset.pick===id);
 });
}
const pairs=[['jump','breakaway','Two Breakaways'],['old','contact','Contact sheets'],['country','one','Yard controls'],['v2','forge','Presses'],['slop','feeder','Two Slopfeeders'],['dig','exc','Excavators']];
const galleries=[
 ['yard','Up Back',COLLECTION.yards.map(r=>r[0])],
 ['carve','CARVE',carve],
 ['one','One Yard',['one','forge','wheel']],
 ['road','Roads',['paris','impact','highway','truck','exc']],
 ['desert','Desert',['silt','swarm','choir','attack']],
 ['turn','One Turn',['turn','bench','orbit','rise']],
 ['rigs','Technic',['dig','tow','loader','garage']],
 ['camera','Cameras',['office','road','jib','head']],
 ['reels','Trials',['pilot','sled','reel']]
];
const shotOrder=galleries.flatMap(g=>g[2]);
const shot=id=>({name:title(id),img:url(still(records[id].img))});
function dashboard(key){
 const filter=Dash.keys.includes(key)?key:'';
 const all=[...Dash.mounts,...shotOrder.filter(id=>!Dash.mounts.includes(id))];
 const list=all.filter(id=>!filter||Dash.spec(id).lights.includes(filter));
 const switches=['','mount','hand','head','press','garage','coop','damage','pad','stick','touch','studs'].map(k=>
  '<a href="#dash'+(k?'/'+k:'')+'" '+(filter===k?'aria-current="true"':'')+'>'+Dash.svg(k||'wheel')+(k?Dash.name(k):'All '+all.length)+'</a>').join('');
 return heading('Motor pool / '+list.length+' builds','Dashboard','Tap a light to find matching builds. Pick two to compare.',link('garage/','Drive CARVE in One Yard','gold arrow'))+
  '<div class="switches">'+switches+'</div><div class="gaugegrid">'+list.map(id=>{
   const r=records[id],s=Dash.spec(id);
   return '<article><a href="'+esc(url(r.path))+'">'+picture(r.img,r.title)+'<div>'+meta(s.make)+'<h3>'+esc(s.model)+'</h3></div></a>'+
    Dash.badge(id)+'<div>'+(s.mount?link('garage/?level='+id,'Fit CARVE','swap'):link(r.path,'Open'))+pick(id)+'</div></article>'
  }).join('')+'</div>'
}
function gallery(filter){
 const chosen=galleries.find(g=>g[0]===filter);
 const items=chosen?[chosen]:galleries;
 const filters=[['all','All '+ids.length],...galleries];
 return '<div class="gallery">'+heading('Compare builds','Screenshots','Tap two screenshots to compare. You can switch groups between picks.',link(archive?'#architecture/jump/shock':'#architecture','Architecture →','arch-button'))+
 '<div class="filters">'+filters.map(([key,name])=>link('#shots/'+key,name,key===(chosen?.[0]||'all')?'solid':'outline')).join('')+'</div>'+
 items.map(([,name,group])=>section(name,meta(group.length+' builds'))+'<div class="sheet">'+group.map(id=>{
  const r=records[id];
  return '<button class="tile" data-shot="'+id+'" aria-pressed="'+(first===id)+'" aria-label="Compare '+esc(name+' / '+r.title)+'">'+
   picture(r.img,r.title+' screenshot')+'<span>'+esc(r.title)+'</span></button>';
 }).join('')+'</div>').join('')+'</div>';
}
const orderFor=pair=>archive&&pair.every(id=>carve.includes(id))?carve:shotOrder;
function comparison(a,b){
 const list=[a,b],order=orderFor(list),choice=shotOrder.map(id=>[id,title(id)===records[id].group?title(id):title(id)+' · '+records[id].group]);
 const fact=(heading,fn)=>'<div class="factrow">'+list.map(id=>'<div>'+meta(heading)+fn(records[id])+'</div>').join('')+'</div>';
 return '<div class="matchbar">'+link('#shots'+(archive?'/carve':''),'Screenshots','outline')+btn('id="copy"','Copy link','outline')+btn('id="return"',before.startsWith('#shots')?'Back':archive?'Back to archive':'Back to lab','solid')+'</div>'+
 '<div class="arch-jump">'+link('#architecture/'+a+'/'+b,'Compare architecture →','arch-button')+'</div><div class="pair">'+list.map((id,i)=>{
  const r=records[id],letter=i?'B':'A';
  return '<section><label>'+meta(letter+' / '+r.group)+'<span class="version-choice">'+esc(r.title)+'<select aria-label="Version '+letter+'" data-index="'+i+'">'+options(choice.filter(o=>o[0]!==list[1-i]),id)+'</select></span></label><div class="screen">'+Snapshots.frame(shot(id),i)+'</div>'+Snapshots.stepper(order.indexOf(id),order.length,i)+actions('<a target="_blank" rel="noopener" class="solid arrow" href="'+esc(url(r.path))+'">Open '+letter+'</a>'+btn('data-run="'+id+'"','Run here','outline'))+'</section>'
 }).join('')+'</div>'+Snapshots.tools+fact('Equipment',r=>Dash.badge(r.id))+fact('Focus',r=>'<p>'+esc(r.summary)+'</p>')+fact('Try first',r=>esc(r.tryIt))+fact('Explore',r=>link(dir(r.group==='CARVE'?'CARVE':r.group==='Desert'?r.title.split(' · ')[0]:r.group==='Little River'?'Little River':r.group==='F.A.R.E. Lab'?'Lab':r.group),'Related links','arrow'))+
 section('More comparisons')+actions(pairs.map(([x,y,t])=>link('#compare/'+x+'/'+y,t,'pill')).join(''))+actions(link('up-back-versions/','Up Back comparison archive','arrow'));
}
function run(el){
 const r=records[el.dataset.run],box=el.closest('section').querySelector('.screen');
 if(box.querySelector('iframe')){box.innerHTML=Snapshots.frame(shot(r.id),currentPair.indexOf(r.id));el.textContent='Run here'}
 else{
  const f=document.createElement('iframe');f.title=r.title;f.src=url(r.path);f.allowFullscreen=true;
  box.replaceChildren(f);el.textContent='Stop preview';
 }
 document.querySelector('.pair').classList.toggle('active',!!document.querySelector('.pair iframe'));
}
let before='',backY=0,currentPair=[],focusSearch=false;
function defaultSecond(a){return (carve.includes(a)?carve:ids).find(x=>x!==a)}
function compare(a,b){location.hash='compare/'+a+'/'+b}
function show(){
 const [page,left,right,layer]=location.hash.slice(1).split('/');
 let mode=page||(archive?'archive':'worlds');
 if(mode==='studies')mode='directory';
 const comparing=mode==='compare';
 if(comparing&&lastView!=='compare'){
  before=lastHash;backY=window.scrollY;
 }
 const driveMode=mode==='drive'&&/^[0-5]$/.test(left)&&/^[0-5]$/.test(right);
 document.body.classList.toggle('drive',driveMode);
 lastView=mode;lastHash=location.hash;
 let content;
 if(driveMode)content=drive(+left,+right);
 else if(mode==='dash'){content=dashboard(left)}
 else if(mode==='architecture'){
  selection(null);
  const a=ids.includes(left)?left:archive?'jump':'country';
  const b=ids.includes(right)&&right!==a?right:archive?(a==='shock'?'jump':'shock'):(a==='one'?'country':'one');
  currentPair=[a,b];content=Architecture.render(a,b,layer);
 }else if(comparing){
  selection(null);
  const a=ids.includes(left)?left:'jump',b=ids.includes(right)&&right!==a?right:defaultSecond(a);
  currentPair=[a,b];content=comparison(a,b);
 }else if(mode==='shots'){content=gallery(left)}else if(mode==='directory'){
  try{query=decodeURIComponent(left||'')}catch{query=''}
  category='';content=directory();
 }else if(archive){
  if(mode==='fleet')content=heading('CARVE / Vehicles','Fleet')+fleet()+section('Six machines')+carShelf();
  else if(mode==='tests')content=heading('CARVE / Data','Collision tests')+tests()+section('Inspect the footage')+grid(['old','contact','cross']);
  else content=carveArchive();
 }else if(mode==='machines')content=machines(left);
 else if(mode==='physics')content=physics(left);
 else if(mode==='evolution')content=evolution(left);
 else{lastView='worlds';query='';category='';content=worlds()}
 main.innerHTML=content;
 $('choose').hidden=mode==='shots'||mode==='dash';
 if(first)selection(first);
 for(const a of document.querySelectorAll('nav a')){
  if(a.getAttribute('href')==='#'+lastView)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 document.title=(comparing?title(currentPair[0])+' vs '+title(currentPair[1]):lastView==='shots'?'Screenshots':archive?'CARVE archive':lastView==='worlds'?'':lastView[0].toUpperCase()+lastView.slice(1))+(lastView==='worlds'?'':' · ')+'Mega F.A.R.E. Lab';
 if($('query')){$('query').value=query;$('query').oninput=fill;$('family').onchange=fill;fill()}
 if($('car')){
  if(mode!=='tests'&&$('fleet')){
   $('car').selectedIndex=vehicle;
   $('ground').selectedIndex=terrain;
  }
  $('car').onchange=$('ground').onchange=()=>{
   if($('fleet')){vehicle=$('car').selectedIndex;terrain=$('ground').selectedIndex}
   syncCar();
  };
  syncCar();
 }
 if(driveMode)loadDrive(+left,+right);
 window.scrollTo(0,0);
 if(focusSearch&&$('query')){$('query').focus();focusSearch=false}
}
function carShelf(){
 return '<div class="grid">'+COLLECTION.cars.map((car,i)=>'<article class="card"><button data-car="'+i+'" class="poster" aria-label="Select '+car[1]+'">'+picture('car'+i)+'</button>'+meta(car[1])+'<h3>'+btn('data-car="'+i+'"',car[2])+'</h3>'+link('garage/?level=one&car='+car[0],'Fit in One Yard','arrow')+'</article>').join('')+'</div>';
}
let vehicle=0,terrain=0,lastHash='';
function choose(){
 if(lastView==='architecture'){compare(...currentPair);return}
 location.hash=archive?'shots/carve':'shots';
}
$('find').onclick=()=>{if(lastView==='directory')$('query').focus();else{focusSearch=true;location.hash='directory'}};
$('compare').onclick=$('choose').onclick=choose;
Snapshots.bind(main,()=>currentPair.map(shot),(i,dir)=>{
 const order=orderFor(currentPair);
 const pair=currentPair.slice();
 pair[i]=Snapshots.next(order,pair,i,dir);
 compare(...pair);
});
$('clear').onclick=()=>selection(null);
$('movie').onclose=()=>{const v=$('movie').querySelector('video');v.pause();v.removeAttribute('src');v.load()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('movie').open&&first)selection(null)});
main.addEventListener('change',e=>{
 if(e.target.dataset.arch)Architecture.change(e.target);
 if(e.target.dataset.index!=null){currentPair[+e.target.dataset.index]=e.target.value;compare(...currentPair)}
});
main.addEventListener('click',async e=>{
 const el=e.target.closest('button');if(!el)return;
 Architecture.events(e);
 const {pick:id=el.dataset.shot,car,film}=el.dataset;
 if(id){if(!first||id===first)selection(first?null:id);else compare(first,id)}
 if(car!=null){vehicle=+car;$('car').selectedIndex=vehicle;syncCar();$('fleet').scrollIntoView({block:'center'})}
 if(el.dataset.run)run(el);
 if(film){const v=$('movie').querySelector('video');v.src=url(film);$('filmTitle').textContent='Crossing · One wall, ten takes';$('movie').showModal();v.play().catch(()=>{})}
 if(el.id==='reset'){$('query').value='';$('family').value='';fill();$('query').focus()}
 if(el.id==='more')location.hash='directory';
 if(el.id==='return'){history.pushState(null,'',location.pathname+before);show();window.scrollTo(0,backY)}
 if(el.id==='copy'){try{await navigator.clipboard.writeText(location.href);el.textContent='Link copied'}catch{window.prompt('Copy this comparison',location.href)}}
});
window.addEventListener('hashchange',show);
show();
