// All sound is synthesised, so there is nothing to download.
let ac, master, musicGain, noiseBuf; const pref = { sound: true, music: true };
export function setAudio(p) { Object.assign(pref, p); if (musicGain) musicGain.gain.setTargetAtTime(pref.music ? .16 : 0, ac.currentTime, .1); }
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination);
  musicGain = ac.createGain(); musicGain.gain.value = pref.music ? .16 : 0; musicGain.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(f0, f1, dur, { type = 'sine', vol = .3, at = 0, out = master, attack = .005 } = {}) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .03); }
function noise(dur, f0, f1, { vol = .3, at = 0, q = 1, type = 'bandpass' } = {}) { const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + .02); }
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const S = {
  putt: v => { noise(.05, 2600, 900, { vol: .25 + v * .02 }); tone(520, 240, .09, { type: 'triangle', vol: .3 }); },
  wall: v => { tone(300 + v * 12, 150, .08, { type: 'triangle', vol: Math.min(.35, .06 + v * .03) }); noise(.03, 1800, 700, { vol: Math.min(.2, v * .02) }); },
  boing: () => { tone(180, 620, .13, { type: 'sine', vol: .35 }); tone(620, 260, .22, { type: 'sine', vol: .28, at: .12 }); },
  land: () => tone(160, 70, .12, { vol: .4 }), boost: () => { noise(.35, 500, 4000, { vol: .25 }); tone(300, 1200, .3, { type: 'sawtooth', vol: .08 }); },
  splash: () => { noise(.5, 1800, 300, { vol: .45, q: .7 }); [0, .1, .2, .32].forEach((a, i) => tone(300 + i * 90, 700 + i * 130, .09, { at: .15 + a, vol: .15 })); },
  cup: () => { tone(700, 300, .08, { type: 'triangle', vol: .3 }); [.09, .16, .21].forEach(a => tone(420, 260, .05, { type: 'triangle', at: a, vol: .22 })); },
  win: () => [60, 64, 67, 72, 76, 79].forEach((n, i) => tone(N(n), N(n), .3, { type: 'triangle', at: .25 + i * .08, vol: .25 })),
  ace: () => { [60, 64, 67, 72, 67, 72, 76, 79, 84].forEach((n, i) => { tone(N(n), N(n), .35, { type: 'square', at: .25 + i * .1, vol: .1 }); tone(N(n - 12), N(n - 12), .35, { type: 'triangle', at: .25 + i * .1, vol: .2 }); }); },
  sad: () => [64, 63, 62, 57].forEach((n, i) => tone(N(n), N(n) * .97, i === 3 ? .6 : .22, { type: 'sawtooth', at: i * .22, vol: .1 })),
  lip: () => { tone(500, 800, .1, { vol: .2 }); tone(800, 400, .15, { vol: .2, at: .1 }); }, knock: () => { noise(.08, 1500, 500, { vol: .4 }); tone(900, 400, .15, { vol: .15 }); },
  gulp: () => { tone(420, 90, .3, { vol: .45 }); tone(90, 260, .15, { vol: .3, at: .3 }); }, slurp: () => { noise(.7, 600, 2600, { vol: .28, q: 5 }); tone(200, 900, .7, { vol: .12 }); },
  whoosh: () => noise(.7, 300, 3000, { vol: .4, q: .8 }), pop: () => tone(300, 1100, .09, { vol: .45 }), boom: () => { noise(.9, 900, 60, { vol: .8, q: .5, type: 'lowpass' }); tone(120, 35, .6, { vol: .6 }); },
  fuse: () => { noise(1, 5000, 6500, { vol: .12, q: 2 }); [0, .35, .7].forEach(a => tone(880, 880, .1, { type: 'square', at: a, vol: .08 })); }, beam: () => { for (let i = 0; i < 9; i++) tone(500 + (i % 2) * 260 + i * 40, 600 + i * 50, .13, { type: 'sine', at: i * .11, vol: .16 }); },
  wash: () => { for (let i = 0; i < 9; i++) noise(.16, 400, 900, { at: i * .16, vol: .22 }); }, toot: () => [0, .28].forEach((a, i) => [66, 70, 73].forEach(n => tone(N(n), N(n), i ? .5 : .2, { type: 'triangle', at: a, vol: .16, attack: .03 }))),
  tick: () => { for (let i = 0; i < 5; i++) tone(1200, 900, .03, { type: 'square', at: i * .13, vol: .08 }); }, click: () => tone(600, 900, .06, { type: 'triangle', vol: .18 }), turn: () => { tone(N(72), N(72), .12, { type: 'triangle', vol: .22 }); tone(N(79), N(79), .2, { type: 'triangle', at: .1, vol: .22 }); },
  fx: () => { tone(420, 1300, .22, { vol: .2 }); tone(630, 1900, .25, { at: .07, vol: .14 }); }, arrow: () => { noise(.28, 900, 3800, { vol: .3, q: 2 }); tone(190, 90, .1, { type: 'triangle', vol: .3 }); }, burn: () => { noise(.8, 700, 2400, { vol: .5, q: .6 }); tone(140, 60, .5, { vol: .3 }); }, fling: () => { tone(260, 900, .25, { type: 'triangle', vol: .3 }); [67, 72, 76].forEach((n, i) => tone(N(n), N(n), .14, { type: 'triangle', at: .1 + i * .07, vol: .16 })); }, sizzle: () => noise(.6, 4500, 1500, { vol: .3 }),
  squeak: () => tone(900, 1500, .12, { vol: .16 })
};
export function sfx(name, v = 5) { if (ac && pref.sound && ac.state === 'running') S[name]?.(v); }
export function note(n) { if (ac && pref.sound && ac.state === 'running') { tone(N(60 + n), N(60 + n), .7, { type: 'triangle', vol: .32 }); tone(N(72 + n), N(72 + n), .4, { vol: .08 }); } }
let timer, cur, step = 0, nextT = 0, mel = 0;
export function music(m) {
  cur = m; step = 0; clearInterval(timer); if (!m) return; const seed = m.root * 7; const pat = Array.from({ length: 32 }, (_, i) => { const r = Math.sin(seed + i * 12.9898) * 43758.5; return r - Math.floor(r); });
  timer = setInterval(() => {
    if (!ac || ac.state !== 'running' || !pref.music || document.hidden) { nextT = 0; return; } const dt = 60 / cur.bpm / 2; if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
    while (nextT < ac.currentTime + .25) {
      const at = nextT - ac.currentTime, bar = Math.floor(step / 8) % 4, s = step % 8, ch = [0, 3, 4, 2][bar], sc = cur.scale, deg = d => cur.root + sc[((d % sc.length) + sc.length) % sc.length] + 12 * Math.floor(d / sc.length), r = pat[(step * 5 + Math.floor(step / 32) * 3) % 32];
      if (s % 4 === 0) tone(N(deg(ch) - 12), N(deg(ch) - 12), dt * 1.7, { type: 'triangle', vol: .7, at, out: musicGain }); if (s % 2 === 1) for (const q of [0, 2, 4]) tone(N(deg(ch + q)), N(deg(ch + q)), dt * .5, { type: 'sine', vol: .16, at, out: musicGain });
      if (r > .42) { mel = Math.max(-2, Math.min(7, mel + Math.round((r - .7) * 7))); tone(N(deg(mel) + 12), N(deg(mel) + 12), dt * .9, { type: cur.wave, vol: cur.wave === 'square' ? .16 : .42, at, out: musicGain }); } step++; nextT += dt;
    }
  }, 90);
}
