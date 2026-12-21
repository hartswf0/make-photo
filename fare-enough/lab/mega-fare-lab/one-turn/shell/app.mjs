import * as T from '../ldraw/modules.min.mjs'
import {keys,design,defaults,funnel} from './model.mjs'
import {loadParts,build,sketch,colors,mats} from './rig.mjs'
const $=id=>document.getElementById(id),em=[["Joy","#ffb900"],["Calm","#00a39e"],["Curiosity","#8254e8"],["Fear","#f15b3a"],["Hope","#1676ec"],["Sadness","#223d99"],["Anger","#bc183b"],["Relief","#55bc82"],["Awe","#a837ab"],["Gratitude","#9ba326"],["Envy","#477027"],["Pride","#5b36b7"],["Surprise","#f98416"],["Grief","#495267"],["Amusement","#eb408e"],["Shame","#91275d"],["Trust","#0084b0"],["Anxiety","#bb653b"],["Love","#e91965"],["Disgust","#767322"],["Anticipation","#44c2ec"],["Frustration","#b72a15"],["Delight","#fddd39"],["Guilt","#863c34"],["Compassion","#f094a0"],["Loneliness","#434873"],["Excitement","#f44015"],["Contentment","#0e7856"],["Nostalgia","#b28be2"],["Wonder","#4e46ec"]]
const names=['Shell','Auger','Cam disc','Spiral rotor','Zipper','Twin drums']
const titles=['The shell feeder','Angled screw','Cam & disc','Spiral & tabs','Eight into one','Twin tumblers']
const data=[
 ['01 / INDEXED DELIVERY','A growing spiral feeds two stops. A 120 mm wheel lifts one ball at a time from the bottom of its 45° face.'],
 ['02 / HELICAL LIFT','A rotating flight advances the queue up a narrow trough. An overhead lip limits the height of the departing layer.'],
 ['03 / ROTARY PICKUP','Twelve pockets rotate under a fixed egg-shaped guide. The lobe pushes high riders toward the center before the opening.'],
 ['04 / ACTIVE FEED','An inner spiral and twelve outer tabs turn in opposite directions. Watch the narrow gap between their tips.'],
 ['05 / GRAVITY MERGE','Eight single-file inlets feed three levels of Y junctions. Short divider tips and staggered gates give the first branch a head start.'],
 ['06 / RIM DRIVE','Two shaftless wheels rotate in opposite directions. The front transfers to the rear through a port high on the right. The second exits on the left.']]
const archive={shell20:[30,.8826],shell0:[30,.8591],auger19:[30,3.3064],auger20:[29,5.36],disc19:[30,.5101],rotor20:[13,9.3802],merge19:[16,1.1206],merge20:[16,.9356],drums19:[30,10.4155]}
const scene=new T.Scene(),renderer=new T.WebGLRenderer({canvas:$('screen'),antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
const cam=new T.OrthographicCamera(-200,200,200,-200,1,3000),ctl=new T.OrbitControls(cam,$('screen'))
ctl.minZoom=.35;ctl.maxZoom=8
const env=new T.RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.43;env.dispose();pm.dispose()
const sun=new T.DirectionalLight(0xfff9ed,2.1);sun.position.set(-300,440,180)
const rim=new T.DirectionalLight(0xd2f0ff,1.32);rim.position.set(230,180,-250)
scene.add(sun,rim,new T.HemisphereLight(0xffffff,0xb7bbd2,1.26))
let model,rig,key,idx,d,t=0,span=515,playing=false,peek=false,view='home',preview=false,end,opts={},worker=null,run,frames,used=0,driveReady=false,dirty=true
const move=()=>{dirty=true}
ctl.addEventListener('change',move)
function resize(){
 let w=$('screen').clientWidth,h=$('screen').clientHeight
 renderer.setSize(w,h,false)
 let b=span/2*Math.max(1,(view==='home'&&!idx?.59:1)*h/w)
 cam.top=b;cam.bottom=-b;cam.right=b*w/h;cam.left=-cam.right;cam.updateProjectionMatrix();move()
}
function cut(){
 $('clear').classList.toggle('on',peek)
 for(let [k,m] of Object.entries(mats)){
 if(!colors[k])continue
 const hide=(peek&&['bed','clear','glass','metal','hub'].includes(k))||(view==='motor'&&['bed','metal','hub','clear','glass'].includes(k))
 m.opacity=hide?(k==='clear'?.015:.115):k==='clear'?.13:k==='glass'?.065:1
 m.transparent=m.opacity<1;m.depthWrite=!m.transparent;m.needsUpdate=true
 }
 move()
}
function look(v='home',point=null){
 view=v;cam.zoom=1
 let pos=[.69,.5,1],f=model.focus
 span=model.span*1.12
 if(!idx){
 pos=[.55,.28,1]
 if(v==='gate'){f=[16,82,43];span=127;pos=[.32,.43,1]}
 if(v==='wheel'){f=[0,0,0];span=184;pos=[.12,1,1]}
 if(v==='motor'){f=[-26,-39,-31];span=163;pos=[.18,-.63,-1]}
 if(v==='catch'){f=[0,12,-38];span=132;pos=[1,.25,-.1]}
 if(preview){f=[0,140,0];span=670}
 }else if(key==='merge')pos=[.12,.44,1]
 else if(idx===2||idx===3)pos=[.15,1,.42]
 else if(idx===5)pos=[.46,.72,1]
 if(point){f=point;span=124;pos=idx?pos:[.55,.91,1]}
 ctl.target.set(...f);cam.position.copy(ctl.target).add(new T.Vector3(...pos).normalize().multiplyScalar(920))
 ctl.update();resize()
 for(let b of ['home','gate','motor','wheel'])$(b).classList.toggle('on',v===b)
 cut()
}
function rebuild(){
 if(rig){scene.remove(rig.root);rig.dispose()}
 model=design(key,opts);rig=build(model,key,d,em,preview);scene.add(rig.root);move()
}
function draw(){
 let pos=[]
 if(run&&used){
 const i=Math.min(Math.max(0,(t-1/run.hz)*30),used/90-1),l=Math.floor(i),r=Math.min(l+1,used/90-1),f=i-l
 for(let j=0;j<30;j++){
 let a=90*l+3*j,b=90*r+3*j
 if(frames[a]===32767)continue
 if(frames[b]===32767)b=a
 pos[j]=[0,1,2].map(h=>.1*(frames[a+h]+(frames[b+h]-frames[a+h])*f))
 }
 $('load').textContent=run.exits.filter(x=>x[1]<=t+.0001).length+' / 30 '+(idx||opts.fast?'out':'caught')
 }else if(!idx&&!preview&&!opts.fast)pos=em.map((_,j)=>sketch(j,t,d))
 else if(!preview&&t===0)pos=model.B
 rig.frame(t,pos);$('time').textContent=t.toFixed(2)+' s';$('timebar').value=t
 renderer.render(scene,cam);dirty=false
}
function play(v){playing=v&&!preview;$('play').textContent=playing?'Pause':'Play';move()}
function stop(){worker?.terminate();worker=null;$('run').textContent='Run contact test';$('prog').hidden=true}
function note(){
 let a=archive[key+d],count=a?.[0],peak=a?.[1],hz=idx?720:960
 if(opts.fast){count=30;peak=opts.old?(d===20?2.423:2.602):d===20?.7677:d===19?.8722:.7716;hz=960}
 if(preview){count=peak=hz=undefined}
 if(run){count=run.exits.length;peak=run.peak;hz=run.hz}
 $('mode').textContent=preview?'GEOMETRY ONLY':run?(run.done?'CONTACT REPLAY':'CONTACT TEST'):idx||opts.fast?'DRIVE PREVIEW':'ILLUSTRATION'
 $('load').textContent=preview?'PREVIEW':(d||'19 + 20')+' mm'
 $('total').textContent=count==null?'—':count+' / 30'
 $('metric').textContent=(run?'test ':'prior ')+(idx||opts.fast?'crossings':'catches')
 $('depth').textContent=peak==null?'—':peak.toFixed(3);$('clock').textContent=hz||'—'
 $('note').classList.toggle('alert',peak>1||!!run?.lost.length||(!run||run.done)&&count<30)
 let msg=!idx?'A catch needs 100 ms at rest in the tray. The tray is cleared after each catch.':idx===4?'Both earlier runs stalled after 16 exits. Inspect the right branch near the final Y.':'Outlet crossings only. These tests do not confirm single deliveries.'
 if(!a)msg='No archived result for this size. Run the contact test to generate a new trace.'
 if(opts.fast)msg=opts.old?'Earlier fast cycle with a curved contact mesh and no tray. The wall overlap invalidates the count.':'Revised wall at the same fast cycle. Counts are crossings only. This speed exceeds the proposed drive profile.'
 if(peak>1)msg='Rejected above 1 mm overlap. '+msg
 if(run)msg=(run.done?'Complete. ':'Computing. ')+run.left.length+' in rig, '+run.lost.length+' escaped. '+(run.fault?'Peak at '+run.fault.t.toFixed(3)+' s on ball '+(run.fault.id+1)+' · '+run.fault.contact+'. ':'')+(peak>1?'Rejected above 1 mm.':'')
 $('note').textContent=preview?'Design preview. Reset to test the original dimensions.':msg
 for(let id of ['run','reset','play','timebar','speed','motor','gate','wheel'])$(id).disabled=preview
 $('first').hidden=$('last').hidden=preview||(!run&&(!!idx||opts.fast))
 $('first').disabled=$('last').disabled=run&&!run.exits.length
 $('first').textContent=idx||opts.fast?'First exit':'First catch'
 $('last').textContent=run&&run.exits.length<30?'Latest exit':'Last ball'
 $('bad').hidden=!!idx||preview||d===0;$('bad').textContent=opts.old?'Slow catch':'Old rim';$('fast').hidden=!!idx||preview;$('fast').textContent=opts.fast&&!opts.old?'Slow catch':'Fast rim'
 $('peak').disabled=!run?.fault;$('log').disabled=!run
 $('swatches').hidden=$('feel').hidden=preview
}
function select(k,size,options={},edit=false){
 stop();key=k;idx=keys.indexOf(k);d=size;preview=edit;opts=options;peek=false;run=null;used=0;frames=null
 end=idx||opts.fast?8:103;t=0;$('timebar').max=end
 $('type').textContent=data[idx][0];$('title').textContent=titles[idx];$('intro').textContent=data[idx][1]
 for(let id of ['gate','wheel','motor','param'])$(id).hidden=!!idx
 for(let i of [0,19,20])$('d'+i).classList.toggle('on',d===i)
 for(let [i,b] of [...$('rigs').children].entries())b.classList.toggle('on',i===idx)
 $('speed').value=idx||opts.fast?1:4
 $('feel').textContent='Tap a color to identify a ball.'
 for(let id of ['W','D','T']){$(id).value=opts[id]??defaults[id];$(id.toLowerCase()+'Val').textContent=$(id).value}
 rebuild();note();look()
 $('ticker').textContent=edit?'Design only.':idx||opts.fast?'Empty drive preview. Run the contact test for 30 moving balls.':'Illustrated paths. Run the contact test to calculate motion and catches on this device.'
 play(!matchMedia('(prefers-reduced-motion: reduce)').matches)
 history.replaceState(null,'','#'+key+'-'+d)
 draw()
}
function start(){
 if(worker){stop();$('ticker').textContent='Stopped. The partial trace is available for inspection.';return}
 t=0;used=0;run=null;frames=new Int16Array((model.limit*30+4)*90);play(true)
 $('prog').hidden=false;$('prog').value=0;$('run').textContent='Stop test'
 $('ticker').textContent='Starting the contact solver…'
 let w=worker=new Worker('./trial.mjs',{type:'module'})
 function error(msg){stop();play(false);$('ticker').textContent='Solver stopped. '+msg}
 w.onerror=e=>error(e.message||'Check browser support for module workers and WebAssembly.')
 w.onmessage=e=>{
  if(worker!==w)return
  if(e.data.error)return error(e.data.error)
  let {frames:chunk,...r}=e.data
  frames.set(chunk,used);used+=chunk.length;run=r;end=(used/90-1)/30+1/r.hz;t=Math.min(t,end)
  $('timebar').max=end;$('prog').value=r.t/model.limit;note();move()
  $('ticker').textContent=(r.done?'Replay ready. ':'Solving through '+r.t.toFixed(1)+' s. ')+(idx||opts.fast?'Counted at the outlet.':'The tray clears after 100 ms of settling.')
  if(r.done)stop()
 }
 w.postMessage({key,d,opts})
}
function jump(last){
 if(run&&!run.exits.length)return
 const ts=run?run.exits.at(last?-1:0)[1]:last?102.2:15.2
 t=Math.max(0,ts-(idx?1:3));$('speed').value=1
 if(!idx)look(last?'wheel':'catch')
 play(true)
}
for(let [j,k] of keys.entries()){
 let b=document.createElement('button');b.innerHTML='<span>0'+(j+1)+'</span>'+names[j];$('rigs').append(b)
 b.onclick=()=>{select(k,d);if(idx)start();b.scrollIntoView({block:'nearest',inline:'center'})}
 for(let size of [19,20,0]){
 let a=archive[k+size],r=$('report').insertRow()
 r.innerHTML='<td><button>'+names[j]+' ↗</button></td><td>'+(size||'19 + 20')+' mm</td><td>'+(j?'Port':'Catch')+'</td><td>'+(a?.[0]??'—')+'</td><td>'+(a?a[1].toFixed(3)+' mm':'—')+'</td><td>'+(!a?'Untested here':a[1]>1?'Rejected':a[0]!==30?'Incomplete':'Completed')+'</td>'
 r.querySelector('button').onclick=()=>{select(k,size);start();window.scrollTo(0,0)}
 }
}
em.forEach(([name,c],i)=>{let b=document.createElement('button');b.title=(i+1)+' '+name;b.setAttribute('aria-label',b.title);b.style.setProperty('--col',c);b.onclick=()=>{
 let exit=run?.exits.find(a=>a[0]===i)
 $('feel').textContent='#'+(i+1)+' · '+name+(exit?' · '+exit[1].toFixed(3)+' s':'')
 if(exit||!run&&!idx&&!opts.fast){t=Math.max(0,(exit?exit[1]:15.2+3*i)-2.6);play(true)}
 };$('swatches').append(b)})
for(let i of [0,19,20])$('d'+i).onclick=()=>{select(key,i);if(idx)start()}
for(let v of ['gate','home','wheel','motor'])$(v).onclick=()=>{look(v);if(v==='motor'||v==='gate')$('speed').value=v==='motor'?.5:1;if(v==='motor'&&!driveReady)$('ticker').textContent='Simplified drive. LDraw geometry unavailable.'}
$('clear').onclick=()=>{peek=!peek;cut()}
$('timebar').oninput=e=>{play(false);t=+e.target.value;draw()}
$('play').onclick=()=>{if(t>=end)t=0;play(!playing)}
$('reset').onclick=()=>{t=0;play(true)}
$('first').onclick=()=>jump(false);$('last').onclick=()=>jump(true)
$('peak').onclick=()=>{t=Math.max(0,run.fault.t-.25);$('speed').value=.15;look('peak',run.fault.pos);peek=true;cut();play(true)}
$('bad').onclick=()=>{select(key,d,opts.old?{}:{fast:true,old:true});if(opts.fast)start()}
$('fast').onclick=()=>{select(key,d,opts.fast&&!opts.old?{}:{fast:true});if(opts.fast)start()}
$('run').onclick=start
for(let id of ['W','D','T'])$(id).oninput=()=>select('shell',d,{W:+$('W').value,D:+$('D').value,T:+$('T').value},true)
$('restore').onclick=()=>select('shell',d)
function save(name,data,type){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('stl').onclick=()=>save('Shell-23.stl',stl(funnel({...defaults,...opts})),'model/stl')
$('log').onclick=()=>save(key+'-'+d+'.json',JSON.stringify({...run,emotions:em,fps:30,scaleMM:.1,hiddenX:32767,trace:Array.from(frames.subarray(0,used))}),'application/json')
window.onresize=resize
const [choice,diam,action]=location.hash.slice(1).split('-')
select(keys.includes(choice)?choice:'shell',[0,19,20].includes(+diam)?+diam:20)
$('fail').hidden=true
if(idx||action==='run')start();if(['motor','gate','wheel'].includes(action))$(action).onclick()
loadParts().then(()=>{driveReady=true;if(!idx){rebuild();cut();if(!worker&&!run&&view==='motor')$('ticker').textContent='Two 8T to 40T stages. The red markers show rotation.'}}).catch(()=>{})
let prior=0
function tick(now){
 if(playing&&(!worker||run)){
 t=Math.min(end,t+Math.min(.06,(now-prior)/1000)*Number($('speed').value))
 if(t>=end&&!worker)play(false)
 move()
 }
 if(dirty)draw()
 prior=now;requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
export function stl({points,faces}){
 let b=new ArrayBuffer(84+50*faces.length),v=new DataView(b),p=84
 v.setUint32(80,faces.length,true)
 function write(x){v.setFloat32(p,x,true);p+=4}
 for(let f of faces){
 const [a,c,d]=f.map(i=>points[i]),u=c.map((x,i)=>x-a[i]),w=d.map((x,i)=>x-a[i])
 let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)
 if(!l)throw Error("Degenerate section")
 for(let x of n)write(x/l)
 for(let [x,y,z] of [a,c,d]){write(x);write(-z);write(y-83)}
 p+=2
 }
 return b
}