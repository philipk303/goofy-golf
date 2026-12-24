import { box, circle, ellipse, blob, path, TAU } from '../sim/shapes.js';
import { F, sm, ramp, scatter } from './common.js';
const { sin, cos, PI } = Math;

const ghost = (c = '#ffffff', extra) => k => { const g = k.g(k.at(k.lathe([[.62, 0], [.6, .5], [.55, .95], [.38, 1.35], [0, 1.52]], c, 22), 0, .1)); for (let i = 0; i < 7; i++) g.add(k.at(k.ball(.18, c), cos(i / 7 * TAU) * .5, .12, sin(i / 7 * TAU) * .5)); for (const s of [-1, 1]) g.add(k.at(k.ball(.16, c, .8, .8, 1.5), s * .6, .75, .18)); k.face(g, { y: 1.05, z: .46, s: .16, gap: .4, mouth: 'o', my: -.3 }); if (extra) extra(k, g); return g; };
const monster = (c = '#7ddc8a', horns = '#ffd23f') => k => { const g = k.g(k.at(k.ball(.8, c, 1, 1.1, .9), 0, .85)); for (const s of [-1, 1]) { const h = k.cone(.16, .5, horns, 10); h.position.set(s * .42, 1.75, 0); h.rotation.z = -s * .35; g.add(h, k.at(k.ball(.26, c), s * .35, .12, .25), k.at(k.ball(.2, c, 1, 1.5, 1), s * .85, .8, .1)); } for (let i = 0; i < 5; i++) g.add(k.at(k.ball(.1, '#ffffff', 1, 1, .4), sin(i * 2.4) * .45, .45 + i * .06, .72)); k.face(g, { y: 1.15, z: .72, s: .25, gap: .6, mouth: 'grin', my: -.42 }); return g; };
const cyclops = k => { const g = k.g(k.at(k.ball(.7, '#b07bea', 1, 1.2, .95), 0, .85)); const e = k.g(); g.add(k.at(e, 0, 1.15, 0)); k.face(e, { y: 0, z: .6, s: .33, gap: 0, my: -.52, cheeks: false }); for (const s of [-1, 1]) g.add(k.at(k.ball(.22, '#b07bea'), s * .3, .1, .25)); g.add(k.at(k.cone(.14, .4, '#ff8fab', 8), 0, 1.85)); return g; };
const pillow = c => k => { const g = k.g(k.at(k.ball(1.1, c, 1.3, .42, .95), 0, .35)); return g; };
const block = (ch, c) => k => { const g = k.g(k.box(1, 1, 1, c, .12)); g.position.y = .5; const t = k.text(ch, .8, '#fff'); g.add(k.at(t, 0, 0, .52)); return k.g(g); };
const crayon = c => k => { const g = k.g(k.rot(k.cyl(.22, .22, 2.4, c), 0, 0, PI / 2), k.at(k.rot(k.cone(.22, .5, c), 0, 0, -PI / 2), 1.45, 0)); return k.g(k.at(g, 0, .22)); };
const teddy = k => { const g = k.g(k.at(k.ball(.75, '#c98d55', 1, 1.05, .9), 0, .75), k.at(k.ball(.6, '#c98d55'), 0, 1.75, .05), k.at(k.ball(.26, '#f2cf9c', 1.1, .8, .7), 0, 1.62, .55), k.at(k.ball(.09, '#3b2417', 1.3, 1, 1), 0, 1.72, .75), k.at(k.ball(.45, '#f2cf9c', 1, 1.1, .5), 0, .75, .5)); for (const s of [-1, 1]) g.add(k.at(k.ball(.22, '#c98d55', 1, 1, .6), s * .45, 2.2), k.at(k.ball(.25, '#c98d55', 1, 1.5, 1), s * .78, .95, .1), k.at(k.ball(.3, '#c98d55', 1, 1, 1.3), s * .45, .22, .5)); k.face(g, { y: 1.9, z: .5, s: .13, gap: .4, mouth: 'none' }); return g; };
const sock = c => k => { const g = k.g(k.at(k.cap(.28, .6, c), 0, .75), k.at(k.rot(k.cap(.28, .4, c), PI / 2, 0, 0), 0, .28, .25), k.at(k.cyl(.31, .31, .2, '#fff'), 0, 1.15)); k.face(g, { y: .85, z: .24, s: .12, gap: .28, my: -.2 }); return g; };
const RUG = ['stars', '#4c4fb8', '#7d80e8'], QUILT = ['checks', '#ff9ac1', '#ffc2da'], FLOOR = ['planks', '#c98d5c', '#9a6238'];

export default {
  id: 'monster', name: 'Monster Pajama Party', tag: 'Nobody sleeps until somebody sinks it', color: '#5b4bd6', color2: '#7ddc8a', icon: 'ghost',
  sky: ['#241a57', '#8d5cc4'], sun: '#ffe9c4', hemi: ['#d9c8ff', '#7a4f9e'], music: { root: 53, scale: [0, 2, 3, 7, 8], bpm: 92, wave: 'triangle' },
  rail: '#ffd98a', side: '#7a55c7', groundY: -1, dark: true,
  env(k, lv) {
    k.floor(['planks', '#6a4a8c', '#4d3370'], lv, -1, 1.2); k.stars(90);
    scatter(k, lv, [{ make: block('A', '#ff6b6b'), r: .9 }, { make: pillow('#8be0d4'), r: 1.6, turn: 1 }, { make: monster(), r: 1.1 }, { make: crayon('#ff9f43'), r: 1.6, turn: 1 }, { make: ghost(), r: .9 }, { make: block('Z', '#4dabf7'), r: .9 }, { make: teddy, r: 1.1 }, { make: crayon('#51cf66'), r: 1.6, turn: 1 }, { make: cyclops, r: 1 }, { make: pillow('#ffb3c7'), r: 1.6, turn: 1 }, { make: sock('#ff6b9d'), r: .8 }], 18, { seed: 17 + (lv.def.seed || 0), y: -1, spread: 11 });
    const lamp = k.g(k.at(k.cyl(.9, 1.1, .4, '#ffd23f'), 0, .2), k.at(k.cyl(.12, .12, 3, '#ffd23f'), 0, 1.8), k.at(k.cyl(.9, 1.7, 1.7, { c: '#fff1c2', glow: .5, glowc: '#ffdf8a' }), 0, 3.8)); scatter(k, lv, [{ make: () => lamp, r: 2 }], 1, { seed: 77 + (lv.def.seed || 0), y: -1, margin: 2 });
  },
  holes: [
    {
      name: 'Snore Wars', par: 3, joke: 'Do not wake Gerald. Gerald is a biter.', tip: 'Putt when Gerald breathes out, or roll through the jam so his snores cannot push you around.', tee: [0, 0], cup: [0, 17.8], seed: 1,
      layers: [{ shapes: [...path([[0, -1.2], [0, 4], [1.9, 8], [-.4, 12], [0, 16]], 3), circle(0, 17.4, 3)], tex: RUG }],
      zones: [{ shapes: [box(-4, 2.5, 5, 15)], force: t => [0, 4.2 * sin(t * 1.25)] }, { shapes: [blob(.8, 2.9, .6, .2, 5)], fx: 'sticky', look: '#c2417a' }],
      posts: [{ x: 1.9, z: 8.4, r: .42, id: 'sock', say: 'Shhhh! He just got to sleep!', make: sock('#ffd23f') }],
      keep: [[0, 24, 5]],
      decor(k) {
        const g = k.g(k.at(k.ball(2.6, '#7ddc8a', 1.1, 1, 1), 0, 1.6), k.at(k.ball(2, '#a5efae', 1, .85, .6), 0, 1.3, 1.35)); for (const s of [-1, 1]) { const h = k.cone(.4, 1.3, '#ffd23f'); h.position.set(s * 1.4, 4.1, 0); h.rotation.z = -s * .4; g.add(h); } k.face(g, { y: 2.7, z: 2.3, s: .5, gap: 1.6, mouth: 'none', sleep: true }); const m = k.ball(.6, '#4a2338', 1, 1, .4); g.add(k.at(m, 0, 1.75, 2.45)); g.add(k.at(k.box(.24, .3, .16, '#fff', .04), .3, 2.2, 2.6), k.at(k.box(.24, .3, .16, '#fff', .04), -.3, 2.2, 2.6));
        g.add(k.at(k.rot(k.cone(1.2, 2.4, '#5b7bff'), 0, 0, -.4), .6, 5, 0), k.at(k.ball(.4, '#fff'), 1.15, 6.2));
        k.add(g, 0, -1, 23, F); k.who('gerald', g, 5.5); k.live(g, t => { const b = cos(t * 1.25); g.scale.set(1 - b * .05, 1 - b * .07, 1 - b * .05); }); k.live(m, t => { const o = sin(t * 1.25); m.scale.set(.6 * (.75 + .3 * -o), .6 * (.75 - .45 * o), .24); });
        for (let i = 0; i < 16; i++) { const p = k.ball(.09, { c: '#ffffff', op: .8 }, 1, .4, 2.6); k.add(p); let z = 3 + i * .8; k.live(p, (t, o, dt) => { const v = sin(t * 1.25) * 6; z += v * dt; if (z > 20) z = 3; if (z < 3) z = 20; p.position.set(sin(i * 3) * 2 + sin(z * .5) * .8, .7 + (i % 4) * .4, z); p.visible = Math.abs(v) > 1.6; }); }
        for (let i = 0; i < 3; i++) { const z = k.text('Z', 1, '#fff', { stroke: '#5b4bd6' }); k.add(z); k.live(z, t => { const u = (t * .25 + i / 3) % 1; z.position.set(-2 - u * 2, 4 + u * 3, 21); z.rotation.y = F; z.scale.setScalar(.4 + u); }); }
      }
    },
    {
      name: 'Piano Fright-mare', par: 3, joke: 'Play it by ear. Putt it by ball.', tee: [0, 0], cup: [0, 19.6], seed: 2,
      layers: [
        ...Array.from({ length: 12 }, (_, i) => ({ shapes: [box(-2.8, 3 + i * 1.1, 2.8, 4.1 + i * 1.1)], y: .95 - .1 * i, tex: ['plain', '#fffdf5', '#f3efe2'], railc: '#2b2140', side: '#d9d2c0', thick: 2 })),
        { shapes: [box(-1.5, -1.2, 1.5, 3.05)], y: .95, thick: 2, tex: RUG }, { shapes: [circle(0, 18.8, 2.9)], y: -.2, tex: RUG },
      ],
      bars: [1, 2, 4, 5, 6, 8, 9, 11].map((n, i) => ({ a: i % 2 ? [-2.7, 3 + n * 1.1] : [2.7, 3 + n * 1.1], b: i % 2 ? [.35, 3 + n * 1.1] : [-.35, 3 + n * 1.1], r: .25, y: .95 - .1 * n, h: .8, look: '#2b2140' })).filter((_, i) => i !== 1 && i !== 4 && i !== 6),
      triggers: Array.from({ length: 12 }, (_, i) => ({ shapes: [box(-2.8, 3.1 + i * 1.1, 2.8, 4 + i * 1.1)], id: 'key' + i, note: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][i], multi: true })),
      decor(k) {
        for (let i = 0; i < 12; i++) { const L = k.layers[i].group; let v = 0; k.on('key' + i, () => { v = 1; }); k.live(L, (t, o, dt) => { v = Math.max(0, v - dt * 3); L.position.y = -.09 * v; }); }
        const p = ghost('#ffffff', (k, g) => { g.add(k.at(k.cyl(.3, .3, .5, '#2b2140'), 0, 1.85), k.at(k.cyl(.52, .52, .07, '#2b2140'), 0, 1.62), k.at(k.ball(.12, '#ff4d6d', 1.6, .8, .6), 0, .48, .58)); })(k); k.add(p, -5, -.4, 10, PI / 2, 1.7); k.bob(p, .25, 3); k.who('piano', p, 2.2);
        const m = k.g(k.at(k.cone(1.2, 3.2, '#b9773d', 4), 0, 1.6)); const arm = k.g(k.at(k.cyl(.05, .05, 2.6, '#fff'), 0, 1.3), k.at(k.box(.4, .3, .1, '#ff4d6d', .04), 0, 1.9)); m.add(k.at(arm, 0, .5, .8)); k.live(arm, t => { arm.rotation.z = sin(t * 3.2) * .6; }); k.add(m, 5, -1, 13, F);
        for (let i = 0; i < 4; i++) { const n = k.text(['♪', '♫', '♩', '♬'][i], .9, ['#7ddc8a', '#ffd23f', '#ff9ac1', '#8be0ff'][i]); k.add(n); k.live(n, t => { const u = (t * .22 + i / 4) % 1; n.position.set(-4.6 + sin(i * 2 + u * 4), 2.4 + u * 3, 10 + cos(i * 2)); n.rotation.y = F; n.scale.setScalar(sin(u * PI) + .01); }); }
      }
    },
    {
      name: 'The Sock Snatcher', par: 3, joke: 'So THAT is where they all go.', tee: [0, 0], cup: [-1.4, 21.4], seed: 3,
      layers: [
        { shapes: [box(-1.5, -1.2, 1.5, 3), box(-3.8, 2.8, 3.8, 10.4)], tex: ['checks', '#bfe8ff', '#e3f6ff'], railc: '#ffffff', side: '#8fb7d9' },
        { shapes: [blob(0, 20, 4.4, .12, 4)], tex: QUILT, railc: '#fff' },
      ],
      rides: [
        { id: 'green', when: t => t % 5.4 < 1.8, path: [[0, .5, 10], ...Array.from({ length: 15 }, (_, i) => [cos(i * .9 + PI / 2) * -.8, 1.6 + sin(i * .9 - PI / 2) * .8, 11]), [0, 4.6, 12.6], [-1, 5.4, 16], [-1.6, 1.2, 19.4]], say: 'Fluff and fold!', out: [0, 1.5] },
        { id: 'yellow', when: t => t % 5.4 >= 1.8 && t % 5.4 < 3.6, path: [[0, .5, 10], ...Array.from({ length: 15 }, (_, i) => [cos(i * .9 + PI / 2) * -.8, 1.6 + sin(i * .9 - PI / 2) * .8, 11]), [0, 4.6, 12.6], [2.4, 5.2, 15.4], [2.6, 1, 17.6]], say: 'Permanent press-ure!', out: [.8, .4] },
        { id: 'red', when: t => t % 5.4 >= 3.6, path: [[0, .5, 10], ...Array.from({ length: 10 }, (_, i) => [cos(i * .9 + PI / 2) * -.8, 1.6 + sin(i * .9 - PI / 2) * .8, 11]), [0, 2.6, 9], [0, 2.4, 6], [0, .8, 3.4]], say: 'BLEH! Not a sock!', out: [0, -2] },
      ].map(r => ({ ...r, r: .85, y: .3, speed: 9, snd: 'wash', snd2: 'pop' })),
      movers: [{ r: .5, seg: t => [sin(t * 1.4) * 2.6, 6.4], id: 'thief', say: 'My preciousss... argyle!', make: k => { const g = monster('#ff9f5a', '#8be0ff')(k); g.scale.setScalar(.75); g.add(k.at(sock('#5ec7f2')(k), 1.1, .6, .2, .4, .8)); return k.g(g); } }],
      posts: [{ x: -2.4, z: 8.6, r: .5, id: 'b1', say: 'I am a basket case.', make: k => { const g = k.g(k.at(k.cyl(.58, .46, .9, '#ffd98a'), 0, .45), k.at(k.ball(.3, '#ff6b9d'), .1, .95), k.at(k.ball(.26, '#5ec7f2'), -.2, .95, .1)); k.face(g, { y: .55, z: .52, s: .14, gap: .36, my: -.24 }); return g; } }, { x: 2, z: 20.6, r: .42, id: 's2', say: 'Have you seen my sole mate?', make: sock('#7ddc8a') }],
      keep: [[0, 12, 3]],
      decor(k) {
        const w = k.g(k.at(k.box(4.4, 4.4, 1.7, '#f4f7ff', .3), 0, 2.2, -.5)); w.add(k.at(k.torus(1.25, .2, { c: '#c4cee0', metal: .4, rough: .3 }), 0, 1.6, .42), k.at(k.rot(k.cyl(1.22, 1.22, .06, '#3b5b8c'), PI / 2, 0, 0), 0, 1.6, .36)); k.face(w, { y: 3.55, z: .42, s: .28, gap: 1.2, mouth: 'none' }); const suds = k.g(); for (let i = 0; i < 5; i++) suds.add(k.at(k.ball(.24, ['#ff6b9d', '#ffd23f', '#7ddc8a', '#ffffff', '#b07bea'][i]), cos(i * 1.257) * .75, sin(i * 1.257) * .75, 0)); w.add(k.at(suds, 0, 1.6, .45)); k.live(suds, t => { suds.rotation.z = t * (k.ride('green') + k.ride('yellow') + k.ride('red') > 0 ? 9 : 1.5); });
        k.add(w, 0, -.05, 11.6, F); for (const id of ['green', 'yellow', 'red']) k.who(id, w, 5.6); k.live(w, t => { const on = k.ride('green') + k.ride('yellow') + k.ride('red') > 0; w.rotation.z = on ? sin(t * 50) * .025 : 0; });
        [['#51e07a', 0], ['#ffd23f', 1.8], ['#ff4d5e', 3.6]].forEach(([c, a], i) => { const on = k.ball(.24, { c, glow: 1.2 }), off = k.ball(.2, '#59607a'); k.add(on, 1.2 - i * 1.2, 4.75, 11.2); k.add(off, 1.2 - i * 1.2, 4.75, 11.2); k.live(on, t => { const q = t % 5.4; on.visible = q >= a && q < a + 1.8; }); });
        k.add(k.tube([[-7, 3.4, 15], [0, 2.9, 25.5], [7, 3.6, 25]], .04, '#ffffff')); ['#ff6b9d', '#ffd23f', '#7ddc8a'].forEach((c, i) => k.add(sock(c)(k), -2.5 + i * 2.4, 1.6, 25.2, F));
      }
    },
    {
      name: 'Boo-ling Night', par: 3, joke: 'These pins are dead serious.', tee: [0, 0], cup: [0, 18], seed: 4,
      layers: [
        { shapes: [box(-1.9, -1.2, 1.9, 15.4)], surf: 'ice', tex: FLOOR, side: '#7a4a28', rail: true, gaps: [box(-2.1, 1.5, 2.1, 15)] },
        { shapes: [box(1.88, 1.4, 2.9, 15), box(-2.9, 1.4, -1.88, 15)], y: ramp(1.4, 15, -.5, -.95), tex: ['plain', '#3a2f63', '#3a2f63'], railc: '#ff6b9d', gaps: [box(1.7, 1.6, 1.95, 14.8), box(-1.95, 1.6, -1.7, 14.8)] },
        { shapes: [circle(0, 17.6, 3)], surf: 'carpet', tex: RUG },
      ],
      posts: [[0, 10.4], [-.55, 11.4], [.55, 11.4], [-1.1, 12.4], [0, 12.4], [1.1, 12.4]].map(([x, z], i) => ({ x, z, r: .28, knock: true, id: 'pin' + i, make: k => k.g(k.at(ghost('#ffffff', (k, g) => g.add(k.at(k.rot(k.torus(.5, .07, '#ff4d6d'), PI / 2, 0, 0), 0, .62)))(k), 0, 0, 0, 0, .55)) })),
      movers: [{ r: .45, seg: t => [sin(t * 1.5) * 1.5, 6.4], id: 'mummy', say: 'Un-wrap that shot!', make: k => { const g = k.g(k.at(k.cap(.42, .7, '#f3ead2'), 0, .78)); for (let i = 0; i < 5; i++) { const b = k.rot(k.torus(.43, .035, '#d6c8a4'), PI / 2 + (i % 2 ? .18 : -.15), 0, 0); g.add(k.at(b, 0, .4 + i * .19)); } k.face(g, { y: 1.05, z: .38, s: .15, gap: .34, my: -.27 }); return g; } }],
      rides: [2.4, -2.4].map((x, i) => ({ id: 'gutter', path: [[x, -.7, 14.3], [x * 1.4, -.6, 15], [x * 2.2, .6, 12], [x * 2.2, 1.4, 5], [x * 1.4, 1.8, .4], [0, .8, .6]], y: -.7, r: .62, speed: 15, out: [0, .4], say: 'Gutter ball! Gutter gremlin says hi!', snd: 'slurp', tube: ['#ff9ac1', .4] })),

      decor(k) {
        const s = k.text('BOO-L O RAMA', 1.1, '#fff', { stroke: '#ff3f8e' }); k.add(s, 0, 4.4, 21, F); k.live(s, t => { s.scale.setScalar(1 + Math.max(0, sin(t * 4)) * .05); });
        for (const q of [-1, 1]) k.add(k.at(k.cyl(.12, .12, 5.4, '#ff9ac1'), q * 3.4, 1.7, 21.1));
        const v = k.g(k.at(k.ball(.7, '#cdb9f2', 1, 1.05, .9), 0, 1.6), k.at(k.cap(.55, .6, '#3a2f63'), 0, .6), k.at(k.rot(k.cone(1, 1.2, '#ff4d6d', 16), 0, 0, 0), 0, .8, -.2)); k.face(v, { y: 1.75, z: .6, s: .2, gap: .5, mouth: 'grin', my: -.4 }); k.add(v, 5, -.8, 17, F + .5, 1.3); k.who('strike', v, 2.8); k.who('gutter', v, 2.8); k.bob(v, .1, 4);
      }
    },
    {
      name: 'Frankenkitty', par: 2, joke: 'Its paws-itively alive!', tee: [0, 0], cup: [0, 12.6], seed: 5,
      layers: [{ shapes: [box(-1.4, -1.2, 1.4, 7), ellipse(0, 12, 5.9, 5.3, 60), [[-5.6, 13.5], [-1.6, 16.6], [-5, 20.4]], [[5.6, 13.5], [5, 20.4], [1.6, 16.6]]], tex: ['noise', '#8fdc8a', '#79c974'], railc: '#5b4bd6', side: '#4f9c4c' }],
      posts: [[-2.4, 14.4], [2.4, 14.4]].map(([x, z], i) => ({ x, z, r: .9, kick: 2.6, bounce: 1, id: 'eye' + i, say: ['My eye!', 'Meowch!'][i], make: k => { const g = k.g(k.at(k.cyl(.92, .92, .35, '#ffe45e'), 0, .18)); const p = k.ball(.42, '#241a3a', .55, .3, 1.5); g.add(k.at(p, 0, .4)); k.live(p, t => { const b = k.ballPos(), dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz) || 1; p.position.set(-dx / d * .3, .4, -dz / d * .3); p.scale.z = (t % 3.7 < .15) ? .05 : .62; }); return g; } })),
      bars: [[1.4, 11.2, 4.6, 10], [1.5, 12, 4.9, 12], [-1.4, 11.2, -4.6, 10], [-1.5, 12, -4.9, 12]].map(([a, b, c, d]) => ({ a: [a, b], b: [c, d], r: .09, h: .45, look: '#ffffff' })),
      movers: [
        ...[-1, 1].map(s => ({ r: .62, kick: 1.5, seg: t => { const u = Math.max(0, sin(t * 1.3 + (s > 0 ? PI : 0))) ** 3, x = s * (6.4 - u * 4.6); return [x, 8.6, x + s * 3, 8.2]; }, id: 'paw', say: 'Swat!', y: .5, make: k => { const g = k.g(k.at(k.rot(k.cap(.58, 3, '#8fdc8a'), 0, 0, PI / 2), 0, 0)); for (const z of [-.35, 0, .35]) for (const e of [-1, 1]) g.add(k.at(k.ball(.2, '#ffb3c7'), e * 2.05, .25, z)); return g; } })),
        { r: .5, seg: t => [cos(t * .9) * 1.55, 12.5 + sin(t * .9) * 1.55], id: 'yarn', say: 'I am a little wound up.', roll: true, y: .5, make: k => { const g = k.g(k.ball(.48, '#ff6b9d')); for (let i = 0; i < 6; i++) g.add(k.rot(k.torus(.47, .04, '#ff9ac1'), i * .9, i * 1.3, 0)); return g; } }],
      decor(k) {
        k.add(k.slab([[-.75, 13.6], [.75, 13.6], [.62, 13.4], [0, 13.2], [-.62, 13.4]], .02, '#ff8fab', 0), 0, .01, 0);
        for (const s of [-1, 1]) { k.add(k.at(k.rot(k.cyl(.35, .35, .9, '#9aa3b8'), 0, 0, PI / 2), s * 6.5, .2, 12)); k.add(k.at(k.rot(k.cyl(.5, .5, .2, '#c4cbdc'), 0, 0, PI / 2), s * 6.95, .2, 12)); }
        for (let i = 0; i < 5; i++) k.add(k.box(.12, .03, .6, '#3f7a3d', .01), -1.6 + i * .8, .02, 16.2); k.add(k.box(4, .03, .12, '#3f7a3d', .01), 0, .02, 16.2);
        const bolt = k.slab([[0, 0], [.5, .1], [.3, .8], [.8, .8], [-.2, 2.2], [.1, 1.2], [-.4, 1.2]], .15, { c: '#ffe45e', glow: .9 }, .04); for (const s of [-1, 1]) { const b = bolt.clone(); b.rotation.x = -PI / 2; k.add(b, s * 8, 2.6, 14); k.live(b, t => { b.visible = sin(t * 9 + s) > .2; }); }
        const tail = k.tube([[0, 0, 0], [1.6, .8, .6], [1.2, 2.4, .6], [2.6, 3.4, 0]], .42, '#8fdc8a'); k.add(tail, 6.2, -.8, 16); k.live(tail, t => { tail.rotation.y = sin(t * 2) * .3; });
      }
    },
    {
      name: 'The Under-Bed Express', par: 4, joke: 'All aboard! Next stop: naptime.', tee: [0, 0], cup: [0, 32.4], cupY: 9, seed: 6,
      layers: [
        { shapes: [box(-1.4, -1.2, 1.4, 5), circle(0, 6.4, 2.5)], tex: RUG },
        { shapes: [box(-4.4, 17, 4.4, 27.6)], y: (x, z) => { const h = (a, b, r, k) => k * sm(1 - Math.hypot(x - a, z - b) / r); return h(-2, 20, 2.2, .5) + h(2.2, 21.4, 2.2, .55) + h(-1.6, 24, 2, .42); }, tex: QUILT, railc: '#5ec7f2', side: '#d9679a', thick: 1 },
        { shapes: [box(-1.1, 25.4, 1.1, 29.4)], y: ramp(25.6, 29, 0, 1.4), tex: ['stripes', '#8be0d4', '#a8efe5'], railc: '#fff', side: '#5bb8aa', thick: 1.6 },
        { shapes: [blob(0, 31.8, 3.3, .07, 4, .8)], y: 1.4, tex: ['dots', '#ffffff', '#d9e6ff'], railc: '#8fb0ff', side: '#e6eeff', thick: 2 },
      ],
      rides: [
        { id: 'train', path: [[0, .7, 7], [0, .7, 8.6], [2.6, .8, 11], [6.4, 1.8, 12.6], [7.6, 3, 17], [3, 3.6, 16.4], [-3, 3, 13.4], [-6.4, 2, 15.6], [-5.6, 1.6, 20], [-3.4, 1, 22]].slice(0, 8).concat([[-4, 1.7, 17], [-1.4, 1.2, 17.8]]), y: .3, r: .95, wait: .9, speed: 8, out: [1.6, 2.2], say: 'Choo choo! Mind the dust bunnies!', snd: 'toot' },
        { id: 'jack', path: [[3.3, .3, 25.4], [3.3, 2.5, 25.8], [2.8, 6, 27.6], [1.4, 5, 29.6], [.6, 2.2, 30.6]], r: .6, wait: .8, speed: 10, out: [-.3, 1.2], say: 'POP! goes the putter!', snd: 'tick', snd2: 'boing' }],
      keep: [[5, 14, 3], [-5, 16, 3], [0, 12, 3]],
      decor(k) {
        const pts = k.lv.rides[0].curve; const tr = d => { const p = pts.at(d); return [p[0], p[1] - .55, p[2]]; }; const L = pts.len, arr = Array.from({ length: 40 }, (_, i) => tr(i / 39 * L));
        for (const s of [-.28, .28]) k.add(k.tube(arr.map((p, i) => { const q = arr[Math.min(39, i + 1)], o = arr[Math.max(0, i - 1)], dx = q[0] - o[0], dz = q[2] - o[2], l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * s, p[1], p[2] + dx / l * s]; }), .06, '#c4cbdc', { n: 120 }));
        for (let i = 1; i < 39; i += 1) { const p = arr[i], q = arr[i + 1]; k.add(k.box(.95, .08, .2, '#a86432', .02), p[0], p[1] - .06, p[2], Math.atan2(q[0] - p[0], q[2] - p[2])); if (i % 4 === 0 && p[1] > .4) k.add(k.cyl(.12, .16, p[1] + 1, ['#ff6b6b', '#ffd23f', '#4dabf7'][i / 4 % 3]), p[0], (p[1] - 1) / 2, p[2]); }
        const t = k.g(k.at(k.box(.95, .5, 1.5, '#ff4d5e', .1), 0, .4, -.1), k.at(k.rot(k.cyl(.34, .34, .9, '#4dabf7'), PI / 2, 0, 0), 0, .72, .55), k.at(k.cyl(.14, .1, .4, '#ffd23f'), 0, 1.15, .75)); for (const s of [-1, 1]) for (const z of [-.5, .1, .6]) t.add(k.at(k.rot(k.cyl(.2, .2, .1, '#2b2140'), 0, 0, PI / 2), s * .5, .18, z)); k.face(t, { y: .78, z: 1, s: .15, gap: .34, my: -.22 });
        k.add(t, 0, .15, 7.4); k.who('train', t, 2); k.live(t, () => { const u = k.ride('train'); if (u > .001) { const b = k.ballPos(), d = k.rideDir(); t.position.set(b.x, b.y - .62, b.z); t.rotation.y = Math.atan2(d.x, d.z); } else { t.position.set(0, .1, 7.7); t.rotation.y = 0; } });
        const j = k.g(k.at(k.box(1.3, 1, 1.3, '#b07bea', .1), 0, .4)); const hd = k.g(k.at(k.ball(.5, '#ffe0c2'), 0, 0), k.at(k.rot(k.cone(.4, .9, '#ff4d5e'), 0, 0, .3), -.12, .7), k.at(k.ball(.13, '#ff4d5e'), 0, 0, .5)); k.face(hd, { y: .12, z: .44, s: .15, gap: .4, mouth: 'smile', my: -.32 }); const sp = k.g(); for (let i = 0; i < 6; i++) sp.add(k.at(k.rot(k.torus(.26, .05, '#c4cbdc'), PI / 2, 0, 0), 0, i * .13)); j.add(k.at(sp, 0, .9), k.at(hd, 0, 1.3)); let h = .1; k.live(hd, () => { h += ((k.ride('jack') > .001 ? 1 : .1) - h) * .2; hd.position.y = 1.2 + h * 1.4; sp.scale.y = .1 + h * 2; }); k.live(sp); k.add(j, 3.5, -.1, 26.6, F); k.who('jack', j, 3);
        k.add(teddy(k), 2.2, 1.4, 33.4, F + .4, .75); k.add(k.box(9, 5, .6, '#8b5a3c', .4), 0, 1, 36.4); for (const s of [-1, 1]) k.add(k.ball(.6, '#ffd23f'), s * 4.4, 3.8, 36.4);
        for (let i = 0; i < 5; i++) { const e = k.g(); k.face(e, { y: 0, z: 0, s: .3, gap: .8, mouth: 'none', cheeks: false }); k.add(e, -4 + i * 2, -.2, 15.4 + (i % 2) * .4, F); }
      }
    }
  ]
};
