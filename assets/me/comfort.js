/* Phone and tablet comfort, shared by the town, the kitchen and the stories. */
'use strict';
(() => {
  /* a long press is part of playing: no pop-up menus, except in boxes a grown-up types in. Two quick taps are two taps, not a zoom */
  const typing = e => e.target.closest?.('input,textarea,select');
  addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });
  const css = document.createElement('style'); css.textContent = 'html{touch-action:manipulation}body,body *:not(input):not(textarea){-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}'; document.head.append(css);

  /* the screen stays awake while someone is playing, and may sleep after five quiet minutes */
  let lock = null, asking = false, last = Date.now();
  const let_go = () => { lock?.release().catch(() => {}); lock = null; };
  async function hold() { if (lock || asking || document.hidden || !navigator.wakeLock) return; asking = true; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) {} asking = false; }
  addEventListener('pointerdown', () => { last = Date.now(); hold(); }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last < 300000) hold(); });
  setInterval(() => { if (lock && Date.now() - last > 300000) let_go(); }, 30000);

  /* nothing keeps talking once the game is put away */
  const playing = new Set(), known = new WeakSet(), P = HTMLMediaElement.prototype, play = P.play;
  P.play = function () { playing.add(this); if (!known.has(this)) { known.add(this); for (const e of ['ended', 'pause', 'error']) this.addEventListener(e, () => playing.delete(this)); } return play.apply(this, arguments); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) return; playing.forEach(a => a.pause()); playing.clear(); window.speechSynthesis?.cancel(); });
})();
addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });
