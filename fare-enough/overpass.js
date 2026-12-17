// The old cities now share one traversable grid. Nothing follows a moving road plane.
import {makeTraffic,transit as flow} from './fleet.js'
import {bake,vertexShader,fragmentShader} from './streets.js'
import {bodywork} from './wreck.js'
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
 const lots=[],traffic=makeTraffic()
 for(let j=-5;j<5;j++)for(let i=-5;i<5;i++){
  let x=64*i+32,z=64*j+32,side=+(z>0)
  const curb=prop(root,'curb',x,0,z,side),fronts=[]
  for(let e=0;e<4;e++)fronts.push(prop(root,'wall',x,0,z,side,mod(i+j*2,3),e))
  lots.push({curb,fronts,x,z})
  walls.push({x,z,hx:24.18,hz:24.18,ext:35,kind:'curb'})
 }
 for(let n=-1;n<=1;n++)prop(root,'bridge',192*n)
 for(let x=-248;x<256;x+=16)walls.push({x,z:0,hx:.67,hz:.91,ext:1.4,kind:'pier'})
 for(const [x,z,face,i] of [[9,-90,-1,0],[55,82,1,1],[-55,-36,-1,2],[119,-108,1,3],[-119,28,-1,4],[-55,89,-1,5],[73,-37,-1,6],[-73,-96,1,7]]){
  prop(root,'venue',x,0,z,1,i).rotation.y=face*Math.PI/2
 }
 const tram=prop(root,'train')
 const wind=prop(root,'sails',71.5,8.66,-37);wind.rotation.y=-Math.PI*.5
 prop(root,'trailer',-70.3,0,-96)
 walls.push({x:-70.3,z:-96,hx:1.32,hz:3.84,ext:4.2,kind:'trailer'})
 const meshes=traffic.map(o=>prop(root,o.model,0,0,0,o.paint))
 // A struck car trades its shared mesh for one that can bend.
 const shop=bodywork(mat.uniforms.u,root),skins=[]
 walls.push(...traffic)
 const transit=(s,dt)=>flow(traffic,s,dt)
 // Parked cars and a few striped drums leave a choice of lane.
 for(const [j,x,z] of [[0,-5.99,24],[1,6.03,-49],[0,-6.06,-77],[0,58.02,-22],[1,-58.1,-14],[1,69.9,47],[1,-122.04,-100],[0,121.93,22],[1,-69.84,36],[0,6.1,99]]){
  prop(root,'sedan',x,0,z,j).rotation.y=j===0?Math.PI:0
  walls.push({x,z,hx:.966,hz:2.09,ext:2.32,kind:'parked car'})
 }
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
 const halo=new T.Mesh(new T.RingGeometry(2.77,3.04,48),new T.MeshBasicMaterial({color:0xffc426,side:T.DoubleSide}))
 halo.rotation.x=-Math.PI/2;root.add(halo)
 const marks=new T.InstancedMesh(new T.PlaneGeometry(.118,1),new T.MeshBasicMaterial({color:0x2c1934,opacity:.64,transparent:true,depthWrite:false}),144)
 marks.count=0;marks.frustumCulled=false;root.add(marks)
 const skid=new T.Object3D()
 let prev=null,idx=0
 function skidMarks(c){
  if(!c.sliding&&!(c.braking&&Math.abs(c.v)>5)&&!(Math.abs(c.lateral)>1.55)){prev=null;return}
  const sn=Math.sin(c.h),cs=Math.cos(c.h),x=c.x-sn*1.5,z=c.z+cs*1.5
  if(prev&&Math.hypot(prev.x-x,prev.z-z)<.26)return
  if(prev)for(const d of [-.846,.846]){
   const x1=prev.x+prev.cs*d,z1=prev.z+prev.sn*d,x2=x+cs*d,z2=z+sn*d
   const len=Math.hypot(x2-x1,z2-z1)
   if(len>3)continue
   skid.position.set((x1+x2)/2,.028,(z1+z2)/2)
   skid.rotation.set(-Math.PI*.5,Math.atan2(x2-x1,z2-z1),0,'YXZ')
   skid.scale.y=len+.055;skid.updateMatrix()
   marks.setMatrixAt(idx++%144,skid.matrix);marks.count=Math.min(144,idx);marks.instanceMatrix.needsUpdate=true
  }
  prev={x,z,sn,cs}
 }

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
  wind.rotation.z=t*1.37
  traffic.forEach((o,i)=>{
   if(o.wear&&!skins[i]){skins[i]=shop.skin(root,o.model,o.paint);root.remove(meshes[i]);meshes[i]=skins[i].mesh}
   skins[i]?.show(o.wear)
   const mesh=meshes[i]
   mesh.visible=Math.abs(x-o.x)<124&&Math.abs(z-o.z)<124
   if(mesh.visible){
    mesh.rotation.y=o.yaw+o.ry;mesh.rotation.z=-.08*o.ry
    mesh.position.set(o.x,.12*Math.abs(o.ry),o.z)
   }
  })
  tram.position.x=mod(t*7.8+207,484)-242
  sign.visible=!!s.dest
  if(sign.visible){sign.position.set(s.dest.x,.22*Math.sin(t*2),s.dest.z);sign.rotation.y=Math.atan2(x-s.dest.x,z-s.dest.z)}
  halo.visible=!!s.dest
  if(halo.visible){
   halo.position.set(s.dest.x,.048,s.dest.z)
   halo.material.color.setHex(s.rider.state==='waiting'?0x49ecc8:0xffbe23)
   halo.scale.setScalar(.99+.048*Math.sin(t*4))
  }
  skidMarks(s.cab);trail(s);shop.tick(dt)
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
 return {step,prop,terrier,transit,traffic,skin:shop.skin,labSkin:shop.labSkin,burst:shop.burst,steam:shop.steam}
}
