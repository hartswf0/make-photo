import * as T from '../../ldraw/modules.min.mjs';
const $=id=>document.getElementById(id),get=async (p,mode='json')=>{
 const r=await fetch(new URL((['faces.bin','partmap.json'].includes(p)?'../../ldraw/':'')+p,import.meta.url));if(!r.ok)throw Error(p+' '+r.status);return r[mode]()
};
const canvas=$('scene'),scene=new T.Scene(),camera=new T.OrthographicCamera(-200,200,200,-200,.2,2600);
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.1));renderer.shadowMap.autoUpdate=false;renderer.shadowMap.enabled=false;renderer.shadowMap.type=T.PCFSoftShadowMap;
const controls=new T.OrbitControls(camera,canvas);controls.enablePan=true;controls.minZoom=.45;controls.maxZoom=10;controls.zoomSpeed=1.2;controls.rotateSpeed=.7;
const direct=new T.DirectionalLight(0xfff4de,2.05);direct.position.set(170,540,330);direct.castShadow=true;direct.shadow.mapSize.set(1024,1024);
Object.assign(direct.shadow.camera,{left:-300,right:300,top:340,bottom:-310,near:2,far:1400});direct.shadow.normalBias=.42;direct.shadow.bias=-.00015;direct.shadow.radius=2;
const sky=new T.HemisphereLight(0xf7faff,0xc3c2d0,1.25),rim=new T.DirectionalLight(0xf2f8ff,1.45);
rim.position.set(-250,310,-280);scene.add(sky,direct,rim);
const ground=new T.Mesh(new T.PlaneGeometry(2500,2500),new T.ShadowMaterial({opacity:.17}));ground.rotation.x=-Math.PI/2;ground.position.y=-89.65;ground.receiveShadow=true;scene.add(ground);
const env=new T.RoomEnvironment(),pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.56;env.dispose();pm.dispose();
ground.visible=false; const colors=[0xff3413,0xffb900,0x0fb889,0xfff7d5,0x1e75fc,0xfa528e,0xff6b00,0xaa54ea,0x98d512];
const partCache=new Map(),matCache=new Map(),m4=new T.Matrix4(),ballMesh=new T.InstancedMesh(new T.SphereGeometry(1,18,12),new T.MeshStandardMaterial({metalness:.01,roughness:.18}),300);
ballMesh.receiveShadow=true;ballMesh.frustumCulled=false;
for(let i=0;i<300;i++)ballMesh.setColorAt(i,new T.Color(colors[(i*5+Math.floor(i/7)+Math.floor(i/19))%colors.length]));
scene.add(ballMesh);
// Keep actual library surface triangles. Drop stud tubes, coupled studs and internal webs.
function partGeometry(file,rim=false){
 const key=file+rim
 if(partCache.has(key))return partCache.get(key);
 const def=data.parts[file];if(!def)throw Error('Part missing '+file);
 const groups=new Map();
 for(let [code,pos,norm] of def.faces){
  if(!groups.has(code))groups.set(code,[[],[]]);
  const [p,n]=groups.get(code);p.push(new Float32Array(buf,...pos));n.push(new Float32Array(buf,...norm));
 }
 let out=[];
 for(let [code,attr] of groups){
  const g=new T.BufferGeometry();
  attr.forEach((a,k)=>{
   let v=new Float32Array(a.reduce((s,z)=>s+z.length,0)),i=0;
   for(let z of a){v.set(z,i);i+=z.length}
   g.setAttribute(k?'normal':'position',new T.Float32BufferAttribute(v,3))
  })
  const p=g.attributes.position.array
  const shell=[]
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  for(let i=0;i<p.length;i+=9){
   if(rim&&p[i+1]<=0&&p[i+4]<=0&&p[i+7]<=0||[0,1,2].some(k=>[min.getComponent(k),max.getComponent(k),...(k===1?[0]:[])].some(v=>Math.abs(p[i+k]-v)<.01&&Math.abs(p[i+k+3]-v)<.01&&Math.abs(p[i+k+6]-v)<.01)))shell.push(i/3,i/3+1,i/3+2)
  }
  g.setIndex(shell)
  out.push([code,g])
 }
 partCache.set(key,out);return out
}
function material(code,mode){
 const id=code+'_'+mode;if(matCache.has(id))return matCache.get(id);
 let clear=code==='47',color=new T.Color(data.colors[code]||'#67747c');
 let m;
 if(mode==='ghost')m=new T.MeshBasicMaterial({color:0x48b2dd,opacity:clear?.009:.024,transparent:true,depthWrite:false});
 else {
  m=new T.MeshStandardMaterial({color,metalness:.015,roughness:.29,transparent:clear,opacity:clear?.115:1,depthWrite:!clear});
  if(mode==='lit'){m.emissive.copy(color);m.emissiveIntensity=.33}
 }
 matCache.set(id,m);return m
}
function parseMPD(src){
 let sections=new Map(),part;
 for(let row of src.trim().split(/\r?\n/)){
  let a=row.trim().split(/\s+/);
  if(a[0]==='0'&&a[1]==='FILE'){part=[];sections.set(a[2],part)}
  if(a[0]!=='1')continue;
  let [x,y,z,A,B,C,D,E,F,G,H,I]=a.slice(2,14).map(Number);
  const mat=new T.Matrix4().set(A,B,C,x,D,E,F,y,G,H,I,z,0,0,0,1);
  if(Math.abs(mat.determinant()-1)>.0001)throw Error('Invalid transform');
  part.push({file:a[14],code:a[1],mat});
 }
 const groups=[],picks=[];let count=0;
 for(let ref of sections.values().next().value){
  const list=sections.get(ref.file),g=new T.Group(),name=ref.file.split('.')[0],dynamic=moving.has(name),buckets=new Map();
  g.name=name;
  let n=0;
  for(let p of list){
   p.mat.premultiply(ref.mat);p.group=name;p.id=++count;
   p.rim=name==='wall'&&p.mat.elements[13]<-510;let b=p.file+' '+p.code+p.rim;
   if(!buckets.has(b))buckets.set(b,[]);
   buckets.get(b).push(p);
   n+=24
  }
  let edgeArray=new Float32Array(n),idx=0;
  const pt=new T.Vector3();
  for(let [id,items] of buckets){
   let {file,code:primary}=items[0];
   for(let [c,geom] of partGeometry(file,items[0].rim)){
    let code=c==='16'?primary:c;
    let mesh=new T.InstancedMesh(geom,material(code,'regular'),items.length);
    mesh.userData={items,code,dynamic};mesh.frustumCulled=false;
    items.forEach((p,i)=>mesh.setMatrixAt(i,p.mat));g.add(mesh);picks.push(mesh)
   }
   const geo=partGeometry(file,items[0].rim)[0][1]
   let {min,max}=geo.boundingBox
   for(let p of items){
    const pts=[[min.x,min.z],[max.x,min.z],[max.x,max.z],[min.x,max.z]]
    for(let j=0;j<4;j++)for(let k of [j,(j+1)%4]){
     pt.set(pts[k][0],0,pts[k][1]).applyMatrix4(p.mat);pt.toArray(edgeArray,idx);idx+=3
    }
   }
  }
  // Exterior boundary edges only.
  const outline=new T.BufferGeometry();outline.setAttribute('position',new T.Float32BufferAttribute(edgeArray,3));
  const edges=new T.LineSegments(outline,new T.LineBasicMaterial({color:0x162637,transparent:true,opacity:.17,depthWrite:false}));
  edges.renderOrder=2;g.add(edges);
  groups.push({name,g,edges,dynamic})
 }
 let root=new T.Group();root.scale.set(.4,-.4,.4);for(let a of groups)root.add(a.g);
 return {groups,picks,root,count}
}
const moving=new Set(['wheel'])
const cradle=new T.Group(),model=new T.Group()
scene.add(cradle);cradle.add(model,ballMesh);model.rotation.x=Math.PI/2
let rig,data,buf,frames,caseData,active,version=0,run=true,t=0,end=0,speed=2,view=0,ghost=true,dirty=true
const cache={}
function mode(){
 for(let {name,g,edges} of rig.groups){
  let clear=ghost&&(name==='wall'||view===1||view===2&&name!=='wheel')
  g.visible=name!=='cup'||caseData.c.cup===true
  for(let m of g.children)if(m.isInstancedMesh){
   let k=m.userData.code
   m.visible=!(name==='wall'&&ghost&&k==='47');m.material=material(k,clear?'ghost':'regular')
   if(clear)m.material.opacity=name==='wall'?.004:name==='cup'?.071:.016
  }
  edges.material.color.set(clear?0x62b5da:0x091932)
  edges.visible=!(name==='wall'&&ghost);edges.material.opacity=clear?(name==='cup'?.30:.034):name==='wall'?.083:.26
  if(name==='wall'&&!ghost)edges.material.color.set(0x8fc1ce)
 }
 $('last').textContent=ghost?'Regular':'X-ray'
 dirty=true
}
function fit(){
 if(!caseData)return
 const w=innerWidth,h=innerHeight
 renderer.setSize(w,h,false)
 const span=Math.max((view?218:565)*h/w,(view?190:532)*h/Math.max(155,h-165))
 camera.left=-w/h*200;camera.right=-camera.left;camera.zoom=400/span
 camera.setViewOffset(w,h,0,20,w,h)
 const focus=new T.Vector3(...[[0,0,28],[0,123,-24],[0,147,5]][view])
 const v=new T.Vector3(...[[.24,-.38,1],[.85,-.34,-.49],[.29,-.35,1]][view])
 controls.target.copy(focus.applyQuaternion(cradle.quaternion))
 camera.position.copy(controls.target).add(v.applyQuaternion(cradle.quaternion).normalize().multiplyScalar(740))
 camera.updateProjectionMatrix();controls.update();dirty=true
 $('shot').textContent=['Outlet','Full','Cup'][view]
 if(!caseData.c.cup&&view===2)$('shot').textContent='Full'
}
const positions=new Int32Array(300)
function draw(){
 const i=Math.min(frames.length-1,Math.max(0,Math.floor(t*15)-1)),a=frames[i],b=frames[i+1]||a
 const f=Math.max(0,Math.min(1,(t-a[0])*15))
 rig.groups.find(x=>x.name==='wheel').g.rotation.y=a[1]+(b[1]-a[1])*f
 positions.fill(-1)
 for(let j=2;j<b.length;j+=4)positions[b[j]]=j
 const {r,c}=caseData
 for(let j=0;j<c.count;j++)ballMesh.setMatrixAt(j,m4.makeScale(0,0,0))
 for(let j=2;j<a.length;j+=4){
  const id=a[j],k=positions[id],v=index=>.1*(a[j+index]+(k<0?0:b[k+index]-a[j+index])*f)
  const rad=c.d/2
  ballMesh.setMatrixAt(id,m4.makeScale(rad,rad,rad).setPosition(v(1),v(2),v(3)))
 }
 ballMesh.instanceMatrix.needsUpdate=true
 const exits=r.events.filter(e=>e[1]<=t).length,caught=r.catches?.filter(e=>e[1]<=t).length
 $('status').textContent=c.cup? (r.log.filter(e=>e.time<=t).length+' requested · '+exits+' out · '+caught+' caught'):(exits+' out · '+(c.count-exits)+' left')
 $('clock').textContent=t.toFixed(1)+' s'
 $('seek').value=Math.round(t*1000)
 renderer.render(scene,camera);dirty=false
}
function play(on){run=on;$('pause').textContent=on?'Pause':'Play'}
async function select(key){
 let id=++version
 const file=key==='run4'?'wide':'rotor'
 for(let b of document.querySelectorAll('[data-test]'))b.classList.toggle('active',b.dataset.test===key)
 $('info').textContent='Loading…'
 const [binary,res,src]=await Promise.all([fetch(key+'.bin'),get(key+'.json'),get(file+'.mpd','text')])
 const film=await new Response(binary.body.pipeThrough(new DecompressionStream('gzip'))).json()
 if(id!==version)return
 if(rig)model.remove(rig.root)
 rig=cache[file]??=parseMPD(src);model.add(rig.root)
 active=key;frames=film;caseData=res
 const c=res.c
 cradle.rotation.x=(c.tilt-90)*Math.PI/180
 ballMesh.count=c.count;end=frames.at(-1)[0];$('seek').max=Math.floor(end*1000)
 $('info').textContent=(key==='duty5'?'300 loose · to empty':key==='duty3'?'300 loose · first calls':key==='duty0'?'40 loose · to empty':key==='run4'?'40 loose · 22-stud radius':'40 loose · 21-stud radius')+'  /  '+c.tilt+'°  /  LDraw'
 view=0;t=0;mode();fit();play(true)
}
let last=0
function loop(now){
 const dt=Math.min(.12,(now-last)/1000);last=now
 if(run){t+=dt*speed;if(t>=end){t=end;play(false)}dirty=true}
 if(dirty)draw()
 requestAnimationFrame(loop)
}
async function boot(){
 [data,buf]=await Promise.all([get('partmap.json'),get('faces.bin','arrayBuffer').then(b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())])
 const key=new URLSearchParams(location.search).get('test')
 await select(['duty5','duty0','run4','run6'].includes(key)?key:'duty3')
 for(let b of document.querySelectorAll('[data-test]'))b.onclick=()=>select(b.dataset.test)
 $('seek').oninput=e=>{play(false);t=+e.target.value/1000;dirty=true}
 $('pause').onclick=()=>{if(t>=end)t=0;play(!run)}
 $('speed').onclick=()=>{speed=speed===2?4:speed===4?8:speed===8?48:speed===48?.5:speed===.5?1:2;$('speed').textContent=speed+'×'}
 $('shot').onclick=()=>{view=view===0?2:view===2&&caseData.c.cup?1:0;ghost=true;mode();fit()}
 $('last').onclick=()=>{ghost=!ghost;mode()}
 $('reset').onclick=()=>{view=0;ghost=true;t=0;mode();fit();play(true)}
 controls.addEventListener('change',()=>dirty=true)
 addEventListener('resize',fit)
 requestAnimationFrame(loop)
}
boot().catch(e=>{$('status').textContent='Replay unavailable';console.error(e)})
