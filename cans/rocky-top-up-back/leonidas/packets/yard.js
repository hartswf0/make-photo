// Sample the same 1 m yard relief as the stand-alone cut. Blend the outer collar
// to the island before registering heights, then query only the mounted triangles.
export default function yard(T,scene,ox,oz,dy,coarse,store){
 const {sin,cos,abs}=Math,mix=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const pads=[[-10,-4,3,6],[-13,44,4,4],[-13,-43,3,4],[18,8,7,6],[-16,-32,4.5,4],[9,-99,5,5],[-30,9,18,16],[-34,-72,14,10],[35,-42,16,14],[6,-19,8,6],[0,14,11,15],[-18.5,48,4,2],[34,-108,7,6],[-16,-64,8,5],[12,-210,10,10]];
const waterY=3.05,pond=(x,z)=>Math.hypot((x-35)/11,(z+42)/8);
function base(x,z){if(z< -145)return mix(base(x,-145),145+5*sin(.1*x)*cos(.13*z),sm(145,210,-z));return Math.max(0,22-z)*.052+sm(28,-20,z)*(.58*sin(x*.09+z*.02)*cos(z*.11)+.08*sin(.6*z+x*.15))+sm(28,112,abs(x))*(11+8*sin(.09*x+.06*z)+3*cos(.17*z)) + sm(120,168,-z)*(11+6*cos(x*.12)) +sm(58,100,z)*(6+5*cos(x*.08))}
function relief(x,z){
 let y=base(x,z);
 for(let p of pads){let d=Math.max(abs(x-p[0])-p[2],abs(z-p[1])-p[3]);if(d<4)y=mix(p[0]===35?waterY+.44:base(p[0],p[1]),y,sm(0,4,d))}
 return y+2.32*sm(-106,-117,z)*sm(-124,-117,z)*(1-sm(2.5,5.2,abs(x)))+1.85*sm(-54,-65,z)*sm(-69,-65,z)*(1-sm(2.5,4.8,abs(x)))-.074*(1-sm(2.9,5.2,abs(x)))-1.28*(1-sm(.7,1.18,pond(x,z)));
}
 const rect=[ox-160,oz-280,ox+160,oz+130],key='rocky-top-leonidas.walland.terrain.v2';
 const mesh=new T.PlaneGeometry(320,410,320,410);mesh.rotateX(-Math.PI/2);mesh.translate(0,0,-75);
 const p=mesh.attributes.position,baseY=new Float32Array(p.count),colors=new Float32Array(p.count*3);
 const tint=new T.Color(),loam=new T.Color(0x8e745a);
 let delta=new Map();
 try{const mem=JSON.parse(store?.getItem(key));if(mem?.v===2)for(let [i,v] of mem.cells)
   if(Number.isInteger(i)&&i>=0&&i<p.count&&Number.isFinite(v)&&Math.abs(v)<.5)delta.set(i,v)}catch{}
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),rim=sm(0,36,Math.min(160-abs(x),205-abs(z+75)));
   baseY[i]=rim>=1?relief(x,z):mix(coarse(ox+x,oz+z)-dy,relief(x,z),rim);
   const mottling=.87+.076*sin(x*3.3+z*.95)+.052*sin(.43*z+sin(x));
   tint.setHex(0x596231).lerp(loam,1-sm(2.5,5.3,abs(x))).multiplyScalar(mottling).toArray(colors,i*3);
 }
 mesh.setAttribute('color',new T.BufferAttribute(colors,3));
 const soil=new T.Mesh(mesh,new T.MeshLambertMaterial({vertexColors:true}));soil.name='Little River • 321 × 411 terrain';soil.receiveShadow=true;scene.add(soil);
 function refresh(){
   for(let i=0;i<p.count;i++)p.setY(i,baseY[i]+(delta.get(i)||0));
   p.needsUpdate=true;mesh.computeVertexNormals();mesh.computeBoundingSphere();
 }
 refresh();
 function ground(x,z){
   if(x< -160||x>160||z< -280||z>130)return coarse(ox+x,oz+z)-dy;
   let i=Math.min(319,Math.floor(x+160)),j=Math.min(409,Math.floor(z+280)),k=i+j*321;
   const u=x+160-i,v=z+280-j;
   return u+v<1?(1-u-v)*p.getY(k)+u*p.getY(k+1)+v*p.getY(k+321):
          (u+v-1)*p.getY(k+322)+(1-v)*p.getY(k+1)+(1-u)*p.getY(k+321);
 }
 function grade(){
   if(delta.size)delta.clear();
   else for(let z=-35;z<=-29;z++)for(let x of [-1,1])delta.set(x+160+(z+280)*321,-.12);
   refresh();
   try{store?.setItem(key,JSON.stringify({v:2,cells:[...delta]}))}catch{}
   return delta.size;
 }
 return {ground,rect,grade,hasRuts:()=>!!delta.size,at:(x,z)=>ground(x-ox,z-oz)+dy};
}

