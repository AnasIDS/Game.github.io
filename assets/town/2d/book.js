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
  BOOK.tab = tab; BOOK.game = null; const l = LF(); post(); const open = !$('#sheet').hidden && $('#sheet .btabs'); const body = { day: pgDay, words: pgWords, abc: pgAbc, games: pgGames, mail: pgMail, tree: pgTree }[tab]();
  sheet(`<nav class="btabs">${BTABS.map(([k, n, i]) => `<button data-bk="${k}" aria-pressed="${k === tab}"><i>${bIcon(i)}</i><b>${n}</b>${k === 'mail' && l.mail.some(m => m.new) || k === 'tree' && l.fresh || k === 'day' && l.word !== dayKey() ? '<u></u>' : ''}</button>`).join('')}</nav><div class="bpage ${tab}">${body}</div>`, 'wide book'); if (open) steady(); paintThumbs($('#sheet')); arrive$($('#sheet .bpage')); if (tab === 'tree') { l.fresh = 0; save(); } sideUI();
}
/* the window is already open: only what is inside it changes */
const steady = () => { const p = $('#sheet .page'); if (p) p.style.animation = 'none'; };
function pgDay() { const d = dayWord(), l = LF(), done = l.realDay === dayKey(); return `${dateHTML()}<section><h3>كَلِمَةُ الْيَوْمِ</h3><button class="wday" data-bw="${d.id}">${thumb(d.pic, d.col)}<b>${d.w}</b>${svg('i-on')}</button></section><section><h3>مَعْرُوفٌ فِي بَيْتِي</h3><p class="talk">${dayDeed()} ${sayBtn(dayDeed())}</p>${done ? `<p class="done">${svg('i-check')} بَارَكَ اللَّهُ فِيكُمْ!</p>` : `<button class="btn" id="bReal">${svg('i-heart')} فَعَلْتُهُ!</button><small>نَضْغَطُ بَعْدَ أَنْ نَفْعَلَهُ حَقًّا.</small>`}</section>`; }
function pgWords() {
  const l = LF(), K = Object.keys(DICT), have = K.filter(k => l.words.includes(k)), no = K.filter(k => !l.words.includes(k)), miss = Object.keys(SK().again).length;
  return `<p class="sum">${svg('i-abc')}<b>${ar(have.length)}</b><progress max="${K.length}" value="${have.length}"></progress><b>${ar(K.length)}</b></p><div class="row games"><button class="btn" id="bMem">${svg('i-copy')} لُعْبَةُ الذَّاكِرَةِ</button><button class="btn soft" id="bRev">${svg('i-undo')} نُرَاجِعُ كَلِمَاتِنَا${miss ? ` <em>${ar(miss)}</em>` : ''}</button></div><div class="dir ws">${have.map(k => `<button data-bw="${k}"${SK().again[k] && !SK().again[k].fresh ? ' class="again"' : ''}>${thumb(DICT[k][0], DICT[k][2])}<b>${DICT[k][1]}</b></button>`).join('')}${no.slice(0, 12).map(() => '<button class="shut" disabled><span class="q">؟</span><b>…</b></button>').join('')}</div>`;
}
const pgAbc = () => { const l = LF(); return `<p class="sum">${bIcon('#ب')}<b>${ar(l.letters.length)}</b><progress max="28" value="${l.letters.length}"></progress><b>${ar(28)}</b></p><p class="sum">${svg('i-check')}<b>${ar(l.traced.length)}</b><progress max="28" value="${l.traced.length}"></progress><b>${ar(28)}</b></p><p class="note">نَجْمَعُ الْحُرُوفَ الذَّهَبِيَّةَ مِنْ شَوَارِعِ الْمَدِينَةِ.</p><div class="row games"><button class="btn" id="bBub">${svg('i-look')} فَقَاقِيعُ الْحُرُوفِ</button></div><div class="abcg">${ABC.map(q => `<button data-bl="${q}" class="${l.letters.includes(q) ? 'got' : ''}${q === ABC.find(x => !l.traced.includes(x)) ? ' hint' : ''}">${q}${l.traced.includes(q) ? `<i>${svg('i-check')}</i>` : ''}</button>`).join('')}</div>`; };
function pgMail() { const l = LF(); return l.mail.length ? `<div class="mails">${l.mail.map((m, i) => `<button data-bm="${i}" class="${m.new ? 'new' : ''}"><img src="${src(bpic(m.k))}" alt=""><b>${PLACE_NAMES[m.k]}</b>${svg('i-mail')}</button>`).join('')}</div>` : `<p class="talk">عِنْدَمَا نُسَاعِدُ جِيرَانَنَا مَرَّتَيْنِ يَكْتُبُونَ لَنَا رِسَالَةً.</p>`; }
function pgTree() {
  const l = LF(), n = l.leaves; return `<div class="tg"><figure>${treeSVG(n)}<figcaption>﴿كَلِمَةً طَيِّبَةً كَشَجَرَةٍ طَيِّبَةٍ﴾<br><b>${ar(n)}</b> وَرَقَةُ خَيْرٍ</figcaption></figure><div><div class="bdg">${BADGES.map(b => { const v = badgeLv(b), x = b[4](), nx = b[3][v] ?? b[3][2]; return `<div class="v${v}"><i>${bIcon(b[2])}</i><b>${b[1]}</b><small>${ar(min(x, nx))} / ${ar(nx)}</small><progress max="${nx}" value="${min(x, nx)}"></progress></div>`; }).join('')}</div><h3>أَخْتَامُ الْبِلَادِ</h3><div class="stamps">${[['city', 'الْمَدِينَةُ', 'b_mosque'], ['jungle', 'الْغَابَةُ', 'p_monkey'], ['works', 'الْمَصَانِعُ', 'p_wheel'], ['beach', 'الشَّاطِئُ', 'p_shell1']].map(([k, t, i]) => `<div class="${l.stamps.includes(k) ? 'on' : ''}"><img src="${src(i)}" alt=""><b>${t}</b></div>`).join('')}</div></div></div>`;
}
/* leaves fill the crown from the middle outwards; every tenth deed flowers and every twenty-fifth bears fruit */
function treeSVG(n) {
  let s = ''; const m = min(n, 150), art = (p, x, y, w, rot = 0) => `<image href="assets/drawings/art/${p}.webp" x="${(x - w / 2).toFixed(1)}" y="${(y - w / 2).toFixed(1)}" width="${w}" height="${w}"${rot ? ` transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"` : ''}/>`; for (let i = 0; i < m; i++) { const a = i * 2.39996, r = Math.sqrt(i / 150), x = 150 + cos(a) * r * 118, y = 112 + sin(a) * r * 88; s += `<g class="lf" style="--i:${(i / max(1, m) * 40).toFixed(1)}">${i % 25 === 24 ? art('fruit', x, y, 27) : i % 10 === 9 ? art('blossom', x, y, 26) : art('leaf', x, y, 27, a * 57 % 360)}</g>`; }
  return `<div class="treebox" role="img" aria-label="شَجَرَةُ الْخَيْرِ"><svg viewBox="0 0 300 290" aria-hidden="true"><ellipse cx="150" cy="272" rx="96" ry="13" fill="#8a5a2c" opacity=".3"/><image href="assets/drawings/art/trunk.webp" x="30" y="40" width="240" height="234" preserveAspectRatio="none"/></svg><svg class="crown" viewBox="0 0 300 290" aria-hidden="true">${s}</svg></div>`;
}

/* ---------- one letter: its shapes, a word that has it, and writing it with a finger ---------- */
const EXWORD = { ث: ['p_shirt', 'ثَوْبٌ', '#5b9fd0'] }, JOINS = l => !'ادذرزو'.includes(l);
function wordWith(l) { if (EXWORD[l]) { const [pic, w, col] = EXWORD[l]; return { pic, w, col }; } const L = Object.keys(DICT).filter(k => !/ /.test(DICT[k][1])).map(wordOf), at = d => bare(d.w).replace(/[أإآ]/g, 'ا').indexOf(l); return L.filter(d => at(d) >= 0).sort((a, b) => at(a) - at(b))[0]; }
/* the next letter still to be written, or simply the next */
const nextLetter = l => { const i = ABC.indexOf(l), T = LF().traced; return [...ABC.slice(i + 1), ...ABC.slice(0, i)].find(x => !T.includes(x)) || ABC[(i + 1) % 28]; };
function letterPage(l) {
  hush(); BOOK.l = l; BOOK.game = null; const d = wordWith(l); sheet(`<button class="ic bk" data-bk="abc" aria-label="رُجُوعٌ">${svg('i-back')}</button><h2>${LNAME[l]}</h2><div class="lp"><canvas id="trace" width="640" height="560" aria-label="نَكْتُبُ الْحَرْفَ"></canvas><div><div class="shapes">${[['أَوَّلٌ', JOINS(l) ? l + 'ـ' : l], ['وَسَطٌ', JOINS(l) ? 'ـ' + l + 'ـ' : 'ـ' + l], ['آخِرٌ', 'ـ' + l]].map(([n, t]) => `<span><b>${t}</b><small>${n}</small></span>`).join('')}</div>${d ? `<button class="wday" data-bsay="${d.w}">${thumb(d.pic, d.col)}<b>${d.w}</b>${svg('i-on')}</button>` : ''}<div class="row"><button class="btn soft" id="bWipe">${svg('i-undo')} مِنْ جَدِيدٍ</button><button class="btn" id="bNextL">${nextLetter(l)}${svg('i-go')}</button></div></div></div>`, 'wide book lpage'); paintThumbs($('#sheet')); speak(LNAME[l], () => { if (BOOK.l === l && $('#trace')) speak(U.traceIt); }); startTrace(l);
}
let TR = null, traceNag = 0, dotsT = 0;
const DOTS = {};   /* the dots of a letter are worked out once: thinning its strokes is slow */
function traceDots() {
  const q = TR; if (!q || q.dotted) return; q.dotted = 1; clearTimeout(dotsT); let d = DOTS[q.l];
  if (!d) {
    const px = q.m.getContext('2d').getImageData(0, 0, 640, 560).data, P = []; for (let y = 8; y < 560; y += 12) for (let x = 8; x < 640; x += 12) if (px[(y * 640 + x) * 4 + 3] > 128) P.push({ x, y });
    d = { P, D: dotLine(q.m, 26) }; if (q.had) DOTS[q.l] = d;
  }
  q.P = d.P.map(p => ({ x: p.x, y: p.y, on: 0 })); q.D = d.D.map(p => ({ x: p.x, y: p.y, on: 0 })); paintTrace(); startMark();
}
/* three sheets of up to 9 MB each: given back when the letter is begun again or left */
const freeTrace = () => { if (TR) for (const q of [TR.m, TR.big, TR.ink]) q.width = q.height = 0; TR = null; };
function startTrace(l) {
  const e = $('#trace'), g = e.getContext('2d'), W = 640, H0 = 560, R = max(1, min(2.5, e.clientWidth * min(devicePixelRatio || 1, 2) / W));
  /* stored as sharp as it is shown, and drawn in the same 640 by 560 */
  const size = (q, k) => { q.width = Math.round(W * k); q.height = Math.round(H0 * k); q.getContext('2d', { willReadFrequently: k === 1 }).setTransform(k, 0, 0, k, 0, 0); return q; }, layer = k => size(document.createElement('canvas'), k); size(e, R); const go = () => {
    if (!e.isConnected) return; const glyph = k => { const m = layer(k), a = m.getContext('2d'); let z = 400; a.textAlign = 'center'; a.textBaseline = 'alphabetic'; a.font = `700 ${z}px Marhey,'Baloo Bhaijaan 2',sans-serif`; let b = a.measureText(l); z *= min(1.25, 500 / (b.actualBoundingBoxLeft + b.actualBoundingBoxRight), 440 / (b.actualBoundingBoxAscent + b.actualBoundingBoxDescent)); a.font = `700 ${z | 0}px Marhey,'Baloo Bhaijaan 2',sans-serif`; b = a.measureText(l); a.fillStyle = '#e9cf9c'; a.fillText(l, W / 2 + (b.actualBoundingBoxLeft - b.actualBoundingBoxRight) / 2, H0 / 2 + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); return m; }, m = glyph(1), big = R > 1 ? glyph(R) : m;
    freeTrace(); TR = { l, e, g, m, big, R, ink: layer(R), P: [], D: [], p: null, ok: false, had }; paintTrace(); startMark();
    /* the letter is seen at once; its dots are worked out when the window has finished arriving */
    clearTimeout(dotsT); if (DOTS[l]) traceDots(); else dotsT = setTimeout(traceDots, CALM ? 30 : 380);
  }; const face = '700 300px Marhey', had = document.fonts ? document.fonts.check(face, l) : true; go(); clearTimeout(traceNag); traceNag = setTimeout(() => { if (TR?.e === e && e.isConnected && !TR.ok && !TR.P.some(p => p.on)) speak(U.traceIt); }, 9000);
  if (!had) document.fonts.load(face, l).then(() => { if (TR?.e === e && !TR.P.some(p => p.on)) { delete DOTS[l]; go(); } }).catch(() => {});
  let box; const at = v => ({ x: (v.clientX - box.left) * W / box.width, y: (v.clientY - box.top) * H0 / box.height });
  /* one finger writes; a resting palm draws nothing */
  e.onpointerdown = v => { audio(); if (TR?.ok) return void speak(LNAME[TR.l]); if (!TR || TR.p && !(v.pointerType === 'pen' && TR.pt !== 'pen')) return; TR.pt = v.pointerType; TR.id = v.pointerId; try { e.setPointerCapture(v.pointerId); } catch (x) {} traceDots(); box = e.getBoundingClientRect(); TR.p = at(v); dab(TR.p, TR.p); startMark(); }; e.onpointermove = v => { if (!TR?.p || TR.ok || v.pointerId !== TR.id) return; const q = at(v); dab(TR.p, q); if (TR) TR.p = q; glitter(v); }; e.onpointerup = e.onpointercancel = v => { if (TR && v.pointerId === TR.id) { TR.p = null; startMark(); } };
}
/* rings spread from where the writing starts, until the finger is there */
function startMark() {
  let m = $('#trMark'); const e = TR?.e; if (!e?.isConnected) return m?.remove();
  const s = !TR.ok && !TR.p && (TR.D.some(p => !p.on) ? TR.D : TR.P).filter(p => !p.on).sort((a, b) => b.x - a.x || a.y - b.y)[0];
  if (!s) return m?.remove(); if (!m || m.parentElement !== e.parentElement) { m?.remove(); m = document.createElement('i'); m.id = 'trMark'; e.parentElement.append(m); }
  m.style.left = e.offsetLeft + e.clientLeft + s.x / 640 * e.clientWidth + 'px'; m.style.top = e.offsetTop + e.clientTop + s.y / 560 * e.clientHeight + 'px';
}
addEventListener('resize', () => { if (TR?.e.isConnected) { TR.p = null; startMark(); } });   /* the tablet was turned: the rings move with the letter */
/* a few sparks come off the finger as it writes */
let glitAt = 0;
function glitter(v) {
  const now = performance.now(); if (CALM || !TR?.p || TR.ok || now - glitAt < 70) return; glitAt = now; const e = document.createElement('i'); e.className = 'spk'; e.textContent = '✦'; e.style.cssText = `left:${v.clientX + rnd(-16, 16)}px;top:${v.clientY + rnd(-16, 16)}px;color:${pick(['#ffc93c', '#f2863a', '#fff3b0'])};font-size:${rnd(13, 22) | 0}px`; document.body.append(e);
  e.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%,10px) scale(.2) rotate(90deg)', opacity: 0 }], { duration: 480, easing: 'ease-in' }).onfinish = () => e.remove(); setTimeout(() => e.remove(), 520);
}
/* the finished letter fills with its new colour from the finger outwards */
function floodInk(from) {
  const q = TR, k = q.ink.getContext('2d'), t0 = performance.now(); k.fillStyle = '#2c8780';
  if (CALM) { k.fillRect(0, 0, 640, 560); paintTrace(); return; }
  const step = () => { if (TR !== q || !q.e.isConnected) return; const u = min(1, (performance.now() - t0) / 420); k.beginPath(); k.arc(from.x, from.y, 40 + 860 * u * u, 0, TAU); k.fill(); paintTrace(); if (u < 1) requestAnimationFrame(step); }; step();
}
const BR = 34;
function dab(a, b) {
  const n = max(1, Math.ceil(hypot(b.x - a.x, b.y - a.y) / 14)), k = TR.ink.getContext('2d'); k.strokeStyle = '#d3553c'; k.lineWidth = BR * 2; k.lineCap = 'round'; k.beginPath(); k.moveTo(a.x, a.y); k.lineTo(b.x + .01, b.y); k.stroke();
  for (let i = 0; i <= n; i++) { const x = lerp(a.x, b.x, i / n), y = lerp(a.y, b.y, i / n); for (const p of TR.P) if (!p.on && hypot(p.x - x, p.y - y) < BR) p.on = 1; for (const p of TR.D) if (!p.on && hypot(p.x - x, p.y - y) < BR) p.on = 1; } TR.raf ||= requestAnimationFrame(() => { if (!TR) return; TR.raf = 0; paintTrace(); }); const st = TR.D.filter(p => p.on).length / (TR.D.length || 1) * 8 | 0; if (st > (TR.st || 0)) { TR.st = st; sfx.tick(st); } const done = TR.P.filter(p => p.on).length / (TR.P.length || 1);
  /* following every dot writes the letter; the rest is filled in for the child */
  if ((done > .93 || (TR.D.length && TR.D.every(p => p.on))) && TR.P.length) { TR.ok = true; const l = LF(), first = !l.traced.includes(TR.l); TR.p = null; floodInk(b); startMark(); sparks(TR.e, 14); sfx.win(); const r = TR.e.getBoundingClientRect(); if (first) { l.traced.push(TR.l); Me.earn(3, 'كَتَبْنَا حَرْفًا'); badgeCheck(); save(); } TR.e.classList.add('yes'); const t = TR.l; speak(LNAME[t], () => { const d = wordWith(t); if (!d || BOOK.l !== t || !$('#trace')) return; $('.lp .wday')?.classList.add('pop'); heard(d.w); });$('#bNextL')?.classList.add('hint'); flyStar(TR.e, $('#bNextL')); }
}
function paintTrace() { const { g, big, ink, P, D, ok } = TR; g.clearRect(0, 0, 640, 560); g.drawImage(big, 0, 0, 640, 560); g.globalCompositeOperation = 'source-atop'; g.drawImage(ink, 0, 0, 640, 560); g.globalCompositeOperation = 'source-over'; if (ok) return; g.fillStyle = '#8a5a34'; for (const p of D) if (!p.on) { g.beginPath(); g.arc(p.x, p.y, 7, 0, TAU); g.fill(); } /* the start mark sits on the dotted line while any of it is left */ const s = (D.some(p => !p.on) ? D : P).filter(p => !p.on).sort((a, b) => b.x - a.x || a.y - b.y)[0]; if (s) { g.beginPath(); g.arc(s.x, s.y, 17, 0, TAU); g.fillStyle = '#2c8780'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); } }

/* ---------- memory: a picture and its word ---------- */
const someWords = n => { const l = LF().words.filter(k => DICT[k]), L = shuffle([...new Set(l)]).slice(0, n); for (const k of shuffle(Object.keys(DICT))) { if (L.length >= n) break; if (!L.includes(k)) L.push(k); } const seen = new Set(); return L.map(wordOf).filter(d => !seen.has(d.w) && seen.add(d.w)); };
function memory2() {
  hush(); const lv = LF().glv?.mem ?? band('read'), n = [3, 4, 6][min(2, lv)], M = Object.keys(SK().again).filter(k => DICT[k]).slice(0, 2).map(wordOf).filter((d, i, A) => A.findIndex(x => x.w === d.w) === i), L = [...M, ...someWords(n + 2).filter(d => !M.some(x => x.w === d.w))].slice(0, n), K =shuffle(L.flatMap(d => [{ d, p: 1 }, { d, p: 0 }])); const m = BOOK.game = { t: 'mem', K, lv: min(2, lv), open: [], left: n, miss: 0, lock: lv ? 0 : 1 };
  sheet(`<button class="ic bk" data-bk="words" aria-label="رُجُوعٌ">${svg('i-back')}</button><h2>لُعْبَةُ الذَّاكِرَةِ</h2><div class="mem n${n * 2}">${K.map((q, i) => `<button data-mc="${i}" aria-label="بِطَاقَةٌ"><span class="bk">${svg('i-star')}</span><span class="fr">${q.p ? thumb(q.d.pic, q.d.col) : `<b>${q.d.w}</b>`}</span></button>`).join('')}</div>`, 'wide book'); paintThumbs($('#sheet')); deal('.mem'); speak(U.memGo);
  if (!lv) { const C = [...document.querySelectorAll('[data-mc]')]; C.forEach(b => cardUp(b, K[+b.dataset.mc].d.w)); setTimeout(() => { if (BOOK.game !== m) return; C.forEach(b => cardUp(b)); m.lock = 0; }, 3000); }
}
/* a card that shows its face is named by its word, for a screen reader */
const cardUp = (b, w) => { b.classList.toggle('up', !!w); b.setAttribute('aria-label', w || 'بِطَاقَةٌ'); };
function memTap(b) {
  const m = BOOK.game; if (!m || m.t !== 'mem') return; if (b.classList.contains('up')) { if (b.classList.contains('ok') || m.lock && !m.open.length) heard(m.K[+b.dataset.mc].d.w); return; } if (m.back) m.back(); if (m.lock) return; const q = m.K[+b.dataset.mc]; cardUp(b, q.d.w); sfx.pop(); m.open.push([q, b]); if (m.open.length < 2) { if (recorded(q.d.w)) speak(q.d.w); if (m.run >= 3) document.querySelector(`[data-mc="${m.K.findIndex(k => k.d === q.d && k !== q)}"]`)?.classList.add('hint'); return; } document.querySelectorAll('.mem .hint').forEach(e => e.classList.remove('hint')); const [[a, x], [z, y]] = m.open; m.open = [];
  if (a.d === z.d) { m.run = 0; x.classList.add('ok'); y.classList.add('ok'); setTimeout(() => { sparks(x, 7); sparks(y, 7); }, 260); m.left--; sfx.tick(6 - m.left); speak(a.d.w); if (!m.left) { const n = m.K.length / 2; (LF().glv ||= {}).mem = m.miss <= n ? min(2, m.lv + 1) : m.miss > 2 * n ? max(0, m.lv - 1) : m.lv; setTimeout(() => { if (BOOK.game === m && $('#sheet [data-mc]')) gameWon('memory', 6, memory2); else prize(6); }, 1100); } return; }
  m.miss++; m.run = (m.run || 0) + 1; heard(z.d.w); const back = m.back = () => { if (m.back !== back) return; m.back = null; for (const e of [x, y]) { cardUp(e); e.classList.remove('no'); } }; setTimeout(() => { if (m.back === back) { x.classList.add('no'); y.classList.add('no'); } }, 500); setTimeout(back, 1300);
}
/* ---------- letter bubbles: hear a letter, pop every bubble that has it ---------- */
function bubbles(r = 0) {
  hush(); const got = LF().letters, pool = got.length > 5 ? got : ABC, weak = Object.keys(LF().weak || {}).filter(q => LF().weak[q] > 0 && q !== BOOK.game?.l), l = (BOOK.bubN = !BOOK.bubN) && weak.length ? pick(weak) : pick(pool.filter(q => q !== BOOK.game?.l)), bd = band('first'), tw = shuffle(ABC.filter(q => q !== l)).sort((a, b) => bd ? twin(l, b) - twin(l, a) : twin(l, a) - twin(l, b)).slice(0, [3, 4, 6][bd]), N = [8, 10, 12][bd], K = shuffle([...Array(4).fill(l), ...Array.from({ length: N - 4 }, (_, i) => tw[i % tw.length])]); BOOK.game = { t: 'bub', l, r, left: 4, bad: 0 };
  const open = !$('#sheet').hidden && $('#sheet .bubs'); sheet(`<button class="ic bk" data-bk="abc" aria-label="رُجُوعٌ">${svg('i-back')}</button><p class="bq"><button class="ic say in" data-bsay="${LNAME[l]}" aria-label="اِسْتِمَاعٌ">${svg('i-on')}</button> <span>${U.bubGo}</span> <b>${l}</b></p><div class="bubs">${K.map((q, i) => `<button data-bub="${q}" style="--i:${i};--h:${[195, 330, 45, 265, 140][i % 5]}">${q}</button>`).join('')}</div><p class="dots3">${[0, 1, 2].map(i => `<i class="${i < r ? 'ok' : ''}"></i>`).join('')}</p>`, 'wide book'); if (open) steady(); deal('.bubs'); speak(U.bubGo, () => { if (BOOK.game?.l === l) speak(LNAME[l]); });
}
function bubTap(b) {
  const m = BOOK.game; if (!m || m.t !== 'bub' || b.classList.contains('gone') || !m.left) return; if (b.dataset.bub !== m.l) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); b.onanimationend = e => { if (e.animationName === 'no') b.classList.remove('no'); }; sfx.no(); speak(LNAME[m.l]); weakLetter(m.l, 1); save(); if (++m.bad > 1) document.querySelectorAll('[data-bub]').forEach(x => x.classList.toggle('hint', x.dataset.bub === m.l && !x.classList.contains('gone'))); return; }
  sparks(b, 8, [`hsl(${b.style.getPropertyValue('--h')} 70% 60%)`, '#fff'], '●'); b.classList.add('gone'); play('pop', { v: 1, rate: 1.1 }); sfx.tick(5 - m.left); if (--m.left) return; if (!m.bad) weakLetter(m.l, -1); learnt('first', m.bad); sfx.win(); speak(LNAME[m.l]); setTimeout(() => { if (BOOK.game !== m || !$('#sheet [data-bub]')) return m.r < 2 ? 0 : prize(6); if (m.r < 2) bubbles(m.r + 1); else gameWon('abc', 6, () => bubbles()); }, 1300);
}
/* nothing touched in a game for a while: what to do is said again, and the second time what to touch glows */
let quietN = 0, quietAt = performance.now(); addEventListener('pointerdown', () => { quietN = 0; quietAt = performance.now(); }, true);
setInterval(() => {
  if (TR && !TR.e.isConnected) freeTrace();
  const m = BOOK.game, bub = m?.t === 'bub' && m.left && $('#sheet [data-bub]'), mem = m?.t === 'mem' && m.left && !m.lock && $('#sheet [data-mc]'); if (!bub && !mem || document.hidden || Me.busy || talking() || quietN > 2) { quietAt = performance.now(); return; }
  if (performance.now() - quietAt < 12000) return; quietAt = performance.now(); const n = quietN++;
  if (bub) { speak(LNAME[m.l]); if (n) document.querySelectorAll(`[data-bub="${m.l}"]:not(.gone)`).forEach(x => x.classList.add('hint')); }
  else { speak(U.memGo); if (n && m.open[0]) document.querySelector(`[data-mc="${m.K.findIndex(k => k.d === m.open[0][0].d && k !== m.open[0][0])}"]`)?.classList.add('hint'); }
}, 1000);
/* small prizes: full pay for the first three games of a day, then one coin */
/* a game that was finished is paid for, even when its window was closed straight away */
function prize(n) { const l = LF(), k = dayKey(); if (l.gday !== k) { l.gday = k; l.gn = 0; } l.gn++; Me.earn(l.gn > 3 ? 1 : n, 'لُعْبَةُ التَّعَلُّمِ'); save(); }
function gameWon(back, n, again, more = '') { prize(n); confetti(); sfx.win(); BOOK.again = again; BOOK.game = null; sheet(`<div class="gw">${Me.svg({ wave: 1, crop: 'bust', lite: 1 })}<h2>${G2('praise')}</h2>${more}<div class="row"><button class="btn" id="bAgain">مَرَّةً أُخْرَى</button><button class="btn soft" data-bk="${['abc', 'games'].includes(back) ? back : 'words'}">إِلَى كِتَابِي</button></div></div>`, 'book'); paintThumbs($('#sheet')); speak(G2('praise')); $('#sheet .gw').at = performance.now(); setTimeout(() => sparks($('#sheet .gw>svg'), 16), 350); }
/* ---------- going over the words that were hard ---------- */
function runReview() {
  const s = SK(), was = mode, due = Object.keys(s.again).filter(k => DICT[k]).sort((a, b) => s.again[a].due - s.again[b].due).slice(0, 5), L = due.map(wordOf); for (const d of someWords(9)) if (L.length < 5 && !L.some(x => x.w === d.w)) L.push(d); lesson('home', 1); $('#tl').innerHTML = way('bRevBack', 'i-book', 'كِتَابِي'); s.n++; const kinds = ['read', 'hear', 'first', 'missing', 'spell'];
  Q.L = [...L, ...someWords(8).filter(d => !L.some(x => x.w === d.w))]; Q.rounds = L.map((d, i) => { const a = s.again[d.id]; let k = a?.kind || kinds[i % 5]; if ((k === 'spell' || k === 'missing') && lettersOf(d.w).length < 3) k = 'read'; return [k, d, a ? 1 : 0]; }); const back = () => { endTask(); if (was === 'home') openHome(); else toMapMode(); }; Q.back = () => { back(); book('words'); }; Q.done = () => { back(); gameWon('words', 6, runReview, `<div class="row rv">${L.map(d => `<button class="wday" data-bsay="${d.w}">${thumb(d.pic, d.col)}<b>${d.w}</b>${due.includes(d.id) && !s.again[d.id] ? svg('i-check') : ''}</button>`).join('')}</div>`); }; round();
}
CLICK_LATE.bRevBack = () => { const f = Q?.back; hush(); f?.(); };

/* ---------- how its pages come to life ---------- */
/* what is on a page arrives piece by piece */
function arrive$(page) { if (!page || CALM) return; page.querySelectorAll(':is(.dir button,.abcg button,.bdg>div,.stamps>div,.mails button,section,.sum,.games)').forEach((e, i) => e.style.setProperty('--i', min(i, 18))); page.classList.add('in'); setTimeout(() => { page.classList.remove('in'); page.classList.add('done'); }, 1100); }
function deal(sel) { const e = $('#sheet ' + sel); if (!e || CALM) return; [...e.children].forEach((b, i) => b.style.setProperty('--i', i)); e.classList.add('deal'); setTimeout(() => e.classList.remove('deal'), 1100); }
document.head.append(Object.assign(document.createElement('style'), { textContent: `
.bpage.in :is(.dir button,.abcg button,.bdg>div,.mails button,section,.sum,.games){animation:pagein .36s cubic-bezier(.3,1.5,.5,1) calc(var(--i,0)*28ms) backwards}
@keyframes pagein{from{opacity:0;transform:translateY(20px) scale(.86)}}
.bpage.done .dir>button:not(.pop){animation:none}
.bpage.in .stamps>div{animation:stamp .42s cubic-bezier(.4,0,.6,1.4) calc(var(--i,0)*45ms) backwards}
@keyframes stamp{from{opacity:0;transform:scale(1.7) rotate(-14deg)}}
.book progress{-webkit-appearance:none;appearance:none;border:2.5px solid rgba(122,70,36,.55);border-radius:99px;background:#f3e2bb;overflow:hidden}
.book progress::-webkit-progress-bar{background:#f3e2bb}
.book progress::-webkit-progress-value{background:linear-gradient(#ffe48f,#f2ab2e);border-radius:99px}
.book progress::-moz-progress-bar{background:linear-gradient(#ffe48f,#f2ab2e);border-radius:99px}
.bpage.in progress::-webkit-progress-value{animation:fill .8s cubic-bezier(.3,.8,.4,1) .25s backwards}
@keyframes fill{from{width:0}}
.btabs button{transition:transform .14s,background-color .2s,box-shadow .14s}.btabs button:active{transform:translateY(4px);box-shadow:0 0 0 var(--line)}
.btabs button[aria-pressed=true] i{display:block;animation:cpop .4s}
.bpage .btn:active,.lp .btn:active,.gw .btn:active{transform:translateY(4px) scale(.97)}
.tg .lf{transform-box:fill-box;transform-origin:center;animation:leafin .45s cubic-bezier(.3,1.7,.5,1) calc(var(--i)*22ms) backwards}
@keyframes leafin{from{opacity:0;transform:scale(0)}}
.tg .treebox{display:grid}.tg .treebox>svg{grid-area:1/1}
.tg svg.crown{overflow:visible;transform-origin:50% 69%;animation:treesway 5s ease-in-out infinite alternate}
@keyframes treesway{from{transform:rotate(-1.1deg)}to{transform:rotate(1.1deg)}}
.bdg .v3 i{position:relative;overflow:hidden}
.bdg .v3 i::after{content:'';position:absolute;inset:-20%;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.85) 50%,transparent 60%);animation:shine 3.2s ease-in-out infinite;translate:-100% 0}
@keyframes shine{40%,100%{translate:100% 0}}
.bpage.day .wday>:is(img,canvas){animation:hover 2.8s ease-in-out infinite}
.done svg{animation:cpop .5s .2s backwards}
.mem.deal button{animation:dealin .38s cubic-bezier(.3,1.5,.5,1) calc(var(--i)*45ms) backwards}
.mem span{transition:transform .42s cubic-bezier(.3,1.35,.5,1)}
.bubs.deal button:not(.no):not(.gone){animation:bubin .45s cubic-bezier(.3,1.7,.5,1) calc(var(--i)*55ms) backwards,bub 3s calc(var(--i)*-.37s) infinite ease-in-out}
@keyframes bubin{from{scale:0;opacity:0}}
.lp{position:relative}
#trMark{position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;pointer-events:none;border:4px solid #2c8780;animation:mark 1.3s ease-out infinite}
@keyframes mark{from{transform:scale(.55);opacity:1}to{transform:scale(1.7);opacity:0}}
.page.letter .paper{animation:unfold .55s cubic-bezier(.3,1.35,.5,1) backwards;transform-origin:top}
@keyframes unfold{from{transform:perspective(900px) rotateX(-70deg);opacity:0}}
.mails .new svg{animation:wiggle 2.2s ease-in-out infinite}
@keyframes wiggle{0%,60%,100%{rotate:0deg}68%{rotate:-14deg}76%{rotate:12deg}84%{rotate:-8deg}92%{rotate:4deg}}
.gw>svg{animation:wonin .6s cubic-bezier(.3,1.7,.5,1) backwards}
@keyframes wonin{from{transform:translateY(40px) scale(.5);opacity:0}}
` }));

/* ---------- its buttons ---------- */
const openBook = () => { sfx.pop(); hush(); book(LF().mail.some(m => m.new) ? 'mail' : LF().word !== dayKey() ? 'day' : BOOK.tab); };
Object.assign(CLICK_LATE, {
  bBook: openBook, bBookM: openBook, bMem: memory2, bBub: () => bubbles(), bRev: () => { closeSheet(); hush(); runReview(); }, bAgain: () => BOOK.again?.(), bWipe: () => { sfx.pop(); startTrace(BOOK.l); $('#trace').classList.remove('yes'); $('#bNextL').classList.remove('hint'); }, bNextL: () => { sfx.pop(); letterPage(nextLetter(BOOK.l)); },
  bReal() { const l = LF(); if (l.realDay === dayKey()) return; l.realDay = dayKey(); l.real++; sfx.win(); confetti(); Me.earn(5, 'مَعْرُوفٌ فِي بَيْتِي'); deed(3); book('day'); speak(U.realDone); },
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.bk) { sfx.pop(); hush(); book(d.bk); } else if (d.bl) { sfx.pop(); letterPage(d.bl); } else if (d.bsay) speak(d.bsay); else if (d.mc) memTap(b); else if (d.bub) bubTap(b);
  else if (d.bw) { const w = wordOf(d.bw); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); sfx.pop(); speak(w.w); if (BOOK.tab === 'day' && LF().word !== dayKey()) { const l = LF(); l.word = dayKey(); if (!l.words.includes(w.id)) l.words.push(w.id); SK().again[w.id] ||= { kind: 'hear', due: SK().n + 1, left: 1, fresh: 1 }; Me.earn(1, 'كَلِمَةُ الْيَوْمِ'); badgeCheck(); save(); document.querySelector('[data-bk="day"] u')?.remove(); sideUI(); } }
  else if (d.bm) { const l = LF(), m = l.mail[+d.bm], t = MAILS[m.t]; if (m.new) { delete m.new; Me.earn(3, 'قَرَأْنَا رِسَالَةً'); save(); } sfx.pop(); sheet(`<button class="ic bk" data-bk="mail" aria-label="رُجُوعٌ">${svg('i-back')}</button><div class="paper"><img src="${src(BYPLACE[m.k].who)}" alt=""><p>${t}</p><b>مِنْ: ${PLACE_NAMES[m.k]}</b></div><div class="row"><button class="btn soft" data-bsay="${t}">${svg('i-on')} أَسْتَمِعُ</button></div>`, 'book letter'); speak(t); }
});
