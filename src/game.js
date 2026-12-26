// 3D game view: camera, input, running the shot, and replaying other players' shots.
import * as THREE from 'three';
import { compile, BALL_R } from './sim/level.js';
import { Sim, DT, powerToSpeed } from './sim/ball.js';
import { World } from './render/world.js';
import { BallView } from './render/ball.js';
import { mat } from './render/kit.js';
import { sfx, note } from './audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V3 = THREE.Vector3, ease = t => t * t * (3 - 2 * t);
const angDiff = (a, b) => { let d = (a - b) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return d; };
const OUT = new THREE.MeshBasicMaterial({ color: '#2d2350', side: THREE.BackSide });
export class Game {
  constructor(canvas, pad, hooks) {
    this.canvas = canvas; this.pad = pad; this.h = hooks; this.mode = 'none'; this.balls = new Map(); this.players = []; this.style = 'pull'; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 1;
    this.pr = Math.min(devicePixelRatio || 1, 2); this.cam = new THREE.PerspectiveCamera(55, 1, .1, 220); this.look = new V3(); this.yaw = 0; this.pitch = .52; this.zoom = 1; this.power = 0; this.slow = 0;
    this.dots = Array.from({ length: 16 }, (_, i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(.082 * (1 - i * .035), 10, 8), mat({ c: '#ffffff', flat: true, op: .95 })); d.renderOrder = 5; const o = new THREE.Mesh(d.geometry, OUT); o.scale.setScalar(1.32); d.add(o); return d; });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.34, .43, 32), new THREE.MeshBasicMaterial({ color: '#ff3f8e', transparent: true, opacity: .9, depthWrite: false, side: 2 })); this.ring.rotation.x = -Math.PI / 2;
    this.bits = []; this.input(); this.resize(); let tall = innerWidth < innerHeight; addEventListener('resize', () => { this.resize(); if (tall !== innerWidth < innerHeight) { tall = !tall; this.drop?.(); } }); /* turning the phone cancels a half-made putt */ this.last = performance.now();
    const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; if (this.world && !document.hidden) { this.adapt(dt); this.frame(this.frozen ? 0 : dt); } }; requestAnimationFrame(loop);
    // keep simulating my own shot if the tab is hidden, so friends are not left waiting
    setInterval(() => { if (document.hidden && !this.frozen && this.mode === 'shot') { for (let i = 0; i < 60; i++) this.advance(1 / 60); } }, 1000);
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 64 : 50; this.cam.updateProjectionMatrix(); }
  adapt(dt) { this.slow += dt > .03 ? 1 : -1; this.slow = clamp(this.slow, 0, 90); if (this.slow >= 90) { this.slow = 0; if (this.pr > 1) { this.pr = Math.max(1, this.pr - .35); this.resize(); } else if (this.r.shadowMap.enabled && this.world) { this.r.shadowMap.enabled = false; this.world.sun.castShadow = false; } else if (this.pr > .7) { this.pr = .7; this.resize(); } } }
  load(course, idx, players) {
    this.world?.dispose(); for (const b of this.balls.values()) b.remove(); this.balls.clear(); this.bits = [];
    this.lv = compile(course.holes[idx]); this.sim = new Sim(this.lv); this.ghost = new Sim(this.lv); this.ghost.quiet = true; this.world = new World(course, this.lv); this.world.words = this.h.words; if (!this.r.shadowMap.enabled) this.world.sun.castShadow = false;
    this.world.scene.add(this.ring, ...this.dots); this.dots.forEach(d => d.visible = false); this.ring.visible = false; this.players = players || []; for (const p of this.players) { const b = new BallView(p.skin, BALL_R); b.addTo(this.world.scene); b.o.visible = false; this.balls.set(p.id, b); }
    this.frames = null; this.pending = null; this.active = null; this.over = false; this.yaw = 0; this.after = null;
    this.world.update(0, .016, this.sim, null);
  }
  attract(course, idx) { this.load(course, idx); this.mode = 'attract'; this.at = 0; }
  intro(done) { const t = this.lv.tee, c = this.lv.cup; this.mode = 'intro'; this.it = 0; this.iDur = this.calm ? .1 : 3.4; this.iDone = done; this.a = new V3(c.x, c.y, c.z); this.b = new V3(t.x, t.y, t.z); }
  skipIntro() { if (this.mode === 'intro') this.it = Math.max(this.it, this.iDur - .25); }
  update(players) { this.players = players; }
  /** Straight-line distance from a player's resting ball to the cup, following moving platforms. */
  toCup(p) { const q = p.pos ? this.sim.toWorld(p.pos) : this.lv.tee, c = this.lv.cup; return Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z); }
  place(p) { const b = this.balls.get(p.id); if (!b) return; const show = !p.done && p.pos && p.id !== this.active; b.o.visible = !!show; if (show) { const q = this.sim.toWorld(p.pos); b.setFx(p.pos.fx); b.set(q.x, q.y, q.z, false, .016); b.hist.length = 0; } }
  turn(id, mine) {
    const p = this.players.find(q => q.id === id); if (!p) return; this.active = id; this.mine = mine; for (const q of this.players) this.place(q);
    for (const d of this.lv.knobDefs) this.lv.knobs[d.id] = p.pos?.kn?.[d.id] ?? d.init ?? 0;
    this.sim.load(p.pos || { ...this.lv.tee, plat: -1 }); const b = this.balls.get(id); b.o.visible = true; b.hist.length = 0; b.o.position.set(this.sim.x, this.sim.y, this.sim.z);
    const c = this.lv.cup; this.yaw = p.pos ? Math.atan2(c.x - this.sim.x, c.z - this.sim.z) : 0; this.power = 0; this.over = false; this.world.resetPins(); this.frames = null; this.settledAt = undefined; this.heldCup = false; this.yawT = undefined; this.mode = mine ? 'aim' : 'watch'; this.pad.classList.toggle('on', mine); this.h.power(0);
  }
  /** Adjust a contraption. Refuses a change that would pull the floor out from under the ball. */
  setKnob(id, v) { const k = this.lv.knobs, old = k[id]; if (this.mode !== 'aim' || old === v) return false; k[id] = v; if (!this.sim.ground()) { k[id] = old; return null; } this.aimT = 0; sfx('squeak'); return true; }
  act() { if (this.mode === 'shot' && this.sim.act()) { sfx('click'); return true; } return false; }
  fxColor() { const s = this.sim; let c, d = 1e9; for (const z of this.lv.zones) if (z.fx === s.fx && z.look) for (const p of z.shapes[0]) { const q = Math.hypot(p[0] - s.x, p[1] - s.z); if (q < d) { d = q; c = z.look; } } return c; }
  /** A menu covers the game: ignore input, drop a half-made putt, and (offline) stop the clock. */
  pause(on, freeze) { this.blocked = on; this.frozen = on && !!freeze; if (on) { this.drop?.(); this.keys = {}; if (this.mode === 'aim' && this.power) { this.power = 0; this.h.power(0); } } }
  idle() { this.mode = 'idle'; this.pad.classList.remove('on'); this.dots.forEach(d => d.visible = false); this.ring.visible = false; }

  // ---------- input ----------
  input() {
    const pts = new Map(); let pinch = 0, pull = null;
    const pullStart = e => { const full = Math.min(150, innerHeight * .19); pull = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: this.yaw, low: 0, tr: [], range: clamp(innerHeight - e.clientY - 14, 72, full) }; /* full power is always reachable before the finger runs off the screen */ this.pad.classList.add('grab'); sfx('squeak'); };
    const pullMove = e => {
      const dx = e.clientX - pull.x, dy = e.clientY - pull.y, knob = this.pad.firstElementChild, range = pull.range;
      pull.tr.push([performance.now(), e.clientX, e.clientY]); if (pull.tr.length > 12) pull.tr.shift();
      knob.style.transform = `translate(${clamp(dx, -46, 46) * .5}px, ${clamp(dy, -46, 110) * .55}px)`;
      if (this.style === 'swing') { const back = clamp(dy / range, 0, 1); pull.low = Math.max(pull.low, back); this.power = back; if (pull.low > .12 && dy < -12) { const a = pull.tr[0], b = pull.tr[pull.tr.length - 1]; const i = pull.tr.findLastIndex((q, i, A) => i && q[2] > A[i - 1][2]); const s = pull.tr[Math.max(0, i)] || a, dt = Math.max(16, b[0] - s[0]), sp = Math.hypot(b[1] - s[1], b[2] - s[2]) / dt; const pw = clamp(pull.low * clamp(.45 + sp * .42, .4, 1.25), .04, 1); const slice = clamp(Math.atan2(b[1] - s[1], s[2] - b[2]) * .35, -.22, .22); this.yaw -= slice; pullEnd(false); this.shoot(pw); } }
      else { this.power = clamp((Math.hypot(Math.max(0, dy), dx * .35) - 8) / range, 0, 1); this.yaw = pull.yaw + clamp(dx, -120, 120) * .0035; }
      this.h.power(this.power);
    };
    const pullEnd = fire => { if (!pull) return; pull = null; this.pad.classList.remove('grab'); this.pad.firstElementChild.style.transform = ''; const p = this.power; if (fire && this.style === 'pull' && p > .04) this.shoot(p); else if (this.mode === 'aim') { this.power = 0; this.h.power(0); } }; this.drop = () => pullEnd(false); addEventListener('blur', this.drop);
    this.pad.addEventListener('pointerdown', e => { if (this.mode !== 'aim' || this.blocked || pull || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); this.pad.setPointerCapture(e.pointerId); pullStart(e); });
    this.pad.addEventListener('pointermove', e => { if (pull?.id === e.pointerId) pullMove(e); }); this.pad.addEventListener('pointerup', e => { if (pull?.id === e.pointerId) pullEnd(true); }); this.pad.addEventListener('pointercancel', e => { if (pull?.id === e.pointerId) pullEnd(false); });
    const cv = this.canvas;
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button) return; if (this.mode === 'intro') { if (this.it > .5) this.skipIntro(); return; } if (this.act()) return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.mode === 'aim' && !pull && pts.size === 1) { const s = new V3(this.sim.x, this.sim.y, this.sim.z).project(this.cam), x = (s.x + 1) / 2 * innerWidth, y = (1 - s.y) / 2 * innerHeight; if (Math.hypot(e.clientX - x, e.clientY - y) < 44) pullStart(e); }
    });
    cv.addEventListener('pointermove', e => {
      if (pull?.id === e.pointerId) return pullMove(e); const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1];
      if (pts.size === 2) { const o = [...pts.entries()].find(([k]) => k !== e.pointerId)[1], d = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (pinch) this.zoom = clamp(this.zoom * pinch / d, .6, 2); pinch = d; }
      else { const k = Math.min(1, .35 + Math.abs(dx) / 14); this.yaw += dx * .0062 * k * (e.pointerType === 'mouse' ? .8 : 1); this.pitch = clamp(this.pitch + dy * .004, .18, 1.25); this.over = false; }
      p[0] = e.clientX; p[1] = e.clientY;
    });
    const up = e => { if (pull?.id === e.pointerId) pullEnd(e.type === 'pointerup'); pts.delete(e.pointerId); pinch = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom = clamp(this.zoom * (1 + e.deltaY * .001), .6, 2); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; let near = false; if (this.mode === 'aim') { const s = new V3(this.sim.x, this.sim.y, this.sim.z).project(this.cam); near = Math.hypot(e.clientX - (s.x + 1) / 2 * innerWidth, e.clientY - (1 - s.y) / 2 * innerHeight) < 44; } cv.style.cursor = near ? 'grab' : this.mode === 'aim' ? 'move' : ''; });
    // Keyboard. Holding Shift makes aiming fine. Menus get first refusal through hooks.key.
    const HOLD = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', '+': 'in', '=': 'in', '-': 'out', _: 'out', ' ': 'putt' };
    this.keys = {}; addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); this.keys.fine = e.shiftKey;
      if (k === 'escape' && this.keys.putt) { this.keys.putt = false; this.power = 0; this.h.power(0); return; }
      if (this.h.key?.(k, e)) { e.preventDefault(); return; } if (e.target.tagName === 'BUTTON' && !e.target.closest('#hud')) return;
      if (k === ' ' || k === 'enter') { if (this.mode === 'intro') { e.preventDefault(); this.skipIntro(); return; } if (this.mode === 'shot') { e.preventDefault(); if (!e.repeat) this.act(); return; } }
      const h = HOLD[k]; if (h && this.mode === 'aim' && !this.blocked) { e.preventDefault(); if (h === 'putt' && !this.keys.putt) { if (e.repeat) return; this.charge = 0; } this.keys[h] = true; }
    });
    addEventListener('keyup', e => { const h = HOLD[e.key.toLowerCase()]; this.keys.fine = e.shiftKey; if (h === 'putt' && this.keys.putt && this.mode === 'aim') { const p = this.power; this.keys.putt = false; if (p > .04) this.shoot(p); else { this.power = 0; this.h.power(0); } } if (h) this.keys[h] = false; }); addEventListener('blur', () => { if (this.keys.putt) { this.power = 0; this.h.power(0); } this.keys = {}; });
  }
  shoot(p) {
    if (this.mode !== 'aim' || this.blocked || p < .02) return; this.mode = 'shot'; this.over = false; this.pad.classList.remove('on'); this.power = 0; this.h.power(0); this.acc = 0; this.out = []; this.outEv = []; this.sent = 0; this.ended = 0; this.sim.events = [];
    this.sim.shoot(Math.sin(this.yaw), Math.cos(this.yaw), powerToSpeed(p)); this.h.shot?.();
  }
  // ---------- running a shot ----------
  advance(dt) {
    const s = this.sim; this.acc = Math.min(.1, (this.acc || 0) + dt);
    while (this.acc >= DT) { this.acc -= DT; s.step(); if (this.mode === 'shot' && !this.ended && ++this.tick % 4 === 0) this.record(); }
    if (this.mode !== 'shot') return; const ev = s.events.splice(0); for (const e of ev) { this.react(e); this.outEv.push(this.slim(e)); }
    if (s.done && !this.ended) { this.record(); this.flush(); this.ended = performance.now(); const res = { holed: s.holed, oob: s.oob, pos: s.holed ? null : s.oob ? s.lastSafe : s.save() }; if (res.pos) res.d = +this.toCup(res).toFixed(2); const wait = s.holed ? 1900 : s.oob ? 1300 : 250; this.after = setTimeout(() => this.h.end(res), wait); if (s.holed) this.celebrate(); this.h.settled?.(res); }
    else if (this.out.length >= 4) this.flush();
  }
  tick = 0;
  slim(e) { const o = { ...e }; for (const k in o) if (typeof o[k] === 'number') o[k] = Math.round(o[k] * 100) / 100; return o; }
  record() { const s = this.sim, r = v => Math.round(v * 1000) / 1000; const e = this.outEv; this.outEv = []; this.out.push([r(s.t), r(s.x), r(s.y), r(s.z), s.hidden ? 1 : 0, s.ride ? s.ride.i : -1, s.ride ? r(s.ride.u) : 0, ...(e.length ? [e] : [])]); }
  flush() { if (this.out.length) this.h.frames?.(this.out); this.out = []; }
  react(e) {
    const t = e.type; if (t === 'fx') { if (this.mode === 'watch') this.sim.fx = e.fx; if (e.fx) sfx('fx'); this.h.fx?.(e.fx, true); } if (['arrow', 'burn', 'fling'].includes(t)) sfx(t); if (t === 'pop') sfx('pop'); if (t === 'ouch') sfx('boing');
    if (t === 'burn') this.burst(new V3(e.x, .8, e.z), 26, ['#ff7a1f', '#ffc928', '#ff4d2e'], 6); if (t === 'pop' || t === 'fling' || t === 'grab') this.burst(new V3(this.view().x, this.view().y + .3, this.view().z), 14, ['#ffffff', '#a8f0ff', '#ff9fd0'], 4);
    if (t === 'trigger' && e.note !== undefined) note(e.note); else if (t === 'ride') sfx(e.snd || 'whoosh'); else if (t === 'sfx') sfx(e.snd); else if (['putt', 'wall', 'boing', 'land', 'boost', 'splash', 'cup', 'lip', 'knock'].includes(t)) sfx(t, e.speed);
    if (t === 'splash') this.burst(new V3(this.view().x, this.world.waterY ?? this.lv.killY + 1.4, this.view().z), 26, this.world.waterY !== undefined ? ['#ffffff', '#a8f0ff'] : ['#ffffff', '#ffe45e', '#ff7ad9'], 6);
    if (t === 'boing' || t === 'boost' || t === 'knock') this.burst(new V3(this.view().x, this.view().y + .2, this.view().z), 8, ['#ffffff', '#ffe45e'], 3); if (t === 'cup' && !this.mine) this.celebrate();
    this.world.event(e);
  }
  celebrate() { const c = this.lv.cup; this.burst(new V3(c.x, c.y + .3, c.z), 90, ['#ff5d8f', '#ffd23f', '#5ee7ff', '#7ee081', '#b07bea', '#ffffff'], 9); }
  burst(p, n, cols, sp) { if (this.bits.length > 240) return; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(this.bitG ||= new THREE.BoxGeometry(.13, .13, .03), mat({ c: cols[i % cols.length], flat: true })); m.position.copy(p); m.scale.setScalar(.7 + Math.random()); this.world.scene.add(m); const a = Math.random() * 6.28, u = Math.random(); this.bits.push({ m, v: new V3(Math.cos(a) * sp * .35 * u, sp * (.5 + Math.random() * .6), Math.sin(a) * sp * .35 * u), t: 0, r: Math.random() * 9 }); } }
  // ---------- watching others ----------
  remoteAim(m) { if (this.mode !== 'watch' || this.frames) return; this.yawT = m.a; this.power = m.p; for (const d of this.lv.knobDefs) if (Number.isFinite(m.kn?.[d.id])) this.lv.knobs[d.id] = m.kn[d.id]; const d = m.k - this.sim.t; if (Math.abs(d) > 2) this.sim.t = m.k; else this.sim.t += d * .25; }
  feed(f) { if (this.mode !== 'watch') return; if (!this.frames) { this.frames = []; this.ft = f[0][0] - .22; } this.frames.push(...f.filter(a => Array.isArray(a))); }
  /** Run fn once the replay buffer has drained. */
  whenSettled(fn) { if (this.mode === 'watch' && this.frames?.length) { this.pending = fn; this.pendT = performance.now(); } else fn(); }
  watch(dt) {
    const s = this.sim, F = this.frames; if (!F) { s.t += dt; s.settle(); if (this.yawT !== undefined) this.yaw += angDiff(this.yawT, this.yaw) * Math.min(1, dt * 8); return; }
    const behind = F.length ? F[F.length - 1][0] - this.ft : 0; this.ft += dt * (behind > .6 ? 1.35 : 1);
    while (F.length > 1 && F[1][0] <= this.ft) { const q = F.shift(); this.play(q); }
    if (F.length) { const a = F[0], b = F[1] || a, k = b[0] > a[0] ? clamp((this.ft - a[0]) / (b[0] - a[0]), 0, 1) : 1; s.x = a[1] + (b[1] - a[1]) * k; s.y = a[2] + (b[2] - a[2]) * k; s.z = a[3] + (b[3] - a[3]) * k; s.t = Math.max(s.t - .5, Math.min(this.ft, b[0])); s.hidden = !!a[4]; s.ride = a[5] >= 0 ? { i: a[5], u: a[6] } : null; if (F.length === 1 && this.ft > a[0] + .1) { this.play(a); this.settledAt ??= performance.now(); this.ft = a[0]; if (this.pending) { F.length = 0; } } }
    if (this.pending && (!F.length || performance.now() - this.pendT > 5000)) { const f = this.pending; this.pending = null; const wait = Math.max(30, (this.heldCup ? 1700 : 300) - (performance.now() - (this.settledAt ?? performance.now()))); F.length = 0; this.mode = 'idle'; setTimeout(f, wait); }
  }
  play(f) { if (Array.isArray(f[7])) { for (const e of f[7]) { if (e.type === 'cup') this.heldCup = true; if (e.type) this.react(e); } f[7] = null; } }
  view() { const s = this.sim, rd = s.ride; return { x: s.x, y: s.y, z: s.z, ride: rd ? { id: this.lv.rides[rd.i]?.id, u: rd.u || 0 } : null, fx: s.fx }; }
  // ---------- per-frame ----------
  frame(dt) {
    const s = this.sim, W = this.world; let moving = false;
    if (this.mode === 'shot') { this.advance(dt); moving = !s.done; } else if (this.mode === 'watch') { this.watch(dt); moving = !!this.frames?.length; } else { s.t += dt; if (this.active && this.mode === 'aim') s.settle(); }
    if (this.mode === 'aim') {
      const k = this.keys, q = k.fine ? .18 : .9; if (k.left) this.yaw += dt * q; if (k.right) this.yaw -= dt * q; if (k.up) this.pitch = clamp(this.pitch + dt, .18, 1.25); if (k.down) this.pitch = clamp(this.pitch - dt, .18, 1.25); if (k.in) this.zoom = clamp(this.zoom - dt * .9, .6, 2); if (k.out) this.zoom = clamp(this.zoom + dt * .9, .6, 2); if (k.left || k.right) this.over = false; if (k.putt) { this.charge += dt * .7; const u = this.charge % 2; this.power = u < 1 ? u : 2 - u; this.h.power(this.power); }
      if (performance.now() - (this.aimT || 0) > 110) { this.aimT = performance.now(); this.h.aim?.({ a: +this.yaw.toFixed(3), p: +this.power.toFixed(2), k: +s.t.toFixed(2), ...(this.lv.knobDefs.length ? { kn: { ...this.lv.knobs } } : {}) }); }
    }
    this.aimDots(); const v = this.view(), b = this.balls.get(this.active);
    const act = this.mode === 'shot' ? s.canAct() : null; if (act !== this.actWas) { this.actWas = act; this.h.act?.(act); }
    if (b) { b.setFx(s.fx, s.fx === 'sticky' && b.fx !== 'sticky' ? this.fxColor() : b.fxC); if (s.holed || this.heldCup) { b.sink = Math.min(1, b.sink + dt * 4); const c = this.lv.cup; b.set(s.x + (c.x - s.x) * b.sink, c.y + BALL_R - b.sink * .42, s.z + (c.z - s.z) * b.sink, false, dt); } else { b.sink = 0; b.set(s.x, s.y, s.z, moving, dt, this.yaw); } b.o.visible = !s.hidden && !(s.oob && this.mode === 'shot'); }
    for (const p of this.players) if (p.id !== this.active) this.place(p);
    const aiming = this.mode === 'aim' || (this.mode === 'watch' && !this.frames); this.ring.visible = aiming; if (aiming) { this.ring.position.set(s.x, s.y - BALL_R + .03, s.z); this.ring.scale.setScalar(1 + Math.sin(s.t * 5) * .08); }
    this.camera(dt, v, moving); W.state.over = this.over; W.update(s.t, dt, v, this.cam);
    const c = this.lv.cup, near = Math.hypot(s.x - c.x, s.z - c.z) < 1.3 && Math.abs(s.y - c.y) < 1 && !aiming && this.mode !== 'attract'; W.flag.position.y += ((near ? 1.8 : 0) - W.flag.position.y) * Math.min(1, dt * 7);
    W.flag.rotation.y = Math.atan2(this.cam.position.x - c.x, this.cam.position.z - c.z);
    this.bits = this.bits.filter(q => { q.t += dt; q.v.y -= 11 * dt; q.v.multiplyScalar(1 - dt * .9); q.m.position.addScaledVector(q.v, dt); q.m.rotation.set(q.t * q.r, q.t * q.r * 1.3, 0); if (q.t > 2.2) { q.m.removeFromParent(); return false; } return true; });
    this.r.render(W.scene, this.cam);
  }
  aimDots() {
    const on = (this.mode === 'aim' || (this.mode === 'watch' && !this.frames)), D = this.dots; if (!on) { for (const d of D) d.visible = false; return; }
    const g = this.ghost, s = this.sim, p = Math.max(.3, this.power); if (this.power > .03) { g.t = s.t; const far = this.lv.knobDefs.length > 0; g.load({ x: s.x, y: s.y, z: s.z, plat: -1, fx: s.fx }); g.shoot(Math.sin(this.yaw), Math.cos(this.yaw), powerToSpeed(p)); let n = 0; for (let i = 0; i < (far ? 288 : 100) && !g.done && (far || !g.ride); i++) { g.step(); if (i % (far ? 18 : 6) === 5 && n < D.length) { D[n].position.set(g.x, g.y, g.z); D[n++].visible = true; } } for (; n < D.length; n++) D[n].visible = false; }
    else D.forEach((d, i) => { d.visible = i < 6; const q = .7 + i * .5 + (s.t * .6 % .5), x = s.x + Math.sin(this.yaw) * q, z = s.z + Math.cos(this.yaw) * q; const gr = this.lv.yOf(x, z, s.y + .6); d.position.set(x, gr > -50 ? gr + .14 : s.y, z); });
  }
  camera(dt, v, moving) {
    const c = this.cam, tall = innerWidth < innerHeight, k = 1 - Math.exp(-dt * 6);
    if (this.mode === 'attract') { this.at += dt; const a = this.at * .11 + 3.5, x = (this.lv.tee.x + this.lv.cup.x) / 2, z = (this.lv.tee.z + this.lv.cup.z) / 2 + 1, R = 11 + Math.abs(this.lv.cup.z) * .22 + (tall ? 5 : 0); c.position.set(x + Math.sin(a) * R, 7.5 + (tall ? 3 : 0), z + Math.cos(a) * R); this.look.set(x, tall ? -2.5 : .4, z); c.lookAt(this.look); if (!tall) { c.setViewOffset(innerWidth, innerHeight, -innerWidth * .16, 0, innerWidth, innerHeight); } return; }
    if (this.mode !== 'intro') this.raise(dt); else { this.up = 0; if (c.view) c.clearViewOffset(); }
    if (this.mode === 'intro') { this.it += dt; const u = ease(clamp(this.it / this.iDur, 0, 1)), p = this.a.clone().lerp(this.b, u), o = (1 - u) * 5; c.position.set(p.x + Math.sin(u * 3) * 4 * (1 - u), p.y + 3.6 + o * .7 + Math.sin(u * Math.PI) * 4, p.z - 6 - o * .6); this.look.set(p.x, p.y + .5, p.z + u * 2.5); c.lookAt(this.look); if (this.it >= this.iDur) { this.mode = 'idle'; this.iDone?.(); } return; }
    if (this.over) { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const L of this.lv.layers) { a = Math.min(a, L.bbox[0]); d = Math.min(d, L.bbox[1]); b = Math.max(b, L.bbox[2]); e = Math.max(e, L.bbox[3]); } const x = (a + b) / 2, z = (d + e) / 2, H = Math.max((e - d) * (tall ? .95 : 1.15), (b - a) * (tall ? 1.9 : 1)) + 5; c.position.lerp(new V3(x, H, z - H * .42), k); this.look.lerp(new V3(x, 0, z), k); c.lookAt(this.look); return; }
    if (this.mode === 'shot' && moving) { const sp = Math.hypot(this.sim.vx, this.sim.vz); if (this.sim.ride) { if (this.lv.rides[this.sim.ride.i].act) return this.follow(v, k); const d = this.world.state.dir; if (Math.hypot(d.x, d.z) > .4) this.yaw += angDiff(Math.atan2(d.x, d.z), this.yaw) * dt * 1.1; } else if (sp > 2.5) this.yaw += clamp(angDiff(Math.atan2(this.sim.vx, this.sim.vz), this.yaw), -1, 1) * dt * .5; }
    this.follow(v, k, dt);
  }
  /** Shift the picture up so the controls at the bottom never cover the ball (or, on the map, the tee). */
  raise(dt) {
    const c = this.cam, h = innerHeight; if (!(this.n = ((this.n || 0) + 1) % 8) || this.dock === undefined) this.dock = this.h.floor?.() ?? h;
    let want = 0; if (this.over) want = (h - this.dock) * .42; else if (this.mode === 'aim') { c.clearViewOffset(); this.p ||= new V3(); const y = (1 - this.p.set(this.sim.x, this.sim.y, this.sim.z).project(c).y) / 2 * h; if (Number.isFinite(y)) want = clamp(y + Math.min(56, h * .075) - this.dock, 0, h * .24); }
    this.up = (this.up || 0) + (want - (this.up || 0)) * (1 - Math.exp(-dt * 5)); if (this.up > .5) c.setViewOffset(innerWidth, h, 0, this.up, innerWidth, h); else if (c.view) c.clearViewOffset();
  }
  follow(v, k, dt = .016) {
    const c = this.cam, tall = innerWidth < innerHeight; const far = v.fx === 'bubble' ? 1.35 : v.ride ? 1.45 : 1, D = (tall ? 7.6 : 6.6) * this.zoom * far, h = Math.sin(this.pitch) * D, r = Math.cos(this.pitch) * D, y = Math.max(v.y, this.lv.killY + 1.8);
    const tgt = new V3(v.x - Math.sin(this.yaw) * r, y + h, v.z - Math.cos(this.yaw) * r), hard = this.mode === 'aim' ? 1 - Math.exp(-dt * 11) : k; c.position.lerp(tgt, hard); this.look.lerp(new V3(v.x + Math.sin(this.yaw) * 1.6, y + .35, v.z + Math.cos(this.yaw) * 1.6), Math.max(hard, k)); c.lookAt(this.look);
  }
}
