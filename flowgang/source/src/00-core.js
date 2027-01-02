// ---------------------------------------------------------------- 00 core: maths, seeded noise, shared uniforms
const TAU = Math.PI * 2, G = 9.81, DEG = Math.PI / 180;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrapPi = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const fract = x => x - Math.floor(x);
function mulberry(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.get = () => a; f.set = v => { a = v >>> 0; };
  return f;
}
const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y) { // value noise, quintic, -1..1
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
const GRX = new Float64Array(4096), GRY = new Float64Array(4096); for (let i = 0; i < 4096; i++) { GRX[i] = Math.cos(i / 4096 * Math.PI * 2); GRY[i] = Math.sin(i / 4096 * Math.PI * 2); }
const grad9 = (ix, iy, dx, dy) => { let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = (h ^ (h >>> 16)) >>> 20; return GRX[h] * dx + GRY[h] * dy; };
function gnoise(x, y) { // gradient noise, about -1..1. the gradients come from a table, so no trigonometry here
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = grad9(xi, yi, xf, yf), b = grad9(xi + 1, yi, xf - 1, yf), c = grad9(xi, yi + 1, xf, yf - 1), d = grad9(xi + 1, yi + 1, xf - 1, yf - 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 1.5;
}
function fbm(x, y, o = 5, lac = 2.03, gain = 0.5) { let s = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { s += a * gnoise(x, y); n += a; a *= gain; x = x * lac + 17.3; y = y * lac - 9.1; } return s / n; }
function ridged(x, y, o = 6) { let s = 0, a = 0.5, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(gnoise(x, y)); n *= n; n *= w; w = sat(n * 1.9); s += n * a; a *= 0.5; x = x * 2.03 + 31.7; y = y * 2.03 - 11.9; } return s; }

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sRGB = hex => new THREE.Color(hex).convertSRGBToLinear();

// Uniforms every material shares. One object, so a change here reaches all of them.
const GU = {
  uTime: { value: 0 }, uSunDir: { value: V3(0.6, 0.25, 0.5).normalize() }, uSunCol: { value: V3(1, 0.9, 0.75) },
  uSkyZen: { value: V3(0.1, 0.22, 0.5) }, uSkyHor: { value: V3(0.6, 0.7, 0.85) }, uSkyWarm: { value: V3(1, 0.6, 0.3) },
  uFogDen: { value: 0.00025 }, uFogH: { value: 0.02 }, uFogBase: { value: 0 }, uFogNear: { value: 0 }, uWhite: { value: 0 },
  uWind: { value: new THREE.Vector2(1, 0) }, uGust: { value: 0.3 }, uCamPos: { value: V3() }, uNight: { value: 0 },
  uSnowAmb: { value: V3(0.4, 0.5, 0.7) }, uHead: { value: V3() }, uHeadDir: { value: V3(1, 0, 0) }, uHeadOn: { value: 0 }
}; GU.uHLP = GU.uHead; GU.uHLD = GU.uHeadDir; GU.uHLO = GU.uHeadOn;
const GLSL_SKYFOG = `
uniform float uTime; uniform vec3 uSunDir, uSunCol, uSkyZen, uSkyHor, uSkyWarm; uniform float uFogDen, uFogH, uFogBase, uFogNear, uWhite, uNight, uGust; uniform vec2 uWind; uniform vec3 uHLP, uHLD; uniform float uHLO;
vec3 skyBase(vec3 d){
  float y = max(d.y, 0.0);
  float hz = exp(-y * 5.2);
  vec3 c = mix(uSkyZen, uSkyHor, hz);
  float s = max(dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), normalize(vec3(uSunDir.x, 0.0, uSunDir.z) + 1e-5)), 0.0);
  c = mix(c, uSkyWarm, exp(-y * 8.5) * (0.10 + 0.72 * s * s * s));
  // anti-solar band: the blue earth-shadow under a faint pink belt
  float a = 1.0 - s; c = mix(c, c * vec3(0.97, 0.94, 1.01), a * exp(-abs(y - 0.16) * 14.0) * 0.5);
  float m = max(dot(d, uSunDir), 0.0);
  c += uSunCol * (0.10 * pow(m, 12.0) + 0.22 * pow(m, 90.0)) * (1.0 - uWhite);
  return mix(c, uSkyHor, uWhite);
}
vec3 lampScatter(vec3 cp, vec3 d, float L){ float g = 0.0, M = min(L, 26.0); for (int i = 0; i < 5; i++) { float t = (float(i) + 0.5) * 0.2 * M; vec3 q = cp + d * t - uHLP; float ql = length(q); g += smoothstep(0.74, 0.985, dot(q / ql, uHLD)) / (1.0 + ql * ql * 0.060); } return vec3(1.0, 0.94, 0.84) * g * 0.2 * M * (0.0011 + uFogNear * 0.30); }
vec3 aerial(vec3 col, vec3 wp, vec3 cp){
  vec3 v = wp - cp; float L = length(v); vec3 d = v / max(L, 1e-4);
  float hf = 1.0;
  float a = uFogH * v.y; 
  float base = exp(-max(cp.y - uFogBase, 0.0) * uFogH);
  hf = base * (abs(a) > 1e-3 ? (1.0 - exp(-a)) / a : 1.0);
  float od = uFogDen * L * clamp(hf, 0.0, 6.0) + uFogNear * max(L - 20.0, 0.0);
  float f = 1.0 - exp(-od);
  vec3 dd = normalize(vec3(d.x, max(d.y, 0.02) * 0.6 + 0.015, d.z));
  vec3 r = mix(col, skyBase(dd), f);
  if (uHLO > 0.5) r += lampScatter(cp, d, L);
  return r;
}`;
// Replace the stock fog with the shared aerial-perspective model everywhere.
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vWP;\n#endif';
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
 vec4 fwp = vec4(transformed, 1.0);
 #ifdef USE_INSTANCING
  fwp = instanceMatrix * fwp;
 #endif
 vWP = (modelMatrix * fwp).xyz;
#endif`;
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n varying vec3 vWP;\n' + GLSL_SKYFOG + '\n#endif';
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = aerial(gl_FragColor.rgb, vWP, cameraPosition);\n#endif';

function patch(mat, o = {}) { // shared uniforms + optional source edits, with a stable program key
  mat.fog = true;
  mat.onBeforeCompile = sh => {
    for (const k in GU) sh.uniforms[k] = GU[k];
    if (o.uniforms) for (const k in o.uniforms) sh.uniforms[k] = o.uniforms[k];
    if (o.vPars) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + o.vPars);
    if (o.fPars) sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + o.fPars);
    for (const [a, b] of (o.v || [])) { if (!sh.vertexShader.includes(a)) console.error('patch v miss', o.key, a); sh.vertexShader = sh.vertexShader.replace(a, b); }
    for (const [a, b] of (o.f || [])) { if (!sh.fragmentShader.includes(a)) console.error('patch f miss', o.key, a); sh.fragmentShader = sh.fragmentShader.replace(a, b); }
  };
  const key = o.key || 'plain'; mat.customProgramCacheKey = () => key;
  return mat;
}
const std = (o, p) => patch(new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o)), p);

function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.anisotropy = o.aniso || 4; t.encoding = o.linear ? THREE.LinearEncoding : THREE.sRGBEncoding; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
// Tileable noise RGBA: R fbm low, G fbm high, BA = normal xy of a ripple+grain field
function makeNoiseTex(N = 256) {
  const P = (x, y, per, s) => { // periodic gradient noise
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, m = v => ((v % per) + per) % per;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const g = (ix, iy, dx, dy) => { const a = hash2(m(ix) + s * 131, m(iy) + s * 71) * TAU; return Math.cos(a) * dx + Math.sin(a) * dy; };
    const a = g(xi, yi, xf, yf), b = g(xi + 1, yi, xf - 1, yf), c = g(xi, yi + 1, xf, yf - 1), d = g(xi + 1, yi + 1, xf - 1, yf - 1);
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 1.5;
  };
  const f = (x, y, base, oct, s) => { let v = 0, a = 1, n = 0; for (let i = 0; i < oct; i++) { v += a * P(x * base, y * base, base, s + i); n += a; a *= 0.5; base *= 2; } return v / n; };
  const H = new Float32Array(N * N), D = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N, k = j * N + i;
    const lo = f(x, y, 4, 5, 1), hi = f(x, y, 24, 3, 9);
    // wind ripples: noise stretched across the wind with a sharpened lee edge
    let r = f(x + 0.05 * P(x * 6, y * 6, 6, 33), y, 1, 1, 50) * 0; let rp = P(x * 26 + 1.3 * P(x * 5, y * 5, 5, 21), y * 7, 26, 60);
    rp = Math.sign(rp) * Math.pow(Math.abs(rp), 0.8);
    H[k] = rp * 0.5 + hi * 0.45 + lo * 0.6 + r + P(x * 96, y * 96, 96, 77) * 0.12;
    D[k * 4] = clamp(127.5 + lo * 150, 0, 255); D[k * 4 + 1] = clamp(127.5 + hi * 150, 0, 255);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, dx = H[j * N + (i + 1) % N] - H[j * N + (i + N - 1) % N], dy = H[((j + 1) % N) * N + i] - H[((j + N - 1) % N) * N + i];
    D[k * 4 + 2] = clamp(127.5 - dx * 190, 0, 255); D[k * 4 + 3] = clamp(127.5 - dy * 190, 0, 255);
  }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
