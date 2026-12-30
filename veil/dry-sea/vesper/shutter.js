// The Last Flag • VEIL field entry 05
const shell=`<style>
*{box-sizing:border-box} :host{--sun:#ffb16f;--faint:#cdb696;--rim:#584433;--ink:#ffebc8;color:var(--ink);font:16px Type,serif}
.app{height:100%;display:flex;flex-direction:column;background:#16110e;overflow:hidden;user-select:none;-webkit-user-select:none}
button,a{font:normal 20px/1 Press,sans-serif;letter-spacing:.02em;text-transform:uppercase;white-space:nowrap;border:1px solid var(--rim);border-radius:3px;color:inherit;background:#211912;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 12px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
button:active,a:active,button[aria-pressed=true]{border-color:var(--sun);color:var(--sun)}
.top{display:flex;gap:8px;padding:calc(7px + env(safe-area-inset-top)) 3% 7px;align-items:center;border-bottom:1px solid var(--rim)}
.top a{color:var(--sun);background:none;border:none;padding:0}
.top b{font:normal 25px/1 Press;letter-spacing:.04em;flex:1;text-align:center;text-transform:uppercase}
.top button{background:none;font:italic 21px Type}
.panes{flex:1;display:grid;min-height:0;grid-template-columns:1fr 1fr}
.rig,.wall{position:relative;min-height:0;min-width:0;overflow:hidden;isolation:isolate}
.rig{background:radial-gradient(ellipse at center,#524133 0%,#29231d 46%,#100e0d 83%);grid-area:1/1}
.wall{grid-area:1/2;background:#30271f;touch-action:none;cursor:ew-resize;border-left:1px solid var(--rim)}
canvas,.back{display:block;width:100%;height:100%;position:absolute;inset:0}
#view{touch-action:none;cursor:grab}
#view:active{cursor:grabbing}
.mono,.label{font:600 11px/1.3 monospace;color:var(--sun);text-transform:uppercase;letter-spacing:.09em}
.label,.stat,.note{position:absolute;pointer-events:none;z-index:2;text-shadow:0 1px 5px #0d0907}
.label{left:18px;top:16px}
.stat{top:14px;right:18px;font:normal 23px/1 Press;color:var(--ink)}
.note{bottom:13px;right:0;left:0;text-align:center;font-size:14px;color:#edd9bc}
#wall{mix-blend-mode:screen;pointer-events:none}
#grain{opacity:.87}
.views{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:6px}
.views button{font-size:17px;background:#19130ee6}
.controls{border-top:1px solid var(--rim);padding:12px 4% calc(14px + env(safe-area-inset-bottom));background:#17120e}
.wrap{margin:auto;max-width:900px}
.read,.line{display:flex;gap:12px;align-items:center;justify-content:space-between}
.read{margin-bottom:6px}
#story{font-style:italic;font-size:16px;color:#efd9b4}
#cue{background:var(--sun);color:#211309;border-color:var(--sun);min-width:103px}
input{flex:1;min-width:20px;appearance:none;margin:0;height:50px;cursor:ew-resize;background:transparent;touch-action:none}
input::-webkit-slider-runnable-track{height:8px;background:linear-gradient(to right,#6a5440 var(--s),#ffc17c var(--s));border-radius:3px}
input::-webkit-slider-thumb{appearance:none;width:32px;height:40px;margin-top:-16px;border:2px solid #fcd597;border-radius:5px;box-shadow:0 2px 8px #0009;background:repeating-linear-gradient(90deg,#eca970 0 3px,#a65a28 3px 5px)}
input::-moz-range-track{background:var(--rim);height:8px}input::-moz-range-thumb{width:30px;height:38px;background:var(--sun)}
#out{font-size:13px;color:var(--ink);white-space:nowrap}
dialog{max-height:88dvh;color:var(--ink);width:min(460px,94vw);background:#241c16;border:1px solid var(--rim);border-radius:5px;padding:21px;line-height:1.4}
dialog::backdrop{background:#000a}dialog h2{font:normal 36px/1 Press;text-transform:uppercase;margin:10px 0}
dialog p{margin:10px 0 16px}dialog a{font-size:17px}dialog button{width:100%;margin-top:14px;color:var(--sun)}
#fallback{position:absolute;inset:0;pointer-events:none}#fallback[hidden]{display:none}
@media(max-aspect-ratio:10/9){
.panes{grid-template-columns:1fr;grid-template-rows:43% 57%}
.rig{grid-area:2/1}.wall{grid-area:1/1;border-left:none;border-bottom:1px solid var(--rim)}
}
@media(max-width:600px){.label{top:11px;left:13px}.stat{top:9px;right:13px;font-size:21px}.line{gap:8px}.note{bottom:10px;font-size:13px}.line button{padding:0 9px;font-size:18px}.top b{font-size:22px}.top a{font-size:18px}.top{gap:6px}.views{bottom:5px}.views button{font-size:16px;padding:0 10px}.controls{padding:8px 3.3% calc(8px + env(safe-area-inset-bottom))}#cue{min-width:79px}#story{font-size:14px}.read{gap:4px;margin-bottom:2px}#out{font-size:11px}}
@media(max-height:500px) and (orientation:landscape){
.top{padding:0 2%;height:46px}.controls{padding:2px 3% calc(2px + env(safe-area-inset-bottom))}.wrap{display:flex;gap:12px;align-items:center}.read{margin:0;flex-direction:column;gap:2px;min-width:134px}.line{flex:1;gap:7px}.line button{font-size:17px}#story{font-size:13px}.views{bottom:2px}.views button{font-size:15px;min-height:40px}.label{top:7px;left:9px}.stat{top:5px;right:9px}.note{font-size:12px;bottom:5px}
}
@media(max-width:360px){#story{font-size:12px}.top b{font-size:18px}.label{font-size:10px}.views button{padding:0 7px}.line{gap:5px}}
</style>
<div class="app">
<div class="top"><a href="#05" aria-label="Back to The last flag">‹ Field book</a><b>05 &nbsp; Vesper</b><button id="info" aria-label="Build and optical notes">i</button></div>
<div class="panes">
<section class="wall" aria-label="Simulated light on the wall. Drag left to shut."><canvas id="grain"></canvas><canvas id="wall"></canvas><div class="label">Wall · 260 mm</div><div class="stat" id="flux"></div><div class="note" id="answer">Drag the light left to close</div></section>
<section class="rig"><canvas id="view"></canvas><canvas id="fallback" hidden></canvas><div class="label">Manual shutter</div><div class="stat" id="angle"></div>
<div class="views"><button id="home">Orbit</button><button id="front">Axial</button><button id="side">Drive</button><button id="split" aria-pressed="false">Explode</button></div></section>
</div>
<div class="controls"><div class="wrap"><div class="read"><span id="story">Two cuts. Hold it wide.</span><span class="mono" id="out"></span></div>
<div class="line"><button id="closeB">Shut</button><input type="range" min="0" max="180" value="180" aria-label="Shutter opening"><button id="openB">Open</button><button id="cue">Signal ×2</button></div></div></div>
<dialog><div class="mono">The last flag &nbsp; / &nbsp; Vesper</div><h2>Inés at the signal</h2><p>Pull left until the leaves meet the stop. Push right. Repeat, then hold it wide for the locomotive. Signal ×2 plays both cuts with sound.</p><p>Drag the model to turn it. Pinch to zoom. In Drive, grab the ribbed slide. Explode separates the parts while the wall keeps showing the assembled shutter.</p><p>The percentage shows simulated light on the wall relative to fully open. The model samples a diffuse source at 37 points and projects the leaves through an 18 mm port. Warm spill is illustrative. No measured brightness or blackout rating.</p><p>Cold bench prototype. Use the bolted dummy with a separate dim LED. Keep the NEBO off and separate. Fit, heat and retention remain untested.</p>
<a target="_blank" rel="noopener" href="vesper/Vesper-Workshop.pdf">Drawings ↗</a> <a href="vesper/Vesper-Fit-Kit.zip" download>Fit kit ↓</a><button id="done">Back to Vesper</button></dialog></div>
`;
const flux=[100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 99.99, 99.95, 99.84, 99.61, 99.21, 98.6, 97.79, 96.81, 95.7, 94.44, 93.16, 91.81, 90.33, 88.83, 87.26, 85.62, 83.93, 82.2, 80.51, 78.7, 76.89, 75.01, 73.24, 71.29, 69.4, 67.56, 65.54, 63.59, 61.67, 59.75, 57.75, 55.76, 53.81, 51.78, 49.84, 47.91, 45.9, 44.03, 41.99, 40.01, 38.08, 36.14, 34.2, 32.33, 30.46, 28.52, 26.58, 24.72, 22.95, 21.1, 19.32, 17.52, 15.71, 13.96, 12.17, 10.46, 8.81, 7.1, 5.41, 3.77, 2.15, 0.51, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
const src=path=>new URL(path,import.meta.url).href;
export function mount(host){
 const shadow=host.attachShadow({mode:'open'});shadow.innerHTML=shell;
 const $=s=>shadow.querySelector(s),cv=$('#view'),bar=$('input'),wall=$('#wall'),grain=$('#grain'),fb=$('#fallback'),plate=$('.wall');
 let T,parts,visible=!host.hidden,disc,R,cam,scene,root,az=1.04,el=.39,zoom=1,separate=0,ex=false,pull=0,mode='home',anim=null,need=true,meshes=[],yoke;
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const degrees=p=>Math.acos((9-p/10)/Math.sqrt(162))*180/Math.PI-45;
 const atlas=new Image();atlas.onload=()=>{ready=true;draw()};atlas.onerror=()=>{$('#answer').textContent='Wall data unavailable · Reload to retry'};atlas.src=src('light.png');
 let ready=false,side=0,last=-1;
 const tint=document.createElement('canvas');tint.width=tint.height=192;
 const glow=document.createElement('canvas');glow.width=glow.height=56;
 const swatch=tint.getContext('2d',{willReadFrequently:true});
 const browserDPI=()=>Math.min(2,devicePixelRatio||1);
 function texture(){
  const w=grain.width,h=grain.height,c=grain.getContext('2d');
  let seed=734;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const m=Math.min(w,h),cx=w/2,cy=h/2,px=m/69;
  // Layered plaster grain. Preserve the same surface between shutter positions.
  c.fillStyle='#5c4938';c.fillRect(0,0,w,h);
  for(let z of [8,24,76,205,500]){
   const noise=document.createElement('canvas');noise.width=Math.round(z*w/m);noise.height=Math.round(z*h/m);
   let l=noise.getContext('2d'),im=l.createImageData(noise.width,noise.height);
   for(let i=0;i<im.data.length;i+=4){
    const v=rand()*205+22;im.data.set([v,v*.84,v*.68,255],i)
   }
   l.putImageData(im,0,0);c.globalAlpha=z===500?.43:.25;c.globalCompositeOperation='overlay';c.drawImage(noise,0,0,w,h)
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=1;
  let gr=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(m*.66,w*.61));
  gr.addColorStop(0,'#100a0744');gr.addColorStop(.66,'#100904a0');gr.addColorStop(1,'#100904ee');c.fillStyle=gr;c.fillRect(0,0,w,h);
  c.save();c.translate(cx,cy);c.scale(px,px);
  const l=(x,y,X,Y,col,d)=>{c.strokeStyle=col;c.lineWidth=d;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
  for(let k of [-1,1]){
   let x=k*Math.max(31,w/px*.397);
   l(x,-100,x,100,'#150e09a6',.65);l(x+.46,-100,x+.46,100,'#c6a68248',.22)
   for(let j of [-1,1]){
    let a=x-k*3.7,b=j*17;
    c.beginPath();c.arc(a,b,1.25,0,Math.PI*2);c.fillStyle='#201815';c.fill();
    c.beginPath();c.arc(a,b-.18,1.03,0,Math.PI*2);c.fillStyle='#564735';c.fill();l(a-.63,b+.36,a+.63,b-.72,'#1c1410',.32)
   }
   for(let j=-4;j<5;j++)l(k*26,j*5,k*(j?27:29),j*5,'#d9c19c85',.16)
  }
  for(let r of [20,22]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.lineWidth=.12;c.strokeStyle='#e8cc9b68';c.stroke()}
  for(let i=0;i<40;i++){c.rotate(Math.PI/20);l(0,22,0,i%10?.8+22:25,'#f6d39b9c',i%10?.13:.29)}
  for(let i=0;i<3900;i++){
   const x=(rand()-.5)*w/px,y=(rand()-.5)*h/px;
   l(x,y,x+rand()*.43,y+rand()*.18,i%3?'#190f0b55':'#ffeeaf38',rand()*.24)
  }
  c.restore();
 }
 function paintWall(){
  const w=Math.round(grain.clientWidth*browserDPI()),h=Math.round(grain.clientHeight*browserDPI());if(!w||!h)return;
  if(grain.width!==w||grain.height!==h||!side){grain.width=wall.width=w;grain.height=wall.height=h;side=Math.min(w,h)*50/69;texture();last=-1}
  if(!ready||pull===last)return;
  last=pull;
  let ctx=wall.getContext('2d');ctx.clearRect(0,0,w,h);
  if(!flux[pull])return;
  let id=Math.max(0,pull-68);
  swatch.drawImage(atlas,(id%10)*192,Math.floor(id/10)*192,192,192,0,0,192,192);
  let im=swatch.getImageData(0,0,192,192),p=im.data;
  for(let i=0;i<p.length;i+=4){
    let a=p[i]/255,noise=(((Math.imul((i^i>>>9),0x45d9f3b)>>>11)^Math.imul(i,0x1b873593))>>>27)*.55-8;
    p[i]=a**.73*(249+noise);p[i+1]=a*(195+noise);p[i+2]=a**1.45*(106+noise)
  }
  swatch.putImageData(im,0,0);
  let g=glow.getContext('2d');g.fillStyle='black';g.fillRect(0,0,56,56);g.filter='blur(5px)';g.drawImage(tint,1,1,54,54);g.filter='none';
  ctx.globalAlpha=1;ctx.drawImage(tint,(w-side)/2,(h-side)/2,side,side);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.26;ctx.drawImage(glow,(w-side*1.08)/2,(h-side*1.08)/2,side*1.08,side*1.08);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 }
 function build(){
 R=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});R.setPixelRatio(Math.min(2,devicePixelRatio));R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;
 scene=new T.Scene();root=new T.Group();scene.add(root);cam=new T.OrthographicCamera(-1,1,1,-1,.1,1500);
 const studio=document.createElement('canvas');studio.width=1024;studio.height=512;let ctx=studio.getContext('2d');
 let grad=ctx.createLinearGradient(0,0,0,512);['#ffe9c7','#9d9288','#35312c','#141413','#766751'].forEach((c,i)=>grad.addColorStop(i/4,c));ctx.fillStyle=grad;ctx.fillRect(0,0,1024,512);
 for(let [x,y,w,h,c] of [[35,100,111,256,'#fff4d6'],[220,0,130,300,'#151516'],[370,60,50,220,'#ffffff'],[556,115,164,180,'#fff2d6'],[740,25,44,372,'#151413'],[856,45,88,234,'#deebff']]){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 let env=new T.CanvasTexture(studio);env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;
 scene.add(new T.HemisphereLight(0xfff2dd,0xfacda4,1.05));
 for(let [x,y,z,c,i] of [[20,110,65,0xffefdb,2.1],[-70,40,-30,0xffca91,2.6],[90,-40,-70,0xc8deff,1.6],[-15,-60,25,0xffc897,.45]]){
 let l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
 let mats={};for(let [key,color,metal,rough] of [['iron',0x484e50,.76,.39],['carbon',0x292b2a,.38,.53],['brass',0xb67437,.7,.4],['gold',0xe6ac57,.75,.3],['copper',0xba5428,.7,.33],['steel',0xabb4b5,.84,.3],['black',0x211e1b,.05,.86]]){
 mats[key]=new T.MeshStandardMaterial({color,metalness:metal,roughness:rough})}
 for(let [name,col,g,e,coat,p,f] of parts){
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(f);geo=geo.toNonIndexed();geo.computeVertexNormals();
 let obj=new T.Group(),m=new T.Mesh(geo,mats[col]);obj.add(m);
 if(coat){
 let last=-1;for(let i=0;i<f.length;i+=3){let j=geo.attributes.normal.getY(i)*g<-.45?1:0;if(j!==last){geo.addGroup(i,3,j);last=j}else geo.groups.at(-1).count+=3}m.material=[mats.copper,mats.black]}
 if(name.includes('_')||name==='Nut'||name==='Socket'){
 let edge=new T.LineSegments(new T.EdgesGeometry(geo,32),new T.LineBasicMaterial({color:col==='copper'?0xffb478:col==='brass'?0xfcd383:0xc7bba3,transparent:true,opacity:col==='copper'?.53:.29}));obj.add(edge)}
 let ax=g===1?56:42;if(Math.abs(g)===1){for(let q of obj.children)q.position.set(-ax,-g*43,0)}
 root.add(obj);meshes.push({name,obj,g,e:V(...e),ax});if(g===2)yoke=m;
 }
 disc=new T.Mesh(new T.CircleGeometry(8.98,96),new T.MeshBasicMaterial({color:0xffdf9f,toneMapped:false}));disc.rotation.y=Math.PI/2;disc.position.x=.05;meshes[0].obj.add(disc);
 // Printed witness lines and stamped identifiers on the dry outer faces
 function mark(id,x,y,z,w,h,txt,color,angle=0){
 let q=document.createElement('canvas');q.width=768;q.height=128;let a=q.getContext('2d');a.fillStyle=color;a.font='bold 97px monospace';a.textAlign='center';a.textBaseline='middle';a.fillText(txt,384,65,754);
 let map=new T.CanvasTexture(q);map.colorSpace=T.SRGBColorSpace;let obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));obj.position.set(x,y,z);obj.rotation.z=angle;meshes[id].obj.add(obj)}
 mark(2,28,45,32.08,25,4,'V E S P E R','#ffe1a5');mark(2,21,-45,32.08,15,3.7,'III  /  A','#e3c798');mark(4,40,-10,36.58,20,2.2,'‹  SHUT    OPEN  ›','#321d10');
 for(let [x,y] of [[56,43],[42,-43]])for(let i=0;i<28;i++){let t=Math.PI*2*i/28;let b=new T.Mesh(new T.BoxGeometry(1.6,.38,.08),mats.gold);b.position.set(x+6*Math.cos(t),y+6*Math.sin(t),32.06);b.rotation.z=t;meshes[2].obj.add(b)}
}

 // The wall and section are usable while the 3D assets load, or without WebGL.
 function section(){
  let w=fb.width=fb.clientWidth*browserDPI(),h=fb.height=fb.clientHeight*browserDPI(),q=Math.min(w/192,(h-55*browserDPI())/168);if(q<=0)return;
  let c=fb.getContext('2d');c.translate(w*.5,h*.46);c.scale(q,q);c.translate(-20,0);
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  rect(-60,-22,60,44,'#77604b');rect(-18,-27,18,54,'#ba8c5d');rect(0,-50,10,100,'#937253');rect(-60,-9,71,18,'#1e1611');
  for(let y of [-43,43]){rect(0,y-4,56,8,'#837c6d')}
  c.save();c.beginPath();c.moveTo(-40,-8);c.lineTo(10,-8);c.lineTo(110,-14*flux[pull]/100);c.lineTo(110,14*flux[pull]/100);c.lineTo(10,8);c.lineTo(-40,8);c.fillStyle='#ffcc7777';c.fill();c.restore();
  for(let k of [1,-1]){
   c.save();c.translate(k>0?56:42,-43*k);c.rotate(k*degrees(pull)*Math.PI/180);
   rect(-26,-2.5,72,5,'#d87642');rect(-26,-2*k,72,k*-.9,'#ffd6a2');
   for(let [r,col] of [[6,'#d67a3e'],[3,'#23150c']]){c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill()}
   c.restore()
  }
 }
 function render(){
  paintWall();if(!R){section();return}
  let w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  let aspect=w/h;
  if(Math.abs(cv.width-w*R.getPixelRatio())>1||Math.abs(cv.height-h*R.getPixelRatio())>1)R.setSize(w,h,false);
  let span=Math.max(190/aspect,164*h/Math.max(h-70,95)),b=span*(1+separate*.51)/zoom/2;
  cam.left=-b*aspect;cam.right=b*aspect;cam.top=b;cam.bottom=-b;cam.updateProjectionMatrix();
  cam.position.set(550*Math.sin(az)*Math.cos(el),550*Math.sin(el),550*Math.cos(az)*Math.cos(el));cam.lookAt(0,0,0);cam.updateMatrixWorld();
  root.position.set(-20+separate*14,0,0);root.position.addScaledVector(V(0,1,0).applyQuaternion(cam.quaternion),b*31/h);
  const a=degrees(pull)*Math.PI/180;
  for(let {name,obj,g,e,ax} of meshes){obj.position.copy(e).multiplyScalar(separate);if(g===2)obj.position.x+=9-pull/10;else if(g){obj.position.x+=ax;obj.position.y+=g*43;obj.rotation.z=-g*a}}
  disc.visible=separate<.01;R.render(scene,cam)
 }
 let ac,noise,sound,responded=false,closed=false,cuts=0,returnTimer;
 function wake(){
  try{if(!ac){ac=new AudioContext();noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const ch=noise.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=2*Math.random()-1;sound=ac.createGain();sound.connect(ac.destination)}
  if(ac.state!=='running')ac.resume().catch(()=>{})}catch{}
 }
 function hiss(delay,f,end,duration,gain,attack){
  if(!ac||!sound||!visible||document.hidden)return;
  let s=ac.createBufferSource(),g=ac.createGain(),filter=ac.createBiquadFilter(),t=ac.currentTime+delay;
  s.buffer=noise;filter.type='bandpass';filter.Q.value=1.25;filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(end,t+duration);
  g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(gain,t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+duration);
  s.connect(filter).connect(g).connect(sound);s.start(t);s.stop(t+duration+.02)
 }
 function note(){
  $('#answer').textContent=responded?'Two breaths of steam across the salt.':closed?'Open the leaves again':cuts===1?'One more cut.':ex?'Wall shows the assembled shutter':'Drag the light left to close';
 }
 function read(n){
  let old=pull;pull=Math.round(Math.max(0,Math.min(180,n)));
  bar.value=180-pull;bar.style.setProperty('--s',(180-pull)/1.8+'%');bar.setAttribute('aria-valuetext',(pull/10).toFixed(1)+' millimetres pulled, '+Math.round(flux[pull])+' percent light');
  if(pull!==old){
   if(pull===0||pull===180){hiss(0,1840,390,.16,.37,.003);hiss(.011,3200,2500,.075,.095,.002)}
   if(pull>=140&&!closed){closed=true;responded=false;clearTimeout(returnTimer)}
   if(pull<=10&&closed){
    closed=false;cuts++;
    if(cuts===2){
     responded=true;cuts=0;hiss(.26,375,840,1.35,.48,.12);hiss(1,375,840,1.35,.48,.12);
     returnTimer=setTimeout(()=>{responded=false;note()},3600)
    }
   }
  }
  const f=flux[pull];
  $('#flux').textContent=(f===0?'0':f<1?'<1':f>99&&f<100?'>99':Math.round(f))+'% light';
  $('#angle').textContent=degrees(pull).toFixed(1)+'°';
  $('#out').textContent=(pull/10).toFixed(1)+' / 18 mm';
  $('#story').textContent=pull===0?'Open · Hold it wide.':pull===180?'Shut · Hard stop.':!f?'The wall goes dark.':f<99.98?'The light narrows.':'Leaves turning.';
  note();need=true
 }
 function ease(t){return .5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)))}
 let busy=false;
 function tick(now){
  if(!visible){busy=false;return}
  if(anim){let t=now-anim.start;
   if(anim.cue){
    let u=Math.max(0,t-350)%1580;read(t<350?anim.from*(1-ease(t/350)):t>=3510?0:180*(ease(u/510)-ease((u-820)/530)));
    if(t>=3510)stop()
   }else{read(anim.from+(anim.to-anim.from)*ease(t/550));if(t>550)stop()}}
  if(Math.abs(Number(ex)-separate)>.001){separate+=(Number(ex)-separate)*.2;need=true}else if(separate!==Number(ex)){separate=Number(ex);need=true}
  if(need){render();need=false}if(anim||separate!==Number(ex))requestAnimationFrame(tick);else busy=false
 }
 function draw(){need=true;if(!busy&&visible){busy=true;requestAnimationFrame(tick)}}
 function stop(){anim=null;$('#cue').textContent='Signal ×2'}
 function preset(n){mode=n;[az,el,zoom]=n==='front'?[Math.PI/2,0,1]:n==='side'?[0,0,1.07]:[1.04,.39,1];if(n==='home'){ex=false;$('#split').setAttribute('aria-pressed',false)}hint();draw()}
 function hint(){for(let n of ['home','front','side'])$('#'+n).setAttribute('aria-pressed',mode===n);note()}
 for(let n of ['home','front','side'])$('#'+n).onclick=()=>preset(n);
 $('#split').onclick=()=>{ex=!ex;$('#split').setAttribute('aria-pressed',ex);hint();draw()};
 bar.oninput=()=>{stop();read(180-bar.value);draw()};
 for(let [id,to] of [['openB',0],['closeB',180]])$('#'+id).onclick=()=>{stop();anim={from:pull,to,start:performance.now()};draw()};
 $('#cue').onclick=()=>{if(anim?.cue){stop();return}cuts=0;closed=false;responded=false;clearTimeout(returnTimer);anim={cue:true,from:pull,start:performance.now()};$('#cue').textContent='Pause';draw()};
 for(const ev of ['pointerdown','pointerup','click','keydown'])$('.app').addEventListener(ev,wake,{passive:true});
 $('#info').onclick=()=>{stop();$('dialog').showModal()};$('#done').onclick=()=>$('dialog').close();
 $('dialog').onkeydown=e=>{if(e.key==='Escape')e.stopPropagation()};
 let contact;
 plate.onpointerdown=e=>{if(contact)return;plate.setPointerCapture(e.pointerId);stop();contact={id:e.pointerId,x:e.clientX,p:pull}};
 plate.onpointermove=e=>{if(e.pointerId!==contact?.id)return;contact.p=Math.min(180,Math.max(0,contact.p+(contact.x-e.clientX)*180/Math.min(240,plate.clientWidth*.42)));contact.x=e.clientX;read(contact.p);draw()};
 plate.onlostpointercapture=()=>contact=null;
 let pts=new Map(),slideMode=false,prev=0;
function dist(){let [a,b]=pts.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
cv.onpointerdown=e=>{
 if(!R)return;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
 if(pts.size>1){slideMode=false;prev=dist();return}
 let r=cv.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},cam);
 let hit=ray.intersectObject(yoke,false)[0];slideMode=!!hit&&Math.abs(Math.cos(az))>.36&&Math.abs(el)<.95;
 if(slideMode){stop();prev=pull}
};
cv.onpointermove=e=>{if(!pts.has(e.pointerId))return;let [x,y]=pts.get(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
 if(pts.size===2){let d=dist();zoom=Math.min(3,Math.max(.6,zoom*d/Math.max(3,prev)));prev=d}
 else if(slideMode){prev=Math.min(180,Math.max(0,prev-(e.clientX-x)*20*cam.right/cv.clientWidth/Math.cos(az)));read(prev)}
 else{az-=(e.clientX-x)*.009;el=Math.max(-1.53,Math.min(1.53,el+(e.clientY-y)*.009));mode='home';hint()}draw()};
cv.onpointercancel=cv.onpointerup=e=>{pts.delete(e.pointerId);slideMode=false};
cv.onwheel=e=>{e.preventDefault();zoom=Math.max(.6,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));draw()};cv.ondblclick=()=>preset('home');

 const watch=new ResizeObserver(()=>draw());watch.observe(plate);watch.observe(cv);
 fb.hidden=false;$('.views').style.visibility='hidden';
 const load3D=Promise.all([new Promise((resolve,reject)=>{
  let lib=document.createElement('script');lib.src=src('three.min.js');lib.onload=resolve;lib.onerror=reject;document.head.append(lib)
 }),fetch(src('model.json')).then(r=>r.json())]);
 load3D.then(([,data])=>{
  parts=data;T=window.THREE;build();fb.hidden=true;$('.views').style.visibility='';draw()
 }).catch(err=>{console.warn('Vesper section mode',err);R=null;$('.rig .label').textContent='Section · 3D unavailable';draw()});
 function quiet(){stop();if(ac){sound.disconnect();sound=ac.createGain();sound.connect(ac.destination);ac.suspend().catch(()=>{})}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet()});
 read(0);hint();draw();
 return {pause(){visible=false;quiet();$('dialog').close();clearTimeout(returnTimer);contact=null;pts.clear()},resume(){visible=true;closed=false;responded=false;cuts=0;read(0);preset('home')}}
}
