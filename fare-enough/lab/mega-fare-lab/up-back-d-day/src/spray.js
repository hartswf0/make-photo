/* SPRAY: few, large, soft sheets of water and some fat drops. Owner: Light. Drawing only: it reads the sea and never pushes it.
   D.spray.burst(x,y,z,vx,vy,vz,count,size)  count is how many sheets you want (1..14 is plenty), size in metres (.2 wheel, .6 step or pail, 1.4 bow slam).
   Everything else is automatic from events: splash, breaker, ramp, aground, foot, and from wheels moving in shallow water. */
D.spray=(()=>{
 const MAX=220,P=[],rnd=D.makeRng(4242);let head=0,geo=null,mesh=null,A=null,B=null,C=null;const o={};
 for(let i=0;i<MAX;i++)P.push({life:0,age:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,s:1,grow:0,rot:0,kind:0,base:0,a:1});
 const add=(x,y,z,vx,vy,vz,s,life,kind,a,base)=>{const p=P[head];head=(head+1)%MAX;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.s=s;p.life=life;p.age=0;p.kind=kind;p.a=a;p.base=base;p.rot=rnd()*6.28;p.v=rnd()*4|0;return p};
 const S={count:0,
  burst(x,y,z,vx=0,vy=2,vz=0,n=6,size=.6){
   if(!D.scene)return;n=Math.min(16,Math.max(1,Math.round(n)));D.sea.sample(x,z,o);const base=Math.max(o.eta,o.bed),g=Math.sqrt(size);
   for(let i=0;i<n;i++){const a=rnd()*6.283,r=rnd()*size*.7,k=.55+rnd()*.7;add(x+Math.cos(a)*r,y+rnd()*size*.15,z+Math.sin(a)*r,vx*k+Math.cos(a)*g*.9,vy*k,vz*k+Math.sin(a)*g*.9,size*(.55+rnd()*.6),.45+.42*g+rnd()*.25,0,.8,base)}
   /* drops: about one per sheet, each big enough to be seen as a drop */
   for(let i=0;i<Math.ceil(n*1.1);i++){const a=rnd()*6.283,k=.8+rnd()*.9;add(x,y+.05,z,vx*k+Math.cos(a)*g*1.7,vy*k*1.15,vz*k+Math.sin(a)*g*1.7,.045+.075*g*rnd()+.02*g,.7+.6*g,1,1,base)}},
  init(){
   geo=new THREE.InstancedBufferGeometry();const q=new THREE.PlaneGeometry(1,1);geo.index=q.index;geo.attributes.position=q.attributes.position;geo.attributes.uv=q.attributes.uv;
   const at=n=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);a.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(n,a);return a};A=at('ia');B=at('ib');C=at('ic');
   mesh=new THREE.Mesh(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms:D.look.u,
    vertexShader:`attribute vec4 ia,ib,ic;varying vec2 v;varying vec4 k;varying float wy,vv;void main(){ // ia pos,size  ib velocity,rotation  ic alpha,kind,base height,variant
     v=uv;k=ic;vv=ic.w;vec3 sp=(viewMatrix*vec4(ib.xyz,0.)).xyz;vec4 c=viewMatrix*vec4(ia.xyz,1.);vec2 d=length(sp.xy)>.2?normalize(sp.xy):vec2(0.,1.);float st=ic.y>.5?1.+min(1.6,length(sp.xy)*.22):1.+min(1.1,length(sp.xy)*.22);
     vec2 q=position.xy;if(ic.y<.5){float s=sin(ib.w),e=cos(ib.w);v=mat2(e,s,-s,e)*(uv-.5)+.5;}
     vec2 off=(d*q.y*st+vec2(d.y,-d.x)*q.x/sqrt(st))*ia.w;c.xy+=off;c.z+=.15;wy=ia.y+off.y*.8;gl_Position=projectionMatrix*c;}`,
    fragmentShader:`uniform sampler2D uNoise;uniform vec3 uAmb,uSunCol;uniform float uLamps,uNight;varying vec2 v;varying vec4 k;varying float wy,vv;void main(){
     vec2 p=v*2.-1.;float r=length(p),a;float lit=1.;if(k.y<.5){vec4 n=texture2D(uNoise,v*.21+vv*vec2(.27,.41));float body=n.b*.55+n.a*.6;a=smoothstep(1.,.15,r+(.5-body)*.9);float tear=texture2D(uNoise,v*.8+vv*.31).a;a*=smoothstep(.42,.80,body*.35+tear*.8+(1.-r)*.30+(k.x-.8)*.7);a*=.86*smoothstep(1.,.62,r);lit=.80+.38*n.a+p.y*.08;a*=smoothstep(-.04,.30,wy-k.z);}
     else{a=smoothstep(1.,.72,r);lit=.75+.6*smoothstep(.6,.0,length(p-vec2(-.25,.35)));}
     a*=min(1.,k.x*1.15);if(a<.01)discard;vec3 c=vec3(.95,.96,.96)*(uAmb*1.02+uSunCol*.55)*lit*(1.-.38*uNight)+vec3(.01,.30,.30)*uLamps*.35;
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`}));
   mesh.frustumCulled=false;mesh.renderOrder=5;D.scene.add(mesh)},
  clear(){for(const p of P)p.life=0},
  frame(dt){
   if(!mesh)return;let n=0;const a=A.array,b=B.array,c=C.array;
   for(const p of P){if(p.life<=0)continue;p.age+=dt;const f=p.age/p.life;if(f>=1){p.life=0;continue}
    const dr=Math.exp(-dt*(p.kind?.25:1.9));p.vx*=dr;p.vz*=dr;p.vy=p.vy*(p.kind?1:Math.exp(-dt*.9))-9.81*dt*(p.kind?1:.72);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(p.kind&&p.vy<0&&p.y<p.base){p.life=0;continue}
    const s=p.kind?p.s:p.s*(.45+1.15*Math.sqrt(f)),i=n*4;a[i]=p.x;a[i+1]=p.y;a[i+2]=p.z;a[i+3]=s;b[i]=p.vx;b[i+1]=p.vy;b[i+2]=p.vz;b[i+3]=p.rot+f*.5;c[i]=p.a*(p.kind?1:Math.min(1,(1-f)*1.5)*Math.min(1,f*14));c[i+1]=p.kind;c[i+2]=p.base;c[i+3]=p.v;n++}
   S.count=geo.instanceCount=n;mesh.visible=n>0;if(n){A.needsUpdate=B.needsUpdate=C.needsUpdate=true}}};
 return S})();
D.mod({name:'spray',order:61,
 init(){if(!D.scene)return;D.spray.init();const S=D.spray,E=D.events,up=(p,k=0)=>p.y??(D.sea.sample(p.x,p.z).eta+k);
  let tick=-1,used=0;const ok=n=>{if(D.tick!==tick){tick=D.tick;used=0}return(used+=n)<=20}; // no more than a couple of splashes in one step, whoever asks
  E.listen('splash',e=>{const p=e.pos;if(!p)return;const size=D.clamp(e.size||Math.cbrt((e.impulse||300)/1000)*.75,.18,1.7),n=Math.round(2+size*5),v=1.4+size*2;if(size>.2&&ok(n))S.burst(p.x,up(p),p.z,(e.vx||0)*.5,v,(e.vz||0)*.5,n,size)});
  E.listen('breaker',e=>{const p=e.pos;if(!p)return;const s=D.clamp((e.size||.6)*1.1,.35,1.3);if(ok(4))S.burst(p.x,up(p,.1),p.z,0,1.2+s*1.3,-1.6-s,3,s)});
  E.listen('ramp',e=>{const p=e.pos;if(!p||e.what!=='slap'&&e.what!=='land')return;const w=D.sea.sample(p.x,p.z).depth;if(w<.03)return;for(const k of[-1,0,1])S.burst(p.x+k*1.1,up(p),p.z,k*1.6,2.6,-1.8,4,.85)});
  E.listen('aground',e=>{const p=e.pos;if(!p)return;const w=D.sea.sample(p.x,p.z).depth;if(w<.05)return;const s=D.clamp((e.speed||1)*.35,.3,1.2);S.burst(p.x,up(p),p.z,0,1+s*2,-1.2,Math.round(3+s*4),s)});
  E.listen('foot',e=>{const p=e.pos;if(p&&e.wet>.6&&D.sea.sample(p.x,p.z).depth>.06&&ok(1))S.burst(p.x,up(p),p.z,0,.9,0,1,.26)})},
 reset(){D.spray.clear?.()},
 frame(dt){ // wheels and tracks throwing water behind them
  if(!D.scene)return;dt=Math.min(dt,.05);this.acc=(this.acc||0)+dt;if(this.acc>.07&&!D.paused){this.acc=0;for(const b of D.beasts||[]){const q=b.body;if(!q||b.swims)continue;const v=Math.hypot(q.vel.x,q.vel.z);if(v<1.3)continue;const s=q.size,k=this.side=-(this.side||1);const p=q.toWorld({x:k*s.x*.42,y:-s.y*.4,z:-s.z*.4}),w=D.sea.sample(p.x,p.z);if(w.depth>.03&&w.depth<.9)D.spray.burst(p.x,w.eta,p.z,-q.vel.x*.25,1+v*.4,-q.vel.z*.25,1,D.clamp(.16+v*.09,.2,.6))}}
  D.spray.frame(dt)}
});
