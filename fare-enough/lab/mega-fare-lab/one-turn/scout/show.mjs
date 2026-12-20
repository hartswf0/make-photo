import * as T from '../ldraw/modules.min.mjs';
const $=id=>document.getElementById(id),get=async (p,mode='json')=>{
 const r=await fetch(new URL((['faces.bin','partmap.json'].includes(p)?'../ldraw/':'')+p,import.meta.url));if(!r.ok)throw Error(p+' '+r.status);return r[mode]()
};
const canvas=$('scene'),scene=new T.Scene(),camera=new T.OrthographicCamera(-200,200,200,-200,.2,2600);
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.autoUpdate=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const controls=new T.OrbitControls(camera,canvas);controls.enablePan=true;controls.minZoom=.45;controls.maxZoom=10;controls.zoomSpeed=1.2;controls.rotateSpeed=.7;
const direct=new T.DirectionalLight(0xfff4de,2.05);direct.position.set(170,540,330);direct.castShadow=true;direct.shadow.mapSize.set(1024,1024);
Object.assign(direct.shadow.camera,{left:-300,right:300,top:340,bottom:-310,near:2,far:1400});direct.shadow.normalBias=.42;direct.shadow.bias=-.00015;direct.shadow.radius=2;
const sky=new T.HemisphereLight(0xf7faff,0xc3c2d0,1.25),rim=new T.DirectionalLight(0xf2f8ff,1.45);
rim.position.set(-250,310,-280);scene.add(sky,direct,rim);
const ground=new T.Mesh(new T.PlaneGeometry(2500,2500),new T.ShadowMaterial({opacity:.17}));ground.rotation.x=-Math.PI/2;ground.position.y=-89.65;ground.receiveShadow=true;scene.add(ground);
const env=new T.RoomEnvironment(),pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.56;env.dispose();pm.dispose();
const colors=[0xff3413,0xffb900,0x0fb889,0xfff7d5,0x1e75fc,0xfa528e,0xff6b00,0xaa54ea,0x98d512];
const partCache=new Map(),matCache=new Map(),m4=new T.Matrix4(),ballMesh=new T.InstancedMesh(new T.SphereGeometry(1,36,22),new T.MeshStandardMaterial({metalness:.01,roughness:.18}),300);
ballMesh.receiveShadow=true;ballMesh.frustumCulled=false;
for(let i=0;i<300;i++)ballMesh.setColorAt(i,new T.Color(colors[(i*5+Math.floor(i/7)+Math.floor(i/19))%colors.length]));
scene.add(ballMesh);
function partGeometry(file){
 if(partCache.has(file))return partCache.get(file);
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
  });out.push([code,g])
 }
 partCache.set(file,out);return out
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
   let b=p.file+' '+p.code;
   if(!buckets.has(b))buckets.set(b,[]);
   buckets.get(b).push(p);
   n+=data.parts[p.file].edges.reduce((a,r)=>a+r[1],0)
  }
  let edgeArray=new Float32Array(n),idx=0;
  const pt=new T.Vector3();
  for(let [id,items] of buckets){
   let {file,code:primary}=items[0];
   for(let [c,geom] of partGeometry(file)){
    let code=c==='16'?primary:c;
    let mesh=new T.InstancedMesh(geom,material(code,'regular'),items.length);
    mesh.userData={items,code,dynamic};mesh.frustumCulled=false;
    items.forEach((p,i)=>mesh.setMatrixAt(i,p.mat));g.add(mesh);picks.push(mesh)
   }
   for(let p of items)for(let off of data.parts[file].edges){
    let xyz=new Float32Array(buf,...off);
    for(let i=0;i<xyz.length;i+=3){
     pt.fromArray(xyz,i).applyMatrix4(p.mat);pt.toArray(edgeArray,idx);idx+=3
    }
   }
  }
  const outline=new T.BufferGeometry();outline.setAttribute('position',new T.Float32BufferAttribute(edgeArray,3));
  const edges=new T.LineSegments(outline,new T.LineBasicMaterial({color:0x162637,transparent:true,opacity:.17,depthWrite:false}));
  edges.renderOrder=2;g.add(edges);
  groups.push({name,g,edges,dynamic})
 }
 let root=new T.Group();root.scale.set(.4,-.4,.4);for(let a of groups)root.add(a.g);
 return {groups,picks,root,count}
}
const moving=new Set(['front','back']),labels={rail:'Two stops',big:'Wider insert',wrong:'Wrong insert',pinch:'Blade interference',slow:'Late pickup'}
let data,buf,rig,trace,key,t=0,speed=.5,run=true,xray=true,overview=false,dirty=true,version=0
const slope=new T.Group();scene.add(slope);slope.add(ballMesh);ground.visible=false;ballMesh.count=3
function look(){
 document.body.classList.toggle('x',xray)
 $('mode').textContent=xray?'Regular':'X-ray'
 if(!rig)return
 for(let {g,name,dynamic,edges} of rig.groups){
  const ghost=xray&&['cover','frame'].includes(name)
  for(let mesh of g.children)if(mesh.isInstancedMesh){
   mesh.material=material(mesh.userData.code,ghost?'ghost':dynamic?'lit':'regular')
   mesh.castShadow=!ghost&&!dynamic;mesh.receiveShadow=!ghost
  }
  edges.material.color.set(ghost?0x74d4e7:0x17251d);edges.material.opacity=ghost?.115:.23
 }
 renderer.shadowMap.needsUpdate=true;dirty=true
}
function fit(){
 const {width:w,height:h}=canvas.getBoundingClientRect()
 if(!w||!h)return
 renderer.setSize(w,h,false)
 const maxH=Math.max(150,h-240),span=Math.max((overview?182:123)*h/maxH,(overview?410:186)*h/w)
 const target=new T.Vector3(overview?-140:-34,overview?14:29,0).applyQuaternion(slope.quaternion)
 camera.left=-w/h*200;camera.right=-camera.left;camera.zoom=400/span
 camera.setViewOffset(w,h,0,24,w,h)
 controls.target.copy(target);camera.position.copy(target).add(new T.Vector3(.36,.42,1).normalize().multiplyScalar(720))
 camera.updateProjectionMatrix();controls.update();dirty=true
 $('home').textContent=overview?'Close-up':'Fit rail'
}
async function select(k){
 let id=++version
 let [model,v]=await Promise.all([get(k+'.mpd','text'),get(k+'-replay.json')])
 if(id!==version)return
 const next=parseMPD(model)
 if(rig){rig.root.removeFromParent();for(let {edges} of rig.groups){edges.geometry.dispose();edges.material.dispose()}for(let m of rig.picks)m.dispose()}
 rig=next;trace=v;key=k;t=0;overview=false
 slope.rotation.z=-v.s.angle*Math.PI/180;slope.add(rig.root)
 for(let b of document.querySelectorAll('[data-key]'))b.classList.toggle('active',k===b.dataset.key)
 $('headline').textContent=labels[k];$('info').textContent=v.c.d+' mm · '+v.s.angle+'° · '+rig.count+' parts'
 $('mpd').href=k+'.mpd';$('time').max=Math.round(v.frames.at(-1)[0]*1000)
 look();fit();play(true)
}
function play(val){run=val;$('pause').textContent=val?'Pause':'Play';if(val&&trace&&t>=trace.frames.at(-1)[0])t=0}
function draw(){
 let f=trace.frames,a=Math.min(f.length-1,Math.floor(t*30)),b=f[a+1]||f[a],frac=t*30-a
 const val=i=>f[a][i]+frac*((b[i]??f[a][i])-f[a][i])
 for(let {name,g} of rig.groups)if(moving.has(name))g.position.y=-val(name==='front'?1:2)*2.5
 const passed=trace.events.filter(e=>e.t<=t)
 for(let i=0;i<3;i++){
  let j=5+3*i
  if(f[a][j]==null||passed.some(e=>e.id===i))m4.makeScale(0,0,0)
  else{let r=trace.c.d/2;m4.makeScale(r,r,r).setPosition(val(j),val(j+1),val(j+2))}
  ballMesh.setMatrixAt(i,m4)
 }
 ballMesh.instanceMatrix.needsUpdate=true
 const done=t>=f.at(-1)[0]-.001,phase=(t-1.2)%2
 $('phase').textContent=done?({double:'Fault · multiple exits',start:'Fault · no arrival',overlap:'Stop · overlap limit'})[trace.fail]||'Complete':t<1.2?'Load rail':phase<.34?'Hold follower':phase<.87?'Release lead ball':phase<1.13?'Close front stop':'Reload'
 $('out').textContent=passed.length+' out'
 $('status').textContent=done?(trace.fail?'Failed trial':'3 single exits'):'Gate load · '+Math.max(val(3),val(4)).toFixed(2)+' N est.'
 $('time').value=Math.round(t*1000)
 renderer.render(scene,camera);dirty=false
}
let last=0
function loop(now){
 requestAnimationFrame(loop)
 let dt=Math.min(.15,(now-last)*.001);last=now
 if(!rig||$('view').hidden)return
 if(run){t+=dt*speed;const end=trace.frames.at(-1)[0];if(t>=end){t=end;play(false)}dirty=true}
 if(dirty)draw()
}
$('time').oninput=e=>{play(false);t=+e.target.value/1000;dirty=true}
$('pause').onclick=()=>play(!run);$('replay').onclick=()=>{t=0;play(true)}
$('speed').onclick=()=>{speed=speed===1?.25:speed===.25?.5:1;$('speed').textContent=speed===1?'1×':speed===.5?'½×':'¼×'}
$('mode').onclick=()=>{xray=!xray;look()};$('home').onclick=()=>{overview=!overview;fit()}
controls.addEventListener('change',()=>dirty=true)
new ResizeObserver(fit).observe(canvas)
async function load(){
 [data,buf]=await Promise.all([get('partmap.json'),get('faces.bin','arrayBuffer').then(b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())])
 const k=new URLSearchParams(location.search).get('test')
 await select(Object.hasOwn(labels,k)?k:'rail')
 for(let elem of document.querySelectorAll('[data-key]'))elem.onclick=()=>select(elem.dataset.key)
 requestAnimationFrame(loop)
}
load().catch(e=>{$('headline').textContent='Replay unavailable';console.error(e)})
