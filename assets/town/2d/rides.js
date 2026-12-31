/* Vehicles as small solid models: a side outline pulled out to a width, wheels, seats. They can face any direction, so they
   turn smoothly. u = forward, v = to the right, z = up. The map is seen from the front and from above. */
const KY = .66, KZ = .82;
const RM = { a: 0, ca: 1, sa: 0, x: 0, y: 0, k: 1, dz: 0, pit: 0, rol: 0 };
/* model point -> picture point (with nose up/down and lean) */
function mp(u, v, z) { const z0 = z; z = z0 + u * RM.pit + RM.dz; v += z0 * RM.rol; const X = u * RM.ca - v * RM.sa, Y = u * RM.sa + v * RM.ca; return [RM.x + X * RM.k, RM.y + (Y * KY - z * KZ) * RM.k]; }
const faceUp = () => KY, seen = (nu, nv, nz) => nu * KZ * RM.sa + nv * KZ * RM.ca + nz * KY;
const hexA = (h, k) => shadeHex(h, k);
function face(P, col, lw = 2.6, line = INK) { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = col; c.fill(); if (lw) { c.lineWidth = lw * RM.k; c.lineJoin = 'round'; c.strokeStyle = line; c.stroke(); } }
/* outline: [u, z, half width]; goes round clockwise seen from the right side */
const SOFT = new Map(); /* corners are cut twice, so bodies look rounded */
const soften = O => { let R = SOFT.get(O); if (R) return R; R = O.map(p => [p[0], p[1], p[2] ?? 1]); for (const k of [.22, .27]) { const Q = []; R.forEach((p, i) => { const q = R[(i + 1) % R.length], m = t => [0, 1, 2].map(j => p[j] + (q[j] - p[j]) * t); Q.push(m(k), m(1 - k)); }); R = Q; } SOFT.set(O, R); return R; };
function hull(O0, w, col) {
  const O = soften(O0), n = O.length, S = []; for (let i = 0; i < n; i++) { const a = O[i], b = O[(i + 1) % n], du = b[0] - a[0], dz = b[1] - a[1], L = hypot(du, dz) || 1, nu = -dz / L, nz = du / L; if (seen(nu, 0, nz) <= .01) continue; const wa = w * a[2], wb = w * b[2]; S.push([(a[0] + b[0]) / 2 * RM.sa * KZ + (a[1] + b[1]) / 2 * KY, [mp(a[0], -wa, a[1]), mp(b[0], -wb, b[1]), mp(b[0], wb, b[1]), mp(a[0], wa, a[1])], clamp(nz * .3 - .1 + nu * .05, -.16, .22)]); }
  const q = RM.ca >= 0 ? 1 : -1, side = O.map(a => mp(a[0], q * w * a[2], a[1])), flat = abs(RM.ca) > .02;
  for (const s of S) face(s[1], INK, 5); if (flat) face(side, INK, 5);
  S.sort((a, b) => a[0] - b[0]).forEach(s => { const k = hexA(col, s[2]); face(s[1], k, 1, k); });
  if (flat) { face(side, hexA(col, -.07), 0); c.save(); c.clip(); c.lineWidth = 5 * RM.k; c.strokeStyle = hexA(col, .3); c.beginPath(); side.forEach((p, i) => i ? c.lineTo(p[0], p[1] + 1) : c.moveTo(p[0], p[1] + 1)); c.closePath(); c.globalAlpha = .5; c.stroke(); c.restore(); }
}
function disc(u, v, z, r, st = 0) { const cs = cos(st), ss = sin(st), P = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, d = cos(a) * r; P.push(mp(u + d * cs, v + d * ss, z + sin(a) * r)); } return P; }
/* a wheel with thickness; roll turns the spokes */
function tyre(u, v, r, roll, th = 9, st = 0, hub = '#e3dcd0', thin) {
  const q = RM.ca >= 0 ? 1 : -1, far = disc(u, v - q * th / 2, r, r, st), near = disc(u, v + q * th / 2, r, r, st);
  c.lineJoin = 'round'; if (!thin) { face(far, '#2f2a2b', 3.4, '#2f2a2b'); for (let i = 0; i < 16; i++) { const j = (i + 1) % 16; face([far[i], far[j], near[j], near[i]], '#2f2a2b', 1.2, '#2f2a2b'); } face(near, '#3d3738', 2.2); const h = disc(u, v + q * (th / 2 + .4), r, r * .6, st).map(p => p); face(h, hub, 1.6); }
  else { c.beginPath(); near.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.lineWidth = 7 * RM.k; c.strokeStyle = '#2f2a2b'; c.stroke(); c.lineWidth = 2 * RM.k; c.strokeStyle = '#a8a4a0'; c.stroke(); }
  c.strokeStyle = thin ? '#b9b4ac' : '#7b756c'; c.lineWidth = (thin ? 1.4 : 2.2) * RM.k; c.beginPath(); const m = mp(u, v + q * th / 2, r), n = thin ? 8 : 5, R = r * (thin ? .92 : .56); for (let i = 0; i < n; i++) { const a = roll + i * TAU / n, d = cos(a) * R; const p = mp(u + d * cos(st), v + q * th / 2 + d * sin(st), r + sin(a) * R); c.moveTo(...m); c.lineTo(...p); } c.stroke(); ell(m[0], m[1], 2.6 * RM.k, 2.6 * RM.k); c.fillStyle = '#6b655c'; c.fill();
}
const rod = (P, col, w = 5) => { const Q = P.map(p => mp(...p)); c.lineCap = c.lineJoin = 'round'; for (const [s, l] of [[INK, w + 3.4], [col, w]]) { c.beginPath(); Q.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.strokeStyle = s; c.lineWidth = l * RM.k; c.stroke(); } };
const lamp3 = (u, v, z, r, col, nu = 1) => { if (seen(nu, 0, .1) < .05) return; const p = mp(u, v, z); ell(p[0], p[1], r * RM.k * (.4 + .6 * abs(RM.sa)), r * RM.k); c.fillStyle = col; c.fill(); c.lineWidth = 1.8 * RM.k; c.strokeStyle = INK; c.stroke(); };
/* the child: head and shoulders, cut where the seat begins; helmet on two wheels */
let COAT = '#5b86c9'; function sampleCoat() { try { const i = IMG.mebust, e = document.createElement('canvas'); e.width = e.height = 20; const g = e.getContext('2d'); g.drawImage(i, 0, 0, 20, 20); const d = g.getImageData(8, 18, 1, 1).data; if (d[3] > 200) COAT = '#' + [0, 1, 2].map(k => d[k].toString(16).padStart(2, '0')).join(''); } catch (e) {} }
function rider(u, z, w, helmet, clip) {
  const i = im('mebust'); if (!i.width) return; const p = mp(u, 0, z), W = w * RM.k, H = W * i.height / i.width, fl = RM.ca < -.05; c.save(); if (clip) { const Q = clip.map(q => mp(...q)); c.beginPath(); const xs = Q.map(q => q[0]), x0 = min(...xs) - 30, x1 = max(...xs) + 30; Q.sort((a, b) => a[0] - b[0]); const low = Q.length; c.moveTo(x0, RM.y - 400); c.lineTo(x1, RM.y - 400); const L = clip.map(q => mp(...q)); const by = max(...L.map(q => q[1])); c.lineTo(x1, by - 1); c.lineTo(x0, by - 1); c.closePath(); c.clip(); }
  c.translate(p[0], p[1]); if (fl) c.scale(-1, 1); c.drawImage(i, -W / 2, -H, W, H);
  if (helmet) { const cy = -H * .66, r = W * .37; c.beginPath(); c.moveTo(-r, cy); c.bezierCurveTo(-r * 1.12, cy - r * 1.35, r * 1.12, cy - r * 1.35, r, cy); c.quadraticCurveTo(0, cy - r * .32, -r, cy); c.closePath(); c.fillStyle = helmet; c.fill(); c.lineWidth = 2.8 * RM.k; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.beginPath(); c.moveTo(-r * .5, cy - r * .78); c.quadraticCurveTo(-r * .1, cy - r * 1.02, r * .3, cy - r * .9); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 4 * RM.k; c.stroke(); }
  c.restore();
}
const legs = (hip, foot, col = '#4a5a80') => { for (const s of [-1, 1]) { const f = foot(s), k = [(hip[0] + f[0]) / 2 + 11, s * 9, (hip[2] + f[2]) / 2 + 5]; rod([[hip[0], s * 6, hip[2]], k, [f[0], s * 9, f[2]]], col, 7); const p = mp(f[0] + 3, s * 9, f[2]); ell(p[0], p[1], 6 * RM.k, 4 * RM.k); c.fillStyle = '#d3553c'; c.fill(); c.lineWidth = 2 * RM.k; c.strokeStyle = INK; c.stroke(); } };
const pane = (u0, z0, u1, z1, w0, w1) => face([mp(u0, -w0, z0), mp(u0, w0, z0), mp(u1, w1, z1), mp(u1, -w1, z1)], 'rgba(207,233,238,.72)', 2.4);
/* near and far pairs of wheels, painted before and after the body */
const four = (s, U, v, r, R, o = {}) => { const flat = abs(RM.ca) < .14; if (flat && s > 0) return; if (flat && s < 0 && !o.two) { four(-1, U, v, r, R, { ...o, two: -1 }); four(-1, U, v, r, R, { ...o, two: 1 }); return; } const q = o.two ? (RM.ca >= 0 ? 1 : -1) * o.two : RM.ca >= 0 ? 1 : -1; for (const [u, rr, st] of [[U[0], r[0], 0], [U[1], r[1], o.st || 0]].sort((a, b) => a[0] * RM.sa - b[0] * RM.sa)) tyre(u, s * q * v, rr, R / rr, o.th || 11, st, o.hub); };
const openCar = (o) => { const SEAT = [[o.cab[0] - 2, o.h, .7], [o.cab[0] - 4, o.h + 15, .62], [o.cab[0] + 3, o.h + 15, .62], [o.cab[0] + 7, o.h, .7]]; return (col, R, st, kid) => {
  const w = o.w, h = o.h; four(-1, o.U, w - 5, o.r, R, { st, hub: o.hub }); hull(o.body, w, col); if (o.stripe) { const q = RM.ca >= 0 ? 1 : -1; rod([[-o.L * .9, q * (w + .5), 25], [o.L * .84, q * (w + .5), 23]], o.stripe, 2.5); }
  const C = [[o.cab[0], -w * .74, h], [o.cab[1], -w * .74, h], [o.cab[1], w * .74, h], [o.cab[0], w * .74, h]]; face(C.map(p => mp(...p)), '#4a3630', 2.4); const back = () => hull(SEAT, w, '#7a4a34');
  const glass = () => pane(o.cab[1] + 5, h - 1, o.cab[1] - 4, h + 20, w * .8, w * .66); if (RM.sa < 0) glass(); else back(); if (kid) rider((o.cab[0] + o.cab[1]) / 2, h - 10, 62, null, C); if (RM.sa < 0) back(); else glass();
  o.extra && o.extra(col, w, h); four(1, o.U, w - 3, o.r, R, { st, hub: o.hub }); for (const s of [-1, 1]) { lamp3(o.L, s * w * .66, o.lz || 29, 6.4, '#fff1b8'); lamp3(-o.L - 1, s * w * .7, o.lz || 31, 4.6, '#e0483a', -1); }
}; };
const closed = (o) => (col, R, st) => {
  const w = o.w; four(-1, o.U, w - 5, o.r, R, { st }); hull(o.body, w, col); hull(o.top, w * .92, o.roof ? o.roof : col); const q = RM.ca >= 0 ? 1 : -1;
  if (abs(RM.ca) > .12) for (const [a, b] of o.win) face([[a, o.wz[0]], [b, o.wz[0]], [b - 1, o.wz[1]], [a + 1, o.wz[1]]].map(p => mp(p[0], q * w * .93, p[1])), '#cfe9ee', 2);
  if (RM.sa > .1) pane(o.fw[0], o.wz[0], o.fw[1], o.wz[1], w * .8, w * .74); if (RM.sa < -.1) pane(o.bw[0], o.wz[0], o.bw[1], o.wz[1], w * .8, w * .74); o.extra && o.extra(col, w);
  four(1, o.U, w - 3, o.r, R, { st }); for (const s of [-1, 1]) { lamp3(o.L, s * w * .7, 26, 5.6, '#fff1b8'); lamp3(-o.L - 1, s * w * .74, 28, 4.4, '#e0483a', -1); }
};
const BIKE = (o) => (col, R, st, kid, t, still) => {
  const f = RM.sa >= 0, wheelB = () => tyre(-o.b, 0, o.r, R / o.r, o.th || 4, 0, '#e3dcd0', o.thin), wheelF = () => tyre(o.b, 0, o.rf || o.r, R / (o.rf || o.r), o.th || 4, st * 1.2, '#e3dcd0', o.thin); f ? wheelB() : wheelF();
  const steer = () => { rod([[o.b, 0, o.r], [o.b - o.rake, 0, o.bar]], '#dfe5e8', 5); rod([[o.b - o.rake - 3, -17, o.bar + 3], [o.b - o.rake, 0, o.bar], [o.b - o.rake - 3, 17, o.bar + 3]], '#4a4f55', 5); if (o.lamp) { const p = mp(o.b - o.rake + 8, 0, o.bar - 7); ell(p[0], p[1], 7 * RM.k, 7 * RM.k); c.fillStyle = '#fff1b8'; c.fill(); c.lineWidth = 2.2 * RM.k; c.strokeStyle = INK; c.stroke(); } };
  if (!f) steer(); o.frame(col, R); if (kid) { const a = R / 26; if (o.stand) { rod([[-2, -5, 30], [-2, -5, 13]], '#4a5a80', 8); rod([[2, 5, 30], [2, 5, 13]], '#4a5a80', 8); } else legs([o.seat[0], 0, o.seat[1] + 2], s => o.pedal ? [cos(-a + (s > 0 ? PI : 0)) * 8 - 1, s, 15 + sin(-a + (s > 0 ? PI : 0)) * 8] : [6, s, 13]); const S0 = [o.seat[0], 0, o.seat[1]]; rider(S0[0], S0[2] - 2, 58, col); if (abs(RM.ca) > .3) rod([[o.seat[0] + 4, 10 * (RM.ca > 0 ? 1 : -1), o.seat[1] + 20], [o.b - o.rake - 5, 14 * (RM.ca > 0 ? 1 : -1), o.bar + 3]], COAT, 7); }
  if (f) steer(); f ? wheelF() : wheelB();
};
/* what can be driven: price in coins, top speed, how much it leans */
const O1 = [[-30, 9], [-30, 14], [20, 14], [20, 9]], O2 = [[-18, 12], [-14, 28], [18, 28], [20, 12]], O3 = [[-46, 34, .6], [-40, 43], [-2, 41], [-2, 33], [-24, 28]], O4 = [[-4, 32], [-2, 48, .8], [16, 50, .8], [26, 40], [18, 31]], O5 = [[-74, 53], [-74, 58], [-56, 56], [-56, 52]], O6 = [[-34, 22], [-36, 46], [0, 46], [4, 52], [46, 50, .9], [50, 44, .9], [50, 20]], O7 = [[-40, 46], [-42, 66], [-36, 66], [-32, 46]], O8 = [[-40, 46], [-42, 66], [-36, 66], [-32, 46]], O9 = [[-42, 26], [-42, 40, 1.6], [-16, 42, 1.4], [-10, 46], [14, 46], [20, 40, 1.4], [46, 34, 1.6], [46, 24], [0, 18]], O10 = [[-34, 42], [-32, 48], [-6, 48], [-4, 43]], O11 = [[-54, 4, .7], [-60, 26, .8], [24, 26, 1], [70, 32, .12], [48, 4, .4]];
const RIDES = {
  bicycle: { name: 'دَرَّاجَةٌ', price: 40, v: 430, lean: 1, sh: 40, draw: BIKE({ b: 31, r: 20, th: 1, thin: 1, rake: 10, bar: 56, pedal: 1, seat: [-12, 46], frame: col => { rod([[-31, 0, 20], [-2, 0, 15], [-13, 0, 42], [-31, 0, 20]], col, 5); rod([[-13, 0, 42], [21, 0, 44], [-2, 0, 15]], col, 5); rod([[-22, 0, 47], [-5, 0, 47]], '#4a3630', 7); } }) },
  scooter: { name: 'سْكُوتَرٌ', price: 30, v: 380, lean: 1, sh: 36, draw: BIKE({ b: 27, r: 10, th: 5, rake: 6, bar: 62, stand: 1, seat: [-2, 30], frame: col => hull(O1, 9, col) }) },
  car: { name: 'سَيَّارَةٌ مَكْشُوفَةٌ', price: 0, v: 560, sh: 66, draw: openCar({ L: 65, w: 31, h: 45, r: [15, 15], U: [-40, 41], cab: [-36, 14], stripe: '#fff6e2', body: [[-62, 13], [-66, 26, 1], [-63, 41, .94], [-52, 46, .88], [22, 46, .88], [38, 42, .9], [58, 35, .92], [66, 26, .94], [64, 13]] }) },
  jeep: { name: 'سَيَّارَةُ الْمُغَامَرَاتِ', price: 120, v: 600, sh: 66, draw: openCar({ L: 62, w: 34, h: 54, lz: 38, hub: '#f2c23e', r: [20, 20], U: [-38, 40], cab: [-34, 12], body: [[-60, 20], [-62, 52, .97], [-58, 55, .95], [18, 55, .95], [22, 48, .95], [58, 47, .92], [62, 42, .94], [62, 20]], extra: (col, w) => { for (const u of [-38]) rod([[u, -w * .8, 54], [u, -w * .74, 88], [u, w * .74, 88], [u, w * .8, 54]], '#4a4f55', 5); if (RM.sa < .2) { const p = disc(-66, 0, 40, 0); const m = mp(-66, 0, 42); ell(m[0], m[1], 16 * RM.k * (.35 + .65 * abs(RM.sa)), 15 * RM.k); c.fillStyle = '#3d3738'; c.fill(); c.lineWidth = 2.4 * RM.k; c.strokeStyle = INK; c.stroke(); } } }) },
  motor: { name: 'دَرَّاجَةٌ نَارِيَّةٌ', price: 150, v: 640, lean: 1, sh: 50, draw: BIKE({ b: 38, r: 18, th: 9, rake: 15, bar: 56, lamp: 1, seat: [-14, 45], frame: col => { hull(O2, 10, '#8a8f90'); hull(O3, 10, '#4a3630'); hull(O4, 13, col); rod([[-4, 12, 14], [-46, 12, 20]], '#cfd6d8', 6); } }) },
  sport: { name: 'سَيَّارَةُ السِّبَاقِ', price: 220, v: 720, sh: 70, draw: openCar({ L: 72, w: 33, h: 38, r: [15, 15], U: [-44, 45], cab: [-30, 12], lz: 22, stripe: '#fff6e2', body: [[-68, 10], [-72, 28, .98], [-62, 38, .92], [-34, 41, .84], [16, 38, .86], [44, 29, .92], [70, 20, .9], [74, 13, .9], [70, 9]], extra: (col, w) => { rod([[-60, -w * .6, 36], [-64, -w * .6, 54]], '#4a4f55', 4); rod([[-60, w * .6, 36], [-64, w * .6, 54]], '#4a4f55', 4); hull(O5, w * .98, col); } }) },
  tractor: { name: 'جَرَّارٌ', price: 180, v: 420, sh: 58, draw: (col, R, st, kid) => { const w = 15; four(-1, [-26, 36], 27, [27, 14], R, { st, hub: '#f2c23e', th: 14 }); hull(O6, w, col); if (RM.sa >= 0) hull(O7, 15, '#4a3630'); if (kid) rider(-20, 42, 58); if (RM.sa < 0) hull(O8, 15, '#4a3630'); rod([[30, 8, 50], [30, 8, 76]], '#6a7074', 6); rod([[2, 0, 50], [-4, 0, 62]], '#4a4f55', 4); four(1, [-26, 36], 25, [27, 14], R, { st, hub: '#f2c23e', th: 14 }); for (const s of [-1, 1]) lamp3(51, s * 9, 38, 5, '#fff1b8'); } },
  quad: { name: 'دَرَّاجَةٌ رُبَاعِيَّةٌ', price: 130, v: 560, sh: 54, draw: (col, R, st, kid) => { four(-1, [-28, 30], 24, [16, 16], R, { st, th: 15 }); hull(O9, 14, col); hull(O10, 10, '#4a3630'); if (RM.sa < 0) rod([[16, -20, 62], [18, 0, 56], [16, 20, 62]], '#4a4f55', 5); if (kid) { legs([-14, 0, 48], () => [10, 0, 24]); rider(-14, 45, 58, col); } if (RM.sa >= 0) rod([[16, -20, 62], [18, 0, 56], [16, 20, 62]], '#4a4f55', 5); four(1, [-28, 30], 23, [16, 16], R, { st, th: 15 }); for (const s of [-1, 1]) lamp3(47, s * 12, 32, 5, '#fff1b8'); } },
  buggy: { name: 'عَرَبَةُ الرِّمَالِ', price: 200, rare: 1, v: 640, sh: 62, draw: openCar({ L: 56, w: 30, h: 40, r: [21, 17], U: [-38, 42], cab: [-30, 12], lz: 30, hub: '#fff6e2', body: [[-50, 18], [-56, 38, .8], [-34, 42, .9], [16, 42, .9], [50, 34, .6], [56, 24, .6], [50, 16]], extra: (col, w) => { for (const s of [-1, 1]) rod([[-34, s * w * .8, 42], [-28, s * w * .7, 82], [4, s * w * .7, 78], [20, s * w * .7, 44]], '#f2c23e', 5); rod([[-28, -w * .7, 82], [-28, w * .7, 82]], '#f2c23e', 5); rod([[4, -w * .7, 78], [4, w * .7, 78]], '#f2c23e', 5); } }) },
  /* on the water */
  boat: { name: 'قَارِبٌ', price: 90, v: 230, water: 1, sh: 0, draw: (col, R, st, kid, t) => { if (t) { const p = mp(0, 0, 0); for (let i = 0; i < 2; i++) { const f = (t * .7 + i * .5) % 1; ell(p[0], p[1] + 6 * RM.k, (62 + f * 48) * RM.k, (20 + f * 18) * RM.k); c.strokeStyle = `rgba(255,255,255,${.7 * (1 - f)})`; c.lineWidth = 3 * RM.k; c.stroke(); } } hull(O11, 26, col); const C = [[-46, -17, 27], [22, -19, 27], [52, 0, 29], [22, 19, 27], [-46, 17, 27]]; face(C.map(p => mp(...p)), '#7a4a34', 2.4); rod([[-20, -20, 27], [-20, 20, 27]], '#d29a5b', 8); if (kid) rider(-16, 16, 60, null, C); const a = sin(t * 5) * .5; for (const s of [-1, 1]) rod([[-6, s * 14, 32], [-6 + a * 26, s * 50, 8 + cos(t * 5) * 7]], '#d29a5b', 5); } },
  /* other drivers */
  sedan: { npc: 1, v: 1, sh: 62, draw: closed({ L: 62, w: 29, r: [14, 14], U: [-38, 38], wz: [44, 60], win: [[-34, -6], [-1, 22]], fw: [30, 21], bw: [-46, -38], body: [[-60, 12], [-63, 40, .96], [-46, 43, .94], [30, 43, .94], [60, 34, .92], [64, 24], [62, 12]], top: [[-46, 42, .96], [-37, 62, .84], [19, 62, .84], [31, 42, .96]] }) },
  van: { npc: 1, v: 1, sh: 66, draw: closed({ L: 60, w: 32, r: [15, 15], U: [-38, 38], wz: [48, 70], win: [[-50, -24], [-18, 8], [14, 38]], fw: [52, 44], bw: [-59, -58], body: [[-58, 13], [-60, 46], [54, 46], [62, 34, .96], [62, 13]], top: [[-60, 45], [-58, 80, .92], [40, 80, .92], [54, 45, .96]] }) },
  bus: { npc: 1, v: 1, sh: 90, draw: closed({ L: 88, w: 33, r: [16, 16], U: [-54, 56], wz: [50, 72], win: [[-78, -56], [-50, -28], [-22, 0], [6, 28], [34, 56], [62, 80]], fw: [88, 87], bw: [-88, -87], body: [[-88, 14], [-89, 48], [88, 48], [90, 32], [88, 14]], top: [[-89, 47], [-86, 88, .94], [82, 88, .94], [88, 47]], extra: (col, w) => { const q = RM.ca >= 0 ? 1 : -1; rod([[-86, q * (w + .4), 38], [86, q * (w + .4), 38]], '#4a3630', 3); } }) },
};
/* ---------- the painted vehicles: eight pictures each (right, down-right, down, down-left, left, up-left, up, up-right),
   painted bright blue and given the chosen colour here. The shapes above are used only while a picture is on its way. ---------- */
/* world width of the side picture, its own width in the file, half the length and half the width that touch the ground,
   width of the child, engine */
const ART = {
  bicycle: { f: 'bike', w: 112, sw: 598, hl: 40, hw: 6, kid: 45 }, scooter: { f: 'scooter', w: 92, sw: 535, hl: 33, hw: 6, kid: 45 },
  car: { f: 'car', w: 146, sw: 549, hl: 52, hw: 33, kid: 60, hum: 1 }, jeep: { f: 'jeep', w: 144, sw: 571, hl: 52, hw: 35, kid: 58, hum: 1 },
  motor: { f: 'moto', w: 122, sw: 568, hl: 44, hw: 8, kid: 47, hum: 1 }, sport: { f: 'sport', w: 156, sw: 541, hl: 56, hw: 33, kid: 46, hum: 1 },
  tractor: { f: 'tractor', w: 140, sw: 515, hl: 48, hw: 36, kid: 54, hum: 1 }, quad: { f: 'quad', w: 114, sw: 553, hl: 36, hw: 30, kid: 54, hum: 1 },
  buggy: { f: 'buggy', w: 134, sw: 547, hl: 46, hw: 33, kid: 56, hum: 1 }, boat: { f: 'boat', w: 172, sw: 557, hl: 62, hw: 36, kid: 58 },
  sedan: { f: 'sedan', w: 142, sw: 577, hl: 52, hw: 30, hum: 1 }, van: { f: 'van', w: 144, sw: 557, hl: 52, hw: 33, hum: 1 }, bus: { f: 'bus', w: 196, sw: 526, hl: 76, hw: 34, hum: 1 },
};
/* places on the pictures, as parts of their width and height, for headings 0, 1, 2, 6, 7 (the others are the mirror of these) */
const SEAT = {
  bicycle: { 0: [.36, .36], 1: [.33, .33], 2: [.5, .27], 6: [.5, .41], 7: [.35, .40] }, scooter: { 0: [.4, .8], 1: [.5, .68], 2: [.5, .7], 6: [.5, .74], 7: [.4, .76] },
  car: { 0: [.4, .46], 1: [.43, .44], 2: [.5, .47], 6: [.5, .55], 7: [.36, .46] }, jeep: { 0: [.42, .52], 1: [.4, .47], 2: [.5, .43], 6: [.5, .42], 7: [.38, .47] },
  motor: { 0: [.34, .42], 1: [.34, .32], 2: [.5, .22], 6: [.5, .46], 7: [.34, .47] }, sport: { 0: [.43, .47], 1: [.6, .47], 2: [.5, .47], 6: [.5, .54], 7: [.33, .5] },
  tractor: { 0: [.25, .38], 1: [.4, .3], 2: [.5, .2], 6: [.5, .46], 7: [.3, .46] }, quad: { 0: [.37, .32], 1: [.4, .28], 2: [.5, .17], 6: [.5, .42], 7: [.42, .43] },
  buggy: { 0: [.45, .57], 1: [.45, .52], 2: [.5, .49], 6: [.5, .48], 7: [.45, .5] }, boat: { 0: [.45, .5], 1: [.45, .5], 2: [.5, .48], 6: [.5, .56], 7: [.55, .52] },
};
/* where the feet rest (the bicycle: the middle of the pedals) and where the hands hold */
const FOOT = { bicycle: { 0: [.48, .78], 1: [.37, .75], 2: [.5, .72], 6: [.5, .72], 7: [.45, .76] }, motor: { 0: [.47, .74], 1: [.46, .68], 2: [.5, .62], 6: [.5, .7], 7: [.46, .72] }, quad: { 0: [.52, .7], 1: [.52, .62], 2: [.5, .55], 6: [.5, .7], 7: [.52, .68] } };
const GRIP = { bicycle: { 0: [.67, .08], 1: [.56, .13], 7: [.62, .07] }, scooter: { 0: [.73, .11], 1: [.66, .13], 7: [.73, .09] }, motor: { 0: [.62, .12], 1: [.45, .22], 7: [.55, .08] }, quad: { 0: [.6, .1], 1: [.66, .15], 7: [.64, .12] } };
/* the glass in front of the child: that part of the picture is laid over the child again, thinly */
const GLASS = { car: { 1: [.55, .12, .82, .42, .5], 2: [.22, .22, .78, .46, .3], 3: [.18, .12, .45, .42, .5] }, jeep: { 1: [.55, .15, .8, .44, .45], 2: [.2, .2, .8, .43, .24], 3: [.2, .15, .45, .44, .45] }, buggy: { 2: [.2, .14, .8, .48, .22] } };
/* the window of the closed sports car: centre and radii */
const WIN = { 0: [.43, .29, .13, .15], 1: [.6, .33, .13, .13], 2: [.5, .33, .25, .12], 6: [.5, .45, .21, .1], 7: [.33, .33, .13, .13] };
const spot = (T, h) => { if (!T) return null; if (T[h]) return T[h]; const q = T[(12 - h) % 8]; return q && (q.length > 4 ? [1 - q[2], q[1], 1 - q[0], q[3], q[4]] : q.length > 2 ? [1 - q[0], q[1], q[2], q[3]] : [1 - q[0], q[1]]); };
const rideName = (k, h) => `s/ride/ride_${ART[k].f}_${h}`;
const rideNames = k => ART[k] ? Array.from({ length: 8 }, (_, h) => rideName(k, h)) : [];
/* the blue paint takes the chosen colour: its light and shade stay, its glints stay pale; seats, tyres and glass are not blue enough to change */
function repaint(g, w, h, col) {
  const d = g.getImageData(0, 0, w, h), p = d.data, t = [1, 3, 5].map(i => parseInt(col.substr(i, 2), 16));
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], gr = p[i + 1], b = p[i + 2]; if (!p[i + 3] || b <= r || b < gr) continue;
    const s = (b - r) / b, hue = (gr - r) / (b - r); if (s <= .26 || hue < .02) continue;
    const m = min(1, (s - .26) / .16), f = b / 215, pale = clamp((.62 - s) * 1.3, 0, .55);
    for (let j = 0; j < 3; j++) { let v = f <= 1 ? t[j] * (.18 + .82 * f) : t[j] + (255 - t[j]) * (f - 1) * 1.6; v += (b - v) * pale; p[i + j] += (v - p[i + j]) * m; }
  }
  g.putImageData(d, 0, 0);
}
const COATS = new Map(); /* vehicle + heading + colour -> picture */
function coat(k, h, col) {
  const key = k + h + col; let e = COATS.get(key); if (e) { COATS.delete(key); COATS.set(key, e); return e; }
  const i = im(rideName(k, h)); if (!i.width || SPARE < 1) return null; SPARE--;
  const A = ART[k], z = min(1, A.w * 2.7 / A.sw); e = document.createElement('canvas'); e.width = Math.round(i.width * z); e.height = Math.round(i.height * z); e.nw = i.width; e.nh = i.height;
  const g = e.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, e.width, e.height);
  try { repaint(g, e.width, e.height, col); } catch (x) {}
  const q = document.createElement('canvas'); q.width = e.width; q.height = e.height; q.nw = e.nw; q.nh = e.nh; q.getContext('2d').drawImage(e, 0, 0); e.width = e.height = 0; e = q;   /* a canvas that was read from is slow to draw from */
  if (COATS.size > 96) COATS.delete(COATS.keys().next().value); COATS.set(key, e); return e;
}
/* the chosen vehicle is made ready in every direction, one picture in a quiet frame */
function warmRide(k, col) { if (SPARE < 1 || !ART[k]) return; for (let h = 0; h < 8; h++) if (!COATS.has(k + h + col) && (coat(k, h, col) || SPARE < 1)) return; }   /* a direction still on its way does not hold back the others */
/* a heading is held until the vehicle has clearly turned past it, so it never flickers between two pictures */
function heading(st, a) {
  const q = a / (PI / 4); if (st && st.hh != null) { let d = q - st.hh; d -= Math.round(d / 8) * 8; if (abs(d) < .62) return st.hh; }
  return ((Math.round(q) % 8) + 8) % 8;
}
let COATSRC = null;
/* the child's head and shoulders, ending softly at the seat */
function bust(x, y, W, round) {
  const i = im('mebust'); if (!i.width) return; if (COATSRC !== IMG.mebust) { COATSRC = IMG.mebust; sampleCoat(); }
  const H = W * i.height / i.width; c.save();
  if (round) { c.beginPath(); c.moveTo(x - W, y - H * 1.6); c.lineTo(x + W, y - H * 1.6); c.lineTo(x + W * .52, y - W * .2); c.quadraticCurveTo(x, y + W * .16, x - W * .52, y - W * .2); c.closePath(); c.clip(); }
  c.drawImage(i, x - W / 2, y - H + (round ? W * .1 : 0), W, H); c.restore();
}
/* a painted helmet: a soft dome with a shine, in the colour of the vehicle */
const HATS = new Map();
function helmet(x, y, W, col) {
  let e = HATS.get(col); if (!e) { e = document.createElement('canvas'); e.width = 128; e.height = 80; HATS.set(col, e); const g = e.getContext('2d'), r = g.createRadialGradient(46, 24, 4, 64, 52, 66); r.addColorStop(0, shadeHex(col, .45)); r.addColorStop(.5, col); r.addColorStop(1, shadeHex(col, -.28)); g.fillStyle = r; g.beginPath(); g.moveTo(8, 66); g.bezierCurveTo(2, -12, 126, -12, 120, 66); g.quadraticCurveTo(64, 44, 8, 66); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(32, 27); g.quadraticCurveTo(46, 13, 66, 12); g.stroke(); }
  c.drawImage(e, x - W * .39, y - W * .26, W * .78, W * .49);
}
/* a soft limb with no dark line: trouser leg with a shoe, or sleeve with a hand */
function limb(x0, y0, x1, y1, bend, w, col, end, er) {
  const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2 - abs(bend) * .25; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.strokeStyle = shadeHex(col, -.22); c.lineWidth = w; c.stroke();
  c.beginPath(); c.moveTo(x0 - w * .12, y0 - w * .12); c.quadraticCurveTo(mx - w * .12, my - w * .12, x1 - w * .12, y1 - w * .12); c.strokeStyle = col; c.lineWidth = w * .66; c.stroke();
  ell(x1, y1, er * 1.15, er); c.fillStyle = end; c.fill();
}
/* the shadow on the ground: a wide soft one and a close dark one where the wheels touch; both shrink when the vehicle hops */
function underShadow(k, x, y, a, K, up) {
  const A = ART[k], r = RIDES[k], f = 1 - clamp(up / 40) * .35, L = (r.lean ? A.hl * 1.25 : A.hl * 1.4) * K * f, W = (r.lean ? A.hl * .42 : A.hw * 1.35) * K * f, g = c.globalAlpha;
  c.save(); c.translate(x, y); c.scale(1, KY); c.rotate(a); c.globalAlpha = g * (r.lean ? .2 : .28) * f; c.drawImage(soft('40,24,14', .25, .7), -L * 1.25, -W * 1.5, L * 2.5, W * 3); c.globalAlpha = g * (r.lean ? .26 : .34) * f; c.drawImage(soft('40,24,14', .35, .6), -L * .92, -W * .9, L * 1.84, W * 1.8); c.restore();
}
/* draws the painted vehicle; false when its picture is not here yet */
function drawArt(k, col, x, y, a, o) {
  const A = ART[k]; if (!A) return false; const st = o.id, now = NOWT;
  let h = heading(st, a), e = coat(k, h, col);
  if (!e) { if (st && st.hh != null && st.hk === k) { h = st.hh; e = coat(k, h, col); } for (let j = 1; !e && j < 5; j++) e = COATS.get(k + (h = (h + j * (j % 2 ? 1 : 7)) % 8) + col); if (!e) return false; }
  if (st) { if (st.hk !== k) { st.hk = k; st.hh = h; st.ph = null; st.sq = 0; } else if (st.hh !== h) { st.ph = st.hh; st.ht = now; st.hh = h; } }
  const K = o.k || 1, th = h * PI / 4, two = RIDES[k].lean, water = RIDES[k].water, up = o.bob || 0, t = o.t || 0;
  const off = (abs(sin(th)) * A.hl + abs(cos(th)) * A.hw) * KY * K, s = A.w / A.sw * K, W = e.nw * s, H = e.nh * s;
  if (water) { c.save(); c.translate(x, y + off * .55); c.globalAlpha *= .3; c.drawImage(soft('10,60,80', .25, .6), -W * .55, -H * .26, W * 1.1, H * .56); c.restore(); }
  else underShadow(k, x, y, a, K, up);
  /* a small squash when it comes down from a hop, and a light tremble of the engine */
  let sx = 1, sy = 1; if (st && !CALM) { if ((st.up || 0) > 3 && up <= 3) st.sq = now; st.up = up; const f = (now - (st.sq || -1e9)) / 220; if (f >= 0 && f < 1) { const q = sin(f * PI) * .08; sx += q * .7; sy -= q; } }
  if (A.hum && t && !CALM) sy += sin(t * 17) * .0045;
  if (two && up > 3) { sy += .03; sx -= .02; }
  const seat = o.kid && spot(SEAT[k], h), lean = clamp(o.lean || 0, -.42, .42), tilt = (two ? lean * .42 * abs(sin(th)) : lean * .08) - (o.pit || 0) * cos(th) * .55 + (water ? sin(now / 520) * .03 : 0);
  c.save(); c.translate(x, y + off - up * KZ * K); if (tilt) c.rotate(tilt); c.scale(sx, sy);
  const X = f => (f - .5) * W, Y = f => (f - 1) * H, body = () => { c.drawImage(e, -W / 2, -H, W, H); if (st && st.ph != null && !CALM) { const f = (now - st.ht) / 110; if (f < 1) { const p = COATS.get(k + st.ph + col); if (p) { const g = c.globalAlpha; c.globalAlpha = g * (1 - f); c.drawImage(p, -p.nw * s / 2, -p.nh * s, p.nw * s, p.nh * s); c.globalAlpha = g; } } else st.ph = null; } };
  if (!seat) body();
  else {
    const kw = A.kid * K, nod = CALM ? 0 : sin(now / 210) * .5 * K - up * .06 * K, ax = X(seat[0]), ay = Y(seat[1]) + nod, front = h === 2, back = h === 6, face = cos(th) >= -.01 ? 1 : -1;
    if (k === 'sport') {
      body(); const q = spot(WIN, h); if (q) { c.save(); ell(X(q[0]), Y(q[1]), q[2] * W, q[3] * H); c.clip(); c.globalAlpha *= .93; const i = IMG.mebust, tall = q[3] * H * 2.9, wide = i && i.width ? tall * i.width / i.height : kw; bust(X(q[0]), Y(q[1]) - q[3] * H * .95 + tall, wide, false); c.globalAlpha *= .2; c.fillStyle = '#e8f7ff'; c.beginPath(); c.moveTo(X(q[0]) - q[2] * W * .7, Y(q[1]) + q[3] * H); c.lineTo(X(q[0]) - q[2] * W * .2, Y(q[1]) - q[3] * H); c.lineTo(X(q[0]) + q[2] * W * .2, Y(q[1]) - q[3] * H); c.lineTo(X(q[0]) - q[2] * W * .3, Y(q[1]) + q[3] * H); c.fill(); c.restore(); }
    } else if (two || k === 'quad') {
      const stand = k === 'scooter', foot = spot(FOOT[k], h), grip = spot(GRIP[k], h), hipY = stand ? ay - 30 * K : ay - 3 * K, hipX = ax, turn = (o.roll || 0) / 24;
      const leg = side => { const spread = front || back ? side * 11 * K : side * 3 * K; let fx, fy; if (stand) { fx = ax + spread + side * 2 * K; fy = ay - 2 * K; } else { fx = X(foot[0]) + spread; fy = Y(foot[1]); if (k === 'bicycle') { const q = turn + (side > 0 ? PI : 0); fx += front || back ? 0 : cos(q) * 8 * K * face; fy += sin(q) * 7 * K; } } limb(hipX + (front || back ? side * 6 * K : 0), hipY, fx, fy, front || back ? side * 5 * K : face * (stand ? 2 : 13) * K, 8.5 * K, '#4a5f8e', '#d9573f', 4.6 * K); };
      const arms = side => { const g = front || back ? [ax + side * kw * .46, ay - kw * .2 - (stand ? 30 * K : 0)] : grip && [X(grip[0]), Y(grip[1]) + 3 * K]; if (g) limb(ax + side * (front || back ? kw * .22 : kw * .05), (stand ? hipY : ay) - kw * .3, g[0], g[1], front || back ? side * 4 * K : 0, 6 * K, COAT, '#e3a178', 3.2 * K); };
      const child = () => { const by = (stand ? hipY : ay) + 3 * K; bust(ax, by, kw, false); const i = IMG.mebust; if (two && i && i.width) helmet(ax, by - kw * i.height / i.width * .74, kw, col); };
      if (front) { child(); arms(-1); arms(1); body(); if (k === 'bicycle') { leg(-1); leg(1); } }
      else { if (!back) leg(-face); body(); if (back) { leg(-1); leg(1); arms(-1); arms(1); child(); } else { leg(face); child(); arms(face); } }
    } else {
      body(); bust(ax, ay, kw, true);
      const q = spot(GLASS[k], h); if (q) { const g = c.globalAlpha; c.globalAlpha = g * q[4]; c.drawImage(e, q[0] * e.width, q[1] * e.height, (q[2] - q[0]) * e.width, (q[3] - q[1]) * e.height, X(q[0]), Y(q[1]), (q[2] - q[0]) * W, (q[3] - q[1]) * H); c.globalAlpha = g; }
    }
  }
  c.restore(); return true;
}
/* the boat's rings on the water, and its wake while it moves */
function boatWater(x, y, a, t, K, moving) {
  if (!t) { return; } c.save(); c.lineCap = 'round';
  for (let i = 0; i < 2; i++) { const f = (t * .7 + i * .5) % 1; ell(x, y + 10 * K, (74 + f * 44) * K, (30 + f * 18) * K); c.strokeStyle = `rgba(255,255,255,${.38 * (1 - f)})`; c.lineWidth = 2.5 * K; c.stroke(); }
  if (moving && !CALM) for (let i = 0; i < 4; i++) { const f = (t * 1.3 + i / 4) % 1, d = (62 + f * 110) * K, sp = (14 + f * 46) * K, bx = x - cos(a) * d, by = y - sin(a) * d * KY + 12 * K; c.strokeStyle = `rgba(255,255,255,${.75 * (1 - f)})`; c.lineWidth = (5 - f * 3) * K; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(bx - sin(a) * s * sp, by + cos(a) * s * sp * KY); c.lineTo(bx - sin(a) * s * (sp + 7 * K) - cos(a) * 16 * K, by + cos(a) * s * (sp + 7 * K) * KY - sin(a) * 16 * K * KY); c.stroke(); } }
  c.restore();
}
/* o: roll (distance travelled), st (steering), pit (nose), lean, kid, bob, id (who it is: keeps its heading from frame to frame) */
function drawRide(k, col, x, y, a, o = {}) {
  const r = RIDES[k] || RIDES.car; if (!RIDES[k]) k = 'car'; col = col || '#d3553c';
  if (r.water) boatWater(x, y, a, o.t || 0, o.k || 1, o.moving);
  if (drawArt(k, col, x, y, a, o)) return true;
  Object.assign(RM, { a, ca: cos(a), sa: sin(a), x, y, k: o.k || 1, dz: o.bob || 0, pit: o.pit || 0, rol: 0 });
  if (r.sh) { c.save(); c.translate(x, y); c.scale(1, KY); c.rotate(a); const R = r.sh * RM.k, W = R * (r.lean ? .34 : .62); c.globalAlpha *= .45; c.drawImage(soft('40,24,14', .3, .7), -R * 1.18, -W * 1.2, R * 2.36, W * 2.4); c.restore(); }
  RM.rol = r.lean ? clamp(o.lean || 0, -.42, .42) : clamp(-(o.lean || 0) * .16, -.07, .07); r.draw(col, o.roll || 0, o.st || 0, o.kid, o.t || 0, o.still); RM.rol = RM.pit = RM.dz = 0; return false;
}
/* the other drivers seen from far; while their painted picture is on its way, one drawn picture per direction instead of a model in every frame */
const CARS = new Map(); function drawFar(k, col, x, y, a, o) {
  if (drawArt(k, col, x, y, a, o || {})) return;
  const i = ((Math.round(a / TAU * 64) % 64) + 64) % 64, key = k + col + i; let e = CARS.get(key); if (!e && SPARE < 1) for (const j of [1, -1, 2, -2, 3, -3]) if (e = CARS.get(k + col + (i + j + 64) % 64)) break; if (!e) { if (SPARE < 1) return drawRide(k, col, x, y, a); SPARE--; if (CARS.size > 70) { const q = CARS.keys().next().value; e = CARS.get(q); CARS.delete(q); } else e = document.createElement('canvas'); e.width = 288; e.height = 230; swap(e, g => { g.scale(1.2, 1.2); drawRide(k, col, 120, 120, i / 64 * TAU); }); CARS.set(key, e); }
  c.drawImage(e, x - 120, y - 120, 240, 230 / 1.2);
}
/* paints into a small canvas now, and once more when the painted picture has arrived */
function paintWhenHere(e, k, a, fn) { const go = () => swap(e, g => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.width, e.height); fn(g); }); go(); const n = ART[k] && rideName(k, heading(null, a)); if (n && !im(n).width) ready([n]).then(go); return e; }
/* a still picture for the garage and the shelves */
const ridePic = (k, col, a = .5, kid, W = 260, H = 200) => { const e = document.createElement('canvas'); e.width = W; e.height = H; return paintWhenHere(e, k, a, () => { drawRide(k, col, W / 2, H * .72, a, { k: W / (RIDES[k].sh > 70 ? 230 : RIDES[k].lean ? 150 : 190), kid }); }); };
