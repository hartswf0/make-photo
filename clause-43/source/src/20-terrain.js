// ---------------------------------------------------------------- 20 terrain: one height grid per leg, tiles near the trail, a polar mesh out to the range
const _f2h = (() => { const f = new Float32Array(1), i = new Int32Array(f.buffer); return v => { f[0] = v; const x = i[0], s = (x >>> 16) & 0x8000, m = (x >>> 12) & 0x07ff, e = (x >>> 23) & 0xff; if (e < 103) return s; if (e > 142) return s | 0x7bff; if (e < 113) { const mm = m | 0x0800; return s | ((mm >> (114 - e)) + ((mm >> (113 - e)) & 1)); } return (s | ((e - 112) << 10) | (m >> 1)) + (m & 1); }; })();
class World {
  constructor(sec) { this.sec = sec; this.T = buildTrail(sec); this.cover = 78; }
  *build() {
    const { sec, T } = this, R = this.cover + 6; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.N; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
    x0 = Math.floor((x0 - R) / 32) * 32; z0 = Math.floor((z0 - R) / 32) * 32; const W = this.W = Math.ceil((x1 + R - x0) / 32) * 32 + 1, D = this.D = Math.ceil((z1 + R - z0) / 32) * 32 + 1; this.x0 = x0; this.z0 = z0;
    // plane through the trail: the hillside carries on beyond it
    { let sx = 0, sz = 0, sy = 0, n = T.N; for (let i = 0; i < n; i++) { sx += T.x[i]; sz += T.z[i]; sy += T.y[i]; } sx /= n; sz /= n; sy /= n; let a = 0, b = 0, c = 0, d = 0, e = 0; for (let i = 0; i < n; i++) { const X = T.x[i] - sx, Z = T.z[i] - sz, Y = T.y[i] - sy; a += X * X; b += X * Z; c += Z * Z; d += X * Y; e += Z * Y; } a += n * 400; c += n * 400; const det = a * c - b * b; this.pl = { x: sx, z: sz, y: sy, gx: (d * c - e * b) / det, gz: (a * e - b * d) / det }; }
    const H = this.H = new Float32Array(W * D).fill(NaN), U = this.U = new Float32Array(W * D), Sg = this.S = new Float32Array(W * D); const st = 3, M = Math.ceil(T.N / st), tx = new Float64Array(M), tz = new Float64Array(M), ty = new Float64Array(M); for (let i = 0; i < M; i++) { tx[i] = T.x[i * st]; tz[i] = T.z[i * st]; ty[i] = T.y[i * st]; }
    const pw = sec.biome === 'hill' ? 3 : 2;
    for (let j = 0; j < D; j++) {
      const z = z0 + j; for (let i = 0; i < W; i++) {
        const x = x0 + i; let b = 1e18, bi = 0, ws = 0, es = 0; for (let q = 0; q < M; q++) { const dx = x - tx[q], dz = z - tz[q], d = dx * dx + dz * dz; if (d < b) { b = d; bi = q; } let w = 1 / (d + 6); w = pw === 3 ? w * w * w : w * w; ws += w; es += w * ty[q]; }
        if (b > R * R) continue; let c = bi * st, bb = 1e18, bk = c; for (let q = Math.max(0, c - 3); q <= Math.min(T.N - 1, c + 3); q++) { const dx = x - T.x[q], dz = z - T.z[q], d = dx * dx + dz * dz; if (d < bb) { bb = d; bk = q; } }
        const h = T.h[bk], dx = x - T.x[bk], dz = z - T.z[bk], ds = clamp(dx * Math.cos(h) + dz * Math.sin(h), -1, 1), u = -dx * Math.sin(h) + dz * Math.cos(h), k = j * W + i; const s = bk - T.pre + ds; U[k] = Math.sign(u || 1) * Math.sqrt(bb < 9 ? u * u : bb); Sg[k] = s;
        H[k] = this.shape(x, z, s, U[k], T.at(s).y, es / ws);
      } if (j % 24 === 0) yield 0.55 * j / D;
    }
    yield* this.fields(); yield* this.meshes();
  }
  far(x, z) { // everything past the corridor: biome relief, then the mountains
    const { sec, pl, T } = this, dx = x - pl.x, dz = z - pl.z, dc = Math.hypot(dx, dz); let d2 = 1e18, ny = 0; for (let i = 20; i < T.N; i += 40) { const ex = x - T.x[i], ez = z - T.z[i], q = ex * ex + ez * ez; if (q < d2) d2 = q; } let ws = 0; for (let i = 20; i < T.N; i += 40) { const ex = x - T.x[i], ez = z - T.z[i], w = 1 / (ex * ex + ez * ez + 400); ws += w * w; ny += w * w * T.y[i]; } const d = Math.sqrt(d2); // distance is measured from the trail, so relief never climbs onto it
    const planar = lerp(ny / ws, pl.y + (pl.gx * dx + pl.gz * dz) * (1 / (1 + dc / 420)), smooth(50, 420, d)); const B = sec.biome, S = sec.seed * 13.7; let h = planar;
    if (B === 'river') h = planar + 3.6 + 5 * fbm(x * 0.0045 + S, z * 0.0045, 4) + smooth(600, 2500, d) * 60 * (0.5 + 0.5 * fbm(x * 0.0009, z * 0.0009 + S, 3));
    else if (B === 'bigriver') h = planar + smooth(260, 420, Math.abs(this.crossRiver(x, z))) * (26 + 26 * fbm(x * 0.003 + S, z * 0.003, 4)) + smooth(500, 3000, d) * 90 * (0.5 + 0.5 * fbm(x * 0.0008, z * 0.0008 + S, 4));
    else if (B === 'seaice') h = planar + 0.25 * fbm(x * 0.02, z * 0.02, 3);
    else if (B === 'coast') h = planar + 9 * fbm(x * 0.004 + S, z * 0.004, 4) * smooth(20, 200, d) ;
    else h = planar + 11 * fbm(x * 0.006 + S, z * 0.006, 5) + 3 * fbm(x * 0.02, z * 0.02 + S, 3);
    const M = { river: [2600, 1500, 1], hill: [1100, 900, 1], canyon: [500, 1250, 1], roll: [2200, 620, 0.8], bigriver: [2800, 240, 0.4], seaice: [3600, 420, 0.5], coast: [1800, 330, 0.5] }[B], m = smooth(M[0] * 0.42, M[0] * 1.7, d);
    this._m = m; if (m > 0) { const wx = x + 260 * fbm(x * 0.0007 + 9, z * 0.0007 + S, 3), wz = z + 260 * fbm(x * 0.0007 - S, z * 0.0007 + 4, 3), n = ridged(wx * 0.00040 + S, wz * 0.00040 - S, 5), big = 0.55 + 0.45 * fbm(x * 0.00016 + 3 + S, z * 0.00016, 2); let face = 1; if (B === 'seaice' || B === 'coast') { const a = Math.atan2(dz, dx); face = smooth(-0.2, 0.7, Math.sin(a + 1.0)); } h += m * M[1] * (Math.pow(n, 1.12) * 1.22 * big + 0.05) * face; }
    return h;
  }
  crossRiver(x, z) { const { pl, T } = this, a = T.at(0), b = T.at(T.L), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return ((x - pl.x) * -dz + (z - pl.z) * dx) / l + 60 * Math.sin((x - pl.x) * 0.002); }
  shape(x, z, s, u, ty, E) {
    const { sec, T } = this, a = Math.abs(u), hw = sec.hw, sd = sec.snowDepth, S = sec.seed; let off; const B = sec.biome; const fb = fbm(x * 0.055 + S, z * 0.055, 4), f2 = fbm(x * 0.014 - S, z * 0.014, 3), farW = smooth(B === 'canyon' ? 26 : 34, 75, a);
    if (B === 'river') { const w = 17 + 7 * gnoise(s * 0.017, S + (u > 0 ? 3 : 9)), bank = smooth(w, w + 5.5, a); off = E + 0.10 * fb + bank * (3.1 + 1.0 * f2 + 0.5 * fb); }
    else if (B === 'bigriver') { off = E + 0.16 * fb; if (sec.jumble) off += this.jumbleH(x, z, s, u); }
    else if (B === 'seaice') { off = E + 0.10 * fb + 0.05 * gnoise(x * 0.22 + z * 0.1, z * 0.05); if (sec.jumble) off += this.jumbleH(x, z, s, u); }
    else if (B === 'canyon') { const side = u > 0 ? 1 : -1, w = gorgeW(sec, s, side), q = Math.max(0, a - w), rim = 17 + 10 * gnoise(s * 0.012 + 5, S + side * 11) + 6; const wall = rim * (1 - Math.exp(-q * 1.6 / rim * (1.25 + 0.5 * gnoise(s * 0.05, S + side)))); const open = smooth(-46, -20, s) * smooth(T.L + 62, T.L + 8, s) * (sec.mg === undefined ? 1 : 1 - 0.93 * smooth(-64, -22, s - sec.mg) * smooth(138, 96, s - sec.mg)); off = E + 0.25 * fb + open * wall * (1 + 0.16 * fbm(x * 0.09, z * 0.09, 3)) + open * smooth(26, 70, a) * 9 * (1 + f2); }
    else if (B === 'hill') off = E + 0.55 * fb * sd + 1.3 * f2 + 0.3;
    else if (B === 'coast') off = E + 0.35 * fb + 0.9 * f2;
    else { off = E + 0.45 * fb + 1.6 * f2 + (sec.id === 'BURN' ? 0.20 * Math.max(0, gnoise(x * 0.9, z * 0.9)) : 0); }
    if (farW > 0) off = lerp(off, this.far(x, z), farW);
    // the packed trail sits in the snowpack: a shallow trough with shoulders thrown up by a season of runners
    const dep = 0.07 + 0.17 * sd, sh = smooth(hw * 0.8, hw + 0.5, a) * (1 - smooth(hw + 0.6, hw + 2.6, a)); const camb = sec.biome === 'canyon' || sec.biome === 'hill' ? clamp(T.k[clamp(Math.round(s + T.pre), 0, T.N - 1)] * 9, -0.55, 0.55) : 0; const trail = ty - dep + 0.018 * gnoise(s * 0.6, u * 1.3 + S) - camb * u * 0.22;
    let h = lerp(trail, off, smooth(hw + 0.1, hw + (B === 'canyon' ? 3.2 : 4.5), a)) + sh * (0.12 + 0.15 * sd) * (0.7 + 0.6 * gnoise(s * 0.35, u + S));
    if (sec.street !== undefined && s > sec.street - 40) { const w = smooth(sec.street - 40, sec.street + 5, s) * smooth(46, 30, a); h = lerp(h, ty - 0.02 + 0.012 * fb, w); }
    if (sec.water === 'creek' && !(sec.mg !== undefined && s > sec.mg - 22 && s < sec.mg + 110)) { const cu = creekU(sec, s), cw = creekW(s), d = Math.abs(u - cu), br = smooth(hw + 0.55, hw + 1.5, Math.abs(cu)); const open = smooth(cw + 1.25, cw - 0.75, d); const dp = 1.25; h -= open * br * dp; h += (1 - br) * 0.10 * smooth(3.2, 1.2, d) ; h += smooth(cw + 0.9, cw + 1.5, d) * (1 - smooth(cw + 1.5, cw + 3.2, d)) * 0.10 * br; }
    if (sec.water === 'leads') for (const q of LEADS) { const dx = (s - q[0]) / q[2]; if (Math.abs(dx) < 1.25) { const cw = q[3] * Math.sqrt(Math.max(0, 1 - Math.pow(dx / 0.98, 2))), d = Math.abs(u - q[1] - 0.8 * Math.sin((s - q[0]) * 0.12)), e = smooth(1.02, 0.94, Math.abs(dx)); h -= smooth(cw + 1.1, cw - 0.7, d) * 0.85 * e; h += smooth(cw + 0.8, cw + 1.4, d) * (1 - smooth(cw + 1.4, cw + 3.4, d)) * 0.07 * e; } }
    if (sec.mg !== undefined) h = mgShape(sec, h, ty, s, u, x, z); return h;
  }
  jumbleH(x, z, s, u) { const r = Math.abs(gnoise(x * 0.021 + 40, z * 0.021 - 7)), a = Math.abs(u), m = smooth(0.09, 0.0, r) * smooth(5.5, 10, a); return m * (0.5 + 0.5 * vnoise(x * 0.8, z * 0.8)) * 1.1; }
  *fields() { // normal + trail coordinate texture, surface mask texture, height texture
    const { W, D, H, U, S, sec, T } = this, n = W * D, N16 = new Uint16Array(n * 4), M8 = new Uint8Array(n * 4), HT = new Float32Array(n); const g = (i, j) => { const v = H[clamp(j, 0, D - 1) * W + clamp(i, 0, W - 1)]; return v; };
    this.N3 = new Float32Array(n * 2);
    for (let j = 0; j < D; j++) { for (let i = 0; i < W; i++) {
      const k = j * W + i, h = H[k]; HT[k] = h === h ? h : 0; if (h !== h) { N16[k * 4 + 2] = _f2h(80); N16[k * 4 + 3] = _f2h(1); M8[k * 4 + 3] = 255; continue; } const q = (a, b) => (a === a ? a : b); const gx = (q(g(i + 1, j), h) - q(g(i - 1, j), h)) * 0.5, gz = (q(g(i, j + 1), h) - q(g(i, j - 1), h)) * 0.5, l = 1 / Math.hypot(gx, 1, gz);
      this.N3[k * 2] = -gx * l; this.N3[k * 2 + 1] = -gz * l; N16[k * 4] = _f2h(-gx * l); N16[k * 4 + 1] = _f2h(-gz * l); { const x9 = sec.mg === undefined ? -99 : S[k] - sec.mg; N16[k * 4 + 2] = _f2h(x9 > 0.8 && x9 < 64 ? 80 : clamp(U[k], -90, 90)); } N16[k * 4 + 3] = _f2h(1);
      const m = this.surf(this.x0 + i, this.z0 + j, S[k], U[k], l); M8[k * 4] = m.ice * 255; M8[k * 4 + 1] = m.wet * 255; M8[k * 4 + 2] = m.bare * 255; M8[k * 4 + 3] = 255 * this.sunVis(i, j, h);
    } if (j % 60 === 0) yield 0.55 + 0.15 * j / D; }
    const mk = (d, f, t, ifmt, lin) => { const x = new THREE.DataTexture(d, W, D, f, t); if (ifmt) x.internalFormat = ifmt; x.magFilter = lin ? THREE.LinearFilter : THREE.NearestFilter; x.minFilter = lin ? THREE.LinearFilter : THREE.NearestFilter; x.generateMipmaps = false; x.unpackAlignment = 1; x.needsUpdate = true; return x; };
    this.nTex = mk(N16, THREE.RGBAFormat, THREE.HalfFloatType, 'RGBA16F', true); this.mTex = mk(M8, THREE.RGBAFormat, THREE.UnsignedByteType, null, true); this.hTex = mk(HT, THREE.RedFormat, THREE.FloatType, 'R32F', false); this.M8 = M8;
  }
  sunVis(i, j, h) { const d = GU.uSunDir.value, l = Math.hypot(d.x, d.z), hx = d.x / l, hz = d.z / l, te = d.y / l; if (te > 3) return 1; const { W, D, H } = this; let v = 1; for (let q = 0, t = 2; q < 14 && t < 75; q++, t *= 1.32) { const a = Math.round(i + hx * t), b = Math.round(j + hz * t); if (a < 0 || b < 0 || a >= W || b >= D) break; const hh = H[b * W + a]; if (hh !== hh) break; v = Math.min(v, sat(0.5 + (h + 0.15 + te * t - hh) / (0.3 + t * 0.03))); if (v <= 0) break; } return v; }
  bakeTreeShade(list) { // long soft shadows for trees outside the live shadow map
    const d = GU.uSunDir.value, l = Math.hypot(d.x, d.z), hx = -d.x / l, hz = -d.z / l, te = d.y / l, { W, D } = this, A = new Float32Array(W * D).fill(1); for (const t of list) { const len = Math.min(46, t.h * 0.9 / Math.max(te, 0.05)); for (let q = 0.5; q < len; q += 0.8) { const r = t.r * (1 - q / len) * 0.8 + 0.35, cx = t.x + hx * q - this.x0, cz = t.z + hz * q - this.z0; for (let b = Math.floor(cz - r); b <= cz + r + 1; b++) for (let a = Math.floor(cx - r); a <= cx + r + 1; a++) { if (a < 0 || b < 0 || a >= W || b >= D) continue; const dd = Math.hypot(a - cx, b - cz); const v = 1 - 0.36 * sat(1.3 - dd / (r + 0.3)) * (1 - 0.4 * q / len); A[b * W + a] *= v; } } }
    const N = this.nTex.image.data; for (let k = 0; k < W * D; k++) N[k * 4 + 3] = _f2h(Math.max(0.05, A[k])); this.nTex.needsUpdate = true; }
  surf(x, z, s, u, ny) { // ice, wetness and bare ground as fractions
    const { sec } = this, a = Math.abs(u); let ice = 0, wet = 0, bare = 0; const n = fbm(x * 0.05 + 9, z * 0.05 + sec.seed, 4), B = sec.biome;
    if (B === 'river') ice = smooth(0.12, 0.34, n) * smooth(16, 11, a) * smooth(sec.hw, sec.hw + 2.5, a) * 0.9; if (B === 'bigriver') ice = smooth(0.18, 0.36, n) * 0.95; if (B === 'seaice') ice = smooth(0.10, 0.26, n);
    if (B === 'canyon') { ice = smooth(0.10, 0.30, fbm(s * 0.05, sec.seed, 3) + 0.05) * smooth(4.5, 2.0, a) * 0.95; bare = 0; }
    if (sec.id === 'BURN') bare = smooth(0.05, 0.40, n + 0.15 * gnoise(x * 0.5, z * 0.5)) * 0.85 * smooth(1.5, 4.0, a); else if (B !== 'canyon') bare = smooth(0.72, 0.5, ny);
    if (sec.id === 'NOME') ice = smooth(0.12, 0.32, n) * (s < sec.street - 60 ? 1 : 0);
    if (sec.water === 'overflow') { for (const q of OVERFLOW) { const r = Math.hypot((s - q[0]) / q[2], (u - q[1]) / q[3]) + 0.35 * fbm(x * 0.12, z * 0.12, 3); wet = Math.max(wet, smooth(1.0, 0.72, r)); } }
    if (sec.mg !== undefined) { const x9 = s - sec.mg; if (x9 > -16 && x9 < 128) { const [w1, w2] = mgWall(sec, x9, u), ing = x9 > w1 - 1 && x9 < w2 + 1 ? 1 : 0; ice *= 0; wet = 0; if (ing && a < 76) { const fl = mgFloor(sec, x9, u); ice = fl * 0.95; bare = Math.max(bare * (1 - fl), smooth(0.93, 0.80, ny) * (1 - fl)); } } }
    return { ice, wet, bare };
  }
  idx(x, z) { const i = clamp(Math.round(x - this.x0), 0, this.W - 1), j = clamp(Math.round(z - this.z0), 0, this.D - 1); return j * this.W + i; }
  h(x, z) { // exact triangle sample: the same surface the mesh draws
    const fx = clamp(x - this.x0, 0, this.W - 1.001), fz = clamp(z - this.z0, 0, this.D - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, W = this.W, H = this.H, k = j * W + i; const h00 = H[k], h10 = H[k + 1], h01 = H[k + W], h11 = H[k + W + 1];
    const r = a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b); return r === r ? r : this.far(x, z);
  }
  n(x, z, o) { const k = this.idx(x, z) * 2, nx = this.N3[k], nz = this.N3[k + 1]; return o.set(nx, Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz)), nz); }
  m(x, z) { const k = this.idx(x, z) * 4; return { ice: this.M8[k] / 255, wet: this.M8[k + 1] / 255, bare: this.M8[k + 2] / 255 }; }
  *meshes() {
    const { W, D, H } = this, C = 64; this.group = new THREE.Group(); this.tiles = []; const mat = snowMaterial(this, false); const cov = (i, j) => i >= 0 && j >= 0 && i < W && j < D && H[j * W + i] === H[j * W + i];
    let c = 0; for (let tj = 0; tj < D - 1; tj += C) { for (let ti = 0; ti < W - 1; ti += C) {
      const id = new Int32Array((C + 1) * (C + 1)).fill(-1), P = [], I = []; let mn = 1e9, mx = -1e9; const v = (a, b) => { const q = b * (C + 1) + a; if (id[q] < 0) { const h = H[(tj + b) * W + ti + a]; id[q] = P.length / 3; P.push(this.x0 + ti + a, h, this.z0 + tj + b); mn = Math.min(mn, h); mx = Math.max(mx, h); } return id[q]; };
      for (let b = 0; b < C; b++) for (let a = 0; a < C; a++) { const i = ti + a, j = tj + b; const k00 = cov(i, j), k10 = cov(i + 1, j), k01 = cov(i, j + 1), k11 = cov(i + 1, j + 1); if (k00 && k10 && k01) I.push(v(a, b), v(a, b + 1), v(a + 1, b)); if (k11 && k10 && k01) I.push(v(a + 1, b + 1), v(a + 1, b), v(a, b + 1)); }
      if (!I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); this.tiles.push(m);
    } if (c++ % 3 === 0) yield 0.70 + 0.08 * tj / D; }
    this.tileMat = mat; if (this.sec.biome === 'canyon') yield* buildCliffs(this); if (this.sec.mg !== undefined) yield* buildCliffs(this, mgCliff(this.sec, this.T)); yield* this.range();
  }
  *range() { // polar mesh: 12 m to 11 km, lowered under the corridor tiles so the two never fight
    const { pl, sec } = this, lo = GAME && GAME.touch, NA = lo ? 480 : 840, NR = lo ? 150 : 216, r0 = 10, r1 = 11500, P = new Float32Array((NA + 1) * NR * 3), Nn = new Float32Array((NA + 1) * NR * 3), Lt = new Float32Array((NA + 1) * NR), rad = r => r0 * Math.pow(r1 / r0, Math.pow(r / (NR - 1), 0.80)); const Hh = new Float32Array((NA + 1) * NR), Mk = new Float32Array((NA + 1) * NR);
    const inC = (x, z) => { const i = Math.round(x - this.x0), j = Math.round(z - this.z0); if (i < 0 || j < 0 || i >= this.W || j >= this.D) return 0; const h = this.H[j * this.W + i]; return h === h ? 1 : 0; };
    for (let r = 0; r < NR; r++) { const R = rad(r); for (let a = 0; a <= NA; a++) { const t = (a % NA) / NA * TAU, x = pl.x + Math.cos(t) * R, z = pl.z + Math.sin(t) * R, k = r * (NA + 1) + a; let h; if (inC(x, z)) { const e = 9; const deep = inC(x + e, z) + inC(x - e, z) + inC(x, z + e) + inC(x, z - e); h = this.h(x, z) - (deep === 4 ? 7 : 0.6); } else { h = this.far(x, z); Mk[k] = this._m; } Hh[k] = h; P[k * 3] = x; P[k * 3 + 1] = h; P[k * 3 + 2] = z; } if (r % 6 === 0) yield 0.78 + 0.14 * r / NR; }
    for (let r = 0; r < NR; r++) for (let a = 0; a <= NA; a++) { const k = r * (NA + 1) + a, am = (a + NA - 1) % NA, ap = (a + 1) % NA, rm = Math.max(0, r - 1), rp = Math.min(NR - 1, r + 1), A = r * (NA + 1) + am, B = r * (NA + 1) + ap, C2 = rm * (NA + 1) + a, D2 = rp * (NA + 1) + a; _a.set(P[B * 3] - P[A * 3], P[B * 3 + 1] - P[A * 3 + 1], P[B * 3 + 2] - P[A * 3 + 2]); _b.set(P[D2 * 3] - P[C2 * 3], P[D2 * 3 + 1] - P[C2 * 3 + 1], P[D2 * 3 + 2] - P[C2 * 3 + 2]); _c.crossVectors(_b, _a).normalize(); if (_c.y < 0) _c.negate(); Nn[k * 3] = _c.x; Nn[k * 3 + 1] = _c.y; Nn[k * 3 + 2] = _c.z; }
    // cast the sun across the range so ridges throw real blue shadows
    const sd = GU.uSunDir.value, hs = (x, z) => { const dx = x - pl.x, dz = z - pl.z, R = Math.hypot(dx, dz); if (R < r0 || R > r1) return -1e9; let lo = 0, hi = NR - 1; const fr = Math.pow(Math.log(R / r0) / Math.log(r1 / r0), 1 / 0.80) * (NR - 1), i = clamp(fr | 0, 0, NR - 2), t = fr - i; let an = Math.atan2(dz, dx) / TAU * NA; if (an < 0) an += NA; const a0 = an | 0, at = an - a0, g = (rr, aa) => Hh[rr * (NA + 1) + aa]; const a1 = Math.min(NA, a0 + 1); return lerp(lerp(g(i, a0), g(i, a1), at), lerp(g(i + 1, a0), g(i + 1, a1), at), t); };
    const tanEl = sd.y / Math.hypot(sd.x, sd.z), hx = sd.x / Math.hypot(sd.x, sd.z), hz = sd.z / Math.hypot(sd.x, sd.z);
    for (let r = 0; r < NR; r++) { const R = rad(r); for (let a = 0; a <= NA; a++) { const k = r * (NA + 1) + a; let v = 1; if (R > 220) { const x = P[k * 3], z = P[k * 3 + 2], h = P[k * 3 + 1] + 6; let d = R * 0.03 + 12; for (let q = 0; q < 26; q++) { const hh = hs(x + hx * d, z + hz * d), ray = h + tanEl * d; v = Math.min(v, sat(0.5 + (ray - hh) / (d * 0.035 + 8))); if (v <= 0) break; d *= 1.22; d += 14; } } Lt[k] = v; } if (r % 10 === 0) yield 0.92 + 0.07 * r / NR; }
    this.er = bakeRange(GAME.R, this, NA, NR, Hh, Mk, lo); yield 0.995;
    /* the drawn mesh is finer than the sampled one: a smooth curve through the samples, then the carving added in the vertex shader */
    const FA = NA * 2, rows = []; for (let r = 0; r < NR - 1; r++) { rows.push(r); if (rad(r) > 420) rows.push(r + 0.5); } rows.push(NR - 1); const FR = rows.length, W2 = FA + 1, fP = new Float32Array(W2 * FR * 3), fN = new Float32Array(W2 * FR * 3), fL = new Float32Array(W2 * FR), fE = new Float32Array(W2 * FR * 3), G2 = NA + 1, gh = (A, r, a) => A[clamp(r, 0, NR - 1) * G2 + ((a % NA) + NA) % NA], sp = t => t ? [1 / 48, 23 / 48, 23 / 48, 1 / 48] : [1 / 6, 2 / 3, 1 / 6, 0];
    for (let q = 0; q < FR; q++) { const rr = rows[q], r = Math.floor(rr), wr = sp(rr - r), R = rad(rr), far = smooth(270, 420, R), ev = Math.log(R / ER.r0) / Math.log(ER.r1 / ER.r0); for (let j = 0; j <= FA; j++) { const a = j >> 1, wa = sp(j & 1), k = q * W2 + j, t = (j % FA) / FA * TAU, lin = (A, c = 1, o = 0) => { const g = (y, x) => A[(clamp(y, 0, NR - 1) * G2 + ((x % NA) + NA) % NA) * c + o], f = rr - r, u = (j & 1) * 0.5; return lerp(lerp(g(r, a), g(r, a + 1), u), lerp(g(r + 1, a), g(r + 1, a + 1), u), f); }; let h = lin(Hh); if (far > 0) { let s = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) s += wr[y] * wa[x] * gh(Hh, r + y - 1, a + x - 1); h = lerp(h, s, far); } fP[k * 3] = pl.x + Math.cos(t) * R; fP[k * 3 + 1] = h; fP[k * 3 + 2] = pl.z + Math.sin(t) * R; for (let c = 0; c < 3; c++) fN[k * 3 + c] = lin(Nn, 3, c); fL[k] = lin(Lt); fE[k * 3] = j / FA; fE[k * 3 + 1] = ev; fE[k * 3 + 2] = lin(Mk) * far; } }
    const mat = rangeMaterial(this); const at = (arr, n) => new THREE.BufferAttribute(arr, n), pA = at(fP, 3), nA = at(fN, 3), lA = at(fL, 1), eA = at(fE, 3);
    this.rp = []; let cut = 0; while (cut < FR - 2 && rad(rows[cut]) < 950) cut++; let c0 = 0; while (c0 < cut - 1 && rad(rows[c0]) < 262) c0++; for (const [r0r, r1r, n, e] of [[0, c0, 1, 2], [c0, cut, 1, 1], [cut, FR - 1, 24, 1]]) for (let p = 0; p < n; p++) { const I = [], st = FA / n; for (let r = r0r; r < r1r; r++) for (let a = p * st; a < (p + 1) * st; a += e) { const k = r * W2 + a, k2 = k + W2; I.push(k, k + e, k2, k2, k + e, k2 + e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', pA); g.setAttribute('normal', nA); g.setAttribute('aLit', lA); g.setAttribute('aEr', eA); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -2; m.userData.a = n > 1 ? (p + 0.5) / n * TAU : null; this.rp.push(m); this.group.add(m); }
    this.rangeMat = mat; yield 1;
  }
  cullRange(cam) { if (!this.rp) return; cam.getWorldDirection(_a); const v = Math.atan2(_a.z, _a.x), h = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + 0.13 + 0.56, all = Math.abs(_a.y) > 0.6; for (const m of this.rp) if (m.userData.a !== null) m.visible = all || Math.abs(wrapPi(m.userData.a - v)) < h; }
  dispose() { if (this.er) this.er.dispose(); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const t of [this.nTex, this.mTex, this.hTex]) t && t.dispose(); }
}
const LEADS = mgShift(0, [[150, -9.5, 26, 3.6], [330, 10, 30, 3.8], [560, -10.5, 24, 3.4], [705, 9.5, 20, 3.2]]);
const OVERFLOW = mgShift(5, [[205, 1.2, 17, 3.0], [430, -1.5, 22, 3.4], [640, 0.6, 15, 3.2]]);
