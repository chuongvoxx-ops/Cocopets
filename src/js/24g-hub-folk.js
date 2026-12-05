/* ---------- (v479 TP) HubFolk: Pocket Town's townsfolk as light GPU models, baked like the rifts' monsters ----------
   The six townsfolk 24d places (Madame Ova the owl, Marina the frog, Glim the mole, Pockets the raccoon, Grandpa Moss the tortoise and
   the Sentinel, a stone golem) keep their characters and colours from the 2D art (23a TownArt.npc), now as small cel-shaded models
   with the town's ink (TP-MAT 1280..1288: fur, cloth, glossy skin, brass, wet black eyes with a glint, a hex-plated shell, golem stone
   with runes of light). Each is rendered ONCE per idle frame into a picture (four breathing frames: the body swells, the head
   rises, each one's own small gesture — Ova's wing round her egg, Marina's net, Glim's paws, Pockets' tail, Moss's cane, the Sentinel's
   runes pulsing — plus a blink), like the rifts' brood (20zt5): a frame costs one drawImage. Facing follows the 2D (mirrored toward
   the player). Bakes go through HubGPU (24e); the 2D TownArt sprite is drawn until a picture is ready, and always without WebGL. */
globalThis.HubFolk = (() => {   /* (a global property: files loaded earlier may test typeof HubFolk) */
  'use strict';
  const TAU = Math.PI * 2, NF = 4;
  const F = () => globalThis.HubFlora || null, GPU = () => globalThis.HubGPU || null;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const M = { LAV: 1280, GREY: 1280.1, BROWN: 1280.2, CREAM: 1280.3, CHAR: 1280.4, NAVY: 1281, RED: 1281.1, LEATHER: 1281.2, SKY: 1281.3, WHITE: 1281.4,
    FROG: 1282, TORT: 1282.1, PINK: 1282.2, HORN: 1282.3, BELLY: 1282.4, BRASS: 1283, GOLD: 1283.1, IRON: 1283.2, EYE: 1284, EYEW: 1284.1, LID: 1284.2,
    STONE: 1285, GMOSS: 1285.1, RUNE: 1285.2, SHELL: 1286, LENS: 1287, PEARL: 1287.1, EGG: 1287.2, WOOD: 1288, WOODD: 1288.1, RED2: 1275, YEL: 1275.4 };
  /* ---- the models: parts by role (body swells, head rises, eyes swap for the blink, prop has its own gesture) ---- */
  const MODELS = new Map(), all = [];
  const B0 = q => GLM.builder(q);
  /* eyes: a big wet black bead with a white glint (open), or a curved lid line (shut), at p looking along +y */
  function eyes(Bo, Bs, pts, r) { for (const p of pts) { Bo.ell(p, [r, r * 0.55, r * 1.12], M.EYE, { seg: 12, rings: 8 }); Bo.sph([p[0] - r * 0.3, p[1] + r * 0.45, p[2] + r * 0.4], r * 0.3, M.EYEW, 6);
      Bs.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [p[0], p[1] + r * 0.2, p[2] + r * 0.15]); Bs.tor([0, 0, 0], r * 0.85, r * 0.16, M.LID, { seg: 10, rseg: 4, ph0: Math.PI * 1.1, ph1: Math.PI * 1.9 }); Bs.pop(); } }
  const cone = (B, a, b, r, m) => B.tube(a, b, r, 0.02, m, { seg: 8, cap0: 'flat', cap1: false });
  function build(kind, q) {
    const P = { body: B0(q), head: B0(q), eo: B0(q), es: B0(q), prop: B0(q) }, b = P.body, h = P.head, o = P.prop; let pivot = [0, 0, 0], gest = 'none', glow = 0;
    if (kind === 'owl') {   // Madame Ova: plump lavender owl, cream face, navy ear tufts, starry navy shawl, an egg in her wing
      b.ell([0, 0, 3.2], [2.55, 2.25, 3.0], M.LAV, { seg: 20, rings: 14 }); b.ell([0, 1.55, 2.6], [1.55, 0.8, 1.7], M.CREAM, { seg: 14, rings: 8 });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) b.ell([-1.0 + i * 0.5 + r * 0.25, 2.18 - r * 0.05, 1.5 + r * 0.6], [0.26, 0.12, 0.2], M.LAV, { seg: 6, rings: 3 });
      b.ell([0, 0.05, 1.55], [2.75, 2.45, 1.45], M.NAVY, { seg: 20, rings: 10, th0: 0.55, th1: 2.2 });
      for (const sx of [-1, 1]) b.ell([sx * 0.8, 0.9, 0.18], [0.65, 0.5, 0.25], M.HORN, { seg: 8, rings: 4 });
      h.ell([0, 1.75, 4.55], [1.75, 0.75, 1.25], M.CREAM, { seg: 14, rings: 8 }); for (const sx of [-1, 1]) cone(h, [sx * 1.6, 0.2, 5.4], [sx * 1.25, 0.1, 7.2], 0.55, M.NAVY);
      cone(h, [0, 2.2, 4.25], [0, 2.85, 3.85], 0.32, M.HORN); for (const sx of [-1, 1]) h.ell([sx * 1.35, 2.15, 4.05], [0.38, 0.12, 0.22], M.PINK, { seg: 8, rings: 3 });
      eyes(P.eo, P.es, [[-0.78, 2.3, 4.75], [0.78, 2.3, 4.75]], 0.48);
      o.ell([2.05, 0.6, 2.9], [0.6, 1.0, 1.5], M.LAV, { seg: 10, rings: 6 }); o.ell([2.5, 1.35, 1.8], [0.75, 0.7, 0.95], M.EGG, { seg: 12, rings: 8 }); o.sph([2.35, 1.95, 2.1], 0.22, M.PINK, 6); pivot = [2.1, 0.5, 3.6]; gest = 'wing'; }
    if (kind === 'raccoon') {   // Pockets: grey raccoon, red vest, cream belly, a dark mask, striped tail, a gold coin purse
      b.ell([0, 0, 2.7], [2.2, 1.95, 2.6], M.GREY, { seg: 18, rings: 12 }); b.ell([0, 0.05, 2.9], [2.3, 2.05, 1.55], M.RED, { seg: 18, rings: 8, th0: 0.6, th1: 2.4 });
      b.ell([0, 1.7, 2.3], [0.95, 0.6, 1.3], M.CREAM, { seg: 12, rings: 8 }); for (const sx of [-1, 1]) b.ell([sx * 0.95, 0.8, 0.2], [0.6, 0.55, 0.25], M.CHAR, { seg: 8, rings: 4 });
      b.ell([-2.35, 0.9, 1.4], [0.75, 0.6, 0.85], M.GOLD, { seg: 10, rings: 6 }); b.tor([-2.35, 0.9, 2.15], 0.35, 0.09, M.LEATHER, { seg: 10, rseg: 4 });
      h.ell([0, 0.15, 5.7], [2.0, 1.75, 1.6], M.GREY, { seg: 18, rings: 12 }); for (const sx of [-1, 1]) { h.ell([sx * 0.85, 1.3, 5.85], [0.85, 0.5, 0.55], M.CHAR, { seg: 10, rings: 6 }); cone(h, [sx * 1.25, 0, 6.8], [sx * 1.45, -0.1, 8.0], 0.6, M.GREY); }
      h.ell([0, 1.5, 5.15], [0.85, 0.6, 0.62], M.CREAM, { seg: 10, rings: 6 }); h.sph([0, 2.05, 5.35], 0.28, M.EYE, 8);
      eyes(P.eo, P.es, [[-0.82, 1.72, 5.95], [0.82, 1.72, 5.95]], 0.38);
      for (let i = 0; i < 6; i++) { const u = i / 5, x = 1.7 + Math.sin(u * 2.2) * 1.4, z = 0.9 + u * 3.0; o.sph([x, -1.2 + u * 0.3, z], 0.62 - u * 0.12, i % 2 ? M.CHAR : M.GREY, 10); } pivot = [1.6, -1.1, 0.9]; gest = 'tail'; }
    if (kind === 'mole') {   // Glim: velvet brown mole, tan leather apron with tools, brass goggles with cyan lenses, a pink nose, big paws
      b.ell([0, 0, 3.0], [2.5, 2.15, 2.95], M.BROWN, { seg: 18, rings: 12 }); b.ell([0, 1.55, 2.0], [1.75, 0.75, 1.55], M.LEATHER, { seg: 14, rings: 8 });
      b.box([0, 2.25, 1.6], [0.85, 0.2, 0.38], 0.08, M.WOODD); b.tube([-0.55, 2.3, 1.9], [-0.55, 2.3, 2.7], 0.11, 0.09, M.IRON, { seg: 5 }); b.crystal([0.35, 2.3, 1.95], [0.5, 2.35, 3.0], 0.18, M.LENS, { n: 5 });
      for (const sx of [-1, 1]) b.ell([sx * 0.85, 0.8, 0.2], [0.62, 0.55, 0.25], M.CHAR, { seg: 8, rings: 4 });
      h.ell([0, 1.7, 3.85], [1.05, 0.95, 0.85], M.CREAM, { seg: 12, rings: 8 }); h.sph([0, 2.6, 4.15], 0.42, M.PINK, 8);
      h.tor([0, -0.2, 5.15], 1.95, 0.14, M.CHAR, { seg: 20, rseg: 4 }); for (const sx of [-1, 1]) { h.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [sx * 0.95, 1.85, 5.15]); h.tor([0, 0, 0], 0.72, 0.2, M.BRASS, { seg: 14, rseg: 6 }); h.ell([0, 0, 0.05], [0.62, 0.62, 0.14], M.LENS, { seg: 12, rings: 4 }); h.pop(); }
      eyes(P.eo, P.es, [[-0.95, 2.05, 5.1], [0.95, 2.05, 5.1]], 0.2);
      for (const sx of [-1, 1]) { o.ell([sx * 2.05, 1.25, 1.35], [0.85, 0.65, 0.55], M.CREAM, { seg: 10, rings: 6 }); for (let k = -1; k <= 1; k++) o.tube([sx * 2.05 + k * 0.32, 1.75, 1.2], [sx * 2.05 + k * 0.38, 2.05, 0.9], 0.07, 0.03, M.CHAR, { seg: 4 }); } pivot = [0, 1.2, 1.4]; gest = 'paws'; }
    if (kind === 'frog') {   // Marina: glossy green frog, pale belly, sky-blue bandana, a pearl necklace, a little net
      b.ell([0, 0, 2.5], [2.55, 2.25, 2.3], M.FROG, { seg: 18, rings: 12 }); b.ell([0, 1.6, 2.1], [1.6, 0.7, 1.45], M.BELLY, { seg: 12, rings: 8 });
      for (const sx of [-1, 1]) b.ell([sx * 2.35, 0.7, 0.25], [1.1, 0.75, 0.25], M.FROG, { seg: 10, rings: 4 });
      for (let i = 0; i < 7; i++) { const a = Math.PI * (0.15 + 0.7 * i / 6); b.sph([Math.cos(a) * 1.9, 1.3 + Math.sin(a) * 0.7, 3.4 - Math.sin(a) * 0.45], 0.24, M.PEARL, 6); }
      for (const sx of [-1, 1]) { h.sph([sx * 1.1, 0.7, 4.55], 0.98, M.FROG, 14); h.ell([sx * 1.75, 1.85, 3.45], [0.4, 0.12, 0.24], M.PINK, { seg: 8, rings: 3 }); }
      h.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 2.1, 3.7]); h.tor([0, 0, 0], 0.85, 0.09, M.LID, { seg: 12, rseg: 4, ph0: Math.PI * 1.15, ph1: Math.PI * 1.85 }); h.pop();
      b.ell([0, -0.05, 3.55], [2.35, 2.05, 0.75], M.SKY, { seg: 18, rings: 6, th0: 1.1, th1: 2.0 }); b.ell([1.95, -0.55, 3.65], [0.42, 0.5, 0.42], M.SKY, { seg: 8, rings: 5 }); cone(b, [2.1, -0.7, 3.55], [2.8, -1.1, 2.85], 0.3, M.SKY);
      for (const sx of [-1, 1]) { P.eo.sph([sx * 1.1, 1.35, 4.8], 0.62, M.EYEW, 12); } eyes(P.eo, P.es, [[-1.1, 1.82, 4.85], [1.1, 1.82, 4.85]], 0.4);
      o.tube([-2.7, 0.8, 0.3], [-3.6, 0.4, 6.0], 0.13, 0.11, M.WOOD, { seg: 6 }); o.push([1, 0, 0], [0, 0.4, 0.92], [0, -0.92, 0.4], [-3.75, 0.35, 6.75]); o.tor([0, 0, 0], 0.95, 0.09, M.WOOD, { seg: 16, rseg: 4 }); o.ell([0, 0, -0.35], [0.85, 0.85, 0.45], M.WHITE, { seg: 10, rings: 5, th0: Math.PI / 2, th1: Math.PI }); o.pop(); pivot = [-2.7, 0.8, 0.3]; gest = 'net'; }
    if (kind === 'tortoise') {   // Grandpa Moss: a mossy domed shell of hex plates with two mushrooms, a wrinkled head, half-moon spectacles, a white beard, a cane
      b.ell([-0.3, 0, 1.55], [3.0, 2.4, 2.4], M.SHELL, { seg: 22, rings: 10, th0: 0, th1: Math.PI / 2 }); b.tor([-0.3, 0, 1.55], 2.85, 0.32, M.TORT, { seg: 24, rseg: 5 });
      b.ell([-0.3, 0, 1.3], [2.6, 2.1, 0.9], M.TORT, { seg: 16, rings: 6 }); for (const [x, y] of [[-2.1, 1.3], [1.5, 1.4], [-2.1, -1.0], [1.5, -1.0]]) b.ell([x, y, 0.45], [0.65, 0.6, 0.6], M.TORT, { seg: 8, rings: 5 });
      for (const [x, y, m] of [[-1.5, 0.3, M.RED2], [0.7, -0.1, M.YEL]]) { b.tube([x, y, 3.3], [x, y, 4.0], 0.12, 0.1, M.CREAM, { seg: 5 }); b.ell([x, y, 4.0], [0.55, 0.5, 0.35], m, { seg: 10, rings: 5, th0: 0, th1: Math.PI / 2, cap: true, capM: M.CREAM }); }
      h.tube([1.8, 0.7, 1.9], [2.4, 1.2, 3.0], 0.62, 0.58, M.TORT, { seg: 10 }); h.ell([2.55, 1.4, 3.4], [1.2, 1.1, 1.05], M.TORT, { seg: 14, rings: 9 });
      h.ell([2.6, 2.05, 2.55], [0.75, 0.45, 0.95], M.WHITE, { seg: 10, rings: 6 }); cone(h, [2.6, 2.2, 2.2], [2.65, 2.3, 1.2], 0.45, M.WHITE);
      for (const sx of [-1, 1]) { h.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [2.55 + sx * 0.5, 2.45, 3.45]); h.tor([0, 0, 0], 0.36, 0.06, M.IRON, { seg: 12, rseg: 4, ph0: Math.PI, ph1: TAU }); h.pop(); }
      eyes(P.eo, P.es, [[2.05, 2.35, 3.6], [3.05, 2.35, 3.6]], 0.24);
      o.tube([3.9, 1.3, 0], [3.75, 1.3, 4.6], 0.17, 0.15, M.WOOD, { seg: 6 }); o.sph([3.75, 1.3, 4.75], 0.38, M.GOLD, 8); pivot = [3.9, 1.3, 0]; gest = 'cane'; }
    if (kind === 'golem') {   // the Sentinel: stacked stone blocks with moss, glowing runes and eyes, a round shield with the Tower on it
      for (const sx of [-1, 1]) b.box([sx * 1.25, 0, 1.4], [0.85, 0.8, 1.4], 0.25, M.STONE);
      b.box([0, 0, 4.3], [2.3, 1.55, 1.75], 0.35, M.STONE); b.box([0, -0.1, 3.0], [1.9, 1.3, 0.35], 0.12, M.GMOSS);
      for (const [x, z] of [[-1.2, 6.0], [1.3, 5.95]]) b.ell([x, 0.2, z], [0.7, 0.6, 0.18], M.GMOSS, { seg: 8, rings: 3 });
      for (const [x, z, w, hh] of [[-0.6, 4.7, 0.12, 0.5], [0, 4.2, 0.5, 0.1], [0.6, 4.7, 0.12, 0.5], [0, 3.7, 0.12, 0.35]]) b.box([x, 1.58, z], [w, 0.05, hh], 0, M.RUNE);
      h.box([0, 0, 7.15], [1.55, 1.25, 1.05], 0.3, M.STONE); h.ell([0.6, 0.0, 8.2], [0.7, 0.55, 0.2], M.GMOSS, { seg: 8, rings: 3 });
      P.eo.box([-0.6, 1.27, 7.25], [0.28, 0.05, 0.16], 0.04, M.RUNE); P.eo.box([0.6, 1.27, 7.25], [0.28, 0.05, 0.16], 0.04, M.RUNE);
      P.es.box([-0.6, 1.27, 7.2], [0.28, 0.05, 0.04], 0, M.LID); P.es.box([0.6, 1.27, 7.2], [0.28, 0.05, 0.04], 0, M.LID);
      for (const sx of [-1, 1]) o.box([sx * 3.0, 0.1, 4.3], [0.75, 0.75, 1.65], 0.25, M.STONE);
      o.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [-3.15, 1.1, 4.0]); o.ell([0, 0, 0], [1.55, 1.85, 0.25], M.STONE, { seg: 16, rings: 6 }); o.tor([0, 0, 0.1], 1.6, 0.14, M.GOLD, { seg: 22, rseg: 4 }); o.box([0, -0.2, 0.32], [0.3, 0.75, 0.06], 0.03, M.GOLD); o.box([0, 0.75, 0.32], [0.48, 0.15, 0.06], 0.03, M.GOLD); o.pop();
      pivot = [0, 0, 5.5]; gest = 'runes'; glow = 1; }
    const out = { pivot, gest, glow }; for (const k in P) { out[k] = P[k].done(); if (out[k].nv) all.push(out[k]); } return out; }
  const model = kind => { let m = MODELS.get(kind); if (!m) { m = build(kind, lowFx() ? 0.75 : 1); MODELS.set(kind, m); } return m; };
  /* ---- a frame: the parts posed for idle phase f (0..NF-1), eyes open or shut ---- */
  const rotAbout = (pv, axis, a) => { const c = Math.cos(a), s = Math.sin(a); let R;
    if (axis === 'y') R = [[c, 0, -s], [0, 1, 0], [s, 0, c]]; else if (axis === 'x') R = [[1, 0, 0], [0, c, s], [0, -s, c]]; else R = [[c, s, 0], [-s, c, 0], [0, 0, 1]];
    const Rp = [R[0][0] * pv[0] + R[1][0] * pv[1] + R[2][0] * pv[2], R[0][1] * pv[0] + R[1][1] * pv[1] + R[2][1] * pv[2], R[0][2] * pv[0] + R[1][2] * pv[1] + R[2][2] * pv[2]];
    return { R, t: [pv[0] - Rp[0], pv[1] - Rp[1], pv[2] - Rp[2]] }; };
  function pose(kind, f, shut) {
    const m = model(kind), u = Math.sin(f / NF * TAU), sw = 1 + 0.03 * u, up = 0.09 * u, parts = [];
    parts.push({ mesh: m.body, R: [[1 + 0.012 * u, 0, 0], [0, 1, 0], [0, 0, sw]] });
    parts.push({ mesh: m.head, t: [0, 0, up * 1.4] }); parts.push({ mesh: shut ? m.es : m.eo, t: [0, 0, up * 1.4], glow: m.glow ? 0.5 + 0.5 * u : 0, outline: shut ? false : undefined });
    let pr = { t: [0, 0, up] };
    if (m.gest === 'wing') pr = rotAbout(m.pivot, 'y', 0.06 * u); if (m.gest === 'tail') pr = rotAbout(m.pivot, 'z', 0.22 * u); if (m.gest === 'net') pr = rotAbout(m.pivot, 'y', -0.08 * u);
    if (m.gest === 'cane') pr = rotAbout(m.pivot, 'y', 0.04 * u); if (m.gest === 'paws') pr = { t: [0, 0, 0.12 * Math.max(0, u)] }; if (m.gest === 'runes') pr = { t: [0, 0, 0.05 * u] };
    parts.push({ mesh: m.prop, R: pr.R, t: pr.t, glow: m.glow ? 0.5 + 0.5 * u : 0 });
    return parts.filter(p => p.mesh && p.mesh.nv); }
  /* the folk face the viewer, turned a little to the east; a mirrored picture faces west */
  const TURN = -0.32, cT = Math.cos(TURN), sT = Math.sin(TURN), turn = p => { const R = p.R || [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t = p.t || [0, 0, 0], rz = v => [cT * v[0] - sT * v[1], sT * v[0] + cT * v[1], v[2]];
    return Object.assign({}, p, { R: [rz(R[0]), rz(R[1]), rz(R[2])], t: rz(t) }); };
  /* ---- drawing: one picture a frame; the 2D TownArt sprite until it is ready ---- */
  const PICS = new Map(), lastKey = new Map();
  const stats = { bakes: 0, blits: 0 };
  function picFor(kind, f, shut, res, x, y) {
    const base = kind + ':' + f + (shut ? 'b' : ''), key = 'folk:' + base + '@' + res.toFixed(2), P = PICS.get(key), G = GPU();
    if (P) { if (G) G.touch(key); return P; }
    if (!G || !F()) return null;
    if (!G.queued(key)) G.bake(key, () => { const Fl = F(); if (!Fl || !Fl.glOn()) return true; let pic = null; try { pic = Fl.render(pose(kind, f, shut).map(turn), { res, outline: 1.15 }); } catch (e) { pic = null; if (typeof console !== 'undefined') console.warn('HubFolk bake ' + base, e); }
      if (pic) { PICS.set(key, pic); lastKey.set(base, key); G.pic(key, pic.cv, () => { PICS.delete(key); if (lastKey.get(base) === key) lastKey.delete(base); }); } stats.bakes++; return true; }, { x, y, pri: 0 });
    const alt = lastKey.get(base); return alt ? PICS.get(alt) || null : null; }
  /* draw a townsperson standing at (X, Y) (its feet, CSS px, the bob already applied), facing face (1 east, -1 west); true when drawn */
  function draw(c, X, Y, k, t, kind, face, blink, x, y) {
    const Fl = F(); if (!Fl || !Fl.glOn() || !MODELS_OK[kind]) return false;
    const a = c.getTransform ? c.getTransform().a || 1 : 1, res = Math.round(k * Math.max(1, Math.min(3, a)) * 20) / 20, f = Math.floor(((t * 0.9 + (x || 0) * 0.0037) % NF + NF) % NF);
    const P = picFor(kind, blink ? 0 : f, !!blink, res, x || 0, y || 0); if (!P) return false;
    const s = k / P.res; c.save(); c.translate(X + face * OFX * k, Y + OFY * k); if (face < 0) c.scale(-1, 1); c.drawImage(P.cv, -P.ax * s, -P.ay * s, P.cv.width * s, P.cv.height * s); c.restore(); stats.blits++; return true; }
  /* (the 2D sprite is laid with its 2x canvas's anchor at 1x (24d: ax 60, ay 118 at k / TownArt.K), so today's townsfolk stand 30 px
     toward their facing and 59 px below their spot; the models stand exactly where the 2D ones are seen) */
  const OFX = 30, OFY = 59;
  const MODELS_OK = { owl: 1, raccoon: 1, mole: 1, frog: 1, tortoise: 1, golem: 1 };
  function warm() { if (!F() || !F().glOn() || typeof HubFacilities === 'undefined' || typeof hub === 'undefined' || !hub || typeof hubC === 'undefined') return; const a = hub.dpr || 1, res = Math.round(hub.k * a * 20) / 20;
    let L = []; try { L = (HubFacilities.extraEntities() || []).filter(e => e && e.kind === 'npc' && e.npc); } catch (e) { L = []; }
    for (const e of L) { const kind = e.npc.kind; if (!MODELS_OK[kind]) continue; for (let f = 0; f < NF; f++) picFor(kind, f, false, res, e.x, e.y); picFor(kind, 0, true, res, e.x, e.y); } }
  if (GPU()) { GPU().onWarm(warm); GPU().onRelease(() => { PICS.clear(); lastKey.clear(); if (typeof GLM !== 'undefined') for (const m of all) try { GLM.free(m); } catch (e) {} }); }
  return { draw, pose, model, stats, pics: () => PICS.size, _sheet: kind => [0, 1, 2, 3].map(f => pose(kind, f, false).map(turn)).concat([pose(kind, 0, true).map(turn)]) };
})();
