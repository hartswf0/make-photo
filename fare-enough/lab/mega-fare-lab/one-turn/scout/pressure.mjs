// Orthographic view along z. All depths shown. Each frame comes from a saved Rapier step.
export function paint(el,films,t){
 const g=el.getContext('2d')
 g.setTransform(el.width/900,0,0,el.height/526,0,0)
 g.fillStyle='#071b2c';g.fillRect(0,0,900,526)
 const line=(pts,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let [x,y] of pts)g.lineTo(x,y);g.stroke()}
 const label=(text,x,y,size,c='#eff9ff')=>{g.textAlign='center';g.font='bold '+size+'px system-ui,sans-serif';g.fillStyle=c;g.fillText(text,x,y)}
 label('300 balls   /   72 mm outlet   /   '+(t<45?'Closed':'Open'),450,37,24,'#95dbe8')
 for(let [col,f] of films.entries()){
  let mid=150+col*300,arr=f.frames[Math.min(f.frames.length-1,Math.floor(t))]
  if(col)line([[mid-150,62],[mid-150,504]],'#264058',1)
  label(f.span?f.span+' mm roof':'No roof',mid,83,24)
  g.save();g.translate(mid,437);g.scale(1.3,-1.3)
  g.beginPath();g.rect(-110,0,220,254);g.clip()
  const spheres=[]
  for(let i=0;i<arr.length;i+=4)spheres.push(arr.slice(i,i+4))
  for(let [id,x,y,z] of spheres.sort((a,b)=>a[3]-b[3])){
   x/=10;y/=10
   const hue=[2,40,183,213,338,153][id%6],L=47+z/42
   let bg=g.createRadialGradient(x-3,y+4,.6,x,y,9.25)
   bg.addColorStop(0,'hsl('+hue+' 90% '+(L+32)+'%)');bg.addColorStop(.48,'hsl('+hue+' 90% '+L+'%)');bg.addColorStop(1,'hsl('+hue+' 85% '+(L*.56)+'%)')
   g.fillStyle=bg;g.beginPath();g.arc(x,y,9.25,0,Math.PI*2);g.fill()
  }
  for(let k of [-1,1]){
   let pts=[[36*k,28.8],[36*k,86.4]]
   for(let i=0;i<4;i++)pts.push([k*(36+i*8),88+i*9.6],[k*(44+i*8),96+i*9.6])
   pts.push([k*68,250]);line(pts,'#9bc1d3',3)
  }
  if(f.span){
   const h=f.y+f.rise,R=f.span/2,H=h+R*Math.tan(40*Math.PI/180)
   let pts=[[-R,h],[0,H],[R,h]]
   line(pts,'#071b2c',8);line(pts,'#ffdd51',4)
  }
  if(t<45)line([[-36,25.6],[36,25.6]],'#fe705b',6.4)
  g.restore()
  const left=arr.length/4
  label(left+' left',mid,481,31,t<45?'#eff9ff':left?'#ffba5b':'#51e2bc')
 }
}
export async function setup(){
 const films=await Promise.all([0,48,80].map(x=>fetch('roof'+x+'.json').then(r=>r.json())))
 const el=document.getElementById('pressure'),slider=document.getElementById('moment'),play=document.getElementById('film')
 let t=0,running=true,last=0,dirty=true
 function start(on){running=on;play.textContent=on?'Pause':'Play'}
 play.onclick=()=>{if(!running&&t>92)t=0;start(!running)}
 slider.oninput=()=>{start(false);t=+slider.value;dirty=true}
 function step(now){
  let dt=Math.min(90,now-last);last=now
  if(!document.getElementById('tests').hidden&&(running||dirty)){
   if(running)t=(t+dt*.015)%125
   slider.value=Math.min(92,t);paint(el,films,t);dirty=false
  }
  requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
}
