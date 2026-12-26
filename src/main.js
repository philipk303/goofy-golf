// Menus, scorecards, and the glue between game view, rules and network.
import './style.css';
import { COURSES, courseById, parOf } from './courses/index.js';
import { Match, total, LIMIT } from './match.js';
import { Game } from './game.js';
import { Net } from './net.js';
import { SKINS, FX_LOOK, avatar, skinById } from './render/ball.js';
import { sfx, music, unlock, setAudio } from './audio.js';
import { ICON } from './icons.js';

const OFFLINE = !!window.GOOFY_OFFLINE, IMG = window.GOOFY_IMG || (id => `/img/${id}.jpg`);
const $ = q => document.querySelector(q), ui = $('#ui'), hud = $('#hud'), body = document.body;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('goofy.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('goofy.' + k, JSON.stringify(v)); } catch { /* private mode */ } }
};
const pickOne = a => a[Math.random() * a.length | 0];
const sillyName = (taken = []) => { let n; do n = pickOne(['Wobbly', 'Captain', 'Sir', 'Turbo', 'Pickle', 'Noodle', 'Dizzy', 'Mega', 'Sleepy', 'Jelly']) + ' ' + pickOne(['Waffle', 'Bean', 'Goose', 'Putt', 'Nugget', 'Sock', 'Toots', 'Llama', 'Taco', 'Muffin']); while (taken.includes(n)); return n; };
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const me = store.get('me', null) || { name: sillyName(), skin: pickOne(SKINS).id, pid: uid() }; me.pid ||= uid(); store.set('me', me);
const prefs = { sound: true, music: true, style: 'pull', ...store.get('prefs', {}) }; setAudio(prefs);
const INK = { park: '#c81f5d', wizard: '#0f6f5d', snack: '#c8401f', sea: '#087f92', space: '#5b3be0', monster: '#4636b8' };
const EMOTES = ['Nice one!', 'Oh noodles!', 'Boing!', 'So close!', 'Hurry up, turtle!', 'I meant to do that'];

let S = null; // current session: { kind, match, mine, players, course, round, state }
let net = null, room = null, shown = { hole: -1, turnNo: -1, phase: '' };
let view = '', overlay = false, held = null; // screen on show; whether the pause menu covers a game; a shot result waiting for it to close
let lastTurn = null, shots = 0, lastEnd = null;
const multi = () => S?.players.length > 1, cur = () => S?.state?.players.find(p => p.id === S.state.turn);

// ---------- touch or keyboard ----------
// Key labels follow whatever was used last, so a tablet with a keyboard and a laptop with a touch screen both get the right words.
const hasMouse = matchMedia('(hover: hover) and (pointer: fine)'); let desk = hasMouse.matches, byKey = false;
function setDesk(on) { if (on === desk && body.classList.contains('desk') === on) return; desk = on; body.classList.toggle('desk', on); keySheet(); if (S?.state && !hud.hidden && game.mode === 'aim') coach(); }
/** Our own words for the action key: courses are written for touch. */
const words = s => desk ? s.replace(/\btap to\b/g, 'press Space to').replace(/\bTap to\b/g, 'Press Space to') : s;
const caps = s => s.split(' ').map(k => `<kbd>${k}</kbd>`).join('');
const KEYS = [['← →', 'Aim'], ['Shift', 'Hold to aim gently'], ['Space', 'Hold for power, let go to putt'], ['↑ ↓', 'Tilt the view'], ['+ −', 'Zoom, or use the wheel']];
const MORE_KEYS = [['Q E', 'Turn ramps and fans'], ['Z C', 'Make ramps steeper or flatter'], ['1 2 3', 'Pick a balloon'], ['M', 'Map'], ['H', 'Hint'], ['Esc', 'Menu, or cancel a putt']];
const keyRows = list => list.map(([k, t]) => `<div><span class="caps">${caps(k)}</span>${t}</div>`).join('');
function keySheet() {
  const e = $('#keys'), open = prefs.keys ?? shots < 3; e.classList.toggle('open', open);
  e.innerHTML = !desk ? '' : open ? `${keyRows(KEYS)}<button id="kOff">Hide keys</button>` : '<button id="kOn">Show keys</button>';
  e.querySelector('button')?.addEventListener('click', ev => { ev.currentTarget.blur(); prefs.keys = !open; store.set('prefs', prefs); keySheet(); });
}
/** Menu and contraption keys. Returns true if the key was used. */
function onKey(k, e) {
  byKey = true; if (!desk && !['tab', 'shift', 'escape'].includes(k)) setDesk(true);
  if (ui.childElementCount) {
    if (k === 'escape') { back(); return true; }
    if (k.startsWith('arrow')) { steer(k); return true; }
    const onButton = e.target.closest?.('button,a');
    if (k === 'enter' && !onButton) { const b = ui.querySelector('.btn.pink:not(:disabled)'); if (b && !e.repeat) b.click(); return !!b; }
    return !onButton && k !== 'tab';
  }
  if (!S || hud.hidden) return false;
  if (k === 'escape') { if (!$('#emotes').hidden) emotes(false); else $('#bMenu').click(); return true; }
  if (e.repeat && !'qezc'.includes(k)) return false;
  if (k === 'm' || k === 'v') { $('#bOver').click(); return true; }
  if (k === 'h' && !$('#hint').hidden) { $('#hint').click(); return true; }
  const b = k.length === 1 && $(`#knobs [data-key="${CSS.escape(k)}"]`); if (b) { b.click(); return true; }
  return false;
}
/** Arrow keys move between buttons in menus, by position on screen. */
function steer(k) {
  const all = [...ui.querySelectorAll('button:not(:disabled),input')].filter(e => e.offsetParent), a = document.activeElement;
  if (!all.includes(a)) return (first() || all[0])?.focus();
  const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = mid(a), horiz = k === 'arrowleft' || k === 'arrowright', s = k === 'arrowleft' || k === 'arrowup' ? -1 : 1;
  let best, bd = 1e9; for (const e of all) { if (e === a) continue; const [p, q] = mid(e), along = (horiz ? p - x : q - y) * s, off = Math.abs(horiz ? q - y : p - x); if (along < 6) continue; const d = along + off * (horiz ? 4 : 1.6); if (d < bd) { bd = d; best = e; } }
  best?.focus(); best?.scrollIntoView({ block: 'nearest' });
}

// ---------- 3D view ----------
function noGraphics() {
  body.classList.add('menu'); ui.className = 'shade';
  ui.innerHTML = '<div class="panel"><div class="head"><h2>No 3D, no golf</h2></div><div class="body"><p class="note">Goofy Golf draws everything in 3D, and this browser could not start its 3D graphics (WebGL).</p><p class="note">Try closing other tabs, updating the browser, or opening the game in Chrome, Safari, Edge or Firefox.</p></div><div class="actions"><button class="btn pink" onclick="location.reload()">Try again</button></div></div>';
}
const hooks = {
  key: onKey, words: s => words(s),
  power(p) { $('#meter').classList.toggle('on', p > .02); $('#meter i').style.clipPath = `inset(${100 - p * 100}% 0 0 0)`; if (p > .1) tip(game.keys.putt ? 'Let go to putt. Esc cancels.' : game.style === 'swing' ? 'Now flick up through the ball!' : 'Let go to putt. Slide back up to cancel.'); },
  act(l) { const b = $('#act'); b.hidden = !l; if (l) b.textContent = l; },
  fx(f, fresh) { const F = FX_LOOK[f], e = $('#fx'); e.innerHTML = F ? `<b style="--c:${F.c}">${F.name}</b><span>${words(F.info)}</span>` : ''; e.classList.remove('new'); if (fresh && F) { void e.offsetWidth; e.classList.add('new'); } },
  shot() { tip(''); hush(); if (++shots === 3) keySheet(); knobs(); },
  settled(r) {
    const p = cur(); if (!p) return; const n = p.strokes + (r.oob ? 2 : 1);
    if (r.holed) cheer(n); else if (n >= LIMIT) pop('Ball union break!', `${LIMIT} strokes is the limit. On we go!`); else if (r.oob) pop(pickOne(['Sploosh!', 'Bye-bye, ball!', 'Whoopsie!']), 'One extra stroke. Try from the same spot.');
  },
  end(res) {
    if (S?.kind === 'local') { if (overlay) { held = res; return; } S.match.shot(S.match.turn, res); apply(S.match.state()); }
    else if (net) { lastEnd = { t: 'end', n: shown.turnNo, ...res }; net.send(lastEnd); }
  },
  aim(m) { if (S?.kind === 'net' && multi()) net?.send({ t: 'aim', ...m }); },
  frames(f) { if (S?.kind === 'net') for (let i = 0; i < f.length; i += 30) net?.send({ t: 'fr', f: f.slice(i, i + 30) }); },
  /** Top edge of whatever covers the bottom middle of the screen, so the camera can lift the ball clear of it. */
  floor() { let y = innerHeight; for (const q of ['#tip', '#knobs', '#pad']) { const e = $(q), r = e.getBoundingClientRect(); if (r.height > 1 && (q !== '#tip' || e.textContent) && r.left < innerWidth * .6 && r.right > innerWidth * .4) y = Math.min(y, r.top); } return y; }
};
let game; try { game = window.__game = new Game($('#view'), $('#pad'), hooks); } catch (e) { noGraphics(); throw e; }
game.style = prefs.style;
for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, unlock, { capture: true });
addEventListener('pointerdown', e => { byKey = false; if (e.pointerType === 'touch') setDesk(false); else if (hasMouse.matches) setDesk(true); }, { capture: true });

// ---------- contraption controls ----------
function knobs(show) {
  const box = $('#knobs'), lv = game.lv, D = show && lv ? lv.knobDefs : []; if (!D.length) { box.innerHTML = ''; return; }
  const val = d => { const v = lv.knobs[d.id]; return d.min < 0 ? (v ? `${v < 0 ? 'Left' : 'Right'} ${Math.abs(v)}${d.unit}` : 'Middle') : v + d.unit; };
  const btn = (d, i, s) => { const q = (s < 0 ? 'QZ' : 'EC')[i]; return `<button data-key="${q.toLowerCase()}" data-i="${i}" data-s="${s}" aria-label="${d.label} ${s < 0 ? 'less' : 'more'}">${d.min < 0 ? (s < 0 ? ICON.prev : ICON.next) : s < 0 ? '−' : '+'}<kbd>${q}</kbd></button>`; };
  box.innerHTML = D.map((d, i) => d.opts
    ? `<div class="pick" role="group" aria-label="Pop a balloon">${d.opts.map((o, j) => `<button data-key="${j + 1}" data-i="${i}" data-v="${d.vals[j]}" class="${lv.knobs[d.id] === d.vals[j] ? 'on' : ''}" aria-pressed="${lv.knobs[d.id] === d.vals[j]}">${o}<kbd>${j + 1}</kbd></button>`).join('')}</div>`
    : `<div class="step">${btn(d, i, -1)}<span>${d.label}<b>${val(d)}</b></span>${btn(d, i, 1)}</div>`).join('');
  box.querySelectorAll('button').forEach(b => {
    const d = D[+b.dataset.i];
    const go = () => {
      const v = b.dataset.v ? +b.dataset.v : Math.max(d.min, Math.min(d.max, lv.knobs[d.id] + d.step * +b.dataset.s)), r = game.setKnob(d.id, v); if (r === null) toast('Your ball is standing on that!');
      if (d.opts && r) { sfx('arrow'); game.world.event({ type: 'pick', id: 'archer', say: { 1: 'Bridge, coming down!', 2: 'Mega ramp! Hit it HARD!', 3: 'Bubble time!' }[v] }); box.querySelectorAll('button').forEach(q => { q.classList.toggle('on', q === b); q.setAttribute('aria-pressed', q === b); }); }
      else if (!d.opts) b.parentNode.querySelector('b').textContent = val(d);
    };
    let T; const stop = () => { clearTimeout(T); clearInterval(T); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); go(); if (!d.opts) T = setTimeout(() => { T = setInterval(() => b.isConnected && !overlay ? go() : stop(), 90); }, 350); });
    for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, stop);
    b.addEventListener('click', e => { if (e.detail === 0) go(); });
  });
}

// ---------- little helpers ----------
let toastT, popT, screenAt = 0, lastTap = [0, 0];
function toast(m, ms = 2800) { const t = $('#toast'); t.textContent = m; t.style.top = ui.childElementCount ? '' : `${$('#tl').getBoundingClientRect().bottom + 10}px`; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(hush, ms); }
function hush() { $('#toast').classList.remove('on'); clearTimeout(toastT); $('#hint').classList.remove('on'); }
function pop(h, p = '', ms = 1900, cls = '') { $('#pop').innerHTML = `<h2 class="${cls}">${esc(h)}</h2>${p ? `<p>${esc(p)}</p>` : ''}`; clearTimeout(popT); popT = setTimeout(unpop, ms); }
/** Whose turn it is: a name badge that shrinks its text until even the longest nickname fits. */
function callUp(p, title, why) {
  $('#pop').innerHTML = `<div class="callup"><img src="${avatar(p.skin, 192)}" alt=""><div><b>${esc(title)}</b><span>${esc(why)}</span></div></div>`; const b = $('#pop b');
  for (let s = 34; s > 15 && b.scrollWidth > b.clientWidth; s -= 1) b.style.fontSize = s + 'px'; clearTimeout(popT); popT = setTimeout(unpop, 2000);
}
function unpop() { clearTimeout(popT); $('#pop').innerHTML = ''; }
function tip(m) { const t = $('#tip'); if (t.textContent !== m) t.textContent = m; }
function coach() { tip(shots >= 3 ? '' : desk ? 'Aim with ← →, hold Space, let go!' : prefs.style === 'swing' ? 'Drag to aim. Roll the ball back, flick up!' : 'Drag to aim. Pull the big ball, let go!'); }
const memo = e => e && ui.contains(e) ? e.id ? '#' + CSS.escape(e.id) : Object.entries(e.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('') : '';
const first = () => ui.querySelector('[data-first]') || ui.querySelector('.btn.pink:not(:disabled)') || ui.querySelector('.card.on') || ui.querySelector('.card') || ui.querySelector('button');
/** Show a menu screen ('' clears it). Drawing the same screen again keeps scroll position and focus, and does not replay its entrance. */
function screen(name, html, shade = true) {
  const again = !!html && name === view, was = again && memo(document.activeElement), y = ui.querySelector('.body')?.scrollTop;
  view = html ? name : ''; ui.innerHTML = html; ui.classList.toggle('shade', shade && !!html); ui.classList.toggle('still', again); body.classList.toggle('menu', !!html); hud.inert = !!html; emotes(false);
  if (again) { const b = ui.querySelector('.body'); if (b) b.scrollTop = y; } else { screenAt = performance.now(); ui.scrollTop = 0; }
  game.pause(!!html && !!S, overlay && S?.kind === 'local'); if (html) { unpop(); if (!again) hush(); }
  if (!html) { document.activeElement?.blur?.(); return; } if (name !== 'home') guard();
  const f = (was && ui.querySelector(was)) || (byKey ? first() : null); if (f) f.focus({ preventScroll: true }); else ui.querySelector('.panel')?.focus({ preventScroll: true });
}
const panel = (title, content, actions = '', { x = 'Close', cls = '', icon = ICON.x } = {}) => `<div class="panel ${cls}" role="dialog" aria-modal="true" aria-label="${title.replace(/<[^>]*>/g, '')}" tabindex="-1"><div class="head"><h2>${title}</h2>${x ? `<button class="x" id="x" aria-label="${x}">${icon}</button>` : ''}</div><div class="body">${content}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;
const click = (sel, fn) => ui.querySelectorAll(sel).forEach(b => b.addEventListener('click', e => { sfx('click'); fn(b, e); }));
// A second tap that lands on whatever the new screen put under the finger is not a choice.
ui.addEventListener('click', e => { const p = [e.clientX, e.clientY]; if (e.detail && performance.now() - screenAt < 380 && Math.hypot(p[0] - lastTap[0], p[1] - lastTap[1]) < 24) { e.stopImmediatePropagation(); return; } lastTap = p; }, { capture: true });
ui.addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { if (e.target.tagName !== 'INPUT') { e.preventDefault(); e.stopPropagation(); } return; } if (e.target.tagName !== 'INPUT') return; byKey = true; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); back(); } else if (e.key === 'Enter' && e.target.id.startsWith('nm')) { e.preventDefault(); e.stopPropagation(); ui.querySelector('#ok')?.click(); } });
const rel = n => n === 0 ? 'Even' : n > 0 ? '+' + n : '−' + -n;
const theLb = c => /^The /.test(c.name) ? c.name : 'the ' + c.name;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** Name for a score on a hole, and what we have to say about it. */
function verdict(n, par) {
  const d = n - par; if (n === 1) return ['Hole in one!', pickOne(['The crowd goes bananas!', 'Somebody frame that ball!', 'Are you a wizard?'])]; if (n >= LIMIT) return ['Phew!', 'That hole is over. We shall never speak of it.'];
  return d <= -2 ? ['Eagle!', 'Screeee! That means great.'] : d === -1 ? ['Birdie!', 'Tweet tweet, show-off.'] : d === 0 ? ['Par-ty time!', 'Right on the money.'] : d === 1 ? ['Bogey!', 'Ew. Get a tissue.'] : d === 2 ? ['Double bogey!', 'Get two tissues.'] : [pickOne(['Finally!', 'You got there!', 'Scenic route!']), `${n} strokes of pure adventure.`];
}
function cheer(n) { const par = S.course.holes[S.state.hole].par; pop(...verdict(n, par), 1900, n === 1 ? 'ace' : ''); sfx(n === 1 ? 'ace' : n <= par ? 'win' : 'cup'); }
const theme = c => body.style.setProperty('--theme', c ? INK[c.id] : '');

// ---------- the browser's back button ----------
// One extra history entry, so Back (and the Android back gesture) steps through the menus instead of leaving the game.
const url = q => { try { history.replaceState(history.state, '', location.pathname + q); } catch { /* sandboxed page */ } };
function guard() { try { if (!history.state?.g) history.pushState({ g: 1 }, ''); } catch { /* sandboxed page */ } }
function back() { if (ui.childElementCount) ui.querySelector('#x')?.click(); else if (S && !hud.hidden) $('#bMenu').click(); }
addEventListener('popstate', e => { if (e.state?.g || view === 'home') return; back(); if (view !== 'home') guard(); });

// ---------- title and set-up screens ----------
let attractN = Math.random() * COURSES.length | 0;
function attract() { if (game.mode === 'attract') return; const c = COURSES[attractN++ % COURSES.length]; game.attract(c, { park: 1, wizard: 3, snack: 1, sea: 2, space: 0, monster: 4 }[c.id]); }
const EYE = '<i class="eye"></i>';
function home() {
  cleanUp(); S = null; overlay = false; held = null; theme(null); hud.hidden = true; hooks.fx(null); music(null); attract(); document.title = 'Goofy Golf'; const sv = saved();
  screen('home', `<div class="home"><h1 class="logo" aria-label="Goofy Golf"><span class="w">G${EYE}${EYE}fy</span><br><span class="lf">G<img src="${avatar(me.skin, 192)}" alt="">lf</span></h1><div class="menu">
    ${sv ? `<button class="me resume" id="resume" data-first><img src="${IMG(sv.course.id)}" alt=""><div><b>Keep playing</b><span>Hole ${sv.match.hole + 1}, ${sv.course.name}</span></div>${ICON.next}</button>` : ''}
    <button class="btn pink big" id="solo">Play</button>
    <div class="row">${OFFLINE ? '' : `<button class="btn" id="online">${ICON.globe}<span>Online<small>with friends</small></span></button>`}<button class="btn sea" id="pass">${ICON.group}<span>Same device<small>2 to 6 golfers</small></span></button></div>
    <button class="me" id="who"><img src="${avatar(me.skin)}" alt=""><div><b>${esc(me.name)}</b><span>Playing as ${esc(skinById(me.skin).name)}</span></div><em>Change</em></button>
    <div class="row three"><button class="btn plain small" id="board">High scores</button><button class="btn plain small" id="help">How to play</button><button class="btn plain small" id="how">Settings</button></div></div></div>`, false);
  click('#who', () => profile(home)); click('#solo', () => courses(c => startLocal(c, [me]))); click('#pass', passPlay); click('#online', () => online()); click('#board', () => board()); click('#how', () => settings(home)); click('#help', () => help(home)); click('#resume', () => resume(sv));
}
addEventListener('pointermove', e => { if (view !== 'home' || e.pointerType === 'touch') return; const r = $('.logo')?.getBoundingClientRect(); if (!r) return; const x = e.clientX - r.left - r.width * .4, y = e.clientY - r.top - r.height * .25, l = Math.hypot(x, y) || 1, k = Math.min(1, l / 120); body.style.setProperty('--ex', (x / l * k).toFixed(2)); body.style.setProperty('--ey', (y / l * k).toFixed(2)); });

function editor(p) {
  return `<div class="whois"><div class="face"><img id="face" src="${avatar(p.skin, 192)}" alt=""><b>${skinById(p.skin).name}</b></div><div><label for="nm">Nickname, not your real one</label><div class="line"><input type="text" id="nm" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${esc(p.name)}"><button class="x" id="dice" aria-label="Surprise me with a name">${ICON.dice}</button></div></div></div>
    <div class="skins" role="group" aria-label="Pick your ball">${SKINS.map(s => `<button data-s="${s.id}" class="${s.id === p.skin ? 'on' : ''}" aria-pressed="${s.id === p.skin}"><img src="${avatar(s.id, 128)}" alt=""><span>${s.name}</span></button>`).join('')}</div>`;
}
function wireEditor(p) {
  const n = ui.querySelector('#nm'), was = p.name; n.addEventListener('input', () => { p.name = n.value.replace(/\s+/g, ' ').trim() || was; });
  click('#dice', () => { n.value = p.name = sillyName(); });
  click('.skins button', b => { p.skin = b.dataset.s; ui.querySelector('#face').src = avatar(p.skin, 192); ui.querySelector('.face b').textContent = skinById(p.skin).name; ui.querySelectorAll('.skins button').forEach(q => { q.classList.toggle('on', q === b); q.setAttribute('aria-pressed', q === b); }); sfx('squeak'); });
}
function profile(done) { screen('who', panel('Who are you today?', editor(me), '<button class="btn pink" id="ok">Looking good</button>')); wireEditor(me); click('#ok,#x', () => { store.set('me', me); done(); }); }
const cards = on => `<div class="cards">${COURSES.map(c => { const b = store.get('best.' + c.id); return `<button class="card ${on === c.id ? 'on' : ''}" data-c="${c.id}" style="--c:${INK[c.id]};--c2:${c.color2}" ${on ? `aria-pressed="${on === c.id}"` : ''}><span class="pic"><img src="${IMG(c.id)}" alt=""></span>${b ? `<i class="best">Best ${b}</i>` : ''}<span class="info"><b>${c.name}</b><span>${c.tag}</span><small>6 holes · Par ${parOf(c)}</small></span></button>`; }).join('')}</div>`;
function courses(fn, close = home) { screen('courses', panel('Pick a course', cards(), '', { cls: 'wide' })); click('.card', b => fn(courseById(b.dataset.c))); click('#x', close); }
/** Two golfers called the same thing would share a leaderboard entry, so the later one gets a number. */
function noTwins(list) { const seen = new Set(); return list.map(p => { const base = p.name; let name = base; for (let i = 2; seen.has(name.toLowerCase()); i++) name = `${base.slice(0, 12)} ${i}`; seen.add(name.toLowerCase()); return { ...p, name }; }); }
function passPlay() {
  const list = store.get('gang', null) || [{}, { name: sillyName([me.name]), skin: SKINS.find(s => s.id !== me.skin).id }]; list[0] = { name: me.name, skin: me.skin };
  const keep = () => store.set('gang', list);
  const edit = i => { const p = list[i]; screen('golfer', panel(`Golfer ${i + 1}`, editor(p), '<button class="btn pink" id="ok">Done</button>')); wireEditor(p); click('#ok,#x', () => { if (!i) { me.name = p.name; me.skin = p.skin; store.set('me', me); } keep(); draw(); }); };
  const draw = () => {
    screen('gang', panel('Who is playing?', `<div class="golfers">${list.map((p, i) => `<div><button class="g" data-e="${i}" aria-label="Edit ${esc(p.name)}"><img src="${avatar(p.skin)}" alt=""><b>${esc(p.name)}</b><em>Edit</em></button>${list.length > 2 && i ? `<button class="x" data-r="${i}" aria-label="Remove ${esc(p.name)}">${ICON.x}</button>` : ''}</div>`).join('')}${list.length < 6 ? `<div><button class="g add" id="add">${ICON.plus}<b>Add a golfer</b></button></div>` : ''}</div><p class="note">Everyone tees off, then the ball farthest from the hole plays next. The best score on a hole goes first on the next one.</p>`, '<button class="btn pink" id="go">Pick a course</button>'));
    click('[data-e]', b => edit(+b.dataset.e)); click('[data-r]', b => { list.splice(+b.dataset.r, 1); keep(); draw(); });
    click('#add', () => { list.push({ name: sillyName(list.map(p => p.name)), skin: (SKINS.find(s => !list.some(p => p.skin === s.id)) || SKINS[0]).id }); keep(); draw(); const b = ui.querySelector('.body'); b.scrollTop = b.scrollHeight; });
    click('#go', () => { keep(); courses(c => startLocal(c, noTwins(list)), draw); }); click('#x', home);
  }; draw();
}
function settings(done, inGame) {
  const seg = (k, label, o) => `<div class="seg" role="group" aria-label="${label}">${o.map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${String(prefs[k]) === String(v) ? 'on' : ''}" aria-pressed="${String(prefs[k]) === String(v)}">${t}</button>`).join('')}</div>`, onOff = [[true, 'On'], [false, 'Off']];
  screen('settings', panel(inGame ? 'Paused' : 'Settings', `<div class="set"><div>Sounds</div>${seg('sound', 'Sounds', onOff)}</div><div class="set"><div>Music</div>${seg('music', 'Music', onOff)}</div>
    <div class="set"><div>Putting</div>${seg('style', 'Putting style', [['pull', 'Pull back'], ['swing', 'Swing']])}</div><p class="note">${prefs.style === 'swing' ? 'Roll the big ball back, then flick up through it. Crooked flicks go crooked!' : 'Pull the big ball back, then let go.'}${desk ? ' The space bar works either way.' : ''}</p>`,
    inGame ? '<button class="btn pink" id="ok">Keep playing</button><button class="btn plain" id="help">How to play</button><button class="btn plain" id="quit">Quit game</button>' : '<button class="btn pink" id="ok">Done</button>'));
  click('.seg button', b => { const v = b.dataset.v; prefs[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; store.set('prefs', prefs); setAudio(prefs); game.style = prefs.style; settings(done, inGame); });
  click('#ok,#x', done); click('#help', () => help(() => settings(done, inGame))); click('#quit', () => leaving(() => settings(done, inGame)));
}
function help(done) {
  const c = (i, t, d) => `<div class="how">${ICON[i]}<div><b>${t}</b><p>${d}</p></div></div>`;
  screen('help', panel('How to play', `<div class="hows">
    ${desk ? c('aim', 'Aim', 'Press the left and right arrows, or drag the course with the mouse.') + c('pull', 'Putt', 'Hold Space to build power and let go. Or pull back from your ball with the mouse.') : c('aim', 'Aim', 'Drag the course left and right. Up and down tilts the view, two fingers zoom.') + c('pull', 'Putt', prefs.style === 'swing' ? 'Roll the big ball back, then flick up through it.' : 'Pull the big ball back and let go. Farther back means harder.')}
    ${c('star', 'Tricks', `Goo, fire, bubbles and ramps all help. When a big pink button pops up, ${desk ? 'press Space' : 'tap it'}! Stuck? Use the light bulb.`)}${c('card', 'Score', `Fewest strokes wins. Falling off costs one extra. A hole ends at ${LIMIT} strokes.`)}</div>${desk ? `<div class="keylist">${keyRows([...KEYS, ...MORE_KEYS])}</div>` : ''}`, '<button class="btn pink" id="ok">Got it</button>', { cls: desk ? 'mid' : '' }));
  click('#ok,#x', done);
}
function leaving(stay) {
  const on = S?.kind === 'net', two = on && S.players.length > 1;
  screen('leave', panel(on ? 'Leave this game?' : 'Stop here?', `<p class="note">${on ? (two ? 'Your friends will keep playing without you, and you cannot come back to this round.' : 'This round will be lost.') : 'We will keep your place. Press Keep playing on the title screen to carry on.'}</p>`, on ? '<button class="btn pink" id="stay">Stay</button><button class="btn plain" id="go">Leave game</button>' : '<button class="btn pink" id="go">Save and quit</button><button class="btn plain" id="stay">Stay</button>')); click('#go', quit); click('#stay,#x', stay);
}
function quit() { net?.close(); net = null; room = null; signal(false); clearTimeout(game.after); store.set('seat', null); url(''); game.idle(); home(); }

async function board(id = S?.course.id || COURSES[0].id, per = 'all', done = home) {
  const c = courseById(id), i = COURSES.indexOf(c), at = n => COURSES[(i + n + COURSES.length) % COURSES.length], tab = (k, t) => `<button data-p="${k}" class="${per === k ? 'on' : ''}" aria-pressed="${per === k}">${t}</button>`;
  screen('board', panel('High scores', `<div class="reel" style="--c:${INK[id]}"><img src="${IMG(id)}" alt=""><button class="x" data-c="${at(-1).id}" data-d="prev" aria-label="Previous course, ${at(-1).name}">${ICON.prev}</button><b>${c.name}<small>Par ${parOf(c)}</small></b><button class="x" data-c="${at(1).id}" data-d="next" aria-label="Next course, ${at(1).name}">${ICON.next}</button></div>${OFFLINE ? '' : `<div class="seg wide" role="group" aria-label="Period">${tab('all', 'All time')}${tab('week', 'This week')}</div>`}<ol class="board"><li class="note">Counting on our fingers…</li></ol>`));
  click('[data-c]', (b, e) => { const d = b.dataset.d; board(b.dataset.c, per, done); if (byKey || !e.detail) ui.querySelector(`[data-d=${d}]`)?.focus(); }); click('[data-p]', b => board(id, b.dataset.p, done)); click('#x', done);
  const el = ui.querySelector('.board'); let rows;
  try { if (OFFLINE) rows = store.get('local.' + id, []); else { const r = await fetch(`/api/leaderboard?course=${id}&period=${per}&pid=${me.pid}`); if (!r.ok) throw 0; rows = (await r.json()).rows; } }
  catch { if (el.isConnected) { el.innerHTML = '<li class="empty"><p>The scoreboard is napping.</p><button class="btn plain small" id="again">Try again</button></li>'; click('#again', () => board(id, per, done)); } return; }
  if (!el.isConnected) return; const par = parOf(c);
  if (!rows.length) { el.innerHTML = `<li class="empty"><img src="${avatar(me.skin, 192)}" alt=""><p>Nobody ${per === 'week' ? 'this week' : 'yet'}. Be the first!</p>${S ? '' : `<button class="btn pink small" id="try">Play ${c.name}</button>`}</li>`; click('#try', () => startLocal(c, [me])); return; }
  el.innerHTML = rows.map(r => `<li class="${r.me ? 'me2' : ''}"><b>${1 + rows.filter(q => q.strokes < r.strokes).length}</b><img src="${avatar(r.skin)}" alt=""><span class="n">${esc(r.name)}</span><span class="p">${rel(r.strokes - par)}</span><span class="s">${r.strokes | 0}</span></li>`).join('');
}

// ---------- online ----------
function signal(lost) { $('#signal').hidden = !lost; body.classList.toggle('lost', lost); }
function online(code = '', oops = '') {
  screen('online', panel('Play online', `<div class="line"><input type="text" id="cd" maxlength="4" placeholder="CODE" autocapitalize="characters" autocomplete="off" spellcheck="false" enterkeyhint="go" aria-label="Game code from a friend" value="${esc(code)}"><button class="btn" id="jn">Join</button></div><p class="note ${oops ? 'oops' : ''}" id="msg" role="status">${esc(oops) || 'Got a code from a friend? Type its 4 letters.'}</p><div class="or">or</div><button class="btn pink" id="mk">Start a new game</button><p class="note">Up to 6 golfers, each on their own phone or computer.</p><button class="me" id="who"><img src="${avatar(me.skin)}" alt=""><div><b>${esc(me.name)}</b><span>Playing as ${esc(skinById(me.skin).name)}</span></div><em>Change</em></button>`));
  const cd = ui.querySelector('#cd'); if (code) ui.querySelector('#jn').classList.add('pink');
  click('#x', () => { url(''); home(); }); click('#who', () => { const c = cd.value; profile(() => online(c)); }); click('#mk', () => connect({ t: 'create', course: COURSES[0].id }));
  const j = () => { const c = cd.value.trim().toUpperCase(); if (c.length === 4) connect({ t: 'join', code: c }); else { const m = ui.querySelector('#msg'); m.textContent = 'Codes have 4 letters. Ask your friend to check theirs.'; m.classList.add('oops'); cd.focus(); } };
  click('#jn', j); cd.addEventListener('input', () => { const v = cd.value.replace(/[^a-z]/gi, '').toUpperCase(); if (v !== cd.value) cd.value = v; }); cd.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); j(); } });
}
let callT;
function calling() {
  screen('calling', panel('Calling the clubhouse', '<div class="bounce"><i></i></div><p class="note" id="msg" role="status" style="text-align:center">Ring ring…</p>', '<button class="btn plain" id="cancel">Cancel</button>', { x: '' }));
  clearTimeout(callT); callT = setTimeout(() => { const m = view === 'calling' && ui.querySelector('#msg'); if (m) m.textContent = 'Still ringing. The clubhouse may be waking up, which can take a minute.'; }, 4000); click('#cancel', () => { hangUp(); online(); });
}
function hangUp() { net?.close(); net = null; room = null; store.set('seat', null); url(''); }
function connect(first, seat) { net?.close(); room = null; net = new Net(onNet); if (seat) { net.code = seat.code; net.token = seat.token; } calling(); net.open(); if (first) net.send({ ...first, name: me.name, skin: me.skin, pid: me.pid }); }
function onNet(m) {
  if (m.t === 'you') { store.set('seat', { code: m.code, token: m.token, at: Date.now() }); url('?g=' + m.code); }
  else if (m.t === 'online') signal(false);
  else if (m.t === 'offline') signal(!!room);
  else if (m.t === 'err') {
    if (room && m.code === 'gone') { quit(); toast('That game has ended.'); return; } if (room) return toast(m.msg);
    const again = !!net?.token, code = net?.asked || ''; net.dead = true; net.ws?.close(); net = null; store.set('seat', null); url(''); online(again ? '' : code, again && m.code === 'gone' ? 'Your last game has ended.' : m.msg);
  }
  else if (m.t === 'moved') { net = null; room = null; url(''); game.idle(); home(); toast('You opened this game somewhere else.'); }
  else if (m.t === 'toast') toast(m.msg);
  else if (m.t === 'aim') { if (m.n === shown.turnNo) game.remoteAim(m); }
  else if (m.t === 'fr') { if (m.n === shown.turnNo) { tip(''); game.feed(m.f); } }
  else if (m.t === 'emote') { const s = room?.seats.find(q => q.id === m.id); if (s) { toast(`${s.name}: ${EMOTES[m.e] || '…'}`); sfx('pop'); } }
  else if (m.t === 'room') {
    room = m; signal(false); if (m.phase === 'lobby' || !m.match.players.some(p => p.id === net.id)) return lobby(); // a friend who joins after the last hole waits for the next round
    if (!S || S.kind !== 'net' || (m.match.hole === 0 && m.match.turnNo === 1 && shown.turnNo !== 1)) begin('net', courseById(m.match.course), m.match.players, [net.id]);
    if (m.phase === 'final' && shown.phase === 'final') { S.state = m.match; if (view === 'final') finalScreen(); return; }
    if (lastEnd && m.match.turnNo === lastEnd.n && m.match.turn === net.id && game.mode !== 'aim') return net.send(lastEnd);
    const st = m.match; if (st.turnNo === shown.turnNo && st.phase === shown.phase) { S.state = st; strip(); if (view === 'card') card(); return; }
    game.whenSettled(() => { if (room && S && (room === m || room.match?.turnNo === st.turnNo)) apply(room.match); });
  }
}
const seats = () => `<div class="golfers">${room.seats.map(s => `<div class="${s.on ? '' : 'off'}"><span class="g"><img src="${avatar(s.skin)}" alt=""><b>${esc(s.name)}</b><em>${s.id === net.id ? 'You' : ''}${s.id === net.id && s.id === room.host ? ', host' : s.id === room.host ? 'Host' : ''}${s.on ? '' : ' (away)'}</em></span></div>`).join('')}</div>`;
async function invite() {
  const link = `${location.origin}/?g=${room.code}`, d = { title: 'Goofy Golf', text: `Play Goofy Golf with me! Code: ${room.code}`, url: link };
  try { if (navigator.share && !desk) await navigator.share(d); else { await navigator.clipboard.writeText(link); toast('Link copied. Send it to a friend!'); } } catch (e) { if (e.name !== 'AbortError') toast(`Tell your friends the code: ${room.code}`); }
}
function lobby() {
  if (S) { S = null; game.idle(); } overlay = false; hud.hidden = true; attract(); music(null); const host = room.host === net.id, c = courseById(room.course), playing = room.phase !== 'lobby'; theme(c);
  screen('lobby', panel('Clubhouse', `<div class="ticket"><div><small>Game code</small><span class="code">${room.code}</span></div><button class="btn sea small" id="sh">${ICON.share}Invite</button></div>${seats()}${host ? `<h3>Course</h3>${cards(room.course)}` : `<div class="reel" style="--c:${INK[c.id]}"><img src="${IMG(c.id)}" alt=""><b>${c.name}<small>${playing ? 'A new round starts soon' : 'Waiting for the host to tee off…'}</small></b></div>`}`,
    host ? `<button class="btn pink" id="go">Tee off${room.seats.length < 2 ? ' alone' : ` with ${plural(room.seats.length - 1, 'friend')}`}</button>` : '', { x: 'Leave game', cls: host ? 'mid' : '' }));
  click('#x', quit); click('.card', b => net.send({ t: 'course', course: b.dataset.c })); click('#go', () => net.send({ t: 'start' })); click('#sh', invite);
}

// ---------- playing ----------
const away = { away: p => game.toCup(p) };
function startLocal(course, list) {
  const ps = list.map((p, i) => ({ id: 'p' + i, name: p.name, skin: p.skin, pid: i ? me.pid + ':' + p.name.toLowerCase().replace(/[^a-z0-9]/g, '-') : me.pid }));
  begin('local', course, ps, ps.map(p => p.id)); S.match = new Match(course.id, course.holes.map(h => h.par), ps, ps.length > 1 ? away : {}); getRound(); apply(S.match.state());
}
function begin(kind, course, players, mine) { cleanUp(); clearTimeout(game.after); S = { kind, course, players, mine }; overlay = false; held = null; lastTurn = null; shown = { hole: -1, turnNo: -1, phase: '' }; lastEnd = null; theme(course); unlock(); music(course.music); }
/** A game on this device survives a reload, a flat battery or a trip to the title screen. */
function keep() { store.set('save', S?.kind === 'local' && S.match.phase !== 'final' ? { v: 1, at: Date.now(), players: S.players, match: S.match.save(), round: S.round, course: S.course.id } : null); }
function saved() {
  const s = store.get('save', null); if (!s) return null; const c = courseById(s.course), m = s.match;
  return s.v === 1 && c && m?.players?.length && m.pars?.length === c.holes.length && c.holes[m.hole] && ['play', 'score'].includes(m.phase) && (m.phase === 'score' || m.players.some(p => p.id === m.turn)) ? { ...s, course: c } : null;
}
function resume(s) {
  begin('local', s.course, s.players, s.players.map(p => p.id)); S.round = s.round; S.match = Match.restore(s.match, s.players.length > 1 ? away : {});
  if (s.match.phase === 'score') { game.load(s.course, s.match.hole, s.match.players); game.idle(); hud.hidden = false; } apply(S.match.state());
}
async function getRound(s = S) {
  if (OFFLINE || !s || s.round || s.kind !== 'local') return;
  try { const r = await fetch('/api/round', { method: 'POST', body: JSON.stringify({ course: s.course.id }) }); if (r.ok) { s.round = (await r.json()).id; if (S === s) keep(); } } catch { /* retried on the next hole */ }
}
function strip() {
  const st = S.state, h = S.course.holes[st.hole], p = cur(), many = multi(); $('#hole b').textContent = h.name;
  $('#hole span').innerHTML = `Hole ${st.hole + 1} of ${S.course.holes.length} · Par ${h.par}${!p ? '' : many ? ` <i class="many">${esc(p.name)}, putt ${p.strokes + 1}</i>` : ` · <i>Putt ${p.strokes + 1}</i>`}`;
  $('#strip').innerHTML = many ? st.players.map(q => `<div class="${q.id === st.turn ? 'on' : ''} ${q.done ? 'done' : ''} ${q.left || (S.kind === 'net' && room?.seats.find(s => s.id === q.id)?.on === false) ? 'off' : ''}" title="${esc(q.name)}"><img src="${avatar(q.skin)}" alt="${esc(q.name)}"><span>${esc(q.name)}</span><b>${q.strokes}</b></div>`).join('') : '';
  $('#hint').hidden = !h.tip; $('#bEmote').hidden = S.kind !== 'net' || !many;
}
/** Bring the screen in line with a new match state. While the pause menu is open it stays open, and closing it catches up. */
function apply(st) {
  if (!S) return; S.state = st; const newHole = st.phase === 'play' && st.hole !== shown.hole, session = S; shown = { hole: st.phase === 'play' ? st.hole : shown.hole, turnNo: st.turnNo, phase: st.phase }; game.update(st.players); if (S.kind === 'local') keep();
  if (st.phase === 'score') { game.idle(); knobs(); tip(''); strip(); if (!overlay) card(); return; }
  if (st.phase === 'final') { game.idle(); hud.hidden = true; return finish(); }
  hud.hidden = false; if (!overlay) screen('', '');
  const go = () => {
    if (S !== session || shown.phase !== 'play') return; const p = cur(); if (!p) return; const mine = S.mine.includes(p.id);
    strip(); game.turn(p.id, mine); knobs(mine); hooks.fx(p.pos?.fx); $('#knob').style.backgroundImage = `url(${avatar(p.skin, 192)})`;
    if (multi()) {
      const you = mine && S.kind === 'net', again = lastTurn === p.id && p.strokes > 0; lastTurn = p.id; if (!overlay) callUp(p, you ? (again ? 'You again!' : 'Your turn!') : p.name, !p.strokes ? 'Tee off!' : S.state.players.filter(q => !q.done).length < 2 ? 'Last one still playing' : again ? 'Still the farthest away' : 'Farthest from the hole'); if (mine) sfx('turn');
    }
    if (mine) coach(); else tip(`${p.name} is lining it up…`);
  };
  if (!newHole) return go();
  getRound(); const h = S.course.holes[st.hole]; game.load(S.course, st.hole, st.players); knobs(); hooks.fx(null); hooks.act(null); hush(); strip(); $('#pad').classList.remove('on'); tip(''); if (!overlay) pop(h.name, h.joke, 3200); game.intro(() => { if (S === session) unpop(); go(); });
}
function openMenu() { if (!S) return; overlay = true; settings(closeMenu, true); }
function closeMenu() {
  overlay = false; if (shown.phase === 'score') return card(); if (shown.phase === 'final') return finalScreen(); screen('', '');
  if (held) { const r = held; held = null; hooks.end(r); }
}
const cell = (s, par) => s === undefined || s === null ? '' : s === 1 ? '<i class="good ace">1</i>' : s < par ? `<i class="good">${s}</i>` : s;
function scoreTable(st, now) {
  const H = S.course.holes, rows = [...st.players].sort((a, b) => a.left - b.left || total(a) - total(b)), hi = i => i === now ? ' class="now"' : '';
  return `<table><thead><tr><th scope="col">Hole</th>${H.map((h, i) => `<th scope="col"${hi(i)}>${i + 1}</th>`).join('')}<th scope="col">All</th></tr><tr><td>Par</td>${H.map((h, i) => `<td${hi(i)}>${h.par}</td>`).join('')}<td>${parOf(S.course)}</td></tr></thead><tbody>${rows.map(p => `<tr class="${p.left ? 'off' : ''}"><th scope="row"><img src="${avatar(p.skin)}" alt=""><span>${esc(p.name)}</span></th>${H.map((h, i) => `<td${hi(i)}>${cell(p.scores[i], h.par)}</td>`).join('')}<td>${total(p)}</td></tr>`).join('')}</tbody></table>`;
}
function card() {
  const st = S.state, H = S.course.holes, i = st.hole, last = i === H.length - 1, p = st.players[0], n = p.scores[i], v = verdict(n, H[i].par);
  screen('card', panel(multi() ? H[i].name : n >= LIMIT ? 'Phew!' : v[0], `${multi() ? '' : `<p class="note lead">${plural(n, 'stroke')} on <b>${H[i].name}</b>, par ${H[i].par}.</p>`}${scoreTable(st, i)}${last ? '' : `<div class="next"><small>Next up</small><b>${H[i + 1].name}</b><span>${H[i + 1].joke}</span></div>`}`,
    `<button class="btn pink" id="nx">${last ? (multi() ? 'See who won' : 'See your score') : 'Next hole'}</button>`, { x: 'Menu', icon: ICON.menu, cls: 'score' }));
  click('#nx', () => { if (S.kind === 'net') net.send({ t: 'next' }); else { S.match.next(); apply(S.match.state()); } }); click('#x', openMenu);
}
function finish() {
  const st = S.state, c = S.course, m0 = st.players.find(p => S.mine.includes(p.id)); sfx('ace');
  if (m0 && !m0.left) { const b = store.get('best.' + c.id), t = total(m0); S.pb = !b || t < b; if (S.pb) store.set('best.' + c.id, t); }
  if (!overlay) finalScreen(); party(); if (S.kind === 'local') submit(S);
}
async function submit(s) {
  s.save = 'busy'; s.ranks ||= {}; s.sent ||= {}; const redraw = () => { const e = S === s && view === 'final' && ui.querySelector('.posted'); if (e) { e.innerHTML = posted(); click('#re', () => submit(s)); } }; redraw();
  if (OFFLINE) { const k = 'local.' + s.course.id, rows = store.get(k, []); for (const p of s.state.players) rows.push({ name: p.name, skin: p.skin, strokes: total(p) }); rows.sort((a, b) => a.strokes - b.strokes); store.set(k, rows.slice(0, 30)); s.save = 'local'; return redraw(); }
  const post = p => fetch('/api/scores', { method: 'POST', body: JSON.stringify({ round: s.round, name: p.name, skin: p.skin, pid: s.players.find(q => q.id === p.id).pid, holes: p.scores }) });
  try {
    await getRound(s); for (const p of s.state.players) {
      if (s.sent[p.id]) continue; let r = await post(p);
      if (r.status === 400 && !s.fresh) { s.fresh = true; s.round = null; await getRound(s); await new Promise(ok => setTimeout(ok, 21e3)); r = await post(p); } // the server restarted mid-round and forgot us: sign in again
      if (!r.ok) throw 0; s.ranks[p.id] = (await r.json()).rank; s.sent[p.id] = 1;
    } s.save = 'ok';
  } catch { s.save = 'fail'; s.fresh = false; } redraw();
}
function party() { cleanUp(); const e = document.createElement('div'); e.className = 'confetti'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37 + 11) % 100}%;--d:${(i * .13 % 1.7).toFixed(2)}s;--s:${(2.6 + i * .41 % 2).toFixed(2)}s;--r:${i * 47 % 360}deg;background:${['#ff5d8f', '#ffd23f', '#5ee7ff', '#7ee081', '#b07bea'][i % 5]}"></i>`).join(''); body.append(e); setTimeout(() => e.remove(), 16000); }
const cleanUp = () => document.querySelectorAll('.confetti').forEach(e => e.remove());
/** What became of this round on the leaderboard. */
function posted() {
  const isNet = S.kind === 'net', c = S.course, w = S.state.players.filter(p => !p.left).sort((a, b) => total(a) - total(b))[0], solo = S.state.players.length < 2, r = ((isNet ? room?.ranks : S.ranks) || {})[isNet ? net?.id : w.id];
  return S.save === 'fail' ? 'We could not reach the leaderboard, so this round is not posted yet. <button class="btn small" id="re">Try again</button>' : r ? `${solo || isNet ? 'You are' : `${esc(w.name)} is`} number ${r} on ${theLb(c)} leaderboard!` : S.save === 'local' ? 'Saved to the scores on this device.' : 'Chiselling your score into the leaderboard…';
}
function finalScreen() {
  const st = S.state, c = S.course, ps = st.players.filter(p => !p.left).sort((a, b) => total(a) - total(b)), par = parOf(c), w = ps[0]; if (!w) return quit();
  const isNet = S.kind === 'net', host = isNet && room?.host === net?.id, solo = ps.length < 2, place = p => 1 + ps.filter(q => total(q) < total(p)).length, tie = !solo && total(ps[1]) === total(w), d = total(w) - par;
  const top = solo ? `<div class="winner"><img src="${avatar(w.skin, 192)}" alt=""><div><b>${total(w)}</b><span>${plural(total(w), 'stroke').replace(/^\d+ /, '')}, ${d === 0 ? 'right on par' : d < 0 ? `${-d} under par` : `${d} over par`}</span>${S.pb ? '<em>New personal best!</em>' : store.get('best.' + c.id) ? `<em class="old">Your best is ${store.get('best.' + c.id)}</em>` : ''}</div></div>${scoreTable(st, -1)}`
    : `<div class="podium">${[ps[1], ps[0], ps[2]].filter(Boolean).map(p => `<div class="p${Math.min(3, place(p))}"><img src="${avatar(p.skin, 192)}" alt=""><b>${esc(p.name)}</b><i>${total(p)}<small>${rel(total(p) - par)}</small></i></div>`).join('')}</div>${ps.length > 3 ? `<div class="golfers rest">${ps.slice(3).map(p => `<div><span class="g"><u>${place(p)}</u><img src="${avatar(p.skin)}" alt=""><b>${esc(p.name)}</b><em>${total(p)}</em></span></div>`).join('')}</div>` : ''}`;
  screen('final', panel(!solo ? (tie ? 'It is a tie!' : `${esc(w.name)} wins!`) : d < 0 ? 'Golf legend!' : d <= 4 ? 'Splendid putting!' : 'What a journey!', `${top}<p class="note posted">${posted()}</p>${host ? `<h3>Next round</h3>${cards(room.course)}` : ''}`,
    `${isNet && !host ? '<p class="note">Waiting for the host to start another round…</p>' : `<button class="btn pink" id="ag">Play again</button>${isNet ? '' : '<button class="btn plain" id="ot">Another course</button>'}`}<button class="btn plain" id="lb">High scores</button>`, { x: 'Home', cls: host ? 'mid' : '' }));
  click('#re', () => submit(S)); click('#ag', () => { if (isNet) net.send({ t: 'start' }); else startLocal(c, S.players); }); click('#ot', () => { const s = S; courses(q => startLocal(q, s.players), finalScreen); }); click('#lb', () => board(c.id, 'all', finalScreen)); click('#x', quit); click('.card', b => net.send({ t: 'course', course: b.dataset.c }));
}

// ---------- HUD ----------
for (const [id, i, t, k] of [['bOver', 'map', 'Map', 'M'], ['hint', 'hint', 'Hint', 'H'], ['bEmote', 'emote', 'Say hi', ''], ['bMenu', 'menu', 'Menu', 'Esc']]) $('#' + id).innerHTML = `${ICON[i]}<span>${t}</span>${k ? `<kbd>${k}</kbd>` : ''}`;
const tap = (id, fn) => $(id).addEventListener('click', e => { sfx('click'); if (e.detail) e.currentTarget.blur(); fn(e.currentTarget); });
function emotes(on) { $('#emotes').hidden = !on; $('#bEmote').setAttribute('aria-expanded', on); $('#bEmote').classList.toggle('on', on); }
tap('#hint', b => { if (b.classList.contains('on')) return hush(); toast(words(S?.course.holes[S.state.hole].tip || ''), 6500); b.classList.add('on'); });
$('#act').addEventListener('pointerdown', e => { e.preventDefault(); game.act(); }); $('#act').addEventListener('click', e => { if (e.detail === 0) game.act(); });
tap('#bMenu', openMenu); const lit = () => { $('#bOver').classList.toggle('on', !!game.over); $('#bOver').setAttribute('aria-pressed', !!game.over); }; tap('#bOver', () => { if (game.mode !== 'intro') game.over = !game.over; lit(); }); setInterval(lit, 300);
$('#emotes').innerHTML = EMOTES.map((e, i) => `<button data-e="${i}">${e}</button>`).join(''); tap('#bEmote', () => emotes($('#emotes').hidden)); $('#emotes').addEventListener('click', e => { const i = e.target.dataset.e; if (i !== undefined) { net?.send({ t: 'emote', e: +i }); emotes(false); } });
addEventListener('pointerdown', e => { if (!$('#emotes').hidden && !e.target.closest('#emotes,#bEmote')) emotes(false); });
if ('wakeLock' in navigator) { let lock; const get = async () => { try { if (S && !document.hidden && (!lock || lock.released)) lock = await navigator.wakeLock.request('screen'); } catch { /* not allowed */ } }; setInterval(get, 15000); }
body.classList.toggle('desk', desk); keySheet();

// ---------- boot ----------
window.__goofy = { startLocal: (id, list) => startLocal(courseById(id), list || [me]), get S() { return S; }, get net() { return net; }, get view() { return view; }, apply, courses: COURSES };
(async () => {
  await Promise.race([Promise.all([document.fonts.load('60px "Lilita One"'), document.fonts.load('700 20px Nunito'), document.fonts.load('900 20px Nunito')]).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  const g = OFFLINE ? null : new URLSearchParams(location.search).get('g')?.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4), seat = store.get('seat'); home();
  if (g && seat && seat.code === g && Date.now() - seat.at < 3 * 36e5) connect(null, seat); else if (g) online(g);
})();
