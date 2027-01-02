/* The hoopoe. He says every instruction, flies to the thing to press when the child waits or asks, and goes back to his place.
   A page sets Guide.home (where he rests), Guide.ask (what to do now: { at, text, ring }) and Guide.tap (what a touch does). */
'use strict';
const Guide = (() => {
  const RM = matchMedia('(prefers-reduced-motion:reduce)'), CALM = () => RM.matches || !!window.Me?.pref.calm, O = 'stroke="#4a2b1a" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"';
  const POSE = ['stand', 'blink', 'talk', 'up', 'down', 'point'];
  const SVG = `<svg viewBox="0 0 120 120" aria-hidden="true"><g class="flip"><g class="bob">${POSE.map(p => `<image class="p-${p}" href="assets/drawings/art/hoopoe_${p}.webp" x="4" y="4" width="112" height="112" transform="matrix(-1 0 0 1 120 0)"/>`).join('')}</g></g></svg>`;
  let el, x = -120, y = 200, vx = 0, vy = 0, goal = null, until = 0, quiet = 0, nudges = 0, ring = null, talkT, last = 0, shown = true;
  const api = { home: null, ask: null, tap: null, wait: 11, svg: SVG, step, show, talk, point, rest, nudge, wipe, open, get el() { return el; } };
  function make() { if (el) return; el = document.createElement('button'); el.id = 'hud'; el.type = 'button'; el.setAttribute('aria-label', 'يَا هُدْهُدُ، أَحْتَاجُ إِلَى مُسَاعَدَةٍ'); el.innerHTML = '<span class="bobw">' + SVG + '</span>'; el.hidden = true; document.body.append(el);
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
    const fly = d > (el.classList.contains('fly') ? 12 : 30); el.classList.toggle('fly', fly); el.classList.toggle('point', !!p && !fly); if (fly && Math.abs(dx) > 14) el.classList.toggle('r', dx > 0); else if (!fly) el.classList.toggle('r', p ? false : h.face !== 'l');
    const tr = `translate(${x.toFixed(1)}px,${(y - Math.min(26, d * .12)).toFixed(1)}px)`; if (tr !== put) el.style.transform = put = tr;
    /* he leans into his flight and straightens as he lands */
    const lean = fly && !CALM() ? Math.round(Math.max(-14, Math.min(14, dx * .06))) : 0; if (lean !== tilt) el.firstElementChild.firstElementChild.style.rotate = (tilt = lean) + 'deg';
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
