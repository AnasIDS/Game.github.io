/* Road rules in the city: stop at a red light, stop at a crossing, slow down by the school.
   The car drives itself, so the child's part is one big button that appears in time.
   Doing it earns coins; missing it brings a gentle reminder while the car stops by itself. */
'use strict';
const ROAD_SAY = {
  light: { btn: ['قِفْ', 'قِفِي'], good: ['أَحْسَنْتَ! تَوَقَّفْتَ عِنْدَ الضَّوْءِ الْأَحْمَرِ.', 'أَحْسَنْتِ! تَوَقَّفْتِ عِنْدَ الضَّوْءِ الْأَحْمَرِ.'], coach: 'الضَّوْءُ أَحْمَرُ! نَقِفُ عِنْدَ الْأَحْمَرِ، وَنَنْطَلِقُ عِنْدَ الْأَخْضَرِ.' },
  cross: { btn: ['قِفْ', 'قِفِي'], good: ['أَحْسَنْتَ! وَقَفْتَ حَتَّى عَبَرَ الْمُشَاةُ.', 'أَحْسَنْتِ! وَقَفْتِ حَتَّى عَبَرَ الْمُشَاةُ.'], coach: 'هُنَا مَمَرُّ الْمُشَاةِ! نَقِفُ حَتَّى يَعْبُرَ النَّاسُ بِأَمَانٍ.' },
  school: { btn: ['تَمَهَّلْ', 'تَمَهَّلِي'], good: ['أَحْسَنْتَ! تَمَهَّلْتَ قُرْبَ الْمَدْرَسَةِ.', 'أَحْسَنْتِ! تَمَهَّلْتِ قُرْبَ الْمَدْرَسَةِ.'], coach: 'قُرْبَ الْمَدْرَسَةِ أَطْفَالٌ، فَنَقُودُ بِبُطْءٍ.' },
};
const ROAD_WHY = 'قِيَادَةٌ آمِنَةٌ', ROAD_PAY = 2, ROAD_PAID_A_DAY = 5;
/* the lights, the crossings and the school zone, in the city only */
let ROAD_PLACES = null;
function roadSpots() {
  if (ROAD_PLACES) return ROAD_PLACES; const C = LANDS.city, L = [];
  for (const n of ['12', '15', '18', '32', '35', '38']) if (C.node[n]) L.push({ kind: 'light', x: C.node[n].x, y: C.node[n].y });
  const beside = (k, dx) => { const p = C.place[k], q = p && C.at(p.r, p.stop.x + dx); return q && { x: q.x, y: q.y }; };
  for (const [k, dx] of [['library', 420], ['park', -430], ['market', 430]]) { const q = beside(k, dx); if (q) L.push({ kind: 'cross', ...q }); }
  const s = C.place.school; if (s) L.push({ kind: 'school', x: s.stop.x, y: s.stop.y });
  return ROAD_PLACES = L;
}
let AHEAD = [], RULE = null, roadRest = 0;
/* a new drive: note which spots lie on the way */
function roadPlan() {
  roadEnd(); AHEAD = []; if (MAP.id !== 'city' || !me.path) return; const S = sums(me.path);
  for (const s of roadSpots()) {
    let best = 70, i = -1; me.path.forEach((p, k) => { const d = hypot(p.x - s.x, p.y - s.y); if (d < best) { best = d; i = k; } });
    const at = i < 0 ? -1 : S[i] - (s.kind === 'school' ? 120 : 140); if (at > 260 && at < me.len - 40) AHEAD.push({ s, at });
  }
  AHEAD.sort((a, b) => a.at - b.at); AHEAD.forEach(n => roadPic(n.s));
}
/* the button's little picture is ready before the button is */
const ROADPIC = {}; const roadPic = s => { const n = s.kind === 'school' ? 'road_school' : 'road_red'; return ROADPIC[n] ||= Object.assign(new Image(), { src: src(n), alt: '' }); };
const roadBtn = (() => {
  const b = document.createElement('button'); b.id = 'roadBtn'; b.hidden = true; document.body.append(b);
  const css = document.createElement('style'); css.textContent = '#roadBtn{position:fixed;left:50%;bottom:calc(196px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;min-width:190px;min-height:96px;padding:10px 36px;border:6px solid #fff6e2;border-radius:999px;background:#d3553c;color:#fff;font-weight:700;font-size:40px;line-height:1.4;font-family:inherit;box-shadow:0 8px 0 rgba(60,30,15,.35);animation:roadPulse .7s ease-in-out infinite alternate;touch-action:manipulation}#roadBtn.slow{background:#e5941f}#roadBtn.done{animation:none;background:#4f9a45}#roadBtn{transition:scale .12s ease-out,background-color .25s}#roadBtn:active{scale:.93;box-shadow:0 3px 0 rgba(60,30,15,.35)}@keyframes roadPulse{to{transform:translateX(-50%) scale(1.09)}}@media (prefers-reduced-motion:reduce){#roadBtn{animation:none}}'; document.head.append(css);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (RULE && !RULE.missed && !RULE.pressed) roadDone(b); });
  b.addEventListener('click', e => { if (e.detail === 0 && RULE && !RULE.missed && !RULE.pressed) roadDone(b); });   /* a key or a switch */
  return b;
})();
const boyGirl = () => G.gender === 'boy' ? 0 : 1;
/* the big button arrives with a spring, cheers when pressed, and leaves softly */
function roadShow() { roadBtn.getAnimations().forEach(a => a.id && a.cancel()); roadBtn.hidden = false; roadBtn.style.pointerEvents = ''; if (!CALM) roadBtn.animate([{ opacity: 0, translate: '0 70px', scale: .6 }, { opacity: 1, translate: '0 -10px', scale: 1.08, offset: .7 }, { opacity: 1, translate: '0 0', scale: 1 }], { duration: 380, easing: 'ease-out', id: 'in' }); }
function roadHide() { if (roadBtn.hidden) return; roadBtn.style.pointerEvents = 'none'; const a = roadBtn.animate([{ opacity: 1, translate: '0 0', scale: 1 }, { opacity: 0, translate: '0 40px', scale: .7 }], { duration: CALM ? 1 : 230, easing: 'ease-in', fill: 'forwards', id: 'out' }); a.onfinish = () => { roadBtn.hidden = true; a.cancel(); }; }
function roadDone(b) { RULE.pressed = 1; b.className = 'done'; sfx.ding(); if (!CALM) b.animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], { duration: 320, easing: 'ease-out', id: 'yes' }); }
function roadTell(t) { line(t); speak(t); }
function roadEnd() { RULE = null; roadHide(); }
function roadPay() {
  const l = LF(), k = dayKey(); if (l.road?.day !== k) l.road = { day: k, n: 0 };
  if (l.road.n < ROAD_PAID_A_DAY) { l.road.n++; Me.earn(ROAD_PAY, ROAD_WHY); save(); } mapBurst({ x: me.x, y: me.y - 40 }, '#ffe08a', 'star'); mapBurst({ x: me.x, y: me.y - 70 }, '#7cb857', 'star');
}
/* the fastest the car may go right now; the drive asks this every frame */
function roadLimit(dt) {
  if (!me.path) return 1e9; const now = performance.now();
  if (!RULE) {
    while (AHEAD.length && me.d > AHEAD[0].at - 200) AHEAD.shift();
    const n = AHEAD[0]; if (!n || n.at - me.d > 760) return 1e9; AHEAD.shift();
    if (now < roadRest) return 1e9; /* not one rule straight after another: this light stays green */
    RULE = { ...n, pressed: 0, missed: 0, wait: 0, go: 0 }; roadBtn.replaceChildren(roadPic(n.s), ROAD_SAY[n.s.kind].btn[boyGirl()]); roadBtn.className = n.s.kind === 'school' ? 'slow' : ''; roadShow(); play('ding', { v: .5, rate: .85 }); { const w = ROAD_SAY[n.s.kind].btn[boyGirl()]; if (!talking()) speak(w); }   /* the word on the button is heard: many cannot read it */
  }
  const r = RULE, left = r.at - me.d, school = r.s.kind === 'school';
  if (!r.pressed && !r.missed && left < 110) { r.missed = 1; roadHide(); roadTell(ROAD_SAY[r.s.kind].coach); }
  if (school) {
    if (me.d < r.at + 340) return r.pressed || r.missed ? 150 : 270;
    if (r.pressed) { roadTell(ROAD_SAY.school.good[boyGirl()]); roadPay(); } roadRest = now + 5000; roadEnd(); return 1e9;
  }
  if (!r.pressed && !r.missed) return 270;
  if (left > 6 && !r.wait) return min(270, Math.sqrt(left * 2 * 420));
  r.wait += dt; if (r.wait < 2.6) return 0;
  if (r.pressed) { roadTell(ROAD_SAY[r.s.kind].good[boyGirl()]); roadPay(); }
  r.s.greenAt = now; sfx.tick(7); roadRest = now + 5000; roadEnd(); return 1e9;
}
const redNow = s => RULE && RULE.s === s;
/* other drivers wait at a red light too */
const roadHolds = (x, y) => !!RULE && RULE.s.kind !== 'school' && hypot(RULE.s.x - x, RULE.s.y - y) < 130;
let WAITK = 0, WAITF = 0; const PED = { k: 0, a: 0, s: null };
function drawRoad(t, dt = 1 / 60) {
  if (MAP.id !== 'city') return;
  if (RULE && !me.path) { if (RULE.s.kind === 'school' && RULE.pressed) { roadPay(); setTimeout(() => roadTell(ROAD_SAY.school.good[boyGirl()]), 2500); }   /* the drive ended at the school gate */ roadEnd(); }
  /* how nearly the wait is over, above the car: a pale disc with a ring that fills, fading in and out */
  const waiting = !!RULE && RULE.wait > 0 && RULE.s.kind !== 'school'; if (waiting) WAITF = min(1, RULE.wait / 2.6); WAITK = clamp(WAITK + dt * (waiting ? 5 : -3));
  if (WAITK > 0) { const y = me.y - 190, z = .6 + .4 * back(WAITK); c.save(); c.globalAlpha = WAITK; c.translate(me.x, y); c.scale(z, z); c.drawImage(soft('60,35,15', .45, .5), -70, -62, 140, 140); ell(0, 0, 56, 56); c.fillStyle = '#fffaf0'; c.fill(); c.lineWidth = 12; c.lineCap = 'round'; c.strokeStyle = '#eadfc8'; ell(0, 0, 40, 40); c.stroke(); c.strokeStyle = WAITF >= .99 ? '#4fbf3f' : '#6fd45a'; c.beginPath(); c.arc(0, 0, 40, -PI / 2, -PI / 2 + TAU * WAITF + .001); c.stroke(); c.restore(); }
  /* someone who began to cross finishes, also after the light has turned */
  if (RULE && RULE.s.kind === 'cross' && RULE.wait > 0) { if (PED.s !== RULE.s) { PED.s = RULE.s; PED.a = 0; PED.k = 0; } } if (PED.s) { PED.k += dt / 2.6; PED.a = clamp(min(PED.a + dt * 4, (1.25 - PED.k) * 4)); if (PED.k >= 1.25) PED.s = null; }
  for (const s of roadSpots()) {
    if (abs(s.x - CAM.x) > V.w / CAM.z / 2 + 300 || abs(s.y - CAM.y) > V.h / CAM.z / 2 + 300) continue;
    const red = redNow(s); const go = s.greenAt && performance.now() - s.greenAt < 2500; s.ring = clamp((s.ring || 0) + dt * (s.kind !== 'school' && (red || go) ? 5 : -2.5)); if (red || go) s.rcol = red ? '255,90,60' : '95,209,79'; if (s.ring > 0) { const x = s.x + (s.kind === 'light' ? 96 : 0), y = s.y - (s.kind === 'light' ? 58 : 0), b = CALM ? 0 : sin(t * 6); c.save(); c.globalAlpha = s.ring * .55; c.drawImage(soft(s.rcol, .2, .6), x - 84, y - 38, 168, 76); c.globalAlpha = s.ring * (.7 + .25 * b); c.lineWidth = 7; c.strokeStyle = `rgb(${s.rcol})`; ell(x, y, 58 + b * 5, 24 + b * 2); c.stroke(); c.restore(); }
    if (s.kind === 'light') {
      s.red = clamp((s.red || 0) + dt * (red ? 6 : -4)); shadow(s.x + 96, s.y - 58, 30, 9, .3); im('road_red'); if (s.red < 1) spr('road_green', s.x + 96, s.y - 58, 80, { ay: 209 / 216 }); if (s.red > 0) spr('road_red', s.x + 96, s.y - 58, 80, { ay: 209 / 216, a: s.red }); if (s.red > .05) glow(s.x + 96, s.y - 58 - 160, 34, '255,90,60', s.red * (.35 + .15 * sin(t * 5)));
    } else if (s.kind === 'cross') {
      c.save(); c.fillStyle = 'rgba(244,244,232,.85)'; for (let y = -48; y <= 40; y += 14) { rr(s.x - 17, s.y + y, 34, 7, 2); c.fill(); } c.restore();
      if (PED.s === s && PED.a > 0) { const k = min(1.15, PED.k), who = BYPLACE[k < .5 ? 'school' : 'library']?.who, step = sin(t * 9), y = s.y - 62 + k * 150; if (who) { c.save(); c.globalAlpha = PED.a; shadow(s.x, y, 26, 8, .3); spr(who, s.x + step * 3, y - abs(step) * 6, 0, { h: 92, ay: 1, rot: CALM ? 0 : step * .05 }); c.restore(); } }
    } else {
      shadow(s.x - 250, s.y - 62, 28, 9, .3); spr('road_school', s.x - 250, s.y - 62, 100, { ay: 143 / 150, rot: redNow(s) && !CALM ? sin(t * 7) * .06 : 0 });
    }
  }
}
