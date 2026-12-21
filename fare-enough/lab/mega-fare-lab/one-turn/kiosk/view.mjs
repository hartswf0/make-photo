import * as T from '../ldraw/modules.min.mjs'
const $=x=>document.getElementById(x),canvas=$('scene'),scene=new T.Scene(),camera=new T.OrthographicCamera(-500,500,500,-500,1,6000),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(1.35,devicePixelRatio))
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
shade.position.set(0,-600,0);shade.rotation.x=-Math.PI/2;scene.add(shade)
const fluid=new T.Group();root.add(fluid)
const partCache=new Map(),matCache=new Map(),groups={},meshes=[],v=new T.Vector3(),mat=new T.Matrix4()
const wheel=location.search.includes('wheel'),place={}
let data,buf,films,stats,view=0,cut=false,time=0,pace=1,run=true,target=31,dirty=true,caseID=0
const get=async (n,how='json')=>{let f=await fetch(n);if(!f.ok)throw Error(n);return f[how]()}
function material(code,ghost=false){
 const id=code+' '+ghost
 if(!matCache.has(id)){
  let clear=String(code)==='47'
  let m=ghost?new T.MeshBasicMaterial({color:0x5aa1ba,transparent:true,opacity:.033,depthWrite:false}):new T.MeshStandardMaterial({color:new T.Color(({0:'#1b2023',4:'#d32422',15:'#fff2d5',3:'#007d78',72:'#424952',14:'#ffae14',47:'#b8e5ef'})[code]||data.colors[code]||'#414950'),metalness:.035,roughness:.37,transparent:clear,opacity:clear?.057:1,depthWrite:!clear})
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
  let mesh=new T.LineSegments(e,new T.LineBasicMaterial({color:0x170a03,transparent:true,opacity:c==='47'?.073:.124,depthWrite:false}))
  mesh.userData={group,code:c,n};mesh.frustumCulled=false;meshes.push(mesh);a.add(mesh)
 }
}
const balls=new T.InstancedMesh(new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({roughness:.17}),300)
for(let i=0;i<300;i++)balls.setColorAt(i,new T.Color([0xf64422,0x0ba480,0xf6aa00,0x1378ea,0xe50361,0x8aac04,0xff691d,0x9a35d8,0x09928d,0xf33138][i%10]))
fluid.add(balls);balls.frustumCulled=false
let cfg,r,frames,motion,end,when=[],last=0,out=0,drawer=0,done=false,flight=null
const light=!wheel&&location.search.includes('bench'),demo=location.search.includes('demo'),embedded=location.search.includes('embed'),ink='#211f20',cream='#fff7e5',accent=wheel?'#007c76':'#e72b2a'
const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
const decor=new T.Group();scene.add(decor)
const face=(x,y,z,w,h,paint,angle=0)=>{
 const c=document.createElement('canvas');c.width=Math.ceil(w*2);c.height=Math.ceil(h*2)
 let g=c.getContext('2d');g.scale(2,2);paint(g,w,h)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 let a=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
 a.position.set(x,-y,z);a.rotation.y=angle;a.renderOrder=5;decor.add(a);return a
}
function circle(g,x,y,r,color){
 g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,7);g.fill()
}
function smile(g,x,y,r,col){
 g.save();g.translate(x,y);g.scale(r,r)
 circle(g,0,0,1,col);g.lineWidth=.14;g.strokeStyle=ink;g.lineCap='round'
 g.beginPath();for(const a of [-.31,.31]){g.moveTo(a,-.27);g.lineTo(a,-.08)}g.stroke()
 g.beginPath();g.arc(0,-.02,.59,.14*Math.PI,.86*Math.PI);g.stroke()
 g.beginPath();g.strokeStyle=cream;g.lineWidth=.073;g.arc(0,0,.82,3.58,4.14);g.stroke();g.restore()
}
function paint(){
 const [x,y,z]=cfg.phone,F=cfg.z1,X=cfg.x,mid=(F+cfg.z0)/2
 // Dimensioned non-brick phone, free of the moving core.
 const box=new T.Group();decor.add(box)
 for(const [dx,dy,dz,w,h,ax,ay] of [[0,0,15,190,400,0,0],[0,0,-15,190,400,0,Math.PI],[95,0,0,30,400,0,Math.PI/2],[-95,0,0,30,400,0,-Math.PI/2],[0,200,0,190,30,-Math.PI/2,0],[0,-200,0,190,30,Math.PI/2,0]]){
  let a=new T.Mesh(new T.PlaneGeometry(w,h),material('0'));a.position.set(x+dx,-y+dy,z+dz);a.rotation.set(ax,ay,0);box.add(a)
 }
 face(x,y,z+15.4,180,390,(g,w,h)=>{
  g.fillStyle=cream;g.beginPath();g.roundRect(0,0,w,h,12);g.fill()
  g.textAlign='center';g.font='bold 23px Arial';g.fillStyle=ink;g.fillText('How do',90,58);g.fillText('you feel?',90,80)
  smile(g,90,173,68,'#f33841');for(let i=0;i<5;i++)smile(g,30+i*30,291,11,['#f3c141','#38b49c','#f28398','#7192eb','#ed4834'][i])
  g.fillStyle=ink;g.beginPath();g.roundRect(20,326,140,33,17);g.fill();g.font='bold 12px Arial';g.fillStyle=cream;g.fillText('Run one demo   →',90,347)
  circle(g,90,15,6,ink);circle(g,90,15,3,'#2c5463');circle(g,89,14,1.2,'white')
 })
 face(0,cfg.y0+104,F+.7,2*X-126,96,(g,w,h)=>{
  smile(g,49,48,40,cream)
  g.font='bold 62px Arial';g.fillStyle=cream;g.fillText('Emotion Gumball',110,70)
  g.font='bold 32px monospace';g.textAlign='right';g.fillText(wheel?'ORBIT 24':'RISE 05',w-15,60)
 })
 const port=(cfg.port[0]+cfg.port[1])/2
 face(port,249,F+.8,280,64,(g,w,h)=>{
  g.fillStyle=cream;g.textAlign='center';g.font='bold 28px monospace';g.fillText('↑   COLLECT',w/2,41)
 })
 for(const dir of [-1,1])face(dir*(X+1),330,mid,790,158,(g,w,h)=>{
  g.fillStyle=ink;for(let i=0;i<24;i++){g.beginPath();g.roundRect(10+i*32,30,13,100,6);g.fill()}
 },dir*Math.PI/2)
 face(-257,348,F+1,410,124,(g,w,h)=>{
  for(let i=0;i<5;i++)smile(g,41+82*i,62,32,[cream,'#ffc135','#ff8f92','#63d6cb','#ada7fb'][i])
 })
}
const shots=[
 ['Cabinet',wheel?[0,10,0]:[0,15,130],wheel?[.54,.5,1]:[-.4,.31,1],1910,1890],
 ['Inside',wheel?[0,-65,0]:[0,-40,80],wheel?[.33,1.5,.62]:[-.84,.7,1],1710,1700],
 ['Drive',wheel?[60,95,80]:[35,270,-200],wheel?[.46,-.82,-1]:[.65,.36,-1],730,610],
 ['Dock',wheel?[-320,-170,600]:[-260,-140,740],[.13,.09,1],470,635],
 ['Tray',wheel?[0,-66,454]:[240,14,675],wheel?[.58,1.23,1]:[-.46,.49,1],625,580]
]
const glassDrawer=new T.MeshStandardMaterial({color:0x539197,transparent:true,opacity:.26,roughness:.27,depthWrite:false})
function fit(){
 const [,f,pos,w,h]=shots[view],W=innerWidth,H=innerHeight
 renderer.setSize(W,H,false)
 const pad=embedded?12:H<510?110:W<=960?241:167,scale=Math.max(w/(W*.965),h/Math.max(H-pad,130))
 camera.left=-W/2;camera.right=W/2;camera.top=H/2;camera.bottom=-H/2;camera.zoom=1/scale
 controls.target.set(f[0],-f[1],f[2]);camera.position.copy(controls.target).add(new T.Vector3(...pos).normalize().multiplyScalar(3100))
 camera.updateProjectionMatrix();controls.update();dirty=true
 ;[...$('shots').children].forEach((el,i)=>el.classList.toggle('on',i===view))
 $('mode').textContent=cut?'Simulation  /  X-ray':'Simulation'
 $('xray').classList.toggle('on',cut);$('xray').setAttribute('aria-pressed',cut)
 const visibleDrive=wheel?['motor','drive','compound','battery','mount','plug']:['liftMotor','pinion','cam','even','odd','saddle','journal','pickup','liftHub','tread0','tread1','tread2','tread3','tread4']
 for(let a of meshes){
  const {group,code}=a.userData
  const cabin=!cfg.inner.includes(group)
  const ghost=cut&&(['bed','base','walls','legs','laneLegs','bridgeLegs','wall','side1','side-1','trayLegs','deckStays','uprights','rearMount','rear','ways'].includes(group)||group==='cup'&&view===4&&wheel&&code==='0')
  a.visible=!(cut&&cabin)&&!(cut&&view===2&&!visibleDrive.includes(group))&&!(cut&&view===4&&!(wheel?['Slides','cup']:['lane','motors','frontDrive','holdDrive','front','hold','trayLegs','cup','laneLegs']).includes(group))
  if(!cut&&view===4&&['base','legs','Keel','Back','Lid','wall','rearMount','uprights','walls','rear','side1','side-1','deck','deckStays'].includes(group))a.visible=false
  if(!cut&&view===3&&cfg.inner.includes(group)&&!['wheel','cup','deck','tread0','tread1','tread2','tread3','tread4'].includes(group))a.visible=false
  if(a.isLineSegments){if((ghost&&view!==4)||group==='Lid')a.visible=false}
  else if(view===4&&cut&&group==='cup'&&code==='0'&&wheel&&data.parts[a.userData.n].desc.startsWith('Brick')){
    a.material=glassDrawer
  }else a.material=material(code,view===4?false:ghost)
 }
 shade.visible=view<2;shade.position.set(0,-cfg.y1-2,(cfg.z1+cfg.z0)/2)
 fluid.children[1].visible=!(view===4&&cut);decor.visible=!cut;balls.visible=!(view===2&&cut)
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
   if(view===4&&cut&&(val(3)>30||val(2)>-130||Math.abs(val(1))>115))continue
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
   balls.setMatrixAt(i,alive(p)&&!(view===4&&cut&&(val(2)<200||val(0)<190))?mat.makeScale(23.125,23.125,23.125).setPosition(val(0),-val(1),val(2)):mat.makeScale(0,0,0))
  }
  caught=r.receipts.filter(a=>a.t<=time-.6).length
 }
 for(let [name,s] of Object.entries(motion.moving))spin(name,s,s.ratio*rad)
 balls.instanceMatrix.needsUpdate=true
 groups.cup.position.z=drawer*(wheel?-180:126)
 if(drawer&&out){
  const id=out.id
  let p=out.xyz.slice();p[2]+=groups.cup.position.z
  balls.setMatrixAt(id,mat.makeScale(23.125,23.125,23.125).setPosition(...p))
  balls.instanceMatrix.needsUpdate=true
 }
 $('counter').textContent=(wheel?'Orbit':'Rise')+'   ·   '+caught+' / '+when.length
 $('clock').textContent=time.toFixed(1)+' s';$('seek').value=time
 renderer.render(scene,camera);dirty=false
}
function play(v){run=v;$('play').textContent=v?'Pause':time>=end?'Replay':'Play'}
function close(){drawer=0;out=0;flight=null;$('take').textContent='Pull tray';dirty=true}
function pull(i){
 const at=when[i];time=at;play(false)
 if(wheel){
  const id=r.r.catches[i][0]
  for(let j=Math.min(frames.length-1,Math.floor(time*15));j>=0;j--){
   let a=frames[j],q=-1;for(let k=2;k<a.length;k+=4)if(a[k]===id){q=k;break}
   if(q>0){out={id,xyz:[a[q+1]*.25,-a[q+3]*.25,-a[q+2]*.25]};break}
  }
 }else{const {x,y,z,id}=r.receipts[i];out={id,xyz:[x*2.5,-y*2.5,z*2.5]}}
 drawer=.0001;flight=performance.now();$('take').textContent='Return'
}
function loop(now){
 if(run&&last){
  time=Math.min(end,time+pace*Math.min(.35,(now-last)/1000));dirty=true
  if(demo&&time>=when[0]&&!done){view=4;cut=true;fit();pull(0)}
  else if(time>=end)play(false)
 }
 if(flight!==null){
  drawer=ease((now-flight)/1100);dirty=true
  if(drawer>.999){
   flight=null
   if(demo&&!done){done=true;parent.postMessage({type:'caught'},location.origin)}
  }
 }
 if(dirty)draw();last=now;requestAnimationFrame(loop)
}
const unpack=async n=>new Response((await fetch(n)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
async function boot(){
 let src,raw
 const file=wheel?'Orbit':'Rise',p='limits/input/',test=light?'run/flatinstrument':'run/flat176'
 ;[data,buf,cfg,src,motion,r,raw]=await Promise.all([get('partmap.json'),unpack('faces.bin'),get(file+'.json'),get(file+'.mpd','text'),get(p+(wheel?'wheel':'rise')+'-motion.json'),get(wheel?p+'short.json':test+'.json'),unpack(wheel?'run/orbit.bin':test+'.bin')])
 const A=cfg.R.flat()
 fluid.applyMatrix4(new T.Matrix4().set(...A.slice(0,3),0,...A.slice(3,6),cfg.ys,...A.slice(6),0,0,0,0,1))
 if(wheel){frames=JSON.parse(new TextDecoder().decode(raw));end=frames.at(-1)[0];when=r.r.catches.map(a=>a[1])}
 else{frames=new Int16Array(raw);balls.count=r.settings.n;const step=3*balls.count;for(let i=step;i<frames.length;i++)frames[i]+=frames[i-step];end=r.poses.length/20;when=r.receipts.map(a=>a.t+.6)}
 document.documentElement.style.setProperty('--pop',accent);$(wheel?'wheel':'rise').className='on'
 $('dock').href='phone.html'+(wheel?'?wheel':'')
 $('cad').href=file+'.mpd';$('bom').href=file+'.csv';$('title').textContent=file+'  /  '+cfg.parts.toLocaleString()+' parts'
 $('size').textContent=[2*cfg.x,cfg.z1-cfg.z0,cfg.y1-cfg.y0].map(x=>+(x*.4).toFixed(1)).join(' × ')+' mm assembled'
 $('info').textContent=balls.count+' loaded   /   '+when.length+' requests'
 $('bench').hidden=wheel;$('bench').href=light?'./':'?bench';$('bench').textContent=light?'300-ball stress test':'40-ball bench replay'
 $('mode').textContent='Simulation'
 $('desc').textContent=wheel?'The 24-pocket wheel replays six deliveries from a full bin with the trimmed rim. The original ball trace is reused.':light?'A lighter 40-ball trial. The paired stair loads and crank angle are logged. Motion is still prescribed.':'The five-step feeder uses a 176 mm hopper. All 300 simulated catches assume prescribed motion. The full-bin load can exceed the reference torque budget.'
 $('seek').max=end
 assemble(src);paint()
 shots.forEach(([name],i)=>{const el=document.createElement('button');el.textContent=name;el.onclick=()=>{view=i;cut=i===1||i===2||i===4;fit()};$('shots').append(el)})
 $('play').onclick=()=>{close();if(time>=end)time=0;play(!run)}
 $('speed').onchange=e=>pace=parseFloat(e.target.value)
 $('seek').oninput=e=>{close();time=Number(e.target.value);play(false)}
 $('xray').onclick=()=>{cut=!cut;fit()}
 $('take').onclick=()=>{if(drawer){close();return}view=4;cut=true;fit();pull(Math.max(0,when.filter(t=>t<=time).length-1))}
 if(demo){time=when[0]-2.65;view=4;cut=true}
 controls.addEventListener('change',()=>dirty=true);window.addEventListener('resize',fit);$('msg').hidden=true
 fit();requestAnimationFrame(loop)
}
boot().catch(e=>{$('msg').textContent='Could not load '+e;console.error(e)})
