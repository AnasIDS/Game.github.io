/* Walls, floors and outdoor backdrops: used by the home and by the indoor helping tasks. */
const shadeHex = (h, k) => { const v = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).map(x => Math.round(k > 0 ? x + (255 - x) * k : x * (1 + k))); return '#' + v.map(x => clamp(x, 0, 255).toString(16).padStart(2, '0')).join(''); };
const tileCache = {};
function tilePat(key, s, fn) { if (!tileCache[key]) { const q = document.createElement('canvas'); q.width = q.height = s * 2; const g = q.getContext('2d'); g.scale(2, 2); fn(g, s); tileCache[key] = q; } const p = c.createPattern(tileCache[key], 'repeat'); p.setTransform(new DOMMatrix().scale(.5)); return p; }
const gstar = (g, x, y, r, n = 5, k = .48) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -PI / 2 + i * PI / n, q = i % 2 ? r * k : r; g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.closePath(); };
const gflower = (g, x, y, r, col, mid) => { g.fillStyle = col; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + cos(i * TAU / 5) * r * .6, y + sin(i * TAU / 5) * r * .6, r * .5, 0, TAU); g.fill(); } g.fillStyle = mid; g.beginPath(); g.arc(x, y, r * .36, 0, TAU); g.fill(); };
const WALLS = [
  { id: 'cream', base: '#fbe9c8', rail: '#e8c58a', fn: (g, s) => { g.fillStyle = 'rgba(214,160,90,.2)'; for (const [x, y] of [[20, 20], [60, 60]]) { gstar(g, x, y, 7, 4, .4); g.fill(); } } },
  { id: 'sky', base: '#bfe2ea', rail: '#fff6e1', fn: g => { g.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y, k] of [[22, 24, 1], [62, 62, .8]]) for (const [a, b, r] of [[-9, 2, 7], [0, -2, 9], [10, 2, 7], [0, 4, 8]]) { g.beginPath(); g.arc(x + a * k, y + b * k, r * k, 0, TAU); g.fill(); } } },
  { id: 'rose', base: '#f8d3d8', rail: '#fff6e1', fn: g => { gflower(g, 20, 20, 9, '#ee8ba6', '#fff0c0'); gflower(g, 60, 60, 9, '#ffffff', '#f6c343'); } },
  { id: 'mint', base: '#cfe8cf', rail: '#fff6e1', fn: g => { g.fillStyle = 'rgba(80,150,100,.4)'; for (const [x, y] of [[20, 22], [60, 62]]) for (const a of [-.7, .7]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, -8, 4, 10, 0, 0, TAU); g.fill(); g.restore(); } } },
  { id: 'stripe', base: '#f6dfae', rail: '#c9573f', fn: (g, s) => { g.fillStyle = 'rgba(217,120,70,.28)'; g.fillRect(0, 0, 20, s); g.fillRect(40, 0, 20, s); } },
  { id: 'night', base: '#33508a', rail: '#f3cf6a', dark: 1, fn: g => { g.fillStyle = '#ffe9a8'; gstar(g, 20, 22, 7); g.fill(); gstar(g, 62, 58, 5); g.fill(); g.beginPath(); g.arc(58, 20, 1.8, 0, TAU); g.arc(24, 62, 1.8, 0, TAU); g.fill(); } },
  { id: 'arab', base: '#2f8f88', rail: '#f3cf6a', dark: 1, fn: (g, s) => { g.strokeStyle = 'rgba(255,238,190,.55)'; g.lineWidth = 2; for (const [x, y] of [[40, 40], [0, 0], [80, 0], [0, 80], [80, 80]]) { for (const r of [0, PI / 4]) { g.save(); g.translate(x, y); g.rotate(r); g.strokeRect(-17, -17, 34, 34); g.restore(); } } } },
  { id: 'lilac', base: '#ddcdf0', rail: '#fff6e1', fn: g => { g.fillStyle = 'rgba(255,255,255,.85)'; for (const x of [10, 30, 50, 70]) for (const y of [10, 30, 50, 70]) { g.beginPath(); g.arc(x + (y % 40 > 20 ? 10 : 0), y, 3.2, 0, TAU); g.fill(); } } },
  { id: 'brick', base: '#d98a63', rail: '#fff0d0', fn: (g, s) => { g.strokeStyle = 'rgba(255,232,200,.75)'; g.lineWidth = 3; for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(0, r * 20); g.lineTo(s, r * 20); g.stroke(); for (const x of [0, 40]) { g.beginPath(); g.moveTo(x + (r % 2) * 20, r * 20); g.lineTo(x + (r % 2) * 20, r * 20 + 20); g.stroke(); } } } },
  { id: 'wood', base: '#e2b77e', rail: '#8f5630', fn: (g, s) => { g.strokeStyle = 'rgba(130,75,30,.4)'; g.lineWidth = 2.5; for (const x of [0, 40]) { g.beginPath(); g.moveTo(x + 1, 0); g.lineTo(x + 1, s); g.stroke(); } g.lineWidth = 1.4; for (const x of [14, 26, 55, 68]) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 5, 40, x, s); g.stroke(); } } },
];
const FLOORS = [
  { id: 'oak', a: '#dda566', b: '#c98d4e', k: 'plank' }, { id: 'dark', a: '#96603a', b: '#804e2c', k: 'plank' }, { id: 'pale', a: '#efd7ae', b: '#e2c494', k: 'plank' },
  { id: 'check', a: '#fff3da', b: '#7fbab2', k: 'tile' }, { id: 'terra', a: '#dd8f66', b: '#cf7d54', k: 'tile' }, { id: 'marble', a: '#f5f1ea', b: '#dfe3e4', k: 'tile' },
  { id: 'carpetr', a: '#e8a0ae', b: '#d98797', k: 'soft' }, { id: 'carpetb', a: '#8fb3dc', b: '#789fcd', k: 'soft' },
];
const FENCES = [{ id: 'picket', base: '#fffaf0' }, { id: 'planks', base: '#d29a5b' }, { id: 'hedge', base: '#6ba548' }, { id: 'stone', base: '#d8cbb4' }];
const GROUNDS = [{ id: 'grass', a: '#a4d06c', b: '#83b850' }, { id: 'bloom', a: '#aad572', b: '#83b850' }, { id: 'path', a: '#a4d06c', b: '#83b850' }, { id: 'sand', a: '#f3dfae', b: '#e2c788' }];
const RAILS = [{ id: 'white', base: '#fff3dc' }, { id: 'clay', base: '#dd8f66' }, { id: 'blue', base: '#5f9fb0' }, { id: 'lattice', base: '#d29a5b' }];
const SPACES = {
  bedroom: { name: 'غُرْفَةُ النَّوْمِ', ic: 'f_bed', fy: 430, walls: WALLS, floors: FLOORS },
  majlis: { name: 'الْمَجْلِسُ', ic: 'f_sofa', fy: 430, walls: WALLS, floors: FLOORS },
  play: { name: 'غُرْفَةُ اللَّعِبِ', ic: 'f_blocks', fy: 430, walls: WALLS, floors: FLOORS },
  garden: { name: 'الْحَدِيقَةُ', ic: 'f_tree', fy: 400, walls: FENCES, floors: GROUNDS, out: 1 },
  roof: { name: 'السَّطْحُ', ic: 'f_brolly', fy: 440, walls: RAILS, floors: FLOORS, out: 1 },
};
const of = (list, id) => list.find(q => q.id === id) || list[0];
/* floor in perspective between the wall line fy and the bottom of the view */
function paintFloor(f, fy, L, R, B) {
  const g = c.createLinearGradient(0, fy, 0, B); g.addColorStop(0, f.b); g.addColorStop(1, f.a); c.fillStyle = g; c.fillRect(L, fy, R - L, B - fy);
  c.save(); c.beginPath(); c.rect(L, fy, R - L, B - fy); c.clip(); const vy = fy - 430, at = (x, y) => x * (y - vy) / 430, rows = [0, 24, 54, 92, 140, 200, 275, 370, 490, 640, 830, 1070].map(d => fy + d);
  if (f.k === 'plank') { c.strokeStyle = 'rgba(70,35,10,.32)'; c.lineWidth = 2.4; for (let x = -2600; x <= 2600; x += 92) { c.beginPath(); c.moveTo(at(x, fy), fy); c.lineTo(at(x, B), B); c.stroke(); } c.lineWidth = 2; for (let r = 0; r < rows.length - 1; r++) for (let i = -28; i <= 28; i++) if (((i * 7 + r * 3) % 5 + 5) % 5 === 0) { const y = rows[r]; c.beginPath(); c.moveTo(at(i * 92, y), y); c.lineTo(at(i * 92 + 92, y), y); c.stroke(); } }
  if (f.k === 'tile') { for (let r = 0; r < rows.length - 1; r++) for (let i = -26; i <= 26; i++) if ((i + r) % 2 === 0) { const y = rows[r], z = rows[r + 1], x = i * 104; c.fillStyle = f.b; c.beginPath(); c.moveTo(at(x, y), y); c.lineTo(at(x + 104, y), y); c.lineTo(at(x + 104, z), z); c.lineTo(at(x, z), z); c.fill(); } else if (r === 0 && false) break; c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(L, fy, R - L, 60); }
  if (f.k === 'soft') { let n = 7; const q = () => (n = (n * 16807) % 2147483647) / 2147483647; c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 260; i++) { const y = fy + q() ** .8 * (B - fy), x = L + q() * (R - L); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5, y - 6); c.stroke(); } }
  const sh = c.createLinearGradient(0, fy, 0, fy + 70); sh.addColorStop(0, 'rgba(60,28,10,.3)'); sh.addColorStop(1, 'rgba(60,28,10,0)'); c.fillStyle = sh; c.fillRect(L, fy, R - L, 70); c.restore();
}
function paintRoom(look, fy, L, R, T, B) {
  const w = of(WALLS, look.wall), f = of(FLOORS, look.floor); c.fillStyle = w.base; c.fillRect(L, T, R - L, fy - T); c.fillStyle = tilePat('w' + w.id, 80, w.fn); c.fillRect(L, T, R - L, fy - T);
  let g = c.createLinearGradient(0, T, 0, fy); g.addColorStop(0, 'rgba(60,28,10,.22)'); g.addColorStop(.35, 'rgba(60,28,10,0)'); g.addColorStop(1, 'rgba(60,28,10,.1)'); c.fillStyle = g; c.fillRect(L, T, R - L, fy - T);
  c.fillStyle = w.rail; c.fillRect(L, fy - 30, R - L, 30); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(L, fy - 26, R - L, 5); c.strokeStyle = '#4a2a1a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(L, fy - 30); c.lineTo(R, fy - 30); c.moveTo(L, fy); c.lineTo(R, fy); c.stroke();
  paintFloor(f, fy, L, R, B);
}
function paintSky(night, fy, L, R, T) {
  const g = c.createLinearGradient(0, T, 0, fy); (night ? ['#141d45', '#33407c', '#6a5c96'] : ['#7cc6e6', '#b5e2ee', '#fdf0d0']).forEach((q, i) => g.addColorStop(i / 2, q)); c.fillStyle = g; c.fillRect(L, T, R - L, fy - T);
  if (night) { let n = 11; const q = () => (n = (n * 16807) % 2147483647) / 2147483647; c.fillStyle = '#fff3c4'; for (let i = 0; i < 70; i++) { star(L + q() * (R - L), T + q() * (fy - T) * .8, 1.5 + q() * 4, q()); c.fill(); } glow(R * .55, T + (fy - T) * .3, 130, '255,240,190', .5); c.fillStyle = '#fff1bf'; c.beginPath(); c.arc(R * .55, T + (fy - T) * .3, 38, .6, PI * 1.62); c.quadraticCurveTo(R * .55 - 4, T + (fy - T) * .3 + 2, R * .55 + 38 * cos(.6), T + (fy - T) * .3 + 38 * sin(.6)); c.fill(); }
  else { glow(R * .6, T + (fy - T) * .3, 190, '255,240,180', .8); ell(R * .6, T + (fy - T) * .3, 42, 42); c.fillStyle = '#ffd95a'; c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, k] of [[-.62, .3, 1.1], [.12, .2, .8], [-.18, .46, .7]]) for (const [a, b, r] of [[-46, 6, 26], [-14, -8, 36], [24, -2, 30], [52, 8, 20]]) { ell(x * R + a * k, T + (fy - T) * y + b * k, r * k, r * k * .8); c.fill(); } }
}
function paintHills(fy, L, R, night) { for (const [y, a, col, f] of [[74, 34, night ? '#33507a' : '#a9d3a0', 230], [34, 24, night ? '#2c5a5a' : '#8cc47e', 170]]) { c.beginPath(); c.moveTo(L, fy); for (let x = L; x <= R + 20; x += 20) c.lineTo(x, fy - y - sin(x / f + y) * a); c.lineTo(R, fy); c.fillStyle = col; c.fill(); } }
function paintGround(f, fy, L, R, B, night) {
  const g = c.createLinearGradient(0, fy, 0, B); g.addColorStop(0, f.b); g.addColorStop(1, f.a); c.fillStyle = g; c.fillRect(L, fy, R - L, B - fy); let n = 5; const q = () => (n = (n * 16807) % 2147483647) / 2147483647;
  if (f.id === 'path') { c.fillStyle = '#e9d6ad'; c.strokeStyle = '#b99a66'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { const y = fy + 24 + i * i * 6 + i * 16, k = (y - fy + 160) / 330; ell(sin(i * .9) * 60, y, 74 * k, 20 * k); c.fill(); c.stroke(); } }
  c.lineCap = 'round'; c.lineWidth = 3; for (let i = 0; i < 90; i++) { const y = fy + 14 + q() * (B - fy), x = L + q() * (R - L), k = .6 + (y - fy) / 500; if (f.id === 'sand') { c.fillStyle = 'rgba(170,130,70,.4)'; ell(x, y, 3 * k, 2 * k); c.fill(); continue; } c.strokeStyle = 'rgba(60,110,40,.5)'; c.beginPath(); c.moveTo(x - 6 * k, y - 11 * k); c.lineTo(x, y); c.lineTo(x + 6 * k, y - 11 * k); c.stroke(); if (f.id === 'bloom' && i % 2) gflower(c, x + 14, y - 6, 8 * k, ['#fff', '#f08bb0', '#f6c343', '#b99ae0'][i % 4], '#f2ab2e'); }
}
function paintFence(f, fy, L, R) {
  c.strokeStyle = '#4a2a1a'; c.lineWidth = 3; c.lineJoin = 'round'; const a = floor(L / 40) * 40;
  if (f.id === 'hedge') { for (let x = a; x < R + 40; x += 54) { ell(x, fy - 34, 42, 46); c.fillStyle = '#5a9240'; c.fill(); c.stroke(); } for (let x = a; x < R + 40; x += 54) { ell(x + 4, fy - 38, 38, 38); c.fillStyle = '#6fae4c'; c.fill(); if ((x / 54 | 0) % 2) gflower(c, x, fy - 46, 9, '#f8b9cc', '#fff'); } c.fillStyle = '#5a9240'; c.fillRect(L, fy - 18, R - L, 20); return; }
  if (f.id === 'stone') { for (let r = 0; r < 3; r++) for (let x = a - (r % 2) * 35; x < R; x += 70) { rr(x, fy - 26 - r * 25, 68, 24, 7); c.fillStyle = shadeHex(f.base, ((x / 70 | 0) % 3) * .08 - .06); c.fill(); c.stroke(); } return; }
  c.fillStyle = f.base; const hi = f.id === 'planks' ? 116 : 84, w = f.id === 'planks' ? 38 : 24; for (const y of [fy - hi * .72, fy - hi * .3]) { c.fillRect(L, y, R - L, 13); c.strokeRect(L - 5, y, R - L + 10, 13); }
  for (let x = a; x < R; x += 40) { c.beginPath(); c.moveTo(x, fy); c.lineTo(x, fy - hi + 12); c.lineTo(x + w / 2, fy - hi); c.lineTo(x + w, fy - hi + 12); c.lineTo(x + w, fy); c.closePath(); c.fillStyle = shadeHex(f.base, (x / 40 % 2) * -.05); c.fill(); c.stroke(); }
}
function paintCity(fy, L, R, night) { let n = 3; const q = () => (n = (n * 16807) % 2147483647) / 2147483647; for (const [k, col] of [[150, night ? '#3d4a82' : '#cfe0dc'], [95, night ? '#2e3a6c' : '#e8d9b8']]) for (let x = L - 40; x < R; x += 74 + q() * 50) { const w = 90 + q() * 50, h = k * (.7 + q() * .7), y = fy - h; c.fillStyle = col; c.fillRect(x, y, w, h); if (q() < .25) { c.beginPath(); c.arc(x + w / 2, y, w * .32, PI, 0); c.fill(); } c.fillStyle = night ? 'rgba(255,220,130,.85)' : 'rgba(120,150,160,.35)'; for (let a = x + 14; a < x + w - 16; a += 26) for (let b = y + 14; b < fy - 90; b += 30) if (q() < .7) c.fillRect(a, b, 11, 15); } const m = L + (R - L) * .22; c.fillStyle = night ? '#4a5894' : '#fbf0d8'; c.fillRect(m, fy - 260, 26, 260); c.fillRect(m - 8, fy - 200, 42, 10); c.beginPath(); c.moveTo(m - 2, fy - 260); c.lineTo(m + 13, fy - 304); c.lineTo(m + 28, fy - 260); c.fillStyle = night ? '#3f8a86' : '#4fa39c'; c.fill(); }
function paintSpace(id, look, night, L, R, T, B) {
  const s = SPACES[id], fy = s.fy; if (!s.out) return paintRoom(look, fy, L, R, T, B); paintSky(night, fy, L, R, T);
  if (id === 'garden') { paintHills(fy, L, R, night); paintGround(of(GROUNDS, look.floor), fy, L, R, B, night); paintFence(of(FENCES, look.wall), fy, L, R); return; }
  paintCity(fy, L, R, night); const w = of(RAILS, look.wall); paintFloor(of(FLOORS, look.floor), fy, L, R, B); c.fillStyle = w.base; c.strokeStyle = '#4a2a1a'; c.lineWidth = 3.4; if (w.id === 'lattice') { for (let x = L - 100; x < R; x += 34) { c.save(); c.strokeStyle = '#8f5630'; c.lineWidth = 9; c.beginPath(); c.rect(L, fy - 84, R - L, 84); c.clip(); c.beginPath(); c.moveTo(x, fy); c.lineTo(x + 84, fy - 84); c.moveTo(x + 84, fy); c.lineTo(x, fy - 84); c.stroke(); c.strokeStyle = w.base; c.lineWidth = 5; c.stroke(); c.restore(); } } else { c.fillRect(L, fy - 78, R - L, 78); c.fillStyle = shadeHex(w.base, -.14); for (let x = floor(L / 110) * 110; x < R; x += 110) { rr(x + 16, fy - 60, 78, 48, 22); c.fill(); } }
  c.fillStyle = shadeHex(w.base, .25); c.fillRect(L, fy - 94, R - L, 18); c.strokeRect(L - 5, fy - 94, R - L + 10, 18); c.strokeRect(L - 5, fy - 76, R - L + 10, 78);
}
/* still pictures are painted once and reused until something changes */
let CACHE = {};
function cached(slot, key, L, R, T, B, k, fn) {
  key += ',' + PICS;   /* a background is painted again when a picture arrives, however fast */
  let q = CACHE[slot]; if (!q || q.key !== key) { const e = document.createElement('canvas'); e.width = max(1, Math.ceil((R - L) * k - .001)); e.height = max(1, Math.ceil((B - T) * k - .001)); q = CACHE[slot] = { key, e }; swap(e, g => { g.scale(k, k); g.translate(-L, -T); fn(); }); }
  c.drawImage(q.e, L, T, R - L, B - T);
}
