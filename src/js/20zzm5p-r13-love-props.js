/* ---------- (R13 Love props) R13_LOVE_PROPS: Evermore's twenty breakable props ----------
   The brief (docs/RIFT13-BRIEF-2.md section 3, the Love column; the user's concept art cac0ad0f / f5a97b5d / 6011a758, followed
   closely; the six without art designed from the text in the same style: pearl, gold filigree, glowing petals):
      1 giant moon orchid           2 bellflower cluster            3 floating lotus bed            4 crescent bed of glowing lilies
      5 cascading wisteria trellis  6 spiral bed of climbing roses  7 arch of dangling bleeding hearts  8 fairy trumpet vine
      9 star-shaped crystal geode  10 glowing quartz spire          11 crystal butterfly chrysalis  12 faceted crystal fountain
     13 speckled fairy egg in a nest 14 translucent dragon egg      15 hanging moon-moth cocoon     16 mushroom fairy cottage
     17 hollow acorn lantern       18 curling fern cradle           19 amber-filled pitcher plant   20 conch-shaped nectar vessel
   Each a GLM model (materials LP-LOVE-PROPS-MAT 2170..2199, 20k5uz) rendered ONCE a zoom into a picture through R13_LOVE_SCENE's kit
   (its light, its sheet / stem / lathe helpers, its glPic); a plain 2D painting of the same shape when there is no WebGL (or on a
   software rasteriser, unless window.__R13_GL = 1), with __R13_GL = 0 or after three failures.
   BREAKABLE THROUGH THE ENGINE'S OWN PATH (20l DunResidue's extras, as Rift 12's city, 20zzk3f): X.breakable registers each one (its
   hit points, hit flash and sparks, the thud on a blow and the crash on the last, the coin drop, the broken state for the rest of
   the stage: walk back and it is still broken), X.propBody gives it a body so a pet shot crossing its picture strikes it; areas,
   ults, swings and the aimed spark reach it as any prop. It is never a monster: the 200 never move; no tile is ever changed:
   breaking one never opens or closes a way, and a standing one never blocks the pet, a monster or a shot's path but its own.
   EACH BREAKS ITS OWN WAY, in its own surface's frame (the stage's surfAt: the floor, the inverted canopy, the trunk; the rift
   draws every object upright on its surface, so its pieces rise from it and fall back onto it whatever the camera's roll):
   flowers burst into petals and pollen, crystals fracture into glowing facets (pieces of their own picture and bright shards),
   eggs split into two shell halves and let out soft light, the cocoon's moth flies off, the cottage and the lantern shed their
   pieces and their light, the pitcher and the conch spill amber and nectar. Pieces come from one pool (fragments and cut
   pictures), fade within a second or so and never block anything; what is left (a stump of the picture: stems and leaves, the
   nest, the rock, the hook) stays. lowFx: half the pieces, no sway; reduced motion: no jolt, slower pieces, no spin.
   PLACED from the map once a stage (seeded, so the same each visit), at the earlier dungeons' density (their generated floors hold 2.6..5.1
   breakables, props and pots, per 100 walkable tiles; Evermore about 5: 58 on its 1,175): something by the first approach, at the turns, round the
   amber drop and the small one by the start (the forest's treasure), along the quiet stretches; flower beds the most (spilling
   over the roots' edges, floating at the lagoon's border, standing on the inverted canopy's underside); none on the launch
   orchids (their pads), the Heart Orchid's disc, the two branches that open at 200, or the waterfall's column.
   (R13 PD, brief 3 section 2) then about as many again (58) in clusters of 2..5 of mixed kinds, smaller and unevenly spaced, on the broad
   floors near the brood's packs (R13.propClusters / R13.packsOf, 20zzm); off the orchids' approaches and landings and every narrow way.
   window.__R13_PROPS_MORE = 0: no clusters.
   Hooked without touching makeLove: R13_LOVE.STAGE.make is wrapped (the stage's update / drawGround), the rift's preload bakes
   the pictures on the loading screen, the dungeon's close lets them go. window.__R13_LPROPS = 0: none placed.
   API (global R13_LOVE_PROPS): TYPES, attach(X, self, mod), stats, live, picURL(type, ppt), timeBake(type, ppt), release(). */
var R13_LOVE_PROPS = (() => {
  const HAS_W = typeof window !== 'undefined';
  const SC = typeof R13_LOVE_SCENE !== 'undefined' && R13_LOVE_SCENE ? R13_LOVE_SCENE : null;
  if (!SC || !SC.kit) return null;
  const K = SC.kit, { TAU, PI, GY, ZK, cl, lerp, hx, rgba, mix, rnd, mkc, kOf, ellP, glowS, win, lowFx, nowMs, playing, glBase, glPending, failed, vadd, vsub, vmul, vdot, vnrm, vcross, upLathe, N, sheet, roundHW, leafHW, stem, bez, model, glPic } = K;
  const off = () => win('__R13_LPROPS') === 0;
  const still = () => { try { return typeof reduceMotion !== 'undefined' && !!reduceMotion; } catch (e) { return false; } };
  const STATS = { placed: 0, byType: {}, bodies: 0, breaks: 0, hits: 0, frags: 0, fragPeak: 0, pics: 0, gl: 0, flat: 0, bakeMs: 0, drawn: 0, vis: 0, released: 0, err: '', log: [] };

  /* ======================= materials (LP-LOVE-PROPS-MAT, 20k5uz) ======================= */
  // (a sub-material is the id's tenths .0 .. .4: the shader rounds vA.x to the nearest id, so .5 and over would land on the next one;
  // the second id of a family carries its later subs: 2181 = 2170's subs 5..9, 2182 = 2171's, 2183 = 2173's, 2184 = 2174's, 2185 = 2175's)
  const PMOON = 2170, PBLUSH = 2170.1, PBELL = 2170.2, PLOTUS = 2170.3, PROSE = 2170.4, PHEART = 2181, PTRUMP = 2181.1, PWIST = 2181.2, PLILY = 2181.3, PWILD = 2181.4;
  const LEAFV = 2171, PAD = 2171.1, FROND = 2171.2, MOSS = 2171.3, STEMG = 2171.4, LEAFD = 2182, PITCH = 2182.1, GRASS = 2182.2;
  const GOLD = 2172, GOLDO = 2172.1;
  const QROSE = 2173, QMINT = 2173.1, QGEO = 2173.2, OPAL = 2173.3, DRGLASS = 2173.4, CHRYS = 2183, QCLR = 2183.1;
  const ROCK = 2174, TWIG = 2174.1, WOOD = 2174.2, MARBLE = 2174.3, PAVE = 2174.4, MROCK = 2184;
  const EGG = 2175, NACRE = 2175.2, ACORN = 2175.3, ACAP = 2175.4, PEARL = 2185, SILK = 2185.1;
  const LGOLD = 2176, LPINK = 2176.1, LMINT = 2176.2, LMOON = 2176.3, LLILAC = 2176.4;
  const AMBER = 2177, NECTAR = 2177.1, WATER = 2177.2, DEW = 2177.3;
  const CAP = 2178, CREAM = 2178.1, DOOR = 2178.2, WINDOW = 2178.3;
  const MOTHW = 2179, FUZZ = 2179.1, BFLYW = 2179.2, DRAGON = 2179.3;
  const RUBY = 2180;

  /* ======================= modelling helpers (model units = tiles; x east, y toward the viewer, z up) ======================= */
  // a frame whose z faces f (a flower's face), x as near the world's x as it can be
  const faceF = (B, p, f, s) => { f = vnrm(f); const x = vnrm(vsub([1, 0, 0], vmul(f, f[0]))), y = vcross(f, x); s = s || 1; return B.push(vmul(x, s), vmul(y, s), vmul(f, s), p); };
  // a frame turned half round x (its z hanging down): a bell, a cocoon, a drop's body
  const downF = (B, p, s) => { s = s || 1; return B.push([s, 0, 0], [0, -s, 0], [0, 0, -s], p); };
  const petalZ = (lift, cup, ruf) => (u, s, h) => lift * u * u + cup * s * s * h * (0.3 + 0.7 * u) + ruf * Math.sin(s * 6.5 + u * 9) * u * u * Math.abs(s * s * s) - 0.1 * (1 - Math.abs(s)) * h * u;
  const pointHW = u => Math.pow(Math.max(0, Math.sin(PI * Math.min(1, 0.02 + 0.98 * Math.pow(u, 0.72)))), 0.8);
  const strapHW = u => Math.pow(Math.max(0, Math.sin(PI * Math.min(1, 0.06 + 0.94 * u))), 0.35) * (1 - 0.55 * u * u);
  // a dew drop (its point up), a gold tendril curling in the plane facing the viewer, a little five-petalled flower facing f
  function drop(B, p, r, m, q) { B.sph(p, r, m || DEW, N(q, 8, 5)); B.tube(vadd(p, [0, 0, r * 0.55]), vadd(p, [0, 0, r * 2.1]), r * 0.62, r * 0.06, m || DEW, { seg: N(q, 7, 5), cap0: false, cap1: false }); }
  function tendril(B, p, a0, len, turns, r0, q, m, y) { const n = 18, st = len / n, P = [p.slice()]; let h = a0, x = p[0], z = p[2];
    for (let i = 1; i <= n; i++) { const u = i / n; h += Math.pow(u, 2.2) * turns * TAU * 3.2 / n; x += Math.cos(h) * st * (1 - u * 0.45); z += Math.sin(h) * st * (1 - u * 0.45); P.push([x, (y == null ? p[1] : y) + Math.sin(u * 3) * 0.01, z]); }
    stem(B, P, r0, r0 * 0.35, m || GOLD, N(q, 5, 4)); return P; }
  function flower5(B, p, r, m, q, f, ctr) { faceF(B, p, f || [0, 0.35, 0.94]); for (let i = 0; i < 5; i++) sheet(B, [0, 0, 0], i * TAU / 5 + 0.3, 0.3, r, r * 0.5, roundHW(0.55), (u, s, h) => 0.05 * s * s * r, m, N(q, 5, 3), N(q, 3, 2)); B.sph([0, 0, r * 0.14], r * 0.22, ctr || LGOLD, N(q, 6, 4)); B.pop(); }
  function leaf(B, p, ang, tilt, L, w, m, q, droop) { sheet(B, p, ang, tilt, L, w, leafHW, (u, s, h) => -(droop || 0.3) * u * u * L + 0.18 * s * s * h, m || LEAFV, N(q, 8, 4), N(q, 3, 2)); }
  // a long leaf arching out from p along the ground direction a: rising, then bending down past its start (len L, rise H, half width w)
  function archLeaf(B, p, a, L, H, w, m, q, tw) { const ca = Math.cos(a), sa = Math.sin(a), hw = u => Math.pow(Math.max(0, Math.sin(PI * Math.min(1, 0.06 + 0.92 * u))), 0.5) * (1 - 0.35 * u);
    B.surf((u, v) => { const sv = v * 2 - 1, r = L * u, z = H * (2.6 * u - 3.3 * u * u), ww = w * hw(u), lift = 0.25 * ww * sv * sv + (tw || 0) * sv * ww * u; return [p[0] + ca * r - sa * sv * ww, p[1] + sa * r + ca * sv * ww, p[2] + z + lift]; }, N(q, 12, 6), N(q, 4, 2), () => m || LEAFV, { e: (u, v) => Math.abs(v * 2 - 1), a: u => u }); }
  function moss(B, p, rx, ry, rz, q) { B.ell(p, [rx, ry, rz], MOSS, { seg: N(q, 14, 6), rings: N(q, 4, 2), th1: PI / 2 }); }
  // a rose facing f (radius s): three rings of cupped petals round a tight bud
  function rose(B, p, s, f, q) { faceF(B, p, f || [0, 0.4, 0.92], s); const lo = q < 0.8 || s < 0.1;
    for (const [n, tilt, L, w, a0] of [[5, 0.25, 1.0, 0.62, 0], [5, 0.75, 0.82, 0.55, 0.6], [4, 1.15, 0.62, 0.5, 0.2]]) for (let i = 0; i < n; i++) sheet(B, [0, 0, 0], a0 + i * TAU / n, tilt, L, w, roundHW(0.5), (u, s2, h) => 0.35 * u * u - 0.12 * (1 - Math.abs(s2)) * h, PROSE, lo ? 4 : 6, lo ? 2 : 3);
    B.ell([0, 0, 0.22], [0.26, 0.26, 0.3], PROSE, { seg: N(q, 8, 5), rings: N(q, 5, 3) }); B.pop(); }
  // a bell hanging at p (its top), s its size: the lathe opening downward, a light inside, five flared tips, a stamen and a drop
  const BELLP = [[0, 0.03], [0.04, 0.1], [0.12, 0.16], [0.24, 0.175], [0.33, 0.21], [0.39, 0.27], [0.41, 0.3]];
  function bell(B, p, s, q, m, lit) { downF(B, p, s); upLathe(B, BELLP, m || PBELL, { seg: N(q, 12, 6) }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3; sheet(B, [Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0.4], a, -0.75, 0.1, 0.075, roundHW(0.6), () => 0, m || PBELL, 3, 2); }
    B.sph([0, 0, 0.22], 0.1, lit || LLILAC, N(q, 7, 4)); B.tube([0, 0, 0.2], [0, 0, 0.47], 0.012, 0.01, LGOLD, { seg: 4 }); B.pop(); drop(B, vadd(p, [0, 0, -0.56 * s]), 0.04 * s * 1.6, DEW, q); }
  // a lotus (radius s) facing up: two rings of pointed petals, the golden seed pod
  function lotus(B, p, s, q) { B.at(p); for (const [n, tilt, L, w, a0] of [[9, 0.35, 1.0, 0.36, 0], [7, 0.85, 0.85, 0.34, 0.4], [5, 1.25, 0.62, 0.3, 0.1]]) for (let i = 0; i < n; i++) sheet(B, [0, 0, 0.02], a0 + i * TAU / n, tilt, L * s, w * s, pointHW, (u, s2, h) => 0.25 * u * u * s + 0.2 * s2 * s2 * h, PLOTUS, N(q, 7, 4), N(q, 3, 2));
    B.ell([0, 0, 0.2 * s], [0.2 * s, 0.2 * s, 0.1 * s], GOLDO, { seg: N(q, 10, 6), rings: N(q, 4, 2), th1: PI / 2, cap: true, capM: GOLDO }); B.tor([0, 0, 0.22 * s], 0.22 * s, 0.03 * s, LGOLD, { seg: N(q, 12, 6), rseg: 3 }); B.pop(); }
  // a lily (radius s) facing f: six pointed recurved petals, gold stamens
  function lily(B, p, s, q, f) { faceF(B, p, f || [0, 0.45, 0.9], s); for (let i = 0; i < 6; i++) sheet(B, [0, 0, 0], i * TAU / 6, 0.55, 1.0, 0.3, pointHW, (u, s2, h) => -0.25 * u * u + 0.15 * s2 * s2 * h, PLILY, N(q, 6, 4), 2);
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; B.tube([0, 0, 0.05], [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.45], 0.02, 0.015, LGOLD, { seg: 4 }); } B.pop(); }
  // a heart flower (a bleeding heart) hanging at p: two pink lobes, the white drop
  function heart(B, p, s, q) { for (const sd of [-1, 1]) B.ell(vadd(p, [sd * 0.04 * s, 0, -0.06 * s]), [0.055 * s, 0.045 * s, 0.065 * s], PHEART, { seg: N(q, 8, 5), rings: N(q, 5, 3) });
    B.ell(vadd(p, [0, 0, -0.13 * s]), [0.06 * s, 0.045 * s, 0.07 * s], PHEART, { seg: N(q, 8, 5), rings: N(q, 4, 3), th0: PI * 0.35 }); B.tube(vadd(p, [0, 0, -0.18 * s]), vadd(p, [0, 0, -0.26 * s]), 0.018 * s, 0.008 * s, PLILY, { seg: 4 }); drop(B, vadd(p, [0, 0, -0.3 * s]), 0.018 * s, DEW, q); }

  /* ======================= the twenty models ======================= */
  // 1 a giant moon orchid: a rosette of long variegated leaves, one great pearl-white flower facing you, a pink lip, a gold arc of pink buds
  function mMoonOrchid(q) { const B = GLM.builder(q); moss(B, [0, 0, 0], 0.46, 0.36, 0.12, q);
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.2, L = 0.78 + 0.18 * ((i * 7) % 3) / 2; archLeaf(B, [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.1], a, L, 0.75 + 0.15 * (i % 2), 0.17, LEAFV, q, i % 2 ? 0.2 : -0.2); }
    stem(B, bez([0, 0, 0.1], [0.02, 0, 0.6], [-0.02, 0.06, 0.95], [0, 0.1, 1.12], 6), 0.045, 0.035, STEMG, N(q, 6, 4));
    faceF(B, [0, 0.12, 1.18], [0.04, 0.78, 0.62], 1.35);
    for (const sd of [-1, 1]) sheet(B, [0, 0, 0], sd < 0 ? PI + 0.28 : -0.28, 0.12, 0.62, 0.3, roundHW(0.42), petalZ(0.18, 0.12, 0.06), PMOON, N(q, 14, 6), N(q, 7, 4));
    sheet(B, [0, 0, -0.02], -PI / 2, 0.1, 0.5, 0.15, roundHW(0.7), petalZ(0.12, 0.1, 0.02), PMOON, N(q, 10, 5), N(q, 4, 2));
    for (const sd of [-1, 1]) sheet(B, [0, 0, -0.02], PI / 2 + sd * 0.62, 0.08, 0.46, 0.13, roundHW(0.75), petalZ(0.12, 0.1, 0.02), PMOON, N(q, 10, 5), N(q, 4, 2));
    for (const sd of [-1, 1]) sheet(B, [sd * 0.02, 0.03, 0.06], PI / 2 + sd * 0.95, 0.35, 0.13, 0.08, roundHW(0.5), (u, s, h) => 0.2 * s * s * h, PBLUSH, 5, 3);
    B.along([0, 0.05, 0.05], [0, 0.85, 0.3]); B.lathe([[0, 0.04], [0.05, 0.08], [0.1, 0.11], [0.12, 0.1]], PBLUSH, { seg: N(q, 10, 6) }); B.pop();
    for (const sd of [-1, 1]) sheet(B, [0, 0.02, 0.02], PI / 2 + sd * 0.35, 0.2, 0.2, 0.09, roundHW(0.5), (u, s, h) => 0.15 * s * s * h, PBLUSH, 5, 3);
    B.ell([0, -0.03, 0.08], [0.05, 0.1, 0.04], PLILY, { seg: N(q, 8, 5), rings: N(q, 4, 3) }); B.sph([0, 0.07, 0.1], 0.035, LGOLD, 6); B.pop();
    // the gold arc of buds (behind the flower, over to the left)
    const P = bez([-0.08, -0.06, 0.5], [-0.15, -0.08, 1.95], [-0.8, -0.05, 2.0], [-0.95, 0.0, 1.45], 12); stem(B, P, 0.026, 0.012, GOLD, N(q, 5, 4));
    for (let k = 4; k <= 12; k += 2) { const b = P[k], L = 0.08 + (k % 4) * 0.02; B.tube(b, vadd(b, [0, 0.02, -L]), 0.008, 0.008, GOLD, { seg: 4 }); B.ell(vadd(b, [0, 0.02, -L - 0.07]), [0.045, 0.045, 0.075], PHEART, { seg: N(q, 8, 5), rings: N(q, 5, 3) }); drop(B, vadd(b, [0, 0.02, -L - 0.19]), 0.018, DEW, q); }
    tendril(B, [0.25, 0.05, 0.3], 0.4, 0.5, 1, 0.014, q);
    for (const [x, y, c] of [[-0.3, 0.25, PWILD], [0.25, 0.3, PBLUSH], [0.05, 0.36, PWILD], [-0.12, 0.32, PBLUSH], [0.36, 0.08, PWILD]]) flower5(B, [x, y, 0.1], 0.07, c, q);
    return { body: B.done() }; }
  // 2 a bellflower cluster: a pearl bulb, broad leaves, three arching stems of glowing lilac bells
  function mBell(q) { const B = GLM.builder(q); moss(B, [0, 0, 0], 0.38, 0.3, 0.06, q);
    upLathe(B, [[0, 0.02], [0.02, 0.17], [0.09, 0.25], [0.19, 0.27], [0.29, 0.22], [0.37, 0.12], [0.44, 0.05], [0.5, 0.04]], PEARL, { seg: N(q, 16, 8) });
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.4; leaf(B, [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.25], a, 0.7, 0.55 + (i % 2) * 0.1, 0.15, LEAFD, q, 0.7); }
    const S1 = bez([0, 0, 0.48], [0.02, 0, 1.15], [-0.32, 0.04, 1.65], [-0.58, 0.06, 1.38], 10), S2 = bez([0.02, 0, 0.48], [0.05, 0.02, 1.0], [0.38, 0.06, 1.42], [0.6, 0.08, 1.2], 10), S3 = bez([0, 0, 0.48], [0.05, 0.02, 1.4], [0.18, 0.06, 1.85], [0.3, 0.1, 1.68], 10);
    for (const S of [S1, S2, S3]) stem(B, S, 0.03, 0.02, STEMG, N(q, 5, 4));
    for (const [S, k, sz] of [[S1, 10, 1.0], [S1, 6, 0.85], [S2, 10, 1.0], [S2, 6, 0.8], [S3, 10, 0.95], [S3, 5, 0.75]]) { const b = S[k], hb = vadd(b, [0, 0.02, -0.06]); B.tube(b, hb, 0.012, 0.012, STEMG, { seg: 4 }); bell(B, hb, sz * 0.62, q); }
    leaf(B, S1[3], PI * 0.8, 0.3, 0.28, 0.08, LEAFD, q); leaf(B, S2[4], 0.2, 0.3, 0.26, 0.08, LEAFD, q);
    return { body: B.done() }; }
  // 3 a floating lotus bed: a mound of round pads over its own reflection, two lotuses, seed pods on stems, drips from the pads
  function mLotus(q) { const B = GLM.builder(q), W = GLM.builder(q);
    W.ell([0, 0.05, 0], [1.0, 0.8, 0.012], WATER, { seg: N(q, 26, 12), rings: N(q, 3, 2), th1: PI / 2 });
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.2; stem(B, [[Math.cos(a) * 0.3, Math.sin(a) * 0.22, 0.25], [Math.cos(a) * 0.4, Math.sin(a) * 0.32, 0.08], [Math.cos(a) * 0.45, Math.sin(a) * 0.35, -0.02]], 0.03, 0.02, STEMG, 5); }
    const pads = [[0, 0, 0.36, 0.36], [-0.48, 0.12, 0.24, 0.32], [0.5, 0.08, 0.26, 0.33], [-0.2, 0.42, 0.18, 0.3], [0.26, 0.44, 0.17, 0.3], [-0.3, -0.3, 0.26, 0.28], [0.32, -0.28, 0.27, 0.27], [0.72, 0.38, 0.08, 0.22], [-0.74, 0.4, 0.07, 0.22]];
    for (const [x, y, z, r] of pads) { const a0 = Math.atan2(y + 0.001, x + 0.001); B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, y, z]); B.ell([0, 0, 0], [r, r * 0.92, 0.03], PAD, { seg: N(q, 18, 8), rings: N(q, 3, 2), th1: PI / 2, ph0: a0 + 0.25, ph1: a0 + TAU - 0.12, cap: true, capM: PAD }); B.pop();
      B.tube([x, y, z], [x * 0.8, y * 0.8, z * 0.4], 0.02, 0.02, STEMG, { seg: 4 }); if (r < 0.3) drop(B, [x + r * 0.7 * Math.cos(a0), y + r * 0.6 * Math.sin(a0), z - 0.08], 0.022, DEW, q); }
    lotus(B, [0.05, 0.02, 0.42], 0.46, q); lotus(B, [0.5, 0.2, 0.34], 0.32, q);
    for (const [x, y, h] of [[-0.42, -0.05, 0.95], [0.32, -0.2, 0.82], [-0.25, -0.38, 0.7]]) { stem(B, bez([x * 0.6, y * 0.6, 0.3], [x * 0.8, y, 0.6], [x, y, h - 0.15], [x * 1.05, y, h], 5), 0.02, 0.018, STEMG, 4); B.at([x * 1.05, y, h]); upLathe(B, [[-0.02, 0.03], [0.04, 0.07], [0.1, 0.1], [0.13, 0.1], [0.13, 0.0]], GOLDO, { seg: N(q, 10, 6) }); B.pop(); }
    return { body: B.done(), water: W.done() }; }
  // 4 a crescent bed of glowing lilies: a crescent moon of woven gold lying like a cradle, moss inside, cream lilies, curling gold tips
  const CRES = { R: 0.9, cz: 0.97, t0: -2.15, t1: 1.62 };
  const cresAt = t => [CRES.R * Math.sin(t), 0, CRES.cz - CRES.R * Math.cos(t)], cresN = t => [Math.sin(t), 0, -Math.cos(t)];
  function mLily(q) { const B = GLM.builder(q), rel = t => t < 0 ? -t / -CRES.t0 : t / CRES.t1, th = t => 0.025 + 0.19 * Math.pow(Math.max(0, Math.cos(rel(t) * PI / 2)), 1.1), wd = t => 0.04 + 0.38 * Math.pow(Math.max(0, Math.cos(rel(t) * PI / 2)), 0.9);
    B.surf((u, v) => { const t = lerp(CRES.t0, CRES.t1, u), c = cresAt(t), n = cresN(t), ph = v * TAU, h = th(t), w = wd(t); return [c[0] + n[0] * h * Math.cos(ph), w * Math.sin(ph), c[2] + n[2] * h * Math.cos(ph)]; }, N(q, 36, 14), N(q, 10, 6), () => TWIG, { e: (u, v) => Math.abs(Math.cos(v * TAU)) });
    for (const sd of [-1, 1]) { const P = []; for (let i = 0; i <= 24; i++) { const t = lerp(CRES.t0 + 0.05, CRES.t1 - 0.05, i / 24), c = cresAt(t), n = cresN(t), h = th(t), w = wd(t); P.push([c[0] - n[0] * h * 0.25, sd * w * 0.98, c[2] - n[2] * h * 0.25]); } stem(B, P, 0.02, 0.02, GOLD, N(q, 5, 4)); }
    for (let i = 0; i < 9; i++) { const t = lerp(-0.85, 0.75, i / 8), c = cresAt(t), n = cresN(t); B.ell(vadd(c, vmul(n, -th(t) * 0.7)), [0.13, wd(t) * 0.7, 0.09], MOSS, { seg: N(q, 8, 5), rings: N(q, 3, 2), th1: PI / 2 }); }
    for (const [t, y, s, a] of [[-0.62, 0.05, 0.17, -0.4], [-0.3, -0.06, 0.19, -0.1], [0.02, 0.1, 0.21, 0], [0.34, -0.04, 0.18, 0.15], [0.6, 0.08, 0.16, 0.35], [-0.12, 0.2, 0.13, 0], [0.2, 0.22, 0.13, 0.1]]) { const c = cresAt(t), n = cresN(t), p = vadd(vadd(c, vmul(n, -th(t) - 0.06)), [0, y, 0.02]); lily(B, p, s, q, [Math.sin(a) * 0.6, 0.5, 0.75]); }
    for (let i = 0; i < 8; i++) { const t = lerp(-0.85, 0.85, i / 7), c = cresAt(t), n = cresN(t); leaf(B, vadd(c, vmul(n, -th(t) * 0.8)), (i % 2 ? 0.2 : PI - 0.2) + (i % 3) * 0.3, 0.35, 0.22, 0.06, LEAFD, q, 0.4); }
    for (const [t, sd] of [[CRES.t0, -1], [CRES.t1, 1]]) { const c = cresAt(t); const P = tendril(B, c, sd < 0 ? PI * 0.55 : PI * 0.45, 0.32, sd * -0.6, 0.02, q, GOLD, 0); drop(B, vadd(P[P.length - 1], [0, 0, -0.06]), 0.025, DEW, q); }
    for (const t of [-0.95, 0.85]) { const c = cresAt(t); stem(B, [vadd(c, [0, 0.25, 0]), vadd(c, [0.02, 0.32, -0.2]), vadd(c, [0, 0.3, -0.38])], 0.012, 0.008, STEMG, 4); drop(B, vadd(c, [0, 0.3, -0.42]), 0.02, DEW, q); }
    return { body: B.done() }; }
  // 5 a cascading wisteria trellis: two posts, a diagonal lattice, a leafy top and long violet racemes pouring down its sides
  function mWisteria(q) { const B = GLM.builder(q), X0 = 0.8, Z1 = 1.72;
    for (const sd of [-1, 1]) { B.tube([sd * X0, 0, 0.05], [sd * X0, 0, Z1 + 0.05], 0.05, 0.045, WOOD, { seg: N(q, 8, 5) }); B.tor([sd * X0, 0, 0.06], 0.07, 0.025, GOLD, { seg: N(q, 10, 6), rseg: 4 }); tendril(B, [sd * X0, 0.02, 0.06], sd < 0 ? PI : 0, 0.22, sd * 0.5, 0.016, q); }
    const segIn = (x0, z0, x1, z1) => { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, x = lerp(x0, x1, u), z = lerp(z0, z1, u); if (Math.abs(x) <= X0 - 0.03 && z >= 0.12 && z <= Z1 - 0.04) pts.push([x, 0, z]); } if (pts.length > 1) B.tube(pts[0], pts[pts.length - 1], 0.018, 0.018, WOOD, { seg: N(q, 5, 4) }); };
    for (let c = -2.4; c <= 2.4; c += 0.3) { segIn(-1, c - 1 + 0.9, 1, c + 1 + 0.9); segIn(-1, -c + 1 + 0.9, 1, -c - 1 + 0.9); }
    B.tube([-X0 - 0.1, 0, Z1], [X0 + 0.1, 0, Z1], 0.05, 0.05, WOOD, { seg: N(q, 8, 5) }); stem(B, bez([-X0 - 0.12, 0.02, Z1 + 0.05], [-0.4, 0.02, Z1 + 0.32], [0.4, 0.02, Z1 + 0.32], [X0 + 0.12, 0.02, Z1 + 0.05], 10), 0.03, 0.03, GOLDO, N(q, 5, 4));
    for (let i = 0; i < 16; i++) { const x = lerp(-0.95, 0.95, i / 15), a = (i % 2 ? 0.4 : PI - 0.4) + Math.sin(i * 2.3) * 0.5; leaf(B, [x, 0.04 * (i % 3) - 0.03, Z1 + 0.08 + 0.18 * Math.sin(i / 15 * PI)], a, 0.25, 0.3, 0.09, LEAFD, q, 0.45); }
    const RAC = [[-0.98, 0.06, 1.12], [-0.86, 0.12, 0.92], [-0.7, 0.14, 0.62], [-0.5, 0.16, 0.48], [-0.28, 0.18, 0.4], [-0.06, 0.18, 0.36], [0.16, 0.18, 0.42], [0.38, 0.16, 0.5], [0.6, 0.14, 0.7], [0.8, 0.12, 0.95], [0.98, 0.06, 1.1], [-0.92, -0.08, 0.8], [0.92, -0.08, 0.85], [-0.6, -0.06, 0.5], [0.6, -0.06, 0.55]];
    const nB = N(q, 9, 5);
    for (const [x, y, L] of RAC) { const top = [x, y, Z1 + 0.06 + 0.12 * Math.sin((x + 1) / 2 * PI)]; for (let k = 0; k < nB; k++) { const u = k / (nB - 1), r = 0.075 * (1 - u * 0.75) + 0.012; B.sph([x + Math.sin(k * 1.7 + x * 5) * 0.025 * (1 - u), y + Math.cos(k * 2.1) * 0.02, top[2] - L * u], r * 1.12, PWIST, N(q, 6, 4)); } }
    return { body: B.done() }; }
  // 6 a spiral bed of climbing roses: a paved path spiralling up a mossy mound, roses along its edge, one great rose on a curling stem
  function mRoses(q) { const B = GLM.builder(q), sp = u => ({ a: 0.4 + u * TAU * 1.55, r: 0.86 - 0.62 * u, z: 0.08 + 0.42 * u });
    moss(B, [0, 0, 0], 1.0, 0.82, 0.12, q); B.ell([0, 0, 0.1], [0.5, 0.42, 0.42], MOSS, { seg: N(q, 14, 6), rings: N(q, 5, 3), th1: PI / 2 });
    B.surf((u, v) => { const S = sp(u), rr = S.r + (v - 0.5) * 0.22; return [Math.cos(S.a) * rr, Math.sin(S.a) * rr * 0.86, S.z + 0.015 * Math.sin(v * PI)]; }, N(q, 44, 18), 2, () => PAVE, { e: (u, v) => Math.abs(v * 2 - 1) });
    B.surf((u, v) => { const S = sp(u), rr = S.r + 0.11; return [Math.cos(S.a) * rr, Math.sin(S.a) * rr * 0.86, S.z * (1 - v)]; }, N(q, 44, 18), 1, () => MROCK, { e: () => 0 });
    const nR = N(q, 22, 12); for (let i = 0; i < nR; i++) { const u = i / nR, S = sp(u), rr = S.r + 0.15, p = [Math.cos(S.a) * rr, Math.sin(S.a) * rr * 0.86, S.z + 0.06];
      B.ell(p, [0.08, 0.07, 0.06], LEAFD, { seg: N(q, 7, 4), rings: N(q, 3, 2), th1: PI * 0.6 }); rose(B, vadd(p, [0, 0.02, 0.05]), 0.065 + (i % 3) * 0.008, [Math.cos(S.a) * 0.5, 0.5 + Math.sin(S.a) * 0.3, 0.75], q); }
    for (const [x, y] of [[0.1, 0.12], [-0.12, 0.08], [0.02, -0.1]]) rose(B, [x, y, 0.5], 0.07, [x, 0.5, 0.8], q);
    const P = bez([0, 0, 0.45], [0.12, 0.05, 0.85], [-0.22, 0.02, 1.0], [0.0, 0.08, 1.32], 10); stem(B, P, 0.03, 0.022, STEMG, N(q, 5, 4)); for (const k of [3, 6]) leaf(B, P[k], k === 3 ? 0.3 : PI - 0.4, 0.3, 0.2, 0.07, LEAFD, q);
    rose(B, [0, 0.1, 1.36], 0.2, [0, 0.55, 0.83], q); return { body: B.done() }; }
  // 7 an arch of dangling bleeding hearts: two twisted vines rising into an arch, leaves, pink hearts hanging on threads
  function mHeartArch(q) { const B = GLM.builder(q), Xa = 0.82, Zs = 1.05, n = 30;
    const path = u => { const L1 = Zs, L2 = PI * Xa, T = 2 * L1 + L2, s = u * T; if (s < L1) return [-Xa, 0, s]; if (s < L1 + L2) { const a = PI - (s - L1) / Xa; return [Xa * Math.cos(a), 0, Zs + Xa * Math.sin(a)]; } return [Xa, 0, Zs - (s - L1 - L2)]; };
    for (const ph of [0, PI]) { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, c = path(u), tw = ph + u * TAU * 5; P.push([c[0] + Math.cos(tw) * 0.04, Math.sin(tw) * 0.04, c[2] + Math.cos(tw) * 0.01]); } stem(B, P, 0.042, 0.032, WOOD, N(q, 6, 4)); }
    for (let i = 2; i < n - 1; i += 2) { const c = path(i / n), a = (i % 4 ? 0.5 : PI - 0.5) + Math.sin(i) * 0.4; leaf(B, vadd(c, [0, 0.04, 0]), a, 0.4 + (i % 3) * 0.2, 0.2, 0.07, LEAFV, q, 0.35); if (i % 6 === 0) flower5(B, vadd(c, [0.03, 0.08, 0.03]), 0.05, PWILD, q); }
    const nH = N(q, 13, 8); for (let k = 0; k < nH; k++) { const a = lerp(PI * 0.92, PI * 0.08, k / (nH - 1)), c = [Xa * Math.cos(a) * 0.96, 0.03, Zs + Xa * Math.sin(a) * 0.96], L = 0.12 + ((k * 5) % 4) * 0.07; B.tube(c, vadd(c, [0, 0.01, -L]), 0.008, 0.008, STEMG, { seg: 4 }); heart(B, vadd(c, [0, 0.01, -L]), 0.95 + (k % 3) * 0.15, q); }
    for (const sd of [-1, 1]) { const c = path(sd < 0 ? 0.08 : 0.92); for (let j = 0; j < 3; j++) heart(B, vadd(c, [sd * 0.1, 0.06, 0.05 - j * 0.02]), 0.7, q); moss(B, [sd * Xa, 0, 0], 0.22, 0.18, 0.07, q); flower5(B, [sd * Xa + 0.12, 0.12, 0.05], 0.06, PWILD, q); flower5(B, [sd * Xa - 0.1, 0.14, 0.05], 0.05, PBLUSH, q); }
    return { body: B.done() }; }
  // 8 a fairy trumpet vine: a pearl bulb, a twisted stem, three flaring coral trumpets glowing gold in their throats, gold tendrils
  function trumpet(B, p, d, L, R, q) { B.along(p, d); B.lathe([[0, 0.03], [L * 0.35, 0.045], [L * 0.62, 0.09], [L * 0.82, R * 0.62], [L * 0.94, R * 0.92], [L * 1.0, R * 1.06], [L * 0.97, R * 1.14]], PTRUMP, { seg: N(q, 16, 8) }); B.sph([L * 0.55, 0, 0], 0.05, LGOLD, N(q, 6, 4)); B.pop(); }
  function mTrumpet(q) { const B = GLM.builder(q); moss(B, [0, 0, 0], 0.34, 0.28, 0.06, q);
    upLathe(B, [[0, 0.02], [0.02, 0.15], [0.09, 0.23], [0.18, 0.24], [0.28, 0.18], [0.36, 0.08], [0.42, 0.04]], PEARL, { seg: N(q, 14, 8) });
    for (const ph of [0, PI]) { const P = []; for (let i = 0; i <= 16; i++) { const u = i / 16, a = ph + u * TAU * 1.6; P.push([Math.cos(a) * 0.035 + Math.sin(u * 3) * 0.06, Math.sin(a) * 0.035, 0.38 + u * 1.12]); } stem(B, P, 0.032, 0.022, STEMG, N(q, 5, 4)); }
    for (const [z, a] of [[0.55, 0.3], [0.7, PI - 0.4], [1.05, 0.1], [1.2, PI - 0.1]]) leaf(B, [0, 0, z], a, 0.25, 0.32, 0.11, LEAFV, q, 0.3);
    trumpet(B, [0.08, 0.02, 1.46], [0.25, 0.4, 0.88], 0.58, 0.28, q); trumpet(B, [-0.04, 0.02, 1.0], [-0.86, 0.35, 0.36], 0.55, 0.25, q); trumpet(B, [0.05, 0.02, 0.78], [0.85, 0.38, 0.32], 0.5, 0.24, q);
    tendril(B, [0.05, 0, 1.3], 0.2, 0.42, 1, 0.014, q); tendril(B, [-0.05, 0, 0.62], PI - 0.3, 0.38, -1, 0.013, q); tendril(B, [0.04, 0, 0.5], 0.4, 0.32, 0.8, 0.012, q);
    for (const [x, z] of [[0.5, 1.6], [-0.55, 1.35], [0.62, 1.05]]) drop(B, [x, 0.05, z], 0.022, AMBER, q);
    return { body: B.done() }; }
  // 9 a star-shaped crystal geode: a five-pointed star of grey stone, gold along its edges, its face cut open on magenta crystals
  function starPts(R, r, n) { const P = []; for (let k = 0; k < n * 2; k++) { const a = PI / 2 + k * PI / n, rr = k % 2 ? r : R; P.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return P; }
  function mGeode(q) { const B = GLM.builder(q), R = 0.8, cz = 0.81 * R * 0.98;
    B.push([1, 0, 0], [0, 0.17, 0.985], [0, -0.985, 0.17], [0, 0, cz]);   // (the star stands up facing you, leaning back a little: local x right, y up, z away)
    B.prism(starPts(R, R * 0.5, 5), -0.24, 0.24, ROCK, { b: 0.06, backM: ROCK, sideM: ROCK });
    for (const [zz, kk] of [[-0.25, 0.975], [0.25, 0.975], [-0.25, 0.75]]) { const S = starPts(R * kk, R * 0.5 * kk, 5); for (let i = 0; i < S.length; i++) { const a = S[i], c2 = S[(i + 1) % S.length]; B.tube([a[0], a[1], zz], [c2[0], c2[1], zz], 0.016, 0.016, GOLD, { seg: 4, cap0: 'round', cap1: false }); } }
    B.prism(starPts(R * 0.72, R * 0.36, 5), -0.27, -0.2, QGEO, { b: 0.02, backM: QGEO, sideM: QGEO });
    const nC = N(q, 22, 12), Rr = rnd(9); for (let i = 0; i < nC; i++) { const a = Rr() * TAU, d = Math.sqrt(Rr()) * R * 0.42, p = [Math.cos(a) * d, Math.sin(a) * d, -0.26]; B.crystal(p, vadd(p, [(Rr() - 0.5) * 0.08, (Rr() - 0.5) * 0.08, -0.09 - Rr() * 0.12]), 0.035 + Rr() * 0.03, i % 3 ? QGEO : QROSE, { n: 5, seed: i }); }
    B.crystal([0, 0, -0.27], [0, 0, -0.5], 0.09, QROSE, { n: 6, seed: 3 }); B.pop();
    for (const [x, z, a] of [[-0.62, 0.12, PI * 0.7], [-0.5, 0.75, PI * 0.9], [0.55, 0.3, 0.3]]) { leaf(B, [x, 0.15, z], a, 0.2, 0.2, 0.08, LEAFV, q, 0.3); stem(B, [[x, 0.14, z], [x + 0.05, 0.18, z + 0.1], [x + 0.02, 0.16, z + 0.2]], 0.01, 0.008, STEMG, 4); }
    for (const [x, z, c] of [[-0.55, 0.15, PBLUSH], [-0.42, 0.08, PWILD], [0.48, 0.92, PBLUSH]]) flower5(B, [x, 0.22, z], 0.07, c, q, [0, 0.9, 0.4]);
    return { body: B.done() }; }
  // 10 a glowing quartz spire: a tall clear-mint crystal with a rose heart, a cluster at its foot, a flowering gold vine winding up it
  function mSpire(q) { const B = GLM.builder(q), G = GLM.builder(q);
    B.crystal([0, 0, 0.02], [0.02, 0, 1.25], 0.2, QROSE, { n: 6, belly: 0.72, base: 0.95, jit: 0.05, seed: 2 });
    G.crystal([0, 0, 0], [0.03, 0, 2.25], 0.3, QMINT, { n: 6, belly: 0.82, base: 0.95, jit: 0.035, seed: 1, rot: 0.26 });
    for (const [a, l, r, m] of [[PI * 0.85, 0.55, 0.1, QCLR], [PI * 0.55, 0.42, 0.08, QROSE], [0.25, 0.5, 0.09, QCLR], [-0.2, 0.36, 0.07, QROSE], [PI * 1.25, 0.38, 0.07, QCLR]]) { const p = [Math.cos(a) * 0.25, Math.sin(a) * 0.22, 0.02]; B.crystal(p, vadd(p, [Math.cos(a) * 0.22, Math.sin(a) * 0.15, l]), r, m, { n: 6, belly: 0.75, seed: a * 3 }); }
    moss(B, [0, 0, 0], 0.42, 0.34, 0.06, q);
    const P = []; for (let i = 0; i <= 30; i++) { const u = i / 30, a = -0.5 + u * TAU * 1.25, rr = 0.33 - 0.06 * u; P.push([Math.cos(a) * rr, Math.sin(a) * rr, 0.08 + u * 1.55]); } stem(B, P, 0.018, 0.012, GOLD, N(q, 5, 4));
    for (let i = 3; i < 30; i += 4) { const p = P[i]; if (p[1] < -0.05) continue; const a = Math.atan2(p[1], p[0]); if (i % 8 === 3) flower5(B, vadd(p, [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0]), 0.075, i % 16 === 3 ? PBLUSH : PWILD, q, [Math.cos(a) * 0.6, Math.max(0.3, Math.sin(a)), 0.5]); else leaf(B, p, a + 0.6, 0.3, 0.16, 0.06, LEAFV, q, 0.3); }
    const arm = tendril(B, P[24], 0.15, 0.32, 0.3, 0.012, q); drop(B, vadd(arm[arm.length - 1], [0, 0, -0.14]), 0.03, QROSE, q);
    return { body: B.done(), glass: G.done() }; }
  // 11 a crystal butterfly chrysalis (hangs; origin its hook on the branch): a leafy branch, a gold crown, a faceted green-glass drop
  // with a pink butterfly folded inside, a ruby at its tip
  function mChrys(q) { const B = GLM.builder(q), G = GLM.builder(q);
    const Pb = bez([-0.78, -0.05, 0.12], [-0.3, -0.04, 0.28], [0.3, -0.04, 0.2], [0.78, -0.02, 0.02], 10); stem(B, Pb, 0.04, 0.03, WOOD, N(q, 6, 4));
    sheet(B, Pb[2], PI + 0.3, -0.5, 0.62, 0.2, leafHW, (u, s, h) => -0.3 * u * u + 0.15 * s * s * h, LEAFV, N(q, 10, 5), N(q, 4, 2)); sheet(B, Pb[8], -0.25, -0.75, 0.7, 0.22, leafHW, (u, s, h) => -0.35 * u * u + 0.15 * s * s * h, LEAFV, N(q, 10, 5), N(q, 4, 2));
    for (const k of [3, 6, 7]) { const b = Pb[k], L = 0.12 + (k % 2) * 0.08; B.tube(b, vadd(b, [0.02, 0.02, -L]), 0.008, 0.008, STEMG, { seg: 4 }); bell(B, vadd(b, [0.02, 0.02, -L]), 0.22, q, PHEART, LPINK); }
    B.tube([0, -0.02, 0.17], [0, 0, -0.08], 0.018, 0.018, GOLD, { seg: 5 });
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; sheet(B, [Math.cos(a) * 0.04, Math.sin(a) * 0.04, -0.06], a, -0.75, 0.2, 0.09, roundHW(0.6), (u, s, h) => 0.05 * s * s, i % 2 ? PLILY : GOLD, N(q, 5, 3), 2); }
    B.sph([0, 0.12, -0.12], 0.04, RUBY, 6);
    downF(G, [0, 0, -0.16]); upLathe(G, [[0, 0.06], [0.1, 0.2], [0.28, 0.3], [0.52, 0.33], [0.78, 0.28], [0.98, 0.18], [1.12, 0.06], [1.17, 0.0]], CHRYS, { seg: 8 }); G.pop();
    // the butterfly inside (seen through the glass)
    faceF(B, [0, 0.02, -0.72], [0.15, 0.9, 0.3]); for (const sd of [-1, 1]) { sheet(B, [0, 0, 0], sd < 0 ? PI + 0.55 : -0.55, 0.2, 0.26, 0.13, roundHW(0.5), () => 0, BFLYW, N(q, 6, 4), 2); sheet(B, [0, 0, 0], sd < 0 ? PI - 0.6 : 0.6, 0.2, 0.2, 0.1, roundHW(0.5), () => 0, BFLYW, N(q, 6, 4), 2); }
    B.ell([0, 0, 0.01], [0.025, 0.13, 0.025], DRAGON, { seg: 6, rings: 4 }); B.pop();
    B.tube([0, 0, -1.3], [0, 0, -1.4], 0.03, 0.012, GOLD, { seg: 5 }); B.tor([0, 0, -1.31], 0.035, 0.012, GOLD, { seg: 8, rseg: 3 }); drop(B, [0, 0, -1.5], 0.05, RUBY, q);
    return { body: B.done(), glass: G.done() }; }
  // 12 a faceted crystal fountain: an opal shell basin on a gold foot, a marble column, a cup of petals, a flower at the top, water falling
  function mFountain(q) { const B = GLM.builder(q), W = GLM.builder(q);
    upLathe(B, [[0, 0.32], [0.05, 0.3], [0.12, 0.18], [0.16, 0.2]], GOLDO, { seg: N(q, 16, 8) });
    upLathe(B, [[0.15, 0.2], [0.2, 0.45], [0.3, 0.66], [0.4, 0.78], [0.44, 0.8], [0.42, 0.74], [0.33, 0.62]], OPAL, { seg: N(q, 24, 10) });
    const nP = N(q, 14, 8); for (let i = 0; i < nP; i++) { const a = i * TAU / nP; sheet(B, [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.4], a, 0.55, 0.2, 0.13, roundHW(0.6), (u, s, h) => 0.06 * s * s, OPAL, N(q, 5, 3), N(q, 3, 2)); }
    W.ell([0, 0, 0.4], [0.7, 0.7, 0.02], WATER, { seg: N(q, 22, 10), rings: N(q, 3, 2), th1: PI / 2 });
    B.tube([0, 0, 0.38], [0, 0, 1.08], 0.07, 0.06, MARBLE, { seg: N(q, 10, 6) }); for (const z of [0.42, 0.75, 1.05]) B.tor([0, 0, z], 0.075, 0.018, GOLD, { seg: N(q, 12, 6), rseg: 3 });
    const nM = N(q, 9, 6); for (let i = 0; i < nM; i++) { const a = i * TAU / nM; sheet(B, [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 1.06], a, 0.42, 0.44, 0.17, roundHW(0.5), petalZ(0.18, 0.15, 0.03), i % 2 ? PBLUSH : OPAL, N(q, 8, 4), N(q, 4, 2)); }
    W.ell([0, 0, 1.18], [0.3, 0.3, 0.015], WATER, { seg: N(q, 16, 8), rings: 2, th1: PI / 2 });
    B.tube([0, 0, 1.08], [0, 0, 1.5], 0.04, 0.035, MARBLE, { seg: N(q, 8, 5) }); B.tor([0, 0, 1.3], 0.045, 0.012, GOLD, { seg: 10, rseg: 3 });
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.25; sheet(B, [0, 0, 1.5], a, 0.6, 0.27, 0.12, roundHW(0.55), petalZ(0.12, 0.1, 0.02), i % 2 ? PMOON : PBLUSH, N(q, 7, 4), N(q, 3, 2)); }
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7; B.tube([0, 0, 1.52], [Math.cos(a) * 0.08, Math.sin(a) * 0.08, 1.72], 0.008, 0.006, GOLD, { seg: 4 }); B.sph([Math.cos(a) * 0.08, Math.sin(a) * 0.08, 1.73], 0.018, LGOLD, 5); }
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.6, r0 = 0.46, r1 = 0.66; stem(W, bez([Math.cos(a) * r0, Math.sin(a) * r0, 1.16], [Math.cos(a) * (r0 + 0.16), Math.sin(a) * (r0 + 0.16), 1.12], [Math.cos(a) * r1, Math.sin(a) * r1, 0.8], [Math.cos(a) * r1, Math.sin(a) * r1, 0.42], 8), 0.022, 0.03, WATER, N(q, 6, 4)); }
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.2; stem(W, bez([Math.cos(a) * 0.12, Math.sin(a) * 0.12, 1.62], [Math.cos(a) * 0.22, Math.sin(a) * 0.22, 1.62], [Math.cos(a) * 0.28, Math.sin(a) * 0.28, 1.4], [Math.cos(a) * 0.28, Math.sin(a) * 0.28, 1.2], 6), 0.014, 0.018, WATER, N(q, 5, 4)); }
    for (const a of [PI / 2, PI / 2 + 0.9, PI / 2 - 0.9]) { B.ell([Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.09], [0.045, 0.03, 0.06], RUBY, { seg: 6, rings: 4 }); B.tor([Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.09], 0.05, 0.01, GOLD, { seg: 8, rseg: 3 }); }
    for (const [x, z, c] of [[-0.12, 0.85, PBLUSH], [0.12, 0.62, PWILD]]) flower5(B, [x, 0.1, z], 0.06, c, q, [0, 0.9, 0.4]);
    return { body: B.done(), water: W.done() }; }
  // 13 a giant speckled fairy egg in a nest: a nest of woven twigs and grass, a cream egg spattered crimson and gold, gold filigree, rubies, flowers
  const EGGP = s => [[0, 0], [0.04, 0.24], [0.14, 0.4], [0.32, 0.5], [0.58, 0.53], [0.84, 0.48], [1.06, 0.36], [1.22, 0.2], [1.3, 0.06], [1.32, 0]].map(([z, r]) => [z * s, r * s]);
  const eggR = (s, z) => { const P = EGGP(s); for (let i = 0; i < P.length - 1; i++) if (z >= P[i][0] && z <= P[i + 1][0]) return lerp(P[i][1], P[i + 1][1], (z - P[i][0]) / (P[i + 1][0] - P[i][0] || 1)); return 0; };
  function mFairyEgg(q) { const B = GLM.builder(q), s = 1.0, z0 = 0.14;
    B.tor([0, 0, 0.2], 0.52, 0.17, TWIG, { seg: N(q, 22, 10), rseg: N(q, 7, 4) }); B.ell([0, 0, 0.1], [0.5, 0.45, 0.1], TWIG, { seg: N(q, 14, 6), rings: 3 });
    const Rr = rnd(13); for (let i = 0; i < N(q, 16, 8); i++) { const a = Rr() * TAU, b = a + 0.8 + Rr() * 0.8, r0 = 0.52 + (Rr() - 0.5) * 0.15, z1 = 0.1 + Rr() * 0.24; B.tube([Math.cos(a) * r0, Math.sin(a) * r0, z1], [Math.cos(b) * r0, Math.sin(b) * r0, 0.36 - z1 * 0.5], 0.018, 0.014, TWIG, { seg: 4, cap0: false, cap1: false }); }
    B.at([0, 0, z0]); upLathe(B, EGGP(s), EGG, { seg: N(q, 22, 10) }); B.pop();
    for (const ph of [0.3, 2.4, 4.4]) { const P = []; for (let i = 0; i <= 16; i++) { const u = i / 16, z = lerp(0.12, 1.15, u) * s, a = ph + Math.sin(u * 5 + ph) * 0.5 + u * 1.2, r = eggR(s, z) + 0.012; P.push([Math.cos(a) * r, Math.sin(a) * r, z0 + z]); } stem(B, P, 0.013, 0.01, GOLD, N(q, 4, 3)); const m = P[8]; B.sph(vadd(m, vmul(vnrm([m[0], m[1], 0]), 0.02)), 0.032, RUBY, 6); }
    for (let i = 0; i < N(q, 12, 6); i++) { const a = PI * 0.15 + i / 11 * PI * 0.7 + (i % 2) * PI, L = 0.32 + (i % 3) * 0.1; sheet(B, [Math.cos(a) * 0.55, Math.sin(a) * 0.5, 0.25], a + (i % 2 ? 0.3 : -0.3), 0.9, L, 0.035, u => 1 - u * 0.9, (u, s2, h) => -0.5 * u * u * L, GRASS, N(q, 6, 4), 2); }
    for (const [a, c] of [[PI * 0.35, PBLUSH], [PI * 0.62, PWILD], [PI * 0.85, PBLUSH], [PI * 0.12, PWILD], [PI * 1.1, PBLUSH]]) flower5(B, [Math.cos(a) * 0.6, Math.sin(a) * 0.55, 0.32], 0.08, c, q, [Math.cos(a) * 0.3, 0.6, 0.75]);
    for (const [x, h] of [[-0.6, 0.55], [0.62, 0.5]]) { stem(B, bez([x, 0.1, 0.25], [x, 0.12, 0.4], [x * 1.05, 0.12, h], [x * 1.1, 0.14, h + 0.05], 5), 0.01, 0.008, STEMG, 4); flower5(B, [x * 1.1, 0.16, h + 0.06], 0.045, PBLUSH, q, [0, 0.6, 0.8]); }
    return { body: B.done() }; }
  // 14 a translucent dragon egg: an egg of green glass on a mossy rock base, a small jade dragon curled asleep inside, light round it
  function mDragonEgg(q) { const B = GLM.builder(q), G = GLM.builder(q), s = 1.12, z0 = 0.2;
    const Rr = rnd(5); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + Rr() * 0.4, r = 0.4 + Rr() * 0.22; B.ell([Math.cos(a) * r, Math.sin(a) * r * 0.75, 0.06 + Rr() * 0.05], [0.18 + Rr() * 0.08, 0.14 + Rr() * 0.06, 0.12 + Rr() * 0.1], MROCK, { seg: N(q, 7, 5), rings: N(q, 4, 3) }); }
    B.ell([0, 0, 0.1], [0.42, 0.36, 0.12], MROCK, { seg: N(q, 10, 6), rings: 3, th1: PI / 2 });
    G.at([0, 0, z0]); upLathe(G, EGGP(s), DRGLASS, { seg: N(q, 22, 10) }); G.pop();
    // the dragon inside: a body curled round on itself, the head tucked on it, a folded wing, a tail tip
    B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0.02, z0 + 0.6]); B.tor([0, 0, 0], 0.24, 0.1, DRAGON, { seg: N(q, 16, 8), rseg: N(q, 7, 4), ph0: 0.4, ph1: 5.6 }); B.pop();
    B.sph([0.12, 0.08, z0 + 0.86], 0.12, DRAGON, N(q, 10, 6)); B.ell([0.24, 0.12, z0 + 0.82], [0.1, 0.06, 0.055], DRAGON, { seg: 8, rings: 4 });
    for (const sd of [-1, 1]) B.tube([0.06, 0.03 * sd + 0.02, z0 + 0.94], [-0.06, 0.05 * sd, z0 + 1.06], 0.022, 0.004, PLILY, { seg: 4 });
    sheet(B, [-0.08, -0.02, z0 + 0.78], PI * 0.75, 0.9, 0.42, 0.2, roundHW(0.5), (u, s2, h) => 0.05 * s2, DRAGON, N(q, 7, 4), N(q, 3, 2));
    B.tube([0.18, 0.05, z0 + 0.38], [0.32, 0.1, z0 + 0.48], 0.04, 0.008, DRAGON, { seg: 5 });
    B.sph([0, 0, z0 + 0.62], 0.06, LMINT, 6);
    for (const [x, y, c] of [[-0.5, 0.3, PBLUSH], [0.48, 0.32, PWILD], [0.58, 0.05, PBLUSH], [-0.3, 0.42, PWILD]]) flower5(B, [x, y, 0.18], 0.06, c, q);
    return { body: B.done(), glass: G.done() }; }
  // 15 a hanging moon-moth cocoon (hangs; origin its hook): a twig, silk threads, a silver spindle of silk, a pale green moon moth on it
  function mCocoon(q) { const B = GLM.builder(q);
    stem(B, bez([-0.62, -0.06, 0.06], [-0.2, -0.05, 0.14], [0.2, -0.05, 0.1], [0.62, -0.04, -0.02], 8), 0.035, 0.026, WOOD, N(q, 6, 4));
    for (const [x, a] of [[-0.45, PI + 0.4], [0.4, -0.5], [0.15, -0.2]]) leaf(B, [x, -0.04, 0.08], a, -0.3, 0.3, 0.1, LEAFV, q, 0.25);
    for (const x of [-0.08, 0, 0.07]) B.tube([x * 2.2, -0.04, 0.1], [x, 0, -0.18], 0.006, 0.006, SILK, { seg: 3, cap0: false, cap1: false });
    downF(B, [0, 0, -0.16]); upLathe(B, [[0, 0.02], [0.08, 0.13], [0.26, 0.23], [0.5, 0.27], [0.75, 0.23], [0.95, 0.13], [1.08, 0.04], [1.12, 0.0]], SILK, { seg: N(q, 16, 8) }); B.pop();
    faceF(B, [0.02, 0.27, -0.62], [0.05, 0.92, 0.38]);
    for (const sd of [-1, 1]) { sheet(B, [0, 0, 0], sd < 0 ? PI + 0.45 : -0.45, 0.25, 0.38, 0.16, roundHW(0.55), (u, s, h) => 0.04 * s * s, MOTHW, N(q, 8, 4), N(q, 3, 2));
      sheet(B, [0, 0.02, 0], PI / 2 + sd * 0.38, 0.2, 0.62, 0.15, u => Math.pow(Math.max(0, Math.sin(PI * Math.min(1, 0.05 + u * 1.2))), 0.6) * (u < 0.55 ? 1 : 0.35 + 0.3 * Math.cos((u - 0.55) * 6)), (u, s, h) => 0.04 * s * s, MOTHW, N(q, 10, 5), N(q, 3, 2)); }
    B.ell([0, 0.02, 0.03], [0.045, 0.14, 0.045], FUZZ, { seg: 8, rings: 5 }); B.sph([0, -0.12, 0.04], 0.045, FUZZ, 7);
    for (const sd of [-1, 1]) sheet(B, [sd * 0.02, -0.14, 0.05], -PI / 2 + sd * 0.45, 0.2, 0.16, 0.035, u => Math.sin(PI * Math.min(1, u + 0.1)), () => 0, FUZZ, 4, 2);
    B.pop();
    return { body: B.done() }; }
  // 16 a mushroom fairy cottage: a cream stalk-house with an arched door and two warm windows, a rose cap with cream spots, little mushrooms, a lantern
  function mCottage(q) { const B = GLM.builder(q); moss(B, [0, 0, 0], 0.62, 0.5, 0.07, q);
    upLathe(B, [[0, 0.44], [0.12, 0.46], [0.45, 0.43], [0.72, 0.39], [0.95, 0.36], [1.06, 0.35]], CREAM, { seg: N(q, 18, 8) });
    upLathe(B, [[1.02, 0.3], [1.03, 0.52], [1.02, 0.66], [1.0, 0.72], [1.07, 0.76], [1.22, 0.72], [1.42, 0.58], [1.6, 0.38], [1.7, 0.18], [1.73, 0.0]], CAP, { seg: N(q, 22, 10) });
    B.box([0, 0.44, 0.2], [0.13, 0.03, 0.2], 0.02, DOOR); B.ell([0, 0.44, 0.4], [0.13, 0.03, 0.12], DOOR, { seg: 10, rings: 4, th1: PI / 2 }); B.sph([0.07, 0.48, 0.22], 0.018, GOLD, 5);
    B.tor([0, 0.445, 0.27], 0.15, 0.018, WOOD, { seg: 14, rseg: 3, ph0: 0, ph1: PI }); B.tube([-0.15, 0.445, 0.0], [-0.15, 0.445, 0.27], 0.018, 0.018, WOOD, { seg: 4 }); B.tube([0.15, 0.445, 0.0], [0.15, 0.445, 0.27], 0.018, 0.018, WOOD, { seg: 4 });
    for (const [x, z, r] of [[-0.25, 0.62, 0.075], [0.26, 0.55, 0.07], [0.02, 0.78, 0.06]]) { const y = Math.sqrt(Math.max(0, 0.39 * 0.39 - x * x)) + 0.01; B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [x, y, z]); B.ell([0, 0, 0], [r, r * 1.2, 0.02], WINDOW, { seg: 10, rings: 3 }); B.tor([0, 0, 0], r * 1.05, 0.014, GOLDO, { seg: 12, rseg: 3 }); B.tube([-r, 0, 0.005], [r, 0, 0.005], 0.008, 0.008, GOLDO, { seg: 3 }); B.pop(); }
    B.tube([0.28, -0.22, 1.35], [0.32, -0.24, 1.78], 0.055, 0.045, CREAM, { seg: 8 }); B.ell([0.32, -0.24, 1.8], [0.075, 0.075, 0.035], CAP, { seg: 8, rings: 3 });
    for (const [x, y, h, r] of [[-0.55, 0.28, 0.22, 0.11], [-0.68, 0.05, 0.14, 0.08], [0.58, 0.3, 0.18, 0.1], [0.7, 0.08, 0.12, 0.07]]) { B.tube([x, y, 0], [x, y, h], r * 0.3, r * 0.26, CREAM, { seg: 6 }); B.ell([x, y, h], [r, r, r * 0.6], CAP, { seg: N(q, 10, 6), rings: N(q, 4, 3), th1: PI * 0.55, cap: true, capM: CREAM }); }
    for (const [x, y] of [[0, 0.62], [0.08, 0.8], [-0.04, 0.98]]) B.ell([x, y, 0.02], [0.11, 0.08, 0.03], MROCK, { seg: 8, rings: 3, th1: PI / 2 });
    B.tube([0.36, 0.52, 0], [0.36, 0.52, 0.42], 0.015, 0.015, WOOD, { seg: 4 }); B.sph([0.36, 0.52, 0.45], 0.045, LGOLD, 6); B.tor([0.36, 0.52, 0.48], 0.04, 0.01, GOLD, { seg: 8, rseg: 3 });
    for (const [x, c] of [[-0.3, PBLUSH], [-0.4, PWILD], [0.2, PWILD]]) flower5(B, [x, 0.5, 0.05], 0.055, c, q);
    return { body: B.done() }; }
  // 17 a hollow acorn lantern: a crook of living vine, a great acorn hanging from it, its shell pierced with glowing windows, its scaled cap
  function mAcorn(q) { const B = GLM.builder(q); moss(B, [-0.3, 0, 0], 0.34, 0.28, 0.06, q);
    const P = bez([-0.32, 0, 0.02], [-0.42, 0, 0.9], [-0.42, 0.02, 1.95], [0.15, 0.02, 1.88], 12); stem(B, P, 0.05, 0.03, WOOD, N(q, 7, 4)); tendril(B, P[12], 0.0, 0.18, -0.8, 0.026, q, WOOD, 0.02);
    for (const k of [3, 6, 9]) leaf(B, P[k], k % 2 ? PI - 0.3 : 0.4, 0.35, 0.24, 0.08, LEAFV, q, 0.35);
    B.tube([0.2, 0.02, 1.82], [0.2, 0.02, 1.6], 0.012, 0.012, GOLD, { seg: 4 }); B.tor([0.2, 0.02, 1.82], 0.03, 0.01, GOLD, { seg: 8, rseg: 3 });
    const cz = 1.18; B.at([0.2, 0.02, cz]);
    upLathe(B, [[-0.5, 0.0], [-0.47, 0.06], [-0.38, 0.17], [-0.22, 0.26], [-0.05, 0.3], [0.04, 0.3]], ACORN, { seg: N(q, 18, 8) });
    upLathe(B, [[0.02, 0.0], [0.02, 0.32], [0.08, 0.34], [0.17, 0.3], [0.25, 0.2], [0.3, 0.08], [0.32, 0.0]], ACAP, { seg: N(q, 18, 8) }); B.tube([0, 0, 0.3], [0.03, 0, 0.42], 0.03, 0.022, WOOD, { seg: 5 });
    for (const [a, z, r] of [[PI / 2, -0.18, 0.075], [PI / 2 - 0.8, -0.2, 0.06], [PI / 2 + 0.8, -0.2, 0.06], [PI / 2 - 0.4, -0.36, 0.045], [PI / 2 + 0.4, -0.36, 0.045]]) { const rr = 0.29 - (z < -0.3 ? 0.06 : 0); B.push([-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [Math.cos(a), Math.sin(a), 0], [Math.cos(a) * rr, Math.sin(a) * rr, z]); B.ell([0, 0, 0], [r, r * 1.3, 0.025], LGOLD, { seg: 10, rings: 3 }); B.tor([0, 0, 0.005], r * 1.08, 0.012, GOLDO, { seg: 10, rseg: 3 }); B.pop(); }
    B.pop();
    for (const [x, c] of [[-0.1, PBLUSH], [-0.5, PWILD], [-0.22, PWILD]]) flower5(B, [x, 0.2, 0.05], 0.055, c, q);
    return { body: B.done() }; }
  // 18 a curling fern cradle: a cradle of moss and fallen petals between four great fronds curling over it, a little pillow of pollen light
  function frondPath(p0, sd, H, curl) { const P = []; let x = p0[0], z = p0[2], h = PI / 2 + sd * 0.12; const n = 24, st = H / n; for (let i = 0; i <= n; i++) { P.push([x, p0[1], z]); const u = i / n; h += sd * (0.55 + 6.2 * curl * u * u * u) * st; x += Math.cos(h) * st * (1 - u * 0.5); z += Math.sin(h) * st * (1 - u * 0.5); } return P; }
  function mFern(q) { const B = GLM.builder(q);
    B.ell([0, 0, 0.1], [0.62, 0.34, 0.16], MOSS, { seg: N(q, 16, 8), rings: N(q, 5, 3), th1: PI / 2 }); for (const sd of [-1, 1]) B.ell([sd * 0.5, 0, 0.12], [0.2, 0.3, 0.2], MOSS, { seg: N(q, 10, 6), rings: N(q, 4, 3), th1: PI / 2 });
    const Rr = rnd(21); for (let i = 0; i < N(q, 14, 7); i++) { const x = (Rr() - 0.5) * 0.8, y = (Rr() - 0.5) * 0.4, a = Rr() * TAU; sheet(B, [x, y, 0.255], a, 0.05, 0.09, 0.05, roundHW(0.6), () => 0, Rr() < 0.5 ? PBLUSH : PWILD, 3, 2); }
    B.ell([-0.26, 0.04, 0.3], [0.13, 0.09, 0.06], LGOLD, { seg: 10, rings: 4 });
    for (const [sd, y, H, c] of [[-1, -0.08, 1.75, 1.0], [-1, 0.12, 1.4, 0.95], [1, -0.1, 1.8, 1.05], [1, 0.1, 1.45, 0.9]]) { const P = frondPath([sd * 0.58, y, 0.12], sd, H, c); stem(B, P, 0.025, 0.012, FROND, N(q, 5, 4));
      for (let i = 1; i < P.length - 4; i++) { const u = i / P.length, d = vsub(P[i + 1], P[i]), A = Math.atan2(d[2], d[0]), L = 0.2 * (1 - u * 0.6); for (const s2 of [-1, 1]) { const vx = -Math.sin(A) * s2, vz = Math.cos(A) * s2; sheet(B, P[i], vx >= 0 ? 0.35 : PI - 0.35, Math.atan2(vz, Math.abs(vx)), L, 0.035, u2 => Math.sin(PI * Math.min(1, u2 + 0.1)) * (1 - u2 * 0.5), (u2, s3, h) => -0.08 * u2 * u2, FROND, N(q, 4, 3), 2); } }
      const e = P[P.length - 1]; B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], e); B.tor([sd * 0.04, 0, 0], 0.05, 0.02, FROND, { seg: N(q, 10, 6), rseg: 4, ph0: 0, ph1: PI * 1.6 }); B.pop(); }
    for (const [x, c] of [[0.18, PBLUSH], [0.32, PWILD], [-0.05, PWILD]]) flower5(B, [x, 0.22, 0.26], 0.05, c, q);
    return { body: B.done() }; }
  // 19 an amber-filled pitcher plant: a tall green pitcher veined red, its rim a red-gold peristome, its lid leaf, honey amber inside, a small sister pitcher
  const PITP = [[0, 0.1], [0.08, 0.19], [0.3, 0.27], [0.58, 0.27], [0.84, 0.21], [1.02, 0.17], [1.16, 0.19], [1.24, 0.23]];
  function pitcher(B, A, p, s, q) { B.push([s, 0, 0], [0, s, 0], [0, 0, s], p); upLathe(B, PITP, PITCH, { seg: N(q, 18, 8) }); B.tor([0, 0, 1.24], 0.23, 0.035, GOLDO, { seg: N(q, 18, 8), rseg: 4 });
    sheet(B, [0, -0.2, 1.26], -PI / 2, 0.55, 0.3, 0.17, roundHW(0.5), (u, s2, h) => -0.1 * u * u + 0.1 * s2 * s2 * h, PITCH, N(q, 7, 4), N(q, 3, 2));
    B.surf((u, v) => [0.02 * Math.sin(u * PI), 0.27 + 0.06 * Math.sin(v * PI), lerp(0.25, 0.95, u)], N(q, 8, 4), 2, () => PITCH, { e: (u, v) => Math.abs(v * 2 - 1) }); B.pop();
    A.push([s, 0, 0], [0, s, 0], [0, 0, s], p); A.ell([0, 0, 1.16], [0.2, 0.2, 0.02], AMBER, { seg: N(q, 16, 8), rings: 2, th1: PI / 2 }); A.pop(); }
  function mPitcher(q) { const B = GLM.builder(q), A = GLM.builder(q); moss(B, [0, 0, 0], 0.5, 0.4, 0.07, q);
    pitcher(B, A, [0.02, 0, 0.02], 1.3, q); pitcher(B, A, [0.46, 0.18, 0.02], 0.62, q);
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.5; leaf(B, [Math.cos(a) * 0.15, Math.sin(a) * 0.12, 0.08], a, 0.3, 0.42, 0.12, LEAFV, q, 0.4); }
    stem(B, bez([0.3, 0.05, 0.15], [0.42, 0.1, 0.5], [0.3, 0.2, 0.6], [0.45, 0.18, 0.62], 6), 0.012, 0.01, STEMG, 4);
    for (const [x, y, z] of [[0.3, 0.12, 1.4], [-0.2, 0.25, 1.2], [0.25, 0.3, 0.85]]) drop(B, [x, y, z], 0.03, AMBER, q);
    return { body: B.done(), amber: A.done() }; }
  // 20 a conch-shaped nectar vessel: a great pearl-pink conch lying on its side on moss, knobbed whorls, its flared lip brimming with glowing nectar, a pearl
  function mConch(q) { const B = GLM.builder(q), A = GLM.builder(q); moss(B, [0, 0, 0], 0.85, 0.5, 0.07, q);
    const PR = [[0, 0], [0.05, 0.035], [0.08, 0.03], [0.13, 0.075], [0.17, 0.065], [0.24, 0.12], [0.29, 0.11], [0.37, 0.18], [0.44, 0.17], [0.54, 0.28], [0.72, 0.4], [0.9, 0.43], [1.05, 0.39], [1.2, 0.27], [1.32, 0.12], [1.38, 0.0]];
    B.along([-0.78, -0.05, 0.42], [1, 0.05, -0.22]); B.lathe(PR, NACRE, { seg: N(q, 22, 10) });
    for (let i = 0; i < 8; i++) { const x = 0.56 + i * 0.04, a = PI * 0.15 + i * PI * 0.25, r = 0.3 + i * 0.012; B.spike([x, Math.cos(a) * r, Math.sin(a) * r], [x - 0.05, Math.cos(a) * (r + 0.13), Math.sin(a) * (r + 0.13)], 0.05, NACRE, { seg: 5 }); }
    for (const [x, r] of [[0.37, 0.185], [0.54, 0.285]]) { B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [x, 0, 0]); B.tor([0, 0, 0], r, 0.016, GOLD, { seg: N(q, 16, 8), rseg: 3 }); B.pop(); }
    B.pop();
    // the aperture: a long opening along the body's top-front surface, the flared pink lip round it, nectar brimming in it
    const AX = vnrm([1, 0.05, -0.22]), O = [-0.78, -0.05, 0.42], NN = vnrm([0, 0.62, 0.78]), prR = x => { for (let i = 0; i < PR.length - 1; i++) if (x >= PR[i][0] && x <= PR[i + 1][0]) return lerp(PR[i][1], PR[i + 1][1], (x - PR[i][0]) / (PR[i + 1][0] - PR[i][0] || 1)); return 0; };
    const ap = u => { const x = lerp(0.5, 1.22, u); return vadd(vadd(O, vmul(AX, x)), vmul(NN, prR(x) * 1.0 + 0.03)); };
    B.surf((u, v) => { const c = ap(u), w = 0.05 + 0.2 * Math.sin(PI * Math.min(1, u * 1.08)), sv = (v - 0.5) * 2; return vadd(c, [0, sv * w * 0.7, Math.abs(sv) * w * 0.7 + 0.02]); }, N(q, 14, 8), N(q, 6, 4), () => NACRE, { e: (u, v) => Math.abs(v * 2 - 1) });
    A.surf((u, v) => { const c = ap(u), w = 0.04 + 0.17 * Math.sin(PI * Math.min(1, u * 1.08)), sv = (v - 0.5) * 2; return vadd(c, [0, sv * w * 0.62, Math.abs(sv) * w * 0.45 + 0.07]); }, N(q, 12, 6), N(q, 4, 3), () => NECTAR, { e: (u, v) => Math.abs(v * 2 - 1) });
    stem(B, [0, 0.2, 0.4, 0.6, 0.8, 1].map(u => vadd(ap(u), [0, 0.06 + 0.16 * Math.sin(PI * Math.min(1, u * 1.08)), 0.1 * Math.sin(PI * Math.min(1, u * 1.08)) + 0.03])), 0.014, 0.012, GOLD, 4);
    for (const [x, z] of [[0.56, 0.32], [0.62, 0.18], [0.66, 0.06]]) drop(B, [x, 0.34, z], 0.028, NECTAR, q);
    B.sph([0.78, 0.42, 0.1], 0.09, PEARL, N(q, 12, 6)); B.tor([0.78, 0.42, 0.03], 0.1, 0.012, GOLD, { seg: 12, rseg: 3 });
    for (const [x, y, c] of [[-0.62, 0.3, PBLUSH], [-0.42, 0.38, PWILD], [0.35, 0.45, PBLUSH]]) flower5(B, [x, y, 0.06], 0.055, c, q);
    return { body: B.done(), nectar: A.done() }; }

  /* ======================= the types: picture, mode, break, numbers ======================= */
  // mode: 'up' stands on a root's edge, rising over the gap beyond; 'any' any edge; 'water' floats at the lagoon's border; 'hang'
  // hangs from an edge over the gap below it; fx: how it breaks; n: how many on the map; hp: blows (as Rift 12: the tall ones 3);
  // stump: the share of its picture left standing ('top' for the hanging ones); h: its height (tiles, for the 2D fallback and its body)
  const COL = { pearl: '#FFF4FA', blush: '#FFB8D2', pink: '#FF7EB8', lilac: '#B8A8FF', lotus: '#FFC2DA', rose: '#E8304A', heart: '#FF6E9E', coral: '#FF9A5A', wist: '#B07CE8', cream: '#FFF2D8', gold: '#FFD86A', mint: '#9CFFD0', magenta: '#E040B0', green: '#7FD08A', amber: '#FFB84A', nectar: '#FF9AC0', silk: '#E8F0FF', moon: '#C8F0D8' };
  const TYPES = [
    { id: 'moonorchid', sc: 1.28, name: 'giant moon orchid', build: mMoonOrchid, mode: 'up', n: 4, hp: 2, el: 'leaf', fx: 'bloom', stump: 0.3, h: 1.9, w: 1.7, cols: [COL.pearl, COL.blush, '#D8E8FF', COL.pink], pollen: COL.gold, glow: COL.pearl, halo: [[[0, 0.12, 1.18], 0.7, '#FFF0FA', 0.16]] },
    { id: 'bellflower', sc: 1.1, name: 'bellflower cluster', build: mBell, mode: 'up', n: 4, hp: 2, el: 'leaf', fx: 'bloom', stump: 0.32, h: 1.8, w: 1.4, cols: [COL.lilac, '#8E88F0', '#E8E0FF'], pollen: '#E8DCFF', glow: COL.lilac, halo: [[[-0.58, 0.06, 1.25], 0.28, '#D8C8FF', 0.4], [[0.6, 0.08, 1.07], 0.28, '#D8C8FF', 0.4], [[0.3, 0.1, 1.55], 0.28, '#D8C8FF', 0.4]] },
    { id: 'lotusbed', sc: 1.1, name: 'floating lotus bed', build: mLotus, mode: 'water', n: 4, hp: 2, el: 'bubble', fx: 'bloom', stump: 0.35, h: 1.0, w: 2.0, cols: [COL.lotus, '#FF9AC4', COL.pearl], pollen: COL.gold, glow: COL.lotus, splash: true, parts: ['water:0.55', 'body'] },
    { id: 'lilybed', sc: 1.08, name: 'crescent bed of glowing lilies', build: mLily, mode: 'any', n: 4, hp: 2, el: 'leaf', fx: 'bloom', stump: 0.45, h: 1.5, w: 2.0, cols: [COL.cream, '#FFFFFF', '#FFE9A8'], pollen: COL.gold, glow: '#FFF4C8', halo: [[[0, 0.1, 0.4], 0.9, '#FFF0B8', 0.2]] },
    { id: 'wisteria', sc: 1.12, name: 'cascading wisteria trellis', build: mWisteria, mode: 'up', n: 3, hp: 3, el: 'leaf', fx: 'bloom', chunks: 3, stump: 0.2, h: 2.2, w: 2.1, cols: [COL.wist, '#D0A8FF', '#8E5ED6'], pollen: '#F0E0FF', glow: COL.wist },
    { id: 'rosespiral', sc: 1.08, name: 'spiral bed of climbing roses', build: mRoses, mode: 'any', n: 4, hp: 2, el: 'leaf', fx: 'bloom', stump: 0.38, h: 1.6, w: 2.0, cols: [COL.rose, '#FF5A6E', '#B01830'], pollen: COL.gold, glow: '#FF8A9A' },
    { id: 'heartarch', sc: 1.12, name: 'arch of dangling bleeding hearts', build: mHeartArch, mode: 'up', n: 3, hp: 3, el: 'leaf', fx: 'bloom', chunks: 3, stump: 0.18, h: 2.0, w: 1.9, cols: [COL.heart, '#FFB0C8', '#FFFFFF'], pollen: COL.blush, glow: COL.heart },
    { id: 'trumpetvine', sc: 1.12, name: 'fairy trumpet vine', build: mTrumpet, mode: 'up', n: 4, hp: 2, el: 'leaf', fx: 'bloom', stump: 0.3, h: 1.95, w: 1.7, cols: [COL.coral, '#FFC27A', '#FF7A5A'], pollen: COL.gold, glow: '#FFC890', halo: [[[0.2, 0.25, 1.7], 0.32, '#FFE0A0', 0.3], [[-0.45, 0.2, 1.15], 0.28, '#FFE0A0', 0.3], [[0.45, 0.22, 0.9], 0.26, '#FFE0A0', 0.3]] },
    { id: 'stargeode', sc: 1.08, name: 'star-shaped crystal geode', build: mGeode, mode: 'any', n: 2, hp: 3, el: 'prism', fx: 'crystal', chunks: 6, stump: 0.22, h: 1.45, w: 1.7, cols: [COL.magenta, '#FF8AD8', '#B040E0'], glow: COL.magenta, halo: [[[0, 0.3, 0.75], 0.75, '#FF60C8', 0.22]] },
    { id: 'quartzspire', sc: 1.15, name: 'glowing quartz spire', build: mSpire, mode: 'up', n: 3, hp: 3, el: 'prism', fx: 'crystal', chunks: 6, stump: 0.2, h: 2.3, w: 1.1, cols: [COL.mint, '#FFC8E0', '#FFFFFF'], glow: COL.mint, parts: ['body', 'glass:0.82'], halo: [[[0, 0, 1.2], 0.7, '#B8FFE0', 0.2], [[0, 0, 0.5], 0.4, '#FFB8D8', 0.25]] },
    { id: 'chrysalis', sc: 1.05, name: 'crystal butterfly chrysalis', build: mChrys, mode: 'hang', n: 2, hp: 2, el: 'prism', fx: 'crystal', chunks: 5, stump: 0.24, h: 1.6, w: 1.6, cols: ['#A8F0C8', '#FFB8D8', '#FFFFFF'], glow: '#B8FFD8', parts: ['body', 'glass:0.62'], anchor: 'hook', moth: '#FF9AC8', halo: [[[0, 0, -0.72], 0.5, '#C8FFE0', 0.22]] },
    { id: 'fountain', sc: 1.12, name: 'faceted crystal fountain', build: mFountain, mode: 'up', n: 2, hp: 3, el: 'prism', fx: 'crystal', chunks: 6, stump: 0.18, h: 1.85, w: 1.8, cols: ['#F0F8FF', '#FFD0E8', '#B8F0FF'], glow: '#D8F4FF', splash: true, parts: ['body', 'water:0.6'] },
    { id: 'fairyegg', sc: 1.22, name: 'giant speckled fairy egg', build: mFairyEgg, mode: 'any', n: 2, hp: 3, el: 'gold', fx: 'egg', stump: 0.27, h: 1.55, w: 1.5, cols: ['#FFF4E8', '#E8406E', COL.gold], glow: '#FFF0D0', egg: [0, 0.14, 1.32] },
    { id: 'dragonegg', sc: 1.15, name: 'translucent dragon egg', build: mDragonEgg, mode: 'any', n: 2, hp: 3, el: 'prism', fx: 'egg', stump: 0.2, h: 1.75, w: 1.4, cols: ['#8CF0C8', '#C8FFE8', '#4AD0A0'], glow: '#A8FFD8', parts: ['body', 'glass:0.6'], egg: [0, 0.2, 1.48], spirit: '#B8FFE0', halo: [[[0, 0, 0.82], 0.7, '#9CFFD0', 0.26]] },
    { id: 'mothcocoon', sc: 1.05, name: 'hanging moon-moth cocoon', build: mCocoon, mode: 'hang', n: 2, hp: 2, el: 'shadow', fx: 'silk', stump: 0.16, h: 1.3, w: 1.3, cols: [COL.silk, '#C8D8F0', '#FFFFFF'], glow: COL.moon, anchor: 'hook', moth: '#C8F8D0', halo: [[[0.02, 0.27, -0.62], 0.45, '#D8FFE8', 0.22]] },
    { id: 'mushcottage', sc: 1.22, name: 'mushroom fairy cottage', build: mCottage, mode: 'up', n: 2, hp: 3, el: 'gold', fx: 'house', chunks: 5, stump: 0.28, h: 1.8, w: 1.6, cols: ['#FF7A9A', '#FFE8D8', '#FFF4EE'], pollen: '#FFB8D8', glow: '#FFD890', halo: [[[0, 0.42, 0.65], 0.45, '#FFC870', 0.28], [[0.36, 0.52, 0.45], 0.2, '#FFD890', 0.4]] },
    { id: 'acornlantern', sc: 1.12, name: 'hollow acorn lantern', build: mAcorn, mode: 'up', n: 3, hp: 2, el: 'fire', fx: 'egg', stump: 0.55, h: 2.0, w: 1.1, cols: ['#C88848', '#8A5A30', '#FFD890'], glow: '#FFC860', egg: [0.2, 0.68, 1.5], fireflies: true, halo: [[[0.2, 0.15, 1.0], 0.55, '#FFC860', 0.32]] },
    { id: 'ferncradle', sc: 1.1, name: 'curling fern cradle', build: mFern, mode: 'any', n: 3, hp: 2, el: 'leaf', fx: 'bloom', stump: 0.3, h: 1.25, w: 1.6, cols: ['#7FD08A', COL.blush, '#4EA85A'], pollen: COL.gold, glow: '#FFE9A8', leafy: true, halo: [[[-0.26, 0.04, 0.32], 0.3, '#FFE9A8', 0.4]] },
    { id: 'pitcher', sc: 1.12, name: 'amber-filled pitcher plant', build: mPitcher, mode: 'any', n: 3, hp: 2, el: 'fire', fx: 'liquid', chunks: 4, stump: 0.3, h: 1.75, w: 1.3, cols: [COL.amber, '#FFE2A0', '#6EA850'], glow: COL.amber, parts: ['body', 'amber:0.75'], halo: [[[0, 0.1, 1.55], 0.4, '#FFC860', 0.3]] },
    { id: 'conch', sc: 1.12, name: 'conch-shaped nectar vessel', build: mConch, mode: 'any', n: 2, hp: 2, el: 'bubble', fx: 'liquid', chunks: 4, stump: 0.3, h: 1.0, w: 2.0, cols: ['#FFC870', COL.nectar, '#FFE9A8'], glow: '#FFC890', parts: ['body', 'nectar:0.85'], halo: [[[0.13, 0.28, 0.6], 0.42, '#FFC890', 0.4], [[0.13, 0.28, 0.6], 0.16, '#FFFFFF', 0.3]] },
  ];
  const BY = {}; for (const t of TYPES) BY[t.id] = t;

  /* ======================= the pictures: one per type and zoom ======================= */
  const DEF = {}; for (const t of TYPES) { const G = model('lp_' + t.id, t.build), parts = (t.parts || ['body']).map(s => { const [part, al] = s.split(':'); return { part, o: [0, 0, 0], R: K.I3(), alpha: al ? +al : 1, outline: al ? false : undefined, glow: 0 }; });
    DEF[t.id] = { G, parts: () => parts, an: { foot: [0, 0, 0] }, halo: t.halo ? () => t.halo : null }; }
  /* the 2D pictures (no WebGL): the same shapes, flat (units: tiles; the foot / hook at (0, 0), y down the screen) */
  const gr2 = (g, x0, y0, x1, y1, a, b) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const ink = (g, w) => { g.strokeStyle = 'rgba(30,24,40,.55)'; g.lineWidth = w || 0.025; g.stroke(); };
  const fPet = (g, x, y, a, L, w, c) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.3, -w, L, -w * 0.8, L, 0); g.bezierCurveTo(L, w * 0.8, L * 0.3, w, 0, 0); g.fillStyle = c; g.fill(); ink(g, 0.015); g.restore(); };
  const fLeaf = (g, x, y, a, L, w, c) => fPet(g, x, y, a, L, w, c || '#4E9A5A');
  const fBloom = (g, x, y, r, c) => { for (let i = 0; i < 5; i++) fPet(g, x, y, i * TAU / 5, r, r * 0.45, c); g.fillStyle = COL.gold; ellP(g, x, y, r * 0.25, r * 0.25); g.fill(); };
  const fGlow = (g, x, y, r, c, a) => { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(glowS(c), x - r, y - r, r * 2, r * 2); g.restore(); };
  const fStem = (g, pts, w, c) => { g.strokeStyle = c || '#4E8A3A'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  const fMoss = (g, rx) => { g.fillStyle = '#5E9A4A'; ellP(g, 0, 0, rx, rx * 0.35); g.fill(); };
  const fEgg = (g, x, y, rx, ry, c0, c1) => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rx * 1.35, y, x + rx * 0.9, y - ry * 1.3, x, y - ry * 1.32); g.bezierCurveTo(x - rx * 0.9, y - ry * 1.3, x - rx * 1.35, y, x, y); g.fillStyle = gr2(g, x - rx, y - ry, x + rx, y, c0, c1); g.fill(); ink(g, 0.025); };
  const FLAT = {
    moonorchid: g => { fMoss(g, 0.45); for (let i = 0; i < 8; i++) fLeaf(g, 0, -0.05, PI + 0.2 + i * (PI - 0.4) / 7, 0.85, 0.11, i % 2 ? '#5EAE6A' : '#7AC080'); fStem(g, [[0, 0], [0, -0.9]], 0.04); fStem(g, [[-0.05, -0.4], [-0.15, -1.5], [-0.6, -1.5], [-0.74, -1.15]], 0.025, '#E8C060'); for (let k = 0; k < 4; k++) { g.fillStyle = COL.heart; ellP(g, -0.3 - k * 0.12, -1.38 + k * 0.08, 0.04, 0.06); g.fill(); }
      for (const a of [-0.35, PI + 0.35]) fPet(g, 0, -1.05, a, 0.6, 0.27, '#FFF4FA'); fPet(g, 0, -1.05, -PI / 2, 0.45, 0.13, '#FFF0F8'); for (const a of [PI / 2 - 0.6, PI / 2 + 0.6]) fPet(g, 0, -1.05, a, 0.42, 0.11, '#FFF0F8'); g.fillStyle = COL.pink; ellP(g, 0, -0.98, 0.08, 0.1); g.fill(); fGlow(g, 0, -1.05, 0.7, '#FFF0FA', 0.25); },
    bellflower: g => { fMoss(g, 0.38); g.fillStyle = '#FFF4FA'; ellP(g, 0, -0.22, 0.26, 0.22); g.fill(); ink(g); for (let i = 0; i < 6; i++) fLeaf(g, 0, -0.3, PI + 0.3 + i * 0.5, 0.5, 0.12); for (const [x, y] of [[-0.58, -0.95], [0.6, -0.85], [0.3, -1.22], [-0.3, -1.2], [0.42, -0.7], [-0.4, -0.72]]) { fStem(g, [[0, -0.4], [x * 0.3, y - 0.3], [x, y - 0.1]], 0.025); g.fillStyle = COL.lilac; g.beginPath(); g.moveTo(x - 0.12, y + 0.12); g.quadraticCurveTo(x - 0.1, y - 0.08, x, y - 0.1); g.quadraticCurveTo(x + 0.1, y - 0.08, x + 0.12, y + 0.12); g.closePath(); g.fill(); ink(g, 0.015); fGlow(g, x, y + 0.08, 0.22, '#E8DCFF', 0.5); } },
    lotusbed: g => { g.fillStyle = 'rgba(160,240,240,.4)'; ellP(g, 0, 0, 0.95, 0.5); g.fill(); for (const [x, y, r] of [[-0.45, -0.15, 0.3], [0.45, -0.12, 0.3], [0, -0.3, 0.35], [-0.2, 0.05, 0.25], [0.25, 0.05, 0.25]]) { g.fillStyle = '#3E9A8A'; ellP(g, x, y, r, r * 0.55); g.fill(); ink(g); } for (const [x, s] of [[0.05, 0.32], [0.45, 0.22]]) { for (let i = 0; i < 7; i++) fPet(g, x, -0.45, -PI / 2 + (i - 3) * 0.38, s, s * 0.32, i % 2 ? COL.lotus : '#FF9AC4'); g.fillStyle = COL.gold; ellP(g, x, -0.48, s * 0.25, s * 0.12); g.fill(); } },
    lilybed: g => { g.beginPath(); g.arc(0, -0.95, 0.95, 0.35, PI - 0.15); g.arc(0, -1.15, 0.75, PI - 0.25, 0.45, true); g.closePath(); g.fillStyle = gr2(g, 0, -0.9, 0, 0, '#D8B060', '#8A6A30'); g.fill(); ink(g); for (const x of [-0.5, -0.2, 0.1, 0.4, -0.05]) { for (let i = 0; i < 6; i++) fPet(g, x, -0.45 - (x === -0.05 ? 0.15 : 0), i * TAU / 6, 0.16, 0.05, COL.cream); } fGlow(g, 0, -0.45, 0.8, '#FFF0B8', 0.3); },
    wisteria: g => { g.strokeStyle = '#B89060'; g.lineWidth = 0.05; for (const x of [-0.8, 0.8]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -1.75); g.stroke(); } g.lineWidth = 0.02; g.save(); g.beginPath(); g.rect(-0.78, -1.72, 1.56, 1.62); g.clip(); for (let c = -1.6; c <= 1.6; c += 0.3) { g.beginPath(); g.moveTo(-0.78, -0.1 + c); g.lineTo(0.78, -1.66 + c); g.moveTo(-0.78, -1.66 - c); g.lineTo(0.78, -0.1 - c); g.stroke(); } g.restore();
      for (let i = 0; i < 14; i++) { const x = -0.95 + i * 0.146, L = 0.4 + Math.abs(x) * 0.8; g.fillStyle = gr2(g, 0, -1.75, 0, -1.75 + L, '#C8A0F8', '#8E5ED6'); g.beginPath(); g.moveTo(x - 0.07, -1.75); g.lineTo(x + 0.07, -1.75); g.lineTo(x, -1.75 + L); g.closePath(); g.fill(); } for (let i = 0; i < 10; i++) fLeaf(g, -0.9 + i * 0.2, -1.8, -PI / 2 + Math.sin(i) * 0.8, 0.22, 0.07); },
    rosespiral: g => { g.fillStyle = '#5E9A4A'; ellP(g, 0, -0.1, 0.95, 0.4); g.fill(); g.strokeStyle = '#D8CCB0'; g.lineWidth = 0.16; g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, a = 0.4 + u * TAU * 1.5, r = 0.82 - 0.6 * u; const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.45 - 0.1 - u * 0.35; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); for (let i = 0; i < 16; i++) { const u = i / 16, a = 0.4 + u * TAU * 1.5, r = 0.95 - 0.6 * u; g.fillStyle = COL.rose; ellP(g, Math.cos(a) * r, Math.sin(a) * r * 0.45 - 0.12 - u * 0.35, 0.06, 0.05); g.fill(); } fStem(g, [[0, -0.5], [0.1, -0.9], [0, -1.25]], 0.03); g.fillStyle = COL.rose; ellP(g, 0, -1.3, 0.17, 0.14); g.fill(); ink(g); },
    heartarch: g => { g.strokeStyle = '#8A6A40'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(-0.82, 0); g.lineTo(-0.82, -1.05); g.arc(0, -1.05, 0.82, PI, 0); g.lineTo(0.82, 0); g.stroke(); for (let k = 0; k < 11; k++) { const a = PI + 0.25 + k * (PI - 0.5) / 10, x = Math.cos(a) * 0.78, y = -1.05 + Math.sin(a) * 0.78, L = 0.12 + (k % 3) * 0.07; fStem(g, [[x, y], [x, y + L]], 0.01); g.fillStyle = COL.heart; g.beginPath(); g.moveTo(x, y + L + 0.13); g.bezierCurveTo(x - 0.1, y + L + 0.05, x - 0.07, y + L - 0.02, x, y + L + 0.02); g.bezierCurveTo(x + 0.07, y + L - 0.02, x + 0.1, y + L + 0.05, x, y + L + 0.13); g.fill(); } for (let i = 0; i < 12; i++) fLeaf(g, Math.cos(PI + i * PI / 11) * 0.82, -1.05 + Math.sin(PI + i * PI / 11) * 0.82, -PI / 2 + Math.sin(i) * 1.2, 0.18, 0.06); },
    trumpetvine: g => { fMoss(g, 0.34); g.fillStyle = '#FFF4FA'; ellP(g, 0, -0.2, 0.22, 0.2); g.fill(); ink(g); fStem(g, [[0, -0.35], [0.06, -0.8], [-0.04, -1.2], [0.05, -1.5]], 0.04); for (const [x, y, a] of [[0.05, -1.5, -1.2], [-0.05, -1.0, PI + 0.4], [0.05, -0.78, -0.35]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = gr2(g, 0, 0, 0.55, 0, '#FFC27A', COL.coral); g.beginPath(); g.moveTo(0, -0.04); g.lineTo(0.38, -0.08); g.quadraticCurveTo(0.6, -0.3, 0.58, 0); g.quadraticCurveTo(0.6, 0.3, 0.38, 0.08); g.lineTo(0, 0.04); g.closePath(); g.fill(); ink(g, 0.015); g.restore(); } },
    stargeode: g => { const P = starPts(0.8, 0.4, 5); g.save(); g.translate(0, -0.66); g.scale(1, -1); g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = '#A8A098'; g.fill(); g.strokeStyle = '#E8C060'; g.lineWidth = 0.04; g.stroke(); const P2 = starPts(0.56, 0.28, 5); g.beginPath(); P2.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = gr2(g, 0, -0.5, 0, 0.5, '#7A1E8A', '#FF60C8'); g.fill(); g.restore(); fGlow(g, 0, -0.66, 0.6, COL.magenta, 0.45); },
    quartzspire: g => { g.fillStyle = 'rgba(156,255,208,.7)'; g.beginPath(); g.moveTo(-0.28, 0); g.lineTo(-0.3, -1.75); g.lineTo(0.02, -2.25); g.lineTo(0.3, -1.75); g.lineTo(0.28, 0); g.closePath(); g.fill(); ink(g); g.fillStyle = 'rgba(255,180,210,.7)'; g.beginPath(); g.moveTo(-0.18, 0); g.lineTo(-0.18, -0.9); g.lineTo(0, -1.2); g.lineTo(0.18, -0.9); g.lineTo(0.18, 0); g.closePath(); g.fill(); fGlow(g, 0, -1.1, 0.8, COL.mint, 0.35); },
    chrysalis: g => { fStem(g, [[-0.75, -0.08], [0, -0.16], [0.75, 0]], 0.04, '#7A5A3A'); fLeaf(g, -0.5, -0.1, PI - 0.4, 0.55, 0.15); fLeaf(g, 0.5, -0.05, 0.6, 0.6, 0.16); g.fillStyle = 'rgba(168,240,200,.75)'; g.beginPath(); g.moveTo(0, 0.12); g.lineTo(0.3, 0.45); g.lineTo(0.28, 0.9); g.lineTo(0, 1.32); g.lineTo(-0.28, 0.9); g.lineTo(-0.3, 0.45); g.closePath(); g.fill(); ink(g); fPet(g, 0, 0.7, -0.6, 0.22, 0.1, '#FF9AC8'); fPet(g, 0, 0.7, PI + 0.6, 0.22, 0.1, '#FF9AC8'); g.fillStyle = '#E0306A'; ellP(g, 0, 1.45, 0.05, 0.07); g.fill(); fGlow(g, 0, 0.7, 0.5, '#C8FFE0', 0.3); },
    fountain: g => { g.fillStyle = '#EAF2FA'; g.beginPath(); g.moveTo(-0.8, -0.32); g.quadraticCurveTo(-0.6, -0.02, 0, 0); g.quadraticCurveTo(0.6, -0.02, 0.8, -0.32); g.closePath(); g.fill(); ink(g); g.fillStyle = 'rgba(160,230,255,.6)'; ellP(g, 0, -0.32, 0.7, 0.16); g.fill(); g.fillStyle = '#F4F0EC'; g.fillRect(-0.06, -1.1, 0.12, 0.8); for (let i = 0; i < 6; i++) fPet(g, 0, -1.08, PI + 0.3 + i * 0.5, 0.42, 0.13, i % 2 ? COL.blush : '#F4F8FF'); for (let i = 0; i < 5; i++) fPet(g, 0, -1.5, PI + 0.3 + i * 0.6, 0.26, 0.1, COL.blush); g.strokeStyle = 'rgba(190,240,255,.7)'; g.lineWidth = 0.03; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.4, -1.1); g.quadraticCurveTo(s * 0.62, -1.0, s * 0.62, -0.36); g.stroke(); } },
    fairyegg: g => { g.fillStyle = '#8A6A40'; ellP(g, 0, -0.18, 0.6, 0.24); g.fill(); ink(g); fEgg(g, 0, -0.2, 0.5, 0.95, '#FFF8F0', '#F0D8C8'); g.fillStyle = 'rgba(220,40,90,.7)'; for (let i = 0; i < 14; i++) { ellP(g, Math.sin(i * 2.3) * 0.3, -0.5 - (i * 0.37 % 1) * 0.6, 0.03, 0.025); g.fill(); } g.strokeStyle = '#E8C060'; g.lineWidth = 0.02; g.beginPath(); g.moveTo(-0.2, -0.3); g.bezierCurveTo(-0.3, -0.7, 0.2, -0.8, 0.1, -1.1); g.stroke(); g.fillStyle = '#8A6A40'; ellP(g, 0, -0.12, 0.62, 0.16); g.fill(); for (const x of [-0.45, 0.4]) fBloom(g, x, -0.3, 0.08, COL.blush); },
    dragonegg: g => { g.fillStyle = '#7A7A72'; for (const [x, r] of [[-0.4, 0.22], [0.35, 0.25], [0, 0.3]]) { ellP(g, x, -0.08, r, r * 0.55); g.fill(); } fEgg(g, 0, -0.2, 0.55, 1.1, 'rgba(160,255,210,.65)', 'rgba(60,180,140,.65)'); g.fillStyle = 'rgba(200,255,230,.5)'; ellP(g, 0, -0.8, 0.25, 0.2); g.fill(); fGlow(g, 0, -0.85, 0.75, '#9CFFD0', 0.45); },
    mothcocoon: g => { fStem(g, [[-0.6, -0.06], [0.6, 0.02]], 0.035, '#7A5A3A'); g.fillStyle = gr2(g, -0.25, 0, 0.25, 0, '#F4F8FF', '#B8C8E0'); ellP(g, 0, 0.72, 0.26, 0.56); g.fill(); ink(g); for (const s of [-1, 1]) { fPet(g, 0.02, 0.6, s < 0 ? PI + 0.5 : -0.5, 0.36, 0.15, '#C8F8D0'); fPet(g, 0.02, 0.62, PI / 2 + s * 0.35, 0.55, 0.08, '#B0E8C0'); } fGlow(g, 0, 0.62, 0.45, '#D8FFE8', 0.3); },
    mushcottage: g => { g.fillStyle = '#FFF0E0'; g.beginPath(); g.moveTo(-0.44, 0); g.lineTo(-0.34, -0.95); g.lineTo(0.34, -0.95); g.lineTo(0.44, 0); g.closePath(); g.fill(); ink(g); g.fillStyle = gr2(g, 0, -1.7, 0, -0.9, '#FF8AA8', '#D84870'); g.beginPath(); g.moveTo(-1.0, -0.9); g.quadraticCurveTo(-0.9, -1.75, 0, -1.78); g.quadraticCurveTo(0.9, -1.75, 1.0, -0.9); g.closePath(); g.fill(); ink(g); g.fillStyle = '#FFF4EE'; for (const [x, y, r] of [[-0.5, -1.2, 0.1], [0.1, -1.5, 0.12], [0.55, -1.15, 0.09], [-0.15, -1.15, 0.07]]) { ellP(g, x, y, r, r * 0.7); g.fill(); } g.fillStyle = '#8A5A3A'; g.fillRect(-0.12, -0.42, 0.24, 0.42); g.fillStyle = '#FFD070'; for (const x of [-0.24, 0.24]) { ellP(g, x, -0.62, 0.07, 0.08); g.fill(); } fGlow(g, 0, -0.6, 0.5, '#FFC870', 0.35); },
    acornlantern: g => { fStem(g, [[-0.32, 0], [-0.42, -1.2], [-0.3, -1.88], [0.15, -1.88], [0.2, -1.62]], 0.045, '#7A5A3A'); g.fillStyle = gr2(g, 0, -1.6, 0, -0.68, '#C88848', '#8A5A30'); ellP(g, 0.2, -1.05, 0.3, 0.42); g.fill(); ink(g); g.fillStyle = '#6A4A2A'; ellP(g, 0.2, -1.42, 0.33, 0.14); g.fill(); g.fillStyle = '#FFD070'; for (const [x, y] of [[0.2, -1.0], [0.05, -0.98], [0.35, -0.98]]) { ellP(g, x, y, 0.05, 0.07); g.fill(); } fGlow(g, 0.2, -1.0, 0.6, '#FFC860', 0.4); },
    ferncradle: g => { g.fillStyle = '#5E9A4A'; ellP(g, 0, -0.12, 0.62, 0.2); g.fill(); g.strokeStyle = '#4E9A4A'; g.lineWidth = 0.035; for (const s of [-1, 1]) for (const k of [0, 1]) { g.beginPath(); g.moveTo(s * 0.55, -0.1); g.bezierCurveTo(s * 0.6, -0.9 - k * 0.15, s * 0.05, -1.05 - k * 0.2, s * 0.15, -0.75 - k * 0.1); g.stroke(); } g.fillStyle = '#FFE9A8'; ellP(g, -0.25, -0.25, 0.12, 0.06); g.fill(); fGlow(g, -0.25, -0.25, 0.3, '#FFE9A8', 0.5); },
    pitcher: g => { fMoss(g, 0.5); g.fillStyle = gr2(g, -0.3, 0, 0.3, 0, '#6EA850', '#3E7A30'); g.beginPath(); g.moveTo(-0.14, 0); g.bezierCurveTo(-0.45, -0.3, -0.4, -1.1, -0.25, -1.6); g.lineTo(0.25, -1.6); g.bezierCurveTo(0.4, -1.1, 0.45, -0.3, 0.14, 0); g.closePath(); g.fill(); ink(g); g.fillStyle = COL.amber; ellP(g, 0, -1.6, 0.25, 0.08); g.fill(); g.strokeStyle = '#C8402A'; g.lineWidth = 0.04; g.stroke(); fLeaf(g, 0, -1.65, -PI / 2 - 0.4, 0.35, 0.15, '#6EA850'); fGlow(g, 0, -1.6, 0.4, COL.amber, 0.4); },
    conch: g => { g.fillStyle = '#5E9A4A'; ellP(g, 0, -0.02, 0.8, 0.22); g.fill(); g.fillStyle = gr2(g, -0.8, -0.4, 0.4, -0.2, '#FFF0F4', '#F0B8C8'); g.beginPath(); g.moveTo(-0.85, -0.35); g.quadraticCurveTo(-0.2, -0.8, 0.35, -0.55); g.quadraticCurveTo(0.55, -0.2, 0.3, -0.05); g.quadraticCurveTo(-0.3, -0.05, -0.85, -0.35); g.fill(); ink(g); g.fillStyle = COL.nectar; ellP(g, 0.28, -0.32, 0.15, 0.12); g.fill(); fGlow(g, 0.28, -0.32, 0.4, '#FF9AC8', 0.45); g.fillStyle = '#FFFFFF'; ellP(g, 0.62, -0.12, 0.08, 0.08); g.fill(); },
  };
  // (the 2D pictures' boxes: width, height above the foot, depth below it; the hanging ones hang below their hook)
  function flatPic(t, s) { const hang = t.mode === 'hang', w = t.w + 0.4, h = t.h + 0.4, ox = w / 2, oy = hang ? 0.3 : h - 0.25, cv = mkc(w * s, h * s), g = cv.getContext('2d'); g.translate(ox * s, oy * s); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    try { FLAT[t.id](g); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_LOVE_PROPS flat ' + t.id, e); } return { cv, s, an: { foot: [ox * s, oy * s] }, gl: false }; }

  const PIC = new Map(), HAVE = {}, WANT = {}, BW = { t: -1e9, n: 0 };
  function budget() { const t = nowMs(); if (t - BW.t > 16) { BW.t = t; BW.n = 0; } return !playing() || win('__R13_NOBUDGET') === 1 || BW.n < 1; }
  function pic(id, px) { let b = Math.max(8, Math.round(px / 4) * 4); const have = HAVE[id];
    if (have && have.b !== b) { const w = WANT[id], t = nowMs(); if (!w || w.b !== b) WANT[id] = { b, t }; if (Math.abs(b / have.b - 1) < 0.2 || t - WANT[id].t < 500) b = have.b; }
    const key = id + '|' + b; let p = PIC.get(key);
    if (p && (p.gl || !(nowMs() - p.t > 2000) || !glBase())) return p; if (p === null) return null;
    if (!budget()) { if (p) return p; for (const [k, q] of PIC) if (q && k.startsWith(id + '|')) return q; return null; }
    if (p) p.t = nowMs();
    const gl = glBase(); if (!gl && !p && glPending()) return null;
    if (!gl && p) return p;
    BW.n++; const t0 = nowMs(); let q = null;
    try { if (gl) { q = glPic(DEF[id], b); if (q) STATS.gl++; } } catch (e) { failed(); q = null; if (typeof console !== 'undefined') console.warn('R13_LOVE_PROPS ' + id, e); }
    if (!q && p) return p;
    if (!q) { q = flatPic(BY[id], b); STATS.flat++; }
    for (const k of [...PIC.keys()]) if (k.startsWith(id + '|')) { const o = PIC.get(k); if (o && o.cv && o !== q) o.cv.width = o.cv.height = 1; PIC.delete(k); }
    if (q) { q.t = nowMs(); q.id = id; HAVE[id] = { b }; } PIC.set(key, q || null); STATS.pics++; const ms = nowMs() - t0; STATS.bakeMs += ms; if (STATS.log.length < 60) STATS.log.push(id + ':' + b + ':' + Math.round(ms) + (q && q.gl ? 'g' : 'f'));
    return q || null; }
  // a picture's box in tiles about its anchor (x right, y down): [x0, y0, x1, y1]
  const boxOf = p => { const A = p.an.foot, k = 1 / p.s; return [-A[0] * k, -A[1] * k, (p.cv.width - A[0]) * k, (p.cv.height - A[1]) * k]; };
  /* what is left standing: the picture cut along a ragged line (stems, leaves, the nest, the rock; the hook of a hanging one), darkened a little */
  const STUMP = new WeakMap();
  function stumpOf(p, t) { let s = STUMP.get(p); if (s) return s; const W = p.cv.width, H = p.cv.height, A = p.an.foot, hang = t.mode === 'hang', cv = mkc(W, H), g = cv.getContext('2d'), fr = t.stump, R = rnd(t.id.length * 31 + 3);
    const cut = hang ? A[1] + (H - A[1]) * fr : A[1] - A[1] * fr;   // (pixels: the ragged line's mean)
    g.beginPath(); if (hang) { g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, cut); for (let i = 10; i >= 0; i--) g.lineTo(W * i / 10, cut + (R() - 0.5) * H * 0.06); } else { g.moveTo(0, H); g.lineTo(W, H); g.lineTo(W, cut); for (let i = 10; i >= 0; i--) g.lineTo(W * i / 10, cut + (R() - 0.5) * H * 0.06); } g.closePath(); g.clip();
    g.drawImage(p.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(30,20,36,.28)'; g.fillRect(0, 0, W, H); s = { cv, cut }; STUMP.set(p, s); return s; }

  /* ======================= the pieces: one pool, each in its prop's own frame (x across, d toward the viewer, z up its surface) ======================= */
  const MAXF = 220, F = []; for (let i = 0; i < MAXF; i++) F.push({ on: false, k: 0, P: null, x: 0, d: 0, z: 0, vx: 0, vd: 0, vz: 0, rot: 0, vr: 0, life: 0, max: 1, s: 1, col: '', img: null, ax: 0, ay: 0, g: 0, drag: 0, floor: 0, bounce: 0, sp: 0 });
  let FN = 0, FI = 0;
  const K_CHUNK = 0, K_PETAL = 1, K_MOTE = 2, K_FACET = 3, K_DROP = 4, K_LIGHT = 5, K_MOTH = 6, K_LEAF = 7, K_RING = 8;
  function frag(P, k, o) { let f = null; for (let i = 0; i < MAXF; i++) { const j = (FI + i) % MAXF; if (!F[j].on) { f = F[j]; FI = j + 1; break; } }
    if (!f) { let best = null; for (const q of F) if (q.k !== K_CHUNK && (!best || q.life < best.life)) best = q; f = best; if (!f) return null; if (f.P) f.P.nf--; }
    f.on = true; f.k = k; f.P = P; P.nf++; f.x = o.x || 0; f.d = o.d || 0; f.z = o.z || 0; f.vx = o.vx || 0; f.vd = o.vd || 0; f.vz = o.vz || 0; f.rot = o.rot || 0; f.vr = o.vr || 0; f.life = f.max = o.life || 1; f.s = o.s || 0.1; f.col = o.col || '#FFFFFF';
    f.img = o.img || null; f.ax = o.ax || 0; f.ay = o.ay || 0; f.g = o.g == null ? 9 : o.g; f.drag = o.drag || 0; f.floor = 'floor' in o ? o.floor : 0; f.bounce = o.bounce == null ? 0.3 : o.bounce; f.sp = o.sp || Math.random() * 9; FN++; STATS.frags++; return f; }
  function fragTick(dt) { let live = 0; for (const f of F) { if (!f.on) continue; f.life -= dt; if (f.life <= 0) { f.on = false; if (f.P) f.P.nf--; f.P = null; if (f.k === K_CHUNK && f.img) { f.img.busy = false; f.img = null; } continue; } live++;
      if (f.k === K_LIGHT || f.k === K_RING) continue;
      const dr = f.drag ? Math.exp(-f.drag * dt) : 1; f.vx *= dr; f.vd *= dr; if (f.k === K_PETAL || f.k === K_LEAF || f.k === K_MOTE) f.vz *= dr;
      f.vz -= f.g * dt; f.x += f.vx * dt; f.d += f.vd * dt; f.z += f.vz * dt; f.rot += f.vr * dt;
      if (f.k === K_PETAL || f.k === K_LEAF) f.x += Math.sin(f.sp + f.life * 5) * 0.25 * dt;
      if (f.k === K_MOTH) { f.vx += Math.sin(f.sp + f.life * 9) * 3 * dt; }
      if (f.floor !== null && f.z < f.floor) { if (f.P && f.P.water && (f.k === K_DROP || f.k === K_FACET || f.k === K_CHUNK)) { f.life = Math.min(f.life, 0.01); if (f.P.splashN++ < 4) frag(f.P, K_RING, { x: f.x, d: f.d, z: f.floor, life: 0.5, s: 0.12, col: '#E8FFFF' }); continue; }
        f.z = f.floor; if (f.k === K_PETAL || f.k === K_LEAF) { f.vz = 0; f.vx *= 0.3; f.vd *= 0.3; f.vr *= 0.2; } else { f.vz = -f.vz * f.bounce; f.vx *= 0.55; f.vd *= 0.55; f.vr *= 0.5; if (Math.abs(f.vz) < 0.6) f.vz = 0; } } }
    STATS.fragPeak = Math.max(STATS.fragPeak, live); return live; }
  /* small cached sprites: a petal, a facet, a drop, a leaf, a moth (by colour) */
  const SPR = new Map();
  function spr(kind, col) { const key = kind + col; let s = SPR.get(key); if (s) return s; const cv = mkc(32, 32), g = cv.getContext('2d'); g.translate(16, 16); const q = hx(col), lite = `rgb(${Math.min(255, q[0] + 70)},${Math.min(255, q[1] + 70)},${Math.min(255, q[2] + 70)})`;
    if (kind === 'petal') { const gg = g.createLinearGradient(-12, 0, 12, 0); gg.addColorStop(0, lite); gg.addColorStop(1, col); g.fillStyle = gg; g.beginPath(); g.moveTo(-12, 0); g.bezierCurveTo(-6, -9, 8, -8, 12, 0); g.bezierCurveTo(8, 8, -6, 9, -12, 0); g.fill(); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-10, 0); g.lineTo(9, 0); g.stroke(); }
    else if (kind === 'facet') { g.fillStyle = col; g.beginPath(); g.moveTo(0, -14); g.lineTo(7, -2); g.lineTo(3, 12); g.lineTo(-6, 4); g.closePath(); g.fill(); g.fillStyle = lite; g.beginPath(); g.moveTo(0, -14); g.lineTo(7, -2); g.lineTo(0, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -14); g.lineTo(3, 12); g.stroke(); }
    else if (kind === 'drop') { g.fillStyle = col; g.beginPath(); g.moveTo(0, -12); g.bezierCurveTo(6, -3, 9, 4, 0, 10); g.bezierCurveTo(-9, 4, -6, -3, 0, -12); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; ellP(g, -2.5, 2, 2, 3); g.fill(); }
    else if (kind === 'leaf') { g.fillStyle = col; g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, -9, 13, 0); g.quadraticCurveTo(0, 9, -13, 0); g.fill(); g.strokeStyle = 'rgba(230,255,200,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-11, 0); g.lineTo(11, 0); g.stroke(); }
    else if (kind === 'moth' || kind === 'moth2') { const w = kind === 'moth' ? 1 : 0.35; for (const sd of [-1, 1]) { g.save(); g.scale(sd * w, 1); g.fillStyle = col; g.beginPath(); g.moveTo(0, -2); g.bezierCurveTo(6, -14, 15, -10, 13, -2); g.bezierCurveTo(10, 2, 4, 2, 0, 1); g.fill(); g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(7, 3, 9, 9, 6, 14); g.bezierCurveTo(3, 12, 1, 6, 0, 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; ellP(g, 8, -5, 2.4, 2.4); g.fill(); g.restore(); } g.fillStyle = '#F4F0E8'; g.fillRect(-1.2, -6, 2.4, 11); }
    SPR.set(key, cv); return cv; }
  /* pictures cut into pieces at a break (a pool of canvases, reused) */
  const CUTS = []; for (let i = 0; i < 28; i++) CUTS.push({ cv: null, busy: false });
  function cutCanvas() { for (const c of CUTS) if (!c.busy) { c.busy = true; return c; } let best = null; for (const f of F) if (f.on && f.k === K_CHUNK && f.img && (!best || f.life < best.life)) best = f; if (best) { best.life = 0.0001; const c = best.img; best.img = null; c.busy = true; return c; } return null; }
  function cutPieces(P, p, n, mode) { const t = P.t, W = p.cv.width, H = p.cv.height, A = p.an.foot, s = p.s, hang = t.mode === 'hang', st = stumpOf(p, t), out = [];
    // the part that breaks: above the stump's line (below it, for a hanging one); pieces radiate from the hit point (its middle)
    const yA = hang ? st.cut : 0, yB = hang ? H : st.cut, cx = W / 2 + (Math.random() - 0.5) * W * 0.15, cy = lerp(yA, yB, 0.5), Rr = Math.hypot(W, H);
    const angs = []; if (mode === 'halves') angs.push(-PI / 2 - 0.05, PI / 2 + 0.05); else { const a0 = Math.random() * TAU; for (let i = 0; i < n; i++) angs.push(a0 + (i + (Math.random() - 0.5) * 0.5) * TAU / n); }
    for (let i = 0; i < angs.length; i++) { const a = angs[i], b = angs[(i + 1) % angs.length] + (i + 1 === angs.length ? TAU : 0), C = cutCanvas(); if (!C) break;
      const poly = [[cx, cy]]; const m = (a + b) / 2, jag = mode === 'halves' ? 0 : 0.18; poly.push([cx + Math.cos(a) * Rr, cy + Math.sin(a) * Rr]); poly.push([cx + Math.cos(m) * Rr * (1 + jag), cy + Math.sin(m) * Rr * (1 + jag)]); poly.push([cx + Math.cos(b) * Rr, cy + Math.sin(b) * Rr]);
      if (mode === 'halves') { poly.length = 0; const sd = i ? 1 : -1; poly.push([cx, yA - 2]); for (let k = 0; k <= 8; k++) poly.push([cx + (k % 2 ? 1 : -1) * W * 0.035, lerp(yA, yB + 2, k / 8)]); poly.push([sd > 0 ? W + 2 : -2, yB + 2]); poly.push([sd > 0 ? W + 2 : -2, yA - 2]); }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(yA, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(yB, Math.ceil(y1));
      const w = x1 - x0, h = y1 - y0; if (w < 3 || h < 3) { C.busy = false; continue; }
      if (!C.cv) C.cv = mkc(w, h); else { C.cv.width = w; C.cv.height = h; } const g = C.cv.getContext('2d'); g.save(); g.translate(-x0, -y0); g.beginPath(); poly.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip(); g.beginPath(); g.rect(0, yA, W, yB - yA); g.clip(); g.drawImage(p.cv, 0, 0); g.restore();
      out.push({ C, cx: (x0 + w / 2 - A[0]) / s, cy: (y0 + h / 2 - A[1]) / s, w, h, ang: (a + b) / 2 }); }
    return out; }
  // where on the prop a piece starts: a point over its picture's breaking part (tiles, x across, z up its surface)
  function spot(P, p, lo, hi) { const b = boxOf(p), hang = P.t.mode === 'hang'; const x = lerp(b[0], b[2], 0.2 + Math.random() * 0.6) * P.k, sy = hang ? lerp(b[3] * (lo == null ? 0.25 : lo), b[3] * (hi == null ? 0.95 : hi), Math.random()) : lerp(b[1] * (hi == null ? 0.9 : hi), b[1] * (lo == null ? P.t.stump : lo), Math.random()); return [x, -sy * P.k / ZK]; }
  /* a break: each type its own way */
  function burst(P) { const t = P.t, p = P.pic, lf = lowFx(), calmM = still(), kN = lf ? 0.5 : 1, vk = calmM ? 0.4 : 1, hang = t.mode === 'hang', fl = hang ? null : 0, now = P.L.X.g.t;
    P.water = t.mode === 'water'; P.splashN = 0; P.brokeT = now; if (!p) return;
    const hRef = (t.mode === 'hang' ? -1 : 1) * t.h * P.k;
    const petals = (n, cols, spd) => { for (let i = 0; i < Math.round(n * kN); i++) { const [x, z] = spot(P, p), a = Math.random() * TAU, v = (0.8 + Math.random() * 1.6) * (spd || 1) * vk; frag(P, K_PETAL, { x, z, d: (Math.random() - 0.5) * 0.3, vx: Math.cos(a) * v, vd: Math.sin(a) * v * 0.5, vz: (hang ? -0.3 : 1.2) + Math.random() * 1.8 * vk, rot: Math.random() * TAU, vr: calmM ? 0 : (Math.random() - 0.5) * 10, life: 0.9 + Math.random() * 0.6, s: 0.09 + Math.random() * 0.06, col: cols[i % cols.length], g: 2.2, drag: 1.6, floor: fl }); } };
    const motes = (n, col, up) => { for (let i = 0; i < Math.round(n * kN); i++) { const [x, z] = spot(P, p), a = Math.random() * TAU, v = (0.3 + Math.random() * 0.9) * vk; frag(P, K_MOTE, { x, z, vx: Math.cos(a) * v, vd: Math.sin(a) * v * 0.4, vz: (up || 1.2) * (0.5 + Math.random()) * vk, life: 0.8 + Math.random() * 0.7, s: 0.07 + Math.random() * 0.06, col, g: -0.3, drag: 1.2, floor: null }); } };
    const facets = (n, cols) => { for (let i = 0; i < Math.round(n * kN); i++) { const [x, z] = spot(P, p), a = Math.random() * TAU, v = (1.4 + Math.random() * 2.4) * vk; frag(P, K_FACET, { x, z, d: (Math.random() - 0.5) * 0.2, vx: Math.cos(a) * v, vd: Math.sin(a) * v * 0.5, vz: (hang ? 0 : 2.2) + Math.random() * 2 * vk, rot: Math.random() * TAU, vr: calmM ? 0 : (Math.random() - 0.5) * 14, life: 0.7 + Math.random() * 0.5, s: 0.07 + Math.random() * 0.07, col: cols[i % cols.length], g: 9, floor: fl, bounce: 0.35 }); } };
    const drops = (n, col) => { for (let i = 0; i < Math.round(n * kN); i++) { const [x, z] = spot(P, p, 0.4, 0.9), a = Math.random() * TAU, v = (0.8 + Math.random() * 1.8) * vk; frag(P, K_DROP, { x, z, vx: Math.cos(a) * v, vd: Math.sin(a) * v * 0.4, vz: 1.5 + Math.random() * 1.5 * vk, life: 0.7 + Math.random() * 0.4, s: 0.06 + Math.random() * 0.05, col, g: 9, floor: fl, bounce: 0 }); } };
    const leaves = n => { for (let i = 0; i < Math.round(n * kN); i++) { const [x, z] = spot(P, p, t.stump * 0.6, 0.7), a = Math.random() * TAU, v = (0.6 + Math.random() * 1.2) * vk; frag(P, K_LEAF, { x, z, vx: Math.cos(a) * v, vd: Math.sin(a) * v * 0.4, vz: 0.8 + Math.random() * 1.2 * vk, rot: Math.random() * TAU, vr: calmM ? 0 : (Math.random() - 0.5) * 7, life: 1.0 + Math.random() * 0.5, s: 0.1 + Math.random() * 0.05, col: i % 2 ? '#5EAE6A' : '#8AD07A', g: 2.4, drag: 1.5, floor: fl }); } };
    const chunks = (n, mode, spd) => { const pcs = cutPieces(P, p, n, mode); for (const c of pcs) { const out = mode === 'halves' ? (c.cx < 0 ? -1 : 1) : 0, a = c.ang, v = (mode === 'halves' ? 0.9 : 1.2 + Math.random() * 1.4) * (spd || 1) * vk;
      const mr = P.fl ? -1 : 1; frag(P, K_CHUNK, { x: mr * c.cx * P.k, z: -c.cy * P.k / ZK, d: 0.01, vx: mr * (mode === 'halves' ? out * v : Math.cos(a) * v), vd: mode === 'halves' ? 0.3 : Math.max(-0.4, Math.sin(a)) * v * 0.4, vz: mode === 'halves' ? 1.2 * vk : (hang ? 0.2 : 1.6) + Math.random() * 1.5 * vk, rot: 0, vr: calmM ? 0 : mr * (mode === 'halves' ? out * 2.6 : (Math.random() - 0.5) * 6), life: mode === 'halves' ? 1.25 : 0.85 + Math.random() * 0.35, img: c.C, ax: c.w / 2, ay: c.h / 2, s: 1 / p.s, g: 9, floor: fl == null ? null : 0.05, bounce: 0.25 }); } };
    const light = (z, r, col, life) => frag(P, K_LIGHT, { x: 0, z, life: life || 1.0, s: r, col });
    const cz = hRef * 0.5;
    if (t.fx === 'bloom') { petals(t.leafy ? 10 : 22, t.cols); motes(10, t.pollen || COL.gold); if (t.leafy) leaves(10); else leaves(4); if (t.chunks) chunks(t.chunks, 'radial', 0.7); light(cz, 0.9 * P.k, t.glow, 0.6); }
    else if (t.fx === 'crystal') { chunks(t.chunks || 5, 'radial', 1.1); facets(16, t.cols); motes(8, t.glow, 0.6); light(cz, 1.1 * P.k, t.glow, 0.7); if (t.splash) drops(10, '#C8F4FF'); if (t.moth) frag(P, K_MOTH, { x: 0, z: cz * 1.1, vx: 0.4, vz: 1.6 * vk, life: 1.6, s: 0.32, col: t.moth, g: -0.2, floor: null }); }
    else if (t.fx === 'egg') { chunks(2, 'halves'); light(t.egg ? t.egg[2] * 0.55 * P.k : cz, 1.3 * P.k, t.glow, 1.3); motes(t.fireflies ? 14 : 10, t.glow, t.fireflies ? 1.6 : 0.9); facets(6, [t.cols[0], t.cols[1]]); if (t.spirit) frag(P, K_LIGHT, { x: 0, z: cz * 1.3, life: 1.6, s: 0.5 * P.k, col: t.spirit, vz: 1 }); }
    else if (t.fx === 'silk') { chunks(4, 'radial', 0.6); petals(12, t.cols, 0.7); motes(10, t.glow, 0.5); light(cz, 0.8 * P.k, t.glow, 0.8); frag(P, K_MOTH, { x: 0, z: cz, vx: 0.5, vz: 1.8 * vk, life: 1.8, s: 0.36, col: t.moth, g: -0.25, floor: null }); }
    else if (t.fx === 'house') { chunks(t.chunks || 5, 'radial', 1.0); petals(10, [t.cols[0], t.cols[1]], 0.8); motes(12, t.pollen || '#FFB8D8', 0.7); light(hRef * 0.35, 0.9 * P.k, t.glow, 0.8); }
    else if (t.fx === 'liquid') { chunks(t.chunks || 4, 'radial', 0.9); drops(16, t.cols[0]); motes(8, t.glow, 0.5); light(cz, 0.8 * P.k, t.glow, 0.7); leaves(4); }
    STATS.breaks++; }

  /* ======================= the stage: placement, the breakables, the frame ======================= */
  let LIVE = null;
  const DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]];   // (a surface's local down for q = 0..3: as R13_LOVE_SCENE's)
  function layout(X, o) { const M = X.M, G = M.G, MW = M.MW, MH = M.MH, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5;
    const gapAt = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || G[y * MW + x] === TG, floorAt = (x, y) => !gapAt(x, y) && G[y * MW + x] !== TS;
    const angAt = (x, y) => o.surfAt(x, y) || 0, qOf = (x, y) => ((Math.round(angAt(x + 0.5, y + 0.5) / (PI / 2)) % 4) + 4) % 4;
    const pads = o.pads || [], OC = o.orchid, ST = o.start, fall = o.fall, br = new Set(); for (const L of o.branch || []) for (const [bx, by] of L) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) br.add((by + 1 + dy) * MW + bx + 1 + dx);
    const segD = (px, py, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1, u = cl(((px - a.x) * vx + (py - a.y) * vy) / l2, 0, 1); return Math.hypot(px - a.x - vx * u, py - a.y - vy * u); };
    const bad = (x, y, r) => (ST && Math.hypot(x - ST.x, y - ST.y) < 2.2) || pads.some(p => Math.hypot(p.x - x, p.y - y) < 2.9 + (r || 0)) || (OC && Math.hypot(x - OC.x, y - OC.y) < 9.6) || br.has(Math.floor(y) * MW + Math.floor(x)) || (fall && segD(x, y, fall.a, fall.b) < 1.7 + (r || 0));
    const clear = (x, y, d, n, wide) => { const p = [-d[1], d[0]]; for (let i = 1; i <= n; i++) for (let j = -wide; j <= wide; j++) if (!gapAt(x + d[0] * i + p[0] * j, y + d[1] * i + p[1] * j)) return false; return true; };
    // the spots each mode may use (every rim of every surface, its local side: 0 down, 1 left, 2 up, 3 right)
    const C = { up: [], any: [], water: [], hang: [], in: [] }, walk = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { if (!floorAt(x, y) || G[y * MW + x] === TB) continue; walk.push([x, y]); const q = qOf(x, y); let rim = false;
      for (let s = 0; s < 4; s++) { const d = DIR[(q + s) % 4]; if (!gapAt(x + d[0], y + d[1])) continue; rim = true; const cx = x + 0.5, cy = y + 0.5;
        if (s === 2 && clear(x, y, d, 2, 1)) C.up.push({ x: cx + d[0] * 0.32, y: cy + d[1] * 0.32, s, d, tx: x, ty: y });
        C.any.push({ x: cx + d[0] * 0.2, y: cy + d[1] * 0.2, s, d, tx: x, ty: y });
        if (q === 0 && clear(x, y, d, 3, 1)) C.water.push({ x: cx + d[0] * 1.35, y: cy + d[1] * 1.35, s, d, tx: x, ty: y, wet: true });
        if (s === 0 && clear(x, y, d, 2, 1)) C.hang.push({ x: cx + d[0] * 0.5, y: cy + d[1] * 0.5, s, d, tx: x, ty: y }); }
      if (!rim) { let n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (floorAt(x + dx, y + dy)) n++; if (n >= 24) C.in.push({ x: x + 0.5, y: y + 0.5, s: -1, d: [0, 0], tx: x, ty: y }); } }
    const R = rnd(4711), shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }; for (const k in C) shuf(C[k]);
    const out = [], left = {}; for (const t of TYPES) left[t.id] = t.n;
    let SAME = 12; const spacing = (t, x, y) => out.every(P => { const dd = Math.hypot(P.x - x, P.y - y); return dd >= (P.t === t ? SAME : (P.t.mode === 'water') !== (t.mode === 'water') ? 1.8 : 2.6); });
    // (a tall one never stands on the near edge of a way or in its middle, where it would hide the way behind it: warnings, foes)
  const modesOf = t => t.mode === 'up' ? ['up', 'any'] : t.mode === 'any' ? ['any', 'in'] : [t.mode];
    function take(t, near, rmax, tag) { if (!(left[t.id] > 0)) return false; for (const md of modesOf(t)) { let best = null, bd = 1e9; for (const c of C[md]) { if (c.used) continue; const dn = near ? Math.hypot(c.x - near.x, c.y - near.y) : 0; if (near && (dn > rmax || dn < 1.2)) continue; if ((md === 'in' || (md === 'any' && c.s === 0)) && t.h > 1.3) continue; if (bad(c.x, c.y, md === 'water' ? 0.6 : 0) || !spacing(t, c.x, c.y)) continue; const sc = near ? dn : 0; if (sc < bd) { bd = sc; best = c; if (!near) break; } }
        if (best) { best.used = true; const ang = angAt(best.x, best.y); out.push({ t, x: best.x, y: best.y, ang, md, tag: tag || '', tx: best.tx, ty: best.ty, k: (t.sc || 1) * (0.9 + R() * 0.2), fl: R() < 0.5, ph: R() * TAU }); left[t.id]--; return true; } } return false; }
    const pick = (ids, near, r, tag) => { for (const id of ids) if (take(BY[id], near, r, tag)) return true; return false; };
    // the first approach: three along the start root, a few tiles ahead
    if (ST) { const ahead = { x: ST.x + 5, y: ST.y - 3 }; pick(['bellflower', 'moonorchid'], ahead, 5, 'approach'); pick(['lotusbed'], ahead, 6, 'approach'); pick(['rosespiral', 'ferncradle', 'lilybed'], ahead, 6, 'approach'); pick(['trumpetvine', 'acornlantern'], { x: ST.x + 9, y: ST.y - 5 }, 4, 'approach'); }
    // the forest's treasure: the amber drop on the forked bough, the small drop by the start
    for (const [T, ids] of [[o.amber, ['pitcher', 'conch', 'fairyegg', 'acornlantern', 'stargeode']], [o.amberS, ['conch', 'pitcher', 'moonorchid']]]) if (T) { let n = 0; for (const id of ids) if (n < (T === o.amber ? 4 : 2) && take(BY[id], T, 6.5, 'treasure')) n++; }
    // the turns of the ways (map tiles: the start road's bends, the vine's foot and its turn onto the trunk, the causeway, the bough's fork and tips)
    for (const [tx, ty, ids] of [[15, 53, ['wisteria', 'heartarch']], [23, 50, ['quartzspire', 'trumpetvine']], [15, 37, ['mushcottage', 'heartarch']], [7, 34, ['fountain', 'stargeode']], [7, 27, ['mothcocoon', 'chrysalis']], [7, 14, ['chrysalis', 'mothcocoon']], [62, 10, ['dragonegg', 'quartzspire']], [72, 4, ['fairyegg', 'dragonegg']], [31, 9, ['fountain', 'wisteria']], [42, 10, ['heartarch', 'mushcottage']], [12, 20, ['dragonegg', 'stargeode']]])
      pick(ids, { x: tx + 0.5, y: ty + 0.5 }, 3.5, 'turn');
    // then everything else, the types taking turns (the flowers first each round): along the quiet stretches, all surfaces
    // (each type's instances spread over the map: far apart first, nearer only where the far spots run out)
    for (const sm of [12, 7, 4]) { SAME = sm; let more = true; while (more) { more = false; for (const t of TYPES) if (left[t.id] > 0 && take(t, null, 0, 'fill')) more = true; } }
    // (R13 PD, brief 3 section 2) the extra clusters (R13.propClusters): 2..5 flowers, crystals, eggs and vessels of mixed kinds, smaller
    // than the rim ones (none taller than about 1.35 tiles: nothing hides a warning or a foe behind it) and unevenly spaced, on the broad
    // floors near the brood's packs (o.packs); off the launch orchids (3.4 tiles: their approaches and landings), the start, the Heart
    // Orchid, the branches, the waterfall and the narrow ways; o.more props in all
    const clusters = []; let nCl = 0;
    if (o.more > 0 && typeof R13 !== 'undefined' && R13 && R13.propClusters) { const POOL = TYPES.filter(t => t.mode === 'up' || t.mode === 'any'), cnt = {}; for (const P of out) cnt[P.t.id] = (cnt[P.t.id] || 0) + 1;
      const okT = (x, y) => floorAt(x, y) && G[y * MW + x] !== TB, qq = (x, y) => { const a = angAt(x + 0.5, y + 0.5), q = Math.round(a / (PI / 2)); return Math.abs(a - q * PI / 2) < 0.02 ? ((q % 4) + 4) % 4 : -1; };
      const badC = (x, y) => bad(x, y, 0.5) || pads.some(p => Math.hypot(p.x - x, p.y - y) < 3.4) || (ST && Math.hypot(x - ST.x, y - ST.y) < 3);
      const tie = (t, ci) => (t.id.charCodeAt(0) * 31 + t.id.charCodeAt(1) * 7 + ci * 17) % 23;
      const CL = R13.propClusters({ MW, MH, ok: okT, qOf: qq, bad: badC, packs: o.packs || [], have: out.map(P => ({ x: P.x, y: P.y })), want: o.more, seed: 17, space: 0.64, spread: 1.12, near: 1.5, crowd: 2.0 });
      CL.forEach((c, ci) => { const used = new Set(); for (const m of c.members) { const t = POOL.filter(t => !used.has(t.id)).sort((a, b) => (cnt[a.id] || 0) - (cnt[b.id] || 0) || tie(a, ci) - tie(b, ci))[0]; used.add(t.id); cnt[t.id] = (cnt[t.id] || 0) + 1;
          out.push({ t, x: m.x, y: m.y, ang: angAt(m.x, m.y), md: 'in', tag: 'cluster', tx: Math.floor(m.x), ty: Math.floor(m.y), k: +(m.k * Math.min(t.sc || 1, 1.35 / t.h)).toFixed(3), fl: !!m.fl, ph: R() * TAU, cl: ci }); nCl++; }
        clusters.push({ x: c.x, y: c.y, q: c.q, d: c.d, lane: c.lane, w: c.w, n: c.members.length }); }); STATS.clusterSt = CL.st; }
    STATS.clustered = nCl; STATS.clusters = clusters.length; STATS.clusterList = clusters;
    STATS.walk = walk.length; STATS.cands = { up: C.up.length, any: C.any.length, water: C.water.length, hang: C.hang.length, in: C.in.length };
    return out; }
  function attach(X, self, mod) { if (off() || !X || !X.breakable || !mod || !mod.surfAt || !X.M || !X.M.marks || !X.M.marks.O) return null;
    try { const M = X.M, F0 = (typeof R13_LOVE !== 'undefined' && R13_LOVE && R13_LOVE.LOVE) || {}; if (F0.W && M.MW !== F0.W + 2) return null;
      const mk = c => (M.marks[c] || [])[0], pads = ['a', 'b', 'c', 'd'].map(mk).filter(Boolean), orchid = mk('O'), amber = mk('A'), start = M.start ? { x: M.start.x, y: M.start.y } : { x: X.me.x, y: X.me.y };
      const SL = SC.live, fall = SL && SL.fall ? SL.fall : (pads[0] && pads[1] ? { a: pads[0], b: pads[1] } : null), amberS = SL && SL.L && SL.L.dropS ? SL.L.dropS : null;
      const more = win('__R13_PROPS_MORE') === 0 ? 0 : 58, packs = typeof R13 !== 'undefined' && R13 && R13.packsOf ? R13.packsOf(X) : [];   // (R13 PD: the extra clusters; window.__R13_PROPS_MORE = 0: none)
      const list = layout(X, { surfAt: mod.surfAt, pads, orchid, start, amber, amberS, fall, branch: F0.branch, more, packs });
      const L = { X, self, mod, list, objs: self && self.objs, t: 0, accT: -1, tick: 0 }; LIVE = L;
      STATS.placed = list.length; STATS.byType = {}; STATS.bodies = 0; STATS.tags = {}; for (const P of list) { STATS.byType[P.t.id] = (STATS.byType[P.t.id] || 0) + 1; STATS.tags[P.tag] = (STATS.tags[P.tag] || 0) + 1; }
      for (const P of list) setup(L, P);
      return L; } catch (e) { if (typeof console !== 'undefined') console.warn('R13_LOVE_PROPS attach', e); STATS.err = String(e); LIVE = null; return null; } }
  // a prop's box in the world (tiles), from its picture's box (or its 2D size before one is ready) turned onto its surface
  function worldBox(P, bx) { const ca = Math.cos(P.ang), sa = Math.sin(P.ang); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [lx, ly] of [[bx[0], bx[1]], [bx[2], bx[1]], [bx[0], bx[3]], [bx[2], bx[3]]]) { const wx = P.x + (lx * ca - ly * sa), wy = P.y + (lx * sa + ly * ca); x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); y0 = Math.min(y0, wy); y1 = Math.max(y1, wy); } return [x0, y0, x1, y1]; }
  function setup(L, P) { const X = L.X, t = P.t, hang = t.mode === 'hang', k = P.k;
    // (its body: the core of its picture, a little inside its outline; the 2D size until the picture is made)
    const core = () => { const hw = t.w * 0.36 * k; return hang ? [-hw, 0.1, hw, t.h * 0.85 * k] : [-hw, -t.h * 0.85 * k, hw, 0.08]; };
    P.nf = 0; P.hit = 0; P._hp = t.hp; P.L = L; P.pic = null; P.vis = false; P.inObjs = false;
    P.box = worldBox(P, core());
    const dx = P.tx + 0.5, dy = P.ty + 0.5;   // (its loot falls on the root it stands on)
    const e = X.breakable({ kind: 'lp_' + t.id, lp: P, r: Math.max(0.55, Math.min(1.1, t.w * 0.35 * k)), hp: t.hp, el: t.el,
      get x() { return this.broken ? dx : (P.box[0] + P.box[2]) / 2; }, get y() { return this.broken ? dy : P.box[3]; },
      onBreak(q) { try { burst(P); accent(L, t); } catch (err) { if (typeof console !== 'undefined') console.warn('R13_LOVE_PROPS break', err); } } });
    P.e = e; if (!e) return;
    const fit = () => { if (X.propBody && !e.broken) { X.propBody(e, (P.box[2] - P.box[0]) / 2, P.box[3] - P.box[1]); } }; fit(); P.fit = fit; STATS.bodies++;
    P.o = { __lp: 1, x: P.x, y: P.y, dy: hang ? 0.15 : 0, r: 0, ch: 0, draw: (c, Xs, Ys, T) => drawProp(c, P, Xs, Ys, T) }; }
  // (once its picture exists, the body follows its true shape)
  function refit(P) { if (!P.pic || P.fitted || !P.e || P.e.broken) return; P.fitted = true; const b = boxOf(P.pic), k = P.k, hang = P.t.mode === 'hang', ix = (b[2] - b[0]) * 0.14, top = hang ? b[3] : b[1];
    P.box = worldBox(P, hang ? [b[0] * k + ix, 0.05, b[2] * k - ix, top * k * 0.9] : [b[0] * k + ix, top * k * 0.9, b[2] * k - ix, Math.min(0.12, b[3] * k)]); P.fit(); }
  const SND = { t: -9 };
  function accent(L, t) { const X = L.X, now = X.g ? X.g.t : 0; if (now - SND.t < 0.12) return; SND.t = now; const f = k => { try { const s = X.sfx && X.sfx[k]; if (s) s(); } catch (e) {} };
    if (t.fx === 'crystal') f('sparkle'); else if (t.fx === 'egg') f('crack'); else if (t.fx === 'liquid' || t.splash) f('splash'); else if (t.fx === 'silk') f('chirp'); else f('pop'); }
  const camOf = X => { const T = X.Tz(); return { x: (X.W() / 2 - X.sx(0)) / T, y: (X.H() / 2 - X.sy(0)) / T }; };
  // (R13 PD: STATS.updMs / drawMs, the time spent here, summed: the tests' frame cost)
  function update(L, dt) { const t00 = nowMs(); try { update0(L, dt); } finally { STATS.updMs = (STATS.updMs || 0) + nowMs() - t00; } }
  function update0(L, dt) { if (!L || L !== LIVE) return; const X = L.X; L.t += dt; fragTick(dt);
    // a blow landed (20l took the hit point): a few petals or glints shed, the jolt (drawn) runs from e.flash
    for (const P of L.list) { const e = P.e; if (!e) continue; if (e.hp < P._hp && !e.broken && P.pic) { STATS.hits++; P.hitT = L.t; const t = P.t, n = lowFx() ? 2 : 4;
        for (let i = 0; i < n; i++) { const [x, z] = spot(P, P.pic, 0.5, 0.95), a = Math.random() * TAU, v = 0.6 + Math.random(); if (t.fx === 'crystal' || t.fx === 'egg') frag(P, K_FACET, { x, z, vx: Math.cos(a) * v, vz: 1.5, life: 0.5, s: 0.05, col: t.cols[i % t.cols.length], g: 9, floor: t.mode === 'hang' ? null : 0 }); else frag(P, K_PETAL, { x, z, vx: Math.cos(a) * v, vz: 0.8, rot: a, vr: 4, life: 0.8, s: 0.08, col: t.cols[i % t.cols.length], g: 2, drag: 1.6, floor: t.mode === 'hang' ? null : 0 }); } } P._hp = e.hp; }
    // which are near the view: those (and those still throwing pieces) stand among the rift's objects this frame, depth-sorted with the pet
    const objs = L.objs; if (!objs) return; const T = X.Tz(), cam = camOf(X), rr = Math.hypot(X.W(), X.H()) / 2 / T + 3.5; let nv = 0;
    for (const P of L.list) { const v = (Math.abs(P.x - cam.x) < rr && Math.abs(P.y - cam.y) < rr) || P.nf > 0; P.vis = v; if (v) nv++;
      if (v && !P.inObjs) { objs.push(P.o); P.inObjs = true; } else if (!v && P.inObjs) { const i = objs.indexOf(P.o); if (i >= 0) objs.splice(i, 1); P.inObjs = false; } }
    STATS.vis = nv; }
  function drawProp(c, P, Xs, Ys, T) { const t00 = nowMs(); try { drawProp0(c, P, Xs, Ys, T); } finally { STATS.drawMs = (STATS.drawMs || 0) + nowMs() - t00; } }
  function drawProp0(c, P, Xs, Ys, T) { const L = P.L; if (!L || L !== LIVE) return; const t = P.t, X = L.X, e = P.e, ppt = T * kOf(c), p = pic(t.id, ppt * P.k); if (p) { P.pic = p; refit(P); } const q = P.pic; const now = L.t, calmM = still(), lf = lowFx();
    if (q) { const k = T / q.s * P.k, A = q.an.foot, bk = e && e.broken;
      if (!bk) { const sw = calmM || lf ? 0 : Math.sin(now * 0.9 + P.ph) * (t.fx === 'bloom' ? 0.018 : 0.006), jl = e && e.flash > 0 && !calmM ? Math.sin(now * 70) * T * 0.06 * Math.min(1, e.flash * 9) : 0;
        c.save(); c.translate(Xs + jl, Ys); if (sw) c.rotate(sw); if (P.fl) c.scale(-1, 1); c.drawImage(q.cv, -A[0] * k, -A[1] * k, q.cv.width * k, q.cv.height * k);
        if (e && e.flash > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(0.5, e.flash * 4); c.drawImage(q.cv, -A[0] * k, -A[1] * k, q.cv.width * k, q.cv.height * k); }
        c.restore(); STATS.drawn++;
        if (t.halo && !lf) { const f = calmM ? 1 : 0.8 + 0.2 * Math.sin(now * 1.7 + P.ph); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16 * f; const r = T * (t.w * 0.45) * P.k, hy = (t.mode === 'hang' ? 0.5 : -0.55) * t.h * T * P.k; c.drawImage(glowS(t.glow), Xs - r, Ys + hy - r, r * 2, r * 2); c.restore(); } }
      else { const S = stumpOf(q, t);
        c.save(); c.translate(Xs, Ys); if (P.fl) c.scale(-1, 1); c.drawImage(S.cv, -A[0] * k, -A[1] * k, q.cv.width * k, q.cv.height * k); c.restore();
        const age = X.g.t - (P.brokeT == null ? -99 : P.brokeT); if (age < 0.16) { const a = 1 - age / 0.16, sc = 1 + age * 0.8; c.save(); c.translate(Xs, Ys); c.scale(sc * (P.fl ? -1 : 1), sc); c.globalAlpha = a * 0.85; c.globalCompositeOperation = 'lighter'; c.drawImage(q.cv, -A[0] * k, -A[1] * k, q.cv.width * k, q.cv.height * k); c.restore(); } } }
    if (P.nf > 0) drawFrags(c, P, Xs, Ys, T); }
  function drawFrags(c, P, Xs, Ys, T) { const calmM = still(); c.save();
    for (const f of F) { if (!f.on || f.P !== P) continue; const a = Math.min(1, f.life / Math.min(0.4, f.max * 0.5)), X0 = Xs + f.x * T, Y0 = Ys + (f.d * GY - f.z * ZK) * T;
      if (f.k === K_CHUNK && f.img && f.img.cv) { const s = f.s * T * P.k; c.globalAlpha = a; c.save(); c.translate(X0, Y0); if (P.fl) c.scale(-1, 1); c.rotate(f.rot); c.drawImage(f.img.cv, -f.ax * s, -f.ay * s, f.img.cv.width * s, f.img.cv.height * s); c.restore(); }
      else if (f.k === K_PETAL || f.k === K_LEAF) { const s = f.s * T / 12; c.globalAlpha = a; c.save(); c.translate(X0, Y0); c.rotate(f.rot); c.scale(s, s * (calmM ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(f.sp + f.life * 7)))); c.drawImage(spr(f.k === K_LEAF ? 'leaf' : 'petal', f.col), -16, -16); c.restore(); }
      else if (f.k === K_FACET) { const s = f.s * T / 14; c.globalAlpha = a; c.save(); c.translate(X0, Y0); c.rotate(f.rot); c.scale(s, s); c.drawImage(spr('facet', f.col), -16, -16); c.restore(); }
      else if (f.k === K_DROP) { const s = f.s * T / 11; c.globalAlpha = a; c.drawImage(spr('drop', f.col), X0 - 16 * s, Y0 - 16 * s, 32 * s, 32 * s); }
      else if (f.k === K_MOTH) { const s = f.s * T / 16, fr = calmM ? 0 : Math.sin(f.life * 30) > 0 ? 0 : 1; c.globalAlpha = a; c.drawImage(spr(fr ? 'moth2' : 'moth', f.col), X0 - 16 * s, Y0 - 16 * s, 32 * s, 32 * s); }
      else if (f.k === K_RING) { const u = 1 - f.life / f.max; c.globalAlpha = (1 - u) * 0.7; c.strokeStyle = f.col; c.lineWidth = Math.max(1, T * 0.03); ellP(c, X0, Y0, T * (0.1 + u * 0.4), T * (0.05 + u * 0.18)); c.stroke(); } }
    c.globalCompositeOperation = 'lighter';
    for (const f of F) { if (!f.on || f.P !== P) continue; const a = Math.min(1, f.life / Math.min(0.4, f.max * 0.5)), X0 = Xs + f.x * T, Y0 = Ys + (f.d * GY - f.z * ZK) * T;
      if (f.k === K_MOTE) { const r = f.s * T * (0.8 + 0.4 * Math.sin(f.sp + f.life * 11)); c.globalAlpha = a * 0.9; c.drawImage(glowS(f.col), X0 - r * 2, Y0 - r * 2, r * 4, r * 4); }
      else if (f.k === K_FACET) { const r = f.s * T * 1.6; c.globalAlpha = a * 0.5; c.drawImage(glowS(f.col), X0 - r, Y0 - r, r * 2, r * 2); }
      else if (f.k === K_LIGHT) { const u = 1 - f.life / f.max, r = f.s * T * (0.6 + u * 0.9), Y1 = Y0 - u * T * 0.4; c.globalAlpha = Math.pow(1 - u, 1.4) * 0.75; c.drawImage(glowS(f.col), X0 - r, Y1 - r, r * 2, r * 2); c.globalAlpha *= 0.7; c.drawImage(glowS('#FFFFFF'), X0 - r * 0.4, Y1 - r * 0.4, r * 0.8, r * 0.8); }
      else if (f.k === K_MOTH) { const r = f.s * T * 1.4; c.globalAlpha = a * 0.35; c.drawImage(glowS(f.col), X0 - r, Y0 - r, r * 2, r * 2); } }
    c.restore(); }

  /* ======================= the hooks ======================= */
  // (the Love door's exploration stage: R13_LOVE.STAGE, and any stage of the rift still made by its makeLove)
  function wrapMake(S) { if (!S || typeof S.make !== 'function' || S.make.__lp) return; const m0 = S.make;
    const f = function (X, self) { const mod = m0.apply(this, arguments); try { if (mod && !off()) { const L = attach(X, self, mod); if (L) { const u0 = mod.update; mod.update = function (dt) { const r = u0 ? u0.apply(this, arguments) : undefined; try { update(L, dt); } catch (e) { if (!STATS.err && typeof console !== 'undefined') console.warn('R13_LOVE_PROPS update', e); STATS.err = String(e); } return r; }; } } } catch (e) { if (typeof console !== 'undefined') console.warn('R13_LOVE_PROPS', e); } return mod; };
    f.__lp = 1; f.__lp0 = m0; S.make = f; }
  function hookStage() { const RL = typeof R13_LOVE !== 'undefined' ? R13_LOVE : null; if (!RL || !RL.STAGE) return false; const ml = RL.makeLove; wrapMake(RL.STAGE);
    try { const st = typeof R13 !== 'undefined' && R13 && R13.Rf && R13.Rf.stages; if (Array.isArray(st)) for (const S of st) if (S && S !== RL.STAGE && S.make === ml) wrapMake(S); } catch (e) { /* (no rift) */ } return true; }
  function preload(Pp) { if (off()) return []; let ppt = 48; try { ppt = Pp.Tz() * kOf(Pp.c); } catch (e) { ppt = 48; } return TYPES.map(t => () => { try { pic(t.id, ppt); } catch (e) {} }); }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__lprops) { Rf.__lprops = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13love') b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  function release() { for (const [, p] of PIC) if (p && p.cv) p.cv.width = p.cv.height = 1; PIC.clear(); for (const k in HAVE) delete HAVE[k]; for (const k in WANT) delete WANT[k];
    for (const f of F) { f.on = false; f.P = null; f.img = null; } for (const C of CUTS) { if (C.cv) C.cv.width = C.cv.height = 1; C.cv = null; C.busy = false; }
    for (const id in DEF) { const G = DEF[id].G; if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]); G.MESH = null; }
    LIVE = null; STATS.released++; }
  hookStage(); hookRift();
  if (typeof setTimeout === 'function') setTimeout(() => { hookStage(); hookRift(); }, 0);
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__lpropsRel) { const c0 = GD.create; GD.__lpropsRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { if (LIVE || PIC.size) release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  /* (tests) */
  function timeBake(id, ppt) { const t0 = nowMs(); let p = null; try { p = glBase() ? glPic(DEF[id], ppt) : null; } catch (e) { p = null; } const ms = nowMs() - t0; const r = { ms: +ms.toFixed(1), w: p ? p.cv.width : 0, h: p ? p.cv.height : 0, gl: !!p }; if (p) p.cv.width = p.cv.height = 1; return r; }
  function picURL(id, ppt, flat) { const p = flat ? flatPic(BY[id], ppt) : pic(id, ppt); return p ? p.cv.toDataURL('image/png') : null; }
  // (tests) the earlier dungeons' density: generated Tower floors' props and pots per walkable tile
  function floorDensity(ns) { const out = []; try { for (const n of ns) { const F = floorDef(n); if (F.fiend) continue; let sd = n * 977 + 1; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const Mp = genFloor(F, R); let w = 0; for (let i = 0; i < Mp.G.length; i++) if (Mp.G[i] !== T_SOLID && Mp.G[i] !== T_GAP) w++; const k = Mp.props.size + (Mp.pots || []).length; out.push({ n, biome: F.biome, props: Mp.props.size, pots: (Mp.pots || []).length, walk: w, per100: +(k / w * 100).toFixed(1) }); } } catch (e) { out.push(String(e)); } return out; }
  function tris() { const o = {}; for (const id in DEF) { const G = DEF[id].G; if (G.MESH) { let n = 0; for (const k in G.MESH) n += G.MESH[k] ? G.MESH[k].ntri : 0; o[id] = n; } } return o; }
  const API = { TYPES, BY, DEF, attach, update, release, picURL, timeBake, tris, floorDensity, burst, frags: F, get stats() { return Object.assign({ live: !!LIVE, gl: glBase(), picN: PIC.size, fragLive: F.filter(f => f.on).length }, STATS); }, get live() { return LIVE; } };
  if (HAS_W) window.R13_LOVE_PROPS = API;
  return API;
})();
