/* Small comforts for the town: things that can be heard again, a star for a right answer, a happy hoopoe,
   and a Back button that closes what is open. Loaded after game.js. Nothing here records or splits speech. */
'use strict';
const heard = t => { const s = (t || '').trim(); if (s && recorded(s)) speak(s); };

/* a speaker that has no recording behind it looks faint */
const saidBy = b => (b.id === 'aSay' ? T?.q?.choicePrompt : b.id === 'qSay' ? b.parentNode.firstChild.data : b.id === 'lSay' ? $('#quiz>p span')?.textContent : b.dataset.say || '')?.trim();
const markSpeakers = () => document.querySelectorAll('.ic.say').forEach(b => { const t = saidBy(b); if (t) b.classList.toggle('mute', !recorded(t)); });
document.addEventListener('vo:silent', e => document.querySelectorAll('.ic.say').forEach(b => { if (saidBy(b) === e.detail) b.classList.add('mute'); }));

const speaker = (say, label = 'اِسْتِمَاعٌ') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ic say'; b.dataset.say = say; b.setAttribute('aria-label', label); b.innerHTML = svg('i-on'); return b; };

/* each answer of the kind choice has its own speaker */
function answerSpeakers() {
  document.querySelectorAll('.replies > .btn').forEach(btn => { const t = btn.textContent, row = document.createElement('div'); row.className = 'reply'; btn.before(row); row.append(btn, speaker(t)); });
}
/* the daily present can be heard again */
function giftSpeaker() { const p = $('#sheet .giftp .talk'); if (p && !p.nextElementSibling?.matches('.say')) p.after(speaker(p.textContent)); }
/* after two slips in a sentence, the whole sentence can be heard, always as one recording */
function offerWhole() { if (!A || $('#wholeSay') || !$('#spell') || !recorded(A.full)) return; const b = speaker(A.full); b.id = 'wholeSay'; $('#spell > p').append(b); }

let fresh = 0; const tidy = () => { fresh = 0; answerSpeakers(); giftSpeaker(); markSpeakers(); };
for (const id of ['#ui', '#sheet']) new MutationObserver(() => { if (!fresh) fresh = requestAnimationFrame(tidy); }).observe($(id), { childList: true, subtree: true });

/* a new round in a word game changes what is on the board; the board itself does not leave and come back */
const board = {}; new MutationObserver(() => { for (const id of ['quiz', 'spell']) { const e = document.getElementById(id); if (e && board[id] && board[id] !== e) e.classList.add('again'); board[id] = e; } }).observe($('#ui'), { childList: true });

/* tap a thing to hear it */
document.addEventListener('click', e => {
  const t = e.target.closest?.('button.ic.say[data-say]'); if (t) { const btn = t.parentNode.matches('.reply') ? t.parentNode.firstChild : null; btn?.classList.add('hot'); speak(t.dataset.say, () => btn?.classList.remove('hot')); if (btn) document.querySelectorAll('.replies .btn').forEach(x => x !== btn && x.classList.remove('hot')); return; }
  if (e.target.closest?.('button')) return;
  const at = s => e.target.closest?.(s);
  if (at('#quiz .bigw, #quiz .pic.big')) { if (Q?.d && (Q.kind !== 'read' || Q.lock)) heard(Q.d.w); return; } /* reading rounds stay silent until solved */
  const li = at('.lrow li[data-r]'); if (li) return heard(Q?.need?.[+li.dataset.r]?.d.w);
  if (at('#spell > p')) return heard(SENTENCE);
  const box = at('.letters i.ok, .ql i'); if (box) return heard(LNAME[box.textContent]);
  const li2 = at('.os li.ok'); if (li2) return heard(li2.textContent);
  const pic = at('.qa .qn > *'); if (pic && BOOK.game?.q && BOOK.game.k === 'count') { const m = BOOK.game; if (!pic.dataset.n) { m.counted = (m.counted || 0) + 1; pic.dataset.n = m.counted; } return heard(NUMS[pic.dataset.n]); }
  const wd = at('#win h2 span'); if (wd) return heard(wd.textContent);
  if (at('#ask .hero')) return readChoice();
  if (at('.page.place .hero')) return heard($('#qSay')?.parentNode.firstChild.data);
  const h = at('#win h2'); if (h) return heard(h.textContent);
  const g = at('.gifts figure'); if (g) return heard(g.textContent);
  if (at('#sheet .qa')) return heard(BOOK.game?.q?.said); if (at('#sheet .bq > b')) return heard(LNAME[BOOK.game?.l]); if (at('.lp .shapes')) return heard(LNAME[BOOK.l]);
  const h2 = at('#sheet .page h2, .stand>b'); if (h2) return heard(h2.textContent);
  const r = at('#ribbon p'); if (r && recorded(r.textContent)) { const s = r.textContent; line(s); speak(s); }
});

/* a right answer: a star flies to the dots and the hoopoe is pleased */
function cheerGuide() { const h = Guide.el; if (!h || CALM) return; h.classList.remove('yay'); void h.offsetWidth; h.classList.add('yay'); setTimeout(() => h.classList.remove('yay'), 900); }
function flyStar(from, to) {
  cheerGuide(); if (CALM || !to) return; const a = from?.getBoundingClientRect(), b = to.getBoundingClientRect(), x = a?.width ? a.x + a.width / 2 : innerWidth / 2, y = a?.width ? a.y + a.height / 2 : innerHeight * .55;
  const s = document.createElement('i'); s.className = 'fstar'; s.innerHTML = svg('i-star'); document.body.append(s);
  s.animate([{ transform: `translate(${x - 24}px,${y - 24}px) scale(.4)` }, { transform: `translate(${(x + b.x) / 2 - 24}px,${Math.min(y, b.y) + 40}px) scale(1.5) rotate(180deg)`, offset: .5 }, { transform: `translate(${b.x + b.width / 2 - 24}px,${b.y + b.height / 2 - 24}px) scale(.4) rotate(360deg)` }], { duration: 750, easing: 'ease-in-out', fill: 'both' });
  setTimeout(() => s.remove(), 800);
}
const wonPlain = won; won = (k, j) => { wonPlain(k, j); if (MAP.id !== 'city') didStep('help'); cheerGuide(); };   /* a friend helped in the jungle, the factories or by the sea counts for the journey too */

/* waiting a while in a word game: the speaker breathes, to say "press me" */
let still = performance.now(); addEventListener('pointerdown', () => { still = performance.now(); document.querySelectorAll('.nag').forEach(b => b.classList.remove('nag')); }, true);
setInterval(() => { if (talking()) still = performance.now(); if (document.hidden || performance.now() - still <= 10000) return; if (!Me.busy && $('#sheet').hidden) { if ($('#win')) $('#wMap')?.classList.add('nag'); else if ($('#ask') && !$('#ask .yes')) $('#aSay:not(.mute)')?.classList.add('nag'); else if ($('#spell')) { offerWhole(); $('#wholeSay')?.classList.add('nag'); } } if (mode === 'learn' && Q && !Q.lock) $('#lSay:not(.mute)')?.classList.add('nag'); if (BOOK.game?.t === 'qz') $('#sheet .bq .say:not(.mute)')?.classList.add('nag'); }, 1000);

/* the phone's Back button closes what is open; with nothing open it leaves the game as usual */
const openThing = () => !Me.st ? null : $('#rest') ? () => CLICK_LATE.bRestGo() : $('#chest') ? () => { if ($('#jEnd')) endChest(); } : $('#guest') ? () => guestGone() : mode === 'trip' ? () => {} : Me.busy ? () => Me.close() : FRAME ? closeFrame : !$('#sheet').hidden ? () => { closeSheet(); hush(); } : $('#night') ? () => { if ($('#night').classList.contains('zz')) CLICK_LATE.bWake(); else { $('#night').remove(); document.body.classList.remove('dim', 'treat'); hush(); } } : mode === 'learn' && Q?.back ? () => CLICK_LATE.bRevBack() : mode === 'task' || mode === 'learn' ? toCity : mode === 'home' && H.open ? () => deco(false) : null;
let guarded = false; const guard = () => { if (!guarded) { guarded = true; history.pushState({ town: 1 }, ''); } };
addEventListener('pointerup', guard, true);
addEventListener('popstate', () => { if (!guarded) return; guarded = false; const f = openThing(); if (f) { f(); guard(); } else history.back(); });
