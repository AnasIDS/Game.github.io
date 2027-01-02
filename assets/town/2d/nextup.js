/* What to do next, in pictures. A new neighbourhood opens when everyone in this one has been helped, so the
   top bar shows those places (done or still waiting) and the cloud they open; a heart marks each waiting place
   on the map, at the edge of the screen when it is out of sight. Nothing here adds words to be read. */
'use strict';
const frontier = () => [...ORDER()].find(z => !zoneDone(z));
const zonePlaces = (z = frontier()) => { return z ? zoneIds(z).filter(hasCh) : []; };
const waiting = () => zonePlaces().filter(id => !stars(id));
/* after a neighbourhood opens, the journey (cook, carry, read, chest) has its turn before the next one */
const helping = () => MAP.id === 'city' && !G.tour && waiting().length > 0;
const nearest = () => me.path && waiting().includes(me.to) ? me.to : waiting().map(k => [hypot(PL(k).x - me.x, PL(k).y - me.y), k]).sort((a, b) => a[0] - b[0])[0]?.[1];
/* a place helped since the bar was last drawn */
let SEEN_DONE = null;
const newlyDone = k => { SEEN_DONE ||= new Set(Object.keys(G.ch).filter(stars)); if (!stars(k) || SEEN_DONE.has(k)) return false; SEEN_DONE.add(k); return true; };
function zoneHTML(cls = '', zone) {
  return `<span class="zbar ${cls}">${zonePlaces(zone).map(k => `<i data-go="${k}" class="${stars(k) ? 'ok' : 'want'}${newlyDone(k) ? ' joy' : ''}"role="button" aria-label="${PLACE_NAMES[k]}"><img src="${src(bpic(k))}" alt=""><em>${svg(stars(k) ? 'i-check' : 'i-heart')}</em></i>`).join('')}${svg('i-go')}<i class="shut">${CLOUD}</i></span>`;
}
/* the rest waits until the game's own scripts are in */
addEventListener('DOMContentLoaded', () => {
  const layer = document.createElement('div'); layer.id = 'pins'; document.body.append(layer);
  let made = '', was = [], key = '', listAt = 0, near = null, dockAt = 0, seenX, seenY, seenZ, seenW, seenH, seenN, fresh = true;
  /* the two buttons below show what a press will do */
  const dock = () => {
    const a = $('#bAll'); if (a) { const lost = abs(me.x - CAM.x) > V.w / 2 / CAM.z || abs(me.y - CAM.y) > V.h / 2 / CAM.z || CAM.z <= Z().lo * 1.25; if (lost !== a.classList.contains('back')) { if (lost) a.style.setProperty('--car', `url(${rideShot(G.ride)})`); a.classList.toggle('back', lost); } }
    /* the big button always shows the place a press will lead to, also after a drive has changed which one is nearest */
    const b = $('#bNext'), g = b && goal(), k = g ? g.t + g.k : ''; if (b) { b.classList.toggle('going', !!me.to && me.to === g?.k); if (NEXTK !== k) nextBtn(); }
  };
  layer.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); audio(); sfx.pop(); CAM.follow = true; visit(b.dataset.k); };
  document.addEventListener('click', e => { const i = e.target.closest('.zbar i[data-go], #ticket .path i.now[data-go]'); if (!i || mode !== 'map') return; e.stopPropagation(); audio(); sfx.pop(); CAM.follow = true; visit(i.dataset.go); }, true);
  const clamp2 = (v, a, b) => Math.max(a, Math.min(b, v));
  (function tick() {
    requestAnimationFrame(tick);
    const on = typeof mode === 'string' && mode === 'map' && MAP.id === 'city' && !FRAME && !Me.busy && $('#sheet').hidden && !$('#door');
    const now = performance.now(); if (!on || now - listAt > 250) { listAt = on ? now : 0; was = on ? waiting() : []; key = was.join(); near = on ? goal()?.k : null; fresh = true; } if (now - dockAt > 250 && typeof mode === 'string' && mode === 'map' && !FRAME) { dockAt = now; dock(); } const list = was;
    if (key !== made) { made = key; layer.innerHTML = list.map(k => `<button data-k="${k}" aria-label="${PLACE_NAMES[k]}">${svg('i-heart')}<img src="${src(bpic(k))}" alt=""></button>`).join(''); }
    if (!list.length || !fresh && CAM.x === seenX && CAM.y === seenY && CAM.z === seenZ && V.w === seenW && V.h === seenH && list.length === seenN) return;   /* nothing moved */
    fresh = false; seenX = CAM.x; seenY = CAM.y; seenZ = CAM.z; seenW = V.w; seenH = V.h; seenN = list.length;
    const put = EDGE.map(q => ({ x: q.x, y: q.y }));
    list.forEach((k, n) => {
      const b = layer.children[n], p = PL(k), i = im(bpic(k)), h = i.width ? p.w * i.height / i.width : 260;
      let x = (p.x - CAM.x) * CAM.z + V.w / 2, y = (p.y - h * .85 - CAM.y) * CAM.z + V.h / 2, cx = clamp2(x, 40, V.w - 40), cy = clamp2(y, Math.min(190, V.h * .35), Math.max(Math.min(190, V.h * .35), V.h - Math.min(200, V.h * .35))), far = Math.hypot(x - cx, y - cy) > 30;
      /* friends in the same direction stand side by side, not one on top of the other */
      if (far) { const side = cx < 41 || cx > V.w - 41, to = side ? cy > V.h / 2 ? -1 : 1 : cx > V.w / 2 ? -1 : 1; const y0 = cy; for (let j = 0; j < 60 && put.some(q => Math.hypot(q.x - cx, q.y - cy) < 66); j++) if (!side) cx += to * 22; else { cy += to * 22; if (cy < 150 || cy > V.h - 190) { cy = y0; cx += cx < V.w / 2 ? 66 : -66; } } } put.push({ x: cx, y: cy });
      const at = `${cx.toFixed(1)}px ${cy.toFixed(1)}px`;   /* 'translate', not 'transform': the larger pin would be pushed off its house by its own scale */ b.classList.toggle('far', far); if (far) b.style.setProperty('--a', Math.atan2(y - cy, x - cx).toFixed(2) + 'rad'); b.classList.toggle('near', k === near); if (b.dataset.at !== at) b.style.translate = b.dataset.at = at;
    });
  })();
  /* asking for a neighbourhood still under cloud: show who to help to open it */
  const say = line; line = function (t) { say(t); if (t === U.cloudy || t === U.gateShut) { layer.classList.remove('shake'); void layer.offsetWidth; layer.classList.add('shake'); setTimeout(() => { const b = [...layer.children].find(e => e.dataset.k === near) || $('#bNext'); if (mode === 'map' && $('#sheet').hidden && b && !b.hidden) Guide.point(b, 4); }, 300); } };
  /* the list of places marks the one to go to next */
  const dir = directory; directory = function () { dir(); const g = goal(), b = g && $(`#sheet [data-go="${g.k}"]`); if (b) { b.classList.add('dome'); b.scrollIntoView({ block: 'nearest' }); } const at = $(`#sheet [data-go="${G.at}"]`); if (at) { at.classList.add('here'); at.style.setProperty('--car', `url(${rideShot(G.ride)})`); }
    /* a cloud in the list answers, and shows who to help first */
    document.querySelectorAll('#sheet .shut[disabled]').forEach(s => { s.disabled = false; s.setAttribute('aria-disabled', 'true'); s.onclick = e => { e.stopPropagation(); audio(); sfx.no(); speak(U.cloudy); if (b?.isConnected) { b.scrollIntoView({ block: 'nearest', behavior: CALM ? 'auto' : 'smooth' }); if (!CALM) b.animate([{ rotate: '0deg' }, { rotate: '-4deg' }, { rotate: '4deg' }, { rotate: '0deg' }], { duration: 320, iterations: 3 }); } }; }); };
  /* on a place that still needs help, that button stands out */
  const card = placeCard; placeCard = function (k) { const r = card(k), s = MAP.id === 'city' && !helping() && step(), i = !s || s.k !== k ? -1 : s.t === 'read' ? EXTRA[k].findIndex(x => x[3]) : s.t === 'cook' || s.t === 'bake' ? 0 : -1;   /* the journey came here to cook or read: that button stands out */
    if (i >= 0) $(`#sheet [data-x="${i}"]`)?.classList.add('dome'); else if (!stars(k)) $('#sheet [data-ch="0"]')?.classList.add('dome'); return r; };
  const css = document.createElement('style'); css.textContent = `
#pins{position:fixed;left:0;top:0;z-index:1;width:0;height:0}
#pins button{position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;border:3px solid var(--line);background:var(--gold);box-shadow:0 4px 0 var(--line);padding:0;cursor:pointer;display:grid;place-items:center;transition:opacity .2s,scale .25s cubic-bezier(.3,1.6,.5,1);animation:pinin .35s cubic-bezier(.3,1.5,.5,1) backwards}
@keyframes pinin{from{opacity:0;scale:.2}}
#pins button.near{scale:1.22;z-index:1}#pins button:active{scale:.88}
#pins button svg{width:32px;height:32px;fill:#c8385a;animation:pinhop 1s ease-in-out infinite}
#pins button img{display:none;width:46px;height:40px;object-fit:contain}
#pins button.far img{display:block}#pins button.far svg{position:absolute;right:-6px;top:-8px;width:24px;height:24px}
#pins.shake button{animation:pinshake .5s 3}
@keyframes pinhop{50%{transform:translateY(-6px) scale(1.15)}}@keyframes pinshake{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
.zbar{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:nowrap}
.zbar i{position:relative;display:grid;place-items:center;width:48px;height:48px;cursor:pointer;font-style:normal}
.zbar img{width:44px!important;height:40px!important;object-fit:contain}
.zbar i.ok img{opacity:.5}.zbar em{position:absolute;right:-3px;bottom:-4px;width:20px;height:20px;border-radius:50%;border:2px solid var(--line);background:#fff;display:grid;place-items:center}
.zbar em svg{width:13px;height:13px}.zbar .want em{background:var(--gold);animation:pinhop 1s ease-in-out infinite}.zbar .want em svg{fill:#c8385a}
.zbar>svg{width:22px;height:22px;flex:none}.zbar .shut{cursor:default}.zbar .shut .cloud{width:46px;height:34px;fill:#cfd8e6;stroke:var(--line);stroke-width:2}
#win .zbar{margin:6px 0}
@media(max-width:420px){.zbar{gap:0}}
#sheet button.dome{animation:doMe 1.1s ease-in-out infinite;outline:5px solid var(--gold);outline-offset:2px}@keyframes doMe{50%{transform:scale(1.08)}}
@media(prefers-reduced-motion:reduce){#pins button svg,.zbar .want em,#sheet button.dome{animation:none}}`; document.head.append(css);
});
