// Coordinates in millimetres, Y up. All trial geometry is shared by the physics and the viewer.
export const keys=['shell','auger','disc','rotor','merge','drums'],pi=Math.PI,tau=2*pi
const {sin,cos,hypot,log}=Math
export const X=a=>[sin(a/2),0,0,cos(a/2)],Y=a=>[0,sin(a/2),0,cos(a/2)],Z=a=>[0,0,sin(a/2),cos(a/2)]
export const ident=X(0),tilt=X(-pi/4)
export function mul([x,y,z,w],[a,b,c,d]){return [w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c]}
export function rot(v,q){return mul(mul(q,[...v,0]),[-q[0],-q[1],-q[2],q[3]]).slice(0,3)}
export const plus=(v,w)=>v.map((x,i)=>x+w[i])
export function pose(g,t){
 let p=g.p.slice(),q=g.q,u=g.move?.(t)||{}
 if(u.y)p[1]+=u.y
 if(u.out)p=plus(p,rot([0,0,u.out],q))
 if(u.zrot)q=mul(q,Z(u.zrot))
 if(u.xrot)q=mul(q,X(u.xrot))
 return [p,q]
}
export const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>sat(x)**2*(3-2*sat(x))
export function turn(t,start,period,len){let a=Math.max(0,(t-start)/period);return Math.floor(a)+ease(a%1*period/len)}
export const defaults={W:1.19,D:48,T:77}
export function path(u,x=0,y=0,{W,D,T}=defaults){let r=D*W**u,a=tau*u;return [(r+x)*sin(a),83+T*(W**u-1)/log(W)+y,48-D+(r+x)*cos(a)]}
export function funnel(opt=defaults){
 const points=[],faces=[],map=[[0,1,6],[0,6,7],[1,2,3],[1,3,4],[1,4,5],[1,5,6]]
 // Open U, 23 mm clear, 3 mm floor, 2.5 mm walls
 const outline=[[-14,-3],[14,-3],[14,25],[11.5,25],[11.5,0],[-11.5,0],[-11.5,25],[-14,25]]
 for(let i=0;i<=256;i++){
  for(let [x,y] of outline)points.push(path(.039+i/256*(2.12-.039),x,y,opt))
  if(i<256)for(let j=0;j<8;j++){let a=8*i+j,b=8*i+(j+1)%8;faces.push([a,b,b+8],[a,b+8,a+8])}
 }
 for(let [a,b,c] of map)faces.push([c,b,a],[2048+a,2048+b,2048+c])
 return {points,faces:faces.map(f=>f.reverse())}
}
export function design(key,opt={}){
 const P=[],G=[],B=[]
 function add(id,p=[0,0,0],q=ident,move=null){G.push({id,p,q,move});return id}
 add('stand')
 const box=(g,m,p,s,q=ident)=>P.push({g,m,p,s,q})
 const cyl=(g,m,p,r,h,q=ident)=>P.push({g,m,p,r,h,q})
 function sweep(g,m,rows){
 let idx=[],n=rows[0].length,l=rows.length
 for(let i=0;i<l-1;i++)for(let j=0;j<n;j++){let a=i*n+j,b=i*n+(j+1)%n;idx.push(a,b,b+n,a,b+n,a+n)}
 for(let j=2;j<n;j++){let k=(l-1)*n;idx.push(0,j,j-1,k,k+j-1,k+j)}
 P.push({g,m,v:rows.flat(2),idx})
 }
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 function ring(g,m,r,w,z,h){sweep(g,m,seq(80,t=>[[r,z],[r+w,z],[r+w,z+h],[r,z+h]].map(([u,v])=>[u*cos(t*tau),u*sin(t*tau),v])))}
 function band(g,m,n,r,w,z,h,b){for(let j=0;j<n;j++){let a=tau*j/n;box(g,m,[r*cos(a),r*sin(a),z],[w,b,h],Z(a))}}
 const push=(v,q=ident)=>B.push(rot(v,q))
 const plate=(g,R,x,y,half,h,z,m='bed')=>{
  const rect=(a,b,c,e)=>box(g,m,[(a+b)/2,(c+e)/2,z-h/2],[b-a,e-c,h])
  rect(-R,x-half,-R,R);rect(x+half,R,-R,R);rect(x-half,x+half,-R,y-half);if(y+half<R)rect(x-half,x+half,y+half,R)
 }
 let detect,limit=37,focus,span
 if(key==='shell'){
 const opts={...defaults,...opt},{W,D,T}=opts
 function section(m,x0,x1,y0,y1){sweep('stand',m,seq(256,t=>[[x0,y0],[x0,y1],[x1,y1],[x1,y0]].map(([x,y])=>path(.039+t*(2.12-.039),x,y,opts))))}
 section('bed',-14,14,-3,0);section('clear',-14,-11.5,0,24);section('clear',11.5,14,0,24)
 section('edge',-14,-11.5,24,25);section('edge',11.5,14,24,25)
 for(let i=0;i<30;i++){let u=log(1+(29+i*21.25)*log(W)/D/tau)/log(W);push(path(u,0,11.7,opts))}
 let period=opt.fast?1:3
 const pulse=(t,a,b)=>ease((t-a)/.065)-ease((t-b)/.065)
 for(let j=0;j<2;j++){
  let u=(j?36:16)/D/tau,p=path(u,0,0,opts),f=add(j?'lock':'release',p,Y(u*tau),t=>({y:j?-5*pulse(t%period,.055,.75):19*pulse(t%period,.15,.62)}))
  box(f,'pin',[0,j?30:14,0],[2,12,22])
 }
 for(let k of [-1,1])box('stand','clear',[0,45.5,48+k*13],[24,75,2])
 box('stand','clear',[-13,58.5,48],[2,101,28])
 box('stand','clear',[13,43.5,48],[2,71,24])
 let bed=add('back',[0,0,0],tilt)
 plate(bed,64,0,43,15,3,0)
 if(opt.old)ring(bed,'clear',60,3,0,40)
 else band(bed,'clear',64,61.5,3,20,40,6.21)
 ring(bed,'edge',60,3,40,1.5)
 let wheel=add('wheel',[0,0,0],tilt,t=>({zrot:turn(t,.65,period,opt.fast?.32:2.25)*tau/10}))
 cyl(wheel,'hub',[0,0,7.5],33.5,14,X(pi/2));band(wheel,'gold',10,46,26,7.5,14,3.6)
 detect=p=>{let [x,y,z]=rot(p,X(pi/4));return z< -14&&y>19&&Math.abs(x)<20}
 if(!opt.fast){
  limit=108
  box('stand','gold',[0,-6.5,-46],[38,3,36])
  for(let k of [-1,1]){
   box('stand','clear',[k*18,3,-46],[2,16,36])
   box('stand','clear',[0,3,-46+k*17],[34,16,2])
  }
 }
 focus=[0,88,0];span=447
 }
 if(key==='auger'){
 const a=.32,q=Z(a),bed=add('incline',[0,0,0],q)
 const screw=add('screw',[0,0,0],q,t=>({xrot:-tau*Math.max(0,t-.3)*.83}))
 cyl(screw,'hub',[0,0,0],7,232,Z(pi/2))
 for(let j=0;j<192;j++){
 let a=tau*(j+.5)/24;box(screw,'gold',[-112+(j+.5)*28/24,9.45*cos(a),9.45*sin(a)],[2.6,5,3.5],mul(X(a),Y(.43)))
 }
 for(let k of [-1,1]){
 box(bed,'clear',[0,0,k*14],[226,43,3])
 box(bed,'bed',[0,54,k*14],[222,64,3])
 }
 box(bed,'pin',[108,62,0],[8,59,24]);box(bed,'clear',[-114,28,0],[3,104,49])
 box(bed,'edge',[0,-15,0],[230,4,31])
 for(let i=0;i<30;i++)push([-97+i%10*21,33+Math.floor(i/10)*21,0],q)
 detect=p=>{let [x,y,z]=rot(p,Z(-a));return x>115&&y<0&&Math.abs(z)<32}
 focus=[0,31,0];span=328;limit=32
 }
 if(key==='disc'||key==='rotor'){
 const spiral=key==='rotor',q=X(-pi/2),bed=add('base',[0,0,0],q),R=spiral?86:82
 plate(bed,R+3,0,spiral?0:65,spiral?14:15,3,0)
 band(bed,'clear',64,R+1.5,3,36.5,73,(R+3)*.1);ring(bed,'edge',R,3,73,2)
 const spin=add('spin',[0,0,0],q,t=>({zrot:spiral?-.87*t:turn(t,.5,.56,.36)*tau/12}))
 if(spiral){
 for(let i=0;i<60;i++){
 let r=18+29*(i+.5)/60,a=-tau*.82*(i+.5)/60;box(spin,'gold',[r*cos(a),r*sin(a),7],[4,r*.087+.2,12],Z(a+.15))
 }
 const tabs=add('tabs',[0,0,0],q,t=>({zrot:.49*t}))
 band(tabs,'hub',48,81.5,5,15,28,11)
 for(let i=0;i<12;i++){let a=tau*i/12;box(tabs,'pin',[74*cos(a),74*sin(a),12],[9,4,21],Z(a-.24))}
 }else{
 cyl(spin,'hub',[0,0,8],52,15,X(pi/2));band(spin,'gold',72,79.25,2.5,8,15,7.1)
 for(let i=0;i<12;i++){let a=(i+.5)*tau/12;box(spin,'gold',[65*cos(a),65*sin(a),8],[27,8,15],Z(a))}
 for(let j=0;j<40;j++){let u=(j+.5)/40,a=.12+u*1.81,r=79-38*sin(pi*u)**1.5;box(bed,'pin',[(r+81)/2*cos(a),(r+81)/2*sin(a),38],[81-r,3.7,31],Z(a))}
 }
 for(let i=0;i<30;i++){let a=i%14*tau/14,r=i<14?52:i<22?29:49;if(i>=14)a=i%8*tau/8
 if(spiral)push([r*cos(a),r*sin(a),i<22?36:58],q)
 else push([(i%5-2)*21,-50+(Math.floor(i/5)%3)*21,30+Math.floor(i/15)*21],q)}
 detect=([x,y,z])=>y< -13&&Math.abs(x)<20&&Math.abs(z+(spiral?0:65))<21
 focus=[0,17,0];span=240;limit=spiral?16:26
 }
 if(key==='merge'){
 const bed=add('panel',[0,0,0],X(-.32)),L=112
 box(bed,'bed',[0,0,-2],[237,370,4])
 box(bed,'glass',[0,0,24],[237,370,2])
 function rail(x,y,A,C,m='hub'){box(bed,m,[(x+A)/2,(y+C)/2,11],[3,hypot(A-x,C-y)+1.5,22],Z(Math.atan2(x-A,C-y)))}
 for(let i=0;i<=8;i++)rail(-L+i*28,185,-L+i*28,90,i%2?'gold':'hub')
 if(!opt.passive)for(let i=0;i<8;i++){
 const gate=add('stop'+i,rot([-98+28*i,90,11],X(-.32)),X(-.32),t=>({out:-25*ease((t-.14-.64*i)/.07)}))
 box(gate,'pin',[0,0,0],[22,3,22])
 }
 let y=90
 for(let j=0;j<3;j++){
  let n=4/2**j,h=[48,74,120][j],w=L/n
  for(let i=0;i<n;i++){
   let x=(2*i+1)*w-L
   for(let k of [-1,1]){
    const v=y-h+(k===1?18:0)
    rail(x+k*w,y,x+k*(k===1?17:13),v)
    rail(x+k*(k===1?17:13),v,x+k*13,y-h-8)
   }
   rail(x,y,x-.6,y-3,'pin');rail(x-.6,y-3,x+.3,y-5,'pin')
  }
  for(let i=1;i<n;i++)rail(2*w*i-L-13,y-h-8,2*w*i-L+13,y-h-8)
  y-=h+8
 }
 for(let i=0;i<30;i++)push([-98+i%8*28,102+Math.floor(i/8)*21+(i%2)*4,11],X(-.32))
 detect=p=>{let [x,y]=rot(p,X(.32));return y< -186&&Math.abs(x)<15}
 focus=[0,0,0];span=422;limit=7
 }
 if(key==='drums'){
 let q=X(-.68)
 for(let j=0;j<2;j++){
 let o=rot([0,0,-45*j],q)
 const bed=add('plate'+j,o,q),wheel=add('rim'+j,o,q,t=>({zrot:(j?-1:1)*turn(t,.55,.72,.59)*tau/14}))
 plate(bed,104,(j?-1:1)*38,76,16,3,0,j?'bed':'glass')
 band(wheel,'hub',72,96.5,5,21,40,8.7);ring(wheel,'edge',99,2,35,6)
 for(let i=0;i<14;i++){let a=(i+.5)*tau/14;box(wheel,'gold',[81*cos(a),81*sin(a),8],[26,4,14],Z(a))}
 for(let n=0;n<48;n++){let a=-.65+4.42*n/47;box(bed,'edge',[66*cos(a),66*sin(a),20],[2,6.5,39],Z(a))}
 if(!j)cyl(bed,'clear',[0,0,43],103,2,X(pi/2))
 for(let i=0;i<4;i++){let a=(i+.5)*tau/4;cyl(bed,'pin',[111*cos(a),111*sin(a),18],11.8,30,X(pi/2))}
 }
 for(let i=0;i<30;i++){let y=-31.5+Math.floor(i/4)%4*21,x=(i%4-1.5)*21;push([x,y,10.3+Math.floor(i/16)*21],q)}
 detect=p=>{let [x,y,z]=rot(p,X(.68));return z< -58&&Math.abs(x+38)<21&&y>52}
 focus=[0,-12,-20];span=307;limit=36
 }
 return {P,B,G,limit,focus,span,detect}
}
