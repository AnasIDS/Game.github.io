/* Listen first: the answers to a question stay closed until it has been heard to the end.
   A tap before that only wiggles the speaker: nothing is lost and nothing is counted. */
'use strict';
{
  const ANSWERS = '.replies .btn, #quiz button:not(.say), .qz .qo button';
  const GROUPS = '.replies, #quiz, .qz .qo';
  const seen = new WeakSet();
  let shut = [], since = 0, quiet = 0, timer = 0;
  const open = () => { clearInterval(timer); timer = 0; const ready = shut.some(g => g.isConnected); for (const g of shut) { g.classList.remove('lwait'); g.classList.add('lheard'); } shut = []; if (ready) sfx.pop(); /* ready, go! */ };
  const tick = () => {
    const now = performance.now(); if (talking()) quiet = 0; else quiet ||= now;
    /* heard: some silence after the voice. Never shut for long, even if a recording fails */
    const heard = !S.on ? now - since > 700 : now - since > 900 && quiet && now - quiet > 450;
    if (heard || now - since > 15000 || !shut.some(g => g.isConnected)) open();
  };
  new MutationObserver(() => {
    const fresh = [...document.querySelectorAll(GROUPS)].filter(g => !seen.has(g)); if (!fresh.length) return;
    for (const g of fresh) { seen.add(g); g.classList.add('lwait'); shut.push(g); }
    since = performance.now(); quiet = 0; timer ||= setInterval(tick, 120);
  }).observe(document.body, { childList: true, subtree: true });
  const hold = e => {
    const b = e.target.closest?.(ANSWERS); if (!b || !b.closest('.lwait')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const s = [...document.querySelectorAll('#aSay, #quiz .say, .qz ~ * .say, #sheet .say')].find(x => x.offsetParent);
    if (s) { s.classList.remove('nudge'); void s.offsetWidth; s.classList.add('nudge'); } if (e.type === 'pointerdown') sfx.pop();
  };
  addEventListener('pointerdown', hold, true); addEventListener('click', hold, true);
}
