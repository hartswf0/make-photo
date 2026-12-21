// Convert library geometry once with Three's LDrawLoader. MPD subassemblies, placement,
// part references and colour codes are still evaluated from the source MPD at runtime.
import * as T from '../ldraw/modules.min.mjs';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
const pack=JSON.parse(fs.readFileSync('library.json')),cfg=fs.readFileSync('../ldraw/LDConfig.ldr','utf8');
const loader=new T.LDrawLoader().setConditionalLineMaterial(T.LDrawConditionalLineMaterial);
globalThis.ProgressEvent??=class{constructor(type,args){Object.assign(this,args)}};
await loader.preloadMaterials('data:text/plain;base64,'+Buffer.from(cfg).toString('base64'));
const pc=loader.partsCache.parseCache;
pc.fetchData=async f=>{throw Error('Unresolved dependency '+f)};
for(let [file,src] of Object.entries(pack))pc.setData(file,src);
const names=[...new Set(['Rise','Orbit','limits/input/Rise-Bench','limits/input/Wheel'].flatMap(k=>fs.readFileSync(k+'.mpd','utf8').split('\n').filter(l=>l.endsWith('.dat')).map(l=>l.split(' ').at(-1))))].concat(['u9327c01.dat','47157.dat','29125c01.dat']).sort();
const src='0 Parts\n0 !LDRAW_ORG Model\n'+names.map(n=>'1 16 0 0 0 1 0 0 0 1 0 0 0 1 '+n).join('\n')+'\n';
const atlas=await new Promise((a,b)=>loader.parse(src,a,b));
if(atlas.children.length!==names.length)throw Error('Incomplete palette');
atlas.updateMatrixWorld(true);
let bytes=[],meta={parts:{},colors:{}},size=0;
function add(arr){const start=size;size+=arr.byteLength;bytes.push(Buffer.from(arr.buffer));return [start,arr.length]}
for(let p of atlas.children){
 const n=p.name,pt=pack[n],desc=pt.split('\n')[0].slice(2).trim(),author=pt.match(/0 Author: (.+)/)?.[1];
 let out=meta.parts[n]={desc,author,faces:[],edges:[]};
 p.traverse(o=>{
  if(!o.isMesh&&(!o.isLineSegments||o.isConditionalLine||o.isConditionalLineSegments))return;
  const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
  const ms=Array.isArray(o.material)?o.material:[o.material];
  if(o.isLineSegments){
   if(!g.getAttribute('control0')&&!g.getAttribute('control1'))out.edges.push(add(new Float32Array(g.attributes.position.array)));
   return
  }
  if(g.index)throw Error('Unexpected index');
  const groups=g.groups.length?g.groups:[{start:0,count:g.attributes.position.count,materialIndex:0}];
  for(let a of groups){
   const m=ms[a.materialIndex],code=m.userData.code;if(code==null)throw Error(m.name);
   const v=g.attributes.position.array.slice(a.start*3,(a.start+a.count)*3);
   const normals=g.attributes.normal.array.slice(a.start*3,(a.start+a.count)*3);
   out.faces.push([code,add(v),add(normals)]);
  }
 });
 if(!out.faces.length)throw Error(n);
}
for(let [,code,col] of cfg.matchAll(/!COLOUR\s+\S+\s+CODE\s+(\d+)\s+VALUE\s+#(\w+)/g))meta.colors[code]='#'+col;
const buf=Buffer.concat(bytes);
fs.writeFileSync('partmap.json',JSON.stringify(meta));fs.writeFileSync('faces.bin',gzipSync(buf,{level:9}));
console.log(names.length,buf.length);
