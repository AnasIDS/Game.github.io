/* The plans of the three lands (city, jungle, factories): shared by the game and by the script that paints the ground.
   Units are map units. Streets run between junctions; places sit on the north side of a street. */
const makeLand = o => {
  const { id, W, H, X, Y, cut = [] } = o, RW = 118, J = [12, -24, 6, 20, -10, 16, -18, 10, -6, 14];
  const node = {}; Y.forEach((y, r) => X.forEach((x, k) => node[r + '' + k] = { x: x + J[(k * 3 + r * 5) % 10] * 1.9, y: y + J[(k * 7 + r * 3) % 10] * 1.5 }));
  const cr = (a, b, c, d, t) => { const q = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); return { x: q('x'), y: q('y') }; };
  const edges = [], line = ids => { const p = ids.map(i => node[i]), n = p.length, ext = (a, b) => ({ x: 2 * a.x - b.x, y: 2 * a.y - b.y }); for (let i = 0; i < n - 1; i++) { if (cut.includes(ids[i] + ids[i + 1])) continue; const a = p[i - 1] || ext(p[0], p[1]), d = p[i + 2] || ext(p[n - 1], p[n - 2]), pts = []; for (let k = 0; k <= 28; k++) pts.push(cr(a, p[i], p[i + 1], d, k / 28)); edges.push({ a: ids[i], b: ids[i + 1], pts }); } };
  Y.forEach((_, r) => line(X.map((_, k) => r + '' + k))); X.forEach((_, k) => line(Y.map((_, r) => r + '' + k)));
  const place = {};
  /* roads that leave the land: [place, junction, side] */
  for (const [k, n, side] of o.gates || []) { const a = node[n], x = side < 0 ? -40 : W + 40, pts = []; for (let i = 0; i <= 28; i++) pts.push({ x: a.x + (x - a.x) * i / 28, y: a.y }); node[k] = { x, y: a.y }; const e = { a: n, b: k, pts, gate: k }; edges.push(e); const i = 16, s = { e, i, ...pts[i] }; place[k] = { k, x: s.x, y: s.y - 96, w: 250, stop: s, r: +n[0], gate: 1 }; }
  /* street point under a given x on street row r */
  const at = (r, x) => { let best = null, bd = 1e9; for (const e of edges) if (e.a[0] === String(r) && e.b[0] === String(r) && !e.gate) e.pts.forEach((p, i) => { const d = Math.abs(p.x - x); if (d < bd) { bd = d; best = { e, i, x: p.x, y: p.y }; } }); return best; };
  for (const [k, [r, c, f, w]] of Object.entries(o.spots)) { const s = at(r, X[c] + f * (X[c + 1] - X[c])); place[k] = { k, x: s.x, y: s.y - 96, w, stop: s, r }; }
  /* shortest way between two street points along streets that are open: list of points, or null */
  const route = (from, to, ok = () => true) => {
    if (from.e === to.e) { const a = from.i, b = to.i, p = from.e.pts.slice(Math.min(a, b), Math.max(a, b) + 1); return a > b ? p.reverse() : p; }
    const len = e => e.len ??= e.pts.reduce((s, p, i) => i ? s + Math.hypot(p.x - e.pts[i - 1].x, p.y - e.pts[i - 1].y) : 0, 0);
    const D = {}, prev = {}, Q = new Set(Object.keys(node)); for (const k of Q) D[k] = 1e9; D[from.e.a] = len(from.e) * from.i / 28; D[from.e.b] = len(from.e) * (1 - from.i / 28);
    while (Q.size) { let u = null; for (const k of Q) if (u === null || D[k] < D[u]) u = k; Q.delete(u); if (D[u] > 9e8) break; for (const e of edges) { const v = e.a === u ? e.b : e.b === u ? e.a : null; if (v && ok(e) && D[u] + len(e) < D[v]) { D[v] = D[u] + len(e); prev[v] = [u, e]; } } }
    const da = D[to.e.a] + len(to.e) * to.i / 28, db = D[to.e.b] + len(to.e) * (1 - to.i / 28); if (Math.min(da, db) > 9e8) return null; let end = da < db ? to.e.a : to.e.b, out = end === to.e.a ? to.e.pts.slice(0, to.i + 1) : to.e.pts.slice(to.i).reverse();
    while (prev[end]) { const [u, e] = prev[end]; out = (e.a === u ? e.pts.slice(0, -1) : e.pts.slice(1).reverse()).concat(out); end = u; }
    const s = from.e; return (end === s.b ? s.pts.slice(from.i, -1) : s.pts.slice(1, from.i + 1).reverse()).concat(out);
  };
  const rail = x => (o.railY || H * 2) + Math.sin(x / 520) * 26;
  return { ...o, RW, node, edges, place, rail, at, route, rows: Math.ceil(H / 550), cols: Math.ceil(W / 600) };
};
const span = (n, a, s) => Array.from({ length: n }, (_, i) => a + i * s);
const LANDS = {
  /* the city: nine neighbourhoods of three blocks by two; the girl's house is in the west, the boy's in the east */
  city: makeLand({
    id: 'city', W: 9600, H: 4950, X: span(10, 430, 971), Y: span(6, 660, 750), railY: 4730, round: '25', cut: ['0414', '0717', '2131', '2737', '4454', '4858'], gates: [['toJungle', '40', -1], ['toWorks', '49', 1]],
    spots: { farm: [0, 0, .5, 430], barn: [0, 1, .5, 430], honey: [1, 0, .5, 390], dates: [1, 1, .5, 430],
      market: [0, 3, .5, 450], bakery: [0, 4, .27, 380], kitchen: [0, 4, .73, 400], juice: [1, 3, .5, 390], shop: [1, 5, .5, 380],
      hospital: [0, 6, .5, 450], vet: [0, 7, .5, 380], post: [1, 6, .5, 380], fire: [1, 7, .5, 430],
      garden: [2, 0, .5, 380], west: [2, 1, .5, 560], flowers: [3, 0, .5, 390], sara: [3, 1, .27, 370], art: [3, 1, .73, 380],
      library: [2, 3, .5, 410], school: [2, 4, .45, 490], traffic: [2, 5, .57, 390], mosque: [3, 4, .5, 600], garage: [3, 5, .5, 470],
      park: [2, 6, .5, 430], east: [2, 7, .5, 560], sport: [2, 8, .5, 480], bike: [3, 7, .5, 380], build: [3, 8, .5, 430],
      grandpa: [4, 0, .5, 390], lantern: [4, 1, .73, 480], maryam: [4, 1, .245, 345], recycle: [5, 0, .5, 440], lake: [5, 1, .53, 420],
      khatt: [4, 3, .5, 410], museum: [4, 4, .5, 480], khair: [4, 5, .5, 420], stars: [5, 4, .5, 420],
      tailor: [4, 6, .5, 380], fair: [3, 3, .5, 560], airport: [4, 8, .5, 540], station: [5, 7, .5, 600] },
    zones: [['F', 0, 0], ['M', 1, 0], ['C', 2, 0], ['G', 0, 1], ['K', 1, 1], ['B', 2, 1], ['L', 0, 2], ['T', 1, 2], ['S', 2, 2]],
    river: [[2900, -60], [2870, 250], [2890, 660], [2840, 1050], [2880, 1410], [2850, 1800], [2880, 2160], [2840, 2550], [2870, 2910], [2830, 3300], [2780, 3660], [2640, 3870], [2372, 3960], [2150, 4010]], lake: { x: 1920, y: 4020, rx: 370, ry: 185 },
  }),
  jungle: makeLand({
    id: 'jungle', W: 3600, H: 2750, X: [420, 1330, 2270, 3180], Y: [700, 1500, 2350], cut: ['0111'], gates: [['toCity', '13', 1]],
    spots: { nursery: [0, 0, .5, 420], monkey: [0, 1, .5, 440], parrot: [0, 2, .5, 420], camp: [1, 2, .4, 430], elephant: [1, 0, .5, 460], turtle: [2, 1, .5, 440] },
    river: [[-60, 1840], [240, 1880], [600, 1850], [900, 1900], [1300, 1880], [1600, 1930]], lake: { x: 1800, y: 1900, rx: 330, ry: 150 },
  }),
  beach: makeLand({
    id: 'beach', W: 3600, H: 2750, X: [420, 1330, 2270, 3180], Y: [900, 1600], railY: 300, sea: 2130, cut: ['0111'],
    spots: { bstation: [0, 0, .5, 480], coral: [0, 1, .5, 420], summer: [0, 2, .5, 410], finds: [1, 0, .5, 420], kites: [1, 1, .5, 430], light: [1, 2, .5, 400] },
    river: null, lake: { x: -9e3, y: -9e3, rx: 1, ry: 1 },
  }),
  works: makeLand({
    id: 'works', W: 3600, H: 2750, X: [420, 1330, 2270, 3180], Y: [700, 1500, 2350], railY: 2620, gates: [['toCity', '10', -1]],
    spots: { pottery: [0, 0, .5, 430], textile: [0, 1, .5, 460], paper: [0, 2, .5, 460], water: [1, 0, .5, 440], wood: [1, 1, .5, 430], solar: [1, 2, .5, 460] },
    river: [[-60, 1900], [260, 1930], [620, 1880]], lake: { x: 830, y: 1920, rx: 250, ry: 130 },
  }),
};
{ const { X, Y, W, H, zones, place } = LANDS.city; LANDS.city.zones = zones.map(([k, c, r]) => ({ k, x0: c ? X[c * 3] : 0, x1: c < 2 ? X[c * 3 + 3] : W, y0: r ? Y[r * 2 - 1] + 105 : 0, y1: r < 2 ? Y[r * 2 + 1] + 105 : H })); for (const p of Object.values(place)) p.z = LANDS.city.zones.find(z => p.x >= z.x0 && p.x < z.x1 && p.y > z.y0 && p.y <= z.y1).k; }
let MAP = LANDS.city;
if (typeof module !== 'undefined') module.exports = LANDS;
