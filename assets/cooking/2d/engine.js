/* Engine: view, sprites, sound, voice, particles, shared painting helpers.
   World units: a 760x760 play box, x from -380 to 380 and y from 0 to 760, always
   fully visible between the top and bottom bars. The scene bleeds past it. */
'use strict';
const $ = s => document.querySelector(s);
const TAU = Math.PI * 2, { min, max, abs, sin, cos, PI, hypot, floor, random } = Math;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - (1 - clamp(t)) ** 3;
const back = t => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
const rnd = (a, b) => a + random() * (b - a);
const pick = a => a[floor(random() * a.length)];
const mix = (a, b, t) => { const h = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)); const p = h(a), q = h(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], clamp(t))))})`; };
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches || !!window.Me?.pref.calm;
document.documentElement.classList.toggle('calm', CALM);
const DIR = 'assets/cooking/2d/';
const beat = v => CALM ? 0 : v;   /* every ongoing wobble and pulse passes through here, so calm mode stills them */

/* ---------- view ---------- */
const cv = $('#cv'); let c = cv.getContext('2d');
const V = { w: 0, h: 0, s: 1, ox: 0, oy: 0, L: 0, R: 0, T: 0, B: 0, wide: true, short: false };
function layout() {
  const d = min(devicePixelRatio || 1, 2) * (window.Me?.pref.pic === 2 ? .6 : 1), w = innerWidth, h = innerHeight;
  cv.width = w * d; cv.height = h * d;
  const short = h < 520 && w > h, top = short ? 56 : 78, bot = short ? 52 : w < 700 ? 96 : 92;
  const s = min((h - top - bot) / 760, w / 760);
  Object.assign(V, { w, h, d, s, short, wide: w > h, ox: w / 2, oy: top + (h - top - bot - 760 * s) / 2 });
  c.imageSmoothingQuality = 'high'; V.L = -w / 2 / s; V.R = -V.L; V.T = -V.oy / s; V.B = (h - V.oy) / s;
}
addEventListener('resize', layout); layout();
const toWorld = e => ({ x: (e.clientX - V.ox) / V.s, y: (e.clientY - V.oy) / V.s });

/* ---------- sprites ---------- */
const IMG = {};
const PIECE_SIZE = { carrot: 172, tomato: 165, pepper: 170, cheese: 130, shred: 170, olive: 135, scallion: 105, date: 130, thyme: 150 };
const NAMES = ['bg', 'bg_blur', 'table',
  ...'carrot cheese date dough egg flour honey oil olive pepper scallion thyme tomato'.split(' ').map(n => 'ing_' + n),
  ...'layla omar sara yusuf zayd'.split(' ').map(n => 'char_' + n),
  ...'board bowl burner caketin colander jar knife knob oven pan pin pitcher pot spoon tap tin whisk'.split(' ').map(n => 'tool_' + n),
  ...'soup pie omelet cake bread'.split(' ').map(n => 'dish_' + n), 'food_pie', 'food_bread', 'food_oil', 'dough_raw', 'dough_baked', 'cake_raw', 'cake_baked', 'egg_yolk', 'mud', ...Object.keys(PIECE_SIZE).map(k => 'piece_' + k)];
const loadAll = onStep => { let n = 0; return Promise.all(NAMES.map(k => new Promise(res => { const i = new Image(); i.onload = i.onerror = () => { onStep(++n / NAMES.length); res(); }; i.src = SRC[k] || DIR + k + '.webp'; IMG[k] = i; }))); };
/* draw a sprite: x,y is the anchor point (ax,ay as fractions of the sprite) */
function spr(n, x, y, w, o = {}) {
  const i = IMG[n]; if (!i || !i.width) return;
  const h = w * i.height / i.width;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * (o.sx ?? 1), o.sy ?? 1);
  if (o.a != null) c.globalAlpha *= o.a;
  c.drawImage(i, -w * (o.ax ?? .5), -h * (o.ay ?? .5), w, h); c.restore();
}
const ell = (x, y, rx, ry, r = 0) => { c.beginPath(); c.ellipse(x, y, max(0, rx), max(0, ry), r, 0, TAU); };
/* soft round spots are painted once and stretched */
const SPOTS = {};
function soft(rgb, from = 0, mid = 0) { const key = rgb + from; let e = SPOTS[key]; if (e) return e; e = SPOTS[key] = document.createElement('canvas'); e.width = e.height = 128; const g = e.getContext('2d'), r = g.createRadialGradient(64, 64, 64 * from, 64, 64, 64); r.addColorStop(0, `rgb(${rgb})`); if (mid) r.addColorStop(mid, `rgba(${rgb},${mid})`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return e; }
function shadow(x, y, rx, ry, a = .34) { const k = c.globalAlpha; c.globalAlpha = k * clamp(a); c.drawImage(soft('60,28,10', .2, .6), x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = k; }
function glow(x, y, r, rgb, a) { const k = c.globalAlpha; c.globalAlpha = k * clamp(a); c.drawImage(soft(rgb), x - r, y - r, r * 2, r * 2); c.globalAlpha = k; }
function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function star(x, y, r, rot = 0) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - PI / 2 + i * PI / 5, q = i % 2 ? r * .5 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); }
function label(t, x, y, size, col = '#4a2b1a', halo = '#fff6e1') {
  c.save(); c.font = `700 ${size}px Marhey,'Baloo Bhaijaan 2',sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.lineJoin = 'round';
  if (halo) { c.strokeStyle = halo; c.lineWidth = size * .28; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y); c.restore();
}

/* ---------- vessels: rim ellipse as measured on each painting ---------- */
const RIM = { tool_tin: [.502, .39, .398, .218], tool_bowl: [.498, .247, .455, .185], tool_colander: [.5, .243, .368, .205], tool_pan: [.45, .522, .4, .315] };
function vessel(n, x, y, w) { const i = IMG[n], h = w * i.height / i.width, r = RIM[n]; return { n, x, y, w, h, cx: x + (r[0] - .5) * w, cy: y + (r[1] - .5) * h, rx: r[2] * w, ry: r[3] * h }; }
function inVessel(v, fn) { c.save(); ell(v.cx, v.cy, v.rx, v.ry); c.clip(); fn(); c.restore(); }
/* liquid surface at level 0..1; returns its ellipse so things can float on it */
function liquid(v, l, col, edge) {
  const e = { x: v.cx, y: v.cy + (1 - l) * v.ry * .85 + v.ry * .06, rx: v.rx * (.66 + .31 * l), ry: v.ry * (.62 + .32 * l) };
  inVessel(v, () => {
    ell(e.x, e.y, e.rx, e.ry); const g = c.createLinearGradient(e.x - e.rx, e.y - e.ry, e.x + e.rx, e.y + e.ry); g.addColorStop(0, edge || col); g.addColorStop(.45, col); g.addColorStop(1, col); c.fillStyle = g; c.fill();
    c.lineWidth = 5; c.strokeStyle = 'rgba(90,45,10,.28)'; c.stroke();
    ell(e.x - e.rx * .4, e.y - e.ry * .5, e.rx * .32, e.ry * .1, -.15); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
  });
  return e;
}

/* ---------- small painted food pieces ---------- */
const PIECE = {};
function piece(k) {
  if (PIECE[k]) return PIECE[k];
  const art = IMG['piece_' + k];
  if (art && art.width) { const t = document.createElement('canvas'); t.width = t.height = 240; const s = PIECE_SIZE[k] / Math.max(art.width, art.height); t.getContext('2d').drawImage(art, 120 - art.width * s / 2, 120 - art.height * s / 2, art.width * s, art.height * s); return PIECE[k] = t; }
  const t = document.createElement('canvas'); t.width = t.height = 240; const p = t.getContext('2d'); p.scale(2.5, 2.5); p.translate(48, 48); p.lineJoin = p.lineCap = 'round';
  const E = (x, y, a, b, f, s, r = 0) => { p.beginPath(); p.ellipse(x, y, a, b, r, 0, TAU); if (f) { p.fillStyle = f; p.fill(); } if (s) { p.strokeStyle = s; p.stroke(); } };
  const P = (pts, f, s) => { p.beginPath(); pts.forEach(q => p.lineTo(...q)); p.closePath(); p.fillStyle = f; p.fill(); if (s) { p.strokeStyle = s; p.stroke(); } };
  p.lineWidth = 3.5;
  if (k === 'carrot') { E(0, 5, 34, 25, '#c4570f'); E(0, 0, 34, 25, '#f58a24', '#a8480d'); E(0, 0, 20, 14, '#ffa94a'); p.lineWidth = 2; for (let i = 0; i < 8; i++) { p.beginPath(); p.moveTo(cos(i * .785) * 7, sin(i * .785) * 5); p.lineTo(cos(i * .785) * 17, sin(i * .785) * 12); p.strokeStyle = '#e87715'; p.stroke(); } }
  if (k === 'tomato') { P([[-34, -8], [0, -30], [34, -6], [20, 22], [-20, 24]], '#d92f1e', '#8f1a10'); P([[-22, -6], [0, -20], [22, -5], [13, 12], [-13, 13]], '#ff7457'); for (const q of [[-9, -2], [5, -8], [9, 4], [-4, 7]]) E(...q, 4, 2.6, '#ffe39a', 0, .5); }
  if (k === 'pepper') { p.lineWidth = 12; p.strokeStyle = '#1f6e22'; p.beginPath(); p.ellipse(0, 2, 26, 19, 0, 0, TAU); p.stroke(); p.lineWidth = 6; p.strokeStyle = '#63b84a'; p.beginPath(); p.ellipse(0, 0, 26, 18, 0, 0, TAU); p.stroke(); E(-14, -14, 5, 3, '#c5ecab'); }
  if (k === 'cheese') { P([[-24, -10], [4, -22], [26, -8], [26, 10], [-2, 24], [-24, 8]], '#f1c544', '#a9761c'); P([[-24, -10], [4, -22], [26, -8], [-2, 5]], '#ffe58c'); }
  if (k === 'shred') { p.lineWidth = 15; p.strokeStyle = '#b98624'; p.beginPath(); p.moveTo(-26, 7); p.quadraticCurveTo(0, -17, 27, 2); p.stroke(); p.lineWidth = 10; p.strokeStyle = '#ffe28a'; p.stroke(); }
  if (k === 'olive') { E(0, 4, 26, 21, '#4d5a16'); E(0, 0, 26, 20, '#93a23a', '#4d5a16'); E(-4, -4, 19, 12, '#a9b750'); E(0, 1, 10, 7, '#5a3a1c', '#4a5514'); }
  if (k === 'scallion') { E(0, 7, 18, 14, '#2f8a34', '#1d6424'); E(0, -2, 18, 13, '#a7db7a', '#2f8a34'); E(0, -2, 9, 6, '#4d9c41'); }
  if (k === 'date') { P([[-22, -12], [6, -20], [24, -4], [14, 18], [-16, 16]], '#6b2c14', '#3c1508'); E(-4, -5, 12, 5, '#a8552f', 0, -.3); }
  if (k === 'thyme') { p.strokeStyle = '#5d7434'; p.lineWidth = 3; p.beginPath(); p.moveTo(-20, 10); p.lineTo(20, -10); p.stroke(); for (let i = -2; i < 3; i++) { E(i * 9 - 3, -i * 4.5 - 7, 7, 4, '#5f8a34', '#3d5e20', .5); E(i * 9 + 3, -i * 4.5 + 7, 7, 4, '#75a344', '#3d5e20', .5); } }
  if (k === 'zaatar') { for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 5.4 * Math.sqrt(i); E(cos(a) * r, sin(a) * r * .7, 5.5, 3.6, ['#4b6420', '#6d8631', '#3a4d18'][i % 3], 0, i); } for (let i = 0; i < 9; i++) E(cos(i * 2.2) * i * 3.2, sin(i * 2.2) * i * 2.2, 4, 2.6, '#f6e3ae', '#b48f45', i); }
  if (k === 'oil') { E(0, 0, 40, 25, 'rgba(196,164,24,.34)'); E(3, 2, 30, 17, 'rgba(240,214,84,.4)'); E(-15, -9, 9, 3, 'rgba(255,255,240,.7)', 0, -.3); }
  /* the same soft light as the painted pictures: warm from the upper left, deeper toward the lower right, a fine grain */
  if (k !== 'oil') {
    p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'source-atop';
    const g = p.createLinearGradient(50, 40, 190, 205); g.addColorStop(0, 'rgba(255,240,200,.42)'); g.addColorStop(.48, 'rgba(255,240,200,0)'); g.addColorStop(1, 'rgba(84,36,10,.38)'); p.fillStyle = g; p.fillRect(0, 0, 240, 240);
    for (let i = 0; i < 260; i++) { p.fillStyle = i % 2 ? 'rgba(255,246,220,.2)' : 'rgba(90,40,12,.16)'; p.fillRect((i * 97) % 236, (i * 61 + i * i * 7) % 236, 5, 2); }
  }
  return PIECE[k] = t;
}
const drawPiece = (k, x, y, s, r = 0, a = 1) => { c.save(); c.translate(x, y); c.rotate(r); c.globalAlpha *= a; c.drawImage(piece(k), -s / 2, -s / 2, s, s); c.restore(); };

/* ---------- rolled dough and its toppings (kept through roll, season and bake) ---------- */
function dough(x, y, r, tops, bake = 0) {
  c.save(); c.translate(x, y); shadow(0, r * .12, r * 1.12, r * .7);
  const path = (k, dy) => { c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, q = r * k * (1 + .014 * sin(a * 3 + 1) + .007 * sin(a * 7)); c.lineTo(cos(a) * q, sin(a) * q * .6 + dy); } c.closePath(); };
  const art = IMG.dough_raw;
  if (art && art.width) { const w = r * 2.08, h = w * .65; c.drawImage(art, -w / 2, -h / 2, w, h); if (bake > 0) { c.save(); c.globalAlpha = min(1, bake); c.drawImage(IMG.dough_baked, -w / 2, -h / 2, w, h); c.restore(); } }
  else {
  path(1, r * .06); c.fillStyle = mix('#d9ac6c', '#a7622a', bake); c.fill();
  path(1, 0); const g = c.createRadialGradient(-r * .3, -r * .25, r * .1, 0, 0, r); g.addColorStop(0, mix('#fff6dc', '#f7d58e', bake)); g.addColorStop(1, mix('#f1d9a8', '#d98f41', bake)); c.fillStyle = g; c.fill(); c.lineWidth = 4; c.strokeStyle = '#a9773f'; c.stroke();
  path(.83, 1); c.fillStyle = mix('#f8e5bb', '#efc276', bake); c.fill(); c.strokeStyle = 'rgba(169,119,63,.4)'; c.lineWidth = 3; c.stroke();
  }
  for (const t of tops || []) drawPiece(t.k, t.x * r, t.y * r * .6, t.s * r, t.r);
  c.restore();
}

/* ---------- friends: breathe, blink, hop ---------- */
const EYES = { layla: [279, 248, 399, 255, 33, '#d99c74'], omar: [244, 209, 355, 210, 27, '#edb791'], sara: [246, 219, 364, 231, 31, '#eab48f'], yusuf: [279, 243, 410, 236, 33, '#d99a6c'], zayd: [252, 256, 386, 249, 33, '#dba077'] };
const hop = {};
function friend(id, x, y, h, t, o = {}) {
  const n = 'char_' + id, i = IMG[n]; if (!i.width) return;
  const seed = id.charCodeAt(0) * 1.7, j = hop[id] || 0, br = CALM ? 0 : sin(t * 2.1 + seed), k = h / i.height, w = i.width * k;
  c.save(); c.translate(x, y - abs(sin(j * PI * 2)) * h * .11 * min(1, j * 2)); c.rotate(CALM ? 0 : sin(t * 1.3 + seed) * .014 + (o.lean || 0)); const squash = j && !CALM ? max(0, 1 - abs(sin(j * PI * 2)) * 2.6) * min(1, j * 3) : 0; c.scale(1 - br * .006 + squash * .03, 1 + br * .011 - squash * .045);
  c.drawImage(i, -w / 2, -h, w, h);
  const b = (t + seed) % 3.7, e = EYES[id], shut = b < .15 || o.happy;
  if (shut) { c.scale(k, k); c.translate(-i.width / 2, -i.height); for (const q of [0, 2]) { ell(e[q], e[q + 1], e[4] * 1.08, e[4]); c.fillStyle = e[5]; c.fill(); c.beginPath(); o.happy ? c.arc(e[q], e[q + 1] + 14, e[4] * .82, PI * 1.12, PI * 1.88) : c.arc(e[q], e[q + 1] - 12, e[4] * .9, PI * .13, PI * .87); c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = '#3a2013'; c.stroke(); } }
  c.restore();
}
const cheer = (id, v = 1) => { hop[id] = v; };

/* ---------- particles ---------- */
let parts = [];
const add = p => { if (parts.length < 420) parts.push(Object.assign({ vx: 0, vy: 0, g: 0, t: 0, life: 1, s: 10, r: 0, vr: 0, k: 'dot', col: '#fff' }, p)); };
function burst(x, y, n, o = {}) { if (CALM) n = n / 3 | 0; for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.4, 1) * (o.v || 380); add({ x, y, vx: cos(a) * v, vy: sin(a) * v - (o.up || 120), g: o.g ?? 900, life: rnd(.5, 1.1), s: rnd(.6, 1.2) * (o.s || 16), r: rnd(0, 6), vr: rnd(-8, 8), k: o.k || 'star', col: Array.isArray(o.col) ? pick(o.col) : o.col || '#ffc93c' }); } }
const steam = (x, y, s = 40) => add({ k: 'steam', x: x + rnd(-1, 1) * s, y, vx: rnd(-8, 8), vy: rnd(-90, -55), life: rnd(1.2, 2), s: s * rnd(.6, 1.1), r: rnd(0, 6) });
function confetti() { for (let i = 0; i < (CALM ? 25 : 150); i++) add({ k: 'conf', x: rnd(V.L, V.R), y: V.T - rnd(10, 500), vx: rnd(-50, 50), vy: rnd(200, 380), life: rnd(3, 5), s: rnd(12, 22), r: rnd(0, 6), vr: rnd(-7, 7), col: pick(['#d3553c', '#2c8780', '#f2ab2e', '#fff3d6', '#e58aa5']) }); }
/* nothing is written on screen without a voice: counts are spoken, and the other pop-ups are pictures */
const COUNT = ['وَاحِدٌ', 'اِثْنَانِ', 'ثَلَاثَةٌ', 'أَرْبَعَةٌ', 'خَمْسَةٌ', 'سِتَّةٌ', 'سَبْعَةٌ', 'ثَمَانِيَةٌ', 'تِسْعَةٌ', 'عَشَرَةٌ'];
const POP = { 'مُمْتَازٌ!': '⭐', 'رَائِعٌ!': '🌟', 'لَمْ يَنْضَجْ بَعْدُ!': '⏳', 'هُنَا كَعْكَةٌ!': '✋' };
const say2 = (t, x, y, col = '#d3553c') => { const n = +String(t).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); if (COUNT[n - 1]) speak(COUNT[n - 1]); t = POP[t] || t; parts = parts.filter(p => p.k !== 'txt'); add({ k: 'txt', txt: t, x, y, vy: -70, life: 1.3, s: 46, col }); };
function stepParts(dt) { for (const p of parts) { p.t += dt; if (p.k === 'txt') p.vy *= Math.pow(.12, dt); if (p.k === 'conf') p.x += sin(p.t * 3 + p.r) * 55 * dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.floor != null && p.y > p.floor) p.t = 9e9; } parts = parts.filter(p => p.t < p.life); }
function drawParts() {
  for (const p of parts) {
    const f = p.t / p.life, a = clamp((1 - f) * 2.5); c.save(); c.globalAlpha = a; c.fillStyle = p.col;
    if (p.k === 'txt') { const s = back(min(1, p.t * 5)); label(p.txt, p.x, p.y, p.s * s + .1, p.col); }
    else if (p.k === 'ring') { const r = p.s * (.3 + ease(f) * .9); ell(p.x, p.y, r, r * (p.sq || 1)); c.globalAlpha = 1 - f; c.strokeStyle = p.col; c.lineWidth = 6 * (1 - f) + 1; c.stroke(); }
    else if (p.k === 'puff') { c.globalAlpha = 1; glow(p.x, p.y, p.s * (1 + f * 2.2), '255,250,236', (1 - f) * .75); }
    else if (p.k === 'steam') { const s = p.s * (.6 + f); c.globalAlpha = 1; glow(p.x, p.y, s, '255,255,255', sin(f * PI) * .3); }
    else if (p.k === 'bub') { ell(p.x, p.y, p.s, p.s); c.fillStyle = 'rgba(235,250,255,.4)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.5; c.stroke(); ell(p.x - p.s * .35, p.y - p.s * .35, p.s * .2, p.s * .2); c.fillStyle = '#fff'; c.fill(); }
    else if (p.k === 'heart') { const s = p.s * back(min(1, p.t * 4)); c.translate(p.x + sin(p.t * 5) * 8, p.y); c.beginPath(); c.moveTo(0, s * .8); c.bezierCurveTo(-s * 1.3, -s * .1, -s * .6, -s, 0, -s * .3); c.bezierCurveTo(s * .6, -s, s * 1.3, -s * .1, 0, s * .8); c.fill(); }
    else if (p.k === 'conf') { c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, cos(p.r * 1.7)); c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); }
    else if (p.k === 'star') { star(p.x, p.y, p.s * (1 - clamp(f * 2 - 1) * .7), p.r); c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(120,60,10,.45)'; c.stroke(); }
    else if (p.k === 'drop') { ell(p.x, p.y, p.s * .5, p.s, Math.atan2(-p.vx, p.vy)); c.fill(); }
    else if (p.k === 'pc') drawPiece(p.col, p.x, p.y, p.s, p.r);
    else { ell(p.x, p.y, p.s, p.s); c.fill(); }
    c.restore();
  }
}

/* ---------- pointing hand for wordless demos ---------- */
const HANDPIC = (() => { const e = document.createElement('canvas'); e.width = 320; e.height = 440; const g = e.getContext('2d'); g.scale(2, 2); g.translate(64, 40);   /* drawn once: a blurred shadow on every frame is slow on an old tablet */
  g.beginPath(); g.moveTo(-13, 6); g.quadraticCurveTo(0, -14, 13, 6); g.lineTo(13, 50); g.quadraticCurveTo(26, 42, 34, 54); g.quadraticCurveTo(46, 48, 52, 62); g.quadraticCurveTo(66, 60, 66, 78); g.lineTo(62, 112); g.quadraticCurveTo(56, 136, 30, 136); g.lineTo(6, 136); g.quadraticCurveTo(-12, 134, -22, 114); g.lineTo(-42, 82); g.quadraticCurveTo(-38, 66, -22, 76); g.lineTo(-13, 86); g.closePath();
  g.shadowColor = 'rgba(60,28,10,.45)'; g.shadowBlur = 28; g.shadowOffsetY = 14; const q = g.createLinearGradient(-30, 0, 60, 130); q.addColorStop(0, '#fffdf6'); q.addColorStop(1, '#f7dfbb'); g.fillStyle = q; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#8a5a3a'; g.stroke(); return e; })();
function hand(x, y, down) {
  c.save(); c.translate(x, y); c.rotate(-.3); const k = down ? .92 : 1.06; c.scale(k, k);
  if (down) { ell(0, 0, 30, 30); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 7; c.stroke(); }
  c.drawImage(HANDPIC, -64, -40, 160, 220); c.restore();
}

/* ---------- sound: clips in sounds.js, mixed gently and lowered while a voice speaks ---------- */
const S = { on: true, ctx: null, amb: {}, buf: {}, asked: {}, out: null };
function audio() {
  try {
    if (!S.ctx) {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      S.ctx = new (window.AudioContext || window.webkitAudioContext)(); const k = S.ctx.createDynamicsCompressor(); k.threshold.value = -9; k.knee.value = 6; k.ratio.value = 4; k.attack.value = .004; k.release.value = .18;
      S.out = S.ctx.createGain(); S.out.connect(k).connect(S.ctx.destination);
      unpackSfx();
    }
    if (S.ctx.state !== 'running') S.ctx.resume().catch(() => {});
  } catch (e) {}
}
/* the clips are unpacked a few at a time; one that is wanted now goes first */
function sfxOne(n) { const q = window.COOK_SFX?.[n]; if (!q || S.asked[n] || !S.ctx) return; S.asked[n] = 1; const raw = Uint8Array.from(atob(q[1]), x => x.charCodeAt(0)); S.ctx.decodeAudioData(raw.buffer, b => { S.buf[n] = b; }, () => {}); }
function unpackSfx() { const n = Object.keys(window.COOK_SFX || {}).find(n => !S.asked[n]); if (n) { sfxOne(n); setTimeout(unpackSfx, 40); } }
const talking = () => !!(vo && !vo.paused && !vo.ended);
/* one-shot: volume, pitch, delay, left/right position (-1..1); waits briefly if it is still decoding */
function play(n, { v = 1, rate = 1, at = 0, pan = 0 } = {}, tries = 8) {
  if (!S.on || !S.ctx) return; const b = S.buf[n]; if (!b) { sfxOne(n); if (tries && window.COOK_SFX?.[n]) setTimeout(() => play(n, { v, rate, at, pan }, tries - 1), 40); return; }
  const o = S.ctx.createBufferSource(), g = S.ctx.createGain(); o.buffer = b; o.playbackRate.value = rate; g.gain.value = v * (talking() ? .6 : 1); let end = g;
  if (pan && S.ctx.createStereoPanner) { end = S.ctx.createStereoPanner(); end.pan.value = clamp(pan, -1, 1); g.connect(end); } o.connect(g); end.connect(S.out); o.start(S.ctx.currentTime + at);
}
/* loops: call every frame while the sound should be heard; it fades by itself */
function amb(k, v, rate = 1) {
  let a = S.amb[k]; if (!a) { const b = S.buf[k]; if (v && S.ctx) sfxOne(k); if (!b || !v || !S.on || !S.ctx) return; const o = S.ctx.createBufferSource(), g = S.ctx.createGain(); o.buffer = b; o.loop = true; o.loopStart = .1; o.loopEnd = .1 + window.COOK_SFX[k][0]; g.gain.value = 0; o.connect(g).connect(S.out); o.start(0, .1 + random() * 3); a = S.amb[k] = { g, o, want: 0 }; }
  a.want = max(a.want, v); a.o.playbackRate.setTargetAtTime(rate, S.ctx.currentTime, .08);
}
function stepAmb() { if (S.ctx) for (const k in S.amb) { const a = S.amb[k], v = S.on ? a.want * (talking() ? .5 : 1) : 0; a.g.gain.setTargetAtTime(v, S.ctx.currentTime, v ? .05 : .1); a.want = 0; } }
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19].map(n => 2 ** (n / 12)); let lastChop = 0;
const sfx = {
  pop: () => play('pop', { v: 1, rate: rnd(.95, 1.08) }),
  tick: i => play('note', { v: .42, rate: SCALE[max(0, i) % 9] }),
  chop: () => { lastChop = (lastChop + 1 + floor(random() * 3)) % 4; play('chop' + lastChop, { v: .95, rate: rnd(.94, 1.07) }); },
  tumble: () => play('tumble', { v: .6, rate: rnd(.92, 1.08), pan: .35 }),
  no: () => play('no', { v: .5 }),
  ding: () => play('ding', { v: .6 }),
  splash: () => play('splash', { v: .8, rate: rnd(.85, 1.2) }),
  win: () => play('win', { v: .6 }),
  serve: () => play('serve', { v: .75 }),
  whoosh: () => play('whoosh', { v: .5, rate: rnd(.92, 1.08) }),
};
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); S.ctx?.suspend(); } else if (S.ctx) S.ctx.resume().catch(() => {}); });

/* ---------- voice: studio recordings only ---------- */
let voTok = 0, vo = null;
function hush() { voTok++; Guide.talk(''); if (vo) { vo.onended = vo.onerror = null; vo.pause(); vo = null; } if (window.speechSynthesis) speechSynthesis.cancel(); }
function speak(text, done) {
  hush(); Guide.talk(text); const tok = voTok; let fired = false;
  const fin = () => { if (!fired && tok === voTok) { fired = true; done && done(); } };
  if (!S.on || document.hidden) { setTimeout(fin, 900); return; }
  const file = window.COOK_VOICE?.[GENDER()]?.[text] || window.EXTRA_VOICE?.[GENDER()]?.[text];
  const device = () => setTimeout(fin, 900 + text.length * 34); /* no recording yet: the words stay on screen long enough to be read */
  if (!file) return device();
  vo = new Audio(window.CLIP?.(file) || `audio/clips/${file}.mp3`); vo.onended = fin; vo.onerror = device; const p = vo.play(); p && p.catch(e => { if (e.name === 'AbortError') return; if (e.name === 'NotAllowedError') return addEventListener('pointerup', () => { if (tok === voTok) speak(text, done); }, { once: true, capture: true });   /* said on the first touch */ device(); });
  setTimeout(fin, 11000);
}
