// ---------------------------------------------------------------- 94zz water and forks: what is said and what is heard
const _le0 = lineEvents; lineEvents = function (G, e) { const s = G.sim.s, F = G.fol, K = e.k, R = G.rig; // what the strip says about it, and what it sounds like
  if (K === 'wipe' && e.why === 'SINK') { const P = G.sled.position; G.wake.splash(P.x, G.wake.y0 || P.y, P.z, s.svx * 0.4, s.svz * 0.4, 2.2); F.sweep(900, 120, 0.7, 1.0, 0.6); }
  _le0(G, e);
  if (K === 'wipe' && e.why === 'SINK') return; if (K === 'bigland') { const W = G.world, t = GU.uTime.value, P = G.puffs; R.kick(1.0, 6); G.hs = 0.05; F.hit('sled', 1.3, 0.7); F.hit('dunk', 1, 0.6, 0, 0, 0.3); F.sweep(900, 120, 0.5, 0.9, 0.7); for (let i = 0; i < 70; i++) { const a = Math.random() * TAU, r = Math.random(); P.add(t, s.sx + Math.cos(a) * 0.6, s.sy + 0.05, s.sz + Math.sin(a) * 0.6, s.svx * 0.35 + Math.cos(a) * (2 + 6 * r), 0.8 + 3.2 * Math.random(), s.svz * 0.35 + Math.sin(a) * (2 + 6 * r), 1.1, i % 3 ? 0.35 + 0.35 * r : 0.05, i % 3 ? 5 : 1, 0.7, Math.random()); } try { navigator.vibrate && navigator.vibrate([60, 20, 60]); } catch (_) {} return; }
  if (K === 'skim') { G.str('SKIM', 0); R.kick(0.12, 3); F.hit('flop', 0.8, 1.3, 0, 0, 0.3); }
  else if (K === 'carve') { G.str('CARVE', e.pts); F.sweep(900, 3600, 0.38, 0.35 + 0.09 * Math.min(5, e.n), 0.8); R.kick(0.06, 1.2); try { navigator.vibrate && navigator.vibrate(16); } catch (_) {} }
  else if (K === 'skimmed') { G.str(e.far ? 'RODE IT OUT' : 'SKIMMED ' + Math.round(e.m), e.pts); G.bank9(); F.hit('sled', 1, 1); F.sweep(3000, 500, 0.3, 0.6, 0.8); R.kick(0.25, 3); }
  else if (K === 'fork') { if (G.sty.man) { G.sty.man.fk = (G.sty.man.fk || 0) + 1; G.sty.save(); } if (e.r !== 1) return; G.str('HIGH LINE', 0); F.bark(1); R.kick(0.05, 2); } };
const S9fk = S => { const s = S.s, F = S.sec.fk, i = F ? fkAt(S.sec, s.s + 42, 0, -FK.len + 42) : -1; return i >= 0 && !s.rc[i]; }; // the first time only
