/* The child's age and Arabic level, shared by the town, the kitchen and the stories. Set by the start game, moved by play, changed by a grown-up.
   lv: 0 listens and knows words by ear, 1 knows letters, 2 reads words, 3 reads sentences. null: not known yet, and then every game stays as it was. */
'use strict';
window.Level = (() => {
  const KEY = 'friends_level_v1', NAMES = ['يَسْمَعُ وَيَتَعَرَّفُ', 'يَعْرِفُ الْحُرُوفَ', 'يَقْرَأُ الْكَلِمَاتِ', 'يَقْرَأُ الْجُمَلَ'], AGES = [3, 4, 5, 6, 7, 8, 9, 10];
  const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; return { age: AGES.includes(o.age) ? o.age : null, lv: [0, 1, 2, 3].includes(o.lv) ? o.lv : null, asked: o.asked ? 1 : 0, ready: o.ready ? 1 : 0, wait: Number.isFinite(o.wait) ? o.wait : 0, log: Array.isArray(o.log) ? o.log.filter(x => Array.isArray(x) && NAMES[x[1]] && Number.isFinite(x[0])).slice(-12) : [] }; } catch (e) { return { age: null, lv: null, asked: 0, ready: 0, wait: 0, log: [] }; } };
  const set = o => { const was = read(), now = { ...was, ...o }; if (now.lv !== was.lv) { now.ready = now.wait = 0; if (now.lv != null) now.log = [...was.log, [Date.now(), now.lv]].slice(-12); } const s = JSON.stringify(now); try { window.Me ? Me.keep(KEY, s) : localStorage.setItem(KEY, s); } catch (e) {} };
  /* what a new kind of question starts from: 0 easy .. 2 hard */
  const SEED = [{ hear: .5, read: .1, first: .3, missing: .1, spell: .1, list: .1, order: .1 }, { hear: 1, read: .5, first: .9, missing: .5, spell: .5, list: .4, order: .3 }, { hear: 1.5, read: 1.1, first: 1.5, missing: 1, spell: 1, list: 1, order: .8 }, { hear: 1.8, read: 1.7, first: 1.8, missing: 1.6, spell: 1.5, list: 1.5, order: 1.5 }];
  /* when a level's questions have become easy the next one is offered, and the child says yes or not yet (then it waits for some more play).
     When the easier ones are still hard the level goes down without a word */
  const UP = [['hear', 'first'], ['read', 'missing'], ['spell', 'order']], DOWN = [null, ['first', .2], ['read', .35], ['order', .6]];
  function moved(skill) { const { lv, ready, wait } = read(); if (lv == null) return; if (wait > 0) set({ wait: wait - 1 }); else if (!ready && lv < 3 && UP[lv].every(k => skill(k) >= 1.5)) set({ ready: 1 }); if (DOWN[lv] && skill(DOWN[lv][0]) < DOWN[lv][1]) set({ lv: lv - 1 }); }
  return { NAMES, AGES, SEED, set, moved, get age() { return read().age; }, get lv() { return read().lv; }, get asked() { return read().asked; }, get ready() { return read().ready; }, get log() { return read().log; }, later() { set({ ready: 0, wait: 20 }); }, up() { set({ lv: Math.min(3, (read().lv ?? 0) + 1) }); },
    /* hands and counting follow the age: 0 small, 1 from seven, 2 from nine */
    get hands() { const a = read().age; return a == null || a < 7 ? 0 : a < 9 ? 1 : 2; } };
})();
