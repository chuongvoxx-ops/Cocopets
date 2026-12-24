/* ---------- the Drowned Belfry: ULDROTH THE DROWNED HERALD on the forest's art kit (vNEXT HD; the rules are 20t5's and are not touched here) ----------
   The same beast, made properly: a vast slate-green angler of the abyss that hauls itself on webbed hands, a flat wide head with an underbite of clear needles, the
   crown of three torn gill fins, the hooked lure with its light, the pale grooved throat with three slits of turquoise behind it, and (new) the long tail of a sea beast
   behind it, flukes, a sail down the back, barnacles, weed that hangs from the chin and shoulders, small lights along the flanks.
   POSE   20t5's own rig (MODEL.rig: the frames of his body, head, jaw, throat, lure, limbs) is asked once a frame and this skeleton is laid on it, so a blow, a weak
          point and what is drawn are always one thing; what the old rig has not (tail, webs, lids, ropes, breath, the spine's give) is added here.
   SPACE  the rig's own units, x ahead, y left, z up; every bone is drawn VIS (1.4 tiles) times that, the head's HS times that again. ---------- */
const BEL_ULD_HD = (() => {
  if (typeof BEL_B2 === 'undefined' || !BEL_B2 || typeof BEL_ULDROTH === 'undefined') return null;
  const { sin, cos, max, min, pow, abs, sqrt, atan2, hypot, PI, TAU, GY, cl, lerp, ss, hash, angd, add, sub, mul, dot, cross, nrm, mix, tab, bez, smooth, floor, dirM, blink } = AF_B2, K = BEL_B2, { M, fan } = K;
  const OLD = BEL_ULDROTH.MODEL, VIS = OLD.VIS, HS = 0.84, SG = [1, -1];

  /* ================= bones ================= */
  let nb = 0; const bn = (n = 1) => { const b = nb; nb += n; return b; };
  const B0 = bn(), B1 = bn(), B2 = bn(), NK = bn(), NH = bn(), NT = 8, TL = bn(NT), HED = bn(), JW = bn(), TH = bn(), LD = bn(2), NL = 7, LU = bn(NL), BU = bn(), NF = 3,
    UA = bn(2), FA = bn(2), PA = bn(2), PB = bn(2), TG = bn(2), SH = bn(2), QA = bn(2), QB = bn(2), WR = bn(2), AK = bn(2), FK = bn(4), CF = bn(3 * NF), CK = bn(4 * 2);
  const RP = [];                       // (the ropes: weed at the chin, jaw, shoulders and wrists, the lure's threads)
  const rope = (n, seg, w, sd, at) => RP.push(Object.assign({ b: bn(n), n, seg, w, sd, i: RP.length }, at));
  for (const g of SG) { rope(5, 0.34, 0.075, 3 + g, { on: 'jaw', p: [1.72, 0.42 * g, -0.22], g }); rope(4, 0.30, 0.06, 7 + g, { on: 'jaw', p: [1.0, 0.98 * g, -0.40], g }); rope(5, 0.36, 0.085, 11 + g, { on: 'sho', p: [0.35, 1.36 * g, 2.05], g }); rope(4, 0.32, 0.07, 15 + g, { on: 'wri', p: [0, 0, 0], g }); }
  for (let i = 0; i < 4; i++) rope(3, 0.17, 0.028, 20 + i, { on: 'bulb', p: [0.10 * cos(i * 1.57 + 0.5), 0.10 * sin(i * 1.57 + 0.5), -0.12], g: i % 2 ? 1 : -1, a: i * 1.57 + 0.5, thin: 1 });
  const NB = nb;

  /* the spine in the bind pose, from the tail's end to inside the skull: [x, z], half width, half height, the bone there (its number along B) */
  const TX = i => -1.35 - i * 0.62, TZ = [0.86, 0.72, 0.60, 0.49, 0.39, 0.31, 0.24, 0.19];
  const SPN = [[-6.0, 0.17, 0.05, 0.05], [-5.3, 0.20, 0.15, 0.16], [-4.5, 0.29, 0.25, 0.27], [-3.6, 0.42, 0.38, 0.41], [-2.75, 0.58, 0.58, 0.57], [-1.95, 0.80, 0.86, 0.76], [-1.2, 1.06, 1.20, 0.97], [-0.55, 1.42, 1.50, 1.14], [-0.02, 1.92, 1.58, 1.24], [0.26, 2.50, 1.47, 1.18], [0.42, 3.02, 1.24, 1.02], [0.58, 3.45, 1.04, 0.84], [0.80, 3.80, 0.94, 0.60], [1.10, 4.0, 0.70, 0.36]];
  const SPP = smooth(SPN.map(s => [s[0], 0, s[1]]), 3), SPL = (() => { const L = [0]; for (let i = 1; i < SPP.length; i++) L.push(L[i - 1] + hypot(SPP[i][0] - SPP[i - 1][0], SPP[i][2] - SPP[i - 1][2])); return L; })(), SPT = SPN.map((s, i) => [SPL[i * 3] / SPL[SPL.length - 1], s[2], s[3]]);
  /* how each point of the spine is held: [index along SPP, bone] */
  const HOLD = (() => { const near = (x, z) => { let b = 0, d = 1e9; SPP.forEach((p, i) => { const e = hypot(p[0] - x, p[2] - z); if (e < d) { d = e; b = i; } }); return b; }, H = []; for (let i = NT - 1; i >= 0; i--) H.push([near(TX(i), TZ[i]), TL + i]); H.push([near(-0.55, 1.42), B0], [near(-0.02, 1.92), B1], [near(0.30, 2.6), B2], [near(0.55, 3.38), NK], [near(0.80, 3.80), NH]); return H; })();
  const held = f => { if (f <= HOLD[0][0]) return [HOLD[0][1], HOLD[0][1], 0]; for (let i = 0; i < HOLD.length - 1; i++) { const a = HOLD[i], b = HOLD[i + 1]; if (f <= b[0]) return [a[1], b[1], (f - a[0]) / (b[0] - a[0])]; } const e = HOLD[HOLD.length - 1][1]; return [e, e, 0]; };
  /* a point of the hide: f along SPP, a round from the back (0) to the belly (PI), d above it */
  const SFR = SPP.map((p, i) => { const q = SPP[min(SPP.length - 1, i + 1)], o = SPP[max(0, i - 1)], T = nrm(sub(q, o)); return [T, nrm(cross([0, 1, 0], T)).map(v => -v)]; });
  const bulge = (t, a) => { const c = cos(a), s = abs(sin(a)), sh = Math.exp(-pow((t - 0.735) / 0.075, 2)), hp = Math.exp(-pow((t - 0.515) / 0.06, 2)); return 1 + 0.10 * sh * s * (c > -0.2 ? 1 : 0.4) + 0.08 * hp * s + 0.05 * max(0, c) * Math.exp(-pow((a > PI ? a - TAU : a) / 0.22, 2)) * (0.6 + 0.4 * sin(t * 90)) - 0.035 * max(0, -c) * (0.5 + 0.5 * sin(t * 120)) * ss(0.5, 0.62, t); };
  const hide = (f, a, d) => { const i = min(SPP.length - 2, max(0, floor(f))), w = f - i, p = mix(SPP[i], SPP[i + 1], w), up0 = nrm(mix(SFR[i][1], SFR[i + 1][1], w)), up = up0[2] < 0 && up0[0] > 0 ? mul(up0, -1) : up0, t = lerp(SPL[i], SPL[i + 1], w) / SPL[SPL.length - 1], r = tab(SPT, t), e = bulge(t, a), y = AF_B2.se(sin(a), 2.2) * r[1] * e, h = AF_B2.se(cos(a), 2.2) * r[2] * e, n = nrm(add([0, sin(a) / max(0.05, r[1]), 0], mul(up, cos(a) / max(0.05, r[2])))); return [add(add(add(p, [0, y, 0]), mul(up, h)), mul(n, d || 0)), n, up]; };

  /* ================= the crown, the cheeks' frill, the hands: fins about their own roots ================= */
  /* the crown's middle fin stands across (seen from the front as a fan), the side pair lean out; bones up along each at FJ of its length */
  const FJ = [0, 0.34, 0.66];
  const CROWN = [{ L: 2.55, sp: 0.98, n: 7, ch: 0.80, sd: 3, brk: 0.28, prof: v => 0.60 + 0.40 * pow(sin(PI * (0.06 + 0.88 * v)), 0.9), lean: 0 }, { L: 2.15, sp: 1.15, n: 6, ch: 0.75, sd: 8, brk: 0.2, prof: v => 0.52 + 0.48 * pow(sin(PI * (0.05 + 0.75 * v)), 0.8), lean: 0.16, g: 1 }, { L: 2.15, sp: 1.15, n: 6, ch: 0.75, sd: 13, brk: 0.34, prof: v => 0.52 + 0.48 * pow(sin(PI * (0.20 + 0.75 * v)), 0.8), lean: -0.16, g: -1 }]
    .map((o, i) => fan(Object.assign(o, { cut: 0.24, curl: -0.16, rip: 0.022, put: (u, a, l) => [l - 0.10 * u, a, u], i })));
  const CHEEK = []; for (let j = 0; j < 2; j++) for (const g of SG) CHEEK.push(fan({ L: j ? 1.05 : 1.45, sp: j ? 0.9 : 1.05, n: j ? 4 : 5, ch: 0.5, sd: 21 + j * 7 + g, cut: 0.26, curl: -0.18, rip: 0.02, prof: v => 0.6 + 0.4 * sin(PI * (0.1 + 0.8 * v)), put: (u, a, l) => [-0.62 * u + 0.25 * a, g * (0.76 * u - l * 0.6), 0.10 * u + a], g, j }));
  const hand = (L, n, sp, ch, sd, g) => fan({ L, sp, n, ch, sd, cut: 0.13, curl: 0.03, rip: 0.012, prof: v => 0.66 + 0.34 * pow(sin(PI * (0.12 + 0.76 * (g > 0 ? v : 1 - v))), 0.8), lean: 0, put: (u, a, l) => [u, a, l + 0.05 * sin(PI * min(1, u / L)) + 0.03] });
  const HANDS = SG.map(g => hand(2.15, 5, 1.62, 0.62, 31 + g, g)), FEET = SG.map(g => hand(1.62, 4, 1.45, 0.5, 41 + g, g));
  const FLUKE = SG.map(g => fan({ L: 2.5, sp: 1.02, n: 7, ch: 0.30, sd: 51 + g, cut: 0.20, curl: 0.05, rip: 0.02, prof: v => 0.36 + 0.64 * pow(v, 1.4), put: (u, a, l) => [-u * 0.86 + a * 0.50, g * (u * 0.50 + a * 0.86), l + 0.02], g }));
  const chainOn = (A, n, L) => p => { const h = L * cl(CUR.u), F = FJ; for (let j = n - 1; j > 0; j--) if (h > (F[j] - 0.17) * L || j === 1) return [A + j - 1, A + j, ss((F[j] - 0.17) * L, (F[j] + 0.17) * L, h)]; return [A, A, 0]; };
  const CUR = { get u() { return CUR.G ? CUR.G.u : 0; }, G: null };

  /* the skull by sections [x, z, half width, up, down, squareness] and the jaw's shell under it (frame: the jaw's hinge) */
  const SK = [[-0.86, 0.04, 0.50, 0.24, 0.40, 2.1], [-0.58, 0.10, 0.80, 0.38, 0.52, 2.1], [-0.18, 0.15, 1.04, 0.45, 0.52, 2.2], [0.24, 0.18, 1.13, 0.44, 0.42, 2.3], [0.62, 0.17, 1.08, 0.38, 0.34, 2.4], [0.98, 0.17, 0.92, 0.30, 0.27, 2.5], [1.26, 0.20, 0.72, 0.22, 0.20, 2.5], [1.46, 0.24, 0.52, 0.16, 0.15, 2.4], [1.60, 0.27, 0.30, 0.10, 0.10, 2.2], [1.66, 0.28, 0.04, 0.03, 0.03, 2]];
  const JR = [[-0.16, 0.92, 0.42, 0.04], [0.15, 1.08, 0.52, -0.03], [0.55, 1.18, 0.58, -0.05], [0.95, 1.16, 0.60, 0.02], [1.30, 1.03, 0.62, 0.13], [1.60, 0.82, 0.60, 0.28], [1.84, 0.56, 0.52, 0.42], [2.00, 0.30, 0.38, 0.52], [2.08, 0.03, 0.12, 0.55]];
  const skullTop = (x, y) => { const s = tab(SK, x), q = cl(abs(y) / s[2], 0, 0.98); return s[1] + s[3] * pow(1 - pow(q, 2.3), 1 / 2.3); };
  const EYE = g => [0.72, 0.80 * g, 0.42], ER = 0.19;

  /* ================= the meshes ================= */
  const NP = SPP.length - 1;
  function buildBody(G) { CUR.G = G;
    const along = () => held(G.u * NP), free = 0;
    G.on(along, () => {
      const L = SPL[SPL.length - 1];
      G.limb(smooth(SPN.map(s => [s[0], 0, s[1]]), 3), SPT, M.SKIN, 34, { up: [0, 0, 1], d: (t, a) => bulge(t, a) });
    });
    /* on the hide: what is fixed to one place takes that place's hold */
    const stay = f => () => held(f), put = (f, a, fn, d) => { const q = hide(f, a, d || 0); G.on(stay(f), () => fn(q[0], q[1], q[2])); };
    /* knuckles down the spine between the sail's rays, warts over the shoulders */
    for (let i = 0; i < 15; i++) { const f = lerp(8, NP - 5, i / 14), r = 0.07 + 0.085 * sin(PI * (i + 1.5) / 16); put(f, 0, (p, n) => { G.ell(p, [r * 1.25, r * 0.85, r * 0.9], M.SKIN, 8, 5, 0.1); }); }
    for (let i = 0; i < 34; i++) { const a = (0.35 + 1.25 * hash(i * 3 + 2)) * (i % 2 ? 1 : -1), f = lerp(12, NP - 6, hash(i * 5 + 1)), r = 0.035 + 0.075 * pow(hash(i * 7), 2); put(f, a, p => G.ell(p, [r, r, r * 0.8], M.SKIN, 6, 4, 0.15)); }
    /* the small lights: two lines along each flank, closer toward the head */
    for (const g of SG) for (let i = 0; i < 17; i++) { const u = i / 16, f = lerp(4, NP - 4.5, pow(u, 0.85)), r = lerp(0.022, 0.05, sin(PI * u)); put(f, g * (1.52 + 0.10 * sin(i * 0.9)), p => G.ell(p, [r, r, r], M.LAMP + 0.1, 6, 4, 0), 0.0); if (i % 2 === 0 && i > 3) put(f + 0.5, g * 1.98, p => G.ell(p, [r * 0.7, r * 0.7, r * 0.7], M.LAMP + 0.1, 5, 4, 0)); }
    /* barnacles: a colony on the left shoulder, a lesser one by the right hip, a few on the tail */
    for (const [f, a, n, sd, r, w] of [[NP - 10.5, 0.72, 15, 5, 0.115, 1.6], [NP - 16.5, -0.95, 9, 9, 0.10, 1.3], [9, 0.5, 6, 14, 0.07, 1.2], [NP - 8.5, -0.5, 5, 18, 0.08, 1]]) for (let i = 0; i < n; i++) { const an = i * 2.4, d = sqrt((i + 0.4) / n) * w, ff = f + cos(an) * d, aa = a + sin(an) * d * 0.24; put(ff, aa, (p, nn) => K.barnacles(G, 1, sd * 7 + i, r * (1.15 - 0.45 * d / w), () => [p, nn])); }
    /* folds round the neck, heavy skin over the shoulders */
    for (let k = 0; k < 3; k++) { const f = NP - 6.4 + k * 1.05; G.on(() => held(f + 0.35 * cos(lerp(-1.9, 1.9, G.u))), () => { const P = []; for (let i = 0; i <= 14; i++) { const a = lerp(-1.9, 1.9, i / 14); P.push(hide(f + 0.35 * cos(a), a, 0.012)[0]); } G.wire(P, u => 0.055 * sin(PI * (0.06 + 0.88 * u)), M.SKIN + 0.3, 5); }); }
  }
  /* the sail along the back: tall behind the crown, broken, dying away down the tail */
  const SAIL = (() => { const n = 17, f0 = 5, f1 = NP - 5.2, h = k => { const u = k / n; return (0.16 + 0.78 * pow(sin(PI * cl(0.10 + 0.86 * u)), 1.2)) * (hash(k * 5 + 2) < 0.22 ? 0.55 : 1) * (0.9 + 0.2 * hash(k)); }; return { n, f: v => lerp(f0, f1, v), h, at: (u, v) => { const x = v * n, k = min(n - 1, floor(x)), e = x - k, H = lerp(h(k), h(k + 1), e) * (1 - 0.30 * pow(sin(PI * e), 0.8) * ss(0.3, 1, u)), f = lerp(f0, f1, v), q = hide(f, 0, 0), T = SFR[min(NP - 1, floor(f))][0]; return add(add(q[0], mul(q[2], H * u - 0.05)), mul(T, -0.55 * H * u * u)).map((c, i) => (i === 1 ? c + 0.05 * sin(x * PI) * u : c)); } }; })();
  function buildSail(G) { CUR.G = G; for (let k = 0; k <= SAIL.n; k++) { const v = k / SAIL.n, f = SAIL.f(v); G.on(() => held(f), () => { const P = []; for (let i = 0; i <= 5; i++) P.push(SAIL.at(i / 5 * 1.0, v)); P[5] = add(P[5], mul(sub(P[5], P[4]), 0.3)); G.wire(P, u => 0.034 * pow(1 - u, 0.8) + 0.004, M.RAY, 4); }); } }
  function buildHead(G) { CUR.G = G;
    G.on(HED, () => {
      /* the skull: a broad flat wedge, a heavy brow, hollow temples, a ridge of knobs to the snout */
      G.loft(SK, 24, 30, M.SKIN + 0.1, { a: u => u * 2.6 + 9, d: (x, a) => { const c = cos(a), s = abs(sin(a)); return 1 + 0.07 * Math.exp(-pow((x - 0.62) / 0.26, 2)) * max(0, c) * s * 1.6 - 0.06 * Math.exp(-pow((x - 0.05) / 0.22, 2)) * s * max(0, c) + 0.035 * sin(x * 13) * max(0, c) * (1 - s); } });
      /* the roof of the mouth, ribbed */
      G.loft([[-0.1, -0.24, 0.80, 0.03, 0.06, 2.4], [0.5, -0.20, 0.96, 0.03, 0.07, 2.4], [1.05, -0.06, 0.78, 0.03, 0.06, 2.4], [1.42, 0.08, 0.44, 0.02, 0.05, 2.3], [1.58, 0.15, 0.14, 0.02, 0.03, 2]], 10, 14, M.MOUTH);
      for (const g of SG) {
        /* the brow: a horned ridge from the snout over the eye to the temple; the sockets' lower rim */
        G.limb(smooth([[1.26, 0.36 * g, 0.36], [1.00, 0.60 * g, 0.47], [0.66, 0.72 * g, 0.62], [0.28, 0.82 * g, 0.62], [-0.14, 0.92 * g, 0.44], [-0.46, 0.94 * g, 0.22]], 4), [[0, 0.03, 0.03], [0.3, 0.13, 0.09], [0.5, 0.19, 0.12], [0.75, 0.16, 0.12], [1, 0.03, 0.03]], M.SKIN + 0.1, 9, { a0: 3, d: (t, a) => 1 + 0.10 * sin(t * 40) * max(0, cos(a)) });
        G.wire(smooth([[1.02, 0.80 * g, 0.24], [0.86, 0.98 * g, 0.28], [0.62, 1.03 * g, 0.32], [0.42, 0.95 * g, 0.40]], 3), u => 0.07 * sin(PI * (0.1 + 0.8 * u)), M.SKIN + 0.1, 6);
        for (let i = 0; i < 4; i++) G.horn([[0.60 - 0.26 * i, (0.76 + 0.05 * i) * g, 0.66 - 0.05 * i], [0.52 - 0.27 * i, (0.82 + 0.05 * i) * g, 0.80 - 0.05 * i], [0.40 - 0.28 * i, (0.88 + 0.06 * i) * g, 0.90 - 0.08 * i], [0.22 - 0.28 * i, (0.94 + 0.07 * i) * g, 0.94 - 0.10 * i]], 0.075 - 0.010 * i, M.TOOTH, 6, 6, { tin: 0.25 });
        G.ell(EYE(g), [ER, ER, ER], M.EYE, 18, 12);
        /* nostrils, the upper lip, its teeth: down and a little out, uneven */
        G.ell([1.34, 0.26 * g, 0.38], [0.12, 0.09, 0.07], M.SKIN + 0.1, 8, 5, 0.1); G.ell([1.42, 0.27 * g, 0.40], [0.045, 0.045, 0.035], M.MOUTH, 6, 4);
        const LP = []; for (let i = 0; i <= 14; i++) { const x = lerp(-0.05, 1.61, pow(i / 14, 0.85)), s = tab(SK, x); LP.push([x, s[2] * 0.965 * g, s[1] - s[4] * 0.55]); } G.wire(LP, u => 0.062 * (1 - 0.35 * u), M.SKIN + 0.1, 6);
        for (let i = 0; i < 11; i++) { const x = lerp(0.12, 1.57, pow((i + 0.5) / 11, 0.8)), s = tab(SK, x), l = (0.17 + 0.16 * hash(i * 3 + g)) * (i % 3 === 1 ? 1.45 : 1); K.tooth(G, [x, s[2] * 0.93 * g, s[1] - s[4] * 0.62], nrm([0.10 + 0.25 * i / 11, 0.16 * g, -1]), l, 0.034, [0.2, g, 0]); }
        /* gill clefts on the nape, their light */
        for (let i = 0; i < 3; i++) { const x = -0.50 + 0.21 * i, w = tab(SK, x)[2]; const P = [[x, 0.60 * w * g, 0.10 + tab(SK, x)[3] * 0.72], [x + 0.10, 0.94 * w * g, 0.16], [x + 0.06, 1.0 * w * g, -0.10], [x - 0.02, 0.88 * w * g, -0.30]]; const S = smooth(P, 3); G.wire(S, u => 0.030 * sin(PI * (0.04 + 0.92 * u)), M.SLIT, 5); for (const e of SG) G.wire(S.map(q => add(q, [0.045 * e, 0.0, 0.006])), u => 0.036 * sin(PI * (0.06 + 0.88 * u)), M.SKIN + 0.1, 5); }
        /* small lights on the brow and along the lip */
        for (let i = 0; i < 6; i++) { const x = 0.0 + 0.25 * i, s = tab(SK, x); G.ell([x, s[2] * 1.0 * g, s[1] - s[4] * 0.22], [0.024, 0.024, 0.024], M.LAMP + 0.1, 5, 4); } }
      /* the ridge down the snout, warts, barnacles on the crown of the head */
      for (let i = 0; i < 9; i++) { const x = 1.32 - i * 0.21, r = 0.045 + 0.03 * sin(i * 1.1 + 1) + 0.012 * i * 0.5; G.ell([x, 0.03 * sin(i * 2), skullTop(x, 0) + 0.005], [r * 1.4, r, r * 0.85], M.SKIN + 0.1, 7, 5, 0.1); }
      for (let i = 0; i < 26; i++) { const x = -0.45 + 1.8 * hash(i * 3.3), y = (hash(i * 5.7) - 0.5) * 1.5 * tab(SK, x)[2], r = 0.02 + 0.04 * hash(i * 9); G.ell([x, y, skullTop(x, y)], [r, r, r * 0.7], M.SKIN + 0.1, 6, 4, 0.12); }
      K.barnacles(G, 9, 27, 0.085, (i, a, b) => { const x = -0.12 + 0.34 * (a - 0.5) + 0.05 * i * 0.3, y = -0.55 + 0.42 * (b - 0.5); return [[x, y, skullTop(x, y)], nrm([0, -0.35, 1])]; });
    });
    /* the lids: shells over the balls that roll shut */
    for (let k = 0; k < 2; k++) { const g = SG[k], e = EYE(g); G.on(LD + k, () => G.sheet((u, v) => { const a = lerp(-0.35, PI + 0.35, u), b = lerp(0.02, 0.56, v) * PI, r = ER * 1.09; return [e[0] - r * cos(b) * 1.0, e[1] + r * sin(b) * cos(a) * 1.0, e[2] + r * sin(b) * sin(a)]; }, 10, 6, M.SKIN + 0.1, { out: [-0.2, 0, 1], e: () => 0.08, a: u => 4 + u })); }
    /* the jaw: a great scoop that juts past the snout, its floor of flesh, a tongue, needles standing up and out all round it */
    G.on(JW, () => { const jr = x => tab(JR, x), x0 = -0.16, x1 = 2.09, X = u => lerp(x0, x1, 1 - pow(1 - u, 1.5));
      G.sheet((u, v) => { const x = X(u), s = jr(x), a = (v * 2 - 1) * PI / 2, gr = 1 + 0.03 * cos(v * 40) * pow(cos(a), 0.6); return [x, AF_B2.se(sin(a), 2.5) * s[1], s[3] - pow(max(0, cos(a)), 0.80) * s[2] * gr]; }, G.n(20), G.n(26), M.SKIN + 0.2, { out: [0, 0, -1], a: u => u * 2.4 + 20, e: (u, v) => 0.52 + 0.48 * sin(v * PI) });
      G.sheet((u, v) => { const x = lerp(-0.1, 2.0, 1 - pow(1 - u, 1.4)), s = jr(x), a = (v * 2 - 1) * PI / 2; return [x, sin(a) * s[1] * 0.93, s[3] + 0.01 - pow(max(0, cos(a)), 0.7) * s[2] * 0.62]; }, G.n(14), G.n(14), M.MOUTH, { out: [0, 0, 1] });
      { const P = []; for (let i = -16; i <= 16; i++) { const u = 1 - abs(i) / 16, x = X(u), s = jr(x); P.push([x, s[1] * (i < 0 ? -1 : 1) * 0.985, s[3] + 0.015]); } G.wire(P, u => 0.075 * (0.65 + 0.35 * abs(u * 2 - 1)), M.SKIN + 0.2, 7); }
      G.limb(smooth([[0.1, 0, -0.30], [0.6, 0, -0.22], [1.1, 0, -0.10], [1.45, 0.05, 0.08]], 4), [[0, 0.40, 0.12], [0.5, 0.42, 0.14], [0.85, 0.26, 0.10], [1, 0.04, 0.03]], M.MOUTH, 12, { a0: 1 });
      for (const g of SG) for (let row = 0; row < 2; row++) for (let i = 0; i < (row ? 7 : 11); i++) { const u = (i + 0.6 + row * 0.35) / (row ? 7.6 : 11.3), x = lerp(0.22, 2.05, pow(u, 0.72)), s = jr(x), l = row ? 0.18 + 0.10 * hash(i * 5 + g) : (0.27 + 0.24 * hash(i * 7 + g * 2)) * (i % 3 === 0 ? 1.65 : 1) * (0.75 + 0.45 * u); K.tooth(G, [x - 0.05 * row, s[1] * (row ? 0.86 : 0.965) * g, s[3] + 0.03], nrm([0.10 + 0.30 * u, (row ? 0.05 : 0.26) * g * (1 - 0.5 * u), 1]), l, row ? 0.026 : 0.042, [0.7 * u + 0.1, g * (1 - u), 0]); }
      K.barnacles(G, 11, 33, 0.075, (i, a, b) => { const x = 0.55 + 0.75 * a, g = 1, s = jr(x), q = lerp(0.18, 0.62, b) * PI / 2; return [[x, s[1] * cos(q) * 1.02 * g, s[3] - sin(q) * s[2] * 0.9], nrm([0.1, cos(q) * g, -sin(q)])]; });
      for (const g of SG) for (let i = 0; i < 7; i++) { const x = 0.2 + 0.26 * i, s = jr(x); G.ell([x, s[1] * 0.99 * g, s[3] - 0.17], [0.025, 0.025, 0.025], M.LAMP + 0.1, 5, 4); }
    });
    /* the throat: a pale grooved bag under the jaw, three long slits of light in it */
    G.on(TH, () => { G.ell([0.12, 0, 0.02], [0.64, 0.84, 0.70], M.SKIN + 0.2, 26, 16, 0.92);
      for (const s of [-1, 0, 1]) { const f = (z, d) => { const q = sqrt(max(0, 1 - z * z)), a = s * 0.52 * (1 + 0.25 * z); return [0.12 + (0.64 * q + d) * cos(a), (0.84 * q + d) * sin(a), 0.02 + 0.70 * z]; }, P = [], A = [], Bq = []; for (let i = 0; i <= 10; i++) { const z = lerp(-0.80, 0.66, i / 10), w = 0.085 * sin(PI * (0.05 + 0.9 * i / 10)); P.push(f(z, 0.010)); const q = f(z, 0.02), t = [-sin(s * 0.52), cos(s * 0.52), 0]; A.push(add(q, mul(t, w))); Bq.push(add(q, mul(t, -w))); }
        G.wire(P, u => 0.085 * sin(PI * (0.04 + 0.92 * u)), M.SLIT, 7, { flat: 0.5, up: [1, 0, 0.1] }); for (const Q of [A, Bq]) G.wire(Q, u => 0.040 * sin(PI * (0.10 + 0.80 * u)), M.SKIN + 0.2, 6); } });
  }
  /* the limbs in the bind pose: shoulder, elbow, wrist; hip, knee, ankle (the lengths are the rules' rig's) */
  const SHO = g => [0.82, 1.18 * g, 1.42], ELB = g => [0.98, 2.07 * g, 1.71], WRI = g => [1.40, 2.45 * g, 1.06], HIP = g => [-0.66, 1.1 * g, 0.74], KNE = g => [-0.90, 1.62 * g, 1.21], ANK = g => [-1.30, 1.90 * g, 0.70];
  function buildLimbs(G) { CUR.G = G;
    for (let k = 0; k < 2; k++) { const g = SG[k];
      { const P = smooth([[0.42, 0.78 * g, 1.62], SHO(g), ELB(g), WRI(g), add(WRI(g), mul(nrm(sub(WRI(g), ELB(g))), 0.25))], 5), on = AF_B2.chain([[0.42, 0.78 * g, 1.62], SHO(g), ELB(g), WRI(g), add(WRI(g), mul(nrm(sub(WRI(g), ELB(g))), 0.25))], [B2, UA + k, FA + k, WR + k], 0.35);
        G.on(on, () => G.limb(P, [[0, 0.62, 0.66], [0.22, 0.58, 0.60], [0.40, 0.47, 0.48], [0.56, 0.38, 0.40], [0.72, 0.40, 0.36], [0.88, 0.31, 0.27], [1, 0.26, 0.16]], M.SKIN + 0.3, 16, { up: [0, 0, 1], a0: 2, d: (t, a) => 1 + 0.05 * sin(a * 2 + t * 9) + 0.04 * sin(a * 3 - t * 14) }));
        for (let i = 0; i < 6; i++) { const u = 0.10 + 0.15 * i, q = mix(ELB(g), WRI(g), u), n = nrm([-0.75, 0.25 * g, 0.62]), r = 0.42 - 0.13 * u; G.on(FA + k, () => G.ell(add(q, mul(n, r)), [0.032, 0.032, 0.032], M.LAMP + 0.1, 5, 4)); }
        /* barnacles and warts on the forearm, a frill of short fins at the elbow */
        G.on(FA + k, () => { const m = mix(ELB(g), WRI(g), 0.45); K.barnacles(G, 7, 61 + k * 9, 0.07, (i, a, b) => { const an = lerp(-0.9, 0.9, a), q = mix(ELB(g), WRI(g), 0.15 + 0.6 * b), n = nrm([0.1 + sin(an) * 0.5, 0.45 * g, 0.75]); return [add(q, mul(n, 0.34)), n]; });
          for (let i = 0; i < 4; i++) { const q = add(mix(ELB(g), WRI(g), -0.05 + 0.22 * i), [-0.30, 0.02 * g, 0.02]); G.horn([q, add(q, [-0.20, 0.05 * g, 0.06]), add(q, [-0.38, 0.12 * g, 0.04]), add(q, [-0.50 + 0.07 * i, 0.20 * g, -0.03])], 0.05, M.RAY, 5, 5, { tin: 0.3 }); } }); }
      { const J = [[-0.38, 0.74 * g, 0.98], HIP(g), KNE(g), ANK(g), add(ANK(g), mul(nrm(sub(ANK(g), KNE(g))), 0.2))]; G.on(AF_B2.chain(J, [B0, TG + k, SH + k, AK + k], 0.35), () => G.limb(smooth(J, 5), [[0, 0.52, 0.58], [0.25, 0.50, 0.52], [0.5, 0.40, 0.42], [0.75, 0.32, 0.30], [1, 0.22, 0.15]], M.SKIN + 0.3, 13, { up: [0, 0, 1], a0: 5, d: (t, a) => 1 + 0.05 * sin(a * 2 + t * 8) })); }
      /* the hands and feet: bones of a paddle, a thick skin over the palm; the web is another item */
      for (const [f, A, B, n, r] of [[HANDS[k], PA + k, PB + k, 5, 0.075], [FEET[k], QA + k, QB + k, 4, 0.062]]) G.on(p => [A, B, ss(0.30, 0.62, G.u)], () => {
        G.sheet((u, v) => { const w = f.at(u * (0.33 + 0.27 * pow(abs(cos(PI * v * f.n)), 0.8)), v), s = v * 2 - 1; return [w[0] - 0.10, w[1] * 1.02, w[2] + (0.17 - 0.13 * u) * pow(max(0, 1 - s * s), 0.6) * (1 - 0.25 * u) + 0.012 * cos(v * TAU * f.n) * u]; }, 8, f.n * 4, M.SKIN + 0.3, { out: [0, 0, 1], a: u => u + 8, e: (u, v) => abs(v * 2 - 1) * 0.45 });
        for (let i = 0; i <= f.n; i++) { const P = []; for (let j = 0; j <= 8; j++) { const u = lerp(0.12, 1.0, j / 8), w = f.at(u, i / f.n); P.push([w[0], w[1], w[2] + 0.035 * (1 - u) + 0.05 * sin(PI * u)]); } G.wire(P, u => r * (1.05 - 0.62 * u) * (1 + 0.16 * pow(abs(sin(u * 9.4)), 6)), M.SKIN + 0.3, 6);
          const e = P[8], d = nrm(sub(P[8], P[7])); G.horn([add(e, mul(d, -0.06)), add(e, mul(d, 0.08)), add(e, add(mul(d, 0.17), [0, 0, -0.02])), add(e, add(mul(d, 0.24), [0, 0, -0.09]))], r * 0.62, M.TOOTH, 5, 5); } });
    } }
  /* the lure: a stalk that rises off the brow, bends over and hangs a clear bell with a light in it; a collar of small spines */
  const LSEG = 0.36; function buildLure(G) { CUR.G = G;
    G.on(p => { const f = cl(-p[0] / LSEG, 0, NL - 1.001), i = floor(f); return [LU + i, LU + i + 1, f - i]; }, () => { const P = []; for (let i = 0; i <= 21; i++) P.push([-i * LSEG * NL / 21, 0, 0]); G.limb(P, [[0, 0.12, 0.12], [0.12, 0.085, 0.085], [0.5, 0.055, 0.055], [0.9, 0.040, 0.040], [1, 0.030, 0.030]], M.SKIN + 0.3, 8, { a0: 1, d: t => 1 + 0.14 * pow(abs(sin(t * 34)), 3) });
      for (let i = 0; i < 6; i++) G.ell([-0.35 - 0.33 * i, 0, 0.05 - 0.006 * i], [0.026, 0.026, 0.026], M.LAMP + 0.1, 5, 4); });
    G.on(BU, () => { K.turned(G, [0, 0, 0.26], [0, 0, -1], [[0, 0.015], [0.03, 0.06], [0.10, 0.15], [0.20, 0.205], [0.32, 0.215], [0.42, 0.19], [0.49, 0.13], [0.53, 0.06], [0.545, 0.005]], M.LAMP, G.n(18)); G.wire([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => [0.10 * cos(i / 12 * TAU), 0.10 * sin(i / 12 * TAU), 0.21]), () => 0.030, M.SKIN + 0.3, 5);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = cos(a), s = sin(a); G.horn([[0.09 * c, 0.09 * s, 0.22], [0.20 * c, 0.20 * s, 0.20], [0.28 * c, 0.28 * s, 0.08], [0.27 * c, 0.27 * s, -0.10]], 0.022, M.TOOTH, 5, 4); } }); }
  const crownOn = (G, i) => { const f = CROWN[i], A = CF + i * NF; return () => { const h = G.u; for (let j = NF - 1; j > 0; j--) if (h > FJ[j] - 0.17 || j === 1) return [A + j - 1, A + j, ss(FJ[j] - 0.17, FJ[j] + 0.17, h)]; }; };
  const two = (G, A, B, m) => () => [A, B, ss(m - 0.2, m + 0.2, G.u)];
  const finsOf = (G, fn) => { CUR.G = G; CROWN.forEach((f, i) => G.on(crownOn(G, i), () => fn(f, i ? 0.026 : 0.032))); CHEEK.forEach((f, i) => G.on(two(G, CK + i * 2, CK + i * 2 + 1, 0.45), () => fn(f, 0.020))); FLUKE.forEach((f, i) => G.on(two(G, FK + i * 2, FK + i * 2 + 1, 0.45), () => fn(f, 0.026))); };
  function buildRays(G) { finsOf(G, (f, r) => K.rays(G, f, r)); buildSail(G); }
  function buildWebs(G) { finsOf(G, f => K.web(G, f, { nu: 9 }));
    for (let k = 0; k < 2; k++) { G.on(two(G, PA + k, PB + k, 0.46), () => K.web(G, HANDS[k], { nu: 7 })); G.on(two(G, QA + k, QB + k, 0.46), () => K.web(G, FEET[k], { nu: 6 })); }
    G.on(() => held(SAIL.f(G.v)), () => G.sheet((u, v) => SAIL.at(max(0.02, u), v), G.n(5), SAIL.n * 3, M.WEB, { e: (u, v) => v * SAIL.n + 300, a: u => u, x: (u, v) => 0, out: [0, 1, 0] })); }
  function buildRopes(G) { CUR.G = G; for (const r of RP) { if (r.thin) G.on(p => { const f = cl(-p[0] / r.seg, 0, r.n - 1.001), i = floor(f); return [r.b + i, r.b + i + 1, f - i]; }, () => { const P = []; for (let i = 0; i <= 9; i++) P.push([-i * r.n * r.seg / 9, 0, 0]); G.wire(P, u => r.w * pow(1 - u, 0.8) * 0.6 + 0.004, M.RAY, 4); G.ell([-r.n * r.seg, 0, 0], [0.034, 0.034, 0.034], M.LAMP + 0.1, 6, 4); }); else K.strand(G, r.b, r.n, r.seg, r.w * 1.6, r.sd); } }

  function rest(F) { const R = F.rest, set = (i, p) => { R[i * 3] = p[0]; R[i * 3 + 1] = p[1] || 0; R[i * 3 + 2] = p[2] || 0; };
    set(B0, [-0.55, 0, 1.42]); set(B1, [-0.02, 0, 1.92]); set(B2, [0.30, 0, 2.6]); set(NK, [0.55, 0, 3.38]); set(NH, [0.78, 0, 3.78]); for (let i = 0; i < NT; i++) set(TL + i, [TX(i), 0, TZ[i]]);
    set(HED, [0, 0, 0]); set(JW, [0, 0, 0]); set(TH, [0, 0, 0]); for (let k = 0; k < 2; k++) { const g = SG[k]; set(LD + k, EYE(g)); set(UA + k, SHO(g)); set(FA + k, ELB(g)); set(PA + k, [0, 0, 0]); set(PB + k, [0.95, 0, 0.05]); set(WR + k, WRI(g)); set(AK + k, ANK(g)); set(TG + k, HIP(g)); set(SH + k, KNE(g)); set(QA + k, [0, 0, 0]); set(QB + k, [0.72, 0, 0.04]); }
    for (let i = 0; i < NL; i++) set(LU + i, [-i * LSEG, 0, 0]); set(BU, [0, 0, 0]); CROWN.forEach((f, i) => { for (let j = 0; j < NF; j++) set(CF + i * NF + j, [-0.10 * FJ[j] * f.o.L, 0, FJ[j] * f.o.L]); }); CHEEK.forEach((f, i) => { set(CK + i * 2, [0, 0, 0]); const q = f.at(0.45, 0.5); set(CK + i * 2 + 1, q); }); FLUKE.forEach((f, i) => { set(FK + i * 2, [0, 0, 0]); set(FK + i * 2 + 1, f.at(0.45, 0.5)); });
    for (const r of RP) for (let i = 0; i < r.n; i++) set(r.b + i, [-i * r.seg, 0, 0]); }

  /* ================= the pose ================= */
  const o3 = [0, 0, 0], q3 = [0, 0, 0], d3 = [0, 0, 0];
  function solve(S, s, dt, F, sp, snap) {
    const P = S.P, t = S.t, A = F.A, R = OLD.rig(P, t), rm = AF_B2.reduce() ? 0.4 : 1, dead = cl(P.dead || 0), live = 1 - dead, a = S.a, ca = cos(a), sa = sin(a), inf = cl(P.inflate || 0), I = s.ix || (s.ix = {}); for (const it of R.inst) I[it.name] = it;
    /* a frame of the rules' rig, turned to where he faces, on bone b (mirrored parts are righted by their caller) */
    const lay = (b, M3, o, sc) => { const i = b * 12; for (let k = 0; k < 3; k++) { const v = k ? (k === 1 ? M3.y : M3.z) : M3.x; A[i + k * 3] = v[0] * ca - v[1] * sa; A[i + k * 3 + 1] = v[0] * sa + v[1] * ca; A[i + k * 3 + 2] = v[2]; } A[i + 9] = (o[0] * ca - o[1] * sa) * VIS; A[i + 10] = (o[0] * sa + o[1] * ca) * VIS; A[i + 11] = o[2] * VIS; F.sc[b] = sc * VIS; };
    const Bd = I.body, Hd = I.head, br = sin(t * 1.35) * live * rm, tr = angd(a, s.a == null ? a : s.a) / max(dt, 0.016); s.a = a; const lag = sp('lag', cl(tr * 0.35, -0.8, 0.8), 4, 0.7), gph = (P.gait || 0) * TAU, gk = P.gaitK || 0;
    /* ---- the trunk: the rig's body frame at each joint, the spine giving a little to the breath, the crawl and the turn ---- */
    lay(B0, Bd.R, Bd.o, Bd.s); for (const b of [B1, B2, NK]) { F.cp(b, B0); F.sc[b] = F.sc[B0]; } const rs = F.rest, at = (b, x, y, z) => { F.mv(b, (rs[b * 3] + x) * VIS * Bd.s, (rs[b * 3 + 1] + y) * VIS * Bd.s, (rs[b * 3 + 2] + z) * VIS * Bd.s); };
    at(B0, 0, 0, 0); at(B1, 0, 0.05 * sin(gph) * gk, 0.02 * br); at(B2, 0.02 * br, -0.05 * sin(gph) * gk, 0.045 * br); F.rz(B1, -0.05 * lag + 0.06 * sin(gph) * gk); F.rx(B1, 0.05 * sin(gph) * gk); F.rz(B2, -0.10 * lag); F.ry(B2, 0.03 * br); F.sc[B1] *= 1 + 0.020 * br + 0.03 * inf; F.sc[B2] *= 1 + 0.030 * br + 0.045 * inf;
    lay(HED, Hd.R, Hd.o, HS); { const i = NH * 12, h = HED * 12; for (let k = 0; k < 12; k++) A[i + k] = A[h + k]; F.sc[NH] = VIS; }
    /* the neck lies between the breast and the head: its place on the line that joins them, its turn half of each */
    { const n = NK * 12, b = B2 * 12, h = HED * 12; F.p(B2, rs[NK * 3], 0, rs[NK * 3 + 2], o3); F.p(NH, rs[NK * 3], 0, rs[NK * 3 + 2], q3); F.aim(NK, A[b] + A[h], A[b + 1] + A[h + 1], A[b + 2] + A[h + 2], A[b + 6] + A[h + 6], A[b + 7] + A[h + 7], A[b + 8] + A[h + 8]); F.at(NK, (o3[0] + q3[0]) / 2, (o3[1] + q3[1]) / 2, (o3[2] + q3[2]) / 2); F.sc[NK] = VIS * (1 + 0.03 * inf); }
    /* ---- the head: jaw, throat, lids ---- */
    lay(JW, I.jaw.R, I.jaw.o, HS); lay(TH, I.throat.R, I.throat.o, I.throat.s); F.ry(TH, -0.25 * 0.6);
    const bl = max(blink(t, 0.9), dead * 0.62, P.recoil > 0.5 ? 0.6 : 0), nar = 0.10 + 0.24 * cl((P.lunge || 0) + (P.lift || 0) * 0.7); for (let k = 0; k < 2; k++) { F.on(LD + k, HED); F.ry(LD + k, lerp(-1.15, 0.55, max(bl, nar * (1 - bl)))); F.rx(LD + k, -0.30 * SG[k]); }
    /* ---- the crown and the cheeks: the rig's roots and leans, each fin's upper bones a moment behind ---- */
    const fl = P.finFlare || 0; ['finC', 'finL', 'finR'].forEach((n, i) => { const it = I[n], g = i === 2 ? -1 : 1, b = CF + i * NF; if (i === 2) { const m = it.R; lay(b, { x: m.x, y: [-m.y[0], -m.y[1], -m.y[2]], z: m.z }, it.o, it.s); } else lay(b, it.R, it.o, it.s); F.ry(b, 0.10 - 0.14 * fl + (i ? 0 : 0.05)); if (i) { F.mv(b, -0.34 * VIS * HS, 0.14 * g * VIS * HS, -0.04); F.rx(b, -0.66 * g); F.rz(b, 0.50 * g); F.ry(b, -0.20); }
      const l1 = sp('c1' + i, lag, 5, 0.4), l2 = sp('c2' + i, l1, 4, 0.35), w = t * 1.5 + i * 2.1; for (let j = 1; j < NF; j++) { F.on(b + j, b + j - 1); F.rx(b + j, (j > 1 ? l2 : l1) * 0.35 + (0.05 + 0.03 * j) * sin(w - j * 1.1) * rm * live); F.ry(b + j, (-0.12 + 0.20 * fl) + (0.06 + 0.02 * j) * sin(w * 0.83 - j * 0.9) * rm * live - 0.22 * dead); } });
    CHEEK.forEach((f, i) => { const b = CK + i * 2, g = f.o.g, j = f.o.j; F.on(b, HED); F.mv(b, (-0.36 + 0.10 * j) * HS * VIS, 0.92 * g * HS * VIS, (0.02 - 0.24 * j) * HS * VIS); F.rz(b, g * (0.05 + 0.30 * fl + 0.05 * sin(t * 1.9 + i)) - lag * 0.2); F.rx(b, g * (0.12 + 0.12 * j - 0.16 * fl + 0.05 * sin(t * 1.6 + i * 1.7) * rm)); F.on(b + 1, b); F.rz(b + 1, -g * (0.10 - 0.18 * fl) + 0.14 * sin(t * 2.3 + i * 1.3) * rm * live - lag * 0.4); F.rx(b + 1, 0.10 * sin(t * 1.9 + i) * rm); });
    /* ---- the limbs: the rig's wrists and ankles, reached with these bones; the webs give as they are lifted and set down ---- */
    for (let k = 0; k < 2; k++) { const g = SG[k], n = g > 0 ? 'L' : 'R', far = I['farm' + n], W = [far.o[0] + far.R.x[0] * 0.86, far.o[1] + far.R.x[1] * 0.86, far.o[2] + far.R.x[2] * 0.86], sh = I['shin' + n], Q = [sh.o[0] + sh.R.x[0] * 0.7, sh.o[1] + sh.R.x[1] * 0.7, sh.o[2] + sh.R.x[2] * 0.7];
      const limb = (u, l, e, it, T, on) => { F.on(u, on); const S0 = it.o; F.at(u, (S0[0] * ca - S0[1] * sa) * VIS, (S0[0] * sa + S0[1] * ca) * VIS, S0[2] * VIS); F.sc[u] = VIS; F.reach(u, l, e, (T[0] * ca - T[1] * sa) * VIS, (T[0] * sa + T[1] * ca) * VIS, max(0.10, T[2]) * VIS); };
      limb(UA + k, FA + k, WR + k, I['uarm' + n], W, B2); limb(TG + k, SH + k, AK + k, I['thigh' + n], Q, B0);
      const pf = I['padF' + n].R, pb = I['padB' + n].R, up = cl((W[2] - 0.2) / 0.9) * live, wx = (WR + k) * 12, qx = (AK + k) * 12, keep = [A[wx + 9], A[wx + 10], A[wx + 11], A[qx + 9], A[qx + 10], A[qx + 11]], fix = m => (g < 0 ? { x: m.x, y: [-m.y[0], -m.y[1], -m.y[2]], z: m.z } : m);
      lay(PA + k, fix(pf), [0, 0, 0], 1.0); F.at(PA + k, keep[0], keep[1], max(0.03, keep[2] - 0.10 * (1 - up) * VIS)); F.ry(PA + k, 0.42 * up); F.rx(PA + k, 0.14 * g * up); lay(QA + k, fix(pb), [0, 0, 0], 1.0); F.at(QA + k, keep[3], keep[4], max(0.03, keep[5] - 0.10 * VIS));
      const dr = sp('hd' + k, -0.42 * up * cl(1 - (P.slam || 0)) + 0.05 * sin(t * 1.1 + k * 2) * rm * live, 8, 0.45); F.on(PB + k, PA + k); F.ry(PB + k, -dr * 1.1); F.on(QB + k, QA + k); F.ry(QB + k, 0.04 * sin(t * 1.3 + k) * rm * live); }
    /* ---- the tail: from the hips back over the ground, always a little curled, swept by the turn; it presses the ground and thins ---- */
    { const cu = sp('cu', (s.side || (s.side = 1)) * (0.23 + 0.05 * sin(t * 0.31)), 2), sk = (P.sink || 0) * VIS, reach = 0.62 * VIS; let hd = a + PI; dirM(0, d3); F.p(B0, TX(0), 0, TZ[0], o3); let x = o3[0], y = o3[1], z = max(o3[2], 0.45 - sk); for (let i = 0; i < NT; i++) { const v = i / (NT - 1), yw = cu * (0.35 + 0.95 * v) + (0.10 + 0.11 * v) * sin(t * 1.05 - i * 0.78) * rm * (live * 0.9 + 0.1) - lag * (0.16 + 0.10 * v) + 0.10 * gk * sin(gph - i * 0.8); hd += yw; const nx = x + cos(hd) * reach, ny = y + sin(hd) * reach, nz = lerp(z, TZ[min(NT - 1, i + 1)] * VIS * 0.86 - sk + (i === NT - 1 ? 0.10 : 0) + 0.16 * v * v * (1 + sin(t * 0.9 - i * 0.6)) * live, 0.75); F.aim(TL + i, x - nx, y - ny, z - nz, 0, 0, 1); F.at(TL + i, x, y, z); F.sc[TL + i] = VIS; x = nx; y = ny; z = nz; }
      { const h = B0 * 12, b = TL * 12; F.aim(TL, A[b] + A[h] * 0.7, A[b + 1] + A[h + 1] * 0.7, A[b + 2] + A[h + 2] * 0.7, 0, 0, 1); }
      FLUKE.forEach((f, i) => { const b = FK + i * 2, g = f.o.g, l = TL + NT - 1; F.cp(b, l); F.at(b, x, y, max(z, 0.10 - sk)); F.mv(b, 0.55, 0, 0); F.sc[b] = VIS; F.ry(b, 0.10 + 0.10 * sin(t * 1.05 - NT * 0.78 - 0.5) * rm * live); F.rx(b, g * (0.16 + 0.05 * sin(t * 1.3 + i))); F.on(b + 1, b); F.ry(b + 1, 0.16 * sin(t * 1.05 - NT * 0.78 - 1.4) * rm * live - 0.06); }); }
    /* ---- the lure: the light hangs where the rules hang it, on a stalk that gives ---- */
    const Lu = I.lure, lp = u => { const p = bez([[0, 0, 0], [0.05, 0, 1.0], [0.85, 0, 1.45], [1.12, 0, 1.06]], u), m = Lu.R; return [0, 1, 2].map(k => Lu.o[k] + (m.x[k] * p[0] + m.y[k] * p[1] + m.z[k] * p[2]) * HS); }, wd = (p, e) => { e[0] = (p[0] * ca - p[1] * sa) * VIS; e[1] = (p[0] * sa + p[1] * ca) * VIS; e[2] = p[2] * VIS; return e; };
    { let L = s.lu; if (!L || snap) L = s.lu = new Float64Array((NL + 1) * 6); const X0 = S.x, Y0 = S.y / GY; for (let i = 0; i <= NL; i++) { wd(lp(i / NL), o3); const q = i * 6; o3[0] += X0; o3[1] += Y0; if (snap || !i || !isFinite(L[q])) { L[q] = o3[0]; L[q + 1] = o3[1]; L[q + 2] = o3[2]; L[q + 3] = L[q + 4] = L[q + 5] = 0; continue; } const kf = lerp(420, 110, i / NL), n = max(1, Math.ceil(dt / 0.016)), h = dt / n; for (let e = 0; e < n; e++) for (let c = 0; c < 3; c++) { L[q + 3 + c] += (kf * (o3[c] - L[q + c]) - 2 * sqrt(kf) * 0.42 * L[q + 3 + c]) * h; L[q + c] += L[q + 3 + c] * h; } }
      for (let i = 0; i < NL; i++) { const q = i * 6, e = q + 6, dx = L[q] - L[e], dy = L[q + 1] - L[e + 1], dz = L[q + 2] - L[e + 2]; F.aim(LU + i, dx, dy, dz, ca, sa, 0.2); F.at(LU + i, L[q] - X0, L[q + 1] - Y0, L[q + 2]); F.sc[LU + i] = max(0.6, hypot(dx, dy, dz) / LSEG); }
      const e = NL * 6; F.aim(BU, ca, sa, 0, L[e + 3] * -0.03, L[e + 4] * -0.03, 1); F.at(BU, L[e] - X0, L[e + 1] - Y0, L[e + 2] - 0.30 * VIS * HS); F.sc[BU] = VIS * HS * (1 + 0.10 * cl((P.lure || 0) - 0.8)); }
    F.p(BU, 0, 0, 0, o3); const lx = o3[0], ly = o3[1], lz = o3[2];
    /* ---- the ropes ---- */
    const sw = t * 1.3, H = HED * 12; for (const r of RP) { const n = r.n; if (r.on === 'jaw') F.p(JW, r.p[0], r.p[1], r.p[2], q3); else if (r.on === 'sho') F.p(B2, r.p[0], r.p[1], r.p[2], q3); else if (r.on === 'wri') F.p(FA + (r.g > 0 ? 0 : 1), WRI(r.g)[0] - 0.16, WRI(r.g)[1], WRI(r.g)[2] + 0.02, q3); else F.p(BU, r.p[0], r.p[1], r.p[2], q3);
      const g = r.g, lat = r.on === 'sho' ? 0.35 : 0.10; K.rope(S, s, dt, F, snap, 'r' + r.i, r.b, n, r.seg * (r.thin ? VIS * HS : VIS), q3, (i, v, D) => { const w = 0.26 * sin(sw + r.sd - v * 2.6) * rm; if (r.thin) { D[0] = cos(r.a + t * 0.2) * 0.35 + w * 0.5; D[1] = sin(r.a + t * 0.2) * 0.35; D[2] = -1; } else { D[0] = -sa * g * lat + w * 0.6 - ca * 0.12; D[1] = ca * g * lat + w * 0.35 - sa * 0.12; D[2] = -1; } }, { k0: r.thin ? 120 : 70, k1: r.thin ? 40 : 16, z: 0.4, lo: S.wz > -8 ? -4 : 0.05, s: r.thin ? VIS * HS : VIS, up: r.thin ? null : [ca, sa, 0.1] }); }
    const out = s.out || (s.out = { f: new Float32Array(8), lure: [0, 0, 0] }), f = out.f; f[0] = max(0, P.glow == null ? 0.55 : P.glow) * (0.72 + 0.55 * inf) * live; f[1] = Math.round(dead * 31) + min(0.985, S.hurt || 0) * 0.99; f[2] = max(0, P.lure == null ? 0.7 : P.lure) * live * (1 + 0.08 * sin(t * 9) * sin(t * 5.3)); f[3] = S.flash || 0; f[4] = S.wz == null ? -9 : S.wz; f[5] = lx; f[6] = ly; f[7] = lz; out.lure[0] = lx; out.lure[1] = ly; out.lure[2] = lz; return out; }

  const MOD = AF_B2.model('beluldroth', { shade: 0.7, nb: NB, rest, solve, parts: [{ name: 'body', build: buildBody }, { name: 'head', build: buildHead }, { name: 'limbs', build: buildLimbs }, { name: 'lure', build: buildLure }, { name: 'rays', build: buildRays }, { name: 'ropes', build: buildRopes, item: { noShadow: true, noInk: true } }, { name: 'webs', build: buildWebs, item: { blend: true, two: true, noShadow: true } }] });
  MOD.NB = NB;

  /* ================= in the game: 20t5's painter asks here first ================= */
  const def = BEL_ULDROTH.def, on = () => typeof HD !== 'undefined' && HD.on('belfry'), STS = new WeakMap(), SS = { X: 0, Y: 0, T: 47, x: 0, y: 0, a: 0, t: 0, st: null, P: null, wz: -9, hurt: 0, flash: 0, alpha: 1, live: {} };
  /* the beast at (m.x, m.y), its floor point at X, Y of the canvas; wz: the water's height over his ground (or null) */
  function paint(c, m, M, X, Y, T, wz) { const S = SS; let q = STS.get(m); if (!q) STS.set(m, q = {}); S.st = q; S.X = X; S.Y = Y; S.T = T; S.x = m.x; S.y = m.y; S.a = OLD.headOf(M.th == null ? PI / 2 : M.th); S.t = M.bt || 0; S.P = M.P; S.hurt = 1 - cl(m.hp / (m.maxhp || 1)); S.flash = m.flash > 0 ? 0.35 : 0; S.wz = wz == null ? -9 : wz; S.alpha = M.P.alpha == null ? 1 : M.P.alpha; S.wait = true;
    const L = S.live, u = MOD.info && MOD.info.lure, g = MOD.info ? MOD.info.f[2] : 0.5; L.ink = wz == null ? undefined : 0; L.shadow = wz == null ? 0.7 : 0; if (wz == null) delete L.ink; L.glow = u && g > 0.05 ? [0.35, 0.95, 0.88, 2.6, 0.30 * min(1.6, g), u[0], u[1]] : null; return MOD.draw(c, S); }
  const d0 = def.draw, p0 = def.drawProp;
  def.draw = function (c, FX, m, X, Y, T, t) { if (on() && FX.S && FX.S.started && FX.mem && FX.mem.P) { const M = FX.mem, Y2 = Y + (m.z || 0) * T * 4; c.globalAlpha = 1; if (paint(c, m, M, X, Y2, T, M.lvl > 0.05 ? M.lvl : M.P.sink > 0.05 ? min(M.lvl, 0) : null)) { shine(c, X, Y2, T, M); return; } } return d0.apply(this, arguments); };
  def.drawProp = function (c, FX, p, X, Y, T, t) { if (p.kind === 'corpse' && FX.m && on()) { const m = FX.m, M = FX.mem; if (paint(c, m, M, FX.sx(m.x), FX.sy(m.y), T, M.lvl > 0.05 ? M.lvl : null)) return; } return p0.apply(this, arguments); };
  /* light in the air round the lure and before the throat (the surfaces near them are lit by the model's own materials) */
  const GLOW = () => AF_B2.glow('rgba(210,255,248,.85)', 'rgba(120,235,222,.34)', 'rgba(60,190,180,.11)');
  function shine(c, X, Y, T, M) { const I = MOD.info; if (!I) return; const f = I.f, F = MOD.F, at = p => [X + p[0] * T, Y + (p[1] * GY - p[2] * AF_B2.ZK) * T], l = at(I.lure), G = GLOW(), g = f[2]; if (g > 0.02) { AF_B2.shine(c, G, l[0], l[1], T * (1.0 + 0.55 * g), 0.55 * min(1.3, g)); }
    const th = f[0]; if (th > 0.05) { F.p(TH, 0.62, 0, 0.1, o3); if (!(M.lvl > o3[2])) { const q = at(o3); AF_B2.shine(c, G, q[0], q[1], T * (1.3 + 0.8 * th), 0.20 * min(1.8, th)); } } }
  /* made behind the loading screen, a piece a step; let go with the stage */
  if (typeof HD !== 'undefined') HD.use('belfry', 'uldroth', { jobs(x) { if (!x.S || x.S.boss !== 'beluldroth') return []; const J = [() => { AF_ART.ready('belboss2'); }]; let g = null; const step = () => { if (MOD.parts) return; g = g || MOD.job || (MOD.job = MOD.making()); const t0 = performance.now(); while (performance.now() - t0 < 12) if (g.next().done) { MOD.job = null; break; } }; for (let i = 0; i < 40; i++) J.push(step); J.push(() => { MOD.build(); AF_ART.ready('belboss2', true); for (const p of MOD.parts) AF_ART.sendMesh(p.g); }); return J; }, leave() { MOD.free(); } });
  MOD.paintBoss = paint; return MOD;
})();
