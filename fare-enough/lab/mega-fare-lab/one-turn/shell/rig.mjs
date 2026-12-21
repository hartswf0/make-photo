import * as T from '../ldraw/modules.min.mjs'
import {tilt,tau,pose,X,Z,rot,turn,path,defaults,ease,sat} from './model.mjs'
export const colors={hub:0x144854,bed:0xb2cbd0,edge:0x14918e,metal:0x57757c,clear:0x8ac9d1,glass:0x8ac9d1,gold:0xffb520,pin:0xf85832,motor:0x2571c4,ink:0x182c39,white:0xf5f7f3,teal:0x15ad99}
export const mats={}
export function solid(k){
 const alpha=k==='clear'?.13:k==='glass'?.065:1
 return mats[k]??=new T.MeshStandardMaterial({color:colors[k]??k,side:T.DoubleSide,roughness:k==='metal'?.42:.29,metalness:k==='metal'?.38:.045,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1})
}
function geom(v,idx){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();return g
}
function prism(n,square=false){
 let v=[],idx=[]
 for(let j=0;j<n;j++){
  let a=tau*(j+.5)/n,b=tau*(j+1.5)/n,r=square?Math.SQRT1_2:1
  let x=r*Math.cos(a),z=r*Math.sin(a),u=r*Math.cos(b),w=r*Math.sin(b)
  let p=v.length/3
  v.push(x,-.5,z,x,.5,z,u,.5,w,u,-.5,w,0,-.5,0,x,-.5,z,u,-.5,w,0,.5,0,u,.5,w,x,.5,z)
  for(let k of [0,1,2,0,2,3,4,5,6,7,8,9])idx.push(k+p)
 }
 return geom(v,idx)
}
const cube=prism(4,true),tube=prism(64),globe=new T.SphereGeometry(1,28,18)
function block(g,k,p,s){let a=new T.Mesh(cube,solid(k));a.position.set(...p);a.scale.set(...s);g.add(a);return a}
let lib=null,cache={}
export async function loadParts(){
 const [map,res]=await Promise.all([fetch('../powered/partmap.json').then(x=>x.json()),fetch('../powered/faces.bin')])
 const buf=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 lib={map,buf}
}
function fixture(model,root){
 const frame=new T.Group();frame.quaternion.fromArray(tilt);root.add(frame)
 const groups=[]
 function axis(x,ratio,phase=0){
  const group=new T.Group();frame.add(group);group.position.x=x;groups.push({group,ratio,phase});return group
 }
 const A=axis(-48,25),B=axis(-24,-5,Math.PI/8),C=axis(0,1)
 function part(parent,name,color,x,y,z,ax=false){
  const source=lib.map.parts[name+'.dat']
  let ge=cache[name]
  if(!ge){
   ge=new T.BufferGeometry()
   for(let [k,i] of [['position',1],['normal',2]])ge.setAttribute(k,new T.Float32BufferAttribute(source.faces.flatMap(s=>[...new Float32Array(lib.buf,...s[i])]),3))
   cache[name]=ge
  }
  let mesh=new T.Mesh(ge,solid(color));mesh.name=name+'.dat';mesh.scale.set(-.4,-.4,-.4);mesh.position.set(x,y,z)
  if(ax)mesh.rotation.y=-Math.PI/2
  parent.add(mesh)
 }
 if(lib){
 part(frame,'u9327c01','motor',-48,10.4,-76)
 part(A,'47157','pin',0,0,-68)
 for(let s of [-1,1])part(frame,'2780','ink',-48+s*8,0,-68,true)
 for(let z of [-64,-32]){
  part(frame,'3701','hub',-48,4,z)
  part(frame,'3700','hub',-24,4,z)
  part(frame,'3700','hub',0,4,z)
 }
 part(A,'3706','ink',0,0,-52,true)
 part(B,'32073','ink',0,0,-48,true)
 part(C,'3737','ink',0,0,-29,true)
 part(A,'3647','gold',0,0,-53)
 part(B,'3649','white',0,0,-53)
 part(B,'3647','gold',0,0,-43)
 part(C,'3649','teal',0,0,-43)
 }else{
 block(frame,'motor',[-48,0,-92],[24,24,48])
 for(let [g,z,r] of [[A,-53,4],[B,-53,20],[B,-43,4],[C,-43,20]]){
 let a=new T.Mesh(tube,solid('gold'));a.rotation.x=Math.PI/2;a.scale.set(r,8,r);a.position.z=z;g.add(a)
 }
 }
 for(let [g,r] of [[A,4],[B,20],[C,20]])block(g,'pin',[r*.8,0,g===C?-38.7:-48.7],[r*.27,1.25,.5])
 for(let z of [-64,-32]){
  block(frame,'metal',[-20,-8,z],[88,4.8,8])
  block(frame,'metal',[-20,7.6,z],[88,4,8])
 }
 for(let x of [-62,22])block(frame,'metal',[x,-8,-35],[4,5,64])
 block(frame,'ink',[-48,-14,-92],[26,4,48])
 block(frame,'ink',[-48,-13.2,-70],[26,5.6,8])
 for(let x of [-62,-34])block(frame,'metal',[x,-6,-94],[3.8,19,40])
 block(root,'hub',[0,-110,0],[202,10,174])
 for(let x of [-88,88]){
  block(root,'metal',[x,-56,0],[9,98,15])
  block(root,'metal',[Math.sign(x)*73,-7,0],[34,9,12])
  block(root,'teal',[x,-101,0],[14,8,34])
 }
 for(let s of [-1,1]){
  let a=s>0?.25:.75
  for(let u of [a,a+1]){
   let [x,y]=path(u),r=Math.abs(x),h=y-5.5
   block(root,'metal',[s*(91+r+5)/2,h,0],[91-r-5,5,9])
   if(u>1)block(root,'metal',[s*91,(h-105)/2,0],[6,h+105,7])
  }
 }
 block(root,'metal',[0,-10,-46],[40,5,38])
 for(let s of [-1,1])block(root,'metal',[s*19,-57.5,-63],[4,95,4])
 const cam=model.G.find(g=>g.id==='wheel')
 return t=>{let angle=cam.move(t).zrot;for(let a of groups)a.group.rotation.z=angle*a.ratio+a.phase}
}
export function build(model,key,d,em,preview=false){
 let root=new T.Group(),groups={},own=[]
 for(let g of model.G){let a=new T.Group();groups[g.id]=a;a.name=g.id;root.add(a)}
 for(let a of model.P){
 let o,g=groups[a.g]
 if(a.s)o=block(g,a.m,a.p,a.s)
 else{
 let ge=a.v?geom(a.v,a.idx):tube
 if(a.v)own.push(ge)
 o=new T.Mesh(ge,solid(a.m))
 if(!a.v){o.position.set(...a.p);o.scale.set(a.r,a.h,a.r)}
 g.add(o)
 }
 if(a.q)o.quaternion.fromArray(a.q)
 o.name=a.g+' / '+a.m
 }
 let act=key==='shell'&&!preview?fixture(model,root):null
 let balls=em.map(([name,c],i)=>{let a=new T.Mesh(globe,solid(c));a.scale.setScalar((d||19+i%2)/2);a.name=(i+1)+' '+name;root.add(a);return a})
 function frame(ts,positions){
 for(let g of model.G){
 const a=groups[g.id],[p,q]=pose(g,ts);a.position.set(...p);a.quaternion.fromArray(q)
 }
 act?.(ts)
 balls.forEach((a,j)=>{a.visible=!preview&&!!positions[j];if(a.visible)a.position.set(...positions[j])})
 }
 return {root,frame,dispose:()=>own.forEach(x=>x.dispose())}
}
// Illustrative path only. The contact worker supplies all test positions and event counts.
export function sketch(i,t,d){
 let u=t-3*i,a=.65,diam=d||19+i%2
 if(u<.22){
 let n=i-Math.min(i,Math.max(0,Math.floor(t/3)+(ease((t%3-.75)/.55))))
 let s=27+n*20.65-15*ease((u-.15)/.07)
 return path(Math.log(1+s*Math.log(1.19)/48/tau)/Math.log(1.19),0,diam/2+.4)
 }
 if(u<.57){let f=sat((u-.22)/.35);return [12*(1-ease(f*2)),96-123*f*f,48-6*f*f]}
 if(u>15.2)return null
 const theta=-Math.PI/2+turn(u,a,3,2.25)*tau/10
 let p=rot([47*Math.cos(theta),47*Math.sin(theta),diam/2],tilt)
 if(u>14.24){let b=ease((u-14.24)/.19);p=p.map((x,i)=>x*(1-b)+[0,diam/2-5,-46][i]*b)}
 return p
}
