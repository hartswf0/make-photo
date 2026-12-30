// VEIL. Millimetres. X points down the optical axis. Plate coordinates are (-Z,Y).
// Every filled contour is used for the solid, the projection, and the stock pattern.
export const TAU=Math.PI*2;
export function circle(r,u=0,v=0,n=96){
 return Array.from({length:n},(_,i)=>[u+r*Math.cos(TAU*i/n),v+r*Math.sin(TAU*i/n)])
}
export const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const plate=(x,loops,pose,shade='#000000',finish='black')=>({x,loops,pose,shade,finish});
const slide=(x,y,dy)=>t=>[x,y+t*dy,0,0];
const fixed=()=>[0,0,0,0];
const deg=(x,a,b)=>t=>[0,0,(a+b*t)*TAU/360,x];
const tint=(x,color)=>plate(x,[circle(14)],fixed,color,'glass');
function crescent(){
 // Outer radius 7.5, inner radius 7.0 displaced 3.8 mm.
 let r=7.5,q=7,d=3.8,x=(r*r-q*q+d*d)/(2*d);
 let a=Math.acos(x/r),b=Math.acos((x-d)/q);
 const arc=(r,c,start,end)=>Array.from({length:65},(_,i)=>{let v=start+(end-start)*i/64;return [c+r*Math.cos(v)+1.4,r*Math.sin(v)]});
 return [...arc(r,0,a,TAU-a),...arc(q,d,TAU-b,b).slice(1,-1)]
}
const wave=(a)=>Array.from({length:57},(_,i)=>[i*.5-14,a+.58*Math.sin(i*.34)+.21*Math.sin(i*.81)]);
const ribbon=(a,b)=>[...wave(a),...wave(b).reverse()];
const hat=[[-9,-2.6],[-8,-1.1],[-5,-.8],[-4,3.6],[-2.4,4.6],[.5,3.8],[3.6,4.5],[5.4,-.9],[7.7,-.5],[8.9,.4],[8.5,-2.1],[4.3,-3.6],[2,-3.2],[.7,-2.6],[0,-3.5],[-6,-3.9]];
const train=[[-8,-2.5],[-8,-1],[-6,-.4],[-5.5,2.7],[-6.4,3.9],[-6.4,4.9],[-2.6,4.9],[-2.6,3.9],[-3.3,2.7],[-3.3,1],[1,1],[1,4.3],[.1,4.3],[.1,5.4],[7.6,5.4],[7.6,4.3],[6.7,4.3],[6.7,-2.5]];
const cup=[[-7,4],[5,4],[5,2.7],[8,2.7],[9,1.6],[9,-1.8],[7.7,-3.1],[4,-3.1],[3,-5.5],[-5,-5.5]];
// The three images are cut through one opaque ribbon. Small bridges retain the webs.
const shifted=(p,v)=>p.map(([a,b])=>[a,b+v]);
export function masks(i){
 switch(i){
 case 1:return [tint(14,'#47e0c4'),plate(32,[circle(7.8)],slide(0,-19,38),'#000000','bronze')];
 case 2:return [plate(29,[rect(-14,-25,28,25)],slide(0,-12,24),'#ed1610','glass'),plate(30,[rect(-14,-.38,28,.76)],slide(0,-12,24),'#000000','gold')];
 case 3:return [tint(13,'#ff951e'),...[1,-1].map((k,j)=>plate(24+2*j,[rect(-16,-15,32,30),...[-12,-6,0,6,12].map(u=>rect(u-1.35,-12,2.7,24))],t=>[k*(t-.5)*2.85,0,0,0],'#000000',j?'bronze':'black'))];
 case 4:return [tint(13,'#60bdff'),...[1,-1].map((k,j)=>plate(24+j*1.8,[[[-14,0],[0,14],[14,0],[14,29],[-14,29]].map(([u,v])=>[u,k*v])],t=>[0,k*(-14+14.5*t),0,0],'#000000','blue'))];
 case 6:return [tint(14,'#addaff'),plate(31,[circle(16),rect(-9,-3.6,18,1.85),rect(-9,1.75,7.4,1.85),rect(1.2,1.75,7.8,1.85),rect(-1,-1.15,2,2.3)],deg(0,0,240),'#000000','blue')];
 case 7:return [plate(28,[ribbon(-26,-9)],slide(0,-12,24),'#074748','glass'),plate(28,[ribbon(-9,-4)],slide(0,-12,24),'#0b8583','glass'),plate(28,[ribbon(-4,0)],slide(0,-12,24),'#31cfb4','glass'),plate(29,[ribbon(-.4,0)],slide(0,-12,24),'#000000','gold')];
 case 8:return [tint(14,'#ffb144'),...[1,-1].map((k,j)=>plate(25+j*2.4,[circle(16),...Array.from({length:6},(_,q)=>circle(3.02,6.7*Math.cos(q*TAU/6),6.7*Math.sin(q*TAU/6),48))],deg(0,0,k*15),'#000000',j?'bronze':'black'))];
 case 9:return [tint(14,'#bf91fc'),plate(28,[circle(20),crescent()],t=>[0,0,0,t*112],'#000000','purple')];
 case 10:return [tint(14,'#ffc461'),plate(27,[rect(-14,-40,28,80),shifted(hat,-25),train,circle(1.85,-3.9,-4.75,32),circle(1.85,4,-4.75,32),shifted(cup,25)],slide(0,25,-50),'#000000','bronze')];
 default:return []
 }
}
export const specs=[null,
 ['Occultation','Eclipse disc','Rise','Set','A green sun goes hollow.','A dark coin rides a clear vertical carrier through the turquoise window. Stop halfway for the ring, then carry the coin beyond the opposite rim.',0x49cdb1,.32,'38 mm slide'],
 ['Eventide','Ruby sleeve','Red','Clear','Draw the red bar.','A red sheet follows a thin opaque hem. Move the hem across the field to compare filtered and unfiltered light side by side.',0xd94231,.48,'24 mm pull'],
 ['Solstice','Opposed combs','Across','Back','Find the amber gaps.','Two racks shift slotted combs in opposite directions. Align the slots at midstroke. At either end, the teeth nearly block the gaps in the other plate.',0xee9b31,.49,'2.85 mm each'],
 ['Molting','Diamond jaws','Spread','Fold','Open the blue seam.','Two V cuts part in opposite directions. The overlapping clear region grows from a point to a diamond and then meets the round field stop.',0x438dbf,.54,'14.5 mm each'],
 ['Vesper','Signal leaves','Open','Shut','Two cuts. Hold it wide.','Pull left to close, then push right. Repeat and hold it wide for the locomotive. Drag the ribbed pad in Drive view. The stepped hinges carry two 72 mm leaves across the port.',0xd87336,1,'18 mm pull'],
 ['Oracle','Helical rotor','Turn','Reset','Find the break in the rail.','A spiral collar turns a brass-edged mask through 240°. One rail is broken. Its short witness mark lets you follow the turn beyond half a revolution.',0x6eafd3,.12,'240° turn'],
 ['Undertow','Dry tide gauge','Flood','Drain','Read the black waterline.','The piston carries a dry, stepped green filter. Three densities pass the port behind the wavy black tide mark. There is no liquid in the lamp.',0x21a490,.54,'24 mm lift'],
 ['Reliquary','Twin coronas','Veil','Wake','Keep six lights burning.','A crossed drive turns two pierced wheels against each other. Six openings narrow, then split into twelve small pools where neighboring holes overlap.',0xe29d47,.1,'15° each'],
 ['Parallax','Twin shadows','Far','Near','Separate the two moons.','Two equal sources, 13 mm apart, illuminate one crescent cutout. The carriage moves 112 mm along the axis. Near the wall the two images shrink and converge.',0xb485ed,.14,'112 mm travel'],
 ['Salt Wind','Story roll','Cup','Hat','Hat. Engine. Cup.','A ribbon feeds three cutouts past an amber window. Center the train at 25 mm. Between frames the solid band dims the field. The rollers keep the strip aligned.',0xe7ae59,0,'50 mm feed']
];
export function reading(i,t){
 const num=v=>Math.abs(v)<.049?'0':v.toFixed(1);
 const sign=v=>(v>0?'+':'')+num(v);
 return [null,()=>sign(38*t-19)+' mm',()=>num(24*t)+' mm',()=>num(5.7*Math.abs(t-.5))+' mm offset',()=>num(29*t)+' mm spread',()=>num((1-t)*18)+' mm',()=>Math.round(240*t)+'°',()=>num(24*t)+' mm',()=>num(30*t)+'° relative',()=>num(13*(260-28-112*t)/(210+28+112*t))+' mm split',()=>num(50*t)+' mm'][i]()
}
export function pathOf(loops){
 let path=new Path2D();
 for(const loop of loops){loop.forEach(([x,y],j)=>j?path.lineTo(x,y):path.moveTo(x,y));path.closePath()}
 return path
}
// For each sample on the source, project the stop and each contour onto the wall.
// A ray through transverse coordinate u reaches s + (u-s)*(260+210)/(x+210).
// Multiply the RGB transmittances along the ray and add the independent sources.
export function projector(i,shapes,n=192){
 const layer=document.createElement('canvas');
 layer.width=layer.height=n;
 const c=layer.getContext('2d',{willReadFrequently:true}),sum=new Uint16Array(n*n*4);
 const list=shapes.map(m=>({...m,path:pathOf(m.loops)})),gate=pathOf([circle(9)]);
 const src=[];
 for(const u of (i===9?[-6.5,6.5]:[0])){
  src.push([u,0]);
  for(const [r,k] of [[.8,6],[1.56,12]])for(let a=0;a<k;a++)src.push([u+r*Math.cos(TAU*a/k),r*Math.sin(TAU*a/k)])
 }
 const scale=n/56;
 function put(x,du,dv,a,u,v){
  let M=470/(210+x),z=M*scale,co=Math.cos(a)*z,si=Math.sin(a)*z;
  c.setTransform(co,-si,-si,-co,n/2+scale*(u+(du-u)*M),n/2-scale*(v+(dv-v)*M))
 }
 let last=-1,frame,reference=0;
 function expose(t,blank){
  const poses=list.map(m=>m.pose(t));
  // Accumulate full bytes before averaging. Canvas alpha blending rounds every sample.
  sum.fill(0);
  for(let [u,v] of src){
   c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,n,n);
   put(10,0,0,0,u,v);c.fillStyle='#fff';c.fill(gate);
   if(!blank)for(let j=0;j<list.length;j++){
    const m=list[j],[du,dv,a,dx]=poses[j];
    put(m.x+dx,du,dv,a,u,v);
    c.globalCompositeOperation=m.shade==='#000000'?'source-over':'multiply';
    c.fillStyle=m.shade;c.fill(m.path,'evenodd')
   }
   const bytes=c.getImageData(0,0,n,n).data;
   for(let j=0;j<sum.length;j++)sum[j]+=bytes[j]
  }
  const im=new ImageData(n,n),p=im.data;let total=0;
  for(let j=0;j<p.length;j+=4){
   total+=sum[j]+sum[j+1]+sum[j+2];
   p[j]=sum[j]/src.length;p[j+1]=sum[j+1]/src.length;p[j+2]=sum[j+2]/src.length;p[j+3]=255
  }
  return {im,total}
 }
 reference=expose(0,true).total;
 return t=>{
  if(last===t)return frame;
  let {im,total}=expose(t,false);last=t;frame={im,percent:100*total/reference};return frame
 }
}
