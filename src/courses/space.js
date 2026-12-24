import { box, circle, ellipse, blob, star, path, TAU } from '../sim/shapes.js';
import { F, ramp, scatter } from './common.js';
const { sin, cos, PI } = Math;

const cow = k => { const g = k.g(k.at(k.ball(.75, '#ffffff', .95, .85, 1.25), 0, .95), k.at(k.ball(.36, '#3a3350', 1, 1, 1), .45, 1.2, -.3), k.at(k.ball(.3, '#3a3350'), -.5, 1.05, .25), k.at(k.ball(.48, '#ffffff'), 0, 1.45, .95), k.at(k.ball(.32, '#ffb3c7', 1.2, .8, .7), 0, 1.25, 1.3), k.at(k.ball(.045, '#a04b66'), .12, 1.3, 1.52), k.at(k.ball(.045, '#a04b66'), -.12, 1.3, 1.52)); for (const s of [-1, 1]) { g.add(k.at(k.cone(.1, .28, '#ffe2a0', 8), s * .25, 1.95, .9), k.at(k.ball(.2, '#3a3350', 1.2, .5, .5), s * .55, 1.6, .85)); for (const z of [-.5, .5]) g.add(k.at(k.cyl(.13, .13, .5, '#3a3350'), s * .38, .25, z)); } k.face(g, { y: 1.62, z: 1.32, s: .13, gap: .34, mouth: 'none', cheeks: false }); g.add(k.at(k.ball(.72, { c: '#bfeaff', op: .28 }), 0, 1.5, 1)); return g; };
const alien = (c = '#7ee081') => k => { const g = k.g(k.at(k.cap(.3, .35, c), 0, .5), k.at(k.ball(.55, c, 1.15, .9, 1), 0, 1.25)); for (const s of [-1, 1]) { const a = k.cap(.035, .4, c); a.position.set(s * .25, 1.85, 0); a.rotation.z = -s * .3; g.add(a, k.at(k.ball(.1, { c: '#ffd23f', glow: .7 }), s * .33, 2.1)); } k.face(g, { y: 1.35, z: .48, s: .2, gap: .5, my: -.36 }); return g; };
const asteroid = k => { const g = k.g(k.ball(1, '#8a7fa8', 1.1, .85, .95), k.at(k.ball(.3, '#6e6490'), .5, .5, .5), k.at(k.ball(.22, '#6e6490'), -.6, .3, .6), k.at(k.ball(.35, '#6e6490'), .1, -.3, .75)); return g; };
const planet = (c, ring, face = {}) => k => { const g = k.g(k.ball(1, c)); for (let i = 0; i < 4; i++) g.add(k.at(k.ball(.24, { c: '#ffffff', op: .25 }), sin(i * 2) * .8, cos(i * 3) * .5, cos(i * 2) * .62)); if (ring) { const t = k.torus(1.55, .13, ring); t.scale.z = .4; t.rotation.set(1.3, .25, 0); g.add(t); } k.face(g, { y: .15, z: .93, s: .24, gap: .6, ...face }); return g; };
const ufo = k => { const g = k.g(k.lathe([[0, -.35], [.7, -.3], [1.6, 0], [.8, .32], [0, .4]], { c: '#b9c4e6', metal: .35, rough: .35 }, 28), k.at(k.dome(.75, { c: '#a8f0ff', op: .45 }), 0, .3)); const a = alien()(k); g.add(k.at(a, 0, -.05, 0, 0, .55)); for (let i = 0; i < 8; i++) g.add(k.at(k.ball(.13, { c: ['#ff5d8f', '#ffd23f', '#7ee081'][i % 3], glow: .9 }), cos(i * PI / 4) * 1.35, -.02, sin(i * PI / 4) * 1.35)); return g; };
const satellite = k => k.g(k.box(.8, .8, 1.1, '#d6dcf0'), k.at(k.box(1.8, .06, .9, '#3f74d1', .02), 1.5, 0), k.at(k.box(1.8, .06, .9, '#3f74d1', .02), -1.5, 0), k.at(k.rot(k.dome(.4, '#ffffff'), PI / 2, 0, 0), 0, .1, .6));
const frog = k => { const g = k.g(k.at(k.ball(.55, '#6fdc6a', 1.15, .8, 1), 0, .45), k.at(k.ball(.4, '#d9ffb8', 1, .8, .7), 0, .38, .3)); for (const s of [-1, 1]) g.add(k.at(k.ball(.25, '#6fdc6a', .8, .7, 1.4), s * .58, .2, -.05), k.at(k.ball(.21, '#6fdc6a'), s * .26, .95, .22)); k.face(g, { y: .98, z: .36, s: .16, gap: .52, my: -.42 }); g.add(k.at(k.ball(.85, { c: '#bfeaff', op: .25 }), 0, .62)); return g; };
const MOON = ['craters', '#cfc8ea', '#b7aedb'], NEON = ['grid', '#3a2a7a', '#6e57d6'], TURF = ['craters', '#83e0a8', '#6fcf96'];
const P = '#ff7ad9', B = '#5ee7ff', Y = '#ffd84d';

export default {
  id: 'space', name: 'Space Oddballs', tag: 'One small putt for man, one giant oops', color: '#7a5cff', color2: '#ff7ad9', icon: 'saturn',
  sky: ['#120a3a', '#5a2f9c'], sun: '#fff3ff', hemi: ['#c9b8ff', '#6a3f9e'], music: { root: 55, scale: [0, 3, 5, 7, 10], bpm: 108, wave: 'square' },
  rail: B, railGlow: .55, side: '#5b43b5', groundY: -6, dark: true,
  env(k, lv) {
    k.stars();
    scatter(k, lv, [{ make: asteroid, r: 1.3, turn: 1 }, { make: planet('#ff9f5a', '#ffe2a0'), r: 1.9 }, { make: asteroid, r: 1.1, turn: 1 }, { make: planet('#6fc7ff', null, { mouth: 'o' }), r: 1.3 }, { make: satellite, r: 2.4, turn: 1 }, { make: planet('#ff8ac2', '#ffffff', { sleep: true }), r: 1.9 }, { make: k => cow(k), r: 1.4, turn: 1 }], 17, { seed: 13 + (lv.def.seed || 0), y: -1.6, margin: 1.6, spread: 12 });
    k.root.children.filter(o => o.userData.live || o.isGroup).forEach((o, i) => { if (!o.userData.live) k.bob(o, .22, .7 + (i % 5) * .15, i); });
  },
  holes: [
    {
      name: 'Moo-n Landing', par: 3, joke: 'Udderly out of this world.', tee: [0, 0], cup: [-8.2, 19.4], seed: 1,
      layers: [
        { shapes: [box(-1.5, -1.2, 1.5, 7), circle(0, 9, 3)], tex: MOON },
        { shapes: path([[1.4, 10.6], [2.6, 14.6], [0, 18.6], [-5, 18]], 1.5), rail: false, tex: ['stripes', '#ff7ad9', '#ffd84d'], side: '#5ee7ff', thick: .3 },
        { shapes: [blob(-7.6, 18, 4.2, .14, 5)], tex: TURF, railc: Y },
      ],
      rides: [{ id: 'ufo', path: [[-1.1, .3, 9.4], [-1.1, 3.4, 9.4], [-3, 4.4, 11], [-6, 4.4, 15], [-7, 3, 16.6], [-7, .7, 16.7]], r: 1, speed: 5.5, when: t => t % 5 < 3.1, out: [-.6, 1], say: 'We come in putts!', snd: 'beam' }],
      movers: [{ r: .8, seg: t => [-9.4 + sin(t * .6) * .9, 16.4], id: 'cow1', say: 'Moo-ve it!', make: cow, bounce: 1 }, { r: .8, seg: t => [-5.4, 19.6 + sin(t * .7 + 2) * .8], id: 'cow2', say: 'I am on a graze period.', make: cow, bounce: 1 }],
      keep: [[-4, 13, 2]],
      decor(k) {
        const u = k.add(ufo(k), -1.1, 3.9, 9.4), beam = k.cone(1.15, 3.6, { c: '#b6ff9e', op: .35 }, 28); beam.position.y = -1.9; u.add(beam); k.live(beam); k.who('ufo', u, 1.7);
        k.live(u, t => { const p = k.ride('ufo'); if (p > 0) { const b = k.ballPos(); u.position.set(b.x, Math.max(3.9, b.y + 1), b.z); if (p > .8) u.position.y = 4.6; } else { u.position.x += (-1.1 - u.position.x) * .04; u.position.z += (9.4 - u.position.z) * .04; u.position.y = 3.9 + sin(t * 2) * .12; } u.rotation.y = t; beam.visible = p > 0 || t % 5 < 3.1; });
        const c = k.g(); c.add(k.at(cow(k), 0, 0, 0, 0, .8)); k.add(c, -11, 4, 25); k.live(c, t => { c.position.y = 4 + sin(t * .6); c.rotation.set(t * .3, t * .4, 0); });
        k.add(k.text('← FREE RIDES (no refunds)', .6, '#1d1440', { bg: '#b6ff9e' }), 4.6, 2, 8, F);
      }
    },
    {
      name: 'Planet Pinball', par: 3, joke: 'Saturn called. It wants its ring back.', tee: [3.4, 0], cup: [-.8, 12.4], seed: 2,
      layers: [{ shapes: [box(-4.4, -1.2, 4.4, 14), circle(0, 13.8, 4.4, 56)], y: ramp(1, 17, 0, 1.1), tex: ['stars', '#2c1f66', '#5a45b8'], railc: P }],
      bars: [{ a: [2.45, -1.2], b: [2.45, 11.6], y: .3, h: 1.4, r: .12 }],
      posts: [[-2.4, 9.4, .85, '#ff9f5a', '#ffe2a0', 'Boing-gy!'], [.9, 9, .72, '#6fc7ff', null, 'My atmosphere!'], [-.9, 6.2, .8, '#ff6f91', null, 'I used to be a planet, you know.'], [1.6, 15.2, .6, '#8ee07b', '#fff', 'Personal space, please!'], [-2.8, 14.6, .6, '#ffd84d', null, 'Ow, my equator!']].map(([x, z, r, c, ring, say], i) => ({ x, z, y: .06 * z - .1, r, id: 'pl' + i, say, kick: 3.2, bounce: 1, make: k => k.g(k.at(planet(c, ring)(k), 0, r * .9, 0, 0, r)) })),
      movers: [-1, 1].map(s => ({ r: .2, kick: 1.5, seg: t => { const u = Math.max(0, sin(t * 2.6 + s)) ** 6, a = -.4 + u * .85; return [s < 0 ? -4 : 2, 2.6, s < 0 ? -4 + cos(a) * 2.1 : 2 - cos(a) * 2.1, 2.6 + sin(a) * 2.1]; }, y: .4, y1: 1.6, id: 'flip', make: k => k.rot(k.cap(.24, 2, Y), 0, 0, PI / 2) })),
      decor(k) { const s = k.text('1,000,000 pts (points mean nothing)', .7, '#fff', { stroke: '#ff3fa4' }); k.add(s, 0, 4, 19, F); k.live(s, t => { s.position.y = 4 + sin(t * 2) * .15; }); const a = k.add(alien('#ff9f5a')(k), 7, -.5, 10, F + .6, 1.6); k.bob(a, .15, 5); }
    },
    {
      name: 'A Very Hungry Hole', par: 3, joke: 'It really sucks here. Literally.', tip: 'Alien goo makes your ball sticky, so the black hole cannot tug it as far.', tee: [0, 0], cup: [0, 18.2], seed: 3,
      layers: [{ shapes: [box(-1.5, -1.2, 1.5, 4), ellipse(0, 10.6, 6.4, 7.8, 60), circle(0, 18, 2.6)], tex: NEON, railc: B }],
      zones: [{ shapes: [blob(-.8, 2.6, .6, .2, 5)], fx: 'sticky', look: '#6fd36b' }],
      wells: [{ x: 1.6, z: 10.8, r: 5, force: 8 }, { x: -3.6, z: 8, r: 3, force: 6 }],
      posts: [{ x: -3.6, z: 8, r: .95, id: 'heavy', say: 'You find me attractive!', make: k => k.g(k.at(planet('#5fc9ff', '#ffd84d')(k), 0, .85, 0, 0, .95)) }],
      rides: [{ id: 'hole', path: [[1.6, .1, 10.8], [1.6, -1.5, 10.8], [1.6, -3, 6], [0, -2, 0], [0, 1.6, 1], [0, .9, 1.4]], y: .2, r: .72, speed: 13, hide: [.05, .88], out: [0, 2.2], say: 'BUUURP. Delicious.', snd: 'gulp' },
      { id: 'worm', path: [[4.9, .3, 13.4], [4.9, 1, 14.4], [4, 2.4, 17], [1.6, 2.2, 20.4], [.4, .8, 19.6]], y: .2, r: .7, speed: 9, hide: [.1, .8], out: [-.4, -1.4], say: 'Wormhole! Population: you.', snd: 'beam' }],
      decor(k) {
        const h = k.g(k.at(k.cyl(.95, .95, .05, { c: '#05010f', flat: true }), 0, .04)); for (let i = 0; i < 3; i++) { const r = k.rot(k.torus(1.05 + i * .32, .07 - i * .012, { c: [P, '#ffb35c', Y][i], glow: .9 }), PI / 2, 0, 0); r.position.y = .06 + i * .02; h.add(r); k.live(r, t => { r.scale.setScalar(1 + sin(t * 3 - i) * .06); }); } k.add(h, 1.6, 0, 10.8); const fc = k.g(); k.face(fc, { y: 0, z: 0, s: .26, gap: .7, mouth: 'none', cheeks: false }); k.add(fc, 1.6, 1.25, 12.2, F); k.bob(fc, .08, 3); k.who('hole', fc, 1); k.on('hole', () => k.pulse(fc, 1.6));
        for (let i = 0; i < 12; i++) { const b = k.ball(.08, { c: '#ffffff', glow: 1 }); k.add(b); k.live(b, t => { const u = (t * .25 + i / 12) % 1, r = 3.4 * (1 - u) + .3, a = i * 1.7 + u * 7; b.position.set(1.6 + cos(a) * r, .15, 10.8 + sin(a) * r); }); }
        const w = k.g(k.torus(.75, .14, { c: '#7ee081', glow: .8 }), k.at(k.rot(k.cyl(.72, .72, .03, { c: '#1c5c4a', glow: .3 }), PI / 2, 0, 0), 0, 0)); k.add(w, 4.9, .55, 13.7, .45); k.live(w, t => { w.rotation.z = t * 2; }); k.who('worm', w, 1.4);
        const w2 = k.g(k.torus(.6, .12, { c: '#7ee081', glow: .8 })); k.add(w2, .7, 1, 20.2, .3);
      }
    },
    {
      name: 'One Giant Leap Frog', par: 3, joke: 'Low gravity. High hopes. Hoppy frogs.', tee: [0, 0], cup: [0, 30], gravity: 5.5, seed: 5,
      layers: [
        { shapes: [box(-1.7, -1.2, 1.7, 7)], y: ramp(4, 7, 0, 1), tex: MOON, gaps: [box(-1.5, 6.8, 1.5, 7.2)], thick: 1 },
        { shapes: [ellipse(0, 15.4, 5, 4.6, 48), box(-2.3, 19, 2.3, 22.6)], y: ramp(19.8, 22.6, 0, 1), tex: TURF, railc: Y, railTop: 2, gaps: [box(-2.1, 22.4, 2.1, 22.8), box(-2.4, 10.4, 2.4, 12)] },
        { shapes: [circle(0, 29.8, 4.3, 48)], y: (x, z) => .5 * (Math.hypot(x, z - 29.8) / 4.3) ** 2, tex: MOON, railTop: 2, railc: P, gaps: [box(-2.6, 25, 2.6, 27)] },
      ],
      movers: [[-1.8, 15, 0], [1.7, 16.6, 1.6], [0, 13.2, 3]].map(([x, z, p], i) => ({ r: .55, seg: () => [x, z], on: t => sin(t * 2 + p) < .25, id: 'frog' + i, say: ['Ribbit. I mean, roger that.', 'Hop to it!', 'Houston, we have a tadpole.'][i], make: k => { const w = k.g(), f = frog(k); w.add(f); k.live(f, t => { f.position.y = Math.max(0, sin(t * 2 + p)) * 2.2; f.scale.y = 1 + .15 * cos(t * 4 + p * 2); }); return w; } })),
      decor(k) {
        const fl = k.g(k.at(k.cyl(.05, .05, 2.6, '#ffffff'), 0, 1.3), k.at(k.box(1.3, .8, .05, '#7ee081', .02), .7, 2.2), k.at(k.text('FROG', .45, '#1d1440'), .7, 2.2, -.05, PI)); k.add(fl, 2.9, .2, 31.6, F);
        const e = k.g(k.ball(3.4, '#3f9be8'), k.at(k.ball(1.5, '#6fd36b', 1, .8, .4), 1, 1, 2.7), k.at(k.ball(1.2, '#6fd36b', 1, 1.2, .4), -1.6, -.6, 2.6)); k.face(e, { y: .6, z: 3.4, s: .55, gap: 1.7, mouth: 'smile', my: -1.2 }); k.add(e, -11, 3, 27, F - .5); k.live(e, t => { e.rotation.z = sin(t * .4) * .15; });
        k.add(k.text('MIND THE GAP', .7, '#1d1440', { bg: Y }), 3.6, 1.8, 6.4, F);
      }
    },
    {
      name: 'Disco Invaders', par: 3, joke: 'They came. They saw. They boogied.', tee: [0, 0], cup: [0, 19], seed: 6,
      layers: [{ shapes: [box(-1.5, -1.2, 1.5, 3), box(-4, 2.8, 4, 16.8), circle(0, 18.6, 2.6)], tex: ['checks', '#38226e', '#4b2f96'], railc: P }],
      zones: Array.from({ length: 12 }, (_, i) => { const c = i % 4, r = i % 3, x = -3 + c * 2, z = 4 + (r * 2 + (c % 2)) * 2; const dirs = [[0, 3.6], [3.6, 0], [0, 3.6], [-3.6, 0]]; return { shapes: [box(x - .94, z - .94, x + .94, z + .94)], belt: t => { const b = t / 1.2, k = Math.floor(b); return b - k < .5 ? dirs[(k + i) % 4] : [0, 0]; }, look: 'disco', phase: i, dirs }; }),
      movers: Array.from({ length: 6 }, (_, i) => { const row = i / 3 | 0, c = i % 3; return { r: .52, bounce: 1, seg: t => { const b = t / .6, u = Math.floor(b) + Math.min(1, (b % 1) * 4), q = u % 8, s = q < 4 ? q : 8 - q; return [(row ? -1 : 1) * (s * .8 - 1.6) + (c - 1) * 1.75, 7.2 + row * 5]; }, id: 'inv' + i, say: ['Take me to your DJ!', 'Pew pew! Boogie boogie!', 'We come in groove.'][c], make: alien(['#7ee081', '#5ee7ff', '#ff9ad5'][c]), hop: 5.2 }; }),
      decor(k) {
        const d = k.g(k.ball(1.1, { c: '#e8ecff', metal: .85, rough: .18 })); for (let i = 0; i < 40; i++) { const y = 1 - (i + .5) / 20, r = Math.sqrt(1 - y * y), a = i * 2.4; d.add(k.at(k.box(.24, .24, .05, { c: [P, B, Y, '#fff'][i % 4], glow: .5 }, .01), cos(a) * r * 1.1, y * 1.1, sin(a) * r * 1.1, PI / 2 - a)); } k.add(d, 0, 6.4, 18.5); k.spin(d, .8); k.add(k.cyl(.03, .03, 6, '#fff'), 0, 10.4, 18.5);
        for (const s of [-1, 1]) { const sp = k.g(k.box(1.8, 3, 1.4, '#2a1a55', .1), k.at(k.rot(k.cyl(.6, .6, .1, '#120a2c'), PI / 2, 0, 0), 0, -.6, .72), k.at(k.rot(k.cyl(.35, .35, .1, '#120a2c'), PI / 2, 0, 0), 0, .7, .72)); k.add(sp, s * 5.6, .8, 17.6, F + s * .4); k.live(sp, t => { const q = 1 + Math.max(0, 1 - (t / .6 % 1) * 3) * .06; sp.scale.set(q, 1 / q, q); }); }
      }
    },
    {
      name: 'Rocket Your Socks Off', par: 4, joke: 'It IS rocket science.', tee: [0, 0], cup: [0, 34], seed: 7,
      layers: [
        { shapes: [box(-1.7, -1.2, 1.7, 15), circle(0, 16.4, 2.7)], tex: NEON },
        { shapes: [star(0, 33, 7.2, 4.1, 5, PI)], y: 2.5, tex: TURF, railc: Y, side: '#c79b1b', thick: 1 },
      ],
      zones: [{ shapes: [box(-1, 2.2, 1, 3.4)], boost: [0, 10], look: 'boost' }],
      rides: [
        { id: 'loop', path: [[0, .2, 5], [0, .2, 6.4], [.1, 1, 8.4], [.25, 2.8, 9], [.4, 4.5, 7.6], [.5, 4.7, 6.2], [.6, 3, 4.7], [.7, 1, 5.4], [.8, .25, 7.2], [.8, .2, 9]], r: .85, speed: 11, out: [-.5, 6.5], say: 'Loop-de-LOOP!', snd: 'whoosh', rail: 1 },
        { id: 'rocket', path: [[0, .4, 16.8], [0, 5, 16.8], [1.5, 9.5, 18.5], [5, 10.5, 23], [3, 8, 27.4], [0, 5, 28.6], [0, 3.2, 29.4]], r: .95, wait: 1.6, speed: u => 5 + 12 * Math.sin(Math.min(1, u * 1.4 + .1) * PI), hide: [0, .82], out: [0, 1.2], say: '3... 2... 1... BLAST OFF!', snd: 'fuse', snd2: 'boom' }],
      movers: [0, 1, 2].map(i => ({ r: .1, on: t => (t * .8 + i * .66) % 2 < 1.15, seg: () => { const a = PI / 2 + i * TAU / 3, p = a + TAU / 3; return [cos(a) * 2.1, 33.6 + sin(a) * 2.1, cos(p) * 2.1, 33.6 + sin(p) * 2.1]; }, y: 2.95, y0: 2, y1: 4.2, id: 'laser', say: 'Bzzt! Access de-putted.', make: k => { const g = k.g(); for (const y of [-.2, .15]) g.add(k.at(k.rot(k.cyl(.05, .05, 3.6, { c: '#ff4d6d', glow: 1.4 }), 0, 0, PI / 2), 0, y)); return g; } })),
      posts: [0, 1, 2].map(i => ({ x: cos(PI / 2 + i * TAU / 3) * 2.1, z: 33.6 + sin(PI / 2 + i * TAU / 3) * 2.1, y: 2.5, r: .2, make: k => k.g(k.at(k.cyl(.18, .22, 1, '#d6dcf0'), 0, .5), k.at(k.ball(.2, { c: '#ff4d6d', glow: .8 }), 0, 1.1)) })),
      keep: [[0, 24, 3], [4, 24, 3]],
      decor(k) {
        const r = k.g(k.lathe([[0, 0], [.75, .1], [.95, 1.2], [.8, 2.4], [.35, 3.3], [0, 3.6]], '#ffffff', 24), k.at(k.cone(.5, .95, '#ff4d6d'), 0, 3.35)); for (let i = 0; i < 3; i++) { const f = k.box(.16, 1.1, .8, '#ff4d6d', .06); const a = i * TAU / 3 + .5; r.add(k.at(f, sin(a) * 1, .4, cos(a) * 1, a)); } k.face(r, { y: 1.9, z: .86, s: .24, gap: .6, mouth: 'smile' }); const fl = k.cone(.5, 1.6, { c: '#ffb02e', glow: 1.3 }); fl.rotation.x = PI; fl.position.y = -.7; r.add(fl); k.live(fl);
        k.add(r, 0, .2, 17.2, F); k.who('rocket', r, 4.4); k.live(r, (t, o, dt) => { const u = k.ride('rocket'); fl.visible = u > .001; fl.scale.y = 1 + sin(t * 40) * .2; if (u > .001) { const b = k.ballPos(), q = k.rideDir(); r.position.set(b.x, b.y - .4, b.z); r.rotation.set(0, 0, 0); r.up.set(0, 1, 0); r.quaternion.setFromUnitVectors(new k.T.Vector3(0, 1, 0), q); } else if (u > 0) { r.position.set(sin(t * 60) * .04, .2, 17.2 + cos(t * 50) * .04); } else { r.position.set(0, .2, 17.2); r.rotation.set(0, F, 0); } });
        const t = k.g(k.at(k.box(.5, 5, .5, '#8f83c9', .05), 0, 2.5), k.at(k.box(1.6, .25, .3, '#8f83c9', .05), -.9, 3.4)); k.add(t, 3.4, -.6, 17.8);
        k.add(k.text('SPACE STATION (no bathrooms)', .8, '#1d1440', { bg: Y }), 0, 6.2, 41, F);
      }
    }
  ]
};

