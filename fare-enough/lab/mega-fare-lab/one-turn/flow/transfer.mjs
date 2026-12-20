// Counterfactual 72 mm column over a single wider shuttle. Not in the S1 MPD.
import {pool} from './pool.mjs';
import fs from 'node:fs';
const team=pool(),cases=JSON.parse(fs.readFileSync('plan.json')).cases;
const rows=await team.batch(cases.map(c=>['0000000',{...c,width:72,transfer:true}]),'meter');
team.close();fs.writeFileSync('transfer.json',JSON.stringify(rows,null,1));
for(let r of rows)console.log(r.test.seed,r.limit,r.peaks.torque,r.steps,r.good)
