/* The fairground: a theme for each day of the week and three ride games that use the town's own words.
   No tickets and no luck: every child can ride, and coins come from finishing a ride. */
'use strict';
const FAIR = { name: 'مَدِينَةُ الْمَلَاهِي', hello: 'أَهْلًا بِكُمْ فِي مَدِينَةِ الْمَلَاهِي! اِخْتَارُوا لُعْبَةً.', done: 'مَا أَمْتَعَ هَذِهِ الْجَوْلَةَ!' };
/* ride: key, name, the question asked (already in the town's lines), picture on its button, rounds */
const FAIR_GAMES = [
  ['wheel', 'الدُّولَابُ الدَّوَّارُ', 'firstLetter', 'fair_wheel', 4],
  ['carousel', 'دَوَّامَةُ الْخَيْلِ', 'spellIt', 'f_horse', 3],
  ['ducks', 'بِرْكَةُ الْبَطِّ', 'hearPick', 'p_ducky', 5],
];
/* Sunday first, as Date.getDay counts */
const FAIR_DAYS = [
  ['الْيَوْمُ يَوْمُ الْحَيَوَانَاتِ!', 'cow hen sheep camel bee monkey parrot eleph turtle fish cat bunny bird duck butterfly'],
  ['الْيَوْمُ يَوْمُ الطَّعَامِ الطَّيِّبِ!', 'apple orange banana grape lemon dates wheat bread milk juice honey carrot tomato cheese egg'],
  ['الْيَوْمُ يَوْمُ الْبَحْرِ!', 'shell pearl castle light fish turtle ship drop'],
  ['الْيَوْمُ يَوْمُ السَّمَاءِ!', 'sun moon crescent star cloud planet rocket plane bird kite balloon'],
  ['الْيَوْمُ يَوْمُ السَّفَرِ!', 'plane train car bus ship rocket ticket case map compass wheel helmet'],
  ['الْيَوْمُ يَوْمُ الْبَيْتِ وَالْمَسْجِدِ!', 'house mosque bed chair table sofa window clock mirror lantern gift teddy'],
  ['الْيَوْمُ يَوْمُ الْبِنَاءِ!', 'hammer saw nail plank log brick rope gloves shovel key'],
];
const HUES = ['#d3553c', '#f2ab2e', '#3a807a', '#e2728f', '#5b96c8', '#8a6db5'];
let RIDE = null;
PLACE_NAMES.fair = FAIR.name;
const today = () => FAIR_DAYS[new Date().getDay()];
const fairSay = t => `<button class="ic say in" data-bsay="${t}" aria-label="اِسْتِمَاعٌ">${svg('i-on')}</button>`;

/* the fairground is new ground: clear the trees and lamps standing on it */
{ const p = LANDS.city.place.fair; SCENERY.city.at = SCENERY.city.at.filter(([x, y]) => !(abs(x - p.x) < p.w * .6 && y > p.y - p.w * .8 && y < p.y + 40)); }

/* on the map: the wheel turns and the name is on the sign. Sizes are those of the picture, 560 wide */
function fairLive(p, t) {
  const s = p.w / 560, left = p.x - p.w / 2, top = p.y + 22 - 440 * s, hx = left + 392 * s, hy = top + 168 * s, turn = CALM ? 0 : t * .3;
  spr('fair_wheel', hx, hy, 288 * s);
  for (let i = 0; i < 8; i++) { const a = turn + i * TAU / 8; spr('fair_cab' + i % 4, hx + cos(a) * 128 * s, hy + sin(a) * 128 * s, 44 * s, { ay: .05 }); }
  label(FAIR.name, left + 292 * s, top + 392 * s, 26 * s, '#6b2f1c', null);
}

function fairHome(hello) {
  RIDE = null; const [day] = today();
  sheet(`<div class="fair"><h2>${FAIR.name}</h2><p class="day">${day} ${fairSay(day)}</p><div class="rides">${FAIR_GAMES.map(([k, n, , pic]) => `<button data-fride="${k}">${thumb(pic)}<b>${n}</b></button>`).join('')}</div></div>`);
  if (hello) speak(FAIR.hello, () => { if (!RIDE && !$('#sheet').hidden) speak(day); });
}
SHORE.fair = () => fairHome(true);

function startRide(k) {
  const [, , ask, , n] = FAIR_GAMES.find(r => r[0] === k);
  closeSheet(); hush(); mode = 'learn'; document.body.dataset.mode = 'learn'; document.body.classList.add('dim'); T = Q = A = null; me.path = null;
  $('#tl').innerHTML = way('bBack', 'i-map', 'الْمَدِينَةُ');
  const words = shuffle(today()[1].split(' ').filter(id => DICT[id] && (k !== 'carousel' || lettersOf(DICT[id][1]).length <= 5)));
  RIDE = { k, ask: U[ask], words: words.slice(0, n), all: words, i: 0, a: 0, last: 0 };
  for (const id of k === 'ducks' ? words : RIDE.words) { const d = wordOf(id); im(d.pic); if (d.col) im(d.pic + '_t'); }   /* the later rounds do not wait for their pictures */
  fairRound(); requestAnimationFrame(spin);
}

function fairRound() {
  if (RIDE.i >= RIDE.words.length) return fairWon();
  const d = wordOf(RIDE.words[RIDE.i]), k = RIDE.k, ls = lettersOf(d.w); dotsAt(RIDE.words.length, RIDE.i);
  Object.assign(RIDE, { d, miss: 0, at: 0, lock: false, wait: 0, asks: 0 });
  let body = '';
  if (k === 'wheel') {
    const L = shuffle([ls[0], ...shuffle(ABC.filter(x => x !== ls[0] && !(x === 'ا' && /[أإآ]/.test(ls[0])))).slice(0, 5)]);
    body = `<div class="stage wheel">${thumb('fair_wheel')}${L.map((l, i) => `<button class="cab" data-fr="${l}" data-a="${i / 6}" style="--hue:${HUES[i]}"><span style="display:block">${l}</span></button>`).join('')}</div>`;
  } else if (k === 'carousel') {
    const L = shuffle([...ls, ...wrongFor(ls).slice(0, Math.max(0, 5 - ls.length))]);
    body = `<b class="bigw ghost">${d.w}</b><div class="letters">${ls.map((_, i) => `<i class="${i ? '' : 'next'}"></i>`).join('')}</div><div class="stage round"><span class="post"></span>${L.map((l, i) => `<button class="horse" data-fr="${l}" data-a="${i / L.length}">${thumb('f_horse', HUES[i % 6])}<em>${l}</em></button>`).join('')}</div>`;
  } else {
    const L = shuffle([d, ...shuffle(RIDE.all.filter(id => id !== d.id)).slice(0, 2).map(wordOf)]);
    body = `<b class="bigw">${d.w}</b><div class="stage pond">${L.map((x, i) => `<button class="duck" data-fr="${x.id}" aria-label="${x.w}" data-a="${i / 3}">${picEl(x)}${thumb('p_ducky')}</button>`).join('')}</div>`;
  }
  $('#ui').innerHTML = `<section id="quiz" class="ride"><p>${fairSay(RIDE.ask)}<span>${RIDE.ask}</span></p>${k === 'wheel' ? `<div class="target">${picEl(d)}<b class="bigw">${d.w}</b></div>` : ''}${body}</section>`;
  paintThumbs($('#quiz')); fairMove(0);
  const now = RIDE, i = RIDE.i; speak(RIDE.ask, () => { if (RIDE === now && now.i === i && !now.lock) speak(d.w); });
}

/* everything that rides moves from one clock */
function fairMove(dt) {
  const stage = $('#quiz .stage'); if (!stage) return;
  const k = RIDE.k;
  /* measured once for each round, and again after the screen changes size */
  let z = RIDE.size; if (z?.stage !== stage || z.vw !== innerWidth || z.vh !== innerHeight) z = RIDE.size = { stage, wheel: stage.matches('.wheel') ? stage.querySelector(':scope>img') : null, vw: innerWidth, vh: innerHeight, w: stage.clientWidth, h: stage.clientHeight, list: [...stage.querySelectorAll('[data-a]')].map(b => [b, b.offsetWidth, b.offsetHeight]) };
  const { w, h } = z;
  RIDE.a = (RIDE.a + dt * (CALM ? .012 : k === 'ducks' ? .09 : .06) * (RIDE.lock && k === 'wheel' && !CALM ? 6 : RIDE.miss > 1 && !RIDE.lock ? .4 : 1)) % 1;
  for (const [b, bw, bh] of z.list) {
    const f = (RIDE.a + +b.dataset.a) % 1, q = f * TAU; let x, y, s = 1;
    if (k === 'wheel') { const r = Math.min(w, h) / 2 - bh / 2 - 10; x = w / 2 + cos(q) * r; y = h / 2 + sin(q) * r; }
    else if (k === 'carousel') { x = w / 2 + cos(q) * (w / 2 - bw / 2 - 6); y = h / 2 + sin(q) * (h / 2 - bh / 2 - 8) + sin(q * 4) * 7; s = .86 + .14 * (sin(q) + 1) / 2; const d = Math.round(y / 8); if (b.z !== d) b.style.zIndex = b.z = d; }
    else { x = w - 52 - f * (w - 104); y = h / 2 + sin(q * 3) * 12; const near = Math.min(1, f * 8, (1 - f) * 8), o = near < 1 ? near.toFixed(2) : ''; s = Math.max(.55, near); if (b.o !== o) b.style.opacity = b.o = o;   /* a duck fades out at one end and in at the other */ if (w - 104 < 330) { y = h * (.22 + .28 * Math.round(+b.dataset.a * 3)) + sin(q * 3) * 6; s *= .8; }   /* a narrow pond: each duck has its own lane */ }
    b.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s}) rotate(${k === 'ducks' && !CALM ? sin(q * 9) * 4 : 0}deg)`;
  }
  if (z.wheel) z.wheel.style.transform = `rotate(${RIDE.a}turn)`;
}
/* nobody has touched anything for a while: the question again, then the right one glows */
function fairWait(dt) {
  if (RIDE.lock || Me.busy || talking()) { RIDE.wait = 0; return; } if (RIDE.asks > 2 || (RIDE.wait += dt) < 12) return; RIDE.wait = 0; const d = RIDE.d, r0 = RIDE; if (RIDE.asks++) { RIDE.miss = Math.max(2, RIDE.miss); fairHint(); } speak(RIDE.ask, () => RIDE === r0 && r0.d === d && !r0.lock && speak(d.w));
}
const fairWant = () => { const d = RIDE.d, ls = lettersOf(d.w); return RIDE.k === 'ducks' ? d.id : RIDE.k === 'wheel' ? ls[0] : ls[RIDE.at]; }, fairHint = () => document.querySelector(`#quiz [data-fr="${fairWant()}"]:not(:disabled)`)?.classList.add('hint');
addEventListener('pointerdown', () => { if (RIDE) RIDE.wait = RIDE.asks = 0; }, true);
function spin(now) {
  if (!RIDE || mode !== 'learn') { RIDE = null; return; }
  const gap = RIDE.last ? (now - RIDE.last) / 1000 : 0; fairMove(Math.min(.05, gap)); fairWait(Math.min(.5, gap)); RIDE.last = now; requestAnimationFrame(spin);
}

function fairTap(b) {
  if (!RIDE || RIDE.lock || b.disabled) return;
  const d = RIDE.d, ls = lettersOf(d.w), want = fairWant(); if (RIDE.k === 'ducks') sfx.splash();
  if (b.dataset.fr !== want) {
    b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx.no(); const r0 = RIDE; speak(G2('gentleRetry'), () => RIDE === r0 && !r0.lock && speak(r0.d.w));
    if (++RIDE.miss > 1) fairHint();
    return;
  }
  document.querySelectorAll('#quiz .hint').forEach(x => x.classList.remove('hint'));
  b.classList.add('yes');
  if (RIDE.k === 'carousel') {
    const boxes = document.querySelectorAll('#quiz .letters i'); b.disabled = true; boxes[RIDE.at].textContent = ls[RIDE.at]; boxes[RIDE.at].className = 'ok'; sfx.tick(RIDE.at + 1); RIDE.at++; RIDE.miss = 0;
    if (RIDE.at < ls.length) { boxes[RIDE.at].classList.add('next'); const nm = LNAME[ls[RIDE.at - 1]]; if (nm && recorded(nm)) speak(nm); return; }
  }
  RIDE.lock = true; sfx.win(); $('#quiz .ghost')?.classList.remove('ghost');
  const dot = document.querySelectorAll('#ticket li')[RIDE.i]; flyStar(b, dot); setTimeout(() => dot?.classList.add('ok'), 750);
  if (!LF().words.includes(d.id)) { LF().words.push(d.id); badgeCheck(); save(); }
  const now = RIDE; let gone = false; const on = () => { if (gone || RIDE !== now) return; gone = true; now.i++; fairRound(); };
  speak(d.w, () => setTimeout(on, 600)); setTimeout(on, 5000);
}

/* full pay for the first three games of a day, shared with the other games, then one coin */
function fairWon() {
  const k = RIDE.k, l = LF(), day = dayKey(); if (l.gday !== day) { l.gday = day; l.gn = 0; } l.gn++; const pay = l.gn > 3 ? 1 : 6;
  const got = RIDE.words.map(wordOf); RIDE = null; Me.earn(pay, FAIR.name); save(); toMapMode(); confetti(); sfx.win();
  const ride = FAIR_GAMES.find(r => r[0] === k);
  sheet(`<div class="fair"><h2>${FAIR.done}</h2><p class="day"><i class="pay">${svg('i-coin')}<b>${AR_(pay)}</b></i> ${fairSay(FAIR.done)}</p><div class="got">${got.map(d => `<button data-bsay="${d.w}" aria-label="${d.w}">${picEl(d)}</button>`).join('')}</div><div class="rides two"><button data-fride="${k}">${thumb(ride[3])}<b>${ride[1]}</b></button><button data-fair="1">${thumb(k === 'wheel' ? 'f_horse' : 'fair_wheel')}<b>${FAIR.name}</b></button></div></div>`);
  paintThumbs($('#sheet')); speak(FAIR.done);
}

document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-fr]'); if (b) fairTap(b); else if (e.target.matches('#quiz.ride .stage.pond')) { /* a ripple where the water is touched */ sfx.splash(); const s = document.createElement('s'); s.style.left = e.offsetX + 'px'; s.style.top = e.offsetY + 'px'; e.target.append(s); setTimeout(() => s.remove(), 600); } else if(RIDE && !RIDE.lock && e.target.closest('#quiz.ride .bigw, #quiz.ride .target .pic')) speak(RIDE.d.w);   /* tap the word to hear it again */ });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.fr && e.detail === 0) fairTap(b);            // the keyboard
  else if (d.fride) { sfx.pop(); startRide(d.fride); }
  else if (d.fair) { sfx.pop(); fairHome(false); }
});
