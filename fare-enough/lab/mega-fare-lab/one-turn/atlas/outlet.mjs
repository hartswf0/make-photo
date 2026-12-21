import R from '@dimforge/rapier3d-compat'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
await R.init()
const dest=process.argv[4]||'outlet',prefix=process.argv[2]||'solve/flatA',N=Number(process.argv[3]||300),angles=process.argv[5]==="fixed"?[40]:[30,35,40],source=JSON.parse(readFileSync(prefix+'.json')),states=new Int16Array(gunzipSync(readFileSync(prefix+'.bin')).buffer)
for(let i=900;i<states.length;i++)states[i]+=states[i-900]
const rad=Math.PI/180,co=Math.cos(12*rad),si=Math.sin(12*rad)
const xyz=(frame,i)=>{const p=900*frame+3*i,a=states[p]*.25,b=-states[p+1]*.25;return [co*a-si*b,si*a+co*b-.6092612,states[p+2]*.25]}
function start(i){
 for(let f=0;f<states.length/900;f++){
  const p=xyz(f,i)
  if(p[2]<475)continue
  const a=xyz(f-1,i),v=p.map((u,k)=>(u-a[k])*20)
  v[1]+=Math.min(.025,Math.max(0,(p[2]-457)/v[2]-.025))*24525
  return {i,p,v,t:(f+1)/20}
 }
 throw Error(i)
}
const entries=source.events.slice(0,N).map(x=>start(x.id))
function test(angle,drag=4,mu=.22){
 const world=new R.World({x:0,y:24525,z:0}),hz=360
 world.timestep=1/hz;world.lengthUnit=250;world.numSolverIterations=10
 const base=world.createRigidBody(R.RigidBodyDesc.fixed()),boxes=[]
 function box(x,y,z,w,h,d,axis='x',a=0,name='wall'){
  const q={x:0,y:0,z:0,w:Math.cos(a*rad/2)};q[axis]=Math.sin(a*rad/2)
  world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setRotation(q).setRestitution(.05).setFriction(mu),base)
  boxes.push({x,y,z,w,h,d,axis,a,name})
 }
 const ramp=(x,y,z,deg,len,width,depth,axis,name)=>{
  let c=Math.cos(rad*deg),s=Math.sin(rad*deg)
  if(axis==='z')box(x+len/2*c-depth/2*s,y+len/2*s+depth/2*c,z,len,depth,width,axis,deg,name)
  else box(x,y-len/2*s+depth/2*c,z+len/2*c+depth/2*s,width,depth,len,axis,deg,name)
 }
 ramp(80,244,610,-angle,360,220,24,'z','bank')
 ramp(0,278,460,-12,440,200,24,'x','floor')
 box(-110,220,600,20,360,280)
 box(110,340,600,20,120,280)
 for(let x of [-110,110])box(x,340,820,20,120,160)
 box(0,244,430,240,312,20)
 box(260,232,490,280,336,20)
 box(410,208,610,20,384,220)
 box(270,184,730,300,432,20)
 box(0,352,910,240,96,20)
 let clips=[],bad=[],duration=0,deep=0
 for(const {p,v,t,i} of entries){
  const rb=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p).setLinvel(...v).setLinearDamping(.14).setAngularDamping(drag).setCcdEnabled(true))
  const col=world.createCollider(R.ColliderDesc.ball(23.125).setMass(.003).setRestitution(.06).setFriction(mu),rb)
  let clip=[],ok=0,depth=0,reason='timeout',count=0
  for(let f=0;f<=hz*2;f++){
   const {x,y,z}=rb.translation(),vel=rb.linvel()
   if(f%6===0)clip.push(Math.round(10*x),Math.round(10*y),Math.round(10*z))
   const speed=Math.hypot(vel.x,vel.y,vel.z)
   if(z>852&&Math.abs(x)<90&&y>308&&y<360&&speed<90)count++;else count=0
   if(count>=18){ok=f/hz;break}
   if(z>925||y>418||Math.abs(x)>448||x< -125||z<420){reason='escape';break}
   world.step()
   world.contactPairsWith(col,o=>world.contactPair(col,o,m=>{for(let j=0;j<m.numContacts();j++)depth=Math.max(depth,-m.contactDist(j))}))
  }
  if(!ok||depth>2.5)bad.push({i,reason:ok?'depth':reason,depth,final:clip.slice(-3)})
  clips.push({i,t,ok,clip});duration=Math.max(duration,ok);deep=Math.max(deep,depth)
  world.removeRigidBody(rb)
 }
 world.free()
 return {angle,mu,drag,N,bad,duration,deep,boxes,clips}
}
let best
for(let a of angles){
 const r=test(a)
 console.log(a,r.bad.length,r.duration,r.deep,r.bad[0],r.clips[0]?.clip.slice(-3))
 if(a===40)best=r
}
writeFileSync(dest+'.bin',gzipSync(JSON.stringify(best.clips)));delete best.clips;writeFileSync(dest+'.json',JSON.stringify(best,null,1))
