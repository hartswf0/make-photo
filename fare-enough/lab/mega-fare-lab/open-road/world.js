'use strict';
const T=THREE, D=Donors, V=T.Vector3;
const {sin,cos,abs,max,min,PI,hypot,floor}=Math, clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t,
 smooth=x=>clamp(x)**2*(3-2*clamp(x)),mod=(x,n)=>x-n*floor(x/n),lane=x=>x-192*Math.round(x/192);
const titles={yard:'One Yard',silt:'SILT',walland:'Walland',smokies:'Smokies',dragon:'Deals Gap'};
const regions=Object.keys(titles);
const prism=new T.BoxGeometry(), trunk=new T.CylinderGeometry(.6,1,1,6),leaf=new T.IcosahedronGeometry(1,0),cone=new T.ConeGeometry(1,1,7);
const solid=new T.MeshPhongMaterial({flatShading:true,shininess:2,specular:0x050505}),groundInk=new T.MeshLambertMaterial({vertexColors:true});
// A repeating aggregate texture, aligned at every 64 m seam.
const grit=document.createElement('canvas');grit.width=grit.height=512;
const ctx=grit.getContext('2d'),pixels=ctx.createImageData(512,512),rng=seedAt(2,-3);
for(let i=0;i<512*512;i++){
 const x=i%512,y=floor(i/512),t=199+43*rng()+10*sin(x*.196+sin(y*.037)*.55)+6*cos(y*.049+x*.049);
 pixels.data.set([t,t,t,255],4*i)
}
ctx.putImageData(pixels,0,0);
groundInk.map=new T.CanvasTexture(grit);
groundInk.map.wrapS=groundInk.map.wrapT=T.RepeatWrapping;groundInk.map.repeat.set(4,4);
const item=new T.Object3D(),color=new T.Color();
function seedAt(x,z){
 let n=Math.imul(x,73856093)^Math.imul(z,19349663)^121019;
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
}
function disposeTree(group){
 const materials=new Set(),geos=new Set();
 group.traverse(a=>{
   if(a.isInstancedMesh)a.dispose();
   if(a.geometry&&![prism,trunk,leaf,cone].includes(a.geometry))geos.add(a.geometry);
   if(a.material&&![solid,groundInk].includes(a.material))materials.add(a.material)
 });
 geos.forEach(g=>g.dispose());materials.forEach(m=>{if(m.map)m.map.dispose();m.dispose()});group.removeFromParent?.();
 if(group.parent)group.parent.remove(group);
}
function batch(parent,geo,cap){
 const mesh=new T.InstancedMesh(geo,solid,cap);mesh.setColorAt(0,color);mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
 return {mesh,add(x,y,z,w,h,d,tint,ry=0,rx=0,rz=0){
  if(mesh.count>=cap)return;
  item.position.set(x,y,z);item.scale.set(w,h,d);item.rotation.set(rx,ry,rz);item.updateMatrix();
  mesh.setMatrixAt(mesh.count,item.matrix);mesh.setColorAt(mesh.count++,color.set(tint));
 },sync(){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}}
}
// Surface is a pure function of the global position. Tiling affects drawing only.
class Surface{
 constructor(kind){this.kind=kind}
 zone(x,z){return floor((80-z)/192)+Math.round(x/192)*2}
 biome(n){return this.kind==='road'?regions[mod(n,regions.length)]:this.kind}
 raw(n,x,z){
  const name=this.biome(n),xx=x+21*sin(n*2.51),zz=z+17*sin(n*7.1);
  if(name==='yard')return D.relief(xx,zz)-2;
  if(name==='silt')return D.height(xx,zz)*.93;
  return (D.sampleUsgsDem(name,xx*1.65,zz*1.65)-.32)*58;
 }
 height(x,z){
  const a=lane(x),b=mod(80-z,192)-96,n=this.zone(x,z);
  const dx=abs(a),dz=abs(b),sx=Math.sign(a),sz=Math.sign(b);
  // Blend both sides of a 24 m border, including all four corners.
  const wx=.5*smooth((dx-72)/24),wz=.5*smooth((dz-72)/24);
  const row=(k,v)=>{const h=this.raw(k,a,v);return wx?mix(h,this.raw(k+2*sx,a-sx*192,v),wx):h};
  let y=row(n,b);
  if(wz)y=mix(y,row(n+sz,b-sz*192),wz);
  const u=mod(-z,128),ramp=2.25*clamp((u-50)/12)**1.5*(1-smooth((u-62)/6));
  const bed=.86*sin(z*.044)+.32*sin(z*.117)+1.55*sin(x*.027)*smooth((dx-3)/6)+.11*cos(.78*a);
  return mix(bed+ramp*(1-smooth((dx-3)/3)),y+1.5*sin(.14*x+.05*z)*sin(.06*z),smooth((dx-6)/36));
 }
 query(x,z){
  const y=this.height(x,z),nx=(y-this.height(x+.12,z))/.12,nz=(y-this.height(x,z+.12))/.12,len=hypot(nx,1,nz);
  return {y,nx:nx/len,ny:1/len,nz:nz/len}
 }
}
class Landscape{
 constructor(stage,kind,damage){
  this.stage=stage;this.field=new Surface(kind);this.changes=damage;this.tiles=new Map();this.objects=[];
  this.parts=new T.Group();stage.add(this.parts);
  this.boxes=batch(this.parts,prism,5000);this.rocks=batch(this.parts,leaf,2300);this.stems=batch(this.parts,trunk,1100);this.pines=batch(this.parts,cone,2300);
  this.walls=batch(this.parts,prism,2400);this.batches=[this.boxes,this.rocks,this.stems,this.pines];
 }
 tile(i,j){
  const x0=i*64,z0=j*64,f=this.field,rand=seedAt(i,j);
  const g=new T.PlaneGeometry(64,64,32,32);g.rotateX(-PI/2);
  const pos=g.attributes.position,colors=[];
  const paint=new T.Color(),sand=new T.Color(0xad6636),grass=new T.Color(0x52602d);
  for(let k=0;k<pos.count;k++){
   const x=pos.getX(k)+x0,z=pos.getZ(k)+z0,a=abs(lane(x)),y=f.height(x,z);
   pos.setY(k,y);
   const tint=.86+.15*rand()+.08*sin(.44*x+.22*z)+.06*cos(.52*x-.48*z);
   const n=f.zone(x,z),name=f.biome(n);
   paint.copy(name==='silt'?sand:grass);
   if(name==='yard')paint.setHex(0x70703b);
   if(a<=4)paint.setHex(a===4?0xb39168:0x6c5140);
   else if(a<7)paint.setHex(0x99714a);
   else if(y>11)paint.lerp(new T.Color(0x847468),smooth((y-11)/10));
   paint.multiplyScalar(tint);colors.push(paint.r,paint.g,paint.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,groundInk);mesh.position.set(x0,0,z0);mesh.receiveShadow=true;this.stage.add(mesh);
  const detail=[],objects=[];
  const add=(type,...args)=>detail.push([type,args]);
  for(let m=0;m<28;m++){
   const x=x0+rand()*64-32,z=z0+rand()*64-32,a=abs(lane(x));
   if(a<9)continue;
   const y=f.height(x,z),s=.65+rand()*1.2,desert=f.biome(f.zone(x,z))==='silt';
   if(desert||rand()<.24){
    const r=rand()*s*(desert?2.9:1.5);
    add(1,x,y-.12,z,r,r*.92,r*.83,desert?0x9d583d:0x615d4c,rand()*6,rand(),.2)
   }else{
    add(2,x,y+1.22*s,z,.22*s,4.25*s,.22*s,0x5d412c);
    if(rand()<.5){
     for(let k=0;k<3;k++)add(3,x,y+s*(2.5+k*1.46),z,(2-k*.34)*s,3.8*s,(2-k*.34)*s,[0x1c433a,0x225444,0x376648][k],x)
    }else{
     for(let k=0;k<3;k++)add(1,x+s*cos(k*2),y+s*(3.5+k*.49),z+s*sin(k*2),s*1.86,s*1.85,s*1.69,[0x486527,0x6a802d,0x91a340][k],x)
    }
   }
  }
  for(let m=0;m<58;m++){
   const x=x0+rand()*64-32,z=z0+rand()*64-32,a=abs(lane(x));
   if(a>8||a<4)continue;
   add(1,x,f.height(x,z)+.06,z,.08+rand()*.16,.14,.17,rand()<.5?0xb4996c:0x675042,z)
  }
  if(i%3===0){
   for(let z=z0-32;z<z0+32;z+=8){
    for(let side of [-1,1]){
     const x=x0+side*5.5,y=f.height(x,z);
     add(0,x,y+.4,z,.14,.98,.14,0xf3e8cd);
     add(0,x,y+.73,z,.15,.21,.15,0xf34314);
    }
    const y=f.height(x0,z),dy=f.height(x0,z+1)-f.height(x0,z-1);
    add(0,x0,y+.014,z,.13,.028,2,0xf9c34e,0,-Math.atan(dy/2));
   }
   // Every second sector carries a breakable gate. The sides are separate stacks.
   const gate=j%2===0,z=z0-24;
   for(let k=-8;k<=8;k++){
    if(!gate&&abs(k)<5)continue;
    const x=x0+k*1.06,base=f.height(x,z);
    const key=i+'/'+j+'/'+k,h=abs(k)>=5?5+(abs(k)%3):2+floor(rand()*2);
    const stack={x,z,key,blocks:[]};
    for(let l=0;l<h;l++){
     if(this.changes.has(key+'/'+l))continue;
     stack.blocks.push({x,y:base+.32+.65*l,z,id:key+'/'+l,shade:l===h-1?(k%2?0xff5424:0xffefd0):abs(k)>=5?0x365e65:((k+l)%2?0xb94c2c:0xd27942)})
    }
    if(stack.blocks.length)objects.push(stack);
   }
   // Power line supports frame the road.
   const px=x0-10,zp=z0+4,yp=f.height(px,zp);
   add(0,px,yp+3,zp,.32,8.7,.32,0x594239);
   add(0,px,yp+6.8,zp,3.5,.18,.22,0x73583c);
   for(const side of [-1,1])add(0,px+side*1.48,yp+7.06,zp,.22,.43,.2,0x373a30);
  }
  return {i,j,mesh,detail,objects}
 }
 stream(x,z){
  const i=Math.round(x/64),j=Math.round(z/64);
  if(i===this.i&&j===this.j)return;
  this.i=i;this.j=j;
  for(const [key,t] of this.tiles)if(abs(t.i-i)>2||abs(t.j-j)>2){
   this.stage.remove(t.mesh);t.mesh.geometry.dispose();this.tiles.delete(key)
  }
  for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++){
   const key=a+','+b;
   if(!this.tiles.has(key))this.tiles.set(key,this.tile(a,b))
  }
  this.stage.position.set(-64*i,0,-64*j);
  this.objects=[];
  this.parts.position.set(64*i,0,64*j);
  for(const b of this.batches)b.mesh.count=0;
  for(const t of this.tiles.values()){
   this.objects.push(...t.objects);
   for(const [type,[X,Y,Z,...rest]] of t.detail)this.batches[type].add(X-64*i,Y,Z-64*j,...rest)
  }
  for(const b of this.batches)b.sync();
  this.updateWalls()
 }
 updateWalls(){
  this.walls.mesh.count=0;
  for(const s of this.objects)for(const b of s.blocks)this.walls.add(b.x-this.i*64,b.y,b.z-this.j*64,1.035,.625,.88,b.shade);
  this.walls.sync()
 }
 dispose(){for(const t of this.tiles.values()){this.stage.remove(t.mesh);t.mesh.geometry.dispose()}disposeTree(this.parts)}
}
// Adapt rigid CARVE panels to the Switchback's strain function in chassis coordinates.
function bindPanels(rig){
 const live=[],wheels=rig.wheels.map(w=>w.knuckle);
 for(const w of wheels)w.userData={limit:20,wear:0};
 rig.sprung.updateMatrixWorld(true);
 rig.sprung.traverse(mesh=>{
  if(!mesh.isMesh||mesh.material.transparent)return;
  const geo=mesh.geometry=mesh.geometry.clone();
  const pos=geo.attributes.position,rest=pos.clone().applyMatrix4(mesh.matrixWorld);
  const color=new T.BufferAttribute(new Float32Array(pos.count*3).fill(1),3);
  const inverse=mesh.matrixWorld.clone().invert();
  live.push({p:rest.array,inverse,buffer:rest.clone(),original:geo,geo:{
   attributes:{position:null,color},computeVertexNormals(){},computeBoundingSphere(){}
  }})
 });
 for(const l of live)l.geo.attributes.position=l.buffer;
 const dent=D.yieldPanels(live,wheels);
 return (...args)=>{
  const loose=dent(...args);
  for(const l of live){
   const geo=l.original;geo.attributes.position.copyArray(l.buffer.array).applyMatrix4(l.inverse);
   geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()
  }
  return loose;
 }
}
function mountVehicle(stage,id){
 const stock=D.VEHICLES.find(v=>v.id===id),runner=id==='runner',heavy=!stock&&!runner;
 const native=stock?D.fleet(stage,id):runner?D.makeRunner():D.makeMachine(id);
 const root=native.root;
 if(!root.parent)stage.add(root);
 const wheels=stock?native.wheels:[[-1,1],[1,1],[-1,-1],[1,-1]].map(([x,z],i)=>({
  ox:x*(heavy?1.04:.925),oz:z*(heavy?id==='dig'?1.4:2:1.52),knuckle:native.wheels?.[i]
 }));
 const spec=stock||D.VEHICLES.find(v=>v.id==='PICKUP');
 const pose=(c,arm)=>{
  root.position.set(c.x,c.y,c.z);root.rotation.set(c.flightPitch,c.yaw,c.flightRoll,'YXZ');
  const steer=clamp(c.steer*.5,-.64,.64);
  if(stock){
   for(const w of wheels){
    if(w.knuckle.detached)continue;
    w.knuckle.position.y=w.radius+(w.travel||0);
    if(w.front)w.knuckle.rotation.y=steer;
    w.spin.rotation.x=c.travel/w.radius
   }
  }else if(runner){
   wheels.forEach((w,i)=>native.suspension[i]=w.travel||0);
   native.attitude(-c.landingShock*.075,clamp(c.angular*c.v*.003,-.11,.11),-c.landingShock*.12);
   native.pose(0,0,0,c.travel,steer)
  }else native.pose(id==='dig'?.51-.40*arm:arm,.22+arm*.67,0,c.travel,steer,.52+.39*arm)
 };
 return {root,wheels,spec,heavy,pose,native,width:(native.w||2)*.5,length:(native.l||4.4)*.5,
  hit:stock?bindPanels(native):native.hit, lost:()=>wheels.filter(w=>w.knuckle?.detached).length}
}
class Drive{
 constructor(plan,announce=()=>{}){
  this.announce=announce;this.scene=new T.Scene();this.stage=new T.Group();this.scene.add(this.stage);
  this.camera=new T.PerspectiveCamera(50,1,.13,1050);
  this.sky=D.skyFor(this.scene);
  this.sky.skyU.sun.value.set(-.17,.028,-1).normalize();
  const sun=this.sun=new T.DirectionalLight(0xffe3be,.93);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.3,far:105});
  sun.shadow.normalBias=.035;sun.shadow.bias=-.00025;
  this.scene.add(sun,sun.target,new T.HemisphereLight(0xe8f4ff,0xb98b69,.64));
  this.flying=batch(this.stage,prism,160);this.dust=batch(this.stage,leaf,160);this.dust.mesh.castShadow=false;
  this.bits=[];this.puffs=[];this.loose=[];this.memory=new Map();
  this.orbit=0;this.tilt=0;this.elapsed=0;this.arm=0;this.home();
  this.compile(plan)
 }
 home(z=0){
  this.c={x:0,z,y:0,vx:0,vz:0,vy:0,yaw:PI,angular:0,v:0,side:0,yawRate:0,travel:0,steer:0,heaveVel:0};
  this.eye=null;this.orbit=0;this.tilt=0;this.cooldown=0;this.hitSpeed=0;this.peak=0;
  if(this.land){this.land.stream(0,z);this.c.y=this.land.field.height(0,z);this.bindRide();this.rig.pose(this.c,this.arm)}
 }
 bindRide(){
  const rig=this.rig;
  this.stepRide=D.suspension(this.c,{spec:rig.spec,get wheels(){return rig.wheels.filter(w=>!w.knuckle?.detached)}},(x,z)=>this.land.field.query(x,z),(v,elapsed)=>{
   if(elapsed>.22)this.announce('Landed · '+elapsed.toFixed(2)+' s');
   if(v>10)this.strike(0,1,v*1.24)
  })
 }
 compile(plan,repair=false){
  const c=this.c,p=this.plan,changeMap=p?.world!==plan.world;
  if(changeMap){
   this.land?.dispose();this.memory.set(plan.world,this.memory.get(plan.world)||new Set());
   this.land=new Landscape(this.stage,plan.world,this.memory.get(plan.world));
   this.land.stream(c.x,c.z);c.y=this.land.field.height(c.x,c.z);this.bits=[];this.puffs=[];this.eye=null
  }
  const newRig=repair||!p||p.rig!==plan.rig||p.damage!==plan.damage;
  if(newRig||changeMap){
   for(const w of this.loose)disposeTree(w.part);
   this.loose=[]
  }
  if(newRig){
   if(this.rig)disposeTree(this.rig.root);
   this.rig=mountVehicle(this.stage,plan.rig);this.arm=0
  }
  this.plan={...plan};
  if(newRig||changeMap)this.bindRide();
  this.sky.sky.visible=plan.sky==='silt';
  this.scene.background=new T.Color(this.sky.sky.visible?0xffbd80:0xaddeed);
  this.scene.fog=new T.Fog(this.sky.sky.visible?0xf3b375:0xc7e2db,46,128);
  this.rig.pose(c,this.arm)
 }
 strike(side,dir,speed){
  const c=this.c,rig=this.rig;
  if(!rig.hit||this.plan.damage!=='dent'||speed<3)return;
  const part=rig.hit(clamp(side,-.94,.94),.57,dir*min(2.23,rig.length-.13),speed);
  if(part){
   this.stage.updateMatrixWorld(true);
   this.stage.attach(part);
   this.loose.push({part,vx:c.vx*.72+Math.sign(side||1)*4,vz:c.vz*.64,vy:3});
   this.announce('Wheel off · Repair')
  }
 }
 crash(tool){
  const c=this.c,rig=this.rig;
  let hits=0,corner=0,dir=1;
  const speed=hypot(c.vx,c.vz),sx=sin(c.yaw),sz=cos(c.yaw);
  let tip;
  if(this.plan.rig==='dig'&&tool){
   tip=rig.native.arm.lip.getWorldPosition(new V()).sub(this.stage.position)
  }
  for(const s of this.land.objects){
   const dx=s.x-c.x,dz=s.z-c.z;
   if(!s.blocks.length||abs(dx)>10||abs(dz)>10)continue;
   const side=dx*sz-dz*sx,along=dx*sx+dz*sz;
   const sweep=tip&&hypot(tip.x-s.x,tip.z-s.z)<1.48;
   if(!sweep&&(abs(side)>rig.width+.5||abs(along)>rig.length+.45))continue;
   const y=sweep?tip.y:c.y;
   const start=s.blocks.findIndex(b=>b.y>=y-.28&&b.y<=y+(sweep?1:1.72));
   if(start<0)continue;
   if(!sweep&&speed<(rig.heavy?.82:2.6)){
    if(dx*c.vx+dz*c.vz>0){c.vx*=-.16;c.vz*=-.16;c.x+=c.vx*.16;c.z+=c.vz*.16}
    continue
   }
   const broken=s.blocks.splice(start); // Removing support also releases the blocks above.
   for(const b of broken){
    this.land.changes.add(b.id);
    const k=clamp(1-(b.y-y)*.18,.18,.95);
    this.bits.push({...b,vx:c.vx*k+2.8*side+sin(b.y*12),vy:1+speed*.11+abs(side)+sin(b.y*6),vz:c.vz*k+(sweep?-4:0),age:0,spin:1+sin(b.y*1.6+b.x)*.57});
    hits++
   }
   if(abs(side)>abs(corner))corner=side;
   dir=Math.sign(along)||1
  }
  if(!hits)return;
  this.land.updateWalls();this.hitSpeed=max(speed,this.hitSpeed);
  if(this.cooldown<=0){
   this.announce(Math.round(speed*3.6)+' km/h · '+hits+' blocks');
   this.strike(corner,dir,speed);this.cooldown=.32
  }
  const factor=Math.sqrt((rig.heavy?2900:1350)/((rig.heavy?2900:1350)+hits*96));
  c.vx*=factor;c.vz*=factor;c.bankRate+=clamp(corner*.29,-.4,.4);c.pitchRate+=dir*.28;
  if(this.bits.length>160)this.bits.splice(0,this.bits.length-160)
 }
 dynamics(dt){
  const height=(x,z)=>this.land.field.height(x,z);
  for(const b of this.bits){
   b.age+=dt;b.x+=b.vx*dt;b.z+=b.vz*dt;b.vy-=9.81*dt;b.y+=b.vy*dt;
   const floor=height(b.x,b.z)+.35;
   if(b.y<floor){b.y=floor;b.vy*=-.32;b.vx*=.85;b.vz*=.85}
  }
  while(this.bits[0]?.age>6)this.bits.shift();
  for(const w of this.loose){
   const p=w.part.position;p.x+=w.vx*dt;p.z+=w.vz*dt;w.vy-=9.81*dt;p.y+=w.vy*dt;
   if(p.y<height(p.x,p.z)+.38){p.y=height(p.x,p.z)+.38;w.vy*=-.42;w.vx*=.97;w.vz*=.97}
   w.part.rotateX(dt*hypot(w.vx,w.vz)/.39)
  }
  const c=this.c;
  if(c.contactCount&&abs(c.v)>4&&floor(this.elapsed*30)!==floor((this.elapsed-dt)*30)){
   for(const d of [-1,1])this.puffs.push({x:c.x-1.55*sin(c.yaw)+d*cos(c.yaw),y:c.y+.13,z:c.z-1.55*cos(c.yaw)-d*sin(c.yaw),age:0})
  }
  for(const p of this.puffs)p.age+=dt;
  while(this.puffs[0]?.age>.72)this.puffs.shift()
 }
 step(dt,input){
  const c=this.c,p=this.plan,f=this.land.field,rig=this.rig;
  this.elapsed+=dt;this.cooldown-=dt;
  const count=rig.lost(),tool=input.tool,gas=input.gas*(1-count*.15)*(rig.heavy?.62:1),steer=input.steer;
  const sy=sin(c.yaw),cy=cos(c.yaw),boost=tool&&!rig.heavy;
  this.arm+=clamp((tool?1:0)-this.arm,-dt*1.4,dt*1.4);
  c.air=c.airborne;c.v=c.vx*sy+c.vz*cy;c.side=c.vx*cy-c.vz*sy;
  if(p.drive==='yard'){
   D.yardDrive(c,dt,gas,steer,input.brake,count,boost,false,abs(lane(c.x))<5);
   c.yawRate=c.angular
  }else{
   c.steer+=clamp(steer-c.steer,-5*dt,5*dt);
   D.carveDrive(c,dt,gas,c.steer,input.brake,rig.spec,f.query(c.x,c.z),abs(lane(c.x))>6?.5:0,boost);
   c.v=c.vx*sin(c.yaw)+c.vz*cos(c.yaw);c.travel+=c.v*dt;c.angular=c.yawRate
  }
  if(!gas&&c.contactCount&&hypot(c.vx,c.vz)<.34)c.vx=c.vz=0;
  this.land.stream(c.x,c.z);this.stepRide(dt,steer,gas,+input.brake);this.peak=max(c.airHeight,this.peak);
  if(p.rig==='dig')rig.pose(c,this.arm);
  this.crash(tool);this.dynamics(dt)
 }
 draw(aspect,dt){
  const c=this.c,field=this.land.field;
  this.rig.pose(c,this.arm);
  this.flying.mesh.count=0;this.dust.mesh.count=0;
  this.flying.mesh.position.copy(this.stage.position).negate();this.dust.mesh.position.copy(this.flying.mesh.position);
  for(const b of this.bits)this.flying.add(b.x+this.stage.position.x,b.y,b.z+this.stage.position.z,1.03,.63,.88,b.shade,sin(b.age*5*b.spin),min(b.age,1.4)*4*b.spin,cos(b.age*4*b.spin));
  for(const p of this.puffs){const s=.21*sin(p.age/.72*PI);this.dust.add(p.x+this.stage.position.x,p.y+p.age*.31,p.z+this.stage.position.z,s,.71*s,s,0x896445,p.age)}
  this.flying.sync();this.dust.sync();
  const look=this.plan.view,cam=this.camera;
  const cfg=D.CAMS.find(v=>v.id===look),a=c.yaw+this.orbit;
  const high=look==='yard',isWide=look==='DIORAMA';
  const dist=(isWide?hypot(cfg.offset[0],cfg.offset[2]):high?10.1:cfg.dist)*(this.rig.heavy?1.35:1)*clamp(.68/aspect,1,1.58);
  const y=(isWide?cfg.offset[1]:high?4.7:cfg.height)+this.tilt*dist;
  const lead=high?2:cfg.lookLead;
  const target=new V(c.x+sin(c.yaw)*lead,c.y+.82,c.z+cos(c.yaw)*lead);
  const angle=isWide?PI+.54+this.orbit:a;
  const eye=new V(c.x-dist*sin(angle),c.y+y,c.z-dist*cos(angle));
  if(!this.eye||this.orbit!==0||dt===0)this.eye=eye;else this.eye.lerp(eye,1-Math.exp(-dt*12));
  if(this.sideView){
   const scale=clamp(.72/aspect,1,3.4);
   this.eye.set(c.x-7.5*scale,c.y+2.65*scale,c.z-4.8*scale);
   target.set(c.x,c.y+.65,c.z-.55)
  }
  this.eye.y=max(this.eye.y,field.height(this.eye.x,this.eye.z)+1);
  cam.position.copy(this.eye).add(this.stage.position);
  cam.aspect=aspect;cam.fov=this.sideView?47:high?52:cfg.fov;cam.updateProjectionMatrix();cam.lookAt(target.add(this.stage.position));
  this.sun.target.position.copy(target);this.sun.position.copy(target).add(new V(26,43,-19));
  this.sky.sky.position.copy(cam.position);this.sky.skyU.time.value=this.elapsed
 }
 dispose(){
  disposeTree(this.scene);
  this.sun.shadow.map?.dispose()
 }
}
