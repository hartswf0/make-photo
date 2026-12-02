// Shared Foundry Architectural, Material, Wet-Reflection & Cinema Prop Kit
// Reusable zero-GC Three.js ES module matching the visual craft of /city/foundry/:
// - Metre-scale weathered masonry upgraded in-place from /city/heroes/data/library.webp
// - Carved pale limestone window surrounds with sills, corbels, lintels, keystones & sash mullions
// - Dentil roof cornices, water-table plinths, chalked +4.00m salt flood datums & kintsugi veins
// - Black wrought-iron fire escapes with slatted balconies, diagonal stairs & drop-ladders
// - Wet-only puddle cobblestone/asphalt PBR materials & walnut/brass cinema apparatus
// Strict zero-emoji policy across code, comments, and strings.

import * as THREE from 'three';

export const FOUNDRY_COLORS = {
  cyan: 0x18b4ff,
  warmSodium: 0xff9c42,
  magenta: 0xff3d8a,
  kintsugiGold: 0xf0c258,
  limestone: 0xd4c7b0,
  cantera: 0xbda789,
  brickRed: 0x8b352a,
  brickAmber: 0xa85b36,
  slate: 0x323c4a,
  wroughtIron: 0x181d24,
  walnut: 0x4b2c1a,
  brushedBrass: 0xdcb468,
};

const _upAxis = new THREE.Vector3(0, 1, 0);
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpQuatB = new THREE.Quaternion();
const _tmpMat4 = new THREE.Matrix4();
const _tmpBox3 = new THREE.Box3();
const _tmpVecA = new THREE.Vector3();

function seededRand(seed) {
  let s = (Number(seed) || 1) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hash2D(ix, iy, seed = 1) {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, y, periodX = 8, periodY = 8, seed = 1) {
  const fx = ((x % periodX) + periodX) % periodX;
  const fy = ((y % periodY) + periodY) % periodY;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = (x0 + 1) % periodX;
  const y1 = (y0 + 1) % periodY;
  const tx = fx - x0;
  const ty = fy - y0;
  const ux = tx * tx * (3 - 2 * tx);
  const uy = ty * ty * (3 - 2 * ty);
  const v00 = hash2D(x0, y0, seed);
  const v10 = hash2D(x1, y0, seed);
  const v01 = hash2D(x0, y1, seed);
  const v11 = hash2D(x1, y1, seed);
  const a = v00 + (v10 - v00) * ux;
  const b = v01 + (v11 - v01) * ux;
  return a + (b - a) * uy;
}

function fbmTileable(u, v, baseFreq = 4, octaves = 4, seed = 1) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2D(u * freq, v * freq, freq, freq, seed + i * 19);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / Math.max(1e-6, norm);
}

function createCanvas2D(w, h) {
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function makeDataFallbackTexture(r = 128, g = 128, b = 128, isSRGB = false) {
  const data = new Uint8Array([r, g, b, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Pure-THREE Static Geometry Merging & Metre-Scale Box UV Projection
// ---------------------------------------------------------------------------
export function applyMetreBoxUVs(geometry, tileSpanMetres = 6.0) {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  let uv = geometry.attributes.uv;
  if (!pos || !norm) return geometry;
  if (!uv || uv.count !== pos.count) {
    uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    geometry.setAttribute('uv', uv);
  }
  const invSpan = 1.0 / Math.max(0.1, tileSpanMetres);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    if (nx > 0.55) {
      uv.setXY(i, pz * invSpan, py * invSpan);
    } else if (ny > 0.55) {
      uv.setXY(i, px * invSpan, pz * invSpan);
    } else {
      uv.setXY(i, px * invSpan, py * invSpan);
    }
  }
  uv.needsUpdate = true;
  return geometry;
}

function makeBoxGeo(w, h, d, cx = 0, cy = 0, cz = 0, uvSpan = 6.0) {
  const g = new THREE.BoxGeometry(Math.max(0.002, w), Math.max(0.002, h), Math.max(0.002, d));
  if (cx !== 0 || cy !== 0 || cz !== 0) {
    g.translate(cx, cy, cz);
  }
  applyMetreBoxUVs(g, uvSpan);
  return g;
}

export function mergeStaticGeometries(geometries, disposeInputs = true) {
  if (!geometries || geometries.length === 0) {
    return new THREE.BufferGeometry();
  }
  let totalVerts = 0;
  let totalIndices = 0;
  const valid = [];
  for (let i = 0; i < geometries.length; i++) {
    const g = geometries[i];
    if (!g || !g.attributes || !g.attributes.position) continue;
    const vCount = g.attributes.position.count;
    const iCount = g.index ? g.index.count : vCount;
    totalVerts += vCount;
    totalIndices += iCount;
    valid.push(g);
  }
  if (valid.length === 0) return new THREE.BufferGeometry();

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;
  for (let gi = 0; gi < valid.length; gi++) {
    const g = valid[gi];
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const vCount = pos.count;

    positions.set(pos.array.subarray(0, vCount * 3), vOffset * 3);
    if (norm) {
      normals.set(norm.array.subarray(0, vCount * 3), vOffset * 3);
    }
    if (uv) {
      uvs.set(uv.array.subarray(0, vCount * 2), vOffset * 2);
    }

    if (g.index) {
      const idxArr = g.index.array;
      const ic = g.index.count;
      for (let k = 0; k < ic; k++) {
        indices[iOffset + k] = idxArr[k] + vOffset;
      }
      iOffset += ic;
    } else {
      for (let k = 0; k < vCount; k++) {
        indices[iOffset + k] = k + vOffset;
      }
      iOffset += vCount;
    }

    vOffset += vCount;
    if (disposeInputs) g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();
  return merged;
}

// ---------------------------------------------------------------------------
// Synchronous Procedural Masonry & Kintsugi Texture Synthesis + In-Place Upgrade
// ---------------------------------------------------------------------------
function paintBrickProcedural(colCtx, bmpCtx, rghCtx, size, opts) {
  const {
    baseRgb = [138, 48, 38],
    altRgb = [104, 34, 28],
    mortarRgb = [74, 66, 60],
    courses = 16,
    bricksPerRow = 6,
    sootStrength = 0.28,
    seed = 11,
  } = opts;

  colCtx.fillStyle = `rgb(${mortarRgb[0]},${mortarRgb[1]},${mortarRgb[2]})`;
  colCtx.fillRect(0, 0, size, size);

  bmpCtx.fillStyle = 'rgb(64,64,64)';
  bmpCtx.fillRect(0, 0, size, size);

  rghCtx.fillStyle = 'rgb(236,236,236)';
  rghCtx.fillRect(0, 0, size, size);

  const rowH = size / courses;
  const brickW = size / bricksPerRow;
  const mortarY = Math.max(1.6, size * 0.0085);
  const mortarX = Math.max(1.6, size * 0.0085);

  for (let r = 0; r < courses; r++) {
    const stagger = (r % 2) * 0.5;
    const y0 = r * rowH + mortarY * 0.5;
    const bh = rowH - mortarY;
    for (let c = -1; c <= bricksPerRow; c++) {
      const x0 = (c + stagger) * brickW + mortarX * 0.5;
      const bw = brickW - mortarX;
      const hVal = hash2D((c + bricksPerRow) % bricksPerRow, r, seed);
      const hVal2 = hash2D((c + bricksPerRow + 3) % bricksPerRow, r + 7, seed + 5);
      const mixT = hVal * 0.75 + hVal2 * 0.25;
      const soot = fbmTileable(((c + 0.5) / bricksPerRow) % 1, (r + 0.5) / courses, 3, 3, seed + 41);
      const darken = 1.0 - soot * sootStrength;

      const rr = Math.max(12, Math.min(250, Math.round((baseRgb[0] * (1 - mixT) + altRgb[0] * mixT) * darken)));
      const gg = Math.max(10, Math.min(250, Math.round((baseRgb[1] * (1 - mixT) + altRgb[1] * mixT) * darken)));
      const bb = Math.max(10, Math.min(250, Math.round((baseRgb[2] * (1 - mixT) + altRgb[2] * mixT) * darken)));

      colCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
      colCtx.fillRect(x0, y0, bw, bh);

      // Highlight top edge of brick slightly for crisp courses
      colCtx.fillStyle = `rgba(255,228,205,${(0.06 + hVal2 * 0.06).toFixed(3)})`;
      colCtx.fillRect(x0, y0, bw, Math.max(1, bh * 0.16));

      const bv = Math.round(168 + hVal * 62);
      bmpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bmpCtx.fillRect(x0, y0, bw, bh);

      const rv = Math.round(198 + hVal2 * 38);
      rghCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rghCtx.fillRect(x0, y0, bw, bh);
    }
  }

  // Fine surface pitting and mineral grain
  for (let i = 0; i < 1400; i++) {
    const gx = (i * 73 + seed * 19) % size;
    const gy = (i * 139 + seed * 37) % size;
    const light = i % 3 === 0;
    colCtx.fillStyle = light ? 'rgba(245,225,205,0.06)' : 'rgba(14,12,14,0.12)';
    colCtx.fillRect(gx, gy, 2, 2);
  }
}

function paintAshlarStoneProcedural(colCtx, bmpCtx, rghCtx, size, opts) {
  const {
    baseRgb = [212, 199, 176],
    altRgb = [188, 174, 150],
    jointRgb = [128, 118, 104],
    courses = 8,
    blocksPerRow = 4,
    seed = 23,
  } = opts;

  colCtx.fillStyle = `rgb(${jointRgb[0]},${jointRgb[1]},${jointRgb[2]})`;
  colCtx.fillRect(0, 0, size, size);

  bmpCtx.fillStyle = 'rgb(86,86,86)';
  bmpCtx.fillRect(0, 0, size, size);

  rghCtx.fillStyle = 'rgb(196,196,196)';
  rghCtx.fillRect(0, 0, size, size);

  const rowH = size / courses;
  const blockW = size / blocksPerRow;
  const joint = Math.max(1.5, size * 0.007);

  for (let r = 0; r < courses; r++) {
    const stagger = (r % 2) * 0.5;
    const y0 = r * rowH + joint * 0.5;
    const bh = rowH - joint;
    for (let c = -1; c <= blocksPerRow; c++) {
      const x0 = (c + stagger) * blockW + joint * 0.5;
      const bw = blockW - joint;
      const hv = hash2D((c + blocksPerRow) % blocksPerRow, r, seed);
      const rr = Math.round(baseRgb[0] * (1 - hv) + altRgb[0] * hv);
      const gg = Math.round(baseRgb[1] * (1 - hv) + altRgb[1] * hv);
      const bb = Math.round(baseRgb[2] * (1 - hv) + altRgb[2] * hv);

      colCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
      colCtx.fillRect(x0, y0, bw, bh);

      // Chiseled ashlar bevel highlight
      colCtx.strokeStyle = 'rgba(255,250,240,0.14)';
      colCtx.lineWidth = 1;
      colCtx.strokeRect(x0 + 1, y0 + 1, bw - 2, bh - 2);

      const bv = Math.round(182 + hv * 48);
      bmpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bmpCtx.fillRect(x0, y0, bw, bh);

      const rv = Math.round(166 + hv * 44);
      rghCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rghCtx.fillRect(x0, y0, bw, bh);
    }
  }

  for (let i = 0; i < 1100; i++) {
    const gx = (i * 89 + seed * 13) % size;
    const gy = (i * 151 + seed * 29) % size;
    colCtx.fillStyle = i % 2 === 0 ? 'rgba(255,252,244,0.06)' : 'rgba(30,26,22,0.07)';
    colCtx.fillRect(gx, gy, 2, 2);
  }
}

function paintKintsugiOverlay(colCtx, bmpCtx, rghCtx, metCtx, emiCtx, size, seed = 61, clearBase = true) {
  if (clearBase) {
    paintAshlarStoneProcedural(colCtx, bmpCtx, rghCtx, size, {
      baseRgb: [32, 39, 50],
      altRgb: [22, 28, 38],
      jointRgb: [14, 18, 24],
      courses: 7,
      blocksPerRow: 4,
      seed,
    });
  }
  if (metCtx) {
    metCtx.fillStyle = 'rgb(20,20,20)';
    metCtx.fillRect(0, 0, size, size);
  }
  if (emiCtx) {
    emiCtx.fillStyle = 'rgb(0,0,0)';
    emiCtx.fillRect(0, 0, size, size);
  }

  const rand = seededRand(seed);
  const drawSeamlessStroke = (ctx, x0, y0, x1, y1, width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.moveTo(x0 + ox, y0 + oy);
        ctx.lineTo(x1 + ox, y1 + oy);
        ctx.stroke();
      }
    }
  };

  // Branching seamless kintsugi gold fracture network
  const veinCount = 7;
  for (let v = 0; v < veinCount; v++) {
    let px = rand() * size;
    let py = rand() * size;
    let ang = rand() * Math.PI * 2;
    const steps = 14;
    const stepLen = size / 11;
    for (let s = 0; s < steps; s++) {
      ang += (rand() - 0.5) * 0.92;
      const nx = px + Math.cos(ang) * stepLen;
      const ny = py + Math.sin(ang) * stepLen;
      const wMain = 2.2 + (1 - s / steps) * 1.8;

      drawSeamlessStroke(colCtx, px, py, nx, ny, wMain + 1.6, 'rgba(92,64,18,0.55)');
      drawSeamlessStroke(colCtx, px, py, nx, ny, wMain, '#f4ca64');
      drawSeamlessStroke(colCtx, px, py, nx, ny, Math.max(0.9, wMain * 0.45), '#fff0b8');
      drawSeamlessStroke(bmpCtx, px, py, nx, ny, wMain + 0.8, 'rgb(250,250,250)');
      drawSeamlessStroke(rghCtx, px, py, nx, ny, wMain + 1.2, 'rgb(32,32,32)');
      if (metCtx) drawSeamlessStroke(metCtx, px, py, nx, ny, wMain + 1.0, 'rgb(242,242,242)');
      if (emiCtx) drawSeamlessStroke(emiCtx, px, py, nx, ny, wMain, '#e8b244');

      // Secondary capillary branch
      if (s % 4 === 2) {
        let bx = nx;
        let by = ny;
        let bang = ang + (rand() > 0.5 ? 0.85 : -0.85);
        for (let bs = 0; bs < 5; bs++) {
          bang += (rand() - 0.5) * 0.7;
          const bnx = bx + Math.cos(bang) * (stepLen * 0.62);
          const bny = by + Math.sin(bang) * (stepLen * 0.62);
          drawSeamlessStroke(colCtx, bx, by, bnx, bny, 1.3, '#eab84f');
          drawSeamlessStroke(bmpCtx, bx, by, bnx, bny, 1.5, 'rgb(238,238,238)');
          drawSeamlessStroke(rghCtx, bx, by, bnx, bny, 1.8, 'rgb(40,40,40)');
          if (metCtx) drawSeamlessStroke(metCtx, bx, by, bnx, bny, 1.6, 'rgb(230,230,230)');
          if (emiCtx) drawSeamlessStroke(emiCtx, bx, by, bnx, bny, 1.2, '#d49b35');
          bx = ((bnx % size) + size) % size;
          by = ((bny % size) + size) % size;
        }
      }

      px = ((nx % size) + size) % size;
      py = ((ny % size) + size) % size;
    }
  }
}

function paintWalnutProcedural(colCtx, bmpCtx, rghCtx, size, seed = 78) {
  colCtx.fillStyle = '#4a2b18';
  colCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = 'rgb(128,128,128)';
  bmpCtx.fillRect(0, 0, size, size);
  rghCtx.fillStyle = 'rgb(128,128,128)';
  rghCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin((y / size) * Math.PI * 10 + seed) * 0.5 + 0.5;
    const grain = fbmTileable(0.25, y / size, 8, 3, seed);
    const tone = 0.72 + wave * 0.22 + grain * 0.22;
    const r = Math.min(255, Math.round(78 * tone));
    const g = Math.min(255, Math.round(45 * tone));
    const b = Math.min(255, Math.round(26 * tone));
    colCtx.fillStyle = `rgb(${r},${g},${b})`;
    colCtx.fillRect(0, y, size, 2);
    const bv = Math.round(110 + grain * 45);
    bmpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bmpCtx.fillRect(0, y, size, 2);
  }
}

function createMasonryTextureSlot(kind, repeat = 2) {
  const size = kind === 'kintsugi' ? 512 : 256;
  const colCanvas = createCanvas2D(size, size);
  if (!colCanvas) {
    return {
      kind,
      size,
      map: makeDataFallbackTexture(140, 68, 54, true),
      bumpMap: makeDataFallbackTexture(128, 128, 128, false),
      roughnessMap: makeDataFallbackTexture(210, 210, 210, false),
      metalnessMap: kind === 'kintsugi' ? makeDataFallbackTexture(24, 24, 24, false) : null,
      emissiveMap: kind === 'kintsugi' ? makeDataFallbackTexture(0, 0, 0, true) : null,
    };
  }

  const bmpCanvas = createCanvas2D(size, size);
  const rghCanvas = createCanvas2D(size, size);
  const metCanvas = kind === 'kintsugi' ? createCanvas2D(size, size) : null;
  const emiCanvas = kind === 'kintsugi' ? createCanvas2D(size, size) : null;

  const colCtx = colCanvas.getContext('2d');
  const bmpCtx = bmpCanvas.getContext('2d');
  const rghCtx = rghCanvas.getContext('2d');
  const metCtx = metCanvas ? metCanvas.getContext('2d') : null;
  const emiCtx = emiCanvas ? emiCanvas.getContext('2d') : null;

  if (kind === 'brickRed') {
    paintBrickProcedural(colCtx, bmpCtx, rghCtx, size, {
      baseRgb: [146, 52, 40],
      altRgb: [98, 32, 26],
      mortarRgb: [68, 58, 54],
      courses: 16,
      bricksPerRow: 6,
      sootStrength: 0.30,
      seed: 11,
    });
  } else if (kind === 'brickAmber') {
    paintBrickProcedural(colCtx, bmpCtx, rghCtx, size, {
      baseRgb: [176, 98, 54],
      altRgb: [134, 68, 38],
      mortarRgb: [86, 76, 66],
      courses: 16,
      bricksPerRow: 6,
      sootStrength: 0.22,
      seed: 29,
    });
  } else if (kind === 'limestone') {
    paintAshlarStoneProcedural(colCtx, bmpCtx, rghCtx, size, {
      baseRgb: [218, 206, 184],
      altRgb: [194, 181, 158],
      jointRgb: [138, 128, 112],
      courses: 8,
      blocksPerRow: 4,
      seed: 38,
    });
  } else if (kind === 'cantera') {
    paintAshlarStoneProcedural(colCtx, bmpCtx, rghCtx, size, {
      baseRgb: [196, 173, 140],
      altRgb: [168, 144, 114],
      jointRgb: [116, 98, 78],
      courses: 8,
      blocksPerRow: 4,
      seed: 28,
    });
  } else if (kind === 'slate') {
    paintAshlarStoneProcedural(colCtx, bmpCtx, rghCtx, size, {
      baseRgb: [64, 76, 92],
      altRgb: [46, 56, 70],
      jointRgb: [26, 32, 42],
      courses: 10,
      blocksPerRow: 5,
      seed: 56,
    });
  } else if (kind === 'kintsugi') {
    paintKintsugiOverlay(colCtx, bmpCtx, rghCtx, metCtx, emiCtx, size, 61, true);
  } else if (kind === 'walnut') {
    paintWalnutProcedural(colCtx, bmpCtx, rghCtx, size, 78);
  }

  const wrapTex = (canvas, isSRGB) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 8;
    if (isSRGB) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  return {
    kind,
    size,
    colCanvas,
    bmpCanvas,
    rghCanvas,
    metCanvas,
    emiCanvas,
    map: wrapTex(colCanvas, true),
    bumpMap: wrapTex(bmpCanvas, false),
    roughnessMap: wrapTex(rghCanvas, false),
    metalnessMap: metCanvas ? wrapTex(metCanvas, false) : null,
    emissiveMap: emiCanvas ? wrapTex(emiCanvas, true) : null,
  };
}

function createWindowGlassTexture(mode = 'dark') {
  const size = 128;
  const c = createCanvas2D(size, size);
  if (!c) return makeDataFallbackTexture(54, 92, 125, true);
  const ctx = c.getContext('2d');

  if (mode === 'dark') {
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, '#46749c');
    g.addColorStop(0.48, '#2d5274');
    g.addColorStop(1, '#1d3954');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    // Subtle diagonal glass specular + curtain depth matching 06_foundry_portrait.jpg
    ctx.fillStyle = 'rgba(165, 218, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, size * 0.22);
    ctx.lineTo(size * 0.72, 0);
    ctx.lineTo(size, 0);
    ctx.lineTo(0, size * 0.52);
    ctx.closePath();
    ctx.fill();
  } else if (mode === 'cyan') {
    const g = ctx.createRadialGradient(size * 0.5, size * 0.55, 6, size * 0.5, size * 0.5, size * 0.72);
    g.addColorStop(0, '#c8f6ff');
    g.addColorStop(0.45, '#3cc8ff');
    g.addColorStop(1, '#1088d0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  } else if (mode === 'warm') {
    const g = ctx.createRadialGradient(size * 0.5, size * 0.58, 6, size * 0.5, size * 0.5, size * 0.72);
    g.addColorStop(0, '#fff2cf');
    g.addColorStop(0.48, '#ffb15c');
    g.addColorStop(1, '#c86a24');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  } else {
    const g = ctx.createRadialGradient(size * 0.5, size * 0.5, 6, size * 0.5, size * 0.5, size * 0.72);
    g.addColorStop(0, '#ffd0e6');
    g.addColorStop(0.5, '#ff4894');
    g.addColorStop(1, '#9e1c58');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let _sharedPalette = null;
let _sharedSlots = null;
let _atlasUpgraded = false;
const _libraryPromiseCache = new Map();

function findAtlasTileIndex(libraryMeta, name, variant = 0) {
  if (!libraryMeta || !Array.isArray(libraryMeta.materials)) return 0;
  const entry = libraryMeta.materials.find((m) => m.name === name);
  if (!entry) return 0;
  return (Number(entry.base) || 0) + variant;
}

function upgradeMaterialsFromAtlas(atlasImage, libraryMeta) {
  if (_atlasUpgraded || !_sharedSlots || !atlasImage || !libraryMeta) return;
  const cols = Number(libraryMeta.cols) || 8;
  const rows = Number(libraryMeta.rows) || 11;
  const imgW = atlasImage.naturalWidth || atlasImage.width || cols * 256;
  const imgH = atlasImage.naturalHeight || atlasImage.height || rows * 256;
  const cellW = imgW / cols;
  const cellH = imgH / rows;

  const mappings = [
    { slot: 'brickRed', libName: 'red brick', variant: 1, blendAlpha: 0.78, tint: 'rgba(86, 34, 26, 0.30)' },
    { slot: 'brickAmber', libName: 'yellow brick', variant: 1, blendAlpha: 0.74, tint: 'rgba(164, 88, 42, 0.26)' },
    { slot: 'limestone', libName: 'cantera', variant: 0, blendAlpha: 0.62, tint: 'rgba(224, 214, 194, 0.34)' },
    { slot: 'cantera', libName: 'cantera', variant: 1, blendAlpha: 0.74, tint: 'rgba(196, 170, 134, 0.18)' },
    { slot: 'slate', libName: 'slate', variant: 0, blendAlpha: 0.72, tint: 'rgba(42, 54, 72, 0.28)' },
    { slot: 'walnut', libName: 'parquet', variant: 1, blendAlpha: 0.68, tint: 'rgba(66, 36, 18, 0.32)' },
  ];

  const scratch = createCanvas2D(256, 256);
  const sCtx = scratch ? scratch.getContext('2d') : null;

  for (const m of mappings) {
    const slotObj = _sharedSlots[m.slot];
    if (!slotObj || !slotObj.colCanvas) continue;
    const idx = findAtlasTileIndex(libraryMeta, m.libName, m.variant);
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const sx = col * cellW;
    const sy = row * cellH;
    const size = slotObj.size;
    const ctx = slotObj.colCanvas.getContext('2d');

    ctx.save();
    ctx.globalAlpha = m.blendAlpha;
    ctx.drawImage(atlasImage, sx, sy, cellW, cellH, 0, 0, size, size);
    ctx.restore();

    if (m.tint) {
      ctx.save();
      ctx.fillStyle = m.tint;
      ctx.fillRect(0, 0, size, size);
      ctx.restore();
    }

    // Extract luminance relief from library.webp tile into bumpMap for authentic stone chisel & brick mortar
    if (sCtx && slotObj.bmpCanvas) {
      sCtx.clearRect(0, 0, 256, 256);
      sCtx.drawImage(atlasImage, sx, sy, cellW, cellH, 0, 0, 256, 256);
      try {
        const imgData = sCtx.getImageData(0, 0, 256, 256);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const lum = Math.max(0, Math.min(255, Math.round(d[i] * 0.34 + d[i + 1] * 0.5 + d[i + 2] * 0.16)));
          d[i] = lum;
          d[i + 1] = lum;
          d[i + 2] = lum;
          d[i + 3] = 140;
        }
        sCtx.putImageData(imgData, 0, 0);
        const bCtx = slotObj.bmpCanvas.getContext('2d');
        bCtx.drawImage(scratch, 0, 0, size, size);
      } catch {
        // Ignore if tainted canvas in exotic test harnesses
      }
    }

    slotObj.map.needsUpdate = true;
    slotObj.bumpMap.needsUpdate = true;
    slotObj.roughnessMap.needsUpdate = true;
  }

  // Upgrade kintsugi volcanic ceramic base from library.webp ceramic#1 then re-inlay gold veins
  const kSlot = _sharedSlots.kintsugi;
  if (kSlot && kSlot.colCanvas) {
    const idx = findAtlasTileIndex(libraryMeta, 'ceramic', 1);
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cCtx = kSlot.colCanvas.getContext('2d');
    cCtx.save();
    cCtx.drawImage(atlasImage, col * cellW, row * cellH, cellW, cellH, 0, 0, kSlot.size, kSlot.size);
    cCtx.fillStyle = 'rgba(18, 24, 36, 0.56)';
    cCtx.fillRect(0, 0, kSlot.size, kSlot.size);
    cCtx.restore();
    paintKintsugiOverlay(
      cCtx,
      kSlot.bmpCanvas.getContext('2d'),
      kSlot.rghCanvas.getContext('2d'),
      kSlot.metCanvas ? kSlot.metCanvas.getContext('2d') : null,
      kSlot.emiCanvas ? kSlot.emiCanvas.getContext('2d') : null,
      kSlot.size,
      61,
      false
    );
    kSlot.map.needsUpdate = true;
    kSlot.bumpMap.needsUpdate = true;
    kSlot.roughnessMap.needsUpdate = true;
    if (kSlot.metalnessMap) kSlot.metalnessMap.needsUpdate = true;
    if (kSlot.emissiveMap) kSlot.emissiveMap.needsUpdate = true;
  }

  _atlasUpgraded = true;
}

function loadAtlasImageElement(urlHref) {
  return new Promise((resolve, reject) => {
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = urlHref;
      return;
    }
    reject(new Error('Image loader unavailable outside browser context'));
  });
}

// ---------------------------------------------------------------------------
// 1. getFoundryMaterialsSync & 2. loadFoundryLibrary
// ---------------------------------------------------------------------------
export function getFoundryMaterialsSync(opts = {}) {
  if (!_sharedPalette) {
    _sharedSlots = {
      brickRed: createMasonryTextureSlot('brickRed', 2),
      brickAmber: createMasonryTextureSlot('brickAmber', 2),
      limestone: createMasonryTextureSlot('limestone', 2),
      cantera: createMasonryTextureSlot('cantera', 2),
      slate: createMasonryTextureSlot('slate', 2),
      kintsugi: createMasonryTextureSlot('kintsugi', 2),
      walnut: createMasonryTextureSlot('walnut', 2),
    };

    const darkWinTex = createWindowGlassTexture('dark');
    const cyanWinTex = createWindowGlassTexture('cyan');
    const warmWinTex = createWindowGlassTexture('warm');
    const magWinTex = createWindowGlassTexture('magenta');

    _sharedPalette = {
      brickRed: new THREE.MeshStandardMaterial({
        name: 'foundry-brickRed',
        color: 0xcab0a6,
        map: _sharedSlots.brickRed.map,
        bumpMap: _sharedSlots.brickRed.bumpMap,
        bumpScale: 0.038,
        roughnessMap: _sharedSlots.brickRed.roughnessMap,
        roughness: 0.92,
        metalness: 0.03,
      }),
      brickAmber: new THREE.MeshStandardMaterial({
        name: 'foundry-brickAmber',
        color: 0xf0dcc8,
        map: _sharedSlots.brickAmber.map,
        bumpMap: _sharedSlots.brickAmber.bumpMap,
        bumpScale: 0.034,
        roughnessMap: _sharedSlots.brickAmber.roughnessMap,
        roughness: 0.90,
        metalness: 0.03,
      }),
      limestone: new THREE.MeshStandardMaterial({
        name: 'foundry-limestone',
        color: 0xece3d4,
        map: _sharedSlots.limestone.map,
        bumpMap: _sharedSlots.limestone.bumpMap,
        bumpScale: 0.022,
        roughnessMap: _sharedSlots.limestone.roughnessMap,
        roughness: 0.78,
        metalness: 0.02,
      }),
      cantera: new THREE.MeshStandardMaterial({
        name: 'foundry-cantera',
        color: 0xe4d4be,
        map: _sharedSlots.cantera.map,
        bumpMap: _sharedSlots.cantera.bumpMap,
        bumpScale: 0.028,
        roughnessMap: _sharedSlots.cantera.roughnessMap,
        roughness: 0.82,
        metalness: 0.02,
      }),
      slate: new THREE.MeshStandardMaterial({
        name: 'foundry-slate',
        color: 0xc8d2e0,
        map: _sharedSlots.slate.map,
        bumpMap: _sharedSlots.slate.bumpMap,
        bumpScale: 0.026,
        roughnessMap: _sharedSlots.slate.roughnessMap,
        roughness: 0.74,
        metalness: 0.08,
      }),
      kintsugi: new THREE.MeshStandardMaterial({
        name: 'foundry-kintsugi',
        color: 0xffffff,
        map: _sharedSlots.kintsugi.map,
        bumpMap: _sharedSlots.kintsugi.bumpMap,
        bumpScale: 0.032,
        roughnessMap: _sharedSlots.kintsugi.roughnessMap,
        roughness: 1.0,
        metalnessMap: _sharedSlots.kintsugi.metalnessMap,
        metalness: 0.92,
        emissiveMap: _sharedSlots.kintsugi.emissiveMap,
        emissive: 0xffcf68,
        emissiveIntensity: 0.42,
      }),
      wroughtIron: new THREE.MeshStandardMaterial({
        name: 'foundry-wroughtIron',
        color: 0x181d24,
        roughness: 0.44,
        metalness: 0.76,
      }),
      darkGlass: new THREE.MeshStandardMaterial({
        name: 'foundry-darkGlass',
        color: 0x9ec8e8,
        map: darkWinTex,
        emissiveMap: darkWinTex,
        emissive: 0x264c70,
        emissiveIntensity: 0.58,
        roughness: 0.12,
        metalness: 0.30,
      }),
      cyanGlass: new THREE.MeshStandardMaterial({
        name: 'foundry-cyanGlass',
        color: 0xbaf0ff,
        map: cyanWinTex,
        emissiveMap: cyanWinTex,
        emissive: 0x18b4ff,
        emissiveIntensity: 1.55,
        roughness: 0.10,
        metalness: 0.16,
      }),
      warmGlass: new THREE.MeshStandardMaterial({
        name: 'foundry-warmGlass',
        color: 0xffe6c2,
        map: warmWinTex,
        emissiveMap: warmWinTex,
        emissive: 0xff9c42,
        emissiveIntensity: 1.32,
        roughness: 0.12,
        metalness: 0.14,
      }),
      magentaGlass: new THREE.MeshStandardMaterial({
        name: 'foundry-magentaGlass',
        color: 0xffc2dc,
        map: magWinTex,
        emissiveMap: magWinTex,
        emissive: 0xff3d8a,
        emissiveIntensity: 1.35,
        roughness: 0.12,
        metalness: 0.16,
      }),
      walnut: new THREE.MeshStandardMaterial({
        name: 'foundry-walnut',
        color: 0xd8c2b0,
        map: _sharedSlots.walnut.map,
        bumpMap: _sharedSlots.walnut.bumpMap,
        bumpScale: 0.015,
        roughness: 0.52,
        metalness: 0.08,
      }),
      brushedBrass: new THREE.MeshStandardMaterial({
        name: 'foundry-brushedBrass',
        color: 0xdcb468,
        roughness: 0.26,
        metalness: 0.86,
        emissive: 0x3b290c,
        emissiveIntensity: 0.16,
      }),
      awningBurgundy: new THREE.MeshStandardMaterial({
        name: 'foundry-awningBurgundy',
        color: 0x8e292c,
        roughness: 0.86,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
      awningSlate: new THREE.MeshStandardMaterial({
        name: 'foundry-awningSlate',
        color: 0x2c3c4e,
        roughness: 0.84,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
      saltChalk: new THREE.MeshStandardMaterial({
        name: 'foundry-saltChalk',
        color: 0xd6e6ee,
        emissive: 0x3da8d8,
        emissiveIntensity: 0.14,
        roughness: 0.88,
        metalness: 0.02,
      }),
    };
  }

  // Trigger non-blocking background atlas upgrade in browser contexts
  if (typeof fetch === 'function' && typeof Image !== 'undefined' && opts.autoUpgrade !== false) {
    loadFoundryLibrary(opts.dataBaseUrl).catch(() => {});
  }

  if (opts.clone) {
    const out = {};
    for (const [k, mat] of Object.entries(_sharedPalette)) {
      out[k] = mat.clone();
      if (opts.tint && (k === 'brickRed' || k === 'brickAmber' || k === 'limestone' || k === 'cantera' || k === 'slate')) {
        out[k].color.multiply(new THREE.Color(opts.tint));
      }
    }
    return out;
  }

  return _sharedPalette;
}

export async function loadFoundryLibrary(dataBaseUrl) {
  const materials = getFoundryMaterialsSync({ autoUpgrade: false });
  const resolvedBase = dataBaseUrl
    ? new URL(String(dataBaseUrl).endsWith('/') ? String(dataBaseUrl) : `${String(dataBaseUrl)}/`, import.meta.url)
    : new URL('./heroes/data/', import.meta.url);
  const key = resolvedBase.href;

  if (_libraryPromiseCache.has(key)) {
    return _libraryPromiseCache.get(key);
  }

  const p = (async () => {
    const libUrl = new URL('library.json', resolvedBase).href;
    const hdlUrl = new URL('hdl.json', resolvedBase).href;
    const webpUrl = new URL('library.webp', resolvedBase).href;

    const [libraryMeta, hdlMeta, atlasImage] = await Promise.all([
      fetch(libUrl).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} for ${libUrl}`);
        return r.json();
      }),
      fetch(hdlUrl)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      loadAtlasImageElement(webpUrl),
    ]);

    upgradeMaterialsFromAtlas(atlasImage, libraryMeta);
    return { materials, atlasImage, libraryMeta, hdlMeta };
  })();

  _libraryPromiseCache.set(key, p);
  return p;
}

// ---------------------------------------------------------------------------
// 3. buildFoundryBlock & 4. dressBuildingMesh
// ---------------------------------------------------------------------------
let _saltPlaqueMat = null;
function getSaltBenchmarkPlaqueMaterial(datumY = 4.0) {
  if (_saltPlaqueMat) return _saltPlaqueMat;
  const c = createCanvas2D(256, 96);
  if (!c) {
    _saltPlaqueMat = getFoundryMaterialsSync().brushedBrass;
    return _saltPlaqueMat;
  }
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d2212';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#e5be70';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = '#f2cf82';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`+${datumY.toFixed(2)}m DATUM`, 128, 36);
  ctx.fillStyle = '#7ce2ff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('ATLANTIS SALT LINE', 128, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _saltPlaqueMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.32,
    metalness: 0.78,
    emissive: 0x241908,
    emissiveIntensity: 0.25,
  });
  return _saltPlaqueMat;
}

function pushFaceBox(bucket, face, halfSpan, faceDist, uCenter, yCenter, outCenter, wSpan, hSpan, outThick, uvSpan = 4.0) {
  // Maps local facade coordinates (u along wall, y up, out normal from wall) to 3D building coordinates
  if (face === 'front') {
    bucket.push(makeBoxGeo(wSpan, hSpan, outThick, uCenter, yCenter, faceDist + outCenter, uvSpan));
  } else if (face === 'back') {
    bucket.push(makeBoxGeo(wSpan, hSpan, outThick, -uCenter, yCenter, -faceDist - outCenter, uvSpan));
  } else if (face === 'right') {
    bucket.push(makeBoxGeo(outThick, hSpan, wSpan, faceDist + outCenter, yCenter, -uCenter, uvSpan));
  } else if (face === 'left') {
    bucket.push(makeBoxGeo(outThick, hSpan, wSpan, -faceDist - outCenter, yCenter, uCenter, uvSpan));
  }
}

function addCarvedWindowBay(buckets, face, faceDist, u, yCenter, winW, winH, glassType, proudOffset = 0.0) {
  const po = proudOffset;
  const halfW = winW * 0.5;
  const halfH = winH * 0.5;

  // 1. Dark recessed window reveal shadow casing + glass pane
  pushFaceBox(buckets.iron, face, 0, faceDist, u, yCenter, po + 0.018, winW + 0.08, winH + 0.08, 0.036, 2.0);
  const glassBucket =
    glassType === 'cyan'
      ? buckets.cyanGlass
      : glassType === 'warm'
        ? buckets.warmGlass
        : glassType === 'magenta'
          ? buckets.magentaGlass
          : buckets.darkGlass;
  pushFaceBox(glassBucket, face, 0, faceDist, u, yCenter, po + 0.042, winW, winH, 0.024, 2.0);

  // 2. Sash muntin mullions (vertical center mullion + upper/middle horizontal transoms)
  pushFaceBox(buckets.limestone, face, 0, faceDist, u, yCenter, po + 0.062, 0.048, winH, 0.034, 2.0);
  pushFaceBox(buckets.limestone, face, 0, faceDist, u, yCenter + winH * 0.10, po + 0.064, winW, 0.052, 0.038, 2.0);
  pushFaceBox(buckets.limestone, face, 0, faceDist, u, yCenter - winH * 0.24, po + 0.058, winW, 0.032, 0.028, 2.0);

  // 3. Carved pale limestone jamb pilasters (left & right)
  const jambW = 0.19;
  pushFaceBox(buckets.limestone, face, 0, faceDist, u - halfW - jambW * 0.5 + 0.01, yCenter, po + 0.075, jambW, winH + 0.10, 0.13, 3.0);
  pushFaceBox(buckets.limestone, face, 0, faceDist, u + halfW + jambW * 0.5 - 0.01, yCenter, po + 0.075, jambW, winH + 0.10, 0.13, 3.0);

  // 4. Projecting limestone sill + twin stone corbel blocks
  const sillW = winW + jambW * 2 + 0.16;
  pushFaceBox(buckets.limestone, face, 0, faceDist, u, yCenter - halfH - 0.08, po + 0.095, sillW, 0.15, 0.18, 3.0);
  pushFaceBox(buckets.limestone, face, 0, faceDist, u - halfW * 0.72, yCenter - halfH - 0.19, po + 0.07, 0.14, 0.10, 0.12, 2.0);
  pushFaceBox(buckets.limestone, face, 0, faceDist, u + halfW * 0.72, yCenter - halfH - 0.19, po + 0.07, 0.14, 0.10, 0.12, 2.0);

  // 5. Carved limestone lintel + proud raised center keystone (exact 06_foundry_portrait.jpg crown)
  const lintelW = winW + jambW * 2 + 0.20;
  pushFaceBox(buckets.limestone, face, 0, faceDist, u, yCenter + halfH + 0.13, po + 0.088, lintelW, 0.25, 0.16, 3.0);
  pushFaceBox(buckets.limestone, face, 0, faceDist, u, yCenter + halfH + 0.20, po + 0.125, 0.26, 0.40, 0.22, 2.0);
}

function addWroughtIronFireEscapeStack(buckets, faceDist, stackCenterX, stackWidth, floorHeights, proudOffset = 0.0) {
  if (!floorHeights || floorHeights.length === 0) return;
  const balcDepth = 1.18;
  const zNear = faceDist + proudOffset + 0.04;
  const zFar = zNear + balcDepth;
  const zMid = (zNear + zFar) * 0.5;
  const x0 = stackCenterX - stackWidth * 0.5;
  const x1 = stackCenterX + stackWidth * 0.5;

  for (let idx = 0; idx < floorHeights.length; idx++) {
    const fy = floorHeights[idx];

    // Balcony perimeter frame + slatted iron floor grating
    buckets.iron.push(makeBoxGeo(stackWidth, 0.075, 0.06, stackCenterX, fy, zFar, 2.0));
    buckets.iron.push(makeBoxGeo(stackWidth, 0.075, 0.06, stackCenterX, fy, zNear + 0.04, 2.0));
    buckets.iron.push(makeBoxGeo(0.06, 0.075, balcDepth, x0, fy, zMid, 2.0));
    buckets.iron.push(makeBoxGeo(0.06, 0.075, balcDepth, x1, fy, zMid, 2.0));

    const slatCount = 7;
    for (let s = 1; s < slatCount; s++) {
      const sz = zNear + (balcDepth * s) / slatCount;
      buckets.iron.push(makeBoxGeo(stackWidth - 0.08, 0.03, 0.035, stackCenterX, fy, sz, 2.0));
    }

    // Diagonal wall support brackets under balcony
    for (const bx of [x0 + 0.16, stackCenterX, x1 - 0.16]) {
      const brLen = Math.hypot(balcDepth * 0.9, 0.78);
      const br = new THREE.BoxGeometry(0.045, 0.055, brLen);
      br.rotateX(Math.atan2(0.78, balcDepth * 0.9));
      br.translate(bx, fy - 0.42, zNear + balcDepth * 0.45);
      applyMetreBoxUVs(br, 2.0);
      buckets.iron.push(br);
    }

    // Top & mid horizontal guardrails (front + left + right)
    const railH = 0.98;
    buckets.iron.push(makeBoxGeo(stackWidth + 0.04, 0.045, 0.045, stackCenterX, fy + railH, zFar, 2.0));
    buckets.iron.push(makeBoxGeo(stackWidth + 0.04, 0.03, 0.03, stackCenterX, fy + railH * 0.5, zFar, 2.0));
    buckets.iron.push(makeBoxGeo(0.045, 0.045, balcDepth, x0, fy + railH, zMid, 2.0));
    buckets.iron.push(makeBoxGeo(0.045, 0.045, balcDepth, x1, fy + railH, zMid, 2.0));

    // Vertical wrought-iron pickets
    const pickets = Math.max(8, Math.round(stackWidth * 3.2));
    for (let p = 0; p <= pickets; p++) {
      const px = x0 + (stackWidth * p) / pickets;
      buckets.iron.push(makeBoxGeo(0.024, railH, 0.024, px, fy + railH * 0.5, zFar, 2.0));
    }
    for (const sx of [x0, x1]) {
      for (let sp = 1; sp <= 3; sp++) {
        const pz = zNear + (balcDepth * sp) / 4;
        buckets.iron.push(makeBoxGeo(0.024, railH, 0.024, sx, fy + railH * 0.5, pz, 2.0));
      }
    }

    // Diagonal stair flight connecting to next upper floor
    if (idx < floorHeights.length - 1) {
      const fyNext = floorHeights[idx + 1];
      const rise = fyNext - fy;
      const ltr = idx % 2 === 0;
      const sxStart = ltr ? x0 + 0.42 : x1 - 0.42;
      const sxEnd = ltr ? x1 - 0.42 : x0 + 0.42;
      const run = sxEnd - sxStart;
      const steps = Math.max(8, Math.ceil(rise / 0.22));
      const stairZ = zNear + balcDepth * 0.56;

      for (let st = 1; st < steps; st++) {
        const t = st / steps;
        const tx = sxStart + run * t;
        const ty = fy + rise * t;
        buckets.iron.push(makeBoxGeo(0.26, 0.035, 0.48, tx, ty, stairZ, 2.0));
      }

      const diagLen = Math.hypot(run, rise);
      const diagAng = Math.atan2(rise, run);
      for (const [zOff, yOff, thick] of [
        [-0.24, 0.0, 0.09],
        [0.24, 0.0, 0.09],
        [-0.24, 0.88, 0.038],
        [0.24, 0.88, 0.038],
      ]) {
        const stringer = new THREE.BoxGeometry(diagLen, thick, 0.038);
        stringer.rotateZ(diagAng);
        stringer.translate((sxStart + sxEnd) * 0.5, (fy + fyNext) * 0.5 + yOff, stairZ + zOff);
        applyMetreBoxUVs(stringer, 2.0);
        buckets.iron.push(stringer);
      }
    }
  }

  // Ground vertical drop-ladder hanging below lowest balcony (silhouetted over storefront)
  const firstY = floorHeights[0];
  const dropBottomY = Math.max(1.45, firstY - 2.35);
  const ladderH = Math.max(0.8, firstY + 0.35 - dropBottomY);
  const ladX = x0 + 0.52;
  const ladW = 0.46;
  const ladZ = zFar - 0.08;
  buckets.iron.push(makeBoxGeo(0.034, ladderH, 0.034, ladX - ladW * 0.5, dropBottomY + ladderH * 0.5, ladZ, 2.0));
  buckets.iron.push(makeBoxGeo(0.034, ladderH, 0.034, ladX + ladW * 0.5, dropBottomY + ladderH * 0.5, ladZ, 2.0));
  const rungCount = Math.max(4, Math.floor(ladderH / 0.28));
  for (let r = 0; r <= rungCount; r++) {
    const ry = dropBottomY + 0.12 + r * 0.27;
    if (ry <= firstY + 0.25) {
      buckets.iron.push(makeBoxGeo(ladW, 0.026, 0.026, ladX, ry, ladZ, 2.0));
    }
  }
}

export function buildFoundryBlock(opts = {}) {
  const width = Math.max(3.6, Number(opts.width) || 18);
  const height = Math.max(4.2, Number(opts.height) || 16);
  const depth = Math.max(3.6, Number(opts.depth) || 14);
  const kintsugi = Boolean(opts.kintsugi);
  const variant = kintsugi ? 'kintsugi' : opts.variant || 'brickRed';
  const baySpacing = Math.max(2.1, Number(opts.baySpacing) || 3.2);
  const floors = Math.max(2, Number(opts.floors) || Math.round(height / 3.2));
  const fireEscape = opts.fireEscape !== false;
  const storefront = opts.storefront === undefined ? 'cyan' : opts.storefront;
  const awning = opts.awning !== false;
  const saltDatum = Boolean(opts.saltDatum);
  const saltDatumY = Number.isFinite(opts.saltDatumY) ? Number(opts.saltDatumY) : 4.0;
  const allSides = Boolean(opts.allSides);
  const seed = Number(opts.seed) || 1;
  const includeBody = opts.includeBody !== false;
  const proudOffset = Number(opts.proudOffset) || 0.0;

  const mats = getFoundryMaterialsSync();
  const wallMat = mats[variant] || mats.brickRed;
  const rand = seededRand(seed * 97 + Math.round(width * 7 + height * 13));

  const group = new THREE.Group();
  group.name = `foundry-block-${variant}`;

  const buckets = {
    wall: [],
    limestone: [],
    iron: [],
    darkGlass: [],
    cyanGlass: [],
    warmGlass: [],
    magentaGlass: [],
    walnut: [],
    brass: [],
    awningRed: [],
    awningSlate: [],
    salt: [],
  };

  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const parapetH = Math.min(0.58, height * 0.045);
  const corniceY = height - parapetH - 0.22;
  const plinthH = Math.min(0.68, height * 0.08);
  const groundH = Math.min(Math.max(3.2, height / floors + 0.35), height * 0.34);

  // 1. Main masonry body + roof brick parapet above limestone cornice
  if (includeBody) {
    buckets.wall.push(makeBoxGeo(width, height - parapetH, depth, 0, (height - parapetH) * 0.5, 0, 6.0));
    const pThick = 0.32;
    buckets.wall.push(makeBoxGeo(width + 0.08, parapetH, pThick, 0, height - parapetH * 0.5, halfD - pThick * 0.5 + 0.04, 6.0));
    buckets.wall.push(makeBoxGeo(width + 0.08, parapetH, pThick, 0, height - parapetH * 0.5, -halfD + pThick * 0.5 - 0.04, 6.0));
    buckets.wall.push(makeBoxGeo(pThick, parapetH, depth, halfW - pThick * 0.5 + 0.04, height - parapetH * 0.5, 0, 6.0));
    buckets.wall.push(makeBoxGeo(pThick, parapetH, depth, -halfW + pThick * 0.5 - 0.04, height - parapetH * 0.5, 0, 6.0));
    // Parapet stone coping cap
    buckets.limestone.push(makeBoxGeo(width + 0.22, 0.09, pThick + 0.12, 0, height + 0.045, halfD - pThick * 0.5 + 0.04, 4.0));
    buckets.limestone.push(makeBoxGeo(width + 0.22, 0.09, pThick + 0.12, 0, height + 0.045, -halfD + pThick * 0.5 - 0.04, 4.0));
    buckets.limestone.push(makeBoxGeo(pThick + 0.12, 0.09, depth + 0.22, halfW - pThick * 0.5 + 0.04, height + 0.045, 0, 4.0));
    buckets.limestone.push(makeBoxGeo(pThick + 0.12, 0.09, depth + 0.22, -halfW + pThick * 0.5 - 0.04, height + 0.045, 0, 4.0));
  }

  // 2. Carved pale limestone water-table plinth + belt course + overhanging dentil roof cornice (4-sided collar)
  const collarThick = 0.26;
  const addPerimeterBand = (bucket, yMid, bandH, overhang) => {
    const outW = width + (proudOffset + overhang) * 2;
    const outD = depth + (proudOffset + overhang) * 2;
    const t = collarThick + overhang;
    bucket.push(makeBoxGeo(outW, bandH, t, 0, yMid, halfD + proudOffset + overhang - t * 0.5, 4.0));
    bucket.push(makeBoxGeo(outW, bandH, t, 0, yMid, -halfD - proudOffset - overhang + t * 0.5, 4.0));
    bucket.push(makeBoxGeo(t, bandH, outD, halfW + proudOffset + overhang - t * 0.5, yMid, 0, 4.0));
    bucket.push(makeBoxGeo(t, bandH, outD, -halfW - proudOffset - overhang + t * 0.5, yMid, 0, 4.0));
  };

  addPerimeterBand(buckets.limestone, plinthH * 0.5, plinthH, 0.09);
  addPerimeterBand(buckets.limestone, groundH + 0.08, 0.18, 0.11);
  // Entablature architrave + overhanging cornice shelf
  addPerimeterBand(buckets.limestone, corniceY - 0.24, 0.18, 0.14);
  addPerimeterBand(buckets.limestone, corniceY + 0.06, 0.24, 0.34);

  // Carved dentil blocks beneath cornice overhang along front/back & sides
  const dentilStep = 0.52;
  const nDentX = Math.max(4, Math.floor((width - 0.4) / dentilStep));
  for (let i = 0; i <= nDentX; i++) {
    const dx = -halfW + 0.2 + (i * (width - 0.4)) / nDentX;
    buckets.limestone.push(makeBoxGeo(0.20, 0.15, 0.22, dx, corniceY - 0.09, halfD + proudOffset + 0.18, 2.0));
    buckets.limestone.push(makeBoxGeo(0.20, 0.15, 0.22, dx, corniceY - 0.09, -halfD - proudOffset - 0.18, 2.0));
  }
  const nDentZ = Math.max(4, Math.floor((depth - 0.4) / dentilStep));
  for (let i = 0; i <= nDentZ; i++) {
    const dz = -halfD + 0.2 + (i * (depth - 0.4)) / nDentZ;
    buckets.limestone.push(makeBoxGeo(0.22, 0.15, 0.20, halfW + proudOffset + 0.18, corniceY - 0.09, dz, 2.0));
    buckets.limestone.push(makeBoxGeo(0.22, 0.15, 0.20, -halfW - proudOffset - 0.18, corniceY - 0.09, dz, 2.0));
  }

  // 3. Upper-story carved limestone window bays with keystones & sash mullions
  const upperTopY = corniceY - 0.48;
  const upperSpanY = Math.max(2.2, upperTopY - (groundH + 0.28));
  const upperFloors = Math.max(1, floors - 1);
  const storyH = upperSpanY / upperFloors;
  const winH = Math.min(1.82, Math.max(1.05, storyH * 0.58));
  const winW = Math.min(1.24, Math.max(0.86, baySpacing * 0.39));

  const upperFloorCenters = [];
  const fireEscapeBalconyHeights = [];
  for (let f = 0; f < upperFloors; f++) {
    const fy = groundH + 0.28 + storyH * (f + 0.52);
    upperFloorCenters.push(fy);
    fireEscapeBalconyHeights.push(fy - winH * 0.5 - 0.12);
  }

  const pickWindowGlass = (fIdx, bIdx, faceIdx) => {
    const r = rand();
    if (fIdx === 0 && bIdx === 0 && faceIdx === 0 && storefront === 'cyan') return 'cyan';
    if (r < 0.15) return 'cyan';
    if (r < 0.34) return 'warm';
    if (r > 0.96) return 'magenta';
    return 'dark';
  };

  const populateWallWindows = (face, wallSpan, faceDist, faceIdx) => {
    const nBays = Math.max(1, Math.floor((wallSpan - 1.2) / baySpacing));
    const totalSpan = (nBays - 1) * baySpacing;
    const bayPositions = [];
    for (let b = 0; b < nBays; b++) {
      const u = nBays === 1 ? 0 : -totalSpan * 0.5 + b * baySpacing;
      bayPositions.push(u);
      for (let f = 0; f < upperFloors; f++) {
        const glassKind = pickWindowGlass(f, b, faceIdx);
        addCarvedWindowBay(buckets, face, faceDist, u, upperFloorCenters[f], winW, winH, glassKind, proudOffset);
      }
    }
    return bayPositions;
  };

  const frontBays = populateWallWindows('front', width, halfD, 0);
  if (allSides) {
    populateWallWindows('back', width, halfD, 1);
    if (depth >= 5.2) {
      populateWallWindows('right', depth, halfW, 2);
      populateWallWindows('left', depth, halfW, 3);
    }
  }

  // Helper to build open 4-piece carved limestone portal/vitrine surround (left pier, right pier, lintel, keystone, sill)
  const addOpenLimestoneFrame = (uCenter, yBottom, openW, openH, pierW = 0.22, lintelH = 0.26, hasSill = true) => {
    const yMid = yBottom + openH * 0.5;
    pushFaceBox(buckets.limestone, 'front', 0, halfD, uCenter - openW * 0.5 - pierW * 0.5, yMid, proudOffset + 0.085, pierW, openH + 0.08, 0.16, 3.0);
    pushFaceBox(buckets.limestone, 'front', 0, halfD, uCenter + openW * 0.5 + pierW * 0.5, yMid, proudOffset + 0.085, pierW, openH + 0.08, 0.16, 3.0);
    pushFaceBox(buckets.limestone, 'front', 0, halfD, uCenter, yBottom + openH + lintelH * 0.5, proudOffset + 0.10, openW + pierW * 2 + 0.16, lintelH, 0.19, 3.0);
    pushFaceBox(buckets.limestone, 'front', 0, halfD, uCenter, yBottom + openH + lintelH * 0.65, proudOffset + 0.135, 0.30, lintelH + 0.16, 0.23, 2.0);
    if (hasSill) {
      pushFaceBox(buckets.limestone, 'front', 0, halfD, uCenter, Math.max(0.08, yBottom - 0.08), proudOffset + 0.095, openW + pierW * 2 + 0.14, 0.16, 0.18, 3.0);
    }
  };

  // 4. Ground-floor entrance door + recessed glowing storefront vitrine + optional fabric awning
  const doorW = Math.min(1.52, width * 0.18);
  const doorH = Math.min(2.64, groundH - 0.44);
  const doorX = width >= 9.5 ? -width * 0.05 : 0;

  // Entrance door open carved limestone surround, dark iron/walnut recessed leaf, brass handle & lit transom
  addOpenLimestoneFrame(doorX, 0.06, doorW, doorH, 0.20, 0.24, false);
  pushFaceBox(buckets.iron, 'front', 0, halfD, doorX, (doorH - 0.38) * 0.5 + 0.06, proudOffset + 0.042, doorW, doorH - 0.38, 0.055, 2.0);
  pushFaceBox(buckets.walnut, 'front', 0, halfD, doorX, (doorH - 0.54) * 0.5 + 0.10, proudOffset + 0.056, doorW - 0.16, doorH - 0.56, 0.04, 2.0);
  pushFaceBox(buckets.warmGlass, 'front', 0, halfD, doorX, doorH - 0.14, proudOffset + 0.048, doorW - 0.10, 0.30, 0.035, 1.5);
  pushFaceBox(buckets.brass, 'front', 0, halfD, doorX + doorW * 0.34, 1.06, proudOffset + 0.095, 0.05, 0.20, 0.075, 1.0);

  if (storefront && storefront !== 'none' && width >= 6.4) {
    // Left glowing vitrine shopfront (matching 06_foundry_portrait.jpg left #18b4ff cyan storefront)
    const vitLeftEdge = -halfW + 0.68;
    const vitRightEdge = doorX - doorW * 0.5 - 0.62;
    const vitW = vitRightEdge - vitLeftEdge;
    if (vitW >= 1.5) {
      const vitCenterX = (vitLeftEdge + vitRightEdge) * 0.5;
      const vitBottomY = plinthH * 0.58;
      const vitH = Math.min(2.52, groundH - vitBottomY - 0.46);
      const vitCenterY = vitBottomY + vitH * 0.5;
      const sfBucket =
        storefront === 'warm' || storefront === 'amber'
          ? buckets.warmGlass
          : storefront === 'magenta'
            ? buckets.magentaGlass
            : buckets.cyanGlass;

      addOpenLimestoneFrame(vitCenterX, vitBottomY, vitW, vitH, 0.22, 0.26, true);
      pushFaceBox(sfBucket, 'front', 0, halfD, vitCenterX, vitCenterY, proudOffset + 0.048, vitW, vitH, 0.036, 2.5);

      // Vertical dark wrought-iron shopfront mullions dividing vitrine into tall lit bays
      const vitCols = Math.max(2, Math.round(vitW / 1.48));
      for (let c = 1; c < vitCols; c++) {
        const mx = vitLeftEdge + (vitW * c) / vitCols;
        pushFaceBox(buckets.iron, 'front', 0, halfD, mx, vitCenterY, proudOffset + 0.082, 0.11, vitH + 0.04, 0.09, 2.0);
      }
      pushFaceBox(buckets.iron, 'front', 0, halfD, vitCenterX, vitCenterY + vitH * 0.28, proudOffset + 0.078, vitW, 0.065, 0.08, 2.0);
    }

    // Right shopfront bay + sloped burgundy/slate fabric awning (matching 06_foundry_portrait.jpg right awning)
    const rightLeftEdge = doorX + doorW * 0.5 + 0.62;
    const rightRightEdge = halfW - 0.68;
    const rightW = rightRightEdge - rightLeftEdge;
    if (rightW >= 1.6) {
      const rCenterX = (rightLeftEdge + rightRightEdge) * 0.5;
      const rBottomY = plinthH * 0.58;
      const rVitH = Math.min(2.34, groundH - rBottomY - 0.62);
      const rCenterY = rBottomY + rVitH * 0.5;
      const secBucket = storefront === 'cyan' ? buckets.darkGlass : buckets.cyanGlass;

      addOpenLimestoneFrame(rCenterX, rBottomY, rightW, rVitH, 0.20, 0.24, true);
      pushFaceBox(secBucket, 'front', 0, halfD, rCenterX, rCenterY, proudOffset + 0.046, rightW, rVitH, 0.034, 2.5);
      const rCols = Math.max(2, Math.round(rightW / 1.55));
      for (let rc = 1; rc < rCols; rc++) {
        const rmx = rightLeftEdge + (rightW * rc) / rCols;
        pushFaceBox(buckets.limestone, 'front', 0, halfD, rmx, rCenterY, proudOffset + 0.076, 0.10, rVitH, 0.08, 2.0);
      }

      if (awning) {
        const awnW = rightW + 0.52;
        const awnDepth = 1.52;
        const awnTopY = groundH - 0.18;
        const awnDrop = 0.40;
        const slopeLen = Math.hypot(awnDepth, awnDrop);
        const canopy = new THREE.BoxGeometry(awnW, 0.045, slopeLen);
        canopy.rotateX(Math.atan2(awnDrop, awnDepth));
        canopy.translate(rCenterX, awnTopY - awnDrop * 0.5, halfD + proudOffset + awnDepth * 0.5);
        applyMetreBoxUVs(canopy, 2.0);
        const awnBucket = opts.awningStyle === 'slate' ? buckets.awningSlate : buckets.awningRed;
        awnBucket.push(canopy);
        // Front valance flap + wrought-iron side stays
        awnBucket.push(makeBoxGeo(awnW, 0.22, 0.035, rCenterX, awnTopY - awnDrop - 0.10, halfD + proudOffset + awnDepth, 2.0));
        buckets.iron.push(makeBoxGeo(0.03, 0.03, awnDepth, rCenterX - awnW * 0.47, awnTopY - awnDrop, halfD + proudOffset + awnDepth * 0.5, 2.0));
        buckets.iron.push(makeBoxGeo(0.03, 0.03, awnDepth, rCenterX + awnW * 0.47, awnTopY - awnDrop, halfD + proudOffset + awnDepth * 0.5, 2.0));
      }
    }
  }

  // 5. Black wrought-iron fire escape stacks (left stack over storefront + second right stack on wide blocks >= 15m)
  if (fireEscape && fireEscapeBalconyHeights.length > 0 && frontBays.length >= 1) {
    if (frontBays.length >= 4 && width >= 14.5) {
      const leftStackX = (frontBays[0] + frontBays[1]) * 0.5;
      const leftStackW = Math.min(4.2, Math.abs(frontBays[1] - frontBays[0]) + winW + 0.55);
      addWroughtIronFireEscapeStack(buckets, halfD, leftStackX, leftStackW, fireEscapeBalconyHeights, proudOffset);

      const n = frontBays.length;
      const rightStackX = (frontBays[n - 2] + frontBays[n - 1]) * 0.5;
      const rightStackW = Math.min(4.6, Math.abs(frontBays[n - 1] - frontBays[n - 2]) + winW + 0.65);
      addWroughtIronFireEscapeStack(buckets, halfD, rightStackX, rightStackW, fireEscapeBalconyHeights, proudOffset);
    } else {
      const stackX = frontBays.length >= 2 ? (frontBays[0] + frontBays[1]) * 0.5 : frontBays[0];
      const stackW = frontBays.length >= 2 ? Math.min(4.4, Math.abs(frontBays[1] - frontBays[0]) + winW + 0.55) : Math.min(width - 0.8, 3.0);
      addWroughtIronFireEscapeStack(buckets, halfD, stackX, stackW, fireEscapeBalconyHeights, proudOffset);
    }
  }

  // 6. Optional +4.00m chalked salt flood-datum line & engraved brass benchmark plaque
  if (saltDatum && saltDatumY > 0.3 && saltDatumY < height - 0.4) {
    addPerimeterBand(buckets.salt, saltDatumY, 0.065, 0.06);
    addPerimeterBand(buckets.limestone, saltDatumY - 0.07, 0.035, 0.04);
    const plaqueGeo = new THREE.PlaneGeometry(0.76, 0.28);
    const plaqueMesh = new THREE.Mesh(plaqueGeo, getSaltBenchmarkPlaqueMaterial(saltDatumY));
    plaqueMesh.position.set(doorX + doorW * 0.5 + 0.58, saltDatumY + 0.22, halfD + proudOffset + 0.085);
    group.add(plaqueMesh);
  }

  // Merge buckets into low-draw-call meshes
  const bucketPairs = [
    ['wall', wallMat, true, true],
    ['limestone', mats.limestone, true, true],
    ['iron', mats.wroughtIron, true, true],
    ['darkGlass', mats.darkGlass, false, false],
    ['cyanGlass', mats.cyanGlass, false, false],
    ['warmGlass', mats.warmGlass, false, false],
    ['magentaGlass', mats.magentaGlass, false, false],
    ['walnut', mats.walnut, true, true],
    ['brass', mats.brushedBrass, false, true],
    ['awningRed', mats.awningBurgundy, true, true],
    ['awningSlate', mats.awningSlate, true, true],
    ['salt', mats.saltChalk, false, true],
  ];

  const createdGeometries = [];
  for (const [key, mat, castS, recvS] of bucketPairs) {
    const arr = buckets[key];
    if (!arr || arr.length === 0) continue;
    const mergedGeo = mergeStaticGeometries(arr, true);
    createdGeometries.push(mergedGeo);
    const mesh = new THREE.Mesh(mergedGeo, mat);
    mesh.castShadow = castS;
    mesh.receiveShadow = recvS;
    mesh.name = `foundry-${key}`;
    group.add(mesh);
  }

  group.dispose = () => {
    for (const g of createdGeometries) g.dispose();
  };
  group.userData.foundryBlock = {
    width,
    height,
    depth,
    floors,
    variant,
    saltDatum,
    saltDatumY,
  };

  return group;
}

export function dressBuildingMesh(targetMeshOrGroup, opts = {}) {
  if (!targetMeshOrGroup) return null;

  // Remove prior dressing if called repeatedly on the same object
  if (targetMeshOrGroup.userData && targetMeshOrGroup.userData.foundryTrimGroup) {
    const prev = targetMeshOrGroup.userData.foundryTrimGroup;
    if (prev.parent) prev.parent.remove(prev);
    if (typeof prev.dispose === 'function') prev.dispose();
  }

  const mats = getFoundryMaterialsSync(opts.tint ? { clone: true, tint: opts.tint } : {});
  const variant = opts.kintsugi ? 'kintsugi' : opts.variant || 'brickRed';
  const targetWallMat = mats[variant] || mats.brickRed;

  // Compute local pre-scale bounding box of targetMeshOrGroup without disturbing its world transform
  const sx = Math.abs(targetMeshOrGroup.scale.x) || 1;
  const sy = Math.abs(targetMeshOrGroup.scale.y) || 1;
  const sz = Math.abs(targetMeshOrGroup.scale.z) || 1;

  const localBox = new THREE.Box3();
  let hasBounds = false;

  if (targetMeshOrGroup.isMesh && targetMeshOrGroup.geometry) {
    if (!targetMeshOrGroup.geometry.boundingBox) {
      targetMeshOrGroup.geometry.computeBoundingBox();
    }
    if (targetMeshOrGroup.geometry.boundingBox) {
      localBox.copy(targetMeshOrGroup.geometry.boundingBox);
      hasBounds = true;
    }
  } else {
    targetMeshOrGroup.updateMatrixWorld(true);
    const invRoot = _tmpMat4.copy(targetMeshOrGroup.matrixWorld).invert();
    targetMeshOrGroup.traverse((child) => {
      if (!child.isMesh || !child.geometry || child.userData?.isFoundryTrim) return;
      if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
      if (!child.geometry.boundingBox) return;
      _tmpBox3.copy(child.geometry.boundingBox);
      const relMat = new THREE.Matrix4().multiplyMatrices(invRoot, child.matrixWorld);
      _tmpBox3.applyMatrix4(relMat);
      localBox.union(_tmpBox3);
      hasBounds = true;
    });
  }

  if (!hasBounds) {
    localBox.min.set(-6, 0, -6);
    localBox.max.set(6, 12, 6);
  }

  // Upgrade untextured/flat materials on existing meshes to Foundry masonry with metre-scale UVs
  const upgradeSingleMesh = (mesh) => {
    if (!mesh.isMesh || mesh.userData?.isFoundryTrim) return;
    const curMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const isUntextured = !curMat || (!curMat.map && !curMat.emissiveMap);
    if (isUntextured || opts.forceMaterial) {
      mesh.material = targetWallMat;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (mesh.geometry && opts.rewriteUVs !== false) {
        mesh.geometry = mesh.geometry.clone();
        // Scale UVs by mesh scale so scaled unit-boxes also get metre-accurate courses
        const pos = mesh.geometry.attributes.position;
        const norm = mesh.geometry.attributes.normal;
        let uv = mesh.geometry.attributes.uv;
        if (pos && norm) {
          if (!uv || uv.count !== pos.count) {
            uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
            mesh.geometry.setAttribute('uv', uv);
          }
          const invSpan = 1.0 / 6.0;
          for (let i = 0; i < pos.count; i++) {
            const nx = Math.abs(norm.getX(i));
            const ny = Math.abs(norm.getY(i));
            const px = pos.getX(i) * sx;
            const py = pos.getY(i) * sy;
            const pz = pos.getZ(i) * sz;
            if (nx > 0.55) uv.setXY(i, pz * invSpan, py * invSpan);
            else if (ny > 0.55) uv.setXY(i, px * invSpan, pz * invSpan);
            else uv.setXY(i, px * invSpan, py * invSpan);
          }
          uv.needsUpdate = true;
        }
      }
    }
  };

  if (targetMeshOrGroup.isMesh) {
    upgradeSingleMesh(targetMeshOrGroup);
  } else {
    targetMeshOrGroup.traverse(upgradeSingleMesh);
  }

  // Detect if local Z is world-up (e.g. rotated ExtrudeGeometry with rotation.x = -PI/2)
  _tmpVecA.set(0, 1, 0).applyQuaternion(_tmpQuat.copy(targetMeshOrGroup.quaternion).invert());
  const zIsUp = Math.abs(_tmpVecA.z) > 0.78;

  let width;
  let height;
  let depth;
  if (zIsUp) {
    width = Number(opts.width) || Math.max(3.6, (localBox.max.x - localBox.min.x) * sx);
    depth = Number(opts.depth) || Math.max(3.6, (localBox.max.y - localBox.min.y) * sy);
    height = Number(opts.height) || Math.max(4.2, (localBox.max.z - localBox.min.z) * sz);
  } else {
    width = Number(opts.width) || Math.max(3.6, (localBox.max.x - localBox.min.x) * sx);
    height = Number(opts.height) || Math.max(4.2, (localBox.max.y - localBox.min.y) * sy);
    depth = Number(opts.depth) || Math.max(3.6, (localBox.max.z - localBox.min.z) * sz);
  }

  const trimGroup = buildFoundryBlock({
    ...opts,
    width,
    height,
    depth,
    variant,
    allSides: opts.allSides !== undefined ? opts.allSides : true,
    includeBody: false,
    proudOffset: opts.proudOffset !== undefined ? opts.proudOffset : 0.03,
  });

  trimGroup.traverse((c) => {
    c.userData.isFoundryTrim = true;
  });

  const localCx = (localBox.min.x + localBox.max.x) * 0.5;
  const localCy = (localBox.min.y + localBox.max.y) * 0.5;
  const localCz = (localBox.min.z + localBox.max.z) * 0.5;

  if (zIsUp) {
    const signZ = _tmpVecA.z > 0 ? 1 : -1;
    trimGroup.rotation.x = signZ > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    trimGroup.position.set(localCx, localCy, signZ > 0 ? localBox.min.z : localBox.max.z);
    trimGroup.scale.set(1 / sx, 1 / sz, 1 / sy);
  } else {
    trimGroup.position.set(localCx, localBox.min.y, localCz);
    trimGroup.scale.set(1 / sx, 1 / sy, 1 / sz);
  }

  targetMeshOrGroup.add(trimGroup);
  targetMeshOrGroup.userData.foundryTrimGroup = trimGroup;
  return trimGroup;
}

// ---------------------------------------------------------------------------
// 5. buildBatchWindowAndTrimSystem (6-8 Draw Calls for 50..700 Buildings!)
// ---------------------------------------------------------------------------
let _batchTemplates = null;
function getBatchInstancedTemplates() {
  if (_batchTemplates) return _batchTemplates;

  // Template A: Complete unit carved limestone window surround (1.0m x 1.0m aperture + jambs + sill + corbels + lintel + keystone + sash cross)
  const winParts = [
    // Left & right jambs
    makeBoxGeo(0.16, 1.08, 0.12, -0.57, 0, 0.07, 2.0),
    makeBoxGeo(0.16, 1.08, 0.12, 0.57, 0, 0.07, 2.0),
    // Projecting sill + corbel blocks
    makeBoxGeo(1.38, 0.11, 0.17, 0, -0.56, 0.09, 2.0),
    makeBoxGeo(0.13, 0.08, 0.11, -0.42, -0.64, 0.07, 2.0),
    makeBoxGeo(0.13, 0.08, 0.11, 0.42, -0.64, 0.07, 2.0),
    // Wide lintel + raised center keystone
    makeBoxGeo(1.42, 0.18, 0.15, 0, 0.59, 0.085, 2.0),
    makeBoxGeo(0.24, 0.30, 0.20, 0, 0.65, 0.115, 2.0),
    // Sash muntins (vertical center + upper transom)
    makeBoxGeo(0.045, 1.0, 0.036, 0, 0, 0.056, 2.0),
    makeBoxGeo(1.0, 0.045, 0.038, 0, 0.10, 0.058, 2.0),
  ];
  const windowSurroundGeo = mergeStaticGeometries(winParts, true);

  // Template B: Recessed glass pane (1.0m x 1.0m sitting at z = +0.036m proud of wall)
  const windowGlassGeo = makeBoxGeo(1.02, 1.02, 0.024, 0, 0, 0.036, 1.5);

  // Template C: Hollow 4-sided perimeter cornice / plinth collar (1.0m x 1.0m x 1.0m outer footprint with dentil blocks)
  const t = 0.06;
  const collarParts = [
    makeBoxGeo(1.0, 1.0, t, 0, 0, 0.5 - t * 0.5, 3.0),
    makeBoxGeo(1.0, 1.0, t, 0, 0, -0.5 + t * 0.5, 3.0),
    makeBoxGeo(t, 1.0, 1.0, 0.5 - t * 0.5, 0, 0, 3.0),
    makeBoxGeo(t, 1.0, 1.0, -0.5 + t * 0.5, 0, 0, 3.0),
  ];
  for (let i = -3; i <= 3; i++) {
    const u = i * 0.135;
    collarParts.push(makeBoxGeo(0.045, 0.45, 0.035, u, -0.35, 0.515, 1.0));
    collarParts.push(makeBoxGeo(0.045, 0.45, 0.035, u, -0.35, -0.515, 1.0));
    collarParts.push(makeBoxGeo(0.035, 0.45, 0.045, 0.515, -0.35, u, 1.0));
    collarParts.push(makeBoxGeo(0.035, 0.45, 0.045, -0.515, -0.35, u, 1.0));
  }
  const perimeterCollarGeo = mergeStaticGeometries(collarParts, true);

  // Template D: Wrought-iron balcony + picket railing + diagonal stair flight unit (width 3.2m, rise ~3.1m)
  const feParts = [
    makeBoxGeo(3.2, 0.07, 1.08, 0, 0, 0.56, 2.0),
    makeBoxGeo(3.24, 0.045, 0.045, 0, 0.96, 1.08, 2.0),
    makeBoxGeo(3.24, 0.03, 0.03, 0, 0.48, 1.08, 2.0),
    makeBoxGeo(0.045, 0.045, 1.08, -1.6, 0.96, 0.56, 2.0),
    makeBoxGeo(0.045, 0.045, 1.08, 1.6, 0.96, 0.56, 2.0),
  ];
  for (let p = -4; p <= 4; p++) {
    feParts.push(makeBoxGeo(0.028, 0.96, 0.028, p * 0.38, 0.48, 1.08, 2.0));
  }
  const diag = new THREE.BoxGeometry(3.85, 0.09, 0.38);
  diag.rotateZ(0.84);
  diag.translate(0, 1.48, 0.62);
  applyMetreBoxUVs(diag, 2.0);
  feParts.push(diag);
  const handrail = new THREE.BoxGeometry(3.85, 0.04, 0.04);
  handrail.rotateZ(0.84);
  handrail.translate(0, 2.28, 0.82);
  applyMetreBoxUVs(handrail, 2.0);
  feParts.push(handrail);
  const fireEscapeUnitGeo = mergeStaticGeometries(feParts, true);

  // Template E: Optional unit masonry block body (centered Y in [0..1])
  const unitBodyGeo = makeBoxGeo(1.0, 1.0, 1.0, 0, 0.5, 0, 1.0);

  _batchTemplates = {
    windowSurroundGeo,
    windowGlassGeo,
    perimeterCollarGeo,
    fireEscapeUnitGeo,
    unitBodyGeo,
  };
  return _batchTemplates;
}

export function buildBatchWindowAndTrimSystem(buildingSpecs = [], opts = {}) {
  const group = new THREE.Group();
  group.name = 'foundry-batch-trim-system';

  if (!Array.isArray(buildingSpecs) || buildingSpecs.length === 0) {
    group.dispose = () => {};
    group.userData.drawCalls = 0;
    return group;
  }

  const mats = getFoundryMaterialsSync();
  const tpl = getBatchInstancedTemplates();
  const countSpecs = buildingSpecs.length;
  const defaultBaySpacing = countSpecs > 320 ? 4.0 : countSpecs > 150 ? 3.5 : 3.1;
  const baySpacing = Math.max(2.2, Number(opts.baySpacing) || defaultBaySpacing);
  const allSides = opts.allSides !== false;
  const yIsCenter = Boolean(opts.yIsCenter);
  const includeBodies = Boolean(opts.includeBodies);
  const globalSaltDatum = Boolean(opts.saltDatum);
  const saltDatumY = Number.isFinite(opts.saltDatumY) ? Number(opts.saltDatumY) : 4.0;

  const surroundMatrices = [];
  const collarMatrices = [];
  const darkGlassMatrices = [];
  const cyanGlassMatrices = [];
  const warmGlassMatrices = [];
  const ironMatrices = [];
  const saltMatrices = [];
  const bodyEntries = [];

  const pushMatrix = (arr, px, py, pz, quat, sx, sy, sz) => {
    _tmpPos.set(px, py, pz);
    _tmpScale.set(sx, sy, sz);
    _tmpMat4.compose(_tmpPos, quat, _tmpScale);
    arr.push(_tmpMat4.clone());
  };

  for (let i = 0; i < countSpecs; i++) {
    const s = buildingSpecs[i];
    if (!s) continue;
    const width = Math.max(2.6, Number(s.width ?? s.w) || 12);
    const height = Math.max(3.2, Number(s.height ?? s.h) || 12);
    const depth = Math.max(2.6, Number(s.depth ?? s.d) || 12);
    const cx = Number(s.x) || 0;
    const rawY = Number(s.y) || 0;
    const cz = Number(s.z) || 0;
    const baseY = yIsCenter ? rawY - height * 0.5 : rawY;
    const rotY = Number(s.rotY ?? s.rotationY ?? s.ry) || 0;
    const storefront = s.storefront !== undefined ? s.storefront : i % 3 === 0 ? 'cyan' : i % 3 === 1 ? 'warm' : 'cyan';
    const hasFireEscape = s.fireEscape !== undefined ? Boolean(s.fireEscape) : height >= 8.5 && i % 2 === 0;
    const hasSalt = s.saltDatum !== undefined ? Boolean(s.saltDatum) : globalSaltDatum;

    const bQuat = new THREE.Quaternion().setFromAxisAngle(_upAxis, rotY);
    const rand = seededRand((i + 1) * 131 + Math.round(Math.abs(cx * 7 + cz * 11)));

    if (includeBodies) {
      const vKey = s.variant || (i % 5 === 0 ? 'limestone' : i % 4 === 0 ? 'brickAmber' : i % 7 === 0 ? 'cantera' : 'brickRed');
      bodyEntries.push({ cx, baseY, cz, width, height, depth, quat: bQuat, variant: vKey });
    }

    // 1. Roof dentil cornice collar + base limestone water-table plinth collar
    const corniceH = Math.min(0.42, height * 0.06);
    pushMatrix(collarMatrices, cx, baseY + height - corniceH * 0.45, cz, bQuat, width + 0.42, corniceH, depth + 0.42);
    pushMatrix(collarMatrices, cx, baseY + 0.28, cz, bQuat, width + 0.22, 0.56, depth + 0.22);

    if (hasSalt && baseY < saltDatumY - 0.3 && baseY + height > saltDatumY + 0.5) {
      pushMatrix(saltMatrices, cx, saltDatumY, cz, bQuat, width + 0.16, 0.08, depth + 0.16);
    }

    const floors = Math.max(1, Math.floor((height - 0.8) / 3.25));
    const groundH = Math.min(3.6, height * 0.34);
    const upperFloors = Math.max(1, floors - 1);
    const upperSpan = Math.max(1.8, height - 0.65 - groundH);
    const storyH = upperSpan / upperFloors;
    const winW = Math.min(1.18, baySpacing * 0.38);
    const winH = Math.min(1.68, storyH * 0.56);

    // Helper to place local wall attachments transformed into world space
    const placeOnWall = (arr, localX, localY, localZ, faceYaw, sx, sy, sz) => {
      _tmpVecA.set(localX, 0, localZ).applyQuaternion(bQuat);
      _tmpQuatB.setFromAxisAngle(_upAxis, rotY + faceYaw);
      pushMatrix(arr, cx + _tmpVecA.x, baseY + localY, cz + _tmpVecA.z, _tmpQuatB, sx, sy, sz);
    };

    // Ground-floor glowing storefront vitrine on front (+Z) face
    if (storefront && storefront !== 'none' && width >= 4.2 && height >= 4.8) {
      const sfW = Math.min(width * 0.56, 5.2);
      const sfH = Math.min(2.35, groundH - 0.55);
      const sfY = 0.42 + sfH * 0.5;
      const sfArr = storefront === 'warm' || storefront === 'amber' ? warmGlassMatrices : cyanGlassMatrices;
      placeOnWall(surroundMatrices, -width * 0.12, sfY, depth * 0.5, 0, sfW * 0.92, sfH * 0.92, 1.0);
      placeOnWall(sfArr, -width * 0.12, sfY, depth * 0.5, 0, sfW, sfH, 1.0);
    }

    // Upper-story window bays on front (+Z) and optional back/left/right faces
    const wallFaces = [
      { span: width, dist: depth * 0.5, yaw: 0, dirX: 1, dirZ: 0, normX: 0, normZ: 1 },
    ];
    if (allSides) {
      wallFaces.push({ span: width, dist: depth * 0.5, yaw: Math.PI, dirX: -1, dirZ: 0, normX: 0, normZ: -1 });
      if (depth >= 4.2) {
        wallFaces.push({ span: depth, dist: width * 0.5, yaw: Math.PI * 0.5, dirX: 0, dirZ: -1, normX: 1, normZ: 0 });
        wallFaces.push({ span: depth, dist: width * 0.5, yaw: -Math.PI * 0.5, dirX: 0, dirZ: 1, normX: -1, normZ: 0 });
      }
    }

    for (let wf = 0; wf < wallFaces.length; wf++) {
      const face = wallFaces[wf];
      const nBays = Math.max(1, Math.floor((face.span - 0.9) / baySpacing));
      const spanBays = (nBays - 1) * baySpacing;
      for (let b = 0; b < nBays; b++) {
        const u = nBays === 1 ? 0 : -spanBays * 0.5 + b * baySpacing;
        const lx = face.normX * face.dist + face.dirX * u;
        const lz = face.normZ * face.dist + face.dirZ * u;
        for (let f = 0; f < upperFloors; f++) {
          const wy = groundH + storyH * (f + 0.5);
          placeOnWall(surroundMatrices, lx, wy, lz, face.yaw, winW, winH, 1.0);
          const r = rand();
          const gArr = r < 0.17 ? cyanGlassMatrices : r < 0.36 ? warmGlassMatrices : darkGlassMatrices;
          placeOnWall(gArr, lx, wy, lz, face.yaw, winW, winH, 1.0);
        }
      }
    }

    // Wrought-iron balcony / fire-escape units on front (+Z) face
    if (hasFireEscape && upperFloors >= 1 && width >= 4.4) {
      const maxUnits = Math.min(upperFloors, 4);
      const feX = width >= 8 ? width * 0.18 : 0;
      const feScaleX = Math.min(1.0, (width - 0.8) / 3.2);
      for (let f = 0; f < maxUnits; f++) {
        const fy = groundH + storyH * f + 0.15;
        placeOnWall(ironMatrices, feX, fy, depth * 0.5, 0, feScaleX, Math.min(1.05, storyH / 3.1), 1.0);
      }
    }
  }

  const instancedMeshes = [];
  const buildBatchMesh = (geo, mat, matrices, castShadow, receiveShadow, name) => {
    if (!matrices || matrices.length === 0) return null;
    const im = new THREE.InstancedMesh(geo, mat, matrices.length);
    im.name = name;
    im.castShadow = castShadow;
    im.receiveShadow = receiveShadow;
    for (let k = 0; k < matrices.length; k++) {
      im.setMatrixAt(k, matrices[k]);
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
    instancedMeshes.push(im);
    return im;
  };

  if (includeBodies && bodyEntries.length > 0) {
    const bodyIm = new THREE.InstancedMesh(tpl.unitBodyGeo, mats.brickRed, bodyEntries.length);
    bodyIm.name = 'foundry-batch-bodies';
    bodyIm.castShadow = true;
    bodyIm.receiveShadow = true;
    const cTmp = new THREE.Color();
    for (let k = 0; k < bodyEntries.length; k++) {
      const b = bodyEntries[k];
      _tmpPos.set(b.cx, b.baseY, b.cz);
      _tmpScale.set(b.width, b.height, b.depth);
      _tmpMat4.compose(_tmpPos, b.quat, _tmpScale);
      bodyIm.setMatrixAt(k, _tmpMat4);
      if (b.variant === 'limestone') cTmp.setHex(0xf2ece0);
      else if (b.variant === 'cantera') cTmp.setHex(0xdfc8a8);
      else if (b.variant === 'brickAmber') cTmp.setHex(0xe8a878);
      else if (b.variant === 'slate') cTmp.setHex(0x647892);
      else cTmp.setHex(0xd88c82);
      bodyIm.setColorAt(k, cTmp);
    }
    bodyIm.instanceMatrix.needsUpdate = true;
    if (bodyIm.instanceColor) bodyIm.instanceColor.needsUpdate = true;
    bodyIm.computeBoundingSphere();
    group.add(bodyIm);
    instancedMeshes.push(bodyIm);
  }

  buildBatchMesh(tpl.windowSurroundGeo, mats.limestone, surroundMatrices, false, true, 'foundry-batch-surrounds');
  buildBatchMesh(tpl.perimeterCollarGeo, mats.limestone, collarMatrices, true, true, 'foundry-batch-cornices');
  buildBatchMesh(tpl.windowGlassGeo, mats.darkGlass, darkGlassMatrices, false, false, 'foundry-batch-darkGlass');
  buildBatchMesh(tpl.windowGlassGeo, mats.cyanGlass, cyanGlassMatrices, false, false, 'foundry-batch-cyanGlass');
  buildBatchMesh(tpl.windowGlassGeo, mats.warmGlass, warmGlassMatrices, false, false, 'foundry-batch-warmGlass');
  buildBatchMesh(tpl.fireEscapeUnitGeo, mats.wroughtIron, ironMatrices, true, true, 'foundry-batch-fireEscapes');
  buildBatchMesh(tpl.perimeterCollarGeo, mats.saltChalk, saltMatrices, false, false, 'foundry-batch-saltDatum');

  group.userData.drawCalls = instancedMeshes.length;
  group.userData.instanceCounts = {
    surrounds: surroundMatrices.length,
    cornices: collarMatrices.length,
    darkGlass: darkGlassMatrices.length,
    cyanGlass: cyanGlassMatrices.length,
    warmGlass: warmGlassMatrices.length,
    fireEscapes: ironMatrices.length,
  };

  group.dispose = () => {
    for (const im of instancedMeshes) {
      im.dispose();
    }
  };

  return group;
}

// ---------------------------------------------------------------------------
// 6. createWetPuddleMaterial (512x512 Wet-Only Puddle Roughness + Bump Maps)
// ---------------------------------------------------------------------------
const _puddleCache = new Map();

export function createWetPuddleMaterial(opts = {}) {
  const repeatX = Math.max(1, Number(opts.repeatX) || 12);
  const repeatY = Math.max(1, Number(opts.repeatY) || 12);
  const baseColorObj = new THREE.Color(opts.baseColor !== undefined ? opts.baseColor : 0x111722);
  const dryRoughness = THREE.MathUtils.clamp(opts.dryRoughness !== undefined ? Number(opts.dryRoughness) : 0.88, 0.2, 1.0);
  const puddleRoughness = THREE.MathUtils.clamp(opts.puddleRoughness !== undefined ? Number(opts.puddleRoughness) : 0.05, 0.01, 0.35);
  const cobble = opts.cobble !== false;
  const kintsugiVeins = Boolean(opts.kintsugiVeins);
  const seed = Number(opts.seed) || 7;

  const cacheKey = [
    repeatX,
    repeatY,
    baseColorObj.getHexString(),
    dryRoughness.toFixed(3),
    puddleRoughness.toFixed(3),
    cobble ? 1 : 0,
    kintsugiVeins ? 1 : 0,
    seed,
  ].join('|');

  if (_puddleCache.has(cacheKey)) {
    return _puddleCache.get(cacheKey);
  }

  const size = 512;
  const colCanvas = createCanvas2D(size, size);
  if (!colCanvas) {
    const fallback = new THREE.MeshStandardMaterial({
      color: baseColorObj,
      roughness: (dryRoughness + puddleRoughness) * 0.5,
      metalness: 0.22,
    });
    _puddleCache.set(cacheKey, fallback);
    return fallback;
  }

  const rghCanvas = createCanvas2D(size, size);
  const bmpCanvas = createCanvas2D(size, size);
  const emiCanvas = kintsugiVeins ? createCanvas2D(size, size) : null;

  const colCtx = colCanvas.getContext('2d');
  const rghCtx = rghCanvas.getContext('2d');
  const bmpCtx = bmpCanvas.getContext('2d');
  const emiCtx = emiCanvas ? emiCanvas.getContext('2d') : null;

  const baseR = Math.round(baseColorObj.r * 255);
  const baseG = Math.round(baseColorObj.g * 255);
  const baseB = Math.round(baseColorObj.b * 255);
  const dryByte = Math.round(dryRoughness * 255);
  const wetByte = Math.round(puddleRoughness * 255);

  colCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  colCtx.fillRect(0, 0, size, size);
  rghCtx.fillStyle = `rgb(${dryByte},${dryByte},${dryByte})`;
  rghCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = 'rgb(96,96,96)';
  bmpCtx.fillRect(0, 0, size, size);

  const rand = seededRand(seed * 53);

  if (cobble) {
    // Coursed granite/basalt street cobblestones
    const rows = 16;
    const cols = 12;
    const ch = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const stag = (r % 2) * 0.5;
      for (let c = -1; c <= cols; c++) {
        const hv = hash2D((c + cols) % cols, r, seed);
        const x0 = (c + stag) * cw + 2;
        const y0 = r * ch + 2;
        const sw = cw - 4;
        const sh = ch - 4;
        const shade = 0.82 + hv * 0.42;
        const sr = Math.min(255, Math.round((baseR + 12) * shade));
        const sg = Math.min(255, Math.round((baseG + 14) * shade));
        const sb = Math.min(255, Math.round((baseB + 18) * shade));
        colCtx.fillStyle = `rgb(${sr},${sg},${sb})`;
        colCtx.fillRect(x0, y0, sw, sh);

        const bv = Math.round(165 + hv * 65);
        bmpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bmpCtx.fillRect(x0 + 1, y0 + 1, sw - 2, sh - 2);

        const stoneRgh = Math.max(0, Math.min(255, Math.round(dryByte - 12 + hv * 22)));
        rghCtx.fillStyle = `rgb(${stoneRgh},${stoneRgh},${stoneRgh})`;
        rghCtx.fillRect(x0, y0, sw, sh);
      }
    }
  } else {
    // Fine weathered wet street asphalt aggregate
    for (let i = 0; i < 6500; i++) {
      const ax = Math.floor(rand() * size);
      const ay = Math.floor(rand() * size);
      const delta = Math.round((rand() - 0.45) * 24);
      const ar = Math.max(4, Math.min(255, baseR + delta));
      const ag = Math.max(4, Math.min(255, baseG + delta + 2));
      const ab = Math.max(6, Math.min(255, baseB + delta + 5));
      colCtx.fillStyle = `rgb(${ar},${ag},${ab})`;
      colCtx.fillRect(ax, ay, 2, 2);
      const bv = 115 + Math.round(rand() * 34);
      bmpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bmpCtx.fillRect(ax, ay, 2, 2);
    }
  }

  if (kintsugiVeins) {
    paintKintsugiOverlay(colCtx, bmpCtx, rghCtx, null, emiCtx, size, seed + 101, false);
  }

  // Carve organic seamless rain puddles: darken wet stone albedo slightly, drop roughness to mirror-smooth,
  // and flatten bumpMap inside standing water so cyan/sodium/magenta reflections elongate cleanly!
  const puddleCount = 19;
  for (let p = 0; p < puddleCount; p++) {
    const px = rand() * size;
    const py = rand() * size;
    const rx = 34 + rand() * 58;
    const ry = 24 + rand() * 46;
    const rot = rand() * Math.PI;

    const paintPuddlePass = (ctx, innerColor, midColor, outerColor) => {
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          ctx.save();
          ctx.translate(px + ox, py + oy);
          ctx.rotate(rot);
          ctx.scale(1, ry / rx);
          const grd = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
          grd.addColorStop(0, innerColor);
          grd.addColorStop(0.68, midColor);
          grd.addColorStop(1, outerColor);
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    };

    paintPuddlePass(
      rghCtx,
      `rgba(${wetByte},${wetByte},${wetByte},0.98)`,
      `rgba(${wetByte + 18},${wetByte + 18},${wetByte + 18},0.78)`,
      `rgba(${dryByte},${dryByte},${dryByte},0)`
    );
    paintPuddlePass(
      bmpCtx,
      'rgba(128,128,128,0.96)',
      'rgba(128,128,128,0.68)',
      'rgba(128,128,128,0)'
    );
    paintPuddlePass(
      colCtx,
      'rgba(6, 12, 20, 0.42)',
      'rgba(8, 14, 24, 0.24)',
      'rgba(8, 14, 24, 0)'
    );
  }

  const makeRepeatTex = (canvas, isSRGB) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 8;
    if (isSRGB) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const map = makeRepeatTex(colCanvas, true);
  const roughnessMap = makeRepeatTex(rghCanvas, false);
  const bumpMap = makeRepeatTex(bmpCanvas, false);
  const emissiveMap = emiCanvas ? makeRepeatTex(emiCanvas, true) : null;

  const mat = new THREE.MeshStandardMaterial({
    name: kintsugiVeins ? 'foundry-wet-kintsugi' : 'foundry-wet-puddle',
    color: 0xffffff,
    map,
    roughnessMap,
    roughness: 1.0,
    bumpMap,
    bumpScale: cobble ? 0.022 : 0.010,
    metalness: kintsugiVeins ? 0.34 : 0.22,
    emissiveMap,
    emissive: kintsugiVeins ? 0xffcb63 : 0x000000,
    emissiveIntensity: kintsugiVeins ? 0.36 : 0.0,
  });

  _puddleCache.set(cacheKey, mat);
  return mat;
}

// ---------------------------------------------------------------------------
// 7. buildFoundryProp (Finely Modeled Walnut, Wrought-Iron & Brushed-Brass Props)
// ---------------------------------------------------------------------------
export function buildFoundryProp(kind = 'tripod', opts = {}) {
  const mats = getFoundryMaterialsSync();
  const group = new THREE.Group();
  const normKind = String(kind || 'tripod').trim();
  group.name = `foundry-prop-${normKind}`;

  if (normKind === 'tripod') {
    // 8x10 Walnut & Brushed-Brass Field Camera on Splayed Tripod Legs (y = 0 grounded)
    const bellowsMat = mats.slate;
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.25;
      const legPivot = new THREE.Group();
      legPivot.position.set(0, 1.28, 0);
      legPivot.rotation.y = ang;
      legPivot.rotation.z = 0.27;
      const upperLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 1.34, 10), mats.walnut);
      upperLeg.position.y = -0.66;
      upperLeg.castShadow = true;
      const brassFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.008, 0.22, 10), mats.brushedBrass);
      brassFoot.position.y = -1.24;
      const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10), mats.brushedBrass);
      clamp.position.y = -0.68;
      legPivot.add(upperLeg, brassFoot, clamp);
      group.add(legPivot);
    }

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.075, 16), mats.brushedBrass);
    crown.position.y = 1.29;
    crown.castShadow = true;
    const bedRail = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.035, 0.42), mats.walnut);
    bedRail.position.set(0, 1.345, 0.04);
    const rearStandard = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.27, 0.075), mats.walnut);
    rearStandard.position.set(0, 1.49, -0.10);
    rearStandard.castShadow = true;
    const groundGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.20), mats.cyanGlass);
    groundGlass.position.set(0, 1.49, -0.142);
    groundGlass.rotation.y = Math.PI;
    const bellows = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.21, 0.22), bellowsMat);
    bellows.position.set(0, 1.48, 0.045);
    bellows.castShadow = true;
    const frontStandard = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.24, 0.048), mats.brushedBrass);
    frontStandard.position.set(0, 1.48, 0.175);
    const lensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.078, 0.125, 18), mats.brushedBrass);
    lensBarrel.rotation.x = Math.PI * 0.5;
    lensBarrel.position.set(0, 1.48, 0.245);
    const lensOptic = new THREE.Mesh(new THREE.CircleGeometry(0.060, 18), mats.cyanGlass);
    lensOptic.position.set(0, 1.48, 0.309);
    const panArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), mats.brushedBrass);
    panArm.position.set(-0.18, 1.26, -0.18);
    panArm.rotation.set(-0.55, 0, 0.62);
    const panKnob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), mats.cyanGlass);
    panKnob.position.set(-0.28, 1.15, -0.27);
    group.add(crown, bedRail, rearStandard, groundGlass, bellows, frontStandard, lensBarrel, lensOptic, panArm, panKnob);
  } else if (normKind === 'maquetteTable') {
    // Architectural Walnut & Brass Maquette Table with 6 Miniature Brick/Cyan Blocks & Gooseneck Lamp
    const topSlab = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.07, 1.48), mats.walnut);
    topSlab.position.y = 0.835;
    topSlab.castShadow = true;
    topSlab.receiveShadow = true;
    const slateBed = new THREE.Mesh(new THREE.BoxGeometry(2.40, 0.022, 1.32), mats.slate);
    slateBed.position.y = 0.876;
    slateBed.receiveShadow = true;
    const frontRail = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.035, 0.03), mats.brushedBrass);
    frontRail.position.set(0, 0.87, -0.745);
    const backRail = frontRail.clone();
    backRail.position.z = 0.745;
    group.add(topSlab, slateBed, frontRail, backRail);

    for (const [lx, lz] of [
      [-1.15, -0.62],
      [1.15, -0.62],
      [-1.15, 0.62],
      [1.15, 0.62],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.82, 10), mats.walnut);
      leg.position.set(lx, 0.41, lz);
      leg.castShadow = true;
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.09, 10), mats.brushedBrass);
      foot.position.set(lx, 0.045, lz);
      group.add(leg, foot);
    }
    const stretcher = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.30, 8), mats.brushedBrass);
    stretcher.rotation.z = Math.PI * 0.5;
    stretcher.position.set(0, 0.24, 0);
    group.add(stretcher);

    // 6 Co-evolving miniature architectural maquettes on tabletop
    for (let idx = 0; idx < 6; idx++) {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const mx = (col - 1) * 0.74;
      const mz = (row - 0.5) * 0.54;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.028, 0.38), idx === 5 ? mats.brushedBrass : mats.wroughtIron);
      plinth.position.set(mx, 0.90, mz);
      const mh = 0.22 + (idx % 3) * 0.065;
      const bodyMat = idx % 2 === 0 ? mats.brickRed : idx === 3 ? mats.kintsugi : mats.limestone;
      const mBody = new THREE.Mesh(makeBoxGeo(0.46, mh, 0.30, 0, 0, 0, 0.6), bodyMat);
      mBody.position.set(mx, 0.914 + mh * 0.5, mz);
      mBody.castShadow = true;
      const mCornice = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.024, 0.33), mats.limestone);
      mCornice.position.set(mx, 0.914 + mh + 0.012, mz);
      const mWell = new THREE.Mesh(new THREE.BoxGeometry(0.12, mh + 0.03, 0.10), idx === 4 ? mats.warmGlass : mats.cyanGlass);
      mWell.position.set(mx + (idx % 2 === 0 ? -0.05 : 0.05), 0.914 + mh * 0.52, mz);
      group.add(plinth, mBody, mCornice, mWell);
    }

    // Calvino mutate brass handwheel + gooseneck architect's lamp
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 10, 20), mats.brushedBrass);
    wheelRim.position.set(0.92, 0.83, -0.79);
    const spokeA = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.016, 0.016), mats.brushedBrass);
    spokeA.position.copy(wheelRim.position);
    const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.20, 0.016), mats.brushedBrass);
    spokeB.position.copy(wheelRim.position);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.62, 10), mats.brushedBrass);
    lampStem.position.set(-1.16, 1.18, 0.56);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.16, 14, 1, true), mats.brushedBrass);
    lampShade.position.set(-1.00, 1.46, 0.42);
    lampShade.rotation.z = -0.45;
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mats.warmGlass);
    lampBulb.position.set(-0.98, 1.42, 0.42);
    group.add(wheelRim, spokeA, spokeB, lampStem, lampShade, lampBulb);

    if (opts.light) {
      const pt = new THREE.PointLight(0xffcf8c, 5.2, 5.2, 1.6);
      pt.position.set(-0.94, 1.38, 0.38);
      group.add(pt);
    }
  } else if (normKind === 'cyanPrism') {
    // Curb-side Optical Inverse-Tomology Cyan Crystal Prism on Turned Brushed-Brass Stand
    const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.08, 18), mats.brushedBrass);
    baseFoot.position.y = 0.04;
    baseFoot.castShadow = true;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.96, 14), mats.brushedBrass);
    column.position.y = 0.52;
    column.castShadow = true;
    const gimbalRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.018, 10, 28), mats.brushedBrass);
    gimbalRing.position.y = 1.22;

    const crystalHolder = new THREE.Group();
    crystalHolder.position.y = 1.22;
    crystalHolder.rotation.z = 0.22;
    const prismGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.44, 3);
    const prismMat = new THREE.MeshStandardMaterial({
      color: 0x9cebff,
      emissive: 0x18b4ff,
      emissiveIntensity: 0.72,
      roughness: 0.06,
      metalness: 0.18,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
    });
    const prismShell = new THREE.Mesh(prismGeo, prismMat);
    const innerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.36, 3), mats.cyanGlass);
    const edgeWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(prismGeo),
      new THREE.LineBasicMaterial({ color: 0xe8fbff })
    );
    crystalHolder.add(prismShell, innerCore, edgeWire);
    group.add(baseFoot, column, gimbalRing, crystalHolder);
    group.userData.crystalHolder = crystalHolder;

    if (opts.light) {
      const pt = new THREE.PointLight(0x18b4ff, 4.5, 5.8, 1.6);
      pt.position.set(0, 1.24, 0);
      group.add(pt);
    }
  } else if (normKind === 'projector35mm') {
    // 35mm Dual-Reel Brushed-Brass & Wrought-Iron Cinema Projector on Heavy Pedestal
    const pedBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.10, 0.82), mats.wroughtIron);
    pedBase.position.y = 0.05;
    pedBase.castShadow = true;
    const pedCol = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.04, 0.42), mats.wroughtIron);
    pedCol.position.y = 0.62;
    pedCol.castShadow = true;
    const walnutTable = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.74), mats.walnut);
    walnutTable.position.y = 1.16;

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.19, 0);
    headGroup.rotation.x = Number(opts.tilt) || 0;

    const lamphouse = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.44), mats.wroughtIron);
    lamphouse.position.set(0, 0.22, -0.12);
    lamphouse.castShadow = true;
    const gateBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.30, 0.22), mats.brushedBrass);
    gateBlock.position.set(0, 0.21, 0.18);
    const lensPrimary = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.18, 16), mats.brushedBrass);
    lensPrimary.rotation.x = Math.PI * 0.5;
    lensPrimary.position.set(0, 0.23, 0.35);
    const lensAperture = new THREE.Mesh(new THREE.CircleGeometry(0.052, 16), mats.cyanGlass);
    lensAperture.position.set(0, 0.23, 0.442);

    // Upper feed & lower take-up 35mm spoked brass reels
    const makeReel = (ry, rz) => {
      const rGroup = new THREE.Group();
      rGroup.position.set(0, ry, rz);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.06), mats.wroughtIron);
      arm.position.set(0, -0.10, 0);
      const flangeL = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.014, 24), mats.brushedBrass);
      flangeL.rotation.z = Math.PI * 0.5;
      flangeL.position.x = -0.028;
      const flangeR = flangeL.clone();
      flangeR.position.x = 0.028;
      const filmPack = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.038, 20), mats.slate);
      filmPack.rotation.z = Math.PI * 0.5;
      rGroup.add(arm, flangeL, flangeR, filmPack);
      return rGroup;
    };
    const upperReel = makeReel(0.62, -0.04);
    const lowerReel = makeReel(0.06, 0.32);
    headGroup.add(lamphouse, gateBlock, lensPrimary, lensAperture, upperReel, lowerReel);

    if (opts.beam !== false) {
      const beamLen = Number(opts.beamLength) || 3.4;
      const beamGeo = new THREE.ConeGeometry(0.75, beamLen, 18, 1, true);
      beamGeo.rotateX(-Math.PI * 0.5);
      beamGeo.translate(0, 0.23, 0.45 + beamLen * 0.5);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x7ce4ff,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      headGroup.add(new THREE.Mesh(beamGeo, beamMat));
    }

    group.add(pedBase, pedCol, walnutTable, headGroup);
    group.userData.reels = [upperReel, lowerReel];
  } else if (normKind === 'reelRack') {
    // 17-Ouxpo Walnut & Brushed-Brass 35mm Film Archive Reel Rack
    const rackW = 2.08;
    const rackH = 1.92;
    const rackD = 0.52;
    for (const sx of [-rackW * 0.5 + 0.04, rackW * 0.5 - 0.04]) {
      const postF = new THREE.Mesh(new THREE.BoxGeometry(0.07, rackH, 0.07), mats.walnut);
      postF.position.set(sx, rackH * 0.5, rackD * 0.42);
      postF.castShadow = true;
      const postB = postF.clone();
      postB.position.z = -rackD * 0.42;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, rackD), mats.brushedBrass);
      foot.position.set(sx, 0.03, 0);
      group.add(postF, postB, foot);
    }
    const crownHeader = new THREE.Mesh(new THREE.BoxGeometry(rackW + 0.08, 0.12, rackD + 0.06), mats.walnut);
    crownHeader.position.set(0, rackH + 0.04, 0);
    const brassStrip = new THREE.Mesh(new THREE.BoxGeometry(rackW - 0.12, 0.045, 0.02), mats.brushedBrass);
    brassStrip.position.set(0, rackH + 0.04, rackD * 0.5 + 0.025);
    group.add(crownHeader, brassStrip);

    const shelfHeights = [0.36, 0.90, 1.44];
    const counts = [6, 6, 5]; // 6 + 6 + 5 = 17 Ouxpo film canisters!
    let reelIdx = 0;
    for (let s = 0; s < 3; s++) {
      const sy = shelfHeights[s];
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(rackW - 0.08, 0.04, rackD - 0.04), mats.walnut);
      shelf.position.set(0, sy, 0);
      const rodF = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, rackW - 0.1, 8), mats.brushedBrass);
      rodF.rotation.z = Math.PI * 0.5;
      rodF.position.set(0, sy + 0.12, 0.12);
      const rodB = rodF.clone();
      rodB.position.z = -0.12;
      group.add(shelf, rodF, rodB);

      const n = counts[s];
      for (let k = 0; k < n; k++) {
        const rx = -0.78 + (k * 1.56) / Math.max(1, n - 1);
        const canMat = reelIdx % 4 === 0 ? mats.brushedBrass : reelIdx % 5 === 0 ? mats.cyanGlass : mats.wroughtIron;
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.055, 20), canMat);
        can.rotation.z = Math.PI * 0.5;
        can.position.set(rx, sy + 0.21, 0);
        can.castShadow = true;
        const labelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.062, 12), reelIdx % 2 === 0 ? mats.cyanGlass : mats.warmGlass);
        labelHub.rotation.z = Math.PI * 0.5;
        labelHub.position.copy(can.position);
        group.add(can, labelHub);
        reelIdx++;
      }
    }
  } else if (normKind === 'canalBridge') {
    // Venetian / Atlantean Arched Brick, Carved-Limestone & Wrought-Iron Canal Bridge
    const span = Math.max(6.0, Number(opts.span) || 14.0);
    const bridgeW = Math.max(2.6, Number(opts.width) || 4.6);
    const archRise = Math.max(1.2, Number(opts.archRise) || 2.3);
    const deckThick = 0.36;
    const halfS = span * 0.5;
    const halfBW = bridgeW * 0.5;

    const brickParts = [];
    const stoneParts = [];
    const ironParts = [];
    const wetDeckMat = createWetPuddleMaterial({ repeatX: 6, repeatY: 2, cobble: true, seed: 19 });
    const deckParts = [];

    const segs = 14;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const tm = (t0 + t1) * 0.5;
      const x0 = -halfS + span * t0;
      const x1 = -halfS + span * t1;
      const segW = x1 - x0;
      const xm = (x0 + x1) * 0.5;

      // Parabolic deck arch profile + circular under-arch intrados
      const deckY = Math.sin(tm * Math.PI) * (archRise * 0.58) + 0.45;
      const archBottomY = Math.abs(tm - 0.5) < 0.36
        ? Math.cos(((tm - 0.5) / 0.36) * Math.PI * 0.5) * (archRise * 0.82)
        : -0.6;
      const spandrelH = Math.max(0.32, deckY - archBottomY);
      const slopeAng = Math.atan2(
        Math.sin(t1 * Math.PI) * (archRise * 0.58) - Math.sin(t0 * Math.PI) * (archRise * 0.58),
        segW
      );

      // Brick spandrel core + carved limestone voussoir arch trim on both sides
      brickParts.push(makeBoxGeo(segW + 0.04, spandrelH, bridgeW - 0.16, xm, archBottomY + spandrelH * 0.5, 0, 5.0));
      if (Math.abs(tm - 0.5) < 0.38) {
        stoneParts.push(makeBoxGeo(segW + 0.06, 0.28, bridgeW + 0.10, xm, archBottomY + 0.14, 0, 3.0));
      }

      // Stepped/sloped wet cobblestone deck & side limestone stringcourse
      const dSlab = makeBoxGeo(segW + 0.06, deckThick, bridgeW, 0, 0, 0, 3.0);
      dSlab.rotateZ(slopeAng);
      dSlab.translate(xm, deckY + deckThick * 0.4, 0);
      deckParts.push(dSlab);

      const trimF = makeBoxGeo(segW + 0.06, 0.18, 0.18, 0, 0, 0, 3.0);
      trimF.rotateZ(slopeAng);
      trimF.translate(xm, deckY + deckThick * 0.7, halfBW + 0.04);
      stoneParts.push(trimF);
      const trimB = trimF.clone();
      trimB.translate(0, 0, -(bridgeW + 0.08));
      stoneParts.push(trimB);

      // Wrought-iron bridge balustrade railings along both sides
      for (const sz of [-halfBW + 0.10, halfBW - 0.10]) {
        const rail = makeBoxGeo(segW + 0.05, 0.05, 0.05, 0, 0, 0, 2.0);
        rail.rotateZ(slopeAng);
        rail.translate(xm, deckY + deckThick + 0.92, sz);
        ironParts.push(rail);
        ironParts.push(makeBoxGeo(0.032, 0.94, 0.032, xm, deckY + deckThick + 0.46, sz, 2.0));
      }
    }

    // Central carved limestone bridge keystone + 4 corner stone piers & brass/cyan lanterns
    const crownY = archRise * 0.58 + 0.45 + deckThick;
    stoneParts.push(makeBoxGeo(0.46, 0.62, bridgeW + 0.24, 0, archRise * 0.82 + 0.16, 0, 2.0));

    for (const px of [-halfS + 0.28, 0, halfS - 0.28]) {
      const pyBase = px === 0 ? crownY : 0.45 + deckThick;
      for (const pz of [-halfBW + 0.12, halfBW - 0.12]) {
        stoneParts.push(makeBoxGeo(0.42, 1.12, 0.42, px, pyBase + 0.45, pz, 2.0));
        if (px !== 0 || opts.centerLanterns !== false) {
          const lCol = px === 0 ? mats.cyanGlass : mats.warmGlass;
          const globe = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), lCol);
          globe.position.set(px, pyBase + 1.24, pz);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.14, 8), mats.brushedBrass);
          cap.position.set(px, pyBase + 1.40, pz);
          group.add(globe, cap);
        }
      }
    }

    const mBrick = new THREE.Mesh(mergeStaticGeometries(brickParts, true), mats.brickRed);
    const mStone = new THREE.Mesh(mergeStaticGeometries(stoneParts, true), mats.limestone);
    const mIron = new THREE.Mesh(mergeStaticGeometries(ironParts, true), mats.wroughtIron);
    const mDeck = new THREE.Mesh(mergeStaticGeometries(deckParts, true), wetDeckMat);
    mBrick.castShadow = mStone.castShadow = mIron.castShadow = true;
    mBrick.receiveShadow = mStone.receiveShadow = mDeck.receiveShadow = true;
    group.add(mBrick, mStone, mIron, mDeck);
  } else {
    // 'ironStreetLamp' (and default fallback): Wrought-Iron & Brushed-Brass Street / Quay Lantern
    const h = Math.max(2.6, Number(opts.height) || 4.1);
    const isCyan = opts.color === 'cyan' || opts.color === 0x18b4ff || opts.color === '#18b4ff';
    const lanternGlass = isCyan ? mats.cyanGlass : mats.warmGlass;

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.27, 0.30, 12), mats.wroughtIron);
    plinth.position.y = 0.15;
    plinth.castShadow = true;
    const lowerFlute = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.135, h * 0.28, 12), mats.wroughtIron);
    lowerFlute.position.y = 0.30 + h * 0.14;
    lowerFlute.castShadow = true;
    const midBrassCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.09, 16), mats.brushedBrass);
    midBrassCollar.position.y = 0.30 + h * 0.28;
    const upperShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.078, h * 0.58, 10), mats.wroughtIron);
    upperShaft.position.y = 0.34 + h * 0.57;
    upperShaft.castShadow = true;
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.042, 0.042), mats.wroughtIron);
    crossArm.position.y = h - 0.52;
    const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.11, 12), mats.brushedBrass);
    neckCollar.position.y = h - 0.36;
    const lanternCore = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.34, 6), lanternGlass);
    lanternCore.position.y = h - 0.14;
    const finialRoof = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 6), mats.wroughtIron);
    finialRoof.position.y = h + 0.11;
    const brassSpike = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.12, 8), mats.brushedBrass);
    brassSpike.position.y = h + 0.24;

    group.add(plinth, lowerFlute, midBrassCollar, upperShaft, crossArm, neckCollar, lanternCore, finialRoof, brassSpike);

    if (opts.light) {
      const lightHex = isCyan ? 0x18b4ff : 0xff9c42;
      const pt = new THREE.PointLight(lightHex, Number(opts.intensity) || 14, Number(opts.distance) || 16, 1.6);
      pt.position.set(0, h - 0.14, 0);
      group.add(pt);
    }
  }

  return group;
}
