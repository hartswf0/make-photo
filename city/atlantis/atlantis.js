// Make-Photo City - World of Atlantis:
// 1. Walkable Grand Canal Quay, 4 Radial Bridges, Ouarchpo 12-Room Palace & 14 Poem Pavilions
// 2. High Plato 4-Ring Overview (610 Foundry Masonry & Mullioned Buildings + WYGWYL Dish)
// 3. Submerged -38.0 m Grand Oulipo SCION Kintsugi & Brick Amphitheater (25 Real Films + Triptych)
// Strict zero-emoji policy; 0 permanent overlaid HUD grids on default load (Tab / 2-finger tap opens Atlas).

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import {
  mountWebGLShaderSuite,
  ALL_CITY_LOOKS,
  createWorldPortalAndTripod,
  projectWorldLabel,
  loadPilotState,
  savePilotState,
  subscribePilotState,
  applyPilotUrlHash,
  formatPilotHash,
} from '../shader-suite-bar.js';
import {
  OULIPO_FILMS,
  OUXPO_WORKSHOPS,
  OULIPO_PROMPTS,
  KNIGHTS_TOUR_3X4,
  KNIGHTS_TOUR_ROOMS,
  isLegalKnightMove,
  validateKnightsTour,
} from '../oulipo/oulipo-catalogue.js';
import { evolveHeroPhenotype } from '../hero-build/anny-hero-v9.js';
import { evolveCutoutPhenotype } from '../hero-build/cutout-31-rig.js';
import {
  isCoarseMobile,
  getMobilePixelRatio,
  fitCameraForViewport,
  raycastWithTouchSlop,
  mountMobileTouchRig,
} from '../mobile-touch.js';
import {
  QUAY_Y,
  PLATO_RING_BANDS,
  buildAtlantisRingsWorld,
} from './atlantis-rings.js';
import {
  ABYSS_FLOOR_Y,
  buildAtlantisAbyssCathedral,
} from './atlantis-abyss.js';

// ---------------------------------------------------------------------------
// 1. Hydrate Shared Pilot State & Poem Metadata
// ---------------------------------------------------------------------------
let pilot = applyPilotUrlHash();
const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const POEM_TITLES = {
  '01': 'Out of Life',
  '02': 'Flashing Lights',
  '03': 'How to Break off an Engagement',
  '04': 'Nevermore',
  '05': 'Bloodline',
  '06': 'Resurrecting Atlantis',
  '07': 'DJ Turn Me Up',
  '08': 'Newly Single',
  '09': 'Yet Heard',
  '10': 'Magic Ride',
  '11': 'New Day',
  '12': 'Reunion',
  '13': 'How to Win My Heart',
  '14': 'Hot Minute',
};

function navigateToCityRoute(relHref) {
  if (relHref.includes('#')) {
    window.location.href = relHref;
    return;
  }
  const hash = formatPilotHash(loadPilotState());
  window.location.href = `${relHref}${hash}`;
}

function triggerShutterFlash() {
  const el = document.getElementById('shutter-flash');
  if (!el) return;
  el.style.transition = 'none';
  el.style.opacity = '0.72';
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.style.transition = 'opacity 320ms ease-out';
      el.style.opacity = '0';
    });
  });
}

// ---------------------------------------------------------------------------
// 2. Renderer, Cerulean WEAVE Sky Dome, Dual-Sun Lighting & 23-Shader Suite
// ---------------------------------------------------------------------------
const wrap = document.getElementById('canvas-wrap');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(getMobilePixelRatio(2, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#149be6');
scene.fog = new THREE.FogExp2('#165a8a', 0.0018);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.15, 920);

// Luminous Cerulean-Cobalt WEAVE Sky Dome (matching 06_foundry_portrait.jpg sky!)
const skyCanvas = document.createElement('canvas');
skyCanvas.width = 64;
skyCanvas.height = 256;
const skyTex = new THREE.CanvasTexture(skyCanvas);
skyTex.colorSpace = THREE.SRGBColorSpace;

function paintSkyGradient(topHex, midHex, horHex) {
  const g = skyCanvas.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0.0, topHex);
  grd.addColorStop(0.46, midHex);
  grd.addColorStop(1.0, horHex);
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 256);
  skyTex.needsUpdate = true;
}
paintSkyGradient('#14c4ff', '#168ad8', '#144472');

const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(520, 32, 20),
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false })
);
scene.add(skyDome);

const hemiLight = new THREE.HemisphereLight('#ccebff', '#3d2e24', 1.45);
scene.add(hemiLight);

// Positioned South-West behind the default Quay camera so the Citadel South Foundry Facade
// catches warm directional light and casts crisp wrought-iron fire-escape shadows!
const sunLight = new THREE.DirectionalLight('#ffdfb8', 2.52);
sunLight.position.set(-34, 56, 86);
sunLight.castShadow = true;
const shadowSz = isCoarseMobile() ? 1024 : 2048;
sunLight.shadow.mapSize.set(shadowSz, shadowSz);
Object.assign(sunLight.shadow.camera, {
  left: -82,
  right: 82,
  top: 82,
  bottom: -82,
  near: 4,
  far: 260,
});
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const hitColliderMat = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0.001,
  depthWrite: false,
});

// ---------------------------------------------------------------------------
// 3. View & Traversal State (Mode 1: 'walk', Mode 2: 'overview', Mode 3: 'abyss')
// ---------------------------------------------------------------------------
let overviewScale = 1.0;
let portraitAspect = 1.6;

function syncViewportFraming() {
  const fit = fitCameraForViewport(camera, 50, 72, renderer.domElement);
  portraitAspect = fit.aspect;
  const halfHorzTan = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * Math.max(0.38, fit.aspect);
  const halfVertTan = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  // Ensure 100% of Outer Ring 3 (rOut = 220m + rim = 226m) fits cleanly in Overview on portrait & landscape!
  const neededDistHorz = 236.0 / Math.max(0.22, halfHorzTan);
  const neededDistVert = 236.0 / Math.max(0.22, halfVertTan);
  const baseOverviewDist = Math.hypot(162, 182);
  overviewScale = Math.max(1.0, Math.max(neededDistHorz, neededDistVert) / baseOverviewDist);
}
syncViewportFraming();

function getDefaultQuayVistaPose() {
  const isNarrow = portraitAspect < 0.85;
  const isWideShort = portraitAspect > 1.85;
  const camZ = isNarrow ? 71.2 : isWideShort ? 72.4 : 71.2;
  const camY = isNarrow ? 5.35 : 5.35;
  return {
    pos: new THREE.Vector3(0.08, camY, camZ),
    yaw: 0.004, // looking North (-Z) across wet quay, South Bridge, Nautilus, Citadel & WYGWYL Dish!
    pitch: isNarrow ? 0.024 : 0.042,
  };
}

const initVista = getDefaultQuayVistaPose();

const state = {
  mode: 'walk', // 'walk' | 'overview' | 'abyss'
  stage: 'quay',
  depthT: 0.0, // 0.0 = surface, 1.0 = -38.0m abyss
  targetDepthT: 0.0,
  animatingDive: false,
  overviewBlend: 0.0, // 0.0 = street/quay walk, 1.0 = high Plato 4-ring overview
  targetOverviewBlend: 0.0,
  hasWalkedOnQuay: false,
  walkPos: initVista.pos.clone(),
  walkYaw: initVista.yaw,
  walkPitch: initVista.pitch,
  swoopAnim: null, // { t, dur, fromPos, toPos, fromYaw, toYaw, fromPitch, toPitch, walkModeAfter }
  orbitAzimuth: 0.0,
  orbitPitch: 0.0,
  abyssWalkOffset: new THREE.Vector3(0, 0, 0),
  abyssYaw: 0.0,
  abyssPitch: 0.0,
  selectedPoem: pilot.poem || '06',
  selectedBlock: null,
  planData: null,
  codexByPoem: {},
  duetsLineCursor: 0,
  frameTick: 0,
};

let currentTimePresetKey = 'bluehour';
const suite = mountWebGLShaderSuite({
  THREE,
  renderer,
  scene,
  camera,
  defaultLook: pilot.shader || 'weave',
  defaultTime: 'bluehour',
  locationName: 'World of Atlantis & Oulipo SCION Cathedral',
  cartridgeName: 'Atlantis',
  onTimeChange: (key, preset) => {
    currentTimePresetKey = key;
    applyDepthAtmosphere(state.depthT, preset);
  },
});

function getCurrentLookLabel() {
  const st = suite.getState ? suite.getState() : null;
  const id = (st && st.lookId) || pilot.shader || 'weave';
  const found = ALL_CITY_LOOKS.find((l) => l.id === id);
  return found ? found.name : id;
}

// ---------------------------------------------------------------------------
// 4. Instantiate Surface 4-Ring World & Submerged -38.0m Oulipo Cathedral
// ---------------------------------------------------------------------------
const ringsWorld = buildAtlantisRingsWorld({
  THREE,
  gltfLoader,
  pilot,
  hitColliderMat,
});
scene.add(ringsWorld.root);

const abyssWorld = buildAtlantisAbyssCathedral({
  gltfLoader,
  pilot,
  hitColliderMat,
});
scene.add(abyssWorld.root);

// Shared 8x10 Brass Camera Tripod inside the -38.0m Oulipo Cathedral
const worldRig = createWorldPortalAndTripod({
  THREE,
  scene,
  camera,
  domElement: renderer.domElement,
  suite,
  tripodPos: { x: -4.25, y: ABYSS_FLOOR_Y, z: 2.35, rotY: 0.36 },
  portals: [],
  onTripodClick: ({ expose }) => {
    if (expose) {
      triggerShutterFlash();
    }
  },
});

// ---------------------------------------------------------------------------
// 5. Clean Freesound Hydrophone + Strict 2-Voice Turn-Taking Codex Duet Engine
// ---------------------------------------------------------------------------
class CleanCodexDuetEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.roomFilter = null;
    this.duckGain = null;
    this.speakingRole = null;
    this.speakingActor = null;
    this.currentLyric = '';
    this.currentSpeakerLabel = '';
    this.stopToken = 0;
  }

  async ensureStarted() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.82;
      this.master.connect(this.ctx.destination);

      this.roomFilter = this.ctx.createBiquadFilter();
      this.roomFilter.type = 'lowpass';
      this.roomFilter.frequency.value = pilot.doorOpen ? 1600 : 520;

      this.duckGain = this.ctx.createGain();
      this.duckGain.gain.value = 0.30;
      this.roomFilter.connect(this.duckGain);
      this.duckGain.connect(this.master);

      this._startFreesoundHydrophoneBed().catch(() => {});
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }
  }

  async _startFreesoundHydrophoneBed() {
    const loadLoop = async (url, rate, gainVal) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        const buf = await this.ctx.decodeAudioData(arr);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.playbackRate.value = rate;
        const g = this.ctx.createGain();
        g.gain.value = gainVal;
        src.connect(g);
        g.connect(this.roomFilter);
        src.start(0);
      } catch {}
    };
    await loadLoop('../../audio/samples/river_gorge.mp3', 0.68, 0.32);
    await loadLoop('../../audio/samples/ethiopia_field.mp3', 0.82, 0.12);
  }

  playKnightStepChime(legal) {
    this.ensureStarted().then(() => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = legal ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(legal ? 523.25 : 155.56, now);
      if (legal) osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.25);
    });
  }

  syncDoorAndDepth(doorOpen, depthT) {
    if (!this.ctx || !this.roomFilter) return;
    const baseHz = depthT > 0.45 ? 920 : 2800;
    const cutoff = doorOpen ? baseHz : Math.min(460, baseHz * 0.45);
    this.roomFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.18);
  }

  _speakSingleTurn(text, role, actorObj, pitch, rate, token) {
    return new Promise((resolve) => {
      if (token !== this.stopToken) {
        resolve();
        return;
      }
      this.speakingRole = role;
      this.speakingActor = actorObj;
      const nm = actorObj?.def?.name || actorObj?.name || role.toUpperCase();
      this.currentSpeakerLabel = `${nm} | ${role === 'poet' ? 'DRY VOICE' : 'SUNG CARRIER'}`;
      this.currentLyric = `"${text}"`;

      const fallbackMs = Math.max(1800, Math.min(4600, text.length * 50));
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      const timer = setTimeout(done, fallbackMs);

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.pitch = pitch;
          u.rate = rate;
          u.volume = Math.min(1, ((pilot.audioBuses && pilot.audioBuses.voice) ?? 0.9));
          u.onend = () => {
            clearTimeout(timer);
            done();
          };
          u.onerror = () => {
            clearTimeout(timer);
            done();
          };
          window.speechSynthesis.speak(u);
        } catch {}
      }
    });
  }

  async playDuetForClickedActor(clickedActor, lineObj) {
    await this.ensureStarted();
    const token = ++this.stopToken;
    const text =
      (lineObj && lineObj.text) ||
      'The gates open with wings gifted from evolution, and made of marble stones.';
    const replyText = (lineObj && lineObj.heard) || text;
    const f0 = (lineObj && lineObj.voice && lineObj.voice.f0) || 185;
    const carrierPitch = Math.max(0.76, Math.min(1.42, f0 / 155));

    const pool = state.depthT > 0.5 ? abyssWorld.castActors : ringsWorld.surfaceCast;
    const poetActor = clickedActor || pool[0];
    const carrierActor = pool.find((a) => a !== poetActor) || poetActor;

    await this._speakSingleTurn(text, 'poet', poetActor, 0.94, 0.93, token);
    if (token !== this.stopToken) return;
    this.speakingRole = 'breath';
    this.speakingActor = null;
    this.currentLyric = '';
    await new Promise((r) => setTimeout(r, 400));
    if (token !== this.stopToken) return;
    await this._speakSingleTurn(replyText, 'carrier', carrierActor, carrierPitch, 0.88, token);
    if (token === this.stopToken) {
      this.speakingRole = null;
      this.speakingActor = null;
      this.currentLyric = '';
    }
  }
}

const duetEngine = new CleanCodexDuetEngine();

// ---------------------------------------------------------------------------
// 6. Seamless 3-Tier Mode Transitions (Walk <-> Plato Overview <-> -38m Abyss)
// ---------------------------------------------------------------------------
const DIVE_SPLINE_MID = [
  new THREE.Vector3(0.0, 5.2, 58.0),
  new THREE.Vector3(-3.8, 3.9, 36.0),
  new THREE.Vector3(4.5, -14.5, 16.0),
  new THREE.Vector3(0.0, -26.5, 13.0),
];

function getAbyssArrivalPos() {
  const isNarrow = portraitAspect < 0.85;
  return new THREE.Vector3(0.0, ABYSS_FLOOR_Y + (isNarrow ? 3.05 : 2.90), isNarrow ? 12.6 : 9.8);
}

function getOverviewBasePos() {
  const base = new THREE.Vector3(0, 162 * overviewScale, 182 * overviewScale);
  if (Math.abs(state.orbitAzimuth) > 1e-4 || Math.abs(state.orbitPitch) > 1e-4) {
    const sph = new THREE.Spherical().setFromVector3(base);
    sph.theta += state.orbitAzimuth;
    sph.phi = THREE.MathUtils.clamp(sph.phi + state.orbitPitch, 0.22, 1.26);
    base.setFromSpherical(sph);
  }
  return base;
}

function applyDepthAtmosphere(depthT, preset) {
  const surfBg = new THREE.Color('#138bd6');
  const surfFog = new THREE.Color('#165282');
  const abyssBg = new THREE.Color('#051224');
  if (preset && preset.skyTop && currentTimePresetKey !== 'bluehour') {
    surfBg.set(preset.skyTop);
  }
  scene.background.copy(surfBg).lerp(abyssBg, Math.min(1, depthT * 1.35));
  scene.fog.color.copy(surfFog).lerp(abyssBg, Math.min(1, depthT * 1.25));

  const overviewClearance = 1.0 - state.overviewBlend * 0.85;
  scene.fog.density = (0.0014 * overviewClearance) + depthT * 0.0105;
  skyDome.visible = depthT < 0.62;

  // Attenuate surface daylight underwater so -38.0m Foundry brick & kintsugi veins glow with rich contrast!
  const surfFactor = Math.max(0, 1.0 - depthT * 1.15);
  sunLight.intensity = 0.28 + surfFactor * 2.28 + state.overviewBlend * 0.45;
  hemiLight.intensity = 0.46 + surfFactor * 1.02 + state.overviewBlend * 0.35;

  duetEngine.syncDoorAndDepth(pilot.doorOpen, depthT);
}

function syncNotesSheetUI() {
  const dl = document.getElementById('notes-depth-line');
  if (dl) {
    if (state.depthT > 0.75) {
      dl.textContent = 'Mode 3: -38.0 m Submerged Oulipo SCION Cathedral';
    } else if (state.overviewBlend > 0.65) {
      dl.textContent = 'Mode 2: High Plato 4-Ring Overview (+162 m)';
    } else {
      dl.textContent = `Mode 1: Grand Canal Quay & Ring Walk (+${state.walkPos.y.toFixed(1)} m)`;
    }
  }
  const pl = document.getElementById('notes-pilot-line');
  if (pl) {
    const cs = abyssWorld.centerScreen.getState();
    pl.textContent = `Gate: ${pilot.doorOpen ? 'Open' : 'Closed'} | Poem: ${state.selectedPoem} (${POEM_TITLES[state.selectedPoem] || ''}) | Film: ${cs.film?.title || cs.filmId}`;
  }
  const kl = document.getElementById('notes-knight-line');
  if (kl) {
    kl.textContent = `Ouarchpo 3x4: ${ringsWorld.knightTourState.lastStatus}`;
  }
  document.querySelectorAll('[data-atl-mode]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.atlMode === state.mode);
  });
}

function setMode(nextMode, opts = {}) {
  const clean = String(nextMode || 'walk').toLowerCase();
  if (clean === 'overview' || clean === '2') {
    state.mode = 'overview';
    state.stage = 'ring';
    state.targetDepthT = 0.0;
    state.animatingDive = state.depthT > 0.005;
    state.targetOverviewBlend = 1.0;
    state.swoopAnim = null;
    if (opts.instant) {
      state.depthT = 0.0;
      state.overviewBlend = 1.0;
      state.animatingDive = false;
    }
  } else if (clean === 'abyss' || clean === '3' || clean === 'screening') {
    state.mode = 'abyss';
    state.stage = 'screening';
    state.targetOverviewBlend = 0.0;
    state.targetDepthT = 1.0;
    state.animatingDive = true;
    state.abyssWalkOffset.set(0, 0, 0);
    state.abyssYaw = 0;
    state.abyssPitch = 0;
    state.swoopAnim = null;
    if (opts.instant) {
      state.depthT = 1.0;
      state.overviewBlend = 0.0;
      state.animatingDive = false;
    }
  } else {
    state.mode = 'walk';
    state.stage = 'quay';
    state.targetDepthT = 0.0;
    state.animatingDive = state.depthT > 0.005;
    state.targetOverviewBlend = 0.0;
    if (opts.walkTargetPos) {
      const groundY = ringsWorld.getGroundElevation(opts.walkTargetPos.x, opts.walkTargetPos.z);
      const destPos = new THREE.Vector3(opts.walkTargetPos.x, groundY + 1.85, opts.walkTargetPos.z);
      let destYaw = state.walkYaw;
      if (opts.lookAtPos) {
        destYaw = Math.atan2(destPos.x - opts.lookAtPos.x, destPos.z - opts.lookAtPos.z);
      } else {
        destYaw = Math.atan2(destPos.x, destPos.z);
      }
      state.hasWalkedOnQuay = true;
      if (opts.instant) {
        state.walkPos.copy(destPos);
        state.walkYaw = destYaw;
        state.walkPitch = -0.02;
        state.overviewBlend = 0.0;
        state.depthT = 0.0;
        state.animatingDive = false;
      } else {
        state.swoopAnim = {
          t: 0,
          dur: 0.88,
          fromPos: camera.position.clone(),
          toPos: destPos,
          fromYaw: state.walkYaw,
          toYaw: destYaw,
          fromPitch: state.walkPitch,
          toPitch: -0.02,
        };
      }
    } else if (opts.resetVista || !state.hasWalkedOnQuay) {
      const v = getDefaultQuayVistaPose();
      state.hasWalkedOnQuay = false;
      state.walkPos.copy(v.pos);
      state.walkYaw = v.yaw;
      state.walkPitch = v.pitch;
      state.swoopAnim = null;
      if (opts.instant) {
        state.overviewBlend = 0.0;
        state.depthT = 0.0;
        state.animatingDive = false;
      }
    }
  }
  applyDepthAtmosphere(state.depthT, suite.timePresets[currentTimePresetKey]);
  syncNotesSheetUI();
}

function setDepthProgress(t) {
  const clamped = Math.max(0, Math.min(1, Number(t) || 0));
  state.depthT = clamped;
  state.targetDepthT = clamped;
  state.animatingDive = false;
  if (clamped > 0.75) {
    state.mode = 'abyss';
    state.stage = 'screening';
    state.overviewBlend = 0;
    state.targetOverviewBlend = 0;
  } else {
    state.stage = state.overviewBlend > 0.5 ? 'ring' : 'quay';
  }
  applyDepthAtmosphere(state.depthT, suite.timePresets[currentTimePresetKey]);
  syncNotesSheetUI();
}

function startDiveTo(targetT) {
  if (targetT >= 0.5) {
    setMode('abyss');
  } else {
    setMode('walk');
  }
}

// ---------------------------------------------------------------------------
// 7. Pilot Sync, Data Loading & Hidden Tab Atlas Controls
// ---------------------------------------------------------------------------
function applyPilotToScene(nextPilot) {
  pilot = nextPilot;
  if (pilot.poem && POEM_TITLES[pilot.poem]) {
    state.selectedPoem = pilot.poem;
  }
  abyssWorld.syncPilot(pilot);
  duetEngine.syncDoorAndDepth(pilot.doorOpen, state.depthT);
  syncNotesSheetUI();
}
subscribePilotState((next) => applyPilotToScene(next));
applyPilotToScene(pilot);

async function loadDatasets() {
  try {
    const [planRes, codexRes] = await Promise.all([
      fetch('./data/plan.json').then((r) => r.json()),
      fetch('./data/codex_lines.json').then((r) => r.json()),
    ]);
    state.planData = planRes;
    ringsWorld.populatePlanBlocks(planRes);
    (codexRes.poems || []).forEach((p) => {
      state.codexByPoem[p.num] = p;
    });
  } catch (err) {
    console.warn('Atlantis dataset load notice:', err);
  }
}
loadDatasets();

function playPoemDuet(poemNum, actor) {
  const key = String(poemNum || state.selectedPoem || '06').padStart(2, '0');
  state.selectedPoem = key;
  savePilotState({ poem: key });
  const entry = state.codexByPoem[key] || state.codexByPoem['06'];
  const lines = (entry && entry.lines) || [];
  const chosen = lines.length
    ? lines[state.duetsLineCursor++ % lines.length]
    : { text: 'The gates open with wings gifted from evolution, and made of marble stones.' };
  duetEngine.playDuetForClickedActor(actor, chosen);
  syncNotesSheetUI();
}

// Wire hidden Tab / 2-finger-tap Atlas Sheet controls
{
  const filmSel = document.getElementById('sel-oulipo-film');
  if (filmSel) {
    OULIPO_FILMS.forEach((f, idx) => {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = `${String(idx + 1).padStart(2, '0')}. ${f.title} [${f.workshop} - ${f.status.toUpperCase()}]`;
      filmSel.appendChild(opt);
    });
    filmSel.value = 'boucle-la';
    filmSel.addEventListener('change', () => {
      abyssWorld.centerScreen.selectFilm(filmSel.value);
      ringsWorld.ring1Screen.selectFilm(filmSel.value);
      syncNotesSheetUI();
    });
  }

  document.querySelectorAll('[data-atl-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.atlMode;
      setMode(m, { resetVista: m === 'walk' });
    });
  });

  document.querySelectorAll('[data-oulipo-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cm = btn.dataset.oulipoMode;
      abyssWorld.centerScreen.setConstraintMode(cm);
      ringsWorld.ring1Screen.setConstraintMode(cm);
      syncNotesSheetUI();
    });
  });

  document.getElementById('btn-oulipo-sound')?.addEventListener('click', () => {
    abyssWorld.centerScreen.toggleSound();
    syncNotesSheetUI();
  });

  document.getElementById('btn-knight-step')?.addEventListener('click', () => {
    const res = ringsWorld.advanceCanonicalKnightStep();
    duetEngine.playKnightStepChime(Boolean(res.legal));
    syncNotesSheetUI();
  });

  document.getElementById('btn-knight-illegal')?.addEventListener('click', () => {
    const curr = ringsWorld.knightTourState.currentAddr;
    const row = Math.trunc(curr / 10);
    const col = curr % 10;
    const illegalNeighbor = col < 4 ? row * 10 + (col + 1) : row * 10 + (col - 1);
    ringsWorld.stepKnightTour(illegalNeighbor);
    duetEngine.playKnightStepChime(false);
    syncNotesSheetUI();
  });
}

// ---------------------------------------------------------------------------
// 8. In-World Raycast Hover Whispers, Touch Slop Taps, Pinch & WASD Walk
// ---------------------------------------------------------------------------
const whisperEl = document.getElementById('world-whisper');
const speakerLyricEl = document.getElementById('world-speaker-lyric');
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(-99, -99);
const keys = {};

let activeWhisperAnchor = null;
let activeWhisperLead = '';
let activeWhisperMeta = '';
let tapWhisperClearTimer = 0;

function showTransientWhisper(anchor, lead, meta) {
  activeWhisperAnchor = anchor;
  activeWhisperLead = lead;
  activeWhisperMeta = meta;
  clearTimeout(tapWhisperClearTimer);
  tapWhisperClearTimer = setTimeout(() => {
    if (isCoarseMobile()) activeWhisperAnchor = null;
  }, 2500);
}

function handleWorldInteract(info, shiftKey = false) {
  if (!info) return;
  if (info.kind === 'portal') {
    navigateToCityRoute(info.href);
    return;
  }
  if (info.kind === 'abyss-severn-portal') {
    if (shiftKey) {
      navigateToCityRoute(info.href);
    } else {
      savePilotState({ doorOpen: !pilot.doorOpen });
      applyPilotToScene(loadPilotState());
    }
    return;
  }
  if (info.kind === 'severn-door') {
    savePilotState({ doorOpen: !pilot.doorOpen });
    applyPilotToScene(loadPilotState());
    return;
  }
  if (info.kind === 'tripod') {
    if (shiftKey) {
      suite.exposePlate({ locationName: 'Atlantis Grand Canal Quay' });
      triggerShutterFlash();
    } else {
      suite.nextLook();
    }
    return;
  }
  if (info.kind === 'overview-mode') {
    setMode('overview');
    return;
  }
  if (info.kind === 'dive-abyss') {
    setMode('abyss');
    return;
  }
  if (info.kind === 'ascend-rings') {
    setMode('walk', { resetVista: true });
    return;
  }
  if (info.kind === 'walk-target') {
    setMode('walk', { walkTargetPos: info.walkPos });
    return;
  }
  if (info.kind === 'poem-pavilion') {
    if (info.filmId) {
      abyssWorld.centerScreen.selectFilm(info.filmId);
      ringsWorld.ring1Screen.selectFilm(info.filmId);
    }
    setMode('walk', { walkTargetPos: info.walkPos, lookAtPos: info.lookPos });
    playPoemDuet(info.poem, ringsWorld.surfacePoetHero);
    return;
  }
  if (info.kind === 'knight-room') {
    const res = ringsWorld.stepKnightTour(info.addr);
    duetEngine.playKnightStepChime(Boolean(res.legal));
    syncNotesSheetUI();
    return;
  }
  if (info.kind === 'advance-knight-tour') {
    const res = ringsWorld.advanceCanonicalKnightStep();
    duetEngine.playKnightStepChime(Boolean(res.legal));
    syncNotesSheetUI();
    return;
  }
  if (info.kind === 'surface-screen-1') {
    ringsWorld.handleSurfaceScreenInteract(1, shiftKey);
    syncNotesSheetUI();
    return;
  }
  if (info.kind === 'surface-screen-2') {
    ringsWorld.handleSurfaceScreenInteract(2, shiftKey);
    syncNotesSheetUI();
    return;
  }
  if (info.kind === 'abyss-center-screen') {
    abyssWorld.handleCenterScreenClick(shiftKey);
    syncNotesSheetUI();
    return;
  }
  if (info.kind === 'abyss-projector') {
    abyssWorld.handleProjectorClick(shiftKey);
    syncNotesSheetUI();
    return;
  }
  if (info.kind === 'abyss-left-screen') {
    abyssWorld.handleLeftTriptychClick();
    return;
  }
  if (info.kind === 'abyss-right-screen') {
    abyssWorld.handleRightTriptychClick();
    return;
  }
  if (info.kind === 'abyss-reel-rack') {
    abyssWorld.handleReelRackClick();
    syncNotesSheetUI();
    return;
  }
  if (info.kind === 'cycle-parcel') {
    const order = ['player', 'bekele', 'maren'];
    const nxt = order[(order.indexOf(pilot.parcelHolder || 'player') + 1) % order.length];
    savePilotState({ parcelHolder: nxt });
    applyPilotToScene(loadPilotState());
    return;
  }
  if (info.kind === 'surface-poet-hero' || info.kind === 'poet-hero') {
    const ac = info.actor;
    if (ac && ac.v9) {
      ac.evoSeed = (ac.evoSeed || 6) + 1;
      const wingModes = ['marble', 'angel', 'raven', 'folded'];
      evolveHeroPhenotype(ac.v9, {
        poem: '06',
        shotKind: state.depthT > 0.5 ? 'submerged' : 'survey',
        wingsMode: wingModes[ac.evoSeed % wingModes.length],
        bgLuminance: 0.2,
        seed: ac.evoSeed * 19,
      });
    }
    playPoemDuet('06', ac);
    return;
  }
  if (info.kind === 'surface-citizen' || info.kind === 'chorus-actor') {
    playPoemDuet(state.selectedPoem, info.actor);
    return;
  }
  if (info.kind === 'cutout-figure') {
    if (info.cutout) {
      evolveCutoutPhenotype(info.cutout, { poem: state.selectedPoem, bgLuminance: 0.22 });
    }
  }
}

function updateRaycastHover() {
  if (pointerNDC.x < -2 || document.body.classList.contains('mp-tab-open')) return;
  raycaster.setFromCamera(pointerNDC, camera);
  ringsWorld.hoverBuildingHighlight.visible = false;
  activeWhisperAnchor = null;

  if (state.depthT < 0.45) {
    const pHits = raycaster.intersectObjects(ringsWorld.interactMeshes, false);
    if (pHits.length > 0) {
      const info = pHits[0].object.userData.interact;
      if (info && info.getWhisper) {
        const [lead, meta] = info.getWhisper();
        activeWhisperAnchor = info.anchor;
        activeWhisperLead = lead;
        activeWhisperMeta = meta;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }
    }

    const bHits = raycaster.intersectObjects(ringsWorld.blockPickMeshes, false);
    if (bHits.length > 0) {
      const m = bHits[0].object;
      const b = m.userData.block;
      const d = m.userData.dims;
      ringsWorld.hoverBuildingHighlight.position.set(d.wx, QUAY_Y + d.bh * 0.5, d.wz);
      ringsWorld.hoverBuildingHighlight.scale.set(d.bw + 0.35, d.bh + 0.35, d.bd + 0.35);
      ringsWorld.hoverBuildingHighlight.rotation.y = d.rotY;
      ringsWorld.hoverBuildingHighlight.visible = true;

      const title = POEM_TITLES[b.num] || 'Atlantis';
      activeWhisperAnchor = new THREE.Vector3(d.wx, QUAY_Y + d.bh + 1.2, d.wz);
      activeWhisperLead = `Poem ${b.num} (${title}) - "${String(b.text || '').slice(0, 42)}"`;
      activeWhisperMeta = state.overviewBlend > 0.5 ? 'Click to Swoop to Ring Street' : 'Click to Hear Codex Line';
      renderer.domElement.style.cursor = 'pointer';
      return;
    }

    if (state.overviewBlend > 0.45) {
      const rHits = raycaster.intersectObjects(ringsWorld.ringPickMeshes, false);
      if (rHits.length > 0) {
        const rm = rHits[0].object;
        activeWhisperAnchor = rHits[0].point.clone().setY(QUAY_Y + 3.2);
        activeWhisperLead = rm.userData.ringLabel;
        activeWhisperMeta = 'Click to Swoop Onto Ring Quay';
        renderer.domElement.style.cursor = 'pointer';
        return;
      }
    }
  } else {
    const cHits = raycaster.intersectObjects(abyssWorld.interactMeshes, false);
    if (cHits.length > 0) {
      const info = cHits[0].object.userData.interact;
      if (info && info.getWhisper) {
        const [lead, meta] = info.getWhisper();
        activeWhisperAnchor = info.anchor;
        activeWhisperLead = lead;
        activeWhisperMeta = meta;
        renderer.domElement.style.cursor = 'pointer';
        return;
      }
    }
  }
  renderer.domElement.style.cursor = dragging ? 'grabbing' : 'grab';
}

function handleTapAtClientXY(clientX, clientY, shiftKey = false) {
  if (document.body.classList.contains('mp-tab-open')) return false;

  if (state.depthT < 0.45) {
    const propHit = raycastWithTouchSlop(
      raycaster,
      camera,
      renderer.domElement,
      clientX,
      clientY,
      ringsWorld.interactMeshes,
      false,
      18
    );
    if (propHit) {
      const info = propHit.object.userData.interact;
      if (info?.getWhisper) {
        const [lead, meta] = info.getWhisper();
        showTransientWhisper(info.anchor, lead, meta);
      }
      handleWorldInteract(info, shiftKey);
      return true;
    }

    const bHit = raycastWithTouchSlop(
      raycaster,
      camera,
      renderer.domElement,
      clientX,
      clientY,
      ringsWorld.blockPickMeshes,
      false,
      18
    );
    if (bHit) {
      const m = bHit.object;
      const b = m.userData.block;
      const d = m.userData.dims;
      state.selectedBlock = b;
      if (b.num) {
        state.selectedPoem = b.num;
        savePilotState({ poem: b.num });
      }
      if (state.overviewBlend > 0.45) {
        const ang = Math.atan2(d.wx, d.wz);
        const rBldg = Math.hypot(d.wx, d.wz);
        const band = PLATO_RING_BANDS.find((rb) => rBldg >= rb.rIn - 2 && rBldg <= rb.rOut + 2) || PLATO_RING_BANDS[1];
        const streetR = band.walkRadius;
        setMode('walk', {
          walkTargetPos: new THREE.Vector3(Math.sin(ang) * streetR, QUAY_Y, Math.cos(ang) * streetR),
          lookAtPos: new THREE.Vector3(d.wx, QUAY_Y + 3.0, d.wz),
        });
      }
      playPoemDuet(b.num, ringsWorld.surfacePoetHero);
      return true;
    }

    const rHit = raycastWithTouchSlop(
      raycaster,
      camera,
      renderer.domElement,
      clientX,
      clientY,
      ringsWorld.ringPickMeshes,
      false,
      18
    );
    if (rHit && state.overviewBlend > 0.45) {
      const rb = rHit.object.userData.ringBand || PLATO_RING_BANDS[1];
      const pt = rHit.point;
      const ang = Math.atan2(pt.x, pt.z);
      const streetR = rb.walkRadius;
      const target = new THREE.Vector3(Math.sin(ang) * streetR, QUAY_Y, Math.cos(ang) * streetR);
      showTransientWhisper(target.clone().setY(QUAY_Y + 2.8), rb.name, 'Swooping to Ring Street');
      setMode('walk', { walkTargetPos: target });
      return true;
    }
  } else {
    const cHit = raycastWithTouchSlop(
      raycaster,
      camera,
      renderer.domElement,
      clientX,
      clientY,
      abyssWorld.interactMeshes,
      false,
      18
    );
    if (cHit) {
      const info = cHit.object.userData.interact;
      if (info?.getWhisper) {
        const [lead, meta] = info.getWhisper();
        showTransientWhisper(info.anchor, lead, meta);
      }
      handleWorldInteract(info, shiftKey);
      return true;
    }
  }
  return false;
}

const touchRig = mountMobileTouchRig({
  domElement: renderer.domElement,
  mode: () => (state.mode === 'overview' ? 'orbit' : 'walk'),
  onLook: ({ dx, dy }) => {
    if (state.mode === 'overview') {
      state.orbitAzimuth -= dx * 0.0042;
      state.orbitPitch = Math.max(-0.36, Math.min(0.32, state.orbitPitch + dy * 0.0028));
    } else if (state.mode === 'abyss') {
      state.abyssYaw -= dx * 0.0042;
      state.abyssPitch = Math.max(-0.66, Math.min(0.66, state.abyssPitch - dy * 0.0032));
    } else {
      state.walkYaw += dx * 0.0040;
      state.walkPitch = Math.max(-0.68, Math.min(0.68, state.walkPitch - dy * 0.0030));
    }
  },
  onPinch: (deltaScale) => {
    if (state.mode === 'walk') {
      if (deltaScale < -0.036) {
        // Pinch-in from street dives to -38m Oulipo Cathedral
        setMode('abyss');
      } else if (deltaScale > 0.036) {
        // Spread/pinch-out rises to High Plato 4-Ring Overview
        setMode('overview');
      }
    } else if (state.mode === 'overview') {
      if (deltaScale < -0.036) {
        setMode('walk');
      }
    } else if (state.mode === 'abyss') {
      if (deltaScale > 0.036) {
        setMode('walk', { resetVista: true });
      }
    }
  },
  onTap: ({ clientX, clientY, originalEvent }) => {
    handleTapAtClientXY(clientX, clientY, Boolean(originalEvent && originalEvent.shiftKey));
  },
  onDoubleTap: ({ clientX, clientY }) => {
    if (state.mode === 'abyss') {
      const ascHit = raycastWithTouchSlop(
        raycaster,
        camera,
        renderer.domElement,
        clientX,
        clientY,
        [abyssWorld.lightwellHitDisk, abyssWorld.subStairHit],
        false,
        24
      );
      if (ascHit || clientY < window.innerHeight * 0.48) {
        setMode('walk', { resetVista: true });
        return;
      }
      setMode('walk', { resetVista: true });
    } else if (state.mode === 'overview') {
      setMode('walk', { resetVista: true });
    } else {
      setMode('overview');
    }
  },
  onLongPress: ({ clientX, clientY }) => {
    handleTapAtClientXY(clientX, clientY, true);
  },
});

let dragging = false;
let dragMoved = 0;
let lastPt = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || isCoarseMobile()) return;
  dragging = true;
  dragMoved = 0;
  lastPt = { x: e.clientX, y: e.clientY };
});

window.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || isCoarseMobile()) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  if (dragging) {
    const dx = e.clientX - lastPt.x;
    const dy = e.clientY - lastPt.y;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    lastPt = { x: e.clientX, y: e.clientY };
    if (state.mode === 'overview') {
      state.orbitAzimuth -= dx * 0.0036;
      state.orbitPitch = Math.max(-0.36, Math.min(0.32, state.orbitPitch + dy * 0.0025));
    } else if (state.mode === 'abyss') {
      state.abyssYaw -= dx * 0.0032;
      state.abyssPitch = Math.max(-0.62, Math.min(0.62, state.abyssPitch - dy * 0.0026));
    } else {
      state.walkYaw += dx * 0.0032;
      state.walkPitch = Math.max(-0.64, Math.min(0.64, state.walkPitch - dy * 0.0026));
    }
  }
  updateRaycastHover();
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse' || isCoarseMobile()) return;
  if (!dragging) return;
  dragging = false;
  if (dragMoved > 6 || e.target !== renderer.domElement) return;
  handleTapAtClientXY(e.clientX, e.clientY, e.shiftKey);
});

renderer.domElement.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (e.deltaY > 36) {
      if (state.mode === 'overview') setMode('walk');
      else if (state.mode === 'walk') setMode('abyss');
    } else if (e.deltaY < -36) {
      if (state.mode === 'abyss') setMode('walk');
      else if (state.mode === 'walk') setMode('overview');
    }
  },
  { passive: false }
);

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
  keys[e.code] = true;
  if (e.key === '1' || e.code === 'Digit1') {
    setMode('walk', { resetVista: true });
  } else if (e.key === '2' || e.code === 'Digit2') {
    setMode('overview');
  } else if (e.key === '3' || e.code === 'Digit3') {
    setMode('abyss');
  } else if (e.code === 'Space') {
    setTimeout(() => triggerShutterFlash(), 40);
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

window.addEventListener('resize', () => {
  renderer.setPixelRatio(getMobilePixelRatio(2, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  syncViewportFraming();
  if (state.mode === 'walk' && !state.hasWalkedOnQuay && !state.swoopAnim) {
    const v = getDefaultQuayVistaPose();
    state.walkPos.copy(v.pos);
    state.walkYaw = v.yaw;
    state.walkPitch = v.pitch;
  }
  applyDepthAtmosphere(state.depthT, suite.timePresets[currentTimePresetKey]);
});

// ---------------------------------------------------------------------------
// 9. Main Render, Camera Interpolation & Walk/Knight-Room Loop
// ---------------------------------------------------------------------------
let prevT = performance.now() * 0.001;
const _tmpWalkLook = new THREE.Vector3();
const _tmpOverviewLook = new THREE.Vector3(0, 0, -6);
const _tmpAbyssLook = new THREE.Vector3();
const _tmpSurfacePos = new THREE.Vector3();
const _tmpSurfaceLook = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now() * 0.001;
  const dt = Math.min(0.05, Math.max(0.001, now - prevT));
  prevT = now;
  state.frameTick = now;

  // 1. Overview blend & Dive spline interpolation
  if (Math.abs(state.targetOverviewBlend - state.overviewBlend) > 0.002) {
    const diff = state.targetOverviewBlend - state.overviewBlend;
    state.overviewBlend += Math.sign(diff) * Math.min(Math.abs(diff), dt * 1.35);
    applyDepthAtmosphere(state.depthT, suite.timePresets[currentTimePresetKey]);
    syncNotesSheetUI();
  } else {
    state.overviewBlend = state.targetOverviewBlend;
  }

  if (state.animatingDive) {
    const diff = state.targetDepthT - state.depthT;
    if (Math.abs(diff) < 0.003) {
      state.depthT = state.targetDepthT;
      state.animatingDive = false;
    } else {
      state.depthT += Math.sign(diff) * Math.min(Math.abs(diff), dt * 0.58);
    }
    applyDepthAtmosphere(state.depthT, suite.timePresets[currentTimePresetKey]);
    syncNotesSheetUI();
  }

  // 2. Swoop animation from Overview down to a clicked Ring or Poem Pavilion
  if (state.swoopAnim) {
    state.swoopAnim.t += dt / state.swoopAnim.dur;
    const u = Math.min(1, state.swoopAnim.t);
    const ease = u * u * (3 - 2 * u);
    state.walkPos.lerpVectors(state.swoopAnim.fromPos, state.swoopAnim.toPos, ease);
    state.walkYaw = THREE.MathUtils.lerp(state.swoopAnim.fromYaw, state.swoopAnim.toYaw, ease);
    state.walkPitch = THREE.MathUtils.lerp(state.swoopAnim.fromPitch, state.swoopAnim.toPitch, ease);
    if (u >= 1) {
      state.swoopAnim = null;
      syncNotesSheetUI();
    }
  }

  // 3. WASD / Analog Touch Locomotion on Surface Rings OR in -38.0m Abyss
  const moveState = touchRig.getMoveState();
  const keyFwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const keyStrafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const moveFwd = keyFwd + (moveState.active ? moveState.forward : 0);
  const moveStrafe = keyStrafe + (moveState.active ? moveState.strafe : 0);
  const isSprinting = Boolean(keys.ShiftLeft || keys.ShiftRight || moveState.sprint);

  if (state.mode === 'walk' && state.depthT < 0.25 && !state.swoopAnim && (Math.abs(moveFwd) > 0.01 || Math.abs(moveStrafe) > 0.01)) {
    state.hasWalkedOnQuay = true;
    const spd = (isSprinting ? 18.5 : 10.8) * dt;
    // Forward direction from walkYaw (walkYaw = 0 looks along -Z)
    const fx = -Math.sin(state.walkYaw);
    const fz = -Math.cos(state.walkYaw);
    const rx = Math.cos(state.walkYaw);
    const rz = -Math.sin(state.walkYaw);

    const candX = state.walkPos.x + (fx * moveFwd + rx * moveStrafe) * spd;
    const candZ = state.walkPos.z + (fz * moveFwd + rz * moveStrafe) * spd;

    if (ringsWorld.isWalkable(candX, candZ)) {
      state.walkPos.x = candX;
      state.walkPos.z = candZ;
    } else if (ringsWorld.isWalkable(candX, state.walkPos.z)) {
      state.walkPos.x = candX;
    } else if (ringsWorld.isWalkable(state.walkPos.x, candZ)) {
      state.walkPos.z = candZ;
    }

    const targetEyeY = ringsWorld.getGroundElevation(state.walkPos.x, state.walkPos.z) + 1.85;
    state.walkPos.y += (targetEyeY - state.walkPos.y) * Math.min(1, dt * 8);

    // Check if player walked into the Central Citadel Spiral Abyssal Stairwell (r < 2.65m)
    if (Math.hypot(state.walkPos.x, state.walkPos.z) < 2.65) {
      setMode('abyss');
    } else {
      // Check if player stepped onto one of the 12 Ouarchpo Knight's-Tour chambers!
      for (const [addr, entry] of ringsWorld.knightRoomsByAddr.entries()) {
        if (Math.abs(state.walkPos.x - entry.cx) < 2.4 && Math.abs(state.walkPos.z - entry.cz) < 2.4) {
          if (addr !== ringsWorld.knightTourState.currentAddr) {
            const res = ringsWorld.stepKnightTour(addr);
            duetEngine.playKnightStepChime(Boolean(res.legal));
            syncNotesSheetUI();
          }
          break;
        }
      }
    }
  } else if (state.mode === 'abyss' && state.depthT > 0.8 && (Math.abs(moveFwd) > 0.01 || Math.abs(moveStrafe) > 0.01)) {
    const spd = (isSprinting ? 11.0 : 6.8) * dt;
    const fx = -Math.sin(state.abyssYaw);
    const fz = -Math.cos(state.abyssYaw);
    const rx = Math.cos(state.abyssYaw);
    const rz = -Math.sin(state.abyssYaw);
    state.abyssWalkOffset.x += (fx * moveFwd + rx * moveStrafe) * spd;
    state.abyssWalkOffset.z += (fz * moveFwd + rz * moveStrafe) * spd;
    if (state.abyssWalkOffset.length() > 13.5) {
      state.abyssWalkOffset.setLength(13.5);
    }
  }

  // 4. Compute Final Camera Position & Look Target Across Surface Walk <-> Overview <-> Abyss Dive
  const walkLookDist = 26.0;
  _tmpWalkLook.set(
    state.walkPos.x - Math.sin(state.walkYaw) * walkLookDist,
    state.walkPos.y + Math.tan(state.walkPitch) * walkLookDist,
    state.walkPos.z - Math.cos(state.walkYaw) * walkLookDist
  );

  const ovPos = getOverviewBasePos();
  _tmpSurfacePos.lerpVectors(state.walkPos, ovPos, state.overviewBlend);
  _tmpSurfaceLook.lerpVectors(_tmpWalkLook, _tmpOverviewLook, state.overviewBlend);

  if (state.depthT <= 0.001) {
    camera.position.copy(_tmpSurfacePos);
    camera.lookAt(_tmpSurfaceLook);
  } else if (state.depthT >= 0.999) {
    const abBase = getAbyssArrivalPos();
    camera.position.copy(abBase).add(state.abyssWalkOffset);
    const dist = 21.0;
    _tmpAbyssLook.set(
      camera.position.x - Math.sin(state.abyssYaw) * dist,
      ABYSS_FLOOR_Y + 3.35 + Math.tan(state.abyssPitch) * dist * 0.65,
      camera.position.z - Math.cos(state.abyssYaw) * dist
    );
    camera.lookAt(_tmpAbyssLook);
  } else {
    // Smooth Catmull-Rom Dive / Ascent Past +4.00m Datum & Deep-Dive Nautilus
    const abBase = getAbyssArrivalPos();
    const curve = new THREE.CatmullRomCurve3([
      _tmpSurfacePos.clone(),
      ...DIVE_SPLINE_MID,
      abBase,
    ]);
    const lookCurve = new THREE.CatmullRomCurve3([
      _tmpSurfaceLook.clone(),
      new THREE.Vector3(0, 4.0, 34.0),
      new THREE.Vector3(9.5, -16.8, 5.5),
      new THREE.Vector3(0, ABYSS_FLOOR_Y + 3.4, -11.4),
    ]);
    camera.position.copy(curve.getPointAt(state.depthT));
    camera.lookAt(lookCurve.getPointAt(state.depthT));
  }

  // 5. Update Surface Rings World & Submerged Abyss Cathedral
  ringsWorld.update(dt, now, camera.position);
  abyssWorld.update(dt, now, camera.position, duetEngine, state.depthT);

  if (worldRig && typeof worldRig.update === 'function') {
    worldRig.update(camera.position);
  }

  // 6. Project Diegetic Speaker Lyric & 1-Line Hover Whisper (clamped strictly inside viewport)
  if (duetEngine.speakingActor && duetEngine.currentLyric) {
    const sp = duetEngine.speakingActor;
    const spWorld = new THREE.Vector3();
    sp.root.getWorldPosition(spWorld);
    spWorld.y += 2.08 * (sp.hScale || 1.0);
    if (state.depthT > 0.5) {
      abyssWorld.speakerFloorRing.visible = true;
      abyssWorld.speakerFloorRing.position.set(spWorld.x, ABYSS_FLOOR_Y + 0.04, spWorld.z);
    }
    const proj = projectWorldLabel(camera, spWorld, renderer.domElement);
    if (proj.visible) {
      speakerLyricEl.style.display = 'block';
      speakerLyricEl.style.left = `${proj.left}px`;
      speakerLyricEl.style.top = `${proj.top}px`;
      speakerLyricEl.innerHTML = `<span class="sp-tag">${duetEngine.currentSpeakerLabel}</span>${duetEngine.currentLyric}`;
    } else {
      speakerLyricEl.style.display = 'none';
    }
  } else {
    abyssWorld.speakerFloorRing.visible = false;
    speakerLyricEl.style.display = 'none';
  }

  if (activeWhisperAnchor && !document.body.classList.contains('mp-tab-open')) {
    const p = projectWorldLabel(camera, activeWhisperAnchor, renderer.domElement);
    if (p.visible) {
      whisperEl.innerHTML = `${activeWhisperLead}<span class="wh-meta">-- ${activeWhisperMeta}</span>`;
      whisperEl.style.display = 'block';
      const halfW = Math.min(
        Math.floor(window.innerWidth * 0.5) - 12,
        Math.ceil((whisperEl.offsetWidth || 220) * 0.5) + 12
      );
      whisperEl.style.left = `${Math.max(12 + halfW, Math.min(window.innerWidth - 12 - halfW, p.left))}px`;
      whisperEl.style.top = `${Math.max(28, Math.min(window.innerHeight - 20, p.top))}px`;
    } else {
      whisperEl.style.display = 'none';
    }
  } else {
    whisperEl.style.display = 'none';
  }

  renderer.render(scene, camera);
}

// Optional URL query params (?mode=overview | ?mode=abyss | ?depth=1)
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('mode')) {
  setMode(urlParams.get('mode'), { instant: true });
} else if (urlParams.get('depth') !== null) {
  setDepthProgress(Number(urlParams.get('depth')));
} else {
  setMode('walk', { instant: true, resetVista: true });
}

// Expose rich inspection & automated test API on window.__ATLANTIS__
window.__ATLANTIS__ = {
  state,
  camera,
  scene,
  renderer,
  touchRig,
  suite,
  ringsWorld,
  abyssWorld,
  duetEngine,
  castActors: abyssWorld.castActors,
  get poetHero() {
    return state.depthT > 0.5 ? abyssWorld.poetHero : ringsWorld.surfacePoetHero;
  },
  setMode,
  startDiveTo,
  setDepthProgress,
  getCurrentLookLabel,
  OULIPO_FILMS,
  OUXPO_WORKSHOPS,
  OULIPO_PROMPTS,
  KNIGHTS_TOUR_3X4,
  KNIGHTS_TOUR_ROOMS,
  isLegalKnightMove,
  validateKnightsTour,
  testKnightMove: (fromAddr, toAddr) => {
    if (fromAddr !== undefined && fromAddr !== null) {
      ringsWorld.knightTourState.currentAddr = Number(fromAddr);
    }
    return ringsWorld.stepKnightMove ? ringsWorld.stepKnightMove(toAddr) : ringsWorld.stepKnightTour(toAddr);
  },
  selectOulipoFilm: (idOrIdx) => {
    const f = abyssWorld.centerScreen.selectFilm(idOrIdx);
    ringsWorld.ring1Screen.selectFilm(idOrIdx);
    syncNotesSheetUI();
    return f;
  },
  setOulipoConstraint: (mode) => {
    const m = abyssWorld.centerScreen.setConstraintMode(mode);
    ringsWorld.ring1Screen.setConstraintMode(mode);
    syncNotesSheetUI();
    return m;
  },
  getState: () => ({
    mode: state.mode,
    depthT: state.depthT,
    overviewBlend: state.overviewBlend,
    selectedPoem: state.selectedPoem,
    doorOpen: pilot.doorOpen,
    knightTour: { ...ringsWorld.knightTourState },
    centerScreen: abyssWorld.centerScreen.getState(),
    leftScreen: abyssWorld.leftScreen.getState(),
    rightScreen: abyssWorld.rightScreen.getState(),
    ring1Screen: ringsWorld.ring1Screen.getState(),
    ring2Screen: ringsWorld.ring2Screen.getState(),
    filmsCount: OULIPO_FILMS.length,
    workshopsCount: OUXPO_WORKSHOPS.length,
    promptsCount: OULIPO_PROMPTS.length,
  }),
};

animate();
