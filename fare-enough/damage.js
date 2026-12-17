// Damage is a record the next collision has to live with. No renderer or timers here.
// The model is the lab's: eight dent anchors, four corner-crush values and five
// breakaway pieces per vehicle. The city solver reads the same record for steering
// pull and drag, so a bent corner changes the next block. Local frame: x right, z to the tail.
const {min,max,hypot,abs,sin,cos}=Math,clip=(x,a,b)=>min(b,max(a,x))
export const LIMITS={yieldJ:4200,latch:6800,shear:20500}
// Collision half-width and half-length in metres, by city model.
export const sizes={checker:[1.05,2.59],comet:[1.01,2.2],line:[1.0,2.6],woody:[1,2.4],obsidian:[1.02,2.46],night:[.93,2.4],ochre:[.92,2.12],enough:[.35,.98],lounge:[1.27,4],seat:[.58,.72],loop:[1.04,1.98],feed:[.99,2.33],sedan:[.96,2.05],bus:[.96,2.58]}
// Pieces in lab order: hood, front bumper, boot, left door, right door.
export const pieceNames=['Hood','Front bumper','Boot','Left door','Right door']
export function wear(id='checker'){
 const [W,L]=sizes[id]||sizes.checker
 return {id,W,L,cr:[0,0,0,0],dents:[],paint:null,peak:0,hits:0,
  panels:[[0,-.78*L],[0,-L],[0,.82*L],[-W,-.12*L],[W,-.12*L]].map(([x,z])=>({x,z,state:0,q:0,w:0,delay:0}))}
}
// j is the contact impulse in N·s, already scaled to the lab's 1280 kg reference
// body. Only the part above the yield line bends metal. Nothing here ever heals.
export function strike(k,x,z,j){
 const {W,L}=k,out={j,e:0,x,z,latched:[],loose:[]}
 k.hits++;k.peak=max(k.peak,j)
 const e=(j-LIMITS.yieldJ)/34000
 if(e>0){
  out.e=e
  let nearest,dist=Infinity
  for(const d of k.dents){const r=hypot(x-d[0],z-d[2]);if(r<dist){dist=r;nearest=d}}
  // Keep old anchors fixed when all eight shader slots are occupied.
  if(dist>.62&&k.dents.length<8){nearest=[x,.61,z,0];k.dents.push(nearest)}
  nearest[3]=min(.66,nearest[3]+e*.59)
  for(let i=0;i<4;i++)k.cr[i]=min(1,k.cr[i]+e*max(0,1-hypot((x-(i%2?W:-W))*.95/W,(z-(i<2?-L:L))*2.08/L)/1.94)*1.45)
 }
 for(const [i,p] of k.panels.entries()){
  const f=j*max(0,1-hypot((x-p.x)*.95/W,(z-p.z)*2.08/L)/3.55)
  if(!p.state&&f>LIMITS.latch){p.state=1;p.w=6;out.latched.push(i)}
  if(p.state===1&&f>LIMITS.shear&&!p.delay){p.delay=.05;out.loose.push(i)}
 }
 return out
}
// Unlatched pieces swing on their hinge. A piece past the shear line leaves the
// car a twentieth of a second later and becomes loose debris in world space.
// place: {x,z,h,v} of the body, with h measured like the cab heading.
export function settle(k,dt,place,long=0,lat=0){
 let left=null
 for(const [i,p] of k.panels.entries()){
  if(p.state===1){
   // Air gets under an unlatched hood above about 40 km/h.
   const lift=i?0:.011*place.v*abs(place.v)
   p.w+=dt*(.13*abs(long)+.1*abs(lat)+lift-7*p.q-2*p.w);p.q=clip(p.q+p.w*dt,0,1.38)
   if(p.delay&&(p.delay-=dt)<=0){
    const sn=sin(place.h),cs=cos(place.h),v=place.v
    Object.assign(p,{state:2,delay:0,X:place.x+cs*p.x-sn*p.z,Z:place.z+sn*p.x+cs*p.z,Y:1,A:place.h,V:5+i*.35,
     U:sn*v*.55+cs*(p.x*4+sin(i+2)*2),D:-cs*v*.55+sn*p.x*4+cos(i)*3,T:0})
    left=i
   }
  }
  if(p.state===2&&(p.V||p.Y>.12)){
   p.V-=12*dt;p.Y+=p.V*dt;p.X+=dt*p.U;p.Z+=dt*p.D;p.T+=dt
   if(p.Y<.11){p.Y=.11;p.V*=-.27;p.U*=.72;p.D*=.72;if(abs(p.V)<.5)p.V=p.U=p.D=0}
  }
 }
 return left
}
// Steering pull in units of full lock. A crushed left front corner toes that wheel
// out and the car goes left. Rear corners count for less.
export const pull=k=>(k.cr[1]-k.cr[0])*.23+(k.cr[3]-k.cr[2])*.07
export const rub=k=>max(k.cr[0],k.cr[1],k.cr[2],k.cr[3])
export const strain=k=>min(1,(k.cr[0]+k.cr[1]+k.cr[2]+k.cr[3])/2.2+k.dents.reduce((a,d)=>a+d[3],0)/4)
export const intact=k=>k.panels.filter(p=>!p.state).length
export const bill=k=>Math.round(strain(k)*40+k.panels.reduce((a,p)=>a+(p.state===2?8:p.state?3:0),0))
export function mend(k){Object.assign(k,wear(k.id))}
// The replay buffer keeps whole copies. The record is small.
export const copy=k=>({cr:k.cr.slice(),dents:k.dents.map(d=>d.slice()),paint:k.paint&&k.paint.slice(),panels:k.panels.map(p=>({...p}))})
export function paste(k,c){k.cr=c.cr.slice();k.dents=c.dents.map(d=>d.slice());k.paint=c.paint&&c.paint.slice();k.panels=c.panels.map(p=>({...p}))}
