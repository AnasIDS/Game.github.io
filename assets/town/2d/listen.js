/* Listen first: the answers to a question stay closed until it has been heard to the end.
   A tap before that only wiggles the speaker: nothing is lost and nothing is counted. */
'use strict';
{
  const ANSWERS = '.replies .btn, #quiz button:not(.say), .qz .qo button';
  const GROUPS = '.replies, #quiz, .qz .qo';
  const seen = new WeakSet();
  /* the answers wake softly and one after another; meanwhile the speaker sends out rings, to say "listening" */
  document.head.insertAdjacentHTML('beforeend', `<style>
:where(.replies) .btn,:where(#quiz) button,:where(.qz .qo) button{transition:opacity .35s ease,transform .12s ease}
.lheard button:not(.say):nth-child(2){animation-delay:.09s!important}.lheard button:not(.say):nth-child(3){animation-delay:.18s!important}.lheard button:not(.say):nth-child(n+4){animation-delay:.27s!important}
.say.lhearing{position:relative}.say.lhearing::after{content:'';position:absolute;inset:-3px;border-radius:50%;border:4px solid rgba(242,171,46,.85);pointer-events:none;animation:lhear 1.15s ease-out infinite}
.say.lhearing.nudge{animation:nudge .5s}
@keyframes lhear{to{transform:scale(1.55);opacity:0}}
</style>`);
  const speaker = () => [...document.querySelectorAll('#aSay, #quiz .say, .qz ~ * .say, #sheet .say')].find(x => x.offsetParent);
  let shut = [], since = 0, quiet = 0, timer = 0;
  const open = () => { clearInterval(timer); timer = 0; const ready = shut.some(g => g.isConnected); for (const g of shut) { g.classList.remove('lwait'); g.classList.add('lheard'); } shut = []; document.querySelectorAll('.say.lhearing').forEach(s => s.classList.remove('lhearing')); if (ready) sfx.pop(); /* ready, go! */ };
  const tick = () => {
    const now = performance.now(); if (talking()) quiet = 0; else quiet ||= now;
    /* heard: some silence after the voice. Never shut for long, even if a recording fails */
    const heard = !S.on ? now - since > 700 : now - since > 900 && quiet && now - quiet > 450;
    if (heard || now - since > 15000 || !shut.some(g => g.isConnected)) open();
  };
  new MutationObserver(list => {
    if (!list.some(m => [...m.addedNodes].some(n => n.nodeType === 1))) return;   /* only new words: nothing new to hold shut */
    const fresh = [...document.querySelectorAll(GROUPS)].filter(g => !seen.has(g)); if (!fresh.length) return;
    for (const g of fresh) { seen.add(g); g.classList.add('lwait'); shut.push(g); }
    since = performance.now(); quiet = 0; timer ||= setInterval(tick, 120); speaker()?.classList.add('lhearing');
  }).observe(document.body, { childList: true, subtree: true });
  const hold = e => {
    const b = e.target.closest?.(ANSWERS); if (!b || !b.closest('.lwait')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const s = speaker();
    if (s) { s.classList.remove('nudge'); void s.offsetWidth; s.classList.add('nudge'); } if (e.type === 'pointerdown') sfx.pop();
  };
  addEventListener('pointerdown', hold, true); addEventListener('click', hold, true);
}
