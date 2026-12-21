import * as T from '../ldraw/modules.min.mjs'
const $=x=>document.getElementById(x),canvas=$('scene'),scene=new T.Scene(),camera=new T.OrthographicCamera(-500,500,500,-500,1,6000),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
const controls=new T.OrbitControls(camera,canvas)
controls.maxZoom=45;controls.minZoom=.25
const sun=new T.DirectionalLight(0xfff6e8,2.35);sun.position.set(250,550,420)
const rim=new T.DirectionalLight(0xf5faff,1.55);rim.position.set(-210,210,-330)
scene.add(sun,rim,new T.HemisphereLight(0xfffcf7,0xd7e1eb,1.48))
const rm=new T.RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
scene.environment=pm.fromScene(rm,.04).texture;scene.environmentIntensity=.43;pm.dispose();rm.dispose()
const root=new T.Group();root.scale.set(1,-1,1);scene.add(root)
const ground=document.createElement('canvas');ground.width=ground.height=256
let g=ground.getContext('2d'),grad=g.createRadialGradient(128,128,24,128,128,125);grad.addColorStop(0,'#11273b80');grad.addColorStop(1,'#11273b00');g.fillStyle=grad;g.fillRect(0,0,256,256)
const shade=new T.Mesh(new T.PlaneGeometry(2080,1780),new T.MeshBasicMaterial({map:new T.CanvasTexture(ground),transparent:true,depthWrite:false}))
shade.position.set(0,-600,0);shade.rotation.x=-Math.PI/2;scene.add(shade)
const partCache=new Map(),matCache=new Map(),groups={},meshes=[],v=new T.Vector3(),mat=new T.Matrix4()
const wheel=location.search.includes('wheel'),prior=wheel&&location.search.includes('prior'),fail=!wheel&&location.search.includes('stop'),place={}
let data,buf,films,stats,view=0,cut=false,time=0,pace=1,run=true,target=31,dirty=true,caseID=0
const get=async (n,how='json')=>{let f=await fetch(n);if(!f.ok)throw Error(n);return f[how]()}
function material(code,ghost=false){
 const id=code+' '+ghost
 if(!matCache.has(id)){
  let clear=String(code)==='47'
  let m=ghost?new T.MeshBasicMaterial({color:0x5aa1ba,transparent:true,opacity:.033,depthWrite:false}):new T.MeshStandardMaterial({color:new T.Color(data.colors[code]||'#414950'),metalness:.035,roughness:.31,transparent:clear,opacity:clear?.135:1,depthWrite:!clear})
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
      if(ok||Math.min(p[i+1],p[i+4],p[i+7])<0&&d.desc.startsWith('Plate')&&max.x*max.z<2300)shell.push(i/3,i/3+1,i/3+2)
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
  const [x,y,z,A,B,C,D,E,F,G,H,I]=a.slice(2,14).map(Number)
  let m=new T.Matrix4().set(A,B,C,x,D,E,F,y,G,H,I,z,0,0,0,1)
  if(a[14].endsWith('.ldr')){place[a[14].split('.')[0]]=m;continue}
  if(a[14]==='26913.dat'){
   add(name,'29125c01.dat','71',m)
   add(z>500?'frontDrive':'holdDrive','47157.dat','4',m.clone().multiply(new T.Matrix4().makeTranslation(0,34,-60)))
  }else if(a[14]==='21980.dat'){
   add(name,'u9327c01.dat','71',m)
   add(wheel?'drive':'pinion','47157.dat','4',m.clone().multiply(new T.Matrix4().makeTranslation(0,26,-20)))
  }else add(name,a[14],a[1],m)
 }
 const wire=new T.BufferGeometry();wire.setAttribute('position',new T.Float32BufferAttribute(lead,3));wire.computeVertexNormals()
 root.add(new T.Mesh(wire,new T.MeshStandardMaterial({color:0x191c22,side:T.DoubleSide})))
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
  let mesh=new T.LineSegments(e,new T.LineBasicMaterial({color:0x102336,transparent:true,opacity:c==='47'?.17:.31,depthWrite:false}))
  mesh.userData={group,code:c,n};mesh.frustumCulled=false;meshes.push(mesh);a.add(mesh)
 }
}
const balls=new T.InstancedMesh(new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({roughness:.17}),300)
for(let i=0;i<300;i++)balls.setColorAt(i,new T.Color([0xf64422,0x0ba480,0xf6aa00,0x1378ea,0xe50361,0x8aac04,0xff691d,0x9a35d8,0x09928d,0xf33138][i%10]))
root.add(balls);balls.frustumCulled=false
const shots=wheel?[
 ['Machine','24 pockets  ·  3,600 LDraw parts',[0,90,0],[.53,.84,1],1880,1700],
 ['Pockets','15° per pocket  ·  tilted bed',[0,-40,-240],[.25,1.8,.3],850,620],
 ['Drive','8 → 40 twice  ·  25:1 reduction',[-60,120,0],[.49,-1,-.73],325,345],
 ['Motor','21980 motor  ·  28738 hub',[-165,208,0],[.53,-.38,1],615,535],
 ['Tray','Raised discharge  ·  catch tray',[0,96,-340],[.91,.75,-.45],660,560]
]:[
 ['Machine','Five steps  ·  1,911 LDraw parts',[-25,77,80],[-.85,.62,1],2010,1750],
 ['Lift','Four cranks  ·  32 mm stroke',[85,110,0],[.68,.18,-1],800,860],
 ['Motor','21980 motor  ·  8 → 24 reduction',[63,260,-191],[.55,.48,-1],645,510],
 ['Gates','Two 26913 motors  ·  rack gates',[310,-270,340],[-.69,.6,1],815,720],
 ['Tray','12° lane  ·  catch tray',[250,-90,500],[-.4,.4,1],690,690]
]
let frames,r,motion,end
const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
function fit(){
 balls.visible=!(cut&&wheel&&(view===2||view===3));shade.visible=view===0;shade.position.y=wheel?-543:-622
 const [title,caption,f,pos,w,h]=shots[view],W=innerWidth,H=innerHeight
 renderer.setSize(W,H,false)
 const pad=H<=530?112:W<=860?254:183
 const scale=Math.max(w/(W*.95),h/Math.max(H-pad,145))
 camera.left=-W/2;camera.right=W/2;camera.top=H/2;camera.bottom=-H/2;camera.zoom=1/scale
 controls.target.set(f[0],-f[1],f[2]).applyQuaternion(root.quaternion)
 camera.position.copy(controls.target).add(new T.Vector3(...pos).normalize().multiplyScalar(3150))
 camera.updateProjectionMatrix();controls.update();dirty=true
 $('info').textContent=caption
 ;[...$('shots').children].forEach((el,i)=>el.classList.toggle('on',i===view))
 $('xray').classList.toggle('on',cut)
 $('xray').setAttribute('aria-pressed',cut)
 const keep=wheel?['wheel','drive','compound','motor','battery','cup',...(view===3?['mount','bearing']:[])]:['liftMotor','saddle','even','odd','cam','pinion','pickup','front','hold','frontDrive','holdDrive','motors','liftHub','gateHub','cup']
 for(let mesh of meshes){
  const {group,code}=mesh.userData
  mesh.visible=!(wheel&&cut&&((view===2||view===3)&&['wheel','cup'].includes(group)||view===4&&['wheel','motor','battery'].includes(group)))
  if(!mesh.visible)continue
  const ghost=cut&&!keep.includes(group)&&!group.startsWith('tread')
  if(mesh.isLineSegments)mesh.visible=!ghost
  else {mesh.material=material(code,ghost);if(ghost&&[2,3].includes(view))mesh.visible=false}
 }
}
function spin(name,s,rad){
 let a=groups[name],p=new T.Vector3(...s.pivot)
 a.quaternion.setFromAxisAngle(new T.Vector3(...s.axis),rad)
 a.position.copy(p).sub(p.clone().applyQuaternion(a.quaternion))
}
const positions=new Int32Array(300)
function draw(){
 let rad,caught
 if(wheel){
  const i=Math.min(frames.length-1,Math.max(0,Math.floor(time*15)-1)),a=frames[i],b=frames[i+1]||a
  const f=Math.max(0,Math.min(1,(time-a[0])*15))
  rad=a[1]+(b[1]-a[1])*f
  positions.fill(-1)
  for(let j=2;j<b.length;j+=4)positions[b[j]]=j
  for(let j=0;j<300;j++)balls.setMatrixAt(j,mat.makeScale(0,0,0))
  for(let j=2;j<a.length;j+=4){
   const id=a[j],k=positions[id],val=h=>.25*(a[j+h]+(k<0?0:b[k+h]-a[j+h])*f)
   balls.setMatrixAt(id,mat.makeScale(23.125,23.125,23.125).setPosition(val(1),-val(3),-val(2)))
  }
  caught=r.r.catches.filter(a=>a[1]<=time).length
 }else{
  const n=r.poses.length,k=Math.min(n-1,Math.max(0,time*20-1)),a=Math.floor(k),b=Math.min(a+1,n-1),f=k-a
  rad=2*Math.PI*(r.poses[a][0]*(1-f)+r.poses[b][0]*f)
  let lift=40*(1-Math.cos(rad))
  groups.even.position.y=-lift;groups.odd.position.y=lift
  for(let j=0;j<5;j++)groups['tread'+j].position.y=j%2?lift:-lift
  const u=time-.6-(r.starts.filter(s=>s<=time-.6).at(-1)??-99)
  const front=ease((u-.38)/.27)-ease((u-.82)/.27),hold=ease((u-.02)/.32)-ease((u-1.13)/.29)
  for(let [name,v] of Object.entries({front,hold})){
   let arm=name+'Drive',s=motion.release[arm]
   groups[name].position.y=motion.release[name].delta[1]*v
   spin(arm,s,v*s.radians)
  }
  const alive=i=>frames[i]||frames[i+1]||frames[i+2]
  for(let i=0;i<300;i++){
   let p=900*a+3*i,q=900*b+3*i
   const val=h=>.25*(frames[p+h]+(alive(q)?frames[q+h]-frames[p+h]:0)*f)
   balls.setMatrixAt(i,alive(p)?mat.makeScale(23.125,23.125,23.125).setPosition(val(0),-val(1),val(2)):mat.makeScale(0,0,0))
  }
  caught=r.receipts.filter(a=>a.t<=time-.6).length
 }
 for(let [name,s] of Object.entries(motion.moving))spin(name,s,s.ratio*rad)
 balls.instanceMatrix.needsUpdate=true
 $('counter').textContent=caught+' / '+(wheel&&!prior?6:300)+' caught'+(fail&&time>=end?' · STOP':'')
 $('clock').textContent=time.toFixed(1)+' s';$('seek').value=time
 renderer.render(scene,camera);dirty=false
}
let last=0
function play(on){run=on;$('play').textContent=run?'Pause':time>=end?'Replay':'Play'}
function loop(now){
 if(run&&last){time=Math.min(end,time+pace*Math.min(.28,(now-last)/1000));if(time>=end)play(false);dirty=true}
 if(dirty)draw();last=now;requestAnimationFrame(loop)
}
const unpack=async n=>new Response((await fetch(n)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
async function boot(){
 const folder=wheel?'wheel':'rise',file=wheel?'wheel/Wheel':'rise/Rise-Bench',log=wheel?(prior?'../field/brick/duty5':'wheel/short'):(fail?'sim/flat21':'sim/flat23')
 $(folder).className='on';$('cad').href=file+'.mpd';$('bom').href=file+'.csv'
 $('title').textContent=wheel?'Wheel 24':'Rise 05'
 $('mode').textContent=wheel?(prior?'Reference replay · earlier rim':'300 loaded · simulation · 360 Hz'):(fail?'Right wall · 1.05 mm overlap':'Simulation · 18.5 mm · 240 Hz')
 $('alt').href=wheel?(prior?'?wheel':'?wheel&prior'):(fail?'./':'?stop')
 $('alt').textContent=wheel?(prior?'Rebuilt rim · six requests':'Original 300-ball replay'):(fail?'Full 300-ball replay':'Watch the wall stop')
 $('last').textContent=fail?'Stop':wheel&&!prior?'Last catch':'Last ball'
 $('desc').textContent=wheel&&!prior?'300 balls loaded. Six requests took twelve 15° steps, including priming. The new rim and closed center were tested at 2.15 s per step. This model assumes perfect pocket and cup sensing. The conservative load estimate exceeds the drive budget.':wheel?'The 25:1 drive follows the earlier wheel trial. Its rim was 1.4 mm lower. The new wheel still needs a full retest and a means of confirming each index.':'Five steps share a crankshaft. Two rack gates release the balls. The replay uses prescribed actuator motion and simulated spheres. Two hubs still need synchronized controls.'
 let src,raw
 ;[data,buf,src,motion,r,raw]=await Promise.all([get('partmap.json'),unpack('faces.bin'),get(file+'.mpd','text'),get(folder+'/motion.json'),get(log+'.json'),unpack(log+'.bin')])
 if(wheel){root.rotation.x=motion.tilt*Math.PI/180;frames=JSON.parse(new TextDecoder().decode(raw));end=Math.max(frames.at(-1)[0],r.r.catches.at(-1)[1])}
 else{root.rotation.z=-Math.PI/15;frames=new Int16Array(raw);for(let i=900;i<frames.length;i++)frames[i]+=frames[i-900];end=Math.max(r.poses.length/20,r.receipts.at(-1).t+.6)}
 assemble(src)
 if(fail){time=end-4;view=1;cut=true}
 if(!wheel)$('desc').textContent+=' The two-bank torque estimate exceeds the reference budget.'
 $('seek').max=end
 shots.forEach(([name],i)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>{view=i;cut=wheel?[2,3,4].includes(i):[1,2].includes(i);fit()};$('shots').append(b)})
 $('play').onclick=()=>{if(time>=end)time=0;play(!run)}
 $('speed').onchange=e=>pace=parseFloat(e.target.value)
 $('seek').oninput=e=>{time=Number(e.target.value);play(false);dirty=true}
 $('last').onclick=()=>{time=end-(wheel&&!prior?2.35:5);pace=1;$('speed').selectedIndex=1;view=fail?1:4;cut=wheel||fail;fit();play(true)}
 $('xray').onclick=()=>{cut=!cut;fit()}
 controls.addEventListener('change',()=>dirty=true)
 window.addEventListener('resize',fit);$('msg').hidden=true
 fit();requestAnimationFrame(loop)
}
boot().catch(e=>{$('msg').textContent='Could not open model. '+e;console.error(e)})
