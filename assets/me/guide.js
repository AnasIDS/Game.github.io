/* The hoopoe. He says every instruction, flies to the thing to press when the child waits or asks, and goes back to his place.
   A page sets Guide.home (where he rests), Guide.ask (what to do now: { at, text, ring }) and Guide.tap (what a touch does). */
'use strict';
const Guide = (() => {
  const RM = matchMedia('(prefers-reduced-motion:reduce)'), CALM = () => RM.matches || !!window.Me?.pref.calm, O = 'stroke="#4a2b1a" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"';
  const feather = (a, l) => `<g transform="rotate(${a} 66 38)"><path d="M62 38Q59 ${38 - l * .6} 66 ${38 - l}Q73 ${38 - l * .6} 70 38Z" fill="url(#hC)" ${O} stroke-width="2.4"/><path d="M62.500 ${38 - l * .68}Q63 ${38 - l * .9} 66 ${38 - l}Q69 ${38 - l * .9} 69.500 ${38 - l * .68}Q66 ${38 - l * .58} 62.500 ${38 - l * .68}Z" fill="#33211b"/></g>`;
  const wing = c => `<g class="${c}"><path d="M60 58Q84 46 108 74Q112 84 104 88Q82 92 66 80Q56 70 60 58Z" fill="url(#hW)" ${O}/><path d="M74 57Q72 70 76 84M86 60Q84 74 88 88M97 67Q95 78 99 88" fill="none" stroke="#fff6e1" stroke-width="5" stroke-linecap="round"/><path d="M63 60Q82 51 99 66" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/></g>`;
  const SVG = `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="hB" cx=".34" cy=".24" r=".85"><stop offset="0" stop-color="#ffd9ae"/><stop offset=".45" stop-color="#eaa263"/><stop offset="1" stop-color="#a95a2b"/></radialGradient><linearGradient id="hC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffc98f"/><stop offset="1" stop-color="#cf7434"/></linearGradient><linearGradient id="hW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4038"/><stop offset="1" stop-color="#2a1a16"/></linearGradient></defs>
  <g class="flip"><g class="bob"><path d="M92 82L116 100Q118 108 110 108L84 94Z" fill="url(#hW)" ${O}/><path d="M97 91l13 11" stroke="#fff6e1" stroke-width="5" stroke-linecap="round"/>${wing('wing2')}
  <g class="legs"><path d="M64 98v11m-7 0h11M76 98v11m-7 0h11" fill="none" ${O}/></g>
  <g class="crest">${feather(66, 25)}${feather(44, 29)}${feather(22, 32)}${feather(0, 33)}${feather(-22, 29)}</g>
  <path d="M40 40Q52 24 68 34Q78 42 76 54Q96 66 94 84Q88 102 68 101Q48 98 48 78Q48 68 45 62Q34 54 40 40Z" fill="url(#hB)" ${O}/><path d="M53 78Q56 95 72 97Q60 88 60 72Z" fill="#fff1dc" opacity=".75"/>
  <path class="jaw" d="M37 52Q22 56 9 67Q26 62 41 58Z" fill="#6d5648" ${O} stroke-width="2.6"/><path d="M39 45Q20 50 6 66Q24 55 42 54Z" fill="#4c3a33" ${O} stroke-width="2.6"/>
  <circle cx="50" cy="45" r="7.500" fill="#fff"/><circle cx="48.500" cy="45.500" r="5" fill="#2b1710"/><circle cx="47" cy="43.500" r="1.900" fill="#fff"/><path class="lid" d="M42 45a8 8 0 0 1 16 0a8 8 0 0 1-16 0Z" fill="#eaa263"/><circle cx="58" cy="57" r="5" fill="#f0805a" opacity=".5"/>${wing('wing')}</g></g></svg>`;
  let el, x = -120, y = 200, vx = 0, goal = null, until = 0, quiet = 0, nudges = 0, ring = null, talkT, last = 0, shown = true;
  const api = { home: null, ask: null, tap: null, wait: 11, svg: SVG, step, show, talk, point, rest, nudge, wipe, open, get el() { return el; } };
  function make() { if (el) return; el = document.createElement('button'); el.id = 'hud'; el.type = 'button'; el.setAttribute('aria-label', 'يَا هُدْهُدُ، أَحْتَاجُ إِلَى مُسَاعَدَةٍ'); el.innerHTML = SVG; el.hidden = true; document.body.append(el);
    el.onclick = e => { e.stopPropagation(); if (typeof audio === 'function') audio(); if (typeof sfx !== 'undefined') sfx.pop(); quiet = 0; el.classList.add('hi'); setTimeout(() => el.classList.remove('hi'), 900); api.tap ? api.tap() : nudge(true); };
    for (const n of ['pointerdown', 'keydown', 'wheel']) addEventListener(n, e => { if (n === 'pointerdown' && e.target.closest?.('#hud')) return; quiet = 0; nudges = 0; if (goal && performance.now() > until - 2600) rest(); }, { capture: true, passive: true }); requestAnimationFrame(loop); }
  function loop(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; step(dt); requestAnimationFrame(loop); }
  const spot = g => { g = typeof g === 'function' ? g() : g; if (!g) return null; if (g.getBoundingClientRect) { if (!g.isConnected) return null; const r = g.getBoundingClientRect(); if (!r.width) return null; return { x: r.left + r.width / 2 + Math.max(0, r.width / 2 - 60), y: r.top, h: r.height, w: r.width }; } return g; };
  /* sizes and places on the page are read a few times a second, not in every frame */
  let hAt = 0, hWas = null, sAt = 0, sWas = null, sFor = null, size = 0, put = '';
  const rested = n => { if (n - hAt > 120 || n < hAt) { hAt = n; hWas = shown && api.home ? api.home() : null; if (hWas) size = el.offsetWidth || size; } return hWas; }, spotted = n => { if (sFor !== goal || n - sAt > 60) { sAt = n; sFor = goal; sWas = spot(goal); } return sWas; };
  function step(dt) {
    if (!el) return; const now = performance.now(), h = rested(now); if (!h) { el.hidden = true; return; } if (el.hidden) { el.hidden = false; x = h.x; y = h.y - 60; }
    if (goal && now > until) rest(); const s = size || 92, p = goal && spotted(now), at = p ? { x: clampX(p.x + s * .36, s), y: Math.max(4, Math.min(innerHeight - s - 4, p.y - s * (p.w && p.w < 260 ? 1.02 : .9))) } : h; if (goal && !p) rest();
    const dx = at.x - x, dy = at.y - y, d = Math.hypot(dx, dy), k = CALM() ? 1 : 1 - Math.exp(-dt * 5.2); x += dx * k; y += dy * k; vx = dx; const fly = d > 26; el.classList.toggle('fly', fly); el.classList.toggle('point', !!p && !fly); if (fly && Math.abs(dx) > 14) el.classList.toggle('r', dx > 0); else if (!fly) el.classList.toggle('r', p ? false : h.face !== 'l');
    const tr = `translate(${x.toFixed(1)}px,${(y - (fly ? Math.min(26, d * .12) : 0)).toFixed(1)}px)`; if (tr !== put) el.style.transform = put = tr;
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
  function wipe(f, { label, pic, at, min = 260 } = {}) { const e = cover(label, pic, at); wide(e); void e.firstChild.offsetWidth; requestAnimationFrame(() => { e.firstChild.style.width = e.firstChild.style.height = ''; e.classList.add('shut'); }); setTimeout(() => { const t = performance.now(); Promise.resolve(f()).catch(() => {}).then(() => setTimeout(() => reveal(e), Math.max(0, min - performance.now() + t))); }, 430); }
  /* the new picture is already there: only open */
  function open() { const e = cover(); e.classList.add('shut'); requestAnimationFrame(() => reveal(e)); setTimeout(() => reveal(e), 60); }
  return api;
})();
