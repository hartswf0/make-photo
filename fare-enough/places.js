import {combine} from './batch.js'
import {clamp,dist,wrap,random} from './encounter.js'
const T=window.THREE, v=(...args)=>new T.Vector3(...args)
const group=parent=>{const o=new T.Group();parent.add(o);return o}
const basic=color=>new T.MeshBasicMaterial({color})
const paint=color=>new T.MeshStandardMaterial({color})
const block=(parent,mat,x,y,z,w,h,d)=>{
 const b=new T.Mesh(new T.BoxGeometry(w,h,d),mat);parent.add(b);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;return b
}
export async function buildPlace(zone,scene){
 const root=group(scene),walls=[]
 let Y=()=>0,step=()=>{},storm=()=>{}
 const marsh=zone==='mars',yard=zone==='yard'
 if(zone==='city'){
  const {city}=await import('./overpass.js')
  return {root,walls,Y,storm,...city(root,walls)}
 }
 if(marsh){
  const m=window.MarsWorld.create(T)
  root.add(m.root);combine(m.past);combine(m.future);Y=window.MarsWorld.heightAt
  // Outside the street use a coarser sampling of the same height field.
  const g=m.ground.geometry
  const indices=[]
  for(let y=0;y<300;y+=3)for(let x=0;x<300;x+=3){
   const i=y*301+x,j=i+3,k=i+903
   indices.push(i,k,j,j,k,k+3)
  }
  g.setIndex(indices)
  for(const o of m.colliders){
   if(o.future||o.type==='box'&&(o.y-o.hy>Y(o.x,o.z)+2.1||o.hy<.22))continue
   walls.push({...o,kind:o.tag||'stone',ext:o.r||Math.hypot(o.hx,o.hz)})
  }
  walls.push({x:-8.5,z:-58,r:2,kind:'mill'},{x:34,z:-150,hx:14,hz:14,ext:21,kind:'church'})
  storm=()=>{m.callStorm();m.STORM.z=Math.max(-288,m.STORM.z)}
  step=(dt,t,s)=>{
   const out=m.update(dt,t,s.cab);s.dust=out.amount;s.future=m.future.visible
   if(!s.visitedFuture&&s.future){s.visitedFuture=true;walls.push(...m.colliders.filter(o=>o.future).map(o=>({...o,ext:20,kind:'platform'})))}
  }
 }else if(yard){
  const {buildYard}=await import('./yard.js'),j=buildYard(root);Y=j.heightAt
  walls.push(...j.SOLID.map(o=>({x:o.x,z:o.z,r:o.r,kind:o.r===.5?'tree':'yard'})))
  for(const [g,hx,hz,kind] of [[j.mower,.95,.66,'mower'],[j.denali,2.78,1.04,'Denali'],[j.vette,2.24,.98,'Corvette'],[j.TRK.g,3.3,1.1,'tipper'],[j.EX.g,2.1,1.36,'excavator']]){
   walls.push({x:g.position.x,z:g.position.z,ry:g.rotation.y,hx,hz,ext:hx+hz,kind})
  }
  let wake=0
  step=(dt,t,s)=>{
   const c=s.cab
   if(t>wake&&Math.abs(c.v)>.5){wake=t+.068;j.pushLeaves(c.x,c.z,2.15,Math.sin(c.h)*c.v,-Math.cos(c.h)*c.v,Math.min(7,Math.abs(c.v)),false)}
   j.leafStep(dt)
  }
 }else{
  const [kit,rolling,track]=await Promise.all(['kit','train','land'].map(name=>import('../train/js/'+name+'.js')))
  const tex=kit.makeTextures(),M=kit.makeMaterials(tex)
  M.panels=M.brass;M.screens=[0x1f4d4a,0x4a3a1c,0x234046,0x18302e].map(basic)
  const train=rolling.buildTrain(root,M)
  const land=track.buildLand(root,M,tex,new T.TextureLoader().setPath('../train/')),wx=4464
  land.update(wx);Y=(x,z)=>Math.abs(z)<5?-.1:track.heightAt(wx+x,z)
  // timber service crossing
  const ties=paint(0x5d4134),bands=paint(0xf9c540),ink=paint(0x19242a),white=paint(0xfff7d8)
  for(let j=-12;j<=12;j++)block(root,ties,0,-.135,j*.4,10,.17,.37)
  const lamps=[]
  for(const k of [-1,1]){
   const x=5*k,z=k*4.8,g=group(root);g.position.set(x,Y(x,z),z)
   block(g,ink,0,1.6,0,.11,3.3,.11)
   for(let i=0;i<5;i++)block(g,bands,0,.3+i*.47,0,.123,.19,.123)
   for(const d of [-1,1])block(g,white,0,2.94,d*.04,2.3,.18,.075).rotation.z=d*.53
   for(const d of [-1,1]){
    block(g,ink,d*.22,2.23,0,.41,.41,.23)
    lamps.push(block(g,basic(0xff3d12),d*.22,2.23,.14,.29,.29,.1))
   }
   walls.push({x,z,r:.18,kind:'gate'})
  }
  step=(dt,t,s)=>{
   const x=s.train.x;train.root.position.x=x;train.spin(-x/.45)
   lamps.forEach((m,i)=>m.visible=x>-63&&x<172&&((i+Math.floor(t*3))%2===0))
  }
 }
 return {root,walls,Y,step,storm}
}

function routeSign(parent,s,Y){
 const c=document.createElement('canvas');c.width=512;c.height=140
 const a=c.getContext('2d')
 a.fillStyle='#ffc336';a.fillRect(0,0,512,140);a.fillStyle='#161913';a.fillRect(0,4,512,6)
 for(let i=0;i<32;i++)a.fillRect(i*16,i%2?124:108,16,16)
 a.textAlign='center';a.font='bold 63px sans-serif';a.fillText(s.goal.name.toUpperCase(),256,82,480)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const post=group(parent),{x,z}=s.goal;post.position.set(x+1.8,Y(x+1.8,z),z)
 block(post,paint(0xfbc033),0,1.7,0,.13,3.4,.13)
 block(post,new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0x755420}),0,3.05,0,3.15,.86,.14)
}
export function populate(world,sim){
 const {s}=sim,{root,Y}=world,rng=random(s.seed+77)
 if(s.zone!=='city')routeSign(root,s,Y)
 const mist=window.makeDonkey({THREE:T,assetPath:'../donkey/',shells:1,alwaysHalter:true})
 root.add(mist.group);mist.place(s.animal.x,s.animal.z,s.animal.x>0?-1.51:1.51,Y)
 mist.setLoad(1)
 let anchorX=s.animal.x>0?-5.5:5.5,anchorZ=s.animal.z
 const man=window.CAST_2086.make(T,'kaleb',{pose:'idle',satchel:false,outer:'duster',coatHex:0xb24627})
 const stunt=group(root);stunt.add(man.group);man.label.sprite.visible=false
 const orange=paint(s.zone==='rail'?0xebad40:0xc54c20),band=paint(0xffebb3),iron=paint(0x3a3434)
 const stuff=s.freight.map((o,i)=>{
  const g=group(root)
  if(i%2){
   for(let j=0;j<4;j++)block(g,orange,0,j*.2-.3,0,.93,.182,.75)
   for(let d of [-1,1])for(let e of [-1,1])block(g,iron,.38*d,0,.34*e,.095,.89,.115)
   block(g,band,0,.09,.39,.53,.135,.02)
  }else{
   for(let j of [-1,0,1]){
    const m=new T.Mesh(new T.CylinderGeometry(j?.406:.38,j?.406:.38,j?.108:.99,16),j?band:orange)
    g.add(m);m.castShadow=m.receiveShadow=true;m.position.y=j*.31
   }
  }
  g.rotation.y=rng()*.6;return g
 })
 const motes=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),basic(0xffce70),86)
 motes.frustumCulled=false;root.add(motes)
 const mat=new T.Matrix4(),tmp=new T.Object3D()
 const dusts=Array.from({length:86},()=>({a:rng()*6.28,k:.6+rng(),b:rng()*3}))
 let oldDown=false,tilt=0,go=0
 man.group.traverse(o=>{if(o.name&&/scion|lashes/i.test(o.name)&&o.isMesh)o.visible=false})
 const tick=(dt,t,parked)=>{
  if(!parked&&s.zone==='city'&&s.rider.state==='waiting'&&!s.animal.given){anchorX=Math.sign(anchorX)*5.5}

  const w=s.walker,m=s.animal,c=s.cab
  let near=dist(c,m),fm=m.scared>0,follow=m.given&&near>5&&near<22
  const tx=fm?m.x+Math.sign(m.x-c.x||1)*5:follow?c.x:anchorX,tz=fm?m.z+1:follow?c.z:anchorZ
  if(Math.hypot(tx-m.x,tz-m.z)<1){anchorX=-anchorX;anchorZ=s.r.origin[1]-10-rng()*10;go=1+rng()*4}
  go-=dt
  const angle=wrap(Math.atan2(tx-m.x,tz-m.z)-mist.state.heading)
  if(!parked){
   mist.update(dt,{throttle:fm?1:go>0||m.given&&!follow?0:Math.abs(angle)>1.45?.13:follow?.9:.6,steer:clamp(angle*1.43,-1,1),pace:fm?2:follow?1:0,near},Y)
   m.x=mist.state.x;m.z=mist.state.z
  }else mist.update(0.001,{throttle:0,steer:0,pace:0},Y)
  stunt.position.set(w.x,Y(w.x,w.z),w.z)
  tilt=dampAngle(tilt,w.down?1.37:0,w.down?13:4.2,dt)
  stunt.rotation.z=-tilt*w.dir;stunt.rotation.x=w.tumble*.24;stunt.position.y+=.15*tilt+Math.sin(clamp(1-w.tumble/1.36,0,1)*Math.PI)*.57
  if(!w.down)man.place(0,0,w.heading)
  man.update(dt,t,{pose:w.down?'wave':parked?'idle':'walk',walkRate:w.run?8.1:4.2,speed:w.run?2.36:.86,lodDist:Math.min(26,dist(w,c))})
  if(oldDown!==w.down){man.setEmotion(w.down?'surprised_awe':'relief_sigh');oldDown=w.down}
  man.group.visible=dist(w,c)<42
  mist.group.visible=near<41
  for(let i=0;i<stuff.length;i++){const o=s.freight[i],g=stuff[i];g.position.set(o.x,Y(o.x,o.z)+.49+o.y,o.z);g.rotation.x=o.tilt;g.rotation.z=o.tilt*.57}
  const bees=s.zone==='rail',n=s.shock/1.9
  motes.visible=bees||n>0
  if(motes.visible)for(let i=0;i<dusts.length;i++){
   const p=dusts[i],q=t*p.k*4+p.a,f=1-n
   if(bees){
    const swarm=s.buzz>0
    tmp.position.set((swarm?c.x:5)+Math.sin(q)*(swarm?.8:1.8),swarm?Y(c.x,c.z)+1.6+.25*Math.sin(q*3.2):1.5*Math.sin(q*.8)+1, (swarm?c.z:-19)+Math.cos(q*.74)*p.k)
    tmp.scale.setScalar(swarm?.014:.036)
   }else{
    const hub=s.strike||c,arc=Math.min(f*1.6,1)
    tmp.position.set(hub.x+Math.sin(p.a)*4.3*p.k*arc,Y(hub.x,hub.z)+.058+.66*(1-arc)+Math.sin(arc*Math.PI)*p.b,hub.z+Math.cos(p.a)*arc*4.3*p.k);tmp.scale.set(n*p.k*.061,n*.053,n*.175)
    tmp.rotation.set(p.a*2+f*8,p.a+f*2,arc*4)
   }
   tmp.updateMatrix();mat.copy(tmp.matrix);motes.setMatrixAt(i,mat)
  }
  motes.instanceMatrix.needsUpdate=true
 }
 return {tick,mist,man}
}
const dampAngle=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))

