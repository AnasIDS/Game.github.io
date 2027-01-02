/* The road map: pan, zoom, drive anywhere on the streets, traffic, train, water, day and night, and the clouds over
   the neighbourhoods that are still to be discovered. */
const CAM = { x: 1900, y: 1500, z: .5 };
const Z = () => { const fit = min(V.w / MAP.W, V.h / MAP.H), fill = max(V.w / MAP.W, V.h / MAP.H); return { lo: clamp(MAP.id === 'city' ? max(fit, fill * .8) : fill, .1, .9), hi: 1.5, go: clamp(min(V.w, V.h * 1.5) / 1450, .42, 1.1) }; };
const toMap = e => ({ x: (e.clientX - V.w / 2) / CAM.z + CAM.x, y: (e.clientY - V.h / 2) / CAM.z + CAM.y });
function clampCam() { const q = Z(); CAM.z = fing.size > 1 || CAM.soft ? clamp(CAM.z, q.lo * .88, q.hi * 1.12) : clamp(CAM.z, q.lo, q.hi); const hw = V.w / 2 / CAM.z, hh = V.h / 2 / CAM.z; CAM.x = hw * 2 > MAP.W ? MAP.W / 2 : clamp(CAM.x, hw, MAP.W - hw); CAM.y = hh * 2 > MAP.H ? MAP.H / 2 : clamp(CAM.y, hh, MAP.H - hh); }

/* ---------- places: the child's house is in the west (girls) or the east (boys); the other one is the neighbours' ---------- */
const homeKey = () => G.gender === 'boy' ? 'east' : 'west', nextKey = () => G.gender === 'boy' ? 'west' : 'east';
const pid = k => k === homeKey() ? 'home' : k === nextKey() ? 'neigh' : k, keyOf = id => id === 'home' ? homeKey() : id === 'neigh' ? nextKey() : id;
const PL = id => MAP.place[keyOf(id)], landOf = id => Object.keys(LANDS).find(l => LANDS[l].place[keyOf(id)]);
const bpic = id => id === 'neigh' ? 'b_home' : 'b_' + id, bcol = id => id === 'home' ? G.roof : id === 'neigh' ? '#d39a3c' : null;

/* ---------- discovery: a neighbourhood opens when every place before it has its first star ---------- */
const ORDER = () => G.gender === 'boy' ? 'BKSMCTFLG' : 'GKSMFTLCB';
const stars = id => G.ch[id] || 0, hasCh = id => !!BYPLACE[id];
const zoneIds = z => Object.values(LANDS.city.place).filter(p => p.z === z && !p.gate).map(p => pid(p.k));
const zoneDone = z => zoneIds(z).every(id => !hasCh(id) || stars(id) > 0);
let OPEN = new Set(); function reckon() { const O = new Set(); for (const z of ORDER()) { O.add(z); if (!zoneDone(z)) break; } OPEN = O; for (const e of LANDS.city.edges) { const m = e.pts[14]; e.open = e.gate ? cityDone() : LANDS.city.zones.some(z => O.has(z.k) && m.x > z.x0 - 130 && m.x < z.x1 + 130 && m.y > z.y0 && m.y < z.y1); } return O.size; }
const cityDone = () => [...ORDER()].every(zoneDone), placeOpen = p => MAP.id !== 'city' || (p.gate ? cityDone() : OPEN.has(p.z)), edgeOpen = e => MAP.id !== 'city' || e.open;
const ids = land => Object.values(LANDS[land].place).filter(p => !p.gate).map(p => pid(p.k));
/* where to go next: the first place without a star, then the one with the fewest */
function nextPlace() { let L = MAP.id === 'city' ? [...ORDER()].filter(z => OPEN.has(z)).flatMap(zoneIds) : ids(MAP.id); L = L.filter(hasCh); for (let n = 0; n < 3; n++) { const id = L.find(id => stars(id) === n); if (id && (n === 0 || MAP.id !== 'city' || cityDone() || !L.some(id => stars(id) === 0))) return id; } return null; }

/* ---------- driving ---------- */
const me = { path: null, d: 0, x: 0, y: 0, a: 0, v: 0, roll: 0, lean: 0, st: 0, pit: 0, to: null, bump: 0 };
const LANE = 27;
const turn = (a, b, k) => a + Math.atan2(sin(b - a), cos(b - a)) * k;
function putMe(id) { if (typeof roadEnd === 'function') roadEnd(); const p = PL(id) || MAP.place[Object.keys(MAP.place)[0]], s = p.stop; const q = lane(s.e.pts, s.i, 1); Object.assign(me, { x: q.x, y: q.y, path: null, stop: s, a: q.a, v: 0, st: 0, lean: 0 }); }
/* a point on the right-hand lane of a street */
function lane(P, i, f) { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], t = Math.atan2(b.y - a.y, b.x - a.x) + (f ? 0 : PI); return { x: P[i].x - sin(t) * LANE, y: P[i].y + cos(t) * LANE, a: t }; }
/* distance from the start to every point of a line, measured once */
const SUMS = new WeakMap(); function sums(p) { let S = SUMS.get(p); if (!S) { S = new Float64Array(p.length); for (let i = 1; i < p.length; i++) S[i] = S[i - 1] + hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); SUMS.set(p, S); } return S; }
const plen = p => sums(p)[p.length - 1] || 0;
/* index of the first point farther than d */
const reach = (S, d) => { let a = 1, b = S.length - 1; while (a < b) { const m = (a + b) >> 1; if (S[m] < d) a = m + 1; else b = m; } return a; };
function along(p, d) { if (p.length < 2) return { ...p[0], a: 0 }; const S = sums(p), i = reach(S, d), L = S[i] - S[i - 1], t = L ? clamp((d - S[i - 1]) / L) : 0, u = p[i - 1], v = p[i]; return { x: lerp(u.x, v.x, t), y: lerp(u.y, v.y, t), a: Math.atan2(v.y - u.y, v.x - u.x) }; }
/* street line -> smooth line on the right lane with round corners */
function smoothPath(P) {
  const L = plen(P), n = max(2, Math.round(L / 14)), Q = Array.from({ length: n + 1 }, (_, i) => along(P, L * i / n)), R = Q.map((q, i) => { const a = Q[max(0, i - 1)], b = Q[min(n, i + 1)], t = Math.atan2(b.y - a.y, b.x - a.x); return { x: q.x - sin(t) * LANE, y: q.y + cos(t) * LANE }; });
  let S = R; for (let k = 0; k < 2; k++) S = S.map((q, i) => { const w = min(5, i, n - i); let x = 0, y = 0; for (let j = -w; j <= w; j++) { x += S[i + j].x; y += S[i + j].y; } return { x: x / (2 * w + 1), y: y / (2 * w + 1) }; });
  return S;
}
function driveTo(to, id, done) {
  const path = MAP.route(me.stop, to, edgeOpen) || [me.stop, to]; me.done = done; me.to = id; const raw = path.length > 1 ? path : [me.stop, to]; if (plen(raw) < 12) { me.path = null; me.to = null; me.v = 0; return done && done(); }
  const S = smoothPath(raw); S[0] = { x: me.x, y: me.y }; for (let i = 1; i < min(9, S.length - 1); i++) { const k = i / 9; S[i] = { x: lerp(me.x + (S[i].x - S[1].x), S[i].x, k), y: lerp(me.y + (S[i].y - S[1].y), S[i].y, k) }; }
  me.path = S; me.d = 0; me.len = plen(S); me.stop = to; me.boat = null; CAM.follow = true; CAM.want = max(CAM.z, Z().go * .9); sfx.whoosh(); roadPlan();
}
const drive = (id, done) => driveTo(PL(id).stop, id, done);
const nearStop = (p, ok = () => true) => { let b = null, d = 1e9; for (const e of MAP.edges) if (ok(e)) e.pts.forEach((q, i) => { const k = hypot(q.x - p.x, q.y - p.y); if (k < d && !(e.gate && i > 22)) { d = k; b = { e, i, x: q.x, y: q.y, d: k }; } }); return b; };

/* ---------- the other drivers ---------- */
let TRAFFIC = [];
function newTraffic() { const E = MAP.edges.filter(e => edgeOpen(e) && !e.gate), n = MAP.id === 'jungle' || MAP.id === 'beach' ? 2 : min(9, 3 + E.length / 7 | 0); TRAFFIC = Array.from({ length: n }, (_, i) => { const e = E[(i * 7 + 3) % E.length], f = i % 2; const q = lane(e.pts, 4 + i % 20, f); return { k: MAP.id === 'jungle' ? 'van' : ['sedan', 'van', 'sedan', 'bus', 'sedan', 'van'][i % 6], col: ['#5b86c9', '#f3e2c0', '#7cb857', '#f2ab2e', '#e58aa5', '#8a6db5', '#c8d6da', '#2c8780', '#d3553c'][i % 9], e, f, d: i * 30, v: 0, top: 120 + i * 11, x: q.x, y: q.y, a: q.a, roll: 0, age: -i * .08, pit: 0 }; }); if (typeof mode !== 'undefined' && mode === 'map') warmCars(); }
function stepCar(q, dt) {
  const L = plen(q.e.pts), P = q.f ? q.e.pts : (q.e.rev ??= [...q.e.pts].reverse()), p = along(P, q.d), tx = p.x - sin(p.a) * LANE, ty = p.y + cos(p.a) * LANE, fx = q.x + cos(q.a) * 95, fy = q.y + sin(q.a) * 95;
  const stop = roadHolds(fx, fy) || hypot(me.x - fx, me.y - fy) < 85 || TRAFFIC.some(o => o !== q && hypot(o.x - fx, o.y - fy) < 62 && cos(o.a - q.a) > .2); q.v = lerp(q.v, stop ? 0 : q.top * (abs(sin(p.a - q.a)) > .35 ? .6 : 1), 1 - Math.exp(-dt * (stop ? 6 : 1.6)));
  q.age += dt; q.pit = lerp(q.pit, clamp((q.v - (q.was ?? q.v)) / max(dt, .001) / 2600, -.09, .06), 1 - Math.exp(-dt * 8)); q.was = q.v; q.stuck = stop ? (q.stuck || 0) + dt : 0; if (q.stuck > 6) { q.v = q.top; }
  q.d += q.v * dt; const k = 1 - Math.exp(-dt * 5), ox = q.x, oy = q.y; q.x = lerp(q.x, tx, k); q.y = lerp(q.y, ty, k); const m = hypot(q.x - ox, q.y - oy); q.roll += m; if (m > .15) q.a = turn(q.a, Math.atan2(q.y - oy, q.x - ox), 1 - Math.exp(-dt * 8));
  if (q.d >= L - 34) { const at = q.f ? q.e.b : q.e.a, N = MAP.edges.filter(e => e !== q.e && !e.gate && edgeOpen(e) && (e.a === at || e.b === at)); if (!N.length) { q.f = 1 - q.f; q.d = 34; } else { q.e = pick(N); q.f = q.e.a === at ? 1 : 0; q.d = 34; } }
}

/* ---------- clouds over what is still hidden ---------- */
let PUFF; const puff = () => { if (PUFF) return PUFF; const a = im('s/art/fog'), e = document.createElement('canvas'); if (!a.width) return null; e.width = 360; e.height = 260; e.getContext('2d').drawImage(a, 0, 36, 360, 190); PUFF = e; return PUFF; };
const SIGN = { z: null, t: 0, seen: 0 };
let VEIL; const veil = () => { if (VEIL) return VEIL; VEIL = document.createElement('canvas'); VEIL.width = VEIL.height = 128; const g = VEIL.getContext('2d'); g.shadowColor = '#eef6fa'; g.shadowBlur = 14; g.shadowOffsetX = 256; g.fillStyle = '#eef6fa'; g.beginPath(); g.roundRect(16 - 256, 16, 96, 96, 22); g.fill(); g.fill(); return VEIL; };
const LIFT = {}; /* neighbourhood being uncovered: seconds since */
function drawClouds(t, dt, L, R, T, B) {
  if (MAP.id !== 'city') return; const next = [...ORDER()].find(z => !OPEN.has(z)), im2 = puff();
  for (const z of MAP.zones) {
    let f = 0; if (OPEN.has(z.k)) { if (LIFT[z.k] == null) continue; LIFT[z.k] += dt; f = LIFT[z.k] / 2.6; if (f >= 1) { delete LIFT[z.k]; continue; } }
    if (z.x1 < L - 300 || z.x0 > R + 300 || z.y1 < T - 300 || z.y0 > B + 300) continue;
    const has = (dx, dy) => MAP.zones.some(q => OPEN.has(q.k) && LIFT[q.k] == null && abs((q.x0 + q.x1) / 2 - (z.x0 + z.x1) / 2 - dx * 3000) < 700 && abs((q.y0 + q.y1) / 2 - (z.y0 + z.y1) / 2 - dy * 1600) < 500);
    const m = 150, x0 = z.x0 + (has(-1, 0) ? m : -60), x1 = z.x1 - (has(1, 0) ? m : -60), y0 = z.y0 + (has(0, -1) ? 70 : -60), y1 = z.y1 - (has(0, 1) ? 170 : -60); c.save(); c.globalAlpha = 1 - ease(f * 1.4); c.drawImage(veil(), x0 + 20, y0, x1 - x0 - 40, y1 - y0 + 10); c.restore();
    c.save(); c.globalAlpha = clamp(2 - f * 2.2); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, nx = Math.ceil((x1 - x0) / 300), ny = Math.ceil((y1 - y0) / 225);
    for (let pass = 0; pass < 2; pass++) for (let r = 0; r < ny; r++) for (let q = 0; q < nx; q++) { const edge = !r || !q || r === ny - 1 || q === nx - 1; if (pass ? edge || (q * 5 + r * 3) % 7 : !edge) continue; let x = x0 + (q + .5) * (x1 - x0) / nx + (r % 2 ? 50 : -50), y = y0 + (r + .5) * (y1 - y0) / ny; const s = (pass ? 1.25 : 1.12) + ((q * 7 + r * 5) % 5) * .08, w = 430 * s; x += sin(t * .4 + q * 1.7 + r) * 14 + (x - cx) * f * 1.6; y += cos(t * .35 + q + r * 2.1) * 9 + (y - cy) * f * 1.3; if (!im2 || x + w / 2 < L || x - w / 2 > R || y + w * .36 < T || y - w * .36 > B) continue; c.drawImage(im2, x - w / 2, y - w * .36, w, w * .72); }
    c.restore();
    if (!f && z.k === next) { const Q = zoneIds([...ORDER()].filter(q => OPEN.has(q)).pop()).filter(hasCh), k = clamp(.55 / CAM.z, 1, 2.6), px = clamp(cx, L + 170 * k, R - 170 * k), py = clamp(cy, T + 130 * k, B - 130 * k); if (px > x0 && px < x1 && py > y0 && py < y1) { const pop = SIGN.z === z.k && t - SIGN.seen < .3 ? back(min(1, (t - SIGN.t) * 2.4)) : (SIGN.t = t, .01); SIGN.z = z.k; SIGN.seen = t; c.save(); c.translate(px, py + (CALM ? 0 : sin(t * 1.8) * 7)); c.scale(k * pop, k * pop); c.globalAlpha = .4; c.drawImage(soft('60,40,30', .3, .55), -178, -44, 356, 136); c.globalAlpha = 1; rr(-150, -52, 300, 104, 34); c.fillStyle = '#fffdf6'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#f2c66a'; c.stroke(); label('حَيٌّ جَدِيدٌ يَنْتَظِرُنَا', 0, -20, 25, INK, null); Q.forEach((id, i) => { const x = (i - (Q.length - 1) / 2) * 46; spr(bpic(id), x, 20, 44, { a: stars(id) ? .45 : 1, c: bcol(id) }); if (!stars(id)) return; star(x, 36, 11); c.fillStyle = '#f6c02f'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }); c.restore(); } }
  }
}
/* the next neighbourhood opens: look at it, let the clouds go */
function reveal() { const before = new Set(OPEN); reckon(); const fresh = [...OPEN].filter(z => !before.has(z)); if (!fresh.length) return false; const z = LANDS.city.zones.find(q => q.k === fresh[0]); for (const k of fresh) LIFT[k] = -.7; CAM.follow = false; CAM.goal = { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 }; CAM.want = clamp(min(V.w / 3300, V.h / 1700), Z().lo, .8); newTraffic(); newLife(); return true; }

/* ---------- pictures of the ground: only the ones near the view stay in memory ---------- */
const TILES = new Map(); function tile(n) { TILES.delete(n); TILES.set(n, 1); const i = im(n); if (TILES.size > (SMALL ? 30 : 48)) { const o = TILES.keys().next().value; TILES.delete(o); dropPic(o); } return i; }
const covered = (x, y) => MAP.id === 'city' && MAP.zones.some(z => !OPEN.has(z.k) && x > z.x0 + 200 && x + 600 < z.x1 - 200 && y > z.y0 + 200 && y + 550 < z.y1 - 200);
let trainX = -900, ducks = [0, 1, 2, 3].map(i => ({ a: i * .35 })), clouds = Array.from({ length: 9 }, (_, i) => ({ x: i * 1100, y: 300 + (i * 1731) % 4500, s: 260 + (i % 3) * 90 }));
/* ---------- depth: the camera hangs over the middle of the view, so tall things lean away from it; the sun stands on the left ---------- */
const LEAN = { a: 0, b: 0, k: 0 };
const leanX = x => clamp((x - CAM.x) * LEAN.a, -1.25, 1.25) * .15 * LEAN.k, leanY = y => 1 - clamp((y - CAM.y) * LEAN.b, -1.2, 1.2) * .1 * LEAN.k;
function stand(x, y, fn, sway = 0) { c.save(); c.translate(x, y); c.transform(1, 0, -leanX(x) - sway, leanY(y), 0, 0); c.translate(-x, -y); fn(); c.restore(); }
/* the shadow a picture throws on the ground: its own outline, laid down to the right */
const SHADES = new Map();
function shadeOf(n) { let q = SHADES.get(n); if (q) return q; const i = im(n); if (!i.width) return null; q = document.createElement('canvas'); q.width = Math.ceil(i.width / 3); q.height = Math.ceil(i.height / 3); const g = q.getContext('2d'); g.drawImage(i, 0, 0, q.width, q.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1c3216'; g.fillRect(0, 0, q.width, q.height); SHADES.set(n, q); return q; }
/* the matrix of the map, so that hundreds of small pictures need one step each */
const WM = { k: 1, e: 0, f: 0, off: false }, home2 = () => { if (WM.off) { c.setTransform(WM.k, 0, 0, WM.k, WM.e, WM.f); WM.off = false; } };
function castShade(n, x, y, l, t, w, h) { const q = shadeOf(n); if (!q) return; const k = WM.k; c.setTransform(k, 0, -.5 * k, .24 * k, WM.e + k * x, WM.f + k * y); c.drawImage(q, l, t, w, h); WM.off = true; }
function standPic(g, b, x, y, k, sway) { const z = WM.k; c.setTransform(z, 0, (-leanX(x) - sway) * z, leanY(y) * z, WM.e + z * x, WM.f + z * y); c.drawImage(mip(g, z * b[3] * k / g.width), b[1] * k, b[2] * k, b[3] * k, b[4] * k); WM.off = true; }
/* small creatures of each land */
const WALK = Array.from({ length: 7 }, (_, i) => ({ i, t: i * 3.7 }));
function drawWorld(t, dt) {
  c.setTransform(V.d, 0, 0, V.d, 0, 0);
  c.save(); c.translate(V.w / 2, V.h / 2); c.scale(CAM.z, CAM.z); c.translate(-CAM.x, -CAM.y); WM.k = CAM.z * V.d; WM.e = V.d * (V.w / 2 - CAM.x * CAM.z); WM.f = V.d * (V.h / 2 - CAM.y * CAM.z); WM.off = false; const now = performance.now();
  const L = CAM.x - V.w / 2 / CAM.z, R = CAM.x + V.w / 2 / CAM.z, T = CAM.y - V.h / 2 / CAM.z, B = CAM.y + V.h / 2 / CAM.z, s = im('t_' + MAP.id), vis = (x, y, m) => x > L - m && x < R + m && y > T - m && y < B + m * 1.6;
  /* the soft picture of the whole land shows only where a sharp piece is not there yet */
  let whole = CAM.z * V.d <= .42; const TL = [], holes = []; if (!whole) for (let r = max(0, floor(T / 550)); r <= min(MAP.rows - 1, floor(B / 550)); r++) for (let q = max(0, floor(L / 600)); q <= min(MAP.cols - 1, floor(R / 600)); q++) { if (covered(q * 600, r * 550)) { holes.push([q * 600, r * 550]); continue; } const g = tile(`t_${MAP.id}_${r}_${q}`), f = g.width ? min(1, (now - g.at) / 260) : 0; if (f < 1) whole = true; if (f > 0) TL.push([g, q * 600, r * 550, f]); }
  /* the ground colour goes only where no picture will cover it: a whole screen less to paint */
  const out = L < 0 || T < 0 || R > MAP.W || B > MAP.H, ground = { city: '#a9cf78', jungle: '#86b85c', works: '#b9cf90', beach: '#f1ddb0' }[MAP.id];
  if (out || whole && !s.width) { c.save(); c.setTransform(V.d, 0, 0, V.d, 0, 0); c.fillStyle = ground; c.fillRect(0, 0, V.w, V.h); c.restore(); }
  else if (!whole) { c.fillStyle = ground; for (const [x, y] of holes) c.fillRect(x, y, 600.6, 550.6); }
  if (s.width && (whole || out)) c.drawImage(s, 0, 0, MAP.cols * 600, MAP.rows * 550); for (const [g, x, y, f] of TL) { c.globalAlpha = f; c.drawImage(g, x, y, 600.6, 550.6); } c.globalAlpha = 1;
  /* water */
  const lk = MAP.lake; if (vis(lk.x, lk.y, 400)) {
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + 1, x = lk.x + cos(a) * lk.rx * .7 * ((i % 3 + 1) / 3), y = lk.y + sin(a) * lk.ry * .65 * ((i % 4 + 1) / 4), k = (sin(t * 1.6 + i * 2) - .2) / .8; if (k > 0) { c.strokeStyle = `rgba(255,255,255,${k * .75})`; c.lineWidth = 1.5 + 3 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 4 - 10 * k, y); c.lineTo(x + 4 + 10 * k, y); c.stroke(); } }
    if (MAP.id !== 'jungle') ducks.forEach((d, i) => { const a = t * .12 - d.a, x = lk.x + cos(a) * lk.rx * .6, y = lk.y - 10 + sin(a) * lk.ry * .5, h = d.hop = max(0, (d.hop || 0) - dt); Object.assign(d, { x, y, map: MAP.id }); d.f = lerp(d.f ?? (sin(a) > 0 ? -1 : 1), sin(a) > 0 ? -1 : 1, 1 - Math.exp(-dt * 7)); const size = i ? 34 : 62; c.lineWidth = 2.5; for (let j = 0; j < 2; j++) { const f = (t * .6 + j * .5 + i * .23) % 1; c.strokeStyle = `rgba(255,255,255,${.55 * (1 - f)})`; ell(x, y + 2, size * (.34 + f * .55), size * (.1 + f * .18)); c.stroke(); } spr(i ? 'p_ducky' : 'p_duck', x, y + sin(t * 3 + i) * 2 - abs(sin(h * 9)) * 24 * h, size, { sx: d.f, rot: CALM ? 0 : sin(t * 2.1 + i * 2) * .045, ay: .9 }); });
  }
  if (MAP.sea) { const y = MAP.sea; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const f = ((t * .12 + i / 3) % 1); c.beginPath(); for (let x = L - 60; x <= R + 60; x += 40) { const w = y + 120 - f * 128 + sin(x / 230) * 26 + sin(x / 97 + t * .5) * 9; x <= L - 60 ? c.moveTo(x, w) : c.lineTo(x, w); } c.strokeStyle = `rgba(255,255,255,${sin(f * PI) * .75})`; c.lineWidth = 9; c.stroke(); } drawFinds(t); }
  moreUnder(vis, t, dt); const list = [], near = CAM.z * V.d > .42 && CAM.z > .26, land = SCENERY[MAP.id];
  LEAN.a = 2 * CAM.z / V.w; LEAN.b = 2 * CAM.z / V.h; LEAN.k = ease(clamp((CAM.z - .26) / .2));
  const seen2 = []; if (near) { const A = land.at; let a = 0, b = A.length; while (a < b) { const m = (a + b) >> 1; if (A[m][1] < T - 20) a = m + 1; else b = m; } for (; a < A.length; a++) { const q = A[a]; if (q[1] > B + 170) break; if (q[0] > L - 130 && q[0] < R + 130) seen2.push(q); } }
  stepSky(dt); c.save(); c.globalAlpha = .3 - SKY.n * .18 - SKY.d * .08;
  for (const [x, y, i, k] of seen2) { const b = land.kinds[i]; if (b[4] < 60 || b[0] === 'n_lamp' && CAM.z < .5) continue; castShade(b[0], x, y, b[1] * k, b[2] * k, b[3] * k, b[4] * k); }
  for (const p of Object.values(MAP.place)) if (!p.gate && vis(p.x, p.y, p.w) && placeOpen(p)) { const n = bpic(pid(p.k)), i = im(n); if (i.width) { const h = p.w * i.height / i.width; castShade(n, p.x, p.y + 4, -p.w / 2, 18 - h, p.w, h); } }
  c.restore(); WM.off = false;
  seen2.forEach(([x, y, i, k]) => { const b = land.kinds[i], g = im(b[0]); if (!g.width) return; const tall = b[4] > 130 && b[4] < 160; list.push([y, null, g, b, x, k, (tall && !CALM ? sin(t * 1.3 + x * .013 + y * .007) * .014 : 0) + shake(x, y)]); });
  for (const p of Object.values(MAP.place)) if (vis(p.x, p.y - p.w * .4, p.w) && (placeOpen(p) || p.gate)) list.push([p.y, () => stand(p.x, p.y + 10, () => building(p, t))]);
  /* what the child's charity built */
  if (MAP.id === 'city') for (const [id, x, y, n, h] of GIFTS()) if (Me.built(id) && vis(x, y, 200)) list.push([y, () => { shadow(x, y, h * .3, h * .07); stand(x, y, () => { spr(n, x, y, 0, { h, ay: 1 }); pinHeart(x, y - h - 12 - abs(sin(t * 2 + x)) * 5, 13, '#e2566a'); }); }]);
  for (const q of TRAFFIC) { stepCar(q, dt); if (vis(q.x, q.y, 140)) list.push([q.y + 20, () => { const bob = q.hop ? abs(sin(q.hop * 9)) * 14 * q.hop : 0, o = { id: q, roll: q.roll, bob, pit: q.pit }, g = c.globalAlpha; c.globalAlpha = g * clamp(q.age / .7); CAM.z < .6 ? drawFar(q.k, q.col, q.x, q.y, q.a, o) : drawRide(q.k, q.col, q.x, q.y, q.a, o); c.globalAlpha = g; }]); if (q.hop) q.hop = max(0, q.hop - dt); }
  list.push([me.y + 21, () => drawMe(t)]);
  if (MAP.railY) { trainX += dt * 230; if (trainX > MAP.W + 1700) trainX = -1600 - rnd(0, 1500); if (vis(clamp(trainX - 500, L, R), MAP.railY, 900) && trainX > L - 300 && trainX - 1200 < R) list.push([MAP.railY + 10, () => { const q = (x, n, w, o) => { shadow(x, MAP.rail(x) + 14, w * .5, w * .07, .32); spr(n, x, MAP.rail(x) + 16 - (CALM ? 0 : abs(sin(x / 46)) * 3), w, { ay: .95, ...o }); }; [['#d3553c'], ['#f2ab2e'], ['#5b86c9'], ['#8a6db5']].forEach(([col], i) => q(trainX - 236 - i * 212, 'v_wagon', 214, { c: col })); q(trainX, 'v_loco', 250); if (!CALM) for (let i = 0; i < 5; i++) { const f = (t * .7 + i / 5) % 1; glow(trainX + 60 - f * 190, MAP.rail(trainX) - 128 - f * 80, 18 + f * 42, '255,255,255', .95 * sin(min(1, f * 4) * PI / 2) * (1 - f)); } }]); }
  lifeList(list, vis, t); list.sort((a, b) => a[0] - b[0]); for (const q of list) { if (q[1]) { home2(); q[1](); } else standPic(q[2], q[3], q[4], q[0], q[5], q[6]); } home2(); lifeOver(vis, t); moreOver(vis, t, dt);
  for (const p of dust) { p.t += dt; const f = p.t / .7; if (f >= 1) continue; const rx = 9 + f * 20, ry = 7 + f * 14; c.globalAlpha = .85 * (1 - f); c.drawImage(soft(MAP.id === 'works' || MAP.id === 'city' ? '238,236,230' : '222,190,140', .3, .65), p.x - rx, p.y - f * 16 - ry, rx * 2, ry * 2); c.globalAlpha = 1; } dust = dust.filter(p => p.t < .7);
  drawRoad(t, dt); drawRipples(dt); drawRoute(t);
  const daylight = clamp(1 - SKY.n - SKY.d); if (!CALM && daylight > .02) { const g = soft('30,60,44', .35, .6); c.globalAlpha = .085 * daylight; for (const q of clouds) { q.x += dt * 16; if (q.x > MAP.W + 500) q.x = -500; if (!vis(q.x, q.y, 500)) continue; c.drawImage(g, q.x - q.s * 1.15, q.y - q.s * .44, q.s * 2.3, q.s * .88); c.drawImage(g, q.x - q.s * .3, q.y + 40 - q.s * .36, q.s * 1.6, q.s * .72); } c.globalAlpha = 1; }
  const lit = SKY.n + SKY.d; if (lit > .004) {
    c.save(); c.globalCompositeOperation = 'multiply'; if (SKY.d > .004) { c.globalAlpha = SKY.d; c.fillStyle = '#ffc79a'; c.fillRect(L, T, R - L, B - T); } if (SKY.n > .004) { c.globalAlpha = SKY.n; c.fillStyle = '#4a57a0'; c.fillRect(L, T, R - L, B - T); } c.restore();
    const glowK = SKY.n + SKY.d * .55, mixK = (a, b) => (SKY.n * a + SKY.d * b) / lit * min(1, lit);
    c.save(); c.globalAlpha = glowK; for (const p of Object.values(MAP.place)) if (!p.gate && vis(p.x, p.y, p.w) && placeOpen(p)) { const i = im(bpic(pid(p.k)) + '_l', 1); if (i.width) { const h = p.w * i.height / i.width; stand(p.x, p.y + 10, () => c.drawImage(i, p.x - p.w / 2, p.y - h + 22, p.w, h)); } }
    c.globalCompositeOperation = 'lighter'; const g = halo(); for (const [x0, y, r] of LAND_LIGHTS[MAP.id]) if (vis(x0, y, 90)) { const q = r * 1.7, x = x0 + leanX(x0) * (r > 40 ? 72 : 28); c.globalAlpha = mixK(.62, .3) * (CALM ? 1 : .94 + .06 * sin(t * 2.6 + x0 * .37)); c.drawImage(g, x - q, y - q, q * 2, q * 2); }
    /* headlights: a soft beam along the way the vehicle faces */
    if (SKY.n > .03) { const beam = beamPic(); for (const q of [me, ...TRAFFIC]) if (vis(q.x, q.y, 260) && !(q === me && me.boat)) { c.save(); c.translate(q.x, q.y - 16); c.scale(1, .66); c.rotate(q.a); c.globalAlpha = SKY.n * .6; c.drawImage(beam, 34, -100, 230, 200); c.restore(); } }
    c.globalAlpha = mixK(.5, .2); c.drawImage(g, me.x - 130, me.y - 110, 260, 220); c.restore();
  }
  drawClouds(t, dt, L, R, T, B); const G0 = goal(), nx = G0?.k;
  for (const p of Object.values(MAP.place)) if ((placeOpen(p) || p.gate) && vis(p.x, p.y - 200, 300)) marker({ ...p, x: p.x + leanX(p.x) * p.w * .8, foot: p.x }, t, pid(p.k) === nx, G0); for (const q of HAIL) drawHail(...q); HAIL = []; c.restore();
}
/* evening and night come and go slowly */
const SKY = { n: 0, d: 0 }; let skySeen = false;
function stepSky(dt) { const n = G.sky === 'night' ? 1 : 0, d = G.sky !== 'night' && G.sky !== 'day' ? 1 : 0, k = skySeen ? 1 - Math.exp(-dt * 2.2) : 1; skySeen = true; SKY.n = lerp(SKY.n, n, k); SKY.d = lerp(SKY.d, d, k); }
let BEAM; const beamPic = () => { if (BEAM) return BEAM; BEAM = document.createElement('canvas'); BEAM.width = 230; BEAM.height = 200; const g = BEAM.getContext('2d'); for (let i = 0; i < 5; i++) { const r = g.createLinearGradient(0, 0, 230, 0); r.addColorStop(0, 'rgba(255,236,170,.3)'); r.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = r; const w = 92 - i * 16; g.beginPath(); g.moveTo(0, 92); g.lineTo(200, 100 - w); g.quadraticCurveTo(234, 100, 200, 100 + w); g.lineTo(0, 108); g.fill(); } return BEAM; };
let HAIL = []; let dust = []; let HALO; const halo = () => { if (HALO) return HALO; HALO = document.createElement('canvas'); HALO.width = HALO.height = 128; const g = HALO.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,214,120,.95)'); r.addColorStop(.35, 'rgba(255,170,60,.4)'); r.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return HALO; };
const GIFTS = () => { const h = PL('home'), l = MAP.place.library, p = MAP.place.park, m = MAP.place.mosque; return [['bird', h.x + 330, h.y + 14, 'f_bird', 130], ['tree', p.x + 300, p.y + 8, 'f_tree', 250], ['books', l.x + 285, l.y + 14, 'f_books', 130], ['water', m.x - 390, m.y + 16, 'f_fount', 150]]; };
function drawMe(t) {
  const b = me.boat; if (b?.go) { c.save(); c.lineWidth = 5; for (let i = 0; i < 2; i++) { const f = (t * .9 + i / 2) % 1; c.strokeStyle = `rgba(255,255,255,${.95 * (1 - f)})`; ell(b.go.x, b.go.y, 10 + f * 42, (10 + f * 42) * .55); c.stroke(); } c.drawImage(soft('255,255,255'), b.go.x - 16, b.go.y - 10, 32, 20); c.restore(); } if (b) { drawRide('boat', ridePaint('boat'), b.x, b.y + sin(t * 2) * 3, b.a, { id: b, kid: true, t, moving: !!b.go, lean: sin(t * 1.7) * .3 }); const s = me; drawRide(G.ride, ridePaint(G.ride), s.x, s.y, s.a, { id: me, roll: s.roll }); if (load()) spr(load(), s.x + 6, s.y - 116, 0, { h: 58 }); return; }
  if (!me.path || CAM.z < .35) { const s = clamp(.45 / CAM.z, 1, 2.2) * (CALM ? 1 : 1 + sin(t * 3) * .07); me.halo = min(1, (me.halo || 0) + FDT * 3); c.save(); c.globalAlpha = me.halo * (.75 + .2 * sin(t * 3)); c.drawImage(soft('255,214,90', .1, .75), me.x - 112 * s, me.y - 64 * s, 224 * s, 132 * s); c.restore(); } else me.halo = 0;
  warmRide(G.ride, ridePaint(G.ride));
  const run = me.v > 20, r = me.jump ? abs(sin(me.jump * 9)) * 16 * me.jump : 0;
  drawRide(G.ride, ridePaint(G.ride), me.x, me.y, me.a, { id: me, roll: me.roll, st: me.st, pit: me.pit, lean: me.lean, kid: true, bob: r + (run ? abs(sin(me.roll * .045)) * 1.6 : abs(sin(t * 5)) * .7), t });
  if (load()) { const up = abs(sin(t * 3)) * 6; shadow(me.x + 6, me.y - 80, 24 - up, 7, .22); spr(load(), me.x + 6, me.y - 116 - up, 0, { h: 58, rot: CALM ? 0 : sin(t * 2.3) * .07 - me.lean * .5, sx: run ? 1 + sin(t * 9) * .02 : 1 }); }
}
const jig = {}, held = {}; let PRESS = null;
/* the building under a point of the map */
function placeAt(p) { let best = null, bd = 1e9; for (const q of Object.values(MAP.place)) { if (p.x <= q.x - q.w * .56 || p.x >= q.x + q.w * .56 || p.y >= q.y + 36 || p.y <= q.y - q.w * 1.5 - 60) continue;   /* asking a picture its height loads it: only those under the finger */
    const h = q.w * ratio(bpic(pid(q.k))); if (p.y > q.y - h - 60) { const d = hypot(p.x - q.x, p.y - q.y + h / 2); if (d < bd) { bd = d; best = q; } } } return best || markAt(p); }
/* the arrow, the stars and the bubble over a house are as good as the house */
function markAt(p) { const k = clamp(.62 / CAM.z, 1, 2.3), g = goal()?.k; for (const q of Object.values(MAP.place)) { const id = pid(q.k), big = id === g || GIFT?.from === id; if (!placeOpen(q) || q.gate && !big || abs(p.x - q.x - leanX(q.x) * q.w * .8) > 64 * k || p.y > q.y || p.y < q.y - q.w * 1.5 - 160 * k) continue; if (p.y > q.y - q.w * ratio(bpic(id)) - (big ? 135 : 45) * k) return q; } return null; }
function building(p, t) {
  const id = pid(p.k), n = bpic(id), i = im(n); if (!i.width) return; const j = jig[id] ? max(0, jig[id] - FDT * 2.1) : 0; jig[id] = j; const k = sin(j * 9) * j * .07, pr = held[id] = lerp(held[id] || 0, PRESS === id ? 1 : 0, 1 - Math.exp(-FDT * 16)), sx = 1 - k + pr * .022, sy = 1 + k - pr * .035;
  if (p.gate) { const w = p.w * 1.25; spr(n, p.x, p.y + 66, w, { ay: 1, sx, sy }); if (!placeOpen(p)) { c.save(); c.translate(p.x, p.y + 52); spr('s/art/barrier', 0, 14, w * .7, { ay: 1 }); c.restore(); } return; }
  spr(n, p.x, p.y + 22, p.w, { ay: 1, sx, sy, c: bcol(id) });
  if (id === 'fair') fairLive(p, t);
  const q = BYPLACE[id]; if (q) { const h = 104, x = p.x - p.w * .5 + 6, y = p.y + 40; c.save(); if (q.bust) { ell(x, y - 44, 44, 44); c.fillStyle = '#fff3d6'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#6b412a'; c.stroke(); c.save(); ell(x, y - 44, 41, 41); c.clip(); spr(q.who, x, y + 2, 0, { h: 88, ay: 1 }); c.restore(); const f = wave(id, p, t); if (f >= 0) HAIL.push([x, y - 106, f]); } else { shadow(x, y, 34, 9); const f = wave(id, p, t), up = f >= 0 && !CALM; spr(q.who, x, y - abs(sin(t * (up ? 7 : 2.2) + p.x)) * (CALM ? 0 : up ? 20 : 5), 0, { h, ay: 1, rot: up ? sin(f * 13) * .07 : 0 }); if (f >= 0) HAIL.push([x, y - h - 18, f]); } c.restore(); }
}
/* three stars over each place; the next place to go has a big arrow and a ring of light */
function marker(p, t, next, g) {
  const id = pid(p.k), q = BYPLACE[id], i = im(bpic(id)), h = i.width ? p.w * i.height / i.width : 300, k = clamp(.62 / CAM.z, 1, 2.3), b = CALM ? 0 : abs(sin(t * 2.4 + p.x * .01)) * 10, y = p.y + 14 - h * .94 - b * k * (next ? 1.6 : .4);
  const want = GIFT?.from === id && !ERR.now ? GIFT.k : next && g.t === 'give' ? load() || GIFTBOX.k : null; if (!want) delete ASKED[id]; if (want) { if (next) placeRing(p, t); const since = ASKED[id] ??= t, s = back(min(1, (t - since) * 2.6)) * (GIFT?.from === id && !CALM ? 1 + abs(sin(t * 4)) * .12 : 1) + .001; spr('p_bubble', p.x, y + 8, 128 * k * s, { ay: 1 }); spr(want, p.x, y - 66 * k * s, 0, { h: 62 * k * s }); return; }
  if (p.gate && !next) return; if (id === 'home' && !next) { pinHeart(p.x, y - 6, 24 * k, '#e2566a'); return; } if (!q && !next) return; const n = stars(id);
  if (next) { placeRing(p, t); const hop = CALM ? 0 : sin(t * 4.8 + p.x * .01), a = nextArrow(); c.save(); c.translate(p.x, y - 40 * k); c.scale(k * 1.15 * (1 - hop * .05), k * 1.15 * (1 + hop * .06)); c.drawImage(a, -48, -76, 96, 104); c.restore(); }
  if (!q) return; let e = STARS[id]; if (!e) e = STARS[id] = { n, t: -9 }; if (e.n !== n) { e.n = n; e.t = t; } const f = (t - e.t) / .7, w = k * .9 * (f >= 0 && f < 1 ? 1 + sin(f * PI) * .45 : 1); c.drawImage(starRow(n), p.x - 62 * w, y - 4 - 30 * w, 124 * w, 54 * w);
}
const STARS = {}, ASKED = {};
/* the arrow over the next place: painted once, round and golden with a pale rim and a soft shadow */
let ARR; const nextArrow = () => { if (ARR) return ARR; ARR = document.createElement('canvas'); ARR.width = 192; ARR.height = 208; const g = ARR.getContext('2d'); g.scale(2, 2); g.translate(48, 76); const path = () => { g.beginPath(); g.moveTo(0, 14); g.lineTo(-33, -20); g.lineTo(-15, -20); g.lineTo(-15, -60); g.quadraticCurveTo(0, -66, 15, -60); g.lineTo(15, -20); g.lineTo(33, -20); g.closePath(); }; g.lineJoin = 'round'; path(); g.shadowColor = 'rgba(80,40,10,.45)'; g.shadowBlur = 16; g.shadowOffsetY = 8; g.strokeStyle = '#fff6de'; g.lineWidth = 16; g.stroke(); g.shadowColor = 'transparent'; const f = g.createLinearGradient(-30, -60, 25, 12); f.addColorStop(0, '#ffe680'); f.addColorStop(.55, '#ffc62f'); f.addColorStop(1, '#f09a1e'); g.fillStyle = f; g.strokeStyle = '#f09a1e'; g.lineWidth = 6; g.stroke(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, -54); g.lineTo(-8, -26); g.stroke(); return ARR; };
const ROWS = [], DRAWN = []; function starRow(n) { if (ROWS[n]) return ROWS[n]; const on = im('s/art/star'), off = im('s/art/star_off'); if (DRAWN[n] && !(on.width && off.width)) return DRAWN[n]; const e = document.createElement('canvas'); if (on.width && off.width) { ROWS[n] = e; e.width = 372; e.height = 162; const g = e.getContext('2d'); g.scale(3, 3); for (let j = 0; j < 3; j++) g.drawImage(j < n ? on : off, 62 + (j - 1) * 36 - 19, (j === 1 ? 25 : 30) - 19, 38, 37); return e; } DRAWN[n] = e; e.width = 372; e.height = 162; swap(e, g => { g.scale(3, 3); g.translate(62, 30); for (let j = 0; j < 3; j++) { star((j - 1) * 36, j === 1 ? -5 : 0, 18, 0); c.fillStyle = j < n ? '#f6c02f' : '#fff3da'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#6b412a'; c.lineJoin = 'round'; c.stroke(); } }); return e; }
const placeRing = (p, t, a = 1) => { const x = p.foot ?? p.x, y = p.stop.y + 6, b = CALM ? 0 : sin(t * 4); c.save(); c.globalAlpha = a * .55; c.drawImage(soft('255,211,74', .2, .6), x - 150, y - 58, 300, 116); c.globalAlpha = a * (.7 + .25 * b); c.lineWidth = 10; c.strokeStyle = '#ffd34a'; ell(x, y, 112 + b * 9, 41 + b * 4); c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#fff6d8'; ell(x, y, 112 + b * 9, 41 + b * 4); c.stroke(); if (!CALM) { const f = (t * .8) % 1; c.globalAlpha = a * .6 * (1 - f); c.lineWidth = 6; c.strokeStyle = '#ffd34a'; ell(x, y, 112 + f * 56, 41 + f * 21); c.stroke(); } c.restore(); };
function pinHeart(x, y, r, f, st = 1) { c.beginPath(); c.moveTo(x, y + r * .95); c.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .75, y - r * 1.2, x, y - r * .35); c.bezierCurveTo(x + r * .75, y - r * 1.2, x + r * 1.6, y - r * .1, x, y + r * .95); c.fillStyle = f; c.fill(); if (st) { c.lineWidth = r * .2; c.strokeStyle = '#fff6e1'; c.stroke(); } }
/* the way ahead fades in when the drive starts and fades away after it */
let ROUTE = { a: 0, P: null, d: 0, to: null, seen: 0 };
function drawRoute(t) {
  const fd = clamp(t - ROUTE.seen, 0, .05); ROUTE.seen = t; if (me.path) { if (ROUTE.P !== me.path) { ROUTE.P = me.path; ROUTE.a = 0; ROUTE.born = t; } ROUTE.d = me.d; ROUTE.to = me.to; ROUTE.a = min(1, ROUTE.a + fd * 4); } else ROUTE.a = max(0, ROUTE.a - fd * 3.5); if (!ROUTE.a || !ROUTE.P) return;
  const P = ROUTE.P, n = P.length - 1, i0 = reach(sums(P), ROUTE.d + 70); c.save(); c.globalAlpha = ROUTE.a; c.lineCap = c.lineJoin = 'round';
  if (me.path) { c.setLineDash([4, 30]); c.lineDashOffset = (CALM ? 0 : -t * 60) + ROUTE.d % 34; c.beginPath(); c.moveTo(P[min(n, i0)].x, P[min(n, i0)].y); for (let i = i0 + 3; i < n; i += 3) c.lineTo(P[i].x, P[i].y); c.lineTo(P[n].x, P[n].y); c.strokeStyle = 'rgba(150,100,20,.3)'; c.lineWidth = 17; c.stroke(); c.strokeStyle = '#ffd65a'; c.lineWidth = 12; c.stroke(); c.setLineDash([]); }
  const e = P[n]; if (ROUTE.to && PL(ROUTE.to)) placeRing(PL(ROUTE.to), t, ROUTE.a); if (!ROUTE.to) { const drop = 1 - back(min(1, (t - ROUTE.born) * 2.2)), hop = CALM ? 0 : abs(sin(t * 4)) * 10; c.drawImage(soft('255,211,74', .15, .7), e.x - 44, e.y - 28, 88, 56); c.strokeStyle = '#fff6d8'; c.lineWidth = 5; ell(e.x, e.y, 25 + (CALM ? 0 : sin(t * 6) * 3), 16 + (CALM ? 0 : sin(t * 6) * 2)); c.stroke(); shadow(e.x, e.y, 18 - hop * .5, 8, .3); c.drawImage(nextArrow(), e.x - 30, e.y - 70 - hop - drop * 60, 60, 65); }
  c.restore();
}

/* ---------- treasures on the sand ---------- */
let FIND = [];
/* what the sea brings: name, price at the buyer's, how often */
const SEA = { shell1: ['صَدَفَةٌ', 3, 30], shell2: ['قَوْقَعَةٌ', 4, 24], starfish: ['نَجْمَةُ بَحْرٍ', 5, 18], glass: ['زُجَاجَةٌ مَصْقُولَةٌ', 6, 12], amber: ['كَهْرَمَانٌ', 25, 4], pearl: ['لُؤْلُؤَةٌ', 40, 3], ring: ['خَاتَمٌ ضَائِعٌ', 0, 5] };
function newFinds() { FIND = []; if (!MAP.sea) return; const day = new Date().toDateString(); if (G.sand?.day !== day) G.sand = { day, left: 9 }; for (let i = 0; i < min(5, G.sand.left); i++) { let r = random() * 96, k; for (k in SEA) { r -= SEA[k][2]; if (r <= 0) break; } FIND.push({ k, x: 200 + i * 700 + rnd(-90, 90), y: MAP.sea - 45 - rnd(0, 90), t: rnd(0, 6) }); } }
function drawFinds(t) { for (const f of FIND) { f.born ??= t; const pop = back(min(1, max(0, t - f.born - f.t * .12) * 2.2)); if (pop <= .02) continue; shadow(f.x, f.y + 13, 26 * pop, 8 * pop, .3); const k = (t * .7 + f.t) % 1.6; spr('p_' + f.k, f.x, f.y - 3 - (1 - min(1, pop)) * 40, 0, { h: 34 * pop * clamp(.6 / CAM.z, 1, 1.8), rot: CALM ? 0 : sin(t * 1.3 + f.t) * .06 }); spr('s/art/sandmound', f.x, f.y + 10, 66 * clamp(.6 / CAM.z, 1, 1.8), { a: .9 }); if (k < 1) { c.save(); c.globalAlpha = sin(k * PI); c.fillStyle = '#fff'; c.translate(f.x + 13, f.y - 18); c.rotate(k); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 4 : 17; c.lineTo(cos(a) * r, sin(a) * r); } c.closePath(); c.fill(); c.restore(); } } }

/* ---------- moving around ---------- */
const fing = new Map(); let pan = null, vel = { x: 0, y: 0 };
const W_IN = {
  down(e) { fing.set(e.pointerId, { x: e.clientX, y: e.clientY, at: performance.now() }); vel = { x: 0, y: 0 }; const hit = fing.size === 1 && placeAt(toMap(e)); PRESS = hit ? pid(hit.k) : null; if (fing.size === 1) pan = { x: e.clientX, y: e.clientY, far: 0, slop: e.pointerType === 'touch' ? 18 : 9, at: 0 }; else { CAM.follow = false; CAM.goal = null; const [a, b] = [...fing.values()], rest = fing.size === 2 && performance.now() - a.at > 600 ? { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), ax: a.x, ay: a.y } : null; pan = { two: hypot(a.x - b.x, a.y - b.y), z: CAM.z, far: 99, rest }; } },
  move(e) { if (!fing.has(e.pointerId) || !pan) return; const f = fing.get(e.pointerId), dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (fing.size > 1) { const [a, b] = [...fing.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; zoomAt(mx, my, pan.z * hypot(a.x - b.x, a.y - b.y) / (pan.two || 1)); CAM.x -= dx / 2 / CAM.z; CAM.y -= dy / 2 / CAM.z; } else { pan.far = max(pan.far, hypot(e.clientX - pan.x, e.clientY - pan.y)); pan.at = performance.now(); const gap = clamp((e.timeStamp - (pan.ts || e.timeStamp - 16)) / 1000, .008, .05), fresh = !pan.ts; pan.ts = e.timeStamp; if (pan.far > (pan.slop || 9)) { PRESS = null; CAM.follow = false; CAM.goal = null; CAM.x -= dx / CAM.z; CAM.y -= dy / CAM.z; const k = fresh ? 1 : .5; vel = { x: lerp(vel.x, -dx / CAM.z / gap, k), y: lerp(vel.y, -dy / CAM.z / gap, k) }; } } clampCam(); },
  up(e) { const p = pan; PRESS = null; fing.delete(e.pointerId); if (!fing.size) { if (p && p.at && performance.now() - p.at > 80) vel = { x: 0, y: 0 };   /* held still before lifting: no fling */ if (p && e.type !== 'pointercancel' && p.far <= (p.slop || 9) && !skyTap(e)) tapMap(toMap(e)); pan = null; } else if (fing.size > 1) { const [a, b] = [...fing.values()]; pan = { two: hypot(a.x - b.x, a.y - b.y), z: CAM.z, far: 99 }; }   /* three fingers became two: still a pinch */ else { const r = p?.rest, [a] = fing.values(); pan = { x: a.x, y: a.y, far: 99 }; if (r && r.id === e.pointerId && e.type !== 'pointercancel' && performance.now() - r.at < 450 && hypot(e.clientX - r.x, e.clientY - r.y) < 18 && hypot(a.x - r.ax, a.y - r.ay) < 18 && !skyTap(e)) tapMap(toMap(e)); }   /* a thumb resting on the glass does not swallow the other hand's tap */ }
};
function zoomAt(px, py, z) { const x = (px - V.w / 2) / CAM.z + CAM.x, y = (py - V.h / 2) / CAM.z + CAM.y; CAM.want = null; const q = Z(), over = z > q.hi ? q.hi * (1 + min(.12, (z / q.hi - 1) * .3)) : z < q.lo ? q.lo * (1 - min(.12, (1 - z / q.lo) * .3)) : z; CAM.z = over; CAM.soft = over !== z; CAM.x = x - (px - V.w / 2) / CAM.z; CAM.y = y - (py - V.h / 2) / CAM.z; clampCam(); }
const inLake = p => MAP.sea ? p.y > MAP.sea + 60 : ((p.x - MAP.lake.x) / (MAP.lake.rx * .82)) ** 2 + ((p.y - MAP.lake.y) / (MAP.lake.ry * .8)) ** 2 < 1;
function tapMap(p) {
  const hidden = MAP.id === 'city' && MAP.zones.find(z => p.x >= z.x0 && p.x < z.x1 && p.y > z.y0 && p.y <= z.y1 && !OPEN.has(z.k)), rd = nearStop(p, edgeOpen);
  const best = hidden ? null : placeAt(p);
  if (!hidden && (lifeTap(p) || moreTap(p))) return;
  if (best) { const id = pid(best.k); jig[id] = 1; sfx.pop(); if (!placeOpen(best)) { line(U.gateShut); speak(U.gateShut); return; } return visit(id); }
  if (hypot(p.x - me.x, p.y - me.y + 24) < max(62, 36 / CAM.z)) { me.jump = 1; horn(1.12); CAM.follow = true; CAM.goal = null; CAM.want = max(CAM.z, Z().go); return; }
  if (!hidden && rd && rd.d < MAP.RW * .72) { ripple(rd); mapBurst(rd, '#ffe08a', 'star'); G.at = null; if (me.path) me.stop = nearStop(me, edgeOpen); return driveTo(rd, null, null); }
  if (hidden) { sfx.no(); ripple(p); line(U.cloudy); speak(U.cloudy); return; }   /* told at once, and the car stays near the friends who wait */
  const f = FIND.find(f => hypot(f.x - p.x, f.y - p.y) < max(60, 34 / CAM.z)); if (f) return pickFind(f);
  if (MAP.railY && abs(p.y - MAP.rail(p.x)) < 90 && p.x < trainX + 160 && p.x > trainX - 1000) { horn(.55); for (let i = 0; i < 6; i++) mparts.push({ x: trainX + 60 + rnd(-14, 14), y: MAP.rail(trainX) - 128, vx: rnd(-90, 30), vy: rnd(-300, -180), t: 0, col: '#fff', k: 'dot' }); return; }
  if (inLake(p)) { if (G.rides.includes('boat')) { if (!me.boat) me.boat = MAP.sea ? { x: clamp(p.x, 200, MAP.W - 200), y: MAP.sea + 90, a: .4 } : { x: MAP.lake.x, y: MAP.lake.y, a: .4 }; me.boat.go = p; CAM.follow = true; sfx.splash(); return; } sfx.splash(); mapBurst(p, '#bfe8f4', 'drop'); return; }
  if (treeTap(p)) return; ripple(p); mapBurst(p, '#fff3b0', 'star'); sfx.pop();
}
let RIPPLES = []; const ripple = p => { if (RIPPLES.length < 6) RIPPLES.push({ x: p.x, y: p.y, t: 0 }); };
function drawRipples(dt) { for (const q of RIPPLES) { q.t += dt; const f = q.t / .55; if (f >= 1) continue; const r = 14 + ease(f) * 58; c.lineWidth = 8 * (1 - f) + 1; c.strokeStyle = `rgba(255,255,255,${.9 * (1 - f)})`; ell(q.x, q.y, r, r * .6); c.stroke(); c.drawImage(soft('255,236,150'), q.x - r * .7, q.y - r * .42, r * 1.4, r * .84); } RIPPLES = RIPPLES.filter(q => q.t < .55); }
let mparts = []; const mapBurst = (p, col, k) => { for (let i = 0; i < (CALM ? 3 : 9); i++) mparts.push({ x: p.x, y: p.y, vx: rnd(-160, 160), vy: rnd(-260, -60), t: 0, col, k }); };
/* the drive itself: gather speed, slow for corners, brake before the stop, lean into the turn */
function stepMe(dt) {
  const top = (RIDES[G.ride]?.v || 560) * clamp(me.len / 2600, 1, 1.9), left = me.len - me.d, look = along(me.path, me.d + 60 + me.v * .28), bend = abs(Math.atan2(sin(look.a - me.a), cos(look.a - me.a))), want = min(top * (1 - clamp(bend / 1.5) * .62), sqrtv(left) + 26, roadLimit(dt)), old = me.v; me.v += clamp(want - me.v, -1500 * dt, 620 * dt); me.d += me.v * dt; me.roll += me.v * dt;
  const p = along(me.path, me.d), a0 = me.a; me.x = p.x; me.y = p.y; me.a = turn(me.a, p.a, 1 - Math.exp(-dt * 13)); const w = Math.atan2(sin(me.a - a0), cos(me.a - a0)) / max(dt, .001); me.lean = lerp(me.lean, clamp(w * me.v / 2400, -.42, .42), 1 - Math.exp(-dt * 9)); me.st = lerp(me.st, clamp(w * .32, -.6, .6), 1 - Math.exp(-dt * 10)); me.pit = lerp(me.pit, clamp((me.v - old) / max(dt, .001) / 9000, -.09, .07), 1 - Math.exp(-dt * 7));
  if (me.v > 120 && random() < dt * (CALM ? 5 : 14)) dust.push({ x: me.x - cos(me.a) * 58, y: me.y - sin(me.a) * 40, t: 0 });
  if (me.d >= me.len - 2.5) { me.path = null; me.v = 0; me.jump = .5; mapBurst(me, '#ffe08a', 'star'); play('ding', { v: .3, rate: 1.3 }); if (!pan && (abs(me.x - CAM.x) > V.w / 2 / CAM.z || abs(me.y - CAM.y) > V.h / 2 / CAM.z)) { CAM.follow = true; CAM.goal = null; } const k = me.to, f = me.done; me.to = null; if (k) G.at = k; save(); me.done = null; f && f(); }
}
const sqrtv = d => Math.sqrt(max(0, d) * 2 * 640);
let FDT = 1 / 60; function stepWorld(t, dt) { FDT = dt; if (me.jump) me.jump = max(0, me.jump - dt * 1.8);
  if (me.path) stepMe(dt); else { const k = Math.exp(-dt * 6); me.lean *= k; me.st *= k; me.pit *= k; }
  stepMurmur(); const b = me.boat; if (b?.go) { const g = b.go, d = hypot(g.x - b.x, g.y - b.y); if (d < 14) b.go = null; else { b.a = turn(b.a, Math.atan2(g.y - b.y, g.x - b.x), 1 - Math.exp(-dt * 2.6)); const v = min(230, d * 1.6 + 30) * clamp(cos(b.a - Math.atan2(g.y - b.y, g.x - b.x)) * 1.2, .15, 1); b.x += cos(b.a) * v * dt; b.y += sin(b.a) * v * dt; if (!inLake(b)) { b.x = lerp(b.x, g.x, dt * 2); b.y = lerp(b.y, g.y, dt * 2); } } }
  if (CAM.follow) { const k = 1 - Math.exp(-dt * 4.5), f = b || me, ah = b ? 0 : min(160, me.v * .25); CAM.x = lerp(CAM.x, f.x + cos(me.a) * ah, k); CAM.y = lerp(CAM.y, f.y - 90 / max(.6, CAM.z) + sin(me.a) * ah, k); }
  if (CAM.soft && fing.size < 2) { const q = Z(), to = clamp(CAM.z, q.lo, q.hi); CAM.z = lerp(CAM.z, to, 1 - Math.exp(-dt * 10)); if (abs(CAM.z - to) < .002) { CAM.z = to; CAM.soft = false; } }
  if (CAM.want) { CAM.z = lerp(CAM.z, CAM.want, 1 - Math.exp(-dt * 4)); if (abs(CAM.z - CAM.want) < .003) CAM.want = null; }
  if (CAM.goal) { const k = 1 - Math.exp(-dt * 5); CAM.x = lerp(CAM.x, CAM.goal.x, k); CAM.y = lerp(CAM.y, CAM.goal.y, k); if (hypot(CAM.x - CAM.goal.x, CAM.y - CAM.goal.y) < 4) CAM.goal = null; }
  if (!pan && !CAM.follow) { CAM.x += vel.x * dt; CAM.y += vel.y * dt; const k = Math.exp(-dt * 5); vel.x *= k; vel.y *= k; }
  clampCam(); lookAhead(t); drawWorld(t, dt);
  c.save(); c.translate(V.w / 2, V.h / 2); c.scale(CAM.z, CAM.z); c.translate(-CAM.x, -CAM.y); for (const p of mparts) { p.t += dt; p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = clamp(1.4 - p.t * 2); c.fillStyle = p.col; const z = back(min(1, p.t * 9)) * (1 - clamp((p.t - .35) / .4) * .6) + .01; if (p.k === 'star') star(p.x, p.y, 11 * z, p.t * 4); else ell(p.x, p.y, 5 * z, 9 * z, Math.atan2(-p.vx, p.vy)); c.fill(); if (p.k === 'star') { c.fillStyle = 'rgba(255,255,255,.8)'; star(p.x, p.y, 5 * z, p.t * 4); c.fill(); } } mparts = mparts.filter(p => p.t < .7); c.restore(); lifeSky(t, dt); moreSky(t, dt);
}
/* ground and houses farther along the way are fetched before they come into view */
function viewNames(p, z) {
  const w = V.w / 2 / z, h = V.h / 2 / z, ground = [], houses = [];
  if (z * V.d > .42) for (let r = max(0, floor((p.y - h) / 550)); r <= min(MAP.rows - 1, floor((p.y + h) / 550)); r++) for (let q = max(0, floor((p.x - w) / 600)); q <= min(MAP.cols - 1, floor((p.x + w) / 600)); q++) if (!covered(q * 600, r * 550)) ground.push(`t_${MAP.id}_${r}_${q}`);
  for (const s of Object.values(MAP.place)) if (abs(s.x - p.x) < w + 300 && abs(s.y - p.y) < h + 400) { const id = pid(s.k), n = bpic(id); houses.push(n); if (bcol(id)) houses.push(n + '_t'); if (G.sky !== 'day' && !s.gate) houses.push(n + '_l'); if (BYPLACE[id]) houses.push(BYPLACE[id].who); }
  return { ground, houses };
}
function fetchView(p, z) { const n = viewNames(p, z); n.ground.forEach(tile); n.houses.forEach(im); return n; }
/* the vehicles in every direction, so none is first shown as a plain drawn shape */
const warmCars = () => { for (const k of new Set([G.ride, ...TRAFFIC.map(q => q.k)])) rideNames(k).forEach(im); };
/* a new land is uncovered when its pictures are there, so nothing pops in (it never waits long) */
function viewReady() { const n = fetchView(CAM, CAM.z); warmCars(); return Promise.race([ready(['t_' + MAP.id, ...n.ground, ...n.houses]), new Promise(r => setTimeout(r, 1800))]); }
/* while the child is still at home, the street outside is fetched, so the map opens sharp */
addEventListener('load', () => setTimeout(function warm() { if (mode === 'map') return; if (mode === 'start') return void setTimeout(warm, 1000); const z = Z().go; fetchView({ x: me.x, y: me.y - 90 }, z); warmCars(); }, 1500));
let aheadT = 0; function lookAhead(t) {
  if (t - aheadT < .3 && t >= aheadT) return; aheadT = t; const L = []; if (me.path) for (const d of [700, 1300]) L.push(along(me.path, min(me.len, me.d + d))); else if (hypot(vel.x, vel.y) > 200) L.push({ x: CAM.x + vel.x * .5, y: CAM.y + vel.y * .5 });
  for (const p of L) fetchView(p, CAM.z);
  if (CAM.goal) fetchView(CAM.goal, CAM.want || CAM.z);   /* a glide to a new neighbourhood */
}

/* change to another land */
function enterLand(id, at) { MAP = LANDS[id]; G.land = id; G.at = at; me.boat = null; me.path = null; reckon(); putMe(at); newTraffic(); newFinds(); trainX = -900; CAM.x = me.x; CAM.y = me.y - 90; CAM.z = CALM ? Z().go : Z().go * .8; CAM.want = CALM ? null : Z().go; CAM.goal = null; if (Me.st) stamp(id); save(); }

/* where to look when the whole map is asked for: over the streets that are open, not over the clouds */
const middle = () => { const L = MAP.id === 'city' ? MAP.zones.filter(z => OPEN.has(z.k)) : [], av = f => L.reduce((t, z) => t + f(z), 0) / L.length; return L.length ? { x: av(z => (z.x0 + z.x1) / 2), y: av(z => (z.y0 + z.y1) / 2) } : { x: MAP.W / 2, y: MAP.H / 2 }; };
