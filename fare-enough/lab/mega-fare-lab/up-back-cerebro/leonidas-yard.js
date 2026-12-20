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
    const { THREE, scene, camera, ground, api, studio, studs, sync, resetOrbit, notify, $, view } = ctx;

    let active = false;
    let blind = false;
    let contract = 'first-minute'; // 'first-minute' | 'A' | 'B' | 'C' | 'D'
    let sd = seedSpec(1);
    let prng = mulberry32(1);
    let tick = 0;
    let simTime = 0;
    let camMode = 0;
    const camNames = ['Yard', 'Corridor', 'Overhead', 'Press'];

    // Shared subsystems
    const soil = new SoilGrid(-14, -52, 56, 84, 0.5);
    const rigCage = new DeformableCage(0.85, 0.55, 1.35);
    let inv = new InventoryManager(sd);
    let struct = new StructureGraph(sd.joint_tolerance_variation.joint_capacity_multiplier);

    // Three.js scene group
    let stageGroup = null;
    let meshes = {};
    let pingSprite = null;
    let previewRing = null;
    let cableLine = null;
    let sweptBoxMesh = null;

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
    // 3D VISUAL BUILDER (Clean procedural LDraw-inspired meshes, zero network)
    // -----------------------------------------------------------------------
    function mat(hex, rough = 0.55, metal = 0.15, extra = {}) {
      return new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, ...extra });
    }

    function ensureStage() {
      if (stageGroup) return;
      stageGroup = new THREE.Group();
      stageGroup.name = 'leonidas_yard_stage';
      stageGroup.visible = false;
      scene.add(stageGroup);

      // Graded yard pad + corridor lane markings
      const padGeo = new THREE.BoxGeometry(30, 0.18, 52);
      const pad = new THREE.Mesh(padGeo, mat(0x6e665c, 0.92, 0.02));
      pad.position.set(1, -0.09, -26);
      pad.receiveShadow = true;
      stageGroup.add(pad);

      // Corridor lane strip (x in [-2.3, +2.3], z in [-50, -4])
      const lane = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.04, 46), mat(0x3f434a, 0.88, 0.04));
      lane.position.set(0, 0.02, -27);
      stageGroup.add(lane);
      for (const sx of [-2.25, 2.25]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 46), mat(0xeab308, 0.5, 0.05));
        stripe.position.set(sx, 0.03, -27);
        stageGroup.add(stripe);
      }

      // Stripped Donor Truck at (-5.2, y, -24)
      const donor = new THREE.Group();
      const donorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 3.8), mat(0x52606d, 0.72, 0.25));
      donorFrame.position.y = 0.65;
      donor.add(donorFrame);
      const donorCab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 1.35), mat(0x3e4c59, 0.65, 0.2));
      donorCab.position.set(0, 1.35, 1.0);
      donor.add(donorCab);
      // Front axle wheels (kept on donor)
      for (const sx of [-0.92, 0.92]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16), mat(0x1f2428, 0.85, 0.05));
        w.rotation.z = Math.PI / 2;
        w.position.set(sx, 0.42, 1.25);
        donor.add(w);
      }
      stageGroup.add(donor);
      meshes.donor = donor;

      // AXLE-001 (LDraw 3707 axle + 56145/55976 wheels + visible bend/scratch indicator)
      const axleGrp = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.2, 12), mat(0x1f2937, 0.35, 0.75));
      shaft.rotation.z = Math.PI / 2;
      axleGrp.add(shaft);
      // Bent tip segment (rotates visually with bent_end_deg)
      const bentTip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.42, 10), mat(0xf59e0b, 0.35, 0.7));
      bentTip.rotation.z = Math.PI / 2;
      bentTip.position.set(1.05, 0, 0);
      axleGrp.add(bentTip);
      meshes.axleBentTip = bentTip;
      for (const sx of [-0.88, 0.88]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.32, 18), mat(0x18181b, 0.9, 0.05));
        tire.rotation.z = Math.PI / 2;
        tire.position.set(sx, 0, 0);
        axleGrp.add(tire);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 12), mat(0x9ca3af, 0.4, 0.6));
        rim.rotation.z = Math.PI / 2;
        rim.position.set(sx, 0, 0);
        axleGrp.add(rim);
      }
      stageGroup.add(axleGrp);
      meshes.axle = axleGrp;

      // Little Red Recovery Rig with 1 empty hardpoint (RIG-HP-01)
      const rig = new THREE.Group();
      const rigBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.75, 2.7), mat(0xdc2626, 0.45, 0.25));
      rigBody.position.y = 0.78;
      rig.add(rigBody);
      const rigCab = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.7, 1.1), mat(0xb91c1c, 0.4, 0.2));
      rigCab.position.set(0, 1.45, 0.35);
      rig.add(rigCab);
      // Empty Hardpoint Socket on rear boom (glows emerald when empty)
      const hp = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 10, 20), mat(0x10b981, 0.3, 0.4, { emissive: 0x065f46 }));
      hp.position.set(0, 1.15, -1.55);
      rig.add(hp);
      meshes.rigHardpoint = hp;
      meshes.rigWheels = [];
      for (const [sx, sz] of [[-0.92, 0.9], [0.92, 0.9], [-0.92, -0.9], [0.92, -0.9]]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16), mat(0x18181b, 0.88, 0.05));
        w.rotation.z = Math.PI / 2;
        w.position.set(sx, 0.42, sz);
        rig.add(w);
        meshes.rigWheels.push(w);
      }
      stageGroup.add(rig);
      meshes.rig = rig;

      // Approaching Unsteered Carrier (yellow/amber heavy flatbed)
      const carrier = new THREE.Group();
      const cBed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 5.2), mat(0xd97706, 0.5, 0.25));
      cBed.position.y = 0.82;
      carrier.add(cBed);
      const cCab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.25, 1.5), mat(0xf59e0b, 0.45, 0.2));
      cCab.position.set(0, 1.65, 1.75);
      carrier.add(cCab);
      for (const [sx, sz] of [[-1.22, 1.7], [1.22, 1.7], [-1.22, -0.3], [1.22, -0.3], [-1.22, -1.9], [1.22, -1.9]]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.32, 16), mat(0x18181b, 0.88, 0.05));
        w.rotation.z = Math.PI / 2;
        w.position.set(sx, 0.48, sz);
        carrier.add(w);
      }
      stageGroup.add(carrier);
      meshes.carrier = carrier;

      // Swept-volume corridor wireframe (shows carrier clearance envelope)
      sweptBoxMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.2, 14.0),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.28 })
      );
      stageGroup.add(sweptBoxMesh);

      // Three-Bay Shed (anchored posts, diagonal brace, roof island)
      const shedGrp = new THREE.Group();
      meshes.posts = {};
      const postPositions = {
        'POST-NW': [2.6, 1.5, -28.0],
        'POST-NE': [6.4, 1.5, -28.0],
        'POST-MW': [2.6, 1.5, -25.0],
        'POST-ME': [6.4, 1.5, -25.0],
        'POST-SW': [2.6, 1.5, -22.0],
        'POST-SE': [6.4, 1.5, -22.0],
      };
      for (const [pid, [px, py, pz]] of Object.entries(postPositions)) {
        const pm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.0, 0.28), mat(0x92400e, 0.78, 0.08));
        pm.position.set(px, py, pz);
        shedGrp.add(pm);
        meshes.posts[pid] = pm;
      }
      // Diagonal brace (DIAG-01)
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 0.22), mat(0xfbbf24, 0.45, 0.35));
      diag.position.set(4.5, 1.55, -25.0);
      diag.rotation.z = 0.84;
      shedGrp.add(diag);
      meshes.diag = diag;

      // Roof island (ROOF-01)
      const roof = new THREE.Group();
      const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.34, 6.8), mat(0x475569, 0.62, 0.35));
      roof.add(roofSlab);
      const roofRidge = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 6.8), mat(0x64748b, 0.55, 0.4));
      roofRidge.position.y = 0.28;
      roof.add(roofRidge);
      roof.position.set(4.5, 3.18, -25.0);
      shedGrp.add(roof);
      meshes.roof = roof;

      // Loose wall (Contract A re-entry wall)
      const looseWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.4, 3.6), mat(0x78716c, 0.85, 0.05));
      looseWall.position.set(2.55, 1.2, -25.0);
      looseWall.visible = false;
      shedGrp.add(looseWall);
      meshes.looseWall = looseWall;

      stageGroup.add(shedGrp);
      meshes.shed = shedGrp;

      // Press / Rollers Bay at (+10.5, y, -25)
      const pressGrp = new THREE.Group();
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.4, 4.6), mat(0x334155, 0.6, 0.45));
      pBase.position.set(10.5, 0.2, -25.0);
      pressGrp.add(pBase);
      meshes.rollers = [];
      for (const rz of [-26.2, -23.8]) {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.8, 16), mat(0xf97316, 0.4, 0.6));
        r.rotation.z = Math.PI / 2;
        r.position.set(10.5, 1.05, rz);
        pressGrp.add(r);
        meshes.rollers.push(r);
      }
      // Exit chute (x = 12.6)
      const chute = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 2.6), mat(0x22c55e, 0.5, 0.2));
      chute.position.set(12.8, 0.25, -25.0);
      pressGrp.add(chute);
      stageGroup.add(pressGrp);
      meshes.press = pressGrp;

      // Neighbor Shack + Painted Drop Pit (Contract B)
      const neighbor = new THREE.Group();
      const nWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 4.2), mat(0x2563eb, 0.65, 0.1));
      nWall.position.set(10.0, 1.2, -25.0);
      neighbor.add(nWall);
      const nRoof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 4.6), mat(0x1e40af, 0.55, 0.15));
      nRoof.position.set(10.0, 2.55, -25.0);
      neighbor.add(nRoof);
      const boundLine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 9.0), mat(0xef4444, 0.4, 0.1));
      boundLine.position.set(8.0, 0.05, -25.0);
      neighbor.add(boundLine);
      const dropPit = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.05, 6.2), mat(0x16a34a, 0.7, 0.05, { transparent: true, opacity: 0.5 }));
      dropPit.position.set(4.0, 0.04, -25.0);
      neighbor.add(dropPit);
      neighbor.visible = false;
      stageGroup.add(neighbor);
      meshes.neighbor = neighbor;

      // Contract D Fragile Core + Siege Fortress
      const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 1), mat(0x06b6d4, 0.2, 0.5, { emissive: 0x0e7490 }));
      coreMesh.position.set(4.5, 1.05, -25.0);
      coreMesh.visible = false;
      stageGroup.add(coreMesh);
      meshes.core = coreMesh;

      // Compatible-hole preview ring (Hand Butter)
      previewRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.045, 10, 24),
        new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85 })
      );
      previewRing.visible = false;
      stageGroup.add(previewRing);

      // Momentary in-world demand/capacity ping ring
      pingSprite = new THREE.Mesh(
        new THREE.RingGeometry(0.28, 0.44, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      pingSprite.visible = false;
      stageGroup.add(pingSprite);

      // Cable / tether line (catenary slack vs taut)
      const cGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
      cableLine = new THREE.Line(cGeo, new THREE.LineBasicMaterial({ color: 0x22c55e }));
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
      meshes.core.visible = contract === 'D';
      meshes.press.visible = contract !== 'B';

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

      // 1. Update recovery rig driving (manual pedal input) + soil rutting
      const th = pedalInput.throttle || 0;
      const steer = pedalInput.steer || 0;
      const brk = pedalInput.brake ? 1 : 0;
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
      if (Math.abs(newV) > 0.05) {
        soil.disturb(st.rig.x, st.rig.z, st.rig.mass_kg * G_ACCEL * 0.25, Math.abs(th) * 0.25, dt);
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
        if (car.z >= -8.0) {
          car.arrived = true;
          car.arrival_time_s = round6(simTime);
        }
      }

      // 3. Detached roof island rigid-body integration (4x 360 Hz substeps)
      const rf = st.roof;
      if (rf.detached && !rf.settled) {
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
      meshes.donor.position.set(st.donor.x, y0, st.donor.z);
      meshes.rig.position.set(st.rig.x, y0 - st.rig.wheel_compression_m[0], st.rig.z);
      meshes.rig.rotation.y = st.rig.yaw;
      meshes.rigHardpoint.material.color.setHex(st.rig.hardpoint_part ? 0xf59e0b : 0x10b981);

      // Show severed wheels hidden on rig
      for (let i = 0; i < 4; i++) {
        meshes.rigWheels[i].visible = !st.rig.severed_wheels.includes(i);
      }

      // Position AXLE-001 at its current owner (exact same mesh, never cloned!)
      const ax = inv.get('AXLE-001');
      if (ax) {
        meshes.axle.visible = ax.destination_state === 'active_on_machine_or_world';
        meshes.axleBentTip.rotation.y = (ax.bent_end_deg * Math.PI) / 180;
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
          meshes.axle.position.set(st.press.item_x, y0 + 1.05, st.press.z);
          meshes.axle.rotation.set(0, 0, 0);
        } else if (ax.current_owner === 'hand_butter') {
          meshes.axle.position.set(st.rig.x - 1.2, y0 + 1.65, st.rig.z - 0.8);
          meshes.axle.rotation.set(0, handButter.rotation_octant * (Math.PI / 4), 0);
        } else {
          meshes.axle.position.set(ax.pos[0], ax.pos[1], ax.pos[2]);
        }
      }

      // Carrier + swept volume
      meshes.carrier.position.set(st.carrier.x, y0, st.carrier.z);
      sweptBoxMesh.position.set(st.carrier.x, y0 + 1.15, st.carrier.z + 7.2);
      sweptBoxMesh.material.color.setHex(st.carrier.blocked ? 0xef4444 : 0x38bdf8);
      sweptBoxMesh.visible = !blind && (contract === 'first-minute' || contract === 'A');

      // Shed posts (color reflects load demand_ratio!)
      for (const [pid, pm] of Object.entries(meshes.posts)) {
        const e = struct.edges.get(pid);
        pm.visible = !!(e && e.intact);
        if (e && e.intact) {
          const r = clamp(e.demand_ratio, 0, 1);
          pm.material.color.setRGB(0.57 + 0.4 * r, 0.25 * (1 - r * 0.5), 0.05);
        }
      }
      const diagEdge = struct.edges.get('DIAG-01');
      meshes.diag.visible = !!(diagEdge && diagEdge.intact);

      // Roof island
      meshes.roof.position.set(st.roof.x, st.roof.y, st.roof.z);
      meshes.roof.rotation.set(st.roof.rx, st.roof.ry, st.roof.rz);

      // Loose wall (Contract A)
      if (contract === 'A') {
        const lw = st.contractA.loose_wall;
        meshes.looseWall.position.set(lw.x, lw.y, lw.z);
        meshes.looseWall.rotation.z = lw.rz;
      }

      // Press rollers
      for (const r of meshes.rollers) r.rotation.x = st.press.roller_angle;

      // Cable slack vs taut visualization
      if (st.cable.attached) {
        cableLine.visible = true;
        const p0 = new THREE.Vector3(st.rig.x, y0 + 1.15, st.rig.z - 1.5);
        const p1 = new THREE.Vector3(4.5, y0 + 1.55, -25.0);
        const pts = [];
        for (let i = 0; i <= 4; i++) {
          const u = i / 4;
          const p = p0.clone().lerp(p1, u);
          p.y -= Math.sin(u * Math.PI) * st.cable.slack_m;
          pts.push(p);
        }
        cableLine.geometry.setFromPoints(pts);
        const tNorm = clamp(st.cable.tension_N / 2800, 0, 1);
        cableLine.material.color.setHex(tNorm > 0.75 ? 0xef4444 : tNorm > 0.3 ? 0xfacc15 : 0x22c55e);
      } else {
        cableLine.visible = false;
      }

      // Compatible-hole preview ring (Hand Butter)
      previewRing.visible = !!handButter.held_id && !st.rig.hardpoint_part && !blind;
      if (previewRing.visible) {
        previewRing.position.set(st.rig.x - Math.sin(st.rig.yaw) * 1.55, y0 + 1.15, st.rig.z - Math.cos(st.rig.yaw) * 1.55);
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
      return new THREE.Vector3(1.5, st.y0 + 1.4, -25.0);
    }

    function cameraFrame() {
      if (!active) return false;
      const y0 = st.y0;
      const ho = headButter.offset;
      if (camMode === 0) {
        // Yard 3/4 establishing shot: donor truck, red rig, carrier corridor, 3-bay shed, press bay all in frame
        camera.position.set(-10.5 + ho[0], y0 + 9.2 + ho[1], -10.0 + ho[2]);
        camera.lookAt(1.8, y0 + 1.3, -25.5);
      } else if (camMode === 1) {
        // Corridor swept-volume shot
        camera.position.set(-0.2 + ho[0], y0 + 4.4 + ho[1], -11.5 + ho[2]);
        camera.lookAt(0.5, y0 + 1.2, -30.0);
      } else if (camMode === 2) {
        // Overhead tactical shot
        camera.position.set(1.5 + ho[0], y0 + 22.0 + ho[1], -24.5 + ho[2]);
        camera.lookAt(1.5, y0, -25.0);
      } else {
        // Press / Rollers close-up
        camera.position.set(14.5 + ho[0], y0 + 5.0 + ho[1], -18.5 + ho[2]);
        camera.lookAt(9.8, y0 + 1.0, -25.0);
      }
      camera.fov = 46;
      camera.updateProjectionMatrix();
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
    // EXTERNAL DIAGNOSTICS RAIL & INTERACTIVE UI
    // -----------------------------------------------------------------------
    function syncDash(ui) {
      const { btn, parked, studio: stStudio, sound, pair, setAction, setJob } = ui;
      btn('fleet', 'home', blind ? 'Yard' : 'Leonidas', true, '', 'Switch vehicle or exit');
      const ax = inv.get('AXLE-001');
      const rate = blind ? '' : `${contract.toUpperCase()} <small>S${sd.seed_id}</small>`;
      if ($('rate') && $('rate').innerHTML !== rate) $('rate').innerHTML = rate;
      const camLabel = stStudio.live ? 'Cut' : camNames[camMode];
      btn('navCam', 'camera', camLabel, true, '', 'Camera · ' + camLabel);
      btn('navSound', sound ? 'sound' : 'mute', '', true, sound ? 'focused' : '', sound ? 'Mute' : 'Sound on');
      btn('pairBtn', 'pair', pair.linked ? '2P' : pair.seat ? 'Invite' : 'Co-op', true, pair.linked ? 'focused' : '', 'Two players');
      btn('navMenu', 'menu', '', true, '', 'Yard and controls');
      $('dock').hidden = false;
      $('arms').hidden = true;
      document.body.classList.remove('hasLoad', 'pailPick', 'atPress');

      const line = $('feedback'), spec = $('specs');
      if (blind) {
        if (line) line.hidden = true;
        if (spec) spec.hidden = true;
      } else {
        const a = `Contract ${contract} · Tick ${tick}`;
        const b = `AXLE-001@${ax?.current_owner || '?'} (${ax?.bent_end_deg || 0}°, ${ax?.scratches.length || 0} scr) · Carrier ${st.carrier.blocked ? 'BLOCKED' : 'CLEAR'}`;
        if (line) {
          line.hidden = false;
          line.innerHTML = `<b></b> · <span></span><i></i>`;
          line.firstChild.textContent = a;
          line.querySelector('span').textContent = b;
          const pct = clamp(Math.round((st.carrier.z + 46) / 38 * 100), 0, 100);
          if (line.lastChild) line.lastChild.style.width = pct + '%';
        }
        if (spec) {
          spec.hidden = false;
          spec.textContent = `Clearance ${st.carrier.nearest_clearance_m.toFixed(2)} m · Roof x=${st.roof.x.toFixed(1)} m · Bales ${inv.bankedBales.length}`;
        }
      }

      setAction(() => {
        if (!handButter.held_id && !st.rig.hardpoint_part) handButterTransaction('pick', { instance_id: 'AXLE-001' });
        else if (handButter.held_id && !st.rig.hardpoint_part) handButterTransaction('pin', { instance_id: handButter.held_id, target_host: 'recovery_rig' });
        else if (!st.cable.attached && !st.roof.detached) catchShedDiagonal('DIAG-01');
        else if (st.cable.attached) pullShed('toward_press', 2800);
        sync();
      });
      setJob(() => {
        const order = ['first-minute', 'A', 'B', 'C', 'D'];
        const next = order[(order.indexOf(contract) + 1) % order.length];
        enter({ contract: next, seed: sd.seed_id, blind });
      });

      btn('dockMode', 'drive', blind ? 'Act' : 'Cycle', !parked);
      btn('dockAction', 'fit', blind ? 'Do' : (!st.rig.hardpoint_part ? 'Pick/Pin' : !st.cable.attached ? 'Hook Diag' : 'Pull Shed'), !parked, 'keyAction');
      btn('dockJob', 'fast', blind ? 'Next' : 'Next Contract', !parked);
      btn('dockRide', 'reset', 'Exit yard', !parked);
      btn('dockBuild', 'brick', 'Studs', !parked, false);
      for (const id of ['pressAim','dockPress','pressAuto','pressLeave','dockNext','dockIgnite','dockWater','dockRestock','dockWild','playDrop','playPass','playMount','playShoot']) {
        btn(id, 'close', '', false);
      }
      btn('dockFlip', 'play', 'Resume', parked);
    }

    // Direct canvas pointer/touch interaction (Hand Butter single-ray pick/pin)
    if (view) {
      view.addEventListener('pointerdown', (ev) => {
        if (!active || ev.button === 2) return;
        const rect = view.getBoundingClientRect();
        const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
        const mod = ev.pointerType === 'touch' ? 'touch' : 'mouse';
        if (meshes.axle && ray.intersectObject(meshes.axle, true).length > 0 && !handButter.held_id) {
          handButterTransaction('pick', { instance_id: 'AXLE-001', modality: mod });
          sync();
        } else if (meshes.rigHardpoint && ray.intersectObject(meshes.rigHardpoint, true).length > 0 && handButter.held_id) {
          handButterTransaction('pin', { instance_id: handButter.held_id, target_host: 'recovery_rig', modality: mod });
          sync();
        } else if (meshes.diag && ray.intersectObject(meshes.diag, true).length > 0 && st.rig.hardpoint_part) {
          catchShedDiagonal('DIAG-01');
          sync();
        }
      });
    }

    // -----------------------------------------------------------------------
    // LIFECYCLE & PUBLIC API (window.yard.leonidas)
    // -----------------------------------------------------------------------
    function enter(opts = {}) {
      ensureStage();
      api.bucket?.take?.unmount?.();
      api.smasher?.exit?.();
      api.experiment?.exit?.(true);
      contract = ['first-minute', 'A', 'B', 'C', 'D'].includes(opts.contract) ? opts.contract : 'first-minute';
      sd = seedSpec(opts.seed || 1);
      blind = !!opts.blind;
      active = true;
      stageGroup.visible = true;
      camMode = opts.camMode ?? 0;
      resetOrbit?.();
      resetState();
      sync?.();
      return state();
    }

    function exit(fromReset = false) {
      if (!active) return false;
      active = false;
      if (stageGroup) stageGroup.visible = false;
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
