const T=THREE, V=T.Vector3,pi=Math.PI,{sin,cos,pow,abs,sqrt,max,min,atan2,hypot,exp}=Math
const $=id=>document.getElementById(id),clamp=(x,a=0,b=1)=>min(b,max(a,x)),ease=(v,w,k)=>v+(w-v)*k,wrap=a=>atan2(sin(a),cos(a))
let seed=171,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:false,powerPreference:'high-performance'}),scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.085,900)
const sun=new T.DirectionalLight(0xffe1ad,1.38)
sun.position.set(-.43,.52,-.85);scene.add(sun,new T.HemisphereLight(0xffefde,0xf5ad85,.86))
scene.background=new T.Color(0xe9a569)
scene.fog=new T.FogExp2(0xf2ac73,.009)
const N=256, noiseData=new Uint8Array(N*N*4)
for(let i=0;i<N*N;i++){noiseData[4*i]=rand()*255;noiseData[4*i+1]=rand()*255;noiseData[4*i+2]=rand()*255;noiseData[4*i+3]=255}
const noiseTex=new T.DataTexture(noiseData,N,N,T.RGBAFormat)
noiseTex.wrapS=noiseTex.wrapT=T.RepeatWrapping;noiseTex.generateMipmaps=true;noiseTex.magFilter=T.LinearFilter;noiseTex.minFilter=T.LinearMipMapLinearFilter;noiseTex.needsUpdate=true
const uni={t:{value:0},tex:{value:noiseTex},sunset:{value:0},wake:{value:new T.Vector4()},eye:{value:new V}}
const sky=new T.Mesh(new T.SphereGeometry(590,36,24), new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:uni,
vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
fragmentShader:`varying vec3 p; uniform float t,sunset;uniform sampler2D tex;
void main(){
 vec3 d=normalize(p);
 float a=clamp(d.y*1.43,0.,1.);
 vec3 s=normalize(vec3(-.155,.221,-1.)),m=normalize(vec3(-.212+.034*sin(t*.017),.274,-1.));
 float dist=length(d-s),sat=length(d-m);
 vec3 c=mix(vec3(1.,.713,.435),vec3(.475,.282,.238),pow(a,.74));
 c=mix(c,vec3(.13,.128,.188),smoothstep(0.,.82,d.y)*(.46+sunset*.54));
 vec2 uv=d.xz/(abs(d.y)+.16);
 float clouds=texture2D(tex,uv*vec2(.005,.012)+t*.00046).g*.56+texture2D(tex,uv*vec2(.013,.036)+t*.0007).g*.25+texture2D(tex,uv*vec2(.03,.091)+t*.00065).r*.19;
 c+=vec3(.14,.088,.067)*(clouds-.42);
 c+=vec3(.36,.24,.108)*exp(-dist*3.6)+vec3(.55,.47,.24)*exp(-abs(dist-.112)*31.)*.45;
 c=mix(c,vec3(1.,.964,.753),1.-smoothstep(.110,.112,dist));
 c=mix(c,mix(vec3(.178,.111,.115),vec3(.58,.285,.161),smoothstep(.37,.13+.001,.54-d.y)),1.-smoothstep(.063,.064,sat));
 c+=vec3(.83,.54,.26)*exp(-abs(sat-.064)*440.)*smoothstep(.13,.04,dist);
 c+=.029*(texture2D(tex,gl_FragCoord.xy/256.).r-.5);
 gl_FragColor=vec4(c,1.);
}`.replace('smoothstep(.37,.13+.001,.54-d.y)','smoothstep(.13,.37,.54-d.y)').replace('smoothstep(.13,.04,dist)','(1.-smoothstep(.04,.13,dist))')}))
sky.renderOrder=-100;scene.add(sky)
function height(x,z){
 const l=z+.38*x+5*sin(.089*x+.04*z)+2*sin(x*.17-z*.035), k=.116*l+.45
 const hill=1.2*sin(.064*x+.054*z)+1.65*sin(.046*x-.089*z+2)+.43*sin(x*.153-z*.192)+.26*cos(.31*l+.2)
 return hill+2.28*sin(k)+.66*sin(2*k-.56)+.21*sin(3*k-.7)+.12*sin(.65*l+.4*sin(x*.6))
}
const desert=new T.ShaderMaterial({uniforms:uni,vertexShader:`
varying vec3 pos;varying vec3 norm;
void main(){pos=position;norm=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader:`
varying vec3 pos;varying vec3 norm;uniform float t,sunset;uniform sampler2D tex;uniform vec3 eye;
void main(){
 vec3 delta=pos-cameraPosition;float d=length(delta);vec2 p=pos.xz;
 vec3 n=normalize(norm);vec3 s=normalize(vec3(-.49,.29,-.91));
 float lit=dot(n,s);
 float v=texture2D(tex,p*.0017).r*.6+texture2D(tex,p*.008).r*.23+texture2D(tex,p*.0197).g*.17;
 vec2 f=texture2D(tex,p*.047).gb;
 float ribs=(p.y*.52+p.x*.84)*32.+5.*sin(p.y*.89+1.2*sin(p.x*.45))+v*16.+1.8*sin(p.y*2.2+p.x);
 float ripple=sin(ribs)*.62+.27*sin(ribs*2.);
 lit+=ripple*.075*(1.-smoothstep(3.,16.,d))+.07*(v-.5);
 vec3 c=mix(vec3(.265,.115,.109),vec3(.797,.352,.143),smoothstep(-.36,.24,lit));
 c=mix(c,vec3(1.12,.758,.387),smoothstep(.12,.86,lit));
 c+=.107*(v-.47)+.08*(f.x-.5)+.052*(texture2D(tex,p*.41).g-.5);
 c+=max(0.,ripple)*.035*(1.-smoothstep(3.,13.,d));
 float scatter=pow(max(0.,dot(normalize(delta),s)),6.);
 float haze=1.-exp(-d*(.0065+scatter*.004));
 vec2 uv=p*vec2(.002,.005)-t*vec2(.003,.0005);
 float wind=texture2D(tex,uv).r*texture2D(tex,uv*2.2).g;
 c=mix(c,vec3(.97,.669,.401)+scatter*vec3(.11,.115,.115),clamp(haze+.24*wind,0.,1.));
 c*=1.-.48*exp(-dot(p-eye.xz,p-eye.xz)*6.7);
 c*=1.-.39*smoothstep(0.,1.,1.-length((p-eye.xz-vec2(.53,1.)*.65)*mat2(.89,.46,-.46,.89)*vec2(2.8,.65)));
 c+=.043*(texture2D(tex,gl_FragCoord.xy/256.).g-.5);
 gl_FragColor=vec4(c,1.);
}`})
for(let i=-3;i<=3;i++)for(let j=-4;j<=2;j++){
 const q=abs(i)<=1&&j>=-2&&j<=1?58:18,geo=new T.PlaneGeometry(52,52,q,q)
 geo.rotateX(-pi/2);geo.translate(52*i,0,52*j);const a=geo.attributes.position
 for(let k=0;k<a.count;k++)a.setY(k,height(a.getX(k),a.getZ(k)))
 geo.computeVertexNormals();let m=new T.Mesh(geo,desert);m.userData={i,j};scene.add(m)
}
// Wind-carved ridges, stratified basalt and a sunken city.
const batches=new Map()
function piece(g,x,y,z,sx,sy,sz,color,ry=0,rx=0,rz=0){
 if(!batches.has(g))batches.set(g,[])
 batches.get(g).push([new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V(sx,sy,sz)),new T.Color(color)])
}
let cube=new T.BoxGeometry(1,1,1),cliff=new T.CylinderGeometry(.66,1,1,7),chip=new T.DodecahedronGeometry(.65),rod=new T.CylinderGeometry(1,1,1,8)
for(let i=0;i<340;i++){
 let a=i*2.4,r=164+rand()*92,x=sin(a)*r,z=cos(a)*r,h=12+rand()*18+sin(6*a)*10+sin(13*a)*9
 if(abs(x)<42&&z<0)h*=.42
 piece(cliff,x,h*.42-4,z,8+rand()*23,h+14,12+rand()*10,0x693f36,a,.1*rand(),rand()*.29-.145)
}
for(let i=0;i<145;i++){
 let x=rand()*235-120,z=rand()*180-134
 if(abs(x)<64&&z>-137||hypot(x,z)<60)continue
 let h=rand()**2*30+7
 for(let j=0;j<10;j++)piece(cliff,x+rand()*9,h*(.35+rand()*.08)-4,z+rand()*7,3+rand()*4,h*(.9+rand()*.27)+5,4+rand()*4,rand()<.5?0x714032:0x54342e,rand()*.3,rand()*.21,.11)
}
for(let i=0;i<1900;i++){
 let x=rand()*160-80,z=rand()*132-97,b=.025+rand()**5*.42
 if(sin(x*.72+z*.31)+cos(z*.53-x*.27)>.05)piece(chip,x,height(x,z)-b*.09,z,b*1.4,b*.72,b,rand()>.5?0x4c302a:0x935037,x,rand(),z)
}
const sites=[{x:5,z:-37,name:'The tuning fork'},{x:-24,z:-69,name:'The cistern'},{x:15,z:-103,name:'The sun gate'}]
for(let j=0;j<3;j++){
 let o=sites[j],{x,z}=o,y=o.y=height(x,z)
 for(let s of [-1,1]){
   const h=12+j*2
   piece(cube,x+s*2.72,y+h*.5-2,z,1.8,h+4,3.6,0x302427,.09,0,-s*.062)
   piece(cube,x+s*1.96,y+h*.56,z+.1,.2,h*.89,3.9,0xb9833a,.09,0,-s*.062)
   for(let n=0;n<8;n++)piece(cube,x+s*2.66,y+1+n*.46,z+1.9,1.5,.18,.33,0x865537)
   for(let n=0;n<8;n++)piece(cube,x+s*(4+n*.6),y-2.5,z,1.15,max(.6,10.2-n*.75),6+n*.72,0x703423)
 }
 let token=new T.Group();scene.add(token);token.position.set(x,y+7,z);o.token=token
 for(let n=0;n<2;n++){let ring=new T.Mesh(new T.TorusGeometry(1.42-.23*n,.075,6,40),new T.MeshBasicMaterial({color:n?0xffb24e:0xffe6a1}));ring.rotation.y=n*.8;token.add(ring)}
 let crystal=new T.Mesh(new T.OctahedronGeometry(.5),new T.MeshBasicMaterial({color:0xfff3b0}));crystal.scale.y=2.6;token.add(crystal)
}
function fort(x,z,s){
 let y=height(x,z)-3
 for(let i=0;i<8;i++){
 let a=s*(1-i*.079)
 piece(cube,x,y+i*s*.123,z,a,s*.14,a*.75,0x713e2d)
 for(let n=0;n<32;n++)piece(cube,x+a*((n+.5)/32-.5),y+(i+.1)*s*.123,z+a*.38,a*.01,s*.095,.62,0x341f1d)
 }
 for(let i=-3;i<4;i++)piece(cube,x+i*s*.055,y+s*.98,z,s*.028,s*(.4-.07*abs(i)),s*.16,0x352629)
}
fort(64,-66,31);fort(-69,-107,38);fort(17,-165,47)
for(let i=0;i<84;i++){
 let x=rand()*80-41,h=rand()*22+9
 piece(cube,x,h*.45-5,-146+rand()*6,3,h+6,6,0x482421)
}
for(let [g,items] of batches){
 let m=new T.InstancedMesh(g,new T.MeshLambertMaterial({color:0xffffff}),items.length)
 items.forEach(([mat,col],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col)});m.frustumCulled=false;scene.add(m)
}batches.clear()
