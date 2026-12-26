 /* ================= UP HIGH. A map of the top of everything that stands still, drawn from above, so small things can walk on floors, land on roofs and look out from them. ================= */
 const HI=(()=>{const CS=.25,X0=-76,Z0=-128,N=224,TX=4,TZ=6,NX=N*TX,NZ=N*TZ,NO=-30000,topM=new Int16Array(NX*NZ).fill(NO),lowM=new Int16Array(NX*NZ).fill(NO),W_=N*CS;
  const NAMES=/^(The den|Garage •|The red camper|Old aluminum|Utility trailer|Cane Creek roller|Creek Salvage|Builders garage|Railroad|Dry Creek|Junkyard war)/,queue=[],wait=new Map();let rt=null,cam_,sc,mat,buf,dead=false,n=0;
  const init=()=>{rt=new T.WebGLRenderTarget(N,N,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false});rt.texture.encoding=T.LinearEncoding;cam_=new T.OrthographicCamera(-W_/2,W_/2,W_/2,-W_/2,.1,130);cam_.up.set(0,0,-1);buf=new Uint8Array(N*N*4);
   mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{H:{value:Array.from({length:64},()=>new T.Vector4())},box:{value:new T.Vector4()},low:{value:0}},vertexShader:`varying vec3 w_;void main(){vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
p=modelMatrix*p;w_=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec3 w_;uniform vec4 H[64];uniform vec4 box;uniform float low;
float hh(int i,int j){int k=j*16+i;vec4 v=H[k/4];int m=k-(k/4)*4;return m==0?v.x:m==1?v.y:m==2?v.z:v.w;}
void main(){vec2 q=clamp((w_.xz-box.xy)*box.z,0.,14.999);int i=int(q.x),j=int(q.y);vec2 f=fract(q);float g=mix(mix(hh(i,j),hh(i+1,j),f.x),mix(hh(i,j+1),hh(i+1,j+1),f.x),f.y);
if(w_.y<g-.5||low>.5&&w_.y>g+1.)discard;float v=clamp((w_.y+30.)/100.,0.,.999999);vec3 e=fract(v*vec3(1.,255.,65025.));e.xy-=e.yz/255.;gl_FragColor=vec4(e,1.);}`});sc=new T.Scene();sc.autoUpdate=false;sc.overrideMaterial=mat};
  const draw=(k,low)=>{const tx=k%TX,tz=Math.floor(k/TX),x0=X0+tx*W_,z0=Z0+tz*W_,H=mat.uniforms.H.value,st=W_/15;for(let j=0;j<16;j++)for(let i=0;i<16;i++)H[(j*16+i)>>2].setComponent((j*16+i)&3,ground(x0+i*st,z0+j*st));mat.uniforms.box.value.set(x0,z0,1/st,0);mat.uniforms.low.value=low?1:0;cam_.position.set(x0+W_/2,80,z0+W_/2);cam_.lookAt(x0+W_/2,0,z0+W_/2);cam_.updateMatrixWorld();
   const roots=scene.children.filter(o=>o.visible&&NAMES.test(o.name)),flip=[],hide_=[];for(const h of HOUSES)if(!h.lid.visible)flip.push(h.lid);for(const o of flip)o.visible=true;for(const c of cars)if(c.root.visible)hide_.push(c.root);for(const d of gates)if(d.o.visible)hide_.push(d.o);for(const o of hide_)o.visible=false;sc.children=roots;
   const was=renderer.getRenderTarget(),au=renderer.shadowMap.autoUpdate,cc=renderer.getClearColor(new T.Color()),ca=renderer.getClearAlpha(),ac=renderer.autoClear;try{renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.autoClear=true;renderer.clear();if(handheld)api.pasture?.survey(cam_,roots);renderer.render(sc,cam_);readQueue.read(rt,N,handheld?new Uint8Array(buf.length):buf,saveTile)}finally{if(handheld)api.pasture?.restore();renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);renderer.autoClear=ac;renderer.shadowMap.autoUpdate=au;for(const o of flip)o.visible=false;for(const o of hide_)o.visible=true;sc.children=[]}
   function saveTile(buf){const M=low?lowM:topM;for(let r=0;r<N;r++){const o=(tz*N+N-1-r)*NX+tx*N;for(let i=0;i<N;i++){const a=(r*N+i)*4;M[o+i]=buf[a+3]<128?NO:Math.round(((buf[a]/255+buf[a+1]/65025+buf[a+2]/16581375)*100-30)*100)}}}};
  for(const k of[5,9,1,13,6,10,2,14,4,8,12,16,17,18,19,20,21,22,23,0,3,7,11,15])queue.push([k,0],[k,1]);
  const mark=(x,z,r=7)=>{for(const a of[-r,r])for(const b of[-r,r]){const i=Math.floor((x+a-X0)/W_),j=Math.floor((z+b-Z0)/W_);if(i>=0&&j>=0&&i<TX&&j<TZ)wait.set(j*TX+i,clock+.5)}};
  const get=(M,x,z)=>{const u=(x-X0)/CS-.5,v=(z-Z0)/CS-.5,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=NX-1||j>=NZ-1)return -99;const o=j*NX+i,a=M[o],b=M[o+1],c=M[o+NX],d=M[o+NX+1],lo=Math.min(a,b,c,d),hi=Math.max(a,b,c,d),f=u-i,g=v-j;if(hi-lo<30)return hi<=NO?-99:((a*(1-f)+b*f)*(1-g)+(c*(1-f)+d*f)*g)/100;const q=M[(g>.5?j+1:j)*NX+(f>.5?i+1:i)];return q<=NO?-99:q/100};
  const top=(x,z)=>get(topM,x,z),foot=(x,z,y)=>{let g=ground(x,z,y);const l=get(lowM,x,z);if(l>g&&l<=y+.4)g=l;const t=get(topM,x,z);if(t>g&&t<=y+.4)g=t;return g};
  /* walls, for something small at a height */
  const past=(x,z,y,r=.15)=>{const q=WORKS.push(x,z,y+.12,r);if(q){x=q[0];z=q[1]}if(y<ground(x,z)+1.3){const s=separate(x,z,r*.6);x=s[0];z=s[1]}return[x,z]};
  const step=dt=>{if(dead)return;if(queue.length){if(handheld||++n>40&&n%3===0)try{if(!rt)init();draw(...queue.shift());if(!queue.length)roosts()}catch(e){dead=true;console.warn('high',e)}return}if(wait.size&&(soul?.q||n++%30===0))for(const [k,t] of wait)if(clock>t||t>clock+2){wait.delete(k);queue.push([k,0],[k,1]);break}};
  /* the birds that live here take to the roofs too */
  const ROOST=[[17.6,8.4],[82,33.2],[70.2,33.4],[94,33.4],[79,54],[-16,-32],[9,-98],[-20,2],[-28,-52],[-14,45]];const roosts=()=>{if(roosts.d)return;roosts.d=1;const L=ROOST.map(([x,z])=>{let b=null;for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const X=x+i*.5,Z=z+j*.5,y=top(X,Z);if(y>ground(X,Z)+1.5&&(!b||y>b.y+.05))b=new V(X,y,Z)}return b}).filter(Boolean);let i=0;for(const q of herd.targets())if(q.a.bird&&q.a.sites){let b=null,bd=48;for(const s of L){const d=s.distanceTo(q.a.sites[0]);if(d<bd&&!s.n){bd=d;b=s}}if(b&&i++%2===0){b.n=1;q.a.sites[1]=b}}HI.L=L};
  api.foot=foot;api.top=top;api.past=past;
  for(const k of['smash','back','mendNear','bit']){const f=WORKS[k];WORKS[k]=(...a)=>{const r=f(...a),o=typeof a[0]==='number'?{x:a[0],z:k==='smash'?a[2]:a[1]}:a[0]?.wc||a[0];if(o&&Number.isFinite(o.x)&&Number.isFinite(o.z))mark(o.x,o.z,k==='mendNear'?14:7);return r}}
  /* house floors are floors for everybody */
  api.floors=HOUSES.map(h=>[h.cx,h.cz,h.w/2+.1,h.d/2+.1,h.y+.025]);
  const lift=()=>soul?Math.max(0,soulAt().y-(soul.p?.5:0)-ground(soulAt().x,soulAt().z)):0,small=()=>!!soul?.q&&!soul.q.donkey&&!soul.q.on;
  const redo=()=>{if(!rt)init();for(let k=0;k<TX*TZ;k++){draw(k,0);draw(k,1)}queue.length=0;wait.clear();roosts()};
  return{redo,get dead(){return dead},get waiting(){return wait.size+queue.length},foot,top,past,mark,step,lift,small,get perched(){return small()&&lift()>2.1&&!soul.q.rag},get ready(){return!queue.length},topM,lowM,NX,NZ,L:[]}})();
