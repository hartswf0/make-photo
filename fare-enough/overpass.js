// The old cities now share one traversable grid. Nothing follows a moving road plane.
import {bake,vertexShader,fragmentShader} from './streets.js'
const T=window.THREE
const mod=(x,n)=>(x%n+n)%n
export function city(root,walls){
 const data=new Float32Array(36),geo=new Map()
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{u:{value:data}},side:T.DoubleSide})
 function prop(parent,id,x=0,y=0,z=0,side=1,i=0,e=0){
  const k=id+side+i+e
  if(!geo.has(k)){
   const g=new T.BufferGeometry(),b=new T.InterleavedBuffer(bake(id,side,i,e),10)
   for(const [a,n,o] of [['position',3,0],['nor',3,3],['tint',3,6],['surface',1,9]])g.setAttribute(a,new T.InterleavedBufferAttribute(b,n,o))
   g.computeBoundingSphere();geo.set(k,g)
  }
  const obj=new T.Mesh(geo.get(k),mat);parent.add(obj);obj.position.set(x,y,z)
  return obj
 }
 const skyMat=new T.ShaderMaterial({uniforms:mat.uniforms,side:T.BackSide,depthWrite:false,fragmentShader,
  vertexShader:`varying vec4 paint;varying vec3 world;varying float fog,ground;
  void main(){world=(modelMatrix*vec4(position,1.)).xyz;paint=vec4(0.,0.,0.,-1.);fog=0.;ground=0.;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`})
 const sky=new T.Mesh(new T.SphereGeometry(470,32,20),skyMat);sky.renderOrder=-2;root.add(sky)
 const far=[prop(root,'skyline',0,0,0,0),prop(root,'skyline')]
 prop(root,'road')
 const lots=[],traffic=[]
 for(let j=-5;j<5;j++)for(let i=-5;i<5;i++){
  let x=64*i+32,z=64*j+32,side=+(z>0)
  const curb=prop(root,'curb',x,0,z,side),fronts=[]
  for(let e=0;e<4;e++)fronts.push(prop(root,'wall',x,0,z,side,mod(i+j*2,3),e))
  lots.push({curb,fronts,x,z})
  walls.push({x,z,hx:24.18,hz:24.18,ext:35,kind:'curb'})
 }
 for(let n=-1;n<=1;n++)prop(root,'bridge',192*n)
 for(let x=-248;x<256;x+=16)walls.push({x,z:0,hx:.67,hz:.91,ext:1.4,kind:'pier'})
 for(const [x,z,face,i] of [[9,-90,-1,0],[55,82,1,1],[-55,-36,-1,2],[9,-114,-1,0],[55,104,1,1],[-55,-100,-1,2]]){
  prop(root,'venue',x,0,z,1,i).rotation.y=face*Math.PI/2
 }
 const tram=prop(root,'train')
 for(let i=-2;i<=2;i++){
  for(let j=0;j<2;j++){
   const bus=(i+j)%3===0,sign=j?-1:1
   const mesh=prop(root,bus?'bus':'sedan',0,0,0,j)
   mesh.rotation.y=sign>0?-Math.PI/2:Math.PI/2
   const ob={x:600,z:i*64+sign*3.13,hx:bus?2.51:2,hz:.94,ext:3,kind:'traffic',vx:sign*(bus?3.5:4.8),base:149+97*i-326*j}
   walls.push(ob);traffic.push({mesh,ob})
  }
 }
 function transit(t){
  for(const {mesh,ob} of traffic){
   ob.x=mod(ob.base+ob.vx*t+245,490)-245
   mesh.position.set(ob.x,0,ob.z)
  }
 }
 transit(0)
 // A painted line of short studs gives the next turn directly on the asphalt.
 const points=new T.InstancedMesh(new T.BoxGeometry(.145,.018,.66),new T.MeshBasicMaterial({color:0xffca39}),96)
 points.frustumCulled=false;root.add(points)
 const dot=new T.Object3D()
 function trail(s){
  let i=0
  for(const [a,b] of s.guide?.legs||[]){
   let x=b.x-a.x,z=b.z-a.z,len=Math.hypot(x,z)
   if(len<.1)continue
   dot.rotation.y=Math.atan2(x,z)
   for(let j=1;j<len&&i<96;j+=3.5){
    dot.position.set(a.x+x*j/len,.024,a.z+z*j/len);dot.updateMatrix()
    points.setMatrixAt(i++,dot.matrix)
   }
  }
  points.count=i;points.instanceMatrix.needsUpdate=true
 }
 const sign=prop(root,'signal')
 const step=(dt,t,s)=>{
  const {x,z,h}=s.cab,side=Math.max(0,Math.min(1,.5+z/63))
  data[0]=side;data[1]=t;data[10]=x;data[11]=z;data[20]=Math.cos(h);data[22]=Math.sin(h);data[28]=Math.sin(h);data[30]=-Math.cos(h)
  const dusk=s.r.p==='r'&&s.rider.state==='aboard'?.87:0
  data[3]=dusk
  sky.position.set(x,0,z)
  for(let j=0;j<2;j++){far[j].visible=j===+(z>0);far[j].position.set(x,0,z)}
  for(const {x:u,z:v,curb,fronts} of lots){
   const dx=u-x,dz=v-z,r=dx*dx+dz*dz
   curb.visible=r<22800
   fronts[0].visible=r<21700&&dz<-13
   fronts[1].visible=r<21700&&dx>13
   fronts[2].visible=r<21700&&dz>13
   fronts[3].visible=r<21700&&dx<-13
  }
  transit(t);tram.position.x=mod(t*7.8+207,484)-242
  sign.visible=!!s.dest
  if(sign.visible){sign.position.set(s.dest.x,.22*Math.sin(t*2),s.dest.z);sign.rotation.y=Math.atan2(x-s.dest.x,z-s.dest.z)}
  trail(s)
 }
 // Sir from Eight Seconds. The ears lift for the horn, bumps and live notes.
 function terrier(parent){
  const g=new T.Group(),head=new T.Group();parent.add(g);g.add(head)
  g.rotation.y=Math.PI;g.position.set(-.304,1.285,.93);g.scale.setScalar(.53)
  prop(g,'dog');prop(head,'snout');const lick=prop(head,'lick')
  const ears=[-1,1].map(d=>prop(head,'ear',.163*d,.147,-.036))
  function tick(s,t){
   g.visible=s.r.p==='h'&&s.rider.state==='aboard'
   if(!g.visible)return
   const perk=Math.min(1,Math.max(s.barkUntil-s.t,0)*3+s.shock+(s.jam?.5:0))
   head.position.set(0,.39+.08*perk+Math.sin(t*5)*.02,.11)
   head.rotation.set(.06*Math.cos(t*3.2)+perk*.1*Math.sin(t*15),-.46+.47*Math.sin(t*1.35),.19*Math.cos(t*2.6))
   lick.position.y=.012*Math.sin(t*10)-.026*perk
   ears.forEach((o,i)=>o.rotation.z=(1-2*i)*(.89-.62*perk+.12*Math.sin(t*6+i)))
   g.rotation.x=s.rider.lean*.63
  }
  return {g,tick}
 }
 return {step,prop,terrier,transit}
}
