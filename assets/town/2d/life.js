/* A living city: weather, golden letters on the streets, hungry cats, a clean road, the days of the Islamic year,
   birds and fireflies, a stamp for every land. Everything here is a small extra on the way; nothing has to be done. */
'use strict';
const dayKey = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
/* what the child has gathered; players from before start with what they already did */
const LF = () => G.life ||= { letters: [], traced: [], words: [...new Set(Object.entries(G.ch).filter(([k, n]) => n > 1 && LEARN[k]).flatMap(([k]) => LEARN[k][0].split(' ')))], cats: 0, clean: 0, tidy: 0, real: 0, leaves: Object.values(G.ch).reduce((s, n) => s + n, 0) + (G.errands || 0), stamps: [], grat: [], mail: [], fed: {}, time: {}, outs: 0, lv: null };
/* every kind deed is a leaf on the tree of goodness */
function deed(n = 1) { LF().leaves += n; badgeCheck(); save(); }

/* ---------- things said on the way wait for a quiet moment ---------- */
let MUR = [], murT = 0; const murmur = t => { if (!MUR.some(m => m.t === t)) MUR.push({ t, at: performance.now() }); };
const quietNow = () => !talking() && $('#ribbon')?.hidden !== false && $('#sheet').hidden && !$('#door') && !$('#chest') && !$('#guest') && !$('#night') && !$('#rest') && !Me.busy && !FRAME && (mode === 'map' || mode === 'home');
function stepMurmur() { const now = performance.now(); MUR = MUR.filter(m => now - m.at < 4e4); if (!quietNow()) { murT = now + 700; return; } if (MUR.length && now > murT) { const m = MUR.shift(); murT = now + 2500; line(m.t); speak(m.t); } }

/* ---------- days of the Islamic year, by the Umm al-Qura calendar ---------- */
let HIJRI = null; function hijri(d = new Date()) { try { const p = Object.fromEntries((HIJRI ||= new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric' })).formatToParts(d).map(q => [q.type, +q.value])); return p.month && p.day ? p : null; } catch (e) { return null; } }
const season = d => { const h = hijri(d); return !h ? '' : h.month === 9 ? 'ramadan' : h.month === 10 && h.day <= 3 ? 'eid' : h.month === 12 && h.day >= 10 && h.day <= 13 ? 'eid' : ''; }; let SEASON = season();
function dayHello() { const l = LF(), k = dayKey(); if (l.hi === k) return ''; const t = SEASON === 'eid' ? U.eidHello : SEASON === 'ramadan' ? U.ramadanHello : new Date().getDay() === 5 ? U.fridayHello : ''; if (t) { l.hi = k; save(); } return t; }
const skyNow = () => { const h = new Date().getHours(); return h >= 20 || h < 5 ? 'night' : h >= 17 ? 'dusk' : 'day'; }; let skySet = null;
function clockSky() { if (!Me.pref.clock) return; G.sky = skySet = skyNow(); skyIcon(); }
/* the evening comes while the game is open too; a sky the child chose stays until the clock's next change */
function clockTurn() { if (Me.pref.clock && skySet && skySet !== skyNow() && !$('#night')) clockSky(); }

/* ---------- letters on the road, cats, things to pick up ---------- */
const LNAME = Object.fromEntries('ا أَلِفٌ,ب بَاءٌ,ت تَاءٌ,ث ثَاءٌ,ج جِيمٌ,ح حَاءٌ,خ خَاءٌ,د دَالٌ,ذ ذَالٌ,ر رَاءٌ,ز زَايٌ,س سِينٌ,ش شِينٌ,ص صَادٌ,ض ضَادٌ,ط طَاءٌ,ظ ظَاءٌ,ع عَيْنٌ,غ غَيْنٌ,ف فَاءٌ,ق قَافٌ,ك كَافٌ,ل لَامٌ,م مِيمٌ,ن نُونٌ,ه هَاءٌ,و وَاوٌ,ي يَاءٌ'.split(',').map(q => q.split(' ')));
let SPOT = [], CATS = [], MESS = [], RAIN = null, DUA = 0, flock = { x: -400, y: 900 };
let FLOATS = []; const floatUp = (x, y, draw) => FLOATS.push({ x, y, draw, at: performance.now() });
const LETTER_GAP = 1400;
function newLife() {
  const l = LF(), E = MAP.edges.filter(e => edgeOpen(e) && !e.gate && e.pts.length > 16), P = Object.values(MAP.place).filter(p => !p.gate && placeOpen(p) && BYPLACE[pid(p.k)]); SPOT = []; CATS = []; MESS = []; moreLife(); if (!E.length) return;
  /* letters lie far apart: one is reached, and its name heard, long before the next */
  const R = E.flatMap((e, k) => [6, e.pts.length >> 1, e.pts.length - 7].map(j => lane(e.pts, j, k % 2))), room = s => min(1e9, ...SPOT.map(o => hypot(o.x - s.x, o.y - s.y)));
  ABC.filter(q => !l.letters.includes(q)).slice(0, 6).forEach((q, i) => { const n = ABC.indexOf(q), e = E[(n * 5 + i * 3 + l.outs) % E.length]; let s = lane(e.pts, 6 + (n * 7) % (e.pts.length - 12), i % 2); if (room(s) < LETTER_GAP) s = R.reduce((a, c) => room(c) > room(a) ? c : a, s); if (room(s) >= LETTER_GAP) SPOT.push({ l: q, x: s.x, y: s.y, t: i }); });
  shuffle(P).slice(0, 2).forEach((p, i) => CATS.push({ x: p.x + p.w * .5 + 85, y: p.y + 56, n: i ? 's/ok_4_3' : 's/ok_10_1', fed: 0 }));
  E.map(e => { const j = 5 + floor(random() * (e.pts.length - 10)), a = e.pts[j - 1], b = e.pts[j + 1], r = Math.atan2(b.y - a.y, b.x - a.x), s = random() < .5 ? -1 : 1, o = MAP.RW * .5 + 16; return { x: e.pts[j].x - sin(r) * o * s, y: e.pts[j].y + cos(r) * o * s, d: hypot(e.pts[j].x - me.x, e.pts[j].y - me.y) }; }).sort((a, b) => a.d - b.d).slice(1, 4).forEach((q, i) => MESS.push({ ...q, n: ['p_bottle', 'p_sheet', 'p_box'][i], r: [-.5, .3, .2][i] }));
}
function stamp(id) { const l = LF(); newLife(); if (l.stamps.includes(id)) return; l.stamps.push(id); save(); if (id !== 'city') setTimeout(() => { Me.earn(10, 'خَتْمٌ جَدِيدٌ فِي كِتَابِي'); badgeCheck(); }, 2600); }
/* leaving the house: a new day outside, and now and then rain */
function outside() { const l = LF(); l.outs++; RAIN = l.outs % 4 === 2 ? { t: 0 } : null; if (RAIN) murmur(U.duaRain); newLife(); save(); }
const rainK = () => RAIN && MAP.id !== 'beach' ? clamp(min(RAIN.t / 4, (60 - RAIN.t) / 6)) : 0, bowK = () => RAIN && G.sky !== 'night' && MAP.id !== 'beach' ? clamp(min((RAIN.t - 56) / 5, (105 - RAIN.t) / 8)) : 0;
function catchLetters() {
  for (const s of SPOT) if (hypot(s.x - me.x, s.y - me.y) < 74) {
    SPOT = SPOT.filter(q => q !== s); const l = LF(); if (l.letters.includes(s.l)) return; l.letters.push(s.l); mapBurst(s, '#ffc93c', 'star'); const n = l.letters.length; floatUp(s.x, s.y, () => { c.drawImage(goldOf(s.l), -33, -33, 66, 66); label(ar(n) + ' / ' + ar(28), 0, 50, 24); }); sfx.ding(); Me.earn(2, 'حَرْفٌ ذَهَبِيٌّ'); const t = LNAME[s.l]; line(t); if (!talking()) speak(t); if (l.letters.length === 28) { murmur(U.allLetters); Me.earn(50, 'كُلُّ الْحُرُوفِ!'); confetti(); } badgeCheck(); save(); return;
  }
}
function lifeTap(p) {
  const r = max(62, 30 / CAM.z), cat = CATS.find(q => hypot(q.x - p.x, q.y - 40 - p.y) < r + 12 || (!q.fed && hypot(q.x + 34 - p.x, q.y - 66 - 38 * clamp(.6 / CAM.z, 1, 1.7) - p.y) < r)), m = MESS.find(q => hypot(q.x - p.x, q.y - 14 - p.y) < r);
  if (cat) { if (cat.fed) { sfx.tick(5); cat.hop = 1; for (let i = 0; i < 4; i++) mparts.push({ x: cat.x + rnd(-30, 30), y: cat.y - 50, vx: rnd(-90, 90), vy: rnd(-240, -120), t: 0, col: '#e2566a', k: 'star' }); return true; } cat.fed = 1; cat.hop = 1; { const k = clamp(.6 / CAM.z, 1, 1.7); floatUp(cat.x + 34, cat.y - 40 - 20 * k, () => { spr('p_bubble', 0, 30, 62 * k, { ay: 1 }); spr('p_fish', 0, 30 - 32 * k, 34 * k); }); } LF().cats++; sfx.serve(); const pay = kindPay(); for (let i = 0; i < 9; i++) mparts.push({ x: cat.x + rnd(-30, 30), y: cat.y - 50, vx: rnd(-90, 90), vy: rnd(-240, -120), t: 0, col: '#e2566a', k: 'star' }); if (pay) Me.earn(2, 'أَطْعَمْنَا قِطَّةً'); deed(); line(U.catFed); speak(U.catFed); return true; }
  if (m) { MESS = MESS.filter(q => q !== m); LF().clean++; sfx.whoosh(); mapBurst(m, '#7cb857', 'star'); const done = 3 - MESS.length; floatUp(m.x, m.y, () => { spr(m.n, 0, 0, 0, { h: 34 }); for (let i = 0; i < 3; i++) { ell((i - 1) * 18, -32, 7, 7); c.fillStyle = i < done ? '#f6c02f' : '#fff3da'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#6b412a'; c.stroke(); } }); if (!MESS.length) { if (kindPay()) Me.earn(5, 'طَرِيقٌ نَظِيفٌ'); sfx.win(); line(U.roadClean); speak(U.roadClean); } else sfx.tick(3 - MESS.length); deed(); return true; }
  return false;
}
/* things that stand on the ground take their place among the houses and trees */
function lifeList(list, vis, t) {
  for (const q of CATS) if (vis(q.x, q.y, 120)) list.push([q.y, () => { if (q.hop) q.hop = max(0, q.hop - FDT * 1.2); const k = clamp(.6 / CAM.z, 1, 1.7), h = q.hop || 0, up = abs(sin(h * 9)) * 22 * h, sq = CALM ? 0 : h ? (up < 5 ? .12 * h : -.07 * h) : sin(t * 2.4 + q.x) * .025; shadow(q.x, q.y, 34 - up * .4, 9 - up * .1); spr(q.n, q.x, q.y - up, 0, { h: 74, ay: 1, sx: 1 + sq * .6, sy: 1 - sq, rot: q.fed ? sin(t * 3) * .04 : 0 }); if (!q.fed) { const bob = CALM ? 0 : sin(t * 2.6 + q.x) * 4; spr('p_bubble', q.x + 34, q.y - 66 + bob, 74 * k, { ay: 1 }); spr('p_fish', q.x + 34 + (CALM ? 0 : sin(t * 3.4) * 2), q.y - 66 - 38 * k + bob, 40 * k, { rot: CALM ? 0 : sin(t * 5.2) * .12 }); } else pinHeart(q.x, q.y - 92 - sin(t * 3) * 4, 10, '#e2566a'); }]);
  if (SEASON) for (const p of Object.values(MAP.place)) if (!p.gate && placeOpen(p) && vis(p.x, p.y, p.w)) { const x = p.x + p.w * .5 + 14, y = p.y + 24; list.push([y, () => SEASON === 'eid' ? spr('s/sz_3_4', x, y + sin(t * 1.4 + p.x) * 5, 0, { h: 128, ay: 1, rot: sin(t + p.x) * .05 }) : (glow(x, y - 44, 70 + (CALM ? 0 : 5 * sin(t * 7 + p.x) + 3 * sin(t * 13 + p.y)), '255,196,90', (G.sky === 'day' ? .25 : .6) * (CALM ? 1 : .9 + .1 * sin(t * 9 + p.x))), shadow(x, y, 24, 7), spr('s/ms_4_2', x, y, 0, { h: 82, ay: 1 }))]); }
}
function lifeOver(vis, t) {
  FLOATS = FLOATS.filter(f => performance.now() - f.at < 1100); for (const f of FLOATS) { const q = (performance.now() - f.at) / 1100, z = (CALM ? 1 : back(min(1, q * 4))) * (1.2 + q * .6); c.save(); c.globalAlpha = 1 - q * q * q; c.translate(f.x, f.y - 60 - ease(q) * 140); c.scale(z, z); if (q < .5) glow(0, 0, 40 + q * 80, '255,226,120', .7 * (1 - q * 2)); f.draw(); c.restore(); }
  const k = clamp(.55 / CAM.z, 1, 2.2);
  for (const q of MESS) if (vis(q.x, q.y, 60)) { shadow(q.x, q.y + 8, 22 * k, 7 * k); spr(q.n, q.x, q.y - 8, 0, { h: 34 * k, rot: q.r }); const f = (t * .6 + q.x) % 1.5; if (f < 1 && !CALM) { glow(q.x, q.y - 6, (30 + f * 24) * k, '255,255,235', sin(f * PI) * .5); c.fillStyle = '#fffdf0'; for (const [dx, dy, d] of [[20, -22, 0], [-22, -10, .25], [8, 8, .5]]) { const v = sin(((f + d) % 1) * PI); star(q.x + dx * k, q.y + dy * k, 7 * k * v, f * 2); c.fill(); } } }
  for (const s of SPOT) if (vis(s.x, s.y, 80)) { const y = s.y - 34 * k - (CALM ? 0 : abs(sin(t * 2.2 + s.t)) * 9), w = CALM ? 1 : .82 + .18 * abs(cos(t * 1.6 + s.t)); shadow(s.x, s.y, 20 * k, 7 * k); glow(s.x, y, (44 + (CALM ? 0 : 7 * sin(t * 3 + s.t))) * k, '255,214,80', .75); if (!CALM) { c.fillStyle = '#fffbe0'; for (let j = 0; j < 3; j++) { const u = (t * .7 + j / 3 + s.t * .13) % 1, a = j * 2.2 + floor(t * .7 + j / 3 + s.t * .13) * 1.7; star(s.x + cos(a) * 36 * k, y + sin(a) * 34 * k, 8 * k * sin(u * PI), u * 2); c.fill(); } } c.save(); c.translate(s.x, y); c.scale(k * w, k); c.drawImage(goldOf(s.l), -33, -33, 66, 66); c.restore(); }
  if (G.sky === 'day' && !CALM && !rainK()) for (let i = 0; i < 7; i++) { const a = abs(i - 3), x = flock.x - a * 46, y = flock.y + (i - 3) * 34, f = sin(t * 7 + i) * 9; if (!vis(x, y, 60)) continue; ell(x + 40, y + 120, 13, 5); c.fillStyle = 'rgba(30,50,20,.16)'; c.fill(); drawBird(x, y, f); }
}
/* a small white dove: two feathered wings that beat, a round body, a tail and a beak */
function drawBird(x, y, f) {
  const span = 17 + f * .9;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + 8, y + s * 2); c.quadraticCurveTo(x + 5, y + s * span * .9, x - 11, y + s * (span + 5)); c.quadraticCurveTo(x - 5, y + s * span * .45, x - 6, y + s * 2); c.fillStyle = s < 0 ? '#f4ecdc' : '#e2d6c0'; c.fill(); }
  c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x - 19, y - 6); c.quadraticCurveTo(x - 15, y, x - 19, y + 6); c.closePath(); c.fillStyle = '#d8cab0'; c.fill();
  ell(x + 2, y + 1, 11, 6); c.fillStyle = '#e8dcc6'; c.fill(); ell(x + 2, y - .5, 10.5, 5); c.fillStyle = '#fffaf0'; c.fill(); ell(x + 12, y, 5, 4.6); c.fill();
  c.beginPath(); c.moveTo(x + 16, y - 2); c.lineTo(x + 22, y); c.lineTo(x + 16, y + 2); c.fillStyle = '#f2a33e'; c.fill(); ell(x + 13.5, y - 1.5, 1.2, 1.2); c.fillStyle = '#4a2b1a'; c.fill();
}
/* painted again only when the coin picture or the letter font arrives, never once per frame while they are on the way */
const GOLD = {}; function goldOf(l) { const a = im('s/art/token'), has = (a.width ? 1 : 0) + (!document.fonts || document.fonts.status === 'loaded' ? 2 : 0); let e = GOLD[l]; if (e && (e.has === 3 || e.has === has)) return e; e = GOLD[l] = document.createElement('canvas'); e.has = has; e.width = e.height = 198; swap(e, g => { g.scale(3, 3); g.translate(33, 33); if (a.width) c.drawImage(a, -31, -31, 62, 62); else { ell(0, 0, 29, 29); c.fillStyle = '#f6b92c'; c.fill(); } label(l, 0, -4, 34, '#7a3a06', null); }); return e; }
/* drawn over the finished view: fireflies, rain, the rainbow after it */
function lifeSky(t, dt) {
  flock.x += dt * 95; if (flock.x > MAP.W + 400) flock = { x: -400, y: rnd(500, MAP.H - 500) }; if (RAIN) { RAIN.t += dt; if (RAIN.t > 105) RAIN = null; }
  c.save(); c.setTransform(V.d, 0, 0, V.d, 0, 0);
  if (G.sky === 'night' && !CALM) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const x = (i * 211 + sin(t * .5 + i) * 60 - CAM.x * CAM.z * .9) % V.w, y = (i * 137 + cos(t * .7 + i * 2) * 40 - CAM.y * CAM.z * .9) % V.h; glow(x < 0 ? x + V.w : x, y < 0 ? y + V.h : y, 11, '210,255,120', .55 * max(0, sin(t * 1.7 + i * 1.9))); } c.globalCompositeOperation = 'source-over'; }
  const k = rainK(), b = bowK();
  if (k) { c.fillStyle = `rgba(52,74,110,${.24 * k})`; c.fillRect(0, 0, V.w, V.h); c.strokeStyle = `rgba(225,240,255,${.6 * k})`; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); const n = CALM ? 26 : min(130, V.w * V.h / 6500); for (let i = 0; i < n; i++) { const s = 620 + (i % 5) * 90, y = (i * 97 + (CALM ? 0 : t * s)) % (V.h + 40) - 20, x = ((i * 173 - y * .16) % V.w + V.w) % V.w; c.moveTo(x, y); c.lineTo(x - 3, y + 17); } c.stroke(); /* the rings in four shades, one stroke each */ for (let j = 0; j < 4; j++) { c.beginPath(); for (let i = 0; i < n / 4; i++) { const f = (t * 1.6 + i * .37) % 1; if (floor(f * 4) !== j) continue; const q = floor(t * 1.6 + i * .37), x = (i * 191 + q * 83) % V.w, y = (i * 113 + q * 59) % V.h; c.moveTo(x + 4 + f * 13, y); c.ellipse(x, y, 4 + f * 13, 2 + f * 6, 0, 0, TAU); } c.strokeStyle = `rgba(235,246,255,${.6 * k * (.875 - j / 4)})`; c.stroke(); } amb('water', .1 * k, .8); }
  if (b) { spr('s/art/rainbow', V.w / 2, V.h * .06, max(V.w * 1.05, 700), { ay: 0, a: .62 * b }); if (!RAIN.said && b > .5) { RAIN.said = 1; murmur(U.rainbow); } }
  c.restore(); if (me.path) { catchLetters(); if (!DUA && me.v > 150) { DUA = 1; murmur(U.duaRide); } }
}

/* ---------- badges: three steps each ---------- */
const BADGES = [
  ['help', 'مُسَاعَدَةُ النَّاسِ', 'i-heart', [1, 10, 30], () => Object.values(G.ch).filter(Boolean).length], ['words', 'جَمْعُ الْكَلِمَاتِ', 'i-abc', [10, 50, 120], () => LF().words.length], ['letters', 'حُرُوفُ الذَّهَبِ', '#ب', [5, 15, 28], () => LF().letters.length], ['write', 'الْخَطُّ الْجَمِيلُ', 'p_qalam', [3, 12, 28], () => LF().traced.length],
  ['cats', 'الرِّفْقُ بِالْحَيَوَانِ', 's/ok_10_1', [3, 10, 30], () => LF().cats], ['clean', 'نَظَافَةُ الطَّرِيقِ', 'p_basket', [3, 15, 40], () => LF().clean], ['pals', 'حُسْنُ الْجِوَارِ', 's/ok_1_1', [1, 5, 12], () => Object.values(palsOf()).filter(p => p.n >= 3).length], ['trips', 'رِحْلَاتُ الْخَيْرِ', 'i-map', [1, 5, 15], () => G.trip?.n || 0],
  ['art', 'الرَّسْمُ وَالتَّلْوِينُ', 'f_easel', [1, 3, 8], () => artList().length], ['tidy', 'تَرْتِيبُ الْغُرْفَةِ', 'f_blocks', [1, 5, 15], () => LF().tidy], ['real', 'مَعْرُوفٌ فِي بَيْتِي', 'i-home', [1, 7, 30], () => LF().real], ['lands', 'اِكْتِشَافُ الْبِلَادِ', 'p_compass', [2, 3, 4], () => LF().stamps.length],
];
const badgeLv = b => { const n = b[4](); return b[3].filter(x => n >= x).length; }; let badgeQ = [];
function badgeCheck() {
  const l = LF(); if (!l.lv) { l.lv = Object.fromEntries(BADGES.map(b => [b[0], badgeLv(b)])); return; }
  for (const b of BADGES) { const n = badgeLv(b); if (n > (l.lv[b[0]] || 0)) { l.lv[b[0]] = n; l.fresh = 1; badgeQ.push(b); if (badgeQ.length === 1) setTimeout(badgeShow, 3000); } }
}
function badgeShow() { const b = badgeQ[0]; if (!b) return; if (Me.busy || FRAME) return void setTimeout(badgeShow, 2500); badgeQ.shift(); sfx.win(); Me.earn(10, 'وِسَامٌ: ' + b[1]); sideUI(); if (badgeQ.length) setTimeout(badgeShow, 3200); }

/* cats and litter come back with every trip out: they are paid for a few times a day, and welcome always */
function kindPay() { const l = LF(), k = dayKey(); if (l.kday !== k) { l.kday = k; l.kn = 0; } return ++l.kn <= 6; }
