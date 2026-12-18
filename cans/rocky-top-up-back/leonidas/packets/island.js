// DARK ISLAND | swift water, hemlock trestles, the ducks of Cane Creek
export default function makeDarkIsland(T,api){
'use strict';
const {sin,cos,sqrt,PI,abs,hypot,atan2,max,min}=Math,TAU=PI*2,cl=x=>min(1,max(0,x)),V=T.Vector3,
 G=api.ground,root=new T.Group(),targets={},ev=api.events,W=api.waterY||3.05;
root.name='Dark Island · Little River';api.scene.add(root);
let seed=391456,r=()=>((seed=seed*16807%2147483647)/2147483647);
function marker(name,x,y,z){let o=new T.Object3D();o.name=name;o.position.set(x,y,z);root.add(o);targets[name]=o;return o}
const panel=marker('Pen',28.5,3.85,-34.5),leader=marker('Duck',0,0,0),school=marker('Wakes',0,0,0),latch=marker('Gate',30.9,3.94,-34.5);
const bed=max(G(-16,-64),G(-18,-68),G(-22,-64),G(-9,-64)),top=bed+2.21;
marker('Island',-16,top,-67.5);marker('Bridge',-16,bed+1.9,-64);marker('Sinks',-18,bed+2.4,-71);
const flat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide});
const col=new T.Color(),vec=new V(),tmp=new T.Object3D();
let p=[],c=[],ix=[],bones=[],fold=[],tag=0;
function vert(x,y,z,color,k=1,f){
 let i=p.length/3;p.push(x,y,z);col.setHex(color);c.push(col.r*k,col.g*k,col.b*k);
 bones.push(tag);if(f)fold.push(...f);else fold.push(x,y,z);return i
}
function quad(a,b,d,e){ix.push(a,b,d,a,d,e)}
function geo(rig=false){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);
 if(rig){g.setAttribute('limb',new T.Float32BufferAttribute(bones,1));g.setAttribute('fold',new T.Float32BufferAttribute(fold,3))}
 g.computeVertexNormals();p=[];c=[];ix=[];bones=[];fold=[];return g
}
function flush(name,m=flat,shadow=true){
 const o=new T.Mesh(geo(),m);o.name=name;o.castShadow=shadow;o.receiveShadow=true;root.add(o);return o
}
const box=new T.BoxGeometry(1,1,1),rock=new T.DodecahedronGeometry(1,0),u=new V(0,1,0);
function add(shape,x,y,z,sx,sy,sz,h,angle=0,tilt=0,plane=0,dir=null){
 tmp.position.set(x,y,z);tmp.scale.set(sx,sy,sz);tmp.rotation.set(tilt,angle,plane);
 if(dir)tmp.quaternion.setFromUnitVectors(u,dir);tmp.updateMatrix();
 const pos=shape.attributes.position,off=p.length/3;
 for(let j=0;j<pos.count;j++){vec.fromBufferAttribute(pos,j).applyMatrix4(tmp.matrix);vert(vec.x,vec.y,vec.z,h,.84+.16*r())}
 for(let j=0;j<(shape.index?shape.index.count:pos.count);j++)ix.push(off+(shape.index?shape.index.getX(j):j))
}
function plank(...args){add(box,...args)}
function stick(x,y,z,X,Y,Z,w,h,b=w){
 let v=new V(X-x,Y-y,Z-z);add(box,(X+x)/2,(Y+y)/2,(Z+z)/2,w,v.length(),b,h,0,0,0,v.normalize())
}
const wood=[0x67432d,0x745741,0x8e7861,0x755842,0x826346],iron=0x35372f,woodgrain=()=>wood[Math.floor(r()*wood.length)];
// Catenary boardwalk, spliced mudsills and a saddle of dark river shale.
for(let s of [-1,1]){
 let x=-16+s*7;
 for(let z of [-64.77,-63.23]){
  for(let i=0;i<7;i++)plank(x+.09*r(),bed-1.15+i*.4,z,.9+r()*.21,.41,.91,0x635e50,r()*.25);
  plank(x,bed+2.45,z,.21,2.32,.21,woodgrain());plank(x,bed+3.13,z,.23,.09,.23,iron)
 }
 plank(x,bed+1.96,-64,.31,.23,2.06,woodgrain())
}
add(rock,-16,top-.76,-67.5,2.33,.92,1.57,0x585843,.42,.35);
plank(-16,top-.17,-67.5,3.04,.34,1.96,0x696445,.048);
for(let i=0;i<18;i++){
 let a=i*2.4;add(rock,-16+2*cos(a),top-.49-r()*.34,-67.5+1.35*sin(a),.32+r()*.47,.25+r()*.31,.5,r()>.35?0x55513d:0x635743,a)
}
for(let i=0;i<112;i++){
 let d=r()*22,s=i%2?1:-1,x=-17.4+.056*d+s*(2.7+sin(d)*.5+r()*1.74),z=-78+d;
 add(rock,x,max(G(x,z),bed-.62)+(d<7?1.2:0),z,.48+r()*1.36,.4+r()*1.08,1.24, [0x434343,0x484e44,0x515048,0x393c42][i%4],r()*2,.17*r(),r()*.46)
}
flush('The Sinks · splintered shale and piers');
const deck=[];
for(let side of [-1,1]){
 const y=x=>.35*(x/7)**2;
 for(let i=0;i<21;i++){
  let a=i/3,b=(i+1)/3,x=(a+b)/2;
  plank(side*x,y(x)-.052,0,.316,.097,1.55,woodgrain(),r()*.01,0,side*x/70);
  for(let s of [-1,1]){
   plank(side*x,y(x),s*.619,.035,.008,.04,iron);
   for(let h of [-.13,1.02])stick(side*a,y(a)+h,s*.72,side*b,y(b)+h,s*.72,h<0?.054:.041,iron);
   if(i%3===0)stick(side*a,y(a)-.14,s*.72,side*a,y(a)+1.04,s*.72,.026,0x55482c)
  }
 }
 let o=flush('Dark Island · split span');deck.push({o,side,w:0,a:0})
}
const logs=[];
for(let i=0;i<5;i++){
 const bark=0x3c2b21,len=4.3+r()*1.6;
 add(new T.CylinderGeometry(.17,.23,len,9),0,0,0,1,1,1,bark,0,0,PI*.5);
 for(let j=0;j<6;j++){
  let x=-1.8+j*.66,a=r()*6;stick(x,0,0,x+.37,.55*cos(a),.55*sin(a),.061,0x4b3726)
 }
 logs.push({o:flush('Flood timber'),i,len,x:-16+1.7*sin(i*2.61)})
}
// Salvaged cedar posts, pallet footing and drawn hex wire.
for(let s of [-1,1]){
 for(let i=0;i<=4;i++){
  let x=26.1+1.2*i,z=-34.5+1.7*s;
  plank(x,3.65,z,.106,2.25,.13,woodgrain(),.03*r(),.018*r());
  plank(x,4.74,z,.113,.065,.14,0x5c6462)
 }
 for(let h of [3.18,3.33,3.5,4.56])plank(28.5,h,-34.5+1.7*s,4.86,.118,.061,woodgrain());
 for(let i=0;i<2;i++)stick(26.1+i*2.4,3.41,-34.5+s*1.7,28.5+i*2.4,4.56,-34.5+s*1.7,.062,woodgrain())
}
for(let h of [3.22,3.4,4.56])plank(26.1,h,-34.5,.066,.129,3.44,woodgrain());
for(let j=0;j<30;j++){
 let x=26.3+r()*4.4,z=-32.61+r()*.34;
 stick(x,3.29,z,x+.22*r(),3.42+r()*.46,z+.08*r(),.015,0x868056)
}
flush('The Duck Pen · reclaimed pallets');
const net=new T.ShaderMaterial({extensions:{derivatives:true},side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:`
varying vec2 web;
void main(){vec4 w=modelMatrix*vec4(position,1.);web=vec2(position.x+position.z,position.y);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec2 web;
void main(){
 vec2 g=web*8.5;vec2 p=vec2(1.,1.73205);
 vec2 a=mod(g,p)-.5*p,b=mod(g+.5*p,p)-.5*p;
 vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
 float h=max(q.x,dot(q,vec2(.5,.866025)));
 float aa=clamp(fwidth(h),.004,.35);
 float coverage=1.-smoothstep(.014-aa,.014+aa,.5-h);
 gl_FragColor=vec4(vec3(.225,.225,.195)+vec3(.24)*step(.497,h),coverage*min(.87,.085/aa));
 }`});
function wire(x,z,X,Z,y,h){let a=vert(x,y,z,0);vert(X,y,Z,0);vert(X,y+h,Z,0);vert(x,y+h,z,0);quad(a,a+1,a+2,a+3)}
for(let s of [-1,1])wire(26.1,-34.5+s*1.7,30.9,-34.5+s*1.7,3.35,1.26);
wire(26.1,-36.2,26.1,-32.8,3.34,1.27);flush('Galvanized wire · fixed',net,false);
const door=new T.Group();door.position.set(30.9,3.2,-36.2);root.add(door);
for(let h of [.08,1.36])plank(0,h,1.7,.08,.106,3.42,0x8c5232);
for(let z of [.07,3.31])plank(0,.71,z,.076,1.32,.11,0x994d2a);
stick(0,.1,.07,0,1.36,3.31,.078,woodgrain());
plank(.073,.72,3.32,.11,.09,.32,0xde9a39);door.add(flush('Swing leaf'));
wire(0,0,0,3.38,.07,1.3);door.add(flush('Galvanized wire · latch',net,false));
const oak=new T.CylinderGeometry(.355,.355,.95,24);
add(oak,0,0,0,1,1,1,0x8e4b28,0,0,1.57);
for(let x of [-.43,-.245,.245,.43])add(oak,x,0,0,1.045,.055,1.045,iron,0,0,1.57);
for(let i=0;i<21;i++){let a=TAU*i/21;plank(0,.35*cos(a),.35*sin(a),.95,.011,.008,0x422614,0,a)}
add(oak,.16,.357,0,.126,.037,.126,0xd9a464);
let drum=flush('Loose mash barrel · 55 gallons');
// Duck anatomy. Local -Z points down the bill, folded and flight poses use one topology.
const cream=0xf3e5bf,ink=0x151419,pine=0x0e493a,tangerine=0xe87d21;
function loft(rings,shade,n=12,l=2){
 const path=new T.CatmullRomCurve3(rings.map(a=>new V(a[0],a[1],a[2])),false,'centripetal');
 const extent=new T.CatmullRomCurve3(rings.map(a=>new V(a[3],a[4],a[5]||a[4])),false,'centripetal');
 const segments=(rings.length-1)*l;
 const pow=a=>Math.sign(a)*Math.pow(abs(a),.82);
 let start=p.length/3;
 for(let j=0;j<=segments;j++){
  let t=j/segments,q=path.getPoint(t),e=extent.getPoint(t),f=path.getTangent(t),len=hypot(f.z,f.y)||1;
  for(let i=0;i<n;i++){
   let a=i*TAU/n,x=pow(cos(a)),y=pow(sin(a)),k=y*(y>0?e.y:e.z);
   let color=typeof shade==='function'?shade(x,y,t):shade;
   let id=vert(q.x+x*max(0,e.x),q.y+k*f.z/len,q.z-k*f.y/len,color,.95+.05*sin(3.3*i+j*2.1));
   if(j>0){let next=i+1===n?id+1-n:id+1;quad(id-n,next-n,next,id)}
  }
 }
 for(let i=2;i<n;i++){let a=start+segments*n;ix.push(start,start+i,start+i-1,a,a+i-1,a+i)}
}
function pebble(x,y,z,w,h,d,color){loft([[x,y,z-d,.001,.001],[x,y,z-d*.6,w*.75,h*.75],[x,y,z,w,h],[x,y,z+d*.6,w*.75,h*.75],[x,y,z+d,.001,.001]],color,8,1)}
const fowl=[];
for(let variant=0;variant<3;variant++){
 const drake=variant===0,hen=variant===1,breast=drake?0x824528:hen?0xaa8054:0xf3e7cb,back=drake?0x9b9582:hen?0x66452d:0x232627;
 tag=0;
 loft([[0,.075,-.215,.004,.004],[0,.066,-.189,.056,.056,.068],[0,.055,-.143,.086,.083,.088],[0,.046,-.085,.108,.092,.107],[0,.045,-.028,.117,.097,.11],[0,.046,.034,.115,.092,.101],[0,.048,.098,.104,.073,.078],[0,.065,.159,.08,.049,.06],[0,.079,.201,.053,.032,.032],[0,.108,.261,.009,.006]],(x,y,t)=>t>.86?ink:y<-.52?cream:t<.32?breast:y>.42?back:hen?0x906741:drake?0xc4bbae:cream,16);
 tag=1;
 loft([[0,.069,-.118,.073,.066],[0,.101,-.142,.069,.066],[0,.14,-.149,.056,.05],[0,.175,-.137,.042,.042],[0,.197,-.138,.039,.036],[0,.221,-.155,.038,.039],[0,.246,-.175,.036,.037],[0,.265,-.19,.024,.022]],(x,y,t)=>t<.46?breast:t<.53?cream:drake?pine:hen?0x826344:cream,14);
 tag=2;
 loft([[0,.24,-.255,.008,.01],[0,.251,-.247,.028,.026],[0,.256,-.228,.049,.047,.036],[0,.26,-.206,.056,.057,.05],[0,.263,-.185,.058,.061,.061],[0,.257,-.162,.052,.06,.054],[0,.259,-.143,.036,.042],[0,.251,-.131,.008,.012]],(x,y,t)=>drake?(y>.51?0x133832:y<-.49?0x0d2920:pine):hen?(y>.76||abs(y-.18)<.22?0x402913:0xc19a69):(y>.66?ink:cream),16);
 loft([[0,.221,-.34,.005,.003],[0,.22,-.33,.028,.007],[0,.224,-.308,.032,.01],[0,.228,-.268,.026,.011],[0,.238,-.249,.023,.016],[0,.237,-.229,.026,.023],[0,.234,-.214,.004,.003]],(x,y,t)=>t<.12||y<-.65?0x513429:drake?0xe3b83c:hen?0xd07928:0xb76960,14);
 for(let s of [-1,1]){
  if(!drake&&!hen)pebble(.043*s,.251,-.225,.015,.028,.04,0xc83b25);
  pebble(s*.052,.269,-.215,.009,.011,.011,ink);
  pebble(s*.06,.273,-.219,.0023,.0028,.0024,0xffffed);
  pebble(.013*s,.24,-.274,.003,.0015,.007,ink);
  for(let j=0;j<7;j++)pebble(.029*s,.222,-.313+j*.005,.0013,.003,.0012,0xb76422)
 }
 tag=0;
 for(let s of [-1,1]){
  // Layered scapulars, secondaries and primaries hinge and slot independently on recovery.
  for(let row=0;row<3;row++)for(let j=0;j<12;j++){
   let t=j/11,len=(.204+.07*sin(t*PI))*(1-row*.26),base=.058+.40*t;
   let shade=row===0?(t<.66?0x293b83:ink):row===1&&j<8?cream:back;
   tag=s*(row===0&&j<8?4:3);
   for(let k=0;k<7;k++)for(let side of [-1,1]){
    let u=k/6,v=side*sqrt(max(.002,sin(u*PI))),x=base+.03*v+.083*t*u;
    let fx=.077+.047*sin((1-t)*PI*.67)+.012*v-.043*u*u+.003*row;
    let id=vert(s*x,.099+.025*sin(PI*u)+row*.006+.018*t,-.119+.043*t+len*u,shade,.89+.11*v,[s*fx,.136-.079*t+.007*v-.037*u+.007*row,-.084+t*.033+len*u*1.06]);
    if(k&&side>0)quad(id-3,id-2,id,id-1)
   }
  }
  tag=s*5;
  loft([[s*.056,-.033,.018,.011,.013],[s*.06,-.071,.075,.009,.012],[s*.063,-.098,.119,.029,.009],[s*.066,-.112,.18,.04,.004]],tangerine,9);
 }
 const geometry=geo(true),N=[6,5,3][variant],cycle=new T.InstancedBufferAttribute(new Float32Array(N*4),4);
 geometry.setAttribute('stroke',cycle);cycle.setUsage(T.DynamicDrawUsage);
 const rest=geometry.attributes.position;geometry.setAttribute('position',geometry.attributes.fold);
 geometry.computeVertexNormals();geometry.setAttribute('furled',geometry.attributes.normal.clone());
 geometry.setAttribute('position',rest);geometry.computeVertexNormals();
 const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:13,specular:0x202325});
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 for(let material of [mat,depth])material.onBeforeCompile=sh=>{
  sh.vertexShader=`attribute float limb;
attribute vec3 fold;
attribute vec3 furled;
attribute vec4 stroke;
varying float feather;
mat2 flex(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
`+sh.vertexShader.replace('#include <beginnormal_vertex>',`
  vec3 objectNormal=normalize(mix(furled,normal,stroke.y));
  if(abs(limb)==3.||abs(limb)==4.)objectNormal.xy=flex(sign(limb)*stroke.y*.86*cos(6.2831853*stroke.x))*objectNormal.xy;
 `).replace('#include <begin_vertex>',`
 vec3 transformed=position;
 feather=abs(limb)==4.?1.:0.;
 if(abs(limb)==5.){transformed.yz=flex(.71*sin(stroke.x*6.2831853)*sign(limb))*position.yz;}
 else if(abs(limb)>=3.){
  float side=sign(limb),s=fract(stroke.x),a=3.141593*(s<.52?s/.52:1.+(s-.52)/.48);
  float vent=sin(3.141593*clamp((s-.52)/.48,0.,1.));
  vec3 flap=position;flap.x*=side;
  flap.y+=vent*.029*sin(169.*flap.x);
  flap.xy=vec2(.30,.12)+flex(.39*sin(a)-1.31*vent)*(flap.xy-vec2(.30,.12));
  flap.xy=vec2(.18,.10)+flex(.22*sin(a)-.55*vent)*(flap.xy-vec2(.18,.10));
  flap.xy=vec2(.064,.10)+flex(.86*cos(a))*(flap.xy-vec2(.064,.10));flap.x*=side;
  flap.z-=.04*sin(a); transformed=mix(fold,flap,stroke.y);
 }else if(limb>0.){
  for(int i=0;i<4;i++){
   vec2 pivot=vec2(.097+float(i)*.041,-.148);
   float w=limb==2.?1.:smoothstep(pivot.x-.02,pivot.x+.04,position.y);
   transformed.yz=pivot+flex(w*stroke.z*.25)*(transformed.yz-pivot);
  }
  transformed.xz=vec2(0.,-.15)+flex(stroke.w*smoothstep(.10,.235,position.y))*(transformed.xz-vec2(0.,-.15));
 }`);
  if(material===mat)sh.fragmentShader='varying float feather;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb+=feather*vec3(.035,.23,.14)*pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),2.);`);
 };
 let mesh=new T.InstancedMesh(geometry,mat,N);
 mesh.customDepthMaterial=depth;mesh.frustumCulled=false;mesh.name=['Greenheads','Hen mallards','Pied muscovies'][variant];mesh.castShadow=mesh.receiveShadow=true;
 root.add(mesh);fowl.push({mesh,cycle,N})
}
tag=0;
// A virtual pipe cascade with a backwater pool and a spreading flood bench.
let time=0,acc=0,vis=0,inflow=0,outflow=0,pond=0;
const h=new Float64Array(24),q=new Float64Array(24),stepH=i=>i<6?1.72:i<10?(10-i)*.43:0;
function route(){
 const dt=1/32;
 let input=ev.flood?4.7:0;
 for(let i=0;i<h.length;i++){
  let dh=h[i]+stepH(i)-(i<23?h[i+1]+stepH(i+1):0);
  q[i]=min(h[i]/dt,max(0,(q[i]+dt*(9.81*dh+3.5*h[i]))*.963))
 }
 inflow+=input*dt;
 for(let i=0;i<24;i++)h[i]+=dt*((i?q[i-1]:input)-q[i]);
 pond+=q[23]*dt;let excess=max(0,pond-61)*.36;
 pond-=excess;outflow+=excess;ev.rise=pond/76
}
const water=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:74,specular:0x789d97,transparent:true,opacity:.89});
for(let i=0;i<24;i++)for(let j=0;j<13;j++){
 let a=vert(-17.8+.09*i+(j-6)*(.53+.1*cos(i*.41)),0,-78+i,j===0||j===12?0x668072:(r()<.24&&i>5&&i<14?0xb1cfbc:0x417373));
 if(i&&j)quad(a-14,a-1,a,a-13)
}
let stream=flush('The Sinks · chute',water,false);
for(let i=0;i<=18;i++)for(let j=0;j<72;j++){
 let a=TAU*j/72,t=i/18,d=t*(1+.026*sin(7*a)+.04*sin(4*a));
 let b=vert(34+11*d*cos(a),0,-41+10*d*sin(a),i===18?0x928158:0x36646a,.89+.12*r());
 if(i){let n=j===71?b-71:b+1;quad(b-72,b,n,n-72)}
}
const pool=flush('Alluvial backwater',water,false);
for(let j=0;j<2;j++)for(let i=0;i<=22;i++){
 let z=i/22,a=z*Math.tan(Math.asin(1/3)),s=j?1:-1;
 for(let k=0;k<2;k++){
  let n=vert(s*(a*(1-.16*k)+.03*sin(z*21)+.055),.006,z,0xc0e8e4);
  if(i&&k)quad(n-3,n-2,n,n-1)
 }
}
for(let j=1;j<5;j++)for(let k=0;k<=12;k++)for(let i=0;i<=1;i++){
 let x=(k/6-1)*j*.06,n=vert(x,.003,.2*j+i*.02-1.55*x*x,0x87c8c1);
 if(k&&i)quad(n-3,n-2,n,n-1)
}
let wake=new T.InstancedMesh(geo(),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide}),14);wake.frustumCulled=false;wake.name='Kelvin arms · asin(1/3)';root.add(wake);
for(let [y,x,w] of [[0,.114,.014],[.036,.072,.067],[.024,.074,.018]])add(new T.CylinderGeometry(x,x*1.11,w,17),0,y,0,1,1,1,y===.024?0x231e1b:0x654328);
let hat=flush("Crum's lost felt"), birds=[],gate,omega,bx,bz,bv,hatOn,held,force;
function reset(){
 h.fill(0);q.fill(0);time=acc=vis=inflow=outflow=pond=gate=omega=bv=held=force=0;bx=34.21;bz=-32.50;hatOn=false;
 ev.bridgeBroken=ev.bridgeDown=ev.penOpen=false;ev.rise=ev.escaped=ev.ducksInFlight=0;
 ev.islandY=top;ev.bridgeY=bed+1.9;
 for(let d of deck)d.w=d.a=0;
 for(let a of logs){a.z=-74-a.i*.86;a.v=0;a.hit=false;a.o.position.set(a.x,bed+2,a.z)}
 birds=[];
 for(let i=0;i<14;i++){
  const x=29.84-(i%4)*.86,z=-35.54+Math.floor(i/4)*.66;
  birds.push({x,z,baseX:x,baseZ:z,dx:0,dz:0,a:i*2.4,y:0,vy:0,flight:0,age:0,out:false})
 }
 update(0)
}
function current(i){return min(1.42,max(0,h[i]*.77))}
function update(dt){
 const t=time,y=W+ev.rise;
 let geo1=stream.geometry,attr=geo1.attributes.position;
 for(let i=0;i<24;i++)for(let j=0;j<13;j++)attr.setY(i*13+j,bed+.16+stepH(i)+current(i)+(.032+current(i)*.065)*sin(i*2+j*3-t*8));
 attr.needsUpdate=true;geo1.computeVertexNormals();
 let a=pool.geometry.attributes.position;
 pool.visible=true;
 for(let i=0;i<a.count;i++)a.setY(i,y+.011*sin(a.getX(i)*4-t*3)+.012*cos(a.getZ(i)*3+t*4)-.88*cl((i/72-16)/2));
 a.needsUpdate=true;pool.geometry.computeVertexNormals();
 door.rotation.y=gate;drum.position.set(bx,max(G(bx,bz)+.35,y+.095),bz);drum.rotation.x=.42*sin(t*4)+bv*.5;drum.rotation.y=.48*sin(t*2);
 for(let d of deck){
  d.o.position.set(-16,ev.bridgeY-7*sin(d.a),-64+sin(t*2.5)*.05);
  d.o.rotation.z=d.a*d.side;d.o.rotation.x=.035*sin(t*4)+d.a*.48
 }
 for(let b of logs){
  let i=min(23,max(0,Math.round(78+b.z)));
  b.o.position.set(b.x,bed+.24+stepH(i)+current(i)+.067*sin(t*5+b.i),b.z);b.o.rotation.y=sin(b.i*4)*.34+.13*sin(t*1.2);b.o.rotation.x=t*b.v*.2
 }
 panel.position.y=max(3.62,y+.2);latch.position.y=max(3.83,y+.18);
 let cnt=0,fp=0,fly=0;school.position.set(0,0,0);
 for(let g of fowl){
  for(let j=0;j<g.N;j++){
   let i=cnt++,b=birds[i],phase=i*3.234,side=i%2?-1:1;
   if(ev.penOpen)b.age+=dt;
   let s=b.age,free=gate>.82&&s>.081*i;
   let tx=b.baseX+.146*cos(t+phase),tz=b.baseZ+.127*sin(.86*t+phase);
   if(free){
    tx=33.12;tz=-34.32+side*(.28+.21*(i%3));
    if(b.x>31.34)b.out=true;
    if(b.out){tx=36.5+side*Math.ceil(i/2)*.71;tz=-49.4+Math.ceil(i/2)*.74}
    if((b.out&&s>7.2+.12*i)||b.flight){b.flight+=dt;tx=-16+side*i*.54;tz=-67.5+i*.25;
     if(b.x< -14){tx=-16+11*sin(t*.69+phase*.04);tz=-67+11*cos(t*.69+phase*.04)}
    }
   }
   let vx=tx-b.x,vz=tz-b.z,scale=min(1,(b.flight?10.7:free?2.21:.31)/max(.001,hypot(vx,vz)));
   vx*=scale;vz*=scale;
   for(let other of birds)if(b!==other){
    let x=b.x-other.x,z=b.z-other.z,d=hypot(x,z);
    if(d<.56&&d>.001){let f=(.56-d)*3/d;vx+=x*f;vz+=z*f}
   }
   b.dx+=(vx-b.dx)*dt*5;b.dz+=(vz-b.dz)*dt*5;
   b.x+=b.dx*dt;b.z+=b.dz*dt;
   let heading=atan2(-b.dx,-b.dz);
   b.a+=atan2(sin(heading-b.a),cos(heading-b.a))*cl(dt*7);
   let level=max(y,G(b.x,b.z)+.138)+.015*sin(4*t+phase);
   if(!dt)b.y=level;
   if(b.flight){level+=min(18,b.flight*2.3);fly++}
   if(b.out)fp++;
   b.vy+=dt*(56*(level-b.y)-11*b.vy);b.y+=b.vy*dt;
   tmp.position.set(b.x,b.y,b.z);tmp.rotation.set(.05*sin(t*5+phase),b.a,.05*sin(t*3+phase),'YXZ');tmp.scale.setScalar(1.03+.11*cos(phase));tmp.updateMatrix();
   g.mesh.setMatrixAt(j,tmp.matrix);g.cycle.setXYZW(j,t*(b.flight?5.8:1.5)+phase,cl(b.flight*4),-.31+.38*sin(t*3.2+phase),.36*sin(phase+t*2));
   if(!i){leader.position.set(b.x,b.y+.171,b.z);if(b.out&&hypot(b.x-32.26,b.z+35.66)<.39)hatOn=true;
   hat.visible=ev.bridgeDown;hat.position.set(32.26,y+.054+.012*sin(t*5),-35.66);
   if(hatOn)hat.position.set(b.x-.215*sin(b.a),b.y+.36,b.z-.215*cos(b.a));hat.rotation.set(.07,b.a,.14)}
   school.position.add(tmp.position);
   let speed=hypot(b.dx,b.dz);
   tmp.rotation.set(0,b.a,0);tmp.position.y=y+.031;
   tmp.scale.setScalar(!b.flight&&y>G(b.x,b.z)?min(1.7,.35+.5*speed):0);tmp.updateMatrix();wake.setMatrixAt(i,tmp.matrix)
  }
  g.mesh.instanceMatrix.needsUpdate=g.cycle.needsUpdate=true
 }
 school.position.multiplyScalar(1/14);ev.escaped=fp;ev.ducksInFlight=fly;wake.instanceMatrix.needsUpdate=true
}
function step(dt,t){
 time=t;acc+=dt;vis+=dt;
 while(acc>=1/32){route();acc-=1/32}
 ev.bridgeY=bed+1.9-.055*sin(t*2.3);
 let impact=0;
 for(let b of logs){
  let flow=current(max(0,min(23,Math.floor(b.z+78))));
  b.v+=(flow*2.89-b.v)*dt*2.38;
  b.z+=b.v*dt;
  if(!ev.bridgeDown&&b.z>=-64.92-.31*b.i){
   if(!b.hit){b.hit=true;impact+=b.v*325;held++}
   b.z=-64.92-.31*b.i;b.v=0
  }
 }
 force+=impact+(held*780*current(13)**2-force*.41)*dt;
 if(force>4500&&!ev.bridgeDown){ev.bridgeDown=ev.bridgeBroken=true;api.sound?.('wood',targets.Bridge.position,.8)}
 for(let d of deck)if(ev.bridgeDown){
  d.w+=(2.1*cos(d.a)-d.w*1.18)*dt;d.a+=d.w*dt;
  if(d.a>.29){d.a=.29;d.w*=-.25}
 }
 if(ev.barrel&&ev.rise>.51&&bz< -31.8){
  bv+=(2.92-bv)*dt*2.6;bx-=bv*dt;bz-=bv*dt*.38;
  if(bx<=31.25&&!ev.penOpen){omega=bv*1.76;ev.penOpen=true;api.sound?.('wood',latch.position,.8)}
  if(bx<31.15){bx=31.15;bz=min(-31.8,bz+3.31*dt)}
 }
 if(!ev.penOpen&&api.rigs)for(let m of api.rigs)if(hypot(m.x-30.9,m.z+34.5)<2){ev.penOpen=true;omega=5}
 if(ev.release&&!ev.penOpen){ev.penOpen=true;omega=4.5}
 if(ev.penOpen){omega+=(-omega*2+1.7*(1.63-gate))*dt;gate+=omega*dt;if(gate>1.79){gate=1.79;omega*=-.21}}
 if(vis>=1/40-1e-9){update(vis);vis=0}
}
reset();
function floor(x){
 let ax=abs(x+16),a=deck[x< -16?0:1].a;
 return ev.bridgeY-7*sin(a)+ax*Math.tan(a)+.35*(ax/7)**2
}
return {floor,step,reset,targets,root,dispose(){root.parent?.remove(root);root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.customDepthMaterial?.dispose()})},audit(){return {ducks:14,escaped:ev.escaped,fly:ev.ducksInFlight,pond,held,force,gate,hatOn,waterError:h.reduce((a,b)=>a+b,0)+pond+outflow-inflow}}}
};
