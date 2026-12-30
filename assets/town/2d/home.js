/* The child's own home: five spaces to decorate. Everything can be dragged; a tap wakes a thing up and shows its tools. */
const CAT = Object.fromEntries(SANDBOX_CATALOG.map(q => [q.id, q]));
const COLORS = ['#d3553c', '#f2863a', '#f2c23e', '#7cb857', '#2c8780', '#5b9fd0', '#4a62b0', '#8a6db5', '#e58aa5', '#fff3d6', '#b9793f', '#6a7074'];
const TABS = [['style', 'الْجُدْرَانُ وَالْأَرْضُ', 'i-paint'], ['furn', 'الْأَثَاثُ', 'f_sofa'], ['light', 'الْأَضْوَاءُ', 'f_lamp'], ['rug', 'السَّجَّادُ', 'f_rugp'], ['wall', 'زِينَةُ الْحَائِطِ', 'f_pic1'], ['plant', 'النَّبَاتَاتُ', 'f_mons'], ['toy', 'الْأَلْعَابُ', 'f_blocks'], ['friend', 'الْأَصْدِقَاءُ', 's/ok_1_1'], ['pet', 'الْحَيَوَانَاتُ', 's/ok_4_3'], ['out', 'أَلْعَابُ الْحَدِيقَةِ', 'f_swing']];
const TABCOL = { f_sofa: '#2c8780', f_lamp: '#f2c23e', f_rugp: '#d3553c', f_mons: '#d3553c', f_swing: '#5b9fd0', f_bed: '#5b9fd0', f_brolly: '#d3553c' };
const FIRST = { boy: ['carbed', 'football', 'truck', 'dino'], girl: ['canopy', 'vanity', 'rabbit', 'teaset', 'flamp'] };
const owned = q => q.price === 0 || G.own.includes(q.id);
let uid = 1; const I = (k, x, y, o = {}) => ({ u: 'a' + uid++ + (random() * 1e4 | 0), k, x, y, s: 1, f: 0, ...o });
/* the rooms on the first day: what most boys or most girls like; everything can be changed */
function starter(id) {
  const b = G.gender === 'boy', kid = 'me', C = b ? ['#5b9fd0', '#2c8780', '#d3553c', '#f2c23e', '#f2863a'] : ['#e58aa5', '#8a6db5', '#f2863a', '#f2c23e', '#7cb857'], bed = I(b ? 'carbed' : 'canopy', -320, b ? 590 : 600, { c: C[0] }), t = I('table', 250, 610), so = I('sofa', -120, 545, { c: C[1] });
  return { bedroom: b ? { wall: 'sky', floor: 'oak', items: [I('win', 40, 175, { c: C[3] }), I('poster', -330, 165), bed, I('rugr', 90, 640, { c: C[4] }), I('lamp', -60, 480, { c: C[3], l: 1 }), I(kid, 80, 650), I('football', 230, 700), I('rocket', 500, 520, { c: C[2] }), I('truck', 380, 650, { c: C[1] })] } : { wall: 'lilac', floor: 'oak', items: [I('win', 60, 175, { c: C[0] }), I('pic1', 330, 165), bed, I('rugr', 100, 640, { c: C[0] }), I('flamp', -60, 500, { c: C[0], l: 1 }), I(kid, 90, 650), I('rabbit', 250, 690), I('kitten', 380, 700), I('vanity', 480, 520, { c: C[0] })] },
    majlis: { wall: 'arab', floor: 'dark', items: [I('win', -350, 175, { c: C[2] }), I('pic1', 60, 165), I('rugr', -20, 640, { c: C[2] }), so, I('cushion', -330, 660, { c: C[3] }), t, I('lantern', 0, 0, { on: t.u, dx: 0, l: 1 }), I('lamp', 470, 500, { c: C[3], l: 1 })] },
    play: { wall: b ? 'sky' : 'lilac', floor: 'pale', items: [I('win', 0, 175, { c: C[4] }), I('rugr', 0, 610, { c: C[0] }), I('blocks', -110, 600), b ? I('dino', -330, 560, { c: C[4] }) : I('teaset', -320, 590, { c: C[0] }), I(kid, 90, 640), I('book', 240, 690), I('cushion', 330, 560, { c: C[1] })] },
    garden: { wall: 'picket', floor: 'bloom', items: [I('mons', -470, 480, { c: C[4] }), I('sprout', -200, 560), I('sprout', -100, 590), I(kid, 60, 640), b ? I('football', 230, 690) : I('kitten', 230, 690)] },
    roof: { wall: 'white', floor: 'terra', items: [I('rugr', 0, 640, { c: C[1] }), I('cushion', -170, 610, { c: C[2] }), I('cushion', 170, 610, { c: C[3] }), I('lantern', 0, 640, { l: 1 }), I('mons', 460, 520, { c: C[0] })] } }[id];
}
const H = { id: 'bedroom', x: 0, sel: null, held: null, t: 0, tab: 'furn', open: true, undo: [], act: {}, pan: null, tray: 190 };
const room = () => G.rooms[H.id] ||= starter(H.id);
const HS = 620, hs = () => (V.h - (H.open ? H.tray : 0)) / 760, half = () => V.w / 2 / hs(), toRoom = e => ({ x: (e.clientX - V.w / 2) / hs() + H.x, y: e.clientY / hs() });
const clampH = () => { const m = max(0, HS - half()); H.x = clamp(H.x, -m, m); };
const byU = u => room().items.find(q => q.u === u);
/* What a person does with a thing. Seats and beds: [how, height of the seat as a share of the thing]. */
const USE = { tramp: ['jump', .72] };   /* sitting and sleeping wait for drawings of those poses */
const moodOf = k => k.cat === 'pet' ? '❤️' : k.act === 'ball' ? '⚽' : k.cat === 'plant' || k.id === 'wash' ? '💧' : ['teaset', 'cake', 'tray', 'basket', 'table', 'cloth', 'picnic'].includes(k.id) ? '🍵' : ['book', 'books', 'desk', 'easel', 'globe', 'scope', 'prayer'].includes(k.id) ? '✨' : k.cat === 'toy' ? '😄' : null;
const MOOD = {};
/* the bubble over someone's head: the painted picture for each feeling */
const MOODPIC = { '❤️': 'm_heart', '⚽': 'm_ball', '💧': 'm_drop', '🍵': 'm_tea', '✨': 'm_sparkle', '😄': 'm_smile', '💤': 'm_sleep', '🎉': 'm_party' };
/* characters with painted poses (assets/drawings/pose_<name>_<pose>.webp): the number is their standing height on the sheet, in pixels */
const POSES = { omar: 500, me: 520 };   /* the child's own character: see mePose in core.js; in bed it is the head on the pillow */
const poseFor = k => ['sofa', 'chair', 'bean', 'stool', 'cushion', 'deskchair', 'swing'].includes(k.id) ? 'sit' : ['bed', 'bunk'].includes(k.id) ? 'sleep' : ['teaset', 'cake', 'tray', 'basket', 'table', 'cloth', 'picnic'].includes(k.id) ? 'tea' : ['book', 'books', 'desk'].includes(k.id) ? 'read' : k.cat === 'pet' && k.act !== 'fish' ? 'pet' : k.act === 'ball' ? 'kick' : k.cat === 'plant' || k.id === 'wash' ? 'water' : k.cat === 'toy' ? 'play' : k.id === 'prayer' ? 'pray' : null;
const SEATED = { sit: .74, sleep: .82 };   /* how far down the pose picture the part that rests on the seat is */
const SEAT_AT = { cushion: .5, deskchair: .55, swing: .68 };   /* seat height, from the top of things that hold nothing on top */
function poseWith(q, near, rank) {
  const fy = SPACES[H.id].fy, busy = t => room().items.some(o => o !== q && o.at === t.u && o.pose);
  const o = near.map(o => ({ ...o, p: poseFor(CAT[o.t.k]) })).filter(o => o.p && (q.k !== 'me' || o.p === 'sleep' || mePoses()) && (o.p !== 'pray' || q.k === 'me' && Me.st && ME_MOVES[Me.st.g]) && !(SEATED[o.p] && busy(o.t))).sort((a, b) => !!SEATED[b.p] - !!SEATED[a.p] || rank(a) - rank(b))[0];
  if (!o) return false;
  if (q.k === 'me') { im('mesleep'); if (mePoses()) for (const n in MEBODY[Me.st.g]) im('mepose_' + n); } else for (const n of Object.keys(SEATED).concat('tea', 'read', 'pet', 'kick', 'water', 'play')) im(`s/pose_${q.k}_${n}`);
  const t = o.t; q.pose = o.p; q.at = t.u; q.use = 0; delete q.walk; delete q.clip;
  if (q.k === 'me') meWarm(...{ tea: ['drink', 'date', 'soup', 'biscuits'], read: ['page', 'write'], kick: ['kick'], pray: ['dua'], water: ['wash'], play: ['blocks'], sit: ['swing'] }[o.p] || []);
  if (SEATED[o.p]) { q.on = t.u; q.dx = 0; q.y = t.y; q.f = 0; }
  else { const right = q.x >= o.b.x; q.on = null; q.x = clamp(o.b.x + (right ? 1 : -1) * (o.b.w / 2 + 34), -HS + 40, HS - 40); q.y = clamp(t.y + 8, fy + 14, 752); q.f = o.p === 'kick' || o.p === 'water' ? +right : +!right; if (o.p === 'pray') { q.x = o.b.x; q.y = t.y; q.f = 0; } }
  H.act[t.u] = H.t; MOOD[q.u] = { e: o.p === 'sleep' ? '💤' : moodOf(CAT[t.k]) || '🎉', t: H.t }; sfx.tick(4);
  if (o.p === 'water') burst(o.b.x, o.b.y - o.b.h * .6, 14, { k: 'drop', col: '#bfe8f4', s: 10 });
  return true;
}
/* asleep in bed: the child's own head on the pillow, the rest under a blanket */
function drawAbed(b) {
  const z = b.z, x0 = b.x + 24 * z, breath = CALM ? 0 : sin(H.t * 1.6) * 3 * z;
  spr('mesleep', b.x, b.y, 0, { h: 118 * z, ay: .5, rot: -1.05 });
  c.save(); c.beginPath(); c.moveTo(x0, b.seat + 14 * z); c.quadraticCurveTo(x0 - 6 * z, b.seat - 34 * z, x0 + 30 * z, b.seat - 36 * z - breath); c.quadraticCurveTo((x0 + b.to) / 2, b.seat - 50 * z - breath, b.to - 14 * z, b.seat - 22 * z); c.quadraticCurveTo(b.to + 6 * z, b.seat - 8 * z, b.to, b.seat + 14 * z); c.quadraticCurveTo((x0 + b.to) / 2, b.seat + 24 * z, x0, b.seat + 14 * z); c.closePath();
  c.fillStyle = b.col || '#7fb2d9'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#4a2b1a'; c.stroke();
  c.beginPath(); c.moveTo(x0 + 16 * z, b.seat - 30 * z); c.quadraticCurveTo(x0 + 6 * z, b.seat - 6 * z, x0 + 14 * z, b.seat + 12 * z); c.lineWidth = 9 * z; c.lineCap = 'round'; c.strokeStyle = '#fff6e2'; c.stroke(); c.restore();
  if (!CALM) { const f = H.t % 3 / 3; spr('s/art/m_sleep', b.x + 44 * z + f * 30, b.y - 70 * z - f * 50, 0, { h: 24 + f * 24, a: sin(f * PI) }); }
}
function poseGeo(q) {
  const t = byU(q.at), abed = q.k === 'me' && q.pose === 'sleep', name = abed ? 'mesleep' : q.k === 'me' ? (q.pose === 'pray' ? 'mepose_mv_7_4' : `mepose_${q.pose}`) : `s/pose_${q.k}_${q.pose}`; if (!t || q.k === 'me' && !abed && !mePoses()) { if (q.on === q.at) q.on = null; delete q.pose; return null; }
  const i = im(name), k = CAT[q.k], fy = SPACES[H.id].fy; if (!i.width) return null;
  const seated = q.pose in SEATED; if (seated ? q.on !== t.u : abs(t.x - q.x) > 420 || abs(t.y - q.y) > 240) { if (!seated) delete q.pose; return null; }   /* the thing was taken away */
  const tg = seated ? geo(t) : null, z = lerp(.84, 1.14, clamp(((seated ? t.y : q.y) - fy) / (750 - fy))) * q.s, h = k.h * z * i.height / (q.k === 'me' && !seated ? 432 : POSES[q.k]), w = h * i.width / i.height;
  if (abed) { const at = CAT[t.k].top ?? .55, seat = tg.y - tg.h * tg.base + tg.h * at; return { x: tg.x - tg.w * .06, y: seat + 16 * z, h: 100 * z, w: tg.w * .7, z, base: 1, img: name, abed: { x: tg.x - tg.w * .2, y: seat - 26 * z, to: tg.x + tg.w * .36, seat, z, col: t.c } }; }
  if (!seated) return { x: q.x, y: q.y, h, w, z, base: 1, img: name };
  const at = CAT[t.k].top ?? SEAT_AT[t.k] ?? .55, seat = tg.y - tg.h * tg.base + tg.h * at;
  return { x: tg.x, y: seat + h * (1 - SEATED[q.pose]) * (i.bodyH || i.height) / i.height, h, w, z, base: 1, img: name };
}
/* a person let go by a thing, or tapped beside it, uses it: sits, sleeps, jumps, or plays with it */
function interact(q) {
  if (CAT[q.k].cat !== 'friend') return;
  delete q.pose;
  const g = geo(q), cx = g.x, cy = g.y - g.h * (g.base - .5);
  const near = room().items.filter(t => t !== q && CAT[t.k].cat !== 'friend').map(t => { const b = geo(t), bx = b.x, by = b.y - b.h * (b.base - .5); return { t, b, dx: abs(cx - bx) - (b.w + g.w) / 2, dy: abs(cy - by) - (b.h + g.h) / 2 }; }).filter(o => o.dx < 10 && o.dy < 10);
  const rank = o => abs(cx - o.b.x) + abs(g.y - o.b.y) * 1.5;
  if (POSES[q.k] && poseWith(q, near, rank)) return;
  const seat = near.filter(o => USE[o.t.k]).sort((a, b) => rank(a) - rank(b))[0];
  if (seat) {
    const taken = room().items.some(o => o !== q && o.on === seat.t.u && o.use);
    if (!taken) { q.on = seat.t.u; q.use = 1; if (q.k === 'me') meWarm('jump'); q.dx = 0; q.y = seat.t.y; H.act[seat.t.u] = H.t; MOOD[q.u] = { e: '🎉', t: H.t }; sfx.tick(3); return; }
  }
  const thing = near.filter(o => moodOf(CAT[o.t.k])).sort((a, b) => rank(a) - rank(b))[0]; if (!thing) return;
  H.act[thing.t.u] = H.act[q.u] = H.t; MOOD[q.u] = { e: moodOf(CAT[thing.t.k]), t: H.t }; sfx.tick(4);
  if (moodOf(CAT[thing.t.k]) === '💧') burst(thing.b.x, thing.b.y - thing.b.h * .6, 14, { k: 'drop', col: '#bfe8f4', s: 10 });
}
/* where a thing is drawn: size grows a little towards the front of the room */
function geo(q) {
  if (q.pose && q !== H.held) { const g = poseGeo(q); if (g) return g; }
  const k = CAT[q.k], fy = SPACES[H.id].fy, r = 1 / ratio(k.img);
  if (q.on && q !== H.held) { const p = byU(q.on); if (p) { const g = geo(p), pk = CAT[p.k], z = g.z / p.s, h = k.h * q.s * z, u = q.use && USE[p.k];
    if (u) return { x: g.x + q.dx * g.w, y: g.y - g.h * u[1] - abs(sin(H.t * 5)) * 90, h, w: h * r, z: z * q.s, base: 1 };
    if (q.use) { q.use = 0; q.on = null; q.y = p.y + 20; return geo(q); }
    return { x: g.x + q.dx * g.w, y: g.y - g.h * (1 - pk.top), h, w: h * r, z: z * q.s, base: 1 }; } q.on = null; }
  const z = (k.at === 'wall' ? 1 : lerp(.84, 1.14, clamp((q.y - fy) / (750 - fy)))) * q.s, h = k.h * z; return { x: q.x, y: q.y, h, w: h * r, z, base: k.at === 'floor' || k.at === 'small' ? 1 : .5 };
}
function drawOrder() { const L = room().items, out = [], lay = q => ({ rug: 0, wall: 1 })[CAT[q.k].at] ?? 2, kids = u => L.filter(q => q.on === u && q !== H.held); const put = q => { out.push(q); kids(q.u).forEach(put); }; L.filter(q => (!q.on || !byU(q.on)) && q !== H.held).map((q, i) => [q, i]).sort((a, b) => lay(a[0]) - lay(b[0]) || (lay(a[0]) === 1 ? a[1] - b[1] : a[0].y - b[0].y)).forEach(([q]) => put(q)); if (H.held) put(H.held); return out; }
const lit = q => CAT[q.k].lamp && q.l;
function drawThing(q, night) {
  const k = CAT[q.k], g = geo(q), a = H.act[q.u], e = a ? H.t - a : 9, wob = e < 1 ? sin(e * 16) * (1 - e) : 0; let dy = 0, rot = 0, dx = 0;
  if (k.cat === 'friend' && q.k !== 'me' && e < 1.2 && !g.img) dy = -abs(sin(e * 8)) * 34 * (1 - e / 1.2); else if (k.act === 'pet' && e < 1.2) dy = -abs(sin(e * 9)) * 24; else if (k.act === 'ball' && e < 1.6) dy = -abs(sin(e * 6)) * 110 * (1 - e / 1.6); else if (k.act === 'rock' && e < 3) rot = sin(e * 7) * .14 * (1 - e / 3); else if (k.act === 'train' && e < 3) dx = sin(e / 3 * TAU) * 130; else if (k.act === 'float') dy = sin(H.t * 1.5) * 6 - (e < 2 ? sin(e / 2 * PI) * 120 : 0); else rot = wob * .07;
  if (!CALM && q !== H.held && e >= 3) { const t = H.t * 2 + g.x * .02; if (q.k === 'butterfly') { dx = sin(t * .7) * 16; dy = sin(t * 2.3) * 9; } else if (k.cat === 'plant' && g.base === 1) rot = sin(t * .7) * .012; else if (k.cat === 'pet' && k.act !== 'fish' || k.cat === 'friend' && q.k !== 'me') dy = -abs(sin(t * .8)) * 2.5; } const held = q === H.held, y = g.y - (held ? 10 : 0) + dy; if (g.base === 1 && !q.on && k.img[0] === 's') shadow(g.x + dx, g.y, g.w * .42, max(7, g.h * .05), .3);
  if (k.sky) { const [a, b, w, h] = k.sky, x0 = g.x - g.w / 2 + g.w * a, y0 = y - g.h / 2 + g.h * b; c.save(); if (k.id === 'arch') { c.beginPath(); c.moveTo(x0, y0 + g.h * h); c.lineTo(x0, y0 + g.h * .3); c.quadraticCurveTo(x0 + 4, y0, x0 + g.w * w / 2, y0 - g.h * .02); c.quadraticCurveTo(x0 + g.w * w - 4, y0, x0 + g.w * w, y0 + g.h * .3); c.lineTo(x0 + g.w * w, y0 + g.h * h); c.closePath(); } else { c.beginPath(); c.rect(x0, y0, g.w * w, g.h * h); } c.clip(); const G2 = c.createLinearGradient(0, y0, 0, y0 + g.h * h); (night ? ['#1b2552', '#5a5696'] : ['#8fd0ea', '#e4f4ee']).forEach((q, i) => G2.addColorStop(i, q)); c.fillStyle = G2; c.fillRect(x0, y0 - 9, g.w * w, g.h * h + 12); if (night) { c.fillStyle = '#fff1bf'; for (const [a, b, r] of [[.25, .3, 4], [.7, .2, 3], [.8, .5, 3.4], [.4, .6, 2.6]]) { star(x0 + g.w * w * a, y0 + g.h * h * b, r * 1.6); c.fill(); } ell(x0 + g.w * w * .56, y0 + g.h * h * .3, 12, 12); c.fill(); } else { c.fillStyle = 'rgba(255,255,255,.9)'; const d = (H.t * 6) % (g.w * w + 90) - 45; for (const [a, r] of [[-16, 11], [0, 16], [17, 11]]) { ell(x0 + d + a, y0 + g.h * h * .32, r, r * .8); c.fill(); } c.fillStyle = '#8cc47e'; ell(x0 + g.w * w * .4, y0 + g.h * h * 1.12, g.w * w * .8, g.h * h * .34); c.fill(); } c.restore(); }
  if (q === H.sel) { c.save(); c.globalAlpha = .5; glow(g.x, y + g.h * (.5 - g.base), max(g.w, g.h) * .72, '255,224,110', .95); c.restore(); }
  if (k.art) drawFrame({ ...g, y }, q.c || '#b9793f');
  if (g.abed) drawAbed(g.abed); else if (q.k !== 'me' || !drawMine(q, g, y)) spr(g.img || k.img, g.x + dx, y, 0, { h: g.h, ay: g.base, c: k.col && !k.art ? q.c || COLORS[0] : null, flip: q.f, rot, sx: 1 + wob * .03, sy: 1 - wob * .03 });
  const m = MOOD[q.u]; if (m && !H.cheese && H.t - m.t < 3) spr('s/art/' + MOODPIC[m.e], g.x, y - g.h * g.base - 8 - sin(H.t * 3) * 5, 0, { h: max(1, 60 * back(min(1, (H.t - m.t) * 4))), ay: 1 });
}
function landHint(q) { if (CAT[q.k].at === 'wall') return; const o = { ...q }; settle(o); const g = geo(q), y = o.on ? geo(o).y : o.y; c.save(); ell(o.x, y, max(34, g.w * .42), max(12, g.w * .1)); c.fillStyle = 'rgba(255,226,120,.45)'; c.fill(); c.strokeStyle = 'rgba(255,250,230,.95)'; c.lineWidth = 4; c.stroke(); c.restore(); }
function drawRoom(night, clean) {
  /* the still picture lies on whole device pixels, so its lines stay sharp */
  const k = clean ? 1.6 : hs() * V.d, L = -Math.ceil((max(HS, half()) + 2) * k) / k, R = -L, B = clean ? 760 : Math.ceil((V.h / hs() + 2) * k) / k, r = room(); cached('home' + (clean ? 'p' : ''), [H.id, r.wall, r.floor, night, R | 0, B | 0, k.toFixed(3)].join(), L, R, 0, B, k, () => paintSpace(H.id, r, night, L, R, 0, B));
  const L2 = drawOrder();
  /* a ring on the floor where the child is going */
  for (const m of L2) if (m.walk && !clean) { c.save(); ell(m.walk.x, m.walk.y, 34, 11); c.strokeStyle = 'rgba(255,250,230,.9)'; c.lineWidth = 5; c.stroke(); c.restore(); }
  L2.forEach(q => { if (q === H.held && !clean) landHint(q); drawThing(q, night); });
  if (night) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = SPACES[H.id].out ? '#6673b8' : '#8a83bd'; c.fillRect(L, 0, R - L, B); c.restore(); }
  c.save(); c.globalCompositeOperation = 'lighter'; for (const q of L2) if (lit(q)) { const l = CAT[q.k].lamp, g = geo(q), x = g.x + (l[0] - .5) * g.w, y = g.y - g.base * g.h + l[1] * g.h, s = l[2] * q.s * (1 + sin(H.t * 3 + g.x) * .015); if (q.k === 'string') { for (const a of [-.36, -.12, .12, .36]) glow(g.x + a * g.w, y, 90, '255,200,110', night ? .4 : .16); } else { glow(x, y, s, '255,190,90', night ? .55 : .2); glow(x, y, s * .4, '255,235,170', night ? .55 : .25); } } c.restore();
}
function stepHome(dt) {
  H.t += dt; if (H.glide && !H.p) { H.x += H.glide; H.glide *= Math.pow(.9, dt * 60); if (abs(H.glide) < .5) H.glide = 0; }
  homeIdle(); clampH(); c.setTransform(V.d * hs(), 0, 0, V.d * hs(), Math.round(V.d * (V.w / 2 - H.x * hs())), 0); drawRoom(G.sky === 'night'); if (!CALM && SPACES[H.id].out && G.sky === 'night') { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) glow((i * 137) % 1200 - 600 + sin(H.t * .5 + i) * 50, 200 + (i * 91) % 360 + cos(H.t * .7 + i * 2) * 36, 12, '210,255,120', .7 * max(0, sin(H.t * 1.7 + i * 1.9))); c.restore(); } homeLife(dt); stepMurmur(); stepParts(dt); drawParts();
  if (H.held && H.p) { const e = 60, k = H.p.cx < e ? -1 : H.p.cx > V.w - e ? 1 : 0; if (k) { const b = H.x; H.x += k * 420 * dt; clampH(); H.held.x += H.x - b; } }
  for (const q of room().items) if (CAT[q.k].act === 'water' && random() < dt * 5) { const g = geo(q); add({ k: 'drop', x: g.x + rnd(-.3, .3) * g.w, y: g.y - g.h * .8, vx: rnd(-40, 40), vy: -60, g: 500, life: .7, s: 6, col: '#cfeff8' }); }
}
/* what the child does by itself: now and then it points at what waits, and left alone for a while it strolls */
function homeIdle() {
  if (H.open) return;
  if (H.t > (H.hintAt || 8)) { H.hintAt = H.t + 20; const w = room().items.find(o => hungry(o) || (!SPACES[H.id].out || LF().outs) && thirsty(o)); if (w) meCheer('point', w.x); }
  if (CALM || !Me.st || H.sel || H.held || H.p || H.t - (H.poke || 0) <= 25) return;
  H.poke = H.t; const q = room().items.find(o => o.k === 'me' && !o.pose && !o.on && !o.walk); if (!q) return;
  const x = clamp(q.x + pick([-1, 1]) * rnd(90, 160), max(-HS + 60, H.x - half() + 90), min(HS - 60, H.x + half() - 90));
  q.walk = { x, y: q.y, at: H.t, from: [q.x, q.y], for: abs(x - q.x) / 90 + .1, f: +(x < q.x), stroll: 1 }; meWarm('walk');
}
/* ---------- fingers ---------- */
const undoState = () => { const b = $('#bUndo'); if (b) b.style.opacity = H.undo.length ? '' : '.45'; }; const snap = () => { H.undo.push(JSON.stringify(G.rooms[H.id], lean)); if (H.undo.length > 40) H.undo.shift(); undoState(); };
function hitThing(p) { const L = drawOrder(); for (let i = L.length; i--;) { const q = L[i], g = geo(q), m = max(0, (64 - min(g.w, g.h)) / 2), y0 = g.y - g.h * g.base; if (abs(p.x - g.x) < g.w * .44 + m && p.y > y0 + g.h * .04 - m && p.y < y0 + g.h * .97 + m) return q; } return null; }
const H_IN = {
  down(e) { if (H.p) return; H.poke = H.t; H.glide = 0; const p = toRoom(e); if (homeTap(p)) return; const q = hitThing(p); H.p = { x: p.x, y: p.y, cx: e.clientX, cy: e.clientY, sx: e.clientX, sy: e.clientY, far: 0, q, hx: H.x, id: e.pointerId }; if (q) { const g = geo(q); H.p.gx = g.x - p.x; H.p.gy = g.y - p.y; } },
  move(e) { const p = H.p; if (!p || e.pointerId !== p.id) return; p.cx = e.clientX; p.cy = e.clientY; p.far = max(p.far, hypot(e.clientX - p.sx, e.clientY - p.sy)); if (p.far < 14) return; const w = toRoom(e); if (p.q) { if (!H.held) { if (!p.fresh) snap(); H.held = p.q; p.q.on = null; p.q.use = 0; delete p.q.pose; delete p.q.walk; delete p.q.clip; if (p.q.k === 'me') meWarm('excited'); const L = room().items; L.push(L.splice(L.indexOf(p.q), 1)[0]); sfx.pop(); select(null); } H.held.x = w.x + p.gx; H.held.y = w.y + p.gy; const over = H.open && e.clientY > V.h - H.tray + 10; document.body.classList.toggle('drop', over); } else { const was = H.x; H.x = p.hx - (e.clientX - p.sx) / hs(); clampH(); p.v = H.x - was; p.at = performance.now(); } },
  up(e) { const p = H.p; if (!p || (e.pointerId != null && e.pointerId !== p.id)) return; H.p = null; document.body.classList.remove('drop'); const q = H.held; H.held = null; if (e.type === 'pointercancel') { if (q) { settle(q); save(); } return; }   /* the tablet took the finger away: nothing was meant */
    if (q) { if (H.open && p.cy > V.h - H.tray + 10) { if (p.fresh) { q.x = H.x; q.y = 660; settle(q); select(q); save(); return; }   /* just taken out: it is put down, not thrown away */ removeThing(q, !p.fresh); return; } settle(q); sfx.tumble(); if (p.fresh) meNotice(q); if (!q.on && CAT[q.k].at === 'floor') burst(q.x, q.y, 8, { k: 'dot', col: '#fff6e2', s: 10, v: 190, up: 30 }); interact(q); select(q); save(); } else if (p.far < 14) { if (p.q) { if (!wakeLife(p.q)) { wake(p.q); const rug = !H.open && CAT[p.q.k].at === 'rug';   /* a rug is floor too: the child walks onto it */ if (!p.q.use && !p.q.pose) interact(p.q); select(rug ? null : p.q); if (rug) meWalk(e); save(); } } else { if (!H.sel) burst(p.x, p.y, 5, { col: '#fff3b0', s: 9, v: 160, g: 300 }); select(null); meWalk(e); } } else if (p.v && performance.now() - p.at < 80) H.glide = p.v; }
};
/* let go: wall things stay on the wall, the rest stands on the floor or on a table */
function settle(q) {
  const k = CAT[q.k], fy = SPACES[H.id].fy, z = k.h * q.s; q.x = clamp(q.x, -HS + 20, HS - 20); q.on = null; q.use = 0; delete q.pose;
  if (k.at === 'wall') { const m = room().items.find(p => p !== q && p.u !== q.u && CAT[p.k].at === 'wall' && abs(p.y - q.y) < 18); if (m) q.y = m.y; q.y = clamp(q.y, z / 2 + 6, SPACES[H.id].out ? 640 : fy - 36 - z * .3); return; }
  if (k.at === 'rug') { q.y = clamp(q.y, fy + z * .42, 740 - z * .3); return; }
  if (k.at === 'small' || k.cat === 'friend') { let best = null, bd = 1e9; for (const p of room().items) { const pk = CAT[p.k]; if (p === q || !pk.top || p.on) continue; const g = geo(p), sy = g.y - g.h * (1 - pk.top), d = abs(q.y - sy); if (abs(q.x - g.x) < g.w * pk.sw / 2 + 20 && d < 80 && d < bd && q.y < g.y - g.h * .12) { bd = d; best = [p, clamp((q.x - g.x) / g.w, -pk.sw / 2, pk.sw / 2)]; } } if (best) { q.on = best[0].u; q.dx = best[1]; q.y = best[0].y; return; } }
  q.y = clamp(q.y, fy + 14, 752);
}
function wake(q) {
  const k = CAT[q.k], g = geo(q), cy = g.y - g.h * (g.base - .4); H.act[q.u] = H.t;
  if (q.k === 'me' && Me.st && !g.abed) { sfx.pop(); burst(g.x, cy, 8, { col: ['#f6c02f', '#e58aa5'], s: 13 }); meTap(q); hintLine(k.name); return; }
  if (k.lamp) { q.l = !q.l; if (q.l) { sfx.ding(); burst(g.x, cy, 7, { col: '#ffe9a8', s: 10, v: 200 }); } else sfx.tick(0); save(); } else if (k.cat === 'friend') { sfx.pop(); burst(g.x, cy, 8, { col: ['#f6c02f', '#e58aa5'], s: 13 }); } else if (k.act === 'pet') { sfx.tick(4); for (let i = 0; i < 5; i++) add({ k: 'heart', x: g.x + rnd(-40, 40), y: cy, vy: rnd(-140, -70), life: rnd(1, 1.6), s: rnd(12, 20), col: '#e2566a' }); } else if (k.act === 'fish') { play('water', { v: .3 }); for (let i = 0; i < 12; i++) add({ k: 'bub', x: g.x + rnd(-60, 60), y: g.y - g.h * .3, vy: rnd(-130, -60), life: rnd(.7, 1.3), s: rnd(4, 10) }); } else if (k.act === 'water') { sfx.splash(); burst(g.x, cy, 16, { k: 'drop', col: '#bfe8f4', s: 11 }); } else if (k.act === 'gift') { sfx.win(); confetti(); } else if (k.act === 'train') sfx.whoosh(); else if (k.sky || (k.at === 'wall' && k.cat !== 'plant')) { sfx.tick(6); burst(g.x, cy, 10, { col: ['#fff6c8', '#bfe8f4'], s: 12, v: 220, g: 200 }); } else if (k.cat === 'plant') { play('whoosh', { v: .3, rate: 1.5 }); burst(g.x, g.y - g.h * g.base + g.h * .3, 10, { k: 'dot', col: ['#7cb857', '#a4d06c'], s: 8, v: 180, g: 500 }); } else if (['cushion', 'bean', 'bed', 'bunk', 'canopy', 'carbed', 'sofa'].includes(k.id)) { sfx.tumble(); burst(g.x, cy, 12, { k: 'dot', col: '#fffaf0', s: 9, v: 260, g: 250 }); } else if (k.cat === 'toy') { sfx.tumble(); burst(g.x, cy, 9, { col: ['#f6c02f', '#d3553c', '#5b9fd0'], s: 12 }); } else sfx.pop();
  meCheer(k.lamp ? 'point' : k.act === 'pet' ? 'excited' : 'clap', g.x);
  if (recorded(k.name)) speak(k.name); hintLine(k.name);
}
/* People and the child's own pictures stand once in a room. Every other thing is paid for copy by copy:
   what is owned can be moved between rooms, and one more of it costs coins again. */
const once = k => k.cat === 'friend' || !!k.art;
const placed = id => Object.values(G.rooms).reduce((n, r) => n + r.items.filter(q => q.k === id).length, 0);
const spare = k => once(k) ? !room().items.some(q => q.k === k.id) : placed(k.id) < 1 + (G.more?.[k.id] || 0);
const another = k => k.price > 0 ? k.price : 5;
function buyCopy(k, then) { Me.deal({ name: k.name, price: another(k), src: src(k.img) }, () => { (G.more ||= {})[k.id] = (G.more[k.id] || 0) + 1; save(); then(); meCheer('excited'); }); }
function copyThing(q) {
  snap(); const n = { ...q, u: I('x').u, x: geo(q).x + 80, y: q.on ? byU(q.on).y + 20 : q.y + 16, on: null }; room().items.push(n); settle(n); H.act[n.u] = H.t; select(n); sfx.pop(); restock(); save();
}
function addThing(id, e) {
  const k = CAT[id]; snap(); const fy = SPACES[H.id].fy, q = I(id, H.x + rnd(-70, 70), k.at === 'wall' ? 190 + rnd(-30, 30) : k.at === 'rug' ? 620 : 640 + rnd(-40, 50), k.art ? { c: '#b9793f' } : k.col ? { c: shownCol(k) } : {}); if (k.lamp) q.l = 1;
  room().items.push(q); if (e) { const p = toRoom(e), h = geo(q).h; q.x = p.x; q.y = p.y + (k.at === 'wall' || k.at === 'rug' ? 0 : h * .5); H.held = q; H.p = { q, gx: q.x - p.x, gy: q.y - p.y, far: 99, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, id: e.pointerId, fresh: 1 }; select(null); sfx.pop(); } else { settle(q); H.act[q.u] = H.t; const g = geo(q); burst(g.x, g.y - g.h * (g.base - .5), 14, { s: 13 }); sfx.serve(); select(q); meNotice(q); if (recorded(k.name)) speak(k.name); hintLine(k.name); } restock(); save(); return q;
}
function removeThing(q, snapped) { const L = room().items; if (!L.includes(q)) return; if (!snapped) snap();   /* a dragged thing already has its step to go back to */ const g0 = geo(q); burst(g0.x, g0.y - g0.h * (g0.base - .5), 10, { k: 'dot', col: '#fff6e2', s: 12, v: 220, g: 300 }); for (const k of L) if (k.on === q.u) { const g = geo(k); k.x = g.x; k.y = max(SPACES[H.id].fy + 14, q.y); k.on = null; k.use = 0; } L.splice(L.indexOf(q), 1); sfx.whoosh(); select(null); restock(); save(); }
const snapIf = q => { if (L_has(q) && H.held !== q && !H.justDragged) snap(); }, L_has = q => room().items.includes(q);
function undoHome() { const s = H.undo.pop(); if (!s) return sfx.no(); undoState(); const was = new Map(room().items.map(q => [q.u, JSON.stringify(q, lean)])); G.rooms[H.id] = JSON.parse(s); for (const q of G.rooms[H.id].items) if (was.get(q.u) !== JSON.stringify(q, lean)) H.act[q.u] = H.t;   /* what came back or changed wobbles */ select(null); sfx.pop(); restock(); save(); }

/* ---------- panels ---------- */
function openHome(id) { mode = 'home'; meWarm('stand', 'wave', 'walk', 'run', 'clap'); hush(); H.id = id || H.id; tidyRoom(); H.sel = null; H.held = null; H.p = null; H.undo = []; parts = []; CACHE.task = null; badgeCheck(); post(); H.poke = H.t; H.glide = 0;
  const m = room().items.find(o => o.k === 'me'); if (m && abs(m.x - H.x) > half() - 100) H.x = m.x;   /* the child is in view on coming in */
  clampH(); untidy(); homeUI(); hailHome(); if (H.newLook) { H.newLook = 0; setTimeout(() => meCheer('proud'), 1200); } }
function homeUI() {
  document.body.dataset.mode = 'home'; $('#tl').innerHTML = way('bMap', 'i-map', 'الْمَدِينَةُ');
  $('#ticket').innerHTML = '<nav id="rooms">' + Object.entries(SPACES).map(([k, s]) => `<button data-r="${k}" aria-label="${s.name}" aria-pressed="${k === H.id}">${thumb(s.ic, TABCOL[s.ic])}</button>`).join('') + '</nav>';
  $('#ui').innerHTML = `<div id="tools" hidden></div><div id="deco"><button class="btn" id="bEye">${svg('i-check')} تَمَّ</button>${ic('bUndo', 'i-undo', 'تَرَاجُعٌ')}${ic('bCam', 'i-cam', 'صُورَةٌ')}</div><div id="dock"><button id="bNext" aria-label="نَخْرُجُ إِلَى الْمَدِينَةِ">${nextHTML()}</button><button class="btn soft" id="bDeco">${svg('i-paint')}<b>أُزَيِّنُ بَيْتِي</b></button></div>${sideHTML()}<section id="tray"><nav id="tabs">${TABS.map(([k, n, i]) => `<button data-t="${k}" aria-label="${n}" aria-pressed="${k === H.tab}">${i.startsWith('i-') ? svg(i) : thumb(i, TABCOL[i])}</button>`).join('')}</nav><div id="shelf"></div><p id="bin">${svg('i-bin')}</p></section><div id="ribbon" hidden><p aria-live="polite"></p></div>`;
  $('#tray').hidden = !H.open; document.body.classList.toggle('bare', !H.open); fillShelf(); paintThumbs($('#tabs')); paintThumbs($('#rooms')); measure(); bump(); sideUI(); undoState();
}
/* two ways to be at home: just living in it, or decorating it */
function deco(on) { if (!on && H.mess) murmur(U.tidyAsk); H.open = on; $('#tray').hidden = !on; document.body.classList.toggle('bare', !on); select(null); measure(); clampH(); }
const measure = () => { H.tray = $('#tray')?.offsetHeight || 190; document.body.style.setProperty('--tray', H.tray + 'px'); };
function swatch(kind, o) { const e = document.createElement('canvas'); e.width = 150; e.height = 108; swap(e, g => { g.scale(.5, .5); if (kind === 'wall') { g.fillStyle = o.base; g.fillRect(0, 0, 300, 216); if (o.fn) { g.fillStyle = tilePat('w' + o.id, 80, o.fn); g.fillRect(0, 0, 300, 216); } else { g.fillStyle = H.id === 'roof' ? '#b5e2ee' : '#a9d3a0'; g.fillRect(0, 0, 300, 216); g.translate(150, 0); H.id === 'roof' ? (g.fillStyle = o.base, o.id === 'lattice' ? paintFence({ ...o, id: 'planks' }, 190, -150, 150) : g.fillRect(-150, 80, 300, 140)) : paintFence(o, 190, -150, 150); } } else { g.translate(150, 0); if (o.k) paintFloor(o, 0, -150, 150, 216); else paintGround(o, 0, -150, 150, 216); } }); return e; }
/* the shelf shows what is free to place, without sliding back to its start */
const restock = () => { const s = $('#shelf'); if (!s) return; const x = s.scrollLeft; fillShelf(); s.scrollLeft = x; };
function fillShelf() {
  const s = $('#shelf'); s.innerHTML = ''; s.scrollLeft = 0; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === H.tab));
  if (H.tab === 'style') { const sp = SPACES[H.id], r = room(); for (const [kind, list] of [['wall', sp.walls], ['floor', sp.floors]]) { for (const o of list) { const b = document.createElement('button'); b.className = 'sw'; b.setAttribute('aria-pressed', r[kind] === o.id); b.setAttribute('aria-label', kind === 'wall' ? 'جِدَارٌ' : 'أَرْضِيَّةٌ'); b.append(swatch(kind, o)); b.onclick = () => { snap(); room()[kind] = o.id; sfx.serve(); save(); s.querySelectorAll(`.sw[data-k=${kind}]`).forEach(q => q.setAttribute('aria-pressed', q === b)); }; b.dataset.k = kind; s.append(b); } const i = document.createElement('i'); s.append(i); }
    for (const [key, icon, label] of [['roof', 'b_home', 'لَوْنُ السَّقْفِ'], ]) { const d = document.createElement('div'); d.className = 'paint'; d.innerHTML = `${thumb(icon, G[key])}<span>${COLORS.map(q => `<button style="--c:${q}" data-c="${q}" aria-label="${label}" aria-pressed="${G[key] === q}"></button>`).join('')}</span>`; d.onclick = e => { const q = e.target.dataset.c; if (!q) return; G[key] = q; d.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === q)); fillShelf.keep = s.scrollLeft; sfx.pop(); save(); fillShelf(); s.scrollLeft = fillShelf.keep; }; s.append(d); } paintThumbs(s); return; }
  for (const k of [...(H.tab === 'wall' ? loadArt().map(k => CAT['art:' + k]) : []), ...mineFirst(SANDBOX_CATALOG)].filter(q => q.cat === H.tab && (!q.only || owned(q)))) { const b = document.createElement('button'), o = owned(k), more = o && k.price >= 0 && !once(k) && !spare(k); b.className = 'th' + (o ? '' : ' lock'); b.dataset.id = k.id; b.innerHTML = `${thumb(k.img, shownCol(k))}<b>${k.name}</b>${more ? `<em>${svg('i-coin')}${ar(another(k))}</em>` : o ? '' : k.price < 0 ? `<em class="gift">${giftFrom(k.id)}</em>` : `<em>${svg('i-coin')}${ar(k.price)}</em>`}`; if (!o && k.price > G.coins) b.classList.add('poor'); if (o && once(k) && !spare(k)) b.classList.add('used'); s.append(b); }
  paintThumbs(s);
}
/* recolourable things are shown in a real colour, not white */
const thumb = (n, col) => `<img src="${src(n)}" alt="" draggable="false" decoding="async"${col ? ` data-n="${n}" data-c="${col}"` : ''}>`;
function paintThumbs(root) { root.querySelectorAll('img[data-n]').forEach((i, k) => { const { n, c: col } = i.dataset; ready([n, n + '_t']).then(() => later(() => { if (!i.isConnected) return; const p = pic(n, col); if (!p) return; const e = document.createElement('canvas'); e.width = p.width / 2; e.height = p.height / 2; e.getContext('2d').drawImage(p, 0, 0, e.width, e.height); e.className = 'thumb'; i.replaceWith(e); })); }); }
/* small jobs that can wait: a few milliseconds of them between frames */
const JOBS = []; function later(f) { if (JOBS.push(f) === 1) setTimeout(doJobs, 0); } function doJobs() { const t = performance.now(), k = SPARE; SPARE = 1e9; while (JOBS.length && performance.now() - t < 5) { try { JOBS[0](); } finally { JOBS.shift(); } } SPARE = k; if (JOBS.length) setTimeout(doJobs, 12); }
const shownCol = k => k.art ? null : k.col ? COLORS[(SANDBOX_CATALOG.indexOf(k) * 5) % 9] : null;
const giftFrom = id => { const q = QUESTS.find(q => q.gift.includes(id)); return q ? `<img src="${src('b_' + q.place)}" alt="${PLACE_NAMES[q.place]}">` : ''; };
/* pull a thing up out of the tray to place it, slide sideways to see more, or just tap it */
let pull = null;
document.addEventListener('pointerdown', e => { const b = mode === 'home' && e.target.closest?.('.th'); if (b) pull = { b, x: e.clientX, y: e.clientY, id: e.pointerId, sl: $('#shelf').scrollLeft, far: 0 }; });
document.addEventListener('pointermove', e => { if (!pull || e.pointerId !== pull.id) { if (H.held && H.p?.fresh && mode === 'home') H_IN.move(e); return; } const dx = e.clientX - pull.x, dy = e.clientY - pull.y; pull.far = max(pull.far, hypot(dx, dy)); if (dy < -16 && -dy > abs(dx) * .8 && owned(CAT[pull.b.dataset.id]) && spare(CAT[pull.b.dataset.id])) { const id = pull.b.dataset.id; pull = null; addThing(id, e); } else if (dy < -16 && -dy > abs(dx) * .8) { const id = pull.b.dataset.id; pull = null; pickThing(id);   /* locked or already in the room: it answers, as a tap does */ } else if (pull.far > 6) { const s = $('#shelf'), was = s.scrollLeft; s.scrollLeft = pull.sl - dx; pull.v = s.scrollLeft - was; pull.at = performance.now(); } });
const pullUp = e => { if (pull && e.pointerId === pull.id) { const p = pull; pull = null; if (p.far < 16 && e.type === 'pointerup') pickThing(p.b.dataset.id); else if (p.v && performance.now() - p.at < 80) flingShelf(p.v); } else if (H.held && H.p?.fresh) H_IN.up(e); };
document.addEventListener('pointerup', pullUp); document.addEventListener('pointercancel', pullUp);
function pickThing(id) {
  const k = CAT[id];
  if (owned(k)) {
    if (spare(k)) return addThing(id);
    /* already in this room: show which one it is */
    if (once(k) || k.price < 0) { const q = room().items.find(t => t.k === id); sfx.no(); if (q) { H.act[q.u] = H.t; select(q); } if (recorded(k.name)) speak(k.name); return hintLine(k.name); }
    return buyCopy(k, () => addThing(id));
  }
  if (k.price < 0) { const q = QUESTS.find(q => q.gift.includes(id)); sfx.no(); const m = 'هَدِيَّةٌ لِمَنْ يُسَاعِدُ هُنَا'; hintLine(m); return speak(m, () => { const n = PLACE_NAMES[q.place]; hintLine(n); speak(n); }); } buy(k, () => { restock(); addThing(id); }); }
function buy(k, then) { Me.deal({ name: k.name, price: k.price, src: src(k.img) }, () => { G.own.push(k.id); save(); then(); meCheer('excited'); }); }
function select(q) {
  const t = $('#tools'); if (t && q && q.k === 'me' && !H.open) q = null;   /* living here, the child has no tools */
  H.sel = q; toolsLater(); if (!t) return; if (!q) { t.hidden = true; return; } const k = CAT[q.k]; t.hidden = false; requestAnimationFrame(() => t.classList.toggle('up', !H.open ? false : geo(q).y * hs() > V.h - H.tray - t.offsetHeight - 20));   /* the buttons never sit on the thing they change */
  t.innerHTML = (k.col ? `<div class="cols">${COLORS.map(o => `<button style="--c:${o}" data-c="${o}" aria-label="لَوْنٌ" aria-pressed="${(q.c || COLORS[0]) === o}"></button>`).join('')}</div>` : '') + `<div class="acts">${ic('tFlip', 'i-flip', 'قَلْبٌ')}${ic('tMinus', 'i-minus', 'أَصْغَرُ')}${ic('tPlus', 'i-plus', 'أَكْبَرُ')}${once(k) || k.price < 0 ? '' : ic('tCopy', 'i-copy', 'نُسْخَةٌ')}${ic('tBin', 'i-bin', 'إِزَالَةٌ')}</div>`; sizeBtns(q);
}
/* living here, the tools close by themselves, and the name shows again */
function toolsLater() { clearTimeout(H.toolT); if (H.sel && !H.open) H.toolT = setTimeout(() => select(null), 4000); }
/* bigger and smaller look faded at their limits */
function sizeBtns(q) { for (const [id, off] of [['tPlus', q.s >= 1.7], ['tMinus', q.s <= .55]]) { const b = $('#' + id); if (b) b.style.opacity = off ? '.45' : ''; } }
function tool(id) { const q = H.sel; if (!q) return; if (id === 'tBin') return removeThing(q);
  if (id === 'tCopy') { const k = CAT[q.k]; if (once(k) || k.price < 0) return; if (spare(k)) return copyThing(q); return buyCopy(k, () => copyThing(q)); }
  if ((id === 'tPlus' && q.s >= 1.7) || (id === 'tMinus' && q.s <= .55)) return sfx.no(); snap(); if (id === 'tFlip') q.f = q.f ? 0 : 1; if (id === 'tMinus') q.s = max(.55, q.s - .12); if (id === 'tPlus') q.s = min(1.7, q.s + .12); sfx.pop(); H.act[H.sel.u] = H.t; if (!q.on && !q.pose) settle(q); sizeBtns(q); toolsLater(); save(); }
function photo() {
  const e = document.createElement('canvas'); e.width = 1240; e.height = 760; const keep = H.sel, keepX = H.x; H.sel = null; H.cheese = 1; let url = null; try { swap(e, g => { g.translate(620, 0); drawRoom(G.sky === 'night', true); }); url = e.toDataURL('image/jpeg', .92); } catch (x) {} H.cheese = 0; H.sel = keep; H.x = keepX; delete CACHE.homep; sfx.ding(); const f = document.createElement('div'); f.id = 'flash'; document.body.append(f); setTimeout(() => f.remove(), 600);
  if (url) sheet(`<h2>${SPACES[H.id].name}</h2><img class="photo" src="${url}" alt="${SPACES[H.id].name}">${window.TOWN_SOLO ? '' : `<div class="row"><a class="btn" download="my-room.jpg" href="${url}">حِفْظُ الصُّورَةِ</a></div>`}`); else (hintLine('حِفْظُ الصُّوَرِ يَعْمَلُ عِنْدَمَا تَكُونُ اللُّعْبَةُ عَلَى الْمَوْقِعِ.'), speak('حِفْظُ الصُّوَرِ يَعْمَلُ عِنْدَمَا تَكُونُ اللُّعْبَةُ عَلَى الْمَوْقِعِ.'));
}
function flingShelf(v) { const s = $('#shelf'); if (!s || pull || abs(v) < 2 || mode !== 'home') return; s.scrollLeft += v; requestAnimationFrame(() => flingShelf(v * .92)); }
