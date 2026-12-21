export function shape({slots=24,rad=19,rim=22,h=12.8,side=3}={}){
 const pockets=Array.from({length:slots},(_,i)=>[Math.round(-Math.sin(i*2*Math.PI/slots)*rad),Math.round(Math.cos(i*2*Math.PI/slots)*rad)])
 const wall=(x,y)=>Math.hypot(x,y)>=rim&&Math.hypot(x,y)<rim+2
 const rotor=(x,y)=>Math.hypot(x,y)<22.75&&(x!==0||y!==0)&&!pockets.some(([a,b])=>Math.abs(x-a)<=side/2&&Math.abs(y-b)<=side/2)
 function mesh(f){
  let o=new Set(),boxes=[]
  const key=(x,y)=>x*100+y,free=(x,y)=>f(x,y)&&!o.has(key(x,y))
  for(let y=-26;y<=26;y++)for(let x=-26;x<=26;x++)if(free(x,y)){
   let w=1,b=1;while(free(x+w,y))w++
   while(Array.from({length:w},(_,i)=>free(x+i,y+b)).every(Boolean))b++
   for(let i=0;i<w;i++)for(let j=0;j<b;j++)o.add(key(x+i,y+j))
   boxes.push([(x+(w-1)/2)*8,(y+(b-1)/2)*8,w*8,b*8])
  }
  return boxes
 }
 return {wall:mesh(wall),rotor:mesh(rotor),pockets}
}
