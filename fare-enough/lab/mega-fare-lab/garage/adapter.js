// Mount in the running level. All geometry, materials, clock and inputs belong to that level.
function installFleet(win,registration){
 const {yard,THREE,document}=win,{scene,api}=yard,m=yard.machines.find(r=>r.name==='runner');
 if(!m?.hit||!m?.pose||!api?.ground)throw Error('No runner mount');
 const ground=api.ground,state={showroomOpen:false},world={id:registration.id};
 const curWorld=()=>world,curPaint=()=>FINISHES[0],curCarSpec=()=>activeRig.spec,curLight=()=>({isNight:false});
 const car={},hubLoads=[],wreckLog=[],chanceSeed=93;
 let simClock=0,activeRig,impactTime=0,impactAmp=0;
 const isBaja=()=>false;
 function queryGround(x,z){
  const y=ground(x,z),nx=(y-ground(x+.12,z))/.12,nz=(y-ground(x,z+.12))/.12,d=Math.hypot(nx,1,nz);
  return {y,nx:nx/d,ny:1/d,nz:nz/d}
 }
 // The host already emits its own skid marks, dust, collision sounds and soil response.
 function stampScar(){} function stampTireRutSegment(){} function tearEarth(){}
 function collisionSound(){} function spawnPlumePuff(){}
 /* CARVE */
 const stock=Object.fromEntries(['pose','repair','hit','attitude','wheels','label','w','l'].map(k=>[k,m[k]]));
 const body=m.root.children.slice(),visibility=body.map(o=>o.visible);
 const contact=new THREE.Vector3(),controls=api.controls;
 let trackedWheels=[],hits=0,lastHit=0;
 const dims={RS74:1.97,KEI:1.56,BUGGY:1.6,SAFARI:1.91,WEDGE:1.92,PICKUP:2.14};
 function sync(){
  const s=Math.sin(m.yaw),c=Math.cos(m.yaw);
  Object.assign(car,{x:m.x,y:m.alt,z:m.z,yaw:m.yaw,yawRate:m.angular||0,flightRoll:m.roll,flightPitch:m.nose,
   vx:s*m.v+c*m.side,vz:c*m.v-s*m.side,vy:m.vy,speedMs:Math.abs(m.v),slipDeg:m.slip||0,airborne:m.air,
   inMud:Math.abs(m.x)>3.4,inWater:Math.hypot((m.x-35)/11,(m.z+42)/8)<1})
 }
 function step(dt){
  if(!activeRig)return;
  simClock+=dt;sync();updateDamage(dt);stepShear(dt);stepShards(dt)
 }
 // A host callback runs once per fixed simulation step. Early Cross Country uses the runner pose.
 let poseClock=false;
 if(controls?.step){
  const prev=controls.step;
  controls.step=function(dt){prev.call(this,dt);step(dt)}
 }else if(api.stepPlay){
  const prev=api.stepPlay;
  api.stepPlay=function(dt){prev.call(this,dt);step(dt)}
 }else poseClock=true;
 function pose(lift,curl,turn,travel,steer){
  for(let i=0;i<4;i++){
   const w=trackedWheels[i];w.knuckle.position.y=w.radius+(m.suspension[i]||0);
   if(w.front)w.knuckle.rotation.y=steer||0;
   if(!w.detached){w.spin.rotation.x=travel/w.radius;w.spinRate=m.v/w.radius}
  }
  if(poseClock)step(1/90)
 }
 function hit(x,y,z,speed){
  if(!activeRig||speed<2.8)return null;
  sync();
  const len=dims[activeRig.spec.id];
  contact.set(Math.sign(x)*Math.min(Math.abs(x),.89),y,Math.sign(z)*Math.min(Math.abs(z),len));
  m.root.localToWorld(contact);
  wreckContact(contact.x,contact.y,contact.z,speed);hits++;lastHit=speed;
  for(const w of trackedWheels)w.knuckle.detached=!!w.detached;
  // CARVE owns the detached rigid body. Returning it would also launch a Yard wheel.
  return null
 }
 function repair(){
  if(!activeRig)return;
  clearShear();clearShards();hubLoads.length=wreckLog.length=0;seedState=chanceSeed;
  for(const w of trackedWheels)w.knuckle.detached=false;
  if(wearRig.d.dents.some(h=>h.w)||wearRig.d.glass||wearRig.d.soil)clearDamage();
  if(paintBits)paintBits.pool.length=paintBits.mesh.count=paintBits.cursor=0;
  m.wear=0;hits=lastHit=0
 }
 function plate(rig){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=144;
  const g=canvas.getContext('2d');g.fillStyle='#ffe9ab';g.fillRect(0,0,384,144);
  g.fillStyle='#162a28';g.textAlign='center';g.font='900 29px Arial';g.fillText(registration.code+'   /   CARVE',192,34);
  g.font='900 89px monospace';g.fillText(registration.tag||registration.code,192,119,360);
  const tex=new THREE.CanvasTexture(canvas);
  const p=new THREE.Mesh(new THREE.PlaneGeometry(.57,.214),new THREE.MeshBasicMaterial({map:tex}));
  p.rotation.y=Math.PI;
  const bounds=new THREE.Box3().setFromObject(rig.sprung);
  p.position.set(0,Math.max(.43,Math.min(.73,bounds.max.y*.43)),bounds.min.z-.018);
  rig.sprung.add(p)
 }
 function unmount(){
  if(!activeRig)return;
  repair();serviceBook.clear();
  const mats=new Set([activeRig.tailOff,activeRig.tailOn]);
  activeRig.root.traverse(o=>{o.geometry?.dispose();if(o.material)mats.add(o.material)});
  for(const mat of mats){mat?.map?.dispose();mat?.dispose()}
  m.root.remove(activeRig.root);activeRig=null;wearRig=null;
  body.forEach((o,i)=>o.visible=visibility[i]);Object.assign(m,stock)
 }
 function fit(id){
  if(api.coop?.viewer||api.smasher?.busy)throw Error('Finish the current operation first.');
  const spec=VEHICLES.find(v=>v.id===id);
  if(!spec&&id!=='stock')throw Error('Unknown car');
  if(id===activeRig?.spec.id){yard.pick(m.i);return}
  unmount();
  if(spec){
   const rig=activeRig=buildFleetRig(spec,curPaint(),1);
   rig.root.name='CARVE / '+spec.btn;
   initDamage(rig);plate(rig);
   scene.remove(rig.root);m.root.add(rig.root);
   body.forEach(o=>o.visible=false);
   trackedWheels=rig.wheels.slice().sort((a,b)=>Number(b.front)-Number(a.front)||a.ox-b.ox);
   const w=trackedWheels.map(t=>t.knuckle);
   Object.assign(m,{label:spec.btn,l:dims[id]*2+.08,w:Math.max(...trackedWheels.map(t=>Math.abs(t.ox)))*2+.26,wheels:w,pose,hit,repair,
    attitude(pitch,roll,heave){rig.sprung.rotation.set(pitch,0,roll,'YXZ');rig.sprung.position.y=heave}});
   sync()
  }
  m.pose(0,0,0,m.travel,m.steer*.42);yard.pick(m.i);
  for(const b of document.querySelectorAll('#rail button'))if(b.dataset.name===stock.label||b.dataset.fleet){b.dataset.fleet='1';b.textContent=b.dataset.name=m.label}
 }
 return {fit,repair,runner:m,get rig(){return activeRig},get metrics(){return {hits,lastHit,glass:wearRig?.d.glass||0,crush:Object.keys(wearRig?.d.crush||{}),wheels:looseWheels.length,clock:simClock}}}
}
