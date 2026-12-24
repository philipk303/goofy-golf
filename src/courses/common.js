import { TAU } from '../sim/shapes.js';
export const F = Math.PI;
export const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
/** Height ramp along z. */
export const ramp = (z0, z1, y0, y1) => (x, z) => y0 + (y1 - y0) * Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
/** Smooth hill centred at x, z. */
export const hill = (x0, z0, r, h) => (x, z) => h * sm(1 - Math.hypot(x - x0, z - z0) / r);
/** Back-and-forth with a pause at each end: 0..1. */
export const shuttle = (t, period, dwell = .3) => { const u = ((t / period) % 1 + 1) % 1, k = u < .5 ? u * 2 : 2 - u * 2; return sm((k - dwell / 2) / (1 - dwell)); };
export const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Sprinkle props around the course without covering it. */
export function scatter(k, lv, makers, n, { seed = 5, margin = 1.2, spread = 11, y = 0, keep = [] } = {}) {
  const r = rng(seed), pts = lv.layers.flatMap(L => L.edges.flatMap(e => e.pts)); let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const [x, z] of pts) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); }
  const used = [...keep, ...(lv.def.keep || [])];
  let made = 0;
  for (let tries = 0; tries < n * 25 && made < n; tries++) {
    const x = a - spread + r() * (c - a + spread * 2), z = b - 3 + r() * (d - b + spread + 5), m = makers[made % makers.length], R = m.r ?? 1;
    if (Math.abs(x) < 3 && z < lv.tee.z + 1) continue;
    if (pts.some(p => Math.hypot(p[0] - x, p[1] - z) < R + margin + (z < lv.tee.z + 2 ? 1.5 : 0))) continue;
    if (lv.layers.some(L => { const [q, w] = L.edges[0].pts[0]; return false && q + w; })) continue;
    if (lv.def.layers.some(L => L.shapes.some(s => inside(s, x, z)))) continue;
    if ((lv.def.rides || []).some(rd => rd.path.some(p => Math.hypot(p[0] - x, p[2] - z) < R + .8))) continue;
    if (used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + R)) continue;
    used.push([x, z, R]); const o = m.make(k, r); k.add(o, x, m.y ?? y, z, m.turn ? r() * TAU : F + (r() - .5) * .8, .85 + r() * .4); if (m.after) m.after(k, o, r);
    made++;
  }
}
function inside(r, x, z) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }
