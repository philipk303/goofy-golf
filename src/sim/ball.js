// Ball physics. A Sim owns one moving ball on one compiled level.
import { inLayer, layerHeight, BALL_R, CUP_R } from './level.js';
import { inAny } from './shapes.js';
export const DT = 1 / 120, MAX_SPEED = 15;
const ROLL = 2.3, STEP_UP = 0.3;
const SURF = { grass: 1, ice: 0.28, sand: 3.4, syrup: 4.2, carpet: 1.35 };
export const powerToSpeed = p => 0.8 + Math.pow(Math.max(0, Math.min(1, p)), 1.25) * (MAX_SPEED - 0.8);

export class Sim {
  constructor(level) { this.lv = level; this.t = 0; this.events = []; this.quiet = false; this.reset(); }
  reset() {
    const t = this.lv.tee;
    Object.assign(this, { x: t.x, y: t.y, z: t.z, vx: 0, vy: 0, vz: 0, air: false, ride: null, done: true, holed: false, oob: false, still: 0, T: 0, plat: -1, hidden: false, cool: 0 });
    this.knocked = new Set(); this.inside = new Set(); this.lastSafe = this.save();
  }
  emit(type, a) { if (!this.quiet) this.events.push({ type, ...a }); }
  offset(L) { return L.move ? L.move(this.t) : [0, 0, 0]; }
  tilt(L) { return L.tilt.fn(this.t); }
  /** Platform-local coordinates, so a resting ball travels with ferries and turntables. */
  toLocal(L) {
    if (L.turn) { const a = -L.turn.w * this.t, c = Math.cos(a), s = Math.sin(a), x = this.x - L.turn.x, z = this.z - L.turn.z; return { x: x * c - z * s, y: this.y, z: x * s + z * c }; }
    const o = this.offset(L); return { x: this.x - o[0], y: this.y - o[1], z: this.z - o[2] };
  }
  toWorld(p) {
    const L = this.lv.layers[p.plat]; if (!L) return p;
    if (L.turn) { const a = L.turn.w * this.t, c = Math.cos(a), s = Math.sin(a); return { x: L.turn.x + p.x * c - p.z * s, y: p.y, z: L.turn.z + p.x * s + p.z * c }; }
    const o = this.offset(L); return { x: p.x + o[0], y: p.y + o[1], z: p.z + o[2] };
  }
  /** Rest position; local to the platform if the ball sits on a moving one. */
  save() {
    if (this.plat >= 0) return { ...this.toLocal(this.lv.layers[this.plat]), plat: this.plat };
    return { x: this.x, y: this.y, z: this.z, plat: -1 };
  }
  load(p) {
    this.plat = p.plat ?? -1; const q = this.toWorld(p); this.x = q.x; this.y = q.y; this.z = q.z; this.vx = this.vy = this.vz = 0;
    Object.assign(this, { air: false, ride: null, done: true, holed: false, oob: false, still: 0, T: 0, hidden: false });
    this.rest = { ...p }; this.settle();
  }
  /** While waiting for a shot the ball stays glued to whatever it sits on. */
  settle() {
    if (this.plat >= 0) { const q = this.toWorld(this.rest); this.x = q.x; this.y = q.y; this.z = q.z; }
    const g = this.ground(); if (g) this.y = g.h + BALL_R;
  }
  shoot(dx, dz, speed) {
    this.lastSafe = this.save();
    const l = Math.hypot(dx, dz) || 1; this.vx = dx / l * speed; this.vz = dz / l * speed; this.vy = 0;
    Object.assign(this, { done: false, holed: false, oob: false, still: 0, T: 0, cool: 0, air: false, mark: null });
    this.knocked.clear(); this.inside.clear(); this.emit('putt', { speed });
  }
  ground(x = this.x, z = this.z, y = this.y) {
    let best = null, bh = -1e9;
    for (const L of this.lv.layers) {
      let px = x, pz = z, oy = 0;
      if (L.move) { const o = L.move(this.t); px -= o[0]; pz -= o[2]; oy = o[1]; }
      if (!inLayer(L, px, pz)) continue;
      let h = layerHeight(L, px, pz) + oy, s = null;
      if (L.tilt) { s = this.tilt(L); h += s[0] * (px - L.tilt.x) + s[1] * (pz - L.tilt.z); }
      if (h > bh && h <= y - BALL_R + STEP_UP) { bh = h; best = { L, h, px, pz, s }; }
    }
    return best;
  }
  grad(g) {
    const { L, px, pz, s } = g; let gx = 0, gz = 0;
    if (!L.flat) {
      const e = 0.04; gx = (layerHeight(L, px + e, pz) - layerHeight(L, px - e, pz)) / (2 * e); gz = (layerHeight(L, px, pz + e) - layerHeight(L, px, pz - e)) / (2 * e);
      gx = Math.max(-1.5, Math.min(1.5, gx)); gz = Math.max(-1.5, Math.min(1.5, gz));
    }
    if (s) { gx += s[0]; gz += s[1]; }
    return [gx, gz];
  }
  step() {
    const dt = DT, lv = this.lv; this.t += dt; if (this.done) return;
    this.T += dt; if (this.cool > 0) this.cool -= dt;
    if (this.ride) return this.stepRide(dt);
    const old = this.t - dt;
    const late = this.T > 13 ? 1 + (this.T - 13) * 0.6 : 1;
    let g = this.air ? null : this.ground(), belt = false;
    if (g && g.L.move) { // carried by the platform
      const a = g.L.move(old), b = g.L.move(this.t); this.x += b[0] - a[0]; this.z += b[2] - a[2]; this.y += b[1] - a[1];
    }
    let ax = 0, az = 0;
    if (g) {
      let fr = ROLL * (SURF[g.L.surf] ?? 1), sx = 0, sz = 0;
      const [gx, gz] = this.grad(g); ax = -lv.g * gx; az = -lv.g * gz;
      if (g.L.turn && this.T < 16) { const w = g.L.turn.w; sx = -w * (this.z - g.L.turn.z); sz = w * (this.x - g.L.turn.x); belt = true; }
      for (const zn of lv.zones) {
        const b = zn.bb; if (this.x < b[0] || this.x > b[2] || this.z < b[1] || this.z > b[3] || !inAny(zn.shapes, this.x, this.z)) continue;
        if (zn.y !== undefined && Math.abs(this.y - BALL_R - zn.y) > 0.6) continue;
        if (zn.surf) fr = ROLL * SURF[zn.surf];
        if (this.T < 16) {
          if (zn.belt) { const v = typeof zn.belt === 'function' ? zn.belt(this.t) : zn.belt; sx += v[0]; sz += v[1]; belt = belt || !!(v[0] || v[1]); }
          if (zn.force) { const f = typeof zn.force === 'function' ? zn.force(this.t, this.x, this.z) : zn.force; ax += f[0]; az += f[1]; }
          if (zn.boost && !(this.boosted === zn && this.cool > 0)) { this.vx = zn.boost[0]; this.vz = zn.boost[1]; this.boosted = zn; this.cool = 0.4; this.emit('boost', {}); }
        }
      }
      if (this.T < 15) for (const w of lv.wells) {
        const dx = w.x - this.x, dz = w.z - this.z, d = Math.hypot(dx, dz);
        if (d < w.r && d > 0.05) { const f = w.force * (1 - d / w.r); ax += dx / d * f; az += dz / d * f; }
      }
      const cx = lv.cup.x - this.x, cz = lv.cup.z - this.z, cd = Math.hypot(cx, cz), onCup = g.L === lv.cupLayer;
      const v0 = Math.hypot(this.vx, this.vz);
      if (onCup && cd < 1.0 && v0 < 2.4) { ax += cx / cd * 3.2; az += cz / cd * 3.2; }
      // surface-relative friction
      let rx = this.vx - sx, rz = this.vz - sz; const rv = Math.hypot(rx, rz);
      if (belt) { const k = Math.min(1, 3.2 * dt); this.vx -= rx * k; this.vz -= rz * k; }
      else {
        const dec = (fr + 0.22 * rv * (fr / ROLL)) * late * dt, am = Math.hypot(ax, az);
        if (rv < 0.12 && am < fr * late) { this.vx = this.vz = 0; ax = az = 0; }
        else if (rv > 0) { const k = Math.max(0, 1 - dec / rv); this.vx *= k; this.vz *= k; }
      }
      this.vx += ax * dt; this.vz += az * dt;
      const v = Math.hypot(this.vx, this.vz); if (v > 17) { this.vx *= 17 / v; this.vz *= 17 / v; }
      if (onCup && cd < CUP_R && v < 6) { this.holed = true; this.done = true; this.emit('cup', {}); return; }
      if (onCup && cd < CUP_R && this.cool <= 0) { this.vx *= .85; this.vz *= .85; this.cool = .3; this.emit('lip', {}); }
      if (!this.mark || this.T - this.mark[2] > 0.6 || this.T < this.mark[2]) { if (this.mark && this.T > this.mark[2] && this.T > 1 && !g.L.move && !g.L.turn && Math.hypot(this.x - this.mark[0], this.z - this.mark[1]) < 0.05) return this.stop(g); this.mark = [this.x, this.z, this.T]; }
      if (g.L.turn && this.T > 1.2 && Math.hypot(this.vx - sx, this.vz - sz) < 0.5) { this.still += dt; if (this.still > 0.35) return this.stop(g); }
      else if (v < 0.09 && !belt) { this.still += dt; if (this.still > 0.25) return this.stop(g); } else this.still = 0;
    } else this.vy -= lv.g * dt;
    this.x += this.vx * dt; this.z += this.vz * dt;
    if (g) {
      const n = this.ground();
      const free = this.y + this.vy * dt - lv.g * dt * dt;
      if (n && n.h + BALL_R >= free - 0.03) { const ny = n.h + BALL_R; this.vy = Math.max(-6, Math.min(6, (ny - this.y) / dt)); this.y = ny; if (!n.L.dyn && n.L.flat) this.vy = 0; }
      else { this.air = true; this.y = free; this.airY = this.y; }
    } else {
      this.y += this.vy * dt;
      const n = this.ground();
      if (n && this.vy < 0.01 && this.y < n.h + BALL_R + 0.005) {
        const [gx, gz] = this.grad(n), hit = -(this.vy - (gx * this.vx + gz * this.vz));
        this.y = n.h + BALL_R;
        if (hit > 1.6) {
          this.vy = Math.max(hit * 0.38, 0); this.vx += gx * -hit * .3; this.vz += gz * -hit * .3; this.vx *= .93; this.vz *= .93; this.emit('land', { speed: hit });
        } else { this.air = false; this.vy = 0; }
      }
    }
    this.collide();
    for (const r of lv.rides) {
      if (this.cool > 0 && this.lastRide === r.i) continue;
      const p = r.path[0], dx = this.x - p[0], dz = this.z - p[2], ry = r.y ?? p[1];
      if (dx * dx + dz * dz < r.r * r.r && Math.abs(this.y - ry) < 0.9 && (!r.when || r.when(this.t))) {
        this.ride = { i: r.i, d: 0, wait: r.wait || 0, from: [this.x, this.y, this.z], u: 0 }; this.air = false; this.emit('ride', { id: r.id, snd: r.snd, say: r.say }); return;
      }
    }
    for (const tr of lv.triggers) {
      const inn = inAny(tr.shapes, this.x, this.z) && (tr.y === undefined || Math.abs(this.y - BALL_R - tr.y) < 0.6);
      if (inn && !this.inside.has(tr.i)) { this.inside.add(tr.i); this.emit('trigger', { id: tr.id, say: tr.say, note: tr.note }); } else if (!inn && tr.multi) this.inside.delete(tr.i);
    }
    if (this.y < lv.killY) { this.oob = true; this.done = true; this.emit('splash', { x: this.x, z: this.z }); return; }
    if (this.T > 30) { const q = this.ground(); if (q && !this.air) this.stop(q); else { this.oob = true; this.done = true; } }
  }
  stop(g) { this.vx = this.vy = this.vz = 0; this.done = true; this.plat = g?.L.move || g?.L.turn ? g.L.i : -1; this.rest = this.save(); this.emit('stop', {}); }
  stepRide(dt) {
    const rd = this.ride, r = this.lv.rides[rd.i];
    if (rd.wait > 0) { rd.wait -= dt; const p = r.path[0], k = .12; this.x += (p[0] - this.x) * k; this.y += (p[1] - this.y) * k; this.z += (p[2] - this.z) * k; this.hidden = !!r.hide; if (rd.wait <= 0 && r.snd2) this.emit('sfx', { snd: r.snd2 }); return; }
    const sp = typeof r.speed === 'function' ? r.speed(rd.d / r.curve.len) : r.speed;
    rd.d += sp * dt; rd.u = Math.min(1, rd.d / r.curve.len);
    const h = r.hide; this.hidden = h === true ? true : Array.isArray(h) ? rd.u >= h[0] && rd.u <= h[1] : false;
    const p = r.curve.at(rd.d), k = Math.min(1, rd.d / 0.5);
    this.x = rd.from[0] + (p[0] - rd.from[0]) * k; this.y = rd.from[1] + (p[1] - rd.from[1]) * k; this.z = rd.from[2] + (p[2] - rd.from[2]) * k;
    if (rd.u >= 1) {
      this.ride = null; this.hidden = false; this.lastRide = r.i; this.cool = 1; this.vx = r.out[0]; this.vz = r.out[1]; this.vy = r.up || 0;
      this.air = true; this.inside.clear(); this.emit('rideEnd', { id: r.id, say: r.sayEnd });
    }
  }
  collide() {
    const lv = this.lv;
    const list = lv.grid.get(Math.floor(this.x / 2) * 1000 + Math.floor(this.z / 2));
    if (list) for (const w of list) if (!(w.post !== undefined && this.knocked.has(w.post))) this.hit(w, w.x1, w.z1, w.x2, w.z2, 0, 0);
    for (const w of lv.dynWalls) {
      const o = w.L.move ? w.L.move(this.t) : [0, 0, 0], q = w.L.move ? w.L.move(this.t - DT) : o;
      let y = o[1]; if (w.L.tilt) { const s = this.tilt(w.L); y += s[0] * (w.x1 - w.L.tilt.x) + s[1] * (w.z1 - w.L.tilt.z); }
      this.hit(w, w.x1 + o[0], w.z1 + o[2], w.x2 + o[0], w.z2 + o[2], (o[0] - q[0]) / DT, (o[2] - q[2]) / DT, y);
    }
    for (const m of lv.movers) {
      if (m.on && !m.on(this.t)) continue;
      const s = m.seg(this.t), p = m.seg(this.t - DT);
      this.hit(m, s[0], s[1], s[2] ?? s[0], s[3] ?? s[1], 0, 0, 0, s, p);
    }
  }
  hit(w, x1, z1, x2, z2, wx, wz, oy = 0, s, p) {
    if (this.y - BALL_R * .6 > (w.y1 ?? 1.2) + oy || this.y + BALL_R < (w.y0 ?? -.5) + oy) return;
    const ex = x2 - x1, ez = z2 - z1, l2 = ex * ex + ez * ez; const f = l2 ? Math.max(0, Math.min(1, ((this.x - x1) * ex + (this.z - z1) * ez) / l2)) : 0;
    let nx = this.x - x1 - ex * f, nz = this.z - z1 - ez * f; const d = Math.hypot(nx, nz), R = w.r + BALL_R;
    if (d >= R) return;
    if (d < 1e-6) { nx = 1; nz = 0; } else { nx /= d; nz /= d; }
    if (s) { const a = s, b = p, k = 1 - f; wx = ((a[0] - b[0]) * k + ((a[2] ?? a[0]) - (b[2] ?? b[0])) * f) / DT; wz = ((a[1] - b[1]) * k + ((a[3] ?? a[1]) - (b[3] ?? b[1])) * f) / DT; if (Math.hypot(wx, wz) > 25) wx = wz = 0; }
    this.x += nx * (R - d); this.z += nz * (R - d);
    const vn = (this.vx - wx) * nx + (this.vz - wz) * nz; if (vn >= 0) return;
    if (w.knock) { this.knocked.add(w.post); this.vx += nx * -vn * .25; this.vz += nz * -vn * .25; this.emit('knock', { post: w.post, x: x1, z: z1, vx: -nx, vz: -nz, left: this.lv.posts.filter(q => q.knock && !this.knocked.has(q.i)).length }); return; }
    const b = w.bounce ?? 0.7; this.vx -= (1 + b) * vn * nx; this.vz -= (1 + b) * vn * nz;
    if (w.kick) { this.vx += nx * w.kick; this.vz += nz * w.kick; }
    if (vn < -0.35) this.emit(b > 1 || w.kick ? 'boing' : 'wall', { speed: -vn, post: w.post, id: w.id, say: w.say, x: this.x, z: this.z });
  }
}
