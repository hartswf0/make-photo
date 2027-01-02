// ---------------------------------------------------------------- 90 the river: one closed line through the sky, and the sheet of ice that curls around it
// A point on the ice is (s, q, h): metres along, metres across the sheet, metres off the surface.
// The sheet is always W wide. CURL rolls it: 0.3 is an open bowl, 1 is a closed barrel.
const W = 44, HW = W / 2, NP = 2048, BEATS = 288; let LAP = 0, LB = 0; // LB: metres in a beat
const PP = new Float32Array(NP * 4), PR = new Float32Array(NP * 4), PU = new Float32Array(NP * 4), PC = new Float32Array(NP * 4), PL = new Float32Array(NP * 4); let PATHTEX = null;
const GAPS = [], KICKS = []; // {s0,s1}
const CH = { uF: { value: 0 }, uW: { value: W }, uT: GU.uTime, uBar: { value: 0 }, uLap: { value: 0 } };
const mod = (a, n) => ((a % n) + n) % n;
function zoneCurl(b) { // beats -> curl at no flow, curl at full flow, tint
  const K = [[0, .34, .60, 0], [44, .34, .62, 0], [56, .48, .97, 0], [82, .50, .97, .15], [92, .32, .66, 1], [110, .34, .70, 1], [119, .46, .58, .8], [139, .46, .58, .5], [144, .44, .74, .2], [152, .32, .58, 0], [178, .30, .55, 0], [188, .30, .52, .2], [206, .32, .56, .5], [214, .62, .98, 1.6], [243, .62, .98, 2], [252, .36, .72, 2], [272, .40, .80, 1.2], [288, .34, .60, 0]];
  let i = 0; while (i < K.length - 2 && b >= K[i + 1][0]) i++; const a = K[i], c = K[i + 1], t = smooth(a[0], c[0], b); return [lerp(a[1], c[1], t), lerp(a[2], c[2], t), lerp(a[3], c[3], t)];
}
const WIDE = [[0, 1], [112, 1], [118, .44], [136, .44], [143, 1], [203, 1], [248, 1], [254, .68], [264, .68], [270, 1], [288, 1]]; const wideOf = b => { let i = 0; while (i < WIDE.length - 2 && b >= WIDE[i + 1][0]) i++; return lerp(WIDE[i][1], WIDE[i + 1][1], smooth(WIDE[i][0], WIDE[i + 1][0], b)); };
function buildPath() {
  // control points: a wide ring in the sky, with one full loop-the-loop let into it
  const C = [], U = []; const ring = t => { const r = 418 + 62 * Math.sin(2 * t + 0.6) + 40 * Math.sin(3 * t + 2.2) + 15 * Math.sin(7 * t + 1), y = 46 * Math.sin(2 * t + 1.1) + 20 * Math.sin(5 * t + 0.4) + 60; return V3(Math.cos(t) * r, y, Math.sin(t) * r); };
  const NC = 58, LI = 26; let off = V3();
  for (let i = 0; i < NC; i++) { const t = i / NC * TAU;
    if (i === LI) { const a = ring(t), b = ring((i + 1) / NC * TAU), T = b.clone().sub(a).setY(0).normalize(), R0 = V3().crossVectors(T, V3(0, 1, 0)).normalize(), R = 35, sh = 32; for (let k = 0; k < 14; k++) { const p = k / 14 * TAU, x = (Math.sin(p)) * R, y = (1 - Math.cos(p)) * R; const e = k / 14; C.push(a.clone().addScaledVector(T, x + e * 8).add(V3(0, y, 0)).addScaledVector(R0, (smooth(0, 1, e) - 0.5) * sh)); U.push(T.clone().multiplyScalar(-Math.sin(p)).add(V3(0, Math.cos(p), 0))); } const q = a.clone().addScaledVector(T, 8 + 26).addScaledVector(R0, sh * 0.5); C.push(q); U.push(V3(0, 1, 0)); continue; }
    if (i === LI + 1) continue;
    if (i === LI - 1) { const a = ring(LI / NC * TAU), b = ring((LI + 1) / NC * TAU), T = b.clone().sub(a).setY(0).normalize(), R0 = V3().crossVectors(T, V3(0, 1, 0)).normalize(); C.push(a.clone().addScaledVector(T, -38).addScaledVector(R0, -16)); U.push(V3(0, 1, 0)); continue; }
    C.push(ring(t)); U.push(V3(0, 1, 0)); }
  const n = C.length, M = 24, P = [], UU = []; const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < n; i++) { const g = A => [A[(i + n - 1) % n], A[i], A[(i + 1) % n], A[(i + 2) % n]], p = g(C), u = g(U); for (let k = 0; k < M; k++) { const t = k / M; P.push(V3(cr(p[0].x, p[1].x, p[2].x, p[3].x, t), cr(p[0].y, p[1].y, p[2].y, p[3].y, t), cr(p[0].z, p[1].z, p[2].z, p[3].z, t))); UU.push(u[1].clone().lerp(u[2], t).normalize()); } }
  const resample = (P, UU, N) => { const m = P.length, L = [0]; for (let i = 0; i < m; i++) L.push(L[i] + P[i].distanceTo(P[(i + 1) % m])); const T = L[m], oP = [], oU = []; let j = 0; for (let i = 0; i < N; i++) { const s = i / N * T; while (L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j]); oP.push(P[j].clone().lerp(P[(j + 1) % m], t)); oU.push(UU[j].clone().lerp(UU[(j + 1) % m], t).normalize()); } return [oP, oU, T]; };
  const blur = (A, r, it) => { const N = A.length; for (let q = 0; q < it; q++) { const s = V3(); for (let k = -r; k <= r; k++) s.add(A[mod(k, N)]); const o = []; for (let i = 0; i < N; i++) { o.push(s.clone().multiplyScalar(1 / (2 * r + 1))); s.add(A[mod(i + r + 1, N)]).sub(A[mod(i - r, N)]); } A = o; } return A; };
  let [A, B, L] = resample(P, UU, NP); A = blur(A, 4, 3); B = blur(B, 5, 2);[A, B, L] = resample(A, B, NP); LAP = L; LB = L / BEATS; const ds = L / NP;
  let iL = 0, m = -1; for (let i = 0; i < NP; i++) if (B[i].y < 0) { if (m < 0) m = i; iL = i; } // where the loop is upside down
  const Tn = [], K = []; for (let i = 0; i < NP; i++) Tn.push(A[(i + 1) % NP].clone().sub(A[mod(i - 1, NP)]).normalize());
  for (let i = 0; i < NP; i++) K.push(Tn[(i + 4) % NP].clone().sub(Tn[mod(i - 4, NP)]).multiplyScalar(1 / (8 * ds)));
  const Kb = blur(K, 10, 2); PATHINFO.loop = (m + iL) / 2 / NP * BEATS;
  const cs0 = 217 * NP / BEATS, cs1 = 239 * NP / BEATS; // one slow barrel roll of the whole river
  for (let i = 0; i < NP; i++) { const T = Tn[i], lp = smooth(0.95, 0.6, B[i].y); let u = B[i].clone().addScaledVector(Kb[i], 26 * (1 - lp)); u.addScaledVector(T, -u.dot(T)).normalize(); const tw = TAU * smooth(cs0, cs1, i); if (tw > 0 && tw < TAU) { const r = V3().crossVectors(T, u); u = u.multiplyScalar(Math.cos(tw)).addScaledVector(r, Math.sin(tw)).normalize(); }
    const r = V3().crossVectors(T, u).normalize(), b = i / NP * BEATS, z = zoneCurl(b); PP.set([A[i].x, A[i].y, A[i].z, 0], i * 4); PR.set([r.x, r.y, r.z, -6], i * 4); PU.set([u.x, u.y, u.z, K[i].length()], i * 4); PC.set([z[0], z[1], z[2], wideOf(b)], i * 4); }
}
const PATHINFO = {};
function finishPath() { // gaps are written as a signed distance, so every shader can cut the same ragged edge
  for (let i = 0; i < NP; i++) { const s = i / NP * LAP; let d = -8; for (const g of GAPS) d = Math.max(d, Math.min(s - g.s0, g.s1 - s)); PR[i * 4 + 3] = clamp(d, -8, 8); }
  const D = new Float32Array(NP * 5 * 4); D.set(PP, 0); D.set(PR, NP * 4); D.set(PU, NP * 8); D.set(PC, NP * 12); D.set(PL, NP * 16); PATHTEX = new THREE.DataTexture(D, NP, 5, THREE.RGBAFormat, THREE.FloatType); PATHTEX.internalFormat = 'RGBA32F'; PATHTEX.minFilter = PATHTEX.magFilter = THREE.NearestFilter; PATHTEX.needsUpdate = true; CH.tP = { value: PATHTEX }; CH.uL = { value: LAP }; CH.uB = { value: LB };
}
const mirS = S => Math.floor(S / LAP) & 1 ? -1 : 1;
const gapJ = q => 0.55 * Math.sin(q * 0.83 + 1) + 0.38 * Math.sin(q * 2.1 + 4) + 0.20 * Math.sin(q * 5.3);
function pathAt(s, o = {}) { const f = mod(s, LAP) / LAP * NP, i = Math.floor(f) % NP, j = (i + 1) % NP, t = f - Math.floor(f), g = (A, k) => A[i * 4 + k] + (A[j * 4 + k] - A[i * 4 + k]) * t;
  o.P = (o.P || V3()).set(g(PP, 0), g(PP, 1), g(PP, 2)); o.R = (o.R || V3()).set(g(PR, 0), g(PR, 1), g(PR, 2)).normalize(); o.U = (o.U || V3()).set(g(PU, 0), g(PU, 1), g(PU, 2)); o.U.addScaledVector(o.R, -o.U.dot(o.R)).normalize(); o.T = (o.T || V3()).crossVectors(o.U, o.R); o.gap = g(PR, 3); o.lo = g(PC, 0); o.hi = g(PC, 1); o.tint = g(PC, 2); o.w = g(PC, 3); o.ql = g(PL, CH.uBar.value > 0.5 ? 0 : 3); o.hl = g(PL, 1); return o; }
const curlOf = (lo, hi, s) => Math.min(0.985, lerp(lo, hi, CH.uF.value) + 0.025 * CH.uF.value * Math.sin(s * 0.055 - GU.uTime.value * 1.3));
function frameAt(s, q, h, o = {}) { // the same sum the shaders do
  pathAt(s, o); const k = curlOf(o.lo, o.hi, mod(s, LAP)) * TAU / W, r = 1 / k, a = q * k, ca = Math.cos(a), sa = Math.sin(a); o.k = k; o.a = a; o.X = (o.X || V3()).copy(o.P).addScaledVector(o.R, sa * (r - h)).addScaledVector(o.U, r - ca * (r - h)); o.N = (o.N || V3()).copy(o.R).multiplyScalar(-sa).addScaledVector(o.U, ca); o.Q = (o.Q || V3()).copy(o.R).multiplyScalar(ca).addScaledVector(o.U, sa); return o; }
const GL_CH = `
uniform highp sampler2D tP; uniform float uF, uW, uL, uB, uT, uLap;
float mir(float S){ return mod(floor(S / uL) + uLap, 2.0) > 0.5 ? -1.0 : 1.0; } // every other time round, the tune is written on the opposite wall
vec4 pth(float s, int row){ float f = fract(s / uL) * ${NP}.0; int i = int(f); float t = f - float(i); return mix(texelFetch(tP, ivec2(i % ${NP}, row), 0), texelFetch(tP, ivec2((i + 1) % ${NP}, row), 0), t); }
float curl(vec4 c, float s){ return min(0.985, mix(c.x, c.y, uF) + 0.025 * uF * sin(mod(s, uL) * 0.055 - uT * 1.3)); }
vec3 cN, cQ, cT; float cK;
vec3 chan(float s, float q, float h){ vec3 P = pth(s, 0).xyz, R = normalize(pth(s, 1).xyz), U = pth(s, 2).xyz; U = normalize(U - R * dot(U, R)); cT = cross(U, R); cK = curl(pth(s, 3), s) * 6.2831853 / uW; float r = 1.0 / cK, a = q * cK, ca = cos(a), sa = sin(a); cN = -sa * R + ca * U; cQ = ca * R + sa * U; return P + R * sa * (r - h) + U * (r - ca * (r - h)); }
float gapJ(float q){ return 0.55 * sin(q * 0.83 + 1.0) + 0.38 * sin(q * 2.1 + 4.0) + 0.20 * sin(q * 5.3); }
`;
