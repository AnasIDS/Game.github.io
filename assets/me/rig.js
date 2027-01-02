/* The child's own character moves as one picture: the painted, dressed body is laid on a fine net, and the net bends at the
   shoulders, elbows, hips and knees. Nothing is cut and no second body takes its place, so whatever it wears stays as it is.
   Places are in the avatar's own units (320 x 520, feet at y 494, chin at 160,172). Used by the house and by the acted stories. */
'use strict';
(() => {
  const ST = [26, -16, 268, 526], CELL = 134 / 27 /* so that a line of the net runs down the middle, between the legs */, cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, sm = (a, b, v) => { const u = cl((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  /* joints of the left side of the picture as [out from the middle line, y]; the right side is its mirror */
  const SH = [36, 200], EL = [67, 245.5], WR = [95, 288], HI = [21.5, 318], KN = [24, 393], AN = [22.5, 457], HIP = [160, 318], NECK = [160, 172];
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), U1 = len(SH, EL), U2 = len(EL, WR), L1 = len(HI, KN), L2 = len(KN, AN);
  /* the drawing surface is shared: body on its left half, forearms (which may pass before the face) on its right half */
  const BOX = [-30, 20, 380, 500];   /* room for the arms */
  let gl, cv, prog, buf, loc, dead = false, figs = new Set();
  function surface() {
    if (gl && !gl.isContextLost()) return true; if (dead) return false;
    cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) { dead = true; return false; }
    const mine = gl; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (gl === mine) gl = null; figs.forEach(f => f.tex = f.ib = null); });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;in vec2 t;out vec2 v;void main(){v=t;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}')); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;in vec2 v;out vec4 c;uniform sampler2D s;void main(){c=texture(s,v,-.6);}'));
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { dead = true; gl = null; return false; }
    gl.useProgram(prog); buf = gl.createBuffer(); loc = [gl.getAttribLocation(prog, 'p'), gl.getAttribLocation(prog, 't')]; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
    return true;
  }
  /* bones: 0 hips 1 chest, then for each side upper arm, forearm, hand, thigh, shin, foot */
  const B = (side, n) => 2 + side * 6 + n;

  class Rig {
    /* pic: the dressed body without its head (2 points to a unit, the crop ST); wide: something sits round the waist */
    constructor(pic, o = {}) { this.pic = pic; this.wide = o.wide; this.M = Array.from({ length: 14 }, () => [1, 0, 0, 1, 0, 0]); this.net(); figs.add(this); }
    free() { figs.delete(this); if (gl && this.tex) { gl.deleteTexture(this.tex); gl.deleteBuffer(this.ib); } this.tex = this.ib = null; }
    net() {
      const w = ST[2], h = ST[3], k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(this.pic, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data, A = (x, y) => { x = Math.round(x - ST[0]); y = Math.round(y - ST[1]); return x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]; };
      /* below this line the two legs are apart; above it a skirt, a coat or the hips hold them together */
      let split = 480; while (split > 325 && A(160, split) < 40) split--; if (split > 462) split = 462; this.split = split;
      const edge = this.wide ? [[38.5, 188], [43, 232], [76, 268], [84, 335]] : [[38.5, 188], [43, 232], [65, 300], [82, 335]];
      /* wide sleeves that are painted onto the body: the arm must not fold over them */
      const joined = this.joined = [0, 1].map(q => [255, 275, 292].filter(y => { const i = y > edge[2][1] ? 2 : 1, e = mix(edge[i][0], edge[i + 1][0], (y - edge[i][1]) / (edge[i + 1][1] - edge[i][1])); return A(160 + (q ? e : -e), y) > 120; }).length > 1).map((v, i, a) => a[0] || a[1]);
      const V = this.V = [], id = new Map(), T = [[], [], []], nx = Math.ceil(w / CELL), ny = Math.ceil(h / CELL);
      const weigh = (x, y, half) => {
        const s = x > 160 ? 1 : 0, out = Math.abs(x - 160), W = []; let arm = 0;
        if (y < 335) { let i = 0; while (i < 2 && y > edge[i + 1][1]) i++; const [a, b] = [edge[i], edge[i + 1]], e = mix(a[0], b[0], cl((y - a[1]) / (b[1] - a[1]), 0, 1)), soft = mix(11, joined[s] ? 13 : 3, sm(225, 250, y)); arm = sm(e - soft, e + soft, out); }
        if (arm > 0) {   /* how far along the arm */
          const ax = WR[0] - SH[0], ay = WR[1] - SH[1], u = ((out - SH[0]) * ax + (y - SH[1]) * ay) / Math.hypot(ax, ay), f = sm(U1 - 10, U1 + 10, u), n = sm(U1 + U2 - 5, U1 + U2 + 7, u);
          W.push([B(s, 0), arm * (1 - f)], [B(s, 1), arm * f * (1 - n)], [B(s, 2), arm * f * n]);
        }
        const r = 1 - arm; if (r > 0) {
          const leg = sm(302, 346, y), chest = 1 - sm(282, 326, y); W.push([1, r * (1 - leg) * chest], [0, r * (1 - leg) * (1 - chest)]);
          if (leg > 0) { const left = mix(1 - sm(118, 202, x), half ? 0 : 1, sm(split - 2, split + 14, y)), kn = sm(KN[1] - 15, KN[1] + 15, y), an = sm(AN[1] - 5, AN[1] + 8, y);
            for (const [q, v] of [[0, left], [1, 1 - left]]) W.push([B(q, 3), r * leg * v * (1 - kn)], [B(q, 4), r * leg * v * kn * (1 - an)], [B(q, 5), r * leg * v * kn * an]); }
        }
        return { x, y, W: W.filter(a => a[1] > .004), arm, fore: W.filter(a => a[0] === B(s, 1) || a[0] === B(s, 2)).reduce((n, a) => n + a[1], 0) };
      };
      const vert = (i, j, half) => { const k = (j * 999 + i) * 2 + half; if (!id.has(k)) { id.set(k, V.length); V.push(weigh(ST[0] + Math.min(i * CELL, w), ST[1] + Math.min(j * CELL, h), half)); } return id.get(k); };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        let on = 0; for (let y = -1; y <= 6 && !on; y++) for (let x = -1; x <= 6; x++) if (A(ST[0] + i * CELL + x, ST[1] + j * CELL + y) > 3) { on = 1; break; }
        if (!on) continue; const m = i < 27 ? 0 : 1, q = [vert(i, j, m), vert(i + 1, j, m), vert(i, j + 1, m), vert(i + 1, j + 1, m)], a = q.reduce((n, v) => n + V[v].arm, 0) / 4, f = q.reduce((n, v) => n + V[v].fore, 0) / 4;
        T[f > .5 ? 2 : a > .5 ? 1 : 0].push(q[0], q[1], q[2], q[2], q[1], q[3]);
      }
      this.T = T; this.n = T.map(t => t.length); this.D = new Float32Array(V.length * 4); this.P = new Float32Array(V.length * 2);
    }
    upload() {
      if (this.tex) return; this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.pic); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE);
      this.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(this.T.flat()), gl.STATIC_DRAW);
    }
    /* a bone that lay from a to b now starts at p, points along ang, is s times as long */
    bone(i, a, b, p, ang, s = 1) {
      const o = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(o), d = Math.sin(o), C = Math.cos(ang), D = Math.sin(ang), m = this.M[i];
      m[0] = C * s * c + D * d; m[2] = C * s * d - D * c; m[1] = D * s * c - C * d; m[3] = D * s * d + C * c; m[4] = p[0] - m[0] * a[0] - m[2] * a[1]; m[5] = p[1] - m[1] * a[0] - m[3] * a[1];
    }
    at(i, [x, y]) { const m = this.M[i]; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
    set(P) {
      const r = P.lean, c = Math.cos(r), s = Math.sin(r), h = [HIP[0] + P.x, HIP[1] + P.down], M = this.M;
      M[0] = [1, 0, 0, 1, P.x, P.down]; M[1] = [c, s, -s, c, h[0] - c * HIP[0] + s * HIP[1], h[1] - s * HIP[0] - c * HIP[1]];
      this.hands = [];
      for (const q of [0, 1]) {
        const g = q ? 1 : -1, X = ([o, y]) => [160 + g * o, y], sh = this.at(1, X(SH)), A = P.arm[q];
        /* the hand is asked for a place; the elbow bends outwards, and an arm that comes forward looks shorter */
        const wide = this.joined[q] && A[1] > 215 ? Math.max(A[0], 60) : A[0]; let tx = 160 + g * wide + (A[3] ? 0 : P.x), ty = A[1] + (A[3] ? 0 : P.down), dx = tx - sh[0], dy = ty - sh[1], D = Math.hypot(dx, dy) || 1, k = cl(D / ((U1 + U2) * .8), .62, 1), a = U1 * k, b = U2 * k; const far = (a + b) * .998;
        if (D > far) { dx *= far / D; dy *= far / D; D = far; } D = Math.max(D, Math.abs(a - b) + 1);
        const e = (a * a - b * b + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, a * a - e * e)), ux = dx / D, uy = dy / D, side = (-uy * g * 1 + ux * .6) > 0 ? 1 : -1, el = [sh[0] + ux * e - uy * hh * side, sh[1] + uy * e + ux * hh * side], wr = [sh[0] + ux * D, sh[1] + uy * D];
        this.bone(B(q, 0), X(SH), X(EL), sh, Math.atan2(el[1] - sh[1], el[0] - sh[0]), k); const fa = Math.atan2(wr[1] - el[1], wr[0] - el[0]);
        this.bone(B(q, 1), X(EL), X(WR), el, fa, k); this.bone(B(q, 2), X(EL), X(WR), [0, 0], fa + g * (A[2] || 0), 1);
        const m = M[B(q, 2)], o = this.at(B(q, 2), X(WR)); m[4] += wr[0] - o[0]; m[5] += wr[1] - o[1]; this.hands[q] = this.at(B(q, 2), X([109, 308]));
        /* legs: the foot is asked for a place; sitting brings the thighs forward */
        const F = P.foot[q], hi = this.at(0, X(HI)); let an, kn;
        if (P.sit > .01) { const t1 = L1 * mix(1, .4, P.sit), o = g * mix(0, 7, P.sit); kn = [hi[0] + o * .6, hi[1] + t1]; an = [hi[0] + o * .5 + g * F[0], kn[1] + L2 - F[1]]; }
        else { an = [160 + g * (AN[0] + F[0]), AN[1] - F[1]]; const x = an[0] - hi[0], y = an[1] - hi[1], d = Math.hypot(x, y), f = mix(d / (L1 + L2), 1, d < L1 + L2 ? .12 : 0), l1 = L1 * f, l2 = L2 * f, e = (l1 * l1 - l2 * l2 + d * d) / (2 * d), v = Math.sqrt(Math.max(0, l1 * l1 - e * e)), z = F[2] ?? g; kn = [hi[0] + x / d * e + y / d * v * z, hi[1] + y / d * e - x / d * v * z]; }
        this.bone(B(q, 3), X(HI), X(KN), hi, Math.atan2(kn[1] - hi[1], kn[0] - hi[0]), len(hi, kn) / L1); this.bone(B(q, 4), X(KN), X(AN), kn, Math.atan2(an[1] - kn[1], an[0] - kn[0]), len(kn, an) / L2);
        const t = F[3] || 0, C = Math.cos(t), S = Math.sin(t), f0 = X(AN); M[B(q, 5)] = [C, S, -S, C, an[0] - C * f0[0] + S * f0[1], an[1] - S * f0[0] - C * f0[1]];
      }
      this.neck = this.at(1, NECK); this.lean = r;
      const V = this.V, Q = this.P; for (let i = 0; i < V.length; i++) { const v = V[i]; let x = 0, y = 0; for (const [b, w] of v.W) { const m = M[b]; x += w * (m[0] * v.x + m[2] * v.y + m[4]); y += w * (m[1] * v.x + m[3] * v.y + m[5]); } Q[i * 2] = x; Q[i * 2 + 1] = y; }
      return this;
    }
    /* draws with the feet's middle (160,494) at the origin of g, in units; head(g) draws the head round its own pivot */
    draw(g, P, head) {
      this.set(P); const t = g.getTransform(), px = cl(Math.hypot(t.a, t.b), .25, 2.2), ok = surface(), hd = () => { if (!head) return; g.save(); g.translate(this.neck[0] - 160, this.neck[1] - 494); g.rotate(this.lean * .6 + P.tilt); head(g); g.restore(); };
      if (!ok) { g.drawImage(this.pic, ST[0] - 160, ST[1] - 494, ST[2], ST[3]); return hd(); }
      const w = Math.ceil(BOX[2] * px), h = Math.ceil(BOX[3] * px); if (cv.width < w * 2 || cv.height < h) { cv.width = Math.max(cv.width, w * 2); cv.height = Math.max(cv.height, h); }
      const W = cv.width, H = cv.height, D = this.D, Q = this.P, V = this.V; this.upload(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
      const fill = off => { for (let i = 0; i < V.length; i++) { D[i * 4] = ((Q[i * 2] - BOX[0]) * px + off) / W; D[i * 4 + 1] = (Q[i * 2 + 1] - BOX[1]) * px / H; D[i * 4 + 2] = (V[i].x - ST[0]) / ST[2]; D[i * 4 + 3] = (V[i].y - ST[1]) / ST[3]; }
        gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, D, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(loc[0]); gl.enableVertexAttribArray(loc[1]); gl.vertexAttribPointer(loc[0], 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(loc[1], 2, gl.FLOAT, false, 16, 8); gl.scissor(off, H - h, w, h); };
      gl.viewport(0, 0, W, H); gl.scissor(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const [a, b, c] = this.n, over = P.over; fill(0); gl.drawElements(gl.TRIANGLES, over ? a + b : a + b + c, gl.UNSIGNED_SHORT, 0); if (over) { fill(w); gl.drawElements(gl.TRIANGLES, c, gl.UNSIGNED_SHORT, (a + b) * 2); }
      const x = BOX[0] - 160, y = BOX[1] - 494; g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, w, h, x, y, w / px, h / px); hd(); if (over) g.drawImage(cv, w, 0, w, h, x, y, w / px, h / px);
    }
  }

  /* ---------- the movements. A pose is numbers only, so any one flows into any other.
     arm: [out from the middle, y, turn of the hand]; foot: [out, lifted]; t in seconds ---------- */
  const s = Math.sin, PI = Math.PI, up = v => Math.max(0, v), bob = (t, n) => Math.abs(s(t * n));
  const REST = () => ({ x: 0, down: 0, lean: 0, tilt: 0, sit: 0, jump: 0, over: 0, arm: [[56, 300, 0], [56, 300, 0]], foot: [[0, 0], [0, 0]] });
  const both = (...a) => [[...a], [...a]], make = o => ({ ...REST(), ...o });
  /* one turn of the walk: u is its phase, d the way it goes (1 right of the picture, -1 left, 0 towards us) */
  function gait(u, d, run) {
    const a = u * 2 * PI, st = run ? 25 : 17, hi = run ? 30 : 15, P = REST();
    for (const q of [0, 1]) {
      const g = q ? 1 : -1, f = a + q * PI, x = -Math.cos(f), air = up(s(f));   /* x: how far this foot is in front, -1 to 1 */
      P.foot[q] = [g * d * x * st - (d ? 7 : 0), air * hi, d || undefined, d * (air * .25 - up(x - .6) * .35)];
      /* each arm goes with the other leg: in front it comes up and in, behind it hangs out */
      P.arm[q] = run ? [56 + x * 20, 250 + x * 22, .35] : [51 + x * 11, 295 + x * 7, 0];
    }
    P.down = 3 + (run ? 6 : 2.5) * Math.cos(a * 2); P.lean = d * (run ? .11 : .04); P.tilt = s(a) * .025; P.jump = run ? up(s(a * 2 - .6)) * 9 : 0; return P;
  }
  const POSE = {
    rest: t => make({ down: 1 + s(t * 2.1) * 1, x: s(t * .55) * 2.5, lean: s(t * .55) * .012, arm: [[55 + s(t * 2.1), 300, 0], [55 + s(t * 2.1 + .4), 300, 0]] }),
    wave: t => make({ over: 1, lean: -.03, arm: [[88 + s(t * 9) * 13, 128, s(t * 9) * .3], [55, 300, 0]], tilt: .05 }),
    bow: t => { const u = .5 - .5 * Math.cos(t * 2.4); return make({ down: u * 10, tilt: .1 * u, lean: .05 * u, arm: [[14, 238, .2], [55, 300, 0]] }); },
    shake: t => make({ arm: [[10, 236, .1], [55, 300, 0]], tilt: s(t * 3) * .05 }),
    cheer: t => make({ over: 1, jump: bob(t, 5) * 16, arm: both(76 + s(t * 10) * 7, 112, .1), foot: both(bob(t, 5) * 4, 0) }),
    clap: t => { const c = bob(t, 7.5); return make({ arm: both(10 + c * 20, 246 - c * 4, -.35), tilt: s(t * 3.7) * .05, down: c * 2 }); },
    jump: t => { const v = s(t * 5.2), h = up(v); return make({ over: 1, jump: h * 52, down: up(-v) * 20, arm: both(mix(60, 84, h), mix(285, 150, h), 0), foot: both(h * 7, h * 9) }); },
    dance: t => make({ over: 1, x: s(t * 4) * 9, down: bob(t, 4) * 8, lean: s(t * 4) * .07, tilt: s(t * 4) * .09, arm: [[78, 205 - s(t * 4) * 62, 0], [78, 205 + s(t * 4) * 62, 0]], foot: [[3, up(s(t * 4)) * 9], [3, up(-s(t * 4)) * 9]] }),
    proud: t => make({ arm: both(43, 292, -1.1), down: s(t * 2) * 1.2, tilt: s(t * 1.7) * .05 }),
    wow: t => make({ over: 1, arm: both(46, 158 + s(t * 6) * 2, .1), down: 3, tilt: s(t * 5) * .02 }),
    shy: t => make({ arm: both(9, 286, -.25), x: s(t * 1.8) * 4, lean: s(t * 1.8) * .03, tilt: .07 * s(t * 1.8), foot: [[0, 0], [-4, up(s(t * 1.8)) * 4]] }),
    excited: t => make({ over: 1, jump: bob(t, 9) * 7, arm: both(58 + s(t * 18) * 4, 196, .2) }),
    tiptoe: t => make({ down: -5, arm: both(70, 272, .6), foot: [[0, up(s(t * 6)) * 12], [0, up(-s(t * 6)) * 12]], lean: s(t * 6) * .03 }),
    hop: t => { const h = bob(t, 6); return make({ jump: h * 30, arm: both(mix(60, 82, h), mix(290, 220, h), 0), foot: [[0, 2], [-5, 22]], lean: -.04 }); },
    hold: t => make({ arm: both(20, 262, -.5), down: 1 + s(t * 2) }),
    carry: t => make({ arm: both(20, 262, -.5) }),
    drink: t => { const u = sm(-.2, .7, s(t * 1.7)); return make({ over: 1, arm: [[mix(18, 8, u), mix(252, 180, u), mix(-.3, 0, u)], [55, 300, 0]], tilt: -.05 * u }); },
    page: t => make({ arm: [[24, 250, -.5], [24 - 14 * up(s(t * .9)) ** 6, 250, -.5]], tilt: .05 + s(t * .9) * .03 }),
    write: t => make({ arm: [[22 + s(t * 7) * 6, 256 + s(t * 11) * 3, -.3], [26, 258, -.5]], tilt: .07 }),
    sweep: t => make({ arm: [[26 + s(t * 4) * 14, 262, -.2], [22 - s(t * 4) * 14, 244, -.3]], lean: s(t * 4) * .06, x: s(t * 4) * 5 }),
    wipe: t => make({ arm: [[66 + s(t * 5) * 20, 226 + Math.cos(t * 5) * 12, .4], [50, 298, 0]], lean: -.05 }),
    wash: t => make({ arm: [[14 + s(t * 8) * 7, 262, -.4], [14 - s(t * 8) * 7, 262, -.4]], down: 6, tilt: .05 }),
    box: t => { const u = .5 - .5 * Math.cos(t * 2.6); return make({ down: 34 * u, arm: both(24, mix(252, 300, u), -.4), foot: both(6 * u, 0), tilt: .05 * u }); },
    blocks: t => make({ down: 46, foot: both(12, 0), arm: [[30 + s(t * 3) * 12, 276 - up(s(t * 3)) * 18, -.3], [30 - s(t * 3) * 12, 276 - up(-s(t * 3)) * 18, -.3]], tilt: s(t * 1.5) * .06 }),
    dua: t => make({ over: 0, arm: both(20, 226 + s(t * 1.4) * 1.5, .55), tilt: .03 }),
    point: t => make({ arm: [[55, 300, 0], [138, 190 + s(t * 5) * 3, 0]], lean: .04, tilt: .05 }),
    kick: t => { const u = t * 4.4 % (2 * PI), k = up(s(u)); return make({ arm: both(80, 262, .3), lean: -.05 * k, foot: [[0, 0], [mix(-6, 40, k), k * 26]], jump: k * 4 }); },
    throw: t => { const k = up(s(t * 3.4)); return make({ over: 1, arm: both(mix(22, 34, k), mix(262, 120, k), mix(-.5, 0, k)), down: 8 * (1 - k), tilt: -.05 * k }); },
    sit: t => make({ sit: 1, arm: both(28, 306 + s(t * 2), -.5), tilt: s(t * .9) * .03, foot: [[s(t * 2.4) * 3, 0], [-s(t * 2.4) * 3, 0]] }),
    swing: t => make({ sit: 1, arm: both(62, 212, .2), foot: both(s(t * 1.8) * 4, up(s(t * 1.8)) * 10), lean: .03 * s(t * 1.8) }),
    pet: t => make({ down: 30, foot: both(8, 0), arm: [[50, 312, 0], [92 + s(t * 5) * 10, 288, .3]], lean: .08, tilt: .1 }),
    water: t => make({ arm: [[24, 252, -.4], [70, 244 + s(t * 1.6) * 4, .2]], lean: .04, tilt: .07 }),
    sad: t => make({ arm: both(50, 306, 0), down: 4, tilt: .09 + s(t) * .02 }),
    hug: t => make({ arm: both(96, 240, 0), tilt: .05 }),
  };
  /* goes from the pose shown to the one asked for; k: how quickly (bigger is quicker) */
  function ease(a, b, dt, k = 11) {
    if (!a) return structuredClone(b); const u = 1 - Math.exp(-k * dt); for (const n of ['x', 'down', 'lean', 'tilt', 'sit', 'jump']) a[n] += (b[n] - a[n]) * u;
    for (const q of [0, 1]) { for (let i = 0; i < 3; i++) a.arm[q][i] += ((b.arm[q][i] || 0) - a.arm[q][i]) * u; for (const i of [0, 1, 3]) a.foot[q][i] = (a.foot[q][i] || 0) + ((b.foot[q][i] || 0) - (a.foot[q][i] || 0)) * u; a.foot[q][2] = b.foot[q][2]; }
    /* a forearm passes before the face as long as it is up there */
    a.over = Math.min(a.arm[0][1], a.arm[1][1]) < 215 ? 1 : 0; return a;
  }
  window.MeRig = { Rig, POSE, gait, ease, REST, CROP: ST.join(' '), make };
})();
