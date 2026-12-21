import * as T from '../../ldraw/modules.min.mjs'
const $=id=>document.getElementById(id)
const canvas=$('scene'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
const scene=new T.Scene(),camera=new T.OrthographicCamera(-190,190,190,-190,1,2400)
const controls=new T.OrbitControls(camera,canvas);controls.minZoom=.35;controls.maxZoom=8;controls.rotateSpeed=.7
const rig=new T.Group(),rotor=new T.Group()
scene.add(rig);rig.add(rotor);rig.rotation.x=-48*Math.PI/180
const point=new T.DirectionalLight(0xfff0dd,1.68);point.position.set(-200,680,340)
const back=new T.DirectionalLight(0x8cbfe8,.82);back.position.set(340,210,-500)
scene.add(point,back,new T.HemisphereLight(0xfaffff,0xd1e0fe,.78))
const pm=new T.PMREMGenerator(renderer),room=new T.RoomEnvironment()
scene.environment=pm.fromScene(room,.04).texture;scene.environmentIntensity=.33;room.dispose();pm.dispose()
const tau=2*Math.PI
function material(color,roughness=.39,metalness=.08){return new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})}
const shell=material(0x143953),tread=material(0x255b77),vane=material(0xffaa16),accent=material(0xff6638),edge=material(0x42cde2),rim=material(0x153548)
let pos=[]
function quad(a,b,c,d){pos.push(...a,...b,...c,...a,...c,...d)}
function mesh(parent,mat){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals()
 const m=new T.Mesh(g,mat);parent.add(m);pos=[];return m
}
function box(x,y,z,l,b,t,a=0){
 let c=Math.cos(a),s=Math.sin(a)
 const p=Array.from({length:8},(_,k)=>{let u=(k&1?1:-1)*l/2,v=(k&2?1:-1)*b/2;return [x+u*c-v*s,y+u*s+v*c,z+(k&4?1:-1)*t/2]})
 for(let [i,j,k,h] of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]])quad(p[i],p[j],p[k],p[h])
}
function ring(parent,inner,outer,z,height,mat,N=128){
 const pt=(r,i,t)=>[r*Math.cos(i*tau/N),r*Math.sin(i*tau/N),t]
 for(let i=0;i<N;i++){
  let a=pt(inner,i,z),b=pt(outer,i,z),c=pt(outer,i+1,z),d=pt(inner,i+1,z)
  let e=pt(inner,i,z+height),f=pt(outer,i,z+height),g=pt(outer,i+1,z+height),h=pt(inner,i+1,z+height)
  quad(e,f,g,h);quad(a,d,c,b);quad(b,c,g,f);if(inner)quad(a,e,h,d)
 }
 return mesh(parent,mat)
}
// Full stationary plate with 32 mm square exit at radius 155.
for(let k of [-1,1]){
 box(k*108,0,-4,184,400,8)
 const Y=155+k*16;box(0,(Y+k*200)/2,-4,32,200-k*Y,8)
}
mesh(rig,shell)
for(let j=0;j<72;j++){let a=j*tau/72;box(-172*Math.sin(a),172*Math.cos(a),93,16,8,202,a)}
const glass=new T.MeshBasicMaterial({color:0x7ee8f5,opacity:.036,transparent:true,depthWrite:false})
const wall=mesh(rig,glass)
ring(rig,168,176,.02,2.4,rim)
ring(rig,168,176,193,1,new T.MeshBasicMaterial({color:0x7ee8f5,opacity:.36,transparent:true,depthWrite:false,side:T.DoubleSide}))
for(let j=0;j<12;j++){let a=j*tau/12;box(-176*Math.sin(a),176*Math.cos(a),97,.48,.48,194,a)}
mesh(rig,new T.MeshBasicMaterial({color:0x7ee8f5,opacity:.2,transparent:true,depthWrite:false}))
ring(rotor,0,142,.35,13,tread)
for(let j=0;j<24;j++){
 const a=(j+.5)*tau/24
 box(-155*Math.sin(a),155*Math.cos(a),6.85,16,25.2,13,a)
}
mesh(rotor,vane)
// Surface ink only. Red marks the fixed exit, white marks the rotating reference.
ring(rotor,138.5,139.4,13.36,.02,edge)
ring(rotor,38,38.7,13.36,.02,edge)
for(let j=0;j<24;j++){
 const a=j*tau/24;box(-134*Math.sin(a),134*Math.cos(a),13.38,j%6?1:2.5,j%6?4:7,.03,a)
}
mesh(rotor,shell)
box(0,120,13.38,4,14,.04);mesh(rotor,accent)
for(let k of [-1,1])box(k*19,185,.05,4,19,.1)
box(0,193,.05,42,3,.1);mesh(rig,accent)
const balls=new T.InstancedMesh(new T.SphereGeometry(9.25,26,18),material(0xffffff,.18,.01),300)
const colors=[0xff431d,0xffbd16,0x00bd86,0xffece0,0x217fff,0xfa4c85,0xff7811,0xab6af9,0x96d80b]
for(let i=0;i<300;i++)balls.setColorAt(i,new T.Color(colors[(i*5+Math.floor(i/7))%colors.length]))
balls.frustumCulled=false;rig.add(balls)
let close=false,dirty=true
function fit(){
 const w=innerWidth,h=innerHeight;if(!w||!h)return
 renderer.setSize(w,h,false)
 camera.left=-190*w/h;camera.right=190*w/h
 camera.zoom=380/Math.max((close?160:524)*h/w,(close?143:510)*h/Math.max(h-98,120))
 camera.setViewOffset(w,h,0,49,w,h)
 const target=new T.Vector3(0,close?135:0,close?9:24).applyQuaternion(rig.quaternion)
 camera.position.copy(target).add(close?new T.Vector3(-340,380,552):new T.Vector3(180,340,650))
 camera.updateProjectionMatrix();controls.target.copy(target);controls.update();dirty=true
}
controls.addEventListener('change',()=>dirty=true)
addEventListener('resize',fit);fit()
let frames,events,t=0,max=0,playing=true,speed=1
const matrix=new T.Matrix4()
let xy=new Float32Array(900),index=new Int32Array(300)
function draw(){
 let i=Math.max(0,Math.min(frames.length-1,Math.floor(t*15)-1))
 let a=frames[i],b=frames[i+1]||a,f=Math.max(0,Math.min(1,(t-a[0])*15))
 rotor.rotation.z=a[1]+(b[1]-a[1])*f
 index.fill(-1)
 for(let j=2;j<b.length;j+=4)index[b[j]]=j
 let seen=new Set()
 for(let j=2;j<a.length;j+=4){
  const id=a[j],k=index[id]
  if(events[id]&&events[id]<=t)continue
  const v=m=>(a[j+m]+((k<0?a[j+m]:b[k+m])-a[j+m])*f)*.1
  balls.setMatrixAt(id,matrix.makeTranslation(v(1),v(2),v(3)));seen.add(id)
 }
 for(let j=0;j<300;j++)if(!seen.has(j))balls.setMatrixAt(j,matrix.makeScale(0,0,0))
 balls.instanceMatrix.needsUpdate=true
 renderer.render(scene,camera)
 $('seek').value=t*1000
 $('clock').textContent=t.toFixed(2)+' s'
 $('status').textContent=(300-seen.size)+' out  ·  '+seen.size+' left'
 dirty=false
}
function pause(on){playing=!on;$('pause').textContent=playing?'Pause':'Play'}
function jump(x){t=x;dirty=true;pause(false)}
$('pause').onclick=()=>{if(t>=max)t=0;pause(playing)}
$('seek').oninput=e=>{t=+e.target.value/1000;pause(true);dirty=true}
$('shot').onclick=()=>{close=!close;$('shot').textContent=close?'Full disc':'Outlet';fit()}
$('last').onclick=()=>{speed=.5;$('speed').textContent='½×';jump(80)}
$('reset').onclick=()=>{speed=1;$('speed').textContent='1×';jump(0);close=false;$('shot').textContent='Outlet';fit()}
$('speed').onclick=()=>{speed=speed===.5?1:speed===1?4:speed===4?8:.5;$('speed').textContent=speed===.5?'½×':speed+'×'}
let last=0
function loop(now){
 let dt=Math.min(100,now-last)*.001;last=now
 if(playing){t+=dt*speed;if(t>=max){t=max;pause(true)}dirty=true}
 if(dirty)draw();requestAnimationFrame(loop)
}
async function boot(){
 const [binary,data]=await Promise.all([fetch('disc3.bin'),fetch('sweep3.json').then(r=>r.json())])
 frames=await new Response(binary.body.pipeThrough(new DecompressionStream('gzip'))).json()
 events=Object.fromEntries(data.r.events.map(([id,time])=>[id,time]))
 max=data.r.events.at(-1)[1]+.55
 $('seek').max=Math.ceil(max*1000)
 requestAnimationFrame(loop)
}
boot().catch(e=>{$('status').textContent='Replay unavailable';console.error(e)})
