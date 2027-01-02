// ---------------------------------------------------------------- 70 canine motion: Froude-scaled trot -> rotary gallop, planted paws, 2-bone IK
// Legs order: 0 LF, 1 RF, 2 LH, 3 RH. Touchdown offsets are stride fractions.
const LEG = [{ s: 'L', f: 1 }, { s: 'R', f: 1 }, { s: 'L', f: 0 }, { s: 'R', f: 0 }];
const TROT_OFF = [0.0, 0.5, 0.5, 0.0], GAL_L = [0.50, 0.64, 0.14, 0.0], GAL_R = [0.64, 0.50, 0.0, 0.14]; // RotL: RH LH | LF RF;  RotR mirrors it
const TRAN_R = [0.50, 0.64, 0.0, 0.14];
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _v = V3(), _a = V3(), _b = V3(), _c = V3(), _e = new THREE.Euler();
function strideParams(u, h = 0.6) { // measured shape: stride time falls to 0.40 s at 4 m/s (Fr 2) then plateaus; length carries the speed after that
  const Fr = u * u / (G * h); const D = u < 4 ? lerp(0.62, 0.40, sat((u - 1) / 3)) : lerp(0.40, 0.365, sat((u - 4) / 7));
  const Ls = u < 4 ? lerp(0.30, 0.44, sat((u - 1) / 3)) : lerp(0.44, 0.54, sat((u - 4) / 5)); const DF = clamp(Ls / Math.max(0.05, u * D), 0.13, 0.66);
  return { Fr, D, DF, Ls };
}
// The stride clock. The kernel owns one per dog (it times the tug pulses); the picture reads the same clock.
function gaitNew(r) { return { ph: r(), gal: 0, pat: 0, strides: 0, sw: 0, off: TROT_OFF.slice() }; } // pat 0 RotL, 1 TranR, 2 RotR
const PATN = ['RotL', 'TranR', 'RotR'], PATO = [GAL_L, TRAN_R, GAL_R];
function gaitStep(c, dt, u, turn, r) {
  const sp = strideParams(u), wantG = sp.Fr > 2.0 ? 1 : sp.Fr < 1.7 ? 0 : c.gal > 0.5 ? 1 : 0; c.gal = damp(c.gal, wantG, 5, dt); if (Math.abs(c.gal - wantG) < 0.02) c.gal = wantG;
  const want = turn > 0.10 ? 2 : turn < -0.10 ? 0 : -1; if (u > 0.12) c.ph += dt / sp.D;
  if (c.ph >= 1) { c.ph -= 1; c.strides++; const o = c.pat; if (c.pat === 1) c.pat = want >= 0 ? want : r() < 0.5 ? 0 : 2; else if ((want >= 0 && want !== c.pat) || (want < 0 && r() < 0.15)) c.pat = 1; if (o !== c.pat) c.sw++; }
  const t = PATO[c.pat]; for (let i = 0; i < 4; i++) c.off[i] = damp(c.off[i], lerp(TROT_OFF[i], t[i], c.gal), 9, dt); return sp;
}
class DogAnim {
  constructor(body, seed = 1) {
    this.b = body; this.rng = mulberry(seed * 7919 + 13); this.c = gaitNew(this.rng); this.phase = this.c.ph;
    this.leg = LEG.map(() => ({ down: true, x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, px: 0, py: 0, pz: 0, t: 0, lift: 0, init: false, contact: 1 }));
    this.pos = V3(); this.yaw = 0; this.pitch = 0; this.roll = 0; this.heave = 0; this.u = 0; this.jump = 0; this.jumpPitch = 0; this.head = { yaw: 0, pitch: 0, ty: 0, tp: 0 }; this.jaw = 0.2; this.tail = new Float64Array(8); this.ear = new Float64Array(8);
    this.pv = V3(); this.acc = V3(); this.sit = 0; this.wag = 0; this.time = this.rng() * 10; this.events = []; this.reachErr = 0; this.errLeg = [0, 0, 0, 0]; this.wq = DOG_BONES.map(() => new THREE.Quaternion()); this.wp = DOG_BONES.map(() => V3()); this.breath = 0; this.nudge = 0; this.look = 0;
  }
  reset(x, y, z, yaw) { this.pos.set(x, y, z); this.yaw = yaw; for (const l of this.leg) l.init = false; this.pv.set(0, 0, 0); this.tail.fill(0); this.ear.fill(0); }
  // place = {x,z,yaw,u,turn}; ground(x,z)->y
  update(dt, x, z, yaw, u, turn, ground, o = {}) {
    const S = this.b.scale, L = this; this.time += dt; this.events.length = 0;
    const walk = u < 0.12; this.u = u; let sp; if (o.clock) { this.c = o.clock; sp = strideParams(u); } else sp = gaitStep(this.c, dt, u, turn, this.rng); this.Fr = sp.Fr;
    const g = this.gal = this.c.gal, ph = this.phase = fract(this.c.ph + (o.lead || 0) / sp.D), fast = sat((u - 4) / 4.5); this.offs = this.c.off; this.pattern = PATN[this.c.pat];
    // trunk
    const gy = ground(x, z), cy = Math.cos(yaw), sy = Math.sin(yaw), df = 0.24 * S; const gf = ground(x + cy * df, z + sy * df), gb = ground(x - cy * df * 1.2, z - sy * df * 1.2), gr = ground(x - sy * 0.12, z + cy * 0.12), gl = ground(x + sy * 0.12, z - cy * 0.12);
    const slope = Math.atan2(gf - gb, df * 2.2), camber = Math.atan2(gr - gl, 0.24); this.pitch = damp(this.pitch, slope, 14, dt); this.roll = damp(this.roll, -camber * lerp(0.35, 0.96, smooth(0.25, 0.7, Math.abs(camber))) + clamp(turn, -1, 1) * 0.10 * sat(u / 6), 12, dt);
    const free = o.free, flex = free ? free.flex : Math.cos(TAU * (ph - 0.95)) * g * lerp(0.35, 1, fast); // +1 gathered, -1 extended
    const bob = lerp(Math.cos(TAU * 2 * (ph - 0.16)) * 0.016 * sat(u / 2), (0.020 * Math.cos(TAU * 2 * (ph - 0.95)) + 0.016 * flex), g);
    const pit = g * 0.085 * lerp(0.6, 1, fast) * Math.sin(TAU * (ph - 0.22)), crouch = 0.018 * sat(u / 3) + 0.030 * fast + 0.012 * sat(o.pull || 0);
    const yb = (gf + gb) * 0.5 * 0.7 + gy * 0.3; if (this.yInit === undefined) { this.yInit = 1; this.pos.y = yb; } this.pos.y = this.jump > 0 ? yb : damp(this.pos.y, yb, 26, dt); this.pos.x = x; this.pos.z = z; this.yaw = yaw;
    const root = this.b.root; root.scale.setScalar(S); root.position.set(x, this.pos.y + (bob - crouch) * S + this.jump, z); _e.set(this.roll, -yaw, this.pitch + pit + this.jumpPitch, 'YZX'); root.quaternion.setFromEuler(_e); this.pitT = this.pitch + pit + this.jumpPitch; if (free) { root.quaternion.copy(free.q); root.position.set(0, -0.47 * S, 0).applyQuaternion(free.q); root.position.x += free.x; root.position.y += free.y; root.position.z += free.z; } root.updateMatrix(); root.matrixWorldNeedsUpdate = true; _m1.copy(root.matrix); _m2.copy(_m1).invert();
    // spine
    const W = this.wq, P = this.wp, setB = (n, ax, ay, az) => { const i = DB[n], pr = DOG_BONES[i].parent; _e.set(ax, ay, az, 'ZYX'); _q1.setFromEuler(_e); const bo = this.b.bones[i]; bo.quaternion.copy(_q1); if (pr < 0) { W[i].copy(_q1); P[i].copy(bo.position); } else { P[i].copy(bo.position).applyQuaternion(W[pr]).add(P[pr]); W[i].copy(W[pr]).multiply(_q1); } };
    const ty = clamp(turn, -1, 1), lum = flex * 0.40 + 0.07 * g, br = Math.sin(this.time * 9.5) * 0.010; this.b.bones[0].position.y = 0.47 + flex * 0.018;
    setB('body', 0, 0, 0); setB('pelvis', (1 - g) * 0.05 * Math.sin(TAU * ph) * sat(u), -ty * -0.10 + (1 - g) * 0.05 * Math.sin(TAU * ph) * sat(u / 2), lum); setB('chest', 0, -ty * 0.12 - (1 - g) * 0.03 * Math.sin(TAU * ph) * sat(u / 2), -flex * 0.27 - 0.03 * g);
    // neck and head: low and forward at speed, eyes level
    const H = this.head; H.yaw = damp(H.yaw, H.ty - ty * 0.35 + this.look, 7, dt); H.pitch = damp(H.pitch, H.tp, 9, dt); const reach = sat(u / 7) * 0.60 + (o.pull || 0) * 0.10; const stn = 0.30 * (1 - sat(u / 6)); const nb = -(this.pitch * 0 + pit) + flex * 0.24 * 0.9;
    const nf = g * 0.10 * Math.cos(TAU * (ph - 0.62)); setB('neck1', 0, -H.yaw * 0.35, -reach * 0.62 + nb * 0.55 + nf - stn + H.pitch * 0.10); setB('neck2', 0, -H.yaw * 0.30, -reach * 0.32 + nb * 0.30 - stn * 0.35 + H.pitch * 0.12);
    setB('head', H.yaw * 0.15, -H.yaw * 0.40, reach * 0.80 + nb * 0.10 - nf * 0.9 + stn * 1.05 + H.pitch * 0.60 - this.pitch * 0.4 + 0.02); const pant = 0.5 + 0.5 * Math.sin(this.time * 17); this.breath = pant; setB('jaw', 0, 0, -(this.jaw * (0.82 + 0.18 * pant)));
    // secondary: ears and plume follow trunk acceleration through spring-dampers
    const vx = (x - this.pv.x), vy = root.position.y; const acy = this.py === undefined ? 0 : ((vy - this.py) / Math.max(dt, 1e-4) - (this.vy || 0)) / Math.max(dt, 1e-4); this.vy = this.py === undefined ? 0 : (vy - this.py) / Math.max(dt, 1e-4); this.py = vy; this.pv.x = x;
    const ay = clamp(acy, -45, 45); for (const [k, sgn] of [[0, 1], [1, -1]]) { const i = k * 4; const f = -210 * this.ear[i] - 13 * this.ear[i + 1] + ay * 2.0 + u * 1.5 + 5 * Math.sin(this.time * 21 + k * 2) * sat(u / 6); this.ear[i + 1] += f * dt; this.ear[i] = clamp(this.ear[i] + this.ear[i + 1] * dt, -0.35, 1.1); const e = this.ear[i]; setB(k ? 'ear1R' : 'ear1L', (k ? -1 : 1) * e * 0.75, (k ? 1 : -1) * 0.15 * e, -0.35 * sat(u / 8) - 0.3 * e); setB(k ? 'ear2R' : 'ear2L', (k ? -1 : 1) * e * 0.55, 0, -0.18 * sat(u / 8)); }
    { const wag = Math.sin(this.time * 11) * this.wag * 0.45; const T = this.tail, TU9 = this.tu = damp(this.tu === undefined ? 1 : this.tu, free || o.low ? 0 : 1, 4, dt), base = lerp(-0.12, lerp(-0.02, -0.90, TU9), sat(u / 6)) - lum * (1 - 0.6 * TU9) * 0.40 - this.pitch * 0.2, dr = [base, 0, 0, 0, 0]; for (let i = 0; i < 4; i++) { const f = -150 * T[i] - 11 * T[i + 4] + ay * -1.05 * (0.5 + i * 0.3) + (i ? (T[i - 1] - T[i]) * 60 : 0); T[i + 4] += f * dt; T[i] = clamp(T[i] + T[i + 4] * dt, -0.55, 0.55); }
      const ob = (o.side || 0) * 0.42 * TU9; setB('tail1', 0, ty * 0.25 + wag + ob, base + T[0] * 0.3); setB('tail2', 0, ty * 0.12 + wag * 0.7 + ob * 0.6 + 0.10 * Math.sin(this.time * 6 + (o.side || 0)), 0.16 + T[0] * 0.45); setB('tail3', 0, wag * 0.6 + 0.06 * Math.sin(this.time * 6 - 0.8), 0.12 + T[1] * 0.45); setB('tail4', 0, wag * 0.5, 0.02 + T[2] * 0.45); setB('tail5', 0, wag * 0.4, -0.10 + T[3] * 0.4); }
    // legs
    this.reachErr = 0; this.nDown = 0; const DF = sp.DF, sl = u * sp.D * DF; const air = this.jump > 0.03 || !!free;
    for (let i = 0; i < 4; i++) {
      const l = this.leg[i], fr = LEG[i].f, s = LEG[i].s, zs = s === 'L' ? -1 : 1; let p = fract(ph - this.offs[i]); const splay = fr ? 0.074 : 0.076, hx = fr ? 0.185 : -0.285; const zoff = splay * lerp(1, fr ? 0.72 : 0.92, g * fast);
      // where this paw should land, in the world, ahead of its girdle
      const land = (rem) => { const ax = hx + sl * 0.5 + (fr ? 0.02 : 0.035) * g; _v.set(ax * S + u * rem, 0, zoff * zs * S); const X = x + _v.x * cy - _v.z * sy, Z = z + _v.x * sy + _v.z * cy; return [X, Z]; };
      if (!l.init) { const q = land(0); l.init = true; l.px = q[0] - cy * sl * 0.5; l.pz = q[1] - sy * sl * 0.5; l.py = ground(l.px, l.pz); l.lx = l.px; l.lz = l.pz; l.ly = l.py; l.down = true; }
      const stance = !air && (walk || p < DF); let tx, tyy, tz, sw = 0;
      if (stance) {
        if (!l.down) { l.down = true; const q = land(0); l.px = lerp(l.x, q[0], 0); l.pz = lerp(l.z, q[1], 0); l.py = ground(l.px, l.pz); this.events.push({ t: 'paw', leg: i, x: l.px, z: l.pz, y: l.py, yaw, v: u, f: fr }); }
        tx = l.px; tz = l.pz; tyy = l.py; l.contact = 1; this.nDown++; if (walk) { const q = land(0); q[0] -= cy * sl * 0.5; q[1] -= sy * sl * 0.5; const d = Math.hypot(q[0] - l.px, q[1] - l.pz); if (d > 0.09) { l.px = damp(l.px, q[0], 12, dt); l.pz = damp(l.pz, q[1], 12, dt); l.py = ground(l.px, l.pz); } }
      } else {
        if (l.down) { l.down = false; l.lx = l.px; l.ly = l.py; l.lz = l.pz; }
        l.contact = 0; sw = air ? sat(0.35 + 0.3 * Math.sin(this.time * 4 + i)) : (p - DF) / (1 - DF); const rem = (1 - sw) * (1 - DF) * sp.D, q = land(air ? 0 : rem); const e = air ? 1 : sw * sw * (3 - 2 * sw) * 0.55 + smooth(0.02, 0.98, sw) * 0.45;
        const gx = lerp(l.lx, q[0], e), gz = lerp(l.lz, q[1], e), ly = lerp(l.ly, ground(q[0], q[1]), e); const hgt = lerp(0.085, fr ? 0.215 : 0.185, g * lerp(0.6, 1, fast)) * S * lerp(0.35, 1, sat(u / 3)); const arc = Math.pow(Math.sin(Math.PI * Math.pow(sw, fr ? 0.72 : 0.80)), 1.15);
        tx = gx; tz = gz; tyy = Math.max(ly + hgt * arc, ground(gx, gz) + 0.004); if (air) { const fx = fr ? 0.24 : -0.44, fy = fr ? 0.17 : 0.19; if (free) { const L4 = free.legs[i]; sw = fr ? 0.84 : 0.60; if (L4.w) _v.set(L4.x, L4.y, L4.z); else _v.set(L4.x, L4.y, L4.z || zoff * zs).applyMatrix4(_m1); l.down = false; l.lx = _v.x; l.ly = _v.y; l.lz = _v.z; l.px = _v.x; l.pz = _v.z; l.py = _v.y; } else _v.set(fx, fy, zoff * zs).applyMatrix4(_m1); tx = _v.x; tyy = _v.y; tz = _v.z; }
      }
      l.x = tx; l.y = tyy; l.z = tz; l.sw = sw; this.curSt = stance; this.cur = i; _v.set(tx, tyy, tz).applyMatrix4(_m2); // paw target in root space
      const pwx = _v.x, pwy = _v.y, pwz = _v.z; fr ? this.fore(s, zs, pwx, pwy, pwz, stance, sw, p / DF, g) : this.hind(s, zs, pwx, pwy, pwz, stance, sw, p / DF, g);
    }
    // where the harness pulls and the muzzle is, in the world
    this.tugW = (this.tugW || V3()).set(-0.35, 0.555, 0).sub(_a.set(...DOG_BONES[DB.pelvis].p)).applyQuaternion(W[DB.pelvis]).add(P[DB.pelvis]).applyMatrix4(_m1);
    this.neckW = (this.neckW || V3()).set(0.03, -0.02, 0).applyQuaternion(W[DB.neck1]).add(P[DB.neck1]).applyMatrix4(_m1);
    this.muzW = (this.muzW || V3()).set(0.21, 0.02, 0).applyQuaternion(W[DB.head]).add(P[DB.head]).applyMatrix4(_m1); this.headFwd = (this.headFwd || V3()).set(1, 0, 0).applyQuaternion(W[DB.head]).applyQuaternion(root.quaternion);
  }
  seg(name, parentName, dir, rest, plane) { // orient one bone so its rest direction points along dir, keeping the hinge axis
    const i = DB[name], pr = DB[parentName]; const mk = (d, m) => { _b.copy(plane).addScaledVector(d, -plane.dot(d)).normalize(); _c.crossVectors(_b, d); m.makeBasis(d, _c, _b); return m; };
    _q2.setFromRotationMatrix(mk(dir, _m3)); const pz = plane; _bz.copy(ZAX).addScaledVector(rest, -ZAX.dot(rest)).normalize(); _c.crossVectors(_bz, rest); _m4.makeBasis(rest, _c, _bz); _q1.setFromRotationMatrix(_m4).invert(); _q2.multiply(_q1);
    this.wq[i].copy(_q2); this.b.bones[i].quaternion.copy(this.wq[pr]).invert().multiply(_q2);
  }
  joint(name, parentName) { const i = DB[name], pr = DB[parentName]; return this.wp[i].copy(this.b.bones[i].position).applyQuaternion(this.wq[pr]).add(this.wp[pr]); }
  two(A, Tq, l1, l2, sign, plane, K) { // middle joint of a 2-bone limb in the given plane
    _d.copy(Tq).sub(A); let d = _d.length(); const mx = (l1 + l2) * 0.9985; if (d > mx) { if (this.curSt) { this.reachErr = Math.max(this.reachErr, d - mx); this.errLeg[this.cur] = Math.max(this.errLeg[this.cur], d - mx); } Tq.copy(A).addScaledVector(_d, mx / d); _d.copy(Tq).sub(A); d = mx; } const mn = Math.abs(l1 - l2) * 1.05 + 0.01; if (d < mn) d = mn; _d.normalize();
    const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), h = l1 * Math.sqrt(1 - c * c); _n.crossVectors(plane, _d).normalize(); return K.copy(A).addScaledVector(_d, l1 * c).addScaledVector(_n, h * sign);
  }
  fore(s, zs, x, y, z, st, sw, sp, g) {
    const lean = clamp((x - 0.17) * 1.35, -0.75, 0.75), up = st ? 0 : Math.sin(Math.PI * sw); // scapula swings with the paw: a third of the stride comes from it
    { const i = DB['scap' + s]; this.b.bones[i].position.x = DOG_BONES[i].p[0] - DOG_BONES[DB.chest].p[0] + lean * 0.05; this.joint('scap' + s, 'chest'); _e.set(0, 0, lean * 0.55 + up * 0.15, 'ZYX'); _q1.setFromEuler(_e); this.b.bones[i].quaternion.copy(_q1); this.wq[i].copy(this.wq[DB.chest]).multiply(_q1); }
    const A = this.joint('hum' + s, 'scap' + s); _pl.set(0, (y - A.y) * 0 + 0.0, 1).applyQuaternion(this.wq[DB.chest]).normalize();
    // pastern: near vertical with a little give at mid-stance; folds back through the swing
    const fold = st ? -0.10 + 0.34 * smooth(0.35, 1.0, sp) + lean * -0.35 : lerp(0.55, -0.12, smooth(0.45, 0.95, sw)) + 1.30 * Math.pow(up, 1.1) * smooth(1.0, 0.45, sw); const ang = -fold - this.pitch * 0.5;
    const ml = 0.083; _p1.set(-Math.sin(ang) * -1, 0, 0); const dx = Math.sin(ang), dy = Math.cos(ang); const Tq = _t.set(x + dx * ml - 0.012, y + dy * ml + 0.036 - 0.004, z); Tq.x -= 0.0; const K = this.two(A, Tq, 0.1524, 0.2005, -1, _pl, _k);
    this.dirSeg('hum' + s, 'scap' + s, A, K, FR.hum); this.wp[DB['rad' + s]].copy(K); this.dirSeg('rad' + s, 'hum' + s, K, Tq, FR.rad); this.wp[DB['met' + s]].copy(Tq); _dd.set(-dx, -dy, 0).normalize(); this.seg('met' + s, 'rad' + s, _dd, FR.met, _pl);
    const toe = st ? this.pitch - this.pitT - 0.10 + smooth(0.72, 1.0, sp) * -0.6 : lerp(-0.80, 0.12, smooth(0.35, 0.9, sw)); this.joint('paw' + s, 'met' + s); _dd.set(Math.cos(toe), Math.sin(toe), 0); this.seg('paw' + s, 'met' + s, _dd, FR.paw, _pl);
  }
  hind(s, zs, x, y, z, st, sw, sp, g) {
    const A = this.joint('fem' + s, 'pelvis'); _pl.set(0, 0, 1).applyQuaternion(this.wq[DB.pelvis]).normalize(); const up = st ? 0 : Math.sin(Math.PI * sw), lean = clamp((x - A.x) * 1.0, -0.6, 0.6);
    // hock line is prescribed by phase, so the three-link leg has one answer
    const a = st ? lerp(-0.10, 0.62, smooth(0.0, 1.0, sp)) - lean * 0.25 : lerp(0.62, -0.10, smooth(0.10, 0.92, sw)) + 0.62 * Math.pow(up, 1.2) * smooth(0.95, 0.3, sw); const ml = 0.121; const dx = -Math.sin(a), dy = Math.cos(a);
    const Tq = _t.set(x - 0.018 + dx * ml, y + 0.036 + dy * ml, z), K = this.two(A, Tq, 0.1870, 0.2196, 1, _pl, _k); this.dirSeg('fem' + s, 'pelvis', A, K, FR.fem); this.wp[DB['tib' + s]].copy(K); this.dirSeg('tib' + s, 'fem' + s, K, Tq, FR.tib); this.wp[DB['hok' + s]].copy(Tq); _dd.set(-dx, -dy, 0).normalize(); this.seg('hok' + s, 'tib' + s, _dd, FR.hok, _pl);
    const toe = st ? this.pitch - this.pitT - 0.10 + smooth(0.70, 1.0, sp) * -0.7 : lerp(-1.0, 0.15, smooth(0.35, 0.9, sw)); this.joint('hpw' + s, 'hok' + s); _dd.set(Math.cos(toe), Math.sin(toe), 0); this.seg('hpw' + s, 'hok' + s, _dd, FR.hpw, _pl);
  }
  dirSeg(n, p, A, B, rest) { _dd.copy(B).sub(A).normalize(); this.seg(n, p, _dd, rest, _pl); }
  wrap(a) { return a; }
}
const _m3 = new THREE.Matrix4(), _m4 = new THREE.Matrix4(), _bz = V3(), ZAX = V3(0, 0, 1), _d = V3(), _n = V3(), _pl = V3(), _p1 = V3(), _t = V3(), _k = V3(), _dd = V3();
const FR = (() => { const d = (a, b) => { const A = DOG_BONES[DB[a]].p, B = b.length === 3 && typeof b[0] === 'number' ? b : DOG_BONES[DB[b]].p; return V3(B[0] - A[0], B[1] - A[1], 0).normalize(); }; return { hum: d('humR', 'radR'), rad: d('radR', 'metR'), met: d('metR', 'pawR'), paw: V3(1, 0, 0), fem: d('femR', 'tibR'), tib: d('tibR', 'hokR'), hok: d('hokR', 'hpwR'), hpw: V3(1, 0, 0) }; })();
