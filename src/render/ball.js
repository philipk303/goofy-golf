// Ball characters: a face drawn once, used for the 3D ball and for avatars in menus.
import * as THREE from 'three';
export const SKINS = [
  { id: 'chick', name: 'Peep', c: '#ffd23f' }, { id: 'frog', name: 'Ribbert', c: '#6fd36b' }, { id: 'pig', name: 'Hamlet', c: '#ff9fbd' }, { id: 'panda', name: 'Bam-boo', c: '#ffffff' },
  { id: 'cat', name: 'Meowzer', c: '#ff9f43' }, { id: 'robot', name: 'Beep', c: '#8fd3ff' }, { id: 'blob', name: 'Gloop', c: '#b07bea' }, { id: 'melon', name: 'Melvin', c: '#ff5d6c' },
  { id: 'penguin', name: 'Waddles', c: '#3b4a7a' }, { id: 'unicorn', name: 'Sprinkle', c: '#fff0fb' }];
export const skinById = id => SKINS.find(s => s.id === id) || SKINS[0];
const D = '#2a1c3f';
export function drawFace(g, id, x, y, r, base = true) {
  const S = skinById(id), c = (a, b, q, f, sy = 1) => { g.fillStyle = f; g.beginPath(); g.ellipse(x + a * r, y + b * r, q * r, q * r * sy, 0, 0, 7); g.fill(); };
  const line = (w, f, ...p) => { g.strokeStyle = f; g.lineWidth = w * r; g.lineCap = 'round'; g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(x + a * r, y + b * r) : g.moveTo(x + a * r, y + b * r)); g.stroke(); };
  const smile = (b = .28, w = .22) => { g.strokeStyle = D; g.lineWidth = r * .07; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + b * r, w * r, .25, Math.PI - .25); g.stroke(); };
  if (base) c(0, 0, 1, S.c);
  const eyes = (dx = .34, dy = -.1, q = .17) => { for (const s of [-1, 1]) { c(s * dx, dy, q, D, 1.15); c(s * dx + .05, dy - .06, q * .38, '#fff'); } };
  const cheeks = f => { for (const s of [-1, 1]) c(s * .58, .2, .13, f, .7); };
  if (id === 'chick') { eyes(); g.fillStyle = '#ff8c2e'; g.beginPath(); g.moveTo(x - .2 * r, y + .12 * r); g.lineTo(x + .2 * r, y + .12 * r); g.lineTo(x, y + .42 * r); g.fill(); cheeks('#ffb04a'); }
  if (id === 'frog') { for (const s of [-1, 1]) { c(s * .38, -.36, .28, '#fff'); c(s * .38, -.33, .15, D); } line(.07, D, [-.45, .25], [-.2, .38], [.2, .38], [.45, .25]); cheeks('#ff9fbd'); }
  if (id === 'pig') { eyes(.4, -.18); c(0, .16, .3, '#ff7da6', .72); c(-.11, .16, .07, '#b8456e', 1.3); c(.11, .16, .07, '#b8456e', 1.3); smile(.42, .14); }
  if (id === 'panda') { for (const s of [-1, 1]) c(s * .38, -.08, .28, D, 1.15); for (const s of [-1, 1]) { c(s * .35, -.1, .12, '#fff'); c(s * .35, -.09, .07, D); } c(0, .2, .11, D, .7); smile(.28, .14); cheeks('#ffb3c7'); }
  if (id === 'cat') { eyes(); c(0, .14, .08, '#ff5d8f', .7); smile(.2, .13); for (const s of [-1, 1]) { line(.035, D, [s * .45, .18], [s * .85, .1]); line(.035, D, [s * .45, .28], [s * .85, .32]); } for (const q of [-.2, 0, .2]) line(.08, '#d9731a', [q, -.62], [q, -.85]); }
  if (id === 'robot') { g.fillStyle = '#2f3f66'; g.beginPath(); g.roundRect(x - .62 * r, y - .42 * r, 1.24 * r, .84 * r, .2 * r); g.fill(); c(-.28, -.06, .15, '#7dffd2'); c(.28, -.06, .15, '#7dffd2'); line(.07, '#7dffd2', [-.22, .22], [.22, .22]); }
  if (id === 'blob') { c(0, -.14, .36, '#fff'); c(.03, -.1, .19, D); c(.1, -.17, .07, '#fff'); smile(.3, .26); c(-.12, .5, .07, '#fff'); }
  if (id === 'melon') { eyes(); smile(); for (const [a, b] of [[-.62, -.45], [0, -.65], [.62, -.45], [-.7, .4], [.7, .4], [0, .75]]) c(a, b, .06, D, 1.6); }
  if (id === 'penguin') { c(-.24, .02, .4, '#fff', 1.1); c(.24, .02, .4, '#fff', 1.1); c(0, .34, .42, '#fff', .8); eyes(.26, -.08, .13); g.fillStyle = '#ff9f43'; g.beginPath(); g.moveTo(x - .15 * r, y + .1 * r); g.lineTo(x + .15 * r, y + .1 * r); g.lineTo(x, y + .32 * r); g.fill(); }
  if (id === 'unicorn') { eyes(.36, -.02); smile(.2, .16); cheeks('#ff9fd0'); ['#ff7ad9', '#ffd23f', '#5ee7ff'].forEach((f, i) => line(.12, f, [-.4 + i * .3, -.55], [-.22 + i * .3, -.85])); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x - .12 * r, y - .3 * r); g.lineTo(x + .12 * r, y - .3 * r); g.lineTo(x, y - .8 * r); g.fill(); }
}
/** How each effect looks and what we tell the player about it. */
export const FX_LOOK = {
  sticky: { c: '#ff9fd0', name: 'Sticky!', info: 'Slow, but grips steep hills' }, slick: { c: '#ffd633', name: 'Slippery!', info: 'Rolls much farther' }, fire: { c: '#ff7a1f', name: 'On fire!', info: 'Burns hay and gates' },
  tiny: { c: '#b07bea', name: 'Teeny tiny!', info: 'Fits through mouse holes' }, frost: { c: '#9fe8ff', name: 'Frosty!', info: 'Freezes water so you can cross' }, bubble: { c: '#d6f7ff', name: 'Bubble!', info: 'Tap to pop it' }
};
const cache = {};
export function avatar(id, px = 96) { const k = id + px; if (cache[k]) return cache[k]; const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); drawFace(g, id, px / 2, px / 2, px * .47); g.strokeStyle = 'rgba(42,28,63,.18)'; g.lineWidth = px * .03; g.beginPath(); g.arc(px / 2, px / 2, px * .455, 0, 7); g.stroke(); return cache[k] = c.toDataURL(); }
const tex = {};
function ballTex(id) { if (tex[id]) return tex[id]; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), S = skinById(id); g.fillStyle = S.c; g.fillRect(0, 0, 512, 256); if (id === 'melon') { g.fillStyle = '#3fae5a'; g.fillRect(0, 205, 512, 51); g.fillStyle = '#d8ffc9'; g.fillRect(0, 196, 512, 10); } for (const x of [0, 256, 512]) drawFace(g, id, x, 128, 76, false); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return tex[id] = t; }
export class BallView {
  constructor(id, R) {
    this.R = R * 1.12; this.o = new THREE.Group(); this.m = new THREE.Mesh(new THREE.SphereGeometry(this.R, 28, 20), new THREE.MeshStandardMaterial({ map: ballTex(id), emissiveMap: ballTex(id), emissive: '#ffffff', emissiveIntensity: .3, roughness: .28 })); this.m.castShadow = true; this.o.add(this.m); this.prev = new THREE.Vector3(); this.id = id; this.sink = 0;
    this.fxG = {}; this.fx = null; this.size = 1; this.trail = []; const c = new THREE.Color(skinById(id).c); if (id === 'penguin') c.set('#8fb0ff'); for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(this.R * .7, 8, 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .4 * (1 - i / 14), depthWrite: false })); d.visible = false; this.trail.push(d); } this.hist = [];
  }
  setFx(fx, color) {
    fx ||= null; if (fx === this.fx && (!color || color === this.fxC)) return; this.fx = fx; this.fxC = color; for (const g of Object.values(this.fxG)) g.visible = false; this.m.material.emissive.set(fx === 'fire' ? '#ff4a00' : fx === 'frost' ? '#6fc8ff' : '#ffffff'); this.m.material.emissiveIntensity = fx === 'fire' ? .9 : fx === 'frost' ? .6 : .3; this.m.material.roughness = fx === 'slick' ? .03 : .28;
    if (!fx || fx === 'tiny') return; const g = this.fxG[fx] ||= this.aura(fx); g.visible = true; if (fx === 'sticky' && color) g.children.forEach(m => m.material.color.set(color));
  }
  aura(fx) {
    const g = new THREE.Group(), R = this.R, add = (geo, o, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(o)); m.position.set(x, y, z); g.add(m); return m; };
    if (fx === 'bubble') { add(new THREE.SphereGeometry(R * 2.5, 24, 18), { color: '#d6f7ff', transparent: true, opacity: .32, roughness: .05, depthWrite: false }, 0, 0, 0); add(new THREE.SphereGeometry(R * .32, 10, 8), { color: '#ffffff', emissive: '#ffffff' }, -R * 1.1, R * 1.5, -R * 1.3).scale.set(1.4, .8, .6); }
    if (fx === 'fire') for (let i = 0; i < 7; i++) { const a = i * .9; add(new THREE.ConeGeometry(R * .38, R * 1.7, 7), { color: i % 2 ? '#ffc928' : '#ff6a1f', emissive: i % 2 ? '#ff9a00' : '#ff3a00', emissiveIntensity: .9 }, Math.cos(a) * R * .75 * (i ? 1 : 0), R * (i ? .9 : 1.4), Math.sin(a) * R * .75 * (i ? 1 : 0)); }
    if (fx === 'sticky') for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1 - (i + .5) / 4.5, q = Math.sqrt(1 - y * y); add(new THREE.SphereGeometry(R * .42, 10, 8), { color: '#ff9fd0', roughness: .7 }, Math.cos(a) * q * R * .85, y * R * .85, Math.sin(a) * q * R * .85); }
    if (fx === 'frost') for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1 - (i + .5) / 6, q = Math.sqrt(Math.max(0, 1 - y * y)); const m = add(new THREE.ConeGeometry(R * .2, R * .8, 5), { color: '#e2f8ff', emissive: '#6fc8f0', emissiveIntensity: .4, roughness: .1 }, Math.cos(a) * q * R * 1.1, y * R * 1.1, Math.sin(a) * q * R * 1.1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), m.position.clone().normalize()); }
    if (fx === 'slick') for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(R * .22, 8, 6), { color: '#fff3a0', emissive: '#ffd633', emissiveIntensity: .5, roughness: .05 }, 0, 0, 0);
    if (fx === 'sticky') this.m.add(g); else this.o.add(g); return g;
  }
  addTo(s) { s.add(this.o, ...this.trail); }
  remove() { this.o.removeFromParent(); this.trail.forEach(t => t.removeFromParent()); }
  set(x, y, z, moving, dt, yaw) {
    const p = this.o.position; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); p.set(x, y + this.R * .06, z);
    if (d > 1e-5 && d < 1) { this.m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dz / d, 0, -dx / d), d / this.R)); }
    this.age = (this.age || 0) + dt; this.size += ((this.fx === 'tiny' ? .5 : 1) - this.size) * Math.min(1, dt * 8); this.o.scale.setScalar(this.size); p.y -= this.R * .9 * (1 - this.size); const A = this.age, G = this.fxG[this.fx];
    if (this.fx === 'fire') G.children.forEach((m, i) => { m.scale.y = .8 + Math.sin(A * 17 + i * 2) * .35; }); if (this.fx === 'slick') G.children.forEach((m, i) => { const a = A * 5 + i * 1.257; m.position.set(Math.cos(a) * this.R * 1.35, Math.sin(A * 7 + i * 2) * this.R * .7, Math.sin(a) * this.R * 1.35); }); if (this.fx === 'bubble') G.scale.set(1 + Math.sin(A * 5) * .05, 1 - Math.sin(A * 5) * .05, 1);
    if (!moving && yaw !== undefined) this.m.quaternion.slerp(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw - Math.PI / 2 + Math.PI), Math.min(1, dt * 5));
    if (moving) { this.hist.unshift([x, y, z]); if (this.hist.length > 60) this.hist.pop(); } else if (this.hist.length) this.hist.splice(-3);
    this.trail.forEach((t, i) => { const h = this.hist[(i + 1) * 2]; t.visible = !!h && this.o.visible; if (h) { t.position.set(...h); t.scale.setScalar(1 - i / 16); } });
  }
}
