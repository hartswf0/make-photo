import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ALL_CITY_LOOKS } from '../shaders.js';
import {
  mountWebGLShaderSuite,
  createWorldPortalAndTripod,
  projectWorldLabel,
} from '../shader-suite-bar.js';
import {
  savePilotState,
  subscribePilotState,
  applyPilotUrlHash,
  formatPilotHash,
} from '../design-room/pilot-state.js';
import {
  createHeroOrCastV9,
  evolveHeroPhenotype,
} from '../hero-build/anny-hero-v9.js';
import {
  isCoarseMobile,
  getMobilePixelRatio,
  fitCameraForViewport,
  raycastWithTouchSlop,
  mountMobileTouchRig,
} from '../mobile-touch.js';
import {
  getFoundryMaterialsSync,
  loadFoundryLibrary,
  buildFoundryBlock,
  dressBuildingMesh,
  buildBatchWindowAndTrimSystem,
  createWetPuddleMaterial,
  buildFoundryProp,
} from '../shared-foundry-kit.js';
import { createOulipoScreeningSurface } from '../oulipo/oulipo-player.js';

// Remap relative ./rain/* requests from ../../night-post/rain/surface.js to ../../night-post/rain/* so zero 404s occur
(function installNightPostRainUrlRemapper(rainPrefix) {
  const rewriteRainUrl = (raw) => {
    if (typeof raw !== 'string' || raw.includes('/night-post/rain/')) return raw;
    if (raw.startsWith('./rain/')) return rainPrefix + raw.slice('./rain/'.length);
    if (raw.startsWith('rain/')) return rainPrefix + raw.slice('rain/'.length);
    const m = raw.match(/^(https?:\/\/[^/]+)?\/city\/(?:island\/)?rain\/(.*)$/);
    if (m) return (m[1] || '') + '/night-post/rain/' + m[2];
    return raw;
  };
  if (typeof window !== 'undefined' && typeof window.fetch === 'function' && !window.__mpRainFetchPatched) {
    window.__mpRainFetchPatched = true;
    const origFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      if (typeof input === 'string') return origFetch(rewriteRainUrl(input), init);
      if (input instanceof URL) return origFetch(rewriteRainUrl(input.href), init);
      if (input && typeof input === 'object' && typeof input.url === 'string') {
        const nextUrl = rewriteRainUrl(input.url);
        if (nextUrl !== input.url) return origFetch(new Request(nextUrl, input), init);
      }
      return origFetch(input, init);
    };
  }
  if (typeof XMLHttpRequest !== 'undefined' && !window.__mpRainXhrPatched) {
    window.__mpRainXhrPatched = true;
    const origOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function patchedOpen(method, url, ...rest) {
      return origOpen.call(this, method, typeof url === 'string' ? rewriteRainUrl(url) : url, ...rest);
    };
  }
  if (typeof Element !== 'undefined' && !window.__mpRainSrcPatched) {
    window.__mpRainSrcPatched = true;
    const origSetAttr = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function patchedSetAttr(name, val) {
      if ((name === 'src' || name === 'href') && typeof val === 'string') {
        return origSetAttr.call(this, name, rewriteRainUrl(val));
      }
      return origSetAttr.call(this, name, val);
    };
    for (const Ctor of [HTMLScriptElement, HTMLImageElement, HTMLAudioElement, HTMLVideoElement, HTMLLinkElement]) {
      if (typeof Ctor === 'undefined') continue;
      for (const prop of ['src', 'href']) {
        const desc = Object.getOwnPropertyDescriptor(Ctor.prototype, prop);
        if (desc && desc.set && desc.configurable) {
          Object.defineProperty(Ctor.prototype, prop, {
            configurable: true,
            enumerable: desc.enumerable,
            get: desc.get,
            set(v) {
              return desc.set.call(this, typeof v === 'string' ? rewriteRainUrl(v) : v);
            },
          });
        }
      }
    }
  }
})('../../night-post/rain/');

const $ = (id) => document.getElementById(id);
const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);
const CUSTOM_BRUSH_KEY = 'make_photo_island_brush_v1';

// ---------------------------------------------------------------------------
// 1. Hydrate Shared Severn Pilot State (Brief 9)
// ---------------------------------------------------------------------------
let pilot = applyPilotUrlHash();
let shaderSuite = null;

// ---------------------------------------------------------------------------
// 2. Load Bundled Real Upstream Island Data
// ---------------------------------------------------------------------------
const [meta, hGrid, bldsRaw, roads, treesRaw, setsData] = await Promise.all([
  fetch('./data/meta.json').then((r) => r.json()),
  fetch('./data/height_grid.json').then((r) => r.json()),
  fetch('./data/buildings.json').then((r) => r.json()),
  fetch('./data/roads.json').then((r) => r.json()),
  fetch('./data/trees.json').then((r) => r.json()),
  fetch('./data/sets.json').then((r) => r.json()),
]);

const W = meta.W;
const H = meta.H;
const H_NX = hGrid.nx;
const H_NY = hGrid.ny;
const H_CELL = hGrid.cell;
const H_DATA = hGrid.data;

function hAt(x, z) {
  const fx = x / H_CELL;
  const fz = z / H_CELL;
  const i = Math.floor(fx);
  const j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= H_NX - 1 || j >= H_NY - 1) return -28;
  const tx = fx - i;
  const tz = fz - j;
  const o = j * H_NX + i;
  const h00 = H_DATA[o];
  const h10 = H_DATA[o + 1];
  const h01 = H_DATA[o + H_NX];
  const h11 = H_DATA[o + H_NX + 1];
  return ((h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz) / 10;
}

const SETS = setsData.sets;
const SET_BY_NUM = Object.fromEntries(SETS.map((s) => [s.num, s]));
const SEVERN_SET = SET_BY_NUM['01']; // 2152.6, 2597.1 — 701 Cathedral St, Mount Vernon

// Nongeographic Black Void coordinates (kept strictly outside street network)
const BLACK_SET = SET_BY_NUM['14'];

// ---------------------------------------------------------------------------
// 3. Renderer, Camera, Sky & WEAVE Cel Lighting
// ---------------------------------------------------------------------------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(getMobilePixelRatio(2, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c1f38');
scene.fog = new THREE.FogExp2('#102644', 0.00058);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.35, 9200);
fitCameraForViewport(camera, 54, 70, canvas);

// Cobalt-Cerulean Sky Dome with Stars & Warm Horizon Rim
const skyUniforms = {
  uTop: { value: new THREE.Color('#08182e') },
  uMid: { value: new THREE.Color('#0f2c52') },
  uHor: { value: new THREE.Color('#2c5278') },
  uSunDir: { value: new THREE.Vector3(-0.55, 0.22, -0.80).normalize() },
  uSunCol: { value: new THREE.Color('#ffb870') },
  uStars: { value: 0.55 },
  uTime: { value: 0 },
};

const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(8400, 40, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDir = normalize(wp.xyz - cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHor;
      uniform vec3 uSunDir;
      uniform vec3 uSunCol;
      uniform float uStars;
      uniform float uTime;
      varying vec3 vDir;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir);
        float y = clamp(d.y, -0.2, 1.0);
        vec3 col = mix(uHor, uMid, smoothstep(-0.02, 0.28, y));
        col = mix(col, uTop, smoothstep(0.24, 0.82, y));
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunCol * (pow(sd, 320.0) * 1.4 + pow(sd, 18.0) * 0.28 + pow(sd, 3.0) * 0.08);
        if (uStars > 0.02 && y > 0.06) {
          vec2 g = vec2(atan(d.z, d.x) * 150.0, asin(clamp(y, 0.0, 1.0)) * 300.0);
          vec2 cell = floor(g);
          float r = h21(cell);
          float tw = 0.65 + 0.35 * sin(uTime * 1.8 + r * 30.0);
          float st = step(0.9962, r) * smoothstep(0.46, 0.05, length(fract(g) - 0.5)) * tw;
          col += vec3(0.85, 0.93, 1.0) * st * uStars * smoothstep(0.06, 0.32, y);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
);
skyDome.frustumCulled = false;
scene.add(skyDome);

const hemiLight = new THREE.HemisphereLight('#5c8cc4', '#1d2430', 1.15);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#ffbe7d', 1.55);
sunLight.position.set(-220, 180, -260);
if (sunLight.shadow) {
  const shadowSz = isCoarseMobile() ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSz, shadowSz);
}
scene.add(sunLight);
scene.add(sunLight.target);

const cyanFillLight = new THREE.DirectionalLight('#ffdcb4', 1.85);
cyanFillLight.position.set(180, 140, 210);
scene.add(cyanFillLight);
scene.add(cyanFillLight.target);

// ---------------------------------------------------------------------------
// 4. Procedural High-Res Textures (Wet Stone/Asphalt + Puddles + Rich Masonry)
const WM = window.WygwylMaterials.make(THREE, { maxAnisotropy: renderer.capabilities.getMaxAnisotropy() });   // the city's textures and shaders live in ./materials.js, shared with the jerry can
const groundTex = WM.groundTex;
const masonryTex = WM.masonryTex;
const roadTex = WM.roadTex;
const foundryMats = getFoundryMaterialsSync();
loadFoundryLibrary().catch(() => {});

// ---------------------------------------------------------------------------
// 5. Island Terrain + Shimmering Harbor Water + Wet Puddle Reflections
// ---------------------------------------------------------------------------
const urbanCores = meta.regions.flatMap((r) => r.cores);
function urbanFactorAt(x, z) {
  let best = 0;
  for (let i = 0; i < urbanCores.length; i++) {
    const c = urbanCores[i];
    const d = Math.hypot(x - c.x, z - c.y);
    const f = 1 - Math.min(1, Math.max(0, (d - c.r * 0.75) / (c.r * 0.95)));
    if (f > best) best = f;
  }
  return best;
}

{
  const pos = new Float32Array(H_NX * H_NY * 3);
  const uv = new Float32Array(H_NX * H_NY * 2);
  const col = new Float32Array(H_NX * H_NY * 3);
  const tmpC = new THREE.Color();
  const urbanCol = new THREE.Color('#6b7380');
  const shoreCol = new THREE.Color('#b6a483');
  const grassCol = new THREE.Color('#4c6348');
  const highlandCol = new THREE.Color('#7c715e');
  const seabedCol = new THREE.Color('#0c233c');

  for (let j = 0; j < H_NY; j++) {
    for (let i = 0; i < H_NX; i++) {
      const k = j * H_NX + i;
      const x = i * H_CELL;
      const z = j * H_CELL;
      const y = H_DATA[k] / 10;
      pos[k * 3] = x;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = z;
      uv[k * 2] = x / W;
      uv[k * 2 + 1] = z / H;

      if (y < -0.2) {
        tmpC.copy(seabedCol);
      } else if (y < 2.2) {
        const uf = urbanFactorAt(x, z);
        tmpC.copy(shoreCol).lerp(urbanCol, uf * 0.85);
      } else {
        const uf = urbanFactorAt(x, z);
        tmpC.copy(grassCol).lerp(highlandCol, Math.min(1, Math.max(0, (y - 35) / 85)));
        tmpC.lerp(urbanCol, uf * 0.92);
      }
      // Keep nongeographic Black circle dark
      const db = Math.hypot(x - BLACK_SET.x, z - BLACK_SET.y);
      if (db < 48) {
        tmpC.lerp(new THREE.Color('#090d14'), 1 - db / 48);
      }
      col[k * 3] = tmpC.r;
      col[k * 3 + 1] = tmpC.g;
      col[k * 3 + 2] = tmpC.b;
    }
  }

  const idx = new Uint32Array((H_NX - 1) * (H_NY - 1) * 6);
  let ptr = 0;
  for (let j = 0; j < H_NY - 1; j++) {
    for (let i = 0; i < H_NX - 1; i++) {
      const a = j * H_NX + i;
      const b = a + 1;
      const c = a + H_NX;
      const d = c + 1;
      idx[ptr++] = a;
      idx[ptr++] = c;
      idx[ptr++] = b;
      idx[ptr++] = b;
      idx[ptr++] = c;
      idx[ptr++] = d;
    }
  }

  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  tGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  tGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tGeo.setIndex(new THREE.BufferAttribute(idx, 1));
  tGeo.computeVertexNormals();

  const tMat = new THREE.MeshStandardMaterial({
    map: groundTex.map,
    roughnessMap: groundTex.roughnessMap,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.16,
  });
  const terrainMesh = new THREE.Mesh(tGeo, tMat);
  terrainMesh.name = 'island-terrain';
  scene.add(terrainMesh);
}

// Shimmering Harbor Water Shader
const waterUniforms = {
  uTime: { value: 0 },
  uSunDir: { value: skyUniforms.uSunDir.value },
  uDeep: { value: new THREE.Color('#081c36') },
  uShallow: { value: new THREE.Color('#13466e') },
  uCyan: { value: new THREE.Color('#18b4ff') },
  uSunCol: { value: new THREE.Color('#ffbe78') },
};

const harborWater = new THREE.Mesh(
  new THREE.PlaneGeometry(W * 2.4, H * 2.4, 96, 96),
  WM.harborWaterMaterial(waterUniforms)
);
harborWater.rotation.x = -Math.PI / 2;
harborWater.position.set(W * 0.5, -0.18, H * 0.5);
scene.add(harborWater);

// ---------------------------------------------------------------------------
// 6. Road Network, Raised Stone Curbs, Bridges & Rivers (Brief 6: Black excluded)
// ---------------------------------------------------------------------------
const roadSegments = [];
const bridgeSegs = [];

function inBlackNonRoadZone(x, z) {
  return Math.hypot(x - BLACK_SET.x, z - BLACK_SET.y) < 44;
}

function buildRibbonGeometry(ribbons, defaultW, lift, useCustomZ = false) {
  const P = [];
  const UV = [];
  const I = [];
  let vOff = 0;

  for (const item of ribbons) {
    const pts = item.pts || item;
    const zs = item.z || null;
    const w = item.w || defaultW;
    if (!pts || pts.length < 2) continue;

    let distAcc = 0;
    let validCount = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i];
      if (inBlackNonRoadZone(x, z)) continue; // Keep The Black outside geographic street network
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      let dx = next[0] - prev[0];
      let dz = next[1] - prev[1];
      const L = Math.hypot(dx, dz) || 1;
      dx /= L;
      dz /= L;
      if (i > 0) distAcc += Math.hypot(x - prev[0], z - prev[1]);

      const yBase = useCustomZ && pts[i][2] != null
        ? pts[i][2]
        : zs && zs[i] != null
          ? Math.max(hAt(x, z), Math.min(zs[i], hAt(x, z) + 0.35))
          : hAt(x, z);
      const y = yBase + lift;

      P.push(x - dz * (w * 0.5), y, z + dx * (w * 0.5));
      P.push(x + dz * (w * 0.5), y, z - dx * (w * 0.5));
      UV.push(0, distAcc / 14, 1, distAcc / 14);
      if (validCount > 0) {
        const k = vOff + validCount * 2;
        I.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
      validCount++;
    }
    vOff += validCount * 2;
  }

  if (P.length === 0) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

{
  // Index road segments for curb checks, tree clearance & cruiser navigation
  for (const r of [...roads.streets, ...roads.highways]) {
    const w = r.w || 14;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1];
      const b = r.pts[i];
      if (inBlackNonRoadZone(a[0], a[1]) || inBlackNonRoadZone(b[0], b[1])) continue;
      roadSegments.push({ a, b, w });
    }
  }
  for (const br of roads.bridges) {
    for (let i = 1; i < br.length; i++) {
      bridgeSegs.push([br[i - 1], br[i]]);
    }
  }

  const roadMat = createWetPuddleMaterial({
    repeatX: 2,
    repeatY: 16,
    baseColor: 0x111722,
    dryRoughness: 0.86,
    puddleRoughness: 0.05,
    cobble: false,
    seed: 9,
  });
  roadMat.polygonOffset = true;
  roadMat.polygonOffsetFactor = -2;
  roadMat.polygonOffsetUnits = -2;

  const hwGeo = buildRibbonGeometry(roads.highways, 15, 0.22, false);
  if (hwGeo) scene.add(new THREE.Mesh(hwGeo, roadMat));

  const coreStreets = roads.streets.filter((s) => s.k === 'core' || (s.w || 8) >= 9);
  const stGeo = buildRibbonGeometry(coreStreets, 10.5, 0.16, false);
  if (stGeo) scene.add(new THREE.Mesh(stGeo, roadMat));

  const brGeo = buildRibbonGeometry(roads.bridges, 15.5, 0.36, true);
  if (brGeo) {
    const brMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      color: '#d8d0c2',
      roughness: 0.35,
      metalness: 0.22,
    });
    scene.add(new THREE.Mesh(brGeo, brMat));
  }

  const rvGeo = buildRibbonGeometry(roads.rivers, 13, 0.12, true);
  if (rvGeo) {
    scene.add(
      new THREE.Mesh(
        rvGeo,
        new THREE.MeshStandardMaterial({
          color: '#146696',
          emissive: '#0a3554',
          emissiveIntensity: 0.45,
          roughness: 0.12,
          metalness: 0.55,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
  }
}

// Spatial hash for fast road distance queries
const ROAD_CELL = 80;
const roadGrid = new Map();
for (let idx = 0; idx < roadSegments.length; idx++) {
  const seg = roadSegments[idx];
  const minX = Math.floor(Math.min(seg.a[0], seg.b[0]) / ROAD_CELL);
  const maxX = Math.floor(Math.max(seg.a[0], seg.b[0]) / ROAD_CELL);
  const minZ = Math.floor(Math.min(seg.a[1], seg.b[1]) / ROAD_CELL);
  const maxZ = Math.floor(Math.max(seg.a[1], seg.b[1]) / ROAD_CELL);
  for (let gx = minX; gx <= maxX; gx++) {
    for (let gz = minZ; gz <= maxZ; gz++) {
      const k = gx * 10000 + gz;
      let arr = roadGrid.get(k);
      if (!arr) {
        arr = [];
        roadGrid.set(k, arr);
      }
      arr.push(seg);
    }
  }
}

function nearestRoad(x, z, maxDist = 240) {
  const gx0 = Math.floor(x / ROAD_CELL);
  const gz0 = Math.floor(z / ROAD_CELL);
  const rad = Math.ceil(maxDist / ROAD_CELL);
  let best = null;
  let bd = maxDist;
  for (let gx = gx0 - rad; gx <= gx0 + rad; gx++) {
    for (let gz = gz0 - rad; gz <= gz0 + rad; gz++) {
      const arr = roadGrid.get(gx * 10000 + gz);
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const { a, b, w } = arr[i];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
        const px = a[0] + dx * t;
        const pz = a[1] + dz * t;
        const d = Math.hypot(px - x, pz - z);
        if (d < bd) {
          bd = d;
          best = { x: px, z: pz, d, w, hd: Math.atan2(dx, -dz), tx: dx / Math.sqrt(L2), tz: dz / Math.sqrt(L2) };
        }
      }
    }
  }
  return best;
}

function onBridgeDeck(x, z) {
  for (let i = 0; i < bridgeSegs.length; i++) {
    const [a, b] = bridgeSegs[i];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 8.8) {
      return a[2] + (b[2] - a[2]) * t + 0.38;
    }
  }
  return null;
}

function nearAnySet(x, z, pad = 10) {
  for (let i = 0; i < SETS.length; i++) {
    const s = SETS[i];
    if (Math.hypot(s.x - x, s.y - z) < (s.foot || 24) + pad) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// 7. Foundry Brick & Carved Limestone City Blocks (buildings.json) + Collision Grid
// ---------------------------------------------------------------------------
const BLD_PALETTES = [
  new THREE.Color('#e8b8aa'), // Baltimere weathered red brick tint
  new THREE.Color('#f2ece0'), // Mount Vernon carved limestone tint
  new THREE.Color('#e4c8b0'), // Condesa warm cantera masonry tint
  new THREE.Color('#c6d2de'), // Inner Harbor slate masonry tint
];
const BLD_VARIANTS = ['brickRed', 'limestone', 'cantera', 'brickAmber'];
const DISTRICT_FOCUS_CENTERS = [
  [SEVERN_SET.x, SEVERN_SET.y, 260],
  [2402, 3398, 280],
  [2495, 3262, 240],
  [3206, 3320, 260],
  [6716, 2278, 240],
  [6558, 3652, 220],
  [3890, 5060, 220],
];

const BLD_CELL = 45;
const bldGrid = new Map();
const bldPolys = [];

{
  const P = [];
  const N = [];
  const UV = [];
  const C = [];
  const roofP = [];
  const roofC = [];
  const batchCandidates = [];

  const pushTri = (ax, ay, az, bx, by, bz, cx, cy, cz, u0, v0, u1, v1, u2, v2, col) => {
    P.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    UV.push(u0, v0, u1, v1, u2, v2);
    C.push(col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b);
  };

  for (let bi = 0; bi < bldsRaw.length; bi++) {
    const b = bldsRaw[bi];
    const h = b[0];
    const baseCol = BLD_PALETTES[b[1] % BLD_PALETTES.length].clone();
    baseCol.offsetHSL(((bi % 17) - 8) * 0.003, 0, ((bi % 11) - 5) * 0.012);

    const pts = [];
    for (let k = 2; k < b.length; k += 2) pts.push([b[k], b[k + 1]]);
    if (pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) {
      pts.pop();
    }
    if (pts.length < 3) continue;

    let cx = 0, cz = 0;
    let minPx = Infinity, maxPx = -Infinity, minPz = Infinity, maxPz = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0];
      const pz = pts[i][1];
      cx += px;
      cz += pz;
      if (px < minPx) minPx = px;
      if (px > maxPx) maxPx = px;
      if (pz < minPz) minPz = pz;
      if (pz > maxPz) maxPz = pz;
    }
    cx /= pts.length;
    cz /= pts.length;
    if (nearAnySet(cx, cz, 14)) continue;

    const polyNearPoint = (tx, tz, rad) => {
      if (tx < minPx - rad || tx > maxPx + rad || tz < minPz - rad || tz > maxPz + rad) return false;
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0], zi = pts[i][1];
        const xj = pts[j][0], zj = pts[j][1];
        if ((zi > tz) !== (zj > tz) && tx < ((xj - xi) * (tz - zi)) / (zj - zi + 1e-9) + xi) {
          inside = !inside;
        }
        const dx = xj - xi, dz = zj - zi;
        const l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((tx - xi) * dx + (tz - zi) * dz) / l2));
        if (Math.hypot(tx - (xi + t * dx), tz - (zi + t * dz)) < rad) return true;
      }
      return inside;
    };

    if (polyNearPoint(SEVERN_SET.x, SEVERN_SET.y, 28) || polyNearPoint(2496, 3260, 22)) {
      continue;
    }

    let base = Infinity;
    for (let i = 0; i < pts.length; i++) base = Math.min(base, hAt(pts[i][0], pts[i][1]));
    if (base < -0.3) continue;

    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % pts.length];
      area += p[0] * q[1] - q[0] * p[1];
    }
    if (area < 0) pts.reverse();

    const bot = base - 2.2;
    const top = base + h;
    const vTop = (h + 2.2) / 2.8;

    let uAcc = 0;
    let bestSegLen = 0;
    let bestSeg = null;
    for (let i = 0; i < pts.length; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[(i + 1) % pts.length];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const u0 = uAcc / 2.8;
      const u1 = (uAcc + segLen) / 2.8;
      uAcc += segLen;

      pushTri(x0, bot, z0, x1, top, z1, x1, bot, z1, u0, 0, u1, vTop, u1, 0, baseCol);
      pushTri(x0, bot, z0, x0, top, z0, x1, top, z1, u0, 0, u0, vTop, u1, vTop, baseCol);

      if (segLen > bestSegLen) {
        bestSegLen = segLen;
        bestSeg = [x0, z0, x1, z1];
      }
    }

    // Parapet cornice roof cap
    const rCol = baseCol.clone().multiplyScalar(0.58);
    const shapePts = pts.map((p) => new THREE.Vector2(p[0], p[1]));
    const tris = THREE.ShapeUtils.triangulateShape(shapePts, []);
    for (let t = 0; t < tris.length; t++) {
      const [ia, ib, ic] = tris[t];
      roofP.push(
        pts[ia][0], top, pts[ia][1],
        pts[ic][0], top, pts[ic][1],
        pts[ib][0], top, pts[ib][1]
      );
      roofC.push(rCol.r, rCol.g, rCol.b, rCol.r, rCol.g, rCol.b, rCol.r, rCol.g, rCol.b);
    }

    const bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pts.length; i++) {
      bb[0] = Math.min(bb[0], pts[i][0]);
      bb[1] = Math.min(bb[1], pts[i][1]);
      bb[2] = Math.max(bb[2], pts[i][0]);
      bb[3] = Math.max(bb[3], pts[i][1]);
    }
    const polyId = bldPolys.push({ pts, bb, top }) - 1;
    for (let gx = Math.floor(bb[0] / BLD_CELL); gx <= Math.floor(bb[2] / BLD_CELL); gx++) {
      for (let gz = Math.floor(bb[1] / BLD_CELL); gz <= Math.floor(bb[3] / BLD_CELL); gz++) {
        const key = gx * 10000 + gz;
        let arr = bldGrid.get(key);
        if (!arr) { arr = []; bldGrid.set(key, arr); }
        arr.push(polyId);
      }
    }

    // Queue prominent district facades for <8 draw-call instanced limestone windows, mullions, cornices & fire escapes
    if (bestSeg && bestSegLen >= 6.5 && h >= 7.0) {
      let focusScore = Infinity;
      for (let dIdx = 0; dIdx < DISTRICT_FOCUS_CENTERS.length; dIdx++) {
        const [fx, fz, fr] = DISTRICT_FOCUS_CENTERS[dIdx];
        const dist = Math.hypot(cx - fx, cz - fz);
        if (dist < fr) {
          focusScore = Math.min(focusScore, dist / fr + (dIdx === 0 ? -0.35 : 0));
        }
      }
      if (focusScore < Infinity) {
        const nr = nearestRoad(cx, cz, 56);
        let chosenEdge = bestSeg;
        if (nr) {
          // Prefer polygon edge closest to the street so storefronts & fire escapes face the roadway!
          let minEdgeD = Infinity;
          for (let i = 0; i < pts.length; i++) {
            const [ax, az] = pts[i];
            const [bx, bz] = pts[(i + 1) % pts.length];
            const sl = Math.hypot(bx - ax, bz - az);
            if (sl < 6.0) continue;
            const ed = Math.hypot((ax + bx) * 0.5 - nr.x, (az + bz) * 0.5 - nr.z);
            if (ed < minEdgeD) {
              minEdgeD = ed;
              chosenEdge = [ax, az, bx, bz];
            }
          }
        }
        const [x0, z0, x1, z1] = chosenEdge;
        const mx = (x0 + x1) * 0.5;
        const mz = (z0 + z1) * 0.5;
        const segW = Math.min(28, Math.hypot(x1 - x0, z1 - z0));
        let nx = -(z1 - z0);
        let nz = x1 - x0;
        if (nx * (mx - cx) + nz * (mz - cz) < 0) {
          nx = -nx;
          nz = -nz;
        }
        const nl = Math.hypot(nx, nz) || 1;
        nx /= nl;
        nz /= nl;
        const depthEst = Math.max(7.0, Math.min(18.0, Math.min(bb[2] - bb[0], bb[3] - bb[1])));
        batchCandidates.push({
          score: focusScore,
          spec: {
            x: mx - nx * (depthEst * 0.5),
            y: base,
            z: mz - nz * (depthEst * 0.5),
            width: segW,
            height: h,
            depth: depthEst,
            rotY: Math.atan2(nx, nz),
            variant: BLD_VARIANTS[b[1] % BLD_VARIANTS.length],
            storefront: bi % 2 === 0 ? 'cyan' : 'amber',
            fireEscape: bi % 3 !== 2,
          },
        });
      }
    }
  }

  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  wallGeo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  wallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  wallGeo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));

  const wallMat = foundryMats.brickRed
    ? foundryMats.brickRed.clone()
    : new THREE.MeshStandardMaterial({
        map: masonryTex.map,
        roughness: 0.80,
        metalness: 0.05,
      });
  wallMat.vertexColors = true;
  wallMat.color.set('#ffffff');
  loadFoundryLibrary()
    .then((lib) => {
      const src = lib?.materials?.brickRed || foundryMats.brickRed;
      if (src) {
        wallMat.map = src.map;
        wallMat.bumpMap = src.bumpMap;
        wallMat.bumpScale = src.bumpScale ?? 0.025;
        wallMat.roughnessMap = src.roughnessMap;
        wallMat.needsUpdate = true;
      }
    })
    .catch(() => {});
  scene.add(new THREE.Mesh(wallGeo, wallMat));

  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(roofP, 3));
  roofGeo.setAttribute('color', new THREE.Float32BufferAttribute(roofC, 3));
  roofGeo.computeVertexNormals();
  scene.add(
    new THREE.Mesh(
      roofGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.1 })
    )
  );

  // Add <8 draw-call instanced carved limestone window surrounds, recessed lit mullions, cornices & fire escapes!
  batchCandidates.sort((a, b) => a.score - b.score);
  const selectedSpecs = batchCandidates.slice(0, 420).map((c) => c.spec);
  if (selectedSpecs.length > 0 && typeof buildBatchWindowAndTrimSystem === 'function') {
    const islandTrimBatch = buildBatchWindowAndTrimSystem(selectedSpecs, { maxBuildings: 420, allSides: false });
    if (islandTrimBatch) scene.add(islandTrimBatch);
  }
}

function pointInPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i];
    const [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function hitsBuilding(x, z) {
  const ids = bldGrid.get(Math.floor(x / BLD_CELL) * 10000 + Math.floor(z / BLD_CELL));
  if (!ids) return false;
  for (let i = 0; i < ids.length; i++) {
    const p = bldPolys[ids[i]];
    if (x >= p.bb[0] && x <= p.bb[2] && z >= p.bb[1] && z <= p.bb[3] && pointInPoly(x, z, p.pts)) {
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// 8. The Severn Pilot Hero + 14 Poem Sets + Enterable Nolli Water Depots
// ---------------------------------------------------------------------------
const wallColliders = []; // { x0, z0, x1, z1, y, activeFn }
const interactiveNodes = []; // { id, kind, label, x, y, z, radius, provenance, onAct }
const provenanceBadges3D = [];
const diegeticPickables = [];
const matHitProxy = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
  side: THREE.DoubleSide,
});
function addDiegeticTarget(mesh, info) {
  mesh.userData.diegetic = info;
  diegeticPickables.push(mesh);
  return mesh;
}

function makePart(geo, mat, x, y, z, ry = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  return m;
}

// Shared Foundry architectural materials + Wet Cobblestone Quay Material
const matSevernBrick = foundryMats.brickRed || new THREE.MeshStandardMaterial({
  map: masonryTex.map,
  color: '#b45846',
  roughness: 0.78,
});
const matLimestone = foundryMats.limestone || new THREE.MeshStandardMaterial({ color: '#ddd4c4', roughness: 0.68 });
const matWarmPlaster = foundryMats.cantera || new THREE.MeshStandardMaterial({ color: '#ede4d2', roughness: 0.74 });
const matDarkIron = foundryMats.wroughtIron || new THREE.MeshStandardMaterial({ color: '#20262e', roughness: 0.42, metalness: 0.68 });
const matTimberDoor = foundryMats.walnut || new THREE.MeshStandardMaterial({ color: '#4c2f1d', roughness: 0.55 });
const matBrass = foundryMats.brushedBrass || new THREE.MeshStandardMaterial({ color: '#d6b06a', roughness: 0.28, metalness: 0.82 });
const matCyanRelay = new THREE.MeshStandardMaterial({
  color: '#18b4ff',
  emissive: '#1298e0',
  emissiveIntensity: 1.55,
  roughness: 0.18,
  metalness: 0.35,
});
const matSevernRedFixture = new THREE.MeshStandardMaterial({
  color: '#ff3b30',
  emissive: '#e0241a',
  emissiveIntensity: 1.8,
  roughness: 0.25,
});
const matWarmGlow = foundryMats.warmGlass || new THREE.MeshStandardMaterial({
  color: '#ffd699',
  emissive: '#ff9c42',
  emissiveIntensity: 1.45,
  roughness: 0.2,
});
const matQuayWetCobble = createWetPuddleMaterial({
  repeatX: 12,
  repeatY: 12,
  baseColor: 0x0b1018,
  dryRoughness: 0.90,
  puddleRoughness: 0.035,
  cobble: true,
  seed: 14,
});

function scaleIslandBoxUVs(geo, w, h, d, tileM = 2.6) {
  const uv = geo.attributes.uv;
  const nrm = geo.attributes.normal;
  if (!uv || !nrm) return geo;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(nrm.getX(i));
    const ny = Math.abs(nrm.getY(i));
    let su = w / tileM;
    let sv = h / tileM;
    if (nx > 0.5) {
      su = d / tileM;
      sv = h / tileM;
    } else if (ny > 0.5) {
      su = w / tileM;
      sv = d / tileM;
    }
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

const islandOulipoScreens = [];

// Build The Severn Pilot (Set 01, 20m x 12m declared envelope + vestibule + operable door + curb bay)
const severnState = {
  cx: SEVERN_SET.x,
  cz: SEVERN_SET.y,
  y0: Math.max(hAt(SEVERN_SET.x, SEVERN_SET.y), 0.5),
  doorPivot: null,
  doorAngle: pilot.doorOpen ? -Math.PI * 0.58 : 0,
  vestibuleLight: null,
  curbX: 0,
  curbZ: 0,
  curbHd: 0,
  thresholdX: 0,
  thresholdZ: 0,
  bekelePos: new THREE.Vector3(),
  parcelMeshBekele: null,
};

function createParcelBundle() {
  const g = new THREE.Group();
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.28), new THREE.MeshStandardMaterial({ color: '#b99362', roughness: 0.65 }));
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.26, 0.05), matBrass);
  const can = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.22), matCyanRelay);
  can.position.set(0.28, 0.04, 0);
  g.add(parcel, strap, can);
  return g;
}

{
  // Orient Severn front toward nearest Mount Vernon street
  const nr = nearestRoad(severnState.cx, severnState.cz, 180);
  const fx = nr ? (nr.x - severnState.cx) : 1;
  const fz = nr ? (nr.z - severnState.cz) : 0;
  const fl = Math.hypot(fx, fz) || 1;
  const ux = fx / fl;
  const uz = fz / fl;
  const vx = -uz;
  const vz = ux;
  const rotY = Math.atan2(ux, uz);
  const toW = (f, s) => [severnState.cx + ux * f + vx * s, severnState.cz + uz * f + vz * s];

  const g = new THREE.Group();
  const y0 = severnState.y0;

  // Sidewalk apron (f: -1..+5.4) + Carved Limestone Curb + #18b4ff Cyan Optical Conduit + Wet Cobblestone Quay Street Bed (f: +5.4..+22)
  const [apronX, apronZ] = toW(2.4, 0);
  g.add(makePart(new THREE.BoxGeometry(28, 0.16, 6.8), matLimestone, apronX, y0 + 0.06, apronZ, rotY));
  const [curbEdgeX, curbEdgeZ] = toW(5.85, 0);
  g.add(makePart(new THREE.BoxGeometry(28.4, 0.20, 0.32), matLimestone, curbEdgeX, y0 + 0.08, curbEdgeZ, rotY));
  const [conduitX, conduitZ] = toW(5.62, 0);
  g.add(makePart(new THREE.BoxGeometry(28.0, 0.04, 0.11), matCyanRelay, conduitX, y0 + 0.165, conduitZ, rotY));

  const [wetPlzX, wetPlzZ] = toW(13.6, 0);
  const wetStreetPlaza = new THREE.Mesh(new THREE.PlaneGeometry(36, 16.2), matQuayWetCobble);
  wetStreetPlaza.rotation.order = 'YXZ';
  wetStreetPlaza.rotation.y = rotY;
  wetStreetPlaza.rotation.x = -Math.PI * 0.5;
  wetStreetPlaza.position.set(wetPlzX, y0 + 0.045, wetPlzZ);
  g.add(wetStreetPlaza);

  // Usable Curb Loading Bay at f = +8.2m, s = -6.2m (parked cleanly off center so Severn facade & wet puddles shine)
  const [curbX, curbZ] = toW(8.2, -6.2);
  severnState.curbX = curbX;
  severnState.curbZ = curbZ;
  severnState.curbHd = Math.atan2(vx, -vz);
  severnState.ux = ux;
  severnState.uz = uz;
  severnState.vx = vx;
  severnState.vz = vz;
  severnState.rotY = rotY;
  severnState.toW = toW;

  const curbBay = new THREE.Group();
  curbBay.position.set(curbX, y0 + 0.08, curbZ);
  curbBay.rotation.y = rotY;
  curbBay.add(makePart(new THREE.BoxGeometry(7.2, 0.18, 0.36), matLimestone, 0, 0.09, -1.8));
  curbBay.add(makePart(new THREE.BoxGeometry(6.8, 0.04, 3.1), matBrass, 0, 0.02, 0));
  curbBay.add(makePart(new THREE.BoxGeometry(6.4, 0.05, 2.7), new THREE.MeshStandardMaterial({ color: '#1b2636', roughness: 0.25 }), 0, 0.025, 0));
  for (const bxOff of [-3.1, 3.1]) {
    curbBay.add(makePart(new THREE.CylinderGeometry(0.11, 0.13, 0.88, 10), matDarkIron, bxOff, 0.44, -1.8));
    curbBay.add(makePart(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), matBrass, bxOff, 0.90, -1.8));
  }
  g.add(curbBay);

  // Ground-floor vestibule walls (f: -12..0, s: -10..10, height 4.4m) with 2.6m doorway at (f=0, s=0)
  const addWallSeg = (s0, f0, s1, f1, h, mat, activeFn = null) => {
    const [wx0, wz0] = toW(f0, s0);
    const [wx1, wz1] = toW(f1, s1);
    const len = Math.hypot(wx1 - wx0, wz1 - wz0);
    const ang = Math.atan2(wx1 - wx0, wz1 - wz0);
    const m = new THREE.Mesh(scaleIslandBoxUVs(new THREE.BoxGeometry(0.36, h, len), 0.36, h, len, 2.6), mat);
    m.position.set((wx0 + wx1) * 0.5, y0 + h * 0.5, (wz0 + wz1) * 0.5);
    m.rotation.y = ang;
    g.add(m);
    wallColliders.push({ x0: wx0, z0: wz0, x1: wx1, z1: wz1, y: y0, activeFn });
  };

  addWallSeg(-10, -12, 10, -12, 4.4, matSevernBrick);
  addWallSeg(-10, -12, -10, 0, 4.4, matSevernBrick);
  addWallSeg(10, -12, 10, 0, 4.4, matSevernBrick);
  addWallSeg(-10, 0, -1.35, 0, 4.4, matSevernBrick);
  addWallSeg(1.35, 0, 10, 0, 4.4, matSevernBrick);
  const [trX, trZ] = toW(0, 0);
  g.add(makePart(new THREE.BoxGeometry(3.1, 1.3, 0.44), matLimestone, trX, y0 + 3.75, trZ, rotY));
  g.add(makePart(new THREE.BoxGeometry(0.38, 0.46, 0.52), matLimestone, trX, y0 + 4.22, trZ, rotY));

  // Ground-floor glowing #18b4ff Cyan Storefront Vitrine (s = +5.4) & Burgundy Awning + Amber Vitrine (s = -5.4)
  const cyanGlassM = foundryMats.cyanGlass || matCyanRelay;
  const [vitLPx, vitLPz] = toW(0.22, 5.4);
  g.add(makePart(new THREE.BoxGeometry(4.8, 3.2, 0.20), matLimestone, vitLPx, y0 + 1.85, vitLPz, rotY));
  const [vitLGx, vitLGz] = toW(0.33, 5.4);
  g.add(makePart(new THREE.BoxGeometry(4.3, 2.75, 0.06), cyanGlassM, vitLGx, y0 + 1.85, vitLGz, rotY));
  const [vitRPx, vitRPz] = toW(0.22, -5.4);
  g.add(makePart(new THREE.BoxGeometry(4.8, 3.2, 0.20), matLimestone, vitRPx, y0 + 1.85, vitRPz, rotY));
  const [vitRGx, vitRGz] = toW(0.33, -5.4);
  g.add(makePart(new THREE.BoxGeometry(4.3, 2.75, 0.06), matWarmGlow, vitRGx, y0 + 1.85, vitRGz, rotY));
  const [awnRx, awnRz] = toW(0.95, -5.4);
  const awnM = new THREE.MeshStandardMaterial({ color: '#6e2230', emissive: '#380a16', emissiveIntensity: 0.28, roughness: 0.76 });
  g.add(makePart(new THREE.BoxGeometry(5.2, 0.22, 1.45), awnM, awnRx, y0 + 3.55, awnRz, rotY));

  // Interior warm timber/stone floor & Upper Multi-Storey Foundry Tower (20m x 20.6m x 12m)
  const [inX, inZ] = toW(-6, 0);
  g.add(makePart(new THREE.BoxGeometry(19.6, 0.14, 11.6), matWarmPlaster, inX, y0 + 0.08, inZ, rotY));
  const upperTowerGeo = scaleIslandBoxUVs(new THREE.BoxGeometry(20.0, 18.6, 12.0), 20.0, 18.6, 12.0, 2.5);
  g.add(makePart(upperTowerGeo, matSevernBrick, inX, y0 + 4.4 + 9.3, inZ, rotY));

  // Carved Pale Limestone Stringcourse Belt + Projecting Dentil Roof Cornice
  g.add(makePart(new THREE.BoxGeometry(20.5, 0.28, 12.5), matLimestone, inX, y0 + 4.42, inZ, rotY));
  g.add(makePart(new THREE.BoxGeometry(20.7, 0.34, 12.7), matLimestone, inX, y0 + 22.85, inZ, rotY));
  g.add(makePart(new THREE.BoxGeometry(21.15, 0.30, 13.15), matLimestone, inX, y0 + 23.22, inZ, rotY));
  for (let ds = -9.4; ds <= 9.41; ds += 0.72) {
    const [dx, dz] = toW(0.32, ds);
    g.add(makePart(new THREE.BoxGeometry(0.30, 0.18, 0.28), matLimestone, dx, y0 + 23.02, dz, rotY));
  }

  // Multi-Storey Carved Pale Limestone Window Bays + Keystones + Mullions across Front Facade (5 cols x 5 floors)
  const darkWinM = foundryMats.darkGlass || new THREE.MeshStandardMaterial({
    color: '#1b354d',
    emissive: '#0c2438',
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.52,
  });
  for (let flr = 0; flr < 5; flr++) {
    const wy = y0 + 6.3 + flr * 3.45;
    for (let cIdx = 0; cIdx < 5; cIdx++) {
      const sPos = (cIdx - 2) * 3.8;
      const [wx, wz] = toW(0.14, sPos);
      const [gx, gz] = toW(0.19, sPos);
      const gM = (flr + cIdx) % 4 === 0 ? cyanGlassM : ((flr + cIdx) % 3 === 1 ? matWarmGlow : darkWinM);
      // Carved limestone surround + sill + lintel + keystone + pane + mullions
      g.add(makePart(new THREE.BoxGeometry(1.62, 2.02, 0.18), matLimestone, wx, wy, wz, rotY));
      g.add(makePart(new THREE.BoxGeometry(1.82, 0.16, 0.28), matLimestone, wx, wy - 1.04, wz, rotY));
      g.add(makePart(new THREE.BoxGeometry(1.80, 0.22, 0.26), matLimestone, wx, wy + 1.06, wz, rotY));
      g.add(makePart(new THREE.BoxGeometry(0.26, 0.32, 0.32), matLimestone, wx, wy + 1.12, wz, rotY));
      g.add(makePart(new THREE.BoxGeometry(1.26, 1.72, 0.10), gM, gx, wy, gz, rotY));
      const [mx, mz] = toW(0.24, sPos);
      g.add(makePart(new THREE.BoxGeometry(0.055, 1.72, 0.06), matDarkIron, mx, wy, mz, rotY));
      g.add(makePart(new THREE.BoxGeometry(1.26, 0.05, 0.06), matDarkIron, mx, wy + 0.25, mz, rotY));
    }
  }

  // Twin Wrought-Iron Fire Escapes (s = +5.7 and s = -5.7) with Balconies, Railings & Diagonal Stairs
  for (const [sCenter, sgn] of [[5.7, 1], [-5.7, -1]]) {
    for (let flr = 0; flr < 5; flr++) {
      const fy = y0 + 5.25 + flr * 3.45;
      const [lx, lz] = toW(0.68, sCenter);
      const [rx, rz] = toW(1.22, sCenter);
      g.add(makePart(new THREE.BoxGeometry(4.1, 0.09, 1.15), matDarkIron, lx, fy, lz, rotY));
      g.add(makePart(new THREE.BoxGeometry(4.1, 0.05, 0.05), matDarkIron, rx, fy + 0.88, rz, rotY));
      for (let pOff = -1.8; pOff <= 1.81; pOff += 0.45) {
        const [px, pz] = toW(1.22, sCenter + pOff);
        g.add(makePart(new THREE.BoxGeometry(0.035, 0.88, 0.035), matDarkIron, px, fy + 0.44, pz, rotY));
      }
      if (flr < 4) {
        const [stX, stZ] = toW(0.75, sCenter);
        const stairStr = makePart(new THREE.BoxGeometry(4.2, 0.075, 0.12), matDarkIron, stX, fy + 1.72, stZ, rotY);
        stairStr.rotation.z = ((flr % 2 === 0 ? 1 : -1) * sgn) * 0.68;
        g.add(stairStr);
      }
    }
  }

  // Identifiable exterior fixtures (red, cyan, sodium & magenta storefront bounce)
  const [redFixX, redFixZ] = toW(0.32, -2.1);
  g.add(makePart(new THREE.BoxGeometry(0.28, 0.36, 0.22), matDarkIron, redFixX, y0 + 2.85, redFixZ, rotY));
  g.add(makePart(new THREE.SphereGeometry(0.13, 10, 8), matSevernRedFixture, redFixX, y0 + 2.85, redFixZ));

  const [tealFixX, tealFixZ] = toW(0.32, 2.1);
  g.add(makePart(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 10), matCyanRelay, tealFixX, y0 + 1.9, tealFixZ));

  const [cyanBncX, cyanBncZ] = toW(2.4, 5.4);
  const cyanStoreLight = new THREE.PointLight('#18b4ff', 22.0, 24, 1.45);
  cyanStoreLight.position.set(cyanBncX, y0 + 2.4, cyanBncZ);
  scene.add(cyanStoreLight);

  const [magBncX, magBncZ] = toW(2.4, -6.2);
  const magStoreLight = new THREE.PointLight('#ff3d8a', 17.0, 20, 1.5);
  magStoreLight.position.set(magBncX, y0 + 2.8, magBncZ);
  scene.add(magStoreLight);

  // Warm architectural facade illumination across Severn's 5-story brick, carved limestone & wrought-iron fire escapes
  const [facWashX, facWashZ] = toW(11.5, 0);
  const severnFacadeWash = new THREE.PointLight('#ffe0b5', 38.0, 48, 1.25);
  severnFacadeWash.position.set(facWashX, y0 + 11.8, facWashZ);
  scene.add(severnFacadeWash);

  // Flanking Mount Vernon Foundry Canyon Blocks beside The Severn (replacing raw polygon overlaps!)
  for (const [sOff, variant, sf, hNeighbor, seedN] of [
    [17.6, 'cantera', 'amber', 17.2, 61],
    [-17.6, 'brickAmber', 'cyan', 18.4, 67],
  ]) {
    const [nbX, nbZ] = toW(-6.0, sOff);
    const nbBlock = buildFoundryBlock({
      width: 13.6,
      height: hNeighbor,
      depth: 12.0,
      variant,
      storefront: sf,
      fireEscape: true,
      allSides: true,
      seed: seedN,
    });
    nbBlock.position.set(nbX, y0, nbZ);
    nbBlock.rotation.y = rotY;
    g.add(nbBlock);
  }

  // Foundry Sidewalk Props (Walnut Maquette Table, Brass Tripod, Cyan Prism, Wrought-Iron Streetlamps) + Severn Quay Oulipo Screen
  const [trpX, trpZ] = toW(4.85, 3.25);
  const sevTripod = buildFoundryProp('tripod', { seed: 20 });
  sevTripod.position.set(trpX, y0 + 0.14, trpZ);
  sevTripod.rotation.y = rotY + Math.PI - 0.18;
  g.add(sevTripod);

  const [maqX, maqZ] = toW(3.65, -2.85);
  const sevMaquette = buildFoundryProp('maquetteTable', { seed: 21 });
  sevMaquette.position.set(maqX, y0 + 0.14, maqZ);
  sevMaquette.rotation.y = rotY + 0.16;
  g.add(sevMaquette);
  const maqHit = makePart(new THREE.BoxGeometry(2.6, 1.4, 1.6), matHitProxy, maqX, y0 + 0.85, maqZ, rotY);
  addDiegeticTarget(maqHit, {
    kind: 'foundry-maquette',
    getAnchor: () => new THREE.Vector3(maqX, y0 + 1.78, maqZ),
    getWhisper: () => 'Foundry Walnut Maquette Table - Click to Evolve Poet Hero Phenotype',
  });
  g.add(maqHit);

  const [prsX, prsZ] = toW(4.15, -0.55);
  const sevPrism = buildFoundryProp('cyanPrism', { seed: 22 });
  sevPrism.position.set(prsX, y0 + 0.14, prsZ);
  g.add(sevPrism);

  for (const lampS of [-9.2, 9.2]) {
    const [lmX, lmZ] = toW(5.35, lampS);
    const ironLamp = buildFoundryProp('ironStreetLamp', { seed: lampS > 0 ? 31 : 32 });
    ironLamp.position.set(lmX, y0 + 0.14, lmZ);
    ironLamp.rotation.y = rotY;
    g.add(ironLamp);
    const sodL = new THREE.PointLight('#ff9c42', 12.0, 20, 1.5);
    sodL.position.set(lmX, y0 + 4.9, lmZ);
    scene.add(sodL);
  }

  // Open-Air Oulipo SCION Screening Surface on Severn Terrace & Waterfront Harbor Quay ('recits-dellis-island')
  const buildOutdoorQuayCinema = (worldX, worldY, worldZ, screenRotY, tagLabel) => {
    const scr = createOulipoScreeningSurface({
      width: 5.4,
      height: 3.15,
      initialFilmId: 'recits-dellis-island',
      autoExcerpt: true,
      frameStyle: 'brassLinen',
      bounceLight: true,
      bounceIntensity: 30,
    });
    islandOulipoScreens.push(scr);
    const holder = new THREE.Group();
    holder.position.set(worldX, worldY, worldZ);
    holder.rotation.y = screenRotY;
    for (const sx of [-2.45, 2.45]) {
      holder.add(makePart(new THREE.BoxGeometry(0.45, 0.12, 0.82), matDarkIron, sx, 0.06, 0));
      holder.add(makePart(new THREE.CylinderGeometry(0.07, 0.09, 4.1, 10), matDarkIron, sx, 2.05, -0.04));
      holder.add(makePart(new THREE.SphereGeometry(0.10, 10, 8), matBrass, sx, 4.15, -0.04));
    }
    scr.group.position.set(0, 2.86, 0);
    holder.add(scr.group);
    const sHit = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.7, 0.8), matHitProxy);
    sHit.position.set(0, 2.86, 0);
    addDiegeticTarget(sHit, {
      kind: 'oulipo-screen',
      screen: scr,
      getAnchor: () => new THREE.Vector3(worldX, worldY + 4.65, worldZ),
      getWhisper: () => {
        const st = scr.getState?.() || {};
        return `${tagLabel}: ${st.title || 'Recits d Ellis Island'} [${st.constraintMode || 'excerpt'}] - Click Next Film | Shift+Click Constraint`;
      },
    });
    holder.add(sHit);
    scene.add(holder);
    return holder;
  };

  const [sevScrX, sevScrZ] = toW(3.45, 7.25);
  buildOutdoorQuayCinema(sevScrX, y0 + 0.14, sevScrZ, rotY - 0.30, 'Oulipo SCION Esplanade Screen');

  // Waterfront Harbor Quay Cinema Plaza at Inner Harbor Shoreline (2496, 3260) right beside open harbor water!
  {
    const qx = 2496;
    const qz = 3260;
    const qy = Math.max(hAt(qx, qz), 1.35);
    const quayRoot = new THREE.Group();
    quayRoot.position.set(qx, qy, qz);
    const quayStone = new THREE.Mesh(new THREE.BoxGeometry(34, 2.4, 26), matLimestone);
    quayStone.position.set(0, -1.16, 0);
    const quayWetTop = new THREE.Mesh(new THREE.PlaneGeometry(33.4, 25.4), matQuayWetCobble);
    quayWetTop.rotation.x = -Math.PI * 0.5;
    quayWetTop.position.set(0, 0.06, 0);
    const quayCyanStrip = new THREE.Mesh(new THREE.BoxGeometry(33.2, 0.05, 0.14), matCyanRelay);
    quayCyanStrip.position.set(0, 0.08, -12.4);
    quayRoot.add(quayStone, quayWetTop, quayCyanStrip);
    for (let bx = -14; bx <= 14; bx += 5.6) {
      quayRoot.add(makePart(new THREE.CylinderGeometry(0.14, 0.18, 0.68, 10), matDarkIron, bx, 0.38, -12.3));
    }
    const qMaq = buildFoundryProp('maquetteTable', { seed: 41 });
    qMaq.position.set(-3.8, 0.06, 2.4);
    qMaq.rotation.y = 0.25;
    const qTripod = buildFoundryProp('tripod', { seed: 42 });
    qTripod.position.set(3.4, 0.06, 4.2);
    qTripod.rotation.y = Math.PI - 0.25;
    const qLampL = buildFoundryProp('ironStreetLamp', { seed: 43 });
    qLampL.position.set(-10.5, 0.06, -4.5);
    const qLampR = buildFoundryProp('ironStreetLamp', { seed: 44 });
    qLampR.position.set(10.5, 0.06, -4.5);
    quayRoot.add(qMaq, qTripod, qLampL, qLampR);

    // Waterfront Foundry Harbor Warehouse framing the Quay Cinema
    const qWarehouse = buildFoundryBlock({
      width: 22,
      height: 15.6,
      depth: 12,
      variant: 'brickRed',
      fireEscape: true,
      storefront: 'cyan',
      awning: true,
      saltDatum: true,
      saltDatumY: 2.6,
      allSides: true,
      seed: 45,
    });
    qWarehouse.position.set(-12.5, 0.05, 11.5);
    qWarehouse.rotation.y = Math.PI;
    quayRoot.add(qWarehouse);

    const qSodLight = new THREE.PointLight('#ff9c42', 16.0, 26, 1.5);
    qSodLight.position.set(qx - 8, qy + 5.2, qz - 3);
    const qCyanLight = new THREE.PointLight('#18b4ff', 16.0, 24, 1.5);
    qCyanLight.position.set(qx + 4, qy + 3.2, qz - 6);
    scene.add(quayRoot, qSodLight, qCyanLight);

    buildOutdoorQuayCinema(qx + 2.8, qy + 0.06, qz - 6.8, 0.18, 'Harbor Quay Oulipo SCION Screen');
  }

  // Operable Severn Threshold Door (hinged at s = -1.3, f = 0)
  const [hingeX, hingeZ] = toW(0, -1.3);
  const doorPivot = new THREE.Group();
  doorPivot.position.set(hingeX, y0 + 0.1, hingeZ);
  doorPivot.rotation.y = rotY + severnState.doorAngle;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.95, 0.12), matTimberDoor);
  leaf.position.set(1.28, 1.48, 0);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.22), matBrass);
  handle.position.set(2.32, 1.38, 0);
  const glassPane = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.14), matWarmGlow);
  glassPane.position.set(1.28, 1.95, 0);
  const doorHit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 1.2), matHitProxy);
  doorHit.position.set(1.28, 1.65, 0);
  addDiegeticTarget(doorHit, {
    kind: 'severn-door',
    getAnchor: () => new THREE.Vector3(severnState.thresholdX, y0 + 3.25, severnState.thresholdZ),
    getWhisper: () =>
      pilot.doorOpen
        ? 'The Severn 3D Door · Open (13.5 kHz) — Click to Close Lobby'
        : 'The Severn 3D Door · Closed (580 Hz) — Click to Open & Enter Nolli Depot',
  });
  doorPivot.add(leaf, handle, glassPane, doorHit);
  g.add(doorPivot);
  severnState.doorPivot = doorPivot;

  // Dynamic doorway collider: blocks passage when pilot.doorOpen === false!
  const [d0x, d0z] = toW(0, -1.35);
  const [d1x, d1z] = toW(0, 1.35);
  wallColliders.push({
    x0: d0x,
    z0: d0z,
    x1: d1x,
    z1: d1z,
    y: y0,
    activeFn: () => !pilot.doorOpen,
  });

  const [thX, thZ] = toW(0.8, 0);
  severnState.thresholdX = thX;
  severnState.thresholdZ = thZ;

  // Interior Nolli Water Relay + Reception Table + Warm Interior Lamp
  const [relX, relZ] = toW(-6.8, -4.4);
  g.add(makePart(new THREE.CylinderGeometry(0.95, 1.08, 0.55, 16), matLimestone, relX, y0 + 0.35, relZ));
  g.add(makePart(new THREE.CylinderGeometry(0.24, 0.28, 2.1, 12), matCyanRelay, relX, y0 + 1.4, relZ));
  const relRing = makePart(new THREE.TorusGeometry(0.68, 0.08, 8, 24), matCyanRelay, relX, y0 + 0.68, relZ);
  relRing.rotation.x = Math.PI / 2;
  g.add(relRing);
  const relHit = makePart(new THREE.CylinderGeometry(1.35, 1.35, 2.8, 12), matHitProxy, relX, y0 + 1.4, relZ);
  addDiegeticTarget(relHit, {
    kind: 'water-relay',
    nodeId: 'severn-relay',
    getAnchor: () => new THREE.Vector3(relX, y0 + 2.85, relZ),
    getWhisper: () => `Severn Nolli Standpipe (${(pilot.waterLiters || 5).toFixed(1)}L) — Click to Draw +5L Cyan`,
  });
  g.add(relHit);

  const [tblX, tblZ] = toW(-4.4, 2.4);
  g.add(makePart(new THREE.BoxGeometry(2.1, 0.86, 1.05), matTimberDoor, tblX, y0 + 0.5, tblZ, rotY));

  const [bekX, bekZ] = toW(-1.15, 0.65);
  severnState.bekelePos.set(bekX, y0 + 0.15, bekZ);

  // Warm interior lamp casting light through open threshold onto pavement
  const vestLight = new THREE.PointLight('#ffb668', pilot.doorOpen ? 3.2 : 1.1, 24, 1.5);
  const [vlX, vlZ] = toW(-2.0, 0);
  vestLight.position.set(vlX, y0 + 3.4, vlZ);
  scene.add(vestLight);
  severnState.vestibuleLight = vestLight;

  const cyanLight = new THREE.PointLight('#18b4ff', 0.95, 10, 1.8);
  cyanLight.position.set(relX, y0 + 2.2, relZ);
  scene.add(cyanLight);

  scene.add(g);

  interactiveNodes.push({
    id: 'severn-threshold',
    kind: 'threshold',
    label: 'Severn Threshold Door & Parcel Handoff',
    x: thX,
    y: y0,
    z: thZ,
    radius: 6.8,
    provenance: 'checked',
    onAct: () => cycleParcelHandoff(),
  });
  interactiveNodes.push({
    id: 'severn-relay',
    kind: 'relay',
    label: 'Severn Nolli Cyan Water Relay (+5L)',
    x: relX,
    y: y0,
    z: relZ,
    radius: 4.5,
    provenance: 'recorded',
    onAct: () => {
      const nextL = Math.min(20, (pilot.waterLiters || 5) + 5);
      savePilotState({ waterLiters: nextL, coolingWet: true });
      if (shaderSuite?.audio) shaderSuite.audio.playPour();
      showSpeech('SEVERN NOLLI CISTERN', `Standpipe replenished: ${nextL.toFixed(1)}L electric-cyan reserve active.`);
    },
  });
}

// Build Regional Nolli Depots + Remaining 13 Poem Sets
for (const s of SETS) {
  if (s.num === '01') continue;
  const y0 = Math.max(hAt(s.x, s.y), 0.35);
  const g = new THREE.Group();
  g.position.set(s.x, y0, s.y);

  if (s.num === '14') {
    // Brief 6 & 9: The Black — explicitly nongeographic threshold disc outside street network
    const voidDisc = new THREE.Mesh(
      new THREE.CircleGeometry(22, 48),
      new THREE.MeshStandardMaterial({ color: '#05070c', roughness: 0.14, metalness: 0.65 })
    );
    voidDisc.rotation.x = -Math.PI / 2;
    voidDisc.position.y = 0.08;
    const dashedRing = new THREE.Mesh(
      new THREE.TorusGeometry(22, 0.14, 8, 64),
      new THREE.MeshBasicMaterial({ color: '#b88cff' })
    );
    dashedRing.rotation.x = Math.PI / 2;
    dashedRing.position.y = 0.14;
    const frameL = makePart(new THREE.BoxGeometry(0.28, 2.9, 0.28), matTimberDoor, -1.1, 1.45, 0);
    const frameR = makePart(new THREE.BoxGeometry(0.28, 2.9, 0.28), matTimberDoor, 1.1, 1.45, 0);
    const frameT = makePart(new THREE.BoxGeometry(2.5, 0.28, 0.32), matBrass, 0, 2.95, 0);
    const ajarDoor = makePart(new THREE.BoxGeometry(1.95, 2.75, 0.1), matTimberDoor, -0.3, 1.4, 0.5, 0.65);
    const blackHit = makePart(new THREE.CylinderGeometry(2.4, 2.4, 3.6, 12), matHitProxy, 0, 1.8, 0);
    addDiegeticTarget(blackHit, {
      kind: 'black-door',
      getAnchor: () => new THREE.Vector3(s.x, y0 + 3.4, s.y),
      getWhisper: () => 'Poem 14 · The Old Door in The Black — Click Nongeographic Cut to Severn',
    });
    g.add(voidDisc, dashedRing, frameL, frameR, frameT, ajarDoor, blackHit);
    scene.add(g);
    interactiveNodes.push({
      id: 'set-14',
      kind: 'nongeographic',
      label: 'Poem 14 · The Old Door in The Black (Nongeographic Account Cut)',
      x: s.x,
      y: y0,
      z: s.y,
      radius: 8,
      provenance: 'invented',
      onAct: () => {
        savePilotState({ poem: '14', district: 'the-black' });
        jumpToPreset('severn');
        showSpeech('NONGEOGRAPHIC THRESHOLD', 'Account cut from The Black back to Poem 01 (The Severn) without street-graph traversal.');
      },
    });
    continue;
  }

  // Enterable open-front Nolli pavilion + poem landmark + cyan water relay
  g.add(makePart(new THREE.BoxGeometry(16, 0.18, 14), matLimestone, 0, 0.09, 0));
  // Colonade piers + cornice roof with open central courtyard lightwell
  for (const px of [-7.2, 7.2]) {
    for (const pz of [-6.2, 0, 6.2]) {
      g.add(makePart(new THREE.BoxGeometry(0.85, 5.2, 0.85), matWarmPlaster, px, 2.6, pz));
    }
  }
  g.add(makePart(new THREE.BoxGeometry(15.4, 4.8, 0.5), matSevernBrick, 0, 2.5, -6.4));
  g.add(makePart(new THREE.BoxGeometry(16.6, 0.55, 4.2), matLimestone, 0, 5.35, -4.6));
  g.add(makePart(new THREE.BoxGeometry(16.6, 0.55, 4.2), matLimestone, 0, 5.35, 4.6));

  // Type-specific sculptural centerpiece
  if (s.type === 'gates') {
    g.add(makePart(new THREE.BoxGeometry(3.4, 22, 3.4), matWarmPlaster, -6.5, 11, -2));
    g.add(makePart(new THREE.BoxGeometry(3.4, 22, 3.4), matWarmPlaster, 6.5, 11, -2));
    g.add(makePart(new THREE.BoxGeometry(17.5, 2.6, 3.6), matLimestone, 0, 21.5, -2));
  } else if (s.type === 'temple') {
    g.add(makePart(new THREE.CylinderGeometry(6.8, 7.2, 0.9, 24), matWarmPlaster, 0, 0.5, 0));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(5.6, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), matLimestone);
    dome.position.set(0, 5.6, 0);
    g.add(dome);
  } else if (s.type === 'chapel') {
    g.add(makePart(new THREE.BoxGeometry(11, 7.8, 8), matLimestone, 0, 3.9, -1));
    g.add(makePart(new THREE.ConeGeometry(5.8, 4.5, 4), matSevernBrick, 0, 10.0, -1, Math.PI * 0.25));
  }

  // Cyan Water Relay Standpipe + Curb Loading Bollard
  g.add(makePart(new THREE.CylinderGeometry(0.75, 0.9, 0.48, 14), matLimestone, 0, 0.32, 0.5));
  g.add(makePart(new THREE.CylinderGeometry(0.18, 0.22, 1.85, 12), matCyanRelay, 0, 1.25, 0.5));
  g.add(makePart(new THREE.SphereGeometry(0.24, 10, 8), matWarmGlow, 0, 4.8, -4.2));
  const depHit = makePart(new THREE.CylinderGeometry(2.2, 2.2, 3.2, 12), matHitProxy, 0, 1.5, 0.5);
  addDiegeticTarget(depHit, {
    kind: 'depot-relay',
    poemNum: s.num,
    title: s.title,
    place: s.place,
    getAnchor: () => new THREE.Vector3(s.x, y0 + 2.9, s.y + 0.5),
    getWhisper: () => `Poem ${s.num} · ${s.title} Nolli Standpipe — Click to Draw +2.5L Cyan`,
  });
  g.add(depHit);

  scene.add(g);
  interactiveNodes.push({
    id: `set-${s.num}`,
    kind: 'depot',
    label: `Poem ${s.num} · ${s.title} Nolli Relay`,
    x: s.x,
    y: y0,
    z: s.y,
    radius: 7.5,
    provenance: s.region === 'baltimere' ? 'recorded' : 'inferred',
    onAct: () => {
      savePilotState({ poem: s.num, waterLiters: Math.min(20, (pilot.waterLiters || 5) + 2.5) });
      if (shaderSuite?.audio) shaderSuite.audio.playPour();
      showSpeech(`POEM ${s.num} · ${s.title.toUpperCase()}`, `${s.place} — Cyan water relay synchronized with Severn ledger.`);
    },
  });
}

// ---------------------------------------------------------------------------
// 9. Multi-Species Layered 3D Instanced Trees + Soil/Curb Planters + Brush Tool
// ---------------------------------------------------------------------------
function makeColoredGeo(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const c = new THREE.Color(hex);
  const cnt = g.attributes.position.count;
  const arr = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  for (const k of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  }
  return g;
}

function buildTreeSpeciesGeometries() {
  const cyl = (rTop, rBot, h, x = 0, y = 0, z = 0, rz = 0, rx = 0) => {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, 8);
    g.translate(0, h * 0.5, 0);
    if (rz) g.rotateZ(rz);
    if (rx) g.rotateX(rx);
    g.translate(x, y, z);
    return g;
  };
  // Flattened Mediterranean parasol canopy tier (never a crude single cone or sphere!)
  const parasol = (rx, ry, rz, x, y, z) => {
    const g = new THREE.DodecahedronGeometry(1.0, 1);
    g.scale(rx, ry, rz);
    g.translate(x, y, z);
    return g;
  };
  // Tapered cypress spire segment
  const spire = (r, h, x, y, z) => {
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(1.0, h / Math.max(0.05, r * 2), 1.0);
    g.translate(x, y, z);
    return g;
  };

  // 0: Mediterranean Maritime Umbrella Pine (Pinus pinea - forked reddish bark + wide dark-olive parasol tiers)
  const maritimeUmbrellaPine = mergeGeometries([
    makeColoredGeo(cyl(0.026, 0.048, 0.54, 0, 0, 0, 0.04), '#4e3526'),
    makeColoredGeo(cyl(0.015, 0.025, 0.30, 0.01, 0.48, 0, -0.52, 0.18), '#5b3f2e'),
    makeColoredGeo(cyl(0.015, 0.025, 0.29, -0.01, 0.50, 0, 0.48, -0.20), '#5b3f2e'),
    makeColoredGeo(cyl(0.013, 0.021, 0.26, 0, 0.52, 0.01, 0.14, 0.48), '#5b3f2e'),
    makeColoredGeo(parasol(0.36, 0.095, 0.34, 0, 0.78, 0), '#1f3d25'),
    makeColoredGeo(parasol(0.26, 0.082, 0.25, -0.14, 0.73, 0.08), '#274b2e'),
    makeColoredGeo(parasol(0.25, 0.080, 0.24, 0.15, 0.74, -0.07), '#19331f'),
    makeColoredGeo(parasol(0.28, 0.085, 0.27, 0.02, 0.87, 0.02), '#2e5735'),
  ]);

  // 1: Coastal Aleppo Maritime Pine (wind-sculpted crooked trunk + asymmetric dark-olive bough pads)
  const aleppoPine = mergeGeometries([
    makeColoredGeo(cyl(0.024, 0.044, 0.46, 0, 0, 0, -0.09), '#4a3224'),
    makeColoredGeo(cyl(0.016, 0.026, 0.32, 0.04, 0.42, 0, -0.44, 0.12), '#593d2d'),
    makeColoredGeo(cyl(0.014, 0.022, 0.26, 0.02, 0.45, 0, 0.46, -0.24), '#593d2d'),
    makeColoredGeo(parasol(0.30, 0.088, 0.28, 0.12, 0.68, 0.04), '#214128'),
    makeColoredGeo(parasol(0.24, 0.078, 0.23, -0.11, 0.65, -0.06), '#1a3520'),
    makeColoredGeo(parasol(0.26, 0.085, 0.25, 0.05, 0.80, 0.02), '#2b5232'),
    makeColoredGeo(parasol(0.19, 0.070, 0.18, 0.16, 0.86, -0.03), '#34603b'),
  ]);

  // 2: Layered Harbor Stone Pine (4 distinct horizontal dark-olive needle shelves)
  const stonePine = mergeGeometries([
    makeColoredGeo(cyl(0.024, 0.046, 0.56), '#483122'),
    makeColoredGeo(cyl(0.014, 0.022, 0.24, 0, 0.44, 0, -0.58, 0.10), '#563b2a'),
    makeColoredGeo(cyl(0.014, 0.022, 0.24, 0, 0.50, 0, 0.56, -0.12), '#563b2a'),
    makeColoredGeo(parasol(0.32, 0.075, 0.31, 0, 0.56, 0), '#1b3721'),
    makeColoredGeo(parasol(0.28, 0.075, 0.27, 0.04, 0.69, -0.02), '#23462a'),
    makeColoredGeo(parasol(0.23, 0.072, 0.22, -0.03, 0.81, 0.03), '#2b5332'),
    makeColoredGeo(parasol(0.16, 0.065, 0.16, 0, 0.91, 0), '#33613b'),
  ]);

  // 3: Mediterranean Columnar Cypress Cluster (twin/triple dark-cypress spires in one grove)
  const cypressCluster = mergeGeometries([
    makeColoredGeo(cyl(0.020, 0.034, 0.24, -0.06, 0, 0.03), '#443225'),
    makeColoredGeo(spire(0.115, 0.66, -0.06, 0.50, 0.03), '#183420'),
    makeColoredGeo(spire(0.085, 0.42, -0.06, 0.78, 0.03), '#21452b'),
    makeColoredGeo(cyl(0.016, 0.028, 0.20, 0.09, 0, -0.04), '#443225'),
    makeColoredGeo(spire(0.095, 0.54, 0.09, 0.42, -0.04), '#1f4027'),
    makeColoredGeo(spire(0.068, 0.34, 0.09, 0.64, -0.04), '#295233'),
  ]);

  // 4: Tall Solitary Cypress & Olive Undergrowth Pair
  const tallCypressPair = mergeGeometries([
    makeColoredGeo(cyl(0.022, 0.038, 0.25), '#463326'),
    makeColoredGeo(spire(0.125, 0.72, 0, 0.54, 0), '#1a3822'),
    makeColoredGeo(spire(0.090, 0.46, 0, 0.84, 0), '#254c2f'),
    makeColoredGeo(cyl(0.014, 0.024, 0.22, 0.16, 0, 0.08, 0.22), '#523b2c'),
    makeColoredGeo(parasol(0.16, 0.075, 0.15, 0.19, 0.30, 0.08), '#355938'),
  ]);

  return [maritimeUmbrellaPine, aleppoPine, stonePine, cypressCluster, tallCypressPair];
}

// Carved pale limestone curb tree-pit planter geometry with dark loam soil
const planterGeo = mergeGeometries([
  makeColoredGeo(new THREE.BoxGeometry(2.2, 0.28, 2.2).translate(0, 0.14, 0), '#d6cec0'),
  makeColoredGeo(new THREE.BoxGeometry(2.34, 0.07, 2.34).translate(0, 0.26, 0), '#e2dbd0'),
  makeColoredGeo(new THREE.BoxGeometry(1.72, 0.29, 1.72).translate(0, 0.145, 0), '#2d2117'),
]);

const treeGeos = buildTreeSpeciesGeometries();
const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0.03, flatShading: true });
const MAX_PER_SPECIES = 2600;
const treeMeshes = treeGeos.map((geo) => {
  const im = new THREE.InstancedMesh(geo, treeMat, MAX_PER_SPECIES);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.count = 0;
  im.frustumCulled = false;
  scene.add(im);
  return im;
});

const MAX_PLANTERS = 2400;
const planterMesh = new THREE.InstancedMesh(planterGeo, treeMat, MAX_PLANTERS);
planterMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
planterMesh.count = 0;
planterMesh.frustumCulled = false;
scene.add(planterMesh);

// Streetlamps & Custom Cyan Relays for Street Brush
const lampGeo = mergeGeometries([
  makeColoredGeo(new THREE.CylinderGeometry(0.07, 0.11, 4.6, 8).translate(0, 2.3, 0), '#232a34'),
  makeColoredGeo(new THREE.BoxGeometry(0.9, 0.1, 0.14).translate(0.38, 4.55, 0), '#232a34'),
  makeColoredGeo(new THREE.SphereGeometry(0.22, 10, 8).translate(0.75, 4.42, 0), '#ffc478'),
]);
const MAX_LAMPS = 900;
const streetLampMesh = new THREE.InstancedMesh(
  lampGeo,
  new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ff9d42', emissiveIntensity: 0.35, roughness: 0.5 }),
  MAX_LAMPS
);
streetLampMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
streetLampMesh.count = 0;
streetLampMesh.frustumCulled = false;
scene.add(streetLampMesh);

const relayBrushGeo = mergeGeometries([
  makeColoredGeo(new THREE.CylinderGeometry(0.55, 0.65, 0.36, 12).translate(0, 0.18, 0), '#cfc6b8'),
  makeColoredGeo(new THREE.CylinderGeometry(0.16, 0.2, 1.65, 12).translate(0, 1.0, 0), '#18b4ff'),
]);
const customRelayMesh = new THREE.InstancedMesh(relayBrushGeo, matCyanRelay, 300);
customRelayMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
customRelayMesh.count = 0;
customRelayMesh.frustumCulled = false;
scene.add(customRelayMesh);

// Soil & Curb Placement Validator (Brief 3 & 6)
function canPlantTreeAt(x, z) {
  const y = hAt(x, z);
  if (y < 0.35) return null; // Never in water
  if (inBlackNonRoadZone(x, z)) return null;
  if (hitsBuilding(x, z)) return null;
  if (nearAnySet(x, z, 5.5)) return null;
  const nr = nearestRoad(x, z, 28);
  if (nr && nr.d < nr.w * 0.5 + 1.1) return null; // Never inside asphalt lane
  const needsPlanter = urbanFactorAt(x, z) > 0.32 || (nr && nr.d < nr.w * 0.5 + 5.5);
  return { y, needsPlanter };
}

function chooseRegionalSpecies(x, z, idx) {
  // Condesa / Atlantis gets Jacarandas & Cypresses; Coast gets Palms/Pines; Baltimere gets Oaks & Pines
  const dAtlantis = Math.hypot(x - 6750, z - 2850);
  const y = hAt(x, z);
  if (y < 3.2 && idx % 3 === 0) return 4; // Coastal Palm
  if (dAtlantis < 1400) return idx % 3 === 0 ? 3 : 1; // Jacaranda / Cypress
  if (y > 42) return 2; // Pine
  return idx % 4 === 0 ? 2 : 0; // Chesapeake Oak / Pine
}

const SPECIES_NAMES = [
  'Mediterranean Maritime Pine',
  'Coastal Aleppo Pine',
  'Layered Harbor Stone Pine',
  'Columnar Cypress Cluster',
  'Tall Cypress & Olive Pair',
];
const CURB_PITS_STORAGE_KEY = 'make_photo_island_pits_v1';
let savedPitSpecies = {};
try {
  savedPitSpecies = JSON.parse(localStorage.getItem(CURB_PITS_STORAGE_KEY) || '{}') || {};
} catch {
  savedPitSpecies = {};
}
function persistPitSpecies() {
  try {
    localStorage.setItem(CURB_PITS_STORAGE_KEY, JSON.stringify(savedPitSpecies));
  } catch {
    // Ignore storage quota
  }
}

const treePitsGroup = new THREE.Group();
scene.add(treePitsGroup);
const interactiveTreePits = [];

function createInteractiveCurbPit({ id, x, z, initialSpecies = 0, heightM = 9.4, isSoilPatch = false }) {
  const y = Math.max(hAt(x, z), 0.32);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Carved stone curb rim (or raw soil border) + recessed rich dark loam soil bed
  const rimMat = isSoilPatch
    ? new THREE.MeshStandardMaterial({ color: '#786c5c', roughness: 0.86 })
    : (foundryMats.limestone || new THREE.MeshStandardMaterial({ color: '#c8bfb0', roughness: 0.78 }));
  const soilMat = new THREE.MeshStandardMaterial({
    color: '#261c14',
    roughness: 0.95,
  });
  const rim = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.22, 2.16), rimMat);
  rim.position.y = 0.11;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.24, 1.74), soilMat);
  soil.position.y = 0.12;
  const cyanCollar = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.82, 24),
    new THREE.MeshBasicMaterial({ color: '#18b4ff', side: THREE.DoubleSide, transparent: true, opacity: 0.14 })
  );
  cyanCollar.rotation.x = -Math.PI / 2;
  cyanCollar.position.y = 0.25;
  g.add(rim, soil, cyanCollar);

  const treeHolder = new THREE.Group();
  treeHolder.position.y = -0.06;
  g.add(treeHolder);

  const spMeshes = treeGeos.map((geo, idx) => {
    const m = new THREE.Mesh(geo, treeMat);
    m.scale.setScalar(heightM);
    m.rotation.y = ((idx * 1.3 + x * 0.1) % (Math.PI * 2));
    m.visible = false;
    treeHolder.add(m);
    return m;
  });

  const savedVal = savedPitSpecies[id];
  const curSp = typeof savedVal === 'number' ? savedVal : initialSpecies;

  const pitRec = {
    id,
    x,
    y,
    z,
    heightM,
    species: curSp, // -1 = bare soil patch, 0..4 = 5 layered 3D tree species
    group: g,
    treeHolder,
    spMeshes,
    cyanCollar,
    growScale: 1.0,
  };

  function syncPitMeshes() {
    pitRec.spMeshes.forEach((m, idx) => {
      m.visible = idx === pitRec.species;
    });
    pitRec.cyanCollar.material.opacity = pitRec.species < 0 ? 0.36 : 0.12;
  }
  syncPitMeshes();
  pitRec.sync = syncPitMeshes;

  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.9, 4.2, 2.9), matHitProxy);
  hit.position.y = 1.9;
  addDiegeticTarget(hit, {
    kind: 'tree-pit',
    pit: pitRec,
    getAnchor: () => new THREE.Vector3(x, y + (pitRec.species >= 0 ? Math.min(5.2, heightM * 0.58) : 1.15), z),
    getWhisper: () =>
      pitRec.species < 0
        ? 'Curb Soil Patch · Unplanted — Click to Plant 3D Tree Species (1/5)'
        : `Stone Curb Tree-Pit · ${SPECIES_NAMES[pitRec.species]} (${pitRec.species + 1}/5) — Click to Cycle Species`,
  });
  g.add(hit);
  treePitsGroup.add(g);
  interactiveTreePits.push(pitRec);
  return pitRec;
}

const baseTrees = [];
const baseLamps = [];

{
  // Interactive Stone Curb Tree-Pits & Soil Patches flanking Cathedral St outside The Severn
  const severnPitSpecs = [
    [5.2, 11.4, 0, 9.8, false],   // Mediterranean Maritime Umbrella Pine on left flank
    [7.4, 4.8, -1, 9.0, true],    // Open curb soil patch ready to plant
    [5.2, -11.4, 3, 10.2, false], // Columnar Cypress Cluster on right flank
    [13.5, 11.2, 2, 9.6, false],  // Layered Harbor Stone Pine
    [13.8, -11.2, 1, 9.4, false], // Coastal Aleppo Pine
    [18.2, 9.8, 4, 9.6, false],   // Tall Cypress & Olive Pair
  ];
  severnPitSpecs.forEach(([fOff, sOff, spIdx, hM, isSoil], idx) => {
    const tx = severnState.cx + severnState.ux * fOff + severnState.vx * sOff;
    const tz = severnState.cz + severnState.uz * fOff + severnState.vz * sOff;
    createInteractiveCurbPit({
      id: `severn-pit-${idx}`,
      x: tx,
      z: tz,
      initialSpecies: spIdx,
      heightM: hM,
      isSoilPatch: isSoil,
    });
  });

  // Regional Stone Curb Tree-Pits & Soil Patches across the 5 Harbor & Highland Districts
  const regionalPits = [
    ['ih-0', 2398, 3404, 0, false],
    ['ih-1', 2407, 3402, -1, true],
    ['ih-2', 2405, 3391, 4, false],
    ['fp-0', 3201, 3324, 0, false],
    ['fp-1', 3211, 3316, -1, true],
    ['fp-2', 3214, 3325, 2, false],
    ['ac-0', 6711, 2283, 3, false],
    ['ac-1', 6721, 2274, -1, true],
    ['ac-2', 6719, 2285, 1, false],
    ['co-0', 6553, 3656, 1, false],
    ['co-1', 6563, 3648, -1, true],
    ['co-2', 6562, 3658, 3, false],
    ['ch-0', 3885, 5065, 4, false],
    ['ch-1', 3895, 5056, -1, true],
    ['ch-2', 3896, 5066, 2, false],
  ];
  for (const [id, rx, rz, spIdx, isSoil] of regionalPits) {
    createInteractiveCurbPit({ id, x: rx, z: rz, initialSpecies: spIdx, heightM: 9.2, isSoilPatch: isSoil });
  }

  for (let i = 0; i < treesRaw.length; i++) {
    const [x, z, h] = treesRaw[i];
    if (interactiveTreePits.some((p) => Math.hypot(p.x - x, p.z - z) < 4.5)) continue;
    const check = canPlantTreeAt(x, z);
    if (!check) continue;
    const sp = chooseRegionalSpecies(x, z, i);
    baseTrees.push({ x, y: check.y, z, h: Math.max(6.5, h), sp, planter: check.needsPlanter, rot: (i * 1.73) % 6.28 });
  }

  // Seed warm sodium streetlamps along urban core streets (including Mount Vernon / Severn approach)
  for (let i = 0; i < roadSegments.length && baseLamps.length < 620; i += 4) {
    const seg = roadSegments[i];
    const mx = (seg.a[0] + seg.b[0]) * 0.5;
    const mz = (seg.a[1] + seg.b[1]) * 0.5;
    if (urbanFactorAt(mx, mz) < 0.25) continue;
    const off = seg.w * 0.5 + 1.25;
    const lx = mx - seg.tz * off;
    const lz = mz + seg.tx * off;
    const ly = hAt(lx, lz);
    if (ly < 0.4 || hitsBuilding(lx, lz)) continue;
    baseLamps.push({ x: lx, y: ly, z: lz, rot: Math.atan2(-seg.tz, seg.tx) });
  }
}

function loadCustomBrushItems() {
  try {
    const raw = localStorage.getItem(CUSTOM_BRUSH_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

let customBrushItems = loadCustomBrushItems();

function saveCustomBrushItems() {
  try {
    localStorage.setItem(CUSTOM_BRUSH_KEY, JSON.stringify(customBrushItems.slice(-600)));
  } catch {
    // Ignore storage quota
  }
}

function rebuildInstancedBotanyAndStreetKit() {
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const upY = new THREE.Vector3(0, 1, 0);
  const col = new THREE.Color();

  const spCounts = [0, 0, 0, 0, 0];
  let plCount = 0;
  let lmCount = 0;
  let rlCount = 0;

  const allTrees = [
    ...baseTrees,
    ...customBrushItems.filter((it) => it.kind === 'tree'),
  ];

  for (let i = 0; i < allTrees.length; i++) {
    const t = allTrees[i];
    const sp = Math.max(0, Math.min(4, t.sp || 0));
    const idx = spCounts[sp];
    if (idx >= MAX_PER_SPECIES) continue;
    q.setFromAxisAngle(upY, t.rot || 0);
    const h = t.h || 10;
    m4.compose(v.set(t.x, t.y - 0.15, t.z), q, sc.set(h, h, h));
    treeMeshes[sp].setMatrixAt(idx, m4);
    col.setHSL(0, 0, 0.88 + ((i % 7) - 3) * 0.03);
    treeMeshes[sp].setColorAt(idx, col);
    spCounts[sp]++;

    if (t.planter && plCount < MAX_PLANTERS) {
      q.setFromAxisAngle(upY, (t.rot || 0) * 0.5);
      m4.compose(v.set(t.x, t.y, t.z), q, sc.set(1, 1, 1));
      planterMesh.setMatrixAt(plCount++, m4);
    }
  }

  const allLamps = [
    ...baseLamps,
    ...customBrushItems.filter((it) => it.kind === 'lamp'),
  ];
  for (let i = 0; i < allLamps.length && lmCount < MAX_LAMPS; i++) {
    const l = allLamps[i];
    q.setFromAxisAngle(upY, l.rot || 0);
    m4.compose(v.set(l.x, l.y, l.z), q, sc.set(1, 1, 1));
    streetLampMesh.setMatrixAt(lmCount++, m4);
  }

  const customRelays = customBrushItems.filter((it) => it.kind === 'relay');
  for (let i = 0; i < customRelays.length && rlCount < 300; i++) {
    const r = customRelays[i];
    q.setFromAxisAngle(upY, 0);
    m4.compose(v.set(r.x, r.y, r.z), q, sc.set(1, 1, 1));
    customRelayMesh.setMatrixAt(rlCount++, m4);
  }

  treeMeshes.forEach((im, s) => {
    im.count = spCounts[s];
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });
  planterMesh.count = plCount;
  planterMesh.instanceMatrix.needsUpdate = true;
  streetLampMesh.count = lmCount;
  streetLampMesh.instanceMatrix.needsUpdate = true;
  customRelayMesh.count = rlCount;
  customRelayMesh.instanceMatrix.needsUpdate = true;

  $('brush-count-label').textContent = `${customBrushItems.length} custom planted`;
}

rebuildInstancedBotanyAndStreetKit();

// 3D Cyan Brush Cursor Ring
const brushCursor = new THREE.Mesh(
  new THREE.RingGeometry(0.92, 1.0, 48),
  new THREE.MeshBasicMaterial({ color: '#18b4ff', side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
);
brushCursor.rotation.x = -Math.PI / 2;
brushCursor.visible = false;
scene.add(brushCursor);

// ---------------------------------------------------------------------------
// 10. Driveable Expedition Cruiser + Curb-Parked Service Cruisers
// ---------------------------------------------------------------------------
function buildExpeditionCruiser(bodyHex = '#1f3652') {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.34, metalness: 0.52 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#8fd4ff', roughness: 0.12, metalness: 0.78, transparent: true, opacity: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.85 });

  // Ground contact shadow plate
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 4.9),
    new THREE.MeshBasicMaterial({ color: '#05080e', transparent: true, opacity: 0.58, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  g.add(shadow);

  const chassis = makePart(new THREE.BoxGeometry(2.08, 0.78, 4.55), bodyMat, 0, 0.72, 0);
  const cabin = makePart(new THREE.BoxGeometry(1.82, 0.68, 2.35), bodyMat, 0, 1.42, -0.15);
  const windshield = makePart(new THREE.BoxGeometry(1.74, 0.54, 2.42), glassMat, 0, 1.41, -0.15);
  const bumperF = makePart(new THREE.BoxGeometry(2.14, 0.24, 0.26), matDarkIron, 0, 0.44, -2.32);
  const bumperR = makePart(new THREE.BoxGeometry(2.14, 0.24, 0.26), matDarkIron, 0, 0.44, 2.32);
  g.add(chassis, cabin, windshield, bumperF, bumperR);

  // Roof rack + brass tripod + twin 20L cyan canisters
  g.add(makePart(new THREE.BoxGeometry(1.56, 0.08, 1.9), matBrass, 0, 1.80, -0.15));
  g.add(makePart(new THREE.BoxGeometry(0.28, 0.34, 0.42), matCyanRelay, -0.44, 1.98, -0.25));
  g.add(makePart(new THREE.BoxGeometry(0.28, 0.34, 0.42), matCyanRelay, 0.44, 1.98, 0.22));
  g.add(makePart(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 8), matBrass, 0, 1.92, -0.15).rotateX(Math.PI * 0.5));

  // Headlights & brake lamps
  for (const sx of [-0.72, 0.72]) {
    g.add(makePart(new THREE.BoxGeometry(0.36, 0.18, 0.1), matWarmGlow, sx, 0.78, -2.29));
    g.add(makePart(new THREE.BoxGeometry(0.34, 0.16, 0.1), matSevernRedFixture, sx, 0.78, 2.29));
  }

  const wheels = [];
  for (const [wx, wz] of [[-1.02, -1.42], [1.02, -1.42], [-1.02, 1.42], [1.02, 1.42]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16), tireMat);
    w.rotation.z = Math.PI * 0.5;
    w.position.set(wx, 0.38, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.30, 10), matBrass);
    w.add(hub);
    g.add(w);
    wheels.push(w);
  }
  const parcelCargo = createParcelBundle();
  parcelCargo.position.set(0, 1.98, 0.52);
  g.add(parcelCargo);

  const cruiserHit = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.35, 5.25), matHitProxy);
  cruiserHit.position.set(0, 1.15, 0);
  g.add(cruiserHit);

  g.userData = { wheels, parcelCargo, cruiserHit };
  return g;
}

const cruiser = buildExpeditionCruiser('#1b3858');
addDiegeticTarget(cruiser.userData.cruiserHit, {
  kind: 'cruiser',
  isPlayerCruiser: true,
  getAnchor: () => new THREE.Vector3(cruiser.position.x, cruiser.position.y + 2.45, cruiser.position.z),
  getWhisper: () =>
    state.mode === 'drive'
      ? 'Expedition Cruiser · Driving (WASD) — Click Street Curb or Press F to Step Out'
      : 'Curb Expedition Cruiser — Click to Board & Drive (WASD)',
});
scene.add(cruiser);

// Place a couple of curb-waiting regional delivery cruisers with real destinations
const curbDestinations = [
  { name: 'Mount Vernon Bay', x: severnState.curbX, z: severnState.curbZ, hd: severnState.curbHd },
  { name: 'Inner Harbor Wharf', x: 2412, z: 3398, hd: 1.2 },
  { name: 'Fells Point Promenade', x: 3208, z: 3326, hd: -0.6 },
  { name: 'Atlantis Light Gates Curb', x: 6722, z: 2282, hd: 2.1 },
  { name: 'Condesa Courtyard Curb', x: 6562, z: 3652, hd: 0.4 },
];
for (let i = 1; i < 4; i++) {
  const cd = curbDestinations[i];
  const npcVan = buildExpeditionCruiser(i % 2 === 0 ? '#3a4a5e' : '#5c3c34');
  npcVan.position.set(cd.x, Math.max(hAt(cd.x, cd.z), 0.3), cd.z);
  npcVan.rotation.y = -cd.hd;
  npcVan.userData.parcelCargo.visible = true;
  addDiegeticTarget(npcVan.userData.cruiserHit, {
    kind: 'service-cruiser',
    dest: cd,
    van: npcVan,
    getAnchor: () => new THREE.Vector3(npcVan.position.x, npcVan.position.y + 2.45, npcVan.position.z),
    getWhisper: () => `${cd.name} Cruiser — Click to Board & Drive`,
  });
  scene.add(npcVan);
}

// ---------------------------------------------------------------------------
// 11. Playable V9 Poet Hero + Upgraded Biomechanical V9 Regional Cast
//     + Atlantis Centro 3D Marble Winged Portal -> ../stage/#P06-S01
// ---------------------------------------------------------------------------
function shortestAngleDelta(from, to) {
  let d = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function buildAtlantisMarbleWingedPortal() {
  const px = 6710.2;
  const pz = 2271.2;
  const py = Math.max(hAt(px, pz), 0.35);
  const rotY = Math.atan2(6716 - px, 2278 - pz);

  const g = new THREE.Group();
  g.name = 'atlantis-marble-winged-portal';
  g.position.set(px, py, pz);
  g.rotation.y = rotY;

  const carraraMat = new THREE.MeshStandardMaterial({
    color: '#f2ede3',
    roughness: 0.34,
    metalness: 0.08,
  });
  const kintsugiMat = new THREE.MeshStandardMaterial({
    color: '#e5be6b',
    emissive: '#6a4b12',
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.88,
  });
  const veilMat = new THREE.MeshBasicMaterial({
    color: '#18b4ff',
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Stepped Carrara marble threshold plinth + kintsugi gold seam
  g.add(makePart(new THREE.BoxGeometry(4.2, 0.22, 1.35), carraraMat, 0, 0.11, 0));
  g.add(makePart(new THREE.BoxGeometry(3.6, 0.16, 1.05), carraraMat, 0, 0.28, 0));
  g.add(makePart(new THREE.BoxGeometry(3.64, 0.04, 1.08), kintsugiMat, 0, 0.21, 0));

  // Twin fluted marble piers + kintsugi inlays
  for (const sx of [-1.42, 1.42]) {
    g.add(makePart(new THREE.CylinderGeometry(0.24, 0.29, 3.65, 14), carraraMat, sx, 2.12, 0));
    g.add(makePart(new THREE.BoxGeometry(0.64, 0.26, 0.64), carraraMat, sx, 4.02, 0));
    g.add(makePart(new THREE.BoxGeometry(0.06, 3.4, 0.52), kintsugiMat, sx, 2.12, 0));
  }

  // Sculpted marble entablature + cyan tide arch slit + shimmering threshold veil
  g.add(makePart(new THREE.BoxGeometry(3.85, 0.44, 0.78), carraraMat, 0, 4.35, 0));
  g.add(makePart(new THREE.BoxGeometry(2.95, 0.09, 0.82), matCyanRelay, 0, 4.08, 0));
  const veilMesh = makePart(new THREE.PlaneGeometry(2.38, 3.65), veilMat, 0, 2.18, 0);
  g.add(veilMesh);

  // Articulated 3D Sculpted Marble Evolutionary Wings crowning the portal arch
  const wingPivots = [];
  const featherGeo = new THREE.ConeGeometry(0.13, 1.55, 5);
  for (const sx of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.95, 4.52, 0.08);
    const midSpan = new THREE.Group();
    midSpan.position.set(sx * 1.15, 0.48, 0);
    shoulder.add(midSpan);

    for (let f = 0; f < 6; f++) {
      const frac = f / 5;
      const blade = new THREE.Mesh(featherGeo, f === 0 ? kintsugiMat : carraraMat);
      blade.position.set(sx * (0.22 + frac * 0.92), 0.18 - frac * 0.14, -0.02 * f);
      blade.rotation.z = sx * (-0.55 - frac * 0.48);
      blade.scale.set(1.0, 0.82 + frac * 0.34, 0.32);
      shoulder.add(blade);
    }
    for (let f = 0; f < 5; f++) {
      const frac = f / 4;
      const tipBlade = new THREE.Mesh(featherGeo, f === 4 ? kintsugiMat : carraraMat);
      tipBlade.position.set(sx * (0.16 + frac * 0.88), 0.08 - frac * 0.16, -0.02 * f);
      tipBlade.rotation.z = sx * (-0.88 - frac * 0.42);
      tipBlade.scale.set(0.86, 0.95 + frac * 0.25, 0.26);
      midSpan.add(tipBlade);
    }
    g.add(shoulder);
    wingPivots.push({ sx, shoulder, midSpan });
  }

  const portalLight = new THREE.PointLight('#18b4ff', 2.4, 18, 1.5);
  portalLight.position.set(0, 3.2, 0.8);
  g.add(portalLight);

  const enterStage = () => {
    savePilotState({ poem: '06', district: 'atlantis-centro' });
    if (shaderSuite?.audio) shaderSuite.audio.playDoorTransition?.(true);
    window.location.href = '../stage/#P06-S01';
  };

  const hitBox = makePart(new THREE.BoxGeometry(3.6, 4.8, 1.5), matHitProxy, 0, 2.4, 0);
  addDiegeticTarget(hitBox, {
    kind: 'stage-portal',
    onEnter: enterStage,
    getAnchor: () => new THREE.Vector3(px, py + 5.1, pz),
    getWhisper: () => 'P06-S01 Marble Winged Portal - Click or Walk Through to Hero Stage',
  });
  g.add(hitBox);

  interactiveNodes.push({
    id: 'centro-stage-portal',
    kind: 'portal',
    label: 'Enter P06-S01 Atlantis Hero Stage',
    x: px,
    y: py,
    z: pz,
    radius: 4.8,
    provenance: 'inferred',
    onAct: enterStage,
  });

  scene.add(g);
  return {
    group: g,
    px,
    py,
    pz,
    veilMat,
    wingPivots,
    armed: false,
    enterStage,
  };
}

const atlantisStagePortal = buildAtlantisMarbleWingedPortal();

function spawnV9Actor({
  role,
  archetype,
  skinHex,
  coatHex,
  x,
  y,
  z,
  ry = 0,
  initialClip = 'idle',
  wingsMode = 'off',
  glasses = false,
  prop = 'none',
  seed = 1,
}) {
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.rotation.y = ry;

  // Sub-group for subtle turn banking & glide pitch without disturbing ground-pinned Y
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  // Articulated proxy while GLB streams
  const proxy = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.62 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#1b222c', roughness: 0.82 });
  proxy.add(makePart(new THREE.CylinderGeometry(0.19, 0.25, 0.82, 10), coatMat, 0, 1.08, 0));
  proxy.add(makePart(new THREE.SphereGeometry(0.14, 12, 10), skinMat, 0, 1.64, 0));
  const legL = makePart(new THREE.CylinderGeometry(0.06, 0.05, 0.66, 8), legMat, -0.1, 0.33, 0);
  const legR = makePart(new THREE.CylinderGeometry(0.06, 0.05, 0.66, 8), legMat, 0.1, 0.33, 0);
  proxy.add(legL, legR);
  tiltGroup.add(proxy);

  const carried = createParcelBundle();
  carried.position.set(0.24, 1.02, 0.26);
  carried.visible = false;
  tiltGroup.add(carried);

  scene.add(root);

  const actor = {
    root,
    tiltGroup,
    proxy,
    legL,
    legR,
    carried,
    v9: null,
    v8: null,
    clip: initialClip,
    phase: Math.random() * 6,
    groundY: y,
  };

  createHeroOrCastV9({
    THREE,
    loader: gltfLoader,
    role,
    archetype,
    wingsMode,
    glasses,
    prop,
    groundY: y,
    seed,
    initialClip,
  })
    .then((inst) => {
      if (!inst) return;
      inst.root.position.set(0, 0, 0);
      inst.root.rotation.set(0, 0, 0);
      tiltGroup.add(inst.root);
      proxy.visible = false;
      actor.v9 = inst;
      actor.v8 = inst;
      inst.setGroundY(actor.groundY);
    })
    .catch((err) => {
      console.warn('V9 character load warning:', err);
    });

  return actor;
}

const playerActor = spawnV9Actor({
  role: 'poet_hero',
  archetype: 'adult_m',
  skinHex: '#8d5b3e',
  coatHex: '#181d2c',
  x: severnState.thresholdX,
  y: severnState.y0,
  z: severnState.thresholdZ,
  initialClip: 'idle',
  wingsMode: 'marble',
  glasses: true,
  prop: (pilot.parcelHolder || 'player') === 'player' ? 'parcel' : 'none',
  seed: 1,
});

// Diegetic click-on-self hitbox to toggle sunglasses & P06-S01 wings (or Shift+Click to co-evolve)
{
  const selfHit = makePart(new THREE.CylinderGeometry(0.56, 0.56, 1.92, 10), matHitProxy, 0, 0.96, 0);
  addDiegeticTarget(selfHit, {
    kind: 'player-self',
    getAnchor: () => new THREE.Vector3(playerActor.root.position.x, playerActor.root.position.y + 2.08, playerActor.root.position.z),
    getWhisper: () => {
      const wMode = playerActor.v9?.getWingsMode ? playerActor.v9.getWingsMode() : 'marble';
      const gState = playerActor.v9?.getGlasses ? playerActor.v9.getGlasses() : true;
      const gLabel = gState === 'up' ? 'Hinged Up' : gState ? 'On' : 'Off';
      return `Poet Hero V9 (Glasses: ${gLabel}, Wings: ${wMode}) - Click or Press G to Cycle | V Evolve`;
    },
  });
  playerActor.root.add(selfHit);
}

const HERO_GEAR_PRESETS = [
  { glasses: true, wings: 'marble', label: 'Brass Sunglasses On + Sculpted P06 Marble Wings' },
  { glasses: false, wings: 'angel', label: 'Bare Eyes + P06 Angel Cutout Wings' },
  { glasses: 'up', wings: 'raven', label: 'Sunglasses Hinged Up + Nevermore Raven Wings' },
  { glasses: true, wings: 'folded', label: 'Brass Sunglasses On + Folded Marble Wings' },
  { glasses: false, wings: 'off', label: 'Bare Eyes + Street Tracksuit Silhouette (Wings Off)' },
];
let heroGearIdx = 0;
let heroEvoSeed = 11;

function cycleHeroGear() {
  heroGearIdx = (heroGearIdx + 1) % HERO_GEAR_PRESETS.length;
  const preset = HERO_GEAR_PRESETS[heroGearIdx];
  if (playerActor.v9) {
    playerActor.v9.setGlasses(preset.glasses);
    playerActor.v9.setWingsMode(preset.wings);
  }
  if (shaderSuite?.audio) shaderSuite.audio.playShutter?.();
  setWorldSpeech(
    new THREE.Vector3(state.px, state.py + state.jumpY + 2.15, state.pz),
    'POET HERO V9 GEAR',
    preset.label,
    2600
  );
}

function evolvePlayerHero() {
  if (!playerActor.v9) return;
  const pheno = evolveHeroPhenotype(playerActor.v9, {
    poem: pilot.poem || '06',
    shotKind: state.jumpY > 0.08 ? 'gate-glide' : 'street',
    bgLuminance: 0.26,
    seed: heroEvoSeed++,
  });
  syncPilotVisuals();
  if (shaderSuite?.audio) shaderSuite.audio.playShutter?.();
  if (pheno) {
    setWorldSpeech(
      new THREE.Vector3(state.px, state.py + state.jumpY + 2.15, state.pz),
      `HERO PHENOTYPE GEN ${pheno.generation}`,
      `Poem ${pheno.poem} - Wings: ${pheno.wingsMode}, Glasses: ${String(pheno.glasses)}, Clip: ${pheno.clip}`,
      3000
    );
  }
}

const castDefs = [
  {
    id: 'bekele',
    role: 'bekele',
    name: 'Bekele · Severn Steward',
    archetype: 'adult_m',
    skinHex: '#7a4b32',
    coatHex: '#9a6842',
    x: severnState.bekelePos.x,
    y: severnState.bekelePos.y,
    z: severnState.bekelePos.z,
    ry: Math.atan2(severnState.thresholdX - severnState.bekelePos.x, severnState.thresholdZ - severnState.bekelePos.z),
    homeClip: 'listen',
    altClip: 'fold-arms',
    seed: 2,
    line: 'Welcome to 701 Cathedral St. Hand me the Severn parcel or close the vestibule door to hear the street quiet down.',
  },
  {
    id: 'hiwot',
    role: 'hiwot',
    name: 'Hiwot · Inner Harbor Warden',
    archetype: 'adult_f',
    skinHex: '#8c5a3e',
    coatHex: '#2f6d78',
    x: 2394,
    y: Math.max(hAt(2394, 3388), 0.5),
    z: 3388,
    ry: Math.atan2(2402 - 2394, 3398 - 3388),
    homeClip: 'water',
    altClip: 'listen',
    seed: 3,
    line: 'The white temple stands on the chapel stones; every cyan standpipe feeds the harbor darkroom.',
  },
  {
    id: 'dawit',
    role: 'dawit',
    name: 'Dawit · Atlantis Archivist',
    archetype: 'elder',
    skinHex: '#7d523a',
    coatHex: '#6c5a88',
    x: 6706,
    y: Math.max(hAt(6706, 2268), 0.5),
    z: 2268,
    ry: Math.atan2(6716 - 6706, 2278 - 2268),
    homeClip: 'fold-arms',
    altClip: 'listen',
    seed: 4,
    line: 'At the Light Gates of Centro, +4 metres marks the Fall salt line across every older facade.',
  },
  {
    id: 'selam',
    role: 'selam',
    name: 'Selam · Condesa Courier',
    archetype: 'child7',
    skinHex: '#916043',
    coatHex: '#b86848',
    x: 6550,
    y: Math.max(hAt(6550, 3644), 0.5),
    z: 3644,
    ry: Math.atan2(6558 - 6550, 3652 - 3644),
    homeClip: 'carry',
    altClip: 'listen',
    seed: 5,
    line: 'Jacarandas only take root in the sidewalk soil pits here in Condesa.',
  },
];

const residents = castDefs.map((d) => {
  const actor = spawnV9Actor({
    ...d,
    initialClip: d.homeClip,
    prop: (pilot.parcelHolder || 'player') === d.id ? 'parcel' : (d.id === 'selam' ? 'jerikan' : 'none'),
  });
  const resRec = {
    ...d,
    actor,
    baseRy: d.ry,
    greetedNear: false,
    greetUntil: 0,
    speakUntil: 0,
    speakStart: 0,
    spokenText: '',
    activeRoleClip: d.homeClip,
  };
  const npcHit = makePart(new THREE.CylinderGeometry(0.78, 0.78, 2.1, 10), matHitProxy, 0, 1.05, 0);
  addDiegeticTarget(npcHit, {
    kind: 'resident',
    resident: resRec,
    getAnchor: () => new THREE.Vector3(actor.root.position.x, actor.root.position.y + 1.98, actor.root.position.z),
    getWhisper: () => {
      const holder = pilot.parcelHolder || 'player';
      const hasIt = holder === d.id;
      return hasIt
        ? `${d.name} (Holding Parcel + 5L Cyan) — Click to Retrieve`
        : `${d.name} — Click to Hand Off Parcel & 5L Cyan Jerrycan`;
    },
  });
  actor.root.add(npcHit);
  if (d.id !== 'bekele') {
    interactiveNodes.push({
      id: `npc-${d.id}`,
      kind: 'resident',
      label: `Talk to ${d.name}`,
      x: d.x,
      y: d.y,
      z: d.z,
      radius: 5.2,
      provenance: 'checked',
      onAct: () => handoffWithResident(resRec),
    });
  }
  return resRec;
});

const bekeleResident = residents[0];

// ---------------------------------------------------------------------------
// 12. Player / Cruiser / Camera State & Jump Presets
// ---------------------------------------------------------------------------
const state = {
  mode: 'walk', // 'walk' | 'drive'
  brushOpen: false,
  brushKind: 'grove',
  reverseAngle: false,
  px: severnState.cx + severnState.ux * 9.8 + severnState.vx * 1.1,
  pz: severnState.cz + severnState.uz * 9.8 + severnState.vz * 1.1,
  py: severnState.y0,
  phd: Math.atan2(-severnState.ux + severnState.vx * 0.08, severnState.uz - severnState.vz * 0.08),
  moveSpeed: 0,
  turnRate: 0,
  smoothBank: 0,
  smoothLean: 0,
  jumpY: 0,
  jumpVy: 0,
  gliding: false,
  touchGlideHold: 0,
  cx: severnState.curbX,
  cz: severnState.curbZ,
  cy: severnState.y0,
  chd: severnState.curbHd,
  cv: 0,
  driveCamYawOff: 0,
  camYaw: Math.atan2(-severnState.ux + severnState.vx * 0.08, severnState.uz - severnState.vz * 0.08),
  camPitch: -0.10,
  camDist: 10.2,
  curbDestIdx: 0,
  glideAnim: null,
};
let touchRig = null;

// Warm curb streetlamp illuminating player, Cruiser, Tripod & Severn stoop
const curbHeroLight = new THREE.PointLight('#ffca88', 2.4, 28, 1.4);
curbHeroLight.position.set(
  severnState.cx + severnState.ux * 8.2,
  severnState.y0 + 5.2,
  severnState.cz + severnState.uz * 8.2
);
scene.add(curbHeroLight);

let worldSpeechState = null; // { anchorVec3, speaker, text, until }
function setWorldSpeech(anchorVec3, speaker, text, durMs = 4600) {
  worldSpeechState = {
    anchorVec3: anchorVec3 ? anchorVec3.clone() : new THREE.Vector3(state.px, state.py + 2.1, state.pz),
    speaker,
    text,
    until: performance.now() + durMs,
  };
}

function showSpeech(speaker, text, anchorVec3 = null) {
  $('speech-speaker').textContent = speaker;
  $('speech-line').textContent = text;
  $('speech-toast').classList.add('visible');
  clearTimeout(showSpeech._t);
  showSpeech._t = setTimeout(() => $('speech-toast').classList.remove('visible'), 4600);
  setWorldSpeech(
    anchorVec3 || new THREE.Vector3(severnState.thresholdX, severnState.y0 + 2.4, severnState.thresholdZ),
    speaker,
    text,
    4600
  );
}

function syncPilotVisuals() {
  const holder = pilot.parcelHolder || 'player';
  const playerHoldsParcel = holder === 'player' && state.mode === 'walk';
  if (playerActor.v9) {
    playerActor.v9.setProp(playerHoldsParcel ? 'parcel' : 'none');
    playerActor.carried.visible = false;
  } else {
    playerActor.carried.visible = playerHoldsParcel;
  }
  for (const r of residents) {
    const npcHas = holder === r.id;
    if (r.actor.v9) {
      r.actor.v9.setProp(npcHas ? 'parcel' : (r.id === 'selam' ? 'jerikan' : 'none'));
      r.actor.carried.visible = false;
    } else {
      r.actor.carried.visible = npcHas;
    }
  }
  cruiser.userData.parcelCargo.visible = holder === 'cruiser' || (holder === 'player' && state.mode === 'drive');

  $('val-door-state').textContent = pilot.doorOpen ? 'OPEN (Street + Lobby)' : 'CLOSED (Muffled)';
  $('val-parcel-holder').textContent = holder.toUpperCase();
  $('btn-toggle-door').classList.toggle('active', !!pilot.doorOpen);
  $('prov-select').value = pilot.provenanceFilter || 'all';

  if (severnState.vestibuleLight) {
    severnState.vestibuleLight.intensity = pilot.doorOpen ? 3.2 : 1.0;
  }

  const mapsLink = $('link-to-maps');
  if (mapsLink) {
    mapsLink.href = `../maps/${formatPilotHash(pilot)}`;
  }
}

function toggleSevernDoor(stepInside = false) {
  const next = !pilot.doorOpen;
  savePilotState({ doorOpen: next, building: 'severn' });
  pilot = { ...pilot, doorOpen: next };
  if (shaderSuite?.audio) {
    shaderSuite.audio.setDoorOpen?.(next, true);
    shaderSuite.audio.playDoorTransition?.(next);
  }
  syncPilotVisuals();
  if (next && stepInside && state.mode === 'walk') {
    const [inStepX, inStepZ] = severnState.toW(-2.2, -0.4);
    const d = Math.hypot(state.px - severnState.thresholdX, state.pz - severnState.thresholdZ);
    if (d < 24) {
      state.glideAnim = {
        elapsed: 0,
        dur: 0.72,
        x0: state.px,
        z0: state.pz,
        x1: inStepX,
        z1: inStepZ,
        cx0: state.cx,
        cz0: state.cz,
        cx1: state.cx,
        cz1: state.cz,
        yaw0: state.camYaw,
        yaw1: Math.atan2(-severnState.ux, severnState.uz),
        arcH: 0,
        keepMode: true,
      };
    }
  }
  showSpeech(
    'SEVERN THRESHOLD DOOR',
    next
      ? 'Door opened (13.5 kHz): step inside the Nolli water depot.'
      : 'Door closed (580 Hz): vestibule sealed and street bed muffled.',
    new THREE.Vector3(severnState.thresholdX, severnState.y0 + 3.1, severnState.thresholdZ)
  );
}

function handoffWithResident(res) {
  const targetId = res?.id || 'bekele';
  const cur = pilot.parcelHolder || 'player';
  const next = cur === targetId ? 'player' : targetId;
  savePilotState({ parcelHolder: next, building: 'severn' });
  pilot = { ...pilot, parcelHolder: next };
  syncPilotVisuals();

  const spoken =
    next === targetId
      ? `${res.line} Parcel and 5L cyan jerrycan received.`
      : 'Parcel and 5L cyan jerrycan handed back to you for the road.';
  const nowMs = performance.now();
  if (res) {
    res.speakStart = nowMs;
    res.speakUntil = nowMs + 4200;
    res.spokenText = spoken;
    res.activeRoleClip = 'idle-talking';
    res.actor.v9?.playAction('idle-talking', 0.2);
  }
  if (playerActor.v9 && state.moveSpeed < 0.15) {
    playerActor.v9.playAction('greet', 0.22);
  }
  if (shaderSuite?.audio) shaderSuite.audio.playPour?.();
  if (shaderSuite?.speakLine) {
    shaderSuite.speakLine(res.name, spoken, targetId === 'bekele' ? 0.94 : 1.04);
  }
  showSpeech(
    res.name.toUpperCase(),
    spoken,
    new THREE.Vector3(res.actor.root.position.x, res.actor.root.position.y + 1.98, res.actor.root.position.z)
  );
}

function cycleParcelHandoff() {
  let nearestRes = bekeleResident;
  let bestD = Infinity;
  for (const r of residents) {
    const d = Math.hypot(state.px - r.actor.root.position.x, state.pz - r.actor.root.position.z);
    if (d < bestD) {
      bestD = d;
      nearestRes = r;
    }
  }
  handoffWithResident(nearestRes);
}

subscribePilotState((next) => {
  pilot = next;
  applyHourToSky(pilot.worldTime ?? 18.5);
  syncPilotVisuals();
});

// Time-of-day sky lighting
function applyHourToSky(hourVal) {
  const h = Number.isFinite(hourVal) ? hourVal : 18.5;
  const rad = ((h - 6) / 24) * Math.PI * 2;
  const sunY = Math.sin(rad);
  const day01 = THREE.MathUtils.clamp((sunY + 0.18) / 0.85, 0, 1);
  const dusk01 = Math.exp(-Math.pow((h - 18.6) / 1.8, 2)) + Math.exp(-Math.pow((h - 6.2) / 1.5, 2));

  skyUniforms.uSunDir.value.set(Math.cos(rad) * 0.8, Math.max(-0.25, sunY), -0.6).normalize();
  skyUniforms.uStars.value = THREE.MathUtils.clamp(1 - day01 * 1.35, 0, 0.85);

  const topNight = new THREE.Color('#061224');
  const topBlue = new THREE.Color('#0c1f38');
  const topDay = new THREE.Color('#1c4c82');
  skyUniforms.uTop.value.copy(topNight).lerp(topDay, day01).lerp(topBlue, dusk01 * 0.65);

  const horNight = new THREE.Color('#132946');
  const horDusk = new THREE.Color('#c8764b');
  const horDay = new THREE.Color('#7aa8cf');
  skyUniforms.uHor.value.copy(horNight).lerp(horDay, day01).lerp(horDusk, Math.min(1, dusk01 * 0.85));

  sunLight.intensity = 1.08 + day01 * 1.45 + dusk01 * 0.65;
  sunLight.color.set(dusk01 > 0.35 ? '#ffb874' : day01 > 0.5 ? '#fff1dc' : '#8cb8ec');
  hemiLight.intensity = 1.22 + day01 * 0.55;
  scene.fog.color.copy(skyUniforms.uHor.value).lerp(skyUniforms.uTop.value, 0.55);
}

applyHourToSky(pilot.worldTime ?? 18.5);

// Region & Poem Jump Presets
const JUMP_PRESETS = {
  severn: {
    label: 'The Severn - 701 Cathedral St',
    region: 'BALTIMERE - MOUNT VERNON',
    poem: '01',
    district: 'baltimere-mount-vernon',
    x: severnState.cx + severnState.ux * 9.8 + severnState.vx * 1.1,
    z: severnState.cz + severnState.uz * 9.8 + severnState.vz * 1.1,
    cx: severnState.curbX,
    cz: severnState.curbZ,
    yaw: Math.atan2(-severnState.ux + severnState.vx * 0.08, severnState.uz - severnState.vz * 0.08),
    prov: 'checked',
  },
  'inner-harbor': {
    label: 'Harbor Quay Oulipo Cinema & Promenade',
    region: 'BALTIMERE - INNER HARBOR QUAY',
    poem: '11',
    district: 'baltimere-inner-harbor',
    x: 2496,
    z: 3266,
    cx: 2484,
    cz: 3274,
    yaw: 3.05,
    prov: 'recorded',
  },
  'fells-point': {
    label: 'Corner Cafe & Harbor Cobbles',
    region: 'BALTIMERE · FELLS POINT',
    poem: '13',
    district: 'baltimere-fells-point',
    x: 3206,
    z: 3320,
    cx: 3216,
    cz: 3328,
    yaw: -0.65,
    prov: 'recorded',
  },
  centro: {
    label: 'The Light Gates · Resurrecting Atlantis',
    region: 'ATLANTIS · CENTRO HISTORICO',
    poem: '06',
    district: 'atlantis-centro',
    x: 6716,
    z: 2278,
    cx: 6726,
    cz: 2286,
    yaw: -0.75,
    prov: 'inferred',
  },
  condesa: {
    label: 'Condesa Jacaranda Courtyard',
    region: 'ATLANTIS · CONDESA',
    poem: '07',
    district: 'atlantis-condesa',
    x: 6558,
    z: 3652,
    cx: 6568,
    cz: 3660,
    yaw: -0.7,
    prov: 'inferred',
  },
  chapel: {
    label: 'Eroding Shore Chapel',
    region: 'CHAPEL · HOLLAND ISLAND',
    poem: '03',
    district: 'chapel-shore',
    x: 3890,
    z: 5060,
    cx: 3902,
    cz: 5068,
    yaw: -0.6,
    prov: 'recorded',
  },
  black: {
    label: 'The Old Door in The Black (Outside Street Network)',
    region: 'THE BLACK · NONGEOGRAPHIC ACCOUNT',
    poem: '14',
    district: 'the-black',
    x: BLACK_SET.x,
    z: BLACK_SET.y + 11,
    cx: severnState.curbX, // Cruiser stays parked on real Mount Vernon street!
    cz: severnState.curbZ,
    yaw: 0,
    prov: 'invented',
  },
};

// ---------------------------------------------------------------------------
// 12b. Sky-High District Light Beacons & Harbor Buoys (Click Horizon to Glide)
// ---------------------------------------------------------------------------
const beaconsGroup = new THREE.Group();
scene.add(beaconsGroup);
const districtBeacons = [];

function createBeaconBeamMaterial(hexColor) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uTime: { value: 0 },
      uOpacity: { value: 0.72 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float edge = sin(vUv.x * 3.14159265);
        float core = pow(max(edge, 0.0), 1.45);
        float vFade = smoothstep(0.0, 0.06, vUv.y) * pow(1.0 - vUv.y, 1.35);
        float pulse = 0.86 + 0.14 * sin(uTime * 2.1 + vUv.y * 9.0);
        float alpha = core * vFade * pulse * uOpacity;
        gl_FragColor = vec4(uColor * (1.15 + core * 0.65), alpha);
      }
    `,
  });
}

const BEACON_DEFS = [
  { key: 'inner-harbor', name: 'Inner Harbor', sub: 'Harbor Lighthouse Buoy · Poem 11', color: '#38d6ff', buoy: true, beamH: 920 },
  { key: 'fells-point', name: 'Fells Point', sub: 'Cobble Wharf Bell-Buoy · Poem 13', color: '#ffb457', buoy: true, beamH: 980 },
  { key: 'centro', name: 'Atlantis Centro', sub: 'Light Gates Beacon · Poem 06', color: '#18b4ff', buoy: false, beamH: 1350 },
  { key: 'condesa', name: 'Condesa', sub: 'Jacaranda Terrace Beacon · Poem 07', color: '#a88cff', buoy: false, beamH: 1350 },
  { key: 'chapel', name: 'Chapel Shore', sub: 'Holland Island Channel Buoy · Poem 03', color: '#64e8c4', buoy: true, beamH: 1120 },
  { key: 'severn', name: 'Severn Pilot', sub: '701 Cathedral St · Mount Vernon', color: '#f2a541', buoy: false, beamH: 820 },
];

for (const bd of BEACON_DEFS) {
  const preset = JUMP_PRESETS[bd.key];
  if (!preset) continue;
  // Offset beacon base slightly from player landing spot so player lands facing it cleanly
  const bx = preset.x + (bd.buoy ? 18 : -14);
  const bz = preset.z + (bd.buoy ? 22 : -14);
  const by = Math.max(hAt(bx, bz), 0.15);

  const g = new THREE.Group();
  g.position.set(bx, by, bz);

  const lanternMat = new THREE.MeshStandardMaterial({
    color: bd.color,
    emissive: bd.color,
    emissiveIntensity: 2.1,
    roughness: 0.16,
  });

  if (bd.buoy) {
    // Sculptural Harbor Bell-Buoy / Quay Beacon Plinth
    const floatBase = makePart(new THREE.CylinderGeometry(2.1, 2.6, 1.5, 16), matDarkIron, 0, 0.75, 0);
    const brassRing = makePart(new THREE.TorusGeometry(2.35, 0.16, 8, 24), matBrass, 0, 1.45, 0);
    brassRing.rotation.x = Math.PI / 2;
    const cage = makePart(new THREE.CylinderGeometry(0.95, 1.55, 5.4, 8, 1, true), matBrass, 0, 4.1, 0);
    const globe = makePart(new THREE.OctahedronGeometry(1.15, 1), lanternMat, 0, 7.2, 0);
    g.add(floatBase, brassRing, cage, globe);
  } else {
    // Architectural Stone & Brass District Beacon Obelisk
    const plinth = makePart(new THREE.BoxGeometry(3.8, 1.4, 3.8), matLimestone, 0, 0.7, 0);
    const shaft = makePart(new THREE.CylinderGeometry(0.95, 1.35, 7.6, 8), matWarmPlaster, 0, 5.1, 0);
    const crown = makePart(new THREE.OctahedronGeometry(1.25, 1), lanternMat, 0, 9.5, 0);
    g.add(plinth, shaft, crown);
  }

  // Sky-High Horizon Light Shaft + High Star Lantern
  const beamMat = createBeaconBeamMaterial(bd.color);
  beamMat.uniforms.uOpacity.value = 0.92;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 11.5, bd.beamH, 16, 1, true),
    beamMat
  );
  beam.position.y = bd.beamH * 0.5 + 6.0;
  beam.frustumCulled = false;
  g.add(beam);

  const skyStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(11.5, 0),
    new THREE.MeshBasicMaterial({ color: bd.color, fog: false })
  );
  skyStar.position.y = Math.min(340, bd.beamH * 0.34);
  skyStar.frustumCulled = false;
  g.add(skyStar);

  // Generous invisible raycast cylinder so horizon beacons click effortlessly from 4.6 km away
  const hitCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(48, 48, bd.beamH, 10),
    matHitProxy
  );
  hitCyl.position.y = bd.beamH * 0.5;
  hitCyl.frustumCulled = false;
  const beaconRec = { ...bd, bx, by, bz, group: g, beamMat, skyStar, hitCyl };
  addDiegeticTarget(hitCyl, {
    kind: 'beacon',
    beacon: beaconRec,
    getAnchor: () => {
      const dist = Math.hypot(camera.position.x - bx, camera.position.z - bz);
      const labelY = by + THREE.MathUtils.clamp(dist * 0.055, 13, 185);
      return new THREE.Vector3(bx, labelY, bz);
    },
    getWhisper: () => {
      const distKm = (Math.hypot(state.px - preset.x, state.pz - preset.z) / 1000).toFixed(1);
      return `${bd.name} Beacon (${distKm} km) · ${bd.sub} — Click to Glide There`;
    },
  });
  g.add(hitCyl);

  beaconsGroup.add(g);
  districtBeacons.push(beaconRec);
}

let worldRig = null;
function placeCurbTripodForPreset(key) {
  if (!worldRig || !worldRig.tripodGroup) return;
  if (key === 'severn') {
    const [tx, tz] = severnState.toW(4.8, 4.1);
    const ty = Math.max(hAt(tx, tz), severnState.y0);
    worldRig.tripodGroup.position.set(tx, ty + 0.06, tz);
    worldRig.tripodGroup.rotation.y = severnState.rotY + Math.PI;
    return;
  }
  const p = JUMP_PRESETS[key];
  if (!p) return;
  const tx = p.x + Math.cos(p.yaw) * 3.1 - Math.sin(p.yaw) * 1.8;
  const tz = p.z + Math.sin(p.yaw) * 3.1 + Math.cos(p.yaw) * 1.8;
  const ty = Math.max(hAt(tx, tz), 0.35);
  worldRig.tripodGroup.position.set(tx, ty, tz);
  worldRig.tripodGroup.rotation.y = -p.yaw + Math.PI;
}

function updateProvenanceBadge(prov) {
  const b = $('active-prov-badge');
  b.className = `prov-badge prov-${prov}`;
  b.textContent = prov.toUpperCase();
}

function glideToPreset(key, instant = false) {
  const p = JUMP_PRESETS[key];
  if (!p) return;
  state.reverseAngle = false;
  state.cv = 0;

  if (key === 'black') {
    state.mode = 'walk';
  }

  $('hud-region').textContent = p.region;
  $('hud-place').textContent = p.label;
  $('set-select').value = p.poem;
  updateProvenanceBadge(p.prov);
  document.querySelectorAll('#region-pills .pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.jump === key);
  });
  savePilotState({ poem: p.poem, district: p.district });

  const dist = Math.hypot(p.x - state.px, p.z - state.pz);
  if (instant || dist < 18) {
    state.px = p.x;
    state.pz = p.z;
    state.py = Math.max(hAt(p.x, p.z), 0.35);
    state.cx = p.cx;
    state.cz = p.cz;
    state.cy = Math.max(hAt(p.cx, p.cz), 0.35);
    state.camYaw = p.yaw;
    state.phd = p.yaw;
    state.chd = p.yaw;
    state.glideAnim = null;
    placeCurbTripodForPreset(key);
    syncModeButtons();
    return;
  }

  state.glideAnim = {
    key,
    elapsed: 0,
    dur: THREE.MathUtils.clamp(0.95 + dist / 4200, 1.0, 1.75),
    x0: state.px,
    z0: state.pz,
    x1: p.x,
    z1: p.z,
    cx0: state.cx,
    cz0: state.cz,
    cx1: p.cx,
    cz1: p.cz,
    yaw0: state.camYaw,
    yaw1: p.yaw,
    arcH: THREE.MathUtils.clamp(dist * 0.045, 14, 145),
    keepMode: key !== 'black',
  };
  placeCurbTripodForPreset(key);
  syncModeButtons();
  showSpeech(
    p.region,
    `Gliding across harbor to ${p.label}.`,
    new THREE.Vector3(p.x, Math.max(hAt(p.x, p.z), 0.5) + 2.4, p.z)
  );
}

function cycleTreePitSpecies(pit) {
  if (!pit) return;
  // Cycle 0 -> 1 -> 2 -> 3 -> 4 -> -1 (Open Soil Patch) -> 0
  pit.species = pit.species >= 4 ? -1 : pit.species + 1;
  savedPitSpecies[pit.id] = pit.species;
  persistPitSpecies();
  pit.sync();
  pit.growScale = 0.16;
  if (shaderSuite?.audio) shaderSuite.audio.playPour?.();
  const label =
    pit.species < 0
      ? 'Cleared back to open curb soil bed — click again to plant Chesapeake Broadleaf Oak.'
      : `Planted ${SPECIES_NAMES[pit.species]} (${pit.species + 1}/5) in stone curb pit.`;
  setWorldSpeech(
    new THREE.Vector3(pit.x, pit.y + (pit.species >= 0 ? 4.2 : 1.3), pit.z),
    'STONE CURB TREE-PIT',
    label,
    2800
  );
}

function jumpToPreset(key) {
  glideToPreset(key, false);
}

function jumpToSetNum(num) {
  if (num === '01') return jumpToPreset('severn');
  if (num === '14') return jumpToPreset('black');
  const s = SET_BY_NUM[num];
  if (!s) return;
  state.mode = 'walk';
  state.reverseAngle = false;
  state.px = s.x + 12;
  state.pz = s.y + 12;
  state.py = Math.max(hAt(state.px, state.pz), 0.35);
  const nr = nearestRoad(s.x, s.y, 180);
  if (nr) {
    state.cx = nr.x;
    state.cz = nr.z;
    state.chd = nr.hd;
  } else {
    state.cx = s.x + 18;
    state.cz = s.y + 16;
  }
  state.cy = Math.max(hAt(state.cx, state.cz), 0.35);
  state.camYaw = Math.atan2(s.x - state.px, -(s.y - state.pz));
  state.phd = state.camYaw;
  $('hud-region').textContent = `${s.region.toUpperCase()} · POEM ${s.num}`;
  $('hud-place').textContent = `${s.num} · ${s.title}`;
  updateProvenanceBadge(s.region === 'baltimere' ? 'recorded' : 'inferred');
  syncModeButtons();
  savePilotState({ poem: s.num });
}

// Populate 14 Poem Sets dropdown
{
  const sel = $('set-select');
  sel.innerHTML = SETS.map(
    (s) => `<option value="${s.num}">Poem ${s.num} · ${s.title}${s.num === '14' ? ' [Non-Road]' : ''}</option>`
  ).join('');
  sel.value = pilot.poem || '01';
  sel.addEventListener('change', () => jumpToSetNum(sel.value));
}

// ---------------------------------------------------------------------------
// 13. Controls, Collision, Driving, Walking & Tree/Street Brush
// ---------------------------------------------------------------------------
const keys = {};
function segDist(x, z, w) {
  const dx = w.x1 - w.x0;
  const dz = w.z1 - w.z0;
  const L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - w.x0) * dx + (z - w.z0) * dz) / L2));
  return Math.hypot(x - w.x0 - dx * t, z - w.z0 - dz * t);
}

function hitsWallCollider(x, z, y, radius = 0.42) {
  for (let i = 0; i < wallColliders.length; i++) {
    const w = wallColliders[i];
    if (w.activeFn && !w.activeFn()) continue;
    if (Math.abs(w.y - y) < 3.2 && segDist(x, z, w) < radius) return true;
  }
  return false;
}

function isInsideSevernVestibule(x, z) {
  return Math.hypot(x - severnState.cx, z - severnState.cz) < 12.5;
}

function syncModeButtons() {
  $('btn-mode-walk').classList.toggle('active', state.mode === 'walk');
  $('btn-mode-drive').classList.toggle('active', state.mode === 'drive');
  $('btn-mode-brush').classList.toggle('active', state.brushOpen);
  $('brush-drawer').classList.toggle('open', state.brushOpen);
  playerActor.root.visible = state.mode === 'walk';
  syncPilotVisuals();
}

function toggleDriveWalk() {
  if (state.mode === 'walk') {
    if (inBlackNonRoadZone(state.px, state.pz)) {
      showSpeech('NONGEOGRAPHIC ZONE', 'The Black lies outside the street network; return to a city street to board the Cruiser.');
      return;
    }
    state.mode = 'drive';
    state.driveCamYawOff = 0;
    if (Math.hypot(state.px - state.cx, state.pz - state.cz) > 22) {
      const nr = nearestRoad(state.px, state.pz, 160);
      state.cx = nr ? nr.x : state.px + 3;
      state.cz = nr ? nr.z : state.pz + 3;
      state.chd = nr ? nr.hd : state.phd;
    }
  } else {
    state.mode = 'walk';
    state.driveCamYawOff = 0;
    state.px = state.cx + Math.cos(state.chd) * 2.6;
    state.pz = state.cz + Math.sin(state.chd) * 2.6;
    state.py = Math.max(hAt(state.px, state.pz), 0.35);
  }
  state.reverseAngle = false;
  syncModeButtons();
}

// UI Button Wiring
$('btn-collapse-left').addEventListener('click', () => {
  const b = $('left-body');
  const hidden = b.style.display === 'none';
  b.style.display = hidden ? '' : 'none';
  $('btn-collapse-left').textContent = hidden ? 'Compact' : 'Expand';
});

document.querySelectorAll('#region-pills .pill').forEach((btn) => {
  btn.addEventListener('click', () => jumpToPreset(btn.dataset.jump));
});

$('prov-select').addEventListener('change', (e) => {
  savePilotState({ provenanceFilter: e.target.value });
  updateProvenanceBadge(e.target.value === 'all' ? 'checked' : e.target.value);
});

$('btn-mode-walk').addEventListener('click', () => {
  if (state.mode !== 'walk') toggleDriveWalk();
});
$('btn-mode-drive').addEventListener('click', () => {
  if (state.mode !== 'drive') toggleDriveWalk();
});
$('btn-mode-brush').addEventListener('click', () => {
  state.brushOpen = !state.brushOpen;
  brushCursor.visible = state.brushOpen;
  syncModeButtons();
});

$('btn-toggle-door').addEventListener('click', toggleSevernDoor);
$('btn-handoff').addEventListener('click', cycleParcelHandoff);
$('btn-reverse-angle').addEventListener('click', () => {
  // Jump cleanly to Severn threshold if far away so reverse cut is always meaningful
  if (Math.hypot(state.px - severnState.thresholdX, state.pz - severnState.thresholdZ) > 35) {
    jumpToPreset('severn');
  }
  state.reverseAngle = !state.reverseAngle;
  $('btn-reverse-angle').classList.toggle('active', state.reverseAngle);
  showSpeech(
    state.reverseAngle ? 'REVERSE THRESHOLD ANGLE' : 'FORWARD STREET ANGLE',
    state.reverseAngle
      ? 'Interior-to-street reverse shot active: verify identical door state, Bekele identity, and parcel ownership.'
      : 'Forward street-to-threshold camera restored.'
  );
});

// Brush Controls
document.querySelectorAll('#brush-kind-pills .pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.brushKind = btn.dataset.bkind;
    document.querySelectorAll('#brush-kind-pills .pill').forEach((b) => b.classList.toggle('active', b === btn));
  });
});
$('sl-bradius').addEventListener('input', (e) => { $('val-bradius').textContent = `${e.target.value}m`; });
$('sl-bdensity').addEventListener('input', (e) => { $('val-bdensity').textContent = e.target.value; });
$('sl-bscale').addEventListener('input', (e) => { $('val-bscale').textContent = `${Number(e.target.value).toFixed(2)}x`; });
$('btn-brush-clear').addEventListener('click', () => {
  customBrushItems = [];
  saveCustomBrushItems();
  rebuildInstancedBotanyAndStreetKit();
});
$('btn-brush-export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(customBrushItems, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'island-custom-grove.json';
  a.click();
  URL.revokeObjectURL(a.href);
});

// Raycasting for Orbit Drag & Tree/Street Brush
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let dragState = null;

function applyBrushAtWorldPoint(wx, wz) {
  const radius = Number($('sl-bradius').value);
  const density = Number($('sl-bdensity').value);
  const scaleMul = Number($('sl-bscale').value);
  const spSel = $('brush-species').value;

  if (state.brushKind === 'erase') {
    customBrushItems = customBrushItems.filter((it) => Math.hypot(it.x - wx, it.z - wz) > radius);
    saveCustomBrushItems();
    rebuildInstancedBotanyAndStreetKit();
    return;
  }
  if (state.brushKind === 'lamp') {
    const y = hAt(wx, wz);
    if (y > 0.35 && !hitsBuilding(wx, wz) && !inBlackNonRoadZone(wx, wz)) {
      customBrushItems.push({ kind: 'lamp', x: wx, y, z: wz, rot: Math.random() * 6.28 });
      saveCustomBrushItems();
      rebuildInstancedBotanyAndStreetKit();
    }
    return;
  }
  if (state.brushKind === 'relay') {
    const y = hAt(wx, wz);
    if (y > 0.35 && !hitsBuilding(wx, wz)) {
      customBrushItems.push({ kind: 'relay', x: wx, y, z: wz });
      saveCustomBrushItems();
      rebuildInstancedBotanyAndStreetKit();
    }
    return;
  }

  let planted = 0;
  const count = state.brushKind === 'planter' ? 1 : density;
  for (let i = 0; i < count * 3 && planted < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const r = count === 1 ? 0 : Math.sqrt(Math.random()) * radius;
    const tx = wx + Math.cos(ang) * r;
    const tz = wz + Math.sin(ang) * r;
    const check = canPlantTreeAt(tx, tz);
    if (!check) continue;
    const sp = spSel === 'mixed' ? chooseRegionalSpecies(tx, tz, customBrushItems.length + i) : Number(spSel);
    customBrushItems.push({
      kind: 'tree',
      x: Math.round(tx * 10) / 10,
      y: check.y,
      z: Math.round(tz * 10) / 10,
      h: Math.round((8.5 + Math.random() * 5.5) * scaleMul * 10) / 10,
      sp,
      planter: state.brushKind === 'planter' ? true : check.needsPlanter,
      rot: Math.round(Math.random() * 628) / 100,
    });
    planted++;
  }
  if (planted > 0) {
    saveCustomBrushItems();
    rebuildInstancedBotanyAndStreetKit();
  }
}

const worldWhisperEl = $('world-whisper');
const worldSpeechEl = $('world-speech');
let hoveredDiegetic = null;

function pickDiegeticAtClient(clientX, clientY, slopPx = 18) {
  // Avoid hitting worldRig's own tripod/portal meshes twice
  if (worldRig && worldRig.hitMeshes && worldRig.hitMeshes.length > 0) {
    const rigHit = raycastWithTouchSlop(
      raycaster,
      camera,
      canvas,
      clientX,
      clientY,
      worldRig.hitMeshes,
      false,
      slopPx
    );
    if (rigHit && rigHit.distance < 58) {
      return { kind: 'world-rig', hit: rigHit };
    }
  }

  const nearSevern = Math.hypot(state.px - severnState.cx, state.pz - severnState.cz) < 85;
  const activePickables = nearSevern
    ? diegeticPickables.filter((m) => {
        const info = m.userData?.diegetic;
        return info && !(info.kind === 'beacon' && info.beacon.key === 'severn');
      })
    : diegeticPickables;

  const hit = raycastWithTouchSlop(
    raycaster,
    camera,
    canvas,
    clientX,
    clientY,
    activePickables,
    false,
    slopPx
  );
  if (hit && hit.object?.userData?.diegetic) {
    return { ...hit.object.userData.diegetic, hit };
  }
  return null;
}

function triggerHeroWingJumpOrGlide() {
  if (state.mode !== 'walk') return;
  const wMode = playerActor.v9?.getWingsMode ? playerActor.v9.getWingsMode() : 'marble';
  if (wMode === 'off' || wMode === 'folded') {
    playerActor.v9?.setWingsMode('marble');
  }
  if (state.jumpY <= 0.04) {
    state.jumpVy = 7.1;
    state.jumpY = 0.06;
    state.gliding = true;
    state.touchGlideHold = 2.6;
    playerActor.v9?.playAction('jump', 0.14);
    if (shaderSuite?.audio) shaderSuite.audio.playDoorTransition?.(true);
  } else {
    state.jumpVy = Math.max(state.jumpVy + 3.0, 2.6);
    state.gliding = true;
    state.touchGlideHold = 2.8;
  }
}

function handleIslandWorldTap(clientX, clientY, eventLike = null) {
  const shiftKey = Boolean(eventLike && eventLike.shiftKey);
  if (state.brushOpen && brushCursor.visible) {
    applyBrushAtWorldPoint(brushCursor.position.x, brushCursor.position.z);
    return;
  }

  const picked = pickDiegeticAtClient(clientX, clientY, 18);
  if (picked) {
    if (picked.kind === 'world-rig') {
      return;
    }
    if (picked.kind === 'cruiser') {
      toggleDriveWalk();
      setWorldSpeech(
        new THREE.Vector3(state.cx, state.cy + 2.4, state.cz),
        'EXPEDITION CRUISER',
        state.mode === 'drive'
          ? 'Driving Cruiser. Drag left thumb to steer/accelerate, double-tap or tap curb to step out.'
          : 'Stepped out onto the street curb.',
        3000
      );
      return;
    }
    if (picked.kind === 'service-cruiser') {
      state.cx = picked.van.position.x;
      state.cz = picked.van.position.z;
      state.cy = picked.van.position.y;
      state.chd = -picked.van.rotation.y;
      state.driveCamYawOff = 0;
      state.mode = 'drive';
      syncModeButtons();
      setWorldSpeech(
        new THREE.Vector3(state.cx, state.cy + 2.4, state.cz),
        picked.dest.name.toUpperCase(),
        'Boarded regional Cruiser. Drag left thumb to drive, double-tap or tap curb to step out.',
        3000
      );
      return;
    }
    if (picked.kind === 'severn-door') {
      toggleSevernDoor(true);
      return;
    }
    if (picked.kind === 'player-self') {
      if (shiftKey) evolvePlayerHero();
      else cycleHeroGear();
      return;
    }
    if (picked.kind === 'stage-portal') {
      picked.onEnter();
      return;
    }
    if (picked.kind === 'resident') {
      handoffWithResident(picked.resident);
      return;
    }
    if (picked.kind === 'water-relay') {
      const nextL = Math.min(20, (pilot.waterLiters || 5) + 5);
      savePilotState({ waterLiters: nextL, coolingWet: true });
      pilot = { ...pilot, waterLiters: nextL, coolingWet: true };
      if (shaderSuite?.audio) shaderSuite.audio.playPour?.();
      showSpeech(
        'SEVERN NOLLI CISTERN',
        `Standpipe replenished: ${nextL.toFixed(1)}L electric-cyan reserve active.`,
        picked.getAnchor()
      );
      return;
    }
    if (picked.kind === 'depot-relay') {
      const nextL = Math.min(20, (pilot.waterLiters || 5) + 2.5);
      savePilotState({ poem: picked.poemNum, waterLiters: nextL, coolingWet: true });
      pilot = { ...pilot, poem: picked.poemNum, waterLiters: nextL, coolingWet: true };
      if (shaderSuite?.audio) shaderSuite.audio.playPour?.();
      showSpeech(
        `POEM ${picked.poemNum} · ${picked.title.toUpperCase()}`,
        `${picked.place} — +2.5L cyan reserve synced (${nextL.toFixed(1)}L).`,
        picked.getAnchor()
      );
      return;
    }
    if (picked.kind === 'black-door') {
      savePilotState({ poem: '14', district: 'the-black' });
      glideToPreset('severn', false);
      showSpeech(
        'NONGEOGRAPHIC THRESHOLD',
        'Account cut from The Black back to Poem 01 (The Severn) outside street network.'
      );
      return;
    }
    if (picked.kind === 'tree-pit') {
      cycleTreePitSpecies(picked.pit);
      return;
    }
    if (picked.kind === 'beacon') {
      glideToPreset(picked.beacon.key, false);
      return;
    }
    if (picked.kind === 'foundry-maquette') {
      evolvePlayerHero();
      return;
    }
    if (picked.kind === 'oulipo-screen' && picked.screen) {
      if (shiftKey) {
        const modes = ['excerpt', 'cut-b', 'palindrome', 'queneau-audio-b'];
        const cur = picked.screen.getState?.()?.constraintMode || 'excerpt';
        const nextM = modes[(modes.indexOf(cur) + 1) % modes.length];
        picked.screen.setConstraintMode?.(nextM);
        setWorldSpeech(picked.getAnchor(), 'OULIPO SCION CONSTRAINT', `Active screening mode: ${nextM.toUpperCase()}`, 2600);
      } else {
        const st = picked.screen.nextFilm?.() || picked.screen.getState?.();
        setWorldSpeech(picked.getAnchor(), 'OULIPO SCION HARBOR SCREEN', `Now screening: ${st?.title || 'Recits d Ellis Island'}`, 2600);
      }
      return;
    }
  }

  // Clicking/tapping outside on street / sidewalk / soil:
  // 1) In Drive mode -> step back out onto the curb!
  // 2) In Walk mode on valid soil/curb patch with Shift+click -> plant a new curb tree-pit!
  const rect = canvas.getBoundingClientRect();
  pointerNDC.set(
    ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
    -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
  );
  raycaster.setFromCamera(pointerNDC, camera);
  const planeY = state.mode === 'walk' ? state.py : state.cy;
  const tGround = (planeY - raycaster.ray.origin.y) / (raycaster.ray.direction.y || -0.001);
  if (state.mode === 'drive') {
    toggleDriveWalk();
    setWorldSpeech(
      new THREE.Vector3(state.px, state.py + 2.05, state.pz),
      'CURB DISEMBARK',
      'Stepped out onto the street curb beside the Cruiser.',
      2400
    );
    return;
  }
  if (tGround > 0 && tGround < 120 && shiftKey) {
    const gx = raycaster.ray.origin.x + raycaster.ray.direction.x * tGround;
    const gz = raycaster.ray.origin.z + raycaster.ray.direction.z * tGround;
    const check = canPlantTreeAt(gx, gz);
    if (check) {
      const sp = chooseRegionalSpecies(gx, gz, interactiveTreePits.length);
      const newPit = createInteractiveCurbPit({
        id: `user-pit-${Date.now()}`,
        x: gx,
        z: gz,
        initialSpecies: sp,
        heightM: 9.2,
        isSoilPatch: !check.needsPlanter,
      });
      newPit.growScale = 0.16;
      setWorldSpeech(
        new THREE.Vector3(gx, check.y + 3.8, gz),
        'NEW CURB TREE-PIT',
        `Planted ${SPECIES_NAMES[sp]} — click pit anytime to cycle all 5 species.`,
        2800
      );
    }
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || isCoarseMobile()) return;
  dragState = { x: e.clientX, y: e.clientY, moved: 0 };
});

window.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || isCoarseMobile()) return;
  if (state.brushOpen) {
    pointerNDC.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointerNDC, camera);
    const planeY = state.mode === 'walk' ? state.py : state.cy;
    const t = (planeY - raycaster.ray.origin.y) / (raycaster.ray.direction.y || -0.001);
    if (t > 0 && t < 800) {
      const hx = raycaster.ray.origin.x + raycaster.ray.direction.x * t;
      const hz = raycaster.ray.origin.z + raycaster.ray.direction.z * t;
      const r = Number($('sl-bradius').value);
      brushCursor.position.set(hx, Math.max(hAt(hx, hz), 0.1) + 0.22, hz);
      brushCursor.scale.setScalar(r);
      brushCursor.visible = true;
    }
  }
  if (!dragState) {
    if (e.target === canvas) {
      const picked = pickDiegeticAtClient(e.clientX, e.clientY, 0);
      hoveredDiegetic = picked && picked.kind !== 'world-rig' ? picked : null;
      if (!picked || picked.kind !== 'world-rig') {
        canvas.style.cursor = hoveredDiegetic ? 'pointer' : state.mode === 'drive' ? 'crosshair' : 'grab';
      }
    } else {
      hoveredDiegetic = null;
    }
    return;
  }
  const dx = e.clientX - dragState.x;
  const dy = e.clientY - dragState.y;
  dragState.moved += Math.abs(dx) + Math.abs(dy);
  if (dragState.moved > 4) hoveredDiegetic = null;
  if (state.mode === 'drive') {
    state.driveCamYawOff -= dx * 0.0052;
  } else {
    state.camYaw -= dx * 0.0052;
  }
  state.camPitch = Math.max(-0.25, Math.min(0.85, state.camPitch + dy * 0.0042));
  dragState.x = e.clientX;
  dragState.y = e.clientY;
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse' || isCoarseMobile()) return;
  const wasCleanClick = dragState && dragState.moved < 7 && e.button === 0 && e.target === canvas;
  dragState = null;
  if (!wasCleanClick) return;
  handleIslandWorldTap(e.clientX, e.clientY, e);
});

touchRig = mountMobileTouchRig({
  domElement: canvas,
  mode: () => state.mode,
  onLook: ({ dx, dy }) => {
    hoveredDiegetic = null;
    if (state.mode === 'drive') {
      state.driveCamYawOff -= dx * 0.0052;
    } else {
      state.camYaw -= dx * 0.0052;
    }
    state.camPitch = Math.max(-0.25, Math.min(0.85, state.camPitch + dy * 0.0042));
  },
  onPinch: (deltaScale) => {
    state.camDist = THREE.MathUtils.clamp(state.camDist * (1 - deltaScale * 0.85), 5.2, 22.0);
  },
  onTap: ({ clientX, clientY, originalEvent }) => {
    handleIslandWorldTap(clientX, clientY, originalEvent);
  },
  onDoubleTap: () => {
    if (state.mode === 'drive') {
      toggleDriveWalk();
      setWorldSpeech(
        new THREE.Vector3(state.px, state.py + 2.05, state.pz),
        'CURB DISEMBARK',
        'Stepped out onto the street curb beside the Cruiser.',
        2400
      );
      return;
    }
    triggerHeroWingJumpOrGlide();
  },
  onLongPress: ({ clientX, clientY }) => {
    if (state.mode !== 'walk') return;
    const picked = pickDiegeticAtClient(clientX, clientY, 26);
    if (picked && picked.kind === 'world-rig') return;
    if (picked && picked.kind === 'player-self') {
      cycleHeroGear();
      return;
    }
    const heroPrj = projectWorldLabel(
      camera,
      new THREE.Vector3(state.px, state.py + state.jumpY + 1.05, state.pz),
      canvas
    );
    if (heroPrj.visible && Math.hypot(clientX - heroPrj.x, clientY - heroPrj.y) < 58) {
      cycleHeroGear();
    }
  },
});

// Fullscreen Click-to-Travel Map + Radar
const radarCanvas = $('radar-canvas');
const radarCtx = radarCanvas.getContext('2d');
const bigMapCanvas = $('big-map-canvas');
const bigMapCtx = bigMapCanvas.getContext('2d');
let mapModalOpen = false;

function drawIslandCartography(ctx, cw, ch, isFull) {
  ctx.fillStyle = '#071528';
  ctx.fillRect(0, 0, cw, ch);

  // Landmass silhouette from height grid
  const step = isFull ? 2 : 4;
  for (let j = 0; j < H_NY; j += step) {
    for (let i = 0; i < H_NX; i += step) {
      const h = H_DATA[j * H_NX + i] / 10;
      if (h < 0) continue;
      const sx = ((i * H_CELL) / W) * cw;
      const sy = ((j * H_CELL) / H) * ch;
      const pw = Math.ceil((H_CELL * step / W) * cw) + 1;
      const ph = Math.ceil((H_CELL * step / H) * ch) + 1;
      ctx.fillStyle = h > 45 ? '#2b3d34' : h > 6 ? '#1c2f3b' : '#3a4648';
      ctx.fillRect(sx, sy, pw, ph);
    }
  }

  // Highways & Bridges
  ctx.strokeStyle = 'rgba(203, 177, 130, 0.72)';
  ctx.lineWidth = isFull ? 2.0 : 1.1;
  for (const hw of roads.highways) {
    ctx.beginPath();
    hw.pts.forEach(([x, z], idx) => {
      const sx = (x / W) * cw;
      const sy = (z / H) * ch;
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
  }

  // Core street grid
  if (isFull) {
    ctx.strokeStyle = 'rgba(160, 185, 215, 0.28)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < roads.streets.length; i += 2) {
      const s = roads.streets[i];
      if (inBlackNonRoadZone(s.pts[0][0], s.pts[0][1])) continue;
      ctx.beginPath();
      s.pts.forEach(([x, z], idx) => {
        const sx = (x / W) * cw;
        const sy = (z / H) * ch;
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
    }
  }

  // Poem Sets & Cyan Relays
  for (const s of SETS) {
    const sx = (s.x / W) * cw;
    const sy = (s.y / H) * ch;
    if (s.num === '14') {
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = '#c98cff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, isFull ? 10 : 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = s.num === '01' ? '#f2a541' : '#18b4ff';
      ctx.beginPath();
      ctx.arc(sx, sy, s.num === '01' ? (isFull ? 5.5 : 3.5) : (isFull ? 3.5 : 2.2), 0, Math.PI * 2);
      ctx.fill();
    }
    if (isFull) {
      ctx.fillStyle = '#f1eee6';
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.fillText(`${s.num} ${s.title}`, sx + 7, sy + 3);
    }
  }

  // Player / Cruiser marker
  const ax = state.mode === 'walk' ? state.px : state.cx;
  const az = state.mode === 'walk' ? state.pz : state.cz;
  const mx = (ax / W) * cw;
  const my = (az / H) * ch;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx, my, isFull ? 5.5 : 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#18b4ff';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function toggleMapModal(force) {
  mapModalOpen = force != null ? force : !mapModalOpen;
  $('map-modal').classList.toggle('open', mapModalOpen);
  if (mapModalOpen) drawIslandCartography(bigMapCtx, bigMapCanvas.width, bigMapCanvas.height, true);
}

radarCanvas.addEventListener('click', () => toggleMapModal(true));
$('btn-open-map').addEventListener('click', () => toggleMapModal(true));
$('btn-close-map').addEventListener('click', () => toggleMapModal(false));

bigMapCanvas.addEventListener('click', (e) => {
  const r = bigMapCanvas.getBoundingClientRect();
  const wx = ((e.clientX - r.left) / r.width) * W;
  const wz = ((e.clientY - r.top) / r.height) * H;
  const wy = hAt(wx, wz);
  if (wy < -0.5) {
    showSpeech('HARBOR WATER', 'Choose land, street, or a regional Nolli depot to teleport.');
    return;
  }
  state.px = wx;
  state.pz = wz;
  state.py = Math.max(wy, 0.35);
  if (!inBlackNonRoadZone(wx, wz)) {
    const nr = nearestRoad(wx, wz, 220);
    state.cx = nr ? nr.x : wx + 6;
    state.cz = nr ? nr.z : wz + 6;
    state.cy = Math.max(hAt(state.cx, state.cz), 0.35);
  }
  toggleMapModal(false);
});

let activeContextNode = null;
$('btn-context-act').addEventListener('click', () => {
  if (activeContextNode && activeContextNode.onAct) activeContextNode.onAct();
});

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
  const k = e.key === ' ' ? 'space' : e.key.toLowerCase();
  keys[k] = true;
  if (k === 'space' && state.mode === 'walk') {
    e.preventDefault();
    if (state.jumpY <= 0.04) {
      const wMode = playerActor.v9?.getWingsMode ? playerActor.v9.getWingsMode() : 'marble';
      const hasWings = wMode !== 'off';
      state.jumpVy = hasWings ? 6.8 : 5.4;
      state.jumpY = 0.05;
      state.gliding = hasWings;
      playerActor.v9?.playAction('jump', 0.14);
      if (shaderSuite?.audio) shaderSuite.audio.playDoorTransition?.(true);
    } else {
      const wMode = playerActor.v9?.getWingsMode ? playerActor.v9.getWingsMode() : 'marble';
      if (wMode === 'off' || wMode === 'folded') {
        playerActor.v9?.setWingsMode('marble');
      }
      state.gliding = true;
    }
  } else if (k === 'g') {
    cycleHeroGear();
  } else if (k === 'v') {
    evolvePlayerHero();
  } else if (k === 'f') toggleDriveWalk();
  else if (k === 'o') toggleSevernDoor();
  else if (k === 'e') {
    if (activeContextNode && activeContextNode.onAct) activeContextNode.onAct();
    else cycleParcelHandoff();
  } else if (k === 'r') $('btn-reverse-angle').click();
  else if (k === 'b') $('btn-mode-brush').click();
  else if (k === 'm') toggleMapModal();
  else if (k === 'escape' && mapModalOpen) toggleMapModal(false);
});

window.addEventListener('keyup', (e) => {
  const k = e.key === ' ' ? 'space' : e.key.toLowerCase();
  keys[k] = false;
});

const _playerHeadTarget = new THREE.Vector3();
const _npcHeadTarget = new THREE.Vector3();

function updateSimulation(dt, elapsed) {
  skyUniforms.uTime.value = elapsed;
  waterUniforms.uTime.value = elapsed;
  skyDome.position.copy(camera.position);
  for (let i = 0; i < islandOulipoScreens.length; i++) {
    islandOulipoScreens[i].update?.(dt, elapsed);
  }

  const targetDoorAng = pilot.doorOpen ? -Math.PI * 0.58 : 0;
  severnState.doorAngle += (targetDoorAng - severnState.doorAngle) * Math.min(1, dt * 8.5);
  if (severnState.doorPivot) {
    severnState.doorPivot.rotation.y = severnState.rotY + severnState.doorAngle;
  }

  // Animate Atlantis Centro P06-S01 Marble Winged Portal & armed walk-through
  if (atlantisStagePortal) {
    const dPortal = Math.hypot(state.px - atlantisStagePortal.px, state.pz - atlantisStagePortal.pz);
    const near01 = THREE.MathUtils.clamp(1 - dPortal / 22, 0, 1);
    atlantisStagePortal.veilMat.opacity = 0.14 + near01 * 0.22 + Math.sin(elapsed * 2.6) * 0.03;
    const flap = Math.sin(elapsed * (1.8 + near01 * 1.4)) * (0.09 + near01 * 0.18);
    for (const wp of atlantisStagePortal.wingPivots) {
      wp.shoulder.rotation.z = wp.sx * (0.12 + near01 * 0.22 + flap);
      wp.shoulder.rotation.y = wp.sx * (-0.18 + flap * 0.65);
      wp.midSpan.rotation.z = wp.sx * (0.08 + Math.sin(elapsed * 2.2 - 0.6) * (0.08 + near01 * 0.16));
    }
    if (dPortal > 4.2) {
      atlantisStagePortal.armed = true;
    } else if (atlantisStagePortal.armed && state.mode === 'walk' && !state.glideAnim && dPortal < 1.85) {
      atlantisStagePortal.armed = false;
      atlantisStagePortal.enterStage();
      return;
    }
  }

  // Smooth organic growth spring on Curb Tree-Pits & Sky-High Beacon shimmer
  for (let i = 0; i < interactiveTreePits.length; i++) {
    const pit = interactiveTreePits[i];
    if (pit.growScale < 0.999) {
      pit.growScale += (1.0 - pit.growScale) * Math.min(1, dt * 8.5);
      pit.treeHolder.scale.setScalar(pit.growScale);
    }
  }
  for (let i = 0; i < districtBeacons.length; i++) {
    const bc = districtBeacons[i];
    bc.beamMat.uniforms.uTime.value = elapsed;
    bc.skyStar.rotation.y = elapsed * 0.9 + i;
    if (bc.key === 'severn') {
      const dSev = Math.hypot(state.px - severnState.cx, state.pz - severnState.cz);
      const vis = THREE.MathUtils.clamp((dSev - 65) / 70, 0, 1);
      bc.group.visible = vis > 0.02;
      bc.beamMat.uniforms.uOpacity.value = 0.72 * vis;
    }
  }

  let moving = false;
  let glideArcLift = 0;

  if (state.glideAnim) {
    const ga = state.glideAnim;
    ga.elapsed += dt;
    const u = Math.min(1, ga.elapsed / ga.dur);
    const k = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) * 0.5;
    state.px = THREE.MathUtils.lerp(ga.x0, ga.x1, k);
    state.pz = THREE.MathUtils.lerp(ga.z0, ga.z1, k);
    const brY = onBridgeDeck(state.px, state.pz);
    state.py = Math.max(brY != null ? brY : hAt(state.px, state.pz), 0.32);
    state.jumpY = 0;
    state.jumpVy = 0;

    state.cx = THREE.MathUtils.lerp(ga.cx0, ga.cx1, k);
    state.cz = THREE.MathUtils.lerp(ga.cz0, ga.cz1, k);
    const brCY = onBridgeDeck(state.cx, state.cz);
    state.cy = Math.max(brCY != null ? brCY : hAt(state.cx, state.cz), 0.32);

    let dYaw = ga.yaw1 - ga.yaw0;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    state.camYaw = ga.yaw0 + dYaw * k;
    state.phd = state.camYaw;
    state.chd = state.camYaw;
    glideArcLift = Math.sin(u * Math.PI) * (ga.arcH || 0);
    moving = true;
    if (u >= 1) {
      state.glideAnim = null;
    }
    const worldHeroY = state.py + glideArcLift * 0.18;
    playerActor.groundY = worldHeroY;
    playerActor.root.position.set(state.px, worldHeroY, state.pz);
    playerActor.root.rotation.y = -state.phd + Math.PI;
    if (playerActor.v9) {
      playerActor.v9.setGroundY(worldHeroY);
      playerActor.v9.update(dt, {
        moveSpeed: glideArcLift > 1.5 ? 0 : 3.2,
        wingFlapBoost: glideArcLift > 1.5 ? 1.5 : 0.35,
      });
    }
  } else if (state.mode === 'walk') {
    const ms = touchRig ? touchRig.getMoveState() : null;
    const keyFwd = (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0);
    const keyStr = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    const useTouchMove = Boolean(ms && ms.active);
    const fwd = useTouchMove ? ms.forward : keyFwd;
    const str = useTouchMove ? ms.strafe : keyStr;
    const len = Math.min(1, Math.hypot(fwd, str));
    const wMode = playerActor.v9?.getWingsMode ? playerActor.v9.getWingsMode() : 'marble';
    const wingsOut = wMode !== 'off' && wMode !== 'folded';
    const airborne = state.jumpY > 0.005 || state.jumpVy > 0.01;
    if (airborne && state.touchGlideHold > 0) {
      state.touchGlideHold = Math.max(0, state.touchGlideHold - dt);
    } else if (!airborne) {
      state.touchGlideHold = 0;
    }
    const glideHeld = Boolean(keys['space'] || state.touchGlideHold > 0);
    const wingGliding = airborne && (glideHeld || (wingsOut && state.jumpVy < 0.6));

    // Velocity-matched target speed: idle (0) -> walk (1.55) -> jog (3.45) -> sprint (6.45) -> wing-glide (8.2)
    let targetSpeed = 0;
    if (len > 0.05) {
      if (wingGliding) {
        targetSpeed = 8.2;
      } else if (useTouchMove) {
        if (ms.sprint) targetSpeed = 6.45;
        else if (len < 0.52) targetSpeed = THREE.MathUtils.lerp(1.25, 2.25, len / 0.52);
        else targetSpeed = THREE.MathUtils.lerp(2.35, 3.85, (len - 0.52) / 0.48);
      } else if (keys['shift']) {
        targetSpeed = 6.45;
      } else if (keys['alt'] || keys['control']) {
        targetSpeed = 1.55;
      } else {
        targetSpeed = 3.45;
      }
    } else if (wingGliding && glideHeld) {
      targetSpeed = 4.6;
    }

    const accel = targetSpeed > state.moveSpeed ? 9.8 : 13.5;
    state.moveSpeed += THREE.MathUtils.clamp(targetSpeed - state.moveSpeed, -accel * dt, accel * dt);
    if (state.moveSpeed < 0.03 && targetSpeed === 0) state.moveSpeed = 0;

    let stepVx = 0;
    let stepVz = 0;
    if (state.moveSpeed > 0.04) {
      moving = true;
      state.reverseAngle = false;
      let wantHd = state.phd;
      if (len > 0.05) {
        const fx = Math.sin(state.camYaw);
        const fz = -Math.cos(state.camYaw);
        const dirX = (fx * fwd - fz * str) / len;
        const dirZ = (fz * fwd + fx * str) / len;
        wantHd = Math.atan2(dirX, -dirZ);
      }
      const dHd = shortestAngleDelta(state.phd, wantHd);
      const turnAlpha = 1 - Math.exp(-11.5 * dt);
      const appliedTurn = dHd * turnAlpha;
      state.turnRate = THREE.MathUtils.clamp(appliedTurn / Math.max(dt, 0.004), -4.0, 4.0);
      state.phd += appliedTurn;

      stepVx = Math.sin(state.phd) * state.moveSpeed;
      stepVz = -Math.cos(state.phd) * state.moveSpeed;
      const nx = state.px + stepVx * dt;
      const nz = state.pz + stepVz * dt;
      const brY = onBridgeDeck(nx, nz);
      const gy = brY != null ? brY : hAt(nx, nz);

      if (gy > -0.45 && !hitsBuilding(nx, nz) && !hitsWallCollider(nx, nz, state.py, 0.42)) {
        state.px = nx;
        state.pz = nz;
        state.py = Math.max(gy, 0.25);
      }
    } else {
      state.turnRate *= Math.exp(-10 * dt);
    }

    // Vertical Jump & P06-S01 Wing-Assisted Glide Physics
    if (airborne) {
      const gravity = wingGliding ? 3.35 : 15.2;
      state.jumpVy -= gravity * dt;
      if (wingGliding) {
        state.jumpVy = Math.max(state.jumpVy, -1.85);
      }
      state.jumpY += state.jumpVy * dt;
      if (state.jumpY <= 0) {
        state.jumpY = 0;
        state.jumpVy = 0;
        state.gliding = false;
        if (playerActor.v9) {
          playerActor.v9.playAction(state.moveSpeed > 2.05 ? 'jog' : state.moveSpeed > 0.1 ? 'walk' : 'idle', 0.2);
        }
      }
    }

    // Subtle body lean into turns & forward sprint / wing-glide pitch
    const targetBank = THREE.MathUtils.clamp(-state.turnRate * (0.045 + state.moveSpeed * 0.008), -0.22, 0.22);
    const targetPitch = wingGliding
      ? 0.22
      : THREE.MathUtils.clamp((state.moveSpeed - 1.2) * 0.018, 0, 0.09);
    state.smoothBank += (targetBank - state.smoothBank) * (1 - Math.exp(-9.0 * dt));
    state.smoothLean += (targetPitch - state.smoothLean) * (1 - Math.exp(-8.5 * dt));
    playerActor.tiltGroup.rotation.z = state.smoothBank;
    playerActor.tiltGroup.rotation.x = state.smoothLean;

    const heroGroundY = state.py + state.jumpY;
    playerActor.groundY = heroGroundY;
    playerActor.root.position.set(state.px, heroGroundY, state.pz);
    playerActor.root.rotation.y = -state.phd + Math.PI;

    // Gaze toward closest nearby resident when strolling/idling near them
    let heroLookTarget = null;
    let nearestD = 12.5;
    for (const r of residents) {
      const d = Math.hypot(state.px - r.actor.root.position.x, state.pz - r.actor.root.position.z);
      if (d < nearestD) {
        nearestD = d;
        _npcHeadTarget.set(r.actor.root.position.x, r.actor.root.position.y + 1.62, r.actor.root.position.z);
        heroLookTarget = _npcHeadTarget;
      }
    }

    if (playerActor.v9) {
      playerActor.v9.setGroundY(heroGroundY);
      playerActor.v9.setWind(-stepVx * 0.55, -stepVz * 0.55);
      playerActor.v9.update(dt, {
        moveSpeed: airborne ? 0 : state.moveSpeed,
        autoLocomotion: !airborne,
        turnRate: state.turnRate,
        lookTargetVec3: heroLookTarget,
        wingFlapBoost: wingGliding ? 1.75 : (airborne ? 1.15 : (state.moveSpeed > 4.2 ? 0.55 : 0.0)),
      });
    } else {
      playerActor.phase += dt * (moving ? 9 : 2);
      playerActor.legL.rotation.x = moving ? Math.sin(playerActor.phase) * 0.45 : 0;
      playerActor.legR.rotation.x = moving ? -Math.sin(playerActor.phase) * 0.45 : 0;
    }
  } else {
    state.moveSpeed = 0;
    state.jumpY = 0;
    state.jumpVy = 0;
    state.touchGlideHold = 0;
    const ms = touchRig ? touchRig.getMoveState() : null;
    const touchDriving = Boolean(ms && ms.active);
    const gasAmt = touchDriving
      ? Math.max(0, ms.forward)
      : (keys['w'] || keys['arrowup'] ? 1 : 0);
    const brakeAmt = touchDriving
      ? Math.max(0, -ms.forward)
      : (keys['s'] || keys['arrowdown'] ? 1 : 0);
    const steer = touchDriving
      ? THREE.MathUtils.clamp(ms.strafe * 1.15, -1, 1)
      : (keys['a'] || keys['arrowleft'] ? -1 : 0) + (keys['d'] || keys['arrowright'] ? 1 : 0);
    const maxV = (keys['shift'] || (touchDriving && ms.sprint)) ? 44 : 28;

    if (gasAmt > 0.05) state.cv += (state.cv < 0 ? 28 : 15) * gasAmt * dt;
    if (brakeAmt > 0.05) state.cv -= (state.cv > 0 ? 30 : 10) * brakeAmt * dt;
    state.cv *= Math.pow(0.84, dt);
    state.cv = Math.max(-12, Math.min(maxV, state.cv));

    if (Math.abs(state.cv) > 0.3) {
      moving = true;
      state.reverseAngle = false;
      state.chd += steer * dt * 1.65 * Math.sign(state.cv);
      const fx = Math.sin(state.chd);
      const fz = -Math.cos(state.chd);
      const nx = state.cx + fx * state.cv * dt;
      const nz = state.cz + fz * state.cv * dt;
      const brY = onBridgeDeck(nx, nz);
      const gy = brY != null ? brY : hAt(nx, nz);
      if (gy > -0.3 && !inBlackNonRoadZone(nx, nz) && !hitsBuilding(nx, nz) && !hitsWallCollider(nx, nz, state.cy, 1.1)) {
        state.cx = nx;
        state.cz = nz;
        state.cy = Math.max(gy, 0.3);
      } else {
        state.cv *= -0.3;
      }
    }
    state.px = state.cx;
    state.pz = state.cz;
    state.py = state.cy;
  }

  cruiser.position.set(state.cx, state.cy, state.cz);
  cruiser.rotation.y = -state.chd;
  for (const w of cruiser.userData.wheels) {
    w.rotation.x -= state.cv * dt * 1.8;
  }

  // Update V9 Regional Cast: approach greeting, distinct living role clips, FACS lip-sync & head/eye gaze tracking
  const nowMs = performance.now();
  _playerHeadTarget.set(state.px, state.py + state.jumpY + 1.62, state.pz);
  for (const r of residents) {
    const rx = r.actor.root.position.x;
    const ry = r.actor.root.position.y;
    const rz = r.actor.root.position.z;
    const distToPlayer = Math.hypot(state.px - rx, state.pz - rz);
    const isClose = distToPlayer < 18.0;
    const holder = pilot.parcelHolder || 'player';
    const holdsParcel = holder === r.id;

    // Smoothly turn resident slightly toward player when close
    const wantRy = distToPlayer < 9.5
      ? Math.atan2(state.px - rx, state.pz - rz)
      : r.baseRy;
    r.actor.root.rotation.y += shortestAngleDelta(r.actor.root.rotation.y, wantRy) * (1 - Math.exp(-5.0 * dt));

    // Trigger natural 'greet' wave when player walks near
    if (distToPlayer < 7.8 && !r.greetedNear && nowMs > r.speakUntil) {
      r.greetedNear = true;
      r.greetUntil = nowMs + 2800;
    } else if (distToPlayer > 11.5) {
      r.greetedNear = false;
    }

    const isSpeaking = nowMs < r.speakUntil;
    let wantClip = holdsParcel ? 'carry' : r.homeClip;
    if (isSpeaking) {
      wantClip = 'idle-talking';
    } else if (nowMs < r.greetUntil) {
      wantClip = 'greet';
    } else if (!holdsParcel && ((Math.floor(elapsed * 0.14 + r.seed) % 3) === 2)) {
      wantClip = r.altClip || 'listen';
    }

    if (r.actor.v9) {
      if (r.activeRoleClip !== wantClip) {
        r.activeRoleClip = wantClip;
        r.actor.v9.playAction(wantClip, 0.28);
      }
      r.actor.v9.setGroundY(ry);
      const talkProg = isSpeaking
        ? THREE.MathUtils.clamp((nowMs - r.speakStart) / Math.max(1, r.speakUntil - r.speakStart), 0, 1)
        : undefined;
      r.actor.v9.update(dt, {
        autoLocomotion: false,
        lookTargetVec3: isClose ? _playerHeadTarget : null,
        speaking: isSpeaking,
        talkText: isSpeaking ? r.spokenText : undefined,
        talkProgress: talkProg,
      });
    }
  }

  const portraitPull = camera.aspect < 0.85 ? 1.14 : 1.0;
  if (state.reverseAngle) {
    camera.position.set(
      severnState.bekelePos.x + (severnState.cx - severnState.thresholdX) * 0.25,
      severnState.y0 + 1.68,
      severnState.bekelePos.z + (severnState.cz - severnState.thresholdZ) * 0.25
    );
    camera.lookAt(severnState.curbX, severnState.y0 + 1.35, severnState.curbZ);
  } else if (state.mode === 'walk') {
    const dist = state.camDist * portraitPull;
    const tx = state.px;
    const ty = state.py + state.jumpY * 0.85 + 1.65 + glideArcLift * 0.35;
    const tz = state.pz;
    camera.position.set(
      tx - Math.sin(state.camYaw) * Math.cos(state.camPitch) * dist,
      Math.max(hAt(tx, tz) + 0.65, ty + Math.sin(state.camPitch) * dist + glideArcLift),
      tz + Math.cos(state.camYaw) * Math.cos(state.camPitch) * dist
    );
    camera.lookAt(tx, ty, tz);
  } else {
    const dist = (state.camDist * 1.25) * portraitPull;
    const yaw = state.chd + state.driveCamYawOff;
    const pitch = Math.max(-0.12, state.camPitch + 0.28);
    const tx = state.cx;
    const ty = state.cy + 1.6 + glideArcLift * 0.35;
    const tz = state.cz;
    camera.position.set(
      tx - Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.max(hAt(tx, tz) + 0.85, ty + Math.sin(pitch) * dist + glideArcLift),
      tz + Math.cos(yaw) * Math.cos(pitch) * dist
    );
    camera.lookAt(tx + Math.sin(state.chd) * 3.5, ty, tz - Math.cos(state.chd) * 3.5);
  }

  sunLight.position.set(
    camera.position.x + skyUniforms.uSunDir.value.x * 320,
    camera.position.y + 220,
    camera.position.z + skyUniforms.uSunDir.value.z * 320
  );
  sunLight.target.position.set(state.px, state.py, state.pz);

  const camBackX = camera.position.x - state.px;
  const camBackZ = camera.position.z - state.pz;
  cyanFillLight.position.set(
    state.px + camBackX * 14 + camBackZ * 6,
    state.py + 165,
    state.pz + camBackZ * 14 - camBackX * 6
  );
  cyanFillLight.target.position.set(state.px, state.py + 6, state.pz);

  const ax = state.mode === 'walk' ? state.px : state.cx;
  const az = state.mode === 'walk' ? state.pz : state.cz;
  let bestNode = null;
  let bestD = Infinity;
  for (const n of interactiveNodes) {
    const d = Math.hypot(n.x - ax, n.z - az);
    if (d < n.radius && d < bestD) {
      bestD = d;
      bestNode = n;
    }
  }
  activeContextNode = bestNode;
  const promptEl = $('context-prompt');
  if (bestNode) {
    $('context-text').textContent = bestNode.label;
    promptEl.classList.add('visible');
  } else {
    promptEl.classList.remove('visible');
  }

  // Project unboxed 1-line hover whisper & resident speech in 3D world space (never overlapping)
  const speechActive = Boolean(worldSpeechState && performance.now() < worldSpeechState.until);
  if (!speechActive && hoveredDiegetic && typeof hoveredDiegetic.getAnchor === 'function') {
    const prj = projectWorldLabel(camera, hoveredDiegetic.getAnchor(), canvas);
    if (prj.visible) {
      worldWhisperEl.textContent = hoveredDiegetic.getWhisper();
      worldWhisperEl.style.display = 'block';
      const halfW = Math.min((worldWhisperEl.offsetWidth || 160) * 0.5, window.innerWidth * 0.5 - 12);
      const minX = 12 + halfW;
      const maxX = Math.max(minX, window.innerWidth - 12 - halfW);
      worldWhisperEl.style.left = `${Math.round(THREE.MathUtils.clamp(prj.x, minX, maxX))}px`;
      worldWhisperEl.style.top = `${Math.round(THREE.MathUtils.clamp(prj.y - 8, 28, window.innerHeight - 18))}px`;
    } else {
      worldWhisperEl.style.display = 'none';
    }
  } else {
    worldWhisperEl.style.display = 'none';
  }

  if (speechActive) {
    const prj = projectWorldLabel(camera, worldSpeechState.anchorVec3, canvas);
    if (prj.visible) {
      worldSpeechEl.innerHTML = '';
      const bEl = document.createElement('b');
      bEl.textContent = worldSpeechState.speaker;
      const sEl = document.createElement('span');
      sEl.textContent = worldSpeechState.text;
      worldSpeechEl.append(bEl, sEl);
      worldSpeechEl.style.display = 'block';
      const halfW = Math.min((worldSpeechEl.offsetWidth || 180) * 0.5, window.innerWidth * 0.5 - 12);
      const minX = 12 + halfW;
      const maxX = Math.max(minX, window.innerWidth - 12 - halfW);
      const elH = worldSpeechEl.offsetHeight || 42;
      worldSpeechEl.style.left = `${Math.round(THREE.MathUtils.clamp(prj.x, minX, maxX))}px`;
      worldSpeechEl.style.top = `${Math.round(THREE.MathUtils.clamp(prj.y - 12, 16 + elH, window.innerHeight - 20))}px`;
    } else {
      worldSpeechEl.style.display = 'none';
    }
  } else {
    worldSpeechState = null;
    worldSpeechEl.style.display = 'none';
  }

  if (worldRig) {
    worldRig.update({ x: ax, y: state.py, z: az });
  }

  const insideSealedRoom = isInsideSevernVestibule(ax, az) && !pilot.doorOpen;
  if (shaderSuite) {
    shaderSuite.updateAudio(dt, {
      isInside: insideSealedRoom,
      nightMix: 0.65,
      submerged: false,
      moving,
      projectorDist: bestD,
      projectorWet: !!pilot.coolingWet,
    });
  }

  // Telemetry & Radar update (only redraw 2D radar if Tab drawer is open)
  if (document.body.classList.contains('mp-tab-open')) {
    const nr = nearestRoad(ax, az, 90);
    const curbInfo = inBlackNonRoadZone(ax, az)
      ? 'Outside Street Network'
      : nr
        ? `On Curb / Street (${nr.d.toFixed(0)}m)`
        : 'Off-Street Terrain';
    $('hud-telemetry').textContent = `${state.mode === 'walk' ? 'Walk Mode' : `Cruiser ${Math.abs(Math.round(state.cv * 2.2))} mph`} · ${curbInfo} · +${state.py.toFixed(1)}m`;

    radarTimer += dt;
    if (radarTimer > 0.25) {
      radarTimer = 0;
      drawIslandCartography(radarCtx, radarCanvas.width, radarCanvas.height, false);
    }
  }
}

// ---------------------------------------------------------------------------
// 14. Mount Universal 23-Look GPU Shader Suite + Curb Brass Camera Tripod
// ---------------------------------------------------------------------------
shaderSuite = mountWebGLShaderSuite({
  THREE,
  renderer,
  scene,
  camera,
  defaultLook: pilot.shader || 'weave',
  locationName: 'Island Multi-Region City',
  cartridgeName: 'Atlantis',
  onTimeChange: (timeKey) => {
    const mapH = { dawn: 6.2, midday: 12.5, golden: 17.6, bluehour: 18.6, night: 22.5 };
    const h = typeof timeKey === 'number' ? timeKey : (mapH[timeKey] ?? 18.6);
    applyHourToSky(h);
  },
});

{
  const [tripX, tripZ] = severnState.toW(4.8, 3.8);
  const tripY = Math.max(hAt(tripX, tripZ), severnState.y0) + 0.08;
  const [portMapsX, portMapsZ] = severnState.toW(6.5, 15.6);
  const [portNolliX, portNolliZ] = severnState.toW(6.5, -15.6);
  const [portOulipoX, portOulipoZ] = severnState.toW(12.5, 16.2);
  worldRig = createWorldPortalAndTripod({
    THREE,
    scene,
    camera,
    domElement: canvas,
    suite: shaderSuite,
    tripodPos: {
      x: tripX,
      y: tripY,
      z: tripZ,
      rotY: severnState.rotY + Math.PI,
    },
    portals: [
      {
        id: 'maps',
        label: 'Living Cartography & MovieMap',
        href: '../maps/',
        pos: [portMapsX, Math.max(hAt(portMapsX, portMapsZ), severnState.y0), portMapsZ],
        rotY: severnState.rotY - Math.PI * 0.5,
        color: '#18b4ff',
      },
      {
        id: 'nolli',
        label: 'Nolli Block & Camera Shop',
        href: '../',
        pos: [portNolliX, Math.max(hAt(portNolliX, portNolliZ), severnState.y0), portNolliZ],
        rotY: severnState.rotY + Math.PI * 0.5,
        color: '#e0b46a',
      },
      {
        id: 'oulipo',
        label: 'Oulipo SCION Cinema Courtyard',
        href: '../oulipo/',
        pos: [portOulipoX, Math.max(hAt(portOulipoX, portOulipoZ), severnState.y0), portOulipoZ],
        rotY: severnState.rotY - Math.PI * 0.5,
        color: '#ff9c42',
      },
    ],
  });
  // Seed initial observer immediately so zero proximity whisper shows before user moves
  worldRig.update({ x: state.px, y: state.py, z: state.pz });
}

window.addEventListener('resize', () => {
  renderer.setPixelRatio(getMobilePixelRatio(2, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  fitCameraForViewport(camera, 54, 70, canvas);
});

// ---------------------------------------------------------------------------
// 15. Main Simulation & Render Loop (120 FPS Clean)
// ---------------------------------------------------------------------------
syncPilotVisuals();
syncModeButtons();
updateProvenanceBadge('checked');

const clock = new THREE.Clock();
let radarTimer = 0;

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  updateSimulation(dt, elapsed);
  shaderSuite.render(scene, camera);
});

window.__island = {
  state,
  keys,   // the game surface steers through these (surface-bridge.js)
  get suite() { return shaderSuite; },   // the lens switches the city's looks through it
  THREE,   // the bridge kit projects with it (the page is a module, so there is no global)
  playerActor,
  residents,
  atlantisStagePortal,
  jumpToPreset: (k, instant = false) => glideToPreset(k, instant),
  cycleHeroGear,
  evolvePlayerHero,
  toggleSevernDoor,
  cycleParcelHandoff,
  getHeroBones: () => (playerActor.v9 ? playerActor.v9.getWorldBonePositions() : null),
  camera,
  scene,
  shaderSuite,
  touchRig,
  islandOulipoScreens,
};
