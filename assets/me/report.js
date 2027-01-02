/* "Report a problem": a small flag on every screen. A report keeps where the child was and what was last
   said, so the spot can be found again. Reports stay on this device until a grown-up copies them out. */
'use strict';
(() => {
  const KEY = 'friends_reports_v1', heard = [];
  const note = o => { heard.unshift(o); heard.length = Math.min(heard.length, 3); };
  /* what was said: the words from the game's own voice functions, the file from the player */
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { const u = this.currentSrc || this.src || '', f = /^(data|blob):/.test(u) ? '' : u.split('/').slice(-2).join('/').split('?')[0]; if (/\.mp3$|^data:|^blob:/.test(this.src || '')) { if (heard[0] && !heard[0].file && Date.now() - heard[0].at < 1500) heard[0].file = f; else note({ text: '', file: f, at: Date.now() }); } return play.apply(this, arguments); };
  const listen = name => { const f = window[name]; if (typeof f === 'function') window[name] = function (t) { if (t) note({ text: String(t), file: '', at: Date.now() }); return f.apply(this, arguments); }; };

  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const put = L => { try { const v = JSON.stringify(L.slice(-100)); window.Me?.keep ? Me.keep(KEY, v) : localStorage.setItem(KEY, v); } catch (e) {} };
  const shown = e => e && !e.hidden && e.getClientRects().length;
  const title = s => { const e = document.querySelector(s); return shown(e) ? e.textContent.trim().replace(/\s+/g, ' ').slice(0, 60) : ''; };
  /* where the child is, in words a person can follow back */
  function where() {
    const frame = document.querySelector('#inside iframe'); try { if (frame?.contentWindow.reportContext) return frame.contentWindow.reportContext(); } catch (e) {}
    const at = [], page = location.pathname.split('/').pop() || 'index.html';
    try { if (page === 'town.html') {
      at.push('town', 'mode=' + mode); if (typeof MAP !== 'undefined') at.push('land=' + MAP.id); if (mode === 'home') at.push('room=' + H.id);
      if (T?.q) at.push('task=' + T.q.place, T.q.title || ''); if (Q?.k) at.push('lesson=' + Q.k, 'round=' + (Q.kind || ''), Q.d?.w || '');
      if (!document.querySelector('#sheet').hidden) at.push('window=' + (title('#sheet h2') || title('#sheet .bq span')));
    } else if (page === 'cooking.html') {
      at.push(typeof BAKERY !== 'undefined' && BAKERY ? 'bakery' : 'kitchen', 'stage=' + G.stage); if (G.stage !== 'home') at.push('dish=' + D().id); if (G.stage === 'cook') at.push('step=' + D().steps[G.si].action);
    } else {
      at.push('stories', 'screen=' + (document.body.dataset.screen || '')); if (document.body.dataset.screen === 'story') at.push('story=' + state.activeStoryId, 'page=' + (state.currentPageIdx + 1)); if (document.body.dataset.screen === 'story' && state.storyMode) at.push('mode=' + state.storyMode);
      const w = document.getElementById('wordPracticeModal'); if (w && !w.classList.contains('hidden')) at.push('writing=' + getCurrentPracticeData().word);
    } } catch (e) {}
    return { at: at.filter(Boolean).join(' | ') || page, url: page + location.search, said: heard.map(h => [h.text, h.file].filter(Boolean).join('  →  ')) };
  }
  window.reportContext = where;

  const KINDS = [
    ['voice-wrong', '🔊', 'النُّطْقُ غَيْرُ صَحِيحٍ', 'Voice: said wrongly'],
    ['voice-none', '🔇', 'لَا يُوجَدُ صَوْتٌ', 'Voice: no sound'],
    ['voice-other', '🗣️', 'الصَّوْتُ مُخْتَلِفٌ', 'Voice: a different voice'],
    ['voice-mismatch', '💬', 'الصَّوْتُ لَا يُطَابِقُ الْكِتَابَةَ', 'Voice does not match the words'],
    ['picture', '🖼️', 'مُشْكِلَةٌ فِي الصُّورَةِ', 'Picture problem'],
    ['stuck', '🧩', 'اللُّعْبَةُ لَا تَعْمَلُ', 'Game is stuck'],
    ['writing', '✏️', 'مُشْكِلَةٌ فِي الْكِتَابَةِ', 'Writing problem'],
    ['other', '❓', 'شَيْءٌ آخَرُ', 'Something else']];
  const label = k => KINDS.find(q => q[0] === k)?.[3] || k;
  const asText = () => get().map((r, i) => `${i + 1}. ${r.time} v${r.version} ${label(r.kind)}\n   screen: ${r.at}\n   page: ${r.url} (${r.child}, ${r.size})\n   last said: ${r.said.join(' / ') || '-'}`).join('\n\n');

  function start() {
    ['speak', 'speakOneInternal'].forEach(listen);
    if (self !== top) { try { if (parent.reportContext) return; } catch (e) {} }   /* inside the town, the town's flag is used */
    let version = ''; fetch('version.json', { cache: 'no-store' }).then(r => r.json()).then(v => { version = v.version; }).catch(() => {});
    const css = document.createElement('style'); css.textContent = `
#rpFlag{position:fixed;left:0;top:44%;z-index:2147483000;width:48px;height:48px;border:2px solid #4a2a1a;border-left:0;border-radius:0 14px 14px 0;background:#fff8e8;font-size:18px;opacity:.75;cursor:pointer;padding:0;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#rpFlag:active{width:64px;opacity:1;transition:width 1.2s linear}
body[data-mode=start] #rpFlag{display:none}
/* over a story the left edge is picture, stickers and brushes: the flag waits in the gap under the header */
/* in the town it waits under the menu button: lower down it lay on puzzle tiles, letters and hearts */
body[data-mode] #rpFlag{top:calc(env(safe-area-inset-top) + 78px)}
/* acted stories: the top corner is the one place without puzzle pieces or paints */
body:has(#s>#cover) #rpFlag,body:has(#inside iframe[src^="story-"]) #rpFlag{top:max(6px,env(safe-area-inset-top))}
body[data-page=stories] #rpFlag,body:has(#inside iframe[src^="index.html"]) #rpFlag{top:max(61px,calc(env(safe-area-inset-top) + 53px))}
#rpBox{position:fixed;inset:0;z-index:2147483001;background:rgba(40,20,8,.55);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;font-family:Marhey,'Tajawal',sans-serif}
#rpBox>div{background:#fff8e8;color:#4a2a1a;border:3px solid #4a2a1a;border-radius:22px;width:min(460px,100%);max-height:100%;overflow:auto;padding:16px;text-align:center}
#rpBox h2{margin:2px 0 10px;font-size:20px}
#rpBox button{font:inherit;color:inherit;border:2px solid #4a2a1a;border-radius:14px;background:#fff;padding:8px 10px;cursor:pointer}
#rpBox .k{display:flex;align-items:center;gap:10px;width:100%;margin:6px 0;text-align:right}#rpBox .k small{display:block;direction:ltr;text-align:right;opacity:.7;font-size:12px}#rpBox .k i{font-style:normal;font-size:22px}
#rpBox .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}
#rpBox li{list-style:none;border-bottom:1px solid #d9c9a8;padding:8px 0;direction:ltr;text-align:left;font-size:13px;overflow-wrap:anywhere}#rpBox ul{margin:0;padding:0}`; document.head.append(css);
    const flag = document.createElement('button'); flag.id = 'rpFlag'; flag.type = 'button'; flag.textContent = '🚩'; flag.title = 'Report a problem'; flag.setAttribute('aria-label', 'الْإِبْلَاغُ عَنْ مُشْكِلَةٍ'); document.body.append(flag);
    let ctx = null;
    const box = html => { document.getElementById('rpBox')?.remove(); const b = document.createElement('div'); b.id = 'rpBox'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.innerHTML = `<div>${html}</div>`; document.body.append(b); b.onclick = tap; return b; };
    const close = () => document.getElementById('rpBox')?.remove();
    const menu = () => box(`<h2>مَا الْمُشْكِلَةُ؟</h2>${KINDS.map(([k, i, ar, en]) => `<button class="k" data-rp="${k}"><i>${i}</i><span>${ar}<small>${en}</small></span></button>`).join('')}<div class="row"><button data-rp="list">الْقَائِمَةُ (${get().length})</button><button data-rp="x">إِغْلَاقٌ</button></div>`);
    function list(message) {
      sure = false; const L = get(); box(`<h2>الْبَلَاغَاتُ</h2><p>${message || ''}</p><ul></ul><div class="row">${L.length ? '<button data-rp="copy">نَسْخٌ</button><button data-rp="clear">حَذْفُ الْكُلِّ</button>' : ''}<button data-rp="menu">رُجُوعٌ</button><button data-rp="x">إِغْلَاقٌ</button></div>`);
      const ul = document.querySelector('#rpBox ul'); [...L].reverse().forEach(r => { const li = document.createElement('li'); li.style.whiteSpace = 'pre-line'; li.textContent = `${r.time} · ${label(r.kind)}\n${r.at}${r.said[0] ? '\n' + r.said[0] : ''}`; ul.append(li); });
    }
    let sure = false;
    function tap(e) {
      if (e.target.id === 'rpBox') return close(); const b = e.target.closest('[data-rp]'); if (!b) return; e.stopPropagation(); const k = b.dataset.rp;
      if (k === 'x') return close(); if (k === 'menu') return menu(); if (k === 'list') { sure = false; return list(); }
      if (k === 'copy') { const t = asText(); (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => list('نُسِخَتِ الْقَائِمَةُ ✓')).catch(() => { list(); const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'width:100%;height:140px;direction:ltr'; document.querySelector('#rpBox ul').before(a); a.select(); }); return; }
      if (k === 'clear') { if (!sure) { sure = true; b.textContent = 'نَعَمْ، اِحْذِفْ'; return; } put([]); return list(); }
      put([...get(), { kind: k, time: new Date().toLocaleString('en-CA', { hour12: false }), version, child: localStorage.getItem('child_gender') || 'girl', size: innerWidth + 'x' + innerHeight, ...ctx }]);
      const t = box('<h2>شُكْرًا! سَجَّلْنَا الْمُشْكِلَةَ ✓</h2>'); setTimeout(() => t.remove(), 1400);
    }
    /* held for a moment, so that a child's tap does not open it; a key opens it at once */
    let held = 0; const open = () => { ctx = where(); menu(); }, drop = () => clearTimeout(held);
    flag.onpointerdown = () => { drop(); held = setTimeout(open, 1200); }; flag.onpointerup = flag.onpointerleave = flag.onpointercancel = drop; flag.oncontextmenu = e => e.preventDefault();
    flag.onclick = e => { if (e.detail === 0) open(); };
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
