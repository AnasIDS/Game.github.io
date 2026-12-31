/* The child's own character: painted picture layers from art.js, stacked. Rebuild art.js with scripts/build_avatar_art.py.
   avatarSVG(me, { crop:'face'|'bust'|viewBox }) returns an <svg> string. View box 320 x 520, feet at y 494. */
'use strict';
(() => {
  const LOOK = {
    skin: ['#ffe0c4', '#f8cda4', '#eab586', '#d0935f', '#a86c42', '#7a4a2d'], hairCol: ['#2a1a16', '#4a2c1c', '#74452a', '#a5683a', '#d09a4c', '#b04a26', '#6b6f78'],
    eyeCol: ['#6b3f22', '#3a2418', '#8a6a2a', '#4f7f4a', '#3f7fa8', '#7a8088'], eyes: ['round', 'wide', 'almond', 'happy'], mouth: ['smile', 'open', 'small', 'grin'], face: ['round', 'oval', 'soft'], glass: ['none', 'round', 'square'], mark: ['none', 'freckles', 'dimples'],
    hair: { girl: ['braids', 'long', 'pony', 'buns', 'curly', 'bob', 'side', 'pixie'], boy: ['swept', 'curls', 'spiky', 'neat', 'wavy', 'afro', 'bowl', 'buzz'] },
  };
  const START = {
    girl: { look: { skin: 1, hairCol: 1, eyeCol: 0, eyes: 'round', mouth: 'smile', face: 'round', glass: 'none', mark: 'none', hair: 'braids' }, wear: { top: 'blouse', bottom: 'skirt', shoes: 'sneak', head: '', extra: '' }, dye: { blouse: '#f08ba5', skirt: '#6b5aa8', sneak: '#d3553c' } },
    boy: { look: { skin: 1, hairCol: 1, eyeCol: 0, eyes: 'round', mouth: 'smile', face: 'round', glass: 'none', mark: 'none', hair: 'swept' }, wear: { top: 'shirt', bottom: 'pants', shoes: 'sneak', head: '', extra: '' }, dye: { shirt: '#5b9fd0', pants: '#4a5a78', sneak: '#d3553c' } },
  };


  const ART = window.AVATAR_ART;
  /* offer only what has been painted */
  for (const g of ['girl', 'boy']) LOOK.hair[g] = LOOK.hair[g].filter(h => ART[g]['hair_' + h]);
  LOOK.glass = LOOK.glass.filter(v => v === 'none' || ART.girl['glass_' + v] && ART.boy['glass_' + v]);
  LOOK.face = ['round'];

  const S = 0.2124, X0 = 160 - 832 * S, Y0 = 494 - 2380 * S;   /* picture pixels to view box */
  const LONG = ['dress', 'tiers', 'pinny', 'abaya', 'thobe', 'bisht', 'overall'];
  const COVERS = ['sun', 'wool', 'straw', 'captain', 'cap', 'kufi', 'ghutra'];   /* hats that hide the top of the hair */
  let uid = 0;
  /* o.lite: for a picture put straight into the page. Each layer is named by a short blob: address, decoded from
     base64 once, instead of being written out in full (a builder screen was over 1 MB of markup). Not for a picture
     that goes into a data: address or a file, where a blob: address cannot be read. */
  const BLOBS = new Map();
  const blob = src => { let u = BLOBS.get(src); if (!u) { const i = src.indexOf(','), bin = atob(src.slice(i + 1)), n = new Uint8Array(bin.length); for (let j = 0; j < bin.length; j++) n[j] = bin.charCodeAt(j); BLOBS.set(src, u = URL.createObjectURL(new Blob([n], { type: src.slice(5, src.indexOf(';')) }))); } return u; };

  function avatarSVG(me, o = {}) {
    const k = { ...me.look, ...(o.eyes && { eyes: o.eyes }), ...(o.mouth && { mouth: o.mouth }) }, w = me.wear, set = ART[me.g] || ART.boy;
    const img = (n, at = '') => { const a = set[n]; return a ? `<image href="${o.lite ? blob(a[4]) : a[4]}" x="${(X0 + a[0] * S).toFixed(2)}" y="${(Y0 + a[1] * S).toFixed(2)}" width="${(a[2] * S).toFixed(2)}" height="${(a[3] * S).toFixed(2)}" preserveAspectRatio="none" ${at}/>` : ''; };
    let hair = w.head === 'hijab' ? '' : img('hair_' + (set['hair_' + k.hair] ? k.hair : LOOK.hair[me.g][0])), defs = '';
    if (hair && COVERS.includes(w.head)) { const id = 'mh' + ++uid; defs = `<clipPath id="${id}"><rect x="-40" y="${(Y0 + 600 * S).toFixed(1)}" width="400" height="600"/></clipPath>`; hair = `<g clip-path="url(#${id})">${hair}</g>`; }
    /* o.head: the head alone (to sit on a painted body): no clothes, and the body cut off below the chin */
    let neck = '';
    if (o.head) { const id = 'hd' + ++uid; defs += `<clipPath id="${id}"><path d="M40-40H280V150H204Q188 173 160 174Q132 173 116 150H40Z"/></clipPath>`; neck = `clip-path="url(#${id})"`; }
    /* o.body: everything but the head, so that the two can move apart */
    if (o.body) { const id = 'bd' + ++uid; defs += `<clipPath id="${id}"><rect x="-40" y="169" width="400" height="400"/></clipPath>`; neck = `clip-path="url(#${id})"`; }
    const s = (o.crop ? '' : '<ellipse cx="160" cy="495" rx="72" ry="11" fill="#3a1c0a" opacity=".2"/>')
      + img('base', neck)
      + (o.head ? '' : (LONG.includes(w.top) ? '' : img(w.bottom)) + img(w.shoes) + img(w.top))
      + (o.body ? '' : (o.face   /* a drawn expression takes the place of the eyes and the mouth */
        ? `<image href="${o.face}" x="119.25" y="93" width="79.5" height="75.4" preserveAspectRatio="none"/>` : img('eyes_' + k.eyes) + img('mouth_' + k.mouth)) + img('mark_' + k.mark))
      + (o.head || o.noExtra ? '' : img(w.extra)) + (o.body ? '' : hair + img('glass_' + k.glass) + img(w.head));
    const only = o.only && img(o.only);
    const vb = o.crop === 'face' ? '82 32 156 156' : o.crop === 'bust' ? '56 28 208 260' : o.crop || '26 -16 268 526';
    const box = vb.split(' '); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${box[2] * 2}" height="${box[3] * 2}" style="stroke:none;fill:none"><defs>${defs}</defs>${o.only ? only : s}</svg>`;
  }
  Object.assign(window, { avatarSVG, AVATAR_LONG: LONG, AVATAR_LOOK: LOOK, AVATAR_START: START });
})();
