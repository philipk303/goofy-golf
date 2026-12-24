import { box, circle, blob, arc, path, arcBars, TAU } from '../sim/shapes.js';
import { F, sm, ramp, hill, scatter } from './common.js';
const { sin, cos, PI } = Math;

// ---------- characters & food ----------
const shaker = (c, letter) => k => { const g = k.g(k.at(k.cyl(.42, .56, 1.3, c), 0, .65), k.at(k.dome(.44, '#c9ccd6'), 0, 1.28), k.at(k.text(letter, .5, '#333'), 0, .32, .57)); k.face(g, { y: .98, z: .4, s: .15, gap: .36, my: -.25, cheeks: false }); return g; };
const broccoli = k => k.g(k.at(k.cyl(.22, .32, .8, '#a8d672'), 0, .4), ...[[0, 1.1, 0, .5], [.38, .9, .1, .34], [-.36, .92, 0, .36], [.05, .95, .35, .33], [0, .95, -.35, .34]].map(([x, y, z, r]) => k.at(k.ball(r, '#4fae4a'), x, y, z)));
const broccoliBuddy = k => { const g = broccoli(k); k.face(g, { y: .98, z: .52, s: .14, gap: .34, my: -.26 }); return g; };
const strawberry = k => { const b = k.lathe([[0, 0], [.35, .25], [.55, .7], [.45, 1], [0, 1.1]], '#f0384f', 18), g = k.g(b); for (let i = 0; i < 14; i++) { const a = i * 2.4, h = .3 + (i % 5) * .15, r = .3 + h * .33; g.add(k.at(k.ball(.045, '#ffe08a', 1, 1.5, 1), cos(a) * r * 1.02, h, sin(a) * r * 1.02)); } for (let i = 0; i < 5; i++) { const l = k.cone(.13, .5, '#55b847', 6); l.position.set(cos(i * 1.256) * .22, 1.12, sin(i * 1.256) * .22); l.rotation.set(sin(i * 1.256) * 1.2, 0, -cos(i * 1.256) * 1.2); g.add(l); } return g; };
const mug = k => { const g = k.g(k.at(k.cyl(.95, .85, 1.7, '#4d9de0'), 0, .85), k.at(k.cyl(.84, .84, .1, '#6b3e26'), 0, 1.68)); const h = k.torus(.5, .13, '#4d9de0'); g.add(k.at(h, 1.1, .85)); k.face(g, { y: 1.05, z: .92, s: .2, gap: .55, mouth: 'smile', sleep: true }); for (let i = 0; i < 3; i++) { const p = k.ball(.22, { c: '#ffffff', op: .55 }); g.add(p); k.live(p, t => { const u = (t * .35 + i / 3) % 1; p.position.set(sin(u * 6 + i) * .25, 1.8 + u * 1.8, 0); p.scale.setScalar(.12 + .25 * sin(u * PI)); }); } return g; };
const fork = k => k.g(k.at(k.box(.4, .16, 5, '#d7dbe6', .08), 0, .1, -1), k.at(k.box(1.3, .16, .7, '#d7dbe6', .08), 0, .1, 1.7), ...[-.52, -.17, .17, .52].map(x => k.at(k.box(.18, .16, 1.7, '#d7dbe6', .08), x, .1, 2.7)));
const pancake = k => { const g = k.g(); for (let i = 0; i < 4; i++) g.add(k.at(k.cyl(1.25, 1.25, .28, i % 2 ? '#e0a04c' : '#f0bd6d'), sin(i * 3) * .1, .16 + i * .3, cos(i * 5) * .1)); g.add(k.at(k.box(.6, .22, .6, '#ffe36e', .08), 0, 1.42, 0)); return g; };
const cereal = k => { const g = k.g(k.at(k.box(2.4, 3.6, .8, '#ff6b35', .1), 0, 1.8), k.at(k.text("SOGGY O's", .52, '#fff', { stroke: '#a62c0a' }), 0, 3, .43), k.at(k.text('now 9% cereal', .24, '#ffe9a8'), 0, .35, .43)); k.face(g, { y: 2, z: .42, s: .32, gap: .75, mouth: 'grin', my: -.62 }); return g; };
const donutMini = k => { const g = k.g(k.at(k.rot(k.torus(.6, .3, '#d99a5b'), PI / 2, 0, 0), 0, .3), k.at(k.rot(k.torus(.6, .27, '#ff8fc0'), PI / 2, 0, 0), 0, .38)); return g; };
const grape = k => { const g = k.g(); [[0, .3, 0], [.5, .3, .1], [.25, .3, .5], [.25, .75, .25], [-.2, .3, .45]].forEach(p => g.add(k.at(k.ball(.32, '#8e5bd0'), ...p))); return g; };
const toast = (k, s = 1) => { const g = k.g(k.box(1.3 * s, 1.2 * s, .26 * s, '#e3ab63', .12), k.at(k.box(1.08 * s, .98 * s, .3 * s, '#ffe3b0', .1), 0, 0, 0), k.at(k.box(1.45 * s, .4 * s, .26 * s, '#e3ab63', .13), 0, .5 * s, 0)); return g; };
const sushi = (c, topping) => k => { const g = k.g(k.at(k.cyl(.52, .52, .62, '#20342b'), 0, .36), k.at(k.cyl(.43, .43, .66, '#fffaf0'), 0, .36), k.at(k.cyl(.2, .2, .7, c), 0, .36)); if (topping) g.add(k.at(k.ball(.3, topping, 1.2, .4, .8), 0, .78, 0)); k.face(g, { y: .42, z: .5, s: .13, gap: .32, my: -.2 }); return g; };
const scat = [{ make: broccoli, r: .9 }, { make: strawberry, r: .7 }, { make: donutMini, r: 1, turn: 1 }, { make: grape, r: .8, turn: 1 }, { make: pancake, r: 1.5 }, { make: broccoli, r: .9 }, { make: strawberry, r: .7 }];
const CRUST = '#b5743a';

const meatball = (k, id, x, z, ry, c = '#8a4b2c') => {
  const m = k.g(k.at(k.ball(1, c, 1, .95, 1), 0, .85)); for (let i = 0; i < 12; i++) m.add(k.at(k.ball(.13, '#6d3820'), cos(i * 2.4) * .9 * sin(1 + i * .11), .85 + cos(1 + i * .11) * .9, sin(i * 2.4) * .9 * sin(1 + i * .11)));
  k.face(m, { y: 1.35, z: .84, s: .23, gap: .55, mouth: 'none', cheeks: false }); m.add(k.at(k.ball(.52, '#38130d', 1, .95, .5), 0, .5, .72), k.at(k.ball(.3, '#ff6f7d', 1, .4, .6), 0, .16, .95)); k.who(id, m, 2.5); k.add(m, x, 0, z, ry); k.live(m, t => { m.scale.y = 1 + sin(t * 3 + x) * .03; }); return m;
};

export default {
  id: 'snack', name: 'Snack Attack', tag: 'Putt your food where your mouth is', color: '#ff7a59', color2: '#ffd166', icon: 'donut',
  sky: ['#ffd9a0', '#fff3d6'], sun: '#fff1d0', hemi: ['#fff6e5', '#ffb88a'], music: { root: 60, scale: [0, 2, 4, 7, 9], bpm: 116, wave: 'triangle' },
  rail: '#fff6e5', side: '#d98e4a', groundY: -.75,
  env(k, lv) {
    k.floor(['checks', '#fff7ee', '#ff9a86'], lv, -.75, 2.2);
    scatter(k, lv, scat, 16, { seed: lv.def.seed || 7, y: -.75 });
    scatter(k, lv, [{ make: mug, r: 1.9 }, { make: cereal, r: 2.2 }, { make: fork, r: 2.6, turn: 1 }], 5, { seed: 11 + (lv.def.seed || 0), y: -.75, margin: 2.4, spread: 13 });
  },
  holes: [
    {
      name: 'Sunny Side Putt', par: 2, joke: 'Eggs-actly where you want to be.', tee: [0, 0], cup: [0, 15.4],
      layers: [
        { shapes: path([[0, -1.2], [.9, 3], [-.9, 7], [0, 11.4]], 2.9), tex: ['bacon', '#cf5440', '#f7c3a4'], railc: '#8f2f23' },
        { shapes: [blob(0, 15.4, 5, .16, 5)], cut: [circle(0, 15.4, 2.1)], tex: ['plain', '#fffdf6', '#f1e6cf'], railc: '#eac689', side: '#eac689' },
        { shapes: [circle(0, 15.4, 2.35)], y: hill(0, 15.4, 2.4, .32), tex: ['plain', '#ffc83d', '#ffd666'], rail: false },
      ],
      posts: [{ x: 3, z: 13, r: .56, id: 'salt', say: "Hey! That's a-salt!", make: shaker('#ffffff', 'S') }, { x: -3, z: 13.4, r: .56, id: 'pepper', say: 'Ah... ahh... ACHOO!', make: shaker('#5a5560', 'P') }],
      decor(k) {
        const c = k.add(cereal(k), 6.4, -.75, 21, F - .3); k.who('cereal', c, 4);
        k.add(pancake(k), -7, -.75, 9);
        const t = k.add(toast(k, 1.6), -7.2, .3, 17, F + .4); k.face(t, { y: .1, z: .3, s: .26, gap: .7 }); k.bob(t, .1);
      }
    },
    {
      name: 'Donut Disturb', par: 3, joke: 'Please keep arms and legs inside the donut.', tee: [0, 0], cup: [0, 9.6], seed: 3,
      layers: [
        { shapes: [circle(0, 9.6, 2.5)], tex: ['dots', '#fff3e0', '#ffd9ec'], railc: '#c98546' },
        { shapes: [arc(0, 9.6, 2.45, 5.9, 0, TAU, 64)], turn: { x: 0, z: 9.6, w: -.5 }, tex: ['sprinkles', '#ff8fc0', '#fff'], railc: '#d99a5b', side: '#d99a5b' },
        { shapes: [box(-1.4, -1.2, 1.4, 4.2)], tex: ['waffle', '#f3c26b', '#d9953f'], railc: '#b5743a' },
      ],
      bars: [...arcBars(0, 9.6, 2.45, .42, PI - .42, 12), ...arcBars(0, 9.6, 2.45, PI + .42, TAU - .42, 12)],
      movers: [0, 1.3, 2.5, 3.8, 5].map((a, i) => ({
        r: .24, seg: t => { const q = a - .5 * t, R = 3.4 + (i % 2) * 1.2; return [cos(q) * R, 9.6 + sin(q) * R, cos(q + .22) * R, 9.6 + sin(q + .22) * R]; }, id: 'sprinkle' + i,
        make: k => k.rot(k.cap(.24, .85, ['#ffd23f', '#3bceac', '#4d9de0', '#ff5d5d', '#ffffff'][i]), 0, 0, PI / 2), y: .28
      })),
      triggers: [{ shapes: [arc(0, 9.6, 3, 5.4)], id: 'donut', say: 'Wheeeee! I am dizzy AND delicious!' }],
      decor(k) {
        const cop = k.g(k.at(k.cap(.8, .9, '#4d6fc4'), 0, 1.1), k.at(k.ball(.72, '#f3c26b'), 0, 2.3), k.at(k.cyl(.7, .8, .3, '#2f4a94'), 0, 2.85), k.at(k.box(1, .12, .5, '#1f2f66', .05), 0, 2.72, .6)); k.face(cop, { y: 2.35, z: .66, s: .18, gap: .45, mouth: 'smile' }); k.add(cop, 7.6, -.75, 13, F + .5); k.who('donut', cop, 3.7); k.bob(cop, .06, 4);
        const s = k.text('HOT NOW (please blow)', .7, '#fff', { bg: '#ff5d8f' }); k.add(k.at(k.cyl(.1, .1, 3, '#fff'), 0, 0, 0), -5.6, .6, 16.4); k.add(s, -5.6, 2.3, 16.3, F);
      }
    },
    {
      name: 'Spaghetti Junction', par: 3, joke: 'Pick a meatball. Any meatball.', tee: [0, 0], cup: [1.4, 24.6], seed: 9,
      layers: [
        { shapes: [box(-1.5, -1.2, 1.5, 4.2), circle(0, 8, 4.8)], tex: ['checks', '#ffffff', '#ffe5e0'], railc: '#5aa9e6', side: '#dfe9f5' },
        { shapes: [blob(0, 23.6, 3.9, .1, 3)], tex: ['plain', '#e8412f', '#c92f22'], railc: '#ffd98a', side: '#ffd98a' },
      ],
      posts: [{ x: 0, z: 7.6, r: .62, make: k => { const g = k.g(k.at(k.cyl(.55, .62, 1.6, '#2e9e5b'), 0, .8), k.at(k.dome(.55, '#e6e9ef'), 0, 1.6), k.at(k.text('CHEESE', .34, '#fff'), 0, .5, .63)); k.face(g, { y: 1.15, z: .53, s: .16, gap: .4, my: -.28, cheeks: false }); return g; }, id: 'cheese', say: 'Say when!' }, { x: 1.9, z: 21.8, r: .4, make: broccoliBuddy, id: 'broc', say: 'I am good for you!' }],
      rides: [
        { id: 'm1', path: [[0, .3, 11.9], [0, 1.6, 13], [-4, 3.6, 14.4], [-8.4, 3.4, 10], [-7, 4, 5], [-3, 3.8, 3], [-.3, 2.2, 3.2], [0, .9, 2.4]], r: .62, speed: 11, out: [0, -1.2], say: 'Wrong noodle!', snd: 'slurp', tube: ['#ffd98a', .42] },
        { id: 'm2', path: [[3.3, .3, 10.7], [4.3, 1.4, 12], [6.6, 3, 14], [5, 3.6, 18], [1, 3.2, 16.5], [-2, 2.4, 18.5], [-1.4, .8, 21.4]], r: .62, speed: 10, out: [0, 1.5], say: 'Al dente!', snd: 'slurp', tube: ['#ffe3a0', .42] },
        { id: 'm3', path: [[-3.3, .3, 10.7], [-4.3, 1.4, 12], [-7, 2.8, 15], [-6, 4.4, 20], [0, 5, 27.6], [3, 2.6, 27.4], [1.6, .9, 26.6]], r: .62, speed: 11, out: [0, -1.4], say: "Mamma mia, that's the good one!", snd: 'slurp', tube: ['#ffcf70', .42] }],
      keep: [[-8, 6, 3], [6, 15, 3], [-6, 17, 3]],
      decor(k) {
        meatball(k, 'm1', 0, 12.75, F); meatball(k, 'm2', 3.95, 11.5, F + .7); meatball(k, 'm3', -3.95, 11.5, F - .7);
        for (let i = 0; i < 7; i++) { const a = i * .9; k.add(k.tube(Array.from({ length: 9 }, (_, j) => [cos(a + j * .8) * (1.6 + j * .25), .1 + (i % 3) * .3 + sin(j * 1.7) * .2, sin(a + j * .8) * (1.2 + j * .15)]), .17, i % 2 ? '#ffe3a0' : '#ffd98a'), 0, -.6, 16.6); }
        const f = k.add(fork(k), 8, 1.8, 19, 0, 1); f.rotation.set(1.1, .6, 0);
      }
    },
    {
      name: 'Soup-er Bowl', par: 3, joke: 'Waiter, there is a ball in my soup.', tee: [0, 0], cup: [1.5, 13.2], seed: 21,
      layers: [
        { shapes: [circle(0, 11.5, 5.9, 56)], y: (x, z) => .2 + 1.2 * (Math.hypot(x, z - 11.5) / 5.9) ** 2, tex: ['plain', '#ff8a4c', '#ff9d66'], railc: '#5aa9e6', side: '#4a90d0', thick: 2.2 },
        { shapes: [box(-1.4, -1.2, 1.4, 6)], y: ramp(1.6, 5.4, 0, 1.36), tex: ['stripes', '#ffe3b0', '#f6cd85'], railc: CRUST },
      ],
      posts: [['O', -2.4, 9.6], ['O', 0, 8.6], ['P', 2.5, 9.8], ['S', -2, 13.6]].map(([c, x, z]) => ({ x, z, y: .4, r: .38, id: 'soup', say: 'Oops!', make: k => { const g = k.g(k.at(k.cyl(.4, .4, .34, '#ffe08a'), 0, .05), k.at(k.rot(k.text(c, .7, '#c6541a'), -PI / 2, 0, PI), 0, .24, 0)); return k.bob(g, .05, 2.4, x); } })),
      movers: [{ r: .3, seg: t => { const a = t * .75; return [cos(a) * 3.2, 11.5 + sin(a) * 3.2, cos(a) * 5, 11.5 + sin(a) * 5]; }, y0: 0, y1: 3, id: 'spoon', y: 1.05, make: k => { const g = k.g(k.at(k.ball(.75, '#cfd5e2', 1.1, .35, .8), -.7, -.25), k.at(k.rot(k.cap(.13, 4.5, '#cfd5e2'), 0, 0, -1.05), 1.4, 1.1)); return g; } }],
      decor(k) {
        const chef = k.g(k.at(k.cap(1.1, 1.2, '#ffffff'), 0, 1.6), k.at(k.ball(.95, '#ffcf9f'), 0, 3.4), k.at(k.cyl(.8, .75, .8, '#ffffff'), 0, 4.4), k.at(k.ball(.95, '#ffffff', 1.1, .7, 1.1), 0, 5), k.at(k.cap(.14, .5, '#6b3e26'), 0, 3.1, .92)); chef.children[4].rotation.z = PI / 2; k.face(chef, { y: 3.6, z: .85, s: .22, gap: .55, mouth: 'none' }); k.add(chef, 0, -.75, 21, F); k.who('soup', chef, 6); k.bob(chef, .08, 2);
        for (const [x, z] of [[2.9, 12.2], [-3.4, 11.4]]) k.add(k.box(.8, .5, .8, '#e3ab63', .1), x, .52, z, x);
      }
    },
    {
      name: 'Sushi Go-Round', par: 3, joke: 'This is how we roll.', tip: 'Soy sauce makes your ball super slippery. Wasabi makes it zoom!', tee: [0, 0], cup: [-1, 17.6], seed: 31,
      layers: [
        { shapes: [box(-1.5, -1.2, 1.5, 3), box(-4.5, 2.8, 4.5, 14.4), circle(0, 16.4, 3.1)], tex: ['rice', '#f3efe2', '#e4dcc6'], railc: '#c0392b', side: '#7d2219' },
      ],
      zones: [{ shapes: [box(-4.5, 4, 4.5, 6)], belt: [2.4, 0], look: 'belt' }, { shapes: [box(-4.5, 7.4, 4.5, 9.4)], belt: [-2.8, 0], look: 'belt' }, { shapes: [box(-4.5, 10.8, 4.5, 12.8)], belt: [3.2, 0], look: 'belt' }, { shapes: [blob(1.6, 16.6, .95, .2, 4)], boost: [-1, -9], look: '#8fd14f', id: 'wasabi' }, { shapes: [blob(-1.5, 14.6, .8, .2, 4)], fx: 'slick', look: '#6b3a22' }],
      movers: [[5, 2.4, 0], [5, 2.4, 4.5], [8.4, -2.8, 1], [8.4, -2.8, 5.5], [11.8, 3.2, 2], [11.8, 3.2, 6.5]].map(([z, v, o], i) => ({ r: .54, seg: t => [(((t * v + o) % 9) + 9) % 9 - 4.5, z], shrink: 4.5, id: 'sushi' + i, say: ['Rice to meet you!', 'Soy sorry!', 'Watch the wasabi!'][i % 3], make: sushi(['#ff7b54', '#ffd23f', '#8fd14f'][i % 3], i % 2 ? '#ff7b54' : null) })),
      triggers: [{ shapes: [blob(1.6, 16.6, .95, .2, 4)], id: 'wasabi', say: 'SPICY! SPICY! SPICY!', multi: true }],
      decor(k) {
        for (const z of [5, 8.4, 11.8]) for (const s of [-1, 1]) { const t = k.g(k.at(k.box(.9, 1.5, 2.3, '#e0523f', .1), 0, .75), k.at(k.box(1.2, .2, 2.7, '#7d2219', .08), 0, 1.55)); k.add(t, s * 5.15, -.1, z); }
        const w = k.g(k.at(k.ball(.6, '#8fd14f', 1.2, .8, 1), 0, .3)); k.face(w, { y: .5, z: .5, s: .17, gap: .4, mouth: 'grin', my: -.28 }); k.add(w, 3.6, 0, 18.6, F + .4); k.who('wasabi', w, 1.6); k.bob(w, .06, 8);
        for (const s of [-1, 1]) k.add(k.rot(k.cap(.13, 9, '#d98e4a'), PI / 2, 0, .12 * s), 8.2 + s * .4, -.5, 8);
        k.add(k.text('ALL YOU CAN PUTT', .8, '#fff', { bg: '#c0392b' }), 0, 3.6, 20.4, F); for (const s of [-1, 1]) k.add(k.cyl(.09, .09, 4.2, '#7d2219'), s * 3, 1.3, 20.5);
      }
    },
    {
      name: 'Let Them Eat Cake', par: 4, joke: 'The icing on the course.', tee: [-5.4, 0], cup: [0, 13.4], cupY: 9, seed: 41,
      layers: [
        { shapes: [circle(0, 12, 4)], y: 2.2, tex: ['sprinkles', '#fff3fa', '#fff'], railc: '#ff8fc0', side: '#f7c9de', thick: 3 },
        { shapes: [arc(0, 12, 3.9, 6.9, PI, PI - 5.2, 70)], y: (x, z) => { let u = (PI - Math.atan2(z - 12, x)) / 5.2; if (u > 1.1) u = 0; return 2.2 * Math.min(1, u / .8); }, tex: ['stripes', '#ffd1e6', '#ffe3f0'], railc: '#8a5a3c', side: '#a86f4a', thick: 3 },
        { shapes: [box(-6.9, -1.2, -3.9, 12.1), box(-4, 1.8, -2, 4.4)], tex: ['waffle', '#f3c26b', '#d9953f'], railc: CRUST },
      ],
      rides: [{ id: 'toaster', path: [[-2.5, .3, 3.1], [-2.5, .8, 3.2], [-2.2, 4.6, 5.4], [-1.2, 5.2, 7.8], [-.6, 2.6, 9.6]], r: .55, speed: 10, wait: .7, out: [.4, 2], say: 'Ding! Toast is ready!', snd: 'tick', snd2: 'pop' }],
      posts: [[-2, 13.6], [1.9, 14.6], [2.4, 11.2], [-2.3, 10.6], [0, 11.3]].map(([x, z], i) => ({ x, z, y: 2.2, r: .22, id: 'candle', make: k => { const g = k.g(k.at(k.cyl(.17, .17, 1.2, ['#5ec7f2', '#ffd23f', '#9b7bea', '#7ddc8a', '#ff7a7a'][i]), 0, .6)); const f = k.ball(.17, { c: '#ffb02e', glow: 1.2 }, 1, 1.7, 1); g.add(k.at(f, 0, 1.45)); k.live(f, t => { f.scale.set(.17 * (1 + sin(t * 17 + i) * .12), .28 * (1 + sin(t * 13 + i * 2) * .18), .17); }); return g; } })),
      keep: [[0, 12, 7.6]],
      decor(k) {
        for (let i = 0; i < 9; i++) { const a = PI - .3 - i * .58; k.add(k.ball(.36, '#ffffff', 1, .8, 1), cos(a) * 7.15, 2.2 * Math.min(1, (i * .58 + .3) / 4.16) + .25, 12 + sin(a) * 7.15); }
        const t = k.g(k.at(k.box(1.7, 1.3, 1.5, '#e85d75', .25), 0, .55), k.at(k.box(1.1, .06, .3, '#40202a', .02), 0, 1.2, .3), k.at(k.box(1.1, .06, .3, '#40202a', .02), 0, 1.2, -.3)); k.face(t, { y: .8, z: .76, s: .2, gap: .55, mouth: 'smile' }); k.add(t, -1.2, -.1, 3.1, F); k.who('toaster', t, 2.4); const tt = toast(k, .8); t.add(k.at(tt, 0, 1.1, 0)); k.live(tt, (q, o) => { tt.position.y = 1.1 + (k.ride('toaster') > 0 ? 1.1 : 0); });
        k.add(strawberry(k), 0, 2.1, 15.2, 0, .8); k.add(k.text('HAPPY BIRTH-PUTT!', .75, '#fff', { stroke: '#ff5d8f' }), 0, 4.8, 17, F);
      }
    }
  ]
};

