import {cases,run} from './physics.mjs';
import fs from 'node:fs';
let campaign=JSON.parse(fs.readFileSync('campaign.json'));
const find=id=>campaign.find(a=>a.id===id).spec;
let bench={baseline:{kind:'shuttle',bore:20,depth:17.6,slope:65,phase:0,stir:8},inverse:find('L285'),D6:find('D6'),W8:find('W8')};
let results={};
for(let [name,spec] of Object.entries(bench)){
 const traces=cases.map(c=>run(spec,c));
 const fresh=Array.from({length:12},(_,i)=>run(spec,{title:'Audit '+i,d:[15.7,16,16.4][i%3],mu:[.21,.38][i%2],n:8+2*i,seed:107+i*17}));
 results[name]={spec,traces,fresh};
 console.log(name,traces.map(t=>t.status),fresh.map(t=>t.status));
 fs.writeFileSync('audit.json',JSON.stringify(results));
}
