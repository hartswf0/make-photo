// Atlantis Surface World: Plato's 4 Concentric Rings, Ouarchpo 12-Room Knight's-Tour Citadel,
// 610 Foundry Masonry Word-Blocks, 14 Poem Pavilions, Verne's Nautilus, and Live Oulipo Screens.
// Strict zero-emoji rule across all code, comments, and UI strings.

import * as THREE from 'three';
import {
  getFoundryMaterialsSync,
  loadFoundryLibrary,
  buildFoundryBlock,
  buildBatchWindowAndTrimSystem,
  createWetPuddleMaterial,
  buildFoundryProp,
} from '../shared-foundry-kit.js';
import {
  OULIPO_FILMS,
  OUXPO_WORKSHOPS,
  KNIGHTS_TOUR_3X4,
  KNIGHTS_TOUR_ROOMS,
  isLegalKnightMove,
} from '../oulipo/oulipo-catalogue.js';
import { createOulipoScreeningSurface } from '../oulipo/oulipo-player.js';
import { createHeroOrCastV9, evolveHeroPhenotype } from '../hero-build/anny-hero-v9.js';
import { createArticulated31CutoutRig, evolveCutoutPhenotype } from '../hero-build/cutout-31-rig.js';

export const QUAY_Y = 1.80;
export const WATER_Y = 0.00;
export const SALT_DATUM_Y = 4.00;

export const PLATO_RING_BANDS = Object.freeze([
  {
    index: 0,
    id: 'citadel-ring',
    name: 'Ring 0 - Central Citadel (Ouarchpo 12-Room Palace)',
    rIn: 0.0,
    rOut: 42.0,
    walkRadius: 24.0,
    y: QUAY_Y,
    poems: ['06'],
  },
  {
    index: 1,
    id: 'center-ring',
    name: 'Ring 1 - The Center (Venetian Canal Arcades)',
    rIn: 56.0,
    rOut: 92.0,
    walkRadius: 61.5,
    y: QUAY_Y,
    poems: ['01', '02', '03', '04'],
  },
  {
    index: 2,
    id: 'baltimere-ring',
    name: 'Ring 2 - Baltimere (Foundry Harbor Warehouses)',
    rIn: 108.0,
    rOut: 154.0,
    walkRadius: 129.0,
    y: QUAY_Y,
    poems: ['05', '06', '07', '08', '09', '10'],
  },
  {
    index: 3,
    id: 'seawall-ring',
    name: 'Ring 3 - Magic Ride Outer Seawall & WYGWYL Dish',
    rIn: 168.0,
    rOut: 220.0,
    walkRadius: 191.0,
    y: QUAY_Y,
    poems: ['11', '12', '13', '14'],
  },
]);

export const CANAL_BANDS = Object.freeze([
  { id: 'inner-canal', rIn: 42.0, rOut: 56.0, rMid: 49.0 },
  { id: 'middle-canal', rIn: 92.0, rOut: 108.0, rMid: 100.0 },
  { id: 'outer-canal', rIn: 154.0, rOut: 168.0, rMid: 161.0 },
]);

export const POEM_PAVILION_SPECS = Object.freeze([
  // Ring 1 (r = 56..92 m): P01..P04
  { poem: '01', title: 'Out of Life', ring: 1, radius: 74.0, angle: 0.56, variant: 'brickRed', filmId: 'boucle-la' },
  { poem: '02', title: 'Flashing Lights', ring: 1, radius: 74.0, angle: 2.32, variant: 'limestone', filmId: 'la-machine-a-tuer-le-temps' },
  { poem: '03', title: 'How to Break off an Engagement', ring: 1, radius: 74.0, angle: -2.32, variant: 'cantera', filmId: 'la-cite-raymond-queneau' },
  { poem: '04', title: 'Nevermore', ring: 1, radius: 74.0, angle: -0.62, variant: 'brickAmber', filmId: 'recits-dellis-island' },
  // Ring 2 (r = 108..154 m): P05..P10
  { poem: '05', title: 'Bloodline', ring: 2, radius: 130.0, angle: 0.42, variant: 'brickRed', filmId: 'les-lieux-dune-fugue' },
  { poem: '06', title: 'Resurrecting Atlantis', ring: 2, radius: 130.0, angle: 1.25, variant: 'kintsugi', filmId: 'exercices-de-style' },
  { poem: '07', title: 'DJ Turn Me Up', ring: 2, radius: 130.0, angle: 2.08, variant: 'brickAmber', filmId: 'un-homme-qui-dort' },
  { poem: '08', title: 'Newly Single', ring: 2, radius: 130.0, angle: -2.56, variant: 'slate', filmId: 'zazie-dans-le-metro' },
  { poem: '09', title: 'Yet Heard', ring: 2, radius: 130.0, angle: -1.92, variant: 'limestone', filmId: 'anemic-cinema' },
  { poem: '10', title: 'Magic Ride', ring: 2, radius: 130.0, angle: -0.52, variant: 'brickRed', filmId: 'la-mort-en-ce-jardin' },
  // Ring 3 (r = 168..220 m): P11..P14
  { poem: '11', title: 'New Day', ring: 3, radius: 192.0, angle: 0.68, variant: 'limestone', filmId: 'le-chant-du-styrene' },
  { poem: '12', title: 'Reunion', ring: 3, radius: 192.0, angle: 2.42, variant: 'cantera', filmId: 'quatre-vingt-quinze' },
  { poem: '13', title: 'How to Win My Heart', ring: 3, radius: 192.0, angle: -2.42, variant: 'limestone', filmId: 'la-belle-hortense' },
  { poem: '14', title: 'Hot Minute', ring: 3, radius: 192.0, angle: -0.68, variant: 'brickRed', filmId: 'cercle-vicieux' },
]);

function makePlaqueTexture(kicker, headline, subline = '', accent = '#18b4ff') {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 220;
  const g = c.getContext('2d');
  g.fillStyle = '#071423';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = accent;
  g.lineWidth = 4;
  g.strokeRect(6, 6, c.width - 12, c.height - 12);
  g.strokeStyle = 'rgba(224, 180, 106, 0.45)';
  g.lineWidth = 1.5;
  g.strokeRect(14, 14, c.width - 28, c.height - 28);

  g.fillStyle = accent;
  g.font = '700 21px ui-monospace, SFMono-Regular, Menlo, monospace';
  g.fillText(String(kicker || '').slice(0, 46), 28, 52);

  g.fillStyle = '#faf6eb';
  g.font = 'italic 34px Georgia, serif';
  g.fillText(String(headline || '').slice(0, 38), 28, 112);

  if (subline) {
    g.fillStyle = '#e0b46a';
    g.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
    g.fillText(String(subline).slice(0, 52), 28, 168);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAnimatedCanalMaterial() {
  const sz = 512;
  const col = document.createElement('canvas');
  col.width = col.height = sz;
  const g = col.getContext('2d');
  const grd = g.createLinearGradient(0, 0, sz, sz);
  grd.addColorStop(0, '#091f36');
  grd.addColorStop(0.5, '#0c2c4a');
  grd.addColorStop(1, '#07182c');
  g.fillStyle = grd;
  g.fillRect(0, 0, sz, sz);

  for (let y = 0; y < sz; y += 8) {
    const wave = Math.sin((y / sz) * Math.PI * 12);
    g.strokeStyle = wave > 0 ? 'rgba(24, 180, 255, 0.22)' : 'rgba(242, 165, 65, 0.08)';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let x = 0; x <= sz; x += 16) {
      const wy = y + Math.sin((x / sz) * Math.PI * 6 + y * 0.08) * 3.2;
      if (x === 0) g.moveTo(x, wy);
      else g.lineTo(x, wy);
    }
    g.stroke();
  }

  const bump = document.createElement('canvas');
  bump.width = bump.height = sz;
  const b = bump.getContext('2d');
  b.fillStyle = '#808080';
  b.fillRect(0, 0, sz, sz);
  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * sz;
    const v = Math.round(128 + Math.sin(i * 0.7) * 70);
    b.strokeStyle = `rgb(${v},${v},${v})`;
    b.lineWidth = 3;
    b.beginPath();
    for (let x = 0; x <= sz; x += 16) {
      const wy = y + Math.sin((x / sz) * Math.PI * 4 + i) * 4.5;
      if (x === 0) b.moveTo(x, wy);
      else b.lineTo(x, wy);
    }
    b.stroke();
  }

  const map = new THREE.CanvasTexture(col);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 22);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(26, 26);

  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.06,
    color: '#14588a',
    emissive: '#0a3a62',
    emissiveIntensity: 0.46,
    roughness: 0.07,
    metalness: 0.56,
  });
  return { mat, map, bumpMap };
}

function createTiledBoxGeometry(w, h, d, tileMeters = 4.2) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nrm.getX(i));
    const ny = Math.abs(nrm.getY(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ny > 0.5) {
      uv.setXY(i, (x + w * 0.5) / tileMeters, (z + d * 0.5) / tileMeters);
    } else if (nx > 0.5) {
      uv.setXY(i, (z + d * 0.5) / tileMeters, (y + h * 0.5) / tileMeters);
    } else {
      uv.setXY(i, (x + w * 0.5) / tileMeters, (y + h * 0.5) / tileMeters);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function mergeBufferGeometriesSimple(geos) {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of geos) {
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const u = g.attributes.uv.array;
    positions.set(p, vOffset * 3);
    normals.set(n, vOffset * 3);
    uvs.set(u, vOffset * 2);
    if (g.index) {
      const idx = g.index.array;
      for (let k = 0; k < idx.length; k++) {
        indices[iOffset + k] = idx[k] + vOffset;
      }
      iOffset += idx.length;
    } else {
      const cnt = g.attributes.position.count;
      for (let k = 0; k < cnt; k++) {
        indices[iOffset + k] = vOffset + k;
      }
      iOffset += cnt;
    }
    vOffset += g.attributes.position.count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  return out;
}

function buildNautilusSubmersible(mats, scale = 1.0) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const hullMat = new THREE.MeshStandardMaterial({
    color: '#1f2d3a',
    roughness: 0.30,
    metalness: 0.84,
  });
  const rivetMat = new THREE.MeshStandardMaterial({
    color: '#6d8396',
    roughness: 0.28,
    metalness: 0.88,
  });
  const brassMat = mats.brushedBrass || new THREE.MeshStandardMaterial({
    color: '#d9ad62',
    roughness: 0.26,
    metalness: 0.85,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 9.6, 24), hullMat);
  body.rotation.z = Math.PI * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  for (let rx = -4.2; rx <= 4.2; rx += 1.4) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.042, 8, 28), rivetMat);
    rib.rotation.y = Math.PI * 0.5;
    rib.position.x = rx;
    g.add(rib);
  }

  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.45, 4.2, 24), hullMat);
    cone.rotation.z = dir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    cone.position.x = dir * 6.9;
    cone.castShadow = true;
    g.add(cone);
  }

  const ramSpur = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 8), brassMat);
  ramSpur.rotation.z = -Math.PI * 0.5;
  ramSpur.position.x = 9.6;
  g.add(ramSpur);

  for (let k = 0; k < 8; k++) {
    const raker = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 4), rivetMat);
    raker.position.set(-3.4 + k * 0.92, 1.56, 0);
    raker.rotation.z = -0.36;
    g.add(raker);
  }

  const wheelhouse = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.86, 1.15), hullMat);
  wheelhouse.position.set(1.1, 1.55, 0);
  wheelhouse.castShadow = true;
  g.add(wheelhouse);

  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.34, 16), brassMat);
  hatch.position.set(-0.6, 2.02, 0);
  g.add(hatch);

  const hatchWheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 16), brassMat);
  hatchWheel.rotation.x = Math.PI * 0.5;
  hatchWheel.position.set(-0.6, 2.24, 0);
  g.add(hatchWheel);

  for (const sz of [-1, 1]) {
    const salonPort = new THREE.Mesh(
      new THREE.CircleGeometry(0.76, 24),
      new THREE.MeshStandardMaterial({
        color: '#b8f6ff',
        emissive: '#18b4ff',
        emissiveIntensity: 1.45,
        roughness: 0.12,
      })
    );
    salonPort.position.set(1.2, 0.32, sz * 1.46);
    if (sz < 0) salonPort.rotation.y = Math.PI;
    g.add(salonPort);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.065, 8, 24), brassMat);
    ring.position.set(1.2, 0.32, sz * 1.47);
    g.add(ring);
  }

  const lanternHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.52, 14), brassMat);
  lanternHousing.rotation.z = Math.PI * 0.5;
  lanternHousing.position.set(2.55, 1.98, 0);
  g.add(lanternHousing);

  const beamGeo = new THREE.ConeGeometry(2.4, 16.5, 24, 1, true);
  beamGeo.translate(0, -8.25, 0);
  beamGeo.rotateZ(Math.PI * 0.5);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#2ce0ff',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(2.8, 1.98, 0);
  g.add(beamMesh);

  const searchLight = new THREE.PointLight('#18b4ff', 14, 24, 1.5);
  searchLight.position.set(4.2, 1.6, 0);
  g.add(searchLight);

  return { group: g, beamMesh, hatchWheel };
}

function buildHarborGantryCrane(mats) {
  const g = new THREE.Group();
  const iron = mats.wroughtIron || new THREE.MeshStandardMaterial({ color: '#1b222c', roughness: 0.5, metalness: 0.72 });
  const brass = mats.brushedBrass;
  const cabMat = mats.brickAmber || mats.brickRed;

  for (const [lx, lz] of [[-2.4, -2.1], [2.4, -2.1], [-2.4, 2.1], [2.4, 2.1]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 9.2, 0.36), iron);
    leg.position.set(lx * 0.85, 4.6, lz * 0.85);
    leg.rotation.z = -lx * 0.045;
    leg.castShadow = true;
    g.add(leg);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 4.8), iron);
  deck.position.y = 9.2;
  g.add(deck);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 2.8), cabMat);
  cab.position.set(-0.3, 10.7, 0);
  cab.castShadow = true;
  g.add(cab);

  const cabWin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 2.92), mats.cyanGlass);
  cabWin.position.set(0.4, 10.9, 0);
  g.add(cabWin);

  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 13.5), iron);
  boom.position.set(0.6, 12.2, -4.6);
  boom.rotation.x = 0.28;
  boom.castShadow = true;
  g.add(boom);

  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 7.6, 6), iron);
  cable.position.set(0.6, 9.8, -10.4);
  g.add(cable);

  const hookLamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mats.warmGlass);
  hookLamp.position.set(0.6, 6.0, -10.4);
  g.add(hookLamp);

  if (brass) {
    const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.24, 14), brass);
    gear.rotation.z = Math.PI * 0.5;
    gear.position.set(1.45, 10.5, 0);
    g.add(gear);
  }
  return g;
}

function buildWoodenCanalSkiff(mats, seed = 1) {
  const g = new THREE.Group();
  const wood = mats.walnut || new THREE.MeshStandardMaterial({ color: '#4c2e1b', roughness: 0.62 });
  const brass = mats.brushedBrass;
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.52, 4.6, 12), wood);
  hull.rotation.z = Math.PI * 0.5;
  hull.scale.set(1, 1, 0.55);
  hull.position.y = 0.16;
  hull.castShadow = true;
  g.add(hull);

  for (const bx of [-0.9, 0.0, 0.9]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 1.1), wood);
    bench.position.set(bx, 0.42, 0);
    g.add(bench);
  }
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.95, 8), brass || wood);
  lanternPost.position.set(1.75, 0.72, 0);
  g.add(lanternPost);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    seed % 2 === 0 ? mats.warmGlass : mats.cyanGlass
  );
  bulb.position.set(1.75, 1.22, 0);
  g.add(bulb);
  return g;
}

function buildWygwylObservatoryDish(mats) {
  const g = new THREE.Group();
  const baseBlock = buildFoundryBlock({
    width: 24,
    height: 18,
    depth: 18,
    variant: 'limestone',
    fireEscape: false,
    storefront: 'cyan',
    awning: false,
    saltDatum: true,
    saltDatumY: SALT_DATUM_Y - QUAY_Y,
    allSides: true,
    seed: 303,
  });
  g.add(baseBlock);

  const pylonMat = mats.wroughtIron || new THREE.MeshStandardMaterial({ color: '#1b2838', roughness: 0.5, metalness: 0.68 });
  for (const [px, pz] of [[-5.2, -4.5], [5.2, -4.5], [-5.2, 4.5], [5.2, 4.5]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 22, 10), pylonMat);
    leg.position.set(px * 0.75, 27.5, pz * 0.75);
    leg.rotation.z = px * 0.09;
    leg.rotation.x = -pz * 0.09;
    leg.castShadow = true;
    g.add(leg);
  }

  const yoke = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 4.2, 16), mats.brushedBrass);
  yoke.position.y = 38.5;
  g.add(yoke);

  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 42.5, 0);
  dishPivot.rotation.x = 0.56;
  g.add(dishPivot);

  const dishShell = new THREE.Mesh(
    new THREE.SphereGeometry(21.5, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.40),
    new THREE.MeshStandardMaterial({
      color: '#cfdbe8',
      emissive: '#0b2540',
      emissiveIntensity: 0.32,
      roughness: 0.36,
      metalness: 0.52,
      side: THREE.DoubleSide,
    })
  );
  dishShell.rotation.x = Math.PI;
  dishShell.position.y = 6.5;
  dishShell.castShadow = true;
  dishPivot.add(dishShell);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(20.4, 0.34, 10, 48),
    new THREE.MeshStandardMaterial({
      color: '#18b4ff',
      emissive: '#18b4ff',
      emissiveIntensity: 1.25,
      roughness: 0.25,
    })
  );
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = -0.15;
  dishPivot.add(rim);

  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * Math.PI * 2 + 0.5;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 17.5, 8), pylonMat);
    strut.position.set(Math.cos(a) * 6.5, -7.2, Math.sin(a) * 6.5);
    strut.lookAt(0, -14.8, 0);
    strut.rotateX(Math.PI * 0.5);
    dishPivot.add(strut);
  }

  const feedHorn = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 16, 12),
    new THREE.MeshStandardMaterial({
      color: '#aef6ff',
      emissive: '#18b4ff',
      emissiveIntensity: 2.2,
      roughness: 0.15,
    })
  );
  feedHorn.position.set(0, -14.5, 0);
  dishPivot.add(feedHorn);

  return { group: g, dishPivot, feedHorn };
}

export function buildAtlantisRingsWorld({
  THREE: _THREE,
  gltfLoader,
  pilot,
  hitColliderMat,
  onSelectPoem,
  onTriggerMode,
  onExposeTripod,
  onCycleLook,
  onToggleDoor,
  onPortalNavigate,
  onPlayDuet,
}) {
  const root = new THREE.Group();
  root.name = 'AtlantisRingsWorld';

  const mats = getFoundryMaterialsSync();
  loadFoundryLibrary().catch(() => {});

  const interactMeshes = [];
  const registerInteract = (mesh, info) => {
    mesh.userData.interact = info;
    interactMeshes.push(mesh);
    return mesh;
  };

  // -------------------------------------------------------------------------
  // 1. Shimmering Concentric Canals & Outer Ocean Basin (y = WATER_Y = 0.0m)
  // -------------------------------------------------------------------------
  const canalAnim = makeAnimatedCanalMaterial();
  const oceanDisk = new THREE.Mesh(new THREE.CircleGeometry(420, 96), canalAnim.mat);
  oceanDisk.rotation.x = -Math.PI * 0.5;
  oceanDisk.position.y = WATER_Y;
  oceanDisk.receiveShadow = true;
  root.add(oceanDisk);

  // Subtle concentric glowing navigation markers along canal centers
  for (const cb of CANAL_BANDS) {
    const buoyRing = new THREE.Mesh(
      new THREE.TorusGeometry(cb.rMid, 0.08, 6, 128),
      new THREE.MeshStandardMaterial({
        color: '#18b4ff',
        emissive: '#18b4ff',
        emissiveIntensity: 0.45,
        roughness: 0.2,
      })
    );
    buoyRing.rotation.x = Math.PI * 0.5;
    buoyRing.position.y = WATER_Y + 0.03;
    root.add(buoyRing);
  }

  // -------------------------------------------------------------------------
  // 2. Plato's 4 Concentric Wet-Cobblestone Land Rings & Limestone Seawalls
  // -------------------------------------------------------------------------
  const ringWetMat = createWetPuddleMaterial({
    repeatX: 72,
    repeatY: 72,
    baseColor: 0x161d28,
    dryRoughness: 0.86,
    puddleRoughness: 0.05,
    cobble: true,
    kintsugiVeins: false,
    seed: 14,
  });

  const citadelWetMat = createWetPuddleMaterial({
    repeatX: 22,
    repeatY: 22,
    baseColor: 0x151c27,
    dryRoughness: 0.82,
    puddleRoughness: 0.04,
    cobble: true,
    kintsugiVeins: true,
    seed: 6,
  });

  const ringPickMeshes = [];
  const seawallMat = mats.limestone;
  const cyanConduitMat = new THREE.MeshStandardMaterial({
    color: '#18b4ff',
    emissive: '#18b4ff',
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const saltChalkMat = new THREE.MeshStandardMaterial({
    color: '#faf6eb',
    emissive: '#faf6eb',
    emissiveIntensity: 0.42,
    roughness: 0.4,
  });

  for (const rb of PLATO_RING_BANDS) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, rb.rOut, 0, Math.PI * 2, false);
    const holeR = rb.index === 0 ? 3.1 : rb.rIn;
    if (holeR > 0.1) {
      const hole = new THREE.Path();
      hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    const slabDepth = QUAY_Y + 0.65;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: slabDepth,
      bevelEnabled: false,
      curveSegments: 96,
    });
    geo.rotateX(Math.PI * 0.5);
    // Re-normalize top UVs cleanly in world metres so wet cobblestone puddles never stretch!
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const span = rb.rOut * 2;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + rb.rOut) / span, (pos.getZ(i) + rb.rOut) / span);
    }
    uv.needsUpdate = true;

    const ringMesh = new THREE.Mesh(geo, [rb.index === 0 ? citadelWetMat : ringWetMat, seawallMat]);
    ringMesh.position.y = QUAY_Y;
    ringMesh.receiveShadow = true;
    ringMesh.castShadow = true;
    ringMesh.userData.ringBand = rb;
    ringMesh.userData.ringLabel = rb.name;
    root.add(ringMesh);
    ringPickMeshes.push(ringMesh);

    // Carved pale limestone quay promenade bands & glowing cyan tide-conduit along canal edges
    const edges = rb.index === 0 ? [rb.rOut] : [rb.rIn, rb.rOut];
    for (const rad of edges) {
      const isInnerEdge = rb.index > 0 && Math.abs(rad - rb.rIn) < 0.1;
      const walkBandRIn = isInnerEdge ? rad : Math.max(4.0, rad - 3.2);
      const walkBandROut = isInnerEdge ? rad + 3.2 : rad;
      const promRing = new THREE.Mesh(
        new THREE.RingGeometry(walkBandRIn, walkBandROut, 128),
        seawallMat
      );
      promRing.rotation.x = -Math.PI * 0.5;
      promRing.position.y = QUAY_Y + 0.012;
      promRing.receiveShadow = true;
      root.add(promRing);

      const coping = new THREE.Mesh(
        new THREE.TorusGeometry(rad - 0.18, 0.22, 8, 128),
        seawallMat
      );
      coping.rotation.x = Math.PI * 0.5;
      coping.position.y = QUAY_Y + 0.05;
      coping.receiveShadow = true;
      root.add(coping);

      const conduit = new THREE.Mesh(
        new THREE.TorusGeometry(isInnerEdge ? rad + 0.55 : rad - 0.55, 0.05, 6, 128),
        cyanConduitMat
      );
      conduit.rotation.x = Math.PI * 0.5;
      conduit.position.y = QUAY_Y + 0.04;
      root.add(conduit);
    }
  }

  // Dedicated high-resolution Foreground South Quay Belvedere Apron (matches 06_foundry_portrait.jpg sidewalk + wet street!)
  const belvedereWetMat = createWetPuddleMaterial({
    repeatX: 12,
    repeatY: 6,
    baseColor: 0x111722,
    dryRoughness: 0.86,
    puddleRoughness: 0.04,
    cobble: true,
    kintsugiVeins: false,
    seed: 7,
  });
  const belvedereWetApron = new THREE.Mesh(new THREE.PlaneGeometry(36, 14.5), belvedereWetMat);
  belvedereWetApron.rotation.x = -Math.PI * 0.5;
  belvedereWetApron.position.set(0, QUAY_Y + 0.02, 67.2);
  belvedereWetApron.receiveShadow = true;
  root.add(belvedereWetApron);

  // Pale limestone sidewalk stage strip along the South Quay (x = -15..+15, z = 56.8..60.2)
  const stageSidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(30.0, 0.11, 3.4),
    new THREE.MeshStandardMaterial({ color: '#9c9488', roughness: 0.78, metalness: 0.04 })
  );
  stageSidewalk.position.set(0, QUAY_Y + 0.06, 58.5);
  stageSidewalk.receiveShadow = true;
  root.add(stageSidewalk);

  const stageCyanEdge = new THREE.Mesh(new THREE.BoxGeometry(29.6, 0.035, 0.09), cyanConduitMat);
  stageCyanEdge.position.set(0, QUAY_Y + 0.12, 60.18);
  root.add(stageCyanEdge);

  // -------------------------------------------------------------------------
  // 3. 4 Carved Stone Radial Canal Bridges (North, South, East, West x 3 Canals)
  // -------------------------------------------------------------------------
  const bridgeSpecs = [];
  const CARDINALS = [
    { dir: 'south', dx: 0, dz: 1, rotY: Math.PI * 0.5, label: 'South Grand Canal Bridge' },
    { dir: 'north', dx: 0, dz: -1, rotY: Math.PI * 0.5, label: 'North WYGWYL Canal Bridge' },
    { dir: 'east', dx: 1, dz: 0, rotY: 0, label: 'East Baltimere Canal Bridge' },
    { dir: 'west', dx: -1, dz: 0, rotY: 0, label: 'West Oulipo Canal Bridge' },
  ];

  for (const card of CARDINALS) {
    for (let ci = 0; ci < CANAL_BANDS.length; ci++) {
      const cb = CANAL_BANDS[ci];
      const spanLen = cb.rOut - cb.rIn + 1.8;
      const bx = card.dx * cb.rMid;
      const bz = card.dz * cb.rMid;

      const bGroup = new THREE.Group();
      bGroup.position.set(bx, WATER_Y, bz);
      bGroup.rotation.y = card.rotY;

      const propBridge = buildFoundryProp('canalBridge', {
        span: spanLen,
        width: 5.4,
        archRise: 2.1,
      });
      if (propBridge) {
        propBridge.position.y = QUAY_Y - 0.80;
        bGroup.add(propBridge);
      }

      // Wrought-iron bridgehead streetlamps on Inner Canal bridges
      if (ci === 0) {
        for (const sz of [-2.85, 2.85]) {
          const lamp = buildFoundryProp('ironStreetLamp', { height: 3.8, light: false });
          if (lamp) {
            lamp.position.set(-spanLen * 0.48, QUAY_Y, sz);
            bGroup.add(lamp);
          }
        }
        const bridgeWarmLight = new THREE.PointLight('#ff9c42', 16, 24, 1.6);
        bridgeWarmLight.position.set(0, QUAY_Y + 4.6, 0);
        bGroup.add(bridgeWarmLight);
      }

      const hit = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 3.6, 6.0), hitColliderMat);
      hit.position.y = QUAY_Y + 1.5;
      registerInteract(hit, {
        kind: 'walk-target',
        walkPos: new THREE.Vector3(bx, QUAY_Y + 1.15, bz),
        anchor: new THREE.Vector3(bx, QUAY_Y + 3.4, bz),
        getWhisper: () => [
          `${card.label} (Span ${ci + 1})`,
          'Click or WASD to Walk Across Concentric Rings',
        ],
      });
      bGroup.add(hit);

      root.add(bGroup);
      bridgeSpecs.push({ card, canalIndex: ci, rIn: cb.rIn - 1.2, rOut: cb.rOut + 1.2, halfWidth: 3.1 });
    }
  }

  // -------------------------------------------------------------------------
  // 4. Ring 0 Central Citadel: Hero Foundry Facade & Ouarchpo 12-Room Palace
  // -------------------------------------------------------------------------
  const citadelGroup = new THREE.Group();
  citadelGroup.position.y = QUAY_Y;
  root.add(citadelGroup);

  // Hero South Citadel Grand Facade facing South (+Z) across the Inner Canal (exact 06_foundry_portrait.jpg craft!)
  const southLeftWing = buildFoundryBlock({
    width: 17.6,
    height: 16.6,
    depth: 10.4,
    variant: 'brickRed',
    floors: 4,
    baySpacing: 3.2,
    fireEscape: true,
    storefront: 'cyan',
    awning: true,
    saltDatum: true,
    saltDatumY: SALT_DATUM_Y - QUAY_Y,
    allSides: true,
    seed: 101,
  });
  southLeftWing.position.set(-13.4, 0, 32.8);
  citadelGroup.add(southLeftWing);

  const southRightWing = buildFoundryBlock({
    width: 17.6,
    height: 15.8,
    depth: 10.4,
    variant: 'brickRed',
    floors: 4,
    baySpacing: 3.2,
    fireEscape: true,
    storefront: 'warm',
    awning: true,
    saltDatum: true,
    saltDatumY: SALT_DATUM_Y - QUAY_Y,
    allSides: true,
    seed: 102,
  });
  southRightWing.position.set(13.4, 0, 32.8);
  citadelGroup.add(southRightWing);

  // Center Open Triumphal Gatehouse (x = 0, z = 33.4) allowing sightline & walk-through into the 12-Room Palace!
  const gatehouse = new THREE.Group();
  gatehouse.position.set(0, 0, 33.4);
  citadelGroup.add(gatehouse);

  for (const sx of [-3.35, 3.35]) {
    const pier = new THREE.Mesh(createTiledBoxGeometry(2.5, 6.4, 8.8, 3.8), mats.brickRed);
    pier.position.set(sx, 3.2, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    gatehouse.add(pier);

    const quoin = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.55, 9.0), mats.limestone);
    quoin.position.set(sx, 0.28, 0);
    gatehouse.add(quoin);
  }

  const upperGateBlock = buildFoundryBlock({
    width: 9.2,
    height: 11.4,
    depth: 8.8,
    variant: 'brickRed',
    floors: 3,
    baySpacing: 2.8,
    fireEscape: false,
    storefront: 'none',
    awning: false,
    saltDatum: false,
    allSides: true,
    seed: 106,
  });
  upperGateBlock.position.set(0, 6.4, 0);
  gatehouse.add(upperGateBlock);

  const gateArchCrown = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.38, 10, 32, Math.PI),
    mats.limestone
  );
  gateArchCrown.position.set(0, 4.25, 4.35);
  gatehouse.add(gateArchCrown);

  const gateCyanRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.18, 0.055, 8, 32, Math.PI),
    cyanConduitMat
  );
  gateCyanRim.position.set(0, 4.25, 4.52);
  gatehouse.add(gateCyanRim);

  // Continuous +4.00m Chalked Salt Flood Datum bands on Left & Right masonry wings (stopping cleanly at central open archway!)
  for (const sx of [-12.4, 12.4]) {
    const saltWing = new THREE.Mesh(
      new THREE.BoxGeometry(20.4, 0.16, 0.14),
      saltChalkMat
    );
    saltWing.position.set(sx, SALT_DATUM_Y - QUAY_Y, 38.12);
    citadelGroup.add(saltWing);
  }

  const datumPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 1.35),
    new THREE.MeshBasicMaterial({
      map: makePlaqueTexture(
        'OUARCHPO CITADEL GATE | +4.00 M SALT DATUM',
        '12-Room Knights-Tour Palace',
        'Walk North Through Arch -> 12 Vaulted Rooms & Abyss Stair'
      ),
    })
  );
  datumPlaque.position.set(0, 5.55, 37.92);
  citadelGroup.add(datumPlaque);

  // Operable Citadel Severn-Coupled Bronze & Walnut Threshold Leaves
  const citadelDoorLeft = new THREE.Group();
  citadelDoorLeft.position.set(-2.05, 0, 37.6);
  const leafGeo = new THREE.BoxGeometry(1.95, 4.1, 0.14);
  const leafL = new THREE.Mesh(leafGeo, mats.walnut);
  leafL.position.set(0.98, 2.05, 0);
  citadelDoorLeft.add(leafL);
  citadelGroup.add(citadelDoorLeft);

  const citadelDoorRight = new THREE.Group();
  citadelDoorRight.position.set(2.05, 0, 37.6);
  const leafR = new THREE.Mesh(leafGeo, mats.walnut);
  leafR.position.set(-0.98, 2.05, 0);
  citadelDoorRight.add(leafR);
  citadelGroup.add(citadelDoorRight);

  const citadelDoorHit = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.6, 1.8), hitColliderMat);
  citadelDoorHit.position.set(0, 2.3, 37.6);
  registerInteract(citadelDoorHit, {
    kind: 'severn-door',
    anchor: new THREE.Vector3(0, QUAY_Y + 4.8, 37.6),
    getWhisper: () => [
      `Citadel Threshold Gates (${pilot.doorOpen ? 'Open' : 'Closed'})`,
      'Click to Swing Gates & Couple Hydrophone Filter',
    ],
  });
  citadelGroup.add(citadelDoorHit);

  // Dual-temperature Foundry bounce lights along Citadel & South Quay (cyan left, warm sodium center, magenta right!)
  const cyanFacadeGlow = new THREE.PointLight('#18b4ff', 36, 36, 1.4);
  cyanFacadeGlow.position.set(-13.5, QUAY_Y + 3.2, 40.5);
  root.add(cyanFacadeGlow);

  const warmBridgeGlow = new THREE.PointLight('#ff9c42', 32, 34, 1.45);
  warmBridgeGlow.position.set(4.5, QUAY_Y + 4.4, 41.0);
  root.add(warmBridgeGlow);

  const magentaAtelierGlow = new THREE.PointLight('#ff3d8a', 26, 30, 1.5);
  magentaAtelierGlow.position.set(17.5, QUAY_Y + 4.0, 40.5);
  root.add(magentaAtelierGlow);

  // Foreground South Quay dual-temperature lights so wet belvedere puddles shimmer identically to 06_foundry_portrait.jpg!
  const fgCyanStoreLight = new THREE.PointLight('#18b4ff', 32, 26, 1.45);
  fgCyanStoreLight.position.set(-3.8, QUAY_Y + 2.8, 61.5);
  root.add(fgCyanStoreLight);

  const fgWarmLampLight = new THREE.PointLight('#ff9c42', 28, 24, 1.5);
  fgWarmLampLight.position.set(0.6, QUAY_Y + 3.8, 61.5);
  root.add(fgWarmLampLight);

  const fgMagentaEdgeLight = new THREE.PointLight('#ff3d8a', 24, 22, 1.5);
  fgMagentaEdgeLight.position.set(5.4, QUAY_Y + 3.2, 61.8);
  root.add(fgMagentaEdgeLight);

  // Flanking Ring 1 South Canal Foundry Warehouses framing left & right of wide/landscape views
  for (const [fx, fz, rotY, vari, store] of [
    [-19.5, 59.5, 0.24, 'brickRed', 'cyan'],
    [19.5, 59.5, -0.24, 'brickAmber', 'warm'],
    [-28.0, -24.0, 0.72, 'limestone', 'cyan'],
    [28.0, -24.0, -0.72, 'cantera', 'warm'],
  ]) {
    const blk = buildFoundryBlock({
      width: 15.2,
      height: 14.8,
      depth: 10.0,
      variant: vari,
      fireEscape: true,
      storefront: store,
      awning: true,
      saltDatum: true,
      saltDatumY: SALT_DATUM_Y - QUAY_Y,
      allSides: true,
      seed: Math.abs(Math.round(fx * 7 + fz)),
    });
    blk.position.set(fx, QUAY_Y, fz);
    blk.rotation.y = rotY;
    root.add(blk);
  }

  // -------------------------------------------------------------------------
  // 5. Ouarchpo 12-Room Knight's-Tour Palace (3x4 Vaulted Court inside Citadel)
  //    + Central Spiral Abyssal Descent Stairwell at (0, QUAY_Y, 0)
  // -------------------------------------------------------------------------
  const knightCourtGroup = new THREE.Group();
  knightCourtGroup.position.set(0, QUAY_Y, 0);
  root.add(knightCourtGroup);

  const COL_X = [-13.2, -5.0, 5.0, 13.2]; // cols 1..4 leaving 10m central passage around (0,0) stairwell
  const ROW_Z = [13.2, 0.0, -13.2]; // rows 1..3 (South -> Center -> North)
  const knightRoomsByAddr = new Map();
  const knightTourState = {
    visited: [11],
    currentAddr: 11,
    lastStatus: 'Start at r1c1 (11) -> Legal knight jump to r2c3 (23)',
    illegalFlashAddr: null,
    illegalFlashUntil: 0,
  };

  for (const rm of KNIGHTS_TOUR_ROOMS) {
    const cx = COL_X[rm.col - 1];
    const cz = ROW_Z[rm.row - 1];
    const rGrp = new THREE.Group();
    rGrp.position.set(cx, 0, cz);
    knightCourtGroup.add(rGrp);

    // 4 Corner Limestone Piers + 4 Brick/Limestone Arched Lintels forming a walkable 6.2m x 6.2m vaulted chamber
    for (const [px, pz] of [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.68, 5.4, 0.68), mats.limestone);
      pier.position.set(px, 2.7, pz);
      pier.castShadow = true;
      rGrp.add(pier);
    }
    const corniceCap = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.52, 6.3), mats.brickRed);
    corniceCap.position.y = 5.65;
    corniceCap.castShadow = true;
    rGrp.add(corniceCap);

    const trimCap = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.22, 6.55), mats.limestone);
    trimCap.position.y = 5.98;
    rGrp.add(trimCap);

    // Glowing Threshold Mosaic Slab on floor
    const isStart = rm.addr === 11;
    const slabMat = new THREE.MeshStandardMaterial({
      color: isStart ? '#18b4ff' : '#263548',
      emissive: isStart ? '#18b4ff' : '#091829',
      emissiveIntensity: isStart ? 0.95 : 0.25,
      roughness: 0.28,
      metalness: 0.35,
    });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 4.6), slabMat);
    slab.position.y = 0.04;
    slab.receiveShadow = true;
    rGrp.add(slab);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.1),
      new THREE.MeshBasicMaterial({
        map: makePlaqueTexture(
          `OUARCHPO ${rm.code.toUpperCase()} (${rm.addr}) | STEP #${String(rm.step).padStart(2, '0')}`,
          rm.program,
          `Seed: ${rm.seedObject}`
        ),
      })
    );
    plaque.rotation.x = -Math.PI * 0.5;
    plaque.position.set(0, 0.09, 1.35);
    rGrp.add(plaque);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.6, 5.2), hitColliderMat);
    hit.position.y = 1.3;
    const worldAnchor = new THREE.Vector3(cx, QUAY_Y + 2.8, cz);
    registerInteract(hit, {
      kind: 'knight-room',
      addr: rm.addr,
      roomMeta: rm,
      anchor: worldAnchor,
      getWhisper: () => {
        const legal = isLegalKnightMove(knightTourState.currentAddr, rm.addr);
        return [
          `Ouarchpo ${rm.code} (${rm.addr}) - ${rm.program}`,
          legal
            ? `Legal Knight Move from ${knightTourState.currentAddr} (Click to Step)`
            : `Illegal from ${knightTourState.currentAddr} (Click to Test Counterexample)`,
        ];
      },
    });
    rGrp.add(hit);

    knightRoomsByAddr.set(rm.addr, { rm, cx, cz, slabMat, rGrp });
  }

  // Glowing cyan knight's-tour L-move trace lines inlaid across the Citadel court floor
  for (let i = 0; i < KNIGHTS_TOUR_3X4.length - 1; i++) {
    const a = knightRoomsByAddr.get(KNIGHTS_TOUR_3X4[i]);
    const b = knightRoomsByAddr.get(KNIGHTS_TOUR_3X4[i + 1]);
    if (!a || !b) continue;
    const dx = b.cx - a.cx;
    const dz = b.cz - a.cz;
    const len = Math.hypot(dx, dz);
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.03, len),
      new THREE.MeshStandardMaterial({
        color: '#18b4ff',
        emissive: '#18b4ff',
        emissiveIntensity: 0.65,
        roughness: 0.25,
      })
    );
    bar.position.set((a.cx + b.cx) * 0.5, 0.025, (a.cz + b.cz) * 0.5);
    bar.rotation.y = Math.atan2(dx, dz);
    knightCourtGroup.add(bar);
  }

  function stepKnightTour(toAddr) {
    const target = knightRoomsByAddr.get(Number(toAddr));
    if (!target) return { ok: false, reason: 'unknown-room' };
    const fromAddr = knightTourState.currentAddr;
    if (Number(toAddr) === fromAddr) {
      return { ok: true, legal: true, from: fromAddr, to: fromAddr, visited: [...knightTourState.visited] };
    }
    const legal = isLegalKnightMove(fromAddr, toAddr);
    if (legal) {
      knightTourState.currentAddr = Number(toAddr);
      if (!knightTourState.visited.includes(Number(toAddr))) {
        knightTourState.visited.push(Number(toAddr));
      }
      knightTourState.illegalFlashAddr = null;
      knightTourState.lastStatus = `Legal Knight Move ${fromAddr} -> ${toAddr} (${knightTourState.visited.length}/12 rooms)`;
      syncKnightRoomVisuals(performance.now() * 0.001);
      return { ok: true, legal: true, from: fromAddr, to: Number(toAddr), visited: [...knightTourState.visited] };
    }
    knightTourState.illegalFlashAddr = Number(toAddr);
    knightTourState.illegalFlashUntil = performance.now() * 0.001 + 1.35;
    knightTourState.lastStatus = `Illegal Move ${fromAddr} -> ${toAddr} rejected by Ouarchpo (1,2)/(2,1) rule`;
    syncKnightRoomVisuals(performance.now() * 0.001);
    return { ok: false, legal: false, from: fromAddr, to: Number(toAddr), visited: [...knightTourState.visited] };
  }

  function syncKnightRoomVisuals(nowSec) {
    for (const [addr, entry] of knightRoomsByAddr.entries()) {
      const isCurr = addr === knightTourState.currentAddr;
      const isVis = knightTourState.visited.includes(addr);
      const isNextLegal = isLegalKnightMove(knightTourState.currentAddr, addr);
      const isIllegalFlash = knightTourState.illegalFlashAddr === addr && nowSec < knightTourState.illegalFlashUntil;

      if (isIllegalFlash) {
        entry.slabMat.color.set('#d9383a');
        entry.slabMat.emissive.set('#d9383a');
        entry.slabMat.emissiveIntensity = 1.45;
      } else if (isCurr) {
        entry.slabMat.color.set('#18b4ff');
        entry.slabMat.emissive.set('#18b4ff');
        entry.slabMat.emissiveIntensity = 1.2;
      } else if (isNextLegal) {
        entry.slabMat.color.set('#e0b46a');
        entry.slabMat.emissive.set('#ff9c42');
        entry.slabMat.emissiveIntensity = 0.72;
      } else if (isVis) {
        entry.slabMat.color.set('#1b5b82');
        entry.slabMat.emissive.set('#18b4ff');
        entry.slabMat.emissiveIntensity = 0.45;
      } else {
        entry.slabMat.color.set('#263548');
        entry.slabMat.emissive.set('#091829');
        entry.slabMat.emissiveIntensity = 0.22;
      }
    }
  }
  syncKnightRoomVisuals(0);

  // Central Spiral Abyssal Descent Stairwell at (0, QUAY_Y, 0)
  const spiralWell = new THREE.Group();
  spiralWell.position.set(0, QUAY_Y, 0);
  root.add(spiralWell);

  const wellCurb = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.36, 10, 48), mats.kintsugi || mats.limestone);
  wellCurb.rotation.x = Math.PI * 0.5;
  wellCurb.position.y = 0.32;
  spiralWell.add(wellCurb);

  const wellGlowRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.08, 8, 48), cyanConduitMat);
  wellGlowRing.rotation.x = Math.PI * 0.5;
  wellGlowRing.position.y = 0.42;
  spiralWell.add(wellGlowRing);

  const centralColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 16.0, 16),
    mats.kintsugi || mats.slate
  );
  centralColumn.position.y = -6.8;
  spiralWell.add(centralColumn);

  for (let st = 0; st < 22; st++) {
    const ang = st * 0.34;
    const stepGrp = new THREE.Group();
    stepGrp.rotation.y = ang;
    stepGrp.position.y = -st * 0.36;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.72), mats.limestone);
    tread.position.x = 1.65;
    stepGrp.add(tread);
    spiralWell.add(stepGrp);
  }

  const spiralHit = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 2.8, 20), hitColliderMat);
  spiralHit.position.y = 1.2;
  registerInteract(spiralHit, {
    kind: 'dive-abyss',
    anchor: new THREE.Vector3(0, QUAY_Y + 2.8, 0),
    getWhisper: () => [
      'Citadel Spiral Abyssal Stairwell (0, 0)',
      'Click or Walk In to Dive to -38.0 m Oulipo Cathedral (Key 3)',
    ],
  });
  spiralWell.add(spiralHit);

  // -------------------------------------------------------------------------
  // 6. Foreground South Quay Hero Props (Tripod, Cyan Prism, Walnut Atlantis Maquette Table,
  //    Dive Steps, Iron Streetlamps, P06 Winged Portal) -> Exact 06_foundry_portrait.jpg Stage!
  // -------------------------------------------------------------------------
  // Left: Brass Field Camera Tripod (x = -3.35, z = 59.15)
  const quayTripod = buildFoundryProp('tripod') || new THREE.Group();
  quayTripod.position.set(-3.35, QUAY_Y + 0.11, 59.15);
  quayTripod.rotation.y = 2.85;
  root.add(quayTripod);

  const quayTripodHit = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.2, 10), hitColliderMat);
  quayTripodHit.position.set(-3.35, QUAY_Y + 1.15, 59.15);
  registerInteract(quayTripodHit, {
    kind: 'tripod',
    anchor: new THREE.Vector3(-3.35, QUAY_Y + 2.25, 59.15),
    getWhisper: () => [
      '8x10 Brass Field Camera on Tripod',
      'Click for 23 GPU Shaders | Shift+Click or Hold to Expose Plate',
    ],
  });
  root.add(quayTripodHit);

  // Left-Center: Glowing Cyan Dispersion Prism (x = -1.45, z = 59.05)
  const quayPrism = buildFoundryProp('cyanPrism') || new THREE.Group();
  quayPrism.position.set(-1.45, QUAY_Y + 0.11, 59.05);
  root.add(quayPrism);

  const quayPrismHit = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.9, 10), hitColliderMat);
  quayPrismHit.position.set(-1.45, QUAY_Y + 1.0, 59.05);
  registerInteract(quayPrismHit, {
    kind: 'advance-knight-tour',
    anchor: new THREE.Vector3(-1.45, QUAY_Y + 1.95, 59.05),
    getWhisper: () => [
      `Ouarchpo Dispersion Prism (Room ${knightTourState.currentAddr}, ${knightTourState.visited.length}/12)`,
      'Click to Advance Legal 3x4 Knights-Tour Step',
    ],
  });
  root.add(quayPrismHit);

  // Right-Center: Walnut Atlantis Maquette Table + Floating Cyan 4-Ring Astrolabe Hologram (x = +1.95, z = 59.25)
  const maquetteGroup = new THREE.Group();
  maquetteGroup.position.set(1.95, QUAY_Y + 0.11, 59.25);
  maquetteGroup.rotation.y = -0.14;
  root.add(maquetteGroup);

  const baseTable = buildFoundryProp('maquetteTable');
  if (baseTable) {
    maquetteGroup.add(baseTable);
  }
  const miniRingsHolder = new THREE.Group();
  miniRingsHolder.position.set(0, 1.42, 0);
  maquetteGroup.add(miniRingsHolder);
  for (const mr of [0.14, 0.26, 0.38, 0.50]) {
    const miniTorus = new THREE.Mesh(
      new THREE.TorusGeometry(mr, 0.016, 8, 36),
      new THREE.MeshStandardMaterial({
        color: '#8ceaff',
        emissive: '#18b4ff',
        emissiveIntensity: 1.35,
        roughness: 0.2,
      })
    );
    miniTorus.rotation.x = Math.PI * 0.5;
    miniRingsHolder.add(miniTorus);
  }
  const miniDish = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.14, 12),
    mats.brushedBrass
  );
  miniDish.position.set(0, 0.10, -0.44);
  miniRingsHolder.add(miniDish);

  const maquetteHit = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.6, 1.6), hitColliderMat);
  maquetteHit.position.set(0, 0.85, 0);
  registerInteract(maquetteHit, {
    kind: 'overview-mode',
    anchor: new THREE.Vector3(2.25, QUAY_Y + 1.95, 59.25),
    getWhisper: () => [
      'Walnut Atlantis 4-Ring Maquette Table',
      'Click to Ascend to High Plato 4-Ring Overview (Key 2)',
    ],
  });
  maquetteGroup.add(maquetteHit);

  // Also place a second Maquette Table inside the Citadel Court (x = 4.6, z = 6.2)
  const citadelMaquette = buildFoundryProp('maquetteTable');
  if (citadelMaquette) {
    citadelMaquette.position.set(4.6, QUAY_Y, 6.2);
    root.add(citadelMaquette);
    const cmHit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.6), hitColliderMat);
    cmHit.position.set(4.6, QUAY_Y + 0.8, 6.2);
    registerInteract(cmHit, {
      kind: 'overview-mode',
      anchor: new THREE.Vector3(4.6, QUAY_Y + 1.85, 6.2),
      getWhisper: () => [
        'Citadel Survey Maquette Table',
        'Click for High Plato 4-Ring Overview (Key 2)',
      ],
    });
    root.add(cmHit);
  }

  // Carved Canal Dive Steps descending South Quay wall toward Verne's Nautilus (x = -5.6, z = 55.8)
  const diveStepsGroup = new THREE.Group();
  diveStepsGroup.position.set(-5.6, 0, 55.8);
  root.add(diveStepsGroup);
  for (let s = 0; s < 8; s++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 0.42), mats.limestone);
    tread.position.set(0, QUAY_Y - s * 0.22, -s * 0.36);
    diveStepsGroup.add(tread);
  }
  const diveStepsHit = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.8, 3.4), hitColliderMat);
  diveStepsHit.position.set(-5.6, QUAY_Y + 0.4, 54.8);
  registerInteract(diveStepsHit, {
    kind: 'dive-abyss',
    anchor: new THREE.Vector3(-5.6, QUAY_Y + 1.8, 54.8),
    getWhisper: () => [
      'South Canal Stone Dive Steps',
      'Click to Dive Past +4.00 m Datum & Nautilus to -38.0 m (Key 3)',
    ],
  });
  root.add(diveStepsHit);

  // Wrought-iron streetlamps along South Quay & Ring 1 Arcades (clear of Ring 1 Screen sightline!)
  for (const [lx, lz] of [[-4.85, 56.8], [7.2, 56.8], [-18.5, 54.0], [18.5, 54.0], [-8.8, 41.2], [9.0, 41.2]]) {
    const lamp = buildFoundryProp('ironStreetLamp', { height: 3.9 });
    if (lamp) {
      lamp.position.set(lx, QUAY_Y, lz);
      root.add(lamp);
    }
  }

  // P06 Marble Winged Stage Portal on South Quay East Wing (x = 8.4, z = 57.6 -> ../stage/#P06-S01)
  const surfWingPortal = new THREE.Group();
  surfWingPortal.position.set(8.4, QUAY_Y, 57.6);
  surfWingPortal.rotation.y = -0.36;
  root.add(surfWingPortal);
  {
    const pLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 3.4, 14), mats.limestone);
    pLeft.position.set(-1.1, 1.7, 0);
    const pRight = pLeft.clone();
    pRight.position.x = 1.1;
    const pArch = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.18, 10, 28, Math.PI), mats.kintsugi || mats.limestone);
    pArch.position.set(0, 3.4, 0);
    const pVeil = new THREE.Mesh(
      new THREE.PlaneGeometry(1.95, 3.35),
      new THREE.MeshBasicMaterial({ color: '#18b4ff', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    pVeil.position.set(0, 1.7, 0);
    surfWingPortal.add(pLeft, pRight, pArch, pVeil);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.8, 4.4, 1.4), hitColliderMat);
    hit.position.y = 2.2;
    registerInteract(hit, {
      kind: 'portal',
      href: '../stage/#P06-S01',
      anchor: new THREE.Vector3(8.4, QUAY_Y + 4.4, 57.6),
      getWhisper: () => ['P06 Marble Winged Gate Portal', 'Click to Enter Hero Stage (../stage/#P06-S01)'],
    });
    surfWingPortal.add(hit);
  }

  // -------------------------------------------------------------------------
  // 7. Two Riveted Iron Nautilus Submersibles (Inner Foreground Canal & Outer Canal)
  // -------------------------------------------------------------------------
  const innerNautilus = buildNautilusSubmersible(mats, 0.88);
  innerNautilus.group.position.set(-7.4, WATER_Y + 0.15, 48.2);
  innerNautilus.group.rotation.y = 0.16;
  root.add(innerNautilus.group);

  const innerNautilusHit = new THREE.Mesh(new THREE.BoxGeometry(15.5, 3.8, 4.2), hitColliderMat);
  innerNautilusHit.position.set(0, 1.1, 0);
  const innerNautilusAnchor = new THREE.Vector3(-7.4, WATER_Y + 2.8, 48.2);
  registerInteract(innerNautilusHit, {
    kind: 'dive-abyss',
    anchor: innerNautilusAnchor,
    getWhisper: () => [
      'Jules Verne Riveted Iron Nautilus (Inner Grand Canal)',
      'Click Brass Hatch to Dive to -38.0 m Oulipo Cathedral (Key 3)',
    ],
  });
  innerNautilus.group.add(innerNautilusHit);

  const outerNautilus = buildNautilusSubmersible(mats, 1.05);
  outerNautilus.group.position.set(0, WATER_Y + 0.18, 161.0);
  root.add(outerNautilus.group);

  // -------------------------------------------------------------------------
  // 8. Two Live Outdoor Surface Oulipo SCION Screening Surfaces
  //    (Ring 1 Canal Arcade Screen + Ring 2 Baltimere Harbor Quay Screen)
  // -------------------------------------------------------------------------
  const ring1Screen = createOulipoScreeningSurface({
    width: 6.2,
    height: 3.6,
    initialFilmId: 'boucle-la',
    autoExcerpt: true,
    frameStyle: 'brassLinen',
    bounceLight: true,
    bounceIntensity: 18,
  });
  ring1Screen.group.position.set(-13.8, QUAY_Y + 3.45, 41.2);
  ring1Screen.group.rotation.y = 0.24;
  root.add(ring1Screen.group);

  const ring1ScreenFilms = ['boucle-la', 'la-cite-raymond-queneau'];
  let ring1FilmIdx = 0;
  const ring1ScreenHit = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.2, 0.9), hitColliderMat);
  registerInteract(ring1ScreenHit, {
    kind: 'surface-screen-1',
    anchor: new THREE.Vector3(-11.8, QUAY_Y + 5.3, 41.2),
    getWhisper: () => {
      const st = ring1Screen.getState ? ring1Screen.getState() : {};
      return [
        `Ring 1 Canal Oulipo Screen (${st.film?.title || 'Boucle-la !'})`,
        'Click to Cycle Boucle-la ! / La Cite Raymond Queneau | Shift+Click Sound',
      ];
    },
  });
  ring1Screen.group.add(ring1ScreenHit);

  const ring2Screen = createOulipoScreeningSurface({
    width: 7.2,
    height: 4.1,
    initialFilmId: 'la-machine-a-tuer-le-temps',
    autoExcerpt: true,
    frameStyle: 'brassLinen',
    bounceLight: true,
  });
  ring2Screen.group.position.set(16.5, QUAY_Y + 3.35, 113.0);
  ring2Screen.group.rotation.y = -0.26;
  root.add(ring2Screen.group);

  const ring2ScreenFilms = ['la-machine-a-tuer-le-temps', 'recits-dellis-island'];
  let ring2FilmIdx = 0;
  const ring2ScreenHit = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.6, 0.9), hitColliderMat);
  registerInteract(ring2ScreenHit, {
    kind: 'surface-screen-2',
    anchor: new THREE.Vector3(16.5, QUAY_Y + 5.8, 113.0),
    getWhisper: () => {
      const st = ring2Screen.getState ? ring2Screen.getState() : {};
      return [
        `Baltimere Harbor Oulipo Screen (${st.film?.title || 'La Machine a tuer le temps'})`,
        'Click to Cycle La Machine / Recits dEllis Island | Shift+Click Cut B',
      ];
    },
  });
  ring2Screen.group.add(ring2ScreenHit);

  // -------------------------------------------------------------------------
  // 9. Ring 2 Baltimere Harbor Cranes, Wooden Canal Skiffs & Ring 3 WYGWYL Dish
  // -------------------------------------------------------------------------
  for (const [cx, cz, ry] of [
    [-26.0, 111.0, 0.22],
    [28.0, 110.5, -0.24],
    [-111.0, 22.0, 1.38],
    [111.0, -24.0, -1.42],
  ]) {
    const crane = buildHarborGantryCrane(mats);
    crane.position.set(cx, QUAY_Y, cz);
    crane.rotation.y = ry;
    root.add(crane);
  }

  const canalSkiffs = [];
  for (let i = 0; i < 10; i++) {
    const cb = CANAL_BANDS[i % CANAL_BANDS.length];
    const ang = (i / 10) * Math.PI * 2 + 0.42;
    if (Math.abs(Math.cos(ang)) < 0.14 || Math.abs(Math.sin(ang)) < 0.14) continue;
    const skiff = buildWoodenCanalSkiff(mats, i + 1);
    const r = cb.rMid + ((i % 2) - 0.5) * 3.8;
    skiff.position.set(Math.cos(ang) * r, WATER_Y, Math.sin(ang) * r);
    skiff.rotation.y = -ang;
    root.add(skiff);
    canalSkiffs.push({ mesh: skiff, baseY: WATER_Y, phase: i * 1.1 });
  }

  // Towering WYGWYL Radio-Telescope Observatory Dish on North Seawall (rising cleanly above the Citadel East roofline!)
  const wygwylDish = buildWygwylObservatoryDish(mats);
  wygwylDish.group.position.set(16.5, QUAY_Y, -168.0);
  wygwylDish.group.scale.set(1.45, 1.72, 1.45);
  root.add(wygwylDish.group);

  const dishHit = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 72, 14), hitColliderMat);
  dishHit.position.set(16.5, QUAY_Y + 36, -168.0);
  registerInteract(dishHit, {
    kind: 'walk-target',
    walkPos: new THREE.Vector3(12.0, QUAY_Y, -148.0),
    anchor: new THREE.Vector3(16.5, QUAY_Y + 62, -168.0),
    getWhisper: () => [
      'WYGWYL Radio-Telescope Observatory Dish (Ring 3 Seawall)',
      'Click to Swoop to North Outer Seawall Overlook',
    ],
  });
  root.add(dishHit);

  // -------------------------------------------------------------------------
  // 10. All 14 Poem Pavilions (P01..P14) Across Rings 1, 2, and 3
  // -------------------------------------------------------------------------
  const poemPavilions = new Map();
  for (const ps of POEM_PAVILION_SPECS) {
    const px = Math.sin(ps.angle) * ps.radius;
    const pz = Math.cos(ps.angle) * ps.radius;
    const pavGrp = new THREE.Group();
    pavGrp.position.set(px, QUAY_Y, pz);
    pavGrp.rotation.y = ps.angle + Math.PI;
    root.add(pavGrp);

    const pavBlock = buildFoundryBlock({
      width: 9.6,
      height: 10.8,
      depth: 7.4,
      variant: ps.variant,
      floors: 3,
      baySpacing: 2.8,
      fireEscape: ps.ring === 2,
      storefront: Number(ps.poem) % 2 === 0 ? 'cyan' : 'warm',
      awning: true,
      saltDatum: true,
      saltDatumY: SALT_DATUM_Y - QUAY_Y,
      allSides: true,
      seed: 500 + Number(ps.poem) * 13,
    });
    pavGrp.add(pavBlock);

    const stela = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.3),
      new THREE.MeshBasicMaterial({
        map: makePlaqueTexture(
          `POEM ${ps.poem} PAVILION | RING ${ps.ring}`,
          ps.title,
          `Oulipo Pairing: ${ps.filmId}`
        ),
      })
    );
    stela.position.set(0, 4.4, 3.82);
    pavGrp.add(stela);

    const approachVec = new THREE.Vector3(
      Math.sin(ps.angle) * (ps.radius - 9.5),
      QUAY_Y,
      Math.cos(ps.angle) * (ps.radius - 9.5)
    );
    const hit = new THREE.Mesh(new THREE.BoxGeometry(10.4, 11.4, 8.4), hitColliderMat);
    hit.position.y = 5.7;
    registerInteract(hit, {
      kind: 'poem-pavilion',
      poem: ps.poem,
      title: ps.title,
      filmId: ps.filmId,
      walkPos: approachVec,
      lookPos: new THREE.Vector3(px, QUAY_Y + 3.2, pz),
      anchor: new THREE.Vector3(px, QUAY_Y + 11.6, pz),
      getWhisper: () => [
        `Poem ${ps.poem} Pavilion - ${ps.title} (Ring ${ps.ring})`,
        'Click to Swoop to Street & Play Poem Duet',
      ],
    });
    pavGrp.add(hit);
    poemPavilions.set(ps.poem, { spec: ps, group: pavGrp, walkPos: approachVec });
  }

  // -------------------------------------------------------------------------
  // 11. Living Surface Citizens (V9 Poet Hero + 4 V9 Ring Citizens + 2 31-Part Cutout Figures)
  // -------------------------------------------------------------------------
  const surfaceCast = [];
  let surfacePoetHero = null;

  function spawnSurfaceV9({ id, role, archetype, name, x, z, ry, clip, wingsMode = 'off', glasses = false, prop = 'none', seed = 10 }) {
    const actorRoot = new THREE.Group();
    actorRoot.position.set(x, QUAY_Y + 0.11, z);
    actorRoot.rotation.y = ry;
    root.add(actorRoot);

    const actor = { id, name, root: actorRoot, v9: null, clip, groundY: QUAY_Y + 0.11, baseX: x, baseZ: z, seed };
    surfaceCast.push(actor);

    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.95, 10), hitColliderMat);
    hit.position.y = 0.98;
    registerInteract(hit, {
      kind: id === 'surface_poet_hero' ? 'surface-poet-hero' : 'surface-citizen',
      actor,
      anchor: new THREE.Vector3(x, QUAY_Y + 2.15, z),
      getWhisper: () =>
        id === 'surface_poet_hero'
          ? ['Winged V9 Poet Hero (Quay Maquette Inspector)', 'Click to Sing Poem 06 Duet & Evolve Marble/Angel Wings']
          : [`${name} (Atlantis Canal Citizen)`, 'Click for 2-Voice Codex Duet'],
    });
    actorRoot.add(hit);

    createHeroOrCastV9({
      THREE,
      loader: gltfLoader,
      role,
      archetype,
      wingsMode,
      glasses,
      prop,
      groundY: actor.groundY,
      initialClip: clip,
      bgLuminance: 0.22,
      seed,
    })
      .then((inst) => {
        if (!inst) return;
        inst.root.position.set(0, 0, 0);
        inst.root.rotation.set(0, 0, 0);
        actorRoot.add(inst.root);
        actor.v9 = inst;
        inst.setGroundY(actor.groundY);
      })
      .catch(() => {});

    return actor;
  }

  surfacePoetHero = spawnSurfaceV9({
    id: 'surface_poet_hero',
    role: 'poet_hero',
    archetype: 'adult_m',
    name: 'Atlantis Poet Hero',
    x: 3.35,
    z: 59.35,
    ry: -1.85,
    clip: 'fold-arms',
    wingsMode: 'marble',
    glasses: true,
    prop: 'none',
    seed: 601,
  });

  const bridgeCourier = spawnSurfaceV9({
    id: 'imani_quay',
    role: 'imani',
    archetype: 'adult_f',
    name: 'Imani (Canal Courier)',
    x: -0.95,
    z: 53.2,
    ry: 3.12,
    clip: 'walk',
    prop: 'parcel',
    seed: 602,
  });

  spawnSurfaceV9({
    id: 'bekele_quay',
    role: 'bekele',
    archetype: 'elder',
    name: 'Bekele (Bridgehead Keeper)',
    x: 0.72,
    z: 58.95,
    ry: 2.95,
    clip: 'listen',
    seed: 603,
  });

  spawnSurfaceV9({
    id: 'makeda_citadel',
    role: 'maren',
    archetype: 'adult_f',
    name: 'Makeda (Ouarchpo Archivist)',
    x: -4.2,
    z: 14.5,
    ry: 0.35,
    clip: 'idle-talking',
    prop: 'lantern',
    seed: 604,
  });

  // 31-Part Brass-Pivot Cutout Figures on Bridgehead & Winged Gate
  const surfaceCutouts = [];
  for (const cDef of [
    { variant: 'atlantis_gatekeeper', wingsMode: 'marble', x: 6.45, z: 57.45, ry: -0.35, clip: 'greet', label: '31-Part Brass-Pivot Atlantis Gatekeeper' },
    { variant: 'poet_tracksuit_31', wingsMode: 'angel', x: -2.15, z: 40.2, ry: 0.18, clip: 'idle', label: '31-Part Cutout Poet Twin (Citadel Quay)' },
  ]) {
    try {
      const cutInst = createArticulated31CutoutRig({
        THREE,
        variant: cDef.variant,
        showBrassPivots: true,
        wingsMode: cDef.wingsMode,
        glasses: true,
        groundY: QUAY_Y + 0.11,
        seed: 77,
      });
      if (cutInst && cutInst.root) {
        cutInst.root.position.set(cDef.x, 0, cDef.z);
        cutInst.root.rotation.y = cDef.ry;
        cutInst.playAction(cDef.clip);
        root.add(cutInst.root);
        surfaceCutouts.push(cutInst);

        const cHit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.85, 10), hitColliderMat);
        cHit.position.set(cDef.x, QUAY_Y + 1.0, cDef.z);
        registerInteract(cHit, {
          kind: 'cutout-figure',
          cutout: cutInst,
          anchor: new THREE.Vector3(cDef.x, QUAY_Y + 2.05, cDef.z),
          getWhisper: () => [cDef.label, 'Click to Evolve Wings & Brass-Pivot Pose'],
        });
        root.add(cHit);
      }
    } catch {}
  }

  // -------------------------------------------------------------------------
  // 12. Upgrade ALL 610 plan.json Word-Blocks into Foundry Masonry & Mullioned Buildings!
  //     (6 Merged UV-Tiled Masonry Batches + <10 Instanced Trim/Window/FireEscape Batches)
  // -------------------------------------------------------------------------
  const blocksHolder = new THREE.Group();
  root.add(blocksHolder);
  const blockPickMeshes = [];
  let trimSystem = null;

  const hoverBuildingHighlight = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({
      color: '#18b4ff',
      wireframe: true,
      transparent: true,
      opacity: 0.85,
    })
  );
  hoverBuildingHighlight.visible = false;
  root.add(hoverBuildingHighlight);

  const VARIANTS_CYCLE = ['brickRed', 'limestone', 'brickAmber', 'cantera', 'brickRed', 'slate', 'kintsugi'];

  function mapPlanRadiusToWorld(rPlan) {
    if (rPlan < 28.5) {
      // Ring 0 perimeter court blocks (r = 21..39m, outside the central 3x4 Knight's-Tour court!)
      const t = THREE.MathUtils.clamp((rPlan - 5.0) / 21.5, 0, 1);
      return 21.5 + t * 17.5;
    }
    if (rPlan < 39.5) {
      // Ring 1 (r = 62..89m, keeping 56..62m inner quay street clear!)
      const t = THREE.MathUtils.clamp((rPlan - 30.5) / 7.2, 0, 1);
      return 63.0 + t * 25.5;
    }
    if (rPlan < 50.5) {
      // Ring 2 (r = 114..150m)
      const t = THREE.MathUtils.clamp((rPlan - 41.5) / 7.2, 0, 1);
      return 114.5 + t * 35.0;
    }
    // Ring 3 (r = 173..215m): distribute outer Magic Ride blocks around the grand outer seawall!
    const t = THREE.MathUtils.clamp((rPlan - 53.5) / 27.0, 0, 1);
    return 173.5 + t * 41.0;
  }

  function populatePlanBlocks(plan) {
    if (!plan || !Array.isArray(plan.blocks)) return;
    while (blocksHolder.children.length) {
      blocksHolder.remove(blocksHolder.children[0]);
    }
    blockPickMeshes.length = 0;

    const geosByVariant = {
      brickRed: [],
      brickAmber: [],
      limestone: [],
      cantera: [],
      slate: [],
      kintsugi: [],
    };
    const saltGeos = [];
    const buildingSpecs = [];
    const dummyMat4 = new THREE.Matrix4();
    const dummyQuat = new THREE.Quaternion();
    const dummyEuler = new THREE.Euler();
    const dummyScale = new THREE.Vector3(1, 1, 1);
    const dummyPos = new THREE.Vector3();

    for (let idx = 0; idx < plan.blocks.length; idx++) {
      const b = plan.blocks[idx];
      const gm = b.geom;
      if (!gm) continue;

      let wx = 0;
      let wz = 0;
      let bw = 6.4;
      let bd = 6.2;
      let rotY = 0;

      if (gm.kind === 'arc') {
        const rPlan = (gm.r1 + gm.r2) * 0.5;
        const wr = mapPlanRadiusToWorld(rPlan);
        const aMid = gm.a1 + gm.da * 0.5;
        wx = Math.cos(aMid) * wr;
        wz = Math.sin(aMid) * wr;
        bw = THREE.MathUtils.clamp(Math.abs(gm.da) * wr * 0.92, 4.8, 16.5);
        bd = THREE.MathUtils.clamp((gm.r2 - gm.r1) * 3.2, 5.2, 9.2);
        rotY = -aMid + Math.PI * 0.5;
      } else {
        // Poem 10 Magic Ride outer seawall arc distribution so Ring 3 is a complete 360-deg inhabited seawall!
        const rPlan = Math.hypot(gm.x, gm.y);
        const wr = mapPlanRadiusToWorld(rPlan);
        const ang = ((idx * 0.6180339887) % 1.0) * Math.PI * 2;
        wx = Math.cos(ang) * wr;
        wz = Math.sin(ang) * wr;
        bw = THREE.MathUtils.clamp(gm.w * 3.8, 5.6, 15.0);
        bd = THREE.MathUtils.clamp(gm.h * 9.5, 5.6, 9.6);
        rotY = -ang + Math.PI * 0.5;
      }

      // Keep the 4 Radial Bridge Boulevards (|x| < 5.8 or |z| < 5.8), Hero Citadel South Facade,
      // South Quay Belvedere, and North WYGWYL Dish footprint completely unobstructed!
      if (Math.abs(wx) < 6.4 || Math.abs(wz) < 6.4) continue;
      if (wz > 23.0 && wz < 68.0 && Math.abs(wx) < 28.0) continue;
      if (Math.hypot(wx, wz) < 22.5) continue;
      if (Math.hypot(wx - 16.5, wz + 168.0) < 25.0) continue;

      const dur = Math.max(0.4, (b.e || 1.5) - (b.s || 0));
      const bh = b.pub
        ? THREE.MathUtils.clamp(10.8 + (idx % 4) * 1.9, 10.8, 17.6)
        : THREE.MathUtils.clamp(7.4 + dur * 1.15 + (idx % 3) * 1.5, 7.4, 15.8);

      const variant = b.pub
        ? (idx % 3 === 0 ? 'kintsugi' : 'limestone')
        : VARIANTS_CYCLE[(Number(b.num || 6) + idx) % VARIANTS_CYCLE.length];

      const storefront = idx % 3 === 0 ? 'cyan' : (idx % 3 === 1 ? 'warm' : 'none');
      const fireEscape = (variant === 'brickRed' || variant === 'brickAmber' || variant === 'slate') && idx % 2 === 0;

      const boxGeo = createTiledBoxGeometry(bw, bh, bd, 4.2);
      dummyPos.set(wx, QUAY_Y + bh * 0.5, wz);
      dummyEuler.set(0, rotY, 0);
      dummyQuat.setFromEuler(dummyEuler);
      dummyMat4.compose(dummyPos, dummyQuat, dummyScale);
      boxGeo.applyMatrix4(dummyMat4);
      geosByVariant[variant].push(boxGeo);

      // Chalked +4.00m Salt Flood-Datum collar on Ring 0/1/2 canal-facing buildings
      const rDist = Math.hypot(wx, wz);
      if (rDist < 160 && idx % 2 === 0) {
        const saltGeo = new THREE.BoxGeometry(bw + 0.16, 0.13, bd + 0.16);
        dummyPos.set(wx, SALT_DATUM_Y, wz);
        dummyMat4.compose(dummyPos, dummyQuat, dummyScale);
        saltGeo.applyMatrix4(dummyMat4);
        saltGeos.push(saltGeo);
      }

      buildingSpecs.push({
        x: wx,
        y: QUAY_Y,
        z: wz,
        width: bw,
        height: bh,
        depth: bd,
        rotY,
        variant,
        storefront,
        fireEscape,
      });

      // Lightweight invisible raycast collider so hovering/tapping any of the 610 word-blocks reads its Poem & line!
      const pick = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), hitColliderMat);
      pick.position.set(wx, QUAY_Y + bh * 0.5, wz);
      pick.rotation.y = rotY;
      pick.userData.block = b;
      pick.userData.dims = { bw, bh, bd, wx, wz, rotY };
      blocksHolder.add(pick);
      blockPickMeshes.push(pick);
    }

    for (const [varKey, list] of Object.entries(geosByVariant)) {
      if (!list.length) continue;
      const merged = mergeBufferGeometriesSimple(list);
      const mesh = new THREE.Mesh(merged, mats[varKey] || mats.brickRed);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      blocksHolder.add(mesh);
    }

    if (saltGeos.length) {
      const mergedSalt = mergeBufferGeometriesSimple(saltGeos);
      const saltMesh = new THREE.Mesh(mergedSalt, saltChalkMat);
      blocksHolder.add(saltMesh);
    }

    if (buildingSpecs.length) {
      trimSystem = buildBatchWindowAndTrimSystem(buildingSpecs, { materials: mats });
      if (trimSystem) {
        blocksHolder.add(trimSystem);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 13. Walkable Ground Height & Canal/Bridge Collision Query
  // -------------------------------------------------------------------------
  function isPointOnBridge(x, z, r) {
    for (const bs of bridgeSpecs) {
      if (r >= bs.rIn && r <= bs.rOut) {
        if (bs.card.dx === 0 && Math.sign(z) === bs.card.dz && Math.abs(x) <= bs.halfWidth) return true;
        if (bs.card.dz === 0 && Math.sign(x) === bs.card.dx && Math.abs(z) <= bs.halfWidth) return true;
      }
    }
    return false;
  }

  function isWalkable(x, z) {
    const r = Math.hypot(x, z);
    if (r > 218.5) return false;
    for (const cb of CANAL_BANDS) {
      if (r > cb.rIn + 0.35 && r < cb.rOut - 0.35) {
        return isPointOnBridge(x, z, r);
      }
    }
    // Citadel South Facade solid wings at z in [27.5..38.0], |x| > 2.15 (center gateway |x| <= 2.15 is open!)
    if (z > 27.6 && z < 38.2 && Math.abs(x) > 2.15 && Math.abs(x) < 22.8) {
      return false;
    }
    return true;
  }

  function getGroundElevation(x, z) {
    const r = Math.hypot(x, z);
    for (const bs of bridgeSpecs) {
      if (r >= bs.rIn && r <= bs.rOut) {
        const onSpan =
          (bs.card.dx === 0 && Math.sign(z) === bs.card.dz && Math.abs(x) <= bs.halfWidth) ||
          (bs.card.dz === 0 && Math.sign(x) === bs.card.dx && Math.abs(z) <= bs.halfWidth);
        if (onSpan) {
          const t = THREE.MathUtils.clamp((r - bs.rIn) / Math.max(1, bs.rOut - bs.rIn), 0, 1);
          return QUAY_Y + Math.sin(t * Math.PI) * 1.22;
        }
      }
    }
    if (z > 55.8 && z < 59.4 && Math.abs(x) < 14.0) {
      return QUAY_Y + 0.11;
    }
    return QUAY_Y;
  }

  // -------------------------------------------------------------------------
  // 14. Per-Frame Animation Update (Canals, Nautilus Patrol, Screens, Cast, Dish)
  // -------------------------------------------------------------------------
  function update(dt, nowSec, cameraPos) {
    // Shimmering concentric canal water drift
    canalAnim.map.offset.x = (nowSec * 0.012) % 1;
    canalAnim.map.offset.y = (nowSec * 0.008) % 1;
    canalAnim.bumpMap.offset.x = -(nowSec * 0.018) % 1;
    canalAnim.bumpMap.offset.y = (nowSec * 0.014) % 1;

    // Citadel doorway open/close sync
    const targetDoorRot = pilot.doorOpen ? 1.28 : 0.0;
    citadelDoorLeft.rotation.y += (targetDoorRot - citadelDoorLeft.rotation.y) * Math.min(1, dt * 6);
    citadelDoorRight.rotation.y += (-targetDoorRot - citadelDoorRight.rotation.y) * Math.min(1, dt * 6);

    // Inner Canal Nautilus gentle foreground patrol (-11.5m .. +11.5m along the curved r=48.5m South Canal!)
    const swayAng = Math.PI * 0.5 + 0.15 + Math.sin(nowSec * 0.18) * 0.16;
    const nX = Math.cos(swayAng) * 48.5;
    const nZ = Math.sin(swayAng) * 48.5;
    innerNautilus.group.position.set(nX, WATER_Y + 0.16 + Math.sin(nowSec * 0.9) * 0.08, nZ);
    const velSign = Math.cos(nowSec * 0.18) >= 0 ? 1 : -1;
    innerNautilus.group.rotation.y = -swayAng + (velSign > 0 ? 0 : Math.PI);
    innerNautilus.hatchWheel.rotation.y = nowSec * 0.6;
    innerNautilusAnchor.set(nX, WATER_Y + 2.8, nZ);

    // Outer Canal Nautilus continuous patrol at r = 161m
    const outAng = nowSec * 0.035;
    outerNautilus.group.position.set(
      Math.cos(outAng) * 161.0,
      WATER_Y + 0.18 + Math.sin(nowSec * 0.75) * 0.1,
      Math.sin(outAng) * 161.0
    );
    outerNautilus.group.rotation.y = -outAng;

    // Gentle canal skiff bobbing
    for (const sk of canalSkiffs) {
      sk.mesh.position.y = sk.baseY + Math.sin(nowSec * 1.4 + sk.phase) * 0.05;
      sk.mesh.rotation.z = Math.sin(nowSec * 1.1 + sk.phase) * 0.035;
    }

    // Miniature Atlantis maquette slow orbital shimmer + WYGWYL dish slow sky scan
    miniRingsHolder.rotation.y = nowSec * 0.25;
    wygwylDish.dishPivot.rotation.y = Math.sin(nowSec * 0.14) * 0.28;

    // Update live Oulipo SCION surface screens
    if (ring1Screen && typeof ring1Screen.update === 'function') {
      ring1Screen.update(dt, nowSec);
    }
    if (ring2Screen && typeof ring2Screen.update === 'function') {
      ring2Screen.update(dt, nowSec);
    }

    if (knightTourState.illegalFlashAddr !== null && nowSec >= knightTourState.illegalFlashUntil) {
      knightTourState.illegalFlashAddr = null;
      syncKnightRoomVisuals(nowSec);
    }

    // Bridge courier gentle stroll along South Bridge + V9 gaze update
    if (bridgeCourier) {
      const tWalk = (Math.sin(nowSec * 0.42) + 1) * 0.5;
      const cz = THREE.MathUtils.lerp(44.5, 55.2, tWalk);
      const dir = Math.cos(nowSec * 0.42) >= 0 ? 0.0 : Math.PI;
      bridgeCourier.root.position.z = cz;
      bridgeCourier.root.position.y = getGroundElevation(-0.95, cz);
      bridgeCourier.root.rotation.y = dir;
      if (bridgeCourier.v9) {
        bridgeCourier.v9.setGroundY(bridgeCourier.root.position.y);
        bridgeCourier.v9.setMoveSpeed(1.15);
      }
    }

    for (const ac of surfaceCast) {
      if (ac.v9) {
        ac.v9.update(dt, {
          autoLocomotion: ac.id === 'imani_quay',
          moveSpeed: ac.id === 'imani_quay' ? 1.15 : 0,
          lookTargetVec3: cameraPos,
          wingFlapBoost: ac.id === 'surface_poet_hero' ? 0.22 : 0,
        });
      }
    }

    for (const cut of surfaceCutouts) {
      if (cut && typeof cut.update === 'function') {
        cut.update(dt, { lookTargetVec3: cameraPos, wingFlapBoost: 0.18 });
      }
    }
  }

  function handleSurfaceScreenInteract(which, shiftKey) {
    if (which === 1) {
      if (shiftKey && ring1Screen.toggleSound) {
        ring1Screen.toggleSound();
      } else {
        ring1FilmIdx = (ring1FilmIdx + 1) % ring1ScreenFilms.length;
        ring1Screen.selectFilm?.(ring1ScreenFilms[ring1FilmIdx]);
      }
    } else {
      if (shiftKey && ring2Screen.setConstraintMode) {
        const cur = ring2Screen.getState?.()?.constraintMode || 'excerpt';
        ring2Screen.setConstraintMode(cur === 'cut-b' ? 'excerpt' : 'cut-b');
      } else {
        ring2FilmIdx = (ring2FilmIdx + 1) % ring2ScreenFilms.length;
        ring2Screen.selectFilm?.(ring2ScreenFilms[ring2FilmIdx]);
      }
    }
  }

  function advanceCanonicalKnightStep() {
    const curIdx = KNIGHTS_TOUR_3X4.indexOf(knightTourState.currentAddr);
    const nextAddr = KNIGHTS_TOUR_3X4[(curIdx + 1) % KNIGHTS_TOUR_3X4.length];
    if (nextAddr === 11 && knightTourState.visited.length >= 12) {
      knightTourState.visited = [11];
      knightTourState.currentAddr = 11;
      syncKnightRoomVisuals(performance.now() * 0.001);
      return { ok: true, legal: true, reset: true, currentAddr: 11 };
    }
    return stepKnightTour(nextAddr);
  }

  return {
    root,
    interactMeshes,
    ringPickMeshes,
    blockPickMeshes,
    poemPavilions,
    knightTourState,
    knightRoomsByAddr,
    stepKnightTour,
    advanceCanonicalKnightStep,
    populatePlanBlocks,
    isWalkable,
    getGroundElevation,
    hoverBuildingHighlight,
    ring1Screen,
    ring2Screen,
    handleSurfaceScreenInteract,
    get surfacePoetHero() {
      return surfacePoetHero;
    },
    surfaceCast,
    surfaceCutouts,
    innerNautilus,
    wygwylDish,
    update,
  };
}
