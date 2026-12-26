import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws'; import { openStore } from './store.js'; import { Rooms } from './rooms.js'; import { cleanName } from './names.js'; import { META } from '../src/courses/meta.js'; import { LIMIT } from '../src/match.js';
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

export async function createApp(opts = {}) {
  const store = opts.store || await openStore(opts); const rooms = new Rooms(store, opts.rooms); const rounds = new Map(), hits = new Map(), files = new Map(); const minMs = opts.minRoundMs ?? 20e3;
  const json = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  const body = req => new Promise((ok, no) => { let s = ''; req.on('data', d => { s += d; if (s.length > 4000) { no(new Error('too big')); req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch (e) { no(e); } }); req.on('error', no); });
  const ipOf = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim();
  const limited = ip => { const n = (hits.get(ip) || 0) + 1; hits.set(ip, n); return n > 60; };
  const sweep = setInterval(() => { hits.clear(); const now = Date.now(); for (const [k, r] of rounds) if (now - r.at > 6 * 36e5) rounds.delete(k); }, 60e3); sweep.unref();
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x'); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'same-origin');
      if (url.pathname === '/healthz') { let db = true; try { await store.ping(); } catch { db = false; } return json(res, 200, { ok: true, store: store.kind, persistent: store.persistent, db }); }
      if (url.pathname === '/api/leaderboard') { const c = url.searchParams.get('course'); if (!Object.hasOwn(META, c)) return json(res, 400, { error: 'Unknown course' }); const rows = await store.top(c, url.searchParams.get('period') === 'week' ? 'week' : 'all', 50); const me = url.searchParams.get('pid'); return json(res, 200, { rows: rows.map(({ pid, ...r }) => ({ name: r.name, skin: r.skin, strokes: r.strokes, holes: r.holes, at: r.at, me: !!me && (pid === me || pid.startsWith(me + ':')) })) }); }
      if (url.pathname === '/api/round' && req.method === 'POST') { if (limited(ipOf(req))) return json(res, 429, { error: 'Slow down, speedy!' }); const b = await body(req); if (!Object.hasOwn(META, b.course)) return json(res, 400, { error: 'Unknown course' }); const id = crypto.randomUUID(); if (rounds.size > 20000) rounds.clear(); rounds.set(id, { course: b.course, at: Date.now(), n: 0 }); return json(res, 200, { id }); }
      if (url.pathname === '/api/scores' && req.method === 'POST') {
        if (limited(ipOf(req))) return json(res, 429, { error: 'Slow down, speedy!' }); const b = await body(req), r = rounds.get(b.round), par = r && META[r.course];
        if (!r || r.n >= 6 || Date.now() - r.at < minMs) return json(res, 400, { error: 'That round is not on our books.' });
        if (!Array.isArray(b.holes) || b.holes.length !== par.length || !b.holes.every(h => Number.isInteger(h) && h >= 1 && h <= LIMIT)) return json(res, 400, { error: 'That scorecard looks smudged.' });
        const pid = String(b.pid || '').replace(/[^\w:-]/g, '').slice(0, 60); if (!pid) return json(res, 400, { error: 'Missing player' });
        r.n++; const rank = await store.add({ pid, course: r.course, name: cleanName(b.name), skin: /^[a-z]{2,12}$/.test(b.skin) ? b.skin : 'chick', strokes: b.holes.reduce((a, c) => a + c, 0), holes: b.holes }); return json(res, 200, { rank });
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Nope' });
      let p; try { p = decodeURIComponent(url.pathname); } catch { p = '/'; } let f = path.normalize(path.join(PUB, p === '/' ? 'index.html' : p)); if (!f.startsWith(PUB + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { if (path.extname(p)) return json(res, 404, { error: 'Not found' }); f = path.join(PUB, 'index.html'); }
      const stat = fs.statSync(f), key = f + stat.mtimeMs; let e = files.get(key); if (!e) { const raw = fs.readFileSync(f), ext = path.extname(f); e = { raw, type: TYPES[ext] || 'application/octet-stream', etag: '"' + crypto.createHash('sha1').update(raw).digest('base64url') + '"' }; if (/\.(js|css|html|svg|json|webmanifest)$/.test(ext)) { e.br = zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }); e.gz = zlib.gzipSync(raw); } files.set(key, e); }
      const h = { 'content-type': e.type, etag: e.etag, vary: 'accept-encoding', 'cache-control': /woff2|png|jpg/.test(f) ? 'public, max-age=2592000' : 'no-cache' }; if (req.headers['if-none-match'] === e.etag) { res.writeHead(304, h); return res.end(); }
      const ae = String(req.headers['accept-encoding'] || ''); let out = e.raw; if (e.br && ae.includes('br')) { out = e.br; h['content-encoding'] = 'br'; } else if (e.gz && ae.includes('gzip')) { out = e.gz; h['content-encoding'] = 'gzip'; } h['content-length'] = out.length; res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : out);
    } catch (e) { console.error('request failed:', e.message); if (!res.headersSent) json(res, 500, { error: 'Oops, that one went in the bushes.' }); else res.end(); }
  });
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16384 }); wss.on('connection', ws => { ws.alive = true; ws.on('pong', () => { ws.alive = true; }); rooms.attach(ws); });
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 25e3); beat.unref();
  return { server, store, rooms, async close() { clearInterval(sweep); clearInterval(beat); rooms.close(); for (const c of wss.clients) c.terminate(); await new Promise(r => server.close(r)); await store.close(); } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = await createApp(), port = process.env.PORT || 3000; app.server.listen(port, '0.0.0.0', () => { console.log(`Goofy Golf is open on port ${port} (leaderboard: ${app.store.kind})`); if (!app.store.persistent) console.warn('Leaderboard is on local disk only. Set DATABASE_URL to keep scores across deploys.'); });
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { app.close().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
}
