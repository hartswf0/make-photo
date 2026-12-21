import {keys,design,funnel,pose,defaults} from './model.mjs'
function check(b,msg){if(!b)throw Error(msg)}
for(let key of keys){
 const {P,G,B}=design(key)
 check(B.length===30&&B.flat().every(Number.isFinite),'fill '+key)
 check(P.every(p=>G.some(g=>g.id===p.g)),'orphan '+key)
 for(let k=0;k<121;k++)for(let g of G){
 const [p,q]=pose(g,k/10)
 check(Math.abs(Math.hypot(...q)-1)<1e-9&&p.every(Number.isFinite),'pose '+g.id)
 }
}
for(let W of [1.04,defaults.W,1.35])for(let D of [38,48,58])for(let T of [40,77,96]){
 let {points,faces}=funnel({W,D,T}),edges=new Set(),volume=0
 for(let f of faces){
 for(let i=0;i<3;i++){
 const s=f[i]+','+f[(i+1)%3]
 check(!edges.has(s),'duplicate directed edge')
 edges.add(s)
 }
 const [[a,b,c],[d,e,g],[h,i,j]]=f.map(i=>points[i])
 volume+=(a*(e*j-g*i)+b*(g*h-d*j)+c*(d*i-e*h))/6
 }
 for(let s of edges)check(edges.has(s.split(',').reverse().join(',')),'open edge')
 check(volume>0&&points.length-edges.size/2+faces.length===2,'volume or topology')
}
const g=design('shell').G.find(a=>a.id==='wheel')
check(Math.abs(g.move(3).zrot-Math.PI/5)<1e-10,'index')
console.log('Six digital rigs, 27 funnel checks, one 36 degree index')