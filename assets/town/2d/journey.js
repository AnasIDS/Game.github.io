/* The journey: a short path that strings the whole game together. Help a friend, cook, carry the dish to a neighbour,
   read a story, then open the surprise chest at home. It only uses places the child has discovered, it never runs out
   of time, and playing anywhere else is always allowed. The hoopoe and the big gold button both follow it. */
'use strict';
const inCity = id => { const p = LANDS.city.place[keyOf(id)]; return !!p && !p.gate && OPEN.has(p.z); };
const KIND = { help: ['نُسَاعِدُ', 'i-heart'], cook: ['نَطْبُخُ', 'i-pot'], bake: ['نَخْبِزُ', 'i-pot'], give: ['نُوصِلُ', 'i-box'], read: ['نَقْرَأُ', 'i-book'], home: ['نَفْتَحُ الصُّنْدُوقَ', 'i-chest'], back: [PLACE_NAMES.toCity, 'i-map'], sell: [PLACE_NAMES.finds, 'i-coin'] };
const GIFTBOX = { k: 's/sz_9_4', n: 'عُلْبَةُ الْهَدِيَّةِ' };
let JOY = 0; /* a step was just finished: the path on top celebrates it */
/* little sparks over the page (chest, treats, the book's games); a panel leaving fades instead of vanishing */
function sparks(el, n = 10, cols = ['#ffc93c', '#e58aa5', '#5b9fd0', '#7cb857'], shape = '★') {
  if (CALM || !el?.isConnected) return; const r = el.getBoundingClientRect(); if (!r.width) return; const x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < n; i++) { const e = document.createElement('i'), a = i / n * TAU + rnd(-.3, .3), d = max(r.width, r.height) * .42 + rnd(20, 70); e.className = 'spk'; e.textContent = shape; e.style.cssText = `left:${x}px;top:${y}px;color:${cols[i % cols.length]};font-size:${rnd(16, 30) | 0}px`; document.body.append(e);
    e.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(${cos(a) * d - 12}px,${sin(a) * d - 30}px) scale(1.15) rotate(${rnd(-90, 90)}deg)`, opacity: 1, offset: .6 }, { transform: `translate(${cos(a) * d * 1.15 - 12}px,${sin(a) * d + 16}px) scale(.5) rotate(${rnd(-160, 160)}deg)`, opacity: 0 }], { duration: rnd(560, 820), easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => e.remove(); setTimeout(() => e.remove(), 900); }
}
function leave(el) { if (!el) return; if (CALM) return el.remove(); el.inert = true; el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(34px) scale(.93)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => el.remove(), 230); }
document.head.append(Object.assign(document.createElement('style'), { textContent: `
.spk{position:fixed;z-index:40;pointer-events:none;font-style:normal;line-height:1;text-shadow:0 1px 0 rgba(110,60,20,.45)}
#chest{animation:chestin .62s cubic-bezier(.25,1.5,.45,1) backwards}
@keyframes chestin{from{opacity:0;transform:translateY(-70px) scale(.72)}}
#jChest{position:relative;isolation:isolate}
#jChest .chest{transition:scale .14s cubic-bezier(.3,1.8,.5,1)}#jChest:active:not(:disabled) .chest{scale:.92}
#jChest::before{content:'';position:absolute;z-index:-1;left:50%;top:46%;width:230%;aspect-ratio:1;translate:-50% -50%;border-radius:50%;pointer-events:none;opacity:0;transition:opacity .6s;background:repeating-conic-gradient(rgba(255,214,90,.55) 0 9deg,transparent 9deg 30deg);-webkit-mask-image:radial-gradient(closest-side,#000 25%,transparent 100%);mask-image:radial-gradient(closest-side,#000 25%,transparent 100%)}
#jChest:disabled::before{opacity:1;animation:rays 14s linear infinite}
@keyframes rays{to{rotate:360deg}}
.chest.open .opened{transform-box:fill-box;transform-origin:50% 100%;animation:lidup .5s cubic-bezier(.3,1.8,.5,1)}
@keyframes lidup{from{transform:scale(1.14,.78)}}
.prize img,.ggift img{animation:hover 2.4s ease-in-out infinite;filter:drop-shadow(0 10px 6px rgba(60,28,10,.3))}
@keyframes hover{50%{translate:0 -9px}}
.path u{border-top:0;height:6px;background:radial-gradient(circle,#c49a63 2.6px,transparent 3.2px) 0 50%/9px 6px repeat-x}
.path i.ok+u{background-image:radial-gradient(circle,#2c8780 2.8px,transparent 3.4px)}
.path u:has(+i.now){background:none;position:relative;overflow:hidden}
.path u:has(+i.now)::after{content:'';position:absolute;inset:0 -9px 0 0;background:radial-gradient(circle,#d98a1f 3px,transparent 3.6px) 0 50%/9px 6px repeat-x;animation:march .8s linear infinite}
@keyframes march{to{transform:translateX(-9px)}}
` }));
function planTrip(n = 0) {
  const all = [...ORDER()].filter(z => OPEN.has(z)).flatMap(zoneIds).filter(hasCh); let help = null; for (let i = 0; i < 3 && !help; i++) help = all.find(id => stars(id) === i); help ||= pick(all);
  const turn = L => { L = L.filter(inCity); return L.length ? L[n % L.length] : null; }, oven = turn(['kitchen', 'bakery']), book = turn([...new Set(['garden', 'park', 'sara', ...Object.keys(STORY)])].filter(k => k !== help && k !== oven)) || (inCity('garden') ? 'garden' : inCity('park') ? 'park' : null);
  const near = turn(['neigh', 'grandpa', 'sara', 'flowers', 'sport', 'build', 'mosque', 'hospital', 'fire', 'school'].filter(k => k !== help && k !== oven && k !== book)) || all.find(k => k !== help);
  G.trip = { n, at: 0, carry: null, s: [{ t: 'help', k: help }, oven && { t: oven === 'bakery' ? 'bake' : 'cook', k: oven }, near && { t: 'give', k: near }, book && { t: 'read', k: book }, { t: 'home', k: 'home' }].filter(Boolean) }; save();
}
const step = () => { if (!G.trip) planTrip(); return G.trip.s[G.trip.at]; };
for (const s of G.trip?.s || []) if (s.t === 'read' && s.k === 'lantern') s.k = 'maryam';   /* a journey saved before Maryam had her own house */
/* where to go now: a parcel already on the car, then the journey; other lands have their own next place */
function goal() {
  if (ERR.now && MAP.id === 'city') return { t: 'give', k: ERR.now.to }; if (MAP.id !== 'city') { const k = nextPlace(); return k ? { t: 'help', k } : MAP.id === 'beach' ? Object.entries(G.finds).some(([k, n]) => n && SEA[k]) ? { t: 'sell', k: 'finds' } : { t: 'back', k: 'bstation' } : { t: 'back', k: 'toCity' }; } const b = beyond(); return helping() ? { t: 'help', k: nearest() } : b ? { t: 'help', k: b } : step();
}
/* the whole city is helped: the friends who still wait live behind the gates, so the journey's help leads there */
function beyond() { if (step().t !== 'help' || !cityDone()) return null; const g = [['toJungle', 'jungle'], ['toWorks', 'works']].find(([, l]) => ids(l).some(id => hasCh(id) && !stars(id))); return g ? g[0] : null; }
const goalLine = g => ERR.now && MAP.id === 'city' ? U.tripGift : !g ? '' : { help: U.tripHelp, cook: U.tripCook, bake: U.tripBake, give: G.trip.carry?.k.startsWith('c/') ? U.tripGive : U.tripGift, read: U.tripRead, home: U.tripHome }[g.t] || PLACE_NAMES[g.k];
/* anything of the right kind counts, wherever the child chose to do it */
function didStep(t, carry) {
  const s = step(); if (!s || !(s.t === t || t === 'cook' && s.t === 'bake')) return false; const T0 = G.trip; T0.at++; if (carry) T0.carry = carry; else if (t === 'give') T0.carry = null; else if (t === 'help' && step().t === 'give') T0.carry = GIFTBOX; if (T0.carry) im(T0.carry.k); JOY = performance.now(); save(); return true;
}
const load = () => ERR.now ? ERR.now.k : G.trip?.carry?.k; /* what the car carries */
function pathHTML(cls = '') {
  const q = G.trip, far = MAP.id === 'city' && beyond(); return `<span class="path ${cls}">${q.s.map((s, i) => (i === q.at && far ? { t: 'help', k: far } : s)).map((s, i) => `<i class="${i < q.at ? 'ok' : i === q.at ? 'now' : ''}${JOY && i === q.at - 1 ? ' joy' : ''}"${i === q.at && s.t !== 'home' ? ` data-go="${s.k}"` : ''}>${s.t === 'home' ? CHEST(0) : `<img src="${src(bpic(s.k))}" alt="${PLACE_NAMES[s.k]}">`}<em>${svg(i < q.at ? 'i-check' : KIND[s.t][1])}</em></i>`).join('<u></u>')}</span>`;
}
let NEXTK = '';   /* what the big button shows now */
function nextHTML() { const g = goal(); NEXTK = g ? g.t + g.k : ''; return g ? `${g.t === 'home' ? CHEST(0) : `<img src="${src(bpic(g.k))}" alt="">`}<b>${KIND[g.t][0]}</b>${svg('i-go')}` : ''; }
function goNext() { const g = goal(); if (!g) return; sfx.pop(); if (mode === 'home') return leaveHome(() => setTimeout(() => visit(goal().k), 500)); CAM.follow = true; visit(g.k); }
/* arriving where the journey leads goes straight in: no menu in between */
function arriveStep(k) {
  if (MAP.id !== 'city') return false; const s = step(); if (!s || s.k !== k) return false;
  if (s.t === 'give') { const q = BYPLACE[k], c0 = G.trip.carry || GIFTBOX, food = c0.k.startsWith('c/'); didStep('give'); befriend(k, food ? 'dish' : 'gift'); Me.earn(8, 'هَدِيَّةٌ لِلْجَارِ'); sfx.win(); confetti(); ticket(); nextBtn();
    sheet(`<div class="given"><img class="hero" src="${src(q.who)}" alt=""><img class="dish" src="${src(c0.k)}" alt=""></div><div><h2>${PLACE_NAMES[k]}</h2>${heartsHTML(k)}<p class="talk">${food ? U.tripGiven : U.errandDone}</p>${pathHTML()}<div class="row"><button class="btn" id="jNext">${KIND[(goal() || step()).t][0]} ${svg('i-go')}</button></div></div>`, 'card give'); speak(food ? U.tripGiven : U.errandDone); return true; }
  if ((s.t === 'cook' || s.t === 'bake' || s.t === 'read') && !s.tried) { s.tried = 1; save(); if (s.t === 'read') EXTRA[k].find(x => x[3])[1](); else EXTRA[k][0][1](); return true; } return false;   /* a child who backed out gets the place's card next time */
}
/* now and then a building has a parcel for somebody: a present floats over it */
let GIFT = null;
function offerGift() {
  if (MAP.id !== 'city' || ERR.now || GIFT || !G.trip?.n || random() < .35) return; const free = id => inCity(id) && id !== G.at && id !== 'home' && !G.trip.s.some(s => s.k === id), L = ERRANDS.filter(e => free(e[1]) && inCity(e[2]) && e[2] !== 'home' && e[0] !== ERR.last); if (!L.length) return; const [k, from, to, name] = pick(L); GIFT = { k, from, to, name }; [k, bpic(from), bpic(to)].forEach(im);
}
function takeGift() { ERR.last = GIFT.k; ERR.now = G.parcel = GIFT; save(); GIFT = null; me.pickup = false; sfx.serve(); mapBurst(me, '#e2566a', 'star'); me.jump = 1; ticket(); nextBtn(); line(U.errandStart); speak(U.errandStart); }

/* ---------- the surprise chest ---------- */
const CHEST = open => `<svg class="chest${open ? ' open' : ''}" viewBox="0 0 120 104" aria-hidden="true"><image class="shut" href="assets/drawings/art/chest_shut.webp" x="6" y="8" width="108" height="94"/><image class="opened" href="assets/drawings/art/chest_open.webp" x="4" y="0" width="112" height="104"/></svg>`;
function showChest() { $('#chest')?.remove(); const e = document.createElement('section'); e.id = 'chest'; e.innerHTML = `<button id="jChest" aria-label="صُنْدُوقُ الْمُفَاجَآتِ">${CHEST(1).replace(' open', '')}</button>`; $('#ui').append(e); taps = 0; document.body.classList.add('dim', 'treat'); line(U.tripHome); speak(U.tripHome); }
let taps = 0;
function tapChest() {
  const b = $('#jChest'); if (!b || b.disabled) return; b.onanimationend = () => b.classList.remove('shake'); taps++; b.dataset.n = min(2, taps); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); sfx.tick(taps * 2); sparks(b, 3 + taps * 2, ['#ffc93c', '#fff0b0']); if (taps < 3) return; taps = 0; b.disabled = true;
  const L = SANDBOX_CATALOG.filter(q => q.price > 0 && q.price <= 70 && !q.only && !owned(q) && (!q.for || q.for === G.gender)), q = L.length ? pick(L) : null, n = q ? 10 : 30; if (q) G.own.push(q.id); const N = G.trip.n + 1; G.tour = false; planTrip(N); JOY = 0;
  setTimeout(() => { b.querySelector('.chest').classList.add('open'); sparks(b, 18); sfx.win(); confetti(); Me.earn(n, 'صُنْدُوقُ الْمُفَاجَآتِ'); $('#chest').insertAdjacentHTML('beforeend', `<div class="prize">${q ? `<img src="${src(q.img)}" alt=""><b>${q.name}</b>` : `${Me.coin(10, 64)}<b>+${ar(n)}</b>`}</div><p class="talk">${U.tripChest}</p><div class="row">${q ? `<button class="btn" id="jPut" data-id="${q.id}">أَضَعُهَا فِي غُرْفَتِي</button>` : ''}<button class="btn soft" id="jEnd">${q ? 'فِيمَا بَعْدُ' : 'شُكْرًا!'}</button></div>`); if ($('#bNext')) $('#bNext').innerHTML = nextHTML(); speak(U.tripChest); }, 420);
}
function endChest(id) { leave($('#chest')); document.body.classList.remove('dim', 'treat'); hush(); if (id) { openHome(CAT[id].cat === 'out' ? (SPACES[H.id].out ? H.id : 'garden') : SPACES[H.id].out ? 'bedroom' : H.id); deco(true); addThing(id); } else { sfx.pop(); setTimeout(() => { if (mode === 'home' && !H.open && !Me.busy && !$('#door')) homeNews(); }, 900); } }

/* ---------- the hoopoe in the city ---------- */
const screenOf = k => () => { const p = PL(k); if (!p || mode !== 'map') return null; const i = im(bpic(k)), h = i.width ? p.w * i.height / i.width : 260; return { x: (p.x - CAM.x) * CAM.z + V.w / 2, y: (p.y - h * .8 - CAM.y) * CAM.z + V.h / 2 }; };
Guide.home = () => {
  if (!Me.st || Me.busy || FRAME || !$('#sheet').hidden || !['map', 'home', 'task'].includes(mode) || $('#jChest')?.disabled || $('#guest .gsay:not([hidden])') && innerWidth < 700 || $('#door')) return null; const s = $('#hud')?.offsetWidth || 92, r = $('#ribbon'), dim = document.body.classList.contains('dim'); if (dim && !document.body.classList.contains('treat')) return null;
  if (r && !r.hidden) { const q = r.getBoundingClientRect(); if (q.width) return { x: q.left - 6, y: q.bottom - s + 4, face: 'r' }; }
  return { x: 14, y: innerHeight - s - 14 - (mode === 'home' && !$('#tray').hidden ? H.tray : 0), face: 'r' };
};
Guide.line = t => { line(t); speak(t); }; let toldAt = -6e4;
Guide.ask = asked => {
  if (mode === 'task') return T && !T.over ? { text: U['hint_' + T.q.place] } : null; if ($('#jChest')) return $('#jChest').disabled ? null : { at: $('#jChest'), text: U.tripHome };
  if ($('#guest') && GUEST) return { at: $('#gOpen:not([disabled])') || $('[data-treat]:not([disabled])') || $('#gPut') || $('#gEnd'), text: GUEST.say };
  if ($('#night')) return $('#night').classList.contains('zz') ? { at: $('#bWake'), text: U.duaSleep } : $('#night .yes') ? null : { at: $('#night .bless'), text: U.thankAsk };
  if (me.path && !asked) return null; if (me.path && mode === 'map' && me.to) return { at: screenOf(me.to), text: PLACE_NAMES[me.to] }; const g = goal(), text = goalLine(g), b = $('#bNext'); if (!g || mode === 'home' && !b?.offsetParent) return null;
  /* a child who waits long on the map is also told, not only shown */
  if (!asked && mode === 'map' && performance.now() - toldAt > 6e4) { toldAt = performance.now(); murmur(text); }
  if (asked && mode === 'map') { const p = screenOf(g.k)(); if (p && p.x > 60 && p.x < V.w - 60 && p.y > 90 && p.y < V.h - 160) return { at: screenOf(g.k), text }; } return { at: b, text };
};
