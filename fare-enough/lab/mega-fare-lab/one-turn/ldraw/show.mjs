import * as T from './modules.min.mjs';
import {pose,clamp} from './motion.mjs';
const $=id=>document.getElementById(id),get=async (p,mode='json')=>{
 const r=await fetch(new URL(p,import.meta.url));if(!r.ok)throw Error(p+' '+r.status);return r[mode]()
};
import {crank} from '../flow/motion.mjs';
const query=new URLSearchParams(location.search),lab=query.has('flow'),openRig=k=>lab&&['U','V','W'].includes(k);
const canvas=$('scene'),scene=new T.Scene(),camera=new T.OrthographicCamera(-200,200,200,-200,.2,2600);
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.autoUpdate=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const controls=new T.OrbitControls(camera,canvas);controls.enablePan=false;controls.minZoom=.45;controls.maxZoom=6;controls.zoomSpeed=1.2;controls.rotateSpeed=.7;
const direct=new T.DirectionalLight(0xfff4de,2.05);direct.position.set(170,540,330);direct.castShadow=true;direct.shadow.mapSize.set(1024,1024);
Object.assign(direct.shadow.camera,{left:-300,right:300,top:340,bottom:-310,near:2,far:1400});direct.shadow.normalBias=.42;direct.shadow.bias=-.00015;direct.shadow.radius=2;
const sky=new T.HemisphereLight(0xf7faff,0xc3c2d0,1.25),rim=new T.DirectionalLight(0xf2f8ff,1.45);
rim.position.set(-250,310,-280);scene.add(sky,direct,rim);
const ground=new T.Mesh(new T.PlaneGeometry(2500,2500),new T.ShadowMaterial({opacity:.17}));ground.rotation.x=-Math.PI/2;ground.position.y=-89.65;ground.receiveShadow=true;scene.add(ground);
const env=new T.RoomEnvironment(),pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.56;env.dispose();pm.dispose();
const names=lab?{S1:'Original',E:'Bred #115',U:'24 mm',V:'56 mm',W:'72 mm'}:{S1:'Crank drawer',D6:'Shallow drawer',G:'Twin gates',R:'Pocket rotor'},moving=new Set(['shuttle','rotor','lower','upper','pinlower','pinupper','crank']);
if(lab){
 document.body.classList.add('lab');document.title='Flow trials · One Turn';
 document.querySelector('.brand strong').textContent='Flow trials';
 document.querySelector('.brand small').textContent='UNPRIMED / LDRAW';
 $('lab').href='flow/';$('lab').textContent='Fitness & loads ↗';
 $('count').insertAdjacentHTML('afterend','<span id="status"></span>');
 $('switch').innerHTML=Object.entries(names).map(([k,v])=>'<button data-key="'+k+'">'+v+'</button>').join('');
 $('size').firstChild.textContent='Starting load ';
}else $('back').hidden=true;
const homeAngle=()=>new T.Vector3(.216,.325,1).normalize().multiplyScalar(900);
let key='S1',diameter=18.5,data,buf,rig,playing=true,speed=.5,seconds=.15,xray=false,split=false,focus=false,dirty=true,chosen,version=0,tween;
const colors=[0xff3413,0xffb900,0x0fb889,0xfff7d5,0x1e75fc,0xfa528e,0xff6b00,0xaa54ea,0x98d512];
const partCache=new Map(),matCache=new Map(),m4=new T.Matrix4(),ballMesh=new T.InstancedMesh(new T.SphereGeometry(1,18,12),new T.MeshStandardMaterial({metalness:.01,roughness:.18}),300);
ballMesh.receiveShadow=true;ballMesh.frustumCulled=false;
for(let i=0;i<300;i++)ballMesh.setColorAt(i,new T.Color(colors[(i*5+Math.floor(i/7)+Math.floor(i/19))%colors.length]));
scene.add(ballMesh);
// Show the three staged balls through a moving wall in X-ray mode.
const traced=new T.InstancedMesh(ballMesh.geometry,new T.MeshStandardMaterial({roughness:.24,transparent:true,opacity:.82,depthFunc:T.GreaterDepth,depthWrite:false}),3);
traced.frustumCulled=false;traced.renderOrder=3;scene.add(traced);
for(let i=0;i<3;i++)traced.setColorAt(i,new T.Color(colors[i*5%colors.length]));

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
function unpack(file,meta){
 const a=new Int16Array(file);let n=meta.total*3,prev=a.slice(0,n),i=n,frames=[prev];
 for(let t=0;t<meta.steps;t++){
  const row=prev.slice();let count=a[i++];
  while(count--){const k=a[i++]*3;row[k]=a[i++];row[k+1]=a[i++];row[k+2]=a[i++]}
  frames.push(row);prev=row
 }if(i!==a.length)throw Error('Replay size');return frames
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
function syncLook(){
 document.body.classList.toggle('x',xray);document.body.classList.toggle('detail',focus);
 for(let id of ['solid','xray','split','focus'])$(id).setAttribute('aria-pressed',String(({solid:!xray,xray,split,focus})[id]));
 if(!rig)return;
 for(let mesh of rig.picks){
  const {code,dynamic}=mesh.userData;
  mesh.material=material(code,xray?(dynamic?'lit':'ghost'):'regular');
  mesh.castShadow=!dynamic&&!xray&&code!=='47';mesh.receiveShadow=!xray&&code!=='47';mesh.renderOrder=xray&&dynamic?1:0
 }
 for(let {edges,dynamic,name} of rig.groups){
  edges.material.color.set(xray?dynamic?0xffe7aa:0x76dbff:0x253046);
  edges.material.opacity=xray?dynamic?.25:['glass','plinth','power','frame','funnel'].includes(name)?.052:.115:name==='glass'?.095:.19
 }
 renderer.shadowMap.needsUpdate=true;renderer.shadowMap.enabled=!xray;ground.visible=!xray&&!split;ballMesh.visible=!split;traced.visible=xray&&!split;
 dirty=true
}
function frame(reset=true,animate=true){
 const w=innerWidth,h=innerHeight,nav=document.querySelector('footer').getBoundingClientRect();
 let top=h<=540?12:w<=640?92:58,bottom=h-nav.top+(w<=640?10:0);
 const usable=Math.max(170,h-top-bottom);
 const extra=lab&&key==='E'?41.6:0;
 const size=split?590+extra:focus?(lab?192:152):386+extra;
 const span=Math.max(size*h/usable,(split?415:focus?205:314)*h/w);
 const target=lab&&focus?new T.Vector3(0,openRig(key)?99:58,0):split?new T.Vector3(0,85,0):focus?new T.Vector3(key==='G'?0:4,-18,12):new T.Vector3(0,72+extra/2,17);
 const dir=reset?homeAngle():camera.position.clone().sub(controls.target);
 if(focus&&reset)dir.set(.3,.48,1).normalize().multiplyScalar(900);
 let zoom=400/span;
 const vOff=(bottom-top)/2;
 camera.left=-w/h*200;camera.right=-camera.left;camera.top=200;camera.bottom=-200;
 camera.setViewOffset(w,h,0,vOff,w,h);
 controls.minZoom=zoom*.5;controls.maxZoom=zoom*4;
 if(animate)tween={start:performance.now(),from:controls.target.clone(),to:target,off:dir,init:camera.position.clone().sub(controls.target),a:camera.zoom,b:zoom};
 else{tween=null;camera.zoom=zoom;controls.target.copy(target);camera.position.copy(target).add(dir);camera.updateProjectionMatrix();controls.update()}
 dirty=true
}
function resize(){renderer.setSize(innerWidth,innerHeight,false);frame(false,false)}
function rotateAround(g,x,y,z,axis,r){
 g.rotation.set(0,0,0);g.rotation[axis]=r;
 g.position.set(x,y,z).applyQuaternion(g.quaternion).negate().add(new T.Vector3(x,y,z))
}
function draw(){
 const meta=rig.meta,limit=meta.limit?.stop??meta.steps/meta.fps,t=Math.min(seconds,limit),m=pose(key,t);
 if(lab){const phase=crank(t);m.crank=phase.angle;m.shuttle=phase.x}
 const wide=openRig(key);
 const a=Math.min(meta.steps,Math.floor(t*meta.fps)),f=t*meta.fps-a,A=rig.frames[a],B=rig.frames[a+1]||A;
 for(let {g,name} of rig.groups){
  g.position.set(0,0,0);
  if(name==='crank')rotateAround(g,-140,-24,0,'z',m.crank);
  if(name==='rotor')rotateAround(g,70,0,10,'y',m.rotor);
  if(name==='pinupper')rotateAround(g,-150,-92,0,'z',-m.pinupper);
  if(name==='pinlower')rotateAround(g,150,-36,0,'z',-m.pinlower);
  if(['shuttle','lower','upper'].includes(name))g.position.x=m[name]*2.5;
  if(split){
   const [x,y,z]=({plinth:[0,-98,0],cup:[0,-69,32],frame:[-56,-8,-55],feet:[0,-44,0],mount:[0,-52,25],drive:[-48,-12,58],power:[0,-64,-65],runway:[0,-31,0],guide:[0,-18,0],cover:[0,30,0],neck:[0,47,0],funnel:[0,61,0],rim:[0,75,0],glass:[0,75,0],crown:[0,96,0],crank:[0,0,48],upper:[0,10,0],lower:[0,-4,0],pinupper:[0,14,32],pinlower:[0,-3,32]})[name]||[0,0,0];
   g.position.add(new T.Vector3(x,-y,z).multiplyScalar(2.5))
  }
 }
 let radius=meta.d/2,trace=0;
 for(let i=0;i<meta.total;i++){
  const k=i*3,at=j=>(A[k+j]*(1-f)+B[k+j]*f)/meta.scale;
  let rad=lab&&rig.departed[i]<=t?0:radius;
  m4.makeScale(rad,rad,rad).setPosition(at(0),at(1),at(2));ballMesh.setMatrixAt(i,m4);
  if(lab){
   if(!wide&&at(1)<32&&trace<3&&rad){traced.setMatrixAt(trace,m4);traced.setColorAt(trace++,new T.Color(colors[(i*5+Math.floor(i/7)+Math.floor(i/19))%colors.length]))}
  }else if(i<3)traced.setMatrixAt(i,m4)
 }
 if(lab){traced.count=trace;traced.instanceColor.needsUpdate=true}
 ballMesh.instanceMatrix.needsUpdate=true;traced.instanceMatrix.needsUpdate=true;
 if(chosen){chosen.mesh.matrix.copy(chosen.p.mat)}
 const count=meta.events.filter(q=>q.t<=t).length;
 $('count').textContent=split?'Exploded':meta.limit&&t>=limit?'Pinch · stopped':count===2?'2 out · double':count+' out';
 if(lab){
  const done=t>=limit-.001,turn=Math.max(0,Math.min(2,Math.floor((t-1)/3)));
  $('count').textContent=split?'Exploded':wide?(done?(count===meta.total?'Clear':'Timeout')+' · ':'')+count+' out':(t<1?'Fill':done?'Finished':'Turn '+(turn+1))+' · '+count+' out';
  const load=meta.samples?.[Math.round((t-1)*360)-1];
  $('status').textContent=wide?(meta.total-count)+' left · no meter':done?meta.cycles.map(v=>v.out).join(' / ')+' · FAIL':(load?.[3]??0).toFixed(1)+' mN·m est.';
 }
 $('time').value=t*1000;$('time').style.setProperty('--progress',(t/limit*100)+'%');
 renderer.render(scene,camera);dirty=false
}
function clear(){
 if(chosen){chosen.mesh.removeFromParent();chosen.mesh.material.dispose();chosen=null}
 $('part').hidden=true;dirty=true
}
async function select(k,diam=diameter){
 const v=++version;clear();$('loadtext').hidden=false;$('loadtext').textContent='Loading '+k+'…';
 const wide=openRig(k),file=lab?'../flow/'+(wide?k:diam===16?(k==='E'?'lightE':'lightS'):(k==='E'?'evolved':'stock')):k+(diam===16?'-16':'');
 const srcFile=lab&&k!=='S1'?'../flow/'+k:k;
 const [src,meta,bytes]=await Promise.all([get(srcFile+'.mpd','text'),get(file+'.json'),get(file+'.motion','arrayBuffer')]);
 if(v!==version)return;
 const next=parseMPD(src);
 if(rig){rig.root.removeFromParent();for(let {edges} of rig.groups){edges.geometry.dispose();edges.material.dispose()}for(let a of rig.picks)a.dispose()}
 key=k;diameter=diam;rig=next;rig.meta=meta;ballMesh.count=meta.total;rig.departed=Array(meta.total).fill(Infinity);
 for(let e of meta.events)rig.departed[e.ball]=e.t;
 if(lab){speed=wide?.25:1;$('meter').textContent=wide?'¼×':'1×'}rig.frames=unpack(bytes,meta);$('time').max=Math.ceil((meta.limit?.stop??meta.steps/meta.fps)*1000);scene.add(rig.root);
 $('num').textContent='0'+(Object.keys(names).indexOf(k)+1)+' / 04';
 $('name').textContent=names[k];$('info').textContent=rig.count+' parts · '+diam+' mm';
 $('caption').textContent=names[k]+' / '+rig.count+' parts';
 $('mpd').href='ldraw/'+k+'.mpd';$('bom').href='ldraw/'+k+'.csv';
 $('size').lastElementChild.textContent=diam+' mm';
 if(lab){
  $('size').hidden=wide;$('size').lastElementChild.textContent=meta.total+' balls';
  $('mpd').href=(k==='S1'?'ldraw/':'flow/')+k+'.mpd';$('bom').href=(k==='S1'?'ldraw/':'flow/')+k+'.csv';
  $('num').textContent=wide?'OPEN OUTLET':'METERED / 3 TURNS';
  $('info').textContent=wide?'Free discharge':'24 mm · mount fails';
  document.querySelector('#badge small').textContent=meta.total+' balls · '+meta.d+' mm';
  history.replaceState(null,'','?flow&model='+k+(xray?'&xray':'')+(focus?'&detail':'')+(diam===16?'&light':''));
 }
 for(let b of document.querySelectorAll('[data-key]'))b.setAttribute('aria-pressed',String(k===b.dataset.key));
 $('loadtext').hidden=true;seconds=0;syncLook();frame(true,false);draw();play(true)
}
const onError=e=>{$('loadtext').hidden=false;$('loadtext').textContent='Unable to load assembly · '+e.message;console.error(e)};
function play(on){
 if(on&&lab&&rig&&seconds>=rig.meta.steps/rig.meta.fps)seconds=0;if(on&&rig?.meta.limit&&seconds>=rig.meta.limit.stop)seconds=0;playing=on;$('run').innerHTML='<svg viewBox="0 0 24 24">'+(playing?'<path d="M5 4h4v16H5zM15 4h4v16h-4z"/>':'<path d="M5 3v18l15-9z"/>')+'</svg>';$('run').setAttribute('aria-label',on?'Pause':'Play')
}
function menu(on){$('files').hidden=!on;$('menu').setAttribute('aria-expanded',String(on))}
$('menu').onclick=()=>menu($('files').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#files,#menu'))menu(false)});
$('size').onclick=()=>{menu(false);select(key,diameter===16?18.5:16).catch(onError)};
for(let b of document.querySelectorAll('[data-key]'))b.onclick=()=>select(b.dataset.key).catch(onError);
$('run').onclick=()=>play(!playing);
$('again').onclick=()=>{seconds=0;play(true)};
$('meter').onclick=()=>{speed=speed===.5?1:speed===1?.25:.5;$('meter').textContent=({1:'1×',.25:'¼×',.5:'½×'})[speed]};
$('time').oninput=e=>{seconds=Number(e.target.value)/1000;play(false);dirty=true};
$('solid').onclick=()=>{xray=false;clear();syncLook()};
$('xray').onclick=()=>{xray=true;clear();syncLook()};
$('split').onclick=()=>{split=!split;focus=false;frame();syncLook()};
$('focus').onclick=()=>{focus=!focus;split=false;frame();syncLook()};
$('home').onclick=()=>{split=focus=false;clear();frame();syncLook()};
$('clear').onclick=clear;
controls.addEventListener('change',()=>dirty=true);controls.addEventListener('start',()=>tween=null);
let start;
canvas.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY]});
canvas.addEventListener('pointerup',e=>{
 if(!rig||!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return;
 const r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera);
 let hits=r.intersectObjects(rig.picks,false);
 if(xray)hits.sort((a,b)=>Number(b.object.userData.dynamic)-Number(a.object.userData.dynamic));
 clear();if(!hits.length)return;
 let {object,instanceId}=hits[0],p=object.userData.items[instanceId],def=data.parts[p.file];
 const mesh=new T.Mesh(object.geometry,new T.MeshBasicMaterial({color:0xff6b00,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,transparent:true,opacity:.83}));
 mesh.renderOrder=4;mesh.matrixAutoUpdate=false;object.parent.add(mesh);chosen={p,mesh};
 $('pid').textContent=p.file+' · #'+p.id;$('pname').textContent=def.desc;$('module').textContent=p.group+' · colour '+p.code;
 $('source').href='https://library.ldraw.org/library/official/parts/'+p.file;$('part').hidden=false
});
document.addEventListener('keydown',e=>{if(e.target.matches('button,input'))return;
 if(e.key===' '){e.preventDefault();play(!playing)}
 if(e.key==='x')$(xray?'solid':'xray').click();if(e.key==='Escape'){clear();menu(false)}
});
window.addEventListener('resize',resize);
let last=0;
function loop(now){
 requestAnimationFrame(loop);let dt=Math.min(.18,(now-last)/1000);last=now;if(!rig)return;
 if(tween){
  const o=tween,r=clamp((now-o.start)/520),s=r*r*(3-2*r);
  controls.target.lerpVectors(o.from,o.to,s);
  camera.position.lerpVectors(o.init,o.off,s).add(controls.target);camera.zoom=o.a+(o.b-o.a)*s;camera.updateProjectionMatrix();controls.update();
  if(s===1)tween=null;dirty=true
 }
 if(playing){seconds+=dt*speed;if(lab&&seconds>=rig.meta.steps/rig.meta.fps){seconds=rig.meta.steps/rig.meta.fps;play(false)}else if(!lab&&seconds>3.5)seconds=0;if(rig.meta.limit && seconds>=rig.meta.limit.stop){seconds=rig.meta.limit.stop;play(false)}dirty=true}
 if(dirty)draw()
}
async function boot(){
 camera.position.copy(homeAngle());controls.target.set(0,72,0);resize();
 [data,buf]=await Promise.all([get('partmap.json'),get('faces.bin','arrayBuffer').then(b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())]);
 const params=new URLSearchParams(location.search);
 xray=params.has('xray');focus=params.has('detail');split=params.has('explode');
 await select(Object.hasOwn(names,params.get('model'))?params.get('model'):'S1',(lab?params.has('light'):params.get('ball')==='16')?16:18.5);
 requestAnimationFrame(loop)
}
boot().catch(e=>{onError(e);window.dispatchEvent(new Event('viewer-failed'))});
