/* THE SHORE. D-Day's surf, tide, boats and crew, joined to the yard's own ground.
   D works in its own metres; its (x,z) is the yard's (x, z-OZ) and its height is the yard's minus Y0. */
const shore=api.shore=(()=>{
 const OZ=SHORE.oz,Y0=SHORE.y0,G=new T.Group();G.position.set(0,Y0,OZ);scene.add(G);
 D.mods.sort((a,b)=>(a.order||50)-(b.order||50));for(const m of D.mods){D.scene=m.name==='beach'?undefined:G;m.init&&m.init()}D.scene=G;
 /* the crew can walk inland: past the beach their ground is the yard's */
 {const s0=D.ground.sample,w0=D.sea.sample,E=.3;D.ground.sample=(x,z,o={})=>{const Z=z+OZ;if(Z>111.5)return s0(x,z,o);const y=ground(x,Z),dx=(ground(x+E,Z)-ground(x-E,Z))/(2*E),dz=(ground(x,Z+E)-ground(x,Z-E))/(2*E),l=1/Math.sqrt(1+dx*dx+dz*dz);o.y=y-Y0;o.nx=-dx*l;o.ny=l;o.nz=-dz*l;o.pack=.9;o.wet=0;o.friction=1;o.cover=0;o.body=null;return o};
  D.sea.sample=(x,z,o={})=>{if(z>-29)return w0(x,z,o);const f=ground(x,z+OZ)-Y0,wet=pond(x,z+OZ)<1;o.eta=wet?waterY-Y0:f-1;o.bed=f;o.depth=wet?Math.max(0,waterY-Y0-f):0;o.u=o.w=o.v=0;o.foam=0;return o}}
 const v=new V(),so={},out={};
 /* ---------- sand from the yard's last metre to under the sea ---------- */
 const axis=(L)=>{const a=[L[0][0]];for(const [f,t,s] of L){const n=Math.round((t-f)/s);for(let i=1;i<=n;i++)a.push(f+(t-f)*i/n)}return a};
 const X=axis([[-210,-60,6],[-60,60,1.5],[60,210,6]]),Z=axis([[128,186,1.5],[186,330,8]]),nx=X.length,nz=Z.length,P=new Float32Array(nx*nz*3),U_=new Float32Array(nx*nz*2),C=new Float32Array(nx*nz*3),I=[];
 for(let j=0,k=0;j<nz;j++)for(let i=0;i<nx;i++,k++){const x=X[i],z=Z[j],y=relief(x,z)-(z<129?.02:0);P.set([x,y,z],k*3);U_.set([(x+160)/320,1-(z+190)/320],k*2);const w=1-sm(-.7,.75,y-Y0),d=.62+.38*(1-w);C.set([d*(1-.03*w),d*(1-.0*w),d*(1+.05*w)],k*3);if(i<nx-1&&j<nz-1)I.push(k,k+nx,k+1,k+1,k+nx,k+nx+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(U_,2));g.setAttribute('color',new T.BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
 const sheet2=sheet(1024),tracks=new T.CanvasTexture(sheet2.canvas);tracks.generateMipmaps=false;tracks.minFilter=T.LinearFilter; // tyre marks on the open sand: x -64..64, z 122..186
 const clockU={value:0};
 const sandMat=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.62});
 sandMat.onBeforeCompile=s=>{s.uniforms.marks={value:tracks};s.uniforms.wt=clockU;s.vertexShader='varying vec3 wP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wP=position;');
  s.fragmentShader='uniform sampler2D marks;uniform float wt;varying vec3 wP;float caus(vec2 p,float t){vec2 q=p*1.05;float a=sin(q.x+sin(q.y*1.3+t)*1.1)+sin(q.y*1.2+sin(q.x*1.1-t*.8)*1.3),b=sin(q.x*1.9-t*.6+sin(q.y*2.3)*.9)+sin(q.y*2.1+t*.7+sin(q.x*1.7)*.8);return pow(1.-abs(a)*.5,5.)*.75+pow(1.-abs(b)*.5,6.)*.45;}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 q=wP.xz;float n=.5+.5*sin(q.x*.46+q.y*.28)*cos(q.y*.31-q.x*.08);vec3 sd=mix(vec3(.80,.66,.46),vec3(.90,.77,.56),n);/* the same grass, dirt and fallen leaves as the woods next to it */float ga=sin(.46*q.x+.28*q.y)*cos(.31*q.y-.08*q.x),gb=sin(1.24*q.x-.73*q.y)*sin(1.19*q.y+.38*q.x),gs=h2(floor(q*6.4))-.5,gw=ga*.46+gb*.31+gs*.52,gr_=smoothstep(.14,.68,gw);vec3 gr=mix(vec3(.306,.349,.196),vec3(.502,.384,.239),gr_)*(1.+gw*.25+gs*.17);{vec2 lc=floor(q*3.1);float lh=h2(lc+7.);if(lh>.8)gr=mix(gr,lh>.95?vec3(.77,.56,.27):lh>.9?vec3(.53,.38,.13):vec3(.25,.21,.15),.5);}diffuseColor.rgb*=mix(sd,gr,smoothstep(1.4,4.2,wP.y+2.95-smoothstep(0.,1.,n)*.8)*smoothstep(50.,64.,abs(q.x)));
   vec2 m=vec2((q.x+64.)/128.,1.-(q.y-122.)/64.);if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.){vec4 t=texture2D(marks,m);diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb,t.a);}
   vec2 tile=q/.275;vec2 c=fract(tile)-.5;float dk=length(c),d0=fwidth(tile.x)+fwidth(tile.y),hit=1.-smoothstep(.18,1.,d0);float r=h2(floor(tile/vec2(4.,2.)));float tip=1.-smoothstep(.26,.31,dk);vec2 cut=abs(fract(tile/vec2(4.,2.))-.5);float seam=min((.5-cut.x)*4.,(.5-cut.y)*2.);
   diffuseColor.rgb*=1.+hit*(-.2*(1.-smoothstep(0.,.042,seam))+.08*(r-.5)+(.13*tip+.25*(c.y-c.x)*tip-.3*(1.-smoothstep(.29,.37,length(c+vec2(-.036,.055))))*(1.-tip)));diffuseColor.rgb+=vec3(.62,.72,.55)*caus(wP.xz,wt*1.1)*smoothstep(-3.05,-3.9,wP.y)*.6;`)};
 const sand=new T.Mesh(g,sandMat);sand.receiveShadow=true;scene.add(sand);
 const mark=(x,z,r,color)=>{if(z<128||abs(x)>63)return;sheet2.fillStyle=color;sheet2.beginPath();sheet2.arc((x+64)*8,(z-122)*16,Math.max(1.6,r*8),0,7);sheet2.fill();markT=true};let markT=false,markN=0;
 /* ---------- the sea: one sheet whose every point is where the water really is ---------- */
 const F=D.sea.field,N=F.N,wx=axis([[-230,-48,14],[-47.5,47.5,1],[48,230,14]].map(a=>a)),wz=axis([[-14,64,1],[64,110,4],[110,420,22]]),mx=wx.length,mz=wz.length,pos=new Float32Array(mx*mz*3),dat=new Float32Array(mx*mz*2),idx=[];
 for(let j=0,k=0;j<mz;j++)for(let i=0;i<mx;i++,k++){pos.set([wx[i],-3,wz[j]],k*3);if(i<mx-1&&j<mz-1)idx.push(k,k+mx,k+1,k+1,k+mx,k+mx+1)}
 const wg=new T.BufferGeometry(),pa=new T.BufferAttribute(pos,3),da=new T.BufferAttribute(dat,2);pa.usage=da.usage=T.DynamicDrawUsage;wg.setAttribute('position',pa);wg.setAttribute('dat',da);wg.setIndex(idx);
 const wu={t:{value:0},cl:{value:0},fogC:{value:scene.fog.color},fogD:{value:0},sunD:{value:new V(-41,46,-37).normalize()}};
 const water=new T.Mesh(wg,new T.ShaderMaterial({uniforms:wu,transparent:true,depthWrite:false,side:T.DoubleSide,extensions:{derivatives:true},
  vertexShader:'attribute vec2 dat;varying vec2 d;varying vec3 w,e;void main(){d=dat;w=(modelMatrix*vec4(position,1.)).xyz;vec4 m=viewMatrix*vec4(w,1.);e=m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:`uniform float t,fogD,cl;uniform vec3 fogC,sunD;varying vec2 d;varying vec3 w,e;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){if(d.x<.012)discard;vec3 g=normalize(cross(dFdx(w),dFdy(w)));if(g.y<0.)g=-g;vec2 p=w.xz;
   float fade=1./(1.+.0009*dot(e,e));vec2 r=vec2(n2(p*1.7+vec2(t*.9,t*.5))-n2(p*1.7+vec2(.35+t*.9,t*.5)),n2(p*1.7+vec2(t*.9,t*.5))-n2(p*1.7+vec2(t*.9,.35+t*.5)))*1.1+vec2(n2(p*5.1-t*1.3)-n2(p*5.1+vec2(.3,0.)-t*1.3),n2(p*5.1-t*1.3)-n2(p*5.1+vec2(0.,.3)-t*1.3))*.5;
   vec3 N=normalize(g+vec3(r.x,0.,r.y)*fade),E=normalize(cameraPosition-w);float c=max(dot(N,E),0.),fr=.03+.55*pow(1.-c,4.);
   vec3 col=mix(vec3(.55,.80,.70),vec3(.17,.60,.56),smoothstep(.05,1.1,d.x));col=mix(col,vec3(.06,.36,.40),smoothstep(1.,4.2,d.x));
   col+=vec3(.05,.13,.10)*clamp(g.z*-1.6,0.,1.);                       // light comes through the face of a wave
   col=mix(col,vec3(.86,.87,.80),fr);vec3 H=normalize(sunD+E);col+=vec3(1.,.93,.75)*pow(max(dot(N,H),0.),180.)*1.5*fade;
   float lace=n2(p*2.3+vec2(0.,t*.25))*.6+n2(p*6.5-vec2(0.,t*.4))*.4,edge=1.-smoothstep(.0,.16,d.x),fo=clamp(d.y*1.15,0.,1.);
   float f=smoothstep(1.16-fo*.86,1.5-fo*.86,lace+.28*fo)+edge*.75*smoothstep(.3,.6,lace);f=clamp(f,0.,1.);col=mix(col,vec3(.97,.97,.92),f);
   if(cameraPosition.y<w.y-.02){vec3 V_=normalize(w-cameraPosition);float cu=abs(dot(normalize(vec3(r.x*1.5+g.x*.6,1.,r.y*1.5+g.z*.6)),V_));vec3 un=mix(fogC*.95,vec3(.72,.95,.93),smoothstep(.5,.93,cu+.2*(n2(p*1.3+t*.3)-.5)));un+=vec3(1.,.98,.85)*pow(max(dot(V_,normalize(sunD*vec3(1.,1.6,1.))),0.),40.)*.9;float k2=fogD*fogD*dot(e,e);gl_FragColor=vec4(mix(fogC,un,exp(-k2)),.93);return;}
   float a=mix(smoothstep(.0,.75,d.x)*.44+.22,.8,smoothstep(.8,4.6,d.x));a=max(max(a,fr*.9),f*.95)*(1.-cl*.78);float k=fogD*fogD*dot(e,e);col=mix(fogC*vec3(.98,.97,.93),col,exp(-k));gl_FragColor=vec4(col,a);}`}));
 water.frustumCulled=false;water.renderOrder=3;G.add(water);
 let odd=0;const line=new Float32Array(9);
 const flood=()=>{const h=F.h,B=F.B,fo=F.foam,x0=F.x0,z0=F.z0;odd++;for(let j=0;j<mz;j++){const z=wz[j];if(z<=64){const r=clamp(Math.round((z-z0)/.5-.5),0,N-1)*N;for(let i=0,k=j*mx;i<mx;i++,k++){const n=r+clamp(Math.round((wx[i]-x0)/.5-.5),0,N-1),H=h[n];pos[k*3+1]=H>.012?B[n]+H:B[n]-.12;dat[k*2]=H;dat[k*2+1]=fo[n]}}
   else if((j+odd)%3===0){for(let q=0;q<9;q++){D.sea.sample(-200+q*50,z,so);line[q]=so.eta}for(let i=0,k=j*mx;i<mx;i++,k++){const a=clamp((wx[i]+200)/50,0,7.999),q=a|0;pos[k*3+1]=mix(line[q],line[q+1],a-q);dat[k*2]=5;dat[k*2+1]=0}}}
  pa.needsUpdate=da.needsUpdate=true};
 /* ---------- the yard's machines ride boats, and weigh them down ---------- */
 const KG=[7600,6800,5200,1700],boats=[];const riders=()=>machines.filter(m=>m.ride);
 D.mod({name:'yard-weight',order:20,step(){for(const m of machines){const c=m.ride;if(c&&!c.sunk)c.body.push(0,-KG[m.i]*9.81,0,m.x,c.body.pos.y,m.z-OZ)}}});D.mods.sort((a,b)=>(a.order||50)-(b.order||50));
 const under=(x,z,y=1e9)=>D.deck.at(x,z-OZ,y-Y0);
 const carry=dt=>{for(const m of machines){m.ride=null;if(m.z<OZ-22||m.slung)continue;const d=under(m.x,m.z,m.alt+1.6);if(d&&d.craft){m.ride=d.ramp?null:d.craft;const b=d.craft.body;if(m.held||D.crafts.indexOf(d.craft)<0)continue;m.x+=d.vx*dt;m.z+=d.vz*dt;m.yaw+=b.ang.y*dt}
   /* hull sides are solid, from inside and out */
   for(const k of[-1,0,1]){const L=m.l*.36*k,q={x:m.x+sin(m.yaw)*L,y:m.alt-Y0+.5,z:m.z+cos(m.yaw)*L-OZ},x=q.x,z=q.z;if(D.hitWalls(q,m===runner?.8:1.02)){m.x+=q.x-x;m.z+=q.z-z;m.v*=.9}}
   const w=depth(m.x,m.z);if(w>.12&&!d){m.v*=Math.exp(-dt*(w*1.5));if(w>1.25)m.v=clamp(m.v,-1.2,1.2);if(abs(m.v)>1.5&&(m.wash=(m.wash||0)+dt*abs(m.v))>.45){m.wash=0;for(const s of[-1,1])toss(new V(m.x+cos(m.yaw)*s+sin(m.yaw)*1.8,Y0+so.eta+.1,m.z-sin(m.yaw)*s+cos(m.yaw)*1.8),4,2.6,0xf2f7ef)}}}
  for(const t of tether.bodies){const r=t.root;if(r.position.z<OZ-22||t.held||t.flight||r.parent!==scene)continue;const d=under(r.position.x,r.position.z,r.position.y+1.2);if(d&&d.craft&&t.velocity.lengthSq()<1){r.position.x+=d.vx*dt;r.position.z+=d.vz*dt;r.position.y=d.y+Y0+(t.centered?t.halfY:0)}}
  if(foot&&foot.z>OZ-22){const d=under(foot.x,foot.z);if(d&&d.craft){foot.x+=d.vx*dt;foot.z+=d.vz*dt}}};
 const depth=(x,z)=>{if(z<OZ-30||abs(x)>47)return z>OZ+20?2:0;D.sea.sample(x,z-OZ,so);return so.depth};
 let acc=0,awake=true,seen=0;const step=dt=>{carry(dt);acc+=dt;let n=0;while(acc>=D.DT&&n<3){if(awake)D.step();acc-=D.DT;n++}if(n===3)acc=0};
 const frame=dt=>{const near=camera.position.z>38||api.hurt?.wake||api.all?.crewSoul||api.all?.whole||D.crafts.some(c=>c.order&&c.phase!=='wait'||Math.hypot(c.body.vel.x,c.body.vel.z)>.4);awake=near;G.visible=sand.visible=near||camera.position.z>-10;if(!near)return;
  api.hurt?.frame();for(const m of D.mods)if(m.name!=='beach'&&m.frame)m.frame(dt,D.time);wu.t.value+=dt;clockU.value=wu.t.value;wu.fogD.value=scene.fog.density*.62;if((seen++&1)===0||dt>.03)flood();if(markT&&++markN%6===0){markT=false;tracks.needsUpdate=true}};
 const boat=(o)=>{const c=D.makeCraft(o);boats.push(c);return c};
 const load=(m,c,lz=0)=>{const p=c.body.toWorld({x:0,y:c.deckY,z:lz},v);m.x=p.x;m.z=p.z+OZ;m.yaw=c.body.yaw;m.v=m.side=m.steer=m.angular=0;m.alt=m.road=p.y+Y0;m.nose=m.roll=0;m.root.position.set(m.x,m.alt,m.z);m.root.rotation.set(0,m.yaw,0,'YXZ')};
 return {wu,OZ,Y0,G,step,frame,boat,load,boats,mark,depth,under,sand,water,get awake(){return awake},height(x,z,y){const d=under(x,z,y);return d?d.y+Y0:-1e9},world:p=>new V(p.x,p.y+Y0,p.z+OZ),reset(){D.reset();boats.length=0;D.sea.surf=.72}}
})();
