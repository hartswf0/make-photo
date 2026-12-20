import {machine,cases,duration} from './physics.mjs';
import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync('campaign.json'));
const runs={};
for(let [id,index,turns] of [['L285',3,10],['D6',3,10],['W8',3,10],['L285',8,5]]){
 const m=machine(data.find(q=>q.id===id).spec,cases[index]);
 let test=runs[id+' / '+cases[index].title]=[];
 for(let i=0;i<turns;i++){
  while(m.time<duration)m.step();
  const r=m.result();test.push(r);console.log(id,index,i,r.status,r.peak);
  fs.writeFileSync('endurance.json',JSON.stringify(runs,null,2));
  if(r.status!=='single')break;
  m.continueCycle()
 }
 m.free()
}
