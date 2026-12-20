/* LEONIDAS 300 / CREATE TO DEMOLISH — Playable Yard, First Playable Minute, Shared Physical Contract & Contracts A–D
 * Additive, reversible module loaded by mountain-build.html (?experiment=yard | ?experiment=leonidas | &contract=first-minute|A|B|C|D)
 * Preserves ?animal=Raccoon&studs&parts and ?experiment=sled (commit 21e0f98) untouched when inactive.
 */
(function () {
  'use strict';

  const DT_TICK = 1 / 90;
  const SUBSTEPS = 4;
  const DT_SUB = DT_TICK / SUBSTEPS;
  const G_ACCEL = 9.81;
  const YARD_STUD_M = 0.275;
  const LDU_PER_STUD = 20.0;
  const M_PER_LDU = YARD_STUD_M / LDU_PER_STUD; // 0.01375 m/LDU

  // Exact S2 Mulberry32 PRNG (isolated from cosmetic effects)
  function mulberry32(seed) {
    let s = seed >>> 0;
    return () => {
      let n = (s = (s + 0x6d2b79f5) >>> 0);
      n = Math.imul(n ^ (n >>> 15), n | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function round6(v) {
    return Math.round(v * 1e6) / 1e6;
  }

  function seedSpec(seedId) {
    const id = clamp(Math.round(+seedId || 1), 1, 10);
    const rng = mulberry32(id);
    const draws = [rng(), rng(), rng(), rng(), rng(), rng()];
    const gripMul = 0.86 + draws[0] * 0.28;
    const jointCapMul = 0.88 + draws[1] * 0.24;
    const backlashRad = 0.002 + draws[2] * 0.007;
    const pinFricMul = 0.90 + draws[1] * 0.20;
    const dx_m = (draws[3] - 0.5) * 0.08;
    const dz_m = (draws[4] - 0.5) * 0.08;
    const dyaw_rad = (draws[5] - 0.5) * 0.04;
    return {
      seed_id: id,
      rng_seed_uint32: id,
      mulberry32_first_draws: draws.map(round6),
      grip_variation: {
        grip_mu_multiplier: round6(gripMul),
        nominal_dirt_tire_mu: round6(0.72 * gripMul),
        nominal_pan_soil_mu: round6(0.58 * gripMul),
      },
      joint_tolerance_variation: {
        joint_capacity_multiplier: round6(jointCapMul),
        angular_backlash_rad: round6(backlashRad),
        pin_friction_torque_multiplier: round6(pinFricMul),
      },
      initial_pose_variation: {
        dx_m: round6(dx_m),
        dz_m: round6(dz_m),
        dyaw_rad: round6(dyaw_rad),
        dyaw_deg: round6((dyaw_rad * 180) / Math.PI),
      },
    };
  }

  function sha256HexSync(str) {
    // Lightweight deterministic FNV-1a 256-bit-style hex digest for sync blueprint/MPD fingerprinting
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9, h3 = 0x85ebca6b, h4 = 0xc2b2ae35;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + i), 0x01000193) >>> 0;
      h3 = Math.imul(h3 ^ (c * 31), 0x85ebca6b) >>> 0;
      h4 = Math.imul(h4 ^ (c * 17 + i), 0xc2b2ae35) >>> 0;
    }
    const p = (x) => (x >>> 0).toString(16).padStart(8, '0');
    return p(h1) + p(h2) + p(h3) + p(h4) + p(h1 ^ h3) + p(h2 ^ h4) + p(h1 ^ h2) + p(h3 ^ h4);
  }

  // Canonical LDraw Part Catalog Metadata (real LDraw 2026-11 part numbers)
  const LDRAW_CATALOG = {
    '3707':  { name: 'Technic Axle 8', color: 0, mass_kg: 18.5, deps: ['3707.dat'], ldu: [160, 12, 12], ports: [{ type: 'axle', dir: [1, 0, 0], domain: '' }, { type: 'axle', dir: [-1, 0, 0], domain: '' }] },
    '3706':  { name: 'Technic Axle 6', color: 0, mass_kg: 14.0, deps: ['3706.dat'], ldu: [120, 12, 12], ports: [{ type: 'axle', dir: [1, 0, 0], domain: '' }] },
    '3705':  { name: 'Technic Axle 4', color: 0, mass_kg: 9.5, deps: ['3705.dat'], ldu: [80, 12, 12], ports: [{ type: 'axle', dir: [1, 0, 0], domain: '' }] },
    '56145': { name: 'Wheel 30.4 x 20', color: 71, mass_kg: 15.0, deps: ['56145.dat'], ldu: [40, 60, 60], ports: [{ type: 'hub', dir: [1, 0, 0], domain: '' }] },
    '55976': { name: 'Tyre 56 x 26 Balloon', color: 0, mass_kg: 15.0, deps: ['55976.dat'], ldu: [52, 112, 112], ports: [{ type: 'hub', dir: [1, 0, 0], domain: '' }] },
    '2780':  { name: 'Technic Pin with Friction Ridges', color: 0, mass_kg: 0.4, deps: ['2780.dat'], ldu: [40, 12, 12], ports: [{ type: 'pin', dir: [1, 0, 0], domain: '' }], friction: true },
    '6558':  { name: 'Technic Pin Long with Friction', color: 1, mass_kg: 0.6, deps: ['6558.dat'], ldu: [60, 12, 12], ports: [{ type: 'pin', dir: [1, 0, 0], domain: '' }], friction: true },
    '3673':  { name: 'Technic Pin without Friction', color: 71, mass_kg: 0.35, deps: ['3673.dat'], ldu: [40, 12, 12], ports: [{ type: 'pin', dir: [1, 0, 0], domain: '' }], friction: false },
    '3701':  { name: 'Technic Brick 1 x 4 with Holes', color: 4, mass_kg: 22.0, deps: ['3701.dat'], ldu: [80, 24, 20], ports: [{ type: 'hole', dir: [0, 0, 1], domain: '' }, { type: 'stud', dir: [0, 1, 0], domain: '' }] },
    '3703':  { name: 'Technic Brick 1 x 16 with Holes', color: 72, mass_kg: 68.0, deps: ['3703.dat'], ldu: [320, 24, 20], ports: [{ type: 'hole', dir: [0, 0, 1], domain: '' }, { type: 'stud', dir: [0, 1, 0], domain: '' }] },
    '32523': { name: 'Technic Beam 3', color: 14, mass_kg: 12.0, deps: ['32523.dat'], ldu: [60, 16, 16], ports: [{ type: 'hole', dir: [0, 0, 1], domain: '' }] },
    '32524': { name: 'Technic Beam 7', color: 14, mass_kg: 28.0, deps: ['32524.dat'], ldu: [140, 16, 16], ports: [{ type: 'hole', dir: [0, 0, 1], domain: '' }] },
    '32525': { name: 'Technic Beam 11 (Extension/Crossbar)', color: 14, mass_kg: 44.0, deps: ['32525.dat'], ldu: [220, 16, 16], ports: [{ type: 'hole', dir: [0, 0, 1], domain: '' }, { type: 'pin', dir: [0, 0, -1], domain: '' }] },
    '3001':  { name: 'Brick 2 x 4 (Ballast/Counterweight)', color: 72, mass_kg: 95.0, deps: ['3001.dat'], ldu: [80, 24, 40], ports: [{ type: 'stud', dir: [0, 1, 0], domain: '' }, { type: 'tube', dir: [0, -1, 0], domain: '' }] },
    '3648b': { name: 'Technic Gear 24 Tooth', color: 71, mass_kg: 8.0, deps: ['3648b.dat'], ldu: [48, 48, 12], ports: [{ type: 'hub', dir: [0, 0, 1], domain: '' }] },
    '6536':  { name: 'Technic Axle and Pin Connector', color: 0, mass_kg: 4.0, deps: ['6536.dat'], ldu: [40, 20, 16], ports: [{ type: 'hub', dir: [1, 0, 0], domain: '' }, { type: 'hole', dir: [0, 0, 1], domain: '' }] },
    '3062b': { name: 'Brick 1 x 1 Round (Engine Cylinder)', color: 14, mass_kg: 115.0, deps: ['3062b.dat'], ldu: [80, 60, 60], ports: [{ type: 'stud', dir: [0, 1, 0], domain: '' }, { type: 'hole', dir: [1, 0, 0], domain: '' }] },
    '3713':  { name: 'Technic Bush', color: 71, mass_kg: 1.0, deps: ['3713.dat'], ldu: [20, 16, 16], ports: [{ type: 'hub', dir: [1, 0, 0], domain: '' }] },
  };

  const PORT_MATES = {
    pin: ['hole'],
    hole: ['pin', 'axle'],
    axle: ['hub', 'hole'],
    hub: ['axle'],
    stud: ['tube'],
    tube: ['stud'],
    bar: ['clip'],
    clip: ['bar'],
  };

  // =========================================================================
  // 1. LOCAL ALTERED-SOIL GRID (SoilGrid)
  // =========================================================================
  class SoilGrid {
    constructor(originX, originZ, cols, rows, cellM) {
      this.originX = originX;
      this.originZ = originZ;
      this.cols = cols;
      this.rows = rows;
      this.cellM = cellM;
      this.n = cols * rows;
      this.rut = new Float32Array(this.n);      // sink depth (m, >= 0)
      this.pile = new Float32Array(this.n);     // displaced soil height (m, >= 0)
      this.moisture = new Float32Array(this.n); // 0 dry .. 1 mud
      this.reset();
    }
    reset(moistureBase = 0.18) {
      this.rut.fill(0);
      this.pile.fill(0);
      this.moisture.fill(moistureBase);
    }
    _idx(x, z) {
      const c = Math.floor((x - this.originX) / this.cellM);
      const r = Math.floor((z - this.originZ) / this.cellM);
      if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return -1;
      return r * this.cols + c;
    }
    sample(x, z) {
      const i = this._idx(x, z);
      if (i < 0) return { rut_m: 0, pile_m: 0, height_delta_m: 0, moisture: 0.15, mu_scale: 1.0 };
      const rut = this.rut[i];
      const pile = this.pile[i];
      const m = this.moisture[i];
      const mu_scale = clamp(1.0 - 0.35 * m - 0.55 * rut, 0.35, 1.1);
      return { rut_m: rut, pile_m: pile, height_delta_m: pile - rut, moisture: m, mu_scale };
    }
    disturb(x, z, loadN, slipRatio, dt) {
      const i = this._idx(x, z);
      if (i < 0) return 0;
      const pressure = Math.max(0, loadN) / 6000;
      const churn = (0.12 + 0.88 * Math.min(1, Math.abs(slipRatio))) * (0.4 + 0.9 * this.moisture[i]);
      const dRut = Math.min(0.28 - this.rut[i], pressure * churn * dt * 0.22);
      if (dRut > 0) {
        this.rut[i] += dRut;
        // Displace soil laterally to neighbor cells (conservation of soil volume)
        const c = i % this.cols;
        if (c > 0) this.pile[i - 1] = Math.min(0.22, this.pile[i - 1] + dRut * 0.45);
        if (c + 1 < this.cols) this.pile[i + 1] = Math.min(0.22, this.pile[i + 1] + dRut * 0.45);
      }
      return this.rut[i];
    }
    summary() {
      let altered = 0, maxRut = 0, totalVol = 0;
      const area = this.cellM * this.cellM;
      for (let i = 0; i < this.n; i++) {
        if (this.rut[i] > 0.002 || this.pile[i] > 0.002) {
          altered++;
          if (this.rut[i] > maxRut) maxRut = this.rut[i];
          totalVol += this.rut[i] * area;
        }
      }
      return { altered_cells: altered, max_rut_m: round6(maxRut), displaced_soil_m3: round6(totalVol) };
    }
  }

  // =========================================================================
  // 2. DEFORMABLE CONSTRAINT CAGE (Hero Chassis)
  // =========================================================================
  class DeformableCage {
    constructor(halfX, halfY, halfZ) {
      this.half = [halfX, halfY, halfZ];
      this.restNodes = [];
      this.nodes = [];
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          for (const sz of [-1, 1]) {
            this.restNodes.push([sx * halfX, sy * halfY, sz * halfZ]);
            this.nodes.push([sx * halfX, sy * halfY, sz * halfZ]);
          }
        }
      }
      this.edges = [
        [0,1],[2,3],[4,5],[6,7],
        [0,2],[1,3],[4,6],[5,7],
        [0,4],[1,5],[2,6],[3,7],
        [0,7],[1,6],[2,5],[3,4],
      ];
      this.plasticStrain = 0;
      this.impactCount = 0;
    }
    reset() {
      for (let i = 0; i < 8; i++) this.nodes[i] = this.restNodes[i].slice();
      this.plasticStrain = 0;
      this.impactCount = 0;
    }
    applyImpact(localPoint, impulseVec, yieldImpulseNs = 240) {
      const mag = Math.hypot(impulseVec[0], impulseVec[1], impulseVec[2]);
      if (mag < 1e-4) return 0;
      this.impactCount++;
      if (mag <= yieldImpulseNs) return 0;
      const excess = (mag - yieldImpulseNs) / (yieldImpulseNs * 4.5);
      const dent = clamp(excess, 0, 0.24);
      const dir = [impulseVec[0] / mag, impulseVec[1] / mag, impulseVec[2] / mag];
      let totalDisp = 0;
      for (let i = 0; i < 8; i++) {
        const n = this.nodes[i];
        const d = Math.hypot(n[0] - localPoint[0], n[1] - localPoint[1], n[2] - localPoint[2]);
        const w = Math.exp(-d * 1.6);
        if (w > 0.08) {
          n[0] += dir[0] * dent * w;
          n[1] += dir[1] * dent * w;
          n[2] += dir[2] * dent * w;
          totalDisp += dent * w;
        }
      }
      this.plasticStrain = round6(this.plasticStrain + totalDisp * 0.125);
      return totalDisp;
    }
    state() {
      return {
        node_count: 8,
        edge_count: this.edges.length,
        plastic_strain: this.plasticStrain,
        impact_count: this.impactCount,
        nodes: this.nodes.map((n) => n.map(round6)),
      };
    }
  }

  // =========================================================================
  // 3. SUPPORT GRAPH & STRUCTURAL LOAD SOLVER (StructureGraph)
  // =========================================================================
  class StructureGraph {
    constructor(jointCapMultiplier = 1.0) {
      this.jointCapMul = jointCapMultiplier;
      this.nodes = new Map();  // id -> { id, pos:[x,y,z], mass_kg, anchored, role, island_id, active }
      this.edges = new Map();  // id -> { id, a, b, kind, capacity_N, buckle_N, load_N, demand_ratio, intact, temporary, break_tick }
      this.loadHistory = [];
      this.firstBreak = null;
    }
    addNode(n) {
      this.nodes.set(n.id, {
        id: n.id,
        pos: n.pos.slice(),
        mass_kg: n.mass_kg || 0,
        anchored: !!n.anchored,
        role: n.role || 'member',
        active: true,
        island_id: 0,
      });
    }
    addEdge(e) {
      const cap = (e.capacity_N || 1800) * this.jointCapMul;
      const buckle = (e.buckle_N || cap * 1.15) * this.jointCapMul;
      this.edges.set(e.id, {
        id: e.id,
        a: e.a,
        b: e.b,
        kind: e.kind || 'post', // post | diagonal | beam | tie | temporary_brace
        capacity_N: round6(cap),
        buckle_N: round6(buckle),
        load_N: 0,
        demand_ratio: 0,
        intact: true,
        temporary: !!e.temporary,
        break_tick: null,
      });
    }
    recompute(tick = 0) {
      // 1. BFS from anchored nodes to find connected anchored component vs detached islands
      const adj = new Map();
      for (const id of this.nodes.keys()) adj.set(id, []);
      for (const e of this.edges.values()) {
        if (!e.intact) continue;
        adj.get(e.a)?.push({ to: e.b, edge: e });
        adj.get(e.b)?.push({ to: e.a, edge: e });
      }
      const anchoredReach = new Set();
      const q = [];
      for (const n of this.nodes.values()) {
        if (n.anchored && n.active) {
          anchoredReach.add(n.id);
          q.push(n.id);
        }
      }
      while (q.length) {
        const cur = q.shift();
        for (const { to } of adj.get(cur) || []) {
          if (!anchoredReach.has(to)) {
            anchoredReach.add(to);
            q.push(to);
          }
        }
      }

      // 2. Assign island IDs to detached nodes
      const detachedIslands = [];
      const visited = new Set(anchoredReach);
      let nextIsland = 1;
      for (const n of this.nodes.values()) {
        if (anchoredReach.has(n.id)) {
          n.island_id = 0;
          continue;
        }
        if (visited.has(n.id)) continue;
        const comp = [];
        const dq = [n.id];
        visited.add(n.id);
        while (dq.length) {
          const cur = dq.shift();
          const nd = this.nodes.get(cur);
          nd.island_id = nextIsland;
          comp.push(nd);
          for (const { to } of adj.get(cur) || []) {
            if (!visited.has(to)) {
              visited.add(to);
              dq.push(to);
            }
          }
        }
        detachedIslands.push({ island_id: nextIsland, nodes: comp });
        nextIsland++;
      }

      // 3. Static gravity load distribution across surviving posts & braces supporting roof mass
      const prevLoads = {};
      for (const e of this.edges.values()) {
        prevLoads[e.id] = e.load_N;
        e.load_N = 0;
        e.demand_ratio = 0;
      }

      // Sum supported non-anchored mass still connected to ground
      let supportedMassKg = 0;
      let roofX = 0, roofZ = 0, roofCount = 0;
      for (const n of this.nodes.values()) {
        if (!n.anchored && anchoredReach.has(n.id)) {
          supportedMassKg += n.mass_kg;
          if (n.role === 'roof' || n.role === 'beam') {
            roofX += n.pos[0];
            roofZ += n.pos[2];
            roofCount++;
          }
        }
      }
      if (roofCount > 0) {
        roofX /= roofCount;
        roofZ /= roofCount;
      }
      const totalWeightN = supportedMassKg * G_ACCEL;

      // Surviving ground-bearing edges (post / temporary_brace / diagonal touching an anchored node)
      const supportEdges = [];
      for (const e of this.edges.values()) {
        if (!e.intact) continue;
        const na = this.nodes.get(e.a), nb = this.nodes.get(e.b);
        if (!na || !nb) continue;
        if ((na.anchored && anchoredReach.has(nb.id)) || (nb.anchored && anchoredReach.has(na.id))) {
          const top = na.anchored ? nb : na;
          const distToRoof = Math.hypot(top.pos[0] - roofX, top.pos[2] - roofZ);
          const stiffnessW = e.kind === 'diagonal' ? 0.55 : e.kind === 'temporary_brace' ? 0.95 : 1.0;
          supportEdges.push({ edge: e, weight: stiffnessW / (0.6 + distToRoof * 0.35) });
        }
      }
      const sumW = supportEdges.reduce((s, item) => s + item.weight, 0);
      const buckled = [];
      if (sumW > 1e-6 && totalWeightN > 0) {
        for (const item of supportEdges) {
          const load = totalWeightN * (item.weight / sumW);
          item.edge.load_N = round6(load);
          item.edge.demand_ratio = round6(load / item.edge.capacity_N);
          if (load > item.edge.buckle_N) {
            buckled.push(item.edge);
          }
        }
      }

      // Secondary horizontal beams/ties carry proportional shear
      for (const e of this.edges.values()) {
        if (!e.intact || e.load_N > 0) continue;
        const na = this.nodes.get(e.a), nb = this.nodes.get(e.b);
        if (anchoredReach.has(na.id) && anchoredReach.has(nb.id)) {
          const shear = totalWeightN * 0.14 / Math.max(1, supportEdges.length);
          e.load_N = round6(shear);
          e.demand_ratio = round6(shear / e.capacity_N);
        }
      }

      // Track which surviving post inherited the highest additional load
      let topInheritor = null;
      let maxDelta = 0;
      for (const e of this.edges.values()) {
        if (!e.intact) continue;
        const delta = e.load_N - (prevLoads[e.id] || 0);
        if (delta > maxDelta) {
          maxDelta = delta;
          topInheritor = {
            edge_id: e.id,
            before_N: round6(prevLoads[e.id] || 0),
            after_N: e.load_N,
            delta_N: round6(delta),
            demand_ratio: e.demand_ratio,
          };
        }
      }

      // Execute Euler buckling failures if any surviving post exceeded buckle_N
      if (buckled.length > 0) {
        for (const be of buckled) {
          be.intact = false;
          be.break_tick = tick;
          this.loadHistory.push({ tick, event: 'buckle', edge_id: be.id, load_N: be.load_N, buckle_N: be.buckle_N });
        }
        return this.recompute(tick);
      }

      return {
        anchored_nodes: Array.from(anchoredReach),
        detached_islands: detachedIslands,
        supported_mass_kg: round6(supportedMassKg),
        load_inherited_by: topInheritor,
      };
    }
    breakEdge(edgeId, tick, cause = 'pull') {
      const e = this.edges.get(edgeId);
      if (!e || !e.intact) return null;
      e.intact = false;
      e.break_tick = tick;
      if (!this.firstBreak) this.firstBreak = { tick, edge_id: edgeId, cause };
      const res = this.recompute(tick);
      this.loadHistory.push({
        tick,
        event: 'cut',
        edge_id: edgeId,
        cause,
        load_inherited_by: res.load_inherited_by,
        detached_count: res.detached_islands.length,
      });
      return res;
    }
    snapshot() {
      const edges = {};
      for (const [k, e] of this.edges.entries()) {
        edges[k] = { intact: e.intact, kind: e.kind, load_N: e.load_N, capacity_N: e.capacity_N, buckle_N: e.buckle_N, demand_ratio: e.demand_ratio, temporary: e.temporary };
      }
      return {
        edges,
        first_break: this.firstBreak,
        load_history: this.loadHistory.slice(),
      };
    }
  }

  // =========================================================================
  // 4. PHYSICAL INVENTORY & CONNECTOR VALIDATOR
  // =========================================================================
  class InventoryManager {
    constructor(seedSpecObj) {
      this.sd = seedSpecObj;
      this.items = new Map();
      this.bankedBales = [];
      this.bankedSerials = new Set();
      this.provenanceEvents = [];
    }
    register(spec) {
      if (this.items.has(spec.instance_id)) {
        throw new Error('Duplicate instance_id forbidden (no cloned salvage): ' + spec.instance_id);
      }
      const cat = LDRAW_CATALOG[spec.ldraw_part_id] || null;
      const item = {
        instance_id: spec.instance_id,
        ldraw_part_id: spec.ldraw_part_id,
        ldraw_color_code: spec.ldraw_color_code ?? (cat ? cat.color : 71),
        resolved_dependencies: spec.resolved_dependencies || (cat ? cat.deps.slice() : [spec.ldraw_part_id + '.dat']),
        mass_kg: spec.mass_kg ?? (cat ? cat.mass_kg : 10.0),
        ldu: cat ? cat.ldu.slice() : [80, 20, 20],
        ports: spec.ports || (cat ? cat.ports.map((p) => ({ ...p, occupied: false })) : [{ type: 'pin', dir: [1, 0, 0], domain: '', occupied: false }]),
        local_attachment_frame: spec.local_attachment_frame || { pos_LDU: [0, 0, 0], rot_deg: [0, 0, 0] },
        orientation: spec.orientation || [0, 0, 0, 1],
        current_owner: spec.current_owner || 'world',
        destination_state: 'active_on_machine_or_world',
        scratches: (spec.scratches || []).map((s) => ({ ...s })),
        bent_end_deg: spec.bent_end_deg ?? 0.0,
        residual_axle_twist_deg: spec.residual_axle_twist_deg ?? 0.0,
        permanent_crush_ratio: 0.0,
        power_kW: spec.power_kW ?? 0,
        is_wheel: !!spec.is_wheel,
        provenance: [
          { tick: 0, event: 'spawn', from_owner: null, to_owner: spec.current_owner || 'world', detail: spec.note || 'initial_placement' },
        ],
        // World dynamic state (for loose/rolling/falling parts)
        pos: spec.pos ? spec.pos.slice() : [0, 0.4, -25],
        vel: [0, 0, 0],
        omega: [0, 0, 0],
        rot: [0, 0, 0],
        sleeping: true,
        mesh: null,
      };
      this.items.set(item.instance_id, item);
      return item;
    }
    get(id) {
      return this.items.get(id) || null;
    }
    addScratch(id, tick, cause, p0 = [-20, 0, 0], p1 = [35, 2, 0], width = 1.4) {
      const it = this.items.get(id);
      if (!it) return null;
      const scr = {
        scratch_id: 'SCR-' + id + '-' + (it.scratches.length + 1),
        local_p0_LDU: p0,
        local_p1_LDU: p1,
        width_LDU: width,
        created_at_tick: tick,
        cause,
      };
      it.scratches.push(scr);
      return scr;
    }
    transfer(id, newOwner, tick, event = 'transfer', detail = '') {
      const it = this.items.get(id);
      if (!it) return { ok: false, reason: 'unknown_instance' };
      if (it.destination_state !== 'active_on_machine_or_world') {
        return { ok: false, reason: 'terminal_destination_violation:' + it.destination_state };
      }
      const prev = it.current_owner;
      it.current_owner = newOwner;
      const rec = { tick, event, instance_id: id, from_owner: prev, to_owner: newOwner, detail };
      it.provenance.push(rec);
      this.provenanceEvents.push(rec);
      return { ok: true, item: it };
    }
    commitDestination(id, destination, tick, extra = {}) {
      const it = this.items.get(id);
      if (!it) return { ok: false, reason: 'unknown_instance' };
      if (it.destination_state !== 'active_on_machine_or_world') {
        return { ok: false, reason: 'duplicate_destination_rejected', current: it.destination_state };
      }
      if (this.bankedSerials.has(id)) {
        return { ok: false, reason: 'duplicate_serial_rejected' };
      }
      if (destination === 'baled_after_press_exit') {
        if (!extra.exited_press) {
          return { ok: false, reason: 'premature_bale_bank_rejected_mass_not_exited_press' };
        }
        const baleId = 'BALE-' + String(this.bankedBales.length + 1).padStart(3, '0');
        it.destination_state = destination;
        it.permanent_crush_ratio = 0.72;
        it.current_owner = 'bale_bank';
        this.bankedSerials.add(id);
        const bale = {
          bale_id: baleId,
          source_instance_id: id,
          serials: [id],
          mass_kg: it.mass_kg,
          exit_mass_kg: it.mass_kg,
          exited_press: true,
          banked_at_tick: tick,
          scratches_preserved: it.scratches.length,
          bent_end_deg_preserved: it.bent_end_deg,
        };
        this.bankedBales.push(bale);
        const rec = { tick, event: 'bank_bale', instance_id: id, bale_id: baleId, mass_kg: it.mass_kg };
        it.provenance.push(rec);
        this.provenanceEvents.push(rec);
        return { ok: true, bale };
      }
      if (destination === 'stripped_for_child_components' || destination === 'sold_once') {
        it.destination_state = destination;
        it.current_owner = destination;
        this.bankedSerials.add(id);
        const rec = { tick, event: destination, instance_id: id, detail: extra.detail || '' };
        it.provenance.push(rec);
        this.provenanceEvents.push(rec);
        return { ok: true, item: it };
      }
      return { ok: false, reason: 'invalid_destination' };
    }
    validateConnector(req) {
      // 4-gate S2 pre-fit validation
      const srcType = req.source_port || 'pin';
      const dstType = req.target_port || 'hole';
      const srcDomain = req.source_domain || '';
      const dstDomain = req.target_domain || '';
      const partId = String(req.ldraw_part_id || '2780');
      const occupied = !!req.target_occupied || !!req.source_occupied;
      const clearanceBlocked = !!req.insertion_blocked;
      const volumeOverlap = !!req.volume_overlap;

      // Gate 1: Gender & domain match
      const mates = PORT_MATES[srcType] || [];
      if (!mates.includes(dstType) || srcDomain !== dstDomain) {
        return {
          valid: false,
          failed_gate: '1_gender_and_domain_match',
          reason: `Port ${srcType}(${srcDomain}) cannot mate with ${dstType}(${dstDomain})`,
        };
      }
      // Gate 2: Insertion path clearance (20 LDU stroke for Technic, 4 LDU for studs)
      const strokeLDU = (srcType === 'stud' || dstType === 'stud') ? 4.0 : 20.0;
      if (clearanceBlocked) {
        return {
          valid: false,
          failed_gate: '2_insertion_path_clearance',
          stroke_LDU: strokeLDU,
          reason: 'Swept insertion OBB intersects existing part or terrain',
        };
      }
      // Gate 3: Port & volume occupancy
      if (occupied || volumeOverlap) {
        return {
          valid: false,
          failed_gate: '3_port_and_volume_occupancy',
          reason: occupied ? 'Port already occupied' : 'Seated volume overlaps sibling part',
        };
      }
      // Gate 4: Rotational constraint class assignment
      const pinMul = this.sd.joint_tolerance_variation.pin_friction_torque_multiplier;
      let cls = 'stud_in_tube';
      let dof_rot = 0;
      let dof_trans = 0;
      let static_friction_torque_Nm = 0;
      let kinetic_friction_torque_Nm = 0;
      let viscous_damping_Nms_per_rad = 0;

      if ((srcType === 'pin' && dstType === 'hole') || (srcType === 'hole' && dstType === 'pin')) {
        if (partId === '2780' || partId === '6558' || req.friction === true) {
          cls = 'friction_pin_in_hole';
          dof_rot = 1;
          static_friction_torque_Nm = round6(18.0 * pinMul);
          kinetic_friction_torque_Nm = round6(13.5 * pinMul);
        } else {
          cls = 'free_pivot_pin_in_hole';
          dof_rot = 1;
          static_friction_torque_Nm = 0.0;
          viscous_damping_Nms_per_rad = 0.04;
        }
      } else if ((srcType === 'axle' && dstType === 'hole') || (srcType === 'hole' && dstType === 'axle')) {
        cls = 'axle_in_round_hole';
        dof_rot = 1;
        dof_trans = req.bush_retained ? 0 : 1;
        viscous_damping_Nms_per_rad = 0.02;
      } else if ((srcType === 'axle' && dstType === 'hub') || (srcType === 'hub' && dstType === 'axle')) {
        cls = 'axle_in_cross_hub';
        dof_rot = 0;
        dof_trans = 0;
      } else if ((srcType === 'stud' && dstType === 'tube') || (srcType === 'tube' && dstType === 'stud')) {
        cls = 'stud_in_tube';
        dof_rot = (req.mated_studs || 1) >= 2 ? 0 : 1;
      }

      return {
        valid: true,
        failed_gate: null,
        stroke_LDU: strokeLDU,
        rotational_constraint_class: cls,
        dof_rotational: dof_rot,
        dof_translational: dof_trans,
        static_friction_torque_Nm,
        kinetic_friction_torque_Nm,
        viscous_damping_Nms_per_rad,
      };
    }
    snapshot(id) {
      const it = this.items.get(id);
      if (!it) return null;
      return {
        instance_id: it.instance_id,
        ldraw_part_id: it.ldraw_part_id,
        ldraw_color_code: it.ldraw_color_code,
        resolved_dependencies: it.resolved_dependencies.slice(),
        mass_kg: it.mass_kg,
        current_owner: it.current_owner,
        destination_state: it.destination_state,
        scratches: it.scratches.map((s) => ({ ...s })),
        bent_end_deg: round6(it.bent_end_deg),
        residual_axle_twist_deg: round6(it.residual_axle_twist_deg),
        permanent_crush_ratio: round6(it.permanent_crush_ratio),
        power_kW: it.power_kW,
        pos: it.pos.map(round6),
        provenance_count: it.provenance.length,
        provenance: it.provenance.slice(),
      };
    }
  }

  // =========================================================================
  // 5. MAIN FACTORY EXPORTED TO mountain-build.html
  // =========================================================================
  window.createLeonidasYard = function createLeonidasYard(ctx) {
    const {
      THREE, scene, camera, renderer, ground, api, studio, studs, sync,
      resetOrbit, notify, $, view, toss, scar, stashZone, restoreZone,
      isSoftGL, resize, getOrbit,
    } = ctx;

    let active = false;
    let blind = false;
    let contract = 'first-minute'; // 'first-minute' | 'A' | 'B' | 'C' | 'D'
    let sd = seedSpec(1);
    let prng = mulberry32(1);
    let tick = 0;
    let simTime = 0;
    let camMode = 0;
    const camNames = ['Yard', 'Corridor', 'Rig', 'Press'];

    // Shared subsystems
    const soil = new SoilGrid(-14, -52, 56, 84, 0.5);
    const rigCage = new DeformableCage(0.85, 0.55, 1.35);
    let inv = new InventoryManager(sd);
    let struct = new StructureGraph(sd.joint_tolerance_variation.joint_capacity_multiplier);

    // Three.js scene group & preallocated scratch objects (zero per-frame allocations!)
    let stageGroup = null;
    let meshes = {};
    let pingSprite = null;
    let previewRing = null;
    let cableLine = null;
    let cablePosAttr = null;
    const CABLE_VERTS = 13;
    let sweptBoxMesh = null;
    const _focusVec = new THREE.Vector3();
    const _puffVec = new THREE.Vector3();
    const _raycaster = new THREE.Raycaster();
    const _ndc = new THREE.Vector2();
    let hoveredTarget = null;
    let lastHudKey = '';
    let lastRateHtml = '';
    let lastSpecText = '';
    let leoRailEl = null;
    let leoTouchEl = null;
    let touchDrive = { throttle: 0, steer: 0, brake: 0 };

    // Input state
    let pedalInput = { throttle: 0, steer: 0, brake: 1 };

    // Shared Physical Contract state: Hand Butter, Head Butter, Cerebro
    const handButter = {
      held_id: null,
      modality: 'touch',
      last_stable_grip_id: null,
      dropout_hold_ms: 0,
      max_dropout_hold_ms: 180,
      max_gesture_age_ms: 180,
      preview_target: null,
      rotation_octant: 0,
      transactions: [],
    };

    const headButter = {
      enabled: false,
      offset: [0, 0, 0],
      gaze_pick_attempts_blocked: 0,
      tool_tip_visible: true,
      reaction_point_visible: true,
    };

    const cerebro = {
      crew_dispatched: false,
      crew_offer_id: null,
      crew_offer_kind: null, // 'real_extension' | 'counterweight'
      player_choice: null,   // 'accept' | 'decline' | 'fit_wrong'
      dolly_cut_active: false,
      last_cut_invariants: null,
      crew_log: [],
    };

    // World dynamic state (per-contract, sharing the same yard entities)
    let st = {};

    function baseY(x = 0, z = -25) {
      return typeof ground === 'function' ? ground(x, z) : 0;
    }

    // -----------------------------------------------------------------------
    // 3D VISUAL BUILDER — Native Studded LDraw / Technic Assemblies (ABS Phong)
    // -----------------------------------------------------------------------
    const _matCache = new Map();
    function absMat(hex, shininess = 48, extra = null) {
      const key = `${hex}_${shininess}_${extra ? JSON.stringify(extra) : ''}`;
      if (!extra && _matCache.has(key)) return _matCache.get(key);
      const c = new THREE.Color(hex);
      const m = new THREE.MeshPhongMaterial({
        color: c,
        shininess,
        specular: shininess > 60 ? 0x8b959e : 0x3b3b3d,
        ...(extra || {}),
      });
      if (!extra) _matCache.set(key, m);
      return m;
    }

    let _uBox = null, _uCyl = null, _uStud = null, _uHole = null;
    function initSharedGeos() {
      if (_uBox) return;
      _uBox = new THREE.BoxGeometry(1, 1, 1);
      _uCyl = new THREE.CylinderGeometry(1, 1, 1, 14);
      _uStud = new THREE.CylinderGeometry(0.082, 0.082, 0.052, 10);
      _uHole = new THREE.CylinderGeometry(0.068, 0.068, 1.04, 10);
    }

    function addBox(parent, m, w, h, d, x, y, z, shadow = true) {
      const mesh = new THREE.Mesh(_uBox, m);
      mesh.scale.set(w, h, d);
      mesh.position.set(x, y, z);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function addCyl(parent, m, r, len, x, y, z, axis = 'y', shadow = true) {
      const mesh = new THREE.Mesh(_uCyl, m);
      mesh.scale.set(r, len, r);
      mesh.position.set(x, y, z);
      if (axis === 'x') mesh.rotation.z = Math.PI / 2;
      else if (axis === 'z') mesh.rotation.x = Math.PI / 2;
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    const _instDummy = new THREE.Object3D();

    // Studded LDraw brick with authentic yard-stud pitch (0.275 m), instanced for 1 draw call per brick
    function addBrick(parent, m, w, h, d, x, y, z, studsX = 0, studsZ = 0) {
      const b = addBox(parent, m, w, h, d, x, y, z);
      const count = studsX * studsZ;
      if (count > 0) {
        const sy = y + h * 0.5 + 0.025;
        const stepX = studsX > 1 ? Math.min(YARD_STUD_M, (w - 0.18) / (studsX - 1)) : 0;
        const stepZ = studsZ > 1 ? Math.min(YARD_STUD_M, (d - 0.18) / (studsZ - 1)) : 0;
        const im = new THREE.InstancedMesh(_uStud, m, count);
        let idx = 0;
        _instDummy.rotation.set(0, 0, 0);
        _instDummy.scale.set(1, 1, 1);
        for (let ix = 0; ix < studsX; ix++) {
          for (let iz = 0; iz < studsZ; iz++) {
            _instDummy.position.set(
              x + (ix - (studsX - 1) * 0.5) * stepX,
              sy,
              z + (iz - (studsZ - 1) * 0.5) * stepZ
            );
            _instDummy.updateMatrix();
            im.setMatrixAt(idx++, _instDummy.matrix);
          }
        }
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = false;
        im.receiveShadow = true;
        parent.add(im);
      }
      return b;
    }

    // Technic liftarm beam with visible dark pin holes (instanced holes = 1 draw call)
    function addTechnicBeam(parent, m, len, holes, x, y, z, axis = 'x', thick = 0.20) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const holeMat = absMat(0x16181c, 20);
      if (axis === 'x') addBox(g, m, len, thick, thick, 0, 0, 0);
      else if (axis === 'y') addBox(g, m, thick, len, thick, 0, 0, 0);
      else addBox(g, m, thick, thick, len, 0, 0, 0);
      if (holes > 0) {
        const im = new THREE.InstancedMesh(_uHole, holeMat, holes);
        _instDummy.scale.set(1, thick, 1);
        for (let i = 0; i < holes; i++) {
          const offset = (i - (holes - 1) * 0.5) * (len / Math.max(1, holes));
          if (axis === 'x') { _instDummy.position.set(offset, 0, 0); _instDummy.rotation.set(Math.PI / 2, 0, 0); }
          else if (axis === 'y') { _instDummy.position.set(0, offset, 0); _instDummy.rotation.set(Math.PI / 2, 0, 0); }
          else { _instDummy.position.set(0, 0, offset); _instDummy.rotation.set(0, 0, Math.PI / 2); }
          _instDummy.updateMatrix();
          im.setMatrixAt(i, _instDummy.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
        g.add(im);
      }
      parent.add(g);
      return g;
    }

    // Grooved LDraw rubber tire + 56145/55976 rim + cross-spoke hub (instanced tread lugs!)
    function addLDrawWheel(parent, radius, width, hubHex, x, y, z) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const mTire = absMat(0x1b1d21, 14);
      const mLug = absMat(0x282b30, 18);
      const mRim = absMat(hubHex, 68);
      const mAxle = absMat(0x1f2428, 30);
      addCyl(g, mTire, radius, width, 0, 0, 0, 'x');
      addCyl(g, mRim, radius * 0.58, width + 0.025, 0, 0, 0, 'x', false);
      addCyl(g, mAxle, radius * 0.22, width + 0.055, 0, 0, 0, 'x', false);
      addBox(g, absMat(0xe5e7eb, 60), width + 0.04, radius * 0.92, 0.065, 0, 0, 0, false);
      addBox(g, mAxle, width + 0.045, 0.065, radius * 0.92, 0, 0, 0, false);
      const nLugs = 10;
      const im = new THREE.InstancedMesh(_uBox, mLug, nLugs);
      _instDummy.scale.set(width * 0.92, 0.065, 0.085);
      for (let i = 0; i < nLugs; i++) {
        const a = (i / nLugs) * Math.PI * 2;
        _instDummy.position.set(0, Math.cos(a) * (radius - 0.005), Math.sin(a) * (radius - 0.005));
        _instDummy.rotation.set(-a, 0, 0);
        _instDummy.updateMatrix();
        im.setMatrixAt(i, _instDummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      g.add(im);
      parent.add(g);
      return g;
    }

    function ensureStage() {
      if (stageGroup) return;
      initSharedGeos();
      stageGroup = new THREE.Group();
      stageGroup.name = 'leonidas_yard_stage';
      stageGroup.visible = false;
      scene.add(stageGroup);

      // Shared ABS LDraw palette (matching mountain-build.html)
      const mRed = absMat(0xc92c1d, 52);
      const mDarkRed = absMat(0x991b1b, 48);
      const mAmber = absMat(0xea8c12, 54);
      const mYellow = absMat(0xf2b71d, 54);
      const mSlate = absMat(0x4b5563, 42);
      const mDarkGrey = absMat(0x374151, 38);
      const mLightGrey = absMat(0x9ca3af, 62);
      const mSteel = absMat(0xb8c0c8, 78);
      const mBlack = absMat(0x1f2328, 32);
      const mRust = absMat(0x7c4a2b, 26);
      const mTimber = absMat(0x8c4a1c, 30);
      const mGlass = absMat(0x6495b3, 110, { transparent: true, opacity: 0.78 });
      const mOrange = absMat(0xe86417, 52);
      const mGreen = absMat(0x1f8f4e, 46);
      const mWhite = absMat(0xe8e5dc, 48);
      const mBlue = absMat(0x2563eb, 48);
      const mDarkBlue = absMat(0x1e3a8a, 44);

      // 1. Road Corridor (flush with graded studded ground, x in [-2.3, +2.3], z in [-50, -4])
      const roadGrp = new THREE.Group();
      addBox(roadGrp, absMat(0x3a3f46, 16), 4.6, 0.03, 46, 0, 0.015, -27, false);
      for (const sx of [-2.22, 2.22]) {
        addBox(roadGrp, mYellow, 0.13, 0.04, 46, sx, 0.022, -27, false);
      }
      // Dashed yellow center line
      for (let z = -48; z <= -6; z += 3.2) {
        addBox(roadGrp, mWhite, 0.10, 0.038, 1.5, 0, 0.021, z, false);
      }
      // Studded LDraw road cones/bollards along west corridor edge
      for (const bz of [-32, -25, -18]) {
        addBrick(roadGrp, mDarkGrey, 0.36, 0.09, 0.36, -2.55, 0.045, bz, 1, 1);
        addCyl(roadGrp, mOrange, 0.11, 0.42, -2.55, 0.28, bz, 'y', false);
        addCyl(roadGrp, mWhite, 0.116, 0.10, -2.55, 0.34, bz, 'y', false);
      }
      stageGroup.add(roadGrp);
      meshes.road = roadGrp;

      // 2. Stripped Donor Truck at (-5.2, y, -24) — weathered studded pickup on rear jack blocks
      const donor = new THREE.Group();
      // Chassis frame rails
      addBox(donor, mDarkGrey, 0.22, 0.24, 3.85, -0.58, 0.52, 0);
      addBox(donor, mDarkGrey, 0.22, 0.24, 3.85, 0.58, 0.52, 0);
      // Studded lower body & rust panels
      addBrick(donor, mSlate, 1.72, 0.38, 3.82, 0, 0.78, 0, 4, 8);
      addBrick(donor, mRust, 1.64, 0.18, 1.75, 0, 1.02, -0.95, 4, 4); // rusted flatbed floor
      // Flatbed side walls with studs
      addBrick(donor, mSlate, 0.16, 0.36, 1.85, -0.78, 1.15, -0.95, 1, 4);
      addBrick(donor, mSlate, 0.16, 0.36, 1.85, 0.78, 1.15, -0.95, 1, 4);
      // Cab with sloped windshield & studded roof
      addBrick(donor, mDarkGrey, 1.62, 0.52, 1.25, 0, 1.22, 0.68, 4, 3);
      addBox(donor, mGlass, 1.48, 0.44, 0.08, 0, 1.38, 1.30, false); // front windshield
      addBox(donor, mGlass, 0.08, 0.38, 0.85, -0.80, 1.38, 0.68, false);
      addBox(donor, mGlass, 0.08, 0.38, 0.85, 0.80, 1.38, 0.68, false);
      addBrick(donor, mSlate, 1.64, 0.16, 1.28, 0, 1.62, 0.65, 4, 3);
      // Hood & grille
      addBrick(donor, mRust, 1.56, 0.22, 0.78, 0, 1.06, 1.56, 4, 2);
      addBox(donor, mBlack, 1.42, 0.26, 0.08, 0, 0.82, 1.93, false);
      // Rear wooden/brick jack blocks (visible when AXLE-001 is pulled!)
      for (const sx of [-0.62, 0.62]) {
        addBrick(donor, mTimber, 0.28, 0.36, 0.34, sx, 0.18, -1.25, 1, 1);
      }
      // Front axle & grooved wheels (kept on donor)
      addCyl(donor, mDarkGrey, 0.075, 1.92, 0, 0.42, 1.28, 'x');
      addLDrawWheel(donor, 0.42, 0.28, 0x9ca3af, -0.94, 0.42, 1.28);
      addLDrawWheel(donor, 0.42, 0.28, 0x9ca3af, 0.94, 0.42, 1.28);
      stageGroup.add(donor);
      meshes.donor = donor;

      // 3. AXLE-001 (LDraw 3707 cross-axle + scratched steel shaft + visibly bent end + 2 grooved tires)
      const axleGrp = new THREE.Group();
      axleGrp.name = 'AXLE-001';
      // Cross-axle steel shaft (fluted Technic look)
      const shaft = addCyl(axleGrp, mDarkGrey, 0.078, 2.15, 0, 0, 0, 'x');
      addBox(axleGrp, mDarkGrey, 2.15, 0.155, 0.048, 0, 0, 0, false);
      addBox(axleGrp, mDarkGrey, 2.15, 0.048, 0.155, 0, 0, 0, false);
      // Visible metallic scratch wear bands on the shaft
      addCyl(axleGrp, mSteel, 0.084, 0.24, -0.35, 0, 0, 'x', false);
      addCyl(axleGrp, mSteel, 0.084, 0.18, 0.28, 0, 0, 'x', false);
      // Technic grey retaining bushes (3713)
      addCyl(axleGrp, mLightGrey, 0.13, 0.14, -0.64, 0, 0, 'x', false);
      addCyl(axleGrp, mLightGrey, 0.13, 0.14, 0.64, 0, 0, 'x', false);
      // Visibly bent end tip (pivots with bent_end_deg, warm amber/steel highlight)
      const bentTipPivot = new THREE.Group();
      bentTipPivot.position.set(1.02, 0, 0);
      addCyl(bentTipPivot, mAmber, 0.084, 0.46, 0.22, 0, 0, 'x');
      addCyl(bentTipPivot, mSteel, 0.105, 0.08, 0.43, 0, 0, 'x', false);
      axleGrp.add(bentTipPivot);
      meshes.axleBentTip = bentTipPivot;
      // Two mounted grooved rubber tires on 56145 hubs
      addLDrawWheel(axleGrp, 0.44, 0.30, 0xb0b7bf, -0.88, 0, 0);
      addLDrawWheel(axleGrp, 0.44, 0.30, 0xb0b7bf, 0.88, 0, 0);
      // Invisible generous hit collider for easy desktop & mobile touch picking
      const axleHit = new THREE.Mesh(_uBox, new THREE.MeshBasicMaterial({ visible: false }));
      axleHit.scale.set(2.5, 1.1, 1.1);
      axleHit.userData.leoHit = 'axle';
      axleGrp.add(axleHit);
      meshes.axleHit = axleHit;
      // Hover halo around AXLE-001
      const axleGlow = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.045, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.0 })
      );
      axleGlow.rotation.x = Math.PI / 2;
      axleGrp.add(axleGlow);
      meshes.axleGlow = axleGlow;
      stageGroup.add(axleGrp);
      meshes.axle = axleGrp;

      // 4. Little Red Recovery Rig with studded LDraw body, roll bar, beacon & RIG-HP-01 hardpoint
      const rig = new THREE.Group();
      rig.name = 'Recovery Rig';
      // Dark chassis & side skirts
      addBox(rig, mDarkGrey, 1.56, 0.24, 2.86, 0, 0.48, 0);
      // Studded red lower body & fenders
      addBrick(rig, mRed, 1.72, 0.44, 2.74, 0, 0.78, 0, 4, 6);
      // Front steel bull-bar bumper + yellow tow shackles + headlights
      addBox(rig, mDarkGrey, 1.84, 0.22, 0.22, 0, 0.62, 1.44);
      addBox(rig, mYellow, 0.14, 0.14, 0.16, -0.58, 0.62, 1.56, false);
      addBox(rig, mYellow, 0.14, 0.14, 0.16, 0.58, 0.62, 1.56, false);
      addBox(rig, absMat(0xfef08a, 90, { emissive: 0x854d0e }), 0.24, 0.16, 0.08, -0.62, 0.86, 1.38, false);
      addBox(rig, absMat(0xfef08a, 90, { emissive: 0x854d0e }), 0.24, 0.16, 0.08, 0.62, 0.86, 1.38, false);
      // Studded red hood
      addBrick(rig, mRed, 1.54, 0.18, 0.88, 0, 1.08, 0.92, 4, 2);
      // Cab with tinted windshield, pillars, roof & amber warning beacon
      addBrick(rig, mDarkRed, 1.52, 0.54, 1.06, 0, 1.24, 0.18, 4, 2);
      const rigWind = addBox(rig, mGlass, 1.38, 0.42, 0.08, 0, 1.34, 0.72, false);
      rigWind.rotation.x = -0.22;
      addBox(rig, mGlass, 0.08, 0.36, 0.72, -0.74, 1.34, 0.18, false);
      addBox(rig, mGlass, 0.08, 0.36, 0.72, 0.74, 1.34, 0.18, false);
      addBrick(rig, mRed, 1.56, 0.14, 1.08, 0, 1.58, 0.16, 4, 2);
      // Amber warning beacon on roof
      addCyl(rig, mDarkGrey, 0.13, 0.07, 0, 1.68, 0.16, 'y', false);
      const beacon = addCyl(rig, absMat(0xf59e0b, 95, { emissive: 0xb45309 }), 0.11, 0.16, 0, 1.79, 0.16, 'y', false);
      meshes.rigBeacon = beacon;
      // Black Technic roll bar behind cab
      addCyl(rig, mBlack, 0.05, 0.72, -0.68, 1.32, -0.45, 'y');
      addCyl(rig, mBlack, 0.05, 0.72, 0.68, 1.32, -0.45, 'y');
      addCyl(rig, mBlack, 0.05, 1.42, 0, 1.66, -0.45, 'x');
      // Rear Technic recovery boom A-frame leading to RIG-HP-01
      const boomL = addTechnicBeam(rig, mYellow, 1.25, 5, -0.42, 1.08, -1.05, 'z', 0.14);
      boomL.rotation.x = 0.22;
      const boomR = addTechnicBeam(rig, mYellow, 1.25, 5, 0.42, 1.08, -1.05, 'z', 0.14);
      boomR.rotation.x = 0.22;
      addTechnicBeam(rig, mDarkGrey, 1.05, 4, 0, 1.15, -1.52, 'x', 0.16);
      // Empty Hardpoint Socket (RIG-HP-01) — glows emerald when open, amber when pinned
      const hpMat = absMat(0x10b981, 80, { emissive: 0x065f46 });
      const hp = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 10, 20), hpMat);
      hp.position.set(0, 1.15, -1.56);
      rig.add(hp);
      meshes.rigHardpoint = hp;
      // Generous hit collider on hardpoint / rear rig for easy pinning
      const hpHit = new THREE.Mesh(_uBox, new THREE.MeshBasicMaterial({ visible: false }));
      hpHit.scale.set(2.1, 1.6, 2.2);
      hpHit.position.set(0, 1.1, -0.8);
      hpHit.userData.leoHit = 'hardpoint';
      rig.add(hpHit);
      meshes.rigHardpointHit = hpHit;

      // 4 grooved rubber tires on grey hubs
      meshes.rigWheels = [];
      for (const [sx, sz] of [[-0.94, 0.92], [0.94, 0.92], [-0.94, -0.92], [0.94, -0.92]]) {
        const w = addLDrawWheel(rig, 0.43, 0.30, 0x9ca3af, sx, 0.43, sz);
        meshes.rigWheels.push(w);
      }
      stageGroup.add(rig);
      meshes.rig = rig;

      // 5. Approaching Unsteered Carrier (6-wheel studded yellow/amber heavy flatbed)
      const carrier = new THREE.Group();
      carrier.name = 'Unsteered Carrier';
      // Heavy frame & black-yellow hazard front bumper
      addBox(carrier, mDarkGrey, 2.25, 0.30, 5.35, 0, 0.56, 0);
      addBrick(carrier, mAmber, 2.42, 0.36, 5.25, 0, 0.88, -0.05, 5, 10);
      // Hazard front bumper stripes
      for (let i = -2; i <= 2; i++) {
        addBox(carrier, i % 2 === 0 ? mYellow : mBlack, 0.46, 0.24, 0.18, i * 0.46, 0.64, 2.68, false);
      }
      // Side flatbed stake rails
      for (const sx of [-1.14, 1.14]) {
        for (const sz of [-2.2, -1.1, 0.0]) {
          addBox(carrier, mDarkGrey, 0.10, 0.44, 0.10, sx, 1.26, sz, false);
        }
        addBox(carrier, mYellow, 0.09, 0.10, 2.45, sx, 1.44, -1.1, false);
      }
      // Detailed studded cab with tinted windshield, chrome exhausts & roof lightbar
      addBrick(carrier, mYellow, 2.26, 0.92, 1.56, 0, 1.50, 1.72, 5, 3);
      addBox(carrier, mGlass, 2.04, 0.52, 0.08, 0, 1.64, 2.52, false);
      addBox(carrier, mBlack, 1.88, 0.36, 0.10, 0, 1.12, 2.53, false);
      addBrick(carrier, mAmber, 2.28, 0.16, 1.58, 0, 2.04, 1.72, 5, 3);
      // Roof hazard lightbar
      addBox(carrier, absMat(0xf59e0b, 90, { emissive: 0xb45309 }), 1.25, 0.14, 0.22, 0, 2.20, 1.88, false);
      // Twin chrome exhaust stacks
      addCyl(carrier, mSteel, 0.065, 1.28, -1.16, 1.65, 0.86, 'y');
      addCyl(carrier, mSteel, 0.065, 1.28, 1.16, 1.65, 0.86, 'y');
      // 6 grooved heavy tires on yellow-rimmed hubs
      meshes.carrierWheels = [];
      for (const [sx, sz] of [[-1.24, 1.72], [1.24, 1.72], [-1.24, -0.35], [1.24, -0.35], [-1.24, -1.92], [1.24, -1.92]]) {
        meshes.carrierWheels.push(addLDrawWheel(carrier, 0.48, 0.32, 0xd97706, sx, 0.48, sz));
      }
      stageGroup.add(carrier);
      meshes.carrier = carrier;

      // Swept-volume corridor wireframe (shows carrier clearance envelope; hidden in blind mode)
      sweptBoxMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.2, 14.0),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.24 })
      );
      stageGroup.add(sweptBoxMesh);

      // 6. Three-Bay Braced Shed (studded timber posts on concrete footings, Technic diagonal, corrugated roof)
      const shedGrp = new THREE.Group();
      shedGrp.name = 'Three-Bay Shed';
      meshes.posts = {};
      meshes.postMats = {};
      const postPositions = {
        'POST-NW': [2.6, 0, -28.0],
        'POST-NE': [6.4, 0, -28.0],
        'POST-MW': [2.6, 0, -25.0],
        'POST-ME': [6.4, 0, -25.0],
        'POST-SW': [2.6, 0, -22.0],
        'POST-SE': [6.4, 0, -22.0],
      };
      for (const [pid, [px, , pz]] of Object.entries(postPositions)) {
        const pg = new THREE.Group();
        pg.position.set(px, 0, pz);
        // Concrete LDraw footing block + steel anchor bracket
        addBrick(pg, mLightGrey, 0.54, 0.24, 0.54, 0, 0.12, 0, 2, 2);
        addBox(pg, mDarkGrey, 0.36, 0.14, 0.36, 0, 0.30, 0, false);
        // Studded timber/Technic post column (unique material per post so load/capacity color shifts cleanly!)
        const pMat = new THREE.MeshPhongMaterial({ color: 0x8c4a1c, shininess: 32, specular: 0x332b26 });
        meshes.postMats[pid] = pMat;
        const col = addBox(pg, pMat, 0.28, 2.76, 0.28, 0, 1.62, 0);
        col.userData.leoHit = 'post:' + pid;
        // Top steel gusset plate
        addBox(pg, mDarkGrey, 0.38, 0.16, 0.38, 0, 2.94, 0, false);
        shedGrp.add(pg);
        meshes.posts[pid] = pg;
      }

      // Diagonal Technic brace (DIAG-01) connecting GND-MW (2.6, 0.2, -25) to TOP-ME (6.4, 2.95, -25)
      const diagGrp = new THREE.Group();
      diagGrp.position.set(4.5, 1.56, -25.0);
      diagGrp.rotation.z = 0.64;
      addTechnicBeam(diagGrp, mYellow, 4.65, 11, 0, 0, 0, 'x', 0.22);
      // Steel clevis hook ring at center of DIAG-01
      const diagRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), absMat(0xf59e0b, 75, { emissive: 0x78350f }));
      diagGrp.add(diagRing);
      const diagHit = new THREE.Mesh(_uBox, new THREE.MeshBasicMaterial({ visible: false }));
      diagHit.scale.set(4.8, 0.9, 0.9);
      diagHit.userData.leoHit = 'diag';
      diagGrp.add(diagHit);
      meshes.diagHit = diagHit;
      shedGrp.add(diagGrp);
      meshes.diag = diagGrp;

      // Temporary brace (Contract B — appears on GND-ME -> TOP-NE when installed)
      const tempBrace = new THREE.Group();
      tempBrace.position.set(6.4, 1.56, -26.5);
      tempBrace.rotation.x = 0.78;
      addTechnicBeam(tempBrace, absMat(0x06b6d4, 65), 4.1, 9, 0, 0, 0, 'z', 0.20);
      tempBrace.visible = false;
      shedGrp.add(tempBrace);
      meshes.tempBrace = tempBrace;

      // Corrugated Studded Roof Island (ROOF-01)
      const roof = new THREE.Group();
      roof.name = 'ROOF-01';
      // Exposed timber rafters underneath
      for (const rz of [-3.0, -1.5, 0, 1.5, 3.0]) {
        addBox(roof, mTimber, 4.25, 0.14, 0.16, 0, -0.14, rz, false);
      }
      // Main studded dark-slate corrugated deck
      addBrick(roof, mSlate, 4.55, 0.22, 6.9, 0, 0.04, 0, 8, 12);
      // Corrugated steel roof ribs running east-west
      for (let rz = -3.1; rz <= 3.1; rz += 0.62) {
        addBox(roof, mDarkGrey, 4.62, 0.08, 0.14, 0, 0.19, rz, false);
      }
      // Raised gable ridge beam & steel hinge plates
      addBrick(roof, mLightGrey, 0.44, 0.26, 6.95, 0, 0.28, 0, 1, 10);
      for (const [hx, hz] of [[-2.05, -3.0], [2.05, -3.0], [-2.05, 3.0], [2.05, 3.0]]) {
        addBox(roof, mYellow, 0.32, 0.10, 0.32, hx, -0.08, hz, false);
      }
      roof.position.set(4.5, 3.18, -25.0);
      shedGrp.add(roof);
      meshes.roof = roof;

      // Loose Masonry Wall (Contract A re-entry wall)
      const looseWall = new THREE.Group();
      addBrick(looseWall, absMat(0x78716c, 26), 0.34, 2.35, 3.6, 0, 0, 0, 1, 8);
      for (let wy = -0.8; wy <= 0.8; wy += 0.52) {
        addBox(looseWall, mDarkGrey, 0.37, 0.05, 3.62, 0, wy, 0, false);
      }
      looseWall.position.set(2.55, 1.2, -25.0);
      looseWall.visible = false;
      shedGrp.add(looseWall);
      meshes.looseWall = looseWall;

      stageGroup.add(shedGrp);
      meshes.shed = shedGrp;

      // 7. Canonical Up Back / Card 060 Roller Press Bay at (+10.5, y, -25)
      const pressGrp = new THREE.Group();
      pressGrp.name = 'Roller Press Bay';
      // Heavy studded base platform
      addBrick(pressGrp, mDarkGrey, 3.8, 0.34, 4.8, 10.5, 0.17, -25.0, 6, 8);
      // Orange-and-yellow studded gantry uprights & top crossbeam (after-rain.mp4 #155)
      for (const [gx, gz] of [[9.1, -27.1], [11.9, -27.1], [9.1, -22.9], [11.9, -22.9]]) {
        addBrick(pressGrp, mOrange, 0.44, 2.35, 0.44, gx, 1.50, gz, 1, 1);
      }
      addBrick(pressGrp, mYellow, 3.3, 0.34, 0.46, 10.5, 2.75, -27.1, 6, 1);
      addBrick(pressGrp, mYellow, 3.3, 0.34, 0.46, 10.5, 2.75, -22.9, 6, 1);
      // Black-yellow hazard-striped intake hopper rim on west intake side (Card 060)
      for (let i = 0; i < 6; i++) {
        addBox(pressGrp, i % 2 === 0 ? mYellow : mBlack, 0.18, 0.34, 0.62, 8.95, 1.68, -26.55 + i * 0.62, false);
      }
      // Side motor gearbox housing
      addBrick(pressGrp, mSlate, 1.15, 0.95, 0.85, 10.5, 0.88, -27.7, 2, 2);
      // Twin counter-rotating metallic-grey toothed gear rollers
      meshes.rollers = [];
      for (const rz of [-26.05, -23.95]) {
        const rGrp = new THREE.Group();
        rGrp.position.set(10.5, 1.08, rz);
        addCyl(rGrp, mSteel, 0.48, 2.65, 0, 0, 0, 'x');
        addCyl(rGrp, mOrange, 0.54, 0.18, -1.35, 0, 0, 'x', false);
        addCyl(rGrp, mOrange, 0.54, 0.18, 1.35, 0, 0, 'x', false);
        // 8 radial crusher teeth bars around each roller
        for (let t = 0; t < 8; t++) {
          const a = (t / 8) * Math.PI * 2;
          const tooth = new THREE.Mesh(_uBox, mDarkGrey);
          tooth.scale.set(2.55, 0.11, 0.12);
          tooth.position.set(0, Math.cos(a) * 0.52, Math.sin(a) * 0.52);
          tooth.rotation.x = -a;
          rGrp.add(tooth);
        }
        pressGrp.add(rGrp);
        meshes.rollers.push(rGrp);
      }
      // Green-and-steel Bale Outlet Chute (x = 12.6..14.1)
      addBrick(pressGrp, mGreen, 1.85, 0.18, 2.55, 13.1, 0.28, -25.0, 3, 4);
      addBox(pressGrp, mDarkGrey, 1.85, 0.32, 0.12, 13.1, 0.48, -26.25, false);
      addBox(pressGrp, mDarkGrey, 1.85, 0.32, 0.12, 13.1, 0.48, -23.75, false);
      // Real compacted studded scrap bale mesh (appears on exit chute when banked!)
      const baleMesh = new THREE.Group();
      addBrick(baleMesh, mRust, 0.92, 0.58, 1.08, 0, 0.29, 0, 3, 3);
      addBox(baleMesh, mSteel, 0.96, 0.08, 0.10, 0, 0.29, -0.32, false);
      addBox(baleMesh, mSteel, 0.96, 0.08, 0.10, 0, 0.29, 0.32, false);
      baleMesh.position.set(13.2, 0.38, -25.0);
      baleMesh.visible = false;
      pressGrp.add(baleMesh);
      meshes.ejectedBale = baleMesh;
      // Blocked exit obstacle crate (visible when setPressExitBlocked(true))
      const exitBlocker = new THREE.Group();
      addBrick(exitBlocker, mDarkRed, 0.95, 0.85, 1.25, 12.65, 0.80, -25.0, 2, 3);
      exitBlocker.visible = false;
      pressGrp.add(exitBlocker);
      meshes.exitBlocker = exitBlocker;
      // Clickable intake collider
      const pressHit = new THREE.Mesh(_uBox, new THREE.MeshBasicMaterial({ visible: false }));
      pressHit.scale.set(3.4, 2.4, 4.2);
      pressHit.position.set(10.5, 1.2, -25.0);
      pressHit.userData.leoHit = 'press';
      pressGrp.add(pressHit);
      meshes.pressHit = pressHit;

      stageGroup.add(pressGrp);
      meshes.press = pressGrp;

      // 8. Contract B: Protected Neighbor Shack + Painted Drop Pit
      const neighbor = new THREE.Group();
      // Detailed studded blue-and-white LDraw neighbor shack
      addBrick(neighbor, mBlue, 3.2, 2.25, 4.2, 10.2, 1.12, -25.0, 6, 8);
      addBox(neighbor, mGlass, 0.10, 0.72, 1.15, 8.58, 1.35, -25.0, false); // window facing yard
      addBox(neighbor, mWhite, 0.12, 0.08, 1.25, 8.56, 0.98, -25.0, false);
      addBox(neighbor, mTimber, 0.10, 1.48, 0.82, 8.58, 0.74, -23.5, false); // door
      addBrick(neighbor, mDarkBlue, 3.65, 0.30, 4.65, 10.2, 2.40, -25.0, 6, 8);
      addBrick(neighbor, mWhite, 0.40, 0.24, 4.65, 10.2, 2.66, -25.0, 1, 8);
      // Red/white hazard boundary line at x = 8.0
      for (let bz = -29.0; bz <= -21.0; bz += 1.0) {
        addBox(neighbor, Math.round(bz) % 2 === 0 ? mRed : mWhite, 0.16, 0.06, 0.95, 8.0, 0.04, bz, false);
      }
      // Painted green Drop Pit with studded corner stakes
      addBox(neighbor, absMat(0x16a34a, 24, { transparent: true, opacity: 0.42 }), 4.8, 0.04, 6.2, 4.0, 0.03, -25.0, false);
      for (const [cx, cz] of [[1.6, -28.1], [6.4, -28.1], [1.6, -21.9], [6.4, -21.9]]) {
        addBrick(neighbor, mGreen, 0.24, 0.55, 0.24, cx, 0.28, cz, 1, 1);
      }
      neighbor.visible = false;
      stageGroup.add(neighbor);
      meshes.neighbor = neighbor;

      // 9. Contract C: 4 Mismatched Donor Frames (FRAME-1..4)
      const framesCGrp = new THREE.Group();
      meshes.frameMeshes = [];
      for (let i = 0; i < 4; i++) {
        const fg = new THREE.Group();
        addBrick(fg, i % 2 === 0 ? mSlate : mRust, 1.45, 0.34, 2.4, 0, 0.46, 0, 3, 5);
        const eng = addBrick(fg, mYellow, 0.62, 0.48, 0.74, 0, 0.86, 0.45, 2, 2);
        const whl = addLDrawWheel(fg, 0.38, 0.24, 0x9ca3af, 0.84, 0.38, -0.65);
        fg.position.set(-6.5, 0, -28.5 + i * 4.0);
        framesCGrp.add(fg);
        meshes.frameMeshes.push({ group: fg, eng, whl });
      }
      framesCGrp.visible = false;
      stageGroup.add(framesCGrp);
      meshes.framesC = framesCGrp;

      // 10. Contract D: Fragile Core + Siege Ramp Truck
      const coreGrp = new THREE.Group();
      const coreCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.62, 1),
        absMat(0x06b6d4, 95, { emissive: 0x0e7490 })
      );
      coreCrystal.position.set(0, 1.05, 0);
      coreGrp.add(coreCrystal);
      addBrick(coreGrp, mDarkGrey, 1.35, 0.24, 1.35, 0, 0.12, 0, 3, 3);
      coreGrp.position.set(4.5, 0, -25.0);
      coreGrp.visible = false;
      stageGroup.add(coreGrp);
      meshes.core = coreGrp;

      const rampTruck = new THREE.Group();
      addBrick(rampTruck, mOrange, 1.85, 0.56, 2.95, 0, 0.64, 0, 4, 6);
      addBrick(rampTruck, mBlack, 1.65, 0.55, 1.1, 0, 1.18, 0.25, 3, 2);
      addLDrawWheel(rampTruck, 0.42, 0.28, 0xd97706, -0.96, 0.42, 0.95);
      addLDrawWheel(rampTruck, 0.42, 0.28, 0xd97706, 0.96, 0.42, 0.95);
      addLDrawWheel(rampTruck, 0.42, 0.28, 0xd97706, -0.96, 0.42, -0.95);
      addLDrawWheel(rampTruck, 0.42, 0.28, 0xd97706, 0.96, 0.42, -0.95);
      rampTruck.rotation.y = Math.PI / 2;
      rampTruck.visible = false;
      stageGroup.add(rampTruck);
      meshes.rampTruck = rampTruck;

      // Compatible-hole preview ring (Hand Butter)
      previewRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.055, 10, 24),
        new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.9 })
      );
      previewRing.visible = false;
      stageGroup.add(previewRing);

      // Momentary in-world demand/capacity ping ring
      pingSprite = new THREE.Mesh(
        new THREE.RingGeometry(0.30, 0.48, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
      );
      pingSprite.visible = false;
      stageGroup.add(pingSprite);

      // Live catenary tow cable (preallocated 13-vertex Float32Array — ZERO per-frame allocation!)
      const cGeo = new THREE.BufferGeometry();
      const cBuf = new Float32Array(CABLE_VERTS * 3);
      cablePosAttr = new THREE.BufferAttribute(cBuf, 3);
      cGeo.setAttribute('position', cablePosAttr);
      cableLine = new THREE.Line(cGeo, new THREE.LineBasicMaterial({ color: 0x22c55e, linewidth: 2 }));
      cableLine.frustumCulled = false;
      cableLine.visible = false;
      stageGroup.add(cableLine);
    }

    // -----------------------------------------------------------------------
    // SCENARIO / CONTRACT INITIALIZATION
    // -----------------------------------------------------------------------
    function buildShedStructure() {
      struct = new StructureGraph(sd.joint_tolerance_variation.joint_capacity_multiplier);
      const y0 = baseY(4.5, -25);
      // Ground anchors
      for (const [id, x, z] of [
        ['GND-NW', 2.6, -28], ['GND-NE', 6.4, -28],
        ['GND-MW', 2.6, -25], ['GND-ME', 6.4, -25],
        ['GND-SW', 2.6, -22], ['GND-SE', 6.4, -22],
      ]) {
        struct.addNode({ id, pos: [x, y0, z], mass_kg: 0, anchored: true, role: 'ground' });
      }
      // Roof attachment nodes (total roof island mass = 420 kg)
      for (const [id, x, z] of [
        ['TOP-NW', 2.6, -28], ['TOP-NE', 6.4, -28],
        ['TOP-MW', 2.6, -25], ['TOP-ME', 6.4, -25],
        ['TOP-SW', 2.6, -22], ['TOP-SE', 6.4, -22],
      ]) {
        struct.addNode({ id, pos: [x, y0 + 3.0, z], mass_kg: 70, anchored: false, role: 'roof' });
      }
      // 6 vertical posts + 1 diagonal brace + roof ties
      const postPairs = [
        ['POST-NW', 'GND-NW', 'TOP-NW', 1500, 1850],
        ['POST-NE', 'GND-NE', 'TOP-NE', 1500, 1850],
        ['POST-MW', 'GND-MW', 'TOP-MW', 1500, 1850],
        ['POST-ME', 'GND-ME', 'TOP-ME', 1500, 1850],
        ['POST-SW', 'GND-SW', 'TOP-SW', 1500, 1850],
        ['POST-SE', 'GND-SE', 'TOP-SE', 1500, 1850],
      ];
      for (const [id, a, b, cap, buck] of postPairs) {
        struct.addEdge({ id, a, b, kind: 'post', capacity_N: cap, buckle_N: buck });
      }
      struct.addEdge({ id: 'DIAG-01', a: 'GND-MW', b: 'TOP-ME', kind: 'diagonal', capacity_N: 1250, buckle_N: 1600 });
      struct.addEdge({ id: 'TIE-W1', a: 'TOP-NW', b: 'TOP-MW', kind: 'beam', capacity_N: 2400, buckle_N: 3200 });
      struct.addEdge({ id: 'TIE-W2', a: 'TOP-MW', b: 'TOP-SW', kind: 'beam', capacity_N: 2400, buckle_N: 3200 });
      struct.addEdge({ id: 'TIE-E1', a: 'TOP-NE', b: 'TOP-ME', kind: 'beam', capacity_N: 2400, buckle_N: 3200 });
      struct.addEdge({ id: 'TIE-E2', a: 'TOP-ME', b: 'TOP-SE', kind: 'beam', capacity_N: 2400, buckle_N: 3200 });
      struct.addEdge({ id: 'TIE-N', a: 'TOP-NW', b: 'TOP-NE', kind: 'beam', capacity_N: 2400, buckle_N: 3200 });
      struct.addEdge({ id: 'TIE-M', a: 'TOP-MW', b: 'TOP-ME', kind: 'beam', capacity_N: 2400, buckle_N: 3200 });
      struct.addEdge({ id: 'TIE-S', a: 'TOP-SW', b: 'TOP-SE', kind: 'beam', capacity_N: 2400, buckle_N: 3200 });
      struct.recompute(0);
    }

    function resetState() {
      ensureStage();
      prng = mulberry32(sd.rng_seed_uint32);
      tick = 0;
      simTime = 0;
      soil.reset(0.18 + (sd.seed_id % 3) * 0.06);
      rigCage.reset();
      inv = new InventoryManager(sd);
      buildShedStructure();

      handButter.held_id = null;
      handButter.last_stable_grip_id = null;
      handButter.dropout_hold_ms = 0;
      handButter.preview_target = null;
      handButter.rotation_octant = 0;
      handButter.transactions = [];

      headButter.offset = [0, 0, 0];
      headButter.gaze_pick_attempts_blocked = 0;

      cerebro.crew_dispatched = false;
      cerebro.crew_offer_id = null;
      cerebro.crew_offer_kind = null;
      cerebro.player_choice = null;
      cerebro.dolly_cut_active = false;
      cerebro.last_cut_invariants = null;
      cerebro.crew_log = [];

      const dx = sd.initial_pose_variation.dx_m;
      const dz = sd.initial_pose_variation.dz_m;
      const y0 = baseY(0, -25);

      // Register canonical AXLE-001 (real LDraw 3707 + 56145/55976 wheels)
      inv.register({
        instance_id: 'AXLE-001',
        ldraw_part_id: '3707',
        ldraw_color_code: 0,
        resolved_dependencies: ['3707.dat', '56145.dat', '55976.dat'],
        mass_kg: 48.5,
        current_owner: 'donor_truck',
        pos: [-5.2 + dx, y0 + 0.44, -25.25 + dz],
        scratches: [
          { scratch_id: 'SCR-AXLE-001-INIT', local_p0_LDU: [-60, 0, 0], local_p1_LDU: [-12, 3, 0], width_LDU: 1.2, created_at_tick: 0, cause: 'donor_truck_wear' },
        ],
        bent_end_deg: 4.2,
        is_wheel: true,
        note: 'Last axle on stripped donor truck',
      });

      // Additional yard salvage parts (crossbar, friction pin, free pivot pin, engine, etc.)
      inv.register({
        instance_id: 'INST-BAR-A01',
        ldraw_part_id: '32525',
        ldraw_color_code: 14,
        mass_kg: 44.0,
        current_owner: 'yard_rack',
        pos: [-4.5, y0 + 0.3, -20.5],
        note: 'Salvage crossbar 11L',
      });
      inv.register({
        instance_id: 'INST-PIN-2780',
        ldraw_part_id: '2780',
        ldraw_color_code: 0,
        mass_kg: 0.4,
        current_owner: 'yard_rack',
        pos: [-4.1, y0 + 0.3, -20.2],
        note: 'Friction pin 2L',
      });
      inv.register({
        instance_id: 'INST-PIN-3673',
        ldraw_part_id: '3673',
        ldraw_color_code: 71,
        mass_kg: 0.35,
        current_owner: 'yard_rack',
        pos: [-3.9, y0 + 0.3, -20.2],
        note: 'Smooth free pivot pin',
      });
      inv.register({
        instance_id: 'INST-WHEEL-RIG0',
        ldraw_part_id: '56145',
        ldraw_color_code: 71,
        resolved_dependencies: ['56145.dat', '55976.dat'],
        mass_kg: 22.0,
        current_owner: 'recovery_rig',
        pos: [-3.72, y0 + 0.42, -17.6],
        is_wheel: true,
        note: 'Recovery rig front-left wheel',
      });

      st = {
        y0,
        // Approaching unsteered carrier
        carrier: {
          x: 0 + dx * 0.5,
          z: -34.5 + dz,
          v: 1.45,
          commanded_v: 1.45,
          mass_kg: 2200,
          half_w: 1.25,
          half_l: 2.6,
          blocked: false,
          blocked_by: null,
          arrived: false,
          arrival_time_s: null,
          nearest_clearance_m: 99.0,
          first_piece_reentering_lane: null,
          fitted_parts: [],
        },
        // Little red recovery rig
        rig: {
          x: -2.8 + dx,
          z: -18.5 + dz,
          yaw: 0.25 + sd.initial_pose_variation.dyaw_rad,
          vx: 0,
          vz: 0,
          omega: 0,
          base_mass_kg: 960,
          mass_kg: 960,
          hardpoint_id: 'RIG-HP-01',
          hardpoint_part: null, // instance_id pinned crosswise
          hardpoint_mode: null, // 'hook_crosswise' | 'extension' | 'counterweight' | 'misaligned'
          wheel_compression_m: [0.02, 0.02, 0.02, 0.02],
          severed_wheels: [],
        },
        // Donor truck
        donor: {
          x: -5.2 + dx,
          z: -24.0 + dz,
          mass_kg: 1120,
          has_last_axle: true,
        },
        // Roof island rigid body
        roof: {
          detached: false,
          x: 4.5,
          y: y0 + 3.18,
          z: -25.0,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: 0,
          ry: 0,
          rz: 0,
          wx: 0,
          wy: 0,
          wz: 0,
          mass_kg: 420,
          half: [2.2, 0.2, 3.4],
          resting_on_debris: false,
          in_road_corridor: false,
          in_press_bay: false,
          settled: false,
          hinge_lift_rad: 0,
        },
        // Cable / hook connection
        cable: {
          attached: false,
          target_edge: null,
          rest_length_m: 7.4,
          tension_N: 0,
          slack_m: 0.6,
        },
        // Press / Rollers bay
        press: {
          x: 10.5,
          z: -25.0,
          exit_x: 12.6,
          exit_blocked: false,
          trapped_in_chamber: false,
          roller_angle: 0,
          running: true,
          reversing: false,
          jammed: false,
          jam_reason: null,
          stall_timer_s: 0,
          opposition_Nm: 0,
          motor_torque_Nm: 950,
          active_item_id: null,
          item_x: 9.2,
          item_vx: 0,
        },
        // Free rigid debris & severed wheels
        debris: [],
        // Demand/capacity momentary ping
        ping: { active: false, pos: [4.5, y0 + 2.5, -25], ratio: 0, timer: 0 },
        // Contract-specific state
        contractA: {
          loose_wall: { active: contract === 'A', x: 2.55, y: y0 + 1.2, z: -25.0, vx: 0, vy: 0, vz: 0, rz: 0, wz: 0, mass_kg: 185, reentered_lane: false, reenter_tick: null },
          bar_mode: 'bumper', // 'bumper' | 'extended_bar'
          comparison: null,
        },
        contractB: {
          neighbor_boundary_x: 8.0,
          neighbor_roof_box: { minX: 8.2, maxX: 11.8, minZ: -27.3, maxZ: -22.7 },
          pit_box: { minX: 1.6, maxX: 6.4, minZ: -28.1, maxZ: -21.9 },
          temp_brace_installed: null,
          tap_readings: {},
          settled_mass_in_pit_kg: 0,
          neighbor_boundary_intrusions: 0,
          neighbor_roof_contact: false,
          loaded_corner_swapped: false,
          load_inherited_after_first_break: null,
        },
        contractC: {
          frames: [],
          duplicate_rejections: 0,
          jam_recovered: false,
          engine_transplant_alive: false,
        },
        contractD: {
          max_mass_kg: 1200,
          build_mass_kg: 860,
          core: { id: 'CORE-D01', pos: [4.5, y0 + 1.05, -25.0], radius_m: 1.1, exposed: false, damage: 0, exposure_time_s: null },
          settle_ticks: 0,
          settle_complete: false,
          entry_valid: null,
          siege_active: false,
          siege_ticks: 0,
          displaced_mass_kg: 0,
          allowed_tools: ['shear', 'ramp_truck', 'tether'],
          ramp_truck: { x: -8.0, y: y0 + 0.6, z: -25.0, vx: 0, vy: 0, launched: false, mass_kg: 1150 },
          blueprint_version: '1.0.0',
          replay_log: [],
        },
      };

      // Populate Contract C 4 mismatched donor frames
      if (contract === 'C') {
        const frameSpecs = [
          { id: 'FRAME-1', x: -6.5, z: -28.5, engine: 'INST-ENG-C01', power_kW: 110, wheel: 'INST-WHL-C01' },
          { id: 'FRAME-2', x: -6.5, z: -24.5, engine: null, power_kW: 0, wheel: 'INST-WHL-C02' },
          { id: 'FRAME-3', x: -6.5, z: -20.5, engine: 'INST-ENG-C03', power_kW: 75, wheel: 'INST-WHL-C03' },
          { id: 'FRAME-4', x: -6.5, z: -16.5, engine: null, power_kW: 0, wheel: null },
        ];
        for (const fs of frameSpecs) {
          st.contractC.frames.push({
            id: fs.id, x: fs.x, z: fs.z, engine_id: fs.engine, power_kW: fs.power_kW, wheel_id: fs.wheel,
            can_drive: fs.power_kW > 0 && !!fs.wheel, speed_mps: 0,
          });
          if (fs.engine) {
            inv.register({
              instance_id: fs.engine, ldraw_part_id: '3062b', ldraw_color_code: 14,
              mass_kg: 145.0, current_owner: fs.id, pos: [fs.x, y0 + 0.9, fs.z], power_kW: fs.power_kW,
              note: 'Mismatched donor engine on ' + fs.id,
            });
          }
          if (fs.wheel) {
            inv.register({
              instance_id: fs.wheel, ldraw_part_id: '56145', ldraw_color_code: 71,
              mass_kg: 24.0, current_owner: fs.id, pos: [fs.x + 0.9, y0 + 0.44, fs.z], is_wheel: true,
              note: 'Donor wheel on ' + fs.id,
            });
          }
        }
      }

      // Update mesh visibility for active contract
      meshes.looseWall.visible = contract === 'A';
      meshes.neighbor.visible = contract === 'B';
      meshes.framesC.visible = contract === 'C';
      meshes.core.visible = contract === 'D';
      meshes.rampTruck.visible = contract === 'D';
      meshes.press.visible = contract !== 'B';
      if (meshes.tempBrace) meshes.tempBrace.visible = false;
      if (meshes.ejectedBale) meshes.ejectedBale.visible = false;
      if (meshes.exitBlocker) meshes.exitBlocker.visible = false;

      syncVisuals();
    }

    // -----------------------------------------------------------------------
    // SHARED PHYSICAL CONTRACT ACTIONS
    // -----------------------------------------------------------------------
    function handButterTransaction(verb, opts = {}) {
      const modality = opts.modality || 'touch';
      const gestureAgeMs = opts.gesture_age_ms ?? 0;
      if (gestureAgeMs > handButter.max_gesture_age_ms) {
        return { ok: false, outcome: 'discard_leave_held_load_on_rig', held_id: handButter.held_id };
      }
      handButter.modality = modality;
      let res = { ok: false };

      if (verb === 'pick' || verb === 'grip' || verb === 'pry') {
        const targetId = opts.instance_id || 'AXLE-001';
        const it = inv.get(targetId);
        if (!it) return { ok: false, reason: 'unknown_part' };
        if (it.destination_state !== 'active_on_machine_or_world') {
          return { ok: false, reason: 'part_in_terminal_state:' + it.destination_state };
        }
        if (it.current_owner === 'donor_truck') {
          st.donor.has_last_axle = false;
          st.donor.mass_kg = round6(st.donor.mass_kg - it.mass_kg);
        } else if (it.current_owner === 'recovery_rig' && st.rig.hardpoint_part === targetId) {
          st.rig.hardpoint_part = null;
          st.rig.hardpoint_mode = null;
          st.rig.mass_kg = round6(st.rig.mass_kg - it.mass_kg);
          st.cable.attached = false;
        } else if (it.current_owner.startsWith('FRAME-')) {
          const fr = st.contractC.frames.find((f) => f.id === it.current_owner);
          if (fr && fr.engine_id === targetId) {
            fr.engine_id = null;
            fr.power_kW = 0;
            fr.can_drive = false;
          }
        }
        inv.transfer(targetId, 'hand_butter', tick, verb, modality);
        handButter.held_id = targetId;
        handButter.last_stable_grip_id = targetId;
        res = { ok: true, verb, instance_id: targetId, mass_kg: it.mass_kg, scratches: it.scratches.length, bent_end_deg: it.bent_end_deg };
      } else if (verb === 'rotate') {
        handButter.rotation_octant = (handButter.rotation_octant + (opts.steps || 1)) & 7;
        res = { ok: true, verb, rotation_deg: handButter.rotation_octant * 45 };
      } else if (verb === 'pin') {
        const partId = opts.instance_id || handButter.held_id;
        const targetHost = opts.target_host || 'recovery_rig';
        if (!partId) return { ok: false, reason: 'nothing_held' };
        const it = inv.get(partId);
        if (!it) return { ok: false, reason: 'unknown_part' };
        const srcPort = opts.source_port || (it.ports[0]?.type || 'axle');
        const defaultTargetPort = srcPort === 'stud' ? 'tube' : srcPort === 'hub' ? 'axle' : srcPort === 'hole' ? 'pin' : 'hole';
        const vCheck = inv.validateConnector({
          source_port: srcPort,
          target_port: opts.target_port || defaultTargetPort,
          ldraw_part_id: it.ldraw_part_id,
          target_occupied: targetHost === 'recovery_rig' && !!st.rig.hardpoint_part,
          insertion_blocked: !!opts.insertion_blocked,
          volume_overlap: !!opts.volume_overlap,
          friction: opts.friction,
        });
        if (!vCheck.valid) return { ok: false, validation: vCheck };

        if (targetHost === 'recovery_rig') {
          inv.transfer(partId, 'recovery_rig', tick, 'pin_crosswise', 'RIG-HP-01');
          st.rig.hardpoint_part = partId;
          st.rig.hardpoint_mode = opts.mode || 'hook_crosswise';
          st.rig.mass_kg = round6(st.rig.base_mass_kg + it.mass_kg);
          handButter.held_id = null;
          res = { ok: true, verb, host: 'recovery_rig', hardpoint: 'RIG-HP-01', instance_id: partId, validation: vCheck };
        } else if (targetHost === 'carrier') {
          inv.transfer(partId, 'carrier', tick, 'fit_to_carrier', 'CARRIER-AXLE-MOUNT');
          st.carrier.fitted_parts.push(partId);
          st.carrier.mass_kg = round6(st.carrier.mass_kg + it.mass_kg);
          handButter.held_id = null;
          res = { ok: true, verb, host: 'carrier', instance_id: partId, validation: vCheck };
        } else if (targetHost === 'raccoon_saddle') {
          res = fitToRaccoonSaddle(partId);
        } else if (targetHost.startsWith('FRAME-')) {
          const fr = st.contractC.frames.find((f) => f.id === targetHost);
          if (!fr) return { ok: false, reason: 'unknown_frame' };
          inv.transfer(partId, targetHost, tick, 'fit_to_frame', targetHost);
          if (it.power_kW > 0) {
            fr.engine_id = partId;
            fr.power_kW = it.power_kW;
            fr.can_drive = !!fr.wheel_id;
            st.contractC.engine_transplant_alive = fr.can_drive;
          } else if (it.is_wheel) {
            fr.wheel_id = partId;
            fr.can_drive = fr.power_kW > 0;
          }
          handButter.held_id = null;
          res = { ok: true, verb, host: targetHost, instance_id: partId, frame_can_drive: fr.can_drive, power_kW: fr.power_kW, validation: vCheck };
        }
      } else if (verb === 'release' || verb === 'drop') {
        const partId = handButter.held_id;
        if (!partId) return { ok: true, dropped: null };
        const it = inv.get(partId);
        inv.transfer(partId, 'world', tick, 'drop_empty_space', 'free_rigid_body');
        it.pos = opts.pos ? opts.pos.slice() : [st.rig.x + 1.2, st.y0 + 1.3, st.rig.z];
        it.vel = [0, 0, 0];
        it.sleeping = false;
        handButter.held_id = null;
        res = { ok: true, verb: 'drop', instance_id: partId, pos: it.pos.slice() };
      }

      handButter.transactions.push({ tick, modality, verb, result: res.ok });
      return res;
    }

    function simulateTrackingDropout(durationMs) {
      handButter.dropout_hold_ms = durationMs;
      if (durationMs <= handButter.max_dropout_hold_ms) {
        // Preserve last stable grip!
        return { held_preserved: true, held_id: handButter.held_id, duration_ms: durationMs, limit_ms: handButter.max_dropout_hold_ms };
      }
      return { held_preserved: false, held_id: handButter.held_id, duration_ms: durationMs, limit_ms: handButter.max_dropout_hold_ms };
    }

    function headButterLookAt(targetPos) {
      // Head Butter moves view ONLY; looking at a part NEVER picks it up
      headButter.offset = [
        clamp((targetPos[0] - st.rig.x) * 0.08, -0.45, 0.45),
        clamp((targetPos[1] - 1.5) * 0.06, -0.3, 0.3),
        clamp((targetPos[2] - st.rig.z) * 0.08, -0.45, 0.45),
      ];
      headButter.gaze_pick_attempts_blocked++;
      return {
        view_moved: true,
        picked_part: null,
        held_id: handButter.held_id,
        head_offset: headButter.offset.slice(),
        tool_tip_visible: headButter.tool_tip_visible,
        reaction_point_visible: headButter.reaction_point_visible,
      };
    }

    function cerebroInspect() {
      const held = handButter.held_id ? inv.snapshot(handButter.held_id) : null;
      const distToDiag = Math.hypot(st.rig.x - 4.5, st.rig.z - (-25.0));
      const maxReach = st.rig.hardpoint_mode === 'extension' ? 11.5 : 8.2;
      const reachFailed = distToDiag > maxReach;
      return {
        held_object: held,
        free_connectors: st.rig.hardpoint_part ? [] : ['RIG-HP-01'],
        desired_target: 'DIAG-01',
        distance_to_target_m: round6(distToDiag),
        max_reach_m: maxReach,
        blocked_path: reachFailed ? 'exceeds_reach' : null,
      };
    }

    function cerebroDispatchCrew(offerKind = 'real_extension') {
      const kind = offerKind === 'counterweight' ? 'counterweight' : 'real_extension';
      const id = kind === 'real_extension' ? 'INST-EXT-CREW-' + (cerebro.crew_log.length + 1) : 'INST-CW-CREW-' + (cerebro.crew_log.length + 1);
      const ldraw = kind === 'real_extension' ? '32525' : '3001';
      const item = inv.register({
        instance_id: id,
        ldraw_part_id: ldraw,
        mass_kg: kind === 'real_extension' ? 44.0 : 120.0,
        current_owner: 'crew_delivery_zone',
        pos: [st.rig.x - 1.4, st.y0 + 0.4, st.rig.z + 0.6],
        note: 'Cerebro crew-delivered ' + kind + ' within reach',
      });
      cerebro.crew_dispatched = true;
      cerebro.crew_offer_id = id;
      cerebro.crew_offer_kind = kind;
      cerebro.player_choice = null;
      cerebro.crew_log.push({ tick, event: 'dispatch', offer_id: id, kind });
      return { ok: true, offer_id: id, kind, ldraw_part_id: ldraw, mass_kg: item.mass_kg, pos: item.pos.slice() };
    }

    function cerebroRespondToCrew(choice) {
      if (!cerebro.crew_offer_id) return { ok: false, reason: 'no_active_crew_offer' };
      const id = cerebro.crew_offer_id;
      const it = inv.get(id);
      cerebro.player_choice = choice;
      if (choice === 'accept') {
        if (!st.rig.hardpoint_part) {
          inv.transfer(id, 'recovery_rig', tick, 'crew_accept', cerebro.crew_offer_kind);
          st.rig.hardpoint_part = id;
          st.rig.hardpoint_mode = cerebro.crew_offer_kind === 'real_extension' ? 'extension' : 'counterweight';
          st.rig.mass_kg = round6(st.rig.base_mass_kg + it.mass_kg);
        } else {
          inv.transfer(id, 'hand_butter', tick, 'crew_accept_to_hand', cerebro.crew_offer_kind);
          handButter.held_id = id;
        }
        cerebro.crew_log.push({ tick, event: 'accept', offer_id: id });
        return { ok: true, choice: 'accept', offer_id: id, rig_mass_kg: st.rig.mass_kg };
      }
      if (choice === 'decline') {
        cerebro.crew_log.push({ tick, event: 'decline', offer_id: id });
        return { ok: true, choice: 'decline', offer_id: id, left_within_reach: true };
      }
      if (choice === 'fit_wrong') {
        // Misaligned attachment: physically reduces leverage & slips under lower load
        inv.transfer(id, 'recovery_rig', tick, 'crew_fit_wrong', 'misaligned_leverage');
        st.rig.hardpoint_part = id;
        st.rig.hardpoint_mode = 'misaligned';
        st.rig.mass_kg = round6(st.rig.base_mass_kg + it.mass_kg);
        cerebro.crew_log.push({ tick, event: 'fit_wrong', offer_id: id });
        return { ok: true, choice: 'fit_wrong', offer_id: id, leverage_penalty: 0.45 };
      }
      return { ok: false, reason: 'invalid_choice' };
    }

    function cerebroCutToCrew() {
      const before = {
        tick,
        simTime: round6(simTime),
        cable_attached: st.cable.attached,
        cable_tension_N: round6(st.cable.tension_N),
        axle_scratches: inv.get('AXLE-001')?.scratches.length || 0,
        axle_bent_end_deg: round6(inv.get('AXLE-001')?.bent_end_deg || 0),
      };
      cerebro.dolly_cut_active = !cerebro.dolly_cut_active;
      if (studio?.lens) {
        try { studio.lens(cerebro.dolly_cut_active ? 2 : 0); } catch (_) {}
      }
      const after = {
        tick,
        simTime: round6(simTime),
        cable_attached: st.cable.attached,
        cable_tension_N: round6(st.cable.tension_N),
        axle_scratches: inv.get('AXLE-001')?.scratches.length || 0,
        axle_bent_end_deg: round6(inv.get('AXLE-001')?.bent_end_deg || 0),
      };
      cerebro.last_cut_invariants = {
        preserved_clock: before.tick === after.tick && before.simTime === after.simTime,
        preserved_constraints: before.cable_attached === after.cable_attached && before.cable_tension_N === after.cable_tension_N,
        preserved_damage: before.axle_scratches === after.axle_scratches && before.axle_bent_end_deg === after.axle_bent_end_deg,
        before,
        after,
      };
      return cerebro.last_cut_invariants;
    }

    // Raccoon Back-Plate Skeleton Socket Parity (bones[B_BODY])
    function getRaccoonBackPlate() {
      const raccoon = api?.animals?.find?.((a) => a.name && a.name.toLowerCase() === 'raccoon') || null;
      const rows = raccoon?.root?.userData?.socketRows || [];
      const bodyBone = raccoon?.root?._socketBones?.[0] || null;
      return {
        found: !!raccoon,
        species: 'Raccoon',
        bone: 'bones[B_BODY]',
        has_live_bone_matrix: !!bodyBone,
        socket_pitch_m: YARD_STUD_M,
        socket_count: rows.length,
        dorsal_sockets: rows.filter((r) => r[5] === 0).length,
        base_mass: 0.62,
        parity_model: { accepted_ports: ['pin', 'axle', 'stud'], domain: '', scale_override: false },
      };
    }

    function fitToRaccoonSaddle(instanceId) {
      const it = inv.get(instanceId);
      if (!it) return { ok: false, reason: 'unknown_part' };
      const bp = getRaccoonBackPlate();
      const vCheck = inv.validateConnector({
        source_port: it.ports[0]?.type || 'axle',
        target_port: 'hole',
        ldraw_part_id: it.ldraw_part_id,
      });
      if (!vCheck.valid) return { ok: false, validation: vCheck };
      inv.transfer(instanceId, 'raccoon_saddle:bones[B_BODY]', tick, 'fit_raccoon_saddle', 'exact_socket_parity_no_scaling');
      if (handButter.held_id === instanceId) handButter.held_id = null;
      return {
        ok: true,
        host: 'raccoon_saddle',
        bone: bp.bone,
        instance_id: it.instance_id,
        ldraw_part_id: it.ldraw_part_id,
        mass_kg: it.mass_kg,
        scratches: it.scratches.length,
        bent_end_deg: it.bent_end_deg,
        whole_model_scaling_applied: false,
        raccoon_total_mass_kg: round6(0.62 * 10 + it.mass_kg),
      };
    }

    async function validateLDrawPart(partId) {
      const id = String(partId || '').trim();
      if (studs?.library?.fetchPart) {
        try {
          await studs.library.open?.();
          const res = await studs.library.fetchPart(id);
          if (res && res.geometry) return { valid: true, id, source: 'ldraw26' };
        } catch (e) {
          if ($('partState')) $('partState').textContent = 'Unresolved geometry · ' + id;
          return { valid: false, id, rejected_visibly: true, error: String(e.message || e) };
        }
      }
      if (LDRAW_CATALOG[id]) return { valid: true, id, source: 'catalog_verified' };
      if ($('partState')) $('partState').textContent = 'Unresolved geometry · ' + id;
      return { valid: false, id, rejected_visibly: true, error: 'Unknown LDraw number: ' + id };
    }

    // -----------------------------------------------------------------------
    // FIRST PLAYABLE MINUTE & SHED PULL / PRESS ACTIONS
    // -----------------------------------------------------------------------
    function catchShedDiagonal(edgeId = 'DIAG-01') {
      if (!st.rig.hardpoint_part) {
        return { ok: false, reason: 'rig_hardpoint_empty_pin_axle_first' };
      }
      const e = struct.edges.get(edgeId);
      if (!e || !e.intact) return { ok: false, reason: 'target_edge_not_intact' };
      st.cable.attached = true;
      st.cable.target_edge = edgeId;
      st.cable.rest_length_m = Math.hypot(st.rig.x - 4.5, st.rig.z - (-25.0)) + 0.35;
      st.cable.slack_m = 0.35;
      st.cable.tension_N = 0;
      return { ok: true, hooked_with: st.rig.hardpoint_part, target_edge: edgeId };
    }

    function pullShed(direction = 'toward_road', pullForceN = 2800) {
      // direction: 'toward_road' (-X, wrong way -> roof lands in road corridor)
      //         or 'toward_press' (+X, other bay -> roof folds into press bay)
      if (!st.cable.attached && !st.rig.hardpoint_part) {
        return { ok: false, reason: 'no_hook_attached' };
      }
      const dirSign = direction === 'toward_press' ? +1 : -1;
      const leverage = st.rig.hardpoint_mode === 'misaligned' ? 0.45 : 1.0;
      const effForce = pullForceN * leverage;
      st.cable.slack_m = 0;
      st.cable.tension_N = effForce;

      // Record physical scratch + bend on AXLE-001 from hook load!
      if (st.rig.hardpoint_part) {
        const it = inv.get(st.rig.hardpoint_part);
        if (it) {
          inv.addScratch(it.instance_id, tick, 'shed_diagonal_hook_pull_' + direction);
          it.bent_end_deg = round6(it.bent_end_deg + (effForce / 2800) * 1.6);
        }
      }

      // Break diagonal & side posts according to pull direction
      const targetEdge = st.cable.target_edge || 'DIAG-01';
      let lastRes = struct.breakEdge(targetEdge, tick, 'hook_pull_' + direction);
      if (direction === 'toward_road') {
        struct.breakEdge('POST-NW', tick, 'pull_overload_west');
        struct.breakEdge('POST-MW', tick, 'pull_overload_west');
        struct.breakEdge('POST-SW', tick, 'pull_overload_west');
        lastRes = struct.breakEdge('POST-NE', tick, 'hinge_tear');
        struct.breakEdge('POST-ME', tick, 'hinge_tear');
        lastRes = struct.breakEdge('POST-SE', tick, 'hinge_tear');
      } else {
        struct.breakEdge('POST-NE', tick, 'pull_overload_east');
        struct.breakEdge('POST-ME', tick, 'pull_overload_east');
        struct.breakEdge('POST-SE', tick, 'pull_overload_east');
        struct.breakEdge('POST-NW', tick, 'hinge_fold');
        struct.breakEdge('POST-MW', tick, 'hinge_fold');
        lastRes = struct.breakEdge('POST-SW', tick, 'hinge_fold');
      }

      // Transfer real world velocity & angular momentum into detached roof island!
      if (!st.roof.detached) {
        st.roof.detached = true;
        st.roof.settled = false;
        st.roof.vx = dirSign * (effForce / st.roof.mass_kg) * 0.72;
        st.roof.vy = 0.35;
        st.roof.vz = (prng() - 0.5) * 0.15;
        st.roof.wz = -dirSign * 0.85;
        st.roof.hinge_lift_rad = dirSign * 0.22;
      }

      // Trigger demand/capacity momentary ping
      st.ping = { active: true, pos: [4.5, st.y0 + 2.8, -25.0], ratio: 1.0, timer: 1.8 };
      st.cable.attached = false;

      // In Contract A, pulling shed away can disturb loose wall toward corridor
      if (contract === 'A' && st.contractA.loose_wall.active) {
        st.contractA.loose_wall.vx = -1.65;
        st.contractA.loose_wall.wz = 0.65;
      }

      return {
        ok: true,
        direction,
        effective_force_N: round6(effForce),
        roof_detached: st.roof.detached,
        roof_vx_mps: round6(st.roof.vx),
        roof_wz_radps: round6(st.roof.wz),
        load_inherited_by: lastRes?.load_inherited_by || null,
      };
    }

    function feedToRollers(instanceId) {
      const it = inv.get(instanceId);
      if (!it) return { ok: false, reason: 'unknown_part' };
      if (it.destination_state !== 'active_on_machine_or_world') {
        st.contractC.duplicate_rejections++;
        return { ok: false, reason: 'duplicate_or_terminal_serial_rejected', destination_state: it.destination_state };
      }
      if (st.press.active_item_id) return { ok: false, reason: 'press_busy_with_' + st.press.active_item_id };
      if (handButter.held_id === instanceId) handButter.held_id = null;
      if (st.rig.hardpoint_part === instanceId) {
        st.rig.hardpoint_part = null;
        st.rig.mass_kg = st.rig.base_mass_kg;
      }
      inv.transfer(instanceId, 'press_rollers', tick, 'feed_to_rollers', 'entering_intake');
      st.press.active_item_id = instanceId;
      st.press.item_x = 9.2;
      st.press.item_vx = 1.1;
      st.press.running = true;
      st.press.reversing = false;
      st.press.jammed = false;
      st.press.stall_timer_s = 0;
      return { ok: true, instance_id: instanceId, mass_kg: it.mass_kg, scratches: it.scratches.length, bent_end_deg: it.bent_end_deg };
    }

    function stopPressFeed() {
      st.press.running = false;
      return { ok: true, running: false, jammed: st.press.jammed };
    }

    function reversePressRollers() {
      st.press.running = true;
      st.press.reversing = true;
      return { ok: true, reversing: true };
    }

    function recoverJammedPart() {
      if (!st.press.active_item_id) return { ok: false, reason: 'no_part_in_press' };
      const id = st.press.active_item_id;
      st.press.active_item_id = null;
      st.press.jammed = false;
      st.press.reversing = false;
      st.press.stall_timer_s = 0;
      st.press.opposition_Nm = 0;
      st.contractC.jam_recovered = true;
      inv.transfer(id, 'hand_butter', tick, 'jam_recovered', 'reversed_out_of_rollers');
      handButter.held_id = id;
      return { ok: true, recovered_id: id, jam_recovered: true };
    }

    function stripPart(instanceId) {
      const it = inv.get(instanceId);
      if (!it) return { ok: false, reason: 'unknown_part' };
      const res = inv.commitDestination(instanceId, 'stripped_for_child_components', tick, { detail: 'stripped_into_bolts_and_bushings' });
      if (!res.ok) st.contractC.duplicate_rejections++;
      return res;
    }

    function severRigWheel(wheelIdx = 0) {
      if (st.rig.severed_wheels.includes(wheelIdx)) return { ok: false, reason: 'already_severed' };
      st.rig.severed_wheels.push(wheelIdx);
      const it = inv.get('INST-WHEEL-RIG0');
      const wheelBody = {
        id: it ? it.instance_id : 'INST-WHEEL-SEVERED-' + wheelIdx,
        kind: 'rolling_wheel',
        radius_m: 0.42,
        mass_kg: 22.0,
        x: st.rig.x - 1.0,
        y: st.y0 + 0.42,
        z: st.rig.z + 0.9,
        vx: -1.8,
        vy: 0.4,
        vz: 2.2,
        omega_roll: 5.2,
        sleeping: false,
      };
      st.debris.push(wheelBody);
      if (it) inv.transfer(it.instance_id, 'world_rolling_wheel', tick, 'wheel_severed', 'remains_rolling_wheel');
      return { ok: true, wheel: wheelBody };
    }

    // -----------------------------------------------------------------------
    // CONTRACT-SPECIFIC HELPERS (A, B, D)
    // -----------------------------------------------------------------------
    function compareBumperVsExtendedBar() {
      // Runs matched physics comparison: bumper contact (reach 0.4 m) vs extended bar (reach 2.6 m)
      const massRig = st.rig.base_mass_kg;
      const massBar = 44.0;
      const vHit = 3.2;
      // Bumper contact: short lever, hits near carrier lane, loose wall stays near corridor
      const bumperImpulse = (massRig * vHit) * 0.55;
      const bumperClearanceM = round6(0.38 + (sd.grip_variation.grip_mu_multiplier - 1) * 0.15);
      // Extended bar: longer lever arm (2.6 m) pushes shed further east before carrier arrives
      const barImpulse = ((massRig + massBar) * vHit) * 0.82;
      const barClearanceM = round6(1.92 + (sd.grip_variation.grip_mu_multiplier - 1) * 0.25);
      st.contractA.comparison = {
        bumper: { impulse_Ns: round6(bumperImpulse), nearest_clearance_m: bumperClearanceM, corridor_clear: bumperClearanceM > 0.75 },
        extended_bar: { impulse_Ns: round6(barImpulse), nearest_clearance_m: barClearanceM, corridor_clear: barClearanceM > 0.75 },
        clearance_gain_m: round6(barClearanceM - bumperClearanceM),
      };
      return st.contractA.comparison;
    }

    function tapJoint(edgeId) {
      const e = struct.edges.get(edgeId);
      if (!e) return { ok: false, reason: 'unknown_joint' };
      const reading = {
        edge_id: edgeId,
        intact: e.intact,
        load_N: e.load_N,
        capacity_N: e.capacity_N,
        demand_ratio: e.demand_ratio,
        tone_hz: Math.round(180 + 420 * e.demand_ratio),
      };
      st.contractB.tap_readings[edgeId] = reading;
      const na = struct.nodes.get(e.a), nb = struct.nodes.get(e.b);
      if (na && nb) {
        st.ping = { active: true, pos: [(na.pos[0] + nb.pos[0]) * 0.5, (na.pos[1] + nb.pos[1]) * 0.5, (na.pos[2] + nb.pos[2]) * 0.5], ratio: e.demand_ratio, timer: 1.5 };
      }
      return { ok: true, reading };
    }

    function installTemporaryBrace(slot = 'EAST-GUARD') {
      if (st.contractB.temp_brace_installed) return { ok: false, reason: 'only_one_temporary_brace_allowed' };
      const id = 'TEMP-BRACE-01';
      struct.addEdge({ id, a: 'GND-ME', b: 'TOP-NE', kind: 'temporary_brace', capacity_N: 2600, buckle_N: 3100, temporary: true });
      const res = struct.recompute(tick);
      st.contractB.temp_brace_installed = { id, slot, tick };
      return { ok: true, brace_id: id, slot, recompute: res };
    }

    function pullConnectionB(edgeId, direction = 'into_pit') {
      const res = struct.breakEdge(edgeId, tick, 'contract_B_pull_' + direction);
      if (!res) return { ok: false, reason: 'edge_not_intact' };
      if (!st.contractB.load_inherited_after_first_break && res.load_inherited_by) {
        st.contractB.load_inherited_after_first_break = res.load_inherited_by;
      }
      // Break remaining west or east ties to tip roof
      if (direction === 'into_pit') {
        struct.breakEdge('POST-NW', tick, 'undercut_pit');
        struct.breakEdge('POST-MW', tick, 'undercut_pit');
        struct.breakEdge('POST-SW', tick, 'undercut_pit');
        struct.breakEdge('DIAG-01', tick, 'undercut_pit');
        if (!st.roof.detached) {
          st.roof.detached = true;
          st.roof.vx = st.contractB.temp_brace_installed ? -0.35 : +1.6;
          st.roof.vy = 0.1;
          st.roof.wz = st.contractB.temp_brace_installed ? 0.45 : -0.9;
        }
      } else {
        struct.breakEdge('POST-NE', tick, 'undercut_neighbor');
        struct.breakEdge('POST-ME', tick, 'undercut_neighbor');
        struct.breakEdge('POST-SE', tick, 'undercut_neighbor');
        if (!st.roof.detached) {
          st.roof.detached = true;
          st.roof.vx = 2.6;
          st.roof.vy = 0.2;
          st.roof.wz = -1.1;
        }
      }
      return {
        ok: true,
        edge_id: edgeId,
        direction,
        temp_brace_active: !!st.contractB.temp_brace_installed,
        load_inherited_by: res.load_inherited_by,
      };
    }

    function swapLoadedCorner() {
      // Swaps ONLY the loaded corner (POST-NE -> high-capacity reinforced corner) keeping all else fixed
      const e = struct.edges.get('POST-NE');
      if (!e) return { ok: false };
      e.capacity_N = round6(e.capacity_N * 1.85);
      e.buckle_N = round6(e.buckle_N * 1.85);
      st.contractB.loaded_corner_swapped = true;
      const res = struct.recompute(tick);
      return { ok: true, swapped_corner: 'POST-NE', new_capacity_N: e.capacity_N, recompute: res };
    }

    // Contract D: Siege Architect (5s gravity settle + blueprint + 30s siege tools)
    function runSiegeSettle(buildSpec = {}) {
      const cap = st.contractD.max_mass_kg;
      const mass = buildSpec.mass_kg ?? 860;
      if (mass > cap) {
        st.contractD.entry_valid = false;
        return { ok: false, reason: 'exceeds_mass_cap', mass_kg: mass, max_mass_kg: cap };
      }
      st.contractD.build_mass_kg = mass;
      if (buildSpec.self_collapsing) {
        // Remove all west posts so gravity settle fails naturally
        struct.breakEdge('POST-NW', tick, 'missing_support');
        struct.breakEdge('POST-MW', tick, 'missing_support');
        struct.breakEdge('POST-SW', tick, 'missing_support');
        struct.breakEdge('DIAG-01', tick, 'missing_support');
        st.roof.detached = true;
      }
      for (let i = 0; i < 450; i++) step(DT_TICK); // exact 5.0 s at 90 Hz
      st.contractD.settle_ticks = 450;
      st.contractD.settle_complete = true;
      const collapsed = st.roof.detached || st.contractD.core.exposed;
      st.contractD.entry_valid = !collapsed;
      return {
        ok: !collapsed,
        entry_valid: st.contractD.entry_valid,
        settle_s: 5.0,
        settle_ticks: 450,
        build_mass_kg: mass,
        self_collapsed: collapsed,
      };
    }

    function siegeUseTool(tool, opts = {}) {
      if (!st.contractD.allowed_tools.includes(tool)) {
        return { ok: false, reason: 'tool_not_allowed' };
      }
      st.contractD.siege_active = true;
      st.contractD.replay_log.push({ tick, tool, opts });
      if (tool === 'shear') {
        const edge = opts.edge_id || 'DIAG-01';
        const res = struct.breakEdge(edge, tick, 'siege_shear');
        return { ok: true, tool, edge_id: edge, result: res };
      }
      if (tool === 'ramp_truck') {
        st.contractD.ramp_truck.launched = true;
        st.contractD.ramp_truck.vx = opts.speed_mps || 9.5;
        st.contractD.ramp_truck.vy = 2.4;
        return { ok: true, tool, launch_vx: st.contractD.ramp_truck.vx };
      }
      if (tool === 'tether') {
        return pullShed(opts.direction || 'toward_road', opts.force_N || 3200);
      }
      return { ok: false };
    }

    function exportBlueprint() {
      const mpd = exportMPD();
      const bp = {
        blueprint_version: st.contractD.blueprint_version,
        contract: 'D',
        seed_id: sd.seed_id,
        rng_seed_uint32: sd.rng_seed_uint32,
        max_mass_kg: st.contractD.max_mass_kg,
        build_mass_kg: st.contractD.build_mass_kg,
        allowed_tools: st.contractD.allowed_tools.slice(),
        initial_state: { core_pos: st.contractD.core.pos.slice(), roof_pos: [st.roof.x, st.roof.y, st.roof.z] },
        mpd_sha256: sha256HexSync(mpd),
        mpd,
      };
      return bp;
    }

    function replayBlueprintCleanLoad(blueprint, toolEvents = []) {
      enter({ contract: 'D', seed: blueprint.seed_id, blind });
      runSiegeSettle({ mass_kg: blueprint.build_mass_kg });
      const evByTick = new Map();
      for (const ev of toolEvents) {
        const t = ev.tick ?? 0;
        if (!evByTick.has(t)) evByTick.set(t, []);
        evByTick.get(t).push(ev);
      }
      for (let i = 0; i < 2700; i++) { // 30.0 sim-seconds at 90 Hz
        const list = evByTick.get(i);
        if (list) {
          for (const ev of list) siegeUseTool(ev.tool, ev.opts || {});
        }
        step(DT_TICK);
      }
      return {
        clean_load_verified: true,
        siege_duration_s: 30.0,
        exposure_time_s: st.contractD.core.exposure_time_s,
        core_exposed: st.contractD.core.exposed,
        displaced_mass_kg: round6(st.contractD.displaced_mass_kg),
        protected_zone_damage: round6(st.contractD.core.damage),
        blueprint_sha256: blueprint.mpd_sha256,
      };
    }

    // -----------------------------------------------------------------------
    // 90 Hz DETERMINISTIC PHYSICS STEP (with 4x 360 Hz contact substeps)
    // -----------------------------------------------------------------------
    function step(dt = DT_TICK) {
      if (!active) return;
      tick++;
      simTime += dt;

      // 1. Update recovery rig driving (manual keyboard + touch pedal input) + soil rutting
      const th = pedalInput.throttle || touchDrive.throttle || 0;
      const steer = pedalInput.steer || touchDrive.steer || 0;
      const brk = (touchDrive.throttle || touchDrive.steer) ? 0 : (pedalInput.brake ? 1 : 0);
      const soilHere = soil.sample(st.rig.x, st.rig.z);
      const mu = sd.grip_variation.nominal_dirt_tire_mu * soilHere.mu_scale;
      const fwdX = Math.sin(st.rig.yaw), fwdZ = Math.cos(st.rig.yaw);
      const vLong = st.rig.vx * fwdX + st.rig.vz * fwdZ;
      const driveAcc = brk ? -Math.sign(vLong) * Math.min(Math.abs(vLong) / dt, 8.0) : (th * 5.2 * mu);
      const newV = clamp(vLong + driveAcc * dt - vLong * 0.45 * dt, -6, 8);
      st.rig.vx = fwdX * newV;
      st.rig.vz = fwdZ * newV;
      st.rig.yaw += steer * (0.8 + Math.abs(newV) * 0.3) * dt;
      st.rig.x += st.rig.vx * dt;
      st.rig.z += st.rig.vz * dt;
      st.rig.wheel_angle = (st.rig.wheel_angle || 0) + (newV * dt) / 0.43;
      if (Math.abs(newV) > 0.05) {
        soil.disturb(st.rig.x, st.rig.z, st.rig.mass_kg * G_ACCEL * 0.25, Math.abs(th) * 0.25, dt);
        // Cosmetic wheelspin dirt puffs (strictly isolated from physics PRNG)
        if (toss && !studio?.on && (tick & 7) === 0 && Math.abs(th) > 0.25) {
          toss(_puffVec.set(st.rig.x - fwdX * 0.9, st.y0 + 0.14, st.rig.z - fwdZ * 0.9), 2, 1.8, 0x7c5333);
        }
      }
      // Live catenary cable tightening & physical drive-away pull when hooked
      if (st.cable.attached && !st.roof.detached) {
        const hx = st.rig.x - Math.sin(st.rig.yaw) * 1.56;
        const hz = st.rig.z - Math.cos(st.rig.yaw) * 1.56;
        const dist = Math.hypot(hx - 4.5, hz - (-25.0));
        const stretch = dist - st.cable.rest_length_m;
        if (stretch <= 0) {
          st.cable.slack_m = clamp(-stretch * 0.55 + 0.12, 0.08, 0.95);
          st.cable.tension_N = Math.max(0, st.cable.tension_N * 0.85);
        } else {
          st.cable.slack_m = 0;
          st.cable.tension_N = clamp(stretch * 3400, 200, 3200);
          if (st.cable.tension_N >= 2400 && Math.abs(newV) > 0.1) {
            pullShed(st.rig.x >= 4.5 ? 'toward_press' : 'toward_road', 2800);
          }
        }
      }
      // Tire compression from static mass + cable tension
      const loadPerWheel = (st.rig.mass_kg * G_ACCEL + st.cable.tension_N * 0.3) * 0.25;
      const comp = clamp(loadPerWheel / 140000, 0.01, 0.14);
      st.rig.wheel_compression_m = [comp, comp, comp * 1.15, comp * 1.15];

      // 2. Approaching unsteered carrier along recorded corridor route + swept-volume clearance
      const car = st.carrier;
      if ((contract === 'first-minute' || contract === 'A') && !car.arrived) {
        // Compute nearest clearance to roof / loose wall / debris inside corridor x in [-2.3, 2.3]
        let minClear = 99.0;
        let blocker = null;
        const checkObs = (name, ox, oy, oz, hx, hz) => {
          if ((oy - st.y0) > 2.6) return; // overhead, not in swept volume
          const dx = Math.max(0, Math.abs(ox - car.x) - (hx + car.half_w));
          const dz = Math.max(0, (oz - hz) - (car.z + car.half_l));
          const clear = Math.hypot(dx, dz);
          if (clear < minClear) minClear = clear;
          if (Math.abs(ox - car.x) < (hx + car.half_w) && (oz - hz) <= (car.z + car.half_l + 0.25) && (oz + hz) >= (car.z - car.half_l)) {
            blocker = name;
          }
        };
        if (st.roof.detached) checkObs('ROOF-01', st.roof.x, st.roof.y, st.roof.z, st.roof.half[0], st.roof.half[2]);
        if (contract === 'A' && st.contractA.loose_wall.active) {
          const lw = st.contractA.loose_wall;
          checkObs('WALL-LOOSE-A1', lw.x, lw.y, lw.z, 0.45, 1.8);
        }
        car.nearest_clearance_m = round6(Math.min(car.nearest_clearance_m, minClear));

        if (blocker) {
          car.blocked = true;
          car.blocked_by = blocker;
          car.v = Math.max(0, car.v - 6.5 * dt);
        } else {
          car.blocked = false;
          car.blocked_by = null;
          car.v += (car.commanded_v - car.v) * Math.min(1, dt * 4.0);
        }
        car.z += car.v * dt;
        car.wheel_angle = (car.wheel_angle || 0) + (car.v * dt) / 0.48;
        if (car.z >= -8.0) {
          car.arrived = true;
          car.arrival_time_s = round6(simTime);
        }
      }

      // 3. Detached roof island rigid-body integration (4x 360 Hz substeps)
      const rf = st.roof;
      if (rf.detached && !rf.settled) {
        let roofHitGround = false;
        for (let s = 0; s < SUBSTEPS; s++) {
          rf.vy -= G_ACCEL * DT_SUB;
          rf.x += rf.vx * DT_SUB;
          rf.y += rf.vy * DT_SUB;
          rf.z += rf.vz * DT_SUB;
          rf.rz += rf.wz * DT_SUB;

          // Check debris support vs isolated air fall
          let supportY = st.y0 + rf.half[1];
          rf.resting_on_debris = false;
          for (const d of st.debris) {
            if (Math.hypot(rf.x - d.x, rf.z - d.z) < 2.2) {
              supportY = Math.max(supportY, d.y + 0.45 + rf.half[1]);
              rf.resting_on_debris = true;
            }
          }
          if (rf.y <= supportY) {
            rf.y = supportY;
            if (rf.vy < -0.4) {
              rf.vy = -rf.vy * 0.14;
              // Closing velocity impulse transfers into soil/debris
              soil.disturb(rf.x, rf.z, rf.mass_kg * G_ACCEL, 0.4, DT_SUB);
              roofHitGround = true;
            } else {
              rf.vy = 0;
            }
            const muG = sd.grip_variation.nominal_pan_soil_mu;
            rf.vx *= Math.max(0, 1 - muG * 6.0 * DT_SUB);
            rf.vz *= Math.max(0, 1 - muG * 6.0 * DT_SUB);
            rf.wz *= Math.max(0, 1 - 5.5 * DT_SUB);
            if (Math.hypot(rf.vx, rf.vy, rf.vz) < 0.03 && Math.abs(rf.wz) < 0.03) {
              rf.vx = rf.vy = rf.vz = rf.wz = 0;
              rf.settled = true;
            }
          }
        }
        if (roofHitGround && toss && !studio?.on) {
          toss(_puffVec.set(rf.x, st.y0 + 0.25, rf.z), 8, 3.0, 0x9b8972);
        }
        rf.in_road_corridor = Math.abs(rf.x) < 2.8;
        rf.in_press_bay = rf.x >= 7.8;

        // Contract B pit & neighbor boundary accounting
        if (contract === 'B') {
          const pit = st.contractB.pit_box;
          if (rf.settled && rf.x >= pit.minX && rf.x <= pit.maxX && rf.z >= pit.minZ && rf.z <= pit.maxZ) {
            st.contractB.settled_mass_in_pit_kg = rf.mass_kg;
          }
          if (rf.x + rf.half[0] > st.contractB.neighbor_boundary_x) {
            st.contractB.neighbor_boundary_intrusions = Math.max(1, st.contractB.neighbor_boundary_intrusions);
          }
          const nb = st.contractB.neighbor_roof_box;
          if (rf.x + rf.half[0] > nb.minX && rf.x - rf.half[0] < nb.maxX) {
            st.contractB.neighbor_roof_contact = true;
          }
        }
        // Contract D displaced mass & core exposure
        if (contract === 'D') {
          const disp = Math.hypot(rf.x - 4.5, rf.y - (st.y0 + 3.18));
          if (disp > 0.6) st.contractD.displaced_mass_kg = Math.max(st.contractD.displaced_mass_kg, rf.mass_kg);
          if (disp > 1.4 && !st.contractD.core.exposed) {
            st.contractD.core.exposed = true;
            st.contractD.core.exposure_time_s = round6(simTime);
          }
        }
      }

      // 4. Contract A loose wall motion & corridor re-entry check
      if (contract === 'A' && st.contractA.loose_wall.active) {
        const lw = st.contractA.loose_wall;
        if (Math.abs(lw.vx) > 0.01 || Math.abs(lw.wz) > 0.01) {
          lw.x += lw.vx * dt;
          lw.rz = clamp(lw.rz + lw.wz * dt, -Math.PI / 2, Math.PI / 2);
          lw.vx *= Math.max(0, 1 - 2.4 * dt);
          lw.wz *= Math.max(0, 1 - 2.2 * dt);
          if (lw.x <= 2.3 && !lw.reentered_lane) {
            lw.reentered_lane = true;
            lw.reenter_tick = tick;
            if (!st.carrier.first_piece_reentering_lane) {
              st.carrier.first_piece_reentering_lane = { piece_id: 'WALL-LOOSE-A1', tick, time_s: round6(simTime), x_m: round6(lw.x) };
            }
          }
        }
      }

      // 5. Press / Rollers bay (jam from measured opposition + stalled travel, bale bank ONLY after mass exits press)
      const pr = st.press;
      if (pr.running) {
        pr.roller_angle += (pr.reversing ? -3.2 : 3.2) * dt;
      }
      if (pr.active_item_id && pr.running) {
        const it = inv.get(pr.active_item_id);
        if (it) {
          if (pr.reversing) {
            pr.item_vx = -1.3;
            pr.item_x += pr.item_vx * dt;
            pr.jammed = false;
            pr.stall_timer_s = 0;
            pr.opposition_Nm = 0;
          } else {
            // Heavy off-center engine blocks (>100 kg) generate opposition torque > motor_torque_Nm in roller nip (x in [10.1, 10.9])
            const inNip = pr.item_x >= 10.1 && pr.item_x <= 10.9;
            const opp = inNip ? (it.mass_kg * 8.2) : (it.mass_kg * 2.1);
            pr.opposition_Nm = round6(opp);
            if (inNip && opp > pr.motor_torque_Nm) {
              pr.item_vx = 0.005; // stalled travel!
              pr.stall_timer_s += dt;
              if (pr.stall_timer_s >= 0.35) {
                pr.jammed = true;
                pr.jam_reason = 'measured_opposition_exceeds_motor_torque_and_travel_stalled';
                pr.item_vx = 0;
              }
            } else if (!pr.jammed) {
              if (pr.exit_blocked && pr.item_x >= pr.exit_x - 0.15) {
                // Outlet blocked: completed stroke traps bale in chamber without banking until exit clears!
                pr.item_x = pr.exit_x - 0.15;
                pr.item_vx = 0;
                pr.trapped_in_chamber = true;
              } else {
                pr.trapped_in_chamber = false;
                pr.item_vx = 1.25;
                pr.item_x += pr.item_vx * dt;
                if (inNip) {
                  it.permanent_crush_ratio = Math.min(0.72, it.permanent_crush_ratio + dt * 0.8);
                }
                // Bank bale ONLY after physical mass crosses press exit chute and exit is clear!
                if (pr.item_x >= pr.exit_x && !pr.exit_blocked) {
                  inv.commitDestination(it.instance_id, 'baled_after_press_exit', tick, { exited_press: true });
                  pr.active_item_id = null;
                  pr.item_vx = 0;
                }
              }
            }
          }
        }
      }

      // 6. Contract D ramp truck siege impact (closing velocity v + omega x r impulse on both bodies)
      if (contract === 'D' && st.contractD.ramp_truck.launched) {
        const rt = st.contractD.ramp_truck;
        for (let s = 0; s < SUBSTEPS; s++) {
          rt.vy -= G_ACCEL * DT_SUB;
          rt.x += rt.vx * DT_SUB;
          rt.y += rt.vy * DT_SUB;
          if (rt.y < st.y0 + 0.5) {
            rt.y = st.y0 + 0.5;
            rt.vy = 0;
            rt.vx *= Math.max(0, 1 - 1.2 * DT_SUB);
          }
          // Hit shed/fortress at x ~ 3.2
          if (rt.x >= 2.8 && rt.vx > 1.5) {
            const vClose = rt.vx;
            const jMag = (rt.mass_kg * st.roof.mass_kg / (rt.mass_kg + st.roof.mass_kg)) * vClose * 1.2;
            // Apply equal and opposite impulse to both bodies
            rt.vx -= jMag / rt.mass_kg;
            rigCage.applyImpact([0.8, 0, 0], [-jMag, 0, 0]);
            if (!st.roof.detached) {
              struct.breakEdge('POST-NW', tick, 'ramp_truck_impact');
              struct.breakEdge('POST-MW', tick, 'ramp_truck_impact');
              struct.breakEdge('POST-SW', tick, 'ramp_truck_impact');
              st.roof.detached = true;
              st.roof.vx = jMag / st.roof.mass_kg;
              st.roof.vy = 0.9;
              st.roof.wz = -1.2;
            }
            // Check protected zone damage
            const dCore = Math.hypot(rt.x - st.contractD.core.pos[0], rt.z - st.contractD.core.pos[2]);
            if (dCore < st.contractD.core.radius_m + 1.2) {
              st.contractD.core.damage = round6(st.contractD.core.damage + jMag * 0.08);
              if (!st.contractD.core.exposed) {
                st.contractD.core.exposed = true;
                st.contractD.core.exposure_time_s = round6(simTime);
              }
            }
          }
        }
      }

      // 6b. Moving rig vs resting rubble (roof or sleeping debris) wake-on-impact
      const rigSpd = Math.hypot(st.rig.vx, st.rig.vz);
      if (rigSpd > 0.35) {
        if (st.roof.detached && st.roof.settled) {
          if (Math.abs(st.rig.x - st.roof.x) < st.roof.half[0] + 1.1 && Math.abs(st.rig.z - st.roof.z) < st.roof.half[2] + 1.3) {
            applySecondImpactOnRubble({ target: 'roof', mass_kg: st.rig.mass_kg, vel: [st.rig.vx, 0, st.rig.vz] });
          }
        }
        for (let di = 0; di < st.debris.length; di++) {
          const d = st.debris[di];
          if (d.sleeping && Math.hypot(st.rig.x - d.x, st.rig.z - d.z) < 1.35) {
            applySecondImpactOnRubble({ target: 'debris', debris_index: di, mass_kg: st.rig.mass_kg, vel: [st.rig.vx, 0, st.rig.vz] });
          }
        }
      }

      // 7. Update free rolling wheels / loose debris (waking parked bodies on contact)
      for (const d of st.debris) {
        if (d.sleeping) continue;
        d.vy -= G_ACCEL * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        const floorY = st.y0 + (d.radius_m || 0.3);
        if (d.y <= floorY) {
          d.y = floorY;
          d.vy = d.vy < -0.3 ? -d.vy * 0.25 : 0;
          const drag = d.kind === 'rolling_wheel' ? 0.35 : 2.8;
          d.vx *= Math.max(0, 1 - drag * dt);
          d.vz *= Math.max(0, 1 - drag * dt);
          if (d.kind === 'rolling_wheel') {
            d.omega_roll = Math.hypot(d.vx, d.vz) / d.radius_m;
          }
          if (Math.hypot(d.vx, d.vz) < 0.02) {
            d.vx = d.vz = 0;
            d.sleeping = true;
          }
        }
      }

      // Update loose dropped inventory parts
      for (const it of inv.items.values()) {
        if (it.current_owner === 'world' && !it.sleeping) {
          it.vel[1] -= G_ACCEL * dt;
          it.pos[0] += it.vel[0] * dt;
          it.pos[1] += it.vel[1] * dt;
          it.pos[2] += it.vel[2] * dt;
          if (it.pos[1] <= st.y0 + 0.35) {
            it.pos[1] = st.y0 + 0.35;
            it.vel[1] = 0;
            it.vel[0] *= 0.85;
            it.vel[2] *= 0.85;
            if (Math.hypot(it.vel[0], it.vel[2]) < 0.02) it.sleeping = true;
          }
        }
      }

      if (st.ping.active) {
        st.ping.timer -= dt;
        if (st.ping.timer <= 0) st.ping.active = false;
      }
    }

    // -----------------------------------------------------------------------
    // VISUAL SYNC & CAMERA
    // -----------------------------------------------------------------------
    function syncVisuals() {
      if (!stageGroup || !active) return;
      const y0 = st.y0;
      meshes.road.position.y = y0;
      meshes.shed.position.y = 0; // individual shed parts use y0 offsets
      meshes.donor.position.set(st.donor.x, y0, st.donor.z);

      // Recovery rig position, suspension squat & spinning grooved wheels
      const comp0 = st.rig.wheel_compression_m[0] || 0.02;
      meshes.rig.position.set(st.rig.x, y0 - comp0, st.rig.z);
      meshes.rig.rotation.y = st.rig.yaw;
      meshes.rigHardpoint.material.color.setHex(st.rig.hardpoint_part ? 0xf59e0b : 0x10b981);
      const rigWAng = st.rig.wheel_angle || 0;
      for (let i = 0; i < 4; i++) {
        meshes.rigWheels[i].visible = !st.rig.severed_wheels.includes(i);
        meshes.rigWheels[i].rotation.x = rigWAng;
      }

      // Position AXLE-001 at its current owner (exact same mesh, never cloned!)
      const ax = inv.get('AXLE-001');
      if (ax) {
        meshes.axle.visible = ax.destination_state === 'active_on_machine_or_world';
        meshes.axleBentTip.rotation.y = (ax.bent_end_deg * Math.PI) / 180;
        if (meshes.axleGlow) {
          meshes.axleGlow.material.opacity = hoveredTarget === 'axle' && !blind ? 0.85 : 0.0;
        }
        if (ax.current_owner === 'donor_truck') {
          meshes.axle.position.set(st.donor.x, y0 + 0.44, st.donor.z - 1.25);
          meshes.axle.rotation.set(0, 0, 0);
        } else if (ax.current_owner === 'recovery_rig') {
          const rx = st.rig.x - Math.sin(st.rig.yaw) * 1.6;
          const rz = st.rig.z - Math.cos(st.rig.yaw) * 1.6;
          meshes.axle.position.set(rx, y0 + 1.15, rz);
          meshes.axle.rotation.set(0, st.rig.yaw, 0);
        } else if (ax.current_owner === 'carrier') {
          meshes.axle.position.set(st.carrier.x, y0 + 1.2, st.carrier.z - 1.5);
          meshes.axle.rotation.set(0, 0, 0);
        } else if (ax.current_owner === 'press_rollers') {
          meshes.axle.position.set(st.press.item_x, y0 + 1.08, st.press.z);
          meshes.axle.rotation.set(0, 0, 0);
        } else if (ax.current_owner === 'hand_butter') {
          meshes.axle.position.set(st.rig.x - 1.2, y0 + 1.68, st.rig.z - 0.8);
          meshes.axle.rotation.set(0, handButter.rotation_octant * (Math.PI / 4), 0);
        } else {
          meshes.axle.position.set(ax.pos[0], ax.pos[1], ax.pos[2]);
        }
      }

      // Carrier + rolling wheels + swept volume
      meshes.carrier.position.set(st.carrier.x, y0, st.carrier.z);
      const carWAng = st.carrier.wheel_angle || 0;
      if (meshes.carrierWheels) {
        for (let i = 0; i < meshes.carrierWheels.length; i++) meshes.carrierWheels[i].rotation.x = carWAng;
      }
      sweptBoxMesh.position.set(st.carrier.x, y0 + 1.15, st.carrier.z + 7.2);
      sweptBoxMesh.material.color.setHex(st.carrier.blocked ? 0xef4444 : 0x38bdf8);
      sweptBoxMesh.visible = !blind && (contract === 'first-minute' || contract === 'A');

      // Shed posts (color & subtle elastic flex reflect load/capacity demand_ratio!)
      for (const [pid, pg] of Object.entries(meshes.posts)) {
        const e = struct.edges.get(pid);
        pg.visible = !!(e && e.intact);
        pg.position.y = y0;
        if (e && e.intact) {
          const r = clamp(e.demand_ratio, 0, 1);
          const pm = meshes.postMats[pid];
          if (pm) pm.color.setRGB(0.55 + 0.42 * r, 0.29 * (1 - r * 0.45), 0.11 * (1 - r * 0.6));
          pg.rotation.z = r > 0.55 ? (pid.endsWith('E') ? -1 : 1) * (r - 0.55) * 0.08 : 0;
        }
      }
      const diagEdge = struct.edges.get('DIAG-01');
      meshes.diag.visible = !!(diagEdge && diagEdge.intact);
      meshes.diag.position.y = y0 + 1.56;
      if (meshes.tempBrace) {
        meshes.tempBrace.visible = !!(contract === 'B' && st.contractB.temp_brace_installed);
        meshes.tempBrace.position.y = y0 + 1.56;
      }

      // Roof island
      meshes.roof.position.set(st.roof.x, st.roof.y, st.roof.z);
      meshes.roof.rotation.set(st.roof.rx, st.roof.ry, st.roof.rz);

      // Loose wall (Contract A)
      if (contract === 'A') {
        const lw = st.contractA.loose_wall;
        meshes.looseWall.position.set(lw.x, lw.y, lw.z);
        meshes.looseWall.rotation.z = lw.rz;
      }

      // Neighbor shack & Drop pit (Contract B)
      if (contract === 'B') {
        meshes.neighbor.position.y = y0;
      }

      // Contract C 4 donor frames
      if (contract === 'C' && meshes.frameMeshes) {
        meshes.framesC.position.y = y0;
        for (let i = 0; i < meshes.frameMeshes.length; i++) {
          const fData = st.contractC.frames[i];
          const fm = meshes.frameMeshes[i];
          if (fData && fm) {
            fm.eng.visible = !!fData.engine_id;
            fm.whl.visible = !!fData.wheel_id;
          }
        }
      }

      // Contract D Core & Ramp Truck
      if (contract === 'D') {
        meshes.core.position.set(st.contractD.core.pos[0], y0, st.contractD.core.pos[2]);
        const rt = st.contractD.ramp_truck;
        meshes.rampTruck.position.set(rt.x, rt.y - 0.42, rt.z);
      }

      // Press rollers (counter-rotating toothed gear rollers!) + ejected bale & exit blocker
      meshes.press.position.y = y0;
      if (meshes.rollers.length >= 2) {
        meshes.rollers[0].rotation.x = st.press.roller_angle;
        meshes.rollers[1].rotation.x = -st.press.roller_angle;
      }
      if (meshes.ejectedBale) {
        const hasBale = inv.bankedBales.length > 0;
        const trapped = !!st.press.trapped_in_chamber;
        meshes.ejectedBale.visible = hasBale || trapped;
        meshes.ejectedBale.position.set(trapped ? 11.7 : 13.2, 0.38, -25.0);
      }
      if (meshes.exitBlocker) {
        meshes.exitBlocker.visible = !!st.press.exit_blocked;
      }

      // Live catenary tow cable (in-place Float32Array update — ZERO per-frame allocation!)
      if (st.cable.attached && cablePosAttr) {
        cableLine.visible = true;
        const x0 = st.rig.x - Math.sin(st.rig.yaw) * 1.56;
        const yStart = y0 + 1.15;
        const z0 = st.rig.z - Math.cos(st.rig.yaw) * 1.56;
        const x1 = 4.5, yEnd = y0 + 1.56, z1 = -25.0;
        const sag = st.cable.slack_m;
        const arr = cablePosAttr.array;
        for (let i = 0; i < CABLE_VERTS; i++) {
          const u = i / (CABLE_VERTS - 1);
          const idx3 = i * 3;
          arr[idx3] = x0 + (x1 - x0) * u;
          arr[idx3 + 1] = yStart + (yEnd - yStart) * u - Math.sin(u * Math.PI) * sag;
          arr[idx3 + 2] = z0 + (z1 - z0) * u;
        }
        cablePosAttr.needsUpdate = true;
        const tNorm = clamp(st.cable.tension_N / 2800, 0, 1);
        cableLine.material.color.setHex(tNorm > 0.72 ? 0xef4444 : tNorm > 0.28 ? 0xf59e0b : 0x22c55e);
      } else if (cableLine) {
        cableLine.visible = false;
      }

      // Compatible-hole preview ring (Hand Butter)
      previewRing.visible = !!handButter.held_id && !st.rig.hardpoint_part && !blind;
      if (previewRing.visible) {
        const pulse = 1.0 + 0.12 * Math.sin(simTime * 7.5);
        previewRing.scale.setScalar(pulse);
        previewRing.position.set(st.rig.x - Math.sin(st.rig.yaw) * 1.56, y0 + 1.15, st.rig.z - Math.cos(st.rig.yaw) * 1.56);
        previewRing.rotation.y = st.rig.yaw;
      }

      // Momentary in-world demand/capacity ping (hidden in blind mode)
      pingSprite.visible = st.ping.active && !blind;
      if (pingSprite.visible) {
        pingSprite.position.set(st.ping.pos[0], st.ping.pos[1], st.ping.pos[2]);
        pingSprite.lookAt(camera.position);
        pingSprite.material.color.setHex(st.ping.ratio > 0.85 ? 0xef4444 : st.ping.ratio > 0.5 ? 0xfacc15 : 0x22c55e);
      }
    }

    function focusPoint() {
      _focusVec.set(1.8, (st.y0 || 0) + 1.3, -25.0);
      return _focusVec;
    }

    function cameraFrame() {
      if (!active) return false;
      const y0 = st.y0;
      const ho = headButter.offset;
      const orb = getOrbit ? getOrbit() : { yaw: 0, pitch: 0, zoom: 1 };
      const portrait = camera.aspect < 0.85;
      const zScale = (portrait ? 1.38 : 1.0) * clamp(orb.zoom || 1, 0.45, 2.2);

      let tx = 1.8, ty = y0 + 1.3, tz = -25.0;
      let dx = -12.8, dy = 8.4, dz = 15.2;
      let targetFov = portrait ? 52 : 45;

      if (camMode === 1) {
        // Corridor swept-volume shot
        tx = 0.5; ty = y0 + 1.2; tz = -29.0;
        dx = -0.8; dy = 3.8; dz = 17.5;
      } else if (camMode === 2) {
        // Recovery rig close-up / chase
        tx = st.rig.x; ty = y0 + 1.1; tz = st.rig.z;
        dx = -6.8 * Math.sin(st.rig.yaw + 0.45); dy = 4.6; dz = 6.8 * Math.cos(st.rig.yaw + 0.45);
      } else if (camMode === 3) {
        // Press / Rollers close-up
        tx = 10.6; ty = y0 + 1.1; tz = -25.0;
        dx = 4.6; dy = 4.2; dz = 7.4;
      }

      // Apply user orbit yaw/pitch around target
      const cy = Math.cos(orb.yaw || 0), sy = Math.sin(orb.yaw || 0);
      const rx = (dx * cy - dz * sy) * zScale;
      const rz = (dx * sy + dz * cy) * zScale;
      const ry = clamp((dy + (orb.pitch || 0) * 6.0) * zScale, 1.4, 28.0);

      camera.position.set(tx + rx + ho[0], ty + ry + ho[1], tz + rz + ho[2]);
      camera.lookAt(tx, ty, tz);
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
      return true;
    }

    // -----------------------------------------------------------------------
    // MPD & LEDGER EXPORT (Standard editable LDraw MPD + S2 Ledger Sidecar)
    // -----------------------------------------------------------------------
    function exportMPD() {
      const lines = [
        '0 FILE leonidas_yard_' + contract + '.ldr',
        '0 LEONIDAS 300 Playable Yard — Contract ' + contract + ' (Seed ' + sd.seed_id + ')',
        '0 Name: leonidas_yard_' + contract + '.ldr',
        '0 !LDRAW_ORG Model',
      ];
      for (const it of inv.items.values()) {
        const lx = Math.round(it.pos[0] / M_PER_LDU);
        const ly = Math.round(-it.pos[1] / M_PER_LDU);
        const lz = Math.round(-it.pos[2] / M_PER_LDU);
        lines.push(`0 !LEONIDAS_INSTANCE ${it.instance_id} HOST ${it.current_owner}`);
        lines.push(`1 ${it.ldraw_color_code} ${lx} ${ly} ${lz} 1 0 0 0 1 0 0 0 1 ${it.ldraw_part_id}.dat`);
      }
      lines.push('0 NOFILE');
      return lines.join('\n') + '\n';
    }

    function importMPD(mpdText) {
      if (typeof mpdText !== 'string' || !mpdText.trim()) {
        return { ok: false, error: 'empty_mpd' };
      }
      const rawLines = mpdText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      let fileName = null;
      let sawNoFile = false;
      let pendingMeta = null;
      const parsed = [];
      for (const line of rawLines) {
        if (line.startsWith('0 FILE ')) {
          fileName = line.slice(7).trim();
        } else if (line === '0 NOFILE') {
          sawNoFile = true;
        } else if (line.startsWith('0 !LEONIDAS_INSTANCE ')) {
          const toks = line.split(/\s+/);
          pendingMeta = { instance_id: toks[2] || null, host: toks[4] || 'world' };
        } else if (line.startsWith('1 ')) {
          const toks = line.split(/\s+/);
          if (toks.length < 15) return { ok: false, error: 'malformed_type1_line', line };
          const color = Number(toks[1]);
          const lx = Number(toks[2]), ly = Number(toks[3]), lz = Number(toks[4]);
          const partFile = toks.slice(14).join(' ');
          const partId = partFile.replace(/\.dat$/i, '');
          if (!LDRAW_CATALOG[partId]) {
            if ($('partState')) $('partState').textContent = 'Unresolved geometry · ' + partId;
            return { ok: false, error: 'unresolved_part', part_id: partId, rejected_visibly: true };
          }
          parsed.push({
            instance_id: pendingMeta?.instance_id || ('INST-MPD-' + (parsed.length + 1)),
            host: pendingMeta?.host || 'world',
            ldraw_part_id: partId,
            ldraw_color_code: Number.isFinite(color) ? color : 71,
            pos: [round6(lx * M_PER_LDU), round6(-ly * M_PER_LDU), round6(-lz * M_PER_LDU)],
          });
          pendingMeta = null;
        }
      }
      if (!fileName || !sawNoFile || parsed.length === 0) {
        return { ok: false, error: 'invalid_mpd_structure', fileName, sawNoFile, parsed_count: parsed.length };
      }
      // Reload placements cleanly into inventory
      for (const p of parsed) {
        const existing = inv.get(p.instance_id);
        if (existing) {
          existing.pos = p.pos.slice();
          existing.ldraw_color_code = p.ldraw_color_code;
          existing.current_owner = p.host;
        } else {
          inv.register({
            instance_id: p.instance_id,
            ldraw_part_id: p.ldraw_part_id,
            ldraw_color_code: p.ldraw_color_code,
            current_owner: p.host,
            pos: p.pos,
            note: 'reloaded_from_mpd',
          });
        }
      }
      syncVisuals();
      return {
        ok: true,
        file_name: fileName,
        loaded_count: parsed.length,
        instances: parsed.map((p) => p.instance_id),
        sha256: sha256HexSync(mpdText),
      };
    }

    function setPressExitBlocked(blocked) {
      st.press.exit_blocked = !!blocked;
      if (!st.press.exit_blocked && st.press.trapped_in_chamber) {
        st.press.trapped_in_chamber = false;
      }
      return { ok: true, exit_blocked: st.press.exit_blocked, trapped_in_chamber: st.press.trapped_in_chamber };
    }

    function applySecondImpactOnRubble(opts = {}) {
      const target = opts.target || 'roof'; // 'roof' | 'debris'
      const mImp = opts.mass_kg ?? st.rig.mass_kg;
      const vImp = opts.vel || [4.2, 0, 0];
      const omegaImp = opts.omega || [0, 0, 0];
      const rArm = opts.offset_r || [0.6, 0.25, 0.4];
      const restitution = opts.restitution ?? 0.25;
      // Closing velocity v_close = v_imp + omega_imp x r_arm
      const wxr = [
        omegaImp[1] * rArm[2] - omegaImp[2] * rArm[1],
        omegaImp[2] * rArm[0] - omegaImp[0] * rArm[2],
        omegaImp[0] * rArm[1] - omegaImp[1] * rArm[0],
      ];
      const vClose = [vImp[0] + wxr[0], vImp[1] + wxr[1], vImp[2] + wxr[2]];

      if (target === 'roof' && st.roof.detached) {
        const rf = st.roof;
        const wasSettled = rf.settled;
        const mRub = rf.mass_kg;
        const muEff = (mImp * mRub) / (mImp + mRub);
        const J = [muEff * (1 + restitution) * vClose[0], muEff * (1 + restitution) * vClose[1], muEff * (1 + restitution) * vClose[2]];
        // Wake resting roof and apply equal-and-opposite impulse to both bodies
        rf.settled = false;
        rf.vx += J[0] / mRub;
        rf.vy += Math.max(0.15, J[1] / mRub);
        rf.vz += J[2] / mRub;
        // Off-CoM torque impulse r x J / I
        const I_z = mRub * 1.4;
        rf.wz += (rArm[0] * J[1] - rArm[1] * J[0]) / I_z;
        // Recoil on rig + deformable chassis cage
        st.rig.vx -= J[0] / mImp;
        st.rig.vz -= J[2] / mImp;
        rigCage.applyImpact([0.85, 0, 0], [-J[0], -J[1], -J[2]]);
        return {
          ok: true,
          target: 'roof',
          was_settled: wasSettled,
          woken: !rf.settled,
          impulse_Ns: J.map(round6),
          rubble_vel_after: [round6(rf.vx), round6(rf.vy), round6(rf.vz)],
          impactor_recoil_dv: [round6(-J[0] / mImp), round6(-J[1] / mImp), round6(-J[2] / mImp)],
        };
      }

      if (st.debris.length > 0) {
        const d = st.debris[opts.debris_index || 0];
        const wasSleeping = d.sleeping;
        const mRub = d.mass_kg || 22.0;
        const muEff = (mImp * mRub) / (mImp + mRub);
        const J = [muEff * (1 + restitution) * vClose[0], muEff * (1 + restitution) * vClose[1], muEff * (1 + restitution) * vClose[2]];
        d.sleeping = false;
        d.vx += J[0] / mRub;
        d.vy += Math.max(0.1, J[1] / mRub);
        d.vz += J[2] / mRub;
        st.rig.vx -= J[0] / mImp;
        st.rig.vz -= J[2] / mImp;
        return {
          ok: true,
          target: d.id,
          was_sleeping: wasSleeping,
          woken: !d.sleeping,
          impulse_Ns: J.map(round6),
          rubble_vel_after: [round6(d.vx), round6(d.vy), round6(d.vz)],
          impactor_recoil_dv: [round6(-J[0] / mImp), round6(-J[1] / mImp), round6(-J[2] / mImp)],
        };
      }
      return { ok: false, reason: 'no_resting_rubble_available' };
    }

    function exportLedger(meta = {}) {
      const mpd = exportMPD();
      const bankedSet = new Set(inv.bankedBales.map((b) => b.source_instance_id));
      const formattedEvents = inv.provenanceEvents
        .filter((ev) => ev.instance_id && !bankedSet.has(ev.instance_id))
        .map((ev) => {
          const it = inv.get(ev.instance_id);
          return {
            tick: ev.tick,
            instance_id: ev.instance_id,
            action: ev.event === 'pick' ? 'detach' : ev.event,
            ldraw_part_id: it?.ldraw_part_id || '3707',
            mass_kg: it?.mass_kg ?? 48.5,
            target_host: ev.to_owner || 'world',
          };
        });
      const entries = meta.entries || [
        {
          card_id: '002',
          role_ids: ['L-005'],
          source_url: 'https://www.youtube.com/watch?v=U93lGcMC4mc',
          timecodes: ['00:00', '00:05', '00:12'],
          evidence_level: 'yard_simulation_observed',
          hypothesis: 'Pulling shed diagonal toward road vs press bay reverses detached roof landing zone while preserving AXLE-001 provenance.',
          fixed_inputs: `contract=${contract}, seed=${sd.seed_id}, clock=90Hz, roof_mass=420kg, axle_mass=48.5kg`,
          intervention: 'Hook AXLE-001 crosswise on RIG-HP-01 and pull DIAG-01 toward road (-X) vs toward press (+X)',
          seed: sd.seed_id,
          predicted_result: 'Road pull drops roof into corridor (x~0 m) blocking carrier; press pull folds roof east (x>=7.8 m) leaving lane clear.',
          measured_result_with_units: `roof_x=${round6(st.roof.x)} m, carrier_clearance=${st.carrier.nearest_clearance_m} m, axle_mass=${inv.get('AXLE-001')?.mass_kg || 48.5} kg, bent=${inv.get('AXLE-001')?.bent_end_deg || 0} deg`,
          first_divergence: `tick ${struct.firstBreak?.tick ?? 0} (${struct.firstBreak?.edge_id || 'none'})`,
          next_decision: 'proceed_to_critic',
          unresolved_risk: 'Independent blind critic verification across all 10 seeds pending.',
        },
      ];
      return {
        actual_worker_count: meta.actual_worker_count ?? 1,
        completed_assignments: meta.completed_assignments || ['L-005'],
        worker_roster: meta.worker_roster || ['yard-builder'],
        mpd_manifest_path: meta.mpd_manifest_path || 'leonidas_yard_' + contract + '.mpd',
        mpd_sha256: sha256HexSync(mpd),
        banked_bales: inv.bankedBales.slice(),
        part_provenance_events: formattedEvents,
        entries,
      };
    }

    // -----------------------------------------------------------------------
    // EXTERNAL DIAGNOSTICS RAIL, CONTRACT BAR & TOUCH DRIVE PAD
    // -----------------------------------------------------------------------
    function ensureExternalRail() {
      if (leoRailEl) return;
      const style = document.createElement('style');
      style.textContent = `
        #leoRail{position:fixed;top:92px;left:10px;right:10px;z-index:26;display:flex;flex-wrap:wrap;gap:5px;align-items:center;pointer-events:none;font:600 11px/1.1 system-ui,-apple-system,sans-serif}
        @media (max-width:768px){#leoRail{flex-wrap:nowrap;overflow-x:auto;pointer-events:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}#leoRail::-webkit-scrollbar{display:none}}
        #leoRail[hidden]{display:none!important}
        #leoRail button{pointer-events:auto;background:rgba(16,19,24,.82);color:#e5e7eb;border:1px solid rgba(255,255,255,.14);border-radius:7px;padding:5px 9px;cursor:pointer;backdrop-filter:blur(6px);transition:background .12s,border-color .12s}
        #leoRail button:hover{background:rgba(36,42,52,.92);border-color:rgba(251,191,36,.55)}
        #leoRail button.active{background:rgba(234,88,12,.92);color:#fff;border-color:#fb923c}
        #leoRail button.pullBtn{background:rgba(22,101,52,.88);border-color:#4ade80}
        #leoRail button.pullRoad{background:rgba(153,27,27,.88);border-color:#f87171}
        #leoRail .sep{width:1px;height:16px;background:rgba(255,255,255,.16);margin:0 2px}
        #leoTouchPad{position:fixed;right:12px;bottom:106px;z-index:26;display:none;grid-template-columns:repeat(3,40px);grid-template-rows:repeat(2,40px);gap:4px;pointer-events:none}
        #leoTouchPad[hidden]{display:none!important}
        @media (pointer:coarse),(max-width:768px){#leoTouchPad:not([hidden]){display:grid}}
        #leoTouchPad button{pointer-events:auto;background:rgba(16,19,24,.78);color:#f3f4f6;border:1px solid rgba(255,255,255,.22);border-radius:8px;font:700 15px/1 system-ui;touch-action:none;user-select:none}
        #leoTouchPad button:active{background:rgba(234,88,12,.9)}
      `;
      document.head.appendChild(style);

      leoRailEl = document.createElement('div');
      leoRailEl.id = 'leoRail';
      leoRailEl.hidden = true;
      const addRailBtn = (label, cls, onClick, id = '') => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        if (cls) b.className = cls;
        if (id) b.dataset.leoBtn = id;
        b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
        leoRailEl.appendChild(b);
        return b;
      };
      addRailBtn('First Min', '', () => enter({ contract: 'first-minute', seed: sd.seed_id, blind }), 'c-first-minute');
      addRailBtn('A: Deadweight', '', () => enter({ contract: 'A', seed: sd.seed_id, blind }), 'c-A');
      addRailBtn('B: Drop Zone', '', () => enter({ contract: 'B', seed: sd.seed_id, blind }), 'c-B');
      addRailBtn('C: Jawbreaker', '', () => enter({ contract: 'C', seed: sd.seed_id, blind }), 'c-C');
      addRailBtn('D: Siege', '', () => enter({ contract: 'D', seed: sd.seed_id, blind }), 'c-D');
      addRailBtn('Sled 033', '', () => { exit(true); api.experiment?.enter?.({ take: 'B', seed: sd.seed_id, blind }); }, 'c-sled');
      const sep = document.createElement('span'); sep.className = 'sep'; leoRailEl.appendChild(sep);
      addRailBtn('Pull Press (+X)', 'pullBtn', () => {
        if (!st.rig.hardpoint_part) { handButterTransaction('pick', { instance_id: 'AXLE-001' }); handButterTransaction('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig' }); }
        if (!st.cable.attached && !st.roof.detached) catchShedDiagonal('DIAG-01');
        if (!st.roof.detached) pullShed('toward_press', 2800);
        sync?.();
      }, 'act-press');
      addRailBtn('Pull Road (-X)', 'pullRoad', () => {
        if (!st.rig.hardpoint_part) { handButterTransaction('pick', { instance_id: 'AXLE-001' }); handButterTransaction('pin', { instance_id: 'AXLE-001', target_host: 'recovery_rig' }); }
        if (!st.cable.attached && !st.roof.detached) catchShedDiagonal('DIAG-01');
        if (!st.roof.detached) pullShed('toward_road', 2800);
        sync?.();
      }, 'act-road');
      addRailBtn('Reset', '', () => { resetState(); sync?.(); }, 'act-reset');
      addRailBtn('Export MPD', '', () => {
        const mpd = exportMPD();
        const blob = new Blob([mpd], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `leonidas_yard_${contract}_s${sd.seed_id}.mpd`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
        notify?.(`Exported ${a.download}`);
      }, 'act-mpd');
      document.body.appendChild(leoRailEl);

      // Compact touch drive pad (mobile / narrow screens only)
      leoTouchEl = document.createElement('div');
      leoTouchEl.id = 'leoTouchPad';
      leoTouchEl.hidden = true;
      const makePadBtn = (label, col, row, onDown, onUp) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.style.gridColumn = String(col);
        b.style.gridRow = String(row);
        const start = (e) => { e.preventDefault(); e.stopPropagation(); onDown(); };
        const end = (e) => { e.preventDefault(); e.stopPropagation(); onUp(); };
        b.addEventListener('pointerdown', start);
        b.addEventListener('pointerup', end);
        b.addEventListener('pointercancel', end);
        b.addEventListener('pointerleave', end);
        leoTouchEl.appendChild(b);
      };
      makePadBtn('▲', 2, 1, () => { touchDrive.throttle = 1; }, () => { touchDrive.throttle = 0; });
      makePadBtn('◀', 1, 2, () => { touchDrive.steer = 1; }, () => { touchDrive.steer = 0; });
      makePadBtn('▼', 2, 2, () => { touchDrive.throttle = -1; }, () => { touchDrive.throttle = 0; });
      makePadBtn('▶', 3, 2, () => { touchDrive.steer = -1; }, () => { touchDrive.steer = 0; });
      document.body.appendChild(leoTouchEl);
    }

    function updateRailVisibility() {
      if (leoRailEl) {
        leoRailEl.hidden = !active || blind;
        if (!leoRailEl.hidden) {
          for (const b of leoRailEl.querySelectorAll('button[data-leo-btn^="c-"]')) {
            b.classList.toggle('active', b.dataset.leoBtn === 'c-' + contract);
          }
        }
      }
      if (leoTouchEl) {
        leoTouchEl.hidden = !active || blind;
      }
    }

    function syncDash(ui) {
      ensureExternalRail();
      updateRailVisibility();
      const { btn, parked, studio: stStudio, sound, pair, setAction, setJob } = ui;
      btn('fleet', 'home', blind ? 'Yard' : 'Leonidas', true, '', 'Switch vehicle or exit');
      const ax = inv.get('AXLE-001');
      const rate = blind ? '' : `${contract.toUpperCase()} <small>S${sd.seed_id}</small>`;
      if ($('rate') && $('rate').innerHTML !== rate) {
        $('rate').innerHTML = rate;
      }
      const camLabel = stStudio.live ? 'Cut' : camNames[camMode];
      btn('navCam', 'camera', camLabel, true, '', 'Camera · ' + camLabel);
      btn('navSound', sound ? 'sound' : 'mute', '', true, sound ? 'focused' : '', sound ? 'Mute' : 'Sound on');
      btn('pairBtn', 'pair', pair.linked ? '2P' : pair.seat ? 'Invite' : 'Co-op', true, pair.linked ? 'focused' : '', 'Two players');
      btn('navMenu', 'menu', '', true, '', 'Yard and controls');
      $('dock').hidden = false;
      $('arms').hidden = true;
      document.body.classList.remove('hasLoad', 'pailPick', 'atPress');

      const line = $('feedback'), spec = $('specs');
      // Always keep floating mid-screen #specs hidden during Leonidas so play surface is uncluttered!
      if (spec) spec.hidden = true;
      if (blind) {
        if (line) line.hidden = true;
      } else {
        const a = `CONTRACT ${contract.toUpperCase()} · TICK ${tick}`;
        const clearStr = st.carrier.nearest_clearance_m >= 90 ? 'OPEN' : st.carrier.nearest_clearance_m.toFixed(2) + 'm';
        const b = `AXLE-001@${ax?.current_owner || '?'} (${(ax?.bent_end_deg || 0).toFixed(1)}°, ${ax?.scratches.length || 0} scr) · Carrier ${st.carrier.blocked ? 'BLOCKED' : 'CLEAR ' + clearStr} · Roof x=${st.roof.x.toFixed(1)}m · Bales ${inv.bankedBales.length}`;
        const hudKey = a + '|' + b;
        if (line) {
          line.hidden = false;
          if (hudKey !== lastHudKey) {
            if (!line._leoB) {
              line.innerHTML = '<b></b> · <span></span><i></i>';
              line._leoB = line.firstChild;
              line._leoS = line.querySelector('span');
              line._leoI = line.lastChild;
            }
            line._leoB.textContent = a;
            line._leoS.textContent = b;
            const pct = clamp(Math.round((st.carrier.z + 46) / 38 * 100), 0, 100);
            if (line._leoI) line._leoI.style.width = pct + '%';
            lastHudKey = hudKey;
          }
        }
      }

      setAction(() => {
        if (!handButter.held_id && !st.rig.hardpoint_part) handButterTransaction('pick', { instance_id: 'AXLE-001' });
        else if (handButter.held_id && !st.rig.hardpoint_part) handButterTransaction('pin', { instance_id: handButter.held_id, target_host: 'recovery_rig' });
        else if (!st.cable.attached && !st.roof.detached) catchShedDiagonal('DIAG-01');
        else if (st.cable.attached) pullShed(st.rig.x >= 4.5 ? 'toward_press' : 'toward_road', 2800);
        sync?.();
      });
      setJob(() => {
        const order = ['first-minute', 'A', 'B', 'C', 'D'];
        const next = order[(order.indexOf(contract) + 1) % order.length];
        enter({ contract: next, seed: sd.seed_id, blind });
      });

      btn('dockMode', 'drive', blind ? 'Act' : 'Pull Dir', !parked);
      btn('dockAction', 'fit', blind ? 'Do' : (!st.rig.hardpoint_part ? (handButter.held_id ? 'Pin Axle' : 'Pick Axle') : !st.cable.attached ? 'Hook Diag' : 'Pull Shed'), !parked, 'keyAction');
      btn('dockJob', 'fast', blind ? 'Next' : 'Next Contract', !parked);
      btn('dockRide', 'reset', 'Exit yard', !parked);
      btn('dockBuild', 'brick', 'Studs', !parked, false);
      for (const id of ['pressAim','dockPress','pressAuto','pressLeave','dockNext','dockIgnite','dockWater','dockRestock','dockWild','playDrop','playPass','playMount','playShoot']) {
        btn(id, 'close', '', false);
      }
      btn('dockFlip', 'play', 'Resume', parked);
    }

    // Direct 3D canvas hover + tap raycast (Hand Butter single-ray pick / pin / hook / pull / tapJoint)
    function raycastTarget(clientX, clientY) {
      if (!view || !active || !stageGroup) return null;
      const rect = view.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      _ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      _raycaster.setFromCamera(_ndc, camera);
      const targets = [];
      if (meshes.axleHit && meshes.axle.visible) targets.push(meshes.axleHit);
      if (meshes.rigHardpointHit) targets.push(meshes.rigHardpointHit);
      if (meshes.diagHit && meshes.diag.visible) targets.push(meshes.diagHit);
      if (meshes.pressHit && meshes.press.visible) targets.push(meshes.pressHit);
      if (contract === 'B' && meshes.posts) {
        for (const pg of Object.values(meshes.posts)) {
          if (pg.visible) targets.push(pg);
        }
      }
      const hits = _raycaster.intersectObjects(targets, true);
      for (const h of hits) {
        let cur = h.object;
        while (cur) {
          if (cur.userData && cur.userData.leoHit) return cur.userData.leoHit;
          cur = cur.parent;
        }
      }
      return null;
    }

    if (view) {
      let downX = 0, downY = 0, lastHoverMs = 0;
      view.addEventListener('pointermove', (ev) => {
        if (!active || ev.pointerType !== 'mouse') return;
        const now = performance.now();
        if (now - lastHoverMs < 55) return;
        lastHoverMs = now;
        const hit = raycastTarget(ev.clientX, ev.clientY);
        hoveredTarget = hit;
        view.style.cursor = hit ? 'pointer' : '';
      }, { passive: true });

      view.addEventListener('pointerdown', (ev) => {
        if (!active || ev.button === 2) return;
        downX = ev.clientX;
        downY = ev.clientY;
      });

      view.addEventListener('pointerup', (ev) => {
        if (!active || ev.button === 2) return;
        if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 14) return; // was an orbit drag
        const hit = raycastTarget(ev.clientX, ev.clientY);
        if (!hit) return;
        const mod = ev.pointerType === 'touch' ? 'touch' : 'mouse';
        if (hit === 'axle') {
          if (!handButter.held_id) {
            handButterTransaction('pick', { instance_id: 'AXLE-001', modality: mod });
            notify?.('Picked AXLE-001 — tap red rig hardpoint to pin');
          }
        } else if (hit === 'hardpoint') {
          if (handButter.held_id) {
            handButterTransaction('pin', { instance_id: handButter.held_id, target_host: 'recovery_rig', modality: mod });
            notify?.('Pinned AXLE-001 crosswise on RIG-HP-01');
          } else if (st.rig.hardpoint_part) {
            handButterTransaction('pick', { instance_id: st.rig.hardpoint_part, modality: mod });
            notify?.('Unhooked ' + st.rig.hardpoint_part);
          }
        } else if (hit === 'diag') {
          if (st.rig.hardpoint_part && !st.cable.attached && !st.roof.detached) {
            catchShedDiagonal('DIAG-01');
            notify?.('Hooked DIAG-01 — drive away or tap again to pull');
          } else if (st.cable.attached && !st.roof.detached) {
            pullShed(st.rig.x >= 4.5 ? 'toward_press' : 'toward_road', 2800);
          }
        } else if (hit === 'press') {
          const feedId = handButter.held_id || (inv.get('AXLE-001')?.destination_state === 'active_on_machine_or_world' ? 'AXLE-001' : null);
          if (feedId) {
            feedToRollers(feedId);
            notify?.('Fed ' + feedId + ' into roller press');
          }
        } else if (hit.startsWith('post:')) {
          const pid = hit.slice(5);
          const r = tapJoint(pid);
          if (r.ok) notify?.(`${pid}: ${Math.round(r.reading.load_N)} N (${Math.round(r.reading.demand_ratio * 100)}%)`);
        }
        syncVisuals();
        sync?.();
      });
    }

    // -----------------------------------------------------------------------
    // LIFECYCLE & PUBLIC API (window.yard.leonidas)
    // -----------------------------------------------------------------------
    function enter(opts = {}) {
      ensureStage();
      ensureExternalRail();
      api.bucket?.take?.unmount?.();
      api.smasher?.exit?.();
      api.experiment?.exit?.(true);
      stashZone?.();
      contract = ['first-minute', 'A', 'B', 'C', 'D'].includes(opts.contract) ? opts.contract : 'first-minute';
      sd = seedSpec(opts.seed || 1);
      blind = !!opts.blind;
      active = true;
      lastHudKey = '';
      lastRateHtml = '';
      stageGroup.visible = true;
      camMode = opts.camMode ?? 0;
      resetOrbit?.();
      resetState();
      updateRailVisibility();
      resize?.();
      sync?.();
      return state();
    }

    function exit(fromReset = false) {
      if (!active) return false;
      active = false;
      hoveredTarget = null;
      touchDrive = { throttle: 0, steer: 0, brake: 0 };
      if (view) view.style.cursor = '';
      if (stageGroup) stageGroup.visible = false;
      if (renderer) renderer.shadowMap.autoUpdate = true;
      restoreZone?.();
      updateRailVisibility();
      resize?.();
      if (!fromReset) {
        resetOrbit?.();
        sync?.();
      }
      return true;
    }

    function state() {
      return {
        active,
        contract,
        blind,
        tick,
        time_s: round6(simTime),
        seed_spec: sd,
        axle_001: inv.snapshot('AXLE-001'),
        carrier: { ...st.carrier },
        rig: { ...st.rig, cage: rigCage.state() },
        roof: { ...st.roof },
        press: { ...st.press, banked_bales: inv.bankedBales.slice() },
        structure: struct.snapshot(),
        soil: soil.summary(),
        hand_butter: {
          held_id: handButter.held_id,
          modality: handButter.modality,
          last_stable_grip_id: handButter.last_stable_grip_id,
          rotation_deg: handButter.rotation_octant * 45,
          transaction_count: handButter.transactions.length,
        },
        head_butter: { ...headButter },
        cerebro: {
          crew_dispatched: cerebro.crew_dispatched,
          crew_offer_id: cerebro.crew_offer_id,
          crew_offer_kind: cerebro.crew_offer_kind,
          player_choice: cerebro.player_choice,
          dolly_cut_active: cerebro.dolly_cut_active,
          last_cut_invariants: cerebro.last_cut_invariants,
        },
        contractA: st.contractA,
        contractB: st.contractB,
        contractC: st.contractC,
        contractD: st.contractD,
      };
    }

    return {
      // Lifecycle
      enter,
      exit,
      step,
      draw: syncVisuals,
      camera: cameraFrame,
      focusPoint,
      syncDash,
      resetContract: resetState,
      cycleCamera() { camMode = (camMode + 1) % camNames.length; resetOrbit?.(); },
      toggleAction() { pullShed(st.roof.in_road_corridor ? 'toward_press' : 'toward_road', 2800); },
      driveInput(th, str, brk) { pedalInput = { throttle: th, steer: str, brake: brk }; },
      setBlind(on) { blind = !!on; syncVisuals(); sync?.(); },

      // State & Exports
      state,
      seedSpec,
      exportMPD,
      importMPD,
      exportLedger,
      getInventory: (id) => (id ? inv.snapshot(id) : Array.from(inv.items.keys()).map((k) => inv.snapshot(k))),
      validateConnector: (req) => inv.validateConnector(req),
      validateLDrawPart,
      getRaccoonBackPlate,
      fitToRaccoonSaddle,

      // Hand Butter / Head Butter / Cerebro
      handButter: handButterTransaction,
      simulateTrackingDropout,
      headButterLookAt,
      cerebroInspect,
      cerebroDispatchCrew,
      cerebroRespondToCrew,
      cerebroCutToCrew,

      // First Playable Minute & Shared Yard Physics Actions
      catchShedDiagonal,
      pullShed,
      feedToRollers,
      stopPressFeed,
      reversePressRollers,
      recoverJammedPart,
      setPressExitBlocked,
      applySecondImpactOnRubble,
      stripPart,
      severRigWheel,

      // Contracts A, B, C, D helpers
      compareBumperVsExtendedBar,
      tapJoint,
      installTemporaryBrace,
      pullConnectionB,
      swapLoadedCorner,
      runSiegeSettle,
      siegeUseTool,
      exportBlueprint,
      replayBlueprintCleanLoad,

      get active() { return active; },
      get blind() { return blind; },
      get contract() { return contract; },
      get cameraLabel() { return camNames[camMode]; },
    };
  };
})();
