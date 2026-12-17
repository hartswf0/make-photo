// Physical dimensions are in metres. Acceleration, steering response, lateral
// grip and momentum transfer are independent of the passenger's timetable.
import {pull,rub} from './damage.js'
export const cars={
 checker:{name:'Checker',no:'04',blurb:'Quick turns',top:16.4,launch:7.5,brake:14.8,grip:11,lock:1.87,axle:1.59,radius:1.07,mass:1.28,roof:1.86,pitch:1},
 comet:{name:'Comet',no:'27',blurb:'Fast, loose rear',top:22.4,launch:10.2,brake:16.8,grip:7.3,lock:2.07,axle:1.21,radius:1.0,mass:.91,roof:1.58,pitch:1.29},
 line:{name:'Blue Line',no:'12',blurb:'Heavy minibus',top:14.1,launch:5.9,brake:12.6,grip:12,lock:1.60,axle:1.68,radius:1.043,mass:2.35,roof:2.37,pitch:.79},
 woody:{name:'Woody',no:'09',blurb:'All terrain',top:14,launch:6.3,brake:12.9,grip:9,lock:1.71,axle:1.64,radius:1.04,mass:1.56,roof:2.3,pitch:.89}
}
// Overpass uses the city solver, with separate tuning from the lab.
const extra=[
 ['obsidian','Obsidian','Wedge van',18,6.5,13,10,1.5,1.55,1.03,1.98,1.82,.83],
 ['night','Night Train','High-roof estate',21,8.5,15,9,1.8,1.55,.96,1.54,1.75,1.05],
 ['ochre','Ochre','Trail wagon',17,7.4,15,12,2,1.35,.95,1.13,1.94,.92],
 ['enough','Enough','Electric scooter',16,9,16,10,2.4,.68,.42,.205,1.21,1.5],
 ['lounge','Living Room','Lounge truck',12,4,10,12,1.18,2.55,1.32,7.54,3.32,.6],
 ['seat','Hot Seat','Suspension chair',13,7,15,10,2.7,.47,.58,.168,1.64,1.42],
 ['loop','Loop','Park shuttle',14,5.6,13,12,1.72,1.36,1.07,2.38,2.59,.78],
 ['feed','Feed','Social minivan',18,7.1,14,10,1.66,1.48,1.01,1.7,1.92,.89]
]
extra.forEach(([id,name,blurb,top,launch,brake,grip,lock,axle,radius,mass,roof,pitch],i)=>{cars[id]={name,blurb,no:String(51+i),top,launch,brake,grip,lock,axle,radius,mass,roof,pitch}})
export const fleet=['checker','comet','line',...extra.map(row=>row[0])]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const approach=(x,y,amount)=>x+clamp(y-x,-amount,amount)
const ease=(x,y,k,dt)=>y+(x-y)*Math.exp(-k*dt)
// A dragging wheel takes up to three tenths off the top speed.
export const limit=s=>cars[s.vehicle].top*s.pace*({yard:.71,rail:.87}[s.zone]||1)*(1-.3*(s.wear?rub(s.wear):0))
export function integrate(s,dt,keys){
 const c=s.cab,p=cars[s.vehicle],v0=c.v,speed=Math.abs(v0),turn=clamp(keys.turn||0,-1,1)
 const go=!!keys.forward,stop=!!keys.brake,slide=!!keys.hold&&!!turn&&!s.jam&&speed>3
 const top=limit(s),slow=keys.cruising?Math.min(9.7,top*.7):top
 // Bent toe steers the car on its own. It fades in from walking pace.
 const k=s.wear,drag=k?rub(k):0,tug=k?pull(k)*clamp(speed/5,0,1):0
 c.steer=ease(c.steer,turn,turn?10.8:17,dt)
 c.reverse=stop&&v0<=.08?c.reverse+dt:0
 c.braking=stop||!!keys.hold
 c.sliding=slide
 if(s.shock<1.7){
  if(s.jam||keys.hold&&!slide)c.v=approach(v0,0,dt*p.brake*1.27)
  else if(slide)c.v=approach(v0,0,dt*(go?3.5:6.4))
  else if(stop)c.v=approach(v0,c.reverse>.49?-6:0,dt*(v0>0?p.brake:p.launch*.72))
  else if(go){
   const pull=p.launch*(1-.43*clamp(v0/top,0,1)**2)*(1-.20*Math.abs(c.steer))*(1-.3*drag)
   c.v=approach(v0,slow,dt*(v0<0?p.brake:v0>slow?4.5:pull))
  }else c.v=approach(v0,0,dt*(1.17+.103*speed+2.2*drag))
 }
 if(c.v>top)c.v=approach(c.v,top,dt*5)
 // Yaw rises sharply at parking speed, then levels out. Retain lateral
 // momentum for an instant under load so a quick flick can slide the tail.
 const load=clamp(speed/14,0,1)
 const yaw=(c.steer+tug)*Math.sign(c.v)*Math.min(speed*.312,p.lock)*(1-.13*load)*(slide?1.52:1)
 const old=c.h
 c.h+=dt*(yaw+c.skid)
 if(s.zone==='city'&&!turn&&!slide&&Math.abs(c.steer)<.075&&speed>1){
  const axis=Math.round(c.h/(Math.PI*.5))*Math.PI*.5
  // The street stops holding a car whose front wheels no longer agree.
  if(Math.abs(c.h-axis)<.16)c.h=ease(c.h,axis,5.1*Math.max(0,1-5*Math.abs(tug)),dt)
 }
 const dh=c.h-old
 const traction=p.grip*(slide?.27:s.zone==='yard'?.71:s.zone==='mars'?.81:1)
 c.lateral=clamp((c.lateral-c.v*dh*(slide?.92:.55))*Math.exp(-dt*traction),-9,9)
 c.skid*=Math.exp(-dt*4.1)
 const sn=Math.sin(c.h),cs=Math.cos(c.h)
 const vx=c.v*sn+c.lateral*cs,vz=-cs*c.v+sn*c.lateral
 c.x+=vx*dt;c.z+=vz*dt
 c.roll=ease(c.roll,clamp(yaw*c.v*.0042,-.104,.104),8,dt)
 c.pitch=ease(c.pitch,clamp((c.v-v0)/dt*.0058,-.094,.063),7.6,dt)
 return {sn,cs,vx,vz,speed:Math.abs(c.v),v0,stop}
}

// The same body drives a traffic mesh and its collision box. The longitudinal
// position is integrated, so a hit car cannot snap back onto a timed rail.
export function makeTraffic(){
 const fleet=[]
 function car(north,street,sign,at,v,type,paint){
  const length=type==='bus'?2.61:2.09,lane=street*64+sign*(north?-2.85:2.85)
  const o={north,street,sign,lane,at,speed:v,target:v,base:at,model:type,paint,kind:'traffic',
    x:north?lane:at,z:north?at:lane,ext:3,hx:north?.972:length,hz:north?length:.972,
    vx:north?0:v*sign,vz:north?v*sign:0,offset:0,swerve:0,ry:0,twist:0,mass:type==='bus'?2.12:1.1,
    yaw:north?(sign>0?Math.PI:0):sign>0?-Math.PI/2:Math.PI/2,wait:0,bump:-5}
  fleet.push(o)
 }
 for(let i=-3;i<=3;i++)for(const d of [-1,1]){
  for(let k=0;k<3;k++){
   const m=(i+3)*2+(d+1)/2,at=-157+k*157
   car(false,i,d,at+((67*m+45)%133)-67,6.2+(m%4)*1.1,(k+m)%4?'sedan':'bus',m%2)
   car(true,i,d,at+((39*m+19)%123)-61,5.8+(m%5)*.96,(k+m+1)%5?'sedan':'bus',(k+m)%2)
  }
 }
 // A minibus ahead gives the first trip an overtake. Its first move is
 // tied to pulling away from the curb, so waiting at the keyboard is fine.
 const ahead=fleet.filter(o=>o.north&&!o.street&&o.sign<0)
 for(const [i,o] of ahead.entries()){
  o.at=o.z=[-141,13,177][i];o.speed=o.target=5.9
  if(i===1){o.lead=true;o.speed=0;o.model='bus';o.hz=2.61;o.mass=2.12}
 }
 return fleet
}
// Give way to a leading vehicle and reserve a short gap at crossing
// streets. Stagger this work at 10 Hz. Only the cab needs 90 Hz contacts.
function lookAhead(list){
 for(const o of list)o.clear=Infinity
 for(let i=0;i<list.length;i++){
  const a=list[i]
  for(let j=0;j<i;j++){
   const b=list[j]
   if(Math.abs(a.x-b.x)>27||Math.abs(a.z-b.z)>27)continue
   if(a.north===b.north){
    if(a.lane!==b.lane)continue
    const gap=(b.at-a.at)*a.sign
    const back=gap>0?a:b
    back.clear=Math.min(back.clear,Math.max(0,Math.abs(gap)-6.55))
   }else{
    const da=((a.north?b.z:b.x)-a.at)*a.sign
    const db=((b.north?a.z:a.x)-b.at)*b.sign
    if(da<-4.15||db<-4.15)continue
    const ta=da/Math.max(a.speed,2),tb=db/Math.max(b.speed,2)
    if(da>4&&db>4&&Math.abs(ta-tb)>1.5)continue
    const first=da<4||db>=4&&ta<=tb
    const wait=first?b:a
    wait.clear=Math.min(wait.clear,Math.max(0,(first?db:da)-4.55))
   }
  }
 }
}
export function transit(list,s,dt){
 if(!list[0])return
 if(!list[0].planAt||list[0].planAt<=s.t){
  list[0].planAt=s.t+.095;lookAhead(list)
 }
 const c=s.cab
 for(const o of list){
  const dir=o.north?'z':'x',cross=o.north?'x':'z',gap=(c[dir]-o[dir])*o.sign
  const tracking=Math.abs(o[cross]-c[cross])<2.24
  let target=Math.min(o.target,Math.sqrt(14*o.clear))
  // Yield to a cab stopped in the lane, but don't pull a car out of the
  // path when the player drives into its side or overtakes too closely.
  if(tracking&&gap>0&&gap<17){
   const approaching=(o.north?-Math.cos(c.h):Math.sin(c.h))*c.v*o.sign
   if(approaching>=-1.5)target=Math.min(target,Math.max(0,(gap-6)*.86))
  }
  if(o.lead&&!s.meters)target=0
  o.wait=Math.max(0,o.wait-dt)
  o.speed=approach(o.speed,o.wait>0?0:target,dt*(target<o.speed?10:3.2))
  o.at+=dt*o.speed*o.sign
  if(Math.abs(o.at)>235)o.at=-Math.sign(o.at)*234.98
  const give=o.yieldUntil>s.t?(o.north?-1:1)*o.sign*1.88:0
  o.swerve+=((give-o.offset)*(give?8:2.6)-o.swerve*(give?4.4:2.75))*dt
  o.offset=clamp(o.offset+dt*o.swerve,-2.55,2.55)
  o.twist+=(-o.ry*7.1-o.twist*3.45)*dt
  o.ry=clamp(o.ry+dt*o.twist,-1.07,1.07)
  o[dir]=o.at;o[cross]=o.lane+o.offset
  o['v'+dir]=o.speed*o.sign;o['v'+cross]=o.swerve
 }
}
export function shunt(o,nx,nz,depth,impulse,side){
 const along=(o.north?nz:nx)*o.sign,across=o.north?nx:nz
 o.at-=along*depth*o.sign;o.offset-=across*depth
 o.speed=clamp(o.speed-along*impulse,-7,19);o.swerve-=across*impulse
 o.twist=clamp((side+.36*across)*impulse*.69,-4,4)
 o.wait=.64+Math.min(1,impulse*.074)
}

// Only offer to brake when the current heading intersects the pickup circle.
// The player keeps the wheel. Pedals and contact cancel the approach.
export function pullIn(s,active=false){
 const c=s.cab,to=s.rider.state==='waiting'?s.pick:s.goal
 if(s.jam||!to||(!active&&c.v<1.6)||!['waiting','aboard'].includes(s.rider.state))return null
 const dx=to.x-c.x,dz=to.z-c.z,sn=Math.sin(c.h),cs=Math.cos(c.h)
 const along=sn*dx-cs*dz,side=Math.abs(cs*dx+sn*dz)
 const reach=Math.sqrt(Math.max(0,8**2-side**2)),stop=c.v**2/(2*cars[s.vehicle].brake)
 if(!active&&(side>7.45||along<stop-reach-.7||along>stop+Math.min(reach+8,c.v*1.1+3)))return null
 return {brake:along<=stop+Math.min(1.75,reach*.36)||along<0||side>7.55||c.v<1.15}
}
