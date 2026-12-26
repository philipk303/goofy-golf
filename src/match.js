// Turn-taking and scoring rules. Shared by the server and by offline play.
export const LIMIT = 10;
export class Match {
  /** Pass `away` (player => distance to the cup) to play by golf order: everyone tees off, then the farthest ball plays. Without it, turns go round in a circle. */
  constructor(course, pars, players, { away } = {}) {
    this.away = away; this.tee = players.map(p => p.id); this.course = course; this.pars = pars; this.hole = 0; this.turnNo = 0; this.phase = 'play'; this.turn = null;
    this.players = players.map(p => ({ id: p.id, name: p.name, skin: p.skin, scores: [], strokes: 0, done: false, pos: null, left: false }));
    this.startHole(0);
  }
  /** Carry on from what save() returned (a reload, or coming back later). */
  static restore(saved, { away } = {}) { return Object.assign(Object.create(Match.prototype), structuredClone(saved), { away }); }
  save() { const { away, ...rest } = this; return rest; }
  get(id) { return this.players.find(p => p.id === id); }
  startHole(i) {
    this.hole = i; this.phase = 'play'; for (const p of this.players) { p.strokes = 0; p.done = p.left; p.pos = null; if (p.left) p.scores[i] = LIMIT; }
    // honours: best score on the last hole tees off first, ties keep the previous order
    if (this.away && i) this.tee = this.tee.map((id, k) => ({ id, k, s: this.get(id).scores[i - 1] })).sort((a, b) => a.s - b.s || a.k - b.k).map(q => q.id);
    this.turn = null; this.advance(i % this.players.length);
  }
  /** Give the turn to the next player still on this hole, starting at index i. */
  advance(i) {
    const n = this.players.length; this.turnNo++;
    if (this.away) {
      const all = this.tee.map(id => this.get(id)).filter(p => !p.done && !p.left), awake = all.filter(p => !(p.nap >= this.turnNo)), live = awake.length ? awake : all; let next = live.find(p => !p.strokes);
      if (!next && live.length) { const d = live.map(p => this.away(p)); next = live[d.indexOf(Math.max(...d))]; }
      this.turn = next?.id ?? null; if (!next) this.phase = 'score'; return;
    }
    for (let k = 0; k < n; k++) { const p = this.players[(i + k) % n]; if (!p.done && !p.left) { this.turn = p.id; return; } }
    this.turn = null; this.phase = 'score';
  }
  finish(p, score) { p.done = true; p.strokes = score; p.scores[this.hole] = score; }
  /** Result of one shot: { holed, oob, pos, d (distance left to the cup), nap (timed out: let the others play first) }. An out-of-bounds ball costs one extra stroke. */
  shot(id, r) {
    const p = this.get(id); if (this.phase !== 'play' || this.turn !== id || !p) return false;
    p.strokes += r.oob ? 2 : 1; if (r.pos) { p.pos = r.pos; p.dist = r.d; }
    if (r.nap) p.nap = this.turnNo + this.players.filter(q => q !== p && !q.done && !q.left).length;
    if (r.holed) this.finish(p, Math.min(p.strokes, LIMIT)); else if (p.strokes >= LIMIT) this.finish(p, LIMIT);
    this.advance(this.players.indexOf(p) + 1); return true;
  }
  leave(id) {
    const p = this.get(id); if (!p || p.left) return; p.left = true; if (!p.done) this.finish(p, LIMIT);
    if (this.phase === 'play' && this.turn === id) this.advance(this.players.indexOf(p) + 1);
  }
  next() { if (this.phase !== 'score') return false; if (this.hole + 1 >= this.pars.length) { this.phase = 'final'; this.turnNo++; } else this.startHole(this.hole + 1); return true; }
  state() { return { course: this.course, hole: this.hole, phase: this.phase, turn: this.turn, turnNo: this.turnNo, players: this.players.map(p => ({ ...p, scores: [...p.scores] })) }; }
}
export const total = p => p.scores.reduce((a, b) => a + (b || 0), 0);
