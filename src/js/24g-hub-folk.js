/* ---------- (v479 TP) HubFolk: Pocket Town's townsfolk as light GPU models, baked like the rifts' monsters ----------
   The six townsfolk 24d places (Madame Ova the owl, Marina the frog, Glim the mole, Pockets the raccoon, Grandpa Moss the tortoise and
   the Sentinel, a stone golem) keep their characters, colours and things from the 2D art (23a TownArt.npc), now as chunky cel-shaded
   models with the town's gentle ink (TP-MAT 1280..1288 in 20k5uz). Round 3 (the user: "the npcs ... not up to standard"):
   - FACES: big Cocopets eyes with depth (a white, an iris in each one's 2D colour with fibres, a dark limbal ring and a light lower
     half, a black pupil, two window catchlights, a wet glint) set in the face, blush and little mouths where the 2D has them; the
     blink closes fleshy lids of the face's own fur or skin over the eyes, a lash line along their edge.
   - SCULPTED FEATURES: the owl's tiered ear tufts, a cream facial disc, wings with fingered feather tips and rows of scalloped body
     feathers (in the shader), her starry navy shawl and the egg in her wing; the frog's eye domes, throat sac, toe pads, her bandana
     on the brow with its knot and tails, the pearl necklace and a real net (hoop, handle, mesh); the mole's snout, pink nose and
     whiskers, brass goggles with cyan lenses, the apron with its pocket, wrench and violet crystals, big paws with claws; the
     raccoon's mask, ears with dark insides, the open red vest with gold buttons over a cream belly, the ringed tail, the $ coin bag;
     the tortoise's domed shell of big keratin plates (growth rings, pale rims) with its two spotted mushrooms, spectacles, a white
     beard and the gold-knobbed cane; the golem's dressed and chiselled blocks, moss, glowing rune crosses, its visor and its violet
     heater shield with the Tower on it.
   - LIFE: eight baked idle frames each (breathing, a head tilt, the character's own gesture: the owl ruffles her tufts and lifts her
     wing, the frog's throat puffs, the mole lifts a paw to his goggles, the raccoon flicks his tail, the tortoise nods slowly, the
     golem's runes and visor pulse) plus the blink; a frame is one drawImage.
   Each frame is rendered ONCE into a picture (like the rifts' brood, 20zt5), mirrored for facing, laid exactly where the 2D sprite is
   seen. Bakes go through HubGPU (24e); the 2D TownArt sprite is drawn until a picture is ready, and always without WebGL. */
globalThis.HubFolk = (() => {   /* (a global property: files loaded earlier may test typeof HubFolk) */
  'use strict';
  const TAU = Math.PI * 2, NF = 8, OUTLINE = 1.25;
  const F = () => globalThis.HubFlora || null, GPU = () => globalThis.HubGPU || null;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const M = { LAV: 1280, GREY: 1280.1, BROWN: 1280.2, CREAM: 1280.3, CHAR: 1280.4, NAVY: 1281, RED: 1281.1, LEATHER: 1281.2, SKY: 1281.3, WHITE: 1281.4,
    FROG: 1282, TORT: 1282.1, PINK: 1282.2, HORN: 1282.3, BELLY: 1282.4, BRASS: 1283, GOLD: 1283.1, IRON: 1283.2, EYE: 1284, EYEW: 1284.1, LID: 1284.2,
    STONE: 1285, GMOSS: 1285.1, RUNE: 1285.2, ENAMEL: 1285.3, EMBLEM: 1285.4, SHELL: 1286, LENS: 1287, PEARL: 1287.1, EGG: 1287.2, WOOD: 1288, WOODD: 1288.1, RED2: 1275, YEL: 1275.4, VIOLET: 1271.2 };
  const IRIS = { owl: 1, raccoon: 2, frog: 3, tortoise: 4, mole: 2, golem: 0 };
  /* ---- builders ---- */
  const MODELS = new Map(), all = [];
  const B0 = q => GLM.builder(q);
  const face = (B, c) => B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], c);   // (a frame whose local x-y plane faces the viewer)
  const cone = (B, a, b, r, m, seg) => B.tube(a, b, r, 0.02, m, { seg: seg || 8, cap0: 'flat', cap1: false });
  /* eyes: each a Cocopets eye (an ellipsoid; the iris drawn by the shader along the mesh's +y); shut: lids of the face's material (lidM)
     over them and a lash line along their lower edge */
  function eyes(Bo, Bs, pts, r, lidM) { for (const p of pts) { Bo.ell(p, [r, r * 0.6, r * 1.1], M.EYE, { seg: 16, rings: 10 });
      Bs.ell([p[0], p[1] + r * 0.06, p[2]], [r * 1.06, r * 0.66, r * 1.14], lidM, { seg: 14, rings: 8 });
      face(Bs, [p[0], p[1] + r * 0.62, p[2] - r * 0.05]); Bs.tor([0, 0, 0], r * 0.78, r * 0.12, M.LID, { seg: 12, rseg: 4, ph0: Math.PI * 1.08, ph1: Math.PI * 1.92 }); Bs.pop(); } }
  const smile = (B, c, w) => { face(B, c); B.tor([0, 0, 0], w, w * 0.16, M.LID, { seg: 10, rseg: 4, ph0: Math.PI * 1.15, ph1: Math.PI * 1.85 }); B.pop(); };
  const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vnrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const curve = pts => u => { const n = pts.length, f = Math.max(0, Math.min(1, u)) * (n - 1), i = Math.min(n - 2, Math.floor(f)), t = f - i, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    return [0, 1, 2].map(k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t)); };
  /* (r4) a cloth band along a curve through pts: its flat face turned away from ctr (or toward up), width w(u), thickness th, soft folds;
     a closed rounded-rectangle section, so the ink and the light hold from every side */
  function band(B, pts, w, th, m, ctr, o) { o = o || {}; const C = curve(pts), W = typeof w === 'function' ? w : () => w;
    B.surf((u, v) => { const p = C(u), T = vnrm(vsub(C(Math.min(1, u + 0.01)), C(Math.max(0, u - 0.01)))); let Rd = ctr ? vnrm(vsub(p, ctr)) : (o.up || [0, 0, 1]); Rd = vnrm(vsub(Rd, T.map(x => x * vdot(Rd, T)))); const X = vcr(T, Rd);
      const a = v * TAU, ca = Math.cos(a), sa = Math.sin(a), cx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.4), cy = Math.sign(sa) * Math.pow(Math.abs(sa), 0.4), hw = W(u) / 2, fold = (o.fold || 0) * Math.sin(u * (o.nf || 22) + v * 0.0) * (0.6 + 0.4 * Math.cos(a * 2)), wv = 1 + (o.fold || 0) * 0.8 * Math.sin(u * (o.nf || 22) * 0.5);
      return [0, 1, 2].map(k => p[k] + X[k] * cx * hw * wv + Rd[k] * (cy * th / 2 + fold)); }, o.n || 36, 12, () => m, {}); return B; }
  /* (r4) a lock of hair: a chain of soft round segments from p0 along dir, thinning, its end curling (side: +1 / -1) */
  function lock(B, p0, len, r0, side, m, sd) { let p = p0.slice(), r = r0; const N = 5;
    for (let i = 0; i < N; i++) { const u = (i + 1) / N, curl = u > 0.55 ? (u - 0.55) * 2.2 : 0, q = [p[0] + side * (0.05 + curl * 0.38) * len / N * 3 + Math.sin(i * 1.7 + sd) * 0.03, p[1] + 0.06 + curl * 0.12, p[2] - len / N * (1 - curl * 0.9)];
      B.tube(p, q, r, r * 0.86, m, { seg: 10, cap0: 'round', cap1: 'round' }); p = q; r *= 0.86; } return B; }
  const blushes = (B, pts, r) => { for (const p of pts) B.ell(p, [r, r * 0.35, r * 0.6], M.PINK, { seg: 10, rings: 4 }); };
  /* a character: named parts (meshes): body (breathes), head (tilts, nods), eo / es (the eyes open / shut, with the head), fine (thin
     things, no ink), and gesture parts, each with its pivot in G.piv; G.neck the head's pivot, G.glow the golem's runes */
  function build(kind, q) {
    const P = {}, mk = n => (P[n] = B0(q)), b = mk('body'), h = mk('head'), eo = mk('eo'), es = mk('es'), fine = mk('fine'); const G = { piv: {}, neck: [0, 0, 4], glow: 0 };
    if (kind === 'owl') {   // Madame Ova
      b.ell([0, 0, 3.15], [2.6, 2.3, 3.05], M.LAV, { seg: 24, rings: 16 });
      b.ell([0, 0.05, 2.05], [2.74, 2.44, 2.05], M.NAVY, { seg: 26, rings: 12, th0: 0.66, th1: 2.3 });   // (the shawl: over the lower body, as the 2D's cape)
      for (const sx of [-1, 1]) { b.ell([sx * 0.85, 0.95, 0.2], [0.62, 0.5, 0.24], M.HORN, { seg: 10, rings: 4 }); for (let k = -1; k <= 1; k++) b.sph([sx * 0.85 + k * 0.32, 1.42, 0.16], 0.16, M.HORN, 6); }
      h.ell([-0.68, 2.0, 4.65], [1.0, 0.45, 0.95], M.CREAM, { seg: 14, rings: 8 }); h.ell([0.68, 2.0, 4.65], [1.0, 0.45, 0.95], M.CREAM, { seg: 14, rings: 8 });   // (the facial disc)
      const T = mk('tufts'); for (const sx of [-1, 1]) { cone(T, [sx * 1.55, 0.25, 5.3], [sx * 1.3, 0.05, 7.25], 0.62, M.NAVY, 10); cone(T, [sx * 1.15, 0.35, 5.6], [sx * 0.95, 0.2, 6.75], 0.42, M.NAVY, 8); cone(T, [sx * 1.85, 0.1, 5.1], [sx * 1.95, 0.0, 6.3], 0.38, M.LAV, 8); }
      G.piv.tufts = [0, 0.2, 5.4];
      cone(h, [0, 2.25, 4.3], [0, 2.85, 3.85], 0.32, M.HORN); blushes(h, [[-1.35, 2.05, 4.0], [1.35, 2.05, 4.0]], 0.38);
      eyes(eo, es, [[-0.72, 2.32, 4.78], [0.72, 2.32, 4.78]], 0.6, M.CREAM);
      const wl = mk('wingL'), wr = mk('wingR');
      for (const [W, sx] of [[wl, -1], [wr, 1]]) { W.ell([sx * 2.25, 0.35, 3.0], [0.55, 1.05, 1.55], M.LAV, { seg: 12, rings: 8 }); for (let k = 0; k < 3; k++) cone(W, [sx * 2.3, 0.3 + k * 0.4 - 0.4, 1.9], [sx * 2.45, 0.35 + k * 0.42 - 0.45, 1.2 - k * 0.15], 0.28, M.LAV, 6); }
      wr.ell([2.55, 1.35, 1.85], [0.78, 0.72, 0.98], M.EGG, { seg: 14, rings: 9 }); wr.sph([2.4, 1.98, 2.15], 0.24, M.VIOLET, 8);
      G.piv.wingL = [-2.0, 0.3, 4.0]; G.piv.wingR = [2.0, 0.3, 4.0]; G.neck = [0, 0.6, 4.0]; }
    if (kind === 'raccoon') {   // Pockets
      b.ell([0, 0, 2.55], [2.05, 1.85, 2.45], M.GREY, { seg: 20, rings: 14 }); b.ell([0, 1.45, 2.3], [1.05, 0.6, 1.55], M.CREAM, { seg: 14, rings: 9 });
      b.ell([0, 0.02, 2.75], [2.18, 1.98, 1.75], M.RED, { seg: 20, rings: 10, th0: 0.5, th1: 2.3, ph0: -0.7, ph1: Math.PI / 2 - 0.42 });
      b.ell([0, 0.02, 2.75], [2.18, 1.98, 1.75], M.RED, { seg: 20, rings: 10, th0: 0.5, th1: 2.3, ph0: Math.PI / 2 + 0.42, ph1: Math.PI + 0.7 });
      for (const sx of [-1, 1]) { for (let k = 0; k < 2; k++) b.sph([sx * 0.95, 1.65, 2.95 - k * 0.8], 0.15, M.GOLD, 6); b.ell([sx * 0.95, 0.75, 0.22], [0.6, 0.55, 0.25], M.CHAR, { seg: 10, rings: 4 }); }
      b.ell([-1.85, 1.0, 2.35], [0.48, 0.48, 0.85], M.GREY, { seg: 12, rings: 8 }); b.ell([-2.3, 1.08, 1.85], [0.36, 0.34, 0.3], M.GREY, { seg: 10, rings: 6 }); b.ell([-2.35, 1.0, 1.1], [0.74, 0.64, 0.8], M.LEATHER, { seg: 14, rings: 9 }); cone(b, [-2.35, 1.0, 1.6], [-2.35, 1.0, 2.2], 0.36, M.LEATHER, 10); b.tor([-2.35, 1.0, 1.72], 0.3, 0.08, M.GOLD, { seg: 12, rseg: 4 });
      face(b, [-2.3, 1.62, 1.05]); b.ell([0, 0, 0], [0.36, 0.36, 0.08], M.GOLD, { seg: 12, rings: 4 }); b.pop();
      for (const [x0, z0, x1, z1] of [[-0.12, 0.18, 0.12, 0.08], [0.12, 0.08, -0.12, -0.06], [-0.12, -0.06, 0.12, -0.18], [0, 0.26, 0, -0.26]]) fine.tube([-2.3 + x0, 1.71, 1.05 + z0], [-2.3 + x1, 1.71, 1.05 + z1], 0.035, 0.035, M.WOODD, { seg: 4 });
      h.ell([0, 0.2, 5.25], [1.9, 1.62, 1.55], M.GREY, { seg: 20, rings: 14 });
      for (const sx of [-1, 1]) { cone(h, [sx * 1.2, 0.0, 6.2], [sx * 1.45, -0.05, 7.55], 0.62, M.GREY, 8); face(h, [sx * 1.33, 0.35, 6.75]); h.ell([0, 0, 0], [0.32, 0.5, 0.1], M.CHAR, { seg: 8, rings: 4 }); h.pop(); }
      h.ell([-0.62, 1.38, 5.45], [0.95, 0.42, 0.62], M.CHAR, { seg: 12, rings: 6 }); h.ell([0.62, 1.38, 5.45], [0.95, 0.42, 0.62], M.CHAR, { seg: 12, rings: 6 });
      h.ell([0, 1.55, 4.75], [0.85, 0.6, 0.55], M.CREAM, { seg: 12, rings: 7 }); h.ell([0, 2.08, 4.98], [0.26, 0.18, 0.19], M.EYE, { seg: 8, rings: 5 });
      smile(h, [-0.18, 2.06, 4.62], 0.2); smile(h, [0.18, 2.06, 4.62], 0.2); blushes(h, [[-1.35, 1.55, 4.75], [1.35, 1.55, 4.75]], 0.3);
      eyes(eo, es, [[-0.68, 1.72, 5.5], [0.68, 1.72, 5.5]], 0.44, M.GREY);
      const tl = mk('tail'), tp = [[1.5, -0.9, 0.8], [2.2, -1.1, 1.3], [2.75, -1.2, 2.05], [3.05, -1.15, 2.9], [3.1, -1.0, 3.75], [2.85, -0.85, 4.45], [2.45, -0.7, 4.9]];
      for (let i = 0; i < tp.length - 1; i++) { const r0 = 0.62 - i * 0.04; tl.tube(tp[i], tp[i + 1], r0, r0 - 0.04, i % 2 ? M.CHAR : M.GREY, { seg: 10, cap0: 'round', cap1: 'round' }); } tl.sph(tp[tp.length - 1], 0.34, M.CHAR, 10);
      G.piv.tail = [1.5, -0.9, 0.8]; G.neck = [0, 0.2, 4.0]; }
    if (kind === 'mole') {   // Glim
      b.ell([0, 0, 2.85], [2.45, 2.1, 2.8], M.BROWN, { seg: 20, rings: 14 }); b.ell([0, 1.45, 1.95], [1.8, 0.85, 1.6], M.LEATHER, { seg: 16, rings: 10, th0: 0.35, th1: Math.PI });
      b.box([0, 2.25, 1.55], [0.9, 0.18, 0.4], 0.08, M.LEATHER); b.box([-0.55, 2.36, 2.2], [0.09, 0.06, 0.5], 0.04, M.IRON); face(b, [-0.55, 2.38, 2.88]); b.tor([0, 0, 0], 0.22, 0.09, M.IRON, { seg: 14, rseg: 5, ph0: Math.PI / 2 + 0.55, ph1: Math.PI / 2 + TAU - 0.55 }); b.pop();
      for (const sx of [-1, 1]) b.ell([sx * 0.85, 0.8, 0.2], [0.6, 0.55, 0.24], M.CHAR, { seg: 10, rings: 4 });
      const gem = mk('gem'); gem.crystal([0.4, 2.3, 1.85], [0.55, 2.4, 2.95], 0.2, M.VIOLET, { n: 5 }); gem.crystal([0.7, 2.28, 1.85], [0.95, 2.35, 2.5], 0.14, M.VIOLET, { n: 5 });
      h.ell([0, 1.75, 3.7], [1.05, 1.0, 0.8], M.CREAM, { seg: 14, rings: 9 }); h.sph([0, 2.62, 3.98], 0.42, M.PINK, 10); smile(h, [0, 2.45, 3.4], 0.24);
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) fine.tube([sx * 0.7, 2.3, 3.75 - k * 0.18], [sx * 1.9, 2.25, 3.95 - k * 0.42], 0.03, 0.02, M.LID, { seg: 3 });
      for (const sx of [-1, 1]) h.tube([sx * 1.65, 1.6, 4.95], [sx * 1.62, 0.2, 4.95], 0.14, 0.13, M.CHAR, { seg: 6 });
      for (const sx of [-1, 1]) { face(h, [sx * 0.92, 1.85, 4.95]); h.tor([0, 0, 0], 0.8, 0.22, M.BRASS, { seg: 16, rseg: 6 }); h.ell([0, 0, -0.05], [0.66, 0.66, 0.16], M.LENS, { seg: 14, rings: 5 }); h.pop(); }
      for (const sx of [-1, 1]) { eo.sph([sx * 0.92, 2.04, 4.92], 0.17, M.LID, 8); eo.sph([sx * 0.92 - 0.06, 2.16, 4.99], 0.05, M.EYEW, 4); face(es, [sx * 0.92, 2.04, 4.9]); es.tor([0, 0, 0], 0.22, 0.05, M.LID, { seg: 8, rseg: 3, ph0: Math.PI * 1.1, ph1: Math.PI * 1.9 }); es.pop(); }
      const pl = mk('pawL'), pr = mk('pawR');
      for (const [W, sx] of [[pl, -1], [pr, 1]]) { W.ell([sx * 2.05, 1.15, 1.35], [0.9, 0.7, 0.6], M.CREAM, { seg: 12, rings: 8 }); for (let k = -1; k <= 1; k++) cone(W, [sx * 2.05 + k * 0.34, 1.7, 1.25], [sx * 2.1 + k * 0.42, 2.15, 0.95], 0.13, M.PEARL, 6); }
      G.piv.pawR = [1.6, 0.6, 2.6]; G.neck = [0, 0.5, 4.0]; }
    if (kind === 'frog') {   // Marina
      b.ell([0, 0, 2.4], [2.5, 2.2, 2.25], M.FROG, { seg: 20, rings: 14 }); b.ell([0, 1.55, 2.05], [1.6, 0.72, 1.45], M.BELLY, { seg: 14, rings: 9 });
      for (const sx of [-1, 1]) { b.ell([sx * 2.3, 0.75, 0.25], [1.1, 0.75, 0.24], M.FROG, { seg: 12, rings: 4 }); for (let k = -1; k <= 1; k++) { const tx = sx * 2.3 + k * 0.48, ty = 1.35 + (1 - Math.abs(k)) * 0.2; b.tube([sx * 2.2, 0.9, 0.25], [tx, ty, 0.2], 0.12, 0.1, M.FROG, { seg: 5, cap0: false, cap1: false }); b.sph([tx, ty, 0.2], 0.2, M.BELLY, 7); } }
      for (let i = 0; i < 7; i++) { const a = Math.PI * (0.15 + 0.7 * i / 6); b.sph([Math.cos(a) * 1.9, 1.3 + Math.sin(a) * 0.7, 3.35 - Math.sin(a) * 0.45], 0.25, M.PEARL, 8); }
      const th = mk('throat'); th.ell([0, 1.7, 3.0], [1.0, 0.62, 0.6], M.BELLY, { seg: 14, rings: 8 }); G.piv.throat = [0, 1.7, 3.0];
      for (const sx of [-1, 1]) h.sph([sx * 1.08, 0.6, 4.45], 1.02, M.FROG, 16);
      smile(h, [0, 2.1, 3.65], 0.85); blushes(h, [[-1.75, 1.85, 3.5], [1.75, 1.85, 3.5]], 0.4);
      { const hc = [0, 0.55, 4.3];   // (r4: the bandana: a wide cloth band over the brow and both eye domes, folds, the knot on her right with two tails)
        band(h, [[-2.12, 0.5, 4.5], [-1.7, 0.95, 5.25], [-0.98, 1.08, 5.58], [0, 1.2, 5.2], [0.98, 1.08, 5.58], [1.7, 0.95, 5.3], [2.12, 0.55, 4.6]], u => 0.82 - 0.12 * Math.abs(u - 0.5), 0.16, M.SKY, hc, { fold: 0.05, nf: 26, n: 44 });
        h.ell([2.24, 0.6, 4.72], [0.36, 0.32, 0.34], M.SKY, { seg: 12, rings: 8 }); h.ell([2.3, 0.42, 4.38], [0.3, 0.28, 0.28], M.SKY, { seg: 10, rings: 7 });
        band(h, [[2.3, 0.5, 4.72], [2.8, 0.35, 4.98], [3.3, 0.22, 4.9], [3.62, 0.1, 4.62]], u => 0.62 - 0.36 * u, 0.13, M.SKY, null, { up: [0, 1, 0.35], fold: 0.04, nf: 14, n: 22 });
        band(h, [[2.32, 0.45, 4.42], [2.75, 0.3, 4.02], [3.05, 0.2, 3.55], [3.18, 0.12, 3.12]], u => 0.58 - 0.32 * u, 0.13, M.SKY, null, { up: [0, 1, 0.2], fold: 0.04, nf: 14, n: 22 }); }
      eyes(eo, es, [[-1.08, 1.38, 4.62], [1.08, 1.38, 4.62]], 0.72, M.FROG);
      const net = mk('net'), mesh = mk('netmesh'); net.tube([-2.6, 0.8, 0.3], [-3.45, 0.4, 5.9], 0.14, 0.12, M.WOOD, { seg: 8 }); net.tube([-1.85, 0.95, 2.95], [-2.78, 0.82, 2.72], 0.36, 0.3, M.FROG, { seg: 10 }); net.ell([-2.98, 0.72, 2.68], [0.36, 0.33, 0.4], M.FROG, { seg: 12, rings: 8 });
      for (let k = 0; k < 3; k++) net.tor([-3.4 + k * 0.012, 0.42, 5.55 + k * 0.12], 0.15, 0.045, M.LEATHER, { seg: 10, rseg: 4 });
      for (const B of [net, mesh]) B.push([1, 0, 0], [0, 0.4, 0.92], [0, -0.92, 0.4], [-3.6, 0.35, 6.65]);
      net.tor([0, 0, 0], 0.95, 0.09, M.WOOD, { seg: 18, rseg: 4 });
      for (let k = -2; k <= 2; k++) { const o = k * 0.36, L = Math.sqrt(Math.max(0, 0.9 * 0.9 - o * o)); mesh.tube([o, -L, -0.02], [o, L, -0.02], 0.025, 0.025, M.WHITE, { seg: 3, cap0: false, cap1: false }); mesh.tube([-L, o, -0.02], [L, o, -0.02], 0.025, 0.025, M.WHITE, { seg: 3, cap0: false, cap1: false }); }
      net.pop(); mesh.pop(); G.piv.net = [-2.6, 0.8, 0.3]; G.neck = [0, 0.4, 3.6]; }
    if (kind === 'tortoise') {   // Grandpa Moss
      b.ell([-0.3, 0, 1.55], [3.0, 2.4, 2.45], M.SHELL, { seg: 26, rings: 12, th0: 0, th1: Math.PI / 2 }); b.tor([-0.3, 0, 1.55], 2.88, 0.34, M.TORT, { seg: 26, rseg: 6 });
      b.ell([-0.3, 0, 1.3], [2.6, 2.1, 0.9], M.TORT, { seg: 16, rings: 6 });
      for (const [x, y] of [[-2.1, 1.3], [1.5, 1.4], [-2.1, -1.0], [1.5, -1.0]]) { b.ell([x, y, 0.45], [0.68, 0.62, 0.6], M.TORT, { seg: 10, rings: 6 }); for (let k = -1; k <= 1; k++) b.sph([x + k * 0.25, y + 0.5, 0.12], 0.1, M.PEARL, 5); }
      b.tube([-2.9, -0.4, 1.2], [-3.4, -0.6, 1.0], 0.25, 0.05, M.TORT, { seg: 6, cap0: false, cap1: 'round' });
      for (const [x, y, m, s] of [[-1.5, 0.4, M.RED2, 1], [0.7, 0.0, M.YEL, 0.85]]) { b.tube([x, y, 3.25], [x, y, 3.95], 0.13 * s, 0.11 * s, M.CREAM, { seg: 6 }); b.ell([x, y, 3.95], [0.6 * s, 0.55 * s, 0.4 * s], m, { seg: 12, rings: 6, th0: 0, th1: Math.PI / 2, cap: true, capM: M.CREAM });
        for (let k = 0; k < 4; k++) { const a = k * 1.7 + x; b.sph([x + Math.cos(a) * 0.32 * s, y + Math.sin(a) * 0.28 * s + 0.12, 3.95 + 0.3 * s], 0.08 * s, M.PEARL, 5); } }
      h.tube([1.8, 0.7, 1.9], [2.4, 1.2, 3.0], 0.64, 0.6, M.TORT, { seg: 12 }); h.ell([2.6, 1.42, 3.4], [1.22, 1.12, 1.08], M.TORT, { seg: 16, rings: 10 });
      h.ell([2.62, 2.12, 2.72], [0.92, 0.5, 0.62], M.CREAM, { seg: 16, rings: 10 }); h.ell([2.64, 2.3, 2.1], [0.9, 0.46, 0.72], M.CREAM, { seg: 16, rings: 10 });   // (r4: the beard, soft fur: a mass under the chin, then five locks curling)
      for (let i = 0; i < 5; i++) { const o = i - 2; lock(h, [2.64 + o * 0.26, 2.42 + (2 - Math.abs(o)) * 0.06, 2.35 - Math.abs(o) * 0.12], 1.05 - Math.abs(o) * 0.15, 0.4 - Math.abs(o) * 0.04, o === 0 ? 0.35 : Math.sign(o), M.CREAM, i * 1.3); }
      for (const sx of [-1, 1]) { face(h, [2.62 + sx * 0.5, 2.55, 3.55]); h.tor([0, 0, 0], 0.38, 0.06, M.IRON, { seg: 14, rseg: 4 }); h.pop(); } h.tube([2.48, 2.6, 3.6], [2.76, 2.6, 3.6], 0.04, 0.04, M.IRON, { seg: 4 });
      blushes(h, [[3.55, 2.05, 3.1]], 0.25); eyes(eo, es, [[2.12, 2.3, 3.55], [3.12, 2.3, 3.55]], 0.33, M.TORT);
      const cn = mk('cane'); cn.tube([3.95, 1.3, 0], [3.8, 1.3, 4.6], 0.17, 0.15, M.WOOD, { seg: 8 }); cn.sph([3.8, 1.3, 4.78], 0.4, M.GOLD, 12); cn.tor([3.81, 1.3, 4.38], 0.18, 0.06, M.GOLD, { seg: 12, rseg: 4 });
      cn.tube([2.1, 1.25, 1.55], [3.55, 1.35, 2.35], 0.38, 0.33, M.TORT, { seg: 10 }); cn.ell([3.82, 1.42, 2.4], [0.38, 0.34, 0.34], M.TORT, { seg: 12, rings: 8 });
      G.piv.cane = [3.95, 1.3, 0]; G.neck = [1.9, 0.75, 2.0]; }
    if (kind === 'golem') {   // the Sentinel
      for (const sx of [-1, 1]) b.box([sx * 1.25, 0, 1.4], [0.85, 0.8, 1.4], 0.25, M.STONE);
      b.box([0, 0, 4.3], [2.3, 1.55, 1.75], 0.35, M.STONE); b.box([0, -0.1, 3.0], [1.95, 1.35, 0.32], 0.12, M.GMOSS);
      for (const [x, y, z, rx, ry] of [[-1.2, 0.2, 6.02, 0.75, 0.62], [1.4, -0.2, 6.0, 0.55, 0.5], [-2.0, 1.2, 5.6, 0.35, 0.25]]) b.ell([x, y, z], [rx, ry, 0.18], M.GMOSS, { seg: 10, rings: 4 });
      const rn = mk('runes'); for (const [x, z] of [[-1.0, 4.9], [0.1, 4.95], [1.05, 4.75], [-0.5, 3.85], [0.65, 3.8]]) { rn.box([x, 1.58, z], [0.26, 0.05, 0.07], 0.02, M.RUNE); rn.box([x, 1.58, z], [0.07, 0.05, 0.26], 0.02, M.RUNE); }
      h.box([0, 0, 7.15], [1.55, 1.25, 1.05], 0.3, M.STONE); h.ell([0.6, 0.0, 8.22], [0.72, 0.58, 0.2], M.GMOSS, { seg: 10, rings: 4 });
      eo.box([0, 1.27, 7.25], [1.0, 0.06, 0.2], 0.05, M.RUNE); es.box([0, 1.27, 7.25], [1.0, 0.06, 0.05], 0.02, M.LID);
      const aR = mk('armR'), aL = mk('armL'); aR.box([3.0, 0.1, 4.3], [0.75, 0.75, 1.65], 0.25, M.STONE); aR.box([3.0, 0.1, 2.5], [0.6, 0.6, 0.3], 0.15, M.STONE); aL.box([-3.0, 0.1, 4.3], [0.75, 0.75, 1.65], 0.25, M.STONE);
      const shp = [[0, 1.9], [1.45, 1.55], [1.4, 0.0], [0, -2.0], [-1.4, 0.0], [-1.45, 1.55]];
      face(aL, [-3.2, 1.1, 4.0]); aL.prism(shp, -0.12, 0.12, M.ENAMEL, { b: 0.06 }); aL.prism(shp.map(([x, y]) => [x * 1.08, y * 1.06]), 0.05, 0.2, M.GOLD, { b: 0.03 });
      aL.prism([[0, 1.05], [0.42, 0.55], [0.3, 0.55], [0.3, -1.0], [-0.3, -1.0], [-0.3, 0.55], [-0.42, 0.55]], -0.22, -0.1, M.EMBLEM, { b: 0.03 }); aL.pop();
      G.piv.armL = [-3.0, 0.1, 5.6]; G.neck = [0, 0, 6.1]; G.glow = 1; }
    const out = { G }; for (const n in P) { out[n] = P[n].done(); if (out[n].nv) all.push(out[n]); } return out; }
  const model = kind => { let m = MODELS.get(kind); if (!m) { m = build(kind, lowFx() ? 0.75 : 1); MODELS.set(kind, m); } return m; };
  /* ---- pose maths: a transform is { R: [the images of x, y, z], t } ---- */
  const I = () => ({ R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] });
  const mv = (R, v) => [R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2], R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2], R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
  const comp = (A, B) => ({ R: [mv(A.R, B.R[0]), mv(A.R, B.R[1]), mv(A.R, B.R[2])], t: mv(A.R, B.t).map((v, i) => v + A.t[i]) });   // (A after B)
  function rot(axis, a, pv, sc) { const c = Math.cos(a), s = Math.sin(a), k = sc || [1, 1, 1]; let R;
    if (axis === 'y') R = [[c, 0, -s], [0, 1, 0], [s, 0, c]]; else if (axis === 'x') R = [[1, 0, 0], [0, c, s], [0, -s, c]]; else R = [[c, s, 0], [-s, c, 0], [0, 0, 1]];
    R = [R[0].map(v => v * k[0]), R[1].map(v => v * k[1]), R[2].map(v => v * k[2])]; const Rp = mv(R, pv); return { R, t: [pv[0] - Rp[0], pv[1] - Rp[1], pv[2] - Rp[2]] }; }
  const mov = t => ({ R: I().R, t });
  /* frame f of NF: breathing (u), a head tilt (or the tortoise's nod, the golem's turn), each one's gesture over part of the cycle (g, g2) */
  function pose(kind, f, shut, nofit) {
    const m = model(kind), G = m.G, ph = f / NF * TAU, u = Math.sin(ph), g = Math.max(0, Math.sin(ph - 0.6)), g2 = Math.pow(Math.max(0, Math.sin(ph - 0.3)), 2), parts = [];
    const body = { R: [[1 + 0.015 * u, 0, 0], [0, 1, 0], [0, 0, 1 + 0.032 * u]], t: [0, 0, 0] };
    let head = comp(mov([0, 0, 0.1 * u]), rot('y', 0.07 * Math.sin(ph + 1.2), G.neck));
    if (kind === 'tortoise') head = comp(mov([0, 0, 0.05 * u]), rot('x', -0.13 * Math.sin(ph), G.neck));
    if (kind === 'golem') head = comp(mov([0, 0, 0.04 * u]), rot('z', 0.08 * Math.sin(ph), G.neck));
    const glow = G.glow ? 0.5 + 0.5 * Math.sin(ph * 2) : 0, add = (mesh, T, o) => { if (mesh && mesh.nv) parts.push(Object.assign({ mesh, R: T.R, t: T.t, glow }, o || {})); };
    add(m.body, body); add(m.head, head); add(shut ? m.es : m.eo, head, { kind: shut ? 0 : IRIS[kind] }); add(m.fine, kind === 'mole' ? head : I(), { outline: false });
    if (kind === 'owl') { const ru = 1 + 0.05 * g2; add(m.tufts, comp(head, rot('y', 0, G.piv.tufts, [ru, 1, 1 + 0.08 * g2]))); add(m.wingL, rot('y', 0.05 * u - 0.12 * g2, G.piv.wingL)); add(m.wingR, rot('y', -0.04 * u + 0.06 * g, G.piv.wingR)); }
    if (kind === 'raccoon') add(m.tail, rot('z', 0.25 * Math.sin(ph * 2) * (0.4 + g), G.piv.tail));
    if (kind === 'mole') { add(m.gem, body); add(m.pawL, mov([0, 0, 0.05 * u])); add(m.pawR, comp(mov([-0.35 * g2, 0.45 * g2, 2.2 * g2]), rot('y', 0.5 * g2, G.piv.pawR))); }
    if (kind === 'frog') { const pf = 1 + 0.38 * g2; add(m.throat, rot('y', 0, G.piv.throat, [pf, pf * 0.9, pf])); add(m.net, rot('y', -0.06 * u, G.piv.net)); add(m.netmesh, rot('y', -0.06 * u, G.piv.net), { outline: false }); }
    if (kind === 'tortoise') add(m.cane, rot('y', 0.03 * u, G.piv.cane));
    if (kind === 'golem') { add(m.runes, body); add(m.armR, mov([0, 0, 0.05 * u])); add(m.armL, rot('y', 0.04 * Math.sin(ph + 0.8), G.piv.armL)); }
    const S = nofit ? 1 : (FIT[kind] || [1])[0]; if (S !== 1) for (const p of parts) { p.R = p.R.map(c => c.map(v => v * S)); p.t = p.t.map(v => v * S); }   // (r4: scaled to today's 2D size, about the feet)
    return parts; }
  /* (r4) each one's size and place matched to today's 2D sprite at in-game size (measured: the drawn box's height, its bottom and its
     middle, folkfit): [scale, dx, dy] world px, dx toward the facing; and the soft contact shadow's half-width */
  const FIT = { owl: [1.023, -2.7, -8.1], frog: [1.169, -3.7, -13.6], mole: [1.063, -3.9, -6.6], raccoon: [1.113, 1.2, -7.0], tortoise: [0.921, -2.0, -11.0], golem: [1.106, -5.7, -7.7] };
  const SHW = { owl: 22, frog: 26, mole: 22, raccoon: 20, tortoise: 34, golem: 26 };
  /* the folk face the viewer, turned a little to the east; a mirrored picture faces west */
  const TURN = -0.32, cT = Math.cos(TURN), sT = Math.sin(TURN), turn = p => { const R = p.R || [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t = p.t || [0, 0, 0], rz = v => [cT * v[0] - sT * v[1], sT * v[0] + cT * v[1], v[2]];
    return Object.assign({}, p, { R: [rz(R[0]), rz(R[1]), rz(R[2])], t: rz(t) }); };
  /* ---- drawing: one picture a frame; the 2D TownArt sprite until it is ready ---- */
  const PICS = new Map(), lastKey = new Map();
  const stats = { bakes: 0, blits: 0, bytes: 0 };
  function picFor(kind, f, shut, res, x, y) {
    const base = kind + ':' + f + (shut ? 'b' : ''), key = 'folk:' + base + '@' + res.toFixed(2), P = PICS.get(key), G = GPU();
    if (P) { if (G) G.touch(key); return P; }
    if (!G || !F()) return null;
    if (!G.queued(key)) G.bake(key, () => { const Fl = F(); if (!Fl || !Fl.glOn()) return true; let pic = null; try { pic = Fl.render(pose(kind, f, shut).map(turn), { res, outline: OUTLINE, shadow: [2, 1, SHW[kind] * (FIT[kind] || [1])[0], SHW[kind] * 0.34 * (FIT[kind] || [1])[0], 0.24] }); } catch (e) { pic = null; if (typeof console !== 'undefined') console.warn('HubFolk bake ' + base, e); }
      if (pic) { PICS.set(key, pic); lastKey.set(base, key); stats.bytes += pic.cv.width * pic.cv.height * 4; G.pic(key, pic.cv, () => { const q = PICS.get(key); if (q) stats.bytes -= q.cv.width * q.cv.height * 4; PICS.delete(key); if (lastKey.get(base) === key) lastKey.delete(base); }); } stats.bakes++; return true; }, { x, y, pri: 0 });
    const alt = lastKey.get(base); return alt ? PICS.get(alt) || null : null; }
  /* (the 2D sprite is laid with its 2x canvas's anchor at 1x (24d: ax 60, ay 118 at k / TownArt.K), so today's townsfolk stand 30 px
     toward their facing and 59 px below their spot; the models stand exactly where the 2D ones are seen) */
  const OFX = 30, OFY = 59;
  const MODELS_OK = { owl: 1, raccoon: 1, mole: 1, frog: 1, tortoise: 1, golem: 1 };
  /* draw a townsperson standing at (X, Y) (its spot, CSS px, the bob already applied), facing face (1 east, -1 west); true when drawn.
     The idle loop: NF frames over about 3 s, each one's own phase */
  function draw(c, X, Y, k, t, kind, face, blink, x, y) {
    const Fl = F(); if (!Fl || !Fl.glOn() || !MODELS_OK[kind]) return false;
    const a = c.getTransform ? c.getTransform().a || 1 : 1, res = Math.round(k * Math.max(1, Math.min(3, a)) * 20) / 20, f = Math.floor(((t * 2.6 + (x || 0) * 0.0037) % NF + NF) % NF);
    const P = picFor(kind, blink ? 0 : f, !!blink, res, x || 0, y || 0); if (!P) return false;
    const s = k / P.res; c.save(); const fit = FIT[kind] || [1, 0, 0]; c.translate(X + (OFX + fit[1]) * k + (face < 0 ? 2 * (P.cv.width / 2 - P.ax) * s : 0), Y + (OFY + fit[2]) * k); if (face < 0) c.scale(-1, 1);   /* v479d: turning to face the pet no longer moves them (the user: they 'switched position'): they stand where they stand facing east and turn in place, mirrored about their own middle */ c.drawImage(P.cv, -P.ax * s, -P.ay * s, P.cv.width * s, P.cv.height * s); c.restore(); stats.blits++; return true; }
  function warm() { if (!F() || !F().glOn() || typeof HubFacilities === 'undefined' || typeof hub === 'undefined' || !hub || typeof hubC === 'undefined') return; const a = hub.dpr || 1, res = Math.round(hub.k * a * 20) / 20;
    let L = []; try { L = (HubFacilities.extraEntities() || []).filter(e => e && e.kind === 'npc' && e.npc); } catch (e) { L = []; }
    for (const e of L) { const kind = e.npc.kind; if (!MODELS_OK[kind]) continue; for (let f = 0; f < NF; f++) picFor(kind, f, false, res, e.x, e.y); picFor(kind, 0, true, res, e.x, e.y); } }
  if (GPU()) { GPU().onWarm(warm); GPU().onRelease(() => { PICS.clear(); lastKey.clear(); stats.bytes = 0; if (typeof GLM !== 'undefined') for (const m of all) try { GLM.free(m); } catch (e) {} }); }
  return { draw, pose, model, stats, OUTLINE, NF, FIT, _turn: turn, pics: () => PICS.size, mb: () => +(stats.bytes / 1048576).toFixed(2),
    _sheet: kind => { const L = []; for (let f = 0; f < NF; f++) L.push(pose(kind, f, false).map(turn)); L.push(pose(kind, 0, true).map(turn)); return L; } };
})();
