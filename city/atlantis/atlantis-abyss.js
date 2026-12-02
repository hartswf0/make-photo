// Atlantis Submerged Abyss (-38.0 m): Grand Oulipo SCION Kintsugi & Foundry Brick Cathedral
// Two-story arched weathered-brick, carved-limestone, and gold-kintsugi vaulted amphitheater
// with 3 live Oulipo SCION screening surfaces, 35mm projector, 17-Ouxpo reel rack, V9 chorus, and portals.
// Strict zero-emoji rule across all code, comments, and UI strings.

import * as THREE from 'three';
import {
  getFoundryMaterialsSync,
  createWetPuddleMaterial,
  buildFoundryProp,
} from '../shared-foundry-kit.js';
import {
  OULIPO_FILMS,
  OUXPO_WORKSHOPS,
} from '../oulipo/oulipo-catalogue.js';
import { createOulipoScreeningSurface } from '../oulipo/oulipo-player.js';
import { createHeroOrCastV9 } from '../hero-build/anny-hero-v9.js';
import { createArticulated31CutoutRig } from '../hero-build/cutout-31-rig.js';

export const ABYSS_FLOOR_Y = -38.0;

function makeAbyssPlaqueTexture(kicker, title, subtitle = '', accent = '#18b4ff') {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = '#071322';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = accent;
  g.lineWidth = 4;
  g.strokeRect(6, 6, c.width - 12, c.height - 12);
  g.fillStyle = accent;
  g.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  g.fillText(String(kicker || '').slice(0, 48), 26, 48);
  g.fillStyle = '#faf6eb';
  g.font = 'italic 33px Georgia, serif';
  g.fillText(String(title || '').slice(0, 40), 26, 104);
  if (subtitle) {
    g.fillStyle = '#e0b46a';
    g.font = '500 19px ui-monospace, SFMono-Regular, Menlo, monospace';
    g.fillText(String(subtitle || '').slice(0, 54), 26, 158);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTiledWallGeometry(w, h, d, tileMeters = 3.8) {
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

function buildDeepDiveNautilus(mats) {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: '#1f2d3b', roughness: 0.32, metalness: 0.84 });
  const rivetMat = new THREE.MeshStandardMaterial({ color: '#7a91a6', roughness: 0.28, metalness: 0.88 });
  const brass = mats.brushedBrass;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 10.6, 24), hullMat);
  body.rotation.z = Math.PI * 0.5;
  g.add(body);

  for (let rx = -4.6; rx <= 4.6; rx += 1.55) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.045, 8, 28), rivetMat);
    rib.rotation.y = Math.PI * 0.5;
    rib.position.x = rx;
    g.add(rib);
  }
  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.65, 4.5, 24), hullMat);
    cone.rotation.z = dir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    cone.position.x = dir * 7.55;
    g.add(cone);
  }
  for (let k = 0; k < 7; k++) {
    const raker = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.58, 4), rivetMat);
    raker.position.set(-3.0 + k * 0.92, 1.82, 0);
    raker.rotation.z = -0.35;
    g.add(raker);
  }
  const wheelhouse = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.92, 1.2), hullMat);
  wheelhouse.position.set(1.1, 1.78, 0);
  g.add(wheelhouse);

  const salonPort = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 26),
    new THREE.MeshBasicMaterial({ color: '#aef7ff', side: THREE.DoubleSide })
  );
  salonPort.position.set(1.2, 0.2, 1.68);
  g.add(salonPort);

  const salonFrame = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.07, 8, 26), brass);
  salonFrame.position.set(1.2, 0.2, 1.69);
  g.add(salonFrame);

  const beamGeo = new THREE.ConeGeometry(3.4, 20.0, 26, 1, true);
  beamGeo.translate(0, -10.0, 0);
  beamGeo.rotateX(-Math.PI * 0.5);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#46e5ff',
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(1.2, 0.2, 1.75);
  g.add(beam);

  return { group: g, beam, beamMat };
}

export function buildAtlantisAbyssCathedral({
  gltfLoader,
  pilot,
  hitColliderMat,
  worldRigTripodCallback,
}) {
  const root = new THREE.Group();
  root.name = 'AtlantisAbyssCathedral';

  const mats = getFoundryMaterialsSync();
  const interactMeshes = [];
  const registerInteract = (mesh, info) => {
    mesh.userData.interact = info;
    interactMeshes.push(mesh);
    return mesh;
  };

  // -------------------------------------------------------------------------
  // 1. Descent Shaft (+4.00 m Salt Flood Datum -> -22.5 m Oculus Lightwell)
  // -------------------------------------------------------------------------
  const shaftWall = new THREE.Mesh(
    new THREE.CylinderGeometry(24.5, 22.8, 30.0, 48, 1, true),
    new THREE.MeshStandardMaterial({
      map: mats.kintsugi?.map || mats.slate?.map || null,
      color: '#1b2d40',
      roughness: 0.76,
      side: THREE.BackSide,
    })
  );
  shaftWall.position.y = -9.5;
  root.add(shaftWall);

  const datumTorus = new THREE.Mesh(
    new THREE.TorusGeometry(24.2, 0.22, 10, 84),
    new THREE.MeshStandardMaterial({ color: '#faf6eb', emissive: '#faf6eb', emissiveIntensity: 0.78 })
  );
  datumTorus.rotation.x = Math.PI * 0.5;
  datumTorus.position.y = 4.0;
  root.add(datumTorus);

  const shaftDatumPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(8.4, 2.1),
    new THREE.MeshBasicMaterial({
      map: makeAbyssPlaqueTexture(
        'NEVER PAINT OVER THE FLOOD LINE',
        '+4.00 m Salt Datum | Entering Abyss',
        'Descending Past Verne Nautilus to -38.0 m Cathedral',
        '#f2a541'
      ),
      side: THREE.DoubleSide,
    })
  );
  shaftDatumPlaque.position.set(-3.2, -3.2, 14.5);
  shaftDatumPlaque.lookAt(4, 2, 26);
  root.add(shaftDatumPlaque);

  // Volcanic Basalt Formations & Magma Fissures along Descent
  const basaltMat = new THREE.MeshStandardMaterial({ color: '#1f2732', roughness: 0.88 });
  const lavaMat = new THREE.MeshStandardMaterial({
    color: '#ff7a38',
    emissive: '#f25c19',
    emissiveIntensity: 2.1,
    roughness: 0.35,
  });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rad = 18.5 + (i % 3) * 2.4;
    const by = -6.0 - (i % 5) * 3.4;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + (i % 3) * 0.55, 0), basaltMat);
    rock.position.set(Math.cos(a) * rad, by, Math.sin(a) * rad);
    rock.rotation.set(i * 0.5, i * 0.8, 0);
    root.add(rock);
    if (i % 3 === 0) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.38), lavaMat);
      seam.position.set(Math.cos(a) * (rad - 1.1), by - 0.5, Math.sin(a) * (rad - 1.1));
      seam.rotation.y = -a;
      root.add(seam);
    }
  }

  // Deep-Dive Nautilus Submersible Stationed at y = -16.8m
  const diveNautilus = buildDeepDiveNautilus(mats);
  diveNautilus.group.position.set(12.2, -16.8, 6.2);
  diveNautilus.group.rotation.y = -2.35;
  root.add(diveNautilus.group);

  // -------------------------------------------------------------------------
  // 2. Submerged -38.0 m Vaulted Foundry Brick, Limestone & Kintsugi Amphitheater
  // -------------------------------------------------------------------------
  const wetKintsugiFloorMat = createWetPuddleMaterial({
    repeatX: 11,
    repeatY: 11,
    baseColor: 0x0e1622,
    dryRoughness: 0.80,
    puddleRoughness: 0.035,
    cobble: true,
    kintsugiVeins: true,
    seed: 38,
  });

  const floorDisk = new THREE.Mesh(new THREE.CircleGeometry(22.5, 72), wetKintsugiFloorMat);
  floorDisk.rotation.x = -Math.PI * 0.5;
  floorDisk.position.y = ABYSS_FLOOR_Y;
  floorDisk.receiveShadow = true;
  root.add(floorDisk);

  // Gold Kintsugi Concentric Orchestra Rings inlaid in the wet floor
  const goldInlayMat = new THREE.MeshStandardMaterial({
    color: '#e5ba68',
    emissive: '#614210',
    emissiveIntensity: 0.48,
    roughness: 0.22,
    metalness: 0.88,
  });
  const cyanSeamMat = new THREE.MeshStandardMaterial({
    color: '#18b4ff',
    emissive: '#18b4ff',
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });

  for (const rInlay of [6.4, 11.2, 16.0]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rInlay, 0.045, 8, 96), goldInlayMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ABYSS_FLOOR_Y + 0.015;
    root.add(ring);
  }

  // Two-Story Curved Foundry Brick & Carved-Limestone Colonnade (12 Bays around R = 17.6m)
  const NUM_BAYS = 12;
  const COL_R = 16.6;
  const WALL_R = 18.8;
  const BAY_W = (2 * Math.PI * WALL_R) / NUM_BAYS;

  for (let b = 0; b < NUM_BAYS; b++) {
    const ang = (b / NUM_BAYS) * Math.PI * 2;
    const bayGrp = new THREE.Group();
    bayGrp.position.set(0, ABYSS_FLOOR_Y, 0);
    bayGrp.rotation.y = ang;
    root.add(bayGrp);

    // Rear weathered brick & kintsugi two-story drum wall panel
    const wallMat = b % 3 === 1 ? (mats.kintsugi || mats.brickRed) : mats.brickRed;
    const lowerWall = new THREE.Mesh(createTiledWallGeometry(BAY_W + 0.4, 6.4, 0.9, 3.8), wallMat);
    lowerWall.position.set(0, 3.2, -WALL_R);
    lowerWall.receiveShadow = true;
    bayGrp.add(lowerWall);

    const upperWall = new THREE.Mesh(createTiledWallGeometry(BAY_W + 0.4, 6.2, 0.9, 3.8), mats.brickRed);
    upperWall.position.set(0, 9.7, -WALL_R);
    upperWall.receiveShadow = true;
    bayGrp.add(upperWall);

    // Carved pale limestone water-table plinth, mid-gallery entablature cornice, and upper dentil cornice
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(BAY_W + 0.5, 0.52, 1.15), mats.limestone);
    plinth.position.set(0, 0.26, -WALL_R + 0.15);
    bayGrp.add(plinth);

    const midCornice = new THREE.Mesh(new THREE.BoxGeometry(BAY_W + 0.6, 0.48, 2.65), mats.limestone);
    midCornice.position.set(0, 6.45, -COL_R - 0.95);
    midCornice.castShadow = true;
    bayGrp.add(midCornice);

    const topCornice = new THREE.Mesh(new THREE.BoxGeometry(BAY_W + 0.65, 0.62, 1.55), mats.limestone);
    topCornice.position.set(0, 12.95, -WALL_R + 0.35);
    bayGrp.add(topCornice);

    //Dentil blocks along upper cornice
    for (let d = -3; d <= 3; d++) {
      const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.35), mats.limestone);
      dentil.position.set(d * 1.25, 12.52, -WALL_R + 0.95);
      bayGrp.add(dentil);
    }

    // Lower Story Carved Limestone & Gold-Kintsugi Colonnade Pier + Roman Keystone Arch
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 5.8, 16), mats.limestone);
    pier.position.set(BAY_W * 0.42, 3.1, -COL_R);
    pier.castShadow = true;
    bayGrp.add(pier);

    const kSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.55, 1.15, 16), mats.kintsugi || mats.slate);
    kSleeve.position.set(BAY_W * 0.42, 2.2, -COL_R);
    bayGrp.add(kSleeve);

    const kGoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 24), goldInlayMat);
    kGoldRing.rotation.x = Math.PI * 0.5;
    kGoldRing.position.set(BAY_W * 0.42, 2.78, -COL_R);
    bayGrp.add(kGoldRing);

    const archSpan = new THREE.Mesh(
      new THREE.TorusGeometry(BAY_W * 0.34, 0.28, 10, 28, Math.PI),
      mats.limestone
    );
    archSpan.position.set(0, 4.45, -COL_R);
    bayGrp.add(archSpan);

    const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.68), mats.limestone);
    keystone.position.set(0, 6.1, -COL_R);
    bayGrp.add(keystone);

    // Wrought-Iron Upper Gallery Balustrade (y = 6.7 .. 7.85m)
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(BAY_W * 0.86, 0.08, 0.08), mats.wroughtIron);
    railTop.position.set(0, 7.72, -COL_R + 0.1);
    bayGrp.add(railTop);

    const railBot = new THREE.Mesh(new THREE.BoxGeometry(BAY_W * 0.86, 0.07, 0.08), mats.wroughtIron);
    railBot.position.set(0, 6.76, -COL_R + 0.1);
    bayGrp.add(railBot);

    for (let p = -5; p <= 5; p++) {
      const picket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 0.05), mats.wroughtIron);
      picket.position.set(p * (BAY_W * 0.076), 7.24, -COL_R + 0.1);
      bayGrp.add(picket);
    }

    // Two Recessed Mullioned Clerestory Windows per Upper Bay (Cyan & Warm Sodium Glass + Carved Limestone Surrounds!)
    for (const wx of [-BAY_W * 0.23, BAY_W * 0.23]) {
      const isWarm = (b + (wx > 0 ? 1 : 0)) % 3 === 0;
      const glassMat = isWarm ? mats.warmGlass : mats.cyanGlass;

      // Carved pale limestone surround (lintel + keystone + sill + jambs)
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.28, 0.32), mats.limestone);
      lintel.position.set(wx, 11.42, -WALL_R + 0.52);
      const winKey = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.38), mats.limestone);
      winKey.position.set(wx, 11.50, -WALL_R + 0.55);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.20, 0.36), mats.limestone);
      sill.position.set(wx, 8.38, -WALL_R + 0.54);
      const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.86, 0.28), mats.limestone);
      jambL.position.set(wx - 0.82, 9.9, -WALL_R + 0.50);
      const jambR = jambL.clone();
      jambR.position.x = wx + 0.82;
      bayGrp.add(lintel, winKey, sill, jambL, jambR);

      // Recessed glowing glass + dark wrought-iron muntin mullions
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 2.82), glassMat);
      pane.position.set(wx, 9.9, -WALL_R + 0.46);
      bayGrp.add(pane);

      const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.82, 0.08), mats.wroughtIron);
      mullV.position.set(wx, 9.9, -WALL_R + 0.50);
      const mullH1 = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.05, 0.08), mats.wroughtIron);
      mullH1.position.set(wx, 10.4, -WALL_R + 0.50);
      const mullH2 = mullH1.clone();
      mullH2.position.y = 9.4;
      bayGrp.add(mullV, mullH1, mullH2);
    }

    // Vaulted Kintsugi Dome Rib arching from upper cornice up to the Oculus Lightwell!
    const vaultRib = new THREE.Mesh(
      new THREE.TorusGeometry(9.2, 0.18, 8, 28, Math.PI * 0.46),
      b % 2 === 0 ? mats.limestone : goldInlayMat
    );
    vaultRib.rotation.y = Math.PI * 0.5;
    vaultRib.position.set(BAY_W * 0.42, 13.0, -WALL_R + 9.2);
    bayGrp.add(vaultRib);
  }

  // Overhead Nautilus Glass Oculus Lightwell (y = -23.2 m) + Volumetric Underwater Caustic Shafts!
  const oculusGroup = new THREE.Group();
  oculusGroup.position.set(0, ABYSS_FLOOR_Y + 15.2, 0);
  root.add(oculusGroup);

  const oculusRim = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.34, 12, 64), goldInlayMat);
  oculusRim.rotation.x = Math.PI * 0.5;
  oculusGroup.add(oculusRim);

  const oculusInner = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.12, 8, 64), cyanSeamMat);
  oculusInner.rotation.x = Math.PI * 0.5;
  oculusGroup.add(oculusInner);

  for (let r = 0; r < 6; r++) {
    const spoke = new THREE.Mesh(
      new THREE.TorusGeometry(9.4, 0.09, 8, 40, Math.PI),
      cyanSeamMat
    );
    spoke.rotation.y = (r / 6) * Math.PI;
    oculusGroup.add(spoke);
  }

  const causticShafts = [];
  const causticMat = new THREE.MeshBasicMaterial({
    color: '#3ed8ff',
    transparent: true,
    opacity: 0.022,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * Math.PI * 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 8.8, 18, 1, true), causticMat);
    cone.position.set(Math.cos(a) * 5.6, -4.4, Math.sin(a) * 5.6);
    cone.rotation.z = Math.cos(a) * 0.16;
    cone.rotation.x = -Math.sin(a) * 0.16;
    oculusGroup.add(cone);
    causticShafts.push({ mesh: cone, baseAngle: a });
  }

  const lightwellHitDisk = new THREE.Mesh(new THREE.CircleGeometry(10.2, 28), hitColliderMat);
  lightwellHitDisk.rotation.x = Math.PI * 0.5;
  lightwellHitDisk.position.y = 0.5;
  registerInteract(lightwellHitDisk, {
    kind: 'ascend-rings',
    anchor: new THREE.Vector3(0, ABYSS_FLOOR_Y + 14.5, 0),
    getWhisper: () => [
      'Nautilus Kintsugi Glass Lightwell',
      'Click, Double-Tap, or Pinch-Out to Ascend to Plato Rings (Key 1)',
    ],
  });
  oculusGroup.add(lightwellHitDisk);

  // Dual-temperature Cathedral Gallery Lighting (Warm Foundry Brick Contrast + Cyan Oculus + Magenta Stage Rim!)
  const oculusCyanLight = new THREE.PointLight('#18b4ff', 15, 34, 1.45);
  oculusCyanLight.position.set(0, ABYSS_FLOOR_Y + 14.0, 2.0);
  root.add(oculusCyanLight);

  const galleryWarmL = new THREE.PointLight('#ff9c42', 38, 30, 1.45);
  galleryWarmL.position.set(-10.8, ABYSS_FLOOR_Y + 5.8, -3.5);
  root.add(galleryWarmL);

  const galleryWarmR = new THREE.PointLight('#ff9c42', 38, 30, 1.45);
  galleryWarmR.position.set(10.8, ABYSS_FLOOR_Y + 5.8, -3.5);
  root.add(galleryWarmR);

  const stageMagentaAccent = new THREE.PointLight('#ff3d8a', 26, 24, 1.5);
  stageMagentaAccent.position.set(9.2, ABYSS_FLOOR_Y + 4.4, -7.8);
  root.add(stageMagentaAccent);

  const castWarmKey = new THREE.PointLight('#ffd8a8', 24, 22, 1.45);
  castWarmKey.position.set(0, ABYSS_FLOOR_Y + 4.8, 4.2);
  root.add(castWarmKey);

  // -------------------------------------------------------------------------
  // 3. THREE Live Oulipo SCION Screening Surfaces (Center 25-Film Hero + Left/Right Constraint Triptych!)
  // -------------------------------------------------------------------------
  const centerScreen = createOulipoScreeningSurface({
    width: 7.4,
    height: 4.3,
    initialFilmId: 'boucle-la',
    autoExcerpt: true,
    frameStyle: 'brassLinen',
    bounceLight: true,
    bounceIntensity: 13,
    showBeam: false,
  });
  centerScreen.group.position.set(0, ABYSS_FLOOR_Y + 3.75, -11.4);
  root.add(centerScreen.group);

  const centerScreenHit = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.9, 0.9), hitColliderMat);
  registerInteract(centerScreenHit, {
    kind: 'abyss-center-screen',
    anchor: new THREE.Vector3(0, ABYSS_FLOOR_Y + 6.3, -11.4),
    getWhisper: () => {
      const st = centerScreen.getState();
      return [
        `Center Hero Oulipo Screen [${st.filmIndex + 1}/25: ${st.film?.title || st.filmId}]`,
        `Mode: ${st.constraintMode} | Click Next Film | Shift+Click or Hold for Sound`,
      ];
    },
  });
  centerScreen.group.add(centerScreenHit);

  // Left Triptych Screen: Cut A vs Cut B (La Machine a tuer le temps) & Palindrome Hinge (Boucle-la !)
  const leftScreen = createOulipoScreeningSurface({
    width: 4.3,
    height: 2.55,
    initialFilmId: 'la-machine-a-tuer-le-temps',
    initialConstraintMode: 'cut-b',
    autoExcerpt: true,
    frameStyle: 'brassLinen',
    bounceLight: true,
    bounceIntensity: 8,
    showBeam: false,
  });
  leftScreen.group.position.set(-6.75, ABYSS_FLOOR_Y + 3.15, -9.55);
  leftScreen.group.rotation.y = 0.42;
  root.add(leftScreen.group);

  const leftModes = [
    { filmId: 'la-machine-a-tuer-le-temps', mode: 'cut-b', label: 'Cut B Re-Slotted Pool' },
    { filmId: 'la-machine-a-tuer-le-temps', mode: 'cut-a', label: 'Cut A Locked Pool Order' },
    { filmId: 'boucle-la', mode: 'palindrome', label: 'Boucle-la ! Palindrome Hinge' },
  ];
  let leftModeIdx = 0;

  const leftScreenHit = new THREE.Mesh(new THREE.BoxGeometry(4.7, 3.1, 0.8), hitColliderMat);
  registerInteract(leftScreenHit, {
    kind: 'abyss-left-screen',
    anchor: new THREE.Vector3(-6.75, ABYSS_FLOOR_Y + 4.9, -9.55),
    getWhisper: () => [
      `Left Triptych - ${leftModes[leftModeIdx].label}`,
      'Click to Compare Cut A vs Cut B vs Palindrome Hinge',
    ],
  });
  leftScreen.group.add(leftScreenHit);

  // Right Triptych Screen: Soundtrack A vs B (La Cite Raymond Queneau) & Palindrome Hinge
  const rightScreen = createOulipoScreeningSurface({
    width: 4.3,
    height: 2.55,
    initialFilmId: 'la-cite-raymond-queneau',
    initialConstraintMode: 'queneau-audio-b',
    autoExcerpt: true,
    frameStyle: 'brassLinen',
    bounceLight: true,
    bounceIntensity: 8,
    showBeam: false,
  });
  rightScreen.group.position.set(6.75, ABYSS_FLOOR_Y + 3.15, -9.55);
  rightScreen.group.rotation.y = -0.42;
  root.add(rightScreen.group);

  const rightModes = [
    { filmId: 'la-cite-raymond-queneau', mode: 'queneau-audio-b', label: 'Stem B Watch Reading' },
    { filmId: 'la-cite-raymond-queneau', mode: 'queneau-audio-a', label: 'Stem A Welcome Reading' },
    { filmId: 'boucle-la', mode: 'palindrome', label: 'Boucle-la ! Palindrome Hinge' },
  ];
  let rightModeIdx = 0;

  const rightScreenHit = new THREE.Mesh(new THREE.BoxGeometry(4.7, 3.1, 0.8), hitColliderMat);
  registerInteract(rightScreenHit, {
    kind: 'abyss-right-screen',
    anchor: new THREE.Vector3(6.75, ABYSS_FLOOR_Y + 4.9, -9.55),
    getWhisper: () => [
      `Right Triptych - ${rightModes[rightModeIdx].label}`,
      'Click to Toggle Queneau Soundtrack A vs B & Palindrome',
    ],
  });
  rightScreen.group.add(rightScreenHit);

  // -------------------------------------------------------------------------
  // 4. Brushed-Brass 35mm Projector, 17-Ouxpo Reel Rack & Brass Camera Tripod
  // -------------------------------------------------------------------------
  const projectorProp = buildFoundryProp('projector35mm') || new THREE.Group();
  projectorProp.position.set(0, ABYSS_FLOOR_Y, 1.95);
  projectorProp.rotation.y = Math.PI;
  root.add(projectorProp);

  const projectorHit = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.3, 12), hitColliderMat);
  projectorHit.position.set(0, ABYSS_FLOOR_Y + 1.15, 1.95);
  registerInteract(projectorHit, {
    kind: 'abyss-projector',
    anchor: new THREE.Vector3(0, ABYSS_FLOOR_Y + 2.4, 1.95),
    getWhisper: () => {
      const st = centerScreen.getState();
      return [
        `35mm Brass Oulipo Projector (${st.film?.title || st.filmId})`,
        'Click Next Film (25 SCION Reels) | Shift+Click Cycle Constraint Mode',
      ];
    },
  });
  root.add(projectorHit);

  // 17-Ouxpo Reel Rack at (+4.15, FLOOR_Y, +1.55)
  let activeWorkshopIdx = 0;
  const reelRackProp = buildFoundryProp('reelRack') || new THREE.Group();
  reelRackProp.position.set(4.15, ABYSS_FLOOR_Y, 1.55);
  reelRackProp.rotation.y = -0.45;
  root.add(reelRackProp);

  const reelRackHit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 1.2), hitColliderMat);
  reelRackHit.position.set(4.15, ABYSS_FLOOR_Y + 1.2, 1.55);
  registerInteract(reelRackHit, {
    kind: 'abyss-reel-rack',
    anchor: new THREE.Vector3(4.15, ABYSS_FLOOR_Y + 2.55, 1.55),
    getWhisper: () => {
      const ws = OUXPO_WORKSHOPS[activeWorkshopIdx] || OUXPO_WORKSHOPS[0];
      return [
        `17-Ouxpo Reel Rack [${activeWorkshopIdx + 1}/17: ${ws.name} - ${ws.domain}]`,
        `Click to Project ${ws.name} Rule (${ws.operation})`,
      ];
    },
  });
  root.add(reelRackHit);

  // Carved Walnut Cinema Benches for the Chorus
  const benchMat = mats.walnut || new THREE.MeshStandardMaterial({ color: '#4a2c1a', roughness: 0.55 });
  for (const [bx, bz] of [[-3.1, 4.4], [3.1, 4.4], [-3.1, 7.4], [3.1, 7.4]]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.58), benchMat);
    seat.position.set(bx, ABYSS_FLOOR_Y + 0.48, bz);
    seat.castShadow = true;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.52), mats.wroughtIron);
    legL.position.set(bx - 1.05, ABYSS_FLOOR_Y + 0.23, bz);
    const legR = legL.clone();
    legR.position.x = bx + 1.05;
    root.add(seat, legL, legR);
  }

  // -------------------------------------------------------------------------
  // 5. Three Carved Architectural Portals (Severn /city/, Oulipo /city/oulipo/, Stage /city/stage/)
  //    + South Kintsugi Ascent Stair
  // -------------------------------------------------------------------------
  function buildCathedralPortalArch({ x, z, rotY, kicker, title, accent, href, kind = 'portal', isSevernDoor = false }) {
    const pGrp = new THREE.Group();
    pGrp.position.set(x, ABYSS_FLOOR_Y, z);
    pGrp.rotation.y = rotY;
    root.add(pGrp);

    for (const sx of [-1.45, 1.45]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.3, 0.86), mats.limestone);
      jamb.position.set(sx, 2.15, 0);
      jamb.castShadow = true;
      pGrp.add(jamb);
    }
    const crown = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.30, 10, 32, Math.PI), mats.kintsugi || mats.limestone);
    crown.position.set(0, 4.25, 0);
    pGrp.add(crown);

    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.045, 8, 32, Math.PI),
      new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.35 })
    );
    seam.position.set(0, 4.25, 0.42);
    pGrp.add(seam);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.84),
      new THREE.MeshBasicMaterial({ map: makeAbyssPlaqueTexture(kicker, title, '', accent) })
    );
    plaque.position.set(0, 5.15, 0.44);
    pGrp.add(plaque);

    let doorPivot = null;
    if (isSevernDoor) {
      doorPivot = new THREE.Group();
      doorPivot.position.set(-1.05, 0, 0);
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 3.8, 0.14),
        mats.walnut
      );
      leaf.position.set(1.05, 1.9, 0);
      doorPivot.add(leaf);
      pGrp.add(doorPivot);
    } else {
      const veil = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 4.1),
        new THREE.MeshBasicMaterial({
          color: accent,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      veil.position.set(0, 2.08, 0);
      pGrp.add(veil);
    }

    const hit = new THREE.Mesh(new THREE.BoxGeometry(3.6, 5.4, 1.6), hitColliderMat);
    hit.position.y = 2.7;
    registerInteract(hit, {
      kind,
      href,
      anchor: new THREE.Vector3(x, ABYSS_FLOOR_Y + 5.6, z),
      getWhisper: () => [
        `${title} (${kicker})`,
        isSevernDoor
          ? `Click to ${pilot.doorOpen ? 'Close' : 'Open'} Acoustic Seal | Shift+Click Enter /city/`
          : `Click to Enter ${href}`,
      ],
    });
    pGrp.add(hit);
    return { group: pGrp, doorPivot };
  }

  // Left-West Portal -> Severn Threshold & Nolli Block (/city/)
  const severnPortal = buildCathedralPortalArch({
    x: -12.6,
    z: -2.4,
    rotY: 1.15,
    kicker: 'SEVERN ACOUSTIC PORTAL',
    title: 'The Nolli Block (/city/)',
    accent: '#f2a541',
    href: '../',
    kind: 'abyss-severn-portal',
    isSevernDoor: true,
  });

  // Right-East Portal -> Oulipo SCION Courtyard Cinema (/city/oulipo/)
  buildCathedralPortalArch({
    x: 12.6,
    z: -2.4,
    rotY: -1.15,
    kicker: 'OUXPO 13TH WORLD PORTAL',
    title: 'Oulipo Courtyard (/city/oulipo/)',
    accent: '#18b4ff',
    href: '../oulipo/',
    kind: 'portal',
  });

  // South-West Winged Gate Portal -> Hero Stage (/city/stage/#P06-S01)
  buildCathedralPortalArch({
    x: -11.2,
    z: 5.8,
    rotY: 1.88,
    kicker: 'P06 MARBLE WINGED GATE',
    title: 'Hero Stage (/city/stage/)',
    accent: '#7ce8ff',
    href: '../stage/#P06-S01',
    kind: 'portal',
  });

  // South Kintsugi Ascent Stair (z = 13.8 .. 19.8) -> Ascends back to Surface Rings
  const ascentStair = new THREE.Group();
  ascentStair.position.set(0, ABYSS_FLOOR_Y, 0);
  root.add(ascentStair);
  for (let st = 0; st < 12; st++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 0.54), mats.limestone);
    tread.position.set(0, st * 0.28 + 0.14, 13.6 + st * 0.52);
    ascentStair.add(tread);
  }
  const subStairHit = new THREE.Mesh(new THREE.BoxGeometry(4.0, 4.2, 7.2), hitColliderMat);
  subStairHit.position.set(0, ABYSS_FLOOR_Y + 2.1, 16.6);
  registerInteract(subStairHit, {
    kind: 'ascend-rings',
    anchor: new THREE.Vector3(0, ABYSS_FLOOR_Y + 4.2, 16.6),
    getWhisper: () => [
      '12-Step Kintsugi Ascent Stair',
      'Click or Double-Tap to Ascend to Surface Canal Rings (Key 1)',
    ],
  });
  root.add(subStairHit);

  // Bioluminescent Pelagic Silt Particles drifting upward
  const siltCount = 420;
  const siltGeo = new THREE.BufferGeometry();
  const siltPos = new Float32Array(siltCount * 3);
  for (let i = 0; i < siltCount; i++) {
    siltPos[i * 3] = (Math.random() - 0.5) * 44;
    siltPos[i * 3 + 1] = ABYSS_FLOOR_Y + Math.random() * 42;
    siltPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
  }
  siltGeo.setAttribute('position', new THREE.BufferAttribute(siltPos, 3));
  const siltParticles = new THREE.Points(
    siltGeo,
    new THREE.PointsMaterial({ color: '#5fe8ff', size: 0.14, transparent: true, opacity: 0.55 })
  );
  root.add(siltParticles);

  // -------------------------------------------------------------------------
  // 6. 5 Clothed 104-Bone V9 Chorus Singers + Winged V9 Poet Hero + 31-Part Cutout Angel
  // -------------------------------------------------------------------------
  const CAST_DEFS = [
    { id: 'poet', v9Role: 'chorus', archetype: 'adult_m', postureClip: 'idle-talking', name: 'The Poet', role: 'Dry Voice Spine', x: -2.4, z: -3.2, ry: 0.42 },
    { id: 'carrier', v9Role: 'imani', archetype: 'adult_f', postureClip: 'pray', name: 'Codex Carrier', role: 'Twin Sung Voice', x: 2.4, z: -3.2, ry: -0.42 },
    { id: 'bekele', v9Role: 'bekele', archetype: 'elder', postureClip: 'sit-talk', name: 'Bekele', role: 'Archive Keeper', x: -3.1, z: 4.25, ry: 0.14 },
    { id: 'maren', v9Role: 'maren', archetype: 'adult_f', postureClip: 'listen', name: 'Maren', role: 'Severn 2A Witness', x: 3.1, z: 4.05, ry: -2.85 },
    { id: 'june', v9Role: 'june', archetype: 'child7', postureClip: 'greet', name: 'June', role: 'Oulipo Projectionist', x: 1.25, z: 2.05, ry: 2.95 },
  ];

  const castActors = [];
  let poetHeroActor = null;

  CAST_DEFS.forEach((def, idx) => {
    const aRoot = new THREE.Group();
    aRoot.position.set(def.x, ABYSS_FLOOR_Y, def.z);
    aRoot.rotation.y = def.ry;
    root.add(aRoot);

    const hScale = def.archetype === 'child7' ? 0.78 : 1.0;
    const actor = {
      id: def.id,
      def,
      root: aRoot,
      v9: null,
      postureClip: def.postureClip,
      currentClip: def.postureClip,
      hScale,
    };
    castActors.push(actor);

    const hitCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.95 * hScale, 10), hitColliderMat);
    hitCyl.position.y = 0.98 * hScale;
    registerInteract(hitCyl, {
      kind: 'chorus-actor',
      actor,
      anchor: new THREE.Vector3(def.x, ABYSS_FLOOR_Y + 1.95 * hScale, def.z),
      getWhisper: () => [
        `${def.name} - ${def.role}`,
        'Click for 2-Voice Codex Duet',
      ],
    });
    aRoot.add(hitCyl);

    createHeroOrCastV9({
      THREE,
      loader: gltfLoader,
      role: def.v9Role,
      archetype: def.archetype,
      groundY: ABYSS_FLOOR_Y,
      initialClip: def.postureClip,
      glasses: false,
      wingsMode: 'off',
      prop: 'none',
      seed: 40 + idx * 17,
    })
      .then((inst) => {
        if (!inst) return;
        inst.root.position.set(0, 0, 0);
        inst.root.rotation.set(0, 0, 0);
        aRoot.add(inst.root);
        actor.v9 = inst;
        inst.setGroundY(ABYSS_FLOOR_Y);
        inst.playAction(def.postureClip, 0.25);
      })
      .catch(() => {});
  });

  // Winged V9 Poet Hero at (-5.15, ABYSS_FLOOR_Y, -3.65)
  {
    const heroDef = {
      id: 'poet_hero',
      name: 'Atlantis Poet Hero',
      role: 'P06 Marble Winged Threshold',
      x: -5.15,
      z: -3.65,
      ry: 0.56,
    };
    const heroRoot = new THREE.Group();
    heroRoot.position.set(heroDef.x, ABYSS_FLOOR_Y, heroDef.z);
    heroRoot.rotation.y = heroDef.ry;
    root.add(heroRoot);

    poetHeroActor = {
      id: heroDef.id,
      def: heroDef,
      root: heroRoot,
      v9: null,
      postureClip: 'greet',
      currentClip: 'greet',
      hScale: 1.0,
      evoSeed: 6,
    };
    castActors.push(poetHeroActor);

    const heroHit = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 2.02, 12), hitColliderMat);
    heroHit.position.y = 1.01;
    registerInteract(heroHit, {
      kind: 'poet-hero',
      actor: poetHeroActor,
      anchor: new THREE.Vector3(heroDef.x, ABYSS_FLOOR_Y + 2.08, heroDef.z),
      getWhisper: () => [
        `Winged V9 Poet Hero (Wings: ${poetHeroActor.v9 ? poetHeroActor.v9.getWingsMode() : 'marble'})`,
        'Click to Sing P06 Duet & Evolve Marble / Angel Wings',
      ],
    });
    heroRoot.add(heroHit);

    createHeroOrCastV9({
      THREE,
      loader: gltfLoader,
      role: 'poet_hero',
      wingsMode: 'marble',
      glasses: true,
      prop: 'lantern',
      groundY: ABYSS_FLOOR_Y,
      initialClip: 'greet',
      bgLuminance: 0.18,
      seed: 606,
    })
      .then((inst) => {
        if (!inst) return;
        inst.root.position.set(0, 0, 0);
        inst.root.rotation.set(0, 0, 0);
        heroRoot.add(inst.root);
        poetHeroActor.v9 = inst;
        inst.setGroundY(ABYSS_FLOOR_Y);
      })
      .catch(() => {});
  }

  // 31-Part Brass-Pivot Cutout Angel Chorus Figure at (+5.15, ABYSS_FLOOR_Y, -3.65)
  let abyssCutoutAngel = null;
  try {
    abyssCutoutAngel = createArticulated31CutoutRig({
      THREE,
      variant: 'angel_white_robe',
      showBrassPivots: true,
      wingsMode: 'angel',
      groundY: ABYSS_FLOOR_Y,
      seed: 91,
    });
    if (abyssCutoutAngel && abyssCutoutAngel.root) {
      abyssCutoutAngel.root.position.set(5.15, 0, -3.65);
      abyssCutoutAngel.root.rotation.y = -0.56;
      abyssCutoutAngel.playAction('greet');
      root.add(abyssCutoutAngel.root);

      const cHit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.9, 10), hitColliderMat);
      cHit.position.set(5.15, ABYSS_FLOOR_Y + 0.95, -3.65);
      registerInteract(cHit, {
        kind: 'cutout-figure',
        cutout: abyssCutoutAngel,
        anchor: new THREE.Vector3(5.15, ABYSS_FLOOR_Y + 2.05, -3.65),
        getWhisper: () => [
          '31-Part Brass-Pivot Cutout Chorus Angel',
          'Click to Evolve Wings & Chorus Pose',
        ],
      });
      root.add(cHit);
    }
  } catch {}

  // Sealed Severn Parcel (Walnut & Cyan Twine) resting on bench beside Bekele + Speaker Floor Ring
  const parcelMesh = new THREE.Group();
  {
    const pBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.20, 0.25), mats.walnut);
    const pTwineX = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.21, 0.035), cyanSeamMat);
    const pTwineZ = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.21, 0.26), mats.brushedBrass);
    const pHit = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.45), hitColliderMat);
    const parcelAnchor = new THREE.Vector3(-2.35, ABYSS_FLOOR_Y + 1.1, 4.4);
    registerInteract(pHit, {
      kind: 'cycle-parcel',
      anchor: parcelAnchor,
      getWhisper: () => [`Sealed Severn Parcel (${pilot.parcelHolder})`, 'Click to Hand Off Parcel'],
    });
    parcelMesh.userData.anchor = parcelAnchor;
    parcelMesh.add(pBox, pTwineX, pTwineZ, pHit);
  }
  root.add(parcelMesh);

  const speakerFloorRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.035, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#7ce8ff' })
  );
  speakerFloorRing.rotation.x = Math.PI * 0.5;
  speakerFloorRing.visible = false;
  root.add(speakerFloorRing);

  // -------------------------------------------------------------------------
  // 7. Interactive Actions on the 3 Screening Surfaces, Projector & 17-Ouxpo Rack
  // -------------------------------------------------------------------------
  const CONSTRAINT_CYCLE = ['excerpt', 'cut-a', 'cut-b', 'palindrome', 'queneau-audio-b', 'full'];

  function handleCenterScreenClick(shiftKey) {
    if (shiftKey) {
      return { soundEnabled: centerScreen.toggleSound() };
    }
    const film = centerScreen.nextFilm();
    return { film };
  }

  function handleProjectorClick(shiftKey) {
    if (shiftKey) {
      const cur = centerScreen.getState().constraintMode || 'excerpt';
      const nxt = CONSTRAINT_CYCLE[(CONSTRAINT_CYCLE.indexOf(cur) + 1) % CONSTRAINT_CYCLE.length];
      centerScreen.setConstraintMode(nxt);
      return { constraintMode: nxt };
    }
    const film = centerScreen.nextFilm();
    return { film };
  }

  function handleLeftTriptychClick() {
    leftModeIdx = (leftModeIdx + 1) % leftModes.length;
    const spec = leftModes[leftModeIdx];
    leftScreen.selectFilm(spec.filmId);
    leftScreen.setConstraintMode(spec.mode);
    return spec;
  }

  function handleRightTriptychClick() {
    rightModeIdx = (rightModeIdx + 1) % rightModes.length;
    const spec = rightModes[rightModeIdx];
    rightScreen.selectFilm(spec.filmId);
    rightScreen.setConstraintMode(spec.mode);
    return spec;
  }

  function handleReelRackClick() {
    activeWorkshopIdx = (activeWorkshopIdx + 1) % OUXPO_WORKSHOPS.length;
    const ws = OUXPO_WORKSHOPS[activeWorkshopIdx];
    if (ws.representativeFilmId) {
      centerScreen.selectFilm(ws.representativeFilmId);
    }
    if (ws.constraintMode) {
      centerScreen.setConstraintMode(ws.constraintMode);
    }
    return ws;
  }

  function syncPilot(nextPilot) {
    pilot = nextPilot;
    if (severnPortal.doorPivot) {
      severnPortal.doorPivot.rotation.y = pilot.doorOpen ? -1.18 : 0.0;
    }
    const holderActor = castActors.find((a) => a.id === pilot.parcelHolder);
    if (holderActor) {
      parcelMesh.position.set(holderActor.root.position.x + 0.42, ABYSS_FLOOR_Y + 0.66, holderActor.root.position.z + 0.15);
    } else {
      parcelMesh.position.set(-2.35, ABYSS_FLOOR_Y + 0.65, 4.4);
    }
    if (parcelMesh.userData.anchor) {
      parcelMesh.userData.anchor.set(parcelMesh.position.x, parcelMesh.position.y + 0.45, parcelMesh.position.z);
    }
  }
  syncPilot(pilot);

  // -------------------------------------------------------------------------
  // 8. Per-Frame Update
  // -------------------------------------------------------------------------
  const singerGazeTarget = new THREE.Vector3();

  function update(dt, nowSec, cameraPos, duetEngine, depthT) {
    diveNautilus.group.position.y = -16.8 + Math.sin(nowSec * 0.58) * 0.55;
    diveNautilus.beam.rotation.y = Math.sin(nowSec * 0.42) * 0.32;
    diveNautilus.beamMat.opacity = depthT > 0.2 ? 0.13 : 0.03;

    // Slowly rotate overhead underwater caustic light shafts
    for (let i = 0; i < causticShafts.length; i++) {
      const cs = causticShafts[i];
      const a = cs.baseAngle + nowSec * 0.11;
      cs.mesh.position.x = Math.cos(a) * 3.8;
      cs.mesh.position.z = Math.sin(a) * 3.8;
      cs.mesh.rotation.z = Math.cos(a) * 0.15;
      cs.mesh.rotation.x = -Math.sin(a) * 0.15;
    }

    // Drift pelagic silt upward
    const pArr = siltParticles.geometry.attributes.position.array;
    for (let i = 1; i < pArr.length; i += 3) {
      pArr[i] += dt * 0.28;
      if (pArr[i] > 4.0) pArr[i] = ABYSS_FLOOR_Y;
    }
    siltParticles.geometry.attributes.position.needsUpdate = true;

    // Update all 3 live Oulipo SCION screening surfaces
    centerScreen.update(dt, nowSec);
    leftScreen.update(dt, nowSec);
    rightScreen.update(dt, nowSec);

    // Update V9 Chorus Singers + Winged V9 Poet Hero
    const activeSinger = duetEngine ? duetEngine.speakingActor : null;
    if (activeSinger) {
      singerGazeTarget.set(
        activeSinger.root.position.x,
        ABYSS_FLOOR_Y + 1.62 * activeSinger.hScale,
        activeSinger.root.position.z
      );
    } else {
      singerGazeTarget.copy(cameraPos);
    }

    for (const ac of castActors) {
      const isSpeaker = activeSinger === ac;
      if (ac.v9) {
        ac.v9.setGroundY(ABYSS_FLOOR_Y);
        let wantClip = ac.postureClip || 'listen';
        if (isSpeaker) {
          wantClip = 'idle-talking';
        } else if (ac.id === 'poet_hero') {
          wantClip = Math.floor(nowSec * 0.18) % 2 === 0 ? 'greet' : 'listen';
        }
        if (ac.currentClip !== wantClip) {
          ac.currentClip = wantClip;
          ac.v9.playAction(wantClip, 0.28);
        }
        if (!isSpeaker) {
          ac.v9.setJawOpenness(0);
        }
        ac.v9.update(dt, {
          autoLocomotion: false,
          moveSpeed: 0,
          lookTargetVec3: isSpeaker ? cameraPos : singerGazeTarget,
          speaking: isSpeaker,
          talkText: isSpeaker && duetEngine ? duetEngine.currentLyric : '',
          talkProgress: isSpeaker ? ((nowSec * 0.34) % 1) : 0,
          wingFlapBoost: ac.id === 'poet_hero' ? (isSpeaker ? 0.55 : 0.20) : 0,
        });
      }
    }

    if (abyssCutoutAngel && typeof abyssCutoutAngel.update === 'function') {
      abyssCutoutAngel.update(dt, { lookTargetVec3: cameraPos, wingFlapBoost: 0.22 });
    }
  }

  return {
    root,
    interactMeshes,
    lightwellHitDisk,
    subStairHit,
    centerScreen,
    leftScreen,
    rightScreen,
    castActors,
    get poetHero() {
      return poetHeroActor;
    },
    abyssCutoutAngel,
    speakerFloorRing,
    handleCenterScreenClick,
    handleProjectorClick,
    handleLeftTriptychClick,
    handleRightTriptychClick,
    handleReelRackClick,
    syncPilot,
    get activeWorkshop() {
      return OUXPO_WORKSHOPS[activeWorkshopIdx];
    },
    update,
  };
}
