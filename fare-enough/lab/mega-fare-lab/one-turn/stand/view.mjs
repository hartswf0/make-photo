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
const root=new T.Group();root.scale.set(1,-1,-1);scene.add(root)
const ground=document.createElement('canvas');ground.width=ground.height=256
let g=ground.getContext('2d'),grad=g.createRadialGradient(128,128,24,128,128,125);grad.addColorStop(0,'#11273b80');grad.addColorStop(1,'#11273b00');g.fillStyle=grad;g.fillRect(0,0,256,256)
const shade=new T.Mesh(new T.PlaneGeometry(860,860),new T.MeshBasicMaterial({map:new T.CanvasTexture(ground),transparent:true,depthWrite:false}))
shade.position.set(-90,-192,-45);shade.rotation.x=-Math.PI/2;scene.add(shade)
const partCache=new Map(),matCache=new Map(),groups={},meshes=[],v=new T.Vector3(),mat=new T.Matrix4()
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
  out.push([code,b])
 }
 const edge=new T.BufferGeometry()
 edge.setAttribute('position',new T.Float32BufferAttribute(d.edges.flatMap(x=>[...new Float32Array(buf,...x)]),3))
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
  if(a[0]!=='1'||!a[14]?.endsWith('.dat'))continue
  const [x,y,z,A,B,C,D,E,F,G,H,I]=a.slice(2,14).map(Number)
  let m=new T.Matrix4().set(A,B,C,x,D,E,F,y,G,H,I,z,0,0,0,1)
  if(a[14]==='21980.dat'){
   add('motor','u9327c01.dat','71',m)
   add('drive','47157.dat','4',m.clone().multiply(new T.Matrix4().makeTranslation(0,26,-20)))
  }else add(name,a[14],a[1],m)
 }
 const wire=new T.BufferGeometry();wire.setAttribute('position',new T.Float32BufferAttribute(lead,3));wire.computeVertexNormals()
 root.add(new T.Mesh(wire,new T.MeshStandardMaterial({color:0x191c22,side:T.DoubleSide})))
 for(let {group,n,c,ms} of buckets.values()){
  if(!groups[group]){let a=new T.Group();root.add(a);groups[group]=a}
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
const balls=new T.InstancedMesh(new T.SphereGeometry(1,28,18),new T.MeshStandardMaterial({roughness:.17}),10)
for(let i=0;i<10;i++)balls.setColorAt(i,new T.Color([0xf64422,0x0ba480,0xf6aa00,0x1378ea,0xe50361,0x8aac04,0xff691d,0x9a35d8,0x09928d,0xf33138][i]))
root.add(balls);balls.frustumCulled=false
const shots=[
 ['Motor bench','485 references  /  10 test balls',[-76,-218,25],[-.54,.42,1],780,925],
 ['Four-spoke meter','6632 arms  /  4519 axles',[20,27,-10],[.18,.24,1],345,350],
 ['Two-stage reduction','8 → 40  /  8 → 40  /  25:1',[-52,0,98],[.52,.9,-1],338,290],
 ['WeDo 2.0 medium','21980  /  two 2780 pins',[-122,0,174],[.95,.85,-1],355,285],
 ['Powered Up hub','28738  /  motor + optical sensor',[-201,38,122],[-1,1,.45],520,450],
 ['Optical index','26912  /  reads each passing tip',[-44,-3,-42],[.68,.58,1],300,292]
]
function fit(){
 const [title,caption,f,pos,w,h]=shots[view],W=innerWidth,H=innerHeight
 renderer.setSize(W,H,false)
 const pad=H<=560?145:W<=1000?236:205
 const scale=Math.max(w/(W*.94),h/Math.max(H-pad,145))
 camera.left=-W/2;camera.right=W/2;camera.top=H/2;camera.bottom=-H/2;camera.zoom=1/scale
 camera.setViewOffset(W,H,0,W<=1000?0:25,W,H)
 controls.target.set(f[0],-f[1],-f[2]);camera.position.copy(controls.target).add(new T.Vector3(...pos).normalize().multiplyScalar(1920))
 camera.updateProjectionMatrix();controls.update()
 $('name').textContent=title;$('detail').textContent=caption
 ;[...$('views').children].forEach((b,i)=>b.classList.toggle('active',i===view))
 visibility();dirty=true
}
function visibility(){
 const open=[[],['window'],['guard','bearing'],['guard'],['guard'],['window','cheeks','bridge']][view]
 for(let m of meshes){
  let {group,code,n}=m.userData
  let hide=open.includes(group)||cut&&['guard','window','rim','tower','bridge','scope','cheeks','back','foot','saddle','cradle','bearing','catch'].includes(group)
  if(view===5&&n==='26912.dat')hide=false
  if(view===1&&group==='scope'&&n!=='26912.dat')hide=true
  if(cut&&group==='motor')hide=true
  if(cut&&group==='scope'&&n==='26912.dat')hide=false
  m.visible=!hide||m.isInstancedMesh&&['motor','bearing','tower','scope','cheeks','catch','saddle'].includes(group)
  if(m.isInstancedMesh)m.material=material(code,hide)
 }
 balls.visible=true
 $('xray').textContent=cut?'Regular':'X-ray';dirty=true
}
function draw(){
 let frames=films[caseID],report=stats[caseID*2]
 const a=Math.min(time*30,frames.length-1),i=Math.floor(a),b=frames[i],c=frames[Math.min(i+1,frames.length-1)],f=a-i
 let rad=(b[1]+(c[1]-b[1])*f)*Math.PI/180
 for(let [name,d,x] of [['drive',25,-120],['compound',-5,-60],['wheel',1,0]]){
  let p=groups[name],r=rad*d;p.rotation.z=r;p.position.set(x-x*Math.cos(r),-x*Math.sin(r),0)
 }
 let size=report.p.diam*1.25
 balls.count=b.length-2
 for(let j=2;j<b.length;j++){
  let q=b[j],p=c.find(s=>s[0]===q[0])||q
  const lerp=k=>q[k]+(p[k]-q[k])*f
  balls.setMatrixAt(j-2,mat.makeScale(size,size,size).setPosition(lerp(1),lerp(2),lerp(3)))
  balls.setColorAt(j-2,colors[q[0]])
 }
 balls.instanceColor.needsUpdate=balls.instanceMatrix.needsUpdate=true
 const count=report.receipts.filter(a=>a[1]<=time).length
 $('counter').textContent=caseID?'Overlap '+report.maxWall.toFixed(2)+' mm · FAIL':count+' / 10 caught'
 $('stamp').textContent=String(Math.round(rad*180/Math.PI))+'°  ·  '+time.toFixed(1)+' s'
 $('track').value=time*100;renderer.render(scene,camera);dirty=false
}
const colors=Array.from({length:10},(_,i)=>{const c=new T.Color();balls.getColorAt(i,c);return c})
function play(on){run=on;$('go').textContent=run?'Pause':'Play'}
let last=0
function loop(now){
 const dt=Math.min((now-last)/1000,.15);last=now
 if(run){time+=dt*pace;if(time>=target){time=target;play(false)}dirty=true}
 if(dirty)draw()
 requestAnimationFrame(loop)
}
async function boot(){
 let s,stream
 ;[data,stream,s,stats,...films]=await Promise.all([get('partmap.json'),fetch('faces.bin'),get('Index.mpd','text'),get('retest0.json'),get('trace.json'),get('rejected.json')])
 buf=await new Response(stream.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 assemble(s)
 controls.addEventListener('change',()=>dirty=true)
 ;[...$('views').children].forEach((b,i)=>b.onclick=()=>{view=i;cut=false;fit()})
 $('go').onclick=()=>{if(time>=31)time=0;target=31;play(!run)}
 $('speed').onclick=()=>{pace=pace===1?2:pace===2?4:pace===4?.25:1;$('speed').textContent=pace+'×'}
 $('once').onclick=()=>{if(time>=31)time=0;target=Math.min(31,4+Math.floor(Math.max(0,time-1)/3)*3);play(true)}
 $('xray').onclick=()=>{cut=!cut;visibility()}
 $('reset').onclick=()=>{view=0;cut=false;time=0;target=31;pace=1;$('speed').textContent='1×';fit();play(true)}
 $('track').oninput=e=>{play(false);time=+e.target.value/100;dirty=true}
 $('mode').onchange=e=>{caseID=+e.target.value/2;view=1;time=0;target=31;fit();play(true)}
 $('help').onclick=()=>{play(false);$('panel').showModal()};$('close').onclick=()=>$('panel').close()
 window.addEventListener('resize',fit);fit();requestAnimationFrame(loop)
}
boot().catch(e=>{console.error(e);$('detail').textContent='Could not load model'})
