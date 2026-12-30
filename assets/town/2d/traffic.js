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
  AHEAD.sort((a, b) => a.at - b.at);
}
const roadBtn = (() => {
  const b = document.createElement('button'); b.id = 'roadBtn'; b.hidden = true; document.body.append(b);
  const css = document.createElement('style'); css.textContent = '#roadBtn{position:fixed;left:50%;bottom:calc(196px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;min-width:190px;min-height:96px;padding:10px 36px;border:6px solid #fff6e2;border-radius:999px;background:#d3553c;color:#fff;font-weight:700;font-size:40px;line-height:1.4;font-family:inherit;box-shadow:0 8px 0 rgba(60,30,15,.35);animation:roadPulse .7s ease-in-out infinite alternate;touch-action:manipulation}#roadBtn.slow{background:#e5941f}#roadBtn.done{animation:none;background:#4f9a45}@keyframes roadPulse{to{transform:translateX(-50%) scale(1.09)}}@media (prefers-reduced-motion:reduce){#roadBtn{animation:none}}'; document.head.append(css);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (RULE && !RULE.missed && !RULE.pressed) { RULE.pressed = 1; b.className = 'done'; sfx.ding(); } });
  b.addEventListener('click', e => { if (e.detail === 0 && RULE && !RULE.missed && !RULE.pressed) { RULE.pressed = 1; b.className = 'done'; sfx.ding(); } });   /* a key or a switch */
  return b;
})();
const boyGirl = () => G.gender === 'boy' ? 0 : 1;
function roadTell(t) { line(t); speak(t); }
function roadEnd() { RULE = null; roadBtn.hidden = true; }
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
    RULE = { ...n, pressed: 0, missed: 0, wait: 0, go: 0 }; roadBtn.innerHTML = `<img src="${src(n.s.kind === 'school' ? 'road_school' : 'road_red')}" alt="">${ROAD_SAY[n.s.kind].btn[boyGirl()]}`; roadBtn.className = n.s.kind === 'school' ? 'slow' : ''; roadBtn.hidden = false; play('ding', { v: .5, rate: .85 });
  }
  const r = RULE, left = r.at - me.d, school = r.s.kind === 'school';
  if (!r.pressed && !r.missed && left < 110) { r.missed = 1; roadBtn.hidden = true; roadTell(ROAD_SAY[r.s.kind].coach); }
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
function drawRoad(t) {
  if (MAP.id !== 'city') return;
  if (RULE && !me.path) { if (RULE.s.kind === 'school' && RULE.pressed) { roadPay(); setTimeout(() => roadTell(ROAD_SAY.school.good[boyGirl()]), 2500); }   /* the drive ended at the school gate */ roadEnd(); }
  /* how nearly the wait is over, above the car */
  if (RULE && RULE.wait > 0 && RULE.s.kind !== 'school') { c.save(); c.lineWidth = 12; c.lineCap = 'round'; for (const [col, f] of [['#fff', 1], ['#5fd14f', min(1, RULE.wait / 2.6)]]) { c.strokeStyle = col; c.beginPath(); c.arc(me.x, me.y - 190, 46, -PI / 2, -PI / 2 + TAU * f); c.stroke(); } c.restore(); }
  for (const s of roadSpots()) {
    if (abs(s.x - CAM.x) > V.w / CAM.z / 2 + 300 || abs(s.y - CAM.y) > V.h / CAM.z / 2 + 300) continue;
    const red = redNow(s); const go = s.greenAt && performance.now() - s.greenAt < 2500; if (s.kind !== 'school' && (red || go)) { c.save(); c.globalAlpha = .55 + .35 * sin(t * 6); c.lineWidth = 8; c.strokeStyle = red ? '#ff5a3c' : '#5fd14f'; ell(s.x + (s.kind === 'light' ? 96 : 0), s.y - (s.kind === 'light' ? 58 : 0), 58 + sin(t * 6) * 6, 24); c.stroke(); c.restore(); }
    if (s.kind === 'light') {
      shadow(s.x + 96, s.y - 58, 30, 9, .3); spr(red ? 'road_red' : 'road_green', s.x + 96, s.y - 58, 80, { ay: 209 / 216 });
    } else if (s.kind === 'cross') {
      c.save(); c.fillStyle = 'rgba(244,244,232,.85)'; for (let y = -48; y <= 40; y += 14) { rr(s.x - 17, s.y + y, 34, 7, 2); c.fill(); } c.restore();
      if (red) { const k = clamp(RULE.wait / 2.4), who = BYPLACE[k < .5 ? 'school' : 'library']?.who; if (who) spr(who, s.x + sin(t * 9) * 3, s.y - 62 + k * 150 - abs(sin(t * 9)) * 6, 0, { h: 92, ay: 1 }); }
    } else {
      shadow(s.x - 250, s.y - 62, 28, 9, .3); spr('road_school', s.x - 250, s.y - 62, 100, { ay: 143 / 150 });
    }
  }
}
