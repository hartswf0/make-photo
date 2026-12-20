// Selection is separate from release. Missing tests cannot pass.
export function assess(rows,plan,mount,validation){
 const full=rows.length===plan.cases.length&&plan.cases.every(c=>rows.some(r=>Object.keys(c).every(k=>r.test[k]===c[k])));
 const checks=rows.map(r=>{
  const feed=r.steps.length===plan.cycles&&r.steps.every(s=>s.out===1&&s.staged===1)&&r.leaks===0&&r.escape===0;
  const overlap=r.limit===null&&r.overlap<=plan.overlapMaxMm;
  const torque=Number.isFinite(r.peaks.torque?.v)&&r.peaks.torque.v<=plan.torqueBudget;
  return {feed,overlap,torque,pass:feed&&overlap&&torque}
 });
 const checksPassed=checks.filter(c=>c.pass).length;
 const feed=full&&checksPassed===rows.length;
 const support=mount.gate==='PASS'&&mount.checks.pad_contact&&mount.checks.positive_motor_retention==='PRESENT'&&mount.checks.external_crank_bearing==='PRESENT';
 const transfer=!!validation?.rows.length&&validation.rows.every(r=>r.out>=3);
 return {checks,checksPassed,full,feed,support,transfer,eligible:feed&&support&&transfer,hardware:'UNVERIFIED'}
}
