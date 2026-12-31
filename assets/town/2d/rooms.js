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
/* soft painted look: a warm edge instead of a dark outline, and small shared gradients */
const TRIM_EDGE = 'rgba(122,70,36,.42)', rnds = seed => { let n = seed; return () => (n = (n * 16807) % 2147483647) / 2147483647; };
const vgrad = (y0, y1, ...cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; };
/* floor in perspective between the wall line fy and the bottom of the view */
function paintFloor(f, fy, L, R, B) {
  const g = c.createLinearGradient(0, fy, 0, B); g.addColorStop(0, f.b); g.addColorStop(1, f.a); c.fillStyle = g; c.fillRect(L, fy, R - L, B - fy);
  c.save(); c.beginPath(); c.rect(L, fy, R - L, B - fy); c.clip(); const vy = fy - 430, at = (x, y) => x * (y - vy) / 430, rows = [0, 24, 54, 92, 140, 200, 275, 370, 490, 640, 830, 1070].map(d => fy + d);
  const quad = (x, w, y, z) => { c.beginPath(); c.moveTo(at(x, y), y); c.lineTo(at(x + w, y), y); c.lineTo(at(x + w, z), z); c.lineTo(at(x, z), z); c.fill(); };
  if (f.k === 'plank') {
    /* each board a shade of its own */
    for (let i = -28; i <= 28; i++) { const k = ((i * 13) % 7 + 7) % 7; c.fillStyle = k < 3 ? `rgba(255,236,200,${.05 + k * .035})` : k > 4 ? `rgba(100,52,14,${(k - 4) * .06})` : 'rgba(0,0,0,0)'; quad(i * 92, 92, fy, B); }
    c.lineCap = 'round';
    for (const [dx, col, lw] of [[0, 'rgba(96,52,20,.3)', 2.6], [3, 'rgba(255,240,205,.28)', 1.6]]) { c.strokeStyle = col; c.lineWidth = lw; for (let x = -2600; x <= 2600; x += 92) { c.beginPath(); c.moveTo(at(x, fy) + dx, fy); c.lineTo(at(x, B) + dx, B); c.stroke(); } for (let r = 0; r < rows.length - 1; r++) for (let i = -28; i <= 28; i++) if (((i * 7 + r * 3) % 5 + 5) % 5 === 0) { const y = rows[r]; c.beginPath(); c.moveTo(at(i * 92 + 4, y), y + dx); c.lineTo(at(i * 92 + 88, y), y + dx); c.stroke(); } }
  }
  if (f.k === 'tile') { for (let r = 0; r < rows.length - 1; r++) for (let i = -26; i <= 26; i++) { const y = rows[r], z = rows[r + 1], x = i * 104; if ((i + r) % 2 === 0) { c.fillStyle = f.b; quad(x, 104, y, z); } c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(at(x + 34, y + (z - y) * .3), y + (z - y) * .3, 15 * (z - vy) / 430, (z - y) * .1, -.2, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(130,90,55,.22)'; c.lineWidth = 2; for (const y of rows) { c.beginPath(); c.moveTo(L, y); c.lineTo(R, y); c.stroke(); } for (let x = -2704; x <= 2704; x += 104) { c.beginPath(); c.moveTo(at(x, fy), fy); c.lineTo(at(x, B), B); c.stroke(); } }
  if (f.k === 'soft') { const q = rnds(7); c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 520; i++) { const y = fy + q() ** .8 * (B - fy), x = L + q() * (R - L); c.strokeStyle = i % 2 ? 'rgba(255,255,255,.26)' : 'rgba(90,30,50,.13)'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 4, y - 2, x + 5, y - 7); c.stroke(); } }
  /* daylight lies in a soft pool in the middle of the floor, and the corners are a little darker */
  const wide = R - L > 500; if (wide) { c.save(); c.translate(0, fy + (B - fy) * .5); c.scale(1, .34); glow(0, 0, (R - L) * .42, '255,238,200', .34); c.restore(); }
  for (const [x0, x1] of wide ? [[L, L + 210], [R, R - 210]] : []) { const e = c.createLinearGradient(x0, 0, x1, 0); e.addColorStop(0, 'rgba(60,28,10,.16)'); e.addColorStop(1, 'rgba(60,28,10,0)'); c.fillStyle = e; c.fillRect(min(x0, x1), fy, 210, B - fy); }
  c.fillStyle = vgrad(fy, fy + 76, 'rgba(60,28,10,.34)', 'rgba(60,28,10,.09)', 'rgba(60,28,10,0)'); c.fillRect(L, fy, R - L, 76); c.restore();
}
function paintRoom(look, fy, L, R, T, B) {
  const w = of(WALLS, look.wall), f = of(FLOORS, look.floor); c.fillStyle = w.base; c.fillRect(L, T, R - L, fy - T); c.fillStyle = tilePat('w' + w.id, 80, w.fn); c.fillRect(L, T, R - L, fy - T);
  let g = c.createLinearGradient(0, T, 0, fy); g.addColorStop(0, 'rgba(60,28,10,.22)'); g.addColorStop(.35, 'rgba(60,28,10,0)'); g.addColorStop(1, 'rgba(60,28,10,.1)'); c.fillStyle = g; c.fillRect(L, T, R - L, fy - T);
  /* lamplight in the middle of the wall and soft corners */
  c.save(); c.translate(0, fy * .56); c.scale(1, .55); glow(0, 0, (R - L) * .42, w.dark ? '255,225,170' : '255,250,232', w.dark ? .16 : .34); c.restore();
  for (const [x0, x1] of [[L, L + 240], [R, R - 240]]) { const e = c.createLinearGradient(x0, 0, x1, 0); e.addColorStop(0, 'rgba(60,28,10,.17)'); e.addColorStop(1, 'rgba(60,28,10,0)'); c.fillStyle = e; c.fillRect(min(x0, x1), T, 240, fy - T); }
  /* the skirting board: a rounded moulding with a soft shadow above it */
  c.fillStyle = vgrad(fy - 44, fy - 30, 'rgba(60,28,10,0)', 'rgba(60,28,10,.2)'); c.fillRect(L, fy - 44, R - L, 14);
  c.fillStyle = vgrad(fy - 30, fy, shadeHex(w.rail, .42), w.rail, w.rail, shadeHex(w.rail, -.24)); c.fillRect(L, fy - 30, R - L, 30);
  c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(L, fy - 27, R - L, 3); c.fillStyle = 'rgba(90,45,20,.14)'; c.fillRect(L, fy - 11, R - L, 2); c.fillStyle = TRIM_EDGE; c.fillRect(L, fy - 31, R - L, 2); c.fillRect(L, fy - 1.5, R - L, 2.5);
  paintFloor(f, fy, L, R, B);
}
function paintSky(night, fy, L, R, T) {
  const g = c.createLinearGradient(0, T, 0, fy); (night ? ['#141d45', '#33407c', '#6a5c96'] : ['#7cc6e6', '#b5e2ee', '#fdf0d0']).forEach((q, i) => g.addColorStop(i / 2, q)); c.fillStyle = g; c.fillRect(L, T, R - L, fy - T);
  if (night) { let n = 11; const q = () => (n = (n * 16807) % 2147483647) / 2147483647; c.fillStyle = '#fff3c4'; for (let i = 0; i < 70; i++) { star(L + q() * (R - L), T + q() * (fy - T) * .8, 1.5 + q() * 4, q()); c.fill(); } glow(R * .55, T + (fy - T) * .3, 130, '255,240,190', .5); spr('s/art/moon', R * .55, T + (fy - T) * .3, 0, { h: 90 }); }
  else { glow(R * .6, T + (fy - T) * .3, 190, '255,240,180', .8); spr('s/art/sun', R * .6, T + (fy - T) * .3, 122); for (const [x, y, k] of [[-.62, .3, 1.1], [.12, .2, .8], [-.18, .46, .7]]) spr('s/art/cloud', x * R, T + (fy - T) * y, 150 * k, { a: .95 }); }
}
function paintHills(fy, L, R, night) { for (const [y, a, col, f] of [[74, 34, night ? '#33507a' : '#a9d3a0', 230], [34, 24, night ? '#2c5a5a' : '#8cc47e', 170]]) { c.beginPath(); c.moveTo(L, fy); for (let x = L; x <= R + 20; x += 20) c.lineTo(x, fy - y - sin(x / f + y) * a); c.lineTo(R, fy); c.fillStyle = vgrad(fy - y - a, fy, shadeHex(col, .2), col, shadeHex(col, -.1)); c.fill(); c.beginPath(); for (let x = L; x <= R + 20; x += 20) c.lineTo(x, fy - y - sin(x / f + y) * a); c.strokeStyle = night ? 'rgba(170,200,255,.18)' : 'rgba(255,255,220,.45)'; c.lineWidth = 4; c.stroke();
  /* round bushes along the slope */
  const q = rnds(y); for (let x = L + q() * 90; x < R; x += 90 + q() * 150) { const by = fy - y - sin(x / f + y) * a + 12 + q() * 14, r = 9 + q() * 11; for (const [dx, dy, k] of [[-r * .8, 2, .72], [r * .8, 3, .65], [0, -3, 1]]) { ell(x + dx, by + dy, r * k, r * k * .82); c.fillStyle = shadeHex(col, -.14); c.fill(); ell(x + dx - r * k * .25, by + dy - r * k * .25, r * k * .5, r * k * .36); c.fillStyle = shadeHex(col, night ? .02 : .1); c.fill(); } } } }
function paintGround(f, fy, L, R, B, night) {
  const g = c.createLinearGradient(0, fy, 0, B); g.addColorStop(0, f.b); g.addColorStop(1, f.a); c.fillStyle = g; c.fillRect(L, fy, R - L, B - fy); const q = rnds(5);
  /* broad soft patches of lighter and darker ground */
  c.save(); c.beginPath(); c.rect(L, fy, R - L, B - fy); c.clip(); for (let i = 0; i < 16; i++) { const x = L + q() * (R - L), y = fy + 20 + q() * (B - fy), r = 90 + q() * 150; c.save(); c.translate(x, y); c.scale(1, .3); glow(0, 0, r, i % 2 ? '255,246,190' : f.id === 'sand' ? '190,140,70' : '50,110,40', i % 2 ? .3 : .16); c.restore(); } c.restore();
  if (f.id === 'path') { for (let i = 0; i < 9; i++) { const y = fy + 24 + i * i * 6 + i * 16, k = (y - fy + 160) / 330, x = sin(i * .9) * 60; ell(x, y + 6 * k, 78 * k, 22 * k); c.fillStyle = 'rgba(80,60,20,.22)'; c.fill(); ell(x, y, 74 * k, 20 * k); c.fillStyle = vgrad(y - 20 * k, y + 20 * k, '#f8ecc9', '#e9d6ad', '#cdb07a'); c.fill(); ell(x - 20 * k, y - 6 * k, 30 * k, 6 * k); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); } }
  c.lineCap = 'round';
  if (f.id === 'sand') { c.strokeStyle = 'rgba(176,128,62,.28)'; c.lineWidth = 3; for (let i = 0; i < 26; i++) { const y = fy + 20 + q() * (B - fy), x = L + q() * (R - L), w = 50 + q() * 80; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 9, x + w, y); c.stroke(); } }
  for (let i = 0; i < 90; i++) { const y = fy + 14 + q() * (B - fy), x = L + q() * (R - L), k = .6 + (y - fy) / 500;
    if (f.id === 'sand') { c.fillStyle = 'rgba(170,130,70,.35)'; ell(x, y, 3.4 * k, 2.4 * k); c.fill(); c.fillStyle = 'rgba(255,248,220,.7)'; ell(x - k, y - k, 1.6 * k, 1.1 * k); c.fill(); continue; }
    /* a tuft of three soft blades */
    ell(x, y + k, 8 * k, 2.6 * k); c.fillStyle = 'rgba(50,100,30,.18)'; c.fill();
    for (const [dx, h, col] of [[-6, 9, '#74ad45'], [6, 10, '#74ad45'], [0, 14, i % 3 ? '#8fc456' : '#b2da77']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - 2.6 * k, y); c.quadraticCurveTo(x + dx * .3 * k - 2 * k, y - h * .6 * k, x + dx * k, y - h * k); c.quadraticCurveTo(x + dx * .3 * k + 3 * k, y - h * .5 * k, x + 2.6 * k, y); c.fill(); }
    if (f.id === 'bloom' && i % 2) { ell(x + 15, y, 7 * k, 2.4 * k); c.fillStyle = 'rgba(50,100,30,.2)'; c.fill(); gflower(c, x + 14, y - 6, 8 * k, ['#fff', '#f08bb0', '#f6c343', '#b99ae0'][i % 4], '#f2ab2e'); ell(x + 12, y - 8.5, 2 * k, 1.5 * k); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); } }
  c.fillStyle = vgrad(fy, fy + 46, 'rgba(40,70,20,.3)', 'rgba(40,70,20,0)'); c.fillRect(L, fy, R - L, 46);
}
function paintFence(f, fy, L, R) {
  c.strokeStyle = TRIM_EDGE; c.lineWidth = 2.5; c.lineJoin = 'round'; const a = floor(L / 40) * 40;
  if (f.id === 'hedge') { for (let x = a; x < R + 40; x += 54) { ell(x, fy - 34, 43, 47); c.fillStyle = vgrad(fy - 80, fy + 10, '#6aa448', '#4a7f34'); c.fill(); } for (let x = a; x < R + 40; x += 54) { ell(x + 4, fy - 38, 38, 38); c.fillStyle = '#6fae4c'; c.fill(); ell(x - 6, fy - 54, 23, 17); c.fillStyle = 'rgba(190,230,130,.42)'; c.fill(); for (const [dx, dy] of [[-18, -22], [14, -34], [20, -6], [-6, -4]]) { c.beginPath(); c.ellipse(x + dx, fy - 30 + dy, 7, 3.6, dx / 20, 0, TAU); c.fillStyle = 'rgba(160,212,110,.55)'; c.fill(); } if ((x / 54 | 0) % 2) gflower(c, x, fy - 46, 9, '#f8b9cc', '#fff'); } c.fillStyle = '#5a9240'; c.fillRect(L, fy - 18, R - L, 20); return; }
  if (f.id === 'stone') { for (let r = 0; r < 3; r++) for (let x = a - (r % 2) * 35; x < R; x += 70) { const base = shadeHex(f.base, ((x / 70 | 0) % 3) * .08 - .06), y = fy - 26 - r * 25; rr(x, y, 68, 24, 10); c.fillStyle = vgrad(y, y + 24, shadeHex(base, .3), base, shadeHex(base, -.2)); c.fill(); c.stroke(); rr(x + 9, y + 3, 34, 4, 2); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(); } return; }
  const hi = f.id === 'planks' ? 116 : 84, w = f.id === 'planks' ? 38 : 24;
  c.fillStyle = 'rgba(40,70,20,.16)'; for (let x = a; x < R; x += 40) c.fillRect(x + 7, fy - hi + 24, w, hi - 22);
  for (const y of [fy - hi * .72, fy - hi * .3]) { c.fillStyle = vgrad(y, y + 13, shadeHex(f.base, .2), f.base, shadeHex(f.base, -.2)); c.fillRect(L, y, R - L, 13); }
  for (let x = a; x < R; x += 40) { c.beginPath(); c.moveTo(x, fy); c.lineTo(x, fy - hi + 12); c.quadraticCurveTo(x, fy - hi + 3, x + w / 2, fy - hi); c.quadraticCurveTo(x + w, fy - hi + 3, x + w, fy - hi + 12); c.lineTo(x + w, fy); c.closePath(); const base = shadeHex(f.base, (x / 40 % 2) * -.05), e = c.createLinearGradient(x, 0, x + w, 0); e.addColorStop(0, shadeHex(base, .35)); e.addColorStop(.35, base); e.addColorStop(1, shadeHex(base, -.14)); c.fillStyle = e; c.fill(); c.stroke(); for (const y of [fy - hi * .72 + 6.5, fy - hi * .3 + 6.5]) { ell(x + w / 2, y, 3, 3); c.fillStyle = 'rgba(120,80,45,.45)'; c.fill(); } }
}
function paintCity(fy, L, R, night) { let n = 3; const q = () => (n = (n * 16807) % 2147483647) / 2147483647; for (const [k, col] of [[150, night ? '#3d4a82' : '#cfe0dc'], [95, night ? '#2e3a6c' : '#e8d9b8']]) for (let x = L - 40; x < R; x += 74 + q() * 50) { const w = 90 + q() * 50, h = k * (.7 + q() * .7), y = fy - h; c.fillStyle = col; c.fillRect(x, y, w, h); if (q() < .25) { c.beginPath(); c.arc(x + w / 2, y, w * .32, PI, 0); c.fill(); c.fillRect(x + w / 2 - 2, y - w * .32 - 12, 4, 12); c.fillStyle = 'rgba(255,255,255,.2)'; ell(x + w * .42, y - w * .18, w * .1, w * .07); c.fill(); } c.fillStyle = night ? 'rgba(150,170,255,.14)' : 'rgba(255,250,225,.5)'; c.fillRect(x, y, 7, h); c.fillRect(x, y, w, 5); c.fillStyle = 'rgba(40,40,80,.08)'; c.fillRect(x + w - 14, y + 5, 14, h - 5); c.fillStyle = night ? 'rgba(255,220,130,.85)' : 'rgba(120,150,160,.35)'; for (let a = x + 14; a < x + w - 16; a += 26) for (let b = y + 14; b < fy - 90; b += 30) if (q() < .7) c.fillRect(a, b, 11, 15); } const m = L + (R - L) * .22; c.fillStyle = night ? '#4a5894' : '#fbf0d8'; c.fillRect(m, fy - 260, 26, 260); c.fillRect(m - 8, fy - 200, 42, 10); c.beginPath(); c.moveTo(m - 2, fy - 260); c.lineTo(m + 13, fy - 304); c.lineTo(m + 28, fy - 260); c.fillStyle = night ? '#3f8a86' : '#4fa39c'; c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(m + 3, fy - 256, 5, 256); c.fillStyle = vgrad(fy - 170, fy - 70, night ? 'rgba(60,70,140,0)' : 'rgba(253,240,208,0)', night ? 'rgba(90,80,150,.55)' : 'rgba(253,240,208,.85)'); c.fillRect(L, fy - 170, R - L, 170); }
function paintSpace(id, look, night, L, R, T, B) {
  const s = SPACES[id], fy = s.fy; if (!s.out) return paintRoom(look, fy, L, R, T, B); paintSky(night, fy, L, R, T);
  if (id === 'garden') { paintHills(fy, L, R, night); paintGround(of(GROUNDS, look.floor), fy, L, R, B, night); paintFence(of(FENCES, look.wall), fy, L, R); return; }
  paintCity(fy, L, R, night); const w = of(RAILS, look.wall); paintFloor(of(FLOORS, look.floor), fy, L, R, B); c.strokeStyle = TRIM_EDGE; c.lineWidth = 2.5;
  if (w.id === 'lattice') { c.save(); c.beginPath(); c.rect(L, fy - 84, R - L, 84); c.clip(); c.lineCap = 'round'; for (const [lw, col, dx] of [[10, '#8f5630', 0], [6, w.base, 0], [2, '#e9bd80', -1]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let x = L - 100; x < R; x += 34) { c.moveTo(x + dx, fy); c.lineTo(x + 84 + dx, fy - 84); c.moveTo(x + 84 + dx, fy); c.lineTo(x + dx, fy - 84); } c.stroke(); } c.restore(); }
  else { c.fillStyle = vgrad(fy - 78, fy, shadeHex(w.base, .16), w.base, shadeHex(w.base, -.12)); c.fillRect(L, fy - 78, R - L, 78); for (let x = floor(L / 110) * 110; x < R; x += 110) { rr(x + 16, fy - 60, 78, 48, 22); c.fillStyle = vgrad(fy - 60, fy - 12, shadeHex(w.base, -.3), shadeHex(w.base, -.1)); c.fill(); rr(x + 24, fy - 17, 62, 4, 2); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(); } }
  c.fillStyle = 'rgba(60,28,10,.16)'; c.fillRect(L, fy - 76, R - L, 10); c.fillStyle = vgrad(fy - 94, fy - 76, shadeHex(w.base, .5), shadeHex(w.base, .25), shadeHex(w.base, -.08)); c.fillRect(L, fy - 94, R - L, 18); c.fillStyle = TRIM_EDGE; for (const y of [fy - 95, fy - 77, fy - 1]) c.fillRect(L, y, R - L, 2);
}
/* still pictures are painted once and reused until something changes */
let CACHE = {};
function cached(slot, key, L, R, T, B, k, fn, pics = PICS) {
  key += ',' + pics;   /* painted again when a picture it shows arrives; the caller may name them, or every arrival counts */
  let q = CACHE[slot]; if (!q || q.key !== key) { const e = q?.e || document.createElement('canvas'); e.width = max(1, Math.ceil((R - L) * k - .001)); e.height = max(1, Math.ceil((B - T) * k - .001)); q = CACHE[slot] = { key, e }; swap(e, g => { g.scale(k, k); g.translate(-L, -T); fn(); }); }
  c.drawImage(q.e, L, T, R - L, B - T);
}
