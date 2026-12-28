/* ---------- (R13 Fear props) R13_FEAR_PROPS: the Hanging Maw's twenty breakable props (Rift 13 brief 2, section 3) ----------
   The user's concept art (three sheets): a taiko drum on a timber cradle, a tsuzumi hourglass drum, a koto on a low stand, a
   shamisen on a leaning rack, a bundle of shakuhachi flutes, a bronze shrine gong; hanging bamboo wind chimes, a carved horned oni
   mask, a shishi dance lion's head with a hinged jaw, a lacquered tengu mask on its display; a straw-roofed treehouse, a stilted
   fishing hut, an abandoned cliffside tea stall, a timber watchtower; a rope-bound sake barrel, a split-bamboo fish trap, a paper
   lantern tree, a weathered stone guardian lion, a suspended wooden cargo cage, a rack of bundled festival parasols.
   THE PICTURES: each model is a GLM mesh (materials R13P-FEAR-PROPS-MAT 2140..2169, 20k5uz) rendered once a zoom into a cached
     picture, lit as the cliff town's scenery (20zzm3); without WebGL (or on a software rasteriser, unless window.__R13_GL = 1) a
     plain 2D painting of the same silhouette. A frame only lays the pictures down. Meshes and pictures are let go with the dungeon.
   THE BREAKING (the engine's own: 20l's extras, Rift 12's precedent 20zzk3f): every prop is registered with X.breakable (damage,
     hit sparks and thud, the crash, the 35% coin, cleanup) and a body (X.propBody: a pet shot crossing its picture hits it); the
     normal attacks, swings, sparks, boomerangs, areas and ults all reach it. Nothing about a prop is a tile: the map is never
     changed (no route opens or closes), the pet walks past them, and they are never monsters (the 200 count only monsters).
     Broken stays broken for the rest of the visit (as a floor's props). A prop on the town's floors breaks through BREAK_FX (20b2:
     its own picture cracks and shatters, dust, the material's sound); on the ceiling, the wall or a causeway its pieces fly in its
     own surface's frame (local gravity: they fall toward that surface and fade quickly; a piece over the void falls away). Each
     type then has its own end: the taiko's one deep boom as its skin splits, the koto's strings snapping one after another, the
     huts, treehouse, tea stall and watchtower collapsing inward into timber and tiles, the gong rolling off ringing, the chimes'
     cascade, the lantern tree's lanterns flaring out, the cage dropping as its ropes snap, the parasols springing out of the rack...
     A hit jolts the prop (not with reduced motion) and some answer it (the gong hums, the taiko thumps, the shishi's jaw clacks).
   PLACEMENT (plan(), from the stage's map once; the same every visit): 80 props, about one per fifteen tiles of floor (a generated
     floor scatters 2-5 props in a room of ~80-100 tiles; here a little denser), every one of the twenty four times: along the rims (the middle of each walk left clear),
     at the turns, near the first approach, big ones (huts, treehouse, tea stall, watchtower, lantern tree, cage) on sturdy back
     ledges (their picture over the void behind, never over a lane); instruments and masks clustered beneath swaying eaves. Kept
     off the gravity wells (jumps and landings), the start, Whiskling Cliff (the guardian's floor), the scene's lanterns, cranes,
     stalls and clutter, the 2-wide wind shelves (combat lanes) and the folding causeways.
   (R13 PD, brief 3 section 2) THEN THE CLUSTERS: about as many again (o.more, 80) in groups of 2..5 small and medium props of mixed
     kinds, each with its own scale (I.k: picture, body and pieces), uneven spacing, on the broad empty floors near the brood's packs
     (R13.propClusters / R13.packsOf, 20zzm): smashed on the way while fighting. Kept off the wells' approaches and landings (3.4 tiles),
     the start, Whiskling Cliff, the scene's things, the eaves and every narrow way. window.__R13_PROPS_MORE = 0: no clusters.
   lowFx: coarser meshes, fewer pieces; reduced motion: no jolt, no sway, no shake. window.__R13_PROPS = 0: nothing of this file.
   API (global R13_FEAR_PROPS): attach(X, o) -> { update(dt), draw(c) } (makeFear: o = { surfAt, pads, guard, start }), plan(o),
   TYPES, preload(P), release(), studio(name, ppt) (tests), stats, live. */
var R13_FEAR_PROPS = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const off = () => win('__R13_PROPS') === 0;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const still = () => { try { return typeof reduceMotion !== 'undefined' && !!reduceMotion; } catch (e) { return false; } };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ease = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const hash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? cl(Math.hypot(m.a, m.b), 0.5, 4) : 1) * DRAWK.world /* v680 */; };
  const STATS = { pics: 0, gl: 0, flat: 0, bakeMs: 0, placed: 0, per: {}, eaves: 0, breaks: 0, local: 0, viaFx: 0, drawn: 0, frames: 0, hits: 0, shards: 0, chips: 0, released: 0, updMs: 0, drawMs: 0, log: [] };
  let GS = null;
  function glowS(col) { GS = GS || {}; if (GS[col]) return GS[col]; const s = mkc(64, 64), g = s.getContext('2d'), n = parseInt(col.slice(1), 16), cs = `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${cs},1)`); gr.addColorStop(0.3, `rgba(${cs},.5)`); gr.addColorStop(0.65, `rgba(${cs},.12)`); gr.addColorStop(1, `rgba(${cs},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GS[col] = s); }

  /* ======================= the models (GLM; world: x east, y toward the viewer, z up; one unit a tile; the foot at the origin) ======================= */
  const GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195];
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const LT = { lk: vnrm([-0.55, 0.38, 0.75]), ls: vnrm([-0.35, 0.3, 0.9]), lr: vnrm([0.5, -0.8, 0.32]), key: [1.32, 1.08, 1.0], rim: [1.1, 0.4, 0.86] };
  const OUTC = [0.06, 0.03, 0.07], UPW = [0, 0, 1], GLCAP = 1400;
  // materials (R13P-FEAR-PROPS-MAT)
  const RED = 2140, BLACK = 2140.1, PLUM = 2140.2, GILT = 2140.3, SAKE = 2140.4, TIMB = 2141, KIRI = 2141.1, BOARD = 2141.2, TILE = 2141.3, WIN = 2141.4,
    HIDE = 2142, LANR = 2142.1, LANC = 2142.2, PARR = 2142.3, PARP = 2142.4, CORD = 2143, STRAW = 2143.1, THATCH = 2143.2, WEAVE = 2143.3, BALE = 2143.4,
    BAMB = 2144, BAMP = 2144.1, SILK = 2144.2, IVBR = 2144.3, NET = 2144.4, GONG = 2145, BRASS = 2145.1, IRON = 2145.2, GOLD = 2145.3, BELL = 2145.4,
    GRAN = 2146, ROCK = 2146.1, MOSS = 2146.2, BALL = 2146.3, CUP = 2146.4, ONI = 2147, LACF = 2147.1, IVORY = 2147.2, GOLDM = 2147.3, HAIR = 2147.4,
    EYE = 2148, MOUTH = 2148.1, BARK = 2148.2, DRAPE = 2148.3, PUPIL = 2148.4, PARC = 2149, CLOTH = 2149.1, FLOAT = 2149.2, FLAME = 2149.3, FLAG = 2149.4;
  /* ---- builder helpers ---- */
  const bar = (B, a, b, w, m, bv) => { const d = vsub(b, a), L = vlen(d); B.along(a, d); B.box([L / 2, 0, 0], [L / 2, w, w], bv == null ? Math.min(w * 0.3, 0.015) : bv, m); B.pop(); };
  const rod = (B, a, b, r, m, seg) => B.tube(a, b, r, r, m, { seg: seg || 8 });
  const upL = (B, o, prof, m, seg) => { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], o); B.lathe(prof, m, { seg: seg || 16 }); B.pop(); };
  const axL = (B, o, d, prof, m, seg) => { B.along(o, d); B.lathe(prof, m, { seg: seg || 16 }); B.pop(); };
  const slab = (B, c, ux, uy, h, b, m) => { const uz = vnrm(vcross(ux, uy)); B.push(ux, uy, uz, c); B.box([0, 0, 0], h, b, m); B.pop(); };
  // (a tassel: a cord down from a, a knot, a skirt of threads)
  const tassel = (B, a, len, r, m) => { const k = vadd(a, [0, 0, -len * 0.45]); rod(B, a, k, r * 0.35, m || CORD, 5); B.sph(vadd(k, [0, 0, -r * 0.4]), r * 0.8, GILT, 6); B.tube(vadd(k, [0, 0, -r * 0.9]), vadd(a, [0, 0, -len]), r * 0.7, r * 1.25, m || CORD, { seg: 7, cap1: 'flat' }); };
  // (a curve of tubes through points, radius from r0 to r1)
  const curve = (B, pts, r0, r1, m, seg) => { for (let i = 0; i < pts.length - 1; i++) { const u0 = i / (pts.length - 1), u1 = (i + 1) / (pts.length - 1); B.tube(pts[i], pts[i + 1], lerp(r0, r1, u0), lerp(r0, r1, u1), m, { seg: seg || 8 }); } };
  // (a frame whose x is d, z the nearest to up)
  const frameOf = (d, up) => { const x = vnrm(d), y = vnrm(vcross(up || [0, 0, 1], x)), z = vcross(x, y); return [x, y, z]; };
  const studRing = (B, c, x, y, R, n, r, m) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; B.sph(vadd(c, vadd(vmul(x, Math.cos(a) * R), vmul(y, Math.sin(a) * R))), r, m || BRASS, 6); } };

  /* 1 taiko: a lacquered barrel drum on its side on two crossed trestles; studded rims, a straw rope, a ring handle, a tomoe on its face */
  function taiko(q) { const B = GLM.builder(q), zc = 0.6, [ax, sd, up] = frameOf([0.5, 0.86, 0]);
    for (const s of [-1, 1]) { const o = vmul(ax, s * 0.24);
      bar(B, vadd(o, vmul(sd, -0.4)), vadd(vadd(o, vmul(sd, 0.2)), [0, 0, 0.5]), 0.042, TIMB); bar(B, vadd(o, vmul(sd, 0.4)), vadd(vadd(o, vmul(sd, -0.2)), [0, 0, 0.5]), 0.042, TIMB);
      for (const t of [-1, 1]) { B.push(sd, ax, up, vadd(o, vmul(sd, t * 0.42))); B.box([0, 0, 0.045], [0.08, 0.065, 0.045], 0.012, TIMB); B.box([0, 0, 0.014], [0.085, 0.07, 0.014], 0.005, GILT); B.pop(); } }
    for (const t of [-1, 1]) bar(B, vadd(vmul(ax, -0.32), vadd(vmul(sd, t * 0.3), [0, 0, 0.14])), vadd(vmul(ax, 0.32), vadd(vmul(sd, t * 0.3), [0, 0, 0.14])), 0.032, TIMB);
    B.push(ax, sd, up, [0, 0, zc]);
    B.lathe([[-0.33, 0.3], [-0.28, 0.335], [-0.14, 0.37], [0, 0.382], [0.14, 0.37], [0.28, 0.335], [0.33, 0.3]], RED, { seg: 30 });
    for (const s of [-1, 1]) { B.ell([s * 0.334, 0, 0], [0.012, 0.305, 0.305], HIDE, { seg: 30, rings: 10 }); B.torX([s * 0.318, 0, 0], 0.312, 0.024, BLACK, { seg: 30, rseg: 5 });
      studRing(B, [s * 0.336, 0, 0], [0, 1, 0], [0, 0, 1], 0.292, 22, 0.016, BRASS); studRing(B, [s * 0.29, 0, 0], [0, 1, 0], [0, 0, 1], 0.34, 18, 0.014, BRASS); }
    for (const x of [-0.18, 0.18]) B.torX([x, 0, 0], 0.374, 0.012, BLACK, { seg: 28, rseg: 4 });
    B.torX([-0.06, 0, 0], 0.384, 0.026, STRAW, { seg: 28, rseg: 6 }); B.torX([0.02, 0, 0], 0.383, 0.022, STRAW, { seg: 28, rseg: 6 });
    B.push([0, 1, 0], [1, 0, 0], [0, 0, -1], [-0.02, -0.38, 0.05]); B.tor([0, 0, 0], 0.07, 0.014, BRASS, { seg: 14, rseg: 4 }); B.pop(); B.sph([-0.02, -0.385, 0.12], 0.04, BRASS, 8);
    // (the rope's tassels hanging at its side)
    B.pop(); tassel(B, vadd(vadd(vmul(ax, -0.04), vmul(sd, -0.36)), [0, 0, zc - 0.12]), 0.32, 0.03); tassel(B, vadd(vadd(vmul(ax, 0.06), vmul(sd, 0.3)), [0, 0, zc - 0.2]), 0.28, 0.028);
    // the tomoe: three commas on the front head
    B.push(ax, sd, up, [0, 0, zc]); B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0.348, 0, 0]);
    for (let k = 0; k < 3; k++) { const a0 = k / 3 * TAU + 0.4; for (let i = 0; i < 7; i++) { const u = i / 6, a = a0 + u * 2.2, r = 0.115 + u * 0.08, rr = 0.075 * (1 - u * 0.85);
        B.ell([0, Math.cos(a) * r, Math.sin(a) * r], [0.006, rr, rr], PUPIL, { seg: 10, rings: 3 }); } }
    B.pop(); B.pop();
    return { body: B.done() }; }
  /* 2 tsuzumi: an hourglass drum lying on its side: two hide heads on black lacquer rims, gold studs, red cords zig-zagging between them */
  function tsuzumi(q) { const B = GLM.builder(q), zc = 0.27, [ax, sd, up] = frameOf([0.86, 0.5, 0.06]);
    B.push(ax, sd, up, [0, 0, zc]);
    B.lathe([[-0.33, 0.2], [-0.24, 0.15], [-0.1, 0.085], [0, 0.078], [0.1, 0.085], [0.24, 0.15], [0.33, 0.2]], BLACK, { seg: 22 });
    for (const s of [-1, 1]) { B.ell([s * 0.37, 0, 0], [0.018, 0.25, 0.25], HIDE, { seg: 26, rings: 8 }); B.torX([s * 0.36, 0, 0], 0.255, 0.03, BLACK, { seg: 26, rseg: 5 }); B.torX([s * 0.372, 0, 0], 0.25, 0.012, GILT, { seg: 26, rseg: 4 }); studRing(B, [s * 0.348, 0, 0], [0, 1, 0], [0, 0, 1], 0.262, 8, 0.022, GILT); }
    for (let i = 0; i < 8; i++) { const a0 = i / 8 * TAU, a1 = (i + 0.5) / 8 * TAU; rod(B, [-0.34, Math.cos(a0) * 0.255, Math.sin(a0) * 0.255], [0.34, Math.cos(a1) * 0.255, Math.sin(a1) * 0.255], 0.011, CORD, 5); rod(B, [0.34, Math.cos(a1) * 0.255, Math.sin(a1) * 0.255], [-0.34, Math.cos(a0 + TAU / 8) * 0.255, Math.sin(a0 + TAU / 8) * 0.255], 0.011, CORD, 5); }
    B.torX([-0.03, 0, 0], 0.095, 0.022, CORD, { seg: 16, rseg: 5 }); B.torX([0.04, 0, 0], 0.093, 0.02, CORD, { seg: 16, rseg: 5 });
    for (const [x, a] of [[-0.18, 1.0], [0.16, 2.2], [0.05, 4.1]]) B.ell([x, Math.cos(a) * 0.115, Math.sin(a) * 0.115], [0.035, 0.03, 0.03], GILT, { seg: 8, rings: 4 });
    // red waves on the front head
    for (let i = 0; i < 4; i++) { const a = -2.1 + i * 0.32; B.ell([0.386, Math.cos(a) * 0.15, Math.sin(a) * 0.15], [0.004, 0.05, 0.03], CLOTH, { seg: 8, rings: 3 }); }
    B.pop(); tassel(B, [0.05, 0.08, zc - 0.06], 0.22, 0.028);
    return { body: B.done() }; }
  /* 3 koto: a long kiri-wood board with thirteen silk strings over ivory bridges, red lacquer ends, on a low black stand */
  const KOTO = { L: 0.86, W: 0.18, z: 0.38, rot: -0.16, n: 13 };
  function kotoStr(i) { const K = KOTO, y = -K.W * 0.78 + i * (K.W * 1.56) / (K.n - 1), c = Math.cos(K.rot), s = Math.sin(K.rot), P = x => [x * c - y * s, x * s + y * c, K.z + 0.07 + 0.02 * Math.cos(y * 6)];
    return [P(-K.L + 0.12), P(K.L - 0.1)]; }
  function koto(q) { const B = GLM.builder(q), K = KOTO, c = Math.cos(K.rot), s = Math.sin(K.rot);
    B.push([c, s, 0], [-s, c, 0], [0, 0, 1], [0, 0, 0]);
    for (const x of [-0.56, 0.58]) { for (const t of [-1, 1]) { bar(B, [x - 0.12, t * 0.2, 0.02], [x - 0.04, t * 0.14, K.z - 0.05], 0.03, BLACK); bar(B, [x + 0.12, t * 0.2, 0.02], [x + 0.04, t * 0.14, K.z - 0.05], 0.03, BLACK); }
      B.box([x, 0, K.z - 0.05], [0.12, 0.2, 0.025], 0.01, BLACK); B.box([x, 0, 0.03], [0.14, 0.22, 0.02], 0.008, BLACK); B.ell([x, 0.222, K.z - 0.05], [0.03, 0.006, 0.03], GILT, { seg: 10, rings: 4 }); }
    B.box([0, 0, K.z], [K.L, K.W, 0.04], 0.012, BLACK);
    B.surf((u, v) => { const x = -K.L + u * 2 * K.L, y = -K.W + v * 2 * K.W; return [x, y, K.z + 0.04 + 0.03 * Math.cos((v - 0.5) * 2.4) - 0.012 * Math.cos(u * PI)]; }, 12, 6, () => KIRI);
    for (const sx of [-1, 1]) { B.box([sx * (K.L + 0.04), 0, K.z + 0.01], [0.06, K.W + 0.02, 0.07], 0.02, RED); B.box([sx * (K.L + 0.1), 0, K.z + 0.01], [0.012, K.W + 0.01, 0.06], 0.006, GILT);
      for (let i = 0; i < 4; i++) B.ell([sx * (K.L - 0.02 - i * 0.05), K.W + 0.004, K.z - 0.005], [0.03, 0.004, 0.012], GILT, { seg: 8, rings: 3 }); }
    for (let i = 0; i < K.n; i++) { const y = -K.W * 0.78 + i * (K.W * 1.56) / (K.n - 1), zz = K.z + 0.07 + 0.02 * Math.cos(y * 6);
      rod(B, [-K.L + 0.12, y, zz], [K.L - 0.1, y, zz], 0.0045, SILK, 4); }
    B.pop();
    // (the bridges: placed again in the board's frame, under each string)
    B.push([c, s, 0], [-s, c, 0], [0, 0, 1], [0, 0, 0]);
    for (let i = 0; i < K.n; i++) { const y = -K.W * 0.78 + i * (K.W * 1.56) / (K.n - 1), zz = K.z + 0.07 + 0.02 * Math.cos(y * 6), bx = -0.42 + i * 0.07 + (i % 2) * 0.02; B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [bx, y, zz - 0.055]); B.prism([[-0.024, 0], [0.024, 0], [0.008, 0.056], [-0.008, 0.056]], -0.008, 0.008, IVBR); B.pop(); }
    B.pop();
    tassel(B, [(K.L + 0.08) * c, (K.L + 0.08) * s + 0.12, K.z - 0.02], 0.26, 0.026); tassel(B, [-(K.L + 0.08) * c, -(K.L + 0.08) * s + 0.14, K.z - 0.02], 0.24, 0.024);
    return { body: B.done() }; }
  /* 4 shamisen: its square drum body and long neck leaning on a black lacquered rack with a scrolled foot */
  function shamisen(q) { const B = GLM.builder(q), u = vnrm([0.4, -0.22, 0.89]), nf = vnrm(vsub([0.08, 0.96, 0.2], vmul(u, vdot([0.08, 0.96, 0.2], u)))), sx = vcross(nf, u), base = [-0.12, 0.12, 0.08];
    // the rack: a foot, two uprights leaning back, a rest for the neck, a scroll
    bar(B, [-0.42, 0.06, 0.03], [0.32, -0.02, 0.03], 0.035, BLACK); bar(B, [-0.36, 0.1, 0.03], [-0.3, -0.26, 0.03], 0.03, BLACK); bar(B, [0.26, 0.04, 0.03], [0.32, -0.3, 0.03], 0.03, BLACK);
    bar(B, [-0.3, -0.12, 0.03], [-0.06, -0.24, 0.86], 0.03, BLACK); bar(B, [0.3, -0.16, 0.03], [0.14, -0.26, 0.86], 0.03, BLACK); bar(B, [-0.1, -0.24, 0.84], [0.2, -0.27, 0.84], 0.03, BLACK);
    B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [-0.4, 0.07, 0.13]); B.tor([0, 0, 0], 0.08, 0.018, BLACK, { seg: 14, rseg: 4, ph1: PI * 1.6 }); B.pop();
    B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0.3, -0.04, 0.12]); B.tor([0, 0, 0], 0.07, 0.016, BLACK, { seg: 14, rseg: 4, ph0: PI * 0.5, ph1: PI * 2 }); B.pop();
    for (const p of [[-0.2, 0.0, 0.32], [0.17, -0.04, 0.32]]) B.ell(p, [0.03, 0.01, 0.03], GILT, { seg: 8, rings: 3 });
    // the shamisen: body, hide, neck, pegbox, pegs, strings
    B.push(sx, nf, u, vadd(base, vmul(u, 0.2)));
    B.box([0, 0, 0], [0.19, 0.06, 0.18], 0.04, RED); B.box([0, 0.058, 0], [0.165, 0.008, 0.155], 0.01, HIDE); B.box([0, -0.058, 0], [0.165, 0.008, 0.155], 0.01, HIDE);
    for (const a of [-1, 1]) for (const b of [-1, 1]) B.box([a * 0.175, 0, b * 0.165], [0.03, 0.065, 0.03], 0.008, GILT);
    B.box([0, 0.068, -0.12], [0.05, 0.006, 0.02], 0.004, IVBR);
    B.box([0, 0.03, 0.58], [0.028, 0.022, 0.42], 0.008, TIMB); B.box([0, 0.0, 1.04], [0.032, 0.03, 0.07], 0.01, TIMB);
    B.push([1, 0, 0], [0, Math.cos(0.5), -Math.sin(0.5)], [0, Math.sin(0.5), Math.cos(0.5)], [0, -0.01, 1.12]); B.box([0, 0, 0.06], [0.03, 0.022, 0.07], 0.008, TIMB); B.pop();
    for (const [z, d] of [[1.0, 1], [1.06, -1], [1.11, 1]]) rod(B, [-0.09 * d, 0.0, z], [0.1 * d, 0.0, z], 0.011, TIMB, 6);
    for (const xx of [-0.012, 0, 0.012]) rod(B, [xx, 0.07, -0.13], [xx * 0.5, 0.058, 0.98], 0.0035, SILK, 4);
    B.pop(); tassel(B, vadd(vadd(base, vmul(u, 1.18)), [0.03, 0.02, -0.04]), 0.3, 0.028); tassel(B, vadd(vadd(base, vmul(u, 0.06)), vmul(sx, -0.17)), 0.16, 0.022);
    return { body: B.done() }; }
  /* 5 shakuhachi: five bamboo flutes of falling length bound with a red cord, a bow and tassels */
  function shakuhachi(q) { const B = GLM.builder(q), L = [1.16, 1.06, 0.96, 0.86, 0.76];
    for (let i = 0; i < 5; i++) { const x = -0.24 + i * 0.12, bt = [x, 0.04 - i * 0.012, 0.0], tp = [x - 0.02 + i * 0.03, -0.06 - i * 0.01, L[i]];
      B.tube(vadd(bt, [0, 0, 0.06]), tp, 0.058, 0.05, BAMB, { seg: 12, cap0: 'flat', cap1: 'flat' }); upL(B, bt, [[0, 0.065], [0.03, 0.072], [0.07, 0.064]], BAMB, 12);
      B.ell(vadd(tp, [0, 0.0, 0.004]), [0.04, 0.04, 0.006], MOUTH, { seg: 10, rings: 3 });
      for (let h = 0; h < 4; h++) { const z = 0.32 + h * 0.11 + (L[i] - 0.76) * 0.2, k = z / L[i], p = vadd(vmul(bt, 1 - k), vmul(tp, k)); B.ell(vadd(p, [0, 0.054, 0]), [0.012, 0.006, 0.014], PUPIL, { seg: 6, rings: 3 }); } }
    B.push([1.85, 0, 0], [0, 0.7, 0], [0, 0, 1], [0.0, -0.02, 0.4]); B.tor([0, 0, 0], 0.17, 0.022, CORD, { seg: 24, rseg: 5 }); B.tor([0, 0, 0.05], 0.17, 0.018, CORD, { seg: 24, rseg: 5 }); B.pop();
    for (const s of [-1, 1]) { B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [s * 0.06, 0.13, 0.43]); B.push([0.6, 0, 0], [0, 1, 0], [0, 0, 1]); B.tor([0, 0, 0], 0.05, 0.016, CORD, { seg: 12, rseg: 4 }); B.pop(); B.pop(); }
    B.sph([0, 0.14, 0.42], 0.03, CORD, 8); tassel(B, [-0.02, 0.15, 0.4], 0.3, 0.03); tassel(B, [0.04, 0.15, 0.38], 0.24, 0.026); B.sph([0.0, 0.16, 0.26], 0.026, GILT, 8);
    return { body: B.done() }; }
  /* 6 gong: a bronze gong (verdigris, gold waves, a gold boss) hung by red cords in a torii frame with upturned ends */
  function gong(q) { const B = GLM.builder(q), PX = 0.5, H = 1.28;
    for (const s of [-1, 1]) { B.box([s * PX, 0, H / 2], [0.06, 0.06, H / 2], 0.015, TIMB); B.box([s * PX, 0, 0.06], [0.11, 0.1, 0.06], 0.02, TIMB); B.box([s * PX, 0, 0.012], [0.115, 0.105, 0.012], 0.005, GILT);
      B.torZ([s * PX, 0, 0.3], 0.075, 0.018, STRAW, { seg: 14, rseg: 4 }); B.torZ([s * PX, 0, 0.34], 0.075, 0.018, STRAW, { seg: 14, rseg: 4 }); B.sph([s * PX, 0.065, 1.0], 0.03, BRASS, 8); }
    B.box([0, 0, 1.0], [PX + 0.2, 0.045, 0.045], 0.012, TIMB); B.box([0, 0, H + 0.04], [PX + 0.22, 0.07, 0.05], 0.015, TIMB);
    B.surf((u, v) => { const x = (u - 0.5) * 2 * (PX + 0.42), t = Math.abs(u - 0.5) * 2; return [x, (v - 0.5) * 0.18, H + 0.12 + 0.12 * Math.pow(t, 3) + v * 0.0]; }, 16, 2, () => TIMB);
    B.surf((u, v) => { const x = (u - 0.5) * 2 * (PX + 0.42), t = Math.abs(u - 0.5) * 2; return [x, (v - 0.5) * 0.18, H + 0.06 + 0.12 * Math.pow(t, 3)]; }, 16, 2, () => TIMB, { flip: true });
    for (const s of [-1, 1]) { B.box([s * (PX + 0.42), 0, H + 0.13 + 0.12], [0.006, 0.09, 0.06], 0, TIMB); B.box([s * PX, 0.075, H + 0.04], [0.03, 0.006, 0.03], 0.004, GILT); }
    // the gong: a dish facing the viewer
    const gc = [0, 0.02, 0.6]; B.along(gc, [0, 1, 0.12]); B.lathe([[-0.035, 0.0], [-0.035, 0.41], [-0.012, 0.44], [0.012, 0.43], [0.03, 0.36], [0.035, 0.0]], GONG, { seg: 34 }); B.torX([0.0, 0, 0], 0.425, 0.02, GONG, { seg: 34, rseg: 5 });
    B.sph([0.06, 0, 0], 0.085, GOLD, 14); B.pop();
    for (const s of [-1, 1]) { rod(B, [s * 0.26, 0.02, 0.98], [s * 0.3, 0.04, 0.94], 0.012, CORD, 5); B.torY([s * 0.3, 0.04, 0.92], 0.035, 0.012, BRASS, { seg: 10, rseg: 4 }); rod(B, [s * 0.3, 0.04, 0.89], [s * 0.29, 0.03, 0.98], 0.012, CORD, 5); tassel(B, [s * 0.35, 0.05, 0.96], 0.34, 0.03); }
    rod(B, [0, 0.08, 0.17], [0, 0.07, 0.04], 0.01, CORD, 5); tassel(B, [0, 0.08, 0.2], 0.17, 0.026);
    return { body: B.done() }; }
  /* 7 wind chimes: six pale bamboo tubes from a lacquered bar on a bamboo crook, red tassels, a tattered red streamer */
  function chimes(q) { const B = GLM.builder(q);
    B.box([-0.36, 0, 0.04], [0.14, 0.12, 0.04], 0.015, TIMB); B.tube([-0.36, 0, 0.06], [-0.36, 0, 1.55], 0.04, 0.035, BAMB, { seg: 10, cap1: 'flat' });
    curve(B, [[-0.36, 0, 1.52], [-0.24, 0, 1.62], [0.0, 0, 1.66], [0.14, 0, 1.6]], 0.03, 0.025, BAMB, 8);
    rod(B, [0.0, 0, 1.64], [0.0, 0.02, 1.42], 0.008, STRAW, 4); B.torY([0.0, 0, 1.65], 0.035, 0.01, IRON, { seg: 10, rseg: 4 });
    bar(B, [-0.33, 0.02, 1.34], [0.33, 0.02, 1.34], 0.032, BLACK); for (const s of [-1, 1]) { B.sph([s * 0.34, 0.02, 1.34], 0.04, GILT, 8); rod(B, [s * 0.3, 0.02, 1.36], [0.0, 0.02, 1.42], 0.007, STRAW, 4); tassel(B, [s * 0.36, 0.03, 1.32], 0.24, 0.024); }
    for (let i = 0; i < 6; i++) { const x = -0.25 + i * 0.1, len = [0.36, 0.46, 0.4, 0.5, 0.42, 0.34][i], z0 = 1.24 - (i % 2) * 0.03;
      rod(B, [x, 0.02, 1.32], [x, 0.02, z0 + 0.02], 0.005, STRAW, 4); B.tube([x, 0.02, z0], [x, 0.02, z0 - len], 0.034, 0.034, BAMP, { seg: 10, cap0: 'flat', cap1: 'flat' }); B.ell([x, 0.02, z0 - len - 0.002], [0.026, 0.026, 0.004], PUPIL, { seg: 8, rings: 2 }); B.sph([x, 0.02, z0 + 0.03], 0.016, CORD, 6); }
    rod(B, [0.02, 0.04, 1.32], [0.02, 0.04, 0.72], 0.005, CORD, 4); B.sph([0.02, 0.04, 0.72], 0.025, GILT, 8);
    B.surf((u, v) => [0.02 + 0.06 * Math.sin(v * 3 + u), 0.05 + v * 0.06, 0.7 - v * 0.42 + 0.0 * u + (u - 0.5) * 0.0], 2, 6, () => CLOTH);
    B.surf((u, v) => [0.02 + (u - 0.5) * 0.14 + 0.06 * Math.sin(v * 3), 0.05 + v * 0.06 + 0.02 * Math.sin(u * 6), 0.7 - v * (0.38 + 0.08 * Math.sin(u * 9))], 4, 6, () => CLOTH);
    return { body: B.done() }; }
  /* 8 oni mask: a purple horned demon face with gold swirls, fangs and golden eyes, hung by red cords from a small rack */
  function oni(q) { const B = GLM.builder(q), zc = 0.86;
    for (const s of [-1, 1]) { B.box([s * 0.4, -0.12, 0.62], [0.04, 0.04, 0.62], 0.012, TIMB); B.box([s * 0.4, -0.12, 0.04], [0.1, 0.12, 0.04], 0.012, TIMB); B.ell([s * 0.4, -0.12, 1.26], [0.05, 0.05, 0.03], GILT, { seg: 8, rings: 4 }); }
    B.box([0, -0.12, 1.22], [0.5, 0.045, 0.04], 0.012, TIMB);
    for (const s of [-1, 1]) rod(B, [s * 0.14, -0.1, 1.2], [s * 0.12, 0.0, zc + 0.24], 0.011, CORD, 5);
    B.ell([0, 0.0, zc], [0.27, 0.12, 0.32], ONI, { seg: 22, rings: 14 });
    B.ell([0, 0.06, zc + 0.02], [0.24, 0.1, 0.27], ONI, { seg: 20, rings: 10 });
    for (const s of [-1, 1]) { B.push([Math.cos(0.4 * s), 0, Math.sin(0.4 * s)], [0, 1, 0], [-Math.sin(0.4 * s), 0, Math.cos(0.4 * s)], [s * 0.1, 0.13, zc + 0.12]); B.ell([0, 0, 0], [0.11, 0.06, 0.045], ONI, { seg: 12, rings: 6 }); B.pop();
      B.sph([s * 0.1, 0.15, zc + 0.05], 0.05, EYE, 12); B.sph([s * 0.1, 0.19, zc + 0.055], 0.022, PUPIL, 8);
      B.push([Math.cos(0.5 * s), 0, -Math.sin(0.5 * s)], [0, 1, 0], [Math.sin(0.5 * s), 0, Math.cos(0.5 * s)], [s * 0.29, 0.0, zc + 0.04]); B.ell([0, 0, 0], [0.09, 0.03, 0.05], ONI, { seg: 10, rings: 5 }); B.pop();
      curve(B, [[s * 0.12, 0.02, zc + 0.24], [s * 0.17, 0.02, zc + 0.36], [s * 0.21, -0.0, zc + 0.46], [s * 0.2, -0.02, zc + 0.56]], 0.055, 0.006, GOLDM, 10);
      tassel(B, [s * 0.28, 0.04, zc - 0.04], 0.36, 0.032); B.torY([s * 0.28, 0.06, zc - 0.02], 0.03, 0.01, CORD, { seg: 8, rseg: 3 }); }
    B.ell([0, 0.2, zc - 0.03], [0.07, 0.055, 0.05], ONI, { seg: 12, rings: 6 }); for (const s of [-1, 1]) B.sph([s * 0.03, 0.245, zc - 0.05], 0.016, PUPIL, 6);
    B.ell([0, 0.15, zc - 0.17], [0.15, 0.06, 0.07], MOUTH, { seg: 14, rings: 6 });
    for (let i = 0; i < 6; i++) { const x = -0.1 + i * 0.04; B.box([x, 0.2, zc - 0.12], [0.016, 0.01, 0.022], 0.005, IVORY); B.box([x + 0.02, 0.2, zc - 0.22], [0.016, 0.01, 0.02], 0.005, IVORY); }
    for (const s of [-1, 1]) { B.spike([s * 0.11, 0.2, zc - 0.24], [s * 0.12, 0.22, zc - 0.07], 0.03, IVORY, { seg: 6 }); B.spike([s * 0.06, 0.21, zc - 0.1], [s * 0.065, 0.22, zc - 0.19], 0.018, IVORY, { seg: 6 }); }
    B.ell([0, 0.1, zc - 0.27], [0.16, 0.08, 0.06], ONI, { seg: 14, rings: 6 });
    return { body: B.done() }; }
  /* 9 shishi head: a red dance-lion head with golden curls, big eyes, teeth; its lower jaw a part of its own (hinged); a green drape behind */
  const SHISHI_HINGE = [0, 0.12, 0.27];
  function shishi(q) { const B = GLM.builder(q);
    B.surf((u, v) => { const a = -0.3 + u * 1.5; return [0.25 + v * 0.5 + 0.05 * Math.sin(u * 7 + v * 4), -0.12 - v * 0.25 + 0.05 * Math.sin(u * 5), 0.55 - v * 0.55 + 0.25 * Math.sin(a) * (1 - v) * 0.4 + 0.04 * Math.sin(v * 9 + u * 3)]; }, 8, 8, () => DRAPE);
    B.surf((u, v) => [-0.28 + u * 0.56 + 0.04 * Math.sin(v * 6), -0.2 - v * 0.08, 0.62 - v * 0.6 + 0.03 * Math.sin(u * 9)], 6, 6, () => DRAPE);
    B.ell([0, 0.02, 0.46], [0.34, 0.32, 0.27], LACF, { seg: 22, rings: 14 });
    B.ell([0, 0.26, 0.4], [0.25, 0.16, 0.12], LACF, { seg: 18, rings: 10 }); B.ell([0, 0.4, 0.45], [0.1, 0.06, 0.06], LACF, { seg: 12, rings: 6 }); for (const s of [-1, 1]) B.sph([s * 0.045, 0.445, 0.44], 0.02, PUPIL, 6);
    for (const s of [-1, 1]) { B.ell([s * 0.13, 0.28, 0.56], [0.08, 0.06, 0.07], LACF, { seg: 12, rings: 8 }); B.sph([s * 0.13, 0.32, 0.565], 0.058, EYE, 14); B.sph([s * 0.13, 0.37, 0.565], 0.026, PUPIL, 8);
      B.ell([s * 0.13, 0.31, 0.64], [0.09, 0.04, 0.025], GOLDM, { seg: 10, rings: 4 }); }
    for (let i = 0; i < 8; i++) { const x = -0.16 + i * 0.045; B.box([x, 0.38, 0.29], [0.017, 0.012, 0.03], 0.006, IVORY); }
    for (const s of [-1, 1]) B.spike([s * 0.19, 0.34, 0.34], [s * 0.2, 0.36, 0.2], 0.026, IVORY, { seg: 6 });
    B.box([0, 0.33, 0.33], [0.24, 0.07, 0.012], 0.008, GILT);
    // the mane: golden curls over the brow and down the sides
    for (let i = 0; i < 15; i++) { const a = -0.25 + i / 14 * (PI + 0.5), r = 0.3, x = Math.cos(a) * r, z = 0.5 + Math.sin(a) * 0.25 + 0.06; B.sph([x, 0.1 + 0.04 * Math.sin(i * 2.1), z], 0.07 + 0.02 * ((i * 7) % 3) / 2, GOLDM, 10);
      B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [x * 1.05, 0.17 + 0.04 * Math.sin(i * 2.1), z]); B.tor([0, 0, 0], 0.04, 0.014, GOLDM, { seg: 10, rseg: 4 }); B.pop(); }
    for (let i = 0; i < 6; i++) B.sph([-0.2 + i * 0.08, 0.0, 0.76 + 0.03 * Math.sin(i * 1.7)], 0.07, GOLDM, 10);
    for (const s of [-1, 1]) { B.push([Math.cos(0.6 * s), 0, Math.sin(0.6 * s)], [0, 1, 0], [-Math.sin(0.6 * s), 0, Math.cos(0.6 * s)], [s * 0.3, 0.02, 0.7]); B.ell([0, 0, 0], [0.1, 0.04, 0.06], LACF, { seg: 10, rings: 6 }); B.pop(); }
    const J = GLM.builder(q);
    J.ell([0, 0.27, 0.19], [0.23, 0.15, 0.065], LACF, { seg: 18, rings: 8 }); J.ell([0, 0.27, 0.23], [0.17, 0.11, 0.03], MOUTH, { seg: 14, rings: 5 });
    for (let i = 0; i < 7; i++) J.box([-0.135 + i * 0.045, 0.37, 0.25], [0.015, 0.01, 0.022], 0.005, IVORY); for (const s of [-1, 1]) J.spike([s * 0.15, 0.34, 0.22], [s * 0.155, 0.35, 0.33], 0.022, IVORY, { seg: 6 });
    J.box([0, 0.4, 0.17], [0.2, 0.012, 0.025], 0.008, GILT);
    return { body: B.done(), jaw: J.done() }; }
  /* 10 tengu: a red long-nosed mask with black brows and moustache on a post over a black lacquered stand with gold corners */
  function tengu(q) { const B = GLM.builder(q), zc = 0.86;
    B.box([0, 0, 0.1], [0.3, 0.22, 0.07], 0.02, BLACK); B.box([0, 0, 0.19], [0.27, 0.19, 0.02], 0.008, BLACK);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { B.box([a * 0.26, b * 0.18, 0.03], [0.05, 0.05, 0.03], 0.01, BLACK); B.box([a * 0.28, b * 0.2, 0.12], [0.022, 0.022, 0.05], 0.006, GILT); }
    for (let i = 0; i < 4; i++) B.ell([-0.15 + i * 0.1, 0.222, 0.1], [0.04, 0.004, 0.015], GILT, { seg: 8, rings: 3 });
    B.box([0, -0.02, 0.42], [0.04, 0.035, 0.22], 0.01, TIMB); B.box([0, -0.02, 0.63], [0.07, 0.03, 0.02], 0.006, TIMB);
    B.ell([0, 0.04, zc], [0.2, 0.1, 0.25], LACF, { seg: 20, rings: 12 }); B.ell([0, 0.08, zc + 0.02], [0.17, 0.08, 0.2], LACF, { seg: 16, rings: 8 });
    for (const s of [-1, 1]) { B.sph([s * 0.08, 0.15, zc + 0.06], 0.036, EYE, 10); B.sph([s * 0.08, 0.18, zc + 0.062], 0.017, PUPIL, 6);
      B.push([Math.cos(0.45 * s), 0, Math.sin(0.45 * s)], [0, 1, 0], [-Math.sin(0.45 * s), 0, Math.cos(0.45 * s)], [s * 0.09, 0.14, zc + 0.14]); B.ell([0, 0, 0], [0.12, 0.04, 0.035], HAIR, { seg: 12, rings: 5 }); B.pop();
      curve(B, [[s * 0.03, 0.17, zc - 0.07], [s * 0.12, 0.17, zc - 0.1], [s * 0.2, 0.14, zc - 0.07], [s * 0.24, 0.1, zc - 0.13]], 0.032, 0.008, HAIR, 8);
      tassel(B, [s * 0.2, 0.06, zc - 0.02], 0.34, 0.03); }
    B.tube([-0.01, 0.16, zc + 0.0], [-0.6, 0.3, zc + 0.08], 0.075, 0.042, LACF, { seg: 14, cap0: 'flat', cap1: 'round' });
    B.ell([0, 0.12, zc - 0.17], [0.1, 0.05, 0.05], LACF, { seg: 12, rings: 6 });
    return { body: B.done() }; }
  /* 11 treehouse: a round thatched hut on a platform in a gnarled tree, its windows lit, a ladder, a lantern, a red cloth */
  function treehouse(q) { const B = GLM.builder(q), PZ = 1.22;
    curve(B, [[0, 0, 0], [0.05, 0, 0.4], [-0.04, 0.02, 0.8], [0.02, 0, PZ]], 0.24, 0.17, BARK, 12);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, l = 0.45 + (i % 2) * 0.15; curve(B, [[Math.cos(a) * 0.12, Math.sin(a) * 0.1, 0.18], [Math.cos(a) * l * 0.6, Math.sin(a) * l * 0.5, 0.06], [Math.cos(a) * l, Math.sin(a) * l * 0.8, 0.0]], 0.1, 0.025, BARK, 8); }
    for (const [a, l] of [[0.5, 0.55], [2.4, 0.5], [4.2, 0.45], [5.4, 0.5]]) curve(B, [[0, 0, 0.82], [Math.cos(a) * l * 0.6, Math.sin(a) * l * 0.5, 1.02], [Math.cos(a) * l, Math.sin(a) * l * 0.85, PZ - 0.02]], 0.085, 0.04, BARK, 8);
    for (const [a, l] of [[0.9, 0.95], [2.6, 0.85]]) curve(B, [[0, -0.2, PZ + 0.2], [Math.cos(a) * l * 0.6, -0.3, PZ + 0.5], [Math.cos(a) * l, -0.32, PZ + 0.62]], 0.05, 0.012, BARK, 6);
    B.ell([0, 0, PZ], [0.66, 0.56, 0.05], BOARD, { seg: 24, rings: 6 }); B.tor([0, 0, PZ], 0.64, 0.03, TIMB, { seg: 26, rseg: 4 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; if (Math.sin(a) > 0.45 && Math.cos(a) > -0.3 && Math.cos(a) < 0.3) continue; rod(B, [Math.cos(a) * 0.62, Math.sin(a) * 0.53, PZ], [Math.cos(a) * 0.62, Math.sin(a) * 0.53, PZ + 0.2], 0.014, TIMB, 4); }
    B.tor([0, 0, PZ + 0.2], 0.62, 0.012, STRAW, { seg: 26, rseg: 4 });
    upL(B, [0, 0, PZ], [[0, 0.44], [0.7, 0.43]], BOARD, 22);
    for (const [a, z] of [[PI / 2 - 0.45, PZ + 0.36], [PI / 2 + 0.55, PZ + 0.36]]) { const c = [Math.cos(a) * 0.43, Math.sin(a) * 0.43, z], n = [Math.cos(a), Math.sin(a), 0]; B.push([-Math.sin(a), Math.cos(a), 0], [0, 0, 1], n, c); B.box([0, 0, 0.01], [0.09, 0.1, 0.012], 0.004, WIN); for (const s of [-1, 1]) B.box([s * 0.1, 0, 0.02], [0.014, 0.12, 0.014], 0.004, TIMB); B.box([0, -0.12, 0.02], [0.12, 0.014, 0.016], 0.004, TIMB); B.pop(); }
    { const a = PI / 2 + 0.05, c = [Math.cos(a) * 0.44, Math.sin(a) * 0.44, PZ + 0.2]; B.push([-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [Math.cos(a), Math.sin(a), 0], c); B.box([0, 0, 0.005], [0.1, 0.18, 0.01], 0.004, MOUTH); B.pop(); }
    upL(B, [0, 0, PZ + 0.66], [[0, 0.6], [0.06, 0.58], [0.26, 0.42], [0.46, 0.2], [0.6, 0.05], [0.62, 0.0]], THATCH, 24);
    upL(B, [0, 0, PZ + 1.24], [[0, 0.06], [0.12, 0.09], [0.22, 0.03]], THATCH, 10); B.torZ([0, 0, PZ + 1.28], 0.06, 0.016, CORD, { seg: 10, rseg: 4 });
    for (let i = 0; i < 5; i++) { const a = -0.2 + i * 0.3; rod(B, [Math.cos(a) * 0.1, Math.sin(a) * 0.1, PZ + 1.32], [Math.cos(a) * 0.16, Math.sin(a) * 0.16, PZ + 1.42], 0.012, THATCH, 4); }
    for (const s of [-1, 1]) bar(B, [0.42 + s * 0.12, 0.62, 0.0], [0.3 + s * 0.12, 0.5, PZ + 0.05], 0.022, TIMB);
    for (let i = 1; i <= 5; i++) { const u = i / 6; rod(B, [lerp(0.42, 0.3, u) - 0.12, lerp(0.62, 0.5, u), lerp(0, PZ, u)], [lerp(0.42, 0.3, u) + 0.12, lerp(0.62, 0.5, u), lerp(0, PZ, u)], 0.014, TIMB, 4); }
    rod(B, [-0.36, 0.3, PZ + 0.62], [-0.38, 0.34, PZ + 0.48], 0.006, CORD, 4); upL(B, [-0.38, 0.34, PZ + 0.3], [[0, 0.03], [0.03, 0.07], [0.1, 0.08], [0.16, 0.06], [0.18, 0.03]], LANR, 12);
    B.surf((u, v) => [-0.2 + u * 0.32, 0.56 + 0.01 * Math.sin(u * 8), PZ + 0.18 - v * (0.32 + 0.06 * Math.sin(u * 7)) + 0.03 * Math.sin(v * 4 + u * 3)], 4, 4, () => CLOTH);
    return { body: B.done() }; }
  /* 12 stilted fishing hut: a weathered plank hut with a shingled gable roof on braced stilts, a net, a basket trap, floats, a pole */
  function fishhut(q) { const B = GLM.builder(q), PZ = 0.98, W = 0.55, D = 0.4, H = 0.62, RH = 0.34;
    for (const x of [-0.5, 0, 0.5]) for (const y of [-0.34, 0.34]) { rod(B, [x + (y > 0 ? 0.02 : 0), y, 0], [x, y * 0.95, PZ], 0.045, TIMB, 7); B.torZ([x, y * 0.98, 0.5], 0.05, 0.012, STRAW, { seg: 10, rseg: 3 }); }
    for (const y of [-0.34, 0.34]) { bar(B, [-0.5, y, 0.12], [0.0, y, PZ - 0.1], 0.02, TIMB); bar(B, [0.0, y, 0.12], [-0.5, y, PZ - 0.1], 0.02, TIMB); bar(B, [0.0, y, 0.12], [0.5, y, PZ - 0.1], 0.02, TIMB); bar(B, [0.5, y, 0.12], [0.0, y, PZ - 0.1], 0.02, TIMB); }
    B.box([0, 0, PZ], [0.68, 0.48, 0.035], 0.01, BOARD); for (const s of [-1, 1]) bar(B, [-0.68, s * 0.48, PZ + 0.02], [0.68, s * 0.48, PZ + 0.02], 0.022, TIMB);
    B.box([0, -0.04, PZ + H / 2 + 0.03], [W, D, H / 2], 0.015, BOARD);
    for (const a of [-1, 1]) for (const b of [-1, 1]) B.box([a * W, -0.04 + b * D, PZ + H / 2 + 0.03], [0.035, 0.035, H / 2 + 0.02], 0.01, TIMB);
    B.box([0.24, D - 0.03, PZ + 0.36], [0.13, 0.012, 0.14], 0.004, WIN); B.box([0.24, D - 0.02, PZ + 0.36], [0.15, 0.014, 0.16], 0.004, TIMB); B.box([0.24, D - 0.005, PZ + 0.36], [0.13, 0.012, 0.14], 0.004, WIN);
    B.box([-0.24, D - 0.02, PZ + 0.29], [0.11, 0.012, 0.25], 0.004, MOUTH); B.box([-0.24, D - 0.012, PZ + 0.5], [0.13, 0.02, 0.06], 0.004, THATCH);
    B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0, -0.04, 0]); B.prism([[-D, PZ + H], [D, PZ + H], [0, PZ + H + RH]], -W, W, BOARD); B.pop();
    const a = D, b = RH, Lr = Math.hypot(a, b) * (a + 0.14) / a, us = vnrm([0, a, -b]), un = vnrm([0, -a, -b]), ridge = [0, -0.04, PZ + H + RH];
    slab(B, vadd(vadd(ridge, vmul(us, Lr / 2)), vmul(vnrm([0, b, a]), 0.035)), [1, 0, 0], us, [W + 0.14, Lr / 2, 0.03], 0.015, TILE);
    slab(B, vadd(vadd(ridge, vmul(un, Lr / 2)), vmul(vnrm([0, -b, a]), 0.035)), [-1, 0, 0], un, [W + 0.14, Lr / 2, 0.03], 0.015, TILE);
    B.tube([-W - 0.16, -0.04, PZ + H + RH + 0.05], [W + 0.16, -0.04, PZ + H + RH + 0.05], 0.04, 0.04, TIMB, { seg: 7 });
    // the net hung off the left side, floats along its foot; a basket trap on a pole on the right; a fishing pole
    rod(B, [-0.75, 0.42, PZ + 0.05], [-0.75, 0.42, PZ + 0.62], 0.02, TIMB, 5); rod(B, [-0.75, 0.42, PZ + 0.6], [-0.5, 0.42, PZ + 0.62], 0.016, TIMB, 5);
    B.surf((u, v) => [-0.74 + u * 0.24 - v * 0.06, 0.44 + 0.03 * Math.sin(u * 7 + v * 3), PZ + 0.6 - v * 0.9 + 0.08 * Math.sin(u * PI)], 6, 6, () => NET);
    for (let i = 0; i < 3; i++) B.sph([-0.78 + i * 0.1, 0.46, PZ - 0.3 + 0.03 * i], 0.035, FLOAT, 8);
    rod(B, [0.6, -0.1, PZ + H], [0.98, 0.25, PZ + H + 0.12], 0.018, TIMB, 5); rod(B, [0.9, 0.22, PZ + H + 0.1], [0.9, 0.22, PZ + 0.42], 0.006, STRAW, 4);
    upL(B, [0.9, 0.22, PZ + 0.1], [[0, 0.04], [0.06, 0.13], [0.22, 0.15], [0.3, 0.1], [0.33, 0.04]], WEAVE, 12);
    rod(B, [-0.35, 0.4, PZ + 0.05], [-0.98, 0.7, PZ - 0.25], 0.01, BAMB, 5);
    return { body: B.done() }; }
  /* 13 tea stall: an abandoned stall on a mossy rock: kawara roof, torn red noren, a lit paper lantern, cups and a kettle, a bench, a blind */
  function teastall(q) { const B = GLM.builder(q), Z = 0.2, W = 0.62, D = 0.34;
    for (const [x, y, rx, ry, rz] of [[0, 0, 0.82, 0.5, 0.2], [-0.5, 0.15, 0.4, 0.35, 0.16], [0.55, -0.05, 0.45, 0.4, 0.18], [0.1, 0.3, 0.6, 0.22, 0.14]]) B.ell([x, y, 0.06], [rx, ry, rz], ROCK, { seg: 14, rings: 6, th1: PI / 2 + 0.3 });
    B.ell([-0.3, 0.32, 0.14], [0.22, 0.1, 0.04], MOSS, { seg: 10, rings: 4 }); B.ell([0.45, 0.28, 0.16], [0.18, 0.08, 0.035], MOSS, { seg: 10, rings: 4 });
    B.box([0, 0, Z], [W + 0.06, D + 0.06, 0.025], 0.008, BOARD);
    for (const a of [-1, 1]) for (const b of [-1, 1]) B.box([a * W, b * D, Z + 0.55], [0.035, 0.035, 0.55], 0.01, TIMB);
    B.box([0, -D + 0.05, Z + 0.45], [W - 0.03, 0.025, 0.45], 0.01, BOARD);
    B.box([0, 0.06, Z + 0.42], [W - 0.04, 0.17, 0.03], 0.01, TIMB); B.box([0, 0.06, Z + 0.2], [W - 0.06, 0.15, 0.2], 0.01, BOARD);
    B.box([0, -D + 0.1, Z + 0.72], [W - 0.06, 0.06, 0.015], 0.005, TIMB); for (let i = 0; i < 3; i++) upL(B, [-0.36 + i * 0.12, -D + 0.1, Z + 0.735], [[0, 0.025], [0.04, 0.03], [0.05, 0.03]], CUP, 10);
    for (let i = 0; i < 3; i++) upL(B, [-0.2 + i * 0.1, 0.12, Z + 0.45], [[0, 0.025], [0.045, 0.032], [0.05, 0.032]], CUP, 10);
    B.ell([0.28, 0.06, Z + 0.53], [0.08, 0.08, 0.065], IRON, { seg: 12, rings: 8 }); rod(B, [0.34, 0.08, Z + 0.54], [0.42, 0.1, Z + 0.6], 0.012, IRON, 5); B.torY([0.28, 0.06, Z + 0.62], 0.05, 0.008, IRON, { seg: 10, rseg: 3 });
    // the roof: kawara slopes from a ridge, a ridge beam
    const RZ = Z + 1.12, us = vnrm([0, 0.5, -0.36]), un = vnrm([0, -0.5, -0.36]), L = 0.58;
    slab(B, vadd([0, 0, RZ + 0.24], vmul(us, L / 2)), [1, 0, 0], us, [W + 0.22, L / 2, 0.04], 0.02, TILE); slab(B, vadd([0, 0, RZ + 0.24], vmul(un, L / 2)), [-1, 0, 0], un, [W + 0.22, L / 2, 0.04], 0.02, TILE);
    B.tube([-W - 0.26, 0, RZ + 0.28], [W + 0.26, 0, RZ + 0.28], 0.055, 0.055, TILE, { seg: 8 }); for (const s of [-1, 1]) B.ell([s * (W + 0.27), 0, RZ + 0.3], [0.04, 0.07, 0.07], TILE, { seg: 8, rings: 5 });
    B.box([0, D, Z + 1.06], [W + 0.08, 0.03, 0.035], 0.01, TIMB);
    for (let i = 0; i < 3; i++) { const x = -0.38 + i * 0.38; B.surf((u, v) => [x - 0.16 + u * 0.32, D + 0.04 + 0.01 * Math.sin(u * 5), Z + 1.04 - v * (0.3 + (i === 1 ? -0.06 : 0.02) * Math.sin(u * 11)) + 0.0], 4, 3, () => CLOTH); }
    rod(B, [-W - 0.06, D + 0.02, Z + 1.04], [-W - 0.08, D + 0.04, Z + 0.92], 0.006, CORD, 4); upL(B, [-W - 0.08, D + 0.04, Z + 0.64], [[0, 0.04], [0.04, 0.09], [0.14, 0.1], [0.24, 0.08], [0.28, 0.04]], LANR, 12); upL(B, [-W - 0.08, D + 0.04, Z + 0.92], [[0, 0.04], [0.03, 0.02]], BLACK, 8);
    rod(B, [W + 0.05, D + 0.04, Z + 1.0], [W + 0.07, D + 0.08, Z + 0.62], 0.005, CORD, 4); for (let i = 0; i < 4; i++) B.sph([W + 0.06 + (i % 2) * 0.03, D + 0.07, Z + 0.92 - i * 0.08], 0.032, FLOAT, 8);
    B.box([W + 0.03, -0.05, Z + 0.62], [0.012, D - 0.08, 0.4], 0.004, WEAVE);
    B.box([0, D + 0.42, Z + 0.24], [0.42, 0.11, 0.025], 0.01, TIMB); for (const s of [-1, 1]) for (const t of [-1, 1]) B.box([s * 0.36, D + 0.42 + t * 0.07, Z + 0.11], [0.025, 0.025, 0.11], 0.006, TIMB);
    B.surf((u, v) => [-0.1 + u * 0.3, D + 0.33 + v * 0.22, Z + 0.27 + 0.004 * Math.sin(u * 9) - (v > 0.85 ? (v - 0.85) * 1.2 : 0)], 4, 4, () => CLOTH);
    return { body: B.done() }; }
  /* 14 watchtower: four splayed, lashed legs with cross braces, a railed platform, a small tiled roof, a bell, lanterns, a purple flag */
  function watchtower(q) { const B = GLM.builder(q), PZ = 2.0, F = [[-0.42, -0.32], [0.42, -0.32], [-0.42, 0.32], [0.42, 0.32]], T = F.map(([x, y]) => [x * 0.68, y * 0.68]);
    for (let i = 0; i < 4; i++) { bar(B, [F[i][0], F[i][1], 0], [T[i][0], T[i][1], PZ + 0.62], 0.04, TIMB); B.box([F[i][0], F[i][1], 0.05], [0.07, 0.07, 0.05], 0.012, ROCK); }
    const at = (i, z) => { const u = z / (PZ + 0.62); return [lerp(F[i][0], T[i][0], u), lerp(F[i][1], T[i][1], u), z]; };
    for (const [i, j] of [[2, 3], [0, 1], [0, 2], [1, 3]]) for (const [z0, z1] of [[0.12, 0.95], [0.95, 1.85]]) { bar(B, at(i, z0), at(j, z1), 0.022, TIMB); bar(B, at(j, z0), at(i, z1), 0.022, TIMB); B.torZ(vmul(vadd(at(i, (z0 + z1) / 2), at(j, (z0 + z1) / 2)), 0.5), 0.04, 0.014, STRAW, { seg: 8, rseg: 3 }); }
    for (const z of [0.95, 1.85]) for (const [i, j] of [[2, 3], [0, 1], [0, 2], [1, 3]]) bar(B, at(i, z), at(j, z), 0.024, TIMB);
    for (let i = 0; i < 4; i++) for (const z of [0.95, 1.85]) B.torZ(at(i, z), 0.05, 0.016, STRAW, { seg: 8, rseg: 3 });
    B.box([0, 0, PZ], [0.42, 0.34, 0.035], 0.01, BOARD);
    for (const [i, j] of [[2, 3], [0, 2], [1, 3]]) { bar(B, vadd(at(i, PZ + 0.28), [0, 0, 0]), at(j, PZ + 0.28), 0.018, TIMB); bar(B, at(i, PZ + 0.14), at(j, PZ + 0.14), 0.014, TIMB); }
    for (let i = 0; i < 4; i++) bar(B, at(i, PZ + 0.62), [T[i][0] * 1.0, T[i][1] * 1.0, PZ + 0.95], 0.02, TIMB);
    const RZ = PZ + 0.95, AP = [0, 0, RZ + 0.62], C4 = [[-0.5, -0.42], [0.5, -0.42], [0.5, 0.42], [-0.5, 0.42]];
    for (let i = 0; i < 4; i++) { const p = C4[i], n = C4[(i + 1) % 4]; B.facet([[p[0], p[1], RZ], [n[0], n[1], RZ], AP], TILE); B.facet([[p[0], p[1], RZ - 0.05], AP, [n[0], n[1], RZ - 0.05]], TILE); rod(B, [p[0], p[1], RZ], AP, 0.022, TIMB, 5);
      B.tube([p[0], p[1], RZ], [p[0] * 1.12, p[1] * 1.12, RZ + 0.08], 0.022, 0.012, TIMB, { seg: 5 }); }
    rod(B, AP, vadd(AP, [0, 0, 0.12]), 0.016, IRON, 5); B.sph(vadd(AP, [0, 0, 0.15]), 0.04, GOLD, 8);
    rod(B, [0, 0, RZ - 0.02], [0, 0, RZ - 0.12], 0.008, IRON, 4); upL(B, [0, 0, RZ - 0.34], [[0, 0.1], [0.04, 0.095], [0.16, 0.075], [0.22, 0.04], [0.23, 0.0]], BELL, 14);
    for (const s of [-1, 1]) { rod(B, [s * 0.36, 0.3, RZ - 0.02], [s * 0.36, 0.3, RZ - 0.1], 0.005, CORD, 4); upL(B, [s * 0.36, 0.3, RZ - 0.3], [[0, 0.03], [0.03, 0.06], [0.14, 0.065], [0.2, 0.03]], LANR, 10); }
    rod(B, [0.3, 0.24, PZ], [0.34, 0.26, PZ + 1.9], 0.016, BAMB, 6); B.sph([0.34, 0.26, PZ + 1.93], 0.025, GOLD, 6);
    B.surf((u, v) => [0.35 + u * 0.75, 0.26 + 0.07 * Math.sin(u * 5 + v * 2), PZ + 1.86 - v * (0.3 - u * 0.12) + 0.08 * Math.sin(u * 6.5) - u * 0.05], 8, 3, () => FLAG);
    return { body: B.done() }; }
  /* 15 sake barrel: a cream straw-wrapped komodaru with a red flower, plum bands studded in brass, straw rope crossed over a knotted top */
  function sake(q) { const B = GLM.builder(q), H = 0.68, R = 0.34;
    upL(B, [0, 0, 0], [[0, R - 0.02], [0.04, R], [0.34, R + 0.02], [0.62, R], [H, R - 0.02]], SAKE, 28);
    B.ell([0, 0, H], [R - 0.02, R - 0.02, 0.05], THATCH, { seg: 24, rings: 6, th1: PI / 2 });
    for (const z of [0.05, H - 0.07]) { B.torZ([0, 0, z], R + 0.004, 0.032, PLUM, { seg: 28, rseg: 5 }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; B.sph([Math.cos(a) * (R + 0.03), Math.sin(a) * (R + 0.03), z], 0.012, BRASS, 5); } }
    for (const z of [0.2, 0.5]) { B.torZ([0, 0, z], R + 0.03, 0.03, STRAW, { seg: 28, rseg: 6 }); B.torZ([0, 0, z + 0.045], R + 0.028, 0.024, STRAW, { seg: 28, rseg: 6 }); }
    for (const a of [0.4, 2.0, 3.6, 5.1]) curve(B, [[Math.cos(a) * (R + 0.03), Math.sin(a) * (R + 0.03), 0.52], [Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), H + 0.02], [Math.cos(a) * 0.15, Math.sin(a) * 0.15, H + 0.08], [0, 0, H + 0.1]], 0.026, 0.022, STRAW, 7);
    B.torX([0, 0, H + 0.12], 0.06, 0.03, STRAW, { seg: 12, rseg: 5 }); B.torY([0.02, 0, H + 0.12], 0.06, 0.03, STRAW, { seg: 12, rseg: 5 }); B.sph([0, 0, H + 0.12], 0.05, STRAW, 8);
    for (const s of [-1, 1]) tassel(B, [s * (R + 0.04), 0.04, 0.5], 0.32, 0.03);
    return { body: B.done() }; }
  /* 16 fish trap: a split-bamboo cone basket lying on its side, plum and brass bands, two orange glass floats in rope nets */
  function fishtrap(q) { const B = GLM.builder(q), ax = vnrm([-0.92, 0.38, 0]), o = [0.44, -0.18, 0.36];
    axL(B, o, ax, [[-0.62, 0.05], [-0.56, 0.09], [-0.36, 0.18], [-0.05, 0.3], [0.2, 0.36], [0.4, 0.37]], WEAVE, 22);
    axL(B, vadd(o, vmul(ax, 0.38)), ax, [[0.0, 0.33], [0.2, 0.12], [0.26, 0.08]], WEAVE, 18);
    for (const [x, r] of [[0.39, 0.375], [0.05, 0.31], [-0.5, 0.11]]) { B.along(vadd(o, vmul(ax, x)), ax); B.torX([0, 0, 0], r, 0.022, PLUM, { seg: 24, rseg: 4 }); B.pop(); }
    { B.along(vadd(o, vmul(ax, 0.39)), ax); studRing(B, [0, 0, 0], [0, 1, 0], [0, 0, 1], 0.39, 12, 0.014, BRASS); B.pop(); }
    B.tube(vadd(o, vmul(ax, -0.64)), vadd(o, vmul(ax, -0.72)), 0.04, 0.03, STRAW, { seg: 8 });
    for (const [p, r] of [[[-0.48, 0.12, 0.12], 0.12], [[0.18, 0.36, 0.12], 0.12]]) { B.sph(p, r, FLOAT, 14); for (let i = 0; i < 3; i++) { B.push([Math.cos(i * 1.05), Math.sin(i * 1.05), 0], [0, 0, 1], [Math.sin(i * 1.05), -Math.cos(i * 1.05), 0], p); B.tor([0, 0, 0], r + 0.004, 0.007, STRAW, { seg: 16, rseg: 3 }); B.pop(); } B.torZ(p, r + 0.004, 0.007, STRAW, { seg: 16, rseg: 3 }); }
    curve(B, [[-0.46, 0.15, 0.24], [-0.3, 0.1, 0.3], [-0.1, 0.06, 0.36]], 0.012, 0.012, STRAW, 4);
    B.surf((u, v) => [0.2 + u * 0.06 + v * 0.05, 0.36 + v * 0.12, 0.2 - v * 0.17 + 0.02 * Math.sin(u * 7)], 2, 4, () => CLOTH);
    return { body: B.done() }; }
  /* 17 lantern tree: a twisted bare tree hung with red and cream paper lanterns (lit), red cords tied round its trunk */
  const LT_LANTERNS = [[-0.72, 0.1, 1.44, 0], [-0.32, 0.15, 1.86, 1], [0.22, 0.12, 1.62, 0], [0.62, 0.05, 1.92, 1], [0.86, 0.1, 1.46, 0], [-0.08, 0.2, 1.2, 1]];
  function lanterntree(q) { const B = GLM.builder(q);
    curve(B, [[0, 0, 0], [0.12, 0, 0.35], [-0.05, 0.02, 0.75], [0.08, 0, 1.15], [0.0, 0, 1.45]], 0.17, 0.09, BARK, 10);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5, l = 0.38 + (i % 2) * 0.16; curve(B, [[Math.cos(a) * 0.1, Math.sin(a) * 0.08, 0.15], [Math.cos(a) * l * 0.6, Math.sin(a) * l * 0.5, 0.04], [Math.cos(a) * l, Math.sin(a) * l * 0.8, 0.0]], 0.08, 0.02, BARK, 7); }
    const brs = [[[0.05, 0, 1.1], [-0.4, 0.05, 1.45], [-0.78, 0.1, 1.62]], [[0.0, 0, 1.4], [-0.2, 0.1, 1.85], [-0.36, 0.15, 2.05]], [[0.06, 0, 1.2], [0.4, 0.05, 1.5], [0.92, 0.08, 1.66]], [[0.02, 0, 1.42], [0.35, 0.02, 1.85], [0.66, 0.05, 2.1]], [[0.0, 0, 1.45], [0.1, 0.05, 1.8], [0.18, 0.1, 2.12]]];
    for (const p of brs) curve(B, p, 0.075, 0.018, BARK, 7);
    for (const [a, b] of [[[-0.4, 0.05, 1.45], [-0.55, 0.0, 1.88]], [[0.4, 0.05, 1.5], [0.55, -0.02, 1.25]], [[0.35, 0.02, 1.85], [0.3, 0.0, 2.2]], [[-0.2, 0.1, 1.85], [0.0, 0.05, 2.18]]]) curve(B, [a, vmul(vadd(a, b), 0.5), b], 0.03, 0.006, BARK, 5);
    B.torZ([0.06, 0, 0.62], 0.13, 0.02, CORD, { seg: 14, rseg: 4 }); B.torZ([0.04, 0, 0.68], 0.13, 0.016, CORD, { seg: 14, rseg: 4 }); tassel(B, [0.16, 0.1, 0.62], 0.26, 0.026);
    for (const [x, y, z, k] of LT_LANTERNS) { rod(B, [x, y, z + 0.18], [x, y, z + 0.06], 0.005, CORD, 4); B.torX([x, y - 0.0, z + 0.2], 0.03, 0.008, CORD, { seg: 8, rseg: 3 });
      upL(B, [x, y, z - 0.2], [[0, 0.06, BLACK], [0.025, 0.06, BLACK], [0.025, 0.06], [0.04, 0.1], [0.12, 0.12], [0.2, 0.1], [0.235, 0.06], [0.235, 0.06, BLACK], [0.26, 0.06, BLACK]], k ? LANC : LANR, 14);
      tassel(B, [x, y, z - 0.2], 0.16, 0.02); }
    return { body: B.done() }; }
  /* 18 guardian lion: a weathered, mossy stone komainu seated on its plinth, a paw on a cracked ball */
  function lion(q) { const B = GLM.builder(q), PZ = 0.4;
    B.box([0, 0, PZ / 2], [0.4, 0.3, PZ / 2], 0.03, GRAN); B.box([0, 0, PZ + 0.012], [0.42, 0.32, 0.02], 0.01, GRAN); B.ell([-0.25, 0.12, PZ + 0.03], [0.14, 0.1, 0.02], MOSS, { seg: 10, rings: 3 }); B.ell([0.3, -0.1, PZ + 0.02], [0.08, 0.12, 0.02], MOSS, { seg: 10, rings: 3 });
    B.ell([0.06, -0.08, PZ + 0.22], [0.26, 0.22, 0.22], GRAN, { seg: 18, rings: 10 }); B.ell([-0.02, 0.06, PZ + 0.38], [0.2, 0.17, 0.3], GRAN, { seg: 18, rings: 10 });
    for (const s of [-1, 1]) { B.tube([s * 0.12 - 0.02, 0.15, PZ + 0.35], [s * 0.13 - 0.02, 0.2, PZ + 0.04], 0.07, 0.06, GRAN, { seg: 10 }); B.ell([s * 0.13 - 0.02, 0.24, PZ + 0.04], [0.07, 0.08, 0.045], GRAN, { seg: 10, rings: 5 }); }
    B.sph([0.22, 0.24, PZ + 0.12], 0.12, BALL, 14); B.ell([0.17, 0.22, PZ + 0.24], [0.08, 0.09, 0.05], GRAN, { seg: 10, rings: 5 });
    B.ell([0.24, -0.16, PZ + 0.12], [0.1, 0.14, 0.08], GRAN, { seg: 10, rings: 5 });
    const hz = PZ + 0.74; B.ell([-0.02, 0.1, hz], [0.19, 0.17, 0.17], GRAN, { seg: 18, rings: 10 }); B.ell([-0.02, 0.24, hz - 0.04], [0.12, 0.09, 0.08], GRAN, { seg: 12, rings: 7 });
    B.ell([-0.02, 0.27, hz - 0.1], [0.08, 0.05, 0.035], MOUTH, { seg: 10, rings: 4 }); for (const s of [-1, 1]) { B.spike([s * 0.05 - 0.02, 0.29, hz - 0.13], [s * 0.05 - 0.02, 0.3, hz - 0.07], 0.014, GRAN, { seg: 5 }); B.sph([s * 0.07 - 0.02, 0.24, hz + 0.05], 0.03, GRAN, 8); B.sph([s * 0.07 - 0.02, 0.265, hz + 0.05], 0.014, ROCK, 6); }
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 0.19; B.sph([-0.02 + Math.cos(a) * r, 0.04 + Math.abs(Math.sin(a)) * 0.02, hz + Math.sin(a) * r * 0.9], 0.06 + (i % 3) * 0.01, GRAN, 8); }
    for (let i = 0; i < 6; i++) B.sph([-0.12 + (i % 3) * 0.1, -0.02, PZ + 0.5 - Math.floor(i / 3) * 0.12], 0.06, GRAN, 8);
    for (let i = 0; i < 4; i++) B.sph([0.2 + i * 0.03, -0.28, PZ + 0.18 + i * 0.07], 0.055 - i * 0.008, GRAN, 8);
    return { body: B.done() }; }
  /* 19 cargo cage: a timber cage with a plum lacquered base hung by straw ropes from an iron hook on a gallows post, rice bales inside */
  function cage(q) { const B = GLM.builder(q), C0 = [0.12, 0.02, 0.62], HW = 0.3, HD = 0.26, HH = 0.27;
    B.box([-0.55, -0.12, 1.0], [0.06, 0.06, 1.0], 0.015, TIMB); B.box([-0.55, -0.12, 0.05], [0.18, 0.16, 0.05], 0.015, TIMB); bar(B, [-0.55, -0.12, 0.6], [-0.2, -0.12, 0.05], 0.035, TIMB);
    B.box([-0.12, -0.12, 2.0], [0.52, 0.055, 0.055], 0.015, TIMB); bar(B, [-0.55, -0.12, 1.62], [-0.2, -0.12, 1.98], 0.035, TIMB);
    B.torY([0.12, -0.12, 1.9], 0.05, 0.014, IRON, { seg: 12, rseg: 4 }); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0.12, -0.12, 1.76]); B.tor([0, 0, 0], 0.07, 0.018, IRON, { seg: 14, rseg: 4, ph0: PI * 0.8, ph1: PI * 2.6 }); B.pop();
    const top = C0[2] + HH;
    for (const a of [-1, 1]) for (const b of [-1, 1]) rod(B, [0.12, -0.12, 1.7], [C0[0] + a * HW * 0.9, C0[1] + b * HD * 0.9, top + 0.04], 0.014, STRAW, 5);
    B.torZ([0.12, -0.12, 1.69], 0.03, 0.02, STRAW, { seg: 10, rseg: 4 });
    B.box([C0[0], C0[1], C0[2] - HH + 0.08], [HW + 0.02, HD + 0.02, 0.08], 0.015, PLUM); B.box([C0[0], C0[1], top], [HW + 0.02, HD + 0.02, 0.025], 0.01, PLUM);
    for (let i = 0; i < 4; i++) B.ell([C0[0] - 0.18 + i * 0.12, C0[1] + HD + 0.022, C0[2] - HH + 0.08], [0.04, 0.004, 0.025], GILT, { seg: 8, rings: 3 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { B.box([C0[0] + a * HW, C0[1] + b * HD, C0[2]], [0.028, 0.028, HH + 0.01], 0.008, BOARD); B.sph([C0[0] + a * (HW + 0.02), C0[1] + b * (HD + 0.02), C0[2] - HH + 0.1], 0.018, BRASS, 6); }
    for (let i = 1; i < 4; i++) { const u = i / 4; for (const b of [-1, 1]) B.box([C0[0] - HW + u * 2 * HW, C0[1] + b * HD, C0[2] + 0.05], [0.016, 0.016, HH - 0.03], 0.005, BOARD); for (const a of [-1, 1]) B.box([C0[0] + a * HW, C0[1] - HD + u * 2 * HD, C0[2] + 0.05], [0.016, 0.016, HH - 0.03], 0.005, BOARD); }
    for (const b of [-1, 1]) B.box([C0[0], C0[1] + b * HD, C0[2] + 0.04], [HW, 0.014, 0.014], 0.004, BOARD);
    for (const [x, y, z] of [[-0.1, -0.06, 0.08], [0.1, 0.05, 0.08], [0.0, 0.0, 0.22]]) { B.ell([C0[0] + x, C0[1] + y, C0[2] - HH + 0.16 + z], [0.13, 0.1, 0.09], BALE, { seg: 12, rings: 7 }); B.torX([C0[0] + x, C0[1] + y, C0[2] - HH + 0.16 + z], 0.095, 0.01, CORD, { seg: 12, rseg: 3 }); }
    B.surf((u, v) => [0.15 + v * 0.3, -0.1 + 0.03 * Math.sin(u * 6), 1.92 - u * 0.12 - v * 0.12 + 0.04 * Math.sin(v * 7 + u * 4)], 3, 5, () => CLOTH);
    return { body: B.done() }; }
  /* 20 parasols: three closed festival parasols (red, purple, cream) standing in a plum lacquered rack, studded, tied with a red bow */
  function parasols(q) { const B = GLM.builder(q);
    B.box([0, 0, 0.12], [0.4, 0.2, 0.1], 0.02, PLUM); for (const a of [-1, 1]) for (const b of [-1, 1]) { B.box([a * 0.38, b * 0.18, 0.28], [0.032, 0.032, 0.28], 0.01, PLUM); B.box([a * 0.38, b * 0.18, 0.02], [0.045, 0.045, 0.02], 0.008, TIMB); }
    for (const z of [0.42, 0.55]) { B.box([0, 0.18, z], [0.4, 0.022, 0.022], 0.008, PLUM); B.box([0, -0.18, z], [0.4, 0.022, 0.022], 0.008, PLUM); }
    for (let i = 0; i < 6; i++) B.sph([-0.32 + i * 0.128, 0.205, 0.17], 0.016, BRASS, 6); for (let i = 0; i < 3; i++) B.ell([-0.2 + i * 0.2, 0.205, 0.08], [0.06, 0.004, 0.025], GILT, { seg: 8, rings: 3 });
    B.torY([0, 0.21, 0.45], 0.05, 0.018, CORD, { seg: 12, rseg: 4 }); for (const s of [-1, 1]) { B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [s * 0.08, 0.22, 0.45]); B.push([0.6, 0, 0], [0, 1, 0], [0, 0, 1]); B.tor([0, 0, 0], 0.07, 0.016, CORD, { seg: 12, rseg: 4 }); B.pop(); B.pop(); tassel(B, [s * 0.04, 0.23, 0.42], 0.3, 0.026); }
    rod(B, [-0.38, 0.2, 0.45], [0.38, 0.2, 0.45], 0.01, CORD, 4);
    for (const [x, tl, m] of [[-0.2, -0.16, PARR], [0.02, 0.02, PARP], [0.22, 0.2, PARC]]) { const d = vnrm([tl, -0.12, 1]), o = [x, 0.0, 0.18];
      axL(B, o, d, [[0, 0.02], [0.08, 0.05], [0.42, 0.14], [0.6, 0.15], [0.8, 0.11], [0.9, 0.06], [0.93, 0.03]], m, 20);
      axL(B, vadd(o, vmul(d, 0.92)), d, [[0, 0.035], [0.08, 0.035], [0.1, 0.03]], BRASS, 10); B.tube(vadd(o, vmul(d, 1.0)), vadd(o, vmul(d, 1.2)), 0.022, 0.018, BAMB, { seg: 8 }); B.sph(vadd(o, vmul(d, 1.21)), 0.022, BRASS, 6);
      axL(B, vadd(o, vmul(d, 0.36)), d, [[0, 0.135], [0.03, 0.138], [0.06, 0.135]], BRASS, 16); }
    return { body: B.done() }; }
  /* the eave (not a prop: what the instruments and masks cluster beneath): two posts, a beam, a curved kawara roof, a red fringe */
  function eave(q) { const B = GLM.builder(q), W = 1.25, H = 1.5;
    for (const s of [-1, 1]) { B.box([s * W, -0.22, H / 2], [0.05, 0.05, H / 2], 0.012, TIMB); B.box([s * W, -0.22, 0.04], [0.09, 0.09, 0.04], 0.012, ROCK); }
    B.box([0, -0.22, H], [W + 0.12, 0.05, 0.05], 0.012, TIMB); B.box([0, -0.22, H - 0.16], [W + 0.04, 0.03, 0.03], 0.01, TIMB);
    B.surf((u, v) => { const x = (u - 0.5) * 2 * (W + 0.35), t = Math.abs(u - 0.5) * 2; return [x, -0.55 + v * 0.75, H + 0.34 - v * 0.3 + 0.12 * Math.pow(t, 4) + 0.04 * Math.sin(v * PI)]; }, 14, 4, () => TILE);
    B.surf((u, v) => { const x = (u - 0.5) * 2 * (W + 0.35), t = Math.abs(u - 0.5) * 2; return [x, -0.55 + v * 0.75, H + 0.3 - v * 0.3 + 0.12 * Math.pow(t, 4) + 0.04 * Math.sin(v * PI)]; }, 14, 4, () => TIMB, { flip: true });
    B.tube([-W - 0.38, -0.56, H + 0.36 + 0.12], [W + 0.38, -0.56, H + 0.36 + 0.12], 0.04, 0.04, TILE, { seg: 6 });
    B.box([0, 0.2, H + 0.04], [W + 0.3, 0.012, 0.05], 0.004, CLOTH);
    for (const s of [-1, 1]) B.ell([s * W, -0.16, H - 0.02], [0.05, 0.006, 0.05], GILT, { seg: 8, rings: 3 });
    return { body: B.done() }; }

  /* ======================= the types ======================= */
  // size: 's' small (any rim), 'm' medium (side and back rims), 'b' big (sturdy back ledges); ext: [half width, height] in screen tiles (bodies, before a picture);
  // mat / mix: BREAK_FX's materials; brk: the type's own end (pre: a sequence before it shatters; chips, rollers, glows; snd: its voice)
  const TYPES = {
    taiko:      { n: 1, name: 'Taiko drum', build: taiko, sz: 's', cl: 1, ext: [0.55, 0.95], hp: 3, mat: 'wood', el: 'gold', brk: { boom: 1, flaps: 1, chips: [['plank', '#8A1E16', 6], ['plank', '#2A1A12', 5], ['glint', '#E8C070', 6]] } },
    tsuzumi:    { n: 2, name: 'Tsuzumi drum', build: tsuzumi, sz: 's', cl: 1, ext: [0.45, 0.6], hp: 2, mat: 'wood', el: 'gold', brk: { roll: [['disc', '#EADBB6', '#1A1214'], ['disc', '#EADBB6', '#1A1214']], chips: [['rope', '#B8202A', 8], ['chip', '#151014', 5]] } },
    koto:       { n: 3, name: 'Koto', build: koto, sz: 's', cl: 1, ext: [0.95, 0.65], hp: 3, mat: 'wood', el: 'gold', brk: { pre: 'strings', preT: 0.6, chips: [['plank', '#A87A4A', 7], ['plank', '#1A1214', 4], ['string', '#FFF4DC', 8]] } },
    shamisen:   { n: 4, name: 'Shamisen', build: shamisen, sz: 's', cl: 1, ext: [0.5, 1.15], hp: 2, mat: 'wood', el: 'gold', brk: { pre: 'strings', preT: 0.28, chips: [['plank', '#2A1A12', 6], ['chip', '#EADBB6', 4], ['string', '#FFF4DC', 3]] } },
    shakuhachi: { n: 5, name: 'Shakuhachi bundle', build: shakuhachi, sz: 's', cl: 1, ext: [0.4, 1.0], hp: 2, mat: 'wood', el: 'leaf', brk: { chips: [['rod', '#C89A48', 5], ['rope', '#B8202A', 6]] } },
    gong:       { n: 6, name: 'Bronze gong', build: gong, sz: 'm', cl: 1, ext: [0.85, 1.2], hp: 3, mat: 'wood', mix: 'iron', el: 'spark', brk: { roll: [['gong', '#5E8A70', '#C89A48']], chips: [['plank', '#2A1A12', 7], ['rope', '#B8202A', 4], ['glint', '#F2D898', 8]] } },
    chimes:     { n: 7, name: 'Wind chimes', build: chimes, sz: 's', cl: 1, ext: [0.45, 1.25], hp: 2, mat: 'wood', el: 'leaf', brk: { chips: [['rod', '#DCCB9C', 6], ['paper', '#B01E28', 4], ['rope', '#B8202A', 3]] } },
    oni:        { n: 8, name: 'Oni mask', build: oni, sz: 's', cl: 1, ext: [0.55, 1.05], hp: 2, mat: 'wood', el: 'shadow', brk: { chips: [['chip', '#5A2A6A', 8], ['horn', '#E0B050', 2], ['chip', '#F0E6D0', 4], ['plank', '#2A1A12', 4]] } },
    shishi:     { n: 9, name: 'Shishi lion head', build: shishi, sz: 's', cl: 1, ext: [0.5, 0.65], hp: 3, mat: 'wood', el: 'fire', jaw: 1, brk: { chips: [['chip', '#B01E14', 8], ['curl', '#E0B050', 7], ['paper', '#2E6A40', 4], ['chip', '#F0E6D0', 3]] } },
    tengu:      { n: 10, name: 'Tengu mask display', build: tengu, sz: 's', cl: 1, ext: [0.55, 0.95], hp: 2, mat: 'wood', el: 'fire', brk: { roll: [['nose', '#B01E14', '#6A0E0A']], chips: [['chip', '#B01E14', 6], ['chip', '#151014', 5], ['glint', '#E8C070', 4]] } },
    treehouse:  { n: 11, name: 'Straw-roofed treehouse', build: treehouse, sz: 'b', ext: [0.75, 2.05], hp: 4, mat: 'wood', mix: 'foliage', el: 'leaf', brk: { pre: 'collapse', preT: 0.45, glow: '#FFB45A', chips: [['plank', '#7A5A40', 10], ['straw', '#C8A050', 14], ['plank', '#3A2A24', 5]] } },
    fishhut:    { n: 12, name: 'Stilted fishing hut', build: fishhut, sz: 'b', ext: [0.8, 1.85], hp: 4, mat: 'wood', el: 'gold', brk: { pre: 'collapse', preT: 0.45, glow: '#FFB45A', roll: [['float', '#FF8A2A', '#8A3A08'], ['float', '#FF8A2A', '#8A3A08']], chips: [['plank', '#7A6A5A', 12], ['tile', '#3A3C48', 8], ['net', '#2A2418', 4]] } },
    teastall:   { n: 13, name: 'Cliffside tea stall', build: teastall, sz: 'b', ext: [0.85, 1.55], hp: 4, mat: 'wood', mix: 'pottery', el: 'gold', brk: { pre: 'collapse', preT: 0.42, glow: '#FFB45A', chips: [['tile', '#2E3240', 12], ['plank', '#6A4A36', 8], ['chip', '#F2F0EA', 5], ['paper', '#A01A1E', 4]] } },
    watchtower: { n: 14, name: 'Timber watchtower', build: watchtower, sz: 'b', ext: [0.65, 2.6], hp: 4, mat: 'wood', el: 'gold', brk: { pre: 'collapse', preT: 0.55, bell: 1, chips: [['plank', '#6A4A36', 14], ['tile', '#2E3240', 6], ['paper', '#5A2A60', 3]] } },
    sake:       { n: 15, name: 'Sake barrel', build: sake, sz: 's', ext: [0.42, 0.62], hp: 2, mat: 'wood', el: 'bubble', brk: { splash: 1, chips: [['plank', '#E8DCC0', 7], ['straw', '#C8A050', 8], ['rope', '#B8202A', 3]] } },
    fishtrap:   { n: 16, name: 'Split-bamboo fish trap', build: fishtrap, sz: 's', ext: [0.6, 0.55], hp: 2, mat: 'wood', el: 'leaf', brk: { roll: [['float', '#FF8A2A', '#8A3A08'], ['float', '#FF8A2A', '#8A3A08']], chips: [['straw', '#B08A48', 12], ['plank', '#5A2A40', 3]] } },
    lanterntree:{ n: 17, name: 'Paper lantern tree', build: lanterntree, sz: 'b', ext: [0.95, 1.7], hp: 3, mat: 'wood', mix: 'foliage', el: 'fire', brk: { lanterns: 1, chips: [['plank', '#3A3230', 8], ['paper', '#C8281E', 8], ['paper', '#F0E2C0', 6]] } },
    lion:       { n: 18, name: 'Stone guardian lion', build: lion, sz: 'm', ext: [0.5, 1.2], hp: 4, mat: 'stone', el: 'gold', brk: { heavy: 1, roll: [['ball', '#9A968C', '#4A4640']], chips: [['stone', '#8C887E', 12], ['stone', '#5A6A30', 4]] } },
    cage:       { n: 19, name: 'Suspended cargo cage', build: cage, sz: 'b', ext: [0.7, 1.75], hp: 3, mat: 'wood', el: 'gold', brk: { pre: 'lurch', preT: 0.22, chips: [['plank', '#7A5A40', 8], ['straw', '#D8C890', 10], ['plank', '#5A2A40', 4]] } },
    parasols:   { n: 20, name: 'Festival parasols', build: parasols, sz: 's', ext: [0.5, 1.15], hp: 2, mat: 'wood', el: 'leaf', brk: { roll: [['parasol', '#B01E1E', '#F0E2C0'], ['parasol', '#5A2A6A', '#F0E2C0'], ['parasol', '#EADBB6', '#B01E1E']], chips: [['plank', '#5A2A40', 6], ['paper', '#B01E1E', 4]] } },
  };
  const NAMES = Object.keys(TYPES);
  const MODEL = {};
  for (const k of NAMES) MODEL[k] = { build: TYPES[k].build, MESH: null, glow: /treehouse|fishhut|teastall|watchtower|lanterntree/.test(k) ? 1 : 0 };
  MODEL.eave = { build: eave, MESH: null, glow: 0 };
  const PARTS = { shishi: ['body'], shishijaw: ['jaw'] };

  /* ======================= the GPU: meshes rendered once a zoom into pictures ======================= */
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  const KIT = () => { try { return typeof R13_FEAR_SCENE !== 'undefined' && R13_FEAR_SCENE.kit ? R13_FEAR_SCENE.kit : null; } catch (e) { return null; } };
  function glBase() { if (NOGL || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__R13_GL') !== 1) return false; } catch (e) { return false; } return true; }
  function meshOf(name) { const mk = name === 'shishijaw' ? 'shishi' : name, G = MODEL[mk]; if (!G) return null; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = G.build(lowFx() ? 0.65 : 1); G.ms = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('R13_FEAR_PROPS mesh ' + mk, e); return null; } } return G.MESH; }
  const P2 = (p, s) => [p[0] * s, (p[1] * GY - p[2] * ZK) * s];
  function glPic(name, s) { const M = meshOf(name); if (!M) return null; const parts = PARTS[name] || ['body'], mk = name === 'shishijaw' ? 'shishi' : name;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const pn of parts) { const m = M[pn]; if (!m) continue; const p = m.pos; for (let i = 0; i < p.length; i += 3) { const x = p[i] * s, y = (p[i + 1] * GY - p[i + 2] * ZK) * s; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; } }
    // (the jaw's picture shares the head's box, so the two lie on one another exactly)
    if (name === 'shishi' || name === 'shishijaw') { const m = name === 'shishi' ? M.jaw : M.body, p = m.pos; for (let i = 0; i < p.length; i += 3) { const x = p[i] * s, y = (p[i + 1] * GY - p[i + 2] * ZK) * s; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; } }
    const pad = 3 + s * 0.03; bx0 = Math.floor(bx0 - pad); by0 = Math.floor(by0 - pad); bx1 = Math.ceil(bx1 + pad); by1 = Math.ceil(by1 + pad);
    const W = bx1 - bx0, H = by1 - by0; if (!(W > 2 && H > 2)) return null;
    if (Math.max(W, H) > GLCAP) return glPic(name, s * GLCAP / Math.max(W, H) * 0.98);
    const S = { px: [1, 0, 0], py: [0, GY, -ZK], pd: CW, cl: [2 * s / W, -2 * bx0 / W - 1, -2 * s / H, 1 + 2 * by0 / H], v: CW, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: 3.7, outline: cl(s * 0.014, 1, 2.5), outlineCol: OUTC, keep: 2 };
    const I = new Float32Array([1, 0, 0]), J = new Float32Array([0, 1, 0]), K = new Float32Array([0, 0, 1]), O = new Float32Array([0, 0, 0]);
    const items = parts.map(pn => ({ mesh: M[pn], R0: I, R1: J, R2: K, T: O, alpha: 1, glow: MODEL[mk].glow, glow2: 0, spill: 0, kind: TYPES[mk] ? TYPES[mk].n : 0, wear: 0.37, fx: 0 }));
    const cvs = GLM.render(W, H, S, items); if (!cvs) return null;
    const cv = mkc(W, H), g = cv.getContext('2d'); g.drawImage(cvs, 0, 0, W, H, 0, 0, W, H);
    const an = { foot: [-bx0, -by0] }; if (name === 'shishi' || name === 'shishijaw') { const h = P2(SHISHI_HINGE, s); an.hinge = [h[0] - bx0, h[1] - by0]; }
    if (mk === 'lanterntree') { g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, y, z, k] of LT_LANTERNS) { const p = P2([x, y, z - 0.09], s); g.globalAlpha = 0.45; const r = s * 0.3; g.drawImage(glowS(k ? '#FFD890' : '#FF7A3A'), p[0] - bx0 - r, p[1] - by0 - r, r * 2, r * 2); } g.restore(); }
    return { cv, s, an, gl: true }; }

  /* ======================= the plain 2D pictures (no WebGL): the same silhouettes, anchors, units ======================= */
  const FLAT = {};
  function flatPic(name, s) { const T = TYPES[name], e = name === 'eave' ? [1.7, 2.0] : name === 'shishijaw' ? [0.5, 0.65] : T.ext, w = e[0] * 2 + 0.6, h = e[1] + 0.6, cv = mkc(w * s, h * s), g = cv.getContext('2d'), ox = w / 2, oy = e[1] + 0.3;
    g.translate(ox * s, oy * s); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round'; try { (FLAT[name] || FLAT._box)(g, e); } catch (err) { if (typeof console !== 'undefined') console.warn('R13_FEAR_PROPS flat ' + name, err); }
    const an = { foot: [ox * s, oy * s] }; if (name === 'shishi' || name === 'shishijaw') an.hinge = [ox * s, (oy - 0.2) * s]; return { cv, s, an, gl: false }; }
  const ink = (g, w) => { g.strokeStyle = 'rgba(20,10,24,.9)'; g.lineWidth = w || 0.03; g.stroke(); };
  const fl = (g, col, w) => { g.fillStyle = col; g.fill(); ink(g, w); };
  const R_ = (g, x, y, w, h, col) => { g.beginPath(); g.rect(x, y, w, h); fl(g, col); };
  const E_ = (g, x, y, rx, ry, col) => { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, TAU); fl(g, col); };
  const L_ = (g, pts, col, w) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const P_ = (g, pts, col) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); fl(g, col); };
  FLAT._box = (g, e) => R_(g, -e[0] * 0.8, -e[1], e[0] * 1.6, e[1], '#6A4A36');
  FLAT.taiko = g => { L_(g, [[-0.35, 0], [0.2, -0.38]], '#2A1A12', 0.06); L_(g, [[0.35, 0], [-0.2, -0.38]], '#2A1A12', 0.06); E_(g, -0.05, -0.45, 0.4, 0.34, '#9A2018'); E_(g, 0.18, -0.43, 0.22, 0.3, '#E6D6B0'); E_(g, 0.18, -0.43, 0.08, 0.1, '#1A1214'); L_(g, [[-0.3, -0.62], [-0.3, -0.2]], '#C8A050', 0.04); };
  FLAT.tsuzumi = g => { P_(g, [[-0.32, -0.42], [-0.06, -0.3], [0.06, -0.3], [0.32, -0.42], [0.32, -0.04], [0.06, -0.18], [-0.06, -0.18], [-0.32, -0.04]], '#1A1214'); E_(g, 0.34, -0.23, 0.06, 0.2, '#E6D6B0'); L_(g, [[-0.3, -0.4], [0.3, -0.06], [-0.3, -0.06], [0.3, -0.4]], '#B8202A', 0.025); };
  FLAT.koto = g => { L_(g, [[-0.6, 0], [-0.55, -0.24]], '#151014', 0.05); L_(g, [[0.6, 0], [0.55, -0.24]], '#151014', 0.05); P_(g, [[-0.85, -0.3], [0.85, -0.42], [0.88, -0.3], [-0.82, -0.18]], '#A87A4A'); for (let i = 0; i < 5; i++) L_(g, [[-0.75, -0.26 - i * 0.02], [0.78, -0.38 - i * 0.02]], '#FFF4DC', 0.008); R_(g, 0.78, -0.45, 0.1, 0.14, '#9A2018'); };
  FLAT.shamisen = g => { L_(g, [[-0.3, 0], [-0.05, -0.85], [0.25, 0]], '#151014', 0.05); L_(g, [[-0.05, -0.3], [0.3, -1.1]], '#2A1A12', 0.05); R_(g, -0.25, -0.45, 0.32, 0.3, '#9A2018'); R_(g, -0.21, -0.41, 0.24, 0.22, '#E6D6B0'); };
  FLAT.shakuhachi = g => { for (let i = 0; i < 5; i++) { const x = -0.24 + i * 0.12, h = 1.0 - i * 0.08; R_(g, x - 0.05, -h, 0.1, h, '#C89A48'); } R_(g, -0.3, -0.34, 0.6, 0.06, '#B8202A'); };
  FLAT.gong = g => { R_(g, -0.56, -0.95, 0.1, 0.95, '#2A1A12'); R_(g, 0.46, -0.95, 0.1, 0.95, '#2A1A12'); R_(g, -0.85, -1.06, 1.7, 0.1, '#2A1A12'); E_(g, 0, -0.42, 0.32, 0.32, '#4E7A62'); E_(g, 0, -0.42, 0.07, 0.07, '#E8C070'); };
  FLAT.chimes = g => { R_(g, -0.4, -1.15, 0.06, 1.15, '#C89A48'); L_(g, [[-0.37, -1.12], [0.12, -1.18]], '#C89A48', 0.04); R_(g, -0.33, -0.95, 0.66, 0.05, '#151014'); for (let i = 0; i < 6; i++) R_(g, -0.27 + i * 0.1, -0.88, 0.05, 0.24 + (i % 3) * 0.06, '#DCCB9C'); };
  FLAT.oni = g => { R_(g, -0.44, -0.9, 0.07, 0.9, '#2A1A12'); R_(g, 0.37, -0.9, 0.07, 0.9, '#2A1A12'); R_(g, -0.5, -0.92, 1.0, 0.06, '#2A1A12'); E_(g, 0, -0.55, 0.26, 0.3, '#5A2A6A'); E_(g, -0.1, -0.6, 0.05, 0.04, '#F0C040'); E_(g, 0.1, -0.6, 0.05, 0.04, '#F0C040'); P_(g, [[-0.12, -0.75], [-0.22, -1.0], [-0.06, -0.8]], '#E0B050'); P_(g, [[0.12, -0.75], [0.22, -1.0], [0.06, -0.8]], '#E0B050'); E_(g, 0, -0.42, 0.13, 0.05, '#3A0A10'); };
  FLAT.shishi = g => { E_(g, 0, -0.38, 0.34, 0.26, '#B01E14'); for (let i = 0; i < 7; i++) E_(g, -0.3 + i * 0.1, -0.6, 0.07, 0.07, '#E0B050'); E_(g, -0.12, -0.42, 0.06, 0.06, '#F0C040'); E_(g, 0.12, -0.42, 0.06, 0.06, '#F0C040'); };
  FLAT.shishijaw = g => { E_(g, 0, -0.15, 0.22, 0.07, '#B01E14'); };
  FLAT.tengu = g => { R_(g, -0.3, -0.18, 0.6, 0.16, '#151014'); R_(g, -0.04, -0.5, 0.08, 0.32, '#2A1A12'); E_(g, 0, -0.62, 0.18, 0.22, '#B01E14'); L_(g, [[-0.02, -0.62], [-0.55, -0.72]], '#B01E14', 0.1); L_(g, [[-0.15, -0.72], [0.15, -0.72]], '#151014', 0.04); };
  FLAT.treehouse = g => { L_(g, [[0, 0], [0.02, -0.9]], '#3A3230', 0.26); E_(g, 0, -0.9, 0.62, 0.16, '#7A6A5A'); R_(g, -0.42, -1.32, 0.84, 0.42, '#7A6A5A'); R_(g, -0.2, -1.2, 0.14, 0.14, '#FFB45A'); P_(g, [[-0.66, -1.28], [0, -1.95], [0.66, -1.28]], '#C8A050'); };
  FLAT.fishhut = g => { for (const x of [-0.5, 0, 0.5]) L_(g, [[x, 0], [x, -0.7]], '#2A1A12', 0.06); R_(g, -0.68, -0.78, 1.36, 0.08, '#7A6A5A'); R_(g, -0.55, -1.25, 1.1, 0.47, '#7A6A5A'); R_(g, 0.12, -1.12, 0.22, 0.18, '#FFB45A'); P_(g, [[-0.7, -1.2], [0, -1.6], [0.7, -1.2]], '#3A3C48'); };
  FLAT.teastall = g => { E_(g, 0, -0.06, 0.82, 0.16, '#5A5458'); R_(g, -0.62, -0.95, 0.06, 0.8, '#2A1A12'); R_(g, 0.56, -0.95, 0.06, 0.8, '#2A1A12'); R_(g, -0.6, -0.5, 1.2, 0.3, '#6A4A36'); P_(g, [[-0.85, -0.92], [0, -1.35], [0.85, -0.92]], '#2E3240'); for (let i = 0; i < 3; i++) R_(g, -0.5 + i * 0.36, -0.92, 0.3, 0.2, '#A01A1E'); E_(g, -0.7, -0.6, 0.08, 0.12, '#FF7A3A'); };
  FLAT.watchtower = g => { L_(g, [[-0.42, 0], [-0.28, -1.45]], '#5A4030', 0.06); L_(g, [[0.42, 0], [0.28, -1.45]], '#5A4030', 0.06); L_(g, [[-0.38, -0.2], [0.33, -0.7], [-0.33, -1.1], [0.3, -1.4]], '#5A4030', 0.03); R_(g, -0.42, -1.5, 0.84, 0.06, '#7A6A5A'); R_(g, -0.3, -1.85, 0.6, 0.3, 'rgba(0,0,0,0)'); P_(g, [[-0.55, -2.05], [0, -2.35], [0.55, -2.05]], '#2E3240'); L_(g, [[0.34, -1.5], [0.36, -2.55]], '#C89A48', 0.025); P_(g, [[0.36, -2.5], [0.95, -2.42], [0.36, -2.25]], '#5A2A60'); };
  FLAT.sake = g => { R_(g, -0.34, -0.55, 0.68, 0.53, '#E8DCC0'); E_(g, 0, -0.55, 0.34, 0.08, '#C8A050'); R_(g, -0.35, -0.42, 0.7, 0.05, '#C8A050'); R_(g, -0.35, -0.2, 0.7, 0.05, '#C8A050'); E_(g, 0, -0.32, 0.09, 0.09, '#C02018'); };
  FLAT.fishtrap = g => { P_(g, [[-0.55, -0.55], [0.55, -0.32], [0.55, -0.2], [-0.55, -0.02]], '#B08A48'); E_(g, -0.55, -0.28, 0.08, 0.27, '#5A4020'); E_(g, -0.4, -0.08, 0.1, 0.1, '#FF8A2A'); E_(g, 0.2, -0.08, 0.1, 0.1, '#FF8A2A'); };
  FLAT.lanterntree = g => { L_(g, [[0, 0], [0.05, -0.8], [0, -1.0]], '#3A3230', 0.14); L_(g, [[0, -0.75], [-0.75, -1.12]], '#3A3230', 0.05); L_(g, [[0, -0.85], [0.85, -1.15]], '#3A3230', 0.05); L_(g, [[0, -0.95], [-0.3, -1.4]], '#3A3230', 0.04); L_(g, [[0, -0.95], [0.6, -1.45]], '#3A3230', 0.04); for (const [x, y, z, k] of LT_LANTERNS) E_(g, x, -(z * ZK) + y * GY - 0.02, 0.08, 0.11, k ? '#F0E2C0' : '#D02820'); };
  FLAT.lion = g => { R_(g, -0.4, -0.3, 0.8, 0.3, '#8C887E'); E_(g, 0, -0.6, 0.24, 0.3, '#9A968C'); E_(g, 0, -0.95, 0.2, 0.18, '#9A968C'); E_(g, 0.2, -0.35, 0.1, 0.1, '#7A766E'); };
  FLAT.cage = g => { R_(g, -0.6, -1.45, 0.08, 1.45, '#2A1A12'); R_(g, -0.62, -1.48, 0.9, 0.06, '#2A1A12'); L_(g, [[0.12, -1.38], [-0.15, -0.85], [0.12, -1.38], [0.4, -0.85]], '#C8A050', 0.02); R_(g, -0.18, -0.85, 0.6, 0.45, '#7A5A40'); R_(g, -0.18, -0.48, 0.6, 0.1, '#5A2A40'); };
  FLAT.parasols = g => { R_(g, -0.4, -0.42, 0.8, 0.4, '#5A2A40'); P_(g, [[-0.28, -0.2], [-0.4, -0.85], [-0.3, -1.0], [-0.16, -0.25]], '#B01E1E'); P_(g, [[-0.06, -0.2], [-0.05, -0.95], [0.06, -1.05], [0.06, -0.2]], '#5A2A6A'); P_(g, [[0.16, -0.2], [0.34, -0.85], [0.42, -0.98], [0.28, -0.2]], '#EADBB6'); };
  FLAT.eave = g => { R_(g, -1.28, -1.1, 0.07, 1.1, '#2A1A12'); R_(g, 1.21, -1.1, 0.07, 1.1, '#2A1A12'); P_(g, [[-1.6, -1.15], [-1.4, -1.45], [1.4, -1.45], [1.6, -1.15]], '#2E3240'); R_(g, -1.55, -1.14, 3.1, 0.05, '#A01A1E'); };

  /* ======================= the picture cache: one per model and zoom (px per tile in 4 px steps) ======================= */
  const PIC = new Map(), WANT = {}, HAVE = {}; let GLWAIT = 0, BW = { t: -1e9, n: 0 };
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const K = KIT(); if (K) return K.budget(); const t = nowMs(); if (t - BW.t > 16) { BW.t = t; BW.n = 0; } return !playing() || win('__R13_NOBUDGET') === 1 || BW.n < 1; }
  function spend() { const K = KIT(); if (K) K.spend(); else BW.n++; }
  function glPending() { if (NOGL || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { const S = GLM.stats; if (S.failed || (S.soft && win('__R13_GL') !== 1)) return false; } catch (e) { return false; }
    const t = nowMs(); if (!GLWAIT) GLWAIT = t; return t - GLWAIT < 12000; }
  function pic(name, px) { let b = Math.max(8, Math.round(px / 4) * 4); const have = HAVE[name];
    if (have && have.b !== b) { const w = WANT[name], t = nowMs(); if (!w || w.b !== b) WANT[name] = { b, t }; if (Math.abs(b / have.b - 1) < 0.2 || t - WANT[name].t < 500) b = have.b; }
    const key = name + '|' + b; let p = PIC.get(key);
    if (p && (p.gl || !(nowMs() - p.t > 2000) || !glBase())) return p; if (p === null) return null;
    if (!budget()) { if (p) return p; for (const [k, q] of PIC) if (q && k.startsWith(name + '|')) return q; return null; }
    if (p) p.t = nowMs();
    const gl = glBase(); if (!gl && !p && glPending()) return null;
    if (!gl && p) return p;
    spend(); const t0 = nowMs(); let q = null;
    try { if (gl) { q = glPic(name, b); if (q) STATS.gl++; } } catch (e) { failed(); q = null; if (typeof console !== 'undefined') console.warn('R13_FEAR_PROPS ' + name, e); }
    if (!q && p) return p;
    if (!q) { q = flatPic(name, b); STATS.flat++; }
    for (const k of [...PIC.keys()]) if (k.startsWith(name + '|')) { const o = PIC.get(k); if (o && o.cv && o !== q) o.cv.width = o.cv.height = 1; PIC.delete(k); }
    if (q) { q.t = nowMs(); HAVE[name] = { b }; } PIC.set(key, q || null); STATS.pics++; const ms = nowMs() - t0; STATS.bakeMs += ms; if (STATS.log.length < 60) STATS.log.push(name + ':' + b + ':' + Math.round(ms) + (q && q.gl ? 'g' : 'f'));
    return q || null; }

  /* ======================= placement ======================= */
  const DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]];   // (a surface's local down for q = 0..3)
  /* o: { MW, MH, kind(x, y) -> 'gap' | 'floor' | 'bridge' | 'solid', surf(x, y) (radians, at the tile's centre), start {x, y}, pads [{x, y}], guard {x, y},
         avoid [{x, y, r}] (the scene's lanterns, cranes, stalls, clutter), per (instances of each type, default 4) } -> { props: [...], eaves: [...] } */
  function plan(o) { const MW = o.MW, MH = o.MH, kind = o.kind, PER = o.per || 4, start = o.start || { x: -99, y: -99 }, pads = o.pads || [], guard = o.guard, avoid = o.avoid || [];
    const isF = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && kind(x, y) === 'floor', isG = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || kind(x, y) === 'gap';
    const qOf = (x, y) => { const a = o.surf(x + 0.5, y + 0.5) || 0, q = ((Math.round(a / (PI / 2)) % 4) + 4) % 4; return Math.abs(a - Math.round(a / (PI / 2)) * PI / 2) < 0.02 ? q : -1; };
    const banned = (x, y) => pads.some(p => Math.hypot(p.x - x, p.y - y) < 2.7) || (guard && Math.hypot(guard.x - x, guard.y - y) < 9.6) || avoid.some(a => Math.hypot(a.x - x, a.y - y) < (a.r || 1) * 0.6) || Math.hypot(start.x - x, start.y - y) < 1.6;
    const crowd = (x, y) => avoid.some(a => Math.hypot(a.x - x, a.y - y) < (a.r || 1));   // (close by the scene's own things: only once the rest is used up)
    // (the walk's width across a rim: floor tiles in from it before a gap or a change of surface)
    const depth = (x, y, d, q) => { let n = 0; for (let i = 1; i <= 4; i++) { const xx = x - d[0] * i, yy = y - d[1] * i; if (!isF(xx, yy) || qOf(xx, yy) !== q) break; n++; } return n; };
    const C = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { if (!isF(x, y)) continue; const q = qOf(x, y); if (q < 0) continue;
      // (no prop by a causeway or a change of surface: the folding walks stay clear)
      let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const k = kind(x + dx, y + dy); if (k === 'bridge' || (isF(x + dx, y + dy) && qOf(x + dx, y + dy) !== q)) { near = true; break; } } if (near) continue;
      const sides = []; for (let s = 0; s < 4; s++) { const d = DIR[(q + s) % 4]; if (isG(x + d[0], y + d[1])) sides.push(s); }
      if (!sides.length) continue;
      const cx = x + 0.5, cy = y + 0.5; if (banned(cx, cy)) continue;
      const turn = sides.length >= 2 && sides.some(s => sides.includes((s + 1) % 4));
      for (const s of sides) { const d = DIR[(q + s) % 4], w = depth(x, y, d, q); if (w < 2 && !turn) continue;
        const along = [d[1], -d[0]]; let run = 0; for (const t of [-1, 1]) for (let i = 1; i <= 2; i++) { const xx = x + along[0] * t * i, yy = y + along[1] * t * i; if (isF(xx, yy) && qOf(xx, yy) === q && isG(xx + d[0], yy + d[1])) run++; else break; }
        C.push({ x, y, q, s, d, w, run, turn, h: hash(x, y, 31 + s), dS: Math.hypot(start.x - cx, start.y - cy), av: crowd(cx, cy) }); } }
    const out = [], eaves = [], cnt = {}; for (const k of NAMES) cnt[k] = 0;
    const far = (x, y, r) => out.every(p => Math.hypot(p.x - x, p.y - y) >= Math.max(r, p.r || 0)) && eaves.every(e => Math.hypot(e.x - x, e.y - y) >= r + 0.6);
    const footOf = (c, k) => ({ x: c.x + 0.5 + c.d[0] * k, y: c.y + 0.5 + c.d[1] * k });
    const put = (c, t, f, r) => { const T = TYPES[t]; out.push({ t, x: f.x, y: f.y, a: c.q * PI / 2, q: c.q, s: c.s, fl: c.h > 0.5 ? 1 : 0, r, id: out.length }); cnt[t]++; };
    const order = C.filter(c => !c.av).sort((a, b) => a.h - b.h), loose = C.slice().sort((a, b) => a.h - b.h);
    // 1) eaves over the instruments and masks: a back rim of a broad walk (3+ along it, 3+ deep)
    const CLT = NAMES.filter(k => TYPES[k].cl); let ci = 0;
    for (const c of order) { if (eaves.length >= Math.round(PER * 2.2)) break; if (c.s !== 2 || c.run < 3 || c.w < 3) continue; const f = footOf(c, 0.12); if (!far(f.x, f.y, 4.2)) continue;
      const e = { x: f.x, y: f.y, a: c.q * PI / 2, q: c.q, ph: c.h * TAU, fl: c.h > 0.5 ? 1 : 0 }; eaves.push(e);
      const along = [c.d[1], -c.d[0]], n = 2 + (c.h * 7 % 1 > 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 0.82, t = CLT[ci++ % CLT.length], fx = f.x + along[0] * u - c.d[0] * 0.38, fy = f.y + along[1] * u - c.d[1] * 0.38;
        out.push({ t, x: fx, y: fy, a: e.a, q: c.q, s: 2, fl: (i + (c.h > 0.5 ? 1 : 0)) % 2, r: 1.2, id: out.length, eave: eaves.length - 1 }); cnt[t]++; } }
    // 2) near the first approach: two small ones on the start's roof, a step or two from the pet
    const SM = NAMES.filter(k => TYPES[k].sz === 's' && !TYPES[k].cl);
    let si = 0; for (const c of C.slice().sort((a, b) => a.dS - b.dS)) { if (si >= 2) break; if (c.dS < 2.2 || c.dS > 6.5) continue; const f = footOf(c, 0.22); if (!far(f.x, f.y, 2.4)) continue; put(c, SM[si++ % SM.length], f, 2.2); }
    // 3) the big ones on sturdy back ledges
    const BIG = NAMES.filter(k => TYPES[k].sz === 'b');
    // (then, where the back ledges run out, a side ledge of a broad walk: the picture stands along the rim)
    for (let pass = 0; pass < PER; pass++) for (const t of BIG) { if (cnt[t] > pass) continue; let done = false;
      for (const side of [true, false]) { if (done) break; for (const c of order) { if (side ? c.s !== 2 || c.w < 2 || c.run < (pass < 2 ? 3 : 2) : (c.s !== 1 && c.s !== 3) || c.w < 3 || c.run < 2) continue; const f = footOf(c, side ? 0.18 : 0.2); if (!far(f.x, f.y, 3.4)) continue; put(c, t, f, 3.0); done = true; break; } } }
    // 4) the rest (and the turns): every type up to PER, the fewest first; medium ones never on a front rim; small ones anywhere on a rim
    const MID = NAMES.filter(k => TYPES[k].sz !== 'b');
    const fits = (t, c) => { const z = TYPES[t].sz; if (z === 'm' && c.s === 0) return false; if (z === 's' && c.s === 0 && TYPES[t].ext[1] > 1.0) return false; return true; };
    const turns = order.filter(c => c.turn), rest = order.filter(c => !c.turn), restUp = rest.filter(c => c.q).concat(rest.filter(c => !c.q));
    for (let pass = 0; pass < PER + 2; pass++) for (const t of MID.slice().sort((a, b) => cnt[a] - cnt[b] || TYPES[a].n - TYPES[b].n)) { if (cnt[t] >= PER || (pass < PER && cnt[t] > pass)) continue;
      for (const c of (pass % 2 ? restUp : turns.concat(rest))) { if (!fits(t, c)) continue; const f = footOf(c, c.turn ? 0.1 : 0.22); if (!far(f.x, f.y, pass < 2 ? 2.7 : pass < PER ? 2.3 : 1.8)) continue; put(c, t, f, 2.0); break; } }
    // (still short: any back or side ledge, then beside the scene's things too, a little closer together)
    for (let pass = 0; pass < 3; pass++) for (const t of NAMES) { while (cnt[t] < PER) { let ok = false; for (const c of (pass ? loose : order)) { if (pass < 2 ? !fits(t, c) || (TYPES[t].sz === 'b' && (c.s === 0 || c.w < 2)) : TYPES[t].sz === 'b' && c.w < 2) continue; const f = footOf(c, 0.18); if (!far(f.x, f.y, pass < 2 ? 2.4 : 1.8)) continue; put(c, t, f, 2.0); ok = true; break; } if (!ok) break; } }
    // 5) (R13 PD, brief 3 section 2) the extra clusters (R13.propClusters): 2..5 small and medium props, mixed kinds, uneven spacing and
    //    scale, on the broad empty floors near the brood's packs (o.packs); kept off the wells (3.4 tiles: their approaches and landings),
    //    the start, Whiskling Cliff, the scene's own things, the eaves and the narrow ways (the dodge lanes); o.more props in all
    const clusters = []; let nCl = 0;
    if (o.more > 0 && typeof R13 !== 'undefined' && R13 && R13.propClusters) { const SMALL = NAMES.filter(k => TYPES[k].sz !== 'b');
      const bad = (x, y) => crowd(x, y) || pads.some(p => Math.hypot(p.x - x, p.y - y) < 3.4) || (guard && Math.hypot(guard.x - x, guard.y - y) < 4.6) || Math.hypot(start.x - x, start.y - y) < 3 || eaves.some(e => Math.hypot(e.x - x, e.y - y) < 2.2);   // (the guardian's ring of teeth kept clear; Azathoth fights in its own room now)
      const CL = R13.propClusters({ MW, MH, ok: isF, qOf, bad, packs: o.packs || [], have: out, want: o.more, seed: 13, broad: o.cbroad || 16 });
      CL.forEach((c, ci) => { const used = new Set(); for (const m of c.members) { const t = SMALL.filter(k => !used.has(k)).sort((a, b) => cnt[a] - cnt[b] || hash(ci, TYPES[a].n, 5) - hash(ci, TYPES[b].n, 5))[0]; used.add(t);
          out.push({ t, x: m.x, y: m.y, a: c.q * PI / 2, q: c.q, s: -1, fl: m.fl, r: 1.0, id: out.length, k: +Math.min(m.k, 1.35 / TYPES[t].ext[1]).toFixed(3), cl: ci }); cnt[t]++; nCl++; }
        clusters.push({ x: c.x, y: c.y, q: c.q, d: c.d, lane: c.lane, w: c.w, n: c.members.length }); }); clusters.st = CL.st; }
    return { props: out, eaves, cnt, cand: C.length, clusters, nCl }; }

  /* ======================= the stage: instances, their bodies, drawing, breaking ======================= */
  let LIVE = null;
  function bodyOf(I) { const T = TYPES[I.t], e = T.ext, kk = I.k || 1, hw = cl(e[0] * 0.7, 0.3, 0.85) * kk, h = cl(e[1] * 0.92, 0.6, 2.8) * kk, a = I.a, up = [Math.sin(a), -Math.cos(a)], c = [I.x + up[0] * h / 2, I.y + up[1] * h / 2];
    // (the engine's body is a column above a foot in the map: a prop on a wall gets a square round the middle of its picture)
    if (Math.abs(up[1]) > 0.7) return { hw, h, fx: c[0], fy: c[1] + h / 2 }; const s = Math.max(hw, h / 2); return { hw: s, h: s * 2, fx: c[0], fy: c[1] + s }; }
  function attach(X, o) { if (off() || !X || !X.breakable) return null;
    try {
      const M = X.M, MW = M.MW, MH = M.MH, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
      const kind = (x, y) => { const v = M.G[y * MW + x]; return v === TG ? 'gap' : v === TB ? 'bridge' : v === TS ? 'solid' : 'floor'; };
      const avoid = []; try { const SL = typeof R13_FEAR_SCENE !== 'undefined' && R13_FEAR_SCENE.live, L = SL && SL.L; if (L) { for (const p of L.lanterns) avoid.push({ x: p.x, y: p.y, r: 1.0 }); for (const p of L.cranes) avoid.push({ x: p.x, y: p.y, r: 1.7 }); for (const p of L.stalls) avoid.push({ x: p.x, y: p.y, r: 1.7 }); for (const p of (L.clutter || [])) avoid.push({ x: p.x, y: p.y, r: 1.1 }); } } catch (e) { /* (no scene) */ }
      const more = win('__R13_PROPS_MORE') === 0 ? 0 : o.more != null ? o.more : 80, packs = o.packs || (typeof R13 !== 'undefined' && R13 && R13.packsOf ? R13.packsOf(X) : []);   // (R13 PD: the extra clusters; window.__R13_PROPS_MORE = 0: none)
      const t0 = nowMs(), P = plan({ MW, MH, kind, surf: o.surfAt, start: o.start || { x: X.me.x, y: X.me.y }, pads: o.pads, guard: o.guard, avoid, per: o.per || 4, more, packs });
      const list = [];
      for (const p of P.props) { const I = Object.assign({ st: 0, bt: 0, flash0: 0, jaw: 0, jv: 0, e: null }, p); const B = bodyOf(I), T = TYPES[I.t];
        I.e = X.breakable({ kind: 'r13fprop', t: I.t, hp: T.hp, el: T.el, r: cl(T.ext[0] * 0.8, 0.45, 0.95), I,
          get x() { return I.st ? I.x : B.fx; }, get y() { return I.st ? I.y : B.fy; },   // (hits on the picture's column; the coin at the foot)
          onBreak(q) { begin(I, q); } });
        if (!I.e) continue; if (X.propBody) X.propBody(I.e, B.hw, B.h); list.push(I); }
      LIVE = { X, list, eaves: P.eaves, surfAt: o.surfAt, t: 0, quietN: 0, planMs: nowMs() - t0, cnt: P.cnt, cand: P.cand, clusters: P.clusters, packs };
      STATS.placed = list.length; STATS.clustered = P.nCl; STATS.clusters = P.clusters.length; STATS.clusterSt = P.clusters.st || null; STATS.eaves = P.eaves.length; STATS.per = P.cnt; STATS.planMs = +(nowMs() - t0).toFixed(1);
      resetFx();
    } catch (e) { if (typeof console !== 'undefined') console.warn('R13_FEAR_PROPS attach', e); LIVE = null; return null; }
    // (STATS.updMs / drawMs: the time spent here, summed: the tests' frame cost)
    return { update: dt => { const t0 = nowMs(); try { update(dt); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_FEAR_PROPS', e); } STATS.updMs += nowMs() - t0; },
      draw: c => { const t0 = nowMs(); try { draw(c); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_FEAR_PROPS draw', e); } STATS.drawMs += nowMs() - t0; } }; }

  /* ---- the debris (pooled; each piece in its prop's surface frame: x along it, y its depth toward the viewer, z height off it) ---- */
  const NSH = 140, NCH = 240, NRO = 24, NFX = 32; const SH = [], CH = [], RO = [], FXL = [];
  for (let i = 0; i < NSH; i++) SH.push({ on: false }); for (let i = 0; i < NCH; i++) CH.push({ on: false }); for (let i = 0; i < NRO; i++) RO.push({ on: false }); for (let i = 0; i < NFX; i++) FXL.push({ on: false });
  const take = (L, n0) => { let best = null, bt = -1; for (const p of L) { if (!p.on) return p; if (p.life > bt) { bt = p.life; best = p; } } return best; };
  function resetFx() { for (const L of [SH, CH, RO, FXL]) for (const p of L) p.on = false; ATL.forEach(A => { A.gen++; }); }
  const ATL = []; let ATI = 0;
  function atlas(w, h) { let A = ATL[ATI]; if (!A) { A = ATL[ATI] = { cv: mkc(8, 8), gen: 0 }; } ATI = (ATI + 1) % 6; A.gen++; if (A.cv.width < w || A.cv.height < h) { A.cv.width = Math.max(A.cv.width, Math.ceil(w)); A.cv.height = Math.max(A.cv.height, Math.ceil(h)); } const g = A.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, A.cv.width, A.cv.height); return A; }
  const R = Math.random, rr = (a, b) => a + (b - a) * R();
  // (a picture's coverage, 24 x 24, read once from a tiny copy: which cells of a cut hold anything)
  function maskOf(p) { if (p.mask) return p.mask; const N = 24, m = new Uint8Array(N * N); try { const cv = mkc(N, N), g = cv.getContext('2d'); g.drawImage(p.cv, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) m[i] = d[i * 4 + 3] > 40 ? 1 : 0; } catch (e) { m.fill(1); } return (p.mask = m); }
  /* the shatter on a surface other than the floor: the picture cut into a jittered grid of pieces (one atlas) that burst out and fall onto that surface */
  function localShatter(I, p, sq) { const T = TYPES[I.t], kk = I.k || 1, s = Math.min(p.s, 64), k = s / p.s, W = Math.ceil(p.cv.width * k), H = Math.ceil(p.cv.height * k * (sq ? sq[1] : 1)), A = atlas(W + 4, H + 4), g = A.cv.getContext('2d');
    g.save(); if (I.fl) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(p.cv, 0, 0, W, H); g.restore();
    const ax = (I.fl ? p.cv.width - p.an.foot[0] : p.an.foot[0]) * k, ay = p.an.foot[1] * k * (sq ? sq[1] : 1);
    const nx = cl(Math.round(W / s * 2.2), 2, 5), ny = cl(Math.round(H / s * 2.2), 2, 6), cw = W / nx, ch = H / ny, lf = lowFx(); let n = 0;
    const MK = maskOf(p), MN = 24;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (lf && (i + j) % 2) continue; const x0 = i * cw, y0 = j * ch;
      { let op = 0; for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) { let mx = Math.floor((x0 + (xx + 0.5) * cw / 4) / W * MN); const my = Math.floor((y0 + (yy + 0.5) * ch / 4) / H * MN); if (I.fl) mx = MN - 1 - mx; op += MK[my * MN + mx]; } if (op < 3) continue; }
      const P = take(SH); if (!P) break; const lx = (x0 + cw / 2 - ax) / s * kk, lz = (ay - (y0 + ch / 2)) / s * kk, ux = lx, uz = lz - T.ext[1] * 0.45 * kk, L = Math.hypot(ux, uz) || 1, v = rr(1.2, 2.6);
      Object.assign(P, { on: true, I, A, gen: A.gen, sx: x0, sy: y0, sw: cw, sh: ch, tpp: kk / s, x: lx, y: rr(-0.05, 0.08), z: Math.max(0, lz), vx: ux / L * v + rr(-0.5, 0.5), vy: rr(-0.4, 0.9), vz: Math.max(0.5, uz / L * v * 0.6 + rr(1.2, 2.6)), ang: 0, va: rr(-6, 6), life: 0, max: rr(1.2, 1.7), land: 0, sink: 0 }); n++; }
    STATS.shards += n; return n; }
  const chipShape = { plank: [0.22, 0.05], tile: [0.1, 0.07], straw: [0.16, 0.015], paper: [0.09, 0.07], chip: [0.07, 0.06], rope: [0.14, 0.02], glint: [0.04, 0.04], rod: [0.42, 0.06], string: [0.3, 0.008], horn: [0.16, 0.05], curl: [0.08, 0.08], stone: [0.11, 0.09], net: [0.18, 0.1] };
  function chips(I, list, k0) { const T = TYPES[I.t], lf = lowFx(), H = T.ext[1]; for (const [shape, col, n0] of list) { const n = Math.max(1, Math.round(n0 * (lf ? 0.5 : 1) * (k0 || 1))); for (let i = 0; i < n; i++) { const P = take(CH); if (!P) return; const sz = chipShape[shape] || [0.08, 0.06], fly = shape === 'paper' || shape === 'straw' || shape === 'net';
      Object.assign(P, { on: true, I, shape, col, w: sz[0] * rr(0.6, 1.2), h: sz[1] * rr(0.7, 1.2), x: rr(-0.5, 0.5) * T.ext[0] * 1.4, y: rr(-0.05, 0.1), z: rr(0.1, 0.85) * H, vx: rr(-2.4, 2.4), vy: rr(-0.5, 1.0), vz: rr(1.0, 3.4) * (fly ? 0.7 : 1), g: fly ? 5 : shape === 'glint' ? 10 : 16, drag: fly ? 2.2 : 0.4, ang: R() * TAU, va: rr(-9, 9), life: 0, max: rr(0.9, 1.5) * (fly ? 1.4 : 1), land: 0, sw: fly ? rr(2, 5) : 0 }); } } STATS.chips++; }
  function roller(I, kind, c1, c2, from) { const P = take(RO); if (!P) return; const T = TYPES[I.t], dir = R() < 0.5 ? -1 : 1;
    Object.assign(P, { on: true, I, kind, c1, c2, x: from ? from[0] : rr(-0.2, 0.2), y: from ? from[1] : 0.05, z: from ? from[2] : T.ext[1] * 0.45, vx: dir * rr(1.2, 2.4), vy: rr(0.1, 0.6), vz: rr(1.5, 3), ang: 0, va: dir * rr(6, 12), life: 0, max: kind === 'gong' ? 2.4 : 1.8, r: kind === 'gong' ? 0.36 : kind === 'disc' ? 0.22 : kind === 'ball' ? 0.13 : kind === 'float' ? 0.1 : kind === 'nose' ? 0.3 : 0.45, land: 0, wob: 0 }); }
  function fx(I, kind, o) { const P = take(FXL); if (!P) return; Object.assign(P, { on: true, I, kind, life: 0, max: o.max || 0.6 }, o); }
  /* ---- the voices (X.sfx's note / hiss; a few at once at most) ---- */
  let SNDN = 0, SNDT = -1;
  function snd(fnc) { const X = LIVE && LIVE.X, S = X && X.sfx; if (!S) return; const t = LIVE.t; if (t !== SNDT) { SNDT = t; SNDN = 0; } if (SNDN++ > 2) return; try { fnc(S.note || (() => {}), S.hiss || (() => {}), S); } catch (e) { /* (no sound) */ } }
  const VOICE = {
    taiko: { hit: n => n(82, 0.35, 'sine', 0.55, 55), brk: (n, h) => { n(58, 1.2, 'sine', 0.9, 33); n(87, 0.55, 'triangle', 0.3, 46, 0.01); h(0.3, 0.35, 260); } },
    tsuzumi: { hit: n => n(392, 0.16, 'sine', 0.3, 300), brk: (n, h) => { n(330, 0.25, 'triangle', 0.25, 160); h(0.18, 0.25, 1200); } },
    koto: { hit: n => n(523, 0.6, 'triangle', 0.14, 518), brk: () => {} },
    shamisen: { hit: n => n(392, 0.35, 'sawtooth', 0.05, 388), brk: () => {} },
    shakuhachi: { hit: (n, h) => { n(440, 0.3, 'sine', 0.1, 436); h(0.2, 0.06, 1800); }, brk: (n, h) => { n(587, 0.4, 'sine', 0.12, 392); h(0.35, 0.18, 1600); } },
    gong: { hit: n => { n(196, 1.6, 'sine', 0.3, 193); n(392, 1.1, 'triangle', 0.1, 386); n(587, 0.8, 'sine', 0.05, 580, 0.02); }, brk: (n, h) => { n(147, 2.4, 'sine', 0.45, 120); n(294, 1.8, 'triangle', 0.16, 250); n(740, 1.2, 'sine', 0.06, 700, 0.05); h(0.8, 0.22, 4200); } },
    chimes: { hit: n => { for (let i = 0; i < 3; i++) n([1046, 1175, 1318, 1568, 1760][(Math.random() * 5) | 0], 0.5, 'sine', 0.06, 0, i * 0.07); }, brk: n => { const f = [1760, 1568, 1318, 1175, 1046, 880]; for (let i = 0; i < 6; i++) n(f[i], 0.6, 'sine', 0.07, 0, i * 0.06); } },
    oni: { hit: n => n(220, 0.08, 'square', 0.07, 180), brk: n => n(70, 0.6, 'sawtooth', 0.1, 48) },
    shishi: { hit: n => { n(180, 0.05, 'square', 0.12, 140); n(160, 0.05, 'square', 0.1, 120, 0.09); }, brk: n => { n(150, 0.06, 'square', 0.14, 100); n(65, 0.5, 'sawtooth', 0.08, 45, 0.05); } },
    tengu: { hit: n => n(240, 0.07, 'square', 0.06, 200), brk: n => n(900, 0.35, 'sine', 0.07, 380, 0.04) },
    treehouse: { brk: (n, h) => { n(110, 0.5, 'sawtooth', 0.06, 70); h(0.6, 0.3, 500, 0.3); } },
    fishhut: { brk: (n, h) => { n(98, 0.5, 'sawtooth', 0.06, 62); h(0.6, 0.3, 500, 0.3); } },
    teastall: { brk: (n, h) => { n(120, 0.45, 'sawtooth', 0.05, 75); h(0.5, 0.3, 600, 0.3); n(1400, 0.2, 'sine', 0.05, 0, 0.42); n(1700, 0.15, 'sine', 0.04, 0, 0.5); } },
    watchtower: { brk: (n, h) => { n(104, 0.7, 'sawtooth', 0.06, 60); n(660, 1.4, 'sine', 0.22, 650, 0.12); n(1320, 0.9, 'sine', 0.07, 1300, 0.12); h(0.7, 0.3, 450, 0.5); } },
    sake: { brk: (n, h) => { h(0.45, 0.35, 700); n(180, 0.2, 'sine', 0.2, 90); } },
    fishtrap: { brk: n => { for (let i = 0; i < 4; i++) n(300 + i * 70, 0.05, 'square', 0.04, 0, i * 0.05); } },
    lanterntree: { brk: (n, h) => { h(0.55, 0.3, 2400); n(220, 0.3, 'sine', 0.1, 140); } },
    lion: { hit: n => n(120, 0.12, 'sine', 0.2, 90), brk: (n, h) => { n(55, 0.8, 'sine', 0.6, 36); h(0.7, 0.45, 320); } },
    cage: { brk: (n, h) => { n(420, 0.05, 'square', 0.1, 200); n(80, 0.4, 'sine', 0.4, 50, 0.22); h(0.3, 0.25, 600, 0.22); } },
    parasols: { brk: (n, h) => { for (let i = 0; i < 3; i++) n(620 + i * 90, 0.06, 'square', 0.06, 300, i * 0.08); h(0.4, 0.2, 2600); } },
  };
  const KOTO_F = [1175, 1046, 880, 784, 659, 587, 523, 440, 392, 330, 294, 262, 220];
  /* a prop's hp reached nothing (the engine called its onBreak): its own sequence, then the shatter */
  function begin(I, q) { if (I.st) return; I.st = 1; I.bt = 0; STATS.breaks++; const T = TYPES[I.t]; I.quiet = !!(q && q.quiet) || (LIVE && LIVE.quietN++ > 1);
    I.preT = T.brk.pre ? T.brk.pre === 'collapse' && still() ? T.brk.preT * 0.6 : T.brk.preT : 0;
    const V = VOICE[I.t]; if (V && V.brk && !I.quiet) snd(V.brk);
    if (T.brk.pre === 'strings') { const n = I.t === 'koto' ? 13 : 3; I.snaps = []; for (let i = 0; i < n; i++) I.snaps.push(I.preT * (i + 0.5) / n);
      if (!I.quiet) snd(nn => { for (let i = 0; i < n; i++) nn(I.t === 'koto' ? KOTO_F[i] : [392, 523, 698][i], 0.45, 'triangle', 0.1, 0, I.snaps[i]); }); }
    if (T.brk.pre === 'collapse' && LIVE && LIVE.X.shake && !still() && !I.quiet) try { LIVE.X.shake(1.5, I.preT); } catch (e) {}
    if (!I.preT) shatter(I); }
  function shatter(I) { if (I.st >= 2) return; I.st = 2; I.bt = 0; const X = LIVE.X, T = TYPES[I.t], B = T.brk, ppt = LIVE.ppt || 48, p = pic(I.t, ppt), sq = B.pre === 'collapse' ? [0.86, 0.5] : null;
    const floor = Math.abs(I.a) < 0.01;
    let ok = false;
    if (floor && p && typeof BREAK_FX !== 'undefined' && BREAK_FX.burst) {
      const A = p.an.foot, wL = A[0] / p.s, wR = (p.cv.width - A[0]) / p.s, hU = A[1] / p.s * (sq ? sq[1] : 1), kk = I.k || 1, key = 'r13fp|' + I.t + (I.fl ? 'f' : '') + (sq ? 'c' : '') + '|' + p.s + (p.gl ? 'g' : '') + (kk !== 1 ? '|k' + Math.round(kk * 20) : '');
      ok = BREAK_FX.burst(X, I.x, I.y, { paint: (c, P) => { const k = P / p.s * kk; c.save(); if (I.fl) c.scale(-1, 1); if (sq) c.scale(sq[0], sq[1]); c.drawImage(p.cv, -A[0] * k, -A[1] * k, p.cv.width * k, p.cv.height * k); c.restore(); }, key, w: (Math.max(wL, wR) * 2 + 0.2) * kk, h: (hU + 0.4) * kk, mat: T.mat, mix: T.mix, rubble: false, quiet: I.quiet, delay: B.pre ? 0 : null, shake: B.heavy ? 1.4 : 1 });
      if (ok) STATS.viaFx++; }
    if (!ok && p) { localShatter(I, p, sq); STATS.local++; if (!I.quiet) snd((n, h, S) => { if (T.mat === 'stone') { if (S.crash) S.crash(); n(70, 0.5, 'sine', 0.4, 40); } else { if (S.thud) S.thud(); h(0.22, 0.4, 700); if (S.crack) S.crack(); } }); }
    if (!still() && B.heavy && X.shake && !I.quiet) try { X.shake(3, 0.25); } catch (e) {}
    // the type's own end
    chips(I, B.chips || []);
    for (const r of B.roll || []) roller(I, r[0], r[1], r[2], r[0] === 'nose' ? [I.fl ? 0.35 : -0.35, 0.1, 0.62] : null);
    if (B.boom) { fx(I, 'ring', { max: 0.7, col: '#E8D8B0', r0: 0.3, r1: 2.2 }); fx(I, 'glow', { max: 0.35, col: '#FFE2A0', r: 1.2, z: 0.6, a: 0.5 }); roller(I, 'flap', '#EADBB6', '#3A2A20', [0.15, 0.1, 0.6]); roller(I, 'flap', '#EADBB6', '#3A2A20', [0.1, 0.1, 0.62]); }
    if (B.glow) fx(I, 'glow', { max: 0.5, col: B.glow, r: 1.3, z: T.ext[1] * 0.4, a: 0.45 });
    if (B.lanterns) for (const [x, y, z, k] of LT_LANTERNS) { fx(I, 'glow', { max: rr(0.45, 0.8), col: k ? '#FFD890' : '#FF7A3A', r: 0.55, x: (I.fl ? -x : x), z: z * ZK / 1 - y * GY, a: 0.8 }); }
    if (B.splash) { const lf = lowFx(); for (let i = 0; i < (lf ? 8 : 16); i++) { const P = take(CH); if (!P) break; Object.assign(P, { on: true, I, shape: 'drop', col: i % 3 ? '#DDEBF0' : '#FFFFFF', w: rr(0.03, 0.06), h: 0, x: rr(-0.25, 0.25), y: rr(0, 0.1), z: rr(0.2, 0.5), vx: rr(-2.6, 2.6), vy: rr(-0.4, 0.8), vz: rr(1.5, 3.6), g: 14, drag: 0.3, ang: 0, va: 0, life: 0, max: rr(0.6, 1.0), land: 0, sw: 0 }); } fx(I, 'ring', { max: 0.6, col: '#CFE4EA', r0: 0.2, r1: 1.2 }); }
    if (B.pre === 'collapse') fx(I, 'dust', { max: 0.9, col: '#B8A890', r: T.ext[0] * 1.4 });
    if (B.heavy) fx(I, 'dust', { max: 1.0, col: '#A8A094', r: 0.9 }); }
  function update(dt) { const L = LIVE; if (!L) return; L.t += dt; L.quietN = 0; const X = L.X, cs = still();
    for (const I of L.list) { const e = I.e;
      if (!I.st) { if (e.flash > I.flash0 + 0.01) { STATS.hits++; const V = VOICE[I.t]; if (V && V.hit) snd(V.hit); if (TYPES[I.t].jaw) I.jv = cs ? 0 : 9; } I.flash0 = e.flash;
        if (I.jv || I.jaw) { I.jaw += I.jv * dt; I.jv -= 60 * dt; if (I.jaw <= 0) { I.jaw = 0; I.jv = 0; } if (I.jaw > 0.42) { I.jaw = 0.42; I.jv = -Math.abs(I.jv) * 0.3; } } continue; }
      I.bt += dt; if (I.st === 1 && I.bt >= I.preT) shatter(I); else if (I.st === 2 && I.bt > 2.6) I.st = 3; }
    // the pieces
    const G = 18;
    for (const P of SH) { if (!P.on) continue; if (P.A.gen !== P.gen) { P.on = false; continue; } P.life += dt; if (P.life > P.max) { P.on = false; continue; }
      if (P.sink) { P.z -= dt * 3; continue; }
      if (P.land < 2) { P.vz -= G * dt; P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt; P.ang += P.va * dt;
        if (P.z <= 0) { P.z = 0; if (overGap(P)) { P.sink = 1; continue; } if (P.vz < -2) { P.vz = -P.vz * 0.3; P.vx *= 0.5; P.vy *= 0.5; P.va *= 0.5; P.land = 1; } else { P.vz = 0; P.land = 2; } } }
      else { const f = Math.exp(-6 * dt); P.vx *= f; P.vy *= f; P.va *= f; P.x += P.vx * dt; P.y += P.vy * dt; P.ang += P.va * dt; } }
    for (const P of CH) { if (!P.on) continue; P.life += dt; if (P.life > P.max) { P.on = false; continue; } const f = Math.exp(-P.drag * dt); P.vx *= f; P.vy *= f;
      if (P.sw) P.vx += Math.sin(L.t * P.sw + P.max * 9) * 2.5 * dt;
      P.vz -= P.g * dt; P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt; P.ang += P.va * dt;
      if (P.z <= 0) { P.z = 0; if (P.land === 0 && overGap(P)) { P.land = 3; } if (P.land !== 3) { if (P.vz < -1.5 && P.shape !== 'drop' && P.shape !== 'paper') { P.vz = -P.vz * 0.25; P.vx *= 0.5; } else { P.vz = 0; P.vx *= 0.8; P.vy *= 0.8; P.va *= 0.8; } } } if (P.land === 3) P.z -= dt * 2.5; }
    for (const P of RO) { if (!P.on) continue; P.life += dt; if (P.life > P.max) { P.on = false; continue; }
      P.vz -= G * dt; P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt;
      if (P.z <= 0) { P.z = 0; if (overGap(P)) { P.land = 3; } if (P.land !== 3) { if (P.vz < -1.5) { P.vz = -P.vz * 0.35; } else P.vz = 0; P.vx *= Math.exp(-1.2 * dt); P.vy *= Math.exp(-3 * dt); } }
      if (P.land === 3) P.z -= dt * 3; P.ang += (P.kind === 'gong' || P.kind === 'disc' || P.kind === 'ball' || P.kind === 'float' ? P.vx / Math.max(0.08, P.r) : P.va) * dt; }
    for (const P of FXL) { if (!P.on) continue; P.life += dt; if (P.life > P.max) P.on = false; }
    // a broken prop's debris all gone: it is let go (its picture no longer drawn, nothing left of it)
    }
  // (has a piece landed past the edge of its surface? its foot plus its offset along the surface, in the map)
  function overGap(P) { const I = P.I, a = I.a, ca = Math.cos(a), sa = Math.sin(a), mx = I.x + P.x * ca - P.y * sa, my = I.y + P.x * sa + P.y * ca, M = LIVE.X.M, tx = Math.floor(mx), ty = Math.floor(my);
    if (tx < 0 || ty < 0 || tx >= M.MW || ty >= M.MH) return true; const v = M.G[ty * M.MW + tx]; return v === (typeof T_GAP !== 'undefined' ? T_GAP : 2); }

  /* ---- drawing (in the stage's world layer, after the scene's town: each prop turned upright on its own surface) ---- */
  function lay(c, p, Xs, Ys, T, a, fl, sx, sy, alpha, an) { const A = p.an[an || 'foot'], k = T / p.s; c.save(); c.translate(Xs, Ys); if (a) c.rotate(a); if (fl) c.scale(-1, 1); if (sx != null) c.scale(sx, sy); if (alpha != null) c.globalAlpha = alpha;
    c.drawImage(p.cv, -A[0] * k, -A[1] * k, p.cv.width * k, p.cv.height * k); c.restore(); STATS.drawn++; }
  function draw(c) { const L = LIVE; if (!L || win('__R13_PROPS_HIDE') === 1) return; const X = L.X, T = X.Tz(), W = X.W(), H = X.H(), ppt = T * kOf(c), cam = { x: (W / 2 - X.sx(0)) / T, y: (H / 2 - X.sy(0)) / T }, rr2 = Math.hypot(W, H) / 2 / T + 3.5, t = L.t, cs = still(), lf = lowFx();
    L.ppt = ppt; STATS.frames++;
    const vis = (x, y) => Math.abs(x - cam.x) < rr2 && Math.abs(y - cam.y) < rr2;
    // the eaves (the frame, then the props beneath, then the fringe swaying)
    const ep = L.eaves.length ? pic('eave', ppt) : null;
    if (ep) for (const e of L.eaves) if (vis(e.x, e.y)) lay(c, ep, X.sx(e.x), X.sy(e.y), T, e.a, e.fl);
    const TT = T, PF = {};   // (R13 PD: each prop's own scale, I.k: its picture, its jolt and its jaw laid at T * I.k; PF: each kind's picture looked up once a frame)
    for (const I of L.list) { const T = TT * (I.k || 1); if (I.st >= 2 || !vis(I.x, I.y)) continue; const p = PF[I.t] !== undefined ? PF[I.t] : (PF[I.t] = pic(I.t, ppt)); if (!p) continue; const Xs = X.sx(I.x), Ys = X.sy(I.y), e = I.e;
      if (I.st === 1) { const u = cl(I.bt / Math.max(0.01, I.preT), 0, 1), B = TYPES[I.t].brk;
        if (B.pre === 'collapse') { const k = ease(u), jx = cs ? 0 : Math.sin(t * 70) * 0.04 * T * (1 - u); c.save(); c.translate(Xs, Ys); c.rotate(I.a); c.translate(jx, 0); c.rotate(-I.a); lay(c, p, 0, 0, T, I.a, I.fl, 1 - 0.14 * k, 1 - 0.5 * k); c.restore(); }
        else if (B.pre === 'lurch') { const k = ease(u); c.save(); c.translate(Xs, Ys); c.rotate(I.a); c.translate(0, T * 0.22 * k); c.rotate(0.12 * k * (I.fl ? -1 : 1)); lay(c, p, 0, 0, T, 0, I.fl); c.restore(); }
        else { lay(c, p, Xs, Ys, T, I.a, I.fl); if (B.pre === 'strings') strings(c, I, p, Xs, Ys, T); }
        continue; }
      const fl2 = e.flash > 0 && !cs ? Math.sin(t * 60) * T * 0.05 : 0;
      if (fl2) { c.save(); c.translate(Xs, Ys); c.rotate(I.a); c.translate(fl2, 0); c.rotate(-I.a); lay(c, p, 0, 0, T, I.a, I.fl); c.restore(); } else lay(c, p, Xs, Ys, T, I.a, I.fl);
      if (TYPES[I.t].jaw) { const jp = pic('shishijaw', ppt); if (jp) { const A = jp.an.hinge, F = jp.an.foot, k = T / jp.s, hx = (A[0] - F[0]) * k * (I.fl ? -1 : 1), hy = (A[1] - F[1]) * k; c.save(); c.translate(Xs, Ys); c.rotate(I.a); c.translate(fl2, 0); c.translate(0, I.jaw * T * 0.42); lay(c, jp, 0, 0, T, 0, I.fl); c.restore(); } }
      if (e.flash > 0 && !lf) { c.save(); c.globalCompositeOperation = 'lighter'; lay(c, p, Xs + fl2 * Math.cos(I.a), Ys + fl2 * Math.sin(I.a), T, I.a, I.fl, null, null, cl(e.flash * 2.2, 0, 0.28)); c.restore(); } }
    // the eaves' fringe: red tassels swaying under the roof's front edge
    if (ep) { c.save(); c.lineCap = 'round'; for (const e of L.eaves) { if (!vis(e.x, e.y)) continue; const ca = Math.cos(e.a), sa = Math.sin(e.a), X0 = X.sx(e.x), Y0 = X.sy(e.y), loc = (x, y) => [X0 + (x * ca - y * sa) * T, Y0 + (x * sa + y * ca) * T];
        for (let i = 0; i < 7; i++) { const x = -1.35 + i * 0.45, sw = cs ? 0 : Math.sin(t * 1.3 + e.ph + i * 0.7) * 0.09 + Math.sin(t * 2.9 + i) * 0.03, top = loc(x, -0.95), bot = loc(x + sw, -0.62 - (i % 2) * 0.08);
          c.strokeStyle = '#7A1018'; c.lineWidth = Math.max(1.5, T * 0.05); c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(bot[0], bot[1]); c.stroke(); c.strokeStyle = '#C8242C'; c.lineWidth = Math.max(1, T * 0.03); c.stroke();
          c.fillStyle = '#E0B050'; c.beginPath(); c.arc(bot[0], bot[1], Math.max(1.2, T * 0.03), 0, TAU); c.fill(); } } c.restore(); }
    drawDebris(c, T, cs); }
  function strings(c, I, p, Xs, Ys, T) { const n = I.snaps.length, k = T / p.s; c.save(); c.translate(Xs, Ys); c.rotate(I.a); if (I.fl) c.scale(-1, 1); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const t0 = I.snaps[i], u = (I.bt - t0) / 0.18; if (u < 0 || u > 1) continue; let a, b; if (I.t === 'koto') { const S = kotoStr(i); a = P2(S[0], T); b = P2(S[1], T); } else { a = [-0.05 * T, -0.35 * T]; b = [0.28 * T, -1.05 * T]; }
      const m = [lerp(a[0], b[0], 0.3 + 0.4 * ((i * 7) % 5) / 5), lerp(a[1], b[1], 0.3 + 0.4 * ((i * 7) % 5) / 5)]; c.globalAlpha = 1 - u; c.drawImage(glowS('#FFF4DC'), m[0] - T * 0.25, m[1] - T * 0.25, T * 0.5, T * 0.5);
      c.strokeStyle = 'rgba(255,244,220,' + (0.9 * (1 - u)).toFixed(2) + ')'; c.lineWidth = Math.max(1, T * 0.02); c.beginPath(); c.moveTo(m[0], m[1]); c.quadraticCurveTo(m[0] - T * 0.2 * u, m[1] - T * 0.3 * u, m[0] - T * 0.35 * u, m[1] + T * 0.05); c.moveTo(m[0], m[1]); c.quadraticCurveTo(m[0] + T * 0.2 * u, m[1] + T * 0.2 * u, m[0] + T * 0.35 * u, m[1] + T * 0.1); c.stroke(); }
    c.restore(); }
  function drawDebris(c, T, cs) { const B = c.getTransform(), X = LIVE.X; let any = false;
    const put = (I, x, y, z, rot, k) => { const a = I.a, ca = Math.cos(a), sa = Math.sin(a), u = x * T, v = (y - z) * T, X0 = X.sx(I.x) + u * ca - v * sa, Y0 = X.sy(I.y) + u * sa + v * ca, r = a + rot, cr = Math.cos(r) * k, sr = Math.sin(r) * k;
      c.setTransform(B.a * cr + B.c * sr, B.b * cr + B.d * sr, -B.a * sr + B.c * cr, -B.b * sr + B.d * cr, B.a * X0 + B.c * Y0 + B.e, B.b * X0 + B.d * Y0 + B.f); };
    for (const P of SH) { if (!P.on) continue; any = true; const a = P.life > P.max - 0.35 ? (P.max - P.life) / 0.35 : 1; if (a <= 0) continue; put(P.I, P.x, P.y, P.z, P.ang, P.tpp * T); c.globalAlpha = cl(a, 0, 1); c.drawImage(P.A.cv, P.sx, P.sy, P.sw, P.sh, -P.sw / 2, -P.sh / 2, P.sw, P.sh); }
    for (const P of CH) { if (!P.on) continue; any = true; const a = cl((P.max - P.life) / 0.3, 0, 1); put(P.I, P.x, P.y, P.z, P.ang, T); c.globalAlpha = a; c.fillStyle = P.col;
      if (P.shape === 'drop') { c.beginPath(); c.arc(0, 0, P.w, 0, TAU); c.fill(); }
      else if (P.shape === 'curl') { c.strokeStyle = P.col; c.lineWidth = 0.025; c.beginPath(); c.arc(0, 0, P.w * 0.5, 0, PI * 1.6); c.stroke(); }
      else if (P.shape === 'glint') { c.globalCompositeOperation = 'lighter'; c.fillRect(-P.w, -P.h * 0.25, P.w * 2, P.h * 0.5); c.fillRect(-P.w * 0.25, -P.h, P.w * 0.5, P.h * 2); c.globalCompositeOperation = 'source-over'; }
      else { c.fillRect(-P.w / 2, -P.h / 2, P.w, P.h); if (P.shape === 'plank' || P.shape === 'tile' || P.shape === 'stone') { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-P.w / 2, P.h * 0.15, P.w, P.h * 0.35); } } }
    for (const P of RO) { if (!P.on) continue; any = true; const a = cl((P.max - P.life) / 0.4, 0, 1); put(P.I, P.x, P.y, P.z + (P.kind === 'nose' || P.kind === 'parasol' || P.kind === 'flap' ? 0.08 : P.r), P.ang, T); c.globalAlpha = a; rollerDraw(c, P); }
    c.setTransform(B); c.globalAlpha = 1;
    for (const P of FXL) { if (!P.on) continue; any = true; const I = P.I, u = P.life / P.max, a = I.a, ca = Math.cos(a), sa = Math.sin(a), lx = (P.x || 0) * T, lz = -(P.z || 0) * T, Xs = X.sx(I.x) + lx * ca - lz * sa, Ys = X.sy(I.y) + lx * sa + lz * ca;
      if (P.kind === 'ring') { c.save(); c.translate(X.sx(I.x), X.sy(I.y)); c.rotate(a); c.globalAlpha = (1 - u) * 0.8; c.strokeStyle = P.col; c.lineWidth = Math.max(1.5, T * 0.09 * (1 - u)); c.beginPath(); c.ellipse(0, 0, T * lerp(P.r0, P.r1, ease(u)), T * lerp(P.r0, P.r1, ease(u)) * 0.42, 0, 0, TAU); c.stroke(); c.restore(); }
      else if (P.kind === 'glow') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = P.a * (1 - u) * (u < 0.15 ? u / 0.15 : 1); const r = T * P.r * (0.8 + 0.5 * u); c.drawImage(glowS(P.col), Xs - r, Ys - r, r * 2, r * 2); c.restore(); }
      else if (P.kind === 'dust') { c.save(); c.translate(X.sx(I.x), X.sy(I.y)); c.rotate(a); c.globalAlpha = 0.32 * (1 - u); for (let i = 0; i < 5; i++) { const r = T * P.r * (0.35 + 0.65 * ease(u)) * (0.6 + 0.12 * i), x = (i - 2) * T * P.r * 0.35 * (0.5 + u); c.drawImage(glowS(P.col), x - r, -r * 0.7 - T * 0.15 * u * i * 0.4, r * 2, r * 1.2); } c.restore(); } }
    c.globalAlpha = 1; return any; }
  function rollerDraw(c, P) { const r = P.r;
    if (P.kind === 'disc' || P.kind === 'gong' || P.kind === 'float' || P.kind === 'ball') { const sq = P.kind === 'disc' || P.kind === 'gong' ? 0.9 : 1; c.fillStyle = P.c2; c.beginPath(); c.ellipse(0, 0, r, r * sq, 0, 0, TAU); c.fill(); c.fillStyle = P.c1; c.beginPath(); c.ellipse(0, 0, r * 0.86, r * 0.86 * sq, 0, 0, TAU); c.fill();
      if (P.kind === 'gong') { c.strokeStyle = 'rgba(232,200,112,.8)'; c.lineWidth = r * 0.06; for (const k of [0.45, 0.7]) { c.beginPath(); c.arc(0, 0, r * k, 0, TAU); c.stroke(); } c.fillStyle = '#E8C070'; c.beginPath(); c.arc(0, 0, r * 0.2, 0, TAU); c.fill(); }
      if (P.kind === 'float') { c.fillStyle = 'rgba(255,240,200,.7)'; c.beginPath(); c.arc(-r * 0.3, -r * 0.3, r * 0.25, 0, TAU); c.fill(); }
      if (P.kind === 'ball') { c.strokeStyle = 'rgba(30,26,22,.6)'; c.lineWidth = r * 0.08; c.beginPath(); c.moveTo(-r * 0.6, -r * 0.2); c.lineTo(r * 0.1, r * 0.1); c.lineTo(r * 0.5, -r * 0.5); c.stroke(); }
      if (P.kind === 'disc') { c.fillStyle = 'rgba(60,40,30,.5)'; c.beginPath(); c.arc(r * 0.2, 0, r * 0.25, 0, TAU); c.fill(); } }
    else if (P.kind === 'flap') { c.fillStyle = P.c1; c.beginPath(); c.moveTo(-r * 0.6, 0); c.quadraticCurveTo(0, -r * 0.6, r * 0.6, 0); c.lineTo(r * 0.2, r * 0.15); c.lineTo(-r * 0.1, r * 0.05); c.closePath(); c.fill(); c.strokeStyle = P.c2; c.lineWidth = r * 0.05; c.stroke(); }
    else if (P.kind === 'nose') { c.fillStyle = P.c1; c.beginPath(); c.ellipse(0, 0, r * 0.6, r * 0.13, 0, 0, TAU); c.fill(); c.strokeStyle = P.c2; c.lineWidth = r * 0.04; c.stroke(); }
    else if (P.kind === 'parasol') { c.fillStyle = P.c1; c.beginPath(); c.moveTo(0, -r * 0.6); c.lineTo(r * 0.16, r * 0.2); c.lineTo(-r * 0.16, r * 0.2); c.closePath(); c.fill(); c.fillStyle = P.c2; c.fillRect(-r * 0.1, -r * 0.1, r * 0.2, r * 0.05); c.fillStyle = '#C89A48'; c.fillRect(-r * 0.02, r * 0.2, r * 0.04, r * 0.3); } }

  /* ======================= loading, letting go ======================= */
  function preload(Pp) { if (off()) return []; const jobs = []; let ppt = 48; try { ppt = Pp.Tz() * kOf(Pp.c); } catch (e) { ppt = 48; }
    for (const n of NAMES.concat(['eave', 'shishijaw'])) jobs.push(() => { try { pic(n, ppt); } catch (e) { /* (baked on first sight) */ } }); return jobs; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13p) { Rf.__r13p = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13fear') b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  hookRift();
  function release() { for (const [, p] of PIC) if (p && p.cv) p.cv.width = p.cv.height = 1; PIC.clear(); for (const k in HAVE) delete HAVE[k]; for (const k in WANT) delete WANT[k];
    for (const k in MODEL) { const G = MODEL[k]; if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const p in G.MESH) if (G.MESH[p]) GLM.free(G.MESH[p]); G.MESH = null; }
    for (const A of ATL) { A.cv.width = A.cv.height = 1; A.gen++; } resetFx(); LIVE = null; STATS.released++; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13pRel) { const c0 = GD.create; GD.__r13pRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  /* (tests) a model's picture made afresh at ppt px per tile: { cv, s, an, gl, ms } */
  function studio(name, ppt) { const t0 = nowMs(); let p = null; try { p = glBase() ? glPic(name, ppt) : null; } catch (e) { p = null; } if (!p) p = flatPic(name, ppt); p.ms = +(nowMs() - t0).toFixed(1); p.tris = (() => { const M = MODEL[name === 'shishijaw' ? 'shishi' : name]; let n = 0; if (M && M.MESH) for (const k in M.MESH) if (M.MESH[k] && M.MESH[k].idx) n += M.MESH[k].idx.length / 3; return n; })(); return p; }
  const fxCount = () => ({ shards: SH.filter(p => p.on).length, chips: CH.filter(p => p.on).length, rollers: RO.filter(p => p.on).length, fx: FXL.filter(p => p.on).length });
  return { attach, plan, TYPES, NAMES, preload, release, studio, fxCount, get stats() { return Object.assign({ live: !!LIVE, gl: glBase(), pics: PIC.size }, STATS); }, get live() { return LIVE; } };
})();
if (typeof window !== 'undefined') window.R13_FEAR_PROPS = R13_FEAR_PROPS;
