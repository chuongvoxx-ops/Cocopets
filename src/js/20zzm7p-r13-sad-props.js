/* ---------- (R13 Sadness props) R13_SAD_PROPS: twenty kinds of breakable glass sculptures and miniature buildings in The Rain That Remembers ----------
   The brief (docs/RIFT13-BRIEF-2.md section 3, the Sadness column) and the user's concept art for them (62bbf8e5: willow, heron, swan,
   whale, jellyfish mobile, clasped hands; 471d26f6: teardrop monument, music box, ship in a bottle, chandelier, glass clock tower, slate
   cottage, canal house, bakery; cc756f7a: boathouse, chapel, observatory, greenhouse, glass-arched bridge, streetlamp with a town inside):
   delicate glass on deep lapis plinths with gold trim, a little night town painted inside the glass, and small wet stone buildings
   with warm windows. They line the wet streets, the roofs, the lake's underside (the ceiling) and the wall; the glass catches the
   aqua sky.
   THE TWENTY (TYPES below; each a GLM model, its own silhouette and construction):
     glass  1 willow (blown-glass weeping willow), 2 heron (stained glass), 3 swan (crystal), 4 whale (on a plinth), 5 jelly (spun-glass
            jellyfish mobile), 6 hands (two clasped hands), 7 tear (hollow teardrop monument), 8 musicbox (frosted glass), 9 ship (a
            ship in a bottle), 10 chandelier (dripping with rain), 11 clocktw (a miniature glass clock tower), 19 bridge (a model stone
            bridge with glass arches), 20 lamp (a glass streetlamp with a model town inside)
     houses 12 cottage (slate-roofed), 13 canal (a crooked canal house on stilts), 14 bakery (glass-fronted), 15 boathouse (abandoned),
            16 chapel (with a bell gable), 17 observatory (a glass dome), 18 greenhouse (glass-roofed)
   THE BREAKABLES are the engine's own (20l DunResidue's EXTRA pieces through X.breakable, with a BODY through X.propBody): the same
   damage handling (normal shots crossing a body, swings, areas and ults: 1 / 2 / 3 blows), hit feedback (the engine's flash, sparks and
   thud), sound, loot (the engine's 35% coin) and persistence (broken for the rest of the floor; a new floor builds them again, as every
   dungeon's props). They are not monsters (never counted toward the 200) and not tiles: nothing is blocked or opened by them, the
   walks stay as the map made them. Each piece's hit box is its picture's box in the world, turned with the surface it stands on.
   PER KIND, a hit: glass gets a fine bright crack (one more each blow) and a tink; a house sheds roof tiles. Broken: glass flashes along
   its cracks, then scatters into bright fragments cut from its own picture (with glints, droplets, leaves, bells drifting down, notes
   of the music box falling, the clock's last stroke...) and a fading chime; a house's warm windows go dark, its roof tiles slide off,
   then it settles into pieces and dust (the canal house topples). Debris falls toward the surface the piece stood on (its local
   gravity: the floor, the lake's underside, the wall), fades within ~1.4 s and is only a picture (it never blocks).
   PLACEMENT (once a stage, from the map): along the rims of every walk (lining the streets, roofs and the tower's terraces), on the
   lake's underside and the wall, spaced like a Rift 12 dungeon's props, ordered from the start (the first a few tiles from the pier);
   houses come in small clusters; clear of the wells and their landings, the plank bridges, the boss platform, the tower's door and
   plinth, the window sill's walk, the start, the lamps and chimney stacks. Every kind at least three times.
   (R13 PD, brief 3 section 2) Then about as many again (71) in clusters of 2..5 of mixed kinds, a little smaller and unevenly spaced, on
   the broad streets, roofs and the lake's underside near the brood's packs (R13.propClusters / R13.packsOf, 20zzm); off the wells'
   approaches and landings and every narrow way. window.__R13_PROPS_MORE = 0: no clusters.
   COST: every model rendered ONCE a zoom into a picture (seen from a lower camera than the street's, about 32 deg, in a three-quarter
   turn of its own, as in the concept art; houses also once dark), and cut once into its pieces (on the loading screen); a frame lays pictures down; a
   break cuts its picture into pieces once a kind (pooled); 260 pooled fragments. Materials SP-SAD-PROPS-MAT 2200..2229 (glass, gilt,
   lapis, water, porcelain, cork, windows, flame, sailcloth, opal, awning, foliage) and SS-SAD-SCENE-MAT 1900..1919 (stone, slate,
   brick, timber, iron, brass, the clock face). Without WebGL (or on a software rasteriser unless window.__R13_GL = 1) each kind is a
   plain 2D painting. lowFx: coarser meshes, fewer pieces and glints; reduced motion: no jolt, the pieces fade where they break.
   window.__R13_SPROPS = 0: none placed (the stage as before). Meshes and pictures are let go with the scene's (the dungeon's close).
   API (global R13_SAD_PROPS): attach(X, o) (makeSad), TYPES, DEF, bake(name, s, dark), preload(Pp), release(), stats, live. */
var R13_SAD_PROPS = (() => {
  const S0 = typeof R13_SAD_SCENE !== 'undefined' ? R13_SAD_SCENE : null; if (!S0 || !S0.kit) return null;
  const K = S0.kit, { glow, mkc, hash, I3 } = K;
  const GY = 0.53, ZK = 0.848;   // (the props' own camera: lower than the scene's (46 deg), about 32 deg over the street, as in the concept art: their fronts, windows and the town in the glass face the eye)
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const off = () => win('__R13_SPROPS') === 0 || win('__R13_SCENE') === 0;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const still = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u;
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? cl(Math.hypot(m.a, m.b), 0.5, 4) : 1) * DRAWK.world /* v680 */; };
  const STATS = { placed: 0, byType: {}, pics: 0, gl: 0, flat: 0, bakeMs: 0, cuts: 0, hits: 0, breaks: 0, frags: 0, fragPeak: 0, drawn: 0, drawMs: 0, breakMs: 0, released: 0, log: [] };

  /* ======================= the models (model units = tiles; x east, y toward the viewer, z up; the foot at the origin) ======================= */
  const GT = 2200, GS = 2200.1, GF = 2200.2, GC = 2200.3, GP = 2200.4, AU = 2201, LP = 2201.1, WA = 2201.2, PO = 2201.3, CK = 2201.4,
    WN = 2202, FL = 2202.1, SA = 2202.2, OP = 2202.3, AW = 2202.4, LF = 2203, HY = 2203.1;
  const STONE = 1900, STONE_R = 1900.1, TRIM = 1900.2, MOSS = 1900.4, SLATE = 1901, BRICK = 1901.1, TIMBER = 1901.3, PLANK = 1901.4, IRON = 1902, BRASS = 1902.1, CREAM = 1902.3, ROPE = 1902.4, DIAL = 1903;
  const town = z => 10 + z;   // (a glass part's third attribute: the painted town's horizon at z)
  const bez = (P, n) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, c = 3 * u * u * (1 - u), d = u ** 3; o.push([0, 1, 2].map(k => a * P[0][k] + b * P[1][k] + c * P[2][k] + d * P[3][k])); } return o; };
  // a bent tube along points (radii r0 -> r1), round at its joints
  const path = (B, pts, r0, r1, m, seg) => { for (let i = 0; i < pts.length - 1; i++) { const u0 = i / (pts.length - 1), u1 = (i + 1) / (pts.length - 1); B.tube(pts[i], pts[i + 1], lerp(r0, r1, u0), lerp(r0, r1, u1), m, { seg: seg || 8, cap0: i === 0 ? 'round' : false, cap1: 'round' }); } };
  const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sweep = (B, pts, r0, r1, m, seg, closed) => { const n = pts.length, Tg = pts.map((p, i) => K.vnrm(closed ? vsub(pts[(i + 1) % (n - 1)], pts[(i + n - 2) % (n - 1)]) : vsub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])));
    let N = Math.abs(Tg[0][2]) < 0.9 ? K.vnrm(K.vcross(Tg[0], [0, 0, 1])) : K.vnrm(K.vcross(Tg[0], [1, 0, 0])); const Ns = [], Bs = [];
    for (let i = 0; i < n; i++) { N = K.vnrm(vsub(N, K.vmul(Tg[i], vdot(N, Tg[i])))); Ns.push(N); Bs.push(K.vcross(Tg[i], N)); }
    const rad = u => (typeof r0 === 'function' ? r0(u) : lerp(r0, r1, u));
    B.surf((u, v) => { const i = Math.round(u * (n - 1)), a = v * TAU, r = rad(u), p = pts[i]; return [p[0] + (Ns[i][0] * Math.cos(a) + Bs[i][0] * Math.sin(a)) * r, p[1] + (Ns[i][1] * Math.cos(a) + Bs[i][1] * Math.sin(a)) * r, p[2] + (Ns[i][2] * Math.cos(a) + Bs[i][2] * Math.sin(a)) * r]; }, n - 1, seg || 10, () => m, { flip: true });
    if (!closed) { B.sph(pts[0], rad(0) * 0.98, m, seg || 10); B.sph(pts[n - 1], rad(1) * 0.98, m, seg || 10); } };
  // a round tier (a lathe round z at c): profile [[z, r], ...]
  const tier = (B, c, prof, m, seg) => { B.at(c); K.upLathe(B, prof, m, { seg: seg || 24 }); B.pop(); };
  // a lapis disc plinth with a gilt rim (r, h), optionally squashed along y
  const plinthR = (B, r, h, ky) => { B.push([1, 0, 0], [0, ky || 1, 0], [0, 0, 1], [0, 0, 0]); K.upLathe(B, [[0, 0.001], [0, r], [h * 0.75, r * 1.02], [h, r * 0.96], [h, 0.001]], LP, { seg: 30 }); B.tor([0, 0, h * 0.82], r * 1.0, 0.022, AU, { seg: 30, rseg: 5 }); B.tor([0, 0, 0.012], r * 1.0, 0.016, AU, { seg: 30, rseg: 4 }); B.pop(); };
  const plinthS = (B, w, d, h) => { B.box([0, 0, h / 2], [w, d, h / 2], 0.03, LP); for (const z of [0.015, h - 0.015]) { B.box([0, d + 0.005, z], [w + 0.01, 0.014, 0.014], 0.004, AU); B.box([w + 0.005, 0, z], [0.014, d + 0.01, 0.014], 0.004, AU); B.box([-w - 0.005, 0, z], [0.014, d + 0.01, 0.014], 0.004, AU); } for (const sx of [-1, 1]) B.box([sx * (w - 0.06), d + 0.008, h / 2], [0.012, 0.01, h / 2 - 0.02], 0.004, AU); };
  // a window facing +y on a wall (my window material: lit / dark by the pass's glow), framed in stone, a cross of mullions; arched when ar
  const winF = (B, c, hw, hh, ar) => K.winY(B, c, hw, hh, WN, ar);
  const done = (B, G, G2) => { const o = { body: B.done(), glass: G.done() }; if (G2) o.glass2 = G2.done(); return o; };

  function willow(q) { const B = GLM.builder(q), G = GLM.builder(q); plinthR(B, 0.56, 0.13);
    G.aux(town(0.42)); sweep(G, bez([[0.04, 0, 0.1], [0.36, 0.04, 0.45], [-0.32, -0.04, 0.82], [0.04, 0, 1.22]], 14), u => 0.17 - 0.09 * u + 0.05 * Math.max(0, 1 - u * 6), 0, GT, 12); G.aux(1);
    const top = [0.04, 0, 1.2], R = K.rnd(31);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.35, dx = Math.cos(a), dy = Math.sin(a) * 0.55, L = 0.62 + R() * 0.18, br = bez([top, [top[0] + dx * L * 0.35, dy * L * 0.35, 1.52], [top[0] + dx * L * 0.75, dy * L * 0.75, 1.5], [top[0] + dx * L, dy * L, 1.28]], 5);
      sweep(G, bez([top, [top[0] + dx * L * 0.35, dy * L * 0.35, 1.52], [top[0] + dx * L * 0.75, dy * L * 0.75, 1.5], [top[0] + dx * L, dy * L, 1.28]], 10), 0.05, 0.02, GT, 7);
      for (const u of [2, 3, 4, 5]) { const p = br[u], n = 4 + Math.round(R() * 3); for (let k = 0; k < n; k++) { const z = p[2] - 0.06 - k * 0.11, sw = Math.sin(k * 0.9 + i) * 0.03;
          G.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [p[0] + sw, p[1], z]); G.ell([0, 0, 0], [0.04, 0.03, 0.085], GC, { seg: 6, rings: 4 }); G.pop(); }
        B.sph([p[0], p[1], p[2] - 0.08 - n * 0.11], 0.026, WA, 6); } }
    return done(B, G); }
  function heron(q) { const B = GLM.builder(q), G = GLM.builder(q); plinthR(B, 0.4, 0.11);
    // the reeds: gilt cattails, crystal blades
    for (const [x, y, h] of [[-0.24, -0.05, 0.62], [-0.3, 0.06, 0.5], [0.26, -0.02, 0.56]]) { B.tube([x, y, 0.1], [x, y, h], 0.012, 0.01, AU, { seg: 5 }); B.ell([x, y, h + 0.05], [0.028, 0.028, 0.07], CK, { seg: 7, rings: 4 }); }
    for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36, x = (i < 3 ? -0.22 : 0.24) + Math.sin(i) * 0.04; G.crystal([x, 0.04, 0.1], [x + Math.sin(a) * 0.12, 0.05, 0.36 + (i % 3) * 0.06], 0.025, GC, { n: 4, thin: 0.35, seed: i }); }
    // legs: one standing, one raised
    B.tube([0.02, 0, 0.11], [0.04, 0, 0.86], 0.016, 0.014, AU, { seg: 6 }); path(B, [[0.08, 0.02, 0.86], [0.2, 0.06, 0.62], [0.07, 0.07, 0.5], [0.0, 0.07, 0.53]], 0.014, 0.011, AU, 6);
    for (const a of [-0.6, 0, 0.6]) B.tube([0.02, 0, 0.12], [0.02 + Math.sin(a) * 0.1, Math.cos(a) * 0.06, 0.11], 0.01, 0.006, AU, { seg: 4 });
    // the body (stained glass, the town in it), the folded wing, the tail feathers
    G.aux(town(1.02)); G.push([Math.cos(0.5), 0, -Math.sin(0.5)], [0, 1, 0], [Math.sin(0.5), 0, Math.cos(0.5)], [0.05, 0, 1.05]); G.ell([0, 0, 0], [0.17, 0.15, 0.3], GS, { seg: 14, rings: 10 }); G.pop();
    G.push([Math.cos(0.42), 0, -Math.sin(0.42)], [0, 1, 0], [Math.sin(0.42), 0, Math.cos(0.42)], [0.1, 0.09, 1.0]); G.ell([0, 0, 0], [0.12, 0.07, 0.33], GS, { seg: 12, rings: 8 }); G.pop(); G.aux(1);
    for (let i = 0; i < 3; i++) G.crystal([0.2, 0.02 * i, 0.82], [0.36 + i * 0.03, 0.03 * i, 0.56 - i * 0.04], 0.04, GS, { n: 4, thin: 0.3, seed: i + 3 });
    // the neck (an S), the head, the gilt beak, the crest
    const nk = bez([[-0.02, 0, 1.28], [-0.16, 0, 1.45], [0.1, 0, 1.6], [-0.06, 0, 1.78]], 12); sweep(G, nk, 0.065, 0.042, GT, 10);
    G.ell([-0.08, 0, 1.8], [0.075, 0.055, 0.06], GT, { seg: 10, rings: 6 }); B.tube([-0.14, 0, 1.79], [-0.44, 0, 1.75], 0.022, 0.002, AU, { seg: 6, cap0: 'round', cap1: false });
    B.sph([-0.11, 0.05, 1.82], 0.012, LP, 6);
    for (let i = 0; i < 3; i++) G.crystal([-0.04, 0, 1.84], [0.16 + i * 0.03, 0, 1.92 - i * 0.05], 0.014, GS, { n: 3, thin: 0.4, seed: i + 7 });
    return done(B, G); }
  function swan(q) { const B = GLM.builder(q), G = GLM.builder(q), G2 = GLM.builder(q);
    // a still pool of glass under it (the base)
    B.push([1, 0, 0], [0, 0.62, 0], [0, 0, 1], [0.05, 0, 0]); K.upLathe(B, [[0, 0.001], [0, 0.66], [0.05, 0.68], [0.07, 0.001]], LP, { seg: 30 }); B.pop();
    G.aux(town(0.28)); G.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0.08, 0, 0.3]); G.ell([0, 0, 0], [0.56, 0.32, 0.28], GC, { seg: 16, rings: 9, th0: 0, th1: PI * 0.88 }); G.pop();
    G.aux(1); sweep(G, bez([[-0.32, 0, 0.42], [-0.6, 0, 0.75], [-0.16, 0, 1.0], [-0.42, 0, 1.22]], 14), 0.11, 0.058, GC, 12);
    G.ell([-0.47, 0, 1.24], [0.1, 0.07, 0.075], GC, { seg: 10, rings: 6 });
    B.tube([-0.55, 0, 1.22], [-0.72, 0, 1.1], 0.03, 0.006, AU, { seg: 6, cap1: false }); B.sph([-0.5, 0.05, 1.27], 0.014, LP, 5);
    // the raised wings: a fan of cut crystal blades, violet toward the tips
    for (let s = 0; s < 2; s++) for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.13, y = (s ? -0.12 : 0.16) - 0.012 * i * (s ? -1 : 1), L = (0.62 + 0.5 * Math.sin(i / 8 * PI * 0.85 + 0.35)) * (s ? 0.9 : 1);
      G2.crystal([-0.05 + i * 0.06, y, 0.48], [-0.05 + i * 0.06 + Math.cos(a) * L, y * 1.4, 0.48 + Math.sin(a) * L * 1.1], 0.085, GC, { n: 4, thin: 0.3, seed: i + s * 9, bend: 0.1 }); }
    return done(B, G, G2); }
  function whale(q) { const B = GLM.builder(q), G = GLM.builder(q); plinthS(B, 0.62, 0.24, 0.17);
    for (const x of [-0.24, 0.24]) { B.tube([x, 0, 0.17], [x, 0, 0.5], 0.022, 0.018, AU, { seg: 7 }); tier(B, [x, 0, 0.17], [[0, 0.05], [0.04, 0.04], [0.05, 0.001]], AU, 10); B.sph([x, 0, 0.5], 0.03, AU, 7); }
    G.aux(town(0.66)); G.push([1, 0, 0], [0, 1, 0], [0, 0, 0.92], [0, 0, 0.7]);
    G.lathe([[-0.74, 0.001], [-0.72, 0.1], [-0.62, 0.19], [-0.42, 0.25], [-0.12, 0.26], [0.18, 0.21], [0.42, 0.13], [0.62, 0.06], [0.72, 0.03]], GT, { seg: 18 }); G.pop(); G.aux(1);
    // the tail stock rising, the flukes; the long pectoral fins
    sweep(G, bez([[0.66, 0, 0.7], [0.8, 0, 0.74], [0.9, 0, 0.84], [0.98, 0, 1.0]], 8), 0.05, 0.03, GT, 9);
    for (const s of [-1, 1]) { const a = s * 0.95; G.push([Math.cos(a), Math.sin(a), 0.25], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [1.0, 0, 1.0]); G.ell([0.15, 0, 0], [0.17, 0.065, 0.022], GT, { seg: 10, rings: 5 }); G.pop(); }
    for (const s of [-1, 1]) { G.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [-0.32, s * 0.2, 0.55]); G.push([Math.cos(-0.7), 0, Math.sin(-0.7)], [0, 1, 0], [-Math.sin(-0.7), 0, Math.cos(-0.7)], [0, 0, 0]); G.ell([0.18, 0, 0], [0.24, 0.025, 0.06], GC, { seg: 10, rings: 5 }); G.pop(); G.pop(); }
    B.sph([-0.5, 0.17, 0.74], 0.025, LP, 6); for (let i = 0; i < 6; i++) B.sph([-0.6 + i * 0.12, 0.05, 0.93 - Math.abs(i - 2.5) * 0.008], 0.014, AU, 5);
    return done(B, G); }
  function jelly(q) { const B = GLM.builder(q), G = GLM.builder(q); plinthR(B, 0.34, 0.1);
    B.tube([0, -0.02, 0.1], [0, -0.02, 1.9], 0.026, 0.02, AU, { seg: 8 }); tier(B, [0, -0.02, 0.1], [[0, 0.07], [0.08, 0.04], [0.12, 0.03], [0.12, 0.001]], AU, 12);
    // the crescent bar (gilt, a lapis band), its hook, its chains
    B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 1.3]); B.tor([0, 0, 0], 0.62, 0.032, AU, { seg: 30, rseg: 6, ph0: PI * 0.22, ph1: PI * 0.78 }); B.tor([0, 0, 0], 0.56, 0.022, LP, { seg: 26, rseg: 5, ph0: PI * 0.26, ph1: PI * 0.74 }); B.pop();
    B.torX([0, -0.02, 2.0], 0.06, 0.012, AU, { seg: 12, rseg: 4 });
    const hang = [[-0.4, 1.76, 1.34], [0, 1.92, 1.1], [0.4, 1.76, 1.38]];
    hang.forEach(([x, z0, z1], j) => { B.tube([x, 0.02, z0], [x, 0.02, z1 + 0.16], 0.006, 0.006, AU, { seg: 4 });
      G.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, 0.02, z1]);
      G.ell([0, 0, 0], [0.16, 0.16, 0.14], OP, { seg: 16, rings: 6, th0: 0, th1: PI / 2 }); G.tor([0, 0, 0.005], 0.155, 0.016, GC, { seg: 16, rseg: 4 });
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, r = 0.12, x0 = Math.cos(a) * r, y0 = Math.sin(a) * r * 0.8, L = 0.32 + (k % 3) * 0.08; path(G, [[x0, y0, 0], [x0 * 1.1 + 0.02, y0, -L * 0.35], [x0 * 0.8 - 0.02, y0, -L * 0.7], [x0 + 0.01, y0, -L]], 0.011, 0.004, GC, 4); }
      for (let k = 0; k < 3; k++) path(G, [[(k - 1) * 0.04, 0.02, 0], [(k - 1) * 0.06 + 0.03, 0.02, -0.2], [(k - 1) * 0.05 - 0.02, 0.02, -0.38]], 0.022, 0.008, OP, 6);
      B.sph([(j - 1) * 0.06, 0.04, z1 - 0.5], 0.02, WA, 6); G.pop(); });
    return done(B, G); }
  function hands(q) { const B = GLM.builder(q), G = GLM.builder(q), G2 = GLM.builder(q); plinthR(B, 0.66, 0.12, 0.55);
    for (const s of [-1, 1]) { sweep(B, bez([[s * 0.6, 0, 0.12], [s * 0.7, 0, 0.26], [s * 0.6, 0, 0.36], [s * 0.72, 0, 0.47]], 10), 0.045, 0.03, AU, 8); B.torY([s * 0.74, 0, 0.5], 0.08, 0.02, AU, { seg: 14, rseg: 4 }); B.torY([s * 0.58, 0.01, 0.3], 0.05, 0.012, AU, { seg: 12, rseg: 3 }); }
    // two forearms rising from the scrolls to a handshake in the middle: the left one clear aqua, the right one cobalt, each with the town inside
    [[-1, G], [1, G2]].forEach(([s, H]) => { H.aux(town(0.66));
      sweep(H, bez([[s * 0.86, 0, 0.5], [s * 0.6, 0, 0.58], [s * 0.36, 0, 0.7], [s * 0.2, 0, 0.76]], 8), u => 0.15 - 0.05 * u, 0, GT, 14);
      H.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [s * 0.07, s * 0.035, 0.77]); H.ell([0, 0, 0], [0.2, 0.1, 0.16], GT, { seg: 14, rings: 9 }); H.pop(); H.aux(1);
      // the fingers wrap over (the left hand's) or under (the right's) the other palm; the thumbs cross on top
      for (let k = 0; k < 4; k++) { const y = s * (0.055 - k * 0.0) + (k - 1.5) * 0.0, z = 0.86 - k * 0.055, x0 = s * 0.0, dir = -s;
        sweep(H, bez([[x0, s * 0.07, z], [x0 + dir * 0.12, s * 0.1, z + 0.02], [x0 + dir * 0.2, s * 0.06, z - 0.03], [x0 + dir * 0.22, s * -0.02, z - 0.06]], 6), 0.042, 0.032, GT, 8); }
      sweep(H, bez([[s * 0.1, -s * 0.07, 0.86], [s * 0.04, -s * 0.09, 0.92], [-s * 0.04, -s * 0.08, 0.93], [-s * 0.1, -s * 0.05, 0.9]], 6), 0.036, 0.028, GT, 8); });
    return done(B, G, G2); }
  function tear(q) { const B = GLM.builder(q), G = GLM.builder(q); plinthS(B, 0.36, 0.28, 0.12); B.box([0, 0, 0.17], [0.28, 0.21, 0.05], 0.02, LP); B.box([0, 0.215, 0.17], [0.28, 0.008, 0.01], 0.003, AU);
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; B.sph([Math.cos(a) * 0.38, Math.sin(a) * 0.3, 0.2], 0.025, AU, 6); }
    // the hollow drop: a thick glass ring, round below, drawn to a point above; gilt filigree up its right side
    const pt = t => [0.4 * Math.sin(t) * Math.sin(t / 2), 0, 0.86 - 0.62 * Math.cos(t)], N = 30, ring = [];
    for (let i = 0; i <= N; i++) ring.push(pt(i / N * TAU)); G.aux(town(0.62)); sweep(G, ring, 0.09, 0.09, GT, 12, true); G.aux(1);
    const fil = []; for (let i = 3; i <= 14; i++) { const p = pt(i / N * TAU); fil.push([p[0] * 1.24 + 0.01, 0.03, p[2] + 0.02]); } path(B, fil, 0.016, 0.01, AU, 5);
    for (let i = 4; i < 14; i += 3) { const p = pt(i / N * TAU); B.torY([p[0] * 1.3 + 0.03, 0.03, p[2]], 0.035, 0.008, AU, { seg: 10, rseg: 3 }); }
    B.tube([0, 0, 1.38], [0, 0, 0.98], 0.005, 0.005, AU, { seg: 4 }); B.ell([0, 0, 0.94], [0.04, 0.04, 0.05], WA, { seg: 8, rings: 5 }); B.tube([0, 0, 0.96], [0, 0, 1.02], 0.03, 0.002, WA, { seg: 8, cap1: false });
    return done(B, G); }
  function musicbox(q) { const B = GLM.builder(q), G = GLM.builder(q), G2 = GLM.builder(q);
    for (const [x, y] of [[-0.3, -0.16], [0.3, -0.16], [-0.3, 0.16], [0.3, 0.16]]) { B.sph([x, y, 0.05], 0.05, AU, 8); B.tube([x, y, 0.05], [x * 0.92, y * 0.92, 0.13], 0.03, 0.03, AU, { seg: 6 }); }
    // the frosted tub, its gilt rims, its dark velvet inside, the comb's brass drum, the porcelain dancer
    B.push([1, 0, 0], [0, 0.62, 0], [0, 0, 1], [0, 0, 0]); B.tor([0, 0, 0.13], 0.4, 0.025, AU, { seg: 28, rseg: 5 }); B.tor([0, 0, 0.47], 0.47, 0.026, AU, { seg: 28, rseg: 5 });
    K.upLathe(B, [[0.4, 0.001], [0.4, 0.44]], LP, { seg: 28 }); B.pop();
    G.push([1, 0, 0], [0, 0.62, 0], [0, 0, 1], [0, 0, 0]); K.upLathe(G, [[0.12, 0.38], [0.2, 0.42], [0.34, 0.47], [0.47, 0.47]], GF, { seg: 30 }); G.pop();
    B.tube([-0.2, 0.02, 0.46], [0.12, 0.02, 0.46], 0.05, 0.05, BRASS, { seg: 12, cap0: 'flat', cap1: 'flat' }); for (let i = 0; i < 7; i++) B.sph([-0.18 + i * 0.045, 0.07, 0.48], 0.01, AU, 4);
    B.tube([0.2, -0.02, 0.4], [0.2, -0.02, 0.56], 0.012, 0.012, AU, { seg: 5 });
    B.ell([0.2, -0.02, 0.62], [0.025, 0.02, 0.05], PO, { seg: 8, rings: 5 }); B.ell([0.2, -0.02, 0.58], [0.075, 0.075, 0.014], PO, { seg: 14, rings: 3 }); B.sph([0.2, -0.02, 0.7], 0.022, PO, 8);
    B.tube([0.2, -0.02, 0.66], [0.13, -0.02, 0.76], 0.008, 0.006, PO, { seg: 4 }); B.tube([0.2, -0.02, 0.66], [0.25, -0.02, 0.78], 0.008, 0.006, PO, { seg: 4 }); B.tube([0.2, -0.02, 0.56], [0.27, -0.02, 0.62], 0.009, 0.006, PO, { seg: 4 });
    // the key at its side
    B.tube([0.46, 0, 0.28], [0.58, 0, 0.28], 0.015, 0.015, AU, { seg: 6 }); B.torX([0.62, 0, 0.32], 0.045, 0.013, AU, { seg: 12, rseg: 4 }); B.torX([0.62, 0, 0.24], 0.045, 0.013, AU, { seg: 12, rseg: 4 });
    // the lid, open: a glass shell thrown back, the town inside it; its gilt rim
    G2.aux(town(0.82)); G2.push([1, 0, 0], [0, Math.cos(1.95), Math.sin(1.95)], [0, -Math.sin(1.95), Math.cos(1.95)], [0, -0.28, 0.48]); G2.ell([0, 0.28, 0], [0.44, 0.28, 0.05], GT, { seg: 20, rings: 8 }); G2.pop(); G2.aux(1);
    B.push([1, 0, 0], [0, Math.cos(1.95), Math.sin(1.95)], [0, -Math.sin(1.95), Math.cos(1.95)], [0, -0.28, 0.48]); B.push([1, 0, 0], [0, 0.64, 0], [0, 0, 1], [0, 0.28, 0]); B.tor([0, 0, 0], 0.44, 0.02, AU, { seg: 26, rseg: 4 }); B.pop(); B.pop();
    return done(B, G, G2); }
  function ship(q) { const B = GLM.builder(q), G = GLM.builder(q);
    B.box([0, 0, 0.04], [0.5, 0.18, 0.04], 0.015, TIMBER); B.box([0, 0.185, 0.04], [0.12, 0.005, 0.022], 0.003, AU);
    for (const x of [-0.3, 0.26]) { B.box([x, 0, 0.11], [0.06, 0.17, 0.04], 0.015, TIMBER); for (const sy of [-1, 1]) B.box([x, sy * 0.15, 0.19], [0.055, 0.03, 0.05], 0.012, TIMBER); }
    // the sea inside, the ship (hull, three masts, sails, a lit stern window)
    B.box([0, 0, 0.17], [0.56, 0.2, 0.04], 0.03, WA);
    B.push([1, 0, 0], [0, 0.55, 0], [0, 0, 0.7], [0, 0, 0.21]); B.ell([0, 0, 0], [0.3, 0.12, 0.1], TIMBER, { seg: 14, rings: 5, th0: PI / 2, th1: PI }); B.pop();
    B.box([0, 0, 0.215], [0.29, 0.06, 0.012], 0.005, PLANK); B.box([0.28, 0, 0.25], [0.04, 0.05, 0.03], 0.008, TIMBER); B.box([0.32, 0.02, 0.25], [0.004, 0.02, 0.015], 0, FL);
    for (const [x, h] of [[-0.16, 0.38], [0.02, 0.46], [0.18, 0.36]]) { B.tube([x, 0, 0.21], [x, 0, 0.21 + h], 0.009, 0.006, TIMBER, { seg: 5 });
      for (let k = 0; k < 3; k++) { const z0 = 0.27 + k * h * 0.3, w = 0.09 - k * 0.018; B.surf((u, v) => [x + (u - 0.5) * w * 2, 0.012 + Math.sin(u * PI) * 0.03, z0 + v * h * 0.26], 4, 2, () => SA); } }
    B.tube([-0.35, 0, 0.26], [-0.16, 0, 0.55], 0.004, 0.004, ROPE, { seg: 3 });
    // the bottle and its cork
    G.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0.42]); G.lathe([[-0.6, 0.001], [-0.6, 0.27], [-0.57, 0.31], [0.32, 0.31], [0.44, 0.2], [0.52, 0.12], [0.68, 0.11], [0.7, 0.13], [0.72, 0.11]], GP, { seg: 22 }); G.pop();
    B.tube([0.66, 0, 0.42], [0.84, 0, 0.42], 0.1, 0.11, CK, { seg: 12, cap0: 'flat', cap1: 'flat' }); B.torX([0.7, 0, 0.42], 0.12, 0.012, AU, { seg: 14, rseg: 4 });
    return done(B, G); }
  function chandelier(q) { const B = GLM.builder(q), G = GLM.builder(q); plinthR(B, 0.3, 0.1);
    B.tube([-0.25, 0, 0.1], [-0.25, 0, 1.86], 0.026, 0.02, AU, { seg: 8 }); tier(B, [-0.25, 0, 0.1], [[0, 0.07], [0.1, 0.04], [0.14, 0.03], [0.14, 0.001]], AU, 12);
    path(B, bez([[-0.25, 0, 1.86], [-0.25, 0, 2.06], [0.2, 0, 2.1], [0.24, 0, 1.92]], 7), 0.022, 0.016, AU, 8); B.tube([0.24, 0, 1.9], [0.24, 0, 1.62], 0.006, 0.006, AU, { seg: 4 });
    const cx = 0.24, kk = 1.35, oo = [-(kk - 1) * cx, 0, -(kk - 1) * 1.62]; for (const H of [B, G]) H.push([kk, 0, 0], [0, kk, 0], [0, 0, kk], oo);   // (the chandelier itself a third larger, hung from the same point)
    G.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [cx, 0, 0]); K.upLathe(G, [[1.0, 0.001], [1.02, 0.06], [1.12, 0.09], [1.22, 0.05], [1.32, 0.08], [1.46, 0.05], [1.6, 0.02]], GS, { seg: 14 }); G.pop();
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3, ex = cx + Math.cos(a) * 0.32, ey = Math.sin(a) * 0.32 * 0.8;
      path(B, bez([[cx, 0, 1.28], [cx + Math.cos(a) * 0.18, Math.sin(a) * 0.12, 1.12], [ex, ey, 1.12], [ex, ey, 1.28]], 5), 0.012, 0.01, AU, 5);
      tier(B, [ex, ey, 1.27], [[0, 0.001], [0, 0.045], [0.03, 0.03]], AU, 8); B.tube([ex, ey, 1.3], [ex, ey, 1.36], 0.014, 0.014, PO, { seg: 6 }); B.ell([ex, ey, 1.39], [0.012, 0.012, 0.025], FL, { seg: 6, rings: 4 });
      G.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [ex, ey, 1.3]); K.upLathe(G, [[0, 0.03], [0.06, 0.055], [0.12, 0.05], [0.13, 0.035]], GF, { seg: 10 }); G.pop();
      G.crystal([ex, ey, 1.2], [ex, ey, 1.04], 0.022, GC, { n: 5, seed: i }); B.sph([ex, ey, 0.96 - (i % 2) * 0.05], 0.014, WA, 5); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = cx + Math.cos(a) * 0.1, y = Math.sin(a) * 0.08; G.crystal([x, y, 1.08], [x, y, 0.92 - (i % 2) * 0.05], 0.02, GC, { n: 5, seed: i + 5 }); }
    G.crystal([cx, 0, 1.0], [cx, 0, 0.78], 0.04, GS, { n: 6, seed: 2 }); B.sph([cx + 0.03, 0.02, 0.6], 0.016, WA, 5); B.sph([cx - 0.05, 0.03, 0.42], 0.014, WA, 5);
    B.pop(); G.pop(); return done(B, G); }
  function clocktw(q) { const B = GLM.builder(q), G = GLM.builder(q); plinthS(B, 0.3, 0.28, 0.1); B.box([0, 0, 0.15], [0.25, 0.23, 0.05], 0.02, LP);
    const hw = 0.17; G.aux(town(0.52)); G.box([0, 0, 0.75], [hw, hw, 0.55], 0.01, GS); G.box([0, 0, 1.43], [hw + 0.03, hw + 0.03, 0.13], 0.01, GS); G.aux(1);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { B.box([sx * hw, sy * hw, 0.75], [0.018, 0.018, 0.56], 0.006, AU); B.tube([sx * (hw + 0.03), sy * (hw + 0.03), 1.56], [sx * (hw + 0.03), sy * (hw + 0.03), 1.76], 0.02, 0.002, AU, { seg: 5, cap1: false }); }
    for (const z of [0.2, 0.62, 1.0, 1.3, 1.56]) B.box([0, 0, z], [hw + 0.02 + (z > 1.25 ? 0.03 : 0), hw + 0.02 + (z > 1.25 ? 0.03 : 0), 0.016], 0.005, AU);
    // the dial (the scene's clock face), its gilt bezel and hands
    const Rd = 0.13, zc = 1.43, yf = hw + 0.035; B.surf((u, v) => [Math.sin(u * TAU) * v * Rd, yf, zc + Math.cos(u * TAU) * v * Rd], 24, 3, () => DIAL, { e: u => u, a: (u, v) => v, flip: true });
    B.torY([0, yf + 0.004, zc], Rd + 0.01, 0.012, AU, { seg: 22, rseg: 4 }); B.box([-0.035, yf + 0.012, zc + 0.02], [0.006, 0.003, 0.05], 0, BRASS); B.box([0.025, yf + 0.012, zc + 0.045], [0.005, 0.003, 0.075], 0, BRASS);
    // the spire (cobalt glass, gilt ribs) and its finial
    G.tube([0, 0, 1.58], [0, 0, 2.15], 0.2, 0.004, GS, { seg: 4, cap0: 'flat', cap1: false });
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; B.tube([Math.cos(a) * 0.2, Math.sin(a) * 0.2, 1.58], [0, 0, 2.15], 0.01, 0.006, AU, { seg: 4 }); }
    B.sph([0, 0, 2.17], 0.025, AU, 8); B.tube([0, 0, 2.18], [0, 0, 2.3], 0.008, 0.002, AU, { seg: 4 });
    return done(B, G); }
  // ---- the houses (their street at z 0, their front +y) ----
  function cottage(q) { const B = GLM.builder(q), G = GLM.builder(q), w = 1.0, d = 0.72, h = 0.52;
    B.box([0, 0, 0.04], [w / 2 + 0.06, d / 2 + 0.06, 0.04], 0.015, TRIM); B.box([0, 0, h / 2 + 0.04], [w / 2, d / 2, h / 2], 0.015, STONE);
    for (const sx of [-1, 1]) B.box([sx * w / 2, d / 2, h / 2 + 0.04], [0.035, 0.035, h / 2], 0.008, TRIM);
    B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0.04]); K.roofX(B, w, d, h, 0.42, 0.08, TIMBER); B.pop();
    B.push([0, 1, 0], [-1, 0, 0], [0, 0, 1], [0.2, 0.13, h + 0.04]); K.roofX(B, 0.3, 0.32, 0.0, 0.2, 0.05, STONE); B.pop(); winF(B, [0.2, 0.3, h + 0.12], 0.06, 0.07, false);
    K.chimney(B, [-0.34, -0.1], h, h + 0.6, 2, 0.08, 0.07);
    winF(B, [-0.28, d / 2 + 0.01, 0.3], 0.09, 0.1, false); winF(B, [0.3, d / 2 + 0.01, 0.3], 0.09, 0.1, false);
    B.box([0.02, d / 2 + 0.02, 0.2], [0.075, 0.015, 0.15], 0.005, TIMBER); B.box([0.02, d / 2 + 0.035, 0.36], [0.09, 0.02, 0.015], 0.005, TRIM);
    for (let i = 0; i < 2; i++) B.box([0.02, d / 2 + 0.06 + i * 0.05, 0.03 + i * 0.03 - 0.02], [0.11 - i * 0.02, 0.03, 0.025], 0.01, MOSS);
    B.box([-0.28, d / 2 + 0.06, 0.18], [0.1, 0.035, 0.025], 0.006, TIMBER); for (let i = 0; i < 4; i++) B.sph([-0.36 + i * 0.055, d / 2 + 0.06, 0.22], 0.03, HY, 6);
    B.tube([0.16, d / 2 + 0.06, 0.3], [0.16, d / 2 + 0.12, 0.3], 0.006, 0.006, IRON, { seg: 4 }); B.box([0.16, d / 2 + 0.12, 0.26], [0.022, 0.022, 0.035], 0.004, FL);
    return done(B, G); }
  function canal(q) { const B = GLM.builder(q), G = GLM.builder(q);
    B.push([1, 0, 0], [0, 0.6, 0], [0, 0, 1], [0, 0, 0]); K.upLathe(B, [[0, 0.001], [0, 0.5], [0.012, 0.001]], WA, { seg: 22 }); B.pop();
    for (const [x, y] of [[-0.26, -0.18], [0, -0.2], [0.26, -0.16], [-0.27, 0.2], [0.02, 0.21], [0.28, 0.18]]) B.tube([x, y, 0], [x * 0.94, y * 0.94, 0.42], 0.025, 0.022, PLANK, { seg: 6, cap0: 'flat' });
    for (const s of [-1, 1]) { B.tube([-0.26, s * 0.2, 0.06], [0.28, s * 0.18, 0.36], 0.012, 0.012, TIMBER, { seg: 4 }); B.tube([0.28, s * 0.18, 0.06], [-0.26, s * 0.2, 0.36], 0.012, 0.012, TIMBER, { seg: 4 }); }
    B.box([0, 0, 0.44], [0.36, 0.27, 0.025], 0.008, PLANK); for (let i = 0; i < 7; i++) B.tube([-0.33 + i * 0.11, 0.27, 0.46], [-0.33 + i * 0.11, 0.27, 0.56], 0.008, 0.008, TIMBER, { seg: 4 }); B.box([0, 0.27, 0.57], [0.35, 0.012, 0.012], 0.004, TIMBER);
    // the house leaning: brick, three floors of windows with dark shutters, a stepped gable
    const lean = 0.13; B.push([Math.cos(lean), 0, -Math.sin(lean)], [0, 1, 0], [Math.sin(lean), 0, Math.cos(lean)], [0, -0.02, 0.46]);
    const w = 0.27, d = 0.22, H = 1.0; B.box([0, 0, H / 2], [w, d, H / 2], 0.012, BRICK); for (const sx of [-1, 1]) B.box([sx * w, d, H / 2], [0.025, 0.025, H / 2], 0.006, TRIM);
    for (let k = 0; k < 4; k++) B.box([0, 0, H + 0.06 + k * 0.08], [w - k * 0.065, d, 0.04], 0.01, BRICK); B.box([0, 0, H + 0.38], [0.06, d + 0.01, 0.03], 0.008, TRIM); B.box([0, d - 0.01, H + 0.2], [0.04, 0.02, 0.05], 0.004, WN);
    for (let f = 0; f < 3; f++) { const z = 0.2 + f * 0.3; B.box([0, d + 0.01, z - 0.13], [w, 0.02, 0.012], 0.004, TRIM); for (const x of [-0.13, 0.13]) { winF(B, [x, d + 0.01, z], 0.065, 0.085, false); B.box([x - 0.1, d + 0.03, z], [0.025, 0.01, 0.085], 0.003, LP); B.box([x + 0.1, d + 0.03, z], [0.025, 0.01, 0.085], 0.003, LP); } }
    B.box([0, d + 0.04, 0.12], [0.07, 0.02, 0.12], 0.005, TIMBER); B.pop();
    B.tube([0.36, 0.3, 0.46], [0.36, 0.3, 0.78], 0.012, 0.01, IRON, { seg: 5 }); B.box([0.36, 0.3, 0.83], [0.03, 0.03, 0.045], 0.004, FL); B.box([0.36, 0.3, 0.885], [0.04, 0.04, 0.012], 0.004, IRON);
    return done(B, G); }
  function bakery(q) { const B = GLM.builder(q), G = GLM.builder(q), w = 0.9, d = 0.6, h = 0.62;
    B.box([0, 0, 0.03], [w / 2 + 0.05, d / 2 + 0.05, 0.03], 0.012, TRIM); B.box([0, 0, h / 2 + 0.03], [w / 2, d / 2, h / 2], 0.015, BRICK);
    B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, -0.04, 0.03]); K.roofX(B, w, d - 0.08, h, 0.32, 0.08); B.pop();
    // the curved front gable: a shaped stone face with a lit round window, a cornice, finials
    const gp = []; for (let i = 0; i <= 12; i++) { const u = i / 12, x = (u - 0.5) * 0.72; gp.push([x, 0.04 + 0.32 * Math.pow(Math.cos((u - 0.5) * PI), 0.7)]); }
    B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, d / 2 + 0.02, h + 0.03]); B.prism(gp.concat([[0.36, 0], [-0.36, 0]]), -0.05, 0.03, STONE); B.pop();
    winF(B, [0, d / 2 + 0.06, h + 0.18], 0.07, 0.08, true); for (const sx of [-1, 1]) B.sph([sx * 0.38, d / 2 + 0.03, h + 0.07], 0.035, TRIM, 7);
    // the shop window (lit, gilt frames), the door, the striped awning, the hanging pretzel, hydrangeas in a pot
    B.box([-0.1, d / 2 + 0.01, 0.28], [0.27, 0.02, 0.2], 0.006, WN); for (let i = 0; i < 4; i++) B.box([-0.37 + i * 0.18, d / 2 + 0.03, 0.28], [0.012, 0.012, 0.2], 0.003, AU); B.box([-0.1, d / 2 + 0.03, 0.2], [0.27, 0.012, 0.01], 0.003, AU);
    for (let i = 0; i < 5; i++) B.ell([-0.3 + i * 0.1, d / 2 + 0.02, 0.15], [0.04, 0.02, 0.022], FL, { seg: 6, rings: 3 });
    B.box([0.3, d / 2 + 0.015, 0.22], [0.08, 0.015, 0.2], 0.005, LP); B.box([0.3, d / 2 + 0.03, 0.2], [0.05, 0.01, 0.12], 0.003, WN);
    K.slab(B, [-0.08, d / 2 + 0.12, 0.52], [1, 0, 0], [0, Math.cos(0.75), -Math.sin(0.75)], [0.36, 0.13, 0.012], 0.006, AW);
    for (let i = 0; i < 6; i++) B.ell([-0.4 + i * 0.13, d / 2 + 0.21, 0.43], [0.065, 0.015, 0.03], AW, { seg: 8, rings: 3, th0: PI / 2, th1: PI });
    B.tube([w / 2, d / 2 - 0.05, 0.55], [w / 2 + 0.2, d / 2 - 0.05, 0.55], 0.01, 0.01, IRON, { seg: 4 }); B.tube([w / 2 + 0.03, d / 2 - 0.05, 0.45], [w / 2 + 0.15, d / 2 - 0.05, 0.55], 0.006, 0.006, IRON, { seg: 4 });
    for (const [x, z, r] of [[-0.035, 0.44, 0.04], [0.035, 0.44, 0.04], [0, 0.4, 0.045]]) B.torY([w / 2 + 0.15 + x, d / 2 - 0.05, z], r, 0.014, AU, { seg: 12, rseg: 4 });
    tier(B, [-0.42, d / 2 + 0.12, 0], [[0, 0.06], [0.1, 0.075], [0.1, 0.001]], BRICK, 10); for (let i = 0; i < 5; i++) B.sph([-0.42 + Math.cos(i * 1.3) * 0.05, d / 2 + 0.12 + Math.sin(i * 1.3) * 0.04, 0.14 + (i % 2) * 0.04], 0.045, HY, 6);
    return done(B, G); }
  function boathouse(q) { const B = GLM.builder(q), G = GLM.builder(q), w = 1.0, d = 0.86, h = 0.55;
    for (const [x, y] of [[-0.52, 0.48], [0.52, 0.48], [-0.52, -0.42], [0.52, -0.42], [-0.62, 0.62], [0.12, 0.66]]) B.tube([x, y, -0.05], [x, y, 0.26], 0.035, 0.03, TIMBER, { seg: 6, cap0: 'flat' });
    B.box([-0.3, 0.05, 0.1], [0.24, 0.5, 0.025], 0.006, PLANK); B.box([0.4, 0.05, 0.1], [0.14, 0.5, 0.025], 0.006, PLANK); B.box([0, 0.62, 0.08], [0.3, 0.14, 0.02], 0.006, PLANK);
    B.box([0, -d / 2 + 0.03, h / 2 + 0.1], [w / 2, 0.03, h / 2], 0.006, PLANK); for (const sx of [-1, 1]) B.box([sx * (w / 2 - 0.02), 0, h / 2 + 0.1], [0.03, d / 2, h / 2], 0.006, PLANK);
    winF(B, [-0.36, -d / 2 + 0.07, 0.4], 0.08, 0.08, false);
    for (const sx of [-1, 1]) for (const y of [-d / 2, d / 2]) B.box([sx * (w / 2 - 0.02), y, h / 2 + 0.1], [0.04, 0.04, h / 2 + 0.01], 0.006, TIMBER);
    B.box([0, d / 2, h + 0.1], [w / 2, 0.04, 0.035], 0.006, TIMBER); B.tube([0, d / 2 + 0.01, h + 0.12], [0, d / 2 + 0.01, h + 0.45], 0.022, 0.022, TIMBER, { seg: 5 });
    B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0.1]); K.roofX(B, w, d, h, 0.42, 0.09, PLANK); B.pop();
    for (const [x, y, s] of [[0.22, 0.18, 1], [-0.12, -0.14, -1]]) K.slab(B, [x, y * 0.9, h + 0.32 + (s > 0 ? -0.02 : 0)], [1, 0, 0], [0, s * 0.74, 0.67], [0.1, 0.08, 0.012], 0.004, TIMBER);
    // the little boat inside (white, chipped), a rope coil, a lantern
    B.push([0, 1, 0], [-0.45, 0, 0], [0, 0, 0.6], [0.05, 0.12, 0.2]); B.ell([0, 0, 0], [0.42, 0.24, 0.2], CREAM, { seg: 16, rings: 5, th0: PI / 2, th1: PI }); B.pop(); B.box([0.05, 0.12, 0.2], [0.09, 0.38, 0.01], 0.004, PLANK);
    B.tor([0.38, 0.6, 0.12], 0.07, 0.022, ROPE, { seg: 14, rseg: 4 }); B.tube([0.12, 0.42, h + 0.05], [0.12, 0.42, h - 0.06], 0.005, 0.005, IRON, { seg: 4 }); B.box([0.12, 0.42, h - 0.1], [0.03, 0.03, 0.045], 0.004, FL);
    return done(B, G); }
  function chapel(q) { const B = GLM.builder(q), G = GLM.builder(q), w = 0.56, d = 0.9, h = 0.62;
    B.box([0, 0, 0.04], [w / 2 + 0.05, d / 2 + 0.05, 0.04], 0.012, TRIM); B.box([0, 0, h / 2 + 0.04], [w / 2, d / 2, h / 2], 0.015, STONE);
    B.push([0, 1, 0], [-1, 0, 0], [0, 0, 1], [0, 0, 0.04]); K.roofX(B, d, w, h, 0.48, 0.06); B.pop();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { B.box([sx * w / 2, sy * d / 2, h / 2 + 0.06], [0.05, 0.05, h / 2 + 0.02], 0.01, TRIM); B.tube([sx * w / 2, sy * d / 2, h + 0.08], [sx * w / 2, sy * d / 2, h + 0.3], 0.04, 0.003, TRIM, { seg: 4, cap1: false }); }
    // the front: an arched door, the rose window (stained glass), its frame; lancets lit along the side
    B.box([0, d / 2 + 0.01, 0.2], [0.07, 0.02, 0.16], 0.005, TIMBER); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, d / 2 + 0.03, 0.36]); B.tor([0, 0, 0], 0.08, 0.018, TRIM, { seg: 12, rseg: 4, ph0: 0, ph1: PI }); B.pop();
    G.aux(town(0.56)); G.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, d / 2 + 0.075, 0.64]); G.ell([0, 0, 0], [0.13, 0.13, 0.02], GS, { seg: 18, rings: 3 }); G.pop(); G.aux(1);
    B.torY([0, d / 2 + 0.085, 0.64], 0.14, 0.022, TRIM, { seg: 22, rseg: 4 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.box([Math.cos(a) * 0.065, d / 2 + 0.095, 0.64 + Math.sin(a) * 0.065], [0.008, 0.006, 0.008], 0, AU); } B.box([0, d / 2 + 0.04, 0.64], [0.16, 0.04, 0.16], 0.01, STONE);
    for (const sx of [-1, 1]) for (const y of [-0.2, 0.15]) { B.push([0, -sx, 0], [sx, 0, 0], [0, 0, 1], [sx * (w / 2 + 0.005), y, 0]); winF(B, [0, 0, 0.36], 0.045, 0.12, true); B.pop(); }
    for (let i = 0; i < 2; i++) B.box([0, d / 2 + 0.05 + i * 0.05, 0.03 + i * 0.02], [0.13 - i * 0.02, 0.035, 0.03 - i * 0.008], 0.008, MOSS);
    // the bell gable above the front: a pierced stone frame, the bronze bell, a gilt cross
    const gz = h + 0.4; B.box([0, d / 2 - 0.04, gz], [0.12, 0.05, 0.1], 0.01, STONE); for (const sx of [-1, 1]) B.box([sx * 0.11, d / 2 - 0.04, gz + 0.2], [0.03, 0.05, 0.12], 0.008, STONE);
    B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, d / 2 - 0.04, gz + 0.3]); B.tor([0, 0, 0], 0.11, 0.03, STONE, { seg: 12, rseg: 4, ph0: 0, ph1: PI }); B.pop(); B.tube([0, d / 2 - 0.04, gz + 0.42], [0, d / 2 - 0.04, gz + 0.56], 0.012, 0.012, AU, { seg: 4 }); B.box([0, d / 2 - 0.04, gz + 0.52], [0.04, 0.01, 0.01], 0, AU);
    tier(B, [0, d / 2 - 0.04, gz + 0.12], [[0, 0.07], [0.04, 0.065], [0.1, 0.04], [0.15, 0.025], [0.16, 0.001]], BRASS, 12);
    return done(B, G); }
  function observatory(q) { const B = GLM.builder(q), G = GLM.builder(q), R = 0.42, h = 0.5;
    tier(B, [0, 0, 0], [[0, 0.001], [0, R + 0.07], [0.06, R + 0.07], [0.06, R], [h, R], [h, 0.001]], STONE_R, 28); B.tor([0, 0, h], R + 0.04, 0.035, TRIM, { seg: 28, rseg: 5 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; B.tube([Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), 0.06], [Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), h], 0.03, 0.03, TRIM, { seg: 6 }); }
    for (const a of [PI / 2, PI / 2 + 0.78, PI / 2 - 0.78]) { B.push([Math.cos(a - PI / 2), Math.sin(a - PI / 2), 0], [Math.cos(a), Math.sin(a), 0], [0, 0, 1], [Math.cos(a) * (R - 0.01), Math.sin(a) * (R - 0.01), 0]); winF(B, [0, 0, 0.28], 0.06, 0.1, true); B.pop(); }
    for (let i = 0; i < 2; i++) B.box([0, R + 0.1 + i * 0.05, 0.03 + i * 0.02], [0.12 - i * 0.02, 0.04, 0.03 - i * 0.01], 0.008, MOSS);
    // the glass dome (the town inside), its gilt ribs, the telescope through its slit, the finial
    G.aux(town(0.76)); G.ell([0, 0, h + 0.02], [R, R, R * 0.95], GP, { seg: 24, rings: 8, th0: 0, th1: PI / 2 }); G.aux(1);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI; B.push([Math.cos(a), Math.sin(a), 0], [0, 0, 1], [Math.sin(a), -Math.cos(a), 0], [0, 0, h + 0.02]); B.tor([0, 0, 0], R + 0.005, 0.012, AU, { seg: 18, rseg: 3, ph0: 0, ph1: PI }); B.pop(); }
    B.tube([-0.08, 0.05, h + 0.2], [0.42, -0.02, h + 0.62], 0.05, 0.065, BRASS, { seg: 12, cap0: 'flat', cap1: 'flat' }); B.torX([0.0, 0.04, h + 0.27], 0.07, 0.012, BRASS, { seg: 12, rseg: 4 });
    B.sph([0, 0, h + R * 0.95 + 0.04], 0.03, AU, 8); B.tube([0, 0, h + R * 0.95 + 0.05], [0, 0, h + R * 0.95 + 0.18], 0.012, 0.002, AU, { seg: 4 });
    for (const sx of [-1, 1]) { B.ell([sx * 0.3, R * 0.75, 0.08], [0.07, 0.07, 0.06], LF, { seg: 8, rings: 4 }); B.sph([sx * 0.3, R * 0.78, 0.12], 0.04, HY, 6); }
    return done(B, G); }
  function greenhouse(q) { const B = GLM.builder(q), G = GLM.builder(q), w = 1.2, d = 0.62, h = 0.48, rh = 0.3;
    B.box([0, 0, 0.07], [w / 2, d / 2, 0.07], 0.012, TRIM);
    G.box([0, d / 2, 0.14 + (h - 0.14) / 2], [w / 2 - 0.01, 0.008, (h - 0.14) / 2], 0.003, GP); G.box([0, -d / 2, 0.14 + (h - 0.14) / 2], [w / 2 - 0.01, 0.008, (h - 0.14) / 2], 0.003, GP);
    for (const sx of [-1, 1]) G.box([sx * w / 2, 0, 0.14 + (h - 0.14) / 2], [0.008, d / 2, (h - 0.14) / 2], 0.003, GP);
    const a = d / 2, sl = Math.hypot(a, rh); for (const s of [-1, 1]) K.slab(G, [0, s * a / 2, h + rh / 2], [1, 0, 0], [0, s * a / sl, -rh / sl], [w / 2, sl / 2, 0.006], 0.003, GP);
    for (const sx of [-1, 1]) { G.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [sx * w / 2, 0, 0]); G.prism([[-a, h], [a, h], [0, h + rh]], -0.006, 0.006, GP); G.pop(); }
    // the gilt frame: corner posts, mullions, the ridge with its cresting and finials, the door
    for (let i = 0; i <= 6; i++) { const x = -w / 2 + i * w / 6; for (const sy of [-1, 1]) B.box([x, sy * d / 2, (h + 0.14) / 2], [0.012, 0.012, (h - 0.14) / 2], 0.003, AU); B.tube([x, d / 2, h], [x, 0, h + rh], 0.01, 0.01, AU, { seg: 4 }); B.tube([x, -d / 2, h], [x, 0, h + rh], 0.01, 0.01, AU, { seg: 4 }); }
    B.box([0, 0, h + rh], [w / 2 + 0.02, 0.015, 0.015], 0.004, AU); for (const sy of [-1, 1]) B.box([0, sy * d / 2, h], [w / 2 + 0.01, 0.015, 0.015], 0.004, AU);
    for (let i = 0; i < 9; i++) B.torY([-w / 2 + 0.1 + i * (w - 0.2) / 8, 0, h + rh + 0.05], 0.03, 0.007, AU, { seg: 10, rseg: 3 });
    for (const sx of [-1, 1]) { B.tube([sx * (w / 2 + 0.02), 0, h + rh], [sx * (w / 2 + 0.02), 0, h + rh + 0.22], 0.016, 0.002, AU, { seg: 5, cap1: false }); B.sph([sx * (w / 2 + 0.02), 0, h + rh + 0.03], 0.025, AU, 6); }
    B.box([0.18, d / 2 + 0.012, 0.3], [0.1, 0.008, 0.16], 0.003, WN);
    for (let i = 0; i < 4; i++) { const x = -0.42 + i * 0.27; tier(B, [x, 0.05, 0.14], [[0, 0.05], [0.08, 0.065], [0.08, 0.001]], BRICK, 8);
      if (i % 2) for (let k = 0; k < 4; k++) B.sph([x + Math.cos(k * 1.6) * 0.04, 0.05 + Math.sin(k * 1.6) * 0.03, 0.27 + (k % 2) * 0.04], 0.04, HY, 6);
      else for (let k = 0; k < 5; k++) { const ak = k / 5 * TAU; B.push([Math.cos(ak), Math.sin(ak), 0], [-Math.sin(ak), Math.cos(ak), 0], [0, 0, 1], [x, 0.05, 0.24]); B.ell([0.06, 0, 0.06], [0.07, 0.025, 0.012], LF, { seg: 6, rings: 3 }); B.pop(); } }
    return done(B, G); }
  function bridge(q) { const B = GLM.builder(q), G = GLM.builder(q), L = 0.82, D = 0.2;
    const deckZ = x => 0.6 + 0.08 * Math.cos(x / L * PI / 2);
    for (const x of [-L, -0.27, 0.27, L]) { const ab = Math.abs(x) > 0.5; B.box([x, 0, (deckZ(x) - 0.02) / 2], [ab ? 0.1 : 0.06, D, (deckZ(x) - 0.02) / 2], 0.01, STONE); B.box([x, 0, 0.03], [ab ? 0.12 : 0.08, D + 0.02, 0.03], 0.01, TRIM); }
    // the deck (three segments rising to the middle), its balustrades with quatrefoils, posts with gilt finials
    for (let i = 0; i < 3; i++) { const x0 = -L + i * 2 * L / 3, x1 = x0 + 2 * L / 3, z0 = deckZ(x0), z1 = deckZ(x1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ux = [x1 - x0, 0, z1 - z0], l = Math.hypot(ux[0], ux[2]);
      K.slab(B, [cx, 0, cz], [ux[0] / l, 0, ux[2] / l], [0, 1, 0], [l / 2 + 0.02, D + 0.03, 0.04], 0.01, TRIM);
      for (const sy of [-1, 1]) { K.slab(B, [cx, sy * D, cz + 0.17], [ux[0] / l, 0, ux[2] / l], [0, 1, 0], [l / 2, 0.025, 0.02], 0.006, TRIM);
        for (let k = 0; k < 3; k++) { const u = (k + 0.5) / 3, x = lerp(x0, x1, u), z = lerp(z0, z1, u) + 0.09; B.torY([x, sy * D, z], 0.045, 0.012, TRIM, { seg: 10, rseg: 3 }); } } }
    for (const x of [-L, -0.27, 0.27, L]) for (const sy of [-1, 1]) { B.box([x, sy * D, deckZ(x) + 0.12], [0.04, 0.04, 0.12], 0.008, STONE); B.sph([x, sy * D, deckZ(x) + 0.28], 0.04, AU, 8); }
    // the glass arches between the piers (aqua, the town inside), their gilt edges
    const spans = [[-L + 0.1, -0.33], [-0.21, 0.21], [0.33, L - 0.1]];
    for (const [x0, x1] of spans) { const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2, hz = 0.06, rz = deckZ(cx) - 0.14 - hz;
      const arc = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI; arc.push([Math.cos(a) * rx, Math.sin(a) * rz]); }
      G.aux(town(0.2)); G.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [cx, D * 0.55, hz]); G.prism(arc, -0.03, 0.03, GT); G.pop(); G.aux(1);
      G.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [cx, D * 0.55, hz]); G.push([1, 0, 0], [0, rz / rx, 0], [0, 0, 1], [0, 0, 0]); G.tor([0, 0, 0], rx, 0.07, GT, { seg: 16, rseg: 6, ph0: 0, ph1: PI }); G.pop(); G.pop();
      B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [cx, D * 0.62, hz]); B.push([1, 0, 0], [0, (rz + 0.08) / (rx + 0.08), 0], [0, 0, 1], [0, 0, 0]); B.tor([0, 0, 0], rx + 0.08, 0.018, AU, { seg: 16, rseg: 3, ph0: 0, ph1: PI }); B.pop(); B.pop(); }
    return done(B, G); }
  function lamp(q) { const B = GLM.builder(q), G = GLM.builder(q);
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; path(B, bez([[0, 0, 0.3], [Math.cos(a) * 0.12, Math.sin(a) * 0.1, 0.16], [Math.cos(a) * 0.26, Math.sin(a) * 0.2, 0.1], [Math.cos(a) * 0.3, Math.sin(a) * 0.23, 0.02]], 5), 0.03, 0.02, AU, 6); B.sph([Math.cos(a) * 0.3, Math.sin(a) * 0.23, 0.02], 0.028, AU, 6); }
    tier(B, [0, 0, 0], [[0.12, 0.09], [0.2, 0.12], [0.3, 0.07], [0.36, 0.05]], LP, 16); tier(B, [0, 0, 0], [[0.36, 0.06], [0.4, 0.045], [1.1, 0.035], [1.14, 0.06], [1.2, 0.04], [1.3, 0.05]], LP, 12);
    for (const z of [0.36, 0.7, 1.14, 1.3]) B.tor([0, 0, z], 0.06, 0.012, AU, { seg: 14, rseg: 3 });
    tier(B, [0, 0, 0], [[1.3, 0.001], [1.3, 0.1], [1.36, 0.14], [1.38, 0.001]], AU, 16);
    // the globe with the town inside, its gilt cage, the crown, drops of rain hanging from its rim
    G.aux(town(1.6)); G.ell([0, 0, 1.64], [0.26, 0.26, 0.28], GP, { seg: 20, rings: 12 }); G.aux(1);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI; B.push([Math.cos(a), Math.sin(a), 0], [0, 0, 1], [Math.sin(a), -Math.cos(a), 0], [0, 0, 1.64]); B.push([1, 0, 0], [0, 1.08, 0], [0, 0, 1], [0, 0, 0]); B.tor([0, 0, 0], 0.265, 0.011, AU, { seg: 20, rseg: 3, ph0: -0.08, ph1: PI + 0.08 }); B.pop(); B.pop(); }
    B.tor([0, 0, 1.92], 0.17, 0.02, AU, { seg: 18, rseg: 4 }); tier(B, [0, 0, 0], [[1.9, 0.2], [1.97, 0.12], [2.05, 0.05], [2.12, 0.001]], LP, 16);
    B.tube([0, 0, 2.1], [0, 0, 2.28], 0.02, 0.002, AU, { seg: 5, cap1: false }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; B.tube([Math.cos(a) * 0.18, Math.sin(a) * 0.18, 1.93], [Math.cos(a) * 0.24, Math.sin(a) * 0.24, 2.03], 0.012, 0.002, AU, { seg: 4, cap1: false }); B.sph([Math.cos(a) * 0.2, Math.sin(a) * 0.2, 1.84], 0.014, WA, 5); }
    return done(B, G); }

  /* ---- the twenty (cls glass: cracks, scatters, chimes; house: sheds tiles, windows go dark, settles) ----
     h, w: the picture's height and width in tiles (the hit box); hp: the blows it takes; f: its chime (Hz); kinds: the glass parts' tints */
  const TYPES = [
    { id: 'willow', name: 'Blown-glass weeping willow', cls: 'glass', mk: willow, h: 1.6, w: 1.3, hp: 2, f: 1568, kinds: [0], mat: 'leaves' },
    { id: 'heron', name: 'Stained-glass heron', cls: 'glass', mk: heron, h: 1.95, w: 0.95, yaw: 0.25, hp: 2, f: 1760, kinds: [2] },
    { id: 'swan', name: 'Crystal swan sculpture', cls: 'glass', mk: swan, h: 1.45, w: 1.6, yaw: 0.2, hp: 2, f: 1319, kinds: [0, 1] },
    { id: 'whale', name: 'Glass whale on a plinth', cls: 'glass', mk: whale, h: 1.1, w: 1.9, yaw: -0.2, hp: 3, f: 880, kinds: [2] },
    { id: 'jelly', name: 'Spun-glass jellyfish mobile', cls: 'glass', mk: jelly, h: 2.0, w: 1.3, hp: 2, f: 2093, kinds: [0], drift: 1 },
    { id: 'hands', name: 'Glass sculpture of two clasped hands', cls: 'glass', mk: hands, h: 0.95, w: 1.8, yaw: 0.15, hp: 2, f: 1175, kinds: [0, 2], split: 1 },
    { id: 'tear', name: 'Hollow teardrop monument', cls: 'glass', mk: tear, h: 1.5, w: 0.9, yaw: 0.5, hp: 2, f: 1397, kinds: [0] },
    { id: 'musicbox', name: 'Frosted-glass music box', cls: 'glass', mk: musicbox, h: 0.95, w: 1.3, yaw: -0.35, hp: 2, f: 2349, kinds: [0, 0], notes: 1 },
    { id: 'ship', name: 'Glass ship in a bottle', cls: 'glass', mk: ship, h: 0.75, w: 1.5, yaw: 0.25, hp: 2, f: 1047, kinds: [0], splash: 1 },
    { id: 'chandelier', name: 'Glass chandelier dripping with rain', cls: 'glass', mk: chandelier, h: 2.1, w: 1.2, hp: 2, f: 1976, kinds: [2], rain: 1 },
    { id: 'clocktw', name: 'Miniature glass clock tower', cls: 'glass', mk: clocktw, h: 2.3, w: 0.7, yaw: 0.55, hp: 3, f: 659, kinds: [2], toll: 1 },
    { id: 'cottage', name: 'Tiny slate-roofed cottage', cls: 'house', mk: cottage, h: 1.2, w: 1.25, yaw: -0.5, hp: 3, f: 330 },
    { id: 'canal', name: 'Crooked canal house on stilts', cls: 'house', mk: canal, h: 1.95, w: 0.9, yaw: 0.35, hp: 3, f: 294, topple: 1 },
    { id: 'bakery', name: 'Glass-fronted miniature bakery', cls: 'house', mk: bakery, h: 1.05, w: 1.2, yaw: -0.4, hp: 3, f: 349 },
    { id: 'boathouse', name: 'Little abandoned boathouse', cls: 'house', mk: boathouse, h: 1.1, w: 1.3, yaw: -0.45, hp: 3, f: 262, wood: 1 },
    { id: 'chapel', name: 'Model chapel with a bell gable', cls: 'house', mk: chapel, h: 1.7, w: 0.8, yaw: -0.55, hp: 3, f: 392, bell: 1 },
    { id: 'observatory', name: 'Miniature observatory with a glass dome', cls: 'house', mk: observatory, h: 1.15, w: 1.0, hp: 3, f: 523, glassy: 1 },
    { id: 'greenhouse', name: 'Glass-roofed greenhouse', cls: 'house', mk: greenhouse, h: 0.95, w: 1.3, yaw: -0.35, hp: 3, f: 587, glassy: 1, leaves: 1 },
    { id: 'bridge', name: 'Model stone bridge with glass arches', cls: 'glass', mk: bridge, h: 0.95, w: 1.9, yaw: -0.3, hp: 3, f: 784, kinds: [0], stone: 1 },
    { id: 'lamp', name: 'Glass streetlamp with a model town inside', cls: 'glass', mk: lamp, h: 2.28, w: 0.65, hp: 2, f: 1661, kinds: [0], light: 1 },
  ];
  const SCALE = 1.2;   // (the models' size in the street: a little larger than life-size miniatures, so they read on a phone)
  const BYID = {}; TYPES.forEach((T, i) => { T.i = i; BYID[T.id] = T; });

  /* ======================= the GPU: each model rendered once a zoom into a picture ======================= */
  const LT = { lk: K.vnrm([-0.5, 0.45, 0.74]), ls: K.vnrm([-0.3, 0.35, 0.88]), lr: K.vnrm([0.45, -0.75, -0.25]), key: [1.05, 1.15, 1.45], rim: [1.25, 0.74, 0.36] };
  const CW = [0, ZK, GY], OUTC = [0.03, 0.035, 0.08], GLCAP = 1400;
  const DEF = {}; TYPES.forEach(T => { DEF['sp_' + T.id] = { T, G: K.model('sp_' + T.id, q => T.mk(q)) }; });
  function glOk() { try { return !!K.glOk(); } catch (e) { return false; } }
  function glPic(name, s, dark) { const D = DEF[name], G = D.G, T = D.T; if (!G.on()) return null;
    const list = [{ part: 'body', glow: dark ? 0 : 1, kind: 0, wear: 0.4 + T.i * 0.03 }]; ['glass', 'glass2'].forEach((p, j) => { if (G.MESH[p] && G.MESH[p].nv) list.push({ part: p, glow: dark ? 0 : 1, kind: (T.kinds || [0, 0])[j] || 0, wear: 0.2 + T.i * 0.05 + j * 0.3, outline: false }); });
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; const yc = Math.cos(T.yaw || 0), ys = Math.sin(T.yaw || 0);
    for (const it of list) { const M = G.MESH[it.part]; if (!M || !M.nv) continue; const p = M.pos; for (let i = 0; i < p.length; i += 3) { const x = (yc * p[i] - ys * p[i + 1]) * s, y = ((ys * p[i] + yc * p[i + 1]) * GY - p[i + 2] * ZK) * s; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; } }
    const pad = 6 + s * 0.05; bx0 = Math.floor(bx0 - pad); by0 = Math.floor(by0 - pad); bx1 = Math.ceil(bx1 + pad); by1 = Math.ceil(by1 + pad);
    const W = bx1 - bx0, H = by1 - by0; if (!(W > 2 && H > 2)) return null; if (Math.max(W, H) > GLCAP) return glPic(name, s * GLCAP / Math.max(W, H) * 0.98, dark);
    const S = { px: [1, 0, 0], py: [0, GY, -ZK], pd: CW, cl: [2 * s / W, -2 * bx0 / W - 1, -2 * s / H, 1 + 2 * by0 / H], v: CW, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: [0, 0, 1], low: lowFx(), rim: LT.rim, amb: LT.key, t: 2.3, outline: cl(s * 0.012, 1, 2.2), outlineCol: OUTC, keep: 2 };
    const items = []; for (const it of list) { const mesh = G.MESH[it.part]; if (!mesh || !mesh.nv) continue; const R = K.rotZ(T.yaw || 0); items.push({ mesh, R0: new Float32Array(R.x), R1: new Float32Array(R.y), R2: new Float32Array(R.z), T: new Float32Array([0, 0, 0]), alpha: 1, glow: it.glow, glow2: 0, spill: 0, kind: it.kind, wear: it.wear, fx: 0, outline: it.outline }); }
    const cvs = GLM.render(W, H, S, items); if (!cvs) return null;
    const cv = mkc(W, H), g = cv.getContext('2d'); g.drawImage(cvs, 0, 0, W, H, 0, 0, W, H);
    // the warm windows' halo (lit only), the glass's faint aqua bloom
    const fx = -bx0, fy = -by0; g.save(); g.globalCompositeOperation = 'lighter';
    if (!dark && T.cls === 'house') glow(g, fx, fy - T.h * 0.32 * s, T.w * 0.62 * s, '#FFB45A', 0.2, 0.7);
    if (!dark && T.light) glow(g, fx, fy - 1.64 * ZK * s, 0.5 * s, '#FFD08A', 0.35);
    if (T.cls === 'glass') glow(g, fx, fy - T.h * 0.45 * s, T.w * 0.5 * s, '#7FE8E8', 0.08);
    g.restore();
    return { cv, s, ax: fx, ay: fy, gl: true }; }

  /* ======================= the plain 2D paintings (no WebGL): the same anchors and sizes ======================= */
  const P2D = { lapis: '#1A2466', lapisHi: '#3A4CA0', gold: '#E2B85A', goldD: '#8A6420', glass: 'rgba(150,235,240,.45)', glassE: 'rgba(220,255,255,.85)', stone: '#5A6478', stoneD: '#3A4254', slate: '#262C40', win: '#FFB648', winD: '#1A2040', wood: '#4A3A2C', brick: '#7A3A2C' };
  function flatPic(name, s, dark) { const T = DEF[name].T, W = Math.ceil((T.w + 0.4) * s), H = Math.ceil((T.h * ZK + 0.6) * s), cv = mkc(W, H), g = cv.getContext('2d'), ax = W / 2, ay = H - 0.25 * s;
    g.translate(ax, ay); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round'; try { FLAT[T.id](g, T, dark); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_SAD_PROPS flat', e); }
    return { cv, s, ax, ay, gl: false }; }
  const ink = (g, w) => { g.strokeStyle = 'rgba(8,10,26,.85)'; g.lineWidth = w || 0.03; g.stroke(); };
  const ell2 = (g, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), 0, 0, TAU); };
  const base2 = (g, r) => { ell2(g, 0, -0.04, r, r * 0.4); g.fillStyle = P2D.lapis; g.fill(); ink(g); g.strokeStyle = P2D.gold; g.lineWidth = 0.025; ell2(g, 0, -0.07, r * 0.98, r * 0.38); g.stroke(); };
  const glassFill = (g, townY) => { g.fillStyle = P2D.glass; g.fill(); g.save(); g.clip(); if (townY != null) { g.fillStyle = 'rgba(20,30,80,.75)'; for (let i = -6; i < 6; i++) { const hh = 0.06 + ((i * 7 + 13) % 5) * 0.03; g.fillRect(i * 0.1, townY - hh, 0.09, hh); } g.fillStyle = '#FFC060'; for (let i = -6; i < 6; i += 2) g.fillRect(i * 0.1 + 0.03, townY - 0.05, 0.025, 0.025); } g.restore(); g.strokeStyle = P2D.glassE; g.lineWidth = 0.025; g.stroke(); };
  const z2 = z => -z * ZK;
  const house2 = (g, w, hh, rh, dark, col) => { g.fillStyle = col || P2D.stone; g.fillRect(-w / 2, -hh, w, hh); g.beginPath(); g.rect(-w / 2, -hh, w, hh); ink(g); g.beginPath(); g.moveTo(-w / 2 - 0.08, -hh); g.lineTo(0, -hh - rh); g.lineTo(w / 2 + 0.08, -hh); g.closePath(); g.fillStyle = P2D.slate; g.fill(); ink(g);
    g.fillStyle = dark ? P2D.winD : P2D.win; for (const x of [-w * 0.3, w * 0.3]) g.fillRect(x - 0.06, -hh * 0.62, 0.12, 0.12); g.fillStyle = P2D.wood; g.fillRect(-0.06, -hh * 0.45, 0.12, hh * 0.45); };
  const FLAT = {
    willow(g) { base2(g, 0.55); g.beginPath(); g.moveTo(-0.08, -0.06); g.bezierCurveTo(0.25, -0.4, -0.25, -0.7, 0.02, z2(1.2)); g.lineTo(0.1, z2(1.2)); g.bezierCurveTo(-0.15, -0.7, 0.35, -0.4, 0.1, -0.06); g.closePath(); glassFill(g, -0.35);
      for (let i = 0; i < 9; i++) { const x = -0.6 + i * 0.15; g.strokeStyle = 'rgba(150,240,240,.8)'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x * 0.6, z2(1.45)); g.quadraticCurveTo(x, z2(1.5), x * 1.05, z2(0.6 + (i % 3) * 0.15)); g.stroke(); } },
    heron(g) { base2(g, 0.4); g.strokeStyle = P2D.gold; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0.03, -0.08); g.lineTo(0.04, z2(0.86)); g.moveTo(0.08, z2(0.86)); g.lineTo(0.18, z2(0.62)); g.lineTo(0.02, z2(0.52)); g.stroke();
      ell2(g, 0.06, z2(1.05), 0.2, 0.24); g.fillStyle = 'rgba(40,80,200,.7)'; g.fill(); ink(g); g.beginPath(); g.moveTo(0, z2(1.28)); g.bezierCurveTo(-0.16, z2(1.45), 0.1, z2(1.6), -0.06, z2(1.78)); g.strokeStyle = P2D.glassE; g.lineWidth = 0.08; g.stroke(); g.strokeStyle = P2D.gold; g.lineWidth = 0.03; g.beginPath(); g.moveTo(-0.12, z2(1.8)); g.lineTo(-0.44, z2(1.75)); g.stroke(); },
    swan(g) { g.fillStyle = P2D.lapis; ell2(g, 0.05, -0.03, 0.66, 0.2); g.fill(); ell2(g, 0.08, z2(0.3), 0.56, 0.22); glassFill(g, z2(0.28)); for (let i = 0; i < 7; i++) { const a = 0.35 + i * 0.16, L = 0.6 + 0.45 * Math.sin(i / 6 * PI * 0.85 + 0.35), x0 = -0.05 + i * 0.07; g.beginPath(); g.moveTo(x0 - 0.04, z2(0.48)); g.lineTo(x0 + Math.cos(a) * L, z2(0.48 + Math.sin(a) * L)); g.lineTo(x0 + 0.05, z2(0.5)); g.closePath(); g.fillStyle = i % 2 ? 'rgba(200,180,255,.6)' : 'rgba(170,230,250,.55)'; g.fill(); g.strokeStyle = 'rgba(240,235,255,.8)'; g.lineWidth = 0.012; g.stroke(); }
      g.beginPath(); g.moveTo(-0.32, z2(0.42)); g.bezierCurveTo(-0.56, z2(0.75), -0.18, z2(1.0), -0.42, z2(1.22)); g.strokeStyle = P2D.glassE; g.lineWidth = 0.12; g.stroke(); },
    whale(g) { g.fillStyle = P2D.lapis; g.fillRect(-0.62, z2(0.17), 1.24, 0.12); g.strokeStyle = P2D.gold; g.lineWidth = 0.03; g.strokeRect(-0.62, z2(0.17), 1.24, 0.12); g.beginPath(); g.moveTo(-0.24, z2(0.17)); g.lineTo(-0.24, z2(0.5)); g.moveTo(0.24, z2(0.17)); g.lineTo(0.24, z2(0.5)); g.stroke();
      ell2(g, -0.02, z2(0.7), 0.74, 0.2); glassFill(g, z2(0.66)); g.beginPath(); g.moveTo(0.66, z2(0.76)); g.quadraticCurveTo(0.9, z2(0.8), 0.98, z2(1.0)); g.strokeStyle = 'rgba(150,235,240,.7)'; g.lineWidth = 0.08; g.stroke(); for (const s2 of [-1, 1]) { g.beginPath(); g.ellipse(0.98 + s2 * 0.14, z2(1.04 + s2 * 0.02), 0.16, 0.05, s2 * 0.35, 0, TAU); glassFill(g); } },
    jelly(g) { base2(g, 0.34); g.strokeStyle = P2D.gold; g.lineWidth = 0.035; g.beginPath(); g.moveTo(0, -0.08); g.lineTo(0, z2(1.95)); g.stroke(); g.beginPath(); g.arc(0, z2(1.3), 0.62 * ZK, PI * 1.22, PI * 1.78); g.stroke();
      for (const [x, z] of [[-0.4, 1.34], [0, 1.1], [0.4, 1.38]]) { g.beginPath(); g.ellipse(x, z2(z), 0.16, 0.12, 0, PI, TAU); glassFill(g); g.strokeStyle = 'rgba(200,240,255,.7)'; g.lineWidth = 0.015; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x - 0.12 + k * 0.06, z2(z)); g.quadraticCurveTo(x - 0.1 + k * 0.06, z2(z - 0.2), x - 0.12 + k * 0.06, z2(z - 0.4)); g.stroke(); } } },
    hands(g) { g.fillStyle = P2D.lapis; ell2(g, 0, -0.04, 0.64, 0.16); g.fill(); ink(g); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.8, z2(0.74)); g.lineTo(s * 0.05, z2(0.76)); g.lineTo(s * 0.05, z2(0.5)); g.lineTo(s * 0.8, z2(0.56)); g.closePath(); g.fillStyle = s < 0 ? P2D.glass : 'rgba(60,90,220,.6)'; g.fill(); ink(g); g.strokeStyle = P2D.gold; g.lineWidth = 0.03; g.beginPath(); g.moveTo(s * 0.56, -0.08); g.quadraticCurveTo(s * 0.4, z2(0.3), s * 0.6, z2(0.6)); g.stroke(); } },
    tear(g) { g.fillStyle = P2D.lapis; g.fillRect(-0.36, z2(0.22), 0.72, 0.2); g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * TAU, x = 0.4 * Math.sin(t) * Math.sin(t / 2), z = 0.86 - 0.62 * Math.cos(t); i ? g.lineTo(x, z2(z)) : g.moveTo(x, z2(z)); } g.strokeStyle = 'rgba(150,235,240,.75)'; g.lineWidth = 0.16; g.stroke(); g.strokeStyle = P2D.glassE; g.lineWidth = 0.02; g.stroke(); },
    musicbox(g) { g.beginPath(); g.moveTo(-0.44, z2(0.46)); g.lineTo(0.44, z2(0.46)); g.lineTo(0.36, z2(0.12)); g.lineTo(-0.36, z2(0.12)); g.closePath(); g.fillStyle = 'rgba(215,228,240,.85)'; g.fill(); ink(g); g.strokeStyle = P2D.gold; g.lineWidth = 0.03; g.stroke();
      ell2(g, 0, z2(0.82), 0.42, 0.26); glassFill(g, z2(0.74)); g.fillStyle = '#F2F0EC'; ell2(g, 0.2, z2(0.58), 0.07, 0.02); g.fill(); ell2(g, 0.2, z2(0.66), 0.02, 0.05); g.fill(); },
    ship(g) { g.fillStyle = P2D.wood; g.fillRect(-0.5, z2(0.12), 1.0, 0.1); ell2(g, 0, z2(0.42), 0.6, 0.24); glassFill(g); g.fillStyle = '#C8A86A'; g.fillRect(0.66, z2(0.5), 0.18, 0.14); g.fillStyle = '#2A4A7A'; g.fillRect(-0.5, z2(0.24), 1.0, 0.06);
      g.fillStyle = '#3A2A20'; g.fillRect(-0.28, z2(0.26), 0.56, 0.06); g.fillStyle = '#EDE4CC'; for (const x of [-0.16, 0.02, 0.18]) g.fillRect(x - 0.06, z2(0.6), 0.12, 0.2); },
    chandelier(g) { base2(g, 0.3); g.strokeStyle = P2D.gold; g.lineWidth = 0.035; g.beginPath(); g.moveTo(-0.25, -0.08); g.lineTo(-0.25, z2(1.9)); g.quadraticCurveTo(0, z2(2.12), 0.24, z2(1.92)); g.lineTo(0.24, z2(1.6)); g.stroke();
      ell2(g, 0.24, z2(1.25), 0.32, 0.12); g.fillStyle = 'rgba(60,90,220,.55)'; g.fill(); ink(g); g.fillStyle = '#FFD08A'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-0.06 + i * 0.15, z2(1.38), 0.025, 0, TAU); g.fill(); } g.fillStyle = P2D.glassE; for (let i = 0; i < 6; i++) g.fillRect(0.02 + i * 0.09, z2(1.05), 0.02, 0.1); },
    clocktw(g) { g.fillStyle = P2D.lapis; g.fillRect(-0.3, z2(0.2), 0.6, 0.2); g.beginPath(); g.rect(-0.17, z2(1.56), 0.34, (1.56 - 0.2) * ZK); g.fillStyle = 'rgba(50,90,210,.6)'; g.fill(); ink(g); g.strokeStyle = P2D.gold; g.lineWidth = 0.025; g.stroke();
      g.beginPath(); g.moveTo(-0.2, z2(1.58)); g.lineTo(0, z2(2.15)); g.lineTo(0.2, z2(1.58)); g.closePath(); g.fillStyle = 'rgba(40,70,190,.8)'; g.fill(); ink(g); g.fillStyle = '#FFE6A8'; ell2(g, 0, z2(1.43) + 0.08, 0.12, 0.12); g.fill(); ink(g, 0.02); },
    cottage(g, T, dark) { house2(g, 1.0, 0.5, 0.36, dark); g.fillStyle = P2D.brick; g.fillRect(-0.42, -0.5 - 0.5, 0.14, 0.4); },
    canal(g, T, dark) { g.strokeStyle = P2D.wood; g.lineWidth = 0.05; for (const x of [-0.26, 0, 0.26]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, z2(0.44)); g.stroke(); } g.save(); g.translate(0, z2(0.46)); g.rotate(0.12); g.fillStyle = P2D.brick; g.fillRect(-0.27, z2(1.0), 0.54, 1.0 * ZK); g.beginPath(); g.rect(-0.27, z2(1.0), 0.54, 1.0 * ZK); ink(g);
      g.fillStyle = dark ? P2D.winD : P2D.win; for (let f = 0; f < 3; f++) for (const x of [-0.13, 0.13]) g.fillRect(x - 0.05, z2(0.26 + f * 0.3), 0.1, 0.1); g.fillStyle = P2D.brick; for (let k = 0; k < 4; k++) g.fillRect(-0.27 + k * 0.065, z2(1.06 + k * 0.08), 0.54 - k * 0.13, 0.07); g.restore(); },
    bakery(g, T, dark) { house2(g, 0.9, 0.58, 0.3, dark, P2D.brick); g.fillStyle = dark ? P2D.winD : P2D.win; g.fillRect(-0.36, -0.42, 0.5, 0.3); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#E8E8E0' : '#2A3C8A'; g.fillRect(-0.42 + i * 0.13, -0.5, 0.13, 0.08); } },
    boathouse(g, T, dark) { g.fillStyle = P2D.wood; g.fillRect(-0.55, -0.12, 1.1, 0.12); house2(g, 1.0, 0.5, 0.36, dark, '#3E342C'); g.fillStyle = '#E0DCD0'; ell2(g, 0.05, -0.18, 0.3, 0.08); g.fill(); },
    chapel(g, T, dark) { house2(g, 0.56, 0.58, 0.45, dark); g.fillStyle = 'rgba(70,100,220,.85)'; ell2(g, 0, z2(0.62), 0.11, 0.11); g.fill(); ink(g, 0.02); g.fillStyle = P2D.stone; g.fillRect(-0.12, z2(1.25), 0.24, 0.28); g.fillStyle = P2D.gold; ell2(g, 0, z2(1.12), 0.06, 0.06); g.fill(); },
    observatory(g, T, dark) { g.fillStyle = P2D.stone; g.fillRect(-0.42, z2(0.5), 0.84, 0.5 * ZK); g.beginPath(); g.rect(-0.42, z2(0.5), 0.84, 0.5 * ZK); ink(g); g.fillStyle = dark ? P2D.winD : P2D.win; for (const x of [-0.24, 0, 0.24]) g.fillRect(x - 0.05, z2(0.4), 0.1, 0.14);
      g.beginPath(); g.ellipse(0, z2(0.52), 0.42, 0.4, 0, PI, TAU); glassFill(g, z2(0.76)); g.strokeStyle = '#C89A48'; g.lineWidth = 0.09; g.beginPath(); g.moveTo(-0.05, z2(0.72)); g.lineTo(0.42, z2(1.1)); g.stroke(); },
    greenhouse(g, T, dark) { g.fillStyle = P2D.stone; g.fillRect(-0.6, z2(0.14), 1.2, 0.14 * ZK); g.beginPath(); g.moveTo(-0.6, z2(0.14)); g.lineTo(-0.6, z2(0.48)); g.lineTo(-0.5, z2(0.78)); g.lineTo(0.5, z2(0.78)); g.lineTo(0.6, z2(0.48)); g.lineTo(0.6, z2(0.14)); g.closePath(); g.fillStyle = dark ? 'rgba(100,170,190,.35)' : 'rgba(200,220,150,.45)'; g.fill(); g.strokeStyle = P2D.gold; g.lineWidth = 0.025; g.stroke();
      for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(-0.6 + i * 0.2, z2(0.14)); g.lineTo(-0.6 + i * 0.2, z2(0.6)); g.stroke(); } g.fillStyle = '#3A6A3A'; for (let i = 0; i < 4; i++) { ell2(g, -0.42 + i * 0.27, z2(0.3), 0.08, 0.06); g.fill(); } },
    bridge(g) { g.fillStyle = P2D.stone; g.fillRect(-0.86, z2(0.68), 1.72, 0.1); for (const x of [-0.82, -0.27, 0.27, 0.82]) g.fillRect(x - 0.06, z2(0.66), 0.12, 0.66 * ZK); for (const [a, b] of [[-0.72, -0.33], [-0.21, 0.21], [0.33, 0.72]]) { g.beginPath(); g.ellipse((a + b) / 2, z2(0.06), (b - a) / 2, 0.38, 0, PI, TAU); glassFill(g, z2(0.18)); } },
    lamp(g) { g.fillStyle = P2D.lapis; g.beginPath(); g.moveTo(-0.3, 0); g.lineTo(-0.08, z2(0.36)); g.lineTo(0.08, z2(0.36)); g.lineTo(0.3, 0); g.closePath(); g.fill(); ink(g); g.fillRect(-0.035, z2(1.36), 0.07, 1.0 * ZK); g.fillStyle = P2D.gold; g.fillRect(-0.06, z2(1.36), 0.12, 0.05);
      ell2(g, 0, z2(1.64), 0.26, 0.25); glassFill(g, z2(1.6)); g.fillStyle = P2D.lapis; g.beginPath(); g.moveTo(-0.2, z2(1.9)); g.lineTo(0, z2(2.12)); g.lineTo(0.2, z2(1.9)); g.closePath(); g.fill(); ink(g); },
  };

  /* ======================= the pictures: one per kind and zoom (px per tile in 4 px steps), houses also dark ======================= */
  const PIC = new Map(), HAVE = {}, WANT = {}; const BW = { t: -1e9, n: 0 }; let GLWAIT = 0;
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 16) { BW.t = t; BW.n = 0; } return !playing() || win('__R13_NOBUDGET') === 1 || BW.n < 1; }
  function glPending() { if (typeof GLM === 'undefined' || win('__R13_GL') === 0) return false; try { const S = GLM.stats; if (S.failed || (S.soft && win('__R13_GL') !== 1)) return false; } catch (e) { return false; } const t = nowMs(); if (!GLWAIT) GLWAIT = t; return t - GLWAIT < 12000; }
  function freePic(p) { if (!p) return; if (p.cv) p.cv.width = p.cv.height = 1; if (p.cut) for (const q of p.cut) if (q.cv) q.cv.width = q.cv.height = 1; p.cut = null; }
  function bake(name, s, dark) { let p = null; if (DEF[name] && glOk()) { try { p = glPic(name, s, dark); if (p) STATS.gl++; } catch (e) { try { K.failed(); } catch (e2) { /* (no counter) */ } p = null; if (typeof console !== 'undefined') console.warn('R13_SAD_PROPS ' + name, e); } }
    if (!p && DEF[name]) { p = flatPic(name, s, dark); STATS.flat++; } return p; }
  function pic(name, px, dark) { const nm = name + (dark ? '~d' : ''); let b = Math.max(8, Math.round(Math.min(px, 128) / 4) * 4); const have = HAVE[nm];   // (128 px a tile at most: the props are small on screen)
    if (have && have.b !== b) { const w = WANT[nm], t = nowMs(); if (!w || w.b !== b) WANT[nm] = { b, t }; if (Math.abs(b / have.b - 1) < 0.2 || t - WANT[nm].t < 500) b = have.b; }
    const key = nm + '|' + b; let p = PIC.get(key);
    if (p && (p.gl || !(nowMs() - p.t > 2000) || !glOk())) return p;
    if (!budget()) { if (p) return p; for (const [k, q] of PIC) if (q && k.startsWith(nm + '|')) return q; return null; }
    const gl = glOk(); if (!gl && !p && glPending()) return null; if (!gl && p) return p;
    BW.n++; const t0 = nowMs(); let q = null;
    try { if (gl) { q = glPic(name, b, dark); if (q) STATS.gl++; } } catch (e) { try { K.failed(); } catch (e2) { /* (no counter) */ } q = null; if (typeof console !== 'undefined') console.warn('R13_SAD_PROPS ' + name, e); }
    if (!q && p) { p.t = nowMs(); return p; }
    if (!q) { q = flatPic(name, b, dark); STATS.flat++; }
    for (const k of [...PIC.keys()]) if (k.startsWith(nm + '|')) { const o = PIC.get(k); if (o !== q) freePic(o); PIC.delete(k); }
    q.t = nowMs(); HAVE[nm] = { b }; PIC.set(key, q); STATS.pics++; const ms = nowMs() - t0; STATS.bakeMs += ms; if (STATS.log.length < 60) STATS.log.push(nm + ':' + b + ':' + Math.round(ms) + (q.gl ? 'g' : 'f')); return q; }
  /* a picture cut once into pieces along a jittered grid (each cell split on a diagonal: shards), the empty ones dropped */
  function cut(p, cls) { if (p.cut) return p.cut; const t0 = nowMs(), W = p.cv.width, H = p.cv.height, lf = lowFx(), nc = cls === 'glass' ? (lf ? 3 : 4) : (lf ? 2 : 3), nr = cls === 'glass' ? (lf ? 3 : 5) : (lf ? 3 : 4);
    let A = null; try { A = p.cv.getContext('2d').getImageData(0, 0, W, H).data; } catch (e) { A = null; }
    const R = K.rnd(W * 31 + H), V = []; for (let j = 0; j <= nr; j++) { const row = []; for (let i = 0; i <= nc; i++) { const ex = i === 0 || i === nc, ey = j === 0 || j === nr; row.push([i / nc * W + (ex ? 0 : (R() - 0.5) * W / nc * 0.6), j / nr * H + (ey ? 0 : (R() - 0.5) * H / nr * 0.6)]); } V.push(row); }
    const polys = []; for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const a = V[j][i], b = V[j][i + 1], c = V[j + 1][i + 1], d = V[j + 1][i]; if (cls === 'glass') { if (R() < 0.5) polys.push([a, b, c], [a, c, d]); else polys.push([a, b, d], [b, c, d]); } else polys.push([a, b, c, d]); }
    const out = [];
    for (const P of polys) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.ceil(x1); y1 = Math.ceil(y1);
      if (A) { let n = 0; const st2 = Math.max(1, Math.floor((x1 - x0) / 8)); for (let y = y0; y < y1; y += st2) for (let x = x0; x < x1; x += st2) if (x >= 0 && y >= 0 && x < W && y < H && A[(y * W + x) * 4 + 3] > 40) n++; if (n < 3) continue; }
      const ks = Math.min(1, 64 / p.s), cv = mkc((x1 - x0) * ks, (y1 - y0) * ks), g = cv.getContext('2d'); g.scale(ks, ks); g.beginPath(); P.forEach(([x, y], k) => (k ? g.lineTo(x - x0, y - y0) : g.moveTo(x - x0, y - y0))); g.closePath(); g.save(); g.clip(); g.drawImage(p.cv, -x0, -y0); g.restore();   // (the flying pieces at 64 px a tile at most)
      if (cls === 'glass') { g.fillStyle = 'rgba(170,245,240,.2)'; g.fill(); g.beginPath(); g.moveTo(P[0][0] - x0, P[0][1] - y0); g.lineTo(P[1][0] - x0, P[1][1] - y0); g.strokeStyle = 'rgba(240,255,255,.85)'; g.lineWidth = 1.4 / ks; g.stroke(); }   // (a shard: a glint of aqua through it, one bright cut edge)
      else { g.strokeStyle = 'rgba(20,22,34,.5)'; g.lineWidth = 1 / ks; g.stroke(); }
      out.push({ cv, cx: (x0 + x1) / 2 - p.ax, cy: (y0 + y1) / 2 - p.ay, w: x1 - x0, h: y1 - y0 }); }
    STATS.cuts++; STATS.bakeMs += nowMs() - t0; return (p.cut = out); }

  /* ======================= the debris: pooled pieces and sparks, in each piece's own upright frame (local gravity) ======================= */
  const NF = 260, FR = []; for (let i = 0; i < NF; i++) FR.push({ on: false, P: null, k: 0, cv: null, w: 0, h: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, vr: 0, t: 0, life: 1, g: 9, bn: 0, col: '', sz: 0, del: 0 });
  let NFON = 0;
  function frag(P, k, o) { let f = null; for (let i = 0; i < NF; i++) if (!FR[i].on) { f = FR[i]; break; } if (!f) { f = FR[0]; for (const q of FR) if (q.t / q.life > f.t / f.life) f = q; } else NFON++;
    f.on = true; f.P = P; f.k = k; f.cv = o.cv || null; f.w = o.w || 0; f.h = o.h || 0; f.x = o.x || 0; f.y = o.y || 0; f.z = o.z || 0; f.vx = o.vx || 0; f.vy = o.vy || 0; f.vz = o.vz || 0; f.r = o.r || 0; f.vr = o.vr || 0; f.t = 0; f.life = o.life || 1; f.g = o.g == null ? 9 : o.g; f.bn = 0; f.col = o.col || '#FFFFFF'; f.sz = o.sz || 0.05; f.del = o.del || 0; f.fl = !!o.fl;
    if (still()) { f.g = 0; f.vx *= 0.15; f.vy *= 0.15; f.vz = 0; f.vr *= 0.2; }   // (reduced motion: the pieces part a little where they broke and fade)
    STATS.frags++; return f; }
  const F_PIECE = 1, F_GLINT = 2, F_DROP = 3, F_TILE = 4, F_DUST = 5, F_LEAF = 6, F_PLANK = 7;
  function stepFrags(dt) { let n = 0; for (const f of FR) { if (!f.on) continue; if (f.del > 0) { f.del -= dt; n++; continue; } f.t += dt; if (f.t >= f.life || !f.P || !f.P.live) { f.on = false; f.P = null; f.cv = null; NFON--; continue; } n++;
      if (f.k === F_DUST) { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vx *= 1 - dt * 2; f.vy *= 1 - dt * 2; continue; }
      f.vz -= f.g * dt; const dr = f.k === F_LEAF || f.k === F_GLINT ? 1.6 : 0.2; f.vx *= 1 - dt * dr; f.vy *= 1 - dt * dr; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.r += f.vr * dt;
      if (f.z < 0) { f.z = 0; if (f.bn < 2 && f.vz < -0.8) { f.vz = -f.vz * 0.32; f.vx *= 0.55; f.vy *= 0.55; f.vr *= 0.5; f.bn++; } else { f.vz = 0; f.vx *= 0.7; f.vy *= 0.7; f.vr = 0; } } }
    STATS.fragPeak = Math.max(STATS.fragPeak, n); }

  /* ======================= the stage: placement, hits and breaks, drawing ======================= */
  let LIVE = null;
  const upOf = a => [Math.sin(a), -Math.cos(a)];
  function upright(c, X0, Y0, ang) { const L = LIVE; let m = null; try { m = c.getTransform(); } catch (e) { return; } const phi = Math.atan2(m.b, m.a), want = ang - (L ? L.X.g.roll.a || 0 : 0); let d = want - phi; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 1e-3) { c.translate(X0, Y0); c.rotate(d); c.translate(-X0, -Y0); } }
  function place(X, o) { const M = X.M, G = M.G, MW = M.MW, MH = M.MH, TF = typeof T_FLOOR !== 'undefined' ? T_FLOOR : 1, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? TG : G[y * MW + x]);
    const SL = S0.live && S0.live.L, lamps = (SL && SL.lamps) || [], stacks = (SL && SL.stacks) || [], pads = o.pads || [], tw = o.tower, PL = o.PLAT, st0 = o.start;
    const bridges = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (at(x, y) === TB) bridges.push([x + 0.5, y + 0.5]);
    const C = [];
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { if (at(x, y) !== TF) continue; const cx = x + 0.5, cy = y + 0.5, a = o.surfAt ? o.surfAt(cx, cy) || 0 : 0, q = Math.round(a / (PI / 2)); if (Math.abs(a - q * PI / 2) > 0.02) continue;
      if (st0 && Math.hypot(cx - st0.x, cy - st0.y) < 2.4) continue;
      if (pads.some(p => Math.hypot(cx - p.x, cy - p.y) < 3.1)) continue;
      if (PL && cx > PL.x0 - 1.2 && cx < PL.x1 + 1.2 && cy > PL.y0 - 1.2 && cy < PL.y1 + 1.2) continue;
      if (tw && Math.abs(cx - tw.x) < 2.2 && cy > tw.y && cy < tw.y + 11) continue;
      if (tw && cx > tw.x - 3 && cx < tw.x + 3 && cy < tw.y - 6) continue;   // (the window sill's narrow walk: a jump's run-up and landing)
      if (bridges.some(b => Math.abs(b[0] - cx) < 1.6 && Math.abs(b[1] - cy) < 1.6)) continue;
      let solid = false, gaps = [], walk = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const t = at(x + dx, y + dy); if (t === TS && Math.abs(dx) <= 1 && Math.abs(dy) <= 1) solid = true; if (t === TF || t === TB) walk++; }
      if (solid) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + dx, y + dy) === TG) gaps.push([dx, dy]);
      if (lamps.some(l => Math.hypot(l.x - cx, l.y - cy) < 1.5) || stacks.some(s => Math.hypot(s.x - cx, s.y - cy) < 1.4)) continue;
      if (SL && SL.stairs && Math.hypot(SL.stairs.x - cx, SL.stairs.y - cy) < 2.4) continue;
      C.push({ x: cx, y: cy, tx: x, ty: y, a: q * PI / 2, edge: gaps.length > 0, turn: gaps.some(g => g[0]) && gaps.some(g => g[1]), gaps, walk, h: hash(x, y, 77) }); }
    // the order of the walk from the start (a flood over the floors): the first pieces are those first met
    const D = new Int32Array(MW * MH).fill(-1), Q = []; if (st0) { const sx = Math.floor(st0.x), sy = Math.floor(st0.y); D[sy * MW + sx] = 0; Q.push(sy * MW + sx); }
    for (let i = 0; i < Q.length; i++) { const id = Q[i], x = id % MW, y = (id / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X2 = x + dx, Y2 = y + dy, t = at(X2, Y2); if (t !== TF && t !== TB) continue; const j = Y2 * MW + X2; if (D[j] >= 0) continue; D[j] = D[id] + 1; Q.push(j); } }
    for (const c of C) { c.d = D[c.ty * MW + c.tx]; if (c.d < 0) c.d = 9999 + c.h * 100; }
    // (the turns first (an outer corner: a drop on two sides), then the rims (lining the streets), then the open floor)
    const rank = c => (c.turn ? 0 : c.edge ? 1 : 2); C.sort((a, b) => rank(a) - rank(b) || a.h - b.h);
    const SP = 3.55, pick = [];
    for (const c of C) { if (pick.some(p => Math.hypot(p.x - c.x, p.y - c.y) < SP)) continue; pick.push(c); }
    pick.sort((a, b) => a.d - b.d);
    // the kinds: every one in turn along the walk (a fixed shuffle so neighbours differ); a house may bring one or two neighbours (a cluster)
    const ORD = [11, 0, 14, 1, 17, 5, 12, 2, 18, 9, 15, 3, 13, 6, 16, 4, 19, 7, 10, 8], out = [], far = (x, y, d, not) => !out.some(p => Math.hypot(p.fx - x, p.fy - y) < d) && !pick.some(p => p !== not && Math.hypot(p.x - x, p.y - y) < d);
    let k = 0; for (const c of pick) { const T = TYPES[ORD[k++ % ORD.length]], off = c.edge ? 0.24 : 0, g0 = c.gaps[0] || [0, 0], fx = c.x + g0[0] * off + (c.h - 0.5) * 0.2, fy = c.y + g0[1] * off + (hash(c.tx, c.ty, 5) - 0.5) * 0.2;
      out.push({ T, fx, fy, a: c.a, cl: 0, h: c.h });
      if (T.cls === 'house' && c.edge) { const along = [-g0[1], g0[0]]; let n = 0; for (const s of [1, -1]) { if (n >= (c.h < 0.3 ? 2 : c.h < 0.75 ? 1 : 0)) break; const nx = fx + along[0] * s * 1.6, ny = fy + along[1] * s * 1.6, tx = Math.floor(nx), ty = Math.floor(ny);
          if (!C.some(q => q.tx === tx && q.ty === ty && q.a === c.a && q.edge) || !far(nx, ny, 1.45, c)) continue; const T2 = TYPES[11 + ((T.i - 11 + 2 + n * 3) % 7)]; out.push({ T: T2, fx: nx, fy: ny, a: c.a, cl: 1, h: hash(tx, ty, 9) }); n++; } } }
    // (R13 PD, brief 3 section 2) the extra clusters (R13.propClusters): 2..5 glass sculptures and miniature houses of mixed kinds, a
    // little smaller (none taller than about 1.4 tiles) and unevenly spaced, on the broad streets, roofs and the lake's underside near
    // the brood's packs (o.packs); off the wells (3.4 tiles: their approaches and landings), the start, the stone platform, the tower's
    // door and window sill, the bridges, stairs, lamps and stacks, and the narrow ways; o.more props in all. (The stone platform's outer floor
    // is open to them now: Yog-Sothoth rises in its own room, R13 RM; its middle stays clear)
    STATS.clustered = 0; STATS.clusters = 0; STATS.clusterList = [];
    if (o.more > 0 && typeof R13 !== 'undefined' && R13 && R13.propClusters) { const cnt = {}; for (const P of out) cnt[P.T.id] = (cnt[P.T.id] || 0) + 1;
      const okT = (x, y) => at(x, y) === TF, qq = (x, y) => { const a = o.surfAt ? o.surfAt(x + 0.5, y + 0.5) || 0 : 0, q = Math.round(a / (PI / 2)); return Math.abs(a - q * PI / 2) < 0.02 ? ((q % 4) + 4) % 4 : -1; };
      const badC = (cx, cy) => (st0 && Math.hypot(cx - st0.x, cy - st0.y) < 3) || pads.some(p => Math.hypot(cx - p.x, cy - p.y) < 3.4) || (PL && Math.hypot(cx - (PL.x0 + PL.x1) / 2, cy - (PL.y0 + PL.y1) / 2) < 4.6)   /* (the stone platform's middle kept clear, as the brood's spawns; Yog-Sothoth fights in its own room now) */
        || (tw && Math.abs(cx - tw.x) < 2.4 && cy > tw.y - 1 && cy < tw.y + 11) || (tw && cx > tw.x - 3 && cx < tw.x + 3 && cy < tw.y - 6) || bridges.some(b => Math.abs(b[0] - cx) < 1.8 && Math.abs(b[1] - cy) < 1.8)
        || lamps.some(l => Math.hypot(l.x - cx, l.y - cy) < 1.5) || stacks.some(q => Math.hypot(q.x - cx, q.y - cy) < 1.4) || (SL && SL.stairs && Math.hypot(SL.stairs.x - cx, SL.stairs.y - cy) < 2.6);
      const tie = (T, ci) => (T.i * 7 + ci * 13) % 20;
      const CL = R13.propClusters({ MW, MH, ok: okT, qOf: qq, bad: badC, packs: o.packs || [], have: out.map(P => ({ x: P.fx, y: P.fy })), want: o.more, seed: 19, space: 0.62, spread: 1.05, near: 1.4, crowd: 1.9 });
      CL.forEach((c, ci) => { const used = new Set(); for (const m of c.members) { const T = TYPES.filter(T => !used.has(T.id)).sort((a, b) => (cnt[a.id] || 0) - (cnt[b.id] || 0) || tie(a, ci) - tie(b, ci))[0]; used.add(T.id); cnt[T.id] = (cnt[T.id] || 0) + 1;
          out.push({ T, fx: m.x, fy: m.y, a: c.q * PI / 2, cl: 2, grp: ci, h: hash(Math.floor(m.x * 7), Math.floor(m.y * 7), 23), ks: +(m.k * Math.min(1, 1.4 / (T.h * SCALE))).toFixed(3), flc: m.fl }); STATS.clustered++; }
        STATS.clusters++; STATS.clusterList.push({ x: c.x, y: c.y, q: c.q, d: c.d, lane: c.lane, w: c.w, n: c.members.length }); }); STATS.clusterSt = CL.st; }
    return out; }
  function attach(X, o) { if (off() || !X || !X.breakable) return null;
    try {
      const oo = Object.assign({ more: win('__R13_PROPS_MORE') === 0 ? 0 : 71, packs: typeof R13 !== 'undefined' && R13 && R13.packsOf ? R13.packsOf(X) : [] }, o || {});   // (R13 PD: the extra clusters; window.__R13_PROPS_MORE = 0: none)
      const list = place(X, oo), byT = {}; LIVE = { X, list, t: X.g.t, last: X.g.t, snd: -1 };
      list.forEach((P, i) => { const T = P.T; P.i = i; P.live = true; P.fl = (P.flc != null ? P.flc === 1 : hash(i, 3, 11) < 0.5) && !T.topple; P.sc = (0.9 + hash(i, 7, 13) * 0.18) * SCALE * (P.ks || 1);   /* (R13 PD: a cluster's own scale) */ P.cracks = []; P.bk = null; P.shed = 0; P.hp0 = T.hp; P.fade = 1;
        const u = upOf(P.a), h = T.h * ZK * P.sc * 0.96, hw = T.w * P.sc * 0.42; P.hgt = h; P.hw = hw;
        // the hit box: the picture's box in the world (turned with the surface), as the engine's column (x, bottom y, half width, height)
        let bx, by, bw, bh; if (Math.abs(u[1]) > 0.5) { bx = P.fx; bw = hw; bh = h; by = u[1] < 0 ? P.fy : P.fy + h; } else { bx = P.fx + u[0] * h / 2; bw = h / 2; bh = hw * 2; by = P.fy + hw; }
        const e = X.breakable({ kind: 'r13sprop', sp: T.id, get x() { return this.broken ? P.fx : bx; }, get y() { return this.broken ? P.fy : by; }, r: Math.max(0.5, Math.min(1.0, T.w * 0.45)), hp: T.hp, el: T.cls === 'glass' ? 'frost' : 'gold', P, onBreak(q) { try { breakIt(P, q); } catch (err) { if (typeof console !== 'undefined') console.warn('R13_SAD_PROPS break', err); } } });
        if (!e) return; P.e = e; if (X.propBody) X.propBody(e, bw, bh);
        P.o = o.obj ? o.obj({ x: P.fx, y: P.fy, r: 0, kind: 'r13sprop', draw: (c, Xs, Ys, Tz) => { try { drawProp(c, P, Xs, Ys, Tz); } catch (err) { if (typeof console !== 'undefined') console.warn('R13_SAD_PROPS draw', err); } } }) : null;
        byT[T.id] = (byT[T.id] || 0) + 1; });
      STATS.placed = list.filter(P => P.e).length; STATS.byType = byT; STATS.where = list.map(P => [P.T.id, +P.fx.toFixed(1), +P.fy.toFixed(1), Math.round(P.a / (PI / 2))]);
      return { list, update: dt => tick(dt) };
    } catch (e) { if (typeof console !== 'undefined') console.warn('R13_SAD_PROPS attach', e); LIVE = null; return null; } }
  function tick(dt) { const L = LIVE; if (!L) return; if (dt == null) { const t = L.X.g.t; dt = Math.min(0.1, Math.max(0, t - L.last)); L.last = t; if (!(dt > 0)) return; }
    L.t += dt; for (const P of L.list) { if (!P.e) continue; if (P.e.hp !== P.hp0 && !P.e.broken) { if (P.e.hp < P.hp0) hitIt(P, P.hp0 - P.e.hp); P.hp0 = P.e.hp; } if (P.bk) P.bk.t += dt; } stepFrags(dt); }
  const R = Math.random;
  function sfx(k, ...a) { try { const S = LIVE && LIVE.X.sfx; if (S && S[k]) S[k](...a); } catch (e) { /* (no sound) */ } }
  function hitIt(P, n) { STATS.hits++; const T = P.T, cl2 = T.cls === 'glass';
    // (its pieces cut now, and a house's dark picture made, so the break itself costs nothing)
    try { if (P.pic) { cut(P.pic, T.cls); if (!cl2) { const pd = pic('sp_' + T.id, P.pic.s, true); if (pd) cut(pd, T.cls); } } } catch (e) { /* (at the break) */ }
    if (cl2) { for (let i = 0; i < n && P.cracks.length < 4; i++) P.cracks.push(crackPath(P, P.cracks.length)); sfx('note', T.f * 1.5 + R() * 120, 0.22, 'sine', 0.08); sfx('note', T.f * 2.02, 0.14, 'triangle', 0.03, 0, 0.02); }
    else { P.shed++; const k = lowFx() ? 2 : 4; for (let i = 0; i < k; i++) tile(P, 0.75 + R() * 0.2); sfx('hiss', 0.12, 0.12, 2400); } }
  // a fine crack across the glass from the side it was struck (picture units: tiles from the foot, x right, y up)
  function crackPath(P, i) { const T = P.T, h = P.hgt, w = T.w * P.sc * 0.4, pts = []; let x = (i % 2 ? 1 : -1) * w * (0.3 + R() * 0.4), y = h * (0.25 + R() * 0.5); const dx = -Math.sign(x) * w * 0.28, dy = (R() - 0.5) * h * 0.12;
    pts.push([x, y]); for (let k = 0; k < 6; k++) { x += dx * (0.6 + R() * 0.7); y += dy + (R() - 0.5) * h * 0.1; pts.push([x, y]); } return pts; }
  function tile(P, zf) { const T = P.T, w = T.w * P.sc * 0.5; frag(P, F_TILE, { x: (R() - 0.5) * w * 1.4, y: (R() - 0.5) * 0.2, z: P.hgt * zf, vx: (R() - 0.5) * 2.4, vy: R() * 0.8, vz: 0.6 + R() * 1.6, vr: (R() - 0.5) * 14, r: R() * 6, life: 0.9 + R() * 0.4, g: 10, sz: 0.07 + R() * 0.04, col: R() < 0.5 ? '#2A3046' : '#3C4460' }); }
  function breakIt(P, q) { const t00 = nowMs(); try { breakIt0(P, q); } finally { STATS.breakMs += nowMs() - t00; } }
  function breakIt0(P, q) { STATS.breaks++; const L = LIVE; if (!L) return; const T = P.T, glassy = T.cls === 'glass', quiet = !!(q && q.quiet), lf = lowFx(), mv = !still();
    P.bk = { t: 0, crack: glassy ? 0.14 : 0, dark: glassy ? 0 : 0.28 }; if (glassy) for (let i = P.cracks.length; i < 4; i++) P.cracks.push(crackPath(P, i));
    const p = P.pic; const k = T.w * P.sc;
    if (p) { const pcs = cut(p, T.cls), sc = 1 / p.s * P.sc; let dp = null; if (!glassy) { const pd = pic('sp_' + T.id, p.s, true); dp = pd ? cut(pd, T.cls) : null; }
      pcs.forEach((pc, j) => { const src = dp && dp[j] ? dp[j] : pc, x = pc.cx * sc * (P.fl ? -1 : 1), z = -pc.cy * sc, out = Math.sign(x || R() - 0.5);
        let vx, vy, vz, g = 9; if (glassy) { const sp = mv ? 1.4 + R() * 2.2 : 0.2; vx = out * sp * (0.5 + R() * 0.7) + (R() - 0.5) * 0.8; vy = (R() - 0.5) * sp * 0.8; vz = mv ? 0.8 + R() * 2.0 : 0; if (T.drift) { g = 2.2; vz *= 0.4; vx *= 0.5; } if (T.split) vx = Math.sign(x) * (1.2 + R()) * (mv ? 1 : 0.2); }
        else { vx = -x * (mv ? 0.8 : 0.1) + (R() - 0.5) * 0.6; vy = (R() - 0.5) * 0.6; vz = mv ? R() * 0.8 : 0; g = 7; if (T.topple) { vx = (mv ? 1.2 + z * 1.3 : 0.2); vz = mv ? 0.4 : 0; } }
        frag(P, F_PIECE, { cv: src.cv, w: src.w * sc, h: src.h * sc, x, y: (R() - 0.5) * 0.1, z, vx, vy, vz, vr: (R() - 0.5) * (glassy ? 9 : 4), life: (glassy ? 0.95 : 1.25) + R() * 0.35, g, fl: P.fl, del: glassy ? 0.14 : 0.26 + R() * 0.08 }); }); }
    // the sparks of each kind: glints, the willow's leaves, droplets, the bells drifting, the ship's sea, the rain, roof tiles and dust
    const ng = lf ? 5 : 12; if (glassy) for (let i = 0; i < ng; i++) frag(P, F_GLINT, { x: (R() - 0.5) * k * 0.7, y: (R() - 0.5) * 0.3, z: P.hgt * (0.2 + R() * 0.7), vx: (R() - 0.5) * 3, vy: (R() - 0.5) * 1.2, vz: mv ? 0.5 + R() * 2.2 : 0, life: 0.6 + R() * 0.6, g: 4, sz: 0.05 + R() * 0.05, col: i % 3 ? '#9FF6F0' : '#FFFFFF', del: 0.12 });
    const drops = T.rain || T.splash || T.id === 'tear' || T.id === 'willow' ? (lf ? 4 : 9) : 0; for (let i = 0; i < drops; i++) frag(P, F_DROP, { x: (R() - 0.5) * k * 0.6, y: (R() - 0.5) * 0.2, z: P.hgt * (T.splash ? 0.35 : 0.3 + R() * 0.5), vx: (R() - 0.5) * 2.4, vy: (R() - 0.5), vz: mv ? 0.6 + R() * 1.8 : 0, life: 0.7 + R() * 0.4, g: 10, sz: 0.035 + R() * 0.03, col: T.splash ? '#6FB8E8' : '#CFF4FF', del: 0.14 });
    if (T.mat === 'leaves' || T.leaves) for (let i = 0; i < (lf ? 4 : 10); i++) frag(P, F_LEAF, { x: (R() - 0.5) * k * 0.8, y: (R() - 0.5) * 0.3, z: P.hgt * (0.4 + R() * 0.5), vx: (R() - 0.5) * 1.6, vy: (R() - 0.5) * 0.6, vz: mv ? R() * 0.8 : 0, vr: (R() - 0.5) * 8, life: 1.0 + R() * 0.4, g: 1.8, sz: 0.06, col: T.leaves ? '#3E7A4A' : '#8FF0E8', del: 0.15 });
    if (!glassy) { for (let i = 0; i < (lf ? 4 : 9); i++) tile(P, 0.65 + R() * 0.3); for (let i = 0; i < (lf ? 3 : 6); i++) frag(P, F_DUST, { x: (R() - 0.5) * k * 0.8, y: (R() - 0.5) * 0.3, z: R() * 0.3, vx: (R() - 0.5) * 1.2, vy: (R() - 0.5) * 0.5, vz: 0.2 + R() * 0.3, life: 0.9 + R() * 0.5, sz: 0.3 + R() * 0.25, col: '#8A90A4', del: 0.3 }); }
    if (T.wood) for (let i = 0; i < (lf ? 3 : 6); i++) frag(P, F_PLANK, { x: (R() - 0.5) * k * 0.7, z: P.hgt * (0.2 + R() * 0.4), vx: (R() - 0.5) * 2.6, vy: (R() - 0.5) * 0.6, vz: mv ? 0.6 + R() * 1.4 : 0, vr: (R() - 0.5) * 10, life: 1.0 + R() * 0.3, g: 9, sz: 0.12, col: '#5A4434', del: 0.26 });
    if (T.stone) for (let i = 0; i < (lf ? 3 : 6); i++) frag(P, F_TILE, { x: (R() - 0.5) * k * 0.8, z: P.hgt * (0.3 + R() * 0.4), vx: (R() - 0.5) * 2, vy: (R() - 0.5) * 0.5, vz: mv ? R() * 1.2 : 0, vr: (R() - 0.5) * 8, life: 1.0, g: 10, sz: 0.08, col: '#6A7488', del: 0.14 });
    // the sound: glass cracks, then a fading chime in its own key (the music box's notes falling, the clock's last stroke); a house's tiles and timbers, the chapel's bell
    if (L.t - L.snd < 0.07) return; L.snd = L.t; const kq = quiet ? 0.5 : 1;
    if (glassy) { sfx('crack'); sfx('note', T.f, 1.3, 'sine', 0.14 * kq, T.f * 0.995, 0.12); sfx('note', T.f * 1.5, 0.95, 'sine', 0.06 * kq, 0, 0.16); sfx('note', T.f * 2.01, 0.7, 'triangle', 0.035 * kq, 0, 0.2); sfx('hiss', 0.3, 0.12 * kq, 5200, 0.14);
      if (T.notes) [1, 0.84, 0.75, 0.63].forEach((m, i) => sfx('note', 1568 * m, 0.4, 'sine', 0.07 * kq, 0, 0.3 + i * 0.16));
      if (T.toll) sfx('note', 330, 1.6, 'sine', 0.12 * kq, 326, 0.2); if (T.splash) sfx('splash'); }
    else { sfx('hiss', 0.35, 0.22 * kq, 900, 0.05); sfx('note', 120, 0.3, 'sine', 0.22 * kq, 70, 0.26); if (T.glassy) { sfx('crack'); sfx('note', T.f * 2, 0.8, 'sine', 0.06 * kq, 0, 0.3); } if (T.bell) sfx('note', T.f, 1.5, 'triangle', 0.1 * kq, T.f * 0.98, 0.1); } }
  const GS2 = {};
  function spr(col) { if (GS2[col]) return GS2[col]; const s = mkc(32, 32), g = s.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, col); gr.addColorStop(0.35, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return (GS2[col] = s); }
  function drawProp(c, P, Xs, Ys, Tz) { const L = LIVE; if (!L || off() || !P.e) return; const t00 = nowMs(); try { drawProp0(c, P, Xs, Ys, Tz, L); } finally { STATS.drawMs += nowMs() - t00; } }
  function drawProp0(c, P, Xs, Ys, Tz, L) { tick(); const X = L.X, me = X.me, T = P.T;
    if (!P.bk && P.e.broken) P.bk = { t: 9, crack: 0, dark: 0 };   // (broken before it was ever drawn)
    if (P.bk && P.bk.t > 2.2) { P.live = false; return; }
    const cx = (X.W() / 2 - X.sx(0)) / Tz, cy = (X.H() / 2 - X.sy(0)) / Tz, rr = Math.hypot(X.W(), X.H()) / 2 / Tz + 3; if (Math.abs(P.fx - cx) > rr || Math.abs(P.fy - cy) > rr) return;
    const k0 = kOf(c), p = pic('sp_' + T.id, Tz * k0); if (!p) return; P.pic = p; STATS.drawn++;
    c.save(); upright(c, Xs, Ys, P.a); c.translate(Xs, Ys); const s = Tz / p.s * P.sc;
    const bk = P.bk, t = bk ? bk.t : 0, flash = P.e.flash > 0 ? P.e.flash : 0;
    // whole (or cracking / going dark): its picture, a jolt while struck, thinned while the pet is behind it
    if (!bk || t < Math.max(bk.crack, bk.dark)) { let a = 1; const u = upOf(P.a), dx = me.x - P.fx, dy = me.y - P.fy, along = dx * u[0] + dy * u[1], side = Math.abs(dx * u[1] - dy * u[0]);
      if (along > 0.1 && along < P.hgt * 0.95 && side < P.hw * 1.1 && !bk) a = 0.5; P.fade += (a - P.fade) * 0.2; c.save();
      if (flash > 0 && !still()) c.translate(Math.sin(L.t * 70) * Tz * 0.05 * flash / 0.12, 0); if (P.fl) c.scale(-1, 1);
      c.globalAlpha = P.fade * (bk && bk.dark ? 1 : 1); c.drawImage(p.cv, -p.ax * s, -p.ay * s, p.cv.width * s, p.cv.height * s);
      if (bk && bk.dark) { const dp = pic('sp_' + T.id, p.s, true); if (dp) { c.globalAlpha = P.fade * cl(t / bk.dark * 1.6, 0, 1); c.drawImage(dp.cv, -dp.ax * s, -dp.ay * s, dp.cv.width * s, dp.cv.height * s); } }
      c.globalAlpha = 1;
      // the cracks: a dark hairline under a bright one; on the breaking blow they flare
      if (P.cracks.length) { const fl2 = bk ? 1 + t / 0.14 * 2 : 1; c.lineJoin = 'round'; for (let pass = 0; pass < 2; pass++) { c.beginPath(); for (const cr of P.cracks) cr.forEach(([x, y], i) => (i ? c.lineTo(x * Tz, -y * Tz) : c.moveTo(x * Tz, -y * Tz))); c.strokeStyle = pass ? `rgba(235,255,255,${Math.min(1, 0.65 * fl2)})` : 'rgba(10,20,40,.45)'; c.lineWidth = Math.max(0.8, Tz * (pass ? 0.022 : 0.04) * (bk ? fl2 * 0.6 : 1)); c.stroke(); } }
      // the aqua sky catching the glass: now and then a slow gleam runs up across it
      if (T.cls === 'glass' && !bk && !still() && !lowFx()) { const ph = (L.t * 0.16 + P.i * 0.37) % 1; if (ph < 0.18) { const u = ph / 0.18, gw = T.w * P.sc * 0.5; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 * Math.sin(u * PI); const r3 = Tz * 0.32; c.drawImage(spr('rgba(160,255,245,1)'), (lerp(-gw, gw, u)) * Tz - r3, -P.hgt * Tz * (0.25 + 0.55 * u) - r3, r3 * 2, r3 * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } }
      if (flash > 0 || (bk && bk.crack)) { c.globalCompositeOperation = 'lighter'; const g2 = bk && bk.crack ? 0.8 * (1 - t / bk.crack) + 0.3 : flash / 0.12 * 0.45; c.globalAlpha = cl(g2, 0, 1); const gs = spr(T.cls === 'glass' ? 'rgba(170,255,250,1)' : 'rgba(255,200,120,1)'), R2 = Tz * T.w * P.sc * 0.55; c.drawImage(gs, -R2, -P.hgt * Tz * 0.4 - R2, R2 * 2, R2 * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
      c.restore(); }
    // the debris
    if (NFON > 0) { for (const f of FR) { if (!f.on || f.P !== P || f.del > 0) continue; const u = f.t / f.life, a = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1, X2 = f.x * Tz, Y2 = (f.y * GY - f.z) * Tz; if (a <= 0.01) continue;
        if (f.k === F_PIECE) { c.save(); c.globalAlpha = a; c.translate(X2, Y2); c.rotate(f.r); if (f.fl) c.scale(-1, 1); c.drawImage(f.cv, -f.w * Tz / 2, -f.h * Tz / 2, f.w * Tz, f.h * Tz); c.restore(); }
        else if (f.k === F_GLINT || f.k === F_DUST) { c.globalCompositeOperation = f.k === F_GLINT ? 'lighter' : 'source-over'; const tw2 = f.k === F_GLINT ? 0.7 + 0.3 * Math.sin(f.t * 30 + f.x * 9) : 1, r2 = f.sz * Tz * (f.k === F_DUST ? 1 + u * 1.4 : 1); c.globalAlpha = a * tw2 * (f.k === F_DUST ? 0.35 : 1); c.drawImage(spr(f.col), X2 - r2, Y2 - r2, r2 * 2, r2 * 2); c.globalCompositeOperation = 'source-over'; }
        else { c.save(); c.globalAlpha = a; c.translate(X2, Y2); c.rotate(f.r); c.fillStyle = f.col; const w2 = f.sz * Tz; if (f.k === F_DROP) { c.beginPath(); c.ellipse(0, 0, w2 * 0.6, w2, 0, 0, TAU); c.fill(); } else if (f.k === F_PLANK) c.fillRect(-w2, -w2 * 0.18, w2 * 2, w2 * 0.36); else if (f.k === F_LEAF) { c.beginPath(); c.ellipse(0, 0, w2, w2 * 0.4, 0, 0, TAU); c.fill(); } else { c.fillRect(-w2, -w2 * 0.6, w2 * 2, w2 * 1.2); c.fillStyle = 'rgba(200,215,245,.25)'; c.fillRect(-w2, -w2 * 0.6, w2 * 2, w2 * 0.3); } c.restore(); } }
      c.globalAlpha = 1; }
    c.restore(); }
  /* the loading screen: each kind's picture at the screen's sharpness */
  function preload(Pp) { if (off() || !LIVE) return []; let ppt = 48; try { ppt = Pp.Tz() * kOf(Pp.c); } catch (e) { /* (a default) */ } const seen = {}; const jobs = [];
    for (const P of LIVE.list) { if (seen[P.T.id]) continue; seen[P.T.id] = 1; jobs.push(() => { try { const p = pic('sp_' + P.T.id, ppt); if (p) cut(p, P.T.cls); } catch (e) { /* (later) */ } }); if (P.T.cls === 'house') jobs.push(() => { try { const p = pic('sp_' + P.T.id, ppt, true); if (p) cut(p, P.T.cls); } catch (e) { /* (at its first blow) */ } }); } return jobs; }   // (each picture cut into its pieces here too: a break costs nothing)
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13sprops) { Rf.__r13sprops = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13sad') b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  hookRift();
  function release() { for (const [, p] of PIC) freePic(p); PIC.clear(); for (const k in HAVE) delete HAVE[k]; for (const k in WANT) delete WANT[k]; for (const f of FR) { f.on = false; f.P = null; f.cv = null; } NFON = 0;
    for (const k in DEF) { const G = DEF[k].G; if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const p in G.MESH) if (G.MESH[p]) GLM.free(G.MESH[p]); G.MESH = null; } LIVE = null; STATS.released++; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13spRel) { const c0 = GD.create; GD.__r13spRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { if (LIVE || PIC.size) release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  /* (tests) one kind rendered afresh, timed */
  function timeBake(id, ppt, dark) { const t0 = nowMs(); const p = bake('sp_' + id, ppt, dark); const ms = nowMs() - t0; return { ms: +ms.toFixed(1), w: p ? p.cv.width : 0, h: p ? p.cv.height : 0, gl: !!(p && p.gl), p }; }
  return { attach, preload, release, TYPES, DEF, bake, timeBake, cut, tick, get stats() { return Object.assign({ live: !!LIVE, glOn: glOk(), pics: PIC.size, fragsOn: NFON }, STATS); }, get live() { return LIVE; } };
})();
if (typeof window !== 'undefined') window.R13_SAD_PROPS = R13_SAD_PROPS;
