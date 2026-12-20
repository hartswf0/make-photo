/**
 * Leonidas 300 / Second Impact — Trial 065 (Order L-194, Company VII · Moving ballast)
 * Standalone Deterministic 60 Hz Longitudinal Load-Transfer & Pulling Sled Physics Module
 *
 * Reusable ES module for Pilot Trial 065 and downstream Vehicle Swarm trials (019, 033, 067, 076).
 * Zero external dependencies. Strictly seeded PRNG (mulberry32 only; zero unseeded RNG).
 *
 * Units: SI (m, kg, s, N, rad), g = 9.81 m/s^2, Up Back LDraw yard scale = 0.01375 m/LDU.
 */

export const FIXED_STEP_HZ = 60;
export const FIXED_DT_S = 1 / FIXED_STEP_HZ;
export const DEFAULT_SUBSTEPS = 8;
export const GRAVITY_MS2 = 9.81;
export const LDU_TO_METER = 0.01375; // 1 stud (20 LDU) = 0.275 m

/**
 * Deterministic 32-bit PRNG (mulberry32). Strictly seeded; zero unseeded entropy.
 * @param {number} seed uint32 seed
 * @returns {() => number} uniform float in [0, 1)
 */
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic FNV-1a 32-bit hex digest for quantized Cerebro stateHash verification.
 * @param {string} str
 * @returns {string} 8-char lowercase hex hash
 */
export function fnv1aHash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export const DEFAULT_RIG_PARAMS = Object.freeze({
  chassisMass_kg: 3580.0,       // Up Back reference unladen utility truck (3.58 t)
  mountedAxleMass_kg: 145.0,    // Salvaged bent_left pickup rear axle mounted in receiver
  hitchHardwareMass_kg: 35.0,   // Receiver drawbar & pin hardware
  wheelbase_m: 4.145,           // Up Back driveUtility wheelbase
  cgAheadOfRearAxle_m: 0.68,    // Rear-biased wrecker + aft donor axle composite CG ahead of rear axle
  cgHeight_m: 0.84,             // Composite CG height above track
  hitchBehindRearAxle_m: 0.88,  // Drawbar eye aft of rear drive axle
  hitchHeight_m: 1.06,          // Elevated wrecker boom/receiver hitch point creating nose-up pitch moment
  lateralHitchOffset_m: -0.038, // Asymmetry from bent_left donor axle plasticSet_m (3.8 cm left)
  rearTireRadius_m: 0.68,
  frontTireRadius_m: 0.46,
  drivetrainInertia_kgm2: 58.0, // Reflected rear axle + wheels + gearing rotational inertia
  maxWheelTorque_Nm: 21500.0,   // Low-range wheel drive torque (sufficient to spin tires at stall)
  engineIdleRpm: 850.0,
  engineGovRpm: 2650.0,
  gearOverallRatio: 38.0,       // Overall low-range pull ratio
  tirePeakMu: 0.68,             // Peak longitudinal traction coefficient on damp Knoxville clay
  tireSlideMu: 0.50,            // High-slip churning clay dynamic traction coefficient
  tireLateralMu: 0.66,          // Lateral traction ellipse coefficient
  optimalSlipRatio: 0.18,       // Slip ratio at peak clay shear
  rollingResistanceMu: 0.024,   // Front/rear pneumatic tire rolling resistance
  frontSuspStiff_Nm: 155000.0,
  frontSuspDamp_Nsm: 15500.0,
  rearSuspStiff_Nm: 290000.0,
  rearSuspDamp_Nsm: 22000.0,
  pitchInertia_kgm2: 8900.0,
  wheelieStopPitch_rad: 0.085   // Safety wheelie-skid limit (~4.9 deg max nose-up)
});

export const DEFAULT_SLED_PARAMS = Object.freeze({
  frameMass_kg: 1420.0,         // Long green diamond-plate rails
  rearAxleMass_kg: 460.0,       // Rear rolling wheels & axle
  panMass_kg: 580.0,            // Front steel ground-contacting grouser skid pan
  transferDriveMass_kg: 200.0,  // Internal gear/chain transfer mechanism
  ballastBoxMass_kg: 5200.0,    // Traveling weight box loaded with pressed salvage bales (5.20 t)
  drawbarLinkMass_kg: 40.0,     // Heavy chain link coupled to sled pan nose
  sledWheelbase_m: 5.20,        // Rear rolling axle (0) to front skid pan center (5.20 m)
  fixedCgAheadOfRear_m: 1.32,   // CG of fixed sled structure (2700 kg excluding 5200 kg box)
  cgHeight_m: 0.72,
  boxAftStopAheadOfRear_m: 0.18,// Aft stop x-position of ballast box CG over sled rear axle
  boxMaxTravel_m: 4.72,         // Max forward travel along rails (0.18 + 4.72 = 4.90 m, over front pan)
  transferGearRatio: 0.24,      // Box meters advanced per 1.0 m of forward sled wheel rotation
  railUpwardSlope_rad: 0.035,   // Upward rail incline toward front pan (real sled gravity return bias)
  railStaticFrictionMu: 0.22,   // Rail roller/guide static stiction when un-driven
  railKineticFrictionMu: 0.14,
  hitchAheadOfRear_m: 5.55,     // Chain attaches at front edge of skid pan (0.35 m ahead of pan center)
  hitchHeight_m: 0.74,          // Sled front hitch frame bar height
  panCoulombMu: 0.68,           // Steel grouser pan plowing/sliding Coulomb friction on clay
  panViscousDrag_Nsm: 280.0,    // Velocity-dependent soil shear damping on pan
  rearWheelRollingMu: 0.030     // Free-rolling sled rear tire resistance
});

export const DEFAULT_TRACK_PARAMS = Object.freeze({
  grade_rad: 0.0,               // Flat uniform 0-deg lane (eliminates S4 bump/grade confounder)
  drawbarRestLength_m: 2.20,    // Regulation pulling chain rest length
  initialHitchGap_m: 2.15,      // Starts with 0.05 m gentle slack so chain straightens smoothly
  drawbarStiffness_Nm: 260000.0,// Compliant tension-only steel chain stiffness
  drawbarDamping_Nsm: 24000.0,
  drawbarYieldTension_N: 75000.0,
  soilMicroGrainAmp: 0.0025     // Deterministic seeded +-0.25% clay texture grain
});

/**
 * Pure static/quasi-static sled vertical reaction solver.
 * Exported standalone so trials 033 / 067 can query load split at any box offset.
 */
export function solveSledAxleLoads({
  sledParams = DEFAULT_SLED_PARAMS,
  boxOffset_m = 0,
  drawbarTx_N = 0,
  drawbarTy_N = 0,
  sledAccel_ms2 = 0,
  grade_rad = 0
}) {
  const fixedMass =
    sledParams.frameMass_kg +
    sledParams.rearAxleMass_kg +
    sledParams.panMass_kg +
    sledParams.transferDriveMass_kg +
    sledParams.drawbarLinkMass_kg;
  const totalMass = fixedMass + sledParams.ballastBoxMass_kg;
  const clampedOffset = Math.max(0, Math.min(sledParams.boxMaxTravel_m, boxOffset_m));
  const boxX = sledParams.boxAftStopAheadOfRear_m + clampedOffset;
  const compositeCgX =
    (fixedMass * sledParams.fixedCgAheadOfRear_m + sledParams.ballastBoxMass_kg * boxX) / totalMass;

  const cosG = Math.cos(grade_rad);
  const sinG = Math.sin(grade_rad);
  const totalNormalAvailable = Math.max(0, totalMass * GRAVITY_MS2 * cosG - drawbarTy_N);

  // Moment balance about sled rear wheel ground contact (x = 0, y = 0):
  // L * N_pan - x_cg * M * g * cosG + x_hitch * T_y - h_hitch * T_x + h_cg * M * (a + g * sinG) = 0
  const rawPanN =
    (totalMass * GRAVITY_MS2 * cosG * compositeCgX +
      sledParams.hitchHeight_m * drawbarTx_N -
      sledParams.hitchAheadOfRear_m * drawbarTy_N -
      sledParams.cgHeight_m * totalMass * (sledAccel_ms2 + GRAVITY_MS2 * sinG)) /
    sledParams.sledWheelbase_m;

  const panNormalForce_N = Math.max(0, Math.min(totalNormalAvailable, rawPanN));
  const sledRearAxleLoad_N = Math.max(0, totalNormalAvailable - panNormalForce_N);

  return {
    totalSledMass_kg: totalMass,
    compositeCgX_m: compositeCgX,
    panNormalForce_N,
    sledRearAxleLoad_N
  };
}

/**
 * Pure tow-rig longitudinal & hitch-moment vertical axle load solver.
 * Exported standalone for Vehicle Swarm trials (019, 033, 067, 076).
 */
export function solveRigAxleLoads({
  rigParams = DEFAULT_RIG_PARAMS,
  drawbarTx_N = 0,
  drawbarTy_N = 0,
  rigAccel_ms2 = 0,
  grade_rad = 0,
  pitch_rad = 0,
  hitchHeightOverride_m = null
}) {
  const totalRigMass =
    rigParams.chassisMass_kg + rigParams.mountedAxleMass_kg + rigParams.hitchHardwareMass_kg;
  const hHitch = hitchHeightOverride_m != null ? hitchHeightOverride_m : rigParams.hitchHeight_m;
  const cosG = Math.cos(grade_rad);
  const sinG = Math.sin(grade_rad);

  // Total vertical ground reaction required on rig tires (drawbar pulls downward by +drawbarTy_N on rig)
  const totalRigNormal = Math.max(0, totalRigMass * GRAVITY_MS2 * cosG + drawbarTy_N);

  // Pitching moment about rear tire contact patch:
  // Hitch tension (-T_x, -T_y) at (-d_hitch, +h_hitch) creates nose-up moment: h_hitch * T_x + d_hitch * T_y
  const wheelieStopMoment_Nm =
    pitch_rad > rigParams.wheelieStopPitch_rad
      ? (pitch_rad - rigParams.wheelieStopPitch_rad) * 1800000.0
      : 0;

  const noseDownGravity_Nm = totalRigMass * GRAVITY_MS2 * cosG * rigParams.cgAheadOfRearAxle_m;
  const noseUpHitch_Nm = hHitch * drawbarTx_N + rigParams.hitchBehindRearAxle_m * drawbarTy_N;
  const noseUpInertial_Nm =
    rigParams.cgHeight_m * totalRigMass * (rigAccel_ms2 + GRAVITY_MS2 * sinG);

  const rawFrontMoment_Nm =
    noseDownGravity_Nm - noseUpHitch_Nm - noseUpInertial_Nm + wheelieStopMoment_Nm;
  const frontTireLoad_N = Math.max(
    0,
    Math.min(totalRigNormal, rawFrontMoment_Nm / rigParams.wheelbase_m)
  );
  const rearTireLoad_N = Math.max(0, totalRigNormal - frontTireLoad_N);

  return {
    totalRigMass_kg: totalRigMass,
    frontTireLoad_N,
    rearTireLoad_N,
    noseUpHitchMoment_Nm: noseUpHitch_Nm
  };
}

/**
 * Combined longitudinal slip + lateral scrub traction-ellipse tire force solver.
 * @returns {{ longitudinalForce_N: number, lateralForce_N: number, wheelSlip_ratio: number, muEffective: number }}
 */
export function solveTractionEllipse({
  rearNormalForce_N,
  wheelOmega_rads,
  tireRadius_m,
  groundVel_ms,
  steerBias_rad = 0,
  soilGrainFactor = 1.0,
  rigParams = DEFAULT_RIG_PARAMS
}) {
  if (rearNormalForce_N <= 0) {
    return { longitudinalForce_N: 0, lateralForce_N: 0, wheelSlip_ratio: 0, muEffective: 0 };
  }
  const wheelRimVel = wheelOmega_rads * tireRadius_m;
  const vRef = Math.max(Math.abs(wheelRimVel), Math.abs(groundVel_ms), 0.35);
  const slipRatio = Math.max(-1.0, Math.min(1.0, (wheelRimVel - groundVel_ms) / vRef));
  const absSlip = Math.abs(slipRatio);

  // Smooth clay shear traction curve: rises linearly/parabolically to tirePeakMu at optimalSlipRatio,
  // then decays smoothly toward tireSlideMu as high wheelspin churns & polishes the dirt trench.
  const kOpt = rigParams.optimalSlipRatio;
  let muLong;
  if (absSlip <= kOpt) {
    const u = absSlip / kOpt;
    muLong = rigParams.tirePeakMu * (2 * u - u * u);
  } else {
    const excess = Math.min(1, (absSlip - kOpt) / (1 - kOpt));
    const decay = excess * excess * (3 - 2 * excess);
    muLong = rigParams.tirePeakMu - (rigParams.tirePeakMu - rigParams.tireSlideMu) * decay;
  }
  muLong *= soilGrainFactor;

  // Lateral demand from steer / off-center bent_left hitch moment
  const latDemandRatio = Math.min(0.65, Math.abs(Math.tan(steerBias_rad)) * 1.35);
  const ellipseScale = 1 / Math.hypot(1, (latDemandRatio * muLong) / Math.max(0.1, rigParams.tireLateralMu));

  const signedMuLong = Math.sign(slipRatio) * muLong * ellipseScale;
  const longitudinalForce_N = signedMuLong * rearNormalForce_N;
  const lateralForce_N =
    -Math.sign(steerBias_rad || 0) *
    latDemandRatio *
    rigParams.tireLateralMu *
    ellipseScale *
    rearNormalForce_N;

  return {
    longitudinalForce_N,
    lateralForce_N,
    wheelSlip_ratio: slipRatio,
    muEffective: Math.abs(signedMuLong)
  };
}

/**
 * Default deterministic throttle trace as a function of 60 Hz physics tick.
 * Identical across locked_aft, engaged, and drive_disabled runs.
 */
export function defaultThrottleSchedule(tick) {
  if (tick < 15) return 0.0; // 0.25 s static settle window (verifies static vertical load sum)
  if (tick < 135) return (tick - 15) / 120.0; // 2.0 s smooth progressive pull-out throttle application
  return 1.0; // Sustained WOT pull
}

/**
 * Normalize variant / transferMode aliases cleanly.
 */
export function resolveTransferMode(variantOrMode) {
  const key = String(variantOrMode || "control").toLowerCase();
  if (key === "take_alpha" || key === "0x3f82") return "engaged";
  if (key === "take_beta" || key === "0x7a19") return "locked_aft";
  if (key === "variant" || key === "engaged" || key === "transfer_engaged" || key === "b") {
    return "engaged";
  }
  if (
    key === "drive_disabled" ||
    key === "transfer_drive_disabled" ||
    key === "transferdrivedisabled" ||
    key === "c"
  ) {
    return "drive_disabled";
  }
  return "locked_aft";
}

/**
 * Full 60 Hz fixed-step (with selective substeps) Tow-Rig + Weight-Transfer Sled Simulation.
 */
export class LoadTransferSimulation {
  constructor(config = {}) {
    this.rigParams = { ...DEFAULT_RIG_PARAMS, ...(config.rigParams || {}) };
    this.sledParams = { ...DEFAULT_SLED_PARAMS, ...(config.sledParams || {}) };
    this.trackParams = { ...DEFAULT_TRACK_PARAMS, ...(config.trackParams || {}) };
    this.substeps = config.substeps || DEFAULT_SUBSTEPS;
    this.reset(config);
  }

  reset(config = {}) {
    this.seed = ((config.seed != null ? config.seed : 2026065) >>> 0) || 1;
    this.prng = mulberry32(this.seed);

    const controls = config.controls || {};
    const requestedMode =
      controls.transferMode != null
        ? controls.transferMode
        : config.transferMode != null
          ? config.transferMode
          : config.variant || "control";
    this.transferMode = resolveTransferMode(requestedMode);
    this.variantLabel = config.variant || (this.transferMode === "engaged" ? "variant" : this.transferMode === "drive_disabled" ? "drive_disabled" : "control");

    this.hitchHeight_m =
      controls.hitchHeight_m != null ? Number(controls.hitchHeight_m) : this.rigParams.hitchHeight_m;
    this.grade_rad =
      controls.grade_rad != null ? Number(controls.grade_rad) : this.trackParams.grade_rad;
    this.lateralHitchOffset_m =
      controls.lateralHitchOffset_m != null
        ? Number(controls.lateralHitchOffset_m)
        : controls.glancingHit
          ? -0.26
          : this.rigParams.lateralHitchOffset_m;
    this.throttleCap =
      controls.throttleCap != null ? Number(controls.throttleCap) : 1.0;

    // Pre-generate a deterministic spatial soil micro-grain profile every 0.25 m along the 60 m track
    // using seeded mulberry32 so identical spatial positions have consistent deterministic clay grain,
    // and seed perturbations deterministically perturb the micro-grain profile.
    this.soilTable = new Float64Array(256);
    for (let i = 0; i < this.soilTable.length; i++) {
      this.soilTable[i] = 1.0 + (this.prng() * 2.0 - 1.0) * this.trackParams.soilMicroGrainAmp;
    }

    // Mechanical transfer flags — ONLY affect the ballast box rail coupling, NEVER rig/sled drag!
    this.pinLockedAft = this.transferMode === "locked_aft";
    this.transferClutchEngaged = this.transferMode === "engaged";

    // Dynamic state variables
    this.tick = 0;
    this.time_s = 0.0;

    // Sled starts with rear axle at x = 0, nose hitch at x = 6.15 m
    this.sledX_m = 0.0;
    this.sledVel_ms = 0.0;
    this.sledAccel_ms2 = 0.0;
    this.sledBoxOffset_m = 0.0;
    this.sledBoxRelVel_ms = 0.0;

    // Rig starts ahead so initial hitch gap = initialHitchGap_m (leaving 0.12 m slack)
    const initialSledHitchX = this.sledX_m + this.sledParams.hitchAheadOfRear_m;
    const initialRigHitchX = initialSledHitchX + this.trackParams.initialHitchGap_m;
    this.rigRearX_m = initialRigHitchX + this.rigParams.hitchBehindRearAxle_m;
    this.initialRigRearX_m = this.rigRearX_m;
    this.rigVel_ms = 0.0;
    this.rigAccel_ms2 = 0.0;
    this.rigLateralDrift_m = 0.0;
    this.rigYaw_rad = 0.0;

    // Rig suspension pitch & front wheel lift
    this.rigPitch_rad = 0.0;
    this.rigPitchVel_rads = 0.0;
    this.frontTireClearance_m = 0.0;

    // Drivetrain state
    this.wheelOmega_rads = 0.0;
    this.engineRpm = this.rigParams.engineIdleRpm;
    this.throttleOverride = null;
    this.steerInput_rad = 0.0;
    this.brakeInput = 0.0;

    // Cable & contact observables
    this.drawbarTension_N = 0.0;
    this.drawbarTx_N = 0.0;
    this.drawbarTy_N = 0.0;
    this.drawbarSlack_m = Math.max(0, this.trackParams.drawbarRestLength_m - this.trackParams.initialHitchGap_m);
    this.slackTakenUp = false;
    this.slackTakeUpTick = null;
    this.stalled = false;
    this.stallTick = null;
    this.peakMovementStarted = false;
    this.maxIntrusion_m = 0.0008; // Nominal 0.8 mm tire/pan ground compliance tolerance

    // Initial conserved mass & static loads
    const sledLoads = solveSledAxleLoads({
      sledParams: this.sledParams,
      boxOffset_m: 0,
      drawbarTx_N: 0,
      drawbarTy_N: 0,
      sledAccel_ms2: 0,
      grade_rad: this.grade_rad
    });
    const rigLoads = solveRigAxleLoads({
      rigParams: this.rigParams,
      drawbarTx_N: 0,
      drawbarTy_N: 0,
      rigAccel_ms2: 0,
      grade_rad: this.grade_rad,
      pitch_rad: 0,
      hitchHeightOverride_m: this.hitchHeight_m
    });

    this.frontTireLoad_N = rigLoads.frontTireLoad_N;
    this.rearTireLoad_N = rigLoads.rearTireLoad_N;
    this.panNormalForce_N = sledLoads.panNormalForce_N;
    this.sledRearAxleLoad_N = sledLoads.sledRearAxleLoad_N;
    this.wheelSlip_ratio = 0.0;
    this.tractiveForce_N = 0.0;
    this.panDragForce_N = 0.0;

    this.initialTotalMass_kg = rigLoads.totalRigMass_kg + sledLoads.totalSledMass_kg;
    this.events = [];
    this.contactEvents = [];
  }

  soilGrainAt(x_m) {
    const idx = Math.max(0, Math.min(this.soilTable.length - 1, Math.floor(Math.abs(x_m) * 4.0)));
    return this.soilTable[idx];
  }

  setTransferDriveEnabled(enabled) {
    if (!enabled) {
      this.transferClutchEngaged = false;
      if (this.transferMode === "engaged") {
        this.transferMode = "drive_disabled";
      }
    } else if (!this.pinLockedAft) {
      this.transferClutchEngaged = true;
      this.transferMode = "engaged";
    }
  }

  /**
   * Advance one 60 Hz physics tick using `this.substeps` internal contact/cable substeps.
   */
  stepOneTick() {
    const currentTick = this.tick;
    const throttleCmd =
      (this.throttleOverride != null ? this.throttleOverride : defaultThrottleSchedule(currentTick)) *
      this.throttleCap;
    const clampedThrottle = Math.max(0, Math.min(1, throttleCmd));

    const h = FIXED_DT_S / this.substeps;
    const totalRigMass =
      this.rigParams.chassisMass_kg +
      this.rigParams.mountedAxleMass_kg +
      this.rigParams.hitchHardwareMass_kg;
    const fixedSledMass =
      this.sledParams.frameMass_kg +
      this.sledParams.rearAxleMass_kg +
      this.sledParams.panMass_kg +
      this.sledParams.transferDriveMass_kg +
      this.sledParams.drawbarLinkMass_kg;
    const totalSledMass = fixedSledMass + this.sledParams.ballastBoxMass_kg;

    let subPeakTension = 0;
    let subPeakIntrusion = this.maxIntrusion_m;

    for (let s = 0; s < this.substeps; s++) {
      // 1. 2D Hitch coordinates and compliant tension-only drawbar
      const sledHitchX = this.sledX_m + this.sledParams.hitchAheadOfRear_m;
      const sledHitchY = this.sledParams.hitchHeight_m;

      const rigHitchX = this.rigRearX_m - this.rigParams.hitchBehindRearAxle_m * Math.cos(this.rigPitch_rad);
      const rigHitchY =
        this.hitchHeight_m - this.rigParams.hitchBehindRearAxle_m * Math.sin(this.rigPitch_rad);

      const dx = rigHitchX - sledHitchX;
      const dy = rigHitchY - sledHitchY;
      const dist = Math.hypot(dx, dy);
      const ux = dist > 1e-6 ? dx / dist : 1.0;
      const uy = dist > 1e-6 ? dy / dist : 0.0;

      const stretch = dist - this.trackParams.drawbarRestLength_m;
      if (stretch > 0) {
        const relVelAlongLine = (this.rigVel_ms - this.sledVel_ms) * ux;
        const rawT =
          this.trackParams.drawbarStiffness_Nm * stretch +
          this.trackParams.drawbarDamping_Nsm * relVelAlongLine;
        this.drawbarTension_N = Math.max(0, Math.min(this.trackParams.drawbarYieldTension_N, rawT));
        this.drawbarSlack_m = 0.0;

        if (!this.slackTakenUp && this.drawbarTension_N > 180.0) {
          this.slackTakenUp = true;
          this.slackTakeUpTick = currentTick;
          this.events.push({
            tick: currentTick,
            substep: s,
            kind: "slack_leaves_line",
            tension_N: this.drawbarTension_N
          });
        }
      } else {
        this.drawbarTension_N = 0.0;
        this.drawbarSlack_m = -stretch;
      }

      this.drawbarTx_N = this.drawbarTension_N * ux;
      this.drawbarTy_N = this.drawbarTension_N * uy;
      if (this.drawbarTension_N > subPeakTension) subPeakTension = this.drawbarTension_N;

      // 2. Sled vertical normal loads (exact moment balance from current ballast box position)
      const sledLoads = solveSledAxleLoads({
        sledParams: this.sledParams,
        boxOffset_m: this.sledBoxOffset_m,
        drawbarTx_N: this.drawbarTx_N,
        drawbarTy_N: this.drawbarTy_N,
        sledAccel_ms2: this.sledAccel_ms2,
        grade_rad: this.grade_rad
      });
      this.panNormalForce_N = sledLoads.panNormalForce_N;
      this.sledRearAxleLoad_N = sledLoads.sledRearAxleLoad_N;

      // Ground pan intrusion elastic compliance (~0.5 mm to 2.8 mm under heavy load, well within 5 mm tolerance)
      const panIntrusion_m = Math.min(0.0032, 0.0006 + this.panNormalForce_N / 22000000.0);
      if (panIntrusion_m > subPeakIntrusion) subPeakIntrusion = panIntrusion_m;

      // 3. Tow-rig vertical loads & damped pitch/front-wheel-lift dynamics
      const eqRigLoads = solveRigAxleLoads({
        rigParams: this.rigParams,
        drawbarTx_N: this.drawbarTx_N,
        drawbarTy_N: this.drawbarTy_N,
        rigAccel_ms2: this.rigAccel_ms2,
        grade_rad: this.grade_rad,
        pitch_rad: this.rigPitch_rad,
        hitchHeightOverride_m: this.hitchHeight_m
      });

      // Pitch dynamics: target pitch tracks unloading of front suspension + wheelie lift above liftoff
      const staticFrontN =
        (totalRigMass * GRAVITY_MS2 * this.rigParams.cgAheadOfRearAxle_m) /
        this.rigParams.wheelbase_m;
      const frontUnloadDelta_N = staticFrontN - eqRigLoads.frontTireLoad_N;
      let targetPitch_rad =
        frontUnloadDelta_N / (this.rigParams.frontSuspStiff_Nm * this.rigParams.wheelbase_m);

      // If nose-up hitch moment exceeds gravity restoring moment, front wheels lift clear of track
      const excessNoseUp_Nm = Math.max(
        0,
        eqRigLoads.noseUpHitchMoment_Nm -
          totalRigMass * GRAVITY_MS2 * Math.cos(this.grade_rad) * this.rigParams.cgAheadOfRearAxle_m
      );
      if (excessNoseUp_Nm > 0) {
        const liftExtraPitch = Math.min(
          this.rigParams.wheelieStopPitch_rad,
          excessNoseUp_Nm / 240000.0
        );
        targetPitch_rad += liftExtraPitch;
      }

      const pitchSpring_rads2 = 95.0 * (targetPitch_rad - this.rigPitch_rad) - 15.5 * this.rigPitchVel_rads;
      this.rigPitchVel_rads += pitchSpring_rads2 * h;
      this.rigPitch_rad = Math.max(-0.03, Math.min(0.11, this.rigPitch_rad + this.rigPitchVel_rads * h));

      // Front tire clearance above flat dirt when front axle is unloaded
      if (eqRigLoads.frontTireLoad_N <= 1.0 && excessNoseUp_Nm > 0) {
        const droopPitch = staticFrontN / (this.rigParams.frontSuspStiff_Nm * this.rigParams.wheelbase_m);
        this.frontTireClearance_m = Math.max(
          0,
          (this.rigPitch_rad - droopPitch) * this.rigParams.wheelbase_m
        );
        this.frontTireLoad_N = 0.0;
        this.rearTireLoad_N = eqRigLoads.frontTireLoad_N + eqRigLoads.rearTireLoad_N;
      } else {
        this.frontTireClearance_m = 0.0;
        this.frontTireLoad_N = eqRigLoads.frontTireLoad_N;
        this.rearTireLoad_N = eqRigLoads.rearTireLoad_N;
      }

      // 4. Drivetrain torque, wheel slip & traction ellipse
      // Engine torque curve with governor droop and lugging under load
      const wheelRpmEquivalent =
        ((this.wheelOmega_rads * 60) / (2 * Math.PI)) * this.rigParams.gearOverallRatio;
      const targetGovRpm =
        this.rigParams.engineIdleRpm +
        clampedThrottle * (this.rigParams.engineGovRpm - this.rigParams.engineIdleRpm);
      const coupledRpm = Math.max(this.rigParams.engineIdleRpm, wheelRpmEquivalent);
      this.engineRpm += (0.28 * (clampedThrottle > 0.05 ? Math.min(targetGovRpm, 0.35 * targetGovRpm + 0.65 * coupledRpm) : this.rigParams.engineIdleRpm) - 0.28 * this.engineRpm);

      const rpmNorm = Math.max(
        0,
        Math.min(1.2, (targetGovRpm - coupledRpm + 450) / 1400)
      );
      const driveTorque_Nm =
        clampedThrottle *
        this.rigParams.maxWheelTorque_Nm *
        (0.55 + 0.45 * Math.min(1, rpmNorm)) *
        (1 - this.brakeInput);
      const brakeTorque_Nm = this.brakeInput * 16000.0 * Math.sign(this.wheelOmega_rads || 0);

      // Signed yaw moment bias from bent_left hitch offset under tension
      const hitchYawBias_rad =
        this.steerInput_rad +
        (this.lateralHitchOffset_m * this.drawbarTx_N) / 420000.0;

      const soilGrain = this.soilGrainAt(this.rigRearX_m);
      const traction = solveTractionEllipse({
        rearNormalForce_N: this.rearTireLoad_N,
        wheelOmega_rads: this.wheelOmega_rads,
        tireRadius_m: this.rigParams.rearTireRadius_m,
        groundVel_ms: this.rigVel_ms,
        steerBias_rad: hitchYawBias_rad,
        soilGrainFactor: soilGrain,
        rigParams: this.rigParams
      });

      this.wheelSlip_ratio = traction.wheelSlip_ratio;
      this.tractiveForce_N = traction.longitudinalForce_N;

      // Wheel angular velocity update
      const netWheelTorque_Nm =
        driveTorque_Nm -
        this.tractiveForce_N * this.rigParams.rearTireRadius_m -
        brakeTorque_Nm -
        18.0 * this.wheelOmega_rads;
      this.wheelOmega_rads = Math.max(
        0,
        Math.min(
          ((this.rigParams.engineGovRpm * 2 * Math.PI) / 60) / this.rigParams.gearOverallRatio * 1.15,
          this.wheelOmega_rads + (netWheelTorque_Nm / this.rigParams.drivetrainInertia_kgm2) * h
        )
      );

      // 5. Longitudinal Equations of Motion (IDENTICAL physics across ALL modes; zero mode branches!)
      const rigRollingDrag_N =
        this.rigParams.rollingResistanceMu * (this.frontTireLoad_N + this.rearTireLoad_N);
      const rigGradeForce_N = totalRigMass * GRAVITY_MS2 * Math.sin(this.grade_rad);

      if (this.rigVel_ms > 0.002 || this.tractiveForce_N > this.drawbarTx_N + rigRollingDrag_N + rigGradeForce_N) {
        const signV = this.rigVel_ms >= 0 ? 1 : -1;
        const netRigFx =
          this.tractiveForce_N -
          this.drawbarTx_N -
          signV * rigRollingDrag_N -
          rigGradeForce_N -
          35.0 * this.rigVel_ms;
        this.rigAccel_ms2 = netRigFx / totalRigMass;
        this.rigVel_ms += this.rigAccel_ms2 * h;
        if (this.rigVel_ms < 0 && clampedThrottle >= 0 && Math.abs(this.grade_rad) < 0.01) {
          this.rigVel_ms = 0;
          this.rigAccel_ms2 = 0;
        }
      } else {
        this.rigVel_ms = 0;
        this.rigAccel_ms2 = 0;
      }
      this.rigRearX_m += this.rigVel_ms * h;

      // Lateral lane drift from off-center bent_left axle pull
      this.rigYaw_rad += (Math.tan(hitchYawBias_rad) * this.rigVel_ms / this.rigParams.wheelbase_m) * h * 0.15;
      this.rigLateralDrift_m += Math.sin(this.rigYaw_rad) * this.rigVel_ms * h;

      // Sled friction resistance: Coulomb + viscous pan drag + rear wheel rolling resistance
      const sledSoilGrain = this.soilGrainAt(this.sledX_m + this.sledParams.sledWheelbase_m);
      const maxStaticSledResist_N =
        this.sledParams.panCoulombMu * sledSoilGrain * this.panNormalForce_N +
        this.sledParams.rearWheelRollingMu * this.sledRearAxleLoad_N;
      const sledGradeForce_N = totalSledMass * GRAVITY_MS2 * Math.sin(this.grade_rad);

      if (this.sledVel_ms > 0.002 || this.drawbarTx_N > maxStaticSledResist_N + sledGradeForce_N) {
        const signS = this.sledVel_ms >= 0 ? 1 : -1;
        const dynamicPanDrag_N =
          signS * this.sledParams.panCoulombMu * sledSoilGrain * this.panNormalForce_N +
          this.sledParams.panViscousDrag_Nsm * this.sledVel_ms;
        const rearWheelDrag_N = signS * this.sledParams.rearWheelRollingMu * this.sledRearAxleLoad_N;
        this.panDragForce_N = dynamicPanDrag_N;

        const netSledFx = this.drawbarTx_N - dynamicPanDrag_N - rearWheelDrag_N - sledGradeForce_N;
        this.sledAccel_ms2 = netSledFx / totalSledMass;
        const nextSledVel = this.sledVel_ms + this.sledAccel_ms2 * h;
        if (nextSledVel <= 0 && this.sledVel_ms >= 0 && this.drawbarTx_N <= maxStaticSledResist_N + sledGradeForce_N) {
          this.sledVel_ms = 0;
          this.sledAccel_ms2 = 0;
        } else {
          this.sledVel_ms = nextSledVel;
        }
      } else {
        this.panDragForce_N = Math.min(this.drawbarTx_N, maxStaticSledResist_N);
        this.sledVel_ms = 0;
        this.sledAccel_ms2 = 0;
      }

      const dSled_m = this.sledVel_ms * h;
      this.sledX_m += dSled_m;

      // 6. Ballast Box Rail Mechanics (locked_aft vs engaged clutch vs drive_disabled free slider)
      if (this.pinLockedAft) {
        this.sledBoxOffset_m = 0.0;
        this.sledBoxRelVel_ms = 0.0;
      } else if (this.transferClutchEngaged) {
        // Wheel-driven leadscrew/chain advances box proportional to forward sled wheel rotation
        const dBox = Math.max(0, dSled_m) * this.sledParams.transferGearRatio;
        const prevOffset = this.sledBoxOffset_m;
        this.sledBoxOffset_m = Math.min(this.sledParams.boxMaxTravel_m, this.sledBoxOffset_m + dBox);
        this.sledBoxRelVel_ms = (this.sledBoxOffset_m - prevOffset) / h;
      } else {
        // drive_disabled: un-pinned, un-driven mass on sled rails subject to true Newtonian inertia,
        // rail slope, and rail roller/guide friction (zero scripted velocity hacks!)
        const mBox = this.sledParams.ballastBoxMass_kg;
        const totalRailAngle = this.grade_rad + this.sledParams.railUpwardSlope_rad;
        const railNormal_N = mBox * GRAVITY_MS2 * Math.cos(totalRailAngle);
        const freeForceAlongRail_N =
          -mBox * this.sledAccel_ms2 - mBox * GRAVITY_MS2 * Math.sin(totalRailAngle);
        const staticHold_N = this.sledParams.railStaticFrictionMu * railNormal_N;

        if (Math.abs(this.sledBoxRelVel_ms) > 1e-4 || Math.abs(freeForceAlongRail_N) > staticHold_N) {
          const kinFric_N =
            -Math.sign(this.sledBoxRelVel_ms || freeForceAlongRail_N) *
            this.sledParams.railKineticFrictionMu *
            railNormal_N;
          const relAccel = (freeForceAlongRail_N + kinFric_N) / mBox;
          this.sledBoxRelVel_ms += relAccel * h;
          this.sledBoxOffset_m += this.sledBoxRelVel_ms * h;
          if (this.sledBoxOffset_m <= 0) {
            this.sledBoxOffset_m = 0;
            if (this.sledBoxRelVel_ms < 0) this.sledBoxRelVel_ms = 0;
          } else if (this.sledBoxOffset_m >= this.sledParams.boxMaxTravel_m) {
            this.sledBoxOffset_m = this.sledParams.boxMaxTravel_m;
            if (this.sledBoxRelVel_ms > 0) this.sledBoxRelVel_ms = 0;
          }
        } else {
          this.sledBoxRelVel_ms = 0;
        }
      }
    }

    this.maxIntrusion_m = subPeakIntrusion;
    if (this.sledVel_ms > 0.6) {
      this.peakMovementStarted = true;
    }
    if (
      this.peakMovementStarted &&
      !this.stalled &&
      clampedThrottle > 0.5 &&
      this.sledVel_ms < 0.03 &&
      this.wheelSlip_ratio > 0.55
    ) {
      this.stalled = true;
      this.stallTick = currentTick;
      this.events.push({
        tick: currentTick,
        substep: this.substeps - 1,
        kind: "forward_motion_stalled",
        distance_m: this.sledX_m,
        panNormalForce_N: this.panNormalForce_N,
        drawbarTension_N: this.drawbarTension_N,
        wheelSlip_ratio: this.wheelSlip_ratio
      });
    }

    if (currentTick % 15 === 0 && this.panNormalForce_N > 0) {
      this.contactEvents.push({
        tick: currentTick,
        substep: 0,
        bodyA: "sled_pan",
        bodyB: "track_lane",
        toi: 0.0,
        impulse_Ns: Number((this.panNormalForce_N * FIXED_DT_S).toFixed(2)),
        maxIntrusion_m: Number(this.maxIntrusion_m.toFixed(5)),
        duration_ticks: 15
      });
    }

    this.tick += 1;
    this.time_s = this.tick * FIXED_DT_S;
    return this.getMetrics();
  }

  stepTicks(count = 1) {
    const n = Math.max(0, Math.floor(count));
    let summary = this.getMetrics();
    for (let i = 0; i < n; i++) {
      summary = this.stepOneTick();
    }
    return summary;
  }

  getMetrics() {
    const r = (v, d = 3) => Number(v.toFixed(d));
    const frontN = r(this.frontTireLoad_N, 2);
    const rearN = r(this.rearTireLoad_N, 2);
    const tensionN = r(this.drawbarTension_N, 2);
    const panN = r(this.panNormalForce_N, 2);
    const sledRearN = r(this.sledRearAxleLoad_N, 2);
    const slip = r(this.wheelSlip_ratio, 4);
    const dist = r(this.sledX_m, 4);
    const boxOff = r(this.sledBoxOffset_m, 4);

    return {
      tick: this.tick,
      time_s: r(this.time_s, 4),
      // ADAPTER_CONTRACT.md Section 5 canonical Trial 065 keys:
      frontTireLoad_N: frontN,
      rearTireLoad_N: rearN,
      drawbarTension_N: tensionN,
      panNormalForce_N: panN,
      wheelSlip_ratio: slip,
      distance_m: dist,
      sledBoxOffset_m: boxOff,
      // Additional physical & L-193 observer handoff keys:
      sledRearAxleLoad_N: sledRearN,
      frontTireClearance_m: r(this.frontTireClearance_m, 4),
      rigPitch_rad: r(this.rigPitch_rad, 4),
      rigVelocity_ms: r(this.rigVel_ms, 4),
      sledVelocity_ms: r(this.sledVel_ms, 4),
      rigLateralDrift_m: r(this.rigLateralDrift_m, 4),
      drawbarSlack_m: r(this.drawbarSlack_m, 4),
      engineRpm: r(this.engineRpm, 1),
      stalled: this.stalled ? 1 : 0,
      cameraWritesPhysics: 0,
      // Snake_case aliases matching L-193/observations.json logged_metrics_and_units:
      sled_travel_m: dist,
      ballast_offset_m: boxOff,
      pan_normal_force_N: panN,
      sled_rear_axle_load_N: sledRearN,
      drawbar_tension_N: tensionN,
      front_tire_load_N: frontN,
      wheel_slip_ratio: slip
    };
  }
}

export function createLoadTransferModel(config = {}) {
  return new LoadTransferSimulation(config);
}
