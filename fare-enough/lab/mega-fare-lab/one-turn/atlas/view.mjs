import * as T from '../ldraw/modules.min.mjs'
const $=x=>document.getElementById(x),canvas=$('scene'),scene=new T.Scene(),camera=new T.OrthographicCamera(-500,500,500,-500,1,6000),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(location.search.includes('embed')?.6:1.3,devicePixelRatio))
const controls=new T.OrbitControls(camera,canvas)
controls.maxZoom=45;controls.minZoom=.08
const sun=new T.DirectionalLight(0xfff6e8,2.35);sun.position.set(250,550,420)
const rim=new T.DirectionalLight(0xf5faff,1.55);rim.position.set(-210,210,-330)
scene.add(sun,rim,new T.HemisphereLight(0xfffcf7,0xd7e1eb,1.48))
const rm=new T.RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
scene.environment=pm.fromScene(rm,.04).texture;scene.environmentIntensity=.43;pm.dispose();rm.dispose()
const root=new T.Group();root.scale.set(1,-1,1);scene.add(root)
const ground=document.createElement('canvas');ground.width=ground.height=256
let g=ground.getContext('2d'),grad=g.createRadialGradient(128,128,24,128,128,125);grad.addColorStop(0,'#11273b80');grad.addColorStop(1,'#11273b00');g.fillStyle=grad;g.fillRect(0,0,256,256)
const shade=new T.Mesh(new T.PlaneGeometry(2550,2300),new T.MeshBasicMaterial({map:new T.CanvasTexture(ground),transparent:true,depthWrite:false}))
shade.position.set(0,-763,135);shade.rotation.x=-Math.PI/2;scene.add(shade)
const fluid=new T.Group();root.add(fluid)
const partCache=new Map(),matCache=new Map(),groups={},meshes=[],v=new T.Vector3(),mat=new T.Matrix4()
const params=new URLSearchParams(location.search),demo=params.has('demo'),embedded=params.has('embed'),place={}
let data,buf,view=0,cut=false,time=0,pace=1,run=true,dirty=true
const get=async (n,how='json')=>{let f=await fetch(n);if(!f.ok)throw Error(n);return f[how]()}
function material(code,ghost=false){
 const id=code+' '+ghost
 if(!matCache.has(id)){
  let clear=String(code)==='47'
  let m=ghost?new T.MeshBasicMaterial({color:0x5aa1ba,transparent:true,opacity:.033,depthWrite:false}):new T.MeshStandardMaterial({color:new T.Color(({0:'#1b2023',4:'#ce1822',15:'#f9f7ef',3:'#007d78',72:'#424952',14:'#ffae14',47:'#aec9d5'})[code]||data.colors[code]||'#414950'),metalness:.035,roughness:.37,transparent:clear,opacity:clear?.032:1,depthWrite:!clear})
  matCache.set(id,m)
 }
 return matCache.get(id)
}
function geo(n){
 if(partCache.has(n))return partCache.get(n)
 let d=data.parts[n],out=[]
 for(let [code,p,r] of d.faces){
  let b=new T.BufferGeometry()
  for(let [k,x] of [['position',p],['normal',r]])b.setAttribute(k,new T.Float32BufferAttribute(new Float32Array(buf,...x),3))
  if(/^(Brick|Plate|Tile) +\d+ x +\d+( x +\d+)?( |$)/.test(d.desc)&&!/with|Round|Technic|Modified/.test(d.desc)){
    b.computeBoundingBox()
    const {min,max}=b.boundingBox,p=b.attributes.position.array,shell=[]
    for(let i=0;i<p.length;i+=9){
      let ok=false
      for(let j=0;j<3;j++){
        let q=p[i+j]
        if(q===p[i+j+3]&&q===p[i+j+6]&&(q===min.getComponent(j)||q===max.getComponent(j)||j===1&&q===0))ok=true
      }
      if(ok||Math.min(p[i+1],p[i+4],p[i+7])<0&&d.desc.startsWith('Plate')&&max.x*max.z<1250)shell.push(i/3,i/3+1,i/3+2)
    }
    b.setIndex(shell)
  }
  out.push([code,b])
 }
 const edge=new T.BufferGeometry()
 edge.setAttribute('position',new T.Float32BufferAttribute(d.edges.flatMap(x=>[...new Float32Array(buf,...x)]),3))
 if(/^(Brick|Plate|Tile) +\d+ x +\d+/.test(d.desc)&&!/with|Round|Technic|Modified/.test(d.desc)){
   const {min:a,max:b}=out[0][1].boundingBox
   const line=[]
   for(const y of [0,b.y])for(const [x,z] of [[a.x,a.z],[b.x,b.z]])line.push(a.x+b.x-x,y,z,x,y,z,x,y,z,x,y,a.z+b.z-z,x,0,z,x,b.y,z)
   edge.setAttribute('position',new T.Float32BufferAttribute(line,3))
 }
 partCache.set(n,[out,edge]);return [out,edge]
}
function assemble(s){
 let name,buckets=new Map(),lead=[]
 function add(group,n,c,m){
  let id=group+' '+n+' '+c
  if(!buckets.has(id))buckets.set(id,{group,n,c,ms:[]})
  buckets.get(id).ms.push(m)
 }
 for(let l of s.split('\n')){
  const a=l.split(' ')
  if(l.startsWith('0 FILE ')){name=a[2].split('.')[0];continue}
  if(a[0]==='3'){lead.push(...a.slice(2).map(Number));continue}
  if(a[0]!=='1')continue
  if(embedded&&!['front','hold','frontDrive','holdDrive','lane','motors','Bank','Runway','Edge','Lip','Riser'].includes(name)&&!a[14].endsWith('.ldr'))continue
  const [x,y,z,A,B,C,D,E,F,G,H,I]=a.slice(2,14).map(Number)
  let m=new T.Matrix4().set(A,B,C,x,D,E,F,y,G,H,I,z,0,0,0,1)
  if(a[14].endsWith('.ldr')){place[a[14].split('.')[0]]=m;continue}
  if(a[14]==='26913.dat'){
   add(name,'29125c01.dat','71',m)
   add(z>500?'frontDrive':'holdDrive','47157.dat','4',m.clone().multiply(new T.Matrix4().makeTranslation(0,34,-60)))
  }else if(a[14]==='21980.dat'){
   add(name,'u9327c01.dat','71',m)
   add('pinion','47157.dat','4',m.clone().multiply(new T.Matrix4().makeTranslation(0,26,-20)).multiply(new T.Matrix4().makeRotationZ(motion.moving.pinion.ratio===-5?-Math.PI/8:0)))
  }else add(name,a[14],a[1],m)
 }
 const wire=new T.BufferGeometry();wire.setAttribute('position',new T.Float32BufferAttribute(lead,3));wire.computeVertexNormals()
 fluid.add(new T.Mesh(wire,new T.MeshStandardMaterial({color:0x191c22,side:T.DoubleSide})))
 for(let {group,n,c,ms} of buckets.values()){
  if(!groups[group]){let a=new T.Group();let parent=new T.Group();if(place[group])parent.applyMatrix4(place[group]);parent.add(a);root.add(parent);groups[group]=a}
  let a=groups[group], [faces,edge]=geo(n),edgePoints=[]
  for(let [k,b] of faces){
   const code=k==='16'?c:k,mesh=new T.InstancedMesh(b,material(code),ms.length)
   ms.forEach((m,i)=>mesh.setMatrixAt(i,m))
   mesh.frustumCulled=false;mesh.userData={group,code,n};a.add(mesh);meshes.push(mesh)
  }
  for(let m of ms)for(let i=0;i<edge.attributes.position.count;i++)edgePoints.push(...v.fromBufferAttribute(edge.attributes.position,i).applyMatrix4(m).toArray())
  let e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(edgePoints,3))
  let mesh=new T.LineSegments(e,new T.LineBasicMaterial({color:0x2a160b,transparent:true,opacity:c==='47'?.022:.052,depthWrite:false}))
  mesh.userData={group,code:c,n};mesh.frustumCulled=false;meshes.push(mesh);a.add(mesh)
 }
}
const balls=new T.InstancedMesh(new T.SphereGeometry(1,24,18),new T.MeshStandardMaterial({roughness:.17}),300)
for(let i=0;i<300;i++)balls.setColorAt(i,new T.Color([0xf64422,0x0ba480,0xf6aa00,0x1378ea,0xe50361,0x8aac04,0xff691d,0x9a35d8,0x09928d,0xf33138][i%10]))
fluid.add(balls);balls.frustumCulled=false
let forces,cfg,r,frames,motion,end,when=[],last=0,clips,stopAt=Infinity,finished=false
const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
const decor=new T.Group();scene.add(decor)
function paint(){
 const screen=document.createElement('canvas');screen.width=1176;screen.height=570
 const g=screen.getContext('2d')
 function rect(x,y,w,h,r,color){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill()}
 rect(0,0,1176,570,65,'#161719');rect(16,16,1144,538,52,'#35322f');rect(22,22,1132,526,48,'#171817')
 rect(38,266,32,32,16,'#000');rect(45,273,14,14,7,'#354957')
 g.fillStyle='#ffd242';g.font='800 59px Arial';g.fillText('GUMBALL EMOTION MACHINE',113,127)
 rect(124,178,302,302,151,'#ffd245')
 for(let i of [219,326])rect(i,265,27,54,13,'#271e1b')
 g.beginPath();g.arc(273,326,78,.22,Math.PI-.22);g.lineWidth=16;g.strokeStyle='#271e1b';g.stroke()
 g.fillStyle='#fff7ed';g.font='bold 69px Arial';g.fillText('Smile',486,280);g.font='38px Arial';g.fillText('Choose your expression',486,339)
 rect(485,380,575,92,46,'#df2229');g.fillStyle='white';g.font='bold 40px Arial';g.fillText('Preview one ball',617,440)
 const device=new T.Group();decor.add(device);device.position.set(0,-cfg.phone[1],830);device.rotation.x=-Math.PI/15
 for(const [w,h,x,y,z,a,b] of [[392,190,0,0,-15,0,Math.PI],[30,190,-196,0,0,0,-Math.PI/2],[30,190,196,0,0,0,Math.PI/2],[392,30,0,95,0,-Math.PI/2,0],[392,30,0,-95,0,Math.PI/2,0]]){let edge=new T.Mesh(new T.PlaneGeometry(w,h),material(0));edge.position.set(x,y,z);edge.rotation.set(a,b,0);device.add(edge)}
 const tex=new T.CanvasTexture(screen);tex.colorSpace=T.SRGBColorSpace
 const face=new T.Mesh(new T.PlaneGeometry(392,190),new T.MeshBasicMaterial({map:tex}));face.position.z=15.3;device.add(face)
}
const shots=[
 ['Cabinet',[0,48,166],[.54,.255,1],1720,1830],
 ['X-ray',[0,-22,70],[-.64,.56,1],1560,1580],
 ['Lift',[42,-148,4],[-.1,.44,1],815,840],
 ['Drive',[22,280,-252],[.54,.14,-1],505,410],
 ['Gate',[322,-240,330],[-1,.21,.21],568,516],
 ['Chute',[108,110,638],[-.36,.38,1],692,725]
]
const build=params.has('build')&&!embedded
const stages=[
 ['Frame & bed','Plinth Keel bed',[0,490,120],[.5,.52,1],1720,1150],
 ['Gear cassette','saddle journal liftMotor pinion compound cam ways pickup',[15,298,-95],[.65,.46,-1],870,660],
 ['Stepped lift','even odd tread0 tread1 tread2 tread3 tread4',[62,90,0],[-.18,.33,1],880,970],
 ['Hopper','rearMount walls deckStays deck rear side-1 side1',[-125,-50,0],[-.55,.6,1],1170,1360],
 ['Twin gates','bridgeLegs bridge laneLegs lane front hold frontDrive holdDrive motors',[329,-151,176],[.87,.33,1],910,1190],
 ['Return chute','Riser Bank Runway Edge Lip',[131,150,610],[.45,.69,1],930,930],
 ['Hubs & leads','liftHub gateHub flex',[15,22,50],[.37,.8,-1],1390,1280],
 ['Cabinet','Body Arch Sill Nose',[0,139,160],[.56,.29,1],1730,1690],
 ['Phone cradle','Bracket Dock',[0,108,795],[.45,.23,1],746,700],
 ['Windows & lid','Globe Cap Handle',[0,48,166],[.54,.255,1],1720,1830]
]
let stage=0
function fit(){
 const [,f,pos,w,h]=build?stages[stage].slice(1):shots[view],W=canvas.clientWidth,H=canvas.clientHeight
 renderer.setSize(W,H,false)
 const scale=Math.max(w/W,h/H)*(embedded?1:1.035)
 camera.left=-W/2;camera.right=W/2;camera.top=H/2;camera.bottom=-H/2;camera.zoom=1/scale
 controls.target.set(f[0],-f[1],f[2]);camera.position.copy(controls.target).add(new T.Vector3(...pos).normalize().multiplyScalar(3100))
 camera.updateProjectionMatrix();controls.update();dirty=true
 ;[...$('shots').children].forEach((el,i)=>el.classList.toggle('on',i===view))
 const drive=['liftMotor','pinion','compound','cam','even','odd','tread0','tread1','tread2','tread3','tread4','journal','saddle','pickup','liftHub']
 const outlet=['Bank','Runway','Lip','Edge','Riser'],gate=['motors','lane','frontDrive','holdDrive','front','hold']
 for(let a of meshes){
  const {group,code}=a.userData
  const ghost=cut&&(['bed','walls','laneLegs','bridgeLegs','side1','side-1','deckStays','rearMount','rear','ways','Edge','Riser'].includes(group)||view===3&&['journal','saddle'].includes(group)||view===4&&group==='lane')
  a.visible=!cut?!['Keel','bed','saddle','journal','pinion','compound','pickup','cam','liftMotor','liftHub','odd','even','Riser','NoseHidden'].includes(group):(view===1?(cfg.inner.includes(group)||outlet.includes(group)):view===2?(drive.includes(group)||['deck','ways','bridge','lane'].includes(group)):view===3?drive.includes(group):view===4?gate.includes(group):outlet.includes(group)||gate.includes(group))
  if(build){
   const idx=stages.findIndex(s=>s[1].split(' ').includes(group))
   a.visible=idx===stage||!$('solo').checked&&idx>=0&&idx<stage
   if(!a.isLineSegments)a.material=material(code)
   continue
  }
  if(a.isLineSegments){if(ghost)a.visible=false}
  else a.material=material(code,ghost)
 }
 $('trace').hidden=embedded||view!==2&&view!==3;shade.visible=!cut;fluid.children[1].visible=view<2;decor.visible=!cut;balls.visible=view!==3
 if(build){
  shade.visible=false;balls.visible=false;decor.visible=stage===8||stage===9&&!$('solo').checked
  fluid.children[1].visible=stage===6||stage>6&&!$('solo').checked
  $('mark').textContent=stages[stage][0]+' ↗';$('mark').href=$('build').href+'#s'+(stage+1)
  $('spec').textContent='ASSEMBLY '+(stage+1)+' / '+stages.length
 }
}
function spin(name,s,rad){
 let a=groups[name],p=new T.Vector3(...s.pivot)
 a.quaternion.setFromAxisAngle(new T.Vector3(...s.axis),rad)
 a.position.copy(p).sub(p.clone().applyQuaternion(a.quaternion))
}
function draw(){let rad,caught
  const n=r.poses.length,k=Math.min(n-1,Math.max(0,time*20-1)),a=Math.floor(k),b=Math.min(a+1,n-1),f=k-a
  rad=2*Math.PI*(r.poses[a][0]*(1-f)+r.poses[b][0]*f)
  let lift=40*(1-Math.cos(rad))
  if(!embedded){groups.even.position.y=-lift;groups.odd.position.y=lift
  for(let j=0;j<5;j++)groups['tread'+j].position.y=j%2?lift:-lift}
  const u=time-.6-(r.starts.filter(s=>s<=time-.6).at(-1)??-99)
  const front=ease((u-.38)/.38)-ease((u-.89)/.38),hold=ease((u-.02)/.32)-ease((u-1.32)/.29)
  for(let [name,v] of Object.entries({front,hold})){
   let arm=name+'Drive',s=motion.release[arm]
   groups[name].position.y=motion.release[name].delta[1]*v
   spin(arm,s,v*s.radians)
  }
  const alive=i=>frames[i]||frames[i+1]||frames[i+2]
  for(let i=0;i<balls.count;i++){
   let p=3*(balls.count*a+i),q=3*(balls.count*b+i)
   const val=h=>.25*(frames[p+h]+(alive(q)?frames[q+h]-frames[p+h]:0)*f)
   const c=clips[i]
   if(c&&time>=c.t){
    const age=time-c.t,u=Math.min(c.clip.length/3-1,age*60),j=3*Math.floor(u),blend=u%1
    const at=h=>.1*(c.clip[j+h]+blend*((c.clip[j+h+3]??c.clip[j+h])-c.clip[j+h]))
    const x=at(0),y=at(1)-cfg.ys
    balls.setMatrixAt(i,age<=c.ok+.65&&(view<2||view===5)?mat.makeScale(23.125,23.125,23.125).setPosition(cfg.R[0][0]*x+cfg.R[1][0]*y,cfg.R[0][1]*x+cfg.R[1][1]*y,at(2)):mat.makeScale(0,0,0))
   }else balls.setMatrixAt(i,alive(p)&&!(view===4&&val(0)<207||view===5&&val(2)<210||view===2&&val(2)>100)?mat.makeScale(23.125,23.125,23.125).setPosition(val(0),-val(1),val(2)):mat.makeScale(0,0,0))
  }
 if(!embedded)for(let [name,s] of Object.entries(motion.moving))spin(name,s,s.ratio*rad)
 balls.instanceMatrix.needsUpdate=true
 caught=when.filter(t=>t<=time).length
 $('counter').textContent=caught+' / '+balls.count
 $('clock').textContent=time.toFixed(1)+' s';$('seek').value=time
 if(!$('trace').hidden){
  const sample=forces[Math.round((time-.6)*20)-1]||[0,0,0,0,0]
  for(const i of [0,1]){$('p'+i).value=sample[i+2];$('n'+i).textContent=sample[i+2].toFixed(2)+' N'}
  $('moment').textContent=sample[4].toFixed(1)+' mN·m'
 }
 renderer.render(scene,camera);dirty=false
}
function play(v){run=v;$('play').textContent=v?'Pause':time>=end?'Replay':'Play'}
function loop(now){
 if(run){
  time=Math.min(stopAt,end,time+Math.min(.12,(now-last)/1000)*pace);dirty=true
  if(time>=stopAt||time>=end){
   play(false)
   if(time>=end&&r.fault)$('mark').textContent='STOP · '+r.maxDepth.toFixed(3)+' mm';if(demo&&!finished){finished=true;parent.postMessage({type:'caught'},location.origin)}
  }
 }
 if(dirty)draw();last=now;requestAnimationFrame(loop)
}
const unpack=async n=>new Response((await fetch(n)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
async function boot(){
 if(embedded){document.body.classList.add('embed');view=5;cut=true}
 let src,raw,stream
 const all=await get('variants.json'),key=Object.hasOwn(all,params.get('gear'))?params.get('gear'):Object.keys(all)[0]
 for(const id in all){
  let a=document.createElement('a');a.textContent=id.slice(1)+':1';a.href='?gear='+id
  if(id===key)a.className='on';a.onclick=()=>a.href='?gear='+id+'&view='+view;$('panel').append(a)
 }
 const chosen=params.get('trial')==='N'&&key==='g9'?{...all[key],trace:'solve/flatN',path:'failure',loads:'solve/loadsN.json.gz'}:all[key]
 const {file,path,trace,drive,loads}=chosen
 ;[data,buf,cfg,src,motion,r,raw,stream]=await Promise.all([get('partmap.json'),unpack('faces.bin'),get(file+'.json'),get(file+'.mpd','text'),get(drive+'.json'),get(trace+'.json'),unpack(trace+'.bin'),unpack(path+'.bin')])
 forces=JSON.parse(new TextDecoder().decode(await unpack(loads)))
 const A=cfg.R.flat()
 fluid.applyMatrix4(new T.Matrix4().set(...A.slice(0,3),0,...A.slice(3,6),cfg.ys,...A.slice(6),0,0,0,0,1))
 frames=new Int16Array(raw);balls.count=r.settings.n;const step=3*balls.count;for(let i=step;i<frames.length;i++)frames[i]+=frames[i-step]
 const list=JSON.parse(new TextDecoder().decode(stream))
 clips=[];for(const c of list)clips[c.i]=c
 $('mark').textContent=r.fault?'CONTACT LIMIT · REPLAY':r.partial?'PARTIAL REPLAY':'RAPIER REPLAY'
 when=list.filter(c=>c.ok).map(c=>c.t+c.ok)
 end=Math.max(when.at(-1)+.5,r.poses.length/20)
 $('cad').href=file+'.mpd';$('bom').href=file+'.csv';$('build').href=key==='g9'?'production/nine.html':'production/';$('details').textContent=cfg.parts.toLocaleString()+' LDraw references · 480 × 560 × 563 mm. '+key.slice(1)+':1 lift. Landscape reference phone 157 × 76 × 12 mm.'
 $('spec').textContent=balls.count+' balls  /  '+(60/r.settings.T).toFixed(0)+' rpm lift'
 $('seek').max=end
 assemble(src);paint()
 function select(i){view=i;cut=i>0;fit()}
 shots.forEach(([name],i)=>{const el=document.createElement('button');el.textContent=name;el.onclick=()=>{
  if(i===3||i===2){time=.63+(r.restarts?.find(t=>t+.6>=time)??0);stopAt=Infinity;play(true)}
  if(i===4||i===5){time=(when.find(t=>t>time+1.5)??when[0])-1.55;stopAt=Infinity;play(true)}
  select(i)
 };$('shots').append(el)})
 $('play').onclick=()=>{stopAt=Infinity;if(time>=end)time=0;play(!run)}
 $('speed').onchange=e=>pace=parseFloat(e.target.value)
 $('seek').oninput=e=>{time=Number(e.target.value);play(false);dirty=true}
 function one(){const t=when.find(t=>t>time+.1)??when[0];stopAt=t+.1;time=t-1.65;pace=1;$('speed').selectedIndex=1;select(5);play(true)}
 $('step').onclick=one
 const initial=Number(params.get('view'))
 if(initial>0&&initial<shots.length&&Number.isInteger(initial))$('shots').children[initial].click()
 if(params.get('trial')==='N'&&key==='g9'){select(2);time=end-2.5}
 if(demo)one()
 $('inspect').href='?gear='+key+'&build'
 if(build){
  document.body.classList.add('build');$('station').hidden=false;play(false);time=0
  $('section').max=stages.length-1
  for(let i=0;i<stages.length;i++)$('which').add(new Option((i+1)+' · '+stages[i][0],i))
  function change(n){
   stage=Math.min(stages.length-1,Math.max(0,parseInt(n)||0));$('which').value=stage;$('section').value=stage
   $('prev').disabled=!stage;$('next').disabled=stage===stages.length-1;fit()
  }
  for(const a of $('panel').children)a.onclick=()=>a.href='?gear=g'+a.textContent[0]+'&build&stage='+stage
  $('return').href='?gear='+key;$('prev').onclick=()=>change(stage-1);$('next').onclick=()=>change(stage+1)
  $('section').oninput=$('which').onchange=e=>change(e.target.value);$('solo').onchange=fit
  change(params.get('stage')??'1')
 }else if(!embedded){
  const ray=new T.Raycaster();let down
  const phoneHit=e=>{
   if(cut||camera.position.z<830)return false
   const rect=canvas.getBoundingClientRect()
   ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera)
   return !!ray.intersectObject(decor,true).length
  }
  canvas.addEventListener('pointerdown',e=>down=phoneHit(e)?[e.clientX,e.clientY]:null)
  canvas.addEventListener('pointermove',e=>{if(!e.buttons)canvas.style.cursor=phoneHit(e)?'pointer':'grab'})
  canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6&&phoneHit(e))location.href='phone.html';down=null})
 }
 controls.addEventListener('change',()=>dirty=true);window.addEventListener('resize',fit);$('msg').hidden=true
 fit();requestAnimationFrame(loop)
}
boot().catch(e=>{$('msg').textContent='Could not load '+e;console.error(e)})
