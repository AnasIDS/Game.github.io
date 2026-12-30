/* The eight cooking steps. Each factory gets (step, food) and returns:
   p 0..1 progress, q 0..1 quality, update(dt), draw(t), down/move/up(pt),
   hint(t) -> demo hand position, auto(dt) -> does the step for the child (help).
   `food` lasts for the whole dish, so toppings stay on through to baking. */
'use strict';
const PTR = { x: 0, y: 420, down: false, ox: 0, oy: 0 };
const CUTK = { carrot: 'carrot', tomato: 'tomato', pepper: 'pepper', cheese: 'cheese', olive: 'olive', scallion: 'scallion', date: 'date' };
const bare = id => id.replace(/\d/g, '');
/* angle covered while circling a point on a tilted (elliptical) surface */
const sweep = (v, a, b) => { const f = q => Math.atan2((q.y - v.cy) / v.ry, (q.x - v.cx) / v.rx); let d = f(b) - f(a); if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const inside = (v, q, k = 1) => hypot((q.x - v.cx) / v.rx, (q.y - v.cy) / v.ry) <= k;
const toRim = (v, q, k = .72) => { const x = (q.x - v.cx) / v.rx, y = (q.y - v.cy) / v.ry, r = hypot(x, y) || 1, m = min(r, k) / r; return { x: v.cx + x * m * v.rx, y: v.cy + y * m * v.ry }; };

/* call twice: behind the pan, then again with front=true so flames lick over its base */
function stove(x, y, w, t, heat = 1, front = false) {
  if (!front) { shadow(x, y + 22, w * .66, w * .2, .4); spr('tool_burner', x, y + 6, w * 1.12); }
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * TAU; if ((sin(a) > .1) !== front) continue;
    const X = x + cos(a) * w * .43, Y = y + 14 + sin(a) * w * .122, f = heat * (40 + 10 * sin(t * 13 + i * 2.1) + 6 * sin(t * 23 + i * 5.3)), lean = cos(a) * 9 + sin(t * 9 + i) * 3;
    for (const [k, r, cols] of [[1, 12, ['rgba(38,92,214,.95)', 'rgba(64,150,240,.8)', 'rgba(255,176,84,0)']], [.62, 6.5, ['rgba(150,215,255,.95)', 'rgba(205,240,255,.9)', 'rgba(255,255,255,0)']]]) {
      const h = f * k, g = c.createLinearGradient(0, Y + 4, 0, Y - h); g.addColorStop(0, cols[0]); g.addColorStop(.5, cols[1]); g.addColorStop(1, cols[2]);
      c.beginPath(); c.moveTo(X - r * .6, Y + 3); c.bezierCurveTo(X - r * 1.35, Y - h * .35, X - r * .4 + lean, Y - h * .7, X + lean, Y - h); c.bezierCurveTo(X + r * .4 + lean, Y - h * .7, X + r * 1.35, Y - h * .35, X + r * .6, Y + 3); c.quadraticCurveTo(X, Y + 8, X - r * .6, Y + 3); c.fillStyle = g; c.fill();
    }
  }
  c.restore();
}

const STEP = {
  /* wash: rub each muddy spot away under the spray */
  wash(st, food) {
    const v = vessel('tool_colander', 0, 455, 660);
    const veg = food.dish.ingredients.map((g, i) => ({ id: bare(g.id), x: [-138, 0, 140][i], y: [290, 312, 292][i], w: [215, 185, 180][i], rot: [-.1, 0, .12][i], j: 0 }));
    const mud = veg.flatMap((g, i) => [[-.2, -.12], [.18, -.2], [-.02, .12], [.23, .1], [0, -.3], [-.18, .24]].slice(0, 4 + (food.lvl || 0)).map(([a, b]) => ({ g, x: g.x + a * g.w + (i ? 0 : 6), y: g.y + b * g.w, r: rnd(19, 27), a: 1, seed: rnd(0, 6) })));
    let noz = null; const m = { p: 0, q: 1,
      rub(x, y, dt) { for (const s of mud) if (s.a > 0 && hypot(s.x - x, s.y - y) < 74) { s.a -= dt * 2.6; s.g.j = 1; if (s.a <= 0) { sfx.tick(mud.filter(q => q.a <= 0).length - 1); burst(s.x, s.y, 6, { col: ['#fff', '#bfeaff'], s: 13, v: 230 }); if (mud.every(q => q.g !== s.g || q.a <= 0)) { burst(s.g.x, s.g.y, 14); s.g.j = 2.5; } } } m.p = 1 - mud.reduce((n, s) => n + max(0, s.a), 0) / mud.length; if (mud.every(s => s.a <= 0)) m.p = 1; },
      spray(x, y, dt) { noz = { x, y, t: .12 }; amb('water', .75); for (let i = 0; i < 3; i++) add({ k: 'drop', x: x + rnd(-30, 30), y: y - rnd(60, 95), vx: rnd(-30, 30), vy: rnd(300, 480), life: .24, s: rnd(5, 9), col: 'rgba(170,225,245,.95)' }); if (random() < .35) add({ k: 'bub', x: x + rnd(-45, 45), y: y + rnd(-10, 30), vx: rnd(-40, 40), vy: rnd(-90, -30), life: rnd(.6, 1.3), s: rnd(6, 17) }); m.rub(x, y, dt); },
      down(q) { m.spray(q.x, q.y, .15); },
      update(dt) { for (const g of veg) g.j = max(0, g.j - dt * 4); if (noz && (noz.t -= dt) < 0) noz = null; if (PTR.down) m.spray(PTR.x, PTR.y, dt); },
      draw(t) {
        shadow(0, 640, 300, 60); spr(v.n, v.x, v.y, v.w);
        inVesselTop(v, () => { for (const g of veg) { spr('ing_' + g.id, g.x + sin(t * 40) * g.j * 3, g.y, g.w, { rot: g.rot }); } });
        for (const s of mud) if (s.a > 0) spr('mud', s.x, s.y, s.r * 3, { a: min(1, s.a), rot: s.seed * .25 - .75 });
        const x = noz ? noz.x : 40 + sin(t) * 10, y = noz ? noz.y : 165;
        c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 44, y - 204); c.bezierCurveTo(x + 86, y - 262, 330, y - 290, 330, V.T - 20);
        for (const [w, col, dx] of [[32, '#4a2a1a', 0], [25, '#94621c', 0], [18, '#d9a040', -2], [8, '#ffe9a8', -5]]) { c.save(); c.translate(dx, 0); c.lineWidth = w; c.strokeStyle = col; c.stroke(); c.restore(); }
        c.save(); c.lineCap = 'butt'; c.setLineDash([3, 9]); c.lineWidth = 24; c.strokeStyle = 'rgba(74,42,16,.5)'; c.stroke(); c.restore();
        spr('tool_tap', x, y - 78, 118, { ax: .45, ay: .86 });
      },
      hint(t) { const s = mud.find(s => s.a > 0); return s && { x: s.x + sin(t * 6) * 28, y: s.y + cos(t * 6) * 12, down: true }; },
      auto(dt) { const s = mud.find(s => s.a > 0); if (s) m.spray(s.x, s.y, dt * 1.4); } };
    return m;
  },

  /* chop: tap or slice on the dotted lines */
  chop(st, food) {
    const ROT = { carrot: .84, scallion: .5 }, W = { carrot: 460, tomato: 300, pepper: 270, cheese: 350, olive: 350, scallion: 420, date: 350 };
    const ids = st.chopIds.map(bare); let n = 0, cur, knife = { x: 60, y: 0, rest: 1 }, wait = .35, bowl = [], flash = 0; const Y = 395;
    const load = () => {
      const id = ids[n], i = IMG['ing_' + id], w = W[id], h = w * i.height / i.width, r = ROT[id] || 0, bw = abs(cos(r)) * w + abs(sin(r)) * h, bh = abs(sin(r)) * w + abs(cos(r)) * h;
      const o = document.createElement('canvas'); o.width = bw * 2.4; o.height = bh * 2.4; const p = o.getContext('2d'); p.scale(2.4, 2.4); p.translate(bw / 2, bh / 2); p.rotate(r); p.drawImage(i, -w / 2, -h / 2, w, h);
      cur = { id, o, w: bw, h: bh, cuts: (food.lvl > 1 ? [-.3, -.15, 0, .15, .3] : [-.27, -.09, .09, .27]).map(x => ({ x: x * bw, done: false, gap: 0 })), t: 0, out: 0 };
    };
    load();
    const K = food.lvl > 1 ? 5 : 4, total = ids.length * K; let acc = [];
    const near = x => cur.cuts.filter(k => !k.done).sort((a, b) => abs(a.x - x) - abs(b.x - x))[0];
    const m = { p: 0, q: 1,
      cut(k, d) { k.done = true; knife = { x: k.x, y: 1, rest: 0 }; sfx.chop(); shake(6); const good = d < 22; acc.push(good ? 1 : d < 48 ? .85 : .6); if (good) { sfx.tick(acc.length); say2(pick(['مُمْتَازٌ!', 'رَائِعٌ!']), k.x, Y - 170, '#2c8780'); } burst(k.x, Y, 8, { k: 'pc', col: CUTK[cur.id], s: 26, v: 260 }); if (cur.cuts.every(q => q.done)) { cur.out = .001; } m.q = acc.reduce((a, b) => a + b) / acc.length; },
      down(q) { if (wait > 0 || cur.out) return; const k = near(q.x); if (k && abs(k.x - q.x) < 62 && abs(q.y - Y) < 240) m.cut(k, abs(k.x - q.x)); else { knife = { x: q.x, y: 1, rest: 0 }; sfx.pop(); flash = .5; } },
      move(q) { if (!PTR.down || wait > 0 || cur.out) return; for (const k of cur.cuts) if (!k.done && abs(q.x - k.x) < 40 && abs(q.y - PTR.oy) > 70 && abs(q.y - Y) < 210) { m.cut(k, abs(q.x - k.x)); PTR.oy = q.y; break; } },
      update(dt) {
        wait -= dt; flash = max(0, flash - dt); cur.t += dt; knife.y = max(0, knife.y - dt * 6); if (PTR.down && !cur.out) knife.x = lerp(knife.x, PTR.x, .4);
        for (const k of cur.cuts) k.gap = lerp(k.gap, k.done ? 1 : 0, min(1, dt * 12));
        if (cur.out) { const was = cur.out; cur.out += dt; if (was < .5 && cur.out >= .5) { for (let i = 0; i < 9; i++) bowl.push({ k: CUTK[cur.id], x: rnd(-.7, .7), y: rnd(-.6, .5), r: rnd(0, 6), s: rnd(38, 50), t: -i * .05 }); sfx.tumble(); } if (cur.out > 1.1) { if (n < ids.length - 1) { n++; load(); wait = .3; } else m.p = 1; } }
        for (const b of bowl) b.t += dt * 2.6;
        if (m.p < 1) m.p = min(.99, (n * K + cur.cuts.filter(k => k.done).length) / total);
      },
      draw(t) {
        shadow(0, 540, 400, 100); spr('tool_board', 0, 420, 760);
        const v = vessel('tool_bowl', 285, 660, 220); shadow(285, 725, 120, 30); spr(v.n, v.x, v.y, v.w);
        inVessel(v, () => { for (const b of bowl) if (b.t >= 1) drawPiece(b.k, v.cx + b.x * v.rx, v.cy + 8 + b.y * v.ry, b.s, b.r); });
        const a = back(cur.t * 2.6) , fade = 1 - clamp((cur.out - .35) * 5); shadow(0, Y + cur.h * .4, cur.w * .5 * a, 32, .3 * fade);
        const cuts = [-cur.w / 2, ...cur.cuts.map(k => k.x), cur.w / 2], open = cur.cuts.map(k => k.gap);
        c.save(); c.globalAlpha = fade; c.translate(0, Y - (1 - clamp(cur.t * 4)) * 160); c.scale(a, a);
        for (let i = 0; i < cuts.length - 1; i++) { let dx = 0; for (let j = 0; j < open.length; j++) dx += (j < i ? 1 : -1) * open[j] * 15; const x0 = cuts[i], x1 = cuts[i + 1], rot = (i - (cuts.length - 2) / 2) * .05 * (open[min(i, open.length - 1)] || 0); c.save(); c.translate(dx + (x0 + x1) / 2, 0); c.rotate(rot); c.drawImage(cur.o, (x0 + cur.w / 2) * 2.4, 0, (x1 - x0) * 2.4, cur.o.height, -(x1 - x0) / 2, -cur.h / 2, x1 - x0, cur.h); c.restore(); }
        c.restore();
        if (!cur.out && cur.t > .4) for (const k of cur.cuts) if (!k.done) { const nx = near(PTR.down ? PTR.x : -999) === k; c.save(); c.setLineDash([15, 13]); c.lineDashOffset = -t * 30; c.lineCap = 'round'; c.beginPath(); c.moveTo(k.x, Y - cur.h * .5 - 22); c.lineTo(k.x, Y + cur.h * .5 + 22); c.lineWidth = (nx ? 14 : 10) + (nx && flash > 0 ? 10 : 0); c.strokeStyle = 'rgba(74,43,26,.55)'; c.stroke(); c.lineWidth = nx ? 8 : 5; c.strokeStyle = nx ? '#ffd84a' : '#fff'; c.stroke(); c.restore(); }
        for (const b of bowl) if (b.t > 0 && b.t < 1) drawPiece(b.k, lerp(b.x * 180, v.cx, b.t), lerp(Y, v.cy, b.t) - sin(b.t * PI) * 170, b.s, b.r + b.t * 6);
        const dip = sin(knife.y * PI), idle = PTR.down || knife.y > 0; spr('tool_knife', idle ? knife.x : 300, idle ? Y + 118 - dip * 26 : 300, 330, { rot: -.81 + (idle ? 0 : .5), ax: .5, ay: .5 });
      },
      hint(t) { const k = !cur.out && cur.cuts.find(k => !k.done); return k && { x: k.x, y: Y - 40 + (t % 1.2) * 90, down: t % 1.2 > .3 }; },
      auto() { if (wait <= 0 && !cur.out && knife.y <= .1) { const k = cur.cuts.find(k => !k.done); if (k) m.cut(k, 10); } } };
    return m;
  },

  /* roll: push the pin up and down until the dough is wide */
  roll(st, food) {
    let lastX = null, y = 300, x = 0, wide = 0, spin = 0, dust = Array.from({ length: 60 }, () => [rnd(-1, 1), rnd(-1, 1), rnd(3, 11)]);
    const m = { p: 0, q: 1,
      push(dy) { if (y > 240 && y < 600) m.p = min(1, m.p + abs(dy) / (2600 + (food.lvl || 0) * 600)); spin += dy * .02; wide = dy > 0 ? 1 : -1; if (abs(dy) > 2) { amb('roll', clamp(abs(dy) / 14, .25, .9), clamp(.8 + abs(dy) / 60, .8, 1.25)); if (random() < .3) add({ x: x + rnd(-200, 200), y: y + 20, vx: rnd(-60, 60), vy: rnd(-90, -20), g: 200, life: .6, s: rnd(3, 7), col: 'rgba(255,250,235,.8)' }); } },
      move(q) { if (!PTR.down) return; const ny = clamp(q.y, 230, 610), d = ny - y; y = ny; x = clamp(q.x, -90, 90) * .5; m.push(d); if (lastX !== null && y > 240 && y < 600) m.p = min(1, m.p + abs(q.x - lastX) * .4 / (2600 + (food.lvl || 0) * 600)); lastX = q.x; },
      down(q) { y = clamp(q.y, 230, 610); lastX = q.x; },
      update() {},
      draw(t) {
        c.fillStyle = 'rgba(255,250,238,.75)'; for (const d of dust) { ell(d[0] * 350, 420 + d[1] * 215, d[2], d[2] * .6); c.fill(); }
        glow(0, 420, 330, '255,250,235', .5);
        const e = ease(m.p), r = lerp(130, 275, e), k = clamp(m.p * 3.2);
        if (k > 0) { c.save(); c.globalAlpha = k; dough(0, 420, r, [], 0); c.restore(); }
        if (k < 1) { shadow(0, 495, 170, 50, .3 * (1 - k)); spr('ing_dough', 0, 400 + k * 30, 330 + k * 70, { a: 1 - k, sy: 1 - k * .35 }); }
        shadow(x, y + 38, 330, 30, .3);
        spr('tool_pin', x, y, 520, { rot: .695 + sin(spin) * .006, sy: 1 });
      },
      hint(t) { return { x: 30, y: 420 + sin(t * 3.4) * 130, down: true }; },
      auto(dt) { const ny = 420 + sin(performance.now() / 160) * 140; m.push(clamp(ny - y, -40, 40) + (ny > y ? 1 : -1) * dt * 700); y = ny; } };
    return m;
  },

  /* pour: hold to tilt, let go at the golden line. On dough it drizzles instead. */
  pour(st, food) {
    if (st.target === 'dough') return STEP.season(st, food, 'oil');
    const pot = st.target === 'pot', v = pot ? vessel('tool_tin', 30, 510, 610) : vessel('tool_bowl', 30, 500, 520), lo = .7 + (food.lvl || 0) * .02, hi = .88 - (food.lvl || 0) * .015;
    let told = false, l = 0, tilt = 0, on = false, held = false, wob = 0, end = 0; const bits = floats(food.dish, 14), edge = mix(st.pour, '#fff0c0', .5);
    const m = { p: 0, q: 1,
      down() { held = true; }, up() { held = false; if (l >= lo) m.stop(); },
      stop() { if (end) return; end = .001; m.q = l <= hi ? 1 : .7; if (l <= hi) { sfx.ding(); sfx.splash(); say2('مُمْتَازٌ!', v.cx, v.cy - 150, '#2c8780'); burst(v.cx, v.cy, 16); } else { sfx.splash(); shake(5); for (let i = 0; i < 12; i++) add({ k: 'drop', x: v.cx + rnd(-v.rx, v.rx), y: v.cy - 20, vx: rnd(-140, 140), vy: rnd(-330, -160), g: 800, life: .6, s: rnd(5, 10), col: st.pour }); } },
      update(dt) {
        on = held && !end; tilt = lerp(tilt, on ? 1 : 0, min(1, dt * 7));
        if (l >= lo && !told) { told = true; sfx.tick(4); sfx.tick(6); }   /* time to let go */
        if (tilt > .7 && !end) { l = min(1, l + dt * (.25 + (food.lvl || 0) * .025)); wob = 1; amb('pour', .8, .82 + l * .5); if (random() < .4) add({ k: 'drop', x: v.cx + rnd(-25, 25), y: v.cy + (1 - l) * v.ry * .6, vx: rnd(-90, 90), vy: rnd(-180, -70), g: 700, life: .35, s: rnd(4, 8), col: st.pour }); if (l >= 1) m.stop(); }
        wob = max(0, wob - dt * 1.4); if (end) end += dt; m.p = end > .8 ? 1 : min(.99, l / lo * .95);
      },
      draw(t) {
        if (pot) stove(v.x, 650, 520, t, .8); else shadow(v.x, 690, 260, 60); spr(v.n, v.x, v.y, v.w); if (pot) stove(v.x, 650, 520, t, .8, true);
        if (!pot) inVessel(v, () => { const X = v.cx, Y = v.cy + v.ry * .3, g = c.createRadialGradient(X - 50, Y - 34, 10, X, Y, v.rx * .9); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#fbf4e4'); g.addColorStop(1, '#dcc8a2'); c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, q = 1 + .03 * sin(a * 5) + .02 * sin(a * 9 + 1); c.lineTo(X + cos(a) * v.rx * .86 * q, Y + sin(a) * v.ry * .72 * q); } c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(160,128,85,.45)'; c.stroke(); drawBits(bits, { x: v.cx, y: v.cy + 40, rx: v.rx * .6, ry: v.ry * .5 }, t, 0); });
        if (l > .01) { const e = liquid(v, l * .95, st.pour, edge); if (wob) inVessel(v, () => { for (let i = 0; i < 3; i++) { const f = (t * 1.6 + i / 3) % 1; ell(v.cx, e.y, e.rx * f * .7, e.ry * f * .7); c.strokeStyle = `rgba(255,255,255,${(1 - f) * .5 * wob})`; c.lineWidth = 5; c.stroke(); } }); if (pot) inVessel(v, () => drawBits(bits, e, t, 0)); }
        else if (pot) inVessel(v, () => drawBits(bits, { x: v.cx, y: v.cy + 45, rx: v.rx * .75, ry: v.ry * .55 }, t, 0));
        const px = 265, py = 150, rot = -tilt * .95; if (tilt > .7 && !end) { const sx = px - 118 * cos(rot) + 128 * sin(rot) , sy = py - 118 * sin(rot) - 128 * cos(rot) + 20, ey = v.cy + (1 - l) * v.ry * .6; c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx - 60, sy + 20, v.cx, sy + 90, v.cx, ey); c.lineCap = 'round'; c.lineWidth = 30 + sin(t * 30) * 2; c.strokeStyle = mix(st.pour, '#5a2c08', .25); c.stroke(); c.lineWidth = 24; c.strokeStyle = st.pour; c.stroke(); c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke(); }
        spr('tool_pitcher', px, py, 290, { rot });
        gauge(-335, 300, l, lo, hi, st.pour, t); if (l >= lo && l <= hi && !end) { c.save(); c.globalAlpha = .5 + .5 * sin(t * 8); rr(-376, 290, 82, 350, 41); c.lineWidth = 9; c.strokeStyle = '#ffd84a'; c.stroke(); c.restore(); }
      },
      hint(t) { return { x: 230, y: 190, down: t % 2 > .4 }; },
      auto() { held = l < (lo + hi) / 2; if (!held && l >= lo) m.stop(); } };
    return m;
  },

  /* whisk: draw circles, streaks turn into a smooth foamy mix */
  whisk(st, food) {
    const v = vessel('tool_bowl', 0, 480, 640), egg = food.dish.id === 'omelet', A = egg ? '#ffeeb5' : '#e0aa58', Bc = egg ? '#ffcb45' : '#eac489';
    let ph = 0, spd = 0, w = { x: v.cx, y: v.cy }, last = null; const bits = egg ? [] : floats(food.dish, 9), foam = Array.from({ length: 40 }, () => [rnd(0, TAU), Math.sqrt(random()) * .85, rnd(5, 16)]);
    const m = { p: 0, q: 1,
      go(d) { const a = min(abs(d), .5); m.p = min(1, m.p + a / (50 + (food.lvl || 0) * 14)); ph += d; spd = min(1, spd + a * .9); if (random() < a * 1.6) add({ x: w.x + rnd(-30, 30), y: w.y, vx: rnd(-170, 170), vy: rnd(-330, -160), g: 900, life: .55, s: rnd(4, 9), col: Bc }); amb('whisk', clamp(.3 + a * 2.2, 0, .9), clamp(.8 + a * 1.6, .8, 1.3)); },
      down(q) { last = inside(v, q, 1.7) ? q : null; }, up() { last = null; },
      move(q) { if (!PTR.down) return; if (last) m.go(sweep(v, last, q)); last = q; w = toRim(v, q); },
      update(dt) { spd = max(0, spd - dt * 1.5); },
      draw(t) {
        shadow(0, 700, 320, 70); spr(v.n, v.x, v.y, v.w); const e = liquid(v, .8, mix(A, Bc, m.p * 1.3), mix(A, '#fff6d8', .4));
        inVessel(v, () => {
          const k = 1 - clamp(m.p * 2.2);
          if (egg && k > 0) for (let i = 0; i < 3; i++) { const a = i * 2.1 + ph * .7; spr('egg_yolk', e.x + cos(a) * e.rx * .42, e.y + sin(a) * e.ry * .42, 170 * (1 + m.p * .8), { a: k, rot: sin(a) * .25 }); }
          c.lineCap = 'round'; for (let j = 0; j < 4; j++) { c.beginPath(); for (let i = 0; i <= 26; i++) { const r = i / 26, a = ph * .8 + j * PI / 2 + r * 4.4; c.lineTo(e.x + cos(a) * r * e.rx * .9, e.y + sin(a) * r * e.ry * .9); } c.lineWidth = lerp(15, 6, m.p); c.strokeStyle = j % 2 ? `rgba(255,250,225,${.65 - m.p * .3})` : `rgba(190,110,20,${.32 * (1 - m.p * .7)})`; c.stroke(); }
          drawBits(bits, e, t, ph * .6);
          for (const f of foam.slice(0, m.p * 40)) { const a = f[0] + ph * .5, x = e.x + cos(a) * f[1] * e.rx, y = e.y + sin(a) * f[1] * e.ry; ell(x, y, f[2], f[2] * .62); c.fillStyle = 'rgba(255,253,240,.75)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(190,130,50,.35)'; c.stroke(); }
        });
        spr('tool_whisk', w.x + sin(t * 45) * spd * 4, w.y, 390, { ax: .17, ay: .84, rot: sin(ph) * .1 });
      },
      hint(t) { return { x: v.cx + cos(t * 4) * v.rx * .55, y: v.cy + sin(t * 4) * v.ry * .6, down: true }; },
      auto(dt) { const a = ph + dt * 10; w = { x: v.cx + cos(a) * v.rx * .5, y: v.cy + sin(a) * v.ry * .55 }; m.go(dt * 10); } };
    return m;
  },

  /* season: sprinkle until every part of the dish is covered */
  season(st, food, oil) {
    const onBowl = st.target === 'bowl', R = 285, v = onBowl && vessel('tool_bowl', 0, 480, 640), F = onBowl ? { x: v.cx, y: v.cy + 6, rx: v.rx * .84, ry: v.ry * .84 } : { x: 0, y: 440, rx: R * .8, ry: R * .48 };
    const kinds = oil ? ['oil'] : { pie: ['shred', 'shred', 'olive'], bread: ['zaatar'], omelet: ['cheese', 'scallion', 'scallion'] }[food.dish.id] || ['thyme'], zones = [];
    const Z = 18 + (food.lvl || 0) * 4; for (let i = 0; i < Z; i++) { const r = Math.sqrt((i + .5) / Z) * .86, a = i * 2.4; zones.push({ x: cos(a) * r, y: sin(a) * r, n: 0 }); }
    const S0 = oil ? .3 : kinds[0] === 'zaatar' ? .24 : .17, tops = onBowl ? [] : food.tops; let clock = 0, jar = { x: 40, y: 300 }, fall = [], jig = 0;
    const m = { p: 0, q: 1,
      drop(x, y) { const a = rnd(0, TAU), d = rnd(0, oil ? 26 : 62), k = pick(kinds); let X = (x + cos(a) * d - F.x) / F.rx, Y = (y + sin(a) * d * .6 - F.y) / F.ry; const r = hypot(X, Y); if (r > 1.25) return; if (r > .96) { X *= .96 / r; Y *= .96 / r; } fall.push({ k, X, Y, t: 0, r: oil ? 0 : rnd(0, 6), s: S0 * rnd(.85, 1.2) }); },
      land(f) { if (tops.length < 190) tops.push({ k: f.k, x: f.X * .8, y: f.Y * .8, r: f.r, s: f.s }); for (const z of zones) if (hypot(z.x - f.X, z.y - f.Y) < (oil ? .36 : .3) && z.n < 2 && ++z.n === 2) sfx.tick(zones.filter(q => q.n > 1).length); m.p = zones.reduce((n, z) => n + z.n, 0) / (zones.length * 2); },
      down(q) { jar = { x: q.x, y: q.y }; jig = 1; for (let i = 0; i < 4; i++) m.drop(q.x, q.y); sfx.pop(); },
      shakeAt(x, y, dt) { jar = { x: lerp(jar.x, x, .35), y: lerp(jar.y, y, .35) }; jig = 1; clock += dt * (oil ? 15 : 34); amb(oil ? 'oil' : 'sprinkle', oil ? .8 : .75); while (clock > 1) { clock--; m.drop(x, y); } },
      update(dt) { jig = max(0, jig - dt * 6); if (PTR.down) m.shakeAt(PTR.x, PTR.y, dt); fall = fall.filter(f => { f.t += dt * 4.5; if (f.t >= 1) { m.land(f); return false; } return true; }); },
      draw(t) {
        if (onBowl) { shadow(0, 700, 320, 70); spr(v.n, v.x, v.y, v.w); const e = liquid(v, .8, '#ffcb45', '#fff0bd'); inVessel(v, () => { for (const q of tops) drawPiece(q.k, F.x + q.x / .8 * F.rx, F.y + q.y / .8 * F.ry + sin(t * 2 + q.r) * 2, q.s * R, q.r); }); }
        else dough(0, 440, R, food.tops, 0);
        if (m.p > .3) for (const z of zones) if (z.n < 2) { const k = .5 + .5 * sin(t * 6); ell(F.x + z.x * F.rx, F.y + z.y * F.ry, 26 + k * 7, 16 + k * 4); c.lineWidth = 4; c.strokeStyle = `rgba(255,255,255,${.35 + k * .5})`; c.stroke(); }
        for (const f of fall) drawPiece(f.k, F.x + f.X * F.rx, F.y + f.Y * F.ry - (1 - f.t * f.t) * 120, f.s * R, f.r + f.t * 3, oil ? .7 : 1);
        const x = jar.x + sin(t * 38) * jig * 8, y = jar.y - 175;
        if (oil) spr('food_oil', x + 60, y, 190, { rot: -2.05 + (1 - jig) * .9, ax: .4, ay: .45 }); else if (food.dish.id === 'bread') spr('tool_jar', x + 40, y, 130, { rot: -2.5 + (1 - jig) * .7 }); else { c.save(); c.translate(x + 40, y); c.rotate(-.75 * (.35 + jig * .65)); const b = vessel('tool_bowl', 0, 0, 210); spr(b.n, 0, 0, b.w); inVessel(b, () => { for (let i = 0; i < 22; i++) drawPiece(kinds[i % kinds.length], b.cx + cos(i * 2.4) * b.rx * .19 * Math.sqrt(i), b.cy + 5 + sin(i * 2.4) * b.ry * .18 * Math.sqrt(i), 46, i); }); c.restore(); }
      },
      hint(t) { const z = m.p > .5 && zones.find(z => z.n < 2); return z ? { x: F.x + z.x * F.rx + sin(t * 6) * 16, y: F.y + z.y * F.ry + cos(t * 6) * 9, down: true } : { x: F.x + sin(t * 2.3) * F.rx * .7, y: F.y + sin(t * 4.1) * F.ry * .5, down: true }; },
      auto(dt) { const z = zones.find(z => z.n < 2) || zones[0]; m.shakeAt(F.x + z.x * F.rx, F.y + z.y * F.ry, dt * 1.6); } };
    return m;
  },

  /* stir: chase the glowing bead around the pan */
  stir(st, food) {
    const pan = food.dish.id === 'omelet', v = pan ? vessel('tool_pan', 10, 480, 690) : vessel('tool_tin', 0, 490, 680), N = 26 + (food.lvl || 0) * 6;
    let a = -.6, got = 0, w = { x: v.cx + v.rx * .4, y: v.cy }, flow = 0, sp = 0, last = null; const bits = pan ? floats(food.dish, 16) : floats(food.dish, 24);
    const bead = () => ({ x: v.cx + cos(a) * v.rx * .66, y: v.cy + sin(a) * v.ry * .62 });
    const m = { p: 0, q: 1,
      hit() { got++; m.p = got / N; const b = bead(); sfx.tick(got); burst(b.x, b.y, 5, { s: 12, v: 220 }); a += .72; sp = min(2.4, sp + .9); },
      down(q) { last = q; m.move(q); }, up() { last = null; },
      move(q) { if (!PTR.down) return; w = toRim(v, q, .74); const b = bead(); if (got < N && hypot(w.x - b.x, (w.y - b.y) * 1.4) < 82 - (food.lvl || 0) * 10) m.hit(); },
      update(dt) { sp = max(.15, sp - dt * .9); flow += sp * dt; if (pan) amb('sizzle', .5 + sp * .14); else { amb('simmer', .6 + sp * .1); amb('sizzle', .1); }; if (random() < dt * (3 + m.p * 9)) steam(v.cx + rnd(-.6, .6) * v.rx, v.cy - 10, 46); if (random() < dt * 5) add({ k: 'bub', x: v.cx + rnd(-.6, .6) * v.rx, y: v.cy + rnd(-.4, .6) * v.ry, life: .4, s: rnd(4, 9) }); },
      draw(t) {
        stove(v.x, 650, 560, t); spr(v.n, v.x, v.y, v.w); stove(v.x, 650, 560, t, 1, true);
        if (pan) {
          const k = clamp((m.p - .7) / .3), e = liquid(v, .8, mix('#ffcf4d', '#f3ae33', m.p), '#ffeaa6'); inVessel(v, () => { swirl(e, flow, m.p); drawBits(bits, e, t, flow); if (k) spr('dish_omelet', v.cx, v.cy, v.rx / .445, { ax: .495, ay: .46, a: k, sy: .9 }); });
        } else { const e = liquid(v, .84, mix(food.broth || '#f59e0b', '#d9731a', m.p * .6), '#ffd27a'); inVessel(v, () => { swirl(e, flow, .3); drawBits(bits, e, t, flow); if (m.p > .5) for (let i = 0; i < 12; i++) drawPiece('thyme', e.x + cos(i * 2.4 + flow) * e.rx * (.2 + i % 5 * .15), e.y + sin(i * 2.4 + flow) * e.ry * (.2 + i % 5 * .15), 34, i + flow, clamp(m.p * 4 - 2)); }); }
        if (got < N) { const b = bead(), k = 1 + .16 * sin(t * 8); for (let i = 1; i < 4; i++) { ell(v.cx + cos(a + i * .45) * v.rx * .66, v.cy + sin(a + i * .45) * v.ry * .62, 9 - i * 1.5, 7 - i); c.fillStyle = `rgba(255,255,255,${.8 - i * .18})`; c.fill(); } glow(b.x, b.y, 74, '255,226,110', .95); star(b.x, b.y, 27 * k, sin(t * 3) * .3); c.fillStyle = '#ffd23c'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#a5561a'; c.stroke(); }
        spr('tool_spoon', w.x, w.y, 390, { rot: PI, ax: .83, ay: .17 });
        inVessel(v, () => { const g = c.createLinearGradient(0, w.y - 6, 0, w.y + 46), col = pan ? '255,196,70' : '236,140,26'; g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.5, `rgba(${col},.8)`); g.addColorStop(1, `rgba(${col},0)`); ell(w.x - 6, w.y + 22, 84, 26); c.fillStyle = g; c.fill(); });
      },
      hint() { const b = bead(); return { x: b.x, y: b.y, down: true }; },
      auto(dt) { const b = bead(); w = { x: lerp(w.x, b.x, dt * 14), y: lerp(w.y, b.y, dt * 14) }; if (hypot(w.x - b.x, w.y - b.y) < 24 && got < N) m.hit(); } };
    return m;
  },

  /* bake: watch it turn golden and take it out in time */
  bake(st, food) {
    const id = food.dish.id, lo = .6 + (food.lvl || 0) * .02, hi = .84 - (food.lvl || 0) * .02; let h = 0, end = 0, early = 0, started = .6, told = false;
    const m = { p: 0, q: 1,
      get now() { return h >= lo && !end; },   /* the hand must come while it is golden, not after */
      down(q) { if (started > 0 || end || abs(q.x) > 370) return; if (h < lo) { early = 1; sfx.no(); shake(5); say2('لَمْ يَنْضَجْ بَعْدُ!', 0, 210); } else m.out(); },
      out() { end = .001; m.q = h <= hi ? 1 : .65; sfx.ding(); shake(5); burst(0, 420, 20); if (h <= hi) say2('مُمْتَازٌ!', 0, 190, '#2c8780'); },
      update(dt) { started -= dt; early = max(0, early - dt * 3); if (started <= 0 && !end) { h = min(1, h + dt / (h > lo ? 9.5 - (food.lvl || 0) : 7 - (food.lvl || 0) * .6)); amb('oven', .6 + h * .3); if (h >= lo && !told) { told = true; sfx.tick(4); sfx.tick(6); } if (h >= 1) m.out(); if (random() < dt * (1 + h * 6)) steam(rnd(-180, 180), 160, 44); } if (end) { end += dt; if (random() < dt * 14) steam(rnd(-120, 120), 380, 60); } m.p = end > 1.5 ? 1 : min(.99, h / lo * .97); },
      draw(t) {
        const X = sin(t * 50) * early * 5, open = ease(end * 2.5), ready = h >= lo && !end; c.save(); c.translate(X, 0);
        shadow(0, 748, 420, 40);
        /* inside the oven, seen through the window of the painted front */
        c.save(); c.beginPath(); c.rect(-262, 294, 524, 342); c.clip(); let g = c.createRadialGradient(0, 640, 30, 0, 480, 400); g.addColorStop(0, '#ffa648'); g.addColorStop(.45, '#b4531f'); g.addColorStop(1, '#3a150a'); c.fillStyle = g; c.fillRect(-262, 294, 524, 342);
        c.beginPath(); c.moveTo(-262, 294); c.lineTo(-196, 336); c.lineTo(-196, 560); c.lineTo(-262, 636); c.closePath(); c.moveTo(262, 294); c.lineTo(196, 336); c.lineTo(196, 560); c.lineTo(262, 636); c.closePath(); c.fillStyle = 'rgba(40,12,4,.34)'; c.fill(); c.beginPath(); c.rect(-196, 336, 392, 224); c.lineWidth = 3; c.strokeStyle = 'rgba(30,8,2,.4)'; c.stroke();
        for (let i = 0; i < 24; i++) { const fx = -264 + i * 23, f = 44 + 16 * sin(t * 9 + i * 1.9) + 8 * sin(t * 17 + i * 4); for (const [k, r, a0, a1] of [[1, 14, 'rgba(255,120,30,.95)', 'rgba(255,90,20,0)'], [.6, 8, 'rgba(255,226,120,.95)', 'rgba(255,200,80,0)']]) { g = c.createLinearGradient(0, 640, 0, 640 - f * k); g.addColorStop(0, a0); g.addColorStop(1, a1); c.beginPath(); c.moveTo(fx - r, 640); c.quadraticCurveTo(fx - r, 640 - f * k * .5, fx + sin(t * 7 + i) * 4, 640 - f * k); c.quadraticCurveTo(fx + r, 640 - f * k * .5, fx + r, 640); c.fillStyle = g; c.fill(); } }
        const wire = () => { c.beginPath(); for (let i = -6; i <= 6; i++) { c.moveTo(i * 32, 478); c.lineTo(i * 45, 566); } c.moveTo(-200, 478); c.lineTo(200, 478); c.moveTo(-262, 566); c.lineTo(262, 566); }; c.lineCap = 'round'; wire(); c.lineWidth = 9; c.strokeStyle = '#3d2216'; c.stroke(); c.lineWidth = 4.5; c.strokeStyle = '#c9b29c'; c.stroke();
        if (!end) baked(food, 0, 500, .78, h, t); glow(0, 470, 330, '255,170,70', .16);
        g = c.createLinearGradient(-255, 294, 40, 560); g.addColorStop(0, 'rgba(255,255,255,.26)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; for (const [p, q] of [[-190, 86], [-80, 28]]) { c.beginPath(); c.moveTo(p, 290); c.lineTo(p + q, 290); c.lineTo(p + q - 140, 640); c.lineTo(p - 140, 640); c.fill(); } c.restore();
        /* golden zone dial, then the enamel front over everything */
        c.drawImage(IMG.tool_oven, -370, 95, 740, 660); const bx = -215, bw = 430, by = 142; c.save(); rr(bx - 4, by - 4, bw + 8, 50, 25); c.clip(); g = c.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#fff3d6'); g.addColorStop(lo - .08, '#f9dc92'); g.addColorStop(lo, '#f2a51f'); g.addColorStop(hi, '#f2a51f'); g.addColorStop(hi + .06, '#a4581f'); g.addColorStop(1, '#6d3513'); c.fillStyle = g; c.fillRect(bx - 4, by - 4, bw + 8, 50); g = c.createLinearGradient(0, by, 0, by + 42); g.addColorStop(0, 'rgba(60,25,8,.35)'); g.addColorStop(.35, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(60,25,8,.12)'); c.fillStyle = g; c.fillRect(bx - 4, by - 4, bw + 8, 50); c.restore(); rr(bx - 4, by - 4, bw + 8, 50, 25); c.lineWidth = 7; c.strokeStyle = '#8a5a22'; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#e8c172'; c.stroke();
        star(bx + bw * (lo + hi) / 2, by + 21, 15 + (ready ? sin(t * 9) * 4 : 0)); c.fillStyle = '#fffbe8'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#a5561a'; c.stroke();
        for (const s of [-1, 1]) spr('tool_knob', s * 284, by + 21, 74, { rot: h * 4 - .8 });
        const nx = bx + bw * h; c.beginPath(); c.moveTo(nx, by + 34); c.quadraticCurveTo(nx - 6, by + 6, nx - 17, by - 8); c.quadraticCurveTo(nx, by - 26, nx + 17, by - 8); c.quadraticCurveTo(nx + 6, by + 6, nx, by + 34); g = c.createLinearGradient(nx - 16, 0, nx + 16, 0); g.addColorStop(0, '#f08a6c'); g.addColorStop(1, '#b8402a'); c.fillStyle = g; c.fill(); c.lineWidth = 4; c.strokeStyle = '#4a2a1a'; c.stroke();
        if (ready) { c.save(); c.globalAlpha = .55 + .45 * sin(t * 8); rr(-284, 271, 568, 388, 76); c.lineWidth = 13; c.strokeStyle = '#ffd84a'; c.stroke(); c.restore(); }
        c.restore();
        if (end) { const k = back(end * 1.5); rays(0, 440, 420 * k, t); if (id === 'cake') spr('dish_cake', 0, 440, 560 * k); else baked(food, 0, 450, .8 + .4 * k, .75, t); }
      },
      hint(t) { return h >= lo && h < 1 && !end ? { x: 90, y: 470, down: t % .8 > .4 } : null; },
      auto() { if (h > (lo + hi) / 2 && !end) m.out(); } };
    return m;
  },
};

/* food seen in the oven: raw painting cross-fades into the baked one */
function baked(food, x, y, k, h, t) {
  const g = clamp((h - .1) / .55), dark = clamp((h - .84) / .16); c.save(); c.translate(x, y); c.scale(k, k);
  if (food.dish.id === 'loaf' || food.dish.id === 'eid') { c.scale(1, .86); dishPic(food, g); }
  else if (food.dish.id === 'cake' || food.dish.id === 'party') {
    const w = 420, up = i => w * i.height / i.width, rh = up(IMG.cake_raw), bh = up(IMG.cake_baked), rise = ease(h * 1.3);
    shadow(0, 128, 250, 44); spr('cake_raw', 0, 150 - rh / 2, w); spr('cake_baked', 0, 150 - bh / 2 + (1 - rise) * 26, w, { a: rise });
    if (food.dish.id === 'cake') for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; c.save(); c.globalAlpha = rise; drawPiece('date', cos(a) * 112, 150 - bh * .72 + sin(a) * 38 + (1 - rise) * 26, 42, i); c.restore(); }
  } else { const p = food.dish.id === 'pie'; dough(0, 0, 250, food.tops, g * .6); spr(p ? 'food_pie' : 'food_bread', 0, 0, 512, { a: g, sy: p ? 1 : .84 }); }
  if (dark) { ell(0, 0, 250, 150); c.fillStyle = `rgba(70,25,5,${dark * .4})`; c.fill(); }
  c.restore();
}
/* chopped ingredients that float in a pot or bowl */
const floats = (dish, n) => { const ks = dish.ingredients.map(g => CUTK[bare(g.id)]).filter(Boolean); return Array.from({ length: ks.length ? n : 0 }, (_, i) => ({ k: ks[i % ks.length], a: i * 2.4, d: Math.sqrt((i + .6) / n) * .84, s: rnd(54, 74), r: rnd(0, 6) })); };
function drawBits(b, e, t, flow) { for (const q of b.slice().sort((m, n) => sin(m.a + flow) * m.d - sin(n.a + flow) * n.d)) drawPiece(q.k, e.x + cos(q.a + flow * (1.2 - q.d * .4)) * q.d * e.rx, e.y + sin(q.a + flow * (1.2 - q.d * .4)) * q.d * e.ry + sin(t * 2.4 + q.r) * 2.5, q.s, q.r + flow * .3); }
function swirl(e, ph, k) { c.lineCap = 'round'; for (let j = 0; j < 3; j++) { c.beginPath(); for (let i = 3; i <= 24; i++) { const r = i / 24, a = ph * 1.3 + j * TAU / 3 + r * 3.2; c.lineTo(e.x + cos(a) * r * e.rx * .92, e.y + sin(a) * r * e.ry * .92); } c.lineWidth = 9; c.strokeStyle = `rgba(255,240,190,${.34 - k * .15})`; c.stroke(); } }
/* food sits inside the colander: visible above the rim, hidden by its front wall */
function inVesselTop(v, fn) { c.save(); c.beginPath(); c.moveTo(v.cx - v.rx, v.cy); c.ellipse(v.cx, v.cy, v.rx, v.ry, 0, PI, 0, true); c.lineTo(v.cx + v.rx + 60, V.T); c.lineTo(v.cx - v.rx - 60, V.T); c.closePath(); c.clip(); fn(); c.restore(); }
function gauge(x, y, l, lo, hi, col, t) {
  const h = 330, w = 62; c.save(); rr(x - w / 2, y, w, h, 31); c.fillStyle = 'rgba(255,250,235,.9)'; c.fill(); c.save(); c.clip(); c.fillStyle = col; c.fillRect(x - w / 2, y + h * (1 - l), w, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w / 2 + 9, y, 10, h);
  c.fillStyle = `rgba(255,214,60,${.55 + .25 * sin(t * 6)})`; c.fillRect(x - w / 2, y + h * (1 - hi), w, h * (hi - lo)); c.restore(); rr(x - w / 2, y, w, h, 31); c.lineWidth = 6; c.strokeStyle = '#6b412a'; c.stroke();
  star(x, y + h * (1 - (lo + hi) / 2), 20, sin(t * 3) * .2); c.fillStyle = '#fffbe8'; c.fill(); c.lineWidth = 4; c.stroke(); c.restore();
}
function rays(x, y, r, t) { c.save(); c.translate(x, y); c.rotate(CALM ? 0 : t * .25); r = max(1, r * 1.15); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(255,240,170,.5)'); g.addColorStop(.6, 'rgba(255,240,170,.34)'); g.addColorStop(1, 'rgba(255,240,170,0)'); for (let i = 0; i < 14; i++) { c.rotate(TAU / 14); c.beginPath(); c.moveTo(0, 0); c.lineTo(-r * .11, -r); c.lineTo(r * .11, -r); c.closePath(); c.fillStyle = g; c.fill(); } c.restore(); glow(x, y, max(1, r * .9), '255,244,190', .75); }
