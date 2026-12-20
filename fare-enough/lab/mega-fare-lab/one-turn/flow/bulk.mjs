import {pool} from './pool.mjs';
import fs from 'node:fs';
const team=pool(),matrix=[];
const packs=Array.from({length:8},(_,i)=>({d:[18,18.5,19,18.5][i%4],n:300,mu:i<4?.22:.4,hz:360,seed:63179+i*89}));
for(let width of [24,56,72,88]){
 const rows=await team.batch(packs.map(p=>['0000000',{...p,width,seconds:5}]));
 matrix.push({width,rows,clears:rows.filter(r=>r.clear).length,balls:rows.reduce((s,t)=>s+t.out,0)});
 console.log(width,rows.map(x=>x.out));
}
team.close();
fs.writeFileSync('bulk.json',JSON.stringify({packs,matrix},null,1));
