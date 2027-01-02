/* The helper: the hoopoe, or another animal the child has chosen. It says every instruction, goes to the thing to press when the child
   waits or asks, and goes back to its place.
   A page sets Guide.home (where it rests), Guide.ask (what to do now: { at, text, ring }) and Guide.tap (what a touch does). */
'use strict';
const Guide = (() => {
  const RM = matchMedia('(prefers-reduced-motion:reduce)'), CALM = () => RM.matches || !!window.Me?.pref.calm;
  /* every helper is one sheet of whole drawings (assets/drawings/helpers), 8 in a row, 300 wide, all facing right.
     go: the drawings of moving, and how long each one stays */
  const REST = { talk: [1, 2, 1, 0, 3, 0, 2, 1], blink: [4, 4], point: 5, yay: 6, think: 7, go: [8, 9, 10, 11, 12, 13, 14, 15] };
  const PALS = [
    { k: 'hoopoe', n: 'الْهُدْهُدُ', hi: 'السَّلَامُ عَلَيْكُمْ! أَنَا الْهُدْهُدُ، أَطِيرُ مَعَكُمْ وَأَدُلُّكُمْ عَلَى الطَّرِيقِ.', talk: [1, 2, 3, 2, 1, 0, 4, 0], blink: [5, 6, 5], point: 13, yay: 14, think: 15, go: [16, 17, 18, 19, 20, 21, 22, 23], ms: 50, off: 8, land: 10 },
    { k: 'dino', n: 'الدِّينَاصُورُ', hi: 'السَّلَامُ عَلَيْكُمْ! أَنَا الدِّينَاصُورُ الصَّغِيرُ، أَمْشِي مَعَكُمْ وَأَدُلُّكُمْ عَلَى الطَّرِيقِ.', ...REST, ms: 78 },
    { k: 'kitten', n: 'الْقِطُّ', hi: 'السَّلَامُ عَلَيْكُمْ! أَنَا الْقِطُّ الصَّغِيرُ، أَقْفِزُ مَعَكُمْ وَأَدُلُّكُمْ عَلَى الطَّرِيقِ.', ...REST, ms: 64 },
    { k: 'foal', n: 'الْمُهْرُ', hi: 'السَّلَامُ عَلَيْكُمْ! أَنَا الْمُهْرُ الْعَرَبِيُّ، أَجْرِي مَعَكُمْ وَأَدُلُّكُمْ عَلَى الطَّرِيقِ.', ...REST, ms: 66 },
    { k: 'shark', n: 'الْقِرْشُ', hi: 'السَّلَامُ عَلَيْكُمْ! أَنَا الْقِرْشُ الصَّغِيرُ، أَسْبَحُ مَعَكُمْ وَأَدُلُّكُمْ عَلَى الطَّرِيقِ.', ...REST, ms: 95 },
  ];
  const WHO = 'مَنْ يُسَاعِدُنَا الْيَوْمَ؟', pal = () => PALS[window.Me?.pref.pal | 0] || PALS[0], DIR = 'assets/drawings/helpers/', face = (p = pal()) => DIR + p.k + '_face.webp', SHEETS = {};
  const sheetOf = p => SHEETS[p.k] ||= Object.assign(new Image(), { decoding: 'async', src: DIR + p.k + '.webp', onerror() { setTimeout(() => { delete SHEETS[p.k]; }, 4000); } });
  const paint = (cv, p, f) => { const i = sheetOf(p); if (!i.complete || !i.naturalWidth) return false; const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(i, f % 8 * 300, (f >> 3) * 300, 300, 300, 0, 0, cv.width, cv.height); return true; };
  /* which drawing shows now. st: { go, since, landed, talk, point, yay, wait } */
  const BLINK = 4300;
  function drawing(p, now, st) {
    if (st.go) { const t = now - st.since; return p.off && t < 90 ? p.off : p.go[Math.floor(t / p.ms) % p.go.length]; }
    if (p.land && now - st.landed < 260) return now - st.landed < 170 ? p.land : p.off;
    if (st.yay) return p.yay; if (st.point) return p.point; if (st.talk) return p.talk[Math.floor(now / 105) % p.talk.length];
    const b = now % BLINK, n = Math.floor(b / 75); return n < p.blink.length ? p.blink[n] : st.wait ? p.think : 0;
  }
  let el, cv, drawn = '', goSince = 0, landed = -1e4, x = -120, y = 200, vx = 0, vy = 0, goal = null, until = 0, quiet = 0, nudges = 0, ring = null, talkT, last = 0, shown = true;
  const api = { home: null, ask: null, tap: null, wait: 11, step, show, talk, point, rest, nudge, wipe, open, choose, met: 0, get hello() { return pal().hi; }, get face() { return face(); }, get el() { return el; } };
  function make() { if (el) return; el = document.createElement('button'); el.id = 'hud'; el.type = 'button'; el.setAttribute('aria-label', 'أَحْتَاجُ إِلَى مُسَاعَدَةٍ'); el.innerHTML = '<span class="bobw"><span class="flip"><canvas width="256" height="256"></canvas></span></span>'; cv = el.querySelector('canvas'); el.hidden = true; document.body.append(el);
    el.onclick = e => { e.stopPropagation(); if (typeof audio === 'function') audio(); if (typeof sfx !== 'undefined') sfx.pop(); quiet = 0; el.classList.add('hi'); setTimeout(() => el.classList.remove('hi'), 900); api.tap ? api.tap() : nudge(true); };
    for (const n of ['pointerdown', 'keydown', 'wheel']) addEventListener(n, e => { if (n === 'pointerdown' && e.target.closest?.('#hud')) return; quiet = 0; nudges = 0; if (goal && performance.now() > until - 2600) rest(); }, { capture: true, passive: true }); requestAnimationFrame(loop); }
  function loop(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; step(dt); requestAnimationFrame(loop); }
  const spot = g => { g = typeof g === 'function' ? g() : g; if (!g) return null; if (g.getBoundingClientRect) { if (!g.isConnected) return null; const r = g.getBoundingClientRect(); if (!r.width) return null; return { x: r.left + r.width / 2 + Math.max(0, r.width / 2 - 60), y: r.top, h: r.height, w: r.width }; } return g; };
  /* sizes and places on the page are read a few times a second, not in every frame */
  let hAt = 0, hWas = null, sAt = 0, sWas = null, sFor = null, size = 0, put = '', tilt = 0;
  const rested = n => { if (n - hAt > 120 || n < hAt) { hAt = n; hWas = shown && api.home ? api.home() : null; if (hWas) size = el.offsetWidth || size; } return hWas; }, spotted = n => { if (sFor !== goal || n - sAt > 60) { sAt = n; sFor = goal; sWas = spot(goal); } return sWas; };
  function step(dt) {
    if (!el) return; const now = performance.now(), h = rested(now); if (!h) { el.hidden = true; return; } if (el.hidden) { el.hidden = false; x = h.x; y = h.y - 60; vx = vy = 0; }
    if (goal && now > until) rest(); const s = size || 92, p = goal && spotted(now), at = p ? { x: clampX(p.x + s * .36, s), y: Math.max(4, Math.min(innerHeight - s - 4, p.y - s * (p.w && p.w < 260 ? 1.02 : .9))) } : h; if (goal && !p) rest();
    /* a soft spring: he gathers speed, glides and settles, instead of jumping off at full speed */
    const dx = at.x - x, dy = at.y - y, d = Math.hypot(dx, dy), W = 6.5;
    if (CALM()) { x = at.x; y = at.y; vx = vy = 0; } else { vx += (dx * W * W - 2 * W * vx) * dt; vy += (dy * W * W - 2 * W * vy) * dt; x += vx * dt; y += vy * dt; }
    const fly = d > (el.classList.contains('fly') ? 12 : 30); if (fly !== el.classList.contains('fly')) { el.classList.toggle('fly', fly); if (fly) goSince = now; else landed = now; } el.classList.toggle('point', !!p && !fly); if (fly && Math.abs(dx) > 14) el.classList.toggle('r', dx > 0); else if (!fly) el.classList.toggle('r', p ? false : h.face !== 'l');
    const tr = `translate(${x.toFixed(1)}px,${(y - Math.min(26, d * .12)).toFixed(1)}px)`; if (tr !== put) el.style.transform = put = tr;
    /* he leans into his flight and straightens as he lands */
    const lean = fly && !CALM() ? Math.round(Math.max(-14, Math.min(14, dx * .06))) : 0; if (lean !== tilt) cv.style.rotate = (tilt = lean) + 'deg';
    { const c = el.classList, P = pal(), f = drawing(P, now, { go: fly && !CALM(), since: goSince, landed: CALM() ? -1e4 : landed, talk: c.contains('talk'), point: !!p && !fly, yay: c.contains('yay') || c.contains('hi'), wait: quiet > api.wait * .6 && quiet < api.wait * .6 + 2.2 && !goal }); if (P.k + f !== drawn && paint(cv, P, f)) { drawn = P.k + f; if (el.dataset.pal !== P.k) el.dataset.pal = P.k; } }
    quiet += dt; if (quiet > api.wait * (nudges + 1) && nudges < 6 && !goal && !document.hidden) { nudges++; quiet = 0; nudge(false); }
  }
  const clampX = (v, s) => Math.max(4, Math.min(innerWidth - s - 4, v));
  function show(v) { make(); shown = v; }
  function talk(text) { if (text) window.Me?.hail?.(text); make(); clearTimeout(talkT); el.classList.toggle('talk', !!text); if (text) talkT = setTimeout(() => el.classList.remove('talk'), Math.min(6000, 700 + text.length * 48)); }
  /* fly to something and stay there a moment */
  function point(g, s = 3.8, mark = true) { make(); rest(); goal = g; until = performance.now() + s * 1000; quiet = 0; const e = typeof g === 'function' ? g() : g; if (mark && e?.classList) { ring = e; e.classList.add('hud-ring'); } }
  function rest() { goal = null; ring?.classList.remove('hud-ring'); ring = null; }
  /* what should I do now? */
  function nudge(asked) { const q = api.ask?.(asked); if (!q) return; if (q.at) point(q.at, q.time || 3.8, q.ring !== false); if (q.text && asked) { api.line?.(q.text); talk(q.text); } }

  /* ---------- choosing the helper ---------- */
  function choose(done) {
    document.getElementById('pals')?.remove(); const e = document.createElement('section'); e.id = 'pals'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', WHO); let on = pal(), yay = 0, talking = 0, dead = 0; const was = shown; shown = false;
    e.innerHTML = `<div><h2>${WHO}</h2><div class="pals">${PALS.map((p, i) => `<button data-p="${i}" aria-label="${p.n}"><canvas width="300" height="300"></canvas><b>${p.n}</b></button>`).join('')}</div><button class="pal-ok" aria-label="نَعَمْ"><svg viewBox="0 0 24 24"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg></button></div>`;
    document.body.append(e); const B = [...e.querySelectorAll('[data-p]')], mark = () => B.forEach((b, i) => b.setAttribute('aria-pressed', PALS[i] === on)), say = t => { (api.voice || api.line)?.(t); }; mark(); B[PALS.indexOf(on)].focus({ preventScroll: true });
    (function play(t) { if (dead) return; B.forEach((b, i) => { const p = PALS[i], me = p === on, f = CALM() ? 0 : drawing(p, t + i * 870, { landed: -1e4, yay: me && t < yay, talk: me && t < talking, go: me && t > talking && Math.floor((t - talking) / 2600) % 2 === 1, since: 0 }), c = b.firstChild; if (c.f !== f && paint(c, p, f)) c.f = f; }); requestAnimationFrame(play); })(performance.now());
    e.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; ev.stopPropagation(); if (typeof audio === 'function') audio(); if (typeof sfx !== 'undefined') sfx.pop();
      if (b.dataset.p) { on = PALS[+b.dataset.p]; const t = performance.now(); yay = t + 800; talking = t + 5200; window.Me?.setPref('pal', +b.dataset.p); api.met = 1; mark(); say(on.hi); return; }
      dead = 1; shown = was; e.classList.add('off'); setTimeout(() => e.remove(), 260); done?.(); };
    setTimeout(() => !dead && !yay && say(WHO), 350);
  }

  /* ---------- the doorway ---------- */
  const cover = (label, pic, at) => { document.getElementById('door')?.remove(); const e = document.createElement('div'), m = at || { x: innerWidth / 2, y: innerHeight / 2 }; e.id = 'door'; e.innerHTML = `<i style="left:${m.x}px;top:${m.y}px"></i><div>${pic ? `<img src="${pic}" alt="">` : ''}<span>${label || ''}</span></div>`; document.body.append(e); return e; };
  const wide = e => { const i = e.firstChild; i.style.width = i.style.height = 2.3 * Math.hypot(innerWidth, innerHeight) + 'px'; };
  function reveal(e) { if (!e.isConnected) return; const i = e.firstChild; i.style.left = i.style.top = '50%'; e.classList.remove('shut'); void i.offsetWidth; wide(e); e.style.pointerEvents = 'none'; setTimeout(() => e.remove(), 460); }
  /* close, do the work (it may return a promise), open again */
  function wipe(f, { label, pic, at, min = 260 } = {}) { const e = cover(label, pic, at); wide(e); void e.firstChild.offsetWidth; requestAnimationFrame(() => { e.firstChild.style.width = e.firstChild.style.height = ''; e.classList.add('shut'); }); setTimeout(() => { const t = performance.now(); Promise.resolve().then(f).catch(() => {}).then(() => setTimeout(() => reveal(e), Math.max(0, min - performance.now() + t))); }, 430); }
  /* the new picture is already there: only open */
  function open() { const e = cover(); e.classList.add('shut'); requestAnimationFrame(() => reveal(e)); setTimeout(() => reveal(e), 60); }
  return api;
})();
