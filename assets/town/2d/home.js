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
const poseFor = k => ['sofa', 'chair', 'bean', 'stool', 'cushion', 'deskchair', 'swing', 'shellchair'].includes(k.id) ? 'sit' : ['bed', 'bunk', 'carbed', 'canopy', 'hammock'].includes(k.id) ? 'sleep' : ['teaset', 'cake', 'tray', 'basket', 'table', 'cloth', 'picnic'].includes(k.id) ? 'tea' : ['book', 'books', 'desk'].includes(k.id) ? 'read' : k.cat === 'pet' && k.act !== 'fish' ? 'pet' : k.act === 'ball' ? 'kick' : k.cat === 'plant' || k.id === 'wash' ? 'water' : k.cat === 'toy' ? 'play' : k.id === 'prayer' ? 'pray' : null;
const SEATED = { sit: .74, sleep: .82 };   /* how far down the pose picture the part that rests on the seat is */
const SEATS = { sofa: 2 };   /* how many can sit side by side; everything else holds one */
const SEAT_AT = { cushion: .5, deskchair: .55, swing: .68, shellchair: .66, carbed: .5, canopy: .62, hammock: .55 };   /* seat height, from the top of things that hold nothing on top */
function poseWith(q, near, rank) {
  const fy = SPACES[H.id].fy, sitting = t => room().items.filter(o => o !== q && o.at === t.u && o.pose), busy = t => sitting(t).length >= (SEATS[t.k] || 1);
  const o = near.map(o => ({ ...o, p: poseFor(CAT[o.t.k]) })).filter(o => o.p && (q.k !== 'me' || Me.st) && (o.p !== 'pray' || q.k === 'me') && !(SEATED[o.p] && busy(o.t))).sort((a, b) => !!SEATED[b.p] - !!SEATED[a.p] || rank(a) - rank(b))[0];
  if (!o) return false;
  if (q.k !== 'me') for (const n of Object.keys(SEATED).concat('tea', 'read', 'pet', 'kick', 'water', 'play')) im(`s/pose_${q.k}_${n}`);
  const t = o.t; q.pose = o.p; q.at = t.u; q.use = 0; delete q.walk; delete q.clip;
  if (SEATED[o.p]) { q.on = t.u; q.dx = 0; q.y = t.y; q.f = 0;
    /* a sofa: each takes a cushion, the one nearer to where it was put unless someone is there */
    if (SEATS[t.k] === 2) { const [other] = sitting(t); let side = q.x >= o.b.x ? 1 : -1; if (other && other.dx) side = -Math.sign(other.dx); q.dx = side * .17; if (other && !other.dx) other.dx = -q.dx; } }
  else { const right = q.x >= o.b.x; q.on = null; q.x = clamp(o.b.x + (right ? 1 : -1) * (o.b.w / 2 + 34), -HS + 40, HS - 40); q.y = clamp(t.y + 8, fy + 14, 752); q.f = o.p === 'kick' || o.p === 'water' ? +right : +!right; if (o.p === 'pray') { q.x = o.b.x; q.y = t.y; q.f = 0; } }
  H.act[t.u] = H.t; MOOD[q.u] = { e: o.p === 'sleep' ? '💤' : moodOf(CAT[t.k]) || '🎉', t: H.t }; sfx.tick(4);
  if (o.p === 'water') burst(o.b.x, o.b.y - o.b.h * .6, 14, { k: 'drop', col: '#bfe8f4', s: 10 });
  return true;
}
/* asleep in bed: the child lies on the pillow, under the bed's own quilt. For each bed, as parts of its picture: where the chin is,
   the turn, the size, and the front part (quilt, rails) that covers the child */
const ABED = {
  bed: [.36, .345, -1.03, .5, [[.25, 1], [.25, .64], [.268, .47], [.36, .378], [.48, .287], [.62, .29], [1, .36], [1, 1]]],
  canopy: [.4, .535, -1.03, .5, [[.25, 1], [.25, .7], [.27, .635], [.355, .56], [.52, .508], [.66, .52], [1, .6], [1, 1]]],
  bunk: [.72, .25, 1.35, .44, [[0, .1], [.5, .2], [.625, .212], [.7, .275], [.745, .395], [.745, 1], [0, 1]]],
  carbed: [.6, .3, 1.15, .44, [[0, 0], [.53, .17], [.55, .32], [.64, .325], [.72, .37], [.8, .42], [1, .42], [1, 1], [0, 1]]],
  hammock: [.385, .64, -1.38, .36, [[.26, 1], [.28, .655], [.34, .735], [.42, .785], [.5, .8], [.58, .785], [.66, .735], [.72, .655], [.74, 1]]],
};
function drawAbed(b) {
  const t = b.t, g = geo(t), k = CAT[t.k], A = ABED[t.k] || ABED.bed, W = g.w, T = g.h, rig = meStanding(), br = CALM ? 0 : sin(H.t * 1.6);
  c.save(); c.translate(g.x, g.y - T * g.base); if (t.f) c.scale(-1, 1); c.translate(-W / 2, 0);
  if (rig) { c.save(); c.translate(A[0] * W, A[1] * T); c.rotate(A[2] + br * .008); c.scale(A[3] * b.z, A[3] * b.z); c.translate(0, 322); rig.rig.draw(c, MeRig.make({ arm: [[44, 302, 0], [44, 302, 0]], tilt: .05 }), m => rig.head(m, ME_BLINK)); c.restore(); }
  c.beginPath(); A[4].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * W, y * T)); c.closePath(); c.clip();
  spr(k.img, W / 2, 0, 0, { h: T, ay: 0, c: k.col ? t.c || COLORS[0] : null });
  /* the soft shape of the body under the quilt, which breathes */
  if (t.k !== 'hammock') { c.translate(A[0] * W, A[1] * T); c.rotate(A[2]); const L = 250 * A[3] * b.z, w = (74 + br * 2) * A[3] * b.z; c.globalAlpha *= .34; for (const [dx, col] of [[w * (A[2] < 0 ? -.34 : .34), '120,84,60'], [w * (A[2] < 0 ? .1 : -.1), '255,252,240']]) c.drawImage(soft(col, 0, .45), dx - w * .62, L * .3, w * 1.24, L * .95); }
  c.restore();
  if (!CALM) { const f = H.t % 3 / 3; spr('s/art/m_sleep', b.x + 44 * b.z + f * 30, b.y - 70 * b.z - f * 50, 0, { h: 24 + f * 24, a: sin(f * PI) }); }
}
function poseGeo(q) {
  const t = byU(q.at), abed = q.k === 'me' && q.pose === 'sleep', mine = q.k === 'me', name = mine ? 'me' : `s/pose_${q.k}_${q.pose}`; if (!t || mine && !Me.st) { if (q.on === q.at) q.on = null; delete q.pose; return null; }
  const i = im(name), k = CAT[q.k], fy = SPACES[H.id].fy; if (!i.width) return null;
  const seated = q.pose in SEATED; if (seated ? q.on !== t.u : abs(t.x - q.x) > 420 || abs(t.y - q.y) > 240) { if (!seated) delete q.pose; return null; }   /* the thing was taken away */
  const tg = seated ? geo(t) : null, z = lerp(.84, 1.14, clamp(((seated ? t.y : q.y) - fy) / (750 - fy))) * q.s, h = mine ? k.h * z : k.h * z * i.height / POSES[q.k], w = h * i.width / i.height;
  if (abed) { const A = ABED[t.k] || ABED.bed, x = tg.x + (A[0] - .5) * tg.w * (t.f ? -1 : 1), y = tg.y - tg.h * tg.base + A[1] * tg.h; return { x, y: y + 50 * tg.z / t.s, h: 120 * tg.z / t.s, w: 130 * tg.z / t.s, z, base: 1, img: name, abed: { t, x, y, z: k.h * tg.z / t.s / 263 } }; }
  if (!seated) return { x: q.x, y: q.y, h, w, z, base: 1, img: name };
  const at = CAT[t.k].top ?? SEAT_AT[t.k] ?? .55, seat = tg.y - tg.h * tg.base + tg.h * at;
  /* the painted child sits with its hips 149 of its 526 parts above the floor line it is drawn from */
  if (mine) return { x: tg.x + (q.dx || 0) * tg.w, y: seat + h * 165 / 526, h, w, z, base: 1, img: name };
  return { x: tg.x + (q.dx || 0) * tg.w, y: seat + h * (1 - SEATED[q.pose]) * (i.bodyH || i.height) / i.height, h, w, z, base: 1, img: name };
}
/* what the child does with a thing that is not sat on, slept in or held: a drawn movement for each, so that nothing is just stood beside */
const ME_WITH = { mirror: 'dance', vanity: 'proud', wardrobe: 'proud', drawers: 'box', chest: 'box', treasure: 'wow', clock: 'point', win: 'wave', fount: 'wash', sand: 'blocks', birdbox: 'excited', aqua: 'wow', fish: 'excited', brolly: 'cheer', pergola: 'dance', arch: 'bow', tramp: 'jump' };
const meWith = k => ME_WITH[k.id] || (k.lamp ? 'point' : k.cat === 'rug' ? 'dance' : k.at === 'wall' ? 'point' : 'clap');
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
    if (!taken) { q.on = seat.t.u; q.use = 1; q.dx = 0; q.y = seat.t.y; H.act[seat.t.u] = H.t; MOOD[q.u] = { e: '🎉', t: H.t }; sfx.tick(3); return; }
  }
  if (q.k === 'me' && meClips()) {
    /* a rug is always underfoot: anything else beside the child comes first */
    const by = near.sort((a, b) => (CAT[a.t.k].cat === 'rug') - (CAT[b.t.k].cat === 'rug') || rank(a) - rank(b))[0];
    if (by) { const k = CAT[by.t.k], n = meWith(k); q.clip = { n, at: H.t, f: +(by.b.x < q.x) }; H.act[by.t.u] = H.act[q.u] = H.t; MOOD[q.u] = { e: moodOf(k) || '🎉', t: H.t }; sfx.tick(4);
      if (k.lamp && !by.t.l) { by.t.l = 1; sfx.ding(); save(); } if (moodOf(k) === '💧') burst(by.b.x, by.b.y - by.b.h * .6, 14, { k: 'drop', col: '#bfe8f4', s: 10 }); }
    return;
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
    if (u) return { x: g.x + q.dx * g.w, y: g.y - g.h * u[1] - (CALM ? 0 : abs(sin(H.t * 5)) * 90), h, w: h * r, z: z * q.s, base: 1 };
    if (q.use) { q.use = 0; q.on = null; q.y = p.y + 20; return geo(q); }
    return { x: g.x + q.dx * g.w, y: g.y - g.h * (1 - pk.top), h, w: h * r, z: z * q.s, base: 1 }; } q.on = null; }
  const z = (k.at === 'wall' ? 1 : lerp(.84, 1.14, clamp((q.y - fy) / (750 - fy)))) * q.s, h = k.h * z; return { x: q.x, y: q.y, h, w: h * r, z, base: k.at === 'floor' || k.at === 'small' ? 1 : .5 };
}
function drawOrder() { const L = room().items, out = [], lay = q => ({ rug: 0, wall: 1 })[CAT[q.k].at] ?? 2, kids = u => L.filter(q => q.on === u && q !== H.held); const put = q => { out.push(q); kids(q.u).forEach(put); }; L.filter(q => (!q.on || !byU(q.on)) && q !== H.held).map((q, i) => [q, i]).sort((a, b) => lay(a[0]) - lay(b[0]) || (lay(a[0]) === 1 ? a[1] - b[1] : a[0].y - b[0].y)).forEach(([q]) => put(q)); if (H.held) put(H.held); return out; }
/* How a thing looks may lag a moment behind what it is, so that every change can be seen happening: size, turning round,
   colour, being lifted and put down, a lamp coming on. Kept beside the saved room, never in it. */
const HFX = new Map(), toward = (v, to, rate) => v + (to - v) * min(1, (H.dt || .016) * rate);
function fxOf(q) {
  let e = HFX.get(q.u);
  if (!e) HFX.set(q.u, e = { t: -1, s: q.s, f: q.f, c: q.c, was: null, born: H.t - (H.openAt || 0) > .25 ? H.t : -9, flip: -9, col: -9, land: -9, lift: 0, held: 0, tilt: 0, sel: 0, lamp: q.l ? 1 : 0, px: q.x });
  if (e.t === H.t) return e; e.t = H.t; const held = q === H.held;
  e.s = toward(e.s, q.s, 14); e.lift = toward(e.lift, held ? 1 : 0, 14); e.sel = toward(e.sel, q === H.sel ? 1 : 0, 10); e.lamp = toward(e.lamp, q.l ? 1 : 0, 9);
  /* it swings a little behind the finger */
  e.tilt = toward(e.tilt, held ? clamp((q.x - e.px) * .012, -.13, .13) : 0, 9); e.px = q.x;
  if (e.held && !held) e.land = H.t; e.held = held;
  if (e.f !== q.f) { e.f = q.f; e.flip = H.t; }
  if (e.c !== q.c) { e.was = e.c || COLORS[0]; e.c = q.c; e.col = H.t; e.land = H.t; }
  return e;
}
/* a soft dark shape of a picture, made small once and stretched: its shadow on the wall */
const SIL = new WeakMap();
function silhouette(n) {
  const i = im(n); if (!i.width) return null; let e = SIL.get(i);
  if (!e) { e = paper(max(2, i.width >> 3), max(2, i.height >> 3)); const g = e.getContext('2d'); g.drawImage(i, 0, 0, e.width, e.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#3c1c0a'; g.fillRect(0, 0, e.width, e.height); SIL.set(i, e); }
  return e;
}
/* some pictures keep an empty strip under the thing: the shadow starts where the paint ends (found once, on a small copy) */
const FOOTPAD = new WeakMap();
function footPad(n) {
  const i = im(n); if (!i.width) return 0; let p = FOOTPAD.get(i); if (p != null) return p; p = 0;
  try { const e = paper(max(2, i.width >> 3), max(2, i.height >> 3)), c2 = e.getContext('2d', { willReadFrequently: true }); c2.drawImage(i, 0, 0, e.width, e.height); const d = c2.getImageData(0, 0, e.width, e.height).data; let y = e.height - 1; for (; y > 0; y--) { let x = 0; while (x < e.width && d[(y * e.width + x) * 4 + 3] < 90) x++; if (x < e.width) break; } p = min(.2, (e.height - 1 - y) / e.height); } catch (x) {}
  FOOTPAD.set(i, p); return p;
}
/* what shows that a thing touches the floor, the table or the wall */
function groundShadow(q, g, k, x, lift) {
  if (g.abed || k.art || !im(g.img || k.img).width) return;   /* no shadow before there is anything to cast it */
  if (k.at === 'rug') { shadow(g.x, g.y + g.h * .08 + lift * 10, g.w * .54, g.h * .56, .15 - lift * .05); return; }
  if (k.at === 'wall') { if (g.base === 1) return; const e = silhouette(k.img); if (!e) return; const a = c.globalAlpha; c.globalAlpha = a * (.2 - lift * .07); c.save(); c.translate(x + 6 + lift * 8, g.y + 9 + lift * 12); if (q.f) c.scale(-1, 1); c.drawImage(e, -g.w / 2, -g.h * g.base, g.w, g.h); c.restore(); c.globalAlpha = a; return; }
  if (g.base !== 1 || q.use || q.k === 'me' || q.pose in SEATED) return;
  if (q.on) { shadow(x, g.y - 2, g.w * .46, max(5, g.w * .08), .34); return; }
  const small = 1 - lift * .22, ry = clamp(g.w * .11, 9, 30), foot = g.y - footPad(g.img || k.img) * g.h;
  shadow(x, foot - ry * .55, g.w * .56 * small, ry * small, .34 - lift * .12); shadow(x, foot - ry * .25, g.w * .42 * small, ry * .46 * small, .3 - lift * .16);
}
function drawThing(q, night, clean) {
  const k = CAT[q.k], g = geo(q), a = H.act[q.u], e = a ? H.t - a : 9, wob = e < 1 && !CALM ? sin(e * 16) * (1 - e) : 0; let dy = 0, rot = 0, dx = 0;
  if (CALM) ; else if (k.cat === 'friend' && q.k !== 'me' && e < 1.2 && !g.img) dy = -abs(sin(e * 8)) * 34 * (1 - e / 1.2); else if (k.act === 'pet' && e < 1.2) dy = -abs(sin(e * 9)) * 24; else if (k.act === 'ball' && e < 1.6) dy = -abs(sin(e * 6)) * 110 * (1 - e / 1.6); else if (k.act === 'rock' && e < 3) rot = sin(e * 7) * .14 * (1 - e / 3); else if (k.act === 'train' && e < 3) dx = sin(e / 3 * TAU) * 130; else if (k.act === 'float') dy = sin(H.t * 1.5) * 6 - (e < 2 ? sin(e / 2 * PI) * 120 : 0); else rot = wob * .07;
  if (!CALM && q !== H.held && e >= 3) { const t = H.t * 2 + g.x * .02; if (q.k === 'butterfly') { dx = sin(t * .7) * 16; dy = sin(t * 2.3) * 9; } else if (k.cat === 'plant' && g.base === 1) rot = sin(t * .7) * .012; else if (k.cat === 'pet' && k.act !== 'fish' || k.cat === 'friend' && q.k !== 'me') dy = -abs(sin(t * .8)) * 2.5; }
  const held = q === H.held, st = CALM || clean ? null : fxOf(q), lift = st ? st.lift : +held, y = g.y - 14 * lift + dy; let sx = 1 + wob * .03, sy = 1 - wob * .03, col = k.col && !k.art ? q.c || COLORS[0] : null, fade = null;
  if (st) {
    const z = (st.s / q.s) * (1 + .06 * lift); sx *= z; sy *= z; rot += st.tilt;
    /* put down: it flattens for a moment and springs back */
    const land = (H.t - st.land) / .3; if (land < 1) { const v = sin(land * TAU * .75) * (1 - land) * .11; sx *= 1 + v; sy *= 1 - v; }
    /* newly brought in: it grows out of its place */
    const born = (H.t - st.born) / .34; if (born < 1) { const v = .45 + .55 * back(born); sx *= v; sy *= v; }
    const turn = (H.t - st.flip) / .24; if (turn < 1) sx *= -cos(PI * ease(turn));
    const mix = (H.t - st.col) / .28; if (col && mix < 1) fade = mix;
    /* soft toys and animals breathe */
    if (!held && q.k !== 'me' && (k.cat === 'pet' && k.act !== 'fish' || k.cat === 'friend' || q.k === 'teddy' || q.k === 'rabbit')) { const v = sin(H.t * 2.3 + q.x * .03) * .012; sy *= 1 + v; sx *= 1 - v * .6; }
  }
  groundShadow(q, g, k, g.x + dx, lift);
  if (k.sky && im(k.img).ok) { const [a, b, w, h] = k.sky, x0 = g.x - g.w / 2 + g.w * a, y0 = y - g.h / 2 + g.h * b; c.save(); if (k.id === 'arch') { c.beginPath(); c.moveTo(x0, y0 + g.h * h); c.lineTo(x0, y0 + g.h * .3); c.quadraticCurveTo(x0 + 4, y0, x0 + g.w * w / 2, y0 - g.h * .02); c.quadraticCurveTo(x0 + g.w * w - 4, y0, x0 + g.w * w, y0 + g.h * .3); c.lineTo(x0 + g.w * w, y0 + g.h * h); c.closePath(); } else { c.beginPath(); c.rect(x0, y0, g.w * w, g.h * h); } c.clip(); const G2 = c.createLinearGradient(0, y0, 0, y0 + g.h * h); (night ? ['#1b2552', '#5a5696'] : ['#8fd0ea', '#e4f4ee']).forEach((q, i) => G2.addColorStop(i, q)); c.fillStyle = G2; c.fillRect(x0, y0 - 9, g.w * w, g.h * h + 12); if (night) { c.fillStyle = '#fff1bf'; [[.25, .3, 4], [.7, .2, 3], [.8, .5, 3.4], [.4, .6, 2.6]].forEach(([a, b, r], i) => { star(x0 + g.w * w * a, y0 + g.h * h * b, r * (CALM ? 1.6 : 1.4 + .5 * sin(H.t * 2.2 + i * 1.7))); c.fill(); }); ell(x0 + g.w * w * .56, y0 + g.h * h * .3, 12, 12); c.fill(); } else { c.fillStyle = 'rgba(255,255,255,.9)'; const d = CALM ? g.w * w * .5 : (H.t * 6) % (g.w * w + 90) - 45; for (const [a, r] of [[-16, 11], [0, 16], [17, 11]]) { ell(x0 + d + a, y0 + g.h * h * .32, r, r * .8); c.fill(); } c.fillStyle = '#8cc47e'; ell(x0 + g.w * w * .4, y0 + g.h * h * 1.12, g.w * w * .8, g.h * h * .34); c.fill(); } c.restore(); }
  const sel = st ? st.sel : +(q === H.sel && !clean);
  if (sel > .02) { const beat = CALM ? 0 : sin(H.t * 4); c.save(); c.globalAlpha = sel * (.45 + .13 * beat); glow(g.x, y + g.h * (.5 - g.base), max(g.w, g.h) * .72, '255,224,110', .95); c.restore(); if (g.base === 1 && !q.on) { c.save(); c.globalAlpha = sel; ell(g.x, g.y, g.w * (.54 + .02 * beat), clamp(g.w * .13, 14, 34)); c.setLineDash([18, 14]); c.lineDashOffset = CALM ? 0 : -H.t * 26; c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = '#fff6c4'; c.stroke(); c.setLineDash([]); c.restore(); } }
  if (k.art) drawFrame({ ...g, y }, q.c || '#b9793f');
  if (g.abed) drawAbed(g.abed); else if (q.k !== 'me' || !drawMine(q, g, y)) { const o = { h: g.h, ay: g.base, c: col, flip: q.f, rot, sx, sy }; if (fade == null) spr(g.img || k.img, g.x + dx, y, 0, o); else { spr(g.img || k.img, g.x + dx, y, 0, { ...o, c: st.was }); spr(g.img || k.img, g.x + dx, y, 0, { ...o, a: fade }); } }
  const m = MOOD[q.u]; if (m && !H.cheese && H.t - m.t < 3) spr('s/art/' + MOODPIC[m.e], g.x, y - g.h * g.base - 8 - (CALM ? 0 : sin(H.t * 3) * 5) - max(0, H.t - m.t - 2.6) * 60, 0, { h: max(1, 60 * back(min(1, (H.t - m.t) * 4))), ay: 1, a: clamp((3 - (H.t - m.t)) / .4) });
}
/* a ring on the floor that breathes: where the child is going, or where a thing will stand */
function floorRing(x, y, rx, ry) { const v = CALM ? 0 : sin(H.t * 7); c.save(); ell(x, y, rx * (1 + .09 * v), ry * (1 + .09 * v)); c.fillStyle = 'rgba(255,226,120,.42)'; c.fill(); c.strokeStyle = 'rgba(255,250,230,.95)'; c.lineWidth = 4.5; c.stroke(); if (!CALM) { const f = H.t * 1.2 % 1; ell(x, y, rx * (1 + f * .6), ry * (1 + f * .6)); c.globalAlpha = 1 - f; c.lineWidth = 3; c.stroke(); } c.restore(); }
function landHint(q) { if (CAT[q.k].at === 'wall') return; const o = { ...q }; settle(o); const g = geo(q), y = o.on ? geo(o).y : o.y; floorRing(o.x, y, max(34, g.w * .42), max(12, g.w * .1)); }
/* light from each window lies on the floor: warm by day, blue from the moon */
function windowLight(L2, rgb, a) {
  if (SPACES[H.id].out) return; const fy = SPACES[H.id].fy;
  for (const q of L2) if (CAT[q.k].sky) { const g = geo(q); c.save(); c.translate(g.x + 46, fy + 130); c.transform(1, 0, .35, .34, 0, 0); glow(0, 0, g.w * .95, rgb, a); c.restore(); }
}
function drawRoom(night, clean) {
  /* the still picture lies on whole device pixels, so its lines stay sharp */
  const k = clean ? 1.6 : hs() * V.d, L = -Math.ceil((max(HS, half()) + 2) * k) / k, R = -L, B = clean ? 760 : Math.ceil((V.h / hs() + 2) * k) / k, r = room(); cached('home' + (clean ? 'p' : ''), [H.id, r.wall, r.floor, night, R | 0, B | 0, k.toFixed(3)].join(), L, R, 0, B, k, () => paintSpace(H.id, r, night, L, R, 0, B), !SPACES[H.id].out ? '' : (night ? ['moon'] : ['sun', 'cloud']).map(n => im('s/art/' + n).width).join());
  const L2 = drawOrder();
  /* dusk falls and lifts gently */
  const nk = H.nk = CALM || clean || H.nk == null ? +night : toward(H.nk, +night, 4);
  if (!clean) windowLight(L2, '255,224,150', .34 * (1 - nk));
  /* a ring on the floor where the child is going */
  for (const m of L2) if (m.walk && !clean && !m.walk.stroll) floorRing(m.walk.x, m.walk.y, 34, 11);
  L2.forEach(q => { if (q === H.held && !clean) landHint(q); drawThing(q, night, clean); });
  /* what was taken away shrinks and fades instead of vanishing */
  if (!clean && H.ghosts?.length) { H.ghosts = H.ghosts.filter(o => H.t - o.at < .32); for (const o of H.ghosts) { const p = (H.t - o.at) / .32; spr(o.n, o.x, o.y - o.h * o.base * .4 * p - 30 * p, 0, { h: o.h * (1 - .65 * p), ay: o.base, c: o.c, flip: o.f, rot: p * .35, a: 1 - p * p }); } }
  if (nk > .01) { c.save(); c.globalAlpha = nk; c.globalCompositeOperation = 'multiply'; c.fillStyle = SPACES[H.id].out ? '#6673b8' : '#8a83bd'; c.fillRect(L, 0, R - L, B); c.restore(); }
  c.save(); c.globalCompositeOperation = 'lighter'; if (nk > .05 && !clean) windowLight(L2, '110,140,235', .22 * nk);
  for (const q of L2) { const l = CAT[q.k].lamp; if (!l) continue; const on = CALM || clean ? +!!q.l : fxOf(q).lamp; if (on < .02) continue; const g = geo(q), x = g.x + (l[0] - .5) * g.w, y = g.y - g.base * g.h + l[1] * g.h, s = l[2] * q.s * (1 + (CALM ? 0 : sin(H.t * 3 + g.x) * .015)) * (.7 + .3 * on); if (q.k === 'string') { for (const a of [-.36, -.12, .12, .36]) glow(g.x + a * g.w, y, 90, '255,200,110', lerp(.15, .4, nk) * on * (CALM ? 1 : .85 + .3 * sin(H.t * 2.6 + a * 9))); } else { glow(x, y, s, '255,190,90', lerp(.12, .55, nk) * on); glow(x, y, s * .4, '255,235,170', lerp(.13, .55, nk) * on); } } c.restore();
}
/* petals and seeds drift across the garden and the roof by day */
function driftPetals() {
  for (let i = 0; i < 9; i++) { const x = (i * 211 + H.t * (20 + i % 3 * 8)) % 1300 - 650 + sin(H.t * .9 + i) * 26, y = 110 + (i * 137 + H.t * (15 + i % 4 * 4)) % 560, a = H.t * (1 + i % 3 * .4) + i; ell(x, y, 8, 4.4 * (.35 + .65 * abs(cos(a * 1.3))), a); c.fillStyle = ['rgba(255,188,208,.85)', 'rgba(255,255,255,.85)', 'rgba(255,218,110,.85)'][i % 3]; c.fill(); }
}
function stepHome(dt) {
  H.t += dt; H.dt = dt; if (H.glide && !H.p) { H.x += H.glide * dt * 60; H.glide *= Math.pow(.92, dt * 60); if (abs(H.glide) < .4) H.glide = 0; }
  /* the view travels to what is to be looked at */
  if (H.panTo != null) { const to = clamp(H.panTo, -max(0, HS - half()), max(0, HS - half())); H.x = toward(H.x, to, 5); if (H.p || abs(H.x - to) < 1) H.panTo = null; }
  homeIdle(); clampH(); c.setTransform(V.d * hs(), 0, 0, V.d * hs(), Math.round(V.d * (V.w / 2 - H.x * hs())), 0); drawRoom(G.sky === 'night'); if (!CALM && SPACES[H.id].out && G.sky !== 'night') driftPetals(); if (!CALM && SPACES[H.id].out && G.sky === 'night') { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) glow((i * 137) % 1200 - 600 + sin(H.t * .5 + i) * 50, 200 + (i * 91) % 360 + cos(H.t * .7 + i * 2) * 36, 12, '210,255,120', .7 * max(0, sin(H.t * 1.7 + i * 1.9))); c.restore(); } homeLife(dt); stepMurmur(); stepParts(dt); drawParts();
  if (H.held && H.p) { const e = 60, k = H.p.cx < e ? -1 : H.p.cx > V.w - e ? 1 : 0; if (k) { const b = H.x; H.x += k * 420 * dt; clampH(); H.held.x += H.x - b; } }
  for (const q of room().items) if (CAT[q.k].act === 'fish' && !CALM && random() < dt * 1.3) { const g = geo(q); add({ k: 'bub', x: g.x + rnd(-.22, .22) * g.w, y: g.y - g.h * .35, vy: rnd(-55, -30), life: rnd(.6, 1.1), s: rnd(3, 6) }); }
  for (const q of room().items) if (CAT[q.k].act === 'water' && random() < dt * 5) { const g = geo(q); add({ k: 'drop', x: g.x + rnd(-.3, .3) * g.w, y: g.y - g.h * .8, vx: rnd(-40, 40), vy: -60, g: 500, life: .7, s: 6, col: '#cfeff8' }); }
}
/* what the child does by itself: now and then it points at what waits, and left alone for a while it strolls */
function homeIdle() {
  if (H.open) return;
  if (H.t > (H.hintAt || 8)) { H.hintAt = H.t + 20; const w = room().items.find(o => hungry(o) || (!SPACES[H.id].out || LF().outs) && thirsty(o)); if (w) meCheer('point', w.x); }
  if (CALM || !Me.st || H.sel || H.held || H.p || H.t - (H.poke || 0) <= 25) return;
  H.poke = H.t; const q = room().items.find(o => o.k === 'me' && !o.pose && !o.on && !o.walk); if (!q) return;
  const x = clamp(q.x + pick([-1, 1]) * rnd(90, 160), max(-HS + 60, H.x - half() + 90), min(HS - 60, H.x + half() - 90));
  q.walk = { x, y: q.y, at: H.t, from: [q.x, q.y], for: abs(x - q.x) / 90 + .1, f: +(x < q.x), stroll: 1 };
}
/* ---------- fingers ---------- */
const undoState = () => { const b = $('#bUndo'); if (b) b.style.opacity = H.undo.length ? '' : '.45'; }; const snap = () => { H.undo.push(JSON.stringify(G.rooms[H.id], lean)); if (H.undo.length > 40) H.undo.shift(); undoState(); };
function hitThing(p) { const L = drawOrder(); for (let i = L.length; i--;) { const q = L[i], g = geo(q), m = max(0, (64 - min(g.w, g.h)) / 2), y0 = g.y - g.h * g.base; if (abs(p.x - g.x) < g.w * .44 + m && p.y > y0 + g.h * .04 - m && p.y < y0 + g.h * .97 + m) return q; } return null; }
const H_IN = {
  down(e) { if (H.p) return; H.poke = H.t; H.glide = 0; const p = toRoom(e); if (homeTap(p)) return; const q = hitThing(p); H.p = { x: p.x, y: p.y, cx: e.clientX, cy: e.clientY, sx: e.clientX, sy: e.clientY, far: 0, q, hx: H.x, id: e.pointerId }; if (q) { const g = geo(q); H.p.gx = g.x - p.x; H.p.gy = g.y - p.y; } },
  move(e) { const p = H.p; if (!p || e.pointerId !== p.id) return; p.cx = e.clientX; p.cy = e.clientY; p.far = max(p.far, hypot(e.clientX - p.sx, e.clientY - p.sy)); if (p.far < 14) return; const w = toRoom(e); if (p.q) { if (!H.held) { if (!p.fresh) snap(); H.held = p.q; p.q.on = null; p.q.use = 0; delete p.q.pose; delete p.q.walk; delete p.q.clip; const L = room().items; L.push(L.splice(L.indexOf(p.q), 1)[0]); sfx.pop(); select(null); } H.held.x = w.x + p.gx; H.held.y = w.y + p.gy; const over = H.open && e.clientY > V.h - H.tray + 10; document.body.classList.toggle('drop', over); } else { const was = H.x; H.x = p.hx - (e.clientX - p.sx) / hs(); clampH(); p.v = H.x - was; p.at = performance.now(); } },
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
  snap(); const x = geo(q).x, n = { ...q, u: I('x').u, x: x + (x + 80 > min(HS - 20, H.x + half() - 40) ? -80 : 80),   /* never past the edge of the screen */ y: q.on ? byU(q.on).y + 20 : q.y + 16, on: null }; room().items.push(n); settle(n); H.act[n.u] = H.t; select(n); sfx.pop(); restock(); save();
}
function addThing(id, e) {
  const k = CAT[id]; snap(); const fy = SPACES[H.id].fy, q = I(id, H.x + rnd(-70, 70), k.at === 'wall' ? 190 + rnd(-30, 30) : k.at === 'rug' ? 620 : 640 + rnd(-40, 50), k.art ? { c: '#b9793f' } : k.col ? { c: shownCol(k) } : {}); if (k.lamp) q.l = 1;
  room().items.push(q); if (e) { const p = toRoom(e), h = geo(q).h; q.x = p.x; q.y = p.y + (k.at === 'wall' || k.at === 'rug' ? 0 : h * .5); H.held = q; H.p = { q, gx: q.x - p.x, gy: q.y - p.y, far: 99, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, id: e.pointerId, fresh: 1 }; select(null); sfx.pop(); } else { settle(q); H.act[q.u] = H.t; const g = geo(q); burst(g.x, g.y - g.h * (g.base - .5), 14, { s: 13 }); sfx.serve(); select(q); meNotice(q); if (recorded(k.name)) speak(k.name); hintLine(k.name); } restock(); save(); return q;
}
function removeThing(q, snapped) { const L = room().items; if (!L.includes(q)) return; if (!snapped) snap();   /* a dragged thing already has its step to go back to */ const g0 = geo(q), k0 = CAT[q.k]; burst(g0.x, g0.y - g0.h * (g0.base - .5), 14, { k: 'dot', col: '#fff6e2', s: 12, v: 240, g: 300 }); if (!CALM && q.k !== 'me' && !k0.art) (H.ghosts ||= []).push({ n: g0.img || k0.img, x: g0.x, y: g0.y, h: g0.h, base: g0.base, f: q.f, c: k0.col ? q.c || COLORS[0] : null, at: H.t }); HFX.delete(q.u); for (const k of L) if (k.on === q.u) { const g = geo(k); k.x = g.x; k.y = max(SPACES[H.id].fy + 14, q.y); k.on = null; k.use = 0; } L.splice(L.indexOf(q), 1); sfx.whoosh(); select(null); restock(); save(); }
const snapIf = q => { if (L_has(q) && H.held !== q && !H.justDragged) snap(); }, L_has = q => room().items.includes(q);
function undoHome() { if (H.held) return sfx.no();   /* a thing is still in the hand */ const s = H.undo.pop(); if (!s) return sfx.no(); undoState(); const was = new Map(room().items.map(q => [q.u, JSON.stringify(q, lean)])); G.rooms[H.id] = JSON.parse(s); for (const q of G.rooms[H.id].items) if (was.get(q.u) !== JSON.stringify(q, lean)) H.act[q.u] = H.t;   /* what came back or changed wobbles */ select(null); sfx.pop(); restock(); save(); }

/* ---------- how the panels move under a finger ---------- */
document.head.append(Object.assign(document.createElement('style'), { textContent: `
.th,.sw,#tabs button,#rooms button{transition:transform .12s,box-shadow .12s,background-color .2s}
.th{transition:transform .14s cubic-bezier(.3,1.6,.5,1),box-shadow .14s}
.th:active{transform:translateY(3px) scale(.95)!important}
.th>:is(img,canvas){transition:transform .18s cubic-bezier(.3,1.8,.5,1)}.th:active>:is(img,canvas){transform:scale(1.12) translateY(-3px)}
.th.lock>:is(img,canvas){filter:saturate(.45) opacity(.75)}
.th b.long{font-size:11.5px;line-height:2.25}
#shelf{-webkit-mask-image:linear-gradient(90deg,transparent,#000 22px,#000 calc(100% - 22px),transparent);mask-image:linear-gradient(90deg,transparent,#000 22px,#000 calc(100% - 22px),transparent);padding-top:3px}
#shelf>*{animation:none}
#shelf.deal>*{animation:dealin .34s cubic-bezier(.3,1.5,.5,1) calc(var(--i,0)*30ms) backwards}
@keyframes dealin{from{opacity:0;transform:translateY(26px) scale(.8)}}
#tabs button[aria-pressed=true],#rooms button[aria-pressed=true]{animation:cpop .34s}
@keyframes cpop{0%{transform:scale(.84)}60%{transform:scale(1.13)}}
.sw{position:relative}.sw[aria-pressed=true]{animation:cpop .34s}
.sw[aria-pressed=true]::after{content:'✓';position:absolute;top:5px;right:5px;width:28px;height:28px;border-radius:50%;background:var(--teal);color:#fff;border:2px solid #fff6e1;font:700 18px/26px sans-serif;text-align:center;animation:cpop .4s}
.cols button,.paint button,#tools .ic{transition:transform .16s cubic-bezier(.3,1.8,.5,1),box-shadow .2s}
.cols button[aria-pressed=true],.paint button[aria-pressed=true]{transform:scale(1.14)}
.cols button:active,.paint button:active{transform:scale(.86)}
#tools .ic:active{transform:scale(.86)}
#deco,#dock{animation:in .28s backwards}
body.drop #bin{animation:fade .18s}
.photo{animation:snap .55s cubic-bezier(.2,1.3,.4,1) .12s backwards}
@keyframes snap{from{opacity:0;transform:scale(1.14) rotate(-3deg)}}
` }));

/* ---------- panels ---------- */
/* the room left behind slides away as the next one appears */
function slideRooms(from, to) {
  const keys = Object.keys(SPACES), way = keys.indexOf(to) > keys.indexOf(from) ? 1 : -1, e = document.createElement('canvas'); e.width = cv.width >> 1; e.height = cv.height >> 1; e.getContext('2d').drawImage(cv, 0, 0, e.width, e.height);
  e.style.cssText = `position:fixed;left:0;top:0;width:${V.w}px;height:${V.h}px;pointer-events:none`; cv.after(e); e.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${way * 9}%) scale(1.03)` }], { duration: 340, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'forwards' }); setTimeout(() => e.remove(), 360);
}
function openHome(id) { if (H.held) { settle(H.held); H.held = null; }   /* a thing still in the hand is put down in its own room */ if (mode === 'home' && id && id !== H.id && !CALM) slideRooms(H.id, id); HFX.clear(); H.ghosts = []; H.openAt = H.t; H.nk = null; H.panTo = null; mode = 'home'; hush(); H.id = id || H.id; tidyRoom(); H.sel = null; H.held = null; H.p = null; H.undo = []; parts = []; CACHE.task = null; badgeCheck(); post(); H.poke = H.t; H.glide = 0;
  const m = room().items.find(o => o.k === 'me'); if (m && abs(m.x - H.x) > half() - 100) H.x = m.x;   /* the child is in view on coming in */
  clampH(); untidy(); homeUI(); hailHome(); if (H.newLook) { H.newLook = 0; setTimeout(() => meCheer('proud'), 1200); } }
function homeUI() {
  const again = !!$('#tray');   /* a change of room: the bars are already there */
  document.body.dataset.mode = 'home'; $('#tl').innerHTML = way('bMap', 'i-map', 'الْمَدِينَةُ');
  $('#ticket').innerHTML = '<nav id="rooms">' + Object.entries(SPACES).map(([k, s]) => `<button data-r="${k}" aria-label="${s.name}" aria-pressed="${k === H.id}">${thumb(s.ic, TABCOL[s.ic])}</button>`).join('') + '</nav>';
  $('#ui').innerHTML = `<div id="tools" hidden></div><div id="deco"><button class="btn" id="bEye">${svg('i-check')} تَمَّ</button>${ic('bUndo', 'i-undo', 'تَرَاجُعٌ')}${ic('bCam', 'i-cam', 'صُورَةٌ')}</div><div id="dock"><button id="bNext" aria-label="نَخْرُجُ إِلَى الْمَدِينَةِ">${nextHTML()}</button><button class="btn soft" id="bDeco">${svg('i-paint')}<b>أُزَيِّنُ بَيْتِي</b></button></div>${sideHTML()}<section id="tray"><nav id="tabs">${TABS.map(([k, n, i]) => `<button data-t="${k}" aria-label="${n}" aria-pressed="${k === H.tab}">${i.startsWith('i-') ? svg(i) : thumb(i, TABCOL[i])}</button>`).join('')}</nav><div id="shelf"></div><p id="bin">${svg('i-bin')}</p></section><div id="ribbon" hidden><p aria-live="polite"></p></div>`;
  $('#tray').hidden = !H.open; document.body.classList.toggle('bare', !H.open); if (H.open) fillShelf(); paintThumbs($('#tabs')); paintThumbs($('#rooms')); measure(); bump(); sideUI(); undoState();
  if (again) document.querySelectorAll('#tray,#dock,#dock>*,#deco,#deco>*').forEach(e => e.getAnimations?.().forEach(a => { if (a.effect.getTiming().iterations !== Infinity) a.finish(); }));
}
/* two ways to be at home: just living in it, or decorating it */
function deco(on) { if (!on && H.mess) murmur(U.tidyAsk); H.open = on; if (on && $('#shelf') && !$('#shelf').children.length) fillShelf(); showTray(on); document.body.classList.toggle('bare', !on); select(null); measure(); clampH(); }
/* the shelf comes up from below and goes down again */
function showTray(on) {
  const t = $('#tray'); if (!t) return; H.trayAnim?.cancel(); H.trayAnim = null;
  if (CALM) return void (t.hidden = !on);
  /* coming out of hiding, the style sheet brings it up by itself; a second movement on top made it jump */
  if (on) { const was = t.hidden; t.hidden = false; if (!was) H.trayAnim = t.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,1.15,.4,1)' }); dealShelf(); }
  else if (!t.hidden) { H.trayAnim = t.animate([{ transform: 'none' }, { transform: 'translateY(105%)' }], { duration: 190, easing: 'ease-in', fill: 'forwards' }); const a = H.trayAnim; after(a, 200, () => { if (H.trayAnim !== a) return; t.hidden = true; a.cancel(); H.trayAnim = null; }); }
}
/* an animation's end, told by the clock too: a tablet that is busy elsewhere may not report it */
function after(a, ms, f) { let done = 0; const go = () => { if (!done) { done = 1; f(); } }; a.onfinish = go; setTimeout(go, ms + 40); }
/* the things on the shelf arrive one after another */
let dealT = 0; function dealShelf() { const s = $('#shelf'); if (!s || CALM) return; [...s.children].forEach((e, i) => e.style.setProperty('--i', min(i, 9))); s.classList.remove('deal'); void s.offsetWidth; s.classList.add('deal'); clearTimeout(dealT); dealT = setTimeout(() => s.classList.remove('deal'), 800); }
const measure = () => { H.tray = $('#tray')?.offsetHeight || 190; document.body.style.setProperty('--tray', H.tray + 'px'); };
/* the little picture of a roof wall: a rounded cap over its niches, as it looks outside */
function roofSwatch(g, base) { g.fillStyle = base; g.fillRect(-150, 80, 300, 140); g.fillStyle = 'rgba(60,28,10,.16)'; g.fillRect(-150, 108, 300, 14); for (let x = -130; x < 150; x += 100) { rr(x, 134, 70, 54, 24); g.fillStyle = shadeHex(base, -.2); g.fill(); rr(x + 9, 181, 52, 5, 2); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); } rr(-160, 70, 320, 40, 16); g.fillStyle = shadeHex(base, .35); g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(122,70,36,.4)'; g.stroke(); }
function swatch(kind, o) { const e = document.createElement('canvas'); e.width = 150; e.height = 108; swap(e, g => { g.scale(.5, .5); if (kind === 'wall') { g.fillStyle = o.base; g.fillRect(0, 0, 300, 216); if (o.fn) { g.fillStyle = tilePat('w' + o.id, 80, o.fn); g.fillRect(0, 0, 300, 216); } else { g.fillStyle = H.id === 'roof' ? '#b5e2ee' : '#a9d3a0'; g.fillRect(0, 0, 300, 216); g.translate(150, 0); H.id === 'roof' ? (o.id === 'lattice' ? paintFence({ ...o, id: 'planks' }, 190, -150, 150) : roofSwatch(g, o.base)) : paintFence(o, 190, -150, 150); } } else { g.translate(150, 0); if (o.k) paintFloor(o, 0, -150, 150, 216); else paintGround(o, 0, -150, 150, 216); } }); return e; }
/* the shelf shows what is free to place, without sliding back to its start */
const restock = () => {
  const s = $('#shelf'); if (!s) return;   /* the things stay where they are; only their marks change */
  s.querySelectorAll('.sw').forEach(b => b.setAttribute('aria-pressed', room()[b.dataset.k] === b.dataset.o));
  s.querySelectorAll('.th').forEach(b => { const k = CAT[b.dataset.id]; if (!k) return; const m = thMarks(k); b.className = m.cls; if (b.tag !== m.tag) { b.tag = m.tag; b.querySelector(':scope>em')?.remove(); b.insertAdjacentHTML('beforeend', m.tag); } });
};
function thMarks(k) {
  const o = owned(k), more = o && k.price >= 0 && !once(k) && !spare(k);
  return { cls: 'th' + (o ? '' : ' lock') + (!o && k.price > G.coins ? ' poor' : '') + (o && once(k) && !spare(k) ? ' used' : ''), tag: more ? `<em>${svg('i-coin')}${ar(another(k))}</em>` : o ? '' : k.price < 0 ? `<em class="gift">${giftFrom(k.id)}</em>` : `<em>${svg('i-coin')}${ar(k.price)}</em>` };
}
function fillShelf() {
  const s = $('#shelf'), fresh = s.dataset.tab !== H.tab; s.dataset.tab = H.tab; if (fresh) setTimeout(dealShelf, 0); s.innerHTML = ''; s.scrollLeft = 0; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === H.tab));
  if (H.tab === 'style') { const sp = SPACES[H.id], r = room(); for (const [kind, list] of [['wall', sp.walls], ['floor', sp.floors]]) { for (const o of list) { const b = document.createElement('button'); b.className = 'sw'; b.setAttribute('aria-pressed', r[kind] === o.id); b.setAttribute('aria-label', kind === 'wall' ? 'جِدَارٌ' : 'أَرْضِيَّةٌ'); b.append(swatch(kind, o)); b.onclick = () => { if (room()[kind] === o.id) return sfx.pop(); snap(); room()[kind] = o.id; sfx.serve(); save(); s.querySelectorAll(`.sw[data-k=${kind}]`).forEach(q => q.setAttribute('aria-pressed', q === b)); }; b.dataset.k = kind; b.dataset.o = o.id; s.append(b); } const i = document.createElement('i'); s.append(i); }
    for (const [key, icon, label] of [['roof', 'b_home', 'لَوْنُ السَّقْفِ'], ]) { const d = document.createElement('div'); d.className = 'paint'; d.innerHTML = `${thumb(icon, G[key])}<span>${COLORS.map(q => `<button style="--c:${q}" data-c="${q}" aria-label="${label}" aria-pressed="${G[key] === q}"></button>`).join('')}</span>`; d.onclick = e => { const q = e.target.dataset.c; if (!q) return; G[key] = q; d.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === q)); sfx.pop(); save(); ready([icon, icon + '_t']).then(() => { const e = G[key] === q && d.isConnected && smallPic(icon, q); if (e) d.firstElementChild.replaceWith(e); }); }; s.append(d); } paintThumbs(s); return; }
  for (const k of [...(H.tab === 'wall' ? loadArt().map(k => CAT['art:' + k]) : []), ...mineFirst(SANDBOX_CATALOG)].filter(q => q.cat === H.tab && (!q.only || owned(q)))) { const b = document.createElement('button'), m = thMarks(k); b.className = m.cls; b.dataset.id = k.id; b.tag = m.tag; b.innerHTML = `${thumb(k.img, shownCol(k))}<b${k.name.replace(/[\u064B-\u0652]/g, '').length > 11 ? ' class="long"' : ''}>${k.name}</b>${m.tag}`; s.append(b); }
  paintThumbs(s);
}
/* recolourable things are shown in a real colour, not white */
const thumb = (n, col) => `<img src="${src(n)}" alt="" draggable="false" decoding="async"${col ? ` data-n="${n}" data-c="${col}"` : ''}>`;
const THUMBS = new Map();   /* each small picture is recoloured once; after that it is copied at once, with no white flash */
function smallPic(n, col) {
  let t = THUMBS.get(n + col);
  if (!t) { const p = pic(n, col); if (!p || !p.width) return null; t = paper(p.width >> 1, p.height >> 1); t.getContext('2d').drawImage(p, 0, 0, t.width, t.height); if (THUMBS.size > 80) THUMBS.delete(THUMBS.keys().next().value); THUMBS.set(n + col, t); }
  const e = paper(t.width, t.height); e.getContext('2d').drawImage(t, 0, 0); e.className = 'thumb'; return e;
}
function paintThumbs(root) { root.querySelectorAll('img[data-n]').forEach(i => { const { n, c: col } = i.dataset, put = () => { const e = smallPic(n, col); if (e) i.replaceWith(e); }; if (THUMBS.has(n + col)) put(); else ready(col ? [n, n + '_t'] : [n]).then(() => later(() => { if (i.isConnected) put(); })); }); }
/* small jobs that can wait: a few milliseconds of them between frames */
const JOBS = []; function later(f) { if (JOBS.push(f) === 1) setTimeout(doJobs, 0); } function doJobs() { const t = performance.now(), k = SPARE; SPARE = 1e9; while (JOBS.length && performance.now() - t < 5) { try { JOBS[0](); } finally { JOBS.shift(); } } SPARE = k; if (JOBS.length) setTimeout(doJobs, 12); }
const shownCol = k => k.art ? null : k.col ? COLORS[(SANDBOX_CATALOG.indexOf(k) * 5) % 9] : null;
const giftFrom = id => { const q = QUESTS.find(q => q.gift.includes(id)); return q ? `<img src="${src('b_' + q.place)}" alt="${PLACE_NAMES[q.place]}">` : ''; };
/* pull a thing up out of the tray to place it, slide sideways to see more, or just tap it */
let pull = null;
document.addEventListener('pointerdown', e => { const b = mode === 'home' && e.target.closest?.('.th'); if (mode === 'home' && e.target.closest?.('#shelf')) cancelAnimationFrame(flung); if (b && !H.held) pull = { b, x: e.clientX, lx: e.clientX, y: e.clientY, id: e.pointerId, sl: $('#shelf').scrollLeft, far: 0 }; });
document.addEventListener('pointermove', e => { if (!pull || e.pointerId !== pull.id) { if (H.held && H.p?.fresh && mode === 'home') H_IN.move(e); return; } const dx = e.clientX - pull.x, dy = e.clientY - pull.y; pull.far = max(pull.far, hypot(dx, dy)); if (dy < -16 && -dy > abs(dx) * .8 && owned(CAT[pull.b.dataset.id]) && spare(CAT[pull.b.dataset.id])) { const id = pull.b.dataset.id; pull = null; addThing(id, e); } else if (dy < -16 && -dy > abs(dx) * .8) { const id = pull.b.dataset.id; pull = null; pickThing(id);   /* locked or already in the room: it answers, as a tap does */ } else if (pull.far > 6) { $('#shelf').scrollLeft = pull.sl - dx; pull.v = pull.lx - e.clientX; pull.at = performance.now(); } if (pull) pull.lx = e.clientX; });
const pullUp = e => { if (pull && e.pointerId === pull.id) { const p = pull; pull = null; if (p.far < 16 && e.type === 'pointerup') pickThing(p.b.dataset.id); else if (p.v && performance.now() - p.at < 80) flingShelf(p.v); } else if (H.held && H.p?.fresh) H_IN.up(e); };
document.addEventListener('pointerup', pullUp); document.addEventListener('pointercancel', pullUp);
/* a keyboard or a switch presses a thing in the tray without any finger */
document.addEventListener('click', e => { const b = mode === 'home' && !e.detail && e.target.closest?.('.th'); if (b) pickThing(b.dataset.id); });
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
  H.sel = q; toolsLater(); if (!t) return; const shown = !t.hidden && !H.toolAnim; H.toolAnim?.cancel(); H.toolAnim = null; t.style.pointerEvents = '';
  if (!q) { if (CALM || t.hidden) t.hidden = true; else { t.style.pointerEvents = 'none'; H.toolAnim = t.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(18px) scale(.94)' }], { duration: 150, easing: 'ease-in', fill: 'forwards' }); const a = H.toolAnim; after(a, 150, () => { if (H.toolAnim !== a) return; t.hidden = true; a.cancel(); H.toolAnim = null; }); } return; }
  const k = CAT[q.k]; t.hidden = false; if (shown && !CALM) t.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 220 }); requestAnimationFrame(() => t.classList.toggle('up', !H.open ? false : geo(q).y * hs() > V.h - H.tray - t.offsetHeight - (V.w >= 700 && V.w < 940 && V.h > 520 ? 92 : 20)));   /* the buttons never sit on the thing they change */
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
  if (H.snapping) return; H.snapping = 1; sfx.ding(); const f = document.createElement('div'); f.id = 'flash'; document.body.append(f); setTimeout(() => f.remove(), 600);
  setTimeout(snapPhoto, 60);   /* the flash is on the screen before the slow work of saving starts */
}
function snapPhoto() {
  H.snapping = 0; if (mode !== 'home') return;
  const e = document.createElement('canvas'); e.width = 1240; e.height = 760; const keep = H.sel, keepX = H.x; H.sel = null; H.cheese = 1; let url = null; try { swap(e, g => { g.translate(620, 0); drawRoom(G.sky === 'night', true); }); url = e.toDataURL('image/jpeg', .92); } catch (x) {} H.cheese = 0; H.sel = keep; H.x = keepX; H.nk = null; delete CACHE.homep;
  if (url) sheet(`<h2>${SPACES[H.id].name}</h2><img class="photo" src="${url}" alt="${SPACES[H.id].name}">${window.TOWN_SOLO ? '' : `<div class="row"><a class="btn" download="my-room.jpg" href="${url}">حِفْظُ الصُّورَةِ</a></div>`}`); else (hintLine('حِفْظُ الصُّوَرِ يَعْمَلُ عِنْدَمَا تَكُونُ اللُّعْبَةُ عَلَى الْمَوْقِعِ.'), speak('حِفْظُ الصُّوَرِ يَعْمَلُ عِنْدَمَا تَكُونُ اللُّعْبَةُ عَلَى الْمَوْقِعِ.'));
}
let flung = 0;
function flingShelf(v) {   /* by the clock, so it goes as far on a tablet that draws half as often */
  cancelAnimationFrame(flung); let was = performance.now();
  const go = f => { const s = $('#shelf'); if (!s || pull || abs(v) < 2 || mode !== 'home') return; s.scrollLeft += v * f; v *= Math.pow(.92, f); flung = requestAnimationFrame(now => { const g = clamp((now - was) / 16.7, 0, 4); was = max(was, now); go(g); }); };
  go(1);
}
