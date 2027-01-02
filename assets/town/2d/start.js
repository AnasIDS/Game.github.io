/* The start game: the road to the city is dark, and every answer lights a lantern. It finds the child's age and Arabic level in two or three minutes.
   Nobody can lose: when an answer is not known the hoopoe shows it, and the lantern is lit all the same. */
'use strict';
const START = { intro: 'هَيَّا نُضِئِ الْفَوَانِيسَ حَتَّى نَصِلَ إِلَى الْمَدِينَةِ!', age: ['كَمْ سَنَةً عُمْرُكَ؟', 'كَمْ سَنَةً عُمْرُكِ؟'], letter: 'أَيْنَ هَذَا الْحَرْفُ؟', riddle: 'نَقْرَأُ اللُّغْزَ، ثُمَّ نَخْتَارُ الصُّورَةَ.', help: 'لَا بَأْسَ! الْجَوَابُ هُنَا.', end: 'صَارَ الطَّرِيقُ مُضِيئًا! وَصَلْنَا إِلَى الْمَدِينَةِ!' };
const RIDDLES = [['eleph', 'حَيَوَانٌ كَبِيرٌ، لَهُ خُرْطُومٌ طَوِيلٌ.', 'camel cow turtle'], ['bee', 'حَشَرَةٌ صَغِيرَةٌ، تَصْنَعُ الْعَسَلَ.', 'butterfly bird hen'], ['key', 'نَفْتَحُ بِهِ الْبَابَ الْمُغْلَقَ.', 'ring coin needle'], ['camel', 'حَيَوَانٌ صَبُورٌ، يَعِيشُ فِي الصَّحْرَاءِ.', 'cow sheep fish'], ['book', 'فِيهِ صَفَحَاتٌ كَثِيرَةٌ وَقِصَصٌ جَمِيلَةٌ.', 'bag key cup'], ['duck', 'طَائِرٌ يَسْبَحُ فِي الْبُحَيْرَةِ.', 'hen camel cat']];
document.head.insertAdjacentHTML('beforeend', `<style>
#road0{position:fixed;inset:0;z-index:7000;display:grid;grid-template-rows:minmax(150px,34%) 1fr;overflow:hidden;color:var(--ink);background:#1d2a52;--lit:0}
#road0::before{content:"";position:absolute;inset:0;background:linear-gradient(#8fd0ee,#ffe3b0 62%,#f6c98a);opacity:var(--lit);transition:opacity 1.2s}
#road0::after{content:"";position:absolute;inset:max(150px,34%) 0 0;background:linear-gradient(#5f8f4e,#7fae62 70%);filter:brightness(calc(.55 + var(--lit)*.45));transition:filter 1.2s}
#road0 .way0{position:relative;overflow:hidden;z-index:1}
#road0 .way0::after{content:"";position:absolute;inset:auto -5% 0;height:34%;background:#5f8f4e;border-top:5px solid var(--line);border-radius:50% 50% 0 0/18px;filter:brightness(calc(.55 + var(--lit)*.45));transition:filter 1.2s}
#road0 .city0{position:absolute;left:2%;bottom:20%;height:66%;z-index:1;filter:brightness(calc(.5 + var(--lit)*.5));transition:filter 1.2s}
#road0 .lamp0{position:absolute;bottom:17%;width:clamp(26px,5.4vw,52px);z-index:2;translate:50% 0;filter:brightness(.45) saturate(.5);transition:filter .5s}
#road0 .lamp0 img{display:block;width:100%}#road0 .lamp0.on{filter:none}#road0 .lamp0.on::before{content:"";position:absolute;inset:-70%;border-radius:50%;background:radial-gradient(rgba(255,214,110,.75),rgba(255,200,80,0) 68%)}#road0 .lamp0.on img{position:relative}
#road0 .kid0{position:absolute;bottom:5%;height:72%;z-index:3;translate:50% 0;transition:right 1.1s cubic-bezier(.4,0,.3,1)}#road0 .kid0 svg{height:100%;width:auto;display:block}
#road0.go .kid0 svg{animation:hop0 .36s 3}@keyframes hop0{50%{transform:translateY(-7px) rotate(1.5deg)}}
#road0 .card0{position:relative;z-index:4;align-self:center;justify-self:center;width:min(820px,calc(100vw - 24px));max-height:calc(100% - 16px);overflow:auto;background:var(--paper);border:4px solid var(--line);border-radius:34px;padding:12px 18px 20px;box-shadow:0 8px 0 rgba(74,43,26,.45);text-align:center}
#road0 .ask0{display:flex;align-items:center;justify-content:center;gap:12px;margin:0;font-size:clamp(18px,2.6vw,24px);line-height:1.7}
#road0 .hoop0{width:72px;height:72px;flex:none;border:0;background:none;padding:0;cursor:pointer}#road0 .hoop0 img{width:100%;height:100%;object-fit:contain;transform:scaleX(-1)}
#road0 .show0{display:block;margin:0 auto;font:700 clamp(30px,6vw,54px)/1.7 Marhey,'Baloo Bhaijaan 2',sans-serif}#road0 .show0.long{font-size:clamp(22px,3.8vw,34px)}
#road0 .big0{display:block;height:min(19vh,170px);margin:0 auto}#road0 .big0 :is(img,canvas){height:100%;width:auto;max-width:60vw;object-fit:contain}
#road0 .opts0{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:clamp(8px,2vw,18px);margin-top:10px}
#road0 .opts0 button{min-height:76px;border:4px solid var(--line);border-radius:26px;background:#fffdf6;box-shadow:0 6px 0 var(--line);padding:8px;color:inherit;font:700 clamp(20px,4.2vw,36px)/1.7 Marhey,'Baloo Bhaijaan 2',sans-serif;animation:optin .42s backwards}
#road0 .opts0 button:nth-child(2){animation-delay:.07s}#road0 .opts0 button:nth-child(3){animation-delay:.14s}#road0 .opts0 button:nth-child(n+4){animation-delay:.21s}
#road0 .opts0 button:active{transform:translateY(4px);box-shadow:0 2px 0 var(--line)}#road0 .opts0 :is(img,canvas){display:block;height:min(17vh,140px);width:100%;object-fit:contain}
#road0 .opts0.abc button{font-size:clamp(40px,8vw,62px);line-height:1.5;padding:0 0 12px;background:linear-gradient(#ffe2a4,#eeb260);border-color:#a5662c;box-shadow:0 6px 0 #a5662c}
#road0 .opts0 .yes{background:#d8f2e4!important;border-color:var(--teal)!important;box-shadow:0 6px 0 var(--teal)!important;animation:none}#road0 .opts0 .soft{opacity:.45}#road0 .opts0 .hint{animation:breathe .8s infinite!important;border-color:var(--main)}
#road0 .ages{--n:4}#road0 .ages button{font-size:clamp(30px,6vw,48px);line-height:1.4;min-height:84px}#road0 .ages button[aria-pressed=true]{background:#ffe2a4}
#road0 .who0{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;font-size:16px}#road0 .who0 input{font:inherit;font-size:18px;color:inherit;width:min(220px,50vw);padding:8px 12px;border:3px solid var(--line);border-radius:16px;background:#fffdf6}#road0 .who0 button{font:inherit;color:inherit;border:0;background:none;text-decoration:underline;padding:12px;cursor:pointer}
#road0 .chest0{border:0;background:none;padding:0;cursor:pointer;display:block;margin:0 auto}#road0 .chest0 img{height:min(30vh,230px);display:block}#road0 .chest0:not(.open){animation:breathe .9s infinite}
@media(max-width:600px){#road0 .opts0.n4{--n:2!important}#road0 .opts0.n4 :is(img,canvas){height:11vh}}
@media(max-height:520px){#road0{grid-template-rows:24% 1fr}#road0::after{top:24%}#road0 .card0{padding:4px 14px 10px}#road0 .hoop0{width:50px;height:50px}#road0 .big0{height:17vh}#road0 .opts0{margin-top:4px}#road0 .opts0 button{min-height:58px}#road0 .opts0 :is(img,canvas){height:22vh}#road0 .show0{line-height:1.4}#road0 .ages{--n:8}#road0 .ages button{min-height:62px}#road0 .who0{margin-top:6px}}
html.calm #road0 *{animation:none!important;transition:none!important}@media(prefers-reduced-motion:reduce){#road0 *{animation:none!important;transition:none!important}}
</style>`);
const Start = (() => {
  const LAMPS = 8; let el = null, R = null, waitT = 0;
  const q$ = s => el?.querySelector(s), 
    /* when another voice cuts this one off its end never comes: the game goes on by itself */
    say = (t, f) => { if (!f) return speak(t); let went = 0; const go = () => { if (!went) { went = 1; f(); } }; speak(t, go); setTimeout(go, 3500 + t.length * 110); }, at = i => 17 + i * (68 / (LAMPS - 1)), alive = r => el && R === r;
  const fits = (id, L) => !L.some(x => DICT[x][1] === DICT[id][1]);
  /* words a small child meets at home, without two that share a picture */
  const EASY = 'cow hen sheep cat bunny bird duck fish apple banana orange carrot egg bread book key cup shirt sun tree flower bed chair rose'.split(' ').filter(k => DICT[k]);
  const KINDS = [
    () => { const id = one(EASY), o = others(id, EASY); return { say: U.hearPick, then: DICT[id][1], show: '', ok: id, opts: o, pic: 1, told: DICT[id][1] }; },
    hard => { const l = one(hard ? [...'بتثجحخسشصضعغفق'] : [...'بجدرسكلمنو']), T = TWINS.filter(t => t.includes(l)).join('').replace(l, ''), pool = shuffle(ABC.filter(x => x !== l && !T.includes(x))), o = [l, ...(hard ? shuffle([...T].filter(x => ABC.includes(x))).slice(0, 2) : []), ...pool].slice(0, R.n); return { say: START.letter, then: LNAME[l], ok: l, opts: shuffle(o), abc: 1, told: LNAME[l] }; },
    hard => { const L = EASY.filter(k => { const n = lettersOf(DICT[k][1]).length; return hard ? n > 3 : n === 3; }), id = one(L); return { say: U.readPick, pick: id, ok: id, opts: others(id, L), word: 1, told: DICT[id][1] }; },
    () => { const r = one(RIDDLES.map((_, i) => i)), [id, t, wrong] = RIDDLES[r]; return { say: START.riddle, show: t, ok: id, opts: shuffle([id, ...wrong.split(' ').slice(0, R.n - 1)]), pic: 1, told: t }; }];
  const one = L => { const f = L.filter(x => !R.used.has(x)), x = shuffle(f.length ? f : L)[0]; R.used.add(x); return x; };
  const others = (id, L) => { const o = [id]; for (const x of shuffle(L)) if (o.length < R.n && fits(x, o)) o.push(x); return shuffle(o); };

  function open(done, again) {
    el?.remove(); hush(); Guide.show(false); el = document.createElement('section'); el.id = 'road0'; el.setAttribute('aria-label', 'لُعْبَةُ الْبِدَايَةِ'); R = { done, again, lit: 0, used: new Set(), n: 3, res: {}, hist: [] };
    el.innerHTML = `<div class="way0"><img class="city0" src="${src('b_mosque')}" alt="">${Array.from({ length: LAMPS }, (_, i) => `<i class="lamp0" style="right:${at(i)}%"><img src="${src('s/ms_2_1')}" alt=""></i>`).join('')}<div class="kid0" style="right:9%">${Me.svg({ lite: 1 })}</div></div><div class="card0"></div>`; document.body.append(el); el.onclick = tap; ages();
  }
  const ask = (t, h) => `<p class="ask0"><button class="hoop0" data-h="1" aria-label="${h}"><img src="${Guide.face}" alt=""></button><span>${t}</span></p>`;
  function ages() {
    const t = START.age[G.gender === 'boy' ? 0 : 1], r = R; r.at = 'age'; q$('.card0').innerHTML = `${ask(t, 'اِسْتِمَاعٌ')}<div class="opts0 ages">${Level.AGES.map(a => `<button data-age="${a}" aria-pressed="${Level.age === a}">${ar(a)}${a === 10 ? '+' : ''}</button>`).join('')}</div><div class="who0"><label>اِسْمُ الطِّفْلِ، يَكْتُبُهُ أَحَدُ الْكِبَارِ: <input id="stName" type="text" maxlength="20" autocomplete="off" value="${Me.name}"></label><button data-skip="1">تَخَطَّ اللُّعْبَةَ</button></div>`; say(t); idle();
  }
  function tap(e) {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b || !R) return; const r = R; audio?.();
    if (b.dataset.skip) { sfx.pop(); Level.set({ asked: 1 }); return leave(); }
    if (b.dataset.age) { if (r.at !== 'age') return; sfx.pop(); named(); const a = +b.dataset.age; r.at = ''; Level.set({ age: a }); r.s = a < 5 ? 0 : a < 7 ? 1 : 2; r.n = a < 5 ? 3 : 4; if (a < 4) r.n = 2; q$('.who0').remove(); b.classList.add('yes'); return say(START.intro, () => alive(r) && next()); }
    if (b.dataset.h) { if (r.at === 'age') return say(START.age[G.gender === 'boy' ? 0 : 1]); if (r.at === 'ask') { if (r.heard++) return answer(null); return hearIt(); } return; }
    if (b.dataset.o != null && r.at === 'ask') return answer(b); if (b.classList.contains('chest0')) return openChest(b);
  }
  const named = () => { const i = q$('#stName'); if (i) Me.setName(i.value); };
  const hearIt = () => { const r = R, x = r.q; say(x.say, () => { if (alive(r) && r.q === x && r.at === 'ask' && x.then) say(x.then); }); idle(); };
  /* a quiet child hears the question again, then is shown the answer */
  function idle(n = 0) { clearTimeout(waitT); const r = R, x = r.q; waitT = setTimeout(() => { if (!alive(r) || r.q !== x || document.hidden) return alive(r) && idle(n); if (r.at === 'age') { if (n < 2) { say(START.age[G.gender === 'boy' ? 0 : 1]); idle(n + 1); } return; } if (r.at !== 'ask') return; if (n < 2) { say(x.say, () => alive(r) && r.q === x && r.at === 'ask' && x.then && say(x.then)); idle(n + 1); } else answer(null); }, 16000); }
  function next() {
    const r = R, h = r.hist.filter(x => x.s === r.s), x = KINDS[r.s](h.length > 0); r.q = x; r.at = 'ask'; r.heard = 0; x.s = r.s;
    const face = o => x.pic ? thumb(DICT[o][0], DICT[o][2]) : x.word ? DICT[o][1] : o;
    q$('.card0').innerHTML = `${ask(x.say, 'اِسْتِمَاعٌ وَمُسَاعَدَةٌ')}${x.pick ? `<span class="big0">${thumb(DICT[x.pick][0], DICT[x.pick][2])}</span>` : ''}${x.show ? `<b class="show0 long">${x.show}</b>` : ''}<div class="opts0 n${x.opts.length}${x.abc ? ' abc' : ''}" style="--n:${x.opts.length}">${x.opts.map(o => `<button data-o="${o}"${x.pic ? ' aria-label="صُورَةٌ"' : ''}>${face(o)}</button>`).join('')}</div>`; paintThumbs(q$('.card0')); q$('.card0').scrollTop = 0; hearIt();
  }
  function answer(b) {
    const r = R, x = r.q, ok = !!b && b.dataset.o === x.ok; clearTimeout(waitT); r.at = ''; r.hist.push({ s: x.s, ok });
    const right = [...el.querySelectorAll('[data-o]')].find(q => q.dataset.o === x.ok); el.querySelectorAll('[data-o]').forEach(q => { q.disabled = true; if (q !== right) q.classList.add('soft'); }); right.classList.add('yes'); if (ok) sfx.win(); else { sfx.pop(); right.classList.remove('yes'); right.classList.add('hint'); }
    const on = () => { if (!alive(r)) return; light(); setTimeout(() => alive(r) && judge(), CALM ? 300 : 1100); }; ok ? say(x.told, on) : say(START.help, () => alive(r) && say(x.told, on));
  }
  function light() { const r = R, L = el.querySelectorAll('.lamp0'); if (r.lit >= LAMPS) return; L[r.lit].classList.add('on'); r.lit++; sfx.tick(r.lit); el.style.setProperty('--lit', (r.lit / LAMPS).toFixed(2)); q$('.kid0').style.right = at(r.lit - 1) + 3 + '%'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
  /* two right answers of a kind: on to a harder kind. Two that were not known: an easier one */
  function judge() {
    const r = R, h = r.hist.filter(x => x.s === r.s), yes = h.filter(x => x.ok).length, no = h.length - yes;
    if (yes < 2 && no < 2) return r.hist.length < LAMPS ? next() : end(); const up = yes >= 2; r.res[r.s] = up; const to = r.s + (up ? 1 : -1); if (to < 0 || to > 3 || r.res[to] != null || r.hist.length >= LAMPS) return end(); r.s = to; next();
  }
  function result(r) { const ok = [3, 2, 1].find(s => r.res[s]); if (ok) return ok; return 0; }
  function end() {
    const r = R, lv = result(r), s = SK(); r.at = 'end'; for (const [k, v] of Object.entries(Level.SEED[lv])) s[k] = v; if (r.res[0] === false) s.hear = .1; Level.set({ lv, asked: 1 }); save();
    (function rest() { if (!alive(r)) return; if (r.lit < LAMPS) { light(); return setTimeout(rest, CALM ? 60 : 260); } q$('.card0').innerHTML = `${ask(START.end, 'اِسْتِمَاعٌ')}<button class="chest0" aria-label="صُنْدُوقُ الْمُفَاجَآتِ"><img src="assets/drawings/art/chest_shut.webp" alt=""></button>`; sfx.win(); confetti(); say(START.end); })();
  }
  function openChest(b) { const r = R; if (b.classList.contains('open')) return; b.classList.add('open'); b.firstChild.src = 'assets/drawings/art/chest_open.webp'; sfx.win(); confetti(); if (!r.again) Me.earn(15, 'لُعْبَةُ الْبِدَايَةِ'); setTimeout(() => alive(r) && leave(), 1900); }
  function leave() { const f = R.done, r0 = R; named(); clearTimeout(waitT); hush(); R = null; const e = el; el = null; Guide.show(true); const again = r0?.again; if (CALM) e.remove(); else { e.style.pointerEvents = 'none'; e.animate([{ opacity: 1 }, { opacity: 0 }], 350).onfinish = () => e.remove(); } again ? f && f() : Guide.choose(() => f && f()); }
  return { open, get on() { return !!el; }, get r() { return R; } };
})();

/* ---------- a new level is offered when the child is back in the city, never in the middle of a game ---------- */
const LEVELUP = { ask: ['أَحْسَنْتَ! صِرْتَ جَاهِزًا لِمُسْتَوًى جَدِيدٍ. هَلْ نَصْعَدُ؟', 'أَحْسَنْتِ! صِرْتِ جَاهِزَةً لِمُسْتَوًى جَدِيدٍ. هَلْ نَصْعَدُ؟'], yes: 'صَعِدْنَا! هَيَّا نَتَعَلَّمْ أَشْيَاءَ جَدِيدَةً!' };
function offerLevel() {
  if (!Level.ready || mode !== 'map' || Start.on || FRAME || !$('#sheet').hidden) return; const t = LEVELUP.ask[G.gender === 'boy' ? 0 : 1];
  sheet(`<div class="gw">${Me.svg({ wave: 1, crop: 'bust', lite: 1 })}<h2>${t}</h2><div class="row"><button class="btn" id="lvYes">${svg('i-star')} نَعَمْ!</button><button class="btn soft" id="lvNo">لَيْسَ الْآنَ</button></div></div>`, 'card'); sfx.win(); speak(t);
}
CLICK_LATE.lvYes = () => { Level.up(); const s = SK(); for (const [k, v] of Object.entries(Level.SEED[Level.lv])) s[k] = Math.max(s[k] ?? 0, v); save(); closeSheet(); confetti(); sfx.win(); speak(LEVELUP.yes); Me.earn(20, 'مُسْتَوًى جَدِيدٌ'); };
CLICK_LATE.lvNo = () => { sfx.pop(); Level.later(); closeSheet(); };
