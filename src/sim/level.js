// Turns a hole definition into collision data. No rendering code: also runs in Node for tests.
import pc from 'polygon-clipping';
import { inRing, inAny, circle } from './shapes.js';
const union = pc.union, difference = pc.difference;

export const BALL_R = 0.2, CUP_R = 0.36, RAIL_W = 0.26, RAIL_H = 0.42;

const close = r => [...r, r[0]];
function bbox(rings) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const r of rings) for (const [x, z] of r) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); }
  return [a, b, c, d];
}
export function layerHeight(L, x, z) {
  return typeof L.y === 'function' ? L.y(x, z) : (L.y || 0);
}
export function inLayer(L, x, z) {
  const b = L.bbox;
  if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) return false;
  for (const p of L.polys) {
    if (!inRing(p[0], x, z)) continue;
    let hole = false;
    for (let i = 1; i < p.length; i++) if (inRing(p[i], x, z)) { hole = true; break; }
    if (!hole) return true;
  }
  return false;
}

export function compile(def) {
  const layers = def.layers.map((l, i) => {
    let mp = union(...l.shapes.map(s => [close(s)]));
    if (l.cut?.length) mp = difference(mp, ...l.cut.map(s => [close(s)]));
    const polys = mp.map(p => p.map(r => r.slice(0, -1).filter((q, k, a) => {
      const n = a[(k + 1) % a.length]; return Math.hypot(q[0] - n[0], q[1] - n[1]) > 0.004;
    })));
    const L = { rail: true, ...l, i, polys, flat: typeof l.y !== 'function' };
    L.bbox = bbox(polys.map(p => p[0]));
    L.dyn = !!(l.move || l.tilt);
    return L;
  });
  const walls = [];
  for (const L of layers) L.edges = [];
  for (const L of layers) {
    const near = layers.filter(o => o !== L && !o.dyn && !L.dyn && o.bbox[0] < L.bbox[2] + .2 && o.bbox[2] > L.bbox[0] - .2 && o.bbox[1] < L.bbox[3] + .2 && o.bbox[3] > L.bbox[1] - .2);
    const gaps = L.gaps || [];
    const gb = gaps.length && bbox(gaps);
    for (const p of L.polys) for (const r of p) {
      const pts = [];
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const hit = bb => Math.min(a[0], b[0]) < bb[2] + .2 && Math.max(a[0], b[0]) > bb[0] - .2 && Math.min(a[1], b[1]) < bb[3] + .2 && Math.max(a[1], b[1]) > bb[1] - .2;
        const fine = near.some(o => hit(o.bbox)) || (gb && hit(gb));
        const n = Math.max(1, Math.ceil(len / (fine ? 0.14 : L.flat ? 1e9 : 0.6)));
        for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
      }
      // outward offset normals per vertex (interior is on the left of each edge)
      const N = pts.length, nor = pts.map((q, i) => {
        const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
        let x1 = q[1] - a[1], z1 = a[0] - q[0], x2 = b[1] - q[1], z2 = q[0] - b[0];
        const l1 = Math.hypot(x1, z1) || 1, l2 = Math.hypot(x2, z2) || 1; x1 /= l1; z1 /= l1; x2 /= l2; z2 /= l2;
        let mx = x1 + x2, mz = z1 + z2; const m = mx * mx + mz * mz;
        if (m < 0.1) return [x1, z1];
        const k = Math.min(2 / m, 1.6 / Math.sqrt(m)); return [mx * k, mz * k];
      });
      const ys = pts.map(q => layerHeight(L, q[0], q[1]));
      const rail = pts.map((q, i) => {
        if (L.rail === false) return false;
        const j = (i + 1) % N, b = pts[j], mx = (q[0] + b[0]) / 2, mz = (q[1] + b[1]) / 2, h = (ys[i] + ys[j]) / 2;
        if (gaps.length && inAny(gaps, mx, mz)) return false;
        let ex = b[1] - q[1], ez = q[0] - b[0]; const l = Math.hypot(ex, ez) || 1; ex /= l; ez /= l;
        for (const o of near) for (const e of [.04, .14]) {
          const px = mx + ex * e, pz = mz + ez * e;
          if (inLayer(o, px, pz) && Math.abs(layerHeight(o, px, pz) - h) < 0.4) return false;
        }
        return true;
      });
      L.edges.push({ pts, nor, ys, rail });
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, o = RAIL_W / 2;
        const lo = Math.min(ys[i], ys[j]), hi = Math.max(ys[i], ys[j]);
        const off = rail[i] ? o : 0.02;
        walls.push({
          x1: pts[i][0] + nor[i][0] * off, z1: pts[i][1] + nor[i][1] * off, x2: pts[j][0] + nor[j][0] * off, z2: pts[j][1] + nor[j][1] * off,
          r: rail[i] ? o : 0.02, y0: lo - (L.thick ?? 0.7), y1: rail[i] ? hi + (L.railTop ?? 0.75) : lo - 0.3, bounce: 0.74, rail: rail[i], L: L.dyn ? L : null
        });
      }
    }
  }
  for (const [i, b] of (def.bars || []).entries()) {
    const y = b.y ?? 0; walls.push({ bar: i, burn: b.burn, tiny: b.tiny, on: b.on, x1: b.a[0], z1: b.a[1], x2: b.b[0], z2: b.b[1], r: b.r ?? 0.16, y0: y - .5, y1: y + (b.h ?? 0.8), bounce: b.bounce ?? 0.74, say: b.say, L: null });
  }
  const posts = (def.posts || []).map((p, i) => ({ r: 0.4, bounce: 0.8, h: 1.2, ...p, i, y: p.y ?? 0 }));
  for (const p of posts) walls.push({ x1: p.x, z1: p.z, x2: p.x, z2: p.z, r: p.r, y0: p.y - .5, y1: p.y + p.h, bounce: p.bounce, post: p.i, knock: p.knock, burn: p.burn, fling: p.fling, L: null });

  const grid = new Map(), C = 2, dynWalls = [];
  for (const w of walls) {
    if (w.L) { dynWalls.push(w); continue; }
    const e = w.r + 0.3;
    for (let i = Math.floor((Math.min(w.x1, w.x2) - e) / C); i <= Math.floor((Math.max(w.x1, w.x2) + e) / C); i++)
      for (let j = Math.floor((Math.min(w.z1, w.z2) - e) / C); j <= Math.floor((Math.max(w.z1, w.z2) + e) / C); j++) {
        const k = i * 1000 + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(w);
      }
  }
  const lv = {
    def, layers, walls, dynWalls, grid, posts,
    zones: (def.zones || []).map(z => ({ ...z, bb: bbox(z.shapes) })),
    movers: def.movers || [], wells: def.wells || [], triggers: (def.triggers || []).map((t, i) => ({ ...t, i })),
    pickups: (def.pickups || []).map((p, i) => ({ r: .55, y: .5, ...p, i })), knobDefs: def.knobs || [], knobs: Object.fromEntries((def.knobs || []).map(k => [k.id, k.init ?? 0])),
    g: def.gravity ?? 14, limit: 10
  };
  lv.rides = (def.rides || []).map((r, i) => ({ r: 0.5, speed: 7, ...r, i, curve: curve3(typeof r.path === 'function' ? r.path(0, lv.knobs) : r.path) }));
  const yOf = (x, z, hint = 1e9) => { let h = -1e9; for (const L of layers) if (inLayer(L, x, z)) { const y = layerHeight(L, x, z); if (y > h && y <= hint) h = y; } return h; };
  lv.yOf = yOf;
  lv.cup = { x: def.cup[0], z: def.cup[1], y: yOf(def.cup[0], def.cup[1], def.cupY ?? 1e9) };
  lv.cupLayer = layers.filter(L => inLayer(L, lv.cup.x, lv.cup.z) && Math.abs(layerHeight(L, lv.cup.x, lv.cup.z) - lv.cup.y) < .01)[0];
  lv.tee = { x: def.tee[0], z: def.tee[1], y: yOf(def.tee[0], def.tee[1], def.teeY ?? 1e9) + BALL_R };
  lv.killY = def.killY ?? Math.min(...layers.map(L => Math.min(...L.edges.flatMap(e => e.ys)))) - 2.2;
  // floor polygons for drawing: the cup is a real hole in the mesh
  for (const L of layers) L.draw = L === lv.cupLayer ? difference(L.polys.map(p => p.map(close)), [close(circle(lv.cup.x, lv.cup.z, CUP_R, 24))]).map(p => p.map(r => r.slice(0, -1))) : L.polys;
  return lv;
}

/** Arc-length parametrised smooth 3D curve. */
export function curve3(pts, per = 14) {
  const p = [];
  const at = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      p.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  p.push(pts[pts.length - 1]);
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]));
  const len = s[s.length - 1];
  return {
    pts: p, len,
    at(d) {
      d = Math.max(0, Math.min(len, d)); let lo = 0, hi = s.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m] <= d) lo = m; else hi = m; }
      const f = (d - s[lo]) / (s[hi] - s[lo] || 1); return [0, 1, 2].map(j => p[lo][j] + (p[hi][j] - p[lo][j]) * f);
    }
  };
}
