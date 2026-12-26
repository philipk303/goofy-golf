// Menus, scorecards, and the glue between game view, rules and network.
import './style.css';
import { COURSES, courseById, parOf } from './courses/index.js';
import { Match, total, LIMIT } from './match.js';
import { Game } from './game.js'; import { Net } from './net.js';
import { SKINS, FX_LOOK, avatar, skinById } from './render/ball.js';
import { sfx, music, unlock, setAudio } from './audio.js';

const OFFLINE = !!window.GOOFY_OFFLINE, IMG = window.GOOFY_IMG || (id => `/img/${id}.jpg`);
const $ = q => document.querySelector(q), ui = $('#ui'), hud = $('#hud'); const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('goofy.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('goofy.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const pickOne = a => a[Math.random() * a.length | 0];
const sillyName = () => pickOne(['Wobbly', 'Captain', 'Sir', 'Turbo', 'Pickle', 'Noodle', 'Dizzy', 'Mega', 'Sleepy', 'Jelly']) + ' ' + pickOne(['Waffle', 'Bean', 'Goose', 'Putt', 'Nugget', 'Sock', 'Toots', 'Llama', 'Taco', 'Muffin']);
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const me = store.get('me', null) || { name: sillyName(), skin: pickOne(SKINS).id, pid: uid() }; me.pid ||= uid(); store.set('me', me);
const prefs = { sound: true, music: true, style: 'pull', ...store.get('prefs', {}) }; setAudio(prefs);
let S = null; // current session: { kind, match, myIds, course, round }
let net = null, room = null, shown = { hole: -1, turnNo: -1, phase: '' };
const EMOTES = ['Nice one!', 'Oh noodles!', 'Boing!', 'So close!', 'Hurry up, turtle!', 'I meant to do that'];

// Computers with a mouse get key labels and a cheat sheet; pressing any game key turns them on too (tablet with a keyboard).
let desk = matchMedia('(hover: hover) and (pointer: fine)').matches; const setDesk = () => { desk = true; document.body.classList.add('desk'); keySheet(); };
const KEYS = [['← →  or  A D', 'Aim (hold Shift for tiny nudges)'], ['Space', 'Hold for power, let go to putt'], ['↑ ↓  or  W S', 'Tilt the view'], ['+ −  or  wheel', 'Zoom'], ['Q E  and  Z C', 'Ramps and fans'], ['1 2 3', 'Pick a balloon'], ['M  H  Esc', 'Map, hint, menu']];
const keyRows = () => KEYS.map(([k, t]) => `<div><kbd>${k}</kbd><span>${t}</span></div>`).join('');
function keySheet() { const e = document.querySelector('#keys'); e.innerHTML = !desk ? '' : prefs.keys === false ? '<button id="kOn" aria-label="Show keyboard controls">Keys</button>' : `<button id="kOff" aria-label="Hide keyboard controls">✕</button>${keyRows()}<p>Mouse: drag the course to aim, or pull back from your ball.</p>`; e.classList.toggle('open', prefs.keys !== false); e.querySelector('button')?.addEventListener('click', ev => { ev.currentTarget.blur(); prefs.keys = prefs.keys === false; store.set('prefs', prefs); keySheet(); }); }
/** Menu and contraption keys. Returns true if the key was used. */
function onKey(k, e) {
  if (!desk && !['tab', 'shift', 'escape'].includes(k)) setDesk(); const open = ui.childElementCount > 0;
  if (open) { if (k === 'escape') { const x = ui.querySelector('#x'); if (x) x.click(); return true; } if (k === 'enter' && e.target.tagName !== 'BUTTON') { const b = ui.querySelector('.actions .btn.pink'); if (b) b.click(); return !!b; } return e.target.tagName !== 'BUTTON'; }
  if (!S || hud.hidden) return false; if (k === 'escape') { $('#bMenu').click(); return true; } if (e.repeat && !'qezc'.includes(k)) return false; if (k === 'm' || k === 'v') { $('#bOver').click(); return true; } if (k === 'h' && !$('#hint').hidden) { $('#hint').click(); return true; }
  const b = k.length === 1 && $(`#knobs [data-key="${CSS.escape(k)}"]`); if (b) { b.click(); return true; } return false;
}

const game = window.__game = new Game($('#view'), $('#pad'), {
  power(p) { $('#meter').classList.toggle('on', p > .02); $('#meter i').style.clipPath = `inset(${100 - p * 100}% 0 0 0)`; if (p > .1) tip(game.keys.putt ? 'Let go of Space to putt · Esc to cancel' : game.style === 'swing' ? 'Now flick up through the ball!' : 'Let go to putt · slide back up to cancel'); },
  key: onKey, act(l) { const b = $('#act'); b.hidden = !l; if (l) b.textContent = l; }, fx(f, fresh) { const F = FX_LOOK[f], e = $('#fx'); e.innerHTML = F ? `<b style="--c:${F.c}">${F.name}</b> ${F.info}` : ''; e.classList.toggle('new', !!fresh); },
  shot() { tip(''); shots++; knobs(); }, settled: r => { const p = cur(); if (!p) return; const n = p.strokes + (r.oob ? 2 : 1); if (r.holed) cheer(n); else if (r.oob) { pop(pickOne(['Sploosh!', 'Bye-bye, ball!', 'Whoopsie!']), 'One extra stroke. Try from the same spot.'); } else if (n >= LIMIT) pop('Ball union break!', `${LIMIT} strokes is the limit. On we go!`); },
  end(res) { if (S?.kind === 'local') { S.match.shot(S.match.turn, res); apply(S.match.state()); } else if (net) { lastEnd = { t: 'end', n: shown.turnNo, ...res }; net.send(lastEnd); } },
  aim: m => { if (S?.kind === 'net' && multi()) net.send({ t: 'aim', ...m }); }, frames: f => { if (S?.kind === 'net') { for (let i = 0; i < f.length; i += 30) net.send({ t: 'fr', f: f.slice(i, i + 30) }); } }
});
let lastTurn = null, shots = 0, lastEnd = null; game.style = prefs.style; const multi = () => S?.players.length > 1; const cur = () => S?.state?.players.find(p => p.id === S.state.turn);
addEventListener('pointerdown', unlock, { capture: true }); addEventListener('keydown', unlock, { capture: true }); addEventListener('pointerup', unlock, { capture: true });

// ---------- contraption controls ----------
function knobs(show) {
  const box = $('#knobs'), lv = game.lv, D = show && lv ? lv.knobDefs : []; document.body.classList.toggle('knobbed', !!D.length); if (!D.length) { box.innerHTML = ''; return; }
  const val = d => { const v = lv.knobs[d.id]; return d.min < 0 ? (v ? `${v < 0 ? 'Left' : 'Right'} ${Math.abs(v)}${d.unit}` : 'Middle') : v + d.unit; };
  box.innerHTML = D.map((d, i) => d.opts ? `<div class="pick" role="group" aria-label="Pop a balloon">${d.opts.map((o, j) => `<button data-key="${j + 1}" data-i="${i}" data-v="${d.vals[j]}" class="${lv.knobs[d.id] === d.vals[j] ? 'on' : ''}">${o}<kbd>${j + 1}</kbd></button>`).join('')}</div>` : `<div class="step"><button data-key="${'qz'[i]}" data-i="${i}" data-s="-1" aria-label="${d.label} less">${d.min < 0 ? '◀' : '−'}<kbd>${'QZ'[i]}</kbd></button><span>${d.label}<b>${val(d)}</b></span><button data-key="${'ec'[i]}" data-i="${i}" data-s="1" aria-label="${d.label} more">${d.min < 0 ? '▶' : '+'}<kbd>${'EC'[i]}</kbd></button></div>`).join('');
  box.querySelectorAll('button').forEach(b => { const d = D[+b.dataset.i]; const go = () => { const v = b.dataset.v ? +b.dataset.v : Math.max(d.min, Math.min(d.max, lv.knobs[d.id] + d.step * +b.dataset.s)); const r = game.setKnob(d.id, v); if (r === null) toast('Your ball is standing on that!'); if (d.opts && r) { sfx('arrow'); game.world.event({ type: 'pick', id: 'archer', say: { 1: 'Bridge, coming down!', 2: 'Mega ramp! Hit it HARD!', 3: 'Bubble time!' }[v] }); box.querySelectorAll('button').forEach(q => q.classList.toggle('on', q === b)); } else if (!d.opts) b.parentNode.querySelector('b').textContent = val(d); };
    let T; const stop = () => { clearTimeout(T); clearInterval(T); }; b.addEventListener('pointerdown', e => { e.preventDefault(); go(); if (!d.opts) T = setTimeout(() => { T = setInterval(go, 90); }, 350); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, stop); b.addEventListener('click', e => { if (e.detail === 0) go(); }); });
}

// ---------- little helpers ----------
let toastT, popT;
function toast(m, ms = 2800) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function pop(h, p = '', ms = 1900) { $('#pop').innerHTML = `<h2>${esc(h)}</h2>${p ? `<p>${esc(p)}</p>` : ''}`; clearTimeout(popT); popT = setTimeout(() => { $('#pop').innerHTML = ''; }, ms); }
function tip(m) { const t = $('#tip'); if (t.textContent !== m) t.textContent = m; }
function screen(html, shade = true) { ui.innerHTML = html; ui.classList.toggle('shade', shade && !!html); ui.scrollTop = 0; }
const click = (sel, fn) => ui.querySelectorAll(sel).forEach(b => b.addEventListener('click', e => { sfx('click'); fn(b, e); }));
const rel = n => n === 0 ? 'E' : n > 0 ? '+' + n : '' + n;
function cheer(n) {
  const par = S.course.holes[S.state.hole].par, d = n - par; if (n === 1) { pop('Hole in one!', pickOne(['The crowd goes bananas!', 'Somebody frame that ball!', 'Are you a wizard?'])); sfx('ace'); return; }
  const [h, p] = d <= -2 ? ['Eagle!', 'Screeee! That means great.'] : d === -1 ? ['Birdie!', 'Tweet tweet, show-off.'] : d === 0 ? ['Par-ty time!', 'Right on the money.'] : d === 1 ? ['Bogey!', 'Ew. Get a tissue.'] : d === 2 ? ['Double bogey!', 'Get two tissues.'] : [pickOne(['Finally!', 'You got there!', 'Scenic route!']), `${n} strokes of pure adventure.`]; pop(h, p); sfx(d <= 0 ? 'win' : 'cup');
}

// ---------- screens ----------
let attractN = Math.random() * COURSES.length | 0;
function attract() { const c = COURSES[attractN++ % COURSES.length]; game.attract(c, { park: 1, wizard: 3, snack: 1, sea: 2, space: 0, monster: 4 }[c.id]); }
function home() {
  S = null; hud.hidden = true; game.idle(); music(null); if (game.mode !== 'attract') attract(); document.title = 'Goofy Golf';
  screen(`<div class="home"><h1 class="logo">Goofy<br><span>Golf</span></h1><div class="menu">
    <button class="me" id="who"><img src="${avatar(me.skin)}" alt=""><div><b>${esc(me.name)}</b><span>${esc(skinById(me.skin).name)} is your ball</span></div><em>Change</em></button>
    <button class="btn pink" id="solo">Play</button>${OFFLINE ? '' : '<button class="btn" id="online">Play online with friends</button>'}<button class="btn sea" id="pass">Same device, 2 to 6 players</button>
    <div class="row"><button class="btn plain small" id="board">High scores</button><button class="btn plain small" id="how">Settings &amp; help</button></div></div></div>`, false);
  click('#who', () => profile(home)); click('#solo', () => courses(c => startLocal(c, [me]))); click('#pass', passPlay); click('#online', () => online()); click('#board', () => board()); click('#how', () => settings(home));
}
const head = (t, x = 'Close') => `<div class="head"><h2>${t}</h2><button class="x" id="x" aria-label="${x}">✕</button></div>`;
function editor(p, i = '') { return `<label for="nm${i}">Nickname (not your real name)</label><div class="line"><input type="text" id="nm${i}" maxlength="14" autocomplete="off" value="${esc(p.name)}"><button class="btn plain small" id="dice${i}">Surprise me</button></div><div class="skins">${SKINS.map(s => `<button data-s="${s.id}" class="${s.id === p.skin ? 'on' : ''}" aria-label="${s.name}"><img src="${avatar(s.id)}" alt=""></button>`).join('')}</div>`; }
function wireEditor(p, i = '') { const n = ui.querySelector('#nm' + i); n.addEventListener('input', () => { p.name = n.value.trim() || p.name; }); click('#dice' + i, () => { n.value = p.name = sillyName(); }); click('.skins button', b => { p.skin = b.dataset.s; ui.querySelectorAll('.skins button').forEach(q => q.classList.toggle('on', q === b)); sfx('squeak'); }); }
function profile(back) { screen(`<div class="panel">${head('Who are you today?')}${editor(me)}<div class="actions"><button class="btn pink" id="ok">Looking good</button></div></div>`); wireEditor(me); const done = () => { store.set('me', me); back(); }; click('#ok', done); click('#x', done); }
const cards = on => `<div class="cards">${COURSES.map(c => `<button class="card ${on === c.id ? 'on' : ''}" data-c="${c.id}" style="--c:${{ park: '#c81f5d', wizard: '#0f6f5d', snack: '#c8401f', sea: '#087f92', space: '#5b3be0' }[c.id] || '#4636b8'};--c2:${c.color2}"><img src="${IMG(c.id)}" alt="" loading="lazy"><div><h3>${c.name}</h3><p>${c.tag}</p><small>6 holes · par ${parOf(c)}${store.get('best.' + c.id) ? ` · your best ${store.get('best.' + c.id)}` : ''}</small></div></button>`).join('')}</div>`;
function courses(fn, title = 'Pick a course') { screen(`<div class="panel wide">${head(title)}${cards()}</div>`); click('.card', b => fn(courseById(b.dataset.c))); click('#x', home); }
function passPlay() {
  const list = store.get('gang', null) || [{ name: me.name, skin: me.skin }, { name: sillyName(), skin: SKINS.find(s => s.id !== me.skin).id }]; list[0] = { ...me };
  const draw = () => { screen(`<div class="panel">${head('Who is playing?')}<p class="note">Share one phone, tablet or computer. Everyone tees off, then the ball farthest from the hole plays next. The best score on a hole tees off first on the next one.</p><div class="golfers">${list.map((p, i) => `<div><img src="${avatar(p.skin)}" alt="">${esc(p.name)}<span><button class="btn plain small" data-e="${i}">Edit</button> ${list.length > 2 && i ? `<button class="btn plain small" data-r="${i}" aria-label="Remove ${esc(p.name)}">✕</button>` : ''}</span></div>`).join('')}</div><div class="actions">${list.length < 6 ? '<button class="btn plain" id="add">Add golfer</button>' : ''}<button class="btn pink" id="go">Pick a course</button></div></div>`);
    click('[data-e]', b => { const p = list[+b.dataset.e]; screen(`<div class="panel">${head('Golfer ' + (+b.dataset.e + 1))}${editor(p)}<div class="actions"><button class="btn pink" id="ok">Done</button></div></div>`); wireEditor(p); click('#ok,#x', () => { store.set('gang', list); draw(); }); }); click('[data-r]', b => { list.splice(+b.dataset.r, 1); draw(); }); click('#add', () => { list.push({ name: sillyName(), skin: (SKINS.find(s => !list.some(p => p.skin === s.id)) || SKINS[0]).id }); draw(); });
    click('#go', () => { store.set('gang', list); courses(c => startLocal(c, list)); }); click('#x', home); }; draw();
}
function settings(back, inGame) {
  const seg = (k, o) => `<div class="seg">${o.map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${String(prefs[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  screen(`<div class="panel">${head(inGame ? 'Paused' : 'Settings & help')}
    <div class="set"><div>Putting style<span>${prefs.style === 'swing' ? 'Roll the ball back, then flick up through it. Crooked flicks go crooked!' : 'Pull the big ball back, then let go.'}</span></div>${seg('style', [['pull', 'Pull'], ['swing', 'Arcade swing']])}</div>
    <div class="set"><div>Sounds</div>${seg('sound', [[true, 'On'], [false, 'Off']])}</div><div class="set"><div>Music</div>${seg('music', [[true, 'On'], [false, 'Off']])}</div>
    ${desk ? `<div class="keys">${keyRows()}</div>` : ''}<p class="note"><b>Aim:</b> drag anywhere on the course, or use the left and right arrow keys. Drag up or down to tilt the view. Pinch or scroll to zoom.</p><p class="note"><b>Putt:</b> use the big ball at the bottom, pull straight from your golf ball, or hold the space bar and release.</p><p class="note"><b>Tricks:</b> some holes have ramps to turn, fans to steer or balloons to pop before you putt. If a big pink button appears while the ball is moving, tap it! Stuck? Press Hint.</p><p class="note"><b>Rules:</b> lowest score wins. Falling off costs one extra stroke. ${LIMIT} strokes is the most you can get on a hole.</p>
    <div class="actions">${inGame ? '<button class="btn pink" id="ok">Keep playing</button><button class="btn plain" id="quit">Quit game</button>' : '<button class="btn pink" id="ok">Got it</button>'}</div></div>`);
  click('.seg button', b => { const v = b.dataset.v; prefs[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; store.set('prefs', prefs); setAudio(prefs); game.style = prefs.style; settings(back, inGame); }); click('#ok,#x', back); click('#quit', quit);
}
function quit() { net?.close(); net = null; room = null; clearTimeout(game.after); store.set('seat', null); history.replaceState(null, '', location.pathname); home(); }
const FAKE = 'Nobody yet. Be the first!';
async function board(id = COURSES[0].id, per = 'all', back = home) {
  screen(`<div class="panel">${head('High scores')}<div class="tabs">${COURSES.map(c => `<button data-c="${c.id}" class="${c.id === id ? 'on' : ''}">${c.name}</button>`).join('')}</div>${OFFLINE ? '' : `<div class="tabs"><button data-p="all" class="${per === 'all' ? 'on' : ''}">All time</button><button data-p="week" class="${per === 'week' ? 'on' : ''}">This week</button></div>`}<ol class="board"><p class="note">Counting on our fingers…</p></ol></div>`);
  click('[data-c]', b => board(b.dataset.c, per, back)); click('[data-p]', b => board(id, b.dataset.p, back)); click('#x', back); const el = ui.querySelector('.board'); let rows;
  try { if (OFFLINE) rows = store.get('local.' + id, []); else { const r = await fetch(`/api/leaderboard?course=${id}&period=${per}&pid=${me.pid}`); if (!r.ok) throw 0; rows = (await r.json()).rows; } } catch { el.innerHTML = '<p class="note">The scoreboard is napping. Try again in a moment.</p>'; return; }
  const par = parOf(courseById(id)); el.innerHTML = rows.length ? rows.map((r, i) => `<li class="${r.me ? 'me2' : ''}"><b>${i + 1}</b><img src="${avatar(r.skin)}" alt=""><span class="n">${esc(r.name)}</span><span class="p">${rel(r.strokes - par)}</span><span class="s">${r.strokes | 0}</span></li>`).join('') : `<p class="note">${FAKE}</p>`;
}

// ---------- online ----------
function online(code = '') {
  screen(`<div class="panel">${head('Play online')}<p class="note">Up to 6 golfers, each on their own phone or computer. Everyone tees off, then the ball farthest from the hole plays next.</p><button class="btn pink" id="mk" style="width:100%">Start a new game</button><p style="text-align:center;margin:18px 0 8px">or join a friend</p><div class="line"><input type="text" id="cd" maxlength="4" placeholder="CODE" autocapitalize="characters" autocomplete="off" aria-label="Game code" value="${esc(code)}" style="text-align:center;text-transform:uppercase;letter-spacing:.2em"><button class="btn" id="jn">Join</button></div><button class="me" id="who" style="background:var(--soft);margin-top:16px"><img src="${avatar(me.skin)}" alt=""><div><b>${esc(me.name)}</b><span>Playing as</span></div><em>Change</em></button></div>`);
  click('#x', () => { history.replaceState(null, '', location.pathname); home(); }); click('#who', () => profile(() => online(ui.querySelector('#cd')?.value || code))); click('#mk', () => connect({ t: 'create', course: COURSES[0].id })); const j = () => { const c = ui.querySelector('#cd').value.trim().toUpperCase(); if (c.length === 4) connect({ t: 'join', code: c }); else toast('Codes have 4 letters'); }; click('#jn', j); ui.querySelector('#cd').addEventListener('keydown', e => { if (e.key === 'Enter') j(); });
}
function connect(first, seat) { net?.close(); net = new Net(onNet); if (seat) { net.code = seat.code; net.token = seat.token; } net.open(); if (first) net.send({ ...first, name: me.name, skin: me.skin, pid: me.pid }); toast('Calling the clubhouse…'); }
function onNet(m) {
  if (m.t === 'you') { store.set('seat', { code: m.code, token: m.token, at: Date.now() }); history.replaceState(null, '', '?g=' + m.code); $('#toast').classList.remove('on'); }
  else if (m.t === 'err') { toast(m.msg); if (m.code === 'gone' && store.get('seat')) { store.set('seat', null); if (S || room) { toast('That game has ended.'); quit(); } } if (!room) { net.dead = true; net.ws.close(); net = null; } }
  else if (m.t === 'moved') { toast('You opened this game somewhere else.'); net = null; room = null; home(); }
  else if (m.t === 'offline') toast('Lost the signal. Reconnecting…'); else if (m.t === 'toast') toast(m.msg);
  else if (m.t === 'aim') { if (m.n === shown.turnNo) game.remoteAim(m); } else if (m.t === 'fr') { if (m.n === shown.turnNo) { tip(''); game.feed(m.f); } }
  else if (m.t === 'emote') { const s = room?.seats.find(q => q.id === m.id); if (s) { toast(`${s.name}: ${EMOTES[m.e] || '…'}`); sfx('pop'); } }
  else if (m.t === 'room') { room = m; if (m.phase === 'lobby') return lobby(); if (!S || S.kind !== 'net' || (m.match.hole === 0 && m.match.turnNo === 1 && shown.turnNo !== 1)) begin('net', courseById(m.match.course), m.match.players, [net.id]);
    if (m.phase === 'final' && shown.phase === 'final') { S.state = m.match; if (m.ranks) finalScreen(); return; }
    if (lastEnd && m.match.turnNo === lastEnd.n && m.match.turn === net.id && game.mode !== 'aim') return net.send(lastEnd); const st = m.match; if (st.turnNo === shown.turnNo && st.phase === shown.phase) { S.state = st; strip(); if (st.phase === 'score') card(); return; }
    game.whenSettled(() => { if (room === m || room?.match?.turnNo === st.turnNo) apply(room.match); }); }
}
function lobby() {
  S = null; hud.hidden = true; if (game.mode !== 'attract') attract(); const host = room.host === net.id, link = location.origin + '/?g=' + room.code;
  screen(`<div class="panel wide" style="max-width:760px">${head('Your game code', 'Leave game')}<div class="code">${room.code}</div><div class="actions" style="margin:4px 0 14px"><button class="btn sea" id="sh">Invite friends</button></div><div class="golfers">${room.seats.map(s => `<div class="${s.on ? '' : 'off'}"><img src="${avatar(s.skin)}" alt="">${esc(s.name)}<span>${s.id === room.host ? 'Host' : ''}${s.id === net.id ? ' You' : ''}</span></div>`).join('')}</div>${host ? `<label>Course</label>${cards(room.course)}<div class="actions"><button class="btn pink" id="go">Tee off${room.seats.length < 2 ? ' alone' : ''}</button></div>` : `<p class="note">Playing <b>${courseById(room.course).name}</b>. Waiting for the host to tee off…</p>`}</div>`);
  click('#x', quit); click('.card', b => net.send({ t: 'course', course: b.dataset.c })); click('#go', () => net.send({ t: 'start' })); click('#sh', async () => { const d = { title: 'Goofy Golf', text: `Play Goofy Golf with me! Code: ${room.code}`, url: link }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(link); toast('Link copied. Send it to a friend!'); } } catch (e) { if (e.name !== 'AbortError') toast(`Share this code: ${room.code}`); } });
}

// ---------- playing ----------
function startLocal(course, list) { const ps = list.map((p, i) => ({ id: 'p' + i, name: p.name, skin: p.skin, pid: i ? me.pid + ':' + p.name.toLowerCase().replace(/[^a-z0-9]/g, '-') : me.pid })); begin('local', course, ps, ps.map(p => p.id)); S.match = new Match(course.id, course.holes.map(h => h.par), ps, ps.length > 1 ? { away: p => game.toCup(p) } : {}); getRound(); apply(S.match.state()); }
function begin(kind, course, players, mine) { S = { kind, course, players, mine }; shown = { hole: -1, turnNo: -1, phase: '' }; lastEnd = null; unlock(); music(course.music); }
async function getRound() { if (OFFLINE || !S || S.round || S.kind !== 'local') return; const s = S; try { const r = await fetch('/api/round', { method: 'POST', body: JSON.stringify({ course: s.course.id }) }); if (r.ok) s.round = (await r.json()).id; } catch { /* retried on the next hole */ } }
function strip() {
  const st = S.state, h = S.course.holes[st.hole], p = cur(); $('#hole b').textContent = h.name; $('#hole span').textContent = `Hole ${st.hole + 1} of 6 · par ${h.par}${p ? ` · ${p.strokes ? `${p.strokes} stroke${p.strokes > 1 ? 's' : ''} so far` : 'first putt'}` : ''}`;
  $('#strip').innerHTML = multi() ? st.players.map(q => `<div class="${q.id === st.turn ? 'on' : ''} ${q.left || (S.kind === 'net' && room?.seats.find(s => s.id === q.id)?.on === false) ? 'off' : ''}"><img src="${avatar(q.skin)}" alt=""><span>${esc(q.name)}</span><b>${q.done ? '⛳' : ''}${q.strokes}</b></div>`).join('') : ''; $('#hint').hidden = !h.tip; $('#bEmote').hidden = S.kind !== 'net' || !multi();
}
function apply(st) {
  if (!S) return; S.state = st; const newHole = st.phase === 'play' && st.hole !== shown.hole; const session = S; shown = { hole: st.phase === 'play' ? st.hole : shown.hole, turnNo: st.turnNo, phase: st.phase }; game.update(st.players);
  if (st.phase === 'score') { game.idle(); strip(); return card(); } if (st.phase === 'final') { game.idle(); hud.hidden = true; return finish(); }
  hud.hidden = false; screen('', false); const go = () => { if (S !== session || shown.phase !== 'play') return; const cu = S.state, p = cur(); if (!p) return; const mine = S.mine.includes(p.id); strip(); game.turn(p.id, mine); knobs(mine); game.h.fx(p.pos?.fx); $('#knob').style.backgroundImage = `url(${avatar(p.skin, 192)})`; if (multi()) { const you = mine && S.kind === 'net', again = lastTurn === p.id && p.strokes > 0; lastTurn = p.id; pop(you ? (again ? 'You again!' : 'Your turn!') : again ? `${p.name} again!` : `${p.name}'s turn`, !p.strokes ? 'Tee off!' : st.players.filter(q => !q.done).length > 1 ? 'Farthest from the hole' : 'Last one still playing', 1700); if (mine) sfx('turn'); } tip(mine ? (shots < 3 ? (desk ? 'Aim with ← →, hold Space for power, then let go!' : prefs.style === 'swing' ? 'Drag the course to aim. Roll the big ball back, then flick up!' : 'Drag the course to aim. Pull the big ball back and let go!') : '') : `${p.name} is lining it up…`); void cu; };
  if (newHole) { getRound(); const h = S.course.holes[st.hole]; game.load(S.course, st.hole, st.players); knobs(); game.h.fx(null); strip(); $('#pad').classList.remove('on'); tip(''); pop(h.name, h.joke, 3200); game.intro(() => { $('#pop').innerHTML = ''; go(); }); } else go();
}
function card() {
  const st = S.state, H = S.course.holes, upto = st.hole; const cell = (s, i) => s === undefined ? '' : s === 1 ? '<i class="good ace">1</i>' : s < H[i].par ? `<i class="good">${s}</i>` : s;
  const last = upto === 5; screen(`<div class="panel">${head(multi() ? 'Scorecard' : `${st.players[0].scores[upto]} on ${H[upto].name}`, 'Menu')}<table><thead><tr><th>Hole</th>${H.map((h, i) => `<th>${i + 1}<br>par ${h.par}</th>`).join('')}<th>All</th></tr></thead><tbody>${[...st.players].sort((a, b) => total(a) - total(b)).map(p => `<tr><td><div class="who"><img src="${avatar(p.skin)}" alt=""><span>${esc(p.name)}</span></div></td>${H.map((_, i) => `<td>${cell(p.scores[i], i)}</td>`).join('')}<td>${total(p)}</td></tr>`).join('')}</tbody></table>${last ? '' : `<p class="note">Next up: <b>${H[upto + 1].name}</b>. ${H[upto + 1].joke}</p>`}<div class="actions"><button class="btn pink" id="nx">${last ? 'See who won' : 'Next hole'}</button></div></div>`);
  click('#nx', () => { if (S.kind === 'net') net.send({ t: 'next' }); else { S.match.next(); apply(S.match.state()); } }); click('#x', () => settings(() => shown.phase === 'score' ? card() : screen('', false), true));
}
async function finish() {
  const st = S.state, c = S.course; sfx('ace'); const mine = st.players.filter(p => S.mine.includes(p.id)); const m0 = S.kind === 'local' ? mine[0] : mine[0]; if (m0) { const b = store.get('best.' + c.id); const t = total(m0); S.pb = !b || t < b; if (S.pb) store.set('best.' + c.id, t); } finalScreen(); if (S.kind === 'local') submit(S);
}
async function submit(s) {
  s.save = 'busy'; s.ranks = {}; if (OFFLINE) { const k = 'local.' + s.course.id, rows = store.get(k, []); for (const p of s.state.players) rows.push({ name: p.name, skin: p.skin, strokes: total(p) }); rows.sort((a, b) => a.strokes - b.strokes); store.set(k, rows.slice(0, 30)); s.save = 'local'; return S === s && finalScreen(); }
  await getRound(); try { for (const p of s.state.players) { if (s.sent?.[p.id]) continue; const r = await fetch('/api/scores', { method: 'POST', body: JSON.stringify({ round: s.round, name: p.name, skin: p.skin, pid: s.players.find(q => q.id === p.id).pid, holes: p.scores }) }); if (!r.ok) throw 0; s.ranks[p.id] = (await r.json()).rank; (s.sent ||= {})[p.id] = 1; } s.save = 'ok'; } catch { s.save = 'fail'; } if (S === s && shown.phase === 'final') finalScreen();
}
function finalScreen() {
  const st = S.state, c = S.course, ps = st.players.filter(p => !p.left).sort((a, b) => total(a) - total(b)), par = parOf(c), w = ps[0]; if (!w) return quit(); const ranks = S.kind === 'net' ? room?.ranks : S.ranks, r = ranks?.[S.kind === 'net' ? net?.id : 'p0'], host = S.kind === 'net' && room?.host === net?.id;
  const place = p => 1 + ps.filter(q => total(q) < total(p)).length, order = [ps[1], ps[0], ps[2]].filter(Boolean), tie = ps[1] && total(ps[1]) === total(w); const d = total(w) - par;
  const msg = S.save === 'fail' ? 'We could not reach the leaderboard, so this round is not posted yet.' : r ? `You are number ${r} on the ${c.name} leaderboard!` : S.save === 'local' ? 'Saved to the scores on this device.' : 'Chiselling your score into the leaderboard…';
  screen(`<div class="panel">${head(ps.length > 1 ? (tie ? 'It is a tie!' : `${esc(w.name)} wins!`) : d < 0 ? 'Golf legend!' : d <= 4 ? 'Splendid putting!' : 'What a journey!', 'Home')}<div class="podium">${order.map(p => `<div class="p${Math.min(3, place(p))}"><img src="${avatar(p.skin, 192)}" alt=""><b>${esc(p.name)}</b>${rel(total(p) - par)}<i>${total(p)}</i></div>`).join('')}</div>${ps.slice(3).map(p => `<p class="note">${place(p)}. ${esc(p.name)}: ${total(p)}</p>`).join('')}<p style="text-align:center;font-size:18px">${S.pb ? '<b>New personal best!</b> ' : ''}${msg}</p><div class="actions">${S.save === 'fail' ? '<button class="btn" id="re">Try posting again</button>' : ''}${S.kind === 'net' && !host ? '<p class="note">Waiting for the host to start another round…</p>' : '<button class="btn pink" id="ag">Play again</button>'}<button class="btn plain" id="lb">High scores</button><button class="btn plain" id="hm">Home</button></div>${host ? `<div style="margin-top:18px">${cards(room.course)}</div>` : ''}</div>`);
  click('#re', () => submit(S)); click('#ag', () => { if (S.kind === 'net') net.send({ t: 'start' }); else courses(q => startLocal(q, S.players)); }); click('#lb', () => board(c.id, 'all', S.kind === 'net' ? finalScreen : home)); click('#hm,#x', quit); click('.card', b => net.send({ t: 'course', course: b.dataset.c })); }

// ---------- HUD ----------
const tap = (id, fn) => $(id).addEventListener('click', e => { sfx('click'); e.currentTarget.blur(); fn(e.currentTarget); });
tap('#hint', () => toast(S?.course.holes[S.state.hole].tip || '', 6500)); $('#act').addEventListener('pointerdown', e => { e.preventDefault(); game.act(); }); $('#act').addEventListener('click', e => { if (e.detail === 0) game.act(); });
tap('#bMenu', () => settings(() => screen('', false), true)); tap('#bOver', () => { game.over = !game.over; $('#bOver').classList.toggle('on', game.over); }); setInterval(() => $('#bOver').classList.toggle('on', !!game.over), 300);
$('#emotes').innerHTML = EMOTES.map((e, i) => `<button data-e="${i}">${e}</button>`).join(''); tap('#bEmote', () => { $('#emotes').hidden = !$('#emotes').hidden; }); $('#emotes').addEventListener('click', e => { const i = e.target.dataset.e; if (i !== undefined) { net?.send({ t: 'emote', e: +i }); $('#emotes').hidden = true; } });
if ('wakeLock' in navigator) { let lock; const get = async () => { try { if (S && !document.hidden && (!lock || lock.released)) lock = await navigator.wakeLock.request('screen'); } catch { /* not allowed */ } }; setInterval(get, 15000); }

if (desk) setDesk();
// ---------- boot ----------
window.__goofy = { startLocal: (id, list) => startLocal(courseById(id), list || [me]), get S() { return S; }, apply, courses: COURSES };
(async () => {
  await Promise.race([Promise.all([document.fonts.load('60px "Lilita One"'), document.fonts.load('700 20px Nunito'), document.fonts.load('900 20px Nunito')]).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  const g = OFFLINE ? null : new URLSearchParams(location.search).get('g'), seat = store.get('seat'); home(); if (g && seat && seat.code === g.toUpperCase() && Date.now() - seat.at < 3 * 36e5) connect(null, seat); else if (g) online(g.toUpperCase().slice(0, 4));
})();
