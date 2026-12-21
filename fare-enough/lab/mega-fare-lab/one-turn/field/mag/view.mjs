import * as T from '../../ldraw/modules.min.mjs';
const $=id=>document.getElementById(id),get=async (p,mode='json')=>{
 const r=await fetch(new URL((['faces.bin','partmap.json'].includes(p)?'../../ldraw/':'')+p,import.meta.url));if(!r.ok)throw Error(p+' '+r.status);return r[mode]()
};
const canvas=$('scene'),scene=new T.Scene(),camera=new T.OrthographicCamera(-200,200,200,-200,.2,2600);
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.autoUpdate=false;renderer.shadowMap.enabled=false;renderer.shadowMap.type=T.PCFSoftShadowMap;
const controls=new T.OrbitControls(camera,canvas);controls.enablePan=true;controls.minZoom=.09;controls.maxZoom=10;controls.zoomSpeed=1.2;controls.rotateSpeed=.7;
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
const moving=new Set(['slider'])
let t=0,playing=true,mode=0,rig,frames,data,buf,ghost=true,dirty=true,last=0,visible=true
ground.visible=false
const chassis=new T.Group(),plan=new T.Group(),z=-624
scene.add(chassis,plan)
function cuboid(l,h,b,edge=false){
 const pts=Array.from({length:8},(_,i)=>new T.Vector3((i&1?1:-1)*l/2,(i&2?1:-1)*h/2,(i&4?1:-1)*b/2))
 const geo=new T.BufferGeometry()
 if(edge){
  const pairs=[]
  for(let i=0;i<8;i++)for(let bit of [1,2,4])if(!(i&bit))pairs.push(pts[i],pts[i|bit])
  return geo.setFromPoints(pairs)
 }
 const tri=[]
 for(let [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])tri.push(pts[a],pts[b],pts[c],pts[a],pts[c],pts[d])
 geo.setFromPoints(tri);geo.computeVertexNormals();return geo
}
function shape(group,x,y,z,l,h,b,color,opacity=1){
 const mesh=new T.Mesh(cuboid(l,h,b),new T.MeshStandardMaterial({color,roughness:.4,transparent:opacity<1,opacity,depthWrite:opacity===1}))
 mesh.position.set(x,y,z);group.add(mesh)
 if(opacity<1){
  const wire=new T.LineSegments(cuboid(l,h,b,true),new T.LineBasicMaterial({color,transparent:true,opacity:.44}));mesh.add(wire)
 }
 return mesh
}
const cyan=0x78daef,blue=0x258fb8
function path(group,z){
 let sl=shape(group,-238,-104,z,Math.hypot(492,112),6.4,24,0xdedbd1);sl.rotation.z=Math.atan2(-112,492)
 for(let k of [-1,1])shape(group,-238,-85,z+16*k,492,150,8,cyan,.05)
 shape(group,-488,-35,z,8,54,24,cyan,.1)
}
path(chassis,z)
for(let k of [-1,1])shape(chassis,-488,-10,z+16*k,992,6.4,8,blue,.32)
const common=new T.Group();scene.add(common)
let ramp=shape(common,40,-276,-320,64,6.4,Math.hypot(656,152),0xc3e4ec)
ramp.rotation.x=Math.atan2(152,656)
for(let args of [[76,-238,-320,8,240,656],[4,-265,-320,8,166,656],[40,-200,-652,64,200,8],[40,-390,156,88,100,8],[40,-395,-4,88,78,8],[-8,-392,76,8,94,152],[88,-392,76,8,94,152]])shape(common,...args,cyan,.12)
shape(common,40,-435,76,88,8,152,0xffbe4b)
for(let i=0;i<=20;i++)shape(plan,-240,15,-32*i,488,28,8,cyan,.25)
for(let i=0;i<=15;i++)shape(plan,-32*i,15,-320,8,28,640,cyan,.13)
for(let i=0;i<20;i++){
 let q=-16-32*i
 shape(plan,-248,-3.2,q,496,6.4,31.8,i===19?0xffbd26:blue)
 let sl=shape(plan,-238,-104,q,Math.hypot(492,112),6.4,24,0x9dbbc7);sl.rotation.z=Math.atan2(-112,492)
}
const trail=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffbd26,transparent:true,opacity:.79}))
scene.add(trail)
function toggle(){
 if(!rig)return
 for(let {dynamic,edges,g} of rig.groups){
  let clear=ghost&&!dynamic
  edges.material.color.set(clear?cyan:0x162637);edges.material.opacity=clear?.28:.22
  for(let m of g.children)if(m.isInstancedMesh)m.material=material(m.userData.code,clear?'ghost':'regular')
 }
 $('mode').classList.toggle('on',ghost)
 dirty=true
}
function fit(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false)
 const span=Math.max([195,763,937][mode]*h/Math.max(120,h-145),[245,1040,935][mode]*h/w)
 camera.left=-w/h*200;camera.right=-camera.left;camera.zoom=400/span
 camera.setViewOffset(w,h,0,51,w,h)
 const center=mode===0?new T.Vector3(-44,-46,z):new T.Vector3(-227,-187,-270)
 controls.target.copy(center)
 camera.position.copy(center).add((mode===0?new T.Vector3(.36,.44,1):mode===1?new T.Vector3(-.66,.42,1):new T.Vector3(-.56,1.48,1)).normalize().multiplyScalar(1160))
 camera.updateProjectionMatrix();controls.update();dirty=true
}
let lastX=0
function switchMode(i){
 mode=i
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',+b.dataset.mode===i))
 plan.visible=i===2;chassis.visible=rig.root.visible=i!==2;common.visible=i!==0;trail.visible=i===1
 $('time').disabled=$('run').disabled=$('mode').disabled=i===2
 lastX=0;fit()
}
function play(b){playing=b;$('run').textContent=b?'Pause':'Play'}
function render(){
 const a=Math.min(frames.length-1,Math.floor(t*30)),f=frames[a],b=frames[a+1]||f
 const k=t*30-a,lerp=j=>f[j]+(b[j]-f[j])*k
 let num=0,turn=Math.min(14,Math.max(0,Math.floor((t-.5)/3)))
 function ball(id,x,y,z){ballMesh.setMatrixAt(num,m4.makeScale(9.25,9.25,9.25).setPosition(x,y,z));ballMesh.setColorAt(num++,new T.Color(colors[(id*5)%colors.length]))}
 if(mode===2){
  for(let j=0;j<300;j++)ball(j,-16-(j%15)*32,9.25,-16-Math.floor(j/15)*32)
  $('label').textContent='Storage plan · 20 × 15 cells';$('tally').textContent='Preloaded'
 }else{
  const dx=lerp(1)
  rig.groups.find(g=>g.dynamic).g.position.x=dx*2.5
  if(!mode){
    const shift=Math.min(0,dx+32)
    camera.position.x+=shift-lastX;controls.target.x+=shift-lastX;lastX=shift
  }
  for(let j=2;j<f.length;j+=4){
   const pos=u=>b[j]===f[j]?lerp(j+u):f[j+u]
   ball(f[j],pos(1),pos(2),pos(3))
  }
  if(mode===1){
   const pts=[]
   for(let i=Math.max(0,a-69);i<=a;i++)if(frames[i][2]===turn)pts.push(new T.Vector3(...frames[i].slice(3,6)))
   trail.geometry.dispose();trail.geometry=new T.BufferGeometry().setFromPoints(pts.slice(1).flatMap((v,i)=>[pts[i],v]))
  }
  $('label').textContent=mode===0?'LDraw cells · 32 mm step':'Row 20 · simulated ramps'
  $('tally').textContent=(15-num)+' / 15 caught'
 }
 ballMesh.count=num;ballMesh.instanceMatrix.needsUpdate=true;ballMesh.instanceColor.needsUpdate=true
 $('time').value=Math.round(t*1000)
 renderer.render(scene,camera);dirty=false
}
function loop(now){
 requestAnimationFrame(loop)
 const dt=Math.min(.12,(now-last)*.001);last=now
 if(!visible)return
 if(playing&&mode!==2){
  t+=dt*(mode===0?.68:.82);if(t>45.5)t=0;dirty=true
 }
 if(dirty)render()
}
async function main(){
 let src
 ;[data,buf,src,frames]=await Promise.all([get('partmap.json'),get('faces.bin','arrayBuffer').then(b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),get('magazine.mpd','text'),get('motion.json')])
 rig=parseMPD(src);rig.root.position.z=z;scene.add(rig.root)
 $('run').onclick=()=>play(!playing)
 $('mode').onclick=()=>{ghost=!ghost;toggle()}
 $('time').oninput=e=>{t=e.target.value/1000;play(false);dirty=true}
 $('home').onclick=()=>{t=0;lastX=0;fit();play(true)}
 $('zoom').onclick=()=>{camera.zoom=Math.min(10,camera.zoom*1.35);camera.updateProjectionMatrix();dirty=true}
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>switchMode(+b.dataset.mode))
 controls.addEventListener('change',()=>dirty=true)
 new ResizeObserver(()=>{lastX=0;fit()}).observe(canvas)
 new IntersectionObserver(([e])=>visible=e.isIntersecting).observe(canvas)
 switchMode(0);toggle();requestAnimationFrame(loop)
}
main().catch(e=>{$('label').textContent='Geometry unavailable';console.error(e)})
