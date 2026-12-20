// Diagnostic only. No connection to the 24 mm drawer.
import {pool} from './pool.mjs';
import fs from 'node:fs';
const team=pool(),matrix=[];
const packs=Array.from({length:16},(_,i)=>({d:18.5,n:48,mu:[.2,.35][i%2],hz:360,seed:31771+i*13}));
for(let width of [24,40,56,72,88,104]){
 const rows=await team.batch(packs.map(p=>['0000000',{...p,width}]));
 matrix.push({width,rows,clears:rows.filter(r=>r.clear).length,balls:rows.reduce((s,t)=>s+t.out,0)})
}
team.close();
console.table(matrix.map(({width,clears,balls})=>({width,clears,balls})));
fs.writeFileSync('width.json',JSON.stringify({packs,matrix},null,1));
