 /* ================= SHADOWS THAT COST LESS AND MOVE EVERY FRAME. What stands still is drawn into one shadow map, once, and kept. What moves is drawn over a copy of it, each frame, by itself.
    Before this the whole yard was drawn into the map again four times a second on a phone, so shadows hopped after whatever cast them. ================= */
 api.shade=(()=>{
  if(!renderer.capabilities.isWebGL2||new URLSearchParams(location.search).has('oldshade'))return null;
  const gl=renderer.getContext(),SM=renderer.shadowMap,orig=SM.render,sh=sun.shadow,SZ=handheld?1024:2048,SPAN=handheld?25:36,BUDGET=handheld?70000:400000,KEEP=handheld?5:7;
  const mk=()=>{const r=new T.WebGLRenderTarget(SZ,SZ,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,format:T.RGBAFormat});r.texture.generateMipmaps=false;return r};
  let still_=mk(),back=mk(),wide_=null,wideB=null,wide=null,wideC=new V(1e9,0,0),wideD=new V(),wideAt=-1e9,wideDirty=true;const FAR=80,W0=new T.Matrix4(),W1=new T.Matrix4();const liveM=mk();sh.map?.dispose?.();sh.map=liveM;sh.mapSize.set(SZ,SZ);const C=sh.camera;C.left=C.bottom=-SPAN;C.right=C.top=SPAN;C.updateProjectionMatrix();
  const ds=new T.Scene(),dl=new T.DirectionalLight(0xffffff,1),tiny=new T.WebGLRenderTarget(1,1),dc=new T.PerspectiveCamera();dl.castShadow=true;ds.add(dl);ds.autoUpdate=false;
  const ball=new T.Sphere();let redoT=-1e9,job=null,every=1,frame=0;SM.render=function(l,s,c){if(job){const j=job;job=null;j(c)}else return orig.call(this,l,s,c)};
  const E=new Map(),fake=()=>({visible:true,layers:{test:()=>true},children:[],isMesh:false}),F1=fake(),F2=fake(),S_=new V(),kin=new Set();let scanT=-9,dirty=true,soon=false,centre=new V(1e9,0,0),dir=new V(),build=null,at=new V(),stats={still:0,live:0,redo:0,tri:0};
  const lit=sunDirection.clone();
  const always=o=>o.isSkinnedMesh||o.material?.customProgramCacheKey?.()==='wild';
  const wrap=o=>{const w=Object.create(o);w.castShadow=true;w.children=[];w.visible=true;return w};
  /* a shadow is an outline: studs, bevels and hair do not show in it. Each model gets a second, short list of its triangles, the largest first, until they cover most of it. Nothing is copied but the list */
  const lean=new WeakMap(),queue=[];const thin=(g_,keep=.9)=>{const P_=g_.attributes.position,ix=g_.index,n=(ix?ix.count:P_.count)/3|0;if(n<700||g_.groups.length>1||g_.isInstancedBufferGeometry||P_.isInterleavedBufferAttribute||Object.keys(g_.morphAttributes).length)return g_;const A=new Float32Array(n),a=P_.array,I=ix&&ix.array;let sum=0;
   for(let i=0;i<n;i++){const p=(I?I[i*3]:i*3)*3,q=(I?I[i*3+1]:i*3+1)*3,r=(I?I[i*3+2]:i*3+2)*3,x=a[q]-a[p],y=a[q+1]-a[p+1],z=a[q+2]-a[p+2],u=a[r]-a[p],v=a[r+1]-a[p+1],w=a[r+2]-a[p+2];A[i]=Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u);sum+=A[i]}
   const S=Float32Array.from(A).sort();let c=0,k=n;while(k>0&&c<sum*keep)c+=S[--k];const cut=S[k];let m=0;for(let i=0;i<n;i++)if(A[i]>=cut)m++;if(m>n*.8)return g_;const O=P_.count>65535?new Uint32Array(m*3):new Uint16Array(m*3);let o=0;for(let i=0;i<n;i++)if(A[i]>=cut){O[o++]=I?I[i*3]:i*3;O[o++]=I?I[i*3+1]:i*3+1;O[o++]=I?I[i*3+2]:i*3+2}
   const L=new T.BufferGeometry();for(const k_ in g_.attributes)L.setAttribute(k_,g_.attributes[k_]);L.setIndex(new T.BufferAttribute(O,1));L.boundingSphere=g_.boundingSphere;L.boundingBox=g_.boundingBox;return L};
  /* and the brick animals, when they are small in the picture, go without their studs too */
  const far_=new Set(),full=()=>{for(const e of far_)e.o.geometry=e.g0;far_.clear()},lod=()=>{const k=.5*view.height/Math.tan(camera.fov*pi/360);for(const e of E.values()){if(!e.brick||e.o.geometry!==e.g0)continue;const d=camera.position.distanceTo(e.p);if(e.R0*k/d<(handheld?64:40)*(e.wasFar?1.25:1)){e.wasFar=true;if(e.far===undefined)e.far=thin(e.g0,.965);if(e.far!==e.g0){e.o.geometry=e.far;far_.add(e)}}else e.wasFar=false}};
  const slim=()=>{const t=performance.now();while(queue.length&&performance.now()-t<(handheld?3:6)){const e=queue.pop(),g_=e.o.geometry;if(g_!==e.g0)continue;let L=lean.get(g_);if(!L){try{L=thin(g_)}catch{L=g_}lean.set(g_,L)}if(L!==g_){e.lean=L;Object.defineProperty(e.w,'geometry',{value:L,writable:true,configurable:true})}}};
  /* hidden because it is off the screen is not hidden from the sun */
  const seen=o=>{for(let p=o;p;p=p.parent){if(p===scene)return true;if(!p.visible&&!kin.has(p))return false}return false};
  const scan=()=>{for(const b of batches)kin.add(b);for(const e of E.values())e.here=false;scene.traverse(o=>{if(!o.isMesh||!o.castShadow||!o.geometry||!o.material)return;let e=E.get(o);if(!e){const g_=o.geometry;if(!g_.boundingSphere)try{g_.computeBoundingSphere()}catch{}const b=g_.boundingSphere;e={o,w:wrap(o),m:new Float32Array(12),iv:-1,gv:-1,g:g_,n:0,live:always(o)?1e12:0,vis:false,r:o.isInstancedMesh?1e6:b?b.radius:9,c:b?b.center:new V(),p:new V(),tri:0,in:false,inst:o.isInstancedMesh};E.set(o,e);e.fresh=1;e.g0=g_;e.brick=!e.inst&&/ \/ |LDraw pieces/.test(o.name)&&g_.attributes.position.count>6000;if(!/trunks/i.test(o.name))queue.push(e)}e.here=true});
   for(const [o,e] of E)if(!e.here){if(e.in)stir(e);E.delete(o)}};
  /* something changed: does it matter to the map that is on the ground, or only to the wide one */
  const stir=e=>{wideDirty=true;if(near(e,centre,6))dirty=true};
  const near=(e,q,k)=>{const l=Math.hypot(e.p.x-q.x,e.p.z-q.z);return l<SPAN*1.42+e.R+k};
  /* has it moved since we looked */
  const look=e=>{const o=e.o,a=o.matrixWorld.elements,m=e.m,v=seen(o);let ch=e.vis!==v;for(let i=0,j=0;i<15;i++){if((i&3)===3)continue;if(Math.abs(a[i]-m[j])>(i>11?.0015:.0008))ch=true;m[j++]=a[i]}
   if(e.inst){const n=o.instanceMatrix.version*4096+o.count;if(n!==e.iv){e.iv=n;ch=true}}if(o.geometry!==e.g){e.g=o.geometry;ch=true;if(e.lean){e.lean=null;delete e.w.geometry}}const gv=(e.g.index?.version||0)*7+(e.g.attributes.position?.version||0)*1e3+(e.g.drawRange.count===Infinity?0:e.g.drawRange.count);if(gv!==e.gv){e.gv=gv;ch=true}
   e.vis=v;if(e.inst){/* a crowd of copies: how far does it spread */if(e.bt===undefined||clock-e.bt>.7||clock<e.bt||e.fresh){e.bt=clock;const A=o.instanceMatrix.array,n=o.count;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9,k=0;for(let i=0;i<n;i++){const j=i*16,x=A[j+12],y=A[j+13],z=A[j+14];if(!(A[j]||A[j+1]||A[j+2]))continue;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;k=Math.max(k,Math.abs(A[j])+Math.abs(A[j+1])+Math.abs(A[j+2]))}if(x1<x0){e.R=0;e.p.set(1e6,0,0)}else{e.p.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2).applyMatrix4(o.matrixWorld);e.R=Math.hypot(x1-x0,y1-y0,z1-z0)/2+(e.g.boundingSphere?.radius||1)*Math.max(1,k)*1.3}}}
   else{S_.copy(e.c).applyMatrix4(o.matrixWorld);e.p.copy(S_);e.R=e.R0=e.r*Math.max(Math.hypot(a[0],a[1],a[2]),Math.hypot(a[4],a[5],a[6]),Math.hypot(a[8],a[9],a[10]))}
   if(e.fresh){e.fresh=0;if(v&&e.live<1e11)stir(e);return}
   if(ch&&e.live<1e11){if(e.live<=clock){if(e.baked){dirty=true;soon=true}if(++e.n>2)e.live=1e12;else e.live=clock+3}else e.live=clock+3}
   else if(!ch&&e.live<1e11&&e.live>0&&e.live<=clock){e.live=0;stir(e)}};
  /* could any of its shadow be in the picture? Follow it to where it lands: a low sun throws it a long way */
  const reach=e=>{const l=Math.hypot(lit.x,lit.z)/Math.max(9,lit.y),n=1+Math.min(4,Math.ceil(l)),h=e.R*2.2+.3;ball.radius=e.R*1.5+.6;for(let i=0;i<=n;i++){const u=i/n*h/Math.max(9,lit.y);ball.center.set(e.p.x-lit.x*u,e.p.y-(i?Math.min(h,e.R*2)*i/n:0),e.p.z-lit.z*u);if(cone.intersectsSphere(ball))return true}return false};
  const tri=e=>{const g_=e.w.geometry,n=(g_.index?g_.index.count:g_.attributes.position.count)/3;return n*(e.inst?e.o.count:1)};
  const blit=from=>{const P=renderer.properties,a=P.get(from).__webglFramebuffer,b=P.get(liveM).__webglFramebuffer;gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,a);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,b);gl.colorMask(true,true,true,true);gl.depthMask(true);gl.blitFramebuffer(0,0,SZ,SZ,0,0,SZ,SZ,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,b)};
  const lamp=(p,d=lit)=>{sun.target.position.copy(p);sun.position.copy(p).add(d);sun.updateMatrixWorld();sun.target.updateMatrixWorld()};
  /* the map that is on the ground was drawn from here. Drawing part of the next one moves the lamp, so it must be put back, or every shadow in the yard jumps for a frame */
  const back_=()=>{lamp(centre);sh.updateMatrices(sun)};
  /* move by whole texels, so edges do not crawl when the map is drawn again */
  const snap=p=>{const u=2*SPAN/SZ,f=S_.copy(sunDirection).normalize(),r=new V(0,1,0).cross(f).normalize(),q=f.clone().cross(r),a=p.dot(r),b=p.dot(q);return p.clone().addScaledVector(r,Math.round(a/u)*u-a).addScaledVector(q,Math.round(b/u)*u-b)};
  const pass=(rt,F,clear)=>{sh.map=rt;SM.needsUpdate=true;sh.needsUpdate=true;const c0=renderer.clear;if(clear)renderer.clear=clear;try{orig.call(SM,[sun],F,camera)}finally{renderer.clear=c0;/* whatever was just drawn, the picture is lit by this one and no other. Left on the wide map for one frame, every shadow went out and came back: a strobe */sh.map=liveM}};
  /* the wide map: what stands still, out to eighty metres, a part each frame, then swapped in whole */
  const wideStep=focus=>{const now=performance.now();if(!wide&&(focus.distanceTo(wideC)>24||wideD.distanceToSquared(sunDirection)>9||wideDirty&&now-wideAt>9000)){if(!wide_){wide_=mk();wideB=mk();const o=renderer.getRenderTarget();for(const q of[wide_,wideB]){renderer.setRenderTarget(q);renderer.clear()}renderer.setRenderTarget(o)}const L=[];for(const e of E.values())if(e.vis&&e.live<=clock&&e.R>.3&&Math.hypot(e.p.x-focus.x,e.p.z-focus.z)<FAR*1.42+e.R)L.push(e);wide={c:focus.clone(),d:sunDirection.clone(),L,i:0};wideDirty=false;wideAt=now}
   if(!wide)return false;const B=wide,first=B.i===0;let n=0;F1.children.length=0;while(B.i<B.L.length&&n<BUDGET){const e=B.L[B.i++];if(!e.o.parent)continue;n+=tri(e);F1.children.push(e.w)}
   const k=[C.left,C.right,C.top,C.bottom,C.near,C.far];C.left=C.bottom=-FAR;C.right=C.top=FAR;C.near=-140;C.far=280;C.updateProjectionMatrix();lamp(B.c,B.d);try{pass(wideB,F1,first?null:()=>{})}finally{if(B.i>=B.L.length){W0.copy(sh.matrix);[wide_,wideB]=[wideB,wide_];api.far.map.texture=wide_.texture;wideC.copy(B.c);wideD.copy(B.d);wide=null;stats.wide=(stats.wide||0)+1}[C.left,C.right,C.top,C.bottom,C.near,C.far]=k;C.updateProjectionMatrix()}return true};
  const join=()=>{if(!api.far||api.far.map.texture===api.far.blank)return;W1.copy(sh.matrix).invert().premultiply(W0);api.far.M.elements.set(W1.elements)};
  const run=focus=>{
   if(lostGL)return false;const now=performance.now();full();scene.updateMatrixWorld();
   if(clock-scanT>.8||clock<scanT||E.size===0){scanT=clock;scan()}
   if(dir.distanceToSquared(sunDirection)>2.4){dir.copy(sunDirection);dirty=true}
   for(const e of E.values())look(e);if(queue.length)slim();
   const far_=focus.distanceTo(centre),jump=far_>SPAN*.55;
   if(!build&&(dirty&&now-redoT>(soon?350:2200)||far_>KEEP)||jump&&(!build||build.c.distanceTo(focus)>SPAN*.5)){const c=snap(focus),L=[];for(const e of E.values()){e.in=e.vis&&e.live<=clock;if(e.in&&near(e,c,0))L.push(e)}build={c,L,i:0,all:jump,d:sunDirection.clone()};dirty=soon=false;redoT=now;stats.redo++}
   job=()=>{let flip=false;
    if(!build&&api.far&&wideStep(focus)){}
    if(build){const B=build;let n=0;F1.children.length=0;const first=B.i===0;while(B.i<B.L.length&&(B.all||n<BUDGET)){const e=B.L[B.i++];if(!e.o.parent)continue;n+=tri(e);F1.children.push(e.w)}stats.tri=n;lamp(B.c,B.d);pass(back,F1,first?null:()=>{});if(B.i>=B.L.length){for(const e of E.values())e.baked=false;for(const e of B.L)e.baked=true;[still_,back]=[back,still_];centre.copy(B.c);lit.copy(B.d);build=null;flip=true}}
    if(!flip&&frame%every&&run.on>1)return void back_();run.on=2;F2.children.length=0;let n=0,m=0;for(const e of E.values())if((e.live>clock||!e.baked)&&e.vis&&e.R>.1&&near(e,centre,0)&&reach(e)){F2.children.push(e.w);n++;m+=tri(e)}stats.live=n;stats.ltri=m;/* a whole truck and its load on the move is a lot to draw: then every second or third frame will do */every=Math.min(2,Math.max(1,Math.ceil(m/(handheld?42000:300000))));stats.still=E.size-n;lamp(centre);pass(liveM,F2,()=>blit(still_))};
   frame++;if(!build&&frame%every&&run.on&&!jump){/* nothing is drawn into any shadow map on such a frame */job=null;sh.map=liveM;SM.autoUpdate=false;SM.needsUpdate=false;back_();join();lod();stats.ms=performance.now()-now;return true}
   /* the first time, make sure all three exist before one is copied to another */
   const rt=renderer.getRenderTarget();if(!run.on){run.on=1;api.far&&(wide_=null,wide=null,wideC.set(1e9,0,0),api.far.map.texture=api.far.blank,api.far.M.elements.fill(0));for(const r of[still_,back,liveM]){renderer.setRenderTarget(r);renderer.clear()}}
   renderer.setRenderTarget(tiny);SM.autoUpdate=true;renderer.render(ds,dc);renderer.setRenderTarget(rt);sh.map=liveM;SM.autoUpdate=false;SM.needsUpdate=false;join();lod();stats.ms=performance.now()-now;return true};
  view.addEventListener('webglcontextrestored',()=>{run.on=0;dirty=true;build=null;centre.set(1e9,0,0)});
  return{run,stats,full,get small(){return far_.size},E,redo(){dirty=true},get centre(){return centre}}})();
