/* Neighbours who remember. Every kind deed makes a friend: friends wave when the child drives by, talk about what was
   done for them the next time they meet, and now and then one of them knocks on the door with a present. */
'use strict';
const palsOf = () => G.pals ||= Object.fromEntries(Object.entries(G.ch).filter(([, n]) => n).map(([k, n]) => [k, { n }]));
const hearts = k => min(5, palsOf()[k]?.n || 0), heartsHTML = k => hearts(k) ? `<p class="hearts" aria-label="صَدَاقَتُنَا">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= hearts(k) ? 'on' : ''}">${svg('i-heart')}</i>`).join('')}</p>` : '';
/* deed: help, dish or gift. It is kept until the neighbour has thanked the child for it */
function befriend(k, act) { if (!BYPLACE[k] || k === 'home') return; const p = palsOf()[k] ||= { n: 0 }; p.n++; p.for = act; p.new = 1; p.at = Date.now(); if (act) deed(); save(); }
function memory(k) { const p = palsOf()[k]; if (!p?.for || p.new) return ''; return U[{ help: 'palHelp', dish: 'palDish', gift: 'palGift' }[p.for]]; }
/* the deed is remembered from the next meeting on, not in the same minute */
const partFrom = () => { for (const p of Object.values(palsOf())) delete p.new; };
function recall(k) { const t = memory(k); if (t) { delete palsOf()[k].for; save(); } return t; }

/* ---------- waving from the pavement ---------- */
const WAVE = {}; let hailT = -1e9;
function wave(id, p, t) {
  if (!hearts(id) || !me.path || me.to === id) return WAVE[id] && t - WAVE[id] < 2.6 ? t - WAVE[id] : -1; const near = hypot(p.x - me.x, p.y + 90 - me.y) < 540;
  if (near && !(t - WAVE[id] < 14)) { WAVE[id] = t; sfx.tick(3 + hearts(id)); for (let i = 0; i < 4; i++) mparts.push({ x: p.x - p.w * .5, y: p.y - 40, vx: rnd(-90, 90), vy: rnd(-230, -120), t: 0, col: '#e2566a', k: 'star' }); if (performance.now() - hailT > 45e3 && !talking() && $('#ribbon')?.hidden !== false) { hailT = performance.now(); speak(U.palWave); } }
  return t - WAVE[id] < 2.6 ? t - WAVE[id] : -1;
}
function drawHail(x, y, f) { const k = back(min(1, f * 4)) * (f > 2.3 ? clamp((2.6 - f) / .3) : 1) * clamp(.75 / CAM.z, 1, 1.5); c.save(); c.translate(x, y); c.scale(k, k); rr(-104, -64, 208, 50, 22); c.fillStyle = '#fffaf0'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#6b412a'; c.stroke(); c.beginPath(); c.moveTo(-10, -16); c.lineTo(0, 2); c.lineTo(12, -16); c.fill(); c.stroke(); c.fillRect(-9, -20, 20, 6); label('السَّلَامُ عَلَيْكُمْ!', 0, -41, 25, INK, null); pinHeart(112, -62, 14, '#e2566a'); c.restore(); }

/* ---------- a visit ---------- */
const TREATS = [['c/ing_date', 'تَمْرٌ'], ['p_loaf', 'خُبْزٌ'], ['c/ing_honey', 'عَسَلٌ'], ['c/dish_eid', 'كَعْكٌ'], ['c/dish_pie', 'فَطِيرَةٌ']]; let GUEST = null;
/* a friend comes after the first journey, then after every second one; the last one who was helped comes first */
function guestDue() {
  const n = G.trip?.n || 0; if (n % 2 !== 1 || G.guest?.n === n) return null; const L = Object.keys(palsOf()).filter(k => hearts(k) && k !== G.guest?.k && BYPLACE[k]?.who && inCity(k)); if (!L.length) return null; const last = L.filter(k => palsOf()[k].at).sort((a, b) => palsOf()[b].at - palsOf()[a].at); return last[0] || pick(L);
}
function knock() {
  const k = guestDue(); if (!k || mode !== 'home') return false; const q = BYPLACE[k]; GUEST = { k, q, say: U.guestKnock }; im(q.who); G.guest = { n: G.trip.n, k }; save();
  $('#guest')?.remove(); const e = document.createElement('section'); e.id = 'guest'; e.innerHTML = `<div class="gdoor"><button id="gOpen" aria-label="نَفْتَحُ الْبَابَ"><span class="in"><img src="${src(q.who)}" alt=""></span><span class="leaf"><i></i><i></i><u></u></span></button></div><div class="gsay" hidden></div>`; $('#ui').append(e); document.body.classList.add('dim', 'treat'); play('chop0', { v: .5, rate: .7 }); play('chop1', { v: .5, rate: .7, at: .28 }); play('chop0', { v: .5, rate: .72, at: .56 }); line(U.guestKnock); speak(U.guestKnock); reknock(); return true;
}
/* the friend knocks again, three times at most, for a child who was looking elsewhere */
function reknock() {
  const g = GUEST; let n = 0; const id = setInterval(() => {
    const b = $('#gOpen:not([disabled])'); if (!b || GUEST !== g || n > 2) return clearInterval(id); if (document.hidden) return; n++;
    play('chop0', { v: .5, rate: .7 }); play('chop1', { v: .5, rate: .7, at: .28 }); play('chop0', { v: .5, rate: .72, at: .56 }); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  }, 9000);
}
const guestBox = h => { const b = $('#guest .gsay'); b.hidden = false; b.innerHTML = h; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); };
CLICK_LATE.gOpen = () => {
  const b = $('#gOpen'); if (b.disabled) return; b.disabled = true; $('#guest').classList.add('open'); sfx.ding(); line(''); partFrom(); const m = recall(GUEST.k); GUEST.say = U.guestHello; guestBox(`<h2>${PLACE_NAMES[GUEST.k]}</h2>${heartsHTML(GUEST.k)}<p class="talk">${U.guestHello}</p>`);
  const treat = () => { if (!$('#guest') || GUEST.fed != null) return; GUEST.fed = 0; GUEST.say = U.guestTreat; guestBox(`<p class="talk">${U.guestTreat}</p><div class="treats">${shuffle(TREATS).slice(0, 3).map(([i, w]) => `<button data-treat="${w}"><img src="${src(i)}" alt=""><b>${w}</b></button>`).join('')}</div>`); speak(U.guestTreat); };
  speakThen(U.guestHello, () => { if (m && $('#guest')) { GUEST.say = m; $('#guest .talk').textContent = m; speakThen(m, () => setTimeout(treat, 300)); } else setTimeout(treat, 300); });
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-treat]'); if (!b || !GUEST || GUEST.fed) return; GUEST.fed = 1; b.classList.add('yes'); document.querySelectorAll('[data-treat]').forEach(x => { x.disabled = true; }); sfx.serve(); const g0 = GUEST;
  const L = SANDBOX_CATALOG.filter(q => q.price > 0 && q.price <= 50 && !q.only && !owned(q) && (!q.for || q.for === G.gender)), q = L.length ? pick(L) : null; if (q) G.own.push(q.id); befriend(GUEST.k, ''); save();
  speakThen(b.dataset.treat, () => setTimeout(() => { if (GUEST !== g0 || !$('#guest')) return; g0.say = U.guestThanks; sfx.win(); confetti(); if (!q) Me.earn(15, 'هَدِيَّةُ الْجَارِ'); guestBox(`<div class="ggift">${q ? `<img src="${src(q.img)}" alt=""><b>${q.name}</b>` : `${Me.coin(10, 60)}<b>+${ar(15)}</b>`}</div>${heartsHTML(g0.k)}<p class="talk">${U.guestThanks}</p><div class="row">${q ? `<button class="btn" id="gPut" data-id="${q.id}">أَضَعُهَا فِي غُرْفَتِي</button>` : ''}<button class="btn soft" id="gEnd">${q ? 'فِيمَا بَعْدُ' : 'شُكْرًا!'}</button></div>`); speak(U.guestThanks); }, 250));
});
function guestGone(id) { $('#guest')?.remove(); GUEST = null; document.body.classList.remove('dim', 'treat'); hush(); if (id) { openHome(CAT[id].cat === 'out' ? (SPACES[H.id].out ? H.id : 'garden') : SPACES[H.id].out ? 'bedroom' : H.id); deco(true); addThing(id); } else { sfx.pop(); line(''); } }
CLICK_LATE.gPut = b => guestGone(b.dataset.id); CLICK_LATE.gEnd = () => guestGone();
/* what is worth telling when the child comes in: a new picture first, then a knock at the door */
function homeNews() { if (showArt()) { setTimeout(() => { if (mode === 'home' && !H.open && !$('#chest') && !$('#door') && !Me.busy && $('#sheet').hidden && !$('#night') && !H.held) knock(); }, 5200); return true; } return knock(); }
