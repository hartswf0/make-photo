// Bent metal for the city. The street models are baked triangle lists drawn by one
// shader, so a struck car gets a finer copy of its mesh and its own uniforms: the
// lab's eight dent anchors, five hinged pieces cut out by region, and the same
// pieces again as loose debris. Nothing is uploaded per frame except uniforms.
import {bake,vertexShader,fragmentShader} from './streets.js'
import {makeLabVehicle} from './lab-models.js'
const T=window.THREE,{min,max,abs,hypot,sin,cos,PI,sign}=Math
// Regions per model: test(cx,cy,cz,ny,body) → piece number 1..5, or 0. Pivots are hinge points.
const shapes={
 checker:{pivot:[[0,1.012,-1.43],[0,.46,-2.52],[0,1.012,1.46],[-1.05,.7,-1.33],[1.05,.7,-1.33]],
  cut:(x,y,z,ny,body)=>y>.985&&y<1.04&&ny>.8&&z<-1.43?1:z<-2.5&&y>.26&&y<.49&&!body?2:y>.985&&y<1.04&&ny>.8&&z>1.46?3:abs(x)>.99&&y>.42&&y<1&&z>-1.33&&z<.02?(x<0?4:5):0,
  fill:[[0,.66,-1.92,1.5,.46,1.0,0x15152b],[0,.93,-1.9,1.1,.1,.7,0x302740],[.42,.95,-2.2,.3,.12,.3,0xb3a0a4],[0,.33,.1,1.86,.06,4.6,0x15152b]]},
 comet:{pivot:[[0,.9,-1.42],[0,.4,-2.2],[0,.91,1.86],[-1.0,.65,-1.2],[1.0,.65,-1.2]],
  cut:(x,y,z,ny)=>z<-1.42&&y>.7&&ny>.3?1:y>.895&&y<.93&&ny>.8&&z>1.86?3:abs(x)>.95&&y>.47&&y<.9&&z>-1.2&&z<.35?(x<0?4:5):0,
  fill:[[0,.55,-1.75,1.4,.34,.8,0x15152b],[0,.3,.1,1.8,.06,4,0x15152b]]},
 // Vans and buses have no hood. Pieces 2 and 3 are the two bumpers.
 van:L=>({pivot:[[0,1,-L],[0,.44,-L+.05],[0,.44,L-.05],[-.96,.7,-1],[.96,.7,-1]],
  cut:(x,y,z,ny,body)=>y>.31&&y<.45&&!body?(z<-L+.07?2:z>L-.07?3:0):0,fill:[]})
}
shapes.line=shapes.van(2.58);shapes.bus=shapes.van(2.58);shapes.sedan=shapes.van(2.05)
shapes.line.cut=(x,y,z,ny,body)=>y>.31&&y<.45&&!body?(z<-2.51?2:z>2.51?3:0):abs(x)>.94&&y>.3&&y<1.04&&z>-1.9&&z<-.7&&body?(x<0?4:5):0
shapes.line.pivot[3]=[-.96,.7,-1.9];shapes.line.pivot[4]=[.96,.7,-1.9]
const paints=[0xe84f34,0x35ab9c,0xffae0c,0x235fcd]
function boxTris(out,[x,y,z,w,h,d,c]){
 const r=(c>>16&255)/255,g=(c>>8&255)/255,b=(c&255)/255,X=[x-w/2,x+w/2],Y=[y-h/2,y+h/2],Z=[z-d/2,z+d/2]
 const quad=(a,b2,c2,e,n)=>{for(const p of [a,b2,c2,a,c2,e])out.push(p[0],p[1],p[2],n[0],n[1],n[2],r,g,b,4)}
 const P=(i,j,k)=>[X[i],Y[j],Z[k]]
 quad(P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1),[0,0,1]);quad(P(1,0,0),P(0,0,0),P(0,1,0),P(1,1,0),[0,0,-1])
 quad(P(0,0,0),P(0,0,1),P(0,1,1),P(0,1,0),[-1,0,0]);quad(P(1,0,1),P(1,0,0),P(1,1,0),P(1,1,1),[1,0,0])
 quad(P(0,1,1),P(1,1,1),P(1,1,0),P(0,1,0),[0,1,0])
}
// Split every edge longer than the limit at its midpoint. Both triangles on a shared
// edge make the same cut, so a displaced seam stays closed.
function refine(src,limit=.34){
 const out=[],stack=[]
 for(let i=0;i<src.length;i+=30)stack.push(Array.from(src.subarray?src.subarray(i,i+30):src.slice(i,i+30)))
 while(stack.length){
  const t=stack.pop();let far=0,at=-1
  if(max(t[1],t[11],t[21])>.06)for(let k=0;k<3;k++){const j=(k+1)%3,e=hypot(t[k*10]-t[j*10],t[k*10+1]-t[j*10+1],t[k*10+2]-t[j*10+2]);if(e>far){far=e;at=k}}
  if(far<=limit||out.length>30*26000){out.push(...t);continue}
  const a=at*10,b=(at+1)%3*10,c=(at+2)%3*10,m=t.slice(a,a+10)
  for(let q=0;q<3;q++)m[q]=(t[a+q]+t[b+q])/2
  stack.push([...t.slice(a,a+10),...m,...t.slice(c,c+10)],[...m,...t.slice(b,b+10),...t.slice(c,c+10)])
 }
 return out
}
const cache=new Map()
function cutBody(id,side){
 const key=id+side;if(cache.has(key))return cache.get(key)
 const shape=shapes[id]||shapes.sedan,raw=Array.from(bake(id,side)),tally=new Map()
 // The body colour is whichever tint covers the most area.
 for(let i=0;i<raw.length;i+=30){
  const k=raw.slice(i+6,i+9).map(v=>Math.round(v*255)).join(),ux=raw[i+10]-raw[i],uy=raw[i+11]-raw[i+1],uz=raw[i+12]-raw[i+2],vx=raw[i+20]-raw[i],vy=raw[i+21]-raw[i+1],vz=raw[i+22]-raw[i+2]
  if(max(raw[i+1],raw[i+11],raw[i+21])>.06)tally.set(k,(tally.get(k)||0)+hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx))
 }
 const body=[...tally].sort((a,b)=>b[1]-a[1])[0][0]
 for(const f of shape.fill)if(f.length)boxTris(raw,f)
 const d=refine(raw),n=d.length/10,pos=new Float32Array(n*3),nor=new Float32Array(n*3),tint=new Float32Array(n*3),surface=new Float32Array(n),part=new Float32Array(n),lists=[[],[],[],[],[]]
 for(let i=0;i<n;i+=3){
  const o=i*10,cx=(d[o]+d[o+10]+d[o+20])/3,cy=(d[o+1]+d[o+11]+d[o+21])/3,cz=(d[o+2]+d[o+12]+d[o+22])/3
  const same=d.slice(o+6,o+9).map(v=>Math.round(v*255)).join()===body
  const p=max(d[o+1],d[o+11],d[o+21])<.06?6:shape.cut(cx,cy,cz,d[o+4],same)
  for(let k=0;k<3;k++){
   const q=(i+k)*10,j=i+k
   pos.set(d.slice(q,q+3),j*3);nor.set(d.slice(q+3,q+6),j*3);tint.set(d.slice(q+6,q+9),j*3);surface[j]=d[q+9];part[j]=p
   if(p>0&&p<6)lists[p-1].push(j)
  }
 }
 const geometry=new T.BufferGeometry()
 for(const [name,a,size] of [['position',pos,3],['nor',nor,3],['tint',tint,3],['surface',surface,1],['part',part,1]])geometry.setAttribute(name,new T.BufferAttribute(a,size))
 geometry.computeBoundingSphere();geometry.boundingSphere.radius+=1.2
 // Each piece again as its own small mesh, centred for tumbling.
 const pieces=lists.map((list,i)=>{
  if(!list.length)return null
  const c=[0,0,0];for(const j of list)for(let q=0;q<3;q++)c[q]+=pos[j*3+q]/list.length
  const g=new T.BufferGeometry(),P=new Float32Array(list.length*3),pick=(a,size)=>{const b=new Float32Array(list.length*size);list.forEach((j,m)=>{for(let q=0;q<size;q++)b[m*size+q]=a[j*size+q]});return new T.BufferAttribute(b,size)}
  list.forEach((j,m)=>{for(let q=0;q<3;q++)P[m*3+q]=pos[j*3+q]-c[q]})
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('nor',pick(nor,3));g.setAttribute('tint',pick(tint,3));g.setAttribute('surface',pick(surface,1))
  g.setAttribute('part',new T.BufferAttribute(new Float32Array(list.length).fill(i+1),1));g.computeBoundingSphere()
  return {g,c}
 })
 const made={geometry,pieces,shape};cache.set(key,made);return made
}
const vertex=vertexShader
 .replace('attribute float surface;',`attribute float surface,part;
uniform vec4 dent[8],hinge[5];uniform vec3 pivot[5],anchor;uniform float solo;
float strain;
vec3 crush(vec3 q){
 vec3 r=q;
 for(int i=0;i<8;i++){vec4 d=dent[i];float f=d.w*(1.-smoothstep(.05,1.29,distance(q,d.xyz)));
  r-=normalize(d.xyz-vec3(0.,.34,0.))*f*(.83+.17*cos(q.x*22.+q.z*15.));r.y+=f*.23*sin(q.z*24.+q.x*12.);strain=max(strain,f);}
 return r;
}`)
 .replace(' vec3 p=(modelMatrix*vec4(position,1.)).xyz;\n vec3 norm=normalize(mat3(modelMatrix)*nor);',` strain=0.;vec3 q0=position+anchor,q=q0,bent=nor;int piece=int(part+.5);
 if(piece<6){
  q=crush(q0);
  if(strain>.004){
   // Light the folded surface: rebuild the normal from two nearby points.
   float keep=strain;vec3 t1=normalize(cross(nor,abs(nor.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),t2=cross(nor,t1);
   vec3 n2=cross(crush(q0+t1*.07)-q,crush(q0+t2*.07)-q);strain=keep;
   if(dot(n2,n2)>1e-9){bent=normalize(n2);if(dot(bent,nor)<0.)bent=-bent;}
  }
  if(solo<.5&&piece>0){
   vec4 h=hinge[piece-1];
   if(h.y>.5){gl_Position=vec4(0.,0.,2.,1.);return;}
   if(h.x!=0.){
    vec3 c=pivot[piece-1],d=q-c;float sn=sin(h.x),cs=cos(h.x);
    if(piece<4){q=c+vec3(d.x,d.y*cs-d.z*sn,d.y*sn+d.z*cs);bent=vec3(bent.x,bent.y*cs-bent.z*sn,bent.y*sn+bent.z*cs);}
    else{q=c+vec3(d.x*cs+d.z*sn,d.y,-d.x*sn+d.z*cs);bent=vec3(bent.x*cs+bent.z*sn,bent.y,-bent.x*sn+bent.z*cs);}
   }
  }
 }
 q-=anchor;
 vec3 p=(modelMatrix*vec4(q,1.)).xyz;
 vec3 norm=normalize(mat3(modelMatrix)*bent);`)
 .replace(' paint=vec4(col,surface);',' col=mix(col,vec3(.2,.2,.23),smoothstep(.07,.5,strain));\n paint=vec4(col,surface);')
if(vertex===vertexShader||!vertex.includes('q-=anchor'))throw Error('The street shader changed. Rebind wreck.js to it.')
export function bodywork(u,root){
 const ZERO=new T.Vector3()
 function material(dent,hinge,pivot,anchor=ZERO,solo=0){
  return new T.ShaderMaterial({vertexShader:vertex,fragmentShader,side:T.DoubleSide,uniforms:{u,dent:{value:dent},hinge:{value:hinge},pivot:{value:pivot},anchor:{value:anchor},solo:{value:solo}}})
 }
 const flap=[1,-.5,-1,-1,1]
 // A struck street model. show() copies the record into uniforms and places loose pieces.
 function skin(parent,id,side=1){
  const {geometry,pieces,shape}=cutBody(id,side)
  const dent=Array.from({length:8},()=>new T.Vector4()),hinge=Array.from({length:5},()=>new T.Vector4())
  const pivot=shape.pivot.map(p=>new T.Vector3(...p)),mesh=new T.Mesh(geometry,material(dent,hinge,pivot))
  parent.add(mesh)
  const loose=[],stripe=new T.Mesh(new T.BoxGeometry(.02,.085,1.1),new T.MeshBasicMaterial({color:0xffffff}))
  stripe.visible=false;mesh.add(stripe)
  function show(k){
   for(let i=0;i<8;i++){const d=k.dents[i];if(d)dent[i].set(d[0],d[1],d[2],d[3]);else dent[i].set(0,0,0,0)}
   for(let i=0;i<5;i++){
    const p=k.panels[i],piece=pieces[i]
    hinge[i].set(p.state===1?p.q*flap[i]:0,p.state===2?1:0,0,0)
    if(p.state===2&&piece){
     if(!loose[i]){
      // The piece leaves with the dents it had. Later hits to the car do not reach it.
      const frozen=dent.map(v=>v.clone()),m=new T.Mesh(piece.g,material(frozen,hinge,pivot,new T.Vector3(...piece.c),i+1))
      m.frustumCulled=false;root.add(m);loose[i]=m
     }
     const m=loose[i],f=min(1,max(0,(p.Y-.11)*2));m.visible=true
     m.position.set(p.X,p.Y+.03,p.Z);m.rotation.set(f*p.T*6+(1-f)*(i>2?PI/2:0),-p.A+p.T*3*min(1,f+.04),f*p.T*2,'YXZ')
    }else if(loose[i])loose[i].visible=false
   }
   stripe.visible=!!k.paint
   if(k.paint){stripe.position.set(k.paint[0]*(k.W+.012),.66,k.paint[1]);stripe.material.color.setHex(paints[k.paint[2]]??0xffae0c)}
  }
  return {mesh,show,dispose(){for(const m of loose)if(m){root.remove(m);m.material.dispose()};mesh.material.dispose();stripe.geometry.dispose();stripe.material.dispose()}}
 }
 // The eight lab exteriors already take a dent material and breakaway shells.
 function labSkin(parent,name){
  const dent=Array.from({length:8},()=>new T.Vector4()),yard=new T.Group();root.add(yard)
  function dentMat(col,offset=[0,0,0]){
   const mat=new T.MeshStandardMaterial({color:col,flatShading:true,roughness:.46})
   mat.onBeforeCompile=q=>{
    q.uniforms.uDents={value:dent};q.uniforms.anchor={value:new T.Vector3(...offset)}
    q.vertexShader='uniform vec4 uDents[8];uniform vec3 anchor;varying float strain;\n'+q.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 pt=position+anchor;strain=0.;
    for(int i=0;i<8;i++){vec4 d=uDents[i];float f=d.w*(1.-smoothstep(.05,1.29,distance(pt,d.xyz)));
    transformed-=normalize(d.xyz-vec3(0.,.34,0.))*f*(.83+.17*cos(pt.x*22.+pt.z*15.));
    transformed.y+=f*.23*sin(pt.z*24.+pt.x*12.);strain=max(strain,f);}`)
    q.fragmentShader='varying float strain;\n'+q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.115,.127),smoothstep(.06,.49,strain));')
   };return mat
  }
  function shell(p,col,x,y,z,w,h,d,offset){
   const g=new T.BoxGeometry(w,h,d,Math.ceil(w*8),Math.ceil(h*8),Math.ceil(d*8));g.translate(x,y,z)
   const a=new T.Mesh(g,dentMat(col,offset));p.add(a);return a
  }
  const v=makeLabVehicle(parent,name,{dentMat,shell,yard})
  v.stripe.material=new T.MeshBasicMaterial({color:0xffffff})
  const turn=[1,-1,-1,-1,1]
  function show(k){
   for(let i=0;i<8;i++){const d=k.dents[i];if(d)dent[i].set(d[0],d[1],d[2],d[3]);else dent[i].set(0,0,0,0)}
   v.pieces.forEach(({g,loose},i)=>{
    const p=k.panels[i];g.visible=p.state<2;loose.visible=p.state===2;g.rotation[i<3?'x':'y']=p.state===1?p.q*turn[i]:0
    if(loose.visible){const f=min(1,max(0,(p.Y-.11)*2));loose.position.set(p.X,p.Y,p.Z);loose.rotation.set(f*p.T*6+(1-f)*(i>2?PI/2:0),-p.A+p.T*3*min(1,f+.04),f*p.T*2,'YXZ')}
   })
   v.stripe.visible=!!k.paint
   if(k.paint){v.stripe.position.set(k.paint[0]*(k.W+.06),.59,k.paint[1]);v.stripe.material.color.setHex(paints[k.paint[2]]??0xffae0c)}
  }
  return {...v,mesh:v.root,show}
 }
 // Sparks and paint chips: one instanced batch of small cubes.
 const N=96,chips=new T.InstancedMesh(new T.BoxGeometry(.075,.075,.075),new T.MeshBasicMaterial({color:0xffffff}),N),dot=new T.Object3D(),tone=new T.Color()
 chips.frustumCulled=false;chips.count=N;root.add(chips)
 const bits=Array.from({length:N},()=>({life:0,x:0,y:0,z:0,u:0,v:0,w:0,rise:false}));let cursor=0
 for(let i=0;i<N;i++){dot.scale.setScalar(0);dot.updateMatrix();chips.setMatrixAt(i,dot.matrix);chips.setColorAt(i,tone.set(0xffffff))}
 function burst(x,z,n,color,speed,nx=0,nz=0){
  for(let i=0;i<n;i++){
   const b=bits[cursor],a=cursor*2.399,r=speed*(.35+.65*((cursor*7)%10)/10)
   Object.assign(b,{rise:false,life:.5+((cursor*3)%7)*.07,x,y:.5+((cursor*5)%6)*.1,z,u:cos(a)*r+nx*speed*.6,v:2.2+((cursor*11)%9)*.45,w:sin(a)*r+nz*speed*.6})
   chips.setColorAt(cursor,tone.setHex(color));cursor=(cursor+1)%N
  }
  chips.instanceColor.needsUpdate=true
 }
 // A crushed nose leaks steam: the same cubes, rising and growing instead of falling.
 function steam(x,z,u=0,w=0){
  const b=bits[cursor];Object.assign(b,{rise:true,life:1.1,x:x+sin(cursor*1.7)*.3,y:1,z:z+cos(cursor*2.3)*.3,u:u*.4,v:1.5,w:w*.4})
  chips.setColorAt(cursor,tone.setHex(0xb9a9c9));chips.instanceColor.needsUpdate=true;cursor=(cursor+1)%N
 }
 function tick(dt){
  let live=false
  for(let i=0;i<N;i++){
   const b=bits[i];if(b.life<=0)continue
   live=true;b.life-=dt;if(!b.rise)b.v-=13*dt;b.x+=b.u*dt;b.y+=b.v*dt;b.z+=b.w*dt
   if(b.y<.05){b.y=.05;b.v*=-.3;b.u*=.6;b.w*=.6}
   dot.position.set(b.x,b.y,b.z);dot.rotation.set(b.life*9,b.life*7,0);dot.scale.setScalar(b.life<=0?0:b.rise?(1.2-b.life)*6*min(1,b.life*3):min(1,b.life*4));dot.updateMatrix();chips.setMatrixAt(i,dot.matrix)
  }
  if(live)chips.instanceMatrix.needsUpdate=true
 }
 return {skin,labSkin,burst,steam,tick}
}
