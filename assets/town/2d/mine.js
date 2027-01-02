/* The child's own character in the house is alive: it breathes, blinks, smiles, moves its head, does a little of what its pose is
   about, and it waves with its right hand and says «السَّلَامُ عَلَيْكُمْ» when the child comes home or taps it.
   The pictures are split into a body and a head and put together again in every frame. */
'use strict';
const ME_GREET = 'السَّلَامُ عَلَيْكُمْ!', ME_WAVE = 2.8;
const ME_STAND = '26 -16 268 526';   /* the painted standing figure, in the avatar's own units */
/* the meFaces: as chosen, a blink, a wide smile, joy (eyes shut and smiling), surprise */
const ME_FACES = [{}, { eyes: 'happy' }, { face: 'grin' }, { face: 'laugh' }, { face: 'wow' }, { face: 'sad' }, { face: 'shy' }, { face: 'think' }, { face: 'yawn' }];
const ME_BLINK = 1, ME_SMILE = 2, ME_JOY = 3, ME_WOW = 4, ME_SAD = 5, ME_SHY = 6, ME_THINK = 7, ME_YAWN = 8;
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
const ME_ART = {};
/* a drawn face (assets/drawings/face_<girl|boy>_<name>.webp) as a data address, which a picture made of svg can carry */
const meFaceArt = name => ME_ART[Me.st.g + name] ||= fetch(`assets/drawings/face_${Me.st.g}_${name}.webp`).then(r => r.ok ? r.blob() : Promise.reject(r.status))
  .then(blob => new Promise(done => { const read = new FileReader(); read.onload = () => done(read.result); read.readAsDataURL(blob); })).catch(() => { delete ME_ART[Me.st.g + name]; return null; });
const meFaces = crop => Promise.all(ME_FACES.map(async o => picture('data:image/svg+xml,' + encodeURIComponent(Me.svg({ head: 1, crop, ...o, face: o.face && await meFaceArt(o.face).then(a => { if (!a) meRetry(); return a; }) })))));
let ME_PARTS = null, ME_OLD = null, meAgain = 0;   /* ME_OLD: the last whole figure, shown while the new one is made */
/* a face that did not come is asked for again, once in half a minute */
/* a figure is ten large canvases (22 MB): a tablet has little room for them, so they are given back as soon as they are not shown */
const meFree = q => { if (q) for (let l of [q.whole, ...(q.heads || [])]) while (l) { const h = l.half; l.width = l.height = 0; l = h; } };
const meAnew = () => { if (ME_PARTS?.ok) { if (ME_OLD !== ME_PARTS) meFree(ME_OLD); ME_OLD = ME_PARTS; } ME_PARTS = null; };
const meRetry = () => meAgain ||= setTimeout(() => { meAgain = 0; meAnew(); ME_SET = null; }, 30000);
function meStanding() {
  if (ME_PARTS) return ME_PARTS.ok ? ME_PARTS : ME_OLD;
  const q = ME_PARTS = { ok: 0 };
  (async () => {
    const [body, ...heads] = await Promise.all([picture('data:image/svg+xml,' + encodeURIComponent(Me.svg({ body: 1, crop: ME_STAND }))), ...await meFaces(ME_STAND)]);
    if (ME_PARTS !== q) return;   /* the clothes changed again meanwhile */
    const w = 536, h = 1052, X = x => (x - 26) * 2, Y = y => (y + 16) * 2;
    const layer = f => { const l = paper(w, h), g = l.getContext('2d'); f(g); return l; };
    /* ten large layers: one in a turn, so the screen keeps moving while they are made */
    const rest = () => new Promise(r => setTimeout(r, 20)), faces = q.heads = [];
    q.whole = layer(g => g.drawImage(body, 0, 0, w, h));
    for (const i of heads) { await rest(); if (ME_PARTS !== q) return meFree(q); faces.push(layer(g => g.drawImage(i, 0, 0, w, h))); }
    q.w = w; q.h = h; q.pivot = [X(160), Y(172)]; q.ok = 1; meFree(ME_OLD); ME_OLD = null;
  })().catch(() => { setTimeout(() => { if (ME_PARTS === q) ME_PARTS = null; }, 5000); });
  return ME_OLD;
}
let meLook; addEventListener('me:change', () => { const key = JSON.stringify([Me.st.g, Me.st.look, Me.st.wear]); if (key !== meLook) { if (meLook) H.newLook = 1; meLook = key; meAnew(); } });

/* the drawn movements: sheet, pair on the sheet, seconds for each of the two drawings, face */
const ME_CLIPS = {
  stand: [3, 2, 7, 0],   /* between movements: hands behind, then a small turn of the foot */
  wave: [1, 0, .28, ME_SMILE], bow: [1, 1, .6, ME_SMILE], shake: [1, 2, .35, ME_SMILE], cheer: [1, 3, .3, ME_JOY],
  clap: [2, 0, .2, ME_JOY], jump: [2, 1, .34, ME_JOY], dance: [2, 2, .34, ME_JOY], proud: [2, 3, .8, ME_SMILE],
  wow: [3, 1, .4, ME_WOW], shy: [3, 2, .55, ME_SHY], excited: [3, 3, .24, ME_SMILE],
  walk: [4, 0, .22, ME_SMILE], run: [4, 1, .15, ME_SMILE], tiptoe: [4, 2, .3, 0], hop: [4, 3, .26, ME_JOY],
  date: [5, 0, .8, ME_SMILE], drink: [5, 1, .9, 0], soup: [5, 2, .6, ME_SMILE], biscuits: [5, 3, .9, ME_SMILE],
  sweep: [6, 0, .45, 0], wash: [6, 1, .3, ME_SMILE], wipe: [6, 2, .4, 0], box: [6, 3, .6, ME_SMILE],
  page: [7, 0, .9, 0], write: [7, 1, .4, ME_THINK], dua: [7, 2, 1, ME_BLINK], point: [7, 3, .5, ME_SMILE],
  kick: [8, 0, .35, ME_JOY], throw: [8, 1, .45, ME_SMILE], swing: [8, 2, .7, ME_JOY], blocks: [8, 3, .6, 0],
};
const ME_TAPS = ['clap', 'jump', 'dance', 'cheer', 'throw', 'proud', 'excited', 'hop', 'shake', 'wow', 'bow', 'sweep', 'box', 'wipe', 'shy', 'tiptoe'], ME_IDLE = ['shy', 'proud', 'point', 'excited', 'cheer', 'tiptoe'];
/* the drawn movements are used for every child, in the colours of its clothes */
const meClips = () => !!Me.st;
/* what is being done now: the name of a movement, or nothing (the still pose) */
function meDoing(q, t, since) {
  if (!meClips()) return null;
  if (q === H.held) return 'excited';
  if (q.use) return 'jump';
  if (q.walk) return q.walk.run ? 'run' : 'walk';
  /* between movements the drawn standing figure is used, so the clothes do not change shape; a long garment keeps its own painting */
  /* a long garment or something extra is not on the drawings: that child stands in its own painting */
  const rest = q.pose || AVATAR_LONG.includes(Me.st.wear.top) || Me.st.wear.extra ? null : 'stand';
  if (since < ME_WAVE) return q.pose ? null : 'wave';
  if (q.clip && H.t - q.clip.at < meLasts(q.clip.n)) return q.clip.n;
  if (CALM) return q.pose === 'pray' ? 'dua' : rest;
  const thing = q.pose && byU(q.at)?.k;
  switch (q.pose) {
    case undefined: if (t % 13 > 6) meWarm(ME_IDLE[((t + 7) / 13 | 0) % ME_IDLE.length]); return t % 13 > 10 ? ME_IDLE[(t / 13 | 0) % ME_IDLE.length] : rest;
    case 'tea': return ['drink', 'date', 'drink', 'soup', 'drink', 'biscuits'][(t / 5 | 0) % 6];
    case 'read': return (t / 6 | 0) % 3 === 2 ? 'write' : 'page';
    case 'kick': return 'kick';
    case 'pray': return 'dua';
    case 'water': return thing === 'wash' ? 'wash' : null;
    case 'play': return thing === 'blocks' ? 'blocks' : null;
    case 'sit': return thing === 'swing' ? 'swing' : null;
    default: return null;
  }
}
/* a movement lasts whole turns of its two drawings */
const meLasts = n => { const s = ME_CLIPS[n][2] * 2; return Math.ceil(2.6 / s) * s; };
/* the drawing to show for a movement, once both of its drawings are ready */
function meFrame(name, t) {
  const [sheet, pair, sec] = ME_CLIPS[name], a = im(`mepose_mv_${sheet}_${pair * 2}`), b = im(`mepose_mv_${sheet}_${pair * 2 + 1}`);
  if (!a.parts || !b.parts) return null;
  const x = CALM ? 0 : t % (sec * 2), n = x < sec ? 0 : 1, gone = x - n * sec;   /* seconds since this drawing came */
  return { i: n ? b : a, was: n ? a : b, n, gone, ph: gone / sec };
}
/* asks for the two drawings of each movement, so that they are ready when wanted */
function meWarm(...names) { if (meClips()) for (const n of names) { const [sheet, pair] = ME_CLIPS[n]; im(`mepose_mv_${sheet}_${pair * 2}`); im(`mepose_mv_${sheet}_${pair * 2 + 1}`); } }
/* something new was brought into the room: the standing character is surprised and glad, and turns to it */
function meNotice(thing) {
  if (!meClips() || thing.k === 'me') return;
  const q = room().items.find(o => o.k === 'me' && !o.pose && !o.on); if (!q || q.walk) return;
  q.clip = { n: 'wow', at: H.t, f: thing.x < q.x ? 1 : 0 }; meWarm('wow');
}
/* the standing character is glad about something, or turns and points at it (x); one movement at a time */
function meCheer(n = 'cheer', x) {
  if (mode !== 'home') return;
  const q = room().items.find(o => o.k === 'me' && !o.pose && !o.on && !o.walk); if (!q || !meClips() || q === H.held || (q.clip && H.t - q.clip.at < 1.2)) return;
  q.clip = { n, at: H.t, f: x == null ? q.f : +(x < q.x) }; meWarm(n);
}
/* a tap on the floor: the standing character goes there */
function meWalk(e) {
  if (!Me.st || H.open) return;
  const mine = room().items.filter(o => o.k === 'me' && o.pose !== 'sleep'), q = mine.find(o => !o.pose && !o.on) || mine[0], w = toRoom(e), fy = SPACES[H.id].fy; if (!q || w.y < fy) return;
  const x = clamp(w.x, -HS + 60, HS - 60), y = clamp(w.y, fy + 20, 750), d = hypot(x - q.x, y - q.y); if (d < 60) return;
  delete q.pose; q.on = null; q.use = 0;
  q.walk = { x, y, run: d > 520, at: H.t, from: [q.x, q.y], for: d / (d > 520 ? 360 : 180) }; q.walk.f = x < q.x ? 1 : 0; q.clip = null; sfx.tick(2);
  im(`mepose_mv_4_${q.walk.run ? 2 : 0}`); im(`mepose_mv_4_${q.walk.run ? 3 : 1}`);
}
function meStep(q) {
  const w = q.walk; if (!w) return; if (q === H.held) { delete q.walk; return; }
  const u = clamp((H.t - w.at) / w.for, 0, 1), s = lerp(u, u * u * (3 - 2 * u), .5); q.x = lerp(w.from[0], w.x, s); q.y = lerp(w.from[1], w.y, s);
  const n = H.t / .28 | 0; if (w.run && u < .92 && n !== w.puff && !CALM) { w.puff = n; burst(q.x + (q.f ? 24 : -24), q.y, 2, { k: 'dot', col: '#d9c3a0', s: 9, v: 40, up: 0 }); }
  if (!H.p && abs(q.x - H.x) > half() - 80) { H.x = lerp(H.x, q.x, 1 - Math.pow(.93, (H.dt || .016) * 60)); clampH(); }   /* the room follows the child */
  /* where it was sent, it uses what is there; a stroll of its own uses nothing */
  if (u === 1) { delete q.walk; fxOf(q).came = H.t; if (!w.stroll) interact(q); H.act[q.u] = H.t; save(); }
}
/* a tap on the character: a greeting first, and after that a new movement each time */
function meTap(q) {
  delete q.walk;
  if (!H.greeted || Date.now() - H.greeted > 25000) { q.clip = null; return meGreet(q, true); }
  if (q.clip && H.t - q.clip.at < 1.2) { H.act[q.u] = H.t; return; }
  if (q.pose || !meClips()) { H.act[q.u] = H.t; return; }
  H.tapN = ((H.tapN ?? -1) + 1) % ME_TAPS.length; q.clip = { n: ME_TAPS[H.tapN], at: H.t }; H.act[q.u] = H.t; delete q.walk;
  meWarm(ME_TAPS[(H.tapN + 1) % ME_TAPS.length]);
}

/* a picture much bigger than it is shown loses its lines when shrunk in one step: it is halved ahead of time, and the nearest
   size is drawn. img.z is how many of its pixels make one unit (2 for a sharpened body). */
function meHalf(s) { const o = paper((s.width + 1) >> 1, (s.height + 1) >> 1), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, o.width, o.height); return o; }
function meDraw(img, x, y, w = img.width / (img.z || 1), h = img.height / (img.z || 1)) {
  const m = c.getTransform(); let s = img, k = hypot(m.a, m.b) * w / img.width;
  while (k < .65 && s.width > 96) { s = s.half ||= meHalf(s); k *= 2; }
  c.imageSmoothingQuality = 'high'; c.drawImage(s, x, y, w, h);
}

/* draws the living character in the place g; false while its pictures are not ready (the still picture is drawn then) */
function drawMine(q, g, y) {
  if (!Me.st || g.abed) return false;
  meStep(q);
  const posed = q.pose && g.img, p = posed ? im(g.img) : meStanding(); if (!p || !(posed ? p.parts : p.ok)) return false;
  const P = posed ? p.parts : p, W = posed ? p.width : p.w, T = posed ? p.height : p.h, k = g.h / T;
  const flip = H.wave && H.t - H.wave < ME_WAVE && !q.pose ? 0 : q.walk ? q.walk.f : q.clip && H.t - q.clip.at < meLasts(q.clip.n) ? q.clip.f ?? q.f : q.f;
  const t = H.t + (q.u.charCodeAt(1) || 0), tap = H.act[q.u] ? H.t - H.act[q.u] : 9, since = H.wave ? H.t - H.wave : 99, hi = since < ME_WAVE;
  let hop = 0, lean = 0, nod = 0, tilt = 0;
  if (!CALM) {
    /* the breathing is in the head only: a body scaled all the time shimmers */
    nod = sin(t * 2.1) * 1.6; tilt = .028 * sin(t * .73) + .012 * sin(t * 1.9); if (t % 7 < .55) nod += sin(PI * (t % 7) / .55) * 7;
    if (q.pose === 'read' || q.pose === 'tea') { const d = max(0, sin(t * .9)); nod += d * d * 7; tilt += d * .02; }
    else if (q.pose === 'pet') lean = -.025 + .03 * sin(t * 2.2);
    else if (q.pose === 'play') lean = .025 * sin(t * 3);
    else if (q.pose === 'kick' && t % 2.6 < .5) hop = sin(PI * (t % 2.6) / .5) * 16;
    else if (q.pose === 'water') { lean = .018 * sin(t * 1.6); const n = t / 1.7 | 0; if (n !== q.drip) { q.drip = n; burst(g.x + (q.f ? -1 : 1) * g.w * .24, y - g.h * .2, 3, { k: 'drop', col: '#bfe8f4', s: 7, v: 50, up: 0 }); } }
    else if (q.pose === 'sit' && CAT[byU(q.at)?.k]?.id === 'swing') lean = .05 * sin(t * 1.8);
  }
  const still = ['pray', 'sit', 'sleep'].includes(q.pose);
  if (tap < .9 && !still && !CALM) { hop += sin(PI * tap / .9) * 26; lean += sin(tap * 14) * .045 * (1 - tap / .9); }
  if (q.walk && !CALM && !meFrame(q.walk.run ? 'run' : 'walk', t)) hop += abs(sin(H.t * 11)) * 9;   /* the drawings step by themselves */
  if (hi) tilt += .06 * min(1, since * 3, (ME_WAVE - since) * 3);
  if (H.held && H.held !== q && !q.pose && !q.walk) tilt += clamp((H.held.x - q.x) / 3000, -.08, .08) * (flip ? -1 : 1);   /* it watches what is being moved */
  /* the shadow grows small as the feet leave the floor */
  const floorShade = high => { const air = 1 - min(.4, high / 150); if (q.on == null) { shadow(g.x, g.y, g.w * .46 * air, max(10, g.h * .05) * air, .26 * air); shadow(g.x, g.y - 1, g.w * .26 * air, max(5, g.h * .022) * air, .34 * air * air); } };
  /* turning round takes a moment, and arriving settles with a little dip */
  const st = fxOf(q); if (st.mf !== flip) { if (st.mf != null) st.turn = H.t; st.mf = flip; }
  const turn = CALM ? 1 : .3 + .7 * ease((H.t - (st.turn ?? -9)) / .2), came = (H.t - (st.came ?? -9)) / .34, dip = CALM || came >= 1 ? 0 : sin(PI * came) * .055;
  /* a drawn movement, when there is one for this moment */
  let doing = meDoing(q, t, since);
  /* a movement still loading shows the drawn standing figure, not the old painting */
  if (doing && !meFrame(doing, t) && !posed && !AVATAR_LONG.includes(Me.st.wear.top)) doing = 'stand';
  if (q.doing !== doing) { q.doing = doing; q.doingAt = H.t; }
  /* a small squash as one picture gives way to another, so that the change reads as movement */
  const fresh = CALM ? 1 : clamp((H.t - q.doingAt) / .22), squash = 1 - .045 * sin(PI * fresh);
  /* a movement starts at its first drawing; on the trampoline the drawing follows the bounce */
  const f = doing && meFrame(doing, !q.use ? H.t - q.doingAt : abs(sin(H.t * 5)) > .4 ? ME_CLIPS.jump[2] : 0);
  if (f) {
    /* a movement is drawn at the size of the figure that stood there before: by height when standing, by head when in a pose */
    const F = f.i.parts, W0 = f.was.parts, how = ME_CLIPS[doing], per = posed ? k * P.s / F.s : g.h / 668;
    const up = !q.use && (doing === 'jump' || doing === 'hop') && f.n ? sin(PI * f.ph) * 46 : 0, step = doing === 'walk' || doing === 'run' ? abs(sin(PI * f.ph)) * 6 : 0;
    /* the new drawing takes the old one's place at once (two shown together gave double lines); a small settle softens the change */
    const e = CALM || q.use || H.t - q.doingAt < .1 ? 1 : min(1, f.gone / .1), settle = CALM || q.use || doing === 'walk' || doing === 'run' ? 1 : 1 - .014 * sin(PI * min(1, f.gone / .16));
    let face = doing === 'stand' ? (G.sky === 'night' ? [0, ME_YAWN, 0, ME_SMILE, 0, ME_YAWN] : [0, ME_SMILE, 0, ME_THINK, 0, ME_SMILE, 0, ME_YAWN])[(t / 3 | 0) % (G.sky === 'night' ? 6 : 8)] : how[3]; if (!face && t % 4.3 < .14) face = ME_BLINK;
    if (tap < 1.2 && q.pose && q.pose !== 'pray' || H.cheese) face = ME_JOY;
    floorShade(hop + up * per);
    c.save(); c.translate(g.x, y - (posed ? 0 : g.h * 16 / 526) - (up + step) * per - hop); c.rotate(lean * .6 + (q.walk && !CALM ? (flip ? -1 : 1) * (q.walk.run ? .07 : .03) : 0)); c.scale((flip ? -1 : 1) * per * turn, per); c.scale(2 - squash + dip, squash * settle * (1 - dip));
    meDraw(F.body, -F.pivot[0], -F.foot);
    /* one head, which travels from the old neck to the new one */
    const hy = lerp(W0.pivot[1] - W0.foot, F.pivot[1] - F.foot, e);
    c.translate(0, hy + nod * .5); c.rotate(tilt * .7); meDraw(F.heads[face], -100 * F.s, -172 * F.s, 200 * F.s, 240 * F.s);
    c.restore(); return true;
  }
  let face = CALM ? 0 : meFeeling(q.pose || 'stand', t);
  if (!face && t % 4.3 < .14) face = ME_BLINK;
  if (!still) { if (tap < .5) face = ME_WOW; else if (tap < 2.2) face = ME_JOY; }
  else if (q.pose === 'sit' && tap < 1.6) face = ME_JOY;
  if (hi) face = since % 1.4 < 1 ? ME_SMILE : ME_JOY;
  if (H.cheese) face = ME_JOY;
  floorShade(hop);
  c.save(); c.translate(g.x, y - hop); c.scale((flip ? -1 : 1) * k * turn * (1 + dip), k * (1 - dip)); c.translate(0, -T);
  c.translate(0, T); c.rotate(lean); c.scale(2 - squash, squash); c.translate(-W / 2, -T);
  meDraw(posed ? P.body : P.whole, 0, 0);
  const [hx, hy] = P.pivot;
  c.save(); c.translate(hx, hy + nod); c.rotate(tilt + (posed ? METILT[q.pose] || 0 : 0));
  if (posed) { const s = P.s; meDraw(P.heads[face], -100 * s, -172 * s, 200 * s, 240 * s); } else meDraw(P.heads[face], -hx, -hy);
  c.restore();
  c.restore();
  return true;
}

/* «السلام عليكم», in the child's own voice (a boy's or a girl's recording) */
function meGreet(q, asked) {
  H.wave = H.t; H.act[q.u] = H.t; H.greeted = Date.now();
  /* the friends at home answer, one after another */
  room().items.filter(f => CAT[f.k].cat === 'friend' && f.k !== 'me' && !f.pose).forEach((f, i) => setTimeout(() => { if (mode === 'home') H.act[f.u] = H.t; }, 500 + i * 250));
  if (!recorded(ME_GREET) || talking() && !asked) return;
  speak(ME_GREET);   /* keeps quiet with the sound off, and tries again at the first touch if the tablet refuses */
}
/* coming home: the character waves once the other voices have finished (not on every change of room) */
function hailHome(tries = 30) {
  if (H.greeted && Date.now() - H.greeted < 3e5) return;
  clearTimeout(H.hailT); H.hailT = setTimeout(() => {
    if (mode !== 'home') return;
    const q = room().items.find(o => o.k === 'me' && o.pose !== 'sleep'); if (!q || !Me.st) return;
    if (H.held || H.open || document.hidden || talking() || Me.busy || $('#sheet')?.hidden === false || $('#chest') || $('#guest') || $('#night') || $('#rest') || !meStanding() && !q.pose) { if (tries > 0) hailHome(tries - 1); return; }
    meGreet(q);
  }, 900);
}
