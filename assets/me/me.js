/* One child, one wallet, on every page: the character builder, clothes, coins, coin lessons and the exit screen.
   Pages use Me.earn(n, why, key, again), Me.deal(item, yes), Me.mount(place), Me.open(tab), Me.exit() and the 'me:change' event. */
'use strict';
const Me = (() => {
  const KEY = 'friends_me_v1', $ = (s, r = document) => r.querySelector(s), AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), rnd = n => Math.floor(Math.random() * n), mixup = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  let st = null; try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  /* the browser gives a page only a few megabytes: when it is full, old paint layers make room (framed pictures stay) */
  function keep(k, v) {
    for (let i = 0; i < 60; i++) { try { localStorage.setItem(k, v); return true; } catch (e) { const old = Object.keys(localStorage).filter(q => q.startsWith('coloring_art_') && !q.startsWith('coloring_art_wall') && q !== k); if (!old.length) return false; localStorage.removeItem(old[0]); } } return false;
  }
  /* what the grown-ups chose: loudness of voices and effects, calm motion, sky by the clock, minutes until a pause */
  const PREF = 'friends_prefs_v1', pref = { voice: 1, fx: 1, calm: 0, clock: 1, rest: 30, pic: 0, big: 0, sayStars: 0, pal: 0 }; try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(PREF)) || {})) if (k in pref && Number.isFinite(v)) pref[k] = v; } catch (e) {}
  /* iPad and iPhone ignore an audio element's volume, so no slider is offered for it there */
  let volOK = false; try { const a = new Audio(); a.volume = .5; volOK = a.volume === .5; } catch (e) {}
  const masters = new Set(), loud = () => { for (const g of masters) g.gain.value = pref.fx; document.documentElement.classList.toggle('calm', !!pref.calm); document.documentElement.classList.toggle('big', !!pref.big); }; loud();
  const setPref = (k, v) => { pref[k] = v; try { keep(PREF, JSON.stringify(pref)); } catch (e) {} loud(); };
  { const P = HTMLMediaElement.prototype, pl = P.play; P.play = function () { this.volume = pref.voice; if (vo && vo !== this) vo.pause(); /* one voice at a time, whoever asks */ return pl.call(this); }; if (window.AudioNode) { const N = AudioNode.prototype, cn = N.connect, M = new WeakMap(); N.connect = function (d, ...a) { if (!(d instanceof AudioDestinationNode)) return cn.call(this, d, ...a); let g = M.get(d); if (!g) { g = this.context.createGain(); g.gain.value = pref.fx; cn.call(g, d); M.set(d, g); masters.add(g); } cn.call(this, g); return d; }; } }
  /* the child's first name, typed by a grown-up and kept on this device. It is only shown, never spoken: the voices are recordings */
  const NAME = 'friends_name_v1', clean = v => String(v || '').replace(/[^\p{L}\p{M} ]/gu, '').replace(/ +/g, ' ').slice(0, 20), nick = () => { try { return clean(localStorage.getItem(NAME)).trim(); } catch (e) { return ''; } };
  const setName = v => { const n = clean(v).trim(); try { n ? keep(NAME, n) : localStorage.removeItem(NAME); } catch (e) {} paintChips(); };
  /* when a line of praise or welcome is said, the name comes up with a star */
  const PRAISE = /^(\[\w+\] )?(أحسنت|رائع|ممتاز|ما شاء الله|أهلا|مبارك)/;
  function hail(t) { const n = nick(); if (!n || !PRAISE.test(String(t || '').replace(/[\u064B-\u0652\u0670]/g, ''))) return; document.querySelector('.me-hail')?.remove(); const q = document.createElement('div'); q.className = 'me-toast me-hail'; q.textContent = '⭐ ' + n + ' ⭐'; document.body.append(q); setTimeout(() => q.remove(), 3200); }
  const save = () => { try { if (st) { keep(KEY, JSON.stringify(st)); keep('child_gender', st.g); } } catch (e) {} };
  const boy = () => (st || draft)?.g === 'boy';

  /* ================= words. ME_LINES are the sentences that get a voice: [boy, girl] or one for both ================= */
  const ME_LINES = {
    who: 'السَّلَامُ عَلَيْكُمْ! مَنْ سَيَلْعَبُ الْيَوْمَ؟',
    build: ['اِصْنَعْ شَخْصِيَّتَكَ كَمَا تُحِبُّ!', 'اِصْنَعِي شَخْصِيَّتَكِ كَمَا تُحِبِّينَ!'],
    welcome: ['أَهْلًا بِكَ يَا بَطَلُ! هَذِهِ عِشْرُونَ عُمْلَةً هَدِيَّةً لَكَ.', 'أَهْلًا بِكِ يَا بَطَلَةُ! هَذِهِ عِشْرُونَ عُمْلَةً هَدِيَّةً لَكِ.'],
    bye: ['مَعَ السَّلَامَةِ يَا بَطَلُ! نَنْتَظِرُكَ.', 'مَعَ السَّلَامَةِ يَا بَطَلَةُ! نَنْتَظِرُكِ.'],
    again: 'إِذَا بَدَأْنَا مِنْ جَدِيدٍ ذَهَبَتِ الْعُمْلَاتُ وَالْبَيْتُ وَالثِّيَابُ. نَسْأَلُ أَحَدَ الْكِبَارِ أَوَّلًا!',
    poor: 'الْعُمْلَاتُ لَا تَكْفِي الْآنَ. نُسَاعِدُ وَنَطْبُخُ وَنَقْرَأُ، ثُمَّ نَعُودُ!',
    think: ['هَلْ تَحْتَاجُ إِلَيْهِ حَقًّا؟ فَكِّرْ ثُمَّ اخْتَرْ.', 'هَلْ تَحْتَاجِينَ إِلَيْهِ حَقًّا؟ فَكِّرِي ثُمَّ اخْتَارِي.'],
    bought: 'مُبَارَكٌ! الْحَمْدُ لِلَّهِ عَلَى نِعَمِهِ.',
    saved: 'اِدِّخَارٌ جَمِيلٌ! الْقَلِيلُ مَعَ الْقَلِيلِ يَصِيرُ كَثِيرًا.',
    gave: 'تَقَبَّلَ اللَّهُ! الصَّدَقَةُ تُفْرِحُ النَّاسَ وَتُبَارِكُ الْمَالَ.',
    project: 'اِكْتَمَلَ الْمَشْرُوعُ! صَارَ فِي مَدِينَتِنَا خَيْرٌ جَدِيدٌ.',
    count: ['اُنْقُرِ الْعُمْلَاتِ وَعُدَّهَا، كَمْ مَعَنَا؟', 'اُنْقُرِي الْعُمْلَاتِ وَعُدِّيهَا، كَمْ مَعَنَا؟'],
    pay: ['ضَعْ عَلَى الطَّاوِلَةِ ثَمَنَ الشَّيْءِ تَمَامًا.', 'ضَعِي عَلَى الطَّاوِلَةِ ثَمَنَ الشَّيْءِ تَمَامًا.'],
    change: ['أَنْتَ الْبَائِعُ الْأَمِينُ! أَعِدْ لِلزَّبُونِ مَا بَقِيَ لَهُ.', 'أَنْتِ الْبَائِعَةُ الْأَمِينَةُ! أَعِيدِي لِلزَّبُونِ مَا بَقِيَ لَهُ.'],
    more: 'هَذَا أَقَلُّ مِنَ الْمَطْلُوبِ، نَزِيدُ قَلِيلًا.',
    less: 'هَذَا أَكْثَرُ مِنَ الْمَطْلُوبِ، نُرْجِعُ بَعْضَهُ.',
    recount: 'نَعُدُّ مَرَّةً أُخْرَى بِهُدُوءٍ.',
    right: 'أَحْسَنْتُمْ! حِسَابٌ صَحِيحٌ.',
    extra: 'أَعْطَانَا الْبَائِعُ أَكْثَرَ مِنْ حَقِّنَا وَهُوَ لَا يَدْرِي. مَاذَا نَفْعَلُ؟',
    extraGood: 'نَعَمْ! هَذِهِ هِيَ الْأَمَانَةُ، نُعِيدُ الْحَقَّ إِلَى صَاحِبِهِ.',
    extraBad: 'هَذَا الْمَالُ لَيْسَ لَنَا. الْأَمِينُ يُعِيدُهُ إِلَى صَاحِبِهِ.',
    hot: 'الْيَوْمُ حَارٌّ، وَالنَّاسُ عِطَاشٌ! كَمْ كُوبًا نُجَهِّزُ؟',
    mild: 'الْيَوْمُ بَارِدٌ، وَالزَّبَائِنُ قَلِيلُونَ. كَمْ كُوبًا نُجَهِّزُ؟',
    lemon: 'وَجَدْنَا لَيْمُونَةً فَاسِدَةً. مَاذَا نَفْعَلُ؟',
    lemonGood: 'أَحْسَنْتُمْ! التَّاجِرُ الصَّادِقُ لَا يَغُشُّ.',
    lemonBad: 'لَا نَغُشُّ أَحَدًا. نَرْمِي الْفَاسِدَ وَنَبِيعُ الطَّيِّبَ.',
    price: 'تَكْلِفَةُ الْكُوبِ عُمْلَةٌ وَاحِدَةٌ. بِكَمْ نَبِيعُهُ؟',
    fair: 'سِعْرٌ عَادِلٌ! فَرِحَ الزَّبَائِنُ وَاشْتَرَوْا.',
    dear: 'السِّعْرُ غَالٍ، فَلَمْ يَشْتَرِ إِلَّا قَلِيلٌ مِنَ النَّاسِ.',
    profit: 'الرِّبْحُ هُوَ مَا يَبْقَى بَعْدَ التَّكْلِفَةِ. كَمْ رَبِحْنَا؟',
    loss: 'خَسِرْنَا قَلِيلًا. لَا بَأْسَ، التَّاجِرُ يَتَعَلَّمُ وَيُحَاوِلُ!',
    left: 'بَقِيَتْ أَكْوَابٌ. لَا نُسْرِفُ، بَلْ نُهْدِيهَا إِلَى الْجِيرَانِ.',
    done: 'مَا شَاءَ اللَّهُ! أَنْهَيْنَا الدَّرْسَ.',
  };
  /* need or want, value, not wasting: q question, a the better answer, b the other, why the reason */
  const ME_CHOICES = [
    { q: 'تَمَزَّقَ حِذَائِي، وَمَعِي ثَمَنُ شَيْءٍ وَاحِدٍ. أَيُّهُمَا أَنْفَعُ؟', a: ['حِذَاءٌ جَدِيدٌ', 'p_shoe1'], b: ['لُعْبَةٌ ثَانِيَةٌ', 'f_horse'], why: 'نَبْدَأُ بِمَا نَحْتَاجُ إِلَيْهِ، ثُمَّ بِمَا نُحِبُّهُ.' },
    { q: 'أَشْعُرُ بِالْجُوعِ بَعْدَ الْمَدْرَسَةِ. أَيُّهُمَا أَنْفَعُ لِجِسْمِي؟', a: ['تُفَّاحَةٌ', 'p_apple'], b: ['كَعْكَةٌ كَبِيرَةٌ', 'p_muffin'], why: 'الْفَاكِهَةُ تُقَوِّي الْجِسْمَ، وَالْحَلْوَى نَأْكُلُ مِنْهَا قَلِيلًا فِي وَقْتِهَا.' },
    { q: 'عِنْدِي ثَلَاثُ كُرَاتٍ، وَلَيْسَ عِنْدِي كِتَابٌ. مَاذَا أَشْتَرِي؟', a: ['كِتَابٌ', 's/zl_1_2'], b: ['كُرَةٌ رَابِعَةٌ', 's/sh_1_3'], why: 'لَا نَشْتَرِي مَا عِنْدَنَا مِنْهُ كَثِيرٌ، فَهَذَا إِسْرَافٌ.' },
    { q: 'بَقِيَ خُبْزٌ كَثِيرٌ بَعْدَ الْغَدَاءِ. مَاذَا نَفْعَلُ؟', a: ['نَحْفَظُهُ وَنُشَارِكُهُ', 's/ms_3_2'], b: ['نَرْمِيهِ', 'p_bin'], why: 'الطَّعَامُ نِعْمَةٌ مِنَ اللَّهِ، نَشْكُرُهَا وَلَا نَرْمِيهَا.' },
    { q: 'أُرِيدُ دَرَّاجَةً، وَثَمَنُهَا كَبِيرٌ. مَاذَا أَفْعَلُ؟', a: ['أَدَّخِرُ كُلَّ يَوْمٍ قَلِيلًا', 'jar'], b: ['أَحْزَنُ وَأَغْضَبُ', 'f_mons'], why: 'بِالصَّبْرِ وَالِادِّخَارِ نَصِلُ إِلَى مَا نُرِيدُ.' },
    { q: 'مِصْبَاحِي يَعْمَلُ جَيِّدًا، وَرَأَيْتُ مِصْبَاحًا أَجْمَلَ. مَاذَا أَفْعَلُ؟', a: ['أَسْتَعْمِلُ مِصْبَاحِي', 'f_lamp'], b: ['أَرْمِيهِ وَأَشْتَرِي غَيْرَهُ', 'p_bin'], why: 'الْقَنَاعَةُ كَنْزٌ، وَمَا يَعْمَلُ جَيِّدًا نُحَافِظُ عَلَيْهِ.' },
    { q: 'مَعِي عُمْلَاتٌ، وَجَارِي يَحْتَاجُ إِلَى دَوَاءٍ. مَاذَا أَفْعَلُ؟', a: ['أُسَاعِدُ جَارِي', 'p_syrup'], b: ['أَشْتَرِي حَلْوَى', 'p_cookie'], why: 'مُسَاعَدَةُ الْجَارِ خَيْرٌ، وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ.' },
    { q: 'وَجَدْتُ مِحْفَظَةً فِيهَا مَالٌ. مَاذَا أَفْعَلُ؟', a: ['أُعِيدُهَا إِلَى صَاحِبِهَا', 's/yh_6_2'], b: ['آخُذُهَا لِنَفْسِي', 'purse'], why: 'هَذِهِ أَمَانَةٌ، وَالْأَمِينُ يَبْحَثُ عَنْ صَاحِبِهَا.' },
    { q: 'أَخَذْتُ قَلَمًا مِنْ صَدِيقِي أَمْسِ. مَاذَا أَفْعَلُ الْيَوْمَ؟', a: ['أُعِيدُهُ وَأَشْكُرُهُ', 's/sp_6_3'], b: ['أَنْسَى وَأُبْقِيهِ عِنْدِي', 'p_box'], why: 'مَا نَسْتَعِيرُهُ نُعِيدُهُ فِي وَقْتِهِ.' },
    { q: 'أُرِيدُ أَنْ أُفْرِحَ أُمِّي، وَلَيْسَ مَعِي مَالٌ. مَاذَا أَفْعَلُ؟', a: ['أَرْسُمُ لَهَا بِطَاقَةً', 's/sp_7_4'], b: ['لَا أَفْعَلُ شَيْئًا', 'p_paper'], why: 'أَجْمَلُ الْهَدَايَا لَا تَحْتَاجُ إِلَى مَالٍ كَثِيرٍ.' },
  ];
  /* clothes. price 0 is free from the start */
  const W = (id, slot, name, price, col, g) => ({ id, slot, name, price, col, g }), RW = (...a) => ({ ...W(...a), rare: 1 }) /* only at the seaside */, WEAR = Object.fromEntries([
    W('tee', 'top', 'قَمِيصُ النَّجْمَةِ', 0, '#f2ab2e'), W('blouse', 'top', 'بُلُوزَةٌ', 0, '#f08ba5', 'girl'), W('shirt', 'top', 'قَمِيصٌ', 0, '#5b9fd0', 'boy'), W('stripe', 'top', 'قَمِيصٌ مُخَطَّطٌ', 6, '#d3553c'), W('cardigan', 'top', 'سُتْرَةُ صُوفٍ', 12, '#7cc4b4', 'girl'), W('pinny', 'top', 'مِرْيَلَةُ الْمَدْرَسَةِ', 16, '#d3553c', 'girl'), W('dress', 'top', 'فُسْتَانُ الزُّهُورِ', 18, '#e2738a', 'girl'), W('abaya', 'top', 'عَبَاءَةٌ مُطَرَّزَةٌ', 22, '#33456b', 'girl'), W('tiers', 'top', 'فُسْتَانُ الْعِيدِ', 28, '#a184d6', 'girl'),
    W('hoodie', 'top', 'سُتْرَةٌ بِقُبَّعَةٍ', 12, '#2c8780', 'boy'), W('jersey', 'top', 'قَمِيصُ الْفَرِيقِ', 14, '#d3553c', 'boy'), W('vest', 'top', 'صُدْرَةٌ', 15, '#6a7a4a', 'boy'), W('overall', 'top', 'بَدْلَةُ الْمُزَارِعِ', 16, '#4a78b0', 'boy'), W('thobe', 'top', 'ثَوْبٌ', 20, '#fbf6ea', 'boy'), W('bisht', 'top', 'بِشْتُ الْعِيدِ', 28, '#5a4030', 'boy'), W('rain', 'top', 'مِعْطَفُ الْمَطَرِ', 18, '#f6c343'),
    W('pants', 'bottom', 'سِرْوَالٌ', 0, '#4a5a78'), W('skirt', 'bottom', 'تَنُّورَةٌ طَوِيلَةٌ', 0, '#6b5aa8', 'girl'), W('jeans', 'bottom', 'سِرْوَالُ جِينْز', 9, '#4f79ad'), W('wide', 'bottom', 'سِرْوَالٌ وَاسِعٌ', 7, '#8a6a9a'), W('pleat', 'bottom', 'تَنُّورَةٌ بِطَيَّاتٍ', 11, '#2c8780', 'girl'), W('shorts', 'bottom', 'سِرْوَالٌ قَصِيرٌ', 7, '#7a8a4a', 'boy'),
    W('sneak', 'shoes', 'حِذَاءٌ رِيَاضِيٌّ', 0, '#d3553c'), W('sandal', 'shoes', 'صَنْدَلٌ', 5, '#a5673a'), W('boots', 'shoes', 'حِذَاءُ الْمَطَرِ', 10, '#f2ab2e'), W('mary', 'shoes', 'حِذَاءٌ أَنِيقٌ', 8, '#b8405a', 'girl'), W('formal', 'shoes', 'حِذَاءٌ أَنِيقٌ', 8, '#4a2a1a', 'boy'),
    W('hijab', 'head', 'حِجَابٌ', 0, '#8fb4dc', 'girl'), W('kufi', 'head', 'طَاقِيَّةٌ', 0, '#fbf6ea', 'boy'), W('bow', 'head', 'شَرِيطٌ', 4, '#d3553c', 'girl'), W('band', 'head', 'طَوْقٌ', 5, '#f2ab2e', 'girl'), W('crown', 'head', 'طَوْقُ الزُّهُورِ', 9, '#f08ba5', 'girl'), W('cap', 'head', 'قُبَّعَةٌ رِيَاضِيَّةٌ', 7, '#2c8780', 'boy'), W('ghutra', 'head', 'غُتْرَةٌ وَعِقَالٌ', 12, '#c9403a', 'boy'), W('sun', 'head', 'قُبَّعَةُ الشَّمْسِ', 9, '#d3553c'), W('wool', 'head', 'قُبَّعَةُ الشِّتَاءِ', 8, '#4a78b0'),
    W('scarf', 'extra', 'وِشَاحٌ', 7, '#2c8780'), W('bag', 'extra', 'حَقِيبَةُ ظَهْرٍ', 12, '#d3553c'), W('apron', 'extra', 'مِئْزَرُ الطَّبْخِ', 10, '#e58aa5'), W('helper', 'extra', 'صُدْرَةُ الْمُتَطَوِّعِ', 14, '#f2ab2e'), RW('straw', 'head', 'قُبَّعَةُ الْقَشِّ', 28, '#e2566a'), RW('captain', 'head', 'قُبَّعَةُ الْقُبْطَانِ', 32, '#33456b'), RW('float', 'extra', 'عَوَّامَةُ الْبَطَّةِ', 30, '#f6c343'), RW('lifev', 'extra', 'سُتْرَةُ النَّجَاةِ', 26, '#f2863a'), RW('neck', 'extra', 'عِقْدُ الصَّدَفِ', 24, '#f7a6bf', 'girl'), W('medal', 'extra', 'وِسَامُ التَّاجِرِ الْأَمِينِ', -1, '#4a78b0'),
  ].map(q => [q.id, q])); window.WEAR = WEAR;
  const DYES = ['#d3553c', '#f2ab2e', '#f6c343', '#7ab04c', '#2c8780', '#5b9fd0', '#33456b', '#a184d6', '#f08ba5', '#a5673a', '#4a4a5a', '#fbf6ea'];
  const SLOTS = [['top', 'الثِّيَابُ', '84 168 152 190'], ['bottom', 'السَّرَاوِيلُ', '88 296 144 184'], ['shoes', 'الْأَحْذِيَةُ', '100 414 120 92'], ['head', 'الرَّأْسُ', '70 14 180 180'], ['extra', 'إِضَافَاتٌ', '76 164 168 200']];
  /* town projects paid for by giving; the finished ones stand in the town */
  const GIVE = [{ id: 'bird', name: 'بَيْتٌ لِلْعَصَافِيرِ', img: 'f_bird', need: 10 }, { id: 'tree', name: 'شَجَرَةٌ لِلظِّلِّ', img: 'f_tree', need: 15 }, { id: 'books', name: 'كُتُبٌ لِلْمَكْتَبَةِ', img: 'f_books', need: 20 }, { id: 'water', name: 'سَبِيلُ مَاءٍ', img: 'f_fount', need: 30 }];

  /* ================= small tools ================= */
  const img = n => window.PACK?.has(n) ? PACK.src(n) : n.startsWith('s/') ? `assets/drawings/${n.slice(2)}.webp` : `assets/town/2d/${n}.webp`;
  const line = k => { const l = ME_LINES[k]; return Array.isArray(l) ? l[boy() ? 0 : 1] : l; };
  let man = null, vo = null; if (location.protocol.startsWith('http') && !window.TOWN_SOLO) (window.AUDIO_MANIFEST ||= fetch('audio/manifest.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).catch(e => { window.AUDIO_MANIFEST = null; throw e; })).then(m => { man = m; }).catch(() => {});
  const sounds = () => typeof S === 'undefined' || S.on !== false;
  function say(t) { hail(t); try { if (typeof hush === 'function') hush(); else if (typeof stopAllSpeech === 'function') stopAllSpeech(); } catch (e) {} if (vo) vo.pause(); const f = man && (man.clipsByGender?.[boy() ? 'boy' : 'girl']?.[t] || man.clips?.[t]), x = window.EXTRA_VOICE?.[boy() ? 'boy' : 'girl']?.[t]; if ((f || x) && sounds()) { const u = f ? f.file : window.CLIP?.(x); if (!u && window.CLIP?.need) { const me0 = vo = new Audio(); CLIP.need(x).then(() => { if (vo === me0) { vo.src = CLIP(x); vo.play().catch(() => {}); } }, () => {}); return; } const a = vo = new Audio(u || `audio/clips/${x}.mp3`); a.play().catch(e => { if (e.name === 'NotAllowedError') addEventListener('click', () => { if (vo === a && sounds()) a.play().catch(() => {}); }, { once: true }); });   /* refused before the first touch: said at that touch */ } }
  const saying = () => !!vo && !vo.paused && !vo.ended, heardOut = (f, ms) => { const end = performance.now() + 9000, go = () => saying() && performance.now() < end ? setTimeout(go, 150) : f(); setTimeout(go, ms); };   /* the next thing waits until the sentence is finished */
  const fx = k => { try { if (typeof audio === 'function') audio(); if (typeof sfx !== 'undefined') ({ pop: sfx.pop, no: sfx.no, win: sfx.win, coin: () => sfx.tick(5) })[k](); else ({ pop: playPopSound, no: playWrongSound, win: playFanfare, coin: playPopSound })[k](); } catch (e) {} };
  /* fingers of three-year-olds: nothing in the window is lower than 48 */
  document.head.insertAdjacentHTML('beforeend', '<style>#me nav button,#me .parts button,#me .mb.sm{min-height:48px}#me h2[data-a]{cursor:pointer}</style>');
  const svg = (d, w = 2.4) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" style="fill:none;stroke:currentColor" aria-hidden="true">${d}</svg>`;
  const I = { x: svg('<path d="m6 6 12 12M18 6 6 18"/>'), out: svg('<path d="M14 4H5.500v16H14M10 12h10.500M17 8l4 4-4 4"/>'), dice: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01" stroke-width="3.400"/>'), say: svg('<path d="M4 9.500v5h3.500L12.500 19V5L7.500 9.500ZM16 9c1.500 1.700 1.500 4.300 0 6M18.500 6.500c3 3.200 3 7.800 0 11"/>'), ok: svg('<path d="m5 12.500 4.500 4.500L19 7"/>'), back: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'), map: svg('<path d="M9 4 3.500 6.500v13L9 17l6 2.500 5.500-2.500V4L15 6.500ZM9 4v13M15 6.500v13"/>') };
  let cid = 0;
  const art = (n, x, y, w, h, more = '') => `<image href="assets/drawings/art/${n}.webp" x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`;
  const coin = (v = 1, s = 44, at = '') => `<svg class="coin" viewBox="0 0 50 52" style="width:${s}px;height:${s * 1.04}px;stroke:none;flex:none;display:inline-block" ${at}>${art('coin', 0, 1, 50, 50, v >= 10 ? '' : v >= 5 ? 'style="filter:grayscale(1) brightness(1.15)"' : 'style="filter:sepia(.55) saturate(1.5) hue-rotate(-18deg) brightness(.86)"')}<text x="25" y="33.500" text-anchor="middle" font-size="23" font-weight="700" font-family="Marhey,sans-serif" fill="#4a2a1a" stroke="#fff6e1" stroke-width="3" paint-order="stroke">${AR(v)}</text></svg>`;
  const split = n => { const r = []; for (const v of [10, 5, 1]) while (n >= v) { r.push(v); n -= v; } return r; };
  const pile = (n, s = 34, cut = 24) => { const p = split(n); return `<span class="pile">${p.slice(0, cut).map(v => coin(v, s)).join('')}${p.length > cut ? '<b>…</b>' : ''}</span>`; };
  const JAR = `<svg viewBox="0 0 80 90" class="art" style="stroke:none"><ellipse cx="40" cy="85" rx="28" ry="5" fill="#3a1c0a" opacity=".2"/>${[[18, 62], [34, 64], [48, 61], [26, 50], [42, 51]].map(([x, y]) => art('coin', x, y, 19, 19)).join('')}${art('jar', 8, 4, 64, 84)}</svg>`;
  const LEMON = bad => `<svg viewBox="0 0 90 70" class="art" style="stroke:none"><ellipse cx="45" cy="63" rx="30" ry="5" fill="#3a1c0a" opacity=".2"/>${art(bad ? 'lemon_bad' : 'lemon', 10, 3, 70, 64)}</svg>`;
  const CUP = `<svg viewBox="0 0 60 76" class="cup" style="stroke:none">${art('lemonade', 0, 0, 60, 76)}</svg>`;
  const pic = n => n === 'jar' ? JAR : n === 'purse' ? coin(10, 70) : `<img src="${img(n)}" alt="" draggable="false">`;
  const face = (o = {}) => avatarSVG(o.me || st || draft, { crop: 'face', lite: 1, ...o });

  /* ================= wallet ================= */
  const tell = () => { dispatchEvent(new Event('me:change')); paintChips(); };
  const note = (n, why) => { st.log.unshift({ n, w: why, d: Date.now() }); st.log.length = Math.min(st.log.length, 40); };
  function earn(n, why, key, again = 0) {
    if (!st) return 0; if (key) { if (st.once[key]) n = again; st.once[key] = 1; } if (n <= 0) return 0;
    st.coins += n; st.made += n; note(n, why); save(); tell(); fly(n, why); return n;
  }
  function spend(n, why) { if (!st || st.coins < n) return false; st.coins -= n; note(-n, why); save(); tell(); return true; }
  function fly(n, why) {
    const chip = [...document.querySelectorAll('.me-chip')].find(q => q.offsetParent) || null, t = document.createElement('div'); document.querySelector('.me-toast.pay')?.remove(); t.className = 'me-toast pay'; t.innerHTML = `${coin(n >= 10 ? 10 : n >= 5 ? 5 : 1, 34)}<b>+${AR(n)}</b><span>${why}</span>`; document.body.append(t); setTimeout(() => t.remove(), 2600);
    if (!chip || pref.calm || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const r = chip.getBoundingClientRect(), k = Math.min(n, 8);
    for (let i = 0; i < k; i++) { const q = document.createElement('div'); q.className = 'me-fly'; q.innerHTML = coin(1, 34); document.body.append(q); const x = innerWidth / 2 + (rnd(200) - 100), y = innerHeight * .55 + rnd(80); q.animate([{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x}px,${y - 60}px) scale(1.2)`, opacity: 1, offset: .3 }, { transform: `translate(${r.left + r.width / 2 - 17}px,${r.top + 4}px) scale(.6)`, opacity: 1 }], { duration: 900 + i * 90, delay: i * 60, easing: 'ease-in', fill: 'both' }).onfinish = () => { q.remove(); if (i % 2 === 0) fx('coin'); if (i === k - 1) { chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); } }; }
  }

  /* ---------- the chip and the exit button in every page's header ---------- */
  /* opened from inside the town: the way out is back to the map, and coins are shared at once */
  const inTown = new URLSearchParams(location.search || (window.name[0] === '?' ? window.name : '')).get('in') === 'town'; if (inTown) document.documentElement.classList.add('in-town');
  const reload = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { st = s; tell(); } } catch (e) {} };
  addEventListener('storage', e => { if (e.key === KEY && !root) reload(); });
  /* whatever buttons the page put there (sound, day and night) fold into the menu; leaving the game is only offered in the city */
  function mount(at) {
    const kept = [...at.children]; at.innerHTML = `<button class="me-chip" aria-label="أَنَا وَعُمْلَاتِي"></button><div class="me-menu"><button class="me-more" aria-label="الْقَائِمَةُ" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button><div class="me-pop" hidden></div></div>`;
    const p = $('.me-pop', at); p.append(...kept); if (typeof Guide !== 'undefined') { const b = document.createElement('button'); b.className = 'me-pal'; b.setAttribute('aria-label', 'الْمُسَاعِدُ'); b.innerHTML = `<img src="${Guide.face}" alt="">`; b.onclick = () => { p.hidden = true; Guide.choose(() => { b.firstChild.src = Guide.face; }); }; p.append(b); } if (!inTown) p.insertAdjacentHTML('beforeend', `<button class="me-out" aria-label="خُرُوجٌ">${I.out}</button>`); paintChips(at);   /* the header may not be on the page yet */
  }
  const fold = m => document.querySelectorAll('.me-pop').forEach(p => { const on = p.parentNode === m && p.hidden; p.hidden = !on; p.previousElementSibling.setAttribute('aria-expanded', on); });
  addEventListener('pointerdown', e => { if (!e.target.closest?.('.me-menu')) fold(null); }, true);
  let chipKey = '';
  function paintChips(within = document) { if (!st) return; const k = JSON.stringify([st.look, st.wear, st.dye]); within.querySelectorAll('.me-chip').forEach(b => { if (b.dataset.k !== '1' || k !== chipKey) { b.innerHTML = `<i>${face()}</i><em></em>${coin(1, 24)}<b></b>`; b.dataset.k = '1'; } const em = $('em', b); if (em && em.textContent !== nick()) em.textContent = nick(); const t = AR(st.coins), q = $('b', b); if (q.textContent !== t) { q.textContent = t; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }); chipKey = k; }
  addEventListener('click', e => { if (e.target.closest?.('.me-chip')) { fx('pop'); open('me'); } else if (e.target.closest?.('.me-more')) { fx('pop'); fold(e.target.closest('.me-menu')); } else if (e.target.closest?.('.me-out')) { fx('pop'); fold(null); exit(); } else if (e.target.closest?.('#bBookM, #bAdult')) fold(null); else if (e.target.closest?.('.me-map')) { fx('pop'); parent.postMessage('town:back', '*'); } });

  /* ================= the overlay ================= */
  let root = null, tab = 'me', act = {};
  const still = () => pref.calm || matchMedia('(prefers-reduced-motion:reduce)').matches;
  let seenPage = '', seenPick = [];
  function panel(html, cls = '') { const opening = !root; if (!root) { document.querySelectorAll('#me.out').forEach(e => e.remove()); seenPage = ''; seenPick = []; root = document.createElement('div'); root.id = 'me'; root.dir = 'rtl'; root.from = document.activeElement; root.tabIndex = -1; root.style.outline = 'none'; for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', 'أَنَا وَعُمْلَاتِي']]) root.setAttribute(k, v); document.body.append(root); root.focus({ preventScroll: true }); root.addEventListener('click', e => { const s = e.target.closest('.stage>svg'); if (s) { s.classList.remove('hop'); void s.getBoundingClientRect(); s.classList.add('hop'); fx('pop'); } const b = e.target.closest('[data-a]'); if (b && !b.disabled && !(performance.now() - root.at < 450 && b.closest('.deal .row, .end'))) {   /* the second half of a double tap must not buy or leave */ const [k, ...a] = b.dataset.a.split(':'); (act[k] || base[k])?.(a.join(':'), b); } }); for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'touchstart']) root.addEventListener(n, e => { e.stopPropagation(); if (n === 'pointerdown') waitUp(); if (e.key === 'Escape' && !root.classList.contains('full')) (act.no || close)(); }, { passive: true }); } root.className = cls + (opening ? ' in' : ''); root.dataset.g = boy() ? 'boy' : 'girl'; const on = root.contains(document.activeElement) && document.activeElement.dataset.a; root.innerHTML = html; root.at = performance.now(); if (on) [...root.querySelectorAll('[data-a]')].find(b => b.dataset.a === on)?.focus({ preventScroll: true }); document.documentElement.classList.add('me-on'); settle(); }
  /* what is new since the last drawing moves in; what was just chosen pops; the rest stays put */
  function settle() {
    const all = s => [...root.querySelectorAll(s)], page = all('nav [aria-pressed=true],.parts [aria-pressed=true]').map(b => b.dataset.a).join() + (root.querySelector('.lesson') ? all('.dotsp .now,.sayb span,.sell,.queue').map(e => e.className + e.textContent).join() : '') + (root.querySelector('.deal,.hello') ? root.querySelector('h2')?.textContent : '');
    const pick = all('.opt[aria-pressed=true],.card[aria-pressed=true],.dots [aria-pressed=true]');
    if (page !== seenPage) root.querySelector('.pane')?.classList.add('turn'); else for (const b of pick) if (!seenPick.includes(b.dataset.a)) b.classList.add('picked');
    seenPage = page; seenPick = pick.map(b => b.dataset.a);
  }
  function close() { if (vo) vo.pause(); clearTimeout(idleT); const gone = root; if (gone?.contains(document.activeElement) && gone.from?.isConnected) gone.from.focus({ preventScroll: true }); if (gone) { if (still()) gone.remove(); else { gone.classList.add('out'); gone.setAttribute('aria-hidden', 'true'); setTimeout(() => gone.remove(), 220); } } root = null; act = {}; document.documentElement.classList.remove('me-on'); tell(); }
  const btn = (a, t, c = '') => `<button class="mb ${c}" data-a="${a}">${t}</button>`, sayBar = (k, t) => `<p class="sayb"><button class="mi" data-a="say:${k}" aria-label="اِسْتَمِعْ">${I.say}</button><span>${t || line(k)}</span></p>`;
  const base = { close, say: k => say(k in ME_LINES ? line(k) : k), tab: t => { fx('pop'); if (vo) vo.pause(); open(t, sea && t === 'wear' ? 'rare' : ''); }, exit: () => exit() };
  const TABS = [['me', 'أَنَا'], ['wear', 'ثِيَابِي'], ['purse', 'مَحْفَظَتِي'], ['learn', 'دُرُوسُ النُّقُودِ']];
  const frame = (html, side) => panel(`<div class="mp"><header><nav>${TABS.map(([k, n]) => `<button data-a="tab:${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</nav><span class="mcoins">${coin(1, 28)}<b>${AR(st.coins)}</b></span><button class="mi" data-a="close" aria-label="إِغْلَاقٌ">${I.x}</button></header><div class="mbody ${side ? 'two' : ''}">${side ? `<div class="stage">${side}</div>` : ''}<div class="pane">${html}</div></div></div>`);
  function open(t = 'me', where = '') { sea = where === 'rare'; if (sea) { slot = 'head'; tryOn = null; } if (!st) return hello(); act = {}; tab = t; ({ me: () => builder(false), wear: wardrobe, purse: wallet, learn: lessons })[t](); }

  /* ================= first visit: boy or girl once, then the builder ================= */
  let draft = null, part = 'skin', done = null;
  function hello() {
    draft = null; act = { g: g => { draft = { g, ...structuredClone(AVATAR_START[g]), own: [] }; fx('pop'); part = 'skin'; builder(true); say(line('build')); } };
    panel(`<div class="hello"><img class="brand" src="assets/logo.webp" width="900" height="449" alt="الْأَشْبَالُ"><h2 data-a="say:who">${line('who')}</h2><div class="kids">${['boy', 'girl'].map(g => `<button data-a="g:${g}">${avatarSVG({ g, ...AVATAR_START[g] }, { lite: 1, wave: 1 })}<b>${g === 'boy' ? 'وَلَدٌ' : 'بِنْتٌ'}</b></button>`).join('')}</div></div>`, 'full'); say(line('who'));
  }
  const PARTS = [['skin', 'الْوَجْهُ'], ['eyes', 'الْعَيْنَانِ'], ['mouth', 'الْفَمُ'], ['hair', 'الشَّعْرُ'], ['glass', 'النَّظَّارَةُ']];
  function builder(first) {
    const me = first ? draft : st, L = AVATAR_LOOK, k = me.look; const vw = { skin: '92 56 136 136', eyes: '116 96 88 58', mouth: '122 124 76 56', hair: '74 30 172 190', glass: '106 96 108 60' };
    const opt = (key, v, crop, n) => { const m = { g: me.g, look: { ...k, [key]: v }, wear: { ...me.wear, head: '', extra: '' }, dye: me.dye }; return `<button class="opt" aria-label="${AR(n)}" data-a="set:${key}:${v}" aria-pressed="${k[key] === v}">${avatarSVG(m, { lite: 1, crop })}</button>`; };
    const dots = (key, cols) => `<div class="dots">${cols.map((c, i) => `<button data-a="set:${key}:${i}" aria-pressed="${k[key] === i}" style="background:${c}" aria-label="${AR(i + 1)}"></button>`).join('')}</div>`, grid = (key, list, crop) => `<div class="opts">${list.map((v, i) => opt(key, v, crop, i + 1)).join('')}</div>`;
    const body = { skin: () => grid('mark', L.mark, vw.skin), eyes: () => grid('eyes', L.eyes, vw.eyes), mouth: () => grid('mouth', L.mouth, vw.mouth), hair: () => grid('hair', L.hair[me.g], vw.hair), glass: () => grid('glass', L.glass, vw.glass) }[part]();
    act = {
      part: p => { part = p; fx('pop'); builder(first); const el = $('.pane', root); if (el) el.scrollTop = 0; }, set: s => { const [key, v] = s.split(':'); k[key] = /skin|Col/.test(key) ? +v : v; fx('pop'); if (!first) { save(); tell(); } builder(first); $('.stage svg', root)?.classList.add('hop'); },
      dice: () => { for (const q of ['skin', 'hairCol', 'eyeCol']) k[q] = rnd(L[q].length); for (const q of ['eyes', 'mouth', 'face']) k[q] = L[q][rnd(L[q].length)]; k.hair = L.hair[me.g][rnd(L.hair[me.g].length)]; fx('coin'); builder(first); $('.stage svg', root)?.classList.add('hop'); $('.stage .dice', root)?.classList.add('spin'); if (!first) { save(); tell(); } },
      back: () => hello(), ok: () => { const old = oldCoins(); st = { v: 1, ...draft, coins: 20 + old, save: 0, given: 0, made: 0, once: {}, log: [], day: '', runs: {}, lv: {}, proj: {}, goal: '' }; draft = null; note(20 + old, 'هَدِيَّةُ الْبِدَايَةِ'); save(); fx('win'); const t = line('welcome'); close(); say(t); toast(t); if (done) { const f = done; done = null; document.body.dataset.gender = st.g; document.body.dataset.mode ? heardOut(f, 0) : f(); /* the town speaks at once: after the welcome */ } },
    };
    const inner = `<div class="parts">${PARTS.map(([a, n]) => `<button data-a="part:${a}" aria-pressed="${a === part}">${n}</button>`).join('')}</div>${body}`, side = `${avatarSVG(me, { lite: 1 })}<button class="mi dice" data-a="dice" aria-label="شَخْصِيَّةٌ مُفَاجِئَةٌ">${I.dice}</button>`;
    const keep = $('.pane', root || document)?.scrollTop;
    if (first) { panel(`<div class="mp"><header><button class="mi" data-a="back" aria-label="رُجُوعٌ">${I.back}</button><h2 data-a="say:build">${line('build')}</h2>${btn('ok', 'هَذَا أَنَا!', 'go')}</header><div class="mbody two"><div class="stage">${side}</div><div class="pane">${inner}</div></div></div>`); } else { tab = 'me'; frame(inner, side); }
    if (keep) $('.pane', root).scrollTop = keep;
  }
  const oldCoins = () => { let n = 0; try { const t = JSON.parse(localStorage.getItem('friends_town_v2')); if (t && t.coins > 20) n += t.coins - 20; const o = !t && JSON.parse(localStorage.getItem('goodness_town_state_v1')); if (o && Array.isArray(o.completed)) n += o.completed.length * 10; n += Math.min(60, +localStorage.getItem('cooking_stars') || 0); } catch (e) {} return n; };
  function toast(t) { document.querySelector('.me-toast.wide')?.remove(); const q = document.createElement('div'); q.className = 'me-toast wide'; q.textContent = t; document.body.append(q); setTimeout(() => q.remove(), 4200); }

  /* ================= clothes ================= */
  let slot = 'top', tryOn = null, sea = false; const has = id => WEAR[id].price === 0 || st.own.includes(id);
  function wardrobe() {
    tab = 'wear'; const list = Object.values(WEAR).filter(q => q.slot === slot && (!q.g || q.g === st.g) && window.AVATAR_ART[st.g][q.id] && (!q.rare || sea || has(q.id))).sort((a, b) => sea ? !!b.rare - !!a.rare : 0), vb = SLOTS.find(s => s[0] === slot)[2], me = tryOn ? { ...st, wear: { ...st.wear, [WEAR[tryOn].slot]: tryOn } } : st, cur = tryOn || st.wear[slot], q = WEAR[cur];
    const long = ['dress', 'tiers', 'pinny', 'abaya', 'thobe', 'bisht', 'overall'];
    act = {
      slot: s => { slot = s; tryOn = null; fx('pop'); wardrobe(); }, dye: c => { st.dye[cur] = c; save(); fx('pop'); tell(); wardrobe(); }, none: () => { st.wear[slot] = ''; tryOn = null; save(); fx('pop'); tell(); wardrobe(); },
      wear: id => { fx('pop'); if (has(id)) { st.wear[WEAR[id].slot] = id; tryOn = null; if (WEAR[id].slot === 'bottom' && long.includes(st.wear.top)) st.wear.top = boy() ? 'shirt' : 'blouse'; save(); tell(); } else tryOn = id; wardrobe(); $('.stage svg', root)?.classList.add('hop'); },
      buy: () => { const w = WEAR[tryOn]; deal({ name: w.name, price: w.price, html: thumb(w, vb) }, () => { st.own.push(w.id); st.wear[w.slot] = w.id; tryOn = null; save(); tell(); }, wardrobe); }, goal: () => { st.goal = tryOn; save(); fx('coin'); open('purse'); },
    };
    const lock = tryOn && !has(tryOn), foot = lock ? (q.price < 0 ? `<p class="small">هَدِيَّةٌ لِمَنْ يُنْهِي دَرْسَ «بَسْطَتِي»</p>` : `<div class="row">${btn('buy', `أَشْتَرِيهِ ${coin(1, 26)} ${AR(q.price)}`, 'go')}${st.coins < q.price ? btn('goal', 'أَدَّخِرُ لَهُ', 'soft') : ''}</div>`) : '';
    const keep = $('.pane', root || document)?.scrollTop, same = root?.dataset.slot === slot;
    frame(`<div class="parts">${SLOTS.map(([a, n]) => `<button data-a="slot:${a}" aria-pressed="${a === slot}">${n}</button>`).join('')}</div><div class="cards">${slot === 'head' || slot === 'extra' ? `<button class="card" data-a="none" aria-pressed="${!cur}"><span class="none"></span><b>بِلَا</b></button>` : ''}${list.map(w => `<button class="card ${has(w.id) ? '' : 'lock'}" data-a="wear:${w.id}" aria-pressed="${w.id === cur}">${thumb(w, vb)}<b>${w.name}</b>${has(w.id) ? '' : w.price < 0 ? '<i class="tag">هَدِيَّةٌ</i>' : `<i class="tag">${coin(1, 20)}${AR(w.price)}</i>`}</button>`).join('')}</div>`, `${avatarSVG(me, { lite: 1 })}<div class="foot">${foot}</div>`);
    root.dataset.slot = slot; if (keep && same) $('.pane', root).scrollTop = keep;
  }
  const PLAIN = { girl: { top: 'tee', bottom: 'pants' }, boy: { top: 'tee', bottom: 'pants' } };
  const thumb = (w, vb) => avatarSVG({ g: st.g, look: { ...st.look, glass: 'none' }, wear: { ...PLAIN[st.g], shoes: 'sneak', head: '', extra: '', [w.slot]: w.id }, dye: { tee: '#e9dcc4', pants: '#b9ac96', ...st.dye } }, { lite: 1, crop: vb });

  /* ================= buying: what I have, what it costs, what is left ================= */
  function deal(q, yes, backTo) {
    const ok = st.coins >= q.price, end = () => { if (backTo) backTo(); else close(); };
    act = { no: () => { fx('pop'); end(); }, yes: () => { if (!spend(q.price, q.name)) return; fx('win'); yes(); const t = line('bought'); end(); toast(t); say(t); } };
    const art = q.html || `<img src="${q.src || img(q.img)}" alt="">`;
    panel(`<div class="deal"><div class="what">${art}</div><h2>${q.name}</h2><div class="sum"><div><span>مَعِي</span><b>${AR(st.coins)}</b></div><i>−</i><div><span>الثَّمَنُ</span><b>${AR(q.price)}</b></div><i>=</i><div class="${ok ? 'res' : 'bad'}"><span>${ok ? 'يَبْقَى' : 'يَنْقُصُنِي'}</span><b>${AR(Math.abs(st.coins - q.price))}</b></div></div><div class="cs">${pile(q.price, 34)}</div>${sayBar(ok ? 'think' : 'poor')}<div class="row">${ok ? btn('yes', 'أَشْتَرِي', 'go') : ''}${btn('no', ok ? 'أُفَكِّرُ أَوَّلًا' : 'حَسَنًا', 'soft')}</div></div>`, 'pop'); if (!ok) { fx('no'); say(line('poor')); } else say(line('think'));
  }

  /* ================= wallet: spend, save, give ================= */
  function wallet() {
    tab = 'purse'; const g = WEAR[st.goal], total = st.coins + st.save, t0 = performance.now();
    act = {
      put: () => { if (st.coins < 5) { fx('no'); toast(line('poor')); say(line('poor')); return; } st.coins -= 5; st.save += 5; save(); tell(); fx('coin'); wallet(); toast(line('saved')); say(line('saved')); }, take: () => { if (st.save < 5) { fx('no'); return; } st.save -= 5; st.coins += 5; save(); tell(); fx('pop'); wallet(); },
      give: id => { if (performance.now() - t0 < 400) return; const q = GIVE.find(p => p.id === id), have = st.proj[id] || 0, n = Math.min(5, q.need - have); if (n <= 0) return; if (st.coins < n) { fx('no'); toast(line('poor')); say(line('poor')); return; } spend(n, 'صَدَقَةٌ: ' + q.name); st.proj[id] = have + n; st.given += n; save(); const full = st.proj[id] >= q.need, t = line(full ? 'project' : 'gave'); fx(full ? 'win' : 'coin'); tell(); wallet(); toast(t); say(t); },
      goalgo: () => { slot = g.slot; tryOn = g.id; wardrobe(); },
    };
    const keep = $('.jars', root || document) && $('.pane', root)?.scrollTop;
    frame(`<div class="jars"><section><h3>لِلْإِنْفَاقِ</h3><b class="num">${AR(st.coins)}</b>${pile(st.coins, 32, 16)}<p class="small">أَشْتَرِي بِهِ مَا أَحْتَاجُ إِلَيْهِ وَمَا أُحِبُّهُ</p></section>
      <section><h3>لِلِادِّخَارِ</h3><b class="num">${AR(st.save)}</b>${JAR}<div class="row">${btn('put', `أُدْخِلُ ${AR(5)}`, 'go sm')}${st.save ? btn('take', `أُخْرِجُ ${AR(5)}`, 'soft sm') : ''}</div>${g && !has(g.id) ? `<button class="goal" data-a="goalgo"><span>هَدَفِي: ${g.name}</span><progress max="${g.price}" value="${Math.min(g.price, total)}"></progress><b>${AR(Math.min(total, g.price))} / ${AR(g.price)}</b></button>` : ''}</section>
      <section><h3>لِلصَّدَقَةِ</h3><b class="num">${AR(st.given)}</b><p class="hadith">«مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ»<small>رَوَاهُ مُسْلِمٌ</small></p></section></div>
      <h3>نَبْنِي الْخَيْرَ فِي مَدِينَتِنَا</h3><div class="cards give">${GIVE.map(q => { const h = st.proj[q.id] || 0, f = h >= q.need; return `<div class="card">${pic(q.img)}<b>${q.name}</b><progress max="${q.need}" value="${h}"></progress>${f ? `<span class="ok">${I.ok} اِكْتَمَلَ</span>` : btn('give:' + q.id, `أَتَصَدَّقُ بِـ ${AR(Math.min(5, q.need - h))}`, 'go sm')}</div>`; }).join('')}</div>
      <h3>دَفْتَرِي</h3><ul class="log">${st.log.slice(0, 12).map(l => `<li class="${l.n > 0 ? 'in' : ''}"><span>${l.w}</span><b>${l.n > 0 ? '+' : '−'}${AR(Math.abs(l.n))}</b></li>`).join('')}</ul>`); if (keep) $('.pane', root).scrollTop = keep;
  }

  /* ================= lessons ================= */
  const LES = [['count', 'عُدَّ النُّقُودَ', 'أَجْمَعُ الْعُمْلَاتِ وَأَعْرِفُ كَمْ مَعِي'], ['pay', 'أَدْفَعُ الثَّمَنَ', 'أَخْتَارُ الْعُمْلَاتِ الصَّحِيحَةَ'], ['change', 'الْبَائِعُ الْأَمِينُ', 'أُعِيدُ الْبَاقِيَ إِلَى صَاحِبِهِ'], ['stall', 'بَسْطَتِي', 'التَّكْلِفَةُ وَالسِّعْرُ وَالرِّبْحُ'], ['need', 'أَيُّهُمَا أَنْفَعُ؟', 'مَا أَحْتَاجُ إِلَيْهِ وَمَا أُحِبُّهُ']];
  const lesIcon = { count: () => coin(5, 58) + coin(1, 50), pay: () => pic('p_apple') + coin(5, 46), change: () => coin(10, 54) + coin(1, 40), stall: () => CUP + LEMON(), need: () => pic('p_shoe1') + pic('p_cookie') };
  function lessons() { tab = 'learn'; act = { go: k => { fx('pop'); run(k); } }; frame(`<div class="cards les">${LES.map(([k, n, d]) => `<button class="card" data-a="go:${k}"><span class="pair">${lesIcon[k]()}</span><b>${n}</b><small>${d}</small><span class="lv">${[1, 2, 3].map(i => `<i class="${(st.lv[k] || 0) >= i ? 'on' : ''}"></i>`).join('')}</span></button>`).join('')}</div>`); }
  let R = null; const lvl = k => Math.min(2, Math.max(st.lv[k] || 0, window.Level?.hands || 0));
  const GOODS = [['تُفَّاحَةٌ', 'p_apple'], ['خُبْزٌ', 'p_loaf'], ['بُرْتُقَالَةٌ', 'p_orange'], ['كِتَابٌ', 's/zl_1_2'], ['كُرَةٌ', 's/sh_1_3'], ['دُمْيَةُ دُبٍّ', 's/sp_2_3'], ['فَانُوسٌ', 's/ms_2_1'], ['أَقْلَامٌ', 's/sp_6_3'], ['بُذُورٌ', 'p_seeds'], ['مَوْزٌ', 'p_banana']];
  function run(k) { R = { k, i: 0, n: k === 'stall' ? 1 : 5, miss: 0, order: mixup(ME_CHOICES.map((_, i) => i)) }; step(); }
  const shell = (h, key, t) => { frame(`<div class="lesson"><div class="dotsp">${R.n > 1 ? [...Array(R.n)].map((_, i) => `<i class="${i < R.i ? 'on' : i === R.i ? 'now' : ''}"></i>`).join('') : ''}</div>${sayBar(key, t)}${h}</div>`); R.ask = [key in ME_LINES ? key : '', t]; waitUp(); if (key in ME_LINES && R.said !== key) { R.said = key; say(line(key)); } };   /* a child who cannot read hears what to do */
  /* nothing touched for a while: the question is asked again, twice at most */
  let idleT = 0; function waitUp(n = 2) { clearTimeout(idleT); if (R && n) idleT = setTimeout(() => { if (!root || !R || !$('.lesson .sayb', root)) return; if (!R.lock && !saying() && !document.hidden) hint(...R.ask); waitUp(n - 1); }, 15000); }
  const step = () => R.i >= R.n ? finish() : ({ count: qCount, pay: qPay, change: qChange, stall: () => stall(0), need: qNeed })[R.k]();
  const next = (ms = 1300) => { const r = R, el = $('.lesson', root), go = () => { if (R !== r || !root || !el?.isConnected) return; r.lock = false; r.i++; step(); }; r.lock = true; r.i + 1 >= r.n || /need|change/.test(r.k) ? heardOut(go, ms) : setTimeout(go, ms); };
  const hint = (k, t) => { const s = t || line(k), p = $('.sayb', root); if (p) { p.querySelector('span').textContent = s; p.querySelector('button').dataset.a = 'say:' + (k || s); p.classList.remove('nudge'); void p.offsetWidth; p.classList.add('nudge'); } say(s); };
  const three = v => { const s = new Set([v]); while (s.size < 3) { const d = v + pickOff(); if (d >= 0) s.add(d); } return mixup([...s]); }, pickOff = () => [-5, -3, -2, -1, 1, 2, 3, 5][rnd(8)];
  function qCount() {
    const L = lvl('count'), cs = mixup(L === 0 ? Array(3 + rnd(6)).fill(1) : L === 1 ? [...Array(1 + rnd(2)).fill(5), ...Array(1 + rnd(4)).fill(1)] : [...Array(1 + rnd(3)).fill(10), ...Array(rnd(2)).fill(5), ...Array(1 + rnd(4)).fill(1)]), sum = cs.reduce((a, b) => a + b); let got = 0;
    act = { tap: (v, b) => { if (b.classList.contains('hit')) return; b.classList.add('hit'); got += +v; fx('coin'); $('.tot', root).textContent = AR(got); bumpTot(); }, ans: (v, b) => { if (R.lock) return; if (+v === sum) { b.classList.add('good'); fx('win'); hint('right'); next(); } else { R.miss++; b.disabled = true; fx('no'); hint('recount'); root.querySelectorAll('.hit').forEach(q => q.classList.remove('hit')); got = 0; $('.tot', root).textContent = AR(0); } } };
    shell(`<div class="field">${cs.map(v => `<button class="cb" data-a="tap:${v}" aria-label="${AR(v)}">${coin(v, 72)}</button>`).join('')}</div><b class="tot">${AR(0)}</b><div class="row">${three(sum).map(v => btn('ans:' + v, AR(v), 'big')).join('')}</div>`, 'count');
  }
  const bumpTot = () => { if (!still()) $('.tot', root)?.animate([{ scale: 1.45 }, { scale: 1 }], 280); };
  /* put exactly `want` on the table */
  function till(want, top, key, good = 'right') {
    let bad = 0; const on = [], kinds = want > 9 ? [10, 5, 1] : want > 4 ? [5, 1] : [1], sumOn = () => on.reduce((a, b) => a + b, 0);
    /* after two tries that did not fit, the coin to touch next is shown, one at a time */
    const show = () => { root.querySelectorAll('.lesson .row [data-a]').forEach(b => { b.style.outline = ''; }); if (bad < 2) return; const d = want - sumOn(), off = d < 0 || d > 0 && on.length > 15, i = off ? on.indexOf(d > 0 ? 1 : [10, 5, 1].find(v => v <= -d && on.includes(v)) || Math.min(...on)) : 0, b = $(`[data-a="${off ? 'off:' + i : d ? 'put:' + kinds.find(v => v <= d) : 'chk'}"]`, root); if (!b) return; b.style.outline = '5px solid #f2ab2e'; if (!still()) b.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 800, iterations: 3 }); };
    const draw = added => { const s = on.reduce((a, b) => a + b, 0); $('.table', root).innerHTML = on.map((v, i) => `<button class="cb${added && i === on.length - 1 ? ' drop' : ''}" data-a="off:${i}" aria-label="${AR(v)}">${coin(v, 60)}</button>`).join(''); $('.tot', root).textContent = AR(s); bumpTot(); show(); return s; };
    act = { put: v => { if (R.lock) return; if (on.length > 15) return fx('no'); on.push(+v); fx('coin'); draw(true); }, off: i => { if (!R.lock) { on.splice(i, 1); fx('pop'); draw(); } }, chk: () => { if (R.lock) return; const s = sumOn(); if (s === want) { bad = 0; draw(); fx('win'); hint(good); next(1500); } else { R.miss++; bad++; draw(); fx('no'); hint(s < want ? 'more' : 'less'); } } };
    shell(`${top}<div class="table" aria-live="polite"></div><b class="tot">${AR(0)}</b><div class="row">${kinds.map(v => `<button class="cb" data-a="put:${v}" aria-label="${AR(v)}">${coin(v, 72)}</button>`).join('')}${btn('chk', 'تَمَّ', 'go big')}</div>`, key);
  }
  function qPay() { const L = lvl('pay'), g = GOODS[rnd(10)], p = [2 + rnd(7), 6 + rnd(9), 11 + rnd(20)][L]; till(p, `<div class="sell">${pic(g[1])}<div><b>${g[0]}</b><span class="tag2">${coin(1, 30)}${AR(p)}</span></div></div>`, 'pay'); }
  function qChange() {
    const L = lvl('change'), g = GOODS[rnd(10)], paid = [5, 10, 20][L], p = 1 + rnd(paid - 1);
    if (R.i === 2) { act = { h: (v, b) => { if (R.lock) return; if (v === 'y') { b.classList.add('good'); fx('win'); hint('extraGood'); next(3200); } else { R.miss++; b.disabled = true; fx('no'); hint('extraBad'); } } }; const two = mixup([['y', 'نُعِيدُ الزَّائِدَ وَنُخْبِرُهُ'], ['n', 'نَأْخُذُهُ وَنَسْكُتُ']]); return shell(`<div class="sell">${pic('s/ok_1_2')}<div><span class="tag2">حَقُّنَا ${coin(1, 28)}${AR(p)}</span><span class="tag2">أَعْطَانَا ${coin(1, 28)}${AR(p + 2)}</span></div></div><div class="row">${two.map(q => btn('h:' + q[0], q[1])).join('')}</div>`, 'extra'); }
    till(paid - p, `<div class="sell">${pic(g[1])}<div><b>${g[0]}</b><span class="tag2">الثَّمَنُ ${coin(1, 28)}${AR(p)}</span><span class="tag2">دَفَعَ الزَّبُونُ ${coin(paid === 20 ? 10 : paid, 34)}${paid === 20 ? coin(10, 34) : ''}</span></div></div><div class="sum mini"><b>${AR(paid)}</b><i>−</i><b>${AR(p)}</b><i>=</i><b>؟</b></div>`, 'change');
  }
  function qNeed() { const q = ME_CHOICES[R.order[R.i]]; act = { h: (v, b) => { if (R.lock) return; if (v === 'a') { b.classList.add('good'); fx('win'); hint('', q.why); next(3600); } else { R.miss++; b.disabled = true; fx('no'); hint('', q.why); } } }; shell(`<div class="cards duo">${mixup([['a', q.a], ['b', q.b]]).map(([v, [n, p]]) => `<button class="card" data-a="h:${v}">${pic(p)}<b>${n}</b></button>`).join('')}</div>`, q.q, q.q); say(q.q); }
  /* a small lemonade stall: cost, honesty, fair price, profit or loss, nothing wasted */
  let B = null;
  function stall(s) {
    if (s === 0) { B = { hot: rnd(3) > 0 }; act = { n: v => { B.cups = +v; fx('coin'); stall(1); } }; return shell(`<div class="sell">${CUP}<div><span class="tag2">تَكْلِفَةُ الْكُوبِ ${coin(1, 34)}</span></div></div><div class="row">${[4, 10].map(v => `<button class="mb big" data-a="n:${v}">${AR(v)} أَكْوَابٍ<small>التَّكْلِفَةُ ${AR(v)}</small></button>`).join('')}</div>`, B.hot ? 'hot' : 'mild'); }
    if (s === 1) { act = { h: (v, b) => { if (v === 'y') { fx('win'); hint('lemonGood'); b.classList.add('good'); act = {}; { const r = R, el = root?.querySelector('.lesson'); heardOut(() => R === r && root && el?.isConnected && stall(2), 2600); } } else { R.miss++; b.disabled = true; fx('no'); hint('lemonBad'); } } }; return shell(`<div class="sell">${LEMON(1)}<p class="hadith">«مَنْ غَشَّنَا فَلَيْسَ مِنَّا»<small>رَوَاهُ مُسْلِمٌ</small></p></div><div class="row">${mixup([['y', 'نَرْمِيهَا وَنَعْصِرُ الطَّيِّبَ'], ['n', 'نَعْصِرُهَا وَلَا نُخْبِرُ أَحَدًا']]).map(q => btn('h:' + q[0], q[1])).join('')}</div>`, 'lemon'); }
    if (s === 2) { act = { p: v => { B.price = +v; fx('coin'); stall(3); } }; return shell(`<div class="sell">${CUP}<span class="tag2">التَّكْلِفَةُ ${coin(1, 34)}</span></div><div class="row">${[2, 3, 8].map(v => `<button class="mb big" data-a="p:${v}">${coin(v > 5 ? 5 : 1, 30)} ${AR(v)}</button>`).join('')}</div>`, 'price'); }
    if (s === 3) { const want = B.hot ? 10 : 4; B.sold = Math.min(B.cups, B.price > 5 ? 1 : want); B.got = B.sold * B.price; B.win = B.got - B.cups; act = { go: () => stall(4) }; const who = ['s/fr_sara_mum', 's/ok_1_2', 's/sh_6_3', 's/yh_4_1', 's/fr_sara_dad', 's/fr_maryam', 's/zl_1_1', 's/sh_1_1', 's/fr_sara', 's/lp_2_1']; shell(`<div class="queue">${who.slice(0, B.sold).map((n, i) => `<span style="animation-delay:${i * .22}s">${pic(n)}${coin(1, 26)}</span>`).join('')}</div><div class="sum"><div><span>أَكْوَابٌ بِيعَتْ</span><b>${AR(B.sold)}</b></div><i>×</i><div><span>السِّعْرُ</span><b>${AR(B.price)}</b></div><i>=</i><div class="res"><span>ثَمَنُ الْبَيْعِ</span><b>${AR(B.got)}</b></div></div><div class="row">${btn('go', 'نَحْسُبُ الرِّبْحَ', 'go')}</div>`, B.price > 5 ? 'dear' : 'fair'); const r = R; for (let i = 0; i < Math.min(6, B.sold); i++) setTimeout(() => R === r && $('.queue', root || document) && fx('coin'), 200 + i * 220); return; }
    if (s === 4) { const lose = B.win < 0; act = { ans: (v, b) => { if (R.lock) return; if (+v === B.win) { b.classList.add('good'); fx('win'); R.lock = true; hint(lose ? 'loss' : 'right'); { const r = R, el = root?.querySelector('.lesson'); heardOut(() => { if (R !== r || !root || !el?.isConnected) return; r.lock = false; B.cups > B.sold ? stall(5) : (R.i++, step()); }, 1900); } } else { R.miss++; b.disabled = true; fx('no'); hint('recount'); } } }; const o = new Set([B.win]); while (o.size < 3) o.add(B.win + pickOff()); return shell(`<div class="sum"><div><span>ثَمَنُ الْبَيْعِ</span><b>${AR(B.got)}</b></div><i>−</i><div><span>التَّكْلِفَةُ</span><b>${AR(B.cups)}</b></div><i>=</i><div class="res"><span>الرِّبْحُ</span><b>؟</b></div></div><div class="row">${mixup([...o]).map(v => btn('ans:' + v, v < 0 ? 'خَسَارَةٌ ' + AR(-v) : AR(v), 'big')).join('')}</div>`, 'profit'); }
    act = { go: () => { R.i++; step(); } }; shell(`<div class="sell">${CUP}<b class="tot">${AR(B.cups - B.sold)}</b>${pic('s/sh_1_2')}</div><div class="row">${btn('go', 'نُهْدِيهَا', 'go')}</div>`, 'left');
  }
  function finish() {
    const k = R.k, good = R.miss <= 1, t = today(); if (st.day !== t) { st.day = t; st.runs = {}; } const n = st.runs[k] = (st.runs[k] || 0) + 1, before = st.lv[k] || 0; if (good) st.lv[k] = Math.min(3, before + 1);
    const pay = n > 3 ? 1 : k === 'stall' ? 3 + Math.min(5, Math.max(0, Math.round(B.win / 4))) : good ? 6 : 4, medal = k === 'stall' && !st.own.includes('medal'); if (medal) st.own.push('medal'); save(); earn(pay, LES.find(l => l[0] === k)[1]); fx('win');
    act = { again: () => run(k), list: lessons, give: () => { open('purse'); $('.give', root)?.scrollIntoView(); } };
    frame(`<div class="lesson end">${avatarSVG(medal ? { ...st, wear: { ...st.wear, extra: 'medal' } } : st, { lite: 1, crop: 'bust', wave: 1 })}<h2>${line('done')}</h2><p class="got">${pile(pay, 46)}<b>+${AR(pay)}</b></p>${medal ? '<p>رَبِحْنَا وِسَامَ التَّاجِرِ الْأَمِينِ!</p>' : ''}<div class="row">${btn('again', 'مَرَّةً أُخْرَى', 'go')}${btn('give', 'أَتَصَدَّقُ مِنْهَا', 'soft')}${btn('list', 'كُلُّ الدُّرُوسِ', 'soft')}</div></div>`); say(line('done')); R = null;
  }

  /* ================= leaving: continue or start over ================= */
  const MINE = k => k !== 'friends_reports_v1' && (k === KEY || k === 'child_gender' || /^(friends_town|goodness_town|cooking_|princess_story|coloring_art_|friends_)/.test(k));
  function exit() {
    if (!st) return hello(); st.out = 1; save(); act = { go: () => { delete st.out; save(); fx('pop'); close(); }, over: sure };
    panel(`<div class="hello bye">${avatarSVG(st, { lite: 1, wave: 1 })}<div><h2>${line('bye')}</h2><p class="me-who">${nick()}</p>${btn('go', 'أُتَابِعُ', 'go big')}${btn('over', 'أَبْدَأُ مِنْ جَدِيدٍ', 'soft')}</div></div>`, 'full'); say(line('bye'));
  }
  function sure() {
    act = { no: exit }; panel(`<div class="hello bye">${avatarSVG(st, { lite: 1 })}<div><h2>أَبْدَأُ مِنْ جَدِيدٍ؟</h2>${sayBar('again')}${btn('no', 'لَا، أَرْجِعُ', 'go big')}<button class="mb hold" id="meHold"><span>أَضْغَطُ مُطَوَّلًا لِلْبَدْءِ مِنْ جَدِيدٍ</span></button></div></div>`, 'full'); say(line('again'));
    const h = $('#meHold'); let t; const off = () => { clearTimeout(t); h.classList.remove('on'); }; h.addEventListener('pointerdown', () => { clearTimeout(t); h.classList.add('on'); t = setTimeout(() => { if (root?.contains(h)) wipe(); }, 2500); });   /* a second finger, or a screen already left, must not wipe the game */ for (const e of ['pointerup', 'pointerleave', 'pointercancel']) h.addEventListener(e, off); h.addEventListener('contextmenu', e => e.preventDefault());
  }
  function wipe() { st = null; try { Object.keys(localStorage).filter(MINE).forEach(k => localStorage.removeItem(k)); } catch (e) {} dispatchEvent(new Event('me:wipe')); location.reload(); }

  /* call once when the page is ready; f runs when there is a child to play with */
  function boot(f) { if (st) { document.body.dataset.gender = st.g; paintChips(); f && f(); if (st.out && !inTown) exit(); } else { done = () => { document.body.dataset.gender = st.g; f && f(); }; hello(); } }
  return { keep, pref, setPref, volOK, hush: () => vo?.pause(), hail, setName, get name() { return nick(); }, mine: k => MINE(k), boot, mount, reload, inTown, open, exit, close, earn, spend, deal, say, coin, pile, AR, face, svg: o => st ? avatarSVG(st, o) : '', LINES: ME_LINES, CHOICES: ME_CHOICES, GIVE, get st() { return st; }, get g() { return st?.g || (localStorage.getItem('child_gender') === 'boy' ? 'boy' : 'girl'); }, get coins() { return st ? st.coins : 0; }, set coins(v) { if (st) { st.coins = v; save(); paintChips(); } }, get busy() { return !!root; }, built: id => { const q = GIVE.find(p => p.id === id); return !!st && (st.proj[id] || 0) >= q.need; } };
})();
window.Me = Me;
