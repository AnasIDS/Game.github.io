/* The line a finger follows when writing: the middle of each stroke of the letters, as a row of dots.
   dotLine(mask, step) takes a canvas with the letters filled on it and returns points [{x, y}] in its pixels. */
window.dotLine = (mask, step = 16) => {
  const W = mask.width, H = mask.height, d = mask.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const a = new Uint8Array(W * H); let on = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (d[i * 4 + 3] > 128) { a[i] = 1; on.push(i); } }
  const N = [-W, -W + 1, 1, W + 1, W, W - 1, -1, -W - 1];
  /* thin the shapes down to one pixel (Zhang-Suen) */
  for (let changed = true; changed;) {
    changed = false;
    for (const pass of [0, 1]) {
      const off = [];
      for (const i of on) {
        if (!a[i]) continue; const p = N.map(n => a[i + n]); let b = 0, t = 0; for (let k = 0; k < 8; k++) { b += p[k]; if (!p[k] && p[(k + 1) % 8]) t++; }
        if (b < 2 || b > 6 || t !== 1) continue;
        if (pass ? (p[0] && p[2] && p[6]) || (p[0] && p[4] && p[6]) : (p[0] && p[2] && p[4]) || (p[2] && p[4] && p[6])) continue;
        off.push(i);
      }
      for (const i of off) a[i] = 0; if (off.length) changed = true;
    }
    on = on.filter(i => a[i]);
  }
  /* cut the little whiskers thinning leaves at corners: short branches that run into a fork */
  const near = i => N.filter(n => a[i + n]).map(n => i + n);
  for (const tip of on.filter(i => a[i] && near(i).length === 1)) {
    const path = [tip]; let cur = tip, prev = -1, fork = false;
    while (path.length < step * 2) { const next = near(cur).filter(j => j !== prev && !path.includes(j)); if (!next.length) break; if (near(cur).length > 2) { fork = true; path.pop(); break; } prev = cur; cur = next[0]; path.push(cur); }
    if (fork) for (const i of path) a[i] = 0;
  }
  /* dots at even spaces; every separate mark (the dot of a letter) gets at least one */
  const P = [], far = (x, y) => P.every(q => (q.x - x) ** 2 + (q.y - y) ** 2 >= step * step), seen = new Uint8Array(W * H);
  for (const s of on) {
    if (!a[s] || seen[s]) continue; const q = [s]; seen[s] = 1;
    for (let h = 0; h < q.length; h++) for (const j of near(q[h])) if (!seen[j]) { seen[j] = 1; q.push(j); }
    for (const i of q) { const x = i % W, y = i / W | 0; if (far(x, y)) P.push({ x, y }); }
  }
  return P;
};
