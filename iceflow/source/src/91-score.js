// ---------------------------------------------------------------- 91 the score: what is written in the ice, beat by beat
// Every phrase is a line across the sheet. Across is pitch, along is time, so the line you ride is the tune you hear.
const ROLLS = [], BEADS = [], HOOPS = [], SPIRES = [], SIGNS = [];
function writeScore() {
  const A = (b0, b1, f) => { for (let i = Math.round(b0 * 2); i < b1 * 2; i++) { const b = i / 2, r = f(b - b0, (b - b0) / (b1 - b0)); if (r) BEADS.push({ b, q: r[0], qo: r[2] === undefined ? r[0] : r[2], h: r[1] || 0 }); } };
  const S = (b, per) => Math.sin(b / per * TAU), arc = (t, H) => 4 * H * t * (1 - t);
  const jump = (b0, n, q0, q1, H, o = {}) => { A(b0, b0 + n + 0.5, (b, _) => { const t = Math.min(1, b / n); return [lerp(q0, q1, smooth(0, 1, t)), arc(t, H)]; }); KICKS.push({ b: b0, n, H, gap: !!o.gap }); if (o.gap) GAPS.push({ b0: b0 + 0.28, b1: b0 + n - 0.45 }); if (o.hoop !== 0) HOOPS.push({ b: b0 + n * (o.at || 0.5), q: lerp(q0, q1, smooth(0, 1, o.at || 0.5)), h: arc(o.at || 0.5, H), r: o.r || 2.9, big: o.big || 0 }); };
  const roll = (b0, b1, d) => { A(b0, b1, (b, t) => [d * W * smooth(0, 1, t), 0, d * 15 * Math.sin(t * TAU)]); ROLLS.push([b0, b1]); }; // all the way round when the barrel has closed, up one wall and then the other when it has not
  // 1 dawn: wide easy arcs, one little jump, then the first break in the river. an arc is about two seconds, the length of a breath
  A(3, 19, b => [7.5 * S(b, 8)]); A(19.5, 23.5, b => [2.5 * S(b, 4)]); jump(24, 3, 0, 0, 4.6); A(28, 37, b => [9 * S(b, 9)]); jump(38, 3, 0, 2, 4.8, { gap: 1 });
  // 2 the pipe: higher and higher, then all the way round
  A(42, 51, b => [lerp(2, 0, b / 9) + 10 * S(b, 9)]); A(51, 63, b => [14 * S(b, 12)]); roll(64, 74, 1); roll(75, 84, -1);
  // 3 the spires: thread them
  A(86, 96, b => [-9 * S(b, 10)]); jump(97, 3, 0, 0, 5.0); A(101, 112, b => [10 * S(b, 7.34)]);
  // 4 the loop
  A(113, 131, b => [-5.5 * S(b, 9)]); A(132, 146, b => [-8 * S(b, 7)]);
  // 5 the breaks: three in a row, then the long one
  jump(148, 3, 0, -4, 4.8, { gap: 1 }); jump(152, 3, -4, 4, 4.8, { gap: 1 }); jump(156, 3, 4, 0, 4.8, { gap: 1 }); A(160, 167, b => [8 * S(b, 7)]); jump(168, 5, 0, 0, 11.5, { gap: 1, r: 4.2, big: 1 });
  // 6 the whale: big slow swings
  A(174, 198, b => [13.5 * S(b, 12)]); jump(200, 3, 0, 0, 5.0); A(204, 215, b => [10 * S(b, 11)]);
  // 7 the river rolls over
  roll(216, 226, 1); A(227, 231, b => [3 * S(b, 4)]); roll(232, 242, 1);
  // 8 home: a hoop on every bar
  A(243, 249, b => [5 * S(b, 6)]); jump(250, 3, 0, -4, 4.8); jump(254, 3, -4, 4, 4.8); jump(258, 3, 4, -4, 4.8); jump(262, 3, -4, 0, 4.8, { gap: 1 }); A(266, 275, b => [10.5 * S(b, 9)]); jump(276, 5, 0, 0, 12, { gap: 1, r: 4.2, big: 1 }); A(282, 288, b => [3.5 * S(b, 6)]);
  BEADS.sort((a, b) => a.b - b.b); BEADS.forEach((d, i) => { d.i = i; d.s = d.b * LB; d.st = 0; d.qq = d.q; }); for (const h of HOOPS) { h.s = h.b * LB; h.t = -9; h.st = 0; } for (const k of KICKS) { k.s = k.b * LB; k.L = k.n * LB; } for (const g of GAPS) { g.s0 = g.b0 * LB; g.s1 = g.b1 * LB; }
  // the line as a curve, for the glow in the ice and for the dogs to follow
  for (let i = 0; i < NP; i++) { const b = i / NP * BEATS; let j = 0; while (j < BEADS.length && BEADS[j].b <= b) j++; const a = BEADS[mod(j - 1, BEADS.length)], c = BEADS[j % BEADS.length]; const gapb = mod(c.b - a.b, BEATS), t = gapb ? mod(b - a.b, BEATS) / gapb : 0; const e = gapb > 0.6 ? smooth(0, 1, t) : t, q = lerp(a.q, c.q, e); PL.set([q, lerp(a.h, c.h, t), gapb > 0.6 ? Math.max(0, 1 - Math.sin(Math.PI * t) * 1.2) : 1, lerp(a.qo, c.qo, e)], i * 4); }
  // spires stand where the line is not
  const r = mulberry(21), put = (b0, b1, n, rmin) => { let tries = 0, k = 0; while (k < n && tries++ < 900) { const b = lerp(b0, b1, r()), q = (r() * 2 - 1) * 17, s = b * LB, o = pathAt(s); if (Math.abs(q - o.ql) < rmin || o.gap > -5 || KICKS.some(j => s > j.s - 8 && s < j.s + j.L + 10)) continue; if (SPIRES.some(p => Math.abs(p.s - s) < 7 && Math.abs(p.q - q) < 5)) continue; SPIRES.push({ s, q, r: 0.7 + 0.7 * r(), H: 3.5 + 5 * r(), a: r() * TAU, st: 0 }); k++; } };
  put(83, 113, 44, 4.6); put(28, 39, 5, 7); put(160, 167, 6, 5.5); put(204, 215, 12, 5.5); put(265, 275, 12, 5);
  SPIRES.sort((a, b) => a.s - b.s);
}
