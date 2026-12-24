// 2D shape helpers for course layouts. Points are [x, z]; +z is "up the hole".
export const TAU = Math.PI * 2;
const R = v => Math.round(v * 1000) / 1000;
export const poly = pts => pts.map(([x, z]) => [R(x), R(z)]);

/** Rectangle by corner ranges. */
export const box = (x0, z0, x1, z1) => poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
/** Rectangle by centre, size and rotation (radians). */
export function rect(x, z, w, d, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return poly([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]
    .map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]));
}
export function ellipse(x, z, rx, rz = rx, n = 40, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return poly(Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU, p = Math.cos(a) * rx, q = Math.sin(a) * rz;
    return [x + p * c - q * s, z + p * s + q * c];
  }));
}
export const circle = (x, z, r, n = 40) => ellipse(x, z, r, r, n);
/** Wobbly blob, deterministic. */
export function blob(x, z, r, wob = 0.15, lobes = 5, phase = 0, n = 56) {
  return poly(Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU;
    const q = r * (1 + wob * Math.sin(a * lobes + phase) * 0.6 + wob * Math.sin(a * 2 + phase * 2) * 0.4);
    return [x + Math.cos(a) * q, z + Math.sin(a) * q];
  }));
}
export function star(x, z, r1, r2, points = 5, rot = 0) {
  return poly(Array.from({ length: points * 2 }, (_, i) => {
    const a = i / (points * 2) * TAU + rot, r = i % 2 ? r2 : r1;
    return [x + Math.sin(a) * r, z + Math.cos(a) * r];
  }));
}
/** Annulus sector from angle a0 to a1 (0 = +x, quarter turn = +z). */
export function arc(x, z, r1, r2, a0 = 0, a1 = TAU, n = 48) {
  const out = [], inn = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n;
    out.push([x + Math.cos(a) * r2, z + Math.sin(a) * r2]);
    inn.push([x + Math.cos(a) * r1, z + Math.sin(a) * r1]);
  }
  return poly([...out, ...inn.reverse()]);
}
/** Smooth a polyline with Catmull-Rom. Works for 2D and 3D points. */
export function smooth(pts, per = 8) {
  const out = [], at = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
/** Curvy ribbon: returns many shapes (spread it into a layer's shapes). */
export function path(pts, width, { per = 7, sharp = false } = {}) {
  const c = sharp ? pts : smooth(pts, per), L = [], out = [];
  for (let i = 0; i < c.length; i++) {
    const p = c[Math.max(0, i - 1)], q = c[Math.min(c.length - 1, i + 1)];
    let dx = q[0] - p[0], dz = q[1] - p[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    let w = width / 2;
    if (sharp && i > 0 && i < c.length - 1) { // miter
      const a = c[i], ux = a[0] - p[0], uz = a[1] - p[1], ul = Math.hypot(ux, uz);
      w /= Math.max(0.4, Math.abs((ux * dx + uz * dz) / ul));
    }
    L.push([[c[i][0] - dz * w, c[i][1] + dx * w], [c[i][0] + dz * w, c[i][1] - dx * w]]);
  }
  for (let i = 0; i < L.length - 1; i++) out.push(poly([L[i][1], L[i + 1][1], L[i + 1][0], L[i][0]]));
  return out;
}
/** Straight bar segments approximating an arc, for inner walls. */
export function arcBars(x, z, r, a0, a1, n = 12, opt = {}) {
  const p = a => [x + Math.cos(a) * r, z + Math.sin(a) * r];
  return Array.from({ length: n }, (_, i) => ({ a: p(a0 + (a1 - a0) * i / n), b: p(a0 + (a1 - a0) * (i + 1) / n), ...opt }));
}
export function inRing(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const zi = r[i][1], zj = r[j][1];
    if ((zi > z) !== (zj > z) && x < (r[j][0] - r[i][0]) * (z - zi) / (zj - zi) + r[i][0]) c = !c;
  }
  return c;
}
export const inAny = (shapes, x, z) => shapes.some(s => inRing(s, x, z));
