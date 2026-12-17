// Totaled Recall for the street. The video reel keeps pictures. This keeps the
// state of affairs: where the cab and every other car were, thirty times a second,
// and what the cab's body looked like, for the last twelve seconds. Frozen, the
// model can be moved through time and looked at from anywhere.
import {wear,copy,paste} from './damage.js'
const T=window.THREE,SPAN=12,RATE=1/30
const fields=['x','z','h','v','lateral','steer','roll','pitch']
export function recorder(scene){
 let frames=[],last=-1,live=null
 function keep(s){
  if(s.t>=last&&s.t-last<RATE-1e-4)return
  last=s.t
  const cars=s.traffic||[],at=new Float32Array(cars.length*3),worn=new Map()
  cars.forEach((o,i)=>{at[i*3]=o.x;at[i*3+1]=o.z;at[i*3+2]=o.ry;if(o.wear)worn.set(i,copy(o.wear))})
  frames.push({t:s.t,cab:fields.map(k=>s.cab[k]),wear:copy(s.wear),id:s.vehicle,at,worn})
  while(frames[0].t<s.t-SPAN)frames.shift()
 }
 // The strongest contact still on the tape, bent metal first.
 function worst(s){
  let best=null
  for(const h of s.hits){
   if(!frames[0]||h.t<frames[0].t)continue
   if(!best||(h.e>0)>(best.e>0)||(h.e>0)===(best.e>0)&&h.j>best.j)best=h
  }
  return best
 }
 function open(s){
  live={cab:{...s.cab},wear:copy(s.wear),cars:(s.traffic||[]).map(o=>[o.x,o.z,o.ry,o.wear&&copy(o.wear)])}
  s.cab.sliding=s.cab.braking=false
 }
 function show(s,time){
  let i=frames.findIndex(f=>f.t>=time);if(i<0)i=frames.length-1
  const b=frames[i],a=frames[Math.max(0,i-1)],k=b.t>a.t?Math.min(1,Math.max(0,(time-a.t)/(b.t-a.t))):1
  fields.forEach((name,j)=>s.cab[name]=a.cab[j]+(b.cab[j]-a.cab[j])*k)
  if(a.id===s.vehicle)paste(s.wear,a.wear)
  ;(s.traffic||[]).forEach((o,j)=>{
   for(const [q,name] of [[0,'x'],[1,'z'],[2,'ry']])o[name]=a.at[j*3+q]+(b.at[j*3+q]-a.at[j*3+q])*k
   // A car bent since this frame is shown as it was then.
   if(o.wear)paste(o.wear,a.worn.get(j)||copy(wear(o.model)))
  })
  return a
 }
 function close(s){
  if(!live)return
  Object.assign(s.cab,live.cab);paste(s.wear,live.wear)
  ;(s.traffic||[]).forEach((o,j)=>{const [x,z,ry,w]=live.cars[j];o.x=x;o.z=z;o.ry=ry;if(w)paste(o.wear,w)})
  live=null
 }
 // Evidence: cyan for the cab's velocity, white for the other car, orange for the
 // contact normal on the cab. Thin lines keep the last twelve seconds of both paths.
 const marks=new T.Group();marks.visible=false;scene.add(marks)
 // A one-pixel line vanishes on a phone, so each arrow is a thin bar with a head.
 // It keeps ArrowHelper's two calls so the evidence code reads the same.
 const arrow=c=>{
  const a=new T.Group(),m=new T.MeshBasicMaterial({color:c,depthTest:false,fog:false,toneMapped:false})
  const bar=new T.Mesh(new T.BoxGeometry(.16,.16,1).translate(0,0,-.5),m),head=new T.Mesh(new T.ConeGeometry(.42,.9,4).rotateX(-Math.PI/2),m)
  bar.renderOrder=head.renderOrder=9;a.add(bar,head)
  a.setDirection=d=>{a.rotation.y=Math.atan2(-d.x,-d.z)}
  a.setLength=l=>{bar.scale.z=Math.max(.1,l-.9);head.position.z=-(l-.45)}
  marks.add(a);return a
 }
 const mine=arrow(0x26fff0),theirs=arrow(0xffffff),normal=arrow(0xff6837)
 const line=c=>{const l=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:c,fog:false,depthTest:false,transparent:true,opacity:.8}));l.frustumCulled=false;l.renderOrder=8;marks.add(l);return l}
 const path=line(0x26fff0),other=line(0xffffff)
 const spot=new T.Mesh(new T.SphereGeometry(.2,10,8),new T.MeshBasicMaterial({color:0xff5500,depthTest:false,fog:false}));spot.renderOrder=9;marks.add(spot)
 const dir=new T.Vector3()
 function trace(hit){
  const p=[],q=[]
  for(const f of frames){p.push(f.cab[0],.09,f.cab[1]);if(hit&&hit.car>=0)q.push(f.at[hit.car*3],.09,f.at[hit.car*3+1])}
  path.geometry.dispose();path.geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3))
  other.geometry.dispose();other.geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(q,3));other.visible=q.length>3
 }
 function evidence(s,hit,time){
  const c=s.cab,sn=Math.sin(c.h),cs=Math.cos(c.h),vx=sn*c.v+cs*c.lateral,vz=-cs*c.v+sn*c.lateral,sp=Math.hypot(vx,vz)
  mine.visible=sp>.4
  if(mine.visible){mine.position.set(c.x,2.25,c.z);mine.setDirection(dir.set(vx,0,vz).normalize());mine.setLength(1.2+sp*.38,.9,.5)}
  const o=hit&&hit.car>=0?s.traffic[hit.car]:null,near=hit&&Math.abs(hit.t-time)<.6
  theirs.visible=!!o
  if(o){
   // Traffic velocity is not on the tape. Difference the two frames around this time.
   let i=frames.findIndex(f=>f.t>=time);if(i<0)i=frames.length-1;if(i<1)i=1
   const a=frames[i-1],b=frames[i],dt=Math.max(1e-3,b.t-a.t),ux=(b.at[hit.car*3]-a.at[hit.car*3])/dt,uz=(b.at[hit.car*3+1]-a.at[hit.car*3+1])/dt,us=Math.hypot(ux,uz)
   theirs.visible=us>.4
   if(theirs.visible){theirs.position.set(o.x,2.25,o.z);theirs.setDirection(dir.set(ux,0,uz).normalize());theirs.setLength(1.2+us*.38,.9,.5)}
  }
  normal.visible=spot.visible=!!near
  if(near){
   const len=1.6+Math.min(4,hit.j/6000)
   spot.position.set(hit.x,.7,hit.z);normal.position.set(hit.x,.7,hit.z);normal.setDirection(dir.set(hit.nx,0,hit.nz).normalize());normal.setLength(len,.9,.5)
  }
 }
 // A staged demo starts a new tape, so scrubbing back never shows the jump.
 function clear(){frames=[];last=-1}
 return {keep,worst,open,show,close,clear,trace,evidence,marks,
  get from(){return frames[0]?.t??0},get to(){return frames[frames.length-1]?.t??0},get length(){return frames.length},
  move(next){next.add(marks);frames=[];last=-1;live=null}}
}
