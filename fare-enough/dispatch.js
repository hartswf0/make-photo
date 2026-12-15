// Three passengers from the episode studio, now reachable in one connected shift.
export const calls=[
 {rider:'Hana & Sir',cast:'selam_wire',p:'h',to:'Old cinema',goal:[5.82,-90]},
 {rider:'Solomon',cast:'tex',p:'s',to:'Night Post',goal:[58.4,82]},
 {rider:'Ruth',cast:'imani',p:'r',to:'U Street',goal:[-58.4,-36]}
]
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
 const legs=marks.slice(1).map((p,i)=>[marks[i],p])
 const target=marks.find(p=>near(c,p)>6.5)||d
 return {legs,target,meters:best}
}
export function nextCall(s,i){
 const {cab:c}=s,city=s.zone==='city'
 if(!city)return {x:s.r.origin[0],z:s.r.origin[1],name:s.r.rider}
 // Keep the first customer next to the cab. Later calls are a little farther along the block.
 if(!i)return {x:6.28,z:33,name:calls[0].rider}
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
 return {x,z,name:calls[i%3].rider}
}
