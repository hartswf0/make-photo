

(()=>{
'use strict';
const T=THREE,V=T.Vector3,pi=Math.PI,sin=Math.sin,cos=Math.cos,abs=Math.abs,clamp=(n,l=0,h=1)=>Math.min(h,Math.max(l,n)),mix=(a,b,k)=>a+(b-a)*k,sm=(a,b,v)=>{let n=clamp((v-a)/(b-a));return n*n*(3-2*n)},$=id=>document.getElementById(id), lerp=(a,b,k)=>a+Math.atan2(sin(b-a),cos(b-a))*k;
// Independent Park-Miller lanes. The drawing order can never spend launch or yield draws.
function makeStream(start){
 let state;
 const next=()=>((state=state*16807%2147483647)/2147483647);
 next.get=()=>state;
 next.set=n=>{state=1+((Math.trunc(n)-1)%2147483646+2147483646)%2147483646};
 next.next=next;next.set(start);return next
}
const lanes=['init','strength','wild','cam','audio','fx'];
const streams=Object.fromEntries(lanes.map((name,j)=>[name,makeStream(901173+104729*j)]));
streams.snapshot=()=>lanes.map(k=>streams[k].get());
streams.restore=a=>lanes.forEach((k,i)=>streams[k].set(a[i]));
streams.seed=(a,b=a)=>lanes.forEach((k,i)=>streams[k].set((i===1?b:a)+104729*i));
const rand=makeStream(901173); // terrain texture only
const fastMode=window.riverFast;const view=$('view'),renderer=new T.WebGLRenderer({canvas:view,powerPreference:'high-performance',antialias:false}),scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.12,460);
const sky=new T.Color(0xced4c6);scene.background=sky;scene.fog=new T.Fog(0xc9cfd0,4,95);
const sun=new T.DirectionalLight(0xffebc6,1.035);sun.castShadow=true;scene.add(sun,sun.target,new T.HemisphereLight(0xe3f1ff,0xaf9e8e,.69));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=fastMode?T.PCFShadowMap:T.PCFSoftShadowMap;
const shadowSize=fastMode?512:matchMedia('(pointer:coarse)').matches?1024:1536;sun.shadow.mapSize.set(shadowSize,shadowSize);Object.assign(sun.shadow.camera,{left:-31,right:31,bottom:-31,top:31,near:2,far:159});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00021;sun.shadow.normalBias=.029;
  // Depth-aware swing lens. The plane passes through the sprung chassis.
  const lensScene = new THREE.Scene(), lensCam = new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  const lensDepth = renderer.capabilities.isWebGL2 || !!renderer.extensions.get('WEBGL_depth_texture');
  const gate = new THREE.WebGLRenderTarget(2,2,{minFilter:renderer.capabilities.isWebGL2?THREE.LinearMipmapLinearFilter:THREE.LinearFilter,generateMipmaps:renderer.capabilities.isWebGL2,magFilter:THREE.LinearFilter,depthBuffer:true,stencilBuffer:false});
  if(lensDepth) gate.depthTexture=new THREE.DepthTexture(2,2,THREE.UnsignedShortType);
  const optics={
    plate:{value:gate.texture},depthMap:{value:gate.depthTexture||gate.texture}, pixel:{value:new THREE.Vector2()},
    plane:{value:new THREE.Vector4()}, clip:{value:new THREE.Vector2()}, 
    iris:{value:1}, tune:{value:new THREE.Vector3()}, film:{value:new THREE.Vector2()}
  };
  const lensPass=new THREE.ShaderMaterial({
    uniforms:optics,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec2 st; void main(){ st=uv;gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:`
    varying vec2 st;
    uniform sampler2D plate,depthMap;
    uniform vec2 pixel,clip,film;
    uniform vec4 plane;
    uniform vec3 tune;
    uniform float iris;
    float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float coc(vec2 p){
      float d=texture2D(depthMap,p).r;
      float z=clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
      float tilt=p.y-plane.y + (p.x-plane.x)*tune.x;
      float depth=clamp((z-plane.z)/max(z,plane.z*.75),-1.,1.);
      float distanceToFilm=abs(tilt*tune.y+depth*plane.w);
      return iris*smoothstep(tune.z,.59,distanceToFilm);
    }
    void main(){
      vec3 c=texture2D(plate,st).rgb;
      float r=coc(st);
      float seed=hash(gl_FragCoord.xy);
      if(r>.58){
        vec3 sum=c*.24;
        float count=.24;
        float a=6.283185*seed;
        vec2 arm=vec2(cos(a),sin(a));
        for(int i=0;i<${fastMode?6:32};i++){
          arm=mat2(-.737369,.67549,-.67549,-.737369)*arm;
          float rad=sqrt((float(i)+.3)/${fastMode?'6.5':'35.'});
          vec2 uv=st+pixel*arm*rad*r;
          vec3 v=${renderer.capabilities.isWebGL2?"textureLod(plate,uv,max(0.,log2(r*.30)))":"texture2D(plate,uv)"}.rgb;
          float glow=smoothstep(.78,.99,max(max(v.x,v.y),v.z));
          float weight=(1.+glow*glow*2.8)*(1.-.25*rad);
          sum+=v*weight;count+=weight;
        }
        c=mix(c,sum/count,smoothstep(.58,1.85,r));
      } else {
        vec3 n=texture2D(plate,st+vec2(0.,pixel.y)).rgb;
        vec3 s=texture2D(plate,st-vec2(0.,pixel.y)).rgb;
        vec3 w=texture2D(plate,st-vec2(pixel.x,0.)).rgb;
        vec3 e=texture2D(plate,st+vec2(pixel.x,0.)).rgb;
        float edge=length(n-s)+length(w-e);
        c=mix(c,(n+s+w+e)*.25,.23*smoothstep(.28,1.1,edge));
      }
      vec2 q=st-.5;
      vec3 ac=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
      c=mix(c/(1.+max(vec3(0.),c-.72)*.57),ac,.24);
      c=mix(c,vec3(.64,.74,.78),.035);
      c+=.018*vec3(1.,.84,.6)*smoothstep(.2,1.,st.y-st.x);
      float shade=1.-.23*dot(q,q);
      float l=dot(c,vec3(.25,.65,.10));
      c=mix(vec3(l),c,1.012);
      c=(c-.45)*1.055+.45;
      c+=vec3(.012,.016,.025)*(1.-smoothstep(.0,.38,l));
      c*=shade*film.x;
      c+=(seed-.5)*.010;
      gl_FragColor=vec4(c,1.);
    }`
  });
  const opticalQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),lensPass);
  opticalQuad.frustumCulled=false;lensScene.add(opticalQuad);
let focus=new V(),dpr=fastMode?.85:1,aperture=1,clock=0;
function resize(w=view.clientWidth||innerWidth,h=view.clientHeight||innerHeight){renderer.setPixelRatio(Math.min(dpr,Math.sqrt((fastMode?220000:980000)/(w*h))));renderer.setSize(w,h,false);gate.setSize(view.width,view.height);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',()=>resize());resize();
function photo(){
 scene.fog.near=Math.max(2,camera.position.distanceTo(focus)-4);scene.fog.far=scene.fog.near+(fastMode?(earth.rain?34:44):earth.rain?54:75);api.wildVisibility?.(focus);api.sight.value=camera.position.distanceTo(focus);sun.target.position.copy(focus);sun.position.copy(focus).add(new V(-41,46,-37));sun.target.updateMatrixWorld();
 camera.far=scene.fog.far+5;camera.updateProjectionMatrix();camera.updateMatrixWorld();let pt=focus.clone().project(camera);
 optics.pixel.value.set(1/view.width,1/view.height);optics.clip.value.set(camera.near,camera.far);
 optics.plane.value.set(.5+pt.x*.5,.5+pt.y*.5,-focus.clone().applyMatrix4(camera.matrixWorldInverse).z,lensDepth?1.16:0);
 optics.tune.value.set(-.07,.16,.16);optics.iris.value=aperture*Math.min(view.height,view.width*1.25)*.010;
 optics.film.value.set(1.035,0);
 lightScore(scoring?concert:clock%174.735);
 if(scoring&&screenMode&&shotsSky.includes(currentShot))optics.iris.value*=.055;
 if(scoring)optics.film.value.x+=.135*sm(101,118,concert)*(1-sm(155,166,concert));
 visibleBeds();renderYard();api.draws=renderer.info.render.calls;api.triangles=renderer.info.render.triangles;renderer.setRenderTarget(null);renderer.render(lensScene,lensCam);
}
const pads=[[-10,-4,3,6],[-13,44,4,4],[-13,-43,3,4],[18,8,7,6],[-16,-32,4.5,4],[9,-99,5,5],[-30,9,18,16],[-34,-72,14,10],[35,-42,16,14],[6,-19,8,6],[0,14,11,15]];
const waterY=3.05,pond=(x,z)=>Math.hypot((x-35)/11,(z+42)/8);
function base(x,z){return Math.max(0,22-z)*.052+sm(28,-20,z)*(.58*sin(x*.09+z*.02)*cos(z*.11)+.08*sin(.6*z+x*.15))+sm(28,112,abs(x))*(11+8*sin(.09*x+.06*z)+3*cos(.17*z)) + sm(120,168,-z)*(11+6*cos(x*.12)) +sm(58,100,z)*(6+5*cos(x*.08))}
function relief(x,z){
 let y=base(x,z)+sm(151,253,-z)*(15+4*sin(.12*x+.029*z));
 for(let p of pads){let d=Math.max(abs(x-p[0])-p[2],abs(z-p[1])-p[3]);if(d<4)y=mix(p[0]===35?waterY+.44:base(p[0],p[1]),y,sm(0,4,d))}
 return y+2.32*sm(-106,-117,z)*sm(-124,-117,z)*(1-sm(2.5,5.2,abs(x)))+1.85*sm(-54,-65,z)*sm(-69,-65,z)*(1-sm(2.5,4.8,abs(x)))-.074*(1-sm(2.9,5.2,abs(x)))-1.28*(1-sm(.7,1.18,pond(x,z)));
}
const N=320,H=160,dem=new Float32Array((N+1)*411),grade=new Float32Array(dem.length),idx=(x,z)=>x+H+(z+280)*(N+1);
let tg=new T.PlaneGeometry(N,410,N,410);tg.rotateX(-pi/2);tg.translate(0,0,-75);const pos=tg.attributes.position;
for(let i=0;i<pos.count;i++){grade[i]=dem[i]=relief(pos.getX(i),pos.getZ(i));pos.setY(i,dem[i])}tg.computeVertexNormals();
function ground(x,z){
 if(x< -159||x>=159||z< -279||z>=129)return relief(x,z);
 let i=Math.floor(x),k=Math.floor(z),n=idx(i,k),a=x-i,b=z-k;
 return mix(mix(dem[n],dem[n+1],a),mix(dem[n+321],dem[n+322],a),b)
}
const obstacles=[],block=(x,z,r)=>obstacles.push({x,z,r}),clear=(x,z,p=0)=>{
 if(Math.hypot(x-27.2,z+36.9)<1.9+p||abs(x)<6.8+p||pond(x,z)<1.15+p*.09||abs(z+123)<4+p||abs(z+42)<3+p&&x>0&&x<36||x> -44-p&&x<1&&abs(z+53)<3.6+p||abs(x+35)<4+p&&z< -48&&z> -91||x> -34&&x<6&&abs(z-9)<5+p)return true;
 if((z<-136&&abs(x)<50)||(abs(x-34)<10&&abs(z+114)<15)||(abs(x-17)<6&&abs(z+19)<13)||(abs(x-28)<5&&abs(z+34)<6)||abs(x+24)<9&&abs(z+14)<7||abs(x+18)<6&&abs(z-48)<6)return true;
 return pads.some(([a,b,c,d])=>abs(x-a)<c+p+1.5&&abs(z-b)<d+p+1.5)
};
const api={events:{},rng:streams,obstacles,waves:[],sight:{value:0},scene,camera,ground,waterY,block,clear,animals:[]};
function sheet(n){let w=document.createElement('canvas');w.width=w.height=n;return w.getContext('2d')}
const dirt=sheet(2048),map=new T.CanvasTexture(dirt.canvas),ruts=sheet(1024),marks=new T.CanvasTexture(ruts.canvas);
map.anisotropy=fastMode?2:4;marks.generateMipmaps=false;marks.minFilter=T.LinearFilter;
if(fastMode&&window.riverEarth?.naturalWidth){
 dirt.canvas.width=dirt.canvas.height=1024;
 dirt.drawImage(window.riverEarth,0,0);
 rand.set(1973328111);
}else{
{const gcol=dirt.createImageData(2048,2048),data=gcol.data;
for(let j=0,i=0;j<2048;j++){
 const z=j*410/2048-280;
 for(let u=0;u<2048;u++,i+=4){
  let x=u/6.4-H,a=sin(.46*x+.28*z)*cos(.31*z-.08*x),b=sin(1.24*x-.73*z)*sin(1.19*z+.38*x),s=rand()-.5,w=(a*.46+b*.31+s*.52);
  let d=Math.min(abs(x+.34*sin(z*.17)),abs(z-9)+Math.max(0,-42-x,x-18),abs(z+53)+Math.max(0,-36-x,x),abs(x+35)+Math.max(0,z+53,-86-z),abs(z+42)+Math.max(0,1-x,x-29));
  let m=1-sm(2.9,5.9,d+w*2),q=1-sm(-1,2,Math.max(abs(x+28)-19,abs(z-8)-17)+w*2);
  m=Math.max(q,m,1-sm(0,4,Math.max(abs(x-6)-7,abs(z+19)-5)+w*2));
  let bare=sm(.14,.68,w),shade=1+w*.25+s*.17+.11*sm(-.6,.5,cos(.08*x+z*.12))-.25*m*(1-sm(.06,.55,abs(d-1.05+.14*b)));
  data[i]=mix(78+bare*50,144+13*a,m)*shade;data[i+1]=mix(89+bare*9,111+8*a,m)*shade;data[i+2]=mix(50+bare*11,79+7*a,m)*shade;if(z<-136){let a=sm(136,155,-z)*(.72+.23*cos(z*3+x));for(let f=0;f<3;f++)data[i+f]=mix(data[i+f],(83+f*2)*shade,a)}data[i+3]=255
 }
}
dirt.putImageData(gcol,0,0);}
for(let j=0;j<51000;j++){
 let x=rand()*2048,y=rand()*2048;
 dirt.fillStyle=['#41352768','#c4904455','#f1c67977','#29251d48','#88602870'][j%5];dirt.fillRect(x,y,.8+rand()*2.9,.6+rand())
}
}
// A repeating high-frequency layer keeps soil and moss legible at paw height.
const grain=sheet(512),pxl=grain.createImageData(512,512),noiseMap=new T.CanvasTexture(grain.canvas);
let sandseed=459;
const grains=()=>((sandseed=sandseed*16807%2147483647)/2147483647);
for(let j=0;j<pxl.data.length;j+=4){let b=127+82*(grains()-.5)+31*(grains()-.5);pxl.data[j]=pxl.data[j+1]=pxl.data[j+2]=b;pxl.data[j+3]=255}
grain.putImageData(pxl,0,0);
for(let k=0;k<4950;k++){
 let x=grains()*512,y=grains()*512,w=.35+grains()**3*3.7;
 grain.fillStyle='rgba(36,33,28,.48)';grain.fillRect(x+.6,y+.8,w,w*.72);
 grain.fillStyle=grains()>.45?'#d9d5b975':'#534941ad';grain.fillRect(x,y,w,w*.8)
}
noiseMap.wrapS=noiseMap.wrapT=T.RepeatWrapping;noiseMap.anisotropy=fastMode?1:4;
const groundMat=new T.MeshStandardMaterial({map,roughness:.84});
groundMat.onBeforeCompile=sh=>{sh.uniforms.grit={value:noiseMap};sh.uniforms.scars={value:marks};sh.fragmentShader='uniform sampler2D scars,grit;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=.68+.52*texture2D(grit,vUv*112.).rgb+.13*texture2D(grit,vUv*25.).rgb; vec4 scar=texture2D(scars, vUv);diffuseColor.rgb=mix(diffuseColor.rgb,scar.rgb,scar.a);')};
const land=new T.Mesh(tg,groundMat);land.receiveShadow=true;scene.add(land);
function scar(x,z,r,color='#39221495'){
 ruts.fillStyle=color;ruts.beginPath();ruts.arc(3.2*(x+160),1024/410*(z+280),Math.max(.54,r*3.2),0,7);ruts.fill();marks.needsUpdate=true
}
function deform(x,z,r,amt){
 for(let i=Math.floor(x-r);i<=x+r;i++)for(let k=Math.floor(z-r);k<=z+r;k++){
 let n=idx(i,k);dem[n]=clamp(dem[n]+amt*sm(r,0,Math.hypot(i-x,k-z)),grade[n]-1.9,grade[n]+2);pos.setY(n,dem[n])
 }pos.needsUpdate=true;tg.computeVertexNormals();scar(x,z,r,'#5a3b27b8')
}
function obj(g,m,x,y,z,p=scene){let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,...extra});
const rings=Array.from({length:9},(_,i)=>{let a=i*2.4,o=obj(new T.RingGeometry(.94,1,28),new T.MeshBasicMaterial({color:0xc7d9d0,transparent:true,depthWrite:false}),35+cos(a)*(2+i*.58),waterY+.027,-42+sin(a)*4.6);o.rotation.x=-pi/2;return o});
const trees=window.makeWoods?.(api),home=window.makeHome?.(api),mill=window.makeRuins?.(api),wild=window.makeWild?.(api),junk=makeJunk(api);

// A disc for the walker, a capsule along the spine for small mammals.
// Resolve against local machine axes so even a parked, turned mower
// stays clear of noses, flanks and paws.
let foot=null;
function separate(x,z,pad,yaw=0,span=0){
 const sx=sin(yaw),sz=cos(yaw);
 function round(cx,cz,r){
   r+=pad;
   if(abs(x-cx)>r+span||abs(z-cz)>r+span)return;
   const u=clamp((cx-x)*sx+(cz-z)*sz,-span,span);
   let dx=x+sx*u-cx,dz=z+sz*u-cz,d=dx*dx+dz*dz;
   if(d>=r*r)return;
   if(d<1e-10){x+=sz*r;z-=sx*r;return}
   const k=r/Math.sqrt(d)-1;
   x+=dx*k;z+=dz*k
 }
 function box(cx,cz,angle,w,l){
   const dx=x-cx,dz=z-cz;
   if(abs(dx)>w+l+pad+span||abs(dz)>w+l+pad+span)return;
   const c=cos(angle),s=sin(angle),u=dx*c-dz*s,v=dz*c+dx*s;
   const side=w+pad+span*abs(sx*c-sz*s)-abs(u),
         end=l+pad+span*abs(sz*c+sx*s)-abs(v);
   if(!(side>0&&end>0))return;
   if(side<end){const d=u<0?-side:side;x+=c*d;z-=s*d}
   else{const d=v<0?-end:end;x+=s*d;z+=c*d}
 }
 // Re-read the mutable list. Snapping a fence or felling a tree can
 // remove an obstacle and add another in the same simulation tick.
 for(let pass=0;pass<3;pass++){
   const ox=x,oz=z;
   for(let b of obstacles)if(b.r>0)round(b.x,b.z,b.r);
   for(let part of junk.spares)round(part.root.position.x,part.root.position.z,part.r);
   const bin=junk.bin,skip=junk.skip,wreck=junk.wreck;
   if(packer.stage)box(bin.position.x,bin.position.z,packer.yaw,1.52,1.18);
   else box(bin.position.x,bin.position.z,bin.rotation.y,1.29,.79);
   if(!digger.baled&&digger.tip){const edge=worldPt(digger.tip);round(edge.x,edge.z,.68)}
   box(skip.position.x,skip.position.z,skip.rotation.y,1.42,2.91);
   if(wreck.visible&&wreck.matrixAutoUpdate)box(wreck.position.x,wreck.position.z,wreck.rotation.y,1.13*abs(wreck.scale.x),2.56*abs(wreck.scale.z));
   for(const m of machines)if(!m.baled)box(m.x,m.z,m.yaw,m.w*.5+(m.i===8?.23:.165),m.l*.5+(m.i===8?.23:.165));
   for(const b of api.fracture?.bodies||[])if(b.kind==='bale')round(b.p.x,b.p.z,1.2);
   if(abs(x-ox)+abs(z-oz)<.00001)break
 }
 return [x,z]
}
Object.assign(api,{clearBody:separate,bin:junk.bin,binLid:junk.binLid});
function walk(){release();still=false;
 let x,z,h;
 if(watch){
  let o=watch.root?watch.root.position:{x:watch[1],z:watch[2]};
  let a=watch.root?watch.root.rotation.y+1:Math.atan2(watch[4],watch[6]),d=watch.root?3:Math.min(7.5,length(watch[4],watch[6]));
  x=o.x+d*sin(a);z=o.z+d*cos(a);h=a+pi
 }else{
  let q=vector(driver.yaw+pi/2,2.55);x=driver.x+q.x;z=driver.z+q.z;h=driver.yaw-pi/2
 }
 [x,z]=separate(x,z,.29);
 foot={x,z,h,v:0,step:0};watch=null;tour=running=false;keys={};resetOrbit();pitch=.13;sync();closePanel()
}
function walkStep(dt,f,a){
 const w=foot;w.h+=a*dt*1.88;w.v=approach(w.v,(keys[' ']||touchBrake||keys.shift?5.8:3.65)*f,dt*11);
 let x=clamp(w.x+sin(w.h+yaw)*dt*w.v,-112,112),z=clamp(w.z+cos(w.h+yaw)*dt*w.v,-270,92);
 [w.x,w.z]=separate(x,z,.29);w.step+=dt*w.v*2.5
}
function walkCam(){
 let {x,z,h,step}=foot,a=h+yaw,b=clamp(pitch,-1,1.28);
 camera.position.set(x,Math.max(ground(x,z),pond(x,z)<1?waterY-.1:-100)+1.56+.033*sin(step*2),z);
 focus.copy(camera.position).add(vector(a,4*cos(b)));focus.y-=4*sin(b);
 camera.fov=clamp(65*zoom,36,82);camera.updateProjectionMatrix();camera.lookAt(focus)
}

// The county road. Both the tires and the visible surface sample this rise.
const pickupWind={power:1,grip:1,gravity:9.81,launch:1,line:0},slideParts=[];
let pilot=false, boost=0, touchBrake=false, digMode=true, scrub=1, analog=null, lastTap=-999;
const norm=a=>Math.atan2(sin(a),cos(a));
function vehicleInit(m){
 Object.assign(m,{tumbling:false,inverted:false,rollCount:0,tumbleY:0,side:0,angular:0,roll:0,nose:0,vy:0,road:ground(m.x,m.z),alt:ground(m.x,m.z),air:false,hang:0,lastTime:0,longestTime:0,peak:0,slip:0,last:0,shock:0,hitCD:0,bankVel:0,noseVel:0,stick:0});
 if(m.i>=3){
   for(let i=slideParts.length-1;i>=0;i--)if(slideParts[i].owner===m)slideParts.splice(i,1);
   m.repair(streams.strength.get());m.suspension.fill(0);
   for(const wheel of m.wheels){
     // Weibull-distributed fatigue strength. The scatter is independent
     // at each spindle. The yard seed makes replayed setups reproducible.
     const failure=Math.pow(-Math.log(1-streams.strength()),1/4.7);
     wheel.userData.limit=[18.12,18.63,18.14,14.37,23.38,7.42][m.i-3]*clamp(.38+.664*failure,.61,1.53)
   }
   m.axles??=m.wheels.map(t=>[t.position.x,t.position.z,t.userData.radius]);
   m.alt=m.road=earth.height(m.x,m.z);
   m.vx=m.vz=0;m.contact=[0,0,0,0];m.traction=1;
   supportRide(m,1/240,0,0,0,true);
 }
}
function takeOff(m=driver){
 if(crush)return;if(!(m?.i>=3))m=runner;if(driver!==m||watch||foot||animal())pick(m.i);
 resetRig(m);boost=1.3;
 if(m!==runner){m.x=pickupWind.line;m.z=-32;supportRide(m,1/240,0,0,0,true)}
 running=true;watch=null;still=false;angle=0;tour=false;resetOrbit();sync();
}
// Keep the mass with the part. Reinitializing the donor restores its original mass.
function partOut(m,o,kg){
 o.userData.massKg=kg;o.userData._stepTick=-1;
 m.mass-=kg;m.I=m.mass*(m.w*m.w+m.l*m.l)/12
}
function massLedger(m=dead){
 const wheels=(m===dead?tires.filter(o=>o.parent!==wreck):slideParts.filter(o=>o.owner===m).map(o=>o.part))
    .reduce((n,o)=>n+(o.userData.massKg||0),0);
 const doors=m.cage?.doors.reduce((n,d)=>n+(d.gone?d.o.userData.massKg:0),0)||0;
 const bale=fracture.bodies.find(o=>o.donor===m)?.massKg||0,rig=m.baled?0:m.mass,initial=masses[m.i<0?9:m.i];
 return {initial,wheels,doors,bale,rig,error:initial-rig-wheels-doors-bale}
}
function impactRunner(m,v,s,l){
 let x=clamp(s,-m.w*.45,m.w*.45),z=l*m.l*.445;
 m.cage?.hit(x,m.axles[l<0?2:0][2]*1.22,z,v);
 // Central blows are shared by the bumper rails. A corner hit loads
 // one knuckle directly, while a glancing centre hit mostly folds steel.
 const share=.47+.53*clamp(abs(x)/(.383*m.w));
 const part=m.hit(x,m.axles[l<0?2:0][2]*1.22,z,v*share);
 if(part){
  partOut(m,part,24.5);scene.attach(part);slideParts.push({owner:m,part,vy:2.8+streams.fx()*3,vx:sin(m.yaw)*m.v*.52+cos(m.yaw)*x*6,vz:cos(m.yaw)*m.v*.52-sin(m.yaw)*x*6});
 }
 // Trip at an exposed side wheel. A head-on blow folds the longitudinal
 // rails instead. The impulse must clear the potential-energy barrier
 // for the centre of mass to rise over the outer tire.
 const sliding=abs(m.side)>7&&abs(m.angular)>.91;
 if(!m.tumbling&&(abs(l)<.77||sliding)&&abs(x)>.31*m.w&&v>8&&!m.pressed){
   const H=rideHeights[m.i-3]*.467,track=abs(m.axles[3][0]);
   const inertia=(m.w*m.w+4*H*H)/12+track*track+H*H;
   const lateral=(v*(1-abs(l)*.68)+(sliding?.69*abs(m.side):0))*clamp(abs(x)/(m.w*.45));
   const spin=lateral*H*.483/inertia;
   const threshold=Math.sqrt(2*pickupWind.gravity*(Math.hypot(track,H)-H)/inertia);
   if(spin>1.34*threshold){
     m.tumbling=true;m.inverted=false;m.air=true;m.live=true;
     m.tumbleY=m.alt+H*cos(m.roll)*cos(m.nose);
     m.bankVel=-Math.sign(x)*clamp(spin,0,8.6);
     m.vy=Math.max(m.vy,Math.min(3.9,spin*track*.69));
     m.roofHit=false;m.tumbleTime=0;
     m.noseVel=clamp(m.noseVel,-1.3,1.3)
   }
 }
 m.shock=Math.min(.15,v*.008);if(!m.tumbling){m.bankVel+=x*Math.min(3,v*.06);m.noseVel+=l*v*.08}m.wear=clamp(m.wear+v*v/1300)
}
function wheelStep(dt){
 for(const o of slideParts){
  if(o._stepTick===ticks)continue;
  o._stepTick=ticks;
  let p=o.part.position;p.x+=dt*o.vx;p.z+=dt*o.vz;o.vy-=9.81*dt;p.y+=dt*o.vy;
  let g=earth.height(p.x,p.z)+o.part.userData.radius;
  if(p.y<=g){p.y=g;o.vy*=-.36;o.vx*=.973;o.vz*=.973}
  o.part.rotateX(dt*length(o.vx,o.vz)/o.part.userData.radius);
  if(p.y<=g+.018&&length(o.vx,o.vz)>.3&&(!o.prev||o.prev.distanceTo(p)>.17)){
    scar(p.x,p.z,.135,earth.surface(p.x,p.z)==='wet'?'#211805b4':'#42301e6a');o.prev=p.clone()
  }
 }
}
function pedal(m){
 let gas=+!!keys.w- +!!keys.s,steering=+!!keys.a- +!!keys.d,brake=!!keys[' ']||touchBrake;
 if(analog&&!still&&!watch){
  const {x,y}=analog,amt=length(x,y),speed=clamp(amt/Math.min(130,Math.max(70,view.clientWidth*.24)));
  let a=foot?foot.h+yaw:api.donkey?.ridden?api.donkey.root.rotation.y:m.yaw;
  const dx=focus.x-camera.position.x,dz=focus.z-camera.position.z,
    dir=Math.atan2(-dz*x-dx*y,dx*x-dz*y),err=amt<9?0:norm(dir-a);
  if(abs(err)>2.46&&abs(m.v)>11&&!foot)brake=true;
  const reverse=amt>18&&abs(err)>2.62&&abs(m.v)<10;
  steering=clamp((reverse?-norm(err+pi):err)/.87,-1,1);
  if(reverse&&m===digger)steering*=-1;
  gas=(reverse?-1:1)*(amt<9?.62:.27+.73*speed);
  if(m===digger&&abs(err)>1.2&&!reverse)gas*=.14
 }
 return [gas,steering,brake]
}
// The heading rotates the wheel contact frame, never the momentum vector.
// Speeds are m/s, angular rates rad/s. Rated acceleration, governed speed,
// steering authority and drag differ for each drivetrain.
const rideHeights=[2.04,2.06,1.98,2.82,2.71,1.62];
const rigRates=[
 [12.8,42,1.87,.012],[11.1,38,1.59,.013],[9.6,34,1.56,.014],
 [5.7,14,1.33,.023],[5.2,21,1.05,.016],[4.3,8.3,2.77,.042]
];
function trackRunner(m,dt,gas,wheel,brake){
 if(dt>1/240+.0000001){
  let n=Math.ceil(dt*240);for(let j=0;j<n;j++)trackRunner(m,dt/n,gas,wheel,brake);
  return
 }
 const active=driver===m;
 if(m.tumbling){
   if(active)running=false;
   m.hitCD-=dt;
   const c=cos(m.yaw),s=sin(m.yaw),friction=m.air?.09:3.31;
   const damp=Math.exp(-dt*friction);
   m.vx=(s*m.v+c*m.side)*damp;m.vz=(c*m.v-s*m.side)*damp;
   m.x+=m.vx*dt;m.z+=m.vz*dt;m.yaw+=m.angular*dt;m.angular*=damp;
   m.v=m.vx*sin(m.yaw)+m.vz*cos(m.yaw);m.side=m.vx*cos(m.yaw)-m.vz*sin(m.yaw);
   if(!m.air&&abs(m.v)+abs(m.side)>.08)collisions(m,dt);
   tumbleRide(m,dt);return
 }
 if(running&&active){
   let delta=norm(pi+clamp((m.x-pickupWind.line)*.07,-.6,.6)-m.yaw);
   wheel=clamp(delta*2.4,-1,1);gas=m.z>-83?pickupWind.launch:0;
   if(m.z< -83)brake=true;
   if(api.events.boost&&m===runner&&scoring){gas=m.z> -127?1:0;brake=!gas}
   if((!gas&&m.z< -83&&abs(m.v)<.21)||m.hitCD>0){running=false;gas=0}
 }
 m.hitCD-=dt;if(active)boost=Math.max(0,boost-dt);
 const s=sin(m.yaw),c=cos(m.yaw),speed=abs(m.v);
 let lost=0,grip=0,wet=0;
 for(let i=0;i<4;i++){
   let t=m.wheels[i];if(t.detached){lost++;continue}
   let [x,z]=m.axles[i],u=m.x+c*x+s*z,v=m.z+c*z-s*x,surface=earth.water?.(u,v)>.04?'wet':earth.surface?.(u,v)||'dry';
   wet+=surface==='wet'?1:0;
   grip+=surface==='wet'?.28:surface==='loose'?.62:1
 }
 m.traction=grip*.25;
 const traction=m.traction*pickupWind.grip,contact=m.air?0:traction;
 const [power,limit,turn,drag]=rigRates[m.i-3],hot=active&&(keys.shift||boost>0);
 m.steer=approach(m.steer,clamp(wheel+(m.pull||0),-1,1),dt*5.3);
 let push=power*(hot?1.65:1)*pickupWind.power*(1-.19*lost);
 const acc=clamp(gas,-1,1)*push*Math.sqrt(contact)
   -(m.air?.0021*speed+.007:drag*speed+.115+.114*wet+.39*(m.rub||0))*m.v+(m.air?0:sin(m.nose)*6.35);
 m.v+=acc*dt;
 if(!m.air&&(brake||gas*m.v<0||!gas))m.v=approach(m.v,0,dt*(brake?19:gas*m.v<0?7:2.6)*Math.max(.21,traction));
 m.v=clamp(m.v,-Math.min(limit*.54,8),limit);
 m.side*=Math.exp(-dt*(brake?1.22:7.6)*contact);
 // Rear drive wheels counter-rotate on the zero-turn. Its pivot lies
 // at the rear axle, so the front casters sweep around the seat.
 if(m.i===8&&!m.air)m.side=mix(m.side,-m.axles[2][1]*m.angular,1-Math.exp(-dt*65*contact));
 m.vx=s*m.v+c*m.side;m.vz=c*m.v-s*m.side;
 let target=m.steer*turn*(brake?1.26:1)*(m.i===8?1:clamp(m.v/5.5,-1,1));
 m.angular=mix(m.angular,m.air?0:target,1-Math.exp(-dt*(m.air?.44:7.5*contact)));
 m.yaw+=dt*m.angular;
 m.x+=m.vx*dt;m.z+=m.vz*dt;
 m.side=m.vx*cos(m.yaw)-m.vz*sin(m.yaw);m.v=m.vx*sin(m.yaw)+m.vz*cos(m.yaw);
 m.slip=Math.atan2(abs(m.side),abs(m.v)+.19)*180/pi;
 m.travel+=m.v*dt;
 if(!m.air||m.alt-earth.height(m.x,m.z)<1.65)collisions(m,dt);
 supportRide(m,dt,gas,wheel,acc);
 if(!m.air&&abs(m.travel-m.last)>.17){
  m.last=m.travel;
  for(let i=2;i<4;i++){
   const [d,h,r]=m.axles[i],x=m.x+d*c+h*s,z=m.z-d*s+h*c;
   const cut=brake||m.slip>12||m.wheels[i].detached;
   scar(x,z,r*(cut?.66:.43),cut?'#25140fc2':'#41260f7d');
   if(speed>6||abs(m.side)>2)toss(new V(x,earth.height(x,z)+.13,z),cut?5:1,clamp(speed*.16,1.1,5),wet?0xa7c2b1:m.traction>.95?0x915632:0x544a2a)
  }
 }
}
function supportRide(m,dt,gas,wheel,acc,init=false){
 if(m.tumbling&&!init){tumbleRide(m,dt);return}
 const s=sin(m.yaw),c=cos(m.yaw),h=m.contact,a=m.axles;
 for(let i=0;i<4;i++){
   const [x,z,r]=a[i];
   h[i]=earth.height(m.x+c*x+s*z,m.z+c*z-s*x)-(m.wheels[i].detached?r*.69:0)
 }
 const front=(h[0]+h[1])*.5,rear=(h[2]+h[3])*.5,base=a[0][1]-a[2][1];
 let road=(a[0][1]*rear-a[2][1]*front)/base;
 const slope=Math.atan2(rear-front,base),bank=Math.atan2(h[1]+h[3]-h[0]-h[2],2*(a[1][0]+a[3][0]));
 // Hard-point envelope matters on steep spoil, particularly on landing.
 if(init){m.nose=slope;m.roll=bank}
 const ca=cos(m.nose),sa=sin(m.nose),cr=cos(m.roll),sr=sin(m.roll);
 for(let i=0;i<4;i++){
   const [x,z,r]=a[i],y=r+Math.min(.16,.35*r),lx=x*cr-y*sr,ly=x*sr+y*cr,lz=ly*sa+z*ca;
   road=Math.max(road,earth.height(m.x+c*lx+s*lz,m.z-s*lx+c*lz)+(m.wheels[i].detached?.31:1)*r-ly*ca+z*sa)
 }
 let old=m.air;
 m.vy-=dt*pickupWind.gravity;m.alt+=m.vy*dt;
 if(init){m.alt=road;m.nose=slope;m.roll=bank;m.vy=0;m.road=road}
 if(!init&&m.alt>road+.055){
  m.air=true;m.hang+=dt;m.longestTime=Math.max(m.longestTime,m.hang);m.peak=Math.max(m.peak,m.alt-road)}
 else{
  if(old){
   if(m.hang>.14)m.lastTime=m.hang;m.shock=clamp(-m.vy*.021,0,.15);
   if(m.hang>.16){impact=clamp(-m.vy*.08);api.sound?.('impact',m.root.position,impact);toss(new V(m.x,road+.15,m.z),47,4.6)}
   if(m.vy< -10.5)impactRunner(m,-m.vy*1.25,bank-m.roll,Math.sign(m.nose-slope)||1);
  }
  m.air=false;m.hang=0;
  const rise=clamp((road-m.road)/dt,-12,Math.min(12.7,.64*Math.hypot(m.v,m.side)));
  const nextVy=old?rise:Math.max(m.vy,rise);
  if(nextVy>0&&nextVy>m.vy){
    const horiz=Math.hypot(m.v,m.side);
    const q=Math.hypot(horiz,Math.max(0,m.vy))/Math.hypot(horiz,nextVy);
    m.v*=q;m.side*=q;m.vy=nextVy*q
  }else m.vy=nextVy;
  m.alt=Math.max(road,m.alt);
 }
 m.road=road;
 if(m.air){
  m.noseVel+=(.97-gas*.38-m.noseVel*.91)*dt;
  m.bankVel+=(-wheel*.34-m.bankVel*1.25)*dt;
 }else{
  m.noseVel+=((slope-m.nose)*178-20*m.noseVel)*dt;
  m.bankVel+=((bank-m.roll)*155-19*m.bankVel)*dt
 }
 m.roll=clamp(m.roll+dt*m.bankVel,-.63,.63);m.nose=clamp(m.nose+dt*m.noseVel,-.86,.86);
 m.root.rotation.set(m.nose,m.yaw,m.roll,'YXZ');
 // Project each wheel down its *rotated* spring, then apply a unilateral
 // chassis constraint when a spring bottoms. The terrain sample follows
 // the actual hub through suspension travel, including roll and pitch.
 const cp=cos(m.nose),sp=sin(m.nose),cb=cos(m.roll),sb=sin(m.roll),up=cp*cb;
 let correction=0;
 for(let i=0;i<4;i++){
   let [x,z,r]=a[i],u=m.suspension[i],gap=0,droop=Math.min(.2,.43*r),stop=Math.min(.16,.35*r);
   for(let j=0;j<4;j++){
     let y=r+u,lx=x*cb-y*sb,ly=x*sb+y*cb,lz=ly*sp+z*cp;
     gap=earth.height(m.x+c*lx+s*lz,m.z-s*lx+c*lz)+r-(m.alt+ly*cp-z*sp);
     if(m.wheels[i].detached)gap-=r*.69;
     let next=clamp(u+gap/up,-droop,stop);
     if(abs(next-u)<.000001||j===3)break;
     u=next
   }
   correction=Math.max(correction,gap);m.suspension[i]=u;
 }
 if(correction>1e-6)m.vy=Math.min(0,m.vy);
 m.alt+=correction;

 m.root.position.set(m.x,m.alt,m.z);
 m.shock*=Math.exp(-dt*8);
 m.attitude(clamp(-acc*.002,-.05,.06),clamp(m.angular*m.v*.0035,-.115,.115),-m.shock);
 m.pose(0,0,0,m.travel,clamp(m.steer*.44-.022*m.side,-.65,.65))
}

// During a roll the origin follows the body around its centre of mass.
// Solve unilateral support at four tires plus the sill and roof corners.
// A dislodged wheel contributes no support.
const hullDelta=new V(),hullPivot=new V();
function tumbleRide(m,dt){
 const height=rideHeights[m.i-3],H=height*.467;
 const c=cos(m.yaw),s=sin(m.yaw),g=pickupWind.gravity;
 m.tumbleTime+=dt;
 m.vy-=dt*g;m.tumbleY+=dt*m.vy;
 m.roll+=dt*m.bankVel;
 m.noseVel+=dt*(-m.nose*8-3.4*m.noseVel);
 m.nose=clamp(m.nose+dt*m.noseVel,-.82,.82);
 m.root.rotation.set(m.nose,m.yaw,m.roll,'YXZ');
 const q=m.root.quaternion;
 let floor=-Infinity,lever=0,dx=0,dy=0,dz=0;
 const check=(x,y,z,r)=>{
   const d=hullDelta.set(x,y-H,z).applyQuaternion(q);
   const need=earth.height(m.x+d.x,m.z+d.z)+r-d.y;
   if(need>floor){
     floor=need;lever=d.x*c-d.z*s;
     dx=x;dy=y;dz=z
   }
 };
 for(let i=0;i<4;i++){
   const [x,z,r]=m.axles[i];
   if(!m.wheels[i].detached)check(x,r,z,r);
   const a=Math.sign(x),b=Math.sign(z);
   check(a*m.w*.49,.257,b*m.l*.422,.052);
   check(a*m.w*.405,height-.082,b*m.l*.247,.067)
 }
 m.air=m.tumbleY>floor+.004;
 if(!m.air){
   let inertia=(m.w*m.w+height*height)/12;
   let closing=-(m.vy+m.bankVel*lever);
   let impulse=Math.max(0,closing*1.19/(1+lever*lever/inertia));
   m.vy+=impulse;
   m.bankVel+=lever*impulse/inertia;
   m.bankVel*=Math.exp(-dt*2.05);m.tumbleY=floor;
   if(!m.roofHit&&dy>height*.659&&closing>1.6){
     m.roofHit=true;m.rollCount++;
     m.cage?.hit(dx,dy,dz,Math.max(5,closing*1.93));
     api.sound?.('impact',m.root.position,clamp(closing*.09));
     toss(new V(m.x,floor,m.z),18,3.42,0x816046)
   }
   const angle=norm(m.roll),upside=abs(angle)>pi*.5;
   const err=upside?pi-abs(angle):abs(angle);
   if(m.tumbleTime>.52&&abs(angle)>1.24&&abs(m.bankVel)<.093&&abs(m.vy)<.18)m.inverted=true;
   if(m.tumbleTime>.32&&err<.153&&abs(m.bankVel)<.97&&abs(m.vy)<.98){
     if(!upside){
       m.tumbling=m.inverted=false;m.roll=angle;m.alt=floor-H*cos(m.nose)*cos(angle);
       m.bankVel=m.noseVel=m.vy=0;
       supportRide(m,dt,0,0,0,true);return
     }
     m.inverted=true
   }
 }
 hullPivot.set(0,H,0).applyQuaternion(q);
 m.alt=m.tumbleY-hullPivot.y;
 m.root.position.set(m.x-hullPivot.x,m.alt,m.z-hullPivot.z);
 m.suspension.fill(0);m.attitude();m.pose(0,0,0,m.travel,m.steer*.38)
}

const {wreck,bin,binLid,load,pile,skip,press,crusher,spares}=junk;
const machines=['tow','trash','dig','runner','denali','suburban','deere','dump','mower'].map((name,i)=>{
 let m=i>3?makeFleet(i):i===3?makeRunner():makeMachine(name);scene.add(m.root);
 return Object.assign(m,{name,i,home:[[0,15.65],[-10,-4.12],[5.9,-21.25],[0,-32],[-5,30],[5,35],[12,-8],[15,-20],[12.4,12.4]][i],label:['Wrecker','Refuse','Digger','Pickup','Denali','Suburban','Deere','Dump','Zero-turn'][i]})
});
const speedText=['Tow to the press','Raise the dumpster','Dig and fill the skip'];
const loose=spares.map(p=>({...p,home:p.root.position.clone(),vx:0,vz:0,vy:0})),tires=wreck.children.filter(i=>i.name==='tire');
const savedWheels=tires.map(o=>o.position.clone());
let driver=machines[0],keys={},running=false,route=0,progress=[0,0,0],spent=0,actionLock=0,crush=0,crushed=false,damage=0,dust=[],strikes=0;
const worldPt=(o)=>o.getWorldPosition(new V()),length=(x,z)=>Math.hypot(x,z),dist=(a,b)=>length(a.x-b.x,a.z-b.z),reach=(a,x,z)=>length(a.x-x,a.z-z);
let particles=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshLambertMaterial(),200),tmp=new T.Object3D();particles.setColorAt(0,new T.Color(0x8c6241));particles.frustumCulled=false;scene.add(particles);
function toss(p,n,force,color=0x6f4527){
 for(let j=0;j<n;j++)dust.push({p:p.clone(),v:new V(streams.fx()-.5,streams.fx(),streams.fx()-.5).multiplyScalar(force),r:streams.fx()*.107+.022,c:new T.Color(color).multiplyScalar(.75+streams.fx()*.55),age:0});
 if(dust.length>200)dust.splice(0,dust.length-200)
}
function dustStep(dt){
 dust=dust.filter(q=>{q.v.y-=dt*9.81;q.p.addScaledVector(q.v,dt);q.age+=dt;return q.p.y>ground(q.p.x,q.p.z)-.06&&q.age<2.1});
 particles.count=dust.length;
 dust.forEach((q,i)=>{tmp.position.copy(q.p);tmp.rotation.set(q.age*10,0,i);tmp.scale.setScalar(q.r);tmp.updateMatrix();particles.setMatrixAt(i,tmp.matrix);particles.setColorAt(i,q.c)});
 particles.instanceMatrix.needsUpdate=true;if(particles.instanceColor)particles.instanceColor.needsUpdate=true
}
function place(o,x,z,a=0){o.position.set(x,ground(x,z),z);o.rotation.set(0,a,0,'YXZ')}
function resetRig(m){
 Object.assign(m,{x:m.home[0],z:m.home[1],yaw:pi,steer:0,v:0,travel:0,lift:0,curl:0,turn:0,loaded:false,stage:0,wait:0,tilt:0,wear:0});
 place(m.root,m.x,m.z,pi);m.root.scale.set(1,1,1);vehicleInit(m);initializeBody(m);m.pose(0,0,0,0,0,0)
}
function reset(){
 api.resetStory?.();clock=ticks=carry=0;running=false;firstHit=null;ramp=0;
 dropChain();chain.peak=0;api.resetWild?.();api.waves.length=0;api.heist=false;api.angelRise=false;noteEnd=-1;
 Object.assign(baler,{phase:'idle',count:0,who:null,force:0,stroke:0,bale:null});glove.thing=null;glove.armed=true;glove.previous.set(0,0,0);
 Object.assign(dead,{x:0,z:22,yaw:pi,v:0,side:0,travel:0,angular:0,roll:0,tilt:0,vy:0,noseVel:0,bankVel:0,wear:0});initializeBody(dead);fracture.reset();api.resetSky?.();

 running=false;keys={};route=crush=spent=actionLock=damage=strikes=0;progress=[0,0,0];crushed=false;dust=[];
 dem.set(grade);for(let i=0;i<dem.length;i++)pos.setY(i,dem[i]);pos.needsUpdate=true;tg.computeVertexNormals();ruts.clearRect(0,0,1024,1024);marks.needsUpdate=true;
 earth.reset();machines.forEach(resetRig);strengths=tires.map(()=>.48+streams.strength()*.88);buckle(0);place(wreck,0,22,pi);wreck.scale.set(1,1,1);tires.forEach((o,i)=>{wreck.add(o);o.position.copy(savedWheels[i]);o.scale.set(1,1,1);o.rotation.set(0,0,0);o.userData.v=null});
 place(bin,-10,0);binLid.rotation.x=0;load.visible=true;crusher.position.y=1.93;api.resetWoods?.();earth.reset();glove.previous.copy(worldPt(digger.tip));
 loose.forEach(p=>{p.root.position.copy(p.home);p.vx=p.vy=p.vz=0});route=0;
}
const approach=(n,t,d)=>n+clamp(t-n,-d,d);
const vector=(a,d)=>new V(sin(a)*d,0,cos(a)*d);
const garage=machines[0],packer=machines[1],digger=machines[2];
const runner=machines[3];
const earth=makeEarth({camera,scene,ground,dem,grade,tg,idx,digger,pile,skip,notify,progress:()=>progress});
digger.arm.contactSpark=p=>{if(!api.sparkAt||clock-api.sparkAt>.05){api.sparkAt=clock;signal("impact",p,.37);toss(p,5,3.3,0xff9e19)}};const shell=wreck.children.find(o=>o.isMesh&&o.geometry.attributes.position.count>400),virgin=shell.geometry.attributes.position.array.slice();
let strengths=[];
function buckle(s){
 const a=shell.geometry.attributes.position;
 for(let i=0,j=0;i<a.count;i++,j+=3){
  let x=virgin[j],y=virgin[j+1],z=virgin[j+2],k=sm(.25,1.1,y)*s;
  a.setXYZ(i,x*(1+.13*k)+k*.12*sin(8*z+4*y),Math.max(.07,y-s*(.63*y+.28*Math.max(0,y-.7))+k*.068*cos(12*z+5*x)),z*(1-s*.07)+k*.14*sin(y*11))
 }a.needsUpdate=true;shell.geometry.computeVertexNormals()
}
let impact=0;
const touch=()=>worldPt(driver.tip);
const verb=m=>m===garage?(m.loaded?'Release':'Hook'):m===packer?(progress[1]?'Emptied':m.stage?'Lifting':'Lift bin'):m===digger?earth.verb():m===runner?'Jump':m.verb();
function operate(m=driver){
 if(actionLock>0)return;
 if(m===garage){if(m.loaded)dropChain();else hitchNearest()}
 else if(m===packer){
  if(progress[1]||m.stage)return;
  if(dist(bin.position,worldPt(m.tip))>2){running=false;return notify('Back the truck up to the bin')}
  m.stage=.01;api.sound('chain',m.root.position,.65)
 }else if(m===digger)earth.operate();else if(m===runner)takeOff();else m.operate(api);
 actionLock=.28
}
const cartPaths=[[[-2,10.5],[-7,9.5],[-14,9.4],[-21.8,9.1]],[],[[6.27,-21.74]]];
function guidance(m,dt){
 if(m.i===1){if(progress[1])running=false;else if(!m.stage)operate(m);return [0,0]}
 if(m===garage&&route===5){if(garage.z>=14||abs(garage.x+22)>8){running=false;return [0,0]}return [3.5,.9]}
 if(m.i===2)return [0,0];
 if(!m.loaded){
  operate(m);m.wait=1;return [0,0]
 }
 if(m.wait>0){m.wait-=dt;return [0,0]}
 let p=cartPaths[m.i][route];
 if(p){
  let dx=p[0]-m.x,dz=p[1]-m.z,d=length(dx,dz);
  if(d<(route===cartPaths[m.i].length-1?1.25:1.8)){route++;return [0,0]}
  let a=Math.atan2(dx,dz),delta=Math.atan2(sin(a-m.yaw),cos(a-m.yaw));
  if(m.i===2){m.yaw=mix(m.yaw,a,Math.min(1,dt*4));if(abs(delta)>.14)return [0,0]}
  return [Math.min(m.i===2?3.2:5.5,d*1.75+.4),clamp(delta*1.62,-1,1)]
 }
 if(abs(m.v)>.08)return [0,0];
 dropChain();running=false;notify('Load released · move the wrecker clear');return [0,0]
}
function eject(i,k){
 const o=tires[i];if(o.parent!==wreck)return;
 partOut(dead,o,24.5);scene.attach(o);o.userData.v=new V(2+streams.fx()*k,1.6+streams.fx()*k*.48,(i%2?1:-1)*k*.62);o.scale.set(1,1,1)
}
function support(m,dt){
 const f=vector(m.yaw,m.l*.31),s=vector(m.yaw+pi/2,m.w*.42),h=(v,a)=>earth.height(m.x+a*v.x,m.z+a*v.z);
 const front=h(f,1),back=h(f,-1);
 m.root.position.set(m.x,(front+back+2*earth.height(m.x,m.z))*.25,m.z);
 m.root.rotation.set(-Math.atan2(front-back,m.l*.62)+m.tilt+m.loadPitch,m.yaw,m.contactRoll+Math.atan2(h(s,1)-h(s,-1),m.w*.84)-m.steer*m.v*.003,'YXZ');
 m.tilt*=Math.exp(-dt*5);m.loadPitch*=Math.exp(-dt*6);
 m.pose(m.lift,m.curl,m.turn,m.travel,m.steer*.46,m.stick);
 if(abs(m.travel-(m.last||0))>.19){m.last=m.travel;for(let k of [-1,1])scar(m.x+s.x*k-f.x,m.z+s.z*k-f.z,m.i===2?.32:.18,'#291c1266')}
}
function collisions(m,dt){
 let max=0,corner=0,axle=1,rad=Math.min(1.17,m.w*.472);
 if(abs(m.v)+abs(m.side)>.05){
   const q=vector(m.yaw,(m.v<0?-1:1)*Math.max(0,m.l*.5-.56));
   fracture.hit(m.x+q.x,m.z+q.z,Math.max(.57,rad),velX(m),velZ(m),m.root.position.y+.63,m)
 }
 for(let l of [-1,0,1]){
  let p=vector(m.yaw,l*(m.l/2-rad)),x=m.x+p.x,z=m.z+p.z;
  const push=(xx,zz,r)=>{
   let dx=x-xx,dz=z-zz;if(abs(dx)>r+rad||abs(dz)>r+rad)return;
   let d=length(dx,dz)||.001,depth=r+rad-d;
   if(depth<=0)return;
   let force=-((m.v*sin(m.yaw)+(m.side||0)*cos(m.yaw))*dx+(m.v*cos(m.yaw)-(m.side||0)*sin(m.yaw))*dz)/d;
   if(force>max){max=force;corner=dz*sin(m.yaw)-dx*cos(m.yaw);axle=l}
   m.x+=depth*dx/d;m.z+=depth*dz/d;max=Math.max(max,-m.v*(dx*sin(m.yaw)+dz*cos(m.yaw))/d)
  };
  for(let o of obstacles)push(o.x,o.z,o.r);
  if(!packer.stage)push(bin.position.x,bin.position.z,.93);for(let i=-1;i<=1;i++)push(10,-22+i*1.68,1.24);
  for(let o of loose){
   let a=o.root.position,dx=a.x-x,dz=a.z-z,d=length(dx,dz);
   if(d<1.2+o.r&&d>.001){let f=1.2+o.r-d;a.x+=dx/d*f;a.z+=dz/d*f;let k=Math.min(12,abs(m.v)*.86+.37);o.vx=dx/d*k;o.vz=dz/d*k;o.vy=Math.max(o.vy,k*.36)}
  }
 }
 if(max>1.25){
  if(max>3.2){impact=clamp(max/10);strikes++;api.sound('impact',m.root.position,impact);strike('collision',max*m.mass);toss(m.root.position.clone().add(vector(m.yaw,Math.sign(m.v)*m.l*.38)).add(new V(0,.45,0)),24,max*.51);
   deformBody(m,(cos(m.yaw)*corner*m.w+sin(m.yaw)*axle*m.l)*.49,(-sin(m.yaw)*corner*m.w+cos(m.yaw)*axle*m.l)*.49,max);
   m.side*=-.21;m.angular*=-.22
  }m.v*=-.21
 }
 m.x=clamp(m.x,-112,112);m.z=clamp(m.z,-270,92)
}
function simulate(dt){
 const m=driver;clock+=dt;impact*=Math.exp(-dt*6);actionLock=Math.max(0,actionLock-dt);
 digger.armMode=driver===digger&&!foot&&!animal()&&!watch&&(digMode||running);
 let [throttle,steer,brake]=pedal(m);
 if(digger.armMode||m.spades||m.pressed>.74){throttle=steer=0;brake=true}
 if(m.i<3&&!foot&&!watch&&!animal())steer=clamp(steer+m.pull,-1,1);
 if(activeTake)[throttle,steer,brake]=takeControls(dt,throttle,steer,brake);

 if(foot){walkStep(dt,throttle,steer);steer=0;throttle=0}
 if(api.donkey?.ridden){api.donkey.ride(throttle,steer,keys.shift||touchBrake);throttle=steer=0}
 if(earth.control(dt,digger.armMode?keys:{},running&&m===digger)&&m===digger)running=false;
 wheelStep(dt);
 if(m.i>=3){
   trackRunner(m,dt,throttle,steer,brake||!!foot||!!watch||!!api.donkey?.ridden)
 }else{
 let target=throttle*(m.i===2?3.6:throttle<0?6:m.loaded?10:keys.shift?23:16);
 if(running)[target,steer]=guidance(m,dt);
 if(m.stage||brake)target=0;
 let accel=(!target||target*m.v<0)?13:6;
 m.steer=approach(m.steer,steer,dt*4.5);
 m.v=approach(m.v,target,dt*accel);
 // Steer about the tandem midpoint, not the centre of the tow body.
 const oldHeading=m.yaw;
 if(m.i===2)m.yaw+=m.steer*dt*1.15;else {
  const pivot=(1.28+2.47)/2;
  m.yaw+=Math.tan(.555*m.steer)*m.v*dt/(2.27+pivot);
  m.x+=pivot*(sin(m.yaw)-sin(oldHeading));
  m.z+=pivot*(cos(m.yaw)-cos(oldHeading))
 }
 m.side*=Math.exp(-dt*5);m.angular*=Math.exp(-dt*3.8);m.yaw+=m.angular*dt;
 m.travel+=m.v*dt;m.x+=velX(m)*dt;m.z+=velZ(m)*dt;
 if(abs(m.v)>.001||abs(m.side)>.01)collisions(m,dt);
 }
 coast(dead,dt);
 for(let car of machines){
  if(car.baled)continue;
  if(car!==driver)coast(car,dt);if(car.i>3)car.work(dt,api);
  if(car===garage)car.lift=approach(car.lift,car.loaded?.51:0,dt*.72);
  if(car===packer&&car.stage){
   car.stage+=dt;let t=car.stage;car.lift=sm(.3,2.5,t)-sm(3.55,5.54,t);car.curl=sm(0,.57,t)-sm(5.54,6,t)
  }
  if(car.i<3)support(car,dt)
 }
 earth.step(dt,machines);
 grabStep(dt);fracture.step(dt);graphStep(dt);solveChain(dt);pressTick(dt);
 if(!dead.baled){const h=earth.height(dead.x,dead.z);
 wreck.position.set(dead.x,h+sm(3.6,2.5,abs(dead.x+29))*sm(2.1,1.6,abs(dead.z-9))*.14,dead.z);
 wreck.rotation.set(dead.tilt,dead.yaw,dead.contactRoll,'YXZ');dead.tilt*=Math.exp(-5*dt);
 for(const o of tires)if(o.parent===wreck&&chain.target!==dead)o.rotation.x+=dead.v*dt/.41;}
 if(packer.stage){
  let t=packer.stage,u=sm(1.22,2.44,t)-sm(3.52,4.57,t);
  const c=worldPt(packer.tip);bin.quaternion.copy(packer.root.quaternion);bin.rotateX(2.39*u);
  bin.position.copy(c).sub(new V(0,.86,0).applyQuaternion(bin.quaternion));
  binLid.rotation.x=-1.86*u;
  if(t>2.23&&load.visible){load.visible=false;toss(c,55,2.2,0x646047);api.sound('impact',c,.5)}
  if(t>=6){packer.stage=0;progress[1]=1;notify('Bin emptied and returned.')}
 }

 for(let p of loose){let a=p.root.position;a.x+=p.vx*dt;a.z+=p.vz*dt;a.y+=p.vy*dt;p.vy-=9.81*dt;let y=ground(a.x,a.z);
 if(a.y<y){a.y=y;p.vy=Math.max(0,-p.vy*.27);p.vx*=.93;p.vz*=.93}p.root.rotation.y+=dt*p.vx*.75}
 for(let o of tires)if(o.parent===scene){if(o.userData._stepTick===ticks)continue;o.userData._stepTick=ticks;let v=o.userData.v;v.y-=dt*9.81;o.position.addScaledVector(v,dt);let h=ground(o.position.x,o.position.z)+.4;
 if(o.position.y<h){o.position.y=h;v.y=-v.y*.41;v.x*=.969;v.z*=.969}o.rotateX(dt*length(v.x,v.z)/.4);scar(o.position.x,o.position.z,.13,'#37281916')}
 dustStep(dt)
}

// Centre velocities in m/s, intrinsic yaw rate about Y, angular inertia in kg m².
// The 240 Hz wheel solver owns pitch, roll and heave between contact impulses.
const dead={i:-1,root:wreck,w:1.99,l:4.85,name:'wreck',label:'Stranded pickup'};
const bodies=[...machines,dead],masses=[6280,11150,8170,2020,2580,2850,3220,7500,540,1770];
function initializeBody(m){
 let n=m.i<0?9:m.i;
 Object.assign(m,{mass:masses[n],I:masses[n]*(m.w*m.w+m.l*m.l)/12,hardness:.91+streams.strength()*.19,
  pull:0,rub:0,lastJ:0,live:false,pressed:0,loadPitch:0,contactRoll:0,previousX:m.x,previousZ:m.z,spades:false,tension:0});
 m.cage?.reset();
}
const velX=m=>sin(m.yaw)*m.v+cos(m.yaw)*m.side,velZ=m=>cos(m.yaw)*m.v-sin(m.yaw)*m.side;
function massInv(m){return m.spades||m.armMode?0:1/m.mass}
function impart(m,Jx,Jz,dx,dz){
 const i=massInv(m);if(!i)return;
 m.v+=i*(Jx*sin(m.yaw)+Jz*cos(m.yaw));m.side+=i*(Jx*cos(m.yaw)-Jz*sin(m.yaw));
 m.angular+=(dz*Jx-dx*Jz)/m.I;m.live=true;
 const jx=i*(cos(m.yaw)*Jx-sin(m.yaw)*Jz),jz=i*(sin(m.yaw)*Jx+cos(m.yaw)*Jz);
 m.bankVel+=clamp(-jx*.23,-2.8,2.8);m.noseVel+=clamp(jz*.16,-1.9,1.9);
 m.tilt+=clamp(jz*.012,-.13,.13);m.contactRoll+=clamp(-.012*jx,-.13,.13)
}
function deformBody(m,x,z,speed){
 const u=clamp(x*cos(m.yaw)-z*sin(m.yaw),-m.w*.5,m.w*.5),v=clamp(x*sin(m.yaw)+z*cos(m.yaw),-m.l*.5,m.l*.5);
 const d=speed/m.hardness;
 if(m.i<3)m.cage?.hit(u,.7,v,d);
 if(v>m.l*.12){m.pull=clamp(m.pull+Math.sign(u)*d*.006,-.28,.28);m.rub=clamp(m.rub+d*.016,0,.78)}
 if(m.i>=3&&m.hitCD<=0){impactRunner(m,d,u,v/(m.l*.5));m.hitCD=.21}
 if(m.i<0&&d>12)eject((u>0?1:0)+(v<0?2:0),d*.57);
 m.wear=clamp(m.wear+(d/25)**2);
}
function supportLength(m,x,z){
 return abs(x*sin(m.yaw)+z*cos(m.yaw))*m.l*.5+abs(x*cos(m.yaw)-z*sin(m.yaw))*m.w*.5
}
function sat(a,b,dt){
 if(a.baled||b.baled)return;
 const x=b.x-a.x,z=b.z-a.z;
 if(abs(x)+abs(z)>(a.l+b.l)*.92+.26||abs(a.root.position.y-b.root.position.y)>2.1)return;
 const ux=velX(b)-velX(a),uz=velZ(b)-velZ(a);
 let enter=0,leave=dt,best=Infinity,nx=0,nz=0;
 for(const t of [a.yaw,a.yaw+pi/2,b.yaw,b.yaw+pi/2]){
  let p=sin(t),q=cos(t),r=supportLength(a,p,q)+supportLength(b,p,q),end=x*p+z*q,drift=ux*p+uz*q,start=end-dt*drift;
  if(abs(drift)<1e-7){if(abs(start)>r)return}
  else{const i=(-r-start)/drift,j=(r-start)/drift;enter=Math.max(enter,Math.min(i,j));leave=Math.min(leave,Math.max(i,j));if(enter>leave)return}
  if(r-abs(end)<best){best=r-abs(end);nx=p*Math.sign(end||1);nz=q*Math.sign(end||1)}
 }
 let ia=massInv(a),ib=massInv(b);if(ia+ib===0)return;
 const correction=Math.max(0,best-.002)*.78/(ia+ib);
 a.x-=nx*correction*ia;a.z-=nz*correction*ia;b.x+=nx*correction*ib;b.z+=nz*correction*ib;
 // Patch centroid from overlap along common tangent.
 const la=supportLength(a,nz,-nx),lb=supportLength(b,nz,-nx),l=x*nz-z*nx;
 const r=.5*(Math.max(-la,l-lb)+Math.min(la,l+lb)),d=supportLength(a,nx,nz)-best*.5;
 const ax=nx*d+nz*r,az=nz*d-nx*r,bx=ax-x,bz=az-z;
 const vx=ux+b.angular*bz-a.angular*az,vz=uz-b.angular*bx+a.angular*ax,rel=vx*nx+vz*nz;
 if(rel>=0)return;
 const normalMass=ia+ib+(ia?(az*nx-ax*nz)**2/a.I:0)+(ib?(bz*nx-bx*nz)**2/b.I:0);
 const j=-(rel<-1?1.13:1)*rel/normalMass;
 // Evaluate friction *after* compression. Cross coupling matters at an off-centre corner.
 const ta=az*nz+ax*nx,tb=bz*nz+bx*nx;
 const tangentMass=ia+ib+(ia?ta*ta/a.I:0)+(ib?tb*tb/b.I:0);
 const cross=(ia?ta*(az*nx-ax*nz)/a.I:0)+(ib?tb*(bz*nx-bx*nz)/b.I:0);
 const jt=clamp(-(vx*nz-vz*nx+j*cross)/tangentMass,-.37*j,.37*j);
 let fx=nx*j+nz*jt,fz=nz*j-nx*jt;
 impart(a,-fx,-fz,ax,az);impart(b,fx,fz,bx,bz);
 if(-rel>2.35&&j>920){
  a.lastJ=b.lastJ=j;impact=clamp(j/21000);strikes++;
  let p=new V(a.x+ax,earth.height(a.x+ax,a.z+az)+.77,a.z+az);
  deformBody(a,ax,az,-rel*1.93*b.mass/(a.mass+b.mass));
  deformBody(b,bx,bz,-rel*1.93*a.mass/(a.mass+b.mass));
  toss(p,27,Math.min(11,-rel*.54),0x969090);api.sound('impact',p,impact);
  if(-rel>10)toss(p,35,9,0xb2d1c9);
  strike('contact',j)
 }
}
function coast(m,dt){
 if(m.baled)return;
 if(!m.live&&!m.tumbling&&!m.air&&abs(m.v)+abs(m.side)+abs(m.angular)<1e-5)return;
 let w=earth.surface(m.x,m.z)==='wet'?.28:1;
 const attached=chain.target===m;
 m.v=approach(m.v,0,dt*(attached?.74:6.7)*w);
 m.side=approach(m.side,0,dt*(attached?.24:3)*w)*Math.exp(-dt*(attached?.55:4)*w);
 if(m.spades||m.armMode)m.v=m.side=m.angular=0;
 let x=velX(m),z=velZ(m);
 m.x+=x*dt;m.z+=z*dt;m.travel+=m.v*dt;
 m.angular=approach(m.angular,0,dt*(attached?.055:.53))*Math.exp(-dt*(attached?.35:1.15));
 m.yaw+=dt*m.angular;
 m.v=x*sin(m.yaw)+z*cos(m.yaw);m.side=x*cos(m.yaw)-z*sin(m.yaw);
 if(abs(x)+abs(z)>.019)collisions(m,dt);
 if(m.i>=3)supportRide(m,dt,0,0,0);
 if(abs(m.v)+abs(m.side)+abs(m.angular)<.00001)m.live=false
}
function graphStep(dt){
 for(let i=0;i<bodies.length;i++){
  const m=bodies[i];if(m.baled){m.cage?.step(dt);continue}
  m.contactRoll*=Math.exp(-dt*5);
  if(m.cage)m.cage.step(dt);
  for(let j=i+1;j<bodies.length;j++)sat(m,bodies[j],dt)
 }
}

// Ten steel spans. A taut massless strand has the same multiplier at every link,
// so its 10 in-series XPBD equations reduce to one endpoint solve. Bent spans
// retain Verlet momentum and resolve gravity, ground and length independently.
const cableNodes=Array.from({length:11},()=>new V()),previousNodes=cableNodes.map(v=>v.clone());
const ropeView=new T.Line(new T.BufferGeometry().setFromPoints(cableNodes),new T.LineBasicMaterial({color:0x26221c}));
ropeView.frustumCulled=false;ropeView.visible=false;scene.add(ropeView);
const chain={target:null,base:null,end:1,span:1,tension:0,strain:0,linkError:0,peak:0,limit:154,spool:0,rate:0,
  brakeTravel:0,slack:0,broken:false,steer:0,slip:0};
const drawLinks=(()=>{
 const steel=new T.InstancedMesh(new T.TorusGeometry(.031,.009,5,10),new T.MeshStandardMaterial({roughness:.48,metalness:.54}),440);
 steel.frustumCulled=false;steel.count=0;ropeView.add(steel);
 const obj=new T.Object3D(),axis=new V(1,0,0),dir=new V(),color=new T.Color();
 for(let i=0;i<440;i++)steel.setColorAt(i,color.setHex(i%13===0?0xbb7518:i%2?0x4a4140:0x797873));
 return ()=>{
  const n=clamp(Math.round(chain.span/.89),1,44);
  for(let i=0;i<10;i++){
   let x=cableNodes[i],y=cableNodes[i+1];dir.subVectors(y,x);let d=dir.length()/n;
   obj.scale.set(d/.05,Math.min(1,d/.066),1);
   obj.quaternion.setFromUnitVectors(axis,dir.normalize());
   for(let j=0;j<n;j++){
    obj.position.lerpVectors(x,y,(j+.5)/n);
    if(j||(i*n)%2)obj.rotateX(pi/2);
    obj.updateMatrix();steel.setMatrixAt(i*n+j,obj.matrix)
   }
  }
  steel.count=n*10;steel.instanceMatrix.needsUpdate=true
 }
})();
function dropChain(){
 if(chain.base)chain.base.tension=0;
 if(chain.target===dead)for(const wheel of tires)if(wheel.parent===wreck)wheel.rotation.y=0;
 chain.base=chain.target=null;chain.spool=chain.rate=chain.tension=chain.steer=chain.slip=0;
 garage.loaded=false;ropeView.visible=false
}
function eye(m,e){
 if(m.p&&m.v?.isVector3)return m.p.clone();
 let v=vector(m.yaw,e*(m.l*.5-.04));
 v.x+=m.x;v.z+=m.z;v.y=earth.height(m.x,m.z)+.59;return v
}
function anchor(){
 if(!chain.base)return new V(-32.15,ground(-29,9)+.68,9);
 // The collision graph can already have displaced the chassis since support().
 const m=chain.base,a=worldPt(m.tip);
 a.x+=m.x-m.root.position.x;a.z+=m.z-m.root.position.z;
 return a
}
function attach(target,base=garage,end=1,slack=.12){
 if(!target||target===base||target.held)return false;
 dropChain();chain.base=base;chain.end=end;chain.target=target;
 const a=anchor(),b=eye(target,end),dist=a.distanceTo(b);
 if(dist>38){dropChain();return false}
 garage.loaded=!!base;
 Object.assign(chain,{span:clamp(dist+slack,.85,38),strain:0,linkError:0,peak:0,broken:false,brakeTravel:0});
 for(let i=0;i<=10;i++){
  const p=cableNodes[i],t=i/10;p.lerpVectors(a,b,t);
  // The sideways seed lets the loop fold even if both hooks coincide.
  p.y-=.14*sin(pi*t);p.x+=.06*sin(2*pi*t);previousNodes[i].copy(p)
 }
 ropeView.visible=true;target.live=true;settleLinks(a,b,0);return true
}
function hitchNearest(){
 let a=worldPt(garage.tip),best=6.5,found,side;
 for(const b of bodies)if(b!==garage&&!b.baled)for(const j of [-1,1]){
  let d=a.distanceTo(eye(b,j));if(d<best){best=d;found=b;side=j}
 }
 const loose=fracture.nearest(a.x,a.z,best);
 if(loose&&!loose.held&&a.distanceTo(loose.p)<best){found=loose;side=1;best=a.distanceTo(loose.p)}
 for(const log of api.towLogs||[]){
  const d=a.distanceTo(log.p);
  if(!log.held&&d<best){found=log;side=1;best=d}
 }
 if(found&&attach(found,garage,side)){api.sound('chain',a,.85);notify('Hooked · '+(found.label||found.kind||'debris'))}
 else{running=false;notify('Bring the hook within 6 m of a bumper or loose scrap')}
}
// No scripted orientation. The trailing axle opposes lateral slip up to the
// tyre friction limit, while free casters on the lead axle follow local velocity.
function trackTow(m,dt){
 if(m.air||!massInv(m))return;
 let axle=-chain.end*m.l*.316,grip=earth.surface(m.x,m.z)==='wet'?.26:.79;
 let contact=1;
 if(m===dead){
  contact=0;
  for(let w of tires)if(w.parent===wreck&&w.position.z*axle>0)contact+=.5
 }else if(m.wheels&&m.axles){
  contact=0;
  for(let i=0;i<4;i++)if(!m.wheels[i].detached&&m.axles[i][1]*axle>0)contact+=.5
 }
 const u=m.side+axle*m.angular,w=1/m.mass+axle*axle/m.I;
 const limit=m.mass*9.81*grip*contact*.55*dt,j=clamp(-u/w,-limit,limit);
 m.side+=j/m.mass;m.angular+=axle*j/m.I;
 chain.slip=abs(m.side+axle*m.angular);
 const lead=(m.side-axle*m.angular)*chain.end;
 chain.steer=approach(chain.steer,clamp(Math.atan2(lead,abs(m.v)+.25),-.61,.61),dt*4.7);
 if(m===dead){
  for(const tire of tires)if(tire.parent===wreck){
   const x=tire.position.x,z=tire.position.z,v=m.v-m.angular*x,u=m.side+m.angular*z;
   const angle=z*axle<0?clamp(Math.atan2(chain.steer*abs(m.v),abs(v)+.05),-.62,.62):0;
   tire.rotation.set(tire.rotation.x+(v*cos(angle)+u*sin(angle))*dt/.41,angle,0,'YXZ')
  }
 }else if(m!==driver&&m.i!==2)m.steer=chain.steer/.62
}
// The woodland renderer owns the falling tree pivot. Once grounded, its cut
// end can be dragged like a skid, subject to Coulomb friction and gravity.
function skidLogs(dt){
 for(const o of api.towLogs||[]){
  const p=o.p,v=o.v;
  if(o.held||!p||!v||(!v.lengthSq()&&chain.target!==o))continue;
  const h=earth.height(p.x,p.z);
  if(o.clearance==null)o.clearance=o.r||Math.max(.08,p.y-h);
  v.y-=dt*9.81;p.addScaledVector(v,dt);
  const floor=earth.height(p.x,p.z)+o.clearance;
  if(p.y<=floor){
   p.y=floor;v.y=Math.max(0,v.y);
   const speed=Math.hypot(v.x,v.z),drag=earth.surface(p.x,p.z)==='wet'?2.1:4.8;
   const damp=Math.max(0,1-dt*drag/(speed||1));
   v.x*=damp;v.z*=damp
  }
 }
}
function solveChain(dt){
 if(dt>0&&api.towLogs?.length)skidLogs(dt);
 const m=chain.target;if(!m||dt<=0)return;
 const debris=!!(m.p&&m.v?.isVector3);
 if(debris&&m.held){dropChain();return}
 const base=chain.base,a=anchor(),b=eye(m,chain.end),dist=a.distanceTo(b)||.00001;
 const dir=b.clone().sub(a).multiplyScalar(1/dist);
 const az=base?a.z-base.z:0,ax=base?a.x-base.x:0,bx=debris?0:b.x-m.x,bz=debris?0:b.z-m.z;
 const ar=az*dir.x-ax*dir.z,br=bz*dir.x-bx*dir.z;
 // Fracture masses are relative density weights, approximately 80 kg per
 // unit for an 8-corner box. A rig translates only in its contact plane.
 const im=debris?1/Math.max(1,m.mass*80):massInv(m),ib=base?massInv(base):0;
 const planar=dir.x*dir.x+dir.z*dir.z;
 const w=(debris?im:im*planar)+ib*planar+(ib?ar*ar/base.I:0)+(!debris&&im?br*br/m.I:0);
 const alpha=1/(4e7*dt*dt),compliance=(w+alpha)*dt*dt*1000;
 // Limit acceleration of the drum. A pressure relief valve stalls the
 // hydraulic motor against a fixed pull. Paying out never pushes the load.
 const command=clamp(chain.spool,-1,1)*(base?1.55:3.6);
 chain.rate=command?approach(chain.rate,command,dt*(base?4.2:6)):0;
 let change=chain.rate*dt;
 if(change<0)change=Math.max(change,Math.min(0,dist-chain.span+(chain.tension-85)*compliance));
 chain.span=clamp(chain.span+change,.65,38);
 // The band brake can give 32 cm under a snatch, at finite speed. Once
 // exhausted, a load above the stamped breaking force parts the line.
 const give=clamp(dist-chain.span-87*compliance,0,Math.min(3.85*dt,.32-chain.brakeTravel,38-chain.span));
 chain.span+=give;chain.brakeTravel+=give;
 const tension=Math.max(0,dist-chain.span)/compliance,lambda=tension*1000*dt*dt;
 chain.tension=tension;chain.peak=Math.max(tension,chain.peak);
 if(base)base.tension=tension;
 if(tension>chain.limit){
  chain.broken=true;api.sound('crack',a,1);dropChain();running=false;notify('Cable parted');return
 }
 let da=0;
 if(lambda>0){
  const j=lambda/dt;
  if(debris){
   m.asleep=false;m.age=m.stop=0;
   m.v.addScaledVector(dir,-j*im);m.p.addScaledVector(dir,-lambda*im)
  }else if(im){
   impart(m,-j*dir.x,-j*dir.z,bx,bz);
   m.x-=im*lambda*dir.x;m.z-=im*lambda*dir.z;m.yaw-=lambda*br/m.I
  }
  if(base&&ib){
   impart(base,j*dir.x,j*dir.z,ax,az);
   base.x+=ib*lambda*dir.x;base.z+=ib*lambda*dir.z;
   da=lambda*ar/base.I;base.yaw+=da;base.loadPitch=-clamp(tension*.0018,0,.235)
  }
 }
 if(!debris)trackTow(m,dt);
 if(base){
  a.x=base.x+ax*cos(da)+az*sin(da);a.z=base.z+az*cos(da)-ax*sin(da)
 }
 settleLinks(a,eye(m,chain.end),dt)
}
function settleLinks(a,b,dt){
 const l=chain.span/10;
 cableNodes[0].copy(a);cableNodes[10].copy(b);
 chain.slack=Math.max(0,chain.span-a.distanceTo(b));
 // Near full extension the serial Jacobian becomes singular. Use equal
 // chords of the hanging arc as a preconditioner for the nearly straight
 // spans, solving sin(5θ) / (10 sin(θ/2)) = endpoint distance / drum length.
 const chord=a.distanceTo(b);
 if(chain.slack<=.037*chain.span){
  let theta=0;
  if(chain.slack>.000001){
   let lo=0,hi=.2;
   for(let i=0;i<19;i++){
    const d=(lo+hi)*.5;
    if(sin(5*d)>10*sin(.5*d)*(chord/chain.span))lo=d;else hi=d
   }
   theta=(lo+hi)*.5
  }
  const u=new V().subVectors(b,a).normalize(),normal=u.clone().multiplyScalar(u.y);
  normal.y-=1;
  if(normal.lengthSq()<1e-8)normal.set(1,0,0);
  normal.normalize();
  let x=0,y=0,len=theta?l:chord/10;
  for(let i=1;i<10;i++){
   const p=cableNodes[i],angle=(5.5-i)*theta;
   x+=len*cos(angle);y+=len*sin(angle);
   previousNodes[i].copy(p);p.copy(a).addScaledVector(u,x).addScaledVector(normal,y)
  }
 }else{
  for(let i=1;i<10;i++){
   const p=cableNodes[i],o=previousNodes[i],x=p.x,y=p.y,z=p.z;
   p.x+=(x-o.x)*.977;p.z+=(z-o.z)*.977;p.y+=(y-o.y)*.977-9.81*dt*dt;
   o.set(x,y,z);
   p.y=Math.max(p.y,earth.height(p.x,p.z)+.032)
  }
  for(let j=0;j<(dt?34:96);j++){
   let worst=0;
   for(let h=0;h<10;h++){
    const i=j%2?h:9-h,x=cableNodes[i],y=cableNodes[i+1],dx=x.x-y.x,dy=x.y-y.y,dz=x.z-y.z;
    const d=Math.sqrt(dx*dx+dy*dy+dz*dz)||.00001,c=(d-l)/d/(i===0||i===9?1:2);
    worst=Math.max(worst,abs(d-l));
    if(i){x.x-=dx*c;x.y-=dy*c;x.z-=dz*c}
    if(i<9){y.x+=dx*c;y.y+=dy*c;y.z+=dz*c}
   }
   if(worst<l*.00035)break
  }
  if(!dt)for(let i=1;i<10;i++)previousNodes[i].copy(cableNodes[i])
 }
 let sum=0,worst=0;const q=ropeView.geometry.attributes.position;
 for(let i=0;i<=10;i++){
  const u=cableNodes[i];q.setXYZ(i,u.x,u.y,u.z);
  if(i){const d=u.distanceTo(cableNodes[i-1]);sum+=d;worst=Math.max(worst,abs(d/l-1))}
 }
 q.needsUpdate=true;chain.strain=abs(sum/chain.span-1);chain.linkError=worst;drawLinks()
}
const baler={phase:'idle',force:0,stroke:0,count:0,who:null};
function engagePress(command='start'){
 const w=baler,cmd=typeof command==='string'?command.toLowerCase():'start';
 if(cmd==='hold'||cmd==='stop'){
   if(w.phase==='idle')return false;
   if(w.phase==='fall'||w.phase==='return')w.resume=w.phase;
   w.phase=cmd;if(cmd==='stop')w.force=0;return true
 }
 if(cmd==='retract'){
   if(w.phase==='idle')return false;
   w.phase='return';w.force=0;return true
 }
 if(!['start','restart','press'].includes(cmd))return false;
 if(w.phase==='hold'||w.phase==='stop'){
   w.phase=w.resume||'return';return true
 }
 if(w.phase!=='idle')return false;
 const rig=bodies.find(o=>!o.baled&&abs(o.z-9)<1.42&&abs(o.x+29)<2.7&&o.pressed<=.985&&
   o.root.position.y<ground(-29,9)+1.94);
 const body=rig||fracture.nearest(-29,9,2.35,true);
 if(!body){notify('Move scrap under the platen');return false}
 w.who=body;w.phase='fall';w.stroke=w.force=0;w.bale=null;w.resume=null;crush=1;return true
}
function pressTick(dt){
 const w=baler,b=w.who;if(w.phase==='idle'||w.phase==='hold'||w.phase==='stop')return;
 const rig=!!b.root&&b.mass&&b.I;
 const x=rig?b.x:b.p.x,z=rig?b.z:b.p.z;
 if(w.phase==='fall'){
  if(b.held||b.baled||abs(z-9)>2||abs(x+29)>3.3){w.phase='return';w.force=0;return}
  const height=rig?(b.i<0?1.8:b.i<=2?2.78:1.93):Math.max(.45,b.radius*1.85);
  const at=crusher.position.y-.15,top=height*(1-.76*(b.pressed||0));
  const demand=clamp((top-at)*2450,0,1050);w.force=demand;
  const speed=.88*(1-.93*demand/1100);
  crusher.position.y=Math.max(.2,crusher.position.y-speed*dt);
  if(demand>28){
   if(!w.stroke){strike('press',demand*100);api.sound('impact',new V(x,ground(x,z)+1,z),1);toss(new V(x,ground(x,z)+1,z),35,5)}
   w.stroke++;
   b.pressed=clamp((b.pressed||0)+(demand-28)*dt/320);
   if(rig){
    b.cage?.compress(b.pressed);
    if(b===dead){
      tires.forEach((o,i)=>{if(o.parent===wreck&&b.pressed>strengths[i])eject(i,4.8)})
    }
   }else fracture.crush(b,b.pressed);
  }
  if(w.stroke&&((b.pressed||0)>.985||crusher.position.y<=.201)){
   progress[0]=1;crushed=true;w.count++;w.phase='return';
   if(rig){
     if(chain.target===b)dropChain();
     if(b===dead)for(let i=0;i<tires.length;i++)eject(i,3.1);
     if(driver===b){driver=machines.find(m=>!m.baled&&m!==b)||b;running=false}
     w.bale=fracture.salvage(b);b.live=false
   }
   else {w.bale=b;b.massKg=b.mass*80;b.compacted=true;fracture.drop(b,3,.2,0)}
   notify('Bale released')
  }
 }else{
  w.force=0;crusher.position.y=Math.min(1.93,crusher.position.y+dt*.82);
  if(crusher.position.y>=1.93){w.phase='idle';w.stroke=0;crush=0;running=false;w.who=null}
 }
}
const glove={thing:null,v:new V(),previous:new V(),armed:true};
function grabStep(dt){
 const p=worldPt(digger.tip),g=glove;
 const u=p.clone().sub(g.previous).multiplyScalar(1/dt).clampLength(0,16);
 g.v.lerp(u,.25);g.previous.copy(p);
 if((digger.armMode||abs(digger.v)>.01)&&length(u.x,u.z)+abs(u.y)>.015)fracture.hit(p.x,p.z,.48,u.x,u.z,p.y,digger);
 if(!g.thing&&digger.curl>.65&&g.armed&&earth.volume<.02){
   let b=fracture.nearest(p.x,p.z,1.1);
   if(b&&p.distanceTo(b.p)<1.04+b.radius){g.thing=b;g.armed=false;api.sound('chain',p,.55)}
 }
 if(g.thing){
   if(digger.curl<.38){fracture.drop(g.thing,g.v.x,g.v.y,g.v.z);g.thing=null}
   else fracture.move(g.thing,p.x,p.y+.28,p.z)
 }
 if(digger.curl<.38)g.armed=true
}

let noteEnd=-1,audio=null,sound=false,radio=false;
function notify(msg){$('note').textContent=msg;noteEnd=clock+2.8}
function signal(kind,p,power=1){
 if(!p)return;
 if(['impact','horn','crack','tree','shot','lid'].includes(kind)){
  api.waves.push({kind,x:p.x,z:p.z,t:clock,power});
  if(api.waves.length>32)api.waves.shift();
  if(kind==='lid'&&activeTake?.n===7)strike('lid',7100);
  if((kind==='crack'||kind==='tree')&&activeTake?.n!==10)strike('fracture',power*9000)
 }
 if(!seeking&&api.tape)api.tape.push([kind,p.toArray(),power]);if(!seeking&&sound&&!still)audio.field.event(kind,p,power)
}
let loadingField=false,requestedAudio=null;
function toggleSound(){
 if(!makeFieldAudio.samples){
  if(loadingField)return;
  loadingField=true;
  requestedAudio??=new (window.AudioContext||window.webkitAudioContext)();
  requestedAudio.resume().catch(()=>{});
  const node=document.createElement('script');node.src='./foley.js';
  $('mute').textContent='…';
  node.onload=()=>{loadingField=false;$('mute').textContent='Foley';if(makeFieldAudio.samples)toggleSound()};
  node.onerror=()=>{loadingField=false;$('mute').textContent='Retry'};
  document.head.appendChild(node);return
 }
 if(!audio){
  const ctx=requestedAudio||new (window.AudioContext||window.webkitAudioContext)(),mix=ctx.createGain();mix.connect(ctx.destination);
  audio={ctx,mix,field:makeFieldAudio({ctx,mix,scene,api})};audio.field.ready.then(a=>{if(a.length)notify(a.length+' missing recordings')})
 }
 sound=!sound;audio.ctx.resume();audio.mix.gain.setTargetAtTime(sound?.78:0,audio.ctx.currentTime,.04);
 $('mute').classList.toggle('lit',sound)
}
function updateSound(dt){if(sound)audio.field.update({camera,focus,driver,watch,earth,clock,foot,impact,rain:+earth.rain,running,still,radio,dt})}
function callDonkey(){api.donkey.bray();signal('bray',api.donkey.root.position)}
if(api.donkey)api.donkey.state.onStep=()=>signal('hoof',api.donkey.root.position,.65);
Object.assign(api,{stepTick:()=>ticks,partOut,massLedger,baler,press:engagePress,machines,deformBody,bin,binLid,toss,scar,earth,notify,soilHeight:earth.height,sound:signal});
const fracture=api.fracture=makeFracture(api),skyTick=makeSky(api),weather=window.makeWeather?.(api);
let activeTake=null,seeking=false,firstHit=null,ramp=0,ticks=0,highFrame=0,currentSeed=1,oldest=0;
const roll=new Array(600),slugs=['Mud winch','Cinderblocks','Mill arch','Pond breach','Salvage press','Crossing impact','Bin raid','Clay cut','Rail jump','Sunbreak'];
function strike(kind,j){
 if(scoring&&!activeTake)return;
 if(!firstHit||j>firstHit.j*2&&ticks-firstHit.tick<48){
  firstHit={kind,tick:ticks,j};ramp=.56
 }
}
function poseAt(m,x,z,a,v=0){
 Object.assign(m,{x,z,yaw:a,v,side:0,angular:0,live:true});
 place(m.root,x,z,a);m.alt=m.road=earth.height(x,z);
 if(m.i>=3)supportRide(m,1/240,0,0,0,true);else if(m.i>=0)support(m,1/240)
}
function begin(n,s=crypto.getRandomValues(new Uint32Array(1))[0]%2147483646+1,strengthSeed=s){
 reviewingManual=false;const reviewing=seeking;
 release();unride();activeTake=null;foot=watch=null;still=tour=running=false;clock=ticks=carry=ramp=boost=impact=0;firstHit=null;
 if(!reviewing){highFrame=oldest=0;roll.fill(null)}
 currentSeed=s;streams.seed(s,strengthSeed);reset();pick([0,3,2,3,0,3,3,2,3,3][n-1]);activeTake={n,s,strengthSeed};earth.rain=n===4||n===10;
 let delta=streams.init()-.5;
 switch(n){
 case 1:poseAt(garage,20,-42,-pi/2);poseAt(dead,33+delta,-42,-pi/2);garage.spades=true;attach(dead,garage,1,.62);chain.spool=0;break;
 case 2:poseAt(runner,-3,-29.94+delta*.44,-pi/2,13+delta*4);break;
 case 3:poseAt(digger,-30.4,-58.15,pi);digger.stick=.74;digger.lift=.71;digger.turn=-.84;digger.curl=.4;support(digger,1/240);glove.previous.copy(worldPt(digger.tip));break;
 case 4:poseAt(runner,47.5,-42,pi/2);watch=['Bank cut',46.7,-42,.14,-5.2,7.7,-3.85];break;
 case 5:poseAt(dead,-29,9,pi/2);watch=['Press',-29,9,.94,7.45,.34,.84];break;
 case 6:poseAt(garage,0,-94,pi/2);poseAt(runner,(streams.init()>.5?1:-1)*(1.53+delta*.96),-81,pi+delta*.139,10+streams.init()*24);break;
 case 7:api.heist=true;watch=api.animals.find(a=>a.name==='Heist')||api.animals.find(a=>a.name==='Raccoon');break;
 case 8:running=true;break;
 case 9:for(let i=0;i<6;i++)for(let x=-1;x<=1;x++)earth.deposit(x,-112-i,.25+i*.33);
 poseAt(runner,delta*.3,-90,pi,26+delta*4);break;
 case 10:api.angelRise=true;watch=api.animals.find(a=>a.name==='Angel');break;
 }
 resetOrbit();actors(1/240);sync()
}
function takeControls(dt,t,s,b){
 const n=activeTake.n;
 if(n===1&&ticks===Math.ceil(.38*240)&&chain.target===dead)chain.spool=-1;
 if(n===1&&chain.tension>12)strike('snatch',chain.tension*1000);if(n===1&&chain.span<1.8)chain.spool=0;
 if(n===2||n===6)return [firstHit?0:n===6?.31:1,0,!!firstHit&&clock>2.25];
 if(n===3){if(clock<.41)return [0,0,true];keys.q=clock<1.2;keys.r=clock<.95;keys.g=clock>.93&&clock<1.75;keys.c=clock>1.07&&clock<1.88;keys.t=clock>1.9&&clock<3}
 if(n===4&&ticks===144){activeTake.probe=earth.breach();signal('splash',runner.root.position);strike('breach',9000)}
 if(n===5&&ticks===148)engagePress();
 if(n===5&&baler.bale&&watch?.[0]==='Press'){
   watch=['Outfeed',-24.4,9,.57,4.64,1.23,-1.12];resetOrbit()
 }
 if(n===7&&ticks===1192){watch=api.animals.find(a=>a.name==='Crow');resetOrbit()}
 if(n===8&&earth.volume>.02)strike('bite',earth.loadKN*1000);if(n===9){if(runner.air&&runner.hang>.18)strike('launch',12000);return [runner.z>-119?1:0,0,runner.z< -121]}
 return [t,s,b]
}
function actors(dt){
 if(typeof trees==='function')trees(clock,dt);if(typeof wild==='function')wild(clock,dt,foot||driver);
 if(typeof mill==='function')mill(clock,dt);skyTick(clock,dt,foot||driver)
}
function tick(){
 simulate(1/240);storyTick();ticks++;ramp=Math.max(0,ramp-1/240);
 if(ticks%8===0){
  actors(1/30);
  if(!scoring&&!activeTake&&!seeking)recordFrame(ticks/8);
  if(activeTake&&!seeking){
   const i=ticks/8;
   roll[i%600]={frame:i,seed:currentSeed,rig:driver.i,x:driver.x,z:driver.z,yaw:driver.yaw,v:driver.v,J:driver.lastJ,force:earth.loadKN,kN:chain.tension};
   highFrame=Math.max(highFrame,i);oldest=Math.max(0,highFrame-599)
  }
 }
}
function seek(i){
 if(!activeTake)return manualSeek(i);
 const frame=clamp(Math.round(i),oldest,highFrame),entry=roll[frame%600];
 const dest=(entry&&entry.frame===frame?entry.frame:frame)*8;
 seeking=true;still=true;
 try{if(dest<ticks)begin(activeTake.n,currentSeed,activeTake.strengthSeed);
  while(ticks<dest)tick()
 }finally{seeking=false;still=true}
 resetOrbit();draw(0);sync()
}
function live(){reviewingManual=false;activeTake=null;firstHit=null;ramp=0;highFrame=oldest=0;running=false;api.heist=false;release()}

// Render a virtual, reflected camera through a near clip plane on the actual pond.
// The creek and shallow cuts retain their computed surface shading.
const reflected=new T.PerspectiveCamera(),waterTarget=new T.WebGLRenderTarget(352,352),
    projector=new T.Matrix4(),reflectAt={value:0},wetClock={value:0},ripples=scene.getObjectByName('Overland flow');
let mirrorWhen=-100;
ripples.material.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{sheetCamera:{value:projector},sheetPlate:{value:waterTarget.texture},reflectAt,wetClock});
 shader.vertexShader='varying vec3 bankPos;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nbankPos=position;');
 shader.fragmentShader='varying vec3 bankPos;uniform mat4 sheetCamera;uniform sampler2D sheetPlate;uniform float reflectAt,wetClock;\n'+shader.fragmentShader.replace('#include <output_fragment>',`
   vec4 sheetUV=sheetCamera*vec4(bankPos,1.);
   vec2 st=.5+.5*sheetUV.xy/max(.01,sheetUV.w);
   vec2 sway=.004*vec2(sin(bankPos.x*7.3+bankPos.z*13.2+wetClock*3.),cos(bankPos.z*9.9-bankPos.x*5.1-wetClock*2.4));
   vec3 ray=normalize(cameraPosition-bankPos);
   float fr=.058+.84*pow(1.-abs(ray.y),4.);
   float inside=smoothstep(.0,.08,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
   float gate=inside*reflectAt*(1.-smoothstep(.1,.62,abs(bankPos.y-3.05)));
   vec3 lit=mix(vec3(.63,.68,.76),texture2D(sheetPlate,st+sway).rgb,gate);
   outgoingLight=mix(outgoingLight,lit,fr+.11*gate);
   outgoingLight+=vec3(1.,.81,.58)*pow(max(0.,dot(normalize(vec3(-.41,.46,-.37)+ray),normalize(vec3(sway.x*21.,1.,sway.y*17.)))),126.);
   #include <output_fragment>`);
};
function reflectWater(){
 wetClock.value=clock;
 reflectAt.value=+(length(focus.x-35,focus.z+42)<20&&camera.position.y>waterY+.08);
 if(!reflectAt.value){mirrorWhen=-100;return}
 if(clock>=mirrorWhen&&clock-mirrorWhen<.065&&!orbiting&&!still)return;
 mirrorWhen=clock;
 reflected.copy(camera);reflected.position.y=2*waterY-camera.position.y;
 const look=focus.clone();look.y=2*waterY-look.y;
 reflected.up.set(0,-1,0);reflected.lookAt(look);reflected.updateMatrixWorld();
 const clip=new T.Plane(new V(0,1,0),-waterY-.012).applyMatrix4(reflected.matrixWorldInverse);
 const p=new T.Vector4(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
 const v=reflected.projectionMatrix.elements;
 const q=new T.Vector4((Math.sign(p.x)+v[8])/v[0],(Math.sign(p.y)+v[9])/v[5],-1,(1+v[10])/v[14]);
 p.multiplyScalar(2/p.dot(q));v[2]=p.x;v[6]=p.y;v[10]=p.z+1;v[14]=p.w;
 projector.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
 ripples.visible=false;renderer.shadowMap.autoUpdate=false;
 renderer.setRenderTarget(waterTarget);renderer.render(scene,reflected);
 renderer.shadowMap.autoUpdate=true;ripples.visible=true
}

let yaw=0,pitch=0,zoom=1,angle=0,watch=null,tour=false,tourStart=0,previous=-1,camPt=null,still=false,orbiting=false,slow=0,fast=0;
const sites=[
 ['The den',-13.4,44.7,1,2.99,.94,1.62],
 ['Garage fridge',15.15,5.3,1.05,-3.5,.8,.86],
 ['Camper',-16,-32,1.5,7,2.15,5.3],
 ['Hilltop trailer',9,-99,1.5,-8.9,2.57,5.1],
 ['Mill arch',-35,-63,2,1.65,2.3,14.1],
 ['Waterwheel',-22,-73,2.2,11,3.1,4],
 ['Railway',0,-123,4,14,6.1,24],
 ['Creek Salvage',-25,9,2.2,16,5.8,4.6],
 ['Pond',35,-42,.17,-10,4,9.1],
 ['Leaf trailer',-13,-43,1,6,3,4.3]];
const lenses=['Lens A','Low','High','Cab','Orbit'];
function gotoSpot(s){noteEnd=-1;unride();release();still=false;foot=null;watch=s;tour=false;resetOrbit();running=false;keys={};sync();closePanel()}
function resetOrbit(){yaw=pitch=0;zoom=1;camPt=null;railAnchor=null;railVelocity.setScalar(0)}
function pick(i){
 if(machines[i].baled)return notify("Compacted · reset the yard to restore");
 if(crush&&i!==0){notify('The press is running.');return}
 noteEnd=-1;unride();release();still=false;foot=null;driver=machines[i];digMode=i===2;angle=0;tour=running=false;watch=null;keys={};route=0;resetOrbit();closePanel();sync()
}
function autoStart(){
 if(running){running=false;sync();return}
 let m=driver;if(crush)return;still=false;if(m.i>=3)return takeOff(m);
 if(progress[m.i]===(m.i===2?3:1)||(!m.loaded&&reach(m,m.home[0],m.home[1])>1.1)){reset();notify('Fresh yard for the guided run.')}

 watch=null;tour=false;route=0;running=true;angle=0;resetOrbit();sync()
}
// Surface-local sight line. Rescue azimuths are screened against the last
// projected travel vector before choosing a side of the action axis.
let oldAxis=null,lastSight=null;
const coverRay=new T.Ray(),coverPoint=new V(),coverMatrix=new T.Matrix4();
const covers=[
 [binLid,new T.Box3(new V(-1.10,-.065,-.09),new V(1.10,.14,1.52))],
 [crusher,new T.Box3(new V(-3.23,-.04,-1.94),new V(3.23,.49,1.94))],
 [press,new T.Box3(new V(-3.65,3.17,-2.4),new V(3.65,3.85,2.4))]
];
function shadowed(center,offset){
 const d=offset.length();if(d<.08)return false;
 for(const [node,box] of covers){
   if(node.visible===false||Math.abs(center.x-(node===binLid?bin:press).position.x)>d+5)continue;
   node.updateWorldMatrix(true,false);coverMatrix.copy(node.matrixWorld).invert();
   coverRay.origin.copy(center).applyMatrix4(coverMatrix);coverRay.direction.copy(offset).transformDirection(coverMatrix);
   if(!box.containsPoint(coverRay.origin)&&coverRay.intersectBox(box,coverPoint)&&coverRay.origin.distanceTo(coverPoint)<d)return true
 }
 if(Math.abs(center.z+73)>d+12)return false;
 const ds=offset.x**2+offset.z**2||1;
 for(const col of api.fractureParts||[]){
   if(col.broken||col.hidden||col.z> -60||col.z< -87)continue;
   let f=((col.x-center.x)*offset.x+(col.z-center.z)*offset.z)/ds;
   if(f<.035||f>1)continue;
   const h=center.y+offset.y*f;
   if(h<col.y||h>col.y+col.h)continue;
   if((col.x-center.x-offset.x*f)**2+(col.z-center.z-offset.z*f)**2<(col.r+.08)**2)return true
 }
 return false
}
function dollySide(center,offset,vx,vz,previous){
 const dir=length(vx,vz),rot=new V(0,1,0);
 let miss=null;
 for(let r of [0,.42,-.42,.79,-.79,1.18,-1.18,pi,-pi+.42,pi-.42,-pi+.79,pi-.79,-pi+1.18,pi-1.18]){
   const o=r?offset.clone().applyAxisAngle(rot,r):offset;
   if(previous&&dir>.01){
     const d=length(o.x,o.z)||1,ax=(vx*o.z-vz*o.x)/d,ay=-(vx*o.x+vz*o.z)*o.y/(d*o.length());
     if(ax*previous.x+ay*previous.y<=0)continue
   }
   if(!shadowed(center,o))return o;
   miss??=o
 }
 return miss||offset
}
api.dollySide=dollySide;
let railAnchor=null;const railVelocity=new V();
function moveCam(dt){
 camera.near=.055;if(foot)return walkCam();
 const m=driver;let target=m.root.position.clone(),theta=m.yaw+pi+(m.i===2?1:-1)*.99,high=5.1,radius=12.5,fov=37;
 target.y+=1.37;
 if(tour){
  let list=[...api.animals,sites[0],sites[1],sites[2],sites[5],sites[4],sites[8],sites[6],sites[3],sites[7]];
  let j=(Math.floor((clock-tourStart)/4.6)+tourIndex)%list.length;
  if(previous!==j){watch=list[j];previous=j;resetOrbit();sync()}
  yaw=((clock-tourStart)%4.6-2.3)*.105
 }
 if(watch){
  if(watch.root){
   let {root,size,name}=watch;target.copy(root.position);
   const tiny=['Bee','Butterfly','Locust'].includes(name),wet=['Turtle','Frog'].includes(name);
   camera.near=tiny?.009:wet?.024:.035;
   const avian=['Bird','Blue jay','Chickadee','Cardinal'].includes(name);
   target.y+=name==='Donkey'?.92:avian?(watch.birdHeight??size*.31):size*(name==='Squirrel'?.21:name==='Cat'?.115:wet||tiny?.036:.033);
   theta=(api.creatures.find(a=>a.root===root)?.yaw??root.rotation.y)+(name==="Raccoon"?.89:name==="Donkey"?.86:1.13);radius=Math.max(.19,size*(name==='Donkey'?1.82:avian?1.92:name==='Squirrel'?1.97:name==='Cat'?1.68:tiny||wet?1.65:1.5));high=radius*(tiny?.85:wet?.4:.24);fov=36
   if(watch.birdHeight!=null){target.y=root.position.y+watch.birdHeight;theta=root.rotation.y+(name==='Angel'?.35:.84);radius=1.63*size;high=.21*radius}
   if(name==='Crow'){radius=activeTake?.n===7?2.78:1.51;high=.36}if(name==='Heron'){radius=2.96;high=.62}
   if(name==='Heist'){theta=root.rotation.y+2.04;radius=2.12;high=.68}
   if(name==='Cat')radius*=1.12;if(name==='Dog'||name==='Coyote'||name==='Cat')theta=api.creatures.find(a=>a.root===root).yaw+1.04;
  }else{
   let [n,x,z,h,a,b,c]=watch;target.set(x,ground(x,z)+h,z);theta=Math.atan2(a,c);radius=length(a,c);high=b;fov=38
  }
 }else if(api.donkey?.ridden){
  const o=api.donkey.root;target.copy(o.position);target.y+=1.18;theta=o.rotation.y+pi+(angle===1?0:angle===2?-.8:angle===3?2.2:-1.05);high=angle===2?9:angle===3?.56:1.56;radius=angle===3?3.4:4.2;fov=44;
 }else if(angle===0){
  if(!m.i){target.add(vector(m.yaw,-2.42));radius=15.9;high=5.44;theta=m.yaw+pi-1.08}
  if(m.i===1){target.add(vector(m.yaw,-2));radius=11.4;high=3.85;theta=m.yaw+pi+1.12}
  if(m.i===2){
   let lip=worldPt(m.tip);target.lerp(lip,.42);target.y=ground(m.x,m.z)+1.49;
   radius=12.75;high=6.14;theta=-2.86
  }
  if(m.i>=3){
   let f=sm(1,20,abs(m.v));target.add(vector(m.yaw,.15+f*3));target.y-=.35;
   radius=9.6+f*4.05;high=3.15+f*6.6;theta=1.29-f*.81;fov=36+f*8
  }
   const focal=85+25*sm(0,22,abs(m.v)), narrow=2*Math.atan(12/focal);
   let gain=Math.tan(fov*pi/360)/Math.tan(narrow*.5);radius*=gain;high*=gain;fov=narrow*180/pi
 }else if(angle===1){
   const close=m===digger||m===garage;
   target=close?worldPt(m.tip):m.root.localToWorld(new V(m.w*.42,.47,m.l*.29));
   theta=m.yaw+(m===digger?m.turn:0)+(m===garage?2.51:1.22);radius=close?3.14:1.64;high=close?.42:.34;fov=49
 }
 else if(angle===2){high=23.4;radius=15.5;theta=.39;fov=34}
 else if(angle===3){
   let d=vector(m.yaw,m.l*.5+.12);camera.position.copy(m.root.position).add(d);camera.position.y+=1.1;
   focus.copy(camera.position).add(vector(m.yaw,10));focus.y=ground(focus.x,focus.z)+.87;
   camera.fov=73;camera.updateProjectionMatrix();camera.lookAt(focus);return
 }else{high=2.15;radius=10;theta=m.yaw-1.02;fov=39}
 if(activeTake&&angle===0&&!watch){
   let n=activeTake.n;
   if(n===1){target.lerp(wreck.position,.40);target.y+=.32;radius=17.2;theta=1.04;high=7;fov=18}
   if(n===3){theta=-.51;radius=23;high=12;fov=17;target.set(-30.3,ground(-30.4,-61)+1.61,-60.45)}
   if(n===6){theta=1.16;radius=25;high=7.4;fov=16;target.lerp(garage.root.position,.37);target.y+=.34}
   if(n===9){theta=2.83;radius=12.5;high=.6;fov=26;target.copy(m.root.position);target.y+=.9}
   if(n===8){radius*=.84;high*=.84}
 }
 let a=theta+yaw,b=clamp(Math.atan2(high,radius)+pitch,-.3,1.49),len=length(high,radius)*zoom*Math.max(1,Math.min(1.89,(watch?1.07:1.12)/camera.aspect));
 if(!watch&&camera.aspect<.8)len*=1+.14*sm(.8,.47,camera.aspect);
 let offset=vector(a,len*cos(b));offset.y=len*sin(b);
 if(angle===0){
   const vx=velX(m),vz=velZ(m);
   oldAxis={x:vx*cos(a)-vz*sin(a),y:-(vx*sin(a)+vz*cos(a))*sin(b),who:m};
   if(length(oldAxis.x,oldAxis.y)<.01)oldAxis=null;
   lastSight=null
 }
 if(angle===1&&watch?.root){offset.multiplyScalar(.68);offset.y=.18}
 if(angle===1&&!orbiting){
   const axis=oldAxis?.who===m&&!watch?oldAxis:null;
   offset=dollySide(target,offset,velX(m),velZ(m),axis);
   if(!lastSight||lastSight.who!==m){lastSight={who:m,axis};camPt=null}
 }
 if(!camPt||activeTake?.n===9)camPt=offset.clone();else camPt.lerp(offset,1-Math.exp(-dt*(orbiting?28:watch?.9:6)));
 if(watch?.root&&target.y<earth.height(target.x,target.z)+3){
  // Trace subject-to-lens against the inflated cabin footprint in its local frame.
  const covered=o=>{
    for(const car of bodies){
     const s=sin(car.yaw),c=cos(car.yaw);
     for(let f=.125;f<=1;f+=.125){
      let dx=target.x+o.x*f-car.x,dz=target.z+o.z*f-car.z;
      if(abs(dx*c-dz*s)<car.w*.55+.14&&abs(dx*s+dz*c)<car.l*.55+.14&&target.y+o.y*f<car.root.position.y+(car.i<3?3.4:2.2))return true
     }
    }
   };
   if(covered(camPt))for(let j of [1,-1,2,-2,3,-3,4]){
    let o=camPt.clone().applyAxisAngle(new V(0,1,0),j*pi/4);
    if(!covered(o)){camPt.copy(o);break}
   }
 }
 if(angle===1&&!orbiting&&shadowed(target,camPt))camPt=dollySide(target,camPt,velX(m),velZ(m),watch?null:lastSight?.axis);
 if(!watch&&angle===0&&!animal()&&activeTake?.n!==9&&!orbiting&&!still){
   // Exact critically damped tracking head, independent of display rate.
   if(!railAnchor||railAnchor.distanceTo(target)>12){railAnchor=target.clone();railVelocity.setScalar(0)}
   const omega=21,delta=railAnchor.clone().sub(target),res=railVelocity.clone().addScaledVector(delta,omega),k=Math.exp(-omega*dt);
   railAnchor.copy(target).addScaledVector(delta,k).addScaledVector(res,k*dt);
   railVelocity.addScaledVector(res,-omega*dt).multiplyScalar(k);
   target.lerp(railAnchor,.43)
 }
 camera.position.copy(target).add(camPt);camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+(watch?.045:.25));
 if(activeTake?.n===1&&angle===0)camera.near=Math.max(.055,camera.position.distanceTo(target)-10.5);
 if(activeTake?.n===9&&angle===0){camera.position.set(4.68,ground(0,-122)+2.42,Math.min(-130.6,target.z-8.9));}
 if(!watch&&angle===0){
  camera.position.y=Math.max(camera.position.y,earth.height(camera.position.x,camera.position.z)+1.62);
 }
 if(watch?.root){
   const margin=watch.size*(watch.name==='Donkey'?.81:watch.birdHeight!=null?1.22:.81);
   camera.near=Math.max(camera.near,Math.min(camera.position.distanceTo(target)*.79,camera.position.distanceTo(target)-margin));
 }
 camera.fov=fov;camera.updateProjectionMatrix();focus.copy(target);camera.lookAt(target);camera.rotateZ(impact*.013*sin(46*clock))
}
const stamp=sheet(96),glow=stamp.createRadialGradient(48,48,2,48,48,48);glow.addColorStop(0,'#130e08c9');glow.addColorStop(.72,'#110e084e');glow.addColorStop(1,'#100e0800');stamp.fillStyle=glow;stamp.fillRect(0,0,96,96);
const shadowPaint=new T.MeshBasicMaterial({map:new T.CanvasTexture(stamp.canvas),transparent:true,depthWrite:false});
const shades=[...machines.map(m=>m.root),wreck,bin,skip].map((o,i)=>[o,obj(new T.PlaneGeometry(i===5?3.8:5.1,i<2?10:7.1),shadowPaint,0,0,0)]);
function draw(dt){if(reviewingManual&&still&&!activeTake&&!scoring&&!manualPainting)return paintReview();
 
 rings.forEach((o,k)=>{let a=(clock*.64+k*.47)%1;o.scale.setScalar(.07+a*.99);o.material.opacity=.35*(1-a)});
 shades.forEach(([o,a])=>{if(o.matrixAutoUpdate===false){a.visible=false;return}a.visible=true;let {x,z}=o.position;a.position.set(x,ground(x,z)+.046,z);if(o===runner.root)a.scale.setScalar(1/(1+Math.max(0,runner.alt-ground(x,z))*.43));a.rotation.set(-pi/2,o.rotation.y,0,'YXZ')});
 if(scoring&&screenMode)currentShot=filmShot(concert);else if(manualPainting)reviewLens();else moveCam(dt||.04);weather?.(clock,dt,focus,+earth.rain);photo();updateSound(dt);
}
const animal=()=>!!api.donkey?.ridden;
function unride(){if(animal())api.donkey.dismount()}
function ride(){
 if(!api.donkey)return;
 release();foot=null;watch=null;tour=false;running=false;still=false;angle=0;api.donkey.ride(0,0);resetOrbit();sync()
}
function down(){
 const o=api.donkey.root;unride();gotoSpot(api.animals.find(a=>a.name==='Donkey'));walk()
}
function sync(){
 if(reviewingManual&&still&&!scoring&&!activeTake&&!manualPainting)return;
 const m=driver,n=activeTake?.n;
 $('read').textContent=watch?(watch.name||watch[0]):foot?'On foot':animal()?'Donkey':m.label+' '+Math.round(abs(m.v)*3.6)+' km/h';
 if(clock>noteEnd)$('note').textContent=n?slugs[n-1]:isArm()?earth.layer+' '+Math.round(earth.loadKN)+' kN':chain.target?chain.tension.toFixed(1)+' kN':'After rain';
 $('freeze').textContent=still?'Play ▶':'Freeze Ⅱ';$('freeze').classList.toggle('lit',still);
 $('arm').classList.toggle('lit',isArm());$('arm').textContent=isArm()?'Tracks':'ARM';
 $('angle').textContent=lenses[angle];
 $('verb').textContent=watch?watch.name==='Donkey'?'Ride':'Walk here':animal()?'Bray':foot?'Return':verb(m);
 $('auto').textContent=animal()?'Down':watch||foot?'Reel':'Auto';$('auto').classList.toggle('lit',tour||running);
 $('frame').textContent=String(manualPainting?reviewIndex:Math.floor(ticks/8)).padStart(3,'0');
 $('seek').min=oldest;$('seek').max=highFrame;$('seek').value=manualPainting?reviewIndex:Math.floor(ticks/8);
 for(let e of $('takes').children)e.classList.toggle('lit',+e.textContent===n);
 statusSong();if(!$('side-spec').hidden)$('meters').textContent='Impact  '+((m.lastJ||0)/1000).toFixed(2)+' kN·s\nBucket  '+earth.volume.toFixed(3)+' m³  '+earth.loadKN.toFixed(1)+' kN\nWinch   '+chain.tension.toFixed(1)+' kN\nPress   '+baler.phase+' '+baler.force.toFixed(1)+' kN\nGrip    '+(m.traction??1).toFixed(2)+'\nSeed    '+currentSeed+statusPhysics();
}
function closePanel(){$('side-spec').hidden=true;resize()}
let tourIndex=0;
function reel(){tourIndex=0;gotoSpot(api.animals[0]);tour=true;tourStart=clock;previous=-1;sync()}
function button(id,txt,fn){let b=document.createElement('button');b.textContent=txt;b.onclick=fn;$(id).append(b);return b}
function panel(mode){
 $('title').textContent=mode.toUpperCase();$('spots').replaceChildren();$('tools').replaceChildren();release();
 const add=(label,fn)=>button('spots',label,()=>{live();fn();closePanel()});
 if(mode==='Drive'){for(let m of machines)add(m.label,()=>pick(m.i));add('Walk',walk);add('Ride donkey',ride)}
 if(mode==='Wild'){for(let a of [...casts,...api.animals.filter(a=>!a.story)])add(a.name,()=>{api.angelRise=a.name==='Angel';gotoSpot(a)});add('Field reel',reel)}
 if(mode==='Studio'){for(let s of sites)add(s[0],()=>gotoSpot(s))}
 $('help').textContent='Drag to drive. Pull back to brake or reverse. Pinch to zoom. Right drag or Orbit turns the lens.\n\nR toggles ARM. Left thumb or WASD swings and reaches. Right thumb or arrows lifts and curls.\n\nF freezes   . steps   0 finds contact\nH horn   Space brake   Shift boost\nJ / K reel in or out   X spades';
 for(let [txt,fn] of [['Radio',()=>{if(!sound)toggleSound();radio=!radio;return radio}],['Rain',()=>earth.rain=!earth.rain],['Slow',()=>{scrub=scrub===1?.5:1;return scrub<1}],['Deep focus',()=>{aperture=+!aperture;return !aperture}],['Spades',()=>garage.spades=!garage.spades],['Winch in',()=>{chain.spool=chain.spool===-1?0:-1;return chain.spool<0}],['Pay out',()=>{chain.spool=chain.spool===1?0:1;return chain.spool>0}],['Press',engagePress],...['Hold','Stop','Retract','Restart'].map(c=>[c,()=>engagePress(c)]),['Horn',()=>signal('horn',driver.root.position)],['Save frame',()=>{if(reviewingManual){reviewImage='';paintReview()}else photo();let a=document.createElement('a');a.href=view.toDataURL();a.download='Up-Back.png';a.click()}],['Reset yard',()=>{live();reset();pick(driver.i)}]])button('tools',txt,e=>e.currentTarget.classList.toggle('lit',!!fn())).classList.toggle('lit',!!({'Radio':radio,'Spades':garage.spades,'Winch in':chain.spool<0,'Pay out':chain.spool>0,'Slow':scrub<1,'Deep focus':!aperture,'Rain':earth.rain}[txt]));
 if(mode==='Studio'&&!scoring){fieldControls();controlGates()}
 if(mode==='Studio'&&scoring){testTools();
   let catchButton=button('tools','Brace lid',ev=>{api.pinLid=!api.pinLid;ev.target.classList.toggle('lit',api.pinLid)});
   catchButton.id='braceLid';catchButton.classList.toggle('lit',!!api.pinLid);
   $('tools').prepend(catchButton);
   $('help').textContent="Brace the bin before the raccoon climbs. Watch the wire at 0:21. Unbrace for the next visit.\n\n"+$('help').textContent
 }
 $('side-spec').hidden=false;resize();sync()
}

const fingers=new Map(),isArm=()=>driver===digger&&digMode&&!watch&&!foot&&!animal();
let span=0,last=0,carry=0,cadence=0;
function release(){keys={};fingers.clear();analog=null;touchBrake=orbiting=false}
function pause(){reviewingManual=false;still=!still;release();sync();updateSound(0)}
function plus(){
 if(reviewingManual&&!activeTake&&!scoring&&reviewIndex<highFrame)return manualSeek(reviewIndex+1);
 reviewingManual=false;
 still=true;release();
 if((reviewingManual||activeTake)&&Math.floor(ticks/8)<highFrame)return seek(Math.floor(ticks/8)+1);
 for(let i=0;i<8;i++)tick();draw(1/30);sync()
}
function contact(){
 if(!firstHit)return notify('No contact recorded');
 const anchor=Math.ceil((firstHit.tick+1)/8);
 if(anchor<oldest)return notify('Contact outside buffer');
 if(anchor>highFrame){while(ticks<anchor*8)tick()}
 seek(anchor)
}
function iso(){
 if(!watch&&!foot&&driver===digger){live();digMode=!digMode}
 else {live();pick(2)}
 still=false;sync()
}
function command(){
 if(watch){live();if(watch.name==='Donkey')ride();else walk()}
 else if(foot){live();pick(driver.i)}
 else if(animal())callDonkey();
 else{live();still=false;operate()}
 sync()
}
function toggle(){
 if(animal()){down();return}
 if(watch||foot){if(tour)tour=false;else{live();reel()}}
 else if(running)live();else{live();autoStart()}
 sync()
}
function nextLens(){angle=(angle+1)%lenses.length;resetOrbit();if(watch){yaw=[0,1.57,2.85,-1.57,-.65][angle];pitch=angle===2?.55:0;zoom=angle===1?.72:1}sync()}
$('hide').onclick=closePanel;
for(let [id,fn] of Object.entries({angle:nextLens,mute:toggleSound,map:()=>panel('Drive'),wild:()=>panel('Wild'),spec:()=>panel('Studio'),arm:iso,freeze:pause,step:plus,contact,verb:command,auto:toggle,retake:()=>begin(activeTake?.n||6)}))$(id).onclick=fn;
slugs.forEach((s,i)=>{let b=button('takes',('0'+(i+1)).slice(-2),()=>begin(i+1));b.title=s;b.setAttribute('aria-label','Take '+(i+1)+' '+s)});
$('seek').onchange=e=>seek(+e.target.value);
function keyName(k){return isArm()?({w:'r',s:'f',a:'q',d:'e',arrowup:'t',arrowdown:'g',arrowleft:'c',arrowright:'v'}[k]||k):({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}[k]||k)}
addEventListener('keydown',e=>{
 if(window.inRiverFilm||e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.key.toLowerCase();
 if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
 if(e.repeat)return;
 const fn={f:pause,r:iso,'.':plus,'0':contact,h:()=>signal('horn',driver.root.position),x:()=>garage.spades=!garage.spades,escape:closePanel,enter:command,l:nextLens,p:engagePress};
 if(fn[k])return fn[k]();
 if(k==='j'||k==='k'){chain.spool=k==='j'?-1:1;return}
 if(activeTake&&/^(w|a|s|d| |arrow\w+)$/.test(k)&&!still)live();
 keys[keyName(k)]=1;if(!watch&&!still)running=false
});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='j'||k==='k')chain.spool=0;else if(k!=='r'&&k!=='f')keys[keyName(k)]=0});
addEventListener('blur',()=>{release();chain.spool=0});
function gap(){const [a,b]=fingers.values();return Math.max(1,length(a.x-b.x,a.y-b.y))}
function orbit(x,y){yaw-=x*.008;pitch=clamp(pitch+y*.006,-1,1.35);orbiting=true}
view.onpointerdown=e=>{
 if(fingers.size>=2)return;
 const bounds=view.getBoundingClientRect();
 const orbitOnly=!!watch||still||angle===4||e.button===2;
 if(activeTake&&!orbitOnly)live();
 view.setPointerCapture(e.pointerId);
 const side=isArm()&&!orbitOnly?(e.clientX-bounds.left<bounds.width/2?['q','e','r','f']:['c','v','t','g']):null;
 const f={x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,orbitOnly,side};
 if(side&&[...fingers.values()].some(a=>a.side?.[0]===side[0]))return;
 fingers.set(e.pointerId,f);
 if(side){running=false;return}
 if(fingers.size===2){span=gap();analog=null;for(let a of fingers.values())a.orbitOnly=true;return}
 if(orbitOnly){orbiting=true;tour=false;return}
 if(performance.now()-lastTap<280&&driver.i>=3)boost=1.15;
 lastTap=performance.now();running=false;analog={x:0,y:0};sync()
};
view.oncontextmenu=e=>e.preventDefault();
view.onpointermove=e=>{
 const f=fingers.get(e.pointerId);if(!f)return;
 const dx=e.clientX-f.x,dy=e.clientY-f.y;f.x=e.clientX;f.y=e.clientY;
 let x=f.x-f.ox,y=f.y-f.oy;
 if(f.side){f.side.forEach((k,i)=>keys[k]=clamp(([-x,x,-y,y][i]-3)/68));return}
 if(fingers.size===2){let n=gap();zoom=clamp(zoom*span/n,.32,2.85);span=n;orbit(dx*.5,dy*.5)}
 else if(f.orbitOnly)orbit(dx,dy);else analog={x,y}
};
view.onlostpointercapture=view.onpointerup=view.onpointercancel=e=>{
 let f=fingers.get(e.pointerId);if(!f)return;
 if(f.side)for(let k of f.side)keys[k]=0;
 fingers.delete(e.pointerId);analog=null;orbiting=!!fingers.size
};
view.onwheel=e=>{zoom=clamp(zoom*Math.exp(e.deltaY*.001),.32,2.9);e.preventDefault()};
function advance(dt){carry+=dt;while(carry>=1/240-1e-10){tick();carry-=1/240}}
let coldFrame='';
function loop(t){
 if(window.inRiverFilm){last=0;window.riverRest=true;return}
 if(mounting){last=t;requestAnimationFrame(loop);return}
 // The still screen can rest between control or viewport changes.
 if(scoring&&!playing){
  let state=[concert,quarter,screenMode,driver.i,view.width,view.height,angle,ticks,zoom,yaw,pitch].join('/');
  if(state===coldFrame){requestAnimationFrame(loop);return}
  coldFrame=state;
 }else coldFrame='';
 const delta=last?(t-last)/1e3:0;last=t;
 if(!document.hidden){perfSamples[ps++%90]=1000*delta;
  const dt=Math.min(.1,delta)*(scoring?1:scrub*(ramp>0?.22:1));
  if(scoring){
   still=!playing;
   if(playing){
    concert=Math.min(endSong,music.currentTime);if(audition&&concert>=Math.min(endSong,arcs[audition-1]+32*.487805)){stopSong();concert=arcs[audition-1]+32*.487805;music.currentTime=concert}
    let elapsed=Math.max(0,concert-lastSong);
    if(fastMode&&!screenMode){
     cues(lastSong,concert);advance(Math.min(.08334,elapsed));
     if(stageTime<concert-.04){
       const budget=performance.now()+2.1;
       do{catchStage(Math.min(concert,stageTime+.05))}while(stageTime<concert-.04&&performance.now()<budget)
     }
    }else if(elapsed<.55){
     while(elapsed>1e-8){let d=Math.min(1/30,elapsed);cues(lastSong,lastSong+d);advance(d);lastSong+=d;elapsed-=d}
    }else {cues(lastSong,concert);advance(.10);catchStage(concert)}
    lastSong=concert
   }
  }else if(!still)advance(dt);
  slow+=delta>.041;fast+=delta<.021;
  if(fastMode){
   if(++cadence%20===0){
    const next=slow>6?Math.max(.61,dpr-.12):fast>=19?Math.min(.98,dpr+.06):dpr;
    fast=slow=0;
    if(Math.abs(next-dpr)>.01){dpr=next;resize()}
   }
  }else if(++cadence%80===0){let next=slow>35?Math.max(.78,dpr-.18):fast>70?Math.min(1.55,dpr+.1):dpr;if(next!==dpr){dpr=next;resize()}fast=0;slow=0}
  draw(still?0:dt);if(still||cadence%4===0)sync()
 }
 requestAnimationFrame(loop);
}
new ResizeObserver(()=>resize()).observe($('gl-wrap'));
reset();for(const m of bodies)m.cage=createCage(m,api);
// One fixed stellar sphere, independent of the vehicle and ecology random streams.
// Camera-relative projection keeps the stars at infinity in the pond reflection too.
function makeCosmos(T,api){
 const key=new V(-41,46,-37).normalize(),moon=key.clone().applyAxisAngle(new V(0,1,0),-.314159);
 const hemi=scene.children.find(m=>m.isHemisphereLight);
 let state=871021;
 const sample=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const bytes=new Uint8Array(128*128*4);
 for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(256*sample());
 const veil=new T.DataTexture(bytes,128,128,T.RGBAFormat);
 veil.wrapS=veil.wrapT=T.RepeatWrapping;veil.magFilter=veil.minFilter=T.LinearFilter;veil.needsUpdate=true;
 const U={north:{value:key},moonAt:{value:moon},seconds:{value:0},starTime:{value:0},rainFront:{value:0},gold:{value:0},horizon:{value:scene.fog.color},veil:{value:veil},scale:{value:1}};
 const project=`
 varying vec3 dir;
 void main(){
   dir=position;
   vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
   gl_Position=p.xyww;
 }`;
 const atmosphere=new T.Mesh(new T.SphereGeometry(1,44,24),new T.ShaderMaterial({
  uniforms:U,side:T.BackSide,depthWrite:false,toneMapped:false,vertexShader:project,
  fragmentShader:`
   varying vec3 dir;
   uniform vec3 north,moonAt,horizon;
   uniform float seconds,starTime,rainFront,gold;
   uniform sampler2D veil;
   float strata(vec2 p){
     mat2 r=mat2(1.76,1.09,-1.09,1.76);
     float a=texture2D(veil,p).x*.51;p=r*p;
     a+=.256*texture2D(veil,p).y;p=r*p;
     a+=.132*texture2D(veil,p).z;p=r*p;
     a+=.069*texture2D(veil,p).w;p=r*p;
     return a+.033*texture2D(veil,p).x;
   }
   void main(){
     vec3 d=normalize(dir);
     float height=max(0.,d.y),n=starTime,storm=rainFront;
     float sunD=distance(d,north),moonD=distance(d,moonAt);
     vec3 clear=mix(vec3(.27,.50,.66),vec3(.06,.135,.235),storm);
     clear=mix(clear,vec3(.008,.020,.066),n);
     vec3 c=mix(horizon,clear,pow(height,.55));
     float lane=dot(d,normalize(vec3(.6,.38,-.54)));
     c+=n*exp(-26.*lane*lane)*vec3(.17,.14,.19)*strata(d.xz*1.74);
     float arc=seconds*.03595838;
     vec2 wind=vec2(sin(arc),1.-cos(arc))*.042;
     vec2 uv=d.xz/vec2(.135+height)*.047+wind;
     float clouds=strata(uv);
     float nearCloud=strata(uv*2.13+wind*.49);
     float front=smoothstep(.40,.78,clouds*.7+nearCloud*.3+storm*.143-gold*.06);
     float scatter=exp(-4.*sunD);
     vec3 silver=mix(vec3(.96,.91,.86),vec3(.255,.33,.39),storm);
     silver=mix(silver,vec3(.129,.172,.261),n);
     c=mix(c,silver*(1.12-.52*front)+scatter*gold*vec3(.83,.55,.31),front*.9);
     float beam=1.-front*.79;
     vec3 fire=mix(vec3(1.,.89,.70),vec3(1.,.665,.28),gold);
     c+=beam*fire*(1.-n)*(1.-storm*.82)*(.34+.7*gold)*(.72*scatter+.85*exp(-sunD*17.)+1.4*exp(-sunD*81.));
     c=mix(c,vec3(1.,1.,.935),(1.-smoothstep(.011,.014,sunD))*beam*(1.-n)*(1.-storm*.95));
     vec3 pale=vec3(.82,.92,1.);
     c+=pale*beam*n*(.15*exp(-moonD*7.)+.56*exp(-moonD*51.));
     float disc=1.-smoothstep(.014,.0165,moonD);
     float eclipse=smoothstep(.014,.016,distance(d,normalize(moonAt+vec3(-.013,.003,.003))));
     c=mix(c,pale*(.083+.91*eclipse),disc*n*beam);
     gl_FragColor=vec4(mix(horizon,c,smoothstep(.013,.133,height)),1.);
   }`
 }));
 atmosphere.name='Little River / haze and high cloud';
 atmosphere.frustumCulled=false;atmosphere.renderOrder=990;
 // Equatorial positions in hundredths of a degree from D3-Celestial stars.6.
 const catalog=new Int16Array(Uint8Array.from(atob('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'),c=>c.charCodeAt(0)).buffer);
 const count=4096,xyz=new Float32Array(3*count),mag=new Float32Array(3*count),lat=35.7*pi/180;
 for(let i=0;i<count;i++){
   const ha=(123-catalog[4*i]/100)*pi/180,dec=catalog[4*i+1]*pi/18000;
   xyz.set([-sin(ha)*cos(dec),sin(dec)*sin(lat)+cos(dec)*cos(ha)*cos(lat),cos(dec)*cos(ha)*sin(lat)-sin(dec)*cos(lat)],i*3);
   mag.set([clamp((6.2-catalog[4*i+2]/100)/5.7),clamp((catalog[4*i+3]/100+.42)/2.17),sample()*2*pi],i*3);
 }
 const field=new T.BufferGeometry();
 field.setAttribute('position',new T.BufferAttribute(xyz,3));field.setAttribute('lum',new T.BufferAttribute(mag,3));
 const stars=new T.Points(field,new T.ShaderMaterial({
   uniforms:U,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
   vertexShader:`
    attribute vec3 lum;uniform float seconds,starTime,rainFront,scale;uniform vec3 moonAt;
    varying vec3 tint;
    void main(){
      vec3 axis=vec3(0.,.58354,-.81208);float a=.017*seconds;
      vec3 dir=position*cos(a)+cross(axis,position)*sin(a)+axis*dot(axis,position)*(1.-cos(a));
      vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*dir,1.);
      gl_Position=p.xyww;
      float pulse=.87+.13*sin(lum.z+seconds*(1.2+lum.y));
      float haze=smoothstep(.08,.39,dir.y)*smoothstep(.017,.07,distance(moonAt,position));
      tint=mix(vec3(.76,.89,1.),vec3(1.,.77,.59),lum.y*lum.y)*starTime*(1.-.85*rainFront)*pulse*haze*(.55+.83*lum.x);
      gl_PointSize=(2.6+lum.x*4.4)*scale;
    }`,
   fragmentShader:`
    varying vec3 tint;
    void main(){
      vec2 p=2.*gl_PointCoord-1.;float r=dot(p,p);
      gl_FragColor=vec4(tint,exp(-8.1*r)+.14*exp(-2.9*r));
    }`
 }));
 stars.renderOrder=-100;stars.name='Little River / 4,096 catalog stars';stars.frustumCulled=false;
 scene.add(atmosphere,stars);
 const shade=new T.Color();
 function palette(c,day,night,rain,sunset,n,s,g){
   return c.setHex(day).lerp(shade.setHex(night),n).lerp(shade.setHex(rain),s).lerp(shade.setHex(sunset),g)
 }
 return function lightScore(seconds){
   const t=Math.max(0,Math.min(seconds,174.735));
   const n=sm(100,118,t)*(1-sm(155,164,t));api.night=n;
   const storm=sm(90,108,t)*(1-sm(111,118,t));
   const gold=sm(153,162,t)*(1-sm(164,172,t));
   const wet=storm*(1-.82*n);
   key.set(-41,46-38*gold,-37).normalize();
   sun.position.copy(focus).addScaledVector(key,72);sun.updateMatrixWorld();
   U.seconds.value=t;U.starTime.value=n;U.rainFront.value=wet;U.gold.value=gold;
   U.scale.value=clamp(Math.min(view.width,view.height)/455,.88,2.5);
   stars.visible=n>.001;
   palette(scene.fog.color,0xc6d2d3,0x303f5b,0x758a97,0xefd8ac,n,wet,gold);
   sky.copy(scene.fog.color);
   palette(sun.color,0xffebc6,0xadc8ff,0xbed2e3,0xffcd79,n,wet,gold);
   sun.intensity=1.035-.55*n-.52*wet+.31*gold;
   if(hemi){
    palette(hemi.color,0xe3f1ff,0x92b9ff,0xc8d8e3,0xffeed6,n,wet,gold);
    palette(hemi.groundColor,0xaf9e8e,0x565775,0x79716b,0xd09c6e,n,wet,gold);
    hemi.intensity=.69-.235*n-.095*wet+.04*gold
   }
 }
}

// The score reads the same yard. Selecting a shot never invokes begin(), reset() or poseAt().
const music=$('song'),lightScore=makeCosmos(T,api),endSong=8387274/48000;
let screenMode=true,scoring=true,concert=0,ownInputs=true,lastSong=0,hands=false,playing=false,stall=false;
const sceneList=[[0.0, "CoolRadioFrog"], [2.44, "HellbenderRiffle"], [4.1, "DownedCopperWire"], [8.002, "CookOutSmoker"], [12.4, "SnappedPole"], [16.302, "BillyBeerFridge"], [19.229, "RaccoonCanChase"], [20.88, "WireCrowFlush"], [24.6, "RunnerPorchPass"], [28.1, "MinkHalfBound"], [30.539, "MinkWrenchTheft"], [33.466, "BearMashSniff"], [36.15, "WampusCragLeap"], [38.344, "WampusTireBat"], [40.0, "DiggerBladeLock"], [41.951, "WreckerSlackDrop"], [43.746, "TeethClayShear"], [46.185, "CrowFurrowGlean"], [48.624, "HookTensionWave"], [51.063, "TowSuctionBreak"], [53.51, "RunnerTwinDrift"], [56.437, "SpoilRampSlowMo"], [59.852, "PullerSledWheelie"], [63.4, "SwingingBridgeCalm"], [67.16, "StrangersClimb"], [71.062, "MudShoeLost"], [74.965, "DonkeyPondKick"], [78.867, "StillThumpKeg"], [82.77, "StuntedSlateCorn"], [85.697, "SlateToothSparks"], [88.624, "BoulderPryRoll"], [91.551, "TallSiltCorn"], [94.478, "MasonJarBeads"], [98.38, "FlumeSevered"], [101.307, "StillCapFireball"], [104.722, "HornetBearStampede"], [108.624, "SinksFloodWave"], [112.527, "BridgeLogjamSnap"], [115.454, "DarkIslandMarooned"], [118.0, "StarDomePond"], [120.439, "FireflyClapWave"], [122.878, "UncleChipToast"], [124.341, "TipsyBearChair"], [125.36, "FloodedDuckPen"], [133.165, "BalerFloodBale"], [140.97, "DuckBarrelBreach"], [144.872, "KelvinDuckArmada"], [149.75, "MoonshineNightJump"], [155.604, "AngelStarVortex"], [163.409, "DawnSiltSprout"], [169.263, "CoolRadioFrogLoop"]];
function inheritedShot(t,id){
 let i=sceneList.length-1;while(i&&sceneList[i][0]>t)i--;
 let [start]=sceneList[i],step=sm(start,sceneList[i+1]?.[0]||endSong,t),h=camera.aspect,fit=clamp(.78/h,1,1.68);
 const lookup=name=>api.animals.find(a=>a.name===name)||sites.find(s=>s[0]===name);
 const shot=(target,offset,fov=38,near=.05)=>{focus.copy(target);camera.position.copy(target).add(offset);camera.near=near;camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(focus)};
 const wide=(p,theta,d,y,fov=38)=>{let off=vector(theta,d);off.y=y;shot(p,off.multiplyScalar(fit),fov)};
 const boom=()=>worldPt(digger.tip);
 const observed=lookup(id);
 if(observed&&id!=='Angel'){
  let before=[watch,camPt,yaw,pitch,zoom,foot,tour];watch=observed;camPt=null;tour=false;foot=null;
  yaw=(step-.5)*.31;pitch=.035;zoom=observed.root?1.13:.92;
  if(id==='Frog'){yaw=(i===0?step:1-step)*.47;pitch=-.10;zoom=1.37}
  if(id==='Crow')zoom=1.7;if(id==='Railway')zoom=.83;
  moveCam(.04);if(observed.root&&observed.birdHeight==null)camera.near=.009;camera.updateProjectionMatrix();[watch,camPt,yaw,pitch,zoom,foot,tour]=before;
 }else if(id==='Arm'){
  let p=digger.root.position.clone().lerp(boom(),.4);p.y+=1.3;
  wide(p,-2.9+.24*step,13.5,5.7,31)
 }else if(id==='Teeth'){
  let p=boom();p.y+=.24;wide(p,-2.46+digger.turn+.25*step,4.3,1.98,38)
 }else if(id==='Runner'||id==='Track'){
  let p=runner.root.position.clone();p.y+=.94;
  if(id==='Runner')wide(p,runner.yaw+1.05+step*.57,11.8,2.33,34);
  else wide(p,runner.yaw+2.53+.34*step,13,6.3,33)
 }else if(id==='Tow'||id==='Hook'){
  let a=worldPt(garage.tip),b=wreck.position.clone();b.y+=.68;
  if(id==='Hook')wide(a.clone().lerp(b,.50),garage.yaw+2.8+.11*step,8.9,2.5,37);
  else wide(garage.root.position.clone().lerp(b,.5).add(new V(0,1,0)),garage.yaw+2.63,20,8.4,35)
 }else if(id==='Ascend'||id==='Angel'){
  const p=lookup('Angel').root.position.clone();p.y+=1.18;
  let off=id==='Angel'?new V(3-step*2,1.4-step*2,8.4):new V(6-.9*step,-5+step*3,6+2*step);
  shot(p,off.multiplyScalar(fit),36)
 }else{
  const gold=id==='Gold'||id==='Cloud',high=id==='Moon',low=id==='Orrery';
  let eye=new V(-24+step*.7,16,-56),dir=new V(-41,(gold?22:low?5:high?45:18)+step*(high?6:14),-37).normalize();
  if(high)dir.applyAxisAngle(new V(0,1,0),-.314159+.07*step);
  if(id==='Cloud')dir.y+=.29;
  shot(eye.clone().addScaledVector(dir,12),dir.multiplyScalar(-12),high?50:58);
 }
 return id
}
// Audio envelopes are indexed by the decoded sample clock. Alternate media uses live FFT.
const bands=Uint8Array.from(atob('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'),c=>c.charCodeAt(0));
// The single full-resolution terrain stays authoritative. Rebuild only its visible
// index list, sharing live vertices and exclusions under excavated tiles.
const nearLand=new T.BufferGeometry(),activeFaces=new Uint32Array(320*410*6);
for(let k in tg.attributes)nearLand.setAttribute(k,tg.attributes[k]);
nearLand.setIndex(new T.BufferAttribute(activeFaces,1).setUsage(T.DynamicDrawUsage));
land.geometry=nearLand;land.frustumCulled=false;
let lastC=-1,lastI=-1;
function clipLand(){
 const u=Math.floor((camera.position.x+160)/8)*8,v=Math.floor((camera.position.z+280)/8)*8;
 let r=Math.min(112,Math.ceil((scene.fog.far+9)/8)*8),code=u+v*1024+r*1048576;
 if(lastC!==code||tg.index.version!==lastI){
  lastC=code;lastI=tg.index.version;
  let a=tg.index.array,i=0,l=Math.max(0,u-r),h=Math.min(320,u+r);
  if(h>l)for(let j=Math.max(0,v-r);j<Math.min(410,v+r);j++){
    activeFaces.set(a.subarray(6*(320*j+l),6*(320*j+h)),i);i+=6*(h-l)
  }
  nearLand.setDrawRange(0,i);nearLand.index.needsUpdate=true
 }
}
const framePV=new T.Matrix4(),testFrustum=new T.Frustum(),objSpace=new T.Matrix4(),unitSphere=new T.Sphere();
// Cull batches at instance granularity before Three uploads the frame.
// Physics retains its own ordering, transforms and object identities.
const batchCache=new WeakMap(),changed=[],lensSphere=new T.Sphere(),lookPoint=new V();
function packBatch(o){
 if(!o.isInstancedMesh||o.count<28||o.count>12000)return;
 const g=o.geometry;
 if(Object.values(g.attributes).some(a=>a.isInstancedBufferAttribute))return;
 if(!g.boundingSphere)g.computeBoundingSphere();
 const source=o.instanceMatrix,tint=o.instanceColor;
 let b=batchCache.get(o);
 if(!b||b.src!==source||b.col!==tint){
   b={src:source,col:tint,mat:source.clone().setUsage(T.DynamicDrawUsage),rgb:tint?.clone().setUsage(T.DynamicDrawUsage)};
   batchCache.set(o,b);
 }
 const s=g.boundingSphere,src=source.array,out=b.mat.array;
 let n=0,cutoff=(Math.tan(camera.fov*Math.PI/360)*1.2/view.height)**2;
 for(let i=0;i<o.count;i++){
   let j=16*i;
   objSpace.fromArray(src,j).premultiply(o.matrixWorld);
   lensSphere.copy(s).applyMatrix4(objSpace);
   if(lensSphere.radius<.00001)continue;
   const dd=lensSphere.center.distanceToSquared(camera.position);
   if(lensSphere.radius*lensSphere.radius<cutoff*dd)continue;
   lensSphere.radius+=.34;
   if(!testFrustum.intersectsSphere(lensSphere))continue;
   for(let k=0;k<16;k++)out[16*n+k]=src[j+k];
   if(tint)for(let k=0;k<3;k++)b.rgb.array[3*n+k]=tint.array[3*i+k];
   n++;
 }
 b.count=o.count;b.o=o;changed.push(b);
 o.count=n;o.instanceMatrix=b.mat;if(tint)o.instanceColor=b.rgb;
 b.mat.updateRange.count=16*n;b.mat.needsUpdate=!!n;
 if(tint){b.rgb.updateRange.count=3*n;b.rgb.needsUpdate=!!n}
}
function unpack(){
 for(const b of changed){b.o.instanceMatrix=b.src;b.o.instanceColor=b.col;b.o.count=b.count}
 changed.length=0
}
let shadowTime=-2;
function renderYard(){
 if(!fastMode){reflectWater();renderer.setRenderTarget(gate);renderer.render(scene,camera);return}
 renderer.shadowMap.autoUpdate=false;
 if(clock-shadowTime>(dpr<.75?.24:.144)||clock<shadowTime||still||lookPoint.distanceToSquared(focus)>25){
   renderer.shadowMap.needsUpdate=true;shadowTime=clock;lookPoint.copy(focus)
 }
 scene.updateMatrixWorld();
 scene.autoUpdate=false;
 try{
   scene.traverseVisible(packBatch);
   renderer.setRenderTarget(gate);renderer.render(scene,camera)
 }finally{unpack();scene.autoUpdate=true}
}
// Static pieces share their original positions and attributes. The visible
// triangle list changes by spatial cell. Moving tree vertices invalidate it.
const chunks=new WeakMap(),sector=new T.Box3(),tempVertex=new V();
function visibleTrees(o){
 const g=o.geometry;
 if(!g.index)return;
 let record=chunks.get(g),p=g.attributes.position;
 if(!record||record.version!==p.version){
   const src=record?record.source:g.index.array,groups=new Map();
   for(let j=0;j<src.length;j+=3){
    const i=src[j],key=Math.floor(p.getX(i)/9)*1024+Math.floor(p.getZ(i)/9);
    let b=groups.get(key);
    if(!b){b={box:new T.Box3(),indices:[]};groups.set(key,b)}
    for(let k=j;k<j+3;k++){
     b.indices.push(src[k]);b.box.expandByPoint(tempVertex.fromBufferAttribute(p,src[k]))
    }
   }
   for(let a of groups.values()){a.box.expandByScalar(1.6);a.indices=new src.constructor(a.indices)}
   if(!record)g.setIndex(new T.BufferAttribute(new src.constructor(src.length),1).setUsage(T.DynamicDrawUsage));
   record={source:src,version:p.version,groups:[...groups.values()],last:-1};chunks.set(g,record)
 }
 let sig=17;
 for(const a of record.groups){
    a.seen=testFrustum.intersectsBox(a.box);
    sig=(Math.imul(sig,31)+(+a.seen))|0
 }
 if(sig===record.last)return;
 record.last=sig;
 let n=0;
 for(const a of record.groups)if(a.seen){g.index.array.set(a.indices,n);n+=a.indices.length}
 g.setDrawRange(0,n);g.index.updateRange.count=n;g.index.needsUpdate=n>0
}
let woodsList=null;
function mobileTiles(){
 if(!woodsList)woodsList=scene.getObjectByName('Second growth').children.filter(o=>o.isMesh&&!o.isInstancedMesh&&o.geometry.index?.count>9000);
 for(const o of woodsList)visibleTrees(o);
 let n=0;
 const a=tg.index.array;
 for(let j=0;j<410;j+=8)for(let i=0;i<320;i+=8){
  const x=i-160,z=j-280,h=dem[(j+Math.min(4,410-j))*321+i+4],dy=z<-125||Math.abs(x)>30?12:4;
  sector.min.set(x,h-dy,z);sector.max.set(x+8,h+dy,z+8);
  if(!testFrustum.intersectsBox(sector))continue;
  for(let k=j;k<Math.min(j+8,410);k++){
    const off=(k*320+i)*6;activeFaces.set(a.subarray(off,off+48),n);n+=48
  }
 }
 nearLand.setDrawRange(0,n);nearLand.index.updateRange.count=n;nearLand.index.needsUpdate=n>0;
}

const renderDirect=renderer.renderBufferDirect;
renderer.renderBufferDirect=function(cam,sc,g,mat,o,group){
 if(fastMode&&o.isInstancedMesh&&o.count===0)return;
 
 if(cam===camera&&o.isInstancedMesh&&o.count>0&&o.count<10000&&o.count*((g.index||g.attributes.position)?.count||0)>4400){
  if(!g.boundingSphere)g.computeBoundingSphere();
  let inView=false;
  for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,objSpace);
    unitSphere.copy(g.boundingSphere).applyMatrix4(objSpace).applyMatrix4(o.matrixWorld);
    unitSphere.radius+=.31;
    if(testFrustum.intersectsSphere(unitSphere)){inView=true;break}
  }
  if(!inView)return
 }
 return renderDirect.apply(this,arguments)
};
const tileLOD=[];
for(let stride of [1,2,4]){
 // Keep all edge samples at each LOD to meet adjacent cuts without cracks.
 const idx=[];
 if(stride>1)for(let z=0;z<96;z+=stride)for(let x=0;x<96;x+=stride){
  const i=z*97+x,s=stride,a=i,b=i+s,c=i+97*s,d=c+s;
  if(x&&z&&x+s<96&&z+s<96)idx.push(a,c,b,c,d,b);
  else{
   let m=i+s*49;
   for(const [start,delta,edge] of [[a,97,!x],[c,1,z+s===96],[d,-97,x+s===96],[b,-1,!z]]){
    let h=edge?1:s;for(let j=0;j<s;j+=h)idx.push(m,start+j*delta,start+(j+h)*delta)
   }
  }
 }
 tileLOD.push(stride===1?null:idx)
}
function visibleBeds(){
 if(!fastMode)clipLand();
 testFrustum.setFromProjectionMatrix(framePV.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 if(fastMode)mobileTiles();
 for(let m of scene.children)if(m.name.startsWith('Cut bank ')){
  let g=m.geometry,b=g.boundingSphere,d=Math.hypot(m.position.x-focus.x,m.position.z-focus.z);
  if(!g.userData.indices)g.userData.indices=tileLOD.map(a=>a?new T.Uint16BufferAttribute(a,1):g.index);
  g.setIndex(g.userData.indices[fastMode?(d>8?2:d>3.8?1:0):d>12?2:d>5.6?1:0])
 }
}

const E=api.events,subjects=api.targets={},arcs=[0,12.4,28.1,33.466,40,67.16,82.77,98.38,108.624,118,138.05,155.604];
const names=['Radio frog','Billy cans','Mink','Wampus','Mud snatch','Revenuers','Corn & slate','Blowout','Logjam','Toast','Pen break','First light'];
const cueMarks=[1.8,16.32,31.3,38.34,48.62,75.9,85.81,102.05,113,124.29,141.42,157];
let audition=0,quarter=-1,stageTime=0,stageTicks=0,fxContext,analyser,fft,alt=false,solo=null;
function meter(t){
 const k=3*Math.min(5243,Math.round(t*30));
 E.sub=bands[k]/255;E.mid=bands[k+1]/255;E.hi=bands[k+2]/255;
 if(analyser&&playing){
   analyser.getByteFrequencyData(fft);
   let a=0,b=0,c=0;
   for(let i=1;i<fft.length;i++){let f=i*fxContext.sampleRate/2048;
    if(f>9000)break;if(f<25)continue;
    if(f<120)a=Math.max(a,fft[i]);else if(f<2500)b=Math.max(b,fft[i]);else c=Math.max(c,fft[i])}
   E.fft=[a,b,c];if(alt){E.sub=a/255;E.mid=b/255;E.hi=c/255}
 }
}
function initTrack(){
 if(window.riverFilm)return;
 if(!fxContext&&window.AudioContext)try{
  fxContext=new AudioContext();analyser=fxContext.createAnalyser();analyser.fftSize=2048;
  fft=new Uint8Array(analyser.frequencyBinCount);let src=fxContext.createMediaElementSource(music);
  src.connect(analyser);analyser.connect(fxContext.destination)
 }catch(e){console.warn(e)}
 fxContext?.resume().catch(()=>{})
}
Object.assign(api,{runner,rigs:machines,tip:()=>worldPt(digger.tip),jenny:api.donkey?.root});
const make=f=>{const part=f(T,api);Object.assign(subjects,part.targets);return part};
const hollow=make(window.makeHollow),island=make(window.makeDarkIsland),comedy=make(window.makeComedy),fauna=make(window.makeRockyTopFauna),insects=window.makeStigmergy(T,api);
api.story={hollow,island,comedy,fauna,insects};
const spill=new T.PointLight(0xff902e,0,8,2),lamps=new T.PointLight(0xffde9d,0,10,1.9);scene.add(spill,lamps);
const jets=[];
for(let side of [-1,1]){
 let jet=new T.Mesh(new T.ConeGeometry(.088,.8,8),new T.MeshBasicMaterial({color:0x42acff,transparent:true,opacity:.84,blending:T.AdditiveBlending,depthWrite:false}));
 jet.rotation.x=-pi/2;jet.position.set(side*.61,.52,-2.55);jet.visible=false;runner.root.add(jet);jets.push(jet)
}
function stepStage(dt,t,frame,fast=false){
 E.t=t;E.fizz=scoring&&t>=16.32||!!E.pop||!!E.canPos;E.jenny=scoring&&t>=40;E.sled=scoring&&t>=53.51&&t<62.8;E.strike=!!E.pryNow||scoring&&t>=85.8;E.pry=!!E.pryNow||scoring&&t>=88.7;
 E.sever=!!E.cut||scoring&&t>=98.45&&!E.braced;E.flood=scoring&&t>=108||!!E.surge;E.barrel=!!E.release||scoring&&t>=140.1&&!E.locked;
 E.boost=scoring&&t>=149.75&&t<153.1||boost>.06;
 if(frame)meter(t);if(fast&&frame&&t>=40&&t<=80)api.creatures?.[0]?.pose(t);
 if(!fastMode||stageTicks%4===0){const h=fastMode?dt*4:dt;hollow.step(h,t);island.step(h,t);comedy.step(h,t);}
 if(frame){
   if(!fastMode||!fast||stageTicks%24===0)fauna.step(fastMode&&fast?.1:1/30,t);
   if(!fastMode||(!fast&&stageTicks%24===0))insects.step(fastMode?.1:1/30,t);
   if(!fast&&E.blast&&!E.rang){E.rang=true;signal('impact',subjects.Still.position,2)}
   if(!fast&&E.bridgeBroken&&!E.crack){E.crack=true;signal('tree',subjects.Bridge.position,1.6)}
   if(!fast&&E.kick&&!E.brayed){E.brayed=true;signal('bray',api.donkey.root.position)}
   spill.position.copy(subjects.Still.position);spill.position.y+=.42;
   spill.intensity=E.blast?6*Math.exp(-Math.max(0,t-E.blastTime)*1.1):.46+.24*E.sub;
   lamps.position.set(26,6.15,-33);if(t>117&&t<125.36)lamps.position.set(-17,3.6,50);else if(t>=132&&t<141)lamps.position.set(-26,ground(-29,9)+2.5,11);
   lamps.intensity=t>116&&t<155?(t<125.36?1.18:t<132?.4:2.8):0;
   for(let jet of jets){jet.visible=E.boost&&Math.abs(runner.v)>3;jet.scale.y=.66+.53*sin(71*t)}
 }
}
function catchStage(t){
 if(t+1/480<stageTime-.00001){
  api.creatures?.[0]?.restart?.();for(let k of Object.keys(E))if(!['locked','braced'].includes(k))delete E[k];
  for(let part of [hollow,island,comedy,fauna,insects])part.reset?.();stageTicks=stageTime=0
 }
 const end=Math.round(t*240);
 // Replay autonomous bodies from their own initial conditions when seeking.
 while(stageTicks<end){stageTicks++;stepStage(1/240,stageTicks/240,(stageTicks&7)===0,true)}
 stageTime=end/240;
 if(!end)stepStage(0,0,true,true)
}
function storyTick(){
 stageTicks++;stageTime=stageTicks/240;
 stepStage(1/240,stageTime,(stageTicks&7)===0);
}
const shotMap={
 CoolRadioFrog:['Radio',.094,.365,.136,.77,34],CoolRadioFrogLoop:['Radio',.094,.365,.136,.77,34],
 HellbenderRiffle:['Hellbender',.046,1.17,.52,1,32],
 DownedCopperWire:['Wire',0,.72,.36,1.92],CookOutSmoker:['Smoker',0,1.2,.92,2.5],
 SnappedPole:['Pole',0,4,.7,7],BillyBeerFridge:['Cans',0,-2.12,1.05,.44,41],
 RaccoonCanChase:['Fizz',.2,-2,.68,2.2],RunnerPorchPass:['Porch',0,2,3.2,12,39],
 MinkHalfBound:['Mink',.16,1.64,.5,1.37,33],MinkWrenchTheft:['Mink',.12,-1.13,1.35,.24,36],
 BearMashSniff:['Bear',.95,2.6,.57,3.54,33],WampusCragLeap:['Wampus',.68,3.1,1.68,6.62,35],
 WampusTireBat:['Wampus',.62,2.5,1.63,6.68],PullerSledWheelie:['Sled',.7,4.42,2.8,7],
 SwingingBridgeCalm:['Bridge',.34,5.5,2.3,11],StrangersClimb:['Strangers',0,2.7,1.04,6.27,34],
 MudShoeLost:['Shoe',.37,2.6,1,4.18,36],DonkeyPondKick:['Kick',0,2.8,1.46,6.2],
 StillThumpKeg:['Keg',0,1.8,.8,2.57],StuntedSlateCorn:['RidgeCorn',0,.53,.23,.74],
 SlateToothSparks:['Tooth',.16,-2.41,.89,-1.43,38],BoulderPryRoll:['Rock',0,-3.6,3,2],
 TallSiltCorn:['Corn',0,2.34,.63,4],MasonJarBeads:['Jar',0,.49,.16,.64,29],
 FlumeSevered:['Flume',0,-2.34,1.86,-2.75],StillCapFireball:['Still',.43,4,2.3,6.5],
 HornetBearStampede:['Bear',.91,2.7,.72,3.6],SinksFloodWave:['Sinks',0,4.22,3.35,7],
 BridgeLogjamSnap:['Bridge',0,4.6,3,10],DarkIslandMarooned:['Island',.82,2.58,1.3,5.84],
 FireflyClapWave:['Porch',.25,1,1.3,10.45,42],UncleChipToast:['Chip',.19,1,.35,3.28,34],
 TipsyBearChair:['Chair',.11,3,2.1,4.6],FloodedDuckPen:['Duck',.021,-.38,.54,1.22,42],
 DuckBarrelBreach:['Gate',.06,3.95,1.73,4.12,40],KelvinDuckArmada:['Wakes',0,3.46,3.18,5.4],
 DawnSiltSprout:['Radio',.09,1.12,.79,2.4]
};
const redirects={WireCrowFlush:'Crow',DiggerBladeLock:'Arm',TeethClayShear:'Teeth',CrowFurrowGlean:'Arm',WreckerSlackDrop:'Hook',HookTensionWave:'Hook',TowSuctionBreak:'Tow',RunnerTwinDrift:'Runner',SpoilRampSlowMo:'Track',AngelStarVortex:'Ascend',MoonshineNightJump:'Runner'};
const aim=new V(),offset=new V(),probe=new T.Raycaster();
function filmShot(t){
 let i=sceneList.length-1;while(i&&sceneList[i][0]>t)i--;
 const [at,key]=sceneList[i],s=sm(at,sceneList[i+1]?.[0]??endSong,t),d=shotMap[key],fit=clamp(.68/camera.aspect,1,1.91);
 if(key==='DawnSiltSprout'&&s<.58){
   camera.position.set(-18,25,-67);focus.copy(camera.position).add(new V(-41,10+32*s,-37));camera.near=.08;camera.fov=45;camera.lookAt(focus);camera.updateProjectionMatrix()
 }else if(d){
   const [id,y,x,h,z,fov=35]=d;
   let target=subjects[id];
   if(key==='RaccoonCanChase'&&api.canChasers?.length)target=api.canChasers[0].root||api.canChasers[0];
   target.getWorldPosition(aim);aim.y+=y;
   const a=key==='CoolRadioFrogLoop'?1-s:s;
   offset.set(x,h,z).applyAxisAngle(axisY,(a-.5)*.24).multiplyScalar(fit*(1.03-.09*a));
   if(key==='BillyBeerFridge'){
      const m=sm(0,.74,s);aim.x+=(15.05-aim.x)*(1-m);aim.y+=(ground(15.05,5.3)+.91-aim.y)*(1-m);aim.z+=(5.3-aim.z)*(1-m);offset.multiplyScalar(1.45-.69*s)
   }
   if(key==='StillCapFireball'&&E.blast){const dh=clamp(subjects.Cap.getWorldPosition(probePoint).y-aim.y,0,12);aim.y+=Math.min(1.45,dh*.3);offset.multiplyScalar(1+Math.min(dh,5)*.052)}
   if(quarter>=0){
    offset.applyAxisAngle(axisY,[0,.12,-.13,pi][quarter]);if(quarter===1)offset.y=.22;if(quarter===2)offset.multiplyScalar(.63)
   }
   if(key==='FloodedDuckPen'&&quarter<0)offset.applyAxisAngle(axisY,.14*Math.sin(5*s));
   let best=offset.clone();
   for(let k=0;k<4;k++){
    if(k)offset.copy(best).applyAxisAngle(axisY,[0,.42,-.71,1.18][k]);
    camera.position.copy(aim).add(offset);
    probe.set(aim,probePoint.copy(offset).normalize());probe.near=.17;probe.far=offset.length()-.02;
    if(!probe.intersectObjects([binLid,crusher],true).length&&camera.position.y>ground(camera.position.x,camera.position.z)+.03)break
   }
   camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+.045);
   focus.copy(aim);camera.near=Math.min(.056,.014*offset.length());camera.fov=fov;camera.lookAt(focus);camera.updateProjectionMatrix()
 }else if(key==='StarDomePond'){
   camera.position.set(34,3.74,-37);focus.set(31,6.9+4*s,-48);camera.near=.035;camera.fov=65;camera.lookAt(focus);camera.updateProjectionMatrix()
 }else if(key==='MoonshineNightJump'){
   // The outer pan meets the viaduct's nearest pier. Follow the truck under
   // the open centre arch from a rail parallel to its previous line of travel.
   const q=sm(-100,-113,runner.z);
   focus.copy(runner.root.position);focus.y+=.97;
   const eyeX=Math.max(-4.18,Math.min(4.18,runner.x-3.82));
   camera.position.set(mix(focus.x-12.35,eyeX,q),focus.y+mix(2.11,2.34,q),focus.z+mix(4.53,9.41,q));
   camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+.82);
   camera.near=.045;camera.fov=41;camera.lookAt(focus);camera.updateProjectionMatrix()
 }else if(key==='BalerFloodBale'){
   camera.position.set(-19,ground(-29,9)+1.01,10.07+s*1.74);focus.set(-29,ground(-29,9)+1.15,9);camera.near=.045;camera.fov=43;camera.lookAt(focus);camera.updateProjectionMatrix()
 }else inheritedShot(t,redirects[key]);
 return key
}
const axisY=new V(0,1,0),probePoint=new V();
const shotsSky=['StarDomePond','AngelStarVortex','DawnSiltSprout'];
let currentShot='';
function cues(before,now){
 const hit=s=>before<s&&now>=s;
 if(hit(21))signal('shot',subjects.Wire.position,1.4);
 if(ownInputs&&screenMode){
  if(hit(41.95)&&!garage.baled&&!dead.baled){garage.spades=true;attach(dead);chain.spool=0}
  if(hit(42.66)&&!digger.baled){pick(digger.i);running=true}
  if(hit(48.624)&&chain.target===dead)chain.spool=-1;
  if(chain.target===dead&&(chain.span<1.85||hit(52.85)))chain.spool=0;
  if(hit(53.51)&&!runner.baled){pick(runner.i);running=true}
  if(hit(134.02)&&baler.phase==='idle')engagePress();
  if(hit(149.65)&&!runner.baled){pick(runner.i);boost=3.45;running=true}
 }
 if(hit(95.6))earth.rain=true;
 if(hit(141))earth.rain=false;
 api.angelRise=now>=154&&now<163.41
}

function relinquish(){if(mounting){mounting=null;pointTo(stageTime)}
 if(!scoring||!screenMode)return;
 screenMode=false;ownInputs=false;running=false;chain.spool=0;release();watch=null;foot=null;unride();tour=false;
 if(!runner.baled&&driver!==runner)pick(runner.i);
 still=!playing;resetOrbit();sync();
}
function resumeFilm(){
 if(!scoring){live();scoring=true}
 release();watch=foot=null;unride();tour=running=false;screenMode=true;angle=0;resetOrbit();still=!playing;sync()
}
function statusSong(){
 document.body.classList.toggle('concert',scoring);
 $('edition').textContent=scoring?'Takes':'Song';
 if(!scoring)return;
 $('mode').textContent=screenMode?'Drive ↗':'Screening';
 $('mode').classList.toggle('lit',!screenMode);
 $('transport').textContent=playing?'Ⅱ Pause':'▶ Play';
 const t=concert;
 if(!hands)$('timeline').value=t;
 $('timecode').textContent=Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+String(Math.floor((t%1)*10));
 let act=0;[12.4,43.746,67.16,118].forEach(v=>act+=+(t>=v));
 [...$('acts').children].forEach((b,k)=>b.classList.toggle('lit',k===act));
 if(screenMode){$('read').textContent=currentShot.replace(/([a-z])([A-Z])/g,'$1 $2')||'Radio frog';$('note').textContent='A thousand points of light'}
}
function stopSong(){
 playing=false;music.pause();still=true;release();sync();updateSound(0)
}
let opening=false;
async function startSong(){
 if(mounting){mounting.play=true;initTrack();return}
 if(opening)return;
 opening=true;initTrack();
 $('transport').textContent='Loading…';
 if(concert>=endSong-.02)pointTo(0);
 still=false;try{await music.play();playing=true;still=false;last=0;sync()}catch(e){still=true;$("transport").textContent='Retry ▶';console.warn(e)}finally{opening=false}
}
function toggleSong(){if(mounting){mounting.play=!mounting.play;if(mounting.play)initTrack();return}playing?stopSong():startSong()}
function pointTo(time){
 if(ownInputs){chain.spool=0;running=false}concert=lastSong=clamp(time,0,endSong-.001);music.currentTime=concert;catchStage(concert);coldFrame="";
 if(screenMode){api.angelRise=concert>=154&&concert<163.41;earth.rain=concert>=95.6&&concert<141}
 statusSong()
}
function edition(){if(mounting){mounting=null;pointTo(stageTime)}
 if(scoring){
  api.songVisit=false;api.pinLid=false;stopSong();chain.spool=0;scoring=screenMode=false;api.angelRise=false;earth.rain=false;still=false;ownInputs=false;running=false;resetOrbit();sync()
 }else{resumeFilm();stopSong()}
}
$('edition').onclick=edition;$('mode').onclick=()=>{if(screenMode){relinquish();if(!playing)startSong()}else if(window.riverFilm){
  release();playing=false;still=true;updateSound(0);window.goFilm()
 }else resumeFilm()};
$('transport').onclick=toggleSong;
$('timeline').onchange=e=>{audition=0;moveScore(+e.target.value,playing||mounting?.play)};
$('timeline').onpointerdown=()=>hands=true;
$('timeline').onpointerup=$('timeline').onpointercancel=()=>hands=false;
[0,12.4,43.746,67.16,118].forEach((v,i)=>button('acts',['I','II','III','IV','V'][i],()=>{audition=0;quarter=-1;if(!screenMode)resumeFilm();moveScore(v,true)}));
music.onpause=()=>{if(playing){playing=false;still=true;release();sync();updateSound(0)}};
music.onended=()=>{stopSong();pointTo(0);sync()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stopSong()});
window.addEventListener('keydown',e=>{
 if(window.inRiverFilm||!scoring||e.metaKey||e.ctrlKey||e.altKey)return;
 let k=e.key.toLowerCase();if(k==='f'||k==='.'||k==='0'){
 e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
 if(k==='f')toggleSong();else if(k==='.'){stopSong();for(let z=0;z<10;z++)tick();pointTo(concert+1/24)}else pointTo(0)
 }else if(['w','s','a','d','arrowleft','arrowright','arrowup','arrowdown','r','l','enter'].includes(k)){relinquish();if(!playing)startSong()}
},true);
view.addEventListener('pointerdown',()=>{if(scoring&&screenMode){relinquish();if(!playing)startSong()}},true);
for(let el of [$('map'),$('wild'),$('angle'),$('verb'),$('arm'),$('auto'),$('spots'),$('tools')])el.addEventListener('click',event=>{if(event.target.closest('#callbacks')||event.target.id==='braceLid')return;if(scoring){relinquish();if(!playing)startSong()}},true);

// For long jumps the story clock advances in interruptible blocks. Leave the last
// completed picture up and put progress only in the external transport strip.
let mounting=null;
function moveScore(at,play=false){
 at=clamp(at,0,endSong-.001);
 const length=at<stageTime?at:at-stageTime;
 mounting=null;
 if(length<1.25){
   pointTo(at);if(play&&!playing)startSong();return
 }
 if(playing)stopSong();
 if(play)initTrack();
 if(at<stageTime)catchStage(0);
 let job=mounting={at,play};
 const block=()=>{
  if(job!==mounting)return;
  let start=performance.now();
  do{catchStage(Math.min(at,stageTime+.095))}while(stageTime<at-1/480&&performance.now()-start<24);
  if(stageTime<at-1/480){
    $('transport').textContent=(job.play?'Ⅱ ':'▶ ')+Math.floor(stageTime*100/job.at)+'%';
    setTimeout(block,1);return
  }
  mounting=null;pointTo(at);sync();if(job.play)startSong()
 };
 block()
}
api.resetStory=()=>{if(!scoring&&!mounting)catchStage(0)};
const castRoster=[
 ['Radio frog','Radio',.57,.094],['Hellbender','Hellbender',.86,.04],
 ['Mink','Mink',1.21,.135],['Wampus','Wampus',4.3,.67],['Bear','Bear',3.4,.87],
 ['Cougar','Cougar',3.2,.52],['Mallards','Duck',1,.03],['Crum','Kick',3.6,0],
 ['Chip','Chip',2.43,-.26],['Still','Still',5.1,.01],['Jar','Jar',.57,0],
 ['Swinging bridge','Bridge',9,0],['Ripper','Tooth',3.7,.3],['Corn','Corn',3.32,.13],
 ['Porch','Porch',8,.21],['Sled','Sled',6.45,0]
];
for(let [name,id,size,birdHeight] of castRoster)if(subjects[id])api.animals.push({name,root:subjects[id],size,birdHeight,story:true});
const casts=api.animals.filter(a=>a.story);

function fieldControls(){
 let group=document.createElement('section');group.id='callbacks';
 group.innerHTML='<h2>Little River</h2><div id="district"></div><h2>Field lens</h2><div id="fieldRoster"></div>';
 $('spots').prepend(group);
 for(let a of casts)button('fieldRoster',a.name,()=>{live();gotoSpot(a);closePanel()});
}

const screenTests=new URLSearchParams(location.search);
const actOffset=[0,12.4,43.746,67.16,118];
// The 30 Hz contact strip is a visual inspection, not a new branch of the simulation.
// Store articulated transforms instead of calling pose() (it also advances working gear).
const snapProps='x z yaw v side angular alt road vy bankVel noseVel roll tilt steer turn curl stick lift wear travel pressed pull lastJ traction'.split(' ');
const rigNodes=(()=>{
 const set=new Set([crusher,bin,binLid,load,skip,...tires,...loose.map(p=>p.root)]);
 for(const m of bodies){
   set.add(m.root);m.root.traverse(o=>{if(o.isGroup||o.userData.door||m.i<3)set.add(o)});
   for(const o of m.wheels||[])set.add(o)
 }
 return [...set].filter(o=>o?.isObject3D)
})();
function freshRecord(){
 return {frame:-1,vec:new Float64Array(bodies.length*snapProps.length),parts:new Float64Array(rigNodes.length*11),
 parents:[],matrices:new Map(),links:new Float64Array(33),rng:new Float64Array(6),
 glass:[],cage:new Float64Array(bodies.length*119),eye:new V(),target:new V()}
}
const manual=new Array(600),liveHead=freshRecord();
let reviewingManual=false,manualPainting=false,reviewIndex=-1,reviewImage='';
function snapYard(rec){
 rec.rig=driver;rec.clock=clock;rec.rng.set(streams.snapshot());
 rec.eye.copy(camera.position);rec.target.copy(focus);rec.fov=camera.fov;rec.near=camera.near;rec.aperture=aperture;
 rec.shake=impact;rec.force=baler.force;rec.phase=baler.phase;
 rec.span=chain.span;rec.tension=chain.tension;rec.rope=ropeView.visible;
 cableNodes.forEach((p,k)=>p.toArray(rec.links,3*k));
 rec.matrices.clear();
 rigNodes.forEach((o,j)=>{
   let k=11*j;
   o.position.toArray(rec.parts,k);o.quaternion.toArray(rec.parts,k+3);o.scale.toArray(rec.parts,k+7);
   rec.parts[k+10]=+o.visible;rec.parents[j]=o.parent;
   if(!o.matrixAutoUpdate)rec.matrices.set(o,o.matrix.clone())
 });
 let n=0,p=0;
 bodies.forEach((m,j)=>{
   for(const k of snapProps)rec.vec[n++]=m[k]??NaN;
   const c=m.cage;if(!c)return;
   rec.cage[p++]=c.squeeze;
   for(const node of c.nodes){node.p.toArray(rec.cage,p);p+=3}
   for(const list of [c.dentMat,c.dentForce])for(const v of list.value){v.toArray(rec.cage,p);p+=4}
   const chips=c.chips;
   if(chips?.visible&&chips.count){
    const len=chips.count*16;
    if(rec.glass[j]?.length!==len)rec.glass[j]=new Float32Array(len);
    rec.glass[j].set(chips.instanceMatrix.array.subarray(0,len))
   }else rec.glass[j]=null
 })
}
function recordFrame(i){
 reviewingManual=false;
 const rec=manual[i%600]??=freshRecord();
 rec.frame=i;snapYard(rec);
 oldest=highFrame===i-1?Math.max(oldest,1,i-599):i;highFrame=i
}
const liveOrder=new Map();
function showYard(r){
 driver=r.rig;clock=r.clock;impact=r.shake;baler.phase=r.phase;baler.force=r.force;
 chain.span=r.span;chain.tension=r.tension;ropeView.visible=r.rope;
 const rope=ropeView.geometry.attributes.position;
 cableNodes.forEach((p,k)=>{p.fromArray(r.links,3*k);rope.setXYZ(k,p.x,p.y,p.z)});
 rope.needsUpdate=true;if(r.rope)drawLinks();
 rigNodes.forEach((o,j)=>{
   let k=11*j,owner=r.parents[j];
   if(o.parent!==owner){
     if(r!==liveHead)liveOrder.set(o,o.parent?.children.indexOf(o));
     o.parent?.remove(o);owner?.add(o)
   }
   o.visible=!!r.parts[k+10];o.position.fromArray(r.parts,k);o.quaternion.fromArray(r.parts,k+3);o.scale.fromArray(r.parts,k+7);
   o.matrixAutoUpdate=!r.matrices.has(o);
   if(o.matrixAutoUpdate)o.updateMatrix();else o.matrix.copy(r.matrices.get(o));
   o.matrixWorldNeedsUpdate=true
 });
 let n=0,p=0;
 bodies.forEach((m,j)=>{
   for(const k of snapProps){const val=r.vec[n++];if(Number.isFinite(liveHead.vec[n-1])&&Number.isFinite(val))m[k]=val}
   const c=m.cage;if(!c)return;
   const amount=r.cage[p++];let changed=c.squeeze!==amount||amount>0;
   for(const node of c.nodes){
     const v=node.p;
     if(v.x!==r.cage[p]||v.y!==r.cage[p+1]||v.z!==r.cage[p+2])changed=true;
     v.fromArray(r.cage,p);p+=3
   }
   for(const list of [c.dentMat,c.dentForce])for(const v of list.value){v.fromArray(r.cage,p);p+=4}
   if(r===liveHead)c.endReview();else if(changed)c.reviewSkin(amount);
   if(c.chips){
    const b=r.glass[j];c.chips.visible=!!b;c.chips.count=b?b.length/16:0;
    if(b){c.chips.instanceMatrix.array.set(b);c.chips.instanceMatrix.needsUpdate=true}
   }
 });
 if(r===liveHead&&liveOrder.size){
   for(const [o,index] of Array.from(liveOrder).reverse()){
     const siblings=o.parent?.children;
     if(!siblings||index==null)continue;
     siblings.splice(siblings.indexOf(o),1);siblings.splice(index,0,o)
   }
   liveOrder.clear()
 }
 scene.updateMatrixWorld(true)
}
let reviewYaw=0,reviewPitch=0,reviewZoom=1;
function reviewLens(){
 const r=manual[reviewIndex%600],d=r.eye.clone().sub(r.target);
 if(d.lengthSq()<.01)d.set(6,3,7);
 const s=new T.Spherical().setFromVector3(d);
 s.theta+=yaw-reviewYaw;s.phi=clamp(s.phi-pitch+reviewPitch,.06,2.8);s.radius*=zoom/reviewZoom;
 camera.position.setFromSpherical(s).add(r.target);camera.fov=r.fov;camera.near=r.near;
 focus.copy(r.target);camera.lookAt(focus);camera.rotateZ(impact*.013*sin(46*clock));camera.updateProjectionMatrix()
}
function paintReview(){
 const r=manual[reviewIndex%600];if(!r||r.frame!==reviewIndex){reviewingManual=false;return}
 const id=[reviewIndex,view.width,view.height,yaw,pitch,zoom,aperture].join('/');
 if(id===reviewImage)return;
 snapYard(liveHead);const q=camera.quaternion.clone();
 manualPainting=true;
 try{
   showYard(r);draw(0);sync();reviewImage=id
 }finally{
   showYard(liveHead);streams.restore(liveHead.rng);
   camera.position.copy(liveHead.eye);camera.quaternion.copy(q);focus.copy(liveHead.target);
   camera.fov=liveHead.fov;camera.near=liveHead.near;camera.updateProjectionMatrix();camera.updateMatrixWorld();
   manualPainting=false
 }
}
function manualSeek(i){
 i=clamp(Math.round(i),oldest,highFrame);const r=manual[i%600];if(!r||r.frame!==i)return;
 if(!reviewingManual){reviewYaw=yaw;reviewPitch=pitch;reviewZoom=zoom}
 reviewImage='';still=reviewingManual=true;reviewIndex=i;release();updateSound(0);paintReview()
}

function auditionAt(id,play=true){
 audition=id;quarter=-1;solo=null;release();ownInputs=true;
 if(!scoring){live();scoring=true}
 screenMode=api.songVisit=true;running=false;
 if(id===5||id===11||id===12){
  reset();poseAt(garage,20,-42,-pi/2);poseAt(dead,33,-42,-pi/2);poseAt(machines[5],-29,9,pi/2);
  if(id===11){poseAt(runner,0,-82,pi,0);engagePress()}if(id===12)poseAt(runner,0,-100,pi,0)
 }
 closePanel();sync();moveScore(arcs[id-1],play)
}
function testTools(){
 const group=document.createElement('section');group.id='callbacks';group.innerHTML='<h2>Auditions</h2><div id="auditions"></div><h2>Camera</h2><div id="angles"></div><h2>Action</h2><div id="proof"></div><h2>Yard</h2><div id="district"></div><p id="status"></p>';
 $('spots').prepend(group);
 names.forEach((name,i)=>button('auditions',String(i+1).padStart(2,'0')+' '+name,()=>auditionAt(i+1)).classList.toggle('lit',i+1===audition));
 for(const [i,txt] of ['Long','Low','Macro','Reverse'].entries())button('angles',txt,()=>{quarter=i;closePanel();coldFrame=''});
 const choose=()=>audition||arcs.findLastIndex(t=>concert>=t)+1;
 for(let [txt,delta] of [['−1',-1/24],['Contact',0],['+100 ms',.1],['After',2.65]])button('proof',txt,()=>{stopSong();moveScore(cueMarks[choose()-1]+delta);closePanel();coldFrame=''});
 button('proof','+1 frame',()=>{stopSong();pointTo(concert+1/24);closePanel();coldFrame=''});
 button('proof','Full song',()=>{audition=0;quarter=-1;resumeFilm();closePanel();startSong()});
 controlGates();
 $('status').textContent='RELEASE HELD · Android device check open'
}
function controlGates(){
 for(const [text,key] of [['Pry slate','pryNow'],['Cut flume','cut'],['Surge','surge'],['Unlatch','release'],['Pop cans','pop'],['Brace gate','locked'],['Brace flume','braced']]){
   button('district',text,e=>{E[key]=!E[key];e.target.classList.toggle('lit',E[key])}).classList.toggle('lit',!!E[key])
 }
 button('district','Firebox',e=>{E.firebox=E.firebox===0?1:0;e.target.textContent=E.firebox?'Firebox on':'Firebox off'});
}
const perfSamples=new Float32Array(90);let ps=0;
api.vsm={tripleVector:()=>({actuality:{frameMs:perfSamples[(ps+89)%90],draws:api.draws,triangles:api.triangles,sync:insects.R},capability:{ms:16.67,draws:190,triangles:320000},potentiality:{dpr:1.55,taps:32,coat:14}})};
function statusPhysics(){
 const v=api.vsm.tripleVector().actuality;
 return '\nCamera  '+(quarter<0?'Score':['Long','Low','Macro','Reverse'][quarter])+'\nBoiler  '+(E.pressure||0).toFixed(1)+' kPa\nDucks   '+(E.escaped||0)+' / 14\nBridge  '+(E.bridgeBroken?'down':'intact')+'\nLock    '+insects.R.toFixed(3)+'\nFrame   '+v.frameMs.toFixed(1)+' ms · '+(v.draws||0)+' draws'
}
const driveFromHost=(x=0,y=0)=>{relinquish();release();if(x||y)analog={x:110*x,y:-110*y};still=false};
const bridge=window.AhiyaBridge={canvas:view,state(){return {x:driver.x,z:driver.z,y:driver.root.position.y,yaw:driver.yaw,v:driver.v,rig:driver.name,mode:scoring?(screenMode?'screening':'drive'):'yard',time:concert,paused:still,shot:currentShot,take:activeTake?.n||0,night:api.night,bridge:!E.bridgeBroken,pen:!E.penOpen,escaped:E.escaped,pressure:E.pressure,view:angle,zoom,pitch,orbit:yaw}},act:{
 live(){relinquish();if(scoring&&!playing)startSong();still=false},exit:()=>{release();stopSong();closePanel()},steer:driveFromHost,look:(dx,dy)=>orbit(dx,dy),jump:()=>boost=1.35,say:t=>notify(String(t)),
 focus:id=>{const n=machines.findIndex(o=>o.name===id);if(n>=0){relinquish();pick(n)}else if(subjects[id]){resumeFilm();const row=sceneList.find(s=>shotMap[s[1]]?.[0]===id);if(row)pointTo(row[0])}},
 set(k,v){if(k==='time')pointTo(v);else if(k==='rig')bridge.act.focus(v);else if(k==='rain')earth.rain=!!v;else if(k==='paused'&&!!v!==still)scoring?toggleSong():pause();else if(['surge','locked','pop','cut','release','braced'].includes(k))E[k]=!!v},
 lean:n=>pitch=clamp(n,-1,1.35),restore(s){if(!s)return;bridge.act.focus(s.rig);if(s.mode==='screening')resumeFilm();if(Number.isFinite(s.time))pointTo(s.time);if(Number.isFinite(s.x+s.z))poseAt(driver,s.x,s.z,s.yaw,s.v);angle=s.view||0;zoom=s.zoom||1;pitch=s.pitch||0;yaw=s.orbit||0},
 warp(x,z,a=0){if(Number.isFinite(x+z)){relinquish();poseAt(driver,clamp(x,-110,110),clamp(z,-269,90),a)}},travel:id=>bridge.act.focus(id),expose:v=>aperture=clamp(v,0,1.5)
},menu:()=>machines.map(m=>({label:m.label,id:m.name,run:()=>bridge.act.focus(m.name)}))};

const options=screenTests;
 const chosenMix=options.get('mix');
 if(['clean','jaar_dub','vocoder','cutup','dichotic_cloak'].includes(chosenMix)){
  music.onerror=()=>{music.onerror=null;alt=false;music.src='./Rocky-Top-Little-River.mp3';music.playbackRate=1;notify('Original mix')};
  alt=true;music.src='./mixes/'+chosenMix+'.mp3';if(chosenMix==='jaar_dub')music.onloadedmetadata=()=>{if(alt)music.playbackRate=118.3/123.05}
 }
 catchStage(0);
let chosen=machines.findIndex(m=>m.name===options.get('rig'));pick(chosen<0?3:chosen);still=true;const yardLink=['rig','auto','walk','tour','animal','ride','take'].some(k=>options.has(k));if(!yardLink){api.songVisit=true;api.sentinel.wait=32;poseAt(garage,20,-42,-pi/2);poseAt(dead,33,-42,-pi/2);poseAt(machines[5],-29,9,pi/2);actors(0)} if(yardLink){scoring=screenMode=false;still=false}
if(options.has('auto'))autoStart();if(options.has('walk')){gotoSpot(sites[0]);walk()}
if(options.has('tour'))reel();
if(options.has('animal')){let id=options.get('animal').toLowerCase();let a=api.animals.find(a=>a.name.toLowerCase()===(id==='bird'?'cardinal':id));if(a)gotoSpot(a)}
if(options.has('ride')&&api.donkey)ride();
if(+options.get('take')>=1&&+options.get('take')<=10)begin(+options.get('take'));
if(+options.get('audition')>=1&&+options.get('audition')<=12)auditionAt(+options.get('audition'),false);
window.yard={filmShot,sceneList,cues,pointTo,seek,bridge,advance,draw,pick,reset,autoStart,gotoSpot,sites,api,machines,junk,renderer,scene,camera,photo,resize,simulate,earth,begin};
if(window.riverFilm){
 const back=document.createElement('button');
 back.id='titleSong';back.textContent='‹ Film';back.style.color='var(--cool)';
 $('titleSong').replaceWith(back);
 back.onclick=()=>{
  if(mounting)mounting=null;
  release();playing=false;still=true;updateSound(0);closePanel();window.goFilm()
 }
}
window.activateRiver=kind=>{
  if(window.riverRest){window.riverRest=false;requestAnimationFrame(loop)}
  const t=Math.min(endSong,music.currentTime||0);
  scoring=screenMode=true;ownInputs=kind==='live';playing=!music.paused;still=!playing;last=0;coldFrame='';
  if(kind==='drive')relinquish();else resumeFilm();
  resize();
  if(kind==='drive'){
   // Take control on this frame even after a long film seek. The story can
   // catch up in spare time without blocking the driver's physics loop.
   if(t<stageTime)catchStage(0);
   concert=lastSong=t;sync()
  }else if(Math.abs(t-stageTime)>1.25){moveScore(t,playing)}
  else{pointTo(t);sync()}
 };
sync();requestAnimationFrame(loop);
})();

