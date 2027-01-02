/* The story pages wear the clothes of the city: the same header, the same way out, the same hoopoe, drawn icons in place
   of emoji, and words that suit the boy or the girl who is playing. */
'use strict';
{
  const $ = id => document.getElementById(id), svg = (p, k = '') => `<svg class="em ${k}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const IC = {
    on: svg('<path d="M4 9.500v5h3.500L12.500 19V5L7.500 9.500ZM16 9c1.500 1.700 1.500 4.300 0 6M18.500 6.500c3 3.200 3 7.800 0 11"/>'), book: svg('<path d="M12 6c-2-1.700-5-2-8.500-1.700v13.400C7 17.400 10 17.800 12 19.500c2-1.700 5-2.100 8.500-1.800V4.300C17 4 14 4.300 12 6ZM12 6v13.500"/>'),
    pen: svg('<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19ZM13.500 7l3.500 3.500"/>'), art: svg('<path d="M12 4a8 8 0 1 0 0 16c2 0 2-1.500 1.300-2.500-.8-1.300 0-2.500 1.700-2.500H17a3 3 0 0 0 3-3c0-4.500-3.500-8-8-8ZM8 11h.01M10.500 7.800h.01M14.500 7.800h.01"/>'),
    puz: svg('<path d="M4 8h4.500c-1.500-3.500 4.500-3.500 3 0H16v4.500c3.500-1.500 3.500 4.500 0 3V20H4Z"/>'), again: svg('<path d="M19 12a7 7 0 1 1-2-5M19 4v4h-4"/>'), ok: svg('<path d="M5 12.500l4.500 4.500L19 7"/>'), x: svg('<path d="M6 6l12 12M18 6 6 18"/>'), go: svg('<path d="M20 12H5M11 5l-7 7 7 7"/>'), back: svg('<path d="M4 12h15M13 5l7 7-7 7"/>'),
    bin: svg('<path d="M5 7h14M9 7V4.500h6V7M7 7l1 13h8l1-13"/>'), save: svg('<path d="M12 4v10M7.500 10l4.500 4.500L16.500 10M5 19.500h14"/>'), undo: svg('<path d="M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10H9"/>'), redo: svg('<path d="M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h5"/>'), star: svg('<path d="M12 3.500l2.700 5.500 6 .9-4.400 4.200 1 6L12 17.300 6.700 20.100l1-6L3.300 9.900l6-.9Z"/>', 'full'),
    eye: svg('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z"/>'), bulb: svg('<path d="M9 17.500h6M10 20.500h4M12 3.500a6 6 0 0 0-3.500 10.900c.4.300.5.900.5 1.600h6c0-.7.100-1.300.5-1.600A6 6 0 0 0 12 3.500Z"/>'), map: svg('<path d="M3.500 6.500 9 4l6 2.500L20.500 4v13.500L15 20l-6-2.500L3.500 20ZM9 4v13.500M15 6.500V20"/>'),
    mic: svg('<path d="M12 3.500a3 3 0 0 0-3 3V12a3 3 0 0 0 6 0V6.500a3 3 0 0 0-3-3ZM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>'), slow: svg('<path d="M5 12h.01M12 12h.01M19 12h.01"/>', 'dots'), play: svg('<path d="M7 4.500v15L19.500 12Z"/>', 'full'),
    crayon: svg('<path d="M14.500 4 20 9.500 9.500 20H4v-5.500ZM12 6.500 17.500 12"/>'), brush: svg('<path d="M20 4c-5 1-9 5-10 8l2 2c3-1 7-5 8-10ZM9.500 13.500C6 13.500 7 18 3.500 19c4 2 8.500 0 8-3.500"/>'), drop: svg('<path d="M12 3.500S5.500 11 5.500 15a6.500 6.500 0 0 0 13 0C18.500 11 12 3.500 12 3.500Z"/>'), spark: svg('<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l2.500 2.500M15.500 15.500 18 18M18 6l-2.500 2.500M8.500 15.500 6 18"/>'), bow: svg('<path d="M3 18a9 9 0 0 1 18 0M6.500 18a5.500 5.500 0 0 1 11 0M10 18a2 2 0 0 1 4 0"/>'), fill: svg('<path d="M5 11 12 4l8 8-7 7a2 2 0 0 1-3 0l-5-5a2 2 0 0 1 0-3ZM5 12h14M21 16s-1.500 2-1.500 3a1.500 1.500 0 0 0 3 0c0-1-1.500-3-1.500-3Z"/>'), rub: svg('<path d="M9 19 4 14l9-9 7 7-7 7ZM8.500 9.500l7 7M9 19h11"/>'),
  };
  const MAP = { '🔊': 'on', '🗣️': 'on', '📖': 'book', '📚': 'book', '✏️': 'pen', '🎨': 'art', '🧩': 'puz', '🏷️': 'puz', '🔄': 'again', '✓': 'ok', '✕': 'x', '⬅️': 'go', '➡️': 'back', '🗑️': 'bin', '💾': 'save', '↩️': 'undo', '↪️': 'redo', '🌟': 'star', '🏆': 'star', '👁️': 'eye', '💡': 'bulb', '⏺️': 'mic', '⏹️': 'x', '🐢': 'slow', '▶️': 'play', '🖍️': 'crayon', '🖌️': 'brush', '💧': 'drop', '✨': 'spark', '🌈': 'bow', '🪣': 'fill', '🧽': 'rub', '⏭️': 'go' };
  const EMO = /(?:\p{Extended_Pictographic}|[\u2713\u2715\u2795])(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?|[\u{1F3FB}-\u{1F3FF}])*/gu;
  /* words on the page that speak to a girl, for a boy */
  const HIM = [['ضَعِيهِمَا', 'ضَعْهُمَا'], ['ضَعِيهِمْ', 'ضَعْهُمْ'], ['ضَعِيهِ', 'ضَعْهُ'], ['اختاري', 'اختر'], ['استمعي', 'استمع'], ['اسمعيها', 'اسمعها'], ['اسمعي', 'اسمع'], ['اقرئي', 'اقرأ'], ['لوّني', 'لوّن'], ['استخدمي', 'استخدم'], ['سجّلي', 'سجّل'], ['تحقّقي', 'تحقّق'], ['تعلّمي', 'تعلّم'], ['وتهجّي', 'وتهجَّ'], ['أعيدي', 'أعد'], ['ساعديني', 'ساعدني'], ['اقتربتِ', 'اقتربتَ'], ['ابحثي', 'ابحث'], ['تهجّي', 'تهجَّ'], ['بقلمكِ', 'بقلمكَ'], ['ارسمي', 'ارسم'], ['خطّكِ', 'خطّكَ'], ['مبدعة', 'مبدع'], ['ممتازة!', 'ممتاز!'], ['رائعة!', 'رائع!'], ['مذهلة!', 'مذهل!'], ['أتممتِ', 'أتممتَ'], ['أعدتِ', 'أعدتَ'], ['وضعتِ', 'وضعتَ'], ['يمكنكِ', 'يمكنكَ'], ['صوتكِ', 'صوتكَ'], ['لكِ', 'لكَ'], ['تحبينها', 'تحبها'], ['تحبين', 'تحب'], ['بطلة القصة', 'بطل القصة'], ['من بطلة ذكية ومبدعة', 'من بطل ذكي ومبدع']];
  const boy = () => Me.g === 'boy', him = t => { for (const [a, b] of HIM) t = t.split(a).join(b); return adaptArabicGender(t); };
  const KEEP = '#storyTextContainer,#modalWordBig,#modalWordLetters,script,style,svg,.me-pop,#me,#ribbonless,#rpFlag,#rpBox,#writeFeedbackScore,#sayStars,.me-hail';
  function dress(n) {
    if (n.nodeType === 1) { if (n.matches(KEEP)) return; for (const c of [...n.childNodes]) dress(c); return; } if (n.nodeType !== 3 || n.parentElement?.closest(KEEP)) return;
    let t = n.data; if (!t.trim()) return; if (boy()) t = him(t); EMO.lastIndex = 0;
    if (EMO.test(t)) { const f = document.createElement('template'), seen = new Set(); f.innerHTML = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(EMO, e => { const k = MAP[e] || MAP[e.replace(/\uFE0F/g, '')] || MAP[e + '\uFE0F']; if (!k || seen.has(k)) return ''; seen.add(k); return IC[k]; }); n.replaceWith(f.content); } else if (t !== n.data) n.data = t;
  }
  const eyes = new MutationObserver(L => { for (const m of L) { if (m.type === 'characterData') dress(m.target); else m.addedNodes.forEach(dress); } });
  window.LOOK = { IC, dress };

  /* ---------- header and way out ---------- */
  let shelf = false, at = 'stories'; const town = Me.inTown, tell = m => town && parent.postMessage('town:' + m, '*');
  const out = () => town ? tell('back') : location.assign('town.html');
  $('wayOut').onclick = () => { playPopSound(); stopAllSpeech(); flushColoringArt();if (at === 'story' && shelf) showScreen('stories'); else out(); };
  const show0 = showScreen;
  window.showScreen = name => {
    if (name === 'welcome') name = 'stories'; if (name === 'stories' && !(window.fromBuilding && at !== 'story')) shelf = true; at = name; show0(name); document.body.dataset.screen = name; const home = !(name === 'story' && shelf);
    $('wayOut').innerHTML = home ? `${IC.map}<b>الْمَدِينَةُ</b>` : `${IC.book}<b>الْقِصَصُ</b>`; $('ticketName').textContent = name === 'story' ? getActiveStory().title : name === 'bigJigsaw' ? 'لُعْبَةُ الصُّورِ' : 'رَفُّ الْقِصَصِ'; scrollTo(0, 0); if (name === 'stories') requestAnimationFrame(() => document.querySelector('.sbook.now')?.scrollIntoView({ block: 'center' }));
    if (name === 'stories' && !window.fromBuilding) { const t = 'نَخْتَارُ قِصَّةً مِنَ الرَّفِّ لِنَقْرَأَهَا مَعًا!'; $('promptText').textContent = t; $('voicePromptBanner').hidden = false; setTimeout(() => at === 'stories' && !Me.busy && speakArabic(t), 500); }
  };
  /* a finished page: the words sit beside the picture and the way on is always in sight */
  const draw0 = renderCurrentPage; window.renderCurrentPage = say => { draw0(say); const on = !$('readerAudioControls').classList.contains('hidden'), color = state.storyMode === 'coloring'; document.body.classList.toggle('can-next', on); document.body.classList.toggle('page-done', on && !color); document.body.classList.toggle('coloring', color); };
  /* ---------- a finished colouring is framed and sent home ---------- */
  function framePicture() {
    const p = $('coloringPaintCanvas'), l = $('coloringLineCanvas'), key = colState.pageKey; if (!p || !l || !/^\w+$/.test(key || '')) return ''; const e = document.createElement('canvas'), g = e.getContext('2d', { willReadFrequently: true });
    e.width = 64; e.height = 36; g.drawImage(p, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 24) n++; if (n < 45) return ''; /* hardly coloured yet */
    const tall = Math.round(416 * p.height / p.width); e.width = 416; e.height = tall; g.fillStyle = '#fffdf7'; g.fillRect(0, 0, 416, tall); g.drawImage(p, 0, 0, 416, tall); g.globalCompositeOperation = 'multiply'; g.drawImage(l, 0, 0, 416, tall); const url = e.toDataURL('image/jpeg', .8);
    let L = []; try { L = JSON.parse(localStorage.getItem('coloring_art_wall') || '[]'); } catch (x) {} L = L.filter(k => k !== key); if (!Me.keep('coloring_art_wall_' + key, url)) return ''; L.push(key); while (L.length > 24) localStorage.removeItem('coloring_art_wall_' + L.shift()); Me.keep('coloring_art_wall', JSON.stringify(L)); tell('art:' + key); return url;
  }
  const done0 = completeColoringPage; window.completeColoringPage = () => {
    if (document.querySelector('.hung')) return; /* it is being framed already */ done0(); if (!hasColouring()) return; document.body.classList.add('can-next'); let url = ''; try { url = framePicture(); } catch (x) {} if (!url) return; const b = document.createElement('div'); b.className = 'hung'; b.innerHTML = `<img src="${url}" alt=""><b>نُعَلِّقُ رَسْمَتَنَا عَلَى حَائِطِ غُرْفَتِنَا!</b>`; document.body.append(b); setTimeout(() => b.remove(), 4200);
  };
  /* ---------- the page is done: tell the city ---------- */
  const earn0 = Me.earn; Me.earn = (n, why, key, again) => { if (/^(page|color|story)_/.test(key || '')) tell('read'); return earn0(n, why, key, again); };
  const speak0 = speakArabic; window.speakArabic = (t, r) => { Guide.talk(t); return speak0(t, r); };

  /* ---------- the hoopoe ---------- */
  const open = id => !$(id).classList.contains('hidden');
  Guide.home = () => { if (Me.busy || ['wordPracticeModal', 'storyFinishModal', 'voiceModal'].some(open)) return null; const s = Guide.el?.offsetWidth || 92, q = $('voicePromptBanner').getBoundingClientRect(); if (document.body.classList.contains('coloring') && innerWidth < 700) return null; return q.width ? { x: q.left - 6, y: q.bottom - s + 4, face: 'r' } : { x: 14, y: innerHeight - s - 14, face: 'r' }; };
  Guide.line = speakArabic;
  Guide.ask = asked => {
    if (at === 'stories') return { at: document.querySelector('.sbook.now') || document.querySelector('.sbook'), text: $('promptText').textContent }; if (at !== 'story') return { text: $('promptText').textContent }; if (state.storyMode === 'coloring') return { at: document.querySelector('#coloringPalette .col-swatch'), text: $('promptText').textContent };
    const pg = getActivePages()[state.currentPageIdx], p = getNextUnplacedPiece(pg); if (p && !asked) demoDrag(p); return p ? { at: document.querySelector(`#piecesTray [data-piece-id="${p.id}"]`), text: p.prompt } : { at: $('nextPageBtn'), text: '' };
  };
  Guide.tap = () => { if (at === 'story' && state.storyMode !== 'coloring') { Guide.nudge(false); repeatCurrentPrompt(); } else if (at === 'story') Guide.point($('colCompleteBtn')); else Guide.nudge(true); };

  /* a tap on the written words says them */
  $('voicePromptBanner').addEventListener('click', e => { if (!e.target.closest('button') && document.body.dataset.screen === 'story' && state.storyMode !== 'coloring') repeatCurrentPrompt(); });

  /* a finished page turns like a book: swipe the picture to the right for the next one */
  { const f = $('storyFrame'); let from = null, swiped = 0;
    f.addEventListener('pointerdown', e => { from = e.isPrimary && document.body.classList.contains('page-done') ? [e.clientX, e.clientY, e.pointerId] : null; });
    f.addEventListener('pointercancel', () => { from = null; });
    f.addEventListener('pointerup', e => { if (!from || e.pointerId !== from[2]) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (Math.abs(dx) <= 70 || Math.abs(dx) <= 2 * Math.abs(dy)) return; swiped = Date.now(); if (dx > 0) goNextPageOrCelebrate(); else goToPage(state.currentPageIdx - 1); });
    f.addEventListener('click', e => { if (Date.now() - swiped < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* ---------- begin ---------- */
  addEventListener('load', () => {
    document.body.append($('voicePromptBanner')); $('voicePromptBanner').append($('nextPageBtn')); $('storyFinishModal').querySelector('.btn-pink').parentNode.insertAdjacentHTML('afterbegin', `<button class="btn-bubbly gold px-6 py-3 text-lg" id="toTown">الْمَدِينَةُ ${IC.go}</button>`); $('toTown').onclick = out; $('corner').append($('autoWriteToggleBtn'), $('resetPageBtn')); Me.mount($('corner')); $('resetPageBtn').addEventListener('click', () => { const m = document.querySelector('.me-pop'); if (m) m.hidden = true; }); dress(document.body); eyes.observe(document.body, { childList: true, characterData: true, subtree: true }); Guide.show(true); document.body.classList.add('dressed');
    let n = 0; (function wait() { const im = document.querySelector(at === 'story' ? '#sceneBackground img' : '.sbook img'), ok = im?.complete && im.naturalWidth; if (ok || n++ > 60) { if (at === 'stories') document.querySelector('.sbook.now')?.scrollIntoView({ block: 'center' }); tell('ready'); if (!town) Guide.open(); } else setTimeout(wait, 80); })();
  });
}
