/* The second and third challenge of every place (words, then a list and a long sentence), and the simple helping tasks of the new places. */
'use strict';
/* ---------- helping tasks described in places.js ---------- */
const CLICK_LATE = {};
const picOf = v => { const [n, h, col] = (Array.isArray(v) ? v[0] : v).split('|'); return { n, h: +h || 0, c: (Array.isArray(v) ? v[1] : col) || null }; };
function taskFrom(q) {
  let [k, a, b, d, e] = q.task, own = 'b_' + q.place, look = { arab: ['arab', 'dark'], cream: ['cream', 'oak'], brick: ['brick', 'dark'], dark: ['arab', 'terra'], space: ['space', 'dark'], sky: ['sky', 'pale'] };
  const room = k === 'count' ? d : k === 'order' ? b : k === 'rub' ? d : d, inside = look[k === 'count' ? e : room], guest = () => who(q.who, V.wide ? 372 : 330, 612, q.bust ? 210 : 250, { hop: T.over });
  const back = (w = 420, x = -60) => inside ? indoors({ wall: inside[0], floor: inside[1] }, () => { spr('f_win', -470, 170, 230, { c: '#f2ab2e' }); spr('f_pic1', 470, 160, 170); }) : outdoors({ b: q.place === 'neigh' ? 'home' : q.place, w, x, fy: 300, g: LANDS.beach.place[q.place] ? 'sand' : undefined, trees: [[-560, 320, 'f_tree'], [560, 320, 'f_tree'], [-800, 300, 'f_tree'], [820, 300, 'f_tree']] });
  if (k === 'match') {
    const L = (T.lv ? shuffle([...a]) : a).map(([w, it, col], i) => ({ w, it, col, x: -250 + i * 215, key: it + (col || '') })), order = shuffle([...L.map(l => [l.it, l.w === 'p_parrot' ? null : l.col, l.key]), ...b.map(x => Array.isArray(x) ? [x[0], x[1], null] : [x, null, null])]), got = [];
    L.forEach((l, i) => slot(l.key, l.x, 410, 108, { max: 1, h: 76, oy: 56, ox: 34, ok() { got[i] = T.t; } }));
    order.forEach(([n, col, key], i) => item(n, (i - (order.length - 1) / 2) * 175, 690, 104, key, { c: col }));
    return { bg() { back(360, 0); guest(); L.forEach((l, i) => { const animal = l.w[0] === 'p'; who(l.w, l.x, 545, animal ? 150 : 240, { hop: got[i] && T.t - got[i] < 1.4 }); if (l.w === 'p_shirt' || l.w === 'p_parrot') spr(l.w, l.x, 545, 0, { h: 150, ay: 1, c: l.col }); thought(l.x + 6, animal ? 318 : 240, 112, 98, () => spr(l.it, l.x + 6, animal ? 318 : 240, 0, { h: 70, c: l.w === 'p_parrot' ? null : l.col }), { gone: got[i] }); }); } };
  }
  if (k === 'sort') {
    const n = a.length, X = i => (i - (n - 1) / 2) * (n > 2 ? 205 : 270) - 40;
    a.forEach(([ic, col], i) => slot('b' + i, X(i), 440, 112, { eat: 1, draw(s) { shadow(s.x, 512, 100, 18); spr('p_basket', s.x, 455, 184); const y = 300 + (CALM ? 0 : sin(T.t * 2 + i) * 4); badge(s.x, y, 54); spr(ic, s.x, y, 0, { h: 72, c: col, rot: CALM ? 0 : sin(T.t * 1.6 + i * 2) * .05 }); } }));
    shuffle(b).forEach(([p, key, col], i) => item(p, -275 + (i % 6) * 110, i % 2 ? 712 : 622, 88, 'b' + key, { c: col }));
    return { bg() { back(400, -40); guest(); } };
  }
  if (k === 'count') {
    const X = [-245, -25, 195]; /* new amounts on later visits; equal shares stay equal */ if (T.lv) { const fair = b.every(x => x === b[0]), one = () => 1 + floor(random() * (2 + T.lv)), same = max(2, one()); do b = b.map(() => fair ? same : one()); while (b.reduce((s, x) => s + x, 0) > 10); } let made = 0; const total = b.reduce((s, x) => s + x, 0), holder = d, animal = holder === 'p_monkey';
    b.forEach((need, i) => slot('n' + i, X[i], 420, 112, { max: need, h: 50, draw(s) { shadow(s.x, 500, 92, 16); spr(holder, s.x, 505, 0, { h: animal ? 170 : 150, ay: 1 }); const done = (s.n || 0) >= need; const u = (T.t - (s.t1 ?? -9) - .3) / .45, pop = u > 0 && u < 1 && !CALM ? sin(u * PI) : 0, br = done && !CALM ? sin(T.t * 3 + i) * 2 : 0; if (done) glow(s.x, 278, 70, '120,220,170', .5); badge(s.x, 278, 40, done ? '#3fa79d' : undefined, done ? '#1f6b65' : undefined, (40 + br + (done ? pop * 7 : 0)) / 40); label(AR_(need), s.x, 274, 46 + pop * 8, done ? '#fff' : '#9c3524', null); for (let j = 0; j < need; j++) { const full = j < (s.n || 0), r = full && j === s.n - 1 ? 7.5 + pop * 5 : 7.5; badge(s.x - (need - 1) * 9 + j * 18, 328, Math.round(r), full ? '#4fc0b4' : undefined, full ? '#1f6b65' : undefined); } } }));
    for (let i = 0; i < total; i++) item(a, -270 + (i % 5) * 128, 636 + (i / 5 | 0) * 78, 74, ['n0', 'n1', 'n2']);
    return { placedFn(it, s) { const j = (s.n || 1) - 1; it.at = [s.x - 44 + (j % 3) * 44, (animal ? 474 : 400) - (j / 3 | 0) * 44]; speak(NUM[s.n] || ''); }, bg() { back(380, -30); guest(); } };
  }
  if (k === 'order') {
    const L = a.map(picOf), n = L.length, X = i => (((n - 1) / 2) - i) * 172 - 20; /* from right to left, as we read */
    const tile = l => () => { putPaint(painted('tile', 140, 140, g => { rr(-46, -40, 92, 92, 18); g.fillStyle = '#b4762f'; g.fill(); rr(-46, -46, 92, 90, 18); softFill(g, '#ffefc4', '#eeb260', -46, 46, 'rgba(150,90,35,.7)'); rr(-36, -40, 72, 22, 11); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill(); }), 0, 0); label(l.n.slice(1), 0, -4, 60, INK, null); };
    L.forEach((l, i) => slot('o' + i, X(i), 420, 88, { max: 1, h: l.h || 100, off: i > 0, seq: 1, ok() { if (T.slots[i + 1]) T.slots[i + 1].off = false; }, draw(s) { const next = !s.off && !s.n, a = c.globalAlpha; if (next) glow(s.x, 420, 128, '255,200,80', .45 + (CALM ? 0 : sin(T.t * 4) * .2)); if (s.off) c.globalAlpha = a * .6; putPaint(painted('card' + !!s.n, 200, 220, g => { rr(-78, -82, 156, 164, 30); softFill(g, s.n ? '#f2fff6' : '#fffef9', s.n ? '#d4efe0' : '#f8ebcf', -82, 82, s.n ? 'rgba(44,135,128,.75)' : 'rgba(165,102,44,.55)'); }), s.x, 420); c.globalAlpha = a; if (next) { rr(s.x - 66, 350, 132, 140, 22); c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([14, 12]); c.lineDashOffset = CALM ? 0 : -T.t * 22; c.strokeStyle = '#d3553c'; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; } badge(s.x, 526, 25, s.n ? '#7fd3c8' : '#ffd36a', s.n ? '#2c8780' : '#e8971f'); label(AR_(i + 1), s.x, 523, 30, INK, null); } }));
    shuffle(L.map((l, i) => [l, i])).forEach(([l, i], j) => l.n[0] === '#' ? item(null, X(j), 674, 100, 'o' + i, { fn: tile(l) }) : item(l.n, X(j), 674, l.h || 100, 'o' + i, { c: l.c }));
    return { placedFn(it, s) { const n = L[+s.key.slice(1)].n; if (n[0] === '#') heard(LNAME[n.slice(1).replace('أ', 'ا')]); }, bg() { back(340, 0); if (V.wide) who(q.who, 425, 612, 250, { hop: T.over }); } };
  }
  /* rub the dust away */
  let sx = 210, sy = 640, rub = 0, lx = 210, clean = 0; const mud = q.place === 'elephant', dust = painted('dust' + mud, 180, 180, g => { const tone = mud ? '122,82,48' : '179,161,132'; for (const [x, y, r] of [[0, 0, 62], [-38, -12, 40], [34, -24, 42], [30, 26, 44], [-30, 30, 40], [2, -40, 34], [0, 42, 34]]) { const f = g.createRadialGradient(x - r * .2, y - r * .25, r * .1, x, y, r); f.addColorStop(0, `rgba(${tone},1)`); f.addColorStop(.7, `rgba(${tone},.92)`); f.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(cos(i * 2.4) * (i * 2.1), sin(i * 2.4) * (i * 2.1), 2 + i % 3, 0, TAU); g.fillStyle = i % 2 ? 'rgba(255,240,210,.35)' : 'rgba(80,55,30,.3)'; g.fill(); } }); const spots = Array.from({ length: 7 }, (_, i) => ({ x: [-95, 20, 110, -40, 70, -110, 0][i], y: [330, 290, 370, 420, 460, 480, 370][i], a: 1, r: 46 + (i * 13) % 18 })); let n = 0;
  return { need: spots.length, count: () => n, onDown: () => false, step(dt) { if (!T.p.on) return; for (const s of spots) if (s.a > 0 && hypot(T.p.x - s.x + 20, T.p.y - s.y) < s.r + 34) { s.a -= dt * 2.4; amb('sprinkle', .25); if (s.a < .2) s.a = 0; if (random() < dt * 24) add({ k: 'bub', x: T.p.x + rnd(-30, 30), y: T.p.y, vy: rnd(-90, -30), life: .8, s: rnd(5, 14) }); if (s.a <= 0) { n++; T.placed = n; T.idle = 0; sfx.tick(n); cheer(s.x - 20, s.y); if (n === spots.length) clean = T.t; } } },
    bg() { back(330, 0); if (!inside) shadow(-20, 560, 210, 34); else { shadow(-20, 590, 200, 26); } spr(a, -20, 392, 0, { h: b * (T.over ? 1 + abs(sin(T.t * 4)) * .03 : 1) }); guest(); const a0 = c.globalAlpha; for (const s of spots) { if (s.a <= 0) s.off ||= T.t; const g = s.off ? (T.t - s.off) / .35 : 0; if (g >= 1) continue; const r = s.r * (1.35 + .35 * clamp(s.a)) * (1 + g * .5); c.globalAlpha = a0 * .9 * min(1, max(0, s.a) + .2) * (1 - g); c.drawImage(dust, s.x - 20 - r, s.y - r, r * 2, r * 2); } c.globalAlpha = a0; if (clean) for (let i = 0; i < 7; i++) { const k = sin((T.t - clean) * 4.5 - i * .9); if (k > 0) { const x = spots[i].x - 20, y = spots[i].y; glow(x, y, 46 * k, '255,240,170', .8); c.fillStyle = '#fff6c4'; star(x, y, 20 * k, T.t); c.fill(); } } },
    top(dt) { const on = T.p.on && !T.over, to = on ? T.p : { x: 210, y: 640 }, e = per(on ? .6 : .14, dt); sx = lerp(sx, to.x, e); sy = lerp(sy, to.y, e); rub = lerp(rub, on ? clamp(abs(sx - lx) / 18) : 0, per(.2, dt)); lx = sx; const w = CALM ? 0 : sin(T.t * 28) * rub, lift = on || CALM ? 0 : 5 + sin(T.t * 2.4) * 5; shadow(sx, sy + 40 + (on ? -6 : 0), 62, 15, on ? .28 : .2); spr('s/art/sponge', sx, sy - lift, 128, { rot: -.15 + w * .2, sx: 1 + w * .1, sy: 1 - w * .1 }); }, demo(f) { const s = spots.find(s => s.a > 0); if (s) hand(s.x - 20 + sin(f * TAU * 2) * 50, s.y, true); } };
}
const AR_ = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), NUM = ['', 'وَاحِدٌ', 'اِثْنَانِ', 'ثَلَاثَةٌ', 'أَرْبَعَةٌ', 'خَمْسَةٌ'];
for (const k in MORE) TASKS[k] = () => taskFrom(BYPLACE[k]);

/* ---------- lessons shown over the map ---------- */
/* what was chosen is seen to travel to where it goes, so the child's eye follows it */
function flyTo(from, to) {
  if (CALM || !from || !to?.animate) return; const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width || !b.width) return;
  const s = getComputedStyle(from), g = document.createElement(from.tagName === 'IMG' ? 'img' : from.tagName === 'CANVAS' ? 'canvas' : 'i');
  if (g.tagName === 'IMG') g.src = from.src; else if (g.tagName === 'CANVAS') { g.width = from.width; g.height = from.height; g.getContext('2d').drawImage(from, 0, 0); } else { g.textContent = from.textContent; Object.assign(g.style, { fontFamily: s.fontFamily, fontSize: s.fontSize, fontWeight: s.fontWeight, fontStyle: 'normal', color: s.color, background: s.background, border: `${s.borderTopWidth} solid ${s.borderTopColor}`, borderRadius: s.borderTopLeftRadius, boxShadow: '0 10px 18px rgba(74,43,26,.3)' }); }
  Object.assign(g.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, boxSizing: 'border-box', display: 'grid', placeItems: 'center', objectFit: 'contain', zIndex: 9000, pointerEvents: 'none' }); document.body.append(g);
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2, k = Math.min(1, b.height / a.height * 1.1);
  g.animate([{ transform: 'none' }, { transform: `translate(${dx / 2}px,${dy / 2 - 46}px) scale(1.12) rotate(${dx > 0 ? 6 : -6}deg)`, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(${k})`, opacity: .85 }], { duration: 340, easing: 'cubic-bezier(.45,0,.3,1)' }).onfinish = () => g.remove();
  to.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 0, offset: .75 }, { opacity: 1, transform: 'scale(1.16)', offset: .88 }, { transform: 'none' }], 430);
}
/* lessons move softly: answers arrive one after another, pictures pop, filled places answer */
document.head.insertAdjacentHTML('beforeend', `<style>
@keyframes optin{from{opacity:0;transform:translateY(22px) scale(.82)}70%{transform:translateY(-4px) scale(1.04)}}
@keyframes popin{from{opacity:0;transform:scale(.6) rotate(-6deg)}70%{transform:scale(1.08) rotate(2deg)}}
:where(#quiz .opts,#quiz .shelf,#spell .tiles) button{animation:optin .42s backwards}
:where(#quiz .opts,#quiz .shelf,#spell .tiles) button:nth-child(2){animation-delay:.07s}:where(#quiz .opts,#quiz .shelf,#spell .tiles) button:nth-child(3){animation-delay:.14s}:where(#quiz .opts,#quiz .shelf,#spell .tiles) button:nth-child(4){animation-delay:.21s}:where(#quiz .opts,#quiz .shelf,#spell .tiles) button:nth-child(n+5){animation-delay:.28s}
:where(#quiz) .pic.big{animation:popin .5s .05s backwards}
:where(#quiz) .lrow li{animation:optin .4s backwards}:where(#quiz) .lrow li:nth-child(2){animation-delay:.1s}:where(#quiz) .lrow li:nth-child(3){animation-delay:.2s}
#quiz .letters i,.lrow li,.lrow li em i,#spell .slots i{transition:background-color .25s,border-color .25s,color .25s,transform .25s}
#quiz .letters i.ok{animation:pop .4s}
.lrow li em i.ok{animation:pop .45s}.lrow li.ok{transform:scale(1.03)}
.tiles button,.spellt button,.shelf button{transition:transform .09s,box-shadow .09s,opacity .25s}
</style>`);
const bare = w => w.replace(/[\u064B-\u0652\u0670]/g, ''), lettersOf = w => [...bare(w).replace(/ /g, '')], ABC = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'], wordsAt = k => LEARN[k][0].split(' ').map(id => ({ id, pic: DICT[id][0], col: DICT[id][2], w: DICT[id][1] }));
let Q = null; /* the running lesson */
/* How hard each kind of question is for this child: 0 easy .. 2 hard. It moves a little after every answer, up when it was
   easy and down faster when it was not. The child is never told. Words that were missed come back in later lessons. */
const SK = () => G.skill ||= { n: 0, again: {} }, skill = k => SK()[k] ?? .9, band = k => skill(k) < .6 ? 0 : skill(k) < 1.4 ? 1 : 2, FEWER = { hear: [2, 3, 4], read: [2, 3, 4], first: [2, 3, 4], missing: [2, 3, 4] };
function learnt(kind, bad, id) {
  const s = SK(); s[kind] = clamp(skill(kind) + (bad ? bad > 1 ? -.35 : -.15 : .14), 0, 2); if (id) { const a = s.again[id]; if (bad) s.again[id] = { kind, due: s.n + 2, left: 2 }; else if (a) { if (--a.left <= 0) { delete s.again[id]; save(); return true; } a.due = s.n + 3; } } Level.moved(skill); save();
}
/* letters the child has mixed up come round again in the bubbles */
function weakLetter(l, d) { l = l?.replace(/[أإآ]/, 'ا'); if (!ABC.includes(l)) return; const w = LF().weak ||= {}; w[l] = max(0, (w[l] || 0) + d); }
const HALF = {}; /* word lessons left in the middle, for this visit */
/* letters and words that are easy to mix up make a question harder; very different ones make it easier */
const TWINS = ['بتثني', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق', 'كل', 'هم', 'وا', 'ةه', 'ةت', 'ىي'], twin = (a, b) => TWINS.some(t => t.includes(a) && t.includes(b));
const alike = (a, b) => { const x = lettersOf(a.w), y = lettersOf(b.w); return (x[0] === y[0] ? 3 : twin(x[0], y[0]) ? 2 : 0) + (x.length === y.length ? 1 : 0) + x.filter(l => y.includes(l)).length * .5; };
const near = (L, score, b, n) => { const S = shuffle(L); if (b === 1) return S.slice(0, n); return S.sort((p, q) => b ? score(q) - score(p) : score(p) - score(q)).slice(0, n); };
function lesson(k, lv) { closeSheet(); hush(); mode = 'learn'; document.body.dataset.mode = 'learn'; document.body.classList.add('dim'); T = null; me.path = null; $('#tl').innerHTML = way('bBack', 'i-map', 'الْمَدِينَةُ'); Q = { k, q: BYPLACE[k], lv, i: 0, miss: 0 }; }
const dotsAt = (n, i) => { $('#ticket').innerHTML = `<ol>${Array.from({ length: n }, (_, j) => `<li class="${j < i ? 'ok' : ''}"></li>`).join('')}</ol>`; };
const picEl = (d, c2 = '') => `<span class="pic ${c2}">${thumb(d.pic, d.col)}</span>`, sayB = () => `<button class="ic say" id="lSay" aria-label="اِسْتِمَاعٌ">${svg('i-on')}</button>`;
function runWords(k) {
  lesson(k, 1); const h = HALF[k]; delete HALF[k]; if (h) { Object.assign(Q, h); return round(); } const L = shuffle(wordsAt(k)), len = d => lettersOf(d.w).length, spell = [...L].sort((a, b) => len(a) - len(b)).find(d => len(d) >= 3) || L[0], rest = L.filter(d => d !== spell);
  Q.L = L; /* a child who does not read yet listens more and has nothing to spell; one who reads sentences listens less and spells more */
  Q.rounds = Level.lv === 0 ? [['hear', rest[0]], ['hear', rest[1]], ['first', rest[2]], ['hear', rest[3]], ['read', spell]] : Level.lv === 3 ? [['read', rest[0]], ['missing', rest[1]], ['first', rest[2]], ['spell', lettersOf(rest[3].w).length > 2 ? rest[3] : spell], ['spell', spell]] : [['hear', rest[0]], ['read', rest[1]], ['first', rest[2]], ['missing', rest[3]], ['spell', spell]]; const s = SK(); s.n++; const due = Object.entries(s.again).filter(([id, a]) => a.due <= s.n && DICT[id] && !L.some(d => d.id === id)).sort((a, b) => a[1].due - b[1].due); due.slice(0, due.length > 2 ? 2 : 1).forEach(([id, a], i) => { const d = wordOf(id); Q.rounds.splice(2 + i * 2, 0, [(a.kind === 'spell' || a.kind === 'missing') && lettersOf(d.w).length < 3 ? 'read' : a.kind, d, 1]); }); save(); round();
}
function round() {
  /* every picture of the lesson is asked for at its start, so later questions do not wait for theirs */
  if (!Q.asked) for (const d of [...Q.L, ...Q.rounds.map(r => r[1])]) { im(d.pic); if (d.col) im(d.pic + '_t'); } Q.asked = 1;
  if (Q.i >= Q.rounds.length) return Q.done ? Q.done() : won(Q.k, 1); const [kind, d, rev] = Q.rounds[Q.i], bd = band(kind), nOpt = (FEWER[kind] || [])[bd], ls = lettersOf(d.w), ask = { hear: U.hearPick, read: U.readPick, first: U.firstLetter, missing: U.missing, spell: U.spellIt }[kind]; dotsAt(Q.rounds.length, Q.i); Object.assign(Q, { kind, d, rev, bd, miss: 0, bad: 0, lock: false }); let body;
  const others = near(Q.L.filter(x => x !== d && x.w !== d.w), x => alike(d, x), bd, nOpt - 1), wrong = l => near(ABC.filter(x => x !== l && !ls.includes(x) && !(x === 'ا' && /[أإآ]/.test(l))), x => twin(l, x) ? 1 : 0, bd, nOpt - 1), opts = (L, cls, f, ok) => `<div class="opts ${cls} n${L.length}">${shuffle(L).map(x => `<button${x.w ? ` aria-label="${x.w}"` : ''} data-l="${ok(x) ? 1 : 0}">${f(x)}</button>`).join('')}</div>`, boxes = (i, all) => `<div class="letters">${ls.map((l, j) => `<i class="${j === i ? 'gap' : all ? 'gap' : ''}">${j === i || all ? '' : l}</i>`).join('')}</div>`;
  if (kind === 'hear') body = `<b class="bigw">${d.w}</b>` + opts([d, ...others], 'pics', x => picEl(x), x => x === d);
  else if (kind === 'read') body = picEl(d, 'big') + opts([d, ...others], 'words', x => x.w, x => x === d);
  else if (kind === 'first') body = `${picEl(d, 'big')}${bd > 1 ? '' : `<b class="bigw">${d.w}</b>`}` + opts([ls[0], ...wrong(ls[0])], 'abc', x => x, x => x === ls[0]);
  else if (kind === 'missing') { const i = 1 + (random() * (ls.length - 1) | 0); Q.gap = i; body = picEl(d, 'big') + boxes(i) + opts([ls[i], ...wrong(ls[i])], 'abc', x => x, x => x === ls[i]); }
  else { Q.at = 0; body = `${picEl(d, 'big')}<b class="bigw ghost${bd > 1 ? ' fade' : ''}">${d.w}</b>${boxes(-1, true)}<div class="opts abc spellt">${shuffle([...ls, ...(bd > 1 && ls.length < 6 ? wrongFor(ls) : [])].map((l, i) => [l, i])).map(([l, i]) => `<button data-p="${l}">${l}</button>`).join('')}</div>`; }
  $('#ui').innerHTML = `<section id="quiz" class="${kind}"><p>${sayB()}<span>${ask}</span></p>${body}</section>`; paintThumbs($('#quiz')); if (kind === 'spell') { $('.letters i').classList.add('next'); if (!bd && ls.length > 2) { const b = [...document.querySelectorAll('.spellt button')].find(x => x.dataset.p === ls[0]), B = document.querySelectorAll('.letters i'); b.disabled = true; b.classList.add('used'); B[0].textContent = ls[0]; B[0].classList.remove('next'); B[0].classList.add('ok'); B[1].classList.add('next'); Q.at = 1; } }
  if (rev) { $('#quiz').classList.add('rev'); $('#quiz>p span').textContent = U.againWord; const me0 = Q, i0 = Q.i; speakThen(U.againWord, () => { if (Q === me0 && Q.i === i0 && !Q.lock) { $('#quiz>p span').textContent = ask; sayRound(); } }); } else sayRound();
}
const sayRound = () => { const { kind, d } = Q, ask = $('#quiz>p span').textContent; speak(ask, () => { if (Q && Q.d === d && (kind !== 'read' || Q.lock)) speak(d.w); }); };
const wrongFor = ls => shuffle(ABC.filter(x => !ls.includes(x) && !(x === 'ا' && ls.some(l => /[أإآ]/.test(l))))).sort((a, b) => ls.some(l => twin(l, b)) - ls.some(l => twin(l, a))).slice(0, 2);
function solved() { if (learnt(Q.kind, Q.bad, Q.d.id)) { const dot = $('#ticket li:not(.ok)'); setTimeout(() => flyStar(null, dot), 350); confetti(); } if (!Q.bad && /first|missing/.test(Q.kind)) weakLetter(lettersOf(Q.d.w)[Q.kind === 'first' ? 0 : Q.gap], -1); if (!LF().words.includes(Q.d.id)) { LF().words.push(Q.d.id); badgeCheck(); } Q.lock = true; const { d, kind } = Q; sfx.win(); flyStar($('#quiz .yes') || $('#quiz .letters'), $('#ticket li:not(.ok)')); $('#quiz').classList.add('ok'); const bw = $('.bigw'); if (bw) bw.classList.remove('ghost'); else { const e = document.createElement('b'); e.className = 'bigw'; e.textContent = d.w; $('#quiz>p').after(e); } $('#quiz>p span').textContent = G2('praise'); const me0 = Q; speakThen(d.w, () => { if (Q === me0) setTimeout(() => { if (Q === me0) { Q.i++; round(); } }, 350); }); }
function tapOption(b) {
  if (!Q || Q.lock) return; if (b.dataset.l === '1') { b.classList.add('yes'); if (Q.kind === 'missing') { const i = document.querySelectorAll('.letters i')[Q.gap]; i.textContent = lettersOf(Q.d.w)[Q.gap]; i.classList.add('ok'); flyTo(b, i); } return solved(); }
  b.classList.add('no'); b.disabled = true; sfx.no(); Q.miss++; Q.bad++; const d = Q.d, abc = /first|missing/.test(Q.kind), nm = abc && LNAME[b.textContent], word = () => { if (Q && Q.d === d && !Q.lock) speak(d.w); }; if (abc) weakLetter(lettersOf(d.w)[Q.kind === 'first' ? 0 : Q.gap], 1);
  if (nm && recorded(nm)) speak(nm, word); else speak(G2('gentleRetry'), () => { if (Q && Q.d === d && !Q.lock) Q.kind === 'read' ? heard(b.getAttribute('aria-label')) : speak(d.w); }); if (Q.miss > 1 || !Q.bd) document.querySelector('[data-l="1"]').classList.add('hint');
}
function tapLetter(b) {
  if (!Q || Q.lock || b.disabled) return; const ls = lettersOf(Q.d.w), B = document.querySelectorAll('.letters i'); if (b.dataset.p !== ls[Q.at]) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx.no(); Q.bad++; weakLetter(ls[Q.at], 1); heard(LNAME[b.dataset.p]); if (++Q.miss > 1 || !Q.bd) [...document.querySelectorAll('.spellt button')].find(x => !x.disabled && x.dataset.p === ls[Q.at])?.classList.add('hint'); return; }
  b.disabled = true; document.querySelectorAll('.spellt .hint').forEach(x => x.classList.remove('hint')); B[Q.at].textContent = ls[Q.at]; B[Q.at].classList.remove('next'); B[Q.at].classList.add('ok'); flyTo(b, B[Q.at]); b.classList.add('used'); sfx.tick(Q.at + 1); Q.at++; Q.miss = 0; if (Q.at < ls.length) { B[Q.at].classList.add('next'); heard(LNAME[ls[Q.at - 1]]); } else solved();
}
/* third challenge: read the list, fill the basket, then build the long sentence */
function runList(k) {
  lesson(k, 2); const bd = Q.bd = band('list'), L = shuffle(wordsAt(k)), ns = shuffle([[1, 2], [1, 2, 3], [2, 3, 4]][bd]); Q.bad = 0; Q.need = L.slice(0, ns.length).map((d, i) => ({ d, n: ns[i], got: 0 })); Q.shelf = shuffle(L); dotsAt(2, 0);
  $('#ui').innerHTML = `<section id="quiz" class="list${bd ? '' : ' names'}"><p>${sayB()}<span>${U.listIt}</span></p><div class="lrow"><ul>${Q.need.map((q, i) => `<li data-r="${i}"><span>${q.d.w}</span><b>× ${AR_(q.n)}</b><em>${'<i></i>'.repeat(q.n)}</em></li>`).join('')}</ul><div class="shelf">${Q.shelf.map((d, i) => `<button data-f="${i}">${picEl(d)}<small>${d.w}</small></button>`).join('')}</div></div></section>`; paintThumbs($('#quiz')); speak(U.listIt);
}
/* at the easy level the speaker also names the next thing to take */
function sayList() { const me0 = Q; speak(U.listIt, () => { if (Q === me0 && !me0.bd && !me0.lock) heard(me0.need.find(x => x.got < x.n)?.d.w); }); }
function tapShelf(b) {
  if (!Q || Q.lock) return; const d = Q.shelf[+b.dataset.f], q = Q.need.find(q => q.d === d && q.got < q.n); if (!q) { b.classList.remove('no', 'pop'); void b.offsetWidth; b.classList.add('no'); sfx.no(); Q.bad++; if (Q.need.some(x => x.d === d)) { const me0 = Q; speak(U.tooMany); $('#quiz>p span').textContent = U.tooMany; setTimeout(() => { if (Q === me0 && !Q.lock) $('#quiz>p span').textContent = U.listIt; }, 2500); } else heard(d.w); if (++Q.miss > 1) { const n = Q.need.find(x => x.got < x.n); SK().again[n.d.id] ||= { kind: 'read', due: SK().n + 2, left: 2 }; save(); $('#quiz').classList.add('names');document.querySelector(`.shelf [data-f="${Q.shelf.findIndex(f => Q.need.some(x => x.d === f && x.got < x.n))}"]`)?.classList.add('hint'); } return; }
  Q.miss = 0; document.querySelectorAll('.shelf .hint').forEach(x => x.classList.remove('hint'));
  q.got++; const li = document.querySelector(`[data-r="${Q.need.indexOf(q)}"]`); li.querySelectorAll('i')[q.got - 1].classList.add('ok'); flyTo(b.querySelector('.pic img, .pic canvas'), li.querySelectorAll('i')[q.got - 1]); li.classList.toggle('ok', q.got === q.n); if (q.got === q.n) flyStar(b, li); sfx.tick(Q.need.reduce((s, x) => s + x.got, 0)); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); heard(q.got > 1 ? NUM[q.got] : d.w);
  if (Q.need.every(q => q.got === q.n)) { learnt('list', Q.bad); Q.lock = true; sfx.win(); const me0 = Q; setTimeout(() => { if (Q !== me0) return; dotsAt(2, 1); const s = LEARN[Q.k][1]; arrange(s.split(' '), s + '!', () => won(Q.k, 2)); }, 900); }
}
/* put words in order: used by the short and the long sentences */
let A = null;
function arrange(w, full, done) {
  let o; do o = shuffle(w.map((t, i) => i)); while (o.every((v, i) => v === i)); A = { w, full, done, next: 0, miss: 0, bad: 0, bd: band('order') };
  $('#ui').innerHTML = `<section id="spell" class="${w.length > 3 ? 'long' : ''}"><p>${SENTENCE}</p><div class="slots">${w.map(() => '<i></i>').join('')}</div><div class="tiles">${o.map(i => `<button data-i="${i}">${w[i]}</button>`).join('')}</div></section>`; const S0 = document.querySelectorAll('.slots i'); S0[0].classList.add('next'); /* the first word is given at the easy level; a child who does not read yet only adds the last two */
  if (!A.bd && w.length > 2) for (const n = Level.lv === 0 ? w.length - 2 : 1; A.next < n; A.next++) { const i = A.next, t = [...document.querySelectorAll('.tiles button')].find(x => x.dataset.i === String(i)); t.classList.add('used'); S0[i].textContent = w[i]; S0[i].classList.replace('next', 'ok'); S0[i + 1].classList.add('next'); } speak(SENTENCE);
}
/* nothing touched in a sentence for a while: the words are asked for again, then the next tile glows */
let waitN = 0, waitAt = performance.now(); addEventListener('pointerdown', () => { waitN = 0; waitAt = performance.now(); }, true);
setInterval(() => { if (!A || A.next >= A.w.length || !$('#spell') || document.hidden || Me.busy || talking() || waitN > 2) { waitAt = performance.now(); return; } if (performance.now() - waitAt < 12000) return; waitAt = performance.now(); if (waitN++) [...document.querySelectorAll('.tiles button')].find(x => !x.classList.contains('used') && A.w[+x.dataset.i] === A.w[A.next])?.classList.add('hint'); speak(SENTENCE); }, 1000);
function word(b) {
  if (!A || b.classList.contains('used')) return; const i = +b.dataset.i, s = document.querySelectorAll('.slots i'), same = A.w[i] === A.w[A.next];
  if (!same) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx.no(); A.bad++; if (++A.miss > 1) offerWhole(); if (A.miss > 1 || !A.bd) [...document.querySelectorAll('.tiles button')].find(x => !x.classList.contains('used') && A.w[+x.dataset.i] === A.w[A.next]).classList.add('hint'); speak(G2('wordRetry')); return; }
  document.querySelectorAll('.tiles .hint').forEach(x => x.classList.remove('hint')); const e = s[A.next]; e.textContent = A.w[i]; e.classList.remove('next'); e.classList.add('ok'); flyTo(b, e); b.classList.add('used'); sfx.tick(A.next + 2); A.next++; A.miss = 0; const a = A;
  if (A.next < A.w.length) { s[A.next].classList.add('next'); } else { learnt('order', A.bad); speakThen(a.full, () => A === a && setTimeout(() => { if (A === a) { A = null; a.done(); } }, 300)); }   /* a sentence is only ever spoken whole, in one voice */
}
