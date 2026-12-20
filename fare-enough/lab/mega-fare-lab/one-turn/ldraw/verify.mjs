import * as T from './modules.min.mjs';
import fs from 'node:fs';
const pack=JSON.parse(fs.readFileSync('library.json'));
for(let k of ['S1','G','D6','R']){
 const loader=new T.LDrawLoader().setConditionalLineMaterial(T.LDrawConditionalLineMaterial);
 globalThis.ProgressEvent??=class{constructor(type,args){Object.assign(this,args)}};
 await loader.preloadMaterials('data:text/plain;base64,'+fs.readFileSync('LDConfig.ldr').toString('base64'));
 let doc=fs.readFileSync(k+'.mpd','utf8');let parsed=loader.partsCache.parseCache;
 parsed.fetchData=async f=>{throw Error('Unknown dependency '+f)};
 for(let [file,source] of Object.entries(pack))parsed.setData(file,source);
 let model=await new Promise((res,rej)=>loader.parse(doc,res,rej));
 let count=0,mesh=0,tri=0;
 for(let group of model.children){
  if(!group.isGroup)throw Error(group.name);
  let children=group.children.filter(o=>o.isGroup);
  for(let p of children){
   let n=0;p.traverse(o=>{if(o.isMesh){mesh++;n++;tri+=o.geometry.attributes.position.count/3;}});
   if(!n)throw Error(p.name);
   count++;
  }
 }
 console.log(k,count,mesh,tri,model.children.map(o=>o.name));if(count!==doc.split('\n').filter(l=>l.endsWith('.dat')).length)throw Error('missing parts')
}
