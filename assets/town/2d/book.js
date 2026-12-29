/* The child's own book: today's word and good deed, every word met so far, the letters (their shapes and how to write them),
   letters from neighbours, the tree of goodness, badges and stamps. Three small games are played from its pages. */
'use strict';
const BOOK = { tab: 'day' }, BTABS = [['day', 'يَوْمِي', 'i-sun'], ['words', 'كَلِمَاتِي', 'i-book'], ['abc', 'حُرُوفِي', '#ب'], ['mail', 'رَسَائِلِي', 'i-mail'], ['tree', 'ثِمَارِي', 'i-star']];
const DAYN = (d = new Date()) => floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
const wordOf = id => ({ id, pic: DICT[id][0], col: DICT[id][2], w: DICT[id][1] }), dayWord = () => wordOf(Object.keys(DICT)[(DAYN() * 37) % Object.keys(DICT).length]);
/* something done at home, in real life; the child says so */
const DEEDS = ['أُرَتِّبُ سَرِيرِي بِنَفْسِي', 'أُقَبِّلُ يَدَ أُمِّي وَأَبِي', 'أُسَاعِدُ فِي تَرْتِيبِ الْمَائِدَةِ', 'أَقُولُ بِسْمِ اللَّهِ قَبْلَ الطَّعَامِ', 'أَبْتَسِمُ فِي وَجْهِ مَنْ أَلْقَاهُ', 'أَسْقِي نَبْتَةً فِي بَيْتِنَا', 'أُشَارِكُ لُعْبَتِي مَعَ غَيْرِي', 'أَدْعُو لِأُمِّي وَأَبِي', 'أُطْفِئُ الْمِصْبَاحَ عِنْدَمَا أَخْرُجُ', 'أُغْلِقُ الْمَاءَ وَلَا أُسْرِفُ', 'أَضَعُ حِذَائِي فِي مَكَانِهِ', 'أَتَّصِلُ بِجَدِّي أَوْ جَدَّتِي', 'أُسَلِّمُ عَلَى أَهْلِ الْبَيْتِ', 'أَقُولُ شُكْرًا لِمَنْ يُسَاعِدُنِي'];
const dayDeed = () => DEEDS[DAYN() % DEEDS.length];
const MAILS = ['يَا أَصْدِقَائِي، بَيْتُنَا أَجْمَلُ بِزِيَارَتِكُمْ. نَنْتَظِرُكُمْ دَائِمًا.', 'زَرَعْتُ وَرْدَةً، وَكُلَّمَا سَقَيْتُهَا دَعَوْتُ لَكُمْ.', 'شُكْرًا لَكُمْ. مَنْ يَزْرَعُ الْخَيْرَ يَحْصُدُ الْمَحَبَّةَ.', 'عَلَّمْتُ أَخِي الصَّغِيرَ مَا تَعَلَّمْتُهُ مِنْكُمْ، فَفَرِحَ كَثِيرًا.', 'رَأَيْتُ الْقَمَرَ اللَّيْلَةَ، فَقُلْتُ: سُبْحَانَ اللَّهِ! هَلْ رَأَيْتُمُوهُ؟', 'خَبَزَتْ أُمِّي خُبْزًا طَيِّبًا، وَتَرَكْنَا لَكُمْ رَغِيفًا.'];
/* a neighbour writes when the friendship has two hearts; one new letter after each journey at most */
function post() { const l = LF(), n = G.trip?.n || 0; if (l.postN === n) return; const k = Object.keys(palsOf()).filter(k => hearts(k) >= 2 && BYPLACE[k] && !l.mail.some(m => m.k === k)).sort((a, b) => hearts(b) - hearts(a))[0]; if (!k) return; l.postN = n; l.mail.unshift({ k, t: l.mail.length % MAILS.length, new: 1 }); save(); }
const bookNews = () => { const l = LF(); return l.mail.some(m => m.new) || l.fresh || l.word !== dayKey(); };
const bIcon = i => i[0] === '#' ? `<b class="gl">${i[1]}</b>` : i.startsWith('i-') ? svg(i) : `<img src="${src(i)}" alt="">`, sayBtn = t => `<button class="ic say in" data-bsay="${t}" aria-label="اِسْتِمَاعٌ">${svg('i-on')}</button>`;
function book(tab = BOOK.tab) {
  BOOK.tab = tab; BOOK.game = null; const l = LF(); post(); const body = { day: pgDay, words: pgWords, abc: pgAbc, games: pgGames, mail: pgMail, tree: pgTree }[tab]();
  sheet(`<nav class="btabs">${BTABS.map(([k, n, i]) => `<button data-bk="${k}" aria-pressed="${k === tab}"><i>${bIcon(i)}</i><b>${n}</b>${k === 'mail' && l.mail.some(m => m.new) || k === 'tree' && l.fresh || k === 'day' && l.word !== dayKey() ? '<u></u>' : ''}</button>`).join('')}</nav><div class="bpage ${tab}">${body}</div>`, 'wide book'); paintThumbs($('#sheet')); if (tab === 'tree') { l.fresh = 0; save(); } sideUI();
}
function pgDay() { const d = dayWord(), l = LF(), done = l.realDay === dayKey(); return `${dateHTML()}<section><h3>كَلِمَةُ الْيَوْمِ</h3><button class="wday" data-bw="${d.id}">${thumb(d.pic, d.col)}<b>${d.w}</b>${svg('i-on')}</button></section><section><h3>مَعْرُوفٌ فِي بَيْتِي</h3><p class="talk">${dayDeed()} ${sayBtn(dayDeed())}</p>${done ? `<p class="done">${svg('i-check')} بَارَكَ اللَّهُ فِيكُمْ!</p>` : `<button class="btn" id="bReal">${svg('i-heart')} فَعَلْتُهُ!</button><small>نَضْغَطُ بَعْدَ أَنْ نَفْعَلَهُ حَقًّا.</small>`}</section>`; }
function pgWords() {
  const l = LF(), K = Object.keys(DICT), have = K.filter(k => l.words.includes(k)), no = K.filter(k => !l.words.includes(k)), miss = Object.keys(SK().again).length;
  return `<p class="sum">${svg('i-abc')}<b>${ar(have.length)}</b><progress max="${K.length}" value="${have.length}"></progress><b>${ar(K.length)}</b></p><div class="row games"><button class="btn" id="bMem">${svg('i-copy')} لُعْبَةُ الذَّاكِرَةِ</button><button class="btn soft" id="bRev">${svg('i-undo')} نُرَاجِعُ كَلِمَاتِنَا${miss ? ` <em>${ar(miss)}</em>` : ''}</button></div><div class="dir ws">${have.map(k => `<button data-bw="${k}">${thumb(DICT[k][0], DICT[k][2])}<b>${DICT[k][1]}</b></button>`).join('')}${no.slice(0, 12).map(() => '<button class="shut" disabled><span class="q">؟</span><b>…</b></button>').join('')}</div>`;
}
const pgAbc = () => { const l = LF(); return `<p class="sum">${bIcon('#ب')}<b>${ar(l.letters.length)}</b><progress max="28" value="${l.letters.length}"></progress><b>${ar(28)}</b></p><p class="note">نَجْمَعُ الْحُرُوفَ الذَّهَبِيَّةَ مِنْ شَوَارِعِ الْمَدِينَةِ.</p><div class="row games"><button class="btn" id="bBub">${svg('i-look')} فَقَاقِيعُ الْحُرُوفِ</button></div><div class="abcg">${ABC.map(q => `<button data-bl="${q}" class="${l.letters.includes(q) ? 'got' : ''}">${q}${l.traced.includes(q) ? `<i>${svg('i-check')}</i>` : ''}</button>`).join('')}</div>`; };
function pgMail() { const l = LF(); return l.mail.length ? `<div class="mails">${l.mail.map((m, i) => `<button data-bm="${i}" class="${m.new ? 'new' : ''}"><img src="${src(bpic(m.k))}" alt=""><b>${PLACE_NAMES[m.k]}</b>${svg('i-mail')}</button>`).join('')}</div>` : `<p class="talk">عِنْدَمَا نُسَاعِدُ جِيرَانَنَا مَرَّتَيْنِ يَكْتُبُونَ لَنَا رِسَالَةً.</p>`; }
function pgTree() {
  const l = LF(), n = l.leaves; return `<div class="tg"><figure>${treeSVG(n)}<figcaption>﴿كَلِمَةً طَيِّبَةً كَشَجَرَةٍ طَيِّبَةٍ﴾<br><b>${ar(n)}</b> وَرَقَةُ خَيْرٍ</figcaption></figure><div><div class="bdg">${BADGES.map(b => { const v = badgeLv(b), x = b[4](), nx = b[3][v] ?? b[3][2]; return `<div class="v${v}"><i>${bIcon(b[2])}</i><b>${b[1]}</b><small>${ar(min(x, nx))} / ${ar(nx)}</small></div>`; }).join('')}</div><h3>أَخْتَامُ الْبِلَادِ</h3><div class="stamps">${[['city', 'الْمَدِينَةُ', 'b_mosque'], ['jungle', 'الْغَابَةُ', 'p_monkey'], ['works', 'الْمَصَانِعُ', 'p_wheel'], ['beach', 'الشَّاطِئُ', 'p_shell1']].map(([k, t, i]) => `<div class="${l.stamps.includes(k) ? 'on' : ''}"><img src="${src(i)}" alt=""><b>${t}</b></div>`).join('')}</div></div></div>`;
}
/* leaves fill the crown from the middle outwards; every tenth deed flowers and every twenty-fifth bears fruit */
function treeSVG(n) {
  let s = ''; const m = min(n, 150); for (let i = 0; i < m; i++) { const a = i * 2.39996, r = Math.sqrt(i / 150), x = 150 + cos(a) * r * 118, y = 112 + sin(a) * r * 88, g = i % 25 === 24 ? 2 : i % 10 === 9 ? 1 : 0; s += g === 2 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="#d3553c" stroke="#7c2618" stroke-width="2.500"/>` : g ? `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${[0, 72, 144, 216, 288].map(q => `<circle cx="${(cos(q * PI / 180) * 6).toFixed(1)}" cy="${(sin(q * PI / 180) * 6).toFixed(1)}" r="5" fill="#fbd3df"/>`).join('')}<circle r="4" fill="#f2ab2e"/></g>` : `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 57.3 % 360).toFixed(0)})" d="M-11 0Q0-10 12 0Q0 10-11 0Z" fill="${['#5f9e3f', '#7cb857', '#4d8a3a'][i % 3]}" stroke="#2f5a26" stroke-width="1.600"/>`; }
  return `<svg viewBox="0 0 300 290" role="img" aria-label="شَجَرَةُ الْخَيْرِ"><ellipse cx="150" cy="272" rx="96" ry="13" fill="#8a5a2c" opacity=".3"/><g fill="none" stroke="#8a5a34" stroke-linecap="round"><path d="M150 268Q144 214 150 150" stroke-width="26"/><path d="M150 190Q118 168 88 118M150 182Q186 158 212 116M150 160Q148 110 150 62M112 152Q92 150 66 128M190 150Q214 146 236 134" stroke-width="10"/></g>${s}</svg>`;
}

/* ---------- one letter: its shapes, a word that has it, and writing it with a finger ---------- */
const EXWORD = { ث: ['p_shirt', 'ثَوْبٌ', '#5b9fd0'] }, JOINS = l => !'ادذرزو'.includes(l);
function wordWith(l) { if (EXWORD[l]) { const [pic, w, col] = EXWORD[l]; return { pic, w, col }; } const L = Object.keys(DICT).filter(k => !/ /.test(DICT[k][1])).map(wordOf), at = d => bare(d.w).replace(/[أإآ]/g, 'ا').indexOf(l); return L.filter(d => at(d) >= 0).sort((a, b) => at(a) - at(b))[0]; }
function letterPage(l) {
  hush(); BOOK.l = l; BOOK.game = null; const d = wordWith(l); sheet(`<button class="ic bk" data-bk="abc" aria-label="رُجُوعٌ">${svg('i-back')}</button><h2>${LNAME[l]}</h2><div class="lp"><canvas id="trace" width="640" height="560" aria-label="نَكْتُبُ الْحَرْفَ"></canvas><div><div class="shapes">${[['أَوَّلٌ', JOINS(l) ? l + 'ـ' : l], ['وَسَطٌ', JOINS(l) ? 'ـ' + l + 'ـ' : 'ـ' + l], ['آخِرٌ', 'ـ' + l]].map(([n, t]) => `<span><b>${t}</b><small>${n}</small></span>`).join('')}</div>${d ? `<button class="wday" data-bsay="${d.w}">${thumb(d.pic, d.col)}<b>${d.w}</b>${svg('i-on')}</button>` : ''}<div class="row"><button class="btn soft" id="bWipe">${svg('i-undo')} مِنْ جَدِيدٍ</button><button class="btn" id="bNextL">${ABC[(ABC.indexOf(l) + 1) % 28]} ${svg('i-go')}</button></div></div></div>`, 'wide book lpage'); paintThumbs($('#sheet')); speak(LNAME[l], () => { if (BOOK.l === l && $('#trace')) speak(U.traceIt); }); startTrace(l);
}
let TR = null;
function startTrace(l) {
  const e = $('#trace'), g = e.getContext('2d'), W = 640, H0 = 560, layer = () => { const q = document.createElement('canvas'); q.width = W; q.height = H0; return q; }; const go = () => {
    if (!e.isConnected) return; const m = layer(), a = m.getContext('2d', { willReadFrequently: true }); let z = 400; a.textAlign = 'center'; a.textBaseline = 'alphabetic'; a.font = `700 ${z}px Marhey,'Baloo Bhaijaan 2',sans-serif`; let b = a.measureText(l); z *= min(1.25, 500 / (b.actualBoundingBoxLeft + b.actualBoundingBoxRight), 440 / (b.actualBoundingBoxAscent + b.actualBoundingBoxDescent)); a.font = `700 ${z | 0}px Marhey,'Baloo Bhaijaan 2',sans-serif`; b = a.measureText(l); a.fillStyle = '#e9cf9c'; a.fillText(l, W / 2 + (b.actualBoundingBoxLeft - b.actualBoundingBoxRight) / 2, H0 / 2 + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
    const px = a.getImageData(0, 0, W, H0).data, P = []; for (let y = 8; y < H0; y += 12) for (let x = 8; x < W; x += 12) if (px[(y * W + x) * 4 + 3] > 128) P.push({ x, y, on: 0 }); TR = { l, e, g, m, ink: layer(), P, p: null, ok: false }; paintTrace();
  }; go(); document.fonts?.load(`700 300px Marhey`, l).then(() => { if (TR?.e === e && !TR.P.some(p => p.on)) go(); }).catch(() => {});
  const at = v => { const r = e.getBoundingClientRect(); return { x: (v.clientX - r.left) * W / r.width, y: (v.clientY - r.top) * H0 / r.height }; };
  e.onpointerdown = v => { audio(); try { e.setPointerCapture(v.pointerId); } catch (x) {} if (!TR || TR.ok) return; TR.p = at(v); dab(TR.p, TR.p); }; e.onpointermove = v => { if (!TR?.p || TR.ok) return; const q = at(v); dab(TR.p, q); if (TR) TR.p = q; }; e.onpointerup = e.onpointercancel = () => { if (TR) TR.p = null; };
}
const BR = 34;
function dab(a, b) {
  const n = max(1, Math.ceil(hypot(b.x - a.x, b.y - a.y) / 14)), k = TR.ink.getContext('2d'); k.strokeStyle = '#d3553c'; k.lineWidth = BR * 2; k.lineCap = 'round'; k.beginPath(); k.moveTo(a.x, a.y); k.lineTo(b.x + .01, b.y); k.stroke();
  for (let i = 0; i <= n; i++) { const x = lerp(a.x, b.x, i / n), y = lerp(a.y, b.y, i / n); for (const p of TR.P) if (!p.on && hypot(p.x - x, p.y - y) < BR) p.on = 1; } paintTrace(); const done = TR.P.filter(p => p.on).length / (TR.P.length || 1);
  /* the last crumbs are filled in for the child */
  if (done > .93 && TR.P.length) { TR.ok = true; const l = LF(), first = !l.traced.includes(TR.l); k.fillStyle = '#2c8780'; k.fillRect(0, 0, 640, 560); paintTrace(); sfx.win(); const r = TR.e.getBoundingClientRect(); if (first) { l.traced.push(TR.l); Me.earn(3, 'كَتَبْنَا حَرْفًا'); badgeCheck(); save(); } TR.e.classList.add('yes'); speak(LNAME[TR.l]); $('#bNextL')?.classList.add('hint'); }
}
function paintTrace() { const { g, m, ink, P, ok } = TR; g.clearRect(0, 0, 640, 560); const q = document.createElement('canvas'); q.width = 640; q.height = 560; const h = q.getContext('2d'); h.drawImage(ink, 0, 0); h.globalCompositeOperation = 'destination-in'; h.drawImage(m, 0, 0); g.drawImage(m, 0, 0); g.drawImage(q, 0, 0); if (ok) return; const s = P.filter(p => !p.on).sort((a, b) => b.x - a.x || a.y - b.y)[0]; if (s) { g.beginPath(); g.arc(s.x, s.y, 17, 0, TAU); g.fillStyle = '#2c8780'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); } }

/* ---------- memory: a picture and its word ---------- */
const someWords = n => { const l = LF().words.filter(k => DICT[k]), L = shuffle([...new Set(l)]).slice(0, n); for (const k of shuffle(Object.keys(DICT))) { if (L.length >= n) break; if (!L.includes(k)) L.push(k); } const seen = new Set(); return L.map(wordOf).filter(d => !seen.has(d.w) && seen.add(d.w)); };
function memory2() {
  hush(); const n = [3, 4, 6][band('read')], L = someWords(n + 2).slice(0, n), K = shuffle(L.flatMap(d => [{ d, p: 1 }, { d, p: 0 }])); BOOK.game = { t: 'mem', K, open: [], left: n, miss: 0 };
  sheet(`<button class="ic bk" data-bk="words" aria-label="رُجُوعٌ">${svg('i-back')}</button><h2>لُعْبَةُ الذَّاكِرَةِ</h2><div class="mem n${n * 2}">${K.map((q, i) => `<button data-mc="${i}" aria-label="بِطَاقَةٌ"><span class="bk">${svg('i-star')}</span><span class="fr">${q.p ? thumb(q.d.pic, q.d.col) : `<b>${q.d.w}</b>`}</span></button>`).join('')}</div>`, 'wide book'); paintThumbs($('#sheet')); speak(U.memGo);
}
function memTap(b) {
  const m = BOOK.game; if (!m || m.t !== 'mem' || m.lock || b.classList.contains('up')) return; const q = m.K[+b.dataset.mc]; b.classList.add('up'); sfx.pop(); m.open.push([q, b]); if (m.open.length < 2) { if (recorded(q.d.w)) speak(q.d.w); return; } const [[a, x], [z, y]] = m.open; m.open = [];
  if (a.d === z.d) { x.classList.add('ok'); y.classList.add('ok'); m.left--; sfx.tick(6 - m.left); speak(a.d.w); if (!m.left) setTimeout(() => { if (BOOK.game === m) gameWon('memory', 6, memory2); }, 1100); return; }
  m.lock = 1; setTimeout(() => { x.classList.remove('up'); y.classList.remove('up'); m.lock = 0; }, 1000);
}
/* ---------- letter bubbles: hear a letter, pop every bubble that has it ---------- */
function bubbles(r = 0) {
  hush(); const got = LF().letters, pool = got.length > 5 ? got : ABC, l = pick(pool.filter(q => q !== BOOK.game?.l)), bd = band('first'), tw = shuffle(ABC.filter(q => q !== l)).sort((a, b) => bd ? twin(l, b) - twin(l, a) : twin(l, a) - twin(l, b)).slice(0, [3, 4, 6][bd]), N = [8, 10, 12][bd], K = shuffle([...Array(4).fill(l), ...Array.from({ length: N - 4 }, (_, i) => tw[i % tw.length])]); BOOK.game = { t: 'bub', l, r, left: 4, bad: 0 };
  sheet(`<button class="ic bk" data-bk="abc" aria-label="رُجُوعٌ">${svg('i-back')}</button><p class="bq"><button class="ic say in" data-bsay="${LNAME[l]}" aria-label="اِسْتِمَاعٌ">${svg('i-on')}</button> <span>${U.bubGo}</span> <b>${l}</b></p><div class="bubs">${K.map((q, i) => `<button data-bub="${q}" style="--i:${i};--h:${[195, 330, 45, 265, 140][i % 5]}">${q}</button>`).join('')}</div><p class="dots3">${[0, 1, 2].map(i => `<i class="${i < r ? 'ok' : ''}"></i>`).join('')}</p>`, 'wide book'); speak(U.bubGo, () => { if (BOOK.game?.l === l) speak(LNAME[l]); });
}
function bubTap(b) {
  const m = BOOK.game; if (!m || m.t !== 'bub' || b.classList.contains('gone') || !m.left) return; if (b.dataset.bub !== m.l) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx.no(); if (++m.bad > 1) document.querySelectorAll('[data-bub]').forEach(x => x.classList.toggle('hint', x.dataset.bub === m.l && !x.classList.contains('gone'))); return; }
  b.classList.add('gone'); play('pop', { v: 1, rate: 1.1 }); sfx.tick(5 - m.left); if (--m.left) return; learnt('first', m.bad); sfx.win(); speak(LNAME[m.l]); setTimeout(() => { if (BOOK.game !== m) return; if (m.r < 2) bubbles(m.r + 1); else gameWon('abc', 6, () => bubbles()); }, 1300);
}
/* small prizes: full pay for the first three games of a day, then one coin */
function gameWon(back, n, again) { const l = LF(), k = dayKey(); if (l.gday !== k) { l.gday = k; l.gn = 0; } l.gn++; const pay = l.gn > 3 ? 1 : n; Me.earn(pay, 'لُعْبَةُ التَّعَلُّمِ'); save(); confetti(); sfx.win(); BOOK.again = again; BOOK.game = null; sheet(`<div class="gw">${Me.svg({ wave: 1, crop: 'bust' })}<h2>${G2('praise')}</h2><div class="row"><button class="btn" id="bAgain">مَرَّةً أُخْرَى</button><button class="btn soft" data-bk="${['abc', 'games'].includes(back) ? back : 'words'}">إِلَى كِتَابِي</button></div></div>`, 'book'); speak(G2('praise')); }
/* ---------- going over the words that were hard ---------- */
function runReview() {
  const s = SK(), was = mode, due = Object.keys(s.again).filter(k => DICT[k]).slice(0, 5), L = due.map(wordOf); for (const d of someWords(9)) if (L.length < 5 && !L.some(x => x.w === d.w)) L.push(d); lesson('home', 1); $('#tl').innerHTML = way('bRevBack', 'i-book', 'كِتَابِي'); s.n++; const kinds = ['read', 'hear', 'first', 'missing', 'spell'];
  Q.L = [...L, ...someWords(8).filter(d => !L.some(x => x.w === d.w))]; Q.rounds = L.map((d, i) => { const a = s.again[d.id]; let k = a?.kind || kinds[i % 5]; if ((k === 'spell' || k === 'missing') && lettersOf(d.w).length < 3) k = 'read'; return [k, d, a ? 1 : 0]; }); const back = () => { endTask(); if (was === 'home') openHome(); else toMapMode(); }; Q.back = () => { back(); book('words'); }; Q.done = () => { back(); gameWon('words', 6, runReview); }; round();
}
CLICK_LATE.bRevBack = () => { const f = Q?.back; hush(); f?.(); };

/* ---------- its buttons ---------- */
const openBook = () => { sfx.pop(); hush(); book(LF().mail.some(m => m.new) ? 'mail' : LF().word !== dayKey() ? 'day' : BOOK.tab); };
Object.assign(CLICK_LATE, {
  bBook: openBook, bBookM: openBook, bMem: memory2, bBub: () => bubbles(), bRev: () => { closeSheet(); hush(); runReview(); }, bAgain: () => BOOK.again?.(), bWipe: () => { sfx.pop(); startTrace(BOOK.l); $('#trace').classList.remove('yes'); $('#bNextL').classList.remove('hint'); }, bNextL: () => { sfx.pop(); letterPage(ABC[(ABC.indexOf(BOOK.l) + 1) % 28]); },
  bReal() { const l = LF(); if (l.realDay === dayKey()) return; l.realDay = dayKey(); l.real++; sfx.win(); confetti(); Me.earn(5, 'مَعْرُوفٌ فِي بَيْتِي'); deed(3); book('day'); speak(U.realDone); },
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.bk) { sfx.pop(); hush(); book(d.bk); } else if (d.bl) { sfx.pop(); letterPage(d.bl); } else if (d.bsay) speak(d.bsay); else if (d.mc) memTap(b); else if (d.bub) bubTap(b);
  else if (d.bw) { const w = wordOf(d.bw); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); sfx.pop(); speak(w.w); if (BOOK.tab === 'day' && LF().word !== dayKey()) { const l = LF(); l.word = dayKey(); if (!l.words.includes(w.id)) l.words.push(w.id); Me.earn(1, 'كَلِمَةُ الْيَوْمِ'); badgeCheck(); save(); document.querySelector('[data-bk="day"] u')?.remove(); sideUI(); } }
  else if (d.bm) { const l = LF(), m = l.mail[+d.bm], t = MAILS[m.t]; if (m.new) { delete m.new; Me.earn(3, 'قَرَأْنَا رِسَالَةً'); save(); } sfx.pop(); sheet(`<button class="ic bk" data-bk="mail" aria-label="رُجُوعٌ">${svg('i-back')}</button><div class="paper"><img src="${src(BYPLACE[m.k].who)}" alt=""><p>${t}</p><b>مِنْ: ${PLACE_NAMES[m.k]}</b></div><div class="row"><button class="btn soft" data-bsay="${t}">${svg('i-on')} أَسْتَمِعُ</button></div>`, 'book letter'); }
});
