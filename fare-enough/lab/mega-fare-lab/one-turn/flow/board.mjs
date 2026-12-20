import {assess} from './fitness.mjs';
import {crank,loads} from './motion.mjs';
const $=s=>document.getElementById(s),get=k=>fetch(k+'.json').then(r=>r.json());
const [h,{valid},mount,plan,rows,{matrix},direct,stock,evolved,lightS,lightE]=await Promise.all('history held mount plan cycles bulk transfer stock evolved lightS lightE'.split(' ').map(get));
const tr=(k,...cells)=>$(k).insertAdjacentHTML('beforeend','<tr>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>');
let passes=0;
for(let [i,v] of valid.entries()){
 const rr=rows.filter(x=>x.gene===v.gene),a=assess(rr,plan,mount,v);
 passes+=Number(a.eligible);
 const steps=rr.flatMap(r=>r.steps);
 tr('score','<a href="../?flow&model='+(i?'E':'S1')+'&xray">'+(i?'Bred #'+v.id:'Original')+'</a>',steps.filter(s=>s.out===1).length,steps.filter(s=>s.result==='single').length,a.checksPassed+'/'+rr.length)
}
$('head').textContent=passes+' of 2 designs pass';
$('main').style.display='block';
for(let [i,c] of plan.cases.entries()){
 const results=rows.filter(r=>r.test.seed===c.seed).map(r=>r.steps.map(s=>'<strong class="'+(s.result==='single'?'good':'stop')+'">'+s.out+'</strong>').join(' · ')||'STOP');
 tr('cases',c.n+' × '+c.d+' mm',...results)
}
for(let [i,test] of matrix.entries()){
 let label=test.width+' mm';
 if(i<3)label='<a href="../?flow&model='+'UVW'[i]+'&xray">'+label+'</a>';
 $('strips').insertAdjacentHTML('beforeend','<div class=strip>'+label+'<div class=track>'+test.rows.map((r,j)=>'<b title="Pack '+(j+1)+' · '+r.out+' exits" class="'+(r.clear?'ok':'')+'"></b>').join('')+'</div>'+test.clears+'/8</div>')
}
$('direct').textContent=direct.filter(r=>r.limit!==null).length+' of six direct-feed trials exceeded the overlap limit. The only complete run needed an estimated '+Math.round(direct.find(r=>r.good).peaks.torque.v)+' mN·m at peak. Keep bulk flow separate from the single-ball mechanism.';
$('gaps').textContent=mount.geometry_mm.pads.map(p=>p.clearance_mm+' mm').join(' and ');
$('count').textContent=h.pop.length+' profiles · '+h.pop.at(-1).gen+' rounds';
tr('breeding','10 training packs',...valid.map(v=>h.pop[v.id].stats.balls));
tr('breeding','30 unseen packs',...valid.map(v=>v.stats.balls));
tr('breeding','Unseen dry starts',...valid.map(v=>v.stats.starved));
for(let p of h.pop)$('runs').add(new Option('#'+p.id+' / '+p.gene,p.id));
function show(id){
 const p=h.pop[id];$('runs').value=id;
 $('gene').innerHTML=[...p.gene].map(x=>'<div style="height:'+(18+7*x)+'px">'+x+'</div>').join('');
 $('p').textContent=p.P;$('m').textContent='Mutation · '+p.M;
 $('cause').textContent='Round '+p.gen+' · '+(p.op||'founder')+' · '+p.stats.balls+' exits · '+p.stats.starved+' dry starts. '+(p.why||'');
 for(let k of ['parent','donor']){$(k).disabled=p[k]==null;$(k).onclick=()=>show(p[k])}
}
$('runs').onchange=e=>show(+e.target.value);show(h.winner);
function plot(){
 const trace={stock,evolved,lightS,lightE}[$('case').value];
 const grams=+$('grams').value,rail=+$('rail').value,budget=+$('budget').value;
 $('g').value=grams;$('f').value=rail.toFixed(2);$('b').value=budget;
 const points=trace.samples.map(([t,x,y],i)=>{const q=crank(1+(i+1)/360);return loads(x,y,q.angle,q.acc,{grams,rail})});
 const max=k=>Math.max(...points.map(p=>p[k]));
 const scale=118/Math.max(30,max('torque'),max('bend'),budget);
 const line=(k,color)=>'<polyline fill="none" stroke-width="2.5" stroke="'+color+'" points="'+points.map((p,i)=>(840*i/points.length).toFixed(2)+','+(127-scale*p[k]).toFixed(2)).join(' ')+'"/>';
 $('chart').innerHTML='<path d="M280 0V134M560 0V134" stroke="#426079"/><path d="M0 '+(127-scale*budget)+'H840" stroke="white" stroke-width="1.5" stroke-dasharray="6 6"/>'+line('bend','#fcb258')+line('torque','#69e8cd');
 $('stats').innerHTML=[['torque','Drive · mN·m'],['bend','Bending · mN·m'],['side','Side load · N'],['lift','Restraint · N']].map(([k,name])=>'<div><small>'+name+'</small><b>'+max(k).toFixed(2)+'</b></div>').join('');
 $('verdict').textContent=(max('torque')>budget?'Over budget':'Within budget')+' for this replay. The mount still fails.';
}
for(let k of ['grams','rail','budget','case'])$(k).oninput=plot;
$('reset').onclick=()=>{$('grams').value=75;$('rail').value=.25;$('budget').value=25;plot()};plot()
