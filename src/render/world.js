// Builds the 3D scene for one hole and animates it.
import * as THREE from 'three';
import { Kit, mat, floorTex } from './kit.js';
import { FX_LOOK } from './ball.js';
import { CUP_R, RAIL_H, RAIL_W, layerHeight } from '../sim/level.js';

const UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const ghostMat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: .16, depthWrite: false });

function skyTexture(a, b) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(.1, a); q.addColorStop(.75, b); g.fillStyle = q; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function arrowTex(bg, fg) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.strokeStyle = fg; g.lineWidth = 16; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(30, 84); g.lineTo(64, 46); g.lineTo(98, 84); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

export class World {
  constructor(course, lv) {
    this.course = course; this.lv = lv; this.scene = new THREE.Scene(); this.state = { ride: null, pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0) };
    const k = this.k = new Kit(); k.lv = lv; this.scene.add(k.root); this.pulses = [];
    k.ride = id => this.state.ride?.id === id ? Math.max(this.state.ride.u, .0005) : 0;
    k.knob = id => lv.knobs[id]; k.fx = () => this.state.fx; k.over = () => !!this.state.over;
    k.ballPos = () => this.state.pos; k.rideDir = () => this.state.dir;
    k.pulse = (o, s = 1.25) => this.pulses.push({ o, s, t: 0, b: o.scale.clone() });
    k.floor = (tex, lv2, y, rep) => { const t = floorTex(...tex).clone(); t.needsUpdate = true; t.repeat.set(200 / 4 / rep * 1.2, 200 / 4 / rep * 1.2); k.own.push(t); const m = new THREE.Mesh(k.own3(new THREE.CircleGeometry(100, 40)), new THREE.MeshStandardMaterial({ map: t, roughness: .85 })); k.own.push(m.material); m.rotation.x = -Math.PI / 2; m.position.set(0, y, 12); m.receiveShadow = true; m.userData.keep = true; k.root.add(m); return m; };
    k.water = (a, b, lv2, y) => this.water(a, b, y);
    k.stars = (n = 420) => this.stars(n);

    const c = course; this.sky = skyTexture(c.sky[0], c.sky[1]); this.scene.background = this.sky; k.own.push(this.sky);
    if (c.id !== 'space') this.scene.fog = new THREE.Fog(c.sky[1], 42, 95);
    this.scene.add(new THREE.HemisphereLight(c.hemi[0], c.hemi[1], c.dark ? 1.75 : 1.9));
    const sun = this.sun = new THREE.DirectionalLight(c.sun, c.dark ? 2 : 2.3); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .07; this.scene.add(sun, sun.target);

    k.layers = lv.layers.map(L => this.layer(L)); this.cup();
    for (const z of lv.zones) if (z.look) this.zone(z);
    this.bars = (lv.def.bars || []).map(b => this.bar(b));
    for (const r of lv.rides) this.ride(r);
    this.posts = lv.posts.map(p => { if (!p.make) return null; const g = k.g(p.make(k)); g.position.set(p.x, p.y, p.z); g.rotation.y = Math.PI; g.userData.live = true; k.root.add(g); if (p.id && !k.anchors[p.id]) k.who(p.id, g, 2); return { g, p, v: null }; });
    this.movers = lv.movers.map(m => { if (!m.make) return null; const g = k.g(m.make(k)); g.userData.live = true; k.root.add(g); if (m.id && !k.anchors[m.id]) k.who(m.id, g, 2); return { m, g }; });
    this.picks = lv.pickups.map(p => { const g = k.g(p.make ? p.make(k) : p.fx === 'bubble' ? null : this.potion(p.fx)); g.userData.live = true; k.root.add(g); if (!k.anchors[p.id]) k.who(p.id, g, 1.5); return g; });
    lv.def.decor?.(k); course.env(k, lv); if (c.id === 'park' || c.id === 'sea') this.clouds(k); k.bake();
    this.bubble = null; this.last = 0;
    let R = 0; for (const L of lv.layers) for (const e of L.edges) for (const p of e.pts) R = Math.max(R, Math.hypot(p[0], p[1])); this.reach = R;
  }

  layer(L) {
    const k = this.k, d = this.course, hold = new THREE.Group(), g = new THREE.Group(); g.userData.live = true; hold.userData.live = true;
    const [st, a, b] = L.tex || ['plain', '#8fdc8a', '#7fcf79'];
    const pos = [], uv = [], thick = L.thick ?? .7;
    const h = (x, z) => layerHeight(L, x, z);
    for (const p of L.draw) {
      const cont = p[0].map(q => new THREE.Vector2(...q)), holes = p.slice(1).map(r => r.map(q => new THREE.Vector2(...q)));
      const tri = THREE.ShapeUtils.triangulateShape(cont, holes), V = [cont, ...holes].flat();
      const emit = (A, B, C, n) => {
        if (!L.flat && n < 9) {
          const E = [[A, B], [B, C], [C, A]].map(([p, q]) => Math.hypot(p.x - q.x, p.y - q.y)), m = Math.max(...E);
          if (m > .55) { const i = E.indexOf(m), [p, q, r] = i === 0 ? [A, B, C] : i === 1 ? [B, C, A] : [C, A, B]; const M = new THREE.Vector2((p.x + q.x) / 2, (p.y + q.y) / 2); emit(p, M, r, n + 1); emit(M, q, r, n + 1); return; }
        }
        const area = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y);
        for (const q of area > 0 ? [A, C, B] : [A, B, C]) { pos.push(q.x, h(q.x, q.y), q.y); uv.push(q.x / 4, q.y / 4); }
      };
      for (const t of tri) emit(V[t[0]], V[t[1]], V[t[2]], 0);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const nor = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { if (L.flat) { nor[i + 1] = 1; continue; } const x = pos[i], z = pos[i + 2], e = .05; tmp.set((h(x - e, z) - h(x + e, z)) / (2 * e), 1, (h(x, z - e) - h(x, z + e)) / (2 * e)).normalize(); nor[i] = tmp.x; nor[i + 1] = tmp.y; nor[i + 2] = tmp.z; }
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); k.own.push(geo);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: floorTex(st, a, b), roughness: L.surf === 'ice' ? .2 : .8, emissive: st === 'grid' ? new THREE.Color(b) : new THREE.Color(0), emissiveMap: st === 'grid' ? floorTex(st, a, b) : null, emissiveIntensity: .35 })); m.receiveShadow = true; k.own.push(m.material); m.position.y = L.i * .004;
    if (L.turn) { m.position.set(-L.turn.x, L.i * .004, -L.turn.z); const sp = new THREE.Group(); sp.position.set(L.turn.x, 0, L.turn.z); sp.add(m); g.add(sp); k.live(sp, t => { sp.rotation.y = -L.turn.w * t; }); } else g.add(m); // only the surface turns, not its rails
    // rails and skirts swept along the outline
    const railP = [[0, -.02], [0, RAIL_H * .8], [.05, RAIL_H], [RAIL_W - .05, RAIL_H], [RAIL_W, RAIL_H * .8], [RAIL_W, 0]], rp = [], sp = [];
    const quad = (o, a, b, c, d) => o.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (const e of L.edges) for (let i = 0, N = e.pts.length; i < N; i++) {
      const j = (i + 1) % N, P = (q, [o, y]) => [e.pts[q][0] + e.nor[q][0] * o, e.ys[q] + y, e.pts[q][1] + e.nor[q][1] * o];
      if (e.rail[i]) {
        for (let s = 0; s < railP.length - 1; s++) quad(rp, P(i, railP[s]), P(i, railP[s + 1]), P(j, railP[s + 1]), P(j, railP[s]));
        quad(sp, P(i, [RAIL_W, 0]), P(j, [RAIL_W, 0]), P(j, [RAIL_W * .8, -thick]), P(i, [RAIL_W * .8, -thick])); // skirt
        for (const [q, nb, f] of [[i, (i + N - 1) % N, 0], [j, j, 1]]) if (!e.rail[nb]) for (let s = 1; s < railP.length - 1; s++) f ? rp.push(...P(q, railP[0]), ...P(q, railP[s]), ...P(q, railP[s + 1])) : rp.push(...P(q, railP[0]), ...P(q, railP[s + 1]), ...P(q, railP[s]));
      } else quad(sp, P(i, [0, 0]), P(j, [0, 0]), P(j, [0, -thick]), P(i, [0, -thick]));
    }
    for (const [arr, c, gl] of [[rp, L.railc || d.rail, d.railGlow], [sp, L.side || d.side, 0]]) if (arr.length) {
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); q.computeVertexNormals(); k.own.push(q);
      const mt = mat({ c, side2: 1, ...(gl ? { glow: gl } : {}) }), w = new THREE.Mesh(q, mt); w.castShadow = arr === rp; w.receiveShadow = arr === sp; // shadows on the thin rails only show up as speckles
      g.add(w);
    }
    if (L.tilt) { const p = hold; p.position.set(L.tilt.x, 0, L.tilt.z); g.position.set(-L.tilt.x, 0, -L.tilt.z); p.add(g); k.root.add(p); k.live(p, t => { const s = L.tilt.fn(t); p.rotation.z = Math.atan(s[0]); p.rotation.x = -Math.atan(s[1]); }); }
    else if (L.move) { const p = hold; p.add(g); k.root.add(p); k.live(p, t => { const o = L.move(t); p.position.set(...o); }); }
    else k.root.add(g);
    if (L.on) g.visible = false; else if (L.needs) k.live(g, () => { g.visible = this.state.fx === L.needs; });
    return { def: L, group: g };
  }
  potion(fx) {
    const k = this.k, c = FX_LOOK[fx]?.c || '#ffffff', g = k.g(k.at(k.ball(.32, { c, glow: .55 }), 0, .4), k.at(k.cyl(.1, .13, .26, '#e8fbff'), 0, .75), k.at(k.cyl(.13, .11, .12, '#a8713c'), 0, .92)); k.face(g, { y: .44, z: .29, s: .1, gap: .22, my: -.15, cheeks: false }); return g;
  }
  cup() {
    const k = this.k, c = this.lv.cup, g = new THREE.Group(); g.position.set(c.x, c.y, c.z); g.userData.live = true;
    const wall = new THREE.Mesh(k.own3(new THREE.CylinderGeometry(CUP_R, CUP_R, .5, 24, 1, true)), mat({ c: '#2a2140', side2: 1 })); wall.position.y = -.25; const bot = k.rot(new THREE.Mesh(k.own3(new THREE.CircleGeometry(CUP_R, 24)), mat({ c: '#171127', flat: true })), -Math.PI / 2, 0, 0); bot.position.y = -.49;
    const ring = k.rot(k.torus(CUP_R + .03, .035, { c: '#ffffff', glow: .3 }), Math.PI / 2, 0, 0); ring.position.y = .035; g.add(wall, bot, ring);
    const flag = this.flag = new THREE.Group(); flag.userData.live = true; const pole = k.cyl(.035, .035, 2.6, '#ffffff'); pole.position.y = .9;
    const cl = new THREE.Mesh(k.own3(new THREE.PlaneGeometry(1.1, .7, 10, 1)), mat({ c: '#ff3b5c', side2: 1, glow: .25 })); cl.position.set(-.55, 1.85, 0); cl.castShadow = true; const base = cl.geometry.attributes.position.array.slice(); cl.userData.live = true;
    k.live(cl, t => { const p = cl.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = .55 - base[i * 3]; p.setZ(i, Math.sin(u * 5 - t * 6) * .09 * u); p.setY(i, base[i * 3 + 1] * (1 - u * .35)); } p.needsUpdate = true; });
    flag.add(pole, cl); g.add(flag); k.root.add(g);
  }
  zone(z) {
    const k = this.k, s = z.shapes[0], cx = s.reduce((a, p) => a + p[0], 0) / s.length, cz = s.reduce((a, p) => a + p[1], 0) / s.length, y = this.lv.yOf(cx, cz) + .03;
    const sh = new THREE.Shape(s.map(p => new THREE.Vector2(p[0], -p[1]))), g = k.own3(new THREE.ShapeGeometry(sh)); g.rotateX(-Math.PI / 2);
    const arrow = (bg, fg, v) => { const t = arrowTex(bg, fg); k.own.push(t); const p = g.attributes.position, uv = g.attributes.uv, a = Math.atan2(v[0], v[1]); for (let i = 0; i < p.count; i++) { const x = p.getX(i), q = p.getZ(i); uv.setXY(i, -(x * Math.cos(a) - q * Math.sin(a)) / 1.4 , (x * Math.sin(a) + q * Math.cos(a)) / 1.4); } return t; };
    let m;
    if (z.look === 'belt' || z.look === 'boost') { const v = z.belt || z.boost, t = z.look === 'belt' ? arrow('#4b4f63', '#8a90ab', v) : arrow('#ff3fa4', '#ffe45e', v); m = new THREE.MeshStandardMaterial({ map: t, roughness: .6 }); const sp = z.look === 'belt' ? Math.hypot(...v) / 1.4 : 2.5; k.anims.push({ o: null, fn: T => { t.offset.y = -(T * sp) % 1; } }); }
    else if (z.look === 'disco') { const cols = ['#ff7ad9', '#5ee7ff', '#ffd84d', '#7ee081'], t = arrowTex('#5a4a8a', '#ffffff'); k.own.push(t); m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, roughness: .4 }); const uv = g.attributes.uv, p = g.attributes.position; k.anims.push({ o: null, fn: T => { const b = T / 1.2, q = Math.floor(b), on = b - q < .5, v = z.dirs[(q + z.phase) % 4], a = Math.atan2(v[0], v[1]); if (z._q !== q) { z._q = q; for (let i = 0; i < p.count; i++) { const x = (p.getX(i) - cx) / 1.88, w = (p.getZ(i) - cz) / 1.88; uv.setXY(i, .5 - (x * Math.cos(a) - w * Math.sin(a)), .5 + (x * Math.sin(a) + w * Math.cos(a))); } uv.needsUpdate = true; } m.color.set(cols[(q + z.phase) % 4]); m.emissive.set(cols[(q + z.phase) % 4]); m.emissiveIntensity = on ? .9 : .1; } }); }
    else { m = new THREE.MeshStandardMaterial({ color: z.look, roughness: z.fx ? .12 : .4 }); if (z.fx && z.fx !== 'none') for (let i = 0; i < 4; i++) { const b = k.ball(.1, z.look), a = i * 1.7 + 1, R = .5; k.add(b); k.live(b, t => { const u = (t * .45 + i / 4) % 1; b.position.set(cx + Math.cos(a) * R, y - .06 + u * .1, cz + Math.sin(a) * R); b.scale.setScalar(.15 * Math.sin(u * Math.PI) + .001); }); } }
    k.own.push(m); const o = new THREE.Mesh(g, m); o.position.y = y; o.receiveShadow = true; o.userData.live = true; k.root.add(o);
  }
  bar(b) {
    if (b.make) { const k = this.k, g = k.g(b.make(k)); g.userData.live = true; k.root.add(g); const a = k.g(); a.position.set((b.a[0] + b.b[0]) / 2, 0, (b.a[1] + b.b[1]) / 2); k.add(a); if (b.id) k.who(b.id, a, 1.9); return { g, burn: -1 }; }
    const k = this.k, dx = b.b[0] - b.a[0], dz = b.b[1] - b.a[1], l = Math.hypot(dx, dz), r = b.r ?? .16, h = b.tall ?? Math.min(b.h ?? .5, .55), m = k.box(r * 2, h, l + r * 1.6, b.look || (this.course.railGlow ? { c: this.course.rail, glow: .5 } : this.course.rail), Math.min(.08, r * .6));
    k.add(m, (b.a[0] + b.b[0]) / 2, (b.y ?? 0) + h / 2 - .03, (b.a[1] + b.b[1]) / 2, Math.atan2(dx, dz));
  }
  ride(r) {
    if (r.tube) { const [c, rad] = r.tube, pts = Array.from({ length: 26 }, (_, i) => { const p = r.curve.at(i / 25 * r.curve.len); return [p[0], p[1], p[2]]; }).slice(1, -1); this.k.add(this.k.tube(pts, rad, { c, op: .5, rough: .3 }, { n: 80 })); }
    if (r.rail) for (const s of [-.45, .45]) { const pts = Array.from({ length: 44 }, (_, i) => { const p = r.curve.at(i / 43 * r.curve.len), q = r.curve.at(Math.min(r.curve.len, i / 43 * r.curve.len + .1)), o = r.curve.at(Math.max(0, i / 43 * r.curve.len - .1)); const ty = q[1] - o[1], tz = q[2] - o[2], l = Math.hypot(ty, tz) || 1; return [p[0] + s, p[1] - tz / l * .24, p[2] + ty / l * .24]; }); this.k.add(this.k.tube(pts, .09, { c: s < 0 ? '#ff7ad9' : '#5ee7ff', glow: .7 }, { n: 160 })); }
  }
  water(a, b, y) {
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, f: { value: new THREE.Color(this.course.sky[1]) } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 w;uniform float t;uniform vec3 a,b,f;
      float c(vec2 p){float d=9.;vec2 i=floor(p),r=fract(p);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=vec2(x,y);vec2 h=fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*437.58);vec2 q=g+.5+.42*sin(t*.9+6.28*h)-r;d=min(d,dot(q,q));}return d;}
      void main(){float v=c(w.xz*.42),u=c(w.xz*.42+.13);float e=smoothstep(.36,.62,v)*.5+smoothstep(.55,.8,u)*.5;vec3 k=mix(a,b,e*.75);float s=smoothstep(35.,90.,length(w.xz-vec2(0.,12.)));gl_FragColor=vec4(mix(k,f,s),1.);
      #include <colorspace_fragment>
      }` });
    const o = new THREE.Mesh(this.k.own3(new THREE.CircleGeometry(100, 40)), m); o.rotation.x = -Math.PI / 2; o.position.set(0, y, 12); o.userData.live = true; this.k.own.push(m); this.k.root.add(o); this.k.anims.push({ o, fn: t => { m.uniforms.t.value = t % 1000; } }); this.waterY = y;
  }
  stars(n) {
    const p = []; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, h = Math.random() * 1.6 - .5, r = 70; p.push(Math.cos(a) * r, h * 45, 12 + Math.sin(a) * r); if (h < 0 && this.course.id !== 'space') p[p.length - 2] *= -1; }
    const g = this.k.own3(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff7d6', size: 2.6, sizeAttenuation: false, fog: false })); o.userData.live = true; this.k.root.add(o);
  }
  /** Puffy clouds near the horizon, for the sunny courses. */
  clouds(k) {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.39996, r = 52 + (i * 17 % 13), y = 4.5 + (i * 7 % 9) * .6, s = 1.5 + (i * 5 % 7) * .22, x = Math.sin(a) * r, z = 12 + Math.cos(a) * r, tx = Math.cos(a), tz = -Math.sin(a);
      for (const [d, h, q] of [[-2.3, 0, .8], [-1, .55, 1.25], [.5, .8, 1.5], [1.9, .3, 1.05], [3, -.05, .65]]) { const b = k.ball(q * s, { c: '#ffffff', flat: true }, 1.15, .8, 1); b.castShadow = b.receiveShadow = false; k.add(b, x + tx * d * s, y + h * s, z + tz * d * s); }
    }
  }
  /** Speech bubble above a character. */
  say(id, text) {
    const a = this.k.anchors[id]; if (!text || !a) return false; text = this.words?.(text) ?? text; this.bubble?.removeFromParent();
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), f = '700 44px Nunito, sans-serif'; g.font = f; const words = text.split(' '), lines = ['']; for (const w of words) { const l = lines[lines.length - 1]; if (g.measureText(l + ' ' + w).width > 380 && l) lines.push(w); else lines[lines.length - 1] = l ? l + ' ' + w : w; }
    const W = Math.max(...lines.map(l => g.measureText(l).width)) + 60, H = lines.length * 52 + 44; cv.width = W; cv.height = H + 34; g.font = f; g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, 34); g.fill(); g.beginPath(); g.moveTo(W / 2 - 22, H - 8); g.lineTo(W / 2, H + 30); g.lineTo(W / 2 + 22, H - 8); g.fill(); g.fillStyle = '#2d2350'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => g.fillText(l, W / 2, 48 + i * 52));
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); s.renderOrder = 20; s.userData = { w: W / 150, h: (H + 34) / 150, age: 0, a }; s.center.set(.5, 0); this.scene.add(s); this.bubble = s; this.k.pulse(a.o, 1.12); return true;
  }
  /** React to a simulation event. Returns true if someone spoke. */
  event(e) {
    let id = e.id, say = e.say; const lv = this.lv;
    if (e.post !== undefined && e.type !== 'knock') { const p = lv.posts[e.post]; id = p.id; say = p.say; if (this.posts[e.post]) this.k.pulse(this.posts[e.post].g, 1.2); }
    if (e.type === 'knock') { const p = this.posts[e.post]; if (p) p.v = { x: e.vx * 4 + Math.random() - .5, y: 5, z: e.vz * 4 + 1, t: 0 }; if (e.left === 0) { id = 'strike'; say = 'STRIKE! You ghosted them all!'; } }
    if (e.type === 'arrow') this.arrow(); if (e.type === 'burn' && this.bars[e.bar]) this.bars[e.bar].burn = 0; if (e.type === 'grab' && this.picks[e.pick]) this.k.pulse(this.picks[e.pick], 1.6);
    for (const fn of this.k.handlers[id] || []) fn(e);
    const talk = say && (e.type !== 'wall' || e.speed > .8); if (talk) return this.say(id, say); return false;
  }
  /** Sir Quacks-a-Lot (or whoever is on archery duty) fires at the ball. */
  arrow() {
    const k = this.k, a = k.anchors.archer, g = k.g(k.rot(k.cyl(.035, .035, 1, '#a8713c', 6), Math.PI / 2, 0, 0), k.at(k.rot(k.cone(.1, .24, '#ff4d5e', 8), Math.PI / 2, 0, 0), 0, 0, .6), k.at(k.box(.22, .03, .2, '#ffffff', .01), 0, 0, -.45)); const from = new THREE.Vector3(); if (a) { a.o.getWorldPosition(from); from.y += 1.2; } else from.copy(this.state.pos).add(tmp.set(-4, 2, -4)); g.position.copy(from); this.scene.add(g); this.shot = { g, from, t: 0 }; if (a) k.pulse(a.o, 1.2);
  }
  resetPins() { for (const b of this.bars) if (b) { b.burn = -1; b.g.visible = true; b.g.scale.setScalar(1); } for (const p of this.posts) if (p?.v) { p.v = null; p.g.visible = true; p.g.rotation.set(0, Math.PI, 0); p.g.position.set(p.p.x, p.p.y, p.p.z); } }
  update(t, dt, view, cam) {
    const s = this.state; if (view) { tmp.set(view.x, view.y, view.z); if (view.ride) { tmp2.copy(tmp).sub(s.pos); if (tmp2.lengthSq() > 1e-5) s.dir.lerp(tmp2.normalize(), .3).normalize(); } else s.dir.copy(UP); s.pos.copy(tmp); s.ride = view.ride; s.fx = view.fx; }
    for (const a of this.k.anims) a.fn(t, a.o, dt);
    for (const q of this.movers) if (q) {
      const m = q.m, p = m.seg(t, this.lv.knobs), x2 = p[2] ?? p[0], z2 = p[3] ?? p[1], cx = (p[0] + x2) / 2, cz = (p[1] + z2) / 2; let y = m.y ?? Math.max(0, this.lv.yOf(cx, cz, (m.y1 ?? 1.2)));
      if (y < -50) y = 0; if (m.hop) y += Math.abs(Math.sin(t * m.hop)) * .35;
      const px = q.g.position.x, pz = q.g.position.z; q.g.position.set(cx, y, cz);
      if (p.length > 2) q.g.rotation.y = -Math.atan2(z2 - p[1], x2 - p[0]); else if (m.spinDir) { const d = cx - px, e = cz - pz; if (Math.hypot(d, e) > 1e-4) q.g.rotation.y = Math.atan2(d, e); } else if (m.faceMove) { const d = cx - px; if (Math.abs(d) > 1e-4) q.g.rotation.y += ((d > 0 ? 1.9 : 4.4) - q.g.rotation.y) * .12; } else if (m.roll) { q.g.rotation.x += (cz - pz) * 2; q.g.rotation.z -= (cx - px) * 2; } else q.g.rotation.y = Math.PI;
      if (m.shrink) q.g.scale.setScalar(Math.max(.01, Math.min(1, (m.shrink - Math.abs(cx)) * 1.6))); if (m.on && m.id === 'laser') q.g.visible = m.on(t);
    }
    this.lv.pickups.forEach((p, i) => { const q = p.at ? p.at(t) : [p.x, p.z], g = this.picks[i], y = this.lv.yOf(q[0], q[1], 3); g.visible = !p.on || p.on(t, this.lv.knobs); g.position.set(q[0], (p.y > 1 ? p.y : y > -50 ? y : 0) + Math.sin(t * 2.2 + i) * .08, q[1]); g.rotation.y = Math.PI + Math.sin(t * 1.3 + i) * .4; });
    for (const b of this.bars) if (b && b.burn >= 0) { b.burn += dt * 2.2; const u = Math.min(1, b.burn); b.g.scale.set(1, 1 - u + .001, 1); b.g.visible = u < 1; }
    const sh = this.shot; if (sh) { sh.t += dt / .32; sh.g.position.copy(sh.from).lerp(s.pos, Math.min(1, sh.t)); sh.g.lookAt(s.pos); if (sh.t >= 1) { sh.g.removeFromParent(); this.shot = null; } }
    for (const p of this.posts) if (p?.v) { const v = p.v; v.t += dt; v.y -= 14 * dt; p.g.position.x += v.x * dt; p.g.position.y += v.y * dt; p.g.position.z += v.z * dt; p.g.rotation.x += dt * 9; if (v.t > 1.5) p.g.visible = false; }
    this.pulses = this.pulses.filter(p => { p.t += dt * 2.6; const q = Math.min(1, p.t), w = 1 + (p.s - 1) * Math.sin(q * Math.PI * 3) * (1 - q); p.o.scale.set(p.b.x * w, p.b.y * (2 - w), p.b.z * w); if (q >= 1) p.o.scale.copy(p.b); return q < 1; });
    // googly eyes follow the ball
    for (const e of this.k.eyes) { tmp.copy(s.pos); e.e.worldToLocal(tmp); const l = tmp.length() || 1; e.pu.position.x += (tmp.x / l * e.s * .38 - e.pu.position.x) * .15; e.pu.position.y += (tmp.y / l * e.s * .38 - e.pu.position.y) * .15; e.e.scale.y = ((t + e.ph) % 4.2) < .13 ? .12 : 1; }
    const b = this.bubble; if (b) { const u = b.userData; u.age += dt; u.a.o.getWorldPosition(b.position); b.position.y += u.a.h; const k = Math.min(1, u.age * 6) * (u.age > 2.3 ? Math.max(0, 1 - (u.age - 2.3) * 4) : 1); const D = cam ? Math.min(2.2, Math.max(.75, cam.position.distanceTo(b.position) / 9)) : 1; b.scale.set(u.w * k * D + .001, u.h * k * D + .001, 1); if (cam) { tmp.copy(b.position).project(cam); const lim = .55; if (tmp.z < 1 && (Math.abs(tmp.x) > lim || tmp.y > .3)) { tmp.x = Math.max(-lim, Math.min(lim, tmp.x)); tmp.y = Math.max(-.2, Math.min(.3, tmp.y)); tmp.unproject(cam); b.position.copy(tmp); const D2 = Math.min(2.2, Math.max(.75, cam.position.distanceTo(tmp) / 9)); b.scale.set(u.w * k * D2 + .001, u.h * k * D2 + .001, 1); } } if (u.age > 2.6) { b.material.map.dispose(); b.material.dispose(); b.removeFromParent(); this.bubble = null; } }
    // anything standing between camera and ball goes glassy
    if (cam) { const A = cam.position, B = s.pos; for (const o of [...this.k.fades, ...this.occluders()]) { o.getWorldPosition(tmp); const f = o.userData.fade; tmp.y += f.h; tmp2.copy(B).sub(A); const L2 = tmp2.lengthSq(), q = Math.max(0, Math.min(.93, tmp.clone().sub(A).dot(tmp2) / L2)); tmp2.multiplyScalar(q).add(A); const hit = tmp2.distanceTo(tmp) < f.r && q > .02; if (hit !== !!f.on) { f.on = hit; o.traverse(m => { if (m.isMesh) { if (hit) { m.userData.mat = m.material; m.material = ghostMat; m.castShadow = false; } else { m.material = m.userData.mat || m.material; m.castShadow = true; } } }); } } }
    this.sun.target.position.copy(s.pos); this.sun.position.copy(s.pos).add(tmp.set(9, 20, -7));
  }
  occluders() { // big talking characters may block the view too
    if (!this._occ) { this._occ = []; const B = new THREE.Box3(), sz = new THREE.Vector3(); for (const o of new Set([...Object.values(this.k.anchors).map(a => a.o), ...this.posts.filter(Boolean).map(p => p.g)])) { if (o.userData.fade) continue; B.setFromObject(o); B.getSize(sz); if (sz.y < 1) continue; o.userData.fade = { r: Math.max(.5, Math.min(sz.x, sz.z) * .55), h: sz.y * .5 }; this._occ.push(o); } } return this._occ;
  }
  dispose() { this.k.dispose(); this.sun.shadow.map?.dispose(); }
}
