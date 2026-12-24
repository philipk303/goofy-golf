// Turn-taking and scoring rules. Shared by the server and by offline play.
export const LIMIT = 10;
export class Match {
  constructor(course, pars, players) {
    this.course = course; this.pars = pars; this.hole = 0; this.turnNo = 0; this.phase = 'play'; this.turn = null;
    this.players = players.map(p => ({ id: p.id, name: p.name, skin: p.skin, scores: [], strokes: 0, done: false, pos: null, left: false }));
    this.startHole(0);
  }
  get(id) { return this.players.find(p => p.id === id); }
  startHole(i) {
    this.hole = i; this.phase = 'play'; for (const p of this.players) { p.strokes = 0; p.done = p.left; p.pos = null; if (p.left) p.scores[i] = LIMIT; }
    this.turn = null; this.advance(i % this.players.length);
  }
  /** Give the turn to the next player still on this hole, starting at index i. */
  advance(i) {
    const n = this.players.length; this.turnNo++;
    for (let k = 0; k < n; k++) { const p = this.players[(i + k) % n]; if (!p.done && !p.left) { this.turn = p.id; return; } }
    this.turn = null; this.phase = 'score';
  }
  finish(p, score) { p.done = true; p.strokes = score; p.scores[this.hole] = score; }
  /** Result of one shot: { holed, oob, pos }. An out-of-bounds ball costs one extra stroke. */
  shot(id, r) {
    const p = this.get(id); if (this.phase !== 'play' || this.turn !== id || !p) return false;
    p.strokes += r.oob ? 2 : 1; if (r.pos) p.pos = r.pos;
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
