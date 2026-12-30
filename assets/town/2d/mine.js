/* The child's own character in the house is alive: it breathes, blinks, smiles, moves its head, does a little of what its pose is
   about, and it waves with its right hand and says «السَّلَامُ عَلَيْكُمْ» when the child comes home or taps it.
   The pictures are split into a body and a head (and, meStanding, a forearm) and put together again in every frame. */
'use strict';
const ME_GREET = 'السَّلَامُ عَلَيْكُمْ!', ME_WAVE = 2.8;
/* meStanding figure, in the avatar's own units: the elbow of its right arm, and the outline of everything below it */
const ME_ELBOW = [93.5, 239], ME_FOREARM = [[115, 252], [72, 227], [22, 305], [22, 345], [80, 345], [99, 289]], ME_STAND = '26 -16 268 526';
/* the meFaces: as chosen, a blink, a wide smile, joy (eyes shut and smiling), surprise */
const ME_FACES = [{}, { eyes: 'happy' }, { mouth: 'grin' }, { eyes: 'happy', mouth: 'grin' }, { eyes: 'wide', mouth: 'open' }];
const ME_BLINK = 1, ME_SMILE = 2, ME_JOY = 3, ME_WOW = 4;
/* what it feels while it does each thing: a turn of [seconds, face], over and over */
const ME_FEEL = {
  stand: [[5, 0], [1.6, ME_SMILE], [4, 0], [1.2, ME_JOY]], sit: [[4, 0], [2, ME_SMILE], [5, 0], [1.3, ME_JOY]], tea: [[3, 0], [1.6, ME_JOY], [1.5, ME_SMILE], [3, 0]],
  read: [[4, 0], [1.2, ME_WOW], [1.6, ME_SMILE], [3, 0]], pet: [[2, ME_SMILE], [2, ME_JOY], [2, 0]], kick: [[1, ME_WOW], [2, ME_SMILE], [1, ME_JOY]],
  water: [[3, 0], [1.5, ME_SMILE], [3, 0]], play: [[2, ME_SMILE], [1, ME_WOW], [2, ME_JOY], [2, 0]],
};
function meFeeling(pose, t) {
  const turn = ME_FEEL[pose] || ME_FEEL.stand; let x = t % turn.reduce((n, a) => n + a[0], 0);
  for (const [len, face] of turn) { if (x < len) return face; x -= len; }
  return 0;
}
const meFaces = crop => Promise.all(ME_FACES.map(o => picture('data:image/svg+xml,' + encodeURIComponent(Me.svg({ head: 1, crop, ...o })))));
let ME_PARTS = null;
function meStanding() {
  if (ME_PARTS) return ME_PARTS.ok ? ME_PARTS : null;
  const q = ME_PARTS = { ok: 0 };
  (async () => {
    const [body, ...heads] = await Promise.all([picture('data:image/svg+xml,' + encodeURIComponent(Me.svg({ body: 1, crop: ME_STAND }))), ...(await meFaces(ME_STAND)).map(i => i)]);
    const w = 536, h = 1052, X = x => (x - 26) * 2, Y = y => (y + 16) * 2;
    const layer = f => { const l = paper(w, h), g = l.getContext('2d'); f(g); return l; };
    const outline = g => { g.beginPath(); ME_FOREARM.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); };
    const joint = g => { g.beginPath(); g.arc(X(ME_ELBOW[0]), Y(ME_ELBOW[1]), 27, 0, TAU); };
    q.whole = layer(g => g.drawImage(body, 0, 0, w, h));
    q.rest = layer(g => { g.drawImage(body, 0, 0, w, h); g.globalCompositeOperation = 'destination-out'; outline(g); g.fill(); g.globalCompositeOperation = 'source-over'; g.save(); joint(g); g.clip(); g.drawImage(body, 0, 0, w, h); g.restore(); });
    q.arm = layer(g => { outline(g); const a = new Path2D(); ME_FOREARM.forEach(([x, y], i) => i ? a.lineTo(X(x), Y(y)) : a.moveTo(X(x), Y(y))); a.closePath(); a.moveTo(X(ME_ELBOW[0]) + 27, Y(ME_ELBOW[1])); a.arc(X(ME_ELBOW[0]), Y(ME_ELBOW[1]), 27, 0, TAU); g.clip(a); g.drawImage(body, 0, 0, w, h); });
    q.heads = heads.map(i => layer(g => g.drawImage(i, 0, 0, w, h)));
    q.w = w; q.h = h; q.pivot = [X(160), Y(172)]; q.elbow = [X(ME_ELBOW[0]), Y(ME_ELBOW[1])]; q.ok = 1;
  })().catch(() => { setTimeout(() => { if (ME_PARTS === q) ME_PARTS = null; }, 5000); });
  return null;
}
addEventListener('me:change', () => { ME_PARTS = null; });

/* draws the living character in the place g; false while its pictures are not ready (the still picture is drawn then) */
function drawMine(q, g, y) {
  if (!Me.st || g.abed || q === H.held) return false;
  const posed = q.pose && g.img, p = posed ? im(g.img) : meStanding(); if (!p || !(posed ? p.parts : p.ok)) return false;
  const P = posed ? p.parts : p, W = posed ? p.width : p.w, T = posed ? p.height : p.h, k = g.h / T;
  const t = H.t + (q.u.charCodeAt(1) || 0), tap = H.act[q.u] ? H.t - H.act[q.u] : 9, since = H.wave ? H.t - H.wave : 99, hi = since < ME_WAVE;
  let hop = 0, lean = 0, nod = 0, tilt = 0, breath = 1;
  if (!CALM) {
    breath = 1 + .012 * sin(t * 2.1); tilt = .028 * sin(t * .73) + .012 * sin(t * 1.9); if (t % 7 < .55) nod = sin(PI * (t % 7) / .55) * 7;
    if (q.pose === 'read' || q.pose === 'tea') { const d = max(0, sin(t * .9)); nod += d * d * 7; tilt += d * .02; }
    else if (q.pose === 'pet') lean = -.025 + .03 * sin(t * 2.2);
    else if (q.pose === 'play') lean = .025 * sin(t * 3);
    else if (q.pose === 'kick' && t % 2.6 < .5) hop = sin(PI * (t % 2.6) / .5) * 16;
    else if (q.pose === 'water') { lean = .018 * sin(t * 1.6); if (t % 1.7 < .05) burst(g.x + (q.f ? -1 : 1) * g.w * .24, y - g.h * .2, 3, { k: 'drop', col: '#bfe8f4', s: 7, v: 50, up: 0 }); }
    else if (q.pose === 'sit' && CAT[byU(q.at)?.k]?.id === 'swing') lean = .05 * sin(t * 1.8);
  }
  if (tap < .9) { hop += sin(PI * tap / .9) * 26; lean += sin(tap * 14) * .045 * (1 - tap / .9); }
  if (hi) tilt += .06 * min(1, since * 3, (ME_WAVE - since) * 3);
  if (q.on == null) shadow(g.x, g.y, g.w * .3, max(7, g.h * .035), .28);
  let face = CALM ? 0 : meFeeling(q.pose || 'stand', t);
  if (face !== ME_JOY && t % 4.3 < .14) face = ME_BLINK;
  if (tap < .5) face = ME_WOW; else if (tap < 2.2) face = ME_JOY;
  if (hi) face = since % 1.4 < 1 ? ME_SMILE : ME_JOY;
  c.save(); c.translate(g.x, y - hop); c.scale((q.f ? -1 : 1) * k, k); c.translate(0, -T);
  c.translate(0, T); c.rotate(lean); c.scale(1, breath); c.translate(-W / 2, -T);
  const arm = !posed && hi;
  c.drawImage(arm ? P.rest : posed ? P.body : P.whole, 0, 0);
  const [hx, hy] = P.pivot;
  c.save(); c.translate(hx, hy + nod); c.rotate(tilt + (posed ? METILT[q.pose] || 0 : 0));
  if (posed) { const s = P.s; c.drawImage(P.heads[face], -100 * s, -172 * s, 200 * s, 240 * s); } else c.drawImage(P.heads[face], -hx, -hy);
  c.restore();
  if (arm) { const up = min(1, since / .35, (ME_WAVE - since) / .35), e = up * up * (3 - 2 * up), a = e * (2.36 + .3 * sin(since * 11)), [ex, ey] = P.elbow; c.save(); c.translate(ex, ey); c.rotate(a); c.drawImage(P.arm, -ex, -ey); c.restore(); }
  c.restore();
  return true;
}

/* «السلام عليكم», in the child's own voice (a boy's or a girl's recording) */
function meGreet(q, asked) {
  H.wave = H.t; H.act[q.u] = H.t; H.greeted = Date.now();
  const u = recorded(ME_GREET), talking = vo && !vo.paused && !vo.ended; if (!u || talking && !asked) return;
  hush(); vo = new Audio(u); vo.play().catch(() => {});
}
/* coming home: the character waves once the other voices have finished (not on every change of room) */
function hailHome(tries = 30) {
  if (H.greeted && Date.now() - H.greeted < 3e5) return;
  clearTimeout(H.hailT); H.hailT = setTimeout(() => {
    if (mode !== 'home') return;
    const q = room().items.find(o => o.k === 'me'); if (!q || !Me.st) return;
    if (H.held || H.open || document.hidden || vo && !vo.paused && !vo.ended || !meStanding() && !q.pose) { if (tries > 0) hailHome(tries - 1); return; }
    meGreet(q);
  }, 900);
}
