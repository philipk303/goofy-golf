// Online rooms: turn order lives here; the shooting player's device simulates the ball and everyone else watches the stream.
import crypto from 'node:crypto';
import { Match } from '../src/match.js'; import { META } from '../src/courses/meta.js'; import { cleanName } from './names.js';
const AB = 'BCDFGHJKLMNPQRSTVWXZ', MAX = 6; const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e4;
const FXS = ['sticky', 'slick', 'fire', 'tiny', 'frost'];
const knobs = o => { const e = o && typeof o === 'object' ? Object.entries(o) : []; return e.length && e.length <= 4 && e.every(([k, v]) => /^[a-z]{1,12}$/.test(k) && num(v)) ? Object.fromEntries(e) : undefined; };
const skinOk = s => /^[a-z]{2,12}$/.test(s) ? s : 'chick';
export class Rooms {
  constructor(store, { turnMs = 90e3, goneMs = 20e3, scoreMs = 25e3 } = {}) { this.store = store; this.rooms = new Map(); this.opt = { turnMs, goneMs, scoreMs }; this.timer = setInterval(() => this.tick(), 1000); this.timer.unref?.(); }
  close() { clearInterval(this.timer); }
  attach(ws) {
    ws.budget = 80; ws.on('error', () => {});
    ws.on('message', raw => { if (raw.length > 12000) return ws.close(1009); let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return; if (ws.budget-- <= 0) return; try { this.handle(ws, m); } catch (e) { console.error('room error', e); } });
    ws.on('close', () => { const { room, seat } = ws; if (room && seat?.ws === ws) { seat.ws = null; seat.gone = Date.now(); this.sync(room); } });
  }
  send(ws, m) { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); }
  cast(room, m, except) { const s = JSON.stringify(m); for (const p of room.seats) if (p.ws && p.ws !== except && p.ws.readyState === 1) p.ws.send(s); }
  snapshot(room) { return { t: 'room', code: room.code, host: room.host, course: room.course, phase: room.match ? room.match.phase : 'lobby', seats: room.seats.map(s => ({ id: s.id, name: s.name, skin: s.skin, on: !!s.ws })), match: room.match?.state() || null, ranks: room.ranks || null }; }
  sync(room) { this.cast(room, this.snapshot(room)); }
  join(ws, room, m) {
    const seat = { id: crypto.randomBytes(4).toString('hex'), token: crypto.randomBytes(16).toString('hex'), pid: String(m.pid || '').replace(/[^\w-]/g, '').slice(0, 40) || crypto.randomUUID(), name: cleanName(m.name), skin: skinOk(m.skin), ws };
    const base = seat.name; let i = 2; while (room.seats.some(s => s.name === seat.name)) seat.name = `${base.slice(0, 11)} ${i++}`;
    room.seats.push(seat); ws.room = room; ws.seat = seat; this.send(ws, { t: 'you', id: seat.id, token: seat.token, code: room.code }); return seat;
  }
  handle(ws, m) {
    const { room, seat } = ws;
    if (m.t === 'ping') return this.send(ws, { t: 'pong' });
    if (!room) {
      if (m.t === 'create') { if (this.rooms.size > 2000) return this.send(ws, { t: 'err', msg: 'The clubhouse is full. Try again soon!' }); let code; do code = Array.from({ length: 4 }, () => AB[crypto.randomInt(AB.length)]).join(''); while (this.rooms.has(code)); const r = { code, seats: [], course: META[m.course] ? m.course : 'snack', match: null, touched: Date.now() }; this.rooms.set(code, r); r.host = this.join(ws, r, m).id; return this.sync(r); }
      if (m.t === 'join') {
        const r = this.rooms.get(String(m.code || '').toUpperCase()); if (!r) return this.send(ws, { t: 'err', code: 'gone', msg: 'No game with that code. Check the letters?' });
        const back = m.token && r.seats.find(s => s.token === m.token); if (back) { if (back.ws && back.ws !== ws) { back.ws.seat = null; back.ws.close(4000, 'moved'); } back.ws = ws; back.gone = 0; ws.room = r; ws.seat = back; this.send(ws, { t: 'you', id: back.id, token: back.token, code: r.code }); return this.sync(r); }
        if (r.match && r.match.phase !== 'final') return this.send(ws, { t: 'err', msg: 'That game already teed off!' }); if (r.seats.length >= MAX) return this.send(ws, { t: 'err', msg: 'That game is full (6 golfers max).' }); this.join(ws, r, m); return this.sync(r);
      } return;
    }
    room.touched = Date.now(); const M = room.match, mine = M?.phase === 'play' && M.turn === seat.id;
    switch (m.t) {
      case 'course': if (room.host === seat.id && (!M || M.phase === 'final') && META[m.course]) { room.course = m.course; this.sync(room); } break;
      case 'start': if (room.host !== seat.id || (M && M.phase !== 'final')) break; room.seats = room.seats.filter(s => s.ws); room.ranks = null; room.began = Date.now(); room.match = new Match(room.course, META[room.course], room.seats, { away: p => p.dist ?? 1e6 }); this.turnClock(room); this.sync(room); break;
      case 'aim': if (mine && num(m.a) && num(m.p) && num(m.k)) this.cast(room, { t: 'aim', a: m.a, p: m.p, k: m.k, kn: knobs(m.kn), n: M.turnNo }, ws); break;
      case 'fr': if (mine && Array.isArray(m.f) && m.f.length < 60) { room.moving = Date.now(); this.cast(room, { t: 'fr', f: m.f, n: M.turnNo }, ws); } break;
      case 'end': { if (!mine || m.n !== M.turnNo) break; const p = m.pos, pos = p && num(p.x) && num(p.y) && num(p.z) ? { x: p.x, y: p.y, z: p.z, plat: Number.isInteger(p.plat) ? p.plat : -1, ...(FXS.includes(p.fx) ? { fx: p.fx } : {}), ...(knobs(p.kn) ? { kn: knobs(p.kn) } : {}) } : null; M.shot(seat.id, { holed: m.holed === true, oob: m.oob === true, pos, d: num(m.d) ? Math.max(0, m.d) : undefined }); this.turnClock(room); this.sync(room); break; }
      case 'next': if (M?.phase === 'score') { M.next(); this.turnClock(room); this.sync(room); this.finish(room); } break;
      case 'emote': if (Number.isInteger(m.e) && m.e >= 0 && m.e < 12) this.cast(room, { t: 'emote', id: seat.id, e: m.e }); break;
      case 'leave': this.leave(room, seat); ws.room = ws.seat = null; break;
    }
  }
  turnClock(room) { room.since = Date.now(); room.moving = 0; }
  leave(room, seat) { const M = room.match; if (M && M.phase !== 'final') M.leave(seat.id); room.seats = room.seats.filter(s => s !== seat); if (room.host === seat.id) room.host = (room.seats.find(s => s.ws) || room.seats[0])?.id; if (!room.seats.length) return this.rooms.delete(room.code); this.turnClock(room); this.sync(room); }
  async finish(room) {
    const M = room.match; if (M.phase !== 'final' || M.saved) return; M.saved = true; const ranks = {};
    for (const p of M.players) if (!p.left) { const s = room.seats.find(q => q.id === p.id); if (!s) continue; const strokes = p.scores.reduce((a, b) => a + b, 0); try { ranks[p.id] = await this.store.add({ pid: s.pid, course: M.course, name: s.name, skin: s.skin, strokes, holes: p.scores }); } catch (e) { console.error('Could not save score:', e.message); } }
    room.ranks = ranks; this.sync(room);
  }
  tick() {
    const now = Date.now(); for (const room of this.rooms.values()) {
      for (const s of room.seats) if (s.ws) s.ws.budget = Math.min(120, s.ws.budget + 40);
      if (!room.seats.some(s => s.ws)) { if (now - room.touched > 10 * 60e3) this.rooms.delete(room.code); continue; } const M = room.match; room.touched = now;
      if (!M || M.phase === 'final') { for (const s of room.seats.filter(s => !s.ws && now - s.gone > 60e3)) this.leave(room, s); continue; }
      if (M.phase === 'play') { const s = room.seats.find(q => q.id === M.turn), idle = now - Math.max(room.since, room.moving || 0); if (idle > (s?.ws ? this.opt.turnMs : this.opt.goneMs)) { M.shot(M.turn, { nap: true }); this.cast(room, { t: 'toast', msg: `${s?.name || 'A golfer'} dozed off. Next!` }); this.turnClock(room); this.sync(room); } }
      else if (M.phase === 'score' && now - room.since > this.opt.scoreMs) { M.next(); this.turnClock(room); this.sync(room); this.finish(room); }
    }
  }
}
