/* Stars for saying a story word. Off until a grown-up turns it on, because the browser sends the
   child's voice to its maker to be recognised. It never marks anything wrong: trying earns a star. */
'use strict';
(() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, record = window.toggleWordRecording;
  if (!SR || !record) return;
  const bare = t => String(t).replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A ]/g, '').trim();
  const noAl = w => w.replace(/^ال/, '');
  /* one letter added, dropped or changed */
  const near = (a, b) => {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    return [[1, 1], [1, 0], [0, 1]].some(([x, y]) => a.slice(i + x) === b.slice(i + y));
  };
  const score = (heard, want) => {
    const said = heard.flatMap(h => [bare(h), ...bare(h).split(' ')]).map(noAl), w = noAl(bare(want));
    return said.includes(w) ? 3 : w.length > 2 && said.some(s => near(s, w)) ? 2 : 1;
  };

  const css = document.createElement('style');
  css.textContent = '#sayStars{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:9999;font-size:64px;pointer-events:none;white-space:nowrap;direction:rtl;animation:saystars 2.4s ease forwards}#sayStars i{font-style:normal;opacity:.25;filter:grayscale(1)}@keyframes saystars{0%{scale:.3;opacity:0}15%{scale:1.15;opacity:1}25%,80%{scale:1;opacity:1}100%{opacity:0}}#sayStars img{animation:saystar .5s cubic-bezier(.3,1.8,.5,1) backwards}#sayStars img:nth-child(1){animation-delay:.2s}#sayStars img:nth-child(2){animation-delay:.42s}#sayStars img:nth-child(3){animation-delay:.64s}@keyframes saystar{from{scale:0;rotate:-90deg;opacity:0}}html.calm #sayStars,html.calm #sayStars img{animation:none!important}@media(prefers-reduced-motion:reduce){#sayStars,#sayStars img{animation:none!important}}';
  document.head.append(css);
  function show(n) {
    document.getElementById('sayStars')?.remove();
    const e = document.createElement('div'); e.id = 'sayStars'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', '⭐'.repeat(n));
    e.innerHTML = [1, 2, 3].map(k => `<img alt="" style="width:1.15em;height:1.15em" src="assets/drawings/art/${k <= n ? 'star' : 'star_off'}.webp">`).join('');
    document.body.append(e); setTimeout(() => e.remove(), 2500);
  }

  let ear = null, timer = 0;
  const shut = () => { clearTimeout(timer); try { ear?.stop(); } catch (e) {} };
  window.stopEar = shut;
  function listen() {
    const want = getCurrentPracticeData().word; if (!want) return;
    const r = new SR(), heard = [];
    r.lang = 'ar-SA'; r.maxAlternatives = 5; r.interimResults = false;
    r.onresult = ev => { for (const res of ev.results) for (const alt of res) heard.push(alt.transcript); };
    r.onerror = () => {};
    r.onend = () => {
      if (ear !== r) return; ear = null; clearTimeout(timer);
      const open = !document.getElementById('wordPracticeModal').classList.contains('hidden');
      if (heard.length && open && getCurrentPracticeData().word === want) show(score(heard, want));
    };
    try { r.start(); ear = r; timer = setTimeout(shut, 5000); } catch (e) {}
  }

  window.toggleWordRecording = function () {
    const stopping = state.activeRecorder && state.activeRecorder.state === 'recording';
    if (stopping) shut(); else if (Me.pref.sayStars && !ear) listen();
    return record.apply(this, arguments);
  };
})();
