// ---------------------------------------------------------------- 41 the dog: bones, volumes, coat, booties, harness, fur
// Bind space: +X nose, +Y up, +Z the dog's right. Metres. Withers 0.60, body length 0.655 (12:11).
const DB = {}; const DOG_BONES = [];
(function () {
  const b = (name, parent, x, y, z) => { DB[name] = DOG_BONES.length; DOG_BONES.push({ name, parent: parent ? DB[parent] : -1, p: [x, y, z] }); };
  b('body', null, -0.02, 0.47, 0); b('pelvis', 'body', -0.13, 0.515, 0); b('chest', 'body', 0.0, 0.505, 0);
  b('neck1', 'chest', 0.195, 0.53, 0); b('neck2', 'neck1', 0.285, 0.615, 0); b('head', 'neck2', 0.375, 0.715, 0); b('jaw', 'head', 0.432, 0.70, 0);
  b('tail1', 'pelvis', -0.335, 0.535, 0); b('tail2', 'tail1', -0.415, 0.555, 0); b('tail3', 'tail2', -0.495, 0.57, 0); b('tail4', 'tail3', -0.575, 0.59, 0); b('tail5', 'tail4', -0.65, 0.615, 0);
  for (const s of ['L', 'R']) {
    const z = s === 'L' ? -1 : 1;
    b('ear1' + s, 'head', 0.402, 0.768, 0.052 * z); b('ear2' + s, 'ear1' + s, 0.398, 0.728, 0.079 * z);
    b('scap' + s, 'chest', 0.125, 0.565, 0.055 * z); b('hum' + s, 'scap' + s, 0.245, 0.43, 0.078 * z); b('rad' + s, 'hum' + s, 0.142, 0.318, 0.08 * z); b('met' + s, 'rad' + s, 0.155, 0.118, 0.076 * z); b('paw' + s, 'met' + s, 0.168, 0.036, 0.076 * z);
    b('fem' + s, 'pelvis', -0.26, 0.475, 0.062 * z); b('tib' + s, 'fem' + s, -0.185, 0.305, 0.082 * z); b('hok' + s, 'tib' + s, -0.345, 0.155, 0.076 * z); b('hpw' + s, 'hok' + s, -0.33, 0.038, 0.076 * z);
  }
})();
const EYE = [0.4905, 0.7520, 0.0345], NOSE = [0.583, 0.713, 0];

function dogPrims() {
  const B = DB, T = [], back = [-1, -0.22, 0.05], dn = [-0.55, -0.9, 0];
  // trunk (group 0)
  const t = (a, b, r1, r2, bone, o) => T.push(rcone(a, b, r1, r2, Object.assign({ g: 0, bone, k: 0.07, tau: 0.035, fur: 0.028, comb: back, shade: 0.42 }, o)));
  t([0.155, 0.445, 0], [0.02, 0.44, 0], 0.122, 0.124, B.chest, { sz: 0.80 });
  t([0.02, 0.445, 0], [-0.09, 0.468, 0], 0.120, 0.098, B.chest, { sz: 0.84 });
  t([-0.06, 0.475, 0], [-0.18, 0.492, 0], 0.092, 0.084, B.body, { sz: 0.92, tau: 0.06 });
  t([-0.17, 0.495, 0], [-0.285, 0.492, 0], 0.088, 0.083, B.pelvis, { sz: 0.95, tau: 0.05 });
  t([0.13, 0.545, 0], [0.0, 0.535, 0], 0.050, 0.046, B.chest, { fur: 0.026, shade: 0.30 });
  t([0.0, 0.535, 0], [-0.26, 0.54, 0], 0.044, 0.044, B.body, { tau: 0.09, fur: 0.026, shade: 0.28 });
  t([0.235, 0.435, 0], [0.12, 0.35, 0], 0.070, 0.055, B.chest, { fur: 0.060, comb: [-0.35, -1, 0], shade: 0.80 }); // forechest and sternum
  t([0.08, 0.335, 0], [-0.10, 0.385, 0], 0.040, 0.034, B.chest, { fur: 0.055, comb: [-0.8, -0.9, 0], shade: 0.88 }); // keel, longer belly fringe
  t([0.10, 0.515, 0.055], [0.205, 0.44, 0.062], 0.058, 0.058, B.scapR, { tau: 0.045, shade: 0.45 }); t([0.10, 0.515, -0.055], [0.205, 0.44, -0.062], 0.058, 0.058, B.scapL, { tau: 0.045, shade: 0.45 });
  t([-0.245, 0.475, 0.045], [-0.205, 0.40, 0.066], 0.076, 0.062, B.femR, { tau: 0.045, shade: 0.45 }); t([-0.245, 0.475, -0.045], [-0.205, 0.40, -0.066], 0.076, 0.062, B.femL, { tau: 0.045, shade: 0.45 });
  // neck: deep at the base, ruff all round
  t([0.165, 0.505, 0], [0.265, 0.592, 0], 0.092, 0.074, B.neck1, { sz: 0.86, tau: 0.045, fur: 0.042, comb: [-0.9, -0.75, 0.1], shade: 0.50 });
  t([0.262, 0.588, 0], [0.368, 0.705, 0], 0.074, 0.060, B.neck2, { sz: 0.86, tau: 0.035, fur: 0.036, comb: [-0.8, -0.8, 0.1], shade: 0.48 });
  t([0.255, 0.50, 0], [0.335, 0.63, 0], 0.056, 0.044, B.neck1, { fur: 0.060, comb: [-0.35, -1, 0], shade: 0.82 }); // throat ruff
  // tail: slim dock, plume carried by long under-fur
  const tl = (a, b, r1, r2, bone, f) => T.push(rcone(a, b, r1, r2, { g: 5, bone, k: 0.008, tau: 0.03, fur: f, comb: [-0.8, -0.75, 0], shade: 0.55 }));
  tl([-0.325, 0.53, 0], [-0.415, 0.553, 0], 0.028, 0.022, B.tail1, 0.075); tl([-0.415, 0.553, 0], [-0.495, 0.568, 0], 0.021, 0.018, B.tail2, 0.125); tl([-0.495, 0.568, 0], [-0.575, 0.588, 0], 0.018, 0.015, B.tail3, 0.150); tl([-0.575, 0.588, 0], [-0.65, 0.612, 0], 0.015, 0.012, B.tail4, 0.100); tl([-0.65, 0.612, 0], [-0.705, 0.638, 0], 0.012, 0.008, B.tail5, 0.070);
  for (const [s, z, gf, gh] of [['L', -1, 1, 3], ['R', 1, 2, 4]]) {
    const f = (a, b, r1, r2, bone, o) => T.push(rcone([a[0], a[1], a[2] * z], [b[0], b[1], b[2] * z], r1, r2, Object.assign({ g: gf, bone: B[bone + s], k: 0.022, tau: 0.018, fur: 0.010, comb: [-0.25, -1, 0], shade: 0.60 }, o)));
    const h = (a, b, r1, r2, bone, o) => T.push(rcone([a[0], a[1], a[2] * z], [b[0], b[1], b[2] * z], r1, r2, Object.assign({ g: gh, bone: B[bone + s], k: 0.026, tau: 0.018, fur: 0.010, comb: [-0.3, -1, 0], shade: 0.60 }, o)));
    f([0.225, 0.435, 0.072], [0.150, 0.330, 0.078], 0.056, 0.042, 'hum', { fur: 0.022, sz: 0.85 }); f([0.142, 0.322, 0.080], [0.152, 0.215, 0.078], 0.040, 0.031, 'rad', { fur: 0.015 }); f([0.152, 0.215, 0.078], [0.155, 0.120, 0.076], 0.031, 0.026, 'rad', { fur: 0.012 });
    f([0.128, 0.315, 0.080], [0.138, 0.18, 0.077], 0.016, 0.010, 'rad', { fur: 0.034, comb: [-0.8, -0.8, 0], shade: 0.86 }); // elbow feathering
    f([0.155, 0.118, 0.076], [0.165, 0.042, 0.076], 0.0265, 0.0265, 'met', { fur: 0.007 }); f([0.160, 0.030, 0.076], [0.192, 0.026, 0.076], 0.034, 0.031, 'paw', { fur: 0.002, sy: 0.88 });
    h([-0.245, 0.445, 0.062], [-0.190, 0.320, 0.080], 0.078, 0.046, 'fem', { fur: 0.022, sz: 0.80, shade: 0.5 }); h([-0.300, 0.44, 0.052], [-0.275, 0.315, 0.074], 0.044, 0.030, 'fem', { fur: 0.068, comb: [-0.75, -0.9, 0], shade: 0.86 }); // breeches
    h([-0.192, 0.312, 0.080], [-0.275, 0.218, 0.078], 0.050, 0.033, 'tib', { fur: 0.022, sz: 0.85 }); h([-0.275, 0.218, 0.078], [-0.342, 0.158, 0.076], 0.032, 0.025, 'tib', { fur: 0.012 }); h([-0.290, 0.265, 0.076], [-0.345, 0.185, 0.076], 0.017, 0.010, 'tib', { fur: 0.034, comb: [-0.7, -0.8, 0], shade: 0.86 });
    h([-0.350, 0.158, 0.076], [-0.336, 0.045, 0.076], 0.0250, 0.0258, 'hok', { fur: 0.008 }); h([-0.332, 0.030, 0.076], [-0.300, 0.026, 0.076], 0.033, 0.030, 'hpw', { fur: 0.002, sy: 0.88 });
  }
  return T;
}
function headPrims() {
  const B = DB, T = [], h = (a, b, r1, r2, o) => T.push(rcone(a, b, r1, r2, Object.assign({ g: 0, bone: B.head, k: 0.028, tau: 0.02, fur: 0.008, comb: [-1, -0.12, 0.25], shade: 0.50 }, o)));
  h([0.400, 0.738, 0], [0.440, 0.745, 0], 0.060, 0.050, { sz: 1.12, fur: 0.010 }); // broad, flat-topped skull
  h([0.368, 0.726, 0], [0.352, 0.700, 0], 0.050, 0.055, { fur: 0.030 }); // occiput into neck
  h([0.350, 0.695, 0], [0.315, 0.650, 0], 0.056, 0.060, { fur: 0.036, bone: B.neck2, comb: [-0.8, -0.8, 0.1] });
  for (const z of [-1, 1]) {
    h([0.450, 0.771, 0.022 * z], [0.474, 0.7725, 0.027 * z], 0.0245, 0.0150, { k: 0.022, fur: 0.006 }); // frontal boss and brow, a furrow between them
    h([0.405, 0.722, 0.044 * z], [0.458, 0.716, 0.035 * z], 0.030, 0.0215, { k: 0.022, fur: 0.018, comb: [-1, -0.5, 0.2], shade: 0.60 }); // cheekbone
    h([0.395, 0.690, 0.034 * z], [0.440, 0.690, 0.028 * z], 0.030, 0.022, { fur: 0.030, comb: [-0.9, -0.8, 0.2], shade: 0.72 }); // jowl and side whiskers
    h([0.494, 0.703, 0.0175 * z], [0.557, 0.6955, 0.0150 * z], 0.0262, 0.0228, { k: 0.016, fur: 0.0045, shade: 0.74 }); // flews
  }
  h([0.470, 0.722, 0], [0.522, 0.7150, 0], 0.0395, 0.0345, { k: 0.018, fur: 0.005, shade: 0.62 }); h([0.522, 0.7150, 0], [0.560, 0.7095, 0], 0.0345, 0.0285, { k: 0.018, fur: 0.004, shade: 0.68 }); // muzzle: a clear stop, then deep and blunt
  h([0.5745, 0.7150, 0], [0.5785, 0.7125, 0], 0.0162, 0.0148, { k: 0.008, fur: 0, sz: 1.16 }); // nose pad
  return T;
}
function jawPrims() {
  const B = DB, T = [], h = (a, b, r1, r2, o) => T.push(rcone(a, b, r1, r2, Object.assign({ g: 0, bone: B.jaw, k: 0.018, tau: 0.02, fur: 0.006, comb: [-1, -0.2, 0.1], shade: 0.85 }, o)));
  for (const z of [-1, 1]) h([0.425, 0.688, 0.028 * z], [0.545, 0.673, 0.0100 * z], 0.0175, 0.0110, {});
  h([0.445, 0.676, 0], [0.540, 0.669, 0], 0.0175, 0.0125, { sy: 0.8 }); return T;
}
const coatEdge = (x, y) => Math.min(0.205 + (0.58 - y) * 0.42 - x, x + 0.205, y - (0.415 + 0.08 * smooth(-0.06, -0.22, x) + 0.055 * smooth(0.09, 0.22, x)));

let DOGRAW = null, DOGGEO = null; const DOGQ = { v: 1 }; // a phone gets a slightly coarser weave
function buildDogGeometry(q = DOGQ.v) {
  if (DOGGEO) return DOGGEO; const dp = dogPrims(), join = [1, 0.018, 0.018, 0.022, 0.022, 0.03];
  const body = surfaceNets(makeField(dp, join), [-0.76, -0.02, -0.19], [0.46, 0.80, 0.19], 0.0145 / q); skinFromPrims(body, dp);
  body.reg = new Float32Array(body.n * 4);
  for (let v = 0; v < body.n; v++) { const x = body.pos[v * 3], y = body.pos[v * 3 + 1]; body.reg[v * 4] = 0; body.reg[v * 4 + 2] = body.grp[v] === 5 ? 0 : smooth(-0.004, 0.012, coatEdge(x, y)); body.reg[v * 4 + 3] = body.shade[v];
    if (body.grp[v] === 5) { const up = body.nor[v * 3 + 1]; body.fur[v * 4 + 3] *= 0.42 + 0.58 * smooth(0.6, -0.6, up); body.reg[v * 4 + 3] = lerp(0.9, 0.42, smooth(-0.6, 0.5, up)); } // plume hangs below the tail
    else { const up = body.nor[v * 3 + 1]; body.reg[v * 4 + 3] = clamp(body.shade[v] - up * 0.12, 0, 1); } }
  const hp = headPrims(), head = surfaceNets(makeField(hp, [1]), [0.24, 0.56, -0.11], [0.63, 0.83, 0.11], 0.0062 / q); skinFromPrims(head, hp); head.reg = new Float32Array(head.n * 4);
  for (let v = 0; v < head.n; v++) { head.reg[v * 4] = 1; head.reg[v * 4 + 3] = head.shade[v]; const x = head.pos[v * 3], ny = head.nor[v * 3 + 1]; head.reg[v * 4 + 1] = x > 0.455 && ny < -0.45 ? smooth(-0.45, -0.75, ny) : 0; if (head.reg[v * 4 + 1] > 0.2) head.fur[v * 4 + 3] = 0; }
  const jp = jawPrims(), jaw = surfaceNets(makeField(jp, [1]), [0.38, 0.63, -0.07], [0.60, 0.73, 0.07], 0.0062 / q); skinFromPrims(jaw, jp); jaw.reg = new Float32Array(jaw.n * 4);
  for (let v = 0; v < jaw.n; v++) { jaw.reg[v * 4] = 1; jaw.reg[v * 4 + 3] = jaw.shade[v]; const ny = jaw.nor[v * 3 + 1]; jaw.reg[v * 4 + 1] = ny > 0.3 ? smooth(0.3, 0.6, ny) : 0; if (jaw.reg[v * 4 + 1] > 0.2) jaw.fur[v * 4 + 3] = 0; }
  const all = mergeSkin([body, head, jaw]);
  // cloth coat: a fatter, smoother union over trunk, shoulders and hips
  const cp = dp.filter(p => p.g === 0 && p.b[0] < 0.27).concat(dp.filter(p => p.g > 0 && p.g < 5 && (p.bone === DB.femL || p.bone === DB.femR || p.bone === DB.humL || p.bone === DB.humR))).map(p => Object.assign({}, p, { g: 0, k: 0.10, r1: p.r1 + 0.018, r2: p.r2 + 0.018, tau: 0.05 }));
  const cf = makeField(cp, [1]), coat = surfaceNets(cf, [-0.36, 0.27, -0.19], [0.34, 0.66, 0.19], 0.0145 / q); skinFromPrims(coat, cp); coat.reg = new Float32Array(coat.n * 4);
  { const keep = []; for (let i = 0; i < coat.idx.length; i += 3) { let m = -1; for (let q2 = 0; q2 < 3; q2++) { const v = coat.idx[i + q2] * 3; m = Math.max(m, coatEdge(coat.pos[v], coat.pos[v + 1])); } if (m > -0.024) keep.push(coat.idx[i], coat.idx[i + 1], coat.idx[i + 2]); } coat.idx = new Uint32Array(keep); }
  const bf = makeField(dp, join), hf = (x, y, z) => { const b = bf(x, y, z) - 0.006; return coatEdge(x, y) > -0.012 ? smin(b, cf(x, y, z) + 0.006, 0.008) : b; };
  const har = harnessGeometry(hf, cp.concat(dp.filter(p => p.bone === DB.neck1))), ear = earGeometry(), tongue = tongueGeometry();
  { /* the webbing moves with exactly what it lies on */ const src = [[body, v => coatEdge(body.pos[v * 3], body.pos[v * 3 + 1]) < 0.006 && body.grp[v] !== 5], [coat, v => coatEdge(coat.pos[v * 3], coat.pos[v * 3 + 1]) >= -0.006]].map(([m, f]) => { const L = []; for (let v = 0; v < m.n; v++) if (m.pos[v * 3 + 1] > 0.24 && f(v)) L.push(v); return [m, L]; }); for (let v = 0; v < har.n; v += 4) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { x += har.pos[(v + k) * 3] / 4; y += har.pos[(v + k) * 3 + 1] / 4; z += har.pos[(v + k) * 3 + 2] / 4; } const B = []; for (const [m, L] of src) for (const u of L) { const dx = m.pos[u * 3] - x, dy = m.pos[u * 3 + 1] - y, dz = m.pos[u * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < 0.0016) B.push([d, m, u]); } if (!B.length) continue; B.sort((a, b) => a[0] - b[0]); const W = new Map(); for (const [d, m, u] of B.slice(0, 8)) { const w = 1 / (d + 2e-5); for (let e = 0; e < 4; e++) { const q = m.sw[u * 4 + e]; if (q > 0) W.set(m.si[u * 4 + e], (W.get(m.si[u * 4 + e]) || 0) + q * w); } } const T = [...W.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), s = T.reduce((a, b) => a + b[1], 0); for (let k = 0; k < 4; k++) for (let e = 0; e < 4; e++) { har.si[(v + k) * 4 + e] = T[e] ? T[e][0] : 0; har.sw[(v + k) * 4 + e] = T[e] ? T[e][1] / s : 0; } } }
  for (let v = 0; v < all.n; v++) { const x = all.pos[v * 3], y = all.pos[v * 3 + 1], z = all.pos[v * 3 + 2]; if (x > 0.40 || y < 0.25) continue; let d = 1; for (let k = 0; k < har.n; k += 2) d = Math.min(d, Math.hypot(har.pos[k * 3] - x, har.pos[k * 3 + 1] - y, har.pos[k * 3 + 2] - z)); all.fur[v * 4 + 3] *= lerp(0.22, 1, smooth(0.016, 0.045, d)); } // webbing presses the coat flat
  DOGRAW = { body, har }; return DOGGEO = { base: toGeo(all), shell: null, coat: toGeo(coat), harness: toGeo(har), ear: toGeo(ear), tongue: toGeo(tongue), merged: all, earM: ear };
}
function ribbonOn(field, prims, pts, w, th, out, off = 0.0045) { off += 0.0055; // a flat strap laid on an implicit surface
  const n = pts.length, P = [], N = []; const e = 0.004;
  for (const p of pts) { let [x, y, z] = p; let gx, gy, gz; for (let it = 0; it < 6; it++) { const d = field(x, y, z); gx = field(x + e, y, z) - field(x - e, y, z); gy = field(x, y + e, z) - field(x, y - e, z); gz = field(x, y, z + e) - field(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; x -= gx * (d - off) * 0.8; y -= gy * (d - off) * 0.8; z -= gz * (d - off) * 0.8; } P.push(V3(x, y, z)); N.push(V3(gx, gy, gz)); }
  for (let it = 0; it < 14; it++) for (let i = 1; i < n - 1; i++) { P[i].multiplyScalar(0.5).addScaledVector(P[i - 1], 0.25).addScaledVector(P[i + 1], 0.25); N[i].multiplyScalar(0.4).addScaledVector(N[i - 1], 0.3).addScaledVector(N[i + 1], 0.3).normalize(); }
  for (let it = 0; it < 4; it++) for (let i = 0; i < n; i++) { const q = P[i], d = field(q.x, q.y, q.z); let gx = field(q.x + e, q.y, q.z) - field(q.x - e, q.y, q.z), gy = field(q.x, q.y + e, q.z) - field(q.x, q.y - e, q.z), gz = field(q.x, q.y, q.z + e) - field(q.x, q.y, q.z - e); const l = Math.hypot(gx, gy, gz) || 1; q.x -= gx / l * (d - off) * 0.9; q.y -= gy / l * (d - off) * 0.9; q.z -= gz / l * (d - off) * 0.9; } /* drawn tight to the back, not bridging over it */
  const o = out.pos.length / 3; let len = 0;
  for (let i = 0; i < n; i++) {
    const T = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), S = T.clone().cross(N[i]).normalize(); if (i) len += P[i].distanceTo(P[i - 1]);
    for (const [a, b, c] of [[-1, 0, 0], [-0.8, 1, 0.1], [0.8, 1, 0.9], [1, 0, 1]]) { const q = P[i].clone().addScaledVector(S, a * w * 0.5).addScaledVector(N[i], b * th); out.pos.push(q.x, q.y, q.z); const nn = N[i].clone().addScaledVector(S, a * 0.4).normalize(); out.nor.push(nn.x, nn.y, nn.z); out.reg.push(c, len, 0, 0); }
    if (i) for (let k = 0; k < 3; k++) { const a = o + (i - 1) * 4 + k, b = a + 1, c = a + 4, d = a + 5; out.idx.push(a, c, b, b, c, d); }
  }
}
function catmull(pts, per) { const r = []; const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal'); const n = (pts.length - 1) * per; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n); r.push([p.x, p.y, p.z]); } return r; }
function harnessGeometry(field, prims) {
  const o = { pos: [], nor: [], reg: [], idx: [] };
  for (const z of [-1, 1]) {
    ribbonOn(field, prims, catmull([[0.165, 0.625, 0], [0.19, 0.60, 0.05 * z], [0.232, 0.53, 0.085 * z], [0.275, 0.46, 0.065 * z], [0.31, 0.415, 0.012 * z]], 5), 0.023, 0.003, o);
    ribbonOn(field, prims, catmull([[0.20, 0.31, 0.012 * z], [0.09, 0.29, 0.035 * z], [0.03, 0.34, 0.10 * z], [-0.03, 0.43, 0.13 * z], [-0.15, 0.515, 0.11 * z], [-0.27, 0.57, 0.06 * z], [-0.335, 0.585, 0.012 * z]], 6), 0.022, 0.003, o);
    ribbonOn(field, prims, catmull([[0.175, 0.61, 0.045 * z], [0.08, 0.62, 0.03 * z], [-0.01, 0.62, 0.0], [-0.12, 0.61, -0.035 * z], [-0.24, 0.585, -0.055 * z], [-0.335, 0.585, -0.012 * z]], 6), 0.021, 0.003, o, z > 0 ? 0.0045 : 0.0062);
  }
  ribbonOn(field, prims, catmull([[0.31, 0.42, 0], [0.26, 0.34, 0], [0.18, 0.30, 0], [0.09, 0.29, 0]], 5), 0.026, 0.003, o);
  const m = { n: o.pos.length / 3, pos: new Float32Array(o.pos), nor: new Float32Array(o.nor), reg: new Float32Array(o.reg), idx: new Uint32Array(o.idx) }; skinFromPrims(m, prims); return m;
}
function earGeometry() { // short, rounded drop ear: a cupped leaf hinged level with the eye
  const o = { pos: [], nor: [], reg: [], idx: [], si: [], sw: [], fur: [] }, U = 14, V = 14;
  for (const z of [-1, 1]) for (const face of [1, -1]) {
    const st = o.pos.length / 3;
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const v = j / V, u = i / U * 2 - 1, w = 0.037 * Math.pow(Math.sin(Math.PI * clamp(0.24 + v * 0.72, 0, 1)), 0.62) * (1 - 0.12 * v);
      const cup = (1 - u * u) * 0.011 * (1 - v * 0.4), x = 0.404 + 0.004 * v + u * w, y = 0.776 - v * 0.104 - u * u * 0.005 + u * 0.006 * (1 - v);
      const out = 0.036 + 0.018 * smooth(0, 0.16, v) + 0.022 * Math.sin(Math.min(1, v * 2.4) * Math.PI / 2) - 0.004 * v - 0.010 * sat(u) * sat(u) * v + cup + face * 0.0036 * (1 - u * u * 0.8);
      o.pos.push(x, y, z * out); o.nor.push(-u * 0.35 * face * -1, 0.30 * face, z * face); o.reg.push(1, 0, 1, face > 0 ? lerp(0.46, 0.16, smooth(0.05, 0.6, v)) : 0.7); const w2 = smooth(0.25, 0.7, v), s = z < 0 ? 'L' : 'R';
      o.si.push(DB['ear1' + s], DB['ear2' + s], 0, 0); o.sw.push(1 - w2, w2, 0, 0); o.fur.push(-0.15 + u * 0.75, -1, 0, (face > 0 ? 0.017 : 0.004) * (0.55 + 0.75 * v));
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = st + j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1; if ((z * face) > 0) o.idx.push(a, c, b, b, c, d); else o.idx.push(a, b, c, b, d, c); }
  }
  const m = { n: o.pos.length / 3 }; for (const k of ['pos', 'nor', 'reg', 'sw', 'fur']) m[k] = new Float32Array(o[k]); m.si = new Uint16Array(o.si); m.idx = new Uint32Array(o.idx);
  for (let i = 0; i < m.n; i++) { const l = Math.hypot(m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]); for (let k = 0; k < 3; k++) m.nor[i * 3 + k] /= l; } return m;
}
function tongueGeometry() { // lolls over the lower teeth and off to one side
  const o = { pos: [], nor: [], reg: [], idx: [], si: [], sw: [], fur: [] }, U = 8, V = 14, c = new THREE.CatmullRomCurve3([V3(0.46, 0.692, 0), V3(0.51, 0.692, 0.001), V3(0.548, 0.690, 0.006), V3(0.566, 0.674, 0.012), V3(0.569, 0.645, 0.017), V3(0.563, 0.622, 0.019)]);
  for (const f of [1, -1]) { const st = o.pos.length / 3; for (let j = 0; j <= V; j++) { const t = j / V, p = c.getPoint(t), T = c.getTangent(t), S = V3(0, 0, 1), N = S.clone().cross(T).normalize(); const w = 0.0145 * (1 + 0.25 * Math.sin(t * 3)) * Math.sqrt(sat((1.02 - t) * 7)); for (let i = 0; i <= U; i++) { const u = i / U * 2 - 1, q = p.clone().addScaledVector(S, u * w).addScaledVector(N, f * 0.0042 * (1 - u * u) + Math.abs(u) * 0.003); o.pos.push(q.x, q.y, q.z); o.nor.push(N.x * f, N.y * f, N.z * f + u * 0.5); o.reg.push(0, 1, 0, 0); o.fur.push(0, 0, 0, 0); o.si.push(DB.jaw, 0, 0, 0); o.sw.push(1, 0, 0, 0); } }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = st + j * (U + 1) + i, b = a + 1, d = a + U + 1, e = d + 1; if (f > 0) o.idx.push(a, b, d, b, e, d); else o.idx.push(a, d, b, b, d, e); } }
  const m = { n: o.pos.length / 3 }; for (const k of ['pos', 'nor', 'reg', 'sw', 'fur']) m[k] = new Float32Array(o[k]); m.si = new Uint16Array(o.si); m.idx = new Uint32Array(o.idx); return m;
}

const FUR_V = `attribute vec4 aFur, aReg; varying vec3 vB; varying vec4 vR; varying float vH; varying vec3 vComb; varying vec3 vCB; varying float vEar;`;
const FUR_COL = `
uniform vec3 uCd, uCb, uCl, uBoot, uStrap; uniform float uFrost, uSenior, uSharp; varying float vEar;
#define uIsEar vEar
 uniform highp sampler3D uFur;
varying vec3 vB; varying vec4 vR; varying float vH; varying vec3 vComb; varying vec3 vCB;
float lockH(vec3 b){ vec3 w = b + 0.010 * vec3(sin(b.y * 90.0), sin(b.x * 80.0), 0.0); float f = vR.x > 0.5 ? 1.7 : 1.0; float a = texture(uFur, w * vec3(0.62, 2.7, 2.7) * f).r, c = texture(uFur, w * vec3(2.7, 0.62, 2.7) * f + 0.4).r; return mix(c, a, smoothstep(0.40, 0.75, abs(vCB.x))); }
vec3 lockN(vec3 n, float h, float k){ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec3 r1 = cross(dy, n), r2 = cross(n, dx); float d = dot(dx, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - k * g + 1e-9); }
float gSkin = 0.0, gBoot = 0.0;
vec3 coatColour(vec3 b, vec4 r, float h){
  vec2 n = texture(uFur, b * 7.0).rg; float big = texture(uFur, b * 1.7 + 0.3).g;
  float s = clamp(r.w + (big - 0.55) * 0.22 + (n.g - 0.5) * 0.10, 0.0, 1.0);
  vec3 c = mix(mix(uCd, uCb, 0.42), uCb, smoothstep(0.0, 0.46, s)); c = mix(c, uCl, smoothstep(0.46, 0.92, s));
  // single hairs: thin streaks that follow the lie of the coat, along the back and down the legs and chest
  { float ax = smoothstep(0.35, 0.75, abs(vCB.x)); vec3 wb = b + 0.006 * sin(b.zxy * 61.0); float s1 = mix(texture(uFur, wb * vec3(9.5, 1.5, 9.5)).r, texture(uFur, wb * vec3(1.5, 9.5, 9.5)).r, ax), s2 = mix(texture(uFur, wb * vec3(21.0, 2.6, 21.0) + 0.3).r, texture(uFur, wb * vec3(2.6, 21.0, 21.0) + 0.3).r, ax); float near9 = smoothstep(7.0, 2.2, length(vViewPosition)); c *= mix(1.0, (0.70 + 0.62 * s1) * (0.80 + 0.42 * s2), (r.x > 0.5 ? 0.30 : 0.85) * near9); }
  float lk = mix(0.55, lockH(b), 0.62); c *= mix(0.42, 1.12, pow(h, 0.7)) * (0.86 + 0.28 * n.r) * mix(r.x > 0.5 ? 0.88 : 0.66, r.x > 0.5 ? 1.06 : 1.16, smoothstep(0.25, 0.85, lk));
  if (r.x > 0.5) { // face, painted by shape
    vec3 q = vec3(b.xy, abs(b.z));
    float muz = smoothstep(0.49, 0.545, b.x) * smoothstep(0.735, 0.70, b.y); c = mix(c, uCl * 0.98, muz * 0.55);
    c = mix(c, vec3(0.80, 0.77, 0.72), uSenior * smoothstep(0.505, 0.555, b.x) * 0.35);
    float eye = length((q - vec3(${EYE.join(',')})) * vec3(0.92, 1.15, 0.8)); float rim = smoothstep(0.0134, 0.0108, eye + (n.r - 0.5) * 0.002); c *= 1.0 - 0.20 * uIsEar; { vec2 ed = (b.xy - vec2(0.410, 0.722)) / vec2(0.044, 0.062); c *= 1.0 - 0.68 * smoothstep(1.40, 0.95, length(ed)) * smoothstep(0.040, 0.058, q.z) * step(0.5, 1.0 - uIsEar); } c *= 1.0 - 0.30 * smoothstep(0.030, 0.012, length((q - vec3(0.497, 0.744, 0.030)) * vec3(0.9, 1.1, 0.8))); c = mix(c, uCl, 0.35 * smoothstep(0.016, 0.006, length((q - vec3(0.476, 0.779, 0.024)) * vec3(0.7, 1.0, 0.9))));
    float nose = smoothstep(0.0215, 0.0185, length((q - vec3(0.5830, 0.7155, 0.0)) * vec3(1.0, 1.10, 0.86)));
    float lipY = 0.6865 + 0.006 * smoothstep(0.52, 0.47, b.x); float lip = smoothstep(0.0065, 0.003, abs(b.y - lipY)) * smoothstep(0.462, 0.475, b.x) * smoothstep(0.575, 0.565, b.x);
    float phil = smoothstep(0.0022, 0.001, abs(b.z)) * smoothstep(0.570, 0.575, b.x) * smoothstep(0.703, 0.70, b.y);
    float nstr = smoothstep(0.0048, 0.0028, length((q - vec3(0.5925, 0.7120, 0.0085)) * vec3(0.6, 1.25, 1.0)));
    gSkin = max(max(rim, nose), max(lip, phil)); c = mix(c, vec3(0.016, 0.013, 0.013), gSkin); c *= 1.0 - 0.9 * nstr;
    float mth = r.y; c = mix(c, mix(vec3(0.10, 0.018, 0.02), vec3(0.42, 0.10, 0.11), smoothstep(0.47, 0.55, b.x)), mth); gSkin = max(gSkin, mth);
  } else if (r.y > 0.5) { c = mix(vec3(0.46, 0.105, 0.125), vec3(0.60, 0.17, 0.19), n.r) * (0.8 + 0.2 * smoothstep(0.002, 0.006, abs(b.z - 0.012))); gSkin = 0.9;
  } else if (b.y < 0.122) { // booties: cordura sock, elastic cuff strap
    float e = 0.1165 + 0.003 * sin(atan(b.z, b.x) * 9.0); gBoot = step(b.y, e);
    vec3 bc = uBoot * (0.75 + 0.5 * n.r); float st = step(0.086, b.y) * step(b.y, 0.108); bc = mix(bc, uStrap, st); bc *= mix(0.8, 1.0, smoothstep(0.0, 0.03, b.y)); c = mix(c, bc, gBoot);
  }
  return c;
}
float frostMask(vec3 b, vec4 r, vec3 wn, float h){
  float n = texture(uFur, b * 5.0 + 0.7).r * 0.5 + texture(uFur, b * 2.1).g * 0.6;
  float where = 0.32 * smoothstep(0.1, 0.9, wn.y) + 0.50 * smoothstep(0.30, 0.10, b.y) + 0.34 * r.x * smoothstep(0.42, 0.56, b.x) + 0.12;
  return smoothstep(0.80, 1.02, n * 0.75 + where * uFrost) * (0.35 + 0.65 * h) * (1.0 - gSkin * 0.8);
}`;
function furUniforms(look) {
  return { uCd: { value: sRGB(look.dark) }, uCb: { value: sRGB(look.base) }, uCl: { value: sRGB(look.light) }, uBoot: { value: sRGB(look.boot || 0x15161a) }, uStrap: { value: sRGB(look.strap || 0xff6a13) },
    uFrost: { value: 0.75 }, uSenior: { value: look.senior || 0 }, uSharp: { value: 1 }, uFur: { value: furTexture() }, uCoat: { value: look.coat ? 1 : 0 }, uLit: { value: 0 }, uFlow: { value: V3() }, uShells: { value: 10 } };
}
function dogMaterials(look, u) {
  const vbase = ['#include <begin_vertex>', `vec3 transformed = position; vB = position; vR = aReg; vH = 0.0; vComb = normalize(normalMatrix * aFur.xyz + 1e-5); vCB = aFur.xyz; vEar = aReg.z * aReg.x;`];
  const base = std({ skinning: true, roughness: 0.9 }, { key: 'dogbase', uniforms: u, vPars: FUR_V, fPars: FUR_COL + ' uniform float uLit, uShells;', v: [vbase],
    f: [['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uLit;'], ['#include <color_fragment>', 'diffuseColor.rgb = coatColour(vB, vR, vR.x > 0.5 ? 0.62 : mix(0.60, 0.34, smoothstep(2.0, 9.0, uShells)));'], ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.92, 0.30, gSkin); roughnessFactor = mix(roughnessFactor, 0.78, gBoot);'],
      ['#include <normal_fragment_maps>', `if (vB.y > 0.13) normal = lockN(normal, lockH(vB), 0.0055 * (1.0 - gSkin) * (vR.x > 0.5 ? 0.22 : 1.0)); vec3 wn = inverseTransformDirection(normal, viewMatrix); float fr = frostMask(vB, vR, wn, 0.6); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.87, 0.93), fr);`]] });
  const sh = std({ skinning: true, roughness: 1, transparent: true, depthWrite: false }, { key: 'dogshell', uniforms: u, vPars: FUR_V + ' uniform float uCoat, uShells; uniform vec3 uFlow; varying float vLen;', fPars: FUR_COL + ' uniform float uShells, uLit; varying float vLen;',
    v: [['#include <begin_vertex>', `float h = (float(gl_InstanceID) + 1.0) / uShells; vH = h; vB = position; vR = aReg; float len = aFur.w * (1.0 - aReg.z * uCoat * (1.0 - aReg.x)); if (aReg.x < 0.5 && position.y < 0.13) len = 0.0;
      vec3 cd = aFur.xyz; vec3 transformed = position + (normal * h * (1.0 - 0.42 * h) + cd * h * h * 1.05 + uFlow * h * h * 0.9) * len; vComb = normalize(normalMatrix * cd + 1e-5); vCB = cd; vEar = aReg.z * aReg.x; vLen = len; if (len < 0.0008) transformed = position - normal * 0.004;`]],
    f: [['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uLit;'], ['#include <color_fragment>', `if (vLen < 0.0012) discard; float fs = vR.x > 0.5 ? 1.75 : 1.0; vec2 nn = texture(uFur, vB * vec3(6.2, 6.2, 6.6) * fs).rg; float clump = texture(uFur, vB * 2.6 * fs + 0.13).g;
        float lk = lockH(vB); float strand = nn.r * (0.72 + 0.42 * clump) * mix(vR.x > 0.5 ? 0.85 : 0.62, 1.16, smoothstep(0.2, 0.8, lk)); float a = smoothstep(vH * 0.74 - 0.02, vH * 0.74 + 0.20, strand) * (1.0 - 0.45 * vH * vH); if (a < 0.03) discard;
        diffuseColor.rgb = coatColour(vB, vR, 0.35 + 0.65 * vH); diffuseColor.a = a;`],
      ['#include <normal_fragment_maps>', `normal = normalize(lockN(normal, lk, (0.004 + 0.008 * vH) * (vR.x > 0.5 ? 0.22 : 1.0)) + vComb * 0.30 * vH); vec3 wn = inverseTransformDirection(normal, viewMatrix); float fr = frostMask(vB, vR, wn, vH); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.89, 0.95), fr);`],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 L = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz), V = normalize(vViewPosition), T = normalize(vComb);
          float shd = 1.0;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
            shd = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
          #endif
          float tl = dot(T, L), tv = dot(T, V); float sp = pow(max(sqrt(max(1.0 - tl * tl, 0.0)) * sqrt(max(1.0 - tv * tv, 0.0)) - tl * tv, 0.0), 26.0);
          float back = pow(max(dot(-V, L), 0.0), 3.0) * pow(1.0 - abs(dot(normal, V)), 1.5);
          reflectedLight.directSpecular += uSunCol * shd * (sp * 0.16 * diffuseColor.rgb + back * 1.5 * diffuseColor.rgb * vH); }`]] });
  const cloth = std({ skinning: true, roughness: 0.82, side: THREE.DoubleSide }, { key: 'dogcoat', uniforms: u.cloth = Object.assign({ uNum: { value: null }, uC1: { value: sRGB(look.coat || 0xa81c26) }, uC2: { value: sRGB(look.trim || 0xffb81c) }, uFr: u.uFrost, uFur: u.uFur, uLit: u.uLit }, look.numTex ? { uNum: { value: look.numTex } } : {}),
    vPars: 'attribute vec4 aFur, aReg; varying vec3 vB;', fPars: `varying vec3 vB; uniform float uLit; uniform sampler2D uNum; uniform vec3 uC1, uC2; uniform float uFr; uniform highp sampler3D uFur;
      float edgeD(vec2 p){ return min(min(0.205 + (0.58 - p.y) * 0.42 - p.x, p.x + 0.205), p.y - (0.415 + 0.08 * smoothstep(-0.06, -0.22, p.x) + 0.055 * smoothstep(0.09, 0.22, p.x))); }`,
    v: [['#include <begin_vertex>', 'vB = position; vec3 transformed = position;']],
    f: [['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uLit;'], ['#include <color_fragment>', `float ed = edgeD(vB.xy); if (ed < 0.0) discard;
        float sidez = sign(vB.z); vec2 nuv = vec2((vB.x - 0.052) * sidez / 0.155 + 0.5, (vB.y - 0.512) / 0.155 + 0.5); float numM = 0.0; if (abs(vB.z) > 0.05 && nuv.x > 0.0 && nuv.x < 1.0 && nuv.y > 0.0 && nuv.y < 1.0) numM = texture2D(uNum, nuv).r;
        float weave = texture(uFur, vB * 22.0).r; vec3 cc = uC1 * (0.82 + 0.3 * weave);
        float band = step(0.013, ed) * step(ed, 0.024) + step(0.029, ed) * step(ed, 0.033); cc = mix(cc, uC2, band); cc = mix(cc, vec3(0.86, 0.85, 0.82), numM); cc = mix(cc, vec3(0.05), step(ed, 0.007));
        diffuseColor.rgb = cc;`],
      ['#include <normal_fragment_maps>', `{ vec3 q = vB; float e = 0.004; vec3 wr = vec3(texture(uFur, q * vec3(1.6, 3.4, 2.2)).g, texture(uFur, (q + vec3(e, 0, 0)) * vec3(1.6, 3.4, 2.2)).g, texture(uFur, (q + vec3(0, e, 0)) * vec3(1.6, 3.4, 2.2)).g);
        vec3 bump = vec3(wr.y - wr.x, wr.z - wr.x, 0.0) * -2.6; normal = normalize(normal + (viewMatrix * vec4(bump, 0.0)).xyz); normal *= gl_FrontFacing ? 1.0 : 1.0;
        vec3 wn = inverseTransformDirection(normal, viewMatrix); float fz = texture(uFur, vB * 6.0).r * 0.5 + texture(uFur, vB * 2.3).g * 0.5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.89, 0.95), smoothstep(0.80, 1.0, fz * 0.7 + uFr * 0.36 * smoothstep(0.45, 1.0, wn.y) + 0.10) * 0.9); }`]] });
  const web = std({ skinning: true, roughness: 0.7, side: THREE.DoubleSide }, { key: 'dogweb', uniforms: { uC2: { value: sRGB(look.web || 0xffb81c) } }, vPars: 'attribute vec4 aReg; varying vec2 vW;', fPars: 'varying vec2 vW; uniform vec3 uC2;', v: [['#include <begin_vertex>', 'vW = aReg.xy; vec3 transformed = position;']],
    f: [['#include <color_fragment>', `float wv = 0.75 + 0.25 * sin(vW.y * 2600.0) ; vec3 wc = vec3(0.022, 0.022, 0.026) * wv; float st = smoothstep(0.17, 0.13, abs(vW.x - 0.5)), fq = smoothstep(0.55, 0.16, fwidth(vW.y * 60.0)); wv = mix(0.8, wv, fq); wc = mix(wc, uC2 * 0.9, st * step(0.25, fract(vW.y * 60.0)) * fq); /* stitching melts into plain webbing at range */ diffuseColor.rgb = wc;`]] });
  return { base, shell: sh, cloth, web };
}
const eyeMat = () => std({ color: 0x120804, roughness: 0.06 }, {  key: 'eye', vPars: 'varying vec3 vE;', fPars: 'varying vec3 vE;', v: [['#include <begin_vertex>', 'vE = normalize(position); vec3 transformed = position;']], f: [['#include <color_fragment>', `float r = length(vE.yz - vec2(0.02, 0.0)); vec3 ic = mix(vec3(0.115, 0.044, 0.014), vec3(0.030, 0.011, 0.004), smoothstep(0.46, 0.68, r)); diffuseColor.rgb = mix(vec3(0.004), ic, smoothstep(0.30, 0.36, r)) * smoothstep(0.80, 0.66, max(abs(vE.y) * 1.42, abs(vE.z) * 1.0)) * smoothstep(0.95, 0.15, vE.y + 0.35);`], ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n { vec3 V = normalize(cameraPosition - vWP), n = inverseTransformDirection(normal, viewMatrix), R = reflect(-V, n); reflectedLight.indirectSpecular += (R.y > 0.0 ? skyBase(R) : uSkyHor * 0.35) * (0.06 + 0.5 * pow(1.0 - max(dot(n, V), 0.0), 4.0)); vec3 K = normalize(vec3(V.x, 0.0, V.z) + vec3(0.0, 1.05, 0.0) + 0.35 * uSunDir); reflectedLight.directSpecular += (uSkyHor * 1.6 + 0.12) * smoothstep(0.972, 0.986, dot(R, K)); }']] });
function numberTexture(txt) { return canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '600 122px "Plex", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 8); }, { linear: true, clamp: true }); }

class DogBody {
  constructor(look, shells = 12) {
    const GEO = buildDogGeometry(); this.look = look; this.group = new THREE.Group(); this.root = new THREE.Bone(); this.u = furUniforms(look); this.scale = look.scale || 1;
    this.bones = DOG_BONES.map(b => { const o = new THREE.Bone(); o.name = b.name; return o; });
    DOG_BONES.forEach((b, i) => { const P = b.parent < 0 ? [0, 0, 0] : DOG_BONES[b.parent].p; this.bones[i].position.set(b.p[0] - P[0], b.p[1] - P[1], b.p[2] - P[2]); (b.parent < 0 ? this.root : this.bones[b.parent]).add(this.bones[i]); });
    this.root.updateMatrixWorld(true); this.skel = new THREE.Skeleton(this.bones); this.group.add(this.root); if (look.coat) look.numTex = look.numTex || numberTexture(String(look.num));
    const M = this.mats = dogMaterials(look, this.u), I = new THREE.Matrix4(), mk = (g, m, sh = true, ro = 0) => { const s = new THREE.SkinnedMesh(g, m); s.bind(this.skel, I); s.frustumCulled = false; s.castShadow = sh; s.receiveShadow = true; s.renderOrder = ro; this.group.add(s); return s; };
    this.base = mk(GEO.base, M.base); this.ear = mk(GEO.ear, M.base); this.tongue = mk(GEO.tongue, M.base, false); if (look.coat) this.coat = mk(GEO.coat, M.cloth); this.har = mk(GEO.harness, M.web, false); this.feath = mk(featherGeometry(), featherMaterial(this.u), false, 4);
    this.setShells(shells); const eg = DogBody.eg || (DogBody.eg = new THREE.SphereGeometry(0.0101, 20, 14)), em = DogBody.em || (DogBody.em = eyeMat());
    for (const z of [-1, 1]) { const e = new THREE.Mesh(eg, em); const h = DOG_BONES[DB.head].p; e.position.set(EYE[0] - h[0] - 0.0018, EYE[1] - h[1] + 0.0004, (EYE[2] - 0.0012) * z); e.rotation.y = -z * 0.55; e.rotation.z = 0.08; this.bones[DB.head].add(e); }
  }
  detail(d) { // the coat thickens as the lens comes in: extra fur layers only for a dog that fills the picture
    const n0 = this.sn; if (!n0 || !this.sg) return; const n = d < 3.2 ? Math.max(n0, 10) : d < 5.5 ? Math.max(n0, 6) : n0; if (n === this.sc9) return; this.sc9 = n; for (const g of this.sg) { g._maxInstanceCount = n; g.instanceCount = n; } this.u.uShells.value = n; }
  setShells(n) { this.sc9 = -1;
    if (this.shells) for (const s of this.shells) this.group.remove(s); this.u.uShells.value = n; const GEO = buildDogGeometry(); this.shells = []; if (!n) return;
    for (const src of [GEO.base, GEO.ear]) { const g = new THREE.InstancedBufferGeometry(); this.sg = this.sg || []; if (src === GEO.base) this.sg.length = 0; this.sg.push(g); this.sn = n; g.index = src === GEO.base ? (this.look.coat ? GEO.fiC || (GEO.fiC = furIndex(GEO.merged, 1)) : GEO.fiN || (GEO.fiN = furIndex(GEO.merged, 0))) : src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.instanceCount = n; g._maxInstanceCount = n; g.boundingSphere = src.boundingSphere; const s = new THREE.SkinnedMesh(g, this.mats.shell); s.bind(this.skel, new THREE.Matrix4()); s.frustumCulled = false; s.receiveShadow = true; s.renderOrder = 5; this.group.add(s); this.shells.push(s); }
  }
}
