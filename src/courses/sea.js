import { box, circle, blob, star, path, TAU } from '../sim/shapes.js';
import { F, shuttle, scatter } from './common.js';
const { sin, cos, PI } = Math;

const duck = (c = '#ffd23f', hat) => k => { const g = k.g(k.at(k.ball(.62, c, 1, .72, 1.15), 0, .42), k.at(k.ball(.42, c), 0, 1.08, .3), k.at(k.ball(.2, '#ff8c2e', 1.3, .5, 1), 0, 1, .72)); const t = k.cone(.24, .5, c, 8); t.rotation.x = -.9; g.add(k.at(t, 0, .75, -.68)); k.face(g, { y: 1.2, z: .62, s: .11, gap: .3, mouth: 'none' }); if (hat === 'top') g.add(k.at(k.cyl(.22, .22, .32, '#3a2d5c'), 0, 1.6, .25), k.at(k.cyl(.36, .36, .05, '#3a2d5c'), 0, 1.45, .25)); if (hat === 'cap') g.add(k.at(k.dome(.4, '#ff5d8f'), 0, 1.22, .28)); return g; };
const palm = k => { const g = k.g(k.tube([[0, 0, 0], [.2, 1.4, 0], [.6, 2.8, 0]], .18, '#b98350')); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, l = k.ball(1, '#3dbd6b', .95, .08, .28); l.position.set(.6 + cos(a) * .75, 2.75, -sin(a) * .75); l.rotation.set(0, a, -.35); g.add(l); } g.add(k.at(k.ball(.2, '#7a4b2a'), .75, 2.55, .2), k.at(k.ball(.2, '#7a4b2a'), .4, 2.5, .15)); return g; };
const coral = c => k => { const g = k.g(); for (let i = 0; i < 6; i++) { const a = i * 1.05, h = .7 + (i % 3) * .4, m = k.cap(.15, h, c); m.position.set(cos(a) * .3, h * .55, sin(a) * .3); m.rotation.set(sin(a) * .4, 0, -cos(a) * .4); g.add(m, k.at(k.ball(.2, c), cos(a) * .55, h * 1.1, sin(a) * .55)); } return g; };
const rock = k => k.g(k.at(k.ball(1, '#8d9bb0', 1.1, .7, .9), 0, .1), k.at(k.ball(.6, '#a3b0c3', 1, .8, 1), .8, .05, .3));
const starfish = k => { const s = k.slab(star(0, 0, .75, .34), .2, '#ff8a5c', .1); const g = k.g(s); const f = k.g(); k.face(f, { y: .12, z: 0, s: .11, gap: .3, my: -.18, cheeks: false }); f.rotation.x = -PI / 2; f.position.y = .3; g.add(f); return g; };
const crab = k => { const g = k.g(k.at(k.ball(.55, '#ff5a4d', 1.25, .7, .9), 0, .45)); for (const s of [-1, 1]) { const c = k.g(k.at(k.ball(.27, '#ff5a4d'), 0, 0, 0), k.at(k.cone(.13, .4, '#ff7a6d', 8), -.1, .25), k.at(k.cone(.13, .4, '#ff7a6d', 8), .12, .25)); g.add(k.at(c, s * .95, .8, .2)); k.live(c, t => { c.rotation.z = sin(t * 7 + s) * .4; }); for (let i = 0; i < 3; i++) { const l = k.cap(.06, .4, '#d9402f'); l.position.set(s * .7, .22, -.3 + i * .3); l.rotation.z = s * .8; g.add(l); } } k.face(g, { y: .85, z: .32, s: .16, gap: .4, my: -.38 }); return g; };
const barrel = k => { const g = k.g(k.lathe([[0, 0], [.42, 0], [.54, .5], [.42, 1], [0, 1]], '#b9773d', 18), k.at(k.rot(k.torus(.49, .045, '#5b6275'), PI / 2, 0, 0), 0, .25), k.at(k.rot(k.torus(.49, .045, '#5b6275'), PI / 2, 0, 0), 0, .75)); k.face(g, { y: .62, z: .5, s: .13, gap: .32, my: -.22, cheeks: false }); return g; };
const shark = k => { const g = k.g(k.at(k.ball(.9, '#7f9bc0', .8, .8, 1.5), 0, 0), k.at(k.ball(.86, '#eef4fb', .7, .6, 1.4), 0, -.2, .12)); const f = k.cone(.4, .9, '#7f9bc0', 8); f.scale.z = .3; f.rotation.x = -.3; f.rotation.y = PI / 2; g.add(k.at(f, 0, .95, -.1)); f.rotation.set(-.3, 0, 0); f.scale.set(.25, 1, 1); k.face(g, { y: .25, z: 1.12, s: .18, gap: .55, mouth: 'grin', my: -.36 }); return g; };
const boat = k => { const g = k.g(k.slab([[-.6, -.9], [.6, -.9], [.6, .5], [0, 1.3], [-.6, .5]], .4, '#ff6b6b'), k.at(k.cyl(.05, .05, 2, '#8b5a33'), 0, 1.3)); const s = k.slab([[0, 0], [1, 0], [0, 1.5]], .04, '#ffffff', 0); s.rotation.x = PI / 2; g.add(k.at(s, .08, 2.2, 0)); return g; };
const WOOD = ['planks', '#d9a266', '#a8713c'], GRASS = ['stripes', '#7fd36b', '#92de7c'], SAND = ['noise', '#ffe2a0', '#f2cb7a'];

const octopus = k => { const g = k.g(k.at(k.ball(1.35, '#b07bea', 1, 1.15, 1), 0, 1.7), k.at(k.cyl(1.15, 1.4, .8, '#b07bea'), 0, .4)); for (let i = 0; i < 6; i++) g.add(k.at(k.ball(.16, '#8d59cc'), cos(i * 1.1) * .8, 2.7 - (i % 2) * .3, -.3 + sin(i * 1.7) * .5)); k.face(g, { y: 1.75, z: 1.2, s: .34, gap: .85, mouth: 'smile', my: -.62 }); g.add(k.at(k.cyl(.5, .5, .75, '#2f2547'), 0, 3.4), k.at(k.cyl(.85, .85, .1, '#2f2547'), 0, 3.05), k.at(k.cyl(.52, .52, .16, '#ff5d8f'), 0, 3.2)); return g; };

export default {
  id: 'sea', name: 'The Silly Sea', tag: 'Whale, whale, whale. Look who showed up to putt', color: '#19b5c9', color2: '#8be9dc', icon: 'whale',
  sky: ['#4fc3f0', '#d9f8f4'], sun: '#fff6d8', hemi: ['#e4fbff', '#5cc7c4'], music: { root: 57, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 100, wave: 'sine' },
  rail: '#ffffff', side: '#b07a44', groundY: -1.1, water: true,
  env(k, lv) {
    k.water('#1fb6cf', '#7fe9e0', lv, -1.1);
    scatter(k, lv, [{ make: rock, r: 1.4, turn: 1 }, { make: coral('#ff7f9e'), r: .9 }, { make: k => k.bob(k.g(duck()(k)), .1, 2, k.anims.length), r: 1 }, { make: coral('#ffa94d'), r: .9 }, { make: k => k.bob(k.g(boat(k)), .1, 1.6, k.anims.length), r: 1.4, turn: 1 }], 15, { seed: 3 + (lv.def.seed || 0), y: -1.2, spread: 12 });
    scatter(k, lv, [{ make: k => k.g(k.at(k.ball(2.6, '#ffe2a0', 1, .3, 1), 0, 0), k.at(palm(k), 0, .5), k.at(palm(k), -1, .3, .6, 2, .7)), r: 2.8 }], 4, { seed: 23 + (lv.def.seed || 0), y: -1.2, margin: 2.5, spread: 15 });
  },
  holes: [
    {
      name: 'Rubber Ducky Regatta', par: 3, joke: 'They have their ducks in a row. Do you?', tip: 'Catch the bath bubble to float over the ducks, then tap to pop it.', pickups: [{ at: t => [sin(t * 1.1) * 1, 2.6], r: .5, fx: 'bubble', id: 'bath', say: 'Up, up and a-bath!', make: k => k.g(k.at(k.ball(.5, { c: '#d6f7ff', op: .5, rough: .1 }), 0, .55)) }], tee: [0, 0], cup: [0, 21.6], seed: 2,
      layers: [{ shapes: path([[0, -1.2], [0, 4], [3.2, 8], [3, 12], [-.3, 15.4], [0, 19]], 3), tex: WOOD }, { shapes: [circle(0, 21, 3)], tex: GRASS, railc: '#ffd98a', side: '#ffe2a0' }],
      movers: [[3.3, 9.6, 1.05, 1.5, 'top'], [1.3, 13.6, 1, 1.9, 'cap'], [0, 18, 1, 1.4, null], [1.6, 5.6, .9, 1.7, null]].map(([x, z, a, w, hat], i) => ({ r: .55, bounce: .95, seg: t => [x + sin(t * w + i) * a, z], id: 'duck' + i, say: ['Quack off!', 'Do you mind? I am bathing.', 'Quack to the start with you!', 'Bill me later!'][i], make: duck(undefined, hat), faceMove: true })),
      decor(k) {
        const big = k.add(duck('#ffd23f', 'top')(k), -6.5, -1.6, 14, F - .4, 4); k.bob(big, .2, 1.2);
        const tap = k.g(k.tube([[0, 0, 0], [0, 4, 0], [0, 5, -1.2], [0, 4.2, -2.2]], .35, { c: '#dfe6f0', metal: .5, rough: .25 }), k.at(k.box(1.8, .3, .3, '#ff5d5d'), 0, 4.2, .1)); k.add(tap, 7.5, -1.2, 19);
        const drip = k.ball(.18, '#a8f0ff'); k.add(drip, 7.5, 3, 16.8); k.live(drip, t => { const u = (t % 1.4) / 1.4; drip.position.y = 2.7 - u * u * 4; });
      }
    },
    {
      name: 'Thar She Blows', par: 3, joke: 'Krill the lights, it is showtime.', tee: [0, 0], cup: [1, 25], seed: 4,
      layers: [{ shapes: [box(-1.5, -1.2, 1.5, 5), circle(0, 7.4, 3.1)], tex: WOOD }, { shapes: path([[2, 7.4], [5.6, 9.4], [6.4, 14], [5.6, 19.5], [2.4, 23.4]], 1.7), tex: WOOD, railc: '#ffb35c' }, { shapes: [blob(1, 24, 3.7, .12, 4)], tex: GRASS, railc: '#ffe2a0', side: '#ffe2a0' }],
      movers: [{ r: .16, seg: () => [-1.3, 9.35, 1.3, 9.35], on: t => t % 4.4 > 2.8, y1: 2, id: 'whale', say: 'Mmmf! Mouth full!' }],
      rides: [{ id: 'whale', path: [[0, .3, 10.1], [0, .5, 12], [0, 3, 14.2], [0, 8.4, 15], [.3, 9.4, 18], [1.6, 1.6, 21.6]], y: .2, r: 1.1, speed: u => u < .25 ? 4 : 13, hide: [.04, .44], wait: .3, out: [1.6, .4], say: 'Gulp! Tastes like dimples.', snd: 'gulp', snd2: 'whoosh' }],
      keep: [[0, 14, 5]],
      decor(k) {
        const w = k.g(k.at(k.ball(3.1, '#4a8fd8', 1, .82, 1.45), 0, 1.4, 0), k.at(k.ball(3, '#dff1ff', .93, .62, 1.38), 0, .55, .25)); const jaw = k.ball(1.45, '#7a2440', 1, .62, .35); w.add(k.at(jaw, 0, 1, 4)); k.live(jaw, t => { const o = t % 4.4 < 2.8 || k.ride('whale') === 0 && false; const y = k.ride('whale') > 0 ? .25 : o ? 1 : .12; jaw.scale.y += (.95 * y - jaw.scale.y) * .2; });
        k.face(w, { y: 2.7, z: 3.35, s: .42, gap: 2.4, mouth: 'none' }); for (const s of [-1, 1]) { const f = k.ball(1, '#3f7fc4', 1.2, .2, .6); w.add(k.at(f, s * 3.2, .6, 0)); k.live(f, t => { f.rotation.z = s * (sin(t * 2) * .3 - .2); }); }
        const tail = k.g(k.at(k.ball(1, '#4a8fd8', 1.2, .25, .7), .9, 0, 0), k.at(k.ball(1, '#4a8fd8', 1.2, .25, .7), -.9, 0, 0)); w.add(k.at(tail, 0, 3, -5)); k.live(tail, t => { tail.rotation.x = .6 + sin(t * 2.4) * .3; }); w.add(k.at(k.rot(k.cyl(.5, 1, 2.6, '#4a8fd8'), -.6, 0, 0), 0, 1.9, -4.3));
        k.add(w, 0, -1, 14, F); k.who('whale', w, 5.5);
        for (let i = 0; i < 9; i++) { const b = k.ball(.22, { c: '#e8fbff', op: .8 }); k.add(b, 0, 3, 14.6); k.live(b, t => { const u = (t * .7 + i / 9) % 1, a = i * 2.4, big = k.ride('whale') > .2 ? 2.4 : 1; b.position.set(cos(a) * u * 1.1, 2.9 + (u - u * u) * 7 * big, 14.8 + sin(a) * u * 1.1); }); }
        k.add(palm(k), 3.4, 0, 26.6); k.add(k.text('← scenic route', .55, '#fff', { bg: '#ff8a3c' }), 4, 1.3, 7.4, F); k.add(k.cyl(.07, .07, 1.6, '#8b5a33'), 4, .3, 7.5);
      }
    },
    {
      name: 'Octavia Conducts', par: 3, joke: 'She is well armed and very musical.', tee: [0, 0], cup: [0, 14.6], seed: 6,
      layers: [{ shapes: [box(-1.4, -1.2, 1.4, 4), circle(0, 9.6, 6.1, 60)], tex: ['dots', '#6fd7c8', '#8ce5d8'], railc: '#ffd1dc', side: '#ff9db0' }],
      posts: [{ x: 0, z: 9.6, r: 1.4, h: 4, id: 'octo', say: 'From the top! A-one, a-two...', hideMake: true }],
      movers: [0, 1, 2, 3].map(i => ({ r: .24, seg: t => { const a = i * PI / 2 + t * .7 + sin(t * 1.3) * .35; return [cos(a) * 1.2, 9.6 + sin(a) * 1.2, cos(a) * 4.3, 9.6 + sin(a) * 4.3]; }, id: 'octo', y: .3, kick: 1.5, make: k => { const g = k.g(k.tube([[-1.7, .15, 0], [-.7, .1, .25], [.3, 0, -.22], [1.35, .1, 0], [1.6, .6, 0]], .25, '#b07bea')); for (let j = 0; j < 5; j++) g.add(k.at(k.ball(.09, '#ffd1f0'), -1.1 + j * .5, -.02, .25)); g.add(k.at([() => k.g(k.at(k.cyl(.3, .2, .35, '#ffffff'), 0, .2)), () => k.at(k.cone(.6, .4, '#ff5d8f', 8), 0, .9), () => k.at(k.cap(.05, 1.2, '#fff6e5'), 0, .7), () => k.at(k.ball(.28, '#ffd23f'), 0, .4)][i](), 1.6, .6)); return g; } })),
      decor(k) {
        const o = k.add(octopus(k), 0, 0, 9.6, F); k.who('octo', o, 4.2); k.live(o, t => { o.rotation.y = F + sin(t * 1.3) * .25; o.scale.y = 1 + sin(t * 2.6) * .04; }); k.fade(o, 1.6, 2);
        for (let i = 0; i < 5; i++) { const n = k.text(['♪', '♫', '♩', '♬', '♪'][i], .9, ['#ff5d8f', '#ffd23f', '#fff', '#9b7bea', '#ff8a3c'][i]); k.add(n); k.live(n, t => { const u = (t * .2 + i / 5) % 1; n.position.set(sin(i * 2 + u * 5) * 2.4, 3.6 + u * 3, 9.6 + cos(i * 2) * 1.5); n.rotation.y = F; n.scale.setScalar(sin(u * PI) + .01); }); }
        for (let i = 0; i < 4; i++) { const a = .5 + i * .72; const c = crab(k); k.add(c, cos(a) * 8, -.6, 9.6 + sin(a) * 7.8, F - (a - PI / 2)); k.bob(c, .12, 5, i); }
      }
    },
    {
      name: 'Turtle Taxi', par: 4, keep: [[0, 7, 4], [0, 11, 4]], joke: 'Fares are shell-shockingly low.', tee: [0, 0], cup: [0, 20.4], seed: 8,
      layers: [
        { shapes: [box(-3.3, -1.2, 3.3, 4.5)], tex: WOOD, gaps: [box(-2.95, 4.3, 2.95, 4.7)] },
        { shapes: [box(-3.3, 13.4, 3.3, 16.4), box(-1.4, 16.3, 1.4, 18), circle(0, 20, 2.7)], tex: GRASS, railc: '#ffe2a0', side: '#ffe2a0', gaps: [box(-2.95, 13.2, 2.95, 13.6)] },
        ...[[-1.55, 0], [1.55, 5]].map(([x, ph], i) => ({ shapes: [box(-1.35, -1.35, 1.35, 1.35)], y: -.02, thick: .5, surf: 'sand', move: t => [x, 0, 5.87 + 6.16 * shuttle(t + ph, 10, .42)], gaps: [box(-1.2, 1.2, 1.2, 1.5), box(-1.2, -1.5, 1.2, -1.2)], tex: ['checks', '#5cb85c', '#4aa34e'], railc: '#2f7d3b', side: '#3b8c46', turtle: i })),
      ],
      movers: [{ r: .5, seg: t => [sin(t * 1.3) * 1, 17.6], id: 'crab', say: 'Pinch me, I am dreaming!', make: crab, bounce: .9 }],
      decor(k) {
        for (const [i, L] of k.layers.entries()) if (L.def.turtle !== undefined) { const t = k.g(k.at(k.ball(.62, '#8fd86f'), 0, .1, 2), ...[[-1.5, 1], [1.5, 1], [-1.5, -1], [1.5, -1]].map(([x, z]) => k.at(k.ball(.5, '#8fd86f', 1.2, .4, .8), x, -.4, z))); k.face(t, { y: .25, z: 2.5, s: .19, gap: .5, my: -.3 }); t.add(k.at(k.box(1, .34, .5, '#ffd23f', .06), 0, .85, 1.9), k.at(k.text('TAXI', .3, '#222'), 0, .85, 2.17)); for (const c of t.children.slice(0, 1).concat(t.children.slice(5))) { c.position.z -= 2.1; c.position.x += L.def.turtle ? -2.05 : 2.05; } t.rotation.y = F; L.group.add(t); k.who('turtle' + i, t, 1.8); }
        k.add(k.text('TAXI STAND · tips in lettuce', .55, '#222', { bg: '#ffd23f' }), 5.4, 1.6, 4, F); k.add(k.cyl(.07, .07, 2.4, '#8b5a33'), 5.4, .2, 4.1);
        k.add(palm(k), 3.6, -.1, 21.5);
      },
      triggers: [{ shapes: [box(-3, 4.8, 0, 13.2)], id: 'turtle2', say: 'Where to, pal?' }, { shapes: [box(0, 4.8, 3, 13.2)], id: 'turtle3', say: 'Buckle up. Top speed: slow.' }]
    },
    {
      name: 'Going Down the Drain', par: 3, joke: 'Swirly times ahead.', tee: [0, 0], cup: [6.4, 24], seed: 12,
      layers: [
        { shapes: [circle(0, 9.8, 6, 60)], y: (x, z) => -.95 * Math.pow(Math.max(0, 1 - Math.hypot(x, z - 9.8) / 6), 1.4), tex: ['stripes', '#8fe6f5', '#a9f0fb'], railc: '#ffffff', side: '#f3f7ff', thick: 1.6, gaps: [box(-.9, 15, .9, 16.4)] },
        { shapes: [box(-1.4, -1.2, 1.4, 4.4)], tex: ['checks', '#ffffff', '#cfefff'] },
        { shapes: [...path([[0, 15.6], [0, 18.5], [2.6, 21.6]], 1.7), blob(5, 23, 3.8, .12, 3)], tex: GRASS, railc: '#ffe2a0', side: '#ffe2a0' },
      ],
      zones: [{ shapes: [circle(0, 9.8, 5.9)], force: (t, x, z) => { const dx = x, dz = z - 9.8, d = Math.hypot(dx, dz) || 1; return [-dz / d * 1.9 - dx / d * 2.4, dx / d * 1.9 - dz / d * 2.4]; } }],
      rides: [{ id: 'drain', path: [[0, -.75, 9.8], [0, -2.4, 9.8], [5, -2.6, 13], [9.2, -1, 19], [9.2, 3.6, 21.6], [8.4, 4.2, 22.2], [7.4, 1.2, 22.4]], r: .8, y: -.7, speed: 11, hide: [0, .86], out: [-2.2, .2], say: 'Glug glug glug!', snd: 'gulp', snd2: 'whoosh' }],
      posts: [[4, 21.2], [4.4, 24.8]].map(([x, z]) => ({ x, z, r: .5, id: 'star', say: 'I am the star here!', make: starfish })),
      decor(k) {
        k.add(k.rot(k.torus(.85, .12, { c: '#cfd8e6', metal: .5, rough: .3 }), PI / 2, 0, 0), 0, -.82, 9.8); k.add(k.cyl(.8, .8, .04, '#173445'), 0, -.84, 9.8);
        for (let i = 0; i < 10; i++) { const b = k.ball(.2 + (i % 3) * .1, { c: '#ffffff', op: .75 }); k.add(b); k.live(b, t => { const u = (t * .09 + i / 10) % 1, r = 5.4 * (1 - u) + .4, a = i * 2 + u * 14; b.position.set(cos(a) * r, -.95 * Math.pow(1 - r / 6, 1.4) + .12, 9.8 + sin(a) * r); }); }
        k.add(k.tube([[9.2, -2, 19.5], [9.3, 1, 20.8], [9.2, 3.6, 21.6], [8.5, 4.2, 22.2], [7.7, 3.4, 22.4]], .45, { c: '#dfe6f0', metal: .4, rough: .3 }));
        const p = k.add(duck('#ff9fd0', 'cap')(k), -7.6, -1.3, 15, F - .5, 2); k.who('drain', p, 2); k.bob(p, .15, 1.5);
        const sc = k.g(k.at(k.box(2.4, .8, 1.4, '#fff3a8', .3), 0, 0)); k.face(sc, { y: .1, z: .72, s: .2, gap: .6 }); k.bob(k.add(sc, 8, -.8, 6, F + .5), .12, 1.8);
      }
    },
    {
      name: "Captain Crumb's Tipsy Ship", par: 4, joke: 'It is not the ocean moving. It is your lunch.', tee: [0, 0], cup: [1.6, 29], seed: 14,
      layers: [
        { shapes: [box(-1.4, -1.2, 1.4, 2.2)], tex: WOOD, gaps: [box(-1.3, 1.9, 1.3, 2.4)] },
        { shapes: [[[-1.9, 2], [1.9, 2], [3.3, 4.5], [3.6, 9], [2.9, 13], [1.1, 16], [-1.1, 16], [-2.9, 13], [-3.6, 9], [-3.3, 4.5]], box(3, 8.4, 6.2, 9.8)], tilt: { x: 0, z: 9, fn: t => [.12 * sin(t * 1.1), 0] }, gaps: [box(-1.3, 1.6, 1.3, 2.3), box(6, 8.5, 6.5, 9.7)], tex: WOOD, railc: '#8b4a2b', side: '#8b4a2b', thick: 1.6 },
        { shapes: [blob(0, 28, 4.6, .14, 5)], tex: SAND, railc: '#fff3cf', side: '#f2cb7a' },
      ],
      movers: [[5.4, 1.7, 0], [11.6, 1.5, 2]].map(([z, a, p], i) => ({ r: .52, seg: t => [-sin(t * 1.1 + .7 + p * 0) * a * (i ? -1 : 1), z], id: 'barrel', say: 'Barrel of laughs!', make: barrel })),
      posts: [{ x: 0, z: 8.4, r: .3, h: 5, hideMake: true, id: 'mast' }, { x: -1.6, z: 27, r: .5, id: 'crabby', say: 'X marks the snot!', make: crab }],
      triggers: [{ shapes: [box(3.4, 8.2, 6.4, 10)], id: 'shark', say: 'Oh good. Delivery!' }],
      rides: [{ id: 'cannon', path: [[0, .3, 14.6], [0, .9, 15.4], [0, 1.6, 16.8], [.2, 7, 20.5], [.4, 6.2, 23.6], [.4, 1, 26]], r: .8, speed: u => u < .12 ? 3 : 15, wait: 1.1, hide: [0, .16], out: [.1, 1.6], say: 'Three... two... BOOM!', snd: 'fuse', snd2: 'boom' }],
      keep: [[8, 9, 3]],
      decor(k) {
        const L = k.layers[1].group; // ride along with the deck
        const put = (o, x, y, z, r, s) => { L.add(k.at(o, x, y, z, r, s)); return o; };
        const mast = k.g(k.at(k.cyl(.2, .26, 6.4, '#8b5a33'), 0, 3.2)); const sail = k.slab([[-2, 0], [2, 0], [1.6, 2.7], [-1.6, 2.7]], .08, '#fff6e0', .03); sail.rotation.x = -PI / 2; mast.add(k.at(sail, 0, 2.7, -.1)); const fc = k.g(); k.face(fc, { y: 4.4, z: -.25, s: .4, gap: 1.1, mouth: 'grin', my: -.8 }); fc.rotation.y = PI; mast.add(fc); put(mast, 0, 0, 8.4); k.fade(mast, 1.6, 4); mast.userData.fade.low = 2.5;
        const can = k.g(k.at(k.rot(k.cyl(.5, .65, 2.2, '#3b4252'), .95, 0, 0), 0, .95, .3), k.at(k.rot(k.torus(.5, .12, '#5b6275'), -.62, 0, 0), 0, 1.6, 1.2), k.at(k.rot(k.cyl(.5, .5, .2, '#b9773d'), 0, 0, PI / 2), .7, .45), k.at(k.rot(k.cyl(.5, .5, .2, '#b9773d'), 0, 0, PI / 2), -.7, .45)); put(can, 0, 0, 15.2); k.who('cannon', can, 2.6);
        const par = k.g(k.at(k.ball(.5, '#ff4d5e', 1, 1.3, 1), 0, .6), k.at(k.ball(.42, '#ff4d5e'), 0, 1.35, .1), k.at(k.ball(.2, '#ffd23f', .8, 1, 1.2), 0, 1.25, .5)); for (const s of [-1, 1]) { const w = k.ball(.4, '#3b82f6', .3, 1, .7); par.add(k.at(w, s * .52, .7, 0)); k.live(w, t => { w.rotation.z = s * (.3 + .3 * sin(t * 9)); }); } k.face(par, { y: 1.45, z: .42, s: .13, gap: .32, mouth: 'none', cheeks: false }); put(par, -2.6, .3, 13.4, F); k.who('mast', par, 2.2);
        const sh = k.add(shark(k), 8.2, -1, 9.1, -PI / 2, 1.2); k.who('shark', sh, 2); k.bob(sh, .25, 1.7);
        const ch = k.g(k.at(k.box(1.5, .8, 1, '#a86432', .08), 0, .4), k.at(k.rot(k.box(1.5, .5, 1, '#c27a42', .2), -.7, 0, 0), 0, 1.1, -.5)); for (let i = 0; i < 8; i++) ch.add(k.at(k.ball(.18, { c: '#ffd23f', metal: .3, rough: .3 }), -.5 + (i % 4) * .33, .85, -.15 + (i >> 2) * .3)); k.add(ch, 3, 0, 31, F - .4); k.add(palm(k), -3.4, 0, 30.4);
      }
    }
  ]
};
