/* SEA VIEW: draws the water that sea.js computes. It has no waves of its own. Owner: Light.
   Shoreward of z=57 the surface comes from D.sea.field, uploaded each frame. Seaward of z=65 it comes from the same tables of waves
   sea.js uses offshore (D.sea.waves), summed on a coarse grid each frame. Between the two it crosses over the same rows sample() does.
   A small ripple texture is added to the shading only. It never moves the surface, so boats and picture agree.
   D.seaView.texA (rgba16f: surface height, signed depth, u, w) and texB (r foam) are free for other shaders. */
D.seaView={texA:null,texB:null,rect:null,lids:true};
D.mod({name:'sea-view',order:60,
 init(){if(!D.scene)return;this.build();D.look.hooks.push(()=>this.draw())},
 frame(){this.fresh=true},
 build(){
  const f=D.sea.field,N=this.N=f?f.N:192,dx=this.dx=f?f.dx:.5,x0=this.x0=f?f.x0:-48,z0=this.z0=f?f.z0:-30;
  this.half=halfTable();this.a=new Uint16Array(N*N*4);this.b=new Uint8Array(N*N*4);this.was=new Uint8Array(N).fill(1);
  const tex=(d,t,n,m=n)=>{const x=new THREE.DataTexture(d,n,m,THREE.RGBAFormat,t);x.minFilter=x.magFilter=THREE.LinearFilter;x.needsUpdate=true;return x};
  this.tA=D.seaView.texA=tex(this.a,THREE.HalfFloatType,N);this.tB=D.seaView.texB=tex(this.b,THREE.UnsignedByteType,N);D.seaView.rect=new THREE.Vector4(x0,z0,1/(N*dx),1/N);
  /* bed outside the solved square, once, 4 m apart: depth there changes only with the tide */
  const M=this.M=96,bd=new Uint16Array(M*M*4);this.ox=-192;this.oz=-100;this.os=4;for(let j=0;j<M;j++)for(let i=0;i<M;i++)bd[(j*M+i)*4]=this.toHalf(D.beachProfile(this.ox+(i+.5)*4,this.oz+(j+.5)*4));this.tBed=tex(bd,THREE.HalfFloatType,M);
  /* swell outside, summed on the CPU: 32 x 104 points, 12 m apart along the crests and 2 m apart across them */
  this.KX=32;this.KZ=104;this.o=new Uint16Array(this.KX*this.KZ*4);this.tO=tex(this.o,THREE.HalfFloatType,this.KX,this.KZ);
  const u=this.u=Object.assign({},D.look.u,{uA:{value:this.tA},uB:{value:this.tB},uBed:{value:this.tBed},uO:{value:this.tO},uR:{value:D.seaView.rect},uORect:{value:new THREE.Vector4(this.ox,this.oz,1/(M*4),0)},uChop:{value:[new THREE.Vector4(),new THREE.Vector4()]},
   uRipple:{value:D.look.rippleTex},uLevel:{value:0},uC:{value:new THREE.Vector2()},
   uDeep:{value:D.look.now.deep},uMid:{value:D.look.now.mid},uShal:{value:D.look.now.shal},uFoamC:{value:D.look.now.foam},uGlint:{value:1}});
  /* one grid: half a metre apart round the focus, then each step 13% wider out to the horizon */
  const line=(n,lo,hi)=>{const a=[];for(let i=-n;i<=n;i++)a.push(i*.5);let s=.5,p=n*.5;while(p<hi){s*=1.13;p+=s;a.push(p)}s=.5;p=-n*.5;while(p>-lo){s*=1.13;p-=s;a.unshift(p)}return a};
  const X=line(46,760,760),Z=line(50,90,900),P=new Float32Array(X.length*Z.length*3),I=new Uint32Array((X.length-1)*(Z.length-1)*6);let k=0;
  for(const z of Z)for(const x of X){P[k++]=x;P[k++]=0;P[k++]=z}k=0;for(let j=0;j<Z.length-1;j++)for(let i=0;i<X.length-1;i++){const a=j*X.length+i,b=a+X.length;I[k++]=a;I[k++]=b;I[k++]=a+1;I[k++]=a+1;I[k++]=b;I[k++]=b+1}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(I,1));this.tris=I.length/3;
  const m=this.mat=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,premultipliedAlpha:true,side:THREE.DoubleSide,vertexShader:VS,fragmentShader:FS});
  const w=this.mesh=new THREE.Mesh(g,m);w.frustumCulled=false;w.renderOrder=3;D.scene.add(w);
  /* Lids: an unseen sheet across each open hull at gunwale height, written to depth only, so the sea is not drawn inside a dry well */
  this.lidMat=new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide});this.lids=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),this.lidMat,16);this.lids.frustumCulled=false;this.lids.renderOrder=2;this.lidMat.transparent=true;D.scene.add(this.lids);
  this.wet()},
 toHalf(v){const h=this.half;h.f[0]=v;const x=h.u[0],e=x>>>23;return h.base[e]+((x&0x7fffff)>>h.shift[e])},
 upload(){
  const f=D.sea.field,N=this.N,n=N*N,a=this.a,b=this.b,H=this.half,F=H.f,U=H.u,base=H.base,shift=H.shift;
  const put=(i,v)=>{F[0]=v;const x=U[0],e=x>>>23;a[i]=base[e]+((x&0x7fffff)>>shift[e])};
  let h,hu,hv,B,foam;if(f){({h,hu,hv,B,foam}=f)}else{ // stub sea: sample it at half rate, enough to see something
   const s=this.s??={h:new Float32Array(n),hu:new Float32Array(n),hv:new Float32Array(n),B:new Float32Array(n),foam:new Float32Array(n)},o={};({h,hu,hv,B,foam}=s);for(let j=0,i=0;j<N;j++)for(let k=0;k<N;k++,i++){D.sea.sample(this.x0+(k+.5)*this.dx,this.z0+(j+.5)*this.dx,o);h[i]=o.depth;B[i]=o.bed;hu[i]=o.u*o.depth;hv[i]=o.w*o.depth;foam[i]=o.foam}}
  const wet=.004;
  /* Rows with no water in or beside them are written about once a second. Flow and foam are smooth, so they refresh on alternate rows. */
  const any=this.any??=new Uint8Array(N+2),turn=this.turn=D.tick<this.last||D.tick>this.last+8?1:(this.turn|0)+1;this.last=D.tick; // after a jump in time everything is written
  for(let j=0;j<N;j++){let w=0;for(let i=j*N,e=i+N;i<e;i++)if(h[i]>wet){w=1;break}any[j+1]=w}
  for(let j=0;j<N;j++){if(turn>2&&!(any[j]|any[j+1]|any[j+2])&&!this.was[j]&&(j+turn)%60)continue;this.was[j]=any[j+1];const slow=turn<3||(j+turn)&1;for(let k=0,i=j*N;k<N;k++,i++){const hi=h[i];let e,d,q=0;
   if(hi>wet){e=B[i]+hi;d=hi;q=1/hi}else{ // dry: carry the neighbours' surface under the sand, so the edge crosses between cells instead of along them
    let s=0,c=0;if(k>0&&h[i-1]>wet){s+=B[i-1]+h[i-1];c++}if(k<N-1&&h[i+1]>wet){s+=B[i+1]+h[i+1];c++}if(j>0&&h[i-N]>wet){s+=B[i-N]+h[i-N];c++}if(j<N-1&&h[i+N]>wet){s+=B[i+N]+h[i+N];c++}
    e=c?s/c:B[i]-.08;d=e-B[i];if(d>-.004){d=-.004;e=B[i]+d}else if(d<-.12){d=-.12;e=B[i]+d}}
   const fo=foam[i],r=i*4;put(r,e);put(r+1,d);if(slow){put(r+2,hu[i]*q);put(r+3,hv[i]*q);b[r]=fo>1?255:fo*255}}}
  this.tA.needsUpdate=this.tB.needsUpdate=true},
 outer(){
  const W=D.sea.waves,X=this.KX,Z=this.KZ,O=this.o,ch=D.sea.chop,T=D.sea.time??D.time,u=this.u,q=Math.min(1,.4+.6*(D.sea.surf??1));
  for(let i=0;i<2;i++){const c=ch&&ch[i];if(c)u.uChop.value[i].set(c.kx,c.kz,(c.om*T+c.ph)%6.283185307,c.a*q);else u.uChop.value[i].set(0,0,0,0)}
  if(W&&W[0]&&W[0].F){const E=this.sum??=new Float32Array(X*Z);E.fill(0);const surf=D.sea.surf??1; // same tables and phase as offshore() in sea.js; along x the phase is turned, not recomputed
   for(const w of W){const n=w.F.length-1,dc=Math.cos(w.kx*12),ds=Math.sin(w.kx*12);for(let j=0;j<Z;j++){const z=52+(j+.5)*2,i=Math.min(n,Math.round(z-40)),p=w.om*T+w.ph+w.kx*(-192+6)+w.F[i],a=surf*w.A[i];let c=a*Math.cos(p),s=a*Math.sin(p);for(let k=0,m=j*X;k<X;k++,m++){E[m]+=c;const t=c*dc-s*ds;s=s*dc+c*ds;c=t}}}
   const H=this.half,F=H.f,U=H.u,ba=H.base,sh=H.shift;for(let i=0,n=X*Z;i<n;i++){F[0]=E[i];const x=U[0],e=x>>>23;O[i*4]=ba[e]+((x&0x7fffff)>>sh[e])}}
  else{const o={},st=this.st=(this.st|0)+1&3;for(let j=st;j<Z;j+=4)for(let k=0;k<X;k++){D.sea.sample(-192+(k+.5)*12,52+(j+.5)*2,o);O[(j*X+k)*4]=this.toHalf(o.eta-D.sea.level)}} // unknown sea: ask it, a quarter of the grid each frame
  this.tO.needsUpdate=true},
 draw(){
  if(this.fresh&&(D.tick!==this.seen||D.tick===0)&&(D.look.quality>0||(this.skip=!this.skip))){this.fresh=false;this.seen=D.tick;this.upload();this.outer()}
  const f=D.look.focus,c=this.u.uC.value;c.set(Math.round(f.x/.5)*.5+.25,Math.round(Math.max(f.z,-12)/.5)*.5+.25);this.u.uLevel.value=D.sea.level;this.u.uGlint.value=D.look.now.glint;
  let n=0;if(D.seaView.lids){const M=this.M4??=new THREE.Matrix4(),p=new THREE.Vector3(),s=new THREE.Vector3();for(const e of D.entities){if(n>=16)break;const b=e.body;if(!b||e.lid===null)continue;let l=e.lid;if(!l){if(b.walls.length<3||e.kind!=='craft')continue;l=b.lidBox;if(!l){let x1=1e9,x2=-1e9,z1=1e9,z2=-1e9,y=1e9;for(const w of b.walls){x1=Math.min(x1,w.x1,w.x2);x2=Math.max(x2,w.x1,w.x2);z1=Math.min(z1,w.z1,w.z2);z2=Math.max(z2,w.z1,w.z2);if(w.y1>-2)y=Math.min(y,w.y1)}l=b.lidBox={x:(x1+x2)/2,z:(z1+z2)/2,hx:(x2-x1)/2,hz:(z2-z1)/2,y}}}
    b.toWorld({x:l.x,y:l.y,z:l.z},p);this.lids.setMatrixAt(n++,M.compose(p,b.quat,s.set(l.hx*2,1,l.hz*2)))}}
  this.lids.count=n;this.lids.visible=n>0;this.lids.instanceMatrix.needsUpdate=true},
 /* hull paint goes dark and glossy below the waterline the sea really has at that point */
 wet(){
  const u=this.u;D.look.wetBand=m=>{if(m.userData.wetBand)return m;m.userData.wetBand=true;const was=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{was&&was.call(m,s,r);s.uniforms.uWA=u.uA;s.uniforms.uWR=u.uR;s.uniforms.uWL=u.uLevel;
   s.vertexShader='varying vec3 vWetP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp_=instanceMatrix*wp_;\n#endif\nvWetP=(modelMatrix*wp_).xyz;');
   s.fragmentShader='varying vec3 vWetP;uniform sampler2D uWA;uniform vec4 uWR;uniform float uWL;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nvec2 wu_=(vWetP.xz-uWR.xy)*uWR.z;vec4 wa_=texture2D(uWA,wu_);float wi_=step(0.,wu_.x)*step(wu_.x,1.)*step(0.,wu_.y)*step(wu_.y,1.);float we_=mix(uWL,wa_.y>0.?wa_.x:-9.,wi_);float wk_=smoothstep(we_+.32,we_+.14,vWetP.y);diffuseColor.rgb*=1.-.45*wk_;roughnessFactor=mix(roughnessFactor,.22,wk_);')};m.customProgramCacheKey=()=>'wet'+(was?was.toString().length:0);m.needsUpdate=true;return m}}
});
/* float to half by table, about ten times quicker than converting by hand; needed because phones cannot filter 32-bit float textures */
function halfTable(){const base=new Uint16Array(512),shift=new Uint8Array(512);for(let i=0;i<256;i++){const e=i-127;if(e<-24){base[i]=0;base[i|256]=0x8000;shift[i]=shift[i|256]=24}else if(e<-14){base[i]=0x0400>>(-e-14);base[i|256]=base[i]|0x8000;shift[i]=shift[i|256]=-e-1}else if(e<=15){base[i]=(e+15)<<10;base[i|256]=base[i]|0x8000;shift[i]=shift[i|256]=13}else{base[i]=0x7bff;base[i|256]=0xfbff;shift[i]=shift[i|256]=24}}const f=new Float32Array(1);return{base,shift,f,u:new Uint32Array(f.buffer)}}
const SEA_COMMON=`
uniform sampler2D uA,uB,uBed,uO;uniform vec4 uR,uORect,uChop[2];uniform float uLevel;
float inside(vec2 p){return 1.-smoothstep(57.,65.,p.y);} // 1 where the solver speaks, 0 where the offshore swell does
vec2 oUV(vec2 p){return vec2((p.x+192.)/384.,(p.y-52.)/208.);}
float bedOut(vec2 p){return texture2D(uBed,(p-uORect.xy)*uORect.z).x;}
vec3 chop(vec2 p,float dep){vec3 s=vec3(0.);float q=clamp((dep-1.)/1.5,0.,1.);for(int i=0;i<2;i++){vec4 c=uChop[i];float a=dot(c.xy,p)+c.z;s+=vec3(cos(a),-sin(a)*c.xy)*c.w*q;}return s;}
`;
const VS=SEA_COMMON+`
uniform vec2 uC;varying vec3 vW;varying float vIn,vDep;
void main(){vec3 p=position;p.xz+=uC;p.z=max(p.z,-40.);
 float k=inside(p.xz),r=max(abs(position.x),abs(position.z)),fade=smoothstep(330.,150.,r),y=0.,bed=bedOut(p.xz),dep=0.; // past 330 m the mesh is too coarse for swell; shading carries it
 if(k<1.){y=uLevel+texture2D(uO,oUV(p.xz)).x*fade;dep=y-bed;}
 if(k>0.){vec4 a=texture2D(uA,(p.xz-uR.xy)*uR.z);float out1=smoothstep(47.,49.,abs(p.x)),d=mix(a.y,a.y>0.?a.x-bed:-.1,out1);y=mix(y,a.x,k);dep=mix(dep,d,k);}
 y+=chop(p.xz,dep).x*smoothstep(60.,30.,r);
 p.y=y;vIn=k;vDep=dep;
 vec3 toC=normalize(cameraPosition-p);vW=p;p+=toC*.05*smoothstep(.5,.05,dep); // a film is thinner than the sand mesh is exact, so lift it a few cm toward the eye
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const FS=`#include <packing>
`+D.glsl.sky+SEA_COMMON+`
uniform sampler2D uRipple,uShadow;uniform mat4 uShadowM;uniform float uShadowTexel,uGlint,uLamps;uniform vec3 uDeep,uMid,uShal,uFoamC,uAmb;uniform vec2 uFog,uLampI;uniform vec3 uLampP[2],uLampD[2];
varying vec3 vW;varying float vIn,vDep;
float shade(vec3 p){vec4 s=uShadowM*vec4(p,1.);vec3 c=s.xyz/s.w;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;vec2 e=vec2(uShadowTexel*1.1,-uShadowTexel*1.1);float z=c.z-.0012;
 return .25*(step(z,unpackRGBAToDepth(texture2D(uShadow,c.xy+e.xx)))+step(z,unpackRGBAToDepth(texture2D(uShadow,c.xy+e.xy)))+step(z,unpackRGBAToDepth(texture2D(uShadow,c.xy+e.yx)))+step(z,unpackRGBAToDepth(texture2D(uShadow,c.xy+e.yy))));}
/* white lines on the walls of drawn cells. t is how much of the surface is white, 0..1 */
float lace(vec2 p,float t){vec4 n=texture2D(uNoise,p*vec2(.105,.165));float a=t*(.40+1.25*n.a*n.b)+.05*smoothstep(.03,.12,t);float big=1.-smoothstep(a*.34,a*.34+.09,n.r),fine=1.-smoothstep(a*a*.6,a*a*.6+.15,n.g);
 return max(big*smoothstep(.02,.2,t+(n.b-.5)*.18),fine*smoothstep(.12,.45,t+(n.b-.5)*.4)*.85);}
void main(){
 vec2 p=vW.xz;vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;
 float dep=vDep,foam=0.,h=vW.y-uLevel;vec2 g=vec2(0.),vel=vec2(0.);
 if(vIn<1.){vec2 q=oUV(p),e=vec2(6./384.,1.3/208.);float fade=smoothstep(420.,160.,dist),c=texture2D(uO,q).x;g=vec2(texture2D(uO,q+vec2(e.x,0.)).x-c,0.)/6.;g.y=(texture2D(uO,q+vec2(0.,e.y)).x-texture2D(uO,q-vec2(0.,e.y)).x)/2.6;g*=fade;h=mix(h,c,1.-fade);vel=vec2(0.,-c*1.3);}
 if(vIn>0.){vec2 q=(p-uR.xy)*uR.z;float e=uR.w*.62;
  vec4 a=texture2D(uA,q+vec2(-e,-e)),b=texture2D(uA,q+vec2(e,-e)),c=texture2D(uA,q+vec2(-e,e)),d=texture2D(uA,q+vec2(e,e)),m=(a+b+c+d)*.25;
  float w=1.24*uR.w/uR.z;vec2 gi=vec2(b.x+d.x-a.x-c.x,c.x+d.x-a.x-b.x)*.5/w;
  g=mix(g,gi,vIn);dep=mix(dep,mix(m.y,vDep,smoothstep(46.5,47.5,abs(p.x))),vIn);vel=mix(vel,m.zw,vIn);foam=texture2D(uB,q).r*vIn;}
 g+=chop(p,dep).yz*smoothstep(200.,60.,dist);
 if(dep<=.0005)discard;
 float sp=length(vel),shallow=exp(-dep*2.2);
 /* flow map: two copies of the pattern ride the real flow for a short while, each shrinking to nothing before it starts again */
 float T=1.5,o=texture2D(uNoise,p*.021).b*1.7,ph=uT/T+o;vec2 f=fract(vec2(ph,ph+.5)),wt=1.-abs(2.*f-1.);vec2 v2=vel*min(1.,2.2/max(sp,.001))*T*.8;
 vec2 p1=p-v2*(f.x-.5)+floor(ph)*vec2(.37,.61),p2=p-v2*(f.y-.5)+floor(ph+.5)*vec2(.53,.29)+3.7;
 float face=clamp(g.y*6.5,-1.,1.)*(1.-shallow);
 /* small ripples, 0.3 to 1.5 m: shading only */
 float calm=smoothstep(.0,.35,dep);vec2 r1=texture2D(uRipple,p1*.21+uT*vec2(.010,-.03)).xy-.5,r2=texture2D(uRipple,p2.yx*.085+uT*vec2(-.012,.006)).xy-.5;
 float near=smoothstep(260.,30.,dist);g+=(r1*.55*wt.x+r1.yx*0.+r2.yx*.75)*mix(.10,.42,calm)*mix(.35,1.,near);
 vec3 N=normalize(vec3(-g.x,1.,-g.y));
 float sh=mix(1.,shade(vW),step(.02,uSunCol.g));float nl=max(dot(N,uSunDir),0.);
 /* body colour: sand-brown film, grey-green in the surf, slate outside; steep faces are darker because they show the water and not the sky */
 float cool=1.-exp(-dep*6.);vec3 body=mix(uShal,uMid,cool)*mix(vec3(1.),vec3(.82,1.,1.13),cool);body=mix(body,uDeep*vec3(.92,1.02,1.10),1.-exp(-max(0.,dep-.12)*1.1)); // slate within a third of a metre
 float steep=smoothstep(.06,.55,length(g));body*=(1.-.42*steep*(1.-shallow))*mix(1.,.58+.86*smoothstep(-.28,.34,h),smoothstep(1.,2.6,dep)); // crests are thin and pale, troughs deep and dark
 float relief=.60+.44*dot(normalize(vec3(-g.x*1.7,1.,-g.y*1.7)),normalize(vec3(-.35,.8,.45)))-.56*face;vec3 light=uAmb*relief+uSunCol*nl*sh;
 vec3 R=reflect(-V,N);R.y=abs(R.y);float F=.022+.85*pow(1.-max(dot(N,V),0.),3.6);vec3 refl=dSky(normalize(R));
 float al=1.-exp(-dep*5.2);al=mix(al,1.,smoothstep(1.2,3.,dep))*.97;
 vec3 col=body*light*al*(1.-F)+refl*F;
 vec3 Hh=normalize(V+uSunDir);float s1=pow(max(dot(N,Hh),0.),220.);col+=uSunCol*s1*uGlint*sh*2.2;
 float A=1.-(1.-al)*(1.-F);A=max(A,min(1.,s1));
 /* foam. Fresh foam is thick and white, older foam opens into lace, the run-up leaves a thin lip */
 float lip=smoothstep(.0,.004,dep)*smoothstep(.030,.004,dep)*smoothstep(.12,.50,texture2D(uNoise,p*.045).b*.6+texture2D(uNoise,p*.21).a*.45);
 /* the solver's foam is a store that fills and drains. White water is only solid where it is being made (fast or steep); behind that the same store reads as a web that opens */
 float make=smoothstep(.75,1.9,sp*(.5+foam*.6)+length(g)*1.3);float t=clamp(foam*(.17+.27*foam)+.24*make*foam+lip*.30,0.,.80);
 /* wading depth always wears a web while it moves, even where the solver stores no foam: this is what tells water from wet sand at 45 m */
 float wade=smoothstep(.012,.05,dep)*(1.-smoothstep(.55,1.0,dep))*(.45+.55*smoothstep(.03,.35,sp));t=max(t,wade*(.20+.12*smoothstep(.3,1.6,sp)));
 float web=max(lace(p1,t*sqrt(wt.x)),lace(p2,t*sqrt(wt.y)))*(1.-.5*uNight*(1.-foam));
 float grain=texture2D(uNoise,p1*.37).a;float thick=smoothstep(.55,.92,foam*(.28+.85*make)+(grain-.5)*.5);
 float white=max(web*mix(.42,.95,smoothstep(.05,.30,t)),thick);white=max(white,lip*.85);
 /* thin wind streaks lying along the crests, only on the raised part of a swell and always faint: they mark the shape, they do not draw it */
 float sy=p.y+p.x*.05+(texture2D(uNoise,p*.009).b-.5)*2.5;float st=texture2D(uRipple,vec2(p.x*.018+uT*.002,sy*.060)).a,st2=texture2D(uRipple,vec2(p.x*.055-uT*.003,sy*.145+.3)).a;
 float crest=smoothstep(-.05,.32,h);float streak=smoothstep(.52,.76,st*.62+st2*.38)*crest*smoothstep(.8,2.4,dep)*smoothstep(.25,.65,grain)*mix(.26,.46,smoothstep(50.,170.,dist));
 white=max(white,streak*(1.-uNight*.75));
 vec3 Nf=normalize(N+vec3((grain-.5)*.5,0.,(texture2D(uNoise,p2*.37).a-.5)*.5));vec3 fc=uFoamC*(uAmb*(.74+.34*grain)*(.35+.65*relief/.98)+uSunCol*max(dot(Nf,uSunDir),0.)*sh);
 white*=smoothstep(0.,.008,dep);col=mix(col,fc,white);A=mix(A,1.,white);
 /* lamps on the water */
 if(uLamps>0.){for(int i=0;i<2;i++){vec3 l=uLampP[i]-vW;float d2=dot(l,l);l/=sqrt(d2);float c=smoothstep(.905,.985,dot(-l,uLampD[i]));vec3 e=vec3(1.,.80,.50)*uLampI[i]*c/max(d2,6.)/3.14;col+=e*mix(body*al*1.3+pow(max(dot(N,normalize(l+V)),0.),60.)*.6,uFoamC,white);A=max(A,min(.9,c*.12*uLamps));}
  /* the sea's own light: only where it is broken or sheared */
  float stir=clamp(foam*foam*(.20+.75*make)+smoothstep(1.6,3.8,sp)*.25+lip*.25,0.,.85);float fl=max(max(lace(p1,stir*sqrt(wt.x)),lace(p2,stir*sqrt(wt.y))),smoothstep(.55,.9,foam*(.25+.8*make)+(grain-.5)*.8));
  vec3 gl=mix(vec3(.010,.52,.50),vec3(.30,1.15,1.08),smoothstep(.5,1.,foam*make))*fl*smoothstep(.04,.4,stir)+vec3(.0,.045,.048)*smoothstep(.1,.9,foam)*(.5+make*.5);col+=gl*uLamps*1.25;A=mix(A,1.,fl*.8*uLamps);}
 float fg=smoothstep(uFog.x,uFog.y,dist);fg=1.-(1.-fg)*(1.-fg*.3);col=mix(col,uHor*A,fg);A=mix(A,1.,smoothstep(300.,500.,dist)*fg);
 float edge=smoothstep(0.,.010,dep);col*=edge;A*=edge;
 gl_FragColor=vec4(col/max(A,.001),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*A,A);}`;
