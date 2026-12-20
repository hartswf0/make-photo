import {setup} from './pressure.mjs'
const $=id=>document.getElementById(id)
const tabs=[...document.querySelectorAll('[data-tab]')]
function route(){
 const target=tabs.some(b=>'#'+b.dataset.tab===location.hash)?location.hash.slice(1):'view'
 for(let b of tabs){
  let k=b.dataset.tab,on=k===target
  $(k).hidden=!on;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)
  b.onclick=()=>{location.hash=k;route()}
 }
 window.scrollTo(0,0)
}
window.addEventListener('hashchange',route);route()
window.addEventListener('load',()=>window.scrollTo(0,0),{once:true})
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const json=k=>fetch(k+'.json').then(r=>{if(!r.ok)throw Error(k);return r.json()})
const link=(u,s)=>'<a target="_blank" rel="noopener" href="'+esc(u)+'">'+esc(s)+' ↗</a>'
const groups={factory:'Factory',candy:'Vending patents',spheres:'Other patents',flow:'Hoppers',service:'Repairs',lego:'LEGO & films',industry:'Automation'}
async function sources(){
 let kind='all'
 const records=(await Promise.all(Object.keys(groups).map(async k=>(await json(k)).map(o=>({...o,k}))))).flat()
 function draw(){
  let q=$('search').value.toLowerCase().trim().split(/\s+/)
  let hits=records.filter(o=>(kind==='all'||o.k===kind)&&q.every(w=>Object.values(o).join(' ').toLowerCase().includes(w)))
  $('sourceCount').textContent=hits.length+' / '+records.length+' sources'
  $('cards').innerHTML=hits.map(o=>`<div class=card><small class=tag>${esc(o.medium)}</small><h2>${link(o.url,o.title)}</h2><small>${esc(o.locator)}</small><p>${esc(o.observed)}</p><details><summary>Design move + failure test</summary><p>${esc(o.transfer)}</p><p><b>Test</b> · ${esc(o.test)}</p></details></div>`).join('')
  for(let b of $('filters').children)b.classList.toggle('active',kind===b.dataset.name)
 }
 for(let [name,title] of Object.entries({all:'All',...groups})){
  let b=document.createElement('button');b.dataset.name=name;b.textContent=title;b.onclick=()=>{kind=name;draw()};$('filters').append(b)
 }
 $('search').oninput=draw;draw()
}
async function orders(){
 const res=await fetch('Leonidas-Relay.md');if(!res.ok)throw Error('prompt')
 const p=await res.text();$('prompt').textContent=p
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(p);$('copy').textContent='Copied'}
  catch{let range=document.createRange();range.selectNodeContents($('prompt'));let sel=getSelection();sel.removeAllRanges();sel.addRange(range);$('copy').textContent='Selected'}
 }
}
const table=(head,rows)=>'<table><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const avg=a=>a.reduce((u,v)=>u+v,0)/a.length
async function tests(){
 const [r,l,h,d,b,p]=await Promise.all(['canopy','lineage','unseen','drop','buffer','contracts'].map(json))
 const roof=(g,final=false)=>{
  const rows=r.rows.filter(c=>c.n===300&&c.final===final&&c.span===g.span&&c.rise===g.rise)
  return [g.span?g.span+' / '+g.rise:'Bare',avg(rows.map(c=>c.floor)).toFixed(2),avg(rows.map(c=>c.support)).toFixed(2),rows.filter(c=>c.out===300).length+'/'+rows.length,rows.reduce((a,c)=>a+300-c.out,0)]
 }
 const compare=['Width / rise','Outlet N','Roof N','Clear','Left']
 $('tests').innerHTML=`
 <small>01 / BULK FLOW · 3D PARTICLE SIMULATION</small>
 <h1>Where the weight goes</h1>
 <section><canvas id=pressure width=1350 height=789 style="width:100%;display:block;border-radius:9px" aria-label="Three hopper tests. The widest roof traps 260 balls."></canvas>
 <div class=row style="margin-top:10px"><button id=film>Pause</button><input id=moment style="flex:1;min-width:40px;padding:0" type=range min=0 max=92 aria-label="Hopper replay"><small>½× · SEED 651</small></div>
 <p>Each bin starts with 300 identical balls. At 1.5 s the entire floor under the throat disappears. The yellow roof supports part of the load. Look at the gaps beside it.</p>
 ${table(compare,r.designs.slice(0,3).map(g=>roof(g)))}
 <p><small>Four fills per row · mm · mean vertical normal force during the last 0.5 s before opening · left across 1,200 balls. The film shows one fill, projected through the full depth.</small></p>
 <details><summary>All 15 geometries · 108 runs</summary>
 ${table(compare,r.designs.map(g=>roof(g)))}
 <p>The 40° roof spans the bin depth. Rise is the eave center above the shoulder. Children vary width and rise around the low-load candidate. Rank by trapped stock, then settled outlet load and peak impact. All cases stop at 0.65 s of no flow or 5 s after opening.</p></details>
 <h2>New fills</h2>${table(compare,[roof(r.best,true),roof(r.elite,true)])}
 <p>The least obstructive roof still left a ball. Keep the bare outlet as a free-flow control. A fully open throat needs a separate way to meter the rush.</p>
 <a href="canopy.json">All loads ↓</a> · <a href="../?flow&xray">Previous LDraw funnel tests ↗</a></section>
 <small>02 / INTEGRATION · PROPOSED</small><h2>Lift a few. Hold the next. Count one.</h2>
 <section><svg class=viz viewBox="0 0 650 183" role=img aria-label="A step lifts balls out of a supported bin. A gap breaks the load path. Two sliding gates release one ball to a verified cup.">
 <g fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"><path d="M26 41V122H153V41M45 122V142M137 122V142M19 142H161"/><path stroke="var(--hot)" d="M106 97h24V70h24V43h24V16h62"/><path stroke-dasharray="5 6" stroke-width="3" d="M237 16Q260 17 266 62l-9-10m9 10 5-14"/><path stroke="var(--link)" d="M242 75L535 127"/><path d="M538 104l14 44h58l14-44"/></g>
 <g fill="#39bba8">${Array.from({length:12},(_,j)=>'<circle r="9" cx="'+(42+j%3*22)+'" cy="'+(110-Math.floor(j/3)*21)+'"/>').join('')}<circle r="9" cx="118" cy="85"/><circle r="9" cx="142" cy="58"/><circle r="9" cx="166" cy="31"/></g>
 <g fill="#f47556"><circle r="16" cx="404" cy="85"/><circle r="16" cx="438" cy="91"/><circle r="16" cx="579" cy="129"/></g>
 <path stroke="#ffbd32" stroke-width="7" d="M423 25v40"/><path stroke="#f65746" stroke-width="10" d="M460 38v69"/>
 <g fill="currentColor" font-family="system-ui" font-weight="bold" font-size="17" text-anchor="middle"><text x="89" y="171">Bin</text><text x="241" y="171">Air gap</text><text x="425" y="171">Two stops</text><text x="581" y="171">Count</text></g></svg>
 <p>The frame carries the bin. A lift takes a small batch over the rim. Reserve a place for each ball in transit and route surplus back. Hold the follower before opening the front gate.</p>
 <small class=tag>OPEN · Pickup, return, drive, blade carrier, guide clearance and cup confirmation need physical tests.</small></section>
 <small>03 / RAIL · RAPIER 3D</small><h2>One exit per request</h2>
 <section>${table(['Ball','Arrival','Single + reload','Gate N'],d.map(({c,r})=>[c.d+' mm',c.transit+' s',r.pass?r.good+' / '+r.attempts:'Start failed',r.pass?r.liftN.toFixed(3):'∅']))}
 <p>Timed arrivals at the drop point. Each row starts empty. A request arrives after 1.2 s and every 2 s thereafter. Gate force is a simulated lift estimate. A crossing ends at the edge of the rail.</p>
 <p><a href="./">Watch the release ↗</a> · <a href="?test=slow">Late pickup ↗</a> · <a href="drop.json">900 exits ↓</a></p>
 <details><summary>Change the handoff</summary><p>With ideal floor placement 305 mm upstream, all three lots missed startup. At 112 mm, all three completed 300 requests. The replay uses a 36 mm drop 100 mm upstream.</p><a href="coupled.json">Entry trials ↓</a></details></section>
 <section><h2>What reaches the motor?</h2>
 <p>Try a rack and pinion driving one blade. Start with the largest estimated lift force in the 24 fresh packs. Change the geometry to see the reaction at the mounts.</p>
 <div id=loadRig class=grid>
 <label>Rack force · N<input type=number min=0 step=any id=rack value="${Math.max(...h.test.map(v=>v.liftN))}"></label>
 <label>Pinion radius · mm<input type=number min=0.01 step=any id=rad value=8></label>
 <label>Reduction · input / output<input type=number min=0.01 step=any id=ratio value=3></label>
 <label>Efficiency · %<input type=number min=1 max=100 step=any id=eff value=70></label>
 <label>Motor mount spacing · mm<input type=number min=0.01 step=any id=span value=32></label>
 <label>Pinion overhang · mm<input type=number min=0 step=any id=arm value=16></label>
 </div><div id=torque aria-live=polite></div>
 <p><small>Illustrative static geometry. One motor case couple, one overhung pinion. Excludes slider weight, gearing side loads, binding, acceleration and stalls. No actuator, bearings or mount have been proven.</small></p>
 <a href="?test=pinch">Watch the pinch ↗</a> · <a href="../flow/drive.md">Prior mount audit ↗</a></section>
 <h2>Change the product</h2><section>
 ${table(['Ball','Lane / pitch','Packs','Replay'],[[18.5,'24 / 24',h.test.filter(t=>t.pass).length+'/24','<a href="./">Watch</a>'],...h.transfers.map(v=>[v.part.d,v.s.width+' / '+v.s.pitch,v.results.filter(t=>t.pass).length+'/12',v.part.d===16&&!v.adapted?'<a href="?test=wrong">Triple</a>':v.part.d===25&&v.adapted?'<a href="?test=big">Wider</a>':v.part.d===25?'No fit':'Partial'])])}
 <p>Three requests per pack. The selected gate held 18.2–18.8 mm balls across 24 fresh cases. A 16 mm ball can pass under the 17.6 mm rear tip. The revised 16 mm insert still fails four packs.</p>
 <details><summary>Seven product families · proposed tooling and limits</summary>${p.map(v=>`<h3>${link(v.evidence,v.product)}</h3><p>${esc(v.feed)} ${esc(v.insert)}</p><p>${esc(v.sense)} ${esc(v.reject)}</p>`).join('')}</details></section>
 <small>04 / CONTROLLER · DISCRETE EVENTS</small><h2>Count balls already in flight</h2><section>
 ${table(['Policy','Served','Faults found','Lost'],b.summary.map(v=>[v.policy,v.service+'/8',v.diagnosed+'/9',v.uncontained]))}
 <p>Reserve two places including flights. Leave a third for overruns. This model assumes reference sensors, an independent cup check and a working mechanism except for injected faults. Slow pickup still failed. A detected double has already reached the cup.</p>
 <a href="buffer.json">51 fault and service traces ↓</a></section>
 <small>05 / PROMPT LINEAGE</small><h2>Which instruction changed the result?</h2><section>
 <div class=row><label for=unit>SELECT A UNIT</label><select id=unit>${l.pop.map(v=>'<option value="'+v.id+'" '+(v.id===l.leader?'selected':'')+'>#'+v.id+' · '+(v.gen===0?'Founder':v.gen===1?'Rewrite':'Generation '+v.gen)+(v.id===l.leader?' ★':'')+'</option>').join('')}</select></div>
 <div id=unitInfo></div>
 <details><summary>How selection works</summary><p>Three independent model proposals, three model rewrites after the first traces, then 24 scripted tournament children. All 30 delivered the training singles. Forces, tip height, overlap time and deadline separated them. No general language advantage follows from these scores.</p><p>Require 6/6 packs, exit by 830 ms, ≥40 ms closed overlap, tip ≤17.8 mm and estimated lift ≤1 N. Rank eligible units first, then packs, singles, upward-rounded 0.25 N load band, worst latency, penetration and ID.</p></details>
 <p><a href="lineage.json">Ancestry ↓</a> · <a href="unseen.json">Transfer tests ↓</a> · <a href="#orders">Dispatch prompt ↗</a></p></section>
 <p><a href="../One-Turn.zip" download>Source, MPDs and experiments ↓</a> · <a href="rail.csv">Rail inventory ↓</a> · <a href="README.md">Method ↗</a></p>`
 function calc(){
  const fields=[...$('loadRig').querySelectorAll('input')]
  if(fields.some(c=>c.value===''||!c.validity.valid)){$('torque').textContent='Check the input range.';return}
  const [f,r,g,e,b,a]=fields.map(c=>+c.value),motor=f*r*100/(g*e)
  $('torque').innerHTML=table(['Load component','Estimate'],[['Pinion torque',(f*r).toFixed(2)+' mN·m'],['Motor torque',motor.toFixed(2)+' mN·m'],['Motor case couple per side',(motor/b).toFixed(3)+' N'],['Pinion bending moment',(f*a).toFixed(2)+' mN·m']])
 }
 $('loadRig').oninput=calc;calc()
 function render(){
  const v=l.pop[+$('unit').value],s=v.spec
  const jump=(title,id)=>Number.isInteger(id)?'<button data-jump="'+id+'">'+title+' #'+id+'</button>':''
  $('unitInfo').innerHTML=`<p><b>${v.eligible?'Eligible':'Screened out'}</b> · ${v.pass}/6 packs · ${v.lift.toFixed(3)} N · ${Math.round(v.latest*1000)} ms</p>
  <p>${s.angle}° slope · ${s.pitch} mm pitch · ${s.gap} mm gap · ${s.thin?3.2:8} mm blade · ${Math.round(1000*s.lag)} ms overlap</p>
  <div class=pair>${jump('Parent',v.parent)}${jump('Donor',v.donor)}${v.id!==l.leader?jump('Selected',l.leader):''}</div>
  <p>${esc(v.why||v.source||'')}</p><small class=tag>TASK</small><p>${esc(v.P)}</p><small class=tag>MUTATION</small><p>${esc(v.M)}</p>`
  for(let btn of document.querySelectorAll('[data-jump]'))btn.onclick=()=>{$('unit').value=btn.dataset.jump;render()}
 }
 $('unit').onchange=render;render();await setup()
}
for(let [fn,k] of [[tests,'tests'],[orders,'prompt'],[sources,'cards']])fn().catch(e=>{console.error(e);$(k).append('Data unavailable. Reload the page.')})
