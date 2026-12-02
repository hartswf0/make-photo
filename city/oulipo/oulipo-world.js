// Oulipo SCION - Atlantean Screening Courtyard (/city/oulipo/)
// 100% Pure Diegetic In-World 3D UI on initial load (Tab or 2-finger tap opens PAELEO SCION Operator Sheet).
// Built to the 06_foundry_portrait.jpg benchmark with shared-foundry-kit.js, CityShaderPipeline (WEAVE mode 15),
// Anny V9 104-bone cast + 31-part cutout rig, live 25-film Oulipo SCION screening surface, and 3x4 Ouarchpo Knight's Tour.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import {
  getFoundryMaterialsSync,
  loadFoundryLibrary,
  buildFoundryBlock,
  createWetPuddleMaterial,
  buildFoundryProp,
} from '../shared-foundry-kit.js';
import {
  mountWebGLShaderSuite,
  createWorldPortalAndTripod,
  projectWorldLabel,
  loadPilotState,
  savePilotState,
  applyPilotUrlHash,
} from '../shader-suite-bar.js';
import { CityShaderPipeline } from '../shaders.js';
import { CityAudioEngine } from '../audio.js';
import {
  createHeroOrCastV9,
  evolveHeroPhenotype,
} from '../hero-build/anny-hero-v9.js';
import {
  createArticulated31CutoutRig,
} from '../hero-build/cutout-31-rig.js';
import {
  isCoarseMobile,
  getMobilePixelRatio,
  fitCameraForViewport,
  raycastWithTouchSlop,
  mountMobileTouchRig,
} from '../mobile-touch.js';
import {
  OULIPO_FILMS,
  OUXPO_WORKSHOPS,
  OULIPO_PROMPTS,
  KNIGHTS_TOUR_3X4,
  KNIGHTS_TOUR_ROOMS,
  OULIPO_TALLY,
  isLegalKnightMove,
  validateKnightsTour,
  getOulipoFilm,
} from './oulipo-catalogue.js';
import {
  createOulipoScreeningSurface,
} from './oulipo-player.js';

const $ = (id) => document.getElementById(id);
applyPilotUrlHash();

const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

// Warm up high-res library.webp masonry atlas asynchronously (zero blocking)
loadFoundryLibrary().catch(() => {});

// ---------------------------------------------------------------------------
// 1. WebGL Renderer, Vivid Cobalt-Cerulean Sky & Dual-Temperature Lighting
// ---------------------------------------------------------------------------
const wrap = $('canvas-wrap');
const whisperEl = $('world-whisper');
const scionSheetEl = $('scion-sheet');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(getMobilePixelRatio(2, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c1f38');
scene.fog = new THREE.FogExp2('#112844', 0.0058);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.12, 320);
camera.rotation.order = 'YXZ';

let fovZoomFactor = 1.0;
function syncCameraViewport() {
  const fit = fitCameraForViewport(camera, 48 * fovZoomFactor, 70 * fovZoomFactor, renderer.domElement);
  return fit;
}
syncCameraViewport();

// Sky Dome matching 06_foundry_portrait.jpg cobalt-cerulean sky band
const skyCanvas = document.createElement('canvas');
skyCanvas.width = 64;
skyCanvas.height = 256;
function paintSkyDome(topHex, midHex, horHex) {
  const ctx = skyCanvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, topHex);
  g.addColorStop(0.52, midHex);
  g.addColorStop(1, horHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
}
paintSkyDome('#0c1f38', '#22649e', '#6cb4dc');
const skyTex = new THREE.CanvasTexture(skyCanvas);
skyTex.colorSpace = THREE.SRGBColorSpace;
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(230, 28, 18),
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false })
);
scene.add(skyDome);

const hemiLight = new THREE.HemisphereLight('#cce4fc', '#4e3b2e', 1.42);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#ffdcb8', 2.52);
sunLight.position.set(-24, 38, 28);
sunLight.castShadow = true;
const shadowSz = isCoarseMobile() ? 1024 : 2048;
sunLight.shadow.mapSize.set(shadowSz, shadowSz);
Object.assign(sunLight.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 2, far: 120 });
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const worldRoot = new THREE.Group();
scene.add(worldRoot);

const mats = getFoundryMaterialsSync();
const hitInvisibleMat = new THREE.MeshBasicMaterial({ visible: false });
const interactiveTargets = [];

function registerTarget(mesh, data) {
  mesh.userData.oulipoTarget = data;
  interactiveTargets.push(mesh);
  return mesh;
}

// ---------------------------------------------------------------------------
// 2. Wet Cobblestone Courtyard + Granite Terrace Curb & #18b4ff Cyan Conduit
// ---------------------------------------------------------------------------
const wetCobbleMat = createWetPuddleMaterial({
  repeatX: 14,
  repeatY: 14,
  baseColor: 0x111722,
  dryRoughness: 0.86,
  puddleRoughness: 0.04,
  cobble: true,
  seed: 7,
});

const courtyardFloor = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), wetCobbleMat);
courtyardFloor.rotation.x = -Math.PI * 0.5;
courtyardFloor.position.y = 0.0;
courtyardFloor.receiveShadow = true;
worldRoot.add(courtyardFloor);

// Raised Granite Screening Terrace Apron (z = -7.8 to -3.05, y = 0.10)
const terraceGraniteMat = new THREE.MeshStandardMaterial({
  color: '#7c766c',
  roughness: 0.84,
  metalness: 0.04,
});
const curbStoneMat = new THREE.MeshStandardMaterial({
  color: '#9e9588',
  roughness: 0.74,
  metalness: 0.06,
});
const cyanConduitMat = new THREE.MeshStandardMaterial({
  color: '#18b4ff',
  emissive: '#18b4ff',
  emissiveIntensity: 1.55,
  roughness: 0.18,
  metalness: 0.2,
});

const terraceSlab = new THREE.Mesh(new THREE.BoxGeometry(25.6, 0.12, 4.9), terraceGraniteMat);
terraceSlab.position.set(0, 0.04, -5.5);
terraceSlab.receiveShadow = true;
worldRoot.add(terraceSlab);

const curbNose = new THREE.Mesh(new THREE.BoxGeometry(25.8, 0.14, 0.24), curbStoneMat);
curbNose.position.set(0, 0.05, -3.02);
curbNose.receiveShadow = true;
worldRoot.add(curbNose);

// Signature 06_foundry_portrait.jpg horizontal glowing cyan optical conduit at curb step
const curbCyanLine = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.032, 0.095), cyanConduitMat);
curbCyanLine.position.set(0, 0.118, -2.92);
worldRoot.add(curbCyanLine);

// ---------------------------------------------------------------------------
// 3. Three-Sided Weathered Red-Brick & Carved-Limestone Foundry Courtyard
// ---------------------------------------------------------------------------
function groundAndAlignBlock(block, targetX, targetY, targetFrontZ, yawRad = 0) {
  block.rotation.y = yawRad;
  block.position.set(0, 0, 0);
  block.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(block);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const yOffset = Number.isFinite(box.min.y) ? -box.min.y : 0;
  block.position.set(targetX - center.x, targetY + yOffset, targetFrontZ);
  return { box, size, center };
}

// Back (North) Hero Screening Facade (4 stories + carved dentil cornice + vivid cobalt sky band)
const northBlock = buildFoundryBlock({
  width: 24.8,
  height: 12.2,
  depth: 8.4,
  variant: 'brickRed',
  floors: 4,
  baySpacing: 3.4,
  fireEscape: true,
  storefront: 'cyan',
  awning: true,
  saltDatum: true,
  saltDatumY: 4.0,
  seed: 11,
});
groundAndAlignBlock(northBlock, 0, 0.10, -12.35, 0);
worldRoot.add(northBlock);

// Left (West) Brick-Amber Courtyard Wing facing +X
const westBlock = buildFoundryBlock({
  width: 19.2,
  height: 11.8,
  depth: 7.4,
  variant: 'brickAmber',
  floors: 4,
  baySpacing: 3.4,
  fireEscape: true,
  storefront: 'cyan',
  awning: false,
  saltDatum: true,
  saltDatumY: 4.0,
  seed: 23,
});
groundAndAlignBlock(westBlock, -15.8, 0.0, 0.8, Math.PI * 0.5);
worldRoot.add(westBlock);

// Right (East) Red-Brick Courtyard Wing facing -X with warm projectionist windows
const eastBlock = buildFoundryBlock({
  width: 19.2,
  height: 12.0,
  depth: 7.4,
  variant: 'brickRed',
  floors: 4,
  baySpacing: 3.4,
  fireEscape: true,
  storefront: 'warm',
  awning: true,
  saltDatum: true,
  saltDatumY: 4.0,
  seed: 37,
});
groundAndAlignBlock(eastBlock, 15.8, 0.0, 0.8, -Math.PI * 0.5);
worldRoot.add(eastBlock);

// Hero Architectural Accents matching 06_foundry_portrait.jpg:
// Left #18b4ff Cyan Ticket-Vitrine Storefront + Right #ff9c42 Projectionist Window & #ff3d8a Magenta Neon Bounce
const vitrineGroup = new THREE.Group();
vitrineGroup.position.set(-7.8, 0.10, -8.05);
{
  const surround = new THREE.Mesh(new THREE.BoxGeometry(3.5, 3.3, 0.34), mats.limestone);
  surround.position.set(0, 1.65, 0);
  vitrineGroup.add(surround);

  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.96, 2.68),
    new THREE.MeshStandardMaterial({
      color: '#56d2ff',
      emissive: '#18b4ff',
      emissiveIntensity: 1.75,
      roughness: 0.16,
      metalness: 0.1,
    })
  );
  glassPane.position.set(0, 1.62, 0.18);
  vitrineGroup.add(glassPane);

  // Dark wrought-iron vertical mullions across cyan vitrine
  for (const mx of [-0.74, 0, 0.74]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.7, 0.08), mats.wroughtIron);
    bar.position.set(mx, 1.62, 0.20);
    vitrineGroup.add(bar);
  }

  const vitrineHit = new THREE.Mesh(new THREE.BoxGeometry(3.5, 3.3, 0.8), hitInvisibleMat);
  vitrineHit.position.set(0, 1.65, 0.2);
  registerTarget(vitrineHit, {
    action: 'open-sheet',
    view: 'films',
    anchor: new THREE.Vector3(0, 3.1, 0.25),
    getWhisper: () => 'Oulipo Ticket Guichet (25 Films / 9 Passed) - tap to open Screening Room',
  });
  vitrineGroup.add(vitrineHit);
}
worldRoot.add(vitrineGroup);

const leftCyanLight = new THREE.PointLight(0x18b4ff, 34, 21, 1.55);
leftCyanLight.position.set(-7.4, 2.1, -5.2);
worldRoot.add(leftCyanLight);

// Right-side Warm Projectionist Booth Window (#ff9c42) + Magenta Ouxpo Neon Bounce (#ff3d8a)
const rightAccentGroup = new THREE.Group();
rightAccentGroup.position.set(8.2, 0.10, -8.05);
{
  const boothFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.1, 0.3), mats.limestone);
  boothFrame.position.set(-0.6, 4.55, 0);
  rightAccentGroup.add(boothFrame);

  const boothGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 1.68),
    new THREE.MeshStandardMaterial({
      color: '#ffd699',
      emissive: '#ff9c42',
      emissiveIntensity: 1.65,
      roughness: 0.2,
    })
  );
  boothGlass.position.set(-0.6, 4.55, 0.165);
  rightAccentGroup.add(boothGlass);

  const neonTube = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.45, 0.14),
    new THREE.MeshStandardMaterial({
      color: '#ff7eb3',
      emissive: '#ff3d8a',
      emissiveIntensity: 2.25,
      roughness: 0.15,
    })
  );
  neonTube.position.set(1.55, 3.55, 0.35);
  rightAccentGroup.add(neonTube);
}
worldRoot.add(rightAccentGroup);

const rightAmberLight = new THREE.PointLight(0xff9c42, 26, 18, 1.6);
rightAmberLight.position.set(7.4, 4.2, -5.1);
worldRoot.add(rightAmberLight);

const rightMagentaLight = new THREE.PointLight(0xff3d8a, 30, 17, 1.55);
rightMagentaLight.position.set(9.6, 3.4, -4.8);
worldRoot.add(rightMagentaLight);

// Distant Monumental WEAVE / Atlantean Observatory Relay Dish Silhouette
{
  const dishGroup = new THREE.Group();
  dishGroup.position.set(6.8, 21.5, -34);
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 1.55, 18, 10),
    new THREE.MeshStandardMaterial({ color: '#1a2f4a', roughness: 0.68, metalness: 0.38 })
  );
  mast.position.y = -6;
  dishGroup.add(mast);
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(8.2, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
    new THREE.MeshStandardMaterial({ color: '#244264', roughness: 0.52, metalness: 0.35, side: THREE.DoubleSide })
  );
  dish.rotation.x = Math.PI * 0.62;
  dishGroup.add(dish);
  const feed = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), cyanConduitMat);
  feed.position.set(0, 1.9, 4.4);
  dishGroup.add(feed);
  worldRoot.add(dishGroup);
}

// ---------------------------------------------------------------------------
// 4. Hero 7.6m x 4.5m Oulipo SCION Linen Screen + Flanking Cut-A / Cut-B Wings
// ---------------------------------------------------------------------------
const heroScreen = createOulipoScreeningSurface({
  width: 7.6,
  height: 4.5,
  initialFilmId: 'boucle-la',
  autoExcerpt: true,
  frameStyle: 'brassLinen',
  bounceLight: true,
  bounceIntensity: 32,
  beamLength: 8.6,
});
heroScreen.group.position.set(0, 4.05, -5.82);
worldRoot.add(heroScreen.group);

registerTarget(heroScreen.screenMesh, {
  action: 'hero-screen',
  anchor: new THREE.Vector3(0, 2.55, 0.15),
  getWhisper: () => {
    const st = heroScreen.getState();
    return `${st.film.title} (${st.film.workshop}) [${st.constraintMode.toUpperCase()}] - tap next film, hold for sound`;
  },
});

// Left Wing Screen: Cut A / Pool Order Comparison
const leftCutAScreen = createOulipoScreeningSurface({
  width: 3.1,
  height: 1.92,
  initialFilmId: 'la-machine-a-tuer-le-temps',
  autoExcerpt: true,
  initialConstraintMode: 'cut-a',
  bounceLight: false,
  showBeam: false,
});
leftCutAScreen.group.position.set(-6.25, 3.05, -4.95);
leftCutAScreen.group.rotation.y = 0.28;
worldRoot.add(leftCutAScreen.group);

registerTarget(leftCutAScreen.screenMesh, {
  action: 'compare-cut-a',
  anchor: new THREE.Vector3(0, 1.25, 0.1),
  getWhisper: () => 'Cut A Monitor (Pool Order [1-2-3-4]) - tap to load Cut A on main screen',
});

// Right Wing Screen: Cut B / Soundtrack B Comparison
const rightCutBScreen = createOulipoScreeningSurface({
  width: 3.1,
  height: 1.92,
  initialFilmId: 'la-cite-raymond-queneau',
  autoExcerpt: true,
  initialConstraintMode: 'cut-b',
  bounceLight: false,
  showBeam: false,
});
rightCutBScreen.group.position.set(6.25, 3.05, -4.95);
rightCutBScreen.group.rotation.y = -0.28;
worldRoot.add(rightCutBScreen.group);

registerTarget(rightCutBScreen.screenMesh, {
  action: 'compare-cut-b',
  anchor: new THREE.Vector3(0, 1.25, 0.1),
  getWhisper: () => 'Cut B / Stem B Monitor (Re-slotted Pool [4-2-1-3]) - tap to switch constraint on main screen',
});

// ---------------------------------------------------------------------------
// 5. Interactive 3x4 Ouarchpo Knight's-Tour Courtyard Mosaic (r1c1 .. r3c4)
// ---------------------------------------------------------------------------
const mosaicGroup = new THREE.Group();
mosaicGroup.position.set(0, 0.0, 0.35);
worldRoot.add(mosaicGroup);

const SLAB_SPACING_X = 2.08;
const SLAB_SPACING_Z = 1.88;
const SLAB_W = 1.78;
const SLAB_D = 1.60;

const slabByAddr = new Map();
let tourPath = [11, 23, 31, 12]; // Initial 4 legal steps lit on frame 1
let illegalFlash = null; // { fromAddr, toAddr, untilMs, reason }
let lastSteppedSlabAddr = 12;

let tourAudioCtx = null;
function playKnightTone(stepIndex, isIllegal = false) {
  if (typeof window === 'undefined') return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    if (!tourAudioCtx) tourAudioCtx = new Ctx();
    if (tourAudioCtx.state === 'suspended') tourAudioCtx.resume().catch(() => {});
    const now = tourAudioCtx.currentTime;
    const osc = tourAudioCtx.createOscillator();
    const gain = tourAudioCtx.createGain();
    if (isIllegal) {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(104, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.28);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    } else {
      const pentatonic = [220, 247.5, 277.2, 330, 370, 440, 495, 554.4, 659.3, 740, 880, 987.8];
      const freq = pentatonic[Math.min(pentatonic.length - 1, Math.max(0, stepIndex))];
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    }
    osc.connect(gain);
    gain.connect(tourAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.44);
  } catch {
    // Ignore audio context restrictions prior to gesture
  }
}

function slabLocalPos(row, col) {
  return new THREE.Vector3(
    (col - 2.5) * SLAB_SPACING_X,
    0.032,
    (row - 2.0) * SLAB_SPACING_Z
  );
}

function paintSlabTexture(entry, stateKind, visitOrder) {
  const { ctx, canvas, room } = entry;
  const w = canvas.width;
  const h = canvas.height;

  if (stateKind === 'illegal') {
    ctx.fillStyle = '#3d1014';
  } else if (stateKind === 'current') {
    ctx.fillStyle = '#0c3554';
  } else if (stateKind === 'visited') {
    ctx.fillStyle = '#102942';
  } else {
    ctx.fillStyle = '#25282e';
  }
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle =
    stateKind === 'illegal'
      ? '#ff453a'
      : stateKind === 'current'
        ? '#5ce1ff'
        : stateKind === 'visited'
          ? '#18b4ff'
          : '#8e8678';
  ctx.lineWidth = stateKind === 'current' || stateKind === 'illegal' ? 8 : 4;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = stateKind === 'illegal' ? '#ff8a80' : '#d4b276';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`${room.code.toUpperCase()} [${room.addr}]`, 22, 42);

  ctx.fillStyle = '#f4ede0';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(room.program.slice(0, 16), 22, 88);

  ctx.fillStyle = stateKind === 'visited' || stateKind === 'current' ? '#8fe4ff' : 'rgba(244,237,224,0.68)';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText(room.seedObject.slice(0, 20), 22, 126);

  const badge =
    stateKind === 'illegal'
      ? 'ILLEGAL STEP!'
      : visitOrder > 0
        ? `TOUR STOP #${String(visitOrder).padStart(2, '0')}`
        : `CANONICAL #${String(room.step).padStart(2, '0')}`;
  ctx.fillStyle =
    stateKind === 'illegal'
      ? '#ff5247'
      : visitOrder > 0
        ? '#18b4ff'
        : 'rgba(212,178,118,0.8)';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(badge, 22, 198);

  entry.tex.needsUpdate = true;
}

for (const room of KNIGHTS_TOUR_ROOMS) {
  const localPos = slabLocalPos(room.row, room.col);
  const slabHolder = new THREE.Group();
  slabHolder.position.copy(localPos);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 0.055, SLAB_D), mats.limestone);
  plinth.receiveShadow = true;
  slabHolder.add(plinth);

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 224;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const faceMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: tex,
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: 0.45,
    roughness: 0.32,
    metalness: 0.14,
  });
  const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(SLAB_W - 0.14, SLAB_D - 0.14), faceMat);
  faceMesh.rotation.x = -Math.PI * 0.5;
  faceMesh.position.y = 0.03;
  slabHolder.add(faceMesh);

  const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 0.24, SLAB_D), hitInvisibleMat);
  hitMesh.position.y = 0.08;
  registerTarget(hitMesh, {
    action: 'knight-slab',
    addr: room.addr,
    room,
    anchor: new THREE.Vector3(0, 0.35, 0),
    getWhisper: () => {
      const last = tourPath[tourPath.length - 1];
      const legal = isLegalKnightMove(last, room.addr) && !tourPath.includes(room.addr);
      return `Ouarchpo Slab ${room.code} (${room.program}) - ${legal ? 'LEGAL knight move from ' + last : 'tap to test move from ' + last}`;
    },
  });
  slabHolder.add(hitMesh);

  mosaicGroup.add(slabHolder);
  slabByAddr.set(room.addr, { room, group: slabHolder, canvas: c, ctx, tex, faceMat });
}

// 3D Glowing Cyan Knight-Move Route Ribbon + Crimson Counterexample Line
const routeLineGroup = new THREE.Group();
mosaicGroup.add(routeLineGroup);

function rebuildTourVisuals() {
  while (routeLineGroup.children.length > 0) {
    const ch = routeLineGroup.children.pop();
    ch.geometry?.dispose?.();
    ch.material?.dispose?.();
  }

  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const activeIllegal = illegalFlash && nowMs < illegalFlash.untilMs ? illegalFlash : null;

  for (const [addr, entry] of slabByAddr.entries()) {
    const idx = tourPath.indexOf(addr);
    let kind = 'idle';
    if (activeIllegal && activeIllegal.toAddr === addr) {
      kind = 'illegal';
    } else if (idx === tourPath.length - 1) {
      kind = 'current';
    } else if (idx >= 0) {
      kind = 'visited';
    }
    entry.faceMat.emissiveIntensity =
      kind === 'illegal' ? 1.15 : kind === 'current' ? 0.92 : kind === 'visited' ? 0.68 : 0.28;
    paintSlabTexture(entry, kind, idx >= 0 ? idx + 1 : 0);
  }

  if (tourPath.length >= 2) {
    const pts = tourPath.map((addr) => {
      const e = slabByAddr.get(addr);
      return new THREE.Vector3(e.group.position.x, 0.078, e.group.position.z);
    });
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.04);
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(8, pts.length * 6), 0.032, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: '#18b4ff',
      emissive: '#18b4ff',
      emissiveIntensity: 1.65,
      roughness: 0.2,
    });
    routeLineGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
  }

  if (activeIllegal) {
    const fromE = slabByAddr.get(activeIllegal.fromAddr);
    const toE = slabByAddr.get(activeIllegal.toAddr);
    if (fromE && toE) {
      const pts = [
        new THREE.Vector3(fromE.group.position.x, 0.11, fromE.group.position.z),
        new THREE.Vector3(toE.group.position.x, 0.11, toE.group.position.z),
      ];
      const badCurve = new THREE.LineCurve3(pts[0], pts[1]);
      const badGeo = new THREE.TubeGeometry(badCurve, 6, 0.038, 8, false);
      const badMat = new THREE.MeshStandardMaterial({
        color: '#ff3b30',
        emissive: '#ff3b30',
        emissiveIntensity: 2.0,
        roughness: 0.2,
      });
      routeLineGroup.add(new THREE.Mesh(badGeo, badMat));
    }
  }
}
rebuildTourVisuals();

function stepKnightSlab(addr, announce = true) {
  const target = slabByAddr.get(addr);
  if (!target) return { ok: false, reason: 'unknown-slab' };

  if (addr === 11 && tourPath.length > 1) {
    tourPath = [11];
    illegalFlash = null;
    playKnightTone(0, false);
    rebuildTourVisuals();
    renderScionSheetIfOpen();
    if (announce) showWorldWhisper(target.group, 'Ouarchpo Tour reset at Entrance r1c1 [11] - step to r2c3 [23] or r3c2 [32]');
    return { ok: true, reset: true, tourPath: [...tourPath] };
  }

  const lastAddr = tourPath[tourPath.length - 1];
  if (addr === lastAddr) return { ok: true, noop: true, tourPath: [...tourPath] };

  const alreadyVisited = tourPath.includes(addr);
  const legalOffset = isLegalKnightMove(lastAddr, addr);

  if (legalOffset && !alreadyVisited) {
    tourPath.push(addr);
    illegalFlash = null;
    playKnightTone(tourPath.length - 1, false);
    rebuildTourVisuals();
    renderScionSheetIfOpen();
    const check = validateKnightsTour(tourPath);
    if (announce) {
      if (check.complete) {
        showWorldWhisper(target.group, 'OUARCHPO HARD PROOF PASSED: Complete 12-room Knight Tour r1c1 -> r3c4!');
      } else {
        showWorldWhisper(
          target.group,
          `Legal knight move ${lastAddr} -> ${addr} (${target.room.program}) [${tourPath.length}/12]`
        );
      }
    }
    return { ok: true, legal: true, complete: check.complete, tourPath: [...tourPath] };
  }

  const reason = alreadyVisited ? 'repeated-room' : 'illegal-knight-offset';
  illegalFlash = {
    fromAddr: lastAddr,
    toAddr: addr,
    reason,
    untilMs: (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 2400,
  };
  playKnightTone(0, true);
  rebuildTourVisuals();
  renderScionSheetIfOpen();
  if (announce) {
    showWorldWhisper(
      target.group,
      alreadyVisited
        ? `COUNTEREXAMPLE (${lastAddr} -> ${addr}): Room ${target.room.code} already visited - quarantined`
        : `COUNTEREXAMPLE (${lastAddr} -> ${addr}): Fails (1,2)/(2,1) knight rule - quarantined`
    );
  }
  return { ok: false, legal: false, reason, from: lastAddr, to: addr };
}

function triggerCounterexample() {
  tourPath = [11];
  return stepKnightSlab(12, true);
}

function runFullLegalTour() {
  tourPath = [...KNIGHTS_TOUR_3X4];
  illegalFlash = null;
  playKnightTone(11, false);
  rebuildTourVisuals();
  renderScionSheetIfOpen();
  const endSlab = slabByAddr.get(34);
  if (endSlab) {
    showWorldWhisper(endSlab.group, 'OUARCHPO 12-ROOM TOUR VERIFIED: 11->23->31->12->24->32->13->21->33->14->22->34');
  }
  return validateKnightsTour(tourPath);
}

// ---------------------------------------------------------------------------
// 6. Diegetic Foundry Cinema Props: 35mm Projector, 17-Ouxpo Maquette Table,
//    Cyan Optical Prism, Archival Reel Rack, Wrought-Iron Lamps, Tripod & Portals
// ---------------------------------------------------------------------------
function groundPropAt(prop, x, y, z, rotY = 0) {
  prop.rotation.y = rotY;
  prop.position.set(0, 0, 0);
  prop.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(prop);
  const yOff = Number.isFinite(box.min.y) ? -box.min.y : 0;
  prop.position.set(x, y + yOff, z);
  return prop;
}

// Brushed-Brass 35mm Dual Projector on timber/iron stand
const projectorGroup = groundPropAt(
  buildFoundryProp('projector35mm'),
  -4.65,
  0.0,
  2.45,
  Math.atan2(4.65, 8.25)
);
// Suppress translucent cyan cone inside shared prop so WEAVE Cel shader keeps crisp silhouettes
projectorGroup.traverse((ch) => {
  if (ch.isMesh && ch.material && ch.material.transparent && ch.material.opacity < 0.45) {
    ch.visible = false;
  }
});
worldRoot.add(projectorGroup);

// Extra spinning brass film reels atop projector for live mechanical motion
const reelSpinMeshes = [];
{
  const reelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.045, 20);
  reelGeo.rotateZ(Math.PI * 0.5);
  for (const [ry, rz] of [[1.62, -0.16], [1.62, 0.20]]) {
    const reel = new THREE.Mesh(reelGeo, mats.brushedBrass);
    reel.position.set(0, ry, rz);
    projectorGroup.add(reel);
    reelSpinMeshes.push(reel);
  }
  const projHit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.0, 1.15), hitInvisibleMat);
  projHit.position.set(0, 1.0, 0);
  registerTarget(projHit, {
    action: 'projector-toggle',
    anchor: new THREE.Vector3(0, 1.95, 0),
    getWhisper: () => {
      const st = heroScreen.getState();
      return `35mm Dual Projector (${st.soundEnabled ? 'FULL SOUND ON' : 'SILENT EXCERPT'}) - tap sound, hold next film`;
    },
  });
  projectorGroup.add(projHit);
}

// Central-left Optical Cyan Dispersion Prism on brass stand (unobstructed view of brass screen plaque!)
const prismStandGroup = groundPropAt(buildFoundryProp('cyanPrism'), -2.25, 0.10, -3.55, 0);
worldRoot.add(prismStandGroup);
{
  const prismHit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.8, 10), hitInvisibleMat);
  prismHit.position.set(0, 0.9, 0);
  registerTarget(prismHit, {
    action: 'cycle-constraint',
    anchor: new THREE.Vector3(0, 1.65, 0),
    getWhisper: () => `SCION Constraint Prism [${heroScreen.getState().constraintMode.toUpperCase()}] - tap to cycle Cut B / Palindrome / Stem B`,
  });
  prismStandGroup.add(prismHit);
}

// 17-Ouxpo Walnut & Crystal Maquette Table (matches 06_foundry_portrait.jpg right-foreground!)
const maquetteTableGroup = groundPropAt(buildFoundryProp('maquetteTable'), 2.85, 0.10, -3.65, 0);
worldRoot.add(maquetteTableGroup);

let activeWorkshopIndex = 7; // Default: Oubapo (Boucle-la !)
const workshopCrystalMeshes = [];
{
  const tableBox = new THREE.Box3().setFromObject(maquetteTableGroup);
  const topY = Math.max(0.84, tableBox.max.y - maquetteTableGroup.position.y + 0.05);
  const crystalGeo = new THREE.OctahedronGeometry(0.068, 0);
  const pedGeo = new THREE.CylinderGeometry(0.038, 0.046, 0.06, 10);

  OUXPO_WORKSHOPS.forEach((ws, idx) => {
    const row = Math.floor(idx / 6);
    const col = idx % 6;
    const colsInRow = row === 2 ? 5 : 6;
    const lx = (col - (colsInRow - 1) * 0.5) * 0.34;
    const lz = (row - 1) * 0.26;

    const ped = new THREE.Mesh(pedGeo, mats.brushedBrass);
    ped.position.set(lx, topY, lz);
    maquetteTableGroup.add(ped);

    const cMat = new THREE.MeshStandardMaterial({
      color: ws.crystalColor,
      emissive: ws.crystalColor,
      emissiveIntensity: idx === activeWorkshopIndex ? 1.85 : 0.85,
      roughness: 0.16,
      metalness: 0.25,
    });
    const crys = new THREE.Mesh(crystalGeo, cMat);
    crys.position.set(lx, topY + 0.10, lz);
    maquetteTableGroup.add(crys);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.24), hitInvisibleMat);
    hit.position.set(lx, topY + 0.10, lz);
    registerTarget(hit, {
      action: 'select-workshop',
      workshopIndex: idx,
      anchor: new THREE.Vector3(lx, topY + 0.34, lz),
      getWhisper: () => `${ws.name} (${ws.domain}): ${ws.operation} - tap to project & apply constraint`,
    });
    maquetteTableGroup.add(hit);
    workshopCrystalMeshes.push({ ws, mesh: crys, mat: cMat, baseY: topY + 0.10 });
  });
}

// 17-Ouxpo Archival Film Reel Rack beside Ticket Vitrine
const reelRackGroup = groundPropAt(buildFoundryProp('reelRack'), -3.25, 0.10, -5.35, 0.18);
worldRoot.add(reelRackGroup);
{
  const rackHit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 0.9), hitInvisibleMat);
  rackHit.position.set(0, 1.05, 0);
  registerTarget(rackHit, {
    action: 'open-sheet',
    view: 'prompts',
    anchor: new THREE.Vector3(0, 2.05, 0),
    getWhisper: () => '43 SCION Rulebooks & 25 Canisters - tap to open SCION Operator Sheet (Tab)',
  });
  reelRackGroup.add(rackHit);
}

// Flanking Wrought-Iron Streetlamps casting warm sodium pools onto wet cobblestones
for (const [lx, lz, ry] of [[-8.6, 1.6, 0.4], [8.6, 1.6, -0.4]]) {
  const lamp = groundPropAt(buildFoundryProp('ironStreetLamp'), lx, 0.0, lz, ry);
  worldRoot.add(lamp);
}

// ---------------------------------------------------------------------------
// 7. Grounded Clothed 104-Bone V9 Cast + 31-Part Brass-Jointed Cutout Puppet
// ---------------------------------------------------------------------------
const castGroup = new THREE.Group();
worldRoot.add(castGroup);

const castActors = [];
function spawnV9Character({ id, role, x, y, z, yaw, wingsMode = 'off', glasses = false, seed = 1, label, action }) {
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.rotation.y = yaw;
  castGroup.add(root);

  const actor = { id, root, v9: null, groundY: y, activeClip: '', speakUntil: 0, spokenText: '' };
  castActors.push(actor);

  createHeroOrCastV9({
    THREE,
    loader: gltfLoader,
    role,
    wingsMode,
    glasses,
    seed,
    groundY: y,
    initialClip: 'idle',
  })
    .then((inst) => {
      if (!inst) return;
      inst.root.position.set(0, 0, 0);
      inst.root.rotation.set(0, 0, 0);
      root.add(inst.root);
      actor.v9 = inst;
    })
    .catch(() => {});

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.88, 10), hitInvisibleMat);
  hit.position.y = 0.94;
  registerTarget(hit, {
    action,
    actorId: id,
    anchor: new THREE.Vector3(0, 1.92, 0),
    getWhisper: label,
  });
  root.add(hit);

  return actor;
}

// 1) Winged V9 Poet Hero inspecting the 17-Ouxpo Walnut Maquette Table (right foreground)
const poetHeroActor = spawnV9Character({
  id: 'poet_hero',
  role: 'poet_hero',
  x: 4.55,
  y: 0.10,
  z: -3.55,
  yaw: -0.78,
  wingsMode: 'angel',
  glasses: true,
  seed: 601,
  action: 'poet-evolve',
  label: () => 'Winged V9 Poet Hero - tap to evolve phenotype & project Atlantis Poem film',
});

// 2) V9 Independent Blind Critic on right courtyard edge inspecting screen & Knight's Tour
const criticActor = spawnV9Character({
  id: 'blind_critic',
  role: 'scholar',
  x: 4.55,
  y: 0.0,
  z: 2.15,
  yaw: -0.48,
  wingsMode: 'off',
  glasses: true,
  seed: 409,
  action: 'critic-verdict',
  label: () => {
    const f = heroScreen.getState().film;
    return `Independent SCION Critic [${f.status.toUpperCase()}]: tap to hear blind review`;
  },
});

// 3) V9 Projectionist tending the 35mm Brass Projector on left courtyard edge
const projectionistActor = spawnV9Character({
  id: 'projectionist',
  role: 'keeper',
  x: -5.35,
  y: 0.0,
  z: 2.75,
  yaw: 0.52,
  wingsMode: 'off',
  glasses: false,
  seed: 217,
  action: 'next-film',
  label: () => 'Oucipo Projectionist - tap to thread next 35mm SCION proof reel',
});

// 4) Handmade 31-Part Brass-Pivot Cutout Rig on left terrace apron
const cutoutRig = createArticulated31CutoutRig({
  THREE,
  variant: 'poet_tracksuit_31',
  showBrassPivots: true,
  wingsMode: 'none',
  glasses: 'none',
  height: 1.72,
  groundY: 0.10,
  seed: 13,
});
if (cutoutRig && cutoutRig.group) {
  cutoutRig.group.position.set(-3.95, 0.10, -4.15);
  cutoutRig.group.rotation.y = 0.28;
  castGroup.add(cutoutRig.group);
  const cutHit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.85, 0.5), hitInvisibleMat);
  cutHit.position.y = 0.92;
  registerTarget(cutHit, {
    action: 'palindrome-mode',
    anchor: new THREE.Vector3(0, 1.9, 0),
    getWhisper: () => '31-Part Brass-Jointed Cutout Puppet (Daumier / Perec Rig) - tap for Hinged Palindrome',
  });
  cutoutRig.group.add(cutHit);
}

// ---------------------------------------------------------------------------
// 8. Universal 23-Look GPU Shader Suite (WEAVE Mode 15 Default) + Tripod & Portals
// ---------------------------------------------------------------------------
let currentNightMix = 0.78;
const suite = mountWebGLShaderSuite({
  renderer,
  scene,
  camera,
  defaultLook: 'weave',
  defaultTime: 'bluehour',
  locationName: 'Oulipo SCION Courtyard',
  cartridgeName: 'Oulipo',
  quietNav: true,
  collapsedDock: true,
  autoIntercept: false,
  onTimeChange: (_key, preset) => {
    if (!preset) return;
    currentNightMix = preset.audioNightMix ?? 0.78;
    paintSkyDome(preset.skyTop, preset.skyMid, preset.skyHorizon);
    skyTex.needsUpdate = true;
    hemiLight.intensity = Math.max(1.15, preset.hemiIntensity);
    sunLight.intensity = Math.max(1.85, preset.sunIntensity);
    sunLight.color.set(preset.sunColor);
  },
});

// Ensure CityShaderPipeline & CityAudioEngine constructors are linked cleanly
void CityShaderPipeline;
void CityAudioEngine;

const worldRig = createWorldPortalAndTripod({
  THREE,
  scene: worldRoot,
  camera,
  domElement: renderer.domElement,
  suite,
  tripodPos: { x: -4.85, y: 0.10, z: -3.65, rotY: 0.34 },
  portals: [
    {
      id: 'atlantis',
      destId: 'atlantis',
      href: '../atlantis/',
      label: 'ATLANTIS RINGS & ABYSS',
      whisper: 'Portal -> ATLANTIS RINGS & ABYSS (-38m Oulipo Cathedral)',
      pos: { x: -9.35, y: 0.10, z: -5.25 },
      rotY: 0.38,
      color: '#18b4ff',
    },
    {
      id: 'nolli',
      destId: 'nolli',
      href: '../',
      label: 'NOLLI BLOCK',
      whisper: 'Portal -> NOLLI BLOCK & SEVERN STREET',
      pos: { x: 9.35, y: 0.10, z: -5.25 },
      rotY: -0.38,
      color: '#ff9c42',
    },
  ],
});

// ---------------------------------------------------------------------------
// 9. Diegetic Whisper + Responsive PAELEO SCION Operator & Screening Room Sheet
// ---------------------------------------------------------------------------
let whisperState = null; // { obj3d, localOffset, text, untilMs }
let hoveredHit = null;

function showWorldWhisper(obj3d, text, durationMs = 2800) {
  whisperState = {
    obj3d,
    localOffset: new THREE.Vector3(0, 1.5, 0),
    text,
    untilMs: (typeof performance !== 'undefined' ? performance.now() : Date.now()) + durationMs,
  };
}

const _whisperAnchor = new THREE.Vector3();
function updateWhisperOverlay() {
  if (!whisperEl) return;
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  let targetObj = null;
  let anchorOffset = null;
  let text = '';

  if (whisperState && nowMs < whisperState.untilMs) {
    targetObj = whisperState.obj3d;
    anchorOffset = whisperState.localOffset;
    text = whisperState.text;
  } else {
    whisperState = null;
    if (hoveredHit && hoveredHit.object?.userData?.oulipoTarget) {
      const td = hoveredHit.object.userData.oulipoTarget;
      targetObj = hoveredHit.object;
      anchorOffset = td.anchor || new THREE.Vector3(0, 1.2, 0);
      text = typeof td.getWhisper === 'function' ? td.getWhisper() : String(td.whisper || '');
    }
  }

  if (!targetObj || !text) {
    whisperEl.style.display = 'none';
    return;
  }

  targetObj.updateWorldMatrix(true, false);
  _whisperAnchor.copy(anchorOffset || new THREE.Vector3()).applyMatrix4(targetObj.matrixWorld);
  const proj = projectWorldLabel(camera, _whisperAnchor, renderer.domElement);
  if (!proj.visible) {
    whisperEl.style.display = 'none';
    return;
  }

  whisperEl.textContent = text;
  whisperEl.style.left = `${Math.round(proj.x)}px`;
  whisperEl.style.top = `${Math.round(proj.y)}px`;
  whisperEl.style.display = 'block';
}

// Sheet UI State
let activeSheetView = 'films';
let filmFilter = 'all';
let promptFamilyFilter = 'All';
let searchNeedle = '';

function isSheetOpen() {
  return document.body.classList.contains('mp-tab-open') || scionSheetEl.classList.contains('open');
}

function toggleSheet(forceOpen, viewName) {
  if (viewName) activeSheetView = viewName;
  const next = typeof forceOpen === 'boolean' ? forceOpen : !isSheetOpen();
  scionSheetEl.classList.remove('yield-to-suite');
  scionSheetEl.classList.toggle('open', next);
  if (!next && document.body.classList.contains('mp-tab-open')) {
    suite.toggleDrawer?.(false);
    document.body.classList.remove('mp-tab-open');
  }
  if (next) renderScionSheet();
  return next;
}

function syncNowScreeningBar() {
  const st = heroScreen.getState();
  const lbl = $('now-screening-label');
  if (lbl) {
    lbl.textContent = `SCREENING: ${st.film.title} (${st.film.workshop} - ${st.film.atlantisPoemId}) - ${st.constraintMode.toUpperCase()}`;
  }
  const sndBtn = $('btn-sound-toggle');
  if (sndBtn) {
    sndBtn.textContent = st.soundEnabled ? 'Sound: Full Audio ON' : 'Sound: Muted Excerpt';
    sndBtn.classList.toggle('active', st.soundEnabled);
  }
  document.querySelectorAll('[data-cmode]').forEach((b) => {
    b.classList.toggle('active', b.dataset.cmode === st.constraintMode);
  });
  document.querySelectorAll('[data-view]').forEach((b) => {
    b.classList.toggle('active', b.dataset.view === activeSheetView);
  });
}

function selectWorkshop(idx, announce = true) {
  const safeIdx = ((idx % OUXPO_WORKSHOPS.length) + OUXPO_WORKSHOPS.length) % OUXPO_WORKSHOPS.length;
  activeWorkshopIndex = safeIdx;
  const ws = OUXPO_WORKSHOPS[safeIdx];
  workshopCrystalMeshes.forEach((item, i) => {
    item.mat.emissiveIntensity = i === safeIdx ? 1.95 : 0.8;
  });
  heroScreen.selectFilm(ws.representativeFilmId);
  heroScreen.setConstraintMode(ws.constraintMode || 'excerpt');
  savePilotState({ world: 'oulipo', poem: heroScreen.getState().film.atlantisPoemId });
  syncNowScreeningBar();
  renderScionSheetIfOpen();
  if (announce) {
    const crys = workshopCrystalMeshes[safeIdx]?.mesh || maquetteTableGroup;
    showWorldWhisper(crys, `${ws.name} (${ws.domain}) -> Projecting ${heroScreen.getState().film.title} [${ws.constraintMode}]`);
  }
  return ws;
}

function renderSubfilters() {
  const sub = $('scion-subfilters');
  if (!sub) return;
  sub.replaceChildren();

  if (activeSheetView === 'films') {
    const specs = [
      ['all', `All ${OULIPO_TALLY.totalFilms}`],
      ['passed', `Passed ${OULIPO_TALLY.passed}`],
      ['near', `Nearly ${OULIPO_TALLY.near}`],
      ['open', `Open ${OULIPO_TALLY.open}`],
      ['earlier', `Earlier ${OULIPO_TALLY.earlier}`],
    ];
    for (const [key, label] of specs) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 's-btn' + (filmFilter === key ? ' active' : '');
      b.textContent = label;
      b.addEventListener('click', () => {
        filmFilter = key;
        renderScionSheet();
      });
      sub.appendChild(b);
    }
  } else if (activeSheetView === 'prompts') {
    const fams = ['All', 'Workshops', 'Cinema', 'Comics', 'Animation', 'Variations', 'Literature', 'Compiler'];
    for (const fam of fams) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 's-btn' + (promptFamilyFilter === fam ? ' active' : '');
      b.textContent = fam;
      b.addEventListener('click', () => {
        promptFamilyFilter = fam;
        renderScionSheet();
      });
      sub.appendChild(b);
    }
  } else if (activeSheetView === 'ouarchpo') {
    const btnLegal = document.createElement('button');
    btnLegal.type = 'button';
    btnLegal.className = 's-btn';
    btnLegal.textContent = 'Run Full 12-Step Legal Tour';
    btnLegal.addEventListener('click', () => runFullLegalTour());

    const btnBad = document.createElement('button');
    btnBad.type = 'button';
    btnBad.className = 's-btn stamp';
    btnBad.textContent = 'Test Illegal Move (11 -> 12)';
    btnBad.addEventListener('click', () => triggerCounterexample());

    const btnReset = document.createElement('button');
    btnReset.type = 'button';
    btnReset.className = 's-btn';
    btnReset.textContent = 'Reset to r1c1 (11)';
    btnReset.addEventListener('click', () => {
      tourPath = [11];
      illegalFlash = null;
      rebuildTourVisuals();
      renderScionSheet();
    });

    sub.append(btnLegal, btnBad, btnReset);
  } else {
    const info = document.createElement('span');
    info.className = 'scion-now-label';
    info.textContent = '17 Workshops tested on the shared railway-station seed';
    sub.appendChild(info);
  }
}

function renderScionSheet() {
  syncNowScreeningBar();
  renderSubfilters();
  const body = $('scion-body');
  if (!body) return;
  body.replaceChildren();

  const q = searchNeedle.trim().toLowerCase();
  const activeFilmId = heroScreen.getState().filmId;

  if (activeSheetView === 'films') {
    const grid = document.createElement('div');
    grid.className = 'scion-grid';
    const matches = OULIPO_FILMS.filter((f) => {
      if (filmFilter !== 'all' && f.status !== filmFilter) return false;
      if (!q) return true;
      return `${f.title} ${f.workshop} ${f.rule} ${f.byline} ${f.atlantisPoemId}`.toLowerCase().includes(q);
    });

    for (const film of matches) {
      const card = document.createElement('article');
      card.className = 's-card' + (film.id === activeFilmId ? ' selected' : '');

      const meta = document.createElement('div');
      meta.className = 's-meta';
      const badge = document.createElement('span');
      badge.className = `s-badge ${film.status}`;
      badge.textContent = film.status.toUpperCase();
      const wsSpan = document.createElement('span');
      wsSpan.textContent = `${film.workshop} - ${film.year} - ${film.atlantisPoemId}`;
      meta.append(badge, wsSpan);

      const h3 = document.createElement('h3');
      h3.textContent = film.title;

      const ruleP = document.createElement('p');
      ruleP.className = 's-rule';
      ruleP.textContent = film.rule;

      const matP = document.createElement('p');
      matP.className = 's-detail';
      matP.textContent = film.material.slice(0, 175) + (film.material.length > 175 ? '...' : '');

      const foot = document.createElement('div');
      foot.className = 's-foot';
      const durSpan = document.createElement('span');
      durSpan.textContent = `Excerpt ${film.segment[0]}-${film.segment[1]}s | Full ${film.duration}`;
      const promptLink = document.createElement('a');
      promptLink.href = film.promptUrl;
      promptLink.target = '_blank';
      promptLink.rel = 'noopener';
      promptLink.textContent = 'SCION Prompt';
      promptLink.addEventListener('click', (ev) => ev.stopPropagation());
      foot.append(durSpan, promptLink);

      card.append(meta, h3, ruleP, matP, foot);
      card.addEventListener('click', () => {
        heroScreen.selectFilm(film.id);
        syncNowScreeningBar();
        renderScionSheet();
      });
      grid.appendChild(card);
    }
    body.appendChild(grid);
  } else if (activeSheetView === 'workshops') {
    const grid = document.createElement('div');
    grid.className = 'scion-grid';
    const matches = OUXPO_WORKSHOPS.filter((w) =>
      !q || `${w.name} ${w.fullName} ${w.domain} ${w.operation} ${w.rule}`.toLowerCase().includes(q)
    );
    matches.forEach((ws) => {
      const idx = OUXPO_WORKSHOPS.indexOf(ws);
      const card = document.createElement('article');
      card.className = 's-card' + (idx === activeWorkshopIndex ? ' selected' : '');

      const meta = document.createElement('div');
      meta.className = 's-meta';
      const dom = document.createElement('span');
      dom.textContent = `${ws.group} - ${ws.domain}`;
      const modeBadge = document.createElement('span');
      modeBadge.className = 's-badge passed';
      modeBadge.textContent = ws.constraintMode.toUpperCase();
      meta.append(dom, modeBadge);

      const h3 = document.createElement('h3');
      h3.textContent = ws.name;

      const opP = document.createElement('p');
      opP.className = 's-rule';
      opP.textContent = ws.operation;

      const ruleP = document.createElement('p');
      ruleP.className = 's-detail';
      ruleP.textContent = ws.rule;

      const foot = document.createElement('div');
      foot.className = 's-foot';
      const filmRef = document.createElement('span');
      filmRef.textContent = `Film: ${ws.representativeFilmId}`;
      const link = document.createElement('a');
      link.href = ws.promptUrl;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'Rulebook';
      link.addEventListener('click', (ev) => ev.stopPropagation());
      foot.append(filmRef, link);

      card.append(meta, h3, opP, ruleP, foot);
      card.addEventListener('click', () => selectWorkshop(idx, true));
      grid.appendChild(card);
    });
    body.appendChild(grid);
  } else if (activeSheetView === 'prompts') {
    const grid = document.createElement('div');
    grid.className = 'scion-grid';
    const matches = OULIPO_PROMPTS.filter((p) => {
      if (promptFamilyFilter !== 'All' && p.family !== promptFamilyFilter) return false;
      if (!q) return true;
      return `${p.work} ${p.title} ${p.family} ${p.byline} ${p.line}`.toLowerCase().includes(q);
    });
    for (const p of matches) {
      const card = document.createElement('article');
      card.className = 's-card' + (p.slug === activeFilmId ? ' selected' : '');

      const meta = document.createElement('div');
      meta.className = 's-meta';
      const fam = document.createElement('span');
      fam.textContent = `#${String(p.id).padStart(2, '0')} - ${p.family}`;
      const badge = document.createElement('span');
      badge.className = 's-badge ' + (p.hasFilm ? 'passed' : 'earlier');
      badge.textContent = p.hasFilm ? 'HAS FILM' : 'RULEBOOK';
      meta.append(fam, badge);

      const h3 = document.createElement('h3');
      h3.textContent = p.work;

      const ruleP = document.createElement('p');
      ruleP.className = 's-rule';
      ruleP.textContent = `${p.title} - ${p.line}`;

      const invP = document.createElement('p');
      invP.className = 's-detail';
      invP.textContent = (p.invariant || p.critic || p.byline).slice(0, 170);

      const foot = document.createElement('div');
      foot.className = 's-foot';
      const by = document.createElement('span');
      by.textContent = p.byline.slice(0, 36);
      const a = document.createElement('a');
      a.href = p.promptUrl;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Open SCION';
      a.addEventListener('click', (ev) => ev.stopPropagation());
      foot.append(by, a);

      card.append(meta, h3, ruleP, invP, foot);
      card.addEventListener('click', () => {
        if (p.hasFilm) {
          heroScreen.selectFilm(p.slug);
          syncNowScreeningBar();
          renderScionSheet();
        } else {
          const wsIdx = OUXPO_WORKSHOPS.findIndex((w) => w.id === p.slug);
          if (wsIdx >= 0) selectWorkshop(wsIdx, true);
        }
      });
      grid.appendChild(card);
    }
    body.appendChild(grid);
  } else if (activeSheetView === 'ouarchpo') {
    const check = validateKnightsTour(tourPath);
    const summary = document.createElement('p');
    summary.className = 's-rule';
    summary.textContent = `Current Tour Path (${tourPath.length}/12 rooms): ${tourPath.join(' -> ')} | Status: ${check.reason.toUpperCase()}`;
    body.appendChild(summary);

    const board = document.createElement('div');
    board.className = 'tour-board';
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const activeIllegal = illegalFlash && nowMs < illegalFlash.untilMs ? illegalFlash : null;

    for (let r = 1; r <= 3; r++) {
      for (let c = 1; c <= 4; c++) {
        const addr = r * 10 + c;
        const room = KNIGHTS_TOUR_ROOMS.find((rm) => rm.addr === addr);
        const stepIdx = tourPath.indexOf(addr);
        const btn = document.createElement('button');
        btn.type = 'button';
        let cls = 'tour-cell';
        if (activeIllegal && activeIllegal.toAddr === addr) cls += ' illegal';
        else if (stepIdx === tourPath.length - 1) cls += ' current';
        else if (stepIdx >= 0) cls += ' visited';
        btn.className = cls;

        const top = document.createElement('strong');
        top.style.fontFamily = 'var(--mono)';
        top.textContent = `r${r}c${c} (${addr}) ${stepIdx >= 0 ? '#' + (stepIdx + 1) : ''}`;
        const sub = document.createElement('span');
        sub.style.fontSize = '11.5px';
        sub.textContent = `${room.program} - ${room.seedObject}`;
        btn.append(top, sub);
        btn.addEventListener('click', () => stepKnightSlab(addr, true));
        board.appendChild(btn);
      }
    }
    body.appendChild(board);

    const canon = document.createElement('p');
    canon.className = 's-detail';
    canon.textContent = `SCION Section 7 Fixture: Entrance r1c1 (11) to Exit r3c4 (34) via [${KNIGHTS_TOUR_3X4.join(', ')}]. Every consecutive step satisfies |dr|=1,|dc|=2 or |dr|=2,|dc|=1.`;
    body.appendChild(canon);
  }
}

function renderScionSheetIfOpen() {
  if (isSheetOpen()) renderScionSheet();
}

$('btn-close-sheet')?.addEventListener('click', () => toggleSheet(false));
$('btn-suite-dock')?.addEventListener('click', () => {
  if (!document.body.classList.contains('mp-tab-open')) {
    suite.toggleDrawer?.(true);
    document.body.classList.add('mp-tab-open');
  }
  scionSheetEl.classList.remove('open');
  scionSheetEl.classList.add('yield-to-suite');
});
$('btn-sound-toggle')?.addEventListener('click', () => {
  heroScreen.toggleSound();
  syncNowScreeningBar();
});
document.querySelectorAll('[data-cmode]').forEach((b) => {
  b.addEventListener('click', () => {
    heroScreen.setConstraintMode(b.dataset.cmode);
    syncNowScreeningBar();
  });
});
document.querySelectorAll('[data-view]').forEach((b) => {
  b.addEventListener('click', () => {
    activeSheetView = b.dataset.view;
    renderScionSheet();
  });
});
$('scion-search')?.addEventListener('input', (e) => {
  searchNeedle = e.target.value || '';
  renderScionSheet();
});

// Observe body.mp-tab-open toggled by Tab key via shader-suite-bar.js
const tabObserver = new MutationObserver(() => {
  if (document.body.classList.contains('mp-tab-open')) {
    scionSheetEl.classList.remove('yield-to-suite');
    renderScionSheet();
  } else {
    scionSheetEl.classList.remove('yield-to-suite');
  }
});
tabObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

// ---------------------------------------------------------------------------
// 10. Walk Locomotion, Touch Slop Raycasting & Camera Framing
// ---------------------------------------------------------------------------
function getDefaultPlayerPose() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const isPortrait = aspect < 0.88;
  return {
    x: 0.0,
    y: 0.0,
    z: isPortrait ? 10.9 : 10.2,
    yaw: 0.0,
    pitch: isPortrait ? 0.058 : 0.088,
  };
}

const player = getDefaultPlayerPose();
let playerHasWalked = false;
const keys = {};
let dragState = null;
const raycaster = new THREE.Raycaster();

function raycastCourtyard(clientX, clientY, slopPx = 18) {
  let rigHit = null;
  if (worldRig && worldRig.hitMeshes && worldRig.hitMeshes.length > 0) {
    rigHit = raycastWithTouchSlop(
      raycaster,
      camera,
      renderer.domElement,
      clientX,
      clientY,
      worldRig.hitMeshes,
      false,
      slopPx
    );
  }
  const hit = raycastWithTouchSlop(
    raycaster,
    camera,
    renderer.domElement,
    clientX,
    clientY,
    interactiveTargets,
    false,
    slopPx
  );
  if (!hit || hit.distance >= 48) return null;
  if (rigHit && rigHit.distance < hit.distance - 0.1) return null;
  return hit;
}

const CONSTRAINT_CYCLE = ['excerpt', 'cut-b', 'palindrome', 'queneau-audio-b'];
let poetGen = 1;

function handleTargetInteraction(hit, isHold = false) {
  if (!hit) return;
  const td = hit.object?.userData?.oulipoTarget;
  if (!td) return;

  if (td.action === 'hero-screen') {
    if (isHold) {
      const on = heroScreen.toggleSound();
      showWorldWhisper(heroScreen.screenMesh, on ? 'Full Film Screening + Sound ON' : 'Muted Excerpt Loop');
    } else {
      const next = heroScreen.nextFilm();
      showWorldWhisper(heroScreen.screenMesh, `Projecting: ${next.title} (${next.workshop} - ${next.status.toUpperCase()})`);
    }
    syncNowScreeningBar();
    renderScionSheetIfOpen();
  } else if (td.action === 'projector-toggle') {
    if (isHold) {
      const next = heroScreen.nextFilm();
      showWorldWhisper(projectorGroup, `Threaded 35mm Reel: ${next.title}`);
    } else {
      const on = heroScreen.toggleSound();
      showWorldWhisper(projectorGroup, on ? 'Projector Optical Sound ON' : 'Projector Muted Excerpt');
    }
    syncNowScreeningBar();
  } else if (td.action === 'compare-cut-a') {
    heroScreen.selectFilm('la-machine-a-tuer-le-temps');
    heroScreen.setConstraintMode('cut-a');
    syncNowScreeningBar();
    showWorldWhisper(leftCutAScreen.screenMesh, 'Loaded La Machine a tuer le temps - CUT A (Pool Order)');
  } else if (td.action === 'compare-cut-b') {
    heroScreen.selectFilm('la-machine-a-tuer-le-temps');
    heroScreen.setConstraintMode('cut-b');
    syncNowScreeningBar();
    showWorldWhisper(rightCutBScreen.screenMesh, 'Loaded La Machine a tuer le temps - CUT B (Re-slotted Pool [4->2->1->3])');
  } else if (td.action === 'cycle-constraint') {
    const cur = heroScreen.getState().constraintMode;
    const nextMode = CONSTRAINT_CYCLE[(CONSTRAINT_CYCLE.indexOf(cur) + 1) % CONSTRAINT_CYCLE.length];
    heroScreen.setConstraintMode(nextMode);
    syncNowScreeningBar();
    showWorldWhisper(prismStandGroup, `SCION Constraint Mode -> ${nextMode.toUpperCase()}`);
  } else if (td.action === 'select-workshop') {
    selectWorkshop(td.workshopIndex, true);
  } else if (td.action === 'knight-slab') {
    stepKnightSlab(td.addr, true);
  } else if (td.action === 'open-sheet') {
    toggleSheet(true, td.view || 'films');
  } else if (td.action === 'poet-evolve') {
    poetGen += 1;
    const nextFilm = heroScreen.nextFilm();
    if (poetHeroActor.v9) {
      evolveHeroPhenotype(poetHeroActor.v9, {
        poem: nextFilm.atlantisPoemId,
        generation: poetGen,
        seed: 600 + poetGen,
      });
    }
    syncNowScreeningBar();
    showWorldWhisper(poetHeroActor.root, `Poet Hero Gen ${poetGen} -> ${nextFilm.atlantisPoemId}: ${nextFilm.title}`);
  } else if (td.action === 'critic-verdict') {
    const f = heroScreen.getState().film;
    criticActor.speakUntil = performance.now() + 3400;
    criticActor.spokenText = f.criticSummary;
    suite.speakLine?.('critic', `${f.title}: ${f.status}. ${f.rule}`, 0.94);
    showWorldWhisper(criticActor.root, `Critic [${f.status.toUpperCase()}]: ${f.criticSummary.slice(0, 96)}`, 3600);
  } else if (td.action === 'next-film') {
    const next = heroScreen.nextFilm();
    syncNowScreeningBar();
    showWorldWhisper(projectionistActor.root, `Projectionist loaded: ${next.title} (${next.duration})`);
  } else if (td.action === 'palindrome-mode') {
    heroScreen.selectFilm('boucle-la');
    heroScreen.setConstraintMode('palindrome');
    syncNowScreeningBar();
    showWorldWhisper(cutoutRig.group, 'Boucle-la ! [A-B-C-HINGE-C-B-A] Palindrome Strip Active');
  }
}

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) {
    if (e.key === 'Escape') toggleSheet(false);
    return;
  }
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    playerHasWalked = true;
  } else if (e.key === 'Escape') {
    toggleSheet(false);
  } else if (k === 'm') {
    heroScreen.toggleSound();
    syncNowScreeningBar();
  } else if (k === 'c') {
    const cur = heroScreen.getState().constraintMode;
    const nextMode = CONSTRAINT_CYCLE[(CONSTRAINT_CYCLE.indexOf(cur) + 1) % CONSTRAINT_CYCLE.length];
    heroScreen.setConstraintMode(nextMode);
    syncNowScreeningBar();
  } else if (k === ']') {
    heroScreen.nextFilm();
    syncNowScreeningBar();
  } else if (k === '[') {
    heroScreen.prevFilm();
    syncNowScreeningBar();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || isCoarseMobile()) return;
  dragState = { x: e.clientX, y: e.clientY, moved: false };
});

window.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || isCoarseMobile()) return;
  if (dragState) {
    const dx = e.clientX - dragState.x;
    const dy = e.clientY - dragState.y;
    if (Math.hypot(dx, dy) > 3) dragState.moved = true;
    player.yaw -= dx * 0.004;
    player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0038, -1.05, 1.05);
    dragState.x = e.clientX;
    dragState.y = e.clientY;
  } else {
    hoveredHit = raycastCourtyard(e.clientX, e.clientY, 0);
    if (hoveredHit) {
      renderer.domElement.style.cursor = 'pointer';
    } else if (!renderer.domElement.dataset.mpPrevCursor) {
      renderer.domElement.style.cursor = 'grab';
    }
  }
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse' || isCoarseMobile()) return;
  if (dragState && !dragState.moved && e.button === 0) {
    const hit = raycastCourtyard(e.clientX, e.clientY, 0);
    handleTargetInteraction(hit, Boolean(e.shiftKey));
  }
  dragState = null;
});

const touchRig = mountMobileTouchRig({
  domElement: renderer.domElement,
  mode: 'walk',
  onLook: ({ dx, dy }) => {
    hoveredHit = null;
    player.yaw -= dx * 0.0042;
    player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0038, -1.05, 1.05);
  },
  onPinch: (deltaScale) => {
    fovZoomFactor = THREE.MathUtils.clamp(fovZoomFactor * (1 - deltaScale * 0.55), 0.68, 1.24);
    syncCameraViewport();
  },
  onTap: ({ clientX, clientY }) => {
    const hit = raycastCourtyard(clientX, clientY, 18);
    handleTargetInteraction(hit, false);
  },
  onLongPress: ({ clientX, clientY }) => {
    const hit = raycastCourtyard(clientX, clientY, 22);
    handleTargetInteraction(hit, true);
  },
  onDoubleTap: () => {
    const def = getDefaultPlayerPose();
    Object.assign(player, def);
    fovZoomFactor = 1.0;
    syncCameraViewport();
  },
  onTwoFingerTap: () => {
    toggleSheet();
  },
});

window.addEventListener('resize', () => {
  renderer.setPixelRatio(getMobilePixelRatio(2, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (!playerHasWalked) {
    Object.assign(player, getDefaultPlayerPose());
  }
  syncCameraViewport();
});

// ---------------------------------------------------------------------------
// 11. Main Animation Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
const _eyeWorld = new THREE.Vector3();
const _screenFocus = new THREE.Vector3(0, 3.8, -5.8);

function checkWalkedKnightSlab() {
  if (!playerHasWalked) return;
  const lx = player.x - mosaicGroup.position.x;
  const lz = player.z - mosaicGroup.position.z;
  for (const room of KNIGHTS_TOUR_ROOMS) {
    const pos = slabLocalPos(room.row, room.col);
    if (Math.abs(lx - pos.x) < SLAB_W * 0.42 && Math.abs(lz - pos.z) < SLAB_D * 0.42) {
      if (lastSteppedSlabAddr !== room.addr) {
        lastSteppedSlabAddr = room.addr;
        stepKnightSlab(room.addr, true);
      }
      return;
    }
  }
}

function animate() {
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;
  const nowMs = performance.now();

  // 1. Walk movement (WASD + Mobile Left-Thumb Stick)
  const touchMove = touchRig ? touchRig.getMoveState() : null;
  const keyF = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
  const keyS = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  const useTouch = Boolean(touchMove && touchMove.active);
  const f = useTouch ? touchMove.forward : keyF;
  const s = useTouch ? touchMove.strafe : keyS;
  let moving = false;

  if (Math.abs(f) > 0.02 || Math.abs(s) > 0.02) {
    moving = true;
    playerHasWalked = true;
    const mag = Math.min(1, Math.hypot(f, s));
    const speed = ((keys.shift || (useTouch && touchMove.sprint)) ? 5.2 : 3.3) * (useTouch ? mag : 1) * dt;
    const inv = useTouch && mag > 0.001 ? 1 / mag : 1;
    const nf = f * inv;
    const ns = s * inv;
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    player.x = THREE.MathUtils.clamp(player.x + (fx * nf + Math.cos(player.yaw) * ns) * speed, -10.6, 10.6);
    player.z = THREE.MathUtils.clamp(player.z + (fz * nf - Math.sin(player.yaw) * ns) * speed, -4.65, 13.5);
    checkWalkedKnightSlab();
  }

  const targetFloorY = player.z < -2.95 ? 0.10 : 0.0;
  player.y += (targetFloorY - player.y) * Math.min(1, dt * 12);

  camera.position.set(player.x, player.y + 1.68, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
  _eyeWorld.copy(camera.position);

  // 2. Update 3 Oulipo SCION Screening Surfaces (24-30fps composite canvas textures)
  heroScreen.update(dt, elapsed);
  leftCutAScreen.update(dt, elapsed * 0.92 + 3.1);
  rightCutBScreen.update(dt, elapsed * 1.04 + 7.4);

  // 3. Spin 35mm brass projector reels & gently levitate active Ouxpo crystal
  for (const r of reelSpinMeshes) {
    r.rotation.x = elapsed * 2.1;
  }
  workshopCrystalMeshes.forEach((item, idx) => {
    item.mesh.rotation.y = elapsed * (idx === activeWorkshopIndex ? 1.8 : 0.55) + idx * 0.4;
    item.mesh.position.y = item.baseY + (idx === activeWorkshopIndex ? Math.sin(elapsed * 3.2) * 0.025 + 0.02 : 0);
  });

  // Clear expired illegal knight-move flash
  if (illegalFlash && nowMs >= illegalFlash.untilMs) {
    illegalFlash = null;
    rebuildTourVisuals();
  }

  // 4. Update V9 104-Bone Cast + 31-Part Cutout Puppet
  for (const act of castActors) {
    if (!act.v9) continue;
    act.v9.setGroundY(act.groundY);
    const dCam = Math.hypot(_eyeWorld.x - act.root.position.x, _eyeWorld.z - act.root.position.z);
    const speaking = nowMs < act.speakUntil;
    const wantClip = speaking
      ? 'idle-talking'
      : act.id === 'projectionist'
        ? 'idle'
        : (Math.floor(elapsed * 0.16) % 2 === 0 ? 'listen' : 'fold-arms');
    if (act.activeClip !== wantClip) {
      act.activeClip = wantClip;
      act.v9.playAction(wantClip, 0.28);
    }
    act.v9.update(dt, {
      autoLocomotion: false,
      lookTargetVec3: dCam < 5.2 ? _eyeWorld : _screenFocus,
      speaking,
      talkText: speaking ? act.spokenText : undefined,
    });
  }
  if (cutoutRig && typeof cutoutRig.update === 'function') {
    cutoutRig.update(dt, {
      elapsed,
      lookTargetVec3: _eyeWorld,
    });
  }

  // 5. Update World Portals, Whisper, Spatial Audio & Render via WEAVE Shader Pipeline
  worldRig.update(camera.position);
  updateWhisperOverlay();

  suite.updateAudio(dt, {
    isInside: false,
    nightMix: currentNightMix,
    submerged: false,
    moving,
    projectorDist: Math.hypot(player.x + 1.95, player.z - 3.35),
    projectorWet: true,
  });

  suite.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

// Expose clean programmatic inspection handle for scion-critic & atlantis-verifier
window.__oulipo = {
  heroScreen,
  leftCutAScreen,
  rightCutBScreen,
  OULIPO_FILMS,
  OUXPO_WORKSHOPS,
  OULIPO_PROMPTS,
  OULIPO_TALLY,
  KNIGHTS_TOUR_3X4,
  isLegalKnightMove,
  validateKnightsTour,
  getOulipoFilm,
  getTourState: () => ({
    tourPath: [...tourPath],
    validation: validateKnightsTour(tourPath),
    illegalFlash,
  }),
  stepKnightSlab,
  triggerCounterexample,
  runFullLegalTour,
  selectWorkshop,
  toggleSheet,
  camera,
  suite,
  touchRig,
  player,
};
