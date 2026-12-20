// A restricted language for local, inspectable mutations. Free text requires evolve.mjs.
import {allowed,unit,parse} from './physics.mjs';
export const fields=s=>Object.keys(allowed).filter(k=>k!=='kind'&&(s.kind==='gates'||k!=='phase'));
export const instruct={
 pinch:'First reduce follower intrusion. Try less depth, then a different inlet clearance.',
 double:'Isolate the first ball before moving the outlet. Reduce spacing or close earlier.',
 leak:'Keep the queue captive through loading. Check closure timing and inlet clearance.',
 blocked:'Free the outlet without admitting a follower. Increase clearance one step.',
 'no exit':'Break the arch before transfer. Change the slope or the sweep.',
 single:'Keep single discharge. Seek less contact overlap on both five-ball packings.'
};
export function breed(parent,donor,rng=Math.random,seen=new Set()){
 const a=parse(parent.P),b=parse(donor.P),pick=xs=>xs[Math.floor(rng()*xs.length)];
 const fault=parent.traces.find(t=>t.status!=='single')?.status||'single';
 const priorities={pinch:['depth','bore'],double:['depth','phase'],leak:['phase','bore'],blocked:['bore','depth'],'no exit':['slope','stir'],single:['slope','bore','stir']};
 const options=fields(a),focus=priorities[fault].filter(k=>options.includes(k));
 let operator=parent.M.match(/Strategy=(repair|cross|explore|trim)/)?.[1]||'repair';
 for(let i=0;i<250;i++){
  const s={...a};
  if(i>0&&i%4===0)operator=pick(['repair','cross','explore','trim']);
  const k=pick(operator==='repair'?focus:options),v=allowed[k];
  if(operator==='cross'||i%5===3){const key=pick(options);s[key]=b[key]}
  if(operator==='explore'||i>20){s[k]=pick(v);const t=pick(options);s[t]=pick(allowed[t])}
  else{
   const sign=operator==='trim'||(operator==='repair'&&['double','pinch'].includes(fault))?-1:pick([-1,1]);
   s[k]=v[Math.max(0,Math.min(v.length-1,v.indexOf(a[k])+sign))];
  }
  if(seen.has(JSON.stringify(s))||JSON.stringify(a)===JSON.stringify(s))continue;
  const diff=options.filter(key=>a[key]!==s[key]);
  let next=pick(['repair','cross','explore','trim']);
  const M='Strategy='+next+' '+({repair:'Repair the first failure with an adjacent value.',cross:'Transfer one donor setting before a local step.',explore:'Resample two independent settings.',trim:'Step one setting down. Check that both load cases survive.'})[next]+' '+instruct[fault];
  const reason=operator+' after '+fault+' · '+diff.map(k=>k+' '+a[k]+' → '+s[k]).join(', ');
  return {...unit(({gates:'Trap one ball between two sequential sliding stops.',shuttle:'Sweep one ball over a six-stud throw with a sloped follower edge.',wheel:'Rotate opposite square pockets by half a turn under a fixed cover.'})[s.kind]+' '+instruct[fault],M,s.kind,s.bore,s.depth,s.slope,s.phase,s.stir),reason,parent:parent.id,donor:donor.id};
 }
 throw Error('No untested neighbor. Choose another pair.');
}
