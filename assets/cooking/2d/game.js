/* Flow: home -> order -> gather -> cook (4 steps) -> spell -> serve */
'use strict';
const ROW = { soup: 'omar', pie: 'sara', omelet: 'yusuf', cake: 'layla', bread: 'zayd', loaf: 'yusuf', eid: 'sara', party: 'layla' };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) {} } };
/* child_gender, cooking_stars and cooking_completed are the site's existing keys */
const G = { gender: store.raw('child_gender') === 'boy' ? 'boy' : 'girl', stars: +store.raw('cooking_stars') || 0, done: store.get('cooking_completed', []), best: store.get('cooking_best', {}), stage: 'home', di: 0, si: 0, T: 0, ready: false };
const GENDER = () => G.gender, tx = (b, g) => G.gender === 'boy' ? b : g;
const D = () => DISHES[G.di], who = () => ROW[D().id], AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const ico = (n, cls = '') => `<svg class="${cls}"><use href="#i-${n}"/></svg>`;
const POOL = {}; DISHES.forEach(d => d.ingredients.forEach(g => POOL[bare(g.id)] = g.name));

let mini = null, food = null, tok = 0, jolt = 0, idle = 0, helping = 0, line = '', wrongs = 0, enter = 0, table = 540, tableTo = 540, blur = 0;
let shelf = [];
const shake = v => { if (!CALM) jolt = v; };
/* timers and speech callbacks die when the stage changes */
const later = (fn, ms) => { const k = tok; setTimeout(() => k === tok && fn(), ms); };
const sayThen = (t, fn, cap = 5200, floorMs = 900) => { const k = tok, t0 = performance.now(); let once = false; const go = () => { if (once || k !== tok) return; once = true; setTimeout(() => k === tok && fn(), max(0, floorMs - (performance.now() - t0))); }; speak(t, go); setTimeout(function end() { if (document.hidden) return void setTimeout(end, 1500); go(); }, cap); };
/* locked in the middle of a sentence: it is said again on coming back */
document.addEventListener('visibilitychange', () => { if (!document.hidden && line && G.stage !== 'home') speak(line); });

const TABLE = { home: 540, order: 590, gather: 215, cook: 150, spell: 40, serve: 520 };
/* the last picture of the old scene fades over the new one, so nothing jumps */
const GHOST = document.createElement('canvas'); let ghost = 0;
function keepGhost() { if (!G.ready) return; if (GHOST.width !== cv.width || GHOST.height !== cv.height) { GHOST.width = cv.width; GHOST.height = cv.height; } const g = GHOST.getContext('2d'); g.clearRect(0, 0, GHOST.width, GHOST.height); g.drawImage(cv, 0, 0); ghost = 1; }
function show(stage) {
  keepGhost(); tok++; hush(); G.stage = stage; enter = 0; idle = 0; helping = 0; PTR.down = false; tableTo = TABLE[stage]; if (stage !== 'cook') mini = null;
  for (const id of ['home', 'order', 'spell', 'serve']) $('#' + id).hidden = id !== stage;
  { const r = $('#ribbon'), was = r.hidden; r.hidden = !['home', 'gather', 'cook'].includes(stage); if (was && !r.hidden) anim(r, [{ translate: '0 90px', opacity: 0 }, { translate: '0 0', opacity: 1 }], 380); } Guide.rest(); $('#bHome').innerHTML = stage === 'home' ? `${ico('map')}<b>الْمَدِينَةُ</b>` : `<img src="${DIR}${BAKERY ? 'dish_loaf' : 'tool_pot'}.webp" alt=""><b>${NAME}</b>`; ticket();
}
const anim = (e, frames, ms, o) => { if (e && !CALM) e.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,1.35,.6,1)', fill: 'backwards', ...o }); };
function ticket() {
  const t = $('#ticket'); t.replaceChildren(); if (G.stage === 'home') { t.append(el('b', '', NAME)); return; }
  const im = new Image(); im.src = DIR + `dish_${D().id}.webp`; im.alt = ''; t.append(im);
  if (G.stage === 'gather') { const u = el('ul'); for (const g of D().ingredients) { const got = food.got.includes(bare(g.id)), li = el('li', got ? 'ok' : ''); li.innerHTML = got ? ico('check') : `<img src="${IMG['ing_' + bare(g.id)]?.src || ''}" alt="">`; li.append(g.name); li.onclick = () => speak(g.name); u.append(li); } t.append(u); return; }
  t.append(el('b', '', D().title)); const o = el('ol'), at = { order: 0, cook: 1 + G.si, spell: 5, serve: 6 }[G.stage];
  for (let i = 0; i < 6; i++) o.append(el('li', i < at ? 'ok' : i === at ? 'on' : '')); t.append(o);
}
function words(text) { const p = $('#ribbon p'); if (p.textContent === text) return; p.textContent = text; anim(p, [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], 320); }
function ribbon(text, voice) { words(text); line = voice; }

/* ---------- home ---------- */
const NAME = BAKERY ? 'مَخْبَزُ الْحَيِّ' : 'مَطْبَخُ الْحُرُوفِ', fresh = () => { const n = DISHES.findIndex(d => !G.done.includes(d.id)); return n < 0 ? floor(G.T) % DISHES.length : n; };
function home() {
  show('home'); parts = []; const now = fresh(); $('#menu').replaceChildren(...DISHES.map((d, i) => { const b = el('button', i === now ? 'now' : ''), im = new Image(), s = el('span'); im.src = DIR + `dish_${d.id}.webp`; im.alt = ''; s.innerHTML = [0, 1, 2].map(k => `<svg viewBox="0 0 24 24" class="${k < (G.best[d.id] ?? (G.done.includes(d.id) ? 1 : 0)) ? 'got' : ''}"><use href="#i-star"/></svg>`).join(''); b.append(im, el('b', '', d.title), s); b.onclick = () => { if (!G.ready) return; audio(); sfx.pop(); order(i); }; return b; }));
  requestAnimationFrame(edges);
  const t = 'مَاذَا نُعِدُّ الْيَوْمَ؟ نَخْتَارُ طَبَقًا لَذِيذًا!'; ribbon(t, t); if (G.ready) later(() => speak(t), 300);
}
/* a soft fade on the side of the shelf that has more dishes to slide to */
function edges() { const m = $('#menu'), over = m.scrollWidth - m.clientWidth, at = abs(m.scrollLeft); m.style.setProperty('--fr', over > 4 && at > 4 ? '56px' : '0px'); m.style.setProperty('--fl', over > 4 && at < over - 4 ? '56px' : '0px'); }
$('#menu').addEventListener('scroll', edges, { passive: true }); addEventListener('resize', () => setTimeout(edges, 200));
function setGender(g) { G.gender = g; document.body.dataset.gender = g; }
/* ---------- order ---------- */
function order(i) {
  /* the shelf's pictures are opened while the friend asks, not in the first frame of the shelf */
  setTimeout(() => { for (const k in POOL) IMG['ing_' + k]?.decode?.().catch(() => {}); }, 400);
  G.di = i; const d = D(), cu = d.customer; food = { dish: d, tops: [], got: [], q: [], broth: '#f59e0b' }; show('order'); parts = []; cheer(who());
  const t = tx(cu.orderBoy, cu.orderGirl); line = t; $('#order h2').textContent = cu.name; const p = $('#order p'); p.replaceChildren(); t.split(/[«»]/).forEach((s, i) => p.append(i % 2 ? el('mark', '', s) : s));
  const r = $('#order .replies'); r.replaceChildren(); cu.replies.forEach(a => { const s = tx(a.boy, a.girl), b = el('button', 'btn', s); b.onclick = () => { if (r.dataset.t == tok) return; r.dataset.t = tok; sfx.pop(); cheer(who()); [...r.children].forEach(x => x.classList.add(x === b ? 'chosen' : 'gone')); sayThen(s, gather, 8500); }; r.append(b); });
  later(() => { if (r.dataset.t != tok) speak(t, () => r.firstChild?.classList.add('call')); }, 650);
}
/* ---------- gather: three right items among six ---------- */
/* 0 the first time a dish is cooked, 1 after that, 2 once it has earned three stars */
const level = () => !G.done.includes(D().id) ? 0 : (G.best[D().id] || 0) >= 3 ? 2 : 1;
function gather() {
  const want = D().ingredients.map(g => bare(g.id)), others = Object.keys(POOL).filter(k => !want.includes(k)).sort(() => random() - .5).slice(0, level() ? 6 : 3); /* a dish already cooked has a fuller shelf */
  show('gather'); wrongs = 0; const all = [...want, ...others].sort(() => random() - .5);
  const wide5 = V.wide && all.length > 6; /* a wide screen is short: two rows, not three */
  shelf = all.map((id, i) => ({ id, good: want.includes(id), x: wide5 ? (i % 5 - (i < 5 ? 2 : 1.5)) * 215 : [-250, 0, 250][i % 3], y: wide5 ? (i < 5 ? 330 : 590) : all.length > 6 ? 270 + 230 * Math.floor(i / 3) : i < 3 ? 330 : 590, t: -i * .08, out: 0, no: 0, j: 0 }));
  const gt = d => d.title.replace(/^(\S+)ُ /, '$1ِ '), v = `هَيَّا نَجْمَعُ مُكَوِّنَاتِ ${gt(D())}! ${tx('اِضْغَطْ', 'اِضْغَطِي')} عَلَى كُلِّ مُكَوِّنٍ لِسَمَاعِ اسْمِهِ.`;
  placeShelf(); ribbon(v, v); later(() => { if (!food.got.length && !shelf.some(s => s.j)) speak(v); }, 350);
}
function placeShelf() { const n = shelf.length, five = V.wide && n > 6; shelf.forEach((s, i) => { s.x = five ? (i % 5 - (i < 5 ? 2 : 1.5)) * 215 : [-250, 0, 250][i % 3]; s.y = five ? (i < 5 ? 330 : 590) : n > 6 ? 270 + 230 * Math.floor(i / 3) : i < 3 ? 330 : 590; }); }
addEventListener('resize', () => setTimeout(() => G.stage === 'gather' && placeShelf(), 150));
function grab(s) {
  if (s.out || food.got.length === 3) return; idle = 0; s.j = 1; if (!s.good && ++wrongs >= 2) idle = 9;
  if (s.good) { s.out = .001; food.got.push(s.id); cheer(who()); sfx.tick(food.got.length * 2); burst(s.x, s.y, 10); ticket(); const li = $('#ticket ul')?.children[D().ingredients.findIndex(g => bare(g.id) === s.id)]; if (li) { const q = li.getBoundingClientRect(); s.to = toWorld({ clientX: q.left + q.width / 2, clientY: q.top + q.height / 2 }); li.classList.add('new'); } const all = food.got.length === 3; if (all) tok++; all ? sayThen(POOL[s.id], () => { const t = tx('أَحْسَنْتَ يَا بَطَلُ!', 'أَحْسَنْتِ يَا بَطَلَةُ!'); cheer(who()); sfx.win(); sayThen(t, () => cook(0), 3500); }, 2500) : speak(POOL[s.id]); }
  else { s.tried = true; s.no = 1; sfx.no(); speak(POOL[s.id]); }
}
/* ---------- cook ---------- */
function cook(i) {
  G.si = i; food.lvl = level(); const st = D().steps[i], meta = getActionMeta(st.action, tx); if (st.target === 'pot') food.broth = st.pour; show('cook'); mini = STEP[st.action](st, food); mini.meta = meta; sfx.whoosh();
  ribbon(meta.hint, meta.speak); later(() => speak(meta.speak), 300);
}
function cooked() {
  const m = mini; m.over = true; PTR.down = false; m.up?.(); food.q.push(m.q); sfx.win(); cheer(who()); burst(0, 380, 26, { v: 620, col: ['#ffc93c', '#fff3d6', '#ff9d3a'] }); words(line = m.meta.doneMsg);
  sayThen(m.meta.doneMsg, () => G.si < D().steps.length - 1 ? cook(G.si + 1) : spell(), 8500, 1500);
}
/* ---------- spell ---------- */
let sp = null;
function spell() {
  if (D().id === 'loaf') IMG.dish_loaf = snapshot(food);
  show('spell'); const d = D(), box = $('#spell'); box.classList.remove('won'); wrongs = 0; sp = { at: 0, miss: 0 };
  const w = $('.word'), sl = $('.slots'), ti = $('.tiles'); w.textContent = ''; sl.replaceChildren(...d.letters.map(l => el('i', '', l.ch))); sl.children[0].classList.add('next');
  /* a dish already cooked well gets one or two more look-alike tiles to choose from */
  const extra = []; for (const q of DISHES.flatMap(x => [...x.letters, ...x.distractors]).sort(() => random() - .5)) { if (extra.length >= Math.min(3, Math.max((G.best[d.id] || 0) - 1, (window.Level?.lv ?? 1) - 1))) break; if (![...d.letters, ...d.distractors, ...extra].some(z => z.ch === q.ch)) extra.push(q); }
  const mixd = [...d.letters, ...(window.Level?.lv === 0 ? [] : d.distractors), ...extra].map(l => ({ l, r: random() })).sort((a, b) => a.r - b.r);
  sl.onclick = e => { if (e.target.classList.contains('next')) speak(d.letters[sp.at].speak); };   /* the empty place says which sound it waits for */
  ti.replaceChildren(...mixd.map(({ l }) => { const b = el('button', '', l.ch); tile(b, l); return b; }));
  [...ti.children].forEach((b, i) => anim(b, [{ translate: '0 46px', scale: .4, opacity: 0 }, { translate: '0 0', scale: 1, opacity: 1 }], 360, { delay: 250 + i * 70 })); [...sl.children].forEach((b, i) => anim(b, [{ scale: .3, opacity: 0 }, { scale: 1, opacity: 1 }], 300, { delay: 120 + i * 90 })); anim($('.word'), [{ opacity: 0 }, { opacity: 1 }], 200);
  line = tx(`رَائِعٌ! الْآنَ رَكِّبِ اسْمَ الطَّبَقِ بِالْحُرُوفِ الْعَرَبِيَّةِ: ${d.word}!`, `رَائِعَةٌ! الْآنَ رَكِّبِي اسْمَ الطَّبَقِ بِالْحُرُوفِ الْعَرَبِيَّةِ: ${d.word}!`); later(() => { if (!sp.at && !sp.miss) speak(line); }, 400);
}
/* tap a letter, or drag it onto the word */
function tile(b, l) {
  let s = null; const reset = () => { b.classList.remove('drag'); b.style.transform = ''; };
  b.onpointerdown = e => { audio(); b.dataset.skip = ''; s = { x: e.clientX, y: e.clientY, far: false }; try { b.setPointerCapture(e.pointerId); } catch (_) {} };
  b.onpointermove = e => { if (!s) return; const x = e.clientX - s.x, y = e.clientY - s.y; if (hypot(x, y) > 12) s.far = true; if (s.far) { b.classList.add('drag'); b.style.transform = `translate(${x}px,${y}px) scale(1.1)`; } };
  b.onpointerup = e => { if (!s) return; const far = s.far, at0 = s; s = null; b.dataset.skip = far ? 1 : ''; if (far) { const r = $('.slots').getBoundingClientRect(); reset(); if (e.clientY > r.top - 60 && e.clientY < r.bottom + 40 || hypot(e.clientX - at0.x, e.clientY - at0.y) < 50) put(b, l); } };
  b.onpointercancel = () => { s = null; reset(); };
  b.onclick = () => { if (b.dataset.skip) { b.dataset.skip = ''; return; } put(b, l); };
}
function put(b, l) {
  const d = D(), sl = $('.slots').children; if (G.stage !== 'spell' || sp.at >= d.letters.length || b.classList.contains('used')) return; idle = 0; $('.tiles .hint')?.classList.remove('hint');
  if (l.ch === d.letters[sp.at].ch) {
    flyTile(b, sl[sp.at]); b.classList.add('used'); sl[sp.at].className = 'ok'; sl[sp.at].style.animationDelay = CALM ? '' : '.3s'; sfx.tick(sp.at * 2); sp.at++; sp.miss = 0; $('.word').textContent = d.letters.slice(0, sp.at).map(q => q.ch).join(''); anim($('.word'), [{ scale: 1.22 }, { scale: 1 }], 320, { delay: 280 });
    if (sp.at < d.letters.length) { sl[sp.at].classList.add('next'); speak(l.speak); }
    else { tok++; sayThen(l.speak, () => { $('#spell').classList.add('won'); anim($('#spell'), [{ scale: .94 }, { scale: 1 }], 420); $('.word').textContent = d.word; const q = $('.word').getBoundingClientRect(), at = toWorld({ clientX: q.left + q.width / 2, clientY: q.top + q.height / 2 }); burst(at.x, at.y, 24, { v: 520 }); sfx.win(); cheer(who()); sayThen(d.word, () => sayThen(tx('أَحْسَنْتَ يَا بَطَلُ!', 'أَحْسَنْتِ يَا بَطَلَةُ!'), serve, 3000), 2600, 1300); }, 3000); }
  } else {
    wrongs++; sp.miss++; sfx.no(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); if (sp.miss > 1) sl[sp.at].classList.add('show'); if (sp.miss >= 3) [...$('.tiles').children].find(t => !t.classList.contains('used') && t.textContent === d.letters[sp.at].ch)?.classList.add('hint');
    speak(l.speak, () => G.stage === 'spell' && speak(tx('حَاوِلْ مَرَّةً أُخْرَى يَا بَطَلُ!', 'حَاوِلِي مَرَّةً أُخْرَى يَا بَطَلَةُ!')));
  }
}
/* the chosen letter is seen going to its place */
function flyTile(b, to) { if (CALM) return; const a = b.getBoundingClientRect(), z = to.getBoundingClientRect(), k = b.cloneNode(true); Object.assign(k.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 20, pointerEvents: 'none', transform: '' }); k.className = ''; b.parentNode.append(k); k.animate([{ transform: 'none' }, { offset: .5, transform: `translate(${(z.left + z.width / 2 - a.left - a.width / 2) / 2}px,${(z.top + z.height / 2 - a.top - a.height / 2) / 2 - 60}px) rotate(-10deg) scale(1.2)` }, { transform: `translate(${z.left + z.width / 2 - a.left - a.width / 2}px,${z.top + z.height / 2 - a.top - a.height / 2}px) scale(${z.height / a.height})` }], { duration: 340, easing: 'ease-in-out' }).onfinish = () => k.remove(); }
/* ---------- serve ---------- */
function serve() {
  show('serve'); const d = D(), cu = d.customer, q = [...food.q, clamp(1 - wrongs * .12, .5, 1)], avg = q.reduce((a, b) => a + b) / q.length, n = avg > .93 ? 3 : avg > .75 ? 2 : 1;
  const paid = (G.done.includes(d.id) ? 2 : 6) + n; G.stars += n; if (!G.done.includes(d.id)) G.done.push(d.id); G.best[d.id] = max(G.best[d.id] || 0, n); store.set('cooking_stars', String(G.stars)); store.set('cooking_completed', G.done); store.set('cooking_best', G.best);
  $('.stars').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? 'got' : ''}" style="animation-delay:${1.9 + i * .3}s"><use href="#i-star"/></svg>`).join('');
  line = tx(cu.thanksBoy, cu.thanksGirl); $('#serve p').textContent = line; $('#bNext').innerHTML = `${AT.get('give') ? 'نُوصِلُ الطَّبَقَ إِلَى جِيرَانِنَا' : 'إِلَى الْمَدِينَةِ'} ${ico('go')}`; if (Me.inTown) parent.postMessage('town:cooked:' + d.id, '*');
  later(() => { sfx.serve(); confetti(); cheer(who()); speak(line); }, 1300); for (let i = 0; i < n; i++) later(() => sfx.tick(i * 2 + 2), 1900 + i * 300); Me.earn(paid, (BAKERY ? 'خَبَزْتُ ' : 'طَبَخْتُ ') + d.title);
  for (let i = 0; i < 4; i++) later(() => cheer(who()), 2600 + i * 1500);
}
/* ---------- scene painting ---------- */
const SHADES = {};
function shade(k, stops) { if (SHADES[k]) return SHADES[k]; const e = SHADES[k] = document.createElement('canvas'); e.width = 2; e.height = 256; const q = e.getContext('2d'), g = q.createLinearGradient(0, 0, 0, 256); stops.forEach(s => g.addColorStop(...s)); q.fillStyle = g; q.fillRect(0, 0, 2, 256); return e; }
function room() {
  const vw = V.R - V.L, k = max(vw / 1792, (table + 30 - V.T) / (1008 * .8)), w = 1792 * k, y0 = table + 30 - 1008 * .8 * k, spare = w - vw, x = V.L - spare * (V.wide ? .5 : .12);
  if (blur < .99) c.drawImage(IMG.bg, x, y0, w, 1008 * k); if (blur > .01) { c.globalAlpha = blur < .99 ? blur : 1; c.drawImage(IMG.bg_blur, x, y0, w, 1008 * k); c.globalAlpha = 1; }
  c.drawImage(shade('room', [[0, 'rgba(255,236,190,0)'], [1, 'rgba(120,66,24,.22)']]), V.L, V.T, vw, max(1, table - V.T));
  if (!CALM) for (let i = 0; i < 14; i++) { const f = (G.T * .035 + i * .137) % 1; ell(V.L + vw * ((i * .371 + .06 * sin(G.T * .3 + i)) % 1), lerp(table, V.T, f), 2.2 + i % 3, 2.2 + i % 3); c.fillStyle = `rgba(255,246,205,${sin(f * PI) * .6})`; c.fill(); }
}
function counter() {
  const vw = V.R - V.L, hh = V.B - table + 4, w = max(vw, 1500), h = max(hh, 420); c.fillStyle = 'rgba(70,34,12,.3)'; c.fillRect(V.L, table - 7, vw, 8);
  c.drawImage(IMG.table, -w / 2, table, w, h); c.fillStyle = 'rgba(255,240,205,.55)'; c.fillRect(V.L, table, vw, 5); c.drawImage(shade('top', [[0, 'rgba(90,45,15,.16)'], [.25, 'rgba(90,45,15,0)'], [1, 'rgba(90,45,15,.22)']]), V.L, table, vw, max(1, hh));
}
let homeAt = [];
/* the friend who is touched is the one that hops, and its dish shows itself */
function greet(x) { const f = homeAt.slice().sort((a, b) => abs(a.x - x) - abs(b.x - x))[0]; if (!f) return; cheer(f.k); sfx.pop(); [...$('#menu').children].forEach((b, i) => { if (ROW[DISHES[i].id] === f.k) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 450, iterations: 2 }); }); }
const HAND = { x: 0, y: 0, t: 0, on: null };
const SCENE = {
  home(t) {
    homeAt = []; const all = ['zayd', 'layla', 'omar', 'sara', 'yusuf'], vw = V.R - V.L, n = vw > 1080 ? 5 : 3, ks = n === 5 ? all : ['omar', 'layla', 'sara'], gap = min(vw / n, 330), h = min(gap * 1.42, 430); room();
    ks.forEach((k, i) => homeAt.push({ k, x: (i - (n - 1) / 2) * gap * .97 })); ks.forEach((k, i) => friend(k, (i - (n - 1) / 2) * gap * .97, table + 22 + (k === 'omar' ? 8 : 0), h * (i % 2 ? 1 : .92) * (k === 'omar' ? .8 : 1), t)); counter();
  },
  order(t) {
    room(); const e = back(enter * 1.5), x = V.wide ? (V.R * .56) : 0, h = V.wide ? 620 : 520; friend(who(), lerp(V.R + 260, x, e), table + 24, h * (who() === 'omar' ? .8 : 1), t, { lean: (1 - e) * .15 + (talking() ? sin(t * 9) * .012 : 0) }); counter();
    if (V.wide) { shadow(x + 10, table + 110, 180, 34); spr('tool_board', x, table + 78, 250); const k = back((enter - .7) * 2.2); if (enter > .7) spr('dish_' + D().id, x, table + 68 + beat(sin(t * 2) * 3), 205 * k, { ay: .6 }); }
  },
  gather(t, dt) {
    room(); side(t); counter();
    for (const s of shelf) { s.dim = lerp(s.dim ?? 1, s.tried ? .55 : 1, min(1, dt * 6)); s.t += dt; s.no = max(0, s.no - dt * 2); s.j = max(0, s.j - dt * 3); if (s.out) s.out += dt * 1.5; const a = back(s.t * 2.4); if (s.t < 0 || s.out > 1) continue;
      const bob = s.out ? 0 : beat(sin(t * 2.2 + s.x * .013 + s.y * .02) * 4), press = beat(sin(s.j * PI) * .08);
      const i = IMG['ing_' + s.id], w = 185 * min(1, 1.1 * i.width / i.height), f = ease(s.out), x = lerp(s.x, s.to?.x || 0, f) + sin(s.no * 26) * s.no * 14, y = lerp(s.y, s.to?.y ?? V.T, f) - sin(s.out * PI) * 60, k = a * (1 - f * .7) * (1 + sin(s.j * PI) * .12); if (!s.out) shadow(x, s.y + 74, w * .55 * a * (1 + bob * .006), 22, .4);
      if (s.out && random() < .5) add({ x, y, k: 'star', col: '#ffd84a', s: 8, life: .5, vx: rnd(-60, 60), vy: rnd(-20, 60) }); spr('ing_' + s.id, x, y + 74 + bob - 4, w * k, { ay: 1, a: s.dim, sx: 1 + press, sy: 1 - press }); if (!s.out) { c.save(); c.globalAlpha = clamp(s.t * 3) * (s.tried ? .6 : 1); label(POOL[s.id], x, s.y + 108, 38); c.restore(); } }
    /* stuck: the hand shows a right one */
    if (idle > 7) { const s = shelf.find(s => s.good && !s.out); if (s) hand(s.x + 30, s.y + 40, sin(G.T * 6) > 0); }
  },
  cook(t, dt) { room(); side(t); counter(); c.save(); const e = back(enter * 2); c.translate(0, (1 - e) * 60); c.globalAlpha = clamp(enter * 4); if (!mini.over) { mini.update(dt); if (mini.p !== mini.was) { mini.was = mini.p; idle = 0; if (mini.p > .5 && !mini.cheered) { mini.cheered = 1; cheer(who()); if (V.R - V.L > 1180) for (let i = 0; i < 3; i++) add({ k: 'heart', x: V.R * .74 + rnd(-60, 60), y: table - rnd(180, 300), vy: -90, life: 1.4, s: rnd(14, 22), col: '#e4574b' }); } } if (helping > 0) { helping -= dt; mini.auto(dt); if (helping <= 0 && !PTR.down) mini.up?.(); } } else if (/stir|bake/.test(D().steps[G.si].action) && random() < dt * 6) steam(rnd(-150, 150), 380, 50); const bow = mini.over ? 1 + beat(sin(min(1, (mini.od = (mini.od || 0) + dt) * 2.2) * PI) * .05) : 1; c.translate(0, 440); c.scale(bow, bow); c.translate(0, -440); mini.draw(t); c.restore(); if (mini.p >= 1 && !mini.over) cooked(); if (!mini.over && (mini.now || idle > 2.6) && helping <= 0) { const h = mini.hint(t); if (h) { const k = HAND.on === mini && G.T - HAND.t < .1 ? min(1, dt * 16) : 1; HAND.x = lerp(HAND.x, h.x, k); HAND.y = lerp(HAND.y, h.y, k); HAND.on = mini; HAND.t = G.T; c.globalAlpha = mini.now ? 1 : clamp((idle - 2.6) * 3); hand(HAND.x, HAND.y, h.down); c.globalAlpha = 1; } } },
  spell(t) { room(); counter(); const x = V.short ? V.R * .66 : 0, y = V.short ? 380 : V.wide ? 195 : 290, w = V.short ? 480 : V.wide ? 430 : 560, k = back(enter * 1.6); rays(x, y, w * .85 * k, t); shadow(x, y + w * .3, w * .5, w * .1); spr('dish_' + D().id, x, y + beat(sin(t * 1.7) * 6), w * k, { rot: beat(sin(t * 1.1) * .025) }); if (random() < .12) steam(x + rnd(-60, 60), y - w * .2, 46); },
  serve(t) {
    room(); const f = enter > 1.2, x = V.wide ? V.R * .5 : 0, h = V.wide ? 560 : 430, ty = V.wide ? 0 : -150; tableTo = V.wide ? TABLE.serve : 360; friend(who(), x, table + 24, h * (who() === 'omar' ? .8 : 1), t, { happy: f && t % 5 > 1.6 }); counter();
    const e = ease(enter), w = V.wide ? 400 : 420, y = lerp(V.B + 250, table + 105, e); rays(x, y, w * .7 * e, t); const land = beat(sin(clamp((enter - .75) * 2.6) * PI) * .09), sit = beat(sin(t * 1.8) * 4); shadow(x, y + w * .28, w * .5, w * .1); spr('dish_' + D().id, x, y + sit, w, { sx: 1 + land, sy: 1 - land }); if (f && !CALM) for (let i = 0; i < 5; i++) { const q = max(0, sin(t * 2.6 + i * 1.7)); c.globalAlpha = q; star(x + cos(i * 2.1) * w * .56, y - 30 + sin(i * 2.1) * w * .3, 15 * q, t); c.fillStyle = '#fff6c2'; c.fill(); c.globalAlpha = 1; } if (random() < .12) steam(x + rnd(-60, 60), y - 70, 46); if (f && random() < .06) add({ k: 'heart', x: x + pick([-1, 1]) * rnd(150, 230), y: table - rnd(120, 380), vy: -90, life: 1.6, s: rnd(12, 24), col: pick(['#e4574b', '#f08a9b']) });
  },
};
/* the friend waits behind the counter while you cook */
function side(t) {
  if (V.R - V.L <= 1180) return; const x = V.R * .74, under = x + 110 > V.R - 118 / V.s; /* stay below the corner buttons where they would meet */
  const h = min(330, table - V.T - (under ? 62 / V.s : 10)); const rise = G.stage === 'gather' || (G.stage === 'cook' && G.si === 0) ? (1 - back(enter * 1.3 - .2)) * h : 0; if (h * V.s > 72) friend(who(), x, table + 14 + rise, h * (who() === 'omar' ? .86 : 1), t);
}

let prev = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = clamp((now - prev) / 1000 || 0, 0, .05); prev = now; G.T += dt; enter += dt; if (!PTR.down) idle += dt;
  const k = 1 - Math.pow(.002, dt); table = lerp(table, tableTo, k); blur = lerp(blur, ['cook', 'spell', 'gather'].includes(G.stage) ? 1 : 0, k); jolt = max(0, jolt - dt * 30); for (const h in hop) hop[h] = max(0, hop[h] - dt * 1.1);
  c.setTransform(V.d * V.s, 0, 0, V.d * V.s, V.d * V.ox, V.d * V.oy + sin(now) * jolt * V.d); SCENE[G.stage](G.T, Me.busy || document.getElementById('rpBox') ? 0 : dt); stepParts(dt); drawParts(); if (ghost > 0) { ghost -= dt / (CALM ? .15 : .32); if (ghost > 0) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = ghost * ghost * (3 - 2 * ghost); c.drawImage(GHOST, 0, 0); c.restore(); } } stepAmb();
}

/* ---------- input ---------- */
cv.addEventListener('pointerdown', e => { audio(); const q = toWorld(e); if (!CALM) add({ k: 'ring', x: q.x, y: q.y, s: 46, life: .35, col: 'rgba(255,250,230,.95)' }); if (G.stage === 'gather') { const s = shelf.filter(s => s.t > 0 && !s.out && abs(s.x - q.x) < 115 && q.y > s.y - 110 && q.y < s.y + 135).sort((a, b) => hypot(a.x - q.x, a.y - q.y) - hypot(b.x - q.x, b.y - q.y))[0]; if (s) return void grab(s); } if (PTR.down) return; Object.assign(PTR, { ...q, ox: q.x, oy: q.y, down: true, id: e.pointerId }); if (G.stage !== 'cook' && G.stage !== 'gather') idle = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) {} if (G.stage === 'cook' && !mini.over) { helping = 0; mini.down?.(q); } if (G.stage === 'home' && q.y < table) greet(q.x); if (G.stage === 'order') { cheer(who()); sfx.pop(); if (!talking() && $('#order .replies').dataset.t != tok) speak(line); } if (G.stage === 'serve') { cheer(who()); sfx.pop(); burst(q.x, q.y, 9, { col: ['#e4574b', '#f08a9b', '#ffd84a'] }); } if (G.stage === 'cook' && mini.over) { burst(q.x, q.y, 6, { s: 11 }); sfx.pop(); } });
cv.addEventListener('pointermove', e => { const q = toWorld(e); if (PTR.down && e.pointerId !== PTR.id) return; if (PTR.down) { PTR.x = q.x; PTR.y = q.y; if (G.stage !== 'gather' && (G.stage !== 'cook' || abs(PTR.x - PTR.ox) + abs(PTR.y - PTR.oy) > 60)) idle = 0; if (G.stage === 'cook' && !mini.over) mini.move?.(q); } else cv.style.cursor = G.stage === 'cook' || (G.stage === 'gather' && shelf.some(s => !s.out && abs(s.x - q.x) < 115 && abs(s.y - q.y) < 125)) ? 'pointer' : ''; });
const lift = e => { if (!PTR.down || e.pointerId !== PTR.id) return; PTR.down = false; if (G.stage === 'cook' && !mini.over) mini.up?.(); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
const help = () => { sfx.pop(); idle = 0; if (G.stage === 'cook' && !mini.over) helping = 1.6; if (G.stage === 'gather') { const s = shelf.find(s => s.good && !s.out); if (s) grab(s); } };
addEventListener('keydown', e => { if (e.code === 'Space' && !e.target.closest('button,a,dialog') && ['cook', 'gather'].includes(G.stage)) { e.preventDefault(); audio(); if (!e.repeat) help(); } });
document.querySelectorAll('.say').forEach(b => b.onclick = () => speak(line));
/* the words themselves repeat the instruction too */
document.querySelectorAll('#ribbon, .bubble').forEach(q => q.addEventListener('click', e => { if (G.ready && line && !e.target.closest('.say')) speak(line); }));
const leave = () => Me.inTown ? parent.postMessage('town:back', '*') : location.assign('town.html');
$('#bNext').onclick = () => { sfx.pop(); leave(); }; $('#bAgain').onclick = () => { sfx.pop(); home(); }; $('#bAgain').textContent = 'طَبَقٌ آخَرُ'; /* half a dish is not thrown away by one stray tap: the button asks to be pressed again */
let askedAt = 0; $('#bHome').onclick = e => { sfx.pop(); if (G.stage === 'home') return leave(); if (['gather', 'cook', 'spell'].includes(G.stage) && Date.now() - askedAt > 3000) { askedAt = Date.now(); const bh = e.currentTarget; bh.classList.add('ask'); setTimeout(() => bh.classList.remove('ask'), 3000); bh.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 500, iterations: 4 }); return; } askedAt = 0; e.currentTarget.classList.remove('ask'); home(); };
S.on = localStorage.getItem('friends_sound_v1') !== '0'; $('#bSound use').setAttribute('href', S.on ? '#i-on' : '#i-off'); $('#bSound').setAttribute('aria-pressed', S.on);
$('#bSound').onclick = () => { S.on = !S.on; $('#bSound').setAttribute('aria-pressed', S.on); try { localStorage.setItem('friends_sound_v1', +S.on); } catch (x) {} $('#bSound use').setAttribute('href', S.on ? '#i-on' : '#i-off'); S.on ? sfx.pop() : hush(); };

/* ---------- the hoopoe helps here too ---------- */
const onScreen = (x, y) => ({ x: x * V.s + V.ox, y: y * V.s + V.oy });
Guide.home = () => { if (!G.ready || Me.busy) return null; const s = Guide.el?.offsetWidth || 92, r = $('#ribbon'); if (!r.hidden) { const q = r.getBoundingClientRect(); return { x: q.left - 6, y: q.bottom - s + 4, face: 'r' }; } return innerWidth > 900 && G.stage !== 'spell' ? { x: 14, y: innerHeight - s - 14, face: 'r' } : null; };
Guide.line = speak;
Guide.ask = asked => { if (G.stage === 'spell') { const b = [...document.querySelectorAll('.tiles button')].find(b => !b.classList.contains('used') && b.textContent === D().letters[sp.at]?.ch); if (b) return { at: b, text: asked ? line : '' }; } if (G.stage === 'home') return { at: $('#menu .now'), text: line }; if (G.stage === 'gather') { const s = shelf.find(s => s.good && !s.out); return s && { at: onScreen(s.x, s.y - 40), text: asked ? line : '' }; } if (G.stage === 'order') return { at: $('#order .replies .btn'), text: line }; if (G.stage === 'serve') return { at: $('#bNext'), text: line }; return { text: line }; };
Guide.tap = () => { if (G.stage === 'cook' && !mini.over) help(); Guide.nudge(true); };

/* ---------- start ---------- */
document.title = NAME; Me.mount($('#corner')); Guide.show(true);
addEventListener('me:change', () => Me.st && setGender(Me.g)); Me.boot(() => setGender(Me.g)); home();
loadAll(() => {}).then(async () => { try { await Promise.race([document.fonts.load('700 38px Marhey', 'جزر'), new Promise(r => setTimeout(r, 2500))]); } catch (e) {} G.ready = true; window.READY = true; $('#menu').classList.add('ready'); requestAnimationFrame(frame); if (Me.inTown) requestAnimationFrame(() => parent.postMessage('town:ready', '*')); else Guide.open(); if (G.stage === 'home') { $('#menu').classList.add('ready'); speak(line); } });
