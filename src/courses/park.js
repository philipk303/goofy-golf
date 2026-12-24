import { box, circle, blob, path, TAU } from '../sim/shapes.js';
import { F, ramp, scatter } from './common.js';
const { sin, cos, PI, max, min } = Math;
const mod = (a, n) => ((a % n) + n) % n;

const tent = (a, b) => k => { const g = k.g(k.at(k.cyl(1.5, 1.5, 1.7, a, 12), 0, .85), k.at(k.cone(1.95, 1.5, b, 12), 0, 2.4), k.at(k.ball(.18, '#ffd23f'), 0, 3.2)); for (let i = 0; i < 6; i++) { const q = k.box(.42, 1.66, .1, '#ffffff', .02); g.add(k.at(q, sin(i * TAU / 6) * 1.47, .85, cos(i * TAU / 6) * 1.47, i * TAU / 6)); } return g; };
const balloons = k => { const g = k.g(); ['#ff5d8f', '#ffd23f', '#4dabf7', '#51cf66'].forEach((c, i) => { const x = sin(i * 1.7) * .5, z = cos(i * 1.7) * .4; g.add(k.at(k.ball(.38, c, 1, 1.2, 1), x, 2.6 + (i % 2) * .5, z), k.tube([[0, .1, 0], [x * .4, 1.3, z * .4], [x, 2.3 + (i % 2) * .5, z]], .02, '#ffffff')); }); g.add(k.at(k.box(.4, .3, .4, '#ff8a3c'), 0, .15)); return g; };
const popcorn = k => { const g = k.g(k.at(k.cyl(.62, .45, 1.1, '#ff4d5e', 14), 0, .55)); for (let i = 0; i < 9; i++) g.add(k.at(k.ball(.2, i % 3 ? '#fff6d6' : '#ffe08a'), cos(i * 2.4) * .16 * (i % 4), 1.16 + (i % 3) * .1, sin(i * 2.4) * .16 * (i % 4))); k.face(g, { y: .7, z: .55, s: .15, gap: .4, my: -.26 }); return g; };
const candy = c => k => { const g = k.g(k.at(k.cone(.26, 1, '#ffe2a0'), 0, .5)); g.children[0].rotation.x = PI; g.add(k.at(k.ball(.58, c, 1.1, 1, 1), 0, 1.35), k.at(k.ball(.4, c), .3, 1.7, .1), k.at(k.ball(.36, c), -.3, 1.65, 0)); k.face(g, { y: 1.45, z: .52, s: .15, gap: .4, my: -.26 }); return g; };
const icecream = (a, b) => k => { const c = k.cone(.4, .9, '#e0a04c', 14); c.rotation.x = PI; const g = k.g(k.at(c, 0, .46), k.at(k.ball(.46, a), 0, 1.05), k.at(k.ball(.36, b), 0, 1.5), k.at(k.ball(.12, '#ff3b5c'), 0, 1.88)); k.face(g, { y: 1.12, z: .4, s: .15, gap: .36, my: -.25 }); return g; };
const hedge = k => { const g = k.g(k.at(k.ball(.75, '#5bbf5a', 1, .85, 1), 0, .45), k.at(k.ball(.55, '#6fd36b'), .5, .35, .1), k.at(k.ball(.5, '#6fd36b'), -.5, .3, .1)); return g; };
const sign = (k, t, x, y, z, bg = '#ff3f7f', c = '#fff', s = .62) => { k.add(k.text(t, s, c, { bg }), x, y, z, F); k.add(k.cyl(.07, .07, y, '#fff6e0'), x, y / 2 - .3, z + .08); };
const LAWN = ['stripes', '#7ddc6c', '#90e87f'], PLAZA = ['checks', '#ffe9b8', '#ffd98a'], RED = '#ff4d5e';

// ---- hole 1: three circulating cars ----
const CARS = [{ id: 'gold', c: '#ffc928', o: 0, say: 'Gold class! Fancy juice for the ball!', end: [[9.4, 1.4, 10], [10, 4.4, 14.5], [7.6, 7.4, 19], [3, 5.6, 25], [-2, 7, 28], [-5.6, 4, 26], [-4.6, 1.6, 22.8], [-3, .9, 21.5]], out: [.8, .1] }, { id: 'blue', c: '#3b82f6', o: 6, say: 'Blue car! Next stop... the start?!', end: [[9.4, 1.6, 7], [10, 4, 4], [7.4, 5.2, 2.4], [3.4, 3.6, 2], [.4, .9, 1.4]], out: [-.6, -.6] }, { id: 'red', c: '#ff4d5e', o: 12, say: 'Red car! Hands up!', end: [[9, 2, 11], [8.6, 4.2, 14], [6, 3.6, 16], [4.2, .9, 17.2]], out: [-1, .6] }];
const carX = (t, o) => mod(t * 2.7 + o, 18) - 9;
// ---- hole 2: carousel riders ----
const toCup = (s, v, cx, cz) => { const dx = cx - s.x, dz = cz - s.z, l = Math.hypot(dx, dz) || 1; return [dx / l * v, dz / l * v]; };
const steed = kind => k => { const c = { unicorn: '#ffffff', goat: '#8a7f95', frog: '#6fd36b' }[kind], g = k.g(k.at(k.cyl(.06, .06, 3.2, '#ffd23f'), 0, 1.6), k.at(k.ball(.6, c, .75, .75, 1.15), 0, .95), k.at(k.ball(.42, c), 0, 1.5, .62)); for (const s of [-1, 1]) for (const z of [-.4, .4]) g.add(k.at(k.cap(.11, .4, c), s * .28, .42, z)); if (kind === 'unicorn') { const h = k.cone(.1, .5, '#ffd23f'); h.rotation.x = .4; g.add(k.at(h, 0, 2.05, .75)); ['#ff7ad9', '#5ee7ff', '#b07bea'].forEach((q, i) => g.add(k.at(k.ball(.2, q), 0, 1.75 - i * .28, .3 - i * .16))); } if (kind === 'goat') for (const s of [-1, 1]) { const h = k.torus(.24, .08, '#e7dcc0', PI * 1.4); h.rotation.y = PI / 2; g.add(k.at(h, s * .3, 1.75, .5)); } if (kind === 'frog') for (const s of [-1, 1]) g.add(k.at(k.ball(.2, c), s * .22, 1.88, .7)); k.face(g, { y: kind === 'frog' ? 1.88 : 1.6, z: kind === 'frog' ? .84 : .98, s: .14, gap: kind === 'frog' ? .44 : .34, my: -.26, mouth: kind === 'goat' ? 'flat' : 'smile', brow: kind === 'goat' ? '#3a3350' : undefined }); return g; };
const RIDERS = ['unicorn', 'goat', 'frog', 'unicorn', 'goat', 'frog'];
// ---- hole 6: ferris wheel ----
const WH = { y: 5.7, z: 8.4, r: 5.2, w: .5 }; const gond = (t, i) => -PI / 2 + t * WH.w + i * TAU / 6; const gp = a => [cos(a) * WH.r, WH.y + sin(a) * WH.r, WH.z];
const bottom = t => { for (let i = 0; i < 6; i++) { const d = mod(gond(t, i) + PI / 2 + PI, TAU) - PI; if (Math.abs(d) < .2) return d - PI / 2; } return null; };

export default {
  id: 'park', name: 'Wobbly World', tag: 'You must be this silly to ride', color: '#ff3f7f', color2: '#ffd23f', ink: '#c81f5d', icon: 'tent',
  sky: ['#55b8ff', '#ffe6f2'], sun: '#fff4d6', hemi: ['#ffffff', '#ffb8d0'], music: { root: 60, scale: [0, 2, 4, 5, 7, 9, 11], bpm: 138, wave: 'square' }, rail: '#ffffff', side: '#ff6f9f', groundY: -.9,
  env(k, lv) {
    k.floor(['stripes', '#8fdc78', '#9fe88a'], lv, -.9, 1.6);
    scatter(k, lv, [{ make: tent('#ff4d5e', '#ffd23f'), r: 2.1 }, { make: balloons, r: .9 }, { make: popcorn, r: .8 }, { make: hedge, r: 1.1 }, { make: candy('#ff9fd0'), r: .8 }, { make: tent('#4dabf7', '#ff7ad9'), r: 2.1 }, { make: hedge, r: 1.1 }, { make: icecream('#ffb3d1', '#b8f0dd'), r: .7 }], 20, { seed: 19 + (lv.def.seed || 0), y: -.9, margin: 1.4, spread: 12 });
  },
  holes: [
    {
      name: 'Pick-a-Coaster', par: 3, joke: 'Three cars. One dream. No seatbelts.', tip: 'Putt into a coaster car! Gold drops you by the hole. Blue does not.', tee: [0, 0], cup: [-1.6, 21.8], seed: 1,
      layers: [{ shapes: [box(-1.6, -1.2, 1.6, 4), box(-4.6, 3.8, 4.6, 9.6)], tex: PLAZA, railc: '#ff4d5e' }, { shapes: path([[-4, 8.6], [-7.2, 10.4], [-7.6, 14], [-6.2, 17.4], [-3.6, 19]], 1.5), tex: ['planks', '#d9a266', '#a8713c'], railc: '#ffd23f' }, { shapes: [blob(0, 20.4, 5, .1, 4)], tex: LAWN }],
      zones: [{ shapes: [blob(3.4, 20.2, 1.1, .2, 4)], fx: 'sticky', look: '#8a5a34' }],
      rides: CARS.map(c => ({ id: c.id, at: t => { const x = carX(t, c.o); return Math.abs(x) < 4.2 ? [x, .3, 8] : null; }, path: t => { const x = carX(t, c.o); return [[x, .5, 8], [(x + 6.6) / 2, .5, 8], [6.8, .6, 8.2], ...c.end]; }, y: .3, r: .78, speed: u => u < .1 ? 5 : 9.5 + sin(u * 9) * 2.4, out: c.out, say: c.say, snd: 'toot' })),
      keep: [[10, 9, 4], [9, 15, 3], [7, 4, 4], [-5, 26, 3]],
      decor(k) {
        for (const c of CARS) {
          const lane = [[6.8, .6, 8.2], ...c.end], cv = new k.T.CatmullRomCurve3(lane.map(p => new k.T.Vector3(p[0], p[1] - .45, p[2]))), pts = cv.getPoints(40).map(p => [p.x, p.y, p.z]).slice(0, -5); for (const s of [-.25, .25]) k.add(k.tube(pts.map((p, i) => { const q = pts[min(i + 1, pts.length - 1)], o = pts[max(0, i - 1)], dx = q[0] - o[0], dz = q[2] - o[2], l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * s, p[1], p[2] + dx / l * s]; }), .07, c.c, { n: 90 })); for (let i = 3; i < pts.length - 2; i += 6) k.add(k.cyl(.07, .1, pts[i][1] + .9, '#ffffff', 8), pts[i][0], (pts[i][1] - .9) / 2, pts[i][2]);
          const car = k.g(k.at(k.box(1.05, .5, 1.5, c.c, .16), 0, .34), k.at(k.box(1.05, .5, .3, c.c, .12), 0, .72, -.62), k.at(k.ball(.3, '#ffffff', 1, .7, .5), 0, .5, .8)); k.face(car, { y: .5, z: .82, s: .15, gap: .4, mouth: 'smile', my: -.22, cheeks: false }); for (const s of [-1, 1]) for (const z of [-.45, .45]) car.add(k.at(k.rot(k.cyl(.17, .17, .12, '#2b2140'), 0, 0, PI / 2), s * .5, .12, z)); k.add(car); k.who(c.id, car, 1.8); k.fade(car, .01, 0);
          k.live(car, t => { if (k.ride(c.id) > 0) { const b = k.ballPos(), d = k.rideDir(); car.position.set(b.x, b.y - .45, b.z); car.rotation.y = Math.atan2(d.x, d.z); car.scale.setScalar(1); } else { const x = carX(t, c.o); car.position.set(x, 0, 8); car.rotation.y = PI / 2; car.scale.setScalar(max(.01, min(1, (6.4 - Math.abs(x)) * 1.2))); } });
        }
        for (const s of [-1, 1]) k.add(k.g(k.at(k.box(1.6, 2, 2, '#ff4d5e', .12), 0, 1), k.at(k.box(1.9, .3, 2.3, '#ffd23f', .1), 0, 2.1)), s * 5.7, -.1, 8); for (const s of [-.45, .45]) k.add(k.box(9.2, .05, .09, '#b8bfd4', .02), 0, .03, 8 + s);
        sign(k, 'GOLD = GOOD. BLUE = BOO HOO.', 0, 3.6, 10.6, '#5b3be0');
      }
    },
    {
      name: 'Carousel of Mild Chaos', par: 3, joke: 'The horses unionised. Now it is unicorns, frogs and one angry goat.', tip: 'Unicorns fling you at the hole. Frogs toss you over. Goats hate you.', tee: [0, 0], cup: [0, 20.4], seed: 3,
      layers: [{ shapes: [circle(0, 9.6, 5.4, 60)], turn: { x: 0, z: 9.6, w: .42 }, tex: ['checks', '#ffd1e6', '#ff9ac8'], railc: '#ffd23f', side: '#ff3f7f' }, { shapes: [box(-1.4, -1.2, 1.4, 4.6)], tex: PLAZA }, { shapes: [box(-1.7, 14.6, 1.7, 17.6), circle(0, 19.4, 3.1)], tex: LAWN }],
      posts: [{ x: 0, z: 9.6, r: .8, h: 4, id: 'pole' }],
      movers: RIDERS.map((q, i) => ({ r: .62, id: q + i, say: { unicorn: 'Sparkle delivery!', goat: 'BAAA-ck you go!', frog: 'Hop to it!' }[q], seg: t => { const a = i * TAU / 6 + t * .42; return [cos(a) * 3.3, 9.6 + sin(a) * 3.3]; }, y1: 2, fling: s => q === 'goat' ? toCup(s, 8, 0, 0) : q === 'unicorn' ? toCup(s, 8.6, 0, 20.4) : [...toCup(s, 6.6, 0, 20.4), 7.5], make: steed(q), y: 0, spinDir: 1 })),
      decor(k) {
        const top = k.g(k.at(k.cyl(.35, .35, 4.2, '#ffd23f'), 0, 2.1), k.at(k.cone(5, 1.8, '#ff4d5e', 16), 0, 5), k.at(k.cyl(5, 5, .5, '#fff6e0', 16), 0, 3.95)); for (let i = 0; i < 16; i++) top.add(k.at(k.ball(.16, { c: i % 2 ? '#ffd23f' : '#5ee7ff', glow: .8 }), cos(i * PI / 8) * 5, 3.95, sin(i * PI / 8) * 5)); k.add(top, 0, 0, 9.6); k.live(top, t => { top.rotation.y = -t * .42; top.visible = !k.over(); }); k.fade(top, 5, 3.6);
        sign(k, 'NO GOAT PETTING. TRUST US.', -5.8, 2, 3.5, '#5b3be0', '#fff', .5);
      }
    },
    {
      name: 'Cotton Candy Cliff', par: 3, joke: 'Finally, a use for being sticky.', tip: 'The hill is too steep to park on... unless your ball is sticky with cotton candy.', tee: [0, 0], cup: [0, 13.4], seed: 5,
      layers: [{ shapes: [box(-1.5, -1.2, 1.5, 2.6), box(-4.4, 2.4, 4.4, 9.1)], tex: PLAZA }, { shapes: [box(-4.4, 9, 4.4, 16.6)], y: ramp(9, 16.4, 0, 2.3), tex: LAWN, railc: '#ff7ad9', thick: 2 }, { shapes: [box(-4.4, 16.5, 4.4, 19.4)], y: 2.3, tex: PLAZA, thick: 3 }],
      zones: [{ shapes: [blob(2.6, 5.4, 1.35, .2, 5)], fx: 'sticky', look: '#ff9fd0' }, { shapes: [blob(-2.6, 5.4, 1.35, .2, 4)], fx: 'slick', look: '#ffd633' }],
      movers: [{ r: .5, seg: t => [sin(t * 1.1) * 3.2, 8], id: 'cone', say: 'I am having a meltdown!', make: icecream('#ffb3d1', '#b8f0dd') }, { r: .5, seg: t => [-sin(t * .9) * 2.6, 11], id: 'cone2', say: 'Brain freeze!', make: icecream('#c8a27a', '#fff6e0'), y0: -.5, y1: 3 }],
      decor(k) { const c = k.add(candy('#ff9fd0')(k), 5.8, -.1, 5.6, F, 1.7); k.who('candy', c, 2.4); const b = k.g(k.at(k.box(1.6, .8, .9, '#ffe45e', .15), 0, .4), k.at(k.box(1.8, .12, 1.1, '#ffffff', .05), 0, 0)); k.face(b, { y: .5, z: .46, s: .17, gap: .5, mouth: 'smile', my: -.25 }); k.add(b, -5.8, -.1, 5.6, F, 1.2); k.who('butter', b, 1.6); sign(k, 'BUTTER: FAST', -5.8, 2.2, 7.2, '#ffd23f', '#2d2350', .5); sign(k, 'CANDY: STICKY', 5.9, 3.6, 7.4, '#ff3f9f', '#fff', .5); }
    },
    {
      name: 'The Human Cannonballers', par: 3, joke: 'Our insurance company has asked us to stop.', tip: 'Turn the ramp and set how steep it is, then putt into it. Harder putts fly farther!', tee: [0, 0], cup: [-5, 21.4], gravity: 11, seed: 7,
      knobs: [{ id: 'turn', label: 'Turn', min: -40, max: 40, step: 2, init: 0, unit: '°' }, { id: 'steep', label: 'Steep', min: 20, max: 65, step: 3, init: 35, unit: '°' }],
      layers: [{ shapes: [box(-1.4, -1.2, 1.4, 5.4)], tex: PLAZA, railc: RED, gaps: [box(-1.2, 5.2, 1.2, 5.6)] }, { shapes: [circle(0, 0, 1.9, 32)], move: t => [sin(t * .7) * 2.6, 0, 13.4], tramp: 8.4, rail: false, tex: ['dots', '#4dabf7', '#ffffff'], side: '#2563c9', thick: .4 }, { shapes: [circle(5.6, 16.6, 3.2)], tex: ['plain', '#ffd1e6', '#ffc2de'], railc: '#ff7ad9' }, { shapes: path([[5.4, 18], [3, 22.4], [-1.6, 22.8], [-4, 21.4]], 1.6), tex: ['planks', '#d9a266', '#a8713c'], railc: '#ffd23f' }, { shapes: [circle(-5, 20.6, 3.4)], tex: LAWN }],
      rides: [{ id: 'launch', path: (t, k) => { const a = -(k.turn || 0) * PI / 180, s = (k.steep || 35) * PI / 180; return [[0, .3, 4.6], [0, .35, 5.4], [sin(a) * cos(s) * 1.6, .35 + sin(s) * 1.6, 5.4 + cos(a) * cos(s) * 1.6]]; }, r: 1.1, speed: 11, out: (k, v) => { const a = -k.turn * PI / 180, s = k.steep * PI / 180, p = max(6, min(15, 4.5 + v * .85)); return [sin(a) * cos(s) * p, cos(a) * cos(s) * p, sin(s) * p]; }, say: 'WHEEEEEE!', snd: 'boom' }],
      decor(k) {
        const base = k.g(), arm = k.g(k.at(k.box(2.1, .16, 2.4, '#ffd23f', .06), 0, .02, 1.05)); for (let i = 0; i < 3; i++) arm.add(k.at(k.box(1.5, .05, .22, RED, .02), 0, .12, .45 + i * .65)); for (const s of [-1, 1]) arm.add(k.at(k.box(.14, .4, 2.4, RED, .05), s * 1.05, .15, 1.05)); base.add(arm); k.add(base, 0, .02, 5.3); k.live(base, () => { base.rotation.y += (-k.knob('turn') * PI / 180 - base.rotation.y) * .25; }); k.live(arm, () => { arm.rotation.x += (-k.knob('steep') * PI / 180 - arm.rotation.x) * .25; }); k.who('launch', base, 2.4);
        for (let i = 0; i < 90; i++) k.add(k.ball(.42, ['#ff5d8f', '#ffd23f', '#4dabf7', '#51cf66', '#b07bea'][i % 5]), sin(i * 12.9) * 4.4 + (i % 3 - 1) * 1.6, -.75, 8 + (i * .137 % 1) * 9);
        const seal = k.g(k.at(k.cap(.6, .9, '#5b6a8f'), 0, .9), k.at(k.ball(.5, '#5b6a8f'), 0, 1.9, .1)); k.face(seal, { y: 2, z: .46, s: .17, gap: .4, my: -.3 }); k.add(seal, -7, -.9, 9, F - .4, 1.3); const bl = k.ball(.45, '#ffd23f'); k.add(bl, -7, 3, 9); k.live(bl, t => { bl.position.y = 2.7 + Math.abs(sin(t * 3)) * 1.4; bl.rotation.z = t * 3; }); sign(k, 'DO NOT LICK THE TRAMPOLINE', 4.8, 1.9, 7, '#5b3be0', '#fff', .5);
      }
    },
    {
      name: 'Bubble Trouble Archery', par: 3, joke: 'Sir Quacks-a-Lot has one arrow and no aim. Help him.', tip: 'Float in a bubble, steer it with the fan, then tap to shoot it down over the hole!', tee: [0, 0], cup: [4.4, 21.4], bubbleTime: 7, seed: 9,
      knobs: [{ id: 'fan', label: 'Fan', min: -5, max: 5, step: 1, init: 0, unit: '' }],
      layers: [{ shapes: [box(-1.8, -1.2, 1.8, 6.6)], tex: PLAZA }, { shapes: [circle(0, 12, 2)], tex: ['dots', '#bfeaff', '#ffffff'], railc: '#5ec7f2' }, { shapes: [circle(-4.6, 17, 2.6)], tex: ['plain', '#ffd1e6', '#ffc2de'], railc: '#ff7ad9' }, { shapes: [...path([[-1, 12.6], [-3.4, 15.6]], 1.4), ...path([[-3, 18], [0, 20.4], [2.6, 21]], 1.4)], tex: ['planks', '#d9a266', '#a8713c'], railc: '#ffd23f' }, { shapes: [circle(4.4, 20.8, 3)], tex: LAWN }],
      pickups: [{ x: 0, z: 5.2, r: 1.5, fx: 'bubble', id: 'wand', say: 'Blub blub! Tap to shoot me down!' }],
      zones: [{ shapes: [box(-14, 6.4, 14, 30)], wind: (t, k) => [-k.fan * .42, 0] }, { shapes: [blob(-4.6, 17.4, 1, .2, 4)], fx: 'sticky', look: '#ff9fd0' }],
      movers: [{ r: .7, spike: true, ghost: true, seg: t => [sin(t * .8) * 4 + 1, 14.4], y: 1.5, id: 'cactus', say: 'Free hugs!', make: k => { const g = k.g(k.at(k.cap(.36, .8, '#4fae4a'), 0, .4), k.at(k.ball(.55, '#ff5d8f', 1, 1.2, 1), 0, 2.4), k.at(k.cyl(.02, .02, .8, '#fff'), 0, 1.5)); for (const s of [-1, 1]) g.add(k.at(k.cap(.16, .3, '#4fae4a'), s * .5, .5)); for (let i = 0; i < 12; i++) { const c = k.cone(.05, .2, '#fff6e0', 5); c.position.set(cos(i * 2.4) * .38, .05 + i * .07, sin(i * 2.4) * .38); c.rotation.z = -cos(i * 2.4) * 1.5; c.rotation.x = sin(i * 2.4) * 1.5; g.add(c); } k.face(g, { y: .65, z: .34, s: .13, gap: .32, my: -.23 }); return g; } }],
      decor(k) {
        const w = k.g(k.torus(1.25, .14, '#ff5d8f'), k.at(k.ball(1.15, { c: '#c9f4ff', op: .3 }, 1, 1, .1), 0, 0), k.at(k.cyl(.12, .12, 1, '#ff5d8f'), 0, -1.6)); k.add(w, 0, 1.4, 5.3); k.who('wand', w, 1.8);
        const f = k.g(k.at(k.cyl(.5, .7, .4, '#4dabf7'), 0, .2), k.at(k.cyl(.1, .1, 1.6, '#4dabf7'), 0, 1)), hd = k.g(k.torus(.9, .09, '#ffffff')), bl = k.g(); for (let i = 0; i < 4; i++) { const p = k.ball(.42, '#ffd23f', .5, 1, .12); p.position.set(sin(i * PI / 2) * .42, cos(i * PI / 2) * .42, 0); p.rotation.z = -i * PI / 2; bl.add(p); } hd.add(bl); f.add(k.at(hd, 0, 2.3)); k.add(f, -7, -.9, 10, 0, 1.4); let sp = 0; k.live(bl, (t, o, dt) => { sp += k.knob('fan') * dt * 4; bl.rotation.z = sp; }); k.live(hd, () => { hd.rotation.y = PI / 2; });
        for (let i = 0; i < 14; i++) { const p = k.ball(.09, { c: '#ffffff', op: .85 }, 3, .5, .5); k.add(p); k.live(p, t => { const v = -k.knob('fan'); p.visible = Math.abs(v) > .1; p.position.set(mod(t * v * .9 + i * 1.7, 14) - 7, 1 + (i % 4) * .6, 8 + (i * 2.3) % 13); }); }
        const d = k.g(k.at(k.ball(.62, '#ffd23f', 1, .75, 1.1), 0, .45), k.at(k.ball(.44, '#ffd23f'), 0, 1.15, .25), k.at(k.ball(.2, '#ff8c2e', 1.3, .5, 1), 0, 1.08, .68), k.at(k.cone(.42, .7, '#3aa655', 10), 0, 1.7, .2)); k.face(d, { y: 1.28, z: .58, s: .12, gap: .32, mouth: 'none' }); const bow = k.torus(.6, .06, '#8b5a33', PI); bow.rotation.set(0, PI / 2, -PI / 2); d.add(k.at(bow, .6, .8, .5)); k.add(d, 3.6, -.3, 3.6, F - .5, 1.3); k.who('archer', d, 2.3);
      }
    },
    {
      name: 'Ferris Squeal', par: 4, joke: 'The view is great. The brakes are not.', tip: 'Roll into a gondola, then tap to jump out. The top basket slides straight to the hole.', tee: [0, 0], cup: [0, 24.4], seed: 11,
      layers: [{ shapes: [box(-1.7, -1.2, 1.7, 5.4), box(-6.4, 5.2, 6.4, 17.4)], tex: PLAZA, railc: RED }, { shapes: [...path([[0, 17], [1.6, 19], [0, 21.4]], 2), circle(0, 23.4, 3.1)], tex: LAWN }],
      zones: [{ shapes: [blob(-3.6, 13.6, 1.4, .2, 5)], fx: 'sticky', look: '#8a5a34' }, { shapes: [blob(3.6, 13.8, 1.3, .2, 4)], fx: 'slick', look: '#ffd633' }],
      bars: [{ a: [-6.3, 15.4], b: [1.4, 15.4], r: .2, look: '#51cf66' }, { a: [6.3, 12], b: [-1.8, 12], r: .2, look: '#51cf66' }],
      movers: [{ r: .55, seg: t => [sin(t * 1.2) * 3.4, 13.6], id: 'pop', say: 'Pop goes your score!', make: popcorn }],
      rides: [
        { id: 'wheel', at: t => { const a = bottom(t); if (a === null) return null; const p = gp(a); return [p[0], .3, p[2]]; }, path: t => { const a = bottom(t) ?? -PI / 2; return Array.from({ length: 25 }, (_, i) => gp(a + i / 24 * TAU)); }, y: .3, r: .95, speed: WH.w * WH.r, out: [0, -2.5], bail: [0, 2.6, 1.6], act: 'Jump!', cool: .25, say: 'All aboard! Tap to jump!', snd: 'toot' },
        { id: 'vip', path: [[0, 9.6, 10.2], [0, 9.2, 11.4], [4, 7.6, 14], [2, 5.8, 18], [-3.6, 4.2, 20], [-3.4, 2, 23.4], [-1.8, .9, 24.2]], r: 1.25, speed: 12, out: [1, .1], say: 'VIP slide! Fancy!', snd: 'whoosh', tube: ['#ffd23f', .5] },
        { id: 'mid', path: [[4.7, 5.6, 10.2], [5, 5, 11.4], [6.6, 3.4, 14], [4, 2, 18.4], [1.2, .9, 21.4]], r: 1.15, speed: 10, out: [-.4, 1], say: 'Economy slide!', snd: 'whoosh', tube: ['#4dabf7', .45] },
        { id: 'oops', path: [[-4.7, 5.6, 10.2], [-5.6, 5, 11], [-7.4, 4.4, 8], [-4.6, 3, 2.6], [-.8, .9, 1]], r: 1.15, speed: 10, out: [.3, -.5], fx: 'sticky', say: 'Mud slide! Back to the start, stinky!', snd: 'slurp', tube: ['#8a5a34', .45] }],
      keep: [[0, 9, 8]],
      decor(k) {
        const W = k.g(); for (const z of [-.55, .55]) { W.add(k.at(k.torus(WH.r, .12, z < 0 ? '#ff4d8f' : '#ffd23f'), 0, 0, z)); for (let i = 0; i < 6; i++) { const s = k.cyl(.06, .06, WH.r, '#ffffff', 8); const a = i * TAU / 6; s.position.set(cos(a) * WH.r / 2, sin(a) * WH.r / 2, z); s.rotation.z = a - PI / 2; W.add(s); } } for (let i = 0; i < 18; i++) W.add(k.at(k.ball(.13, { c: ['#ffd23f', '#5ee7ff', '#ff7ad9'][i % 3], glow: .9 }), cos(i * TAU / 18) * WH.r, sin(i * TAU / 18) * WH.r, -.68)); k.add(W, 0, WH.y, WH.z); k.live(W, t => { W.rotation.z = -PI / 2 + t * WH.w; });
        for (let i = 0; i < 6; i++) { const c = ['#ff5d5d', '#ffd23f', '#51cf66', '#4dabf7', '#b07bea', '#ff8a3c'][i], q = k.g(k.at(k.box(1.5, .14, 1, c, .05), 0, -.32), k.at(k.box(.12, .5, 1, c, .04), .72, -.1), k.at(k.box(.12, .5, 1, c, .04), -.72, -.1), k.at(k.cone(.95, .45, c, 12), 0, 1.15), k.at(k.cyl(.04, .04, 1.4, '#fff', 6), 0, .45)); k.add(q); k.fade(q, .01, 0); k.live(q, t => { q.position.set(...gp(gond(t, i))); }); }
        for (const s of [-1, 1]) for (const z of [-1, 1]) { const l = k.cyl(.12, .16, 7.2, '#ffffff', 10); l.position.set(s * 2.4, 2.4, WH.z + z); l.rotation.z = s * .72; k.add(l); }
        for (const [id, x, y, c] of [['vip', 0, 9.6, '#ffd23f'], ['mid', 4.7, 5.6, '#4dabf7'], ['oops', -4.7, 5.6, '#8a5a34']]) { const b = k.g(k.rot(k.torus(1.1, .16, c), PI / 2, 0, 0), k.at(k.cyl(1.05, .6, .7, { c, op: .5 }), 0, -.38)); k.add(b, x, y - .3, 10.6); k.who(id, b, 1.4); k.add(k.text({ vip: 'VIP', mid: 'OK', oops: 'MUD' }[id], .7, id === 'vip' ? '#2d2350' : '#fff', { bg: c }), x, y - .4, 9.36, F); }
      }
    }
  ]
};

