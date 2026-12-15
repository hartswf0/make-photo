// The Woody has hundreds of bolts, grille bars and strips of timber. Bake the static
// parts by material in the local coordinate frame. Hinges, tyres, actors and cargo stay live.
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const T=window.THREE
export function combine(parent){
 const batches=new Map()
 for(const child of parent.children.slice()){
  if(!child.visible||!child.isMesh||child.isSkinnedMesh||child.isInstancedMesh||child.material.transparent||child.userData.live)continue
  const g=child.geometry,fields=Object.keys(g.attributes).sort().join('-')
  const id=[child.material.uuid,fields,child.castShadow,child.receiveShadow,!!g.index].join('/')
  if(!batches.has(id))batches.set(id,[])
  batches.get(id).push(child)
 }
 for(const list of batches.values()){
  if(list.length<3)continue
  const source=list.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)})
  const mesh=mergeGeometries(source,false)
  source.forEach(g=>g.dispose())
  if(!mesh)continue
  const merged=new T.Mesh(mesh,list[0].material)
  merged.castShadow=list[0].castShadow;merged.receiveShadow=list[0].receiveShadow
  parent.remove(...list);parent.add(merged)
 }
}
