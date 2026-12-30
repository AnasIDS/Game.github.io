/* Days at home: feeding the pets, putting the toys away, thanking and sleeping; a pause after playing long; and the
   page for grown-ups with progress, settings and moving the game to another device. */
'use strict';
const PETFOOD = { kitten: 'p_fish', bunny: 'ing_carrot', bird: 'p_seeds', duck: 'p_wheat', butterfly: 's/lp_4_1', fish: 'p_seeds', aqua: 'p_seeds' }, BEDS = ['bed', 'bunk', 'carbed', 'canopy'];
const hungry = q => !H.open && PETFOOD[q.k] && LF().fed[q.k] !== dayKey();
/* a tap that means something special in the living room of the day; true = nothing else should happen */
function wakeLife(q) {
  if (H.open) return false; if (moreWake(q)) return true;
  /* the sleeping child gets up by day; at night it is time for good night */
  if (q.k === 'me' && q.pose === 'sleep') { if (G.sky === 'night') bedtime(); else { const bed = byU(q.at); delete q.pose; q.on = null; if (bed) { q.x = clamp(bed.x - 170, -HS + 60, HS - 60); q.y = min(750, bed.y + 40); } meGreet(q, true); save(); } return true; }
  if (hungry(q)) { const g = geo(q), l = LF(); l.fed[q.k] = dayKey(); H.act[q.u] = H.t; sfx.serve(); for (let i = 0; i < 8; i++) add({ k: 'heart', x: g.x + rnd(-40, 40), y: g.y - g.h * .6, vy: rnd(-140, -70), life: rnd(1, 1.7), s: rnd(12, 20), col: '#e2566a' }); Me.earn(1, 'أَطْعَمْنَا حَيَوَانًا'); deed(); line(U.petFed); speak(U.petFed); meCheer('cheer', g.x); return true; }
  if (BEDS.includes(q.k) && G.sky === 'night') { bedtime(); return true; } return false;
}
/* toys on the play-room floor, once a day */
const TOYS = [['s/yh_4_3', 70], ['p_teddy', 92], ['s/zl_1_2', 66], ['f_blocks', 78]];
function untidy() { H.mess = null; if (H.id !== 'play' || LF().tidyDay === dayKey()) return; const w = min(half() * .78, 420); H.mess = { bx: H.x, T: TOYS.map(([n, h], i) => ({ n, h, x: H.x + [-.92, -.5, .34, .86][i] * w, y: [585, 650, 560, 606][i], r: [.2, -.4, .3, -.1][i], f: 0 })) }; im('p_basket'); H.mess.T.forEach(q => im(q.n)); if (!H.open) murmur(U.tidyAsk); }
function homeTap(p) {
  if (giftTap(p)) return true;
  /* the bubble above a hungry pet or a thirsty plant is as good as the pet or the plant */
  if (!H.open) for (const it of room().items) { const g = PETFOOD[it.k] && hungry(it) ? geo(it) : thirsty(it) ? geo(it) : null; if (!g) continue; const bx = g.x + (PETFOOD[it.k] ? 26 : 0), by = g.y - g.h * g.base - (PETFOOD[it.k] ? 45 : 36); if (hypot(bx - p.x, by - p.y) < max(45, 26 / hs())) { wakeLife(it); return true; } }
  if (H.open || !H.mess) return false; const q = H.mess.T.find(q => !q.f && hypot(q.x - p.x, q.y - q.h * .4 - p.y) < max(62, 26 / hs())); if (!q) return false; q.f = .001; sfx.pop(); play('whoosh', { v: .4 });
  if (H.mess.T.every(q => q.f)) { const l = LF(); l.tidyDay = dayKey(); l.tidy++; MUR = []; Me.earn(5, 'غُرْفَةٌ مُرَتَّبَةٌ'); deed(); setTimeout(() => { if (mode !== 'home') return; sfx.win(); burst(H.x, 560, 24, { s: 15 }); line(U.tidyDone); speak(U.tidyDone); meCheer('proud'); H.mess = null; }, 800); save(); } else sfx.tick(H.mess.T.filter(q => q.f).length);
  return true;
}
function homeLife(dt) {
  homeMore(); if (H.open) return; for (const q of room().items) if (PETFOOD[q.k] && q !== H.held && hungry(q)) { const g = geo(q), y = g.y - g.h * g.base - 2 - abs(sin(H.t * 2.4 + g.x)) * 7; spr('p_bubble', g.x + 26, y, 84, { ay: 1 }); spr(PETFOOD[q.k], g.x + 26, y - 43, 0, { h: 40 }); }
  if (H.mess) { const m = H.mess, by = 704; shadow(m.bx, by, 84, 15); spr('p_basket', m.bx, by, 150, { ay: 1 }); for (const q of m.T) { if (q.f) q.f = min(1, q.f + dt * 1.8); if (q.f >= 1) continue; const f = ease(q.f), x = lerp(q.x, m.bx, f), y = lerp(q.y, by - 70, f) - sin(f * PI) * 170; if (!q.f) shadow(x, y, q.h * .45, 8); spr(q.n, x, y, 0, { h: q.h * (1 - f * .45), ay: q.f ? .5 : 1, rot: q.r + f * 5 }); } }
}

/* ---------- good night: a thank you, the words before sleep, and the words of the morning ---------- */
const BLESS = [['b_home', 'بَيْتِي'], ['p_loaf', 'طَعَامِي'], ['p_drop', 'الْمَاءُ'], ['p_sun', 'الشَّمْسُ'], ['s/ok_1_1', 'أَصْدِقَائِي'], ['s/zl_1_2', 'كُتُبِي']];
function bedtime() {
  if ($('#night') || mode !== 'home') return; hush(); MUR = []; const e = document.createElement('section'); e.id = 'night'; e.innerHTML = `<div class="card2"><h2>${U.thankAsk}</h2><div class="bless">${BLESS.map(([i, t], n) => `<button data-bless="${n}">${thumb(i, i === 'b_home' ? G.roof : null)}<b>${t}</b></button>`).join('')}</div></div>`; $('#ui').append(e); document.body.classList.add('dim', 'treat'); paintThumbs(e); line(''); speak(U.thankAsk);
}
function sleepNow(n) {
  const l = LF(), e = $('#night'); if (!e || e.classList.contains('zz')) return; l.grat.unshift({ d: dayKey(), n }); l.grat.length = min(l.grat.length, 30); save(); sfx.ding(); const bed = room().items.find(q => BEDS.includes(q.k)) || { k: G.gender === 'boy' ? 'carbed' : 'canopy', c: '#5b9fd0' };
  speakThen(U.thankSay, () => { if (!e.isConnected || e.classList.contains('zz')) return; e.classList.add('zz'); e.innerHTML = `<i class="moon"></i>${Array.from({ length: 22 }, (_, i) => `<s style="left:${(i * 61.8 + 7) % 100 | 0}%;top:${(i * i * 7.3 + i * 11) % 60 | 0}%;--i:${i % 5}"></s>`).join('')}<div class="bed">${thumb(CAT[bed.k].img, bed.c || '#5b9fd0')}<u>ز</u><u>ز</u><u>ز</u></div><p class="talk">${U.duaSleep}</p><button class="btn" id="bWake">${svg('i-sun')} صَبَاحُ الْخَيْرِ</button>`; paintThumbs(e); speak(U.duaSleep); });
}
CLICK_LATE.bSleep = bedtime; CLICK_LATE.bWake = () => { const l = LF(); $('#night')?.remove(); document.body.classList.remove('dim', 'treat'); G.sky = 'day'; skyIcon(); for (const r of Object.values(G.rooms)) for (const q of r.items || []) if (q.k === 'me' && q.pose === 'sleep') { const bed = r.items.find(o => o.u === q.at); delete q.pose; q.on = null; if (bed) { q.x = bed.x - 170; q.y = min(750, bed.y + 40); } q.clip = { n: 'excited', at: H.t }; meWarm('excited', 'wave'); } if (l.sleepDay !== dayKey()) { l.sleepDay = dayKey(); Me.earn(5, 'نِمْنَا مُبَكِّرِينَ'); } save(); sfx.win(); line(U.duaWake); speakThen(U.duaWake, () => { const m = room().items.find(o => o.k === 'me'); if (mode === 'home' && m) meGreet(m); }); };
document.addEventListener('click', e => { const b = e.target.closest('[data-bless]'); if (b && !b.disabled) { document.querySelectorAll('[data-bless]').forEach(x => { x.disabled = true; }); b.classList.add('yes'); sleepNow(+b.dataset.bless); } });
/* the two round buttons beside the dock at home */
const sideHTML = () => `<div id="side">${ic('bSleep', 'i-moon', 'نَنَامُ')}<button class="ic" id="bBook" aria-label="كِتَابِي">${svg('i-book')}<u></u></button></div>`;
function sideUI() { const s = $('#bSleep'); if (s) s.hidden = G.sky !== 'night'; const u = $('#bBook u'); if (u) u.hidden = !bookNews(); }

/* ---------- a pause after playing long ---------- */
let PLAY = 0; setInterval(() => { if (document.hidden || !Me.st || mode === 'start') return; const l = LF(), k = dayKey(); l.time[k] = (l.time[k] || 0) + 1; PLAY++; if (PLAY % 30 === 0) { const K = Object.keys(l.time); while (K.length > 14) delete l.time[K.shift()]; save(); } if (Me.pref.rest && PLAY >= Me.pref.rest * 60 && quietNow() && !me.path && !H.held && !(mode === 'home' && H.open)) showRest(); }, 1000);
function showRest() { PLAY = 0; if ($('#rest')) return; const e = document.createElement('section'); e.id = 'rest'; e.innerHTML = `<div class="card2">${Guide.svg.replace(/\bh([BCW])\b/g, 'r$1')}<h2>نَسْتَرِيحُ قَلِيلًا؟</h2><p class="talk">${U.restNow}</p><div class="row"><button class="btn" id="bRestBye">أَرَاكُمْ لَاحِقًا</button><button class="btn soft" id="bRestGo">نُكْمِلُ قَلِيلًا</button></div></div>`; document.body.append(e); speak(U.restNow); }
CLICK_LATE.bRestGo = () => { $('#rest')?.remove(); hush(); PLAY = 0; }; CLICK_LATE.bRestBye = () => { $('#rest')?.remove(); hush(); save(); Me.exit(); };

/* ---------- for grown-ups ---------- */
let GATE = null; const digits = t => t.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
CLICK_LATE.bAdult = () => { sfx.pop(); hush(); const a = 6 + floor(random() * 4), b = 12 + floor(random() * 7); GATE = a * b; sheet(`<h2>لِلْكِبَارِ</h2><p class="talk">لِلدُّخُولِ، مَا نَاتِجُ ${ar(a)} × ${ar(b)}؟</p><div class="row"><input id="gateIn" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="النَّاتِجُ"><button class="btn" id="gateGo">دُخُولٌ</button></div>`, 'adult gate'); $('#gateIn').focus(); };
CLICK_LATE.gateGo = () => { if (GATE && +digits($('#gateIn').value) === GATE) { GATE = null; adults(); } else { sfx.no(); $('#gateIn').value = ''; $('#gateIn').focus(); } };
const SKN = { hear: 'سَمَاعُ الْكَلِمَةِ', read: 'قِرَاءَةُ الْكَلِمَةِ', first: 'الْحَرْفُ الْأَوَّلُ', missing: 'الْحَرْفُ النَّاقِصُ', spell: 'التَّهْجِئَةُ', list: 'قِرَاءَةُ الْقَائِمَةِ', order: 'تَرْتِيبُ الْجُمْلَةِ' };
function adults() {
  const l = LF(), s = SK(), P = Me.pref, days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return [d, Math.round((l.time[dayKey(d)] || 0) / 60)]; }), top = max(10, ...days.map(d => d[1])), hard = Object.keys(s.again).filter(k => DICT[k] && !s.again[k].fresh), sl = (k, t) => `<label>${t}<input type="range" min="0" max="1" step=".1" value="${P[k]}" data-pr="${k}"></label>`, tg = (k, t, n) => `<label class="tg2">${t}<input type="checkbox" data-pr="${k}" ${P[k] ? 'checked' : ''}><small>${n}</small></label>`;
  sheet(`<h2>لِلْكِبَارِ</h2><div class="ad"><section><h3>دَقَائِقُ اللَّعِبِ هَذَا الْأُسْبُوعَ</h3><div class="days">${days.map(([d, n]) => `<div><b>${ar(n)}</b><i style="height:${Math.round(n / top * 70) + 2}px"></i><small>${['أَحَد', 'اِثْنَيْن', 'ثُلَاثَاء', 'أَرْبِعَاء', 'خَمِيس', 'جُمُعَة', 'سَبْت'][d.getDay()]}</small></div>`).join('')}</div>
  <h3>التَّعَلُّمُ</h3><p>الْكَلِمَاتُ: <b>${ar(l.words.length)}</b> مِنْ ${ar(Object.keys(DICT).length)} · الْحُرُوفُ الْمَكْتُوبَةُ: <b>${ar(l.traced.length)}</b> مِنْ ${ar(28)}</p><ul class="sk">${Object.entries(SKN).map(([k, t]) => `<li><span>${t}</span><b class="b${s[k] == null ? 'x' : band(k)}">${s[k] == null ? 'لَمْ يَبْدَأْ' : ['يَحْتَاجُ إِلَى دَعْمٍ', 'يَتَقَدَّمُ', 'مُتْقِنٌ'][band(k)]}</b></li>`).join('')}</ul><p>${hard.length ? 'كَلِمَاتٌ تَحْتَاجُ إِلَى مُرَاجَعَةٍ: <b>' + hard.slice(0, 12).map(k => DICT[k][1]).join('، ') + '</b>' : 'لَا كَلِمَاتٍ تَحْتَاجُ إِلَى مُرَاجَعَةٍ الْآنَ.'}</p></section>
  <section><h3>الْإِعْدَادَاتُ</h3><label>اِسْمُ الطِّفْلِ<input type="text" id="adName" maxlength="20" autocomplete="off" value="${Me.name}"></label>${Me.volOK ? sl('voice', 'صَوْتُ الْكَلَامِ') : ''}${sl('fx', 'صَوْتُ الْمُؤَثِّرَاتِ')}${tg('sayStars', 'نُجُومُ النُّطْقِ', 'عِنْدَ التَّشْغِيلِ يُرْسَلُ صَوْتُ الطِّفْلِ إِلَى شَرِكَةِ الْمُتَصَفِّحِ لِتَعَرُّفِ الْكَلِمَةِ')}${tg('calm', 'حَرَكَةٌ هَادِئَةٌ', 'تُقَلِّلُ الْحَرَكَةَ عَلَى الشَّاشَةِ')}${tg('clock', 'سَمَاءٌ مِثْلُ السَّاعَةِ', 'لَيْلٌ وَنَهَارٌ بِحَسَبِ وَقْتِ الْجِهَازِ')}${tg('big', 'خَطٌّ أَكْبَرُ', 'يُكَبِّرُ الصَّفَحَاتِ وَالْكَلِمَاتِ')}<label>دِقَّةُ الصُّوَرِ<select data-pr="pic">${[[0, 'تِلْقَائِيَّةٌ'], [1, 'أَوْضَحُ'], [2, 'أَسْرَعُ']].map(([v, t]) => `<option value="${v}" ${P.pic === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>تَذْكِيرٌ بِالرَّاحَةِ<select data-pr="rest">${[[0, 'بِلَا تَذْكِيرٍ'], [15, 'كُلَّ ١٥ دَقِيقَةً'], [30, 'كُلَّ ٣٠ دَقِيقَةً'], [45, 'كُلَّ ٤٥ دَقِيقَةً']].map(([v, t]) => `<option value="${v}" ${P.rest === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <h3>نَقْلُ اللُّعْبَةِ إِلَى جِهَازٍ آخَرَ</h3><p>نَنْسَخُ الرَّمْزَ هُنَا وَنَلْصِقُهُ فِي الْجِهَازِ الْآخَرِ. الرُّسُومُ الْمُلَوَّنَةُ لَا تَنْتَقِلُ.</p><textarea id="mvBox" dir="ltr" spellcheck="false" aria-label="رَمْزُ النَّقْلِ"></textarea><div class="row"><button class="btn soft" id="mvOut">إِظْهَارُ الرَّمْزِ</button><button class="btn soft" id="mvIn">اِسْتِعَادَةٌ</button></div><p id="mvSay"></p></section></div>`, 'wide adult');
}
document.addEventListener('input', e => { const k = e.target.dataset?.pr; if (!k) return; const v = e.target.type === 'checkbox' ? +e.target.checked : +e.target.value; Me.setPref(k, v); if (k === 'calm') CALM = matchMedia('(prefers-reduced-motion:reduce)').matches || !!v; if (k === 'fx') sfx.ding(); if (k === 'clock' && v) clockSky(); if (k === 'rest') PLAY = 0; if (k === 'pic') { layout(); CACHE = {}; } });
document.addEventListener('change', e => { if (e.target.id === 'adName') Me.setName(e.target.value); });
document.addEventListener('input', e => { if (e.target.id === 'adName') Me.setName(e.target.value); });
document.addEventListener('keydown', e => { if (e.target.id === 'gateIn' && e.key === 'Enter') CLICK_LATE.gateGo(); });
/* everything but the coloured pages, as text */
const packGame = () => { saveNow(); const o = {}; for (const k of Object.keys(localStorage)) if (Me.mine(k) && !k.startsWith('coloring_art_')) o[k] = localStorage.getItem(k); return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))); };
function readGame(t) {
  try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), q => q.charCodeAt(0)))), K = Object.keys(o); if (!K.length || !K.every(k => Me.mine(k) && !k.startsWith('coloring_art_') && typeof o[k] === 'string' && !/[<>]|\\"|\\u00(3c|3e|22|27)|'/i.test(o[k]))) return null; const m = JSON.parse(o.friends_me_v1), g = JSON.parse(o[KEY]); return m && g && ['boy', 'girl'].includes(m.g) && Number.isFinite(m.coins) && g.rooms && g.ch ? o : null; } catch (e) { return null; }
}
const mvSay = t => { $('#mvSay').textContent = t; }; let MOVE = null;
CLICK_LATE.mvOut = () => { const b = $('#mvBox'); b.value = packGame(); b.focus(); b.select(); navigator.clipboard?.writeText(b.value).then(() => mvSay('نُسِخَ الرَّمْزُ.')).catch(() => mvSay('نُحَدِّدُ الرَّمْزَ كُلَّهُ وَنَنْسَخُهُ.')); };
CLICK_LATE.mvIn = b => { const o = readGame($('#mvBox').value); if (!o) { MOVE = null; sfx.no(); return mvSay('الرَّمْزُ غَيْرُ صَحِيحٍ. نُلْصِقُهُ كَامِلًا فِي الْمُرَبَّعِ.'); } if (MOVE !== $('#mvBox').value) { MOVE = $('#mvBox').value; b.textContent = 'نَعَمْ، اِسْتَبْدِلْ'; return mvSay('سَيُسْتَبْدَلُ كُلُّ مَا عَلَى هَذَا الْجِهَازِ. نَضْغَطُ مَرَّةً أُخْرَى لِلتَّأْكِيدِ.'); } G = null; for (const k of Object.keys(localStorage)) if (Me.mine(k) && !k.startsWith('coloring_art_')) localStorage.removeItem(k); for (const k in o) localStorage.setItem(k, o[k]); location.reload(); };
