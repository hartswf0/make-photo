import * as T from '../../ldraw/modules.min.mjs';
const trial=[11,19].includes(+location.hash.slice(1))?+location.hash.slice(1):4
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
   p.rim=(name==='rear'||name.startsWith('side'))&&p.mat.elements[13]<-440;let b=p.file+' '+p.code+p.rim;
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
const moving=new Set(['front','hold','tread0','tread1','tread2','tread3','tread4'])
let data,buf,rig,r,frames,count,t=0,end=0,speed=1,run=true,view=0,ghost=true,dirty=true
const group=new T.Group()
scene.add(group);group.rotation.z=-Math.PI/15;group.add(ballMesh)
let parts={}
function mode(){
 for(let {name,g,edges} of rig.groups){
  const transparent=ghost&&(name.startsWith('side')||name==='rear')
  g.visible=!transparent
  for(let m of g.children)if(m.isInstancedMesh){
   let k=m.userData.code
   const clear=ghost&&k==='47'
   m.material=material(k,clear?'ghost':'regular')
   if(clear)m.material.opacity=.05
  }
  edges.material.opacity=name==='lane'||name==='cup'?.14:.35
 }
 $('last').textContent=ghost?'Regular':'X-ray';dirty=true
}
function fit(){
 const w=innerWidth,h=innerHeight
 renderer.setSize(w,h,false)
 let scale=[650,255,212,255][view],span=Math.max(scale*h/w,(view===0?421:235)*h/Math.max(155,h-182))
 camera.left=-w/h*200;camera.right=-camera.left;camera.zoom=400/span
 camera.setViewOffset(w,h,0,6,w,h)
 const focus=new T.Vector3(...[[-55,48,85],[25,46,0],[102,89,121],[102,44,185]][view])
 const v=new T.Vector3(...[[-.75,.86,1],[-.25,.45,1],[-1,.38,.46],[-1,.57,.55]][view])
 controls.target.copy(focus.applyQuaternion(group.quaternion))
 camera.position.copy(controls.target).add(v.applyQuaternion(group.quaternion).normalize().multiplyScalar(820))
 camera.updateProjectionMatrix();controls.update();dirty=true
 for(let b of document.querySelectorAll('[data-cam]'))b.classList.toggle('active',view===+b.dataset.cam)
}
const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
function draw(){
 const k=Math.min(count-1,Math.max(0,t*20-1)),a=Math.floor(k),b=Math.min(a+1,count-1),f=k-a
 const clock=r.poses[a][0]*(1-f)+r.poses[b][0]*f,amp=ease(2*(clock%1)>1?2-2*(clock%1):2*(clock%1)),real=t-.6
 for(let j=0;j<5;j++)parts['tread'+j].position.y=-2.5*(j%2?-32:j?32:36)*amp
 const calls=r.starts.filter(s=>s<=real),u=real-(calls.at(-1)??-10)
 const delta=[31*(ease((u-.38)/.18)-ease((u-.87)/.19)),(r.settings.tip-34)*(ease((u-.02)/.32)-ease((u-1.13)/.29))]
 for(let [j,name] of ['front','hold'].entries()){
  parts[name].position.set(0,-delta[j]*2.5*Math.cos(Math.PI/15),delta[j]*2.5*Math.sin(Math.PI/15))
 }
 const alive=i=>frames[i]||frames[i+1]||frames[i+2]
 const {n,d}=r.settings;ballMesh.count=n
 for(let i=0;i<n;i++){
  const p=3*(n*a+i),q=3*(n*b+i)
  const get=j=>(frames[p+j]+(alive(q)?frames[q+j]-frames[p+j]:0)*f)*.1
  if(!alive(p))m4.makeScale(0,0,0);else m4.makeScale(d/2,d/2,d/2).setPosition(get(0),get(1),get(2))
  ballMesh.setMatrixAt(i,m4)
 }
 ballMesh.instanceMatrix.needsUpdate=true
 const out=r.events.filter(o=>o.t<=real+.00001).length,caught=r.receipts.filter(o=>o.t<=real).length
 $('status').textContent=calls.length+' requested · '+out+' out · '+caught+' caught'
 if(trial===11&&out>1){$('status').textContent='1 request · 2 out · STOP';$('status').style.color='#ff9976'}else $('status').style.color=''
 $('clock').textContent=t.toFixed(1)+' s';$('seek').value=t*1000
 renderer.render(scene,camera);dirty=false
}
function play(v){run=v;$('pause').textContent=v?'Pause':'Play'}
function pace(v){speed=v;$('speed').textContent=v+'×'}
let last=0
function loop(now){
 const dt=Math.min(.125,(now-last)/1000);last=now
 if(run){t+=dt*speed;if(t>=end){t=end;play(false)}dirty=true}
 if(dirty)draw()
 requestAnimationFrame(loop)
}
async function boot(){
 const unpack=async u=>new Response((await fetch(u)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 let src,raw
 ;[data,buf,src,r,raw]=await Promise.all([get('partmap.json'),unpack('../../ldraw/faces.bin'),get('Rise.mpd','text'),get('flat'+trial+'.json'),unpack('flat'+trial+'.bin')])
 frames=new Int16Array(raw)
 for(let i=r.settings.n*3;i<frames.length;i++)frames[i]+=frames[i-r.settings.n*3]
 count=r.poses.length;end=Math.max(count/20,r.events.at(-1).t+.6)
 $('seek').max=Math.ceil(end*1000)
 rig=parseMPD(src);group.add(rig.root)
 for(let {name,g} of rig.groups)parts[name]=g
 $('info').textContent=trial===4?'300 loose balls · 18.5 mm · '+rig.count+' LDraw parts':'60 balls · 16 mm · '+r.settings.tip+' mm gate gap'
 if(trial!==4){view=2;t=2.65;pace(.5)}
 $('compare').value=String(trial)
 $('compare').onchange=e=>{location.hash=e.target.value;location.reload()}
 if(trial===11)$('shot').textContent='Double'
 mode();fit()
 for(let b of document.querySelectorAll('[data-cam]'))b.onclick=()=>{view=+b.dataset.cam;fit()}
 $('seek').oninput=e=>{play(false);t=+e.target.value/1000;dirty=true}
 $('pause').onclick=()=>{if(t>=end)t=0;play(!run)}
 $('speed').onclick=()=>pace(speed===.5?1:speed===1?4:speed===4?12:speed===12?48:.5)
 $('shot').onclick=()=>{t=trial===11?2.65:end-6;pace(trial===11?.5:1);view=trial===11?2:3;fit();play(true)}
 $('last').onclick=()=>{ghost=!ghost;mode()}
 $('reset').onclick=()=>{view=0;ghost=true;t=0;pace(1);mode();fit();play(true)}
 controls.addEventListener('change',()=>dirty=true)
 addEventListener('resize',fit)
 requestAnimationFrame(loop)
}
boot().catch(e=>{$('status').textContent='Replay unavailable';console.error(e)})
