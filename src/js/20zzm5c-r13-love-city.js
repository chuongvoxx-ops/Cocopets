/* ---------- (R13 Love city) R13_LOVE_CITY: the folded rainforest of Evermore, seen through every gap ----------
   Rift 13's camera rolls so the pet is always upright, on the floor, the trunk (a wall) and the fern shelf (the ceiling). Evermore is
   a world folded round its lagoon: the lower fig's forest stands on the floor, the upper fig's hangs from the ceiling, the trunk's
   climbs the wall, every surface's "up" pointing in toward the gap between the crowns. This draws that folded world again, deeper,
   through every gap: layers of giant strangler figs, crowns, aerial roots, root bridges and vines strung with fairy lights, receding
   into warm sunlit haze, with the lagoon's turquoise glow at the bottom of it all (20zzm5b's lagoon, laid first, now far below).
   THE FOLD: each layer is anchored to the WORLD (it turns with the camera's roll) at a depth z (a world tile there is z tiles on the
   screen, the view's centre the vanishing point). Every model in it is turned by the surface angle of the world below its foot (the
   stage's surfAt, held at the map's edge beyond it): on the floor's side the forest stands, over the canopy it hangs upside down, by
   the trunk it grows sideways. So whichever surface the pet stands on, the far side of the fold comes into view the right way up
   relative to it: from the root the second canopy hangs overhead; on the fern shelf (the camera rolled half round) it stands upright
   and the lagoon's forest hangs overhead in its turn. Where the field folds (the angle jumps) the two worlds' crowns almost meet
   over a band of glowing haze (a soft light picture, laid per layer), and root bridges cross it.
   THE MODELS (GPU meshes, LS-LOVE-SCENE-MAT's petals and FL-LOVE-CITY-MAT 1940..1959's bark, crowns and lights, 20k5uz; each built from a
   skeleton that the 2D fallback paints too): two giant figs (buttress fins, a trunk of braided stems, spreading limbs, crowns of
   leaf, aerial roots to the ground, a string of fairy lights, flowering vines), a crown alone (its roots and vines hanging below),
   a root bridge (three braided strands under moss, roots hanging, a string of lights slung beneath), a curtain of vines (a mossy
   branch, long vines with leaves and blossoms, lights).
   THE PICTURES: each model rendered ONCE per layer and zoom (at the layer's sharpness: buffer px per tile x z), hazed for its depth,
   its fairy lights' halos added; a frame only lays them (drawImage) into 20zzm5b's half-sharpness lagoon buffer, with the band of
   light per layer, a few twinkling lights on the nearest layer and drifting pollen motes and petals. lowFx: two layers (no farthest),
   coarser meshes, no twinkle; reduced motion: nothing drifts or twinkles. No WebGL (or __R13_GL = 0): the same skeletons painted 2D.
   window.__R13_SCENE = 0: nothing (20zzm5b's stage as before); window.__R13_CITY = 0: the lagoon backdrop alone (20zzm5b as v580).
   Pictures let go when the dungeon closes (20zzm5b's release). API (global R13_LOVE_CITY): on(), attach(X, o), layers(g, o),
   preload(P, kb), release(), fail(e), LAGOON (the lagoon's parallax under the layers), stats. */
var R13_LOVE_CITY = (() => {
  const SC = typeof R13_LOVE_SCENE !== 'undefined' && R13_LOVE_SCENE ? R13_LOVE_SCENE : null, K = SC && SC.kit;
  if (!K) return null;
  const { TAU, PI, cl, lerp, rnd, hash, mkc, glow, glowS, win, off, lowFx, calm, nowMs, playing, glBase, glPending, failed, vadd, vmul, sheet, roundHW, leafHW, stem, bez, blossom, model, glPic, GY, ZK, LT, N } = K;
  const ID = K.ids, LEAF = ID.LEAF, MOSS = ID.MOSS, VINE = ID.VINE, BLUSH = ID.BLUSH, WHITE = ID.WHITE, CALLUS = ID.CALLUS;
  // (FL-LOVE-CITY-MAT: 1940 wood (.0 fig bark, .1 aerial root, .2 a root bridge's mossy back), 1941 canopy (.0 a crown's leaves, .1 a fig leaf, .2 hanging moss), 1942 light (.0 honey, .1 blush, .2 mint))
  const FBARK = 1940, FROOT = 1940.1, FBRIDGE = 1940.2, FCROWN = 1941, FLEAF = 1941.1, FMOSS = 1941.2, FLIGHT = 1942;
  const LCOL = ['#FFE7A8', '#FFB8D6', '#A8FFE0'];
  const STATS = { baked: 0, gl: 0, flat: 0, bakeMs: 0, els: 0, drawn: 0, lit: 0, frames: 0, released: 0, log: [] };
  const on = () => !off() && win('__R13_CITY') !== 0 && !!LIVE;
  /* the layers, far to near: z (a world tile is z tiles on the screen), the spacing of the forest's grid (world tiles), the models'
     scale, the haze laid over its pictures (colour, strength), the band of light's strength, a veil of haze laid before it */
  const LAYERS = [
    { z: 0.2, sp: 21, sc: 1.6, haze: '#F2DFA8', ha: 0.55, band: 0.72, veil: 0.22, vcol: '#FFE4A8', types: ['fig0', 'fig1', 'crown', 'bridge'] },
    { z: 0.32, sp: 17, sc: 1.25, haze: '#2E6658', ha: 0.38, band: 0.55, veil: 0, vcol: '#F6E2B4', types: ['fig0', 'fig1', 'crown', 'bridge', 'curtain'] },
    { z: 0.5, sp: 17, sc: 1.0, haze: '#082C30', ha: 0.5, band: 0, veil: 0, vcol: '#F6E2B4', types: ['fig0', 'fig1', 'crown', 'bridge', 'curtain'] }];
  const LAGOON = { deep: 0.07, caus: 0.09, surf: 0.11, size: 1, causA: 0.5, surfA: 0 };   // (the lily pads are left out: far below, and their tiles cost a frame)
  const active = () => lowFx() ? [1, 2] : [0, 1, 2];
  const TWK = 40;   // (the most fairy lights twinkling a frame)

  /* ======================= the skeletons (the same for the meshes and the 2D paintings) ======================= */
  /* (model units are tiles: x east, y toward the viewer, z up; a model stands on its foot at the origin) */
  const SK = {};
  const catenary = (a, b, sag, n) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n; P.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u) - sag * 4 * u * (1 - u)]); } return P; };
  function skeleton(type) { if (SK[type]) return SK[type]; const v = type === 'fig1' ? 1 : 0, R = rnd(type === 'fig0' ? 4101 : type === 'fig1' ? 5077 : type === 'crown' ? 6203 : type === 'bridge' ? 7411 : 8629);
    const S = { fins: [], strands: [], trunk: null, limbs: [], clumps: [], roots: [], strings: [], vines: [], moss: [] };
    const hangRoots = (P, n, minZ, maxL) => { for (let i = 0; i < n; i++) { const u = 0.25 + R() * 0.7, k = Math.min(P.length - 1, Math.round(u * (P.length - 1))), p = P[k], L = Math.min(maxL, Math.max(1.2, p[2] - minZ)) * (0.45 + R() * 0.55), q = []; for (let j = 0; j <= 5; j++) { const w = j / 5; q.push([p[0] + Math.sin(w * 3 + i) * 0.12, p[1] + Math.cos(w * 2.5 + i) * 0.08, p[2] - L * w]); } S.roots.push({ P: q, r0: 0.09 + R() * 0.05, lit: R() < 0.35 ? (R() * 3) | 0 : -1 }); } };
    const vineFrom = (p, L, i) => { const q = []; for (let j = 0; j <= 8; j++) { const w = j / 8; q.push([p[0] + Math.sin(w * 4 + i) * 0.25 * w, p[1] + Math.cos(w * 3 + i) * 0.15 * w, p[2] - L * w]); } S.vines.push({ P: q, bloom: i % 3 === 0 ? 'blush' : i % 3 === 1 ? 'white' : 'lit' }); };
    if (type === 'fig0') { const Hh = 22;   // a tower: a tall trunk with tiers of short limbs, each tier's crowns ringed by a string of lights (a balcony)
      for (let i = 0; i < 6; i++) S.fins.push({ a: i * TAU / 6 + R() * 0.6, R: 1.9 + R() * 1.0, h: 2.4 + R() * 1.6, curl: (R() - 0.5) * 0.8 });
      S.trunk = { H: Hh, r0: 1.15, r1: 0.55 };
      for (let i = 0; i < 5; i++) { const P = [], a0 = i * TAU / 5 + R() * 0.4, tw = 0.45 + R() * 0.25; for (let k = 0; k <= 12; k++) { const u = k / 12, rr = lerp(1.1, 0.5, u) + 0.1 * Math.sin(u * 11 + i * 2); P.push([Math.cos(a0 + u * tw * TAU) * rr, Math.sin(a0 + u * tw * TAU) * rr * 0.9, u * Hh * 0.98]); } S.strands.push({ P, r0: 0.5, r1: 0.26 }); }
      const tiers = [[7.2, 3.8, 1.15], [12.6, 3.3, 1.05], [17.4, 2.8, 0.95]];
      for (let ti = 0; ti < tiers.length; ti++) { const [z0, L0, cr] = tiers[ti], n = 4, ends = [];
        for (let i = 0; i < n; i++) { const a = i * TAU / n + ti * 0.8 + R() * 0.5, L = L0 * (0.8 + R() * 0.4), c = Math.cos(a), sn = Math.sin(a) * 0.85, rise = 0.8 + R() * 0.8;
          const E = [c * L, sn * L, z0 + rise], P = bez([c * 0.4, sn * 0.4, z0], [c * L * 0.4, sn * L * 0.4, z0 + rise * 0.3], [c * L * 0.8, sn * L * 0.8, z0 + rise * 0.8], E, 6); S.limbs.push({ P, r0: 0.34, r1: 0.14 });
          S.clumps.push({ c: vadd(E, [0, 0, 0.3]), r: cr * (0.85 + R() * 0.3), bl: i % 2, small: 1 }); ends.push(E); hangRoots(P, 1, 0, 12); }
        ends.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])); for (let i = 0; i < n; i++) S.strings.push({ P: catenary(vadd(ends[i], [0, 0, -0.3]), vadd(ends[(i + 1) % n], [0, 0, -0.3]), 0.9, 8), col: (ti + i) % 3 === 2 ? 1 : 0 }); }
      S.clumps.push({ c: [0, 0, Hh + 1.4], r: 2.0, bl: 1 }); S.clumps.push({ c: [1.1, 0.3, Hh + 0.1], r: 1.4, bl: 0 }); S.clumps.push({ c: [-1.2, -0.2, Hh + 0.3], r: 1.3, bl: 1 });
      for (let i = 0; i < 3; i++) { const cc = S.clumps[i * 4]; vineFrom(vadd(cc.c, [0, 0.3, -cc.r * 0.5]), 2.5 + R() * 3, i); } }
    if (type === 'fig1') { const Hh = 11;
      const nf = v ? 5 : 6; for (let i = 0; i < nf; i++) S.fins.push({ a: i * TAU / nf + R() * 0.6, R: 2.4 + R() * 1.6, h: 2.4 + R() * 1.6, curl: (R() - 0.5) * 0.8 });
      S.trunk = { H: Hh, r0: 1.0, r1: 0.7 };
      const ns = v ? 4 : 5; for (let i = 0; i < ns; i++) { const P = [], a0 = i * TAU / ns + R() * 0.4, tw = 0.35 + R() * 0.25; for (let k = 0; k <= 10; k++) { const u = k / 10, rr = lerp(1.0, 0.6, u) + 0.1 * Math.sin(u * 9 + i * 2); P.push([Math.cos(a0 + u * tw * TAU) * rr, Math.sin(a0 + u * tw * TAU) * rr * 0.9, u * Hh * 1.02]); } S.strands.push({ P, r0: 0.5, r1: 0.32 }); }
      const nl = v ? 5 : 7; for (let i = 0; i < nl; i++) { const a = i * TAU / nl + R() * 0.7 + 0.3, L = 4.2 + R() * 2.8, rise = 2.2 + R() * 2.6, z0 = Hh * (0.68 + 0.3 * R()), c = Math.cos(a), s = Math.sin(a) * 0.8;
        const b0 = [c * 0.5, s * 0.5, z0], E = [c * L, s * L, z0 + rise], P = bez(b0, [c * L * 0.3, s * L * 0.3, z0 + rise * 0.7], [c * L * 0.75, s * L * 0.75, z0 + rise * 0.95], E, 8); S.limbs.push({ P, r0: 0.5, r1: 0.2 });
        S.clumps.push({ c: vadd(E, [0, 0, 0.6]), r: 2.2 + R() * 1.0, bl: i % 2 });
        const a2 = a + (R() < 0.5 ? -0.8 : 0.8), m = P[4], E2 = [m[0] + Math.cos(a2) * L * 0.5, m[1] + Math.sin(a2) * L * 0.4, m[2] + 1.4 + R()], P2 = bez(m, vadd(m, [Math.cos(a2) * 0.8, Math.sin(a2) * 0.6, 0.8]), vadd(E2, [0, 0, -0.4]), E2, 5); S.limbs.push({ P: P2, r0: 0.26, r1: 0.12 });
        S.clumps.push({ c: vadd(E2, [0, 0, 0.4]), r: 1.6 + R() * 0.7, bl: 1 });
        hangRoots(P, 2, 0, 30); }
      S.clumps.push({ c: [0, 0, Hh + 3.2], r: 3.0, bl: 1 });
      // a string of fairy lights slung between two limbs; flowering vines from three crowns
      const A = S.limbs[0].P[8], B = S.limbs[v ? 4 : 6].P[8], C2 = S.limbs[2].P[8]; S.strings.push({ P: catenary(A, B, 2.6, 14), col: 0 }); S.strings.push({ P: catenary(C2, A, 1.8, 10), col: 1 });
      for (let i = 0; i < 3; i++) { const cc = S.clumps[i * 2]; vineFrom(vadd(cc.c, [0, 0.3, -cc.r * 0.5]), 3 + R() * 3, i); } }
    if (type === 'crown') {
      const nl = 5; for (let i = 0; i < nl; i++) { const a = -PI / 2 + (i - (nl - 1) / 2) * 0.62 + R() * 0.2, L = 3.2 + R() * 2.4, c = Math.cos(a), s = Math.sin(a), E = [c * L * 1.1, 0.4 * (R() - 0.5), -s * L + 0.5];
        const P = bez([0, 0, 0], [c * 0.8, 0, 1.0], vadd(E, [-c * 0.6, 0, -0.8]), E, 6); S.limbs.push({ P, r0: 0.45, r1: 0.16 }); S.clumps.push({ c: vadd(E, [0, 0, 0.5]), r: 2.0 + R() * 0.9, bl: 2 }); }
      S.limbs.push({ P: [[0, 0, -2.2], [0, 0, -0.6], [0, 0, 0.6]], r0: 0.7, r1: 0.5 });
      S.clumps.push({ c: [0, 0.3, 3.6], r: 2.6, bl: 2 }); S.clumps.push({ c: [-2.4, -0.4, 2.2], r: 2.0, bl: 1 }); S.clumps.push({ c: [2.6, 0.2, 2.0], r: 2.1, bl: 1 });
      for (const L of S.limbs.slice(0, 5)) hangRoots(L.P, 2, -7, 7);
      for (let i = 0; i < 4; i++) { const cc = S.clumps[i]; vineFrom(vadd(cc.c, [0, 0.3, -cc.r * 0.6]), 3 + R() * 4, i); }
      S.strings.push({ P: catenary(S.clumps[0].c, S.clumps[4].c, 2.2, 12), col: 0 }); }
    if (type === 'bridge') { const Lb = 9, path = u => [lerp(-Lb, Lb, u), 0, 2.4 * Math.sin(PI * u) - 0.4];
      for (let k = 0; k < 3; k++) { const P = []; for (let i = 0; i <= 20; i++) { const u = i / 20, p = path(u), ph = k * TAU / 3 + u * TAU * 2.2, rr = 0.42 * (0.6 + 0.4 * Math.sin(PI * u)) + 0.15; P.push([p[0], p[1] + Math.cos(ph) * rr, p[2] + Math.sin(ph) * rr]); } S.strands.push({ P, r0: 0.42, r1: 0.42, flare: true }); }
      for (let i = 0; i <= 12; i++) { const u = 0.04 + i / 12 * 0.92, p = path(u); S.moss.push({ c: vadd(p, [R() * 0.3 - 0.15, R() * 0.2, 0.42]), r: 0.55 + R() * 0.35, bl: R() < 0.35 }); }
      const PP = []; for (let i = 0; i <= 20; i++) PP.push(path(i / 20)); hangRoots(PP, 7, -6, 5.5);
      S.strings.push({ P: catenary(path(0.12), path(0.88), 3.4, 18), col: 0 }); S.strings.push({ P: catenary(path(0.3), path(0.72), 1.6, 10), col: 1 });
      for (let i = 0; i < 4; i++) vineFrom(path(0.18 + i * 0.2), 2 + R() * 3, i);
      for (const e of [0, 1]) { const p = path(e); S.clumps.push({ c: vadd(p, [0, 0, 0.6]), r: 1.8, bl: 1 }); } }
    if (type === 'curtain') { const Lb = 4; S.strands.push({ P: [[-Lb, 0, 0.3], [-Lb * 0.4, 0.1, 0.05], [Lb * 0.3, -0.1, -0.05], [Lb, 0, 0.25]], r0: 0.42, r1: 0.3, flare: true });
      for (let i = 0; i < 4; i++) S.moss.push({ c: [-Lb + 1 + i * 2.1, 0, 0.45], r: 0.6 + R() * 0.3, bl: i % 2 === 0 });
      S.clumps.push({ c: [-Lb * 0.7, 0.2, 1.3], r: 1.5, bl: 1 }); S.clumps.push({ c: [Lb * 0.6, -0.1, 1.2], r: 1.3, bl: 1 });
      for (let i = 0; i < 9; i++) vineFrom([-Lb + 0.5 + i * (Lb * 2 - 1) / 8, 0.2 * (R() - 0.5), -0.1], 4 + R() * 5, i);
      const PP = [[-Lb, 0, 0], [0, 0, 0], [Lb, 0, 0]]; hangRoots(PP, 5, -9, 8);
      S.strings.push({ P: catenary([-Lb, 0.3, -0.2], [Lb, 0.3, -0.2], 2.4, 14), col: 2 }); }
    // the fairy lights: along the strings, on some roots, at the ends of the lit vines
    const lights = []; for (const s of S.strings) for (let i = 1; i < s.P.length - 1; i++) lights.push({ p: s.P[i], col: (s.col + (i % 4 === 0 ? 1 : 0)) % 3, r: 0.13 });
    for (const r of S.roots) if (r.lit >= 0) for (const j of [2, 4]) lights.push({ p: r.P[j], col: r.lit, r: 0.1 });
    for (const vv of S.vines) if (vv.bloom === 'lit') for (const j of [3, 5, 8]) lights.push({ p: vv.P[j], col: j === 8 ? 1 : 0, r: 0.11 });
    S.lights = lights; return (SK[type] = S); }

  /* ======================= the meshes ======================= */
  /* a tube along a polyline whose third attribute runs 0 .. 1 along it (an aerial root's pale tip) */
  function rootTube(B, P, r0, r1, m, seg) { const n = P.length - 1; for (let i = 0; i < n; i++) { B.aux(i / n); B.tube(P[i], P[i + 1], lerp(r0, r1, i / n), lerp(r0, r1, (i + 1) / n), m, { seg: seg || 5, cap0: i ? false : 'round', cap1: 'round' }); } B.aux(); return B; }
  /* a crown of leaf: overlapping masses (the crown material's leaves), a ragged fringe of real leaves round the rim drooping out, a few
     standing on top, blossoms */
  function clump(B, C, q, R) { const c = C.c, r = C.r, n = C.small ? 4 : 6;
    for (let i = 0; i < n; i++) { const a = i * TAU / (n - 1) + R() * 0.8, d = i ? r * (0.5 + R() * 0.2) : 0, rr = r * (i ? 0.45 + R() * 0.2 : 0.72); B.ell([c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d * 0.8, c[2] + (i ? (R() - 0.6) * 0.4 * r : 0.1 * r)], [rr, rr * 0.9, rr * 0.64], FCROWN, { seg: N(q, 12, 7), rings: N(q, 7, 4) }); }
    const nfl = N(q, 26, 9); for (let i = 0; i < nfl; i++) { const a = i * TAU / nfl + R() * 0.3, rr = r * (0.78 + R() * 0.25), p = [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr * 0.85, c[2] - r * (0.05 + R() * 0.3)];
      sheet(B, p, a, -0.35 - R() * 0.5, 0.7 + R() * 0.35 * r / 2, 0.3, leafHW, (u, s, h) => 0.08 * s * s - 0.12 * u * u, FLEAF, N(q, 5, 3), 2); }
    const nt = N(q, 10, 4); for (let i = 0; i < nt; i++) { const a = R() * TAU, rr = r * R() * 0.5, p = [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr * 0.8, c[2] + r * 0.5]; sheet(B, p, a, 0.55, 0.65, 0.27, leafHW, (u, s, h) => 0.06 * s * s - 0.1 * u * u, FLEAF, N(q, 5, 3), 2); }
    for (let i = 0; i < (C.bl || 0); i++) { const a = R() * TAU, rr = r * (0.3 + R() * 0.5), p = [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr * 0.8 + r * 0.2, c[2] + r * 0.45]; blossom(B, p, 0.26, i % 2 ? WHITE : BLUSH, CALLUS, q, R() * TAU); } }
  function meshOf(type, q) { const S = skeleton(type), B = GLM.builder(q), R = rnd(97 + type.length * 13);
    for (const f of S.fins) { B.surf((u, w) => { const r = lerp(0.6, f.R, u), aa = f.a + f.curl * u * u, h = f.h * Math.pow(1 - u, 1.7) + 0.15; return [Math.cos(aa) * r, Math.sin(aa) * r * 0.9, w * h - 0.15]; }, N(q, 8, 4), N(q, 4, 2), () => FBARK, {});
      const cr = []; for (let k = 0; k <= 6; k++) { const u = k / 6, r = lerp(0.6, f.R, u), aa = f.a + f.curl * u * u, h = f.h * Math.pow(1 - u, 1.7) + 0.15; cr.push([Math.cos(aa) * r, Math.sin(aa) * r * 0.9, h - 0.15]); } stem(B, cr, 0.2, 0.08, FBARK, 5); }
    if (S.trunk) B.tube([0, 0, -0.2], [0, 0, S.trunk.H], S.trunk.r0, S.trunk.r1, FBARK, { seg: N(q, 12, 6), cap0: false });
    for (const s of S.strands) stem(B, s.P, s.r0, s.r1, s.flare ? FBRIDGE : FBARK, N(q, 8, 5));
    for (const L of S.limbs) stem(B, L.P, L.r0, L.r1, FBARK, N(q, 7, 5));
    for (const r of S.roots) rootTube(B, r.P, r.r0, r.r0 * 0.5, FROOT, N(q, 5, 4));
    for (const m of S.moss) { B.ell(m.c, [m.r, m.r * 0.8, m.r * 0.45], FMOSS, { seg: N(q, 10, 6), rings: N(q, 5, 3), th1: PI * 0.6 }); if (m.bl) blossom(B, vadd(m.c, [0, 0.1, m.r * 0.35]), 0.24, R() < 0.5 ? BLUSH : WHITE, CALLUS, q, R() * TAU); }
    for (const C of S.clumps) clump(B, C, q, R);
    for (const vv of S.vines) { stem(B, vv.P, 0.06, 0.035, VINE, 4); const n = vv.P.length - 1; for (let i = 1; i < n; i++) sheet(B, vv.P[i], (i % 2 ? 0 : PI) + Math.sin(i * 1.7) * 0.5, -0.5, 0.34, 0.15, leafHW, (u, s, h) => 0.04 * s * s, LEAF, N(q, 5, 3), 2, 0.2);
      if (vv.bloom !== 'lit') blossom(B, vadd(vv.P[n], [0, 0, -0.05]), 0.22, vv.bloom === 'blush' ? BLUSH : WHITE, CALLUS, q, 0.4); }
    for (const s of S.strings) stem(B, s.P, 0.035, 0.035, VINE, 4);
    for (const L of S.lights) B.sph(L.p, L.r, FLIGHT + L.col / 10, N(q, 6, 4));
    return { body: B.done() }; }
  const MODEL = {}; for (const t of ['fig0', 'fig1', 'crown', 'bridge', 'curtain']) MODEL[t] = model('city-' + t, q => meshOf(t, q));
  /* the honey sun a little lower and warmer for the far forest, the lagoon's turquoise bounce from below */
  const LIGHT = { amb: [1.62, 1.42, 1.08], rim: [0.36, 1.0, 0.96] };
  const POSE = {}; for (const t in MODEL) POSE[t] = { G: MODEL[t], parts: () => [{ part: 'body', o: [0, 0, 0], R: K.I3(), glow: 1, wear: 0.37 }], an: { foot: [0, 0, 0] }, ink: 0, S: LIGHT };

  /* ======================= the 2D paintings (no WebGL): the skeletons painted in the same projection ======================= */
  const P2 = p => [p[0], p[1] * GY - p[2] * ZK];
  function bounds(S) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const add = (p, r) => { const [x, y] = P2(p); x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    for (const f of S.fins) { add([Math.cos(f.a) * f.R, Math.sin(f.a) * f.R * 0.9, 0], 0.4); add([0, 0, f.h], 0.4); } if (S.trunk) { add([0, 0, 0], 1.2); add([0, 0, S.trunk.H], 1.2); }
    for (const s of S.strands) for (const p of s.P) add(p, 0.6); for (const L of S.limbs) for (const p of L.P) add(p, 0.6); for (const r of S.roots) for (const p of r.P) add(p, 0.2);
    for (const c of S.clumps) add(c.c, c.r * 1.25 + 0.6); for (const m of S.moss) add(m.c, m.r + 0.3); for (const v of S.vines) for (const p of v.P) add(p, 0.5); for (const s of S.strings) for (const p of s.P) add(p, 0.3);
    return [x0, y0, x1, y1]; }
  function flatOf(type, s) { const S = skeleton(type), [bx0, by0, bx1, by1] = bounds(S), pad = 0.5, W = Math.ceil((bx1 - bx0 + pad * 2) * s), H = Math.ceil((by1 - by0 + pad * 2) * s); if (!(W > 2 && H > 2)) return null;
    const cv = mkc(W, H), g = cv.getContext('2d'), ox = -bx0 + pad, oy = -by0 + pad, R = rnd(31 + type.length); g.scale(s, s); g.translate(ox, oy); g.lineCap = 'round'; g.lineJoin = 'round';
    const line = (P, w0, w1, col) => { g.strokeStyle = col; for (let i = 0; i < P.length - 1; i++) { const a = P2(P[i]), b = P2(P[i + 1]); g.lineWidth = lerp(w0, w1, i / (P.length - 1)) * 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } };
    for (const f of S.fins) { const a = P2([0, 0, f.h]), b = P2([Math.cos(f.a) * f.R, Math.sin(f.a) * f.R * 0.9, 0]), c0 = P2([0, 0, 0]); g.fillStyle = '#6E5E4A'; g.beginPath(); g.moveTo(a[0] - 0.3, a[1]); g.quadraticCurveTo(c0[0], c0[1] - 0.2, b[0], b[1]); g.lineTo(c0[0] + 0.3, c0[1] + 0.2); g.closePath(); g.fill(); }
    if (S.trunk) { const a = P2([0, 0, 0]), b = P2([0, 0, S.trunk.H]); const gr = g.createLinearGradient(a[0] - 1, 0, a[0] + 1, 0); gr.addColorStop(0, '#8E826C'); gr.addColorStop(0.5, '#6A5C48'); gr.addColorStop(1, '#3A3024'); g.fillStyle = gr; g.beginPath(); g.moveTo(a[0] - S.trunk.r0, a[1]); g.lineTo(b[0] - S.trunk.r1, b[1]); g.lineTo(b[0] + S.trunk.r1, b[1]); g.lineTo(a[0] + S.trunk.r0, a[1]); g.closePath(); g.fill(); }
    for (const st of S.strands) line(st.P, st.r0, st.r1, st.flare ? '#5E6A3E' : '#7A6C56');
    for (const L of S.limbs) line(L.P, L.r0, L.r1, '#6E604C');
    for (const r of S.roots) line(r.P, r.r0, r.r0 * 0.5, 'rgba(110,70,50,.85)');
    for (const m of S.moss) { const [x, y] = P2(m.c); g.fillStyle = '#5E8A3A'; g.beginPath(); g.ellipse(x, y, m.r, m.r * 0.5, 0, 0, TAU); g.fill(); }
    for (const C of S.clumps) { const [x, y] = P2(C.c); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + R(), d = i ? C.r * 0.5 : 0, rr = C.r * (i ? 0.62 : 0.85), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.6;
        const gr = g.createRadialGradient(X - rr * 0.3, Y - rr * 0.35, rr * 0.1, X, Y, rr); gr.addColorStop(0, '#8CC860'); gr.addColorStop(0.55, '#3E7E3E'); gr.addColorStop(1, '#1A4A2A'); g.fillStyle = gr; g.beginPath(); g.ellipse(X, Y, rr, rr * 0.78, 0, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(255,200,222,.9)'; for (let i = 0; i < (C.bl || 0) + 1; i++) { g.beginPath(); g.arc(x + (R() - 0.5) * C.r, y - C.r * 0.3 + (R() - 0.5) * C.r * 0.5, 0.18, 0, TAU); g.fill(); } }
    for (const v of S.vines) { line(v.P, 0.06, 0.035, '#4E7A30'); g.fillStyle = '#5EA04A'; for (let i = 1; i < v.P.length; i += 2) { const [x, y] = P2(v.P[i]); g.beginPath(); g.ellipse(x + (i % 4 ? 0.15 : -0.15), y, 0.18, 0.09, i % 4 ? 0.5 : -0.5, 0, TAU); g.fill(); } }
    for (const st of S.strings) line(st.P, 0.035, 0.035, 'rgba(60,80,40,.8)');
    g.setTransform(1, 0, 0, 1, 0, 0); const an = { foot: [ox * s, oy * s] }; return { cv, s, an, gl: false }; }

  /* ======================= the pictures: one per model, layer and zoom ======================= */
  const PIC = {}, WANT = {}; const BW = { t: -1e9, n: 0 };
  function budget() { const t = nowMs(); if (t - BW.t > 16) { BW.t = t; BW.n = 0; } return !playing() || win('__R13_NOBUDGET') === 1 || BW.n < 1; }
  function mem() { let m = 0; for (const k in PIC) { const p = PIC[k]; if (p && p.cv) m += p.cv.width * p.cv.height * 4; } if (BAND.cv) m += BAND.cv.width * BAND.cv.height * 4; return m; }
  /* haze the picture for its depth (its own pixels only), then its fairy lights' halos */
  function finish(p, type, li) { const L = LAYERS[li], g = p.cv.getContext('2d'), S = skeleton(type), k = p.s, f = p.an.foot;
    g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = L.ha; g.fillStyle = L.haze; g.fillRect(0, 0, p.cv.width, p.cv.height); g.restore();
    const lights = []; for (const Lt of S.lights) { const [x, y] = P2(Lt.p); lights.push([f[0] + x * k, f[1] + y * k, Lt.col]); }
    g.save(); g.globalCompositeOperation = 'lighter'; const rr = Math.max(2.5, k * 0.7), la = li ? 0.75 : 0.5; for (const [x, y, c] of lights) { glow(g, x, y, rr, LCOL[c], la); glow(g, x, y, rr * 0.35, '#FFFFFF', la * 0.8); } g.restore();
    p.lights = lights; return p; }
  function bake(type, li, s) { let p = null; const t0 = nowMs();
    if (glBase()) { try { p = glPic(POSE[type], s); if (p) STATS.gl++; } catch (e) { failed(); p = null; if (typeof console !== 'undefined') console.warn('R13_LOVE_CITY ' + type, e); } }
    if (!p) { if (glBase() || glPending()) return null; p = flatOf(type, s); if (p) STATS.flat++; }
    if (!p) return null; finish(p, type, li); p.t = nowMs(); STATS.baked++; const ms = nowMs() - t0; STATS.bakeMs += ms; if (STATS.log.length < 40) STATS.log.push(type + li + ':' + Math.round(s) + ':' + Math.round(ms) + (p.gl ? 'g' : 'f')); return p; }
  /* the picture of a model for a layer at s px per model unit (kept while the zoom wanders; rebaked once a new size has held half a second
     and differs by a fifth; a 2D one replaced once the GPU is ready) */
  function sprite(type, li, s) { const key = type + li, have = PIC[key], t = nowMs();
    if (have) { const d = Math.abs(s / have.s - 1); let need = !have.gl && glBase() && t - have.t > 1500;
      if (d > 0.2) { const w = WANT[key]; if (!w || Math.abs(w.s / s - 1) > 0.1) WANT[key] = { s, t }; else if (t - w.t > 500) need = true; } else delete WANT[key];
      if (!need || !budget()) return have; BW.n++; const q = bake(type, li, s); if (q) { have.cv.width = have.cv.height = 1; PIC[key] = q; delete WANT[key]; return q; } return have; }
    if (!budget()) return null; BW.n++; const q = bake(type, li, s); if (q) PIC[key] = q; return q; }

  /* ======================= the fold: the field of surface angles, the band where it folds, the forest's layout ======================= */
  let LIVE = null; const BAND = { cv: null };
  const PAD = 64, BPU = 1;   // (the field reaches PAD tiles past the map; the band picture has BPU px a tile)
  const adiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const TYPE_R = { fig0: 18, fig1: 14, crown: 10, bridge: 11, curtain: 10 };
  function attach(X, o) { release(); if (off() || !o || typeof o.surfAt !== 'function') return;
    try { const t0 = nowMs(), M = X.M, MW = M.MW, MH = M.MH, ex0 = -PAD, ey0 = -PAD, EW = MW + PAD * 2, EH = MH + PAD * 2;
      const A = new Float32Array(EW * EH), D = new Float32Array(EW * EH);
      for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) { const wx = cl(ex0 + x + 0.5, 1.01, MW - 1.01), wy = cl(ey0 + y + 0.5, 1.01, MH - 1.01); A[y * EW + x] = o.surfAt(wx, wy) || 0; }
      // the fold: where the angle jumps between neighbours (the two worlds' crowns meet over it); a chamfer distance from it
      for (let i = 0; i < D.length; i++) D[i] = 1e6;
      for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) { const i = y * EW + x, a = A[i]; if ((x + 1 < EW && adiff(a, A[i + 1]) > 0.9) || (y + 1 < EH && adiff(a, A[i + EW]) > 0.9)) { D[i] = 0; if (x + 1 < EW && adiff(a, A[i + 1]) > 0.9) D[i + 1] = 0; if (y + 1 < EH && adiff(a, A[i + EW]) > 0.9) D[i + EW] = 0; } }
      const rel = (i, j, w) => { if (D[j] + w < D[i]) D[i] = D[j] + w; };
      for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) { const i = y * EW + x; if (x) rel(i, i - 1, 1); if (y) { rel(i, i - EW, 1); if (x) rel(i, i - EW - 1, 1.414); if (x + 1 < EW) rel(i, i - EW + 1, 1.414); } }
      for (let y = EH - 1; y >= 0; y--) for (let x = EW - 1; x >= 0; x--) { const i = y * EW + x; if (x + 1 < EW) rel(i, i + 1, 1); if (y + 1 < EH) { rel(i, i + EW, 1); if (x + 1 < EW) rel(i, i + EW + 1, 1.414); if (x) rel(i, i + EW - 1, 1.414); } }
      const at = (F, x, y) => { const ix = cl(Math.floor(x - ex0), 0, EW - 1), iy = cl(Math.floor(y - ey0), 0, EH - 1); return F[iy * EW + ix]; };
      // the band of light over the fold (soft; laid with 'lighter' per layer)
      { const cv = mkc(EW * BPU, EH * BPU), g = cv.getContext('2d'), im = g.createImageData(cv.width, cv.height), P = im.data;
        for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const d = D[Math.floor(y / BPU) * EW + Math.floor(x / BPU)], v = Math.min(1, Math.exp(-(d / 6) * (d / 6)) * 0.5 + Math.exp(-(d / 1.8) * (d / 1.8)) * 0.65), j = (y * cv.width + x) * 4;
          P[j] = 255 * v; P[j + 1] = 214 * v; P[j + 2] = 150 * v; P[j + 3] = 255 * v; }
        g.putImageData(im, 0, 0); BAND.cv = cv; }
      // the forest of each layer: a jittered grid over the field; by the fold crowns and curtains (their tops in the band), further out
      // giant figs (their crowns reaching for it), far out fewer (the lagoon's glow between them); root bridges across the fold
      const lays = LAYERS.map((L, li) => { const R = rnd(911 + li * 131), els = [], sp = L.sp;
        for (let gy = ey0; gy < ey0 + EH; gy += sp) for (let gx = ex0; gx < ex0 + EW; gx += sp) { const x = gx + (0.1 + R() * 0.8) * sp, y = gy + (0.1 + R() * 0.8) * sp, d = at(D, x, y), a = at(A, x, y), h = R(), fl = R() < 0.5, j = (R() - 0.5) * 0.14;
          let type = null; const dc = d / L.sc;
          if (dc < 2.5) continue;
          if (dc < 9) type = h < 0.42 ? 'crown' : h < 0.62 && L.types.includes('curtain') ? 'curtain' : null;
          else if (dc < 26) type = h < 0.6 ? (h < 0.36 ? 'fig0' : 'fig1') : null;
          else type = h < 0.28 ? (h < 0.18 ? 'fig0' : 'fig1') : null;
          if (!type) continue; els.push({ x, y, a: a + (type === 'curtain' ? 0 : j), fl, type, k: d + h, r: TYPE_R[type] * L.sc }); }
        // root bridges: across the fold every ~3 grid steps (greedy along the band cells, in a seeded order)
        const band = []; for (let y = 0; y < EH; y += 2) for (let x = 0; x < EW; x += 2) if (D[y * EW + x] < 1) band.push([ex0 + x + 0.5, ey0 + y + 0.5, hash(x, y, li)]);
        band.sort((p, q) => p[2] - q[2]); const br = [];
        for (const [x, y] of band) { if (br.some(b => Math.hypot(b.x - x, b.y - y) < sp * 1.7)) continue; br.push({ x, y, a: at(A, x, y) + PI / 2, fl: hash(x | 0, y | 0, 7) < 0.5, type: 'bridge', k: -1, r: TYPE_R.bridge * L.sc }); }
        for (const b of br) els.push(b);
        els.sort((p, q) => p.k - q.k); return { els }; });
      // drifting pollen motes and petals (their own depths)
      const R = rnd(4242), motes = []; for (let i = 0; i < 46; i++) motes.push({ x: R() * 1000, y: R() * 1000, z: 0.25 + R() * 0.6, ph: R() * TAU, kind: R() < 0.3 ? 1 + ((R() * 3) | 0) : 0, sp: 0.6 + R() * 0.8 });
      LIVE = { X, lays, motes, field: { A, D, ex0, ey0, EW, EH }, angAt: (x, y) => at(A, x, y), foldAt: (x, y) => at(D, x, y) };
      STATS.els = lays.reduce((n, L) => n + L.els.length, 0); STATS.layoutMs = +(nowMs() - t0).toFixed(1);
    } catch (e) { if (typeof console !== 'undefined') console.warn('R13_LOVE_CITY attach', e); LIVE = null; } }

  /* ======================= per frame: the layers laid into 20zzm5b's lagoon buffer ======================= */
  const PETALS = {}; function petalS(i) { if (PETALS[i]) return PETALS[i]; const cv = mkc(14, 9), g = cv.getContext('2d'); g.fillStyle = ['#FFC8DC', '#FFFFFF', '#FF8EC0'][i]; g.beginPath(); g.ellipse(7, 4.5, 6, 3.2, 0.2, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(5.5, 3.6, 2.6, 1.2, 0.2, 0, TAU); g.fill(); return (PETALS[i] = cv); }
  /* g: the buffer (its transform kb, offset to the box x0, y0, w, h of the screen it covers); o: { x0, y0, w, h, kb, W, H, T, cx, cy, t } */
  function layers(g, o) { const Lv = LIVE; if (!Lv) return; const { x0, y0, w, h, kb, W, H, T, cx, cy } = o, t = calm() ? 0 : o.t || 0, still = calm();
    const Rs = Math.hypot(w, h) / 2, CX = W / 2, CY = H / 2; let drawn = 0; const twk = [], act = active();
    const dbg = win('__R13_CITYDBG') | 0;   // (tests: 1 no band, 2 no veil, 4 no forest, 8 no motes)
    for (const li of act) { const L = LAYERS[li], Tz = T * L.z, Rv = Rs / Tz, s = T * L.z * kb * L.sc, tl = nowMs();
      // a veil of the forest's haze, then the band of light over the fold, at this depth
      g.setTransform(kb, 0, 0, kb, -x0 * kb, -y0 * kb); g.globalCompositeOperation = 'source-over'; if (L.veil > 0 && !(dbg & 2)) { g.globalAlpha = L.veil; g.fillStyle = L.vcol; g.fillRect(x0, y0, w, h); }
      if (BAND.cv && L.band > 0 && !(dbg & 1)) { const k = kb * Tz / BPU; g.setTransform(k, 0, 0, k, (CX + (Lv.field.ex0 - cx) * Tz - x0) * kb, (CY + (Lv.field.ey0 - cy) * Tz - y0) * kb); g.globalCompositeOperation = 'lighter'; g.globalAlpha = L.band * (still ? 1 : 0.9 + 0.1 * Math.sin(t * 0.4 + li)); g.imageSmoothingEnabled = true; g.drawImage(BAND.cv, 0, 0); }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      const near = li === act[act.length - 1] && !still && !lowFx();
      if (!(dbg & 4)) for (const e of Lv.lays[li].els) { if (Math.abs(e.x - cx) > Rv + e.r || Math.abs(e.y - cy) > Rv + e.r) continue; const p = sprite(e.type, li, s); if (!p) continue;
        const m = kb * Tz * L.sc / p.s, ca = Math.cos(e.a) * m, sa = Math.sin(e.a) * m, f = e.fl ? -1 : 1, bx = (CX + (e.x - cx) * Tz - x0) * kb, by = (CY + (e.y - cy) * Tz - y0) * kb;
        g.setTransform(ca * f, sa * f, -sa, ca, bx, by); g.drawImage(p.cv, -p.an.foot[0], -p.an.foot[1]); drawn++;
        if (near && p.lights && twk.length < TWK * 5) for (let i = e.fl ? 1 : 0; i < p.lights.length; i += 3) { const Lt = p.lights[i], lx = Lt[0] - p.an.foot[0], ly = Lt[1] - p.an.foot[1]; twk.push(ca * f * lx - sa * ly + bx, sa * f * lx + ca * ly + by, Lt[2], m * p.s, e.x * 7 + i); } }
      STATS['L' + li] = +((STATS['L' + li] || 0) * 0.9 + (nowMs() - tl) * 0.1).toFixed(2); }
    // the nearest layer's fairy lights twinkling; pollen motes and petals drifting at their own depths
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < twk.length; i += 5) { const v = 0.5 + 0.5 * Math.sin(t * (1.3 + (twk[i + 4] % 1.7)) + twk[i + 4]); if (v < 0.35) continue; const r = twk[i + 3] * 0.5 * (0.7 + v * 0.5); g.globalAlpha = 0.45 * v; g.drawImage(glowS(LCOL[twk[i + 2]]), twk[i] - r, twk[i + 1] - r, r * 2, r * 2); }
    const nM = dbg & 8 ? 0 : lowFx() ? 16 : Lv.motes.length, span = Rs * 2.2;
    for (let i = 0; i < nM; i++) { const m = Lv.motes[i], Tz = T * m.z, ox = ((m.x * Tz * 0.05 - cx * Tz + Math.sin(t * 0.3 * m.sp + m.ph) * 20 + t * 9 * m.sp) % span + span) % span - span / 2, oy = ((m.y * Tz * 0.05 - cy * Tz - t * 6 * m.sp) % span + span) % span - span / 2;
      const X = (CX + ox - x0) * kb, Y = (CY + oy - y0) * kb; if (X < -20 || Y < -20 || X > w * kb + 20 || Y > h * kb + 20) continue;
      if (m.kind) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.8; const sz = Tz * 0.32 * kb; g.save(); g.translate(X, Y); g.rotate(m.ph + t * 0.9 * m.sp); g.scale(1, 0.5 + 0.5 * Math.abs(Math.sin(t * 1.4 + m.ph))); g.drawImage(petalS(m.kind - 1), -sz / 2, -sz / 3, sz, sz * 0.64); g.restore(); g.globalCompositeOperation = 'lighter'; }
      else { const r = Tz * 0.22 * kb * (0.8 + 0.4 * Math.sin(t * 2 + m.ph)); g.globalAlpha = 0.5; g.drawImage(glowS('#FFF1C0'), X - r, Y - r, r * 2, r * 2); } }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; STATS.drawn = drawn; STATS.lit = twk.length / 5; STATS.frames++; }

  /* ======================= the loading screen, the close ======================= */
  /* the pictures the first view shows, at the screen's sharpness (kb: the lagoon buffer's px per css px) */
  function preload(Pp, kb) { if (off() || !LIVE) return []; let T = 48; try { T = Pp.Tz(); } catch (e) { T = 48; } const jobs = [];
    for (const li of active()) for (const type of LAYERS[li].types) jobs.push(() => { try { sprite(type, li, T * LAYERS[li].z * kb * LAYERS[li].sc); } catch (e) {} });
    return jobs; }
  function release() { for (const k in PIC) { const p = PIC[k]; if (p && p.cv) p.cv.width = p.cv.height = 1; delete PIC[k]; } for (const k in WANT) delete WANT[k];
    if (BAND.cv) { BAND.cv.width = BAND.cv.height = 1; BAND.cv = null; } if (LIVE) STATS.released++; LIVE = null; }
  function fail(e) { failed(); if (!STATS.err && typeof console !== 'undefined') console.warn('R13_LOVE_CITY layers', e); STATS.err = String(e); }
  /* (tests) a model's picture for a layer as a data URL */
  function picURL(type, li, s) { const p = bake(type, li, s); if (!p) return null; const u = p.cv.toDataURL('image/png'); p.cv.width = p.cv.height = 1; return u; }
  return { on, attach, layers, preload, release, fail, picURL, LAYERS, LAGOON, skeleton, get live() { return LIVE; }, get stats() { return Object.assign({ live: !!LIVE, mem: mem(), pics: Object.keys(PIC).length }, STATS); } };
})();
if (typeof window !== 'undefined') window.R13_LOVE_CITY = R13_LOVE_CITY;
