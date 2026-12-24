// Bot that proves every hole can be finished, and reports the fewest strokes it found.
import { COURSES } from '../src/courses/index.js';
import { compile } from '../src/sim/level.js';
import { Sim, powerToSpeed } from '../src/sim/ball.js';
export function solve(def, { maxDepth = 5, shots = 160, budget = 7000, seed = 1 } = {}) {
  const lv = compile(def), sim = new Sim(lv); sim.quiet = true;
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ways = {}, st = { oob: 0, long: 0, shots: 0, maxT: 0, aces: 0 };
  let front = [{ ...sim.save(), t: 0 }]; const seen = new Set(); const t0 = Date.now();
  for (let d = 1; d <= maxDepth; d++) {
    const next = []; let holed = 0, n = 0;
    front.sort((a, b) => Math.hypot(a.x - lv.cup.x, a.z - lv.cup.z) - Math.hypot(b.x - lv.cup.x, b.z - lv.cup.z));
    const pick = front.length > 24 ? [...front.slice(0, 12), ...Array.from({ length: 12 }, () => front[rnd() * front.length | 0])] : front;
    const per = d === 1 ? 1100 : shots;
    for (const p of pick) for (let i = 0; i < per; i++) {
      sim.t = rnd() * 40; const kn = []; for (const q of lv.knobDefs) { const v = lv.knobs[q.id] = q.vals ? q.vals[rnd() * q.vals.length | 0] : q.min + Math.round(rnd() * (q.max - q.min) / q.step) * q.step; kn.push(q.vals ? q.opts[q.vals.indexOf(v)] : ''); } const actAt = rnd() * 6; const used = new Set(p.used || []); kn.forEach(v => v && used.add(v)); sim.quiet = false; sim.events = []; sim.load(p); const a = rnd() * 6.283; sim.shoot(Math.sin(a), Math.cos(a), powerToSpeed(.1 + rnd() * .9));
      let g = 0; while (!sim.done && g++ < 4500) { sim.step(); if (sim.T > actAt && sim.canAct()) sim.act(); } for (const e of sim.events) if (e.type === 'ride' && e.id) used.add(e.id); else if (e.type === 'fx' && e.fx) used.add(e.fx); else if (['burn', 'fling'].includes(e.type)) used.add(e.type + (e.id || '').replace(/\d/, '')); n++; st.shots++; st.maxT = Math.max(st.maxT, sim.T); if (sim.T > 16) st.long++;
      if (isNaN(sim.x)) throw new Error('NaN in ' + def.name);
      if (sim.holed) { holed++; const w = [...used].sort().join('+') || 'plain'; ways[w] = (ways[w] || 0) + 1; } else if (sim.oob) st.oob++; else { const q = sim.save(); q.used = [...used]; const k = [q.fx, Math.round(q.x), Math.round(q.z), Math.round(q.y), q.plat].join(); if (!seen.has(k)) { seen.add(k); next.push(q); } }
      if (st.shots > budget && holed) break;
    }
    if (d === 1) st.aces = holed;
    if (holed) return { min: d, rate: (holed / n * 100).toFixed(2), cells: seen.size, ms: Date.now() - t0, ways, ...st };
    front = next; if (!front.length) break;
  }
  return { min: null, cells: seen.size, ms: Date.now() - t0, ...st, far: [...seen].slice(-5) };
}
if (process.argv[1]?.endsWith('solve.mjs')) {
  // One worker process per core, one hole at a time each. `node test/solve.mjs sea4 space` limits to matching holes.
  const { spawn } = await import('node:child_process'), os = await import('node:os');
  const all = COURSES.flatMap(c => c.holes.map((h, i) => ({ id: `${c.id}${i + 1}`, h })));
  if (process.argv[2] === '--one') { const { h, id } = all.find(x => x.id === process.argv[3]), r = solve(h); console.log(id.padEnd(9), h.name.padEnd(28), 'par', h.par, 'min', r.min, '| aces', r.aces, '| oob%', (r.oob / r.shots * 100).toFixed(0), 'long%', (r.long / r.shots * 100).toFixed(1), 'cells', r.cells, r.ms + 'ms', JSON.stringify(r.ways || {}), r.min ? '' : JSON.stringify(r.far)); process.exit(r.min ? 0 : 1); }
  const want = process.argv.slice(2), q = all.filter(x => !want.length || want.some(w => x.id.startsWith(w))), out = {}; let bad = 0;
  await Promise.all(Array.from({ length: Math.max(1, os.cpus().length - 1) }, async () => { while (q.length) { const x = q.shift(); await new Promise(res => { const p = spawn(process.execPath, [process.argv[1], '--one', x.id]); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('close', c => { if (c) bad++; out[x.id] = o.trim(); res(); }); }); } }));
  for (const x of all) if (out[x.id]) console.log(out[x.id]);
  process.exitCode = bad ? 1 : 0;
}
