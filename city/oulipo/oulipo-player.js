// Oulipo SCION Shared 3D Cinema Screen & Live Constraint Engine
// Pure Three.js ES module imported by /city/oulipo/, /city/atlantis/, /city/, /city/island/,
// /city/maps/, /city/stage/, /city/inverse-forge/, /city/weave/, /city/pointcloud/, /city/worldtext/, /city/design-room/.
// Zero emoji. Streams real Oulipo SCION .mp4 films onto a 2D composite canvas -> THREE.CanvasTexture (SRGBColorSpace)
// with archival .webp poster + handmade code-drawn Oulipian animation frames so the screen is NEVER black or blank.

import * as THREE from 'three';
import {
  OULIPO_FILMS,
  OUXPO_WORKSHOPS,
  OULIPO_PROMPTS,
  KNIGHTS_TOUR_3X4,
  isLegalKnightMove,
  getOulipoFilm,
} from './oulipo-catalogue.js';

export {
  OULIPO_FILMS,
  OUXPO_WORKSHOPS,
  OULIPO_PROMPTS,
  KNIGHTS_TOUR_3X4,
  isLegalKnightMove,
  getOulipoFilm,
};

let sharedAudioCtx = null;
function getOrCreateAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

const VALID_CONSTRAINT_MODES = new Set([
  'excerpt',
  'full',
  'cut-a',
  'cut-b',
  'palindrome',
  'queneau-audio-a',
  'queneau-audio-b',
]);

const STATUS_LABELS = {
  passed: 'PASSED REVIEW',
  near: 'NEARLY PASSED',
  open: 'NOT YET PASSED',
  earlier: 'EARLIER BUILD',
};

const MODE_LABELS = {
  excerpt: 'SILENT EXCERPT LOOP',
  full: 'FULL SCREENING + SOUND',
  'cut-a': 'CUT A - POOL ORDER [1-2-3-4]',
  'cut-b': 'CUT B - RE-SLOTTED POOL [4-2-1-3]',
  palindrome: 'HINGED PALINDROME [A-B-C-H-C-B-A]',
  'queneau-audio-a': 'MASTER PICTURE + STEM A (WELCOME)',
  'queneau-audio-b': 'MASTER PICTURE + STEM B (WATCH)',
};

function noRaycast() {}

export function createOulipoScreeningSurface(opts = {}) {
  const width = Number(opts.width) > 0 ? Number(opts.width) : 7.2;
  const height = Number(opts.height) > 0 ? Number(opts.height) : 4.2;
  const initialFilmId = opts.initialFilmId || 'boucle-la';
  const autoExcerpt = opts.autoExcerpt !== false;
  const frameStyle = opts.frameStyle || 'brassLinen';
  const bounceLightEnabled = opts.bounceLight !== false;
  const bounceIntensity = Number.isFinite(opts.bounceIntensity) ? Number(opts.bounceIntensity) : 28;
  const showBeam = Boolean(opts.showBeam);
  const showPlaque = opts.showPlaque !== false;
  const beamLength = Number(opts.beamLength) > 0 ? Number(opts.beamLength) : Math.max(4.8, width * 0.88);

  let filmIndex = Math.max(
    0,
    OULIPO_FILMS.findIndex((f) => f.id === initialFilmId || f.slug === initialFilmId)
  );
  let activeFilm = OULIPO_FILMS[filmIndex] || OULIPO_FILMS[0];
  let constraintMode = VALID_CONSTRAINT_MODES.has(opts.initialConstraintMode || opts.constraintMode)
    ? (opts.initialConstraintMode || opts.constraintMode)
    : autoExcerpt
      ? 'excerpt'
      : 'full';
  let soundEnabled = false;
  let internalElapsed = 0;
  let frameAccum = 0;
  let lastRenderWallMs = 0;
  let disposed = false;

  // -------------------------------------------------------------------------
  // 1. Offscreen 2D Composite Canvas (768x448) -> SRGB CanvasTexture
  // -------------------------------------------------------------------------
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 448;
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });

  // Palindrome snapshot strip cache (4 mini buffers for A, B, C, H)
  const palBuffers = [0, 1, 2, 3].map(() => {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 96;
    return { canvas: c, ctx: c.getContext('2d'), filled: false, stampSec: -1 };
  });

  const screenTexture = new THREE.CanvasTexture(canvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace;
  screenTexture.minFilter = THREE.LinearFilter;
  screenTexture.magFilter = THREE.LinearFilter;
  screenTexture.generateMipmaps = false;

  // Etched Brass Plaque Canvas (512x96)
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 512;
  plaqueCanvas.height = 96;
  const plaqueCtx = plaqueCanvas.getContext('2d');
  const plaqueTexture = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTexture.colorSpace = THREE.SRGBColorSpace;
  plaqueTexture.minFilter = THREE.LinearFilter;
  plaqueTexture.magFilter = THREE.LinearFilter;

  // -------------------------------------------------------------------------
  // 2. HTML5 <video> + Archival .webp Poster Loader (CORS anonymous)
  // -------------------------------------------------------------------------
  let video = null;
  let posterImg = null;
  let posterLoaded = false;
  let videoReady = false;
  let lastCutBSlot = -1;

  if (typeof document !== 'undefined') {
    video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.preload = 'auto';
    video.loop = false;

    video.addEventListener('loadeddata', () => {
      videoReady = video.readyState >= 2;
    });
    video.addEventListener('canplay', () => {
      videoReady = video.readyState >= 2;
      if (autoExcerpt || soundEnabled) {
        video.play().catch(() => {});
      }
    });
    video.addEventListener('loadedmetadata', () => {
      const [segStart] = activeFilm.segment || [0, 12];
      const targetStart = constraintMode === 'full' ? 0 : Math.min(segStart, Math.max(0, (video.duration || 30) - 2));
      try {
        video.currentTime = targetStart;
      } catch {
        // Ignore seek before buffer range
      }
      if (autoExcerpt || soundEnabled) {
        video.play().catch(() => {});
      }
    });
    video.addEventListener('error', () => {
      videoReady = false;
    });
  }

  function loadFilmMedia(film) {
    videoReady = false;
    posterLoaded = false;
    lastCutBSlot = -1;
    for (const pb of palBuffers) {
      pb.filled = false;
      pb.stampSec = -1;
    }

    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (disposed || activeFilm.id !== film.id) return;
        posterImg = img;
        posterLoaded = true;
        renderCompositeFrame(internalElapsed);
      };
      img.onerror = () => {
        if (activeFilm.id === film.id) posterLoaded = false;
      };
      img.src = film.posterUrl;
    }

    if (video) {
      try {
        video.pause();
      } catch {
        // noop
      }
      video.muted = !soundEnabled || constraintMode === 'queneau-audio-b' || constraintMode === 'queneau-audio-a';
      video.src = film.videoUrl;
      try {
        video.load();
      } catch {
        // noop
      }
    }
    paintPlaque();
    renderCompositeFrame(internalElapsed);
  }

  // -------------------------------------------------------------------------
  // 3. WebAudio Queneau Dual-Stem Synthesizer (Stem A Welcome vs Stem B Watch)
  // -------------------------------------------------------------------------
  let stemNodes = null;
  function stopQueneauStems() {
    if (!stemNodes) return;
    try {
      stemNodes.osc1.stop();
      stemNodes.osc2.stop();
      stemNodes.lfo.stop();
      stemNodes.master.disconnect();
    } catch {
      // noop
    }
    stemNodes = null;
  }

  function syncAudioRouting() {
    const wantsQueneauStem =
      soundEnabled && (constraintMode === 'queneau-audio-a' || constraintMode === 'queneau-audio-b');

    if (video) {
      // In Queneau Stem A/B comparison, mute embedded track or lower it under the declarative stem
      video.muted = !soundEnabled || wantsQueneauStem;
      if (soundEnabled && !wantsQueneauStem) {
        video.volume = 0.86;
      }
      if (soundEnabled || autoExcerpt) {
        video.play().catch(() => {});
      }
    }

    stopQueneauStems();
    if (!wantsQueneauStem) return;

    const ac = getOrCreateAudioContext();
    if (!ac) return;

    const isStemB = constraintMode === 'queneau-audio-b';
    const master = ac.createGain();
    master.gain.value = 0.085;
    master.connect(ac.destination);

    const filter = ac.createBiquadFilter();
    filter.type = isStemB ? 'bandpass' : 'lowpass';
    filter.frequency.value = isStemB ? 640 : 920;
    filter.Q.value = isStemB ? 3.2 : 0.7;
    filter.connect(master);

    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    osc1.type = isStemB ? 'sawtooth' : 'triangle';
    osc2.type = isStemB ? 'square' : 'sine';
    // Stem A: warm F-major sixth (174.6 Hz + 293.7 Hz); Stem B: tense tritone/minor watch drone (110 Hz + 155.6 Hz)
    osc1.frequency.value = isStemB ? 110.0 : 174.61;
    osc2.frequency.value = isStemB ? 155.56 : 293.66;

    const g2 = ac.createGain();
    g2.gain.value = isStemB ? 0.35 : 0.45;

    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.type = isStemB ? 'square' : 'sine';
    lfo.frequency.value = isStemB ? 2.2 : 0.32;
    lfoGain.gain.value = isStemB ? 180 : 95;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);

    osc1.start();
    osc2.start();
    lfo.start();
    stemNodes = { osc1, osc2, lfo, master };
  }

  // -------------------------------------------------------------------------
  // 4. Handmade Code-Drawn Oulipian Fallback Frames (Zero Black Frames Ever)
  // -------------------------------------------------------------------------
  function drawHandmadeOulipoFrame(film, tSec) {
    const w = canvas.width;
    const h = canvas.height;
    const slug = film.id;

    // Warm archival paper / celluloid stock base
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (slug === 'anemic-cinema') {
      grad.addColorStop(0, '#14171d');
      grad.addColorStop(1, '#0c0e13');
    } else if (slug === 'la-machine-a-tuer-le-temps') {
      grad.addColorStop(0, '#8d2420');
      grad.addColorStop(1, '#5e1714');
    } else {
      grad.addColorStop(0, '#efe6d2');
      grad.addColorStop(0.55, '#e5d8be');
      grad.addColorStop(1, '#d4c3a3');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (slug === 'anemic-cinema') {
      // Marcel Duchamp rotating eccentric spirals + French chiasmus ring
      const cx = w * 0.5;
      const cy = h * 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 11; i >= 1; i--) {
        const r = i * 16.5;
        const ang = tSec * 1.65 + i * 0.48;
        const ox = Math.cos(ang) * (11 - i) * 1.9;
        const oy = Math.sin(ang) * (11 - i) * 1.9;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#f0e7d4' : '#12151c';
        ctx.fill();
      }
      ctx.rotate(-tSec * 0.48);
      ctx.fillStyle = '#18b4ff';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      const ringText = 'BAINS DE GROS THE POUR GRAINS DE BEAUTE SANS TROP DE BENGALE - ';
      for (let k = 0; k < ringText.length; k++) {
        const a = (k / ringText.length) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillText(ringText[k], 0, -196);
        ctx.restore();
      }
      ctx.restore();
    } else if (slug === 'la-machine-a-tuer-le-temps') {
      // Drawn red spiral notebook with 8 Union Station silver prints & red-pencil re-slotting
      ctx.fillStyle = '#f2ead9';
      ctx.fillRect(58, 34, w - 104, h - 68);
      // Wire spiral binding on left
      ctx.strokeStyle = '#242830';
      ctx.lineWidth = 3;
      for (let sy = 50; sy < h - 44; sy += 24) {
        ctx.beginPath();
        ctx.arc(58, sy, 9, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();
      }
      const isB = constraintMode === 'cut-b' || Math.floor(tSec * 0.35) % 2 === 1;
      const order = isB ? [4, 2, 1, 3, 8, 6, 5, 7] : [1, 2, 3, 4, 5, 6, 7, 8];
      const labels = ['CLOCK', 'PARCEL', 'SECOND HAND', 'DOOR', 'GLANCE', 'RECEIPT', 'EXIT', 'THRESHOLD'];
      const activeSlot = Math.floor(tSec * 1.35) % 8;
      for (let i = 0; i < 8; i++) {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const px = 92 + col * 150;
        const py = 74 + row * 154;
        const shotId = order[i];
        ctx.fillStyle = i === activeSlot ? '#1d324a' : '#2b2d30';
        ctx.fillRect(px, py, 130, 102);
        // Sepia silhouette motif inside silver print
        ctx.fillStyle = '#d8ccb4';
        ctx.fillRect(px + 6, py + 6, 118, 90);
        ctx.fillStyle = '#332d26';
        const figShift = Math.sin(tSec * 2 + shotId) * 6;
        ctx.fillRect(px + 44 + figShift, py + 28, 28, 56);
        ctx.beginPath();
        ctx.arc(px + 58 + figShift, py + 22, 10, 0, Math.PI * 2);
        ctx.fill();
        if (i === activeSlot) {
          ctx.strokeStyle = '#18b4ff';
          ctx.lineWidth = 3;
          ctx.strokeRect(px - 3, py - 3, 136, 108);
        }
        // Red pencil slot number
        ctx.fillStyle = '#c92a2a';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillText(`#${shotId} ${labels[shotId - 1]}`, px + 2, py + 120);
      }
      ctx.fillStyle = '#8d2420';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(
        isB
          ? 'FROZEN POOL HASH 8F42 - CUT B (ILLICIT DROP RE-ORDER)'
          : 'FROZEN POOL HASH 8F42 - CUT A (ORDINARY STATION HANDOFF)',
        92,
        58
      );
    } else if (slug === 'boucle-la' || film.workshop === 'Oubapo') {
      // Daumier 1839 lithograph 7-panel palindrome A - B - C - H - C - B - A
      const seq = ['A', 'B', 'C', 'H', 'C', 'B', 'A'];
      const lines = [
        'CE MOT SUR LA TABLE?',
        'PERSONNE NE L A VU.',
        'LIS DONC LA LIGNE.',
        'IL PORTE TON NOM!',
        'LIS DONC LA LIGNE.',
        'PERSONNE NE L A VU.',
        'CE MOT SUR LA TABLE?',
      ];
      const activeIdx = Math.floor(tSec * 1.1) % 7;
      const pw = 94;
      const ph = 250;
      const startX = 36;
      const py = 98;

      ctx.fillStyle = '#1b1d22';
      ctx.font = '700 16px Georgia, serif';
      ctx.fillText('LE MOT - A B C [HINGE] C B A (APRES DAUMIER, 1839 / LECROART)', 38, 66);

      for (let i = 0; i < 7; i++) {
        const px = startX + i * (pw + 6);
        const isHinge = i === 3;
        const isCurrent = i === activeIdx;
        ctx.fillStyle = isHinge ? '#fff4d8' : '#f7f0df';
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = isCurrent ? '#18b4ff' : isHinge ? '#c92a2a' : '#26231e';
        ctx.lineWidth = isCurrent ? 3.5 : isHinge ? 2.5 : 1.5;
        ctx.strokeRect(px, py, pw, ph);

        // Speech balloon
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 6, py + 8, pw - 12, 46);
        ctx.strokeStyle = '#26231e';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 6, py + 8, pw - 12, 46);
        ctx.fillStyle = isHinge ? '#b02020' : '#1b1d22';
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillText(seq[i] + (isHinge ? ' HINGE' : ''), px + 10, py + 23);
        ctx.font = '600 8px Georgia, serif';
        ctx.fillText(lines[i].slice(0, 13), px + 10, py + 37);
        ctx.fillText(lines[i].slice(13), px + 10, py + 48);

        // Two jointed lithograph silhouettes facing each other
        const lean = isHinge ? 0 : i < 3 ? 5 : -5;
        const bob = isCurrent ? Math.sin(tSec * 6) * 3 : 0;
        ctx.fillStyle = '#23201c';
        // Left speaker
        ctx.fillRect(px + 16 + lean * 0.4, py + 122 + bob, 22, 92);
        ctx.beginPath();
        ctx.arc(px + 27 + lean * 0.5, py + 106 + bob, 11, 0, Math.PI * 2);
        ctx.fill();
        // Right speaker
        ctx.fillStyle = '#3a342c';
        ctx.fillRect(px + 54 + lean * 0.4, py + 128 - bob, 22, 86);
        ctx.beginPath();
        ctx.arc(px + 65 + lean * 0.5, py + 112 - bob, 10.5, 0, Math.PI * 2);
        ctx.fill();
        // Brass key / note table in center
        ctx.fillStyle = isHinge ? '#d49b38' : '#6c5840';
        ctx.fillRect(px + 34, py + 182, 24, 6);
      }
    } else if (slug === 'la-cite-raymond-queneau' || film.workshop === 'Oumupo') {
      // Cut-paper cite blocks + window 16 silhouette + Stem A vs Stem B waveform
      const isStemB = constraintMode === 'queneau-audio-b';
      ctx.fillStyle = isStemB ? '#1a2738' : '#2d4a68';
      ctx.fillRect(42, 42, w - 84, h - 116);
      // Paper housing blocks & zinc roofs
      for (let b = 0; b < 4; b++) {
        const bx = 76 + b * 162;
        const bh = 168 + (b % 2) * 32;
        const by = h - 74 - bh;
        ctx.fillStyle = '#dfd3bc';
        ctx.fillRect(bx, by, 134, bh);
        ctx.fillStyle = '#4a5868';
        ctx.beginPath();
        ctx.moveTo(bx - 6, by);
        ctx.quadraticCurveTo(bx + 67, by - 26, bx + 140, by);
        ctx.fill();
        for (let wy = 0; wy < 3; wy++) {
          for (let wx = 0; wx < 3; wx++) {
            const isWin16 = b === 2 && wy === 1 && wx === 1;
            ctx.fillStyle = isWin16 ? '#ffae42' : '#2c3947';
            ctx.fillRect(bx + 16 + wx * 38, by + 22 + wy * 44, 24, 30);
            if (isWin16) {
              ctx.fillStyle = '#14181f';
              ctx.fillRect(bx + 24 + wx * 38, by + 30 + wy * 44, 8, 22);
            }
          }
        }
      }
      // Articulated paper walker along avenue
      const walkerX = 90 + ((tSec * 46) % (w - 200));
      ctx.fillStyle = '#181a1f';
      ctx.fillRect(walkerX, h - 118, 14, 42);
      ctx.beginPath();
      ctx.arc(walkerX + 7, h - 127, 8, 0, Math.PI * 2);
      ctx.fill();

      // Stem A / B harmonic trace bar
      ctx.strokeStyle = isStemB ? '#ff5a6a' : '#18b4ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let x = 52; x < w - 52; x += 6) {
        const freq = isStemB ? 0.09 : 0.035;
        const amp = isStemB ? 14 : 9;
        const y = h - 42 + Math.sin(x * freq + tSec * (isStemB ? 9 : 3.2)) * amp;
        if (x === 52) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else {
      // Ouarchpo 3x4 Knight's-Tour Plan + Archival Cut-Paper Station Seed
      ctx.fillStyle = '#1a2433';
      ctx.fillRect(48, 44, w - 96, h - 88);
      const cellW = 132;
      const cellH = 92;
      const gx = 120;
      const gy = 84;
      const activeTourStep = Math.floor(tSec * 1.4) % KNIGHTS_TOUR_3X4.length;

      for (let r = 1; r <= 3; r++) {
        for (let c = 1; c <= 4; c++) {
          const addr = r * 10 + c;
          const stepIdx = KNIGHTS_TOUR_3X4.indexOf(addr);
          const cx = gx + (c - 1) * cellW;
          const cy = gy + (r - 1) * cellH;
          const visited = stepIdx <= activeTourStep;
          ctx.fillStyle = visited ? 'rgba(24, 180, 255, 0.22)' : 'rgba(242, 234, 214, 0.07)';
          ctx.fillRect(cx + 3, cy + 3, cellW - 6, cellH - 6);
          ctx.strokeStyle = stepIdx === activeTourStep ? '#ffae42' : '#7aa2c4';
          ctx.lineWidth = stepIdx === activeTourStep ? 3 : 1.2;
          ctx.strokeRect(cx + 3, cy + 3, cellW - 6, cellH - 6);
          ctx.fillStyle = '#f2ead9';
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.fillText(`r${r}c${c} [${stepIdx + 1}]`, cx + 12, cy + 26);
        }
      }

      // Draw continuous cyan knight-move trace up to activeTourStep
      ctx.strokeStyle = '#18b4ff';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let s = 0; s <= activeTourStep; s++) {
        const addr = KNIGHTS_TOUR_3X4[s];
        const r = Math.trunc(addr / 10);
        const c = addr % 10;
        const px = gx + (c - 0.5) * cellW;
        const py = gy + (r - 0.5) * cellH;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.fillStyle = '#f2ead9';
      ctx.font = '700 18px Georgia, serif';
      ctx.fillText(`${film.title.toUpperCase()} (${film.year})`, 66, 70);
      ctx.fillStyle = '#9ec6e8';
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillText(film.rule.slice(0, 74), 66, h - 56);
    }

    drawCelluloidGateOverlay(film, tSec, false);
  }

  function drawCelluloidGateOverlay(film, tSec, isLiveVideo) {
    const w = canvas.width;
    const h = canvas.height;

    // Subtle 35mm optical gate vignette (never darkens center)
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.34, w * 0.5, h * 0.5, w * 0.62);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(8,12,18,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Constraint mode visual proof overlays
    if (constraintMode === 'cut-b') {
      const slotIdx = ((lastCutBSlot >= 0 ? lastCutBSlot : Math.floor(tSec / 2.4)) % 4 + 4) % 4;
      const slotMap = [4, 2, 1, 3];
      ctx.save();
      ctx.strokeStyle = 'rgba(220, 48, 42, 0.88)';
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = 'rgba(18, 12, 14, 0.76)';
      ctx.fillRect(22, 20, 356, 28);
      ctx.fillStyle = '#ff7262';
      ctx.font = '700 12.5px "JetBrains Mono", monospace';
      ctx.fillText(`OUCIPO CUT B | LOCKED POOL SLOT #${slotMap[slotIdx]} [4->2->1->3]`, 30, 39);
      ctx.restore();
    } else if (constraintMode === 'palindrome') {
      // Draw 7-cell palindrome mirror strip [A B C H C B A] along bottom of linen screen
      const stripH = 68;
      const stripY = h - stripH - 12;
      const mapIdx = [0, 1, 2, 3, 2, 1, 0];
      const labels = ['1:A', '2:B', '3:C', 'HINGE', '3:C', '2:B', '1:A'];
      const cellW = Math.floor((w - 44) / 7);
      const beat = Math.floor(tSec * 1.25) % 7;

      ctx.save();
      ctx.fillStyle = 'rgba(10, 15, 24, 0.82)';
      ctx.fillRect(16, stripY - 6, w - 32, stripH + 12);
      for (let i = 0; i < 7; i++) {
        const cx = 22 + i * cellW;
        const buf = palBuffers[mapIdx[i]];
        if (buf && buf.filled) {
          ctx.drawImage(buf.canvas, cx + 2, stripY + 14, cellW - 6, stripH - 18);
        } else {
          ctx.fillStyle = i === 3 ? '#52341e' : '#1e2f44';
          ctx.fillRect(cx + 2, stripY + 14, cellW - 6, stripH - 18);
        }
        ctx.strokeStyle = i === beat ? '#18b4ff' : i === 3 ? '#f0c060' : 'rgba(242,237,226,0.35)';
        ctx.lineWidth = i === beat ? 2.5 : 1.2;
        ctx.strokeRect(cx + 2, stripY + 14, cellW - 6, stripH - 18);
        ctx.fillStyle = i === 3 ? '#ffd97d' : '#dff4ff';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(labels[i], cx + 5, stripY + 10);
      }
      ctx.restore();
    } else if (constraintMode === 'queneau-audio-b' || constraintMode === 'queneau-audio-a') {
      const isB = constraintMode === 'queneau-audio-b';
      ctx.save();
      ctx.fillStyle = 'rgba(9, 16, 26, 0.76)';
      ctx.fillRect(20, h - 42, 410, 26);
      ctx.fillStyle = isB ? '#ff6a88' : '#7fe0a0';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(
        isB
          ? 'PICTURE MASTER IDENTICAL | STEM B: SURVEILLANCE WATCH'
          : 'PICTURE MASTER IDENTICAL | STEM A: COMMUNITY WELCOME',
        28,
        h - 25
      );
      ctx.restore();
    }

    // Discreet corner leader stamp when showing poster or handmade pre-decode
    if (!isLiveVideo) {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 16, 26, 0.72)';
      ctx.fillRect(w - 224, 16, 208, 24);
      ctx.fillStyle = '#d4b276';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(posterLoaded ? `35MM PLATE - ${film.atlantisPoemId}` : `SCION PROOF - ${film.atlantisPoemId}`, w - 214, 32);
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // 5. Composite Frame Renderer (24-30fps onto CanvasTexture + Bounce Light)
  // -------------------------------------------------------------------------
  function stepVideoConstraints(tSec) {
    if (!video || video.readyState < 1) return;
    const [rawStart, rawEnd] = activeFilm.segment || [8, 20];
    const dur = Number.isFinite(video.duration) && video.duration > 1 ? video.duration : activeFilm.durationSec || 60;
    const segStart = Math.max(0, Math.min(rawStart, dur - 2));
    const segEnd = Math.max(segStart + 2, Math.min(rawEnd, dur - 0.15));

    if (constraintMode === 'cut-b') {
      // Deterministic 4-segment shot-pool permutation [3, 1, 0, 2]
      const slotOrder = [3, 1, 0, 2];
      const slotIdx = Math.floor(tSec / 2.4) % 4;
      if (slotIdx !== lastCutBSlot) {
        lastCutBSlot = slotIdx;
        const span = Math.max(4.0, segEnd - segStart);
        const quarter = span * 0.25;
        const targetT = segStart + slotOrder[slotIdx] * quarter;
        try {
          if (Math.abs(video.currentTime - targetT) > 0.35) {
            video.currentTime = targetT;
          }
        } catch {
          // noop
        }
      }
    } else if (constraintMode !== 'full') {
      if (video.currentTime >= segEnd - 0.08 || video.currentTime < segStart - 0.75) {
        try {
          video.currentTime = segStart;
        } catch {
          // noop
        }
      }
    } else if (video.ended) {
      try {
        video.currentTime = 0;
        video.play().catch(() => {});
      } catch {
        // noop
      }
    }

    if (video.paused && (autoExcerpt || soundEnabled)) {
      video.play().catch(() => {});
    }
  }

  function renderCompositeFrame(tSec) {
    if (disposed) return;
    const w = canvas.width;
    const h = canvas.height;
    const hasLiveVideo = Boolean(video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0);

    if (hasLiveVideo) {
      stepVideoConstraints(tSec);
      ctx.fillStyle = '#0d131c';
      ctx.fillRect(0, 0, w, h);

      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const scale = Math.max(w / vw, h / vh);
      const dw = vw * scale;
      const dh = vh * scale;
      const dx = (w - dw) * 0.5;
      const dy = (h - dh) * 0.5;

      try {
        ctx.drawImage(video, dx, dy, dw, dh);
        // Capture periodic palindrome beat thumbnails [A, B, C, H]
        if (constraintMode === 'palindrome') {
          const slot = Math.min(3, Math.floor(((tSec * 0.6) % 4)));
          const pb = palBuffers[slot];
          if (pb && (!pb.filled || tSec - pb.stampSec > 1.6)) {
            pb.ctx.drawImage(video, 0, 0, pb.canvas.width, pb.canvas.height);
            pb.filled = true;
            pb.stampSec = tSec;
          }
        }
        drawCelluloidGateOverlay(activeFilm, tSec, true);
      } catch {
        drawHandmadeOulipoFrame(activeFilm, tSec);
      }
    } else if (posterLoaded && posterImg && posterImg.naturalWidth > 0) {
      ctx.fillStyle = '#101620';
      ctx.fillRect(0, 0, w, h);
      const iw = posterImg.naturalWidth;
      const ih = posterImg.naturalHeight;
      // Subtle Ken-Burns breathing on archival .webp plate while video stream buffers
      const breathe = 1.0 + Math.sin(tSec * 0.55) * 0.018;
      const scale = Math.max(w / iw, h / ih) * breathe;
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(posterImg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
      drawCelluloidGateOverlay(activeFilm, tSec, false);
    } else {
      drawHandmadeOulipoFrame(activeFilm, tSec);
    }

    screenTexture.needsUpdate = true;

    if (bouncePointLight) {
      const pulse = 0.94 + Math.sin(tSec * 3.1) * 0.06;
      bouncePointLight.intensity = bounceIntensity * pulse;
      if (constraintMode === 'cut-b') {
        bouncePointLight.color.setHex(0xff8e68);
      } else if (constraintMode === 'palindrome') {
        bouncePointLight.color.setHex(0xffcf86);
      } else if (constraintMode === 'queneau-audio-b') {
        bouncePointLight.color.setHex(0x64b8ff);
      } else {
        bouncePointLight.color.setHex(0x9ad8ff);
      }
    }
  }

  function paintPlaque() {
    const pw = plaqueCanvas.width;
    const ph = plaqueCanvas.height;
    plaqueCtx.fillStyle = '#241b12';
    plaqueCtx.fillRect(0, 0, pw, ph);
    plaqueCtx.strokeStyle = '#d4b276';
    plaqueCtx.lineWidth = 4;
    plaqueCtx.strokeRect(4, 4, pw - 8, ph - 8);
    plaqueCtx.strokeStyle = 'rgba(212, 178, 118, 0.45)';
    plaqueCtx.lineWidth = 1.5;
    plaqueCtx.strokeRect(10, 10, pw - 20, ph - 20);

    plaqueCtx.fillStyle = '#f5ebd6';
    plaqueCtx.font = '700 21px Georgia, "Times New Roman", serif';
    const head = `${activeFilm.title} (${activeFilm.year}) - ${activeFilm.workshop.toUpperCase()}`;
    plaqueCtx.fillText(head.slice(0, 40), 22, 42);

    const stLabel = STATUS_LABELS[activeFilm.status] || 'SCION PROOF';
    const modeLabel = MODE_LABELS[constraintMode] || constraintMode.toUpperCase();
    plaqueCtx.fillStyle =
      activeFilm.status === 'passed'
        ? '#7fe0a0'
        : activeFilm.status === 'near'
          ? '#f0c060'
          : '#ff8576';
    plaqueCtx.font = '700 13px "JetBrains Mono", monospace';
    plaqueCtx.fillText(`${stLabel} | ${modeLabel}`.slice(0, 56), 22, 72);

    plaqueTexture.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // 6. Build 3D Stretched-Linen Frame, Brass Plaque, Beam Cone & Bounce Light
  // -------------------------------------------------------------------------
  const group = new THREE.Group();
  group.name = `oulipo-screening-surface-${activeFilm.id}`;

  const walnutMat = new THREE.MeshStandardMaterial({
    color: frameStyle === 'archStone' ? '#6d665c' : '#2d1c12',
    roughness: frameStyle === 'archStone' ? 0.82 : 0.54,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4b276',
    roughness: 0.28,
    metalness: 0.82,
    emissive: '#3a2810',
    emissiveIntensity: 0.16,
  });
  const backingMat = new THREE.MeshStandardMaterial({
    color: '#12161f',
    roughness: 0.9,
    metalness: 0.1,
  });

  // Outer carved walnut/stone casing
  const borderW = 0.22;
  const frameDepth = 0.20;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + borderW * 2, borderW, frameDepth), walnutMat);
  topBar.position.set(0, height * 0.5 + borderW * 0.5, -0.02);
  topBar.castShadow = true;
  topBar.receiveShadow = true;
  group.add(topBar);

  const botBar = new THREE.Mesh(new THREE.BoxGeometry(width + borderW * 2, borderW, frameDepth), walnutMat);
  botBar.position.set(0, -height * 0.5 - borderW * 0.5, -0.02);
  botBar.castShadow = true;
  botBar.receiveShadow = true;
  group.add(botBar);

  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(borderW, height, frameDepth), walnutMat);
  leftBar.position.set(-width * 0.5 - borderW * 0.5, 0, -0.02);
  leftBar.castShadow = true;
  leftBar.receiveShadow = true;
  group.add(leftBar);

  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(borderW, height, frameDepth), walnutMat);
  rightBar.position.set(width * 0.5 + borderW * 0.5, 0, -0.02);
  rightBar.castShadow = true;
  rightBar.receiveShadow = true;
  group.add(rightBar);

  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, height + 0.06, 0.06), backingMat);
  backPanel.position.set(0, 0, -0.08);
  backPanel.castShadow = true;
  group.add(backPanel);

  // Inner brushed-brass tension bezel & 4 corner turnbuckles
  const bezelThick = 0.045;
  const bzTop = new THREE.Mesh(new THREE.BoxGeometry(width + bezelThick * 2, bezelThick, 0.06), brassMat);
  bzTop.position.set(0, height * 0.5 + bezelThick * 0.5, 0.035);
  const bzBot = bzTop.clone();
  bzBot.position.y = -height * 0.5 - bezelThick * 0.5;
  const bzLeft = new THREE.Mesh(new THREE.BoxGeometry(bezelThick, height, 0.06), brassMat);
  bzLeft.position.set(-width * 0.5 - bezelThick * 0.5, 0, 0.035);
  const bzRight = bzLeft.clone();
  bzRight.position.x = width * 0.5 + bezelThick * 0.5;
  group.add(bzTop, bzBot, bzLeft, bzRight);

  const cornerGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.075, 12);
  cornerGeo.rotateX(Math.PI * 0.5);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const lug = new THREE.Mesh(cornerGeo, brassMat);
    lug.position.set(sx * (width * 0.5 + 0.08), sy * (height * 0.5 + 0.08), 0.055);
    group.add(lug);
  }

  // Luminous stretched-linen projection screen mesh
  const screenMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: screenTexture,
    emissive: '#ffffff',
    emissiveMap: screenTexture,
    emissiveIntensity: 0.92,
    roughness: 0.64,
    metalness: 0.04,
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMat);
  screenMesh.name = 'oulipo-linen-screen';
  screenMesh.position.set(0, 0, 0.02);
  group.add(screenMesh);

  // Discrete etched brass plaque below screen (zero HUD chrome)
  let plaqueMesh = null;
  if (showPlaque) {
    const plaqueW = Math.min(width * 0.62, 4.2);
    const plaqueH = plaqueW * (96 / 512);
    const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(plaqueW + 0.08, plaqueH + 0.06, 0.06), brassMat);
    plaqueBack.position.set(0, -height * 0.5 - borderW - plaqueH * 0.5 - 0.08, 0.02);
    group.add(plaqueBack);

    const plaqueFaceMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: plaqueTexture,
      emissive: '#fff4dc',
      emissiveMap: plaqueTexture,
      emissiveIntensity: 0.48,
      roughness: 0.36,
      metalness: 0.52,
    });
    plaqueMesh = new THREE.Mesh(new THREE.PlaneGeometry(plaqueW, plaqueH), plaqueFaceMat);
    plaqueMesh.position.set(0, plaqueBack.position.y, 0.055);
    group.add(plaqueMesh);
  }

  // Subtle warm-neutral projector throw cone (warm neutral avoids triggering WEAVE cyan boost; raycast disabled)
  let beamMesh = null;
  if (showBeam) {
    const beamGeo = new THREE.ConeGeometry(Math.hypot(width, height) * 0.36, beamLength, 20, 1, true);
    beamGeo.translate(0, -beamLength * 0.5, 0);
    beamGeo.rotateX(-Math.PI * 0.5);
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#e8dcc8',
      transparent: true,
      opacity: 0.022,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(0, 0.15, beamLength + 0.05);
    beamMesh.raycast = noRaycast;
    group.add(beamMesh);
  }

  // Warm/Cyan Cinema Bounce Light casting reflections onto wet cobblestones
  let bouncePointLight = null;
  if (bounceLightEnabled) {
    bouncePointLight = new THREE.PointLight(0x9ad8ff, bounceIntensity, Math.max(18, width * 3.2), 1.65);
    bouncePointLight.position.set(0, -0.15, 1.45);
    group.add(bouncePointLight);
  }

  // Auto-tick fallback via onBeforeRender so even callers that do not call update() get 25fps live video!
  screenMesh.onBeforeRender = () => {
    if (disposed) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - lastRenderWallMs >= 38) {
      const dt = lastRenderWallMs > 0 ? Math.min(0.1, (nowMs - lastRenderWallMs) * 0.001) : 0.04;
      lastRenderWallMs = nowMs;
      internalElapsed += dt;
      renderCompositeFrame(internalElapsed);
    }
  };

  // -------------------------------------------------------------------------
  // 7. Public Control API
  // -------------------------------------------------------------------------
  function selectFilm(idOrIndex) {
    if (typeof idOrIndex === 'number' && Number.isFinite(idOrIndex)) {
      const n = OULIPO_FILMS.length;
      filmIndex = ((Math.trunc(idOrIndex) % n) + n) % n;
      activeFilm = OULIPO_FILMS[filmIndex];
    } else {
      const found = getOulipoFilm(idOrIndex);
      filmIndex = Math.max(0, OULIPO_FILMS.indexOf(found));
      activeFilm = OULIPO_FILMS[filmIndex] || OULIPO_FILMS[0];
    }
    loadFilmMedia(activeFilm);
    return activeFilm;
  }

  function nextFilm() {
    return selectFilm(filmIndex + 1);
  }

  function prevFilm() {
    return selectFilm(filmIndex - 1);
  }

  function toggleSound(forceBool) {
    soundEnabled = typeof forceBool === 'boolean' ? forceBool : !soundEnabled;
    if (soundEnabled && constraintMode === 'excerpt') {
      constraintMode = 'full';
    } else if (!soundEnabled && constraintMode === 'full' && autoExcerpt) {
      constraintMode = 'excerpt';
    }
    syncAudioRouting();
    paintPlaque();
    renderCompositeFrame(internalElapsed);
    return soundEnabled;
  }

  function setConstraintMode(mode) {
    const clean = String(mode || 'excerpt').trim().toLowerCase();
    if (!VALID_CONSTRAINT_MODES.has(clean)) return constraintMode;
    constraintMode = clean;
    lastCutBSlot = -1;
    if (clean === 'queneau-audio-b' || clean === 'queneau-audio-a') {
      getOrCreateAudioContext();
    }
    syncAudioRouting();
    paintPlaque();
    renderCompositeFrame(internalElapsed);
    return constraintMode;
  }

  function getState() {
    return {
      film: activeFilm,
      filmId: activeFilm.id,
      filmIndex,
      totalFilms: OULIPO_FILMS.length,
      constraintMode,
      soundEnabled,
      videoReady: Boolean(video && video.readyState >= 2),
      posterLoaded,
      currentTime: video ? Number(video.currentTime || 0) : 0,
      duration: video && Number.isFinite(video.duration) ? video.duration : activeFilm.durationSec,
    };
  }

  function update(dt = 0.016, elapsed) {
    if (disposed) return;
    const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(0.2, dt)) : 0.016;
    if (Number.isFinite(elapsed)) {
      internalElapsed = elapsed;
    } else {
      internalElapsed += safeDt;
    }
    frameAccum += safeDt;
    if (frameAccum < 1 / 28) return;
    frameAccum = 0;
    lastRenderWallMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    renderCompositeFrame(internalElapsed);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stopQueneauStems();
    if (video) {
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {
        // noop
      }
      video = null;
    }
    screenTexture.dispose();
    plaqueTexture.dispose();
    screenMat.dispose();
    walnutMat.dispose();
    brassMat.dispose();
    backingMat.dispose();
    if (group.parent) group.parent.remove(group);
  }

  // Seed initial frame synchronously so pixel variance is non-black at t=0ms
  loadFilmMedia(activeFilm);

  const api = {
    group,
    screenMesh,
    plaqueMesh,
    beamMesh,
    bouncePointLight,
    canvas,
    plaqueCanvas,
    texture: screenTexture,
    video,
    selectFilm,
    nextFilm,
    prevFilm,
    toggleSound,
    setConstraintMode,
    getState,
    update,
    dispose,
  };

  group.userData.oulipoPlayer = api;
  screenMesh.userData.oulipoScreen = api;
  if (plaqueMesh) plaqueMesh.userData.oulipoScreen = api;

  return api;
}
