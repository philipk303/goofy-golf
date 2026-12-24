// Leaderboard storage: Postgres when DATABASE_URL is set, otherwise a JSON-lines file.
import fs from 'node:fs'; import path from 'node:path';
const WEEK = 7 * 864e5;
export async function openStore({ url = process.env.DATABASE_URL, dir = process.env.DATA_DIR || 'data' } = {}) {
  if (url) {
    const { default: pg } = await import('pg');
    const local = /@(localhost|127\.0\.0\.1|dpg-[^.@/]+)([:/]|$)/.test(url); // Render's internal hostnames do not use TLS
    const pool = new pg.Pool({ connectionString: url, max: 5, ssl: local || /sslmode=/.test(url) ? undefined : { rejectUnauthorized: true } });
    pool.on('error', e => console.error('Database connection dropped:', e.message));
    await pool.query(`CREATE TABLE IF NOT EXISTS scores (id BIGSERIAL PRIMARY KEY, pid TEXT NOT NULL, course TEXT NOT NULL, name TEXT NOT NULL, skin TEXT NOT NULL, strokes INT NOT NULL, holes JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await pool.query('CREATE INDEX IF NOT EXISTS scores_board ON scores (course, strokes, created_at)');
    return {
      kind: 'postgres', persistent: true, ping: () => pool.query('SELECT 1'), close: () => pool.end(),
      async add(s) { await pool.query('INSERT INTO scores (pid, course, name, skin, strokes, holes) VALUES ($1,$2,$3,$4,$5,$6)', [s.pid, s.course, s.name, s.skin, s.strokes, JSON.stringify(s.holes)]); return rank(await this.top(s.course, 'all', 1e4), s); },
      async top(course, period, limit) { const r = await pool.query(`SELECT * FROM (SELECT DISTINCT ON (pid) pid, name, skin, strokes, holes, created_at AS at FROM scores WHERE course=$1 AND ($2::timestamptz IS NULL OR created_at > $2) ORDER BY pid, strokes, created_at) q ORDER BY strokes, at LIMIT $3`, [course, period === 'week' ? new Date(Date.now() - WEEK) : null, limit]); return r.rows.map(x => ({ ...x, at: +new Date(x.at) })); }
    };
  }
  fs.mkdirSync(dir, { recursive: true }); const file = path.join(dir, 'scores.jsonl'); const rows = [];
  if (fs.existsSync(file)) for (const l of fs.readFileSync(file, 'utf8').split('\n')) if (l) try { rows.push(JSON.parse(l)); } catch { /* skip a half-written last line */ }
  return {
    kind: 'file', persistent: !!process.env.DATA_DIR, ping: async () => {}, close: async () => {},
    async add(s) { const r = { ...s, at: Date.now() }; rows.push(r); await fs.promises.appendFile(file, JSON.stringify(r) + '\n'); return rank(await this.top(s.course, 'all', 1e4), s); },
    async top(course, period, limit) { const best = new Map(), min = period === 'week' ? Date.now() - WEEK : 0; for (const r of rows) if (r.course === course && r.at > min) { const b = best.get(r.pid); if (!b || r.strokes < b.strokes) best.set(r.pid, r); } return [...best.values()].sort((a, b) => a.strokes - b.strokes || a.at - b.at).slice(0, limit); }
  };
}
const rank = (list, s) => list.findIndex(r => r.pid === s.pid) + 1;
