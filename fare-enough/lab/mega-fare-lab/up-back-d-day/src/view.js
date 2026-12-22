/* VIEW: renderer, sky, light, shadow, fog, horizon, lamps and the one post pass. Owner: Light.
   Everything here is drawing only, so the browser clock is allowed. In Node nothing below runs except D.look, which is inert data.

   D.look.time          number 0 morning .. 0.5 break .. 1 night, or assign a name: D.look.time='break'
   D.look.set(name,s)   change over s seconds
   D.look.focus         Vector3 the shadow map and the fine water mesh follow. If nobody writes it, it is worked out from the camera.
   D.look.quality       0..2. D.look.auto=true lets frame time choose it. ?quality=0..2 pins it.
   D.look.blur          tilt-shift on or off. D.look.focusY 0..1 is the height in the picture that stays sharp.
   D.look.night         0..1, D.look.lamps 0..1: read these to fade glows. D.look.u.uNight is the same as a shader uniform.
   D.look.wetBand(mat)  makes a MeshStandardMaterial dark and shiny below the real waterline (needs sea-view.js)
   Lamps: entity.lights = [{x,y,z,pitch?,yaw?}] in body-local metres, +Z forward. Craft and beasts get one at the front if they say nothing; lights=false means none. */
D.look=(()=>{
 const C=h=>new THREE.Color(h),V=(x,y,z)=>new THREE.Vector3(x,y,z).normalize();
 /* the three states. Colours are sRGB hex, blended in linear light. */
 const S=[
  {name:'morning',sunDir:V(-.62,.66,-.42),sun:C(0xfff0dc),sunI:1.9,sky:C(0xdde6ec),gnd:C(0x85745f),hemiI:2.15,env:.5,zen:C(0xb4babd),hor:C(0xd2d0c9),glow:C(0x38342c),cloud:.30,
   deep:C(0x3d4a4e),mid:C(0x6b7271),shal:C(0x8a7a63),foam:C(0xf4f3ee),glint:.10,near:70,far:430,exp:1.24,sat:1,night:0},
  {name:'break',sunDir:V(-.86,.27,-.36),sun:C(0xffe2c4),sunI:7.2,sky:C(0xb4c6d6),gnd:C(0x7a6a58),hemiI:1.65,env:.34,zen:C(0x8397a6),hor:C(0xdccab4),glow:C(0xc98a55),cloud:.55,
   deep:C(0x3a4c54),mid:C(0x637073),shal:C(0x8d7353),foam:C(0xeef2f4),glint:1.6,near:70,far:430,exp:1.08,sat:1.04,night:0},
  {name:'night',sunDir:V(.52,.62,-.5),sun:C(0x9db9ee),sunI:1.5,sky:C(0x4a6f96),gnd:C(0x202a3c),hemiI:.80,env:.10,zen:C(0x0a1826),hor:C(0x17323f),glow:C(0x16263a),cloud:.5,
   deep:C(0x0a2c37),mid:C(0x11404b),shal:C(0x24404c),foam:C(0x9fc6d2),glint:.8,near:60,far:330,exp:1.15,sat:1,night:1}];
 const now={};for(const k in S[0]){const v=S[0][k];now[k]=v&&v.clone?v.clone():v}
 let t=0,from=0,to=0,left=0,span=0;
 const num=v=>typeof v==='string'?Math.max(0,S.findIndex(s=>s.name===v))/2:D.clamp(+v||0);
 const L={states:S,now,focus:new THREE.Vector3(),sky:new THREE.Color(), // sky: the colour wet sand mirrors
  focusY:.5,quality:2,auto:true,blur:true,night:0,lamps:0,dirty:true,u:null,hooks:[],
  get time(){return t},set time(v){t=num(v);left=0;L.dirty=true},
  get name(){return S[Math.round(t*2)].name},
  set(v,sec=0){from=t;to=num(v);span=left=sec;if(!(sec>0)){t=to;left=0}L.dirty=true;return L},
  tick(dt){if(left>0){left=Math.max(0,left-dt);t=D.mix(from,to,D.sm(0,1,1-left/span));L.dirty=true}},
  blend(){const i=Math.min(1,Math.floor(t*2)),f=t*2-i,a=S[i],b=S[i+1];for(const k in a){const v=a[k];if(typeof v==='number')now[k]=D.mix(v,b[k],f);else if(v.isColor)now[k].copy(v).lerp(b[k],f);else if(v.isVector3)now[k].copy(v).lerp(b[k],f).normalize()}
   L.sky.copy(now.hor).lerp(now.zen,.55);L.night=now.night;L.lamps=D.sm(.35,.8,now.night)},
  wetBand(m){return m}};
 return L})();

/* GLSL shared by the dome, the water and the spray, so they can never disagree about the sky */
D.glsl={
 grade:`vec3 dGrade(vec3 c){ // keeps orange orange: straight line to .72, then a soft shoulder that slides toward white
  float p=max(c.r,max(c.g,c.b));if(p>.72){float d=.28,n=1.-d*d/(p+d-.72);c*=n/p;c=mix(c,vec3(n),1.-1./(.18*(p-n)+1.));}
  c=mix(c,c*c*(3.-2.*c),.16);return c;}`,
 sky:`uniform vec3 uZen,uHor,uGlow,uSunDir,uSunCol;uniform float uCloud,uNight,uT;uniform sampler2D uNoise;
 vec3 dSky(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.2));float s=max(dot(d,uSunDir),0.);
  float k=texture2D(uNoise,d.xz/(h+.22)*.045+vec2(uT*.0011,uT*.0004)).b;
  c*=1.+(k-.5)*uCloud*smoothstep(.0,.25,h);return c+uGlow*(s*s*s*.35+pow(s,40.)*.7);}`};

D.mod({name:'view',order:1,
 init(){
  if(!D.gfx)return;const L=D.look,canvas=this.canvas=document.getElementById('view');
  const chunk=THREE.ShaderChunk;chunk.tonemapping_pars_fragment=chunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',D.glsl.grade+'\nvec3 CustomToneMapping( vec3 color ) { return dGrade(color*toneMappingExposure); }');
  const R=D.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  R.toneMapping=THREE.CustomToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.info.autoReset=false;
  const scene=D.scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcccccc,70,430);D.camera=new THREE.PerspectiveCamera(28,1,.5,1200);D.camera.position.set(16,26,34);D.camera.lookAt(0,0,2);
  if(D.q.has('quality')){L.quality=D.clamp(+D.q.get('quality')|0,0,2);L.auto=false}
  this.noise();
  const n=L.now;L.u={uZen:{value:n.zen},uHor:{value:n.hor},uGlow:{value:n.glow},uSunDir:{value:n.sunDir},uSunCol:{value:new THREE.Color()},uAmb:{value:new THREE.Color()},uCloud:{value:0},uNight:{value:0},uLamps:{value:0},uT:{value:0},uNoise:{value:this.noiseTex},
   uFog:{value:new THREE.Vector2()},uLampP:{value:[new THREE.Vector3(),new THREE.Vector3()]},uLampD:{value:[new THREE.Vector3(0,-1,0),new THREE.Vector3(0,-1,0)]},uLampI:{value:new THREE.Vector2()},
   uShadow:{value:null},uShadowM:{value:new THREE.Matrix4()},uShadowTexel:{value:1/2048}};
  /* light */
  const s=D.sun=new THREE.DirectionalLight(0xffffff,2);s.castShadow=true;s.shadow.camera.near=1;s.shadow.camera.far=170;s.shadow.bias=-.0004;s.shadow.normalBias=.035;s.shadow.radius=2.2;
  this.hemi=new THREE.HemisphereLight(0xffffff,0x888888,1);scene.add(s,s.target,this.hemi);
  this.spots=[0,1].map(()=>{const q=new THREE.SpotLight(0xffe2b0,0,34,.40,.75,1.6);q.visible=false;scene.add(q,q.target);return q});
  this.dome();this.horizon();this.cones();this.makePost();
  this.pm=new THREE.PMREMGenerator(R);
  this.apply(true);
  const fit=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;this.w=w;this.h=h;D.camera.aspect=w/h;D.camera.updateProjectionMatrix();this.size();if(this.tl)D.render()}; // resizing clears the canvas, so draw at once
  new ResizeObserver(fit).observe(canvas);fit()},
 /* one 512 tile of drawing noise, made once on the GPU. r,g: cellular distance (0 on a cell wall) coarse and fine, b: cloud, a: ragged grain */
 noise(){
  const mk=frag=>{const rt=new THREE.WebGLRenderTarget(512,512,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});rt.texture.anisotropy=4;
   const m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;varying vec2 v;
   vec2 h2(vec2 p,float n){p=mod(p,n);vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+.013*n);q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
   float vn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i,n).x,h2(i+vec2(1,0),n).x,f.x),mix(h2(i+vec2(0,1),n).x,h2(i+vec2(1,1),n).x,f.x),f.y);}
   float fbm(vec2 u,float n){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(u*n,n);n*=2.;a*=.5;}return s/.97;}
   float cell(vec2 u,float n){vec2 p=u*n,i=floor(p),f=fract(p),mg,mr;float md=9.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h2(i+g,n)*.92,r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
    float e=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(x,y),o=h2(i+g,n)*.92,r=g+o-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}return e;}
   void main(){${frag}}`});
   const sc=new THREE.Scene();sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),m));const R=D.renderer,tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;R.setRenderTarget(rt);R.render(sc,new THREE.Camera());R.setRenderTarget(null);R.toneMapping=tm;m.dispose();return rt.texture};
  this.noiseTex=mk('vec2 w=vec2(fbm(v,7.),fbm(v+.37,7.))-.5;vec2 w2=vec2(fbm(v+.2,19.),fbm(v+.71,19.))-.5;gl_FragColor=vec4(min(1.,cell(v+w*.16+w2*.045,11.)*2.),min(1.,cell(v+w*.10+w2*.035,26.)*2.),smoothstep(.2,.8,fbm(v+w*.1,4.)),fbm(v+w*.03,23.));');
  /* rg: slope of small ripples, b: their height, a: long streaks along u */
  this.rippleTex=D.look.rippleTex=mk(`
   float e=1./512.;vec2 q[3];q[0]=v;q[1]=v+vec2(e,0.);q[2]=v+vec2(0.,e);float h[3];
   for(int i=0;i<3;i++){vec2 u=q[i];vec2 w=vec2(fbm(u,5.),fbm(u+.43,5.))-.5;float r=1.-abs(2.*fbm(vec2(u.x+w.x*.2,u.y)+w*.12,9.)-1.);h[i]=r*.62+fbm(u+w*.08,22.)*.38;}
   vec2 g=vec2(h[1]-h[0],h[2]-h[0])/e*.045;float s=0.,a=.5,n=4.;for(int i=0;i<5;i++){vec2 p=vec2(v.x*n,v.y*n*8.);vec2 I=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec2 A=vec2(mod(I.x,n),mod(I.y,n*8.)),B=vec2(mod(I.x+1.,n),mod(I.y+1.,n*8.));s+=a*mix(mix(h2(A,512.).x,h2(vec2(B.x,A.y),512.).x,f.x),mix(h2(vec2(A.x,B.y),512.).x,h2(B,512.).x,f.x),f.y);a*=.5;n*=2.;}
   gl_FragColor=vec4(clamp(g*.5+.5,0.,1.),h[0],s/.97);`)},
 dome(){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:true,fog:false,uniforms:D.look.u,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
   fragmentShader:D.glsl.sky+'varying vec3 vD;void main(){gl_FragColor=vec4(dSky(normalize(vD)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const d=this.domeMesh=new THREE.Mesh(new THREE.SphereGeometry(100,32,20),m);d.frustumCulled=false;d.renderOrder=-10;D.scene.add(d)},
 /* two grey work ships far out, and low mist lying on the water in front of them */
 horizon(){
  const box=(a,w,h,d,x,y,z)=>a.push(new THREE.BoxGeometry(w,h,d).translate(x,y,z)),merge=a=>{const p=[];for(const g of a)p.push(...g.toNonIndexed().attributes.position.array);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g};
  const a=[],b=[];
  box(a,46,4.6,8,0,1.6,0);box(a,9,2.2,7,19,4.9,0);box(a,11,5,7,-9,6.2,0);box(a,7,3.4,6,-10,10.2,0);box(a,2.6,6,2.6,-3,8.4,0);box(a,.8,13,.8,-9,17,0);box(a,5,.5,.5,-9,20,0);box(a,1,8,1,12,7,0);
  box(b,40,3.4,8,0,1.2,0);box(b,8,6.5,7,-14,5.8,0);box(b,2.2,4.5,2.2,-15,11,0);box(b,.7,11,.7,-11,13,0);box(b,.8,9,.8,4,7,0);box(b,10,.6,.6,8,11,0);box(b,.8,7,.8,15,6,0);
  this.shipMat=new THREE.MeshBasicMaterial({color:0x7d858a,fog:false});this.ships=[merge(a),merge(b)].map((g,i)=>{const m=new THREE.Mesh(g,this.shipMat);m.position.set(i?120:-86,0,i?640:560);m.rotation.y=i?.25:-.12;D.scene.add(m);return m});
  const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.attributes.position=q.attributes.position;g.attributes.uv=q.attributes.uv;
  const o=[],r=D.makeRng(7);for(let i=0;i<7;i++)o.push((r()-.5)*420,1.2+r()*2,170+i*52,r()*9);g.setAttribute('o',new THREE.InstancedBufferAttribute(new Float32Array(o),4));g.instanceCount=7;
  this.mist=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:D.look.u,
   vertexShader:'attribute vec4 o;varying vec2 v;varying float k;uniform float uT;void main(){v=uv;k=o.w;float x=o.x+mod(uT*.8+o.w*40.,460.)-230.;vec3 c=vec3(x,o.y+5.,o.z);vec3 rt=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);gl_Position=projectionMatrix*viewMatrix*vec4(c+normalize(rt)*position.x*230.+vec3(0.,position.y*15.,0.),1.);}',
   fragmentShader:'uniform vec3 uHor;uniform sampler2D uNoise;uniform float uT;varying vec2 v;varying float k;void main(){vec2 p=v*2.-1.;float n=texture2D(uNoise,vec2(v.x*.7+k,v.y*.12+k*.3+uT*.002)).b;float a=(1.-p.x*p.x)*exp(-p.y*p.y*5.)*(1.-p.y*p.y)*n*.55;gl_FragColor=vec4(uHor*1.03,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  this.mist.frustumCulled=false;this.mist.renderOrder=6;D.scene.add(this.mist)},
 /* lamp beams you can see in damp air: one instanced cone, no lighting cost by day because it is hidden */
 cones(){
  const g=new THREE.CylinderGeometry(3.1,.09,13,20,1,true).rotateX(Math.PI/2).translate(0,0,6.5);
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:D.look.u,
   vertexShader:'varying float vL,vE;void main(){vL=position.z/13.;vec4 w=instanceMatrix*vec4(position,1.);vec3 n=normalize(mat3(instanceMatrix)*vec3(normal.xy,0.));vE=abs(dot(n,normalize(cameraPosition-w.xyz)));gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:'uniform float uLamps;varying float vL,vE;void main(){float a=pow(clamp(vE,0.,1.),1.6)*pow(max(0.,1.-vL),1.7)*(.10+.5*exp(-vL*9.));gl_FragColor=vec4(vec3(1.,.86,.62)*a*uLamps,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const c=this.coneMesh=new THREE.InstancedMesh(g,m,10);c.frustumCulled=false;c.renderOrder=7;c.visible=false;D.scene.add(c)},
 /* tone, grain, vignette and tilt-shift in one pass */
 makePost(){
  const gl=D.renderer.getContext();this.canPost=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
  this.pm2=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{t:{value:null},px:{value:new THREE.Vector2()},r:{value:0},fy:{value:.5},ex:{value:1},s:{value:0},sat:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:D.glsl.grade+`uniform sampler2D t;uniform vec2 px;uniform float r,fy,ex,s,sat;varying vec2 v;
   void main(){float k=abs(v.y-fy);k=smoothstep(.20,.62,k)*r;vec3 c=texture2D(t,v).rgb;
    if(k>.35){ // eight taps on a spiral; brights are held down so they do not sparkle
     c=min(c,3.);for(int i=0;i<8;i++){float a=float(i)*2.39996+.6,q=sqrt((float(i)+.7)/8.);c+=min(texture2D(t,v+vec2(cos(a),sin(a))*q*k*px).rgb,3.);}c/=9.;}
    c=dGrade(c*ex);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
    vec2 q=v-.5;c*=1.-dot(q,q)*.42;gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    float n=fract(sin(dot(gl_FragCoord.xy+s,vec2(12.9898,78.233)))*43758.5453);gl_FragColor.rgb+=(n-.5)*.022;}`});
  this.ps=new THREE.Scene();const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.pm2);m.frustumCulled=false;this.ps.add(m);this.pc=new THREE.Camera()},
 /* sizes that depend on quality */
 size(){
  const R=D.renderer,q=this.q=D.look.quality;if(!this.w)return;const dpr=self.devicePixelRatio||1;R.setPixelRatio(q===2?Math.min(dpr,2):q===1?Math.min(dpr,1.5):Math.min(dpr,1.15));R.setSize(this.w,this.h,false);
  const s=D.sun.shadow,n=q===2?2048:1024;if(s.mapSize.x!==n){s.mapSize.set(n,n);if(s.map){s.map.dispose();s.map=null}}
  this.rt?.dispose();this.rt=null;const b=R.getDrawingBufferSize(new THREE.Vector2());if(this.canPost&&q>0)this.rt=new THREE.WebGLRenderTarget(b.x,b.y,{type:THREE.HalfFloatType,samples:q===2?4:2});
  this.pm2.uniforms.px.value.set(1/b.x,1/b.y);this.px=b.y/700},
 /* copy the blended state into lights, fog and uniforms */
 apply(force){
  const L=D.look;if(!L.dirty&&!force)return;L.dirty=false;L.blend();const n=L.now,u=L.u,s=D.sun;
  s.color.copy(n.sun);s.intensity=n.sunI;this.hemi.color.copy(n.sky);this.hemi.groundColor.copy(n.gnd);this.hemi.intensity=n.hemiI;
  D.scene.fog.color.copy(n.hor);D.scene.fog.near=n.near;D.scene.fog.far=n.far;D.renderer.toneMappingExposure=n.exp;
  u.uCloud.value=n.cloud;u.uNight.value=n.night;u.uLamps.value=L.lamps;u.uFog.value.set(n.near,n.far);u.uSunCol.value.copy(n.sun).multiplyScalar(n.sunI/Math.PI);
  u.uAmb.value.copy(n.sky).multiplyScalar(.82).add(new THREE.Color().copy(n.gnd).multiplyScalar(.18)).multiplyScalar(n.hemiI/Math.PI*1.25);
  this.shipMat.color.copy(n.hor).multiplyScalar(n.night>.5?.55:.68).lerp(n.zen,.25);
  const lit=L.lamps>0;for(const q of this.spots)q.visible=lit;this.coneMesh.visible=lit;
  /* a tiny painted sky for reflections in plastic and wet iron; remade a few times during a change, never per frame */
  const now=performance.now();if(force||!this.envAt||now-this.envAt>600)this.env();else this.envLate=true},
 env(){
  this.envAt=performance.now();this.envLate=false;const n=D.look.now,W=32,H=16,d=new Float32Array(W*H*4),c=new THREE.Color(),v=new THREE.Vector3();
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const el=((j+.5)/H-.5)*Math.PI,az=((i+.5)/W-.5)*2*Math.PI;v.set(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az));const h=v.y;
   if(h>0){c.copy(n.hor).lerp(n.zen,1-Math.exp(-h*3.2));const s=Math.max(0,v.dot(n.sunDir));c.r+=n.glow.r*s*s*s;c.g+=n.glow.g*s*s*s;c.b+=n.glow.b*s*s*s;c.multiplyScalar(1+.5*D.sm(.55,.95,h))}else c.copy(n.gnd).multiplyScalar(.45).lerp(n.hor,Math.exp(h*14)*.6);
   const k=(j*W+i)*4;d[k]=c.r*n.env*1.6;d[k+1]=c.g*n.env*1.6;d[k+2]=c.b*n.env*1.6;d[k+3]=1}
  const t=new THREE.DataTexture(d,W,H,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.needsUpdate=true;const old=this.envRT;this.envRT=this.pm.fromEquirectangular(t);D.scene.environment=this.envRT.texture;old?.dispose();t.dispose()},
 frame(dt){if(!D.scene)return;D.look.tick(dt);D.look.u.uT.value=D.time},
 lampsUpdate(){
  const L=D.look;if(!(L.lamps>0))return;const list=[],M=new THREE.Matrix4(),Q=new THREE.Quaternion(),q2=new THREE.Quaternion(),E=new THREE.Euler(),one=new THREE.Vector3(1,1,1);
  for(const e of D.entities){if(e.lights===false||e.alive===false||e.sunk)continue;let l=e.lights;if(!Array.isArray(l)){if(!l&&e.kind!=='craft'&&e.kind!=='beast'||!e.body)continue;const s=e.body.size;l=e.kind==='craft'?[{x:-s.x*.42,y:s.y*.75,z:s.z*.5+.3,pitch:.2}]:[{x:s.x*.3,y:.1,z:s.z*.5},{x:-s.x*.3,y:.1,z:s.z*.5}]}
   const pos=e.body?e.body.pos:e.pos;if(e.body)Q.copy(e.body.quat);else Q.setFromEuler(E.set(0,e.yaw||0,0));
   for(const k of l){const p=new THREE.Vector3(k.x||0,k.y||0,k.z||0).applyQuaternion(Q).add(pos),r=Q.clone().multiply(q2.setFromEuler(E.set(k.pitch??.13,k.yaw||0,0,'YXZ')));list.push({p,r,d:p.distanceToSquared(L.focus)-(e===D.active?900:0)})}}
  list.sort((a,b)=>a.d-b.d);const c=this.coneMesh,n=c.count=Math.min(10,list.length);for(let i=0;i<n;i++)c.setMatrixAt(i,M.compose(list[i].p,list[i].r,one));c.instanceMatrix.needsUpdate=true;
  this.spots.forEach((s,i)=>{const l=list[i];s.intensity=l?95*L.lamps:0;L.u.uLampI.value.setComponent(i,l?95*L.lamps:0);if(!l)return;const d=new THREE.Vector3(0,0,1).applyQuaternion(l.r);s.position.copy(l.p);s.target.position.copy(l.p).addScaledVector(d,8);L.u.uLampP.value[i].copy(l.p);L.u.uLampD.value[i].copy(d)})},
 /* shadow box: centred on the focus, sized by how much ground the lens takes in, snapped to its own texels so edges do not crawl */
 shadowFit(){
  const L=D.look,s=D.sun,cam=D.camera,f=L.focus,dist=cam.position.distanceTo(f),half=D.clamp(dist*Math.tan(cam.fov*Math.PI/360)*Math.max(1.25,cam.aspect)*1.45,12,46),c=s.shadow.camera;
  const H=Math.ceil(half/4)*4;if(c.right!==H){c.left=c.bottom=-H;c.right=c.top=H;c.updateProjectionMatrix()}
  const d=L.now.sunDir,tex=2*H/s.shadow.mapSize.x,r=(this._r??=new THREE.Vector3()).crossVectors({x:0,y:1,z:0},d).normalize(),u=(this._u??=new THREE.Vector3()).crossVectors(d,r),a=f.dot(r),b=f.dot(u),da=Math.round(a/tex)*tex-a,db=Math.round(b/tex)*tex-b;
  s.target.position.copy(f).addScaledVector(r,da).addScaledVector(u,db);s.position.copy(s.target.position).addScaledVector(d,80);
  s.shadow.radius=2.2;L.u.uShadowTexel.value=1/s.shadow.mapSize.x},
 focus(){ // if nobody else writes D.look.focus, look where the camera looks
  const f=D.look.focus,l=this._last;if(l&&!f.equals(l))this.given=true;if(this.given){(this._last??=new THREE.Vector3()).copy(f);return}
  const c=D.camera,d=(this._d??=new THREE.Vector3());c.getWorldDirection(d);const t=d.y<-.03?Math.min(90,c.position.y/-d.y):45;f.copy(c.position).addScaledVector(d,t);f.y=0;(this._last??=new THREE.Vector3()).copy(f)},
 /* frame time decides quality. A step up that fails is not tried again. */
 adapt(){
  const L=D.look,t=performance.now(),dt=t-(this.tl||t);this.tl=t;if(L.quality!==this.q){this.size();this.ema=0;this.hold=t+1500}
  if(!L.auto||D.manual||dt<=0||dt>250||t<(this.hold||t+0)){this.hold??=t+2500;return}
  this.ema=this.ema?this.ema+(dt-this.ema)*.05:dt;
  if(this.ema>24&&L.quality>0){if(this.rose===L.quality)this.cap=L.quality-1;L.quality--}else if(this.ema<17.4&&L.quality<(this.cap??2)&&t>this.hold+9000){L.quality++;this.rose=L.quality}},
 warm(){ // compile the night versions of every material at load, so nightfall does not stutter
  this.warmed=true;if(this.spots[0].visible)return;for(const s of this.spots)s.visible=true;const rt=this.rt;D.renderer.setRenderTarget(rt);D.renderer.compile(D.scene,D.camera);D.renderer.setRenderTarget(null);for(const s of this.spots)s.visible=false}
});
D.render=()=>{
 const V=D.mods.find(m=>m.name==='view'),R=D.renderer,L=D.look;if(!V||!R)return;V.adapt();V.apply();if(V.envLate&&performance.now()-V.envAt>600)V.env();V.focus();V.shadowFit();V.lampsUpdate();
 if(!V.warmed&&D.q.get('warm')!=='0'&&!D.manual)V.warm();
 for(const f of L.hooks)f();
 R.info.reset();R.shadowMap.autoUpdate=L.quality>0||!((V.n=(V.n|0)+1)&1);
 L.u.uShadow.value=D.sun.shadow.map?D.sun.shadow.map.texture:null;D.sun.updateMatrixWorld();D.sun.target.updateMatrixWorld();D.sun.shadow.updateMatrices(D.sun);L.u.uShadowM.value.copy(D.sun.shadow.matrix);
 if(V.rt){const u=V.pm2.uniforms;R.setRenderTarget(V.rt);R.render(D.scene,D.camera);R.setRenderTarget(null);u.t.value=V.rt.texture;u.r.value=L.blur?(L.quality===2?4.2:3.2)*V.px:0;u.fy.value=L.focusY;u.ex.value=L.now.exp;u.sat.value=L.now.sat;u.s.value=(performance.now()*.06|0)%97;R.shadowMap.autoUpdate=false;R.render(V.ps,V.pc)}
 else R.render(D.scene,D.camera)};
