// Run as a module worker, or call trial in Node with a compatible Rapier default export.
import R from '../vendor/rapier.mjs'
import {design,pose} from './model.mjs'
const xyz=([x,y,z])=>({x,y,z}),quat=([x,y,z,w])=>({x,y,z,w})
export async function trial({key='shell',d=20,hz=key==='shell'?960:720,mu=.32,opts={}},emit=()=>{}){
 await R.init()
 const {P,B,G,detect,limit}=design(key,opts)
 const w=new R.World({x:0,y:-9810,z:0})
 w.timestep=1/hz;w.lengthUnit=100;w.numSolverIterations=10
 w.integrationParameters.normalizedPredictionDistance=.002;w.integrationParameters.numInternalPgsIterations=2;w.integrationParameters.contact_natural_frequency=1500;w.integrationParameters.normalizedAllowedLinearError=.0001
 let mov=[],bodies={},names={}
 for(let g of G){
 let [p,q]=pose(g,0),b=w.createRigidBody((g.move?R.RigidBodyDesc.kinematicPositionBased():R.RigidBodyDesc.fixed()).setTranslation(...p).setRotation(quat(q)))
 if(g.move)mov.push([g,b]);bodies[g.id]=b
 }
 for(let a of P){
 let c=a.v?R.ColliderDesc.trimesh(Float32Array.from(a.v),Uint32Array.from(a.idx),R.TriMeshFlags.FIX_INTERNAL_EDGES):a.s?R.ColliderDesc.cuboid(...a.s.map(x=>x/2)):R.ColliderDesc.cylinder(a.h/2,a.r)
 if(!a.v)c.setTranslation(...a.p).setRotation(quat(a.q))
 let col=w.createCollider(c.setFriction(mu).setRestitution(.015),bodies[a.g]);names[col.handle]=a.g+' '+a.m
 }
 const balls=B.map((p,i)=>{let b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p).setCcdEnabled(true).setCanSleep(false))
 w.createCollider(R.ColliderDesc.ball((d||19+i%2)/2).setFriction(mu).setRestitution(.035).setMass(.003),b);return b})
 let frames=[],settled=Array(30).fill(0),port=[],exits=[],lost=[],peak=0,fault=null
 for(let i=0;i<=hz*limit;i++){
 const t=(i+1)/hz
 for(let [g,b] of mov){let [p,q]=pose(g,t);b.setNextKinematicTranslation(xyz(p));b.setNextKinematicRotation(quat(q))}
 w.step()
 const frame=i%(hz/30)===0?[]:null
 for(let j=0;j<balls.length;j++){
 let b=balls[j];if(!b.isEnabled()){if(frame)frame.push(32767,0,0);continue}
 let {x,y,z}=b.translation(),pos=[x,y,z]
 if(frame)frame.push(...pos.map(v=>Math.round(v*10)))
 const c=b.collider(0)
 w.contactPairsWith(c,o=>w.contactPair(c,o,m=>{for(let l=0;l<m.numContacts();l++){let dep=-m.contactDist(l);if(dep>peak){peak=dep;fault={id:j,t,contact:names[o.handle]||'sphere',pos}}}}))
 let pass=detect(pos)
 if(key==='shell'&&!opts.fast){
  if(pass&&!port.some(a=>a[0]===j))port.push([j,+t.toFixed(5)])
  const v=b.linvel()
  if(Math.abs(x)<12&&Math.abs(z+46)<12&&Math.abs(y+5-(d||19+j%2)/2)<.4&&Math.hypot(v.x,v.y,v.z)<5)settled[j]++
  else settled[j]=0
  pass=settled[j]>=hz*.10
 }
 if(pass||y< -480||Math.abs(x)>450||Math.abs(z)>450){(pass?exits:lost).push([j,+t.toFixed(4)]);b.setEnabled(false)}
 }
 if(frame)frames.push(...frame)
 const done=exits.length+lost.length===balls.length&&!!frame||i===hz*limit
 if(done||i%(hz/2)===0){
 const left=balls.flatMap((b,j)=>{if(!b.isEnabled())return [];let {x,y,z}=b.translation();return [[j,x,y,z]]})
 emit({key,d,hz,mu,opts,port,exits,lost,peak,fault,left,t,done,frames:Int16Array.from(frames)})
 frames=[]
 }
 if(done)break
 }
 w.free()
}
if(typeof self!=='undefined'&&typeof document==='undefined') self.onmessage=e=>trial(e.data,x=>self.postMessage(x,[x.frames.buffer])).catch(e=>self.postMessage({error:String(e)}))
