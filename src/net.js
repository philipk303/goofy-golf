// WebSocket client with automatic reconnect.
export class Net {
  constructor(on) { this.on = on; this.q = []; this.tries = 0; }
  open() {
    this.dead = false; const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => {
      if (this.ws !== ws || this.dead) return; this.tries = 0; if (this.token) ws.send(JSON.stringify({ t: 'join', code: this.code, token: this.token })); for (const m of this.q.splice(0)) ws.send(m);
      this.on({ t: 'online' }); clearInterval(this.beat); this.beat = setInterval(() => this.send({ t: 'ping' }), 20000);
    };
    ws.onmessage = e => { if (this.ws !== ws || this.dead) return; const m = JSON.parse(e.data); if (m.t === 'you') { this.token = m.token; this.code = m.code; this.id = m.id; } this.on(m); };
    ws.onclose = e => {
      if (this.ws !== ws || this.dead) return; clearInterval(this.beat); if (e.code === 4000) { this.dead = true; return this.on({ t: 'moved' }); }
      this.on({ t: 'offline' }); this.tries++; setTimeout(() => { if (!this.dead) this.open(); }, Math.min(8000, 600 * this.tries));
    };
  }
  send(m) { if (m.t === 'join') this.asked = m.code; const s = JSON.stringify(m); if (this.ws?.readyState === 1) this.ws.send(s); else if (['create', 'join'].includes(m.t)) this.q.push(s); }
  close() { this.send({ t: 'leave' }); this.dead = true; clearInterval(this.beat); this.token = null; this.ws?.close(); }
}
