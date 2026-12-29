/* The child's own character, drawn in layers as SVG so that every part and colour can change.
   avatarSVG(me, { wave, crop:'face'|'bust' }) returns an <svg> string. View box 320 x 520, feet at y 494. */
'use strict';
(() => {
  const INK = '#4a2a1a'; let uid = 0, defs = '';
  const hex = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16));
  const sh = (c, k) => '#' + hex(c).map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0')).join('');
  const P = (d, f, sw = 2.8, at = '') => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${at}/>`;
  const L = (d, col, w = 2.4, o = 1, at = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}" ${at}/>`;
  const N = (d, f, o = 1, at = '') => `<path d="${d}" fill="${f}" opacity="${o}" ${at}/>`;
  const E = (x, y, rx, ry, f, at = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${at}/>`;
  const OUT = (w = 2.6) => `stroke="${INK}" stroke-width="${w}"`;
  const MIR = s => `<g transform="matrix(-1,0,0,1,320,0)">${s}</g>`;
  const both = s => s + MIR(s);
  const G = (a, b, c2, x2 = .4, y2 = 1) => { const i = 'mg' + ++uid; defs += `<linearGradient id="${i}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`; return `url(#${i})`; };
  const VG = c => G(sh(c, .2), c, sh(c, -.2));
  const clip = (d, s) => { const i = 'mc' + ++uid; defs += `<clipPath id="${i}"><path d="${d}"/></clipPath>`; return `<g clip-path="url(#${i})">${s}</g>`; };
  const SOFT = () => { const i = 'mb' + ++uid; defs += `<filter id="${i}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>`; return `filter="url(#${i})"`; };
  /* a filled shape with soft light on one side and shade on the other, then its outline */
  const solid = (d, col, inner = '', sw = 2.8) => { const f = SOFT(); return N(d, VG(col)) + clip(d, inner + `<path d="${d}" fill="none" stroke="${sh(col, -.45)}" stroke-width="13" opacity=".3" transform="translate(-3,-3)" ${f}/>`) + P(d, 'none', sw); };
  const pat = (kind, col, d) => { const l = sh(col, .55); let s = '';
    for (let y = 205; y < 480; y += kind === 'stripe' ? 16 : 22) if (kind === 'stripe') s += N(`M60,${y}h200v7h-200Z`, l, .8); else for (let x = 66 + (y / 22 % 2 | 0) * 11; x < 260; x += 22) s += kind === 'dot' ? E(x, y, 3.4, 3.4, l) : kind === 'star' ? N(`M${x},${y - 5}l1.5,3.4 3.7,.4-2.8,2.4.9,3.6-3.3-1.9-3.3,1.9.9-3.6-2.8-2.4 3.7-.4Z`, l) : [0, 72, 144, 216, 288].map(a => E(x + Math.cos(a * Math.PI / 180) * 3.4, y + Math.sin(a * Math.PI / 180) * 3.4, 2.5, 2.5, '#fff6e2')).join('') + E(x, y, 2, 2, '#f2ab2e');
    return clip(d, s); };

  /* ---------- body ---------- */
  const DOWN = 'M121,227Q103,262 97,304', UP = 'M121,228Q98,250 80,252Q66,240 60,208';
  const limb = (d, col, w) => L(d, INK, w + 5.4) + L(d, col, w) + L(d, sh(col, .35), w * .22, .55, `transform="translate(${-w * .22},-1)"`) + L(d, sh(col, -.4), w * .24, .28, `transform="translate(${w * .3},1)"`);
  const hand = (sk, up) => up
    ? `<g transform="translate(58,193) rotate(-8)">${[[-9, -4, -15, -20], [-3, -8, -5, -27], [4, -8, 5, -26], [9, -3, 14, -19], [-8, 6, -20, 0]].map(q => L(`M${q[0]},${q[1]}L${q[2]},${q[3]}`, INK, 11.4)).join('')}${E(0, 2, 13, 12.5, sk, OUT())}${[[-9, -4, -15, -20], [-3, -8, -5, -27], [4, -8, 5, -26], [9, -3, 14, -19], [-8, 6, -20, 0]].map(q => L(`M${q[0]},${q[1]}L${q[2]},${q[3]}`, sk, 6.4)).join('')}${E(0, 3, 11, 10, sk)}${L('M-5,6q6,4 10,-1', sh(sk, -.35), 1.8, .7)}</g>`
    : `<g transform="translate(95,313)">${P('M-9,-8Q-13,6 -8,14Q-2,20 5,15Q11,8 9,-8Z', sk)}${P('M7,-6Q15,0 12,9Q8,12 6,5', sk, 2.4)}${L('M-3,7v8M2,7v8', sh(sk, -.4), 1.7, .75)}</g>`;
  const arm = (sk, sl, up) => { const d = up ? UP : DOWN; let s = hand(sk, up);
    s += limb(d, sk, 16); if (!sl) return s;
    if (sl.len === 'short') s += limb(up ? 'M121,228Q108,243 98,248' : 'M121,227Q112,243 107,259', sl.col, 27);
    else { s += limb(up ? 'M121,228Q98,250 80,252Q67,240 62,217' : 'M121,227Q103,262 98,297', sl.col, sl.w || 24); if (sl.cuff) { const q = up ? 'M52,216L73,211' : 'M85,295L112,299'; s += L(q, INK, 12.4) + L(q, sl.cuff, 7.4); } }
    return s; };
  const LEG = 'M127,318Q126,390 131,462L155,462Q158,390 159,332Z';

  /* ---------- clothes. each returns { sl: sleeves, body, long } ---------- */
  const TEE = 'M120,216Q140,206 160,207Q180,206 200,216Q206,250 202,290L204,326Q160,335 116,326L118,290Q114,250 120,216Z';
  const neckline = (c, deep) => P(`M138,207Q160,${deep ? 236 : 224} 182,207Q160,214 138,207Z`, sh(c, -.25), 2.2);
  const folds = (c, s) => L(s || 'M126,300q6,10 4,22M194,296q-6,12 -3,26M133,262q8,4 14,2', sh(c, -.4), 2, .55);
  const collar = c => P('M140,206L160,226L146,240L132,214Z', c, 2.2) + P('M180,206L160,226L174,240L188,214Z', c, 2.2);
  const btn = (ys, c = '#fff6e2') => ys.map(y => E(160, y, 3.1, 3.1, c, OUT(1.5))).join('');
  const skirtTo = (y, w) => `M121,284Q160,292 199,284Q${204 + w * .4},${y - 80} ${200 + w},${y - 4}Q160,${y + 12} ${120 - w},${y - 4}Q${116 - w * .4},${y - 80} 121,284Z`;
  const BOD = 'M120,216Q140,206 160,207Q180,206 200,216Q205,250 199,290Q160,298 121,290Q115,250 120,216Z';
  const long = (y, w) => `M120,216Q140,206 160,207Q180,206 200,216Q205,250 203,290Q${206 + w * .3},${y - 80} ${200 + w},${y - 5}Q160,${y + 8} ${120 - w},${y - 5}Q${114 - w * .3},${y - 80} 117,290Q115,250 120,216Z`;
  const TOP = {
    tee: (c, sk) => ({ sl: { col: c, len: 'short' }, body: solid(TEE, c, folds(c)) + neckline(c) + N('M160,247l5,10.500 11.500,1.300-8.500,7.700 2.300,11.300-10.300-5.700-10.300,5.700 2.300-11.300-8.500-7.700 11.500-1.300Z', '#fff6e2', .92) }),
    stripe: c => ({ sl: { col: c }, body: solid(TEE, c, pat('stripe', c, TEE) + folds(c)) + neckline(c) }),
    shirt: c => ({ sl: { col: c, cuff: sh(c, .4) }, body: solid(TEE, c, folds(c)) + L('M160,226V328', sh(c, -.45), 2.2) + btn([246, 268, 290, 312]) + collar(sh(c, .35)) + P('M176,250h17v15q-8,6 -17,0Z', sh(c, .12), 1.8) }),
    hoodie: c => ({ sl: { col: c, w: 27, cuff: sh(c, -.22) }, body: solid(TEE, c, folds(c) + N('M112,316Q160,328 208,316V340H112Z', sh(c, -.22))) + P('M134,276h52l10,34q-36,9 -72,0Z', sh(c, .1), 2.2) + P('M130,214Q132,196 160,202Q188,196 190,214Q176,236 160,234Q144,236 130,214Z', sh(c, -.14)) + P('M142,211Q160,222 178,211Q160,230 142,211Z', sh(c, -.4), 2) + L('M151,232v20M169,232v16', '#fff6e2', 3.4) }),
    jersey: c => ({ sl: { col: c, len: 'short' }, body: solid(TEE, c, N('M112,206H132L128,340H112ZM208,206H188L192,340H208Z', '#fff6e2', .9) + folds(c)) + neckline('#fff6e2', 1) + `<text x="160" y="284" font-family="Marhey,'Baloo Bhaijaan 2',sans-serif" font-size="44" font-weight="700" fill="#fff6e2" stroke="${INK}" stroke-width="3" paint-order="stroke" text-anchor="middle">٧</text>` }),
    cardigan: c => { const o = 'M120,216Q134,207 142,206Q144,260 152,328Q130,331 114,326L118,290Q114,250 120,216Z'; return { sl: { col: c, w: 26, cuff: sh(c, -.18) }, body: solid(TEE, '#fff3dc', pat('dot', '#f2a9b8', TEE)) + neckline('#fff3dc') + both(solid(o, c, L('M126,240q8,6 14,4M122,280q10,6 18,3', sh(c, -.35), 2, .5)) + L('M143,214Q145,262 151,322', sh(c, -.3), 4, .6)) }; },
    vest: c => { const o = 'M121,216Q134,207 141,206L156,254V330Q134,333 115,326L118,290Q116,250 121,216Z'; return { sl: { col: '#fffaf0', cuff: '#f1e3c8' }, body: solid(TEE, '#fffaf0', '') + collar('#ffffff') + both(solid(o, c, folds(c, 'M126,300q6,10 4,22')) + P('M124,286h22v13q-11,4 -22,0Z', sh(c, .14), 1.8)) + btn([268, 286, 304], '#f3c64e') }; },
    rain: c => { const d = long(372, 12); return { sl: { col: c, w: 29, cuff: sh(c, -.2) }, body: solid(d, c, folds(c, 'M122,310q6,24 0,56M196,304q-6,30 2,60')) + L('M160,226V370', sh(c, -.4), 2.6) + btn([250, 280, 310, 340], '#fff6e2') + P('M124,318h26v20q-13,6 -26,0ZM196,318h-26v20q13,6 26,0Z', sh(c, .12), 2) + P('M130,215Q134,198 160,203Q186,198 190,215Q174,236 160,230Q146,236 130,215Z', sh(c, .12)) }; },
    /* girls */
    blouse: c => ({ sl: { col: c, w: 28, cuff: '#fff6e2' }, body: solid(TEE, c, folds(c)) + L('M160,232V326', sh(c, -.4), 2) + btn([252, 274, 296]) + both(P('M160,226Q142,240 128,226Q126,212 139,206Q148,216 160,218Z', '#fff6e2', 2.2)) }),
    dress: c => { const d = skirtTo(432, 34); return { long: 1, sl: { col: c, w: 26, cuff: '#fff6e2' }, body: solid(d, c, pat('flower', c, d) + [-26, -9, 9, 26].map(k => L(`M${160 + k},296Q${160 + k * 1.5},360 ${160 + k * 2.3},430`, sh(c, -.4), 2.4, .5)).join('')) + solid(BOD, c, pat('flower', c, BOD)) + P('M119,280Q160,291 201,280L201,294Q160,305 119,294Z', sh(c, -.25)) + both(P('M160,226Q142,240 128,226Q126,212 139,206Q148,216 160,218Z', '#fff6e2', 2.2)) }; },
    tiers: c => { const t = (y0, y1, w0, w1, k) => { const n = 7, X = i => 160 - w1 + 2 * w1 * i / n; let d = `M${160 - w0},${y0}Q160,${y0 + 8} ${160 + w0},${y0}L${160 + w1},${y1}`; for (let i = n - 1; i >= 0; i--) d += `Q${X(i + .5)},${y1 + 13} ${X(i)},${y1}`; return solid(d + 'Z', k, [...Array(6)].map((_, i) => L(`M${160 - w0 + (i + 1) * 2 * w0 / 7},${y0 + 5}L${160 - w1 + (i + 1) * 2 * w1 / 7},${y1}`, sh(k, -.35), 2, .5)).join('')); }; return { long: 1, sl: { col: c, w: 28, cuff: sh(c, .45) }, body: t(382, 428, 62, 76, sh(c, .5)) + t(334, 384, 50, 65, sh(c, .25)) + t(286, 336, 39, 53, c) + solid(BOD, c, pat('dot', c, BOD)) + P('M119,280Q160,291 201,280L201,293Q160,304 119,293Z', sh(c, .5)) + P('M160,291q-20,-13 -23,0q2,13 23,1q21,12 23,-1q-3,-13 -23,0Z', sh(c, .5), 2.2) + neckline(c) }; },
    pinny: c => { const d = skirtTo(420, 28), b = 'M136,238h48l9,52q-33,8 -66,0Z'; return { long: 1, sl: { col: '#fff3dc', cuff: '#ffffff' }, body: solid(BOD, '#fff3dc', '') + solid(d, c, [-22, 0, 22].map(k => L(`M${160 + k},300Q${160 + k * 1.4},360 ${160 + k * 2},420`, sh(c, -.4), 2.4, .5)).join('')) + solid(b, c, '') + both(L('M140,242L131,212', INK, 11) + L('M140,242L131,212', c, 6.5) + E(141, 246, 3.6, 3.6, '#f3c64e', OUT(1.5))) + P('M119,282Q160,292 201,282L201,295Q160,305 119,295Z', sh(c, -.2)) + P('M146,328h28v20q-14,8 -28,0Z', sh(c, .14), 2) + both(P('M160,224Q144,236 131,224Q130,212 139,206Q148,215 160,217Z', '#ffffff', 2.2)) }; },
    abaya: c => { const d = long(462, 30); return { long: 2, sl: { col: c, w: 33, cuff: '#f3c64e' }, body: solid(d, c, [-26, 26].map(k => L(`M${160 + k},290Q${160 + k * 1.2},380 ${160 + k * 1.7},460`, sh(c, -.4), 2.6, .5)).join('') + N('M151,226H169V480H151Z', sh(c, .16))) + L('M151,228V462M169,228V462', '#f3c64e', 3) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => N(`M160,${240 + i * 28}l5,8-5,8-5-8Z`, '#f3c64e')).join('') + L('M93,448Q160,466 227,448', '#f3c64e', 3.4) + neckline(c) }; },
    /* boys */
    thobe: c => { const d = long(458, 14); return { long: 2, sl: { col: c, w: 28, cuff: sh(c, -.1) }, body: solid(d, c, [-24, 22].map(k => L(`M${160 + k},300Q${160 + k},380 ${160 + k * 1.3},456`, sh(c, -.35), 2.4, .55)).join('')) + L('M160,222V296M166,222V296', sh(c, -.4), 2) + btn([238, 256, 274, 292], sh(c, -.1)) + P('M138,214Q138,200 160,205Q182,200 182,214Q168,222 163,224H157Q152,222 138,214Z', sh(c, .3), 2.4) + P('M176,252h17v16q-8,6 -17,0Z', sh(c, .25), 1.8) }; },
    bisht: c => { const t = TOP.thobe('#fbf6ea'), o = 'M124,213Q134,207 144,206Q142,320 150,456Q118,464 88,450Q104,330 112,262Q112,224 124,213Z'; return { long: 2, sl: { col: c, w: 35, cuff: '#f3c64e' }, body: t.body + both(solid(o, c, L('M112,300Q108,380 104,450', sh(c, -.35), 2.6, .5)) + L('M143,212Q141,320 149,450', '#f3c64e', 5) + L('M143,212Q141,320 149,450', '#fff3c4', 1.4)) }; },
    overall: c => ({ sl: { col: '#f6c75a', len: 'short' }, over: b => solid(TEE, '#f6c75a', pat('stripe', '#f6c75a', TEE)) + neckline('#f6c75a') + solid('M136,240h48l6,46Q202,292 203,330Q160,338 117,330Q118,292 130,286Z', c, L('M124,312q36,8 72,0', sh(c, -.35), 2, .6)) + both(L('M140,244L130,213', INK, 11.6) + L('M140,244L130,213', c, 7) + E(141, 249, 3.8, 3.8, '#f3c64e', OUT(1.5))) + P('M145,258h30v19q-15,7 -30,0Z', sh(c, .16), 2), legs: c }),
  };
  const BOTTOM = {
    pants: c => both(solid(LEG, c, L('M144,340Q146,400 146,460', sh(c, -.35), 2, .5))),
    jeans: c => both(solid(LEG, c, L('M133,330Q132,400 137,460', sh(c, .5), 1.8, .8, 'stroke-dasharray="4 4"') + N('M120,450H160V470H120Z', sh(c, .4)) + E(144, 402, 8, 6, sh(c, .25)))),
    wide: c => both(solid('M125,316Q116,390 118,458L157,458Q160,390 160,330Z', c, L('M136,330Q132,400 132,456M148,340Q148,400 146,456', sh(c, -.35), 2, .5))),
    shorts: (c, sk) => both(P(LEG, sk) + solid('M124,316Q121,370 124,412L158,412Q160,370 160,330Z', c, L('M130,402h26', sh(c, .5), 2, .8))),
    skirt: c => solid(skirtTo(440, 26).replace(/284/g, '312').replace('292', '320'), c, [-24, -8, 8, 24].map(k => L(`M${160 + k},326Q${160 + k * 1.4},380 ${160 + k * 2},440`, sh(c, -.4), 2.4, .5)).join('') + L('M80,420Q160,440 240,420', sh(c, .5), 5, .8)),
    pleat: c => solid(skirtTo(430, 34).replace(/284/g, '312').replace('292', '320'), c, [-34, -20, -7, 7, 20, 34].map((k, i) => N(`M${160 + k - 6},318L${160 + k * 2.1 - 13},444L${160 + k * 2.1 + 3},444L${160 + k},318Z`, sh(c, -.22), .8)).join('')),
  };
  const SHOE = {
    sneak: c => both(P('M130,456H156V474Q158,488 150,493H116Q106,490 111,478Q122,474 130,466Z', VG(c)) + P('M110,485Q132,490 156,484Q158,494 150,495H116Q107,494 110,485Z', '#fffaf0', 2.2) + L('M126,470l9,6M131,465l9,6', '#fffaf0', 3)),
    sandal: (c, sk) => both(P('M131,458H155V478Q156,488 148,490H118Q110,488 114,480Q125,476 131,466Z', sk) + P('M110,487Q132,491 157,485V495H112Q107,493 110,487Z', sh(c, -.3), 2.2) + L('M117,484L140,470M131,466h25', INK, 9) + L('M117,484L140,470M131,466h25', c, 5)),
    boots: c => both(P('M126,436H159V476Q160,490 151,494H114Q104,491 109,478Q122,474 126,466Z', VG(c)) + P('M124,432H161V444H124Z', sh(c, .3), 2.4) + L('M109,487Q132,491 158,486', sh(c, -.45), 4)),
    mary: c => both(P('M131,456H155V480H131Z', '#fff6e2') + P('M112,481Q124,473 131,473Q142,484 156,470V486Q156,494 148,494H116Q106,491 112,481Z', VG(c)) + L('M131,472Q144,478 156,468', INK, 8) + L('M131,472Q144,478 156,468', c, 4.2) + L('M117,481q4,-3 8,-4', '#fff', 2.4, .7)),
    formal: c => both(P('M131,456H155V480H131Z', '#4a4a5a') + P('M111,482Q124,470 134,470H156V486Q156,494 148,494H115Q105,491 111,482Z', VG(c)) + L('M116,481q6,-4 12,-5', '#fff', 2.6, .6) + L('M108,491H154', INK, 3.4)),
  };

  /* ---------- hair. b: behind the body, m: behind the head, f: over the face ---------- */
  const strands = (c, d) => L(d, sh(c, .4), 3, .6) + '', dark = (c, d) => L(d, sh(c, -.4), 2.2, .6);
  const CAP = low => `M95,${low}C80,44 240,44 225,${low}`;
  const H = (d, c, hi = '', lo = '') => { return N(d, G(sh(c, .24), c, sh(c, -.22))) + clip(d, strands(c, hi || 'M112,92Q134,64 168,66') + dark(c, lo || 'M160,62Q150,80 128,100')) + P(d, 'none'); };
  const FR = { // fringes
    part: 'M95,140C80,40 240,40 225,140Q221,112 203,96Q176,100 151,82Q140,104 116,108Q101,120 95,140Z',
    mid: 'M95,144C80,40 240,40 225,144Q222,110 190,96Q170,90 160,72Q150,90 130,96Q98,110 95,144Z',
    bang: 'M95,146C80,40 240,40 225,146Q221,126 215,112Q210,118 200,113Q192,121 180,114Q170,122 159,114Q148,122 138,113Q126,121 118,112Q106,118 104,114Q98,128 95,146Z',
    up: 'M96,132C84,44 236,44 224,132Q220,104 196,90Q160,76 124,90Q100,104 96,132Z',
  };
  const bobble = (x, y, c, r = 7) => E(x, y, r, r, c, OUT(2.2)) + E(x - 2, y - 2, r * .3, r * .3, '#fff', 'opacity=".8"');
  const bowAt = (x, y, c, k = 1) => `<g transform="translate(${x},${y}) scale(${k})">${P('M0,0Q-22,-18 -25,-2Q-24,16 0,2Q24,16 25,-2Q22,-18 0,0Z', VG(c), 2.4)}${E(0, 0, 5.4, 6, sh(c, -.14), OUT(2.2))}</g>`;
  const braid = (pts, c, tie) => pts.map(([x, y, r], i) => E(x, y, r, r * .86, G(sh(c, .22), c, sh(c, -.25)), OUT(2.5) + ` transform="rotate(${i % 2 ? 24 : -24} ${x} ${y})"`) + L(`M${x - r * .5},${y - r * .1}q${r * .5},${-r * .45} ${r},0`, sh(c, .4), 2, .6)).join('') + tie;
  const curls = (pts, c) => pts.map(([x, y, r]) => E(x, y, r, r, sh(c, -.12), OUT(5))).join('') + pts.map(([x, y, r]) => E(x, y, r, r, G(sh(c, .2), c, sh(c, -.2)))).join('') + pts.map(([x, y, r]) => L(`M${x - r * .5},${y - r * .15}q${r * .3},${-r * .55} ${r * .8},${-r * .2}`, sh(c, .42), 2.4, .65) + L(`M${x - r * .3},${y + r * .4}q${r * .5},${r * .2} ${r * .7},${-r * .3}`, sh(c, -.35), 2, .5)).join('');
  const HAIR = {
    braids: (c, t) => ({ b: both(braid([[96, 158, 14], [89, 178, 14], [85, 199, 13.500], [83, 220, 13], [83, 240, 12], [84, 258, 11]], c, P('M77,268Q84,292 92,268Z', c, 2.4) + bowAt(84, 268, t, .62))), f: H(FR.mid, c, 'M112,92Q128,66 154,62M208,92Q196,72 176,64', 'M160,62V74') }),
    long: (c, t) => ({ b: H('M96,110C70,60 250,60 224,110Q250,190 236,286Q222,302 206,290L200,200H120L114,290Q98,302 84,286Q70,190 96,110Z', c, 'M94,170Q88,230 96,284M226,170Q232,230 224,284', 'M106,190Q102,240 106,286M214,190Q218,240 214,286'), f: H(FR.part, c) }),
    pony: (c, t) => ({ b: H('M196,70Q250,50 262,110Q270,170 244,214Q246,170 226,140Q206,110 196,70Z', c, 'M224,78Q250,110 246,170', 'M212,92Q238,130 240,180'), f: H(FR.part, c) + bobble(208, 74, t, 9) }),
    buns: (c, t) => ({ b: both(E(108, 66, 25, 24, G(sh(c, .24), c, sh(c, -.22)), OUT()) + L('M96,62q12,-14 24,-2M98,76q10,8 20,2', sh(c, .4), 2.6, .6)), f: H(FR.mid, c, 'M112,92Q128,66 154,62M208,92Q196,72 176,64', 'M160,62V74') + both(bobble(120, 78, t, 6)) }),
    curly: (c, t) => ({ b: curls([[92, 128, 24], [228, 128, 24], [84, 162, 24], [236, 162, 24], [92, 194, 22], [228, 194, 22], [112, 210, 18], [208, 210, 18]], c), f: curls([[104, 104, 19], [216, 104, 19], [118, 82, 20], [202, 82, 20], [140, 68, 20], [180, 68, 20], [160, 64, 19], [134, 92, 13], [160, 88, 14], [186, 92, 13]], c) }),
    bob: (c, t) => ({ b: H('M96,110C74,56 246,56 224,110Q240,160 230,196Q214,208 202,194H118Q106,208 90,196Q80,160 96,110Z', c, 'M92,140Q86,170 94,192', 'M226,150Q232,176 224,194'), f: H(FR.bang, c, 'M112,86Q134,64 168,66', 'M140,80Q136,98 138,110M182,80Q184,98 180,111') }),
    side: (c, t) => ({ b: '', m: '', o: braid([[204, 180, 15], [212, 200, 15], [214, 221, 14.500], [212, 242, 14], [208, 262, 13], [204, 280, 12]], c, P('M196,290Q204,318 212,290Z', c, 2.4) + bowAt(204, 291, t, .66)), f: H(FR.part, c) }),
    pixie: (c, t) => ({ b: H('M96,110C78,56 242,56 224,110Q234,150 222,172Q160,190 98,172Q86,150 96,110Z', c), f: H('M94,150C74,38 246,38 226,150Q222,122 214,108Q190,112 172,96Q150,118 112,112Q98,126 94,150Z', c, 'M110,90Q134,62 172,66M150,94q22,-6 32,-22', 'M172,96Q180,84 178,70') }),
    /* boys */
    swept: c => ({ b: H('M97,120C80,56 240,56 223,120Q226,146 220,156H100Q94,146 97,120Z', c), f: H('M96,136C88,96 86,66 118,60Q132,40 168,46Q206,44 220,76Q232,98 224,136Q220,114 212,102Q188,106 170,92Q146,112 112,106Q100,118 96,136Z', c, 'M116,82Q138,58 176,60M150,88q26,-6 36,-22', 'M170,92Q184,80 186,66M128,104Q136,92 138,78') }),
    curls: c => ({ b: '', f: curls([[101, 116, 14], [219, 116, 14], [104, 96, 17], [216, 96, 17], [118, 76, 19], [202, 76, 19], [140, 62, 19], [180, 62, 19], [160, 57, 18], [128, 96, 13], [148, 88, 14], [172, 88, 14], [192, 96, 13]], c) }),
    spiky: c => ({ b: H('M97,120C80,60 240,60 223,120Q226,146 220,154H100Q94,146 97,120Z', c), f: H('M95,138Q86,104 98,84L88,72L112,68L108,48L134,56L140,34L160,50L182,34L188,56L212,50L208,70L232,74L222,86Q234,108 225,138Q221,114 212,104L200,112L190,98L176,110L160,96L146,110L132,98L122,112L110,102Q99,116 95,138Z', c, 'M118,80l12,-8M150,68l10,-10M186,72l12,-8', 'M132,98l4,-18M190,98l-4,-18') }),
    buzz: c => ({ b: '', f: N('M97,130C84,48 236,48 223,130Q219,106 206,94Q160,80 114,94Q101,106 97,130Z', G(sh(c, .24), c, sh(c, -.1)), .95) + P('M97,130C84,48 236,48 223,130Q219,106 206,94Q160,80 114,94Q101,106 97,130Z', 'none') + strands(c, 'M118,82Q136,66 162,66') }),
    wavy: c => ({ b: H('M96,110C74,54 246,54 224,110Q242,150 230,184Q218,196 208,182H112Q102,196 90,184Q78,150 96,110Z', c), f: H('M94,146C72,36 248,36 226,146Q224,122 212,106Q204,116 192,102Q180,112 166,92Q152,112 138,100Q128,116 112,106Q98,122 94,146Z', c, 'M110,88Q132,60 172,64', 'M166,92Q174,80 172,66M138,100Q140,84 146,74') }),
    afro: c => ({ b: curls([[92, 116, 26], [228, 116, 26], [98, 84, 28], [222, 84, 28], [90, 142, 18], [230, 142, 18]], c), f: curls([[112, 72, 26], [208, 72, 26], [136, 52, 26], [184, 52, 26], [160, 46, 26], [122, 92, 15], [146, 84, 17], [174, 84, 17], [198, 92, 15]], c) }),
    neat: c => ({ b: H('M97,120C80,60 240,60 223,120Q226,144 221,152H99Q94,144 97,120Z', c), f: H('M96,134C84,60 108,50 128,56Q170,38 206,60Q234,76 224,134Q220,108 210,98Q164,96 132,76Q124,96 110,102Q99,114 96,134Z', c, 'M140,70Q172,56 206,76M150,80Q180,74 208,88', 'M132,76Q126,66 128,57') }),
    bowl: c => ({ b: H('M96,110C78,56 242,56 224,110Q232,148 224,166H96Q88,148 96,110Z', c), f: H('M93,142C74,38 246,38 227,142Q222,130 218,116Q190,124 160,117Q130,124 102,116Q98,130 93,142Z', c, 'M112,88Q134,62 170,64', 'M146,70Q138,94 140,116M184,72Q188,94 184,117') }),
  };

  /* ---------- things for the head ---------- */
  const HEAD = {
    bow: c => ({ f: bowAt(206, 74, c, 1.05) }),
    band: c => ({ f: L('M98,110Q110,60 160,58Q210,60 222,110', INK, 14) + L('M98,110Q110,60 160,58Q210,60 222,110', c, 9) + L('M112,86Q128,66 156,63', sh(c, .5), 2.6, .7) }),
    crown: c => ({ f: L('M98,106Q112,68 160,66Q208,68 222,106', '#5f9a44', 7) + [[102, 100], [116, 82], [136, 71], [160, 67], [184, 71], [204, 82], [218, 100]].map(([x, y], i) => [0, 72, 144, 216, 288].map(a => E(x + Math.cos(a / 57.3) * 6.500, y + Math.sin(a / 57.3) * 6.500, 5.500, 5.500, i % 2 ? '#fff6e2' : c, OUT(1.6))).join('') + E(x, y, 4.500, 4.500, '#f2ab2e', OUT(1.4))).join('') }),
    sun: c => ({ f: P('M66,108Q100,82 160,82Q220,82 254,108Q240,124 214,112Q160,96 106,112Q80,124 66,108Z', VG('#f0d08a')) + P('M104,96Q100,38 160,36Q220,38 216,96Q160,82 104,96Z', VG('#f3d694')) + P('M103,98Q160,82 217,98L216,82Q160,66 104,82Z', c) + L('M122,58q14,-12 34,-13', '#fff', 3, .6) }),
    captain: c => ({ hide: 1, f: P('M92,84Q88,40 160,34Q232,40 228,84Q160,66 92,84Z', '#fffdf6') + P('M97,106L94,82Q160,64 226,82L223,106Q160,88 97,106Z', c) + P('M112,104Q160,88 208,104Q200,124 160,118Q120,124 112,104Z', '#2a2f45') + L('M160,68V88M152,82Q160,92 168,82M154,73H166', '#f6c343', 3) }),
    straw: c => ({ f: P('M58,112Q100,78 160,78Q220,78 262,112Q246,130 214,114Q160,96 106,114Q74,130 58,112Z', VG('#f3d694')) + P('M104,96Q102,36 160,34Q218,36 216,96Q160,80 104,96Z', VG('#f7e0a6')) + P('M103,98Q160,80 217,98L216,80Q160,62 104,80Z', c) + [0, 72, 144, 216, 288].map(a => E(200 + Math.cos(a / 57.3) * 9, 78 + Math.sin(a / 57.3) * 9, 7, 7, '#fff6e2', OUT(1.8))).join('') + E(200, 78, 6, 6, '#f2ab2e', OUT(1.6)) }),
    wool: c => ({ hide: 1, f: P('M95,112Q90,40 160,38Q230,40 225,112Z', VG(c)) + clip('M95,112Q90,40 160,38Q230,40 225,112Z', L('M120,108Q122,70 146,42M160,108V40M200,108Q198,70 174,42', sh(c, -.35), 2.6, .6)) + P('M90,98Q160,82 230,98Q234,110 229,121Q160,104 91,121Q86,110 90,98Z', sh(c, .35)) + E(160, 32, 15, 14, '#fff6e2', OUT()) }),
    hijab: c => { const o = 'M160,46C222,44 236,92 233,136Q232,176 216,198Q232,214 230,240Q196,266 160,262Q124,266 90,240Q88,214 104,198Q88,176 87,136C84,92 98,44 160,46ZM160,80C118,80 106,108 106,138Q108,186 160,194Q212,186 214,138C214,108 202,80 160,80Z'; return { all: 1, o: `<g>${N(o, G(sh(c, .24), c, sh(c, -.2)), 1, 'fill-rule="evenodd"')}${L('M104,198Q130,214 160,212Q190,214 216,198M112,224Q150,244 206,206M100,238Q150,252 220,226', sh(c, -.38), 2.4, .6)}${L('M104,96Q116,64 152,60', sh(c, .55), 4, .55)}${P(o, 'none', 2.8, 'fill-rule="evenodd"')}${L('M112,112Q122,86 160,84Q198,86 208,112', sh(c, .45), 3, .7)}</g>` }; },
    kufi: c => ({ hide: 1, f: P('M99,102Q100,50 160,48Q220,50 221,102Q160,84 99,102Z', VG(c)) + clip('M99,102Q100,50 160,48Q220,50 221,102Q160,84 99,102Z', L('M96,88Q160,68 224,88', sh(c, -.35), 2.4, .8) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => N(`M${108 + i * 15},${92 - Math.sin((i + .5) / 8 * 3.14) * 10}l5,-7 5,7-5,7Z`, sh(c, -.28))).join('') + L('M124,66Q160,54 196,66', sh(c, -.3), 2, .6)) }),
    cap: c => ({ hide: 1, f: P('M97,108Q94,46 160,44Q226,46 223,108Q160,90 97,108Z', VG(c)) + L('M160,46V92M126,54Q118,74 119,98M194,54Q202,74 201,98', sh(c, -.35), 2.2, .6) + P('M97,108Q160,86 223,108Q214,126 160,116Q106,126 97,108Z', sh(c, -.22)) + E(160, 44, 6, 4, sh(c, -.2), OUT(2)) + N('M160,62l4,8.400 9.200,1-6.800,6.200 1.800,9-8.200-4.600-8.200,4.600 1.800-9-6.800-6.200 9.200-1Z', '#fff6e2') }),
    ghutra: c => { const o = 'M96,96Q96,44 160,42Q224,44 224,96Q244,150 238,232Q214,246 200,222Q218,160 210,108Q160,84 110,108Q102,160 120,222Q106,246 82,232Q76,150 96,96Z'; let k = ''; for (let i = 0; i < 26; i++) k += L(`M${70 + i * 8},30V250`, c, 1.7, .55) + L(`M60,${30 + i * 9}H260`, c, 1.7, .55); return { all: 1, keepb: 0, o: N(o, '#fffaf0') + clip(o, k + L('M98,120Q92,180 100,230M222,120Q228,180 220,230', '#b9a58a', 3, .5)) + P(o, 'none') + L('M100,88Q160,62 220,88', INK, 9) + L('M99,78Q160,52 221,78', INK, 8) + L('M108,82Q160,62 206,80', '#7a6a60', 2, .7) }; },
  };
  const GLASS = {
    round: c => both(`<circle cx="134" cy="137" r="19" fill="#fff" fill-opacity=".16" stroke="${c}" stroke-width="4"/>` + L('M115,134L101,130', c, 3.6)) + L('M153,134Q160,129 167,134', c, 3.6),
    square: c => both(`<rect x="114" y="121" width="40" height="32" rx="9" fill="#fff" fill-opacity=".16" stroke="${c}" stroke-width="4"/>` + L('M114,132L101,129', c, 3.6)) + L('M154,133Q160,129 166,133', c, 3.6),
  };
  const EXTRA = {
    bag: c => ({ b: solid('M106,226Q160,206 214,226Q222,280 214,316Q160,328 106,316Q98,280 106,226Z', c), f: both(L('M131,213Q124,246 126,292', INK, 13.4) + L('M131,213Q124,246 126,292', c, 8.4) + P('M120,258h13v9h-13Z', '#f3c64e', 1.8)) }),
    scarf: c => ({ f: P('M176,214Q196,250 188,296L170,294Q176,250 162,222Z', VG(c)) + L('M171,284L187,286', '#fff6e2', 4) + P('M124,206Q160,226 196,206Q202,218 194,228Q160,244 126,228Q118,218 124,206Z', VG(c)) + L('M138,218l-3,13M160,222v14M182,218l3,13', '#fff6e2', 4, .85) }),
    apron: c => ({ f: solid('M138,232h44l5,40Q208,276 209,388Q160,400 111,388Q112,276 133,272Z', c, pat('stripe', c, 'M111,380H209V400H111Z')) + both(L('M140,234L134,212', INK, 8) + L('M140,234L134,212', '#fff6e2', 4)) + P('M136,316h48v30q-24,10 -48,0Z', sh(c, .2), 2.2) + N('M160,262c-9,-10 -20,2 0,15c20,-13 9,-25 0,-15Z', '#e2566a') }),
    helper: c => ({ f: both(solid('M121,216Q132,208 141,206L154,250V326Q134,330 115,325L118,290Q116,250 121,216Z', c, N('M100,268H160V282H100Z', '#fff6d0'))) + E(136, 246, 8, 8, '#fff6e2', OUT(1.8)) + N('M136,243c-3.500,-4 -8,1 0,6c8,-5 3.500,-10 0,-6Z', '#e2566a') }),
    /* sold only at the seaside */
    float: c => ({ f: E(160, 314, 84, 30, c, OUT(3)) + [-62, -22, 22, 62].map((x, i) => N(`M${148 + x},${288 + Math.abs(x) * .1}h24l${x * .1},50h-24Z`, '#fffaf0', .9)).join('') + P('M112,306Q160,328 208,306Q200,296 160,296Q120,296 112,306Z', 'none', 2.4) + E(238, 284, 15, 14, c, OUT()) + E(243, 281, 2.4, 3, '#2a1a10') + P('M250,286l15,3-14,6Z', '#f2863a', 2) }),
    lifev: c => ({ f: both(solid('M120,214Q130,206 142,206L155,240V322Q134,328 114,322L116,290Q112,250 120,214Z', c, N('M100,250H160V262H100Z', '#fffaf0') + N('M100,290H160V302H100Z', '#fffaf0'))) + P('M148,268h24v12h-24Z', '#4a4f55', 2) }),
    neck: c => ({ f: L('M130,208Q160,256 190,208', INK, 5.4) + L('M130,208Q160,256 190,208', '#f6e2c0', 2.6) + [[138, 220], [148, 229], [172, 229], [182, 220]].map(([x, y]) => E(x, y, 5, 5, '#fff8ee', OUT(1.8))).join('') + P('M160,250Q144,244 146,234Q152,224 160,226Q168,224 174,234Q176,244 160,250Z', c, 2.2) + L('M160,247V230M155,245L151,233M165,245L169,233', sh(c, -.35), 1.6) }),
    medal: c => ({ f: L('M146,212L160,262L174,212', INK, 11) + L('M146,212L160,262L174,212', c, 6.500) + E(160, 272, 15, 15, '#f3c64e', OUT()) + N('M160,262l3,6.400 7,.8-5.200,4.700 1.400,6.900-6.200-3.500-6.200,3.500 1.400-6.900-5.200-4.700 7-.8Z', '#fff6d0') }),
  };

  /* ---------- face ---------- */
  const FACE = { round: 'M100,126C100,74 220,74 220,126C221,168 194,193 160,194C126,193 99,168 100,126Z', oval: 'M101,122C101,72 219,72 219,122C220,160 192,200 160,200C128,200 100,160 101,122Z', soft: 'M100,126C100,74 220,74 220,126C222,158 206,176 188,188Q160,200 132,188C114,176 98,158 100,126Z' };
  const eye = (kind, col, girl) => { const rx = kind === 'wide' ? 12 : kind === 'almond' ? 12.5 : 11, ry = kind === 'almond' ? 10.5 : kind === 'wide' ? 14.5 : 13, y = 138;
    if (kind === 'happy') return both(L('M122,141Q134,124 146,141', INK, 4.4) + (girl ? L('M121,140l-6,-3M124,134l-5,-5', INK, 2.6) : ''));
    const d = kind === 'almond' ? `M121,140Q126,126 136,127Q146,129 147,140Q141,150 134,150Q126,149 121,140Z` : `M${134 - rx},${y}A${rx},${ry} 0 1 1 ${134 + rx},${y}A${rx},${ry} 0 1 1 ${134 - rx},${y}Z`;
    const one = N(d, '#fffdf8') + clip(d, E(135, y + 1, 9.4, 10.8, sh(col, -.45)) + E(135, y + 1.5, 8.2, 9.4, G(sh(col, -.3), col, sh(col, .45), 0, 1)) + E(135, y + .5, 4.8, 5.8, '#1c0f0a')) + L(kind === 'almond' ? 'M119,141Q125,125 136,126Q146,128 149,138' : `M${134 - rx - 1},${y - 1}Q${134 - rx},${y - ry - 1.5} 134,${y - ry - 1}Q${134 + rx},${y - ry - 1.5} ${134 + rx + 1},${y - 2}`, INK, 3.6) + L(`M${134 - rx + 3},${y + ry - 2.500}Q134,${y + ry + 1.500} ${134 + rx - 3},${y + ry - 2.500}`, INK, 1.4, .55) + (girl ? L(`M${134 - rx - 1},${y - 3}l-5,-3.500M${134 - rx + 2},${y - ry + 4}l-4.500,-4.500`, INK, 2.6) : '');
    /* the light sits on the same side of both eyes */
    return both(one) + [135, 185].map(x => E(x - 3, y - 4, 3.3, 3.8, '#fff') + E(x + 3.4, y + 5, 1.7, 1.9, '#fff', 'opacity=".85"')).join(''); };
  const MOUTH = {
    smile: s => L('M145,167Q160,181 175,167', INK, 3.2) + L('M143,165q1,3 4,4M177,165q-1,3 -4,4', INK, 2.2, .8) + L('M154,181q6,3 12,0', sh(s, -.3), 2, .5),
    open: () => P('M144,165Q160,170 176,165Q174,185 160,186Q146,185 144,165Z', '#8e2f2f', 2.6) + clip('M144,165Q160,170 176,165Q174,185 160,186Q146,185 144,165Z', N('M140,160H180V172Q160,176 140,172Z', '#fff') + E(160, 187, 10, 7, '#e87a7a')),
    small: s => L('M150,170Q160,177 170,170', INK, 3.2),
    grin: () => P('M145,166Q160,171 175,166Q173,180 160,181Q147,180 145,166Z', '#fff', 2.6) + L('M160,169v11M152.500,168v10M167.500,168v10', '#c9b8a8', 1.3),
  };
  const LOOK = {
    skin: ['#ffe0c4', '#f8cda4', '#eab586', '#d0935f', '#a86c42', '#7a4a2d'], hairCol: ['#2a1a16', '#4a2c1c', '#74452a', '#a5683a', '#d09a4c', '#b04a26', '#6b6f78'],
    eyeCol: ['#6b3f22', '#3a2418', '#8a6a2a', '#4f7f4a', '#3f7fa8', '#7a8088'], eyes: ['round', 'wide', 'almond', 'happy'], mouth: ['smile', 'open', 'small', 'grin'], face: ['round', 'oval', 'soft'], glass: ['none', 'round', 'square'], mark: ['none', 'freckles', 'dimples'],
    hair: { girl: ['braids', 'long', 'pony', 'buns', 'curly', 'bob', 'side', 'pixie'], boy: ['swept', 'curls', 'spiky', 'neat', 'wavy', 'afro', 'bowl', 'buzz'] },
  };
  const START = {
    girl: { look: { skin: 1, hairCol: 1, eyeCol: 0, eyes: 'round', mouth: 'smile', face: 'round', glass: 'none', mark: 'none', hair: 'braids' }, wear: { top: 'blouse', bottom: 'skirt', shoes: 'sneak', head: '', extra: '' }, dye: { blouse: '#f08ba5', skirt: '#6b5aa8', sneak: '#d3553c' } },
    boy: { look: { skin: 1, hairCol: 1, eyeCol: 0, eyes: 'round', mouth: 'smile', face: 'round', glass: 'none', mark: 'none', hair: 'swept' }, wear: { top: 'shirt', bottom: 'pants', shoes: 'sneak', head: '', extra: '' }, dye: { shirt: '#5b9fd0', pants: '#4a5a78', sneak: '#d3553c' } },
  };

  function avatarSVG(me, o = {}) {
    defs = ''; const k = me.look, w = me.wear, girl = me.g === 'girl', C = (id, d) => me.dye?.[id] || d || window.WEAR?.[id]?.col || '#5b9fd0';
    const sk = LOOK.skin[k.skin] || LOOK.skin[1], hc = LOOK.hairCol[k.hairCol] || LOOK.hairCol[1], top = (TOP[w.top] || TOP.tee)(C(w.top), sk), hd = HEAD[w.head]?.(C(w.head)) || {}, ex = EXTRA[w.extra]?.(C(w.extra)) || {};
    let hr = (HAIR[k.hair] || HAIR.swept)(hc, C('tie', girl ? '#e58aa5' : '#5b9fd0')); if (hd.all) hr = { b: '', f: '' };
    const bottom = top.long ? (top.long > 1 ? both(P(LEG, sh('#fff3dc', -.06))) : both(P(LEG, VG('#fff3dc')))) : top.legs ? BOTTOM.pants(top.legs) : (BOTTOM[w.bottom] || BOTTOM.pants)(C(w.bottom), sk);
    const shoes = (SHOE[w.shoes] || SHOE.sneak)(C(w.shoes), sk), over = !top.long && /skirt|pleat/.test(w.bottom) && !top.legs;
    const legs = over ? both(P(LEG, VG('#fff3dc'))) : bottom, big = q => q ? `<g transform="translate(160 197) scale(1.17) translate(-160 -197)">${q}</g>` : '';
    const face = FACE[k.face] || FACE.round, f = SOFT();
    const head = both(P('M103,122Q88,118 89,136Q91,152 106,150Z', sk) + L('M97,130q-3,8 4,13', sh(sk, -.35), 2, .7)) + N(face, G(sh(sk, .22), sk, sh(sk, -.1))) + clip(face, E(160, 205, 60, 16, sh(sk, -.35), `opacity=".35" ${f}`) + (hr.f ? E(160, 84, 70, 22, sh(sk, -.45), `opacity=".34" ${f}`) : '')) + P(face, 'none')
      + both(E(117, 161, 11, 7.500, '#ef7f78', `opacity="${k.skin > 3 ? .3 : .4}" ${f}`)) + (k.mark === 'freckles' ? [[112, 156], [119, 160], [125, 155], [195, 155], [201, 160], [208, 156]].map(q => E(q[0], q[1], 1.700, 1.500, sh(sk, -.4))).join('') : k.mark === 'dimples' ? both(L('M136,170q-3,4 0,8', sh(sk, -.4), 2.2, .8)) : '')
      + eye(k.eyes, LOOK.eyeCol[k.eyeCol] || LOOK.eyeCol[0], girl) + both(L(girl ? 'M121,117Q132,109 146,114' : 'M120,117Q132,108 147,115', sh(hc, -.25), girl ? 3.600 : 5)) + L('M155,155Q160,161 166,155', sh(sk, -.5), 2.800) + E(157, 150, 3, 2.600, '#fff', 'opacity=".45"') + (MOUTH[k.mouth] || MOUTH.smile)(sk);
    const neck = P('M147,184V212Q160,222 173,212V184Z', sk) + N('M147,190Q160,204 173,190V200Q160,212 147,200Z', sh(sk, -.4), .4);
    const body = top.over ? top.over() : top.body;
    let s = (o.crop ? '' : E(160, 495, 72, 11, '#3a1c0a', `opacity=".22" ${SOFT()}`)) + (ex.b || '') + big(hr.b) + arm(sk, top.sl, 0) + MIR(arm(sk, top.sl, o.wave))
      + legs + shoes + (over ? BOTTOM[w.bottom](C(w.bottom), sk) : '') + neck + body + (ex.f || '') + big(head + (hr.f && !(hd.hide && /afro|curls|curly|spiky/.test(k.hair)) ? hr.f : hr.f ? HAIR.buzz(hc).f : '') + (hr.o || '') + (k.glass !== 'none' && GLASS[k.glass] ? GLASS[k.glass]('#5a3a2a') : '') + (hd.f || '') + (hd.o || ''));
    const vb = o.crop === 'face' ? '56 0 208 208' : o.crop === 'bust' ? '40 -8 240 300' : o.crop || '26 -16 268 526';
    const box = vb.split(' '); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${box[2] * 2}" height="${box[3] * 2}" style="stroke:none;fill:none"><defs>${defs}</defs>${s}</svg>`;
  }
  Object.assign(window, { avatarSVG, AVATAR_LOOK: LOOK, AVATAR_START: START });
})();
