// Small, rotating street map. Draw on a separate surface from the recording.
export function navigatorMap(canvas){
 const ink=canvas.getContext('2d'),tau=Math.PI*2
 let last=-100
 function dot(x,y,r,c){
  ink.fillStyle=c;ink.beginPath();ink.arc(x,y,r,0,tau);ink.fill()
 }
 return s=>{
  canvas.hidden=s.zone!=='city'||s.jam
  if(canvas.hidden||s.t-last<.084&&last<=s.t)return
  last=s.t
  const c=s.cab
  ink.clearRect(0,0,240,240)
  ink.save();ink.translate(120,120)
  dot(0,0,119,'#171425ed');ink.clip()
  ink.rotate(-c.h)
  const ratio=1.3
  ink.scale(ratio,ratio);ink.translate(-c.x,-c.z)
  ink.lineWidth=14.8;ink.strokeStyle='#58586b';ink.beginPath()
  for(let i=-192;i<193;i+=64){
   ink.moveTo(-265,i);ink.lineTo(265,i)
   ink.moveTo(i,-265);ink.lineTo(i,265)
  }
  ink.stroke()
  ink.strokeStyle='#302939';ink.lineWidth=2.2;ink.beginPath()
  ink.moveTo(-255,0);ink.lineTo(255,0);ink.stroke()
  ink.lineWidth=4.1;ink.lineCap='round';ink.lineJoin='round'
  ink.strokeStyle=s.rider.state==='waiting'?'#7bfed9':'#ffce39'
  ink.beginPath();ink.moveTo(c.x,c.z)
  for(const [,p] of s.guide?.legs||[])ink.lineTo(p.x,p.z)
  ink.stroke()
  for(const o of s.traffic||[]){
   if(Math.abs(o.x-c.x)>91||Math.abs(o.z-c.z)>91)continue
   ink.fillStyle='#ff8f80'
   ink.fillRect(o.x-o.hx-1,o.z-o.hz-1,2*o.hx+2,2*o.hz+2)
  }
  if(s.dest){
   const {x,z}=s.dest,dx=x-c.x,dz=z-c.z
   const t=Math.min(1,83/Math.max(.01,Math.hypot(dx,dz)))
   dot(c.x+dx*t,c.z+dz*t,6.1,ink.strokeStyle)
  }
  if(s.r.p==='t'&&!s.animal.given)dot(s.animal.x,s.animal.z,4.8,'#84f8ff')
  ink.restore()
  ink.beginPath();ink.moveTo(120,104);ink.lineTo(131,132);ink.lineTo(120,128);ink.lineTo(109,132);ink.closePath()
  ink.strokeStyle='#1a1818';ink.lineWidth=4;ink.stroke();ink.fillStyle='#fff';ink.fill()
 }
}
