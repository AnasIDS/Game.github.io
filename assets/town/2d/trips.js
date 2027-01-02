/* Leaving the street: the garage, the train to the seaside and its shops, stories and the kitchens inside the city. */
'use strict';
/* ---------- the garage ---------- */
let rideTurn = 0, rideT = 0, rideHop = 0, rideSeen = '';
const FEEL = { boy: ['bicycle', 'sport', 'motor', 'jeep', 'quad', 'tractor', 'scooter', 'boat', 'car'], girl: ['scooter', 'bicycle', 'car', 'jeep', 'motor', 'quad', 'sport', 'boat', 'tractor'] };
const ridePaint = k => G.paint[k] || (k === 'car' ? G.car : RIDES[k].col || '#2c8780');
function garage(sel, hello) {
  if (sel) rideNames(sel).forEach(im);
  const beach = MAP.id === 'beach', L = Object.keys(RIDES).filter(k => !RIDES[k].npc).filter(k => beach ? RIDES[k].rare : !RIDES[k].rare).sort((a, b) => FEEL[G.gender].indexOf(a) - FEEL[G.gender].indexOf(b)); for (const k of G.rides) if (!L.includes(k)) L.push(k); sel = sel || (beach ? L[0] : G.ride); const r = RIDES[sel], has = G.rides.includes(sel);
  sheet(`<h2>${PLACE_NAMES[beach ? 'kites' : 'garage']}</h2><div class="gar"><div class="stand"><canvas id="rideCv" width="640" height="440"></canvas><b>${r.name}</b><div class="cols">${COLORS.map(q => `<button data-paint="${q}" data-k="${sel}" style="--c:${q}" aria-label="لَوْنٌ" aria-pressed="${ridePaint(sel) === q}"></button>`).join('')}</div>${r.water ? (has ? '<p class="small">نُقْرَةٌ عَلَى الْمَاءِ فِي الْبُحَيْرَةِ تُحَرِّكُ الْقَارِبَ</p>' : `<button class="btn${r.price > G.coins ? ' soft poor' : ''}" data-ridebuy="${sel}">أَشْتَرِي ${Me.coin(1, 26)} ${ar(r.price)}</button>`) : has ?(G.ride === sel ? `<button class="btn" disabled>مَرْكَبَتِي الْآنَ</button>` : `<button class="btn" data-rideuse="${sel}">أَرْكَبُ</button>`) : `<button class="btn${r.price > G.coins ? ' soft poor' : ''}" data-ridebuy="${sel}">أَشْتَرِي ${Me.coin(1, 26)} ${ar(r.price)}</button>`}</div>
    <div class="dir rides">${L.map(k => `<button data-ride="${k}" class="${k === G.ride ? 'mine' : !G.rides.includes(k) && RIDES[k].price > G.coins ? 'poor' : ''}" aria-pressed="${k === sel}"><canvas data-rk="${k}" width="220" height="150"></canvas><b>${RIDES[k].name}</b><em>${G.rides.includes(k) ? svg('i-check') : svg('i-coin') + ar(RIDES[k].price)}</em></button>`).join('')}</div></div>`, 'wide');
  document.querySelectorAll('[data-rk]').forEach(e => { const k = e.dataset.rk; paintWhenHere(e, k, .55, () => { const z = clamp(168 / ART[k].w, 1.05, 1.5); c.save(); c.translate(110, 108); c.scale(z, z); drawRide(k, ridePaint(k), 0, 0, .55, {}); c.restore(); }); }); showRide = sel; if (rideSeen !== sel + ridePaint(sel)) { if (rideSeen.startsWith(sel + '#')) rideSpark = 0; else rideIn = 0; rideSeen = sel + ridePaint(sel); rideHop = .7; } if (hello) { speak(U.garageHello); line(U.garageHello); }
}
const rideShot = k => ridePic(k, ridePaint(k), .55).toDataURL();
/* the turntable turns by itself, and a finger can spin it: it keeps going and slows to its own pace */
let showRide = null, rideAng = .5, rideSpin = .7, rideDrag = null, rideIn = 1, rideSpark = 9, PLINTH = null; const GARX = {};
function plinth() {
  if (PLINTH) return PLINTH; PLINTH = document.createElement('canvas'); PLINTH.width = 640; PLINTH.height = 440; const g = PLINTH.getContext('2d');
  const oval = (y, rx, ry, f) => { g.beginPath(); g.ellipse(320, y, rx, ry, 0, 0, TAU); g.fillStyle = f; g.fill(); };
  g.save(); g.translate(320, 322); g.scale(1, .36); const sh = g.createRadialGradient(0, 0, 220, 0, 0, 312); sh.addColorStop(0, 'rgba(90,55,20,.4)'); sh.addColorStop(1, 'rgba(90,55,20,0)'); g.fillStyle = sh; g.fillRect(-320, -320, 640, 640); g.restore();
  const side = g.createLinearGradient(50, 0, 590, 0); side.addColorStop(0, '#c79a5c'); side.addColorStop(.3, '#ecd09a'); side.addColorStop(1, '#b98a4e'); oval(304, 270, 94, side); g.fillStyle = side; g.fillRect(50, 288, 540, 16);
  const top = g.createRadialGradient(260, 255, 30, 320, 288, 280); top.addColorStop(0, '#fff6da'); top.addColorStop(.65, '#f7e4b6'); top.addColorStop(1, '#ebcf94'); oval(288, 270, 94, top);
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 6; g.beginPath(); g.ellipse(320, 288, 244, 80, 0, .15, PI - .15); g.stroke(); return PLINTH;
}
function stepGarage(dt) {
  const e = $('#rideCv'); if (!e) return; e.style.touchAction = 'none'; e.style.cursor = 'grab'; rideT += dt; rideHop = max(0, rideHop - dt * 1.6); rideIn = min(1, rideIn + dt * 2.6); rideSpark += dt;
  if (!rideDrag) { rideSpin = lerp(rideSpin, CALM ? .3 : .7, 1 - Math.exp(-dt * 1.6)); rideAng += rideSpin * dt; }
  swap(e, g => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 640, 440); g.drawImage(plinth(), 0, 0); g.translate(320, 285); g.scale(2.7, 2.7); const b = CALM ? 1 : back(rideIn);
    g.globalAlpha = clamp(rideIn * 2.5); drawRide(showRide, ridePaint(showRide), 0, -(1 - b) * 46, rideAng, { id: GARX, roll: rideAng * 58, kid: true, t: rideT, bob: abs(sin(rideHop * 9)) * 12 * rideHop }); g.globalAlpha = 1;
    if (rideSpark < .8) for (let i = 0; i < 9; i++) { const f = rideSpark / .8, a = i * TAU / 9 + .4, r = 34 + ease(f) * 58; g.globalAlpha = 1 - f; g.fillStyle = i % 2 ? '#fff' : ridePaint(showRide); star(cos(a) * r, sin(a) * r * .62 - 34, 8 * (1 - f * .5), f * 3); g.fill(); } g.globalAlpha = 1;
  });
}
addEventListener('pointerdown', e => { if (e.target.id !== 'rideCv') return; rideDrag = { x: e.clientX, t: e.timeStamp, id: e.pointerId }; rideSpin = 0; });
addEventListener('pointermove', e => { if (!rideDrag || e.pointerId !== rideDrag.id) return; const d = (e.clientX - rideDrag.x) * -.016, s = max(.008, (e.timeStamp - rideDrag.t) / 1000); rideAng += d; rideSpin = lerp(rideSpin, clamp(d / s, -9, 9), .5); rideDrag.x = e.clientX; rideDrag.t = e.timeStamp; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (rideDrag && e.pointerId === rideDrag.id) rideDrag = null; });
/* garage, shop and shore buttons give under the finger, and the chosen one springs */
document.addEventListener('pointerdown', e => { const b = e.target.closest?.('[data-ride],[data-paint],[data-rideuse],[data-ridebuy],[data-sell],[data-ring],#tkGo,#tkJar,#tkBack,#shX2'); if (b && !CALM) b.animate([{ scale: 1 }, { scale: .9 }, { scale: 1.06 }, { scale: 1 }], { duration: 300, easing: 'ease-out' }); });

/* ---------- a page of the site opened inside the city: the restaurant, the bakery, stories, jigsaws ---------- */
let FRAME = null; const STORY_PAGE = window.STORY_FILE || 'index.html';
/* every door is the same door: the picture closes on the building, its name waits, and the inside opens */
const through = (f, o = {}) => { sfx.whoosh(); Guide.wipe(f, o); };
const doorOf = k => ({ label: PLACE_NAMES[k], pic: src(bpic(k)), at: mode === 'map' && PL(k) ? (p => ({ x: clamp(p.x, 0, V.w), y: clamp(p.y + 40, 0, V.h) }))(screenOf(k)()) : null });
let inside = null; /* told when the page inside is painted */
function openFrame(url, k) {
  if (FRAME) return; closeSheet(); hush(); S.ctx?.suspend(); saveNow(); const s = step(); if (/cooking/.test(url) && MAP.id === 'city') { const nx = G.trip.s[G.trip.at + 1]; if ((s.t === 'cook' || s.t === 'bake') && nx?.t === 'give') url += '&give=1'; }
  through(() => { const f = FRAME = document.createElement('div'); f.id = 'inside'; f.innerHTML = `<iframe title="${PLACE_NAMES[k]}" name="${url.slice(url.indexOf('?')).replace(/&/g, '&amp;')}" src="${url}" allow="autoplay; fullscreen"></iframe>`; document.body.append(f); frameCheck(f); return new Promise(r => { inside = r; setTimeout(r, 7000); }); }, doorOf(k));
}
/* a page that never came (no network) has no way out of its own: the child is brought back to the city */
function frameCheck(f) { setTimeout(() => { if (FRAME !== f || f.ready) return; let here = false; try { here = f.firstChild.contentDocument.scripts.length > 0; } catch (e) {} if (!here) closeFrame(); }, 15000); }
function closeFrame() { if (!FRAME) return; through(() => { FRAME?.remove(); FRAME = null; Me.reload(); S.ctx?.resume(); toMapMode(); }, { label: 'حَيُّ الْخَيْرِ', pic: rideShot(G.ride) }); }
addEventListener('message', e => {
  if (!FRAME || e.source !== FRAME.firstChild.contentWindow || typeof e.data !== 'string') return; const [a, b, x] = e.data.split(':'); if (a !== 'town') return;
  if (b === 'back') closeFrame(); else if (b === 'ready') { FRAME.ready = 1; inside?.(); } else if (b === 'cooked' && /^\w+$/.test(x || '')) didStep('cook', { k: 'c/dish_' + x, n: '' }); else if (b === 'read') didStep('read'); else if (b === 'art' && /^\w+$/.test(x || '')) hangArt(x);
});
/* which story lives where */
const STORY = { library: ['zayd_library'], park: ['yusuf_honesty'], garden: ['layla_patience'], maryam: ['maryam_sharing'], vet: ['omar_kindness'], lake: ['sama_hala_kindness'], bakery: ['sama_zeina'], sara: ['sara_parents'] };
const EXTRA = {
  kitchen: [['هَيَّا نَطْبُخْ!', () => openFrame('cooking.html?in=town', 'kitchen'), 'c/dish_soup']], bakery: [['هَيَّا نَخْبِزْ!', () => openFrame('cooking.html?in=town&place=bakery', 'bakery'), 'p_loaf']],
  shop: [['نَتَسَوَّقُ', () => shop('furn', true), 'f_sofa']], tailor: [['ثِيَابٌ لِي', () => { closeSheet(); Me.open('wear'); }, 'p_shirt']], garage: [['نَخْتَارُ مَرْكَبَةً', () => garage(null, true), 'v_car']], station: [['رِحْلَةٌ إِلَى الشَّاطِئِ', () => ticketSheet(), 'p_ticket']], market: [['دُكَّانِي الصَّغِيرُ', () => { closeSheet(); Me.open('learn'); }, 'p_oldcoin']],
};
/* the stories played by drawn actors have a page each */
const MOVIE = { maryam_sharing: 'story-maryam.html', sara_parents: 'story-sara.html' };
for (const [k, [id]] of Object.entries(STORY)) (EXTRA[k] ||= []).push(['نَقْرَأُ قِصَّةً', () => openFrame(MOVIE[id] ? MOVIE[id] + '?in=town' : STORY_PAGE + '?in=town&story=' + id, k), 's/zl_1_2', 1]);

EXTRA.library.push(['كُلُّ الْقِصَصِ', () => openFrame(STORY_PAGE + '?in=town&view=stories', 'library'), 'c/char_zayd']);

/* ---------- the train to the seaside: seven days of saving ---------- */
const DAYS = 7, DAY = 20, TICKET = DAYS * DAY;
function ticketSheet() {
  const have = Me.coins, saved = Me.st.save || 0, n = min(DAYS, floor(have / DAY)); closeSheet();
  sheet(`<h2>تَذْكِرَةُ الشَّاطِئِ</h2><div class="tick"><img src="${src('p_ticket')}" alt=""><div><p class="talk">${U.ticket}</p><div class="week">${Array.from({ length: DAYS }, (_, i) => `<span class="${i < n ? 'ok' : ''}">${Me.coin(10, 34)}<b>${ar(DAY)}</b><small>${['السَّبْتُ', 'الْأَحَدُ', 'الِاثْنَيْنِ', 'الثُّلَاثَاءُ', 'الْأَرْبِعَاءُ', 'الْخَمِيسُ', 'الْجُمُعَةُ'][i]}</small></span>`).join('')}</div><p><b>${ar(DAYS)} × ${ar(DAY)} = ${ar(TICKET)}</b></p><div class="row">${have >= TICKET ? `<button class="btn" id="tkGo">أَشْتَرِي التَّذْكِرَةَ</button>` : `<span class="need">يَنْقُصُنِي ${ar(TICKET - have)} ${Me.coin(1, 28)}</span>`}<button class="btn soft" id="tkJar">أَدَّخِرُ فِي الْمَحْفَظَةِ${saved ? ` (${ar(saved)})` : ''}</button></div></div></div>`, 'wide'); speak(U.ticket);
}
CLICK_LATE.tkGo = () => Me.deal({ name: 'تَذْكِرَةُ الشَّاطِئِ', price: TICKET, src: src('p_ticket') }, () => ride('beach', 'bstation', U.toBeach)); CLICK_LATE.tkJar = () => { closeSheet(); Me.open('purse'); };
/* the journey: the train crosses the screen, then the new land */
function ride(land, at, say) { closeSheet(); hush(); G.land = land; G.at = at; save();   /* paid: the trip counts even if the game is closed on the way */ mode = 'trip'; document.body.dataset.mode = 'trip'; $('#ui').innerHTML = ''; $('#tl').innerHTML = ''; $('#ticket').innerHTML = ''; TRIP = { t: 0, land, at, say }; ready(['v_loco', 'v_wagon', 'v_wagon_t', 't_' + land, 'b_station', 'b_bstation', 'mebust', 'p_shell1', 'f_tree']); play('water', { v: .2 }); sfx.whoosh(); }
let TRIP = null;
function stepTrip(dt) {
  const q = TRIP, t = q.t += dt, toSea = q.land === 'beach'; c.setTransform(V.d * V.s, 0, 0, V.d * V.s, V.d * V.ox, V.d * V.oy); const pr = clamp(t / 5.5), f = toSea ? pr : 1 - pr, sea = clamp(f * 1.6 - .4), run = 240 * 5.5 * (pr - sin(pr * TAU) * .62 / TAU) + max(0, t - 5.5) * 90, speed = 1 - .62 * cos(pr * TAU);
  paintSky(false, 430, V.L, V.R, V.T); const off = run;
  c.fillStyle = '#4fb3d4'; c.globalAlpha = sea; c.fillRect(V.L, 330, V.R - V.L, 200); c.globalAlpha = 1; for (let i = 0; i < 5; i++) { const w = V.R - V.L + 700, x = V.L - 350 + (((i * 420 - off * .3) % w) + w) % w; c.globalAlpha = 1 - sea; ell(x, 460, 330, 130); c.fillStyle = i % 2 ? '#9ccb7a' : '#8cc06c'; c.fill(); } c.globalAlpha = 1;
  c.fillStyle = mix('#a9cf78', '#f1ddb0', sea); c.fillRect(V.L, 440, V.R - V.L, V.B - 440); const marks = q.marks ??= []; for (let i = 0; i < 8; i++) { const w = V.R - V.L + 500, x = V.L - 250 + (((i * 230 - off) % w) + w) % w; let m = marks[i]; if (!m || x > m.x + 200) m = marks[i] = { sea: sea > .5 }; m.x = x; if (!m.sea) shadow(x, 478, 62, 14, .25); spr(m.sea ? 'p_shell1' : 'f_tree', x, m.sea ? 700 : 480, 0, { h: m.sea ? 46 : 200 + (i % 3) * 40, ay: 1, rot: m.sea || CALM ? 0 : sin(t * 1.4 + i * 2) * .018 }); }
  c.fillStyle = '#8a7a63'; c.fillRect(V.L, 586, V.R - V.L, 34); c.fillStyle = '#6b5a45'; const o = off * 1.6 % 46; for (let x = V.L - o; x < V.R; x += 46) c.fillRect(x, 588, 22, 28); c.fillStyle = '#59646a'; c.fillRect(V.L, 588, V.R - V.L, 7); c.fillRect(V.L, 608, V.R - V.L, 7);
  const x = 130 + sin(t * .8) * 24, hop = q.hop = max(0, (q.hop || 0) - dt * 2.2), jump = CALM ? 0 : abs(sin(hop * 9)) * 26 * hop, b = CALM ? 0 : abs(sin(run / 22)) * 3 * min(1, speed); ['#d3553c', '#f2ab2e', '#5b86c9', '#8a6db5'].forEach((col, i) => { const wx = x - 262 - i * 322; const wy = 612 - (CALM ? 0 : abs(sin(run / 22 + i)) * 3) - (i ? 0 : jump); shadow(wx, 612, 168, 16, .32); spr('v_wagon', wx, wy, 326, { ay: .97, c: col }); if (!i) { c.save(); ell(wx + 4, 498 - (612 - wy), 46, 42); c.clip(); spr('mebust', wx + 4, 540 - (612 - wy), 0, { h: 104, ay: 1 }); c.restore(); } }); shadow(x + 80, 612, 196, 18, .34); spr('v_loco', x + 80, 612 - b, 380, { ay: .97 }); if (!CALM && random() < dt * 9) add({ k: 'steam', x: x + 170, y: 380, vx: -260, vy: -70, life: 1.4, s: 46 }); stepParts(dt); drawParts();
  if ((q.beat = (q.beat || 0) + dt) > .45) { q.beat = 0; play('chop1', { v: .2, rate: .55 }); }
  /* how far the sea is: the city on the left, the beach on the right */
  const p = clamp(t / 5.5), mid = (V.L + V.R) / 2, y = V.T + 110, w = min(340, (V.R - V.L) * .6) / 2;
  c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,250,235,.9)'; c.lineWidth = 22; c.beginPath(); c.moveTo(mid - w + 40, y); c.lineTo(mid + w - 40, y); c.stroke(); c.strokeStyle = '#d9c29a'; c.lineWidth = 10; c.stroke(); const done = (mid - w + 40) + (2 * w - 80) * (toSea ? p : 1 - p); c.strokeStyle = '#ffc62f'; c.beginPath(); c.moveTo(toSea ? mid - w + 40 : mid + w - 40, y); c.lineTo(done, y); c.stroke(); c.restore();
  spr('b_station', mid - w, y, 76); spr('b_bstation', mid + w, y, 76); spr('v_loco', mid + (w - 56) * (2 * (toSea ? p : 1 - p) - 1), y - 6, 62, { flip: !toSea });
  if (t > 5.5 && !q.out) { q.out = 1; through(() => { TRIP = null; parts = []; enterLand(q.land, q.at); toMapMode(q.say); return viewReady(); }, { label: PLACE_NAMES[q.at] }); }
}
/* driving through a gate */
function gate(id) { const to = { toJungle: ['jungle', 'toCity', U.toJungle], toWorks: ['works', 'toCity', U.toWorks], toCity: ['city', MAP.id === 'jungle' ? 'toJungle' : 'toWorks', U.toCity] }[id]; curtain(() => { enterLand(to[0], to[1]); toMapMode(to[2]); return viewReady(); }); }
const curtain = f => through(f, { label: 'هَيَّا بِنَا!' });

/* ---------- treasures of the sea ---------- */
function pickFind(f) {
  FIND.splice(FIND.indexOf(f), 1); G.sand.left--; const [n, v] = SEA[f.k]; mapBurst(f, '#ffe08a', 'star'); floatUp(f.x, f.y, () => spr('p_' + f.k, 0, 0, 0, { h: 40 }));
  if (f.k === 'ring') { sfx.ding(); save(); G.finds.ring = 1; return askRing(); }
  if (!FIND.length && G.sand.left > 0) newFinds();   /* the sea brings the rest of today's */ G.finds[f.k] = (G.finds[f.k] || 0) + 1; save(); sfx.serve(); if (v >= 20) { sfx.win(); sheet(`<img class="hero" src="${src('p_' + f.k)}" alt=""><h2>${n}</h2><p class="talk">مَا شَاءَ اللَّهُ! هَذِهِ قِطْعَةٌ نَادِرَةٌ، يَشْتَرِيهَا ${PLACE_NAMES.finds}.</p>`, 'card'); } line(n); speak(n); ticket();
}
function askRing() { sheet(`<img class="hero" src="${src('p_ring')}" alt=""><div><p class="talk">${U.ringAsk}</p><div class="row col"><button class="btn soft" data-ring="1">${U.ringGood}</button><button class="btn soft" data-ring="0">${U.ringBad}</button></div></div>`, 'card'); readRing(); }
/* the question, then each answer in turn while its button glows */
function readRing() {
  const box = $('#sheet .talk'), live = () => box.isConnected && !$('#sheet').hidden && box.textContent === U.ringAsk, hot = v => document.querySelectorAll('#sheet [data-ring]').forEach(b => b.classList.toggle('hot', b.dataset.ring === v));
  speak(U.ringAsk, () => { if (!live() || !recorded(U.ringGood)) return; hot('1'); speak(U.ringGood, () => { if (!live()) return; hot('0'); speak(U.ringBad, () => hot('')); }); });
}
function ringAnswer(b) { if (b.dataset.ring === '0') { sfx.no(); b.disabled = true; if (!CALM) b.animate([{ translate: '0' }, { translate: '-10px' }, { translate: '10px' }, { translate: '-6px' }, { translate: '0' }], { duration: 380 }); $('#sheet .talk').textContent = U.ringNo; document.querySelectorAll('#sheet [data-ring]').forEach(x => x.classList.remove('hot')); speak(U.ringNo); return; } G.finds.ring = 0; save(); closeSheet(); sfx.win(); Me.earn(15, 'الْأَمَانَةُ'); line(U.ringDone); speak(U.ringDone); }
function sellFinds(hello) {
  if (G.finds.ring) return askRing();
  const L = Object.entries(G.finds).filter(([k, n]) => n && SEA[k]?.[1]), total = L.reduce((s, [k, n]) => s + n * SEA[k][1], 0);
  sheet(`<h2>${PLACE_NAMES.finds}</h2>${L.length ? `<div class="dir">${L.map(([k, n]) => `<button data-sell="${k}"><img src="${src('p_' + k)}" alt=""><b>${SEA[k][0]}</b><em>${svg('i-coin')}${ar(SEA[k][1])}</em><i class="n">${ar(n)}</i></button>`).join('')}</div>` : `<p class="talk">${U.findNone}</p>`}`, 'wide'); if (hello) speak(L.length ? U.findHello : U.findNone);
}
function sell(k) { const from = $(`#sheet [data-sell="${k}"] img`)?.getBoundingClientRect(); if (from && !CALM) { const f = new Image(); f.src = src('p_' + k); f.style.cssText = `position:fixed;z-index:60;pointer-events:none;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;object-fit:contain`; document.body.append(f); f.animate([{ opacity: 1 }, { translate: '0 -90px', scale: 1.15, opacity: 1, offset: .45 }, { translate: '0 -150px', scale: .3, opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => f.remove(); } G.finds[k]--; save(); Me.earn(SEA[k][1], SEA[k][0]); sfx.serve(); sellFinds(); $(`#sheet [data-sell="${k}"] .n`)?.classList.add('pop'); if (!G.finds.ring && !$('#sheet [data-sell]')) speak(U.findNone); }
function rareShop(only, hello) { const L = SANDBOX_CATALOG.filter(q => q.only === only); sheet(`<h2>${PLACE_NAMES[only]}</h2><div class="dir shop">${L.map(q => `<button data-buy="${q.id}"${owned(q) ? ' class="have"' : ''}>${thumb(q.img, shownCol(q))}<b>${q.name}</b><em>${owned(q) ? svg('i-check') : svg('i-coin') + ar(q.price)}</em></button>`).join('')}</div>${only === 'kites' ? `<div class="row"><button class="btn" data-ride="buggy">${RIDES.buggy.name}</button></div>` : ''}`, 'wide'); paintThumbs($('#sheet')); if (hello) speak(U.shopHello); }
/* arriving at the places of the seaside */
/* Every story belongs to a friend, and every friend has a house in the city. The house opens the friend's own card:
   who lives here, how good the friendship is, and the friend's story. at: the place next door where the friend is met and helped */
const FRIENDS = { maryam: { who: 's/fr_maryam', at: 'lantern', hello: 'أَهْلًا بِكُمْ فِي بَيْتِ مَرْيَمَ! هَيَّا نَقْرَأْ قِصَّتَهَا!' } };
const friendHome = k => { const f = FRIENDS[k], say = f.hello; sheet(`<img class="hero" src="${src(f.who)}" alt=""><div><h2>${PLACE_NAMES[k]}</h2>${heartsHTML(f.at)}<p class="talk">${say}</p><button class="tale" data-x="0" data-k="${k}"><img src="assets/stories/${STORY[k][0]}/cover.webp" alt=""><b>${EXTRA[k][0][0]}</b></button></div>`, 'card place friend'); speak(say); };
const SHORE = { maryam: () => friendHome('maryam'), coral: () => rareShop('coral', true), kites: () => rareShop('kites', true), finds: () => sellFinds(true), summer: () => { closeSheet(); Me.open('wear', 'rare'); }, bstation: () => sheet(`<h2>${PLACE_NAMES.bstation}</h2><img class="hero" src="${src('b_bstation')}" alt=""><div class="row"><button class="btn" id="tkBack">نَعُودُ إِلَى الْمَدِينَةِ</button><button class="btn soft" id="shX2">نَبْقَى قَلِيلًا</button></div>`, 'card') };
CLICK_LATE.tkBack = () => ride('city', 'station', U.toCity); CLICK_LATE.shX2 = () => closeSheet();
document.addEventListener('pointerdown', e => { if (e.target.id === 'rideCv') { rideHop = 1; horn(showRide === 'bus' ? .7 : 1); } });
document.addEventListener('pointerdown', () => { if (mode !== 'trip' || !TRIP) return; TRIP.hop = 1; horn(.55); for (let i = 0; i < 5; i++) add({ k: 'steam', x: 300 + rnd(-40, 40), y: 380, vx: rnd(-240, -120), vy: rnd(-160, -80), life: 1.4, s: 55 }); });
