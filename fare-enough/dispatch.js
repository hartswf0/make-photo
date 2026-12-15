// Any of the eight fares can start the shift. The following calls stay on
// this grid, regardless of which Make Photo game the passenger came from.
export const calls=[
 {rider:'Hana & Sir',cast:'selam_wire',p:'h',to:'Old cinema',goal:[5.82,-90],task:'Honk twice for Sir',from:'Episode Studio'},
 {rider:'Dani',cast:'tess',p:'a',to:'Dulles',goal:[122.3,-108],task:'Pass a moving car',from:'First Drive'},
 {rider:'Etta',cast:'etta',p:'e',to:'Silver trailer',goal:[-69.65,-96],task:'Keep both cans',from:'Up Back'},
 {rider:'Lee',cast:'dawit',p:'l',to:'Howard Theatre',goal:[-122.45,28],task:'Play 4 notes',from:'First Drive'},
 {rider:'Makeda',cast:'makeda',p:'m',to:'Yellow post',goal:[-58.45,89],task:'No horns or radio',from:'Sealed Line'},
 {rider:'Solomon',cast:'tex',p:'s',to:'Night Post',goal:[58.4,82],task:'Ride without a bump',from:'Episode Studio'},
 {rider:'Tex Lexington',cast:'tex',p:'t',to:'Windmill',goal:[69.6,-37],task:'Give the donkey water',from:'Ethiopia on Mars'},
 {rider:'Ruth',cast:'imani',p:'r',to:'U Street',goal:[-58.4,-36],task:'Switch on the radio',from:'Episode Studio'}
]
export const tripIndex=id=>Math.max(0,calls.findIndex(a=>a.p===id))
const grid=x=>64*Math.round(x/64)
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function corners(p){
 const x=grid(p.x),z=grid(p.z),opts=[]
 if(Math.abs(x-p.x)<8)for(const i of [Math.floor(p.z/64),Math.ceil(p.z/64)])opts.push({x,z:i*64})
 if(Math.abs(z-p.z)<8)for(const i of [Math.floor(p.x/64),Math.ceil(p.x/64)])opts.push({x:i*64,z})
 return opts
}
export function routeTo(c,d){
 const ax=grid(c.x),az=grid(c.z),bx=grid(d.x),bz=grid(d.z)
 const aligned=(ax===bx&&Math.max(Math.abs(c.x-ax),Math.abs(d.x-bx))<8)||(az===bz&&Math.max(Math.abs(c.z-az),Math.abs(d.z-bz))<8)
 let best=near(c,d),marks=[c,d]
 if(!aligned&&best>12){
  let cost=Infinity
  for(const a of corners(c))for(const b of corners(d)){
   for(const via of [{x:a.x,z:b.z},{x:b.x,z:a.z}]){
    const path=[c,a,via,b,d].filter((p,i,pts)=>!i||near(p,pts[i-1])>.001)
    let len=0
    for(let i=1;i<path.length;i++)len+=near(path[i-1],path[i])
    const w=path.find(p=>near(p,c)>4)||d, heading=Math.atan2(w.x-c.x,c.z-w.z)
    const score=len+6*(1-Math.cos(heading-c.h))
    if(score<cost){marks=path;cost=score;best=len}
   }
  }
 }
 // Run the trail down a traffic lane, clear of the viaduct columns.
 if(marks.length>2){
  marks=marks.map((p,i)=>{
   if(!i||i===marks.length-1)return p
   const prev=marks[i-1],next=marks[i+1]
   const x=Math.abs(next.z-p.z)>9?p.x+Math.sign(p.z-next.z)*2.7:
     Math.abs(p.z-prev.z)>9?p.x+Math.sign(prev.z-p.z)*2.7:p.x
   const z=Math.abs(next.x-p.x)>9?p.z+Math.sign(next.x-p.x)*2.7:
     Math.abs(p.x-prev.x)>9?p.z+Math.sign(p.x-prev.x)*2.7:p.z
   return {x,z}
  })
 }else if(Math.abs(c.z)<7&&Math.abs(d.z)<7&&Math.abs(d.x-c.x)>17){
  const dir=Math.sign(d.x-c.x)
  marks=[c,{x:c.x+dir*6,z:2.7*dir},{x:d.x-dir*6,z:2.7*dir},d]
 }
 const legs=marks.slice(1).map((p,i)=>[marks[i],p])
 const target=marks.find(p=>near(c,p)>6.5)||d
 return {legs,target,meters:best}
}
export function nextCall(s,i){
 const {cab:c}=s,city=s.zone==='city'
 if(!city)return {x:s.r.origin[0],z:s.r.origin[1],name:s.r.rider}
 // Keep the first customer next to the cab. Later calls are a little farther along the block.
 if(!s.dispatched)return {x:6.28,z:33,name:s.r.rider}
 let x=grid(c.x),z=grid(c.z),side=Math.sign(c.x-x)||1
 if(Math.abs(c.x-x)<7.2){
  z=c.z+(Math.cos(c.h)>0?-18:18)
  if(Math.abs(z-grid(z))<10)z=grid(z)+(Math.cos(c.h)>0?-14:14)
  if(Math.abs(z)>183)z=Math.sign(z)*155
  x+=side*6.15
 }else{
  z+=6.15*(Math.sign(c.z-z)||1)
  x=c.x+(Math.sin(c.h)<0?-18:18)
  if(Math.abs(x-grid(x))<10)x=grid(x)+(Math.sin(c.h)<0?-14:14)
  if(Math.abs(x)>183)x=Math.sign(x)*155
 }
 return {x,z,name:s.r.rider}
}

// Announce a turn early enough to lift off at full speed. Ignore a bend
// behind the cab and the tiny jog from the curb into the driving lane.
export function turnHint(c,guide){
 if(!guide?.legs?.length)return ''
 const sn=Math.sin(c.h),cs=Math.cos(c.h)
 for(const [a,b] of guide.legs){
  const dx=b.x-c.x,dz=b.z-c.z
  if(Math.hypot(dx,dz)<5)continue
  if(dx*sn-dz*cs<-Math.hypot(dx,dz)*.63)return 'Turn around'
  break
 }
 for(const [a,b] of guide.legs){
  const dx=a.x-c.x,dz=a.z-c.z,d=dx*sn-dz*cs,x=b.x-a.x,z=b.z-a.z
  if(Math.abs(dx*cs+dz*sn)>7||d<-2||d>Math.max(31,2.57*c.v)||Math.hypot(x,z)<9)continue
  const side=x*cs+z*sn
  if(Math.abs(side)<.79*Math.hypot(x,z))continue
  return (side>0?'Right':'Left')+(d<Math.max(6,c.v*.58)?' now':' '+Math.round(d)+' m')
 }
 return ''
}
