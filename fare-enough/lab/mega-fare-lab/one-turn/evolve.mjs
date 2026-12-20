#!/usr/bin/env node
// Node 22+. Network traffic requires --live. Only structured data reaches evaluate().
import {readFile,writeFile,access} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const values = {
  kind:['shuttle','gates','wheel'], bore:[18,19,20,22,24], depth:[16,17.6,19.2,24,32,36],
  slope:[35,45,55,65], phase:[0,0.1,0.2,0.3], stir:[0,4,8]
};
const brief = `Design a motorized LEGO gumball feeder that transfers exactly one ball per phone request.
Minimize missed vends, jams and doubles. Target 16 mm nominal balls. Allow diameter variation, friction changes and near-empty loads.
Return JSON only. Values allowed for the six machine fields: ${JSON.stringify(values)}.
Bore and depth are mm. Depth means pocket height, gate spacing or wheel pocket width respectively.
Slope is degrees above horizontal. Phase is the cycle fraction before upper gate closure (ignored except for gates).
Stir is hopper paddle amplitude in mm. Never alter the evaluator or invent test results.`;
function checkSpec(s){
  return s && typeof s==='object' && !Array.isArray(s) && Object.keys(s).length===6 &&
    Object.entries(values).every(([k,a])=>Object.hasOwn(s,k)&&a.includes(s[k]));
}
const good = s=>typeof s==='string' && s.trim().length>0 && s.length<=16000;
function lockedUnit(u){
  if(typeof u==='string') u={P:u};
  if(!good(u?.P))throw Error('Each prompt requires nonempty P (max 16000 characters).');
  return {P:u.P,M:good(u.M)?u.M:'Repair the earliest failure, preserving the strongest observed design choice.'};
}
function random(seed){
  let x=seed>>>0;
  return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
}
function client(env,send=fetch){
  const {OPENAI_API_KEY:key,OPENAI_MODEL:model,OPENAI_BASE_URL:base='https://api.openai.com/v1'}=env;
  if(!model||!key)throw Error('Set OPENAI_MODEL and OPENAI_API_KEY for --live.');
  const url=new URL(base.replace(/\/+$/,'')+'/chat/completions');
  if(url.username||url.password||url.search||url.hash||!(url.protocol==='https:'||
      (url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname))))
    throw Error('Use an HTTPS API base, or HTTP on loopback. No credentials or query in the URL.');
  return async (system,input)=>{
    const response=await send(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
      body:JSON.stringify({model,messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(input)}]})});
    if(!response.ok)throw Error('Model endpoint returned HTTP '+response.status+'.');
    const content=(await response.json()).choices?.[0]?.message?.content;
    if(typeof content!=='string')throw Error('No text completion in model response.');
    try{return JSON.parse(content.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\x60{3}$/,''))}
    catch{return null}
  };
}

// This fixture exercises the same JSON contract without requiring credentials.
function fixture(seed){
  const rand=random(seed);
  return async (_,input)=>{
    if(input.action==='hypermutate')return {M:'Fixture '+input.round+' • use one failing trace to constrain bore.'};
    if(input.action==='crossover')return {P:'Fixture '+input.round+' • inherit the parent meter and test a wider throat.'};
    return Object.fromEntries(Object.entries(values).map(([k,a])=>[k,a[Math.floor(rand()*a.length)]]));
  };
}
function compare(a,b){
  return b.valid-a.valid || (b.mean??0)-(a.mean??0) || (b.worst??0)-(a.worst??0);
}
function summary(rows){
  const scores=rows.filter(r=>r.valid).map(r=>r.score);
  return {valid:scores.length,attempts:rows.length,mean:scores.length?scores.reduce((x,y)=>x+y,0)/scores.length:null,
          worst:scores.length?Math.min(...scores):null,rows};
}
function evidence(u){
  const failure=u.rows.filter(r=>r.valid).sort((a,b)=>a.score-b.score)[0];
  return {P:u.P,M:u.M,valid:u.valid,attempts:u.attempts,mean:u.mean,worst:u.worst,
    outputs:u.rows.map(r=>r.valid?{spec:r.spec,score:r.score}:'invalid JSON or fields'),
    weakestTrace:JSON.stringify(failure?.traces??[]).slice(0,4000)};
}
export async function breed({seeds,evaluate,ask,rounds=3,repeats=2,seed=42,benchmark=false,log=()=>{}}){
  if(!Array.isArray(seeds)||seeds.length<2)throw Error('Need at least two prompts.');
  const rand=random(seed), lineage=[],events=[];
  let calls=0;
  const request=(system,input)=>{calls++;return ask(brief+'\n'+system,input)};
  const run=async (P,held)=>{
    // No parent spec, previous output, rival, scores, mutator or test split in this context.
    const spec=await request('Execute P. Return only a bare object containing all six fields and nothing else.',
                             {action:'design',P});
    if(!checkSpec(spec))return {valid:false,reason:'invalid JSON or fields'};
    const {score,traces}=await evaluate({...spec},held);
    if(!Number.isFinite(score)||!Array.isArray(traces))throw Error('Invalid evaluator response.');
    return {valid:true,spec,score,traces};
  };
  async function test(units,held){
    const runs=units.map(()=>[]);
    for(let j=0;j<repeats;j++)for(let k=0;k<units.length;k++){
      const i=(k+j)%units.length;
      runs[i].push(await run(units[i].P,held));
    }
    return units.map((u,i)=>({...u,...summary(runs[i])}));
  }
  const roots=seeds.map((u,i)=>({...lockedUnit(u),id:'S'+i,parents:[]}));
  let finalists=roots, championId=null;
  if(!benchmark){
    let pool=await test(roots,false);
    lineage.push(...pool);
    for(let round=1;round<=rounds;round++){
      const a=Math.floor(rand()*pool.length), b=(a+1+Math.floor(rand()*(pool.length-1)))%pool.length;
      const [parent,donor]=[pool[a],pool[b]].sort(compare);
      const input={round,parent:evidence(parent),donor:evidence(donor)};
      const meta=await request('Evolve the mutation operator itself. Cross both M instructions using the trace evidence. Write one reusable instruction for rewriting an engineering prompt. Return {"M":"..."}.',
        {action:'hypermutate',...input});
      if(!good(meta?.M))throw Error('Invalid mutation prompt in round '+round);
      const child=await request('Execute the new mutation operator on the winning P. Inherit one useful constraint from the donor P. Resolve any conflict using the weaker trace. Write a standalone task prompt for a separate designer. Return {"P":"..."}.',
        {action:'crossover',...input,M:meta.M});
      if(!good(child?.P))throw Error('Invalid task prompt in round '+round);
      const [unit]=await test([{id:'C'+round,P:child.P,M:meta.M,parents:[parent.id,donor.id]}],false);
      lineage.push(unit);
      // Elitism: never lose the tournament winner merely because a mutation failed.
      const retained=compare(unit,donor)<=0;
      if(retained)pool[pool.indexOf(donor)]=unit;
      events.push({round,winner:parent.id,donor:donor.id,child:unit.id,retained});
      log('Round '+round+' • '+unit.id+' mean '+unit.mean+' • '+(retained?'retained':'discarded'));
    }
    const champion=[...pool].sort(compare)[0];
    championId=champion.id;
    if(!champion.valid)throw Error('No valid training outputs.');
    const bestChild=lineage.slice(roots.length).sort(compare)[0];
    finalists=[...new Set([lineage[0],champion,bestChild].filter(Boolean))].map(({id,P,M,parents})=>({id,P,M,parents}));
  }
  // Freeze before holdout, including the best child even when the baseline survives.
  const heldOut=await test(finalists,true);
  const baseline=heldOut[0];
  for(const r of heldOut)r.deltaVsBaseline=r.valid===repeats&&baseline.valid===repeats?r.mean-baseline.mean:null;
  return {seed,repeats,calls,rounds:benchmark?0:rounds,baseline:baseline.id,champion:championId,
    lineage,events,heldOut};
}

function benchmarkUnits(data){
  if(Array.isArray(data))return data;
  if(Array.isArray(data.heldOut))return data.heldOut;
  if(data.baseline&&Array.isArray(data.challengers))return [data.baseline,...data.challengers];
  throw Error('Benchmark expects a prompt array, previous report, or {baseline,challengers}.');
}
async function selfTest(){
  const fake=fixture(123), histories=[], splits=[];
  const ask=client({OPENAI_API_KEY:'unused-test-value',OPENAI_MODEL:'fixture',OPENAI_BASE_URL:'https://example.invalid/v1'},
    async (url,req)=>{
      assert.equal(url.pathname,'/v1/chat/completions');
      const {messages}=JSON.parse(req.body);
      assert.equal(messages.length,2);
      const input=JSON.parse(messages[1].content);histories.push(input);
      if(input.action==='design')assert.deepEqual(Object.keys(input),['action','P']);
      const data=await fake(messages[0].content,input);
      return Response.json({choices:[{message:{content:JSON.stringify(data)}}]});
    });
  const evaluate=async (s,h)=>{assert.ok(checkSpec(s));splits.push(h);return {score:s.bore,traces:[s.slope]}};
  const seeds=[{P:'fixed',M:'repair',spec:{kind:'ignored'}},'alternate'];
  const r=await breed({seeds,ask,evaluate,rounds:3,repeats:2});
  assert.equal(r.lineage.length,5);assert.equal(r.events.length,3);
  assert.equal(r.calls,histories.length);assert.equal(splits.indexOf(true),10);
  assert.ok(splits.slice(10).every(Boolean));assert.ok(r.heldOut.some(u=>u.id===r.champion));
  assert.equal(histories.filter(x=>x.action==='hypermutate').length,3);
  assert.equal(histories.filter(x=>x.action==='crossover').length,3);
  assert.ok(!JSON.stringify(r).includes('unused-test-value'));
  assert.ok(!checkSpec({...r.lineage[0].rows[0].spec,extra:1}));
  const bench=await breed({seeds:benchmarkUnits(r),ask,evaluate,benchmark:true});
  assert.equal(bench.calls,2*r.heldOut.length);
  const tie=await breed({seeds,ask,evaluate:async()=>({score:0,traces:[]}),rounds:1,seed:42});
  assert.equal(tie.champion,'S0');
  const invalid=await breed({seeds,ask:async()=>null,evaluate,benchmark:true});
  assert.equal(invalid.heldOut[0].valid,0);assert.equal(invalid.heldOut[1].deltaVsBaseline,null);
  console.log('PASS • simulated endpoint, synthetic scorer, crossover, hypermutation, strict outputs, train/holdout separation, benchmark');
}
async function main(){
  const {values:o}=parseArgs({options:{live:{type:'boolean'},mock:{type:'boolean'},'self-test':{type:'boolean'},
    benchmark:{type:'string'},rounds:{type:'string',default:'3'},repeats:{type:'string',default:'2'},
    seed:{type:'string',default:'42'},out:{type:'string'},help:{type:'boolean'}}});
  if(o.help||(!o.live&&!o.mock&&!o['self-test'])){
    console.log('node evolve.mjs --self-test | (--mock | --live) [--rounds 3] [--repeats 2] [--seed 42] [--benchmark file.json] [--out report.json]');return;
  }
  if([o.live,o.mock,o['self-test']].filter(Boolean).length!==1)throw Error('Choose one mode.');
  if(o['self-test'])return selfTest();
  const rounds=Number(o.rounds), repeats=Number(o.repeats),seed=Number(o.seed);
  if(![rounds,repeats,seed].every(Number.isSafeInteger)||rounds<1||repeats<2||seed<0||seed>4294967295)throw Error('Use integer rounds >=1, repeats >=2 and a uint32 seed.');
  const target=o.out??('evolution-'+(o.live?'live':'mock')+'-'+Date.now()+'.json');
  if(await access(target).then(()=>true,()=>false))throw Error('Output already exists. Choose a new --out path.');
  const ask=o.live?client(process.env):fixture(seed+7);
  const physics=await import('./physics.mjs');
  const seeds=o.benchmark?benchmarkUnits(JSON.parse(await readFile(o.benchmark,'utf8'))):physics.seeds;
  const max=o.benchmark?seeds.length*repeats:(seeds.length+rounds+3)*repeats+2*rounds;
  console.error((o.live?'LIVE MODEL':'MOCK MODEL')+' • up to '+max+' completions');
  const result=await breed({seeds,evaluate:physics.evaluate,ask,rounds,repeats,seed,benchmark:!!o.benchmark,log:console.error});
  const report={mode:o.live?'live':'mock',model:o.live?process.env.OPENAI_MODEL:'synthetic fixture',...result};
  await writeFile(target,JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
  console.table(result.heldOut.map(({id,valid,attempts,mean,worst,deltaVsBaseline})=>({id,valid,attempts,mean,worst,deltaVsBaseline})));
  console.log('Saved '+target);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  main().catch(e=>{console.error(e.message);process.exitCode=1});
