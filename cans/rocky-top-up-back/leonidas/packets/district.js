// JSON packet roles mirror the Atlas source layout. Geometry is decoded once per type.
// Convert Y-down LDraw coordinates and winding in the part and in each transform.
export default function district(T,parent,G,place,[types,map,bounds,paths,ipl]){
 const mat=new T.MeshPhongMaterial({shininess:26,specular:0x252525}),cache=new Map();
 const M=new T.Matrix4(),flip=new T.Matrix4().makeScale(1,-1,1),color=new T.Color();
 function geometry(id){
   if(cache.has(id))return cache.get(id);
   const [p,n,i]=types.parts[id],g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
   const ix=i?i.slice():Array.from({length:p.length/3},(_,k)=>k);
   for(let j=0;j<ix.length;j+=3)[ix[j],ix[j+1]]=[ix[j+1],ix[j]];
   g.setIndex(ix);g.applyMatrix4(flip);g.computeBoundingBox();cache.set(id,g);return g;
 }
 const builds=[];
 for(const [id,x,z,yaw] of ipl.instances){
   const model=types.models[id],root=new T.Group(),perType=new Map(),box=new T.Box3(),bb=new T.Box3();
   root.name='LDraw • '+id;root.userData.source=model.source;root.userData.parts=model.instances.length;
   for(const row of model.instances){if(!perType.has(row[0]))perType.set(row[0],[]);perType.get(row[0]).push(row)}
   for(const [part,rows] of perType){
     const batch=new T.InstancedMesh(geometry(part),mat,rows.length);batch.name=part+'.dat';
     rows.forEach(([,rgb,x,y,z,a,b,c,d,e,f,g,h,i],k)=>{
       M.set(a,b,c,x,d,e,f,y,g,h,i,z,0,0,0,1).premultiply(flip).multiply(flip);
       box.union(bb.copy(batch.geometry.boundingBox).applyMatrix4(M));batch.setMatrixAt(k,M);batch.setColorAt(k,color.setHex(rgb));
     });
     batch.castShadow=batch.receiveShadow=true;root.add(batch);
   }
   root.scale.setScalar(model.metresPerLDU);root.rotation.y=yaw;
   // Box3.setFromObject ignores individual instance matrices in r128.
   root.position.set(x,G(x,z)-box.min.y*model.metresPerLDU,z);
   parent.add(root);builds.push(root);
 }
 const landmarks=Object.fromEntries(Object.entries(map.landmarks).map(([id,p])=>[id,place(...p)]));
 const lamps=map.lamps.map(([x,z,h,color,r,i])=>({...place(x,z,h),color,r,i}));
 const blockers=Object.values(bounds.blockers).map(poly=>poly.map(([x,z])=>{const p=place(x,z);return [p.x,p.z]}));
 const nodes=Object.fromEntries(Object.entries(paths.nodes).map(([id,p])=>[id,{...place(...p),id,to:[]}]));
 for(const [a,b] of paths.links){nodes[a].to.push(b);nodes[b].to.push(a)}
 function route(from,to){
   if(!nodes[from]||!nodes[to])return [];
   const open=[[from]],seen=new Set([from]);
   while(open.length){
     const p=open.shift(),id=p[p.length-1];
     if(id===to)return p.map(k=>nodes[k]);
     for(const next of nodes[id].to)if(!seen.has(next)){open.push([...p,next]);seen.add(next)}
   }
   return [];
 }
 return {landmarks,lamps,blockers,nodes,route,builds,radius:map.detailRadius,bounds};
}

