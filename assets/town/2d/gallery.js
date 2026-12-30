/* The child's own pictures: a page coloured in a story becomes a framed picture. It is hung in the child's home by itself,
   and it waits with the wall decorations, where it can be moved, resized, given another frame, or hung again. */
'use strict';
const artKey = id => 'coloring_art_wall_' + id.slice(4);
function artList() { try { return JSON.parse(localStorage.getItem('coloring_art_wall') || '[]').filter(k => /^\w+$/.test(k) && localStorage.getItem('coloring_art_wall_' + k)); } catch (e) { return []; } }
const artThing = k => ({ id: 'art:' + k, name: 'رَسْمَتِي', cat: 'wall', at: 'wall', img: 'art:' + k, h: 128, price: 0, col: 1, art: 1 });
function loadArt() { const L = artList(); for (const id in CAT) if (CAT[id].art && !L.includes(id.slice(4))) delete CAT[id]; for (const k of L) { CAT['art:' + k] = artThing(k); im('art:' + k); } return L; }
/* a picture that is gone leaves no empty frame behind */
function tidyRoom() { loadArt(); const r = G.rooms[H.id]; if (r) r.items = r.items.filter(q => CAT[q.k]); }
/* wood (or the colour the child chose), a pale border, and two strings up to a nail */
function drawFrame(g, col) {
  const p = g.h * .09, w = g.w + p * 2, h = g.h + p * 2, x = g.x - w / 2, y = g.y - h / 2; c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  /* the frame's soft shadow on the wall */
  shadow(g.x + 8, g.y + 12, w * .66, h * .66, .42);
  /* a twisted cord and a round brass nail */
  for (const [lw, col] of [[4.5, 'rgba(122,70,36,.75)'], [1.8, '#f1d39a']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x + w * .2, y + 3); c.lineTo(g.x, y - g.h * .2); c.lineTo(x + w * .8, y + 3); c.stroke(); }
  ell(g.x + 2, y - g.h * .2 + 3, 7, 7); c.fillStyle = 'rgba(60,28,10,.25)'; c.fill(); ell(g.x, y - g.h * .2, 6.5, 6.5); c.fillStyle = '#f0b83c'; c.fill(); ell(g.x - 2, y - g.h * .2 - 2, 2.6, 2.2); c.fillStyle = '#fff3c0'; c.fill();
  const q = pic('s/art/drawframe_c', col); if (q && q.width) c.drawImage(q, x - p * .5, y - p * .5, w + p, h + p); c.fillStyle = '#fffaf0'; c.fillRect(g.x - g.w / 2 - 4, g.y - g.h / 2 - 4, g.w + 8, g.h + 8);
  /* the picture sits a little deeper than its frame */
  c.fillStyle = 'rgba(90,50,20,.2)'; c.fillRect(g.x - g.w / 2 - 4, g.y - g.h / 2 - 4, g.w + 8, 4); c.fillRect(g.x - g.w / 2 - 4, g.y - g.h / 2, 4, g.h + 4); c.restore();
}
/* find a free place on the wall: first the bedroom, then the play room, then the sitting room */
function hangArt(k) {
  const id = 'art:' + k, name = 'art:' + k; delete IMG[name]; delete URLS[name]; if (!loadArt().includes(k)) return; G.newArt = null; if (Object.values(G.rooms).some(r => r.items.some(q => q.k === id))) { G.newArt = { k, r: Object.keys(G.rooms).find(r => G.rooms[r].items.some(q => q.k === id)) }; save(); return; }
  const keep = H.id; let hung = false; for (const strict of [1, 0]) for (const r of ['bedroom', 'play', 'majlis']) { if (hung) break;
    H.id = r; const L = room().items.filter(q => CAT[q.k]); if (L.filter(q => CAT[q.k].art).length >= 4) continue; const boxes = L.filter(q => CAT[q.k].at !== 'rug' && CAT[q.k].cat !== 'friend' && CAT[q.k].cat !== 'pet').map(q => { const g = geo(q); return [g.x - g.w / 2, g.y - g.h * g.base, g.x + g.w / 2, g.y + g.h * (1 - g.base)]; });
    let best = null, bd = 1e9; for (const y of [222, 205, 240]) for (let x = 0; x <= 460; x += 20) for (const sx of x ? [x, -x] : [0]) { const a = [sx - 134, y - 104, sx + 134, y + 80], over = boxes.reduce((s, b) => s + max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1])), 0) + x * .5; if (over < bd) { bd = over; best = [sx, y]; } }
    if (strict && bd > 11000 && r !== 'majlis') continue; hung = true; const q = I(id, best[0], best[1], { c: ['#b9793f', '#2c8780', '#d3553c', '#f2c23e'][L.length % 4] }); room().items.push(q); G.newArt = { k, r };
  } H.id = keep; save();
}
/* back at home: walk to the wall and look at it together */
function showArt() {
  const a = G.newArt; if (!a || !CAT['art:' + a.k]) return false; G.newArt = null; save(); if (H.id !== a.r) { H.id = a.r; homeUI(); } const q = room().items.find(q => q.k === 'art:' + a.k); if (!q) return false; if (CALM) { H.x = q.x; clampH(); } else H.panTo = q.x; H.act[q.u] = H.t;
  setTimeout(() => { if (mode !== 'home') return; const g = geo(q); H.act[q.u] = H.t; burst(g.x, g.y, 22, { s: 14, col: ['#ffc93c', '#e58aa5', '#5b9fd0'] }); sfx.win(); line(U.artHung); speak(U.artHung); meCheer('point', g.x); }, 600); return true;
}
