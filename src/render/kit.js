// Toy box of low-poly building blocks. Course files only touch THREE through this.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const PI = Math.PI;
const matCache = new Map(), geoCache = new Map(), texCache = new Map();
const geo = (key, make) => { if (!geoCache.has(key)) { const g = make(); g.userData.shared = true; geoCache.set(key, g); } return geoCache.get(key); };

export function mat(c) {
  if (c && c.isMaterial) return c;
  const o = typeof c === 'object' ? c : { c }, key = JSON.stringify(o);
  if (!matCache.has(key)) {
    const m = o.flat ? new THREE.MeshBasicMaterial({ color: o.c }) : new THREE.MeshStandardMaterial({ color: o.c, roughness: o.rough ?? 0.62, metalness: o.metal ?? 0 });
    if (o.glow) { m.emissive = new THREE.Color(o.glowc ?? o.c); m.emissiveIntensity = o.glow; }
    if (o.op !== undefined) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
    if (o.side2) { m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; }
    m.userData.shared = true; matCache.set(key, m);
  }
  return matCache.get(key);
}
const hex = c => '#' + new THREE.Color(c).getHexString();

export function floorTex(style, a, b) {
  const key = style + a + b; if (texCache.has(key)) return texCache.get(key);
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = a; g.fillRect(0, 0, S, S); g.fillStyle = b; g.strokeStyle = b;
  if (style === 'stripes') { g.fillRect(0, 0, S, S / 4); g.fillRect(0, S / 2, S, S / 4); }
  else if (style === 'checks') { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 64, j * 64, 64, 64); }
  else if (style === 'dots') { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(i * 64 + (j % 2 ? 48 : 16), j * 64 + 32, 11, 0, 7); g.fill(); } }
  else if (style === 'planks') { g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.globalAlpha = .12 + .25 * rnd(); g.fillRect(i * S / 6, 0, S / 6, S); g.globalAlpha = 1; g.beginPath(); g.moveTo(i * S / 6, 0); g.lineTo(i * S / 6, S); g.moveTo(i * S / 6, S * ((i * .37) % 1)); g.lineTo((i + 1) * S / 6, S * ((i * .37) % 1)); g.stroke(); } }
  else if (style === 'grid') { g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, S); g.moveTo(0, i * 64); g.lineTo(S, i * 64); g.stroke(); } }
  else if (style === 'waffle') { g.lineWidth = 15; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, S); g.moveTo(0, i * 64); g.lineTo(S, i * 64); g.stroke(); } }
  else if (style === 'bacon') { for (const [x, w] of [[20, 34], [84, 14], [130, 46], [210, 18]]) { g.beginPath(); for (let y = 0; y <= S; y += 8) g.lineTo(x + Math.sin(y / S * PI * 2) * 9, y); for (let y = S; y >= 0; y -= 8) g.lineTo(x + w + Math.sin(y / S * PI * 2 + .6) * 9, y); g.fill(); } }
  else if (style === 'craters') { for (let i = 0; i < 16; i++) { const x = rnd() * S, y = rnd() * S, r = 5 + rnd() * 17; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); } } }
  else if (style === 'stars') { for (let i = 0; i < 12; i++) { const x = 20 + rnd() * 216, y = 20 + rnd() * 216, r = 7 + rnd() * 9; g.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? r * .45 : r, an = k / 10 * PI * 2; g.lineTo(x + Math.sin(an) * q, y + Math.cos(an) * q); } g.fill(); } }
  else if (style === 'sprinkles') { const cs = ['#ff5d8f', '#ffd23f', '#3bceac', '#4d9de0', '#ffffff']; g.lineCap = 'round'; g.lineWidth = 8; for (let i = 0; i < 34; i++) { const x = 14 + rnd() * 228, y = 14 + rnd() * 228, an = rnd() * PI; g.strokeStyle = cs[i % 5]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * 13, y + Math.sin(an) * 13); g.stroke(); } }
  else if (style === 'rice') { g.lineCap = 'round'; g.lineWidth = 8; for (let i = 0; i < 130; i++) { const x = rnd() * S, y = rnd() * S, an = rnd() * PI; g.strokeStyle = i % 2 ? b : '#ffffff'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * 14, y + Math.sin(an) * 14); g.stroke(); } }
  else { g.globalAlpha = .5; for (let i = 0; i < 420; i++) g.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 3, 2 + rnd() * 3); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(key, t); return t;
}

export class Kit {
  constructor() { this.T = THREE; this.root = new THREE.Group(); this.anims = []; this.eyes = []; this.handlers = {}; this.anchors = {}; this.own = []; this.fades = []; }
  mesh(g, c, shadow = true) { const m = new THREE.Mesh(g, mat(c)); m.castShadow = shadow && !m.material.transparent; m.receiveShadow = shadow; return m; }
  ball(r, c, sx = 1, sy = 1, sz = 1) { const m = this.mesh(geo('s', () => new THREE.SphereGeometry(1, 22, 16)), c); m.scale.set(r * sx, r * sy, r * sz); return m; }
  dome(r, c) { const m = this.mesh(geo('d', () => new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2)), c); m.scale.setScalar(r); return m; }
  box(w, h, d, c, round = 0.12) { const r = Math.min(round, w / 2.01, h / 2.01, d / 2.01); return this.mesh(geo(`b${w},${h},${d},${r}`, () => r > 0.01 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d)), c); }
  cyl(r1, r2, h, c, n = 24) { return this.mesh(geo(`c${r1},${r2},${h},${n}`, () => new THREE.CylinderGeometry(r1, r2, h, n)), c); }
  cone(r, h, c, n = 20) { return this.mesh(geo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)), c); }
  torus(R, r, c, a = PI * 2) { return this.mesh(geo(`t${R},${r},${a}`, () => new THREE.TorusGeometry(R, r, 10, 32, a)), c); }
  cap(r, l, c) { return this.mesh(geo(`p${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 6, 14)), c); }
  own3(g) { this.own.push(g); return g; }
  tube(pts, r, c, { n, closed = false } = {}) { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed); return this.mesh(this.own3(new THREE.TubeGeometry(cv, n ?? pts.length * 7, r, 10, closed)), c); }
  lathe(pts, c, n = 32) { return this.mesh(this.own3(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n)), c); }
  /** Flat shape lying on the ground, extruded upward by h. */
  slab(ring, h, c, bevel = 0.08) {
    const s = new THREE.Shape(ring.map(p => new THREE.Vector2(p[0], -p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 }); g.rotateX(-PI / 2);
    return this.mesh(this.own3(g), c);
  }
  text(str, size, color = '#fff', { stroke, bg } = {}) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), f = '700 90px "Lilita One", sans-serif'; g.font = f;
    const w = Math.ceil(g.measureText(str).width) + 50; cv.width = w; cv.height = 130; g.font = f; g.textBaseline = 'middle'; g.textAlign = 'center';
    if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(2, 2, w - 4, 126, 30); g.fill(); }
    if (stroke) { g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = stroke; g.strokeText(str, w / 2, 68); }
    g.fillStyle = color; g.fillText(str, w / 2, 68);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; this.own.push(t);
    const mt = new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, forceSinglePass: true }); this.own.push(mt);
    /* readable from behind too, not mirrored (one pass, or three.js flips which side counts as the front) */
    mt.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D( map, vec2( gl_FrontFacing ? vMapUv.x : 1. - vMapUv.x, vMapUv.y ) );'); };
    const m = new THREE.Mesh(this.own3(new THREE.PlaneGeometry(size * w / 130, size)), mt); return m;
  }
  g(...kids) { const g = new THREE.Group(); for (const c of kids) if (c) g.add(c); return g; }
  /** Position/rotate/scale and return the object. */
  at(o, x = 0, y = 0, z = 0, ry = 0, s) { o.position.set(x, y, z); o.rotation.y = ry; if (s !== undefined) o.scale.multiplyScalar(s); return o; }
  rot(o, x, y, z) { o.rotation.set(x, y, z); return o; }
  add(o, x, y, z, ry, s) { if (x !== undefined) this.at(o, x, y, z, ry, s); this.root.add(o); return o; }
  /** Mark as animated: fn(t, obj, dt). */
  live(o, fn) { o.userData.live = true; if (fn) this.anims.push({ o, fn }); return o; }
  bob(o, amp = .08, sp = 2, ph = 0) { let y0 = null; return this.live(o, t => { y0 ??= o.position.y; o.position.y = y0 + Math.sin(t * sp + ph) * amp; }); }
  spin(o, sp = 1, axis = 'y') { return this.live(o, t => { o.rotation[axis] = t * sp; }); }
  /** Tall thing that turns see-through when it blocks the camera. */
  fade(o, r = 1.5, h = 1) { o.userData.fade = { r, h }; o.userData.live = true; this.fades.push(o); return o; }
  /** Speech anchor + reaction wiggle for events with this id. */
  who(id, o, h = 2) { this.anchors[id] = { o, h }; o.userData.live = true; return o; }
  on(id, fn) { (this.handlers[id] ||= []).push(fn); }
  /** Googly eyes that watch the ball, plus mouth and cheeks. Front is +z. */
  face(p, { y = 0, z = 1, s = .22, gap = .5, mouth = 'smile', my = -.42, cheeks = true, lid, tilt = 0, sleep = false, brow, mc = '#4a2338' } = {}) {
    for (const sd of [-1, 1]) {
      const e = this.g(); this.at(e, sd * gap / 2, y, z);
      if (sleep) { const m = this.torus(s * .7, s * .16, mc, PI); m.rotation.z = PI; e.add(m); }
      else {
        const w = this.ball(s, { c: '#ffffff', rough: .25 }, 1, 1.08, .7), pu = this.g(this.at(this.ball(s * .52, { c: '#1c1430', rough: .15 }, 1, 1, .45), 0, 0, 0), this.at(this.ball(s * .17, { c: '#ffffff', flat: true }), s * .2, s * .22, s * .2));
        pu.position.z = s * .55; pu.userData.live = true; e.add(w, pu); this.eyes.push({ e, pu, s, ph: Math.random() * 5 }); e.userData.live = true;
        if (lid) { const l = this.dome(s * 1.12, lid); l.scale.z *= .8; l.rotation.x = .5; e.add(l); }
      }
      if (brow) { const b = this.cap(s * .16, s * 1.1, brow); b.position.set(0, s * 1.4, s * .3); b.rotation.z = PI / 2 + sd * .35; e.add(b); }
      p.add(e);
      if (cheeks) p.add(this.at(this.ball(s * .5, '#ff8fab', 1, .65, .4), sd * (gap / 2 + s * 1.15), y - s * 1.35, z - s * .28));
    }
    const mz = z + s * .15;
    if (mouth === 'smile') { const m = this.torus(s * .75, s * .15, mc, PI); m.rotation.z = PI; p.add(this.at(m, 0, y + my, mz)); m.rotation.z = PI; }
    else if (mouth === 'o') p.add(this.at(this.ball(s * .5, mc, 1, 1.2, .4), 0, y + my, mz - s * .1));
    else if (mouth === 'grin') { const m = this.g(this.ball(s * 1.05, mc, 1, .62, .35), this.at(this.box(s * 1.3, s * .32, s * .3, '#ffffff', .03), 0, s * .25, s * .2)); p.add(this.at(m, 0, y + my, mz - s * .15)); }
    else if (mouth === 'flat') { const m = this.cap(s * .13, s * .9, mc); m.rotation.z = PI / 2; p.add(this.at(m, 0, y + my, mz)); }
    return p;
  }
  /** Merge everything that never moves, by material, to keep draw calls low. */
  bake(node = this.root) {
    const upd = c => { if (c.matrixAutoUpdate) c.updateMatrix(); }, isLive = c => c.userData.live || (c.isMesh && c.material.map);
    const buckets = new Map(), inv = new THREE.Matrix4(), gone = [];
    const visit = (o, mx) => {
      for (const c of [...o.children]) {
        if (isLive(c)) { this.bake(c); continue; }
        upd(c); const m = new THREE.Matrix4().multiplyMatrices(mx, c.matrix);
        if (c.isMesh && !c.userData.keep && !Array.isArray(c.material) && !c.material.map) {
          const k = c.material.uuid + c.castShadow; if (!buckets.has(k)) buckets.set(k, { m: c.material, cs: c.castShadow, rs: c.receiveShadow, g: [] });
          let g = c.geometry.clone(); if (g.index === null) g = mergeVertices(g); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
          g.applyMatrix4(m); if (m.determinant() < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } }
          buckets.get(k).g.push(g); visit(c, m); gone.push(c);
        } else visit(c, m);
        // live children under static parents keep their parent chain
      }
    };
    const hasLive = o => o.children.some(c => isLive(c) || hasLive(c));
    // hoist live descendants out of static parents first
    const hoist = (o, mx) => { for (const c of [...o.children]) { upd(c); const m = new THREE.Matrix4().multiplyMatrices(mx, c.matrix); if (isLive(c)) { if (o !== node) { const w = new THREE.Group(); w.matrixAutoUpdate = false; w.matrix.copy(mx); w.userData.live = true; w.userData.wrap = true; w.add(c); node.add(w); } } else hoist(c, m); } };
    if (hasLive(node)) hoist(node, inv.identity());
    visit(node, new THREE.Matrix4());
    for (const c of gone) c.removeFromParent();
    for (const b of buckets.values()) { const g = b.g.length > 1 ? mergeGeometries(b.g) : b.g[0]; if (!g) continue; this.own.push(g); const m = new THREE.Mesh(g, b.m); m.castShadow = b.cs; m.receiveShadow = b.rs; node.add(m); }
  }
  dispose() { for (const o of this.own) o.dispose(); }
  hex(c) { return hex(c); }
}
