/* Core: view, pictures, sound, voice, particles, saved progress. Shared by the map, the helping tasks and the home.
   Task scenes use a 760x760 box (x -380..380, y 0..760) that is always fully visible; scenes bleed past it. */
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
let CALM = matchMedia('(prefers-reduced-motion:reduce)').matches || !!Me.pref.calm;
const DIR = 'assets/town/2d/';

/* ---------- view ---------- */
const cv = $('#cv'); let c = cv.getContext('2d');
const swap = (e, fn) => { const keep = c; c = e.getContext('2d'); try { fn(c); } finally { c = keep; } };
const V = { w: 0, h: 0, s: 1, ox: 0, oy: 0, L: 0, R: 0, T: 0, B: 0, wide: true, short: false };
/* sharpness: full on fast devices; it steps down by itself when frames come late (grown-ups can fix it in the settings) */
const QUAL = { k: max(.85, +sessionStorage.getItem('friends_sharp') || 1), sum: 0, n: 0, bad: 0, good: 0 };
const sharp = () => { const p = Me.pref.pic; return p === 1 ? 1 : p === 2 ? .6 : QUAL.k; };
/* a new sharpness waits until nothing is moving: resizing the picture would be seen */
function pace(gap) {
  if (QUAL.next && !me.path && !pan) { QUAL.k = QUAL.next; QUAL.next = 0; try { sessionStorage.setItem('friends_sharp', QUAL.k); } catch (e) {} layout(); CACHE = {}; }
  if (gap > 80 || loading || Me.pref.pic) return;   /* a single pause, or pictures arriving, says nothing about the tablet */
  QUAL.sum += gap; QUAL.low = min(QUAL.low || 999, gap); if (++QUAL.n < 80) return; const a = QUAL.sum / QUAL.n, low = QUAL.low; QUAL.sum = QUAL.n = QUAL.low = 0;
  QUAL.bad = a > 24 && !(low > 30) ? QUAL.bad + 1 : 0; QUAL.good = a < 18 ? QUAL.good + 1 : 0;   /* a steady 30 a second is power saving, not a slow tablet */
  const next = QUAL.bad > 2 ? max(.85, QUAL.k * .85) : QUAL.good > 6 ? min(1, QUAL.k / .85) : QUAL.k;
  if (next !== QUAL.k) { QUAL.next = next; QUAL.bad = QUAL.good = 0; }
}
/* the notch and the home bar, as the browser reports them */
const SAFE = document.body.appendChild(document.createElement('i')); SAFE.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
function layout() {
  const d = max(.75, min(devicePixelRatio || 1, 2) * sharp()), w = innerWidth, h = innerHeight, cs = getComputedStyle(SAFE), st = parseFloat(cs.paddingTop) || 0, sb = parseFloat(cs.paddingBottom) || 0, key = [w, h, d, st, sb].join();
  if (V.key === key) return; V.key = key; V.fresh = 1;
  cv.width = Math.round(w * d); cv.height = Math.round(h * d); c.imageSmoothingQuality = 'high';
  const short = h < 520 && w > h, top = (short ? 56 : 78) + st, bot = (short ? 52 : w < 700 ? 96 : 92) + sb;
  const s = min((h - top - bot) / 760, w / 760);
  Object.assign(V, { w, h, d: cv.width / w, s, short, wide: w > h, ox: w / 2, oy: top + (h - top - bot - 760 * s) / 2 });
  V.L = -w / 2 / s; V.R = -V.L; V.T = -V.oy / s; V.B = (h - V.oy) / s;
}
addEventListener('resize', layout); layout();
const toWorld = e => ({ x: (e.clientX - V.ox) / V.s, y: (e.clientY - V.oy) / V.s });

/* ---------- pictures: loaded on first use. 's/name' is one of the drawings in assets/drawings ---------- */
const NONE = { width: 0, height: 0, complete: false }; let SPARE = 1e9; /* how many costly pictures may still be made in this frame */
const bytes = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
const meURL = (n, fresh) => { if (fresh || !URLS[n]) { const o = n === 'mesleep' ? { crop: '56 20 208 208', eyes: 'happy' } : { crop: n === 'me' ? '' : 'bust' }; URLS[n] = 'data:image/svg+xml,' + encodeURIComponent(Me.st ? Me.svg(o) : avatarSVG({ g: 'girl', ...AVATAR_START.girl }, n === 'mesleep' ? o : {})); } return URLS[n]; };
const IMG = {}, URLS = {}; let loading = 0, PICS = 0;   /* PICS: how many pictures have arrived */
/* the child's character in a pose: a painted body with a blank head (assets/drawings/pose_boy_* and pose_girl_*), its shirt, trousers and shoes
   given the colours of what the child is wearing, and the child's own head on top. For each body: the middle of its neck (not of the
   painted head, which leans forward), the bottom of the painted head, the head height. */
const MEBODY = {
  boy: { sit: [107, 140, 135], tea: [86, 145, 140], read: [87, 146, 141], pet: [139, 146, 140], kick: [131, 138, 133], water: [91, 146, 140], play: [145, 147, 142] },
  girl: { sit: [108, 140, 135], tea: [87, 147, 142], read: [85, 148, 143], pet: [138, 148, 143], kick: [128, 136, 131], water: [91, 143, 138], play: [144, 145, 140] },
};
/* a head leans a little towards what the child is doing */
const METILT = { read: .04, pet: -.08, water: .09, play: -.06 };
/* the movement drawings (assets/drawings/mv_boy_<sheet>_<n>.webp), in pairs that are shown in turn: neck, bottom and height of the head */
const ME_MOVES = { boy: {
  1: [[129,134,134],[125,134,134],[73,136,136],[44,140,140],[113,134,134],[127,134,134],[141,134,134],[131,133,133]],
  2: [[63,135,135],[62,135,135],[132,138,138],[115,133,133],[137,131,131],[98,132,132],[96,137,137],[97,137,137]],
  3: [[85,138,138],[93,137,137],[63,133,133],[139,134,134],[78,136,136],[78,137,137],[96,134,134],[93,135,135]],
  4: [[99,133,133],[98,134,134],[159,138,138],[163,138,138],[82,136,136],[80,136,136],[145,134,134],[143,135,135]],
  5: [[81,139,139],[84,138,138],[84,139,139],[114,140,140],[87,139,139],[93,139,139],[98,139,139],[159,139,139]],
  6: [[152,139,139],[98,139,139],[92,139,139],[93,139,139],[158,138,138],[148,139,139],[135,134,134],[142,132,132]],
  7: [[91,140,140],[89,140,140],[84,140,140],[129,140,140],[102,134,134],[98,133,133],[92,132,132],[95,132,132]],
  8: [[143,134,134],[131,135,135],[141,133,133],[129,128,128],[99,132,132],[97,132,132],[154,140,140],[150,141,141]],
} };
/* where the head leans out over a shoulder it goes where it was drawn (and covers what it hid): how far that is from the neck */
const ME_LEAN = { boy: { mv_1_3: [51, 143, 61, 144], mv_3_0: [90, 141, 79, 141], mv_3_1: [85, 141, 74, 141], mv_3_2: [63, 135, 65, 146], mv_8_3: [129, 140, 129, 148] } };   /* [chin x, chin y, collar x, collar y] */
/* hands and necks take the face's colour, a whole patch at a time (pixel by pixel they came out blotchy). A patch that is
   mostly brown (a box, a broom, a date) is left as it was painted. */
function meSkin(d, w, h) {
  const like = i => d[i + 3] > 120 && d[i] > 140 && d[i + 1] > 80 && d[i] > d[i + 1] * 1.08 && d[i] < d[i + 1] * 1.75 && d[i + 2] > d[i] * .36, seen = new Uint8Array(w * h), skin = [];
  for (let p = 0; p < w * h; p++) {
    if (seen[p] || !like(p * 4)) continue;
    const st = [p], all = []; seen[p] = 1; let peach = 0;
    while (st.length) { const t = st.pop(), i = t * 4; all.push(t); if (d[i] > 185 && d[i + 2] > d[i] * .6) peach++; for (const u of [t % w ? t - 1 : -1, t % w < w - 1 ? t + 1 : -1, t - w, t + w]) if (u >= 0 && u < w * h && !seen[u] && like(u * 4)) { seen[u] = 1; st.push(u); } }
    if (peach > all.length * .45) skin.push(...all);
  }
  return skin;
}
/* the girl's own, in a long skirt (drawn larger): the same movements in the same order */
ME_MOVES.girl = {
  1: [[196,206,206], [190,205,205], [113,209,209], [65,215,215], [169,205,205], [191,204,204], [214,205,205], [198,205,205]],
  2: [[112,207,207], [115,207,207], [202,211,211], [177,204,204], [212,201,201], [156,201,201], [147,210,210], [151,210,210]],
  3: [[159,212,212], [135,211,211], [115,204,204], [214,205,205], [113,208,208], [124,211,211], [145,207,207], [144,207,207]],
  4: [[150,206,206], [148,206,206], [237,212,212], [247,211,211], [138,208,208], [132,209,209], [217,206,206], [218,207,207]],
  5: [[149,213,213], [148,212,212], [158,214,214], [189,214,214], [148,214,214], [150,213,213], [176,212,212], [243,213,213]],
  6: [[235,214,214], [155,214,214], [161,212,212], [158,212,212], [233,213,213], [219,213,213], [206,205,205], [217,204,204]],
  7: [[138,215,215], [136,215,215], [126,216,216], [200,216,216], [151,206,206], [146,205,205], [140,202,202], [144,202,202]],
  8: [[218,207,207], [197,207,207], [216,205,205], [196,197,197], [145,202,202], [149,203,203], [233,217,217], [233,216,216]],
};
/* the leaning necks are the same poses: measured from the neck, at the drawing's size */
ME_LEAN.girl = Object.fromEntries(Object.entries(ME_LEAN.boy).map(([k, v]) => { const [, i, n] = k.split('_'), [bx, by, bh] = ME_MOVES.boy[i][n], [gx, gy, gh] = ME_MOVES.girl[i][n], f = gh / bh; return [k, v.map((q, j) => (j % 2 ? gy : gx) + (q - (j % 2 ? by : bx)) * f)]; }));
/* a skirt or a long dress moves as the girl's drawings; trousers as the other set */
const meSet = () => Me.st.g === 'girl' && (Me.st.wear.bottom === 'skirt' || AVATAR_LONG.includes(Me.st.wear.top)) ? 'girl' : 'boy';
const mePoses = () => !!(Me.st && MEBODY[Me.st.g]);
const picture = u => new Promise((r, no) => { const i = new Image(); i.onload = () => r(i); i.onerror = no; i.src = u; });
const paper = (w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q; };
/* the main colour of one piece of clothing: the middle one of its pixels that are not outline */
async function clothCol(name) {
  const a = window.AVATAR_ART[Me.st.g][name]; if (!a) return null;
  const q = paper(48, 48), g = q.getContext('2d', { willReadFrequently: true }); g.drawImage(await picture(a[4]), 0, 0, 48, 48);
  const d = g.getImageData(0, 0, 48, 48).data, L = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 150) L.push([d[i], d[i + 1], d[i + 2]]);
  return L.length ? L.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2])[L.length >> 1] : null;
}
let ME_SET = null;
/* long hair was painted over a light collar and carries a pale fringe: trimmed below the chin (a scarf or headdress is left alone) */
function meFaceSet() {
  return ME_SET ||= meFaces('60 0 200 240').then(all => all.map(head => {
    if (Me.st.wear.head) return head;
    const face = paper(head.width, head.height), g = face.getContext('2d', { willReadFrequently: true }); g.drawImage(head, 0, 0);
    const y0 = 178 * head.height / 240 | 0, fd = g.getImageData(0, y0, face.width, face.height - y0), p = fd.data;
    for (let i = 0; i < p.length; i += 4) if (p[i] > 170 && p[i + 1] > 140 && p[i + 2] > 115) p[i + 3] = 0;
    g.putImageData(fd, 0, y0); return plainCopy(face);
  })).catch(e => { ME_SET = null; throw e; });
}
/* a canvas that was read from is slow to draw from: what is drawn every frame is copied to a plain one */
const plainCopy = q => { const o = paper(q.width, q.height); o.getContext('2d').drawImage(q, 0, 0); q.width = q.height = 0; return o; };
/* the drawings are small for a big screen: the body is made twice as big, and its edges and black lines made crisp again */
function meCrisp(q) {
  const o = paper(q.width * 2, q.height * 2), g = o.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(q, 0, 0, o.width, o.height);
  const id = g.getImageData(0, 0, o.width, o.height), d = id.data, was = d.slice(), W = o.width * 4;
  for (let i = W + 4; i < d.length - W - 4; i += 4) {
    if (!was[i + 3]) continue;
    if (was[i + 3] > 245 && was[i - 1] > 245 && was[i + 7] > 245 && was[i - W + 3] > 245 && was[i + W + 3] > 245) for (let k = 0; k < 3; k++) d[i + k] = was[i + k] * 2.4 - (was[i + k - 4] + was[i + k + 4] + was[i + k - W] + was[i + k + W]) * .35;
    d[i + 3] = (was[i + 3] - 128) * 1.7 + 128;
  }
  g.putImageData(id, 0, 0); const p = plainCopy(o); p.z = 2; return p;
}
let meQ = Promise.resolve(); const meTurn = () => meQ = meQ.then(() => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))));
const WAS = {};   /* the child's pictures in the old clothes, shown until the new ones are made */
async function mePoseInto(q, pose) {
  const g = Me.st.g, w = Me.st.wear, mv = pose.startsWith('mv_') && pose.split('_'), [hx, hb, hh] = mv ? ME_MOVES[meSet()][mv[1]][mv[2]] : MEBODY[g][pose], s = .93 * hh / 122;   /* 122: the avatar's head, in its own units */
  const [body, heads, top, low, shoe] = await Promise.all([picture(mv ? `assets/drawings/mv_${meSet()}_${mv[1]}_${mv[2]}.webp` : `assets/drawings/pose_${g}_${pose}.webp`), meFaceSet(), clothCol(w.top), clothCol(AVATAR_LONG.includes(w.top) ? w.top : w.bottom), clothCol(w.shoes)]);
  await meTurn();   /* one figure is built in a frame, so the screen does not stop */
  const px = 60, py = 70; q.width = body.width + px * 2; q.height = body.height + py; q.bodyH = body.height;
  const head = heads[0];
  /* the face's own skin colour, so that neck and hands match it */
  const probe = paper(1, 1).getContext('2d', { willReadFrequently: true }); probe.drawImage(head, 100 * head.width / 200, 140 * head.height / 240, 1, 1, 0, 0, 1, 1);
  const skin = [...probe.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  const o = paper(body.width, body.height), og = o.getContext('2d', { willReadFrequently: true }); og.drawImage(body, 0, 0);
  const id = og.getImageData(0, 0, o.width, o.height), d = id.data, cloth = i => d[i + 3] > 200 && d[i + 2] > d[i] * 1.4 && d[i + 2] > d[i + 1] * 1.2;
  /* where the collar is, under the middle of the neck: the head is set just above it, the same on every body */
  const dips = [];
  for (let x = hx - 8; x <= hx + 8; x += 2) for (let y = hb - 25; y < hb + 40; y++) if (cloth((y * o.width + x) * 4)) { dips.push(y); break; }
  const dip = dips.length ? dips.sort((a, b) => a - b)[dips.length >> 1] : hb + 9, collar = dip > hb + 22 || dip < hb - 6 ? hb + 9 : dip, chin = collar - 11;
  /* what is left of the painted neck above the collar goes (it left pale specks): the neck drawn behind takes its place */
  const lean = mv && ME_LEAN[meSet()][pose];
  if (!lean) for (let y = max(0, hb - 30); y < collar + 2; y++) for (let x = max(0, hx - 34); x < min(o.width, hx + 34); x++) { const i = (y * o.width + x) * 4; if (!(d[i + 2] > d[i] * 1.12) && !(mv && !(d[i] > 185 && d[i + 1] > 125 && d[i + 2] > 95))) d[i + 3] = 0; }   /* in the movements, things held near the chin stay */
  for (const p of meSkin(d, o.width, o.height)) { const i = p * 4, f = d[i] / 238; for (let k = 0; k < 3; k++) d[i + k] = min(255, skin[k] * f); d[i + 3] = d[i + 3] || 0; }
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gr = d[i + 1], b = d[i + 2]; let col, f;
    if (b > r * 1.6 && b > gr * 1.4) { col = top; f = b / (mv ? 232 : 175); } else if (r > gr * 1.8 && b > gr * 1.8) { col = low; f = max(r, b) / 215; } else if (max(r, gr, b) - min(r, gr, b) < 22 && r > 45 && r < 150) { col = shoe; f = r / 90; }
    if (col) for (let k = 0; k < 3; k++) d[i + k] = min(255, col[k] * f);
  }
  og.putImageData(id, 0, 0);
  await meTurn();   /* the recolouring and the sharpening are each given their own frame */
  const c2 = q.getContext('2d');
  /* long hair was painted over a light collar and carries a pale fringe: trimmed below the chin (a scarf or headdress is left alone) */
  const cut = heads;
  /* the neck lies behind the collar */
  const nx = lean ? lean[0] : hx, ny = lean ? lean[1] : chin;
  if (!lean) { c2.fillStyle = `rgb(${skin.map(v => v * .86 | 0)})`; c2.strokeStyle = '#5a2f1c'; c2.lineWidth = 2.5; c2.beginPath(); c2.roundRect(px + hx - 17 * s, py + chin - 30 * s, 34 * s, 46 * s, 9 * s); c2.fill(); c2.stroke(); }
  else { c2.lineCap = 'round'; const neck = (width, colour) => { c2.strokeStyle = colour; c2.lineWidth = width; c2.beginPath(); c2.moveTo(px + lean[0], py + lean[1] - 14); c2.lineTo(px + lean[2], py + lean[3]); c2.stroke(); }; neck(27 * s + 2.4, '#6b4030'); neck(27 * s, `rgb(${skin.map(v => v * .86 | 0)})`); }
  c2.drawImage(o, px, py);
  const under = hh > 180 ? q : meCrisp(q);   /* the larger drawings are sharp as they are */
  /* the lowest painted row is where the feet (or the seat) touch the floor */
  let foot = o.height - 1; rows: for (; foot > 0; foot--) for (let x = 0; x < o.width; x++) if (d[(foot * o.width + x) * 4 + 3] > 140) break rows;
  q.parts = { body: under, heads: cut, s, pivot: [px + nx, py + ny], foot: py + foot + 1 };
  c2.translate(px + nx, py + ny); c2.rotate(METILT[pose] || 0); c2.drawImage(cut[0], -100 * s, -172 * s, 200 * s, 240 * s);
}
function mePose(n) {
  /* only the movements seen lately are kept */
  if (n.startsWith('mepose_mv_')) { const old = Object.keys(IMG).filter(k => k.startsWith('mepose_mv_')).sort((a, b) => IMG[a].use - IMG[b].use); while (old.length > 19) delete IMG[old.shift()]; }
  const q = IMG[n] = paper(0, 0); q.use = NOWT; loading++;
  const end = () => { q.fin = 1; loading--; q.dispatchEvent(new Event('fin')); };
  mePoseInto(q, n.slice(7)).then(() => { q.ok = 1; q.at = performance.now(); delete WAS[n]; end(); }, () => { end(); setTimeout(() => { if (IMG[n] === q) delete IMG[n]; }, 5000); });
  return WAS[n] || NONE;
}
const src = n => n.startsWith('art:') ? URLS[n] ??= localStorage.getItem('coloring_art_wall_' + n.slice(4)) || '' : /^me(bust|sleep)?$/.test(n) ? meURL(n) : window.PACK?.has(n) ? PACK.src(n) : n.startsWith('s/') ? `assets/drawings/${n.slice(2)}.webp` : n.startsWith('c/') ? `assets/cooking/2d/${n.slice(2)}.webp` : `${DIR}${n}.webp`;
/* a picture counts as there only when it is unpacked, so drawing it never holds up a frame */
const WEB = location.protocol.startsWith('http') && !!window.createImageBitmap, SMALL = min(innerWidth, innerHeight) * min(devicePixelRatio || 1, 2) < 1000; const BIGB = /^b_/; let HELD = 0;
function im(n) {
  let i = IMG[n]; if (i) { i.use = NOWT; return i.bmp || (i.ok ? i : WAS[n] || NONE); } if (n.startsWith('mepose_')) return mePose(n); i = IMG[n] = new Image(); i.decoding = 'async'; i.use = NOWT; loading++;
  const end = () => { if (i.fin) return; i.fin = 1; loading--; PICS++; i.dispatchEvent(new Event('fin')); }, plain = () => { const u = src(n); if (u) i.src = u; else end(); };
  /* online a picture is unpacked beside the game into a bitmap that is ready to draw */
  const go = async () => { if (!WEB || n.startsWith('art:') || /^me(bust|sleep)?$/.test(n)) return plain(); try {
    const f = window.PACK?.has(n) ? PACK.blob(n) : await fetch(src(n)).then(r => r.ok ? r.blob() : Promise.reject()), b = await (SMALL && BIGB.test(n) ? createImageBitmap(f, { resizeWidth: 620, resizeQuality: 'medium' }) : createImageBitmap(f));
    b.at = performance.now(); if (IMG[n] !== i) { b.close(); return end(); } i.bmp = b; i.ok = 1; HELD += b.width * b.height * 4; end(); if (HELD > (SMALL ? 14e7 : 24e7)) setTimeout(tidyPics, 0); } catch (e) { window.PACK?.has(n) || i.fin ? plain() : end(); } };
  /* a picture that failed (weak network) is asked for again later, not lost for the whole visit */
  i.addEventListener('fin', () => setTimeout(() => { if (IMG[n] === i && !i.ok) delete IMG[n]; }, 5000), { once: true });
  i.onload = () => { const ok = () => { if (!i.ok) { i.ok = 1; i.at = performance.now(); } end(); }; i.decode ? i.decode().then(ok, ok) : ok(); setTimeout(ok, 1500); }; i.onerror = end; window.PACK?.has(n) ? PACK.need(n).then(go, end) : go(); return i.ok ? i : NONE;
}
let NOWT = performance.now(); const dropPic = n => { const i = IMG[n]; if (!i) return; delete IMG[n]; if (i.bmp) { HELD -= i.bmp.width * i.bmp.height * 4; i.bmp.close(); } };
/* when many pictures are held, those not seen for a while make room */
function tidyPics() { const lim = SMALL ? 1e8 : 18e7; for (const [n] of Object.entries(IMG).filter(([, i]) => i.bmp && NOWT - i.use > 2e4).sort((a, b) => a[1].use - b[1].use)) { if (HELD < lim) break; dropPic(n); } }
const ready = names => Promise.all(names.map(n => { im(n); const i = IMG[n]; return i.fin || i.ok ? 0 : new Promise(r => i.addEventListener('fin', r)); }));
/* recolour: the picture's colour layer (name_t) is multiplied by the chosen colour */
const TINTS = new Map();
function pic(n, col) {
  const b = im(n); if (!col) return b; const m = im(n + '_t'), key = n + col; if (TINTS.has(key)) return TINTS.get(key);
  if (b.width && !m.width && IMG[n + '_t'].fin) return b; if (!b.width || !m.width || SPARE < 1) return null; SPARE--; const mk = () => { const q = document.createElement('canvas'); q.width = b.width; q.height = b.height; return q; }, a = mk(), l = mk(), g = a.getContext('2d'), h = l.getContext('2d');
  h.drawImage(m, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = col; h.fillRect(0, 0, l.width, l.height); g.drawImage(b, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(l, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(b, 0, 0); l.width = l.height = 0;   /* a tablet has little room for canvases */
  if (TINTS.size > 90) TINTS.delete(TINTS.keys().next().value); TINTS.set(key, a); return a;
}
/* x,y is the anchor point (ax,ay as fractions of the picture); w is the drawn width, or h the height */
function spr(n, x, y, w, o = {}) {
  const i = pic(n, o.c); if (!i || !i.width) return; if (o.h) w = o.h * i.width / i.height; const h = w * i.height / i.width;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * (o.sx ?? 1), o.sy ?? 1); if (o.a != null) c.globalAlpha *= o.a;
  const m = c.getTransform(); c.drawImage(mip(i, hypot(m.a, m.b) * w / i.width), -w * (o.ax ?? .5), -h * (o.ay ?? .5), w, h); c.restore();
}
/* a big picture shown below half size is drawn from a half copy, so its black lines do not shimmer */
const mip = (i, k) => k < .5 && i.width > 256 ? i.half ||= meHalf(i) : i;
const ratio = n => { const i = im(n); return i.width ? i.height / i.width : 1; };
const ell = (x, y, rx, ry, r = 0) => { c.beginPath(); c.ellipse(x, y, max(0, rx), max(0, ry), r, 0, TAU); };
function shadow(x, y, rx, ry, a = .34) {
  const k = c.globalAlpha; c.globalAlpha = k * min(1, a); c.drawImage(soft('60,28,10', .2, .6), x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = k;
}
/* soft round spots are painted once and stretched */
const SPOTS = {};
function soft(rgb, from = 0, mid = 0) { const key = rgb + from; let e = SPOTS[key]; if (e) return e; e = SPOTS[key] = document.createElement('canvas'); e.width = e.height = 128; const g = e.getContext('2d'), r = g.createRadialGradient(64, 64, 64 * from, 64, 64, 64); r.addColorStop(0, `rgb(${rgb})`); if (mid) r.addColorStop(mid, `rgba(${rgb},${mid})`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return e; }
function glow(x, y, r, rgb, a) { const k = c.globalAlpha; c.globalAlpha = k * clamp(a); c.drawImage(soft(rgb), x - r, y - r, r * 2, r * 2); c.globalAlpha = k; }
function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function star(x, y, r, rot = 0) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - PI / 2 + i * PI / 5, q = i % 2 ? r * .5 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); }
function label(t, x, y, size, col = '#4a2b1a', halo = '#fff6e1') {
  c.save(); c.font = `700 ${size}px Marhey,'Baloo Bhaijaan 2',sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.lineJoin = 'round';
  if (halo) { c.strokeStyle = halo; c.lineWidth = size * .28; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y); c.restore();
}

/* ---------- particles ---------- */
let parts = [];
const add = p => { if (parts.length < 420) parts.push(Object.assign({ vx: 0, vy: 0, g: 0, t: 0, life: 1, s: 10, r: 0, vr: 0, k: 'dot', col: '#fff' }, p)); };
function burst(x, y, n, o = {}) { if (CALM) n = n / 3 | 0; for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.4, 1) * (o.v || 380); add({ x, y, vx: cos(a) * v, vy: sin(a) * v - (o.up ?? 120), g: o.g ?? 900, life: rnd(.5, 1.1), s: rnd(.6, 1.2) * (o.s || 16), r: rnd(0, 6), vr: rnd(-8, 8), k: o.k || 'star', col: Array.isArray(o.col) ? pick(o.col) : o.col || '#ffc93c' }); } }
const steam = (x, y, s = 40) => add({ k: 'steam', x: x + rnd(-1, 1) * s, y, vx: rnd(-8, 8), vy: rnd(-90, -55), life: rnd(1.2, 2), s: s * rnd(.6, 1.1), r: rnd(0, 6) });
function confetti() { for (let i = 0; i < (CALM ? 25 : 150); i++) add({ k: 'conf', x: rnd(V.L, V.R), y: V.T - rnd(10, 500), vx: rnd(-50, 50), vy: rnd(200, 380), life: rnd(3, 5), s: rnd(12, 22), r: rnd(0, 6), vr: rnd(-7, 7), col: pick(['#d3553c', '#2c8780', '#f2ab2e', '#fff3d6', '#e58aa5']) }); }
const say2 = (t, x, y, col = '#d3553c') => { parts = parts.filter(p => p.k !== 'txt'); add({ k: 'txt', txt: t, x, y, vy: -70, life: 1.3, s: 46, col }); };
function stepParts(dt) { for (const p of parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.floor != null && p.y > p.floor) p.t = 9e9; } parts = parts.filter(p => p.t < p.life); }
function drawParts() {
  for (const p of parts) {
    const f = p.t / p.life, a = clamp((1 - f) * 2.5); c.save(); c.globalAlpha = a; c.fillStyle = p.col;
    if (p.k === 'txt') { const s = back(min(1, p.t * 5)); label(p.txt, p.x, p.y, p.s * s + .1, p.col); }
    else if (p.k === 'steam') { const s = p.s * (.6 + f); c.globalAlpha = 1; glow(p.x, p.y, s, '255,255,255', sin(f * PI) * .3); }
    else if (p.k === 'bub') { ell(p.x, p.y, p.s, p.s); c.fillStyle = 'rgba(235,250,255,.4)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.5; c.stroke(); ell(p.x - p.s * .35, p.y - p.s * .35, p.s * .2, p.s * .2); c.fillStyle = '#fff'; c.fill(); }
    else if (p.k === 'heart') { const s = p.s; c.translate(p.x + sin(p.t * 5) * 8, p.y); c.beginPath(); c.moveTo(0, s * .8); c.bezierCurveTo(-s * 1.3, -s * .1, -s * .6, -s, 0, -s * .3); c.bezierCurveTo(s * .6, -s, s * 1.3, -s * .1, 0, s * .8); c.fill(); }
    else if (p.k === 'conf') { c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, cos(p.r * 1.7)); c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); }
    else if (p.k === 'star') { star(p.x, p.y, p.s, p.r); c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(120,60,10,.45)'; c.stroke(); }
    else if (p.k === 'drop') { ell(p.x, p.y, p.s * .5, p.s, Math.atan2(-p.vx, p.vy)); c.fill(); }
    else if (p.k === 'spr') { spr(p.n, p.x, p.y, p.s, { rot: p.r }); }
    else { ell(p.x, p.y, p.s, p.s); c.fill(); }
    c.restore();
  }
}

/* ---------- pointing hand for wordless demos ---------- */
const HANDS = {};   /* painted once: a blurred shadow is slow to draw every frame */
function hand(x, y, down) {
  let q = HANDS[+!!down]; if (!q) { q = HANDS[+!!down] = document.createElement('canvas'); q.width = 440; q.height = 480; swap(q, g => { g.scale(2, 2); paintHand(80, 60, down); }); }
  c.drawImage(q, x - 80, y - 60, 220, 240);
}
function paintHand(x, y, down) {
  c.save(); c.translate(x, y); c.rotate(-.3); const k = down ? .92 : 1.06; c.scale(k, k);
  if (down) { ell(0, 0, 30, 30); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 7; c.stroke(); }
  c.beginPath(); c.moveTo(-13, 6); c.quadraticCurveTo(0, -14, 13, 6); c.lineTo(13, 50); c.quadraticCurveTo(26, 42, 34, 54); c.quadraticCurveTo(46, 48, 52, 62); c.quadraticCurveTo(66, 60, 66, 78); c.lineTo(62, 112); c.quadraticCurveTo(56, 136, 30, 136); c.lineTo(6, 136); c.quadraticCurveTo(-12, 134, -22, 114); c.lineTo(-42, 82); c.quadraticCurveTo(-38, 66, -22, 76); c.lineTo(-13, 86); c.closePath();
  c.shadowColor = 'rgba(60,28,10,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 7; c.fillStyle = '#fffaf0'; c.fill(); c.shadowColor = 'transparent'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#4a2b1a'; c.stroke(); c.restore();
}

/* ---------- sound: clips in sounds.js, mixed gently and lowered while a voice speaks ---------- */
let vo = null;
const S = { on: localStorage.getItem('friends_sound_v1') !== '0', ctx: null, amb: {}, buf: {}, asked: {}, out: null };
function audio() {
  try {
    if (!S.ctx) {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';   /* heard with the ringer switch off, as the voices are */
      S.ctx = new (window.AudioContext || window.webkitAudioContext)(); const k = S.ctx.createDynamicsCompressor(); k.threshold.value = -9; k.knee.value = 6; k.ratio.value = 4; k.attack.value = .004; k.release.value = .18;
      S.out = S.ctx.createGain(); S.out.connect(k).connect(S.ctx.destination);
      unpackSfx();
    }
    if (S.ctx.state !== 'running') S.ctx.resume().catch(() => {});
  } catch (e) {}
}
/* a finger lifting is what the tablet accepts as leave to make sound */
addEventListener('pointerup', () => audio(), true);
/* the clips are unpacked a few at a time; one that is wanted now goes first */
function sfxOne(n) { const q = window.COOK_SFX?.[n]; if (!q || S.asked[n] || !S.ctx) return; S.asked[n] = 1; S.ctx.decodeAudioData(bytes(q[1]).buffer, b => { S.buf[n] = b; }, () => {}); }
function unpackSfx() { if (!window.COOK_SFX) return void setTimeout(unpackSfx, 250); const n = Object.keys(COOK_SFX).find(n => !S.asked[n]); if (n) { sfxOne(n); setTimeout(unpackSfx, 40); } }
let loadingVoice = 0;   /* a recording on its way counts as speaking */
const talking = () => !!(vo && !vo.paused && !vo.ended) || !!(loadingVoice && loadingVoice === voTok);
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
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); S.ctx?.suspend(); } else if (S.ctx && !(typeof FRAME !== 'undefined' && FRAME)) S.ctx.resume().catch(() => {}); });


/* ---------- voice: studio recordings only ---------- */
let voTok = 0; const LIVE = { boy: {}, girl: {}, any: {} };
/* on the website, recordings made later are picked up from the site's own list */
if (location.protocol.startsWith('http') && window.TOWN_SITE) (window.AUDIO_MANIFEST ||= fetch('audio/manifest.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).catch(e => { window.AUDIO_MANIFEST = null; throw e; })).then(m => { if (m) { LIVE.boy = m.clipsByGender?.boy || {}; LIVE.girl = m.clipsByGender?.girl || {}; LIVE.any = m.clips || {}; } }).catch(() => {});
const recorded = t => { const g = GENDER(), l = LIVE[g][t] || LIVE.any[t], x = window.EXTRA_VOICE?.[g]?.[t]; return l ? l.file : x ? `audio/clips/${x}.mp3` : (window.TOWN_VOICE?.[g] || {})[t] ? `audio/clips/${window.TOWN_VOICE[g][t]}.mp3` : null; };
function hush() { voTok++; Guide.talk(''); if (vo) { vo.onended = vo.onerror = null; vo.pause(); vo = null; } }
function speak(text, done) {
  hush(); Guide.talk(text); const tok = voTok; let fired = false;
  const fin = () => { if (!fired && tok === voTok) { fired = true; done && done(); } };
  if (!S.on) { setTimeout(fin, 900); return; }
  const file = recorded(text);
  /* no recording yet: the words stay on screen long enough to be read (the site never uses a computer voice) */
  const silent = () => { document.dispatchEvent(new CustomEvent('vo:silent', { detail: text })); setTimeout(fin, 900 + text.length * 34); };
  if (!file) return silent();
  const id = file.split('/').pop().slice(0, -4), start = u => { if (tok !== voTok) return; vo = new Audio(u); vo.preload = 'auto'; vo.onended = fin; vo.onerror = silent; const p = vo.play(); p && p.catch(e => { if (e.name === 'AbortError') return; if (e.name === 'NotAllowedError') return addEventListener('pointerup', () => { if (tok === voTok) speak(text, done); }, { once: true, capture: true });   /* said on the first touch */ silent(); }); setTimeout(fin, 12000); };
  /* online the voices come in parts: when this one is still on its way, wait for it a little */
  const u = window.CLIP?.(id); if (u || !window.CLIP?.need) return start(u || file); let gone = 0; loadingVoice = tok; const got = () => { clearTimeout(late); if (loadingVoice === tok) loadingVoice = 0; }, late = setTimeout(() => { gone = 1; got(); if (tok === voTok) silent(); }, 5000); CLIP.need(id).then(() => { got(); if (!gone) start(CLIP(id)); }, () => { got(); if (!gone && tok === voTok) silent(); });
}

/* ---------- saved progress ---------- */
const KEY = 'friends_town_v2';
let G = { gender: localStorage.getItem('child_gender') === 'boy' ? 'boy' : 'girl', coins: 20, done: [], own: [], errands: 0, sky: 'day', rooms: {}, look: {}, roof: '#d3553c', at: 'home', car: '#d3553c', ch: null, land: 'city', ride: 'car', rides: ['car'], paint: {}, finds: {}, seen: {} };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) Object.assign(G, s); else { const o = JSON.parse(localStorage.getItem('goodness_town_state_v1')); if (o && Array.isArray(o.completed)) { G.done = o.completed.slice(); G.coins += o.completed.length * 10; } } } catch (e) {}
/* places helped before there were three challenges keep their first star */
if (!G.ch) { G.ch = {}; for (const q of QUESTS) if (G.done.includes(q.id)) G.ch[q.place] = 1; }
/* what a figure is doing this minute is not saved: its times are counted from when the game opened */
const BRIEF = ['walk', 'clip', 'doing', 'doingAt', 'drip'], lean = (k, v) => BRIEF.includes(k) ? undefined : v;
for (const r of Object.values(G.rooms || {})) for (const q of r.items || []) { if (q.walk) { q.x = q.walk.x; q.y = q.walk.y; } for (const k of BRIEF) delete q[k]; }
const GENDER = () => G.gender, saveNow = () => { clearTimeout(saveT); saveT = 0; try { if (Me.st && G) Me.keep(KEY, JSON.stringify(G, lean)); } catch (e) {} };
/* many small changes come together: they are written once, and always before the page goes away */
let saveT = 0; const save = () => { saveT ||= setTimeout(saveNow, 400); };
addEventListener('pagehide', () => { if (saveT) saveNow(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) saveNow(); });
/* the child's character is a picture like any other: 'me' (whole) and 'mebust' (in the car) */
const HERO = () => 'me';
{ const old = G.coins; delete G.coins; delete G.gender; Object.defineProperty(G, 'coins', { get: () => Me.coins, set: v => { Me.coins = v; } }); Object.defineProperty(G, 'gender', { get: () => Me.g }); }
let meKey; function redrawMe() { const key = JSON.stringify(Me.st && [Me.st.g, Me.st.look, Me.st.wear]); if (key === meKey) return; meKey = key; ME_SET = null; for (const n in IMG) if (n.startsWith('mepose_')) { if (IMG[n].ok) WAS[n] = IMG[n]; delete IMG[n]; } for (const n of ['me', 'mebust', 'mesleep']) { const i = new Image(); i.onload = () => { i.ok = i.fin = 1; IMG[n] = i; }; i.src = meURL(n, 1); IMG[n] ??= i; } }
addEventListener('me:change', redrawMe);
/* like speak, but the game still moves on when another line cuts this one off */
function speakThen(text, done) { let ran = false, w; const go = () => { if (ran) return; ran = true; clearInterval(w); done(); }; speak(text, go); const tok = voTok; w = setInterval(() => { if (tok !== voTok && !document.hidden && (!vo || vo.paused || vo.ended)) go(); }, 700); }
