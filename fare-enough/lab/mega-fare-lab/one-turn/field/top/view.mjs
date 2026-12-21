import * as T from '../../ldraw/modules.min.mjs';
const $=id=>document.getElementById(id),get=async (p,mode='json')=>{
 const r=await fetch(new URL((['faces.bin','partmap.json'].includes(p)?'../../ldraw/':'')+p,import.meta.url));if(!r.ok)throw Error(p+' '+r.status);return r[mode]()
};
const canvas=$('scene'),scene=new T.Scene(),camera=new T.OrthographicCamera(-200,200,200,-200,.2,2600);
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.autoUpdate=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const controls=new T.OrbitControls(camera,canvas);controls.enablePan=true;controls.minZoom=.45;controls.maxZoom=10;controls.zoomSpeed=1.2;controls.rotateSpeed=.7;
const direct=new T.DirectionalLight(0xfff4de,2.05);direct.position.set(170,540,330);direct.castShadow=true;direct.shadow.mapSize.set(1024,1024);
Object.assign(direct.shadow.camera,{left:-300,right:300,top:340,bottom:-310,near:2,far:1400});direct.shadow.normalBias=.42;direct.shadow.bias=-.00015;direct.shadow.radius=2;
const sky=new T.HemisphereLight(0xf7faff,0xc3c2d0,1.25),rim=new T.DirectionalLight(0xf2f8ff,1.45);
rim.position.set(-250,310,-280);scene.add(sky,direct,rim);
const ground=new T.Mesh(new T.PlaneGeometry(2500,2500),new T.ShadowMaterial({opacity:.17}));ground.rotation.x=-Math.PI/2;ground.position.y=-9.7;ground.receiveShadow=true;scene.add(ground);
const env=new T.RoomEnvironment(),pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.56;env.dispose();pm.dispose();
const colors=[0xff3413,0xffb900,0x0fb889,0xfff7d5,0x1e75fc,0xfa528e,0xff6b00,0xaa54ea,0x98d512];
const partCache=new Map(),matCache=new Map(),m4=new T.Matrix4(),ballMesh=new T.InstancedMesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({metalness:.01,roughness:.18}),300);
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
const moving=new Set()
let data,buf,rig,stock,picks,index=0,playing=true,ghost=true,need=true,last=0
const radius=9.25,fly=170,binX=112
const beam=new T.Group(),head=new T.Group(),tool=new T.Group()
scene.add(beam);beam.add(head);head.add(tool)
function meshGeo(vertices){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();return g
}
function quad(v,a,b,c,d){v.push(...a,...b,...c,...a,...c,...d)}
function blockGeo(w,h,l){
 let v=[],p=Array.from({length:8},(_,i)=>[(i&1?.5:-.5)*w,(i&2?.5:-.5)*h,(i&4?.5:-.5)*l])
 for(let ids of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[1,3,7,5],[0,4,6,2]])quad(v,...ids.map(i=>p[i]))
 return meshGeo(v)
}
function cylGeo(r1,r2,h,N,_,open){
 let v=[],pt=(i,r,y)=>[r*Math.cos(2*Math.PI*i/N),y,r*Math.sin(2*Math.PI*i/N)]
 for(let i=0;i<N;i++){
  let a=pt(i,r1,h/2),b=pt(i+1,r1,h/2),c=pt(i+1,r2,-h/2),d=pt(i,r2,-h/2)
  quad(v,a,b,c,d)
  if(!open)v.push(0,h/2,0,...b,...a,0,-h/2,0,...d,...c)
 }
 return meshGeo(v)
}
function torusGeo(R,r,N,M){
 let v=[]
 function pt(i,j){
  let a=i*2*Math.PI/M,b=j*2*Math.PI/N,s=R+r*Math.cos(b)
  return [s*Math.cos(a),s*Math.sin(a),r*Math.sin(b)]
 }
 for(let i=0;i<M;i++)for(let j=0;j<N;j++)quad(v,pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1))
 return meshGeo(v)
}
function piece(root,geo,x,y,z,color,opacity=1){
 let mat=new T.MeshStandardMaterial({color,metalness:.26,roughness:.36,opacity,transparent:opacity<1,depthWrite:opacity===1,side:T.DoubleSide})
 let mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);root.add(mesh);return mesh
}
const steel=0x89b5ca,accent=0xffb425,navy=0x0f516c,ruby=0xf34620
const box=(group,x,y,z,w,h,l,c)=>piece(group,blockGeo(w,h,l),x,y,z,c)
for(let side of [-1,1]){
 box(scene,20,222,side*96,248,7,7,steel)
 for(let end of [-99,139])box(scene,end,106,side*96,8,232,8,navy)
 box(beam,0,222,side*96,20,13,13,accent)
 box(beam,side*5,222,0,5,6,192,steel)
}
box(head,0,222,0,25,24,21,navy)
box(head,0,236,0,28,5,24,accent)
piece(tool,cylGeo(5,5,7,24),0,8,0,accent)
piece(tool,cylGeo(2,3,5,24),0,2,0,ruby)
const rod=piece(head,cylGeo(3,3,1,20),0,0,0,steel)
piece(scene,cylGeo(21,21,112,44,1,true),112,76,0,0x88dcfd,.22)
piece(scene,torusGeo(21,2,8,48),112,132,0,steel).rotation.x=Math.PI/2
piece(scene,cylGeo(22,22,8,44),112,18,0,navy)
piece(scene,cylGeo(12,12,26,24),112,4,0,steel)
const halo=piece(scene,torusGeo(11.5,.85,9,40),0,0,0,0x75f3fa)
halo.material.emissive.setHex(0x2ebfff)
function look(){
 $('view').textContent=ghost?'Solid':'X-ray'
 for(let {g,name,edges} of rig.groups){
  const clear=ghost&&parseInt(name.slice(6))>=3
  for(let m of g.children)if(m.isInstancedMesh){
   m.material=material(m.userData.code,clear?'ghost':'regular')
   m.visible=!clear;m.castShadow=!clear;m.receiveShadow=!clear
  }
  edges.material.color.set(clear?0x98dcef:0x17251d);edges.material.opacity=clear?.14:.25
 }
 renderer.shadowMap.needsUpdate=true;need=true
}
function resize(){
 const w=innerWidth,h=innerHeight;if(!w||!h)return
 renderer.setSize(w,h,false)
 camera.left=-200*w/h;camera.right=-camera.left
 camera.zoom=400/Math.max(364*h/Math.max(100,h-130),386*h/w)
 controls.target.set(18,104,0);camera.position.copy(controls.target).add(new T.Vector3(285,305,585))
 camera.updateProjectionMatrix();controls.update();need=true
}
controls.minZoom=.14
const v=400,a=1500
const duration=s=>s<=v*v/a?2*Math.sqrt(s/a):s/v+v/a
function fraction(s,t){
 const T=duration(s)
 if(t<=0)return 0
 if(t>=T)return 1
 const u=Math.min(t,T-t),L=u<=v/a?a*u*u/2:v*(u-v/a/2)
 return t<=T/2?L/s:1-L/s
}
const temp=new T.Vector3()
function draw(){
 const i=Math.min(299,Math.floor(index)),p=picks[i],step=index-i
 const h=Math.hypot(binX-p.x,p.z),d=fly-p.y,H=duration(h),D=duration(d),total=2*(H+D)+.5
 const t=step*total,seal=H+D+.28,release=seal+D+H
 const xz=fraction(h,t)-fraction(h,t-seal-D),vertical=fraction(d,t-H)-fraction(d,t-seal)
 const x=binX+(p.x-binX)*xz,y=fly-d*vertical,z=p.z*xz
 beam.position.x=x;head.position.z=z;tool.position.y=y+radius
 rod.scale.y=212-tool.position.y;rod.position.y=(212+tool.position.y)/2
 const after=t>=seal,fall=t-release
 const flying=after&&fall<0
 const dropY=fly-4905*Math.max(0,fall)**2
 const shown=dropY>=22+radius
 const blend=Math.max(0,Math.min(1,(t-seal)/.1))
 halo.position.set(after?x:p.x,after?(flying?y:dropY):p.y,after?z:p.z)
 halo.quaternion.copy(camera.quaternion);halo.visible=shown
 let offset=i*(601-i)*2,n=300-i,next=offset+4*n,removed=0
 const scale=radius
 for(let j=0;j<n;j++){
  const q=offset+4*j,id=stock[q]
  if(id===p.id){
   removed=1
   if(!shown)m4.makeScale(0,0,0)
   else m4.makeScale(scale,scale,scale).setPosition(after?x:p.x,after?(flying?y:dropY):p.y,after?z:p.z)
  }else{
   const r=next+(j-removed)*4
   if(stock[r]!==id)throw Error('stock sequence')
   const mix=k=>(stock[q+k]+blend*(stock[r+k]-stock[q+k]))*.1
   m4.makeScale(scale,scale,scale).setPosition(mix(1),mix(2),mix(3))
  }
  ballMesh.setMatrixAt(id,m4)
 }
 // Hide balls of prior picks after arbitrary seeks.
 for(let j=0;j<i;j++)ballMesh.setMatrixAt(picks[j].id,m4.makeScale(0,0,0))
 ballMesh.instanceMatrix.needsUpdate=true
 $('title').textContent=(n-Number(after))+' in bin'
 $('state').textContent=index>=300?'End':t<H?'Locate highest':t<H+D?'Lower':t<seal?'Seal assumed':t<seal+D?'Lift clear':t<release?'Transfer':'Drop assumed'
 $('count').textContent='Pick '+(i+1)+' / 300 · '+total.toFixed(2)+' s'
 $('time').value=index;renderer.render(scene,camera);need=false
}
function play(flag){playing=flag;$('pause').textContent=flag?'Pause':'Play';if(flag&&index===300)index=0}
function frame(now){
 requestAnimationFrame(frame);let dt=Math.min(.1,(now-last)/1000);last=now
 if(playing){index+=dt/picks[Math.floor(index)].seconds;if(index>=300){index=300;play(false)}need=true}
 if(need)draw()
}
async function init(){
 let example,model,raw
 ;[data,buf,example,model,raw]=await Promise.all([get('partmap.json'),get('faces.bin','arrayBuffer').then(b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),get('pile1.json'),get('store.mpd','text'),get('stock.bin','arrayBuffer')])
 stock=new Int16Array(raw);picks=example.picks;rig=parseMPD(model);scene.add(rig.root)
 resize();look()
 $('view').onclick=()=>{ghost=!ghost;look()}
 $('time').oninput=e=>{index=+e.target.value;play(false);need=true}
 $('pause').onclick=()=>play(!playing)
 for(let [key,gain] of [['minus',.8],['plus',1.25]])$(key).onclick=()=>{camera.zoom=Math.min(10,Math.max(.14,camera.zoom*gain));camera.updateProjectionMatrix();need=true}
 controls.addEventListener('change',()=>need=true);addEventListener('resize',resize);requestAnimationFrame(frame)
}
init().catch(e=>{$('title').textContent='Loading failed';console.error(e)})
