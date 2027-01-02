/* The child's own character in the house is alive: it breathes, blinks, smiles, moves its head, does a little of what its pose is
   about, and it waves with its right hand and says «السَّلَامُ عَلَيْكُمْ» when the child comes home or taps it.
   It is one painted, dressed picture that bends (assets/me/rig.js), with the head on top: standing, walking and sitting are the
   same picture, so the clothes never change. */
'use strict';
const ME_GREET = 'السَّلَامُ عَلَيْكُمْ!', ME_WAVE = 2.8;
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
const ME_HEAD = [30, -16, 260, 330];   /* the part of the avatar's box that holds the head and long hair */
/* the large canvases are given back as soon as they are not shown */
const meFree = q => { if (q) { q.rig?.free(); for (let l of q.heads || []) while (l) { const h = l.half; l.width = l.height = 0; l = h; } } };
const meAnew = () => { if (ME_PARTS?.ok) { if (ME_OLD !== ME_PARTS) meFree(ME_OLD); ME_OLD = ME_PARTS; } ME_PARTS = null; };
const meRetry = () => meAgain ||= setTimeout(() => { meAgain = 0; meAnew(); }, 30000);
function meStanding() {
  if (ME_PARTS) return ME_PARTS.ok ? ME_PARTS : ME_OLD;
  const q = ME_PARTS = { ok: 0 };
  (async () => {
    const wear = Me.st.wear, [body, ...heads] = await Promise.all([picture('data:image/svg+xml,' + encodeURIComponent(Me.svg({ body: 1, crop: MeRig.CROP }))), ...await meFaces(ME_HEAD.join(' '))]);
    if (ME_PARTS !== q) return;   /* the clothes changed again meanwhile */
    const layer = (i, w, h) => { const l = paper(w, h); l.getContext('2d').drawImage(i, 0, 0, w, h); return l; };
    /* large layers: one in a turn, so the screen keeps moving while they are made */
    const rest = () => new Promise(r => setTimeout(r, 20)), faces = q.heads = [], w = ME_HEAD[2] * 2, h = ME_HEAD[3] * 2;
    q.rig = new MeRig.Rig(layer(body, 536, 1052), { wide: wear.extra === 'float' });
    for (const i of heads) {
      await rest(); if (ME_PARTS !== q) return meFree(q); const l = layer(i, w, h);
      /* long hair was painted over a light collar and carries a pale fringe: trimmed below the chin (a scarf or headdress is left alone) */
      if (!wear.head) { const y0 = (178 - ME_HEAD[1]) * 2, g = l.getContext('2d'), fd = g.getImageData(0, y0, w, h - y0), p = fd.data; for (let j = 0; j < p.length; j += 4) if (p[j] > 170 && p[j + 1] > 140 && p[j + 2] > 115) p[j + 3] = 0; g.putImageData(fd, 0, y0); faces.push(plainCopy(l)); } else faces.push(l);
    }
    q.head = (g, n) => meDraw(q.heads[n] || q.heads[0], ME_HEAD[0] - 160, ME_HEAD[1] - 172, ME_HEAD[2], ME_HEAD[3]);
    q.ok = 1; meFree(ME_OLD); ME_OLD = null;
  })().catch(() => { setTimeout(() => { if (ME_PARTS === q) ME_PARTS = null; }, 5000); });
  return ME_OLD;
}
let meLook; addEventListener('me:change', () => { const key = JSON.stringify([Me.st.g, Me.st.look, Me.st.wear]); if (key !== meLook) { if (meLook) H.newLook = 1; meLook = key; meAnew(); } });

/* the movements (MeRig.POSE): what the face does meanwhile, and what is in the hand: [picture, height, hand] */
const ME_CLIPS = {
  rest: 0, wave: ME_SMILE, bow: ME_SMILE, shake: ME_SMILE, cheer: ME_JOY, clap: ME_JOY, jump: ME_JOY, dance: ME_JOY, proud: ME_SMILE, wow: ME_WOW, shy: ME_SHY, excited: ME_SMILE,
  tiptoe: 0, hop: ME_JOY, date: ME_SMILE, drink: 0, soup: ME_SMILE, biscuits: ME_SMILE, box: ME_SMILE, page: 0, wash: ME_SMILE, dua: ME_BLINK, point: ME_SMILE, kick: ME_JOY, throw: ME_SMILE, swing: ME_JOY, blocks: 0, pet: ME_SMILE, water: 0, sit: 0,
};
const ME_HOLDS = { drink: ['p_cup', 46, 0], date: ['ing_date', 30, 0], soup: ['p_glass', 50, 0], biscuits: ['p_cookie', 34, 0], water: ['p_can', 76, 1] };
/* these are done towards one side */
const ME_SIDED = ['point', 'kick', 'pet', 'water', 'hop'];
const ME_TAPS = ['clap', 'jump', 'dance', 'cheer', 'proud', 'excited', 'hop', 'shake', 'wow', 'bow', 'shy', 'tiptoe'], ME_IDLE = ['shy', 'proud', 'point', 'excited', 'cheer', 'tiptoe'];
const meClips = () => !!Me.st;
/* what is being done now: the name of a movement */
function meDoing(q, t, since) {
  if (since < ME_WAVE && !q.pose) return 'wave';
  if (q.clip && H.t - q.clip.at < meLasts(q.clip.n)) return q.clip.n;
  const thing = q.pose && byU(q.at)?.k;
  switch (q.pose) {
    case 'tea': return CALM ? 'drink' : ['drink', 'date', 'drink', 'soup', 'drink', 'biscuits'][(t / 5 | 0) % 6];
    case 'read': return 'page';
    case 'kick': case 'pet': return q.pose;
    case 'pray': return 'dua';
    case 'water': return thing === 'wash' ? 'wash' : 'water';
    case 'play': return 'blocks';
    case 'sit': return thing === 'swing' ? 'swing' : 'sit';
  }
  return !CALM && t % 13 > 10 ? ME_IDLE[(t / 13 | 0) % ME_IDLE.length] : 'rest';
}
const meLasts = () => 2.6;
/* something new was brought into the room: the standing character is surprised and glad, and turns to it */
function meNotice(thing) {
  if (!meClips() || thing.k === 'me') return;
  const q = room().items.find(o => o.k === 'me' && !o.pose && !o.on); if (!q || q.walk) return;
  q.clip = { n: 'wow', at: H.t, f: thing.x < q.x ? 1 : 0 };
}
/* the standing character is glad about something, or turns and points at it (x); one movement at a time */
function meCheer(n = 'cheer', x) {
  if (mode !== 'home') return;
  const q = room().items.find(o => o.k === 'me' && !o.pose && !o.on && !o.walk); if (!q || !meClips() || q === H.held || (q.clip && H.t - q.clip.at < 1.2)) return;
  q.clip = { n, at: H.t, f: x == null ? q.f : +(x < q.x) };
}
/* a tap on the floor: the standing character goes there */
function meWalk(e) {
  if (!Me.st || H.open) return;
  const mine = room().items.filter(o => o.k === 'me' && o.pose !== 'sleep'), q = mine.find(o => !o.pose && !o.on) || mine[0], w = toRoom(e), fy = SPACES[H.id].fy; if (!q || w.y < fy) return;
  const x = clamp(w.x, -HS + 60, HS - 60), y = clamp(w.y, fy + 20, 750), d = hypot(x - q.x, y - q.y); if (d < 60) return;
  delete q.pose; q.on = null; q.use = 0;
  q.walk = { x, y, run: d > 520, at: H.t, from: [q.x, q.y], for: d / (d > 520 ? 360 : 180) }; q.walk.f = x < q.x ? 1 : 0; q.clip = null; sfx.tick(2);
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
}

/* a picture much bigger than it is shown loses its lines when shrunk in one step: it is halved ahead of time, and the nearest
   size is drawn. img.z is how many of its pixels make one unit (2 for a sharpened body). */
function meHalf(s) { const o = paper((s.width + 1) >> 1, (s.height + 1) >> 1), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, o.width, o.height); return o; }
function meDraw(img, x, y, w = img.width / (img.z || 1), h = img.height / (img.z || 1)) {
  const m = c.getTransform(); let s = img, k = hypot(m.a, m.b) * w / img.width;
  while (k < .65 && s.width > 96) { s = s.half ||= meHalf(s); k *= 2; }
  c.imageSmoothingQuality = 'high'; c.drawImage(s, x, y, w, h);
}

const meSwap = P => ({ ...P, x: -P.x, lean: -P.lean, tilt: -P.tilt, arm: [P.arm[1], P.arm[0]], foot: [P.foot[1], P.foot[0]] });
/* an open book in both hands */
function meBook(x, y, k) {
  c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = 'round'; c.lineWidth = 2.4; c.strokeStyle = '#5a2f1c';
  for (const g of [-1, 1]) { c.fillStyle = '#c9503f'; c.beginPath(); c.moveTo(0, 2); c.lineTo(g * 40, -8); c.lineTo(g * 40, -52); c.lineTo(0, -42); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff8e6'; c.beginPath(); c.moveTo(0, -3); c.quadraticCurveTo(g * 18, -15, g * 36, -11); c.lineTo(g * 36, -54); c.quadraticCurveTo(g * 18, -58, 0, -46); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
}
/* draws the living character in the place g; false while its picture is not ready (the still picture is drawn then) */
function drawMine(q, g, y) {
  if (!Me.st || g.abed) return false;
  meStep(q);
  const p = meStanding(); if (!p) return false;
  const k = g.h / 526, t = H.t + (q.u.charCodeAt(1) || 0), tap = H.act[q.u] ? H.t - H.act[q.u] : 9, since = H.wave ? H.t - H.wave : 99, hi = since < ME_WAVE, st = fxOf(q), still = ['pray', 'sit', 'sleep'].includes(q.pose);
  const doing = meDoing(q, t, since); if (q.doing !== doing) { q.doing = doing; q.doingAt = H.t; }
  const go = !q.clip && q.pose ? q.f : q.clip ? q.clip.f ?? q.f : q.f; let P, sided = 0;
  if (q === H.held) P = MeRig.make({ over: 1, arm: [[84, 170 + sin(t * 5) * 6, 0], [84, 170 - sin(t * 5) * 6, 0]], foot: [[sin(t * 5) * 8, 4], [-sin(t * 5) * 8, 4]] });
  else if (q.use) P = MeRig.make({ over: 1, arm: [[80, 130, 0], [80, 130, 0]], foot: [[6, 6], [6, 6]] });
  else if (q.walk) {
    /* the feet keep to the floor: the step is counted by the way gone */
    const w = q.walk, dx = w.x - w.from[0], dy = w.y - w.from[1]; st.way = (st.way || 0) + hypot(q.x - (st.px ?? q.x), q.y - (st.py ?? q.y)); q.f = w.f;
    P = MeRig.gait(CALM ? 0 : st.way / ((w.run ? 150 : 76) * k), abs(dx) > abs(dy) * .6 ? Math.sign(dx) : 0, w.run);
  } else { P = (MeRig.POSE[doing] || MeRig.POSE[{ date: 'drink', soup: 'drink', biscuits: 'drink' }[doing]] || MeRig.POSE.rest)(CALM ? .6 : ['rest', 'sit'].includes(doing) ? t : H.t - q.doingAt); sided = ME_SIDED.includes(doing) && go; }
  st.px = q.x; st.py = q.y; if (sided) P = meSwap(P);
  if (!CALM) {
    if (t % 7 < .55) P.tilt += sin(PI * (t % 7) / .55) * .05;
    if (H.held && H.held !== q && !q.pose && !q.walk) P.tilt += clamp((H.held.x - q.x) / 3000, -.08, .08);   /* it watches what is being moved */
    if (tap < .9 && !still && !q.walk) P.jump += sin(PI * tap / .9) * 30;
    if (doing === 'water' && !q.walk) { const n = t / 1.7 | 0; if (n !== q.drip) { q.drip = n; burst(g.x + (sided ? -1 : 1) * 96 * k, y - 230 * k, 3, { k: 'drop', col: '#bfe8f4', s: 7, v: 50, up: 0 }); } }
  }
  /* one pose flows into the next */
  const S = st.pose = CALM ? P : MeRig.ease(st.pose, P, min(.05, H.dt || .016), q.walk ? 20 : 12);
  let face = q === H.held ? ME_SMILE : q.walk ? (q.walk.run ? ME_JOY : 0) : ME_CLIPS[doing] || 0;
  if (doing === 'rest') face = (G.sky === 'night' ? [0, ME_YAWN, 0, ME_SMILE, 0, ME_YAWN] : [0, ME_SMILE, 0, ME_THINK, 0, ME_SMILE, 0, ME_YAWN])[(t / 3 | 0) % (G.sky === 'night' ? 6 : 8)]; else if (!face && q.pose) face = CALM ? 0 : meFeeling(q.pose, t);
  if (hi && !q.pose) face = since % 1.4 < 1 ? ME_SMILE : ME_JOY; if (!face && t % 4.3 < .14) face = ME_BLINK;
  if (tap < 1.4 && q.pose !== 'pray' || H.cheese) face = ME_JOY;
  /* the shadow grows small as the feet leave the floor */
  const high = S.jump * k, air = 1 - min(.4, high / 150); if (q.on == null) { shadow(g.x, g.y, g.w * .46 * air, max(10, g.h * .05) * air, .26 * air); shadow(g.x, g.y - 1, g.w * .26 * air, max(5, g.h * .022) * air, .34 * air * air); }
  c.save(); c.translate(g.x, y - 16 * k - high); c.scale(k, k); p.rig.draw(c, S, m => p.head(m, face));
  const hold = !q.walk && q !== H.held && ME_HOLDS[doing];
  if (hold && H.t - q.doingAt > .25) { const h = p.rig.hands[sided ? 1 - hold[2] : hold[2]]; spr(hold[0], h[0] - 160 + (hold[2] ? (sided ? -22 : 22) : 0), h[1] - 494 - 4, 0, { h: hold[1], ay: .6, flip: hold[2] && !sided ? 1 : 0 }); }
  if (doing === 'page' && !q.walk) { const [a, b] = p.rig.hands; meBook((a[0] + b[0]) / 2 - 160, max(a[1], b[1]) - 494 + 10, 1); }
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
