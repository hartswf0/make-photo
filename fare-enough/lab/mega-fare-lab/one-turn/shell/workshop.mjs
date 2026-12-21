import * as T from '../ldraw/modules.min.mjs'
const $=id=>document.getElementById(id), V=(...a)=>new T.Vector3(...a)
const nav={
 guard:['Orbit','Inclined wheel','Two extra brick courses contain the upper layer. A stepped wall moves the downhill pool one stud inward at the center. It puts waiting balls over eight 3 × 3 stud openings. The upper port stays clear of the pile.'],
 coil:['Spiral','Three-turn funnel','Five 3298 slopes form a two-stage inlet. Six 11267 half-turn slides wrap around a tied mast and finish in a tiled catch bay.'],
 auger:['Auger','Stepped screw','A 32L axle carries 32 off-center Technic plates. Each is offset a quarter turn from its neighbor. Round axle plates lock the stack.'],
 cam:['Cam','Stepped deflector','A stationary yellow ledge reaches over the perforated wheel before the outlet. The LEGO steps approximate the cam profile.'],
 pair:['Counter-rotors','Opposed sweeps','Two 40-tooth gears at five studs between centers turn the paddles in opposite directions. Inspect the mesh from below.'],
 zipper:['Zipper','Eight lanes to one','A 34 × 48 stud deck steps eight lanes down to four, two and one. The outer lanes start three studs wide.'],
 drum:['Tumbler','Open-center drum','Eight 24121 quarter racks make two 140-tooth rings. Eight banks of six half liftarms join them across the opening.'],
 slow:['Orbit','Gentler index','The same 743 pieces run at 4.2 seconds per index instead of 3.5. Compare the fence contact with the standard speed. This load uses 20 mm balls.'],
 inner:['Orbit','Merged surfaces','Same short wall as the escape run. Combining flush faces into continuous surfaces changes the numerical result. Compare with the separate bricks.'],
 seam:['Orbit','Short wall','The guide aligns the pickup but a 19 mm ball can climb over the downhill wall. Choose 19 mm and Loss to inspect ball 24.'],
 small:['Orbit','Original pickup','At the bottom of the pool, waiting balls settle against the wall beyond the pickup line. The wheel keeps turning beneath them.'],
 wide:['Orbit','Oversize pickup','Four-stud openings improve capture but admit overlapping passengers. Check the paired exits and the contact at the fixed shelf.'],
 pitch:['Orbit','Outboard pickup','An alternative puts the 3 × 3 pockets one stud farther out on a larger wheel. Only the 20 mm load was tested.']
}
const driveText='Motor 21980 seats on two red 5L beams and six friction pins. Two 8-to-40 tooth stages turn the axle at 1/25 motor speed. The stand rests on its edges. Brace it before testing.'
const notes={coil:'Separate module. The top needs lateral bracing. Check slope transitions and slide width with a gauge ball before loading. No transfer to Orbit is fitted.',auger:'Direct drive on two face pins with a tiled support underneath. Supply the external hub separately. Check the flight gap before applying power.',pair:'Hand-driven test stand. These sweeps are side by side. A concentric tab ring and hopper remain open.',drum:'Hand-turned rotor only. Roller support, drive and discharge chute remain open.',zipper:'Static study shown inclined. Supply a rigid support. The steps can trap a ball where two lanes meet.',cam:'Horizontal test stand. Inspect shelf clearance with a ball by hand. No cam feed trial yet.'}
const names='Joy Curiosity Relief Awe Hope Pride Calm Delight Wonder Trust Amusement Gratitude Interest Courage Surprise Nostalgia Longing Sadness Fear Anger Frustration Disgust Envy Shame Guilt Boredom Anxiety Confusion Tenderness Excitement'.split(' ')
const paint=i=>'hsl('+Math.round((i*137.508+44)%360)+',78%,'+(45+10*(i%3))+'%)'
const fetchOK=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p+' '+r.status);return r}
const json=p=>fetchOK(p).then(r=>r.json()),unzip=async p=>new Response((await fetchOK(p)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
const canvas=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,6000),orbit=new T.OrbitControls(cam,canvas)
const pmrem=new T.PMREMGenerator(renderer)
scene.environment=pmrem.fromScene(new T.RoomEnvironment(),.04).texture
scene.environmentIntensity=.54
scene.add(new T.HemisphereLight(0xffffff,0xced9f0,.89))
const sun=new T.DirectionalLight(0xfff6e0,1.48);sun.position.set(4,9,6);scene.add(sun)
const root=new T.Group(),block=new T.Group(),balls=new T.Group()
root.add(block,balls);scene.add(root);block.scale.set(.4,-.4,.4)
const globe=new T.SphereGeometry(1,24,16)
const payload=names.map((name,i)=>{
 const m=new T.Mesh(globe,new T.MeshStandardMaterial({color:paint(i),roughness:.27}))
 m.userData.text='Ball '+(i+1)+' · '+name;balls.add(m);return m
})
let map,data,checks,tests,key,report,frames,token=0,play=false,time=0,dirty=true,cut=false,split=false,phase='whole',dim=200
const warning=new T.MeshBasicMaterial({color:'#ff3b13',transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false})
const picked=new T.Group()
root.add(picked)
picked.scale.copy(block.scale)
function markPart(id){
 picked.clear()
 if(!id)return
 for(const group of Object.values(layers))for(const mesh of group.children){
  const i=mesh.userData.names.findIndex(t=>t.startsWith('#'+id+' ·'))
  if(i<0)continue
  const overlay=new T.Mesh(mesh.geometry,warning)
  overlay.matrixAutoUpdate=false
  mesh.getMatrixAt(i,overlay.matrix)
  group.updateMatrix()
  overlay.matrix.premultiply(group.matrix)
  overlay.renderOrder=50
  picked.add(overlay)
  return
 }
}
let layers={},viewBox,baseAngle=0,focus=null
const geos={},mats={}
function geometry(p){
 if(geos[p])return geos[p]
 const s=map.parts[p],g=new T.BufferGeometry()
 for(const [attr,j] of [['position',1],['normal',2]]){
  const dest=new Float32Array(s.faces.reduce((a,x)=>a+x[j][1],0))
  let n=0
  for(let f of s.faces){const a=new Float32Array(data,...f[j]);dest.set(a,n);n+=a.length}
  g.setAttribute(attr,new T.Float32BufferAttribute(dest,3))
 }
 let off=0
 s.faces.forEach((f,i)=>{g.addGroup(off,f[1][1]/3,i);off+=f[1][1]/3})
 return geos[p]=g
}
function mat(c){
 const clear=+c===47
 return mats[c]??=new T.MeshStandardMaterial({side:T.DoubleSide,color:clear?'#a3c9d8':map.colors[c]||'#999999',roughness:.37,metalness:.025,transparent:clear,opacity:clear?.14:1,depthWrite:!clear})
}
const pilots={drive:[0,0,120],compound:[0,0,60],left:[-40,0,0],right:[60,0,0],screw:[0,-86,0]}
const driveSet=['drive','compound','wheel','motor','mount','bearing','braces','pins','screw','cradle','end','left','right']
const hidden={inner:['shelf','rim','fence','spacer','legs','feet'],cam:['shelf','rim','fence','spacer','legs','feet'],coil:['mast','tie','neck','hopper'],auger:['trough','deck'],drum:['rims'],pair:['beam','cap','side'],zipper:['deck','floor','ties']}
function assembly(mpd){
 for(let o of Object.values(layers))o.children.forEach(x=>{x.userData.ghost?.forEach(m=>m.dispose());x.dispose()})
 block.clear();layers={}
 let group='',batches={},idx=0
 function add(p,c,m,g,info){
  const o=layers[g]??=new T.Group()
  if(!o.parent){block.add(o);o.position.set(...(pilots[g]||[0,0,0]));o.userData.start=o.position.clone()}
  const batch=batches[g+'_'+p+'_'+c]??={g,p,c,items:[]}
  m.setPosition(V().setFromMatrixPosition(m).sub(o.position))
  batch.items.push([m,info])
 }
 for(let l of mpd.split(/\r?\n/)){
  if(l.startsWith('0 FILE '))group=l.slice(7,-4)
  if(!l.startsWith('1 ')||!l.endsWith('.dat'))continue
  const a=l.split(' '),p=a[14],c=+a[1],v=a.slice(2,14).map(Number),[x,y,z,A,B,C,D,E,F,G,H,I]=v
  const m=new T.Matrix4().set(A,B,C,x,D,E,F,y,G,H,I,z,0,0,0,1)
  const info='#'+(++idx)+' · '+p+' · '+map.parts[p].desc+' · '+group
  if(p==='21980.dat'){
   add('u9327c01.dat',c,m.clone(),group,info)
   add('47157.dat',4,m.multiply(new T.Matrix4().makeTranslation(0,26,-20)),key==='auger'?'screw':'drive',info+' / output')
  }else add(p,c,m,group,info)
 }
 if(idx!==checks[key].pieces)throw Error('MPD count mismatch')
 for(const {g,p,c,items} of Object.values(batches)){
  const mesh=new T.InstancedMesh(geometry(p),map.parts[p].faces.map(([code])=>mat(code==16?c:code)),items.length)
  items.forEach(([m],i)=>mesh.setMatrixAt(i,m))
  mesh.userData.names=items.map(q=>q[1]);layers[g].add(mesh)
 }
 $('groups').innerHTML='<option value="">All subassemblies</option>'+Object.entries(checks[key].groups).map(([g,n])=>'<option value="'+g+'">'+g+' · '+n+' pcs</option>').join('')
}
function layout(){
 markPart()
 const solo=$('groups').value
 for(const [g,o]of Object.entries(layers)){
  o.visible=solo?g===solo:phase==='drive'?driveSet.includes(g)&&(!cut||!['bearing','braces','end','cradle'].includes(g)):!cut||!(hidden[key]||hidden.inner).includes(g)
  for(const mesh of o.children){
   const fade=phase==='drive'&&['bearing','braces'].includes(g)
   if(!mesh.userData.solid)mesh.userData.solid=mesh.material
   if(fade&&!mesh.userData.ghost)mesh.userData.ghost=mesh.material.map(m=>{const c=m.clone();c.transparent=true;c.opacity=.055;c.depthWrite=false;return c})
   mesh.material=fade?mesh.userData.ghost:mesh.userData.solid
  }
  o.position.copy(o.userData.start)
  if(split){
   const centers=Object.keys(layers),i=centers.indexOf(g)-(centers.length-1)/2
   if(key==='auger')o.position.z+=i*104
   else if(key==='coil')o.position.x+=i*108
   else if(key==='drum')o.position.y+=i*190
   else o.position.y+=({feet:490,legs:350,rack:330,battery:320,motor:265,mount:182,bearing:115,braces:115,cup:125,drive:105,wheel:105,compound:105,bed:0,rotor:-116,spacer:-130,shelf:-240,cam:-305,fence:-365,rim:-445}[g]??-i*100)
  }
 }
 $('label').textContent=solo?'Isolated · '+solo+' · '+checks[key].groups[solo]+' elements':phase==='drive'&&layers.drive?(cut?'Input 8T → 40T + 8T → output 40T':'Six pins · two red beams · supports ghosted'):split?'Exploded by subassembly · joints separated':cut?'Cutaway · some elements hidden':'Drag to rotate · pinch to zoom · tap any brick'
 balls.visible=!!report&&!split&&phase!=='drive'&&!solo
 for(const [id,on]of Object.entries({open:cut,apart:split,gear:phase==='drive',face:phase==='top',reset:phase==='whole'&&!split&&!solo&&!cut}))$(id).classList.toggle('on',on)
 root.updateMatrixWorld(true);viewBox=new T.Box3()
 for(let o of Object.values(layers))if(o.visible)viewBox.expandByObject(o)
 const aim=viewBox.getCenter(V()),s=viewBox.getSize(V())
 let dir=phase==='top'?V(0,1,.0001).applyAxisAngle(V(1,0,0),baseAngle):phase==='drive'?V(-.6,-.82,1):key==='coil'?V(.7,.45,1):key==='drum'?V(.35,.2,1):V(.69,.68,1)
 if(phase==='drive'&&layers.drive){dir=V(-.85,-.5,.56).applyAxisAngle(V(1,0,0),baseAngle);aim.copy(V(0,-45,26).applyAxisAngle(V(1,0,0),baseAngle))}
 cam.position.copy(aim).addScaledVector(dir.normalize(),1600);orbit.target.copy(aim);cam.zoom=1;orbit.update();cam.updateMatrixWorld(true)
 const box=new T.Box3()
 for(let o of Object.values(layers))if(o.visible)for(let mesh of o.children){
  const tr=new T.Matrix4()
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,tr);tr.premultiply(mesh.matrixWorld).premultiply(cam.matrixWorldInverse)
   const geo=mesh.geometry;if(!geo.boundingBox)geo.computeBoundingBox()
   box.union(geo.boundingBox.clone().applyMatrix4(tr))
  }
 }
 const wh=box.getSize(V()),shift=box.getCenter(V());shift.z=0;shift.applyQuaternion(cam.quaternion)
 cam.position.add(shift);orbit.target.add(shift);orbit.update()
 dim=wh
 resize()
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight,ar=w/h
 renderer.setSize(w,h,false)
 const half=(Math.max((dim.y||320)/(1-104/h),(dim.x||320)*1.1/ar))/2
 Object.assign(cam,{left:-half*ar,right:half*ar,top:half,bottom:-half})
 cam.updateProjectionMatrix();dirty=true
}
new ResizeObserver(resize).observe($('stage'))
orbit.addEventListener('change',()=>dirty=true)
let xy
canvas.onpointerdown=e=>xy=[e.clientX,e.clientY]
canvas.onpointerup=e=>{
 if(!xy||Math.hypot(e.clientX-xy[0],e.clientY-xy[1])>5)return
 const r=canvas.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},cam)
 const hit=ray.intersectObjects([...Object.values(layers).filter(o=>o.visible),...(balls.visible?payload.filter(o=>o.visible):[])],true)[0]
 if(hit)$('label').textContent=hit.object.userData.text||hit.object.userData.names[hit.instanceId]
}
function showMotion(){
 const ix=report?Math.max(0,Math.min(frames.length/91-1,Math.round(30*time)-1))*91:0
 const a=report?frames[ix]/1000:time*Math.PI/4
 for(const [g,o]of Object.entries(layers)){
  const v=({drive:25,compound:-5,wheel:1,rotor:1,left:1,right:-1}[g]??(key==='drum'?1:0))*a
  o.rotation.set(g==='screw'?a:0,v,0)
 }
 if(report){
  payload.forEach((b,i)=>{
   const n=ix+1+3*i;b.visible=frames[n]!==32767
   if(b.visible)b.position.set(frames[n]/10,frames[n+1]/10,frames[n+2]/10)
   b.scale.setScalar((report.d||19+i%2)/2);b.material.emissive.setHex(!play&&focus===i+1?0x975425:0)
  })
  const catches=report.catches.filter(q=>q[1]<=time),last=catches.at(-1)
  $('event').textContent=catches.length+' / 30 caught  ·  '+(last?'Last ball '+last[0]+' / '+names[last[0]-1]:'Starting load')+'  ·  '+(a*180/Math.PI).toFixed(1)+'°'
  if($('tray').dataset.n!==String(catches.length)){
   $('tray').dataset.n=catches.length
   Array.from($('tray').children).forEach((el,i)=>el.classList.toggle('gone',catches.some(q=>q[0]===i+1)))
  }
 }else $('event').textContent=key==='zipper'||key==='coil'?'Static subassembly  /  drag to orbit':'Kinematic preview  /  '+Math.round(a*180/Math.PI)+'°  /  no ball test'
 $('seek').value=time;$('clock').textContent=report?time.toFixed(1)+' s':Math.round(a*180/Math.PI)+'°'
 dirty=true
}
function toggle(p){play=p;dirty=true;if(p){focus=null;markPart();if($('label').textContent.startsWith('Ball '))$('label').textContent='Tap a brick for its LDraw number'}$('play').textContent=p?'Pause':'Play'}
function seek(t){time=Math.max(0,Math.min(+$('seek').max,t));showMotion()}
function jump(t,id){
 toggle(false);markPart();focus=id
 if(id&&(phase==='drive'||split||cut||$('groups').value)){
  phase='whole';split=cut=false;$('groups').value='';layout()
 }
 seek(t)
 if(!id){$('label').textContent='Tap a brick for its LDraw number';return}
 let msg='Ball '+id+' · '+names[id-1]+' · '+t.toFixed(2)+' s'
 if(t===report.worst.t&&['guard','seam','wide','small','slow'].includes(key)&&Array.isArray(report.worst.other)){
  const part=report.worst.other[0]
  markPart(part);msg+=' · #'+part+' '+report.worst.other[1]
 }
 $('label').textContent=msg
}
function evidence(){
 const {catches,exits,prime,blank,double,lost,worst,interval}=report
 $('stats').innerHTML=[[catches.length+'/30','caught'],[blank.length,'empty¹'],[double.length,'multi']].map(([a,b])=>'<div><b>'+a+'</b><small>'+b+'</small></div>').join('')
 $('note').textContent='¹ Excludes '+prime+' startup index'+(prime>1?'es':'')+'. '+lost.length+' lost. Closest exits '+interval.toFixed(3)+' s apart. Peak overlap '+worst.dep.toFixed(2)+' mm at '+(Array.isArray(worst.other)?worst.other[1]:'ball')+'.'+(worst.dep>1?' Over 1 mm. Inspect before accepting.':'')
 const add=(label,t,id)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>jump(t,id);$('jump').append(b)}
 $('jump').replaceChildren()
 if(key==='guard'&&report.d===19)add('At 9.08 s',9.08,24)
 if(blank.length)add('Miss '+blank[0],.7+(blank[0]-.55)*report.tick)
 if(double.length)add('Double '+double[0],exits.find(q=>Math.floor((q[1]-.7)/report.tick)+1===double[0])[1]-.14)
 if(lost.length)add('Loss',lost[0][1]-.15,lost[0][0])
 add('Peak contact',worst.t,worst.id);add('Last catch',catches.at(-1)[1]-.15,catches.at(-1)[0])
 $('tray').innerHTML='';$('tray').dataset.n=''
 names.forEach((name,i)=>{
  const b=document.createElement('button'),q=exits.find(e=>e[0]===i+1)
  b.innerHTML='<span style="background:'+paint(i)+'"></span>'+(i+1)+' '+name
  b.onclick=()=>jump(q?q[1]-.35:report.duration,i+1)
  $('tray').append(b)
 })
}
async function load(k,d=20,mode='whole'){
 const mine=++token
 toggle(false);$('label').textContent='Loading '+k+'.mpd…'
 if(!Object.hasOwn(nav,k))k='guard'
 if(![0,19,20].includes(d)||k==='pitch'||k==='slow')d=20
 const model=k==='slow'?'guard':k==='seam'?'inner':k,sim=!!tests[k+d]
 const [mpd,bytes]=await Promise.all([fetchOK(model+'.mpd').then(r=>r.text()),sim?unzip(k+d+'.bin'):null])
 if(mine!==token)return
 key=k;focus=null;time=0;report=tests[k+d];phase=mode==='peak'?'whole':mode;cut=split=false
 if(sim){
  frames=new Int16Array(bytes)
  for(let i=91;i<frames.length;i++)frames[i]+=frames[i-91]
  if(frames.length!==91*Math.round(report.duration*30))throw Error('Replay length mismatch')
  evidence()
 }
 baseAngle=report?.tilt??(k==='drum'?Math.PI/2:k==='zipper'?.52:0)
 root.rotation.x=baseAngle
 assembly(mpd)
 for(const id of ['balllist','choices','evidence'])$(id).hidden=!sim
 $('gear').hidden=!layers.motor&&!layers.left
 $('run').hidden=k==='zipper'||k==='coil'
 $('revision').value=k;$('size').disabled=k==='pitch'||k==='slow';$('size').value=d
 $('count').textContent=checks[k].pieces+' PIECES  /  '+checks[k].parts.length+' PART TYPES'
 $('heading').textContent=nav[k][1];$('desc').textContent=nav[k][2];$('explain').textContent=notes[k]||driveText
 $('checks').textContent=checks[k].edges.length+' candidate joints link '+checks[k].pieces+' elements in one nominal component. '
 for(const id of ['mpd','csv'])$(id).href=model+'.'+id
 for(const b of $('models').children)b.classList.toggle('on',b.dataset.k===(sim?'guard':k))
 $('label').textContent='Drag to rotate · pinch to zoom · tap any brick'
 $('seek').max=report?.duration||8
 history.replaceState(null,'','#'+k+'-'+d+(phase==='drive'?'-drive':''))
 showMotion();layout()
 if(sim&&mode==='peak')history.replaceState(null,'','#'+k+'-'+d+'-peak')
 if(sim&&mode!=='drive'){if(k==='seam'&&d===19)jump(9.08,24);else if(mode==='peak')jump(report.worst.t,report.worst.id);else seek(5.5)}
 if(mode!=='peak'&&!(k==='seam'&&d===19)&&!$('run').hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches)toggle(true)
}
function fail(e){console.error(e);$('label').textContent='Load failed · '+e.message}
function choose(...a){load(...a).catch(fail)}
for(const [k,[name]]of Object.entries(nav).slice(0,7)){
 const b=document.createElement('button');b.textContent=name;b.dataset.k=k;b.onclick=()=>choose(k);$('models').append(b)
}
$('groups').onchange=()=>{split=cut=false;phase='whole';layout()}
for(const id of ['reset','face','gear','open','apart'])$(id).onclick=()=>{
 if(!key)return
 $('groups').value=''
 if(id==='open'){cut=!cut;split=false}
 else if(id==='apart'){split=!split;cut=false;phase='whole';if(split)toggle(false)}
 else{phase=id==='face'?'top':id==='gear'?'drive':'whole';cut=split=false}
 history.replaceState(null,'','#'+key+'-'+$('size').value+(phase==='drive'?'-drive':''))
 layout()
}
$('play').onclick=()=>{if(time>=+$('seek').max)seek(0);toggle(!play)}
$('seek').oninput=e=>jump(+e.target.value)
$('size').onchange=()=>choose(key,+$('size').value)
$('revision').onchange=()=>choose($('revision').value,$('revision').value==='seam'?19:+$('size').value)
let now=performance.now()
function animate(t){
 const dt=Math.min(.12,(t-now)/1000);now=t
 if(play&&!document.hidden){
  seek(time+dt*+$('speed').value)
  if(time>=+$('seek').max){if(report)toggle(false);else seek(0)}
 }
 if(dirty){
  renderer.render(scene,cam);dirty=false
  const marker=$('target'),b=payload[focus-1]
  marker.hidden=!(balls.visible&&b?.visible&&!play)
  if(!marker.hidden){
   const p=b.getWorldPosition(V()).project(cam)
   marker.style.left=(p.x+1)*50+'%';marker.style.top=(1-p.y)*50+'%'
   marker.style.width=marker.style.height=Math.max(22,canvas.clientHeight*cam.zoom*2*b.scale.x/(cam.top-cam.bottom)+10)+'px'
  }
 }
 requestAnimationFrame(animate)
}
async function init(){
 ;[map,data,checks,tests]=await Promise.all([json('partmap.json'),unzip('faces.bin'),json('checks.json'),json('tests.json')])
 checks.seam=checks.inner;checks.slow=checks.guard
 const [k,d,mode]=location.hash.slice(1).split('-')
 await load(k||'guard',d==null?20:+d,mode==='drive'&&['slow','guard','inner','seam','small','wide','pitch','cam','auger','pair'].includes(k)?'drive':mode==='peak'?'peak':'whole')
 requestAnimationFrame(animate)
}
init().catch(fail)
