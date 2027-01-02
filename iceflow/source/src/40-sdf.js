// ---------------------------------------------------------------- 40 implicit bodies -> one skinned surface (surface nets)
function rcone(a, b, r1, r2, o = {}) { // round cone; o.sz/sy squash the section; g = kin group; bone = owner
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = Math.max(1e-9, bx * bx + by * by + bz * bz), rr = r1 - r2, a2 = l2 - rr * rr;
  return Object.assign({ a, b, bx, by, bz, l2, il2: 1 / l2, rr, a2: Math.max(a2, 1e-9), r1, r2, sz: 1, sy: 1, g: 0, bone: 0, fur: 0.01, comb: [-1, -0.3, 0], shade: 0.5, k: 0.03 }, o);
}
function primD(p, x, y, z) {
  const cx = p.a[0], cy = p.a[1], cz = p.a[2];
  let px = x - cx, py = y - cy, pz = z - cz; let sc = 1;
  if (p.sz !== 1) { const mz = cz + p.bz * sat((px * p.bx + py * p.by) * p.il2); pz = (z - mz) / p.sz + (mz - cz); sc = Math.min(sc, 0.5 + p.sz * 0.5); }
  if (p.sy !== 1) { py = py / p.sy; sc = Math.min(sc, p.sy); }
  const yy = px * p.bx + py * p.by + pz * p.bz, zz = yy - p.l2;
  const qx = px * p.l2 - p.bx * yy, qy = py * p.l2 - p.by * yy, qz = pz * p.l2 - p.bz * yy;
  const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * p.l2, z2 = zz * zz * p.l2;
  const k = Math.sign(p.rr) * p.rr * p.rr * x2; let d;
  if (Math.sign(zz) * p.a2 * z2 > k) d = Math.sqrt(x2 + z2) * p.il2 - p.r2;
  else if (Math.sign(yy) * p.a2 * y2 < k) d = Math.sqrt(x2 + y2) * p.il2 - p.r1;
  else d = (Math.sqrt(x2 * p.a2 * p.il2) + yy * p.rr) * p.il2 - p.r1;
  return d * sc;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function makeField(prims, groupJoin) { // smooth inside a kin group, then join groups with a small seam
  const ng = groupJoin.length, gd = new Float64Array(ng);
  return (x, y, z) => {
    gd.fill(1e3);
    for (let i = 0; i < prims.length; i++) { const p = prims[i], d = primD(p, x, y, z); gd[p.g] = gd[p.g] > 900 ? d : smin(gd[p.g], d, p.k); }
    let r = gd[0]; for (let g = 1; g < ng; g++) r = smin(r, gd[g], groupJoin[g]); return r;
  };
}
function surfaceNets(field, lo, hi, cell, opt = {}) {
  const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1;
  const F = new Float32Array(nx * ny * nz), S = 3; // coarse skip: only refine blocks near the surface
  F.fill(1);
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const d = field(lo[0] + (i + 1) * cell, lo[1] + (j + 1) * cell, lo[2] + (k + 1) * cell);
    const far = Math.abs(d) > cell * S * 1.9;
    for (let c = k; c < Math.min(nz, k + S); c++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++)
      F[(c * ny + b) * nx + a] = far ? d : field(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  const id = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, sx = 0, sy = 0, sz = 0, n = 0;
    const c = [F[id(i, j, k)], F[id(i + 1, j, k)], F[id(i, j + 1, k)], F[id(i + 1, j + 1, k)], F[id(i, j, k + 1)], F[id(i + 1, j, k + 1)], F[id(i, j + 1, k + 1)], F[id(i + 1, j + 1, k + 1)]];
    for (let q = 0; q < 8; q++) if (c[q] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
    const E = (a, b, ax, ay, az, dx, dy, dz) => { if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); sx += ax + dx * t; sy += ay + dy * t; sz += az + dz * t; n++; } };
    E(0, 1, 0, 0, 0, 1, 0, 0); E(2, 3, 0, 1, 0, 1, 0, 0); E(4, 5, 0, 0, 1, 1, 0, 0); E(6, 7, 0, 1, 1, 1, 0, 0);
    E(0, 2, 0, 0, 0, 0, 1, 0); E(1, 3, 1, 0, 0, 0, 1, 0); E(4, 6, 0, 0, 1, 0, 1, 0); E(5, 7, 1, 0, 1, 0, 1, 0);
    E(0, 4, 0, 0, 0, 0, 0, 1); E(1, 5, 1, 0, 0, 0, 0, 1); E(2, 6, 0, 1, 0, 0, 0, 1); E(3, 7, 1, 1, 0, 0, 0, 1);
    vid[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + sx / n) * cell, lo[1] + (j + sy / n) * cell, lo[2] + (k + sz / n) * cell);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[id(i, j, k)] < 0;
    if (s !== (F[id(i + 1, j, k)] < 0)) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !s);
    if (s !== (F[id(i, j + 1, k)] < 0)) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !s);
    if (s !== (F[id(i, j, k + 1)] < 0)) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !s);
  }
  const pos = new Float32Array(P), nor = new Float32Array(P.length), e = cell * 0.35;
  for (let it = 0; it < 3; it++) for (let v = 0; v < pos.length; v += 3) { // pull each vertex onto the exact surface; read the gradient as the normal
    const x = pos[v], y = pos[v + 1], z = pos[v + 2], d = field(x, y, z);
    let gx = field(x + e, y, z) - field(x - e, y, z), gy = field(x, y + e, z) - field(x, y - e, z), gz = field(x, y, z + e) - field(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; const st = clamp(d, -cell * 0.6, cell * 0.6) * (it < 2 ? 0.9 : 0);
    pos[v] -= gx * st; pos[v + 1] -= gy * st; pos[v + 2] -= gz * st; nor[v] = gx; nor[v + 1] = gy; nor[v + 2] = gz;
  }
  return { pos, nor, idx: new Uint32Array(I), n: pos.length / 3 };
}
// Attributes from the primitives: skin weights by closeness, fur length, comb direction, shade.
function skinFromPrims(m, prims, o = {}) {
  const n = m.n, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), fur = new Float32Array(n * 4), grp = new Uint8Array(n), D = new Float64Array(prims.length);
  for (let v = 0; v < n; v++) {
    const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; let dm = 1e9, best = 0;
    for (let i = 0; i < prims.length; i++) { D[i] = primD(prims[i], x, y, z); if (D[i] < dm) { dm = D[i]; best = i; } }
    const g0 = prims[best].g, W = new Map(); let fl = 0, cx = 0, cy = 0, cz = 0, sh = 0, ws = 0;
    for (let i = 0; i < prims.length; i++) {
      const p = prims[i], same = p.g === g0; if (!same && p.g !== 0 && g0 !== 0) continue; // never borrow across limbs
      const tau = (p.tau || 0.02) * (same ? 1 : 0.8), w = Math.exp(-(D[i] - dm) / tau); if (w < 0.002) continue;
      W.set(p.bone, (W.get(p.bone) || 0) + w); fl += w * p.fur; cx += w * p.comb[0]; cy += w * p.comb[1]; cz += w * p.comb[2] * Math.sign(z || 1); sh += w * p.shade; ws += w;
    }
    const L = [...W.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4); let s = 0; for (const q of L) s += q[1];
    for (let q = 0; q < 4; q++) { si[v * 4 + q] = L[q] ? L[q][0] : 0; sw[v * 4 + q] = L[q] ? L[q][1] / s : 0; }
    // comb: tangent part only
    const nx = m.nor[v * 3], ny = m.nor[v * 3 + 1], nz = m.nor[v * 3 + 2]; const dt = cx * nx + cy * ny + cz * nz; cx -= dt * nx; cy -= dt * ny; cz -= dt * nz; const cl = Math.hypot(cx, cy, cz) || 1;
    fur[v * 4] = cx / cl; fur[v * 4 + 1] = cy / cl; fur[v * 4 + 2] = cz / cl; fur[v * 4 + 3] = fl / ws; m.shade = m.shade || new Float32Array(n); m.shade[v] = sh / ws; grp[v] = g0;
  }
  m.si = si; m.sw = sw; m.fur = fur; m.grp = grp; return m;
}
function toGeo(m, G0 = THREE.BufferGeometry) {
  const g = new G0(); g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(m.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(m.sw, 4));
  g.setAttribute('aFur', new THREE.BufferAttribute(m.fur, 4)); g.setAttribute('aReg', new THREE.BufferAttribute(m.reg, 4)); g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  g.boundingSphere = new THREE.Sphere(V3(0, 0.4, 0), 1.3); return g;
}
function mergeSkin(list) { // concatenate meshes sharing one skeleton
  let n = 0, k = 0; for (const m of list) { n += m.n; k += m.idx.length; }
  const r = { n, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), si: new Uint16Array(n * 4), sw: new Float32Array(n * 4), fur: new Float32Array(n * 4), reg: new Float32Array(n * 4), idx: new Uint32Array(k) };
  let o = 0, q = 0; for (const m of list) { r.pos.set(m.pos, o * 3); r.nor.set(m.nor, o * 3); r.si.set(m.si, o * 4); r.sw.set(m.sw, o * 4); r.fur.set(m.fur, o * 4); r.reg.set(m.reg, o * 4); for (let i = 0; i < m.idx.length; i++) r.idx[q++] = m.idx[i] + o; o += m.n; }
  return r;
}
function faceOut(p, n, I) { // wind every triangle to agree with its vertex normals
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; const d = (uy * vz - uz * vy) * (n[a] + n[b] + n[c]) + (uz * vx - ux * vz) * (n[a + 1] + n[b + 1] + n[c + 1]) + (ux * vy - uy * vx) * (n[a + 2] + n[b + 2] + n[c + 2]); if (d < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } } return I; }
function furIndex(m, coat) { // shells only where there is fur to grow
  const I = []; for (let i = 0; i < m.idx.length; i += 3) { let k = 0; for (let q = 0; q < 3; q++) { const v = m.idx[i + q]; const L = m.fur[v * 4 + 3] * (1 - (coat ? m.reg[v * 4 + 2] : 0)) * (m.reg[v * 4] < 0.5 && m.pos[v * 3 + 1] < 0.13 ? 0 : 1); if (L > 0.0012) k = 1; } if (k) I.push(m.idx[i], m.idx[i + 1], m.idx[i + 2]); } return new THREE.BufferAttribute(new Uint32Array(I), 1); }
let FUR3D = null;
function furTexture() { // 64^3 tile: R fine strands (jittered cells), G clumps
  if (FUR3D) return FUR3D;
  const N = 64, D = new Uint8Array(N * N * N * 2), cells = (C, seed) => { const A = new Float32Array(C * C * C * 4); const r = mulberry(seed); for (let i = 0; i < A.length; i++) A[i] = r(); return A; };
  const C1 = 16, C2 = 5, A1 = cells(C1, 7), A2 = cells(C2, 11);
  const ev = (A, C, x, y, z) => { const X = x * C, Y = y * C, Z = z * C, xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z); let b = 9, id = 0;
    for (let c = -1; c <= 1; c++) for (let bq = -1; bq <= 1; bq++) for (let a = -1; a <= 1; a++) { const i = (((zi + c + C) % C) * C + (yi + bq + C) % C) * C + (xi + a + C) % C; const dx = xi + a + A[i * 4] - X, dy = yi + bq + A[i * 4 + 1] - Y, dz = zi + c + A[i * 4 + 2] - Z, d = dx * dx + dy * dy + dz * dz; if (d < b) { b = d; id = A[i * 4 + 3]; } }
    return [Math.sqrt(b), id]; };
  let q = 0; for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = ev(A1, C1, i / N, j / N, k / N), b = ev(A2, C2, i / N, j / N, k / N);
    D[q++] = 255 * sat((1.05 - a[0] * 1.35) * (0.62 + 0.38 * a[1])); D[q++] = 255 * sat(1 - b[0] * 0.95);
  }
  const t = new THREE.DataTexture3D(D, N, N, N); t.format = THREE.RGFormat; t.internalFormat = 'RG8'; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return FUR3D = t;
}
