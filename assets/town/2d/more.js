/* More to do on the way: the city answers when it is touched, home changes from day to day, and the book has a page of
   short games. Everything here draws a few small pictures at most and rests while nothing is happening. */
'use strict';
/* ---------- the city answers ---------- */
let SHK = [], WET = 0, PUD = [], BIRDS = [], BALN = null, SHOOT = null, FLY = [], hornT = 0;
const shake = (x, y) => { for (const s of SHK) if (s.x === x && s.y === y) return sin(s.t * 22) * .09 * (1 - s.t); return 0; };
const horn = r => { play('ding', { v: .5, rate: r }); play('ding', { v: .4, rate: r * 1.26, at: .11 }); };
/* a new outing: puddles where the rain will fall, birds on the pavement, now and then balloons with a present */
/* painted like the rest of the town: two pairs of rounded wings with a soft light, a warm line and feelers */
const WINGS = [['#e9a23c', '#ffd98a'], ['#d9788f', '#f6c0c8'], ['#6f9fc4', '#bcd9ea'], ['#e8cf9c', '#fff5dc']];
function butterfly(x, y, w, i) {
  const [deep, lit] = WINGS[i]; c.save(); c.translate(x, y); c.lineWidth = 1.8; c.strokeStyle = '#54341f'; c.lineCap = 'round';
  for (const side of [-1, 1]) for (const [dx, dy, rx, ry, turn] of [[.78, -4, 1, 9, -.35], [.56, 7, .72, 6.5, .4]]) {
    const g = c.createRadialGradient(side * w * .5, dy - 3, 1, side * w * dx, dy, w * rx + 5); g.addColorStop(0, lit); g.addColorStop(1, deep);
    ell(side * w * dx, dy, w * rx, ry, side * turn); c.fillStyle = g; c.fill(); c.stroke();
    ell(side * w * (dx + .18), dy, max(.6, w * .16), 1.8); c.fillStyle = 'rgba(255,250,232,.85)'; c.fill();
  }
  ell(0, 1, 2.8, 10); c.fillStyle = '#6b452c'; c.fill(); c.stroke(); ell(0, -10, 3.4, 3.4); c.fill(); c.stroke();
  c.lineWidth = 1.3; for (const side of [-1, 1]) { c.beginPath(); c.moveTo(side, -12); c.quadraticCurveTo(side * 3, -19, side * 7, -18); c.stroke(); }
  c.restore();
}
function moreLife() {
  const E = MAP.edges.filter(e => edgeOpen(e) && !e.gate && e.pts.length > 12), l = LF(); PUD = []; BIRDS = []; SHK = []; SHOOT = null; BALN = null; if (!E.length) return;
  if (RAIN && MAP.id !== 'beach') PUD = shuffle(E).slice(0, 9).map(e => { const p = pick(e.pts.slice(3, -3)); return { x: p.x, y: p.y, r: rnd(34, 54), t: 0 }; }); WET = 0;
  BIRDS = shuffle(E).slice(0, 5).map(e => { const j = 4 + floor(random() * (e.pts.length - 8)), a = e.pts[j - 1], b = e.pts[j + 1], r = Math.atan2(b.y - a.y, b.x - a.x), o = MAP.RW * .5 + 20; return { x: e.pts[j].x - sin(r) * o, y: e.pts[j].y + cos(r) * o, f: 0, s: random() * 9 }; }); im('s/sh_4_1');
  if (MAP.id === 'city' && l.outs % 3 === 1) { BALN = { x: me.x - 900, y: me.y - 160, t: -14 }; im('s/sz_3_4'); im('s/sz_9_4'); }
}
/* a finger on another car, a bird, the balloons or a tree */
function moreTap(p) {
  const r = max(60, 30 / CAM.z);
  if (BALN && BALN.t > 0 && hypot(BALN.x - p.x, BALN.y - 90 - p.y) < r + 50) { mapBurst({ x: BALN.x, y: BALN.y }, '#ffd34a', 'star'); mapBurst({ x: BALN.x, y: BALN.y - 90 }, '#e2566a', 'star'); BALN = null; Me.earn(5, 'هَدِيَّةُ الْبَالُونِ'); sfx.win(); line(MU.balloon); speak(MU.balloon); return true; }
  const dk = ducks.find(d => d.map === MAP.id && hypot(d.x - p.x, d.y - 15 - p.y) < r); if (dk) { dk.hop = 1; sfx.splash(); mapBurst(dk, '#cfe9f6', 'drop'); return true; }
  const q = TRAFFIC.find(q => hypot(q.x - p.x, q.y - 20 - p.y) < r); if (q) { q.hop = .6; horn(q.k === 'bus' ? .7 : 1); if (performance.now() - hornT > 9000) { hornT = performance.now(); line(MU.salam); if (!talking()) speak(MU.salam); } return true; }
  const b = BIRDS.find(b => !b.f && hypot(b.x - p.x, b.y - 20 - p.y) < r); if (b) { b.f = .01; play('pop', { v: .5, rate: 1.7 }); return true; } const f = G.sky === 'day' && !CALM && CAM.z > .4 && !rainK() && FLY.find(q => hypot(q.x - p.x, q.y - 40 - p.y) < r); if (f) { mapBurst({ x: f.x, y: f.y - 40 }, '#ffd98a', 'star'); play('pop', { v: .5, rate: 1.9 }); f.x += rnd(-160, 160); f.y += rnd(-130, -60); return true; }
  return false;
}
function treeTap(p) {
  const S = SCENERY[MAP.id]; if (CAM.z * V.d <= .42) return false; let best = null, bd = 70; for (const q of S.at) { const b = S.kinds[q[2]]; if (b[4] < 130 || b[4] >= 160 || abs(q[0] - p.x) > 70 || p.y > q[1] + 14 || p.y < q[1] - 150) continue; const d = abs(q[0] - p.x); if (d < bd) { bd = d; best = q; } }
  if (!best) return false; SHK = SHK.filter(s => s.x !== best[0] || s.y !== best[1]); SHK.push({ x: best[0], y: best[1], t: 0 }); play('whoosh', { v: .35, rate: 1.5 }); const col = MAP.id === 'beach' ? '#8fbf5a' : pick(['#5f9e3f', '#7cb857', '#e0a63a']);
  for (let i = 0; i < 10; i++) mparts.push({ x: best[0] + rnd(-44, 44), y: best[1] - rnd(70, 130), vx: rnd(-50, 50), vy: rnd(-60, 20), t: 0, col, k: 'leaf' }); const l = LF(), k = dayKey(); if (l.fruitDay !== k) { l.fruitDay = k; l.fruit = 0; }
  if (l.fruit < 5 && random() < .3) { l.fruit++; for (let i = 0; i < 3; i++) mparts.push({ x: best[0], y: best[1] - 90, vx: rnd(-60, 60), vy: -80, t: 0, col: '#d3553c', k: 'drop' }); Me.earn(1, 'ثَمَرَةٌ مِنْ شَجَرَةٍ'); sfx.ding(); save(); } return true;
}
/* flat on the road, under the cars */
function moreUnder(vis, t, dt) {
  if (RAIN && PUD.length) WET = min(1, WET + dt / 14); else if (WET) WET = max(0, WET - dt / 40); if (WET > .02) for (const q of PUD) if (vis(q.x, q.y, 80)) { const w = q.r * WET; c.fillStyle = 'rgba(96,140,176,.5)'; ell(q.x, q.y, w * 1.3, w * .62); c.fill(); c.fillStyle = 'rgba(226,243,252,.6)'; ell(q.x - w * .3, q.y - w * .16, w * .5, w * .16); c.fill(); if (q.t) { q.t = max(0, q.t - dt); c.strokeStyle = `rgba(235,246,255,${q.t * .8})`; c.lineWidth = 5; ell(q.x, q.y, w * (2.6 - q.t), w * (1.3 - q.t * .5)); c.stroke(); } else if (WET > .4 && me.path && hypot(q.x - me.x, q.y - me.y) < 58) { q.t = 1; play('splash', { v: .5, rate: 1.25 }); for (let i = 0; i < 9; i++) mparts.push({ x: q.x + rnd(-30, 30), y: q.y - 8, vx: rnd(-170, 170), vy: rnd(-260, -120), t: 0, col: '#cfe9f6', k: 'drop' }); } }
}
function moreOver(vis, t, dt) {
  for (const s of SHK) s.t += dt; if (SHK.length) SHK = SHK.filter(s => s.t < 1);
  for (const b of BIRDS) { if (!b.f && me.path && hypot(b.x - me.x, b.y - me.y) < 190) b.f = .01; if (b.f) { b.f += dt; if (b.f > 9) b.f = 0; } if (b.f > 2.2 || !vis(b.x, b.y - b.f * 200, 90)) continue; const f = b.f, x = b.x + f * 170, y = b.y - f * f * 170 - f * 60; if (!f) shadow(b.x, b.y, 17, 5); spr('s/sh_4_1', x, y - (f || CALM ? 0 : abs(sin(t * 5 + b.s)) * (sin(t * .7 + b.s) > .5 ? 9 : 0)), 0, { h: 42, ay: 1, rot: f ? sin(t * 26) * .22 : 0, a: clamp(2.2 - f) }); }
  if (G.sky === 'day' && !CALM && CAM.z > .4 && !rainK()) { if (!FLY.length) FLY = [0, 1, 2, 3].map(i => ({ x: me.x + rnd(-300, 300), y: me.y + rnd(-200, 200), i })); for (const q of FLY) { q.x += cos(t * .7 + q.i * 2) * 42 * dt; q.y += sin(t * .9 + q.i * 3) * 34 * dt; if (abs(q.x - CAM.x) > V.w * .7 / CAM.z || abs(q.y - CAM.y) > V.h * .7 / CAM.z) { q.x = CAM.x + rnd(-.45, .45) * V.w / CAM.z; q.y = CAM.y + rnd(-.45, .45) * V.h / CAM.z; } const w = 3 + abs(sin(t * 11 + q.i)) * 9, y = q.y - 40 + sin(t * 3 + q.i) * 8; butterfly(q.x, y, w, q.i); } }
  if (BALN) { const b = BALN; b.t += dt; if (b.t > 0) { b.x += dt * 62; const y = b.y + sin(b.t * .9) * 26; shadow(b.x, b.y + 250, 40, 12, .16); spr('s/sz_9_4', b.x, y + 34, 0, { h: 62, rot: sin(b.t) * .08 }); spr('s/sz_3_4', b.x, y, 0, { h: 170, ay: 1, rot: sin(b.t) * .05 }); if (b.t > 60 || b.x > MAP.W + 200) BALN = null; } else if (b.t > -.1) { b.x = CAM.x - V.w * .5 / CAM.z - 60; b.y = CAM.y - V.h * .1 / CAM.z; } }
}
/* over the finished view: which way to the next place, and a shooting star at night */
function moreSky(t, dt) {
  c.save(); c.setTransform(V.d, 0, 0, V.d, 0, 0); ARROW = null; EDGE = []; const g = !me.path && CAM.z > .3 && mode === 'map' && !helping() && goal(), p = g && PL(g.k);
  if (p) { const q = rim(p.x, p.y - 100); if (q) { const { a, k } = q, o = CALM ? 0 : sin(t * 4) * 5; ARROW = { x: q.x, y: q.y, a, k: g.k }; c.translate(V.w / 2 + cos(a) * (k + o), V.h / 2 + sin(a) * (k + o)); c.rotate(a); c.beginPath(); c.moveTo(22, 0); c.lineTo(-12, -19); c.lineTo(-4, 0); c.lineTo(-12, 19); c.closePath(); c.fillStyle = '#ffd34a'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#6b412a'; c.stroke(); c.fill(); c.setTransform(V.d, 0, 0, V.d, 0, 0); const bx = q.x - cos(a) * 44, by = q.y - sin(a) * 44; disc30(bx, by); spr(bpic(g.k), bx, by, 44, { c: bcol(g.k) }); } }
  if (mode === 'map') edgeBadges();
  if (G.sky === 'night' && !CALM && !rainK() && mode === 'map') { SHOOT ||= { t: -rnd(6, 16), x: rnd(.3, .9), y: rnd(.14, .3) }; const s = SHOOT; s.t += dt; if (s.t > 0) { const f = s.t / 2, x = V.w * s.x - f * V.w * .34, y = V.h * s.y + f * V.h * .16; s.px = x; s.py = y; c.globalAlpha = sin(min(1, f) * PI); c.strokeStyle = '#fff3c8'; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.lineWidth = 7 - i * 1.3; c.beginPath(); c.moveTo(x + i * 17, y - i * 8); c.lineTo(x + i * 17 + 17, y - i * 8 - 8); c.stroke(); } c.fillStyle = '#fff8dc'; star(x, y, 15, t * 3); c.fill(); if (f >= 1) SHOOT = { t: -rnd(18, 34), x: rnd(.3, .9), y: rnd(.14, .3) }; } }
  c.restore();
}
let ARROW = null, EDGE = [], CARPIC = null;
/* where on the rim of the view something out of sight lies; nothing when it is in view */
function rim(mx, my) {
  const x = (mx - CAM.x) * CAM.z + V.w / 2, y = (my - CAM.y) * CAM.z + V.h / 2; if (x >= 10 && x <= V.w - 10 && y >= 70 && y <= V.h - 60) return null;
  const a = Math.atan2(y - V.h / 2, x - V.w / 2), k = 1 / max(abs(cos(a)) / (V.w / 2 - 46), abs(sin(a)) / max(60, V.h / 2 - 128));
  return { a, k, x: V.w / 2 + cos(a) * k, y: V.h / 2 + sin(a) * k };
}
const disc30 = (x, y) => { ell(x, y, 30, 30); c.fillStyle = '#fff6e2'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#6b412a'; c.stroke(); };
/* round badges at the edge: the child's car, the nearest treasure on the sand, a parcel waiting */
function edgeBadges() {
  if (!CAM.follow && !me.boat) { const q = rim(me.x, me.y - 30); if (q) { const paint = ridePaint(G.ride); if (CARPIC?.key !== G.ride + paint) CARPIC = { key: G.ride + paint, pic: ridePic(G.ride, paint, .55) }; disc30(q.x, q.y); c.drawImage(CARPIC.pic, q.x - 33, q.y - 30, 66, 51); EDGE.push({ x: q.x, y: q.y, go: () => { CAM.follow = true; CAM.goal = null; CAM.want = Z().go; } }); } }
  if (MAP.sea && FIND.length && !FIND.some(f => abs(f.x - CAM.x) < V.w / 2 / CAM.z && abs(f.y - CAM.y) < V.h / 2 / CAM.z)) { const f = FIND.reduce((a, b) => hypot(b.x - CAM.x, b.y - CAM.y) < hypot(a.x - CAM.x, a.y - CAM.y) ? b : a), q = rim(f.x, f.y); disc30(q.x, q.y); spr('p_shell1', q.x, q.y, 40); EDGE.push({ x: q.x, y: q.y, go: () => { const w = V.w / 2 / CAM.z, h = V.h / 2 / CAM.z; CAM.follow = false; CAM.want = null; vel = { x: 0, y: 0 }; CAM.goal = { x: w * 2 > MAP.W ? MAP.W / 2 : clamp(f.x, w, MAP.W - w), y: h * 2 > MAP.H ? MAP.H / 2 : clamp(f.y, h, MAP.H - h) }; } }); }
  if (GIFT && !ERR.now && !me.path && MAP.id === 'city') { const from = GIFT.from, p = PL(from), q = p && rim(p.x, p.y - 100); if (q) { const x = q.x; let y = q.y; if (ARROW && hypot(ARROW.x - x, ARROW.y - y) < 100) y += y > V.h / 2 ? -100 : 100; spr('p_bubble', x, y + 36, 72, { ay: 1 }); spr(GIFT.k, x, y - 6, 0, { h: 34 }); EDGE.push({ x, y, go: () => visit(from) }); } }
}
function skyTap(e) {
  const hit = (x, y, r) => hypot(x - e.clientX, y - e.clientY) < r, go = f => { sfx.pop(); mapBurst(toMap(e), '#ffd34a', 'star'); f(); return true; };
  const b = EDGE.find(q => hit(q.x, q.y, 40)); if (b) return go(b.go);
  if (ARROW && !me.path && hit(ARROW.x - cos(ARROW.a) * 22, ARROW.y - sin(ARROW.a) * 22, 70)) return go(() => visit(ARROW.k));   /* the pointing arrow takes the car there */
  const s = SHOOT; if (!s || s.t <= 0 || G.sky !== 'night' || hypot(s.px - e.clientX, s.py - e.clientY) > 80) return false; SHOOT = { t: -30, x: rnd(.3, .9), y: .2 }; mapBurst(toMap(e), '#fff3c8', 'star'); Me.earn(2, 'نَجْمَةٌ فِي السَّمَاءِ'); sfx.win(); line(MU.shoot); speak(MU.shoot); return true; }

/* ---------- home from day to day ---------- */
/* one present a day; a day that is missed takes nothing away */
const GIFTDAYS = [3, 3, 4, 4, 5, 5, 15], giftDue = () => mode === 'home' && !H.open && H.id === 'bedroom' && !!G.seen.map && LF().giftDay !== dayKey(), GB = { x: 0, y: 716 };
const thirsty = q => CAT[q.k].cat === 'plant' && (LF().wet ||= {})[q.u] !== dayKey();
function homeMore() {
  if (H.open) return; for (const q of room().items) if (CAT[q.k].act === 'clock' && q !== H.held) drawClock(q);
  let n = 0; if (!SPACES[H.id].out || LF().outs) for (const q of room().items) if (n < 2 && q !== H.held && thirsty(q)) { n++; const g = geo(q), y = g.y - g.h * g.base - 2 - abs(sin(H.t * 2.1 + g.x)) * 6; spr('p_bubble', g.x, y, 70, { ay: 1 }); spr('p_drop', g.x, y - 36, 0, { h: 34 }); }
  if (giftDue()) { GB.x = H.x; const b = CALM ? 0 : abs(sin(H.t * 3)) * 12; glow(GB.x, GB.y - 50, 120, '255,214,90', .5); shadow(GB.x, GB.y, 54, 11); spr('s/sz_9_4', GB.x, GB.y - b, 0, { h: 104, ay: 1, rot: sin(H.t * 3) * .04 }); }
}
function giftTap(p) { if (!giftDue() || hypot(p.x - GB.x, p.y - GB.y + 52) > max(70, 34 / hs())) return false; const l = LF(), i = (l.gifts || 0) % 7, n = GIFTDAYS[i]; l.gifts = (l.gifts || 0) + 1; l.giftDay = dayKey(); save(); sfx.win(); confetti(); Me.earn(n, 'هَدِيَّةُ الْيَوْمِ'); sheet(`<h2>هَدِيَّةُ الْيَوْمِ</h2><div class="gd">${GIFTDAYS.map((v, j) => `<div class="${j < i ? 'was' : j === i ? 'now' : ''}"><small>${ar(j + 1)}</small>${j < i ? svg('i-check') : j === 6 ? svg('i-chest') : Me.coin(v >= 5 ? 5 : 1, 38)}<b>${ar(v)}</b></div>`).join('')}</div><p class="talk">${MU.gift}</p>`, 'giftp'); speak(MU.gift); return true; }
/* the clock on the wall shows the real time */
function drawClock(q) { const g = geo(q), y = g.y + g.h * (.5 - g.base), r = g.h * .345, d = new Date(), m = d.getMinutes(), h = d.getHours() % 12 + m / 60; c.save(); c.translate(g.x, y); c.fillStyle = '#fffaf0'; ell(0, 0, r * .86, r * .86); c.fill(); c.lineCap = 'round'; c.strokeStyle = '#4a2b1a'; for (const [a, l, w] of [[h / 12, .46, .13], [m / 60, .74, .085]]) { c.lineWidth = r * w; c.beginPath(); c.moveTo(0, 0); c.lineTo(sin(a * TAU) * r * l, -cos(a * TAU) * r * l); c.stroke(); } c.fillStyle = '#d3553c'; ell(0, 0, r * .11, r * .11); c.fill(); c.restore(); }
const HOURS = ['الْوَاحِدَةُ', 'الثَّانِيَةُ', 'الثَّالِثَةُ', 'الرَّابِعَةُ', 'الْخَامِسَةُ', 'السَّادِسَةُ', 'السَّابِعَةُ', 'الثَّامِنَةُ', 'التَّاسِعَةُ', 'الْعَاشِرَةُ', 'الْحَادِيَةَ عَشْرَةَ', 'الثَّانِيَةَ عَشْرَةَ'], hourSay = (h, half) => 'السَّاعَةُ ' + HOURS[(h + 11) % 12] + (half ? ' وَالنِّصْفُ' : '');
function moreWake(q) {
  if (CAT[q.k].act === 'clock') { const d = new Date(), t = hourSay(d.getHours() % 12, d.getMinutes() >= 30); H.act[q.u] = H.t; sfx.ding(); line(t); speak(t); return true; }
  if (!thirsty(q)) return false; const l = LF(), g = geo(q), n = (l.grow ||= {})[q.u] || 0; l.wet[q.u] = dayKey(); for (const k in l.wet) if (l.wet[k] !== dayKey()) delete l.wet[k]; H.act[q.u] = H.t; sfx.splash(); burst(g.x, g.y - g.h * (g.base - .5), 14, { k: 'drop', col: '#bfe8f4', s: 10 }); if (n < 7) { l.grow[q.u] = n + 1; q.s = min(1.7, q.s * 1.02); } l.plants = (l.plants || 0) + 1; Me.earn(1, 'سَقَيْنَا نَبْتَةً'); deed(); line(MU.plant); speak(MU.plant); meCheer('cheer', g.x); return true;
}

/* ---------- the page of games ---------- */
const HM = ['مُحَرَّمٌ', 'صَفَرٌ', 'رَبِيعٌ الْأَوَّلُ', 'رَبِيعٌ الْآخِرُ', 'جُمَادَى الْأُولَى', 'جُمَادَى الْآخِرَةُ', 'رَجَبٌ', 'شَعْبَانُ', 'رَمَضَانُ', 'شَوَّالٌ', 'ذُو الْقَعْدَةِ', 'ذُو الْحِجَّةِ'], WD = ['الْأَحَدُ', 'الِاثْنَانِ', 'الثُّلَاثَاءُ', 'الْأَرْبِعَاءُ', 'الْخَمِيسُ', 'الْجُمُعَةُ', 'السَّبْتُ'];
const dateHTML = () => { const h = hijri(); return `<p class="hd">${svg('i-moon')}<b>${WD[new Date().getDay()]}</b>${h ? `<span>${ar(h.day)} ${HM[h.month - 1]}</span>` : ''}</p>`; };
const NUMS = ['', 'وَاحِدٌ', 'اِثْنَانِ', 'ثَلَاثَةٌ', 'أَرْبَعَةٌ', 'خَمْسَةٌ', 'سِتَّةٌ', 'سَبْعَةٌ', 'ثَمَانِيَةٌ', 'تِسْعَةٌ', 'عَشَرَةٌ'];
const GROUPS = { animal: 'cat bunny bird fish duck butterfly', tool: 'hammer saw nail shovel', home: 'bed chair table sofa mirror', sky: 'sun moon star cloud', ride: 'car bus train plane ship', food: 'apple bread egg cake orange', school: 'book ruler note qalam' };
const OPP = [['كَبِيرٌ', 'صَغِيرٌ'], ['طَوِيلٌ', 'قَصِيرٌ'], ['سَرِيعٌ', 'بَطِيءٌ'], ['حَارٌّ', 'بَارِدٌ'], ['قَرِيبٌ', 'بَعِيدٌ'], ['ثَقِيلٌ', 'خَفِيفٌ'], ['نَظِيفٌ', 'مُتَّسِخٌ'], ['جَدِيدٌ', 'قَدِيمٌ'], ['لَيْلٌ', 'نَهَارٌ'], ['قَوِيٌّ', 'ضَعِيفٌ'], ['سَهْلٌ', 'صَعْبٌ'], ['مَفْتُوحٌ', 'مُغْلَقٌ'], ['صِدْقٌ', 'كَذِبٌ']];
const PLU = { book: 'كُتُبٌ', qalam: 'أَقْلَامٌ', house: 'بُيُوتٌ', tree: 'أَشْجَارٌ', flower: 'أَزْهَارٌ', star: 'نُجُومٌ', key: 'مَفَاتِيحُ', chair: 'كَرَاسِيُّ', car: 'سَيَّارَاتٌ', mosque: 'مَسَاجِدُ', box: 'صَنَادِيقُ', plane: 'طَائِرَاتٌ', ship: 'سُفُنٌ', tent: 'خِيَامٌ', ball: 'كُرَاتٌ', rose: 'وُرُودٌ' };
const SUNL = { sun: 'الشَّمْسُ', star: 'النَّجْمَةُ', apple: 'التُّفَّاحَةُ', flower: 'الزَّهْرَةُ', car: 'السَّيَّارَةُ', tree: 'الشَّجَرَةُ', teddy: 'الدُّبُّ', plane: 'الطَّائِرَةُ' }, MOONL = { moon: 'الْقَمَرُ', house: 'الْبَيْتُ', book: 'الْكِتَابُ', qalam: 'الْقَلَمُ', mosque: 'الْمَسْجِدُ', rose: 'الْوَرْدَةُ', key: 'الْمِفْتَاحُ', ball: 'الْكُرَةُ' };
const ORDERS = [['صَلَوَاتُ الْيَوْمِ', ['الْفَجْرُ', 'الظُّهْرُ', 'الْعَصْرُ', 'الْمَغْرِبُ', 'الْعِشَاءُ']], ['أَرْكَانُ الْإِسْلَامِ', ['الشَّهَادَتَانِ', 'الصَّلَاةُ', 'الزَّكَاةُ', 'الصَّوْمُ', 'الْحَجُّ']], ['فَرَائِضُ الْوُضُوءِ', ['غَسْلُ الْوَجْهِ', 'غَسْلُ الْيَدَيْنِ', 'مَسْحُ الرَّأْسِ', 'غَسْلُ الْقَدَمَيْنِ']], ['أَيَّامُ الْأُسْبُوعِ', ['السَّبْتُ', 'الْأَحَدُ', 'الِاثْنَانِ', 'الثُّلَاثَاءُ', 'الْأَرْبِعَاءُ', 'الْخَمِيسُ', 'الْجُمُعَةُ']], ['نَعُدُّ مِنْ وَاحِدٍ', NUMS.slice(1, 8)]];
const MU = {
  balloon: 'هَدِيَّةٌ مِنَ السَّمَاءِ! الْحَمْدُ لِلَّهِ.', salam: 'السَّلَامُ عَلَيْكُمْ!', shoot: 'مَا أَجْمَلَ النُّجُومَ! سُبْحَانَ اللَّهِ!', gift: 'هَدِيَّةُ الْيَوْمِ لَكُمْ! نَلْتَقِي غَدًا إِنْ شَاءَ اللَّهُ.', plant: 'شَرِبَتِ النَّبْتَةُ وَسَتَكْبُرُ بِإِذْنِ اللَّهِ.',
  odd: 'أَيُّهَا لَا يُشْبِهُ الْبَاقِيَ؟', opp: 'مَا ضِدُّ هَذِهِ الْكَلِمَةِ؟', plural: 'هَذَا وَاحِدٌ، فَمَاذَا نَقُولُ لِلْكَثِيرِ؟', lam: 'هَلْ نَنْطِقُ اللَّامَ فِي أَوَّلِ الْكَلِمَةِ؟', join: 'أَيُّ كَلِمَةٍ تَصْنَعُهَا هَذِهِ الْحُرُوفُ؟', count: 'كَمِ الْعَدَدُ؟ نَعُدُّ مَعًا.', clock: 'كَمِ السَّاعَةُ الْآنَ؟', order: 'نَضْغَطُ بِالتَّرْتِيبِ مِنَ الْأَوَّلِ إِلَى الْآخِرِ.', pat: 'مَاذَا يَأْتِي بَعْدَ ذَلِكَ؟', dhikr: 'نَذْكُرُ اللَّهَ مَعَ كُلِّ حَبَّةٍ.', dhikrDone: 'تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ.',
};
const DHIKR = [['سُبْحَانَ اللَّهِ', 33], ['الْحَمْدُ لِلَّهِ', 33], ['اللَّهُ أَكْبَرُ', 34]];
const wId = id => wordOf(id), tw = d => thumb(d.pic, d.col), clockFace = (h, half) => { const a = ((h % 12) + (half ? .5 : 0)) * 30; return `<svg class="clk" viewBox="-50 -50 100 100"><circle r="46" fill="#fffdf6" stroke="#6b412a" stroke-width="5"/>${Array.from({ length: 12 }, (_, i) => `<text x="${(sin((i + 1) * PI / 6) * 35).toFixed(1)}" y="${(-cos((i + 1) * PI / 6) * 35 + 4.5).toFixed(1)}" text-anchor="middle" font-size="12" stroke="none" fill="#4a2b1a">${ar(i + 1)}</text>`).join('')}<path d="M0 0V-17" transform="rotate(${a})" stroke="#4a2b1a" stroke-width="6"/><path d="M0 0V-26" transform="rotate(${half ? 180 : 0})" stroke="#d3553c" stroke-width="4"/></svg>`; };
/* every game makes a question: what is shown, the answers (the first is right) and what is said at the end */
const QZ = {
  odd: ['الْمُخْتَلِفُ', 'p_basket', lv => { const [a, b] = shuffle(Object.keys(GROUPS)), A = shuffle(GROUPS[a].split(' ')).slice(0, 2 + min(2, lv)), x = wId(pick(GROUPS[b].split(' '))), D = [x, ...A.map(wId)]; return { o: D.map(tw), words: D.map(d => d.w), pics: 1, say: x.w }; }],
  opp: ['الضِّدُّ', 'i-flip', lv => { const [p, ...L] = shuffle(OPP), i = +(random() < .5); const o = [p[1 - i], ...L.slice(0, 1 + min(2, lv)).map(q => pick(q))]; if (lv > 2) o[o.length - 1] = p[i]; return { ask: `<b class="qw">${p[i]}</b>`, said: p[i], o, say: p[1 - i] }; }],
  plural: ['وَاحِدٌ وَكَثِيرٌ', 'p_apple', lv => { const [a, ...L] = shuffle(Object.keys(PLU)), d = wId(a); return { ask: `<span class="qp">${tw(d)}</span><b class="qw">${d.w}</b>`, said: d.w, o: [PLU[a], ...L.slice(0, 1 + min(2, lv)).map(k => PLU[k]), ...(lv > 2 ? [d.w] : [])].filter((w, i, A) => A.indexOf(w) === i), say: PLU[a] }; }],
  lam: ['الشَّمْسُ وَالْقَمَرُ', 'p_sun', lv => { const s = random() < .5, [id, w] = pick(Object.entries(s ? SUNL : MOONL)), d = wId(id), A = [`${svg('i-sun')} لَا، لَامٌ شَمْسِيَّةٌ`, `${svg('i-moon')} نَعَمْ، لَامٌ قَمَرِيَّةٌ`]; return { ask: `${lv > 1 ? '' : `<span class="qp">${tw(d)}</span>`}<b class="qw">${w}</b>`, said: w, o: s ? A : A.reverse(), say: w, keep: 1 }; }],
  join: ['نَصِلُ الْحُرُوفَ', '#ب', lv => { const L = shuffle(someWords(30).filter(d => !/ /.test(d.w))), n = 3 + min(2, lv), F = L.filter(d => lettersOf(d.w).length <= n + 1 && (lv < 2 || lettersOf(d.w).length >= 4)), d = (F.length ? F : L)[0], near = q => +(lettersOf(q.w)[0] === lettersOf(d.w)[0]) * 2 + +(lettersOf(q.w).length === lettersOf(d.w).length), R = L.filter(q => q !== d); if (lv > 1) R.sort((a, b) => near(b) - near(a)); return { ask: `<span class="ql">${lettersOf(d.w).map(q => `<i>${q}</i>`).join('')}</span>`, o: [d, ...R.slice(0, lv > 1 ? 3 : 2)].map(q => q.w), say: d.w }; }],
  count: ['نَعُدُّ', 'i-plus', lv => { const [lo, hi] = [[2, 5], [2, 8], [3, 10], [6, 10]][lv], n = lo + floor(random() * (hi - lo + 1)), d = someWords(3)[0], S = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(k => k !== n && abs(k - n) < 4)).slice(0, lv > 1 ? 3 : 2); return { ask: `<span class="qn">${`<s>${tw(d)}</s>`.repeat(n)}</span>`, o: [n, ...S].map(k => `<b>${ar(k)}</b> ${NUMS[k]}`), say: NUMS[n] }; }],
  clock: ['السَّاعَةُ', 's/yh_1_4', lv => { const h = 1 + floor(random() * 12), f = +(lv > 0 && random() < (lv > 1 ? .6 : .4)), by = k => (h - 1 + k + 12) % 12 + 1, far = shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10]).map(k => [by(k), lv ? +(random() < .5) : 0]), S = lv > 2 ? [[h, 1 - f], ...shuffle([[by(1), f], [by(-1), f], [by(1), 1 - f]]).slice(0, 2)] : far.slice(0, lv > 1 ? 3 : 2); return { ask: clockFace(h, f), o: [[h, f], ...S].map(([k, g]) => hourSay(k, g)), say: hourSay(h, f) }; }],
  pat: ['النَّمَطُ', 'p_star', lv => { const L = someWords(4), P = lv > 2 ? pick([[0, 1, 2], [0, 0, 1, 1], [0, 1, 2, 2]]) : [[0, 1], [0, 1, 1], [0, 1, 2]][lv > 1 ? 1 + floor(random() * 2) : floor(random() * (lv + 1))], n = P.length === 2 ? 5 : P.length === 4 ? 6 : 5 + (random() < .5), S = Array.from({ length: n }, (_, i) => L[P[i % P.length]]), x = L[P[n % P.length]]; D = [x, ...L.filter(d => d !== x).slice(0, 2)]; return { ask: `<span class="qn row1">${S.map(tw).join('')}<i>؟</i></span>`, o: D.map(tw), words: D.map(d => d.w), pics: 1, say: x.w }; }],
};
const GLIST = [...Object.keys(QZ).slice(0, 7).map(k => [k, QZ[k][0], QZ[k][1]]), ['order', 'التَّرْتِيبُ', 'i-list'], ['pat', QZ.pat[0], QZ.pat[1]], ['mem', 'الذَّاكِرَةُ', 'i-copy'], ['bub', 'الْفَقَاقِيعُ', 'p_drop'], ['dhikr', 'مِسْبَحَتِي', 'p_pearl']], gl = k => (LF().glv ||= {})[k] || 0;
const pgGames = () => `<div class="dir gms">${GLIST.map(([k, n, i]) => `<button data-qg="${k}"><i>${bIcon(i)}</i><b>${n}</b>${QZ[k] || k === 'order' ? `<span class="lv3">${[1, 2, 3].map(j => `<u class="${gl(k) >= j ? 'on' : ''}"></u>`).join('')}</span>` : ''}</button>`).join('')}</div>`;
const gHead = t => `<button class="ic bk" data-bk="games" aria-label="رُجُوعٌ">${svg('i-back')}</button><p class="bq"><button class="ic say in" data-bsay="${t}" aria-label="اِسْتِمَاعٌ">${svg('i-on')}</button> <span>${t}</span></p>`, gDots = r => `<p class="dots3">${[0, 1, 2, 3, 4].map(i => `<i class="${i < r ? 'ok' : ''}"></i>`).join('')}</p>`;
function playGame(k) { sfx.pop(); if (k === 'mem') return memory2(); if (k === 'bub') return bubbles(); if (k === 'dhikr') return dhikr(0); if (k === 'order') return orderGame(); quiz(k, 0, 0); }
/* after two wrong tries at one step the right answer glows, so nobody is stuck or left guessing */
const showRight = sel => $('#sheet ' + sel)?.classList.add('hint');
const REDO = {}; /* a missed question comes back two rounds later, or in the next game */
function quiz(k, r, miss, seen = []) {
  hush(); let q, n = 0; const R = REDO[k]; if (R && (r - R.r >= 2 || r < R.r)) { q = R.q; delete REDO[k]; } else do q = QZ[k][2](gl(k)); while (seen.includes(q.say) && n++ < 12); const L = q.keep ? q.o.map((h, i) => [h, i]).sort((a, b) => a[0].includes('i-sun') ? -1 : 1) : shuffle(q.o.map((h, i) => [h, i])), m = BOOK.game = { t: 'qz', k, r, miss, q, seen: [...seen, q.say], wrong: 0 };
  sheet(`${gHead(MU[k])}<div class="qz">${q.ask ? `<div class="qa">${q.ask}</div>` : ''}<div class="qo ${q.pics ? 'pics' : ''}">${L.map(([h, i]) => `<button data-qz="${i}">${h}</button>`).join('')}</div></div>${gDots(r)}`, 'wide book'); paintThumbs($('#sheet')); const ask = () => { if (BOOK.game === m && q.said && recorded(q.said)) speak(q.said); }; if (!r) speak(MU[k], ask); else ask();
}
function quizTap(b) {
  const m = BOOK.game; if (!m || m.t !== 'qz' || m.done || (m.lock && +b.dataset.qz)) return; if (+b.dataset.qz) { m.miss++; b.disabled = true; b.classList.add('no'); sfx.no(); REDO[m.k] ||= { q: m.q, r: m.r }; if (++m.wrong > 1) showRight('[data-qz="0"]'); m.lock = 1; setTimeout(() => { m.lock = 0; }, 700);
    /* what was tapped is said first, then the question */
    const t = m.q.words?.[+b.dataset.qz] ?? b.textContent.replace(/[٠-٩]/g, '').trim(), again = () => { if (BOOK.game === m && !m.done) heard(m.q.said && recorded(m.q.said) ? m.q.said : MU[m.k]); }; if (t && recorded(t)) speak(t, () => setTimeout(again, 200)); else setTimeout(again, 700); return; }
  m.done = 1; b.classList.add('yes'); const dot = document.querySelectorAll('#sheet .dots3 i')[m.r]; flyStar(b, dot); setTimeout(() => dot?.classList.add('ok'), 750); sfx.tick(m.r + 3); const fin = () => speakThen(m.q.say, () => setTimeout(() => { if (BOOK.game !== m || !$('#sheet [data-qz]')) return; m.r < 4 ? quiz(m.k, m.r + 1, m.miss, m.seen) : gameEnd(m.k, m.miss, () => quiz(m.k, 0, 0)); }, 600));
  /* opposites and plurals are heard as a pair */
  if ((m.k === 'opp' || m.k === 'plural') && recorded(m.q.said)) speakThen(m.q.said, () => { if (BOOK.game === m) fin(); }); else fin();
}
/* a clean game goes one step up, a hard one goes a step down */
function gameEnd(k, miss, again) { const l = LF(), v = gl(k), n = l.glv[k] = miss < 2 ? min(3, v + 1) : miss > 3 ? max(0, v - 1) : v; l.played = (l.played || 0) + 1; badgeCheck(); gameWon('games', 6, again, n > v ? `<p class="lv3 up">${[1, 2, 3].map(j => `<u class="${n >= j ? 'on' : ''}${n === j ? ' new' : ''}"></u>`).join('')}</p>` : ''); }
/* the whole list, said in order with each item lit, before the prize */
function recite(m, i, done) { const li = document.querySelectorAll('.os li'); if (BOOK.game !== m || !$('#sheet [data-qo]')) return; li.forEach((e, j) => e.classList.toggle('hot', i === j)); if (i >= m.L.length) return done(); speakThen(m.L[i], () => recite(m, i + 1, done)); }
function orderGame() { hush(); const l = LF(), n = l.ord = ((l.ord ?? -1) + 1) % ORDERS.length, [t, L] = ORDERS[n]; const lv = gl('order'), at = lv ? (lv > 1 ? 0 : 1) : 2, m = BOOK.game = { t: 'ord', L, at, miss: 0, wrong: 0 }; save(); sheet(`${gHead(MU.order)}<h2 class="ot">${t}</h2><ol class="os">${L.map((w, i) => i < m.at ? `<li class="ok">${w}</li>` : '<li></li>').join('')}</ol><div class="qo">${shuffle(L.map((w, i) => [w, i]).slice(at)).map(([w, i]) => `<button data-qo="${i}">${w}</button>`).join('')}</div>`, 'wide book'); const read = i => { if (BOOK.game === m && i < at && $('#sheet [data-qo]')) speak(L[i], () => read(i + 1)); }; speak(MU.order, () => read(0)); }
function orderTap(b) { const m = BOOK.game; if (!m || m.t !== 'ord') return; if (+b.dataset.qo !== m.at) { m.miss++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx.no(); if (++m.wrong > 1) showRight(`[data-qo="${m.at}"]`); return; } m.wrong = 0; b.classList.remove('hint'); b.disabled = true; b.classList.add('gone2'); const li = document.querySelectorAll('.os li')[m.at]; li.textContent = m.L[m.at]; li.className = 'ok'; speak(m.L[m.at]); sfx.tick(m.at); if (++m.at === m.L.length) setTimeout(() => recite(m, 0, () => gameEnd('order', m.miss, orderGame)), 1300); }
/* remembrance is not paid with coins: it is a leaf on the tree of goodness, once a day for each phrase */
function dhikr(i) { hush(); const [t, n] = DHIKR[i], m = BOOK.game = { t: 'dh', i, n, at: 0 }; sheet(`${gHead(MU.dhikr)}<button class="dh" data-dh="1" aria-label="${t}"><svg viewBox="-110 -110 220 220">${Array.from({ length: n }, (_, j) => { const a = j / n * TAU - PI / 2; return `<circle cx="${(cos(a) * 94).toFixed(1)}" cy="${(sin(a) * 94).toFixed(1)}" r="7.600"/>`; }).join('')}</svg><b>${t}</b><em>${ar(0)}</em></button><div class="row">${DHIKR.map(([w], j) => `<button class="btn ${j === i ? '' : 'soft'}" data-dk="${j}">${w}</button>`).join('')}</div>`, 'book'); speak(MU.dhikr, () => { if (BOOK.game === m && !m.at) speak(t); }); }
function dhikrTap(b) { const m = BOOK.game; if (!m || m.t !== 'dh') return; if (m.at >= m.n) { if (Date.now() - m.end > 1500) dhikr(m.i); return; } b.querySelectorAll('circle')[m.at].classList.add('on'); m.at++; const em = b.querySelector('em'); em.textContent = ar(m.at); if (!CALM) em.animate([{ transform: 'scale(1.4)' }, { transform: 'none' }], 180); play('note', { v: .25, rate: 1 }); if (m.at < m.n) return; m.end = Date.now(); const l = LF(), D = l.dhk ||= {}; if (D[m.i] !== dayKey()) { D[m.i] = dayKey(); l.dhN = (l.dhN || 0) + 1; deed(); } save(); sfx.win(); b.classList.add('yes'); speak(MU.dhikrDone); }
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; if (d.qg) playGame(d.qg); else if (d.qz) quizTap(b); else if (d.qo) orderTap(b); else if (d.dh) dhikrTap(b); else if (d.dk && +d.dk !== BOOK.game?.i) { sfx.pop(); dhikr(+d.dk); } else if (d.todo) { sfx.pop(); const s = $('#sheet .dir'), on = s.classList.toggle('left'); b.setAttribute('aria-pressed', on); } });
BTABS.splice(3, 0, ['games', 'أَلْعَابِي', 'i-heart']);
BADGES.push(['games', 'حُبُّ التَّعَلُّمِ', 's/yh_8_3', [3, 15, 40], () => LF().played || 0], ['plants', 'سَقْيُ الزَّرْعِ', 'p_drop', [3, 15, 40], () => LF().plants || 0], ['dhikr', 'ذِكْرُ اللَّهِ', 'p_pearl', [1, 10, 30], () => LF().dhN || 0]);
/* every line of this file that is read aloud, for the audio script */
const MORE_SAY = [['الْمَدِينَةُ', [MU.balloon, MU.salam, MU.shoot]], ['بَيْتِي', [MU.gift, MU.plant]], ['أَلْعَابِي', ['odd', 'opp', 'plural', 'lam', 'join', 'count', 'clock', 'order', 'pat', 'dhikr', 'dhikrDone'].map(k => MU[k])], ['الْأَضْدَادُ', OPP.flat()], ['الْجَمْعُ', Object.values(PLU)], ['اللَّامُ', [...Object.values(SUNL), ...Object.values(MOONL)]], ['الْأَعْدَادُ', NUMS.slice(1)], ['السَّاعَةُ', [0, 1].flatMap(f => HOURS.map((_, i) => hourSay(i + 1, f)))], ['التَّرْتِيبُ', ORDERS.slice(0, 4).flatMap(o => o[1])], ['مِسْبَحَتِي', DHIKR.map(d => d[0])]];
