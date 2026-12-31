// ---------------------------------------------------------------- 21 snow: scrolling depth stamps (96 m and 24 m), displaced near patch, one snow/ice/rock shader
let NOISE = null; const SU = { tA: { value: null }, tB: { value: null }, uCA: { value: new THREE.Vector4(0, 0, 96, 0) }, uCB: { value: new THREE.Vector4(0, 0, 36, 0) }, uPatch: { value: new THREE.Vector4(1e6, 1e6, 0, 0) }, uSC: { value: new THREE.Vector3(0, 0, 32) }, uBl: { value: [...Array(7)].map(() => new THREE.Vector4(0, 0, 0, 0)) } };
class Trench { // toroidal: a world point always maps to the same texel, so nothing swims when the window scrolls
  constructor(span, res) {
    this.span = span; this.res = res; this.tx = span / res; this.rt = new THREE.WebGLRenderTarget(res, res, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, stencilBuffer: false });
    this.cam = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10); this.cx = this.cz = null; this.q = 2; // window centre, scrolled in 2 m steps
  }
  tiles(ax, az, bx, bz, fn) { const s = this.span; for (let j = Math.floor(az / s); j <= Math.floor((bz - 1e-6) / s); j++) for (let i = Math.floor(ax / s); i <= Math.floor((bx - 1e-6) / s); i++) { const x0 = Math.max(ax, i * s), x1 = Math.min(bx, (i + 1) * s), z0 = Math.max(az, j * s), z1 = Math.min(bz, (j + 1) * s); if (x1 > x0 && z1 > z0) fn(i, j, x0, z0, x1, z1); } }
  draw(R, scene, ax, az, bx, bz, clear) { // render the stamp scene into one world rectangle
    const s = this.span, n = this.res; R.setRenderTarget(this.rt); this.tiles(ax, az, bx, bz, (i, j, x0, z0, x1, z1) => {
      const c = this.cam; c.left = i * s; c.right = (i + 1) * s; c.bottom = j * s; c.top = (j + 1) * s; c.updateProjectionMatrix(); const px = Math.round((x0 - i * s) / s * n), py = Math.round((z0 - j * s) / s * n), pw = Math.round((x1 - x0) / s * n), ph = Math.round((z1 - z0) / s * n);
      this.rt.scissorTest = true; this.rt.scissor.set(px, py, pw, ph); R.setRenderTarget(this.rt); if (clear) { R.setClearColor(0x000000, 0); R.clear(true, false, false); } R.render(scene, c); });
    this.rt.scissorTest = false; R.setRenderTarget(null);
  }
  scroll(R, x, z, oldScene) { const q = this.q, cx = Math.round(x / q) * q, cz = Math.round(z / q) * q, h = this.span / 2; if (this.cx === null || Math.abs(cx - this.cx) >= h || Math.abs(cz - this.cz) >= h) { this.cx = cx; this.cz = cz; this.draw(R, oldScene, cx - h, cz - h, cx + h, cz + h, true); return true; }
    if (cx === this.cx && cz === this.cz) return false; const ox = this.cx, oz = this.cz; this.cx = cx; this.cz = cz;
    if (cx > ox) this.draw(R, oldScene, ox + h, cz - h, cx + h, cz + h, true); else if (cx < ox) this.draw(R, oldScene, cx - h, cz - h, ox - h, cz + h, true);
    if (cz > oz) this.draw(R, oldScene, cx - h, oz + h, cx + h, cz + h, true); else if (cz < oz) this.draw(R, oldScene, cx - h, cz - h, cx + h, oz - h, true); return true; }
  live(R, scene) { const h = this.span / 2; this.draw(R, scene, this.cx - h, this.cz - h, this.cx + h, this.cz + h, false); }
}
const stampMat = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, uniforms: { uTx: { value: 0.02 } },
  vertexShader: 'attribute vec4 aS; varying vec4 vS; varying vec2 vUv; varying vec2 vW; void main(){ vS = aS; vUv = uv; vW = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, 0.0, 1.0); }',
  // aS: x depth in metres, y kind (0 runner, 1 bootie, 2 claw, 3 mat, 4 scuff), z half width, w seed
  fragmentShader: `uniform float uTx; varying vec4 vS; varying vec2 vUv; varying vec2 vW;
    float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
    void main(){ float d = vS.x, k = vS.y, w = vS.z; vec4 o = vec4(0.0); float n = vn(vW * 9.0 + vS.w), nf = vn(vW * 38.0);
      if (k < 0.5) { float x = abs(vUv.x - 0.5) * 2.0 * w; nf = vn(vW * min(38.0, 0.42 / uTx)); float hw = max(0.024, uTx * 0.80); float g = smoothstep(hw + max(0.014, uTx * 1.15), hw - max(0.004, uTx * 0.75), x); o.r = d * g * (0.84 + 0.16 * vn(vW * 3.0)); o.g = d * 0.55 * smoothstep(hw, hw + 0.022, x) * smoothstep(w, hw + 0.028, x) * (0.62 + 0.30 * vn(vW * 2.3 + 7.0) + 0.16 * nf * n); o.b = g; }
      else if (k < 1.5) { vec2 p = (vUv - 0.5) * 2.0; float r = length(p * vec2(1.0, 1.0) + (nf - 0.5) * 0.10); o.r = d * smoothstep(0.62, 0.42, r) * (0.8 + 0.4 * (vUv.y)); o.g = d * 0.6 * smoothstep(0.50, 0.66, r) * smoothstep(0.98, 0.70, r) * (0.3 + 0.9 * nf); }
      else if (k < 2.5) { float x = abs(vUv.x - 0.5) * 2.0 * w; float t = min(abs(x - 0.075), abs(x - 0.150)); float g = smoothstep(0.022 + uTx * 0.4, 0.004, t); o.r = d * g * (0.5 + n); o.g = d * 0.9 * smoothstep(w, 0.05, x) * nf * n; o.a = smoothstep(w, w * 0.7, x) * (0.3 + 0.7 * nf); }
      else if (k < 3.5) { float x = abs(vUv.x - 0.5) * 2.0 * w; float m = smoothstep(w, w * 0.8, x); o.r = d * m * (0.35 + 0.65 * vn(vec2(vUv.x * 60.0, vUv.y * 2.0))); o.g = d * 0.6 * smoothstep(w * 0.8, w * 0.9, x) * smoothstep(w, w * 0.92, x) * nf; o.a = m * 0.7; }
      else { vec2 p = (vUv - 0.5) * 2.0; float r = length(p) + (n - 0.5) * 0.5; o.g = d * smoothstep(0.95, 0.35, r) * nf; o.a = 0.5 * smoothstep(0.9, 0.3, r); }
      gl_FragColor = o; }` });
class Stamps { // a growable batch of quads in world xz (stored as x,y so the ortho camera looks straight on)
  constructor(max, dyn) { this.max = max; this.n = 0; this.g = new THREE.BufferGeometry(); this.p = new Float32Array(max * 12); this.u = new Float32Array(max * 8); this.s = new Float32Array(max * 16); const I = new Uint32Array(max * 6); for (let i = 0; i < max; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    const A = (a, n) => { const b = new THREE.BufferAttribute(a, n); if (dyn) b.setUsage(THREE.DynamicDrawUsage); return b; }; this.g.setAttribute('position', this.ap = A(this.p, 3)); this.g.setAttribute('uv', this.au = A(this.u, 2)); this.g.setAttribute('aS', this.as = A(this.s, 4)); this.g.setIndex(new THREE.BufferAttribute(I, 1)); this.mesh = new THREE.Mesh(this.g, stampMat()); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); }
  clear() { this.n = 0; }
  quad(ax, az, bx, bz, cx, cz, dx, dz, depth, kind, hw, seed) { if (this.n >= this.max) return; const i = this.n++, p = this.p, u = this.u, s = this.s, o = i * 12; p[o] = ax; p[o + 1] = az; p[o + 3] = bx; p[o + 4] = bz; p[o + 6] = cx; p[o + 7] = cz; p[o + 9] = dx; p[o + 10] = dz; u.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); for (let k = 0; k < 4; k++) { s[i * 16 + k * 4] = depth; s[i * 16 + k * 4 + 1] = kind; s[i * 16 + k * 4 + 2] = hw; s[i * 16 + k * 4 + 3] = seed; } }
  strip(x0, z0, x1, z1, hw, depth, kind, seed = 0) { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * hw, nz = dx / l * hw; this.quad(x0 - nx, z0 - nz, x0 + nx, z0 + nz, x1 - nx, z1 - nz, x1 + nx, z1 + nz, depth, kind, hw, seed); }
  pad(x, z, yaw, len, wid, depth, kind, seed = 0) { const c = Math.cos(yaw), s = Math.sin(yaw), ax = c * len, az = s * len, bx = -s * wid, bz = c * wid; this.quad(x - ax - bx, z - az - bz, x - ax + bx, z - az + bz, x + ax - bx, z + az - bz, x + ax + bx, z + az + bz, depth, kind, wid, seed); }
  flush() { this.ap.needsUpdate = this.au.needsUpdate = this.as.needsUpdate = true; this.g.setDrawRange(0, this.n * 6); return this; }
}
function oldTrail(world) { // the teams ahead have been through: their runner lines and paw prints are already in the snow
  const { T, sec } = world, r = mulberry(sec.seed * 31 + 7), teams = 8, S = new Stamps(Math.ceil((T.L + 130) * (teams * 2 + 26)) + 100, false), A = {}, B = {}; const dep = 0.014 + 0.018 * sec.snowDepth;
  for (let t = 0; t < teams; t++) { const ph = r() * 50, w = sec.hw * 0.62, sd = r() * 99; const uu = s => clamp(w * 1.25 * gnoise(s * 0.022 + ph, t * 3.7) + 0.25 * gnoise(s * 0.11, ph), -sec.hw * 0.8, sec.hw * 0.8);
    for (let s = -50; s < T.L + 70; s += 1.25) { for (const q of [-0.254, 0.254]) { T.at(s, uu(s) + q, A); T.at(s + 1.27, uu(s + 1.27) + q, B); S.strip(A.x, A.z, B.x, B.z, 0.085, dep * (0.55 + 0.45 * t / teams), 0, sd); } } }
  for (let s = -50; s < T.L + 70; s += 0.075) { const u = clamp((r() + r() - 1) * sec.hw * 0.95, -sec.hw, sec.hw); T.at(s, u, A); S.pad(A.x, A.z, A.h + (r() - 0.5) * 0.4, 0.10, 0.068, dep * (0.6 + r() * 0.9), 1, r() * 99); }
  return S.flush();
}
const SNOW_PARS = `
uniform sampler2D tN, tM, tNo, tA, tB; uniform vec4 uOrg, uCA, uCB, uPatch; uniform vec3 uSC; uniform float uSas, uHW, uDirt, uRock, uSnowW, uLamp; uniform vec3 uLP[4]; uniform vec4 uBl[7];
varying float vNear;
float sWet = 0.0, sIce = 0.0, sBk = 1.0, sSnow = 1.0, sSpark = 0.0; vec3 sN = vec3(0.0, 1.0, 0.0);
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 h23(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
vec4 trA(vec2 p){ float e = 1.0 - smoothstep(uCA.z * 0.42, uCA.z * 0.49, max(abs(p.x - uCA.x), abs(p.y - uCA.y))); return uCA.w * e * texture2D(tA, p / uCA.z); }
vec4 trB(vec2 p){ float e = 1.0 - smoothstep(uCB.z * 0.47, uCB.z * 0.49, max(abs(p.x - uCB.x), abs(p.y - uCB.y))); return vec4(e * uCB.w) * texture2D(tB, p / uCB.z); }
float relief(vec4 t){ return t.g - t.r; }
vec2 wrp(vec2 p){ return 0.34 * sin(p.yx * vec2(1.7, 1.45) + 1.3 * sin(p * 0.9)) + 0.10 * sin(p.yx * vec2(5.1, 4.3) + 2.0 * sin(p * 2.3)) + 0.035 * sin(p.yx * 13.0 + 3.0 * sin(p * 5.7)); }
vec2 crk(vec2 p){ vec2 g = floor(p), f = p - g; float a = 9.0, b = 9.0, id = 0.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)); vec3 h = h23(g + o + 71.0); vec2 d = o + 0.12 + 0.76 * h.xy - f; float l = length(d); if (l < a) { b = a; a = l; id = h.z; } else if (l < b) b = l; } return vec2((b - a) * 0.5, id); } // distance to the nearest fracture, and which plate
float glint(vec2 p, vec3 V, vec3 L, vec3 N, float dist){ // facets fixed in the snow, sized to about two pixels
  float s = 0.0; float lod = log2(max(dist, 1.5) * 0.9); float f = floor(lod), w = fract(lod);
  for (int i = 0; i < 2; i++) { float sc = 190.0 / exp2(f + float(i)); vec2 g = floor(p * sc); vec3 r = h23(g + float(i) * 17.0); vec3 fn = normalize(N + (r - 0.5) * 1.5); vec2 c = fract(p * sc) - 0.5; float a = pow(max(dot(fn, normalize(V + L)), 0.0), 900.0) * smoothstep(0.55, 0.1, length(c)); s += a * (i == 0 ? 1.0 - w : w); }
  return s; }
vec3 rockCol(vec3 p, vec3 n, out float bump){ vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; vec4 a = texture2D(tNo, p.zy * vec2(0.11, 0.16)), b = texture2D(tNo, p.xy * vec2(0.11, 0.16)), c = texture2D(tNo, p.xz * 0.12); vec4 t = a * w.x + b * w.z + c * w.y; vec4 a2 = texture2D(tNo, p.zy * vec2(0.42, 0.7)), b2 = texture2D(tNo, p.xy * vec2(0.42, 0.7)); vec4 t2 = a2 * w.x + b2 * w.z + c * w.y;
  float str = texture2D(tNo, vec2(p.y * 0.21 + t.r * 0.35, 0.37)).r; bump = t.r * 0.9 + t2.g * 0.6; vec3 col = mix(vec3(0.085, 0.078, 0.074), vec3(0.24, 0.215, 0.19), smoothstep(0.30, 0.72, t.r * 0.55 + str * 0.5)); col = mix(col, vec3(0.20, 0.13, 0.085), smoothstep(0.58, 0.74, t2.r) * 0.55); return col * (0.62 + 0.75 * t2.g); }
`;
const SNOW_FRAG = `
 vec2 P = vWP.xz; float dist = length(vWP - cameraPosition); vec2 uv = (P - uOrg.xy + 0.5) / uOrg.zw; vec4 tn = texture2D(tN, uv), tm = texture2D(tM, uv);
 #ifndef NEARP
  if (abs(P.x - uPatch.x) < uPatch.z - 0.03 && abs(P.y - uPatch.y) < uPatch.z - 0.03) discard;
 #endif
 vec3 N = normalize(vec3(tn.x, sqrt(max(0.02, 1.0 - tn.x * tn.x - tn.y * tn.y)), tn.y)); float lat = abs(tn.z), onT = 1.0 - smoothstep(uHW * 0.75, uHW + 0.35, lat);
 vec2 wd = normalize(uWind + 1e-4); vec2 q = vec2(dot(P, wd), dot(P, vec2(-wd.y, wd.x)));
 vec2 hy = vec2(0.83, -0.61) * vWP.y * smoothstep(0.10, 0.35, 1.0 - N.y); /* slide the texture plane with height so cliffs do not smear */ vec4 nA = texture2D(tNo, q * 0.055), nB = texture2D(tNo, q * 0.31 + 0.37 + hy * 0.31), nC = texture2D(tNo, (P + hy) * 1.7), nD = texture2D(tNo, P * 0.012 + 0.13); float far1 = 1.0 - smoothstep(18.0, 90.0, dist), far2 = 1.0 - smoothstep(5.0, 30.0, dist);
 vec2 rip = (nA.ba - 0.5) * 0.95 * uSas * (0.35 + 0.9 * nD.r) + (nB.ba - 0.5) * 0.62 * uSas * far1 * smoothstep(0.25, 0.65, nD.g + 0.12); rip = vec2(rip.x * wd.x - rip.y * wd.y, rip.x * wd.y + rip.y * wd.x);
 vec2 dn = rip * (1.0 - 0.85 * onT) + (nC.ba - 0.5) * 0.20 * far2 + (texture2D(tNo, P * 0.23).ba - 0.5) * 0.30 * far1 * (0.5 + onT * 0.5);
 // stamped relief: gradient of both scales
 vec4 a0 = trA(P), b0 = trB(P); float ea = uCA.z / 1024.0, eb = uCB.z / 1024.0; float useB = uCB.w * (1.0 - smoothstep(uCB.z * 0.28, uCB.z * 0.48, max(abs(P.x - uCB.x), abs(P.y - uCB.y))));
 vec2 ga = vec2(relief(trA(P + vec2(ea, 0.0))) - relief(trA(P - vec2(ea, 0.0))), relief(trA(P + vec2(0.0, ea))) - relief(trA(P - vec2(0.0, ea)))) / (2.0 * ea);
 vec2 gb = vec2(relief(trB(P + vec2(eb, 0.0))) - relief(trB(P - vec2(eb, 0.0))), relief(trB(P + vec2(0.0, eb))) - relief(trB(P - vec2(0.0, eb)))) / (2.0 * eb);
 vec4 tr = mix(a0, b0, useB); vec2 gr = mix(ga * 1.75, gb, useB); dn -= gr * 1.15;
 float ice = tm.r, wet = tm.g, bare = tm.b; float brk = nB.r * 0.6 + nC.g * 0.4;
 ice = smoothstep(0.42, 0.60, ice * 0.95 + (nA.r - 0.5) * 0.35 + (brk - 0.5) * 0.25 - onT * 0.10); wet = smoothstep(0.35, 0.55, wet + (nB.r - 0.5) * 0.3);
 bare = smoothstep(0.42, 0.58, bare + (brk - 0.5) * 0.55 - onT * 0.6); float steep = 1.0 - N.y; float rk = bare * uRock;
 // snow
 vec3 snow = vec3(0.865, 0.885, 0.915) * (0.965 + 0.07 * nD.r); snow *= 1.0 - onT * (0.085 + 0.12 * nB.r); snow = mix(snow, snow * vec3(0.985, 0.99, 1.0), onT); snow = mix(snow, vec3(0.80, 0.80, 0.78), onT * uDirt * smoothstep(0.55, 0.8, nC.r)); snow *= 1.0 - clamp(tr.r * 3.2, 0.0, 0.22); snow = mix(snow, vec3(0.90, 0.92, 0.95), clamp(tr.g * 12.0, 0.0, 1.0) * 0.6);
 float rough = mix(0.92, 0.62, onT * 0.6); rough = mix(rough, 0.34, tr.b * 0.75); vec3 col = snow; sSnow = 1.0;
 // rock with snow caught on every ledge
 if (rk > 0.01) { float bm; vec3 rc = rockCol(vWP, N, bm); float e2 = 0.0; vec3 rn = normalize(N + vec3(dFdx(bm), 0.0, dFdy(bm)) * 0.0); vec2 bg = (texture2D(tNo, vWP.xy * 0.16 + vWP.zz * 0.11).ba - 0.5); float ledge = smoothstep(0.50, 0.78, N.y + bg.y * 0.75 + (bm - 0.75) * 0.40); col = mix(col, mix(rc, snow, ledge), rk); dn = mix(dn, bg * 1.7, rk * (1.0 - ledge)); rough = mix(rough, 0.9, rk); sSnow = 1.0 - rk * (1.0 - ledge); }
 else if (bare > 0.01) { vec3 g = mix(vec3(0.17, 0.125, 0.075), vec3(0.37, 0.29, 0.165), nC.r); g = mix(g, vec3(0.13, 0.085, 0.055), smoothstep(0.45, 0.7, nB.r)); float cap = smoothstep(0.52, 0.66, nC.g * 0.55 + nB.g * 0.5); col = mix(col, mix(g, snow, cap), bare); dn += (nC.ba - 0.5) * 1.3 * bare * far1; rough = mix(rough, 0.95, bare); sSnow = 1.0 - bare * (1.0 - cap); }
 // ice: dark, clear, cracked, with snow snakes drifting over it
 if (ice > 0.01) { vec3 V9 = normalize(cameraPosition - vWP); vec2 par = V9.xz / max(V9.y, 0.12), wp = P + wrp(P); float px9 = dist * 0.0020; vec2 v1 = crk(wp * 0.17), v2 = crk(wp * 0.71 + 3.7), v3 = crk((wp - par * 0.10) * 0.17); float e1 = v1.x / 0.17, e2 = v2.x / 0.71;
  float w1 = 0.016 + 0.040 * smoothstep(0.35, 0.8, nA.g), l1 = smoothstep(w1 + px9, w1 * 0.4, e1) * min(1.0, 2.2 * w1 / (w1 + px9)), l2 = smoothstep(0.012 + px9, 0.004, e2) * min(1.0, 0.020 / (0.010 + px9)) * step(0.42, v2.y), wall = exp(-v3.x / 0.17 * 5.5) * step(0.25, v3.y);
  float deep = smoothstep(0.30, 0.72, nA.r * 0.7 + v1.y * 0.3), bubl = smoothstep(0.60, 0.80, texture2D(tNo, (P - par * 0.16) * 1.1).g) * smoothstep(0.45, 0.65, nB.g) * far1; vec3 ic = mix(vec3(0.008, 0.050, 0.070), vec3(0.030, 0.215, 0.265), deep); ic += vec3(0.10, 0.30, 0.34) * wall * 0.55; ic = mix(ic, vec3(0.55, 0.78, 0.84), bubl * 0.38); ic = mix(ic, vec3(0.74, 0.90, 0.96), clamp(l1 * 0.85 + l2 * 0.45, 0.0, 1.0));
  float dst = smoothstep(0.545, 0.595, texture2D(tNo, q * vec2(0.036, 0.085) + 0.2).r + 0.03 * nC.g), skf = 0.16 * smoothstep(0.35, 0.60, texture2D(tNo, q * vec2(0.12, 0.40)).r); ic = mix(ic, snow, max(dst, skf)); col = mix(col, ic, ice); rough = mix(rough, mix(0.07 + 0.10 * nC.r + 0.25 * l1, 0.8, dst), ice); dn *= 1.0 - 0.93 * ice * (1.0 - dst); dn += (nA.ba - 0.5) * 0.05 * ice; sIce = ice * (1.0 - dst); sSnow *= 1.0 - sIce; }
 if (wet > 0.01) { // overflow: river water standing on the ice. drowned snow near the rim, a dark mirror in the middle
  float mw = tm.g + (nB.r - 0.5) * 0.3, core = smoothstep(0.46, 0.86, mw), fl = smoothstep(0.50, 0.62, texture2D(tNo, P * 0.13 + 0.7).r * 0.65 + nB.g * 0.35) * (1.0 - core * 0.55); vec2 v1 = crk((P + wrp(P)) * 0.24); vec3 wc = mix(vec3(0.120, 0.200, 0.235), vec3(0.010, 0.030, 0.040), core); wc = mix(wc, vec3(0.17, 0.27, 0.31), fl * 0.75); wc += vec3(0.07, 0.13, 0.15) * exp(-v1.x / 0.24 * 4.0) * step(0.3, v1.y); wc = mix(wc, vec3(0.34, 0.46, 0.50), smoothstep(0.030 + dist * 0.0022, 0.004, v1.x / 0.24) * 0.55); float rim = smoothstep(0.36, 0.44, mw) * smoothstep(0.56, 0.46, mw); wc = mix(wc, vec3(0.50, 0.62, 0.68), rim * 0.65);
  float sd9 = smoothstep(0.545, 0.62, texture2D(tNo, q * vec2(0.045, 0.19) + 0.55).r + 0.06 * nC.g + 0.05 * nB.r) * (1.0 - core * 0.25); wc = mix(wc, snow * 0.96, sd9); fl = max(fl, sd9); // drifts lying on it
  col = mix(col, wc, wet); vec2 rp = texture2D(tNo, P * 0.16 + uTime * vec2(0.020, 0.013)).ba + texture2D(tNo, P * 0.55 - uTime * vec2(0.031, 0.017)).ba * 0.6 - 0.8; dn = mix(dn, rp * 0.055 * (1.0 - 0.6 * fl), wet); rough = mix(rough, mix(0.06, 0.22, fl), wet); dn += (vec2(texture2D(tNo, P * vec2(0.05, 0.05) + uTime * 0.004).ba) - 0.5) * 0.10 * wet; rough = mix(rough, 0.85, sd9 * wet); sWet = wet * (1.0 - 0.45 * fl) * (1.0 - 0.5 * rim) * (1.0 - sd9); sSnow *= 1.0 - wet; }
 N = normalize(vec3(N.x + dn.x * N.y, N.y, N.z + dn.y * N.y)); sN = N; diffuseColor.rgb = col;
 float inS = smoothstep(uSC.z * 0.90, uSC.z * 0.70, max(abs(P.x - uSC.x), abs(P.y - uSC.y))); sBk = mix(tm.a * tn.w, 1.0, inS);
`;
const SNOW_LIGHT = `#include <lights_fragment_end>
 {
#ifdef NEARP
 { float bo = 1.0; for (int i = 0; i < 7; i++) { vec2 bq = vWP.xz - uBl[i].xy; float bc = cos(uBl[i].z), bs = sin(uBl[i].z); bq = vec2(bq.x * bc + bq.y * bs, -bq.x * bs + bq.y * bc) / (i == 6 ? vec2(1.35, 0.42) : vec2(0.66, 0.27)); bo *= 1.0 - uBl[i].w * exp(-dot(bq, bq) * 1.5); } reflectedLight.indirectDiffuse *= bo; reflectedLight.directDiffuse *= mix(1.0, bo, 0.55); }
#endif
 reflectedLight.directDiffuse *= sBk; reflectedLight.directSpecular *= sBk; vec3 V = normalize(cameraPosition - vWP); float shd = sBk;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
   shd *= getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
  #endif
  // light bled through the pack: soft terminator, and a blue-green lift in the pits
  float nl = dot(sN, uSunDir); reflectedLight.directDiffuse += uSunCol * shd * sSnow * diffuseColor.rgb * 0.3183 * (smoothstep(-0.35, 0.35, nl) * 0.30 - max(nl, 0.0) * 0.06) * vec3(0.80, 0.94, 1.12);
  float fwd = pow(max(dot(-V, uSunDir), 0.0), 4.0); reflectedLight.directDiffuse += uSunCol * shd * sSnow * 0.055 * fwd * vec3(1.0, 0.93, 0.85);
  reflectedLight.directSpecular += uSunCol * shd * sSnow * glint(vWP.xz, V, uSunDir, sN, dist) * 9.0;
  if (uHeadOn > 0.5) { vec3 L = uHead - vWP; float ld = length(L); L /= ld; float cone = smoothstep(0.80, 0.95, dot(-L, uHeadDir)); reflectedLight.directSpecular += vec3(1.0, 0.95, 0.86) * sSnow * cone * glint(vWP.xz, V, L, sN, dist) * 22.0 / (1.0 + ld * ld * 0.05); }
  float gl = max(sIce, sWet); if (gl > 0.01) { vec3 R = reflect(-V, sN); R.y = abs(R.y); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(sN, V), 0.0), 3.4); float bk9 = smoothstep(0.13, 0.03, R.y + (texture2D(tNo, vWP.xz * vec2(0.021, 0.021)).r - 0.5) * 0.16); reflectedLight.indirectSpecular += mix(skyBase(R), uSkyHor * vec3(0.32, 0.40, 0.48), bk9 * 0.75) * mix(fr, min(1.0, fr * 1.5 + 0.05), sWet) * gl * 0.95; reflectedLight.indirectDiffuse *= 1.0 - 0.45 * gl; } }`;
function snowMaterial(world, near) {
  if (!NOISE) NOISE = makeNoiseTex(512); const s = world.sec; const u = Object.assign({ tN: { value: world.nTex }, tM: { value: world.mTex }, tH: { value: world.hTex }, tNo: { value: NOISE }, uOrg: { value: new THREE.Vector4(world.x0, world.z0, world.W, world.D) }, uSas: { value: 0.28 + 0.85 * s.sastrugi }, uHW: { value: s.hw }, uDirt: { value: 0.25 }, uRock: { value: s.id === 'BURN' ? 0 : 1 }, uGO: near ? near : { value: new THREE.Vector2() }, uLamp: { value: 0 }, uLP: { value: [V3(), V3(), V3(), V3()] }, uHead: GU.uHead, uHeadDir: GU.uHeadDir, uHeadOn: GU.uHeadOn, uSnowW: { value: 1 } }, SU);
  const m = std({ color: 0xffffff, roughness: 0.9 }, { key: near ? 'snownear' : 'snow', uniforms: u, vPars: near ? `uniform sampler2D tH; uniform sampler2D tA, tB; uniform vec4 uOrg, uCA, uCB, uPatch; uniform vec2 uGO; varying float vNear;
      float ht(ivec2 c){ return texelFetch(tH, clamp(c, ivec2(0), ivec2(uOrg.zw) - 1), 0).r; }
      float terr(vec2 p){ vec2 f = p - uOrg.xy; ivec2 c = ivec2(floor(f)); f = fract(f); float a = ht(c), b = ht(c + ivec2(1, 0)), d = ht(c + ivec2(0, 1)), e = ht(c + ivec2(1, 1)); return f.x + f.y < 1.0 ? a + (b - a) * f.x + (d - a) * f.y : e + (d - e) * (1.0 - f.x) + (b - e) * (1.0 - f.y); }
      vec4 trv(sampler2D t, vec2 p, vec4 c){ float e = 1.0 - smoothstep(c.z * 0.47, c.z * 0.49, max(abs(p.x - c.x), abs(p.y - c.y))); return e * c.w * textureLod(t, p / c.z, 0.0); }` : 'varying float vNear;',
    fPars: (near ? '#define NEARP\n' : '') + SNOW_PARS + ' uniform vec3 uHead, uHeadDir; uniform float uHeadOn;',
    v: near ? [['#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);'], ['#include <begin_vertex>', `vec2 gp = position.xz + uGO; float ed = 1.0 - smoothstep(uPatch.z - 1.2, uPatch.z - 0.15, max(abs(gp.x - uPatch.x), abs(gp.y - uPatch.y))); vec4 tb = trv(tB, gp, uCB) * 0.32 + (trv(tB, gp + vec2(0.10, 0.05), uCB) + trv(tB, gp + vec2(-0.05, 0.10), uCB) + trv(tB, gp + vec2(-0.10, -0.05), uCB) + trv(tB, gp + vec2(0.05, -0.10), uCB)) * 0.17, ta = trv(tA, gp, uCA); float ub = smoothstep(uCB.z * 0.48, uCB.z * 0.28, max(abs(gp.x - uCB.x), abs(gp.y - uCB.y))) * uCB.w; vec4 tt = mix(ta, tb, ub); vNear = 1.0; vec3 transformed = vec3(gp.x, terr(gp) + (tt.g - tt.r) * 0.7 * ed, gp.y);`]] : [['#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);'], ['#include <begin_vertex>', 'vNear = 0.0; vec3 transformed = position;']],
    f: [['#include <map_fragment>', SNOW_FRAG], ['#include <roughnessmap_fragment>', 'float roughnessFactor = rough;'], ['#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(sN, 0.0)).xyz);'], ['#include <lights_fragment_end>', SNOW_LIGHT], ['#include <fog_fragment>', `#ifdef USE_FOG
 { vec3 q9 = gl_FragColor.rgb; float L9 = distance(vWP, cameraPosition); gl_FragColor.rgb = mix(aerial(q9, vWP, cameraPosition), q9, 0.40 * uWhite * smoothstep(70.0, 18.0, L9)); }
#endif`]] });
  m.extensions = { derivatives: true }; return m;
}
class NearPatch { // 14 cm grid that rides with the team; its vertices stay locked to world cells
  constructor(world, size, cell) { this.cell = cell; const n = Math.round(size / cell), P = new Float32Array((n + 1) * (n + 1) * 3), I = new Uint32Array(n * n * 6); this.half = n * cell / 2; let k = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { P[k++] = i * cell - this.half; P[k++] = 0; P[k++] = j * cell - this.half; } k = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.set([a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2], k); k += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); this.go = { value: new THREE.Vector2() }; this.mesh = new THREE.Mesh(g, snowMaterial(world, this.go)); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; }
  move(x, z) { const c = this.cell; x = Math.round(x / c) * c; z = Math.round(z / c) * c; this.go.value.set(x, z); SU.uPatch.value.set(x, z, this.half, 1); }
}
function rangeMaterial(world) {
  const s = world.sec, forest = { river: 0.75, hill: 0.8, canyon: 0.45, roll: s.id === 'BURN' ? 0.35 : s.id === 'PORTAGE' ? 0.3 : 0.8, bigriver: 0.7, seaice: 0, coast: 0 }[s.biome];
  return std({ color: 0xffffff, roughness: 0.95 }, { key: 'range', uniforms: { tNo: { value: NOISE }, tEr: { value: world.er.out.texture }, tDs: { value: world.er.dsp.texture }, uFor: { value: forest }, uTL: { value: world.pl.y + 190 }, uOrg: { value: new THREE.Vector4(world.x0, world.z0, world.W, world.D) } }, vPars: 'attribute float aLit; attribute vec3 aEr; uniform sampler2D tDs; varying vec3 vEr; varying float vLit; varying vec3 vGN;', fPars: 'varying vec3 vEr; uniform sampler2D tEr; varying float vLit; varying vec3 vGN; uniform sampler2D tNo; uniform float uFor, uTL; float rLit = 1.0, rEr = 1.0; vec3 rN; float spur(vec2 q){ q += (texture2D(tNo, q * 0.0004).rg - 0.5) * 500.0; return (1.0 - abs(texture2D(tNo, q * 0.00062).r * 2.0 - 1.0)) + 0.45 * (1.0 - abs(texture2D(tNo, q * 0.0017 + 0.3).r * 2.0 - 1.0)); }',
    v: [['#include <begin_vertex>', 'vLit = aLit; vGN = normal; vEr = aEr; vec3 transformed = position; if (aEr.z > 0.0) transformed.y += textureLod(tDs, aEr.xy, 0.0).r * smoothstep(0.0, 0.25, aEr.z);']],
    f: [['#include <map_fragment>', `{ vec3 p = vWP; vec3 n = normalize(vGN); float dist = length(p - cameraPosition); vec4 a = texture2D(tNo, p.xz * 0.0011), b = texture2D(tNo, p.xz * 0.0047 + 0.3), e = texture2D(tNo, p.xz * 0.02);
        float st = 1.0 - n.y; float vb = smoothstep(0.10, 0.30, st); vec2 pv = vec2(p.x * 0.78 + p.z * 0.62, p.y * 0.8), ph = vec2(p.x * -0.62 + p.z * 0.78, p.y * 0.8); float wv = smoothstep(0.35, 0.65, abs(n.x * 0.78 + n.z * 0.62) / max(length(n.xz), 1e-3)); vec4 r1 = mix(texture2D(tNo, p.xz * 0.0031 + 0.17), mix(texture2D(tNo, pv * 0.0031), texture2D(tNo, ph * 0.0031), wv), vb), r2 = mix(texture2D(tNo, p.xz * 0.0125 + 0.61), mix(texture2D(tNo, pv * 0.0125), texture2D(tNo, ph * 0.0125), wv), vb); vec2 dn = (a.ba - 0.5) * 0.7 + (b.ba - 0.5) * 0.7 * smoothstep(6200.0, 900.0, dist) + (r2.ba - 0.5) * 0.14 * smoothstep(3200.0, 500.0, dist); n = normalize(n + vec3(dn.x, 0.0, dn.y) * (0.22 + st * 1.5)); { float e = 14.0 + dist * 0.004; vec2 q = p.xz; float h0 = spur(q); vec2 gd = vec2(spur(q + vec2(e, 0.0)) - h0, spur(q + vec2(0.0, e)) - h0) / e; n = normalize(n - vec3(gd.x, 0.0, gd.y) * 150.0 * smoothstep(0.03, 0.22, st) * smoothstep(250.0, 1400.0, dist)); }
        float rib = 1.0 - abs(r1.r * 2.0 - 1.0); float rock = smoothstep(0.30, 0.52, st * 1.05 + (1.0 - n.y) * 0.18 + (r1.g - 0.5) * 0.30 + (r2.r - 0.5) * 0.10 + (rib - 0.7) * 0.16 - max(vGN.y - 0.8, 0.0)); vec3 col = mix(vec3(0.86, 0.885, 0.92), mix(vec3(0.10, 0.096, 0.10), vec3(0.235, 0.215, 0.20), r2.g), rock * 0.92);
        float mk = smoothstep(0.02, 0.35, vEr.z); if (mk > 0.0) { vec4 er = texture2D(tEr, vEr.xy); vec3 en; en.xz = er.xy * 2.0 - 1.0; en.y = sqrt(max(1.0 - dot(en.xz, en.xz), 0.01)); float es = length(en.xz) / en.y, rb = er.a - 0.5; vec3 en2 = normalize(en + vec3((r2.b - 0.5) * 0.10 + (b.b - 0.5) * 0.2, 0.0, (r2.a - 0.5) * 0.10 + (b.a - 0.5) * 0.2) * smoothstep(5200.0, 500.0, dist));
          float str = texture2D(tNo, vec2(p.y * 0.016 + (r1.r - 0.5) * 0.5, (p.x + p.z) * 0.0007)).r; float rk = smoothstep(0.92, 1.30, es + rb * 1.5 + (r2.r - 0.5) * 0.25 + (r1.g - 0.5) * 0.6 + (str - 0.5) * 0.45 - 0.10); vec3 rc = mix(vec3(0.060, 0.058, 0.064), vec3(0.205, 0.180, 0.165), clamp(str * 0.9 + (r2.g - 0.5) * 0.9, 0.0, 1.0)); { float al = p.x * 0.7 + p.z * 0.7, wy = p.y + (r1.g - 0.5) * 60.0 + al * 0.10; float lg = texture2D(tNo, vec2(al * 0.0016, wy * 0.0125)).r * 0.6 + texture2D(tNo, vec2(al * 0.0041 + 0.4, wy * 0.034)).g * 0.4; rc = mix(rc, vec3(0.80, 0.83, 0.88), smoothstep(0.50, 0.60, lg - rb * 0.35 + (1.15 - es) * 0.10) * mix(0.85, 0.45, smoothstep(800.0, 5000.0, dist))); }
          vec3 sc = mix(vec3(0.86, 0.885, 0.925), vec3(0.80, 0.845, 0.91), smoothstep(0.0, -0.25, rb)); col = mix(col, mix(sc, rc, rk), mk); n = normalize(mix(n, en2, mk)); rEr = mix(1.0, er.b, mk); }
        float tl = smoothstep(uTL + 70.0, uTL - 60.0, p.y + (a.r - 0.5) * 160.0); float den = smoothstep(0.30, 0.55, b.r * 0.6 + a.g * 0.35 + 0.12); float sp = smoothstep(0.34, 0.62, e.g * 0.65 + texture2D(tNo, p.xz * vec2(0.055, 0.055)).g * 0.45); float f = uFor * tl * den * mix(sp, 0.72, smoothstep(700.0, 2600.0, dist)) * mix(1.0 - smoothstep(0.10, 0.24, st), 1.0, smoothstep(900.0, 2200.0, dist)); col = mix(col, vec3(0.045, 0.058, 0.055), f * 0.92);
        diffuseColor.rgb = col; rN = n; rLit = vLit; }`], ['#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(rN, 0.0)).xyz);'], ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= rLit * rEr; reflectedLight.indirectDiffuse *= mix(0.72, 1.0, rEr); reflectedLight.directSpecular *= 0.0;']] });
}
