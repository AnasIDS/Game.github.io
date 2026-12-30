/* Flow: start screen, map, visiting places, choices and sentences, errands, directory, shop. */
let mode = 'start'; const BYPLACE = Object.fromEntries(QUESTS.map(q => [q.place, q])), ERR = { now: null }, U = TOWN_UI_PHRASES;
const svg = n => `<svg><use href="#${n}"/></svg>`, ic = (id, i, l) => `<button class="ic" id="${id}" aria-label="${l}">${svg(i)}</button>`, way = (id, i, l) => `<button class="wayout" id="${id}" aria-label="${l}">${i.startsWith('i-') ? svg(i) : `<img src="${src(i)}" alt="">`}<b>${l}</b></button>`, ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), G2 = (k) => U[k + (G.gender === 'boy' ? 'Boy' : 'Girl')];
let lineT; function line(t) { const r = $('#ribbon'); if (!r) return; r.hidden = !t; if (t) r.querySelector('p').textContent = t; clearTimeout(lineT); if (mode !== 'task') lineT = setTimeout(() => { r.hidden = true; }, 2600 + t.length * 55); }
const hintLine = line;
const bump = () => {}; // the coin chip belongs to me.js and updates itself
function sheet(h, cls = '') { const s = $('#sheet'); s.innerHTML = `<div class="page ${cls}">${ic('shX', 'i-x', 'إِغْلَاقٌ')}${h}</div>`; s.hidden = false; }
const closeSheet = () => { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; };

/* ---------- start: the child wakes up at home ---------- */
const siteBack = () => '';
function start() { mode = 'start'; document.body.dataset.mode = 'start'; $('#tl').innerHTML = ''; $('#ticket').innerHTML = ''; $('#ui').innerHTML = ''; CAM.z = Z().go * .8; CAM.x = me.x; CAM.y = me.y - 60; }
function begin() {
  if (!G.seen.kit) { G.seen.kit = 1; if (!G.done.length) { G.roof = G.gender === 'boy' ? '#4a7fb5' : '#c9608f'; G.car = G.paint.car = G.gender === 'boy' ? '#2f6fb0' : '#d9668f'; } for (const k of FIRST[G.gender]) if (!G.own.includes(k)) G.own.push(k); save(); }
  document.body.dataset.gender = G.gender; const back = G.land === 'beach'; reckon(); enterLand(back ? 'beach' : 'city', back && LANDS.beach.place[G.at] ? G.at : back ? 'bstation' : 'home'); if (back) return toMapMode();
  clockSky(); H.open = false; const hi = !G.seen.guide; openHome('bedroom'); G.seen.home = G.seen.guide = 1; if (!G.trip) planTrip(); save(); if (step().t === 'home') return showChest();
  if (hi) { line(U.guideHello); speak(U.guideHello, () => mode === 'home' && setTimeout(() => mode === 'home' && Guide.nudge(true), 500)); } else if (!homeNews()) { const t = dayHello() || G2('homeHello'); line(t); speak(t); }
}

/* ---------- map ---------- */
function toMapMode(say) {
  mode = 'map'; document.body.dataset.mode = 'map'; document.body.classList.remove('dim', 'bare', 'drop'); T = Q = A = null; parts = []; CACHE = {}; closeSheet(); hush();
  $('#tl').innerHTML = MAP.id === 'city' ? way('bHome', 'b_home', 'بَيْتِي') : way('bCity', 'i-map', 'الْمَدِينَةُ');
  $('#ui').innerHTML = `<div id="dock"><button id="bNext" hidden aria-label="الْمَكَانُ التَّالِي"></button>${ic('bAll', 'i-look', 'الْمَدِينَةُ كُلُّهَا')}</div><div id="ribbon" hidden><p></p></div>`; if (MAP.id === 'city' && !G.trip) planTrip(); offerGift();
  ticket(); CAM.follow = true; CAM.want = Z().go; if (reveal()) { G.tour = true; save(); ticket(); sfx.win(); say = cityDone() ? U.cityAll : U.newZone; setTimeout(() => { if (mode === 'map' && !me.path) { CAM.follow = true; CAM.goal = null; CAM.want = Z().go; } }, 4600); } else if (MAP.id === 'city' && cityDone() && !G.seen.all) say = U.cityAll; if (cityDone() && !G.seen.all) { G.seen.all = 1; save(); }
  if (JOY && MAP.id === 'city') { sfx.win(); const t = say; say = U.tripStep; const after = t || goalLine(goal()); setTimeout(() => { JOY = 0; }, 1600); line(say); speak(say, () => { if (mode === 'map' && !me.path) { line(after); speak(after); } }); say = ''; }
  if (say) { line(say); speak(say); } nextBtn();
}
function nextBtn() { const b = $('#bNext'); if (!b) return; const h = nextHTML(); b.hidden = !h; b.innerHTML = h; }
const starsHTML = n => `<span class="st3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">${svg('i-star')}</i>`).join('')}</span>`;
const starSum = () => { const L = ids(MAP.id).filter(hasCh); return [L.reduce((s, id) => s + stars(id), 0), L.length * 3]; };
function ticket() {
  const t = $('#ticket'); if (mode !== 'map') return; if (ERR.now) { const e = ERR.now; t.innerHTML = `<div class="err"><img src="${src(bpic(e.from))}" alt="${PLACE_NAMES[e.from]}">${svg('i-back')}<img src="${src(e.k)}" alt="${e.name}">${svg('i-back')}<img src="${src(bpic(e.to))}" alt="${PLACE_NAMES[e.to]}" class="on"></div>`; return; }
  if (MAP.id === 'city') { t.innerHTML = `<button id="bList" aria-label="رِحْلَتُنَا وَأَمَاكِنُ الْمَدِينَةِ">${helping() ? zoneHTML() : pathHTML()}</button>`; return; }
  const [n, m] = starSum(); t.innerHTML = `<button id="bList" aria-label="دَلِيلُ الْأَمَاكِنِ"><i class="tst">${svg('i-star')}</i><b>${ar(n)} / ${ar(m)}</b></button>`;
}
function visit(k) { if (mode !== 'map') return; if (!PL(k) || landOf(k) !== MAP.id) return; if (!placeOpen(PL(k))) { sfx.no(); line(U.cloudy); speak(U.cloudy); return; } if (me.path) me.stop = nearStop(me, edgeOpen); closeSheet(); if (PLACE_NAMES[k]) speak(PLACE_NAMES[k]); drive(k, () => arrive(k)); }
function arrive(k) {
  if (mode !== 'map' || !$('#sheet').hidden) return; const e = ERR.now, at = PL(k); if (at.gate) return gate(k);
  if (GIFT && !e && GIFT.from === k) return takeGift(); if (e && e.to === k) { ERR.now = null; G.errands++; befriend(k, 'gift'); Me.earn(8, 'تَوْصِيلُ هَدِيَّةٍ'); save(); sfx.win(); mapBurst(at, '#f6c02f', 'star'); mapBurst(at, '#e2566a', 'star'); ticket(); nextBtn(); line(U.errandDone); speak(U.errandDone); return; }
  if (arriveStep(k)) return; if (k === 'home') return goHome(); if (SHORE[k]) return SHORE[k](); speak(placeCard(k));
}
const CH = [['نُسَاعِدُ', 'i-heart', 15], ['نَتَعَلَّمُ الْكَلِمَاتِ', 'i-abc', 12], ['نَقْرَأُ وَنُرَتِّبُ', 'i-list', 18]];
function placeCard(k) {
  const q = BYPLACE[k], n = stars(k), X = EXTRA[k] || [], said = recall(k);
  sheet(`<img class="hero" src="${src(q.who)}" alt=""><div><h2>${q.title}</h2><p class="val">${q.value}</p>${heartsHTML(k)}<p class="talk">${said || q.intro} <button class="ic say in" id="qSay" data-k="${k}" aria-label="اِسْتِمَاعٌ">${svg('i-on')}</button></p><div class="ch3">${CH.map(([t, i, c0], j) => `<button data-ch="${j}" data-k="${k}" class="${j < n ? 'done' : j === n ? 'now' : 'lock'}" ${j > n ? 'disabled' : ''}><i>${svg(j < n ? 'i-star' : i)}</i><b>${t}</b><em>${svg('i-coin')}${ar(j < n ? 5 : c0)}</em></button>`).join('')}</div>${X.length ? `<div class="row extra">${X.map(([t, , p], i) => `<button class="btn soft" data-x="${i}" data-k="${k}"><img src="${src(p)}" alt="">${t}</button>`).join('')}</div>` : ''}</div>`, 'card place'); return said || q.intro;
}
/* coming home and going out: the same door every time */
function goHome() { through(() => { endTask(); T = null; CACHE = {}; if (MAP.id !== 'city') enterLand('city', 'home'); else putMe('home'); G.at = 'home'; H.open = false; openHome(); if (step().t === 'home') return showChest(); if (homeNews()) return; const t = G2('sandbox'); line(t); speak(t); }, { label: PLACE_NAMES.home, pic: src('b_home'), at: mode === 'map' ? doorOf('home').at : null }); }
function leaveHome(then) { through(() => { partFrom(); document.body.classList.remove('bare'); if (MAP.id !== 'city') enterLand('city', 'home'); else putMe('home'); G.at = 'home'; const hi = !G.seen.map; G.seen.map = 1; save(); outside(); toMapMode(hi && !then ? G2('welcome') : ''); then?.(); }, { label: 'حَيُّ الْخَيْرِ', pic: rideShot(G.ride) }); }
function directory() { const L = ids(MAP.id).concat(Object.values(MAP.place).filter(p => p.gate).map(p => p.k)); sheet(`<h2>${{ city: 'الْمَدِينَةُ', jungle: 'الْغَابَةُ', works: 'مَدِينَةُ الْمَصَانِعِ', beach: 'الشَّاطِئُ' }[MAP.id]}</h2>${(([n, m]) => `<p class="sum">${svg('i-star')}<b>${ar(n)}</b><progress max="${m}" value="${n}"></progress></p>`)(starSum())}<button class="btn soft todo" data-todo="1" aria-pressed="false">${svg('i-star')} مَا لَمْ يَكْتَمِلْ</button><div class="dir">${L.filter(k => placeOpen(PL(k))).map(k => `<button data-go="${k}" class="${!hasCh(k) || stars(k) > 2 ? 'full' : ''}${hasCh(k) && stars(k) > 2 ? ' gold' : ''}">${thumb(bpic(k), bcol(k))}<b>${PLACE_NAMES[k]}</b>${hasCh(k) ? starsHTML(stars(k)) : ''}</button>`).join('')}${L.filter(k => !placeOpen(PL(k))).slice(0, 4).map(() => `<button class="shut" disabled aria-label="${U.cloudy}">${CLOUD}</button>`).join('')}</div>`, 'wide'); paintThumbs($('#sheet')); }
const CLOUD = '<svg class="cloud" viewBox="0 0 64 44" aria-hidden="true"><path d="M16 40a13 13 0 0 1-2-26 17 17 0 0 1 32-3 12 12 0 0 1 10 2 14 14 0 0 1-4 27z"/></svg>';
const mineFirst = L => [...L].sort((a, b) => (b.for === G.gender) - (a.for === G.gender) || (!!a.for && a.for !== G.gender) - (!!b.for && b.for !== G.gender));
function shop(tab, hello) { const tabs = TABS.filter(t => t[0] !== 'style'); sheet(`<h2>${PLACE_NAMES.shop}</h2><nav class="stabs">${tabs.map(([k, n, i]) => `<button data-s="${k}" aria-label="${n}" aria-pressed="${k === tab}">${thumb(i, TABCOL[i])}</button>`).join('')}</nav><div class="dir shop">${mineFirst(SANDBOX_CATALOG).filter(q => q.cat === tab && q.price > 0 && !q.only).map(q => `<button data-buy="${q.id}" ${owned(q) ? 'disabled' : ''}>${thumb(q.img, shownCol(q))}<b>${q.name}</b><em>${owned(q) ? svg('i-check') : svg('i-coin') + ar(q.price)}</em></button>`).join('') || '<p>هَؤُلَاءِ الْأَصْدِقَاءُ يَأْتُونَ إِلَى بَيْتِنَا عِنْدَمَا نُسَاعِدُهُمْ.</p>'}</div>`, 'wide'); paintThumbs($('#sheet')); if (hello) speak(U.shopHello); }

/* ---------- first challenge: a helping task, the kind choice, the sentence and the reward ---------- */
const challenge = (k, j) => { closeSheet(); hush(); through(() => { [runTask, runWords, runList][j](k); return picsReady(); }, { label: CH[j][0], pic: src(bpic(k)) }); };
/* the doorway stays shut until the pictures asked for are in, but never for long */
const picsReady = () => new Promise(done => { const end = performance.now() + 2500; (function wait() { if (!loading || performance.now() > end) done(); else setTimeout(wait, 80); })(); });
const toCity = () => through(() => { endTask(); toMapMode(); }, { label: { city: 'حَيُّ الْخَيْرِ', jungle: 'الْغَابَةُ', works: 'مَدِينَةُ الْمَصَانِعِ', beach: 'الشَّاطِئُ' }[MAP.id] });
function runTask(k) { const q = BYPLACE[k]; endTask(); closeSheet(); hush(); mode = 'task'; document.body.dataset.mode = 'task'; beginTask(q); $('#tl').innerHTML = way('bBack', 'i-map', 'الْمَدِينَةُ'); $('#ticket').innerHTML = `<ol>${'<li></li>'.repeat(T.need)}</ol>`; $('#ui').innerHTML = `<div id="ribbon"><p></p></div>`; line(U['hint_' + k]); speak(U['hint_' + k]); }
let dots = -1; function stepDots() { const n = min(T.need, prog()); if (n !== dots || document.querySelectorAll('#ticket li.ok').length !== n) { dots = n; document.querySelectorAll('#ticket li').forEach((l, i) => { if (i < n && !l.classList.contains('ok')) flyStar(null, l); l.classList.toggle('ok', i < n); }); } }
const shuffle = a => { const b = a.map(q => [random(), q]).sort((x, y) => x[0] - y[0]).map(q => q[1]); return b; };
function askChoice() {
  const q = T.q, k = q.place, o = shuffle([['good', U['good_' + k]], ['bad', U['bad_' + k]]]); $('#ui').innerHTML = `<section id="ask"><img class="hero${q.bust ? ' bust' : ''}" src="${src(q.who)}" alt=""><div class="bubble"><button class="ic say" id="aSay" aria-label="اِسْتِمَاعٌ">${svg('i-on')}</button><p>${q.choicePrompt}</p></div><div class="replies">${o.map(([w, t]) => `<button class="btn" data-w="${w}">${t}</button>`).join('')}</div></section>`; document.body.classList.add('dim'); T.o = o; readChoice();
}
function readChoice() { const o = T.o, bs = [...document.querySelectorAll('.replies .btn')], hot = i => bs.forEach((b, j) => b.classList.toggle('hot', i === j)); speak(T.q.choicePrompt, () => { if (!T || !recorded(o[0][1])) return; hot(0); speak(o[0][1], () => { hot(1); speak(o[1][1], () => hot(-1)); }); }); }
function answer(b) { const q = T.q; if (b.dataset.w === 'bad') { b.classList.add('no'); b.disabled = true; sfx.no(); speak(G2('gentleRetry')); return; } document.querySelectorAll('.replies .btn').forEach(x => { x.disabled = true; x.hidden = x !== b; }); b.classList.add('yes'); sfx.win(); confetti(); $('.bubble p').textContent = q.choiceBravo; const t0 = T; speakThen(q.choiceBravo, () => T === t0 && setTimeout(() => T === t0 && askSentence(), 400)); }
function askSentence() { const q = T.q; arrange(q.sentenceWords, q.sentenceFull, () => won(q.place, 0)); }
/* a challenge is finished: its star, coins and, the first time, a present for the home */
function won(k, j) {
  const q = BYPLACE[k], first = stars(k) <= j, n = first ? CH[j][2] : 5, gifts = j ? [] : q.gift.filter(g => !G.own.includes(g)); if (first) { G.ch[k] = j + 1; if (!j && !G.done.includes(q.id)) G.done.push(q.id); } Me.earn(n, PLACE_NAMES[k]); G.own.push(...gifts); save(); confetti(); sfx.win(); const say = j === 2 ? LEARN[k][1] + '!' : j ? wordsAt(k).map(d => d.w).join('، ') : q.sentenceFull, more = j < 2, on = MAP.id === 'city' && didStep('help'); befriend(k, 'help');
  document.body.classList.add('dim'); $('#ticket').innerHTML = ''; $('#ui').innerHTML = `<section id="win"><div class="mine">${Me.svg({ wave: 1, crop: 'bust' })}</div>${starsHTML(stars(k))}<h2 class="${j === 1 ? 'sm' : ''}">${say}</h2><p class="stars">${Me.coin(n >= 10 ? 10 : 5, 52)}<b>+${ar(n)}</b></p>${gifts.length ? `<p>هَدِيَّةٌ جَدِيدَةٌ لِبَيْتِنَا!</p><div class="gifts">${gifts.map(g => `<figure><img src="${src(CAT[g].img)}" alt="">${CAT[g].name}</figure>`).join('')}</div>` : ''}${MAP.id === 'city' && !G.tour && frontier() ? zoneHTML('', [...ORDER()].find(z => zoneIds(z).includes(k))) : on ? pathHTML('joys') : ''}<div class="row"><button class="btn" id="wMap">${on ? 'هَيَّا نُكْمِلُ رِحْلَتَنَا' : 'إِلَى الْمَدِينَةِ'} ${svg('i-go')}</button>${more ? `<button class="btn soft" data-ch="${j + 1}" data-k="${k}">${CH[j + 1][0]}</button>` : ''}</div></section>`; speak(G2('praise'));
}
const endTask = () => { document.body.classList.remove('dim'); Q = A = null; };

/* ---------- one listener for every button ---------- */
const CLICK = {
  bList: () => { sfx.pop(); directory(); }, bHome: goHome, bCity: () => visit(MAP.id === 'beach' ? 'bstation' : 'toCity'), bAll() { sfx.pop(); if (CAM.z > Z().lo * 1.25) { CAM.follow = false; CAM.goal = middle(); CAM.want = Z().lo; } else { CAM.follow = true; CAM.goal = null; CAM.want = Z().go; } }, jNext() { closeSheet(); hush(); goNext(); }, jChest: tapChest, jPut: b => endChest(b.dataset.id), jEnd: () => endChest(), bDeco() { sfx.pop(); deco(true); },
  shX() { closeSheet(); hush(); sfx.pop(); }, qSay: b => speak(b.parentNode.firstChild.data.trim()), lSay: () => Q.need ? speak(U.listIt) : sayRound(), bNext: goNext, aSay: () => readChoice(), bBack: toCity, wMap: toCity,
  bMap: () => leaveHome(), bUndo: undoHome, bCam: photo, bEye() { deco(false); sfx.pop(); },
  bShop() { shop('furn'); }, bSound() { S.on = !S.on; try { localStorage.setItem('friends_sound_v1', +S.on); } catch (x) {} if (!S.on) hush(); soundIcon(); },
  bSky() { G.sky = mode === 'home' ? (G.sky === 'night' ? 'day' : 'night') : { day: 'dusk', dusk: 'night', night: 'day' }[G.sky]; skyIcon(); save(); if (mode === 'map') { const t = G.sky === 'day' ? U.dayMode : G.sky === 'night' ? U.nightMode : ''; if (t) { line(t); speak(t); } } },
};
const soundIcon = () => $('#bSound use')?.setAttribute('href', S.on ? '#i-on' : '#i-off');
const skyIcon = () => { $('#bSky use').setAttribute('href', { day: '#i-sun', dusk: '#i-dusk', night: '#i-moon' }[G.sky]); sideUI(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target.id === 'sheet') { closeSheet(); hush(); } return; } const d = b.dataset; audio();
  if (CLICK[b.id]) return CLICK[b.id](b); if (CLICK_LATE[b.id]) return CLICK_LATE[b.id](b); if (/^t[A-Z]/.test(b.id)) return tool(b.id);
  if (d.go) visit(d.go); else if (d.ch) { endTask(); challenge(d.k, +d.ch); } else if (d.x) { sfx.pop(); EXTRA[d.k][+d.x][1](); } else if (d.l) tapOption(b); else if (d.p) tapLetter(b); else if (d.f) tapShelf(b); else if (d.ring) ringAnswer(b); else if (d.sell) sell(d.sell); else if (d.ride) { sfx.pop(); garage(d.ride); } else if (d.rideuse) { G.ride = d.rideuse; save(); sfx.serve(); garage(d.rideuse); } else if (d.ridebuy) { const k = d.ridebuy; Me.deal({ name: RIDES[k].name, price: RIDES[k].price, src: rideShot(k) }, () => { G.rides.push(k); if (!RIDES[k].water) G.ride = k; save(); garage(k); }); } else if (d.paint) { G.paint[d.k] = d.paint; if (d.k === 'car') G.car = d.paint; save(); sfx.pop(); garage(d.k); } else if (d.s) { shop(d.s); sfx.pop(); } else if (d.buy) { buy(CAT[d.buy], () => CAT[d.buy].only ? rareShop(CAT[d.buy].only) : shop(CAT[d.buy].cat)); } else if (d.w) answer(b); else if (d.i != null) word(b); else if (d.r) { if (!$('#tray').hidden || !H.open) { sfx.pop(); openHome(d.r); line(SPACES[d.r].name); } } else if (d.t) { H.tab = d.t; sfx.pop(); select(null); fillShelf(); } else if (d.c && b.closest('.cols') && H.sel) { snap(); H.sel.c = d.c; sfx.pop(); save(); select(H.sel); }
});
/* ---------- fingers on the picture ---------- */
const IN = () => mode === 'map' ? W_IN : mode === 'home' ? H_IN : mode === 'task' && T && !T.over ? { down: e => T_IN.down(toWorld(e)), move: e => T_IN.move(toWorld(e)), up: e => T_IN.up(toWorld(e)) } : null;
cv.addEventListener('pointerdown', e => { if (mode === 'task' && !e.isPrimary) return; audio(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} IN()?.down(e); }); cv.addEventListener('pointermove', e => { if (mode === 'task' && !e.isPrimary) return; if (!(mode === 'home' && H.p?.fresh)) IN()?.move(e); }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (mode === 'task' && !e.isPrimary) return; if (!(mode === 'home' && H.p?.fresh)) IN()?.up(e); });
cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'map') { CAM.follow = false; if (e.ctrlKey || abs(e.deltaY) > 30 && !e.deltaX) zoomAt(e.clientX, e.clientY, CAM.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0014))); else { CAM.x += e.deltaX / CAM.z; CAM.y += e.deltaY / CAM.z; } } else if (mode === 'home') { H.x += (e.deltaX || e.deltaY) / hs(); clampH(); } }, { passive: false });
addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k && mode === 'map') { CAM.follow = false; vel.x += k[0] * 900; vel.y += k[1] * 900; } if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
addEventListener('resize', () => { if (mode === 'home') { measure(); clampH(); } CACHE = {}; });
let last = 0, skip = 0, seenT = 0; function frame(now) { requestAnimationFrame(frame); if (FRAME) { last = seenT = now; return; } if (seenT && mode !== 'start') pace(now - seenT); seenT = now;
  /* behind an open window the picture may move at half the rate */
  if ((Me.busy || !$('#sheet').hidden && !$('#rideCv') || $('#night') || $('#rest') || mode === 'learn') && (skip ^= 1)) return; SPARE = 1; NOWT = now; const dt = clamp((now - last) / 1000, 0, .05); last = now; const t = now / 1000; if (mode === 'task' && T) { stepTask(dt); drawTask(dt); T && stepDots(); } else if (mode === 'home') stepHome(dt); else if (mode === 'trip') stepTrip(dt); else { if (mode === 'start') { CAM.x = me.x + sin(t * .12) * 240; CAM.y = me.y - 60; } stepWorld(t, dt); } if ($('#rideCv')) stepGarage(dt); stepAmb(); SPARE = 1e9; }
reckon(); putMe('home'); newTraffic(); newLife(); skyIcon(); redrawMe(); start(); Me.mount($('#top .grp:last-child')); Guide.show(true); Me.boot(() => { redrawMe(); begin(); }); ready(['mebust']).then(() => sampleCoat()); addEventListener('me:change', () => setTimeout(sampleCoat, 400)); window.READY = true; requestAnimationFrame(frame);
/* the loading screen leaves when the first pictures are there */
(window.PACK ? PACK.first : Promise.resolve()).then(() => { const b = $('#boot'); if (b) { b.style.opacity = 0; b.style.pointerEvents = 'none'; setTimeout(() => b.remove(), 400); } });
