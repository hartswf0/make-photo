import * as T from './vendor/visual.mjs';
const colors=[0xfd482d,0xffba06,0x00879a,0xec5196,0x5843c7,0x83c543,0xff7741];
const ink=0x142e34,teal=0x007976,red=0xe84518,gold=0xffaf05,cream=0xfff8e0;
function light(scene){
 scene.add(new T.HemisphereLight(0xfffdfa,0x909cbd,1.88));
 for(let [x,y,z,p] of [[-3,6,4,2.15],[3,2,-4,1.2]]){
  let l=new T.DirectionalLight(0xfff7e5,p);l.position.set(x,y,z);scene.add(l)
 }
}
function surface(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65));
 renderer.setClearColor(0xffffff,0);
 return renderer
}
function orbit(canvas,update){
 let start,theta=.37,origin;canvas.onpointerdown=e=>{start=e.clientX;origin=theta;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(start!=null){theta=origin+(e.clientX-start)*.012;update(theta)}};
 canvas.onpointerup=canvas.onpointercancel=()=>start=null;
}
function aim(cam,theta,x,y,z,h,aspect,angle=.31){
 cam.left=-h*aspect/2;cam.right=-cam.left;cam.top=h/2;cam.bottom=-cam.top;
 cam.position.set(x+Math.sin(theta)*Math.cos(angle)*h*3,y+Math.sin(angle)*h*3,z+Math.cos(theta)*Math.cos(angle)*h*3);
 cam.near=.0001;cam.far=h*8;cam.lookAt(x,y,z);cam.updateProjectionMatrix()
}
function clean(scene){let items=new Set();scene.traverse(a=>{if(a.geometry)items.add(a.geometry);if(a.material)items.add(a.material)});items.forEach(q=>q.dispose?.())}
export function arena(canvas){
 let renderer=surface(canvas),views=[],theta=.37,full=false;
 renderer.autoClear=false;
 function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  renderer.setScissorTest(true);
  views.forEach(({sync,cam,scene,m},i)=>{
   sync();const aspect=w/(2*h),H=full?Math.max(m.top+205,200/aspect):Math.max(181,181/aspect);
   aim(cam,theta,full?0:m.out*.34,full?(m.top+69)/2:34,0,H,aspect,full?.21:.32);
   renderer.setViewport(i*w/2,0,w/2,h);renderer.setScissor(i*w/2,0,w/2,h);renderer.clear();renderer.render(scene,cam)
  })
 }
 function mount(list){
  views.forEach(v=>clean(v.scene));views=list.map(({m,spec},index)=>{
   let scene=new T.Scene(),cam=new T.OrthographicCamera(),items=[],geos={},mats={};light(scene);
   const color=index?teal:0x234e8a;
   function make(g,col,alpha=1){
    const key=col+'-'+alpha;let mat=mats[key]??=new T.MeshStandardMaterial({color:col,roughness:.31,metalness:.04,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,side:alpha<1?T.DoubleSide:0});
    const o=new T.Mesh(g,mat);scene.add(o);return o
   }
   function block(x,y,z,w,h,d,col,alpha=1){
    let o=make(geos[[w,h,d]]??=new T.BoxGeometry(w,h,d),col,alpha);o.position.set(x,y,z);return o
   }
   function cyl(x,y,z,r,d,c,axis='y'){
    let g=geos['c'+r+','+d]??=new T.CylinderGeometry(r,r,d,24),o=make(g,c);
    o.position.set(x,y,z);if(axis==='z')o.rotation.x=Math.PI/2;return o;
   }
   function studs(x,y,z,n,c){for(let i=0;i<n;i++)cyl(x+i*8,y+.85,z,2.4,1.7,c)}
   for(let part of m.parts){
    const {c,type,size}=part;
    const [col,a]=({bin:[0x67a49c,.11],slope:[color,.18],neck:[0x399c9e,.17],paddle:[gold,1],moving:[index?red:gold,.9],mask:[color,.18],deck:[ink,.67],exit:[teal,.2],ramp:[red,1]})[type];
    let o;
    if(type==='slope'){
     // Trim the four visual sheets where their inner surfaces meet.
     const r=spec.bore/2,l=Math.max(...size)/2,xSide=size[0]!==130;
     let pts=[];
     for(let sign of [-1,1])for(let k of [-1,1])for(let y of [-1.5,1.5]){
      let positive=xSide?c.translation().x>0:c.translation().z>0;
      let z=(positive?sign>0:sign<0)?64:r;
      pts.push(xSide?new T.Vector3(sign*l,y,k*z):new T.Vector3(k*z,y,sign*l));
     }
     o=make(new T.ConvexGeometry(pts),col,.25)
    }else if(type==='deck'||type==='mask'){
     let [w,h,d]=size;
     if(w>80) d=52;
     else d=16;
     o=block(0,0,0,w,h,d,col,a)
    }else if(type==='ramp'){
     let v=part.vertices,pts=[];for(let i=0;i<v.length;i+=3)pts.push(new T.Vector3(...v.slice(i,i+3)));o=make(new T.ConvexGeometry(pts),col)
    }else o=block(0,0,0,...size,col,a);
    if(a<1){
     const e=new T.LineSegments(new T.EdgesGeometry(o.geometry),new T.LineBasicMaterial({color:ink,transparent:true,opacity:type==='bin'?.18:.42}));o.add(e)
    }
    items.push([o,c]);
   }
   // Studded frame rails and the illustrative drive are outside the contact model.
   for(let side of [-1,1]){
    const y=m.top;
    for(let z of [y,y+112]){
     block(0,z,side*68,144,6.4,8,color);block(side*68,z,0,8,6.4,128,color);
     if(z>y){studs(-68,z+3.2,side*68,18,color);for(let i=-60;i<=60;i+=8)cyl(side*68,z+4,i,2.4,1.7,color)}
    }
    for(let zz of [-68,68])block(side*68,y+56,zz,8,108,8,color);
    block(side*68,(y-40)/2,-46,8,y+46,8,color);
    block(side*68,y-6,-23,8,9,98,gold);
    block(side*68,-36,-10,8,12,96,ink);
    block(side*68,-23,-46,8,10,8,gold);
   }
   block(0,-46,0,152,8,112,ink);block(0,-40,-46,144,6,8,color);studs(-68,-37,-46,18,color);
   for(let z of [-20,20])block(m.out,-37,z,32,10,4,cream);
   block(m.out,-38,0,36,6,36,color);
   if(spec.kind==='gates'){
    for(let i of [-1,1]){
     let y=i<0?m.H+1:-1;
     block(i*47,y,-4,30,20,28,cream);block(i*58,y,-4,9,21,29,color);
     cyl(i*38,y,11,7,6,ink,'z');cyl(i*38,y,15,3,4,gold,'z');
     studs(i*47-8,y+10,-9,3,cream);
    }
   }else{
    block(-46,3,-31,32,26,24,cream);studs(-58,16,-38,4,cream);
    cyl(-46,3,-17,10,5,ink,'z');
   }
   const linkage=[];
   if(spec.kind==='gates')for(let b of m.parts.filter(t=>t.type==='moving')){
    const high=b.c.translation().y>0,side=high?-1:1;
    const bar=block(0,b.c.translation().y,0,45,2,16,high?0x034fda:red);
    let teeth=[];for(let j=0;j<10;j++)teeth.push(block(0,b.c.translation().y+2,5,1.8,2,4,ink));
    linkage.push(()=>{let x=b.c.translation().x;bar.position.x=x+side*(spec.bore/2+22.5);teeth.forEach((q,j)=>q.position.x=bar.position.x+(j-5)*3)})
   }
   const spheres=new T.InstancedMesh(new T.SphereGeometry(m.d/2,22,16),new T.MeshStandardMaterial({roughness:.21,metalness:.06}),m.balls.length);
   const mat=new T.Matrix4();scene.add(spheres);spheres.frustumCulled=false;
   m.balls.forEach((q,i)=>spheres.setColorAt(i,new T.Color(colors[i%colors.length])));
   const sync=()=>{
    for(let f of linkage)f();for(let [o,c] of items){o.position.copy(c.translation());o.quaternion.copy(c.rotation());
      if(o.geometry.parameters?.depth===16&&o.geometry.parameters?.height===4&&Math.abs(o.position.z)>23)o.position.z-=Math.sign(o.position.z)*14}
    m.balls.forEach((q,i)=>{let {x,y,z}=q.rb.translation();if(q.done){let j=m.result().events.filter(e=>e.event==='exit').findIndex(e=>e.ball===q.id);x=m.out;y=j>=0?-27+j*15:-1000;z=0} spheres.setMatrixAt(i,mat.makeTranslation(x,y,z))});spheres.instanceMatrix.needsUpdate=true
   }
   return {scene,cam,sync,m}
  });draw()
 }
 orbit(canvas,a=>{theta=a;draw()});new ResizeObserver(draw).observe(canvas);
 return {draw,mount,zoom(a){full=a;draw()}}
}
export function cad(canvas,menu,onLoad){
 const renderer=surface(canvas);let theta=.52,scene=new T.Scene(),cam=new T.OrthographicCamera(),mixer,model,size,center,visible=false,clock=0;light(scene);
 function draw(){
  if(!model)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  aim(cam,theta,center.x,center.y,center.z,Math.max(size.y*1.19,Math.hypot(size.x,size.z)*1.07*h/w),w/h,.22);
  renderer.render(scene,cam)
 }
 function load(){
  let path=menu.value;onLoad(path);
  new T.GLTFLoader().load(path,g=>{
   if(path!==menu.value)return;
   if(model){scene.remove(model);clean(model)}
   model=g.scene;scene.add(model);
   let b=new T.Box3().setFromObject(model);size=b.getSize(new T.Vector3());center=b.getCenter(new T.Vector3());
   mixer=new T.AnimationMixer(model);for(let clip of g.animations)mixer.clipAction(clip).play();draw()
  },undefined,err=>{console.error(err);onLoad(path,true)})
 }
 menu.onchange=load;orbit(canvas,a=>{theta=a;draw()});new ResizeObserver(draw).observe(canvas);
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&!model)load()}).observe(canvas);
 function loop(t){requestAnimationFrame(loop);if(visible&&mixer&&t-clock>50){mixer.update(Math.min(.1,(t-clock)*.001));clock=t;draw()}}requestAnimationFrame(loop)
}
